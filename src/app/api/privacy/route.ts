import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { SavedCapture } from "@/lib/db/models/SavedCapture";
import { AuditLog } from "@/lib/db/models/AuditLog";
import { privacyUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    let prefs = await PrivacyPreference.findOne({
      userId: auth.ctx.user._id,
    });

    if (!prefs) {
      prefs = await PrivacyPreference.create({
        userId: auth.ctx.user._id,
      });
    }

    return NextResponse.json({ preferences: prefs.toObject() });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;
    const { user } = auth.ctx;

    const body = await request.json();
    const parsed = privacyUpdateSchema.parse(body);

    const existing =
      (await PrivacyPreference.findOne({ userId: user._id })) ||
      (await PrivacyPreference.create({ userId: user._id }));

    if (parsed.memoryEnabled !== undefined) {
      existing.memoryEnabled = parsed.memoryEnabled;
    }
    if (parsed.allowedMemoryCategories !== undefined) {
      existing.allowedMemoryCategories = parsed.allowedMemoryCategories;
    }
    if (parsed.cameraPermissionStatus !== undefined) {
      existing.cameraPermissionStatus = parsed.cameraPermissionStatus;
      if (parsed.cameraPermissionStatus === "revoked") {
        existing.allowVisualAiUpload = false;
        existing.allowPhotoSaving = false;
      }
    }
    if (parsed.microphonePermissionStatus !== undefined) {
      existing.microphonePermissionStatus = parsed.microphonePermissionStatus;
      if (parsed.microphonePermissionStatus === "revoked") {
        existing.allowVoiceAiProcessing = false;
      }
    }
    if (parsed.allowPhotoSaving !== undefined) {
      existing.allowPhotoSaving = parsed.allowPhotoSaving;
    }
    if (parsed.allowVisualAiUpload !== undefined) {
      existing.allowVisualAiUpload = parsed.allowVisualAiUpload;
    }
    if (parsed.allowVoiceAiProcessing !== undefined) {
      existing.allowVoiceAiProcessing = parsed.allowVoiceAiProcessing;
    }
    if (parsed.retentionDays !== undefined) {
      existing.retentionDays = parsed.retentionDays;
    }
    if (parsed.reminderPreferences) {
      Object.assign(existing.reminderPreferences, parsed.reminderPreferences);
    }

    await existing.save();

    await AuditLog.create({
      actorId: user._id.toString(),
      actorEmail: user.email,
      actorRole: user.role,
      action: "PRIVACY_PREFERENCES_UPDATED",
      targetType: "PrivacyPreference",
      targetId: existing._id.toString(),
      details: {
        cameraStatus: existing.cameraPermissionStatus,
        micStatus: existing.microphonePermissionStatus,
        memoryEnabled: existing.memoryEnabled,
      },
    });

    return NextResponse.json({ preferences: existing.toObject() });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    // Delete all saved captures when user requests immediate media purge
    const deleted = await SavedCapture.deleteMany({ userId: auth.ctx.user._id });

    return NextResponse.json({
      ok: true,
      deletedCaptures: deleted.deletedCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
