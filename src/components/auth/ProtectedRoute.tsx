import { useApp } from "@/context/AppContext";
import { Outlet, useLocation } from "react-router-dom";
import { useEffect, Suspense, lazy } from "react";

// Import the skeleton loader
import { DashboardSkeleton } from '../skeletons/DashboardSkeleton';

// Properly typed import for LoginPage component with its props
interface LoginPageProps {
  noRedirect?: boolean;
}

// Lazy loaded LoginPage to avoid loading it until needed
const LoginPage = lazy(() => 
  import('../../pages/LoginPage').then(module => ({
    default: (props: LoginPageProps) => <module.LoginPage {...props} />
  }))
);

export function ProtectedRoute() {
  const { currentUser, isAuthLoading, authInitialized } = useApp();
  const location = useLocation();
  
  // Store the current route for potential login redirect
  useEffect(() => {
    if (location.pathname !== '/login') {
      sessionStorage.setItem('redirectPath', location.pathname);
    }
  }, [location.pathname]);


  // If Firebase hasn't initialized yet, or we're explicitly loading, show skeleton
  if (!authInitialized || isAuthLoading) {
    return <DashboardSkeleton framed />;
  }

  // If auth is initialized and we have no user, show login
  if (authInitialized && !currentUser) {
    return (
      <Suspense fallback={<DashboardSkeleton framed />}>
        <LoginPage noRedirect />
      </Suspense>
    );
  }

  // User is authenticated, render the requested route
  return <Outlet />;
}
