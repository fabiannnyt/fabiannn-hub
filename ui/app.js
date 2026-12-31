import { capture, settle, enter, glide } from './vloei.js';
import { $, h, svg, icon, nf, short, uid, pad, iso, dateNL, ago, countUp, big, type, lineChart, donut, toast, layer, closeLayer, sheet, segment, empty, reduced, motion } from './core.js';
import { ChatCounter } from './chat.js';
import { Live } from './live.js';
import { serverPage } from './server.js';
import { clipsPage, title as clipName } from './clips.js';
import { snelbalk, knopDoe, knopIn } from './snel.js';
import { beeldStart, beeldKaart } from './beeld.js';
import { naarPcSheet, meldBinnen } from './naarpc.js';
import { kanaalSheet } from './kanaal.js';
import { doeKnop, doeRegel, doeStand, doeVraag } from './doe.js';
import { videoKaart } from './video.js';
import { claudeBlok, claudeHulp } from './claude.js';
import { klaar, introAan, nogEens } from './intro.js';
import { bare, rapportPage, keepYt, week, monday as weekStart, weekNr } from './rapport.js';
import { shareSheet } from './deel.js';
import { werkOn, werkEvent, werkSheet, werkSay, WERK } from './werk.js';
import { tiktokPage, tiktokCard, linkSheet as linkTiktok } from './tiktok.js';
import { canHear, hear, heard, hush } from './ears.js';
import { CATS, shiftMonth, monthOf, sums, series as months, byCat, cents, readBank } from './geld.js';
import { mile, nextMile } from './miles.js';
import { occurs, daysOf, weekdayOf, shiftDay } from './when.js';
import { record, summary, story, overview, tallyYt, series, clipsOf, tally, clock, span, upMs, keepVideos, allStreams, METRICS, metric, readExport, moment } from './stats.js';

/** Zelfde code op pc en iPhone. Op de iPhone levert web/hub-web.js de functies die hier `hub` heten. */
const PHONE = !!hub.phone;
const S = await hub.all();
S.cache ??= {}; S.settings ??= {}; S.nexkern ??= {};
for (const k of ['projects', 'ideas', 'tasks', 'events', 'streams', 'money', 'shelf', 'asks', 'previews', 'clipnotes', 'claude', 'videos']) S[k] ??= [];
S.analyses ??= {}; S.nexkern.leads ??= []; S.nexkern.steps ??= [];
let linked = await hub.linked(), cloud = await hub.cloud.state();
const set = S.settings, chat = new ChatCounter((m) => { if (!PHONE) tally(m); stage.twitch(m); });
let page = '', wasLive = !!S.cache.twitch?.live, muteUntilOff = false;

function save(name) { hub.set(name, S[name]).catch(() => toast('Opslaan lukte niet')); chrome(); }
const web = (u) => hub.web(u);
const yt = () => S.cache.youtube || { videos: [], subs: null };
const tw = () => S.cache.twitch || {};

const STATUS = { jij: 'Wacht op jou', bezig: 'Bezig', klaar: 'Klaar', pauze: 'Pauze' };
const STAGES = [['idee', 'Idee', '#ffb340'], ['uitwerken', 'Uitwerken', '#5aa7ff'], ['opnemen', 'Opnemen', '#ff5f8f'], ['monteren', 'Monteren', '#a97bff'], ['online', 'Online', '#4fd08a']];
const TYPES = { youtube: ['YouTube', 'youtube-logo', 'pink'], tiktok: ['TikTok', 'tiktok-logo', 'black'], stream: ['Stream', 'broadcast', 'purple'] };
const EVT = { stream: ['Stream', '#8b5cf6'], video: ['Video', '#e42a6b'], nexkern: ['Nexkern', '#e2551f'], anders: ['Anders', '#2672ee'] };
const PAGES = {
  overzicht: ['Overzicht', 'squares-four', overzicht], vandaag: ['Vandaag', 'clock', vandaag], agenda: ['Agenda', 'calendar-blank', agenda], taken: ['Taken', 'check-square', taken], mail: ['Mail', 'envelope', mailPage],
  live: ['Stream', 'broadcast', stagePage], regie: ['Regiekamer', 'monitor-play', regiePage], streams: ['Twitch', 'twitch-logo', streams], youtube: ['YouTube', 'youtube-logo', youtubePage], tiktok: ['TikTok', 'tiktok-logo', tiktoks], rapport: ['Cijfers', 'chart-bar', rapport], clips: ['Clips', 'film-strip', clipPage], server: ['Server', 'hard-drives', servers], ideeen: ['Ideeën', 'lightbulb', ideeen], voorbeelden: ['Voorbeelden', 'image', voorbeelden],
  nexkern: ['Nexkern', 'briefcase', nexkern], geld: ['Geld', 'wallet', geld],
  projecten: ['Projecten', 'kanban', projecten], documenten: ['Documenten', 'folder', documenten], plank: ['Plank', 'archive', plank],
  instellingen: ['Instellingen', 'gear-six', instellingen],
};
/** De zijbalk: per dag, content, zakelijk en de rest, met een lijntje ertussen. Instellingen staat altijd onderaan. */
const SIDE = ['overzicht', 'vandaag', 'agenda', 'taken', 'mail', '|', 'live', 'streams', 'youtube', 'tiktok', 'rapport', 'clips', 'server', 'ideeen', 'voorbeelden', '|', 'nexkern', 'geld', '|', 'projecten', 'documenten', 'plank'];
const DOCK = PHONE ? ['overzicht', 'live', 'agenda', 'taken', 'voorbeelden', 'talk'] : ['overzicht', '|', 'live', 'streams', 'agenda', 'taken', 'voorbeelden', 'youtube', 'ideeen', 'documenten', '|', 'talk', 'now', 'shield'], DOCK_MAX = PHONE ? 6 : 13;
const DOCK_LOOK = { overzicht: ['door-open', 'home'], streams: ['twitch-logo', 'c-purple'], agenda: [0, 'c-white'], taken: [0, 'c-orange'], voorbeelden: [0, 'c-purple'], youtube: [0, 'c-pink'], ideeen: [0, 'c-green'], documenten: [0, 'c-blue'], vandaag: [0, 'c-red'], mail: [0, 'c-blue'], live: [0, 'c-red'], projecten: [0, 'c-teal'], plank: [0, 'c-orange'], nexkern: [0, 'c-kern'], server: [0, 'c-green'], regie: [0, 'c-red'], clips: [0, 'c-pink'], tiktok: [0, 'c-black'], rapport: [0, 'c-blue'], geld: [0, 'c-green'], talk: ['microphone', 'c-talk', 'Idee inspreken'], shield: ['eye', 'c-black', 'Streammodus'], licht: ['sun', 'c-black', 'Licht of donker'], zoek: ['magnifying-glass', 'c-black', 'Zoeken'], now: ['broadcast', 'c-black', 'Livestatus'], '|': ['minus', 'c-black', 'Streepje'] };

/* ---------- raamwerk ---------- */
/** Taken van Nexkern en taken uit je mail zijn niet voor kijkers. */
const hid = (t) => !!(t && set.streamMode && (t.area === 'nexkern' || t.mail));
const openTasks = () => S.tasks.filter((t) => !t.done && !hid(t));
const waiting = () => S.projects.filter((p) => p.status === 'jij' && !p.archived && !(set.streamMode && p.group === 'bedrijf'));
/** Zet gewijzigde velden terug op het item met dit id, ook als het bestand intussen van buitenaf is bijgewerkt. */
const put = (coll, id, v) => { const it = S[coll].find((x) => x.id === id); if (it) Object.assign(it, v); else S[coll].unshift({ ...v, id }); };
/** De volgende stap van een project is gedaan. De stap gaat weg en het project wacht niet meer op jou. */
function stepDone(p) {
  const old = { next: p.next, status: p.status }, re = () => { save('projects'); refresh('overzicht', 'projecten', 'taken'); };
  put('projects', p.id, { next: '', status: p.status === 'jij' ? 'klaar' : p.status }); re(); toast('Afgevinkt', { label: 'Ongedaan maken', run: () => { put('projects', p.id, old); re(); } });
}
/** Projecten die op jou wachten en waarvan de stap nog niet als taak op de lijst staat. */
const waitSteps = () => waiting().filter((p) => p.next && !openTasks().some((t) => t.project === p.id));
/** De naam van het project hoeft niet in de taak te staan als die er al boven staat: "Bounty S2: Trailer maken". */
const shortTask = (t) => (t.project ? t.title.replace(/^[^:]{2,20}:\s+(?=\S)/, '') : t.title);
const projOf = (t) => S.projects.find((p) => p.id === t.project && !p.archived) || (t.area === 'nexkern' && S.projects.find((p) => p.id === 'nexkern' && !p.archived)) || null;
/** Wat nu het slimst is: eerst deadlines, daarna om de beurt uit elk project, zodat niet één project alles vult. */
function firstUp(n, skip = () => false) {
  const l = openTasks().filter((t) => !skip(t)), due = l.filter((t) => t.due && t.due <= shiftDay(TODAY(), 2)).sort((a, b) => a.due.localeCompare(b.due)).map((t) => ({ t })), rows = new Map();
  for (const p of waitSteps()) rows.set(p.id, [{ p }]);
  for (const t of l) { if (t.due) continue; const k = projOf(t)?.id || '-'; rows.set(k, [...(rows.get(k) || []), { t }]); }
  const later = l.filter((t) => t.due && !due.some((x) => x.t === t)).sort((a, b) => a.due.localeCompare(b.due)).map((t) => ({ t }));
  const out = [...due]; for (let i = 0; out.length < n && [...rows.values()].some((r) => r[i]); i++) for (const r of rows.values()) if (r[i]) out.push(r[i]);
  return [...out, ...later].slice(0, n);
}
const badge = { taken: () => openTasks().length, projecten: () => waiting().length, voorbeelden: () => toJudge().length + claudeHulp(S).length };

function buildChrome() {
  const R = $('#rail'); fillRail(); R.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!PHONE) orderSheet(); });
  R.addEventListener('pointerdown', (e) => { const n = e.target.closest('[data-s]'); if (n && !PHONE) dragRow(e, n, R, (l) => keepSide(tidy(l))); });
  R.addEventListener('click', (e) => { if (rowHeld) { e.stopPropagation(); e.preventDefault(); } }, true);
  const D = $('#dock'); D.append(h('i', { id: 'ind' })); if (PHONE) D.append(h('button.d.c-black', { id: 'more', 'aria-label': 'Meer', onclick: moreMenu }, icon('dots-three'))); fillDock();
  D.addEventListener('pointerdown', dockPress); D.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!PHONE) editDock(); });
  D.addEventListener('click', (e) => { if (!dockEdit && !dockHeld) return; e.stopPropagation(); e.preventDefault(); const x = e.target.closest?.('.dx'); if (x && dockEdit && !dockHeld) dockTake(x.parentNode); }, true);
  D.addEventListener('mousemove', (e) => { if (reduced.matches || dockEdit) return; for (const b of D.querySelectorAll('.d')) { const r = b.offsetLeft + D.offsetLeft - D.offsetWidth / 2 + b.offsetWidth / 2; b.style.setProperty('--m', Math.max(0, 1 - Math.abs(e.clientX - r) / 105).toFixed(3)); } });
  D.addEventListener('mouseleave', () => D.querySelectorAll('.d').forEach((b) => b.style.setProperty('--m', 0)));
  if (PHONE) return;
  $('#winctl').append(h('button.x', { 'aria-label': 'Sluiten', onclick: () => hub.win('close') }, icon('x')), h('button', { 'aria-label': 'Maximaliseren', onclick: () => hub.win('max') }, icon('corners-out')), h('button', { 'aria-label': 'Minimaliseren', onclick: () => hub.win('min') }, icon('minus')));
}
/* ---------- volgorde van de zijbalk ---------- */
let rowHeld = false, railKey = '';
/** De volgorde van de pagina's, gelijk op pc en iPhone. Een pagina die nog niet in de eigen volgorde staat, komt achter zijn vaste voorganger. */
function sideList() {
  const seen = new Set(), l = (Array.isArray(set.side) ? set.side : SIDE).filter((id) => id === '|' || (SIDE.includes(id) && !seen.has(id) && seen.add(id)));
  SIDE.forEach((id, i) => { if (id === '|' || seen.has(id)) return; const prev = SIDE.slice(0, i).filter((x) => x !== '|').pop(); l.splice(prev ? l.indexOf(prev) + 1 : 0, 0, id); seen.add(id); });
  return l;
}
/** Zonder lijntjes aan de rand of vlak na elkaar. */
const tidy = (l) => l.filter((id, i) => id !== '|' || (l.slice(0, i).some((x) => x !== '|') && l.slice(i + 1).some((x) => x !== '|') && l[i - 1] !== '|'));
const sidePages = () => [...sideList().filter((id) => id !== '|'), 'instellingen'];
const keepSide = (l) => { set.side = l && String(l) !== String(SIDE) ? l : null; save('settings'); fillRail(); chrome(); };
function fillRail() {
  const l = tidy(sideList()), slim = !!set.railSlim, k = l + '/' + slim; document.documentElement.classList.toggle('namen', !PHONE && !slim); if (k === railKey) return; railKey = k; let n = 0;
  const b = (id) => h('button', { 'data-p': id, 'data-s': id === 'instellingen' ? null : id, style: `--n:${n++}`, 'aria-label': PAGES[id][0], onclick: () => go(id) }, icon(PAGES[id][1]), h('span.lab', {}, PAGES[id][0]));
  $('#rail').replaceChildren(...l.map((id) => (id === '|' ? h('div.sep', { 'data-s': '|' }) : b(id))), h('div.end'), b('instellingen'), h('button.vouw', { style: `--n:${n}`, 'aria-label': slim ? 'Namen laten staan' : 'Menu smal maken', onclick: () => { set.railSlim = !slim; save('settings'); fillRail(); chrome(); } }, icon(slim ? 'caret-right' : 'caret-left'), h('span.lab', {}, slim ? 'Namen laten staan' : 'Smal maken')));
}
/** Versleept een rij in een staande lijst. De andere rijen schuiven opzij; bij loslaten krijgt done de nieuwe volgorde. */
function dragRow(e, n, box, done) {
  if (e.button > 0) return; const rows = [...box.querySelectorAll('[data-s]')], i0 = rows.indexOf(n), y0 = e.clientY, s0 = box.scrollTop; let y = y0, on = false, at = i0, R, gap, raf;
  const paint = () => {
    const d = y - y0 + box.scrollTop - s0, me = R[i0], c = me.y + me.height / 2 + d; n.style.transform = `translateY(${d}px)`; at = R.filter((r, i) => i !== i0 && r.y + r.height / 2 < c).length;
    rows.forEach((r, i) => { if (i === i0) return; const k = i > i0 ? i - 1 : i, m = i > i0 && k < at ? -1 : i < i0 && k >= at ? 1 : 0; r.style.transform = m ? `translateY(${m * (me.height + gap)}px)` : ''; });
  };
  const roll = () => { const q = box.getBoundingClientRect(), v = y < q.top + 50 ? -1 : y > q.bottom - 50 ? 1 : 0; if (v && box.scrollHeight > box.clientHeight) { box.scrollTop += v * 7; paint(); } raf = requestAnimationFrame(roll); };
  const move = (m) => {
    if (m.pointerId !== e.pointerId) return; y = m.clientY;
    if (!on) { if (Math.abs(y - y0) < 6) return; on = rowHeld = true; try { box.setPointerCapture(e.pointerId); } catch { /* al los */ } R = rows.map((r) => r.getBoundingClientRect()); gap = rows[1] ? R[1].y - R[0].bottom : 0; box.classList.add('sorting'); n.classList.add('held'); roll(); }
    m.preventDefault(); paint();
  };
  const up = (m) => {
    if (m.pointerId !== e.pointerId) return; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!on) return;
    cancelAnimationFrame(raf); box.classList.remove('sorting'); n.classList.remove('held'); rows.forEach((r) => (r.style.transform = '')); setTimeout(() => (rowHeld = false), 80);
    if (m.type === 'pointercancel' || at === i0) return; const l = rows.map((r) => r.dataset.s); l.splice(at, 0, ...l.splice(i0, 1)); done(l);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
/** Alle pagina's onder elkaar om te verslepen, met lijntjes ertussen. Werkt op pc en iPhone hetzelfde. */
function orderSheet() {
  const box = h('div.body.rows'), put = (l) => { keepSide(l); draw(); };
  const step = (e, i) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key], l = sideList(); if (!d || !l[i + d]) return; e.preventDefault(); l.splice(i + d, 0, ...l.splice(i, 1)); put(l); box.children[i + d].querySelector('.grab').focus(); };
  const draw = () => box.replaceChildren(...sideList().map((id, i) => h('div.srow', { class: id === '|' ? 'line' : '', 'data-s': id },
    ...(id === '|' ? [h('span.rule'), h('button.rb', { 'aria-label': 'Lijntje weghalen', onclick: () => { const l = sideList(); l.splice(i, 1); put(l); } }, icon('x'))] : [h('span.ic', { class: DOCK_LOOK[id][1] === 'home' ? 'c-blue' : DOCK_LOOK[id][1] }, icon(PAGES[id][1])), h('span.grow', {}, PAGES[id][0])]),
    h('button.grab', { 'aria-label': `${id === '|' ? 'Lijntje' : PAGES[id][0]} verplaatsen`, onkeydown: (e) => step(e, i) }, h('i'), h('i')))));
  /** Een nieuw lijntje komt op de onderste plek waar er nog geen staat. */
  const line = () => { const l = sideList(); let i = l.length - 1; while (i > 0 && (l[i] === '|' || l[i - 1] === '|')) i--; if (i < 1) return toast('Er staat al overal een lijntje'); l.splice(i, 0, '|'); put(l); box.children[i].scrollIntoView({ block: 'center' }); };
  box.addEventListener('pointerdown', (e) => { const n = e.target.closest('.srow'); if (n && (e.pointerType === 'touch' ? e.target.closest('.grab') : !e.target.closest('.rb'))) dragRow(e, n, box, put); }); draw();
  layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Volgorde' }, h('header', {}, 'Volgorde', h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.dim', { style: 'font-size:.82rem;padding:0 1.4rem .5rem' }, 'Sleep de pagina\'s en lijntjes naar hun plek. Dit geldt op je pc en je iPhone.'), box,
    h('footer', {}, h('button.pill.w', { onclick: closeLayer }, 'Klaar'), h('button.pill', { onclick: line }, icon('plus'), 'Lijntje'), h('span.grow'), h('button.pill', { onclick: () => put(null) }, 'Standaard'))));
}
/** Alle pagina's op de iPhone, omdat daar geen zijbalk past. Zelfde groepen als de zijbalk op de pc. */
function moreMenu() {
  const it = (ic, c, t, run) => h('button', { onclick: () => { closeLayer(); run(); } }, h('span.ic', { class: 'c-' + c }, icon(ic)), h('span', {}, t)), groups = [[]];
  for (const id of tidy(sideList())) { if (id === '|') { groups.push([]); continue; } const c = DOCK_LOOK[id][1], b = it(PAGES[id][1], c === 'home' ? 'blue' : c.slice(2), PAGES[id][0], () => go(id)); if (id === 'voorbeelden' && toJudge().length) b.firstChild.append(h('span.n', {}, toJudge().length)); groups.at(-1).push(b); }
  groups.push([it('gear-six', 'black', 'Instellingen', () => go('instellingen')), it(set.theme === 'dark' ? 'sun' : 'moon', 'black', set.theme === 'dark' ? 'Licht' : 'Donker', theme), it(set.streamMode ? 'eye-slash' : 'eye', set.streamMode ? 'red' : 'black', 'Streammodus', () => streamMode(!set.streamMode)), it('arrows-down-up', 'black', 'Volgorde', orderSheet), it('pencil-simple', 'black', 'Dock', editDock)]);
  layer(h('div.more', { role: 'dialog', 'aria-label': 'Menu' }, groups.map((g) => h('div.all', {}, g))));
}
/* ---------- dock zelf vullen ---------- */
let dockEdit = false, dockHeld = false;
/** Wat er in de dock staat, per apparaat. Onbekende en dubbele knoppen vallen weg. */
const dockList = () => { const seen = new Set(), l = (Array.isArray(set.dock) ? set.dock : DOCK).map((id) => (id === 'alerts' ? 'live' : id)).filter((id) => DOCK_LOOK[id] && !(PHONE && (id === '|' || id === 'now')) && (id === '|' || (!seen.has(id) && seen.add(id)))); return l.length ? l : DOCK; };
const dockName = (id) => DOCK_LOOK[id][2] || PAGES[id][0], dockIcon = (id) => DOCK_LOOK[id][0] || PAGES[id][1], dockItems = () => [...$('#dock').querySelectorAll('[data-k]')].sort((a, b) => a.style.order - b.style.order);
function dockNode(id, i) {
  const st = `--d:${i};order:${i}`, l = dockName(id), run = { talk, zoek: palette, licht: theme, shield: () => { muteUntilOff = tw().live && set.streamMode; streamMode(!set.streamMode); } }[id];
  if (id === '|') return h('span.sp', { style: st, 'data-k': id }); if (id === 'now') return h('button', { id: 'now', 'data-k': id, style: st, onclick: () => go('live') });
  return h('button.d', { class: DOCK_LOOK[id][1], id: run ? id : null, 'data-k': id, 'data-p': run ? null : id, 'data-l': l, 'aria-label': l, style: st, onclick: (e) => { hop(e.currentTarget); run ? run(e) : go(id); } }, icon(dockIcon(id)), id === 'overzicht' && icon(dockIcon(id)));
}
function fillDock() { const D = $('#dock'); D.querySelectorAll('[data-k]').forEach((x) => x.remove()); D.prepend(...dockList().map(dockNode)); if (dockEdit) dockMarks(); }
const dockMarks = () => { for (const n of dockItems()) if (!n.querySelector('.dx')) n.append(h('span.dx', { 'aria-hidden': 'true' }, icon('x'))); };
const keepDock = (l) => { set.dock = l; save('settings'); fillDock(); chrome(); tray(); };
function dockTake(n) { const l = dockItems().map((x) => x.dataset.k), i = dockItems().indexOf(n); if (l.filter((x) => x !== '|').length < 2 && l[i] !== '|') return toast('Laat er minstens één staan'); l.splice(i, 1); keepDock(l); }
function editDock() {
  if (dockEdit) return; closeLayer(); dockEdit = true; document.body.classList.add('docking'); document.body.append(h('div.dveil', { onclick: doneDock }), h('div.tray', { role: 'dialog', 'aria-label': 'Dock vullen' })); dockMarks(); tray();
}
function doneDock() { dockEdit = false; document.body.classList.remove('docking'); document.querySelectorAll('.dveil,.tray,.dx').forEach((x) => x.remove()); chrome(); }
/** Alles wat nog niet in de dock staat. Tik om erbij te zetten of sleep het naar zijn plek. */
function tray() {
  const T = $('.tray'); if (!T) return; const have = dockList(), n = have.filter((x) => x !== '|').length, rest = [...Object.keys(PAGES), 'talk', 'shield', 'licht', 'zoek', 'now', '|'].filter((id) => DOCK_LOOK[id] && (id === '|' || !have.includes(id)) && !(PHONE && (id === 'now' || id === '|')));
  T.replaceChildren(h('div.row', {}, h('div.grow', {}, h('b', { style: 'font-size:1.05rem' }, 'Vul je dock'), h('div.dim', { style: 'font-size:.8rem' }, `Sleep alles naar zijn plek. ${n} van ${DOCK_MAX} plekken gebruikt`)), h('button.pill.sm', { onclick: () => { delete set.dock; save('settings'); fillDock(); chrome(); tray(); } }, 'Standaard'), h('button.pill.w.sm', { onclick: doneDock }, 'Klaar')),
    h('div.titems', {}, rest.map((id) => h('button', { 'data-t': id, onpointerdown: (e) => dockDrag(e, id, null), onclick: () => { if (dockHeld) return; if (id !== '|' && n >= DOCK_MAX) return toast('Je dock is vol. Sleep hem op een knop om te wisselen.'); keepDock([...have, id]); } }, h('span.ic', { class: DOCK_LOOK[id][1] === 'home' ? 'c-blue' : DOCK_LOOK[id][1] }, icon(dockIcon(id))), h('span', {}, dockName(id))))));
}
/** Op de telefoon begint het na even vasthouden, met de muis zodra je sleept. */
function dockPress(e) {
  const n = e.target.closest('[data-k]'); if (e.button || (!n && !dockEdit)) return; if (dockEdit) { if (n) dockDrag(e, n.dataset.k, n); return; }
  const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch'; let timer; const off = () => { clearTimeout(timer); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
  const start = (m) => { off(); editDock(); dockDrag(m, n.dataset.k, n, true); }, mv = (m) => { const d = Math.hypot(m.clientX - x0, m.clientY - y0); if (touch ? d > 12 : d > 8) touch ? off() : start(m); };
  if (touch) timer = setTimeout(() => start(e), 420); addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off);
}
function dockDrag(e, id, node, now) {
  if (e.button > 0) return; const D = $('#dock'), x0 = e.clientX, y0 = e.clientY, base = dockItems(), full = !node && id !== '|' && base.filter((n) => n.dataset.k !== '|').length >= DOCK_MAX; let fly = null, spot = null, slot = node, at = node ? base.indexOf(node) : -1;
  const place = (list) => { const old = base.map((n) => n.getBoundingClientRect().x); list.forEach((n, i) => (n.style.order = i)); if (!reduced.matches) base.forEach((n, i) => { const d = old[i] - n.getBoundingClientRect().x; if (Math.abs(d) > 1 && n !== slot) n.animate([{ translate: `${d}px 0` }, { translate: '0 0' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); };
  const begin = () => { dockHeld = true; try { D.setPointerCapture(e.pointerId); } catch { /* muis is al los */ } fly = h('div.dfly', { class: DOCK_LOOK[id][1] === 'home' ? 'c-blue' : DOCK_LOOK[id][1] }, icon(dockIcon(id))); document.body.append(fly); if (!slot && !full) { slot = h('span.dslot'); slot.style.display = 'none'; D.prepend(slot); } if (slot) slot.classList.add('gap'); };
  const paint = (x, y) => {
    fly.style.left = x + 'px'; fly.style.top = y - (PHONE ? 26 : 0) + 'px'; const r = D.getBoundingClientRect(), inside = y > r.top - 50 && x > r.left - 30 && x < r.right + 30; base.forEach((n) => n.classList.remove('swap'));
    if (!inside) { spot = null; fly.classList.toggle('off', !!node); if (!node && slot) slot.style.display = 'none'; at = node ? at : -1; return; } fly.classList.remove('off');
    const others = base.filter((n) => n !== node), mid = (n) => { const q = n.getBoundingClientRect(); return q.x + q.width / 2; };
    if (full) { const c = others.filter((n) => n.dataset.k !== '|').sort((a, b) => Math.abs(mid(a) - x) - Math.abs(mid(b) - x))[0]; c.classList.add('swap'); spot = { swap: others.indexOf(c) }; return; }
    slot.style.display = ''; const i = others.filter((n) => n.offsetLeft + n.offsetWidth / 2 + r.left + D.clientLeft < x).length; spot = { i }; if (i !== at) { at = i; place([...others.slice(0, i), slot, ...others.slice(i)]); }
  };
  const move = (m) => { if (m.pointerId !== e.pointerId) return; if (!fly && Math.hypot(m.clientX - x0, m.clientY - y0) > 6) begin(); if (fly) { m.preventDefault(); paint(m.clientX, m.clientY); } };
  const up = (m) => {
    if (m.pointerId !== e.pointerId) return; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!fly) return; fly.remove(); base.forEach((n) => n.classList.remove('swap', 'gap')); if (!node) slot?.remove(); setTimeout(() => (dockHeld = false), 80);
    const l = base.filter((n) => n !== node).map((n) => n.dataset.k); if (m.type === 'pointercancel' || (!spot && !node)) { fillDock(); return chrome(); }
    if (!spot) { if (l.some((k) => k !== '|')) return keepDock(l); toast('Laat er minstens één staan'); fillDock(); return chrome(); }
    if (spot.swap != null) l[spot.swap] = id; else l.splice(spot.i, 0, id); keepDock(l);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); if (now) { begin(); paint(x0, y0); }
}
const hop = (b) => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); };

/** Werkt badges, statuspil en actieve knoppen bij. */
function chrome() {
  if (!rowHeld) fillRail();
  for (const b of document.querySelectorAll('#rail button')) {
    const id = b.dataset.p, c = badge[id]?.() || 0; b.classList.toggle('on', id === page);
    b.querySelectorAll('.bdg,.pip').forEach((x) => x.remove()); if (c) b.append(h('span.bdg', {}, c > 99 ? '99+' : c), h('span.pip'));
  }
  const on = $('#rail button.on'); if (on?.offsetWidth && !rowHeld) { let m = $('#rail .ron'); if (!m) $('#rail').prepend((m = h('i.ron'))); const top = on.offsetTop + 'px'; m.style.height = on.offsetHeight + 'px'; if (m.style.top !== top) { m.style.top = top; glide('rail', m, { x: 0, y: on.offsetTop, width: m.offsetWidth }); } }
  for (const b of document.querySelectorAll('#dock .d[data-p]')) { const c = badge[b.dataset.p]?.() || 0, o = b.querySelector('.n'); if (!c) o?.remove(); else if (o) o.textContent = c > 99 ? '99+' : c; else b.append(h('span.n', {}, c > 99 ? '99+' : c)); }
  const more = $('#more'); if (more) { more.querySelector('.n')?.remove(); if (toJudge().length && !dockList().includes('voorbeelden')) more.append(h('span.n', {}, toJudge().length)); }
  const a = $(`#dock .d[data-p="${page}"]`), ind = $('#ind'); ind.style.opacity = a?.offsetWidth ? 1 : 0; if (a?.offsetWidth) ind.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - ind.offsetWidth / 2}px)`;
  const t = tw(), sh = $('#shield'); if (sh) { sh.replaceChildren(icon(set.streamMode ? 'eye-slash' : 'eye')); sh.className = 'd ' + (set.streamMode ? 'c-red' : 'c-black'); sh.dataset.l = set.streamMode ? 'Streammodus staat aan' : 'Streammodus'; } $('#licht')?.replaceChildren(icon(set.theme === 'dark' ? 'sun' : 'moon'));
  askBar.paint(); const next = nextEvent('stream');
  $('#now')?.replaceChildren(h('span.ic', { class: t.live ? 'c-red live' : 'c-black' }, icon('broadcast')), h('span.grow', {}, h('div.t.cut', {}, t.live ? 'Je bent live' : 'Offline'), h('div.s.cut', {}, t.live ? t.title || '' : next ? `Volgende: ${dayName(next.date)} ${next.time || ''}` : 'Nog geen stream gepland')));
  if (dockEdit) dockMarks();
}

let going = 0, way = 1;
/* bijwerken: de nieuwe versie staat al op je pc, de hub hoeft alleen opnieuw te starten */
let nieuw = '';
async function bijwerken() {
  if ((S.wants || []).some((w) => /^heel:/.test(w.rel) && ['vraag', 'bezig'].includes(w.state))) toast('Je clip gaat na het bijwerken vanzelf verder');
  await heard(); document.activeElement?.blur?.(); layer(h('div.herstart', { role: 'status' }, h('img', { src: 'assets/icon.png', alt: '' }), h('b', {}, `Bijwerken naar ${nieuw}`), h('span.dim', {}, 'De hub is zo terug.')));
  setTimeout(() => hub.bijwerken().catch((e) => { closeLayer(); toast(e.message.replace(/^.*Error: /, '')); }), 700);
}

async function go(id, arg) {
  const my = ++going, head = $('#head'), view = $('#view');
  if (page && page !== id && !reduced.matches) { const l = [...document.querySelectorAll('#rail [data-p]')].map((x) => x.dataset.p); way = l.indexOf(id) < l.indexOf(page) ? -1 : 1; view.style.setProperty('--ey', way < 0 ? '-1.1rem' : '1.1rem'); head.classList.add('leave'); view.classList.add('leave'); await new Promise((r) => setTimeout(r, 120)); if (my !== going) return; }
  const fresh = page !== id; page = id;
  render(arg, fresh);
}
function render(arg, fresh = true) {
  const p = PAGES[page], view = $('#view'), top = view.scrollTop;
  const swap = !fresh && motion.dir, was = fresh || swap ? null : capture(view);
  view.onscroll = null; cleanup?.(); cleanup = null;
  $('#head').classList.remove('leave'); view.classList.remove('leave');
  motion.still = !fresh && !swap; view.classList.toggle('still', motion.still); paintTheme();
  const { title = p[0], tools = [], body } = p[2](arg);
  const h1 = h('h1', { 'aria-label': title }, title), typing = document.activeElement === askBar.box;
  $('#head').replaceChildren(h('span.badge', {}, icon(p[1])), h1, PHONE ? h('span.grow') : askBar.el, nieuw && h('button.pill.w.nieuw', { title: `Versie ${nieuw} staat klaar`, onclick: bijwerken }, icon('arrow-clockwise'), 'Bijwerken'), ...tools.filter(Boolean),
    h('button.rb', { 'aria-label': 'Zoeken (Ctrl K)', title: 'Zoeken (Ctrl K)', onclick: palette }, icon('magnifying-glass')),
    h('button.rb', { 'aria-label': 'Licht of donker', title: 'Licht of donker', onclick: theme }, icon(set.theme === 'dark' ? 'sun' : 'moon')),
    h('button.rb', { 'aria-label': 'Meldingen', title: 'Meldingen', onclick: notices }, icon('bell'), (waiting().length > 0 || toJudge().length > 0) && h('span.pip')),
    h('button', { 'aria-label': 'Instellingen', onclick: () => go('instellingen') }, h('img.ava', { src: 'assets/avatar.png', alt: '' })));
  if (typing) askBar.box.focus(); askBar.paint();
  view.replaceChildren(...[body].flat(9).filter(Boolean)); requestAnimationFrame(() => requestAnimationFrame(() => (motion.still = false))); if (fresh) type(h1, title);
  if (!fresh) { view.querySelectorAll('.pop,.rise').forEach((e) => (e.style.animation = 'none')); view.scrollTop = top; settle(was, view); } else { view.scrollTop = 0; enter(view, way); }
  chrome();
}
let cleanup = null;
const refresh = (...ids) => { if (ids.includes(page) && !document.querySelector('.fly,.draft')) render(undefined, false); else chrome(); };
document.addEventListener('mousemove', (e) => { const c = e.target.closest?.('.card'); if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.x + 'px'); c.style.setProperty('--my', e.clientY - r.y + 'px'); } });

/** Wisselt licht en donker met een cirkel die vanaf de knop opengaat, net als in de video. */
async function theme(e) {
  const r = e?.currentTarget?.getBoundingClientRect?.() || { x: innerWidth - 100, y: 40, width: 0, height: 0 };
  const flip = () => { set.theme = set.theme === 'dark' ? 'day' : 'dark'; document.documentElement.classList.toggle('dark', set.theme === 'dark'); render(undefined, false); };
  save('settings');
  if (reduced.matches || !document.startViewTransition) return flip();
  const x = r.x + r.width / 2, y = r.y + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const t = document.startViewTransition(flip); await t.ready;
  document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.5,0,.15,1)', pseudoElement: '::view-transition-new(root)' });
}
function streamMode(on, quiet) {
  set.streamMode = on; mailOpen = null; hub.set('settings', set).then(async () => { mail = await hub.mail.state(); mailAll = null; mailKind = 'belangrijk'; render(undefined, false); });
  if (!quiet) toast(on ? 'Streammodus aan: Nexkern, geld, mail en privémappen zijn verborgen' : 'Streammodus uit: alles is weer zichtbaar');
}

/* ---------- agenda-hulp ---------- */
const TODAY = () => iso(new Date());
function eventsOn(d) {
  const day = iso(d), out = S.events.filter((e) => occurs(e, day));
  if (!set.streamMode) for (const l of S.nexkern.leads) if (l.nextDate === day && isOpen(l)) out.push({ title: `${l.next || 'Opvolgen'}: ${l.name}`, type: 'nexkern', lead: l.id });
  if (!set.streamMode) out.push(...werkOn(S, day));
  return out.concat(yt().videos.filter((v) => iso(new Date(v.published)) === day).map((v) => ({ title: v.title, type: 'video', video: v.id }))).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}
function nextEvent(type) {
  const now = new Date(), hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
  for (let i = 0; i < 60; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); const e = eventsOn(d).find((x) => !x.video && !x.lead && (!type || x.type === type) && (i || !x.time || x.time > hm)); if (e) return { ...e, date: iso(d) }; }
}
function dayName(s) { const d = Math.round((new Date(s + 'T00:00') - new Date(TODAY() + 'T00:00')) / 864e5); return d === 0 ? 'vandaag' : d === 1 ? 'morgen' : d < 7 ? new Date(s + 'T00:00').toLocaleDateString('nl-NL', { weekday: 'long' }) : dateNL(s + 'T00:00'); }

/* ---------- bewerken ---------- */
const DICT = PHONE ? 'Tip: tik op het microfoontje op je toetsenbord om in te spreken.' : 'Typ het of klik op de microfoon.';
function editIdea(i, stage = 'idee') {
  const isNew = !i;
  sheet({ title: isNew ? 'Nieuw idee' : 'Idee', value: i || { title: '', type: 'youtube', stage, note: '', date: '' },
    fields: [{ key: 'title', label: 'Titel', ph: 'Waar gaat het over?' }, { key: 'type', label: 'Voor', kind: 'opts', options: Object.entries(TYPES).map(([k, v]) => [k, v[0]]) }, { key: 'stage', label: 'Fase', kind: 'opts', options: STAGES.map((s) => [s[0], s[1]]) }, { key: 'note', label: 'Notities', kind: 'area', ph: DICT, mic: canHear && micFor }, { key: 'date', label: 'Streefdatum', kind: 'date' }],
    save: (v) => { if (isNew) S.ideas.unshift({ id: uid(), ...v }); else { v.tag = ''; put('ideas', i.id, v); } save('ideas'); toast(isNew ? 'Idee toegevoegd' : 'Opgeslagen'); refresh('ideeen', 'overzicht'); },
    remove: isNew ? null : () => drop('ideas', i, 'Idee', 'ideeen') });
}
function drop(coll, item, label, ...pages) {
  const at = S[coll].findIndex((x) => x.id === item.id); if (at < 0) return; S[coll].splice(at, 1); save(coll); refresh('overzicht', ...pages);
  toast(`${label} verwijderd`, { label: 'Ongedaan maken', run: () => { S[coll].splice(at, 0, item); save(coll); refresh('overzicht', ...pages); } });
}
/** Zet een taak op een andere dag. Een blok in de agenda gaat mee. */
function shiftTask(t, day) {
  const was = t.due, b = S.events.find((e) => e.task === t.id && e.date), wasB = b?.date; t.due = day; if (b) b.date = day; const done = () => { save('tasks'); if (b) save('events'); refresh('taken', 'overzicht', 'nexkern', 'agenda', 'vandaag'); };
  done(); toast(`Doorgeschoven naar ${dayName(day)}`, { label: 'Ongedaan maken', run: () => { t.due = was; if (b) b.date = wasB; done(); } });
}
function editTask(t, area = 'content') {
  const isNew = !t, now = TODAY(), mon = shiftDay(now, ((8 - weekdayOf(now)) % 7) || 7);
  const later = [['Morgen', shiftDay(now, 1)], ['Overmorgen', shiftDay(now, 2)], ['Maandag', mon]].filter((x, i, l) => l.findIndex((y) => y[1] === x[1]) === i && x[1] !== t?.due);
  const extra = !isNew && !t.done && h('div.f', {}, h('label', {}, 'Doorschuiven naar'), h('div.opts', {}, later.map(([l, day]) => h('button', { onclick: () => { closeLayer(); shiftTask(S.tasks.find((x) => x.id === t.id) || t, day); } }, l))));
  const shows = isNew ? [] : previewsOf(t.id), more = (extra || shows.length > 0) && h('div', { style: 'display:flex;flex-direction:column;gap:1rem' }, extra, shows.length > 0 && h('div.f', {}, h('label', {}, 'Voorbeelden'), h('div', {}, shows.map((p) => previewLine(p)))));
  sheet({ title: isNew ? 'Nieuwe taak' : 'Taak', value: t || { title: '', area, due: '', note: '' }, extra: more, after: 'due', fields: [{ key: 'title', label: 'Taak', ph: 'Wat moet er gebeuren?' }, { key: 'area', label: 'Bij', kind: 'opts', options: [['content', 'Content'], ['nexkern', 'Nexkern']] }, { key: 'due', label: 'Deadline', kind: 'date' }, { key: 'note', label: 'Notities', kind: 'area', ph: DICT, mic: canHear && micFor }],
    save: (v) => { if (isNew) S.tasks.unshift({ id: uid(), done: false, ...v }); else put('tasks', t.id, v); save('tasks'); refresh('taken', 'overzicht', 'nexkern', 'agenda', 'vandaag'); }, remove: isNew ? null : () => drop('tasks', t, 'Taak', 'taken', 'nexkern', 'agenda', 'vandaag') });
}
function editProject(p, group = 'content') {
  const isNew = !p;
  const mine = () => S.tasks.filter((t) => t.project === p?.id), list = h('div');
  const paint = () => list.replaceChildren(...mine().map((t) => h('div.task', { class: t.done ? 'done' : '' }, tick(t, 'tasks', () => refresh('overzicht')), h('div.grow', {}, h('div.t', { style: 'font-weight:570' }, t.title), t.note && h('div.dim', { style: 'font-size:.76rem' }, t.note)), h('button.faint', { 'aria-label': 'Taak weghalen', style: 'padding:.4rem', onclick: () => { S.tasks = S.tasks.filter((x) => x.id !== t.id); save('tasks'); paint(); } }, icon('x')))),
    h('div', { style: 'height:.6rem' }), quick('Taak toevoegen', (v) => { S.tasks.push({ id: uid(), title: v, area: p.group === 'bedrijf' ? 'nexkern' : 'content', done: false, project: p.id }); save('tasks'); paint(); }));
  if (!isNew) paint();
  const extra = !isNew && h('div', { style: 'display:flex;flex-direction:column;gap:1rem' }, h('div.f', {}, h('label', {}, 'Taken'), list), h('div.f', {}, h('label', {}, 'Openen'), h('div.opts', {}, ...(p.links || []).map((l) => h('button', { onclick: () => web(l.url) }, l.label)), p.folder && h('button', { onclick: () => { closeLayer(); go('documenten', { rel: p.folder }); } }, 'Map'))));
  sheet({ title: isNew ? 'Nieuw project' : p.name, value: p || { name: '', group, status: 'bezig', now: '', next: '', color: group === 'content' ? 'blue' : 'kern', icon: group === 'content' ? 'rocket-launch' : 'briefcase', links: [] },
    fields: [{ key: 'name', label: 'Naam' }, { key: 'status', label: 'Status', kind: 'opts', options: Object.entries(STATUS) }, { key: 'now', label: 'Nu', kind: 'area' }, { key: 'next', label: 'Volgende stap', kind: 'area' }, { key: 'group', label: 'Groep', kind: 'opts', options: [['content', 'Content'], ['bedrijf', 'Bedrijf']] }], extra,
    save: (v) => { if (isNew) S.projects.push({ id: uid(), ...v }); else put('projects', p.id, v); save('projects'); refresh('projecten', 'overzicht'); }, remove: isNew ? null : () => drop('projects', p, 'Project', 'projecten') });
}
const LEN = [30, 60, 90, 120, 180, 240, 360];
const dur = (m) => (m < 60 ? `${m} min` : `${nf(Math.floor(m / 60))}${m % 60 ? ':' + pad(m % 60) : ''} uur`);
const plusMin = (time, m) => { const [a, b] = time.split(':').map(Number), t = (a * 60 + b + m) % 1440; return pad(Math.floor(t / 60)) + ':' + pad(t % 60); };
const DAYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], FULL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'], byWeek = (l) => [...l].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
const and = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`);
const rhythm = (e) => { const l = byWeek(daysOf(e)); return `${e.every === 2 ? 'Om de week' : 'Elke'} ${l.length === 7 ? 'dag' : l.length === 1 ? FULL[l[0]] : and(l.map((x) => DAYS[x]))}`; };
const PAGES_EV = ['agenda', 'streams', 'overzicht', 'vandaag', 'taken'];
function editEvent(e, date = TODAY(), at = {}) {
  const isNew = !e, lens = [...new Set([...LEN, at.mins || e?.mins || 60])].sort((a, b) => a - b), old = e && structuredClone(e), day0 = e ? e.date || e.from || date : date;
  const v0 = e ? { ...e, mins: e.mins || 60, date: day0, repeat: e.date ? 0 : e.every || 1, days: e.date ? [weekdayOf(e.date)] : daysOf(e), until: e.until || '', prep: !!e.prep } : { title: '', type: at.time ? 'anders' : 'stream', date, time: '', mins: 60, repeat: 0, days: [weekdayOf(date)], until: '', prep: true, note: '', ...at };
  const skip = !isNew && !e.date && occurs(e, date) && h('div.f', {}, h('label', {}, 'Alleen deze keer'), h('div.opts', {}, h('button', { onclick: () => { closeLayer(); e.skip = [...(e.skip || []), date]; const after = () => { save('events'); refresh(...PAGES_EV); }; after(); toast(`Vervalt op ${dateNL(date + 'T00:00')}`, { label: 'Ongedaan maken', run: () => { const x = S.events.find((q) => q.id === e.id); if (x) x.skip = x.skip.filter((q) => q !== date); after(); } }); } }, `${dateNL(date + 'T00:00', { weekday: 'long', day: 'numeric', month: 'long' })} overslaan`)));
  sheet({ title: isNew ? 'Inplannen' : 'Afspraak', value: v0, extra: skip, fields: [{ key: 'title', label: 'Titel', ph: 'Bijvoorbeeld: toernooistream' }, { key: 'type', label: 'Soort', kind: 'opts', options: Object.entries(EVT).map(([k, x]) => [k, x[0]]) }, { key: 'date', label: 'Datum, of de eerste dag', kind: 'date' }, { key: 'time', label: 'Begint om', kind: 'time' }, { key: 'mins', label: 'Duurt', kind: 'opts', options: lens.map((m) => [m, dur(m)]) },
    { key: 'repeat', label: 'Herhalen', kind: 'opts', options: [[0, 'Nee'], [1, 'Elke week'], [2, 'Om de week']] }, { key: 'days', label: 'Op deze dagen', kind: 'multi', options: byWeek([0, 1, 2, 3, 4, 5, 6]).map((x) => [x, DAYS[x]]), when: (v) => v.repeat }, { key: 'until', label: 'Tot en met, leeg is altijd', kind: 'date', when: (v) => v.repeat }, { key: 'prep', label: 'Voorbereiding op je to-dolijst', kind: 'opts', options: [[true, 'Ja'], [false, 'Nee']], when: (v) => v.type === 'stream' }, { key: 'note', label: 'Notities', kind: 'area' }],
    save: ({ repeat, days, until, date: d, prep, ...v }) => {
      d ||= TODAY(); for (const k of ['weekday', 'from', 'every']) delete v[k];
      if (!repeat) { v.date = d; delete v.skip; } else { if (repeat === 2 || isNew || old.date || old.from || d !== day0) v.from = d; v.days = byWeek(days.length ? days : [weekdayOf(d)]); v.every = repeat; if (until) v.until = until; }
      if (v.type === 'stream' && prep) v.prep = true; else delete v.prepped;
      if (old?.date && v.date && v.date !== old.date) { moveAlong(old, v.date); if (v.prepped) v.prepped = [v.date]; save('tasks'); }
      const it = { ...v, id: isNew ? uid() : e.id }; S.events = S.events.filter((x) => x.id !== it.id); S.events.push(it); prepare(it); save('events'); refresh(...PAGES_EV);
    }, remove: isNew ? null : () => {
      const gone = S.tasks.filter((t) => t.ev === e.id && !t.done), re = () => { save('events'); save('tasks'); refresh(...PAGES_EV); }; S.events = S.events.filter((x) => x.id !== e.id); S.tasks = S.tasks.filter((t) => !gone.includes(t)); re();
      toast(gone.length ? 'Afspraak en voorbereiding verwijderd' : 'Afspraak verwijderd', { label: 'Ongedaan maken', run: () => { S.events.push(e); S.tasks.push(...gone); re(); } });
    } });
}
/** Taken die bij een afspraak horen schuiven mee als die naar een andere dag gaat. */
function moveAlong(e, day) {
  const n = Math.round((Date.parse(day) - Date.parse(e.date)) / 864e5), now = TODAY();
  for (const t of S.tasks) if (!t.done && t.due) { if (t.id === e.task) t.due = day; else if (t.ev === e.id) { const x = shiftDay(t.due, n); t.due = x < now ? now : x; } }
}
/* streamvoorbereiding: vaste id's, zodat pc en telefoon nooit dubbele taken maken */
const PREP = [{ id: 'v1', title: 'Thumbnail maken', before: 2 }, { id: 'v2', title: 'Titel bedenken', before: 1 }, { id: 'v3', title: 'Stream aankondigen', before: 1 }];
const prepList = () => set.prep || PREP;
/** Een losse stream krijgt meteen zijn lijstje, een herhalende een week van tevoren. */
function prepare(only) {
  const now = TODAY(); let n = 0;
  for (const e of only ? [only] : S.events) {
    if (!e.prep || e.type !== 'stream') continue;
    for (const day of e.date ? (e.date >= now ? [e.date] : []) : [...Array(8)].map((_, i) => shiftDay(now, i)).filter((d) => occurs(e, d))) {
      if ((e.prepped || []).includes(day)) continue; e.prepped = [...(e.prepped || []).filter((d) => d >= now), day]; n++;
      for (const p of prepList()) { const id = `v-${e.id}-${day}-${p.id}`, due = shiftDay(day, -p.before); if (!S.tasks.some((t) => t.id === id)) S.tasks.unshift({ id, title: `${p.title}, stream ${FULL[weekdayOf(day)]}`, area: 'content', done: false, due: due < now ? now : due, note: `Voor ${e.title} op ${dateNL(day + 'T00:00', { weekday: 'long', day: 'numeric', month: 'long' })}`, ev: e.id }); }
    }
  }
  if (n) { save('tasks'); if (!only) { save('events'); refresh('agenda', 'taken', 'vandaag', 'overzicht'); } }
}
const tick = (t, coll, after) => h('button.ck', { class: t.done ? 'on' : '', role: 'checkbox', 'aria-checked': String(!!t.done), 'aria-label': t.title, onclick: (e) => { e.stopPropagation(); t.done = !t.done; e.currentTarget.classList.toggle('on', t.done); e.currentTarget.closest('.task,.line')?.classList.toggle('done', t.done); save(coll); setTimeout(after, 380); } }, icon('check'));

