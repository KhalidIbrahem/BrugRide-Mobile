// BrugRide PWA Service Worker — handles Web Push notifications for Dispatch & Customers.
// Intentionally does NOT intercept or cache fetch requests so ride state is always live.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'BrugRide';
  const options = {
    body: data.body || 'You have an update from BrugRide.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: data.tag || 'brugride',
    renotify: true,
    requireInteraction: Boolean(data.requireInteraction),
    vibrate: [250, 120, 250, 120, 300],
    data: {
      url: data.url || '/',
      rideId: data.rideId || null,
    },
  };

  event.waitUntil(
    self.registration.showNotification(title, options).then(async () => {
      // Only wake controlled BrugRide app windows at the app root path
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: false });
      for (const client of clientList) {
        try {
          const clientUrl = new URL(client.url);
          if (clientUrl.origin === self.location.origin && clientUrl.pathname === '/') {
            client.postMessage({ type: 'BRUGRIDE_PUSH_RECEIVED', rideId: data.rideId || null });
          }
        } catch {
          // ignore malformed client URL
        }
      }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const payload = event.notification.data || {};
  const rawUrl = typeof payload.url === 'string' ? payload.url : '/';
  // Strictly restrict navigation to same-origin paths (blocks //evil.com and /\evil.com)
  let targetPath = '/';
  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (parsed.origin === self.location.origin && !rawUrl.includes('\\')) {
      targetPath = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    targetPath = '/';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: false }).then((clientList) => {
      for (const client of clientList) {
        try {
          const clientUrl = new URL(client.url);
          if (clientUrl.origin === self.location.origin && clientUrl.pathname === '/' && 'focus' in client) {
            client.postMessage({ type: 'BRUGRIDE_PUSH_OPEN', rideId: payload.rideId || null });
            return client.focus();
          }
        } catch {
          // ignore malformed client URL
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetPath);
      }
    })
  );
});
