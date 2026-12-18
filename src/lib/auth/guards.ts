import { NextResponse } from "next/server";
import { getSessionFromCookies, type SessionPayload } from "./session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { User, type IUser } from "@/lib/db/models/User";

export interface AuthenticatedContext {
  session: SessionPayload;
  user: IUser;
}

export async function requireAuthUser(): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      ),
    };
  }

  await connectToDatabase();
  const user = await User.findById(session.sub);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account not found. Please log in again." },
        { status: 401 }
      ),
    };
  }

  if (user.status === "suspended") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "This account is suspended. Contact an administrator." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, ctx: { session, user } };
}

export async function requireAdminUser(): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireAuthUser();
  if (!auth.ok) return auth;

  if (auth.ctx.user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Administrator privileges required." },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export function assertResourceOwnership(
  resourceUserId: { toString(): string } | string,
  authenticatedUserId: { toString(): string } | string
): boolean {
  return resourceUserId.toString() === authenticatedUserId.toString();
}
