// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  persistentSingleTabManager,
  connectFirestoreEmulator,
  waitForPendingWrites,
  type Firestore,
} from "firebase/firestore";


const defaultConfig = {
  apiKey: "AIzaSyAQM_Tb6Ihjf6nJzKbiuE0RQglUOkvSHuA",
  authDomain: "jadeg-money.firebaseapp.com",
  databaseURL: "https://jadeg-money-default-rtdb.firebaseio.com",
  projectId: "jadeg-money",
  storageBucket: "jadeg-money.firebasestorage.app",
  messagingSenderId: "851428868473",
  appId: "1:851428868473:web:cb6fb3fd76aae79eb1efa8",
  measurementId: "G-JVR230KBQV"
};

// Resolve authDomain at runtime so Google sign-in works on any Firebase Hosting
// domain (firebaseapp.com, web.app, preview channels, or custom domains).
// Using the site origin as authDomain keeps the auth iframe first-party, which
// is required now that browsers block third-party storage/cookies.
const resolveAuthDomain = (): string => {
  if (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) {
    return import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  }
  if (typeof window === 'undefined') {
    return defaultConfig.authDomain;
  }
  const { hostname } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return defaultConfig.authDomain;
  }
  return hostname;
};

// Your web app's Firebase configuration with fallbacks to default values
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultConfig.apiKey,
  authDomain: resolveAuthDomain(),
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || defaultConfig.databaseURL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || defaultConfig.measurementId
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Analytics is not needed to render anything: load it after the page has been idle (kept out of the critical path).
let analytics: unknown;
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  const load = () => import('firebase/analytics').then(({ getAnalytics }) => { analytics = getAnalytics(app); }).catch(() => {});
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  window.addEventListener('load', () => (ric ? ric(load, { timeout: 8000 }) : setTimeout(load, 4000)), { once: true });
}
export { analytics };

// Persistent IndexedDB cache: listeners answer instantly from disk on relaunch / slow networks, then reconcile with the
// server, and the app keeps working offline. Falls back to the default in-memory cache where IndexedDB is unavailable.
let firestore: Firestore;
try {
  // VITE_FS_PERSIST: '0' = memory cache, 'single' = single-tab IndexedDB (A/B benchmarking); default = multi-tab IndexedDB
  const mode = import.meta.env.VITE_FS_PERSIST;
  firestore = mode === '0'
    ? getFirestore(app)
    : initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: mode === 'single' ? persistentSingleTabManager({ forceOwnership: false }) : persistentMultipleTabManager(),
        }),
      });
} catch {
  firestore = getFirestore(app);
}
export const db = firestore;

// Local benchmarking only: point the SDKs at the Firebase emulators (optionally through the latency proxy in /perf).
// Inert unless VITE_USE_EMULATOR is set at build time. Must run before Firestore is started.
if (import.meta.env.VITE_USE_EMULATOR) {
  const host = window.location.hostname;
  connectAuthEmulator(auth, `http://${host}:${import.meta.env.VITE_EMU_AUTH_PORT || 9099}`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, Number(import.meta.env.VITE_EMU_FIRESTORE_PORT || 8080));
}

// Start Firestore's components (opens IndexedDB) now, in parallel with auth restore, instead of lazily on the first
// query - that lazy init used to add a ~300ms gap right after sign-in.
if (typeof window !== 'undefined') {
  waitForPendingWrites(db).catch(() => {});
}

export default app;
