import type { ReactNode } from "react";
import { Coin, Sparkle } from "@/components/art";

/** Friendly empty state with a floating coin illustration. */
export function EmptyState({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
      <div className="relative mx-auto mb-4 grid h-28 w-28 place-items-center rounded-full bg-tint-yellow/50">
        <Coin size={68} className="fx-bob" />
        <Sparkle size={16} className="fx-sparkle absolute right-1 top-3 text-amber-400 [--d:3.2s]" />
        <Sparkle size={11} className="fx-sparkle absolute bottom-4 left-1 text-amber-400 [--d:4.1s]" />
      </div>
      <p className="text-[17px] font-semibold">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-[28ch] text-sm text-muted-foreground">{hint}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
