import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Task } from "@/lib/db/models/Task";
import { taskCreateSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");

    const filter: Record<string, unknown> = { userId: auth.ctx.user._id };
    if (status && status !== "all") filter.status = status;
    if (priority && priority !== "all") filter.priority = priority;

    const tasks = await Task.find(filter)
      .sort({ status: 1, priority: 1, dueDate: 1, createdAt: -1 })
      .lean();

    const allTasks = await Task.find({ userId: auth.ctx.user._id })
      .select("status dueDate reminderAt completedAt")
      .lean();

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const stats = {
      total: allTasks.length,
      completed: allTasks.filter((t) => t.status === "completed").length,
      pending: allTasks.filter(
        (t) => t.status === "pending" || t.status === "in_progress"
      ).length,
      postponed: allTasks.filter((t) => t.status === "postponed").length,
      dueToday: allTasks.filter(
        (t) =>
          t.dueDate &&
          new Date(t.dueDate).toISOString().slice(0, 10) === todayStr &&
          t.status !== "completed"
      ).length,
      upcomingReminders: allTasks.filter(
        (t) =>
          t.reminderAt &&
          new Date(t.reminderAt) >= now &&
          t.status !== "completed"
      ).length,
    };

    return NextResponse.json({
      tasks: tasks.map((t) => ({ ...t, id: t._id.toString() })),
      stats,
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
    const parsed = taskCreateSchema.parse(body);

    const task = await Task.create({
      userId: auth.ctx.user._id,
      title: parsed.title,
      description: parsed.description,
      category: parsed.category,
      priority: parsed.priority,
      status: parsed.status,
      dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
      reminderAt: parsed.reminderAt ? new Date(parsed.reminderAt) : null,
      goalId: parsed.goalId || null,
      scheduledTimeBlock: parsed.scheduledTimeBlock || null,
      completedAt: parsed.status === "completed" ? new Date() : null,
    });

    return NextResponse.json(
      { task: { ...task.toObject(), id: task._id.toString() } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
