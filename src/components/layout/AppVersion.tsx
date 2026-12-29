import { cn } from "@/lib/utils";

/** "Phiên bản 2.0.0 · a1b2c3d · 2026-12-29" - lets you confirm which build you are running (and that an update landed). */
export function AppVersion({ className }: { className?: string }) {
  return (
    <p className={cn("text-center text-xs text-muted-foreground/70 num select-all", className)}>
      Để Tui Trả · v{__APP_VERSION__} · {__APP_BUILD__.sha} · {__APP_BUILD__.date}
    </p>
  );
}
