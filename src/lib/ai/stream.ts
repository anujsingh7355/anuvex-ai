import {
  resolveAIConfig,
  type AIToolSpec,
  type ChatTurnMessage,
  type ResolvedAIConfig,
} from "./provider";
import { UsageMetric } from "@/lib/db/models/UsageMetric";

export interface StreamCallbacks {
  onDelta: (chunk: string) => void;
  onToolCall: (tc: { id: string; name: string; args: Record<string, unknown> }) => void;
}

export async function streamAICompletion(params: {
  messages: ChatTurnMessage[];
  tools?: AIToolSpec[];
  userId?: string | null;
  endpoint: string;
  signal?: AbortSignal;
  callbacks: StreamCallbacks;
}): Promise<{ text: string; provider: string; model: string }> {
  const startedAt = Date.now();
  const config = await resolveAIConfig();

  try {
    let fullText = "";
    if (config.provider === "gemini") {
      fullText = await streamGemini(config, params);
    } else if (config.provider === "anthropic") {
      fullText = await streamAnthropic(config, params);
    } else {
      fullText = await streamOpenAICompatible(config, params);
    }

    await UsageMetric.create({
      userId: params.userId || null,
      endpoint: params.endpoint,
      provider: config.provider,
      aiModel: config.model,
      status: "success",
      latencyMs: Date.now() - startedAt,
    }).catch(() => {});

    return { text: fullText, provider: config.provider, model: config.model };
  } catch (err) {
    if (params.signal?.aborted) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : "Streaming AI error";
    await UsageMetric.create({
      userId: params.userId || null,
      endpoint: params.endpoint,
      provider: config.provider,
      aiModel: config.model,
      status: "error",
      latencyMs: Date.now() - startedAt,
      errorMessage: msg,
    }).catch(() => {});
    throw err;
  }
}

async function streamOpenAICompatible(
  config: ResolvedAIConfig,
  params: {
    messages: ChatTurnMessage[];
    tools?: AIToolSpec[];
    signal?: AbortSignal;
    callbacks: StreamCallbacks;
  }
): Promise<string> {
  const endpoint = `${config.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const body: Record<string, unknown> = {
    model: config.model,
    stream: true,
    temperature: config.temperature,
    max_tokens: 1500,
    messages: params.messages.map((m) => ({ role: m.role, content: m.content })),
  };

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

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
    signal: params.signal,
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => "");
    throw new Error(`AI provider stream error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";
  const toolBuffers = new Map<
    number,
    { id: string; name: string; argsText: string }
  >();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const dataStr = trimmed.slice(5).trim();
      if (dataStr === "[DONE]") continue;

      try {
        const parsed = JSON.parse(dataStr) as {
          choices?: Array<{
            delta?: {
              content?: string;
              tool_calls?: Array<{
                index: number;
                id?: string;
                function?: { name?: string; arguments?: string };
              }>;
            };
          }>;
        };
        const delta = parsed.choices?.[0]?.delta;
        if (delta?.content) {
          fullText += delta.content;
          params.callbacks.onDelta(delta.content);
        }
        if (delta?.tool_calls) {
          for (const tc of delta.tool_calls) {
            const existing = toolBuffers.get(tc.index) ?? {
              id: tc.id || `tc_${Date.now()}_${tc.index}`,
              name: "",
              argsText: "",
            };
            if (tc.id) existing.id = tc.id;
            if (tc.function?.name) existing.name += tc.function.name;
            if (tc.function?.arguments) existing.argsText += tc.function.arguments;
            toolBuffers.set(tc.index, existing);
          }
        }
      } catch {
        // Ignore partial SSE JSON fragments
      }
    }
  }

  for (const tc of toolBuffers.values()) {
    if (!tc.name) continue;
    let args: Record<string, unknown> = {};
    try {
      args = JSON.parse(tc.argsText || "{}");
    } catch {
      args = {};
    }
    params.callbacks.onToolCall({ id: tc.id, name: tc.name, args });
  }

  return fullText;
}

async function streamGemini(
  config: ResolvedAIConfig,
  params: {
    messages: ChatTurnMessage[];
    tools?: AIToolSpec[];
    signal?: AbortSignal;
    callbacks: StreamCallbacks;
  }
): Promise<string> {
  const systemMsg = params.messages.find((m) => m.role === "system")?.content;
  const contents = params.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const body: Record<string, unknown> = {
    contents,
    generationConfig: { temperature: config.temperature, maxOutputTokens: 1500 },
  };
  if (systemMsg) body.systemInstruction = { parts: [{ text: systemMsg }] };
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
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(config.apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: params.signal,
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini stream error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const dataStr = trimmed.slice(5).trim();
      try {
        const parsed = JSON.parse(dataStr) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{
                text?: string;
                functionCall?: { name: string; args?: Record<string, unknown> };
              }>;
            };
          }>;
        };
        const parts = parsed.candidates?.[0]?.content?.parts ?? [];
        for (const p of parts) {
          if (p.text) {
            fullText += p.text;
            params.callbacks.onDelta(p.text);
          }
          if (p.functionCall) {
            params.callbacks.onToolCall({
              id: `gem_tc_${Date.now()}`,
              name: p.functionCall.name,
              args: p.functionCall.args ?? {},
            });
          }
        }
      } catch {
        // Skip malformed chunk
      }
    }
  }

  return fullText;
}

async function streamAnthropic(
  config: ResolvedAIConfig,
  params: {
    messages: ChatTurnMessage[];
    tools?: AIToolSpec[];
    signal?: AbortSignal;
    callbacks: StreamCallbacks;
  }
): Promise<string> {
  const systemMsg = params.messages.find((m) => m.role === "system")?.content;
  const messages = params.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));

  const body: Record<string, unknown> = {
    model: config.model,
    max_tokens: 1500,
    temperature: config.temperature,
    stream: true,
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

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
    signal: params.signal,
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Anthropic stream error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";
  let currentTool: { id: string; name: string; jsonBuf: string } | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const dataStr = trimmed.slice(5).trim();
      try {
        const event = JSON.parse(dataStr) as {
          type: string;
          content_block?: { type: string; id?: string; name?: string };
          delta?: { type: string; text?: string; partial_json?: string };
        };
        if (
          event.type === "content_block_start" &&
          event.content_block?.type === "tool_use"
        ) {
          currentTool = {
            id: event.content_block.id || `ant_tc_${Date.now()}`,
            name: event.content_block.name || "",
            jsonBuf: "",
          };
        } else if (event.type === "content_block_delta") {
          if (event.delta?.type === "text_delta" && event.delta.text) {
            fullText += event.delta.text;
            params.callbacks.onDelta(event.delta.text);
          } else if (
            event.delta?.type === "input_json_delta" &&
            currentTool &&
            event.delta.partial_json
          ) {
            currentTool.jsonBuf += event.delta.partial_json;
          }
        } else if (event.type === "content_block_stop" && currentTool) {
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(currentTool.jsonBuf || "{}");
          } catch {
            args = {};
          }
          params.callbacks.onToolCall({
            id: currentTool.id,
            name: currentTool.name,
            args,
          });
          currentTool = null;
        }
      } catch {
        // Skip partial SSE line
      }
    }
  }

  return fullText;
}
