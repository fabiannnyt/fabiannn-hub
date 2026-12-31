// Woorden die spraakherkenning bij Fabiannn steeds verkeerd hoort. Gebruikt bij het inspreken (pc en iPhone) en bij de ondertitels van Video klaarmaken.
// Nieuw woord: zet er een regel bij. Alles tussen de eerste haakjes blijft staan. "Loki" is ook echt een vriend, dus dat wordt alleen "low-key" waar een naam niet kan staan.
const LIJST = [
  [/()\bnext[- ]?kern(?=informatie)/gi, 'Nexkern-'], [/()\bnext[- ]?(?:kern|care)\b/gi, 'Nexkern'], [/()\btik ?tok[- ]lijk\b/gi, 'TikTok-lag'],
  [/()\bender[- ]?pros\b/gi, 'enderpearls'], [/()\bdutch mcp\b/gi, 'Dutch SMP'], [/()\bwamb[ou]\b/gi, 'Wemmbu'],
  [/\b(wil(?:de)? (?:eigenlijk |toch )?)loki(?= (?:ook )?dat\b)/gi, 'low-key'], [/\b(wil(?:de)? (?:eigenlijk|toch) )loki(?= ook al\b)/gi, 'low-key'],
  [/\b((?:dat|dit|het) is )loki(?= (?:best|een beetje|een goed|gewoon een|wel een)\b)/gi, 'low-key'], [/\b(ik ben )loki(?= (?:best|een beetje|gewoon|wel)\b)/gi, 'low-key'],
];
/** Waar moet wat staan? Plekken in de tekst, van voor naar achter. */
function plekken(t) {
  const uit = [];
  for (const [r, goed] of LIJST) for (const m of t.matchAll(r)) {
    const van = m.index + m[1].length, tot = m.index + m[0].length, was = t.slice(van, tot); if (was === goed || uit.some((x) => van < x.tot && tot > x.van)) continue;
    uit.push({ van, tot, was, goed: /(?:^|[.!?]\s+)$/.test(t.slice(0, van)) ? goed[0].toUpperCase() + goed.slice(1) : goed });
  }
  return uit.sort((a, b) => a.van - b.van);
}
/** Verbetert een tekst. Woorden in `laat` blijven zoals ze zijn. */
export function verbeter(t, laat) { for (const x of plekken(t).reverse()) if (!laat?.has(x.was.toLowerCase())) t = t.slice(0, x.van) + x.goed + t.slice(x.tot); return t; }
/** Hetzelfde voor losse woorden met hun tijd: "next kern" wordt één woord dat even lang duurt. */
export function verbeterWoorden(words) {
  let t = ''; const w = words.map((x) => { const van = t.length; t += x.text + ' '; return { ...x, van, tot: van + x.text.length }; });
  for (const p of plekken(t).reverse()) {
    const a = w.findIndex((x) => x.tot > p.van), b = w.findIndex((x) => x.tot >= p.tot); if (a < 0 || b < a) continue;
    const text = w[a].text.slice(0, p.van - w[a].van) + p.goed + w[b].text.slice(p.tot - w[b].van); w.splice(a, b - a + 1, { ...w[a], text, to: w[b].to, eos: w[b].eos, tot: w[b].tot });
  }
  return w.map(({ van, tot, ...x }) => x);
}
const gedaan = new WeakMap();
/** Voor de microfoon op het toetsenbord van de iPhone: die typt zelf, dus we kijken het vak na als je klaar bent. Zet je een woord terug, dan blijft het zo. */
export function kijkNa(box) {
  const al = gedaan.get(box) || new Set(), t = verbeter(box.value, al); if (t === box.value) return;
  for (const x of plekken(box.value)) al.add(x.was.toLowerCase()); gedaan.set(box, al); box.value = t; box.dispatchEvent(new Event('input', { bubbles: true }));
}
