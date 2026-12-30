import { watchForUpdates } from "./appUpdate";
// PWA and Push Notification Utilities

/**
 * Check if the browser supports push notifications
 */
export const isPushNotificationSupported = () => {
  return 'serviceWorker' in navigator && 'PushManager' in window;
};

/**
 * Check if the app is installed as PWA
 */
export const isPWAInstalled = () => {
  return window.matchMedia('(display-mode: standalone)').matches || 
         (window.navigator as unknown as { standalone?: boolean }).standalone === true;
};

/**
 * Check if push notifications are already permitted
 */
export const isPushNotificationPermitted = async () => {
  if (!isPushNotificationSupported()) return false;
  
  const permission = await Notification.requestPermission();
  return permission === 'granted';
};

/**
 * Get the current notification permission status
 */
export const getNotificationPermissionStatus = async () => {
  if (!('Notification' in window)) return 'unsupported';
  
  return Notification.permission;
};

/**
 * Request push notification permission
 */
export const requestPushPermission = async (): Promise<boolean> => {
  if (!isPushNotificationSupported()) {
    console.warn('Push notifications are not supported in this browser');
    return false;
  }
  
  try {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
};

/**
 * Register the service worker
 */
let swRegistration: Promise<ServiceWorkerRegistration | null> | null = null;

/**
 * Register the service worker once, after the page has loaded and gone idle.
 * Registering immediately made the SW precache (~2 MB) compete with the first screen for bandwidth/CPU.
 * Safe to call from several places: they all share one registration.
 */
export const registerServiceWorker = (): Promise<ServiceWorkerRegistration | null> => {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  if (swRegistration) return swRegistration;
  swRegistration = new Promise((resolve) => {
    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((registration) => { watchForUpdates(registration); resolve(registration); })
        .catch((error) => {
          console.error('Service Worker registration failed:', error);
          resolve(null);
        });
    };
    const whenIdle = () => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
      if (ric) ric(register, { timeout: 5000 });
      else setTimeout(register, 2000);
    };
    if (document.readyState === 'complete') setTimeout(whenIdle, 1500);
    else window.addEventListener('load', () => setTimeout(whenIdle, 1500), { once: true });
  });
  return swRegistration;
};

/**
 * Subscribe to push notifications
 * Note: In a real app, you would send this subscription to your server
 */
export const subscribeToPushNotifications = async () => {
  try {
    const registration = await navigator.serviceWorker.ready;
    
    // This would typically come from your server
    const applicationServerKey = urlBase64ToUint8Array(
      'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U'
    );
    
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey
    });
    
    
    // In a real app, you would send this subscription to your server
    // await sendSubscriptionToServer(subscription);
    
    return subscription;
  } catch (error) {
    console.error('Error subscribing to push notifications:', error);
    return null;
  }
};

/**
 * Send a test push notification (for development purposes)
 */
export const sendTestPushNotification = async () => {
  if (!isPushNotificationSupported()) return false;
  
  try {
    const registration = await navigator.serviceWorker.ready;
    
    // This is just for testing - in a real app, notifications would come from your server
    registration.showNotification('Chào mừng đến với Để Tui Trả!', <NotificationOptions & { vibrate?: number[] }>{
      body: 'Cảm ơn bạn đã bật thông báo. Bạn sẽ nhận được cập nhật về các giao dịch.',
      icon: '/logo.png',
      badge: '/logo.png',
      vibrate: [100, 50, 100],
      data: {
        url: '/'
      }
    });
    
    return true;
  } catch (error) {
    console.error('Error sending test notification:', error);
    return false;
  }
};

/**
 * Helper function to convert base64 to Uint8Array
 * (required for applicationServerKey)
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  
  return outputArray;
}
