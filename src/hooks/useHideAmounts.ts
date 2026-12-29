import { useSyncExternalStore } from "react";

const KEY = "dtt:hide-amounts";
const listeners = new Set<() => void>();
const read = () => localStorage.getItem(KEY) === "1";

/** Privacy switch (the eye icon in the references): masks money on the home screen. Persisted, shared across components. */
export function useHideAmounts() {
  const hidden = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    read,
    () => false,
  );
  const toggle = () => {
    localStorage.setItem(KEY, read() ? "0" : "1");
    listeners.forEach((l) => l());
  };
  return { hidden, toggle };
}
