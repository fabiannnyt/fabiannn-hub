// Geeft de iPhone-versie dezelfde functies als de app op de pc. Gegevens staan op de telefoon en lopen via sync.js gelijk.
import { Cloud, pick, servers, nummer } from './ui/sync.js';

const K = (n) => 'hub:' + n;
const get = (n) => { try { return JSON.parse(localStorage.getItem(K(n))); } catch { return null; } };
const put = (n, v) => { try { localStorage.setItem(K(n), JSON.stringify(v)); } catch { /* vol geheugen: de pc heeft alles nog */ } };
const BOTH = ['ideas', 'tasks', 'events', 'projects', 'nexkern', 'settings', 'wants', 'analyses', 'money', 'shelf', 'asks', 'previews', 'clipnotes', 'videos', 'facturen'];
const TAKE = ['cache', 'live', 'streams', 'twitch', 'files', 'history', 'mail', 'stage', 'clips', 'tiktok', 'werk', 'knoppen', 'claude'];
let onData = () => {}, onState = () => {}, timer = null, fast = 0;

const local = {
  read: (n) => (n === 'settings' ? (get(n) ? pick(get(n)) : null) : n === 'wants' ? get(n) || [] : get(n)),
  write(n, v) { if (n === 'settings') v = { ...get(n), ...pick(v) }; put(n, v); onData(n, structuredClone(v)); },
};
export const cloud = new Cloud({ store: { get: () => get('sync'), set: (s) => put('sync', s) }, local, both: BOTH, take: TAKE, send: ['afstand'], onState: () => onState(info()) });
const info = () => ({ on: !!cloud.session, status: cloud.status, email: cloud.session?.email || '', at: cloud.at || 0 });

async function loop() {
  clearTimeout(timer);
  if (document.visibilityState === 'visible') await cloud.tick();
  clearTimeout(timer); timer = setTimeout(loop, Date.now() < fast ? 1500 : 6000);
}
export const begin = () => { loop(); if ('serviceWorker' in navigator) push.check().catch(() => {}); document.addEventListener('visibilitychange', loop); addEventListener('online', loop); };
const forget = () => { for (const k of Object.keys(localStorage)) if (k.startsWith('hub:')) localStorage.removeItem(k); };

