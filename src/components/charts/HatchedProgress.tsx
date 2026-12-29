import { cn } from "@/lib/utils";

/** Progress bar whose remaining part is diagonally hatched (the striped bars in the references). */
export function HatchedProgress({ value, className, tone = "primary" }: { value: number; className?: string; tone?: "primary" | "green" | "coral" }) {
  const pct = Math.max(0, Math.min(100, value));
  const fill = tone === "green" ? "from-[#8EDC5A] to-[#34B35A]" : tone === "coral" ? "from-[#FF9D7A] to-[#F0541E]" : "from-[#8B5CF6] to-primary";
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-3 w-full overflow-hidden rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--foreground)/.09)_0_2px,transparent_2px_6px)] bg-secondary/60", className)}
    >
      <div className={cn("h-full rounded-full bg-gradient-to-r transition-[width] duration-500", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}
