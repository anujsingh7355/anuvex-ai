"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Mail, ShieldAlert } from "lucide-react";
import { SetupBanner } from "@/components/ui/SetupBanner";
import { useApp } from "@/components/providers/AppProviders";

export default function AdminLoginPage() {
  const router = useRouter();
  const { refreshUser } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState<boolean>(true);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: { database?: { configured?: boolean } }) => {
        if (data.database && data.database.configured === false) {
          setDbReady(false);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Administrator authentication failed.");
        return;
      }
      await refreshUser();
      router.push("/admin");
    } catch {
      setError("Network error connecting to admin login endpoint.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#070b14]">
      <div className="w-full max-w-md rounded-3xl border border-emerald-500/30 bg-white dark:bg-[#0f172a] p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-500"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </Link>
          <span className="text-[11px] font-semibold text-emerald-500">
            Anuvex Admin Portal
          </span>
        </div>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">Administrator Sign In</h1>
          <p className="text-xs text-slate-500">
            Protected by RBAC, rate limiting, and audit logging. Initial admin is
            provisioned from server environment variables (ADMIN_EMAIL / ADMIN_PASSWORD).
          </p>
        </div>

        {!dbReady && (
          <SetupBanner
            title="Database Setup Required"
            message="Configure MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD in Vercel Environment Variables (and redeploy) or .env.local before signing in."
            requiredEnvVar="MONGODB_URI"
          />
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1 text-xs">
            <label className="font-medium">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@anuvex.ai"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className="font-medium">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Sign In to Admin Panel
          </button>
        </form>
      </div>
    </div>
  );
}
