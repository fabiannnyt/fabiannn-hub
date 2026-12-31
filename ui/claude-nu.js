// Bovenste deel van het blok Claude: de status en de taak van dit moment. Blijft staan en schuift mee als er iets verandert.
import { h, icon, pad, reduced } from './core.js';
const NAAM = { bezig: 'Bezig', wacht: 'Vraag voor jou', klaar: 'Klaar', rust: 'Even vrij' }, ICO = { bezig: 'sparkle', wacht: 'chat-circle-dots', klaar: 'check', rust: 'sparkle' };
const uur = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** Wisselt tekst: de oude schuift omhoog weg, de nieuwe komt van onderen. Na afloop gaan de klassen eraf, zodat er niets opnieuw speelt als de pagina ververst. */
function wissel(vak, sleutel, maak) {
  if (vak._s === sleutel) return; const eerst = vak._s === undefined || reduced.matches; vak._s = sleutel;
  for (const o of [...vak.children]) { if (eerst) { o.remove(); continue; } o.classList.remove('in2'); o.classList.add('uit'); o.setAttribute('aria-hidden', 'true'); setTimeout(() => o.remove(), 220); }
  const n = h('span', { class: eerst ? '' : 'in2' }, maak()); n.onanimationend = (e) => { if (e.target === n) n.classList.remove('in2'); }; vak.append(n);
}
export function claudeNu(actie) {
  const ic = h('span.cnu-ic.cnw'), t = h('div.cnu-t.cnw'), s = h('div.cnu-s.cnw'), balk = h('div.cnu-b', { 'aria-hidden': 'true' }), l = h('span.cnw.grow'), r = h('span.cnw.cnu-r'), pil = h('span.cnw', { role: 'status' }), knop = h('button.pill', { onclick: () => actie(el._x) }), voet = h('div.cnu-v.dim', {}, l, r);
  const el = h('div.cnu', {}, h('div.row', {}, h('h3.grow', {}, 'Claude'), h('span.cnu-p', {}, h('i'), pil)), h('div.cnu-m', {}, ic, h('div.grow', {}, t, s)), balk, voet, h('div.cnu-a', {}, knop));
  el.zet = (x) => {
    const van = el.offsetHeight; el._x = x;
    const k = x?.state || 'rust', st = x?.stappen || [], n = st.length, i = k === 'klaar' ? n : Math.min(n, Math.max(1, x?.stap || 1)) - 1;
    el.dataset.k = k; const wat = k === 'bezig' && el._n > 1 ? `${el._n} taken bezig` : NAAM[k]; wissel(pil, wat, () => wat); wissel(ic, k, () => icon(ICO[k]));
    const titel = x?.titel || 'Klaar voor een nieuwe taak', sub = k === 'bezig' ? st[i] || 'Aan het werk' : k === 'wacht' ? x.vraag || 'Claude heeft je nodig' : k === 'klaar' ? x.tekst || 'Alles is af' : 'Zeg maar wat je wilt';
    wissel(t, titel, () => titel); wissel(s, sub, () => sub);
    if (balk.children.length !== n) balk.replaceChildren(...st.map(() => h('b', {}, h('i'))));
    [...balk.children].forEach((b, j) => (b.className = k === 'klaar' || j < i ? 'ja' : j === i ? 'nu' : '')); balk.hidden = !n;
    const a = !n ? '' : k === 'klaar' ? `${n} van ${n} stappen` : `Stap ${i + 1} van ${n}`, z = k === 'klaar' ? `om ${uur(x.at)}` : k === 'bezig' && x.tot > Date.now() ? `klaar rond ${uur(x.tot)}` : '';
    wissel(l, a, () => a); wissel(r, z, () => z); voet.hidden = !a && !z;
    const w = k === 'wacht' ? 'Antwoord' : x?.link ? 'Bekijk' : ''; knop.parentNode.hidden = !w; if (w) knop.textContent = w; knop.classList.toggle('w', k === 'wacht');
    const naar = el.offsetHeight; if (van && van !== naar && !reduced.matches) el.animate([{ height: van + 'px' }, { height: naar + 'px' }], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  return el;
}
