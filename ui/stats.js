// Meet je stream terwijl je live bent en vat hem daarna samen. Alles wordt hier op de pc berekend.
const MIN = 60000;
const live = { msgs: 0, who: {}, ev: [] };
/** Telt een chatbericht of gebeurtenis (sub, raid, bits) mee voor de lopende minuut. */
export function tally(m) {
  if (m.kind === 'gone') return;
  if (m.kind === 'event') live.ev.push({ at: Date.now(), text: m.text.slice(0, 140) });
  else { live.msgs++; live.who[m.name] = (live.who[m.name] || 0) + 1; if (m.bits) live.ev.push({ at: Date.now(), text: `${m.name} gaf ${m.bits} bits`, bits: m.bits }); }
}
export function upMs(t) {
  if (t.startedAt) return Date.now() - new Date(t.startedAt);
  let ms = 0; for (const [, n, u] of (t.uptime || '').matchAll(/(\d+) (day|hour|minute|second)/g)) ms += n * { day: 864e5, hour: 36e5, minute: 6e4, second: 1e3 }[u];
  return ms;
}
/** Eén meting per minuut. Geeft de afgeronde stream terug zodra je echt offline bent. */
export function record(S, t, now = Date.now()) {
  let L = S.live, done = null;
  if (L && now - L.last > (t.live ? 30 : 6) * MIN) { done = finish(S); L = null; }
  if (!t.live) { if (!L) reset(); return done; }
  if (!L) L = S.live = { id: 's' + now.toString(36), start: Math.round(now - upMs(t)), from: now, last: now, title: t.title, games: [], points: [], events: [], who: {}, f0: t.followers, f1: t.followers };
  L.points.push([Math.round((now - L.start) / MIN), t.viewers || 0, live.msgs]);
  L.last = now; L.title = t.title || L.title; if (t.followers != null) { L.f0 ??= t.followers; L.f1 = t.followers; }
  if (t.game && L.games.at(-1)?.name !== t.game) L.games.push({ name: t.game, min: Math.round((now - L.start) / MIN) });
  L.events.push(...live.ev); for (const [n, c] of Object.entries(live.who)) L.who[n] = (L.who[n] || 0) + c;
  reset(); hub.set('live', L); return done;
}
function reset() { live.msgs = 0; live.who = {}; live.ev = []; }
function finish(S) {
  const L = S.live; S.live = null; let r = null;
  if (L.points.length >= 5) { r = { ...L, end: L.last, ...summary(L) }; r.chatters = Object.keys(L.who).length; r.top = Object.entries(L.who).sort((a, b) => b[1] - a[1]).slice(0, 5); delete r.who; delete r.last; S.streams.unshift(r); hub.set('streams', S.streams); }
  hub.set('live', null); return r;
}
export function summary(s) {
  const v = s.points.map((p) => p[1]), peak = Math.max(...v, 0);
  return { avg: v.reduce((a, b) => a + b, 0) / (v.length || 1), peak, peakMin: s.points[v.indexOf(peak)]?.[0] ?? 0, msgs: s.points.reduce((a, p) => a + p[2], 0), chatters: s.chatters ?? Object.keys(s.who || {}).length, gained: s.f0 != null && s.f1 != null ? s.f1 - s.f0 : null, mins: Math.round(((s.end || s.last) - s.start) / MIN) };
}
export const clock = (s, min) => new Date(s.start + min * MIN).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
export const span = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;
export function clipsOf(S, s) {
  return (S.twitch?.clips || []).filter((c) => { const t = +new Date(c.at); return t >= s.start && t <= (s.end || s.last) + 10 * MIN; }).map((c) => ({ ...c, min: Math.max(0, Math.min((s.end || s.last) - s.start, new Date(c.at) - s.start) / MIN) })).sort((a, b) => a.min - b.min);
}
/** Punten voor de grafiek, samengevoegd tot hooguit 140 stappen. */
export function series(s, clips = []) {
  const n = Math.ceil(s.points.length / 140), items = [];
  for (let i = 0; i < s.points.length; i += n) { const g = s.points.slice(i, i + n), v = Math.round(g.reduce((a, p) => a + p[1], 0) / g.length), m = g.reduce((a, p) => a + p[2], 0); items.push({ label: clock(s, g[0][0]), value: v, bar: m, min: g[0][0], title: `${clock(s, g[0][0])}, ${span(g[0][0])} in de stream`, sub: `${v} kijkers, ${m} chatberichten` }); }
  const marks = clips.map((c) => { let i = 0; items.forEach((it, k) => { if (Math.abs(it.min - c.min) < Math.abs(items[i].min - c.min)) i = k; }); if (items[i]) items[i].sub += `, clip: ${c.title}`; return { i }; });
  return { items, marks };
}
const pct = (a, b) => Math.round(((a - b) / b) * 100);
/** Korte bevindingen in gewone taal, puur uit de cijfers. */
export function facts(S, s) {
  const out = [], m = summary(s), nl = (n) => n.toLocaleString('nl-NL', { maximumFractionDigits: 1 }), P = s.points, clips = clipsOf(S, s);
  const game = [...s.games].reverse().find((g) => g.min <= m.peakMin)?.name;
  if (m.peak) out.push(['flag', `Je piek was ${m.peak} kijkers om ${clock(s, m.peakMin)}${game ? `, tijdens ${game}` : ''}.`]);
  const prev = S.streams.filter((x) => x.start < s.start).slice(0, 5);
  if (prev.length >= 2) { const a = prev.reduce((q, x) => q + x.avg, 0) / prev.length; if (a > 0) { const d = pct(m.avg, a); out.push(['users', Math.abs(d) < 5 ? `Gemiddeld ${nl(m.avg)} kijkers, ongeveer gelijk aan je vorige ${prev.length} streams.` : `Gemiddeld ${nl(m.avg)} kijkers, ${Math.abs(d)}% ${d > 0 ? 'meer' : 'minder'} dan je vorige ${prev.length} streams.`]); } }
  // Drukste chat: een blok van 5 minuten dat duidelijk boven het gemiddelde uitkomt.
  if (P.length >= 15 && m.msgs >= 20) { let b = 0, at = 0; for (let i = 0; i + 5 <= P.length; i++) { const q = P.slice(i, i + 5).reduce((x, p) => x + p[2], 0); if (q > b) { b = q; at = P[i][0]; } } const norm = (m.msgs / P.length) * 5; if (b > norm * 1.8) out.push(['chat-circle-dots', `De chat was het drukst rond ${clock(s, at)}: ${b} berichten in 5 minuten, ${nl(b / norm)} keer zoveel als normaal. Goed moment om op clips te checken.`]); }
  // Grootste daling over 10 minuten.
  if (P.length >= 25) { let d = 0, at = 0; for (let i = 5; i + 10 < P.length - 3; i++) { const q = P[i][1] - P[i + 10][1]; if (q > d) { d = q; at = i; } } if (d >= 3 && d >= P[at][1] * 0.3) out.push(['warning', `Tussen ${clock(s, P[at][0])} en ${clock(s, P[at + 10][0])} gingen er ${d} kijkers weg. Kijk terug wat er toen gebeurde.`]); }
  if (m.gained != null && m.gained !== 0) out.push(['heart', m.gained > 0 ? `${m.gained} nieuwe volgers, dat is ${nl(m.gained / Math.max(m.mins / 60, 0.5))} per uur.` : `Je volgers gingen ${-m.gained} omlaag tijdens de stream.`]);
  if (clips.length) out.push(['video-camera', `${clips.length === 1 ? 'Er is 1 clip' : `Er zijn ${clips.length} clips`} gemaakt. De eerste om ${clock(s, clips[0].min)}, van ${clips[0].by}.`]);
  if (s.from - s.start > 10 * MIN) out.push(['clock', `De hub ging pas ${Math.round((s.from - s.start) / MIN)} minuten na de start meten, dus het begin ontbreekt.`]);
  return out;
}

