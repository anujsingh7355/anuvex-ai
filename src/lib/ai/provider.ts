import { SystemConfig, type AIProviderType } from "@/lib/db/models/SystemConfig";
import { UsageMetric } from "@/lib/db/models/UsageMetric";

export class AIConfigurationError extends Error {
  public readonly provider: AIProviderType;
  public readonly requiredEnvVar: string;

  constructor(provider: AIProviderType, requiredEnvVar: string, message: string) {
    super(message);
    this.name = "AIConfigurationError";
    this.provider = provider;
    this.requiredEnvVar = requiredEnvVar;
  }
}

export interface ResolvedAIConfig {
  provider: AIProviderType;
  model: string;
  baseUrl: string;
  temperature: number;
  apiKey: string;
  requiredEnvVar: string;
}

export function getRequiredEnvVarForProvider(provider: AIProviderType): string {
  switch (provider) {
    case "gemini":
      return "GEMINI_API_KEY";
    case "anthropic":
      return "ANTHROPIC_API_KEY";
    case "ai_gateway":
      return "AI_GATEWAY_API_KEY";
    case "openai":
    case "openai_compatible":
    default:
      return "OPENAI_API_KEY";
  }
}

export function getApiKeyForProvider(provider: AIProviderType): string {
  switch (provider) {
    case "gemini":
      return process.env.GEMINI_API_KEY?.trim() || "";
    case "anthropic":
      return process.env.ANTHROPIC_API_KEY?.trim() || "";
    case "ai_gateway":
      return process.env.AI_GATEWAY_API_KEY?.trim() || "";
    case "openai":
    case "openai_compatible":
    default:
      return process.env.OPENAI_API_KEY?.trim() || "";
  }
}

export function getProviderCredentialStatus(): Record<AIProviderType, boolean> {
  return {
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    openai_compatible: Boolean(process.env.OPENAI_API_KEY?.trim()),
    ai_gateway: Boolean(process.env.AI_GATEWAY_API_KEY?.trim()),
  };
}

export async function resolveAIConfig(): Promise<ResolvedAIConfig> {
  let dbConfig = null;
  try {
    dbConfig = await SystemConfig.findOne({ key: "global" }).lean();
  } catch {
    // Fall back cleanly to environment variables if SystemConfig isn't initialized
  }

  const envProvider = (process.env.AI_PROVIDER?.trim() || "openai") as AIProviderType;
  const provider = dbConfig?.aiProvider || envProvider;
  const model =
    dbConfig?.aiModel || process.env.AI_MODEL?.trim() || defaultModelForProvider(provider);
  const baseUrl =
    dbConfig?.openaiBaseUrl ||
    process.env.OPENAI_BASE_URL?.trim() ||
    (provider === "ai_gateway"
      ? "https://ai-gateway.vercel.sh/v1"
      : "https://api.openai.com/v1");
  const temperature = dbConfig?.temperature ?? 0.7;

  const requiredEnvVar = getRequiredEnvVarForProvider(provider);
  const apiKey = getApiKeyForProvider(provider);

  if (!apiKey) {
    throw new AIConfigurationError(
      provider,
      requiredEnvVar,
      `AI provider "${provider}" is not configured. Set ${requiredEnvVar} in Vercel Environment Variables (or .env.local locally) or switch to a configured provider in the Admin Panel.`
    );
  }

  return { provider, model, baseUrl, temperature, apiKey, requiredEnvVar };
}

function defaultModelForProvider(provider: AIProviderType): string {
  switch (provider) {
    case "gemini":
      return "gemini-2.5-flash";
    case "anthropic":
      return "claude-3-5-sonnet-latest";
    case "ai_gateway":
      return "openai/gpt-4o-mini";
    default:
      return "gpt-4o-mini";
  }
}

export interface ChatTurnMessage {
  role: "system" | "user" | "assistant";
  content: string;
  imageDataUrl?: string;
}

