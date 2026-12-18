import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { Memory } from "@/lib/db/models/Memory";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { memoryCreateSchema } from "@/lib/validation/schemas";

const SENSITIVE_PATTERN =
  /(password|passcode|otp|secret_key|api_key|private_key|cvv|credit\s*card|bank\s*pin)/i;

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const [memories, privacy] = await Promise.all([
      Memory.find({ userId: auth.ctx.user._id }).sort({ updatedAt: -1 }).lean(),
      PrivacyPreference.findOne({ userId: auth.ctx.user._id }).lean(),
    ]);

    return NextResponse.json({
      memories: memories.map((m) => ({ ...m, id: m._id.toString() })),
      settings: {
        memoryEnabled: privacy?.memoryEnabled ?? true,
        allowedMemoryCategories: privacy?.allowedMemoryCategories ?? [],
        retentionDays: privacy?.retentionDays ?? 30,
      },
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
    const parsed = memoryCreateSchema.parse(body);

    if (
      SENSITIVE_PATTERN.test(parsed.key) ||
      SENSITIVE_PATTERN.test(parsed.value)
    ) {
      return NextResponse.json(
        {
          error:
            "Sensitive credentials (passwords, OTPs, API keys, bank PINs) cannot be stored in Personal Memory.",
        },
        { status: 400 }
      );
    }

    const privacy = await PrivacyPreference.findOne({
      userId: auth.ctx.user._id,
    }).lean();
    if (privacy && !privacy.memoryEnabled) {
      return NextResponse.json(
        { error: "Personal memory is currently disabled in your settings." },
        { status: 403 }
      );
    }

    if (
      privacy &&
      !privacy.allowedMemoryCategories.includes(parsed.category)
    ) {
      return NextResponse.json(
        {
          error: `Saving to category "${parsed.category}" is disabled in your Memory Settings.`,
        },
        { status: 403 }
      );
    }

    const memory = await Memory.create({
      userId: auth.ctx.user._id,
      category: parsed.category,
      key: parsed.key,
      value: parsed.value,
      approvedByUser: parsed.approvedByUser,
      source: parsed.source,
    });

    return NextResponse.json(
      { memory: { ...memory.toObject(), id: memory._id.toString() } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
