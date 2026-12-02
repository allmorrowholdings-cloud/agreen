// The root copy can update a previously installed legacy worker without claiming other apps.
const scope = new URL(self.registration.scope);
const ownedScope = scope.pathname === '/aGreen/';
const cacheName = 'agreen-public-v1';
const offline = new URL('offline.html', scope).href;

self.addEventListener('install', event => {
  if (ownedScope) event.waitUntil(caches.open(cacheName).then(cache => cache.add(new Request(offline, {credentials: 'omit'}))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => ownedScope
      ? key.startsWith('agreen-public-') && key !== cacheName
      : key === 'cirquvo-public-v3').map(key => caches.delete(key)));
    if (!ownedScope) await self.registration.unregister();
  })());
});

self.addEventListener('fetch', event => {
  if (!ownedScope || event.request.method !== 'GET' || event.request.mode !== 'navigate' ||
      !event.request.url.startsWith(scope.href)) return;
  event.respondWith(fetch(event.request).catch(async () =>
    (await (await caches.open(cacheName)).match(offline)) || Response.error()));
});
