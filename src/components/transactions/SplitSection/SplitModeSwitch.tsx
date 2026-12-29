import { cn } from "@/lib/utils";

export type SplitMode = "even" | "custom";

const OPTIONS: { id: SplitMode; title: string; hint: string }[] = [
  { id: "even", title: "Chia đều", hint: "Nhập tổng tiền, app tự chia. Bỏ tick người không tham gia." },
  { id: "custom", title: "Tùy chỉnh", hint: "Nhập số tiền của từng người, app tự cộng ra tổng." },
];

/** First decision of a new transaction: how is it split? Everything below adapts to the answer. */
export function SplitModeSwitch({ value, onChange }: { value: SplitMode; onChange: (m: SplitMode) => void }) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">Cách chia</div>
      <div role="radiogroup" aria-label="Cách chia" className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1">
        {OPTIONS.map((o) => (
          <button
            key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
            className={cn("press rounded-full px-3 py-2 text-sm font-semibold transition-colors", value === o.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}
          >
            {o.title}
          </button>
        ))}
      </div>
      <p className="px-1 text-[13px] leading-snug text-muted-foreground">{OPTIONS.find((o) => o.id === value)!.hint}</p>
    </div>
  );
}
