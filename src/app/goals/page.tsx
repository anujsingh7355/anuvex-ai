"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  Target,
  Trash2,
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
import { AppShell } from "@/components/layout/AppShell";
import { SetupBanner } from "@/components/ui/SetupBanner";

interface MilestoneItem {
  id: string;
  title: string;
  completed: boolean;
}

interface GoalItem {
  id: string;
  title: string;
  description: string;
  timeframe: "daily" | "weekly" | "monthly" | "long_term";
  category: "business" | "study" | "career" | "health" | "personal";
  targetDate: string | null;
  progress: number;
  status: string;
  streak: { current: number; best: number; lastCheckInDate: string | null };
  milestones: MilestoneItem[];
  aiNextStep: string;
}

interface WeeklyPoint {
  day: string;
  completed: number;
  created: number;
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [weeklyChart, setWeeklyChart] = useState<WeeklyPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [breakingId, setBreakingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeframe, setTimeframe] = useState<GoalItem["timeframe"]>("monthly");
  const [category, setCategory] = useState<GoalItem["category"]>("career");
  const [targetDate, setTargetDate] = useState("");
  const [setupBanner, setSetupBanner] = useState<{
    message: string;
    requiredEnvVar?: string;
  } | null>(null);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/goals");
      if (res.ok) {
        const data = (await res.json()) as {
          goals: GoalItem[];
          weeklyChart: WeeklyPoint[];
        };
        setGoals(data.goals);
        setWeeklyChart(data.weeklyChart);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGoals();
  }, [loadGoals]);

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        description: description.trim(),
        timeframe,
        category,
        targetDate: targetDate || null,
      }),
    });
    if (res.ok) {
      setTitle("");
      setDescription("");
      setTargetDate("");
      void loadGoals();
    }
  }

  async function checkInGoal(goalId: string) {
    await fetch(`/api/goals/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkInToday: true }),
    });
    void loadGoals();
  }

  async function toggleMilestone(goal: GoalItem, milestoneId: string) {
    const updatedMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await fetch(`/api/goals/${goal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestones: updatedMilestones }),
    });
    void loadGoals();
  }

  async function updateProgress(goalId: string, progress: number) {
    await fetch(`/api/goals/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progress }),
    });
    void loadGoals();
  }

  async function breakdownWithAI(goalId: string) {
    setBreakingId(goalId);
    setSetupBanner(null);
    try {
      const res = await fetch(`/api/goals/${goalId}/breakdown`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        error?: string;
        code?: string;
        requiredEnvVar?: string;
      };
      if (!res.ok && data.code === "AI_NOT_CONFIGURED") {
        setSetupBanner({
          message: data.error || "AI provider key needed for goal breakdown.",
          requiredEnvVar: data.requiredEnvVar,
        });
      } else {
        void loadGoals();
      }
    } finally {
      setBreakingId(null);
    }
  }

  async function deleteGoal(goalId: string) {
    await fetch(`/api/goals/${goalId}`, { method: "DELETE" });
    void loadGoals();
  }

  return (
    <AppShell
      title="Goals & Progress Tracker"
      subtitle="Milestones, compassionate streaks, weekly analytics, and AI goal breakdown"
    >
      <div className="space-y-6">
        {setupBanner && (
          <SetupBanner
            message={setupBanner.message}
            requiredEnvVar={setupBanner.requiredEnvVar}
          />
        )}

        {/* Weekly Progress Report Summary */}
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">
              Weekly Progress Report
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Last 7 days: <strong>{weeklyChart.reduce((s, d) => s + d.completed, 0)}</strong>{" "}
              tasks completed out of{" "}
              <strong>{weeklyChart.reduce((s, d) => s + d.created, 0)}</strong> created ·{" "}
              <strong>{goals.length}</strong> active/tracked goals (avg{" "}
              <strong>
                {goals.length
                  ? Math.round(
                      goals.reduce((s, g) => s + g.progress, 0) / goals.length
                    )
                  : 0}
                %
              </strong>
              ).
            </p>
          </div>
          <div className="text-xs text-slate-500 shrink-0">
            Best streak:{" "}
            <strong className="text-amber-500">
              {goals.reduce((m, g) => Math.max(m, g.streak.best), 0)} days
            </strong>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
            <h2 className="text-sm font-semibold">
              7-Day Task Completion Activity
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#33415533" />
                  <XAxis dataKey="day" fontSize={11} />
                  <YAxis allowDecimals={false} fontSize={11} />
                  <Tooltip />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="created"
                    name="Created"
                    fill="#6366f1"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
            <h2 className="text-sm font-semibold">Goal Progress Overview</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={goals.map((g) => ({
                    name: g.title.slice(0, 14),
                    progress: g.progress,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#33415533" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={11} />
                  <Tooltip />
                  <Bar
                    dataKey="progress"
                    name="Progress %"
                    fill="#38bdf8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Create Goal Form */}
          <form
            onSubmit={createGoal}
            className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-semibold">Add New Goal</h2>
            <div className="space-y-1 text-xs">
              <label className="font-medium">Goal Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Launch MVP & acquire 100 users"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className="font-medium">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why this goal matters"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Timeframe</label>
                <select
                  value={timeframe}
                  onChange={(e) =>
                    setTimeframe(e.target.value as GoalItem["timeframe"])
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="long_term">Long-Term</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">Category</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as GoalItem["category"])
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="business">Business</option>
                  <option value="study">Study</option>
                  <option value="career">Career</option>
                  <option value="health">Health</option>
                  <option value="personal">Personal</option>
                </select>
              </div>
            </div>
            <div className="space-y-1 text-xs">
              <label className="font-medium">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create Goal
            </button>
          </form>

          {/* Goals List */}
          <div className="lg:col-span-8 space-y-4">
            {loading ? (
              <p className="text-xs text-slate-500 p-6 text-center">
                Loading goals...
              </p>
            ) : goals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
                <Target className="w-8 h-8 text-indigo-500 mx-auto" />
                <p className="text-sm font-medium">No goals created yet</p>
                <p className="text-xs text-slate-500">
                  Add a daily, weekly, monthly, or long-term goal to start tracking milestones and streaks.
                </p>
              </div>
            ) : (
              goals.map((g) => (
                <div
                  key={g.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 font-medium uppercase">
                          {g.timeframe.replace("_", " ")}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {g.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
                          <Flame className="w-3.5 h-3.5" />
                          {g.streak.current}d streak (best: {g.streak.best}d)
                        </span>
                      </div>
                      <h3 className="text-base font-bold mt-1.5">{g.title}</h3>
                      {g.description && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          {g.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void checkInGoal(g.id)}
                        className="px-3 py-1.5 rounded-xl border border-emerald-500/40 text-emerald-500 text-xs font-medium hover:bg-emerald-500/10"
                      >
                        Check In Today
                      </button>
                      <button
                        type="button"
                        disabled={breakingId === g.id}
                        onClick={() => void breakdownWithAI(g.id)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium inline-flex items-center gap-1"
                      >
                        {breakingId === g.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        AI Breakdown
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteGoal(g.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Slider */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Progress</span>
                      <span className="font-semibold">{g.progress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={g.progress}
                      onChange={(e) =>
                        void updateProgress(g.id, Number(e.target.value))
                      }
                      className="w-full"
                    />
                  </div>

                  {g.aiNextStep && (
                    <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/20 p-3 text-xs">
                      <span className="font-semibold text-indigo-500">
                        AI Next Practical Step:{" "}
                      </span>
                      {g.aiNextStep}
                    </div>
                  )}

                  {g.milestones.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-500">
                        Milestones
                      </p>
                      {g.milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => void toggleMilestone(g, m.id)}
                          className="w-full flex items-center gap-2 text-left text-xs py-1 hover:text-indigo-500"
                        >
                          {m.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className={m.completed ? "line-through opacity-70" : ""}>
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
