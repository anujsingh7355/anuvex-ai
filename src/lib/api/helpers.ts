import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DatabaseConfigurationError } from "@/lib/db/mongodb";
import { AIConfigurationError } from "@/lib/ai/provider";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  if (error instanceof DatabaseConfigurationError) {
    return NextResponse.json(
      {
        error: error.message,
        code: "DB_NOT_CONFIGURED",
        setupRequired: true,
      },
      { status: 503 }
    );
  }

  if (error instanceof AIConfigurationError) {
    return NextResponse.json(
      {
        error: error.message,
        code: "AI_NOT_CONFIGURED",
        provider: error.provider,
        requiredEnvVar: error.requiredEnvVar,
        setupRequired: true,
      },
      { status: 503 }
    );
  }

  console.error("[Anuvex API Error]", error);
  return NextResponse.json(
    {
      error:
        error instanceof Error
          ? error.message
          : "An unexpected server error occurred.",
    },
    { status: 500 }
  );
}
