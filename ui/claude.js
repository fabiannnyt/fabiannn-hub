// Klein blok bovenaan Voorbeelden: waar Claude mee bezig is, wat net klaar is en waar hij je nodig heeft. Alleen lezen; Claude vult het zelf via de database.
import { h, icon, ago, layer, closeLayer, toast, pad } from './core.js';
import { claudeNu } from './claude-nu.js';
const UUR = 36e5, lees = () => { try { return JSON.parse(localStorage.getItem('claude-gezegd')) || {}; } catch { return {}; } };
/** Een taak waar uren niets van komt, is waarschijnlijk gestopt zonder zich af te melden. Na zes uur laten we hem los. */
export const claudeLijst = (S, nu = Date.now()) => (Array.isArray(S.claude) ? S.claude : []).filter((x) => x?.titel && !(x.bedrijf && S.settings.streamMode) && nu - x.at < (x.state === 'wacht' ? 14 * 24 : x.state === 'bezig' ? 6 : 24) * UUR);
const beantwoord = (x) => (lees()[x.id] || 0) > x.at;
export const claudeHulp = (S) => claudeLijst(S).filter((x) => x.state === 'wacht' && !beantwoord(x));
const uur = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

let vast = null, doen = null; // één blok dat blijft staan, zodat een nieuwe stand erin schuift in plaats van verspringt
const stilte = (x) => x.state === 'bezig' && Date.now() - x.at > 3 * UUR;
export function claudeBlok({ S, hub, web, mic, plain, opnieuw }) {
  const W = (x) => (x.state === 'wacht' ? (beantwoord(x) ? 3 : 0) : x.state === 'klaar' ? 2 : stilte(x) ? 4 : 1), rij = claudeLijst(S).sort((a, b) => W(a) - W(b) || (W(a) === 1 ? (b.van || b.at) - (a.van || a.at) : b.at - a.at)), kop = rij[0] && W(rij[0]) < 3 ? rij[0] : null;
  const regel = (x) => {
    const n = x.stappen?.length || 0, stap = Math.min(n, Math.max(1, x.stap || 1)), al = beantwoord(x), stil = stilte(x);
    const wat = x.state === 'wacht' ? (al ? 'Je antwoord is verstuurd' : x.vraag || 'Claude heeft je nodig') : x.state === 'klaar' ? `Klaar, ${ago(x.at)}` : stil ? `Al een tijd niets gehoord, laatst ${ago(x.at)}` : [n > 0 && `Stap ${stap} van ${n}: ${x.stappen[stap - 1]}`, x.tot > Date.now() && `klaar rond ${uur(x.tot)}`].filter(Boolean).join(', ') || `Bezig, begonnen ${ago(x.van || x.at)}`;
    const tik = x.state === 'wacht' && !al ? () => antwoord(x) : x.link ? () => web(x.link) : null;
    return h(tik ? 'button.cla-r' : 'div.cla-r', { class: x.state + (stil || al ? ' stil' : ''), 'data-id': x.id, onclick: tik }, h('span.cla-i', {}, icon(x.state === 'klaar' ? 'check' : x.state === 'wacht' ? 'chat-circle-dots' : 'sparkle')), h('span.grow', {}, h('b.cut', {}, x.titel), h('span.dim.cla-w', {}, wat)),
      x.state === 'bezig' && n > 1 && !stil && h('span.cla-b', { 'aria-hidden': 'true' }, x.stappen.map((_, i) => h('i', { class: i < stap - 1 ? 'ja' : i === stap - 1 ? 'nu' : '' }))), x.state === 'wacht' && !al && h('span.pill.w.sm', {}, 'Antwoord'));
  };
  function antwoord(x) {
    const box = h('textarea.in', { rows: 4, placeholder: 'Zeg of typ je antwoord', 'aria-label': 'Je antwoord' }), knop = h('button.pill.w', { onclick: () => stuur(box.value.trim()) }, icon('arrow-up'), 'Verstuur');
    async function stuur(t) {
      if (!t) return box.focus(); knop.disabled = true;
      try { await hub.wens({ op: 'send', text: `Antwoord uit de hub op een vraag van Claude. Taak "${x.titel}" (id ${x.id}).\nVraag: ${x.vraag || ''}\nAntwoord: ${t}` }); localStorage.setItem('claude-gezegd', JSON.stringify({ ...lees(), [x.id]: Date.now() })); closeLayer(); toast('Je antwoord is onderweg naar Claude'); opnieuw(); }
      catch (e) { knop.disabled = false; toast(plain(e)); }
    }
    layer(h('div.sheet', { role: 'dialog', 'aria-label': x.titel }, h('header', {}, h('span.cut', {}, x.titel), h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))),
      h('div.body', {}, h('div.sel', { style: 'font-size:1.05rem;font-weight:600;line-height:1.45' }, x.vraag || 'Claude heeft je nodig'), x.opties?.length > 0 && h('div.cla-o', {}, x.opties.map((o) => h('button.pill', { onclick: (e) => { e.currentTarget.classList.add('w'); stuur(o); } }, o))), h('div.saybox.klein', {}, box, mic?.(box, () => {}))), h('footer', {}, x.link && h('button.pill', { onclick: () => web(x.link) }, 'Bekijk'), knop)));
  }
  doen = (x) => (x?.state === 'wacht' ? antwoord(x) : x?.link && web(x.link)); const nieuw = !vast; vast ??= h('div.card.claude', {}, claudeNu((x) => doen(x)));
  const nu = vast.firstElementChild; while (nu.nextSibling) nu.nextSibling.remove(); vast.append(...rij.filter((x, i) => x !== kop && (x.state !== 'klaar' || rij.slice(0, i).filter((y) => y.state === 'klaar').length < 3)).map(regel));
  nu._n = rij.filter((x) => W(x) === 1).length; if (nieuw) nu.zet(kop); else { let n = 3; const straks = () => (n-- ? requestAnimationFrame(straks) : nu.zet(kop)); straks(); } // pas als het blok weer op de pagina staat, anders is er niets om te bewegen
  return vast;
}
