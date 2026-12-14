// APP_FILES and RELEASE_ID are added by the Pages staging script.
// Use the registration scope in the cache name. The legacy Pages migration
// helper and other apps on the github.io origin have their own caches.
const scope = self.registration.scope;
const cachePrefix = 'reps-web:' + scope + ':';
const cacheName = cachePrefix + RELEASE_ID;
const localURL = file => new URL(file, scope).href;
const canonicalPage = localURL('index.html');
const assets = new Set(APP_FILES.map(localURL));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const key = request.mode === 'navigate' && url.href === scope ? canonicalPage : url.href;
  if (!assets.has(key)) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response.ok) return response;
    } catch {
      // For offline use, return this build's own static assets only.
    }
    return (await (await caches.open(cacheName)).match(key)) || Response.error();
  })());
});
