// "Doe jij deze": een taak aan Claude geven. De stand komt uit de verzameling `claude` (veld taak), het resultaat uit Voorbeelden.
import { h, icon, ago, layer, closeLayer, toast } from './core.js';

/** Waar staat deze taak bij Claude? */
export function doeStand(S, t) {
  if (!t.claude || t.done) return null; const c = (Array.isArray(S.claude) ? S.claude : []).find((x) => x.taak === t.id), v = S.previews.filter((p) => p.task === t.id && p.versions?.length).map((p) => p.versions.at(-1)).filter((x) => x.at > t.claude).sort((a, b) => b.at - a.at)[0];
  if (v?.state === 'wacht') return { k: 'klaar', t: 'Claude is klaar. Keur het goed, dan gaat hij van je lijst', zien: true };
  if (c?.state === 'wacht' && c.at > t.claude) return { k: 'vraag', t: c.vraag || 'Claude heeft een vraag' };
  if (c?.state === 'klaar' && c.at > t.claude) return { k: 'af', t: c.tekst || 'Claude is klaar. Klopt het?' };
  const n = c?.stappen?.length; if (c?.state === 'bezig') return { k: 'bezig', t: n ? `Claude is bezig, stap ${Math.min(n, c.stap || 1)} van ${n}: ${c.stappen[Math.min(n, c.stap || 1) - 1]}` : 'Claude is bezig' };
  return { k: 'bezig', t: `Doorgegeven aan Claude, ${ago(t.claude)}` };
}
/** De knop op de regel van een taak. */
export const doeKnop = (t, vraag, kort) => !t.claude && !t.done && h('button.pill.sm.doe', { 'aria-label': `Laat Claude dit doen: ${t.title}`, title: 'Laat Claude dit doen', onclick: (e) => { e.stopPropagation(); vraag(t); } }, icon('sparkle'), !kort && 'Doe jij deze');
export const doeRegel = (st) => st && h('div.doest', { class: 'k-' + st.k }, icon(st.k === 'bezig' ? 'sparkle' : st.k === 'vraag' ? 'chat-circle-dots' : 'check'), h('span', {}, st.t));

export function doeVraag({ t, naam, hub, put, save, re, mic, plain, linkClaude, start }) {
  const box = h('textarea.in', { rows: 4, placeholder: 'Bijvoorbeeld: gebruik de stijl van seizoen 1', 'aria-label': 'Wat moet Claude weten' }), knop = h('button.pill.w', { onclick: stuur }, icon('sparkle'), 'Ga maar doen');
  async function stuur() {
    knop.disabled = true; const extra = box.value.trim();
    try {
      await hub.wens({ op: 'send', text: `Doe deze taak uit de hub voor Fabiannn.\nTaak: ${t.title} (id ${t.id})${naam ? `\nProject: ${naam}` : ''}${t.due ? `\nDeadline: ${t.due}` : ''}${t.note ? `\nNotities: ${String(t.note).slice(0, 1500)}` : ''}${extra ? `\nErbij gezegd: ${extra.slice(0, 1200)}` : ''}\nLaat je voortgang zien met hub_claude (veld taak = ${t.id}) en zet het resultaat als voorbeeld bij deze taak. Is er niets te laten zien, zet hub_claude dan op klaar met in tekst wat je deed. Versturen, betalen, plaatsen of verwijderen alleen na een ja.` });
      start?.(); put('tasks', t.id, { claude: Date.now() }); save('tasks'); closeLayer(); toast('Claude gaat ermee aan de slag'); re();
    } catch (e) { knop.disabled = false; /Koppel Claude/.test(e.message) ? linkClaude() : toast(plain(e)); }
  }
  layer(h('div.sheet', { role: 'dialog', 'aria-label': 'Claude doet deze taak' }, h('header', {}, 'Claude doet deze taak', h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))),
    h('div.body', {}, h('div', { style: 'font-size:1.1rem;font-weight:620;line-height:1.4' }, t.title), naam && h('div.dim', { style: 'margin:.2rem 0 1.2rem' }, naam), h('div.f', {}, h('label', {}, 'Moet Claude nog iets weten? Mag leeg blijven'), h('div.saybox.klein', {}, box, mic?.(box, () => {}))),
      h('div.dim', { style: 'line-height:1.5;font-size:.85rem' }, 'Je ziet bij de taak hoe ver hij is. Het resultaat komt bij Voorbeelden. Keur je het goed, dan gaat de taak vanzelf van je lijst.')), h('footer', {}, knop)));
}
