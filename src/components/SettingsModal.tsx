"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  Keyboard,
  KeyRound,
  PauseCircle,
  Maximize2,
  PanelLeftClose,
  Trash2,
  Upload,
  Wifi,
  X,
} from "lucide-react";
import type {
  AppSettings,
  BubbleStyle,
  FontScale,
  GlassDensity,
  ThemeMode,
} from "@/lib/types";
import { ALL_MODELS, MENU_SECTIONS } from "@/lib/models";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenShortcuts: () => void;
  onReauth: () => Promise<void>;
  onPing: () => Promise<void>;
  onExportAll: () => void;
  onImportAll: (file: File) => void;
  onWipeAll: () => void;
}

export default function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onOpenShortcuts,
  onReauth,
  onPing,
  onExportAll,
  onImportAll,
  onWipeAll,
}: SettingsModalProps) {
  const importRef = useRef<HTMLInputElement | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);

  if (!open) return null;

  const emptySet = new Set<string>();

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass-modal animate-msg-in max-h-[86dvh] w-full max-w-[540px] overflow-y-auto rounded-[28px] p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid h-8 w-8 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {/* Theme */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Appearance Theme
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1">
              {(
                [
                  { id: "light", label: "Apple Clean White" },
                  { id: "amoled", label: "Deep Black AMOLED" },
                ] as { id: ThemeMode; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                    settings.theme === t.id
                      ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Default Model */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Default Model (Unified 27 Models)
            </label>
            <select
              value={settings.model}
              onChange={(e) => onUpdateSettings({ model: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              {MENU_SECTIONS.filter((s) => s.key !== "fav").map((sec) => {
                const items = ALL_MODELS.filter((m) => sec.filter(m, emptySet, emptySet));
                if (items.length === 0) return null;
                return (
                  <optgroup key={sec.key} label={sec.label}>
                    {items.map((m) => (
                      <option key={`${sec.key}-${m.id}`} value={m.id}>
                        {m.name} — {m.id}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          {/* History Depth */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Context History Depth (Last N Messages Sent)
            </label>
            <div className="grid grid-cols-5 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1">
              {[4, 8, 10, 16, 32].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onUpdateSettings({ hist: n })}
                  className={`rounded-xl py-1.5 text-xs font-semibold transition-all ${
                    settings.hist === n
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Bubble Style */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Chat Bubble Style
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1">
              {(
                [
                  { id: "comfort", label: "Comfort" },
                  { id: "compact", label: "Compact" },
                  { id: "plain", label: "Minimal" },
                ] as { id: BubbleStyle; label: string }[]
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onUpdateSettings({ bubble: b.id })}
                  className={`rounded-xl py-1.5 text-xs font-semibold transition-all ${
                    settings.bubble === b.id
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Liquid Glass Density */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Liquid Glass Blur Density
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1">
              {(
                [
                  { id: 0, label: "Solid" },
                  { id: 1, label: "Normal" },
                  { id: 2, label: "Deep Blur" },
                ] as { id: GlassDensity; label: string }[]
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onUpdateSettings({ glass: g.id })}
                  className={`rounded-xl py-1.5 text-xs font-semibold transition-all ${
                    settings.glass === g.id
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Font Size
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1">
              {(
                [
                  { id: -1, label: "A-" },
                  { id: 0, label: "A" },
                  { id: 1, label: "A+" },
                  { id: 2, label: "A++" },
                ] as { id: FontScale; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUpdateSettings({ font: f.id })}
                  className={`rounded-xl py-1.5 text-xs font-semibold transition-all ${
                    settings.font === f.id
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Options */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Layout & Motion Options
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ motion: settings.motion === "off" ? "on" : "off" })
                }
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                  settings.motion === "off"
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <PauseCircle className="h-3.5 w-3.5" />
                <span>No Motion</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ width: settings.width === "full" ? "narrow" : "full" })
                }
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                  settings.width === "full"
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Full Width</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ compactSide: !settings.compactSide })
                }
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                  settings.compactSide
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
                <span>Compact Side</span>
              </button>
            </div>
          </div>

          {/* System Prompt */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              System Prompt (Assistant Instructions)
            </label>
            <textarea
              value={settings.sys}
              onChange={(e) => onUpdateSettings({ sys: e.target.value })}
              rows={3}
              className="w-full resize-y rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* Shortcuts Trigger */}
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Keyboard className="h-4 w-4 text-[var(--text-secondary)]" />
            <span>View Keyboard Shortcuts</span>
          </button>

          {/* Footer Actions */}
          <div className="mt-1 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={onReauth}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>New Accounts</span>
            </button>
            <button
              type="button"
              onClick={onPing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Wifi className="h-3.5 w-3.5" />
              <span>Test Ping</span>
            </button>
            <button
              type="button"
              onClick={onExportAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export All</span>
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportAll(file);
                e.target.value = "";
              }}
            />

            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--semantic-error)]/35 px-3.5 py-2 text-xs font-semibold text-[var(--semantic-error)] hover:bg-[var(--error-bg)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Wipe All</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setConfirmWipe(false);
                  onWipeAll();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--semantic-error)] px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Confirm Wipe?</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--on-accent)]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
