import { LoginForm } from "@/components/auth/LoginForm";
import { LoginStage } from "@/components/auth/LoginStage";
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
               (location.state as { from?: string } | null)?.from || 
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

  // Portrait phone: stage on top + sheet sliding up. md+ / landscape phone: full-viewport split screen.
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[460px] flex-col overflow-hidden bg-primary md:grid md:h-dvh md:max-w-none md:grid-cols-[1.15fr_1fr] short:grid short:h-dvh short:max-w-none short:grid-cols-[1.15fr_1fr]">
      <LoginStage />
      <div className="sheet-up relative -mt-8 rounded-t-[36px] bg-background px-6 pb-8 pt-8 md:mt-0 md:flex md:flex-col md:items-center md:justify-center md:overflow-y-auto md:rounded-none md:px-12 md:py-8 short:mt-0 short:flex short:flex-col short:items-center short:justify-center short:overflow-y-auto short:rounded-none short:px-10 short:py-4">
        <div className="w-full md:max-w-[400px] short:max-w-[360px]">
          <LoginForm />
          <AppVersion className="mt-8 short:hidden" />
        </div>
      </div>
    </div>
  );
}
