import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { AuditLog } from "@/lib/db/models/AuditLog";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (!auth.ok) return auth.response;

    const logs = await AuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l._id.toString(),
        actorEmail: l.actorEmail,
        actorRole: l.actorRole,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        details: l.details,
        ipAddress: l.ipAddress,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
