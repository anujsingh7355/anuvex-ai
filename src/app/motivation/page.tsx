"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Sparkles, Volume2, Square, Loader2, RefreshCw, Star, Copy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SetupBanner } from "@/components/ui/SetupBanner";

const TOPICS = [
  { id: "self_confidence", label: "आत्मविश्वास (Self-Confidence)" },
  { id: "discipline", label: "अनुशासन (Discipline)" },
  { id: "hard_work", label: "कड़ी मेहनत (Hard Work)" },
  { id: "time_management", label: "समय प्रबंधन (Time Management)" },
  { id: "learning_from_failure", label: "असफलता से सीख (Learning from Failure)" },
  { id: "business_growth", label: "बिज़नेस ग्रोथ (Business Growth)" },
  { id: "study_consistency", label: "पढ़ाई में निरंतरता (Study Consistency)" },
  { id: "career_development", label: "करियर विकास (Career Development)" },
  { id: "personal_responsibility", label: "व्यक्तिगत जिम्मेदारी (Responsibility)" },
] as const;

interface MotivationItem {
  id: string;
  date: string;
  topic: string;
  openingHook: string;
  message: string;
  practicalAction: string;
  affirmation: string;
  voiceScript: string;
  isFavorite?: boolean;
  createdAt: string;
}

export default function DailyMotivationPage() {
  const [selectedTopic, setSelectedTopic] = useState<string>("discipline");
  const [todayEntry, setTodayEntry] = useState<MotivationItem | null>(null);
  const [history, setHistory] = useState<MotivationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [setupBanner, setSetupBanner] = useState<{
    message: string;
    requiredEnvVar?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMotivation = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/motivation");
      if (res.ok) {
        const data = (await res.json()) as {
          today: MotivationItem | null;
          history: MotivationItem[];
        };
        setTodayEntry(data.today || data.history[0] || null);
        setHistory(data.history);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMotivation();
  }, [loadMotivation]);

  async function generateNew() {
    setGenerating(true);
    setError(null);
    setSetupBanner(null);
    try {
      const res = await fetch("/api/motivation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: selectedTopic }),
      });
      const data = (await res.json()) as {
        entry?: MotivationItem;
        error?: string;
        code?: string;
        requiredEnvVar?: string;
      };
      if (!res.ok) {
        if (data.code === "AI_NOT_CONFIGURED") {
          setSetupBanner({
            message: data.error || "AI provider API key missing.",
            requiredEnvVar: data.requiredEnvVar,
          });
        }
        setError(data.error || "Could not generate motivation.");
        return;
      }
      if (data.entry) {
        setTodayEntry(data.entry);
        setHistory((prev) => [data.entry!, ...prev]);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function toggleFavorite(item: MotivationItem) {
    const nextFav = !item.isFavorite;
    const res = await fetch("/api/motivation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isFavorite: nextFav }),
    });
    if (res.ok) {
      setHistory((prev) =>
        prev.map((h) => (h.id === item.id ? { ...h, isFavorite: nextFav } : h))
      );
      if (todayEntry?.id === item.id) {
        setTodayEntry({ ...todayEntry, isFavorite: nextFav });
      }
    }
  }

  function toggleSpeak(item: MotivationItem) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingId === item.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(item.voiceScript);
    utterance.lang = "hi-IN";
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(item.id);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <AppShell
      title="Daily Motivation Engine"
      subtitle="Original Hindi encouragement with practical daily action & voice script"
    >
      <div className="space-y-6">
        {setupBanner && (
          <SetupBanner
            message={setupBanner.message}
            requiredEnvVar={setupBanner.requiredEnvVar}
          />
        )}

        {/* Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-slate-500">
              Choose Topic:
            </label>
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={generateNew}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Generate New Hindi Motivation
          </button>
        </div>

        {error && (
          <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
            {error}
          </p>
        )}

        {/* Featured Motivation Card */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
            Loading daily motivation...
          </div>
        ) : todayEntry ? (
          <div className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 via-white to-sky-500/5 dark:from-indigo-950/50 dark:via-[#0f172a] dark:to-slate-900 p-6 sm:p-8 space-y-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                {todayEntry.topic.replace(/_/g, " ")} · {todayEntry.date}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleFavorite(todayEntry)}
                  className={`p-2 rounded-xl border transition ${
                    todayEntry.isFavorite
                      ? "border-amber-500/50 bg-amber-500/15 text-amber-500"
                      : "border-slate-300 dark:border-slate-700 text-slate-400 hover:text-amber-500"
                  }`}
                  title="Bookmark motivation"
                >
                  <Star className={`w-4 h-4 ${todayEntry.isFavorite ? "fill-current" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void navigator.clipboard?.writeText(
                      `${todayEntry.openingHook}\n\n${todayEntry.message}\n\nAction: ${todayEntry.practicalAction}\nAffirmation: ${todayEntry.affirmation}`
                    )
                  }
                  className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-400 hover:text-indigo-500"
                  title="Copy motivation"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleSpeak(todayEntry)}
                  className="px-4 py-2 rounded-xl border border-indigo-500/40 text-xs font-semibold inline-flex items-center gap-2 hover:bg-indigo-500/10"
                >
                  {speakingId === todayEntry.id ? (
                    <>
                      <Square className="w-3.5 h-3.5 text-rose-500" /> Stop Audio
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-indigo-500" /> Play 30–60s Voice Script
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-indigo-500 font-semibold">
                  1. Opening Hook
                </p>
                <h2 className="text-xl sm:text-2xl font-bold mt-1">
                  {todayEntry.openingHook}
                </h2>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  2. Motivational Message
                </p>
                <p className="text-sm sm:text-base leading-relaxed mt-1 text-slate-700 dark:text-slate-200">
                  {todayEntry.message}
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                    3. Practical Action For Today
                  </p>
                  <p className="text-sm mt-1">{todayEntry.practicalAction}</p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-amber-600 dark:text-amber-400 font-semibold">
                    4. Daily Affirmation
                  </p>
                  <p className="text-sm mt-1 font-medium">{todayEntry.affirmation}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  5. 30–60s Motivational Voice Script
                </p>
                <p className="text-xs sm:text-sm mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                  {todayEntry.voiceScript}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-indigo-500 mx-auto" />
            <p className="text-sm font-medium">
              No Hindi motivation generated yet.
            </p>
            <p className="text-xs text-slate-500">
              Select a topic above and click &ldquo;Generate New Hindi Motivation&rdquo; to create today&apos;s personalized script.
            </p>
          </div>
        )}

        {/* History */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Motivation History</h3>
            <button
              type="button"
              onClick={() => setFavoritesOnly((f) => !f)}
              className={`px-3 py-1 rounded-xl text-xs font-medium border ${
                favoritesOnly
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-500"
                  : "border-slate-300 dark:border-slate-700 text-slate-500"
              }`}
            >
              {favoritesOnly ? "Showing Favorites" : "Show Favorites Only"}
            </button>
          </div>
          {history.filter((h) => !favoritesOnly || h.isFavorite).length === 0 ? (
            <p className="text-xs text-slate-500">No matching entries yet.</p>
          ) : (
            <div className="space-y-3">
              {history
                .filter((h) => !favoritesOnly || h.isFavorite)
                .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTodayEntry(item)}
                  className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:border-indigo-500/40 transition space-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-indigo-500">
                      {item.topic.replace(/_/g, " ")}
                    </span>
                    <span>{item.date}</span>
                  </div>
                  <p className="text-sm font-medium">{item.openingHook}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
