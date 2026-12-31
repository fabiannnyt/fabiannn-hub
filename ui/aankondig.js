// "Vanavond live": van je streamtitel en tijd een story, een plaatje voor Discord en de tekst erbij. Getekend op je eigen apparaat, plaatsen doe je zelf.
import { h, icon, segment, layer, closeLayer, toast } from './core.js';

const NAMEN = { pvp: 'PvP', smp: 'SMP', ffa: 'FFA', minecraft: 'Minecraft', fortnite: 'Fortnite', nederland: 'Nederland', nederlands: 'Nederlands', bounty: 'Bounty', 'q&a': 'Q&A', irl: 'IRL', backrooms: 'Backrooms', roblox: 'Roblox' };
/** "🔴LIVE PVP TOERNOOI | TWITCH !discord" wordt "PVP TOERNOOI". */
export const kaleTitel = (t) => { const s = String(t || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/(^|\s)![\w-]+/g, ' '), deel = s.split('|').map((x) => x.replace(/\s+/g, ' ').trim()); return (deel.find((x) => x && !/^live$/i.test(x)) || '').replace(/^live\b[\s:,-]*/i, '') || ''; };
/** In een zin geen hoofdletters schreeuwen. Een titel met gewone letters blijft zoals hij is. */
export const inZin = (t) => (t !== t.toUpperCase() ? t : t.toLowerCase().replace(/[\p{L}&]+/gu, (w) => NAMEN[w] || w));
/** Datum (JJJJ-MM-DD) en tijd in gewone woorden. */
export function wanneer(date, time, nu = new Date()) {
  const p = (n) => String(n).padStart(2, '0'), dag = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1); const u = time ? +time.slice(0, 2) : 20;
  if (!date) return 'vanavond'; const d = new Date(date + 'T12:00'), ver = (d - nu) / 864e5 > 6.5;
  const w = date === dag(nu) ? (u >= 18 ? 'vanavond' : u >= 12 ? 'vanmiddag' : 'vandaag') : date === dag(morgen) ? (u >= 18 ? 'morgenavond' : 'morgen') : d.toLocaleDateString('nl-NL', ver ? { day: 'numeric', month: 'long' } : { weekday: 'long' });
  return time ? `${w} ${time}` : w;
}
export const tekstje = (w, t, twitch) => { const nu = /^nu\b/i.test(w), z = inZin(t), kop = nu ? 'Ik ben nu live' : `${w ? w[0].toUpperCase() + w.slice(1) : 'Straks'} ben ik live`; return `${kop}${z ? ': ' + z : ''}${/[.!?]$/.test(z) ? '' : '.'}\nKom gezellig langs: https://twitch.tv/${twitch}`; };

