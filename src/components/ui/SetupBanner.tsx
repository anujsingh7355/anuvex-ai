"use client";

import React from "react";
import { AlertTriangle, Terminal } from "lucide-react";

export function SetupBanner({
  title = "Integration Setup Required",
  message,
  requiredEnvVar,
}: {
  title?: string;
  message: string;
  requiredEnvVar?: string;
}) {
  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
        <div className="space-y-1.5">
          <p className="font-semibold">{title}</p>
          <p className="opacity-90 leading-relaxed">{message}</p>
          {requiredEnvVar && (
            <p className="inline-flex items-center gap-1.5 rounded-md bg-black/10 dark:bg-white/10 px-2.5 py-1 font-mono text-xs">
              <Terminal className="h-3.5 w-3.5" />
              Server env var: <strong>{requiredEnvVar}</strong>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
