import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { User } from "@/lib/db/models/User";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (!auth.ok) return auth.response;

    // Explicitly project ONLY account metadata — never passwordHash or private content
    const users = await User.find({})
      .select("_id name email role status lastLoginAt createdAt profile.preferredLanguage")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      users: users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        preferredLanguage: u.profile?.preferredLanguage || "hinglish",
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
