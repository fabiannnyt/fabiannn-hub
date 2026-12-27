// De pagina Cijfers: elke week hetzelfde overzicht voor Twitch, YouTube en TikTok, en wat bij jou het beste werkt. Alles wordt hier berekend, er wordt niets geschat.
import { h, icon, nf, big, dateNL, segment, lineChart, empty, iso, short } from './core.js';
import { allStreams, span } from './stats.js';

const DAY = 864e5, WD = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const sum = (a) => a.reduce((x, y) => x + y, 0), mean = (a) => (a.length ? sum(a) / a.length : 0), n1 = (x) => x.toLocaleString('nl-NL', { maximumFractionDigits: x < 10 ? 1 : 0 });
const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const many = (n, one, more) => `${nf(n)} ${n === 1 ? one : more}`, cap = (t) => t[0].toUpperCase() + t.slice(1);
export const bare = (t) => t.replace(/#\S+/g, '').replace(/!\w+/g, '').replace(/[🔴]/gu, '').replace(/\s+/g, ' ').trim() || 'Zonder tekst';
/** Maandag van de week waar een moment in valt. n schuift hele weken op, ook goed bij zomertijd. */
export const monday = (t = Date.now(), n = 0) => { const d = new Date(t); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + n * 7); };
export const weekNr = (t) => { const d = new Date(t); d.setDate(d.getDate() + 3); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round((d - new Date(j.getFullYear(), 0, 4 - ((j.getDay() + 6) % 7) + 3)) / (7 * DAY)); };

/** YouTube geeft alleen de laatste 15 video's en geen cijfers van vroeger. De hub bewaart ze daarom zelf. Geeft true bij nieuws. */
export function keepYt(S, more, now = new Date()) {
  const Y = S.cache.youtube, H = (S.history ??= { videos: [], days: {} }), K = (H.yt ??= { v: {}, days: {} }), was = JSON.stringify(K); if (!Y?.videos) return false;
  for (const x of [...(more || []), ...Y.videos]) K.v[x.id] = { ...K.v[x.id], title: x.title, at: +new Date(x.published), views: x.views, likes: x.likes, ...(x.dur ? { dur: x.dur } : {}) };
  K.days[iso(now)] = [Y.subs, sum(Object.values(K.v).map((x) => x.views)), Object.keys(K.v).length];
  return JSON.stringify(K) !== was;
}

/** Alles wat je plaatste, per kanaal in dezelfde vorm. */
function posts(S, ch) {
  if (ch === 'tiktok') return (S.tiktok?.videos || []).map((v) => ({ id: v.id, at: v.at, title: v.title, views: v.views, acts: v.likes + v.comments + v.shares, dur: v.dur }));
  const m = new Map(Object.entries(S.history?.yt?.v || {})); for (const v of S.cache.youtube?.videos || []) m.set(v.id, { ...m.get(v.id), title: v.title, at: +new Date(v.published), views: v.views, likes: v.likes });
  return [...m].map(([id, v]) => ({ id, at: v.at, title: v.title, views: v.views, acts: v.likes, dur: v.dur }));
}
/** Groei uit dagmetingen. De laatste meting vóór de week telt als begin. Zonder tweede meting is er niets te zeggen. */
function grew(days, i, from, to) {
  const k = Object.keys(days || {}).filter((d) => days[d]?.[i] != null).sort(), a = iso(new Date(from)), b = iso(new Date(to)), inside = k.filter((d) => d >= a && d < b), base = k.filter((d) => d < a).at(-1), end = inside.at(-1), start = base || inside[0];
  return !end || start === end ? null : { n: days[end][i] - days[start][i], since: base ? null : start };
}
/** Eén week, voor elk kanaal dezelfde vakjes. */
export function week(S, from) {
  const to = monday(from, 1), w = (t) => t >= from && t < to, st = allStreams(S).filter((s) => w(s.start)).sort((a, b) => a.start - b.start), T = S.twitch;
  const mins = st.every((s) => s.mins != null) ? sum(st.map((s) => s.mins)) : null, seen = st.filter((s) => s.avg != null), chat = st.filter((s) => s.msgs != null);
  const vids = (ch, days, vi) => { const p = posts(S, ch).filter((x) => w(x.at)).sort((a, b) => b.views - a.views), all = grew(days, vi, from, to); return { made: p.length, posts: p, views: sum(p.map((x) => x.views)), acts: sum(p.map((x) => x.acts)), fol: grew(days, 0, from, to), all, best: p[0] || null }; };
  return { from, to, now: Date.now() < to,
    twitch: { made: st.length, streams: st, mins, fol: T?.followAt ? { n: T.followAt.filter(w).length } : null, avg: seen.length ? sum(seen.map((s) => s.avg * (s.mins || 1))) / sum(seen.map((s) => s.mins || 1)) : null, seen: seen.length, msgs: chat.length ? sum(chat.map((s) => s.msgs)) : null, chat: chat.length, clips: (T?.clips || []).filter((c) => w(+new Date(c.at))).length, best: seen.slice().sort((a, b) => b.avg - a.avg)[0] || null },
    youtube: vids('youtube', S.history?.yt?.days, 1), tiktok: vids('tiktok', S.tiktok?.days, 2) };
}

