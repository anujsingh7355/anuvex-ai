"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Plus,
  Trash2,
  PauseCircle,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface TaskItem {
  id: string;
  title: string;
  description: string;
  category: "work" | "study" | "business" | "health" | "personal" | "skill";
  priority: "high" | "medium" | "low";
  status: "pending" | "in_progress" | "completed" | "postponed";
  dueDate: string | null;
  reminderAt: string | null;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TaskItem["category"]>("work");
  const [priority, setPriority] = useState<TaskItem["priority"]>("medium");
  const [dueDate, setDueDate] = useState("");
  const [reminderAt, setReminderAt] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks?status=${filterStatus}`);
      if (res.ok) {
        const data = (await res.json()) as { tasks: TaskItem[] };
        setTasks(data.tasks);
      }
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      dueDate: dueDate ? new Date(`${dueDate}T18:00:00`).toISOString() : null,
      reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
    };

    const url = editingId ? `/api/tasks/${editingId}` : "/api/tasks";
    const method = editingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errData = (await res.json()) as { error?: string };
      setError(errData.error || "Failed to save task.");
      return;
    }

    setTitle("");
    setDescription("");
    setDueDate("");
    setReminderAt("");
    setEditingId(null);
    void loadTasks();
  }

  async function updateStatus(id: string, status: TaskItem["status"]) {
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    void loadTasks();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    void loadTasks();
  }

  function startEdit(t: TaskItem) {
    setEditingId(t.id);
    setTitle(t.title);
    setDescription(t.description);
    setCategory(t.category);
    setPriority(t.priority);
    setDueDate(t.dueDate ? t.dueDate.slice(0, 10) : "");
    setReminderAt(t.reminderAt ? t.reminderAt.slice(0, 16) : "");
  }

  return (
    <AppShell
      title="Tasks & Reminders"
      subtitle="Add, prioritize, postpone, complete, and schedule reminders"
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <form
            onSubmit={saveTask}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4 sticky top-24"
          >
            <h2 className="text-sm font-semibold">
              {editingId ? "Edit Task" : "Add New Task"}
            </h2>
            {error && (
              <p className="text-xs text-rose-500 bg-rose-500/10 p-2.5 rounded-xl">
                {error}
              </p>
            )}
            <div className="space-y-1 text-xs">
              <label className="font-medium">Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Prepare investor pitch deck"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className="font-medium">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes or checklist"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Category</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as TaskItem["category"])
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="work">Work</option>
                  <option value="study">Study</option>
                  <option value="business">Business</option>
                  <option value="skill">Skill</option>
                  <option value="health">Health</option>
                  <option value="personal">Personal</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">Priority</label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as TaskItem["priority"])
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Reminder Time</label>
                <input
                  type="datetime-local"
                  value={reminderAt}
                  onChange={(e) => setReminderAt(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {editingId ? "Update Task" : "Add Task"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTitle("");
                    setDescription("");
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {["all", "pending", "in_progress", "completed", "postponed"].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStatus(st)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition ${
                      filterStatus === st
                        ? "bg-indigo-600 text-white"
                        : "bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40"
                    }`}
                  >
                    {st.replace("_", " ")}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] text-xs"
                />
              </div>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] text-xs"
              >
                <option value="all">All Categories</option>
                <option value="work">Work</option>
                <option value="study">Study</option>
                <option value="business">Business</option>
                <option value="skill">Skill</option>
                <option value="health">Health</option>
                <option value="personal">Personal</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] divide-y divide-slate-200 dark:divide-slate-800">
            {loading ? (
              <p className="p-8 text-center text-xs text-slate-500">
                Loading tasks...
              </p>
            ) : tasks.filter(
                (t) =>
                  (filterCategory === "all" || t.category === filterCategory) &&
                  (!searchQuery.trim() ||
                    t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    t.description.toLowerCase().includes(searchQuery.toLowerCase()))
              ).length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No tasks matching this filter. Add your first task on the left!
              </p>
            ) : (
              tasks
                .filter(
                  (t) =>
                    (filterCategory === "all" || t.category === filterCategory) &&
                    (!searchQuery.trim() ||
                      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      t.description.toLowerCase().includes(searchQuery.toLowerCase()))
                )
                .map((task) => {
                  const isOverdue =
                    Boolean(task.dueDate) &&
                    task.status !== "completed" &&
                    new Date(task.dueDate!).getTime() < Date.now();
                  return (
                <div
                  key={task.id}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        void updateStatus(
                          task.id,
                          task.status === "completed" ? "pending" : "completed"
                        )
                      }
                      className="mt-0.5 shrink-0"
                      aria-label="Toggle task completion"
                    >
                      {task.status === "completed" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400 hover:text-indigo-500" />
                      )}
                    </button>
                    <div className="min-w-0 space-y-1">
                      <p
                        className={`text-sm font-semibold ${
                          task.status === "completed"
                            ? "line-through text-slate-400"
                            : ""
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-slate-500">
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-medium ${
                            task.priority === "high"
                              ? "bg-rose-500/15 text-rose-500"
                              : task.priority === "medium"
                              ? "bg-amber-500/15 text-amber-500"
                              : "bg-slate-500/15 text-slate-400"
                          }`}
                        >
                          {task.priority}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {task.category}
                        </span>
                        {task.dueDate && (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isOverdue ? "text-rose-500 font-semibold" : "text-slate-500"
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {isOverdue ? "Overdue: " : "Due "}
                            {task.dueDate.slice(0, 10)}
                          </span>
                        )}
                        {task.reminderAt && (
                          <span className="inline-flex items-center gap-1 text-indigo-500">
                            <Bell className="w-3 h-3" />
                            {new Date(task.reminderAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {task.status !== "postponed" && task.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => void updateStatus(task.id, "postponed")}
                        title="Postpone task"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <PauseCircle className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(task)}
                      title="Edit task"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteTask(task.id)}
                      title="Delete task"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                  );
                })
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
