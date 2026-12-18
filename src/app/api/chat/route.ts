import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Conversation, type IToolCallRecord } from "@/lib/db/models/Conversation";
import { Memory } from "@/lib/db/models/Memory";
import { Task } from "@/lib/db/models/Task";
import { Goal } from "@/lib/db/models/Goal";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { chatRequestSchema } from "@/lib/validation/schemas";
import { buildAnuvexSystemPrompt } from "@/lib/ai/system-prompt";
import { streamAICompletion } from "@/lib/ai/stream";
import {
  SMART_ACTION_TOOLS,
  TOOLS_REQUIRING_CONFIRMATION,
  executeValidatedToolCall,
} from "@/lib/ai/tools";
import { AIConfigurationError, resolveAIConfig } from "@/lib/ai/provider";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const conversations = await Conversation.find({ userId: auth.ctx.user._id })
      .select("_id title language updatedAt createdAt messages")
      .sort({ updatedAt: -1 })
      .limit(30)
      .lean();

    return NextResponse.json({
      conversations: conversations.map((c) => ({
        id: c._id.toString(),
        title: c.title,
        language: c.language,
        messageCount: c.messages.length,
        lastMessagePreview:
          c.messages[c.messages.length - 1]?.content?.slice(0, 100) || "",
        updatedAt: c.updatedAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;
    const { user } = auth.ctx;

    const rl = checkRateLimit(`chat:${user._id.toString()}`, {
      limit: 40,
      windowMs: 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit reached. Please pause briefly before sending more messages." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = chatRequestSchema.parse(body);

    // Verify AI provider is configured before mutating or streaming
    try {
      await resolveAIConfig();
    } catch (err) {
      if (err instanceof AIConfigurationError) {
        return handleApiError(err);
      }
      throw err;
    }

    const [memories, activeTasks, activeGoals, privacy] = await Promise.all([
      Memory.find({ userId: user._id, approvedByUser: true }).lean(),
      Task.find({
        userId: user._id,
        status: { $in: ["pending", "in_progress"] },
      })
        .sort({ priority: 1, dueDate: 1 })
        .limit(12)
        .lean(),
      Goal.find({ userId: user._id, status: "active" }).limit(8).lean(),
      PrivacyPreference.findOne({ userId: user._id }).lean(),
    ]);

    let conversation = parsed.conversationId
      ? await Conversation.findOne({
          _id: parsed.conversationId,
          userId: user._id,
        })
      : null;

    if (!conversation) {
      conversation = await Conversation.create({
        userId: user._id,
        title: parsed.message.slice(0, 60),
        language: parsed.language || user.profile.preferredLanguage || "hinglish",
        messages: [],
      });
    }

    const userMsg = {
      id: `msg_${Date.now()}_u`,
      role: "user" as const,
      content: parsed.message,
      toolCalls: [],
      createdAt: new Date(),
    };
    conversation.messages.push(userMsg);
    await conversation.save();

    const systemPrompt = buildAnuvexSystemPrompt({
      user,
      memories,
      activeTasks,
      activeGoals,
      privacy,
      languageOverride: parsed.language,
    });

    const recentHistory = conversation.messages.slice(-14).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const encoder = new TextEncoder();
    const convId = conversation._id.toString();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: string, data: unknown) => {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        };

        sendEvent("meta", { conversationId: convId });

        const collectedTools: IToolCallRecord[] = [];
        let assistantText = "";

        try {
          const result = await streamAICompletion({
            messages: [{ role: "system", content: systemPrompt }, ...recentHistory],
            tools: SMART_ACTION_TOOLS,
            userId: user._id.toString(),
            endpoint: "/api/chat",
            signal: request.signal,
            callbacks: {
              onDelta(chunk) {
                assistantText += chunk;
                sendEvent("delta", { text: chunk });
              },
              onToolCall(tc) {
                collectedTools.push({
                  id: tc.id,
                  name: tc.name,
                  args: tc.args,
                  requiresConfirmation: TOOLS_REQUIRING_CONFIRMATION.has(tc.name),
                  status: "proposed",
                });
              },
            },
          });

          // Process any tool calls server-side (validated)
          const finalizedTools: IToolCallRecord[] = [];
          for (const tc of collectedTools) {
            const outcome = await executeValidatedToolCall({
              userId: user._id.toString(),
              name: tc.name,
              args: tc.args,
              confirmedByUser: false,
            });
            const record: IToolCallRecord = {
              ...tc,
              status: outcome.status,
              resultSummary: outcome.summary,
            };
            finalizedTools.push(record);
            sendEvent("tool", record);
          }

          if (!result.text && finalizedTools.length > 0) {
            const summaryLine = finalizedTools
              .map((t) => `• ${t.resultSummary}`)
              .join("\n");
            assistantText = summaryLine;
            sendEvent("delta", { text: summaryLine });
          }

          conversation!.messages.push({
            id: `msg_${Date.now()}_a`,
            role: "assistant",
            content: assistantText || "Done.",
            toolCalls: finalizedTools,
            createdAt: new Date(),
          });
          await conversation!.save();

          sendEvent("done", {
            conversationId: convId,
            provider: result.provider,
            model: result.model,
            toolCalls: finalizedTools,
          });
        } catch (err) {
          if (request.signal.aborted) {
            if (assistantText.trim()) {
              conversation!.messages.push({
                id: `msg_${Date.now()}_a`,
                role: "assistant",
                content: `${assistantText}\n\n_(Generation stopped by user)_`,
                toolCalls: [],
                createdAt: new Date(),
              });
              await conversation!.save();
            }
            sendEvent("aborted", { conversationId: convId });
          } else {
            const errMsg =
              err instanceof Error ? err.message : "Failed to generate AI response.";
            sendEvent("error", { error: errMsg });
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
