import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types";
import { applyDelta, deltaOf, emptyStats, mergeDelta, parseStats, statsFromTransactions } from "./fundStats";
import { calculateTotalExpense } from "./transactionUtils";

const tx = (id: string, paidBy: string, amount: number, others: string[], at: number, category?: string): Transaction => {
  const share = amount / (others.length + 1);
  return { id, fundId: "f", description: id, amount, paidBy, createdAt: at, category, splits: [{ userId: paidBy, amount: amount - share }, ...others.map((u) => ({ userId: u, amount: -share }))] };
};
const D = (iso: string) => new Date(iso).getTime();
const txs = [
  tx("1", "a", 300, ["b", "c"], D("2026-03-01T10:00:00"), "food"),
  tx("2", "b", 100, ["a"], D("2026-03-01T20:00:00")),
  tx("3", "c", 90, ["a", "b"], D("2026-02-10T08:00:00"), "food"),
  { ...tx("4", "a", 40, ["b"], 5), date: D("2026-03-05T08:00:00") },
];

describe("fundStats", () => {
  it("full rebuild equals applying deltas one by one", () => {
    let s = emptyStats(1);
    for (const t of txs) s = applyDelta(s, deltaOf(t), 1);
    const rebuilt = statsFromTransactions(txs, 1);
    expect({ ...s, lastTx: undefined }).toEqual({ ...rebuilt, lastTx: undefined });
    expect(rebuilt.count).toBe(4);
    expect(rebuilt.spent).toBeCloseTo(calculateTotalExpense(txs));
    expect(rebuilt.lastTx?.id).toBe("4"); // newest by bucket date (date beats createdAt)
    expect(rebuilt.byDay["2026-03-01"]).toBeCloseTo(200 + 50);
    expect(rebuilt.byCategory.other.count).toBe(2);
    expect(Object.values(rebuilt.balances).reduce((a, b) => a + b, 0)).toBeCloseTo(0);
  });

  it("create + delete returns to the original", () => {
    const base = statsFromTransactions(txs, 1);
    const extra = tx("9", "b", 77, ["a", "c"], D("2026-03-09T09:00:00"), "fun");
    const back = applyDelta(applyDelta(base, deltaOf(extra)), deltaOf(extra, -1), 1);
    expect(back).toEqual(base);
    expect(back.byCategory.fun).toBeUndefined();
  });

  it("update = reverse(old) + apply(new) merged into one delta", () => {
    const base = statsFromTransactions(txs, 1);
    const edited = { ...txs[1], category: "fun", splits: [{ userId: "b", amount: 30 }, { userId: "a", amount: -30 }] };
    const viaMerge = applyDelta(base, mergeDelta(deltaOf(txs[1], -1), deltaOf(edited)), 1);
    const expected = statsFromTransactions([txs[0], edited, txs[2], txs[3]], 1);
    expect({ ...viaMerge, lastTx: undefined }).toEqual({ ...expected, lastTx: undefined });
  });

  it("parseStats round-trips and rejects other versions", () => {
    const s = statsFromTransactions(txs, 1);
    expect(parseStats(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(parseStats({ ...s, v: 0 })).toBeNull();
    expect(parseStats(null)).toBeNull();
  });
});
