/* eslint-disable @typescript-eslint/no-explicit-any -- this module reads untrusted JSON produced by LLM providers */
import type { LLMTransactionResponse } from "./aiService";

/** Text of the model's answer from a provider response (Gemini candidates or OpenAI-style choices). */
export async function readReply(provider: "google" | "openai" | "groq", response: Response): Promise<string> {
  const data = await response.json();
  if (provider === "google") {
    const cand = data.candidates?.[0];
    if (!cand) throw new Error("Phản hồi từ Google AI không hợp lệ");
    const parts: { text?: string; thought?: boolean }[] = cand.content?.parts ?? [];
    // thinking models may emit "thought" parts first: only the answer parts count
    let text = parts.filter((p) => typeof p.text === "string" && !p.thought).map((p) => p.text).join("");
    if (!parts.length && typeof cand.text === "string") text = cand.text; // legacy shape
    if (!text) throw new Error("Phản hồi từ Google AI thiếu nội dung");
    if (cand.finishReason === "MAX_TOKENS" && !text.endsWith("}")) {
      console.warn("Google API response was truncated due to token limits");
      text += "}";
    }
    return text;
  }
  if (provider === "groq") {
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error("Phản hồi từ Groq không hợp lệ");
    return text;
  }
  throw new Error(`Nhà cung cấp AI chưa được hỗ trợ: ${provider}`);
}

const FAILED = { desc: "Failed to parse AI response", totalAmount: 0, payer: "", users: {} };

/** Parse the model's JSON, repairing a reply cut off before the closing brace. Never throws. */
export function parseJsonContent(jsonContent: string): any {
  try {
    return JSON.parse(jsonContent.replace(/\n/g, " ").replace(/\r/g, "").trim());
  } catch (e) {
    console.error("JSON parse error:", e);
    if (jsonContent.includes("{") && !jsonContent.includes("}")) {
      try {
        return JSON.parse(jsonContent + "}");
      } catch { /* fall through */ }
    }
    console.warn(`Failed to parse JSON response: ${e instanceof Error ? e.message : "Unknown error"}`);
    return FAILED;
  }
}

/** Warn (never throw) about fields the app needs, so a partial answer can still pre-fill the form. */
export function checkReply(r: any): LLMTransactionResponse {
  if (!r.desc) console.warn('Missing "desc" field in LLM response');
  if (typeof r.totalAmount !== "number" || r.totalAmount <= 0) console.warn('Invalid "totalAmount" in LLM response: Must be a positive number');
  if (!r.payer) console.warn('Missing "payer" field in LLM response');
  if (!r.users || typeof r.users !== "object") console.warn('Missing or invalid "users" field in LLM response');
  return r as LLMTransactionResponse;
}
