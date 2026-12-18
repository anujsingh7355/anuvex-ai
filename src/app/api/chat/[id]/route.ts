import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Conversation } from "@/lib/db/models/Conversation";

const renameConvSchema = z.object({
  title: z.string().trim().min(1).max(140),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const conversation = await Conversation.findOne({
      _id: id,
      userId: auth.ctx.user._id,
    }).lean();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      conversation: {
        id: conversation._id.toString(),
        title: conversation.title,
        language: conversation.language,
        messages: conversation.messages,
        updatedAt: conversation.updatedAt,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const deleted = await Conversation.findOneAndDelete({
      _id: id,
      userId: auth.ctx.user._id,
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = renameConvSchema.parse(body);

    const updated = await Conversation.findOneAndUpdate(
      { _id: id, userId: auth.ctx.user._id },
      { $set: { title: parsed.title } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      conversation: {
        id: updated._id.toString(),
        title: updated.title,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
