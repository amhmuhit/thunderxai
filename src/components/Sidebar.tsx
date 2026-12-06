"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Code2,
  Copy,
  Download,
  Folder,
  FolderPlus,
  Moon,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import type {
  ChatLabelIcon,
  ChatSession,
  ProviderStatus,
  ThemeMode,
} from "@/lib/types";

const BRAND_LOGO_PNG = "https://i.ibb.co.com/4nMTc0yY/20261206-223629.png";

interface SidebarProps {
  chats: ChatSession[];
  activeId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  groupFilter: string | null;
  onGroupFilterChange: (g: string | null) => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onSetChatGroup: (id: string, group: string | null) => void;
  onSetChatLabel: (id: string, labelIcon: ChatLabelIcon) => void;
  onDuplicateChat: (id: string) => void;
  onSummarizeChat: (id: string) => void;
  onExportChat: (id: string) => void;
  status: ProviderStatus;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  isOpen: boolean;
  onClose: () => void;
  compactSide: boolean;
}

function formatChatTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function LabelVector({ icon }: { icon?: ChatLabelIcon }) {
  if (!icon) return null;
  const cls = "h-3.5 w-3.5 shrink-0 text-[var(--accent)]";
  switch (icon) {
    case "star":
      return <Star className={cls} />;
    case "code":
      return <Code2 className={cls} />;
    case "bookmark":
      return <Bookmark className={cls} />;
    case "sparkles":
      return <Sparkles className={cls} />;
    case "zap":
      return <Zap className={cls} />;
    default:
      return null;
  }
}