/* documenten: de pc stuurt een lijst met namen, bestanden zelf komen pas als je erop tikt */
const files = () => get('files') || { root: 'Claude Docs', list: [] };
const item = ([rel, size, time]) => ({ name: rel.split('/').pop(), rel, size, time, dir: false });
const norm = (r) => String(r || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
function list(rel) {
  rel = norm(rel); const { root, list: all } = files(), at = rel ? rel + '/' : '', dirs = new Map(), out = [];
  for (const f of all) { if (!f[0].startsWith(at)) continue; const rest = f[0].slice(at.length), i = rest.indexOf('/'); if (i < 0) out.push(item(f)); else { const d = rest.slice(0, i); if (!dirs.has(d)) dirs.set(d, { name: d, rel: at + d, dir: true, size: 0, time: f[2] }); } }
  const az = (a, b) => a.name.localeCompare(b.name, 'nl'); return { rel, root, items: [...[...dirs.values()].sort(az), ...out.sort(az)] };
}
const DOC = /\.(md|txt|docx?|xlsx?|pptx?|pdf|png|jpe?g|webp|gif|mp4|mov|webm|mp3|wav|csv)$/i;
async function fetchDoc(rel, ms = 60000) {
  const id = crypto.randomUUID(); put('wants', [...local.read('wants'), { id, rel, at: Date.now(), state: 'vraag' }]);
  fast = Date.now() + ms; loop();
  for (const end = Date.now() + ms; Date.now() < end;) {
    await new Promise((r) => setTimeout(r, 700)); const w = local.read('wants').find((x) => x.id === id);
    if (w?.state === 'klaar') { fast = 0; try { return await cloud.download(id); } catch { throw new Error('Downloaden lukte niet'); } }
    if (w?.state === 'fout') { fast = 0; throw new Error(w.why || 'Openen lukte niet'); }
  }
  put('wants', local.read('wants').filter((x) => x.id !== id)); throw new Error('Je pc antwoordt niet. Staat hij aan met de hub open?');
}

/* meldingen: de telefoon meldt zich aan bij de server, die stuurt ze op tijd */
const PUSH0 = { stream: 60, other: 15, leads: '10:00', morning: '10:00', miles: true, previews: true, summary: true }, unkey = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const meld = async (body) => (await cloud.call('/functions/v1/meld', { method: 'POST', token: await cloud.token(), body })).json();
const pushNow = () => ({ ...PUSH0, ...get('push')?.prefs }), tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const enroll = async (sub) => { const j = sub.toJSON(); await meld({ op: 'save', endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, tz: tz(), prefs: pushNow() }); put('push', { ...get('push'), endpoint: j.endpoint, tz: tz() }); };
const sw = async () => (await navigator.serviceWorker.ready).pushManager;
const push = {
  why: () => (!matchMedia('(display-mode: standalone)').matches && !navigator.standalone ? 'Werkt als je de hub vanaf je beginscherm opent' : !('PushManager' in globalThis && 'Notification' in globalThis) ? 'Je iPhone heeft hiervoor iOS 16.4 of nieuwer nodig' : Notification.permission === 'denied' ? 'Geblokkeerd. Zet ze aan bij Instellingen, Meldingen, Hub' : ''),
  on: () => !!get('push')?.endpoint && globalThis.Notification?.permission === 'granted', now: pushNow,
  async start() {
    if (await Notification.requestPermission() !== 'granted') throw new Error('Je hebt meldingen niet toegestaan');
    const pm = await sw(), { key } = await meld({ op: 'key' }).catch(() => { throw new Error('Aanzetten lukte niet. Heb je internet?'); });
    await enroll((await pm.getSubscription()) || (await pm.subscribe({ userVisibleOnly: true, applicationServerKey: unkey(key) }))); await meld({ op: 'test', endpoint: get('push').endpoint });
  },
  async stop() { const s = await (await sw()).getSubscription(), endpoint = get('push')?.endpoint; put('push', { prefs: pushNow() }); if (endpoint) await meld({ op: 'off', endpoint }).catch(() => {}); await s?.unsubscribe(); },
  async prefs(v) { put('push', { ...get('push'), prefs: { ...pushNow(), ...v } }); const s = await (await sw()).getSubscription(); if (s) await enroll(s); },
  test: () => meld({ op: 'test', endpoint: get('push')?.endpoint }),
  /** Apple kan het adres van de telefoon vervangen. Dan melden we hem opnieuw aan. */
  async check() { if (!push.on()) return; const s = await (await sw()).getSubscription(); if (!s) return push.start(); if (s.endpoint !== get('push').endpoint || tz() !== get('push').tz) await enroll(s); },
};

/* voorbeelden: één keer ophalen en op de telefoon bewaren */
const shown = new Map();
async function media(id) {
  if (shown.has(id)) return shown.get(id); const c = await globalThis.caches?.open('voorbeelden').catch(() => null), key = './media/' + id; let r = await c?.match(key);
  if (!r) { r = new Response(await cloud.download(id)); await c?.put(key, r.clone()).catch(() => {}); for (const k of (await c?.keys() || []).slice(0, -150)) await c.delete(k); }
  const url = URL.createObjectURL(await r.blob()); shown.set(id, url); return url;
}

/* knoppen: Spotify en OBS op je pc. Zolang Overzicht open staat, luistert de pc elke seconde mee. */
const afstand = () => get('afstand') || { open: 0, l: [] };
const knop = {
  open() { fast = Math.max(fast, Date.now() + 15e3); if (Date.now() - afstand().open > 9e3) { put('afstand', { ...afstand(), open: Date.now() }); loop(); } },
  doe(wat, op, x) { const nu = Date.now(); put('afstand', { ...afstand(), open: nu, l: [...afstand().l.filter((o) => nu - o.at < 20e3), { id: crypto.randomUUID(), wat, op, x, at: nu }].slice(-12) }); fast = nu + 15e3; loop(); },
};
/** Een vraag aan je pc over je stream, met antwoord. De sleutels van Twitch en YouTube staan alleen daar. */
async function kanaal(op, x) {
  const id = crypto.randomUUID(), nu = Date.now(); put('afstand', { ...afstand(), open: nu, l: [...afstand().l.filter((o) => nu - o.at < 20e3), { id, wat: 'kanaal', op, x, at: nu }].slice(-12) }); fast = nu + 25e3; loop();
  for (const end = nu + 25e3; Date.now() < end;) { await new Promise((r) => setTimeout(r, 200)); const a = get('knoppen')?.kanaal; if (a?.id === id) { if (a.fout) throw new Error(a.fout); return a.data; } }
  throw new Error('Je pc antwoordt niet. Staat hij aan met de hub open?');
}
const beeld = { vraag(k) { const nu = Date.now(); put('afstand', { ...afstand(), open: nu, kijk: k }); fast = nu + 20e3; loop(); } };

/* clips: het plaatje blijft op de telefoon, en ook de laatste acht clips die je hebt bekeken */
const clipUrl = new Map();
async function kept(name, key, get, max) {
  if (clipUrl.has(key)) return clipUrl.get(key); const c = await globalThis.caches?.open(name).catch(() => null), k = './media/' + key; let r = await c?.match(k);
  if (!r) { if (!get) return null; r = new Response(await get(), { headers: { 'Content-Type': key.endsWith('.jpg') ? 'image/jpeg' : 'video/mp4' } }); await c?.put(k, r.clone()).catch(() => {}); for (const x of (await c?.keys() || []).slice(0, -max)) await c.delete(x); }
  const url = URL.createObjectURL(await r.blob()); clipUrl.set(key, url); return url;
}
const clips = { photo: (id) => kept('clipfotos', `clip-${id}.jpg`, () => cloud.download(`clip-${id}.jpg`), 300), cached: (id) => kept('clips', id + '.mp4', null, 8).catch(() => null), light: (id) => kept('clips', id + '.mp4', () => fetchDoc('clip:' + id, 240000), 8), state: async () => get('clips'), on: () => {} };

/* een clip in volle kwaliteit: de pc zet hem in stukken klaar, hier worden ze weer één video om in Foto's te bewaren */
const heelIn = new Map(), tell = () => onData('wants', local.read('wants')), rust = (ms) => new Promise((r) => setTimeout(r, ms));
const heel = {
  async stuur(id) { const rel = 'heel:' + id, l = local.read('wants'), was = l.find((w) => w.rel === rel && ['vraag', 'bezig', 'klaar'].includes(w.state)); if (was) return was.id; const w = { id: crypto.randomUUID(), rel, at: Date.now(), state: 'vraag', van: 'tel' }; put('wants', [...l.filter((x) => x.rel !== rel || x.state === 'weg'), w]); tell(); loop(); return w.id; },
  have: (id) => heelIn.get(id)?.parts.length || 0, file: (id) => heelIn.get(id)?.file || null, busy: (id) => !!heelIn.get(id)?.run,
  /** Haalt de stukken op zodra ze er zijn, ook als de pc nog bezig is met de rest. */
  get(id) {
    const g = heelIn.get(id) || { parts: [], file: null, run: null }; heelIn.set(id, g); if (g.file) return Promise.resolve(g.file);
    return (g.run ??= (async () => {
      let quiet = Date.now(), bad = 0; fast = quiet + 5000; loop(); tell();
      for (;;) {
        fast = Date.now() + 5000; const w = local.read('wants').find((x) => x.id === id); if (!w || w.state === 'weg') throw new Error('Versturen is gestopt'); if (w.state === 'fout') throw new Error(w.why || 'Versturen lukte niet');
        if (w.n && g.parts.length < Math.min(w.done || 0, w.n)) {
          try { g.parts.push(await cloud.download(`${id}-${g.parts.length}`)); bad = 0; tell(); } catch { if (++bad > 6) throw new Error('Ophalen lukte niet. Heb je goed internet?'); await rust(1500); }
          quiet = Date.now(); continue;
        }
        if (w.n && w.state === 'klaar' && g.parts.length === w.n) { const file = new File(g.parts, w.name, { type: w.type }); if (file.size !== w.size) { g.parts = []; throw new Error('De clip kwam niet heel aan. Probeer het opnieuw.'); } g.file = file; return file; }
        if (w.state === 'vraag' && Date.now() - quiet > 60e3) { heel.stop(id); throw new Error('Je pc antwoordt niet. Staat hij aan met de hub open?'); }
        await rust(700);
      }
    })().finally(() => { g.run = null; setTimeout(tell, 0); }));
  },
  /** Opent het deelmenu van de iPhone. Daar staat Bewaar video. Moet meteen na een tik. */
  async bewaar(id) {
    const f = heelIn.get(id)?.file; if (!f) throw new Error('De clip is er nog niet');
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return false; throw new Error('Bewaren lukte niet. Probeer het nog eens.'); } }
    else { const u = URL.createObjectURL(f); Object.assign(document.createElement('a'), { href: u, download: f.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); }
    return true;
  },
  /** Klaar of gestopt: hier en online weg. */
  stop(id) { const w = local.read('wants').find((x) => x.id === id); heelIn.delete(id); if (!w) return tell(); put('wants', local.read('wants').map((x) => (x.id === id ? { ...x, state: 'weg' } : x))); tell(); if (w.done) cloud.discard([...Array(w.done)].map((_, i) => `${id}-${i}`)).catch(() => {}); loop(); },
};
/* een bestand van de telefoon naar de pc, ook in stukken. Staat de pc uit, dan blijft het een dag klaarstaan. */
const STUK = 16e6, bekend = new Map();
const naarPc = {
  max: 400e6, blob: (id) => bekend.get(id),
  async stuur(f) {
    if (!f.size) throw new Error('Dit bestand is leeg'); if (f.size > naarPc.max) throw new Error('Dit bestand is te groot (meer dan 400 MB)');
    const open = local.read('wants').filter((w) => (/^heel:/.test(w.rel) || w.rel === 'pc') && ['vraag', 'bezig', 'klaar'].includes(w.state)); if (open.reduce((n, w) => n + (w.size || 0), 0) + f.size > 420e6) throw new Error('Er is al veel onderweg. Wacht even tot dat binnen is.');
    const id = crypto.randomUUID(), n = Math.ceil(f.size / STUK), pad = (x) => String(x).padStart(2, '0'), d = new Date(), ext = (/\.[a-z0-9]{1,8}$/i.exec(f.name) || [''])[0], name = /^image\.|^\.|^$/i.test(f.name) ? `iPhone ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}${ext || '.jpg'}` : f.name;
    const set = (v) => { const l = local.read('wants'), w = l.find((x) => x.id === id); if (!w || w.state === 'weg') return false; put('wants', l.map((x) => (x.id === id ? { ...x, ...v } : x))); tell(); return true; };
    put('wants', [...local.read('wants'), { id, rel: 'pc', van: 'tel', at: Date.now(), state: 'bezig', name, size: f.size, n, done: 0 }]); tell();
    try {
      for (let i = 0; i < n; i++) {
        fast = Date.now() + 8000; const b = await f.slice(i * STUK, (i + 1) * STUK).arrayBuffer();
        for (let t = 1; ; t++) try { await cloud.upload(`${id}-${i}`, b, 'application/octet-stream'); break; } catch (e) { if (t > 5) throw new Error('Versturen lukte niet. Heb je goed internet?'); await rust(t * 1500); }
        if (!set({ done: i + 1, ...(i + 1 === n ? { state: 'klaar', at: Date.now() } : {}) })) { cloud.discard([...Array(i + 1)].map((_, k) => `${id}-${k}`)).catch(() => {}); return null; } loop();
      }
      return id;
    } catch (e) { heel.stop(id); throw e; }
  },
  stop: (id) => heel.stop(id),
};
Object.assign(clips, { heel, stuur: heel.stuur, stop: async (id) => heel.stop(id) });

