import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { User } from "@/lib/db/models/User";
import { AuditLog } from "@/lib/db/models/AuditLog";
import { loginSchema } from "@/lib/validation/schemas";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { ensureInitialAdminFromEnv } from "@/lib/admin/bootstrap";
import { handleApiError } from "@/lib/api/helpers";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`admin_login:${ip}`, {
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many admin login attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    await connectToDatabase();
    const bootstrap = await ensureInitialAdminFromEnv();

    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const user = await User.findOne({ email: parsed.email });
    if (!user || user.role !== "admin") {
      if (!bootstrap.configured) {
        return NextResponse.json(
          {
            error:
              "Administrator account is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.",
            code: "ADMIN_NOT_CONFIGURED",
          },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: "Invalid administrator credentials." },
        { status: 401 }
      );
    }

    if (user.status === "suspended") {
      return NextResponse.json(
        { error: "Administrator account is suspended." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid administrator credentials." },
        { status: 401 }
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    await AuditLog.create({
      actorId: user._id.toString(),
      actorEmail: user.email,
      actorRole: "admin",
      action: "ADMIN_LOGIN",
      targetType: "AdminSession",
      targetId: user._id.toString(),
      ipAddress: ip,
    });

    const token = await createSessionToken({
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      role: "admin",
    });
    await setSessionCookie(token);

    return NextResponse.json({
      admin: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
