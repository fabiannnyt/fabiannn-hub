// De snelbalk op Overzicht: Spotify van je pc, OBS bedienen en iets naar je pc sturen. Eén regel, zodat het overzicht rustig blijft.
import { $, h, icon, layer, closeLayer, toast } from './core.js';

/** Een tik is meteen te zien. Meldt de pc daarna nog even de oude stand, dan blijft jouw tik staan tot hij klaar is. */
let hold = [], binnen = 0, echt = null, vanaf = Date.now();
document.addEventListener('visibilitychange', () => { if (!echt || Date.now() - binnen > 45e3) vanaf = Date.now(); });
const erop = (k, { wat, op, x }) => { const o = k.obs, m = k.muziek; if (wat === 'obs' && o) { if (op === 'scene') o.scene = x; if (op === 'opname') o.opname ||= Date.now(); if (op === 'opnamestop') o.opname = 0; if (op === 'micaan' || op === 'micuit') o.mic = op === 'micaan'; } if (wat === 'muziek' && m && (op === 'speel' || op === 'pauze') && m.play !== (op === 'speel')) { m.pos = pos(m); m.at = Date.now(); m.play = op === 'speel'; } return k; };
const toon = (S) => { hold = hold.filter((h) => Date.now() - h.t < 4000); S.knoppen = hold.reduce(erop, structuredClone(echt || {})); dispatchEvent(new Event('hub-knoppen')); };
export function knopDoe({ S, hub, PHONE }, wat, op, x) {
  hold = hold.filter((h) => !(h.wat === wat && h.op.slice(0, 3) === op.slice(0, 3))); hold.push({ wat, op, x, t: Date.now() }); toon(S); setTimeout(() => toon(S), 4100); Promise.resolve(hub.knop(wat, op, x)).catch(() => toast('Dat lukte niet'));
}
/** Nieuwe stand van de pc. Op de telefoon telt hij alleen als de pc net nog van zich liet horen. */
export function knopIn(S, v, PHONE) {
  const was = echt?.obs, o = v?.obs; if (was && o) { if (o.clip > was.clip) toast('Clip bewaard'); if (o.foutnr > was.foutnr) toast(o.fout); }
  echt = v; binnen = Date.now(); if (PHONE && (!v?.gezien || Date.now() - v.gezien > 45e3)) echt = null; toon(S);
}
const oud = () => echt && Date.now() - Math.max(binnen, echt.gezien || 0) > 45e3;

const K = (S) => S.knoppen || {}, time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Waar het nummer nu is. De pc meldt het af en toe, daartussen telt de hub zelf door. */
const pos = (m) => Math.min(m.len || 0, (m.pos || 0) + (m.play ? (Date.now() - m.at) / 1000 : 0));
const follow = (el, paint, ms) => { let seen = false; const on = () => { if (el.isConnected) seen = true; else if (seen) { clearInterval(t); return removeEventListener('hub-knoppen', on); } paint(); }, t = ms ? setInterval(on, ms) : 0; addEventListener('hub-knoppen', on); paint(); return el; };

