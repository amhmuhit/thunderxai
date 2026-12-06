"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Brain, ChevronDown, Search, Star } from "lucide-react";
import {
  ALL_MODELS,
  MENU_SECTIONS,
  PROVIDER_NAME,
  isThinkModel,
} from "@/lib/models";

interface ModelPickerProps {
  currentModel: string;
  onSelectModel: (id: string) => void;
  favs: string[];
  onToggleFav: (id: string) => void;
  usage: Record<string, number>;
  latency: Record<string, number>;
  badModels: string[];
  isOpen: boolean;
  onToggle: (open?: boolean) => void;
}

export default function ModelPicker({
  currentModel,
  onSelectModel,
  favs,
  onToggleFav,
  usage,
  latency,
  badModels,
  isOpen,
  onToggle,
}: ModelPickerProps) {
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const favSet = useMemo(() => new Set(favs), [favs]);
  const badSet = useMemo(() => new Set(badModels), [badModels]);

  const activeModelObj = useMemo(
    () => ALL_MODELS.find((m) => m.id === currentModel) || ALL_MODELS[0],
    [currentModel]
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (isOpen && wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onToggle(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [isOpen, onToggle]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [isOpen]);

  const q = query.trim().toLowerCase();

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => onToggle(!isOpen)}
        className="flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--text-primary)] shadow-sm transition-all hover:bg-[var(--bg-hover)] active:scale-[0.97]"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: activeModelObj.color }}
        />
        <span className="max-w-[130px] truncate sm:max-w-[180px]">
          {activeModelObj.name}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="liquid-glass-modal animate-msg-in absolute right-0 top-[calc(100%+8px)] z-50 max-h-[68vh] w-[min(92vw,360px)] overflow-y-auto overscroll-contain rounded-2xl p-2">
          {/* Sticky Search Input */}
          <div className="sticky top-0 z-10 mb-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 shadow-sm">
            <label className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 27 models..."
                className="w-full min-w-0 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </label>
          </div>

          {/* Categorized Model List */}
          <div className="flex flex-col gap-0.5 pb-1">
            {MENU_SECTIONS.map((sec) => {
              const items = ALL_MODELS.filter((m) => {
                if (!sec.filter(m, favSet, badSet)) return false;
                if (!q) return true;
                return (
                  m.name.toLowerCase().includes(q) ||
                  m.id.toLowerCase().includes(q) ||
                  m.tag.toLowerCase().includes(q) ||
                  PROVIDER_NAME[m.provider].toLowerCase().includes(q)
                );
              });

              if (items.length === 0) return null;

              return (
                <div key={sec.key} className="mt-1 first:mt-0">
                  <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {sec.label} ({items.length})
                  </div>

                  {items.map((m) => {
                    const isCurrent = m.id === currentModel;
                    const isBad = badSet.has(m.id);
                    const isFav = favSet.has(m.id);
                    const think = isThinkModel(m.id);
                    const count = usage[m.id];
                    const ms = latency[m.id];

                    return (
                      <div
                        key={`${sec.key}-${m.id}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectModel(m.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectModel(m.id);
                          }
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                          isCurrent
                            ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                            : "hover:bg-[var(--bg-hover)]"
                        }`}
                      >
                        <span
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-bold text-white shadow-sm"
                          style={{ backgroundColor: m.color }}
                        >
                          {m.name[0]}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`truncate text-[13px] ${
                                isCurrent ? "font-semibold" : "font-medium"
                              } ${isBad ? "opacity-55" : ""}`}
                            >
                              {m.name}
                            </span>
                            {think && (
                              <Brain
                                className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                                aria-label="Reasoning model"
                              />
                            )}
                            {isBad && (
                              <AlertTriangle
                                className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-warning)]"
                                aria-label="Unstable model"
                              />
                            )}
                          </div>

                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-semibold ${
                                m.provider === "gama"
                                  ? "bg-purple-500/15 text-purple-500 dark:text-purple-400"
                                  : "bg-[var(--bg-active)] text-[var(--accent)]"
                              }`}
                            >
                              {PROVIDER_NAME[m.provider]}
                            </span>
                            <span>{m.tag}</span>
                            {count ? <span>· {count}x</span> : null}
                            {ms ? <span>· {Math.max(1, Math.round(ms / 1000))}s</span> : null}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFav(m.id);
                          }}
                          title={isFav ? "Remove from favorites" : "Add to favorites"}
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors hover:bg-[var(--bg-hover)] ${
                            isFav
                              ? "text-[var(--accent)]"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Star
                            className="h-3.5 w-3.5"
                            fill={isFav ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
