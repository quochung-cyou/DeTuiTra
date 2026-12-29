import { cn } from "@/lib/utils";

const label = (n: number) => (n >= 1000000 ? `${n / 1000000}M` : n >= 1000 ? `${n / 1000}K` : String(n));

interface Props {
  value: number;
  onChange: (next: number) => void;
  tone: "debt" | "credit" | "neutral";
  /** amounts that a chip adds (depends on the currency) */
  steps: number[];
  /** "+000" only makes sense for VND-sized numbers */
  zeros: boolean;
}

/** Tap-to-build amount: every chip ADDS to the current number. "Xóa" stays outside, on the left, so it never scrolls away. */
export function AmountChips({ value, onChange, tone, steps, zeros }: Props) {
  const chip = cn("press shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-40", tone === "debt" ? "bg-destructive/10 text-destructive" : tone === "credit" ? "bg-success/10 text-success" : "bg-secondary text-foreground/80");
  const round = (n: number) => Math.round(n * 100) / 100;
  return (
    <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="Nút bấm số tiền nhanh">
      <button type="button" className="press shrink-0 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground disabled:opacity-40" onClick={() => onChange(0)} disabled={value === 0}>Xóa</button>
      <div className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1">
        {steps.map((n) => <button key={n} type="button" className={chip} onClick={() => onChange(round(value + n))}>+{label(n)}</button>)}
        {zeros && <button type="button" className={chip} onClick={() => onChange(value * 1000)} disabled={value === 0} aria-label="Nhân 1000">+000</button>}
        <button type="button" className={chip} onClick={() => onChange(Math.max(0, round(value - steps[0])))} disabled={value === 0}>−{label(steps[0])}</button>
      </div>
    </div>
  );
}
