import { useState } from "react";
import type { SplitMode } from "@/components/transactions/SplitSection/index";

const KEY = "detuitra.splitMode";

/**
 * even: type the total, untick who is not in. custom: set each person by hand.
 * The last choice is remembered across sessions, so people who always split by hand don't switch every time.
 * `note` is the description prefix custom mode asks for when amounts were typed in several currencies.
 */
export function useSplitMode(hasAmounts: boolean) {
  const [mode, setMode] = useState<SplitMode>(() => (hasAmounts || localStorage.getItem(KEY) === "custom" ? "custom" : "even"));
  const [note, setNote] = useState("");
  const change = (next: SplitMode) => { setMode(next); localStorage.setItem(KEY, next); };
  const reset = () => { setNote(""); setMode("even"); };
  return { mode, note, setNote, setMode, change, reset };
}
