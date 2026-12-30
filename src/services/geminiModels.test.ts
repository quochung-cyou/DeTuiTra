import { beforeEach, describe, expect, it, vi } from "vitest";
import { callGemini, cooldownMs, discoverGeminiModels, geminiBody, isCoolingDown, markCooldown, rankGemini, rankModels } from "./geminiModels";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), clear: () => store.clear(),
});

const raw = (name: string, methods = ["generateContent"]) => ({ name: `models/${name}`, displayName: name, supportedGenerationMethods: methods, outputTokenLimit: 65536 });
const LIST = [
  raw("gemini-2.0-flash"), raw("gemini-2.5-pro"), raw("gemini-2.5-flash"), raw("gemini-2.5-flash-lite"),
  raw("gemini-3-flash-preview"), raw("gemini-3.1-pro-preview"), raw("gemini-3.1-flash-lite"),
  raw("gemini-2.5-flash-image"), raw("gemini-2.5-flash-preview-tts"), raw("gemini-embedding-001", ["embedContent"]),
  raw("gemini-2.0-flash-001"), raw("gemma-3-27b-it"), raw("gemini-2.5-flash-native-audio-latest"),
];

describe("rankModels", () => {
  it("keeps only text models and ranks newest, then stable, then flash first", () => {
    const ids = rankModels(LIST).map((m) => m.id);
    expect(ids).toEqual(["gemini-3.1-flash-lite", "gemini-3.1-pro-preview", "gemini-3-flash-preview", "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-pro", "gemini-2.0-flash"]);
    expect(ids).not.toContain("gemini-2.5-flash-image");
    expect(ids).not.toContain("gemini-embedding-001");
    expect(ids).not.toContain("gemini-2.0-flash-001");
    expect(ids).not.toContain("gemma-3-27b-it");
  });
  it("parses version and tier", () => {
    expect(rankGemini("gemini-3.1-flash-lite-preview")).toEqual({ version: 3.1, tier: 1, stable: false });
    expect(rankGemini("gemini-2.5-pro")).toEqual({ version: 2.5, tier: 2, stable: true });
    expect(rankGemini("gemini-pro-vision")).toBeNull();
  });
});

type Body = { systemInstruction: { parts: { text: string }[] }; generationConfig: { thinkingConfig?: { thinkingBudget: number } } };
describe("request body", () => {
  const m = (id: string) => ({ id, name: id, provider: "google" as const, apiEndpoint: "", maxTokens: 8192, isAvailable: true, description: "" });
  it("uses systemInstruction and no thinkingBudget for 3+", () => {
    const b = geminiBody(m("gemini-3-flash-preview"), "sys", "hi") as Body;
    expect(b.systemInstruction.parts[0].text).toBe("sys");
    expect(b.generationConfig.thinkingConfig).toBeUndefined();
  });
  it("keeps the 2.5 shape", () => {
    const b = geminiBody(m("gemini-2.5-flash"), "sys", "hi") as Body;
    expect(b.generationConfig.thinkingConfig.thinkingBudget).toBe(0);
  });
});

describe("cooldown + fallback", () => {
  beforeEach(() => localStorage.clear());
  const mk = (id: string) => ({ id, name: id, provider: "google" as const, apiEndpoint: `https://x/${id}`, maxTokens: 1, isAvailable: true, description: "" });
  it("classifies errors", () => {
    expect(cooldownMs(429, "quota PerDay")).toBeGreaterThan(cooldownMs(429, "slow down"));
    expect(cooldownMs(400, "")).toBe(0);
    expect(cooldownMs(404, "")).toBeGreaterThan(0);
  });
  it("skips a model that is cooling down", () => {
    markCooldown("a", 1000);
    expect(isCoolingDown("a")).toBe(true);
    expect(isCoolingDown("a", Date.now() + 2000)).toBe(false);
  });
  it("falls through 429 to the next model and remembers the failure", async () => {
    const f = vi.fn(async (url: string) => (String(url).includes("/a?") ? new Response("quota", { status: 429 }) : new Response("{}", { status: 200 })));
    const r = await callGemini("K", mk("a"), [mk("a"), mk("b")], "s", "m", f as unknown as typeof fetch);
    expect(r.model.id).toBe("b");
    expect(isCoolingDown("a")).toBe(true);
    // next call goes straight to b? chosen is still tried first, but cooled models in the pool are skipped
    const r2 = await callGemini("K", mk("b"), [mk("a"), mk("b")], "s", "m", f as unknown as typeof fetch);
    expect(r2.model.id).toBe("b");
  });
  it("does not retry other models on a 401", async () => {
    const f = vi.fn(async () => new Response("bad key", { status: 401 }));
    const r = await callGemini("K", mk("a"), [mk("a"), mk("b")], "s", "m", f as unknown as typeof fetch);
    expect(r.response.status).toBe(401);
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe("discoverGeminiModels", () => {
  beforeEach(() => localStorage.clear());
  const fallback = [{ id: "fb", name: "fb", provider: "google" as const, apiEndpoint: "", maxTokens: 1, isAvailable: true, description: "" }];
  it("lists, ranks and caches", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ models: LIST }), { status: 200 }));
    const a = await discoverGeminiModels("key-abcdef", fallback, f as unknown as typeof fetch);
    const b = await discoverGeminiModels("key-abcdef", fallback, f as unknown as typeof fetch);
    expect(a[0].id).toBe("gemini-3.1-flash-lite");
    expect(b).toEqual(a);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("falls back when the key is rejected", async () => {
    const f = vi.fn(async () => new Response("no", { status: 403 }));
    expect(await discoverGeminiModels("other-key1", fallback, f as unknown as typeof fetch)).toBe(fallback);
  });
});
