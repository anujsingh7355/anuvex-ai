import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Goal } from "@/lib/db/models/Goal";
import { Task } from "@/lib/db/models/Task";
import { generateAICompletion } from "@/lib/ai/provider";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;
    const { user } = auth.ctx;

    const { id } = await context.params;
    const goal = await Goal.findOne({ _id: id, userId: user._id });
    if (!goal) {
      return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    }

    const prompt = `Break down this user goal into 4-6 concrete milestones and 3-5 immediate starter tasks.
Goal: "${goal.title}"
Description: "${goal.description || "None"}"
Timeframe: ${goal.timeframe}
Category: ${goal.category}
Language preference: ${user.profile.preferredLanguage}

Return ONLY valid JSON:
{
  "nextPracticalStep": "One concise immediate practical step",
  "milestones": [{ "title": "..." }],
  "tasks": [{ "title": "...", "priority": "high" | "medium" | "low", "description": "..." }]
}`;

    const aiResult = await generateAICompletion({
      messages: [
        {
          role: "system",
          content:
            "You are Anuvex AI Goal Strategist. Return strict JSON only.",
        },
        { role: "user", content: prompt },
      ],
      userId: user._id.toString(),
      endpoint: "/api/goals/breakdown",
      jsonMode: true,
      maxTokens: 1000,
    });

    const cleaned = aiResult.text
      .replace(/^```json\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned) as {
      nextPracticalStep?: string;
      milestones?: Array<{ title: string }>;
      tasks?: Array<{
        title: string;
        priority?: "high" | "medium" | "low";
        description?: string;
      }>;
    };

    if (parsed.milestones?.length) {
      const existingTitles = new Set(goal.milestones.map((m) => m.title));
      for (const m of parsed.milestones) {
        if (!existingTitles.has(m.title)) {
          goal.milestones.push({
            id: `ms_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: m.title,
            completed: false,
            targetDate: null,
          });
        }
      }
    }

    if (parsed.nextPracticalStep) {
      goal.aiNextStep = parsed.nextPracticalStep;
    }
    await goal.save();

    const createdTasks = [];
    for (const t of parsed.tasks ?? []) {
      const created = await Task.create({
        userId: user._id,
        title: t.title,
        description: t.description || `Step toward goal: ${goal.title}`,
        category:
          goal.category === "business" || goal.category === "study"
            ? goal.category
            : "work",
        priority: t.priority || "medium",
        goalId: goal._id,
      });
      createdTasks.push({ ...created.toObject(), id: created._id.toString() });
    }

    return NextResponse.json({
      goal: { ...goal.toObject(), id: goal._id.toString() },
      createdTasks,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
