import { NextResponse } from "next/server";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongodb";
import { getProviderCredentialStatus, resolveAIConfig } from "@/lib/ai/provider";
import { SystemConfig } from "@/lib/db/models/SystemConfig";

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  let dbConnected = false;
  let dbError: string | null = null;

  if (dbConfigured) {
    try {
      await connectToDatabase();
      dbConnected = true;
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database connection failed";
    }
  } else {
    dbError = "MONGODB_URI is not configured in environment variables.";
  }

  let aiConfigured = false;
  let aiProvider = process.env.AI_PROVIDER || "openai";
  let aiModel = process.env.AI_MODEL || "gpt-4o-mini";
  let aiSetupMessage: string | null = null;

  try {
    const resolved = await resolveAIConfig();
    aiConfigured = true;
    aiProvider = resolved.provider;
    aiModel = resolved.model;
  } catch (err) {
    aiSetupMessage = err instanceof Error ? err.message : "AI provider unconfigured";
  }

  let features = {
    voiceEnabled: true,
    cameraEnabled: true,
    motivationEnabled: true,
    memoryEnabled: true,
    signupEnabled: true,
  };

  if (dbConnected) {
    const cfg = await SystemConfig.findOne({ key: "global" }).lean();
    if (cfg?.features) {
      features = cfg.features;
    }
  }

  return NextResponse.json({
    service: "Anuvex AI",
    company: "Anuvex Technologies",
    status: dbConnected && aiConfigured ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    database: {
      configured: dbConfigured,
      connected: dbConnected,
      error: dbError,
    },
    ai: {
      configured: aiConfigured,
      activeProvider: aiProvider,
      activeModel: aiModel,
      providerCredentialsPresent: getProviderCredentialStatus(),
      setupMessage: aiSetupMessage,
    },
    features,
  });
}
