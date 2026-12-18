import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { User } from "@/lib/db/models/User";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { SystemConfig } from "@/lib/db/models/SystemConfig";
import { AuditLog } from "@/lib/db/models/AuditLog";
import { signupSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/auth/password";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { handleApiError } from "@/lib/api/helpers";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`signup:${ip}`, {
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    await connectToDatabase();

    const sysConfig = await SystemConfig.findOne({ key: "global" }).lean();
    if (sysConfig?.features?.signupEnabled === false) {
      return NextResponse.json(
        { error: "New user registrations are currently disabled by the administrator." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = signupSchema.parse(body);

    const existing = await User.findOne({ email: parsed.email });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.password);
    const user = await User.create({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      role: "user",
      status: "active",
      profile: {
        preferredLanguage: parsed.preferredLanguage,
        onboardingCompleted: false,
      },
      lastLoginAt: new Date(),
    });

    await PrivacyPreference.create({
      userId: user._id,
      retentionDays: sysConfig?.privacy?.defaultRetentionDays ?? 30,
    });

    await AuditLog.create({
      actorId: user._id.toString(),
      actorEmail: user.email,
      actorRole: "user",
      action: "USER_SIGNUP",
      targetType: "User",
      targetId: user._id.toString(),
      details: { preferredLanguage: parsed.preferredLanguage },
      ipAddress: ip,
    });

    const token = await createSessionToken({
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          profile: user.profile,
          voicePreferences: user.voicePreferences,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
