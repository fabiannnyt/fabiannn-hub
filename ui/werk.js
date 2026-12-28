// Werkagenda: afspraken van je werksite tussen je eigen agenda. Alleen lezen, de hub haalt ze op je pc op.
import { h, icon, closeLayer, layer, toast } from './core.js';
export const WERK = '#0f9d8a';
/** De werkafspraken van één dag, in dezelfde vorm als je eigen afspraken. */
export const werkOn = (S, day) => (S.werk?.items || []).filter((x) => x.date === day).map(({ id, ...x }) => ({ ...x, type: 'werk', werk: id }));
const plain = (e) => e.message.replace(/^.*Error: /, ''), clock = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
const ago = (t) => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? `vandaag om ${clock(t)}` : `${d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })} om ${clock(t)}`; };
export const werkSay = (w) => (w.busy ? 'Je afspraken worden opgehaald' : { ok: () => `Bijgewerkt ${ago(w.at)}`, login: () => 'Log opnieuw in, dan haalt de hub je afspraken weer op', leeg: () => 'Je bent ingelogd, maar de hub herkent je afspraken nog niet', fout: () => w.why || 'Ophalen lukte niet' }[w.state]?.() || 'Je afspraken en installaties tussen je eigen agenda');
const frame = (title, body, foot) => layer(h('div.sheet', { role: 'dialog', 'aria-label': title }, h('header', {}, h('span.grow', {}, title), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), h('div.body', {}, body), foot && h('footer', {}, foot)));

/** Eén werkafspraak: naam, locatie en beschrijving. */
export function werkEvent(e, { web, S, until }) {
  const day = new Date(e.date + 'T00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }), f = (l, x) => h('div.f', {}, h('label', {}, l), x);
  frame(e.title, [h('div', { style: 'font-weight:600' }, day[0].toUpperCase() + day.slice(1) + (e.time ? `, ${e.time}${e.mins ? ` tot ${until(e.time, e.mins)}` : ''}` : '')),
    e.place && f('Locatie', h('div.werkt', {}, e.place)), e.note && f('Beschrijving', h('div.werkt', {}, e.note)), !e.place && !e.note && h('div.dim', {}, 'Er staat geen locatie of beschrijving bij.'),
    h('div.faint', { style: 'font-size:.76rem' }, `Van je werkagenda${S.werk?.at ? `, bijgewerkt ${ago(S.werk.at)}` : ''}. Wijzigen kan alleen daar.`)],
  e.place && [h('button.pill.w', { onclick: () => web('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(e.place)) }, icon('map-pin'), 'Route')]);
}

/** Koppelen, opnieuw inloggen en ophalen. Alleen op de pc. */
export async function werkSheet(hub) {
  const w = await hub.werk.state(), url = h('input.in', { value: w.url || '', placeholder: 'https://', 'aria-label': 'Adres van je werksite', autocomplete: 'off', spellcheck: 'false' }), run = async (fn) => { try { await fn(); return true; } catch (e) { toast(plain(e)); return false; } };
  const login = async () => { if (await run(() => hub.werk.login(url.value))) closeLayer(); };
  frame('Werkagenda', [h('div', { role: 'status' }, werkSay(w)), h('div.f', {}, h('label', {}, 'Adres van je werksite'), url),
    h('div.dim', { style: 'display:flex;flex-direction:column;gap:.5rem;font-size:.85rem' }, h('div', {}, '1. Klik op Inloggen. Je werksite gaat open in een eigen venster. Kies daar Onthoud mij als dat kan.'), h('div', {}, '2. Open je agenda en sluit het venster. Dan haalt de hub je afspraken op.'), h('div', {}, 'Daarna gaat het elke ochtend vanzelf, zolang je pc aanstaat met de hub open. To-do, end of day en daily catch-up slaat hij over.'), h('div', {}, 'De hub ziet of bewaart je wachtwoord niet. De afspraken staan ook op je iPhone, achter je eigen login.'))],
  [h('button.pill', { class: w.state === 'ok' ? '' : 'w', onclick: login }, 'Inloggen'), w.url && h('button.pill', { class: w.state === 'ok' ? 'w' : '', disabled: w.busy, onclick: () => { hub.werk.pull().catch(() => {}); closeLayer(); toast('Je afspraken worden opgehaald'); } }, 'Nu ophalen'), h('span.grow'), w.url && h('button.pill.danger', { onclick: async () => { if (await run(() => hub.werk.forget())) { closeLayer(); toast('Je werkagenda is losgekoppeld'); } } }, 'Loskoppelen')].filter(Boolean));
}
