"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Lock,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { AdminShell } from "@/components/admin/AdminShell";
import { useApp } from "@/components/providers/AppProviders";

interface AdminOverview {
  stats: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalTasks: number;
    completedTasks: number;
    totalGoals: number;
    totalPlans: number;
    aiCallsRecent: number;
    aiErrorsRecent: number;
    avgLatencyMs: number;
  };
  health: {
    databaseConnected: boolean;
    aiConfigured: boolean;
    aiStatusMessage: string;
    providerCredentialsPresent: Record<string, boolean>;
  };
  recentErrors: Array<{
    id: string;
    endpoint: string;
    provider: string;
    status: string;
    errorMessage: string;
    createdAt: string;
  }>;
  privacyGuarantee: string;
  endpointBreakdown?: Array<{
    endpoint: string;
    success: number;
    error: number;
  }>;
}

export default function AdminOverviewPage() {
  const { user } = useApp();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.ok) {
        setOverview((await res.json()) as AdminOverview);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadOverview();
    }
  }, [user, loadOverview]);

  return (
    <AdminShell
      title="Operations Overview & System Health"
      subtitle="Anuvex Technologies · Platform telemetry, health checks & aggregate metrics"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs text-emerald-700 dark:text-emerald-300">
          <span className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            {overview?.privacyGuarantee ||
              "Privacy boundary enforced: Administrators cannot read private chats, personal memories, camera frames, or microphone recordings."}
          </span>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="px-3 py-1.5 rounded-xl border border-emerald-500/40 font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-500/10"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Health
          </button>
        </div>

        {overview && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
                <p className="text-xs text-slate-500 flex items-center justify-between">
                  Total Users <Users className="w-4 h-4 text-indigo-500" />
                </p>
                <p className="text-2xl font-bold mt-2">
                  {overview.stats.totalUsers}
                </p>
                <p className="text-[11px] text-slate-500">
                  {overview.stats.activeUsers} active · {overview.stats.suspendedUsers} suspended
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
                <p className="text-xs text-slate-500">Tasks Completed</p>
                <p className="text-2xl font-bold mt-2">
                  {overview.stats.completedTasks}/{overview.stats.totalTasks}
                </p>
                <p className="text-[11px] text-slate-500">Aggregate count</p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
                <p className="text-xs text-slate-500">Goals & Plans</p>
                <p className="text-2xl font-bold mt-2">
                  {overview.stats.totalGoals} / {overview.stats.totalPlans}
                </p>
                <p className="text-[11px] text-slate-500">Tracked entities</p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
                <p className="text-xs text-slate-500 flex items-center justify-between">
                  AI Avg Latency <Activity className="w-4 h-4 text-sky-500" />
                </p>
                <p className="text-2xl font-bold mt-2">
                  {overview.stats.avgLatencyMs}ms
                </p>
                <p className="text-[11px] text-slate-500">
                  {overview.stats.aiErrorsRecent} recent errors
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
                <p className="text-xs text-slate-500 flex items-center justify-between">
                  System Health <Database className="w-4 h-4 text-emerald-500" />
                </p>
                <p className="text-sm font-bold mt-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  DB Connected
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  AI: {overview.health.aiConfigured ? "Ready" : "Key Missing"}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
                <h2 className="text-sm font-semibold">
                  AI Endpoint Usage & Error Telemetry
                </h2>
                {overview.endpointBreakdown && overview.endpointBreakdown.length > 0 ? (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.endpointBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#33415533" />
                        <XAxis dataKey="endpoint" fontSize={11} />
                        <YAxis allowDecimals={false} fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="success" name="Success" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="error" name="Errors" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 py-10 text-center">
                    No AI requests recorded yet.
                  </p>
                )}
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
                <h2 className="text-sm font-semibold">Provider Credentials Status</h2>
                <div className="space-y-2 text-xs">
                  {Object.entries(overview.health.providerCredentialsPresent).map(
                    ([provider, present]) => (
                      <div
                        key={provider}
                        className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800"
                      >
                        <span className="font-medium uppercase">{provider}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            present
                              ? "bg-emerald-500/15 text-emerald-500"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                          }`}
                        >
                          {present ? "KEY PRESENT" : "NOT SET"}
                        </span>
                      </div>
                    )
                  )}
                </div>

                {!overview.health.aiConfigured && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-600 dark:text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{overview.health.aiStatusMessage}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
              <h2 className="text-sm font-semibold">Recent API / AI Errors</h2>
              {overview.recentErrors.length === 0 ? (
                <p className="text-xs text-slate-500">No recent errors logged.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {overview.recentErrors.map((err) => (
                    <div
                      key={err.id}
                      className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 flex flex-wrap justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-rose-500">
                          {err.endpoint} ({err.provider})
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                          {err.errorMessage}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(err.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
