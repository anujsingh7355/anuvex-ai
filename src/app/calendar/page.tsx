"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar as CalendarIcon, CheckCircle2, Clock, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface PlanSummary {
  date: string;
  completedBlocks: number;
  totalBlocks: number;
  hasReview: boolean;
}

interface TaskDue {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
}

export default function CalendarPage() {
  const [recentPlans, setRecentPlans] = useState<PlanSummary[]>([]);
  const [tasks, setTasks] = useState<TaskDue[]>([]);
  const [horizonDays, setHorizonDays] = useState<7 | 14>(7);
  const [addingForDate, setAddingForDate] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState("");
  const [loading, setLoading] = useState(true);

  const loadCalendar = useCallback(async () => {
    try {
      const [pRes, tRes] = await Promise.all([
        fetch("/api/planner"),
        fetch("/api/tasks"),
      ]);
      if (pRes.ok) {
        const pData = (await pRes.json()) as { recentPlans: PlanSummary[] };
        setRecentPlans(pData.recentPlans || []);
      }
      if (tRes.ok) {
        const tData = (await tRes.json()) as { tasks: TaskDue[] };
        setTasks(tData.tasks || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  async function quickAddTask(e: React.FormEvent, isoDate: string) {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: quickTitle.trim(),
        dueDate: new Date(`${isoDate}T18:00:00`).toISOString(),
        priority: "medium",
      }),
    });
    if (res.ok) {
      setQuickTitle("");
      setAddingForDate(null);
      void loadCalendar();
    }
  }

  const days = Array.from({ length: horizonDays }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      iso,
      label: d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      tasks: tasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) === iso),
      plan: recentPlans.find((p) => p.date === iso),
    };
  });

  return (
    <AppShell
      title="Schedule Calendar"
      subtitle="Multi-day overview of daily plans, due tasks, and quick scheduling"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setHorizonDays(7)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                horizonDays === 7
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-300 dark:border-slate-700"
              }`}
            >
              7-Day View
            </button>
            <button
              type="button"
              onClick={() => setHorizonDays(14)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                horizonDays === 14
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-300 dark:border-slate-700"
              }`}
            >
              14-Day View
            </button>
          </div>
          <Link
            href="/tasks"
            className="text-xs font-medium text-indigo-500 hover:underline"
          >
            Manage All Tasks →
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading calendar...
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {days.map((day) => (
              <div
                key={day.iso}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-500 flex items-center gap-1.5">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      {day.label}
                    </span>
                    {day.plan && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                        {day.plan.completedBlocks}/{day.plan.totalBlocks} blocks
                      </span>
                    )}
                  </div>

                  {day.tasks.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      No tasks due on {day.iso}.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {day.tasks.map((t) => (
                        <li
                          key={t.id}
                          className="text-xs rounded-xl bg-slate-100 dark:bg-slate-800/80 p-2 flex items-center gap-2"
                        >
                          {t.status === "completed" ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                          <span className="truncate">{t.title}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {addingForDate === day.iso && (
                    <form
                      onSubmit={(e) => void quickAddTask(e, day.iso)}
                      className="flex gap-1.5 pt-1"
                    >
                      <input
                        autoFocus
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        placeholder="Task title..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Add
                      </button>
                    </form>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px]">
                  <Link href="/planner" className="font-medium text-indigo-500 hover:underline">
                    Daily Plan →
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setAddingForDate(addingForDate === day.iso ? null : day.iso)
                    }
                    className="inline-flex items-center gap-0.5 text-slate-500 hover:text-indigo-500"
                  >
                    <Plus className="w-3 h-3" /> Task
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
