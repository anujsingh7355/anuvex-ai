"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

/**
 * Safely renders assistant messages with fenced code blocks, inline code,
 * bold segments, and lists without using dangerouslySetInnerHTML.
 */
export function FormattedMessage({ content }: { content: string }) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!content) return null;

  const segments = content.split(/(```[\s\S]*?```)/g);

  function copyCode(code: string, idx: number) {
    void navigator.clipboard?.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 1500);
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed break-words">
      {segments.map((segment, idx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const lang =
            firstNewline > 0 ? inner.slice(0, firstNewline).trim() : "code";
          const code =
            firstNewline > 0 ? inner.slice(firstNewline + 1) : inner;

          return (
            <div
              key={idx}
              className="rounded-xl overflow-hidden border border-slate-700/60 bg-slate-950 text-slate-100 my-1"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 text-[11px] text-slate-400">
                <span className="font-mono uppercase">{lang || "code"}</span>
                <button
                  type="button"
                  onClick={() => copyCode(code, idx)}
                  className="inline-flex items-center gap-1 hover:text-white transition"
                >
                  {copiedIndex === idx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 overflow-x-auto text-xs font-mono">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        const lines = segment.split("\n");
        return (
          <div key={idx} className="space-y-1">
            {lines.map((line, lIdx) => {
              if (!line.trim()) return <div key={lIdx} className="h-1" />;
              return (
                <p key={lIdx} className="whitespace-pre-wrap">
                  {renderInlineTokens(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function renderInlineTokens(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-black/15 dark:bg-white/10 font-mono text-xs"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
