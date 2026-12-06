import { MODA_API, REWIND_API } from "./models";

const SS_MODA_TOKEN = "avetaar_ai_token";
const LS_GAMA_KEY = "avetaar_gama_key";
const LS_GAMA_UID = "avetaar_gama_uid";

export type ToastCallback = (msg: string, kind?: "ok" | "err" | "info") => void;

export type RewindContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface RewindMessage {
  role: "system" | "user" | "assistant";
  content: string | RewindContentPart[];
}

interface RewindPostResult {
  ok: boolean;
  status: number;
  body?: string;
  text?: string;
  thinking?: string;
}

function getModaToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(SS_MODA_TOKEN);
}

function setModaToken(tok: string | null): void {
  if (typeof window === "undefined") return;
  if (tok) sessionStorage.setItem(SS_MODA_TOKEN, tok);
  else sessionStorage.removeItem(SS_MODA_TOKEN);
}

function getRewindCreds(): { key: string | null; uid: string | null } {
  if (typeof window === "undefined") return { key: null, uid: null };
  return {
    key: localStorage.getItem(LS_GAMA_KEY),
    uid: localStorage.getItem(LS_GAMA_UID),
  };
}

function setRewindCreds(key: string | null, uid: string | null): void {
  if (typeof window === "undefined") return;
  if (key && uid) {
    localStorage.setItem(LS_GAMA_KEY, key);
    localStorage.setItem(LS_GAMA_UID, uid);
  } else {
    localStorage.removeItem(LS_GAMA_KEY);
    localStorage.removeItem(LS_GAMA_UID);
  }
}

export function clearAllAuthTokens(): void {
  setModaToken(null);
  setRewindCreds(null, null);
}

export async function ensureModaToken(force = false): Promise<boolean> {
  const existing = getModaToken();
  if (existing && !force) return true;

  try {
    const res = await fetch(`${MODA_API}/signup/`, { method: "POST" });
    const json = (await res.json()) as { accessToken?: string };
    if (!json.accessToken) throw new Error("No access token returned");
    setModaToken(json.accessToken);
    return true;
  } catch {
    return false;
  }
}

function generateRewindAccount(): { email: string; password: string } {
  const hex = (n: number) => {
    const bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
  };
  return {
    email: `r3gm_${hex(4)}_${Math.floor(Date.now() / 1000)}@gmail.com`,
    password: `R3_${hex(8)}`,
  };
}

function isRewindExhausted(msg: string): boolean {
  const s = String(msg).toLowerCase();
  return /401|403|unauthorized|insufficient|429|rate limit/.test(s);
}

