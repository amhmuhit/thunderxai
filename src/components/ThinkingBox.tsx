"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Brain, ChevronDown, ChevronRight } from "lucide-react";

interface ThinkingBoxProps {
  thinking?: string;
  thinkMs?: number;
  isLive: boolean;
}

interface ParsedStep {
  num: string;
  text: string;
}

function parseSteps(raw: string): ParsedStep[] {
  const parts = String(raw || "")
    .trim()
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);

  const out: ParsedStep[] = [];
  for (const p of parts) {
    for (const ln of p
      .split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean)) {
      const m = ln.match(/^(\d+)[.)]\s*(.+)$/);
      out.push({
        num: m ? m[1] : String(out.length + 1),
        text: m ? m[2] : ln,
      });
    }
  }
  return out.slice(0, 30);
}

export default function ThinkingBox({
  thinking = "",
  thinkMs = 0,
  isLive,
}: ThinkingBoxProps) {
  const [collapsed, setCollapsed] = useState(!isLive);
  const wasLiveRef = useRef(isLive);

  // Open while live; auto-collapse gracefully after reasoning completes
  useEffect(() => {
    if (isLive) {
      setCollapsed(false);
      wasLiveRef.current = true;
    } else if (wasLiveRef.current) {
      wasLiveRef.current = false;
      const timer = setTimeout(() => setCollapsed(true), 1400);
      return () => clearTimeout(timer);
    }
  }, [isLive]);

  const steps = useMemo(() => parseSteps(thinking), [thinking]);
  const secs = Math.max(1, Math.round(thinkMs / 1000));

  return (
    <div
      className={`mb-2 overflow-hidden rounded-2xl border transition-all ${
        isLive
          ? "border-[var(--accent)] bg-[var(--bg-elevated)] shadow-[0_0_20px_-6px_var(--accent)]"
          : collapsed
          ? "border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 opacity-75 hover:opacity-100"
          : "border-[var(--border-strong)] bg-[var(--bg-elevated)]"
      }`}
    >
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className={`flex w-full items-center gap-2 px-3.5 text-left transition-colors hover:bg-[var(--bg-hover)] ${
          collapsed ? "py-2 text-[11.5px]" : "py-2.5 text-xs"
        }`}
      >
        <Brain
          className={`h-3.5 w-3.5 shrink-0 text-[var(--accent)] ${
            isLive ? "animate-pulse" : ""
          }`}
        />

        {isLive ? (
          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <span>{steps.length > 0 ? "Thinking..." : "Analyzing request..."}</span>
            <span className="inline-flex items-center gap-1">
              <i className="typing-dot !h-1 !w-1" />
              <i className="typing-dot !h-1 !w-1" />
              <i className="typing-dot !h-1 !w-1" />
            </span>
          </div>
        ) : (
          <span className="font-medium text-[var(--text-secondary)]">
            Thought for <strong className="text-[var(--text-primary)]">{secs}s</strong>
          </span>
        )}

        <span className="ml-auto text-[var(--text-muted)]">
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {!collapsed && (
        <div className="max-h-60 overflow-y-auto border-t border-[var(--border-hairline)] px-3.5 py-2.5">
          <div className="flex flex-col gap-2">
            {steps.length > 0 ? (
              steps.map((s, idx) => (
                <div
                  key={`${s.num}-${idx}`}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]"
                >
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-[var(--accent)]/35 bg-[var(--bg-active)] text-[9.5px] font-bold text-[var(--accent)]">
                    {s.num}
                  </span>
                  <span className="break-words">{s.text}</span>
                </div>
              ))
            ) : (
              [1, 2, 3].map((n) => (
                <div key={n} className="flex items-center gap-2.5">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-[var(--accent)]/30 bg-[var(--bg-active)] text-[9.5px] font-bold text-[var(--accent)]">
                    {n}
                  </span>
                  <div
                    className="skeleton-shimmer h-2.5 rounded-full"
                    style={{ width: `${75 - n * 12}%` }}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
