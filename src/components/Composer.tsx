"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, FileText, Mic, MicOff, Paperclip, Square, X } from "lucide-react";
import type { Attachment } from "@/lib/types";
import { PROVIDER_NAME, modelProvider } from "@/lib/models";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

interface ComposerProps {
  value: string;
  onChange: (v: string) => void;
  pending: Attachment[];
  onAddFiles: (files: File[]) => void;
  onRemoveAttachment: (id: string) => void;
  isStreaming: boolean;
  onSend: () => void;
  onStop: () => void;
  currentModel: string;
  onToast: (msg: string, kind?: "ok" | "err" | "info") => void;
}

function formatFileSize(bytes: number): string {
  return bytes > 1048576
    ? `${(bytes / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function Composer({
  value,
  onChange,
  pending,
  onAddFiles,
  onRemoveAttachment,
  isStreaming,
  onSend,
  onStop,
  currentModel,
  onToast,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const [recording, setRecording] = useState(false);

  // Auto-resize textarea cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [value]);

  // Stop voice dictation on unmount
  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  const toggleMic = () => {
    const win = window as SpeechWindow;
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      onToast("Voice dictation is not supported in this browser — try Chrome", "err");
      return;
    }

    if (recording && recRef.current) {
      recRef.current.stop();
      recRef.current = null;
      setRecording(false);
      return;
    }

    const rec = new SR();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    const base = value;
    let transcriptAcc = "";

    rec.onresult = (e) => {
      const latest = e.results[e.results.length - 1]?.[0]?.transcript || "";
      transcriptAcc += latest;
      onChange((base ? `${base} ` : "") + transcriptAcc);
    };

    rec.onend = () => {
      recRef.current = null;
      setRecording(false);
    };

    rec.onerror = (e) => {
      setRecording(false);
      onToast(`Voice error: ${e.error}`, "err");
    };

    recRef.current = rec;
    rec.start();
    setRecording(true);
    onToast("Listening... click the mic icon again to stop", "info");
  };

  const canSend = Boolean(value.trim()) || pending.length > 0;
  const provName = PROVIDER_NAME[modelProvider(currentModel)];

  return (
    <footer className="relative z-10 shrink-0 px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2 sm:px-6">
      <div
        style={{ maxWidth: "var(--chat-max-width)" }}
        className="mx-auto flex w-full flex-col gap-2"
      >
        {/* Pending Attachments Tray */}
        {pending.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1">
            {pending.map((att) => (
              <div
                key={att.id}
                className="liquid-glass flex max-w-[230px] items-center gap-2 rounded-2xl px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                {att.kind === "image" && att.dataUrl ? (
                  <img
                    src={att.dataUrl}
                    alt={att.name}
                    className="h-8 w-8 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                )}
                <span className="truncate font-medium">{att.name}</span>
                <span className="shrink-0 text-[10.5px] text-[var(--text-muted)]">
                  {formatFileSize(att.size)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label="Remove attachment"
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:bg-[var(--error-bg)] hover:text-[var(--semantic-error)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* iOS Liquid Glass Composer Pill */}
        <div className="liquid-glass flex items-end gap-1.5 rounded-[26px] p-2 sm:gap-2 sm:px-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach files or images (or paste Ctrl+V)"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Paperclip className="h-[18px] w-[18px]" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/*,.txt,.md,.py,.js,.ts,.jsx,.tsx,.json,.csv,.html,.css,.xml,.yml,.yaml,.log,.c,.cpp,.h,.java,.go,.rs,.php,.sh,.sql,.ini,.toml"
            onChange={(e) => {
              if (e.target.files?.length) {
                onAddFiles(Array.from(e.target.files));
              }
              e.target.value = "";
            }}
          />

          <button
            type="button"
            onClick={toggleMic}
            title="Voice dictation"
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors ${
              recording
                ? "mic-recording"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            {recording ? (
              <MicOff className="h-[18px] w-[18px]" />
            ) : (
              <Mic className="h-[18px] w-[18px]" />
            )}
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={(e) => {
              const files = Array.from(e.clipboardData?.files || []).filter(
                (f) => f.type && f.type.startsWith("image/")
              );
              if (files.length > 0) {
                e.preventDefault();
                onAddFiles(files);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!isStreaming) onSend();
              }
            }}
            placeholder="Message Smart AI... (Enter to send, Shift+Enter for new line)"
            className="max-h-[150px] min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-[14.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />

          <button
            type="button"
            disabled={!isStreaming && !canSend}
            onClick={isStreaming ? onStop : onSend}
            aria-label={isStreaming ? "Stop generating" : "Send message"}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-all active:scale-95 ${
              isStreaming
                ? "bg-[var(--semantic-error)] text-white shadow-md"
                : canSend
                ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-md hover:bg-[var(--accent-hover)]"
                : "cursor-default bg-[var(--bg-hover)] text-[var(--text-muted)]"
            }`}
          >
            {isStreaming ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <ArrowUp className="h-[18px] w-[18px] stroke-[2.4]" />
            )}
          </button>
        </div>

        {/* Footer Hint */}
        <div className="text-center text-[10.5px] text-[var(--text-muted)]">
          {provName} · {currentModel} · Enter to send · Press ? for shortcuts
        </div>
      </div>
    </footer>
  );
}
