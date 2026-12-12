const CACHE_NAME = 'thailife-shell-v2';
const SCOPE = self.registration.scope;
const INDEX = new URL('index.html', SCOPE).href;
const APP_SHELL = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(path => new Request(new URL(path, SCOPE), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('thailife-shell-') && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;

  // Always check for a new deployed app shell when online.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request, {cache: 'no-cache'});
        if (response.ok) {
          await cache.put(INDEX, response.clone());
        }
        return response;
      } catch {
        return (await cache.match(INDEX)) || Response.error();
      }
    })());
    return;
  }

  // Vite uses content-hashed JS/CSS filenames; cache these safely.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const immutable = new URL(request.url).pathname.includes('/assets/');
    const cached = await cache.match(request);
    if (immutable && cached) return cached;
    try {
      const response = await fetch(request, {cache: immutable ? 'default' : 'no-cache'});
      if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});
