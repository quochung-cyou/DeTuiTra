import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  /** length of the rendered text (digits, separators, currency sign): drives the font size */
  chars: number;
  /** largest font size in px, used whenever the text fits */
  max: number;
  /** never go below this (px); the text is clipped with an ellipsis past that point */
  min?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Single-line text that shrinks to fit its container instead of overflowing it (big money amounts,
 * donut centres). Pure CSS: the wrapper is a size container and the font-size is derived from its width.
 */
export function FitText({ chars, max, min = 12, className, children }: Props) {
  const px = Math.max(1, chars) * 0.6; // average glyph width ~0.6em for tabular digits
  return (
    <span className="cq block w-full min-w-0 max-w-full">
      <span className={cn("block overflow-hidden text-ellipsis whitespace-nowrap", className)} style={{ fontSize: `clamp(${min}px, calc(100cqw / ${px}), ${max}px)` }}>
        {children}
      </span>
    </span>
  );
}
