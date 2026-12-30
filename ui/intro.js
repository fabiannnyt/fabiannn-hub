// De openingsanimatie. Loopt terwijl de hub laadt en houdt hem niet op: is alles klaar, dan gaat het beeld vanuit de punt van het logo open.
// Een klik, tik of toets slaat hem over. Uit te zetten bij Instellingen.
const el = document.getElementById('intro'), B = document.body, KORT = 1450, t0 = performance.now(), tel = B.classList.contains('phone');
const lees = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, zet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
export const introAan = (v) => { if (v !== undefined) zet('intro', v ? 'aan' : 'uit'); return lees('intro') !== 'uit'; };
let stand = 'uit', af = null, nood = 0, gaan; const open = new Promise((ok) => (gaan = ok));

/** Op je iPhone sluit iOS de app steeds. Daarom hooguit eens per half uur, anders zit je er steeds naar te kijken. */
const mag = () => el && introAan() && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(tel && (location.hash || Date.now() - (+lees('intro-om') || 0) < 18e5));
export function speel() {
  clearTimeout(af); stand = 'loopt'; zet('intro-om', Date.now()); el.className = ''; el.hidden = false;
  el.innerHTML = `<div class="ilog" role="img" aria-label="Fabiannn Hub"><div class="itegel"><svg viewBox="0 0 512 512" aria-hidden="true"><rect class="i1" x="165" y="125" width="66" height="270" rx="22"/><rect class="i2" x="165" y="125" width="206" height="65" rx="22"/><rect class="i3" x="165" y="235" width="161" height="64" rx="22"/><circle class="i4" cx="340" cy="360" r="35.5"/></svg></div><div class="inaam">${[...'Fabiannn Hub'].map((c, i) => `<span style="--n:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div></div>`;
  void el.offsetWidth; el.classList.add('aan');
}
function weg(snel) {
  if (stand === 'open' || stand === 'uit') return; stand = 'open'; clearTimeout(nood); const p = el.querySelector('.i4')?.getBoundingClientRect(); if (p) { el.style.setProperty('--x', p.x + p.width / 2 + 'px'); el.style.setProperty('--y', p.y + p.height / 2 + 'px'); }
  el.classList.add(snel ? 'snel' : 'open'); B.classList.remove('intro'); gaan(); af = setTimeout(() => { el.hidden = true; el.replaceChildren(); }, snel ? 200 : 720);
}
let geladen = false, over = false;
/** De hub staat klaar. Geeft terug wanneer hij in beeld mag komen. */
export function klaar() { geladen = true; if (stand === 'uit') { B.classList.remove('intro'); if (el) el.hidden = true; gaan(); } else if (over) weg(true); else setTimeout(() => weg(), Math.max(0, KORT - (performance.now() - begin))); return open; }
const sla = () => { if (stand !== 'loopt') return; over = true; if (geladen) weg(true); };
let begin = t0;
/** Nog een keer, voor het voorproefje bij Instellingen. */
export function nogEens() { over = false; geladen = true; speel(); begin = performance.now(); setTimeout(() => weg(), KORT); }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, sla, { capture: true });
if (mag()) { speel(); nood = setTimeout(() => weg(true), 9000); } else { if (el) el.hidden = true; B.classList.remove('intro'); }