/* ---------- overzicht ---------- */
let ovT = null;
const goalOf = (n, step = 100) => (Math.floor(n / step) + 1) * step;
/** Volgers per dag over de laatste 30 dagen, teruggerekend vanaf het huidige aantal. */
function followSeries() {
  const d = S.twitch?.followDays; if (!d) return []; let n = tw().followers ?? S.twitch.followers ?? 0; const out = [], now = new Date();
  for (let i = 0; i < 30; i++) { const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i), k = d[iso(x)] || 0; out.unshift({ label: dateNL(x), value: n, title: dateNL(x, { weekday: 'long', day: 'numeric', month: 'long' }), sub: `${nf(n)} volgers, ${k} nieuw` }); n -= k; } return out;
}
const twEmpty = (t, s) => h('div.empty', { style: 'padding:.5rem' }, icon('broadcast'), h('b', {}, t), h('div', {}, s), !linked && h('button.pill.w', { style: 'margin-top:.4rem', onclick: (e) => { e.stopPropagation(); linkTwitch(); } }, 'Twitch koppelen'));
/** Meest bruikbare cijfers om streams mee te vergelijken: het eerste waar genoeg van bekend is. */
const metricsOf = (l) => Object.keys(METRICS).filter((k) => l.filter((s) => metric(s, k) != null).length >= 2);
const metricChart = (all, k, max, onpick, sel) => {
  const l = all.filter((s) => metric(s, k) != null).slice(0, max).reverse();
  return lineChart(l.map((s) => ({ id: s.id, label: dateNL(s.start), value: metric(s, k), title: s.title, sub: `${dateNL(s.start, { weekday: 'long', day: 'numeric', month: 'long' })}, ${nf(metric(s, k))} ${METRICS[k][1]}` })), { onpick, marks: l.map((s, i) => ({ i, id: s.id })).filter((m) => m.id === sel) });
};
function twitchCard() {
  const t = tw(), all = allStreams(S), keys = metricsOf(all).slice(0, 4), box = h('div', { style: 'flex:1;display:flex;flex-direction:column;min-height:0' }); if (!keys.includes(ovT)) ovT = keys[0];
  const draw = () => {
    if (!ovT) return box.replaceChildren(twEmpty('Klaar voor je volgende stream', 'Na je streams zie je hier grafieken van hoe het ging.'));
    const l = all.filter((s) => metric(s, ovT) != null).slice(0, 12), avg = l.reduce((a, s) => a + metric(s, ovT), 0) / l.length;
    box.replaceChildren(h('div.row', {}, big(avg), h('span.dim.cut', { style: 'font-size:.78rem' }, `${METRICS[ovT][1]} per stream, laatste ${l.length}`)), metricChart(all, ovT, 12, (d) => go('streams', { tab: 'cijfers', id: d.id })));
  };
  draw();
  return h('div.card.mag.lift.pop', { style: '--d:0', onclick: () => go('streams', { tab: 'cijfers' }) }, h('div.row', { style: 'margin-bottom:.35rem' }, h('h3.grow', {}, t.live && h('span.dot.live', { style: '--c:#ff3b5c;margin-right:.3rem' }), 'Je streams', icon('caret-right')), keys.length > 1 && h('div', { onclick: (e) => e.stopPropagation() }, segment(keys.map((k) => [k, METRICS[k][0]]), ovT, (x) => { ovT = x; draw(); }))), box);
}
function overzicht() {
  const hr = new Date().getHours(), t = tw(), Y = yt(), N = S.nexkern, hide = set.streamMode;
  const title = `${hr < 6 ? 'Goedenacht' : hr < 12 ? 'Goedemorgen' : hr < 18 ? 'Goedemiddag' : 'Goedenavond'}${PHONE ? '' : ', ' + (set.name || 'Fabiannn')}`;
  const card = (cls, d, name, to, ...k) => h('div.card.lift.pop', { class: cls, style: `--d:${d}`, tabindex: 0, role: 'link', 'aria-label': name, onclick: () => go(...[to].flat()), onkeydown: (e) => e.key === 'Enter' && e.target === e.currentTarget && go(...[to].flat()) }, h('h3', {}, name, icon('caret-right')), ...k);
  const bars = (rows) => { const mx = Math.max(...rows.map((r) => r[1]), 1); return h('div', { style: 'flex:1;display:flex;flex-direction:column;justify-content:space-evenly;margin-top:.3rem' }, rows.map(([l, n, c, r], i) => h('div', {}, h('div.row', { style: 'font-size:.78rem;font-weight:600;margin-bottom:.28rem' }, h('span.grow', {}, l), r && h('span.dim', {}, r), h('span.num', {}, n)), h('div.bar', {}, h('i', { style: `--d:${i};width:${(n / mx) * 100}%;background:${c}` }))))); };
  const BL = ['#fff', '#3f83f5', '#1f55d8', '#0c2f94'];

  // Twitch: volgers, subs en volgende stream
  const g = goalOf(t.followers || 0), nx = nextEvent('stream'), newClips = (S.twitch?.clips || []).filter((c) => Date.now() - new Date(c.at) < 7 * 864e5).length;
  const line = (ic, l, v) => h('div.row', { style: 'font-size:.8rem' }, icon(ic), h('span.dim.grow', {}, l), h('b.cut', {}, v));
  const channel = card('grn', 1, 'Je kanaal', 'streams', h('div.row', {}, t.followers != null ? big(t.followers) : h('div.big', {}, '?'), h('span.dim', { style: 'font-size:.78rem' }, 'volgers')), h('div.bar', { style: 'background:rgba(255,255,255,.14);margin:.55rem 0 .35rem;height:.7rem;flex:none' }, h('i', { style: `width:${Math.max(3, (t.followers || 0) - g + 100)}%;background:linear-gradient(90deg,#ffa574,#ffd0a8)` })), h('div.dim', { style: 'font-size:.75rem' }, `Nog ${nf(g - (t.followers || 0))} tot ${nf(g)}`),
    h('div', { style: 'margin-top:auto;display:flex;flex-direction:column;gap:.6rem' }, line('broadcast', 'Status', t.live ? 'Je bent live' : 'Offline'), S.twitch?.subs != null && line('star', 'Subs', nf(S.twitch.subs)), linked && line('video-camera', 'Clips deze week', nf(newClips)), line('calendar-blank', 'Volgende', nx ? `${dayName(nx.date)} ${nx.time || ''}` : 'niet gepland'), S.streams[0] && !linked && line('users', 'Laatste stream', `${nf(S.streams[0].avg)} gemiddeld`)));

  // Nexkern: pijplijn en opvolging. In streammodus komen hier ideeën en je beste video's.
  const open = N.leads.filter(isOpen), mrr = N.leads.filter((l) => l.stage === 'klant').reduce((a, l) => a + num(l.monthly), 0), ideasOpen = S.ideas.filter((i) => i.stage !== 'online').length;
  const ideaRows = STAGES.slice(0, 4).map((s, i) => [s[1], S.ideas.filter((x) => x.stage === s[0]).length, BL[i]]);
  const ideas = (cls, d) => card(cls, d, 'Ideeën', 'ideeen', h('div.row', {}, big(ideasOpen), h('span.dim', { style: 'font-size:.78rem' }, 'in de maak')), bars(cls === 'blu' ? ideaRows : ideaRows.map((r, i) => [r[0], r[1], STAGES[i][2]])));
  const crm = card('blu', 2, 'Nexkern CRM', ['nexkern', { tab: 'crm' }], h('div.row', {}, big(open.reduce((a, l) => a + num(l.monthly), 0), euro), h('span.dim', { style: 'font-size:.78rem' }, 'per maand mogelijk')), N.leads.length ? bars(LEADS.slice(0, 4).map(([id, l], i) => { const x = N.leads.filter((q) => q.stage === id); return [l, x.length, BL[i], x.length ? euro(x.reduce((a, q) => a + num(q.monthly), 0)) : '']; })) : h('div.empty', { style: 'padding:.4rem;color:inherit' }, icon('handshake'), h('b', { style: 'color:inherit' }, 'Nog geen leads'), h('button.pill.sm', { style: 'background:#0c1c3a;color:#fff', onclick: (e) => { e.stopPropagation(); editLead(); } }, icon('plus'), 'Eerste lead')), mrr > 0 && h('div', { style: 'font-size:.78rem;font-weight:620;margin-top:.5rem' }, `Klanten: ${euro(mrr)} per maand`));

  const todo = [...toJudge().map((v) => ({ v })), ...followUps().map((l) => ({ l })), ...waiting().filter((p) => !openTasks().some((x) => x.project === p.id)).map((p) => ({ p })), ...openTasks().sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map((x) => ({ t: x }))];
  const row = (cls, ic, t1, t2, btn, run, open = run) => h('div.line', {}, h('span.ic', { class: cls }, icon(ic)), h('button.grow', { style: 'min-width:0;text-align:left', onclick: open }, h('div.t.cut', { title: t1 }, t1), h('div.s.cut', { title: t2 }, t2)), h('button.pill.w.sm', { onclick: run }, btn));
  const wait = h('div.card.pop', { style: '--d:3' }, h('div.row', {}, h('h3.grow', {}, 'Wacht op jou'), h('button.dim', { style: 'font-size:.78rem;font-weight:600', onclick: () => go('taken') }, `Alle ${todo.length}`)),
    h('div', { style: 'flex:1;overflow:hidden;margin-top:.3rem' }, todo.length ? todo.slice(0, 5).map(({ l, p, v, t: x }) => v ? row('c-purple', 'image', v.title, last(v).id === 'v1' ? 'Voorbeeld van Claude' : `Versie ${last(v).id.slice(1)} van Claude`, 'Bekijk', () => openPreview(v.id)) : l ? row('c-kern', 'phone', l.name, `${l.next || 'Opvolgen'}, ${dayName(l.nextDate)}`, 'Open', () => editLead(l)) : p ? row('c-' + p.color, p.icon, p.name, p.next || 'Wacht op jou', 'Klaar', () => stepDone(p), () => editProject(p))
      : row(x.area === 'nexkern' ? 'c-kern' : 'c-teal', x.area === 'nexkern' ? 'briefcase' : 'check-square', x.title, x.due ? 'Deadline ' + dayName(x.due) : x.area === 'nexkern' ? 'Nexkern' : 'Content', 'Klaar', () => { put('tasks', x.id, { done: true }); save('tasks'); refresh('overzicht'); toast('Afgevinkt', { label: 'Ongedaan maken', run: () => { put('tasks', x.id, { done: false }); save('tasks'); refresh('overzicht'); } }); }, () => editTask(x))) : empty('check-square', 'Niets dat op je wacht')));
  const nDone = N.steps.filter((s) => s.done).length;
  const steps = card('ora', 4, 'Nexkern opstarten', ['nexkern', { tab: 'bedrijf' }], h('div.row', {}, h('div.big', {}, `${nDone} van ${N.steps.length}`), h('span.dim', { style: 'font-size:.78rem' }, 'stappen klaar')), h('div.bar', { style: 'margin:.55rem 0 .5rem;background:rgba(58,28,2,.17);flex:none' }, h('i', { style: `width:${(nDone / (N.steps.length || 1)) * 100}%;background:#3a1c02` })),
    h('div', { style: 'flex:1;overflow:hidden', onclick: (e) => e.stopPropagation() }, N.steps.filter((s) => !s.done).slice(0, 4).map((s) => h('div.line', { style: 'padding:.32rem 0;gap:.6rem' }, h('button.ck', { style: 'border-color:rgba(58,28,2,.5)', role: 'checkbox', 'aria-checked': 'false', 'aria-label': s.title, onclick: (e) => { s.done = true; e.currentTarget.classList.add('on'); save('nexkern'); setTimeout(() => refresh('overzicht'), 380); } }, icon('check')), h('span', { style: 'font-size:.79rem;font-weight:580;line-height:1.3' }, s.title)))));
  const vids = Y.videos.slice(0, 10).reverse(), all = Y.videos.slice().sort((a, b) => b.views - a.views), tot = all.reduce((a, v) => a + v.views, 0), dc = ['#fff', '#e23b2e', '#7a2f06'];
  const youtube = card('cha', 5, 'YouTube', 'youtube', h('div.row', {}, big(Y.subs || 0), h('span.dim', { style: 'font-size:.78rem' }, 'abonnees'), h('span.grow'), h('span.dim', { style: 'font-size:.74rem' }, `${short(tot)} weergaven`)), lineChart(vids.map((v) => ({ label: dateNL(v.published), value: v.views, title: v.title, sub: `${nf(v.views)} weergaven`, id: v.id })), { color: '#ff5f8f', onpick: (v) => web('https://www.youtube.com/watch?v=' + v.id) }));
  const tiktok = card('tik', 5, 'TikTok', 'tiktok', ...tiktokCard({ S, PHONE, pick: (id) => go('tiktok', { video: id }), link: () => linkTiktok(ttOpts) }));
  const share = (d) => card('ora', d, 'Best bekeken', 'youtube', h('div.row', { style: 'flex:1;gap:1rem;min-height:0' }, donut([...all.slice(0, 3).map((v, i) => ({ value: v.views, color: dc[i] })), { value: tot - all.slice(0, 3).reduce((a, v) => a + v.views, 0), color: 'rgba(58,28,2,.17)' }], [short(tot), 'weergaven']),
    h('div.grow', { style: 'display:flex;flex-direction:column;gap:.55rem;font-size:.74rem' }, all.slice(0, 3).map((v, i) => h('div', { style: 'display:flex;gap:.45rem;min-width:0' }, h('span.dot', { style: `--c:${dc[i]};margin-top:.3rem` }), h('div', { style: 'min-width:0' }, h('div', { title: v.title, style: 'font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' }, v.title), h('b.num', {}, nf(v.views))))))));
  const plan = h('div.card.pop', { style: '--d:6;grid-column:span 2' }, h('div.row.planh', {}, h('h3.grow', {}, 'Komende 7 dagen'), h('button.pill.sm', { onclick: () => go('vandaag') }, 'Vandaag'), h('button.pill.sm', { onclick: () => go('agenda') }, 'Agenda'), h('button.pill.sm', { onclick: () => editEvent() }, icon('plus'), 'Inplannen')), h('div', { style: 'display:grid;grid-template-columns:repeat(7,1fr);gap:.4rem;flex:1;margin-top:.8rem' }, [...Array(7)].map((_, i) => { const n = new Date(); return dayCell(new Date(n.getFullYear(), n.getMonth(), n.getDate() + i)); })));
  const docs = h('div.card.pop', { style: `--d:8;${hide ? 'grid-column:span 3' : N.leads.length || PHONE ? '' : 'grid-column:span 2'}` }, h('h3', {}, 'Laatste documenten'), h('div', { style: 'flex:1;overflow:hidden;margin-top:.3rem' }));
  hub.recent(5).then((l) => docs.lastChild.replaceChildren(...l.map((f) => h('button.line', { style: 'width:100%;text-align:left;padding:.34rem 0', onclick: () => preview(f) }, h('span.ic', { class: 'c-' + kind(f.name)[1], style: 'width:1.9rem;height:1.9rem;font-size:.9rem' }, icon(kind(f.name)[0])), h('div.grow', {}, h('div.t.cut', {}, f.name), h('div.s', {}, ago(f.time))))))).catch(() => {});
  return { title, tools: [h('button.pill.w', { onclick: addMenu }, icon('plus'), 'Toevoegen')], body: [snelbalk({ S, PHONE, doe, hub, naarPc: () => (PHONE ? naarPcSheet({ hub, S }) : go('documenten', { rel: 'Van iPhone' })) }), h('div', { id: 'ov' }, twitchCard(), channel, hide ? ideas('blu', 2) : crm, wait, youtube, tiktok, plan, hide ? share(7) : steps, docs, !hide && ideas('', 9), !hide && share(9))] };
}
const doe = (wat, op, x) => knopDoe({ S, hub, PHONE }, wat, op, x);
function menu(e, items) {
  const r = e.currentTarget.getBoundingClientRect(), m = h('div.menu', { style: `top:${r.bottom + 10}px;right:${Math.max(16, innerWidth - r.right - 40)}px` }, items); layer(m); m.querySelector('button')?.focus();
}
const mi = (ic, color, t, s, run) => h('button', { onclick: () => { closeLayer(); run(); } }, h('span.ic', { class: 'c-' + color }, icon(ic)), h('span.grow', {}, h('div', { style: 'font-weight:600' }, t), s && h('div.dim', { style: 'font-size:.75rem' }, s)));
const addMenu = (e) => menu(e, [mi('lightbulb', 'green', 'Idee', 'Voor een video, TikTok of stream', () => editIdea()), mi('check-square', 'orange', 'Taak', null, () => editTask()), mi('calendar-blank', 'white', 'Inplannen', 'Stream, upload of afspraak', () => editEvent()), mi('briefcase', 'kern', 'Lead', 'Nieuw bedrijf voor Nexkern', () => editLead()), mi('kanban', 'blue', 'Project', null, () => editProject()), mi('microphone', 'black', 'Inspreken', 'Een idee of taak', talk), PHONE && mi('monitor-play', 'purple', 'Bestand naar je pc', "Foto's, video's of iets uit Bestanden", () => naarPcSheet({ hub, S }))].filter(Boolean));
function notices(e) {
  const l = waiting(), due = openTasks().filter((t) => t.due && t.due <= TODAY());
  const items = [...claudeHulp(S).map((x) => mi('chat-circle-dots', 'purple', x.titel, x.vraag || 'Claude heeft je nodig', () => go('voorbeelden'))), ...toJudge().map((p) => mi('image', 'purple', p.title, 'Wacht op je oordeel', () => openPreview(p.id))), tw().live && mi('broadcast', 'red', 'Je bent live', tw().uptime, () => go('streams')), ...due.map((t) => mi('flag', 'orange', t.title, 'Deadline ' + dayName(t.due), () => go('taken'))), ...followUps().map((x) => mi('briefcase', 'kern', x.name, x.next || 'Opvolgen', () => editLead(x))), ...l.map((p) => mi(p.icon, p.color, p.name, p.next, () => editProject(p)))].filter(Boolean);
  menu(e, items.length ? items : [h('div', { style: 'padding:1rem;text-align:center' }, 'Je bent helemaal bij.')]);
}

