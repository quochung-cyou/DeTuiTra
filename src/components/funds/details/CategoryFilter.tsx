import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types";
import { CATEGORIES } from "@/utils/categories";

interface Props {
  transactions: Transaction[];
  value?: string;
  onChange: (id: string | undefined) => void;
}

/** Filter chips for the categories that actually appear in this fund (active chip is black, like the references). */
export function CategoryFilter({ transactions, value, onChange }: Props) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of transactions) if (t.category) m.set(t.category, (m.get(t.category) ?? 0) + 1);
    return m;
  }, [transactions]);
  const present = CATEGORIES.filter((c) => counts.has(c.id));
  if (present.length === 0) return null;
  return (
    <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Lọc theo danh mục">
      {present.map((c) => {
        const on = value === c.id;
        return (
          <button key={c.id} onClick={() => onChange(on ? undefined : c.id)} aria-pressed={on} className={cn("press inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium", on ? "bg-foreground text-background" : "bg-card text-foreground/80 shadow-soft")}>
            <span aria-hidden>{c.emoji}</span>{c.label}<span className={cn("num", on ? "text-background/60" : "text-muted-foreground")}>{counts.get(c.id)}</span>
          </button>
        );
      })}
    </div>
  );
}
