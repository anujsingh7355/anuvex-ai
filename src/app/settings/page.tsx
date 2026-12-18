"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, Settings as SettingsIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProviders";

export default function SettingsPage() {
  const { user, refreshUser } = useApp();
  const [name, setName] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<
    "hinglish" | "hi" | "en"
  >("hinglish");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [occupation, setOccupation] = useState("");
  const [workSchedule, setWorkSchedule] = useState("09:00 - 18:00");
  const [wakeTime, setWakeTime] = useState("06:30");
  const [sleepTime, setSleepTime] = useState("23:00");
  const [availableHoursPerDay, setAvailableHoursPerDay] = useState(8);
  const [mainGoalsText, setMainGoalsText] = useState("");
  const [projectsText, setProjectsText] = useState("");
  const [voiceLang, setVoiceLang] = useState<"hi-IN" | "en-IN" | "en-US">(
    "hi-IN"
  );
  const [speechRate, setSpeechRate] = useState(1.0);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPreferredLanguage(user.profile.preferredLanguage);
    setTimezone(user.profile.timezone);
    setOccupation(user.profile.occupation);
    setWorkSchedule(user.profile.workSchedule);
    setWakeTime(user.profile.wakeTime);
    setSleepTime(user.profile.sleepTime);
    setAvailableHoursPerDay(user.profile.availableHoursPerDay);
    setMainGoalsText(user.profile.mainGoals.join(", "));
    setProjectsText(user.profile.importantProjects.join(", "));
    setVoiceLang(user.voicePreferences.preferredVoiceLang);
    setSpeechRate(user.voicePreferences.speechRate);
    setAutoSpeak(user.voicePreferences.autoSpeakResponses);
  }, [user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          profile: {
            preferredLanguage,
            timezone,
            occupation,
            workSchedule,
            wakeTime,
            sleepTime,
            availableHoursPerDay: Number(availableHoursPerDay),
            mainGoals: mainGoalsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            importantProjects: projectsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          },
          voicePreferences: {
            preferredVoiceLang: voiceLang,
            speechRate: Number(speechRate),
            autoSpeakResponses: autoSpeak,
          },
        }),
      });
      if (res.ok) {
        await refreshUser();
        setSavedNotice(true);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="User Profile & Preferences"
      subtitle="Configure your language, daily routine, goals, and voice settings"
    >
      <form
        onSubmit={handleSave}
        className="max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 space-y-6"
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <SettingsIcon className="w-4 h-4 text-indigo-500" />
          Profile & Planning Defaults
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-medium">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-medium">Preferred Language</label>
            <select
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(
                  e.target.value as "hinglish" | "hi" | "en"
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="hinglish">Hinglish (Hindi + English)</option>
              <option value="hi">Hindi (हिंदी)</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="font-medium">Occupation / Role</label>
            <input
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="Founder, Student, Software Engineer..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-medium">Timezone</label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-medium">Work / College Schedule</label>
            <input
              value={workSchedule}
              onChange={(e) => setWorkSchedule(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-medium">Available Working Hours/Day</label>
            <input
              type="number"
              min={1}
              max={18}
              value={availableHoursPerDay}
              onChange={(e) => setAvailableHoursPerDay(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-medium">Wake Time</label>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1">
            <label className="font-medium">Sleep Time</label>
            <input
              type="time"
              value={sleepTime}
              onChange={(e) => setSleepTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="font-medium">Main Goals (comma-separated)</label>
            <input
              value={mainGoalsText}
              onChange={(e) => setMainGoalsText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="font-medium">
              Important Ongoing Projects (comma-separated)
            </label>
            <input
              value={projectsText}
              onChange={(e) => setProjectsText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <p className="text-sm font-semibold">Voice Preferences</p>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-medium">Speech Voice Accent</label>
              <select
                value={voiceLang}
                onChange={(e) =>
                  setVoiceLang(e.target.value as "hi-IN" | "en-IN" | "en-US")
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="hi-IN">Hindi (hi-IN)</option>
                <option value="en-IN">English India (en-IN)</option>
                <option value="en-US">English US (en-US)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-medium">Speech Rate ({speechRate}x)</label>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
            />
            <span>Automatically speak assistant responses in Voice mode</span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Profile Preferences
          </button>
          {savedNotice && (
            <span className="text-xs text-emerald-500 inline-flex items-center gap-1">
              <Check className="w-4 h-4" /> Saved successfully
            </span>
          )}
        </div>
      </form>
    </AppShell>
  );
}
