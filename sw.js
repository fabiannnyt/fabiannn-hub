// Bewaart alleen de app zelf, zodat hij ook zonder internet opent. Gegevens gaan hier nooit langs.
const V = 'hub-fb7e8e59f4';
const FILES = ['./', 'web.css', 'boot.js', 'hub-web.js', 'manifest.webmanifest', 'ui/style.css', 'ui/app.js', 'ui/core.js', 'ui/icons.js', 'ui/stats.js', 'ui/chat.js', 'ui/ears.js', 'ui/sync.js', 'ui/when.js', 'ui/miles.js', 'ui/geld.js', 'ui/model.js', 'assets/inter.woff2', 'assets/backdrop.jpg', 'assets/avatar.png', 'assets/icon.png', 'assets/apple-icon.png'];
addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('hub-') && x !== V).map((x) => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
// Meldingen. Inhoud komt versleuteld binnen; tikken opent de hub op de goede pagina.
addEventListener('push', (e) => { let m = {}; try { m = e.data.json(); } catch { /* lege melding */ } e.waitUntil(registration.showNotification(m.title || 'Fabiannn Hub', { body: m.body || '', icon: 'assets/icon.png', data: { url: m.url || '' } })); });
addEventListener('notificationclick', (e) => {
  e.notification.close(); const to = registration.scope + (/^#[a-z]+(\/[\w-]{1,40})?$/.test(e.notification.data?.url) ? e.notification.data.url : '');
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (l) => { const c = l.find((x) => x.url.startsWith(registration.scope)); if (!c) return clients.openWindow(to); await c.focus(); c.postMessage({ open: to.split('#')[1] || '' }); }));
});
