import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { User } from "@/lib/db/models/User";
import { AuditLog } from "@/lib/db/models/AuditLog";
import { getClientIp } from "@/lib/security/rate-limit";

const adminUserUpdateSchema = z.object({
  status: z.enum(["active", "suspended"]).optional(),
  role: z.enum(["user", "admin"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminUser();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminUserUpdateSchema.parse(body);

    if (id === auth.ctx.user._id.toString() && parsed.status === "suspended") {
      return NextResponse.json(
        { error: "You cannot suspend your own administrator account." },
        { status: 400 }
      );
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: parsed },
      { new: true }
    )
      .select("_id name email role status lastLoginAt createdAt")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await AuditLog.create({
      actorId: auth.ctx.user._id.toString(),
      actorEmail: auth.ctx.user.email,
      actorRole: "admin",
      action: "ADMIN_UPDATE_USER",
      targetType: "User",
      targetId: id,
      details: parsed,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      user: {
        id: updated._id.toString(),
        name: updated.name,
        email: updated.email,
        role: updated.role,
        status: updated.status,
        lastLoginAt: updated.lastLoginAt,
        createdAt: updated.createdAt,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
