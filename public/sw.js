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
      // Also wake any open BrugRide tab so it immediately refreshes
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clientList) {
        client.postMessage({ type: 'BRUGRIDE_PUSH_RECEIVED', rideId: data.rideId || null });
      }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const payload = event.notification.data || {};
  const rawUrl = typeof payload.url === 'string' ? payload.url : '/';
  // Strictly restrict navigation to same-origin relative paths
  const targetPath = rawUrl.startsWith('/') && !rawUrl.startsWith('//') ? rawUrl : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({ type: 'BRUGRIDE_PUSH_OPEN', rideId: payload.rideId || null });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetPath);
      }
    })
  );
});
