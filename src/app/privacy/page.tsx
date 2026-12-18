"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Camera, Mic, ShieldCheck, Trash2, Bell } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface PrivacyData {
  memoryEnabled: boolean;
  cameraPermissionStatus: "not_requested" | "granted" | "denied" | "revoked";
  microphonePermissionStatus:
    | "not_requested"
    | "granted"
    | "denied"
    | "revoked";
  allowPhotoSaving: boolean;
  allowVisualAiUpload: boolean;
  allowVoiceAiProcessing: boolean;
  retentionDays: number;
  reminderPreferences: {
    enabled: boolean;
    dailyMorningTime: string;
    dailyEveningReviewTime: string;
    browserNotifications: boolean;
  };
}

export default function PrivacyPermissionsPage() {
  const [prefs, setPrefs] = useState<PrivacyData | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadPrefs = useCallback(async () => {
    const res = await fetch("/api/privacy");
    if (res.ok) {
      const data = (await res.json()) as { preferences: PrivacyData };
      setPrefs(data.preferences);
    }
  }, []);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  async function patchPrefs(update: Record<string, unknown>, note?: string) {
    const res = await fetch("/api/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    });
    if (res.ok) {
      const data = (await res.json()) as { preferences: PrivacyData };
      setPrefs(data.preferences);
      if (note) setStatusMessage(note);
    }
  }

  async function purgeCaptures() {
    const res = await fetch("/api/privacy", { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { deletedCaptures: number };
      setStatusMessage(
        `Deleted ${data.deletedCaptures} saved camera capture(s) permanently.`
      );
    }
  }

  return (
    <AppShell
      title="Privacy & Permissions"
      subtitle="Revoke camera/mic access, control AI data sharing, and configure retention"
    >
      <div className="max-w-4xl space-y-6">
        {statusMessage && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-500">
            {statusMessage}
          </div>
        )}

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 text-xs space-y-2">
          <p className="font-semibold text-emerald-500 flex items-center gap-2 text-sm">
            <ShieldCheck className="w-4 h-4" /> Anuvex Technologies Privacy Commitments
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
            <li>Camera frames and microphone audio are NOT persisted by default.</li>
            <li>No hidden background capture, no 24/7 surveillance, and no face recognition.</li>
            <li>Administrators cannot read your private chats, memories, or media.</li>
          </ul>
        </div>

        {prefs && (
          <div className="grid md:grid-cols-2 gap-6">
            {/* Camera Controls */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold inline-flex items-center gap-2">
                  <Camera className="w-4 h-4 text-indigo-500" /> Camera Permission
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] uppercase bg-slate-100 dark:bg-slate-800">
                  {prefs.cameraPermissionStatus}
                </span>
              </div>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Allow Optional Photo Saving</span>
                <input
                  type="checkbox"
                  checked={prefs.allowPhotoSaving}
                  onChange={(e) =>
                    void patchPrefs({ allowPhotoSaving: e.target.checked })
                  }
                />
              </label>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Allow Explicit Visual AI Analysis</span>
                <input
                  type="checkbox"
                  checked={prefs.allowVisualAiUpload}
                  onChange={(e) =>
                    void patchPrefs({ allowVisualAiUpload: e.target.checked })
                  }
                />
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    void patchPrefs(
                      { cameraPermissionStatus: "revoked" },
                      "Camera permission revoked. Visual uploads and photo saving disabled."
                    )
                  }
                  className="flex-1 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold hover:bg-rose-500/10"
                >
                  Revoke Camera Access
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void patchPrefs(
                      { cameraPermissionStatus: "not_requested" },
                      "Camera status reset so you can re-authorize when needed."
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Microphone Controls */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold inline-flex items-center gap-2">
                  <Mic className="w-4 h-4 text-emerald-500" /> Microphone Permission
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] uppercase bg-slate-100 dark:bg-slate-800">
                  {prefs.microphonePermissionStatus}
                </span>
              </div>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Allow Voice AI Command Processing</span>
                <input
                  type="checkbox"
                  checked={prefs.allowVoiceAiProcessing}
                  onChange={(e) =>
                    void patchPrefs({
                      allowVoiceAiProcessing: e.target.checked,
                    })
                  }
                />
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    void patchPrefs(
                      { microphonePermissionStatus: "revoked" },
                      "Microphone permission revoked."
                    )
                  }
                  className="flex-1 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold hover:bg-rose-500/10"
                >
                  Revoke Microphone Access
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void patchPrefs(
                      { microphonePermissionStatus: "not_requested" },
                      "Microphone status reset."
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Retention & Reminders */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" /> Retention & Reminders
              </h2>
              <div className="space-y-1 text-xs">
                <label className="font-medium">
                  Data Retention Window (days): {prefs.retentionDays}
                </label>
                <input
                  type="range"
                  min={7}
                  max={365}
                  value={prefs.retentionDays}
                  onChange={(e) =>
                    void patchPrefs({ retentionDays: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Daily Planning Reminders Enabled</span>
                <input
                  type="checkbox"
                  checked={prefs.reminderPreferences.enabled}
                  onChange={(e) =>
                    void patchPrefs({
                      reminderPreferences: { enabled: e.target.checked },
                    })
                  }
                />
              </label>
              <div className="flex items-center justify-between text-xs pt-1">
                <span>Browser Desktop Notifications</span>
                <button
                  type="button"
                  onClick={async () => {
                    if (typeof window === "undefined" || !("Notification" in window)) {
                      setStatusMessage("Browser notifications are not supported here.");
                      return;
                    }
                    const perm = await Notification.requestPermission();
                    const granted = perm === "granted";
                    await patchPrefs(
                      { reminderPreferences: { browserNotifications: granted } },
                      granted
                        ? "Browser notifications enabled."
                        : "Browser notification permission was not granted."
                    );
                    if (granted) {
                      new Notification("Anuvex AI", {
                        body: "Task & daily planning reminders are active.",
                      });
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl border border-indigo-500/40 text-indigo-500 font-medium hover:bg-indigo-500/10"
                >
                  {prefs.reminderPreferences.browserNotifications
                    ? "Enabled (Test)"
                    : "Enable Alerts"}
                </button>
              </div>
            </div>

            {/* Media Purge */}
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 space-y-4">
              <h2 className="text-sm font-semibold text-rose-500">
                Delete Saved Visual Data
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Immediately remove all optional camera captures saved to your
                account.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/api/privacy/export"
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Download My Data (JSON)
                </a>
                <button
                  type="button"
                  onClick={() => void purgeCaptures()}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Delete All Saved Captures
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
