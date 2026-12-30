/* Service worker витрины «Буквоша». Ручной, без библиотек.
   Сборка (scripts/build.mjs) заменяет __BUILD__ хэшем содержимого: новый деплой = новые байты
   sw.js и новые имена кэшей, старые кэши удаляются в activate.
   Правила: HTML - network-first (кэш только для офлайна); css/js - stale-while-revalidate;
   img и аудио - cache-first (имя кэша привязано к сборке); чужие домены (РСЯ, SDK, аналитика) и
   /play/ - мимо SW. Не расширять без проверки SEO (см. docs/showcase-pwa-2026-11-18.md). */
const BUILD = '__BUILD__';
const STATIC = 'bukvosha-static-v1-' + BUILD;
const PAGES = 'bukvosha-pages-v1-' + BUILD;
const PRECACHE = ['/', '/bukvosha/', '/cifry/', '/laberint/', '/about/', '/subscription/', '/privacy/', '/offline.html',
  '/poisk/', '/podbor/',
  '/trenazher-chteniya/', '/trenazher-sliyaniya/', '/treker-bukv/', '/zadanie-na-segodnya/', '/tropa/', '/changelog/', '/otchet/',
  '/roditelyam/', '/chto-delat-esli/', '/pechat/kvest-naydi-klad/', '/dz/',
  '/parovozik-zvukov/', '/css/parovozik.css', '/js/parovozik-zvukov.js',
  '/manifest.webmanifest', '/css/theme.css', '/css/main.css', '/js/main.js', '/img/logo-360.webp',
  '/js/search.js', '/js/search-index.js', '/js/podbor.js',
  '/js/trenazher.js', '/js/sliyanie.js', '/js/treker.js', '/js/daily.js', '/js/tropa.js', '/js/start-picker.js', '/js/otchet.js', '/js/parent-navigator.js', '/js/kvest-naydi-klad.js', '/js/dz.js',
  '/img/favicon.png', '/img/icons/icon-192.png', '/img/icons/icon-512.png'];
const OFFLINE = '/offline.html';
const isHtml = (p) => p === '/' || p.endsWith('/') || p.endsWith('.html');

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(Promise.all(PRECACHE.map((p) =>
    fetch(p, { cache: 'reload' }).then((r) => (r.ok ? caches.open(isHtml(p) ? PAGES : STATIC).then((c) => c.put(p, r)) : 0), () => 0)
  )));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bukvosha-') && k !== STATIC && k !== PAGES).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.pathname === '/vk-callback/') return;
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/^\/(?:play|auth|payment|upravlenie)\//.test(url.pathname)) return;
  if (req.mode === 'navigate') return e.respondWith(htmlNetworkFirst(e, url));
  if (/^\/(css|js)\//.test(url.pathname)) return e.respondWith(staticSwr(e));
  if (url.pathname.startsWith('/img/') || url.pathname.startsWith('/audio/')) {
    return e.respondWith(imageCacheFirst(e));
  }
});

function htmlNetworkFirst(e, url) {
  const key = url.origin + url.pathname;
  const net = fetch(e.request);
  e.waitUntil(net.then((r) => (r.ok && r.type === 'basic'
    ? caches.open(PAGES).then((c) => c.put(key, r.clone()))
    : 0), () => 0));
  return net.catch(() => caches.match(key).then((hit) => hit || caches.match(OFFLINE)));
}

function staticSwr(e) {
  return caches.open(STATIC).then((c) => c.match(e.request).then((hit) => {
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    e.waitUntil(net.catch(() => 0));
    return hit;
  }));
}

function imageCacheFirst(e) {
  return caches.open(STATIC).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.ok && r.type === 'basic') c.put(e.request, r.clone());
    return r;
  })));
}
