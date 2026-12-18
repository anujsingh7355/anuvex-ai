import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PROTECTED_USER_PREFIXES = [
  "/dashboard",
  "/voice",
  "/camera",
  "/motivation",
  "/planner",
  "/calendar",
  "/tasks",
  "/goals",
  "/memory",
  "/settings",
  "/privacy",
];

function getMiddlewareSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      return new TextEncoder().encode("");
    }
    return new TextEncoder().encode("anuvex-dev-only-secret-change-in-env");
  }
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(self)");

  const isAdminRoute =
    pathname === "/admin" ||
    (pathname.startsWith("/admin/") && pathname !== "/admin/login");
  const isProtectedUserRoute = PROTECTED_USER_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!isAdminRoute && !isProtectedUserRoute) {
    return response;
  }

  const token = request.cookies.get("anuvex_session")?.value;
  if (!token) {
    const loginUrl = new URL(isAdminRoute ? "/admin/login" : "/auth", request.url);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const secret = getMiddlewareSecret();
    if (secret.length === 0) {
      return NextResponse.redirect(
        new URL(isAdminRoute ? "/admin/login" : "/auth", request.url)
      );
    }
    const { payload } = await jwtVerify(token, secret);
    if (isAdminRoute && payload.role !== "admin") {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return response;
  } catch {
    const loginUrl = new URL(isAdminRoute ? "/admin/login" : "/auth", request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/voice/:path*",
    "/camera/:path*",
    "/motivation/:path*",
    "/planner/:path*",
    "/calendar/:path*",
    "/tasks/:path*",
    "/goals/:path*",
    "/memory/:path*",
    "/settings/:path*",
    "/privacy/:path*",
    "/admin",
    "/admin/users",
    "/admin/ai-config",
    "/admin/audit-logs",
  ],
};
