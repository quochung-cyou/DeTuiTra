import { LoginForm } from "@/components/auth/LoginForm";
import { CoinCluster, Starburst, Wordmark } from "@/components/art";
import { AppVersion } from "@/components/layout/AppVersion";
import { useApp } from "@/context/AppContext";
import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

interface LoginPageProps {
  noRedirect?: boolean;
}

export function LoginPage({ noRedirect = false }: LoginPageProps) {
  const { currentUser, isAuthLoading } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Get the redirect path from stored session or location state or default to dashboard
  const from = sessionStorage.getItem('redirectPath') || 
               (location.state as any)?.from || 
               "/dashboard";

  // Only redirect if user is authenticated, auth loading has completed, and we're not suppressing redirects
  useEffect(() => {
    if (currentUser && !isAuthLoading && !noRedirect) {
      // Navigate immediately to improve perceived performance
      navigate(from, { replace: true });
    }
  }, [currentUser, isAuthLoading, navigate, from, noRedirect]);

  // If we're doing an inline auth check (noRedirect=true), don't show loading indicators
  // They'll be shown by the parent skeleton component instead
  if (isAuthLoading && !noRedirect) {
    return null; // Return nothing - skeleton will be shown by parent component
  }

  // Always render the login form without waiting for auth check
  return (
    <div className="min-h-dvh md:flex md:items-center md:justify-center md:py-8">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[460px] flex-col overflow-hidden bg-gradient-to-b from-[#3B3BFF] via-primary to-[#0A0AA8] md:min-h-[780px] md:rounded-[40px] md:shadow-float">
        {/* Stage */}
        <Starburst className="pointer-events-none absolute -right-24 -top-24 h-[22rem] w-[22rem] text-white/[0.08]" spikes={22} />
        <div aria-hidden className="pointer-events-none absolute -left-16 top-40 h-60 w-60 rounded-full bg-[#7B7BFF]/30 blur-3xl" />
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 pb-16 pt-14 text-center text-white">
          <CoinCluster scale={1.05} className="mb-6" />
          <h1 className="text-[44px] font-extrabold leading-none tracking-tight"><Wordmark text="Để Tui Trả" /></h1>
          <p className="sheet-up mt-3 max-w-[26ch] text-[15px] text-white/75">Chia tiền nhóm gọn như một cái chạm.</p>
        </div>

        {/* Sheet */}
        <div className="sheet-up relative -mt-8 rounded-t-[36px] bg-background px-6 pb-8 pt-8">
          <LoginForm />
          <AppVersion className="mt-8" />
        </div>
      </div>
    </div>
  );
}
