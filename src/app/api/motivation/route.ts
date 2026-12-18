import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import {
  MOTIVATION_TOPICS,
  MotivationEntry,
  type MotivationTopic,
} from "@/lib/db/models/MotivationEntry";
import { motivationRequestSchema } from "@/lib/validation/schemas";
import { generateAICompletion } from "@/lib/ai/provider";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const history = await MotivationEntry.find({ userId: auth.ctx.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const today = new Date().toISOString().slice(0, 10);
    const todayEntry = history.find((h) => h.date === today) || null;

    return NextResponse.json({
      today: todayEntry
        ? { ...todayEntry, id: todayEntry._id.toString() }
        : null,
      history: history.map((h) => ({ ...h, id: h._id.toString() })),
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

    const body = await request.json().catch(() => ({}));
    const parsed = motivationRequestSchema.parse(body);

    const dayIndex = new Date().getDate() % MOTIVATION_TOPICS.length;
    const topic: MotivationTopic = parsed.topic || MOTIVATION_TOPICS[dayIndex];
    const today = new Date().toISOString().slice(0, 10);

    const prompt = `Generate a fresh daily motivational message in SIMPLE, natural, heartfelt HINDI (Devanagari script) for ${user.name}.
Topic: ${topic.replace(/_/g, " ")}.
User's goals context: ${parsed.goalContext || user.profile.mainGoals.join(", ") || "personal growth, discipline, and career success"}.

STRICT RULES:
- Do NOT include any fake quotes, fabricated statistics, or false claims about famous people.
- Write original, practical, encouraging Hindi.
- Return ONLY valid JSON with these exact keys:
{
  "openingHook": "A short, powerful 1-sentence opening hook in Hindi",
  "message": "An original 3-5 sentence motivational message in simple Hindi",
  "practicalAction": "One concrete, practical action the user can do today in Hindi",
  "affirmation": "A short positive first-person affirmation in Hindi",
  "voiceScript": "A warm 30-60 second spoken motivational script (around 75-120 words) in simple Hindi ready for text-to-speech"
}`;

    const aiResult = await generateAICompletion({
      messages: [
        {
          role: "system",
          content:
            "You are Anuvex AI's Hindi Daily Motivation Engine. Output strict JSON only.",
        },
        { role: "user", content: prompt },
      ],
      userId: user._id.toString(),
      endpoint: "/api/motivation",
      jsonMode: true,
      maxTokens: 1000,
    });

    let structured: {
      openingHook: string;
      message: string;
      practicalAction: string;
      affirmation: string;
      voiceScript: string;
    };

    try {
      const cleaned = aiResult.text
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      structured = JSON.parse(cleaned);
    } catch {
      throw new Error("AI returned invalid JSON for motivation generation.");
    }

    const created = await MotivationEntry.create({
      userId: user._id,
      date: today,
      topic,
      openingHook: structured.openingHook,
      message: structured.message,
      practicalAction: structured.practicalAction,
      affirmation: structured.affirmation,
      voiceScript: structured.voiceScript,
      source: "ai",
    });

    return NextResponse.json(
      {
        entry: {
          ...created.toObject(),
          id: created._id.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as { id?: string; isFavorite?: boolean };
    if (!body.id || typeof body.isFavorite !== "boolean") {
      return NextResponse.json(
        { error: "Valid motivation id and isFavorite boolean are required." },
        { status: 400 }
      );
    }

    const updated = await MotivationEntry.findOneAndUpdate(
      { _id: body.id, userId: auth.ctx.user._id },
      { $set: { isFavorite: body.isFavorite } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Motivation entry not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      entry: { ...updated, id: updated._id.toString() },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
