// Rekenwerk voor het geldoverzicht. Bedragen in centen. Privé en Nexkern zijn twee losse boeken en worden nooit opgeteld.
// Regel: { id, book: 'prive' | 'nexkern', kind: 'in' | 'uit' | 'saldo', amount, date, cat, title, monthly?, until?, open?, src? }
export const CATS = {
  prive: { in: ['Twitch', 'YouTube', 'Sponsor', 'Loon', 'Overig'], uit: ['Boodschappen', 'Wonen', 'Abonnementen', 'Vervoer', 'Apparatuur', 'Uitgaan', 'Verzekering', 'Overig'] },
  nexkern: { in: ['Website', 'Onderhoud', 'AI', 'Overig'], uit: ['Hosting', 'Software', 'Marketing', 'Belasting', 'Overig'] },
};
const two = (n) => String(n).padStart(2, '0'), lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}`; };
/** Alle regels van één maand. Vaste maandposten komen elke maand terug tot en met hun einddatum. */
export function monthOf(list, book, ym) {
  const [y, m] = ym.split('-').map(Number), out = [];
  for (const r of list) {
    if (r.book !== book || r.kind === 'saldo' || !r.date) continue;
    if (!r.monthly) { if (r.date.startsWith(ym)) out.push(r); continue; }
    if (r.date.slice(0, 7) > ym) continue; const day = `${ym}-${two(Math.min(+r.date.slice(8), lastDay(y, m)))}`;
    if (!r.until || day <= r.until) out.push({ ...r, date: day, again: r.date !== day });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
/** Open facturen tellen pas mee als ze betaald zijn. */
export const sums = (l) => { const s = { in: 0, uit: 0 }; for (const r of l) if (!r.open) s[r.kind] += r.amount; return { ...s, net: s.in - s.uit }; };
export const series = (list, book, ym, n = 12) => [...Array(n)].map((_, i) => { const k = shiftMonth(ym, i - n + 1); return { ym: k, ...sums(monthOf(list, book, k)) }; });
export const byCat = (l, kind) => Object.entries(l.filter((r) => r.kind === kind && !r.open).reduce((a, r) => ((a[r.cat || 'Overig'] = (a[r.cat || 'Overig'] || 0) + r.amount), a), {})).sort((a, b) => b[1] - a[1]);

/** "1.234,56", "1,234.56", "-12", "€ 5,-" naar centen. */
export function cents(v) {
  let s = String(v ?? '').replace(/[^\d.,+-]/g, '').replace(/[.,]-+$/, ''); const neg = /^-|-$/.test(s); s = s.replace(/[+-]/g, ''); if (!/\d/.test(s)) return null;
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.'), at = Math.max(c, p), dec = at >= 0 && s.length - at - 1 <= 2 ? at : c >= 0 && p >= 0 ? at : -1;
  const whole = (dec >= 0 ? s.slice(0, dec) : s).replace(/\D/g, '') || '0', rest = (dec >= 0 ? s.slice(dec + 1) : '').padEnd(2, '0').slice(0, 2), n = +whole * 100 + +rest; return neg ? -n : n;
}
function table(text) {
  text = text.replace(/^\uFEFF/, ''); const first = text.split('\n')[0], sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0], rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i <= text.length; i++) { const c = text[i]; if (q && c !== undefined) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === undefined) { row.push(cell.replace(/\r$/, '')); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ''; } else cell += c; }
  return rows;
}
const dateOf = (v) => {
  v = v.trim(); let m; const ok = (y, a, b) => { const d = `${y}-${two(+a)}-${two(+b)}`, t = new Date(d + 'T00:00Z'); return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d ? d : null; };
  if ((m = /^(\d{4})[-/]?(\d{2})[-/]?(\d{2})/.exec(v))) return ok(m[1], m[2], m[3]);
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(v))) return +m[2] > 12 ? ok(m[3], m[1], m[2]) : ok(m[3], m[2], m[1]); return null;
};
const RULES = [[/twitch/, 'Twitch'], [/youtube|adsense|google ireland/, 'YouTube'], [/salaris|loon/, 'Loon'], [/albert heijn|\bah\b|jumbo|lidl|aldi|plus supermarkt|dirk/, 'Boodschappen'], [/huur|hypotheek|energie|vattenfall|eneco|essent|vitens|gemeente/, 'Wonen'], [/spotify|netflix|disney|adobe|openai|anthropic|claude|kpn|ziggo|odido|vodafone|discord|icloud|apple\.com/, 'Abonnementen'], [/\bns\b|ov-chip|ovpay|shell|esso|tinq|parkeer/, 'Vervoer'], [/coolblue|mediamarkt|alternate|megekko|bol\.com/, 'Apparatuur'], [/thuisbezorgd|uber eats|restaurant|cafe|bioscoop|pathe/, 'Uitgaan'], [/verzeker|zorgpremie/, 'Verzekering'], [/hosting|transip|hostinger|cloudflare|vercel/, 'Hosting'], [/belastingdienst/, 'Belasting'], [/google ads|meta ads|facebook/, 'Marketing']];
export function guess(book, kind, text) { const t = text.toLowerCase(); for (const [re, c] of RULES) if (re.test(t) && CATS[book][kind].includes(c)) return c; return 'Overig'; }
const hash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of s) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** Leest een export van je bank, Twitch of YouTube. Kolommen verschillen per bank, dus op trefwoord. Geeft regels met vaste id's, zodat twee keer inladen niets verdubbelt. */
export function readBank(text, book) {
  const rows = table(text), D = /^(datum|boekdatum|date|transactiedatum|valutadatum|rentedatum|payout date|betaaldatum)/, A = /^(bedrag|amount|transactiebedrag|mutatie|payout amount|netto)/;
  const at = rows.findIndex((r) => r.some((x) => D.test(x.trim().toLowerCase())) && r.some((x) => A.test(x.trim().toLowerCase()))); if (at < 0) throw new Error('Ik vind geen datum en bedrag in dit bestand. Kies een CSV-export.');
  const head = rows[at].map((x) => x.trim().toLowerCase()), col = (re) => head.findIndex((x) => re.test(x)), cd = col(D), ca = col(A), side = col(/^(af bij|debit\/credit|af\/bij)/), names = head.map((x, i) => (/naam|omschrijving|description|counterparty|tegenpartij|payee|mededeling/.test(x) ? i : -1)).filter((i) => i >= 0), cur = col(/^(munt|valuta$|currency)/);
  const seen = {}, out = []; let skipped = 0;
  for (const r of rows.slice(at + 1)) {
    const date = dateOf(r[cd] || ''); let n = cents(r[ca]); if (!date || !n) { skipped++; continue; } if (cur >= 0 && r[cur]?.trim() && r[cur].trim().toUpperCase() !== 'EUR') { skipped++; continue; }
    if (side >= 0) n = /^(af|debit|d)$/i.test(r[side].trim()) ? -Math.abs(n) : Math.abs(n);
    const parts = [...new Set(names.map((i) => (r[i] || '').trim().replace(/\s+/g, ' ')).filter(Boolean))], all = parts.join(' '), kind = n > 0 ? 'in' : 'uit', key = `${book}|${date}|${n}|${all}`; seen[key] = (seen[key] || 0) + 1;
    out.push({ id: `b-${hash(key)}-${seen[key]}`, book, kind, amount: Math.abs(n), date, cat: guess(book, kind, all), title: (parts[0] || 'Zonder omschrijving').slice(0, 80), src: 'bestand' });
  }
  if (!out.length) throw new Error('Er staan geen bedragen in euro in dit bestand'); return { items: out, skipped };
}
