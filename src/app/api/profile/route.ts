import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { profileUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  try {
    const auth = await requireAuthUser();
    if (!auth.ok) return auth.response;

    const { user } = auth.ctx;
    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        profile: user.profile,
        voicePreferences: user.voicePreferences,
      },
    });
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
    const parsed = profileUpdateSchema.parse(body);

    if (parsed.name) user.name = parsed.name;
    if (parsed.profile) {
      Object.assign(user.profile, parsed.profile);
    }
    if (parsed.voicePreferences) {
      Object.assign(user.voicePreferences, parsed.voicePreferences);
    }

    await user.save();

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        profile: user.profile,
        voicePreferences: user.voicePreferences,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
