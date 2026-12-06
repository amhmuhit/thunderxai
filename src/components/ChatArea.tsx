"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Paperclip } from "lucide-react";
import type { ChatSession } from "@/lib/types";
import { SUGGESTIONS } from "@/lib/models";
import MessageBubble from "./MessageBubble";

const HERO_LOGO_JPG =
  "https://i.ibb.co.com/ymWKBzdM/file-00000000f1d0821187e408cf49677feb.png";

interface ChatAreaProps {
  chat: ChatSession | null;
  isStreaming: boolean;
  streamingMessageId: string | null;
  currentModel: string;
  chatSearchQuery: string;
  activeSearchHit: number;
  onSearchHitsCount: (count: number) => void;
  onSelectSuggestion: (text: string) => void;
  onRegenerate: () => void;
  onSwitchToModaAndRetry: () => void;
  onEditUserMsg: (msgId: string) => void;
  onDeleteMsg: (msgId: string) => void;
  onExportMsg: (msgId: string) => void;
  onTogglePin: (msgId: string) => void;
  onReactMsg: (msgId: string, val: 1 | -1) => void;
  onEditAiMsg: (msgId: string, newText: string) => void;
  onSpeakMsg: (msgId: string) => void;
  onAiQuickAction: (prompt: string, msgId: string, includeRef?: boolean) => void;
  onOpenLightbox: (src: string) => void;
  onDropFiles: (files: File[]) => void;
  onToast: (msg: string, kind?: "ok" | "err" | "info") => void;
}

