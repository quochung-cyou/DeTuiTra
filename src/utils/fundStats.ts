import { format } from "date-fns";
import type { Transaction } from "@/types";
import { calculateTransactionAmount } from "./transactionUtils";

/** Bump when the shape changes: older docs are rebuilt from the transactions. */
export const STATS_VERSION = 1;

export interface LastTx {
  id: string;
  description: string;
  paidBy: string;
  /** spent-definition amount (sum of positive splits) */
  amount: number;
  /** bucket date in ms */
  at: number;
  category?: string;
  fundId: string;
}

export interface CategoryTotal {
  amount: number;
  count: number;
}

/** The numeric part of the aggregate: everything here can be moved with increments. */
export interface StatsDelta {
  count: number;
  spent: number;
  balances: Record<string, number>;
  byMonth: Record<string, number>;
  byDay: Record<string, number>;
  byCategory: Record<string, CategoryTotal>;
  byPayer: Record<string, number>;
}

/** `fundStats/{fundId}`: a per-fund aggregate maintained with every transaction write. */
export interface FundStats extends StatsDelta {
  v: typeof STATS_VERSION;
  lastTx?: LastTx;
  updatedAt: number;
}

export type StatsMap = Record<string, FundStats>;

const EPS = 1e-9;
export const bucketTime = (t: Pick<Transaction, "date" | "createdAt">): number => t.date ?? t.createdAt;
export const dayKey = (ms: number): string => format(ms, "yyyy-MM-dd");
export const monthKey = (ms: number): string => format(ms, "yyyy-MM");

export const emptyDelta = (): StatsDelta => ({ count: 0, spent: 0, balances: {}, byMonth: {}, byDay: {}, byCategory: {}, byPayer: {} });
export const emptyStats = (now = Date.now()): FundStats => ({ v: STATS_VERSION, ...emptyDelta(), updatedAt: now });

const add = (m: Record<string, number>, k: string, n: number): void => { m[k] = (m[k] ?? 0) + n; };

/** What one transaction contributes to its fund's aggregate (`sign` -1 reverses it). */
export function deltaOf(t: Transaction, sign: 1 | -1 = 1): StatsDelta {
  const d = emptyDelta();
  const amount = calculateTransactionAmount(t) * sign;
  const at = bucketTime(t);
  d.count = sign;
  d.spent = amount;
  for (const s of t.splits) add(d.balances, s.userId, s.amount * sign);
  add(d.byMonth, monthKey(at), amount);
  add(d.byDay, dayKey(at), amount);
  add(d.byPayer, t.paidBy, amount);
  const cat = t.category || "other";
  d.byCategory[cat] = { amount, count: sign };
  return d;
}

const sumMaps = (a: Record<string, number>, b: Record<string, number>): Record<string, number> => {
  const out = { ...a };
  for (const k in b) out[k] = (out[k] ?? 0) + b[k];
  return out;
};

/** Combine two deltas (used by "update" = reverse(old) + apply(new)). */
export function mergeDelta(a: StatsDelta, b: StatsDelta): StatsDelta {
  const byCategory: Record<string, CategoryTotal> = { ...a.byCategory };
  for (const k in b.byCategory) {
    const cur = byCategory[k];
    byCategory[k] = cur ? { amount: cur.amount + b.byCategory[k].amount, count: cur.count + b.byCategory[k].count } : { ...b.byCategory[k] };
  }
  return {
    count: a.count + b.count,
    spent: a.spent + b.spent,
    balances: sumMaps(a.balances, b.balances),
    byMonth: sumMaps(a.byMonth, b.byMonth),
    byDay: sumMaps(a.byDay, b.byDay),
    byCategory,
    byPayer: sumMaps(a.byPayer, b.byPayer),
  };
}

const prune = (m: Record<string, number>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const k in m) if (Math.abs(m[k]) > EPS) out[k] = m[k];
  return out;
};

/** Apply a delta to an aggregate in memory (what Firestore `increment` does on the server). */
export function applyDelta(stats: FundStats, delta: StatsDelta, now = Date.now()): FundStats {
  const merged = mergeDelta(stats, delta);
  const byCategory: Record<string, CategoryTotal> = {};
  for (const k in merged.byCategory) if (merged.byCategory[k].count !== 0 || Math.abs(merged.byCategory[k].amount) > EPS) byCategory[k] = merged.byCategory[k];
  return { ...stats, ...merged, balances: prune(merged.balances), byMonth: prune(merged.byMonth), byDay: prune(merged.byDay), byPayer: prune(merged.byPayer), byCategory, updatedAt: now };
}

export const toLastTx = (t: Transaction): LastTx => ({
  id: t.id, description: t.description, paidBy: t.paidBy, amount: calculateTransactionAmount(t), at: bucketTime(t), fundId: t.fundId,
  ...(t.category ? { category: t.category } : {}),
});

/** Full rebuild from a fund's transactions (migration + self-healing). */
export function statsFromTransactions(transactions: Transaction[], now = Date.now()): FundStats {
  let stats = emptyStats(now);
  let last: Transaction | undefined;
  for (const t of transactions) {
    stats = applyDelta(stats, deltaOf(t), now);
    if (!last || bucketTime(t) > bucketTime(last)) last = t;
  }
  return last ? { ...stats, lastTx: toLastTx(last) } : stats;
}

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const numMap = (x: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (isNum(v)) out[k] = v;
  return out;
};

/** Validate raw Firestore/localStorage data; null when missing or from another version. */
export function parseStats(raw: unknown): FundStats | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.v !== STATS_VERSION || !isNum(r.count) || !isNum(r.spent)) return null;
  const byCategory: Record<string, CategoryTotal> = {};
  if (r.byCategory && typeof r.byCategory === "object") {
    for (const [k, v] of Object.entries(r.byCategory)) {
      const c = v as Partial<CategoryTotal> | null;
      if (c && isNum(c.amount) && isNum(c.count)) byCategory[k] = { amount: c.amount, count: c.count };
    }
  }
  const lt = r.lastTx as Partial<LastTx> | undefined;
  const lastTx = lt && typeof lt.id === "string" && isNum(lt.at) && typeof lt.fundId === "string"
    ? ({ id: lt.id, description: String(lt.description ?? ""), paidBy: String(lt.paidBy ?? ""), amount: isNum(lt.amount) ? lt.amount : 0, at: lt.at, fundId: lt.fundId, ...(typeof lt.category === "string" ? { category: lt.category } : {}) } as LastTx)
    : undefined;
  return {
    v: STATS_VERSION, count: r.count, spent: r.spent, balances: numMap(r.balances), byMonth: numMap(r.byMonth), byDay: numMap(r.byDay),
    byCategory, byPayer: numMap(r.byPayer), ...(lastTx ? { lastTx } : {}), updatedAt: isNum(r.updatedAt) ? r.updatedAt : 0,
  };
}