/* ---------- ideeën ---------- */
let ideaType = 'alles';
let onlineAll = false;
function ideeen() {
  const list = (st) => S.ideas.filter((i) => i.stage === st && (ideaType === 'alles' || i.type === ideaType));
  const board = h('div.board', {}, STAGES.map(([id, name, color], c) => {
    const items = list(id), vids = id === 'online' && ideaType !== 'tiktok' && ideaType !== 'stream' ? yt().videos.slice(0, 6) : [], total = items.length + vids.length;
    const cut = PHONE && id === 'online' && !onlineAll && items.length + vids.length > 3; if (cut) { items.splice(3); vids.splice(3 - items.length); }
    return h('div.col.pop', { class: total ? '' : 'leeg', style: `--d:${c}`, 'data-stage': id }, h('header', {}, h('span.dot', { style: `--c:${color}` }), name, h('span.n.num', {}, total), PHONE && id !== 'online' && [h('span.grow'), h('button.rb', { 'aria-label': `Idee toevoegen bij ${name}`, onclick: () => editIdea(null, id) }, icon('plus'))]),
      h('div.list', {}, items.map(ideaCard), vids.map((v) => h('button.idea', { style: 'cursor:pointer', onclick: () => web('https://www.youtube.com/watch?v=' + v.id) }, h('div.row', { style: 'align-items:flex-start' }, h('span.ic.c-pink', {}, icon('youtube-logo')), h('div.grow', {}, h('div.t', {}, v.title), h('div.nt', {}, `${nf(v.views)} weergaven, ${ago(v.published)}`)))))),
      cut && h('button.pill.sm', { style: 'margin-top:.6rem;align-self:center', onclick: () => { onlineAll = true; render(undefined, false); } }, `Alle ${total} tonen`), !PHONE && id !== 'online' && h('button.add', { style: 'margin-top:.5rem', onclick: () => editIdea(null, id) }, icon('plus'), 'Idee'));
  }));
  board.addEventListener('pointerdown', drag(() => S.ideas, (l) => { S.ideas = l; save('ideas'); }));
  return { tools: [h('button.pill.w', { onclick: () => editIdea() }, icon('plus'), 'Nieuw idee'), segment([['alles', 'Alles'], ...Object.entries(TYPES).map(([k, v]) => [k, v[0]])], ideaType, (t) => { ideaType = t; render(undefined, false); })].reverse(), body: board };
}
function ideaCard(i) {
  const T = TYPES[i.type] || TYPES.youtube;
  return h('button.idea', { 'data-id': i.id, onclick: () => { if (!dragged) editIdea(i); }, onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const k = STAGES.findIndex((s) => s[0] === i.stage) + d; if (STAGES[k]) { i.stage = STAGES[k][0]; save('ideas'); render(undefined, false); $(`[data-id="${i.id}"]`)?.focus(); } } } },
    h('div.row', { style: 'align-items:flex-start' }, h('span.ic', { class: 'c-' + T[2] }, icon(T[1])), h('div.grow', {}, h('div.t', {}, i.title), i.note && h('div.nt', {}, i.note))), (i.tag || i.date) && h('div.row', { style: 'gap:.35rem;flex-wrap:wrap' }, i.date && h('span.tag', {}, icon('calendar-blank'), dayName(i.date)), i.tag && h('span.tag', {}, icon('sparkle'), i.tag)));
}
let dragged = false;
/** Kaarten slepen: de kaart zweeft mee en de rest schuift soepel op. */
const drag = (get, put_) => function (e) {
  const el = e.target.closest('.idea[data-id]'); if (!el || e.button) return; dragged = false; if (e.pointerType === 'touch') return hold(el, e, get, put_); lift(el, e, get, put_);
};
/** Op een aanraakscherm eerst even vasthouden, zodat scrollen gewoon blijft werken. */
function hold(el, e, get, put_) {
  const stop = () => { clearTimeout(t); removeEventListener('pointermove', far); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
  const far = (m) => { if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 8) stop(); };
  const t = setTimeout(() => { stop(); const block = (x) => x.preventDefault(), free = () => { document.removeEventListener('touchmove', block); removeEventListener('pointerup', free); removeEventListener('pointercancel', free); }; document.addEventListener('touchmove', block, { passive: false }); addEventListener('pointerup', free); addEventListener('pointercancel', free); lift(el, e, get, put_, true); }, 330);
  addEventListener('pointermove', far); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
}
function lift(el, e, get, put_, now) {
  const x0 = e.clientX, y0 = e.clientY, r = el.getBoundingClientRect(), board = el.closest('.board'); let fly, target, last = e, edge = null;
  const flip = (fn) => { const cards = [...document.querySelectorAll('.idea[data-id]')], a = cards.map((c) => c.getBoundingClientRect()); fn(); if (reduced.matches) return; cards.forEach((c, i) => { const b = c.getBoundingClientRect(), dx = a[i].x - b.x, dy = a[i].y - b.y; if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); };
  const move = (m) => {
    last = m; if (!fly) { if (!now && Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return; dragged = true; fly = el.cloneNode(true); fly.classList.add('fly'); fly.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.width}px`; document.body.append(fly); el.classList.add('ghost'); }
    fly.style.transform = `translate(${m.clientX - x0}px,${m.clientY - y0}px)`;
    const col = document.elementFromPoint(m.clientX, m.clientY)?.closest('.col'); document.querySelectorAll('.col').forEach((c) => c.classList.toggle('over', c === col)); if (!col) return;
    const L = $('.list', col), after = [...L.children].find((c) => c !== el && (!c.dataset.id || m.clientY < c.getBoundingClientRect().y + c.offsetHeight / 2)) || null;
    target = col.dataset.stage; if (el.parentNode !== L || el.nextElementSibling !== after) flip(() => L.insertBefore(el, after));
  };
  const end = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); clearInterval(edge); if (!fly) return;
    const b = el.getBoundingClientRect(), done = () => {
      fly.remove(); el.classList.remove('ghost');
      const order = [...document.querySelectorAll('.idea[data-id]')].map((c) => c.dataset.id), all = get(), it = all.find((i) => i.id === el.dataset.id);
      if (it) { if (target && it.stage !== target) { it.stage = target; it.moved = TODAY(); } const seen = all.filter((i) => order.includes(i.id)).sort((p, q) => order.indexOf(p.id) - order.indexOf(q.id)); let n = 0; put_(all.map((i) => (order.includes(i.id) ? seen[n++] : i))); }
      render(undefined, false); setTimeout(() => (dragged = false), 0);
    };
    fly.style.rotate = '0deg'; fly.style.scale = '1'; const a = fly.animate([{ transform: fly.style.transform }, { transform: `translate(${b.x - r.x}px,${b.y - r.y}px)` }], { duration: reduced.matches ? 1 : 260, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); a.onfinish = done;
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  if (now) { move(e); edge = setInterval(() => { const d = last.clientX < 46 ? -1 : last.clientX > innerWidth - 46 ? 1 : 0; if (d) { board.scrollLeft += d * 9; move(last); } if (PHONE) { const v = $('#view'), s = last.clientY < 130 ? -1 : last.clientY > innerHeight - 130 ? 1 : 0; if (s) { v.scrollTop += s * 7; move(last); } } }, 16); board.style.scrollSnapType = 'none'; }
}

/* ---------- projecten ---------- */
function projecten() {
  const card = (p, d) => h('div.card.lift.pop', { style: `--d:${d};display:flex;flex-direction:column;gap:.75rem;min-height:12.5rem`, tabindex: 0, role: 'button', onclick: () => editProject(p), onkeydown: (e) => e.key === 'Enter' && e.target === e.currentTarget && editProject(p) },
    h('div.row', {}, h('span.ic', { class: 'c-' + p.color }, icon(p.icon)), h('div.grow.cut', { style: 'font-weight:620;font-size:1rem' }, p.name), h('span.tag', { class: 'st-' + p.status }, h('span.dot'), STATUS[p.status])),
    h('div.dim', {}, p.now), h('div.row', { style: 'margin-top:auto;align-items:flex-start' }, h('div.grow', {}, h('div.faint', { style: 'font-size:.72rem;font-weight:600' }, 'Volgende stap'), h('div', { style: 'font-weight:560' }, p.next || 'Nog niets ingevuld')), (p.next || p.status === 'jij') && h('button.ck', { 'aria-label': `Stap van ${p.name} afvinken`, title: 'Afvinken', onclick: (e) => { e.stopPropagation(); e.currentTarget.classList.add('on'); setTimeout(() => stepDone(p), 250); } }, icon('check'))),
    h('div.row', { style: 'flex-wrap:wrap;gap:.4rem' }, (p.links || []).map((l) => h('button.pill.sm', { onclick: (e) => { e.stopPropagation(); web(l.url); } }, l.label, icon('arrow-up-right'))), p.folder && h('button.pill.sm', { onclick: (e) => { e.stopPropagation(); go('documenten', { rel: p.folder }); } }, icon('folder'), 'Map')));
  let d = 0; const group = (id, name) => { const l = S.projects.filter((p) => p.group === id && !p.archived); return [h('div.sec', {}, name, h('span.faint', {}, l.length)), h('div.grid.g3', {}, l.map((p) => card(p, d++)), h('button.add.pop', { style: `--d:${d};min-height:12.5rem;border-radius:1.25rem`, onclick: () => editProject(null, id) }, icon('plus'), 'Project'))]; };
  return { tools: [h('button.pill.w', { onclick: () => editProject() }, icon('plus'), 'Nieuw project')], body: [...group('content', 'Content'), ...(set.streamMode ? [h('div.sec', {}, icon('eye-slash'), 'Bedrijf is verborgen in streammodus')] : group('bedrijf', 'Bedrijf'))] };
}

/* ---------- taken ---------- */
const taskRow = (t, i, after) => h('div.task.rise', { class: t.done ? 'done' : '', style: `--d:${i}`, onclick: () => editTask(t) }, tick(t, 'tasks', after), h('div.grow', {}, h('div.t', { style: 'font-weight:570' }, t.title), t.note && h('div.dim.cut', { style: 'font-size:.76rem' }, t.note)), previewTag(t), t.project && S.projects.some((p) => p.id === t.project) && h('span.tag.wide', {}, S.projects.find((p) => p.id === t.project).name), t.due && h('span.tag', { style: !t.done && t.due < TODAY() ? 'background:#e5304a' : '' }, dayName(t.due)));
const quick = (ph, add) => { const i = h('input', { placeholder: ph, 'aria-label': ph, onkeydown: (e) => { if (e.key === 'Enter') { e.stopPropagation(); go_(); } } }); const go_ = () => { const v = i.value.trim(); if (v) { add(v); } }; return h('div.quick', {}, i, h('button.pill.w', { onclick: go_ }, 'Toevoegen')); };
const tkOpen = new Set();
/** Een regel met vinkje, voor een taak of voor de volgende stap van een project. */
/** De volgende stap van een project wordt een gewone taak zodra Claude hem gaat doen, zodat je kunt volgen hoe ver hij is. */
const stapTaak = (p) => ({ id: uid(), title: p.next, area: p.group === 'bedrijf' ? 'nexkern' : 'content', done: false, project: p.id });
const doeSheet = (t, re, p) => doeVraag({ t, naam: (p || projOf(t))?.name, start: p && (() => { S.tasks.unshift(t); put('projects', p.id, { next: '', status: p.status === 'jij' ? 'bezig' : p.status }); save('projects'); }), hub, put, save, re, mic: micFor, plain, linkClaude });
const todoRow = ({ t, p }, i, re, name = true, ...more) => {
  const q = t ? projOf(t) : p, st = t && doeStand(S, t);
  return h('div.task.rise', { class: t?.done ? 'done' : '', style: `--d:${i}`, onclick: () => (t ? editTask(t) : editProject(p)) },
    t ? tick(t, 'tasks', re) : h('button.ck', { 'aria-label': p.next, onclick: (e) => { e.stopPropagation(); e.currentTarget.classList.add('on'); setTimeout(() => stepDone(p), 250); } }, icon('check')),
    h('div.grow', {}, h('div.t', { style: 'font-weight:570' }, t ? shortTask(t) : p.next), name && q && h('div.dim', { style: 'font-size:.76rem' }, q.name), doeRegel(st)), t && previewTag(t), st?.k === 'af' && h('button.pill.sm.w', { onclick: (e) => { e.stopPropagation(); put('tasks', t.id, { done: true }); save('tasks'); re(); } }, 'Klopt'), st?.k === 'vraag' && h('button.pill.sm.w', { onclick: (e) => { e.stopPropagation(); go('voorbeelden'); } }, 'Antwoord'), page === 'taken' && doeKnop(t || { title: p.next }, () => (t ? doeSheet(t, re) : doeSheet(stapTaak(p), re, p)), PHONE), t?.due && h('span.tag', { style: !t.done && t.due < TODAY() ? 'background:#e5304a' : '' }, dayName(t.due)), ...more);
};
function taken() {
  const re = () => refresh('taken'), first = firstUp(3), d0 = { n: 1 };
  const add = (p) => quick('Taak toevoegen', (v) => { S.tasks.unshift({ id: uid(), title: v, area: p?.group === 'bedrijf' ? 'nexkern' : 'content', done: false, ...(p && p.id !== 'nexkern' ? { project: p.id } : {}) }); save('tasks'); re(); setTimeout(() => document.querySelector(`[data-g="${p?.id || '-'}"] .quick input`)?.focus(), 30); });
  const group = (p) => {
    const id = p?.id || '-', l = S.tasks.filter((t) => !hid(t) && (projOf(t)?.id || '-') === id), left = l.filter((t) => !t.done), done = l.filter((t) => t.done), rows = [...(p && waitSteps().includes(p) ? [{ p }] : []), ...left.map((t) => ({ t }))];
    if (!rows.length && !done.length && p && p.id !== 'nexkern') return null;
    const all = tkOpen.has(id), show = all ? [...rows, ...done.map((t) => ({ t }))] : rows.slice(0, 4), rest = rows.length + done.length - show.length;
    return h('div.card.pop.tkg', { style: `--d:${d0.n++}`, 'data-g': id }, h('div.row', { style: 'margin-bottom:.7rem' }, h('span.ic', { class: 'c-' + (p?.color || 'teal') }, icon(p?.icon || 'check-square')), h('h3.grow.cut', { style: 'font-size:1rem' }, p?.name || 'Losse taken'), h('span.dim.num', {}, `${rows.length} open`)),
      show.map((x, i) => todoRow(x, i, re, false)), !rows.length && h('div.dim', { style: 'padding:.2rem 0 .8rem' }, 'Niets meer te doen.'),
      (rest > 0 || all) && h('button.pill.sm.tkm', { 'aria-expanded': String(all), onclick: () => { all ? tkOpen.delete(id) : tkOpen.add(id); re(); } }, icon(all ? 'minus' : 'plus'), all ? 'Minder' : rows.length > show.length ? `Nog ${rest}` : `${done.length} afgerond`), add(p));
  };
  const groups = [...S.projects.filter((p) => !p.archived && !(set.streamMode && p.group === 'bedrijf')).sort((a, b) => (a.group === 'bedrijf') - (b.group === 'bedrijf')).map(group), group(null)].filter(Boolean), cols = [[], []];
  if (set.streamMode) groups.push(locked('Nexkern-taken')); const size = (g) => 3 + g.querySelectorAll('.task').length; for (const g of groups) { const [a, b] = cols.map((c) => c.reduce((n, x) => n + size(x), 0)); cols[!PHONE && b < a ? 1 : 0].push(g); }
  return { tools: [h('button.pill.w', { onclick: () => editTask() }, icon('plus'), 'Nieuwe taak'), S.tasks.some((t) => t.done) && h('button.pill', { onclick: () => { const old = S.tasks; const n = old.filter((t) => t.done).length; S.tasks = old.filter((t) => !t.done); save('tasks'); refresh('taken'); toast(`${n} afgeronde taken opgeruimd`, { label: 'Ongedaan maken', run: () => { S.tasks = old; save('tasks'); refresh('taken'); } }); } }, 'Afgerond opruimen')].reverse(), body: [
    first.length > 0 && h('div.card.mag.pop.nu1', {}, h('div.row', { style: 'margin-bottom:.7rem' }, h('h3.grow', { style: 'font-size:1rem' }, 'Nu eerst'), h('span.dim', { style: 'font-size:.8rem' }, 'Deadlines eerst, daarna om de beurt per project')), h('div.nug', {}, first.map((x, i) => todoRow(x, i, re)))),
    h('div.tkc', {}, cols.filter((c) => c.length).map((c) => h('div', {}, c)))] };
}
const locked = (what) => h('div.card', { style: 'min-height:16rem' }, h('div.lock', {}, icon('shield-check'), h('b', { style: 'font-size:1.05rem' }, `${what} verborgen`), h('div.dim', {}, 'Streammodus staat aan, zodat kijkers dit niet zien.'), h('button.pill.w', { onclick: () => { muteUntilOff = true; streamMode(false); } }, 'Toch tonen')));

/* ---------- streams ---------- */
let stTab = 'cijfers', stSel = null, stK = null, stMin = null, stAll = false;
function linkTwitch(meteen) {
  if (PHONE) return toast('Koppel Twitch één keer in de hub op je pc');
  const go_ = async (id) => {
    let r; try { r = await hub.link(id); } catch (e) { return toast(e.message.replace(/^.*Error: /, '')); }
    set.twitchClientId = id; save('settings');
    layer(h('div.pal', { role: 'dialog', 'aria-label': 'Twitch koppelen', style: 'padding:2rem;text-align:center' }, h('div', { style: 'font-size:1.2rem;font-weight:620' }, 'Bevestig in je browser'), h('div.dim', { style: 'margin:.5rem 0 1.2rem' }, 'Twitch vraagt om deze code. Klik daarna op Activeren en Autoriseren.'), h('div.sel', { style: 'font-size:2.6rem;font-weight:700;letter-spacing:.14em' }, r.code), h('div.row', { style: 'justify-content:center;margin-top:1.4rem' }, h('button.pill.w', { onclick: () => web(r.url) }, 'Twitch openen', icon('arrow-up-right')), h('button.pill', { onclick: closeLayer }, 'Sluiten'))));
  };
  const step = (n, ...k) => h('div', { style: 'display:flex;gap:.8rem' }, h('span.ic.c-purple', { style: 'width:1.7rem;height:1.7rem;font-size:.8rem;font-weight:700' }, n), h('div.grow', { style: 'line-height:1.5' }, ...k));
  if (meteen === true && set.twitchClientId) return go_(set.twitchClientId);
  sheet({ title: 'Twitch koppelen', value: { id: set.twitchClientId || '' }, fields: [{ key: 'id', label: 'Client ID', ph: 'Plak hier de Client ID' }],
    extra: h('div', { style: 'display:flex;flex-direction:column;gap:1rem' }, h('div.dim', {}, 'Eénmalig, een paar minuten. De hub leest daarna mee met je clips, volgers, subs en uitzendingen. Je titel, game en tags veranderen alleen als jij dat in de hub doet.'),
      step(1, h('button.pill.sm', { onclick: () => web('https://dev.twitch.tv/console/apps/create') }, 'Open Twitch Developers', icon('arrow-up-right'))), step(2, 'Naam: ', h('b', {}, 'Fabiannn Hub'), ' met iets eigens erachter, want de naam moet uniek zijn. OAuth Redirect URL: ', h('b.sel', {}, 'http://localhost')), step(3, 'Categorie: ', h('b', {}, 'Analytics Tool'), '. Clienttype: ', h('b', {}, 'Openbaar (Public)'), '. Klik op Maken.'), step(4, 'Klik op Beheren, kopieer de Client ID en plak die hierboven. Een geheim heb je niet nodig.')),
    save: (v) => go_(v.id.trim()) });
}
const clipRow = (c, s) => h('button.vid', { onclick: () => /^https:\/\/([\w-]+\.)?twitch\.tv\//.test(c.url) && web(c.url) }, h('img', { src: c.thumb, alt: '', loading: 'lazy', onerror: (e) => e.target.replaceWith(h("i.noimg", {}, icon("video-camera"))) }), h('div.grow', {}, h('div', { style: 'font-weight:600' }, c.title), h('div.dim', { style: 'font-size:.77rem' }, `Door ${c.by}, ${s ? `om ${clock(s, c.min)}, ${span(c.min)} in de stream` : `${dateNL(c.at, { weekday: 'short', day: 'numeric', month: 'short' })} om ${new Date(c.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}${c.offset != null ? `, ${span(c.offset / 60)} in de uitzending` : ''}`}`)), h('div', { style: 'text-align:right;padding-right:.6rem' }, h('div.num', { style: 'font-weight:650;font-size:1.05rem' }, nf(c.views)), h('div.dim', { style: 'font-size:.74rem' }, 'weergaven')));
const linkCard = (why) => h('div.card.pop', { style: 'display:flex;align-items:center;gap:1.2rem;padding:1.4rem' }, h('span.ic.c-purple', { style: 'width:3.2rem;height:3.2rem;font-size:1.6rem' }, icon('twitch-logo')), h('div.grow', {}, h('div', { style: 'font-weight:620;font-size:1rem' }, 'Koppel je Twitch-kanaal'), h('div.dim', {}, why)), h('button.pill.w', { onclick: linkTwitch }, 'Koppelen'));
const st = (l, n, s, f) => h('div', {}, h('div.dim', { style: 'font-size:.76rem;font-weight:560' }, l), typeof n === 'number' ? big(n, f) : h('div.big', {}, n), h('div.dim.cut', { style: 'font-size:.74rem', title: s }, s));
function streams(arg) {
  if (arg?.tab) stTab = arg.tab; if (arg?.id) { stSel = arg.id; stMin = null; }
  const t = tw();
  const tools = [segment([['cijfers', 'Streams'], ['clips', 'Clips'], ['nu', 'Voorbereiden']], stTab, (x) => { stTab = x; render(undefined, false); }), h('button.pill.w', { onclick: () => editEvent() }, icon('plus'), 'Stream plannen')];
  return { tools, body: stTab === 'cijfers' ? streamNumbers(t) : stTab === 'clips' ? streamClips() : streamNow(t) };
}
const SRC = { gemeten: 'Elke minuut gemeten door de hub', twitch: 'Uit je uitzending op Twitch', clips: 'Teruggevonden via je clips', export: 'Uit je export van Twitch' };
function streamNumbers(t) {
  const all = allStreams(S), keys = metricsOf(all), out = [], s = all.find((x) => x.id === stSel) || all[0]; if (!keys.includes(stK)) stK = keys[0];
  const choose = (id) => { stSel = id; stMin = null; render(undefined, false); };
  if (!linked && !PHONE) out.push(linkCard('Dan zie je ook clips, subs, je groei per dag en je eerdere uitzendingen.'));
  if (t.live) out.push(h('div.card.row.pop', {}, h('span.dot.live', { style: '--c:#ff3b5c' }), h('div.grow', {}, 'Je bent live. De cijfers van deze stream staan hier een paar minuten nadat je stopt.')));
  if (!s) out.push(h('div.card.pop', { style: 'min-height:13rem' }, empty('broadcast', 'Nog geen streams', 'Laat de hub aanstaan als je live gaat, dan staan de cijfers hier na afloop.')));
  else out.push(...(s.points ? measuredStream(s) : pastStream(s)));
  if (stK) out.push(h('div.card.mag.pop', { style: 'height:19rem;display:flex;flex-direction:column' }, h('div.row', { style: 'flex-wrap:wrap' }, h('h3.grow', {}, 'Je streams naast elkaar'), segment(keys.map((k) => [k, METRICS[k][0]]), stK, (k) => { stK = k; render(undefined, false); })), h('div', { style: 'height:.5rem' }), metricChart(all, stK, 20, (d) => choose(d.id), s?.id)));
  if (all.length) { const show = stAll ? all : all.slice(0, 8);
    out.push(h('div.card.pop', { style: '--d:5' }, h('div.row', { style: 'margin-bottom:.6rem' }, h('h3.grow', {}, 'Alle streams'), h('span.faint', {}, all.length)), show.map((x) => h('button.task', { style: x === s ? 'background:var(--hover)' : '', onclick: () => { choose(x.id); $('#view').scrollTo({ top: 0, behavior: 'smooth' }); } }, h('span.ic.c-purple', {}, icon(x.src === 'clips' ? 'video-camera' : 'broadcast')), h('div.grow', {}, h('div.cut', { style: 'font-weight:600' }, x.title), h('div.dim', { style: 'font-size:.76rem' }, dateNL(x.start, { weekday: 'long', day: 'numeric', month: 'long' }), x.mins ? `, ${span(x.mins)} uur` : '')), x.avg != null && h('span.tag', {}, `${nf(x.avg)} gemiddeld`), x.gained > 0 && h('span.tag.wide', {}, `+${nf(x.gained)} volgers`), x.clips.length > 0 && h('span.tag.wide', {}, x.clips.length === 1 ? '1 clip' : `${x.clips.length} clips`))), all.length > 8 && h('button.add', { style: 'width:100%;margin-top:.5rem', onclick: () => { stAll = !stAll; render(undefined, false); } }, stAll ? 'Minder tonen' : `Alle ${all.length} streams tonen`))); }
  if (!PHONE) out.push(h('div.card.pop', { style: '--d:6;display:flex;align-items:center;gap:1rem;flex-wrap:wrap' }, h('div.grow', { style: 'min-width:16rem' }, h('div', { style: 'font-weight:620' }, 'Kijkers van oudere streams toevoegen'), h('div.dim', { style: 'font-size:.8rem' }, 'Twitch geeft die alleen via een bestand. Open Kanaalanalyse, kies je periode, klik op Exporteren en laad het bestand hier in.')), h('button.pill', { onclick: () => web(`https://dashboard.twitch.tv/u/${set.twitch}/analytics`) }, 'Kanaalanalyse', icon('arrow-up-right')), h('button.pill.w', { onclick: loadExport }, 'Bestand inladen')));
  return h('div.grid', {}, out);
}
async function loadExport() {
  try { const text = await hub.pickCsv(); if (!text) return; const days = readExport(text); keepVideos(S); Object.assign(S.history.days, days); save('history'); stK = 'avg'; render(undefined, false); toast(`Cijfers van ${Object.keys(days).length} dagen toegevoegd`); } catch (e) { toast(e.message.replace(/^.*Error: /, '')); }
}
/** Een zelf gemeten stream: klik in de grafiek om één moment te bekijken. */
function measuredStream(s) {
  const m = summary(s), cl = clipsOf(S, s), c = series(s, cl), sum = overview(story(S, s), S.analyses[s.id]?.text, s), side = h('div.card.pop', { style: '--d:2' });
  const show = (min) => {
    stMin = min; const x = moment(S, s, min), r = (ic, a, b) => h('div.row', { style: 'padding:.32rem 0' }, icon(ic), h('span.dim.grow', {}, a), h('b.num', {}, b)), sign = (n) => (n > 0 ? '+' : '') + nf(n);
    side.replaceChildren(h('div.row', { style: 'margin-bottom:.5rem' }, h('h3.grow', {}, `Moment ${clock(s, x.min)}`), h('span.tag', {}, `${span(x.min)} in de stream`)), r('users', 'Kijkers', nf(x.viewers)), x.diff != null && r('caret-right', 'Verschil met 10 minuten eerder', sign(x.diff)), x.after != null && r('caret-right', 'De 5 minuten erna', sign(x.after)), r('chat-circle-dots', 'Chat rond dit moment', `${nf(x.msgs)}${x.busy >= 1.5 ? ', druk' : ''}`), x.game && r('rocket-launch', 'Spel', x.game), x.clips.map((q) => clipRow(q, s)), x.events.map((e) => h('div.dim', { style: 'padding:.25rem 0' }, e.text)));
  };
  const top = m.peakMin; show(stMin ?? top);
  const today = iso(new Date(s.start)) === iso(new Date()), line = (x) => (Array.isArray(x) ? (x[0] == null ? h('div.sel.sumli', {}, x[1]) : h('button.sumli', { onclick: () => { show(x[0]); side.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, x[1])) : h('div.sel.sumli', {}, x));
  return [h('div.card.pop.sumc', {}, h('div.row.sumh', {}, h('h3.grow', {}, today ? 'Je stream van vandaag' : `Je stream van ${dateNL(s.start, { weekday: 'long', day: 'numeric', month: 'long' })}`), sum.claude && h('span.dim.row', { style: 'gap:.35rem;font-size:.76rem' }, icon('sparkle'), 'Met analyse van Claude')),
    h('div.strip', {}, st('Gemiddeld', m.avg, 'kijkers'), st('Piek', m.peak, `om ${clock(s, m.peakMin)}`), st('Chat', m.msgs, `${nf(m.chatters)} verschillende mensen`), st('Nieuwe volgers', m.gained ?? '?', 'tijdens de stream'), st('Duur', span(m.mins), `vanaf ${clock(s, 0)}`), sum.youtube && st('YouTube', sum.youtube.avg, `kijkers, piek ${nf(sum.youtube.peak)}`)),
    h('div.sel.sumt', {}, sum.head), h('div.sumg', {}, sum.parts.map(([ic, title, l]) => h('div', {}, h('div.row', { style: 'font-weight:620;margin-bottom:.3rem' }, icon(ic), title), l.map(line)))), sum.note && h('div.dim.sel', { style: 'margin-top:1rem;font-size:.8rem;line-height:1.5' }, sum.note)),
    h('div.grid', { style: 'grid-template-columns:1.9fr 1fr' }, h('div.card.mag.pop', { style: '--d:1;height:21rem;display:flex;flex-direction:column' }, h('div.row', {}, h('h3.grow.cut', {}, s.title || 'Stream'), h('span.dim', { style: 'font-size:.74rem' }, PHONE ? 'Tik op een moment' : 'Klik op een moment voor de cijfers')), h('div', { style: 'height:.5rem' }), c.items.length > 1 ? lineChart(c.items, { marks: c.marks, onpick: (d) => show(d.min) }) : empty('clock', 'Te kort gemeten')), side),
    h('div.card.pop', { style: '--d:4' }, h('h3', { style: 'margin-bottom:.5rem' }, 'Momenten'), cl.map((x) => clipRow(x, s)), s.events.slice(-12).map((e) => h('button.row', { style: 'padding:.35rem 0;font-size:.82rem;width:100%;text-align:left', onclick: () => show((e.at - s.start) / 6e4) }, h('span.tag.num', {}, new Date(e.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })), h('span.grow', {}, e.text))), !cl.length && !s.events.length && h('div.dim', {}, 'Geen clips, subs, raids of bits gemeten.'))];
}
/** Een stream van vóór de hub: alleen wat Twitch er nog over weet. */
function pastStream(s) {
  const hm = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }), box = [], fol = s.known && S.twitch?.followAt?.filter((t) => t >= s.start && t <= s.end + 6e5);
  if (s.avg != null) box.push(st('Gemiddeld', s.avg, 'kijkers')); if (s.peak != null) box.push(st('Piek', s.peak, 'kijkers tegelijk')); if (s.mins) box.push(st('Duur', span(s.mins), s.known ? `${hm(s.start)} tot ${hm(s.end)}` : 'die dag')); if (s.gained != null) box.push(st('Nieuwe volgers', s.gained, s.known ? 'tijdens de stream' : 'die dag')); if (s.src !== 'export') box.push(st('Clips', s.clips.length, s.clips.length ? `eerste om ${hm(s.clips[0].at)}` : 'niet geclipt')); if (s.msgs != null) box.push(st('Chat', s.msgs, s.chatters != null ? `${nf(s.chatters)} mensen` : 'berichten')); if (s.views != null) box.push(st('Teruggekeken', s.views, 'weergaven'));
  // Per kwartier: wanneer werd er geclipt en gevolgd.
  const q = s.known ? Math.max(2, Math.ceil(s.mins / 15)) : 0, bars = [...Array(q)].map((_, i) => { const a = s.start + i * 9e5, inQ = (t) => +new Date(t) >= a && +new Date(t) < a + 9e5; return { t: a, c: s.clips.filter((x) => inQ(x.at)).length, f: (fol || []).filter(inQ).length }; }), mx = Math.max(1, ...bars.map((b) => b.c + b.f));
  return [h('div.card.pop', {}, h('div.row', { style: 'flex-wrap:wrap' }, h('div.grow', { style: 'min-width:12rem' }, h('div', { style: 'font-weight:620;font-size:1.05rem' }, s.title), h('div.dim', {}, `${dateNL(s.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. ${SRC[s.src]}${s.csv && s.src !== 'export' ? ', kijkers uit je export' : ''}.`)), (s.videos || []).filter((v) => S.twitch?.videos?.some((x) => x.id === v.id)).map((v, i, l) => h('button.pill', { onclick: () => web('https://www.twitch.tv/videos/' + v.id) }, l.length > 1 ? `Deel ${i + 1}` : 'Terugkijken', icon('arrow-up-right'))))),
    h('div.card.strip.pop', { style: `--d:1;grid-template-columns:repeat(${box.length},1fr)` }, box),
    q > 0 && s.clips.length + (fol?.length || 0) > 0 && h('div.card.grn.pop', { style: '--d:2;height:15rem;display:flex;flex-direction:column' }, h('div.row', {}, h('h3.grow', {}, 'Wanneer gebeurde er iets'), h('span.dim.row', { style: 'font-size:.74rem' }, h('span.dot', { style: '--c:#ffb340' }), 'clips', h('span.dot', { style: '--c:#fff' }), 'nieuwe volgers')), h('div.cols', { style: 'gap:.3rem;margin-top:.8rem' }, bars.map((b, i) => h('div', { title: `${hm(b.t)}: ${b.c} clips, ${b.f} volgers` }, h('div.st', { style: `--d:${i / 4};height:${b.c + b.f ? ((b.c + b.f) / mx) * 82 : 1.5}%;background:rgba(255,255,255,.2)` }, b.c > 0 && h('div', { style: `flex:${b.c};background:#ffb340` }), b.f > 0 && h('div', { style: `flex:${b.f};background:#fff` })), h('span.dim', { style: 'height:1rem;white-space:nowrap' }, i % Math.ceil(q / (PHONE ? 4 : 10)) ? '' : hm(b.t)))))),
    s.clips.length > 0 && h('div.card.pop', { style: '--d:3' }, h('h3', { style: 'margin-bottom:.5rem' }, 'Clips'), s.clips.map((c) => clipRow(c))),
    s.avg == null && h('div.dim', { style: 'padding:0 .4rem' }, s.known ? 'Hoeveel mensen er toen keken geeft Twitch niet door aan apps.' : 'Van deze stream kent Twitch alleen de clips nog. De precieze duur en de kijkers zijn niet bekend.')];
}
function streamClips() {
  if (!linked && !S.twitch) return h('div.grid', {}, linkCard('Clips zijn alleen op te halen met een koppeling. Je ziet dan wie wanneer clipte en hoe vaak die clip is bekeken.'));
  const c = (S.twitch?.clips || []).slice().sort((a, b) => b.at.localeCompare(a.at)); if (!c.length) return empty('video-camera', 'Nog geen clips gevonden', 'Zodra iemand je stream clipt, staat het hier.');
  const hours = Array(24).fill(0); c.forEach((x) => hours[new Date(x.at).getHours()]++); const mx = Math.max(...hours), by = {}; c.forEach((x) => (by[x.by] = (by[x.by] || 0) + 1)); const top = Object.entries(by).sort((a, b) => b[1] - a[1]), best = c.slice().sort((a, b) => b.views - a.views)[0];
  const days = {}; c.forEach((x) => (days[iso(new Date(x.at))] ??= []).push(x));
  return h('div.grid', {}, h('div.grid', { style: 'grid-template-columns:1.6fr 1fr 1fr' }, h('div.card.mag.pop', { style: 'min-height:13rem;display:flex;flex-direction:column' }, h('h3', {}, 'Hoe laat er geclipt wordt'), h('div.cols', { style: 'gap:.2rem;margin-top:.8rem' }, hours.map((n, i) => h('div', { title: `${pad(i)}:00, ${n} clips` }, h('div.st', { style: `--d:${i / 4};border-radius:.3rem;height:${n ? (n / mx) * 82 : 1.5}%;background:rgba(255,255,255,${n ? 0.92 : 0.25})` }), h('span.dim', { style: 'height:1rem' }, i % 3 ? '' : pad(i)))))),
    h('div.card.grn.pop', { style: '--d:1' }, h('h3', {}, 'Clips'), big(c.length), h('div.dim', { style: 'margin-bottom:.8rem' }, `${nf(c.reduce((a, x) => a + x.views, 0))} weergaven samen`), top.slice(0, 4).map(([n, k]) => h('div.row', { style: 'padding:.2rem 0' }, h('span.grow.cut', {}, n), h('b.num', {}, k)))), h('div.card.ora.pop', { style: '--d:2' }, h('h3', {}, 'Meest bekeken clip'), big(best.views), h('div', { style: 'font-weight:600;margin:.3rem 0' }, best.title), h('div.dim', {}, `Door ${best.by}, ${ago(best.at)}`))),
    Object.entries(days).map(([d, l], i) => h('div.card.pop', { style: `--d:${Math.min(3 + i, 8)}` }, h('div.row', { style: 'margin-bottom:.4rem' }, h('h3.grow', {}, dateNL(d + 'T00:00', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), h('span.faint', {}, l.length)), l.sort((a, b) => a.at.localeCompare(b.at)).map((x) => clipRow(x)))));
}
function streamNow(t) {
  const nx = nextEvent('stream'), cl = set.checklist || [], re = () => refresh('streams'), g = goalOf(t.followers || 0);
  const row = (e) => h('button.task', { onclick: () => editEvent(e) }, h('span.ic.c-purple', {}, icon('broadcast')), h('div.grow', {}, h('div', { style: 'font-weight:600' }, e.title), h('div.dim', { style: 'font-size:.76rem' }, e.note || '')), h('span.tag', {}, e.date ? dayName(e.date) : rhythm(e), ' ', e.time || ''));
  return [h('div.grid', { style: 'grid-template-columns:1.6fr 1fr 1fr;margin-bottom:.75rem' },
    h('div.card.mag.pop', { style: 'min-height:12rem;display:flex;flex-direction:column' }, h('span.tag', { style: 'align-self:flex-start' }, h('span.dot', { class: t.live ? 'live' : '', style: `--c:${t.live ? '#ff3b5c' : 'rgba(255,255,255,.5)'}` }), t.live ? `Live, ${span(upMs(t) / 6e4)} uur` : 'Offline'), h('div', { style: 'font-size:1.2rem;font-weight:620;margin:.8rem 0 .2rem;letter-spacing:-.01em' }, t.title || 'Geen titel'), h('div.dim', {}, t.game || ''), h('div.row', { style: 'margin-top:auto;flex-wrap:wrap' }, h('button.pill.w', { onclick: () => web(`https://dashboard.twitch.tv/u/${set.twitch}/stream-manager`) }, 'Streambeheer', icon('arrow-up-right')), h('button.pill', { onclick: () => web('https://streamelements.com/dashboard') }, 'StreamElements'), h('button.pill', { onclick: () => go('documenten', { rel: 'Twitch Alerts' }) }, 'Alerts en schermen'))),
    h('div.card.grn.pop', { style: '--d:1' }, h('h3', {}, 'Volgers'), t.followers != null ? big(t.followers) : h('div.big', {}, '?'), h('div.dim', {}, t.followers != null ? `Nog ${nf(g - t.followers)} tot ${nf(g)}` : ''), h('div.faint', { style: 'font-size:.72rem;margin-top:.8rem' }, t.at ? 'Bijgewerkt ' + ago(t.at) : '')),
    h('div.card.blu.pop', { style: '--d:2' }, h('h3', {}, 'Volgende stream'), h('div.big', { style: 'font-size:1.45rem;margin:.2rem 0' }, nx ? `${dayName(nx.date)[0].toUpperCase() + dayName(nx.date).slice(1)} ${nx.time || ''}` : 'Niet gepland'), h('div.dim', {}, nx ? nx.title : 'Zet je volgende stream in de planning.'))),
    h('div.grid.g2', { style: 'align-items:start' }, h('div.card.pop', { style: '--d:3' }, h('h3', { style: 'margin-bottom:.8rem' }, 'Planning'), S.events.filter((e) => e.type === 'stream' && (!e.date || e.date >= TODAY())).sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(row), h('button.add', { style: 'width:100%;margin-top:.5rem', onclick: () => editEvent() }, icon('plus'), 'Stream')),
      h('div.card.pop', { style: '--d:4' }, h('div.row', { style: 'margin-bottom:.8rem' }, h('h3.grow', {}, 'Voordat je live gaat'), h('button.pill.sm', { onclick: () => { cl.forEach((c) => (c.done = false)); save('settings'); re(); } }, 'Opnieuw')), cl.map((c) => h('div.task', { class: c.done ? 'done' : '' }, tick(c, 'settings', re), h('span.t.grow', { style: 'font-weight:570' }, c.title), h('button.faint', { 'aria-label': 'Verwijderen', onclick: () => { set.checklist = cl.filter((x) => x !== c); save('settings'); re(); } }, icon('x')))), h('div', { style: 'height:.6rem' }), quick('Punt toevoegen', (v) => { cl.push({ id: uid(), title: v, done: false }); set.checklist = cl; save('settings'); re(); })))];
}

/* ---------- YouTube ---------- */
let ytSort = 'nieuw';
function youtubePage() {
  const Y = yt(), v = Y.videos, tot = v.reduce((a, x) => a + x.views, 0), best = v.slice().sort((a, b) => b.views - a.views)[0], likes = v.reduce((a, x) => a + x.likes, 0);
  const st = (l, n, s, f) => h('div', {}, h('div.dim', { style: 'font-size:.76rem;font-weight:560' }, l), big(n, f), h('div.dim.cut', { style: 'font-size:.74rem', title: s }, s));
  const list = ytSort === 'nieuw' ? v : v.slice().sort((a, b) => b.views - a.views);
  if (!v.length) return { body: empty('youtube-logo', 'Nog geen gegevens', 'Controleer je internetverbinding of het kanaal in Instellingen.') };
  return { tools: [h('button.pill', { onclick: () => web('https://studio.youtube.com') }, 'YouTube Studio', icon('arrow-up-right')), h('button.rb', { 'aria-label': 'Vernieuwen', title: 'Vernieuwen', onclick: async () => { await pull(true); toast('Bijgewerkt'); } }, icon('arrow-clockwise'))], body: [videoKaart({ S, hub, PHONE, plain, rerender: () => refresh('youtube') }),
    h('div.card.strip.pop', {}, st('Abonnees', Y.subs || 0, set.youtubeName), st('Weergaven', tot, `laatste ${v.length} video's`), st('Gemiddeld', tot / v.length, 'per video'), st('Beste video', best.views, best.title), st('Likes', likes, `${((likes / tot) * 100).toLocaleString('nl-NL', { maximumFractionDigits: 1 })}% van de weergaven`)),
    h('div.card.pop', { style: '--d:1;margin-top:.75rem;height:21rem;display:flex;flex-direction:column' }, h('div.row', {}, h('h3.grow', {}, 'Weergaven per video'), h('span.faint', { style: 'font-size:.74rem' }, `Totaal per video, bijgewerkt ${ago(Y.at)}`)), h('div', { style: 'height:.6rem' }), lineChart(v.slice().reverse().map((x) => ({ label: dateNL(x.published), value: x.views, title: x.title, sub: `${nf(x.views)} weergaven, ${nf(x.likes)} likes`, id: x.id })), { color: '#ff5f9e', onpick: (x) => web('https://www.youtube.com/watch?v=' + x.id) })),
    h('div.card.pop', { style: '--d:2;margin-top:.75rem' }, h('div.row', { style: 'margin-bottom:.6rem' }, h('h3.grow', {}, "Video's"), segment([['nieuw', 'Nieuwste'], ['best', 'Meest bekeken']], ytSort, (s) => { ytSort = s; render(undefined, false); })), list.map((x) => h('button.vid', { onclick: () => web('https://www.youtube.com/watch?v=' + x.id) }, h('img', { src: `https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`, alt: '', loading: 'lazy', onerror: (e) => (e.target.style.opacity = 0) }), h('div.grow', {}, h('div', { style: 'font-weight:600' }, x.title), h('div.dim', { style: 'font-size:.77rem' }, ago(x.published))), h('div', { style: 'text-align:right;padding-right:.6rem' }, h('div.num', { style: 'font-weight:650;font-size:1.05rem' }, nf(x.views)), h('div.dim', { style: 'font-size:.74rem' }, `${nf(x.likes)} likes`)))))] };
}

/* ---------- TikTok ---------- */
let tt = { on: false };
const share = (o) => shareSheet({ S, set, PHONE, ...o });
const ttOpts = { share, hub, PHONE, S, web, state: () => tt, rerender: () => page === 'tiktok' && render(undefined, false) };
function rapport(arg) { return rapportPage({ share, S, go, web, open: arg, rerender: () => page === 'rapport' && render(undefined, false) }); }
/** Eén melding per week, zodra de vorige week af is. De pc stuurt hem, de eerste keer dat de hub die week open is. */
function weekReady() {
  if (PHONE || tw().live) return; const now = weekStart(), last = set.weekTold; if (last === now) return; set.weekTold = now; save('settings'); if (!last) return;
  const W = week(S, weekStart(now, -1)); hub.notify(`Je weekrapport van week ${weekNr(W.from)} staat klaar`, `Twitch ${nf(W.twitch.fol?.n || 0)} nieuwe volgers, YouTube ${nf(W.youtube.views)} en TikTok ${nf(W.tiktok.views)} weergaven op nieuwe video's`, 'rapport/week'); toast('Je weekrapport staat klaar', { label: 'Bekijken', run: () => go('rapport', { tab: 'week' }) });
}
function tiktoks(arg) { return tiktokPage({ ...ttOpts, open: arg?.video }); }

/* ---------- agenda ---------- */
const VIEWS = [['maand', 'Maand'], ['week', 'Week'], ['3', '3 dagen'], ['dag', 'Dag']];
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), midnight = () => addDays(new Date(), 0), monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
let calDay = null, gridTop = null;
const calView = () => (VIEWS.some((v) => v[0] === set.calView) ? set.calView : 'maand');
function showDay(d, view = 'dag') { calDay = d; set.calView = view; save('settings'); gridTop = null; if (page === 'agenda') render(undefined, false); else go('agenda'); }
/** Taken met deze datum. Vandaag hoort daar ook bij wat nog open staat van eerder. */
const tasksOn = (day) => S.tasks.filter((t) => !hid(t) && t.due && (t.due === day || (day === TODAY() && !t.done && t.due < day))).sort((a, b) => !!a.done - !!b.done);
const openEvent = (e, d) => { if (e.video) web('https://www.youtube.com/watch?v=' + e.video); else if (e.lead) editLead(S.nexkern.leads.find((l) => l.id === e.lead)); else if (e.werk) werkEvent(e, { web, S, until: plusMin }); else editEvent(S.events.find((q) => q.id === e.id), iso(d)); };
const taskOf = (e) => e.task && S.tasks.find((t) => t.id === e.task);
const evName = (e) => (set.streamMode && (e.type === 'nexkern' || hid(taskOf(e))) ? 'Afspraak' : taskOf(e)?.title || e.title), evColor = (e) => (e.werk ? WERK : EVT[e.type]?.[1]) || EVT.anders[1];
const evChip = (e, d) => h('button.ev', { class: taskOf(e)?.done ? 'done' : '', onpointerdown: (x) => { if (e.id && !(PHONE && calView() === 'maand')) { x.stopPropagation(); carry(x, { text: evName(e), mins: e.mins || 60, drop: (to) => moveEvent(e, iso(d), to) }); } }, style: `background:${evColor(e)};text-align:left`, title: [e.time, e.title, e.place, e.note].filter(Boolean).join('\n'), onclick: (x) => { x.stopPropagation(); if (!held) openEvent(e, d); } }, `${e.time ? e.time + ' ' : ''}${evName(e)}`);

/** Even vasthouden. Kort tikken en scrollen blijven gewoon werken. */
let held = false;
function press(e, ms, run) {
  held = false; const x = e.clientX, y = e.clientY, ev = ['pointermove', 'pointerup', 'pointercancel'];
  const stop = () => { clearTimeout(t); ev.forEach((n) => removeEventListener(n, n === 'pointermove' ? far : stop)); }, far = (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 8) stop(); };
  const t = setTimeout(() => {
    stop(); held = true; const block = (q) => q.preventDefault(), free = () => { document.removeEventListener('touchmove', block); removeEventListener('pointerup', free); removeEventListener('pointercancel', free); setTimeout(() => (held = false), 80); };
    document.addEventListener('touchmove', block, { passive: false }); addEventListener('pointerup', free); addEventListener('pointercancel', free); navigator.vibrate?.(12); run();
  }, ms);
  addEventListener('pointermove', far); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
}
/** Iets oppakken en op een dag of tijdstip neerleggen. Met de muis meteen, op de telefoon na even vasthouden. */
function carry(e, { text, mins = 60, off = 0, drop: put_ }) {
  if (e.button) return; const touch = e.pointerType === 'touch', x0 = e.clientX, y0 = e.clientY; let x = x0, y = y0, live = false, spot = null, timer;
  const fly = h('div.fly.carry', {}, text), box = h('div.draft'), clear = () => document.querySelectorAll('.over').forEach((n) => n.classList.remove('over'));
  const paint = () => {
    fly.style.left = x + 12 + 'px'; fly.style.top = y - 18 + 'px'; clear(); spot = null; const el = document.elementFromPoint(x, y), col = el?.closest('.tc'), day = el?.closest('.th,.day');
    if (col) { const r = col.getBoundingClientRect(), s = Math.max(0, Math.min(1425, Math.round((((y - r.top) / r.height) * 1440 - off) / 15) * 15)); spot = { day: col.dataset.day, time: hm(s) }; box.style.top = (s / 1440) * 100 + '%'; box.style.height = (Math.min(mins, 1440 - s) / 1440) * 100 + '%'; box.textContent = `${hm(s)} ${text}`; if (box.parentNode !== col) col.append(box); } else { box.remove(); if (day) { day.classList.add('over'); spot = { day: day.dataset.day }; } }
    fly.style.opacity = col ? 0 : 1;
  };
  const begin = () => { if (live) return; live = held = true; document.body.append(fly); document.body.classList.add('carrying'); paint(); timer = setInterval(() => { const g = $('.tg'); if (!g) return; const r = g.getBoundingClientRect(), top = r.top + ($('.thead', g)?.offsetHeight || 0), k = y > r.bottom - 40 ? 7 : y > top && y < top + 30 ? -7 : 0; if (k && x > r.left && x < r.right) { g.scrollTop += k; paint(); } }, 16); };
  const move = (m) => { x = m.clientX; y = m.clientY; if (!live && !touch && Math.hypot(x - x0, y - y0) > 5) begin(); if (live) paint(); };
  const up = (q) => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', esc); clearInterval(timer); if (!live) return; live = false; clear(); fly.remove(); box.remove(); document.body.classList.remove('carrying'); setTimeout(() => (held = false), 80); if (q.type === 'pointerup' && spot) put_(spot); };
  const esc = (k) => k.key === 'Escape' && up({ type: 'stop' });
  if (touch) press(e, 330, begin); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', esc);
}
const undoable = (text, undo) => { const re = () => { save('events'); save('tasks'); refresh(...PAGES_EV); }; re(); toast(text, { label: 'Ongedaan maken', run: () => { undo(); re(); } }); };
/** Zet alleen deze afspraken terug zoals ze waren. Wat intussen elders veranderde blijft staan. */
const putBack = (was, ...ids) => { S.events = S.events.filter((e) => !ids.includes(e.id)); for (const e of was) if (ids.includes(e.id)) S.events.push(e); };
const whenText = (to) => dayName(to.day) + (to.time ? ` om ${to.time}` : '');
/** Taak op een tijdstip zet er tijd voor vast. Taak op een dag verandert alleen de datum. */
function placeTask(t, to) {
  t = S.tasks.find((x) => x.id === t.id); if (!t) return; const was = structuredClone(S.events), due = t.due; let b = S.events.find((e) => e.task === t.id && e.date);
  if (to.time) { if (!b) S.events.push((b = { id: uid(), title: t.title, type: t.area === 'nexkern' ? 'nexkern' : 'anders', mins: 60, note: '', task: t.id })); b.time = to.time; } if (b) b.date = to.day; t.due = to.day;
  undoable(`${hid(t) ? 'Taak' : t.title}: ${whenText(to)}`, () => { putBack(was, b?.id); const x = S.tasks.find((q) => q.id === t.id); if (x) x.due = due; });
}
/** Verplaatst een afspraak. Bij een herhaling verschuift alleen deze ene keer. */
function moveEvent(e, day, to) {
  const it = S.events.find((x) => x.id === e.id); if (!it || (to.day === day && (!to.time || to.time === it.time))) return; const was = structuredClone(S.events), dues = new Map(S.tasks.filter((t) => t.ev === it.id || t.id === it.task).map((t) => [t.id, t.due])); let extra;
  if (it.date) { moveAlong(it, to.day); it.date = to.day; if (to.time) it.time = to.time; if (it.prepped) it.prepped = [to.day]; }
  else { const { days, weekday, from, until, every, skip, prep, prepped, ...one } = it; it.skip = [...(skip || []), day]; S.events.push({ ...one, id: (extra = uid()), date: to.day, time: to.time || it.time }); }
  undoable(`${evName(it)}: ${whenText(to)}`, () => { putBack(was, it.id, extra); for (const t of S.tasks) if (dues.has(t.id)) t.due = dues.get(t.id); });
}
function stretchEvent(e, col, block, x) {
  x.stopPropagation(); x.preventDefault(); const it = S.events.find((q) => q.id === e.id), r = col.getBoundingClientRect(), [a, b] = it.time.split(':').map(Number), from = a * 60 + b, was = it.mins; let mins = it.mins || 60; block.classList.add('draftish'); held = true;
  const move = (m) => { mins = Math.max(15, Math.min(1440, Math.round((((m.clientY - r.top) / r.height) * 1440) / 15) * 15 - from)); block.style.height = (mins / 1440) * 100 + '%'; const s = $('span', block); if (s) s.textContent = `${it.time} tot ${plusMin(it.time, mins)}`; };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); setTimeout(() => (held = false), 80); if (mins !== (was || 60)) { it.mins = mins; undoable(`${evName(it)}: ${dur(mins)}`, () => { const q = S.events.find((y) => y.id === it.id); if (q) q.mins = was; }); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function dayCell(d, off) {
  const day = iso(d), tasks = tasksOn(day), left = tasks.filter((t) => !t.done).length, plan = () => editEvent(null, day);
  return h('div.day', { 'data-day': day, class: (off ? 'off ' : '') + (day === TODAY() ? 'now' : ''), role: 'button', tabindex: 0, 'aria-label': `${dateNL(d, { weekday: 'long', day: 'numeric', month: 'long' })}${left ? `, ${left} taken` : ''}`, onclick: () => { if (!held) showDay(d); }, onkeydown: (e) => e.key === 'Enter' && e.target === e.currentTarget && showDay(d), oncontextmenu: (e) => e.preventDefault(),
    onpointerdown: (e) => { if (!e.button && !e.target.closest('.ev')) press(e, 420, () => addEventListener('pointerup', () => setTimeout(plan, 30), { once: true })); } },
    h('div.row', { style: 'gap:.3rem' }, h('span.d', {}, d.getDate()), off === undefined && h('span.faint', { style: 'font-size:.7rem' }, d.toLocaleDateString('nl-NL', { weekday: 'short' })), tasks.length > 0 && h('span.todo', { class: left ? '' : 'all' }, icon('check'), left || '')), eventsOn(d).map((e) => evChip(e, d)));
}
function comingUp() {
  const now = new Date(), days = [...Array(45)].map((_, i) => addDays(now, i)).map((d) => [d, eventsOn(d)]).filter((x) => x[1].length).slice(0, 8);
  return h('div.card.pop', { style: '--d:1;margin-top:.75rem' }, h('h3', { style: 'margin-bottom:.4rem' }, 'Komende afspraken'), days.length ? days.map(([d, l]) => h('div.soon', {}, h('div.dim', { style: 'font-weight:600' }, d - now < 6 * 864e5 ? `${dayName(iso(d))}, ${dateNL(d)}` : dateNL(d, { weekday: 'long', day: 'numeric', month: 'short' })), l.map((e) => evChip(e, d)))) : h('div.dim', {}, 'Nog niets gepland. Houd een dag ingedrukt om iets in te plannen.'));
}
const taskLine = (t, re, day) => h('div.line.td', { class: t.done ? 'done' : '', onpointerdown: (e) => { if (!e.target.closest('.ck')) carry(e, { text: t.title, mins: S.events.find((x) => x.task === t.id)?.mins, drop: (to) => placeTask(t, to) }); } }, tick(t, 'tasks', re), h('button.grow.cut', { title: t.title, onclick: () => { if (!held) editTask(t); } }, t.title), day && t.due < day && h('span.late', {}, 'te laat'));
/** To-dolijst van één dag. Nieuwe taken krijgen meteen die datum. */
function dayTodo(d, roomy) {
  const day = iso(d), re = () => refresh('agenda', 'vandaag');
  return h('div.todos', { class: roomy ? 'roomy' : '' }, tasksOn(day).map((t) => taskLine(t, re, day)), h('input.tadd', { 'data-day': day, placeholder: '+ Taak', 'aria-label': 'Taak toevoegen op ' + dateNL(d), onkeydown: (e) => { const v = e.target.value.trim(); if (e.key !== 'Enter' || !v) return; S.tasks.unshift({ id: uid(), title: v, area: 'content', done: false, due: day }); save('tasks'); re(); setTimeout(() => $(`.tadd[data-day="${day}"]`)?.focus(), 30); } }));
}
let loose = !PHONE;
/** Open taken zonder datum, om in de agenda te slepen. */
function looseTasks() {
  const l = openTasks().filter((t) => !t.due), re = () => refresh('agenda'); if (!l.length) return null;
  return h('div.loose', {}, h('button.row.lt', { 'aria-expanded': String(loose), onclick: () => { loose = !loose; re(); } }, h('span.grow', {}, `Zonder datum (${l.length})`), icon(loose ? 'caret-down' : 'caret-right')), loose && [h('div.faint', { style: 'font-size:.74rem;margin-bottom:.3rem' }, PHONE ? 'Houd vast en sleep naar een tijd' : 'Sleep een taak naar een tijd'), l.map((t) => taskLine(t, re))]);
}
/** Blokken van een dag met begin en eind in minuten. Wat na middernacht doorloopt staat ook op de volgende dag. */
function blocks(d) {
  const cut = (day, from) => eventsOn(day).filter((e) => e.time).map((e) => { const [a, b] = e.time.split(':').map(Number), s = a * 60 + b - from; return { e, day, s: Math.max(0, s), t: Math.min(1440, s + (e.mins || 60)) }; });
  const l = [...cut(addDays(d, -1), 1440), ...cut(d, 0)].filter((x) => x.t > 0 && x.s < 1440).sort((a, b) => a.s - b.s || b.t - a.t); let group = [], end = -1;
  const close = () => { const n = Math.max(0, ...group.map((x) => x.lane + 1)); group.forEach((x) => (x.lanes = n)); group = []; };
  for (const x of l) { const t = Math.max(x.t, x.s + 25); if (x.s >= end) close(), (end = -1); const used = group.filter((q) => Math.max(q.t, q.s + 25) > x.s).map((q) => q.lane); x.lane = 0; while (used.includes(x.lane)) x.lane++; group.push(x); end = Math.max(end, t); }
  close(); return l;
}
const hm = (m) => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
/** Uren onder elkaar. Slepen of ingedrukt houden maakt een agendapunt met de lengte die je aangeeft. */
function timeGrid(days) {
  const now = new Date(), solo = days.length === 1, small = PHONE && days.length > 3, pct = (m) => (m / 1440) * 100 + '%';
  const make = (col, d) => (e) => {
    if (e.button || e.target.closest('.blk')) return; const touch = e.pointerType === 'touch', at = (y, f) => { const r = col.getBoundingClientRect(); return Math.max(0, Math.min(1440, f(((y - r.top) / r.height) * 96) * 15)); };
    const from = at(e.clientY, Math.floor), box = h('div.draft'); let end = Math.min(1440, from + 60), live = false, y = e.clientY, timer;
    const paint = () => { box.style.top = pct(from); box.style.height = pct(end - from); box.textContent = `${hm(from)} tot ${hm(end)}, ${dur(end - from)}`; };
    const go_ = () => { if (live) return; live = true; col.append(box); paint(); const g = col.closest('.tg'); timer = setInterval(() => { const r = g.getBoundingClientRect(), k = y > r.bottom - 40 ? 7 : y < r.top + 40 ? -7 : 0; if (k) { g.scrollTop += k; stretch(); } }, 16); };
    const stretch = () => { if (Math.abs(y - e.clientY) > 6 || end !== from + 60) end = Math.max(from + 15, at(y, Math.ceil)); paint(); };
    const move = (m) => { y = m.clientY; if (!live && !touch && Math.abs(y - e.clientY) > 5) go_(); if (live) stretch(); };
    const up = (q) => { ['pointermove', 'pointerup', 'pointercancel'].forEach((n) => removeEventListener(n, n === 'pointermove' ? move : up)); clearInterval(timer); if (!live) return; box.remove(); if (q.type === 'pointerup') setTimeout(() => editEvent(null, iso(d), { time: hm(Math.min(from, 1425)), mins: end - from }), 30); };
    press(e, touch ? 360 : 260, go_); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const head = days.map((d) => { const all = eventsOn(d).filter((e) => !e.time), n = tasksOn(iso(d)).filter((t) => !t.done).length;
    return h('div.th', { 'data-day': iso(d), class: iso(d) === TODAY() ? 'now' : '' }, !solo && h('button.dh', { 'aria-label': 'Open ' + dateNL(d, { weekday: 'long', day: 'numeric', month: 'long' }), onclick: () => showDay(d) }, h('span.dim', {}, d.toLocaleDateString('nl-NL', { weekday: 'short' })), h('span.d', {}, d.getDate())), all.map((e) => evChip(e, d)), small ? n > 0 && h('span.todo', {}, icon('check'), n) : !(solo && !PHONE) && dayTodo(d), solo && PHONE && looseTasks()); });
  const cols = days.map((d) => { const today = iso(d) === TODAY(), c = h('div.tc', { 'data-day': iso(d), class: today ? 'now' : '', oncontextmenu: (e) => e.preventDefault() }, blocks(d).map((x) => h('button.blk', { class: taskOf(x.e)?.done ? 'done' : '', onpointerdown: (q) => { const own = iso(x.day) === iso(d); if (!x.e.id || !own) return; if (q.target.matches('.rsz')) return stretchEvent(x.e, c, q.currentTarget, q); const r = q.currentTarget.getBoundingClientRect(); carry(q, { text: evName(x.e), mins: x.e.mins || 60, off: ((q.clientY - r.top) / c.offsetHeight) * 1440, drop: (to) => moveEvent(x.e, iso(d), to) }); }, style: `top:${pct(x.s)};height:${pct(Math.max(x.t - x.s, 25))};left:${(x.lane / x.lanes) * 100}%;width:${100 / x.lanes}%;--c:${evColor(x.e)}`, title: [evName(x.e), x.e.place, x.e.note].filter(Boolean).join('\n'), onclick: () => { if (!held) openEvent(x.e, x.day); } }, h('b', {}, evName(x.e)), !small && h('span', {}, `${x.e.time} tot ${plusMin(x.e.time, x.e.mins || 60)}`), !small && x.e.place && h('span', {}, x.e.place), !PHONE && x.e.id && x.t < 1440 && iso(x.day) === iso(d) && h('i.rsz'))), today && h('i.nowl', { style: `top:${pct(now.getHours() * 60 + now.getMinutes())}` })); c.addEventListener('pointerdown', make(c, d)); return c; });
  const tpl = `grid-template-columns:${PHONE ? 2.6 : 3.2}rem repeat(${days.length},minmax(0,1fr))`;
  const g = h('div.tg.card.pop', { onscroll: () => (gridTop = g.scrollTop) }, h('div.thead', { style: tpl }, h('span'), head), h('div.tbody', { style: tpl }, h('div.hrs', {}, [...Array(23)].map((_, i) => h('span', { style: `top:${pct((i + 1) * 60)}` }, pad(i + 1) + ':00'))), cols));
  requestAnimationFrame(() => { const first = Math.min(...days.flatMap((d) => blocks(d).filter((x) => x.s).map((x) => x.s)), days.some((d) => iso(d) === TODAY()) ? now.getHours() * 60 : 1440, 1080), H = $('.tbody', g)?.offsetHeight || 0; g.scrollTop = gridTop ?? Math.max(0, (Math.max(0, first - 60) / 1440) * H); });
  return g;
}
function agenda() {
  const view = calView(); calDay ??= midnight(); const count = { week: 7, 3: 3, dag: 1 }[view], start = view === 'week' ? monday(calDay) : calDay;
  const slide = (k) => { const g = $('.cal,.tg'); if (k && !reduced.matches) g?.animate([{ opacity: 0, transform: `translateX(${k * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
  const step = (k) => { calDay = !k ? midnight() : view === 'maand' ? new Date(calDay.getFullYear(), calDay.getMonth() + k, 1) : addDays(calDay, k * count); if (!k) gridTop = null; render(undefined, false); slide(k); };
  const last = addDays(start, (count || 1) - 1), mon = (d, o) => d.toLocaleDateString('nl-NL', o), cap = (x) => x[0].toUpperCase() + x.slice(1);
  const title = view === 'maand' ? cap(mon(calDay, { month: 'long', year: 'numeric' })) : view === 'dag' ? cap(mon(calDay, { weekday: PHONE ? 'short' : 'long', day: 'numeric', month: 'long' })) : `${start.getMonth() === last.getMonth() ? start.getDate() : mon(start, { day: 'numeric', month: 'short' })} tot ${mon(last, { day: 'numeric', month: PHONE ? 'short' : 'long' })}`;
  const word = { maand: 'maand', week: 'week', 3: '3 dagen', dag: 'dag' }[view];
  const tools = [segment(VIEWS, view, (v) => { set.calView = v; save('settings'); gridTop = null; render(undefined, false); }), h('button.rb.nav', { 'aria-label': `Vorige ${word}`, onclick: () => step(-1) }, icon('caret-left')), h('button.pill.tod', { 'aria-label': 'Naar vandaag', onclick: () => step(0) }, PHONE ? new Date().getDate() : 'Vandaag'), h('button.rb.nav', { 'aria-label': `Volgende ${word}`, onclick: () => step(1) }, icon('caret-right')), h('button.pill.w', { onclick: () => editEvent(null, view === 'maand' ? TODAY() : iso(calDay)) }, icon('plus'), 'Inplannen')];
  if (view !== 'maand') {
    const grid = timeGrid([...Array(count)].map((_, i) => addDays(start, i)));
    if (view !== 'dag' || PHONE) return { title, tools, body: grid };
    const l = tasksOn(iso(calDay)); return { title, tools, body: h('div.daysplit', {}, grid, h('div.card.pop', { style: '--d:1;overflow:auto' }, h('div.row', { style: 'margin-bottom:.6rem' }, h('h3.grow', { style: 'font-size:1rem' }, 'To-do'), l.length > 0 && h('span.dim.num', {}, `${l.filter((t) => t.done).length} van ${l.length} klaar`)), dayTodo(calDay, true), looseTasks())) };
  }
  const first = new Date(calDay.getFullYear(), calDay.getMonth(), 1), s = monday(first), n = Math.ceil((new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() + ((first.getDay() + 6) % 7)) / 7) * 7;
  return { title, tools, body: [h('div.calh', {}, ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((x) => h('span', {}, x))), h('div.cal.pop', {}, [...Array(n)].map((_, i) => { const d = addDays(s, i); return dayCell(d, d.getMonth() !== first.getMonth()); })), PHONE && comingUp()] };
}

/* ---------- vandaag ---------- */
function vandaag() {
  const d = midnight(), day = TODAY(), now = new Date(), at = now.getHours() * 60 + now.getMinutes(), l = tasksOn(day), done = l.filter((t) => t.done).length, evs = blocks(d).map((x) => x), whole = eventsOn(d).filter((e) => !e.time);
  const leads = set.streamMode ? [] : S.nexkern.leads.filter((x) => isOpen(x) && x.nextDate && x.nextDate <= day), cap = (x) => x[0].toUpperCase() + x.slice(1);
  const line = (e, from, sub, state, run) => h('button.task.slot', { class: state, onclick: run }, h('span.tm.num', {}, from), h('i.bar', { style: `background:${evColor(e)}` }), h('div.grow', {}, h('div', { style: 'font-weight:600' }, evName(e)), sub && h('div.dim', { style: 'font-size:.78rem' }, sub)), state === 'nu' && h('span.tag', {}, 'Nu bezig'));
  const rows = [...whole.filter((e) => !e.lead).map((e) => line(e, 'dag', '', '', () => openEvent(e, d))), ...evs.map((x) => { const st = at >= x.t ? 'geweest' : at >= x.s ? 'nu' : ''; return line(x.e, x.e.time, `${dur(x.e.mins || 60)}, tot ${plusMin(x.e.time, x.e.mins || 60)}${x.e.place ? `, ${x.e.place}` : ''}`, st, () => openEvent(x.e, x.day)); })];
  const re = () => refresh('vandaag'), pick = firstUp(4, (t) => t.due && t.due <= day), judge = toJudge(), nx = nextEvent();
  const plan = (t) => h('button.pill.sm', { 'aria-label': `${t.title} vandaag doen`, onclick: (e) => { e.stopPropagation(); const was = t.due; put('tasks', t.id, { due: day }); save('tasks'); re(); toast('Staat op je lijst van vandaag', { label: 'Ongedaan maken', run: () => { put('tasks', t.id, { due: was || '' }); save('tasks'); re(); } }); } }, 'Vandaag');
  const soon = [...Array(6)].map((_, i) => addDays(d, i + 1)).map((x) => [x, eventsOn(x).filter((e) => !e.video), tasksOn(iso(x)).filter((t) => !t.done)]).filter((x) => x[1].length || x[2].length).slice(0, 4);
  const mails = mail.on && !set.streamMode ? (mail.items || []).slice(0, 4) : [];
  const left = [h('div.card.mag.pop', {}, h('h3', { style: 'margin-bottom:.5rem' }, 'Je dag'), rows.length ? rows : h('div.row', {}, h('div.grow', {}, h('div', { style: 'font-weight:600;font-size:1.05rem' }, 'Vandaag staat er niets vast'), nx && h('div.dim', { style: 'margin-top:.2rem' }, `Hierna: ${evName(nx)}, ${dayName(nx.date)}${nx.time ? ' om ' + nx.time : ''}`)), h('button.pill.sm', { onclick: () => editEvent(null, day) }, 'Inplannen'))),
    h('div.card.pop', { style: '--d:1' }, h('div.row', {}, h('h3.grow', {}, 'Vandaag doen'), l.length > 0 && h('span.dim.num', {}, `${done} van ${l.length} klaar`)), l.length > 0 && h('div.prog', {}, h('i', { style: `width:${(done / l.length) * 100}%` })), dayTodo(d, true),
      pick.length > 0 && [h('div.dim', { style: 'font-size:.8rem;font-weight:600;margin:1rem 0 .5rem' }, l.length ? 'Kan er nog bij' : 'Kies wat je vandaag wilt doen'), pick.map((x, i) => todoRow(x, i, re, true, x.t && plan(x.t)))])];
  const right = [judge.length > 0 && h('div.card.pop', { style: '--d:2' }, h('div.row', { style: 'margin-bottom:.4rem' }, h('h3.grow', {}, 'Wacht op je oordeel'), h('span.dim.num', {}, judge.length)), judge.slice(0, 4).map((p) => previewLine(p))),
    leads.length > 0 && h('div.card.ora.pop', { style: '--d:3' }, h('h3', { style: 'margin-bottom:.5rem' }, 'Leads opvolgen'), leads.map((x) => h('button.task', { onclick: () => editLead(x) }, h('div.grow', {}, h('div', { style: 'font-weight:600' }, x.name), h('div', { style: 'font-size:.78rem;opacity:.8' }, x.next || 'Opvolgen')), x.nextDate < day && h('span.tag', {}, 'te laat')))),
    mails.length > 0 && h('div.card.pop', { style: '--d:4' }, h('div.row', { style: 'margin-bottom:.4rem' }, h('h3.grow', {}, 'Belangrijke mail'), h('button.pill.sm', { onclick: () => go('mail') }, 'Alles')), mails.map((m) => mailRow({ ...m, snippet: '' }, () => { if (PHONE) return gmail(m.id); mailKind = 'belangrijk'; mailOpen = m.id; go('mail'); }))),
    h('div.card.pop', { style: '--d:5' }, h('div.row', { style: 'margin-bottom:.5rem' }, h('h3.grow', {}, 'Komende dagen'), h('button.pill.sm', { onclick: () => go('agenda') }, 'Agenda')), soon.length ? soon.map(([x, ev, t]) => h('div.soon2', {}, h('button.dim', { onclick: () => showDay(x) }, cap(dayName(iso(x)))), ev.map((e) => line(e, e.time || 'dag', '', '', () => openEvent(e, x))), t.length > 0 && h('div.dim', { style: 'font-size:.8rem' }, `${t.length} ${t.length === 1 ? 'taak' : 'taken'} op je lijst`))) : h('div.dim', {}, 'De komende week is nog leeg.'))].filter(Boolean);
  return { title: cap(dateNL(d, { weekday: PHONE ? 'short' : 'long', day: 'numeric', month: 'long' })), tools: [!PHONE && h('button.pill', { onclick: () => showDay(midnight()) }, 'In agenda'), h('button.pill.w', { onclick: () => editEvent(null, day) }, icon('plus'), 'Inplannen')],
    body: h('div.tkc', {}, h('div', {}, left), h('div', {}, right)) };
}

/* ---------- werkagenda ---------- */
let werk = PHONE ? {} : await hub.werk.state().catch(() => ({}));

/* ---------- mail ---------- */
let mail = await hub.mail.state(), mailKind = 'belangrijk', mailAll = null, mailOpen = null;
const when = (t) => (iso(new Date(t)) === TODAY() ? `${pad(new Date(t).getHours())}:${pad(new Date(t).getMinutes())}` : dateNL(t));
const mailItems = () => (mailKind === 'alles' ? mailAll : mail.items) || [];
const gmail = (id) => web(`https://mail.google.com/mail/u/${mail.email ? '?authuser=' + encodeURIComponent(mail.email) : '0/'}${id ? '#all/' + id : ''}`);
const mailRow = (m, run) => h('button.task.mail', { class: (m.unread ? 'new ' : '') + (mailOpen === m.id ? 'cur' : ''), onclick: run }, h('span.ava2', { style: `--h:${[...m.from].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)}` }, (m.from.match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase()), h('div.grow', { style: 'min-width:0' }, h('div.row', { style: 'gap:.5rem' }, h('span.grow.cut.who', {}, m.from), h('span.faint.num', { style: 'font-size:.74rem' }, when(m.at))), h('div.cut.sub', {}, m.subject), m.snippet && h('div.cut.dim', { style: 'font-size:.78rem' }, m.snippet)));
/** Mail in een afgesloten vak: geen scripts en geen plaatjes van internet, dus afzenders zien niet dat je hem leest. */
function mailBody(d) {
  if (!d.html) return h('pre.sel.mtext', {}, d.text || 'Deze mail heeft geen tekst.');
  const f = h('iframe.mframe', { sandbox: 'allow-popups allow-popups-to-escape-sandbox', referrerpolicy: 'no-referrer', title: 'Inhoud van de mail' });
  f.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><base target="_blank"><style>body{font:15px/1.55 system-ui;margin:18px;color:#1c1a1f;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}img:not([src^="data:"]){display:none}table{max-width:100%}</style></head><body>${d.html}</body></html>`; return f;
}
function mailPage() {
  if (set.streamMode) return { body: h('div.card.pop', {}, empty('eye-slash', 'Je mail is verborgen', 'Zet streammodus uit om hem weer te zien.')) };
  if (!mail.on) return { body: h('div.card.pop', {}, empty('envelope', 'Je mail is nog niet gekoppeld', PHONE ? 'Koppel Gmail één keer in de hub op je pc. Hier zie je dan de afzender en het onderwerp.' : 'De hub kan daarna alleen meelezen. Versturen of wissen kan hij niet.'), !PHONE && h('div', { style: 'text-align:center;padding-bottom:1.5rem' }, h('button.pill.w', { onclick: linkMail }, 'Gmail koppelen'))) };
  const l = mailItems(), row = (m) => mailRow(m, () => { if (PHONE) return gmail(m.id); mailOpen = m.id; render(undefined, false); }), none = empty('envelope', l === mailAll || mail.items ? 'Geen belangrijke mails' : 'Je mail wordt opgehaald');
  const n = l.filter((m) => m.unread).length, note = mail.error && h('div', { role: 'alert', style: 'color:#ff9aa9;margin-bottom:.6rem' }, mail.error);
  if (PHONE) return { tools: [h('button.pill', { onclick: () => gmail() }, 'Open Gmail')], body: h('div.card.pop', {}, h('div.dim', { style: 'margin-bottom:.4rem;font-size:.82rem' }, n ? `${n} ongelezen` : 'Alles gelezen'), l.length ? l.map(row) : none) };
  const cur = l.find((m) => m.id === mailOpen), box = h('div.card.pop.mread', { style: '--d:1' });
  if (!cur) box.append(empty('envelope', 'Kies een mail', 'De tekst blijft op je pc.')); else {
    const b = h('div.mbody', {}, h('div.dim', {}, 'Laden'));
    box.append(h('div.row', { style: 'align-items:flex-start;gap:1rem' }, h('div.grow', { style: 'min-width:0' }, h('div.sel', { style: 'font-size:1.2rem;font-weight:640;letter-spacing:-.02em;line-height:1.3' }, cur.subject), h('div.dim.sel', { style: 'margin-top:.25rem' }, `${cur.from}${cur.address && cur.address !== cur.from ? ` (${cur.address})` : ''}, ${dateNL(cur.at, { weekday: 'long', day: 'numeric', month: 'long' })} ${pad(new Date(cur.at).getHours())}:${pad(new Date(cur.at).getMinutes())}`)),
      h('button.pill', { onclick: () => { S.tasks.unshift({ id: uid(), title: `Mail: ${cur.subject}`.slice(0, 120), area: 'content', done: false, due: TODAY(), mail: true, note: `Van ${cur.from}` }); save('tasks'); chrome(); toast('Staat op je to-dolijst van vandaag'); } }, icon('plus'), 'Taak'), h('button.pill', { onclick: () => gmail(cur.id) }, 'Gmail', icon('arrow-up-right'))), b);
    hub.mail.read(cur.id).then((d) => b.replaceChildren(...[d.files.length > 0 && h('div.dim', { style: 'margin-bottom:.6rem;font-size:.82rem' }, `Bijlagen, te openen in Gmail: ${d.files.join(', ')}`), mailBody(d)].filter(Boolean))).catch(() => b.replaceChildren(h('div.dim', {}, 'Deze mail openen lukte niet. Probeer het in Gmail.')));
  }
  return { tools: [segment([['belangrijk', 'Belangrijk'], ['alles', 'Hele inbox']], mailKind, async (k) => { mailKind = k; mailOpen = null; if (k === 'alles') { mailAll = null; render(undefined, false); mailAll = await hub.mail.list('alles').catch(() => { toast('Je inbox ophalen lukte niet'); return []; }); } if (page === 'mail') render(undefined, false); }), h('button.rb', { 'aria-label': 'Verversen', onclick: async () => { await hub.mail.refresh(); if (mailKind === 'alles') mailAll = await hub.mail.list('alles').catch(() => mailAll); refresh('mail'); } }, icon('arrow-clockwise'))],
    body: h('div.mailgrid', {}, h('div.card.pop.mlist', {}, note, l.length ? l.map(row) : none), box) };
}
function linkMail() {
  const step = (n, ...k) => h('div', { style: 'display:flex;gap:.8rem' }, h('span.ic.c-blue', { style: 'width:1.7rem;height:1.7rem;font-size:.8rem;font-weight:700;flex:none' }, n), h('div.grow', { style: 'line-height:1.5' }, ...k)), to = (t, u) => h('button.pill.sm', { style: 'margin-bottom:.35rem', onclick: () => web(u) }, t, icon('arrow-up-right')), G = 'https://console.cloud.google.com/';
  const say = h('div', { role: 'alert', style: 'color:#ff9aa9;min-height:1.3rem' });
  layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Gmail koppelen' }, h('header', {}, 'Gmail koppelen', h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', { style: 'display:flex;flex-direction:column;gap:1rem' }, h('div.dim', {}, 'Eénmalig, ongeveer tien minuten. De hub mag daarna alleen lezen. De tekst van je mails blijft op deze pc, je iPhone krijgt alleen afzender en onderwerp.'),
    step(1, to('Project maken', G + 'projectcreate'), h('div', {}, 'Naam: ', h('b', {}, 'Fabiannn Hub'), '. Klik op Maken.')), step(2, to('Gmail API aanzetten', G + 'apis/library/gmail.googleapis.com'), h('div', {}, 'Controleer of bovenaan Fabiannn Hub staat en klik op Inschakelen.')),
    step(3, to('Gegevens invullen', G + 'auth/overview'), h('div', {}, 'Klik op Aan de slag. Vul de naam en je e-mailadres in en kies bij Doelgroep ', h('b', {}, 'Extern'), '.')), step(4, to('App publiceren', G + 'auth/audience'), h('div', {}, 'Klik op App publiceren. Anders moet je elke week opnieuw koppelen.')),
    step(5, to('Sleutel maken', G + 'auth/clients/create'), h('div', {}, 'Kies als type ', h('b', {}, 'Desktop-app'), ', klik op Maken en download het JSON-bestand.')), step(6, 'Kies hieronder dat bestand en geef toestemming in je browser. Google waarschuwt dat de app niet is geverifieerd. Dat klopt, want het is je eigen app: kies Geavanceerd en ga door. Het gedownloade bestand mag je daarna weggooien.'), say),
    h('footer', {}, h('button.pill.w', { onclick: async () => { say.textContent = ''; try { if (await hub.mail.link()) say.textContent = 'Ga verder in je browser'; } catch (e) { say.textContent = e.message.replace(/^.*Error: /, ''); } } }, 'Bestand kiezen'), h('button.pill', { onclick: closeLayer }, 'Annuleren'))));
}

/* ---------- documenten ---------- */
const KIND = [[/\.(png|jpe?g|webp|gif|psd)$/i, 'file-image', 'purple'], [/\.(mp4|mov|webm|mkv|prproj)$/i, 'file-video', 'pink'], [/\.(mp3|wav|m4a|ogg)$/i, 'file-audio', 'orange'], [/\.pdf$/i, 'file-pdf', 'red'], [/\.(xlsx?|csv)$/i, 'file-xls', 'green'], [/\.docx?$/i, 'file-doc', 'blue'], [/\.pptx?$/i, 'file-ppt', 'kern'], [/\.(md|txt)$/i, 'file-text', 'teal'], [/\.(html|js|java|json|yml|yaml|css|py|bat|xml)$/i, 'file-code', 'black']];
const kind = (n) => (KIND.find((k) => k[0].test(n)) || [0, 'file', 'black']).slice(1);
const docUrl = (rel) => 'hub://doc/' + encodeURIComponent(rel);
const size = (b) => (b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' kB').replace('.', ',');
const fail = (e) => toast(/streammodus/.test(e.message) ? 'Verborgen in streammodus' : /ENOENT|Buiten/.test(e.message) ? 'Deze map of dit bestand is er niet meer' : 'Openen lukte niet');
let docRel = '';
function documenten(arg) {
  if (arg) docRel = arg.rel || '';
  const crumbs = h('div.crumbs'), out = h('div'), box = h('input', { placeholder: 'Zoek in al je bestanden', 'aria-label': 'Zoeken in bestanden' }); let t, seq = 0;
  const tile = (f, i) => { const [ic, c] = f.dir ? ['folder', 'blue'] : kind(f.name), img = !PHONE && !f.dir && /\.(png|jpe?g|webp|gif)$/i.test(f.name) && f.size < 12e6;
    return h('button.doc.rise', { style: `--d:${Math.min(i, 18)}`, title: f.rel, onclick: () => (f.dir ? show(f.rel) : preview(f)) }, h('div.pv', {}, img ? h('img', { src: docUrl(f.rel), alt: '', loading: 'lazy' }) : f.dir ? h('span', { style: 'color:#8fbcff;font-size:3.1rem' }, icon('folder')) : h('span.ic', { class: 'c-' + c, style: 'width:2.9rem;height:2.9rem;font-size:1.4rem' }, icon(ic))), h('div', { style: 'min-width:0' }, h('div.t.cut', {}, f.name), h('div.faint', { style: 'font-size:.71rem' }, f.dir ? 'Map' : `${size(f.size)}, ${ago(f.time)}`))); };
  const show = async (rel) => {
    const my = ++seq; try {
      const { items, root } = await hub.list(rel); if (my !== seq) return; docRel = rel; const parts = rel.split(/[\\/]/).filter(Boolean);
      crumbs.replaceChildren(h('button', { onclick: () => show('') }, icon('hard-drives')), h('button', { onclick: () => show('') }, root.split(/[\\/]/).pop()), ...parts.flatMap((p, i) => [h('span.faint', {}, '/'), h('button', { onclick: () => show(parts.slice(0, i + 1).join('/')) }, p)]));
      out.replaceChildren(items.length ? h('div.docs', {}, items.map(tile)) : empty('folder-open', 'Deze map is leeg')); $('#view').scrollTop = 0;
      if (!rel) { const recent = h('div'); out.prepend(recent); hub.recent(6).then((l) => { if (my === seq && l.length) recent.replaceChildren(h('div.sec', {}, 'Laatst gewijzigd'), h('div.docs', {}, l.map(tile)), h('div.sec', {}, 'Mappen en bestanden')); }).catch(() => {}); }
    } catch (e) { fail(e); if (rel) show(''); }
  };
  box.oninput = () => { clearTimeout(t); t = setTimeout(async () => { const q = box.value.trim(), my = ++seq; if (!q) return show(docRel); const l = await hub.search(q); if (my === seq) out.replaceChildren(l.length ? h('div.docs', {}, l.map(tile)) : empty('magnifying-glass', 'Niets gevonden', `Geen bestand met "${q}" in de naam of map.`)); }, 180); };
  show(docRel);
  return { tools: [!PHONE && h('button.pill', { onclick: () => hub.open(docRel).catch(fail) }, icon('folder-open'), 'Open in Verkenner')], body: [h('div.quick', {}, icon('magnifying-glass'), box), crumbs, h('div', { style: 'height:.6rem' }), out] };
}
/** iPhone: het bestand komt op verzoek van je pc. Tot die tijd zie je dat hij bezig is. */
function previewPhone(f) {
  const n = f.name, [ic, c] = kind(n), what = h('div', {}, 'Je pc zet het klaar'), foot = h('footer');
  const b = h('div.body', {}, h('div.empty', { style: 'height:14rem' }, h('span.ic', { class: 'c-' + c, style: 'width:4.5rem;height:4.5rem;font-size:2.2rem' }, icon(ic)), what));
  layer(h('div.sheet', { role: 'dialog', 'aria-label': n }, h('header', {}, h('span.cut', {}, n), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), b, foot));
  hub.fetchDoc(f.rel).then(async (blob) => {
    if (!b.isConnected) return; const src = URL.createObjectURL(blob), t = blob.type, file = new File([blob], n, { type: t });
    const view = /^image\//.test(t) ? h('img.docv', { src, alt: n }) : /^video\//.test(t) ? h('video.docv', { src, controls: true, playsInline: true }) : /^audio\//.test(t) ? h('audio', { src, controls: true, style: 'width:100%' }) : /^text\//.test(t) ? h('pre.sel', { style: 'white-space:pre-wrap;overflow-wrap:anywhere;font:400 .9rem/1.6 Inter;background:rgba(0,0,0,.18);border-radius:1rem;padding:1rem' }, await blob.text()) : null;
    if (view) b.replaceChildren(view); else what.textContent = 'Klaar. Tik op Openen of bewaren.';
    if (navigator.canShare?.({ files: [file] })) foot.append(h('button.pill.w', { onclick: () => navigator.share({ files: [file] }).catch(() => {}) }, 'Openen of bewaren')); else foot.append(h('a.pill.w', { href: src, download: n }, 'Bewaren'));
  }).catch((e) => (what.textContent = e.message));
  foot.append(shelfBtn(f));
}
const shelfBtn = (f) => h('button.pill', { onclick: (e) => { const b = e.currentTarget; if (onShelf(f.rel)) { S.shelf = S.shelf.filter((x) => x.id !== relId(f.rel)); save('shelf'); } else toShelf([f.rel], true); refresh('plank'); b.replaceChildren(icon('archive'), onShelf(f.rel) ? 'Van je plank' : 'Op je plank'); } }, icon('archive'), onShelf(f.rel) ? 'Van je plank' : 'Op je plank');
function preview(f) {
  if (PHONE) return previewPhone(f);
  const n = f.name, b = h('div.body'), [ic, c] = kind(n);
  if (/\.(png|jpe?g|webp|gif)$/i.test(n)) b.append(h('img', { src: docUrl(f.rel), alt: n, style: 'width:100%;border-radius:1rem' }));
  else if (/\.(mp4|webm|mov)$/i.test(n)) b.append(h('video.docv', { src: docUrl(f.rel), controls: true }));
  else if (/\.(mp3|wav|m4a|ogg)$/i.test(n)) b.append(h('audio', { src: docUrl(f.rel), controls: true, style: 'width:100%' }));
  else if (/\.(md|txt|csv|yml|yaml|json|html|css|js|java|py|bat|xml)$/i.test(n)) { const p = h('pre.sel', { style: 'white-space:pre-wrap;overflow-wrap:anywhere;font:400 .8rem/1.6 Inter;background:rgba(0,0,0,.18);border-radius:1rem;padding:1rem' }, 'Laden'); b.append(p); hub.text(f.rel).then((t) => (p.textContent = t)).catch(fail); }
  else b.append(h('div.empty', { style: 'height:12rem' }, h('span.ic', { class: 'c-' + c, style: 'width:4.5rem;height:4.5rem;font-size:2.2rem' }, icon(ic))));
  b.append(h('div.dim.sel', { style: 'font-size:.78rem' }, `${f.rel}${f.time ? ` (${size(f.size)}, ${ago(f.time)})` : ''}`));
  layer(h('div.sheet', { role: 'dialog', 'aria-label': n, style: 'width:min(38rem,92vw)' }, h('header', {}, h('span.cut', {}, n), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), b, h('footer', {}, h('button.pill.w', { onclick: () => hub.open(f.rel).then((r) => r === 'shown' && toast('Programma gevonden in Verkenner')).catch(fail) }, 'Openen'), h('button.pill', { onclick: () => hub.reveal(f.rel).catch(fail) }, 'Toon in map'), h('span.grow'), shelfBtn(f))));
}

/* ---------- Nexkern ---------- */
const LEADS = [['nieuw', 'Nieuw', '#8fbcff'], ['contact', 'Contact gehad', '#5aa7ff'], ['gesprek', 'In gesprek', '#a97bff'], ['offerte', 'Offerte', '#ffb340'], ['klant', 'Klant', '#4fd08a'], ['verloren', 'Afgevallen', '#a7a1a8']];
const isOpen = (l) => l.stage !== 'klant' && l.stage !== 'verloren';
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const euro = (n) => '€\u00a0' + Math.round(n).toLocaleString('nl-NL');
const followUps = () => (set.streamMode ? [] : S.nexkern.leads.filter((l) => isOpen(l) && l.nextDate && l.nextDate <= TODAY()).sort((a, b) => a.nextDate.localeCompare(b.nextDate)));
const LOG = { gebeld: ['Gebeld', 'phone'], mail: ['Gemaild', 'envelope'], gesprek: ['Gesprek', 'users'], notitie: ['Notitie', 'pencil-simple'] };
let nxTab = 'bedrijf', crmView = 'bord', crmQ = '';
function editLead(lead) {
  const isNew = !lead, log = structuredClone(lead?.log || []); let kindOf = 'gebeld';
  const list = h('div', { style: 'display:flex;flex-direction:column;gap:.5rem;margin-top:.7rem' }), text = h('input.in', { placeholder: 'Wat is er besproken?', 'aria-label': 'Contactmoment' });
  const paint = () => list.replaceChildren(...log.map((x) => h('div.row', { style: 'align-items:flex-start;font-size:.82rem' }, h('span.ic.c-black', { style: 'width:1.8rem;height:1.8rem;font-size:.85rem' }, icon(LOG[x.kind]?.[1] || 'pencil-simple')), h('div.grow.sel', {}, h('div', {}, h('b', {}, LOG[x.kind]?.[0] || 'Notitie'), h('span.faint', {}, `, ${dateNL(x.at, { day: 'numeric', month: 'short', year: 'numeric' })}`)), x.text), h('button.faint', { 'aria-label': 'Weghalen', onclick: () => { log.splice(log.indexOf(x), 1); paint(); } }, icon('x')))));
  const kinds = h('div.opts'), pk = () => kinds.replaceChildren(...Object.entries(LOG).map(([k, v]) => h('button', { class: k === kindOf ? 'on' : '', onclick: () => { kindOf = k; pk(); text.focus(); } }, v[0])));
  const add = () => { log.unshift({ id: uid(), kind: kindOf, text: text.value.trim(), at: Date.now() }); text.value = ''; paint(); };
  text.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add(); } }; paint(); pk();
  const site = lead?.site && (/^https?:/i.test(lead.site) ? lead.site.replace(/^http:/i, 'https:') : 'https://' + lead.site);
  const extra = h('div', {}, !isNew && (lead.phone || lead.email || site) && h('div.row', { style: 'margin-bottom:1rem;flex-wrap:wrap' }, lead.phone && h('button.pill.sm', { onclick: () => web('tel:' + lead.phone.replace(/[^\d+]/g, '')) }, icon('phone'), 'Bellen'), lead.email && h('button.pill.sm', { onclick: () => web('mailto:' + encodeURIComponent(lead.email).replace('%40', '@')) }, icon('envelope'), 'Mailen'), site && h('button.pill.sm', { onclick: () => web(site) }, icon('globe'), 'Website')),
    h('div.f', {}, h('label', {}, 'Contactmomenten'), kinds, h('div.row', { style: 'margin-top:.5rem' }, text, h('button.pill', { onclick: add }, 'Zet erbij')), list));
  const packs = S.nexkern.packages || [];
  sheet({ title: isNew ? 'Nieuwe lead' : lead.name, value: { name: '', stage: 'nieuw', person: '', phone: '', email: '', site: '', source: '', pack: '', monthly: '', once: '', next: '', nextDate: '', note: '', ...(lead ? { ...lead, person: lead.person || lead.contact || '' } : {}) },
    fields: [{ key: 'name', label: 'Bedrijf' }, { key: 'stage', label: 'Fase', kind: 'opts', options: LEADS.map((l) => [l[0], l[1]]) }, { key: 'next', label: 'Volgende actie', ph: 'Bijvoorbeeld: bellen over de offerte' }, { key: 'nextDate', label: 'Wanneer', kind: 'date' }, { key: 'person', label: 'Contactpersoon' }, { key: 'phone', label: 'Telefoon', kind: 'tel' }, { key: 'email', label: 'E-mail', kind: 'email' }, { key: 'site', label: 'Website' }, { key: 'pack', label: 'Pakket', kind: 'opts', options: [...packs.map((p) => [p.name, p.name]), ['maatwerk', 'Maatwerk']] }, { key: 'monthly', label: 'Per maand in euro', ph: 'Leeg laten: prijs van het pakket' }, { key: 'once', label: 'Eenmalig in euro' }, { key: 'source', label: 'Hoe binnengekomen', ph: 'Bijvoorbeeld: via via, LinkedIn, website' }, { key: 'note', label: 'Notities', kind: 'area', ph: DICT, mic: canHear && micFor }], extra,
    save: (v) => {
      if (text.value.trim()) add(); delete v.contact; const p = packs.find((x) => x.name === v.pack); if (!String(v.monthly).trim() && p) v.monthly = String(num(p.price));
      v.log = log; if (!lead || lead.stage !== v.stage) v.moved = TODAY(); const at = S.nexkern.leads.find((l) => l.id === lead?.id); if (at) { delete at.contact; Object.assign(at, v); } else S.nexkern.leads.unshift({ ...v, id: lead?.id || uid(), created: TODAY() });
      save('nexkern'); toast(isNew ? 'Lead toegevoegd' : 'Opgeslagen'); refresh('nexkern', 'overzicht', 'agenda');
    },
    remove: isNew ? null : () => { const L = S.nexkern.leads, at = L.findIndex((l) => l.id === lead.id); if (at < 0) return; const [old] = L.splice(at, 1); save('nexkern'); refresh('nexkern', 'overzicht', 'agenda'); toast('Lead verwijderd', { label: 'Ongedaan maken', run: () => { S.nexkern.leads.splice(at, 0, old); save('nexkern'); refresh('nexkern', 'overzicht', 'agenda'); } }); } });
}
function nexkern(arg) {
  if (set.streamMode) return { body: h('div', { style: 'height:100%;display:grid;place-items:center' }, h('div', { style: 'width:26rem' }, locked('Nexkern'))) };
  if (arg?.tab) nxTab = arg.tab;
  return { tools: [segment([['bedrijf', 'Bedrijf'], ['crm', 'CRM'], ['geld', 'Geld']], nxTab, (x) => { nxTab = x; render(undefined, false); }), nxTab === 'geld' ? h('button.pill.w', { onclick: () => editMoney(null, 'nexkern', 'in') }, icon('plus'), 'Toevoegen') : h('button.pill.w', { onclick: () => editLead() }, icon('plus'), 'Nieuwe lead')], body: nxTab === 'crm' ? crm() : nxTab === 'geld' ? moneyBody('nexkern') : company() };
}
function crm() {
  const L = S.nexkern.leads, open = L.filter(isOpen), won = L.filter((l) => l.stage === 'klant'), lost = L.filter((l) => l.stage === 'verloren'), sum = (l, k) => l.reduce((a, x) => a + num(x[k]), 0), due = followUps(), closed = won.length + lost.length;
  const match = (l) => !crmQ || [l.name, l.person, l.contact, l.email, l.phone, l.note, l.source].some((x) => String(x || '').toLowerCase().includes(crmQ.toLowerCase()));
  const when = (l) => l.nextDate && isOpen(l) && h('span.tag', { style: l.nextDate < TODAY() ? 'background:#e5304a' : l.nextDate === TODAY() ? 'background:#f08c22;color:#2a1400' : '' }, icon('calendar-blank'), dayName(l.nextDate));
  const box = h('input', { placeholder: 'Zoek op bedrijf, naam of notitie', 'aria-label': 'Zoek in leads', value: crmQ }), out = h('div', { style: 'flex:1;min-height:0' });
  const fill = () => {
    if (!L.length) return out.replaceChildren(h('div.card', { style: 'height:100%;min-height:16rem' }, h('div.empty', {}, icon('handshake'), h('b', {}, 'Je CRM is klaar voor de eerste lead'), h('div', {}, 'Sleep bedrijven van Nieuw naar Klant en zet er een volgende actie bij. De hub herinnert je op de dag zelf.'), h('button.pill.w', { style: 'margin-top:.6rem', onclick: () => editLead() }, icon('plus'), 'Eerste lead'))));
    if (crmView === 'lijst') return out.replaceChildren(h('div.card', {}, L.filter(match).sort((a, b) => (isOpen(b) - isOpen(a)) || (a.nextDate || '9').localeCompare(b.nextDate || '9')).map((l) => h('button.task', { onclick: () => editLead(l) }, h('span.dot', { style: `--c:${LEADS.find((s) => s[0] === l.stage)?.[2]}` }), h('div.grow', {}, h('div.cut', { style: 'font-weight:600' }, l.name), h('div.dim.cut', { style: 'font-size:.76rem' }, [LEADS.find((s) => s[0] === l.stage)?.[1], l.person || l.contact, l.next].filter(Boolean).join(', '))), when(l), h('b.num', { style: 'width:6rem;text-align:right' }, num(l.monthly) ? euro(num(l.monthly)) + ' p/m' : '')))));
    const board = h('div.board', { style: 'grid-template-columns:repeat(6,minmax(9.5rem,1fr));overflow-x:auto' }, LEADS.map(([id, n, c], i) => { const l = L.filter((x) => x.stage === id && match(x)), v = sum(l, 'monthly'); return h('div.col.pop', { style: `--d:${i + 1}`, 'data-stage': id }, h('header', {}, h('span.dot', { style: `--c:${c}` }), h('span.cut', {}, n), h('span.n.num', {}, l.length), h('span.grow'), v > 0 && h('span.num', { style: 'font-size:.76rem' }, euro(v))), h('div.list', {}, l.map((x) => h('button.idea', { 'data-id': x.id, onclick: () => { if (!dragged) editLead(x); } }, h('div.t', {}, x.name), h('div.nt', {}, [x.person || x.contact, x.next].filter(Boolean).join(', ') || x.pack || 'Nog geen actie'), h('div.row', { style: 'gap:.35rem;flex-wrap:wrap' }, num(x.monthly) > 0 && h('b.num', { style: 'font-size:.82rem' }, euro(num(x.monthly))), when(x)))))); }));
    board.addEventListener('pointerdown', drag(() => S.nexkern.leads, (l) => { S.nexkern.leads = l; save('nexkern'); })); out.replaceChildren(board);
  };
  box.oninput = () => { crmQ = box.value.trim(); fill(); }; fill();
  return h('div', { style: 'display:flex;flex-direction:column;gap:.75rem;height:100%;min-height:33rem' }, h('div.card.strip.pop', { style: 'flex:none' }, st('Open leads', open.length, 'nog in gesprek'), st('In de pijplijn', sum(open, 'monthly'), `per maand, plus ${euro(sum(open, 'once'))} eenmalig`, euro), st('Klanten', sum(won, 'monthly'), `per maand, van ${won.length} ${won.length === 1 ? 'klant' : 'klanten'}`, euro), st('Opvolgen', due.length, due[0] ? `eerst ${due[0].name}` : 'niets voor vandaag'), st('Gewonnen', closed ? `${Math.round((won.length / closed) * 100)}%` : '-', closed ? `van ${closed} afgerond` : 'nog niets afgerond')),
    L.length > 0 && h('div.row', { style: 'flex:none' }, h('div.quick.grow', { style: 'margin:0' }, icon('magnifying-glass'), box), segment([['bord', 'Bord'], ['lijst', 'Lijst']], crmView, (v) => { crmView = v; fill(); })), out);
}
function company() {
  const N = S.nexkern, re = () => refresh('nexkern'), done = N.steps.filter((s) => s.done).length;
  const copy = (t) => navigator.clipboard.writeText(t).then(() => toast('Gekopieerd: ' + t));
  const editContact = () => sheet({ title: 'Bedrijfsgegevens', value: Object.fromEntries(N.contact.map((c, i) => ['c' + i, c.value])), fields: N.contact.map((c, i) => ({ key: 'c' + i, label: c.label })), save: (v) => { N.contact.forEach((c, i) => (c.value = v['c' + i].trim())); save('nexkern'); re(); } });
  return [
    h('div.grid', { style: 'grid-template-columns:1.25fr 1fr 1fr' },
      h('div.card.pop', { style: 'background:linear-gradient(160deg,#14282c,#0f1b1e)' }, h('div.row', { style: 'margin-bottom:.7rem' }, h('span', { style: 'width:.8rem;height:.8rem;border-radius:50%;background:#ff5a1f' }), h('b.grow', { style: 'font-size:1.25rem;letter-spacing:-.03em' }, 'nexkern'), h('button.pill.sm', { onclick: editContact }, 'Bewerken')), h('div.dim', { style: 'margin-bottom:.6rem' }, N.tagline), (N.contact || []).map((c) => h('button.row', { style: 'width:100%;text-align:left;padding:.3rem 0', title: c.value ? 'Klik om te kopiëren' : 'Invullen', onclick: () => (c.value ? copy(c.value) : editContact()) }, h('span.faint', { style: 'width:6.4rem;font-size:.77rem' }, c.label), h('span.grow.cut', { class: c.value ? '' : 'faint', style: 'font-weight:570' }, c.value || 'Nog invullen'), c.value && h('span.faint', {}, icon('copy'))))),
      h('div.card.ora.pop', { style: '--d:1' }, h('h3', {}, 'Startvolgorde'), h('div.row', {}, h('div.big', {}, `${done} van ${N.steps.length}`), h('span.dim', {}, 'klaar')), h('div.bar', { style: 'margin:.5rem 0 .6rem;background:rgba(58,28,2,.17)' }, h('i', { style: `width:${(done / (N.steps.length || 1)) * 100}%;background:#3a1c02` })), N.steps.map((s) => h('div.line', { style: 'padding:.3rem 0', class: s.done ? 'done' : '' }, tick(s, 'nexkern', re), h('span', { style: `font-size:.8rem;font-weight:580;${s.done ? 'text-decoration:line-through;opacity:.6' : ''}` }, s.title)))),
      h('div.card.pop', { style: '--d:2' }, h('h3', { style: 'margin-bottom:.4rem' }, 'Pakketten'), (N.packages || []).map((p) => h('div', { style: 'padding:.5rem 0' }, h('div.row', {}, h('b.grow', {}, p.name), h('span.num', { style: 'font-weight:620' }, p.price)), h('div.dim', { style: 'font-size:.77rem' }, p.text))), h('div.faint', { style: 'font-size:.71rem;margin-top:.2rem' }, 'Startidee uit je plan, nog niet definitief'))),
    h('div.sec', {}, 'Taken'), openTasks().filter((t) => t.area === 'nexkern').map((t, i) => taskRow(t, i, re)),
    h('div.sec', {}, 'Huisstijl'), h('div', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:.6rem' }, (N.colors || []).map(([n, c]) => h('button.swatch', { style: `background:${c};color:${/F4F1|D4E7|5A1F/i.test(c) ? '#0F1B1E' : '#F4F1EA'}`, title: 'Klik om te kopiëren', onclick: () => copy(c) }, n, h('span', { style: 'opacity:.75;font-weight:500' }, c)))),
    h('div.row', { style: 'margin-top:.8rem;flex-wrap:wrap' }, (N.links || []).map((l) => h('button.pill', { onclick: () => web(l.url) }, l.label, icon('arrow-up-right'))))];
}

/* ---------- praat met Claude ---------- */
const plain = (e) => String(e?.message || e).replace(/^.*Error: /, '');
/** Vaste balk bovenaan. Blijft staan als je van pagina wisselt, dus je tekst ook. */
const askBar = (() => {
  const box = h('textarea', { rows: 1, 'aria-label': 'Praat met Claude', placeholder: 'Praat met Claude', enterkeyhint: 'send', oninput: () => grow() }); let busy = false;
  const mic = h('button.am', { 'aria-label': 'Inspreken voor Claude', title: 'Inspreken', onclick: () => speak() }, icon('microphone')), send = h('button.as', { 'aria-label': 'Stuur naar Claude', title: 'Versturen (Enter)', onclick: () => go_() }, icon('arrow-up')), old = h('button.am.old', { 'aria-label': 'Eerder gestuurd', title: 'Eerder gestuurd', onclick: (e) => menu(e, [h('div.sec', { style: 'padding:0 .6rem' }, 'Eerder gestuurd'), ...S.asks.slice(0, 5).map((a) => h('div', { style: 'padding:.5rem .6rem' }, h('div.sel', { style: 'font-weight:570;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden' }, a.text), h('div.dim', { style: 'font-size:.75rem' }, ago(a.at))))]) }, icon('clock'));
  const el = h('div.ask', { id: 'ask' }, h('div.ain', {}, icon('sparkle'), box, old, mic, send));
  function grow() { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight, 180) + 'px'; el.classList.toggle('full', !!box.value.trim()); }
  const speak = () => { if (!canHear) { box.focus(); return toast(DICT.replace('Tip: t', 'T')); } box.focus(); hear(box, mic, grow); };
  async function go_() {
    if (busy) return; if (mic.matches('.on,.wacht')) { el.classList.add('busy'); await heard(); el.classList.remove('busy'); }
    const text = box.value.trim(); if (!text || busy) return box.focus(); busy = true; el.classList.add('busy');
    try { await hub.wens({ op: 'send', text }); S.asks = [{ id: uid(), text, at: Date.now() }, ...S.asks].slice(0, 30); save('asks'); box.value = ''; grow(); box.blur(); toast('Onderweg naar Claude. Het antwoord komt in je project.'); }
    catch (e) { const w = plain(e); if (/Koppel Claude/.test(w)) linkClaude(); else toast(/fetch|ERR_|Load failed/i.test(w) ? 'Geen internet. Je tekst staat er nog.' : w); } finally { busy = false; el.classList.remove('busy'); }
  }
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go_(); } if (e.key === 'Escape') box.blur(); });
  return { el, box, paint: () => { old.hidden = !S.asks.length || set.streamMode; }, focus: () => { box.focus(); grow(); } };
})();
let talkTo = 'idee', talkType = 'youtube', talkArea = 'content', talkDraft = '';
/** Eerste zin wordt de titel, de rest komt bij de notities. */
const micFor = (box, changed) => { const b = h('button.mic', { type: 'button', 'aria-label': 'Inspreken', title: 'Inspreken', onclick: () => { box.focus(); hear(box, b, changed); } }, icon('microphone')); return b; };
const splitIdea = (t) => { t = t.trim().replace(/\s+\n/g, '\n'); const m = /^(.{3,90}?[.!?])(?=\s|$)|^([^\n]{1,90})(?=\n|$)/.exec(t); let title = m ? m[0] : t.slice(0, 80).replace(/\s+\S*$/, ''); const note = t.slice(title.length).trim(); title = title.replace(/[.\s]+$/, '').trim() || t.slice(0, 80); return { title: title[0].toUpperCase() + title.slice(1), note }; };
/** Snel een idee of taak typen of inspreken. */
function talk() {
  const box = h('textarea.in.say', { 'aria-label': 'Wat wil je kwijt?', placeholder: 'Zeg of typ het maar', oninput: () => (talkDraft = box.value) }), more = h('div'), foot = h('footer'); box.value = talkDraft;
  const pills = (label, cur, opts, pick) => h('div.f', {}, h('label', {}, label), h('div.opts', {}, opts.map(([v, t]) => h('button', { class: v === cur ? 'on' : '', onclick: () => { pick(v); paint(); } }, t))));
  const dot = canHear && micFor(box, () => (talkDraft = box.value)), tip = h('div.dim', { style: 'font-size:.8rem' }, DICT);
  const done = (text, undo) => { talkDraft = ''; closeLayer(); toast(text, undo && { label: 'Ongedaan maken', run: undo }); };
  const ok = async () => {
    await heard(); if (!box.isConnected) return; const t = box.value.trim(); if (!t) { box.focus(); return toast('Zeg of typ eerst iets'); } const id = uid();
    const { title, note } = splitIdea(t), coll = talkTo === 'idee' ? 'ideas' : 'tasks', re = () => { save(coll); refresh('ideeen', 'taken', 'overzicht', 'nexkern', 'agenda', 'vandaag'); };
    S[coll].unshift(talkTo === 'idee' ? { id, title, type: talkType, stage: 'idee', note, date: '' } : { id, title, area: talkArea, due: '', note, done: false }); re(); done(talkTo === 'idee' ? 'Je idee staat op het bord' : 'Je taak staat erop', () => { S[coll] = S[coll].filter((x) => x.id !== id); re(); });
  };
  const paint = () => {
    more.replaceChildren(...(talkTo === 'idee' ? [pills('Voor', talkType, Object.entries(TYPES).map(([k, v]) => [k, v[0]]), (v) => (talkType = v))] : [set.streamMode ? h('div') : pills('Bij', talkArea, [['content', 'Content'], ['nexkern', 'Nexkern']], (v) => (talkArea = v))]));
    foot.replaceChildren(h('button.pill.w', { onclick: ok }, icon('check'), talkTo === 'idee' ? 'Bewaar idee' : 'Bewaar taak'), h('button.pill', { onclick: () => { hush(true); closeLayer(); } }, 'Annuleren'));
  };
  layer(h('div.sheet.talk', { role: 'dialog', 'aria-label': 'Vertel het maar', onkeydown: (e) => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); ok(); } } }, h('header', {}, 'Vertel het maar', h('button.rb', { 'aria-label': 'Sluiten', onclick: () => { hush(true); closeLayer(); } }, icon('x'))),
    h('div.body', {}, segment([['idee', 'Idee'], ['taak', 'Taak']], talkTo, (v) => { talkTo = v; paint(); box.focus(); }), h('div.saybox', {}, box, dot), tip, more), foot));
  paint(); box.focus();
}
/** De sleutel gaat rechtstreeks naar je eigen server en komt nooit terug naar de app. */
function linkClaude() {
  const step = (n, ...k) => h('div', { style: 'display:flex;gap:.8rem' }, h('span.ic.c-black', { style: 'width:1.7rem;height:1.7rem;font-size:.8rem;font-weight:700' }, n), h('div.grow', { style: 'line-height:1.5' }, ...k)), B = (t) => h('b', {}, t);
  sheet({ title: 'Claude koppelen', value: { key: '' }, fields: [{ key: 'key', label: 'Token', kind: 'password', ph: 'sk-ant-oat01-…' }],
    extra: h('div', { style: 'display:flex;flex-direction:column;gap:1rem' }, h('div.dim', {}, 'Eénmalig, ongeveer een minuut. Het makkelijkst op je pc.'), step(1, h('button.pill.sm', { onclick: () => web('https://claude.ai/code/routines') }, 'Open je taken bij Claude', icon('arrow-up-right'))), step(2, 'Open ', B('Wens uit de Fabiannn Hub'), ' en kies in het menu naast de naam ', B('Edit'), '.'), step(3, 'Klik bij Trigger op het plusje en kies ', B('API'), '.'), step(4, 'Klik op ', B('Generate token'), ', kopieer de token, plak hem hierboven en klik op Opslaan. Je ziet hem maar één keer.'), h('div.dim', { style: 'font-size:.8rem' }, 'Deel de token met niemand, ook niet in een chat. Met deze token kan de hub alleen deze ene taak starten.')),
    save: async (v) => { try { await hub.wens({ op: 'link', key: v.key.trim() }); toast('Claude is gekoppeld'); if (page === 'instellingen') render(undefined, false); askBar.focus(); } catch (e) { toast(plain(e)); linkClaude(); } } });
}
/* ---------- streampagina ---------- */
const FEED = 'https://dashboard.soundalerts.com/popout';
const stage = new Live(); let googled = null, liveTab = 'chat', panesOn = false;
/** Het venster met video shares van Sound Alerts. Zij hebben geen koppeling voor apps, wel dit losse venster, dus dat staat er in zijn geheel. */
function sharePane() {
  if (PHONE) return { box: h('div.empty', {}, icon('monitor-play'), h('b', {}, 'Video shares goedkeuren'), h('div', { style: 'line-height:1.5;max-width:20rem' }, 'Je lijst van Sound Alerts opent boven op de hub. Log daar in met Twitch. Klaar? Tik linksboven om terug te gaan.'), h('button.pill.w', { style: 'margin-top:.8rem', onclick: () => web(FEED) }, 'Open Sound Alerts', icon('arrow-up-right'))) };
  const wait = h('div.empty', {}, icon('monitor-play'), h('div', {}, 'Sound Alerts laden')), box = h('div.sa', {}, wait); let v = null, dead = false;
  const out = () => hub.alerts.outside().then(() => toast('Je lijst opent in je eigen browser'));
  // Google weigert inloggen in een ingebouwd venster. Uitleggen wat wel werkt in plaats van hun foutpagina te laten zien.
  googled = () => { if (!box.isConnected) return; v?.classList.remove('in'); wait.hidden = false; wait.replaceChildren(icon('warning'), h('b', {}, 'Google laat inloggen hier niet toe'), h('div', { style: 'max-width:27rem;line-height:1.5' }, 'Kies op de volgende pagina Login with Twitch en vul daar je Twitch-naam en wachtwoord in. Log je liever met Google in, open de lijst dan in je eigen browser.'), h('div.row', { style: 'margin-top:.9rem;flex-wrap:wrap;justify-content:center' }, h('button.pill.w', { onclick: load }, 'Inloggen met Twitch'), h('button.pill', { onclick: out }, 'Open in eigen browser', icon('arrow-up-right')))); };
  const bad = () => { v?.classList.remove('in'); wait.hidden = false; wait.replaceChildren(icon('warning'), h('b', {}, 'Sound Alerts laadt niet'), h('div', {}, 'Kijk of je internet hebt en probeer het opnieuw.'), h('button.pill.w', { style: 'margin-top:.8rem', onclick: load }, 'Opnieuw')); };
  async function load() {
    const src = await hub.alerts.home(); if (dead) return; v?.remove(); wait.hidden = false; wait.replaceChildren(icon('monitor-play'), h('div', {}, 'Sound Alerts laden'));
    const w = (v = document.createElement('webview')); w.partition = 'persist:soundalerts'; w.setAttribute('allowpopups', ''); w.src = src;
    w.addEventListener('dom-ready', () => { if (w !== v) return; wait.hidden = true; w.classList.add('in'); });
    w.addEventListener('did-fail-load', (e) => { if (w === v && e.isMainFrame && e.errorCode !== -3) bad(); }); w.addEventListener('render-process-gone', () => w === v && bad()); box.append(w);
  }
  load(); return { box, load, out, stop: () => { dead = true; }, forget: () => hub.alerts.forget().then(() => { toast('Uitgelogd bij Sound Alerts in de hub'); load(); }) };
}
/** Stand van de verbindingen. Op de iPhone komt die van de pc. */
function clipPage(arg) { return clipsPage({ start: arg?.clip, hub, PHONE, S, save, rerender: () => page === 'clips' && !$('#layer').children.length && render(undefined, false), mic: canHear && micFor }); }
function servers() {
  const P = serverPage({ hub, PHONE, hidden: () => !!set.streamMode, unhide: () => { muteUntilOff = true; streamMode(false); } }); cleanup = P.stop; return { body: P.body };
}
const stLinks = () => (PHONE ? S.stage?.links : stage.links) || {};
const ytLive = () => { const y = stLinks().yt; return y?.state === 'ok' && y.live ? y : null; };
const stale = () => PHONE && !!tw().live && Date.now() - (S.stage?.at || 0) > 3 * 6e4;
const onAir = () => !!tw().live || !!ytLive();
/** Zolang je niet live bent: je volgende stream, wat je daarvoor nog moet doen en hoe de vorige ging. */
function stageRest(beeld, snel) {
  const nx = nextEvent('stream'), last = allStreams(S).find((s) => s.avg != null), re = () => refresh('live'), todo = nx ? S.tasks.filter((t) => t.id.startsWith(`v-${nx.id}-${nx.date}-`)) : [], left = todo.filter((t) => !t.done).length, plan = nx && nx.time && new Date(`${nx.date}T${nx.time}`) - Date.now();
  const until = plan > 0 ? (plan < 36e5 ? `Over ${Math.max(1, Math.round(plan / 6e4))} min` : plan < 1728e5 ? `Over ${Math.round(plan / 36e5)} uur` : `Over ${Math.round(plan / 864e5)} dagen`) : '', show = (on) => { panesOn = on; render(undefined, false); };
  const cap = (x) => x[0].toUpperCase() + x.slice(1), fact = (n, l) => n != null && h('div', {}, big(n), h('div.dim', { style: 'font-size:.78rem' }, l));
  const start = () => { const e = S.events.find((x) => x.id === nx.id); if (!e) return; e.prep = true; e.prepped = (e.prepped || []).filter((x) => x !== nx.date); prepare(e.date ? e : { ...e, date: nx.date }); e.prepped = [...new Set([...(e.prepped || []), nx.date])]; save('events'); re(); };
  return h('div.rest', {}, h('div.rlinks', {}, snel,
    h('div.card.mag.pop.rnx', {}, h('div.row', {}, h('h3.grow', {}, 'Volgende stream'), until && h('span.tag', {}, until)), nx ? [h('div.rbig', {}, cap(dayName(nx.date)) + (nx.time ? ` ${nx.time}` : '')), h('div.dim', {}, bare(nx.title))] : h('div.rbig', {}, 'Nog niet gepland'),
      h('div.row', { style: 'margin-top:auto;padding-top:1rem;flex-wrap:wrap;gap:.5rem' }, h('button.pill.w', { onclick: () => (nx ? openEvent(nx, new Date(nx.date + 'T00:00')) : editEvent()) }, nx ? 'Bekijken' : 'Stream inplannen'), h('button.pill', { onclick: mijnStream }, 'Titel en game'), h('button.pill', { onclick: () => show(true) }, 'Chat en alerts openen')))), beeld,
    h('div.card.pop', { style: '--d:1' }, h('div.row', { style: 'margin-bottom:.6rem' }, h('h3.grow', {}, 'Voorbereiden'), todo.length > 0 && h('span.dim.num', {}, `${todo.length - left} van ${todo.length} klaar`)), todo.length ? todo.map((t, i) => todoRow({ t }, i, re, false)) : nx ? [h('div.dim', { style: 'line-height:1.5' }, `Voor deze stream staat nog geen lijstje klaar: ${prepList().map((p) => p.title.toLowerCase()).join(', ')}.`), h('button.pill.sm', { style: 'margin-top:.8rem', onclick: start }, icon('plus'), 'Lijstje klaarzetten')] : h('div.dim', {}, 'Zodra je een stream plant, staat je lijstje hier.')),
    last && h('div.card.lift.pop.rls', { style: '--d:2', role: 'link', tabindex: 0, onclick: () => go('streams', { tab: 'cijfers', id: last.id }) }, h('div.row', {}, h('h3.grow', {}, 'Vorige stream', icon('caret-right')), h('span.dim', { style: 'font-size:.8rem' }, dateNL(last.start, { weekday: 'long', day: 'numeric', month: 'long' }))), h('div', { style: 'font-weight:600;margin:.5rem 0 1rem' }, last.title ? bare(last.title) : 'Stream'), h('div.rfs', {}, fact(last.avg, 'kijkers gemiddeld'), fact(last.peak, 'op de piek'), fact(last.gained, 'nieuwe volgers'), fact(last.msgs, 'berichten'))));
}
/** Regiekamer: alle lopende wedstrijden als schermen. De 3D-code wordt pas geladen als je de pagina opent. */
function regiePage() {
  const box = h('div', { style: 'height:100%' }, h('div.empty', { style: 'padding-top:6rem' }, icon('monitor-play'), h('b', {}, 'Verbinden met je server'), h('div', {}, 'Dit duurt hooguit tien seconden.'))), slot = h('span', { style: 'display:contents' }); let R = null, off = false;
  import('./regie.js').then((m) => { if (off) return; R = m.regie({ PHONE, ...globalThis.regieTest }); globalThis.regieWand = R; slot.replaceChildren(R.count, R.ctl); let first = true; const feed = R.feed; R.feed = (x) => { if (first) { first = false; box.replaceChildren(R.el); } feed(x); }; }).catch(() => box.replaceChildren(empty('warning', 'De 3D-schermen starten niet', 'Sluit de hub en open hem opnieuw.')));
  cleanup = () => { off = true; R?.stop(); }; return { tools: [slot], body: box };
}
/** Titel, game en tags aanpassen. Daarna staat het meteen goed op de streampagina. */
let vanTitel = false; const mijnStream = () => kanaalSheet({ hub, set, PHONE, koppelTwitch: () => { vanTitel = true; linkTwitch(true); }, bewaar: () => save('settings'), klaar: (n) => { if (S.cache.twitch) Object.assign(S.cache.twitch, n); stage.onChange(); } });
function stagePage() {
  const snel = (cls) => snelbalk({ S, PHONE, doe, hub, stream: cls }), beeld = () => beeldKaart({ S, hub, PHONE, zet: (aan) => { set.beeldAan = aan; save('settings'); } });
  if (!onAir() && !panesOn && !stage.open()) {
    const t = setInterval(() => onAir() && refresh('live'), 5000); stage.onChange = () => { shareStage(); if (onAir()) refresh('live'); }; cleanup = () => { clearInterval(t); stage.onChange = shareStage; };
    return { tools: PHONE ? [] : [h('button.pill', { onclick: linksSheet }, icon('plugs'), 'Koppelingen')], body: stageRest(beeld(), snel('st')) };
  }
  const share = PHONE && liveTab !== 'shares' ? { box: h('div') } : sharePane(), num = () => h('span.num'), v = { dot: h('span.dot'), st: h('b'), up: h('span.dim.num'), what: h('div.dim.cut'), n: h('div.big'), tw: num(), yt: num(), open: h('span.tag'), ytAt: h('button.vs', { onclick: () => !PHONE && !stLinks().yt?.on && linksSheet() }) };
  const chatNone = h('div.empty', {}, icon('chat-circle-dots'), h('b', {}, 'Nog geen berichten'), h('div', {}, 'Zodra er iemand iets zegt, zie je het hier.')), alertNone = h('div.empty', {}, icon('bell'), h('b', {}, 'Nog geen alerts'), h('div', {}, 'Volgers, subs, bits, raids en kanaalpunten komen hier binnen.'));
  let shown = null; const mark = (ic, c) => h('i', { style: 'color:' + c }, icon(ic));
  v.twAt = h('span.vs', {}, mark('twitch-logo', '#a970ff'), v.tw); v.ytAt.append(mark('youtube-logo', '#ff4e45'), v.yt);
  const paint = () => {
    const t = tw(), y = ytLive(), on = !!t.live || !!y, all = (t.live ? t.viewers || 0 : 0) + (y?.viewers || 0), yl = stLinks().yt;
    v.dot.className = 'dot' + (on ? ' live' : ''); v.dot.style.setProperty('--c', on ? '#ff3b5c' : '#8d8791'); v.st.textContent = on ? 'Live' : 'Offline'; v.up.textContent = t.live ? span(upMs(t) / 6e4) : ''; v.what.textContent = on ? [t.title && bare(t.title), t.game].filter(Boolean).join(', ') : 'Je kijkers komen hier zodra je live bent';
    if (on ? all !== shown : shown !== '-') { if (on) { v.n.replaceChildren(); countUp(v.n, all, nf, 600); shown = all; } else { v.n.textContent = '0'; shown = '-'; } }
    v.tw.textContent = t.live ? nf(t.viewers || 0) : 'uit'; v.yt.textContent = y ? (y.viewers == null ? 'live' : nf(y.viewers)) : yl?.on ? (yl.state === 'fout' ? 'fout' : 'uit') : PHONE ? 'uit' : 'koppelen'; v.ytAt.title = yl?.why || 'YouTube'; const n = stage.open(); v.open.textContent = n; v.open.hidden = !n; if (old) old.hidden = !stale();
  };
  const old = PHONE && h('div.row.boardhint', {}, icon('warning'), h('span.grow', {}, 'Je pc stuurt niets door. Staat de hub daar open? De Twitch-chat werkt wel.'));
  const pane = (cls, title, kids, ...tools) => h('div.card.pan.pop.' + cls, {}, h('div.row.panh', {}, h('h3.grow', {}, title), ...tools), kids), rb = (ic, l, f) => h('button.rb.sm', { title: l, 'aria-label': l, onclick: f }, icon(ic));
  const panes = {
    chat: () => pane('pan-chat', 'Chat', stage.chatPane(chatNone)), alerts: () => pane('pan-al', ['Alerts', v.open], stage.alertPane(alertNone), rb('trash', 'Lijst leegmaken', () => { const back = stage.alerts; stage.clear(); render(undefined, false); toast('Alerts leeggemaakt', { label: 'Terug', run: () => { stage.alerts = [...stage.alerts, ...back].slice(0, 60); stage.keep(); refresh('live'); } }); })),
    shares: () => pane('pan-sa', 'Video shares', share.box, ...(PHONE ? [] : [rb('arrow-clockwise', 'Opnieuw laden', () => share.load()), rb('arrow-up-right', 'Openen in eigen browser', () => share.out()), rb('door-open', 'Uitloggen bij Sound Alerts', () => share.forget())])),
  };
  const top = h('div.card.mag.pop.strm', {}, h('div.grow', {}, h('div.row', {}, v.dot, v.st, v.up), v.what), h('div.svn', {}, v.n, h('span.dim', {}, 'kijkers')), h('div.svs', {}, v.twAt, v.ytAt), h('button.rb.sm.kpen', { 'aria-label': 'Titel en game aanpassen', title: 'Titel en game aanpassen', onclick: mijnStream }, icon('pencil-simple')));
  const body = h('div.strs', {}, old, PHONE && beeld(), PHONE && top, PHONE && snel('st nu'), PHONE ? [segment([['chat', 'Chat'], ['alerts', 'Alerts'], ['shares', 'Video shares']], liveTab, (x) => { liveTab = x; render(undefined, false); }), panes[liveTab]()] : h('div.spans', {}, h('div.slinks', {}, top, snel('st nu'), h('div.stwee', {}, panes.chat(), panes.alerts())), h('div.srechts', {}, beeld(), panes.shares())));
  stage.onChange = () => { paint(); shareStage(); }; paint(); const tick = setInterval(paint, 5000); if (PHONE) chat.set(set.twitch);
  cleanup = () => { clearInterval(tick); share.stop?.(); stage.onChange = shareStage; if (PHONE) chat.set(''); }; return { tools: [!onAir() && panesOn && h('button.pill', { onclick: () => { panesOn = false; render(undefined, false); } }, icon('arrow-left'), 'Terug'), !PHONE && h('button.pill', { onclick: linksSheet }, icon('plugs'), 'Koppelingen')], body };
}
/** De iPhone krijgt van de pc wat hij zelf niet kan ophalen: YouTube-chat, alerts en de stand van de verbindingen. */
let shareT = null;
function shareStage() {
  if (PHONE || shareT) return; shareT = setTimeout(() => { shareT = null; const on = !!tw().live || !!ytLive(); hub.stage.share({ at: Math.floor(Date.now() / 6e4) * 6e4 * on, links: stage.links, alerts: stage.alerts.slice(0, 40), chat: stage.chat.filter((m) => m.p === 'youtube').slice(-40) }); }, 3000);
}
/** Op de iPhone: wat de pc stuurde naast de eigen Twitch-chat zetten. */
function stageIn() { const s = S.stage; if (!PHONE || !s) return; stage.links = s.links; for (const a of [...(s.alerts || [])].reverse()) stage.alert(a); for (const m of s.chat || []) stage.say(m); stage.onChange(); }
/** Sleutels gaan rechtstreeks naar Windows en komen niet terug op het scherm. */
function linksSheet() {
  const box = h('div.body', { style: 'display:flex;flex-direction:column;gap:.9rem' }), W = { ok: ['Verbonden', '#4fd08a'], wacht: ['Verbinden', '#ffb340'], fout: ['Lukt niet', '#ff5c6c'], uit: ['Niet gekoppeld', '#8d8791'] };
  const step = (n, ...k) => h('div', { style: 'display:flex;gap:.7rem' }, h('span.ic.c-black', { style: 'width:1.6rem;height:1.6rem;font-size:.76rem;font-weight:700' }, n), h('div.grow', { style: 'line-height:1.5' }, ...k));
  const link = (u, l) => h('button.pill.sm', { onclick: () => web(u) }, l, icon('arrow-up-right'));
  const part = (k, ic, c, name, why, steps) => {
    const s = stage.links?.[k] || {}, [w, col] = W[s.state] || W.uit, inp = h('input.in', { type: 'password', autocomplete: 'off', placeholder: 'Plak hier je sleutel', 'aria-label': 'Sleutel voor ' + name }), ok = async () => { try { stage.links = await hub.stage.link(k, inp.value); inp.value = ''; draw(); } catch (e) { toast(plain(e)); } }; inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    return h('div.card', { style: 'flex:none', 'data-link': k }, h('div.row', {}, h('span.ic.c-' + c, {}, icon(ic)), h('div.grow', {}, h('div', { style: 'font-weight:620' }, name), h('div.dim', { style: 'font-size:.8rem' }, s.why || why)), h('span.tag', {}, h('span.dot', { style: '--c:' + col }), w)),
      s.on && s.state !== 'fout' ? h('div', { style: 'margin-top:.7rem' }, h('button.pill.sm', { onclick: async () => { stage.links = await hub.stage.unlink(k); draw(); } }, 'Ontkoppelen')) : h('div', { style: 'display:flex;flex-direction:column;gap:.6rem;margin-top:.9rem' }, ...steps.map((x, i) => step(i + 1, ...x)), h('div.row', {}, inp, h('button.pill.w', { onclick: ok }, 'Koppelen'))));
  };
  // YouTube gaat met hetzelfde Google-project als je mail: geen sleutel maken of plakken.
  const ytPart = () => {
    const s = stage.links?.yt || {}, [w, col] = W[s.state] || W.uit, go = async () => { try { await hub.stage.youtube(); toast('Ga verder in je browser'); } catch (e) { toast(plain(e)); } };
    return h('div.card', { style: 'flex:none', 'data-link': 'yt' }, h('div.row', {}, h('span.ic.c-red', {}, icon('youtube-logo')), h('div.grow', {}, h('div', { style: 'font-weight:620' }, 'YouTube'), h('div.dim', { style: 'font-size:.8rem' }, s.why || (s.state === 'ok' ? 'Je live kijkers en chat van YouTube' : 'Je live kijkers en chat. Geen sleutel nodig.'))), h('span.tag', {}, h('span.dot', { style: '--c:' + col }), w)),
      s.off && h('div', { style: 'display:flex;flex-direction:column;gap:.6rem;margin-top:.9rem' }, step(1, h('button.pill.w.sm', { onclick: () => hub.stage.ytOn() }, 'YouTube aanzetten bij Google', icon('arrow-up-right'))), step(2, 'Klik daar op ', h('b', {}, 'Inschakelen'), ' en kom terug. Binnen een minuut springt dit vanzelf op verbonden.')),
      s.on ? h('div', { style: 'margin-top:.7rem' }, h('button.pill.sm', { onclick: async () => { stage.links = await hub.stage.unlink('yt'); draw(); } }, 'Ontkoppelen'))
        : !mail.on ? h('div', { style: 'margin-top:.9rem' }, h('div.dim', { style: 'margin-bottom:.6rem' }, 'Koppel eerst je Gmail. YouTube gebruikt daarna dezelfde toegang tot Google.'), h('button.pill.w', { onclick: linkMail }, 'Gmail koppelen'))
          : h('div', { style: 'display:flex;flex-direction:column;gap:.6rem;margin-top:.9rem' }, step(1, h('button.pill.w.sm', { onclick: go }, icon('youtube-logo'), 'Koppel YouTube')), step(2, 'Kies in je browser je account en geef toestemming. Google waarschuwt dat de app niet is geverifieerd, dat is je eigen hub: kies ', h('b', {}, 'Geavanceerd'), ' en ga door.')));
  };
  let was = ''; const draw = (force = true) => {
    const now = JSON.stringify([stage.links, linked]); if (!force && (now === was || box.contains(document.activeElement) && document.activeElement.value)) return; was = now; const t = stage.links?.tw || {}, full = linked && t.points !== false;
    box.replaceChildren(h('div.card', { style: 'flex:none', 'data-link': 'tw' }, h('div.row', {}, h('span.ic.c-purple', {}, icon('twitch-logo')), h('div.grow', {}, h('div', { style: 'font-weight:620' }, 'Twitch'), h('div.dim', { style: 'font-size:.8rem' }, !linked ? 'Chat, subs, bits en raids werken al. Koppel voor volgers en kanaalpunten.' : full ? 'Chat, volgers, subs, bits, raids en kanaalpunten' : 'Alles werkt, behalve kanaalpunten. Koppel één keer opnieuw, dan mag de hub die ook lezen.')), full ? h('span.tag', {}, h('span.dot', { style: '--c:' + (W[t.state] || W.uit)[1] }), (W[t.state] || W.uit)[0]) : h('button.pill.w', { onclick: linkTwitch }, linked ? 'Opnieuw koppelen' : 'Koppelen'))),
      part('se', 'chat-circle-dots', 'blue', 'StreamElements', 'YouTube-chat en donaties erbij', [[link('https://streamelements.com/dashboard/account/channels', 'Open StreamElements')], ['Zet ', h('b', {}, 'Show secrets'), ' aan bij je kanaal en kopieer de ', h('b', {}, 'JWT Token'), '. Doe dit niet als je live bent met je scherm in beeld.'], ['Plak hem hieronder. Laat hem aan niemand zien, ook niet aan Claude.']]),
      ytPart(),
      h('div.dim', { style: 'font-size:.8rem;line-height:1.5' }, 'Je sleutels staan versleuteld op deze pc, buiten Claude Docs. TikTok heeft geen officiële koppeling voor je chat en kijkers, dus die ontbreekt hier.'));
  };
  draw(); layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Koppelingen' }, h('header', {}, 'Koppelingen', h('button.rb', { onclick: closeLayer, 'aria-label': 'Sluiten' }, icon('x'))), box, h('footer', {}, h('button.pill.w', { onclick: closeLayer }, 'Klaar'))));
  const t = setInterval(() => (box.isConnected ? draw(false) : clearInterval(t)), 500);
}
/* ---------- voorbeelden ---------- */
const last = (p) => p.versions.at(-1), taskFor = (p) => S.tasks.find((t) => t.id === p.task), hidP = (p) => !p.versions?.length || hid(taskFor(p));
const toJudge = () => S.previews.filter((p) => !hidP(p) && last(p).state === 'wacht'), previewsOf = (id) => S.previews.filter((p) => p.task === id && !hidP(p));
const JUDGED = { wacht: ['Wacht op jou', 'jij'], ja: ['Goedgekeurd', 'klaar'], nee: ['Afgekeurd', 'nee'] }, MEDIA = { image: 'image', video: 'play', audio: 'file-audio', model: 'cube' };
const judged = (v, old) => h('span.tag', { class: 'st-' + (old && v.state === 'wacht' ? 'pauze' : JUDGED[v.state][1]) }, h('span.dot'), old && v.state === 'wacht' ? 'Vervangen' : JUDGED[v.state][0]);
const previewTag = (t) => { const l = previewsOf(t.id); if (!l.length) return null; const p = l.find((x) => last(x).state === 'wacht') || l[0]; return h('button.tag.ptag', { class: last(p).state === 'wacht' ? 'wait' : '', onclick: (e) => { e.stopPropagation(); openPreview(p.id); } }, icon('image'), last(p).state === 'wacht' ? 'Bekijk' : l.length > 1 ? l.length : 'Voorbeeld'); };
const hoog = (m) => (m.videoHeight || m.naturalHeight || 0) > (m.videoWidth || m.naturalWidth || 0) * 1.05;
/** Plaatje voor op een kaart. Zonder klein plaatje een pictogram. */
function thumb(f) {
  const el = h('div.thumb', { class: 'k-' + f.kind }, icon(MEDIA[f.kind] || 'file')), id = f.thumb || (f.kind === 'image' ? f.id : '');
  if (id) hub.media(id).then((src) => el.prepend(h('img', { src, alt: '', draggable: false, onload: (e) => { el.classList.add('has'); if (hoog(e.target)) { el.classList.add('staand'); el.prepend(h('img.waas', { src, alt: '', draggable: false })); } e.target.classList.add('in'); }, onerror: (e) => e.target.remove() }))).catch(() => {}); return el;
}
const previewLine = (p) => h('button.task', { onclick: () => { closeLayer(); openPreview(p.id); } }, h('div.mini', {}, thumb(last(p).files[0])), h('div.grow.cut', { style: 'font-weight:600' }, p.title), judged(last(p)));
function voorbeelden() {
  const l = S.previews.filter((p) => !hidP(p)), wait = l.filter((p) => last(p).state === 'wacht'), rest = l.filter((p) => last(p).state !== 'wacht'); let d = 0;
  const card = (p) => { const v = last(p), t = taskFor(p); return h('button.card.lift.pop.prev', { style: `--d:${Math.min(d++, 10)}`, onclick: () => openPreview(p.id) }, thumb(v.files[0]), v.files.length > 1 && h('span.tag.many', {}, v.files.length),
    h('div.pin', {}, h('div.row', {}, h('b.grow.cut', {}, p.title), judged(v)), h('div.dim.cut', { style: 'font-size:.78rem' }, [p.versions.length > 1 && `Versie ${v.id.slice(1)}`, t?.title, ago(v.at)].filter(Boolean).join(' · ')), v.state === 'nee' && v.comment && h('div.cut', { style: 'font-size:.8rem;margin-top:.15rem' }, `“${v.comment}”`))); };
  const grid = (x) => h('div.grid.g3', {}, x.map(card));
  const bel = PHONE && !hub.push.on() && !hub.push.why() && h('div.card.pop', { style: 'display:flex;align-items:center;gap:.9rem;margin-bottom:.8rem' }, h('span.ic.c-purple', {}, icon('bell')), h('div.grow', {}, h('b', {}, 'Hoor het meteen'), h('div.dim', { style: 'font-size:.78rem' }, 'Een melding zodra er iets klaarstaat')), h('button.pill.w', { onclick: async () => { try { await hub.push.start(); toast('Meldingen staan aan'); render(undefined, false); } catch (e) { toast(e.message); } } }, 'Aanzetten'));
  const claude = claudeBlok({ S, hub, web, mic: micFor, plain, opnieuw: () => refresh('voorbeelden') });
  return { body: !l.length ? [claude, bel, h('div.card', { style: 'min-height:22rem' }, empty('image', 'Nog geen voorbeelden', 'Vraag Claude om iets te maken. Het resultaat komt hier te staan, zodat je het kunt goedkeuren of afkeuren.'))]
    : [claude, bel, h('div.sec', {}, 'Wacht op jou', h('span.faint', {}, wait.length)), wait.length ? grid(wait) : h('div.dim', { style: 'padding:.4rem 0 1rem' }, 'Je hebt alles beoordeeld.'), rest.length > 0 && h('div.sec', {}, 'Beoordeeld', h('span.faint', {}, rest.length)), rest.length > 0 && grid(rest)] };
}
/** Nieuwe versies melden die binnenkomen terwijl de hub open is. */
function newPreviews(now) {
  const old = new Set(S.previews.flatMap((p) => p.versions.map((v) => p.id + v.id))), l = now.filter((p) => p.versions?.length && !hidP(p) && last(p).state === 'wacht' && !old.has(p.id + last(p).id)); if (!l.length) return;
  const t = l.length > 1 ? `${l.length} nieuwe voorbeelden` : `${l[0].versions.length > 1 ? 'Nieuwe versie' : 'Nieuw voorbeeld'}: ${l[0].title}`; toast(t, { label: 'Bekijk', run: () => (l.length > 1 ? go('voorbeelden') : openPreview(l[0].id)) }); hub.notify('Claude heeft iets klaarstaan', t, l.length > 1 ? 'voorbeelden' : `voorbeelden/${l[0].id}`);
}
function openPreview(id) {
  const get = () => S.previews.find((p) => p.id === id); if (!get()) return toast('Dit voorbeeld is er niet meer');
  let vid = last(get()).id, fi = 0, no = false, draft = '', turn = 0, slides = [], goal = null, raf = 0; const track = h('div.track', { tabindex: '-1' }), strip = h('div.strip2'), side = h('div.body'), foot = h('footer'), re = () => refresh('voorbeelden', 'taken', 'overzicht', 'nexkern');
  const count = h('span.count'), back = h('button.vnav.l', { 'aria-label': 'Vorige', onclick: () => pick(fi - 1) }, icon('caret-left')), next = h('button.vnav.r', { 'aria-label': 'Volgende', onclick: () => pick(fi + 1) }, icon('caret-right')), view = h('div.view', {}, track, back, next, count);
  const ver = () => get()?.versions.find((v) => v.id === vid);
  /** Alle bestanden naast elkaar in één rij, zodat je er met je vinger doorheen veegt. Alleen wat in de buurt is wordt geladen. */
  function draw() {
    turn++; view.closest('.look')?.classList.remove('staand'); for (const s of slides) s.stop?.(); const f = ver().files; fi = 0; goal = null;
    slides = f.map((x) => ({ f: x, el: h('div.stage', { class: 'k-' + x.kind }) })); track.replaceChildren(...slides.map((s) => s.el)); track.scrollLeft = 0;
    strip.replaceChildren(...(f.length > 1 ? f.map((x, i) => h('button.mini', { 'aria-label': x.name || `Bestand ${i + 1}`, onclick: () => pick(i) }, thumb(x))) : [])); strip.hidden = f.length < 2; at(0);
  }
  /** Dit bestand is nu in beeld. */
  function at(i) {
    const was = slides[fi]; if (i !== fi && was) { was.el.classList.remove('zoom'); was.el.querySelector('video,audio')?.pause(); if (was.stop) { was.stop(); was.stop = was.on = null; } } fi = i;
    [...strip.children].forEach((b, k) => b.classList.toggle('on', k === i)); const b = strip.children[i]; if (b) strip.scrollTo({ left: b.offsetLeft - strip.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: reduced.matches ? 'auto' : 'smooth' });
    count.textContent = `${i + 1} van ${slides.length}`; count.hidden = slides.length < 2; back.hidden = i < 1; next.hidden = i > slides.length - 2; for (const k of [i, i + 1, i - 1]) if (slides[k]) fill(slides[k], k === i);
    for (const [k, o] of slides.entries()) if (Math.abs(k - i) > 3 && o.up && o.f.kind !== 'model') { o.up = false; o.el.replaceChildren(); } // grote foto's niet allemaal in het geheugen houden
  }
  function pick(i) { if (!slides[i] || i === fi) return; const near = Math.abs(i - fi) === 1 && !reduced.matches; goal = i; at(i); track.scrollTo({ left: i * track.clientWidth, behavior: near ? 'smooth' : 'instant' }); }
  track.addEventListener('touchstart', () => (goal = null), { passive: true }); track.addEventListener('wheel', () => (goal = null), { passive: true });
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const w = track.clientWidth; if (!w) return; if (goal != null) { if (Math.abs(track.scrollLeft - goal * w) < 2) goal = null; return; } const i = Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / w))); if (i !== fi) at(i); }); }, { passive: true });
  let wide = 0; new ResizeObserver(() => { const w = track.clientWidth; if (w && w !== wide) { wide = w; track.scrollTo({ left: fi * w, behavior: 'instant' }); } }).observe(track);
  /** Een verticaal beeld krijgt op de iPhone zoveel mogelijk van het scherm. */
  const staand = (m) => { if (hoog(m)) view.closest('.look')?.classList.add('staand'); };
  async function fill(s, now) {
    const { f, el } = s, my = turn, here = () => my === turn && el.isConnected;
    // Een 3D-model is zwaar en wil zelf slepen. Op de iPhone begint het daarom pas na een tik, zodat vegen gewoon werkt.
    if (f.kind === 'model') {
      if (s.on) return; const still = !now || PHONE; if (still) { if (!s.up) { s.up = true; poster(s); } return; } return spin(s);
    }
    if (s.up) return; s.up = true; el.replaceChildren(h('div.empty', {}, icon(MEDIA[f.kind]), h('div', {}, 'Laden')));
    try {
      const src = await hub.media(f.id); if (!here()) return;
      if (f.kind === 'video') el.replaceChildren(h('video', { src, controls: true, playsInline: true, loop: true, preload: 'metadata', onloadedmetadata: (e) => staand(e.target) }));
      else if (f.kind === 'audio') el.replaceChildren(h('div.empty', {}, icon('file-audio'), h('b', {}, f.name || 'Geluid'), h('audio', { src, controls: true })));
      else { const im = h('img', { src, alt: get()?.title || '', draggable: false }); await im.decode().catch(() => {}); if (!here() || !s.up) return; el.replaceChildren(im); staand(im); im.onclick = (e) => { const r = im.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height; el.classList.toggle('zoom'); if (el.classList.contains('zoom')) { el.scrollLeft = x * el.scrollWidth - el.clientWidth / 2; el.scrollTop = y * el.scrollHeight - el.clientHeight / 2; } }; }
    } catch (e) { s.up = false; if (here()) broken(s, e, () => fill(s, true)); }
  }
  const broken = (s, e, again) => s.el.replaceChildren(empty('warning', 'Laden lukte niet', /inlog|Log eerst/i.test(e.message) ? plain(e) : 'Kijk of je internet hebt en probeer het opnieuw.'), h('button.pill.w.again', { onclick: again }, 'Opnieuw'));
  function poster(s) { const p = thumb(s.f); p.classList.add('post'); s.el.classList.remove('spin'); s.el.replaceChildren(p, h('button.pill.w.again', { onclick: () => spin(s) }, icon('cube'), 'Bekijk in 3D')); }
  async function spin(s) {
    const my = turn; if (s.on) return; s.on = {}; const key = s.on, ok = () => my === turn && s.on === key && s.el.isConnected; s.el.replaceChildren(h('div.empty', {}, icon('cube'), h('div', {}, 'Laden')));
    s.stop = () => { s.up = true; poster(s); };
    try {
      const src = await hub.media(s.f.id), { showModel } = await import('./model.js'); if (!ok()) return; const box = h('div.m3');
      s.el.classList.add('spin'); s.el.replaceChildren(box, h('div.hint', {}, PHONE ? 'Sleep om te draaien, knijp om te zoomen' : 'Sleep om te draaien, scroll om te zoomen'), ...[PHONE && h('button.pill.sm.done3', { onclick: () => { s.stop?.(); s.stop = s.on = null; } }, icon('x'), 'Klaar')].filter(Boolean));
      const end = await showModel(box, src, reduced.matches); if (!ok()) return end(); s.stop = () => { end(); poster(s); };
    } catch (e) { if (ok()) { s.stop = s.on = null; broken(s, e, () => spin(s)); } }
  }
  async function tell() {
    const p = get(), v = ver(), t = taskFor(p); try {
      await hub.wens({ op: 'send', text: `Oordeel over een voorbeeld in de hub. Voorbeeld "${p.title}" (id ${p.id}), versie ${v.id.slice(1)}: ${v.state === 'ja' ? 'GOEDGEKEURD' : 'AFGEKEURD'}.${v.comment ? `\nOpmerking: ${v.comment}` : ''}${t ? `\nTaak: ${t.title} (id ${t.id})` : ''}\n${v.state === 'ja' ? 'Dit geldt alleen voor dit voorbeeld. Ga verder met het werk waar het bij hoort.' : 'Maak een nieuwe versie bij hetzelfde voorbeeld. Zie de notitie over voorbeelden in het projectgeheugen.'}` });
      const now = ver(); if (now) { now.told = true; save('previews'); } if (side.isConnected) paint(); return true;
    } catch (e) { return /Koppel Claude/.test(e.message) ? 'los' : plain(e); }
  }
  async function judge(state) {
    await heard(); const v = ver(); if (!v) return closeLayer(); Object.assign(v, { state, comment: draft.trim(), decidedAt: Date.now(), told: false }); no = false; save('previews'); re(); paint();
    const zelf = taskFor(get() || {}); if (state === 'ja' && zelf?.claude && !zelf.done) { put('tasks', zelf.id, { done: true }); save('tasks'); re(); }
    const r = await tell(), t = taskFor(get() || {}), name = state === 'ja' ? 'Goedgekeurd' : 'Afgekeurd';
    if (r !== true) return toast(r === 'los' ? `${name} en bewaard. Claude is nog niet gekoppeld.` : `${name} en bewaard. ${r}`, r === 'los' && { label: 'Koppelen', run: linkClaude });
    toast(state === 'ja' ? (zelf?.claude ? 'Goedgekeurd, en de taak is van je lijst' : 'Goedgekeurd, Claude weet het') : 'Afgekeurd, Claude maakt een nieuwe versie', state === 'ja' && t && !t.done && { label: 'Taak afvinken', run: () => { put('tasks', t.id, { done: true }); save('tasks'); re(); } });
  }
  function paint() {
    const p = get(), v = ver(); if (!v) return closeLayer(); const newest = last(p).id === vid, t = taskFor(p);
    const pick = h('select.in', { 'aria-label': 'Hoort bij taak', onchange: (e) => { get().task = e.target.value; save('previews'); re(); } }, h('option', { value: '' }, 'Geen taak'), S.tasks.filter((x) => !hid(x) && (!x.done || x.id === p.task)).map((x) => h('option', { value: x.id }, x.title))); pick.value = t ? p.task : '';
    const box = h('textarea.in', { rows: 3, placeholder: no ? 'Wat moet er anders?' : 'Bijvoorbeeld je keuze, of wat er anders moet', 'aria-label': 'Opmerking voor Claude', oninput: () => (draft = box.value) }); box.value = draft;
    side.replaceChildren(...[
      p.versions.length > 1 && h('div.f', {}, h('label', {}, 'Versie'), h('div.opts', {}, [...p.versions].reverse().map((x) => h('button', { class: x.id === vid ? 'on' : '', onclick: () => { vid = x.id; no = false; draft = ''; paint(); draw(); } }, x.id.slice(1))))),
      h('div.row', {}, judged(v, !newest), h('span.dim', { style: 'font-size:.78rem' }, ago(v.at))),
      v.note && h('div.f', {}, h('label', {}, 'Van Claude'), h('div.sel', { style: 'white-space:pre-wrap;line-height:1.5' }, v.note)),
      v.state !== 'wacht' && v.comment && h('div.f', {}, h('label', {}, 'Jouw opmerking'), h('div.sel', { style: 'white-space:pre-wrap;line-height:1.5' }, v.comment)),
      (no || (v.state === 'wacht' && newest)) && h('div.f', {}, h('label', {}, 'Opmerking (mag leeg blijven)'), h('div.saybox.klein', {}, box, canHear && micFor(box, () => (draft = box.value)))),
      h('div.f', {}, h('label', {}, 'Hoort bij taak'), pick),
      v.state !== 'wacht' && newest && !v.told && h('div.card', {}, h('div.dim', { style: 'font-size:.82rem;margin-bottom:.6rem' }, 'Claude heeft dit oordeel nog niet binnen.'), h('button.pill.sm', { onclick: async (e) => { const b = e.currentTarget; b.disabled = true; const r = await tell(); b.disabled = false; if (r === 'los') linkClaude(); else toast(r === true ? 'Claude weet het' : r); } }, icon('sparkle'), 'Stuur naar Claude')),
    ].filter(Boolean));
    foot.replaceChildren(...[...(!newest ? [h('button.pill.w', { onclick: () => { vid = last(get()).id; paint(); draw(); } }, 'Naar de nieuwste versie')] : no ? [h('button.pill.w.bad', { onclick: () => judge('nee') }, icon('x'), 'Afkeuren'), h('button.pill', { onclick: () => { no = false; paint(); } }, 'Terug')]
      : [v.state !== 'ja' && h('button.pill.w.good', { onclick: () => { if (v.state !== 'wacht') draft = ''; judge('ja'); } }, icon('check'), 'Goedkeuren'), h('button.pill', { onclick: () => { no = true; draft ||= v.comment || ''; paint(); side.querySelector('textarea').focus(); } }, icon('x'), v.state === 'nee' ? 'Aanpassen' : 'Afkeuren')]), h('span.grow'), !no && h('button.rb', { 'aria-label': 'Voorbeeld verwijderen', title: 'Verwijderen', onclick: () => { closeLayer(); drop('previews', get(), 'Voorbeeld', 'voorbeelden', 'taken'); } }, icon('trash'))].filter(Boolean));
  }
  layer(h('div.sheet.look', { role: 'dialog', 'aria-label': get().title, onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !/INPUT|TEXTAREA|SELECT|VIDEO|AUDIO/.test(e.target.tagName)) { e.preventDefault(); pick(fi + d); } }, tabindex: '-1' }, h('div.lside', {}, h('header', {}, h('span', {}, get().title), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), side, foot), h('div.lmain', {}, view, strip))); paint(); draw(); $('.sheet.look').focus({ preventScroll: true });
}
/* ---------- geld ---------- */
const eur = (c) => (c < 0 ? '-' : '') + '€\u00a0' + (Math.abs(c) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), eur0 = (c) => (Math.round(c / 100) < 0 ? '-' : '') + '€\u00a0' + nf(Math.abs(c / 100));
const monthNL = (ym, o = { month: 'long', year: 'numeric' }) => new Date(ym + '-01T00:00').toLocaleDateString('nl-NL', o), PIE = ['#ff8a5c', '#ffb340', '#a97bff', '#5aa7ff', '#4fd08a', '#ff5f8f'];
let mMonth = null, mAll = false;
const reMoney = () => { save('money'); refresh('geld', 'nexkern'); };
function editMoney(r, book, kind = 'uit') {
  const isNew = !r?.id, was = isNew ? null : S.money.find((x) => x.id === r.id), b = r?.book || book, C = CATS[b];
  const v0 = { amount: r?.amount == null ? '' : typeof r.amount === 'number' ? (r.amount / 100).toFixed(2).replace('.', ',') : r.amount, kind: r?.kind || kind, title: r?.title || '', catIn: r?.catIn || (r?.kind === 'in' && r.cat) || C.in[0], catUit: r?.catUit || (r?.kind === 'uit' && r.cat) || C.uit[0], date: r?.date || TODAY(), monthly: !!r?.monthly, until: r?.until || '', open: !!r?.open };
  const saldo = v0.kind === 'saldo', yes = [[false, 'Nee'], [true, 'Ja']];
  sheet({ title: saldo ? 'Rekening of spaarpot' : isNew ? 'Bedrag toevoegen' : 'Bedrag', value: v0, fields: saldo ? [{ key: 'amount', label: 'Saldo in euro', ph: '0,00' }, { key: 'title', label: 'Naam', ph: 'Bijvoorbeeld: betaalrekening' }, { key: 'date', label: 'Stand van', kind: 'date' }]
    : [{ key: 'amount', label: 'Bedrag in euro', ph: '0,00' }, { key: 'kind', label: 'Soort', kind: 'opts', options: [['uit', 'Uit'], ['in', 'Binnen']] }, { key: 'catIn', label: 'Categorie', kind: 'opts', options: C.in.map((c) => [c, c]), when: (v) => v.kind === 'in' }, { key: 'catUit', label: 'Categorie', kind: 'opts', options: C.uit.map((c) => [c, c]), when: (v) => v.kind === 'uit' }, { key: 'title', label: 'Omschrijving', ph: 'Mag leeg blijven' }, { key: 'date', label: 'Datum', kind: 'date' }, { key: 'monthly', label: 'Elke maand', kind: 'opts', options: yes }, { key: 'until', label: 'Tot en met, leeg is doorlopend', kind: 'date', when: (v) => v.monthly }, ...(b === 'nexkern' ? [{ key: 'open', label: 'Nog niet betaald', kind: 'opts', options: yes, when: (v) => v.kind === 'in' && !v.monthly }] : [])],
    save: (v) => {
      let n = cents(v.amount); if (n == null || (!saldo && !n)) { toast('Vul een bedrag in, bijvoorbeeld 12,50'); return editMoney({ ...v, id: r?.id, book: b }); } if (!saldo) n = Math.abs(n);
      const cat = v.kind === 'in' ? v.catIn : v.catUit, x = saldo ? { book: b, kind: 'saldo', amount: n, title: v.title.trim() || 'Rekening', date: v.date || TODAY() } : { book: b, kind: v.kind, amount: n, cat, title: v.title.trim(), date: v.date || TODAY(), monthly: v.monthly, until: v.monthly ? v.until : '', open: v.kind === 'in' && !v.monthly && v.open };
      put('money', r?.id || uid(), x); if (!saldo && !x.monthly) mMonth = x.date.slice(0, 7); reMoney(); toast(isNew ? 'Toegevoegd' : 'Opgeslagen');
    }, remove: was ? () => { const at = S.money.indexOf(was); if (at < 0) return; S.money.splice(at, 1); reMoney(); toast(was.monthly ? 'Weg uit alle maanden' : 'Verwijderd', { label: 'Ongedaan maken', run: () => { S.money.splice(at, 0, was); reMoney(); } }); } : null });
}
/** Een bestand van je bank, Twitch of YouTube. Je ziet eerst wat erin staat. */
async function loadMoney(book) {
  let r; try { const text = await hub.pickCsv('Kies een CSV-export van je bank'); if (!text) return; r = readBank(text, book); } catch (e) { return toast(plain(e)); }
  const have = new Set(S.money.map((x) => x.id)), fresh = r.items.filter((x) => !have.has(x.id)), s = sums(fresh), dates = r.items.map((x) => x.date).sort(), d = (x) => dateNL(x + 'T00:00', { day: 'numeric', month: 'short', year: 'numeric' }), one = (l, n) => h('div.set', {}, h('span.grow.dim', {}, l), h('b.num', {}, n));
  layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Bestand inladen' }, h('header', {}, 'Klopt dit?', h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', {}, h('div', {}, one('Komt bij', book === 'prive' ? 'Privé' : 'Nexkern'), one('Periode', `${d(dates[0])} tot ${d(dates.at(-1))}`), one('Nieuwe regels', nf(fresh.length)), fresh.length < r.items.length && one('Had je al', nf(r.items.length - fresh.length)), r.skipped > 0 && one('Overgeslagen', nf(r.skipped)), one('Binnen', eur(s.in)), one('Uit', eur(s.uit))), h('div.dim', { style: 'font-size:.8rem' }, 'De categorie is een gok op basis van de naam. Tik later op een regel om hem aan te passen. Overboekingen tussen je eigen rekeningen tellen mee tot je ze weghaalt.')),
    h('footer', {}, h('button.pill.w', { disabled: !fresh.length, onclick: () => { closeLayer(); S.money.push(...fresh); mMonth = fresh.map((x) => x.date).sort().at(-1).slice(0, 7); reMoney(); const ids = new Set(fresh.map((x) => x.id)); toast(`${nf(fresh.length)} regels toegevoegd`, { label: 'Ongedaan maken', run: () => { S.money = S.money.filter((x) => !ids.has(x.id)); reMoney(); } }); } }, fresh.length ? 'Toevoegen' : 'Je had alles al'), h('button.pill', { onclick: closeLayer }, 'Annuleren'))));
}
/** Eén boek per keer. Privé en Nexkern worden nergens bij elkaar opgeteld. */
function moneyBody(book) {
  const now = TODAY().slice(0, 7); mMonth ??= now; const L = S.money.filter((x) => x.book === book), l = monthOf(L, book, mMonth), s = sums(l), prev = sums(monthOf(L, book, shiftMonth(mMonth, -1))), pots = L.filter((x) => x.kind === 'saldo'), re = (v) => { mMonth = v; mAll = false; render(undefined, false); };
  const bills = L.filter((x) => x.open).sort((a, b) => a.date.localeCompare(b.date)), year = mMonth.slice(0, 4), yr = [...Array(12)].flatMap((_, i) => monthOf(L, book, `${year}-${pad(i + 1)}`)), src = byCat(yr, 'in'), out = byCat(l, 'uit');
  const step = h('div.row', { style: 'margin-bottom:.75rem' }, h('button.rb', { 'aria-label': 'Vorige maand', onclick: () => re(shiftMonth(mMonth, -1)) }, icon('caret-left')), h('b', { style: `font-size:1.05rem;min-width:${PHONE ? 7.9 : 9.5}rem;text-align:center` }, monthNL(mMonth)), h('button.rb', { 'aria-label': 'Volgende maand', onclick: () => re(shiftMonth(mMonth, 1)) }, icon('caret-right')), mMonth !== now && h('button.pill.sm', { onclick: () => re(now) }, 'Deze maand'), h('span.grow'), h('button.pill.sm', { onclick: () => loadMoney(book) }, icon('receipt'), PHONE ? 'Bestand' : 'Bestand inladen'));
  const vs = (a, b) => (b ? `vorige maand ${eur0(b)}` : 'deze maand');
  const row = (r, i) => h('button.task.rise', { style: `--d:${Math.min(i, 14)}`, onclick: () => editMoney(L.find((x) => x.id === r.id)) }, h('span.ic', { class: r.kind === 'in' ? 'c-green' : 'c-black' }, icon(r.monthly ? 'arrow-clockwise' : r.kind === 'in' ? 'plus' : 'minus')), h('div.grow', {}, h('div.cut', { style: 'font-weight:600' }, r.title || r.cat), h('div.dim.cut', { style: 'font-size:.76rem' }, [dateNL(r.date + 'T00:00'), r.title && r.cat, r.monthly && 'elke maand', r.open && 'nog niet betaald'].filter(Boolean).join(', '))), h('b.num', { style: r.kind === 'in' ? 'color:#7be3a4' : '' }, (r.kind === 'in' ? '+' : '-') + eur(r.amount)));
  const ser = months(L, book, mMonth > now ? mMonth : now), mx = Math.max(1, ...ser.flatMap((m) => [m.in, m.uit]));
  const bars = h('div.mbars', {}, ser.map((m, i) => h('button', { class: m.ym === mMonth ? 'on' : '', title: `${monthNL(m.ym)}: ${eur0(m.in)} binnen, ${eur0(m.uit)} uit`, 'aria-label': `${monthNL(m.ym)}: ${eur0(m.in)} binnen, ${eur0(m.uit)} uit`, onclick: () => re(m.ym) }, h('span', {}, h('i', { style: `--d:${i};height:${(m.in / mx) * 100}%;background:#4fd08a` }), h('i', { style: `--d:${i};height:${(m.uit / mx) * 100}%;background:#ff8a5c` })), h('small', {}, monthNL(m.ym, { month: 'short' }).replace('.', '')))));
  const legend = (parts, tot) => h('div.grow', { style: 'display:flex;flex-direction:column;gap:.5rem;font-size:.8rem' }, parts.map(([c, v, k]) => h('div.row', {}, h('span.dot', { style: `--c:${k}` }), h('span.grow.cut', {}, c), h('b.num', {}, eur0(v)))));
  const pie = [...out.slice(0, 5), ...(out.length > 5 ? [['Rest', out.slice(5).reduce((a, x) => a + x[1], 0)]] : [])].map(([c, v], i) => [c, v, PIE[i]]);
  const head = (t, btn) => h('div.row', { style: 'margin-bottom:.5rem' }, h('h3.grow', {}, t), btn);
  if (!L.length) return [step, h('div.card', { style: 'min-height:20rem' }, h('div.empty', {}, icon('wallet'), h('b', {}, book === 'prive' ? 'Al je eigen geld op één plek' : 'Het geld van Nexkern, los van privé'), h('div', { style: 'max-width:26rem' }, book === 'prive' ? 'Laad een CSV-export van je bank in of vul zelf bedragen in, zoals je uitbetaling van Twitch of YouTube. Er is geen koppeling met je bank.' : 'Zet hier facturen en kosten in. Niets hiervan telt mee bij je privégeld.'), h('div.row', { style: 'margin-top:.8rem;flex-wrap:wrap;justify-content:center' }, h('button.pill.w', { onclick: () => editMoney(null, book, 'in') }, icon('plus'), 'Eerste bedrag'), h('button.pill', { onclick: () => loadMoney(book) }, 'Bestand inladen'))))];
  return [step,
    h('div.card.strip.pop', { style: 'grid-template-columns:repeat(4,1fr);margin-bottom:.75rem' }, st('Binnen', s.in, vs(s.in, prev.in), eur0), st('Uit', s.uit, vs(s.uit, prev.uit), eur0), st('Over', s.net, s.net < 0 ? 'meer uit dan binnen' : s.in ? `${Math.round((s.net / s.in) * 100)}% van wat binnenkwam` : 'deze maand', eur0), book === 'prive' ? st('Op je rekeningen', pots.length ? pots.reduce((a, x) => a + x.amount, 0) : '-', pots.length ? `${pots.length} ${pots.length === 1 ? 'rekening' : 'rekeningen'}` : 'nog niet ingevuld', eur0) : st('Nog te ontvangen', bills.reduce((a, x) => a + x.amount, 0), `${bills.length} open ${bills.length === 1 ? 'factuur' : 'facturen'}`, eur0)),
    h('div.grid.g2', { style: 'align-items:start' }, h('div', { style: 'display:flex;flex-direction:column;gap:.75rem;min-width:0' },
      h('div.card.pop', { style: '--d:1' }, head('Laatste 12 maanden', h('span.dim', { style: 'font-size:.75rem' }, 'groen binnen, oranje uit')), bars),
      pie.length > 0 && h('div.card.pop', { style: '--d:2' }, head('Waar het heen ging'), h('div.row', { style: 'gap:1.2rem' }, donut(pie.map((p) => ({ value: p[1], color: p[2] })), [eur0(s.uit), 'uit']), legend(pie))),
      src.length > 0 && h('div.card.pop', { style: '--d:3' }, head(`Binnen in ${year}`, h('b.num', {}, eur0(src.reduce((a, x) => a + x[1], 0)))), src.map(([c, v], i) => h('div', { style: 'padding:.35rem 0' }, h('div.row', { style: 'font-size:.8rem;margin-bottom:.25rem' }, h('span.grow', {}, c), h('b.num', {}, eur0(v))), h('div.bar', { style: 'background:rgba(127,127,127,.2)' }, h('i', { style: `--d:${i};width:${(v / src[0][1]) * 100}%;background:${{ Twitch: '#a97bff', YouTube: '#ff4d5e' }[c] || '#4fd08a'}` }))))),
      h('div.card.pop', { style: '--d:4' }, head('Rekeningen en spaarpotten', h('button.pill.sm', { onclick: () => editMoney({ kind: 'saldo', book }) }, icon('plus'), 'Erbij')), pots.length ? pots.map((p) => h('button.line', { style: 'width:100%;text-align:left', onclick: () => editMoney(p) }, h('span.ic.c-teal', {}, icon('piggy-bank')), h('div.grow', {}, h('div.t', {}, p.title), h('div.s', {}, `stand van ${dateNL(p.date + 'T00:00')}`)), h('b.num', {}, eur(p.amount)))) : h('div.dim', { style: 'font-size:.8rem' }, 'Vul zelf je saldo in. Dat past zich niet vanzelf aan.'))),
    h('div', { style: 'display:flex;flex-direction:column;gap:.75rem;min-width:0' }, bills.length > 0 && h('div.card.ora.pop', { style: '--d:1' }, h('h3', { style: 'margin-bottom:.4rem' }, 'Open facturen'), bills.map((r) => h('div.line', {}, h('button.ck', { style: 'border-color:rgba(58,28,2,.5)', 'aria-label': 'Betaald', title: 'Betaald', onclick: () => { const was = r.date; put('money', r.id, { open: false, date: TODAY() }); reMoney(); toast('Betaald, telt vanaf vandaag mee', { label: 'Ongedaan maken', run: () => { put('money', r.id, { open: true, date: was }); reMoney(); } }); } }, icon('check')), h('button.grow', { style: 'text-align:left', onclick: () => editMoney(r) }, h('div.t.cut', {}, r.title || r.cat), h('div', { style: 'font-size:.76rem;opacity:.8' }, dateNL(r.date + 'T00:00'))), h('b.num', {}, eur(r.amount))))),
      h('div.card.pop', { style: '--d:2' }, head(monthNL(mMonth, { month: 'long' })[0].toUpperCase() + monthNL(mMonth, { month: 'long' }).slice(1), h('span.dim.num', {}, `${l.length} ${l.length === 1 ? 'regel' : 'regels'}`)), l.length ? (mAll ? l : l.slice(0, 25)).map(row) : h('div.dim', {}, 'Nog niets in deze maand.'), !mAll && l.length > 25 && h('button.add', { style: 'width:100%;margin-top:.5rem', onclick: () => { mAll = true; render(undefined, false); } }, `Alle ${l.length} tonen`))))];
}
function geld() {
  if (set.streamMode) return { body: h('div', { style: 'height:100%;display:grid;place-items:center' }, h('div', { style: 'width:min(26rem,100%)' }, locked('Je geld'))) };
  return { tools: [h('button.pill.w', { onclick: () => editMoney(null, 'prive') }, icon('plus'), 'Toevoegen')], body: moneyBody('prive') };
}