export default function Sidebar({
  chats,
  activeId,
  searchQuery,
  onSearchChange,
  groupFilter,
  onGroupFilterChange,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onSetChatGroup,
  onSetChatLabel,
  onDuplicateChat,
  onSummarizeChat,
  onExportChat,
  status,
  theme,
  onToggleTheme,
  onOpenSettings,
  isOpen,
  onClose,
  compactSide,
}: SidebarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [menuChatId, setMenuChatId] = useState<string | null>(null);
  const [groupEditId, setGroupEditId] = useState<string | null>(null);
  const [groupDraft, setGroupDraft] = useState("");
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuChatId(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const groups = useMemo(() => {
    const set = new Set<string>();
    chats.forEach((c) => {
      if (c.group) set.add(c.group);
    });
    return Array.from(set);
  }, [chats]);

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chats.filter((c) => {
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text && m.text.toLowerCase().includes(q));
      const matchesGroup = !groupFilter || c.group === groupFilter;
      return matchesQuery && matchesGroup;
    });
  }, [chats, groupFilter, searchQuery]);

  const commitRename = (id: string) => {
    if (renameDraft.trim()) {
      onRenameChat(id, renameDraft.trim());
    }
    setRenamingId(null);
  };

  const commitGroup = (id: string) => {
    onSetChatGroup(id, groupDraft.trim() || null);
    setGroupEditId(null);
  };

  const labelOptions: { key: ChatLabelIcon; icon: React.ReactNode; label: string }[] = [
    { key: "star", icon: <Star className="h-3.5 w-3.5" />, label: "Star" },
    { key: "code", icon: <Code2 className="h-3.5 w-3.5" />, label: "Code" },
    { key: "bookmark", icon: <Bookmark className="h-3.5 w-3.5" />, label: "Bookmark" },
    { key: "sparkles", icon: <Sparkles className="h-3.5 w-3.5" />, label: "Idea" },
    { key: "zap", icon: <Zap className="h-3.5 w-3.5" />, label: "Fast" },
    { key: null, icon: <X className="h-3.5 w-3.5" />, label: "Clear" },
  ];

  const anyOnline = status.moda.ok || status.rewind.ok;

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] transition-transform duration-300 ease-out lg:static lg:translate-x-0 ${
        isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      } ${compactSide ? "w-[235px]" : "w-[285px]"}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5 px-3.5 pb-2 pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-sm">
            <img
              src={BRAND_LOGO_PNG}
              alt="Smart AI"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-bold tracking-tight text-[var(--text-primary)]">
              Smart AI
            </div>
            {!compactSide && (
              <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                Unified Workspace
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="grid h-8 w-8 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pb-2 pt-1">
        <button
          type="button"
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-3.5 py-2.5 text-[13px] font-semibold text-[var(--on-accent)] shadow-sm transition-transform active:scale-[0.98] hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-4 w-4 stroke-[2.4]" />
          {!compactSide && <span>New Chat</span>}
        </button>
      </div>

      {/* Search Box */}
      <div className="px-3 pb-2">
        <label className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 focus-within:border-[var(--accent)]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search chats..."
            autoComplete="off"
            className="w-full min-w-0 bg-transparent text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </label>
      </div>

      {/* Group Filter Pills */}
      {groups.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3 pb-2">
          <button
            type="button"
            onClick={() => onGroupFilterChange(null)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              !groupFilter
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            All
          </button>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onGroupFilterChange(groupFilter === g ? null : g)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                groupFilter === g
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      {/* Chat List */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {filteredChats.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-[var(--text-muted)]">
            {searchQuery || groupFilter
              ? "No matching chats found"
              : "No chats yet — start a new conversation"}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filteredChats.map((c, idx) => {
              const prevGroup = idx > 0 ? filteredChats[idx - 1].group || null : null;
              const curGroup = c.group || null;
              const showGroupHeader = curGroup && curGroup !== prevGroup;
              const isActive = c.id === activeId;
              const lastMsg = c.messages.length
                ? c.messages[c.messages.length - 1].text.slice(0, 48)
                : "Empty conversation";

              return (
                <React.Fragment key={c.id}>
                  {showGroupHeader && (
                    <div className="flex items-center gap-1.5 px-2.5 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <Folder className="h-3 w-3" />
                      <span className="truncate">{curGroup}</span>
                    </div>
                  )}

                  <div
                    onClick={() => {
                      if (renamingId !== c.id && groupEditId !== c.id) {
                        onSelectChat(c.id);
                      }
                    }}
                    className={`group relative flex cursor-pointer flex-col gap-0.5 rounded-xl border px-2.5 py-2 transition-colors ${
                      isActive
                        ? "border-[var(--border-strong)] bg-[var(--bg-active)]"
                        : "border-transparent hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <LabelVector icon={c.labelIcon} />

                      {renamingId === c.id ? (
                        <input
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => commitRename(c.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename(c.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full rounded-md border border-[var(--accent)] bg-[var(--bg-app)] px-1.5 py-0.5 text-[13px] font-medium text-[var(--text-primary)] focus:outline-none"
                        />
                      ) : (
                        <span
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setRenamingId(c.id);
                            setRenameDraft(c.title);
                          }}
                          title="Double-click to rename"
                          className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--text-primary)]"
                        >
                          {c.title}
                        </span>
                      )}

                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuChatId((prev) => (prev === c.id ? null : c.id));
                          }}
                          title="Chat options"
                          className="grid h-6 w-6 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat(c.id);
                          }}
                          title="Delete chat"
                          className="grid h-6 w-6 place-items-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--error-bg)] hover:text-[var(--semantic-error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {!compactSide && (
                      <>
                        <div className="truncate text-[11.5px] text-[var(--text-secondary)]">
                          {lastMsg}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {formatChatTime(c.updatedAt || c.createdAt)} · {c.messages.length} msgs
                        </div>
                      </>
                    )}

                    {/* Inline Group Input */}
                    {groupEditId === c.id && (
                      <div
                        className="mt-1.5 flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          autoFocus
                          value={groupDraft}
                          onChange={(e) => setGroupDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitGroup(c.id);
                            if (e.key === "Escape") setGroupEditId(null);
                          }}
                          placeholder="Folder name (empty to clear)"
                          className="min-w-0 flex-1 rounded-lg border border-[var(--accent)] bg-[var(--bg-app)] px-2 py-1 text-[11.5px] text-[var(--text-primary)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitGroup(c.id)}
                          className="rounded-lg bg-[var(--accent)] px-2 py-1 text-[11px] font-semibold text-[var(--on-accent)]"
                        >
                          Save
                        </button>
                      </div>
                    )}

                    {/* Chat Context Menu */}
                    {menuChatId === c.id && (
                      <div
                        ref={menuRef}
                        onClick={(e) => e.stopPropagation()}
                        className="liquid-glass-modal absolute right-2 top-9 z-50 w-52 rounded-2xl p-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setMenuChatId(null);
                            setRenamingId(c.id);
                            setRenameDraft(c.title);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Rename</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuChatId(null);
                            setGroupEditId(c.id);
                            setGroupDraft(c.group || "");
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        >
                          <FolderPlus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Organize in Folder</span>
                        </button>

                        {/* Vector Label Picker */}
                        <div className="my-1 border-y border-[var(--border-hairline)] px-2 py-1.5">
                          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            Label Icon
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            {labelOptions.map((opt) => (
                              <button
                                key={String(opt.key)}
                                type="button"
                                title={opt.label}
                                onClick={() => {
                                  onSetChatLabel(c.id, opt.key);
                                  setMenuChatId(null);
                                }}
                                className={`grid h-7 w-7 place-items-center rounded-lg transition-colors ${
                                  c.labelIcon === opt.key
                                    ? "bg-[var(--bg-active)] text-[var(--accent)]"
                                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                                }`}
                              >
                                {opt.icon}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setMenuChatId(null);
                            onDuplicateChat(c.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        >
                          <Copy className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Duplicate Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuChatId(null);
                            onSummarizeChat(c.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Summarize Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuChatId(null);
                            onExportChat(c.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        >
                          <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Export Markdown</span>
                        </button>
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer: Connection Status + Theme + Settings */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-3 py-2.5">
        <div
          className="flex min-w-0 items-center gap-2 text-[11px] text-[var(--text-secondary)]"
          title={`Moda: ${status.moda.ok ? `${status.moda.ms}ms Online` : "Offline"} | Rewind: ${
            status.rewind.ok ? `${status.rewind.ms}ms Online` : "Blocked on datacenter / Offline"
          }`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              status.loading
                ? "bg-[var(--text-muted)]"
                : anyOnline
                ? "bg-[var(--semantic-success)] shadow-[0_0_8px_var(--semantic-success)]"
                : "bg-[var(--semantic-error)] shadow-[0_0_8px_var(--semantic-error)]"
            }`}
          />
          <span className="truncate">
            {status.loading
              ? "Connecting..."
              : `Moda ${status.moda.ok ? `${status.moda.ms}ms` : "Off"} · Rewind ${
                  status.rewind.ok ? "OK" : "Off"
                }`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === "amoled" ? "Switch to Apple Clean White" : "Switch to Deep AMOLED"}
            className="grid h-8 w-8 place-items-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {theme === "amoled" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="grid h-8 w-8 place-items-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
