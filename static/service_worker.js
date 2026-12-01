const CACHE_NAME = 'cookblog-v8';
const STATIC_ASSETS = [
  // HTML-страницы
  '/',
  '/about',

  // CSS
  '/static/style.css',

  // JS
  '/static/dom.js',
  '/static/script.js',
  '/static/tasks.js',   
  '/static/contacts.js',       

  // PWA
  '/static/manifest.json',
  '/static/images/icon-192.png',  
  '/static/images/icon-512.png',  

  // Картинки
  '/static/images/basil.jpg',
  '/static/images/garlic.jpg',
  '/static/images/ginger.jpg',
  '/static/images/khachapuri.jpg',
  '/static/images/nikitabufalov.jpg',
  '/static/images/olive-oil.jpg',
  '/static/images/parmesan.jpg',
  '/static/images/pasta_s_tomatomi.jpg',
  '/static/images/pumpkin-soup.jpg',
  '/static/images/tiramisu.jpg',
  '/static/images/tomato.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  if (url.pathname === '/service_worker.js' || url.pathname.endsWith('manifest.json')) {
    event.respondWith(fetch(event.request));
    return;
  }

  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response.ok && url.origin === self.location.origin) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match('/'));
    })
  );
});