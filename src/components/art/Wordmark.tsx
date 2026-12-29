import { cn } from "@/lib/utils";

/** Text whose letters rise in one by one (staggered CSS animation, compositor-only). */
export function Wordmark({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("inline-block", className)} aria-label={text}>
      {[...text].map((ch, i) => (
        <span key={i} aria-hidden className="letter-in" style={{ "--i": i } as React.CSSProperties}>
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </span>
  );
}
