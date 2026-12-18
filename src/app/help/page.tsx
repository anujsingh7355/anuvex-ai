"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Mic,
  ShieldCheck,
  Terminal,
  Sparkles,
  Search,
  ChevronDown,
} from "lucide-react";
import { AssistantOrb } from "@/components/ai/AssistantOrb";

const FAQS = [
  {
    q: "How do I use Hindi, Hinglish, and English in Anuvex AI?",
    a: "Choose your preferred reply style (Hinglish, Hindi, or English) in Settings or directly in the Chat sidebar. You can still type or speak in any mix of Hindi and English.",
  },
  {
    q: "Does Anuvex AI record my camera or microphone in the background?",
    a: "Never. Both microphone and camera require explicit button clicks ('Start Listening' or 'Start Camera'), show live active indicators, stop immediately when stopped, and never auto-activate on reload.",
  },
  {
    q: "Can administrators read my private chats or see my camera images?",
    a: "No. Admin APIs only return aggregate counts, user account metadata, AI latency/error metrics, system configuration, and audit logs. Private conversations, personal memories, and saved captures are excluded.",
  },
  {
    q: "What keyboard shortcuts are available?",
    a: "Press Ctrl+K (or Cmd+K on Mac) anywhere inside the workspace to open Quick Jump and navigate between Chat, Planner, Calendar, Tasks, Goals, Motivation, Memory, Camera, and Settings.",
  },
  {
    q: "What if I see an 'AI Provider Configuration Needed' banner?",
    a: "Your server needs a valid API key for the selected AI_PROVIDER in .env.local (OPENAI_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY, or AI_GATEWAY_API_KEY). Anuvex never fakes AI responses when unconfigured.",
  },
];

export default function HelpDocumentationPage() {
  const [faqSearch, setFaqSearch] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filteredFaqs = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(faqSearch.toLowerCase()) ||
      f.a.toLowerCase().includes(faqSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <AssistantOrb state="idle" size="sm" />
          <div>
            <p className="font-bold text-base">Anuvex AI Documentation</p>
            <p className="text-[11px] text-slate-500">by Anuvex Technologies</p>
          </div>
        </Link>
        <div className="flex gap-3 text-xs font-medium">
          <Link
            href="/dashboard"
            className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 sm:p-10 space-y-8">
        <section className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Help & Documentation
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Everything you need to use Anuvex AI safely and productively across
            Hindi, Hinglish, and English.
          </p>
        </section>

        {/* Interactive FAQ */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Frequently Asked Questions</h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Search help topics..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            {filteredFaqs.map((item, idx) => (
              <div
                key={item.q}
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                  className="w-full px-4 py-3 text-left text-xs font-semibold flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      openIdx === idx ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openIdx === idx && (
                  <p className="px-4 pb-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Mic className="w-4 h-4 text-emerald-500" /> Voice Commands Guide
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Open the Voice Assistant page and click &ldquo;Start Listening&rdquo;
            to grant microphone access. Supported Hindi/Hinglish commands include:
          </p>
          <ul className="list-disc list-inside text-xs space-y-1 text-slate-600 dark:text-slate-300">
            <li>&ldquo;Anuvex, aaj ka plan batao.&rdquo;</li>
            <li>&ldquo;Mujhe aaj motivate karo.&rdquo;</li>
            <li>&ldquo;Mere goals ka progress batao.&rdquo;</li>
            <li>&ldquo;Kal ke liye task plan banao.&rdquo;</li>
            <li>&ldquo;Mera next task kya hai?&rdquo;</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-500" /> Camera, Mic & Memory Privacy
          </h2>
          <ul className="list-disc list-inside text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
            <li>
              Camera and microphone never activate silently or automatically after
              page reload.
            </li>
            <li>
              Visual AI uploads require checking explicit per-capture approval.
            </li>
            <li>
              Photo saving is OFF by default; when enabled, captures are stored in
              your personal MongoDB document and can be deleted anytime.
            </li>
            <li>
              Passwords, OTPs, and secrets are automatically blocked from Personal
              Memory.
            </li>
            <li>
              You can export all your personal data as JSON anytime from Privacy &
              Permissions.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-500" /> Required Environment Setup
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            If you see a setup banner in Chat, Planner, Motivation, or Camera AI,
            ensure these server-side variables are configured in{" "}
            <code className="font-mono">.env.local</code>:
          </p>
          <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 text-xs overflow-x-auto font-mono">
{`MONGODB_URI=mongodb+srv://...
AUTH_SECRET=your-32-char-random-secret
AI_PROVIDER=openai   # or gemini | anthropic | ai_gateway | openai_compatible
AI_MODEL=gpt-4o-mini
OPENAI_API_KEY=...   # or GEMINI_API_KEY / ANTHROPIC_API_KEY / AI_GATEWAY_API_KEY
ADMIN_EMAIL=admin@anuvex.ai
ADMIN_PASSWORD=your-strong-admin-password`}
          </pre>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" /> Ready to continue?
            </h2>
            <p className="text-xs text-slate-500">
              Jump back to your dashboard or adjust your privacy controls.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/privacy"
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
            >
              Privacy Controls
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5" /> Open Workspace
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
