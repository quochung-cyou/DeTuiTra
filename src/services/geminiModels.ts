import type { AIModel } from "./aiService";

/**
 * Gemini models discovered at runtime from the user's own API key (GET /v1beta/models), so a new release
 * shows up without shipping code. Google offers NO endpoint to read remaining quota, so quota is handled the
 * only reliable way: when a model answers 429 / 404 / 5xx it is put on a short cooldown and the next best
 * model is tried automatically.
 */

const BASE = "https://generativelanguage.googleapis.com/v1beta";
const CACHE_KEY = "detuitra.geminiModels";
const COOLDOWN_KEY = "detuitra.geminiCooldown";
const CACHE_TTL = 6 * 3_600_000;

interface RawModel {
  name: string; // "models/gemini-2.5-flash"
  displayName?: string;
  description?: string;
  outputTokenLimit?: number;
  supportedGenerationMethods?: string[];
}

/** Not usable for "turn a sentence into a transaction": media, embeddings, live, specialised agents. */
const EXCLUDED = /(tts|image|embedding|aqa|live|audio|robotics|computer-use|imagen|veo|learnlm|gemma|vision|customtools|deep-research)/i;

export interface GeminiRank { version: number; tier: number; stable: boolean }

/** "gemini-3.1-flash-lite-preview" → version 3.1, tier flash-lite, not stable. Null when it is not a text model we want. */
export function rankGemini(id: string): GeminiRank | null {
  if (EXCLUDED.test(id)) return null;
  const m = /^gemini-(\d+(?:\.\d+)?)-(flash-lite|flash|pro)(?:-(.*))?$/.exec(id);
  if (!m) return null;
  const suffix = m[3] ?? "";
  // flash first (fast and cheap enough for a one-line parse), then flash-lite, then pro
  const tier = m[2] === "flash" ? 0 : m[2] === "flash-lite" ? 1 : 2;
  // dated snapshots such as -001 / -05-20 are older pins of the same model
  if (/^\d/.test(suffix)) return null;
  return { version: parseFloat(m[1]), tier, stable: !/(preview|exp)/.test(suffix) };
}

/** Best first: newest version, stable before preview, flash before pro. */
export function rankModels(raw: RawModel[]): AIModel[] {
  const rows = raw
    .filter((r) => r.supportedGenerationMethods?.includes("generateContent"))
    .map((r) => ({ r, id: r.name.replace(/^models\//, "") }))
    .map((x) => ({ ...x, k: rankGemini(x.id) }))
    .filter((x): x is typeof x & { k: GeminiRank } => x.k !== null);
  rows.sort((a, b) => b.k.version - a.k.version || Number(b.k.stable) - Number(a.k.stable) || a.k.tier - b.k.tier || a.id.localeCompare(b.id));
  return rows.map(({ r, id, k }) => ({
    id,
    name: r.displayName || id,
    provider: "google" as const,
    apiEndpoint: `${BASE}/models/${id}:generateContent`,
    maxTokens: Math.min(r.outputTokenLimit ?? 8192, 8192),
    isAvailable: true,
    description: k.stable ? "Mới nhất từ Google" : "Bản xem trước (preview)",
  }));
}

const read = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
};

/** Discover (cached 6 h) the usable Gemini models for this key; falls back to `fallback` when offline or the key is rejected. */
export async function discoverGeminiModels(apiKey: string, fallback: AIModel[], fetchImpl: typeof fetch = fetch): Promise<AIModel[]> {
  const sig = apiKey.slice(-6);
  const cached = read<{ at: number; sig: string; models: AIModel[] }>(CACHE_KEY);
  if (cached && cached.sig === sig && Date.now() - cached.at < CACHE_TTL && cached.models.length) return cached.models;
  try {
    const res = await fetchImpl(`${BASE}/models?pageSize=200&key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) throw new Error(String(res.status));
    const models = rankModels(((await res.json()) as { models?: RawModel[] }).models ?? []);
    if (!models.length) return fallback;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), sig, models }));
    return models;
  } catch {
    return cached?.models.length ? cached.models : fallback;
  }
}

/** Models that errored recently are skipped for a while: 1 min for rate limits, longer when the daily quota is gone. */
export const cooldownMs = (status: number, body: string): number =>
  status === 429 ? (/PerDay|per day|daily/i.test(body) ? 30 * 60_000 : 60_000) : status === 404 ? 6 * 3_600_000 : status >= 500 ? 30_000 : 0;

export function markCooldown(id: string, ms: number): void {
  if (!ms) return;
  const all = read<Record<string, number>>(COOLDOWN_KEY) ?? {};
  all[id] = Date.now() + ms;
  localStorage.setItem(COOLDOWN_KEY, JSON.stringify(all));
}

export function isCoolingDown(id: string, now = Date.now()): boolean {
  return (read<Record<string, number>>(COOLDOWN_KEY)?.[id] ?? 0) > now;
}

/** Request body per generation. Gemini 2.x keeps its tested shape; 3+ uses systemInstruction and dynamic thinking. */
export function geminiBody(model: AIModel, system: string, message: string): Record<string, unknown> {
  const version = parseFloat(/gemini-(\d+(?:\.\d+)?)/.exec(model.id)?.[1] ?? "0");
  const safety = ["HARASSMENT", "HATE_SPEECH", "SEXUALLY_EXPLICIT", "DANGEROUS_CONTENT"].map((c) => ({ category: `HARM_CATEGORY_${c}`, threshold: "BLOCK_NONE" }));
  if (version >= 3) {
    return {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: model.maxTokens, responseMimeType: "application/json" },
      safetySettings: safety,
    };
  }
  if (version >= 2.5) {
    return {
      contents: [{ role: "model", parts: [{ text: system }] }, { role: "user", parts: [{ text: message }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: model.maxTokens, responseMimeType: "application/json", thinkingConfig: { thinkingBudget: 0 } },
      safetySettings: safety,
    };
  }
  return {
    contents: [{ role: "user", parts: [{ text: system }, { text: message }] }],
    generationConfig: { temperature: 0.8, maxOutputTokens: model.maxTokens, responseMimeType: "application/json" },
  };
}

/**
 * Call the chosen model; on rate limit / missing model / server error put it on cooldown and fall through the
 * remaining ranked models. Returns the first ok response and the model that produced it.
 */
export async function callGemini(
  apiKey: string, chosen: AIModel, pool: AIModel[], system: string, message: string, fetchImpl: typeof fetch = fetch,
): Promise<{ response: Response; model: AIModel }> {
  const order = [chosen, ...pool.filter((m) => m.id !== chosen.id)].filter((m, i) => i === 0 || !isCoolingDown(m.id));
  let last: { response: Response; model: AIModel } | null = null;
  for (const model of order) {
    const response = await fetchImpl(`${model.apiEndpoint}?key=${apiKey}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geminiBody(model, system, message)),
    });
    if (response.ok) return { response, model };
    const text = await response.clone().text();
    const wait = cooldownMs(response.status, text);
    if (!wait) return { response, model }; // 400/401/403: another model will not help
    markCooldown(model.id, wait);
    last = { response, model };
  }
  return last as { response: Response; model: AIModel };
}
