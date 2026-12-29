import { useEffect, useMemo, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { subscribeToFundNotifications, type Notification as NotificationType } from '@/firebase/messagingService';
import { registerServiceWorker, isPushNotificationSupported } from '@/utils/pwaUtils';

interface FCMInitializerProps {
  /** @deprecated notifications are now delivered by realtime listeners; kept for API compatibility */
  pollingInterval?: number;
}

const CATCH_UP_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // first run: look back one week
const lastSeenKey = (uid: string) => `notif_last_seen_${uid}`;

/**
 * Delivers in-app/browser notifications for new fund activity.
 * Realtime Firestore listeners (one per fund, filtered to createdAt > last seen) replace the former
 * 15s polling loop that downloaded every notification of every fund on each tick.
 */
export function FCMInitializer(_props: FCMInitializerProps) {
  const { currentUser, funds } = useApp();
  const processed = useRef<Set<string>>(new Set());
  const userId = currentUser?.id;

  // Register the service worker once
  useEffect(() => {
    if (!isPushNotificationSupported()) return;
    registerServiceWorker().catch((error) => console.error('Failed to register service worker:', error));
  }, []);

  // Stable key: only resubscribe when the set of funds actually changes
  const fundKey = useMemo(() => funds.map((f) => f.id).sort().join(','), [funds]);

  useEffect(() => {
    if (!userId || !fundKey) return;
    const stored = Number(localStorage.getItem(lastSeenKey(userId)) || 0);
    const since = stored || Date.now() - CATCH_UP_WINDOW_MS;

    const handle = (n: NotificationType & { recipients?: string[]; readBy?: string[]; fundId?: string }) => {
      if (processed.current.has(n.id)) return;
      processed.current.add(n.id);
      const t = n.createdAt instanceof Date ? n.createdAt.getTime() : Number(n.createdAt || 0);
      if (t > Number(localStorage.getItem(lastSeenKey(userId)) || 0)) localStorage.setItem(lastSeenKey(userId), String(t));
      if ((n.readBy || []).includes(userId)) return;
      if (Array.isArray(n.recipients) && n.recipients.length > 0 && !n.recipients.includes(userId)) return; // e.g. the creator
      showBrowserNotification(n);
      if (n.fundId) {
        updateDoc(doc(db, 'fund_notifications', n.fundId, 'notifications', n.id), {
          readBy: arrayUnion(userId),
          lastReadAt: Date.now(),
        }).catch((error) => console.error('Error marking notification read:', n.id, error));
      }
    };

    return subscribeToFundNotifications(fundKey.split(','), since, handle);
  }, [userId, fundKey]);

  return null;
}

function showBrowserNotification(notification: NotificationType) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (!navigator.serviceWorker?.controller) {
    registerServiceWorker().catch((err) => console.error('Failed to register service worker:', err));
    return;
  }
  navigator.serviceWorker.ready
    .then((registration) =>
      registration.showNotification(notification.title, {
        body: notification.body,
        icon: notification.icon || '/logo.png',
        badge: '/logo.png',
        vibrate: [100, 50, 100],
        tag: notification.id, // same id => no duplicates
        renotify: true,
        requireInteraction: true,
        data: {
          url: notification.clickAction || '/',
          notificationId: notification.id,
          fundId: notification.data?.fundId,
          transactionId: notification.data?.transactionId,
        },
      } as NotificationOptions)
    )
    .catch((error) => console.error('Error showing browser notification:', error));
}