/* ---------- wat werkt ---------- */
const TIME = [['6 tot 12 uur', 6, 12], ['12 tot 17 uur', 12, 17], ['17 tot 20 uur', 17, 20], ['20 tot 24 uur', 20, 24], ["'s Nachts", 0, 6]];
const LEN = { tiktok: [['Tot 15 seconden', 0, 15], ['15 tot 25 seconden', 15, 25], ['25 tot 35 seconden', 25, 35], ['Langer dan 35 seconden', 35, 1e9]], youtube: [['Tot 1 minuut', 0, 61], ['1 tot 8 minuten', 61, 480], ['8 tot 12 minuten', 480, 720], ['12 tot 20 minuten', 720, 1200], ['Langer dan 20 minuten', 1200, 1e9]], twitch: [['Korter dan 1,5 uur', 0, 90], ['1,5 tot 2 uur', 90, 120], ['2 tot 3 uur', 120, 180], ['Langer dan 3 uur', 180, 1e9]] };
const STOP = new Set('hoe een het dat die deze van voor met mijn naar maar niet meer ook nog door bij tot iedereen allemaal zijn alleen mag live stream dag ons wij jij ben and the pov your you fabian fabiannn is op de ik en in om te wat wie waar was werd'.split(' '));
/** Onderwerpen uit hashtags, en zonder hashtags uit woorden die vaker terugkomen. Wat bijna overal bij staat zegt niets. */
function topics(list, ch) {
  const of = list.map((x) => {
    if (!x.title) return [];
    const tags = [...new Set((x.title.toLowerCase().match(/#[\p{L}\d_]+/gu) || []))].filter((t) => !/^#(fabian|creator|streamer|fyp|foryou|voorjou)/.test(t)); if (ch === 'tiktok') return tags;
    const t = bare(x.title).toLowerCase(), smp = [...t.matchAll(/([\p{L}\d]+) smp/gu)].filter((m) => !STOP.has(m[1])).map((m) => m[1] + ' smp'), rest = t.replace(/([\p{L}\d]+) smp/gu, '');
    return [...new Set([...smp, ...(rest.match(/[\p{L}\d]{3,}/gu) || []).filter((q) => !STOP.has(q) && !/^\d+$/.test(q))])];
  });
  const count = {}; for (const l of of) for (const t of l) count[t] = (count[t] || 0) + 1;
  const keep = Object.entries(count).filter(([, n]) => n >= 3 && n <= list.length * 0.7).sort((a, b) => b[1] - a[1]).slice(0, 7).map((x) => x[0]);
  return keep.map((t) => [t[0] === '#' ? t : t.split(' ').map((q) => (q === 'pvp' ? 'PvP' : /^(smp|gta)$/.test(q) ? q.toUpperCase() : cap(q))).join(' '), list.filter((_, i) => of[i].includes(t))]);
}
/**
 * Per lengte, tijd, dag en onderwerp hoeveel iets meestal doet. 'Meestal' is de middelste waarde, zodat één uitschieter het beeld niet bepaalt.
 * Een uitspraak komt er alleen als er genoeg voorbeelden zijn en het ook klopt binnen dezelfde periode, want anders meet je vooral een goede maand.
 */
export function works(S, ch, now = Date.now()) {
  let list, unit, mid = median, few = ch === 'tiktok' ? 5 : 3;
  if (ch === 'twitch') {
    const all = allStreams(S), seen = all.filter((s) => s.avg != null), F = S.twitch?.followAt || [], byDay = new Map(); unit = seen.length >= 8 ? 'kijkers' : 'nieuwe volgers'; mid = mean; few = 4;
    for (const s of (seen.length >= 8 ? seen : all).filter((x) => x.end < now - 6 * 36e5 || x.src !== 'clips')) { const d = new Date(s.start - 6 * 36e5); d.setHours(6, 0, 0, 0); const o = byDay.get(+d); if (!o || (s.mins || 0) > (o.dur || 0)) byDay.set(+d, { id: s.id, at: s.start, title: /[🔴]/u.test(s.title) || s.src !== 'clips' ? s.title : '', dur: s.mins, sure: s.src !== 'clips' && s.src !== 'export', views: unit === 'kijkers' ? s.avg : F.filter((t) => t >= +d && t < +d + DAY).length }); }
    list = [...byDay.values()]; if (unit !== 'kijkers' && !F.length) list = [];
  } else { unit = 'weergaven'; list = posts(S, ch).filter((x) => x.at < now - (ch === 'tiktok' ? 3 : 7) * DAY); }
  list.sort((a, b) => a.at - b.at); const usual = mid(list.map((x) => x.views));
  // Vergelijken met wat je in dezelfde periode plaatste.
  list.forEach((x, i) => { const near = list.slice(Math.max(0, i - 10), i + 11).map((q) => q.views); x.rel = x.views / (mid(near) || 1); });
  const pack = (rows, base) => rows.map(([label, l]) => { const rest = base.filter((x) => !l.includes(x)); return { label, n: l.length, value: mid(l.map((x) => x.views)), few: l.length < few, up: rest.length ? mid(l.map((x) => x.views)) / (mid(rest.map((x) => x.views)) || 1) : 1, fair: rest.length ? mid(l.map((x) => x.rel)) / (mid(rest.map((x) => x.rel)) || 1) : 1, rest: mid(rest.map((x) => x.views)) }; }).filter((r) => r.n);
  const cut = (B, l, val) => pack(B.map(([t, a, b]) => [t, l.filter((x) => val(x) >= a && val(x) < b)]), l), timed = ch === 'twitch' ? list.filter((x) => x.sure) : list, long = timed.filter((x) => x.dur);
  const dims = [
    { id: 'len', name: 'Lengte', ic: 'clock', rows: cut(LEN[ch], long, (x) => x.dur), of: long.length },
    { id: 'tijd', name: ch === 'twitch' ? 'Begintijd' : 'Tijdstip', ic: 'bell', rows: cut(TIME, timed, (x) => new Date(x.at).getHours()), of: timed.length },
    { id: 'dag', name: 'Dag', ic: 'calendar-blank', rows: pack([1, 2, 3, 4, 5, 6, 0].map((d) => [cap(WD[d]), list.filter((x) => new Date(ch === 'twitch' ? x.at - 6 * 36e5 : x.at).getDay() === d)]), list), of: list.length },
    { id: 'over', name: 'Onderwerp', ic: 'chat-centered-text', rows: pack(topics(list, ch), list).sort((a, b) => b.value - a.value), of: list.filter((x) => x.title).length },
  ];
  for (const d of dims) { d.thin = d.of < few * 2 || d.rows.filter((r) => !r.few).length < 2; d.best = d.thin ? null : d.rows.filter((r) => !r.few && r.n >= few && r.up >= 1.2 && (d.id === 'over' || r.fair >= 1.1)).sort((a, b) => b.value - a.value)[0] || null; }
  return { list, usual, unit, dims, ch };
}
const val = (W, v) => (W.ch === 'twitch' ? n1(v) : nf(v));
/** Een uitkomst in één zin. */
function say(W, d) {
  const b = d.best, w = W.ch === 'twitch' ? `gemiddeld ${val(W, b.value)} ${W.unit}` : `meestal ${val(W, b.value)} weergaven`, rest = `De rest: ${val(W, b.rest)}.`, what = W.ch === 'twitch' ? 'Streams' : "Video's";
  if (d.id === 'len') return `${what} van ${b.label[0].toLowerCase() + b.label.slice(1)} halen ${w}. ${rest}`.replace('van langer', 'langer').replace('van korter', 'korter').replace('van tot', 'tot');
  if (d.id === 'tijd') return `${W.ch === 'twitch' ? 'Beginnen' : 'Plaatsen'} ${/Nachts/.test(b.label) ? "'s nachts" : 'tussen ' + b.label.replace(' tot ', ' en ')} geeft ${w}. ${rest}`;
  if (d.id === 'dag') return `${b.label} is je sterkste dag, met ${w}. ${rest}`;
  return `${b.label} doet het goed, met ${w}. ${rest}`;
}

/** Wat er die week goed ging, en één tip. Alleen uit de cijfers. */
export function advice(S, W, before) {
  const good = [], { twitch: t, youtube: y, tiktok: k } = W, U = works(S, 'tiktok'), V = works(S, 'youtube'), old = before.slice(0, 4), f = old.map((x) => x.twitch.fol?.n).filter((x) => x != null);
  if (t.fol?.n > 0) { const a = mean(f); good.push(['twitch-logo', `${many(t.fol.n, 'nieuwe volger', 'nieuwe volgers')} op Twitch${f.length === 4 ? (t.fol.n > Math.max(...f) ? ', je beste week van de laatste vijf' : t.fol.n > a * 1.1 ? `, meer dan je gemiddelde van ${n1(a)}` : `, gemiddeld heb je er ${n1(a)} per week`) : ''}.`]); }
  if (t.best && t.seen > 1) good.push(['broadcast', `Je drukste stream was ${WD[new Date(t.best.start).getDay()]}, met gemiddeld ${n1(t.best.avg)} kijkers.`]);
  for (const [c, u, ic] of [[y, V, 'youtube-logo'], [k, U, 'tiktok-logo']]) if (c.best && u.usual) { const q = c.best.views / u.usual; if (q >= 1.2) good.push([ic, `"${bare(c.best.title)}" deed ${n1(q)} keer zoveel als normaal, met ${nf(c.best.views)} weergaven.`]); else if (q >= 0.35) good.push([ic, `"${bare(c.best.title)}" kreeg ${nf(c.best.views)} weergaven. Normaal is ${nf(u.usual)}, en hij loopt nog door.`]); }
  if (k.fol?.n > 0) good.push(['tiktok-logo', `${many(k.fol.n, 'volger', 'volgers')} erbij op TikTok.`]);
  const L = U.dims[0].best, D = U.dims[1].best, B = U.dims[2].best, how = [L && (/^\d/.test(L.label) ? 'van ' : '') + L.label.toLowerCase().replace(/^tot/, 'korter dan'), D && !/Nachts/.test(D.label) && `geplaatst tussen ${D.label.replace(' tot ', ' en ')}`].filter(Boolean).join(', '), past = mean(old.map((x) => x.tiktok.made)), clips = t.clips;
  let tip;
  if (S.tiktok && U.list.length >= 10 && k.made < 3) tip = `Je zette ${k.made ? many(k.made, 'video', "video's") : "geen video's"} op TikTok. Eén video haalt bij jou meestal ${nf(U.usual)} weergaven, dus ${k.made ? 'twee of drie' : 'een paar'} per week tikt aan.${how ? ` Het best werken video's ${how}.` : ''}`;
  else if (!t.made) tip = 'Je streamde deze week niet. Zet je volgende stream alvast in je agenda, dan weten je kijkers wanneer je er bent.';
  else if (L || B) tip = `Op TikTok werken ${L ? `video's ${/^\d/.test(L.label) ? 'van ' : ''}${L.label.toLowerCase()}` : `video's op ${B.label.toLowerCase()}`} bij jou het best. Probeer er daar volgende week twee van.`;
  else tip = 'Houd je tempo vast. Hoe meer je plaatst, hoe beter de hub ziet wat bij jou werkt.';
  return { good: good.slice(0, 4), tip };
}

/* ---------- de pagina ---------- */
let off = null, tab = 'week', chan = 'tiktok';
const CH = { twitch: ['Twitch', 'twitch-logo', 'mag', '#fff'], youtube: ['YouTube', 'youtube-logo', 'cha', '#ff5f8f'], tiktok: ['TikTok', 'tiktok-logo', 'tik', '#ff4d74'] };
export const period = (a, m = 'long') => { const b = new Date(monday(a, 1) - 36e5), x = new Date(a); return `${x.getDate()}${x.getMonth() === b.getMonth() ? '' : ' ' + dateNL(x, { month: m })} t/m ${dateNL(b, { day: 'numeric', month: m })}`; };

export function rapportPage({ S, rerender, go, web, open, share }) {
  if (open) { tab = open.tab || tab; if (open.tab === 'week') off = null; if (open.kanaal) chan = open.kanaal; }
  const tools = [share && h('button.pill', { onclick: () => share(tab === 'week' ? { kind: 'week', from: off == null ? undefined : monday(Date.now(), off) } : { kind: chan === 'twitch' ? 'stream' : chan }) }, icon('image'), 'Deelkaart'), segment([['week', 'Weekrapport'], ['werkt', 'Wat werkt']], tab, (k) => { tab = k; rerender(); document.querySelector('#view')?.scrollTo(0, 0); })].filter(Boolean);
  return { tools, body: tab === 'week' ? weekBody() : worksBody() };

  function weekBody() {
    // Op maandag en dinsdag is de nieuwe week nog bijna leeg, dan begin je bij de vorige.
    off ??= [1, 2].includes(new Date().getDay()) ? -1 : 0;
    const at = (n) => week(S, monday(Date.now(), n)), W = at(off), old = [1, 2, 3, 4, 5, 6, 7].map((i) => at(off - i)), P = old[0], A = advice(S, W, old), eight = [W, ...old].reverse(), move = (n) => { off = Math.max(-51, Math.min(0, off + n)); rerender(); };
    const line = (l, v, was) => h('div.rprow', {}, h('span.dim', {}, l), h('b.num', { class: v == null ? 'dim' : '' }, v ?? 'niet gemeten'), h('span.faint.num', { title: 'De week ervoor' }, was ?? ''));
    const card = (id, d, lead, sub, rows, value, tip, best) => h('div.card.lift.pop.rpc', { class: CH[id][2], style: `--d:${d}`, tabindex: 0, role: 'link', 'aria-label': CH[id][0], onclick: () => go(id === 'twitch' ? 'streams' : id), onkeydown: (e) => e.key === 'Enter' && e.target === e.currentTarget && go(id === 'twitch' ? 'streams' : id) },
      h('h3', {}, icon(CH[id][1]), CH[id][0], icon('caret-right')), h('div.row', {}, lead == null ? h('div.big', {}, '?') : big(lead), h('span.dim', { style: 'font-size:.78rem' }, sub)),
      h('div.rpchart', {}, lineChart(eight.map((x) => ({ label: dateNL(x.from), value: value(x), title: `Week ${weekNr(x.from)}`, sub: tip(x), from: x.from })), { color: CH[id][3], onpick: (x) => { off = Math.round((x.from - monday()) / (7 * DAY)); rerender(); } })),
      h('div.rprows', {}, h('div.rprow.rphead', {}, h('span'), h('span', {}, W.now ? 'tot nu toe' : `week ${weekNr(W.from)}`), h('span', {}, `week ${weekNr(P.from)}`)), ...rows), h('div.rpbest', {}, best ? [h('span.dim', {}, 'Beste'), h('span.cut', { title: best[0] }, best[0]), h('b.num', {}, best[1])] : h('span.dim', {}, id === 'twitch' ? 'Geen stream gemeten' : "Geen nieuwe video's")));
    const F = (x) => x.fol && `${x.fol.n > 0 ? '+' : ''}${nf(x.fol.n)}`, N = (n) => (n == null ? null : nf(n)), t = W.twitch, y = W.youtube, k = W.tiktok, up = (x) => x.all && `${x.all.n > 0 ? '+' : ''}${nf(x.all.n)}`;
    const vid = (id, d, c, p, fol, acts) => card(id, d, c.views, c.made ? "weergaven op nieuwe video's" : "weergaven, geen nieuwe video's", [line(fol, F(c), F(p)), line("Video's", nf(c.made), nf(p.made)), line(acts, nf(c.acts), nf(p.acts)), line('Alle video\'s samen', up(c), up(p))], (x) => x[id].views, (x) => `${nf(x[id].views)} weergaven, ${many(x[id].made, 'video', "video's")}`, c.best && [bare(c.best.title), nf(c.best.views)]);
    const since = [y, k].some((c) => !c.fol) && !W.now;
    return [
      h('div.card.pop.rptop', {}, h('div.row', {}, h('button.rb', { 'aria-label': 'Week eerder', disabled: off <= -51, onclick: () => move(-1) }, icon('caret-left')), h('div.grow', { style: 'min-width:0' }, h('div.big', {}, `Week ${weekNr(W.from)}`), h('div.dim', { style: 'font-size:.82rem' }, period(W.from) + (W.now ? ', loopt nog' : ''))), h('button.rb', { 'aria-label': 'Week later', disabled: off >= 0, onclick: () => move(1) }, icon('caret-right'))),
        h('div.rpsay', {}, h('div', {}, h('h3', {}, 'Wat goed ging'), A.good.length ? A.good.map(([ic, x]) => h('div.rpg', {}, icon(ic), h('span', {}, x))) : h('div.dim', {}, W.now ? 'Deze week is net begonnen.' : 'In deze week is weinig gemeten.')), h('div.rptip', {}, h('h3', {}, icon('lightbulb'), W.now ? 'Tip voor deze week' : 'Tip voor de week erna'), h('div', {}, A.tip)))),
      h('div.grid.g3.rpg3', {},
        card('twitch', 1, t.fol?.n, t.fol?.n === 1 ? 'nieuwe volger' : 'nieuwe volgers', [line(t.seen && t.seen < t.made ? `Kijkers, uit ${t.seen} van ${t.made} streams` : 'Kijkers gemiddeld', t.avg == null ? null : n1(t.avg), P.twitch.avg == null ? null : n1(P.twitch.avg)), line('Streams', nf(t.made), nf(P.twitch.made)), line('Uren live', t.made && t.mins == null ? null : span(t.mins || 0), P.twitch.mins == null ? null : span(P.twitch.mins)), line('Chatberichten', N(t.msgs), N(P.twitch.msgs))], (x) => x.twitch.fol?.n || 0, (x) => `${many(x.twitch.fol?.n || 0, 'nieuwe volger', 'nieuwe volgers')}, ${many(x.twitch.made, 'stream', 'streams')}`, t.best && [bare(t.best.title), `${n1(t.best.avg)} kijkers`]),
        vid('youtube', 2, y, P.youtube, 'Nieuwe abonnees', 'Likes'), vid('tiktok', 3, k, P.tiktok, 'Nieuwe volgers', 'Likes en reacties')),
      h('div.card.pop', { style: '--d:4;margin-top:.75rem' }, h('h3', {}, 'Eerdere weken'), h('div.rpt', { role: 'table' }, h('div.rptr.rphead', { role: 'row' }, ['Week', 'Streams', 'Volgers Twitch', 'YouTube', 'TikTok'].map((x) => h('span', { role: 'columnheader' }, x))), eight.slice().reverse().map((x) => h('button.rptr', { role: 'row', class: x.from === W.from ? 'on' : '', onclick: () => { off = Math.round((x.from - monday()) / (7 * DAY)); rerender(); } }, h('span', {}, h('b', {}, `Week ${weekNr(x.from)}`), h('span.dim.rpw', {}, period(x.from, 'short'))), h('span.num', {}, nf(x.twitch.made)), h('span.num', {}, x.twitch.fol ? (x.twitch.fol.n ? '+' : '') + nf(x.twitch.fol.n) : '?'), h('span.num', {}, short(x.youtube.views)), h('span.num', {}, short(x.tiktok.views)))))),
      h('div.faint.rpnote', {}, `Weergaven horen bij de week waarin je de video plaatste en lopen nog door. ${since ? "Volgers op YouTube en TikTok meet de hub pas sinds kort, dus die ontbreken bij eerdere weken. " : ''}Van oudere streams weet Twitch alleen nog de volgers en clips, dus dan kan een stream zonder clips ontbreken.`),
    ];
  }

  function worksBody() {
    const W = works(S, chan), C = CH[chan], best = W.dims.filter((d) => d.best), top = W.list.slice().sort((a, b) => b.views - a.views).slice(0, 5), pick = h('div.rppick', {}, segment(Object.entries(CH).map(([k, c]) => [k, c[0]]), chan, (k) => { chan = k; rerender(); }));
    if (W.list.length < 6) return [pick, h('div.card.pop', { style: 'min-height:16rem;display:flex' }, empty(C[1], 'Nog te weinig om te vergelijken', chan === 'twitch' ? 'Koppel Twitch, of stream nog een paar keer met de hub open.' : "Vanaf zes video's zie je hier wat het beste werkt."))];
    const what = chan === 'twitch' ? 'streams' : "video's";
    const dim = (d, i) => { const mx = Math.max(...d.rows.filter((r) => !r.few).map((r) => r.value), 1), thin = d.thin;
      return h('div.card.pop.rpd', { style: `--d:${i + 1}` }, h('h3', {}, icon(d.ic), d.name), thin ? h('div.rpthin', {}, icon('clock'), h('div', {}, chan === 'youtube' && d.id === 'len' ? 'YouTube geeft de lengte alleen door als je kanaal gekoppeld is. Dat kan op de pc bij Stream, Koppelingen.' : `Nog te weinig ${what} om iets te zeggen. ${chan === 'twitch' ? 'De hub meet dit bij elke nieuwe stream mee.' : 'Dit vult zich vanzelf.'}`))
        : d.rows.map((r, j) => h('div.rpb', { class: r.few ? 'few' : r === d.best ? 'best' : '', title: r.few ? 'Te weinig om mee te tellen' : null }, h('div.row', {}, h('span.grow.cut', {}, r.label), h('span.faint', {}, `${r.n} ${r.n === 1 ? what.replace(/'?s$/, '') : what}`), h('b.num', {}, r.few ? '' : val(W, r.value))), h('div.bar', {}, !r.few && h('i', { style: `--d:${j};width:${Math.max(2, (r.value / mx) * 100)}%` }))))); };
    return [pick,
      h('div.card.pop.rpwin', { class: C[2] }, h('h3', {}, icon(C[1]), `Dit werkt bij jou op ${C[0]}`), best.length ? h('div.rpwins', {}, best.map((d) => h('div.rpg', {}, icon(d.ic), h('span', {}, say(W, d))))) : h('div', { style: 'margin-top:.5rem' }, 'Er springt nog niets duidelijk uit.'), h('div.dim', { style: 'font-size:.78rem;margin-top:.8rem' }, `Uit ${W.list.length} ${what}${chan === 'twitch' ? '' : `, normaal is ${nf(W.usual)} weergaven`}.`)),
      h('div.grid.g2.rpdims', {}, W.dims.map(dim)),
      h('div.card.pop', { style: '--d:5;margin-top:.75rem' }, h('h3', {}, chan === 'twitch' ? `Streams met de meeste ${W.unit}` : 'Je best bekeken video\'s'), top.map((x) => h('button.rptop5', { disabled: chan === 'twitch' && !x.id, onclick: () => (chan === 'twitch' ? go('streams', { tab: 'cijfers', id: x.id }) : chan === 'tiktok' ? go('tiktok', { video: x.id }) : web('https://www.youtube.com/watch?v=' + x.id)) }, h('span.grow.cut', {}, x.title ? bare(x.title) : 'Stream'), h('span.faint', {}, dateNL(x.at, { weekday: 'short', day: 'numeric', month: 'short' })), h('b.num', {}, val(W, x.views))))),
      h('div.faint.rpnote', {}, chan === 'twitch' ? `Gerekend met ${W.unit} per streamdag. Bij oudere streams weet Twitch de begintijd en duur niet meer.` : "Gerekend met wat een video meestal haalt, dus één uitschieter bepaalt niet het beeld. Een sterk onderwerp kan ook komen door een drukke periode."),
    ];
  }
}
