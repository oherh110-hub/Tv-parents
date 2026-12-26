// Service Worker: מקבל התראות (לב מהילד וכו') ומקפיץ אותן גם כשהאפליקציה סגורה.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'הטלוויזיה שלי';
  e.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body: d.body || '',
      tag: (d.tag || 'msg') + '-' + Date.now(),
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      lang: 'he',
      dir: 'rtl',
      vibrate: [200, 100, 200],
      data: d,
    });
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    wins.forEach((c) => c.postMessage({ type: 'push', data: d }));
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  })());
});
