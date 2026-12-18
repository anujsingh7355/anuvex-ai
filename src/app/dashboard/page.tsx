"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Send,
  Square,
  Mic,
  MicOff,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Target,
  Bell,
  AlertCircle,
  Check,
  X,
  Sparkles,
  Copy,
  Volume2,
  Edit3,
  Download,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AssistantOrb, type OrbState } from "@/components/ai/AssistantOrb";
import { FormattedMessage } from "@/components/ai/FormattedMessage";
import { SetupBanner } from "@/components/ui/SetupBanner";
import { useApp } from "@/components/providers/AppProviders";

interface ToolCallItem {
  id: string;
  name: string;
  args: Record<string, unknown>;
  requiresConfirmation: boolean;
  status: "proposed" | "confirmed" | "executed" | "cancelled" | "failed";
  resultSummary?: string;
}

interface ChatMsg {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls?: ToolCallItem[];
}

interface ConversationSummary {
  id: string;
  title: string;
  language: string;
  messageCount: number;
  updatedAt: string;
}

interface DashboardStats {
  pending: number;
  completed: number;
  dueToday: number;
  upcomingReminders: number;
}

export default function DashboardPage() {
  const { user } = useApp();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [convSearch, setConvSearch] = useState("");
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<"hinglish" | "hi" | "en">(
    user?.profile.preferredLanguage || "hinglish"
  );
  const [streaming, setStreaming] = useState(false);
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [listening, setListening] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    pending: 0,
    completed: 0,
    dueToday: 0,
    upcomingReminders: 0,
  });
  const [goalProgressAvg, setGoalProgressAvg] = useState(0);
  const [setupError, setSetupError] = useState<{
    message: string;
    requiredEnvVar?: string;
  } | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const loadOverview = useCallback(async () => {
    try {
      const [convRes, taskRes, goalRes, healthRes] = await Promise.all([
        fetch("/api/chat"),
        fetch("/api/tasks"),
        fetch("/api/goals"),
        fetch("/api/health"),
      ]);

      if (convRes.ok) {
        const cData = (await convRes.json()) as {
          conversations: ConversationSummary[];
        };
        setConversations(cData.conversations);
      }
      if (taskRes.ok) {
        const tData = (await taskRes.json()) as { stats: DashboardStats };
        setStats(tData.stats);
      }
      if (goalRes.ok) {
        const gData = (await goalRes.json()) as {
          goals: Array<{ progress: number }>;
        };
        if (gData.goals.length > 0) {
          const avg = Math.round(
            gData.goals.reduce((s, g) => s + g.progress, 0) / gData.goals.length
          );
          setGoalProgressAvg(avg);
        }
      }
      if (healthRes.ok) {
        const hData = (await healthRes.json()) as {
          ai: { configured: boolean; setupMessage?: string };
        };
        if (!hData.ai.configured && hData.ai.setupMessage) {
          setSetupError({ message: hData.ai.setupMessage });
        } else {
          setSetupError(null);
        }
      }
    } catch {
      // ignore transient dashboard load issues
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function openConversation(id: string) {
    setChatError(null);
    const res = await fetch(`/api/chat/${id}`);
    if (res.ok) {
      const data = (await res.json()) as {
        conversation: { id: string; messages: ChatMsg[]; language: "en" | "hi" | "hinglish" };
      };
      setActiveConvId(data.conversation.id);
      setMessages(data.conversation.messages);
      setLanguage(data.conversation.language);
    }
  }

  async function renameConversation(id: string, currentTitle: string) {
    const next = window.prompt("Rename conversation:", currentTitle)?.trim();
    if (!next || next === currentTitle) return;
    const res = await fetch(`/api/chat/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: next }),
    });
    if (res.ok) {
      void loadOverview();
    }
  }

  function exportChatMarkdown() {
    if (messages.length === 0) return;
    const md = messages
      .map(
        (m) =>
          `### ${m.role === "user" ? "You" : "Anuvex AI"}\n\n${m.content}\n`
      )
      .join("\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anuvex-chat-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteConversation(id: string) {
    const res = await fetch(`/api/chat/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      void loadOverview();
    }
  }

  function startNewChat() {
    setActiveConvId(null);
    setMessages([]);
    setChatError(null);
  }

  function stopGeneration() {
    abortRef.current?.abort();
    setStreaming(false);
    setOrbState("idle");
  }

  function toggleVoiceMic() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      setOrbState("idle");
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setChatError(
        "Voice recognition is not supported in this browser. Try Chrome or Edge, or type your message."
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = language === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      setOrbState("idle");
    };
    rec.onend = () => {
      setListening(false);
      setOrbState("idle");
    };
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
    setOrbState("listening");
  }

  async function sendMessage(textToSend?: string) {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || streaming) return;

    setChatError(null);
    setInput("");
    const userMsg: ChatMsg = {
      id: `local_u_${Date.now()}`,
      role: "user",
      content: prompt,
    };
    const assistantMsgId = `local_a_${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantMsgId, role: "assistant", content: "", toolCalls: [] },
    ]);

    setStreaming(true);
    setOrbState("thinking");
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: activeConvId || undefined,
          message: prompt,
          language,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
          requiredEnvVar?: string;
        };
        if (errData.code === "AI_NOT_CONFIGURED") {
          setSetupError({
            message: errData.error || "AI API key is not configured.",
            requiredEnvVar: errData.requiredEnvVar,
          });
        }
        setChatError(errData.error || "Failed to reach AI service.");
        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
        setStreaming(false);
        setOrbState("idle");
        return;
      }

      if (!res.body) throw new Error("Empty response stream");

      setOrbState("speaking");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const raw = line.slice(5).trim();
            if (!raw) continue;
            const payload = JSON.parse(raw);

            if (currentEvent === "meta" && payload.conversationId) {
              setActiveConvId(payload.conversationId);
            } else if (currentEvent === "delta" && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: m.content + payload.text }
                    : m
                )
              );
            } else if (currentEvent === "tool") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, toolCalls: [...(m.toolCalls || []), payload] }
                    : m
                )
              );
            } else if (currentEvent === "error") {
              setChatError(payload.error || "AI stream error");
            }
          }
        }
      }

      void loadOverview();
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setChatError("Streaming connection interrupted.");
      }
    } finally {
      setStreaming(false);
      setOrbState("idle");
      abortRef.current = null;
    }
  }

  function speakMessage(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) {
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language === "hi" ? "hi-IN" : "en-IN";
    u.onstart = () => setOrbState("speaking");
    u.onend = () => setOrbState("idle");
    window.speechSynthesis.speak(u);
  }

  async function handleToolDecision(
    tc: ToolCallItem,
    decision: "confirm" | "cancel"
  ) {
    const res = await fetch("/api/actions/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeConvId || undefined,
        toolCallId: tc.id,
        name: tc.name,
        args: tc.args,
        decision,
      }),
    });
    if (res.ok) {
      const updated = (await res.json()) as {
        status: ToolCallItem["status"];
        resultSummary: string;
      };
      setMessages((prev) =>
        prev.map((m) => ({
          ...m,
          toolCalls: m.toolCalls?.map((item) =>
            item.id === tc.id
              ? {
                  ...item,
                  status: updated.status,
                  resultSummary: updated.resultSummary,
                }
              : item
          ),
        }))
      );
      void loadOverview();
    }
  }

  return (
    <AppShell
      title="AI Chat & Command Center"
      subtitle="Talk naturally in Hindi, Hinglish, or English with Smart Actions"
    >
      <div className="space-y-6">
        {setupError && (
          <SetupBanner
            title="AI Provider Configuration Needed"
            message={setupError.message}
            requiredEnvVar={setupError.requiredEnvVar}
          />
        )}

        {user && !user.profile.onboardingCompleted && (
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-indigo-600 dark:text-indigo-300">
                Complete your 1-minute Personal Daily Routine Setup
              </p>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                Share your goals, work/college hours, wake & sleep times so Anuvex can personalize your schedule.
              </p>
            </div>
            <Link
              href="/planner"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              Setup Daily Routine →
            </Link>
          </div>
        )}

        {/* Top Dashboard Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/tasks"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 hover:border-indigo-500/40 transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Today&apos;s Pending</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold mt-2">{stats.pending}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {stats.dueToday} due today
            </p>
          </Link>

          <Link
            href="/tasks"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 hover:border-indigo-500/40 transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Completed Tasks</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold mt-2">{stats.completed}</p>
            <p className="text-[11px] text-slate-500 mt-1">Verified done</p>
          </Link>

          <Link
            href="/goals"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 hover:border-indigo-500/40 transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Goal Progress</span>
              <Target className="w-4 h-4 text-indigo-500" />
            </div>
            <p className="text-2xl font-bold mt-2">{goalProgressAvg}%</p>
            <p className="text-[11px] text-slate-500 mt-1">Average active goals</p>
          </Link>

          <Link
            href="/tasks"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 hover:border-indigo-500/40 transition"
          >
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Reminders</span>
              <Bell className="w-4 h-4 text-sky-500" />
            </div>
            <p className="text-2xl font-bold mt-2">{stats.upcomingReminders}</p>
            <p className="text-[11px] text-slate-500 mt-1">Upcoming scheduled</p>
          </Link>
        </div>

        {/* Main Chat Workspace */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Conversation History + Orb */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 flex flex-col items-center gap-4">
              <AssistantOrb state={orbState} size="md" />
              <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="text-xs font-medium text-slate-500">
                  Reply Style
                </label>
                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as "hinglish" | "hi" | "en")
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="hinglish">Hinglish</option>
                  <option value="hi">Hindi (हिंदी)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent Chats</h2>
                <div className="flex items-center gap-1.5">
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={exportChatMarkdown}
                      className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-indigo-500"
                      title="Export conversation as Markdown"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startNewChat}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500"
                  >
                    <Plus className="w-3.5 h-3.5" /> New
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Filter chats..."
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-xs"
              />
              {conversations.filter((c) =>
                c.title.toLowerCase().includes(convSearch.toLowerCase())
              ).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No conversations found.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {conversations
                    .filter((c) =>
                      c.title.toLowerCase().includes(convSearch.toLowerCase())
                    )
                    .map((c) => (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between gap-1 px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
                        activeConvId === c.id
                          ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-medium"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800/70"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openConversation(c.id)}
                        className="flex-1 text-left truncate"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void renameConversation(c.id, c.title)}
                        className="text-slate-400 hover:text-indigo-500 p-1"
                        aria-label="Rename conversation"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteConversation(c.id)}
                        className="text-slate-400 hover:text-rose-500 p-1"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chat Thread & Composer */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] flex flex-col h-[620px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
                  <Sparkles className="w-8 h-8 text-indigo-500" />
                  <h3 className="font-semibold text-base">
                    Namaste {user?.name}! How can Anuvex help today?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ask in Hindi, Hinglish, or English for daily planning, coding
                    help, business strategy, study notes, or creating tasks.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      "Aaj ke liye ek focused daily plan suggest karo",
                      "Create a high priority task to review project roadmap",
                      "Mujhe study consistency ke liye practical tips do",
                    ].map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => sendMessage(starter)}
                        className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-indigo-600 text-white whitespace-pre-wrap"
                          : "bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {msg.role === "user" ? (
                        msg.content
                      ) : msg.content ? (
                        <FormattedMessage content={msg.content} />
                      ) : streaming ? (
                        "..."
                      ) : (
                        ""
                      )}
                    </div>

                    {msg.role === "assistant" && msg.content && !streaming && (
                      <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-slate-400">
                        <button
                          type="button"
                          onClick={() => void navigator.clipboard?.writeText(msg.content)}
                          className="inline-flex items-center gap-1 hover:text-indigo-400"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => speakMessage(msg.content)}
                          className="inline-flex items-center gap-1 hover:text-indigo-400"
                        >
                          <Volume2 className="w-3 h-3" /> Speak
                        </button>
                      </div>
                    )}

                    {msg.toolCalls && msg.toolCalls.length > 0 && (
                      <div className="mt-2 space-y-2 max-w-[85%] w-full">
                        {msg.toolCalls.map((tc) => (
                          <div
                            key={tc.id}
                            className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3 text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-indigo-500">
                                Smart Action: {tc.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 uppercase text-[10px]">
                                {tc.status}
                              </span>
                            </div>
                            {tc.resultSummary && <p>{tc.resultSummary}</p>}
                            {tc.status === "proposed" && (
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToolDecision(tc, "confirm")
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-500"
                                >
                                  <Check className="w-3.5 h-3.5" /> Confirm & Run
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToolDecision(tc, "cancel")}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800"
                                >
                                  <X className="w-3.5 h-3.5" /> Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>

            {chatError && (
              <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{chatError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={toggleVoiceMic}
                className={`p-2.5 rounded-xl border transition ${
                  listening
                    ? "bg-emerald-600 text-white border-emerald-500"
                    : "border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
                title={listening ? "Stop voice input" : "Start voice input"}
                aria-label="Toggle microphone input"
              >
                {listening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Anuvex AI in Hindi, Hinglish, or English..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              {streaming ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Square className="w-3.5 h-3.5 fill-current" /> Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
