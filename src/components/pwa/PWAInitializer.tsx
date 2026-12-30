import { useEffect, useState } from 'react';
import { registerServiceWorker, isPushNotificationSupported, getNotificationPermissionStatus } from '@/utils/pwaUtils';
import { NotificationPermission } from './NotificationPermission';

interface PWAInitializerProps {
  autoAskPermission?: boolean;
  delayPermissionPrompt?: number; // Delay in milliseconds
}

const DISMISS_KEY = 'detuitra.notifAsk';
const SNOOZE_MS = 14 * 86_400_000;

const snoozed = () => Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < SNOOZE_MS;
/** an open sheet/dialog means the person is busy: never pop anything over it */
const busy = () => !!document.querySelector('[role=dialog][data-state=open]') || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;

/**
 * Registers the service worker and, once, politely asks about notifications: only when the browser has not been asked
 * yet (never nag after a "block"), not within 14 days of "later", and only at a quiet moment (no sheet open, not typing).
 */
export function PWAInitializer({ autoAskPermission = true, delayPermissionPrompt = 3000 }: PWAInitializerProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    registerServiceWorker().catch((error) => console.error('Failed to initialize PWA:', error));
  }, []);

  useEffect(() => {
    if (!autoAskPermission || !isPushNotificationSupported() || snoozed()) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const tryShow = async () => {
      if (cancelled) return;
      if (busy()) { timer = setTimeout(tryShow, 4000); return; }
      setShow(true);
    };
    getNotificationPermissionStatus().then((status) => {
      if (status === 'default' && !cancelled) timer = setTimeout(tryShow, delayPermissionPrompt);
    });
    return () => { cancelled = true; clearTimeout(timer); };
  }, [autoAskPermission, delayPermissionPrompt]);

  const close = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setShow(false);
  };

  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[40] mx-auto w-full max-w-md px-4">
      <NotificationPermission onClose={close} />
    </div>
  );
}
