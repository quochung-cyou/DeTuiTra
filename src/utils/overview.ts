import type { Fund, Transaction } from "@/types";
import { suggestSettlements, settledRatio, type Balance, type Transfer } from "./settlements";
import { calculateTransactionAmount } from "./transactionUtils";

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
  recent: Transaction[];
}

const when = (t: Transaction) => t.date ?? t.createdAt;

export function balancesOf(transactions: Transaction[]): Balance[] {
  const m = new Map<string, number>();
  for (const t of transactions) for (const s of t.splits) m.set(s.userId, (m.get(s.userId) ?? 0) + s.amount);
  return [...m].map(([userId, amount]) => ({ userId, amount }));
}

/** Everything the home dashboard shows, derived from all of my funds' transactions. */
export function buildOverview(funds: Fund[], transactions: Transaction[], me: string): Overview {
  const byFund = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const list = byFund.get(t.fundId);
    if (list) list.push(t);
    else byFund.set(t.fundId, [t]);
  }

  const people = new Map<string, number>();
  const summaries: FundSummary[] = funds.map((fund) => {
    const txs = byFund.get(fund.id) ?? [];
    const balances = balancesOf(txs).filter((b) => fund.members.includes(b.userId));
    const spent = txs.reduce((s, t) => s + calculateTransactionAmount(t), 0);
    const transfers: Transfer[] = suggestSettlements(balances);
    for (const tr of transfers) {
      if (tr.to === me) people.set(tr.from, (people.get(tr.from) ?? 0) + tr.amount);
      else if (tr.from === me) people.set(tr.to, (people.get(tr.to) ?? 0) - tr.amount);
    }
    return {
      fund,
      net: balances.find((b) => b.userId === me)?.amount ?? 0,
      spent,
      count: txs.length,
      settled: settledRatio(balances, spent),
      lastAt: txs.length ? Math.max(...txs.map(when)) : null,
    };
  });

  const owedToMe = summaries.reduce((s, f) => s + Math.max(0, f.net), 0);
  const iOwe = summaries.reduce((s, f) => s + Math.max(0, -f.net), 0);
  return {
    funds: summaries,
    owedToMe,
    iOwe,
    net: owedToMe - iOwe,
    spent: summaries.reduce((s, f) => s + f.spent, 0),
    people: [...people].map(([userId, amount]) => ({ userId, amount })).filter((p) => Math.abs(p.amount) > 0.5).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)),
    recent: [...transactions].sort((a, b) => when(b) - when(a)).slice(0, 6),
  };
}
