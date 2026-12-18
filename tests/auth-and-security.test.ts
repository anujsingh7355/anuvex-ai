import { describe, it, expect, beforeEach } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSessionToken, verifySessionToken } from "@/lib/auth/session";
import {
  checkRateLimit,
  clearRateLimitBucketsForTest,
} from "@/lib/security/rate-limit";

describe("Authentication & Security Utilities", () => {
  beforeEach(() => {
    clearRateLimitBucketsForTest();
  });

  it("hashes and verifies passwords securely with bcrypt", async () => {
    const plain = "AnuvexStrongPass#2026";
    const hash = await hashPassword(plain);

    expect(hash).not.toBe(plain);
    expect(await verifyPassword(plain, hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens with role claims", async () => {
    const token = await createSessionToken({
      sub: "user_123",
      email: "user@anuvex.ai",
      name: "Aarav",
      role: "user",
    });

    const payload = await verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe("user_123");
    expect(payload?.email).toBe("user@anuvex.ai");
    expect(payload?.role).toBe("user");
  });

  it("rejects tampered JWT tokens", async () => {
    const token = await createSessionToken({
      sub: "user_123",
      email: "user@anuvex.ai",
      name: "Aarav",
      role: "user",
    });
    const tampered = `${token.slice(0, -5)}xxxxx`;
    const payload = await verifySessionToken(tampered);
    expect(payload).toBeNull();
  });

  it("enforces sliding-window rate limits", () => {
    const key = "login:127.0.0.1";
    expect(checkRateLimit(key, { limit: 2, windowMs: 60000 }).allowed).toBe(true);
    expect(checkRateLimit(key, { limit: 2, windowMs: 60000 }).allowed).toBe(true);
    const blocked = checkRateLimit(key, { limit: 2, windowMs: 60000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
