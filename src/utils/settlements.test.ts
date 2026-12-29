import { describe, expect, it } from "vitest";
import { reminderMessage, settledRatio, suggestSettlements } from "./settlements";

const net = (transfers: ReturnType<typeof suggestSettlements>) => {
  const m: Record<string, number> = {};
  for (const t of transfers) {
    m[t.from] = (m[t.from] ?? 0) - t.amount;
    m[t.to] = (m[t.to] ?? 0) + t.amount;
  }
  return m;
};

describe("suggestSettlements", () => {
  it("returns nothing when everyone is even", () => {
    expect(suggestSettlements([{ userId: "a", amount: 0 }, { userId: "b", amount: 0.4 }])).toEqual([]);
  });

  it("settles a simple pair", () => {
    expect(suggestSettlements([{ userId: "a", amount: 100 }, { userId: "b", amount: -100 }])).toEqual([{ from: "b", to: "a", amount: 100 }]);
  });

  it("uses at most n-1 transfers and zeroes every balance", () => {
    const balances = [
      { userId: "a", amount: 300 },
      { userId: "b", amount: 150 },
      { userId: "c", amount: -120 },
      { userId: "d", amount: -200 },
      { userId: "e", amount: -130 },
    ];
    const t = suggestSettlements(balances);
    expect(t.length).toBeLessThanOrEqual(balances.length - 1);
    const result = net(t);
    for (const b of balances) expect(result[b.userId] ?? 0).toBeCloseTo(b.amount, 0);
  });

  it("lets a middle person pass through (A owes B, B owes C => A pays C)", () => {
    const t = suggestSettlements([{ userId: "A", amount: -50 }, { userId: "B", amount: 0 }, { userId: "C", amount: 50 }]);
    expect(t).toEqual([{ from: "A", to: "C", amount: 50 }]);
  });
});

describe("settledRatio", () => {
  it("is 1 with no spending or no debt, and drops with outstanding debt", () => {
    expect(settledRatio([], 0)).toBe(1);
    expect(settledRatio([{ userId: "a", amount: 0 }], 1000)).toBe(1);
    expect(settledRatio([{ userId: "a", amount: 250 }, { userId: "b", amount: -250 }], 1000)).toBeCloseTo(0.75);
  });
});

describe("reminderMessage", () => {
  it("names the debtor, fund and a formatted amount", () => {
    const m = reminderMessage("Lan", "Nhà trọ", 1250000);
    expect(m).toContain("Lan");
    expect(m).toContain('"Nhà trọ"');
    expect(m).toMatch(/1\.250\.000/);
  });
});
