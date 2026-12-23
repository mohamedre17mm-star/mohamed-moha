/* Notification click & future push event handling for ALGERIA SPORTS PWA */
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener('push', function (event) {
  if (!event.data) return;
  var payload = {};
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { title: 'ALGERIA SPORTS', body: event.data.text() };
  }
  var title = payload.title || 'ALGERIA SPORTS';
  var options = {
    body: payload.body || '',
    icon: '/pwa-192x192.png',
    badge: '/favicon-64x64.png',
    tag: payload.tag || 'algeria-sports-push',
    renotify: true,
    silent: false,
    vibrate: [180, 70, 180],
    data: { url: payload.url || '/' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
