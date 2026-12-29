import { CATEGORIES } from "@/utils/categories";
import { cn } from "@/lib/utils";

interface Props {
  value?: string;
  onChange: (id: string | undefined) => void;
  /** category inferred from the description, shown as a hint until the user picks one */
  suggested?: string;
}

/** Horizontal chip row. Tap a chip to pick it, tap again to clear. */
export function CategoryPicker({ value, onChange, suggested }: Props) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-muted-foreground">Danh mục</p>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Danh mục">
        {CATEGORIES.map((c) => {
          const on = value === c.id;
          const hint = !value && suggested === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(on ? undefined : c.id)}
              className={cn("press inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/40", on ? "bg-foreground text-background" : hint ? "bg-primary/10 text-primary ring-1 ring-primary/30" : "bg-secondary text-foreground/80")}
            >
              <span aria-hidden>{c.emoji}</span>{c.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
