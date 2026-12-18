"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  Play,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AssistantOrb, type OrbState } from "@/components/ai/AssistantOrb";
import { SetupBanner } from "@/components/ui/SetupBanner";

const PRESET_COMMANDS = [
  "Anuvex, aaj ka plan batao.",
  "Mujhe aaj motivate karo.",
  "Mere goals ka progress batao.",
  "Kal ke liye task plan banao.",
  "Mera next task kya hai?",
];

export default function VoiceAssistantPage() {
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"hi-IN" | "en-IN" | "en-US">("hi-IN");
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [setupBanner, setSetupBanner] = useState<{
    message: string;
    requiredEnvVar?: string;
  } | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakText(text: string) {
    if (muted || !text) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLang;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) =>
      v.lang.toLowerCase().startsWith(voiceLang.slice(0, 2).toLowerCase())
    );
    if (matched) utterance.voice = matched;

    utterance.onstart = () => setOrbState("speaking");
    utterance.onend = () => setOrbState("idle");
    utterance.onerror = () => setOrbState("idle");
    window.speechSynthesis.speak(utterance);
  }

  function cancelSpeech() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setOrbState("idle");
  }

  async function runVoiceCommand(cmdText: string) {
    if (!cmdText.trim()) return;
    setError(null);
    setSetupBanner(null);
    setOrbState("thinking");
    try {
      const res = await fetch("/api/voice/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: cmdText,
          language: voiceLang === "hi-IN" ? "hi" : "hinglish",
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        code?: string;
        requiredEnvVar?: string;
      };
      if (!res.ok) {
        if (data.code === "AI_NOT_CONFIGURED") {
          setSetupBanner({
            message: data.error || "AI API key missing",
            requiredEnvVar: data.requiredEnvVar,
          });
        }
        setError(data.error || "Failed to process voice command.");
        setOrbState("idle");
        return;
      }
      setReply(data.reply || "");
      speakText(data.reply || "");
    } catch {
      setError("Network error communicating with voice service.");
      setOrbState("idle");
    }
  }

  async function speakDailySummary() {
    setError(null);
    setOrbState("thinking");
    const res = await fetch("/api/voice/summary");
    if (res.ok) {
      const data = (await res.json()) as { spokenSummary: string };
      setReply(data.spokenSummary);
      speakText(data.spokenSummary);
    } else {
      setError("Unable to load daily summary.");
      setOrbState("idle");
    }
  }

  function startListening() {
    setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        "Browser SpeechRecognition is unavailable here. Use Chrome/Edge or click a preset command below."
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      const text = result[0]?.transcript || "";
      setTranscript(text);
      if (result.isFinal && text.trim()) {
        setListening(false);
        void runVoiceCommand(text);
      }
    };
    rec.onerror = (e: { error?: string }) => {
      setListening(false);
      setOrbState("idle");
      if (e.error === "not-allowed") {
        setError("Microphone permission was denied in browser.");
      }
    };
    rec.onend = () => {
      setListening(false);
    };

    recRef.current = rec;
    rec.start();
    setListening(true);
    setOrbState("listening");
    void fetch("/api/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ microphonePermissionStatus: "granted" }),
    }).catch(() => {});
  }

  function stopListening() {
    recRef.current?.stop();
    setListening(false);
    setOrbState("idle");
  }

  return (
    <AppShell
      title="Voice Assistant"
      subtitle="Explicitly activated Hindi & English speech interface"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {setupBanner && (
          <SetupBanner
            message={setupBanner.message}
            requiredEnvVar={setupBanner.requiredEnvVar}
          />
        )}

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            Microphone is NEVER active in the background. Listening starts only when you click Start Listening.
          </span>
          {listening && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white font-semibold animate-pulse shrink-0">
              MIC ACTIVE
            </span>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-8 flex flex-col items-center gap-6 shadow-xl">
          <AssistantOrb state={orbState} size="lg" />

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!listening ? (
              <button
                type="button"
                onClick={startListening}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <Mic className="w-4 h-4" /> Start Listening
              </button>
            ) : (
              <button
                type="button"
                onClick={stopListening}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <MicOff className="w-4 h-4" /> Stop Listening
              </button>
            )}

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-500" /> Unmute
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-indigo-500" /> Mute
                </>
              )}
            </button>

            <button
              type="button"
              onClick={cancelSpeech}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Square className="w-3.5 h-3.5" /> Cancel Voice
            </button>

            <button
              type="button"
              onClick={speakDailySummary}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4" /> Speak Daily Summary
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="text-slate-500">Voice Language:</label>
            <select
              value={voiceLang}
              onChange={(e) =>
                setVoiceLang(e.target.value as "hi-IN" | "en-IN" | "en-US")
              }
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="hi-IN">Hindi (hi-IN)</option>
              <option value="en-IN">English India (en-IN)</option>
              <option value="en-US">English US (en-US)</option>
            </select>
          </div>

          {error && (
            <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          <div className="w-full grid md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                Recognized Speech
              </p>
              <p className="text-sm min-h-[48px]">
                {transcript || "Tap Start Listening or pick a command below..."}
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4 space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-indigo-400">
                Anuvex Spoken Response
              </p>
              <p className="text-sm min-h-[48px]">
                {reply || "Anuvex's response will appear and play here."}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-3">
          <h2 className="text-sm font-semibold">Try Quick Voice Commands</h2>
          <div className="flex flex-wrap gap-2">
            {PRESET_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  setTranscript(cmd);
                  void runVoiceCommand(cmd);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs font-medium transition"
              >
                &ldquo;{cmd}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
