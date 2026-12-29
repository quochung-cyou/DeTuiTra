import { toast } from "sonner";

const SEEN_KEY = "dtt:build";
const CHECK_EVERY = 15 * 60 * 1000;
const MIN_GAP = 60 * 1000;

/** A sheet/dialog is open or someone is typing: reloading now would throw their input away. */
const busy = () => !!document.querySelector('[role="dialog"][data-state="open"]') || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "");

/** Fade a cream cover over the app, then reload: the swap reads as one smooth moment instead of a flash. */
function reloadSmoothly() {
  const veil = document.createElement("div");
  veil.setAttribute("aria-live", "polite");
  veil.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:hsl(var(--background,40 33% 97%));font:600 15px system-ui;color:hsl(var(--foreground,230 40% 14%));opacity:0;transition:opacity .35s ease";
  veil.innerHTML = '<div style="font-size:34px">✨</div><div>Đang lên phiên bản mới…</div>';
  document.body.appendChild(veil);
  requestAnimationFrame(() => { veil.style.opacity = "1"; });
  setTimeout(() => location.reload(), 600);
}

/**
 * Keeps the app fresh without the user pulling to reload:
 * - asks the browser to look for a new service worker when the app comes back to the foreground, when the network returns, and every 15 min
 * - when a new worker takes over, reloads (smoothly) as soon as nothing is being typed, otherwise waits for a calm moment
 */
export function watchForUpdates(registration: ServiceWorkerRegistration) {
  let last = 0;
  const check = () => {
    if (Date.now() - last < MIN_GAP || !navigator.onLine) return;
    last = Date.now();
    registration.update().catch(() => { /* offline or server hiccup: try again later */ });
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  window.addEventListener("online", check);
  window.addEventListener("focus", check);
  setInterval(check, CHECK_EVERY);
  check();

  // a controller exists on every visit after the first; the first install must not trigger a reload
  if (!navigator.serviceWorker.controller) return;
  let pending = false;
  let reloading = false;
  const apply = () => {
    if (reloading) return;
    if (busy()) { pending = true; return; }
    reloading = true;
    reloadSmoothly();
  };
  navigator.serviceWorker.addEventListener("controllerchange", apply);
  // retry the deferred reload once the sheet closes / the field loses focus / the app is backgrounded
  const retry = () => { if (pending && (!busy() || document.visibilityState === "hidden")) { pending = false; apply(); } };
  setInterval(retry, 2000);
  document.addEventListener("visibilitychange", retry);
}

/** After a reload onto a new build, say so once: version, date, a little sparkle. Call after the Toaster is mounted. */
export function announceNewVersion() {
  try {
    const now = `${__APP_BUILD__.sha}`;
    const before = localStorage.getItem(SEEN_KEY);
    localStorage.setItem(SEEN_KEY, now);
    if (!before || before === now) return;
    setTimeout(() => toast.success("Đã lên phiên bản mới ✨", { description: `v${__APP_VERSION__} · ${__APP_BUILD__.sha} · ${__APP_BUILD__.date}`, duration: 5000 }), 900);
  } catch { /* storage unavailable: skip the note */ }
}
