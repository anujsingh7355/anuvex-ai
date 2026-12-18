import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Memory } from "@/lib/db/models/Memory";
import { memoryUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = memoryUpdateSchema.parse(body);

    const updated = await Memory.findOneAndUpdate(
      { _id: id, userId: auth.ctx.user._id },
      { $set: parsed },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Memory not found." }, { status: 404 });
    }

    return NextResponse.json({
      memory: { ...updated, id: updated._id.toString() },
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
    const deleted = await Memory.findOneAndDelete({
      _id: id,
      userId: auth.ctx.user._id,
    });

    if (!deleted) {
      return NextResponse.json({ error: "Memory not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
