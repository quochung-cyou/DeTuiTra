import { AmountChips } from "./AmountChips";

interface Props {
  /** who the buttons act on */
  name: string;
  /** their currency code */
  code: string;
  value: number;
  tone: "debt" | "credit";
  steps: number[];
  sets: number[];
  zeros: boolean;
  disabled: boolean;
  onChange: (n: number) => void;
}

/** One always-visible set of quick buttons, docked at the bottom of the form, acting on the selected person. */
export function AmountPad({ name, code, value, tone, steps, sets, zeros, disabled, onChange }: Props) {
  return (
    <div className="sticky bottom-0 z-10 -mx-2 max-h-[34vh] overflow-y-auto rounded-t-3xl border-t border-border bg-background/95 px-3 pb-2 pt-2 shadow-[0_-8px_20px_-12px_rgba(0,0,0,0.25)] backdrop-blur" aria-label="Bàn phím số tiền nhanh">
      <p className="mb-1.5 truncate text-xs text-muted-foreground">Bấm số cho <b className="text-foreground">{name}</b> ({code})</p>
      {disabled ? <p className="py-2 text-xs text-muted-foreground">Chờ có tỷ giá để nhập...</p> : <AmountChips wrap value={value} tone={tone} steps={steps} sets={sets} zeros={zeros} onChange={onChange} />}
    </div>
  );
}
