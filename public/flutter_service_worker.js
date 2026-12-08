// Removes the service worker left behind by the old Flutter app that used to run on this domain.
// Browsers that still have it installed check this URL for updates, get this file, run it once,
// and are left with no service worker and no old caches. The React app never registers it.
// Safe to delete once old Flutter users have had time to visit again (a few months).

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.registration.unregister();
    })(),
  );
});
