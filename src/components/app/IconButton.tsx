import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { feedback } from "@/utils/feedback";

/** Circular icon button (back, more, filter...) - the signature control of the design. */
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "soft" | "card" | "ink" }>(
  ({ className, tone = "card", onClick, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      className={cn(
        "press grid h-11 w-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:h-5 [&_svg]:w-5",
        tone === "card" && "bg-card text-foreground shadow-soft",
        tone === "soft" && "bg-secondary text-foreground",
        tone === "ink" && "bg-foreground text-background",
        className,
      )}
      onClick={(e) => { feedback.tap(); onClick?.(e); }}
      {...props}
    />
  ),
);
IconButton.displayName = "IconButton";