function spotify({ S, doe, PHONE, wacht }) {
  const hoes = h('div.sphoes', {}, icon('spotify-logo')), t = h('b.cut'), a = h('div.dim.cut'), bar = h('i'), play = h('button.rb.spplay', { onclick: () => doe('muziek', K(S).muziek?.play ? 'pauze' : K(S).muziek ? 'speel' : 'open') }), knop = (ic, l, w) => h('button.rb', { 'aria-label': l, title: l, onclick: () => doe('muziek', w) }, icon(ic));
  let was = '';
  const el = h('div.card.snsp.pop', {}, hoes, h('div.grow.spin', {}, t, a), h('div.row.spk', {}, knop('skip-back', 'Vorige', 'vorige'), play, knop('skip-forward', 'Volgende', 'volgende')), h('div.spbar', {}, bar)); return follow(el, () => {
    const m = K(S).muziek; t.textContent = m?.titel || 'Spotify'; a.textContent = m ? m.artiest : PHONE && !echt ? wacht() : 'Speelt nog niets op je pc'; play.disabled = PHONE && !echt; el.classList.toggle('leeg', !m); const p = m?.play ? 'pause' : 'play'; if (play.dataset.i !== p) { play.dataset.i = p; play.replaceChildren(icon(p)); play.setAttribute('aria-label', m?.play ? 'Pauze' : 'Afspelen'); }
    bar.style.transform = `scaleX(${m?.len ? pos(m) / m.len : 0})`; if (m && was !== m.hoes) { was = m.hoes; hoes.replaceChildren(m.hoes ? h('img', { src: m.hoes, alt: '' }) : icon('spotify-logo')); }
  }, 1000);
}
export function obsSheet({ S, doe }) {
  const scenes = h('div.obsc'), rec = h('button.obsk'), mic = h('button.obsk'), clip = h('button.obsk', { onclick: () => doe('obs', 'clip') }, h('span.ic.c-pink', {}, icon('film-strip')), h('b', {}, 'Clip bewaren'), h('span.dim', {}, 'Laatste 2 minuten')), st = h('span.dim');
  layer(h('div.sheet.obs', { role: 'dialog', 'aria-label': 'OBS' }, h('header', {}, h('div.grow', {}, h('div', {}, 'OBS'), st), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', {}, h('div.sec', {}, 'Scène'), scenes, h('div.sec', {}, 'Snel'), h('div.obsg', {}, rec, mic, clip))));
  let sig = '';
  follow(scenes, () => {
    const o = K(S).obs; st.textContent = !o ? 'OBS staat uit' : o.live ? 'Je bent live' : 'Niet live'; if (!o) return scenes.replaceChildren(h('div.dim', {}, 'Open OBS op je pc, dan verschijnen je scènes hier.'));
    const s = o.scenes.join('|'); if (s !== sig) { sig = s; scenes.replaceChildren(...o.scenes.map((n) => h('button', { 'data-n': n, onclick: () => doe('obs', 'scene', n) }, h('i'), h('span.cut', {}, n)))); } for (const b of scenes.children) b.classList.toggle('on', b.dataset.n === o.scene);
    rec.replaceChildren(h('span.ic', { class: o.opname ? 'c-red live' : 'c-black' }, icon('record')), h('b', {}, o.opname ? 'Stop opname' : 'Opnemen'), h('span.dim.num', {}, o.opname ? time((Date.now() - o.opname) / 1000) : 'Staat uit')); rec.onclick = () => doe('obs', o.opname ? 'opnamestop' : 'opname');
    mic.replaceChildren(h('span.ic', { class: o.mic ? 'c-green' : 'c-red' }, icon(o.mic ? 'microphone' : 'microphone-slash')), h('b', {}, 'Microfoon'), h('span.dim', {}, o.mic ? 'Aan' : 'Gedempt')); mic.onclick = () => doe('obs', o.mic ? 'micuit' : 'micaan'); mic.hidden = o.mic == null;
  }, 1000);
}
/** `stream`: de versie voor de pagina Stream, zonder de tegel voor bestanden. */
export function snelbalk({ S, PHONE, doe, hub, naarPc, stream }) {
  const wacht = () => (Date.now() - vanaf < 12e3 ? 'Verbinden met je pc' : 'Je pc staat uit of de hub is dicht');
  const tile = (cls, ic, t, run) => { const s = h('div.dim.cut'); return [h('button.card.sntile.pop', { onclick: run }, h('span.ic', { class: cls }, icon(ic)), h('div', { style: 'min-width:0' }, h('b.cut', { style: 'display:block' }, t), s)), s]; };
  const [obs, os] = tile('c-black', 'webcam', 'OBS', () => obsSheet({ S, doe })), [pc, ps] = tile('c-blue', PHONE ? 'upload-simple' : 'device-mobile', PHONE ? 'Naar je pc' : 'Van je iPhone', naarPc); ps.textContent = PHONE ? "Foto's en bestanden" : 'Laatste bestanden';
  return follow(h('div.snel', { class: stream || '' }, spotify({ S, doe, PHONE, wacht }), obs, !stream && pc), () => {
    if (PHONE) { if (document.visibilityState === 'visible') hub.knopOpen(); if (oud()) { echt = null; toon(S); return; } }
    const o = K(S).obs; os.textContent = !o ? (PHONE && !echt ? (Date.now() - vanaf < 12e3 ? 'Verbinden' : 'Pc staat uit') : 'Staat uit') : o.opname ? `${o.scene}, neemt op` : o.scene; obs.firstChild.className = 'ic ' + (o?.live || o?.opname ? 'c-red' : 'c-black'); }, 1000);
}
