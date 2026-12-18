import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Task } from "@/lib/db/models/Task";
import { Goal } from "@/lib/db/models/Goal";
import { DailyPlan } from "@/lib/db/models/DailyPlan";
import { MotivationEntry } from "@/lib/db/models/MotivationEntry";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { generateAICompletion } from "@/lib/ai/provider";

const voiceCommandSchema = z.object({
  transcript: z.string().trim().min(1).max(1000),
  language: z.enum(["en", "hi", "hinglish"]).optional(),
});

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;
    const { user } = auth.ctx;

    const today = new Date().toISOString().slice(0, 10);
    const [pendingTasks, plan, goals] = await Promise.all([
      Task.find({
        userId: user._id,
        status: { $in: ["pending", "in_progress"] },
      })
        .sort({ priority: 1, dueDate: 1 })
        .limit(5)
        .lean(),
      DailyPlan.findOne({ userId: user._id, date: today }).lean(),
      Goal.find({ userId: user._id, status: "active" }).limit(5).lean(),
    ]);

    const nextTask = pendingTasks[0];
    const lang = user.profile.preferredLanguage || "hinglish";

    const spokenSummary =
      lang === "hi"
        ? `नमस्ते ${user.name}। आज आपके ${pendingTasks.length} लंबित कार्य हैं। ${
            nextTask
              ? `आपका अगला मुख्य कार्य "${nextTask.title}" है।`
              : "अभी कोई लंबित कार्य नहीं है।"
          } ${
            plan?.topThreePriorities?.length
              ? `आज की शीर्ष प्राथमिकताएँ हैं: ${plan.topThreePriorities.join(", ")}।`
              : ""
          }`
        : `Namaste ${user.name}! Aaj aapke ${pendingTasks.length} pending tasks hain. ${
            nextTask
              ? `Aapka next task hai: "${nextTask.title}" (${nextTask.priority} priority).`
              : "Abhi koi pending task nahi hai."
          } ${
            goals.length > 0
              ? `Active goals average progress ${Math.round(
                  goals.reduce((s, g) => s + g.progress, 0) / goals.length
                )}% hai.`
              : ""
          }`;

    return NextResponse.json({
      spokenSummary,
      nextTask: nextTask
        ? { id: nextTask._id.toString(), title: nextTask.title, priority: nextTask.priority }
        : null,
      pendingCount: pendingTasks.length,
      goalsCount: goals.length,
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
    const parsed = voiceCommandSchema.parse(body);

    const privacy = await PrivacyPreference.findOne({ userId: user._id }).lean();
    if (privacy && privacy.microphonePermissionStatus === "revoked") {
      return NextResponse.json(
        {
          error:
            "Microphone permission is revoked in your Privacy Settings. Enable it before running voice commands.",
        },
        { status: 403 }
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const tomorrowDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const [tasks, goals, todayPlan, latestMotivation] = await Promise.all([
      Task.find({ userId: user._id, status: { $in: ["pending", "in_progress"] } })
        .sort({ priority: 1, dueDate: 1 })
        .limit(8)
        .lean(),
      Goal.find({ userId: user._id, status: "active" }).limit(6).lean(),
      DailyPlan.findOne({ userId: user._id, date: today }).lean(),
      MotivationEntry.findOne({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    ]);

    const lower = parsed.transcript.toLowerCase();

    // Direct structured responses for quick deterministic voice commands when appropriate,
    // or AI-assisted response when AI is configured.
    if (lower.includes("next task") || lower.includes("agla task")) {
      const next = tasks[0];
      return NextResponse.json({
        reply: next
          ? `Aapka next task hai: "${next.title}" (${next.priority} priority, category: ${next.category}).`
          : "Aapke paas abhi koi pending task nahi hai. Aap naya task add kar sakte hain!",
        intent: "next_task",
      });
    }

    const contextPrompt = `User spoke a voice command: "${parsed.transcript}".
Preferred language: ${parsed.language || user.profile.preferredLanguage || "hinglish"}.
Pending tasks (${tasks.length}): ${tasks.map((t) => `${t.title} [${t.priority}]`).join("; ") || "none"}.
Today's plan (${today}): ${
      todayPlan
        ? `Priorities: ${todayPlan.topThreePriorities.join(", ")}. Blocks: ${todayPlan.blocks
            .slice(0, 5)
            .map((b) => `${b.startTime}-${b.endTime} ${b.title}`)
            .join("; ")}`
        : "Not generated yet"
    }.
Tomorrow's date: ${tomorrowDate}.
Active goals: ${goals.map((g) => `${g.title} (${g.progress}%)`).join("; ") || "none"}.
Latest motivation: ${latestMotivation ? latestMotivation.openingHook : "none"}.

Respond in 2-4 crisp, natural sentences suitable for text-to-speech playback. Never claim you created or modified data unless the user explicitly runs that action in Planner/Tasks.`;

    const aiResult = await generateAICompletion({
      messages: [
        {
          role: "system",
          content:
            "You are Anuvex AI Voice Assistant by Anuvex Technologies. Keep answers concise, warm, honest, and easy to speak aloud.",
        },
        { role: "user", content: contextPrompt },
      ],
      userId: user._id.toString(),
      endpoint: "/api/voice/summary",
      maxTokens: 320,
    });

    return NextResponse.json({
      reply: aiResult.text,
      intent: "voice_ai",
      provider: aiResult.provider,
      model: aiResult.model,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
