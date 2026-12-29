import { describe, expect, it } from "vitest";
import { evenSplitAmongParticipants, sharesFromSplits, splitsFromShares } from "./splitExplain";

const ids = ["me", "a", "b", "c", "d", "e"];

describe("split helpers", () => {
  it("even split of 200k among 6 including me: others owe 33.333, I get back 166.665", () => {
    const sp = evenSplitAmongParticipants(200000, ids, ids, "me");
    expect(sp.find((s) => s.userId === "a")!.amount).toBe(-33333);
    expect(sp.find((s) => s.userId === "me")!.amount).toBe(166665);
    expect(sp.reduce((x, s) => x + s.amount, 0)).toBe(0);
  });

  it("stays balanced when I am NOT one of the participants (the old code broke this)", () => {
    const sp = evenSplitAmongParticipants(90000, ["a", "b", "c"], ids, "me");
    expect(sp.reduce((x, s) => x + s.amount, 0)).toBe(0);
    expect(sp.find((s) => s.userId === "me")!.amount).toBe(90000);
  });

  it("custom mode: total is the sum of everyone's share and the payer gets what the others owe", () => {
    const r = splitsFromShares({ me: 50000, a: 30000, b: 20000 }, ids.slice(0, 3).map((_, i) => ["me", "a", "b"][i]), "me");
    expect(r.total).toBe(100000);
    expect(r.splits).toEqual([{ userId: "me", amount: 50000 }, { userId: "a", amount: -30000 }, { userId: "b", amount: -20000 }]);
    expect(r.splits.reduce((t, x) => t + x.amount, 0)).toBe(0);
    expect(sharesFromSplits(r.total, r.splits, "me")).toEqual({ me: 50000, a: 30000, b: 20000 });
  });

  it("custom mode: blank/negative/NaN shares count as 0, payer-only share keeps the sum at 0", () => {
    const r = splitsFromShares({ me: 40000, a: NaN, b: -5 }, ["me", "a", "b"], "me");
    expect(r.total).toBe(40000);
    expect(r.splits.reduce((t, x) => t + x.amount, 0)).toBe(0);
  });
});
