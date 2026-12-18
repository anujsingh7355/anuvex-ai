"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Sparkles,
  Trash2,
  ShieldCheck,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SetupBanner } from "@/components/ui/SetupBanner";

interface SavedCaptureItem {
  id: string;
  label: string;
  imageDataUrl: string;
  analysisSummary: string;
  sizeBytes: number;
  createdAt: string;
}

export default function CameraAssistantPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(
    "Read any visible text or explain what is shown in this image clearly."
  );
  const [explicitConsent, setExplicitConsent] = useState(false);
  const [saveCapture, setSaveCapture] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [setupBanner, setSetupBanner] = useState<{
    message: string;
    requiredEnvVar?: string;
  } | null>(null);
  const [savedCaptures, setSavedCaptures] = useState<SavedCaptureItem[]>([]);

  const loadSavedCaptures = useCallback(async () => {
    const res = await fetch("/api/camera/captures");
    if (res.ok) {
      const data = (await res.json()) as { captures: SavedCaptureItem[] };
      setSavedCaptures(data.captures);
    }
  }, []);

  useEffect(() => {
    void loadSavedCaptures();
    return () => {
      stopCamera();
    };
  }, [loadSavedCaptures]);

  async function startCamera() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      await fetch("/api/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cameraPermissionStatus: "granted" }),
      });
    } catch {
      setError(
        "Camera permission was denied or unavailable. Anuvex AI never activates the camera without explicit permission."
      );
      await fetch("/api/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cameraPermissionStatus: "denied" }),
      }).catch(() => {});
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  function captureFrame() {
    if (!videoRef.current || !canvasRef.current || !cameraActive) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    setCapturedImage(dataUrl);
    setAnalysis(null);
  }

  async function analyzeCapture() {
    if (!capturedImage) return;
    if (!explicitConsent) {
      setError(
        "Please check the consent box confirming you want to send this single captured image to the AI provider."
      );
      return;
    }
    setError(null);
    setSetupBanner(null);
    setAnalyzing(true);
    try {
      const res = await fetch("/api/camera/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: capturedImage,
          prompt,
          explicitVisualConsent: true,
          saveCapture,
        }),
      });
      const data = (await res.json()) as {
        analysis?: string;
        saved?: boolean;
        saveNotice?: string;
        error?: string;
        code?: string;
        requiredEnvVar?: string;
      };
      if (!res.ok) {
        if (data.code === "AI_NOT_CONFIGURED") {
          setSetupBanner({
            message: data.error || "AI Vision provider is not configured.",
            requiredEnvVar: data.requiredEnvVar,
          });
        }
        setError(data.error || "Image analysis failed.");
        return;
      }
      setAnalysis(
        data.saveNotice
          ? `${data.analysis}\n\nNote: ${data.saveNotice}`
          : data.analysis || ""
      );
      if (data.saved) {
        void loadSavedCaptures();
      }
    } catch {
      setError("Network error during visual analysis.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function deleteCapture(id?: string) {
    const url = id
      ? `/api/camera/captures?id=${encodeURIComponent(id)}`
      : "/api/camera/captures";
    const res = await fetch(url, { method: "DELETE" });
    if (res.ok) {
      void loadSavedCaptures();
    }
  }

  return (
    <AppShell
      title="Camera & Visual AI"
      subtitle="Permission-controlled capture for reading text & explaining user-selected visuals"
    >
      <div className="space-y-6">
        {setupBanner && (
          <SetupBanner
            message={setupBanner.message}
            requiredEnvVar={setupBanner.requiredEnvVar}
          />
        )}

        {/* Strict Privacy Notice */}
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Strict Camera Privacy Controls
            </span>
            {cameraActive && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-semibold animate-pulse">
                CAMERA ACTIVE
              </span>
            )}
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            No hidden recording, no 24/7 surveillance, no automatic activation after
            restart, and no face recognition. Frames are only uploaded when you
            explicitly capture and approve analysis. Saved captures (optional) are
            stored encrypted-at-rest in your MongoDB user account and can be deleted
            here anytime.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Live Camera Preview */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Live Camera Preview</h2>
              <div className="flex gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" /> Start Camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CameraOff className="w-3.5 h-3.5" /> Stop Camera
                  </button>
                )}
              </div>
            </div>

            <div className="aspect-video rounded-xl bg-slate-950 overflow-hidden flex items-center justify-center relative border border-slate-800">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  cameraActive ? "block" : "hidden"
                }`}
              />
              {!cameraActive && (
                <div className="text-center p-6 space-y-2 text-slate-400">
                  <Camera className="w-8 h-8 mx-auto opacity-60" />
                  <p className="text-xs">
                    Camera is OFF. Click &ldquo;Start Camera&rdquo; to request permission.
                  </p>
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <button
              type="button"
              disabled={!cameraActive}
              onClick={captureFrame}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold transition"
            >
              Capture Image Frame
            </button>
          </div>

          {/* Captured Frame & Visual AI Prompt */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
            <h2 className="text-sm font-semibold">Analyze Captured Frame</h2>

            {capturedImage ? (
              <img
                src={capturedImage}
                alt="Captured camera preview"
                className="w-full aspect-video object-contain rounded-xl bg-slate-950 border border-slate-800"
              />
            ) : (
              <div className="aspect-video rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-xs text-slate-500 gap-2">
                <ImageIcon className="w-6 h-6 opacity-60" />
                Capture an image first to inspect and analyze it.
              </div>
            )}

            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="What should Anuvex analyze in this image?"
            />

            <div className="space-y-2 text-xs">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={explicitConsent}
                  onChange={(e) => setExplicitConsent(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  I explicitly approve sending this single captured image to the
                  configured server-side AI vision model.
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer text-slate-500">
                <input
                  type="checkbox"
                  checked={saveCapture}
                  onChange={(e) => setSaveCapture(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  Optional: Save this capture to my MongoDB history (requires
                  &ldquo;Allow Photo Saving&rdquo; enabled in Privacy Settings).
                </span>
              </label>
            </div>

            {error && (
              <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={!capturedImage || analyzing}
              onClick={analyzeCapture}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              {analyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Analyze with Visual AI
            </button>

            {analysis && (
              <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/20 p-4 text-xs whitespace-pre-wrap leading-relaxed">
                {analysis}
              </div>
            )}
          </div>
        </div>

        {/* Saved Captures Management */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Saved Captures History</h2>
              <p className="text-xs text-slate-500">
                Only populated when photo saving is explicitly enabled. Max 1.5 MB JPEG per capture.
              </p>
            </div>
            {savedCaptures.length > 0 && (
              <button
                type="button"
                onClick={() => deleteCapture()}
                className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-medium hover:bg-rose-500/10 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete All
              </button>
            )}
          </div>

          {savedCaptures.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              No saved camera captures stored.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedCaptures.map((cap) => (
                <div
                  key={cap.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
                >
                  <img
                    src={cap.imageDataUrl}
                    alt={cap.label}
                    className="h-36 w-full object-cover bg-slate-950"
                  />
                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between text-xs">
                    <div>
                      <p className="font-semibold truncate">{cap.label}</p>
                      <p className="text-slate-500 line-clamp-2 mt-1">
                        {cap.analysisSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCapture(cap.id)}
                      className="text-rose-500 hover:underline inline-flex items-center gap-1 text-[11px]"
                    >
                      <Trash2 className="w-3 h-3" /> Delete capture
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
