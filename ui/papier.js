// Tekent facturen en offertes. Eén tekening voor alles: het voorbeeld op je scherm (SVG) en het echte bestand (PDF) zijn daardoor altijd gelijk, op pc en iPhone.
const B = 595.28, H = 841.89, M = 48; // A4 in punten
const INK = '#0F1B1E', MUT = '#56666A', KERN = '#FF5A1F', PET = '#0D5C63', TINT = '#D4E7E5', LINE = '#D9D3C6', ROOD = '#B42318', PAPER = '#F4F1EA';
const NAAM = "M125 80V30.4H137.4V36.9H139.2Q140.4 34.3 143.7 31.95Q147 29.6 153.7 29.6Q159.5 29.6 163.85 32.25Q168.2 34.9 170.6 39.55Q173 44.2 173 50.4V80H160.4V51.4Q160.4 45.8 157.65 43Q154.9 40.2 149.8 40.2Q144 40.2 140.8 44.05Q137.6 47.9 137.6 54.8V80Z M206.2 81.4Q198.8 81.4 193.15 78.25Q187.5 75.1 184.35 69.35Q181.2 63.6 181.2 55.8V54.6Q181.2 46.8 184.3 41.05Q187.4 35.3 193 32.15Q198.6 29 206 29Q213.3 29 218.7 32.25Q224.1 35.5 227.1 41.25Q230.1 47 230.1 54.6V58.9H194Q194.2 64 197.8 67.2Q201.4 70.4 206.6 70.4Q211.9 70.4 214.4 68.1Q216.9 65.8 218.2 63L228.5 68.4Q227.1 71 224.45 74.05Q221.8 77.1 217.4 79.25Q213 81.4 206.2 81.4ZM194.1 49.5H217.3Q216.9 45.2 213.85 42.6Q210.8 40 205.9 40Q200.8 40 197.8 42.6Q194.8 45.2 194.1 49.5Z M233.9 80L251.9 55L234.1 30.4H248.7L260 46.9H261.8L273.1 30.4H287.7L269.9 55L287.9 80H273.1L261.8 63.3H260L248.7 80Z M294.5 80V10H307.1V48.7H308.9L325.3 30.4H341.7L318.8 54.4L342.5 80H326.3L308.9 60.3H307.1V80Z M370.5 81.4Q363.1 81.4 357.45 78.25Q351.8 75.1 348.65 69.35Q345.5 63.6 345.5 55.8V54.6Q345.5 46.8 348.6 41.05Q351.7 35.3 357.3 32.15Q362.9 29 370.3 29Q377.6 29 383 32.25Q388.4 35.5 391.4 41.25Q394.4 47 394.4 54.6V58.9H358.3Q358.5 64 362.1 67.2Q365.7 70.4 370.9 70.4Q376.2 70.4 378.7 68.1Q381.2 65.8 382.5 63L392.8 68.4Q391.4 71 388.75 74.05Q386.1 77.1 381.7 79.25Q377.3 81.4 370.5 81.4ZM358.4 49.5H381.6Q381.2 45.2 378.15 42.6Q375.1 40 370.2 40Q365.1 40 362.1 42.6Q359.1 45.2 358.4 49.5Z M402.6 80V30.4H415V36H416.8Q417.9 33 420.45 31.6Q423 30.2 426.4 30.2H432.4V41.4H426.2Q421.4 41.4 418.3 43.95Q415.2 46.5 415.2 51.8V80Z M439.2 80V30.4H451.6V36.9H453.4Q454.6 34.3 457.9 31.95Q461.2 29.6 467.9 29.6Q473.7 29.6 478.05 32.25Q482.4 34.9 484.8 39.55Q487.2 44.2 487.2 50.4V80H474.6V51.4Q474.6 45.8 471.85 43Q469.1 40.2 464 40.2Q458.2 40.2 455 44.05Q451.8 47.9 451.8 54.8V80Z";

