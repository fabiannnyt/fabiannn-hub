// Regiekamer als OBS-scène: alle wedstrijden tegelijk op 1920x1080, voor de kijkers. Zonder knoppen, en zuinig omdat Minecraft ernaast draait.
import { h } from './core.js';
import { Match, KITS, clockOf } from './regie.js';
import { WebGLRenderer } from './three.js';
import { Lijn } from './regie-lijn.js';

const LAG = 2400, FIELD = { x: 478, y: 20, w: 1424, h: 988 }, GAP = 12, need = (m) => Math.floor(m.bestOf / 2) + 1, rank = (m) => (/^finale/i.test(m.titel) ? 0 : /halve/i.test(m.titel) ? 1 : /kwart/i.test(m.titel) ? 2 : m.soort === 'toernooi' ? 3 : m.soort === 'groep' ? 4 : 5);
/** Verdeelt het veld. Blijft er ruimte over, dan krijgt de belangrijkste wedstrijd die erbij. */
const layout = (n) => { const c = n < 3 ? 1 : n < 7 ? 2 : n < 13 ? 3 : 4, r = Math.max(1, Math.ceil(n / c)); return { c, r, wide: 1 + c * r - n }; };

/** Met één groot live scherm: het echte beeld uit Minecraft op een vaste plek, de rest eromheen. Rechts hooguit 3, onderaan hooguit 5; zijn het er meer, dan wisselen ze om. */
const BIG = { x: 0, y: 0, w: 1066, h: 666 }, SIDE = FIELD.w - BIG.w - GAP, LOW = FIELD.h - BIG.h - GAP, AROUND = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [2, 4], [3, 4], [3, 5]], TURN = 15000;
const around = (n) => { const [a, b] = AROUND[n], cut = (k, len) => (len - GAP * (k - 1)) / k; return [...Array.from({ length: a }, (_, i) => ({ x: BIG.w + GAP, y: i * (cut(a, BIG.h) + GAP), w: SIDE, h: cut(a, BIG.h) })), ...Array.from({ length: b }, (_, i) => ({ x: i * (cut(b, FIELD.w) + GAP), y: BIG.h + GAP, w: cut(b, FIELD.w), h: LOW }))]; };

