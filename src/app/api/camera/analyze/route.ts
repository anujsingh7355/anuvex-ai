import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { SavedCapture } from "@/lib/db/models/SavedCapture";
import { SystemConfig } from "@/lib/db/models/SystemConfig";
import { generateAICompletion } from "@/lib/ai/provider";

const analyzeImageSchema = z.object({
  imageDataUrl: z
    .string()
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Invalid image format"),
  prompt: z.string().trim().min(1, "Ask a question about the image").max(1000),
  explicitVisualConsent: z.literal(true, {
    errorMap: () => ({
      message: "Explicit user approval is required before uploading an image to AI.",
    }),
  }),
  saveCapture: z.boolean().optional().default(false),
  label: z.string().trim().max(140).optional(),
});

export async function POST(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;
    const { user } = auth.ctx;

    const sysConfig = await SystemConfig.findOne({ key: "global" }).lean();
    if (sysConfig?.features?.cameraEnabled === false) {
      return NextResponse.json(
        { error: "Camera Assistant is currently disabled by the administrator." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = analyzeImageSchema.parse(body);

    const privacy = await PrivacyPreference.findOne({ userId: user._id });
    if (privacy?.cameraPermissionStatus === "revoked") {
      return NextResponse.json(
        {
          error:
            "Camera permission is revoked in Privacy & Permissions. Re-enable permission before analyzing captures.",
        },
        { status: 403 }
      );
    }

    // Check payload size (~1.5 MB default limit)
    const maxKb = sysConfig?.privacy?.maxSavedCaptureSizeKb ?? 1500;
    const approxBytes = Math.ceil((parsed.imageDataUrl.length * 3) / 4);
    if (approxBytes > maxKb * 1024) {
      return NextResponse.json(
        {
          error: `Captured image exceeds maximum allowed size (${maxKb} KB). Please capture at lower resolution.`,
        },
        { status: 413 }
      );
    }

    const aiResult = await generateAICompletion({
      messages: [
        {
          role: "system",
          content:
            "You are Anuvex AI Visual Assistant by Anuvex Technologies. Help read text, explain objects, diagrams, code, or documents in the user-submitted image. Do NOT perform face recognition or identify private individuals. Be honest if anything is blurry or unreadable.",
        },
        {
          role: "user",
          content: parsed.prompt,
          imageDataUrl: parsed.imageDataUrl,
        },
      ],
      userId: user._id.toString(),
      endpoint: "/api/camera/analyze",
      maxTokens: 900,
    });

    let savedCaptureId: string | null = null;
    if (parsed.saveCapture) {
      if (!privacy?.allowPhotoSaving) {
        return NextResponse.json({
          analysis: aiResult.text,
          saved: false,
          saveNotice:
            "Analysis completed, but photo saving is disabled in your Privacy Preferences. Frame was NOT stored.",
        });
      }

      const mimeMatch = parsed.imageDataUrl.match(/^data:(image\/[a-z]+);base64,/);
      const saved = await SavedCapture.create({
        userId: user._id,
        label: parsed.label || parsed.prompt.slice(0, 60),
        mimeType: mimeMatch?.[1] || "image/jpeg",
        imageDataUrl: parsed.imageDataUrl,
        analysisSummary: aiResult.text.slice(0, 1000),
        sizeBytes: approxBytes,
      });
      savedCaptureId = saved._id.toString();
    }

    return NextResponse.json({
      analysis: aiResult.text,
      saved: Boolean(savedCaptureId),
      savedCaptureId,
      provider: aiResult.provider,
      model: aiResult.model,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
