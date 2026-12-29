import { Home, Plus, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ProfileSheet } from "./ProfileSheet";

const item = "press flex h-12 items-center gap-2 rounded-full px-4 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

/** Floating pill navigation (mobile). The active destination expands into a dark pill with its label. */
export function BottomNav() {
  const { pathname } = useLocation();
  const onHome = pathname === "/dashboard" || pathname === "/";
  const onNew = pathname === "/funds/new";

  return (
    <nav aria-label="Điều hướng" className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-6 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="flex items-center gap-1 rounded-full bg-card p-1.5 shadow-float">
        <Link to="/dashboard" aria-current={onHome ? "page" : undefined} className={cn(item, onHome ? "bg-foreground text-background" : "text-foreground/60")}>
          <Home className="h-5 w-5" />
          {onHome && <span>Trang chủ</span>}
        </Link>
        <Link to="/funds/new" aria-current={onNew ? "page" : undefined} className={cn(item, onNew ? "bg-foreground text-background" : "text-foreground/60")}>
          <Plus className="h-5 w-5" />
          {onNew && <span>Quỹ mới</span>}
        </Link>
        <ProfileSheet>
          <button type="button" className={cn(item, "text-foreground/60")} aria-label="Tài khoản">
            <User className="h-5 w-5" />
          </button>
        </ProfileSheet>
      </div>
    </nav>
  );
}