/* ---------- rekenen, in centen ---------- */
export const geldNL = (c) => (c < 0 ? '-' : '') + '€\u00a0' + (Math.abs(c) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const regelSom = (r) => Math.round((+r.aantal || 0) * (+r.prijs || 0));
/** Btw per tarief over de som van dat tarief, zodat afronden nooit een cent scheelt met wat er op papier staat. */
export function tel(regels, btw) {
  const per = {}; let sub = 0; for (const r of regels) { const s = regelSom(r), t = btw === 'btw' ? +(r.btw ?? 21) : 0; sub += s; per[t] = (per[t] || 0) + s; }
  const tarief = btw === 'btw' ? Object.entries(per).map(([t, over]) => ({ t: +t, over, btw: Math.round((over * t) / 100) })).sort((a, b) => b.t - a.t) : [], som = tarief.reduce((a, x) => a + x.btw, 0);
  return { sub, tarief, btw: som, totaal: sub + som };
}
export const plusDagen = (d, n) => { const x = new Date(d + 'T12:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dag = (d) => (d ? new Date(d + 'T12:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

/* ---------- letters: maten en tekens uit het lettertype zelf ---------- */
function letter(buf) {
  const v = new DataView(buf), T = {}; for (let i = 0; i < v.getUint16(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(...new Uint8Array(buf, o, 4))] = v.getUint32(o + 8); }
  const em = v.getUint16(T.head + 18), nh = v.getUint16(T.hhea + 34), n = v.getUint16(T.maxp + 4), adv = [], map = new Map();
  for (let i = 0; i < n; i++) adv.push(v.getUint16(T.hmtx + Math.min(i, nh - 1) * 4));
  for (let i = 0; i < v.getUint16(T.cmap + 2); i++) {
    const o = T.cmap + v.getUint32(T.cmap + 8 + i * 8); if (v.getUint16(o) !== 4) continue;
    const c = v.getUint16(o + 6), e = o + 14, s = e + c + 2, d = s + c, r = d + c;
    for (let k = 0; k < c; k += 2) for (let u = v.getUint16(s + k), end = v.getUint16(e + k); u <= end && u < 0xffff; u++) { const ro = v.getUint16(r + k), g = ro ? v.getUint16(r + k + ro + (u - v.getUint16(s + k)) * 2) : u; if (g) map.set(u, (g + v.getInt16(d + k)) & 0xffff); }
    break;
  }
  const box = [0, 2, 4, 6].map((x) => Math.round((v.getInt16(T.head + 36 + x) * 1000) / em)), up = Math.round((v.getInt16(T.hhea + 4) * 1000) / em), low = Math.round((v.getInt16(T.hhea + 6) * 1000) / em);
  const gid = (ch) => map.get(ch.codePointAt(0)) ?? map.get(63) ?? 0; // een teken dat het lettertype niet kent wordt een vraagteken
  return { buf, em, adv, map, box, up, low, gid, wijd: (t, size) => { let w = 0; for (const ch of t) w += adv[gid(ch)]; return (w * size) / em; } };
}
const BRON = { a: 'nk-400', b: 'nk-600', k: 'nk-kop' };
let geladen = null;
export const letters = () => (geladen ??= Promise.all(Object.entries(BRON).map(async ([k, f]) => {
  const r = await fetch(new URL(`../assets/${f}.ttf`, import.meta.url)); if (!r.ok) throw new Error('Het lettertype laden lukte niet'); const buf = await r.arrayBuffer();
  if (globalThis.FontFace) document.fonts.add(await new FontFace(f, buf.slice(0)).load()); return [k, letter(buf)];
})).then(Object.fromEntries).catch((e) => { geladen = null; throw e; }));
const schoon = (t) => String(t ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u2028-\u202e\ufeff]/g, ' ').normalize('NFC');
function breek(L, t, size, max) {
  const out = []; for (const par of schoon(t).split('\n')) {
    let line = ''; for (let w of par.split(' ')) {
      while (L.wijd(w, size) > max) { let n = w.length; while (n > 1 && L.wijd(w.slice(0, n), size) > max) n--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
      const next = line ? line + ' ' + w : w; if (line && L.wijd(next, size) > max) { out.push(line); line = w; } else line = next;
    } out.push(line);
  } return out;
}

/* ---------- de bladzijde ---------- */
const KOP = { factuur: 'Factuur', offerte: 'Offerte', credit: 'Creditfactuur' };
/** d: { soort, nr, datum, dagen, levering, kenmerk, notitie, op, van, aan, regels, proef }. Geeft bladzijden met tekenopdrachten. */
export function teken(d, F) {
  const pages = []; let ops, y; const van = d.van || {}, aan = d.aan || {}, off = d.soort === 'offerte', R = B - M, metBtw = van.btw === 'btw';
  const tx = (t, x, yy, { f = 'a', s = 9.5, c = INK, r = false } = {}) => { t = schoon(t); if (t) ops.push({ k: 't', t, x: r ? x - F[f].wijd(t, s) : x, y: yy, f, s, c }); };
  const vlak = (x, yy, w, hh, c, rr = 0) => ops.push({ k: 'r', x, y: yy, w, h: hh, c, r: rr }), lijn = (yy, c = LINE, x1 = M, x2 = R, w = 0.75) => ops.push({ k: 'l', x1, x2, y: yy, c, w });
  const mist = (v, naam) => (v ? [v, INK] : [`[${naam}]`, ROOD]);
  const nieuw = () => {
    ops = []; pages.push(ops); if (d.proef) ops.push({ k: 't', t: 'VOORBEELD', x: 92, y: 640, f: 'k', s: 84, c: '#F3EEE6', rot: 38 });
    const q = 0.3; ops.push({ k: 'logo', x: M - 5, y: 40, q });
  };
  const voet = () => pages.forEach((o, i) => {
    ops = o; lijn(H - 58); const l = [van.naam, van.kvk && 'KvK ' + van.kvk, van.btwId && 'Btw-id ' + van.btwId, van.iban && !off && van.iban, van.site].filter(Boolean).join('   ·   '); tx(l, M, H - 42, { s: 7.6, c: MUT }); if (pages.length > 1) tx(`${i + 1} van ${pages.length}`, R, H - 42, { s: 7.6, c: MUT, r: true });
  });
  const ruimte = (n) => { if (y + n <= H - 76) return false; nieuw(); y = 104; return true; };
  nieuw();
  // afzender
  let a = 52; const rij = [[van.naam, 'je bedrijfsnaam'], [van.straat, 'straat en nummer'], [[van.postcode, van.plaats].filter(Boolean).join('  '), 'postcode en plaats'], [van.email, 'e-mail'], [van.tel, ''], ['', '']];
  for (const [i, [v, n]] of rij.entries()) { if (!v && !n) continue; const [t, c] = mist(v, n); tx(t, R, a, { s: 8.6, c: v ? (i ? MUT : INK) : c, f: i ? 'a' : 'b', r: true }); a += 12.4; }
  tx(KOP[d.soort] || 'Factuur', M - 1, 152, { f: 'k', s: 31 });
  // klant links, gegevens rechts
  y = 186; tx(off ? 'Voor' : 'Aan', M, y, { s: 8, c: MUT }); let yl = y + 15; const an = [[aan.naam, 'naam van de klant', 'b'], [aan.persoon && (aan.naam ? 't.a.v. ' : '') + aan.persoon], [aan.straat, 'straat en nummer'], [[aan.postcode, aan.plaats].filter(Boolean).join('  '), 'postcode en plaats'], [aan.btwId && 'Btw-id ' + aan.btwId]];
  for (const [v, n, f] of an) { if (!v && !n) continue; const [t, c] = mist(v, n); for (const l of breek(F[f || 'a'], t, 10, 250)) { tx(l, M, yl, { s: 10, f: f || 'a', c }); yl += 14; } }
  const verval = d.datum && plusDagen(d.datum, +d.dagen || 0), soortNr = off ? 'Offertenummer' : 'Factuurnummer', mt = [[soortNr, d.nr || (off ? 'volgt bij versturen' : 'volgt bij definitief')], [off ? 'Offertedatum' : 'Factuurdatum', dag(d.datum)], d.soort !== 'credit' && [off ? 'Geldig tot en met' : 'Uiterlijk betalen', dag(verval)], !off && [d.soort === 'credit' ? 'Hoort bij factuur' : 'Geleverd', d.soort === 'credit' ? d.op : d.levering], d.kenmerk && ['Kenmerk', d.kenmerk]].filter(Boolean);
  let yr = y + 1; for (const [l, v] of mt) { tx(l, 336, yr, { s: 9, c: MUT }); const [t, c] = mist(v, 'datum of periode'); const ls = breek(F.b, t, 9, 122); ls.forEach((x, i) => tx(x, R, yr + i * 12, { s: 9, f: 'b', c: d.nr || l !== soortNr ? c : MUT, r: true })); yr += 15.5 + (ls.length - 1) * 12; }
  y = Math.max(yl, yr) + 24;
  // regels
  const X = metBtw ? { n: 352, p: 432, b: 472 } : { n: 384, p: 464 }, maxT = X.n - M - 46;
  const kop = () => { tx('Omschrijving', M, y, { s: 8, c: MUT }); tx('Aantal', X.n, y, { s: 8, c: MUT, r: true }); tx('Prijs', X.p, y, { s: 8, c: MUT, r: true }); if (metBtw) tx('Btw', X.b, y, { s: 8, c: MUT, r: true }); tx('Bedrag', R, y, { s: 8, c: MUT, r: true }); y += 8; lijn(y, INK, M, R, 1); y += 17; };
  const blok = (list, titel) => {
    if (!list.length) return; ruimte(64); if (titel) { tx(titel, M, y, { f: 'k', s: 12.5 }); y += 20; } kop();
    for (const r of list) {
      const ls = breek(F.a, r.tekst || '[omschrijving]', 9.6, maxT), hh = ls.length * 13 + 10; if (ruimte(hh)) kop();
      ls.forEach((l, i) => tx(l, M, y + i * 13, { s: 9.6, c: r.tekst ? INK : ROOD, f: i || ls.length < 2 ? 'a' : 'b' }));
      tx((+r.aantal || 0).toLocaleString('nl-NL', { maximumFractionDigits: 2 }), X.n, y, { s: 9.6, r: true }); tx(geldNL(+r.prijs || 0), X.p, y, { s: 9.6, r: true }); if (metBtw) tx(`${+(r.btw ?? 21)}%`, X.b, y, { s: 9.6, r: true }); tx(geldNL(regelSom(r)), R, y, { s: 9.6, r: true });
      y += hh - 13; lijn(y); y += 16;
    }
  };
  const som = (list, eind) => {
    const s = tel(list, van.btw), x = 336; ruimte(40 + s.tarief.length * 15 + 34); if (metBtw) { tx('Subtotaal', x, y, { c: MUT }); tx(geldNL(s.sub), R, y, { r: true }); y += 15; for (const t of s.tarief) { tx(`Btw ${t.t}% over ${geldNL(t.over)}`, x, y, { c: MUT }); tx(geldNL(t.btw), R, y, { r: true }); y += 15; } y += 2; }
    vlak(x - 14, y - 6, R - x + 14, 30, INK, 7); ops.push({ k: 'c', x: x + 1, y: y + 9, r: 3.6, c: KERN }); tx(eind, x + 12, y + 12.6, { f: 'b', s: 10, c: PAPER }); tx(geldNL(s.totaal), R - 12, y + 13, { f: 'k', s: 13, c: PAPER, r: true }); y += 46; return s;
  };
  const eens = d.regels.filter((r) => !r.maand), mnd = d.regels.filter((r) => r.maand), twee = eens.length > 0 && mnd.length > 0; let S;
  if (off && mnd.length) { if (eens.length) { blok(eens, 'Eenmalig'); som(eens, 'Eenmalig'); } blok(mnd, twee ? 'Elke maand' : ''); som(mnd, 'Per maand'); } else { blok(d.regels); S = som(d.regels, off ? 'Totaal' : d.soort === 'credit' ? 'Terug' : 'Te betalen'); }
  const klein = (t, c = INK) => { for (const l of breek(F.a, t, 9.2, R - M)) { ruimte(14); tx(l, M, y, { s: 9.2, c }); y += 13; } y += 6; };
  if (van.btw === 'kor') klein('Vrijgesteld van btw op grond van de kleineondernemersregeling (artikel 25 Wet op de omzetbelasting 1968).', MUT); else if (!van.btw) klein('[Nog kiezen: btw rekenen of de kleineondernemersregeling]', ROOD);
  if (d.notitie) klein(d.notitie);
  if (d.soort === 'factuur') {
    ruimte(66); vlak(M, y, R - M, 54, TINT, 9); const [ib, ic] = mist(van.iban, 'IBAN'), th = van.rekening || van.naam; tx(`Graag ${geldNL(S.totaal)} overmaken, uiterlijk ${dag(verval)}`, M + 14, y + 22, { f: 'b', s: 10 }); let x = M + 14; const zet = (t, f, c = INK) => { tx(t, x, y + 38, { s: 9.2, f, c }); x += F[f].wijd(schoon(t), 9.2); }; zet('Naar ', 'a'); zet(ib, 'b', ic); zet(` op naam van ${th || '[naam]'}, onder vermelding van `, 'a'); zet(d.nr || 'het factuurnummer', 'b'); y += 72;
  }
  if (off) { ruimte(96); tx('Akkoord?', M, y + 6, { f: 'k', s: 12.5 }); tx('Zet hieronder je naam, de datum en je handtekening en stuur deze offerte terug. Een mailtje met "akkoord" mag ook.', M, y + 22, { s: 8.8, c: MUT }); const w = (R - M - 32) / 3; ['Naam', 'Datum', 'Handtekening'].forEach((l, i) => { const x = M + i * (w + 16); lijn(y + 68, INK, x, x + w); tx(l, x, y + 80, { s: 8, c: MUT }); }); y += 96; }
  voet(); return pages;
}

/* ---------- naar het scherm ---------- */
const NS = 'http://www.w3.org/2000/svg';
export function alsSvg(ops) {
  const el = (n, p, t) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(p)) if (v != null) e.setAttribute(k, v); if (t != null) e.textContent = t; return e; };
  const s = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'papier', role: 'img', 'aria-label': ops.filter((o) => o.k === 't' && !o.rot).map((o) => o.t).join(' ') }); s.append(el('rect', { width: B, height: H, fill: '#fff' }));
  for (const o of ops) {
    if (o.k === 't') s.append(el('text', { x: o.x, y: o.y, fill: o.c, style: `font:${o.s}px ${BRON[o.f]};font-kerning:none;font-variant-ligatures:none;letter-spacing:0;white-space:pre`, transform: o.rot ? `rotate(${-o.rot} ${o.x} ${o.y})` : null }, o.t));
    if (o.k === 'r') s.append(el('rect', { x: o.x, y: o.y, width: o.w, height: o.h, rx: o.r, fill: o.c })); if (o.k === 'l') s.append(el('line', { x1: o.x1, x2: o.x2, y1: o.y, y2: o.y, stroke: o.c, 'stroke-width': o.w })); if (o.k === 'c') s.append(el('circle', { cx: o.x, cy: o.y, r: o.r, fill: o.c }));
    if (o.k === 'logo') { const g = el('g', { transform: `translate(${o.x} ${o.y}) scale(${o.q})` }), m = el('g', { transform: 'scale(.83)' }); m.append(el('path', { d: 'M26 98V26L94 94V22', fill: 'none', stroke: INK, 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), el('circle', { cx: 26, cy: 98, r: 9, fill: PET }), el('circle', { cx: 94, cy: 22, r: 9, fill: PET }), el('circle', { cx: 60, cy: 60, r: 20, fill: '#fff' }), el('circle', { cx: 60, cy: 60, r: 14, fill: KERN })); g.append(m, el('path', { d: NAAM, fill: INK })); s.append(g); }
  } return s;
}

