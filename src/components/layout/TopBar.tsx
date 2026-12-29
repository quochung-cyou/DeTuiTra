import { Link } from "react-router-dom";
import { useApp } from "@/context/AppContext";

/** Tablet/desktop brand strip. Navigation lives in the SideRail; the account is in the rail's profile button. */
export function TopBar() {
  const { currentUser } = useApp();
  if (!currentUser) return null;
  return (
    <header className="hidden px-6 pt-5 md:block short:hidden">
      <Link to="/dashboard" className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight">
        <img src="/logo.png" alt="" className="h-8 w-8" />
        Để Tui Trả
      </Link>
    </header>
  );
}
