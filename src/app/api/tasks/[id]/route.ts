import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Task } from "@/lib/db/models/Task";
import { taskUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = taskUpdateSchema.parse(body);

    const update: Record<string, unknown> = { ...parsed };
    if (parsed.dueDate !== undefined) {
      update.dueDate = parsed.dueDate ? new Date(parsed.dueDate) : null;
    }
    if (parsed.reminderAt !== undefined) {
      update.reminderAt = parsed.reminderAt ? new Date(parsed.reminderAt) : null;
    }
    if (parsed.status === "completed") {
      update.completedAt = new Date();
    } else if (parsed.status) {
      update.completedAt = null;
    }

    const updated = await Task.findOneAndUpdate(
      { _id: id, userId: auth.ctx.user._id },
      { $set: update },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    return NextResponse.json({
      task: { ...updated, id: updated._id.toString() },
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
    const deleted = await Task.findOneAndDelete({
      _id: id,
      userId: auth.ctx.user._id,
    });

    if (!deleted) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
