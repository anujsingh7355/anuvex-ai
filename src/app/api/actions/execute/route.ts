import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { executeValidatedToolCall } from "@/lib/ai/tools";
import { Conversation } from "@/lib/db/models/Conversation";

const actionExecuteSchema = z.object({
  conversationId: z.string().optional(),
  toolCallId: z.string().min(1),
  name: z.string().min(1),
  args: z.record(z.unknown()),
  decision: z.enum(["confirm", "cancel"]),
});

export async function POST(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = actionExecuteSchema.parse(body);

    let status: "executed" | "cancelled" | "failed" = "cancelled";
    let summary = "Action cancelled by user.";

    if (parsed.decision === "confirm") {
      const result = await executeValidatedToolCall({
        userId: auth.ctx.user._id.toString(),
        name: parsed.name,
        args: parsed.args,
        confirmedByUser: true,
      });
      status = result.status === "executed" ? "executed" : "failed";
      summary = result.summary;
    }

    if (parsed.conversationId) {
      await Conversation.updateOne(
        {
          _id: parsed.conversationId,
          userId: auth.ctx.user._id,
          "messages.toolCalls.id": parsed.toolCallId,
        },
        {
          $set: {
            "messages.$[].toolCalls.$[tc].status": status,
            "messages.$[].toolCalls.$[tc].resultSummary": summary,
          },
        },
        {
          arrayFilters: [{ "tc.id": parsed.toolCallId }],
        }
      ).catch(() => {});
    }

    return NextResponse.json({
      toolCallId: parsed.toolCallId,
      status,
      resultSummary: summary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
