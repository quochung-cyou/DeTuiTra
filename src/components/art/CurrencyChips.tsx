import { cn } from "@/lib/utils";

const CHIPS = [
  { s: "₫", bg: "from-[#FF8A4C] to-[#F0541E]", rot: "-rotate-12" },
  { s: "$", bg: "from-[#4F6BFF] to-[#2037D9]", rot: "rotate-6" },
  { s: "€", bg: "from-[#7ED957] to-[#3FA52A]", rot: "-rotate-3" },
] as const;

/** Trio of glossy currency tiles (like the € $ C$ chips in the reference). Decorative. */
export function CurrencyChips({ className, size = 44 }: { className?: string; size?: number }) {
  return (
    <div className={cn("flex items-center -space-x-2", className)} aria-hidden>
      {CHIPS.map((c) => (
        <div
          key={c.s}
          style={{ width: size, height: size, fontSize: size * 0.5 }}
          className={cn("grid place-items-center rounded-[28%] bg-gradient-to-br font-bold text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,.45),0_8px_16px_-6px_rgba(0,0,0,.35)] ring-2 ring-white/70", c.bg, c.rot)}
        >
          {c.s}
        </div>
      ))}
    </div>
  );
}
