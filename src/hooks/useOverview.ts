import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";
import { loadFundStats, readFundStatsFromCache } from "@/firebase/fundStatsService";
import type { FundStats, StatsMap } from "@/utils/fundStats";
import { buildOverview } from "@/utils/overview";
import { readStatsCache, writeStatsCache } from "@/utils/statsCache";

const same = (a?: FundStats, b?: FundStats) => !!a && !!b && a.updatedAt === b.updatedAt && a.count === b.count && a.spent === b.spent;

/**
 * Cross-fund numbers for the home dashboard, stale-while-revalidate over three layers:
 * localStorage copy (instant, synchronous) -> Firestore on-disk cache -> server (self-healing aggregates).
 * Never blocks the fund list; the numbers fill in as soon as any layer has them.
 */
export function useOverview() {
  const { funds, currentUser, hasInitiallyLoaded } = useApp();
  const uid = currentUser?.id;
  const key = funds.map((f) => f.id).sort().join(",");
  const local = useMemo(() => (uid ? readStatsCache(uid) : {}), [uid]);
  const [fresh, setFresh] = useState<StatsMap>({});
  const freshRef = useRef<StatsMap>({});

  useEffect(() => {
    if (!hasInitiallyLoaded || !key || !uid) return;
    let cancelled = false;
    const ids = key.split(",");
    const merge = (next: StatsMap) => {
      const prev = freshRef.current;
      if (Object.keys(next).every((id) => same(prev[id], next[id]))) return;
      freshRef.current = { ...prev, ...next };
      if (!cancelled) setFresh(freshRef.current);
    };
    const run = async () => {
      merge(await readFundStatsFromCache(ids));
      const server = await loadFundStats(ids, (id, s) => { merge({ [id]: s }); writeStatsCache(uid, { ...local, ...freshRef.current }); });
      merge(server);
      writeStatsCache(uid, { ...local, ...freshRef.current });
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const go = () => { run().catch((e) => console.error("overview:", e)); };
    const id = ric ? ric(go, { timeout: 300 }) : window.setTimeout(go, 50);
    return () => { cancelled = true; if (!ric) clearTimeout(id); };
  }, [key, uid, hasInitiallyLoaded, local]);

  const overview = useMemo(() => {
    if (!uid || !key) return null;
    const stats = { ...local, ...fresh };
    return funds.some((f) => stats[f.id]) ? buildOverview(funds, stats, uid) : null;
  }, [funds, uid, key, local, fresh]);
  return { loading: !!key && !overview, overview };
}