/* ---------- eerdere streams ---------- */
const HOUR = 60 * MIN, day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Twitch gooit uitzendingen na een tijdje weg. De hub onthoudt daarom titel, tijd en duur. Geeft true als er iets nieuws bij kwam. */
export function keepVideos(S) {
  const H = (S.history ??= { videos: [], days: {} }); H.videos ??= []; H.days ??= {}; let news = false;
  for (const v of S.twitch?.videos || []) { const o = H.videos.find((x) => x.id === v.id); if (!o) { H.videos.push(v); news = true; } else if (o.secs !== v.secs || o.views !== v.views || o.title !== v.title) { Object.assign(o, v); news = true; } }
  return news;
}
/**
 * Alle streams, nieuwste eerst: zelf gemeten, of samengesteld uit wat Twitch nog weet.
 * Uit clips alleen is de duur niet af te leiden, dus die blijft dan leeg. Er wordt niets geschat.
 */
export function allStreams(S) {
  const H = S.history || {}, clips = S.twitch?.clips || [], follows = S.twitch?.followAt, out = S.streams.map((s) => ({ ...s, src: 'gemeten' }));
  const measured = (a, b) => S.streams.some((s) => a < s.end + 20 * MIN && b > s.start - 20 * MIN), past = [];
  for (const v of (H.videos || S.twitch?.videos || []).slice().sort((a, b) => a.at.localeCompare(b.at))) {
    const a = +new Date(v.at), b = a + v.secs * 1000, p = past.at(-1);
    // Een korte onderbreking hoort bij dezelfde stream.
    if (p && a - p.end < 30 * MIN) { p.end = Math.max(p.end, b); p.views += v.views; p.videos.push(v); } else past.push({ id: 'v' + v.id, start: a, end: b, title: v.title, views: v.views, videos: [v], src: 'twitch', known: true });
  }
  let g = null;
  for (const c of clips.slice().sort((a, b) => a.at.localeCompare(b.at))) {
    const t = +new Date(c.at); if (past.some((p) => p.known && t >= p.start && t <= p.end + 20 * MIN) || measured(t, t)) continue;
    if (g && t - g.end < 5 * HOUR) g.end = t; else past.push((g = { id: 'c' + c.id, start: t, end: t, title: '', src: 'clips' }));
  }
  if (S.live) { const i = past.findIndex((p) => p.end >= S.live.start - 20 * MIN); if (i >= 0) past.splice(i, 1); }
  for (const p of past) if (!measured(p.start, p.end)) { if (follows && p.known) p.gained = follows.filter((t) => t >= p.start && t <= p.end + 10 * MIN).length; out.push(p); }
  // Dagcijfers uit de export van Twitch horen bij de langste stream van die dag.
  const used = new Set(out.map((s) => day(s.start)));
  for (const [d, x] of Object.entries(H.days || {})) {
    const l = out.filter((s) => day(s.start) === d && s.src !== 'gemeten');
    if (l.length) { const s = l.sort((a, b) => b.end - b.start - (a.end - a.start))[0]; Object.assign(s, { avg: x.avg, peak: x.peak, msgs: x.msgs, chatters: x.chatters, csv: true, dayMins: x.mins, together: l.length > 1 }); s.gained ??= x.gained; }
    else if (!used.has(d) && (x.mins > 0 || x.avg > 0)) out.push({ id: 'd' + d, start: +new Date(d + 'T12:00'), end: +new Date(d + 'T12:00'), title: '', src: 'export', csv: true, dayMins: x.mins, avg: x.avg, peak: x.peak, msgs: x.msgs, chatters: x.chatters, gained: x.gained });
  }
  for (const s of out) { s.clips = s.src === 'export' ? [] : clips.filter((c) => { const t = +new Date(c.at); return t >= s.start && t <= s.end + (s.src === 'clips' ? 0 : 20 * MIN); }).sort((a, b) => a.at.localeCompare(b.at)).map((c) => ({ ...c, min: (new Date(c.at) - s.start) / MIN })); s.mins = s.src === 'gemeten' ? Math.round((s.end - s.start) / MIN) : s.known ? Math.round((s.end - s.start) / MIN) : s.dayMins || null; s.title ||= s.clips[0]?.title || 'Stream'; }
  return out.sort((a, b) => b.start - a.start);
}
export const METRICS = { avg: ['Kijkers', 'gemiddeld'], peak: ['Piek', 'kijkers tegelijk'], gained: ['Volgers', 'nieuwe volgers'], clips: ['Clips', 'clips'], mins: ['Duur', 'minuten'], msgs: ['Chat', 'berichten'] };
export const metric = (s, k) => (k === 'clips' ? (s.src === 'export' ? null : s.clips.length) : s[k] ?? null);

