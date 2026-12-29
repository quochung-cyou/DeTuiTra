import { Outlet, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { BottomNav } from "./BottomNav";
import { SideRail } from "./SideRail";
import { TopBar } from "./TopBar";

export function AppLayout() {
  const { pathname } = useLocation();
  // The fund page has its own sticky action bar, so the floating nav steps aside there.
  const inFund = /^\/funds\/(?!new($|\/))[^/]+/.test(pathname);

  return (
    <div className="min-h-dvh bg-[radial-gradient(80%_34%_at_50%_-6%,hsl(var(--tint-blue)/.6),transparent_72%),radial-gradient(50%_26%_at_100%_8%,hsl(var(--tint-yellow)/.35),transparent_70%)] bg-no-repeat">
      <TopBar />
      <main className={cn("mx-auto w-full max-w-[1280px] px-4 pt-4 md:pl-6 md:pr-24 md:pt-6 short:pt-3", inFund ? "pb-32" : "pb-28 md:pb-12")}>
        <Outlet />
      </main>
      <SideRail />
      {!inFund && <BottomNav />}
    </div>
  );
}
