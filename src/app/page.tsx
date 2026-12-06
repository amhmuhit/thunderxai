"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type {
  AppSettings,
  Attachment,
  ChatLabelIcon,
  ChatMessage,
  ChatSession,
  ProviderStatus,
  ToastItem,
} from "@/lib/types";
import {
  ALL_MODELS,
  DEFAULT_SYS,
  MODA_MODELS,
  PROVIDER_NAME,
  modelProvider,
} from "@/lib/models";
import {
  DEFAULT_SETTINGS,
  bumpUsage,
  loadBadModels,
  loadChats,
  loadFavs,
  loadLatency,
  loadSettings,
  loadUsage,
  markBadModel,
  saveChats,
  saveFavs,
  saveLatency,
  saveSettings,
  uid,
} from "@/lib/storage";
import {
  clearAllAuthTokens,
  ensureModaToken,
  ensureRewindAuth,
  probeProviders,
  sendRewindChat,
  streamModaChat,
} from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import ChatArea from "@/components/ChatArea";
import Composer from "@/components/Composer";
import SettingsModal from "@/components/SettingsModal";
import ShortcutsModal from "@/components/ShortcutsModal";

const ATT_BUDGET = 3.5 * 1024 * 1024;
const isTextFile = (name: string) =>
  /\.(txt|md|py|js|ts|jsx|tsx|mjs|json|csv|html?|css|xml|ya?ml|log|c|cpp|cc|h|hpp|java|kt|go|rs|rb|php|swift|sh|bash|zsh|sql|ini|toml|vue|lua|pl|cfg|conf|env|prism|gdscript)$/i.test(
    name
  );

