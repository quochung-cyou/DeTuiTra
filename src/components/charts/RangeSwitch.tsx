import { cn } from "@/lib/utils";

export const RANGES = [
  { key: "7", label: "7 ngày" },
  { key: "30", label: "30 ngày" },
  { key: "6m", label: "6 tháng" },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];

/** Segmented pill switch (7 ngày / 30 ngày / 6 tháng). */
export function RangeSwitch({ value, onChange }: { value: RangeKey; onChange: (k: RangeKey) => void }) {
  return (
    <div className="flex gap-1 rounded-full bg-secondary p-1" role="tablist" aria-label="Khoảng thời gian">
      {RANGES.map((r) => (
        <button key={r.key} role="tab" aria-selected={value === r.key} onClick={() => onChange(r.key)} className={cn("press whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", value === r.key ? "bg-foreground text-background" : "text-muted-foreground")}>
          {r.label}
        </button>
      ))}
    </div>
  );
}
