import { addMonths, endOfMonth, format, startOfDay, startOfMonth, subDays } from "date-fns";
import type { Transaction } from "@/types";
import { calculateTransactionAmount } from "./transactionUtils";

export interface Point {
  label: string;
  value: number;
  /** full date (for tooltips) */
  at: Date;
}

const when = (t: Transaction) => new Date(t.date ?? t.createdAt);

/** Spending per day for the last `days` days (zeros included, oldest first). */
export function dailySeries(transactions: Transaction[], days: number, now = new Date()): Point[] {
  const start = startOfDay(subDays(now, days - 1));
  const buckets = new Map<string, number>();
  for (const t of transactions) {
    const d = when(t);
    if (d < start || d > now) continue;
    const k = format(d, "yyyy-MM-dd");
    buckets.set(k, (buckets.get(k) ?? 0) + calculateTransactionAmount(t));
  }
  return Array.from({ length: days }, (_, i) => {
    const at = startOfDay(subDays(now, days - 1 - i));
    return { at, label: format(at, "dd/MM"), value: buckets.get(format(at, "yyyy-MM-dd")) ?? 0 };
  });
}

/** Spending per calendar month for the last `months` months (oldest first). */
export function monthlySeries(transactions: Transaction[], months: number, now = new Date()): Point[] {
  const first = startOfMonth(addMonths(now, -(months - 1)));
  const buckets = new Map<string, number>();
  for (const t of transactions) {
    const d = when(t);
    if (d < first || d > endOfMonth(now)) continue;
    const k = format(d, "yyyy-MM");
    buckets.set(k, (buckets.get(k) ?? 0) + calculateTransactionAmount(t));
  }
  return Array.from({ length: months }, (_, i) => {
    const at = startOfMonth(addMonths(first, i));
    return { at, label: `T${format(at, "M")}`, value: buckets.get(format(at, "yyyy-MM")) ?? 0 };
  });
}

/** Total paid per payer, biggest first. */
export function spendByPayer(transactions: Transaction[]): { userId: string; amount: number }[] {
  const m = new Map<string, number>();
  for (const t of transactions) m.set(t.paidBy, (m.get(t.paidBy) ?? 0) + calculateTransactionAmount(t));
  return [...m].map(([userId, amount]) => ({ userId, amount })).sort((a, b) => b.amount - a.amount);
}

/** This calendar month vs last month. `pct` is null when there is no previous month to compare to. */
export function monthOverMonth(transactions: Transaction[], now = new Date()): { current: number; previous: number; pct: number | null } {
  const [prev, cur] = monthlySeries(transactions, 2, now);
  return { current: cur.value, previous: prev.value, pct: prev.value > 0 ? ((cur.value - prev.value) / prev.value) * 100 : null };
}

/** Spending per category (uncategorised -> "other"), biggest first. */
export function spendByCategory(transactions: Transaction[]): { id: string; amount: number; count: number }[] {
  const m = new Map<string, { amount: number; count: number }>();
  for (const t of transactions) {
    const id = t.category || "other";
    const cur = m.get(id) ?? { amount: 0, count: 0 };
    m.set(id, { amount: cur.amount + calculateTransactionAmount(t), count: cur.count + 1 });
  }
  return [...m].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.amount - a.amount);
}

export interface Insights {
  biggest: Transaction | null;
  busiestDay: { label: string; count: number } | null;
  perPerson: number;
}

/** Small "did you know" numbers for the stats tab. */
export function insights(transactions: Transaction[], memberCount: number): Insights {
  let biggest: Transaction | null = null;
  const days = new Map<string, number>();
  let total = 0;
  for (const t of transactions) {
    const a = calculateTransactionAmount(t);
    total += a;
    if (!biggest || a > calculateTransactionAmount(biggest)) biggest = t;
    const k = format(when(t), "dd/MM/yyyy");
    days.set(k, (days.get(k) ?? 0) + 1);
  }
  const top = [...days].sort((a, b) => b[1] - a[1])[0];
  return { biggest, busiestDay: top ? { label: top[0], count: top[1] } : null, perPerson: memberCount > 0 ? total / memberCount : 0 };
}

/** Same-length series for the period right before `series` (dashed comparison line). */
export function previousPeriod(transactions: Transaction[], days: number, now = new Date()): Point[] {
  return dailySeries(transactions, days, subDays(now, days));
}
