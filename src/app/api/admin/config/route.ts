import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { SystemConfig } from "@/lib/db/models/SystemConfig";
import { AuditLog } from "@/lib/db/models/AuditLog";
import { adminConfigUpdateSchema } from "@/lib/validation/schemas";
import { getProviderCredentialStatus } from "@/lib/ai/provider";
import { getClientIp } from "@/lib/security/rate-limit";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (!auth.ok) return auth.response;

    const config =
      (await SystemConfig.findOne({ key: "global" }).lean()) ||
      (await SystemConfig.create({ key: "global" })).toObject();

    return NextResponse.json({
      config,
      providerCredentialsPresent: getProviderCredentialStatus(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = adminConfigUpdateSchema.parse(body);

    const config =
      (await SystemConfig.findOne({ key: "global" })) ||
      (await SystemConfig.create({ key: "global" }));

    if (parsed.aiProvider) config.aiProvider = parsed.aiProvider;
    if (parsed.aiModel) config.aiModel = parsed.aiModel;
    if (parsed.openaiBaseUrl) config.openaiBaseUrl = parsed.openaiBaseUrl;
    if (parsed.temperature !== undefined) config.temperature = parsed.temperature;
    if (parsed.features) Object.assign(config.features, parsed.features);
    if (parsed.privacy) Object.assign(config.privacy, parsed.privacy);
    config.updatedBy = auth.ctx.user.email;

    await config.save();

    await AuditLog.create({
      actorId: auth.ctx.user._id.toString(),
      actorEmail: auth.ctx.user.email,
      actorRole: "admin",
      action: "ADMIN_UPDATE_SYSTEM_CONFIG",
      targetType: "SystemConfig",
      targetId: "global",
      details: {
        aiProvider: config.aiProvider,
        aiModel: config.aiModel,
        features: config.features,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      config: config.toObject(),
      providerCredentialsPresent: getProviderCredentialStatus(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
