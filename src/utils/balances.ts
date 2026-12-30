import type { Transaction } from "@/types";

/** Net balance per person in one fund: sum of every split (positive = is owed, negative = owes). */
export function balancesForFund(transactions: Transaction[], fundId: string): { userId: string; amount: number }[] {
  const totals: Record<string, number> = {};
  for (const t of transactions) {
    if (t.fundId !== fundId) continue;
    for (const s of t.splits) totals[s.userId] = (totals[s.userId] ?? 0) + s.amount;
  }
  return Object.entries(totals).map(([userId, amount]) => ({ userId, amount }));
}