export function scene({ now = () => Date.now(), loop = true, fps = 30, watch = () => {} } = {}) {
  let rest, rest2; const canvas = h('canvas.oc'), field = h('div.of'), news = h('div.on'), count = h('span'), el = h('div.os', {}, h('div.ot', {}, h('div.oname', {}, 'REGIEKAMER'), h('div.obar', {}, count)), field, canvas, news, h('div.or', {}, rest = h('b', {}, 'GEEN MATCHES BEZIG'), rest2 = h('span', {}, 'De volgende begint zo')));
  const r = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); r.setPixelRatio(1); r.setSize(FIELD.w, FIELD.h, false); r.setScissorTest(true); const M = new Map(), V = new Map(); let last = now(), shown = true, prev = 0, raf = 0;
  function tile(m) {
    const x = {}, side = (i) => { const s = { won: null }; s.el = h('div.oside', { class: i ? 'b' : 'a' }, h('div.on1', {}, s.name = h('b'), s.hp = h('span')), h('div.obr', {}, s.late = h('i.na'), s.bar = h('i'))); return s; };
    x.sides = [side(0), side(1)]; x.score = h('div.osc', {}, x.s0 = h('b'), x.s1 = h('b')); x.info = h('div.oinf'); x.view = h('div.ov'); x.mid = h('div.om'); x.el = h('div.otile', {}, h('div.oh', {}, x.sides[0].el, x.score, x.sides[1].el), x.view, x.info, x.mid); return x;
  }
  function place() {
    const n = M.size, { c, r: rows, wide } = layout(n); el.classList.toggle('stil', !n); el.dataset.maat = rows > 3 || c > 3 ? 'xs' : c > 2 ? 's' : rows > 2 ? 'm' : 'l'; const cast = M.get(castId); el.classList.toggle('groot', !!cast); if (cast) return placeBig(cast, n); field.style.gridTemplateColumns = `repeat(${c},minmax(0,1fr))`; field.style.gridTemplateRows = `repeat(${rows},minmax(0,1fr))`; count.textContent = n === 1 ? '1 MATCH LIVE' : `${n} MATCHES LIVE`;
    [...M.values()].sort((a, b) => rank(a.first) - rank(b.first) || a.id - b.id).forEach((q, i) => { const x = V.get(q.id); x.small = false; x.el.classList.remove('klein', 'live', 'smal'); for (const k of ['left', 'top', 'width', 'height']) x.el.style[k] = ''; q.size = c > 3 ? 1.45 : c > 2 ? 1.35 : rows > 2 ? 1.2 : 1; q.zoom = n < 3 ? .8 : .66; x.el.style.order = i; x.el.style.gridColumn = i || wide < 2 ? '' : `span ${Math.min(wide, c)}`; if (!x.el.isConnected) field.append(x.el); }); boxes = null;
  }
  const spot = (x, b) => { for (const [k, v] of Object.entries({ left: b.x, top: b.y, width: b.w, height: b.h })) x.el.style[k] = v + 'px'; x.small = b !== BIG; x.el.classList.toggle('klein', x.small); x.el.classList.toggle('live', !x.small); x.el.classList.toggle('smal', b.w < 300); if (!x.el.isConnected) field.append(x.el); };
  function placeBig(cast, n) {
    const l = [...M.values()].filter((q) => q !== cast).sort((a, b) => rank(a.first) - rank(b.first) || a.id - b.id), k = Math.min(8, l.length), P = around(k); el.dataset.maat = 'l'; turn = l.length > k ? Math.floor(now() / TURN) : 0; count.textContent = n === 1 ? '1 MATCH LIVE' : `${n} MATCHES LIVE`; boxes = null;
    l.forEach((q, i) => { const x = V.get(q.id), at = (((i - turn) % l.length) + l.length) % l.length; if (at < k) { spot(x, P[at]); q.size = P[at].w > 600 ? 1.1 : 1.5; q.zoom = .7; } else x.el.remove(); }); spot(V.get(cast.id), BIG);
  }
  let turn = 0, boxes = null; const measure = () => { const f = canvas.getBoundingClientRect(), k = FIELD.w / f.width; boxes = new Map([...V].map(([id, x]) => { const b = x.view.getBoundingClientRect(); return [id, { x: (b.x - f.x) * k, y: FIELD.h - (b.bottom - f.y) * k, w: b.width * k, h: b.height * k }]; })); };
  const say = (e, m) => { if (e.s !== 'kill') { const p = m.spelers.find((x) => x.n === e.wie); if (p) e = { ...e, wie: m.teams[p.team].naam, team: p.team }; } const s = (n) => { const i = e.team ?? m.spelers.find((x) => x.n === n)?.team; return h('b', { class: i == null ? '' : 'ab'[i] }, n); }; news.prepend(h('div', { class: e.s }, ...(e.s === 'kill' ? [e.door ? s(e.door) : 'De arena', h('i', {}, 'schakelt uit'), s(e.wie)] : [s(e.wie), h('i', {}, e.s === 'ronde' ? 'wint de ronde' : 'wint de match')]))); while (news.children.length > 5) news.lastChild.remove(); const x = V.get(m.id); if (e.s !== 'kill') x.win = { n: e.wie, until: e.t + 3200, all: e.s === 'klaar' }; };
  // Waar je caster-camera is. Vertrekt hij, dan blijft het grote scherm nog zes tellen staan, zodat het niet knippert tussen twee matches.
  let castId = null, castAt = 0; const cast = (c, t, l) => { const id = c && l.some((m) => m.id === c.match) ? c.match : null; if (id != null) castAt = t; const to = id ?? (t - castAt > 6000 || !l.some((m) => m.id === castId) ? null : castId); const moved = to !== castId; castId = to; const x = V.get(to); if (x) x.view.dataset.oog = c?.speler ? `LIVE   ${c.speler}` : 'LIVE BEELD'; return moved; };
  function feed(msg) { const seen = new Set(); let fresh = !M.size && !msg.matches.length; for (const m of msg.matches) { seen.add(m.id); let q = M.get(m.id); if (!q) { q = new Match(m); q.first = m; q.pitch = .78; q.onEvent = say; M.set(m.id, q); V.set(m.id, tile(m)); fresh = true; } q.feed(m, msg.t, msg.stap); q.seen = msg.t; } for (const [id, q] of M) if (!seen.has(id) && msg.t - q.seen > 5000) { V.get(id).el.remove(); q.scene.clear(); M.delete(id); V.delete(id); fresh = true; } if (cast(msg.caster, msg.t, msg.matches) || fresh) place(); }
  const put = (n, k, v) => { if (n['_' + k] !== v) { n['_' + k] = v; k === 'w' ? (n.style.transform = `scaleX(${v})`) : (n.textContent = v); } };
  function label(q, x, t) {
    const m = q.now; if (!m) return; let danger = false; x.sides.forEach((s, i) => {
      const l = [...q.people.values()].filter((o) => o.s.team === i), alive = l.filter((o) => !o.dead), hp = alive.reduce((a, o) => a + o.hp, 0), max = l.reduce((a, o) => a + (o.s.max || 20), 0) || 1; put(s.name, 't', m.teams[i].naam); put(s.hp, 't', l.length > 1 ? `${alive.length} over` : alive.length ? (Math.ceil(hp) / 2).toLocaleString('nl-NL') + ' ♥' : 'uit'); put(s.bar, 'w', Math.round(Math.min(1, hp / max) * 200) / 200); s.slow = Math.max(hp / max, (s.slow ?? 1) - .012); put(s.late, 'w', Math.round(Math.min(1, s.slow) * 200) / 200); if (hp > 0 && hp / max < .3) danger = true; });
    put(x.s0, 't', m.stand[0]); put(x.s1, 't', m.stand[1]); put(x.info, 't', x.small ? [m.titel, m.staat === 'GEVECHT' ? clockOf(m.tijd) : ''].filter(Boolean).join('   ') : [m.titel, KITS[m.kit] || (m.kit || '').replace(/^./, (c) => c.toUpperCase()), m.bestOf > 1 ? `eerst tot ${need(m)}` : '', m.staat === 'GEVECHT' ? clockOf(m.tijd) : ''].filter(Boolean).join('   '));
    const mid = m.staat === 'AFTELLEN' ? String(m.teller) : x.win && t < x.win.until ? `${x.win.n} WINT${x.win.all ? '!' : ''}` : m.staat === 'INTRO' ? 'BEGINT ZO' : m.staat === 'WACHT_OP_SPELER' ? 'WACHT OP SPELER' : ''; if (x.mid._t !== mid) { x.mid._t = mid; x.mid.replaceChildren(mid ? h('span', {}, mid) : ''); } x.el.classList.toggle('heet', danger && m.staat === 'GEVECHT'); const f = q.flash > .02 ? q.flash.toFixed(2) : '0'; if (x.fl !== f) x.el.style.setProperty('--fl', (x.fl = f));
  }
  function draw(fixed) { const t0 = now(), dt = fixed ?? Math.max(0, Math.min(.1, (t0 - last) / 1000)), t = t0 - LAG; last = t0; if (!boxes) measure(); r.setScissor(0, 0, FIELD.w, FIELD.h); r.setClearColor(0, 0); r.clear(); if (el.classList.contains('groot') && M.size > 9 && Math.floor(t0 / TURN) !== turn) { place(); measure(); } for (const [id, q] of M) { const b = boxes.get(id), big = id === castId; if (!b || !b.w) { q.tick(t, dt, false); continue; } q.cam.aspect = b.w / b.h; q.cam.updateProjectionMatrix(); const at = big ? t0 - 150 : t; q.tick(at, dt, false); label(q, V.get(id), at); if (!q.A || big) continue; r.setViewport(b.x, b.y, b.w, b.h); r.setScissor(b.x, b.y, b.w, b.h); r.render(q.scene, q.cam); } }
  // Tekent alleen als de scène echt in beeld is. Daarbuiten vraagt hij de server ook niets.
  const step = (t) => { raf = requestAnimationFrame(step); if (t - prev < 1000 / fps - 2) return; prev = t; draw(); }, on = (v) => { if (v === shown && (raf || !loop)) return; shown = v; cancelAnimationFrame(raf); raf = 0; if (v && loop) { last = now(); raf = requestAnimationFrame(step); } watch(v); };
  addEventListener('obsSourceVisibleChanged', (e) => on(e.detail.visible)); document.addEventListener('visibilitychange', () => on(!document.hidden)); addEventListener('resize', () => (boxes = null)); shown = null; on(!document.hidden); place();
  return { el, feed, draw, matches: M, info: r.info, on, now: () => now(), rust: (a, b) => { rest.textContent = a; rest2.textContent = b; } };
}
/** De echte pagina voor OBS: de sleutel staat in een los bestand ernaast, dat de hub op de pc maakt. */
export function start(key, url) {
  let S; const SAY = { verbinden: ['VERBINDEN', 'Een paar tellen'], klaar: ['GEEN MATCHES BEZIG', 'De volgende begint zo'], sleutel: ['NOG NIET GEKOPPELD', 'Zet je hub aan op je pc en log in'], fout: ['VERBINDEN', 'Even geen verbinding, ik probeer het opnieuw'] }, say = (s) => { S?.rust(...SAY[s]); document.documentElement.dataset.lijn = s; };
  const lijn = new Lijn({ key, url, onMessage: (m) => S.feed(m), onState: say }), good = /^[0-9a-f]{64}$/.test(key || '');
  S = scene({ now: () => lijn.now(), watch: (v) => { if (good) v ? lijn.start() : lijn.stop(); } }); say(good ? 'verbinden' : 'sleutel');
  // Zet de hub een nieuwe pagina of sleutel klaar, dan ververst hij zichzelf. In OBS hoeft dan niets te gebeuren.
  const versie = window.REGIE_VERSIE; setInterval(() => { const s = document.createElement('script'); s.src = 'versie.js?' + Date.now(); s.onload = () => { s.remove(); if (window.REGIE_VERSIE !== versie) location.reload(); }; s.onerror = () => s.remove(); document.head.append(s); }, 30000);
  return { ...S, lijn };
}
