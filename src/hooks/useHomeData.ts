import { useEffect } from "react";
import { useApp } from "@/context/AppContext";

/** Home side effects: load the profiles of everyone in my funds, and warm the fund page chunk while idle. */
export function useHomeData() {
  const { funds, hasInitiallyLoaded, loadUsers } = useApp();

  useEffect(() => {
    if (!hasInitiallyLoaded || funds.length === 0) return;
    const ids = [...new Set(funds.flatMap((f) => f.members).filter(Boolean))];
    if (ids.length) loadUsers(ids).catch((e) => console.error("Error loading users:", e));
  }, [funds, hasInitiallyLoaded, loadUsers]);

  useEffect(() => {
    if (!hasInitiallyLoaded || funds.length === 0) return;
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const run = () => { import("@/pages/FundDetails"); };
    const id = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 3000 }) : window.setTimeout(run, 1500);
    return () => { if (w.requestIdleCallback) w.cancelIdleCallback?.(id); else clearTimeout(id); };
  }, [hasInitiallyLoaded, funds.length]);
}
