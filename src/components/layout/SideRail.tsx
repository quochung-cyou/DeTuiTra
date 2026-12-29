import { Home, Plus, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ProfileSheet } from "./ProfileSheet";

const btn = "press grid h-11 w-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

/** Landscape / desktop navigation: a vertical pill docked to the right edge (reference 5). */
export function SideRail() {
  const { pathname } = useLocation();
  const onHome = pathname === "/dashboard" || pathname === "/";
  const onNew = pathname === "/funds/new";
  return (
    <nav aria-label="Điều hướng" className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 md:block">
      <div className="flex flex-col items-center gap-1.5 rounded-full bg-card p-1.5 shadow-float">
        <Link to="/dashboard" title="Trang chủ" aria-label="Trang chủ" aria-current={onHome ? "page" : undefined} className={cn(btn, onHome ? "bg-primary text-primary-foreground shadow-soft" : "text-foreground/55 hover:bg-secondary")}><Home className="h-5 w-5" /></Link>
        <Link to="/funds/new" title="Quỹ mới" aria-label="Quỹ mới" aria-current={onNew ? "page" : undefined} className={cn(btn, onNew ? "bg-primary text-primary-foreground shadow-soft" : "text-foreground/55 hover:bg-secondary")}><Plus className="h-5 w-5" /></Link>
        <ProfileSheet>
          <button type="button" title="Tài khoản" aria-label="Tài khoản" className={cn(btn, "text-foreground/55 hover:bg-secondary")}><User className="h-5 w-5" /></button>
        </ProfileSheet>
      </div>
    </nav>
  );
}
