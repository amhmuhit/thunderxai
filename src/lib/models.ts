import type { AIModel, ProviderId } from "./types";

export const MODA_API = "https://chatlyapp.ai/api/v1";
export const REWIND_API = "https://api.rewind.ai";

export const DEFAULT_SYS =
  "Your role is that of a smart and creative assistant. Do not mention that you are a chatbot or AI assistant.";

export const SUGGESTIONS: string[] = [
  "Explain how artificial intelligence works with simple real-world examples",
  "Write a clean Python script to download images from a webpage",
  "Create a modern product launch marketing plan for a SaaS app",
  "Compare GPT-5 and Claude Sonnet for full-stack software engineering",
];

export const MODA_MODELS: AIModel[] = [
  { id: "gpt-5-nano", name: "GPT-5 Nano", tag: "Fastest", color: "#007AFF", provider: "chatly" },
  { id: "gpt-5", name: "GPT-5", tag: "Flagship", color: "#0A84FF", provider: "chatly" },
  { id: "deepseek-chat", name: "DeepSeek", tag: "Coding", color: "#30D158", provider: "chatly" },
  { id: "gemini", name: "Gemini", tag: "General", color: "#5E5CE6", provider: "chatly" },
  { id: "gemini-2.0-flash-exp", name: "Gemini 2.0 Flash", tag: "Experimental", color: "#32ADE6", provider: "chatly" },
];

export const REWIND_MODELS: AIModel[] = [
  { id: "openai/gpt-5", name: "GPT-5", tag: "Flagship", color: "#007AFF", provider: "gama" },
  { id: "openai/gpt-5.5-chat", name: "GPT-5.5 Chat", tag: "Flagship", color: "#0A84FF", provider: "gama" },
  { id: "openai/gpt-5-codex", name: "GPT-5 Codex", tag: "Coding", color: "#30D158", provider: "gama" },
  { id: "openai/gpt-oss-120b", name: "GPT-OSS-120B", tag: "Coding", color: "#34C759", provider: "gama" },
  { id: "deepseek/deepseek-v3", name: "DeepSeek V3", tag: "Standard", color: "#5856D6", provider: "gama" },
  { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash", tag: "Fast", color: "#32ADE6", provider: "gama" },
  { id: "z-ai/glm-5", name: "GLM-5", tag: "Standard", color: "#AF52DE", provider: "gama" },
  { id: "z-ai/glm-5-turbo", name: "GLM-5 Turbo", tag: "Fast", color: "#32ADE6", provider: "gama" },
  { id: "z-ai/glm-4.7", name: "GLM-4.7", tag: "Standard", color: "#5E5CE6", provider: "gama" },
  { id: "z-ai/glm-4.6", name: "GLM-4.6", tag: "Standard", color: "#BF5AF2", provider: "gama" },
  { id: "z-ai/glm-4.5", name: "GLM-4.5", tag: "Standard", color: "#64D2FF", provider: "gama" },
  { id: "moonshotai/kimi-k2.5", name: "Kimi K2.5", tag: "Standard", color: "#FF9F0A", provider: "gama" },
  { id: "moonshotai/kimi-k2.6", name: "Kimi K2.6", tag: "Standard", color: "#FF9500", provider: "gama" },
  { id: "google/gemini-3-flash-preview", name: "Gemini 3 Flash", tag: "Experimental", color: "#5AC8FA", provider: "gama" },
  { id: "google/gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite", tag: "Fast", color: "#32ADE6", provider: "gama" },
  { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash", tag: "Standard", color: "#007AFF", provider: "gama" },
  { id: "perplexity/sonar", name: "Sonar", tag: "Search", color: "#00C7BE", provider: "gama" },
  { id: "perplexity/sonar-reasoning-pro", name: "Sonar Reasoning Pro", tag: "Reasoning", color: "#00C7BE", provider: "gama" },
  { id: "qwen/qwen3-235b-a22b", name: "Qwen3 235B", tag: "Standard", color: "#5856D6", provider: "gama" },
  { id: "qwen/qwen3-coder-480b-a35b", name: "Qwen3 Coder 480B", tag: "Coding", color: "#30D158", provider: "gama" },
  { id: "qwen/qwen3-vl-235b-a22b-instruct", name: "Qwen3 VL 235B", tag: "Vision", color: "#FF375F", provider: "gama" },
  { id: "xai/grok-4.3", name: "Grok 4.3", tag: "Standard", color: "#8E8E93", provider: "gama" },
];

export const ALL_MODELS: AIModel[] = [...MODA_MODELS, ...REWIND_MODELS];

export function modelProvider(id: string): ProviderId {
  return ALL_MODELS.some((m) => m.id === id && id.includes("/")) ? "gama" : "chatly";
}

export const PROVIDER_NAME: Record<ProviderId, string> = {
  chatly: "Moda",
  gama: "Rewind",
};

export function isThinkModel(id: string): boolean {
  return /thinking|reasoning|o3|o4|xhigh|chat-high|gpt-5\.5/i.test(id);
}

export interface MenuSection {
  key: string;
  label: string;
  filter: (m: AIModel, favs: Set<string>, badModels: Set<string>) => boolean;
}

export const MENU_SECTIONS: MenuSection[] = [
  { key: "fav", label: "Favorites", filter: (m, favs) => favs.has(m.id) },
  { key: "flagship", label: "Flagship", filter: (m) => m.tag === "Flagship" },
  { key: "fast", label: "Fast", filter: (m) => m.tag === "Fastest" || m.tag === "Fast" },
  { key: "coding", label: "Coding", filter: (m) => m.tag === "Coding" },
  { key: "reasoning", label: "Reasoning", filter: (m) => m.tag === "Reasoning" },
  { key: "vision", label: "Vision", filter: (m) => m.tag === "Vision" },
  { key: "search", label: "Search", filter: (m) => m.tag === "Search" },
  { key: "standard", label: "Standard & Experimental", filter: (m) => ["Standard", "General", "Experimental"].includes(m.tag) },
];
