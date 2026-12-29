import type { FundStats, StatsMap } from "./fundStats";
import { parseStats } from "./fundStats";

const KEY = (uid: string) => `dtt:fundStats:v1:${uid}`;
/** The chart reads at most 2x90 days; keep a bit more so the local copy stays small. */
const KEEP_DAYS = 200;

function slim(s: FundStats): FundStats {
  const cutoff = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  return { ...s, byDay: Object.fromEntries(Object.entries(s.byDay).filter(([d]) => d >= cutoff)) };
}

/** Client cache layer: the stats map of this user from the last visit (synchronous, may be stale). */
export function readStatsCache(uid: string): StatsMap {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY(uid)) ?? "null") as Record<string, unknown> | null;
    const out: StatsMap = {};
    if (raw) for (const [id, v] of Object.entries(raw)) { const s = parseStats(v); if (s) out[id] = s; }
    return out;
  } catch {
    return {};
  }
}

export function writeStatsCache(uid: string, stats: StatsMap): void {
  try {
    localStorage.setItem(KEY(uid), JSON.stringify(Object.fromEntries(Object.entries(stats).map(([id, s]) => [id, slim(s)]))));
  } catch { /* quota / private mode: the cache is optional */ }
}
