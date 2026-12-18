"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Brain, Edit3, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const CATEGORIES = [
  { id: "language", label: "Preferred Language" },
  { id: "goals", label: "Approved Goals" },
  { id: "work_preferences", label: "Work Preferences" },
  { id: "ongoing_projects", label: "Ongoing Projects" },
  { id: "planning_preferences", label: "Planning Preferences" },
  { id: "general", label: "General Preferences" },
] as const;

interface MemoryItem {
  id: string;
  category: string;
  key: string;
  value: string;
  source: string;
  updatedAt: string;
}

export default function MemoryPage() {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [allowedCategories, setAllowedCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("work_preferences");
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMemories = useCallback(async () => {
    const res = await fetch("/api/memory");
    if (res.ok) {
      const data = (await res.json()) as {
        memories: MemoryItem[];
        settings: {
          memoryEnabled: boolean;
          allowedMemoryCategories: string[];
        };
      };
      setMemories(data.memories);
      setMemoryEnabled(data.settings.memoryEnabled);
      setAllowedCategories(data.settings.allowedMemoryCategories);
    }
  }, []);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  async function toggleMemoryEnabled() {
    const next = !memoryEnabled;
    setMemoryEnabled(next);
    await fetch("/api/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memoryEnabled: next }),
    });
  }

  async function toggleCategory(catId: string) {
    const next = allowedCategories.includes(catId)
      ? allowedCategories.filter((c) => c !== catId)
      : [...allowedCategories, catId];
    setAllowedCategories(next);
    await fetch("/api/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allowedMemoryCategories: next }),
    });
  }

  async function saveMemory(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const url = editingId ? `/api/memory/${editingId}` : "/api/memory";
    const method = editingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        key: keyInput.trim(),
        value: valueInput.trim(),
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Failed to save memory.");
      return;
    }
    setKeyInput("");
    setValueInput("");
    setEditingId(null);
    void loadMemories();
  }

  async function deleteMemory(id: string) {
    await fetch(`/api/memory/${id}`, { method: "DELETE" });
    void loadMemories();
  }

  return (
    <AppShell
      title="Personal Memory Settings"
      subtitle="Transparent, user-controlled memory — view, edit, restrict, or delete anytime"
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-emerald-600 dark:text-emerald-400">
              How Personal Memory Works
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Only non-sensitive details you explicitly add or confirm are saved in
              your personal MongoDB collection. Passwords, OTPs, API keys, and
              secrets are strictly blocked from conversational memory.
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Controls & Add Form */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Memory Master Switch</h2>
                  <p className="text-xs text-slate-500">
                    Disable to stop Anuvex from reading or storing memories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleMemoryEnabled()}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                    memoryEnabled
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  {memoryEnabled ? "Enabled" : "Disabled"}
                </button>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500">
                  Allowed Memory Categories
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {CATEGORIES.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={allowedCategories.includes(c.id)}
                        onChange={() => void toggleCategory(c.id)}
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <form
              onSubmit={saveMemory}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold">
                {editingId ? "Edit Memory" : "Add Approved Memory"}
              </h2>
              {error && (
                <p className="text-xs text-rose-500 bg-rose-500/10 p-2.5 rounded-xl">
                  {error}
                </p>
              )}
              <div className="space-y-1 text-xs">
                <label className="font-medium">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium">Label / Key</label>
                <input
                  required
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="e.g. Deep work preference"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div className="space-y-1 text-xs">
                <label className="font-medium">Detail / Value</label>
                <textarea
                  required
                  rows={2}
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  placeholder="e.g. Prefer coding blocks from 7 AM to 10 AM without meetings"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {editingId ? "Update Memory" : "Save Memory"}
              </button>
            </form>
          </div>

          {/* Saved Memories List */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <Brain className="w-4 h-4 text-indigo-500" />
                Saved Personal Memories ({memories.length})
              </h2>
            </div>

            {memories.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No personal memories saved yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {memories.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-medium bg-indigo-500/10 text-indigo-500">
                        {m.category.replace("_", " ")}
                      </span>
                      <p className="text-sm font-semibold">{m.key}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {m.value}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(m.id);
                          setCategory(m.category);
                          setKeyInput(m.key);
                          setValueInput(m.value);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500"
                        aria-label="Edit memory"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteMemory(m.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        aria-label="Delete memory"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
