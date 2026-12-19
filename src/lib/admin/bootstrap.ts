import { User } from "@/lib/db/models/User";
import { PrivacyPreference } from "@/lib/db/models/PrivacyPreference";
import { SystemConfig } from "@/lib/db/models/SystemConfig";
import { hashPassword } from "@/lib/auth/password";

/**
 * Provisions the initial administrator from environment variables if configured
 * and not yet present in MongoDB. Never hardcodes credentials in source code.
 */
export async function ensureInitialAdminFromEnv(): Promise<{
  configured: boolean;
  email: string | null;
}> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  const adminName = process.env.ADMIN_NAME?.trim() || "Anuvex Administrator";

  if (!adminEmail || !adminPassword) {
    return { configured: false, email: null };
  }

  const existing = await User.findOne({ email: adminEmail });
  if (!existing) {
    const passwordHash = await hashPassword(adminPassword);
    const adminUser = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "admin",
      status: "active",
      profile: {
        preferredLanguage: "en",
        onboardingCompleted: true,
      },
    });
    await PrivacyPreference.create({ userId: adminUser._id });
  } else if (existing.role !== "admin") {
    existing.role = "admin";
    await existing.save();
  }

  const envProvider = (process.env.AI_PROVIDER?.trim() || "openai") as
    | "openai"
    | "gemini"
    | "anthropic"
    | "openai_compatible"
    | "ai_gateway";
  const envModel =
    process.env.AI_MODEL?.trim() ||
    (envProvider === "gemini"
      ? "gemini-2.5-flash"
      : envProvider === "anthropic"
      ? "claude-3-5-sonnet-latest"
      : "gpt-4o-mini");

  await SystemConfig.findOneAndUpdate(
    { key: "global" },
    {
      $setOnInsert: {
        key: "global",
        aiProvider: envProvider,
        aiModel: envModel,
        openaiBaseUrl:
          process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
      },
    },
    { upsert: true }
  );

  return { configured: true, email: adminEmail };
}
