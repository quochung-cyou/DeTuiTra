import { describe, expect, it } from "vitest";
import { balancesForFund } from "./balances";
import type { Transaction } from "@/types";

const tx = (fundId: string, splits: [string, number][]) => ({ fundId, splits: splits.map(([userId, amount]) => ({ userId, amount })) }) as unknown as Transaction;

describe("balancesForFund", () => {
  it("sums splits per person and ignores other funds", () => {
    const list = [tx("a", [["u1", 100], ["u2", -100]]), tx("a", [["u1", -30], ["u2", 30]]), tx("b", [["u1", 999], ["u3", -999]])];
    const r = Object.fromEntries(balancesForFund(list, "a").map((b) => [b.userId, b.amount]));
    expect(r).toEqual({ u1: 70, u2: -70 });
  });
  it("is empty for a fund without transactions", () => expect(balancesForFund([], "a")).toEqual([]));
});
