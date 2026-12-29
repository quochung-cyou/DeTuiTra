import { CustomSplit } from "./CustomSplit";
import { EvenSplit } from "./EvenSplit";
import type { SplitMode } from "./SplitModeSwitch";
import type { SplitSectionProps } from "./types";

export { SplitModeSwitch } from "./SplitModeSwitch";
export type { SplitMode } from "./SplitModeSwitch";

/** The people part of a transaction. The mode (even / custom) is chosen once, at the top of the form. */
export function SplitSection({ mode, ...props }: SplitSectionProps & { mode: SplitMode }) {
  return mode === "even" ? <EvenSplit {...props} /> : <CustomSplit {...props} />;
}
