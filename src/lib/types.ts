export type ProviderId = "chatly" | "gama";

export type ThemeMode = "light" | "amoled";

export type BubbleStyle = "comfort" | "compact" | "plain";

export type GlassDensity = 0 | 1 | 2;

export type FontScale = -1 | 0 | 1 | 2;

export type MotionMode = "on" | "off";

export type ChatWidth = "narrow" | "full";

export type ChatLabelIcon = "star" | "code" | "bookmark" | "sparkles" | "zap" | null;

export interface AIModel {
  id: string;
  name: string;
  tag: string;
  color: string;
  provider: ProviderId;
}

export interface Attachment {
  id: string;
  name: string;
  size: number;
  kind: "image" | "file";
  dataUrl?: string;
  text?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  text: string;
  ts: number;
  model?: string;
  err?: boolean;
  pinned?: boolean;
  thumbs?: 1 | -1 | null;
  thinking?: string;
  thinkMs?: number;
  edited?: boolean;
  aiHidden?: boolean;
  attach?: Attachment[];
  t0?: number;
}

export interface ChatSession {
  id: string;
  title: string;
  model: string;
  createdAt: number;
  updatedAt?: number;
  group?: string | null;
  labelIcon?: ChatLabelIcon;
  messages: ChatMessage[];
}

export interface AppSettings {
  theme: ThemeMode;
  model: string;
  sys: string;
  hist: number;
  bubble: BubbleStyle;
  glass: GlassDensity;
  font: FontScale;
  motion: MotionMode;
  width: ChatWidth;
  compactSide: boolean;
  groupFilter: string | null;
}

export interface ToastItem {
  id: string;
  message: string;
  kind?: "ok" | "err" | "info";
}

export interface ProviderStatus {
  moda: { ok: boolean; ms: number };
  rewind: { ok: boolean; ms: number };
  loading: boolean;
}
