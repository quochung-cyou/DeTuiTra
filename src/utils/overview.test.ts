import { describe, expect, it } from "vitest";
import type { Fund, Transaction } from "@/types";
import { statsFromTransactions, type StatsMap } from "./fundStats";
import { buildOverview } from "./overview";

const fund = (id: string, members: string[]): Fund => ({ id, name: id, description: "", icon: "x", members, createdAt: 0, createdBy: members[0] });
const tx = (id: string, fundId: string, paidBy: string, amount: number, others: string[], at = 1000): Transaction => {
  const share = amount / (others.length + 1);
  return { id, fundId, description: id, amount, paidBy, createdAt: at, splits: [{ userId: paidBy, amount: amount - share }, ...others.map((u) => ({ userId: u, amount: -share }))] };
};

describe("buildOverview", () => {
  const funds = [fund("f1", ["me", "a", "b"]), fund("f2", ["me", "a"])];
  const txs = [tx("1", "f1", "me", 300, ["a", "b"]), tx("2", "f2", "a", 100, ["me"], 2000)];
  const statsOf = (list: Transaction[]): StatsMap => Object.fromEntries(funds.map((f) => [f.id, statsFromTransactions(list.filter((t) => t.fundId === f.id), 1)]));
  const o = buildOverview(funds, statsOf(txs), "me");

  it("computes my net per fund and totals", () => {
    expect(o.funds[0].net).toBeCloseTo(200);
    expect(o.funds[1].net).toBeCloseTo(-50);
    expect(o.owedToMe).toBeCloseTo(200);
    expect(o.iOwe).toBeCloseTo(50);
    expect(o.net).toBeCloseTo(150);
    expect(o.spent).toBe(250); // same definition as the fund page (positive splits)
    expect(o.funds[0].count).toBe(1);
  });

  it("leaves out funds whose aggregate has not arrived", () => {
    expect(buildOverview(funds, { f2: statsOf(txs).f2 }, "me").funds.map((s) => s.fund.id)).toEqual(["f2"]);
  });

  it("nets people across funds", () => {
    const a = o.people.find((p) => p.userId === "a")!;
    expect(a.amount).toBeCloseTo(100 - 50); // a owes me 100 in f1, I owe a 50 in f2
    expect(o.people.find((p) => p.userId === "b")!.amount).toBeCloseTo(100);
  });

  it("orders recent by date and handles empty input", () => {
    expect(o.recent[0].id).toBe("2");
    expect(buildOverview([], {}, "me")).toMatchObject({ net: 0, funds: [], recent: [], people: [] });
    expect(buildOverview(funds, statsOf([]), "me").funds[0].settled).toBe(1);
  });
});
