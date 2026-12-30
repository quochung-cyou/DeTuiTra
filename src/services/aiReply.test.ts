import { describe, expect, it } from "vitest";
import { parseJsonContent, readReply } from "./aiReply";

const res = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe("readReply", () => {
  it("joins Gemini answer parts and skips thought parts", async () => {
    const r = res({ candidates: [{ content: { parts: [{ text: "thinking…", thought: true }, { text: '{"a":' }, { text: "1}" }] } }] });
    expect(await readReply("google", r)).toBe('{"a":1}');
  });
  it("closes a reply cut off by the token limit", async () => {
    const r = res({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: '{"a":1' }] } }] });
    expect(await readReply("google", r)).toBe('{"a":1}');
  });
  it("reads OpenAI-style choices and rejects empty answers", async () => {
    expect(await readReply("groq", res({ choices: [{ message: { content: "{}" } }] }))).toBe("{}");
    await expect(readReply("groq", res({ choices: [] }))).rejects.toThrow();
    await expect(readReply("google", res({ candidates: [] }))).rejects.toThrow();
  });
});

describe("parseJsonContent", () => {
  it("parses, repairs a missing brace, and never throws", () => {
    expect(parseJsonContent('{"a": 1}')).toEqual({ a: 1 });
    expect(parseJsonContent('{"a": 1')).toEqual({ a: 1 });
    expect(parseJsonContent("garbage").totalAmount).toBe(0);
  });
});
