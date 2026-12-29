import { cn } from "@/lib/utils";

const TINTS = ["bg-tint-yellow", "bg-tint-green", "bg-tint-pink", "bg-tint-blue", "bg-tint-violet", "bg-tint-peach"] as const;

/** Stable pastel tint per id so a fund always keeps its colour. */
export function tintFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}

/** Rounded-square tile with the fund's emoji on a pastel tint. */
export function FundIcon({ id, icon, className }: { id: string; icon?: string; className?: string }) {
  return (
    <div
      className={cn(
        "relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl text-2xl",
        "shadow-[inset_0_1.5px_0_rgba(255,255,255,.7),0_8px_16px_-8px_rgba(40,25,0,.35)]",
        tintFor(id),
        className,
      )}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/55 via-white/0 to-black/5" />
      <span className="relative drop-shadow-[0_2px_2px_rgba(0,0,0,.18)]">{icon || "💰"}</span>
    </div>
  );
}
