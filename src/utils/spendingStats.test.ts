import { describe, expect, it } from "vitest";
import type { Transaction } from "@/types";
import { dailySeries, monthOverMonth, monthlySeries, spendByPayer } from "./spendingStats";

const NOW = new Date("2026-03-15T12:00:00");
const tx = (id: string, iso: string, amount: number, paidBy = "a"): Transaction => ({
  id, fundId: "f", description: id, amount, paidBy, createdAt: new Date(iso).getTime(),
  splits: [{ userId: paidBy, amount }, { userId: "z", amount: -amount }],
});

describe("spendingStats", () => {
  const list = [tx("1", "2026-03-15T09:00:00", 100), tx("2", "2026-03-14T09:00:00", 50, "b"), tx("3", "2026-02-10T09:00:00", 200), tx("4", "2025-12-01T09:00:00", 999)];

  it("buckets spending per day with zero fill", () => {
    const s = dailySeries(list, 3, NOW);
    expect(s.map((p) => p.value)).toEqual([0, 50, 100]);
  });

  it("buckets per month and ignores older data", () => {
    expect(monthlySeries(list, 3, NOW).map((p) => p.value)).toEqual([0, 200, 150]);
  });

  it("sums by payer", () => {
    expect(spendByPayer(list)[0]).toEqual({ userId: "a", amount: 1299 });
  });

  it("compares this month with last month", () => {
    const r = monthOverMonth(list, NOW);
    expect(r).toMatchObject({ current: 150, previous: 200 });
    expect(r.pct).toBeCloseTo(-25);
    expect(monthOverMonth([tx("x", "2026-03-01T00:00:00", 10)], NOW).pct).toBeNull();
  });
});

import { insights, previousPeriod, spendByCategory } from "./spendingStats";

describe("category + insights", () => {
  const withCat = (t: Transaction, category?: string): Transaction => ({ ...t, category });
  const list = [withCat(tx("1", "2026-03-15T09:00:00", 100), "food"), withCat(tx("2", "2026-03-15T10:00:00", 300), "food"), tx("3", "2026-03-10T09:00:00", 50)];

  it("groups by category with an 'other' bucket", () => {
    expect(spendByCategory(list)).toEqual([{ id: "food", amount: 400, count: 2 }, { id: "other", amount: 50, count: 1 }]);
  });
  it("finds biggest expense, busiest day and per-person share", () => {
    const i = insights(list, 3);
    expect(i.biggest?.id).toBe("2");
    expect(i.busiestDay).toEqual({ label: "15/03/2026", count: 2 });
    expect(i.perPerson).toBeCloseTo(150);
    expect(insights([], 0)).toEqual({ biggest: null, busiestDay: null, perPerson: 0 });
  });
  it("previous period is the window before", () => {
    const prev = previousPeriod(list, 3, new Date("2026-03-15T12:00:00"));
    expect(prev.map((p) => p.value)).toEqual([50, 0, 0]); // Mar 10-12
    expect(previousPeriod(list, 6, new Date("2026-03-15T12:00:00")).map((p) => p.value).reduce((a, b) => a + b, 0)).toBe(0); // Mar 4-9
  });
});
