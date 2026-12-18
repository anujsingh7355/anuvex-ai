"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CalendarDays,
  Camera,
  CheckCircle2,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  Target,
} from "lucide-react";
import { AssistantOrb } from "@/components/ai/AssistantOrb";
import { useApp } from "@/components/providers/AppProviders";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Hindi, Hinglish & English Chat",
    desc: "Natural streaming AI conversations for coding, business planning, study help, drafts, and structured Smart Actions.",
  },
  {
    icon: CalendarDays,
    title: "Intelligent Daily Planner",
    desc: "Personalized time-blocked schedules with top 3 priorities, deep work, breaks, meals, skill building, and evening reviews.",
  },
  {
    icon: Mic,
    title: "Permission-First Voice Assistant",
    desc: "Explicitly activated speech-to-text & text-to-speech in Hindi and English with clear mic-active indicators and stop controls.",
  },
  {
    icon: Camera,
    title: "Privacy-Strict Camera AI",
    desc: "Opt-in camera preview for reading text or explaining objects — zero hidden recording, zero 24/7 surveillance, zero face recognition.",
  },
  {
    icon: Target,
    title: "Goals, Milestones & Streaks",
    desc: "Break large ambitions into practical steps with non-shaming streaks, weekly charts, and AI next-step suggestions.",
  },
  {
    icon: Brain,
    title: "User-Controlled Memory",
    desc: "View, edit, categorize, or delete anything Anuvex remembers. Sensitive secrets are never stored in conversational memory.",
  },
];

export default function LandingPage() {
  const { theme, toggleTheme, user } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#070b14]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <AssistantOrb state="idle" size="sm" />
            <div>
              <span className="font-bold text-lg tracking-tight">Anuvex AI</span>
              <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 ml-2">
                by Anuvex Technologies
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Toggle dark or light mode"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>
            <Link
              href="/help"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-500"
            >
              Help
            </Link>
            <Link
              href="/admin/login"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-500"
            >
              Admin
            </Link>
            <Link
              href={user ? "/dashboard" : "/auth"}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition inline-flex items-center gap-1.5"
            >
              {user ? "Open Dashboard" : "Get Started"}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Developed by Anuvex Technologies · Privacy-First AI
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Your personal AI companion for{" "}
              <span className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
                clarity, discipline & growth
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              Talk naturally in Hindi, Hinglish, or English. Plan your workday,
              receive original daily Hindi motivation, track goals and tasks, and
              stay in complete control of your memory, camera, and microphone.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={user ? "/dashboard" : "/auth"}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition inline-flex items-center gap-2"
              >
                {user ? "Launch AI Workspace" : "Create Free Account"}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/help"
                className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-sm transition"
              >
                Read Documentation
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 max-w-lg text-xs">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Zero covert capture
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Server-side AI keys
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Editable memory
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-8 shadow-2xl space-y-6">
            <div className="flex justify-center py-4">
              <AssistantOrb
                state="speaking"
                size="lg"
                label="Namaste! Aaj ka plan ready karein?"
              />
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-3.5 text-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  You (Hinglish Voice)
                </p>
                <p>&ldquo;Anuvex, aaj ke top 3 priorities aur study block plan kar do.&rdquo;</p>
              </div>
              <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/20 p-3.5 text-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500 mb-1">
                  Anuvex AI Response
                </p>
                <p className="text-slate-700 dark:text-slate-200">
                  Bilkul! Maine aapke morning focus block (09:00–11:00) aur evening
                  skill review ko schedule kar diya hai. Kya main isse aapke Daily
                  Planner mein save karoon?
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Built for real daily execution
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Honest AI assistance backed by MongoDB Atlas persistence, RBAC security,
              and revocable device permissions.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 space-y-3 hover:border-indigo-500/40 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-base">{f.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy Promise */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 mb-12">
          <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-emerald-500 font-semibold text-sm">
                <Lock className="w-4 h-4" />
                Strict Privacy & Consent Architecture
              </div>
              <h3 className="text-xl font-bold">
                Your camera, microphone, and private chats stay strictly yours.
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Administrators cannot read your private conversations, access camera
                feeds, or listen to audio. All sensors require explicit browser
                permission and can be revoked in one click.
              </p>
            </div>
            <Link
              href="/privacy"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shrink-0 transition"
            >
              View Privacy Controls
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Anuvex Technologies. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/auth" className="hover:text-indigo-500">
              Sign In
            </Link>
            <Link href="/help" className="hover:text-indigo-500">
              Documentation
            </Link>
            <Link href="/admin/login" className="hover:text-indigo-500">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
