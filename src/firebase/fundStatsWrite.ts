import { db } from "./config";
import { deleteField, doc, increment, type DocumentData, type DocumentReference, type WriteBatch } from "firebase/firestore";
import { toLastTx, type StatsDelta } from "@/utils/fundStats";
import type { Transaction } from "@/types";

export const FUND_STATS_COLLECTION = "fundStats";
export const fundStatsRef = (fundId: string): DocumentReference => doc(db, FUND_STATS_COLLECTION, fundId);

/** Turn every non-zero numeric leaf into `increment(n)` so concurrent writers never overwrite each other. */
function toIncrements(value: unknown): unknown {
  if (typeof value === "number") return value === 0 ? undefined : increment(value);
  if (!value || typeof value !== "object") return undefined;
  const out: DocumentData = {};
  for (const [k, v] of Object.entries(value)) {
    const inc = toIncrements(v);
    if (inc !== undefined) out[k] = inc;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Queue the aggregate update for a transaction write into the SAME batch (atomic with it).
 * `v` is deliberately not written here: a doc that only ever saw increments (legacy fund) has no `v`, so the
 * self-healing loader rebuilds it from the transactions the first time it is read.
 */
export function stageStatsUpdate(batch: WriteBatch, fundId: string, delta: StatsDelta, lastTx?: Transaction | "clear"): void {
  const data: DocumentData = { ...((toIncrements(delta) as DocumentData | undefined) ?? {}), updatedAt: Date.now() };
  if (lastTx === "clear") data.lastTx = deleteField();
  else if (lastTx) data.lastTx = toLastTx(lastTx);
  batch.set(fundStatsRef(fundId), data, { merge: true });
}
