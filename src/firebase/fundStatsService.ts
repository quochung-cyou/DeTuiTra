import { getCountFromServer, getDoc, getDocFromCache, query, setDoc, where, collection } from "firebase/firestore";
import { db } from "./config";
import { fundStatsRef } from "./fundStatsWrite";
import { getFundTransactions } from "./transactionService";
import { parseStats, statsFromTransactions, type FundStats, type StatsMap } from "@/utils/fundStats";

/** Re-validate a fund's count against the server at most this often (per session). */
const VALIDATE_EVERY_MS = 10 * 60 * 1000;
const validatedAt = new Map<string, number>();

/** Whatever Firestore already has on disk/in memory: no network, never throws. */
export async function readFundStatsFromCache(fundIds: string[]): Promise<StatsMap> {
  const out: StatsMap = {};
  await Promise.all(fundIds.map(async (id) => {
    try {
      const s = parseStats((await getDocFromCache(fundStatsRef(id))).data());
      if (s) out[id] = s;
    } catch { /* not cached */ }
  }));
  return out;
}

/** Rebuild one fund's aggregate from its transactions and write it back (best effort). */
async function rebuild(fundId: string): Promise<FundStats> {
  const stats = statsFromTransactions(await getFundTransactions(fundId));
  try {
    await setDoc(fundStatsRef(fundId), stats); // full replace, not merge: drops stale keys
  } catch (e) {
    console.warn("fundStats: could not persist rebuilt aggregate", e);
  }
  validatedAt.set(fundId, Date.now());
  return stats;
}

async function serverCount(fundId: string): Promise<number> {
  return (await getCountFromServer(query(collection(db, "transactions"), where("fundId", "==", fundId)))).data().count;
}

/**
 * Aggregates for several funds. Missing / old-version / lastTx-less docs are rebuilt (this is also the
 * one-time migration of legacy funds). Docs that look fine are returned straight away and validated in the
 * background against the server transaction count; a mismatch rebuilds and reports through `onRepair`.
 */
export async function loadFundStats(fundIds: string[], onRepair?: (fundId: string, stats: FundStats) => void): Promise<StatsMap> {
  const out: StatsMap = {};
  await Promise.all(fundIds.map(async (id) => {
    let s: FundStats | null = null;
    try { s = parseStats((await getDoc(fundStatsRef(id))).data()); } catch (e) { console.warn("fundStats read failed", e); }
    if (!s || (s.count > 0 && !s.lastTx)) {
      try { s = await rebuild(id); } catch (e) { console.warn("fundStats rebuild failed", e); }
    }
    if (s) out[id] = s;
  }));

  const stale = fundIds.filter((id) => out[id] && Date.now() - (validatedAt.get(id) ?? 0) > VALIDATE_EVERY_MS);
  void Promise.all(stale.map(async (id) => {
    try {
      const n = await serverCount(id);
      validatedAt.set(id, Date.now());
      if (n === out[id].count) return;
      // maybe a write landed meanwhile: re-read before declaring the aggregate wrong
      const fresh = parseStats((await getDoc(fundStatsRef(id))).data());
      if (fresh && fresh.count === n) { onRepair?.(id, fresh); return; }
      onRepair?.(id, await rebuild(id));
    } catch (e) { console.warn("fundStats validation failed", e); }
  }));
  return out;
}
