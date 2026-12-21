// Retire the old Create React App worker on a same-origin migration.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(names.filter(name =>
        name.startsWith("workbox-precache-") && name.endsWith(self.registration.scope)
      ).map(name => caches.delete(name)));
    } finally {
      await self.registration.unregister();
    }
  })());
});
