import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Task } from "@/lib/db/models/Task";
import { Goal } from "@/lib/db/models/Goal";
import { DailyPlan } from "@/lib/db/models/DailyPlan";
import { Memory } from "@/lib/db/models/Memory";
import { MotivationEntry } from "@/lib/db/models/MotivationEntry";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { Conversation } from "@/lib/db/models/Conversation";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;
    const { user } = auth.ctx;

    const [tasks, goals, plans, memories, motivations, privacy, conversations] =
      await Promise.all([
        Task.find({ userId: user._id }).lean(),
        Goal.find({ userId: user._id }).lean(),
        DailyPlan.find({ userId: user._id }).lean(),
        Memory.find({ userId: user._id }).lean(),
        MotivationEntry.find({ userId: user._id }).lean(),
        PrivacyPreference.findOne({ userId: user._id }).lean(),
        Conversation.find({ userId: user._id }).lean(),
      ]);

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      service: "Anuvex AI",
      user: {
        name: user.name,
        email: user.email,
        profile: user.profile,
        voicePreferences: user.voicePreferences,
      },
      privacyPreferences: privacy,
      memories,
      tasks,
      goals,
      dailyPlans: plans,
      motivations,
      conversations,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="anuvex-ai-export-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