const beeld = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); let letter = null, eigen = null;
export async function tekenLive(cv, { story, w, titel, twitch }) {
  letter ??= new FontFace('Anton', 'url(assets/anton.ttf)').load().then((f) => document.fonts.add(f)).catch(() => {}); const [foto, face] = await Promise.all([eigen || (tekenLive.foto ??= beeld('assets/aankondiging.jpg')), (tekenLive.face ??= beeld('assets/avatar.png')), letter, document.fonts.load('700 40px Inter')]);
  const W = (cv.width = story ? 1080 : 1280), H = (cv.height = story ? 1920 : 720), g = cv.getContext('2d'), rood = '#e3121f', zwart = '#0a0607'; g.fillStyle = zwart; g.fillRect(0, 0, W, H);
  // De foto vult zijn vak. Bij je toernooi-thumbnail sta jij op een vaste plek, bij een eigen foto het midden.
  const [bx, by, bw, bh] = story ? [0, 0, 1080, 1300] : [420, 0, 860, 720];
  if (foto) { const s = Math.max(bw / foto.width, bh / foto.height), fw = foto.width * s, fh = foto.height * s, x = eigen ? bx - (fw - bw) / 2 : bx - (story ? 800 : 232) * (fh / bh); g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.drawImage(foto, Math.min(bx, Math.max(bx + bw - fw, x)), by - (fh - bh) / 2, fw, fh); g.restore(); }
  const v = story ? g.createLinearGradient(0, H * 0.48, 0, H * 0.66) : g.createLinearGradient(W * 0.34, 0, W * 0.62, 0); v.addColorStop(0, story ? '#0a060700' : zwart); v.addColorStop(1, story ? zwart : '#0a060700'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const M = story ? 76 : 56, B = story ? 928 : 600, T = titel.toUpperCase(), D = (w || 'straks').toUpperCase(), F = (s) => (g.font = `400 ${s}px Anton, Impact, sans-serif`);
  let ds = story ? 104 : 66; F(ds); while (g.measureText(D).width > B - ds && ds > 30) F((ds -= 2));
  const breek = (b = B) => { const l = ['']; for (const q of T.split(' ')) { const n = (l.at(-1) + ' ' + q).trim(); if (!l.at(-1) || g.measureText(n).width <= b) l[l.length - 1] = n; else l.push(q); } return l; };
  let ts = story ? 128 : 78, L; for (F(ts), L = breek(); (L.length > 3 || L.some((x) => g.measureText(x).width > B)) && ts > 34; F(ts), L = breek()) ts -= 3; // Regels ongeveer even lang, dus niet één los woord onderaan.
  for (let b = B - 12; L.length > 1 && b > B * 0.4; b -= 12) { const p = breek(b); if (p.length > L.length || p.some((x) => g.measureText(x).width > B)) break; L = p; } if (!T) L = [];
  const as = story ? 42 : 28, dh = ds * 1.48, th = L.length * ts * 1.1, fh = as * 2.2, gap = ts * 0.3, hoog = dh + gap + th + gap + fh; let y = story ? H - 250 - hoog : (H - hoog) / 2;
  F(ds); const dw = g.measureText(D).width + ds * 0.9; g.save(); g.transform(1, 0, -0.14, 1, M + dh * 0.07, y); g.fillStyle = rood; g.fillRect(0, 0, dw, dh); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(D, ds * 0.45, dh * 0.53); g.restore(); y += dh + gap;
  g.textBaseline = 'middle'; g.fillStyle = '#fff'; F(ts); L.forEach((x, i) => g.fillText(x, M, y + ts * 1.1 * (i + 0.5))); y += th + gap;
  const r = fh / 2; g.save(); g.beginPath(); g.arc(M + r, y + r, r - 2, 0, 7); g.clip(); if (face) g.drawImage(face, M, y, fh, fh); g.restore(); g.strokeStyle = rood; g.lineWidth = as * 0.1; g.beginPath(); g.arc(M + r, y + r, r - 2, 0, 7); g.stroke();
  g.fillStyle = '#fff'; g.font = `700 ${as}px Inter, sans-serif`; g.fillText('twitch.tv/' + twitch, M + fh + as * 0.5, y + r);
}

/** Het venster: alles staat al ingevuld, jij past aan wat je wilt en deelt. */
export function aankondigSheet({ PHONE, twitch, titel, date, time, live }) {
  const s = { story: PHONE, titel: kaleTitel(titel), w: live ? 'nu live' : wanneer(date, time) }; let run = 0, zelf = false, klok = 0;
  const cv = h('canvas.dkcv.akcv', { role: 'img' }), kies = h('div.dkpick'), foot = h('footer'), txt = h('textarea.in.aktekst', { rows: 3, 'aria-label': 'Tekst erbij', oninput: () => (zelf = true) });
  const veld = (k, label, ph) => h('div.f', {}, h('label', {}, label), h('input.in', { 'aria-label': label, value: s[k], placeholder: ph, oninput: (e) => { s[k] = e.target.value; if (!zelf) txt.value = tekstje(s.w.trim(), s.titel.trim(), twitch); clearTimeout(klok); klok = setTimeout(toon, 160); } }));
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; const u = URL.createObjectURL(f), i = await beeld(u); if (!i) return toast('Deze foto kan ik niet openen'); eigen = i; toon(); } });
  const blob = () => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('leeg'))), PHONE ? 'image/jpeg' : 'image/png', 0.92)), naam = () => `vanavond-live-${s.story ? 'story' : 'discord'}.${PHONE ? 'jpg' : 'png'}`;
  const kopie = async () => { try { await navigator.clipboard.writeText(txt.value); toast('Tekst gekopieerd'); } catch { txt.select(); toast('Kopiëren lukte niet, de tekst is geselecteerd'); } };
  const bewaar = async () => { const u = URL.createObjectURL(await blob()), a = h('a', { href: u, download: naam() }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
  const toon = async () => {
    const my = ++run; kies.replaceChildren(segment([['story', 'Story'], ['discord', 'Discord']], s.story ? 'story' : 'discord', (x) => { s.story = x === 'story'; toon(); }), h('button.pill.sm', { onclick: () => file.click() }, icon('image'), 'Andere foto'), eigen && h('button.pill.sm', { onclick: () => { eigen = null; toon(); } }, 'Standaard foto') || '');
    const n = document.createElement('canvas'); await tekenLive(n, { ...s, w: s.w.trim(), titel: s.titel.trim(), twitch }); if (my !== run) return; cv.width = n.width; cv.height = n.height; cv.getContext('2d').drawImage(n, 0, 0); cv.dataset.klaar = (s.story ? 'story' : 'discord') + s.titel; cv.setAttribute('aria-label', `${s.w}: ${s.titel}`);
    // Safari deelt alleen als het bestand al klaarligt op het moment dat je tikt.
    const f = PHONE ? new File([await blob()], naam(), { type: 'image/jpeg' }) : null; if (my !== run) return;
    foot.replaceChildren(...(f && navigator.canShare?.({ files: [f] }) ? [h('button.pill.w', { onclick: () => navigator.share({ files: [f] }).catch(() => {}) }, 'Plaatje delen')] : [h('button.pill.w', { onclick: async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); toast('Plaatje gekopieerd. Plak het waar je wilt.'); } catch { toast('Kopiëren lukte niet, gebruik Bewaren'); } } }, icon('copy'), 'Kopieer plaatje'), h('button.pill', { onclick: bewaar }, 'Bewaren')]), h('button.pill', { onclick: kopie }, icon('copy'), 'Kopieer tekst'));
  };
  txt.value = tekstje(s.w, s.titel, twitch);
  layer(h('div.sheet.dksheet', { role: 'dialog', 'aria-label': 'Stream aankondigen' }, h('header', {}, 'Stream aankondigen', h('button.rb', { onclick: closeLayer, 'aria-label': 'Sluiten' }, icon('x'))), h('div.body.akbody', {}, kies, h('div.dkwrap', {}, cv), h('div.akvak', {}, veld('w', 'Wanneer', 'vanavond 20:00'), veld('titel', 'Titel', 'Waar gaat je stream over?')), h('div.f', {}, h('label', {}, 'Tekst erbij'), txt), file), foot)); toon();
}
