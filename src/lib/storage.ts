import { DEFAULT_SYS } from "./models";
import type { AppSettings, ChatSession, ThemeMode } from "./types";

const LS_CHATS = "avetaar_ai_chats_v1";
const LS_SETT = "avetaar_ai_settings_v1";
const LS_FAVS = "avetaar_ai_favs";
const LS_USAGE = "avetaar_ai_usage";
const LS_LAT = "avetaar_ai_lat";
const LS_BAD = "avetaar_ai_bad";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "amoled",
  model: "gpt-5-nano",
  sys: DEFAULT_SYS,
  hist: 10,
  bubble: "comfort",
  glass: 1,
  font: 0,
  motion: "on",
  width: "narrow",
  compactSide: false,
  groupFilter: null,
};

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function loadChats(): ChatSession[] {
  if (typeof window === "undefined") return [];
  const data = safeJsonParse<ChatSession[]>(localStorage.getItem(LS_CHATS), []);
  return Array.isArray(data) ? data : [];
}

export function saveChats(chats: ChatSession[]): string | null {
  if (typeof window === "undefined") return null;
  try {
    localStorage.setItem(LS_CHATS, JSON.stringify(chats));
    return null;
  } catch {
    // Storage quota exceeded — clone and strip stored image dataUrls from older attachments
    const cloned: ChatSession[] = JSON.parse(JSON.stringify(chats));
    let trimmed = false;

    for (const c of cloned) {
      for (const m of c.messages) {
        if (m.attach && !trimmed) {
          const idx = m.attach.findIndex((a) => a.kind === "image" && Boolean(a.dataUrl));
          if (idx !== -1) {
            m.attach.splice(idx, 1);
            trimmed = true;
          }
        }
      }
    }

    try {
      localStorage.setItem(LS_CHATS, JSON.stringify(cloned));
      return trimmed
        ? "Storage full — removed an older attached image to save space"
        : "Could not save chats (browser storage full)";
    } catch {
      return "Could not save — browser storage is completely full";
    }
  }
}

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  const raw = safeJsonParse<Omit<Partial<AppSettings>, "theme"> & { theme?: string }>(
    localStorage.getItem(LS_SETT),
    {}
  );

  // Migrate legacy themes cleanly to Apple Clean White ("light") or Deep Black AMOLED ("amoled")
  let theme: ThemeMode = "amoled";
  if (raw.theme === "light" || raw.theme === "greenapple-light") {
    theme = "light";
  }

  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    theme,
    sys: typeof raw.sys === "string" && raw.sys.trim() ? raw.sys : DEFAULT_SYS,
    hist: typeof raw.hist === "number" ? raw.hist : 10,
    bubble: raw.bubble || "comfort",
    glass: raw.glass === 0 || raw.glass === 1 || raw.glass === 2 ? raw.glass : 1,
    font: raw.font === -1 || raw.font === 0 || raw.font === 1 || raw.font === 2 ? raw.font : 0,
    motion: raw.motion === "off" ? "off" : "on",
    width: raw.width === "full" ? "full" : "narrow",
    compactSide: Boolean(raw.compactSide),
    groupFilter: raw.groupFilter ?? null,
  };
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_SETT, JSON.stringify(settings));
}

export function loadFavs(): string[] {
  if (typeof window === "undefined") return [];
  const data = safeJsonParse<string[]>(localStorage.getItem(LS_FAVS), []);
  return Array.isArray(data) ? data : [];
}

export function saveFavs(favs: string[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_FAVS, JSON.stringify(favs));
}

export function loadUsage(): Record<string, number> {
  if (typeof window === "undefined") return {};
  return safeJsonParse<Record<string, number>>(localStorage.getItem(LS_USAGE), {});
}

export function bumpUsage(modelId: string): Record<string, number> {
  const current = loadUsage();
  const next = { ...current, [modelId]: (current[modelId] || 0) + 1 };
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_USAGE, JSON.stringify(next));
  }
  return next;
}

export function loadLatency(): Record<string, number> {
  if (typeof window === "undefined") return {};
  return safeJsonParse<Record<string, number>>(localStorage.getItem(LS_LAT), {});
}

export function saveLatency(modelId: string, ms: number): Record<string, number> {
  const current = loadLatency();
  const next = { ...current, [modelId]: ms };
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_LAT, JSON.stringify(next));
  }
  return next;
}

export function loadBadModels(): string[] {
  if (typeof window === "undefined") return [];
  const data = safeJsonParse<string[]>(localStorage.getItem(LS_BAD), []);
  return Array.isArray(data) ? data : [];
}

export function markBadModel(modelId: string, isBad: boolean): string[] {
  const set = new Set(loadBadModels());
  if (isBad) set.add(modelId);
  else set.delete(modelId);
  const next = Array.from(set);
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_BAD, JSON.stringify(next));
  }
  return next;
}
