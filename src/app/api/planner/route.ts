import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { DailyPlan } from "@/lib/db/models/DailyPlan";
import { Task } from "@/lib/db/models/Task";
import { plannerGenerateSchema } from "@/lib/validation/schemas";
import { generateAICompletion } from "@/lib/ai/provider";

export async function GET(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const date =
      searchParams.get("date") || new Date().toISOString().slice(0, 10);

    const plan = await DailyPlan.findOne({
      userId: auth.ctx.user._id,
      date,
    }).lean();

    const recentPlans = await DailyPlan.find({ userId: auth.ctx.user._id })
      .sort({ date: -1 })
      .limit(7)
      .select("date topThreePriorities blocks endOfDayReview")
      .lean();

    return NextResponse.json({
      plan: plan ? { ...plan, id: plan._id.toString() } : null,
      recentPlans: recentPlans.map((p) => ({
        date: p.date,
        completedBlocks: p.blocks.filter((b) => b.completed).length,
        totalBlocks: p.blocks.length,
        hasReview: Boolean(p.endOfDayReview?.completedAt),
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

    const body = await request.json();
    const parsed = plannerGenerateSchema.parse(body);

    const pendingTasks = await Task.find({
      userId: user._id,
      status: { $in: ["pending", "in_progress"] },
    })
      .sort({ priority: 1, dueDate: 1 })
      .limit(10)
      .lean();

    const mainGoals =
      parsed.mainGoals?.length ? parsed.mainGoals : user.profile.mainGoals;
    const projects =
      parsed.importantProjects?.length
        ? parsed.importantProjects
        : user.profile.importantProjects;
    const wakeTime = parsed.wakeTime || user.profile.wakeTime || "06:30";
    const sleepTime = parsed.sleepTime || user.profile.sleepTime || "23:00";
    const workSchedule =
      parsed.workSchedule || user.profile.workSchedule || "09:00 - 18:00";
    const availableHours =
      parsed.availableHours || user.profile.availableHoursPerDay || 8;
    const priorityTasks = [
      ...(parsed.priorityTasks || []),
      ...pendingTasks.map((t) => `${t.title} (${t.priority})`),
    ];

    const prompt = `Create a realistic, personalized daily schedule for ${parsed.date} for ${user.name}.
Language preference: ${user.profile.preferredLanguage}.
Inputs:
- Wake time: ${wakeTime}, Sleep time: ${sleepTime}
- Work/College schedule: ${workSchedule}
- Available focused hours: ${availableHours}
- Main goals: ${mainGoals.join(", ") || "General productivity"}
- Important projects: ${projects.join(", ") || "None specified"}
- Priority tasks: ${priorityTasks.join("; ") || "Plan productive deep work"}
- Extra notes: ${parsed.focusNotes || "None"}

Include:
1. Top three priorities (topThreePriorities: array of 3 strings).
2. Time-blocked schedule (blocks) covering: priority tasks, work/study sessions, breaks and meals, business development tasks, skill-learning activities, and an end-of-day review block.
3. Initial end-of-day review prompts.

Return ONLY valid JSON:
{
  "topThreePriorities": ["...", "...", "..."],
  "blocks": [
    {
      "id": "blk_1",
      "startTime": "07:00",
      "endTime": "08:00",
      "title": "...",
      "category": "priority" | "work" | "study" | "break" | "meal" | "business" | "skill" | "review",
      "notes": "optional short tip"
    }
  ]
}`;

    const aiResult = await generateAICompletion({
      messages: [
        {
          role: "system",
          content:
            "You are Anuvex AI Daily Planner. Return strict JSON matching the requested schema.",
        },
        { role: "user", content: prompt },
      ],
      userId: user._id.toString(),
      endpoint: "/api/planner",
      jsonMode: true,
      maxTokens: 1500,
    });

    let generated: {
      topThreePriorities: string[];
      blocks: Array<{
        id?: string;
        startTime: string;
        endTime: string;
        title: string;
        category:
          | "priority"
          | "work"
          | "study"
          | "break"
          | "meal"
          | "business"
          | "skill"
          | "review";
        notes?: string;
      }>;
    };

    try {
      const cleaned = aiResult.text
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      generated = JSON.parse(cleaned);
    } catch {
      throw new Error("AI returned invalid JSON for daily plan generation.");
    }

    const normalizedBlocks = (generated.blocks || []).map((b, idx) => ({
      id: b.id || `blk_${Date.now()}_${idx}`,
      startTime: b.startTime,
      endTime: b.endTime,
      title: b.title,
      category: b.category || "work",
      completed: false,
      notes: b.notes || "",
    }));

    const plan = await DailyPlan.findOneAndUpdate(
      { userId: user._id, date: parsed.date },
      {
        $set: {
          topThreePriorities: (generated.topThreePriorities || []).slice(0, 3),
          blocks: normalizedBlocks,
          generatedBy: "ai",
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      plan: { ...plan.toObject(), id: plan._id.toString() },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const patchPlanSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  topThreePriorities: z.array(z.string().trim().min(1).max(200)).max(3).optional(),
  blocks: z
    .array(
      z.object({
        id: z.string().min(1),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
        title: z.string().trim().min(1).max(200),
        category: z.enum([
          "priority",
          "work",
          "study",
          "break",
          "meal",
          "business",
          "skill",
          "review",
        ]),
        completed: z.boolean(),
        notes: z.string().optional(),
      })
    )
    .optional(),
  endOfDayReview: z
    .object({
      wins: z.string().max(2000).optional(),
      blockers: z.string().max(2000).optional(),
      moodScore: z.number().min(1).max(10).nullable().optional(),
      reflection: z.string().max(2000).optional(),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = patchPlanSchema.parse(body);

    const updateFields: Record<string, unknown> = {};
    if (parsed.topThreePriorities) {
      updateFields.topThreePriorities = parsed.topThreePriorities;
    }
    if (parsed.blocks) {
      updateFields.blocks = parsed.blocks;
    }
    if (parsed.endOfDayReview) {
      updateFields.endOfDayReview = {
        ...parsed.endOfDayReview,
        completedAt: new Date(),
      };
    }

    const plan = await DailyPlan.findOneAndUpdate(
      { userId: auth.ctx.user._id, date: parsed.date },
      { $set: updateFields },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      plan: { ...plan.toObject(), id: plan._id.toString() },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
