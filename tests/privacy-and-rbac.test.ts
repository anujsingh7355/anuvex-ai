import { describe, it, expect, vi, beforeEach } from "vitest";
import { assertResourceOwnership } from "@/lib/auth/guards";

const TEST_USER_ID = "507f1f77bcf86cd799439011";

const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => mockCookieStore),
}));

vi.mock("@/lib/db/mongodb", () => ({
  connectToDatabase: vi.fn(async () => ({})),
  isDatabaseConfigured: vi.fn(() => true),
  DatabaseConfigurationError: class DatabaseConfigurationError extends Error {},
}));

const mockUserFindById = vi.fn();
vi.mock("@/lib/db/models/User", () => ({
  User: {
    findById: (...args: unknown[]) => mockUserFindById(...args),
    countDocuments: vi.fn(async () => 2),
    find: vi.fn(() => ({
      select: () => ({
        sort: () => ({
          limit: () => ({
            lean: async () => [],
          }),
        }),
      }),
    })),
  },
}));

vi.mock("@/lib/db/models/SystemConfig", () => ({
  SystemConfig: {
    findOne: vi.fn(() => ({
      lean: async () => ({
        features: { cameraEnabled: true },
        privacy: { maxSavedCaptureSizeKb: 1500 },
      }),
    })),
  },
}));

vi.mock("@/lib/db/models/Task", () => ({
  Task: {
    find: vi.fn(() => ({
      sort: () => ({
        limit: () => ({
          lean: async () => [],
        }),
      }),
      select: () => ({
        lean: async () => [],
      }),
    })),
  },
}));

vi.mock("@/lib/db/models/PrivacyPreference", () => ({
  PrivacyPreference: {
    findOne: vi.fn(async () => ({
      cameraPermissionStatus: "granted",
      allowPhotoSaving: false,
    })),
  },
}));

import { GET as getTasks } from "@/app/api/tasks/route";
import { GET as getAdminOverview } from "@/app/api/admin/overview/route";
import { POST as analyzeCamera } from "@/app/api/camera/analyze/route";
import { createSessionToken } from "@/lib/auth/session";

describe("Authorization & Privacy Controls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces per-user resource ownership checks", () => {
    expect(assertResourceOwnership(TEST_USER_ID, TEST_USER_ID)).toBe(true);
    expect(
      assertResourceOwnership(TEST_USER_ID, "507f1f77bcf86cd799439022")
    ).toBe(false);
  });

  it("blocks unauthenticated requests to protected task routes", async () => {
    mockCookieStore.get.mockReturnValue(undefined);
    const req = new Request("http://localhost:3000/api/tasks");
    const res = await getTasks(req);
    expect(res.status).toBe(401);
  });

  it("blocks non-admin users from accessing admin overview", async () => {
    const userToken = await createSessionToken({
      sub: TEST_USER_ID,
      email: "regular@anuvex.ai",
      name: "Regular User",
      role: "user",
    });

    mockCookieStore.get.mockReturnValue({ value: userToken });
    mockUserFindById.mockResolvedValue({
      _id: TEST_USER_ID,
      email: "regular@anuvex.ai",
      name: "Regular User",
      role: "user",
      status: "active",
    });

    const res = await getAdminOverview();
    expect(res.status).toBe(403);
  });

  it("requires explicitVisualConsent: true before camera image analysis", async () => {
    const userToken = await createSessionToken({
      sub: TEST_USER_ID,
      email: "regular@anuvex.ai",
      name: "Regular User",
      role: "user",
    });

    mockCookieStore.get.mockReturnValue({ value: userToken });
    mockUserFindById.mockResolvedValue({
      _id: TEST_USER_ID,
      email: "regular@anuvex.ai",
      name: "Regular User",
      role: "user",
      status: "active",
    });

    const req = new Request("http://localhost:3000/api/camera/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        prompt: "Read text",
        explicitVisualConsent: false,
      }),
    });

    const res = await analyzeCamera(req);
    expect(res.status).toBe(400);
  });

  it("middleware redirects unauthenticated /dashboard and non-admin /admin requests", async () => {
    const { NextRequest } = await import("next/server");
    const { middleware } = await import("@/middleware");

    const unauthReq = new NextRequest("http://localhost:3000/dashboard");
    const unauthRes = await middleware(unauthReq);
    expect(unauthRes.status).toBe(307);
    expect(unauthRes.headers.get("location")).toContain("/auth");

    const userToken = await createSessionToken({
      sub: TEST_USER_ID,
      email: "regular@anuvex.ai",
      name: "Regular User",
      role: "user",
    });
    const nonAdminReq = new NextRequest("http://localhost:3000/admin", {
      headers: { cookie: `anuvex_session=${userToken}` },
    });
    const nonAdminRes = await middleware(nonAdminReq);
    expect(nonAdminRes.status).toBe(307);
    expect(nonAdminRes.headers.get("location")).toContain("/admin/login");

    const nonAdminSubReq = new NextRequest("http://localhost:3000/admin/users", {
      headers: { cookie: `anuvex_session=${userToken}` },
    });
    const nonAdminSubRes = await middleware(nonAdminSubReq);
    expect(nonAdminSubRes.status).toBe(307);
    expect(nonAdminSubRes.headers.get("location")).toContain("/admin/login");
  });
});
