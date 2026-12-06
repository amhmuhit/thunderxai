"use client";

import React from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<[string, string]> = [
  ["Ctrl / Cmd + K", "New Chat"],
  ["Ctrl / Cmd + M", "Toggle Model Picker"],
  ["? or Ctrl + /", "Open Keyboard Shortcuts"],
  ["Esc", "Close Menus & Dialogs"],
  ["Enter", "Send Message"],
  ["Shift + Enter", "Insert New Line"],
];

export default function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass-modal animate-msg-in w-full max-w-[420px] rounded-[28px] p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="grid h-8 w-8 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {SHORTCUTS.map(([keys, desc]) => (
            <div
              key={keys}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3.5 py-2.5 text-xs"
            >
              <span className="font-medium text-[var(--text-primary)]">{desc}</span>
              <kbd className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[11px] font-semibold text-[var(--text-secondary)] shadow-sm">
                {keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end border-t border-[var(--border-hairline)] pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--on-accent)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