export async function ensureRewindAuth(force = false): Promise<boolean> {
  const { key, uid } = getRewindCreds();
  if (!force && key && uid) return true;

  const acc = generateRewindAccount();
  const res = await fetch(`${REWIND_API}/v1/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(acc),
  });

  const json = (await res.json().catch(() => ({}))) as {
    accessToken?: string;
    user?: { id?: string | number };
  };

  if (!json.accessToken || !json.user?.id) {
    if (isRewindExhausted(`${res.status} ${JSON.stringify(json).slice(0, 120)}`)) {
      throw new Error("Account signup limit reached — please try again later");
    }
    throw new Error(
      "Could not create Rewind account" +
        (res.status === 403
          ? " (Cloudflare is blocking this network — try from a residential connection)"
          : "")
    );
  }

  setRewindCreds(json.accessToken, String(json.user.id));
  return true;
}

export async function sendRewindChat(
  model: string,
  messages: RewindMessage[],
  signal: AbortSignal,
  onToast?: ToastCallback
): Promise<{ text: string; thinking: string }> {
  const mergedSignal =
    typeof AbortSignal.any === "function"
      ? AbortSignal.any([signal, AbortSignal.timeout(120000)])
      : signal;

  const post = async (): Promise<RewindPostResult> => {
    const { key, uid } = getRewindCreds();
    const res = await fetch(`${REWIND_API}/v1/chat/completions/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${key || ""}`,
        "x-user-id": String(uid || ""),
      },
      body: JSON.stringify({ model, stream: false, messages }),
      signal: mergedSignal,
    });

    const rawText = await res.text();
    let parsed: {
      choices?: Array<{
        message?: {
          content?: string;
          reasoning?: string;
          reasoning_content?: string;
          thinking?: string;
          reasoning_details?: Array<{ content?: string; text?: string }>;
        };
      }>;
    } = {};

    try {
      parsed = JSON.parse(rawText);
    } catch {
      // Non-JSON error body handled below
    }

    if (!res.ok) {
      return { ok: false, status: res.status, body: rawText };
    }

    const msg = parsed.choices?.[0]?.message || {};
    const out = msg.content || "";
    let thinking = msg.reasoning || msg.reasoning_content || msg.thinking || "";
    if (Array.isArray(msg.reasoning_details)) {
      thinking = msg.reasoning_details.map((d) => d.content || d.text || "").join("\n");
    }

    if (!out.trim()) {
      return { ok: false, status: 0, body: "empty reply" };
    }

    return {
      ok: true,
      status: res.status,
      text: out.trim(),
      thinking: String(thinking || "").trim(),
    };
  };

  let res = await post();

  const isModelErr =
    res.status === 404 ||
    res.status === 502 ||
    /model (does not exist|is not|not available|not found)|unknown model|unsupported model|INSUFFICIENT_TOKENS/i.test(
      res.body || ""
    );

  let rotates = 0;
  while (
    !res.ok &&
    !isModelErr &&
    isRewindExhausted(`${res.status} ${res.body || ""}`) &&
    rotates < 3
  ) {
    rotates++;
    setRewindCreds(null, null);
    onToast?.(
      rotates === 1
        ? "Rewind credits exhausted — creating a new account..."
        : `Credits unavailable — trying another account (${rotates}/3)`,
      "ok"
    );
    await ensureRewindAuth(true);
    await new Promise((r) => setTimeout(r, 700));
    res = await post();
  }

  if (!res.ok) {
    if (isModelErr) {
      throw new Error(
        `Model ${model} is not available on Rewind free tier — please try another model`
      );
    }
    if (res.status === 0) {
      throw new Error("Empty response from Rewind — please try another model");
    }
    if (isRewindExhausted(`${res.status} ${res.body || ""}`)) {
      throw new Error(
        `Tried ${rotates} new accounts and their credits are exhausted — switch to a Moda model (GPT-5 Nano / DeepSeek / Gemini) or try again later`
      );
    }
    throw new Error(`HTTP ${res.status} — ${String(res.body || "").slice(0, 120)}`);
  }

  return {
    text: res.text || "",
    thinking: res.thinking || "",
  };
}

export interface StreamModaOptions {
  model: string;
  systemContent: string;
  text: string;
  signal: AbortSignal;
  onToast?: ToastCallback;
  onChunk: (chunk: string) => void;
  onThinking?: (thinkingChunk: string) => void;
}

export async function streamModaChat({
  model,
  systemContent,
  text,
  signal,
  onToast,
  onChunk,
  onThinking,
}: StreamModaOptions): Promise<void> {
  const ok = await ensureModaToken(false);
  if (!ok) {
    throw new Error(
      "Unable to reach Moda API (Network/CORS). Make sure you are running over http/https."
    );
  }

  const body = { model, systemContent, text };
  let res: Response;

  for (let attempt = 0; ; attempt++) {
    const currentTok = getModaToken();
    res = await fetch(`${MODA_API}/chats`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${currentTok || ""}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal,
    });

    if ((res.status === 401 || res.status === 429) && attempt < 2 && currentTok) {
      const msg =
        res.status === 429
          ? "Rate limit reached — rotating to a fresh account..."
          : "Session expired — reconnecting automatically...";
      onToast?.(msg, "ok");
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1500));
      }
      await ensureModaToken(true);
      continue;
    }
    break;
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const j = (await res.json()) as { message?: string; error?: string };
      if (j.message || j.error) detail += ` — ${j.message || j.error}`;
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(detail);
  }

  const reader = res.body?.getReader();
  if (!reader) return;

  const decoder = new TextDecoder();
  let buf = "";
  let done = false;

  while (!done) {
    const { value, done: eof } = await reader.read();
    if (eof) break;

    buf += decoder.decode(value, { stream: true });
    let nlIndex: number;
    while ((nlIndex = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nlIndex).trim();
      buf = buf.slice(nlIndex + 1);
      if (!line.startsWith("data:")) continue;

      let parsed: {
        content?: string;
        reasoning?: string;
        reasoningContent?: string;
        thinking?: string;
        finishReason?: string;
      };
      try {
        parsed = JSON.parse(line.slice(5).trim());
      } catch {
        continue;
      }

      if (parsed.content) {
        onChunk(parsed.content);
      }

      const rt = parsed.reasoning ?? parsed.reasoningContent ?? parsed.thinking ?? "";
      if (rt) {
        onThinking?.(rt);
      }

      if (parsed.finishReason === "stop" || parsed.finishReason === "length") {
        done = true;
      }
    }
  }
}

export async function probeProviders(): Promise<{
  moda: { ok: boolean; ms: number };
  rewind: { ok: boolean; ms: number };
}> {
  const probe = async (url: string): Promise<{ ok: boolean; ms: number }> => {
    const t0 = performance.now();
    try {
      await fetch(url, { method: "HEAD", cache: "no-store" });
      return { ok: true, ms: Math.round(performance.now() - t0) };
    } catch {
      try {
        await fetch(url, { method: "GET", cache: "no-store" });
        return { ok: true, ms: Math.round(performance.now() - t0) };
      } catch {
        return { ok: false, ms: 0 };
      }
    }
  };

  const [moda, rewind] = await Promise.all([
    probe(`${MODA_API}/chats`),
    probe(`${REWIND_API}/v1/auth/signup`),
  ]);

  return { moda, rewind };
}

export function friendlyErr(detail: string): { msg: string; detail: string } {
  const match = String(detail).match(/HTTP (\d{3})/);
  const code = match ? Number(match[1]) : null;
  let msg = "Request failed — please try again";
  if (code === 400) {
    msg = "This model is currently unavailable — please try another model from the list";
  } else if (code === 401) {
    msg = "Could not authenticate with the provider — please try again";
  } else if (code === 429) {
    msg = "Rate limit or credit limit reached — wait a moment or switch models";
  } else if (code !== null && code >= 500) {
    msg = "Temporary server issue — please try again in a few seconds";
  }
  return { msg, detail };
}
