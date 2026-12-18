"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SetupBanner } from "@/components/ui/SetupBanner";
import { useApp } from "@/components/providers/AppProviders";

interface PlanBlock {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  category:
    | "priority"
    | "work"
    | "study"
    | "break"
    | "meal"
    | "business"
    | "skill"
    | "review";
  completed: boolean;
  notes?: string;
}

interface DailyPlanData {
  date: string;
  topThreePriorities: string[];
  blocks: PlanBlock[];
  endOfDayReview?: {
    wins: string;
    blockers: string;
    moodScore: number | null;
    reflection: string;
    completedAt?: string | null;
  };
}

export default function DailyPlannerPage() {
  const { user, refreshUser } = useApp();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [plan, setPlan] = useState<DailyPlanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  // Setup wizard fields
  const [mainGoalsText, setMainGoalsText] = useState("");
  const [projectsText, setProjectsText] = useState("");
  const [workSchedule, setWorkSchedule] = useState("09:00 - 18:00");
  const [wakeTime, setWakeTime] = useState("06:30");
  const [sleepTime, setSleepTime] = useState("23:00");
  const [availableHours, setAvailableHours] = useState(8);
  const [priorityTasksText, setPriorityTasksText] = useState("");
  const [focusNotes, setFocusNotes] = useState("");

  // New manual block
  const [newStart, setNewStart] = useState("18:30");
  const [newEnd, setNewEnd] = useState("19:30");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<PlanBlock["category"]>("skill");

  // End-of-day review
  const [wins, setWins] = useState("");
  const [blockers, setBlockers] = useState("");
  const [reflection, setReflection] = useState("");
  const [moodScore, setMoodScore] = useState(8);

  const [setupBanner, setSetupBanner] = useState<{
    message: string;
    requiredEnvVar?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setMainGoalsText(user.profile.mainGoals.join(", "));
      setProjectsText(user.profile.importantProjects.join(", "));
      setWorkSchedule(user.profile.workSchedule || "09:00 - 18:00");
      setWakeTime(user.profile.wakeTime || "06:30");
      setSleepTime(user.profile.sleepTime || "23:00");
      setAvailableHours(user.profile.availableHoursPerDay || 8);
      if (!user.profile.onboardingCompleted) {
        setShowSetupWizard(true);
      }
    }
  }, [user]);

  const loadPlan = useCallback(async (targetDate: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/planner?date=${targetDate}`);
      if (res.ok) {
        const data = (await res.json()) as { plan: DailyPlanData | null };
        setPlan(data.plan);
        if (data.plan?.endOfDayReview) {
          setWins(data.plan.endOfDayReview.wins || "");
          setBlockers(data.plan.endOfDayReview.blockers || "");
          setReflection(data.plan.endOfDayReview.reflection || "");
          setMoodScore(data.plan.endOfDayReview.moodScore || 8);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlan(date);
  }, [date, loadPlan]);

  async function saveProfileAndGenerate(e?: React.FormEvent) {
    e?.preventDefault();
    setGenerating(true);
    setError(null);
    setSetupBanner(null);

    const mainGoals = mainGoalsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const importantProjects = projectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const priorityTasks = priorityTasksText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            mainGoals,
            importantProjects,
            workSchedule,
            wakeTime,
            sleepTime,
            availableHoursPerDay: Number(availableHours),
            onboardingCompleted: true,
          },
        }),
      });
      await refreshUser();

      const res = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          mainGoals,
          importantProjects,
          workSchedule,
          wakeTime,
          sleepTime,
          availableHours: Number(availableHours),
          priorityTasks,
          focusNotes,
        }),
      });

      const data = (await res.json()) as {
        plan?: DailyPlanData;
        error?: string;
        code?: string;
        requiredEnvVar?: string;
      };
      if (!res.ok) {
        if (data.code === "AI_NOT_CONFIGURED") {
          setSetupBanner({
            message: data.error || "AI provider API key required.",
            requiredEnvVar: data.requiredEnvVar,
          });
        }
        setError(data.error || "Failed to generate daily plan.");
        return;
      }

      if (data.plan) {
        setPlan(data.plan);
        setShowSetupWizard(false);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function toggleBlock(blockId: string) {
    if (!plan) return;
    const updatedBlocks = plan.blocks.map((b) =>
      b.id === blockId ? { ...b, completed: !b.completed } : b
    );
    setPlan({ ...plan, blocks: updatedBlocks });
    await fetch("/api/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, blocks: updatedBlocks }),
    });
  }

  async function deleteBlock(blockId: string) {
    if (!plan) return;
    const updatedBlocks = plan.blocks.filter((b) => b.id !== blockId);
    setPlan({ ...plan, blocks: updatedBlocks });
    await fetch("/api/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, blocks: updatedBlocks }),
    });
  }

  async function addManualBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const block: PlanBlock = {
      id: `blk_${Date.now()}`,
      startTime: newStart,
      endTime: newEnd,
      title: newTitle.trim(),
      category: newCategory,
      completed: false,
    };
    const updatedBlocks = [...(plan?.blocks || []), block].sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    setNewTitle("");
    const res = await fetch("/api/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, blocks: updatedBlocks }),
    });
    if (res.ok) {
      const data = (await res.json()) as { plan: DailyPlanData };
      setPlan(data.plan);
    }
  }

  async function saveEndOfDayReview(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        endOfDayReview: { wins, blockers, reflection, moodScore: Number(moodScore) },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { plan: DailyPlanData };
      setPlan(data.plan);
    }
  }

  return (
    <AppShell
      title="Personal Daily Planner"
      subtitle="AI-tailored time-blocking with top 3 priorities, breaks, skill time & evening review"
    >
      <div className="space-y-6">
        {setupBanner && (
          <SetupBanner
            message={setupBanner.message}
            requiredEnvVar={setupBanner.requiredEnvVar}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4">
          <div className="flex items-center gap-3">
            <CalendarDays className="w-5 h-5 text-indigo-500" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
            <button
              type="button"
              onClick={() => {
                const tom = new Date(Date.now() + 86400000)
                  .toISOString()
                  .slice(0, 10);
                setDate(tom);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Tomorrow
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSetupWizard((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {showSetupWizard ? "Hide Preferences" : "Customize Schedule Setup"}
            </button>
            <button
              type="button"
              disabled={generating}
              onClick={() => void saveProfileAndGenerate()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {generating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {plan ? "Regenerate AI Plan" : "Generate AI Plan"}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
            {error}
          </p>
        )}

        {/* Initial / Custom Planning Setup */}
        {showSetupWizard && (
          <form
            onSubmit={saveProfileAndGenerate}
            className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-6 space-y-4"
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-indigo-500">
              <Sparkles className="w-4 h-4" /> Planning Profile & Routine Setup
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Main Goals (comma-separated)</label>
                <input
                  value={mainGoalsText}
                  onChange={(e) => setMainGoalsText(e.target.value)}
                  placeholder="Grow SaaS, DSA practice, Fitness"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Important Projects</label>
                <input
                  value={projectsText}
                  onChange={(e) => setProjectsText(e.target.value)}
                  placeholder="Anuvex Launch, Client Proposal"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Work / College Schedule</label>
                <input
                  value={workSchedule}
                  onChange={(e) => setWorkSchedule(e.target.value)}
                  placeholder="09:00 - 18:00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Wake Time</label>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Sleep Time</label>
                <input
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Available Working Hours</label>
                <input
                  type="number"
                  min={1}
                  max={18}
                  value={availableHours}
                  onChange={(e) => setAvailableHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-medium">Today&apos;s Priority Tasks & Deadlines</label>
                <input
                  value={priorityTasksText}
                  onChange={(e) => setPriorityTasksText(e.target.value)}
                  placeholder="Finish pitch deck by 5 PM, Revise System Design"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Extra Focus Notes</label>
                <input
                  value={focusNotes}
                  onChange={(e) => setFocusNotes(e.target.value)}
                  placeholder="Include 45m evening walk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500"
            >
              Save Setup & Build My Plan
            </button>
          </form>
        )}

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading daily plan...
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Time Blocks */}
            <div className="lg:col-span-8 space-y-4">
              {plan?.topThreePriorities && plan.topThreePriorities.length > 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2">
                  <h2 className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    Top 3 Priorities for {date}
                  </h2>
                  <ol className="list-decimal list-inside space-y-1 text-sm">
                    {plan.topThreePriorities.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
                <h2 className="text-sm font-semibold">Time-Blocked Schedule</h2>
                {!plan || plan.blocks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    No blocks scheduled for {date}. Click &ldquo;Generate AI Plan&rdquo; or add a custom block below.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {plan.blocks.map((b) => (
                      <div
                        key={b.id}
                        className={`flex items-start gap-2 p-3.5 rounded-xl border transition ${
                          b.completed
                            ? "border-emerald-500/30 bg-emerald-500/5 opacity-75"
                            : "border-slate-200 dark:border-slate-800 hover:border-indigo-500/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void toggleBlock(b.id)}
                          className="flex-1 text-left flex items-start gap-3 min-w-0"
                        >
                          {b.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-indigo-500 font-semibold">
                                {b.startTime}–{b.endTime}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] uppercase bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {b.category}
                              </span>
                            </div>
                            <p
                              className={`text-sm font-medium mt-1 ${
                                b.completed ? "line-through" : ""
                              }`}
                            >
                              {b.title}
                            </p>
                            {b.notes && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                {b.notes}
                              </p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteBlock(b.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 shrink-0"
                          title="Delete block"
                          aria-label="Delete schedule block"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add custom block */}
                <form
                  onSubmit={addManualBlock}
                  className="pt-3 border-t border-slate-200 dark:border-slate-800 grid sm:grid-cols-12 gap-2"
                >
                  <input
                    type="time"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="sm:col-span-2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <input
                    type="time"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="sm:col-span-2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Add custom block..."
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as PlanBlock["category"])
                    }
                    className="sm:col-span-2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="priority">Priority</option>
                    <option value="work">Work</option>
                    <option value="study">Study</option>
                    <option value="business">Business</option>
                    <option value="skill">Skill</option>
                    <option value="break">Break</option>
                    <option value="meal">Meal</option>
                    <option value="review">Review</option>
                  </select>
                  <button
                    type="submit"
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>
              </div>
            </div>

            {/* End of Day Review */}
            <div className="lg:col-span-4">
              <form
                onSubmit={saveEndOfDayReview}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4"
              >
                <h2 className="text-sm font-semibold">End-of-Day Review</h2>
                <div className="space-y-1 text-xs">
                  <label className="font-medium">Today&apos;s Wins</label>
                  <textarea
                    rows={2}
                    value={wins}
                    onChange={(e) => setWins(e.target.value)}
                    placeholder="What went well today?"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium">Blockers / Carry-over</label>
                  <textarea
                    rows={2}
                    value={blockers}
                    onChange={(e) => setBlockers(e.target.value)}
                    placeholder="What slowed you down?"
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium">Energy / Focus Score ({moodScore}/10)</label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={moodScore}
                    onChange={(e) => setMoodScore(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1 text-xs">
                  <label className="font-medium">Evening Reflection</label>
                  <textarea
                    rows={2}
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    placeholder="One improvement for tomorrow..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Save Evening Review
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
