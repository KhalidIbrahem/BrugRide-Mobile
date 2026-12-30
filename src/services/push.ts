import { Platform } from 'react-native';
import { api } from './api';

export type PushStatus = 'unsupported' | 'ios-install-needed' | 'denied' | 'default' | 'subscribed';

function isIOSNotInstalled(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIOS) return false;
  const standalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (navigator as any).standalone === true;
  return !standalone;
}

function webPushSupported(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

async function ensureRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!webPushSupported()) return null;
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function getPushStatus(): Promise<PushStatus> {
  if (isIOSNotInstalled()) return 'ios-install-needed';
  if (!webPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'default';

  const reg = await ensureRegistration();
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  return sub ? 'subscribed' : 'default';
}

async function sendSubscriptionToServer(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('Browser did not return valid push keys.');
  }
  await api.push.subscribe({
    endpoint: json.endpoint,
    keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
  });
}

/** Requests browser/PWA permission, subscribes to Web Push, and saves the subscription on the server. */
export async function enablePushNotifications(): Promise<PushStatus> {
  if (isIOSNotInstalled()) return 'ios-install-needed';
  if (!webPushSupported()) return 'unsupported';

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission === 'denied') return 'denied';
  if (permission !== 'granted') return 'default';

  const reg = await ensureRegistration();
  if (!reg) throw new Error('Could not register notification service worker.');

  const { publicKey } = await api.push.vapidPublicKey();
  if (!publicKey) throw new Error('Push notifications are not configured on the server yet.');

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }
  await sendSubscriptionToServer(sub);
  return 'subscribed';
}

/**
 * If the user has already granted notification permission on this device, silently ensure the
 * active subscription is synced to the currently signed-in account on the server.
 */
export async function syncExistingPushSubscription(): Promise<PushStatus> {
  if (isIOSNotInstalled()) return 'ios-install-needed';
  if (!webPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'default';

  try {
    const reg = await ensureRegistration();
    if (!reg) return 'default';
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { publicKey } = await api.push.vapidPublicKey();
      if (!publicKey) return 'default';
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }
    await sendSubscriptionToServer(sub);
    return 'subscribed';
  } catch {
    return 'default';
  }
}

/** Returns the current device's Web Push subscription endpoint, if any. */
export async function getCurrentPushEndpoint(): Promise<string | null> {
  if (!webPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    return sub?.endpoint ?? null;
  } catch {
    return null;
  }
}

/** Unregisters this device's push subscription both on the backend and locally in the browser on sign-out. */
export async function unsubscribeFromPush(): Promise<void> {
  if (!webPushSupported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await api.push.unsubscribe(sub.endpoint).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  } catch {
    // ignore
  }
}
