// Beweging in de hub. Een pagina wordt bij elke wijziging opnieuw opgebouwd. Dit bestand zorgt dat je dat niet als een sprong ziet:
// wat verschuift glijdt, balken en cijfers lopen door vanaf hun oude stand, en wat verdwijnt vervaagt.
// Alleen transform en opacity, dus de videokaart doet het werk. Niets loopt door als er niets gebeurt.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** still: een pagina ververst alleen. dir: er is net een ander tabblad gekozen, -1 naar links en 1 naar rechts. */
export const motion = { still: false, dir: 0, get off() { return calm.matches || document.hidden; } };
const OUT = 'cubic-bezier(.2,.8,.2,1)', SOFT = 'cubic-bezier(.3,.7,.1,1)';
const ROWS = '.card,.task,.idea,.line,.vid,.doc,.clip,.al,.mail,.set,.rpb', BARS = '.bar i,.prog i,.cols .st', NUMS = '.big,.rbig', SWITCH = '.ck,.sw';

/* ---------- een pagina ververst ---------- */
let pressed = null;
document.addEventListener('click', (e) => { const n = e.target.closest?.(SWITCH); if (n) pressed = { n, on: n.classList.contains('on'), t: performance.now() }; }, true);
const name = (n) => n.dataset.id || n.classList[0] + '|' + (n.querySelector('h3,.t,.cut')?.textContent || n.textContent).replace(/[\d.,]+/g, '#').trim().slice(0, 60);
function rows(view) {
  const map = new Map(), seen = {}; let l = [...view.querySelectorAll(ROWS)]; if (l.length > 260) l = l.slice(0, 260);
  for (const n of l) { const k = name(n), i = (seen[k] = (seen[k] || 0) + 1); map.set(k + '#' + i, n); } return map;
}
const all = (view, s) => [...view.querySelectorAll(s)];
/** Onthoudt hoe de pagina er nu uitziet. */
export function capture(view) {
  if (motion.off || !view.firstElementChild) return null; const box = view.getBoundingClientRect(), recent = pressed && performance.now() - pressed.t < 900 ? pressed : null;
  return { box, rows: new Map([...rows(view)].map(([k, n]) => [k, { n, r: n.getBoundingClientRect() }])), bars: all(view, BARS).map((n) => n.getBoundingClientRect()), nums: all(view, NUMS).map((n) => n.textContent), sw: all(view, SWITCH).map((n) => (recent?.n === n ? recent.on : n.classList.contains('on'))) };
}
const whole = (s) => (/^\d{1,3}(\.\d{3})*$/.test(s) ? +s.replaceAll('.', '') : null);
function count(n, a, b) { const t0 = performance.now(), to = n.textContent, step = (t) => { if (!n.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / 700)); n.textContent = p < 1 ? Math.round(a + (b - a) * (1 - (1 - p) ** 4)).toLocaleString('nl-NL') : to; if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
/** Laat de nieuwe pagina vanuit de oude stand naar zijn plek lopen. */
export function settle(was, view) {
  if (!was || motion.off) return; const now = rows(view), moved = new Map(), box = view.getBoundingClientRect(), seen = (r) => r.width && r.bottom > box.top - 60 && r.top < box.bottom + 60;
  const same = [...now.keys()].filter((k) => was.rows.has(k)).length, little = same >= Math.min(now.size, was.rows.size) * 0.6;
  // Eerst alles meten, dan pas bewegen. Anders rekent de browser de hele pagina telkens opnieuw door.
  const plan = [...now].map(([k, n]) => [k, n, n.getBoundingClientRect()]); let fresh = 0;
  if (little) for (const [k, n, r] of plan) {
    const o = was.rows.get(k)?.r, up = moved.get(n.parentElement?.closest(ROWS)) || [0, 0]; if (!seen(r) && !(o && seen(o))) continue;
    if (!o) { if (was.rows.size && !moved.has(n.parentElement?.closest(ROWS))) n.animate([{ opacity: 0, transform: 'translateY(-.5rem) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(fresh++, 6) * 30, easing: OUT, fill: 'backwards' }); moved.set(n, [0, 0]); continue; }
    const dx = o.x - r.x, dy = o.y - r.y, x = dx - up[0], y = dy - up[1]; moved.set(n, [dx, dy]); if ((Math.abs(x) > 1.5 || Math.abs(y) > 1.5) && Math.abs(y) < box.height) n.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 420, easing: SOFT });
  }
  const gone = little ? [...was.rows].filter(([k, o]) => !now.has(k) && o.r.width && o.r.top >= was.box.top - 4 && o.r.bottom <= was.box.bottom + 40 && !o.n.parentElement?.closest('.card.gone')).filter(([, o], i, l) => !l.some(([, q]) => q !== o && q.n.contains(o.n))) : [];
  if (gone.length <= 4) for (const [, o] of gone) ghost([o.n], (c) => { c.style.cssText += `;position:absolute;margin:0;left:${o.r.x}px;top:${o.r.y}px;width:${o.r.width}px;height:${o.r.height}px`; }, 'away');
  const bars = all(view, BARS), rects = bars.map((n) => n.getBoundingClientRect());
  bars.forEach((n, i) => {
    n.style.animation = 'none'; if (bars.length !== was.bars.length) return; const o = was.bars[i], r = rects[i], tall = n.classList.contains('st'), a = tall ? o.height : o.width, b = tall ? r.height : r.width;
    if (b && Math.abs(a - b) > 1) { n.style.transformOrigin = tall ? 'bottom' : 'left'; n.animate([{ transform: tall ? `scaleY(${a / b})` : `scaleX(${a / b})` }, { transform: 'none' }], { duration: 750, easing: SOFT }); }
  });
  const nums = all(view, NUMS); if (nums.length === was.nums.length) nums.forEach((n, i) => { const t = n.textContent; if (n.children.length || t === was.nums[i]) return; const a = whole(was.nums[i]), b = whole(t); if (a != null && b != null) count(n, a, b); else n.animate([{ opacity: 0, transform: 'translateY(.35rem)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: OUT }); });
  const sw = all(view, SWITCH); if (sw.length === was.sw.length) sw.forEach((n, i) => { const on = n.classList.contains('on'); if (on === was.sw[i]) return; if (n.classList.contains('sw')) n.animate([{ left: on ? '.2rem' : '1.4rem' }, { left: on ? '1.4rem' : '.2rem' }], { duration: 340, easing: 'cubic-bezier(.22,1.25,.36,1)', pseudoElement: '::after' }); else if (on) n.animate([{ scale: 0.7 }, { scale: 1.22, offset: 0.45 }, { scale: 1 }], { duration: 420, easing: OUT }); });
}

/* ---------- een nieuwe pagina ---------- */
let eye = null;
/** Laat ook losse onderdelen binnenkomen, en wat onder de vouw staat pas als je ernaartoe scrolt. */
export function enter(view, dir) {
  eye?.disconnect(); eye = null; if (motion.off) return; view.style.setProperty('--ey', dir < 0 ? '-1.1rem' : '1.1rem');
  [...view.children].forEach((n, i) => { if (!n.matches('.pop,.rise') && !n.querySelector('.pop,.rise')) { n.classList.add('rise'); if (!n.style.getPropertyValue('--d')) n.style.setProperty('--d', Math.min(i, 8)); } });
  const low = view.getBoundingClientRect().bottom + 20, wait = all(view, '.pop,.rise').map((n) => [n, n.getBoundingClientRect()]).filter(([, r]) => r.height && r.top > low).map(([n]) => n); if (!wait.length) return;
  eye = new IntersectionObserver((l) => l.forEach((x) => { if (!x.isIntersecting) return; x.target.style.animationPlayState = ''; eye?.unobserve(x.target); }), { root: view, rootMargin: '30px 0px 30px 0px' });
  for (const n of wait) { n.style.setProperty('--d', 0); n.style.animationPlayState = 'paused'; eye.observe(n); }
}

/* ---------- een ander tabblad ---------- */
/** Alles wat de keuze van een tabblad nieuw neerzet, schuift binnen vanaf de kant waar het tabblad staat. */
export function swipe(from, dir, run) {
  const host = from.closest('#layer') || document.querySelector('#view'); if (motion.off || !dir || !host) return run();
  const seen = new Set(), ob = new MutationObserver((l) => {
    const add = l.flatMap((m) => [...m.addedNodes]).filter((n) => n.nodeType === 1 && n.isConnected && !n.closest('.seg,.veil,svg') && !seen.has(n)); add.forEach((n) => seen.add(n));
    add.filter((n) => !add.some((o) => o !== n && o.contains(n))).slice(0, 40).forEach((n, i) => n.animate([{ opacity: 0, transform: `translateX(${dir * 1.6}rem)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 6) * 24, easing: OUT, fill: 'backwards' }));
  });
  ob.observe(host, { childList: true, subtree: true }); motion.dir = dir; try { run(); } finally { setTimeout(() => { motion.dir = 0; }, 0); requestAnimationFrame(() => requestAnimationFrame(() => ob.disconnect())); }
}
/** Laat een markering doorglijden als het element zelf opnieuw is gemaakt. */
const spots = new Map();
export function glide(key, el, spot) {
  const o = spots.get(key), t = performance.now(); spots.set(key, { ...spot, t }); if (!o || motion.off || !spot.width || (Math.abs(o.x - spot.x) < 1 && Math.abs(o.y - spot.y) < 1 && Math.abs(o.width - spot.width) < 1)) return;
  el.animate([{ transform: `translate(${o.x - spot.x}px,${o.y - spot.y}px)`, width: o.width + 'px' }, { transform: 'none', width: spot.width + 'px' }], { duration: 460, easing: 'cubic-bezier(.22,1.15,.36,1)' });
}

/* ---------- iets verdwijnt ---------- */
/** Zet een plaatje van wat weggaat boven de pagina en laat dat vervagen. Het echte element is dan al weg, dus niets hoeft te wachten. */
export function ghost(nodes, fit, how = 'bye') {
  if (motion.off) return; nodes = nodes.filter((n) => n.nodeType === 1); if (!nodes.length || nodes.reduce((a, n) => a + n.getElementsByTagName('*').length, 0) > 1800) return;
  const box = document.createElement('div'); box.className = 'ghost ' + how; box.setAttribute('aria-hidden', 'true'); box.inert = true;
  for (const n of nodes) {
    const c = n.cloneNode(true), a = [n, ...n.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')], top = [];
    a.forEach((x, i) => { const y = b[i]; y.removeAttribute('id'); if (/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)) y.value = x.type === 'password' || x.type === 'file' ? '' : x.value; if (x.scrollTop) top.push([y, x.scrollTop]); if (x.tagName === 'CANVAS' && x.width && x.height) { try { y.getContext('2d').drawImage(x, 0, 0); } catch {} } });
    c.querySelectorAll('video,audio,iframe,webview').forEach((x) => { const d = document.createElement('div'); d.className = x.className; x.replaceWith(d); }); fit?.(c); box.append(c); box._top = [...(box._top || []), ...top];
  }
  document.body.append(box); box._top?.forEach(([y, v]) => (y.scrollTop = v)); setTimeout(() => box.remove(), 300);
}
