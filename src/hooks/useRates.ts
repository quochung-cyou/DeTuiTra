import { useEffect, useSyncExternalStore } from "react";

/** Exchange rates to VND, shared by the whole app: one fetch per currency, cached, with hand-typed overrides. */
export interface ExchangeRate {
  /** VND per 1 unit of the currency; null while loading, or when it could not be fetched and none was typed */
  value: number | null;
  isLoading: boolean;
  /** the live rate could not be fetched (and no manual rate is set) */
  failed: boolean;
  /** the value comes from the user, not from the live feed */
  manual: boolean;
  /** the live rate, for showing next to a manual one */
  live: number | null;
  setManual: (value: number | null) => void;
}

interface Entry { live: number | null; loading: boolean; failed: boolean; at: number; manual: number | null }

const TTL = 10 * 60 * 1000;
const RETRY = 30 * 1000;
const store = new Map<string, Entry>();
const listeners = new Set<() => void>();
let version = 0;
const emit = () => { version++; listeners.forEach((l) => l()); };
const read = (code: string): Entry => store.get(code) ?? { live: null, loading: false, failed: false, at: 0, manual: null };
const write = (code: string, patch: Partial<Entry>) => { store.set(code, { ...read(code), ...patch }); emit(); };

function ensure(code: string) {
  if (code === "VND") return;
  const e = read(code);
  const fresh = e.live !== null && Date.now() - e.at < TTL;
  if (e.loading || fresh || (e.failed && Date.now() - e.at < RETRY)) return;
  write(code, { loading: true });
  fetch(`https://hexarate.paikama.co/api/rates/latest/${code}?target=VND`)
    .then((r) => { if (!r.ok) throw new Error("rate request failed"); return r.json(); })
    .then((d: { status_code: number; data?: { mid: number } }) => {
      if (d.status_code === 200 && d.data && d.data.mid > 0) write(code, { live: d.data.mid, loading: false, failed: false, at: Date.now() });
      else throw new Error("invalid rate");
    })
    .catch(() => write(code, { loading: false, failed: true, at: Date.now() }));
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

function toRate(code: string): ExchangeRate {
  if (code === "VND") return { value: 1, isLoading: false, failed: false, manual: false, live: 1, setManual: () => {} };
  const e = read(code);
  const value = e.manual ?? e.live;
  const failed = value === null && e.failed;
  return {
    value, live: e.live, manual: e.manual !== null, failed, isLoading: value === null && !failed,
    setManual: (v) => write(code, { manual: v && v > 0 ? v : null }),
  };
}

/** Rates for several currencies at once (custom split rows can each use their own currency). */
export function useRates(codes: string[]): (code: string) => ExchangeRate {
  useSyncExternalStore(subscribe, () => version);
  const key = [...new Set(codes)].sort().join(",");
  useEffect(() => { key.split(",").filter(Boolean).forEach(ensure); }, [key]);
  return toRate;
}
