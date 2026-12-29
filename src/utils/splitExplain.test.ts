import { describe, expect, it } from "vitest";
import { amountToCollectAll, evenSplitAmongParticipants, explainSplit, summarizeSplit } from "./splitExplain";

const ids = ["me", "a", "b", "c", "d", "e"];

describe("split explanation", () => {
  it("even split of 200k among 6 including me: others owe 33.333, I get back 166.665", () => {
    const sp = evenSplitAmongParticipants(200000, ids, ids, "me");
    expect(sp.find((s) => s.userId === "a")!.amount).toBe(-33333);
    expect(sp.find((s) => s.userId === "me")!.amount).toBe(166665);
    expect(sp.reduce((x, s) => x + s.amount, 0)).toBe(0);
    const text = explainSplit(200000, sp, "me").join(" ");
    expect(text).toMatch(/chia đều cho 6 người/);
    expect(text).toMatch(/166\.665/);
  });

  it("stays balanced when I am NOT one of the participants (the old code broke this)", () => {
    const sp = evenSplitAmongParticipants(90000, ["a", "b", "c"], ids, "me");
    expect(sp.reduce((x, s) => x + s.amount, 0)).toBe(0);
    expect(sp.find((s) => s.userId === "me")!.amount).toBe(90000);
    expect(explainSplit(90000, sp, "me").join(" ")).toMatch(/không dùng phần nào/);
  });

  it("detects an unbalanced split and says by how much", () => {
    const sp = [{ userId: "me", amount: 100000 }, { userId: "a", amount: -30000 }];
    const s = summarizeSplit(100000, sp, "me");
    expect(s.balanced).toBe(false);
    expect(explainSplit(100000, sp, "me").join(" ")).toMatch(/Chưa khớp/);
  });

  it("guides new users when nothing is entered yet", () => {
    expect(explainSplit(0, [], "me")[0]).toMatch(/Nhập tổng số tiền/);
    expect(explainSplit(50000, ids.map((userId) => ({ userId, amount: 0 })), "me")[0]).toMatch(/Chia đều/);
  });

  it("amountToCollectAll: a chosen person receives everything the others owe, keeping the sum at 0", () => {
    const sp = [{ userId: "me", amount: 0 }, { userId: "a", amount: -30000 }, { userId: "b", amount: -20000 }];
    expect(amountToCollectAll(sp, "me")).toBe(50000);
    // make "a" the creditor instead: a gets what b and me owe (b owes 20k, me 0) -> 20k
    const next = sp.map((x) => (x.userId === "a" ? { ...x, amount: amountToCollectAll(sp, "a") } : x));
    expect(next.find((x) => x.userId === "a")!.amount).toBe(20000);
    expect(next.reduce((t, x) => t + x.amount, 0)).toBe(0);
  });

  it("explains a custom split with names and who gets paid", () => {
    const sp = [{ userId: "me", amount: 50000 }, { userId: "a", amount: -30000 }, { userId: "b", amount: -20000 }];
    const t = explainSplit(100000, sp, "me", (id) => (id === "me" ? "Bạn" : id.toUpperCase())).join(" ");
    expect(t).toMatch(/2 người đang nợ, tổng 50\.000/);
    expect(t).toMatch(/trả cho Bạn \(50\.000/);
  });
});