/* ---------- bestandenplank ---------- */
const SHELF = [['Muziek en geluid', /\.(mp3|wav|m4a|ogg|flac)$/i], ['Plaatjes', /\.(png|jpe?g|webp|gif|svg|psd)$/i], ['Video en animatie', /\.(mp4|mov|webm|mkv|blend|prproj)$/i], ['Overig', /./]];
const relId = (rel) => { let a = 5381, b = 52711; for (const c of rel.replace(/\\/g, '/').toLowerCase()) { a = (a * 33) ^ c.charCodeAt(0); b = (b * 31) ^ c.charCodeAt(0); } return `s-${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; }, slash = (r) => r.replace(/\\/g, '/');
const onShelf = (rel) => S.shelf.some((x) => x.id === relId(rel));
function toShelf(rels, quiet) {
  const add = [...new Set(rels.filter(Boolean).map(slash))].filter((r) => !onShelf(r)).map((rel) => ({ id: relId(rel), rel })); if (!add.length) return quiet || toast('Dat staat er al op'); S.shelf = [...S.shelf, ...add]; save('shelf'); refresh('plank');
  if (!quiet) toast(add.length === 1 ? 'Staat op je plank' : `${add.length} bestanden op je plank`, { label: 'Ongedaan maken', run: () => { S.shelf = S.shelf.filter((x) => !add.includes(x)); save('shelf'); refresh('plank'); } });
}
const fromPc = (l) => { if (l.some((x) => !x)) toast('Alleen bestanden uit je map Claude Docs kunnen op de plank'); if (l.some(Boolean)) toShelf(l); };
let shelfQ = '';
function plank() {
  const box = h('input', { placeholder: 'Zoek op je plank', 'aria-label': 'Zoek op je plank', value: shelfQ }), out = h('div'), file = (x) => ({ name: x.rel.split('/').pop(), rel: x.rel, size: 0, time: 0 });
  const hush = (x) => set.streamMode && (set.privateFolders || []).some((p) => x.rel.toLowerCase().startsWith(p.toLowerCase() + '/'));
  const tile = (x, i) => {
    const f = file(x), [ic, c] = kind(f.name), pic = !PHONE && /\.(png|jpe?g|webp|gif)$/i.test(f.name);
    return h('div.doc.rise', { style: `--d:${Math.min(i, 18)}`, 'data-id': x.id, title: x.rel, role: 'button', tabindex: 0, draggable: PHONE ? null : 'true', ondragstart: (e) => { e.preventDefault(); hub.dragOut(x.rel); }, onclick: () => preview(f), onkeydown: (e) => e.key === 'Enter' && preview(f) },
      h('div.pv', {}, pic ? h('img', { src: docUrl(x.rel), alt: '', loading: 'lazy', draggable: 'false' }) : h('span.ic', { class: 'c-' + c, style: 'width:2.9rem;height:2.9rem;font-size:1.4rem' }, icon(ic))), h('div.row', { style: 'gap:.3rem' }, h('div.grow', {}, h('div.t.cut', {}, f.name.replace(/\.[^.]+$/, '')), h('div.faint.cut', { style: 'font-size:.71rem' }, x.rel.split('/').slice(-2, -1)[0] || 'Claude Docs')), h('button.faint', { 'aria-label': 'Van de plank halen', title: 'Van de plank halen', style: 'padding:.35rem', onclick: (e) => { e.stopPropagation(); const at = S.shelf.findIndex((y) => y.id === x.id); if (at < 0) return; S.shelf.splice(at, 1); save('shelf'); refresh('plank'); toast('Van de plank. Je bestand zelf blijft staan.', { label: 'Ongedaan maken', run: () => { S.shelf.splice(at, 0, x); save('shelf'); refresh('plank'); } }); } }, icon('x'))));
  };
  const fill = () => {
    const l = S.shelf.filter((x) => !hush(x) && x.rel.toLowerCase().includes(shelfQ.toLowerCase())), g = SHELF.map(([n]) => [n, []]); for (const x of l) g[SHELF.findIndex((s) => s[1].test(x.rel))][1].push(x);
    out.replaceChildren(...(l.length ? g.filter((x) => x[1].length).flatMap(([n, a]) => [h('div.sec', {}, n, h('span.faint', {}, a.length)), h('div.docs', {}, a.map(tile))]) : [empty('archive', shelfQ ? 'Niets gevonden' : 'Je plank is nog leeg', PHONE ? 'Open een bestand bij Documenten en tik op Op je plank.' : 'Sleep bestanden hierheen, of kies ze met de knop bovenaan.')]));
    if (!PHONE && l.length) hub.missing(l.map((x) => x.rel)).then((gone) => { for (const x of l) if (gone.includes(x.rel)) { const t = out.querySelector(`[data-id="${x.id}"]`); if (t) { t.style.opacity = .45; t.querySelector('.faint').textContent = 'niet meer gevonden'; } } }).catch(() => {});
  };
  box.oninput = () => { shelfQ = box.value.trim(); fill(); }; fill();
  const zone = h('div.zone', PHONE ? {} : { ondragover: (e) => { e.preventDefault(); zone.classList.add('over'); }, ondragleave: (e) => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('over'); }, ondrop: (e) => { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer.files.length) hub.relOf(e.dataTransfer.files).then(fromPc); } }, S.shelf.length > 8 && h('div.quick', {}, icon('magnifying-glass'), box), h('div.dim', { style: 'font-size:.8rem' }, PHONE ? 'Tik om te bekijken, te luisteren of te bewaren. Je pc moet daarvoor aanstaan.' : 'Sleep een bestand vanaf hier zo in Premiere, OBS of een map. Je origineel blijft altijd op zijn plek.'), h('div', { style: 'height:1rem' }), out);
  return { tools: [PHONE ? h('button.pill', { onclick: () => go('documenten') }, 'Documenten') : h('button.pill.w', { onclick: () => hub.pickFiles().then(fromPc) }, icon('plus'), 'Bestand kiezen')], body: zone };
}
/** Eerste keer: vul de plank met wat er al in Claude Docs staat. */
async function firstShelf() {
  if (PHONE || set.shelfFilled || (cloud.on && cloud.status !== 'gelijk')) return; const l = await hub.shelfIdeas().catch(() => null); if (!l) return; set.shelfFilled = true; save('settings'); if (l.length) toShelf(l, true);
}

/* ---------- mijlpalen ---------- */
const MILES = { tw: ['volgers', 'op Twitch', '#a97bff', () => tw().followers], yt: ['abonnees', 'op YouTube', '#ff4d5e', () => S.cache.youtube?.subs] };
let partying = false;
/** Viert een rond aantal één keer per apparaat. De eerste keer onthoudt hij alleen waar je staat. */
function checkMiles() {
  const was = set.miles || {}, next = { ...was }, won = [];
  for (const [k, m] of Object.entries(MILES)) { const n = mile(m[3]()); if (!n) continue; if (was[k] && n > was[k]) won.push([k, n]); next[k] = Math.max(was[k] || 0, n); }
  if (next.tw === was.tw && next.yt === was.yt) return; set.miles = next; save('settings');
  if (won.length) { const [k, n] = won[0]; if (!PHONE) hub.notify(`${nf(n)} ${MILES[k][0]}!`, `Je hebt een mijlpaal gehaald ${MILES[k][1]}.`); const show = () => (document.visibilityState === 'visible' && !$('#layer').children.length ? party(k, n) : setTimeout(show, 4000)); show(); }
}
function party(k, n) {
  if (partying) return; partying = true; const [what, where, color] = MILES[k], c = h('canvas'), num_ = h('div.pnum', {}, '0'), next = nextMile(n);
  const bye = () => { if (!partying) return; partying = false; el.classList.add('bye'); setTimeout(() => el.remove(), 450); }, el = h('div.party', { role: 'dialog', 'aria-label': `${nf(n)} ${what} ${where}`, onclick: bye }, c, h('div.pbox', { style: `--c:${color}` }, h('span.ptro', {}, icon('trophy')), num_, h('div.pw', {}, `${what} ${where}`), next && h('div.dim', { style: 'margin-top:.4rem' }, `Op naar de ${nf(next)}`), h('button.pill.w', { style: 'margin:1.4rem auto 0', onclick: bye }, 'Lekker!')));
  document.body.append(el); countUp(num_, n, nf, 1600); setTimeout(bye, 14000); if (reduced.matches) return;
  const W = (c.width = innerWidth), H = (c.height = innerHeight), x = c.getContext('2d'), col = [color, '#fff', '#ffb340', '#ff5f8f', '#4fd08a'], P = []; let t0 = performance.now(), last = t0;
  const burst = (px, py, a, q) => { for (let i = 0; i < q; i++) { const d = a + (Math.random() - .5) * 1.1, v = 500 + Math.random() * 900; P.push({ x: px, y: py, vx: Math.cos(d) * v, vy: Math.sin(d) * v, r: Math.random() * 6, s: 6 + Math.random() * 8, w: (Math.random() - .5) * 14, c: col[i % 5] }); } };
  burst(0, H, -1.05, 110); burst(W, H, -2.1, 110); setTimeout(() => { burst(0, H, -1.2, 70); burst(W, H, -1.95, 70); }, 900);
  const draw = (t) => { if (!el.isConnected) return; const dt = Math.min(.04, (t - last) / 1000); last = t; x.clearRect(0, 0, W, H); for (const p of P) { p.vy += 900 * dt; p.vx *= .985; p.vy *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; if (p.y > H + 30) continue; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); } if (t - t0 < 7000) requestAnimationFrame(draw); else x.clearRect(0, 0, W, H); }; requestAnimationFrame(draw);
}

/* ---------- kanaalthema's ---------- */
const THEMES = { ideeen: 'content', streams: 'content', youtube: 'content', plank: 'content', nexkern: 'nexkern' };
const paintTheme = () => { const t = set.tint !== false && THEMES[page]; if (t) document.documentElement.dataset.kleur = t; else delete document.documentElement.dataset.kleur; };

/* ---------- instellingen ---------- */
/** Meldingen op de iPhone. De server stuurt ze, dus ook als de pc uitstaat en de app dicht is. */
function pushCard(sw, row, d) {
  const P = hub.push, box = h('div'), pickOne = (key, label, opts) => h('select.in', { 'aria-label': label, style: 'width:9.5rem', onchange: async (e) => { const v = e.target.value; await P.prefs({ [key]: /^-?\d+$/.test(v) ? +v : v }).catch(() => toast('Opslaan lukte niet. Heb je internet?')); } }, opts.map(([v, t]) => h('option', { value: v, selected: v === P.now()[key] || null }, t)));
  const timeOf = (key, label) => h('div.row', {}, P.now()[key] && h('input.in', { type: 'time', step: 300, 'aria-label': label + ', hoe laat', value: P.now()[key], style: 'width:6.6rem', onchange: (e) => e.target.value && P.prefs({ [key]: e.target.value }).catch(() => toast('Opslaan lukte niet. Heb je internet?')) }), sw(!!P.now()[key], (v) => P.prefs({ [key]: v ? '10:00' : '' }).catch(() => toast('Opslaan lukte niet. Heb je internet?')).then(paint), label));
  const paint = () => {
    const on = P.on(), t = sw(on, async (v) => { try { if (v) { await P.start(); toast('Meldingen staan aan'); } else { await P.stop(); toast('Meldingen staan uit'); } } catch (e) { toast(e.message); } paint(); }, 'Meldingen');
    box.replaceChildren(row('Meldingen', P.why() || 'Ook als de app dicht is of je pc uitstaat', P.why() ? null : t), ...(on ? [row('Voor een stream', null, pickOne('stream', 'Voor een stream', [[120, '2 uur'], [60, '1 uur'], [30, '30 min'], [15, '15 min'], [-1, 'Uit']])), row('Voor andere afspraken', null, pickOne('other', 'Voor andere afspraken', [[60, '1 uur'], [30, '30 min'], [15, '15 min'], [5, '5 min'], [-1, 'Uit']])), row('Leads opvolgen', 'Op de dag zelf', pickOne('leads', 'Leads opvolgen', [['09:00', 'om 9:00'], ['10:00', 'om 10:00'], ['12:00', 'om 12:00'], ['', 'Uit']])), row('Goedemorgen', 'Je agenda, taken en belangrijke mail', timeOf('morning', 'Goedemorgen')), row('Mijlpalen', 'Bij een rond aantal volgers of abonnees', sw(P.now().miles !== false, (v) => P.prefs({ miles: v }).catch(() => toast('Opslaan lukte niet. Heb je internet?')), 'Mijlpalen')), row('Samenvatting van je stream', 'Een paar minuten nadat je stopt', sw(P.now().summary !== false, (v) => P.prefs({ summary: v }).catch(() => toast('Opslaan lukte niet. Heb je internet?')), 'Samenvatting van je stream')), row('Voorbeelden van Claude', 'Zodra er iets klaarstaat om te bekijken', sw(P.now().previews !== false, (v) => P.prefs({ previews: v }).catch(() => toast('Opslaan lukte niet. Heb je internet?')), 'Voorbeelden van Claude')), h('button.pill', { style: 'margin-top:.7rem', onclick: () => P.test().then(() => toast('Testmelding verstuurd'), (e) => toast(e.message)) }, 'Stuur een testmelding')] : []));
  };
  paint(); return h('div.card.pop', { style: `--d:${d}` }, h('h3', {}, 'Meldingen'), box);
}
function prepCard(d) {
  const l = structuredClone(prepList()), keep = () => { set.prep = l; save('settings'); }, box = h('div');
  const paint = () => box.replaceChildren(...l.map((p) => h('div.row', { style: 'padding:.3rem 0' }, h('input.in.grow', { value: p.title, 'aria-label': 'Taak', style: 'min-width:0', onchange: (e) => { p.title = e.target.value.trim() || p.title; keep(); } }), h('select.in', { 'aria-label': 'Wanneer', style: 'width:9.5rem', onchange: (e) => { p.before = +e.target.value; keep(); } }, [[0, 'dezelfde dag'], [1, '1 dag'], [2, '2 dagen'], [3, '3 dagen'], [7, 'een week']].map(([v, t]) => h('option', { value: v, selected: v === p.before || null }, t))), h('button.faint', { 'aria-label': 'Weghalen', style: 'padding:.4rem', onclick: () => { l.splice(l.indexOf(p), 1); keep(); paint(); } }, icon('x')))),
    quick('Toevoegen', (v) => { l.push({ id: uid(), title: v, before: 1 }); keep(); paint(); }));
  paint(); return h('div.card.pop', { style: `--d:${d}` }, h('h3', {}, 'Streamvoorbereiding'), h('div.dim', { style: 'font-size:.8rem;margin:.3rem 0 .5rem' }, 'Plan je een stream met voorbereiding, dan komen deze taken vanzelf op je to-dolijst, zoveel dagen van tevoren.'), box);
}
const extras = (sw, row) => {
  const state = h('div.dim', { style: 'font-size:.77rem' }, 'Even kijken'), btn = h('button.pill', { onclick: linkClaude }, 'Koppelen');
  hub.wens({ op: 'state' }).then((r) => { state.textContent = r.on ? 'Gekoppeld. Je wensen gaan meteen door' : 'Nog niet gekoppeld'; btn.classList.toggle('w', !r.on); if (r.on) { btn.textContent = 'Loskoppelen'; btn.onclick = null; btn.replaceWith(h('button.pill', { onclick: async () => { try { await hub.wens({ op: 'off' }); toast('Claude is losgekoppeld'); render(undefined, false); } catch (e) { toast(plain(e)); } } }, 'Loskoppelen')); } }, (e) => (state.textContent = /fetch|ERR_|Load failed/i.test(e.message) ? 'Geen verbinding met internet' : plain(e)));
  return [h('div.set', {}, h('div.grow', {}, h('div', { style: 'font-weight:600' }, 'Praat met Claude'), state), btn), row("Kanaalthema's", 'Rood-zwart bij je content, petrol en oranje bij Nexkern', sw(set.tint !== false, (v) => { set.tint = v; save('settings'); paintTheme(); if (v) toast('Kijk maar eens bij Ideeën of Nexkern'); }, "Kanaalthema's")),
    row('Volgorde', PHONE ? 'Bepaal zelf de volgorde onder Meer, met lijntjes ertussen' : 'Bepaal zelf de volgorde in de zijbalk. Een knop verslepen werkt ook', h('button.pill', { onclick: orderSheet }, 'Aanpassen')),
    row('Dock', PHONE ? 'Bepaal zelf wat er onderin staat. Een knop vasthouden werkt ook' : 'Bepaal zelf wat er onderin staat. Een knop verslepen werkt ook', h('button.pill', { onclick: editDock }, 'Vullen')),
    row('Mijlpalen', [nextMile(tw().followers) && `${nf(nextMile(tw().followers))} volgers`, S.cache.youtube?.subs && `${nf(nextMile(S.cache.youtube.subs))} abonnees`].filter(Boolean).join(' en ').replace(/^/, 'Hierna: '), h('button.pill', { onclick: () => party('tw', nextMile(tw().followers) || 1000) }, 'Voorproefje'))];
};
function instellingen() {
  const sw = (on, fn, label) => h('button.sw', { class: on ? 'on' : '', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick: (e) => { const v = !e.currentTarget.classList.contains('on'); e.currentTarget.classList.toggle('on', v); e.currentTarget.setAttribute('aria-checked', v); fn(v); } });
  const row = (t, s, ctl) => h('div.set', {}, h('div.grow', {}, h('div', { style: 'font-weight:600' }, t), s && h('div.dim', { style: 'font-size:.77rem' }, s)), ctl);
  const text = (key, w = '13rem', after) => h('input.in', { style: `width:${w}`, value: set[key] || '', 'aria-label': key, onchange: (e) => { set[key] = e.target.value.trim(); save('settings'); after?.(); } });
  const auto = sw(false, (v) => hub.autostart(v), 'Starten met Windows'); hub.autostart().then((v) => { auto.classList.toggle('on', v); auto.setAttribute('aria-checked', v); });
  if (PHONE) return { body: h('div.grid', {}, h('div.card.pop', {}, h('h3', {}, 'App'), row('Naam', 'Voor de begroeting op je overzicht', text('name', '9rem')), row('Donker', null, sw(set.theme === 'dark', () => theme(), 'Donker')), row('Streammodus', 'Verbergt Nexkern, je geld en je mail op deze telefoon', sw(set.streamMode, (v) => streamMode(v), 'Streammodus')), row('Openingsanimatie', 'Speelt als de hub opent. Overslaan kan met een tik', h('div.row', {}, h('button.pill.sm', { onclick: () => nogEens() }, 'Bekijken'), sw(introAan(), (v) => introAan(v), 'Openingsanimatie')))),
    h('div.card.pop', { style: '--d:1' }, h('h3', {}, 'Account'), row(cloud.email, SYNC[cloud.status]), h('button.pill', { onclick: () => hub.cloud.stop() }, 'Uitloggen')),
    pushCard(sw, row, 2), h('div.card.pop', { style: '--d:3' }, h('h3', {}, 'Extra'), extras(sw, row)), prepCard(3),
    h('div.card.pop', { style: '--d:4' }, h('h3', {}, 'Goed om te weten'), h('div.dim', { style: 'margin-top:.6rem' }, 'Je pc meet je streams en haalt de cijfers op. Documenten openen werkt als je pc aanstaat met de hub open. Twitch koppelen en kanalen kiezen doe je op je pc.'))) };
  return { body: h('div.grid.g2', { style: 'align-items:start' },
    h('div.card.pop', {}, h('h3', {}, 'App'), row('iPhone', cloud.on ? `${cloud.email}. ${SYNC[cloud.status]}` : 'Open je hub ook op je telefoon', cloud.on ? h('button.pill', { onclick: phoneSheet }, 'Beheren') : h('button.pill.w', { onclick: phoneSheet }, 'Koppelen')), row('Naam', 'Voor de begroeting op je overzicht', text('name')), row('Snelkoppeling', 'Op je bureaublad en in het startmenu', h('button.pill', { onclick: makeShortcut }, 'Maken')), row('Starten met Windows', 'De hub opent vanzelf als je pc aangaat', auto), row('Openingsanimatie', 'Speelt als de hub opent. Overslaan kan met een klik', h('div.row', {}, h('button.pill.sm', { onclick: () => nogEens() }, 'Bekijken'), sw(introAan(), (v) => introAan(v), 'Openingsanimatie'))),
      row('Door blijven meten', 'Bij sluiten blijft de hub bij de klok staan, zodat je streamcijfers compleet zijn', sw(set.background !== false, (v) => { set.background = v; save('settings'); }, 'Door blijven meten')), row('Achtergrond', 'Kies je eigen foto', h('div.row', {}, set.backdrop && h('button.pill', { onclick: () => { delete set.backdrop; save('settings'); applyBackdrop(); render(undefined, false); } }, 'Standaard'), h('button.pill', { onclick: async () => { const n = await hub.pickBackdrop(); if (n) { set.backdrop = n; await hub.set('settings', set); applyBackdrop(); render(undefined, false); } } }, 'Kiezen'))),
      row('Documentenmap', set.root || 'Claude Docs', h('button.pill', { onclick: async () => { const r = await hub.pickRoot(); if (r) { set.root = r; docRel = ''; save('settings'); render(undefined, false); } } }, 'Wijzigen'))),
    h('div.card.pop', { style: '--d:1' }, h('h3', {}, 'Streamen'), row('Streammodus', 'Verbergt Nexkern, je geld, je mail en je privémappen', sw(set.streamMode, (v) => streamMode(v), 'Streammodus')), row('Automatisch als je live gaat', 'De hub kijkt elke minuut of je live bent', sw(set.autoStreamMode, (v) => { set.autoStreamMode = v; save('settings'); }, 'Automatisch')), row('Onzichtbaar voor OBS', 'De hele hub valt weg uit opnames en streams', sw(set.hideFromCapture, (v) => { set.hideFromCapture = v; hub.capture(v); save('settings'); }, 'Onzichtbaar voor OBS')),
      h('div.set', { style: 'display:block' }, h('div', { style: 'font-weight:600;margin-bottom:.4rem' }, 'Privémappen'), h('input.in', { 'aria-label': 'Privémappen', value: (set.privateFolders || []).join(', '), onchange: (e) => { set.privateFolders = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); save('settings'); } }))),
    h('div.card.pop', { style: '--d:2' }, h('h3', {}, 'Kanalen'), row('Twitch', 'Voor je status, volgers en streamcijfers', text('twitch', '13rem', () => { set.twitch = set.twitch.toLowerCase(); chat.set(set.twitch); pull(true); })), row('Twitch-koppeling', linked ? 'Gekoppeld, alleen lezen' : 'Nodig voor clips, subs en nieuwe volgers', linked ? h('button.pill', { onclick: async () => { await hub.unlink(); linked = false; toast('Twitch is ontkoppeld'); render(undefined, false); } }, 'Ontkoppelen') : h('button.pill.w', { onclick: linkTwitch }, 'Koppelen')), row('Gmail', mail.on ? `${mail.email}, alleen lezen` : 'Je belangrijkste mails in de hub', mail.on ? h('button.pill', { onclick: async () => { await hub.mail.unlink(); mail = await hub.mail.state(); toast('Gmail is ontkoppeld'); render(undefined, false); } }, 'Ontkoppelen') : h('button.pill.w', { onclick: linkMail }, 'Koppelen')), row('Werkagenda', werkSay(werk), h('button.pill', { class: werk.url ? '' : 'w', onclick: () => werkSheet(hub) }, werk.url ? 'Openen' : 'Koppelen')), row('YouTube-kanaal', 'Het kanaal-id, begint met UC', text('youtube', '17rem', () => pull(true))), row('Naam van dat kanaal', null, text('youtubeName')),
      null),
    h('div.card.pop', { style: '--d:3' }, h('h3', {}, 'Extra'), extras(sw, row)), prepCard(3),
    h('div.card.pop', { style: '--d:4' }, h('h3', {}, 'Goed om te weten'), h('div.dim', { style: 'display:flex;flex-direction:column;gap:.7rem;margin-top:.7rem' }, h('div', {}, 'Je gegevens staan op je eigen pc, in Claude Docs, map Fabiannn Hub, data. Koppel je je iPhone, dan staan ze ook online achter je eigen login. Claude kan daar ook ideeën en statussen voor je bijwerken, en dat zie je meteen in de hub.'), h('div', {}, 'YouTube- en Twitch-cijfers zijn openbaar en verversen vanzelf. Zonder Twitch-koppeling komen volgers en livestatus via decapi.me.'), h('div', {}, 'Sneltoetsen: Ctrl K om te zoeken, Ctrl spatie om iets in te spreken, Ctrl 1 tot 9 om te wisselen, F11 voor volledig scherm.')))) };
}
const SYNC = { uit: 'Niet gekoppeld', start: 'Bezig met verbinden', gelijk: 'Alles is gelijk', offline: 'Geen verbinding, wijzigingen gaan later mee', verlopen: 'Log opnieuw in' };
function phoneSheet() {
  const mail = h('input.in', { type: 'email', value: cloud.email, 'aria-label': 'E-mailadres', autocomplete: 'off' }), pw = h('input.in', { type: 'password', 'aria-label': 'Wachtwoord', autocomplete: 'off' }), say = h('div', { role: 'alert', style: 'color:#ff9aa9;min-height:1.3rem' }), f = (l, x) => h('div.f', {}, h('label', {}, l), x);
  const run = async (b, fn) => { b.disabled = true; say.textContent = ''; try { await fn(); } catch (e) { const m = e.message.replace(/^.*Error: /, ''); say.textContent = /invalid login/i.test(m) ? 'E-mailadres of wachtwoord klopt niet' : /fetch|ERR_/.test(m) ? 'Geen verbinding' : m; } b.disabled = false; };
  const good = () => { if (pw.value.length < 10) throw new Error('Kies een wachtwoord van minstens 10 tekens'); };
  const body = cloud.on ? [h('div', {}, SYNC[cloud.status]), h('div.dim', {}, `Ingelogd als ${cloud.email}`), f('Nieuw wachtwoord', pw), say] : [h('div.dim', {}, cloud.fresh ? 'Kies hier een e-mailadres en een nieuw wachtwoord. Daarmee log je straks in op je iPhone. Je ideeën, taken, agenda, projecten, Nexkern met leads, streamcijfers en de namen van je bestanden komen dan online achter deze login. Privémappen blijven op je pc.' : 'Log in met het account van je hub.'), f('E-mailadres', mail), f(cloud.fresh ? 'Nieuw wachtwoord, minstens 10 tekens' : 'Wachtwoord', pw), say];
  const foot = cloud.on ? [h('button.pill.w', { onclick: (e) => run(e.currentTarget, async () => { good(); await hub.cloud.password(pw.value); closeLayer(); toast('Je wachtwoord is gewijzigd'); }) }, 'Wachtwoord wijzigen'), h('button.pill', { onclick: async () => { cloud = await hub.cloud.stop(); closeLayer(); refresh('instellingen'); toast('Je pc deelt nu niets meer met je iPhone'); } }, 'Loskoppelen')]
    : [h('button.pill.w', { onclick: (e) => run(e.currentTarget, async () => { good(); if (!/^\S+@\S+\.\S+$/.test(mail.value.trim())) throw new Error('Vul een geldig e-mailadres in'); cloud = await hub.cloud.start(mail.value.trim(), pw.value); closeLayer(); refresh('instellingen'); toast('Gekoppeld. Log nu in op je iPhone.'); }) }, 'Koppelen'), h('button.pill', { onclick: closeLayer }, 'Annuleren')];
  layer(h('div.sheet', { role: 'dialog', 'aria-label': 'iPhone koppelen' }, h('header', {}, 'iPhone', h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', {}, body), h('footer', {}, foot))); (cloud.on ? pw : mail).focus();
}
async function makeShortcut() { const ok = await hub.shortcut().catch(() => false); if (ok) { set.shortcut = true; save('settings'); } toast(ok ? 'De hub staat op je bureaublad' : 'De snelkoppeling maken lukte niet'); }
function applyBackdrop() { const i = $('#backdrop .img'); i.style.cssText = set.backdrop ? `background-image:url("hub://backdrop/${Date.now()}");filter:blur(26px) saturate(1.1) brightness(.85);inset:-5%` : ''; }

/* ---------- zoeken ---------- */
function palette() {
  const input = h('input', { placeholder: PHONE ? 'Zoek overal' : 'Zoek in alles, of maak iets', 'aria-label': 'Zoeken' }), res = h('div.res'); let items = [], at = 0, seq = 0;
  const day = (d) => (!d ? '' : d < TODAY() ? dateNL(d + 'T00:00') : dayName(d)), nextOf = (e) => { if (e.date) return e.date; for (let i = 0; i < 40; i++) { const d = shiftDay(TODAY(), i); if (occurs(e, d)) return d; } return e.until || e.from || ''; }, evs = S.events.map((e) => { const n = nextOf(e); return { t: e.title, s: `${n < TODAY() ? 'Was' : 'Afspraak'} ${day(n)}${e.time ? ' ' + e.time : ''}`, x: `${e.note || ''} afspraak agenda`, o: n < TODAY() ? 1 : 0, ic: 'calendar-blank', c: 'red', run: () => editEvent(e, n) }; });
  // t is wat je leest, x wordt ook doorzocht, o schuift oude dingen naar achteren.
  const base = () => [...sidePages().map((id) => ({ t: PAGES[id][0], s: 'Pagina', ic: PAGES[id][1], c: 'black', run: () => go(id) })),
    ...openTasks().map((t) => ({ t: t.title, s: t.due ? 'Taak, ' + dayName(t.due) : 'Taak', x: t.note, ic: 'check-square', c: 'orange', run: () => editTask(t) })), ...evs,
    ...(set.streamMode ? [] : (S.werk?.items || []).map((e) => ({ t: e.title, s: `Werk ${day(e.date)}${e.time ? ' ' + e.time : ''}`, x: `${e.place || ''} ${e.note || ''} werk afspraak`, o: e.date < TODAY() ? 1 : 0, ic: 'map-pin', c: 'teal', run: () => werkEvent(e, { web, S, until: plusMin }) }))),
    ...S.ideas.map((i) => ({ t: i.title, s: 'Idee', x: `${i.note || ''} ${i.tag || ''}`, ic: 'lightbulb', c: 'green', run: () => editIdea(i) })),
    ...(S.clips?.list || []).map((c) => { const n = S.clipnotes.find((y) => y.id === c.id)?.note || ''; return { t: clipName(c), s: `${c.klaar ? 'Af' : 'Clip'}, ${day(c.day)}`, x: `${n} clip ${c.klaar ? 'klaar short' : ''}`, n, o: 0.5, ic: 'film-strip', c: 'pink', run: () => go('clips', { clip: c.id }) }; }),
    ...S.projects.filter((p) => !(set.streamMode && p.group === 'bedrijf')).map((p) => ({ t: p.name, s: 'Project', x: p.next, ic: p.icon, c: p.color, run: () => editProject(p) })), ...(set.streamMode ? [] : S.nexkern.leads.map((l) => ({ t: l.name, s: 'Lead', x: `${l.next || ''} ${l.note || ''}`, ic: 'briefcase', c: 'kern', run: () => editLead(l) }))),
    ...S.previews.filter((p) => !hidP(p)).map((p) => ({ t: p.title, s: 'Voorbeeld', ic: 'image', c: 'purple', run: () => openPreview(p.id) })), ...yt().videos.map((v) => ({ t: v.title, s: `Video, ${nf(v.views)} weergaven`, ic: 'youtube-logo', c: 'pink', run: () => web('https://www.youtube.com/watch?v=' + v.id) })),
    ...S.tasks.filter((t) => t.done).map((t) => ({ t: t.title, s: 'Afgevinkt', x: t.note, o: 2, ic: 'check-square', c: 'black', run: () => editTask(t) }))];
  const kaal = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /** Titel die begint met je woord eerst, dan een woord in de titel, dan ergens in de titel, dan in de notitie. */
  const score = (i, w) => { const t = kaal(i.t), x = kaal(i.x) + ' ' + kaal(i.s); let n = (i.o || 0) * 2; for (const q of w) { const k = t.indexOf(q); if (k === 0) continue; if (k > 0) n += /[^\p{L}\p{N}]/u.test(t[k - 1]) ? 1 : 2; else if (x.includes(q)) n += 5; else return null; } return n; };
  const run = (i) => { closeLayer(); i.run(); };
  const paint = () => res.replaceChildren(...items.map((i, n) => h('button', { class: n === at ? 'on' : '', onmousemove: () => { if (at !== n) { at = n; [...res.children].forEach((b, k) => b.classList.toggle('on', k === n)); } }, onclick: () => run(i) }, h('span.ic', { class: 'c-' + i.c }, icon(i.ic)), h('span.grow', { style: 'min-width:0' }, h('span.cut', { style: 'font-weight:570;display:block' }, i.t), i.n && h('span.cut.dim', { style: 'font-size:.76rem;display:block' }, i.n.replace(/\s*\n\s*/g, ', '))), h('span.faint', { style: 'font-size:.76rem;flex:none' }, i.s))));
  const upd = async () => {
    const q = input.value.trim(), my = ++seq; at = 0; items = q ? base().map((i, k) => [score(i, kaal(q).split(/\s+/)), k, i]).filter((x) => x[0] != null).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 14).map((x) => x[2]) : base().slice(0, 9);
    const mk = q ? [{ t: `Nieuw idee: ${q}`, s: 'Toevoegen', ic: 'plus', c: 'green', run: () => { S.ideas.unshift({ id: uid(), title: q, type: 'youtube', stage: 'idee', note: '' }); save('ideas'); refresh('ideeen', 'overzicht'); toast('Idee toegevoegd'); } }, { t: `Nieuwe taak: ${q}`, s: 'Toevoegen', ic: 'plus', c: 'orange', run: () => { S.tasks.unshift({ id: uid(), title: q, area: 'content', done: false }); save('tasks'); refresh('taken', 'overzicht'); toast('Taak toegevoegd'); } }] : [];
    items.push(...mk); paint(); if (q.length < 2) return; const f = await hub.search(q).catch(() => []); if (my !== seq) return; items.splice(items.length - mk.length, 0, ...f.slice(0, 8).map((x) => ({ t: x.name, s: x.rel.split(/[\\/]/).slice(0, -1).pop() || 'Claude Docs', ic: kind(x.name)[0], c: kind(x.name)[1], run: () => preview(x) }))); paint();
  };
  input.oninput = upd; input.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && items.length) { e.preventDefault(); at = (at + d + items.length) % items.length; paint(); res.children[at].scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter' && items[at]) { e.preventDefault(); run(items[at]); } };
  layer(h('div.pal', { role: 'dialog', 'aria-label': 'Zoeken' }, h('div.q', {}, icon('magnifying-glass'), input), res)); input.focus(); upd();
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') dockEdit ? doneDock() : closeLayer();
  if (e.ctrlKey && e.key === ' ') { e.preventDefault(); if (!$('#layer').children.length) askBar.focus(); }
  if (e.key === 'F11') { e.preventDefault(); hub.win('full'); }
  if (e.ctrlKey && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); }
  if (e.ctrlKey && /^[1-9]$/.test(e.key)) { go(sidePages()[e.key - 1]); }
});

/* ---------- verversen ---------- */
async function pull(force) {
  const old = JSON.stringify([S.cache.youtube?.videos, S.cache.youtube?.subs, { ...S.cache.twitch, at: 0 }, S.twitch?.at, S.streams.length]);
  const jobs = [hub.twitch(set.twitch).then((t) => { t.followers ??= S.cache.twitch?.followers ?? null; S.cache.twitch = t; if (!t.live && S.cache.twitch) S.cache.twitch.viewers = 0; }).catch(() => {})];
  if (force || Date.now() - (S.cache.youtube?.at || 0) > 10 * 6e4) jobs.push(hub.youtube(set.youtube).then((y) => { const more = y.more; delete y.more; y.subs ??= S.cache.youtube?.subs ?? null; S.cache.youtube = y; if (!PHONE && keepYt(S, more)) hub.set('history', S.history); }).catch(() => {}));
  await Promise.all(jobs); hub.set('cache', S.cache); checkMiles(); weekReady();
  if (linked && (force || !S.twitch?.followAt || Date.now() - (S.twitch?.at || 0) > 15 * 6e4)) await hub.details(set.twitch).then((d) => { S.twitch = d; hub.set('twitch', d); if (keepVideos(S)) hub.set('history', S.history); }).catch(async () => { linked = await hub.linked(); });
  if (Date.now() - tw().at < 9e4) { const done = record(S, tw(), Date.now(), ytLive()?.viewers ?? null); if (done) { stSel = null; hub.notify('Je samenvatting staat klaar', `Gemiddeld ${nf(done.avg)} kijkers, piek ${nf(done.peak)}${done.gained > 0 ? `, ${done.gained} nieuwe volgers` : ''}`, 'streams'); setTimeout(() => pull(true), 6 * 6e4); } }
  stage.onChange(); const live = !!tw().live; if (!live) muteUntilOff = false;
  if (live && !wasLive) hub.notify('Je bent live', tw().title || '');
  if (set.autoStreamMode && live && !set.streamMode && !muteUntilOff) { set.autoOn = true; streamMode(true, true); toast('Je bent live, dus streammodus staat aan'); }
  if (!live && wasLive && set.autoOn) { set.autoOn = false; streamMode(false, true); }
  wasLive = live;
  if (JSON.stringify([S.cache.youtube?.videos, S.cache.youtube?.subs, { ...S.cache.twitch, at: 0 }, S.twitch?.at, S.streams.length]) !== old && !$('#layer').children.length) refresh('overzicht', 'youtube', 'streams', 'ideeen'); else if (live && !$('#layer').children.length) refresh('overzicht', 'streams'); else chrome();
}
hub.onData((name, value) => { if (name === 'previews' && value) newPreviews(value); if (name === 'knoppen') return knopIn(S, value, PHONE); if (name === 'wants') { S.wants = value || []; if (PHONE) meldBinnen(S); dispatchEvent(new Event('hub-wants')); return; } if (value == null || (name === 'live' && !PHONE)) return; if (name === 'live' && value.off) value = null; if (name === 'stage') { S.stage = value; stageIn(); return; } if (PHONE && page === 'live' && name !== 'settings') { S[name] = value; if (name === 'cache') { checkMiles(); stage.onChange(); } return; } if (PHONE && name === 'twitch') linked = true; if (name === 'mail') { mail = { email: '', error: '', ...value }; if (page === 'mail' || page === 'vandaag') refresh(page); return; } if (value && name === 'nexkern') { value.leads ??= []; value.steps ??= []; } if (name === 'settings') { for (const k of Object.keys(set)) delete set[k]; Object.assign(set, value); document.documentElement.classList.toggle('dark', set.theme === 'dark'); } else S[name] = value; if (PHONE && name === 'cache') checkMiles(); if ((name !== 'cache' || PHONE) && page && page !== 'live' && !$('#layer').children.length && !document.querySelector('.fly,.draft') && !document.activeElement?.matches('#view input, #ask textarea')) render(undefined, false); });
// Nieuwe clips verschijnen vanzelf. Kijk je net naar een clip, dan pas als je die sluit.
if (!PHONE) { S.clips = await hub.clips.state().catch(() => null); hub.clips.on((v) => { S.clips = v; if (page === 'clips' && !$('#layer').children.length) render(undefined, false); }); }
tt = (await hub.tiktok.state().catch(() => null)) || tt;
hub.tiktok.on((s) => { const was = JSON.stringify(tt); tt = s; if (JSON.stringify(s) !== was && page === 'tiktok' && !$('#layer').children.length) render(undefined, false); });
hub.tiktok.onAuth((r) => { if (r.ok) closeLayer(); toast(r.ok ? 'TikTok is gekoppeld' : 'Koppelen lukte niet: ' + r.why); if (r.ok) go('tiktok'); });
hub.mail.onChange((m) => { mail = m; if (page === 'mail' && mailOpen) chrome(); else if (!$('#layer').children.length) refresh('mail', 'vandaag'); });
hub.mail.onAuth(async (r) => { mail = await hub.mail.state(); closeLayer(); toast(r.ok ? 'Gmail is gekoppeld' : 'Koppelen lukte niet: ' + r.why); refresh('mail', 'vandaag', 'instellingen'); });
hub.cloud.onChange((s) => { cloud = s; if (page === 'instellingen' && !$('#layer').children.length) render(undefined, false); });
if (!PHONE) hub.werk.on((s) => { const was = werk; werk = s; if (was.busy && !s.busy && s.state !== 'login') toast(s.state === 'ok' ? 'Je werkagenda is bijgewerkt' : werkSay(s)); if (page === 'instellingen' && !$('#layer').children.length) render(undefined, false); }), hub.werk.onGoogle(() => toast('Google laat inloggen in dit venster niet toe. Log in met je e-mailadres en wachtwoord als dat kan.'));
hub.onAuth(async (r) => { linked = await hub.linked(); closeLayer(); toast(r.ok ? 'Twitch is gekoppeld' : 'Koppelen lukte niet: ' + r.why); if (r.ok) { await pull(true); const titel = vanTitel; vanTitel = false; if (titel) mijnStream(); else if (page === 'live') linksSheet(); else render(undefined, false); } });
if (PHONE) knopIn(S, S.knoppen, true);
beeldStart(hub, S);
hub.onIntro?.(() => introAan() && !reduced.matches && nogEens());
if (!PHONE) { hub.knoppen.state().then((v) => knopIn(S, v)).catch(() => {}); hub.knoppen.on((v) => knopIn(S, v)); }
if (!PHONE) {
  const zie = (v) => { if (v.nieuw && v.nieuw !== nieuw) { nieuw = v.nieuw; hub.notify('Er staat een update van je hub klaar', 'Klik in de hub op Bijwerken, dan start hij zelf opnieuw.'); if (!$('#layer').children.length && !document.activeElement?.matches('#view input, #ask textarea')) render(undefined, false); } };
  hub.onNieuw(zie); const v = await hub.versie().catch(() => null); if (v) { const was = localStorage.getItem('versie'); localStorage.setItem('versie', v.nu); if (was && was !== v.nu) setTimeout(() => toast(`Bijgewerkt naar versie ${v.nu}`), 3200); }
}
hub.onTray(() => { set.trayTold = true; save('settings'); });

document.documentElement.classList.toggle('dark', set.theme === 'dark');
if (PHONE) $('#head').after(askBar.el); applyBackdrop(); buildChrome(); $('#dock').style.setProperty('--base', '650ms'); $('#dock').classList.add('on');
const fromHash = () => { const to = location.hash.slice(1); return PAGES[to.split('/')[0]] ? to : null; };
/** Opent een pagina vanuit een melding, bijvoorbeeld agenda of voorbeelden/v12. Een nieuw voorbeeld kan nog onderweg zijn. */
function openTo(to) {
  const [id, item] = String(to).split('/'); if (!PAGES[id]) return; closeLayer(); go(id, id === 'rapport' && item ? { tab: item } : undefined); if (to === 'agenda/werk' && !PHONE) return werkSheet(hub); if (id !== 'voorbeelden' || !item) return;
  let n = 0; const look = () => { if (page !== id || $('#layer').children.length) return; if (S.previews.some((p) => p.id === item)) openPreview(item); else if (n++ < 40) setTimeout(look, 500); }; setTimeout(look, 350);
}
if (PHONE) addEventListener('hashchange', () => { const to = fromHash(); if (to) { openTo(to); history.replaceState(null, '', location.pathname); } });
{ const to = PHONE && fromHash(); if (to) openTo(to); else go('overzicht'); } if (PHONE && location.hash) history.replaceState(null, '', location.pathname); klaar().then(() => setTimeout(() => { document.body.classList.remove('booting'); $('#dock').classList.remove('on'); chrome(); }, 2300));
addEventListener('resize', chrome); document.fonts.ready.then(chrome);
// De pc meet en haalt cijfers op. De iPhone krijgt ze via de synchronisatie.
if (!PHONE) { chat.set(set.twitch); pull(); setInterval(pull, 60000); }
if (!PHONE && !set.shortcut && !set.asked) setTimeout(() => { set.asked = true; save('settings'); toast('Wil je de hub op je bureaublad?', { label: 'Ja, graag', run: makeShortcut }); }, 4500);
navigator.serviceWorker?.addEventListener('message', (e) => { if (PHONE && e.data?.open) openTo(e.data.open); });
if (!PHONE) { hub.onOpen(openTo); hub.alerts.onGoogle(() => googled?.()); hub.stage.on((m) => { if (m.t === 'chat') tallyYt(); stage.pc(m); }); hub.stage.onAuth((r) => { toast(r.ok ? 'YouTube is gekoppeld' : 'Koppelen lukte niet: ' + r.why); if (!$('#layer').children.length) linksSheet(); }); hub.stage.state().then((x) => stage.pc({ t: 'state', state: x })); stage.onChange = shareStage; } else stageIn();
const prepTurn = () => { if (!cloud.on || cloud.status === 'gelijk') prepare(); };
setTimeout(checkMiles, 6000); setTimeout(firstShelf, 9000); setInterval(firstShelf, 60000);
setTimeout(prepTurn, PHONE ? 12000 : 5000); setInterval(prepTurn, 30 * 6e4);
/* Stil zodra je tien tellen niets doet of in een ander venster zit. */
{ let t = 0; const rust = () => document.body.classList.add('rust'), wakker = () => { clearTimeout(t); t = setTimeout(rust, 10e3); document.body.classList.remove('rust'); };
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove', 'focus']) addEventListener(e, wakker, { passive: true, capture: e !== 'focus' }); addEventListener('blur', () => { clearTimeout(t); if (!document.activeElement?.matches?.('webview,iframe')) rust(); }); document.hasFocus() ? wakker() : rust(); }
/** Voor het verversen op de iPhone: waar je bent, en of je ergens midden in zit. */
const here = () => page, busyNow = () => !!($('#layer').children.length || dockEdit || document.querySelector('.fly,.draft') || [...document.querySelectorAll('#ask textarea,#view input,#view textarea')].some((x) => x === document.activeElement || (x.tagName === 'TEXTAREA' && x.value)));
export { chat, here, busyNow };
