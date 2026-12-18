"use client";

import React from "react";

export type OrbState = "idle" | "listening" | "speaking" | "thinking";

export function AssistantOrb({
  state = "idle",
  size = "md",
  label,
}: {
  state?: OrbState;
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const sizeClass =
    size === "sm"
      ? "w-10 h-10"
      : size === "lg"
      ? "w-36 h-36"
      : "w-20 h-20";

  const animClass =
    state === "listening"
      ? "orb-listening"
      : state === "speaking"
      ? "orb-speaking"
      : "orb-idle";

  const gradientClass =
    state === "listening"
      ? "from-emerald-400 via-teal-500 to-cyan-600"
      : state === "speaking"
      ? "from-sky-400 via-indigo-500 to-purple-600"
      : state === "thinking"
      ? "from-amber-400 via-indigo-500 to-violet-600"
      : "from-indigo-500 via-blue-500 to-cyan-400";

  const stateBadge =
    label ||
    (state === "listening"
      ? "Listening..."
      : state === "speaking"
      ? "Speaking..."
      : state === "thinking"
      ? "Thinking..."
      : "Anuvex Ready");

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div className="relative flex items-center justify-center">
        <div
          className={`${sizeClass} ${animClass} rounded-full bg-gradient-to-br ${gradientClass} relative flex items-center justify-center transition-all duration-300`}
          aria-label={`Anuvex AI orb status: ${stateBadge}`}
        >
          <div className="absolute inset-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/30" />
          <div className="w-1/3 h-1/3 rounded-full bg-white/80 blur-[2px]" />
        </div>
      </div>
      {size !== "sm" && (
        <span className="text-xs font-medium tracking-wide text-slate-600 dark:text-slate-300">
          {stateBadge}
        </span>
      )}
    </div>
  );
}
