"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Database,
  Lock,
  Save,
  ShieldAlert,
  Users,
  RefreshCw,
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

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  preferredLanguage: string;
  lastLoginAt: string | null;
}

interface AuditLogRow {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  ipAddress: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const { user, authLoading, logout } = useApp();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [aiProvider, setAiProvider] = useState("openai");
  const [aiModel, setAiModel] = useState("gpt-4o-mini");
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState("https://api.openai.com/v1");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [motivationEnabled, setMotivationEnabled] = useState(true);
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [defaultRetentionDays, setDefaultRetentionDays] = useState(30);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const [ovRes, uRes, cfgRes, logRes] = await Promise.all([
      fetch("/api/admin/overview"),
      fetch("/api/admin/users"),
      fetch("/api/admin/config"),
      fetch("/api/admin/audit-logs"),
    ]);

    if (ovRes.ok) {
      setOverview((await ovRes.json()) as AdminOverview);
    }
    if (uRes.ok) {
      const uData = (await uRes.json()) as { users: AdminUserRow[] };
      setUsers(uData.users);
    }
    if (cfgRes.ok) {
      const cData = (await cfgRes.json()) as {
        config: {
          aiProvider: string;
          aiModel: string;
          openaiBaseUrl: string;
          features: {
            voiceEnabled: boolean;
            cameraEnabled: boolean;
            motivationEnabled: boolean;
            signupEnabled: boolean;
          };
          privacy: { defaultRetentionDays: number };
        };
      };
      setAiProvider(cData.config.aiProvider);
      setAiModel(cData.config.aiModel);
      setOpenaiBaseUrl(cData.config.openaiBaseUrl);
      setVoiceEnabled(cData.config.features.voiceEnabled);
      setCameraEnabled(cData.config.features.cameraEnabled);
      setMotivationEnabled(cData.config.features.motivationEnabled);
      setSignupEnabled(cData.config.features.signupEnabled);
      setDefaultRetentionDays(cData.config.privacy.defaultRetentionDays);
    }
    if (logRes.ok) {
      const lData = (await logRes.json()) as { logs: AuditLogRow[] };
      setLogs(lData.logs);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAdminData();
    }
  }, [user, loadAdminData]);

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiProvider,
          aiModel,
          openaiBaseUrl,
          features: {
            voiceEnabled,
            cameraEnabled,
            motivationEnabled,
            signupEnabled,
          },
          privacy: { defaultRetentionDays: Number(defaultRetentionDays) },
        }),
      });
      if (res.ok) {
        setNotice("System configuration saved and logged.");
        void loadAdminData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserStatus(u: AdminUserRow) {
    const nextStatus = u.status === "active" ? "suspended" : "active";
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      void loadAdminData();
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070b14] text-sm">
        Loading Administrator Console...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#070b14]">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-emerald-500 mx-auto" />
          <h1 className="text-xl font-bold">Administrator Access Required</h1>
          <p className="text-xs text-slate-500">
            Please sign in with an authorized administrator account.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/admin/login"
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Admin Login
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              User Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-emerald-500" />
            Anuvex AI — Admin Console
          </h1>
          <p className="text-xs text-slate-500">
            Anuvex Technologies · RBAC Operations & Health
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => void loadAdminData()}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Health
          </button>
          <Link
            href="/dashboard"
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700"
          >
            Open User Workspace
          </Link>
          <button
            type="button"
            onClick={logout}
            className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-500"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs flex items-center gap-2.5 text-emerald-600 dark:text-emerald-300">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            {overview?.privacyGuarantee ||
              "Privacy boundary enforced: Administrators cannot read private user conversations, personal memories, camera frames, or microphone recordings."}
          </span>
        </div>

        {overview && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
              <p className="text-xs text-slate-500 flex items-center justify-between">
                Users <Users className="w-4 h-4 text-indigo-500" />
              </p>
              <p className="text-2xl font-bold mt-2">
                {overview.stats.totalUsers}
              </p>
              <p className="text-[11px] text-slate-500">
                {overview.stats.activeUsers} active
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
              <p className="text-xs text-slate-500">Tasks / Completed</p>
              <p className="text-2xl font-bold mt-2">
                {overview.stats.completedTasks}/{overview.stats.totalTasks}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
              <p className="text-xs text-slate-500">Goals & Plans</p>
              <p className="text-2xl font-bold mt-2">
                {overview.stats.totalGoals} / {overview.stats.totalPlans}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
              <p className="text-xs text-slate-500 flex items-center justify-between">
                AI Latency <Activity className="w-4 h-4 text-sky-500" />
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
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Provider & Feature Config */}
          <form
            onSubmit={saveConfig}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold">
              AI Provider & Feature Configuration
            </h2>
            {notice && (
              <p className="text-xs text-emerald-500 bg-emerald-500/10 p-2.5 rounded-xl">
                {notice}
              </p>
            )}

            <div className="space-y-1 text-xs">
              <label className="font-medium">Active AI Provider</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="openai">OpenAI (OPENAI_API_KEY)</option>
                <option value="gemini">Google Gemini (GEMINI_API_KEY)</option>
                <option value="anthropic">Anthropic (ANTHROPIC_API_KEY)</option>
                <option value="ai_gateway">
                  Vercel AI Gateway (AI_GATEWAY_API_KEY)
                </option>
                <option value="openai_compatible">
                  OpenAI-Compatible Endpoint
                </option>
              </select>
            </div>

            <div className="space-y-1 text-xs">
              <label className="font-medium">Model Identifier</label>
              <input
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>

            <div className="space-y-1 text-xs">
              <label className="font-medium">Base URL (OpenAI / Gateway)</label>
              <input
                value={openaiBaseUrl}
                onChange={(e) => setOpenaiBaseUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <p className="font-semibold">Feature Flags & Retention</p>
              <label className="flex items-center justify-between">
                <span>Voice Assistant Enabled</span>
                <input
                  type="checkbox"
                  checked={voiceEnabled}
                  onChange={(e) => setVoiceEnabled(e.target.checked)}
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Camera Assistant Enabled</span>
                <input
                  type="checkbox"
                  checked={cameraEnabled}
                  onChange={(e) => setCameraEnabled(e.target.checked)}
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Daily Motivation Enabled</span>
                <input
                  type="checkbox"
                  checked={motivationEnabled}
                  onChange={(e) => setMotivationEnabled(e.target.checked)}
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Public Sign-ups Enabled</span>
                <input
                  type="checkbox"
                  checked={signupEnabled}
                  onChange={(e) => setSignupEnabled(e.target.checked)}
                />
              </label>
              <div className="flex items-center justify-between pt-1">
                <span>Default Retention Days</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={defaultRetentionDays}
                  onChange={(e) =>
                    setDefaultRetentionDays(Number(e.target.value))
                  }
                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          </form>

          {/* Users Management */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
            <h2 className="text-sm font-semibold">User Accounts</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-3 font-medium">{u.name}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{u.email}</td>
                      <td className="py-2.5 pr-3 uppercase">{u.role}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] ${
                            u.status === "active"
                              ? "bg-emerald-500/15 text-emerald-500"
                              : "bg-rose-500/15 text-rose-500"
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2.5">
                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => void toggleUserStatus(u)}
                            className="text-indigo-500 hover:underline"
                          >
                            {u.status === "active" ? "Suspend" : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* AI Endpoint Usage Chart */}
        {overview?.endpointBreakdown && overview.endpointBreakdown.length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
            <h2 className="text-sm font-semibold">AI Endpoint Usage & Errors</h2>
            <div className="h-52 w-full">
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
          </div>
        )}

        {/* Audit Logs & Errors */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
            <h2 className="text-sm font-semibold">Recent AI / API Errors</h2>
            {overview?.recentErrors.length ? (
              <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
                {overview.recentErrors.map((err) => (
                  <div
                    key={err.id}
                    className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3"
                  >
                    <p className="font-semibold text-rose-500">
                      {err.endpoint} ({err.provider})
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                      {err.errorMessage}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No recent errors recorded.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
            <h2 className="text-sm font-semibold">Security Audit Logs</h2>
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold">{l.action}</p>
                    <p className="text-slate-500">
                      {l.actorEmail} ({l.actorRole}) · {l.ipAddress}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {new Date(l.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
