"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useApp } from "@/components/providers/AppProviders";

export default function AdminAIConfigPage() {
  const { user } = useApp();
  const [aiProvider, setAiProvider] = useState("openai");
  const [aiModel, setAiModel] = useState("gpt-4o-mini");
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState("https://api.openai.com/v1");
  const [temperature, setTemperature] = useState(0.7);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [motivationEnabled, setMotivationEnabled] = useState(true);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [signupEnabled, setSignupEnabled] = useState(true);
  const [defaultRetentionDays, setDefaultRetentionDays] = useState(30);
  const [maxSavedCaptureSizeKb, setMaxSavedCaptureSizeKb] = useState(1500);
  const [requireExplicitVisualConsent, setRequireExplicitVisualConsent] =
    useState(true);
  const [credentials, setCredentials] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const loadConfig = useCallback(async () => {
    const res = await fetch("/api/admin/config");
    if (res.ok) {
      const data = (await res.json()) as {
        config: {
          aiProvider: string;
          aiModel: string;
          openaiBaseUrl: string;
          temperature: number;
          features: {
            voiceEnabled: boolean;
            cameraEnabled: boolean;
            motivationEnabled: boolean;
            memoryEnabled: boolean;
            signupEnabled: boolean;
          };
          privacy: {
            defaultRetentionDays: number;
            maxSavedCaptureSizeKb: number;
            requireExplicitVisualConsent: boolean;
          };
        };
        providerCredentialsPresent: Record<string, boolean>;
      };
      setAiProvider(data.config.aiProvider);
      setAiModel(data.config.aiModel);
      setOpenaiBaseUrl(data.config.openaiBaseUrl);
      setTemperature(data.config.temperature ?? 0.7);
      setVoiceEnabled(data.config.features.voiceEnabled);
      setCameraEnabled(data.config.features.cameraEnabled);
      setMotivationEnabled(data.config.features.motivationEnabled);
      setMemoryEnabled(data.config.features.memoryEnabled);
      setSignupEnabled(data.config.features.signupEnabled);
      setDefaultRetentionDays(data.config.privacy.defaultRetentionDays);
      setMaxSavedCaptureSizeKb(data.config.privacy.maxSavedCaptureSizeKb);
      setRequireExplicitVisualConsent(
        data.config.privacy.requireExplicitVisualConsent
      );
      setCredentials(data.providerCredentialsPresent);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadConfig();
    }
  }, [user, loadConfig]);

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiProvider,
          aiModel,
          openaiBaseUrl,
          temperature: Number(temperature),
          features: {
            voiceEnabled,
            cameraEnabled,
            motivationEnabled,
            memoryEnabled,
            signupEnabled,
          },
          privacy: {
            defaultRetentionDays: Number(defaultRetentionDays),
            maxSavedCaptureSizeKb: Number(maxSavedCaptureSizeKb),
            requireExplicitVisualConsent,
            adminCannotReadPrivateChats: true,
          },
        }),
      });
      if (res.ok) {
        setSaved(true);
        void loadConfig();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="AI Provider, Features & Privacy Policies"
      subtitle="Configure active LLM routing, feature availability, and retention rules"
    >
      <form
        onSubmit={saveConfig}
        className="max-w-4xl grid md:grid-cols-2 gap-6"
      >
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
          <h2 className="text-sm font-semibold">AI Model Routing</h2>

          <div className="space-y-1 text-xs">
            <label className="font-medium">Active Provider</label>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="openai">
                OpenAI ({credentials.openai ? "Key Set" : "Key Missing"})
              </option>
              <option value="gemini">
                Google Gemini ({credentials.gemini ? "Key Set" : "Key Missing"})
              </option>
              <option value="anthropic">
                Anthropic ({credentials.anthropic ? "Key Set" : "Key Missing"})
              </option>
              <option value="ai_gateway">
                Vercel AI Gateway ({credentials.ai_gateway ? "Key Set" : "Key Missing"})
              </option>
              <option value="openai_compatible">
                OpenAI-Compatible ({credentials.openai_compatible ? "Key Set" : "Key Missing"})
              </option>
            </select>
          </div>

          <div className="space-y-1 text-xs">
            <label className="font-medium">Model Identifier</label>
            <input
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="font-medium">OpenAI / Gateway Base URL</label>
            <input
              value={openaiBaseUrl}
              onChange={(e) => setOpenaiBaseUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="font-medium">Temperature ({temperature})</label>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
          <h2 className="text-sm font-semibold">Feature Flags & Retention</h2>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Voice Assistant</span>
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) => setVoiceEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Camera Assistant</span>
              <input
                type="checkbox"
                checked={cameraEnabled}
                onChange={(e) => setCameraEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Daily Motivation Engine</span>
              <input
                type="checkbox"
                checked={motivationEnabled}
                onChange={(e) => setMotivationEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Personal Memory</span>
              <input
                type="checkbox"
                checked={memoryEnabled}
                onChange={(e) => setMemoryEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Public User Sign-Ups</span>
              <input
                type="checkbox"
                checked={signupEnabled}
                onChange={(e) => setSignupEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Require Explicit Visual AI Consent</span>
              <input
                type="checkbox"
                checked={requireExplicitVisualConsent}
                onChange={(e) =>
                  setRequireExplicitVisualConsent(e.target.checked)
                }
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <label className="font-medium">Default Retention (days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={defaultRetentionDays}
                onChange={(e) =>
                  setDefaultRetentionDays(Number(e.target.value))
                }
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="font-medium">Max Capture Size (KB)</label>
              <input
                type="number"
                min={100}
                max={4096}
                value={maxSavedCaptureSizeKb}
                onChange={(e) =>
                  setMaxSavedCaptureSizeKb(Number(e.target.value))
                }
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Configuration
            </button>
            {saved && (
              <span className="text-xs text-emerald-500 inline-flex items-center gap-1">
                <Check className="w-4 h-4" /> Saved
              </span>
            )}
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
