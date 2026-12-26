// De pagina Server: per Minecraft-server een tabje, met spelers, joins, commands en chat elk apart.
// Alleen kijken. De hub kan niets uitvoeren op de server.
import { h, icon, nf, big, empty, segment, layer, closeLayer, toast, sheet, reduced } from './core.js';

const TABS = [['spelers', 'Spelers'], ['join', 'Joins'], ['cmd', 'Commands'], ['chat', 'Chat']];
const NONE = { join: ['user-plus', 'Nog niemand binnengekomen'], cmd: ['file-code', 'Nog geen commands'], chat: ['chat-circle-dots', 'Nog geen berichten in de game'] };
const HUES = ['#ff7f9f', '#ffb340', '#7ddc8f', '#5ac8fa', '#a98bff', '#ff9d6c', '#6fe3d6', '#f2a6ff'], hue = (s) => HUES[[...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length];
const clock = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }), dayOf = (t) => new Date(t).toDateString();
const dayText = (t) => { const d = new Date(t), y = new Date(); if (d.toDateString() === y.toDateString()) return 'Vandaag'; y.setDate(y.getDate() - 1); return d.toDateString() === y.toDateString() ? 'Gisteren' : d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }); };
const since = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? 'net binnen' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} uur${m % 60 ? ` en ${m % 60} min` : ''}`; };
const why = (e) => { const t = String(e?.message || e).replace(/^.*Error: /, ''); return /fetch|ERR_|timeout|aborted|Load failed/i.test(t) ? 'Geen internet. De hub probeert het zo weer.' : t; };
const face = (n) => h('span.pface', { style: `--c:${hue(n)}`, 'aria-hidden': 'true' }, n.replace(/[^\p{L}\p{N}]/gu, '')[0]?.toUpperCase() || '?');
/** Een server die drie minuten niets stuurt, staat uit of is de verbinding kwijt. */
export const alive = (s) => !!s?.at && Date.now() - +new Date(s.at) < 180e3;

let servers = null, sel = null, tab = 'spelers', query = '';
export function serverPage({ hub, PHONE, hidden, rerender, unhide }) {
  const top = h('div'), pane = h('div.card.pan.pop.srvp'), body = h('div.strs', {}, top, pane); let dead = false, timer = null, last = 0, first = 0, box = null, shown = '', busy = false, more = false;
  const cur = () => servers?.find((s) => s.id === sel) || servers?.[0];

  const row = (r) => {
    const t = +new Date(r.t), inn = r.s === 'join', el = h('div.sl', { class: 's-' + r.s }, h('span.faint.num', { title: new Date(t).toLocaleString('nl-NL') }, clock(t)),
      r.s === 'chat' ? h('div.grow.sel', {}, h('b', { style: `color:${hue(r.wie)}` }, r.wie || 'Server'), ' ', r.x) : r.s === 'cmd' ? h('div.grow.sel', {}, h('b', {}, r.wie || 'Console'), h('code', {}, r.x))
        : h('div.grow.row', { style: 'gap:.5rem' }, h('span.dot', { style: `--c:${inn ? '#4fd08a' : '#8d8791'}` }), h('b', {}, r.wie), h('span.dim', {}, inn ? 'kwam binnen' : 'ging weg')));
    el.day = dayOf(t); el.t = t; return el;
  };
  /** Nieuwste onderaan bij de chat, zoals je gewend bent. Bij joins en commands staat de nieuwste bovenaan. */
  const down = () => tab === 'chat';
  const days = () => { box.querySelectorAll('.sday').forEach((x) => x.remove()); let d = ''; for (const e of [...box.children]) { if (!e.day || e.day === d) continue; d = e.day; e.before(h('div.sday', {}, dayText(e.t))); } };
  const put = (rows, old) => {
    if (!rows.length) return; box.querySelector('.empty')?.remove(); const end = box.scrollHeight - box.scrollTop - box.clientHeight < 60, was = box.scrollHeight, els = (down() ? rows.slice().reverse() : rows).map(row), had = box.scrollTop;
    if (down() === !!old) box.prepend(...els); else box.append(...els); days(); last = Math.max(last, rows[0].id); first = first ? Math.min(first, rows.at(-1).id) : rows.at(-1).id;
    if (down()) { if (old) box.scrollTop = had + box.scrollHeight - was; else if (end || was <= box.clientHeight + 4) box.scrollTop = box.scrollHeight; } else if (!old && had > 40) box.scrollTop = had + box.scrollHeight - was;
  };
  async function load(old) {
    const s = cur(), k = tab, q = query, b = box; if (!s || !b || busy || k === 'spelers' || (k === 'cmd' && hidden())) return; busy = true;
    try { const rows = await hub.server('log', { id: s.id, s: k, q, ...(old ? { voor: first } : last ? { na: last } : {}) }); if (dead || b !== box) return; if (!last || old) more = rows.length === 200; put(rows, old); if (!box.children.length) box.append(q ? empty('magnifying-glass', 'Niets gevonden') : empty(...NONE[k])); } finally { busy = false; }
  }
  function open() {
    const s = cur(); last = first = 0; more = false; busy = false; box = null; if (!s) return pane.replaceChildren(servers ? start() : h('div.empty', {}, 'Even kijken'));
    const find = h('input.in', { type: 'search', placeholder: 'Zoek op naam of tekst', 'aria-label': 'Zoeken in de lijst', value: query, oninput: (e) => { clearTimeout(find.t); find.t = setTimeout(() => { query = e.target.value.trim(); fresh(); }, 350); } });
    const seg = segment(TABS, tab, (x) => { if (tab !== x) query = ''; tab = x; open(); });
    const fresh = () => { last = first = 0; busy = false; box = h('div.cl.slog'); box.onscroll = () => { if (more && (down() ? box.scrollTop < 80 : box.scrollHeight - box.scrollTop - box.clientHeight < 80)) load(true).catch(() => {}); }; pane.lastChild.replaceWith(box); load().catch((e) => box.isConnected && box.replaceChildren(empty('warning', 'Laden lukte niet', why(e)))); };
    pane.replaceChildren(h('div.row.panh.srvh', {}, seg, tab !== 'spelers' && find), h('div')); if (tab === 'spelers') { box = h('div.cl'); pane.lastChild.replaceWith(box); shown = ''; people(); }
    else if (tab === 'cmd' && hidden()) pane.lastChild.replaceWith(h('div.lock', {}, icon('eye-slash'), h('b', {}, 'Commands zijn verborgen'), h('div.dim', {}, 'Streammodus staat aan, zodat kijkers ze niet zien.'), h('button.pill.w', { onclick: unhide }, 'Toch tonen'))); else fresh();
  }
  function people() {
    if (tab !== 'spelers' || !box) return; const s = cur(), l = alive(s) ? s.spelers || [] : [], k = JSON.stringify([l, alive(s), Math.floor(Date.now() / 6e4)]); if (k === shown) return; const was = shown; shown = k;
    box.replaceChildren(l.length ? h('div.pgrid', {}, l.slice().sort((a, b) => a.sinds - b.sinds).map((p, i) => h('div.pcard', { class: was || reduced.matches ? '' : 'rise', style: `--d:${i}` }, face(p.n), h('div.grow', { style: 'min-width:0' }, h('b.cut.sel', { style: 'display:block' }, p.n), h('div.dim.cut', { style: 'font-size:.78rem' }, since(p.sinds))), p.waar && h('span.tag', {}, p.waar)))) : alive(s) ? empty('users', 'Er is nu niemand online', s.piek ? `Vandaag waren er maximaal ${nf(s.piek)} tegelijk.` : null) : empty('plugs', 'De server geeft geen signaal', s.at ? `Voor het laatst gezien om ${clock(s.at)}, ${dayText(s.at).toLowerCase()}.` : 'De server heeft nog niets gestuurd.'));
  }
  const start = () => { const e = empty('hard-drives', 'Koppel je eerste server', 'Je ziet hier dan wie er speelt, wie er binnenkomt, welke commands er worden gebruikt en de chat.'); e.append(h('button.pill.w', { style: 'margin-top:.8rem', onclick: pair }, icon('plus'), 'Server koppelen')); return e; };
  let tk = '';
  function head() {
    const s = cur(), on = alive(s), n = on ? s.spelers?.length || 0 : 0, k = JSON.stringify([servers?.map((x) => [x.id, x.naam, alive(x)]), s?.id, on, n, s?.max, s?.tps, s?.piek, s?.versie]); if (k === tk) return; tk = k; if (!s) return top.replaceChildren();
    const tps = s.tps == null ? null : Math.min(20, s.tps), it = (l, v, sub) => h('div', {}, h('div.dim', { style: 'font-size:.76rem;font-weight:560' }, l), h('b.num', { style: 'font-size:1.25rem' }, v), h('div.dim.cut', { style: 'font-size:.74rem' }, sub)), sameDay = s.piek_dag === new Date().toLocaleDateString('sv-SE');
    top.replaceChildren(...[h('div.row.srvt', { role: 'tablist', 'aria-label': 'Servers' }, servers.map((x) => h('button.pill', { class: x === s ? 'w' : '', role: 'tab', 'aria-selected': String(x === s), onclick: () => { sel = x.id; query = ''; tk = ''; head(); open(); } }, h('span.dot', { class: alive(x) && x.spelers?.length ? 'live' : '', style: `--c:${alive(x) ? '#4fd08a' : '#8d8791'}` }), x.naam)), h('button.rb', { 'aria-label': 'Server koppelen', title: 'Server koppelen', onclick: pair }, icon('plus')), h('button.rb', { 'aria-label': `${s.naam} aanpassen`, title: 'Naam aanpassen of weghalen', onclick: () => edit(s) }, icon('pencil-simple'))),
      h('div.card.grn.pop.strm.srvs', {}, h('div.grow', {}, h('div.row', {}, h('span.dot', { class: on ? 'live' : '', style: `--c:${on ? '#4fd08a' : '#8d8791'}` }), h('b', {}, on ? 'Online' : 'Geen signaal')), h('div.dim.cut', {}, s.versie || s.naam)), h('div.svn', {}, h('div.big', {}, nf(n)), h('span.dim', {}, s.max ? `van ${nf(s.max)} spelers` : 'spelers')), it('Drukste moment', sameDay ? nf(s.piek) : '0', 'vandaag'), tps != null && it('Snelheid', on ? tps.toLocaleString('nl-NL', { maximumFractionDigits: 1 }) : '?', !on ? 'onbekend' : tps >= 19 ? 'loopt soepel' : tps >= 16 ? 'iets traag' : 'heeft lag'))]);
  }
  async function round() {
    clearTimeout(timer); if (dead) return;
    if (document.visibilityState === 'visible') try {
      const was = cur()?.id, had = servers?.length; servers = await hub.server('lijst'); if (dead) return; head(); if (cur()?.id !== was || had === undefined || !had !== !servers.length) open(); else if (tab === 'spelers') people(); else await load();
    } catch (e) { if (!servers) pane.replaceChildren(empty('warning', 'Dit lukt nu niet', why(e))); }
    if (!dead) timer = setTimeout(round, 5000);
  }
  function edit(s) { sheet({ title: s.naam, value: { naam: s.naam }, fields: [{ key: 'naam', label: 'Naam van het tabje' }], save: async (v) => { try { await hub.server('naam', { id: s.id, naam: v.naam }); const x = servers.find((q) => q.id === s.id); if (x) x.naam = v.naam.trim(); tk = ''; head(); toast('Opgeslagen'); } catch (e) { toast(why(e)); } }, remove: () => sure(s) }); }
  function sure(s) { setTimeout(() => layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Server weghalen' }, h('header', {}, `${s.naam} weghalen?`), h('div.body', {}, h('div', { style: 'line-height:1.5' }, 'De bewaarde joins, commands en chat van deze server gaan ook weg. Dat is niet terug te draaien. Aan de server zelf verandert niets.')), h('footer', {}, h('button.pill', { onclick: closeLayer }, 'Laat staan'), h('button.pill.w', { onclick: async () => { try { await hub.server('weg', { id: s.id }); closeLayer(); servers = servers.filter((x) => x.id !== s.id); sel = null; tk = ''; head(); open(); toast('Weggehaald'); } catch (e) { toast(why(e)); } } }, 'Weghalen')))), 0); }
  async function pair() {
    const had = (servers || []).map((s) => s.id), code = h('code.pcode', {}, 'Even wachten'), say = h('div.dim', { role: 'status' }), cmd = () => `toernooi hub ${code.textContent}`; let ok = false;
    layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Server koppelen' }, h('header', {}, 'Server koppelen', h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', {}, h('div', { style: 'line-height:1.5' }, 'Typ dit in de console van je server. De hubfunctie moet daar in een plugin zitten, zoals je toernooiplugin.'), h('div.card', { style: 'flex:none' }, h('div.dim', { style: 'font-size:.8rem;margin-bottom:.4rem' }, 'Je code, een half uur geldig'), code), h('button.pill', { onclick: () => ok && navigator.clipboard.writeText(cmd()).then(() => toast('Gekopieerd'), () => toast('Kopiëren lukte niet')) }, icon('copy'), 'Commando kopiëren'), say), h('footer', {}, h('button.pill.w', { onclick: closeLayer }, 'Klaar'))));
    try { code.textContent = await hub.server('code'); ok = true; say.textContent = 'Wachten op je server'; } catch (e) { code.textContent = 'Lukte niet'; say.textContent = why(e); return; }
    while (say.isConnected) { await new Promise((r) => setTimeout(r, 3000)); const n = servers?.find((s) => !had.includes(s.id)); if (n) { sel = n.id; tk = ''; closeLayer(); head(); open(); toast(`${n.naam} is gekoppeld`); return; } }
  }
  tk = ''; if (servers) head(); open(); round(); const wake = () => document.visibilityState === 'visible' && round(); document.addEventListener('visibilitychange', wake);
  return { body, stop() { dead = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); } };
}
