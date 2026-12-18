import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/api/helpers";
import { User } from "@/lib/db/models/User";
import { Task } from "@/lib/db/models/Task";
import { Goal } from "@/lib/db/models/Goal";
import { DailyPlan } from "@/lib/db/models/DailyPlan";
import { UsageMetric } from "@/lib/db/models/UsageMetric";
import { SystemConfig } from "@/lib/db/models/SystemConfig";
import { getProviderCredentialStatus, resolveAIConfig } from "@/lib/ai/provider";

export async function GET() {
  try {
    const auth = await requireAdminUser();
    if (!auth.ok) return auth.response;

    const [
      totalUsers,
      activeUsers,
      totalTasks,
      completedTasks,
      totalGoals,
      totalPlans,
      recentMetrics,
      sysConfig,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ status: "active" }),
      Task.countDocuments({}),
      Task.countDocuments({ status: "completed" }),
      Goal.countDocuments({}),
      DailyPlan.countDocuments({}),
      UsageMetric.find({})
        .sort({ createdAt: -1 })
        .limit(50)
        .select("endpoint provider aiModel status latencyMs errorMessage createdAt")
        .lean(),
      SystemConfig.findOne({ key: "global" }).lean(),
    ]);

    let aiHealthy = false;
    let aiStatusMessage = "Configured";
    try {
      await resolveAIConfig();
      aiHealthy = true;
    } catch (err) {
      aiStatusMessage =
        err instanceof Error ? err.message : "AI provider not configured";
    }

    const totalAiCalls = recentMetrics.length;
    const errorCalls = recentMetrics.filter((m) => m.status !== "success").length;
    const avgLatencyMs =
      totalAiCalls > 0
        ? Math.round(
            recentMetrics.reduce((s, m) => s + (m.latencyMs || 0), 0) /
              totalAiCalls
          )
        : 0;

    const endpointCounts = new Map<string, { success: number; error: number }>();
    for (const m of recentMetrics) {
      const entry = endpointCounts.get(m.endpoint) ?? { success: 0, error: 0 };
      if (m.status === "success") entry.success += 1;
      else entry.error += 1;
      endpointCounts.set(m.endpoint, entry);
    }
    const endpointBreakdown = Array.from(endpointCounts.entries()).map(
      ([endpoint, counts]) => ({
        endpoint: endpoint.replace("/api/", ""),
        ...counts,
      })
    );

    return NextResponse.json({
      stats: {
        totalUsers,
        activeUsers,
        suspendedUsers: totalUsers - activeUsers,
        totalTasks,
        completedTasks,
        totalGoals,
        totalPlans,
        aiCallsRecent: totalAiCalls,
        aiErrorsRecent: errorCalls,
        avgLatencyMs,
      },
      endpointBreakdown,
      health: {
        databaseConnected: true,
        aiConfigured: aiHealthy,
        aiStatusMessage,
        providerCredentialsPresent: getProviderCredentialStatus(),
      },
      recentErrors: recentMetrics
        .filter((m) => m.status !== "success")
        .slice(0, 10)
        .map((m) => ({
          id: m._id.toString(),
          endpoint: m.endpoint,
          provider: m.provider,
          status: m.status,
          errorMessage: m.errorMessage,
          createdAt: m.createdAt,
        })),
      config: sysConfig,
      privacyGuarantee:
        "Admin endpoints strictly exclude private conversation transcripts, personal memories, camera frames, and microphone audio.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
