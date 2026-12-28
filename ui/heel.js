// Een clip in volle kwaliteit van je pc naar je iPhone: de knop in het venster van een clip, en de rij met wat onderweg is.
import { h, icon, toast } from './core.js';

const plain = (e) => String(e?.message || e).replace(/^.*Error: /, ''), mb = (n) => `${Math.round(n / 1e6)} MB`;
const active = (S) => (S.wants || []).filter((w) => /^heel:/.test(w.rel) && ['vraag', 'bezig', 'klaar'].includes(w.state));
/** Hoe ver is hij, van 0 tot 1. Op de telefoon tellen versturen en ophalen allebei mee. */
const far = (hub, PHONE, w) => (!w.n ? 0 : PHONE ? ((w.done || 0) + hub.clips.heel.have(w.id)) / (2 * w.n) : (w.done || 0) / w.n);
/** Houdt een stukje van de pagina bij zolang het zichtbaar is. */
const follow = (el, paint) => { let seen = false; const on = () => { if (el.isConnected) seen = true; else if (seen) return removeEventListener('hub-wants', on); paint(); }; addEventListener('hub-wants', on); paint(); return el; };
const meter = () => { const i = h('i'); return { el: h('div.hlbar', {}, i), set: (v) => { i.style.transform = `scaleX(${Math.max(0.02, Math.min(1, v))})`; } }; };

async function bewaar(hub, id) { try { if (await hub.clips.heel.bewaar(id)) { hub.clips.heel.stop(id); toast('Klaar, hij is van je pc naar je iPhone'); } } catch (e) { toast(plain(e)); } }
const haal = (hub, id) => hub.clips.heel.get(id).catch((e) => toast(plain(e)));

export function heelKnop({ hub, PHONE, S, x }) {
  const bar = meter(), text = h('span.grow'), pct = h('b.num'), stop = h('button.rb', { 'aria-label': 'Stoppen', title: 'Stoppen' }, icon('x')), info = h('div.hlinfo', {}, h('div.row', {}, text, pct, stop), bar.el), knop = h('button.pill.w.hlgo'), el = h('div.heel', {}, knop, info);
  let failed = '';
  const vraag = async () => { knop.disabled = true; try { const id = await hub.clips.stuur(x.id); if (PHONE) haal(hub, id); } catch (e) { toast(plain(e)); } knop.disabled = false; };
  return follow(el, () => {
    const w = active(S).find((y) => y.rel === 'heel:' + x.id), file = PHONE && w && hub.clips.heel.file(w.id), busy = PHONE && w && hub.clips.heel.busy(w.id), bad = !PHONE && (S.wants || []).find((y) => y.rel === 'heel:' + x.id && y.state === 'fout');
    if (bad && bad.id !== failed) { failed = bad.id; if (Date.now() - bad.at < 3e5) toast(bad.why); }
    const show = file ? 'bewaar' : !w ? 'vraag' : PHONE && w.state === 'klaar' && !busy ? 'haal' : 'bezig';
    knop.hidden = show === 'bezig'; info.hidden = show !== 'bezig';
    if (show === 'bezig') {
      const v = far(hub, PHONE, w), ready = !PHONE && w.state === 'klaar'; bar.set(v); pct.textContent = ready ? '' : `${Math.round(v * 100)}%`; bar.el.hidden = ready;
      text.textContent = ready ? 'Staat klaar op je iPhone, bij Clips' : w.state === 'vraag' ? (PHONE ? 'Je pc zoekt hem op' : 'Hij gaat zo op weg') : PHONE ? 'Hij komt naar je iPhone' : 'Hij gaat naar je iPhone'; stop.onclick = () => hub.clips.stop(w.id); return;
    }
    if (knop.dataset.k !== show) { knop.dataset.k = show; knop.replaceChildren(icon(show === 'bewaar' ? 'check' : PHONE ? 'download-simple' : 'device-mobile'), show === 'bewaar' ? "Zet in Foto's" : PHONE ? `Bewaar op je iPhone, ${mb(x.size)}` : 'Stuur naar iPhone'); }
    knop.onclick = show === 'bewaar' ? () => bewaar(hub, w.id) : show === 'haal' ? () => haal(hub, w.id) : vraag;
  });
}

/** Boven de clips: wat er onderweg is of klaarstaat. Leeg betekent niets op de pagina. */
export function heelRij({ hub, PHONE, S, photo }) {
  const rows = new Map(), el = h('div.hlrij');
  const make = (w) => {
    const x = (S.clips?.list || []).find((y) => 'heel:' + y.id === w.rel), bar = meter(), sub = h('div.dim.num'), go = h('button.pill.w.sm'), stop = h('button.rb', { 'aria-label': 'Weghalen', title: 'Weghalen', onclick: () => hub.clips.stop(w.id) }, icon('x')), pic = x ? photo(x) : h('div.cpic', {}, icon('film-strip'));
    const row = h('div.card.hlrow.pop', {}, pic, h('div.grow', { style: 'min-width:0' }, h('b.cut', { style: 'display:block' }, String(w.name || x?.name || 'Clip').replace(/\.[^.]+$/, '')), sub, bar.el), go, stop);
    return { row, paint(w) {
      const file = PHONE && hub.clips.heel.file(w.id), busy = PHONE && hub.clips.heel.busy(w.id), v = far(hub, PHONE, w), wait = PHONE && w.state === 'klaar' && !busy && !file; bar.set(v); bar.el.hidden = !!file || wait || (!PHONE && w.state === 'klaar'); go.hidden = !(file || wait);
      sub.textContent = file ? 'Binnen, in volle kwaliteit' : wait ? `Klaar om te bewaren, ${mb(w.size)}` : w.state === 'klaar' && !PHONE ? 'Staat klaar op je iPhone, bij Clips' : w.state === 'vraag' ? 'Gaat zo op weg' : `Onderweg, ${Math.round(v * 100)}% van ${mb(w.size || 0)}`;
      const t = file ? "Zet in Foto's" : 'Ophalen'; if (go.textContent !== t) go.textContent = t; go.onclick = file ? () => bewaar(hub, w.id) : () => haal(hub, w.id);
    } };
  };
  return follow(el, () => {
    const l = active(S); for (const [id, r] of rows) if (!l.some((w) => w.id === id)) { r.row.remove(); rows.delete(id); }
    for (const w of l) { let r = rows.get(w.id); if (!r) { rows.set(w.id, (r = make(w))); el.append(r.row); } r.paint(w); } el.hidden = !l.length;
  });
}