/* ---------- naar PDF ---------- */
const n2 = (n) => String(+n.toFixed(3)), rgb = (c) => [1, 3, 5].map((i) => n2(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ');
/** SVG-pad (M L H V Q Z, absoluut) naar PDF-lijnen. */
function pad(d) {
  const t = d.match(/[MLHVQZ]|-?[\d.]+/g), out = []; let i = 0, x = 0, y = 0, c; const g = () => +t[i++];
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) c = t[i++];
    if (c === 'Z') { out.push('h'); continue; } if (c === 'M') { x = g(); y = g(); out.push(`${n2(x)} ${n2(y)} m`); c = 'L'; continue; }
    if (c === 'Q') { const a = g(), b = g(), e = g(), f = g(); out.push([x + ((a - x) * 2) / 3, y + ((b - y) * 2) / 3, e + ((a - e) * 2) / 3, f + ((b - f) * 2) / 3, e, f].map(n2).join(' ') + ' c'); x = e; y = f; continue; }
    if (c === 'H') x = g(); else if (c === 'V') y = g(); else { x = g(); y = g(); } out.push(`${n2(x)} ${n2(y)} l`);
  } return out.join('\n');
}
const cirkel = (x, y, r) => { const k = r * 0.5523; return `${n2(x + r)} ${n2(y)} m ${[x + r, y + k, x + k, y + r, x, y + r].map(n2).join(' ')} c ${[x - k, y + r, x - r, y + k, x - r, y].map(n2).join(' ')} c ${[x - r, y - k, x - k, y - r, x, y - r].map(n2).join(' ')} c ${[x + k, y - r, x + r, y - k, x + r, y].map(n2).join(' ')} c h`; };
const vak = (x, y, w, hh, r) => { const k = r * 0.4477, X = x + w, Y = y + hh, c = (...a) => a.map(n2).join(' ') + ' c'; return `${n2(x + r)} ${n2(y)} m ${n2(X - r)} ${n2(y)} l ${c(X - k, y, X, y + k, X, y + r)} ${n2(X)} ${n2(Y - r)} l ${c(X, Y - k, X - k, Y, X - r, Y)} ${n2(x + r)} ${n2(Y)} l ${c(x + k, Y, x, Y - k, x, Y - r)} ${n2(x)} ${n2(y + r)} l ${c(x, y + k, x + k, y, x + r, y)} h`; };
const klein = async (b) => { try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch { return null; } };
const hex4 = (n) => n.toString(16).padStart(4, '0');
export async function alsPdf(pages, F, { titel = 'Document' } = {}) {
  const enc = new TextEncoder(), obj = [], stuk = async (dict, bytes) => { const z = await klein(bytes); return [`<<${dict}${z ? '/Filter/FlateDecode' : ''}/Length ${(z || bytes).length}>>stream\n`, z || bytes, '\nendstream']; };
  const utf16 = (s) => '<feff' + [...Array(s.length)].map((_, i) => hex4(s.charCodeAt(i))).join('') + '>', add = (...p) => obj.push(p); // nummer = plek in de lijst
  add('<</Type/Catalog/Pages 2 0 R/Lang(nl-NL)/ViewerPreferences<</DisplayDocTitle true>>>>'); add(''); add(`<</Title ${utf16(titel)}/Creator(Nexkern)/Producer(Nexkern)/CreationDate(D:${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}Z)>>`);
  const fonts = {}, used = {}; for (const o of pages.flat()) if (o.k === 't') for (const ch of o.t) (used[o.f] ??= new Map()).set(F[o.f].gid(ch), ch.codePointAt(0));
  for (const [k, m] of Object.entries(used)) {
    const f = F[k], nm = '/NEXKRN+' + { a: 'Inter-Regular', b: 'Inter-SemiBold', k: 'SpaceGrotesk-Bold' }[k], q = 1000 / f.em, u = [...m].sort((a, b) => a[0] - b[0]); add(...(await stuk(`/Length1 ${f.buf.byteLength}`, new Uint8Array(f.buf)))); const file = obj.length;
    add(`<</Type/FontDescriptor/FontName${nm}/Flags 4/FontBBox[${f.box.join(' ')}]/ItalicAngle 0/Ascent ${f.up}/Descent ${f.low}/CapHeight 720/StemV 90/FontFile2 ${file} 0 R>>`); const des = obj.length;
    add(`<</Type/Font/Subtype/CIDFontType2/BaseFont${nm}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${des} 0 R/CIDToGIDMap/Identity/DW 600/W[${u.map(([g]) => `${g}[${n2(f.adv[g] * q)}]`).join('')}]>>`); const cid = obj.length;
    const rows = []; for (let i = 0; i < u.length; i += 100) { const p = u.slice(i, i + 100); rows.push(`${p.length} beginbfchar\n${p.map(([g, c]) => `<${hex4(g)}><${hex4(c)}>`).join('\n')}\nendbfchar`); }
    add(...(await stuk('', enc.encode(`/CIDInit/ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n${rows.join('\n')}\nendcmap\nCMapName currentdict/CMap defineresource pop\nend\nend`)))); const uni = obj.length;
    add(`<</Type/Font/Subtype/Type0/BaseFont${nm}/Encoding/Identity-H/DescendantFonts[${cid} 0 R]/ToUnicode ${uni} 0 R>>`); fonts[k] = obj.length;
  }
  const kids = [], res = `/Resources<</Font<<${Object.entries(fonts).map(([k, n]) => `/${k} ${n} 0 R`).join('')}>>>>`;
  for (const ops of pages) {
    const c = [`1 0 0 -1 0 ${H} cm`]; // vanaf hier telt y van boven naar onder, net als op het scherm
    for (const o of ops) {
      if (o.k === 't') { const a = ((o.rot || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a); c.push(`BT /${o.f} ${n2(o.s)} Tf ${rgb(o.c)} rg ${[co, -si, -si, -co, o.x, o.y].map(n2).join(' ')} Tm <${[...o.t].map((ch) => hex4(F[o.f].gid(ch))).join('')}> Tj ET`); }
      if (o.k === 'r') c.push(`${rgb(o.c)} rg ${vak(o.x, o.y, o.w, o.h, o.r)} f`); if (o.k === 'l') c.push(`${rgb(o.c)} RG ${o.w} w ${n2(o.x1)} ${n2(o.y)} m ${n2(o.x2)} ${n2(o.y)} l S`); if (o.k === 'c') c.push(`${rgb(o.c)} rg ${cirkel(o.x, o.y, o.r)} f`);
      if (o.k === 'logo') c.push(`q ${o.q} 0 0 ${o.q} ${n2(o.x)} ${n2(o.y)} cm q .83 0 0 .83 0 0 cm 1 J 1 j 14 w ${rgb(INK)} RG 26 98 m 26 26 l 94 94 l 94 22 l S ${rgb(PET)} rg ${cirkel(26, 98, 9)} f ${cirkel(94, 22, 9)} f 1 1 1 rg ${cirkel(60, 60, 20)} f ${rgb(KERN)} rg ${cirkel(60, 60, 14)} f Q ${rgb(INK)} rg ${pad(NAAM)} f Q`);
    }
    add(...(await stuk('', enc.encode(c.join('\n'))))); const st = obj.length; add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${B} ${H}]${res}/Contents ${st} 0 R>>`); kids.push(obj.length);
  }
  obj[1] = [`<</Type/Pages/Count ${kids.length}/Kids[${kids.map((k) => k + ' 0 R').join(' ')}]>>`];
  const out = [], at = []; let len = 0; const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); len += b.length; };
  put('%PDF-1.7\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj.forEach((p, i) => { at.push(len); put(`${i + 1} 0 obj\n`); p.forEach(put); put('\nendobj\n'); }); const x = len;
  put(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map((a) => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${obj.length + 1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  const all = new Uint8Array(len); let o = 0; for (const b of out) { all.set(b, o); o += b.length; } return all;
}
