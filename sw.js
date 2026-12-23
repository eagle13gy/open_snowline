// Only cache this app's static files. app.js handles forecast expiry and warnings.
const scope = self.registration.scope;
const prefix = 'snowline-shell-' + scope + '-';
const cacheName = prefix + 'v3';
const assets = new Set([
  './', 'index.html', 'style.css', 'resorts.js', 'snow.js', 'icons.js', 'mountains.js', 'mountain-view.js', 'app.js',
  'forecast.css', 'forecast-view.js',
  'manifest.webmanifest', 'assets/mark.svg', 'assets/inter-latin.woff2',
  'assets/alpine.png', 'assets/icon-192.png', 'assets/icon-512.png',
].map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...assets])));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  // A saved resort or Favorites URL can carry a client-side #route.
  const url = event.request.url.split('#')[0];
  if (event.request.method !== 'GET' || !assets.has(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(url, response.clone()).catch(() => {});
      return response;
    } catch {
      return (await cache.match(url)) || Response.error();
    }
  })());
});
