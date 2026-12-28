// Een foto, video of ander bestand van je iPhone naar je pc. Het komt daar in Claude Docs, map Van iPhone.
import { $, h, icon, layer, closeLayer, toast } from './core.js';

const plain = (e) => String(e?.message || e).replace(/^.*Error: /, ''), mb = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} kB` : `${Math.round(n / 1e6)} MB`);
const mine = (S) => (S.wants || []).filter((w) => w.rel === 'pc' && w.state !== 'weg').sort((a, b) => b.at - a.at);
const wacht = []; let bezig = false;
/** Eén voor één, ook als je het venster ondertussen sluit. */
async function door(hub) { if (bezig) return; bezig = true; for (let f; (f = wacht.shift());) { dispatchEvent(new Event('hub-wants')); await hub.naarPc.stuur(f).catch((e) => toast(plain(e))); } bezig = false; dispatchEvent(new Event('hub-wants')); }

export function naarPcSheet({ hub, S }) {
  const pick = h('input', { type: 'file', multiple: true, hidden: true, 'aria-label': 'Bestanden kiezen', onchange: () => { wacht.push(...pick.files); pick.value = ''; door(hub); } }), rows = new Map(), list = h('div.nplijst'), hint = h('div.dim', { style: 'line-height:1.5' }, "Kies foto's, video's of bestanden. Ze komen op je pc in Claude Docs, in de map Van iPhone. Houd de hub open tot alles verstuurd is.");
  const make = (w) => { const bar = h('i'), sub = h('div.dim.num'), ic = h('span.ic.c-blue', {}, icon('file')), stop = h('button.rb.sm', { 'aria-label': 'Stoppen', onclick: () => hub.naarPc.stop(w.id) }, icon('x')), box = h('div.hlbar', {}, bar), el = h('div.nprow.pop', {}, ic, h('div.grow', { style: 'min-width:0' }, h('b.cut', { style: 'display:block' }, w.name), sub, box), stop);
    return { el, paint(w) { const v = w.n ? w.done / w.n : 1, in_ = w.state === 'binnen', bad = w.state === 'fout'; bar.style.transform = `scaleX(${Math.max(0.02, v)})`; box.hidden = w.state !== 'bezig'; stop.hidden = in_ || bad; ic.className = 'ic ' + (in_ ? 'c-green' : bad ? 'c-red' : 'c-blue'); ic.replaceChildren(icon(in_ ? 'check' : bad ? 'warning' : 'file')); sub.textContent = in_ ? 'Staat op je pc' : bad ? w.why : w.state === 'klaar' ? 'Verstuurd, je pc haalt hem op zodra hij aan staat' : `Onderweg, ${Math.round(v * 100)}% van ${mb(w.size)}`; } }; };
  const paint = () => { const l = mine(S); for (const [id, r] of rows) if (!l.some((w) => w.id === id)) { r.el.remove(); rows.delete(id); } for (const w of [...l].reverse()) { let r = rows.get(w.id); if (!r) { rows.set(w.id, (r = make(w))); list.prepend(r.el); } r.paint(w); } more.hidden = !wacht.length; more.textContent = wacht.length === 1 ? 'Nog 1 bestand hierna' : `Nog ${wacht.length} bestanden hierna`; };
  const more = h('div.dim', { style: 'font-size:.8rem' });
  layer(h('div.sheet.naarpc', { role: 'dialog', 'aria-label': 'Bestand naar je pc' }, h('header', {}, h('span.grow', {}, 'Naar je pc'), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', {}, hint, more, list, pick), h('footer', {}, h('button.pill.w.grow', { style: 'justify-content:center', onclick: () => pick.click() }, icon('plus'), 'Kies bestanden'))));
  const on = () => (list.isConnected ? paint() : removeEventListener('hub-wants', on)); addEventListener('hub-wants', on); paint();
}

/** Even laten weten dat iets is aangekomen, als je het venster al dicht had. */
let seen = null;
export function meldBinnen(S) { const ids = mine(S).filter((w) => w.state === 'binnen'); if (seen) for (const w of ids) if (!seen.has(w.id) && !$('.naarpc')) toast(`${w.name} staat op je pc`); seen = new Set(ids.map((w) => w.id)); }
