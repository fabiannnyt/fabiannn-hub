// Bewaart alleen de app zelf, zodat hij ook zonder internet opent. Gegevens gaan hier nooit langs.
const V = 'hub-891f06310d';
const FILES = ['./', 'web.css', 'boot.js', 'hub-web.js', 'manifest.webmanifest', 'ui/style.css', 'ui/app.js', 'ui/core.js', 'ui/vloei.js', 'ui/icons.js', 'ui/stats.js', 'ui/chat.js', 'ui/live.js', 'ui/server.js', 'ui/clips.js', 'ui/claude.js', 'ui/claude-nu.js', 'ui/doe.js', 'ui/video.js', 'ui/intro.js', 'ui/heel.js', 'ui/naarpc.js', 'ui/snel.js', 'ui/beeld.js', 'ui/tiktok.js', 'ui/werk.js', 'ui/rapport.js', 'ui/deel.js', 'ui/ears.js', 'ui/woorden.js', 'ui/aankondig.js', 'ui/sync.js', 'ui/when.js', 'ui/miles.js', 'ui/geld.js', 'ui/model.js', 'assets/inter.woff2', 'assets/backdrop.jpg', 'assets/avatar.png', 'assets/icon.png', 'assets/apple-icon.png', 'assets/anton.ttf', 'assets/aankondiging.jpg', 'ui/nexkern.js', 'ui/nexkern-teksten.js', 'ui/papier.js', 'assets/nk-400.ttf', 'assets/nk-600.ttf', 'assets/nk-kop.ttf'];
addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then(async (k) => {
  const old = k.filter((x) => x.startsWith('hub-') && x !== V); await Promise.all(old.map((x) => caches.delete(x))); await clients.claim();
  if (old.length) refresh(); // niet op wachten: een pagina kan pas opnieuw laden als deze versie actief is
})));
/** Een open hub vertellen dat er een nieuwe versie is. Die ververst zelf op een rustig moment. Antwoordt hij niet, dan is het een oude versie die dat nog niet kan en laden we hem opnieuw. */
async function refresh() {
  for (const c of await clients.matchAll({ type: 'window' })) {
    const ok = await new Promise((r) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => r(true); c.postMessage({ fresh: V }, [port2]); setTimeout(() => r(false), 2500); });
    if (!ok) await c.navigate?.(registration.scope).catch(() => {});
  }
}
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
