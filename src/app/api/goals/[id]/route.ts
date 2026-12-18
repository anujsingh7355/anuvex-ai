import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Goal } from "@/lib/db/models/Goal";
import { goalUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = goalUpdateSchema.parse(body);

    const goal = await Goal.findOne({ _id: id, userId: auth.ctx.user._id });
    if (!goal) {
      return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    }

    if (parsed.title !== undefined) goal.title = parsed.title;
    if (parsed.description !== undefined) goal.description = parsed.description;
    if (parsed.timeframe !== undefined) goal.timeframe = parsed.timeframe;
    if (parsed.category !== undefined) goal.category = parsed.category;
    if (parsed.status !== undefined) goal.status = parsed.status;
    if (parsed.targetDate !== undefined) {
      goal.targetDate = parsed.targetDate ? new Date(parsed.targetDate) : null;
    }

    if (parsed.milestones !== undefined) {
      goal.milestones = parsed.milestones.map((m) => ({
        id: m.id,
        title: m.title,
        completed: m.completed,
        targetDate: m.targetDate ? new Date(m.targetDate) : null,
      }));
      if (goal.milestones.length > 0 && parsed.progress === undefined) {
        const done = goal.milestones.filter((m) => m.completed).length;
        goal.progress = Math.round((done / goal.milestones.length) * 100);
      }
    }

    if (parsed.progress !== undefined) {
      goal.progress = parsed.progress;
    }
    if (goal.progress >= 100) {
      goal.status = "completed";
    }

    // Gentle streak check-in without shaming missed days
    if (parsed.checkInToday) {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      if (goal.streak.lastCheckInDate !== today) {
        if (goal.streak.lastCheckInDate === yesterday) {
          goal.streak.current += 1;
        } else {
          goal.streak.current = 1;
        }
        goal.streak.best = Math.max(goal.streak.best, goal.streak.current);
        goal.streak.lastCheckInDate = today;
      }
    }

    await goal.save();

    return NextResponse.json({
      goal: { ...goal.toObject(), id: goal._id.toString() },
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
    const deleted = await Goal.findOneAndDelete({
      _id: id,
      userId: auth.ctx.user._id,
    });

    if (!deleted) {
      return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