export interface AIToolSpec {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface AICompletionResult {
  text: string;
  toolCalls: Array<{
    id: string;
    name: string;
    args: Record<string, unknown>;
  }>;
  provider: AIProviderType;
  model: string;
}

async function recordUsage(params: {
  userId?: string | null;
  endpoint: string;
  provider: string;
  model: string;
  status: "success" | "error" | "unconfigured";
  latencyMs: number;
  errorMessage?: string;
}) {
  try {
    await UsageMetric.create({
      userId: params.userId || null,
      endpoint: params.endpoint,
      provider: params.provider,
      aiModel: params.model,
      status: params.status,
      latencyMs: params.latencyMs,
      errorMessage: params.errorMessage || "",
    });
  } catch {
    // Non-blocking telemetry
  }
}

export async function generateAICompletion(params: {
  messages: ChatTurnMessage[];
  tools?: AIToolSpec[];
  userId?: string | null;
  endpoint: string;
  jsonMode?: boolean;
  maxTokens?: number;
}): Promise<AICompletionResult> {
  const startedAt = Date.now();
  let config: ResolvedAIConfig;
  try {
    config = await resolveAIConfig();
  } catch (err) {
    if (err instanceof AIConfigurationError) {
      await recordUsage({
        userId: params.userId,
        endpoint: params.endpoint,
        provider: err.provider,
        model: "unconfigured",
        status: "unconfigured",
        latencyMs: Date.now() - startedAt,
        errorMessage: err.message,
      });
    }
    throw err;
  }

  try {
    let result: AICompletionResult;
    if (config.provider === "gemini") {
      result = await callGeminiCompletion(config, params);
    } else if (config.provider === "anthropic") {
      result = await callAnthropicCompletion(config, params);
    } else {
      result = await callOpenAICompatibleCompletion(config, params);
    }

    await recordUsage({
      userId: params.userId,
      endpoint: params.endpoint,
      provider: config.provider,
      model: config.model,
      status: "success",
      latencyMs: Date.now() - startedAt,
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown AI provider error";
    await recordUsage({
      userId: params.userId,
      endpoint: params.endpoint,
      provider: config.provider,
      model: config.model,
      status: "error",
      latencyMs: Date.now() - startedAt,
      errorMessage: message,
    });
    throw error;
  }
}

async function callOpenAICompatibleCompletion(
  config: ResolvedAIConfig,
  params: {
    messages: ChatTurnMessage[];
    tools?: AIToolSpec[];
    jsonMode?: boolean;
    maxTokens?: number;
  }
): Promise<AICompletionResult> {
  const formattedMessages = params.messages.map((m) => {
    if (m.imageDataUrl && m.role === "user") {
      return {
        role: m.role,
        content: [
          { type: "text", text: m.content },
          { type: "image_url", image_url: { url: m.imageDataUrl } },
        ],
      };
    }
    return { role: m.role, content: m.content };
  });

  const body: Record<string, unknown> = {
    model: config.model,
    messages: formattedMessages,
    temperature: config.temperature,
    max_tokens: params.maxTokens ?? 1400,
  };

  if (params.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  if (params.tools && params.tools.length > 0) {
    body.tools = params.tools.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
    body.tool_choice = "auto";
  }

  const endpoint = `${config.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`AI provider error (${response.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{
          id: string;
          function?: { name: string; arguments: string };
        }>;
      };
    }>;
  };

  const msg = data.choices?.[0]?.message;
  const toolCalls = (msg?.tool_calls ?? []).map((tc) => {
    let parsedArgs: Record<string, unknown> = {};
    try {
      parsedArgs = JSON.parse(tc.function?.arguments || "{}");
    } catch {
      parsedArgs = {};
    }
    return {
      id: tc.id || `tc_${Date.now()}`,
      name: tc.function?.name || "",
      args: parsedArgs,
    };
  });

  return {
    text: msg?.content || "",
    toolCalls,
    provider: config.provider,
    model: config.model,
  };
}

async function callGeminiCompletion(
  config: ResolvedAIConfig,
  params: {
    messages: ChatTurnMessage[];
    tools?: AIToolSpec[];
    jsonMode?: boolean;
    maxTokens?: number;
  }
): Promise<AICompletionResult> {
  const systemMsg = params.messages.find((m) => m.role === "system")?.content;
  const contents = params.messages
    .filter((m) => m.role !== "system")
    .map((m) => {
      const parts: Array<Record<string, unknown>> = [{ text: m.content }];
      if (m.imageDataUrl) {
        const match = m.imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          parts.push({
            inlineData: { mimeType: match[1], data: match[2] },
          });
        }
      }
      return {
        role: m.role === "assistant" ? "model" : "user",
        parts,
      };
    });

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: config.temperature,
      maxOutputTokens: params.maxTokens ?? 1400,
      ...(params.jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };

  if (systemMsg) {
    body.systemInstruction = { parts: [{ text: systemMsg }] };
  }

  if (params.tools && params.tools.length > 0) {
    body.tools = [
      {
        functionDeclarations: params.tools.map((t) => ({
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        })),
      },
    ];
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model
  )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini error (${response.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          functionCall?: { name: string; args?: Record<string, unknown> };
        }>;
      };
    }>;
  };

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((p) => typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  const toolCalls = parts
    .filter((p) => p.functionCall)
    .map((p, idx) => ({
      id: `gem_tc_${Date.now()}_${idx}`,
      name: p.functionCall!.name,
      args: p.functionCall!.args ?? {},
    }));

  return {
    text,
    toolCalls,
    provider: config.provider,
    model: config.model,
  };
}

async function callAnthropicCompletion(
  config: ResolvedAIConfig,
  params: {
    messages: ChatTurnMessage[];
    tools?: AIToolSpec[];
    maxTokens?: number;
  }
): Promise<AICompletionResult> {
  const systemMsg = params.messages.find((m) => m.role === "system")?.content;
  const messages = params.messages
    .filter((m) => m.role !== "system")
    .map((m) => {
      if (m.imageDataUrl && m.role === "user") {
        const match = m.imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          return {
            role: "user",
            content: [
              {
                type: "image",
                source: { type: "base64", media_type: match[1], data: match[2] },
              },
              { type: "text", text: m.content },
            ],
          };
        }
      }
      return { role: m.role, content: m.content };
    });

  const body: Record<string, unknown> = {
    model: config.model,
    max_tokens: params.maxTokens ?? 1400,
    temperature: config.temperature,
    messages,
  };

  if (systemMsg) body.system = systemMsg;
  if (params.tools && params.tools.length > 0) {
    body.tools = params.tools.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.parameters,
    }));
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic error (${response.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await response.json()) as {
    content?: Array<{
      type: string;
      text?: string;
      id?: string;
      name?: string;
      input?: Record<string, unknown>;
    }>;
  };

  const blocks = data.content ?? [];
  const text = blocks
    .filter((b) => b.type === "text")
    .map((b) => b.text || "")
    .join("");
  const toolCalls = blocks
    .filter((b) => b.type === "tool_use")
    .map((b) => ({
      id: b.id || `ant_tc_${Date.now()}`,
      name: b.name || "",
      args: b.input ?? {},
    }));

  return {
    text,
    toolCalls,
    provider: config.provider,
    model: config.model,
  };
}
