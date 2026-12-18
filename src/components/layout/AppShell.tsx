"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  CalendarDays,
  Calendar,
  Sparkles,
  Target,
  Brain,
  Camera,
  Mic,
  CheckSquare,
  Settings,
  ShieldCheck,
  HelpCircle,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ShieldAlert,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { AssistantOrb } from "@/components/ai/AssistantOrb";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Chat", icon: MessageSquare },
  { href: "/voice", label: "Voice Assistant", icon: Mic },
  { href: "/planner", label: "Daily Plan", icon: CalendarDays },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/tasks", label: "Tasks & Reminders", icon: CheckSquare },
  { href: "/motivation", label: "Motivation", icon: Sparkles },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/camera", label: "Camera", icon: Camera },
  { href: "/privacy", label: "Privacy & Permissions", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help", label: "Help", icon: HelpCircle },
];

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, user, authLoading, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const notifiedIdsRef = React.useRef<Set<string>>(new Set());
  const [dueReminders, setDueReminders] = useState<
    Array<{ id: string; title: string; reminderAt: string }>
  >([]);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function checkDueReminders() {
      try {
        const res = await fetch("/api/tasks?status=pending");
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          tasks: Array<{
            id: string;
            title: string;
            reminderAt: string | null;
            reminderSent?: boolean;
          }>;
        };
        const now = Date.now();
        const due = data.tasks
          .filter(
            (t) =>
              t.reminderAt &&
              !t.reminderSent &&
              new Date(t.reminderAt).getTime() <= now
          )
          .map((t) => ({
            id: t.id,
            title: t.title,
            reminderAt: t.reminderAt!,
          }));
        if (!cancelled) {
          setDueReminders(due);
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            for (const rem of due) {
              if (!notifiedIdsRef.current.has(rem.id)) {
                notifiedIdsRef.current.add(rem.id);
                new Notification("Anuvex AI Reminder", {
                  body: rem.title,
                });
              }
            }
          }
        }
      } catch {
        // ignore network issues
      }
    }
    void checkDueReminders();
    const timer = setInterval(checkDueReminders, 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user]);

  async function handleReminderAction(
    id: string,
    action: "complete" | "dismiss"
  ) {
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        action === "complete"
          ? { status: "completed", reminderSent: true }
          : { reminderAt: null }
      ),
    });
    setDueReminders((prev) => prev.filter((r) => r.id !== id));
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070b14]">
        <AssistantOrb state="thinking" size="md" label="Loading Anuvex AI..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#070b14]">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-5 shadow-xl">
          <AssistantOrb state="idle" size="md" label="Authentication Required" />
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Sign in to Anuvex AI
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Your workspace, personal memory, tasks, and goals are protected per user account.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/auth"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition"
            >
              Log In / Sign Up
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-3">
          <AssistantOrb state="idle" size="sm" />
          <div>
            <p className="font-bold text-base tracking-tight text-slate-900 dark:text-white">
              Anuvex AI
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              by Anuvex Technologies
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/25"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user.role === "admin" && (
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition mt-2 border ${
              pathname === "/admin"
                ? "bg-emerald-600 text-white border-emerald-500"
                : "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Admin Dashboard</span>
          </Link>
        )}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/70">
          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {user.name}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" /> Light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-500" /> Dark
              </>
            )}
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0b1120] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#0b1120]/85 backdrop-blur-md px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Quick Navigation (Ctrl+K)"
            >
              <Search className="w-3 h-3" /> Quick Jump
              <kbd className="px-1 rounded bg-slate-200 dark:bg-slate-800 text-[10px]">
                ⌘K
              </kbd>
            </button>
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
              {user.profile.preferredLanguage.toUpperCase()}
            </span>
            <Link
              href="/privacy"
              className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Privacy Controls
            </Link>
          </div>
        </header>

        {cmdOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] shadow-2xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to page (Chat, Planner, Goals, Camera...)"
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                {NAV_ITEMS.filter((item) =>
                  item.label.toLowerCase().includes(cmdQuery.toLowerCase())
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        setCmdQuery("");
                        router.push(item.href);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium hover:bg-indigo-600 hover:text-white transition text-left"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {dueReminders.length > 0 && (
            <div className="mb-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-300">
                Due Reminders ({dueReminders.length})
              </p>
              <div className="space-y-2">
                {dueReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white/60 dark:bg-slate-900/60 px-3 py-2 rounded-xl"
                  >
                    <span className="font-medium">{rem.title}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReminderAction(rem.id, "complete")}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-medium"
                      >
                        Mark Done
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReminderAction(rem.id, "dismiss")}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