function formatDayLabel(ts: number): string {
  const d = new Date(ts);
  if (d.toDateString() === new Date().toDateString()) return "Today";
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export default function ChatArea({
  chat,
  isStreaming,
  streamingMessageId,
  chatSearchQuery,
  activeSearchHit,
  onSearchHitsCount,
  onSelectSuggestion,
  onRegenerate,
  onSwitchToModaAndRetry,
  onEditUserMsg,
  onDeleteMsg,
  onExportMsg,
  onTogglePin,
  onReactMsg,
  onEditAiMsg,
  onSpeakMsg,
  onAiQuickAction,
  onOpenLightbox,
  onDropFiles,
  onToast,
}: ChatAreaProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [showJump, setShowJump] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const isNearBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  }, []);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    const pin = () =>
      el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    pin();
    requestAnimationFrame(pin);
  }, []);

  useEffect(() => {
    scrollToBottom(true);
    setShowJump(false);
  }, [chat?.id, scrollToBottom]);

  const lastMsg = chat?.messages[chat.messages.length - 1];
  useEffect(() => {
    if (isNearBottom()) {
      scrollToBottom(false);
    }
  }, [chat?.messages.length, lastMsg?.text, lastMsg?.thinking, isNearBottom, scrollToBottom]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      if (isNearBottom()) {
        scrollToBottom(false);
      }
    };
    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, [isNearBottom, scrollToBottom]);

  useEffect(() => {
    const container = innerRef.current;
    if (!container || !chatSearchQuery.trim()) {
      onSearchHitsCount(0);
      return;
    }
    const hits = Array.from(
      container.querySelectorAll<HTMLElement>('mark[data-search-hit="true"]')
    );
    onSearchHitsCount(hits.length);
    if (hits.length > 0) {
      const target = hits[activeSearchHit % hits.length];
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [chatSearchQuery, activeSearchHit, chat?.messages, onSearchHitsCount]);

  const handleContainerClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;

      const copyBtn = target.closest<HTMLButtonElement>(".copy-below");
      if (copyBtn) {
        const pre = copyBtn.previousElementSibling;
        const code = pre?.querySelector("code")?.textContent || "";
        navigator.clipboard?.writeText(code).then(() => {
          copyBtn.textContent = "Copied";
          copyBtn.classList.add("done");
          setTimeout(() => {
            copyBtn.textContent = "Copy Code";
            copyBtn.classList.remove("done");
          }, 1500);
        });
        return;
      }

      const dlBtn = target.closest<HTMLButtonElement>(".img-dl");
      if (dlBtn) {
        const url = dlBtn.dataset.url || "";
        const ext = (url.match(/\.(png|jpe?g|webp|gif|avif)(\?|$)/i) || ["", "png"])[1] || "png";
        dlBtn.textContent = "Downloading...";
        fetch(url)
          .then((r) => {
            if (!r.ok) throw new Error("fetch");
            return r.blob();
          })
          .then((blob) => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `smart-ai-image-${Date.now()}.${ext}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            dlBtn.textContent = "Downloaded";
            dlBtn.classList.add("done");
            setTimeout(() => {
              dlBtn.textContent = "Download Image";
              dlBtn.classList.remove("done");
            }, 1500);
          })
          .catch(() => {
            window.open(url, "_blank", "noopener,noreferrer");
            dlBtn.textContent = "Opened in Tab";
            setTimeout(() => {
              dlBtn.textContent = "Download Image";
            }, 1500);
          });
        return;
      }

      const img = target.closest<HTMLImageElement>(".md img");
      if (img?.src) {
        onOpenLightbox(img.src);
      }
    },
    [onOpenLightbox]
  );

  const pinnedMessages = useMemo(
    () => (chat?.messages || []).filter((m) => m.pinned),
    [chat?.messages]
  );
  const regularMessages = useMemo(
    () => (chat?.messages || []).filter((m) => !m.pinned),
    [chat?.messages]
  );

  const totalWords = useMemo(
    () =>
      (chat?.messages || []).reduce(
        (sum, m) => sum + (m.text ? m.text.trim().split(/\s+/).filter(Boolean).length : 0),
        0
      ),
    [chat?.messages]
  );

  return (
    <section
      ref={scrollRef}
      onScroll={() => setShowJump(!isNearBottom())}
      onClick={handleContainerClick}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer?.files?.length) {
          onDropFiles(Array.from(e.dataTransfer.files));
        }
      }}
      className="relative flex-1 overflow-y-auto px-3.5 pb-4 pt-5 sm:px-6"
    >
      {dragOver && (
        <div className="liquid-glass pointer-events-none fixed inset-0 z-50 grid place-items-center">
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-[var(--accent)] bg-[var(--bg-elevated)] px-8 py-6 shadow-2xl">
            <Paperclip className="h-8 w-8 text-[var(--accent)]" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Drop images or code files to attach
            </p>
          </div>
        </div>
      )}

      <div
        ref={innerRef}
        style={{ maxWidth: "var(--chat-max-width)" }}
        className="mx-auto flex w-full flex-col gap-4"
      >
        {!chat || chat.messages.length === 0 ? (
          <div className="liquid-glass mx-auto my-8 flex w-full max-w-2xl flex-col items-center rounded-[28px] px-6 py-10 text-center">
            <div className="mb-4 h-16 w-16 overflow-hidden rounded-2xl border border-[var(--border-strong)] shadow-md">
              <img
                src={HERO_LOGO_JPG}
                alt="Smart AI Emblem"
                className="h-full w-full object-cover"
              />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Welcome to Smart AI
            </h2>
            <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              27 unified AI models across Moda and Rewind. Start typing below or pick a prompt to begin.
            </p>

            <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSelectSuggestion(s)}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-left text-[13px] font-medium text-[var(--text-primary)] transition-all hover:border-[var(--accent)] hover:bg-[var(--bg-hover)] active:scale-[0.98]"
                >
                  <span className="line-clamp-2">{s}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {pinnedMessages.map((m) => (
              <MessageBubble
                key={`pin-${m.id}`}
                message={m}
                isStreamingThis={isStreaming && m.id === streamingMessageId}
                isAnyStreaming={isStreaming}
                searchQuery={chatSearchQuery}
                onRegenerate={onRegenerate}
                onSwitchToModaAndRetry={onSwitchToModaAndRetry}
                onEditUser={() => onEditUserMsg(m.id)}
                onDelete={() => onDeleteMsg(m.id)}
                onExport={() => onExportMsg(m.id)}
                onTogglePin={() => onTogglePin(m.id)}
                onReact={(val) => onReactMsg(m.id, val)}
                onEditAi={(txt) => onEditAiMsg(m.id, txt)}
                onSpeak={() => onSpeakMsg(m.id)}
                onQuickAction={(prompt, ref) => onAiQuickAction(prompt, m.id, ref)}
                onOpenLightbox={onOpenLightbox}
                onToast={onToast}
              />
            ))}

            {regularMessages.map((m, idx) => {
              const curDay = new Date(m.ts || chat.createdAt).toDateString();
              const prevDay =
                idx > 0
                  ? new Date(regularMessages[idx - 1].ts || chat.createdAt).toDateString()
                  : "";
              const showSep = curDay !== prevDay;

              return (
                <React.Fragment key={m.id}>
                  {showSep && (
                    <div className="my-1 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                      <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
                        {formatDayLabel(m.ts || chat.createdAt)}
                      </span>
                      <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                    </div>
                  )}

                  <MessageBubble
                    message={m}
                    isStreamingThis={isStreaming && m.id === streamingMessageId}
                    isAnyStreaming={isStreaming}
                    searchQuery={chatSearchQuery}
                    onRegenerate={onRegenerate}
                    onSwitchToModaAndRetry={onSwitchToModaAndRetry}
                    onEditUser={() => onEditUserMsg(m.id)}
                    onDelete={() => onDeleteMsg(m.id)}
                    onExport={() => onExportMsg(m.id)}
                    onTogglePin={() => onTogglePin(m.id)}
                    onReact={(val) => onReactMsg(m.id, val)}
                    onEditAi={(txt) => onEditAiMsg(m.id, txt)}
                    onSpeak={() => onSpeakMsg(m.id)}
                    onQuickAction={(prompt, ref) => onAiQuickAction(prompt, m.id, ref)}
                    onOpenLightbox={onOpenLightbox}
                    onToast={onToast}
                  />
                </React.Fragment>
              );
            })}

            <div className="pb-1 pt-3 text-center text-[11px] font-medium text-[var(--text-muted)]">
              {chat.messages.length} messages · {totalWords.toLocaleString()} words
            </div>
          </>
        )}
      </div>

      {showJump && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          aria-label="Scroll to latest message"
          className="liquid-glass fixed bottom-28 right-5 z-30 grid h-10 w-10 place-items-center rounded-full text-[var(--text-primary)] transition-transform hover:scale-105 active:scale-95"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
      )}
    </section>
  );
}
