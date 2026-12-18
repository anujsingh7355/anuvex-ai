import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Goal } from "@/lib/db/models/Goal";
import { Task } from "@/lib/db/models/Task";
import { goalCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const [goals, tasks] = await Promise.all([
      Goal.find({ userId: auth.ctx.user._id }).sort({ createdAt: -1 }).lean(),
      Task.find({ userId: auth.ctx.user._id })
        .select("status completedAt createdAt")
        .lean(),
    ]);

    // Build 7-day completion chart data
    const weeklyChart = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const dayStr = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      const completed = tasks.filter(
        (t) =>
          t.completedAt &&
          new Date(t.completedAt).toISOString().slice(0, 10) === dayStr
      ).length;
      const created = tasks.filter(
        (t) => new Date(t.createdAt).toISOString().slice(0, 10) === dayStr
      ).length;
      return { day: label, date: dayStr, completed, created };
    });

    return NextResponse.json({
      goals: goals.map((g) => ({ ...g, id: g._id.toString() })),
      weeklyChart,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = goalCreateSchema.parse(body);

    const milestones = parsed.milestones.map((m) => ({
      ...m,
      targetDate: m.targetDate ? new Date(m.targetDate) : null,
    }));

    const goal = await Goal.create({
      userId: auth.ctx.user._id,
      title: parsed.title,
      description: parsed.description,
      timeframe: parsed.timeframe,
      category: parsed.category,
      targetDate: parsed.targetDate ? new Date(parsed.targetDate) : null,
      progress: parsed.progress,
      status: parsed.status,
      milestones,
    });

    return NextResponse.json(
      { goal: { ...goal.toObject(), id: goal._id.toString() } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
