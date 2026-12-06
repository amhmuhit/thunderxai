"use client";

import React from "react";
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Menu,
  Search,
  X,
} from "lucide-react";
import ModelPicker from "./ModelPicker";

interface TopbarProps {
  title: string;
  currentModel: string;
  onSelectModel: (id: string) => void;
  favs: string[];
  onToggleFav: (id: string) => void;
  usage: Record<string, number>;
  latency: Record<string, number>;
  badModels: string[];
  modelMenuOpen: boolean;
  onToggleModelMenu: (open?: boolean) => void;
  showChatSearchBtn: boolean;
  chatSearchOpen: boolean;
  chatSearchQuery: string;
  onToggleChatSearch: (open?: boolean) => void;
  onChatSearchChange: (q: string) => void;
  onChatSearchNext: (dir: 1 | -1) => void;
  onOpenShortcuts: () => void;
  onOpenSidebar: () => void;
}

export default function Topbar({
  title,
  currentModel,
  onSelectModel,
  favs,
  onToggleFav,
  usage,
  latency,
  badModels,
  modelMenuOpen,
  onToggleModelMenu,
  showChatSearchBtn,
  chatSearchOpen,
  chatSearchQuery,
  onToggleChatSearch,
  onChatSearchChange,
  onChatSearchNext,
  onOpenShortcuts,
  onOpenSidebar,
}: TopbarProps) {
  return (
    <header className="liquid-glass-bar sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] px-3.5 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open menu"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition-transform active:scale-95 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="truncate text-[14.5px] font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* In-chat Search */}
        {showChatSearchBtn && !chatSearchOpen && (
          <button
            type="button"
            onClick={() => onToggleChatSearch(true)}
            title="Search in conversation"
            className="grid h-9 w-9 place-items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Search className="h-4 w-4" />
          </button>
        )}

        {chatSearchOpen && (
          <div className="liquid-glass flex items-center gap-1 rounded-xl px-2.5 py-1">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <input
              autoFocus
              type="text"
              value={chatSearchQuery}
              onChange={(e) => onChatSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onChatSearchNext(e.shiftKey ? -1 : 1);
                } else if (e.key === "Escape") {
                  onToggleChatSearch(false);
                }
              }}
              placeholder="Find in chat..."
              className="w-28 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:w-44"
            />
            {chatSearchQuery && (
              <>
                <button
                  type="button"
                  onClick={() => onChatSearchNext(-1)}
                  title="Previous match"
                  className="grid h-6 w-6 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChatSearchNext(1)}
                  title="Next match"
                  className="grid h-6 w-6 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onToggleChatSearch(false)}
              title="Close search"
              className="grid h-6 w-6 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Shortcuts Button */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts (?)"
          className="hidden h-9 w-9 place-items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] sm:grid"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Unified 27-Model Picker */}
        <ModelPicker
          currentModel={currentModel}
          onSelectModel={onSelectModel}
          favs={favs}
          onToggleFav={onToggleFav}
          usage={usage}
          latency={latency}
          badModels={badModels}
          isOpen={modelMenuOpen}
          onToggle={onToggleModelMenu}
        />
      </div>
    </header>
  );
}
