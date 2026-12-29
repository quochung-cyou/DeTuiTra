import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { getTransactionsForFunds } from "@/firebase/transactionService";
import { buildOverview } from "@/utils/overview";
import type { Transaction } from "@/types";

/**
 * Cross-fund numbers for the home dashboard. Fetched once per set of funds, after the first paint
 * (idle), so it never competes with the fund list for the critical path.
 */
export function useOverview() {
  const { funds, currentUser, hasInitiallyLoaded } = useApp();
  const [all, setAll] = useState<{ key: string; txs: Transaction[] } | null>(null);
  const key = funds.map((f) => f.id).sort().join(",");

  useEffect(() => {
    if (!hasInitiallyLoaded || !key) return;
    let cancelled = false;
    const run = () => getTransactionsForFunds(key.split(",")).then((txs) => !cancelled && setAll({ key, txs })).catch((e) => console.error("overview:", e));
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const id = ric ? ric(run, { timeout: 1500 }) : window.setTimeout(run, 400);
    return () => { cancelled = true; if (!ric) clearTimeout(id); };
  }, [key, hasInitiallyLoaded]);

  const data = useMemo(() => (all && all.key === key && currentUser ? { overview: buildOverview(funds, all.txs, currentUser.id), transactions: all.txs } : null), [all, key, funds, currentUser]);
  return { loading: !!key && !data, overview: data?.overview ?? null, transactions: data?.transactions ?? [] };
}
