"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  HelpCircle,
  Languages,
  List,
  ListOrdered,
  MoreHorizontal,
  Pencil,
  Pin,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
} from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { isThinkModel } from "@/lib/models";
import { friendlyErr } from "@/lib/api";
import { renderMarkdown } from "@/lib/markdown";
import ThinkingBox from "./ThinkingBox";

interface MessageBubbleProps {
  message: ChatMessage;
  isStreamingThis: boolean;
  isAnyStreaming: boolean;
  searchQuery: string;
  onRegenerate: () => void;
  onSwitchToModaAndRetry: () => void;
  onEditUser: () => void;
  onDelete: () => void;
  onExport: () => void;
  onTogglePin: () => void;
  onReact: (val: 1 | -1) => void;
  onEditAi: (newText: string) => void;
  onSpeak: () => void;
  onQuickAction: (prompt: string, includeRef?: boolean) => void;
  onOpenLightbox: (src: string) => void;
  onToast: (msg: string, kind?: "ok" | "err" | "info") => void;
}

export default function MessageBubble({
  message,
  isStreamingThis,
  isAnyStreaming,
  searchQuery,
  onRegenerate,
  onSwitchToModaAndRetry,
  onEditUser,
  onDelete,
  onExport,
  onTogglePin,
  onReact,
  onEditAi,
  onSpeak,
  onQuickAction,
  onOpenLightbox,
  onToast,
}: MessageBubbleProps) {
  const [expanded, setExpanded] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [askText, setAskText] = useState("");
  const [editingAi, setEditingAi] = useState(false);
  const [aiDraft, setAiDraft] = useState(message.text);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (moreOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [moreOpen]);

  const isUser = message.role === "user";
  const showThinkBox =
    !isUser &&
    !message.err &&
    (Boolean(message.thinking?.trim()) ||
      (isStreamingThis && isThinkModel(message.model || "")));

  const isLong =
    !isUser && !message.err && !isStreamingThis && message.text.length > 1200 && !expanded;

  const displayText = isLong ? `${message.text.slice(0, 600)}...` : message.text;

  const renderedHtml = useMemo(
    () => (displayText ? renderMarkdown(displayText, searchQuery) : ""),
    [displayText, searchQuery]
  );

  const formattedTime = useMemo(
    () =>
      new Date(message.ts || Date.now()).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    [message.ts]
  );

  const errInfo = useMemo(
    () => (message.err ? friendlyErr(message.text) : null),
    [message.err, message.text]
  );

  const showModaFallback =
    Boolean(message.err) &&
    /new accounts and their credits are exhausted|not available on Rewind free tier/i.test(
      message.text
    );

  const copyMessageText = () => {
    navigator.clipboard?.writeText(message.text).then(() => {
      setCopiedMsg(true);
      onToast("Copied to clipboard", "ok");
      setTimeout(() => setCopiedMsg(false), 1400);
    });
  };

  const copyAllCodeBlocks = () => {
    const matches = message.text.match(/```[\w]*\n?[\s\S]*?```/g) || [];
    const payload = matches.length > 0 ? matches.join("\n\n") : message.text;
    navigator.clipboard?.writeText(payload).then(() => {
      onToast(`Copied code (${payload.length} chars)`, "ok");
    });
  };

  const downloadAttachment = (name: string, text?: string) => {
    const blob = new Blob([text ?? ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div
      className={`group animate-msg-in flex flex-col gap-1.5 ${
        isUser ? "items-end" : "items-start"
      }`}
    >
      {/* Sender & Timestamp Header */}
      <div className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-[var(--text-muted)]">
        {message.pinned && <Pin className="h-3 w-3 text-[var(--accent)]" />}
        <span>{isUser ? "You" : `Smart AI · ${message.model || "Assistant"}`}</span>
        <span>·</span>
        <span>{formattedTime}</span>
        {message.edited && <span>· Edited</span>}
      </div>

      {/* Thinking Panel */}
      {showThinkBox && (
        <div className="w-full max-w-[92%] sm:max-w-[84%]">
          <ThinkingBox
            thinking={message.thinking}
            thinkMs={message.thinkMs}
            isLive={isStreamingThis && !message.text}
          />
        </div>
      )}

      {/* Message Bubble */}
      <div
        className={`relative transition-colors ${
          isUser
            ? "chat-bubble-user max-w-[82%] px-4 py-2.5 sm:max-w-[74%]"
            : message.err
            ? "max-w-[96%] rounded-[20px] border border-[var(--semantic-error)]/40 bg-[var(--error-bg)] px-4 py-3 text-[var(--text-primary)] sm:max-w-[88%]"
            : `chat-bubble-ai max-w-[96%] px-4 py-3 sm:max-w-[88%] ${
                message.pinned ? "ring-1 ring-[var(--accent)]/60" : ""
              }`
        }`}
      >
        {message.err && errInfo ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--semantic-error)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errInfo.msg}</span>
            </div>
            {errInfo.detail !== errInfo.msg && (
              <div className="rounded-lg bg-black/15 px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
                {errInfo.detail}
              </div>
            )}
            <div className="mt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--semantic-error)]/45 px-3.5 py-1.5 text-xs font-semibold text-[var(--semantic-error)] transition-colors hover:bg-[var(--semantic-error)]/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
              {showModaFallback && (
                <button
                  type="button"
                  onClick={onSwitchToModaAndRetry}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/45 bg-[var(--bg-active)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:opacity-90"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Switch to Moda (GPT-5 Nano) & Retry</span>
                </button>
              )}
            </div>
          </div>
        ) : editingAi ? (
          <div className="flex w-full min-w-[260px] flex-col gap-2 sm:min-w-[440px]">
            <textarea
              value={aiDraft}
              onChange={(e) => setAiDraft(e.target.value)}
              rows={7}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-app)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingAi(false);
                  setAiDraft(message.text);
                }}
                className="rounded-full border border-[var(--border-hairline)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onEditAi(aiDraft);
                  setEditingAi(false);
                }}
                className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--on-accent)]"
              >
                Save
              </button>
            </div>
          </div>
        ) : isStreamingThis && !message.text ? (
          <div className="flex items-center gap-1.5 py-1">
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" />
          </div>
        ) : (
          <>
            {renderedHtml ? (
              <div className="relative">
                <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
                {isStreamingThis && <span className="stream-caret" />}
              </div>
            ) : (
              <div className="text-sm opacity-75">(No content)</div>
            )}

            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="mt-2.5 rounded-full bg-[var(--bg-active)] px-3 py-1 text-xs font-semibold text-[var(--accent)] transition-colors hover:opacity-85"
              >
                Show full response ({message.text.length.toLocaleString()} chars)
              </button>
            )}
          </>
        )}

        {/* Attachments Grid */}
        {message.attach && message.attach.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {message.attach.map((att) =>
              att.kind === "image" && att.dataUrl ? (
                <img
                  key={att.id}
                  src={att.dataUrl}
                  alt={att.name}
                  onClick={() => onOpenLightbox(att.dataUrl!)}
                  className="h-32 w-32 cursor-zoom-in rounded-xl border border-white/15 object-cover transition-transform hover:scale-[1.02]"
                />
              ) : (
                <div
                  key={att.id}
                  className="flex max-w-[230px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => downloadAttachment(att.name, att.text)}
                    title="Download file"
                    className="ml-auto rounded-full bg-[var(--bg-active)] p-1 text-[var(--accent)] hover:opacity-85"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            )}
          </div>
        )}

        {/* Reactions Row */}
        {!isUser && !message.err && !isStreamingThis && !message.aiHidden && (
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onReact(1)}
              title="Good response"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
                message.thumbs === 1
                  ? "border-[var(--accent)] bg-[var(--bg-active)] text-[var(--accent)]"
                  : "border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ThumbsUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onReact(-1)}
              title="Bad response"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
                message.thumbs === -1
                  ? "border-[var(--semantic-error)] bg-[var(--error-bg)] text-[var(--semantic-error)]"
                  : "border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ThumbsDown className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Inline Follow-up Question Bar */}
        {askOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!askText.trim()) return;
              onQuickAction(
                `Answer this question regarding your previous response:\n\n${askText.trim()}`,
                true
              );
              setAskText("");
              setAskOpen(false);
            }}
            className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-app)] p-1.5"
          >
            <input
              autoFocus
              type="text"
              value={askText}
              onChange={(e) => setAskText(e.target.value)}
              placeholder="Ask about this reply..."
              className="min-w-0 flex-1 bg-transparent px-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setAskOpen(false)}
              className="rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[var(--on-accent)]"
            >
              Ask
            </button>
          </form>
        )}
      </div>

      {/* Message Action Toolbar */}
      {!isAnyStreaming && (
        <div className="relative flex items-center gap-1 px-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
          {!isUser && !message.err ? (
            <>
              <button
                type="button"
                onClick={copyMessageText}
                title="Copy"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                {copiedMsg ? (
                  <Check className="h-3.5 w-3.5 text-[var(--semantic-success)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedMsg ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                onClick={onSpeak}
                title="Read aloud"
                className="grid h-7 w-7 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRegenerate}
                title="Regenerate"
                className="grid h-7 w-7 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  title="More actions"
                  className="grid h-7 w-7 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>

                {moreOpen && (
                  <div className="liquid-glass-modal absolute bottom-8 left-0 z-50 flex max-h-80 w-56 flex-col gap-0.5 overflow-y-auto rounded-2xl p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onTogglePin();
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Pin className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>{message.pinned ? "Unpin Message" : "Pin to Top"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onQuickAction(
                          "Improve your last response: make it clearer, stronger, and more comprehensive while keeping the same format."
                        );
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Improve Response</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onQuickAction(
                          "Continue your last response right from where it left off without repeating the introduction."
                        );
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Play className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Continue Writing</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onQuickAction(
                          "Simplify your last response so a high school student can easily understand it, with one relatable example."
                        );
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Target className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Simplify Explanation</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onQuickAction(
                          "Summarize your last response in exactly 3 concise one-line points."
                        );
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <List className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Summarize in 3 Lines</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onQuickAction(
                          "Convert your last response into crisp, scannable bullet points."
                        );
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <ListOrdered className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Convert to Bullets</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onQuickAction(
                          "Translate your last response into natural Bengali while keeping all formatting and code blocks intact."
                        );
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Languages className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Translate to Bengali</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        setAskOpen(true);
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Ask About Reply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        copyAllCodeBlocks();
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Code2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Copy All Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onExport();
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Export Markdown</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        setAiDraft(message.text);
                        setEditingAi(true);
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Edit Reply</span>
                    </button>
                    <div className="my-1 h-px bg-[var(--border-hairline)]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onDelete();
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--semantic-error)] hover:bg-[var(--error-bg)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Message</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : isUser ? (
            <>
              <button
                type="button"
                onClick={onEditUser}
                title="Edit & resend"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Pencil className="h-3 w-3" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={onExport}
                title="Export message"
                className="grid h-7 w-7 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onDelete}
                title="Delete message"
                className="grid h-7 w-7 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--error-bg)] hover:text-[var(--semantic-error)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onDelete}
              title="Delete error message"
              className="grid h-7 w-7 place-items-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--error-bg)] hover:text-[var(--semantic-error)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
