import type { Fund } from "@/types";
import type { LastTx, StatsMap } from "./fundStats";
import { suggestSettlements, settledRatio, type Balance, type Transfer } from "./settlements";
import { sumBuckets, type Buckets } from "./spendingStats";

export interface FundSummary {
  fund: Fund;
  /** my net position in this fund: + owed to me, - I owe */
  net: number;
  spent: number;
  count: number;
  /** 0..1, how much of the money spent has been squared away */
  settled: number;
  lastAt: number | null;
}

export interface PersonTotal {
  userId: string;
  /** + they owe me, - I owe them (sum across funds, using minimal transfers) */
  amount: number;
}

export interface Overview {
  funds: FundSummary[];
  owedToMe: number;
  iOwe: number;
  net: number;
  spent: number;
  people: PersonTotal[];
  recent: LastTx[];
  /** spending per day / month across all funds (feeds the home trend chart) */
  buckets: Buckets;
}

/**
 * Everything the home dashboard shows, derived from the per-fund aggregates (`fundStats`), never from raw
 * transactions. Funds whose aggregate has not arrived yet are left out (the UI shows them without numbers).
 */
export function buildOverview(funds: Fund[], stats: StatsMap, me: string): Overview {
  const people = new Map<string, number>();
  const summaries: FundSummary[] = [];
  const lasts: LastTx[] = [];
  const buckets: Buckets[] = [];

  for (const fund of funds) {
    const s = stats[fund.id];
    if (!s) continue;
    const balances: Balance[] = Object.entries(s.balances).filter(([id]) => fund.members.includes(id)).map(([userId, amount]) => ({ userId, amount }));
    const transfers: Transfer[] = suggestSettlements(balances);
    for (const tr of transfers) {
      if (tr.to === me) people.set(tr.from, (people.get(tr.from) ?? 0) + tr.amount);
      else if (tr.from === me) people.set(tr.to, (people.get(tr.to) ?? 0) - tr.amount);
    }
    if (s.lastTx) lasts.push(s.lastTx);
    buckets.push({ byDay: s.byDay, byMonth: s.byMonth });
    summaries.push({
      fund,
      net: balances.find((b) => b.userId === me)?.amount ?? 0,
      spent: s.spent,
      count: s.count,
      settled: settledRatio(balances, s.spent),
      lastAt: s.lastTx?.at ?? null,
    });
  }

  const owedToMe = summaries.reduce((a, f) => a + Math.max(0, f.net), 0);
  const iOwe = summaries.reduce((a, f) => a + Math.max(0, -f.net), 0);
  return {
    funds: summaries,
    owedToMe,
    iOwe,
    net: owedToMe - iOwe,
    spent: summaries.reduce((a, f) => a + f.spent, 0),
    people: [...people].map(([userId, amount]) => ({ userId, amount })).filter((p) => Math.abs(p.amount) > 0.5).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)),
    recent: lasts.sort((a, b) => b.at - a.at).slice(0, 6),
    buckets: sumBuckets(buckets),
  };
}