const tiktok = { photo: (id) => kept('tiktok', `tt-${id}.jpg`, () => cloud.download(`tt-${id}.jpg`), 80), state: async () => ({ on: false }), on: () => {}, onAuth: () => {} };

const no = async () => null;
globalThis.hub = {
  phone: true, push, media, clips, tiktok,
  async all() {
    const d = Object.fromEntries([...BOTH, ...TAKE].map((n) => [n, get(n)]));
    if (d.live?.off) d.live = null; d.settings ??= {}; if (!d.settings.theme) d.settings.theme = 'dark'; return d;
  },
  async set(n, v) { if (BOTH.includes(n)) { put(n, v); clearTimeout(timer); timer = setTimeout(loop, 500); } },
  web: async (u) => { if (/^https:\/\//.test(u)) window.open(u, '_blank', 'noopener'); },
  list: async (r) => list(r), recent: async (n) => files().list.filter((f) => DOC.test(f[0])).slice(0, n || 12).map(item),
  search: async (q) => { const w = q.toLowerCase().split(/\s+/); return files().list.filter((f) => w.every((x) => f[0].toLowerCase().includes(x))).slice(0, 60).map(item); },
  knop: knop.doe, knopOpen: knop.open, kanaal, beeld, naarPc, fetchDoc, linked: async () => !!get('twitch'), onData: (f) => (onData = f), onAuth: no, onTray: no, onMax: no,
  cloud: { state: async () => info(), stop: async () => { await push.stop().catch(() => {}); await cloud.logout(); forget(); for (const n of ['voorbeelden', 'clips', 'clipfotos', 'tiktok']) await globalThis.caches?.delete(n); location.reload(); return new Promise(() => {}); }, onChange: (f) => (onState = f) },
  // Op de telefoon alleen afzender en onderwerp. De tekst blijft op de pc.
  wens: async (body) => (await cloud.call('/functions/v1/wens', { method: 'POST', token: await cloud.token(), body })).json(),
  server: (op, a) => servers(cloud, op, a), nummer: (v) => nummer(cloud, v),
  /** Een PDF naar het deelmenu van de iPhone, bijvoorbeeld naar Mail of Bestanden. */
  async pdf({ naam, bytes }) {
    const f = new File([bytes], naam, { type: 'application/pdf' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; throw new Error('Delen lukte niet. Tik nog eens.'); } }
    const u = URL.createObjectURL(f); Object.assign(document.createElement('a'), { href: u, download: naam }).click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); return true;
  },
  mail: { state: async () => ({ on: false, items: [], ...get('mail'), email: '', error: '' }), onChange: () => {}, onAuth: () => {} },
  youtube: no, twitch: no, details: no, notify: no, win: no, capture: no, autostart: no, shortcut: no, open: no, reveal: no, text: no, link: no, unlink: no, pickBackdrop: no, pickCsv: () => new Promise((ok, bad) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.txt,.tab,text/csv'; i.onchange = () => { const f = i.files[0]; if (!f) return ok(null); if (f.size > 5e6) return bad(new Error('Dit bestand is te groot')); f.text().then(ok, bad); }; i.oncancel = () => ok(null); i.click(); }), dragOut: no, pickFiles: async () => [], relOf: async () => [], missing: async () => [], shelfIdeas: no, pickRoot: no,
};