/** Leest de export van Kanaalanalyse op Twitch. Kolomnamen verschillen per taal, dus op trefwoord. */
export function readExport(text) {
  const rows = []; let row = [], cell = '', q = false; text = text.replace(/^\uFEFF/, '');
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i <= text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c ?? ''; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === undefined) { row.push(cell.replace(/\r$/, '')); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ''; } else cell += c; }
  const at = rows.findIndex((r) => r.some((x) => /^(date|datum|day|dag)\b/i.test(x.trim()))); if (at < 0) throw new Error('Ik vind geen datums in dit bestand. Is dit de export van Kanaalanalyse?');
  const head = rows[at].map((x) => x.trim().toLowerCase()), col = (...re) => { for (const r of re) { const i = head.findIndex((x) => r.test(x)); if (i >= 0) return i; } return -1; };
  const C = { date: col(/^(date|datum|day|dag)\b/), avg: col(/^(average|avg\.?) viewers/, /^gemiddeld.*kijkers/), peak: col(/^max(imum)?\.? viewers/, /^max.*kijkers/, /^peak viewers/), mins: col(/^minutes streamed/, /gestreamd/, /^time streamed/), gained: col(/^follows?$/, /^(new )?followers?$/, /^(nieuwe )?volgers$/), msgs: col(/^chat messages/, /chatberichten/), chatters: col(/^chatters/, /^unique chatters/) };
  if (C.avg < 0 && C.peak < 0) throw new Error('In dit bestand staan geen kijkerscijfers');
  const n = (v) => { v = (v || '').trim().replace(/\s/g, ''); if (!v) return null; v = sep === ';' ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, ''); const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
  const days = {};
  for (const r of rows.slice(at + 1)) {
    const raw = (r[C.date] || '').trim(), nl = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(raw), isoD = /^\d{4}-\d{2}-\d{2}/.exec(raw)?.[0], d0 = isoD || nl ? null : new Date(raw);
    // 12/25/2026 is Amerikaans, 25-12-2026 is Nederlands. Bij schuine strepen gaat de maand voorop.
    const key = isoD || (nl ? (raw.includes('/') ? `${nl[3]}-${nl[1].padStart(2, '0')}-${nl[2].padStart(2, '0')}` : `${nl[3]}-${nl[2].padStart(2, '0')}-${nl[1].padStart(2, '0')}`) : Number.isNaN(+d0) ? null : day(d0));
    if (!key || Number.isNaN(+new Date(key))) continue;
    const x = Object.fromEntries(Object.entries(C).filter(([k, i]) => k !== 'date' && i >= 0).map(([k, i]) => [k, n(r[i])])); if (x.mins > 0 || x.avg > 0 || x.peak > 0) days[key] = x;
  }
  if (!Object.keys(days).length) throw new Error('Geen dagen met een stream gevonden'); return days;
}
/** Alles wat er rond één minuut in een gemeten stream gebeurde. */
export function moment(S, s, min) {
  const P = s.points, i = P.reduce((b, p, k) => (Math.abs(p[0] - min) < Math.abs(P[b][0] - min) ? k : b), 0), p = P[i], near = (a) => P.filter((x) => x[0] > p[0] + a && x[0] <= p[0] + a + 5), old = P.filter((x) => x[0] <= p[0] - 10).at(-1);
  const five = P.filter((x) => Math.abs(x[0] - p[0]) <= 2), msgs = five.reduce((a, x) => a + x[2], 0), norm = (P.reduce((a, x) => a + x[2], 0) / P.length) * five.length;
  return { min: p[0], viewers: p[1], diff: old ? p[1] - old[1] : null, msgs, busy: norm > 0 ? msgs / norm : null, game: [...s.games].reverse().find((g) => g.min <= p[0])?.name, clips: clipsOf(S, s).filter((c) => Math.abs(c.min - p[0]) <= 5), events: s.events.filter((e) => Math.abs((e.at - s.start) / MIN - p[0]) <= 5), after: near(0).length ? near(0).at(-1)[1] - p[1] : null };
}
