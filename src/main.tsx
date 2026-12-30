import "@fontsource-variable/plus-jakarta-sans";
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { announceNewVersion } from './utils/appUpdate'
import './index.css'

// Returning user: fetch the app shell + dashboard chunks in parallel with auth/data instead of
// discovering them one after another (entry -> AppLayout -> Dashboard).
try {
  if (localStorage.getItem('currentUser') && location.pathname !== '/login') {
    import('./components/layout/AppLayout');
    if (location.pathname === '/' || location.pathname.startsWith('/dashboard')) import('./pages/Dashboard');
  }
  // Not signed in yet: warm the post-login chunks while the user types credentials
  else if (location.pathname === '/login') {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    const warm = () => { import('./components/layout/AppLayout'); import('./pages/Dashboard'); };
    if (ric) ric(warm, { timeout: 4000 }); else setTimeout(warm, 2000);
  }
} catch { /* storage unavailable: nothing to preload */ }

createRoot(document.getElementById("root")!).render(<App />);
announceNewVersion();
