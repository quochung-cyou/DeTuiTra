import { describe, expect, it } from "vitest";
import { evenSplitAmongParticipants, resolveCustom, sharesFromSplits, splitsFromEntries } from "./splitExplain";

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

  it("custom mode: debts are negative, the payer's own line balances, total = money that moves", () => {
    const r = splitsFromEntries({ a: -30000, b: -20000 }, ["me", "a", "b"], "me");
    expect(r.splits).toEqual([{ userId: "me", amount: 50000 }, { userId: "a", amount: -30000 }, { userId: "b", amount: -20000 }]);
    expect(r.total).toBe(50000);
  });

  it("custom mode: someone can be paid back too; I carry the difference (and can end up owing)", () => {
    const r = splitsFromEntries({ a: -30000, b: 50000 }, ["me", "a", "b"], "me");
    expect(r.splits.find((s) => s.userId === "me")!.amount).toBe(-20000);
    expect(r.splits.reduce((t, x) => t + x.amount, 0)).toBe(0);
    expect(r.total).toBe(50000);
  });

  it("custom mode: the payer's line can be set by hand, and the gap says how far off the split is", () => {
    const r = splitsFromEntries({ a: -30000, b: -20000, me: 40000 }, ["me", "a", "b"], "me", false);
    expect(r.splits.find((s) => s.userId === "me")!.amount).toBe(40000);
    expect(r.gap).toBe(-10000); // 10.000 more is owed than is paid back
    expect(splitsFromEntries({ a: -30000, me: 30000 }, ["me", "a"], "me", false).gap).toBe(0);
  });

  it("custom mode: empty/NaN entries give an all-zero split with no -0", () => {
    const r = splitsFromEntries({ a: NaN }, ["me", "a"], "me");
    expect(r.total).toBe(0);
    expect(Object.is(r.splits[0].amount, 0)).toBe(true);
  });

  it("weighted even split: a couple counts as 2 shares", () => {
    const sp = evenSplitAmongParticipants(400000, ["me", "a", "b"], ["me", "a", "b"], "me", { a: 2 });
    expect(sp.find((x) => x.userId === "a")!.amount).toBe(-200000); // 2 of 4 shares
    expect(sp.find((x) => x.userId === "b")!.amount).toBe(-100000);
    expect(sp.find((x) => x.userId === "me")!.amount).toBe(300000);
    expect(sp.reduce((t, x) => t + x.amount, 0)).toBe(0);
  });

  it("known total: fixed amounts stay, the rest is shared by everyone without an amount (me included)", () => {
    const r = resolveCustom({ typed: { a: -100000 }, others: ["a", "b", "c", "d"], roles: {}, total: 500000, meIn: true, step: 1 });
    expect(r.pool).toEqual(["b", "c", "d"]);
    expect(r.poolShare).toBe(100000); // (500k - 100k) / (3 + me)
    expect(r.amounts).toEqual({ a: -100000, b: -100000, c: -100000, d: -100000 });
  });

  it("known total, payer not using a share: the others split everything that is left", () => {
    const r = resolveCustom({ typed: { a: -100000 }, others: ["a", "b", "c"], roles: {}, total: 500000, meIn: false, step: 1 });
    expect(r.amounts.b).toBe(-200000);
    expect(r.amounts.c).toBe(-200000);
  });

  it("known total smaller than what was typed: nothing is auto-filled and rest is negative", () => {
    const r = resolveCustom({ typed: { a: -600000 }, others: ["a", "b"], roles: {}, total: 500000, meIn: true, step: 1 });
    expect(r.rest).toBe(-100000);
    expect(r.amounts.b).toBe(0);
  });

  it("foreign currency keeps cents; remaining people marked 'được trả' are never auto-filled", () => {
    const r = resolveCustom({ typed: {}, others: ["a", "b", "c"], roles: { c: "credit" }, total: 100, meIn: true, step: 0.01 });
    expect(r.pool).toEqual(["a", "b"]);
    expect(r.poolShare).toBe(33.33);
    expect(r.amounts.c).toBe(0);
  });

  it("without a known total nothing is invented", () => {
    const r = resolveCustom({ typed: { a: -5 }, others: ["a", "b"], roles: {}, total: null, meIn: true, step: 1 });
    expect(r.amounts).toEqual({ a: -5, b: 0 });
    expect(r.pool).toEqual([]);
  });
});
