import { heard } from './ears.js';
import P from './icons.js';
import { motion, swipe, glide, ghost } from './vloei.js';
export { motion };
const NS = 'http://www.w3.org/2000/svg';
export const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Geen beweging bij de Windows-instelling, en ook niet als een pagina alleen ververst. */
export const reduced = { get matches() { return calm.matches || motion.still; } };

/** Bouwt een element. Tekst gaat altijd via textContent, zodat chatberichten nooit als HTML draaien. */
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false));
  if (name === 'button' && !el.hasAttribute('type')) el.type = 'button';
  return el;
}
export function svg(tag, props = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) if (v != null) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}
export const icon = (n) => svg('svg', { class: 'i', viewBox: '0 0 256 256', 'aria-hidden': 'true' }, svg('path', { d: P[n] || P.file }));
export const nf = (n) => Math.round(n).toLocaleString('nl-NL');
export const short = (n) => (n >= 10000 ? (n / 1000).toLocaleString('nl-NL', { maximumFractionDigits: 0 }) + 'k' : n >= 1000 ? (n / 1000).toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + 'k' : nf(n));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateNL = (d, o = { day: 'numeric', month: 'short' }) => new Date(d).toLocaleDateString('nl-NL', o);
export function ago(t) {
  const m = (Date.now() - new Date(t)) / 60000;
  if (m < 1) return 'zojuist'; if (m < 60) return `${Math.floor(m)} min geleden`; if (m < 1440) return `${Math.floor(m / 60)} uur geleden`;
  const d = Math.floor(m / 1440); return d === 1 ? 'gisteren' : d < 30 ? `${d} dagen geleden` : dateNL(t, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function countUp(el, to, fmt = nf, ms = 1000) {
  if (reduced.matches) { el.textContent = fmt(to); return el; }
  const t0 = performance.now();
  const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = fmt(to * (1 - (1 - p) ** 4)); if (p < 1) requestAnimationFrame(step); };
  el.textContent = fmt(0); requestAnimationFrame(step);
  return el;
}
export const big = (n, fmt) => countUp(h('div.big'), n, fmt);
export function type(el, text) {
  if (reduced.matches) { el.textContent = text; return; }
  const run = (el._t = Symbol()); el.textContent = ''; el.classList.add('caret'); let i = 0;
  const tick = () => { if (el._t !== run) return; el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(tick, 26); else setTimeout(() => el._t === run && el.classList.remove('caret'), 500); };
  setTimeout(tick, 120);
}

/* ---------- grafieken ---------- */
const nice = (m) => { const p = 10 ** Math.floor(Math.log10(m || 1)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= m); };
/** Vloeiende lijn die niet door de punten heen schiet (monotone kubisch). */
function path(p) {
  const n = p.length; if (n < 2) return '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${p[0]}`;
  for (let i = 0; i < n - 1; i++) d += `C${p[i][0] + dx[i] / 3},${p[i][1] + (t[i] * dx[i]) / 3} ${p[i + 1][0] - dx[i] / 3},${p[i + 1][1] - (t[i + 1] * dx[i]) / 3} ${p[i + 1]}`;
  return d;
}
let gid = 0;
/** items: [{label, value, title, sub}] */
export function lineChart(items, { color = '#fff', onpick, marks = [], fit = false } = {}) {
  const box = h('div.chart'); const tip = h('div.tip'); let first = true, timer;
  const draw = () => {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H || !items.length) return;
    const B = 22, T = 10, R = 10; let lo = 0, max = nice(Math.max(...items.map((d) => d.value), 1));
    // Bij groei begint de as niet bij nul, anders zie je van een paar volgers erbij niets.
    if (fit) { const a = Math.min(...items.map((d) => d.value)), b = Math.max(...items.map((d) => d.value)), half = Math.max(1, nice((b - a) * 0.55)); lo = Math.max(0, Math.floor(a / half) * half); max = lo + 2 * half; if (max < b) max = lo + 2 * nice((b - lo) / 2); }
    const say = (v) => (fit && max < 1e5 ? nf(v) : short(v)), L = fit ? Math.max(38, say(max).length * 7 + 14) : 38;
    const x = (i) => (items.length < 2 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (items.length - 1)), y = (v) => T + (H - T - B) * (1 - (v - lo) / (max - lo));
    const pts = items.map((d, i) => [x(i), y(d.value)]), id = 'g' + ++gid, anim = first && !reduced.matches;
    const s = svg('svg', { role: 'img', 'aria-label': items.map((d) => `${d.title || d.label}: ${nf(d.value)}`).join(', ') });
    s.append(svg('defs', {}, svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, 'stop-color': color, 'stop-opacity': 0.42 }), svg('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0 }))));
    for (const v of [lo, (lo + max) / 2, max]) { s.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: 'currentColor', 'stroke-opacity': 0.13 })); const t = svg('text', { x: L - 8, y: y(v) + 3, 'text-anchor': 'end' }); t.textContent = say(v); s.append(t); }
    const every = Math.ceil((items.length * 52) / (W - L));
    items.forEach((d, i) => { if ((items.length - 1 - i) % every) return; const t = svg('text', { x: x(i), y: H - 3, 'text-anchor': i === items.length - 1 ? 'end' : 'middle' }); t.textContent = d.label; s.append(t); });
    const bm = Math.max(...items.map((d) => d.bar || 0));
    if (bm) items.forEach((d, i) => { if (!d.bar) return; const bw = Math.max(1.5, ((W - L - R) / items.length) * 0.62), bh = (d.bar / bm) * (H - T - B) * 0.38; s.append(svg('rect', { x: x(i) - bw / 2, y: y(lo) - bh, width: bw, height: bh, rx: Math.min(3, bw / 2), fill: 'currentColor', opacity: 0.2 })); });
    if (items.length > 1) {
      const area = svg('path', { d: path(pts) + `L${x(items.length - 1)},${y(lo)}L${x(0)},${y(lo)}Z`, fill: `url(#${id})` });
      const line = svg('path', { d: path(pts), fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round' });
      s.append(area, line);
      if (anim) requestAnimationFrame(() => {
        const len = line.getTotalLength(), e = { duration: 1300, delay: 220, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'backwards' };
        line.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], e);
        area.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], e);
      });
    }
    for (const m of marks) { const p = pts[m.i]; if (p) s.append(svg('line', { x1: p[0], x2: p[0], y1: p[1], y2: y(lo), stroke: '#ffb340', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }), svg('circle', { cx: p[0], cy: p[1], r: 5.5, fill: '#ffb340', stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1.5 })); }
    const dot = svg('circle', { r: 5, fill: '#fff', stroke: color === '#fff' ? 'rgba(0,0,0,.25)' : color, 'stroke-width': 2.5, opacity: 0 }); s.append(dot);
    let cur = -1;
    box.onmousemove = (e) => {
      const bx = box.getBoundingClientRect(), i = Math.max(0, Math.min(items.length - 1, Math.round(((e.clientX - bx.x - L) / (W - L - R)) * (items.length - 1) || 0)));
      if (i === cur) return; cur = i;
      dot.setAttribute('cx', pts[i][0]); dot.setAttribute('cy', pts[i][1]); dot.setAttribute('opacity', 1);
      tip.replaceChildren(h('b', {}, items[i].title || items[i].label), items[i].sub || nf(items[i].value));
      const half = Math.min(120, tip.offsetWidth / 2); const low = pts[i][1] < 64;
      tip.style.cssText = `opacity:1;left:${Math.max(half, Math.min(W - half, pts[i][0]))}px;top:${pts[i][1] + (low ? 14 : 0)}px;transform:translate(-50%,${low ? '0' : '-115%'})`;
    };
    box.onmouseleave = () => { cur = -1; tip.style.opacity = 0; dot.setAttribute('opacity', 0); };
    // Vinger over de grafiek schuiven werkt net als de muis.
    box.ontouchstart = box.ontouchmove = (e) => box.onmousemove(e.touches[0]);
    box.onclick = onpick ? (e) => { if (cur >= 0) { e.stopPropagation(); onpick(items[cur], cur); } } : null; box.style.cursor = onpick ? 'pointer' : '';
    box.replaceChildren(s, tip); first = false;
  };
  new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, first ? 0 : 80); }).observe(box);
  return box;
}
export function donut(parts, center) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1, r = 42, C = 2 * Math.PI * r; let acc = 0;
  const s = svg('svg', { viewBox: '0 0 110 110', class: 'donut', style: 'width:9.6rem;max-width:44%;flex:none' });
  parts.forEach((p, i) => {
    const len = Math.max(0, (p.value / total) * C - 2.5);
    const c = svg('circle', { cx: 55, cy: 55, r, stroke: p.color, 'stroke-dasharray': `${len} ${C}`, transform: `rotate(${(acc / total) * 360 - 90} 55 55)` }); acc += p.value;
    if (!reduced.matches) c.animate([{ strokeDasharray: `0 ${C}` }, { strokeDasharray: `${len} ${C}` }], { duration: 900, delay: 350 + i * 130, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    s.append(c);
  });
  const t = svg('text', { x: 55, y: 57, 'text-anchor': 'middle', style: 'font:680 17px Inter;fill:currentColor;letter-spacing:-.04em' }); t.textContent = center[0];
  const u = svg('text', { x: 55, y: 69, 'text-anchor': 'middle', style: 'font:560 8px Inter;fill:currentColor;opacity:.75' }); u.textContent = center[1];
  s.append(t, u); return s;
}

/* ---------- meldingen, lagen, formulieren ---------- */
export function toast(text, action) {
  const el = h('div.toast', {}, h('span', {}, text), action && h('button', { onclick: () => { action.run(); bye(); } }, action.label));
  const bye = () => { el.classList.add('bye'); setTimeout(() => el.remove(), 300); };
  $('#toasts').append(el); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  setTimeout(bye, action ? 9000 : 3000);
}
let back = null;
export function closeLayer() { ghost([...$('#layer').children]); $('#layer').replaceChildren(); back?.focus?.(); back = null; }
export function layer(...kids) { back = document.activeElement; $('#layer').replaceChildren(h('div.veil', { onclick: closeLayer }), ...kids); }

/** Zijvenster om iets toe te voegen of te bewerken. Velden: {key,label,kind,options,ph} */
export function sheet({ title, fields, value, save, remove, extra, after }) {
  const v = structuredClone(value), cond = [], check = () => cond.forEach(([el, when]) => (el.hidden = !when(v)));
  const body = h('div.body'), add = (f, el) => { body.append(el); if (f.when) cond.push([el, f.when]); if (extra && after === f.key) body.append(extra); };
  for (const f of fields) {
    if (f.kind === 'opts' || f.kind === 'multi') {
      const many = f.kind === 'multi', has = (id) => (many ? v[f.key].includes(id) : v[f.key] === id), set = h('div.opts', { role: 'group', 'aria-label': f.label });
      const paint = () => set.replaceChildren(...f.options.map(([id, l]) => h('button', { class: has(id) ? 'on' : '', 'aria-pressed': String(has(id)), onclick: () => { v[f.key] = !many ? id : has(id) ? v[f.key].filter((x) => x !== id) : [...v[f.key], id]; paint(); check(); } }, l)));
      paint(); add(f, h('div.f', {}, h('label', {}, f.label), set)); continue;
    }
    const inp = h(f.kind === 'area' ? 'textarea.in' : 'input.in', { type: f.kind === 'area' ? null : f.kind || 'text', placeholder: f.ph || '', id: 'f-' + f.key, oninput: (e) => { v[f.key] = e.target.value; } });
    inp.value = v[f.key] ?? '';
    add(f, h('div.f', {}, h('label', { for: 'f-' + f.key }, f.label), f.mic ? h('div.saybox.klein', {}, inp, f.mic(inp, () => { v[f.key] = inp.value; })) : inp));
  }
  check();
  if (extra && !after) body.append(extra);
  const ok = async () => { await heard(); if (!el.isConnected) return; const need = fields[0]; if (!String(v[need.key] || '').trim()) { toast(`${need.label} is nog leeg`); $('#f-' + need.key)?.focus(); return; } closeLayer(); save(v); };
  const el = h('div.sheet', { role: 'dialog', 'aria-label': title, onkeydown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.target.tagName === 'INPUT')) { e.preventDefault(); ok(); } } },
    h('header', {}, title, h('button.rb', { onclick: closeLayer, 'aria-label': 'Sluiten' }, icon('x'))), body,
    h('footer', {}, h('button.pill.w', { onclick: ok }, 'Opslaan'), h('button.pill', { onclick: closeLayer }, 'Annuleren'), h('span.grow'), remove && h('button.pill.danger', { onclick: () => { closeLayer(); remove(); }, 'aria-label': 'Verwijderen' }, icon('trash'))));
  layer(el); setTimeout(() => body.querySelector('.in')?.focus(), 60);
}
export function segment(options, cur, pick) {
  const i = h('i'), el = h('div.seg'), key = options.map((o) => o[1]).join('|'); let at = String(cur);
  const place = (id) => [...el.querySelectorAll('button')].forEach((b) => { const on = b.dataset.id === String(id); b.classList.toggle('on', on); if (on) { i.style.left = b.offsetLeft + 'px'; i.style.width = b.offsetWidth + 'px'; } });
  el.append(i, ...options.map(([id, l]) => h('button', { 'data-id': id, onclick: () => { const l = options.map((o) => String(o[0])), dir = Math.sign(l.indexOf(String(id)) - l.indexOf(at)); at = String(id); place(id); swipe(el, dir, () => pick(id)); } }, l)));
  requestAnimationFrame(() => { i.style.transition = 'none'; place(at); glide(key, i, { x: i.offsetLeft, y: 0, width: i.offsetWidth }); requestAnimationFrame(() => (i.style.transition = '')); });
  return el;
}
export const empty = (ic, t, s) => h('div.empty', {}, icon(ic), h('b', {}, t), s && h('div', {}, s));
/** Houdt een stukje van de pagina bij zolang het er staat. Is het weg, dan wordt alles opgeruimd, anders blijft elke oude pagina in het geheugen. */
const gevolgd = new Set();
export function follow(el, paint, event, ms) {
  const f = { weg: () => { clearInterval(t); removeEventListener(event, on); gevolgd.delete(f); }, el, van: Date.now() }, on = () => { if (!el.isConnected && Date.now() - f.van > 2000) return f.weg(); paint(); }, t = ms ? setInterval(on, ms) : 0;
  for (const o of gevolgd) if (!o.el.isConnected && Date.now() - o.van > 2000) o.weg(); // wat van een vorige pagina is meteen weg
  gevolgd.add(f); addEventListener(event, on); paint(); return el;
}