async function shrinkImage(file: File): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("decode"));
      image.src = src;
    });
    const MAX = 1280;
    let w = img.width;
    let h = img.height;
    if (Math.max(w, h) > MAX) {
      const k = MAX / Math.max(w, h);
      w = Math.round(w * k);
      h = Math.round(h * k);
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(src);
  }
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [currentModel, setCurrentModel] = useState<string>(DEFAULT_SETTINGS.model);

  const [favs, setFavs] = useState<string[]>([]);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [latency, setLatency] = useState<Record<string, number>>({});
  const [badModels, setBadModels] = useState<string[]>([]);

  const [sidebarQuery, setSidebarQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState("");
  const [activeSearchHit, setActiveSearchHit] = useState(0);
  const [searchHitsCount, setSearchHitsCount] = useState(0);

  const [input, setInput] = useState("");
  const [pending, setPending] = useState<Attachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<ProviderStatus>({
    moda: { ok: false, ms: 0 },
    rewind: { ok: false, ms: 0 },
    loading: true,
  });

  const abortRef = useRef<AbortController | null>(null);
  const chatsRef = useRef<ChatSession[]>(chats);
  chatsRef.current = chats;

  const toast = useCallback((message: string, kind: "ok" | "err" | "info" = "info") => {
    const id = uid();
    setToasts((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const applyDocumentPrefs = useCallback((s: AppSettings) => {
    const el = document.documentElement;
    el.setAttribute("data-theme", s.theme);
    if (s.theme === "amoled") el.classList.add("dark");
    else el.classList.remove("dark");
    el.setAttribute("data-bubble", s.bubble);
    el.setAttribute("data-glass", String(s.glass));
    el.setAttribute("data-font", String(s.font));
    el.setAttribute("data-motion", s.motion);
    el.setAttribute("data-width", s.width);
    el.setAttribute("data-compact", s.compactSide ? "1" : "");
  }, []);

  const refreshStatus = useCallback(async () => {
    setStatus((prev) => ({ ...prev, loading: true }));
    const res = await probeProviders();
    setStatus({ ...res, loading: false });
  }, []);

  // Boot from localStorage on client mount
  useEffect(() => {
    const loadedChats = loadChats();
    const loadedSett = loadSettings();
    const validModel = ALL_MODELS.some((m) => m.id === loadedSett.model)
      ? loadedSett.model
      : MODA_MODELS[0].id;
    const normalizedSett = { ...loadedSett, model: validModel };

    setChats(loadedChats);
    setSettings(normalizedSett);
    setCurrentModel(validModel);
    if (loadedChats.length > 0) {
      setActiveId(loadedChats[0].id);
    }
    setFavs(loadFavs());
    setUsage(loadUsage());
    setLatency(loadLatency());
    setBadModels(loadBadModels());
    applyDocumentPrefs(normalizedSett);
    setMounted(true);

    ensureModaToken(false).catch(() => {});
    refreshStatus();
  }, [applyDocumentPrefs, refreshStatus]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeId) ?? null,
    [chats, activeId]
  );

  // Sync browser tab title
  useEffect(() => {
    if (!mounted) return;
    document.title = activeChat ? `${activeChat.title} — Smart AI` : "Smart AI — Intelligent Chat";
  }, [activeChat, mounted]);

  const persistChats = useCallback(
    (next: ChatSession[], touchId?: string | null) => {
      const updated = touchId
        ? next.map((c) => (c.id === touchId ? { ...c, updatedAt: Date.now() } : c))
        : next;
      setChats(updated);
      const errMsg = saveChats(updated);
      if (errMsg) toast(errMsg, "err");
      return updated;
    },
    [toast]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next);
        applyDocumentPrefs(next);
        return next;
      });
    },
    [applyDocumentPrefs]
  );

  const handleNewChat = useCallback(() => {
    if (isStreaming) return;
    const created: ChatSession = {
      id: uid(),
      title: "New Chat",
      model: currentModel,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    };
    const next = [created, ...chatsRef.current];
    persistChats(next);
    setActiveId(created.id);
    setSidebarOpen(false);
    setChatSearchOpen(false);
    setChatSearchQuery("");
  }, [currentModel, isStreaming, persistChats]);

  const handleSelectChat = useCallback((id: string) => {
    setActiveId(id);
    setSidebarOpen(false);
    setChatSearchOpen(false);
    setChatSearchQuery("");
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      const next = chatsRef.current.filter((c) => c.id !== id);
      persistChats(next);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
      }
      toast("Chat deleted", "ok");
    },
    [activeId, persistChats, toast]
  );

  const handleRenameChat = useCallback(
    (id: string, title: string) => {
      const clean = title.trim().slice(0, 48);
      if (!clean) return;
      const next = chatsRef.current.map((c) => (c.id === id ? { ...c, title: clean } : c));
      persistChats(next, id);
    },
    [persistChats]
  );

  const handleSetChatGroup = useCallback(
    (id: string, group: string | null) => {
      const clean = group?.trim() || null;
      const next = chatsRef.current.map((c) => (c.id === id ? { ...c, group: clean } : c));
      persistChats(next, id);
      toast(clean ? `Moved to "${clean}"` : "Removed from group", "ok");
    },
    [persistChats, toast]
  );

  const handleSetChatLabel = useCallback(
    (id: string, labelIcon: ChatLabelIcon) => {
      const next = chatsRef.current.map((c) => (c.id === id ? { ...c, labelIcon } : c));
      persistChats(next, id);
    },
    [persistChats]
  );

  const handleDuplicateChat = useCallback(
    (id: string) => {
      const src = chatsRef.current.find((c) => c.id === id);
      if (!src) return;
      const copy: ChatSession = {
        ...JSON.parse(JSON.stringify(src)),
        id: uid(),
        title: `${src.title} (Copy)`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      persistChats([copy, ...chatsRef.current]);
      setActiveId(copy.id);
      toast("Chat duplicated", "ok");
    },
    [persistChats, toast]
  );

  const handleExportChat = useCallback((id: string) => {
    const c = chatsRef.current.find((x) => x.id === id);
    if (!c) return;
    const body = c.messages
      .map(
        (x) =>
          (x.role === "user" ? "**You:**\n\n" : `**Smart AI (${x.model || "?"}):**\n\n`) +
          x.text +
          "\n\n"
      )
      .join("---\n\n");
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smart-ai-${(c.title || "chat").slice(0, 24).replace(/\s+/g, "-")}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, []);

  const handleSelectModel = useCallback(
    (id: string) => {
      setCurrentModel(id);
      updateSettings({ model: id });
      setModelMenuOpen(false);
      if (activeId) {
        const next = chatsRef.current.map((c) => (c.id === activeId ? { ...c, model: id } : c));
        persistChats(next);
      }
      const m = ALL_MODELS.find((x) => x.id === id);
      toast(`Model: ${m?.name || id} (${PROVIDER_NAME[modelProvider(id)]})`, "ok");
    },
    [activeId, persistChats, toast, updateSettings]
  );

  const handleToggleFav = useCallback(
    (id: string) => {
      setFavs((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        saveFavs(next);
        const m = ALL_MODELS.find((x) => x.id === id);
        toast(
          next.includes(id)
            ? `Added ${m?.name || id} to Favorites`
            : `Removed ${m?.name || id} from Favorites`,
          "ok"
        );
        return next;
      });
    },
    [toast]
  );

  const handleAddFiles = useCallback(
    async (files: File[]) => {
      let added = 0;
      const newItems: Attachment[] = [];

      for (const f of files) {
        if (!f) continue;
        if (f.size > 5 * 1024 * 1024) {
          toast(`"${f.name}" exceeds 5MB limit`, "err");
          continue;
        }
        if (f.type && f.type.startsWith("image/")) {
          try {
            const dataUrl = await shrinkImage(f);
            newItems.push({ id: uid(), name: f.name, size: dataUrl.length, kind: "image", dataUrl });
            added++;
          } catch {
            newItems.push({ id: uid(), name: f.name, size: f.size, kind: "image" });
            added++;
          }
        } else if (isTextFile(f.name)) {
          const text = await f.text();
          if (text.length > 1500000) {
            toast(`"${f.name}" is larger than 1.5MB`, "err");
            continue;
          }
          newItems.push({ id: uid(), name: f.name, size: f.size, kind: "file", text });
          added++;
        } else {
          toast(`"${f.name}" unsupported — only images and text/code files are allowed`, "err");
        }
      }

      if (added > 0) {
        setPending((prev) => {
          const merged = [...prev, ...newItems];
          const total = merged.reduce((s, a) => s + a.size, 0);
          if (total > ATT_BUDGET) {
            toast("Attachment limit reached — keeping newest 4 files", "info");
            return merged.slice(-4);
          }
          return merged;
        });
        toast(`${added} file(s) attached`, "ok");
      }
    },
    [toast]
  );

  const handleRemoveAttachment = useCallback((id: string) => {
    setPending((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const stopStream = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      toast("Generation stopped", "ok");
    }
  }, [toast]);

  const sendMessage = useCallback(
    async (overrideText?: string, overrideAttachments?: Attachment[], targetChatId?: string) => {
      const text = (overrideText ?? input).trim();
      const atts = overrideAttachments ?? pending;
      if ((!text && atts.length === 0) || isStreaming) return;

      if (!overrideText) setInput("");
      if (!overrideAttachments) setPending([]);

      let chatId = targetChatId ?? activeId;
      let workingChats = [...chatsRef.current];
      let target = workingChats.find((c) => c.id === chatId);

      if (!target) {
        target = {
          id: uid(),
          title: "New Chat",
          model: currentModel,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
        };
        workingChats = [target, ...workingChats];
        chatId = target.id;
        setActiveId(chatId);
      }

      const userMsg: ChatMessage = {
        id: uid(),
        role: "user",
        text,
        ts: Date.now(),
        attach: atts.length > 0 ? atts : undefined,
      };

      const aiMsgId = uid();
      const t0 = performance.now();
      const aiPlaceholder: ChatMessage = {
        id: aiMsgId,
        role: "ai",
        model: currentModel,
        text: "",
        ts: Date.now(),
        t0,
      };

      const autoTitle =
        target.title === "New Chat"
          ? (text || atts[0]?.name || "Attachment").slice(0, 36)
          : target.title;

      workingChats = workingChats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              title: autoTitle,
              model: currentModel,
              updatedAt: Date.now(),
              messages: [...c.messages, userMsg, aiPlaceholder],
            }
          : c
      );

      persistChats(workingChats, chatId);

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      setStreamingMsgId(aiMsgId);

      const patchAiMessage = (patch: Partial<ChatMessage>, shouldSave = false) => {
        setChats((prev) => {
          const next = prev.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  updatedAt: Date.now(),
                  messages: c.messages.map((m) => (m.id === aiMsgId ? { ...m, ...patch } : m)),
                }
              : c
          );
          if (shouldSave) saveChats(next);
          return next;
        });
      };

      const finalize = (finalText: string, err: boolean, thinking?: string) => {
        abortRef.current = null;
        setIsStreaming(false);
        setStreamingMsgId(null);
        const elapsed = Math.round(performance.now() - t0);

        patchAiMessage(
          {
            text: finalText,
            err,
            thinking: thinking?.trim() || undefined,
            thinkMs: elapsed,
          },
          true
        );

        const nextUsage = bumpUsage(currentModel);
        setUsage(nextUsage);
        const nextLat = saveLatency(currentModel, elapsed);
        setLatency(nextLat);

        const isFlaky =
          err && /404|HTTP 400|constraint|unavailable|non-existent|not available/i.test(finalText);
        setBadModels(markBadModel(currentModel, isFlaky));
      };

      const provider = modelProvider(currentModel);

      if (provider === "gama") {
        try {
          await ensureRewindAuth(false);
          const currentChat = workingChats.find((c) => c.id === chatId);
          const turns = (currentChat?.messages || [])
            .filter(
              (m) =>
                m.id !== aiMsgId &&
                ((m.role === "user" && (m.text || m.attach?.length)) ||
                  (m.role === "ai" && m.text && !m.err))
            )
            .slice(-(settings.hist || 10))
            .map((m) => {
              if (m.role === "ai") return { role: "assistant" as const, content: m.text };
              if (!m.attach?.length) return { role: "user" as const, content: m.text || "" };
              let txt = m.text;
              for (const a of m.attach) {
                if (a.kind === "file" && a.text !== undefined) {
                  txt += `\n\n[Attached File: ${a.name}]\n${a.text}`;
                }
              }
              const parts: Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }> = [];
              if (txt.trim()) parts.push({ type: "text", text: txt });
              for (const a of m.attach) {
                if (a.kind === "image" && a.dataUrl) {
                  parts.push({ type: "image_url", image_url: { url: a.dataUrl } });
                }
              }
              return {
                role: "user" as const,
                content: parts.length === 1 && parts[0].type === "text" ? parts[0].text : parts,
              };
            });

          const messagesPayload = settings.sys
            ? [{ role: "system" as const, content: settings.sys }, ...turns]
            : turns;

          const res = await sendRewindChat(
            currentModel,
            messagesPayload,
            controller.signal,
            (msg, kind) => toast(msg, kind)
          );
          finalize(res.text, false, res.thinking);
        } catch (err) {
          const e = err as Error;
          if (e.name === "AbortError") {
            finalize("(Stopped before completion)", false);
          } else if (e.name === "TimeoutError") {
            finalize("Rewind: Request timed out (120s) — please try again", true);
          } else {
            finalize(`Rewind: ${e.message}`, true);
          }
        }
        return;
      }

      // Provider 1: Moda (chatlyapp.ai SSE stream)
      let chatText = text;
      for (const a of atts) {
        if (a.kind === "file" && a.text !== undefined) {
          chatText += `\n\n[Attached File: ${a.name}]\n${a.text}`;
        } else if (a.kind === "image") {
          chatText += `\n(Image attached: ${a.name} — Moda does not support vision; switch to a Rewind model for image input)`;
        }
      }

      let accText = "";
      let accThinking = "";

      try {
        await streamModaChat({
          model: currentModel,
          systemContent: settings.sys,
          text: chatText,
          signal: controller.signal,
          onToast: (m, k) => toast(m, k),
          onChunk: (chunk) => {
            accText += chunk;
            patchAiMessage({ text: accText }, false);
          },
          onThinking: (rt) => {
            accThinking += rt;
            patchAiMessage({ thinking: accThinking }, false);
          },
        });
        finalize(accText || "(No content returned)", false, accThinking);
      } catch (err) {
        const e = err as Error;
        if (e.name === "AbortError") {
          finalize(accText || "(Stopped before completion)", false, accThinking);
        } else {
          finalize(e.message, true, accThinking);
        }
      }
    },
    [
      activeId,
      currentModel,
      input,
      isStreaming,
      pending,
      persistChats,
      settings.hist,
      settings.sys,
      toast,
    ]
  );

  const handleRegenerate = useCallback(() => {
    if (!activeChat || isStreaming) return;
    let lastUserIdx = -1;
    for (let i = activeChat.messages.length - 1; i >= 0; i--) {
      if (activeChat.messages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;
    const lastUser = activeChat.messages[lastUserIdx];
    const trimmed = activeChat.messages.slice(0, lastUserIdx);
    const next = chatsRef.current.map((c) =>
      c.id === activeChat.id ? { ...c, messages: trimmed } : c
    );
    persistChats(next);
    sendMessage(lastUser.text, lastUser.attach || [], activeChat.id);
  }, [activeChat, isStreaming, persistChats, sendMessage]);

  const handleSwitchToModaAndRetry = useCallback(() => {
    if (!activeChat || isStreaming) return;
    const fallbackModel = "gpt-5-nano";
    setCurrentModel(fallbackModel);
    updateSettings({ model: fallbackModel });
    toast("Switched to GPT-5 Nano (Moda)", "ok");

    let lastUserIdx = -1;
    for (let i = activeChat.messages.length - 1; i >= 0; i--) {
      if (activeChat.messages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;
    const lastUser = activeChat.messages[lastUserIdx];
    const trimmed = activeChat.messages.slice(0, lastUserIdx);
    const next = chatsRef.current.map((c) =>
      c.id === activeChat.id ? { ...c, model: fallbackModel, messages: trimmed } : c
    );
    persistChats(next);

    // Defer send slightly so currentModel state updates cleanly
    setTimeout(() => {
      sendMessage(lastUser.text, lastUser.attach || [], activeChat.id);
    }, 30);
  }, [activeChat, isStreaming, persistChats, sendMessage, toast, updateSettings]);

  const handleSummarizeChat = useCallback(
    (id: string) => {
      const c = chatsRef.current.find((x) => x.id === id);
      if (!c) return;
      const transcript = c.messages
        .filter((m) => m.text && !m.err)
        .slice(-30)
        .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text.slice(0, 400)}`)
        .join("\n");
      if (!transcript) {
        toast("No messages to summarize", "err");
        return;
      }
      setActiveId(id);
      setSidebarOpen(false);
      sendMessage(
        `Summarize this conversation in 5 concise bullet points and provide a brief final takeaway:\n\n${transcript.slice(0, 6000)}`,
        [],
        id
      );
    },
    [sendMessage, toast]
  );

  const handleEditUserMsg = useCallback(
    (msgId: string) => {
      if (!activeChat || isStreaming) return;
      const idx = activeChat.messages.findIndex((m) => m.id === msgId);
      if (idx === -1) return;
      const targetMsg = activeChat.messages[idx];
      const next = chatsRef.current.map((c) =>
        c.id === activeChat.id ? { ...c, messages: c.messages.slice(0, idx) } : c
      );
      persistChats(next);
      setInput(targetMsg.text);
      if (targetMsg.attach?.length) setPending(targetMsg.attach);
      toast("Edit your message and send again", "info");
    },
    [activeChat, isStreaming, persistChats, toast]
  );

  const handleDeleteMsg = useCallback(
    (msgId: string) => {
      if (!activeChat) return;
      const next = chatsRef.current.map((c) =>
        c.id === activeChat.id
          ? { ...c, messages: c.messages.filter((m) => m.id !== msgId) }
          : c
      );
      persistChats(next, activeChat.id);
      toast("Message deleted", "ok");
    },
    [activeChat, persistChats, toast]
  );

  const handleExportMsg = useCallback(
    (msgId: string) => {
      if (!activeChat) return;
      const m = activeChat.messages.find((x) => x.id === msgId);
      if (!m) return;
      const header = `**${activeChat.title}**\n\n`;
      const who = m.role === "user" ? "You:\n\n" : `Smart AI (${m.model || "?"}):\n\n`;
      const blob = new Blob([header + who + (m.text || "")], {
        type: "text/markdown;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `smart-ai-msg-${m.ts || Date.now()}.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast("Message exported", "ok");
    },
    [activeChat, toast]
  );

  const handleTogglePin = useCallback(
    (msgId: string) => {
      if (!activeChat) return;
      let pinnedNow = false;
      const next = chatsRef.current.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id !== msgId) return m;
                pinnedNow = !m.pinned;
                return { ...m, pinned: pinnedNow };
              }),
            }
          : c
      );
      persistChats(next, activeChat.id);
      toast(pinnedNow ? "Message pinned to top" : "Message unpinned", "ok");
    },
    [activeChat, persistChats, toast]
  );

  const handleReactMsg = useCallback(
    (msgId: string, val: 1 | -1) => {
      if (!activeChat) return;
      let nextVal: 1 | -1 | null = val;
      const next = chatsRef.current.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id !== msgId) return m;
                nextVal = m.thumbs === val ? null : val;
                return { ...m, thumbs: nextVal };
              }),
            }
          : c
      );
      persistChats(next, activeChat.id);
      toast(nextVal ? "Feedback recorded" : "Feedback removed", "ok");
    },
    [activeChat, persistChats, toast]
  );

  const handleEditAiMsg = useCallback(
    (msgId: string, newText: string) => {
      if (!activeChat) return;
      const next = chatsRef.current.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, text: newText, edited: true } : m
              ),
            }
          : c
      );
      persistChats(next, activeChat.id);
      toast("Reply updated", "ok");
    },
    [activeChat, persistChats, toast]
  );

  const handleSpeakMsg = useCallback(
    (msgId: string) => {
      if (!activeChat) return;
      const st = window.speechSynthesis;
      if (!st) {
        toast("Speech synthesis is not supported in this browser", "err");
        return;
      }
      if (st.speaking) {
        st.cancel();
        toast("Stopped reading aloud", "ok");
        return;
      }
      const m = activeChat.messages.find((x) => x.id === msgId);
      if (!m) return;
      const clean = (m.text || "")
        .replace(/```[\s\S]*?```/g, " code block ")
        .replace(/[*_#`]/g, "")
        .slice(0, 2500);
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = "en-US";
      utter.rate = 1;
      utter.onend = () => toast("Finished reading", "ok");
      st.speak(utter);
      toast("Reading aloud — click again to stop", "info");
    },
    [activeChat, toast]
  );

  const handleAiQuickAction = useCallback(
    (instruction: string, msgId: string, includeRef = false) => {
      if (!activeChat || isStreaming) return;
      const m = activeChat.messages.find((x) => x.id === msgId);
      const needInlineRef = modelProvider(currentModel) === "chatly" || includeRef;
      const prompt =
        needInlineRef && m?.text
          ? `Previous response:\n${m.text.slice(0, 1500)}\n\n${instruction}`
          : instruction;
      sendMessage(prompt, [], activeChat.id);
    },
    [activeChat, currentModel, isStreaming, sendMessage]
  );

  const handleReauth = useCallback(async () => {
    clearAllAuthTokens();
    setSettingsOpen(false);
    toast("Refreshing accounts for Moda and Rewind...", "info");
    await Promise.allSettled([ensureModaToken(true), ensureRewindAuth(true)]);
    toast("Accounts refreshed", "ok");
    await refreshStatus();
  }, [refreshStatus, toast]);

  const handlePing = useCallback(async () => {
    toast("Testing provider connections...", "info");
    const res = await probeProviders();
    setStatus({ ...res, loading: false });
    const fmt = (p: { ok: boolean; ms: number }, label: string) =>
      p.ok ? `${label}: ${p.ms}ms OK` : `${label}: Blocked / Offline`;
    toast(`${fmt(res.moda, "Moda")} | ${fmt(res.rewind, "Rewind")}`, res.moda.ok || res.rewind.ok ? "ok" : "err");
  }, [toast]);

  const handleExportAll = useCallback(() => {
    const payload = { v: 2, chats: chatsRef.current, settings };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smart-ai-backup-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast(`Exported ${chatsRef.current.length} chat(s)`, "ok");
  }, [settings, toast]);

  const handleImportAll = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""));
          if (!Array.isArray(parsed.chats)) throw new Error("Invalid backup file");
          const existingIds = new Set(chatsRef.current.map((c) => c.id));
          const merged = [
            ...parsed.chats.filter((c: ChatSession) => !existingIds.has(c.id)),
            ...chatsRef.current,
          ];
          persistChats(merged);
          if (merged.length > 0 && !activeId) setActiveId(merged[0].id);
          toast(`Imported ${parsed.chats.length} chat(s)`, "ok");
        } catch {
          toast("Invalid backup JSON file", "err");
        }
      };
      reader.readAsText(file);
    },
    [activeId, persistChats, toast]
  );

  const handleWipeAll = useCallback(() => {
    persistChats([]);
    setActiveId(null);
    setSettingsOpen(false);
    toast("All chats permanently deleted", "ok");
  }, [persistChats, toast]);

  const handleToggleTheme = useCallback(() => {
    const nextTheme = settings.theme === "amoled" ? "light" : "amoled";
    updateSettings({ theme: nextTheme });
    toast(nextTheme === "amoled" ? "Theme: Deep Black AMOLED" : "Theme: Apple Clean White", "ok");
  }, [settings.theme, toast, updateSettings]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        handleNewChat();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "m") {
        e.preventDefault();
        setModelMenuOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === "?" && !inField) {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === "Escape") {
        setSidebarOpen(false);
        setModelMenuOpen(false);
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setLightboxUrl(null);
        if (chatSearchOpen) {
          setChatSearchOpen(false);
          setChatSearchQuery("");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chatSearchOpen, handleNewChat]);

  const handleChatSearchNext = useCallback(
    (dir: 1 | -1) => {
      if (searchHitsCount === 0) return;
      setActiveSearchHit((prev) => (prev + dir + searchHitsCount) % searchHitsCount);
    },
    [searchHitsCount]
  );

  if (!mounted) {
    return <div className="h-[100dvh] w-full bg-[var(--bg-app)]" />;
  }

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-md lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        chats={chats}
        activeId={activeId}
        searchQuery={sidebarQuery}
        onSearchChange={setSidebarQuery}
        groupFilter={settings.groupFilter}
        onGroupFilterChange={(g) => updateSettings({ groupFilter: g })}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        onSetChatGroup={handleSetChatGroup}
        onSetChatLabel={handleSetChatLabel}
        onDuplicateChat={handleDuplicateChat}
        onSummarizeChat={handleSummarizeChat}
        onExportChat={handleExportChat}
        status={status}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        compactSide={settings.compactSide}
      />

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          title={activeChat?.title || "New Chat"}
          currentModel={currentModel}
          onSelectModel={handleSelectModel}
          favs={favs}
          onToggleFav={handleToggleFav}
          usage={usage}
          latency={latency}
          badModels={badModels}
          modelMenuOpen={modelMenuOpen}
          onToggleModelMenu={(open) => setModelMenuOpen((v) => (open !== undefined ? open : !v))}
          showChatSearchBtn={(activeChat?.messages.length || 0) >= 2}
          chatSearchOpen={chatSearchOpen}
          chatSearchQuery={chatSearchQuery}
          onToggleChatSearch={(open) => {
            const next = open !== undefined ? open : !chatSearchOpen;
            setChatSearchOpen(next);
            if (!next) setChatSearchQuery("");
          }}
          onChatSearchChange={(q) => {
            setChatSearchQuery(q);
            setActiveSearchHit(0);
          }}
          onChatSearchNext={handleChatSearchNext}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <ChatArea
          chat={activeChat}
          isStreaming={isStreaming}
          streamingMessageId={streamingMsgId}
          currentModel={currentModel}
          chatSearchQuery={chatSearchQuery}
          activeSearchHit={activeSearchHit}
          onSearchHitsCount={setSearchHitsCount}
          onSelectSuggestion={(text) => sendMessage(text)}
          onRegenerate={handleRegenerate}
          onSwitchToModaAndRetry={handleSwitchToModaAndRetry}
          onEditUserMsg={handleEditUserMsg}
          onDeleteMsg={handleDeleteMsg}
          onExportMsg={handleExportMsg}
          onTogglePin={handleTogglePin}
          onReactMsg={handleReactMsg}
          onEditAiMsg={handleEditAiMsg}
          onSpeakMsg={handleSpeakMsg}
          onAiQuickAction={handleAiQuickAction}
          onOpenLightbox={setLightboxUrl}
          onDropFiles={handleAddFiles}
          onToast={toast}
        />

        <Composer
          value={input}
          onChange={setInput}
          pending={pending}
          onAddFiles={handleAddFiles}
          onRemoveAttachment={handleRemoveAttachment}
          isStreaming={isStreaming}
          onSend={() => sendMessage()}
          onStop={stopStream}
          currentModel={currentModel}
          onToast={toast}
        />
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(patch) => {
          updateSettings(patch);
          if (patch.model) setCurrentModel(patch.model);
        }}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onReauth={handleReauth}
        onPing={handlePing}
        onExportAll={handleExportAll}
        onImportAll={handleImportAll}
        onWipeAll={handleWipeAll}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4 backdrop-blur-xl cursor-zoom-out"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close image preview"
            onClick={() => setLightboxUrl(null)}
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full preview"
            className="max-h-[88dvh] max-w-[92vw] rounded-2xl border border-white/15 shadow-2xl object-contain"
          />
        </div>
      )}

      {/* Toast Stack */}
      <div className="pointer-events-none fixed bottom-24 left-1/2 z-[80] flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="liquid-glass animate-msg-in pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-xl"
          >
            {t.kind === "ok" && <CheckCircle2 className="h-4 w-4 text-[var(--semantic-success)]" />}
            {t.kind === "err" && <AlertCircle className="h-4 w-4 text-[var(--semantic-error)]" />}
            {(!t.kind || t.kind === "info") && <Info className="h-4 w-4 text-[var(--accent)]" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
