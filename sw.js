// Bewaart alleen de app zelf, zodat hij ook zonder internet opent. Gegevens gaan hier nooit langs.
const V = 'hub-1df4dcf44b';
const FILES = ['./', 'web.css', 'boot.js', 'hub-web.js', 'manifest.webmanifest', 'ui/style.css', 'ui/app.js', 'ui/core.js', 'ui/icons.js', 'ui/stats.js', 'ui/chat.js', 'ui/sync.js', 'assets/inter.woff2', 'assets/backdrop.jpg', 'assets/avatar.png', 'assets/icon.png', 'assets/apple-icon.png'];
addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('hub-') && x !== V).map((x) => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
