import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { feedback } from "@/utils/feedback";

/** Tappable grey row used in menus / settings. */
export const ListRow = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; label: string; hint?: string; danger?: boolean; trailing?: ReactNode }>(
  ({ icon, label, hint, danger, trailing, className, onClick, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      className={cn("press flex w-full items-center gap-3 rounded-2xl bg-secondary px-4 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40", className)}
      onClick={(e) => { feedback.tap(); onClick?.(e); }}
      {...props}
    >
      {icon && <span className={cn("grid h-9 w-9 place-items-center rounded-full bg-card [&_svg]:h-[18px] [&_svg]:w-[18px]", danger && "text-destructive")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[15px] font-medium", danger && "text-destructive")}>{label}</span>
        {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
      </span>
      {trailing}
    </button>
  ),
);
ListRow.displayName = "ListRow";
