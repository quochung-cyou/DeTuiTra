import { formatVND } from "./format";
import { useHideAmounts } from "@/hooks/useHideAmounts";

/** A VND amount that respects the global "hide amounts" switch. */
export function Amount({ value, sign }: { value: number; sign?: boolean }) {
  const { hidden } = useHideAmounts();
  if (hidden) return <span aria-label="Số tiền đã ẩn">••••••</span>;
  const prefix = sign ? (value > 0.5 ? "+" : value < -0.5 ? "−" : "") : "";
  return <>{prefix}{formatVND(sign ? Math.abs(value) : value)}</>;
}
