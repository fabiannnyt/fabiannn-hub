// Deelkaartjes: je cijfers als plaatje voor je socials. Getekend op je eigen apparaat, er gaat niets weg tot je zelf deelt.
import P from './icons.js';
import { h, icon, nf, dateNL, segment, layer, closeLayer, toast } from './core.js';
import { allStreams, span } from './stats.js';
import { week, weekNr, monday, period, bare } from './rapport.js';

const LOOK = { week: ['#ff7a45', '#8b3dff'], stream: ['#a044ff', '#ff3d8b'], tiktok: ['#25f4ee', '#fe2c55'], youtube: ['#ff3b3b', '#ff9a3d'], volgers: ['#3f83f5', '#25f4ee'] };
const n1 = (x) => x.toLocaleString('nl-NL', { maximumFractionDigits: x < 10 ? 1 : 0 }), one = (n, a, b) => (n === 1 ? a : b);
const LOGO = { stream: 'twitch-logo', tiktok: 'tiktok-logo', youtube: 'youtube-logo', week: 'chart-bar', volgers: 'users' };

/** Wat er op elk kaartje staat. Wat niet gemeten is of nul is, blijft weg. */
export function cards(S, set, { from, video } = {}) {
  const out = {}, W = week(S, from ?? monday(Date.now(), -1)), t = W.twitch, y = W.youtube, k = W.tiktok, row = (n, l, ic, kort) => (n ? [typeof n === 'number' ? nf(n) : n, l, ic, kort || l] : null), rows = (...r) => r.filter(Boolean).slice(0, 4);
  const hist = [7, 6, 5, 4, 3, 2, 1, 0].map((i) => week(S, monday(W.from, -i)));
  const grew = t.fol?.n > 0 ? [t.fol.n, one(t.fol.n, 'nieuwe volger op Twitch', 'nieuwe volgers op Twitch'), hist.map((x) => x.twitch.fol?.n || 0)] : null, seen = y.views + k.views, hero = grew || (seen ? [seen, "weergaven op mijn nieuwe video's", hist.map((x) => x.youtube.views + x.tiktok.views)] : null);
  if (hero) out.week = { name: 'Week', top: `Week ${weekNr(W.from)}`, title: W.now ? 'Mijn week tot nu toe' : 'Mijn week', hero, note: grew ? 'Nieuwe volgers per week, laatste 8 weken' : 'Per week, laatste 8 weken', rows: rows(t.made && t.mins ? row(span(t.mins), 'uur live', 'broadcast') : row(t.made, one(t.made, 'stream', 'streams'), 'broadcast'), row(y.views, 'weergaven op YouTube', 'youtube-logo', 'weergaven'), row(k.views, 'weergaven op TikTok', 'tiktok-logo', 'weergaven'), row(t.msgs, 'chatberichten', 'chat-circle-dots')), sub: period(W.from) };
  const s = allStreams(S).find((x) => x.src === 'gemeten' && x.avg > 0);
  if (s) out.stream = { name: 'Stream', top: dateNL(s.start, { weekday: 'long', day: 'numeric', month: 'long' }), title: bare(s.title), hero: [s.peak, one(s.peak, 'kijker tegelijk', 'kijkers tegelijk'), s.points.map((p) => p[1])], note: 'Kijkers tijdens de stream', rows: rows(row(n1(s.avg), 'gemiddeld', 'users'), row(span(s.mins), 'uur live', 'clock'), row(s.gained > 0 ? s.gained : 0, one(s.gained, 'nieuwe volger', 'nieuwe volgers'), 'heart'), row(s.msgs, 'chatberichten', 'chat-circle-dots')) };
  const T = S.tiktok?.videos || [], v = T.find((x) => x.id === video) || T.slice().sort((a, b) => b.views - a.views)[0];
  if (v) out.tiktok = { name: 'TikTok', top: dateNL(v.at, { day: 'numeric', month: 'long', year: 'numeric' }), title: bare(v.title), hero: [v.views, 'weergaven op TikTok', null], rows: rows(row(v.likes, 'likes', 'heart'), row(v.comments, one(v.comments, 'reactie', 'reacties'), 'chat-circle-dots'), row(v.shares, 'keer gedeeld', 'arrow-up-right')) };
  const Y = (S.cache.youtube?.videos || []).slice().sort((a, b) => b.views - a.views)[0];
  if (Y) out.youtube = { name: 'YouTube', top: dateNL(Y.published, { day: 'numeric', month: 'long', year: 'numeric' }), title: Y.title, hero: [Y.views, 'weergaven op YouTube', null], rows: rows(row(Y.likes, 'likes', 'heart')) };
  const F = [[S.cache.twitch?.followers, 'op Twitch', 'twitch-logo'], [S.cache.youtube?.subs, 'op YouTube', 'youtube-logo'], [S.tiktok?.followers, 'op TikTok', 'tiktok-logo']].filter((x) => x[0] > 0), all = F.reduce((a, x) => a + x[0], 0);
  if (F.length > 1) out.volgers = { name: 'Volgers', top: dateNL(Date.now(), { day: 'numeric', month: 'long', year: 'numeric' }), title: 'Bedankt allemaal', hero: [all, 'volgers bij elkaar', null], rows: rows(...F.map((x) => row(...x))) };
  for (const [id, c] of Object.entries(out)) c.handle = id === 'tiktok' ? '@' + (/tiktok\.com\/@([\w.]+)/.exec(T.find((x) => x.url)?.url || '')?.[1] || set.twitch) : id === 'youtube' ? set.youtubeName || set.name : id === 'volgers' ? set.twitch : 'twitch.tv/' + set.twitch;
  return out;
}

const pic = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export async function draw(cv, id, c, tall, name) {
  await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px Inter`))); const face = await (draw.face ??= pic('assets/avatar.png'));
  const W = (cv.width = 1080), H = (cv.height = tall ? 1920 : 1080), g = cv.getContext('2d'), [A, B] = LOOK[id], M = 84;
  const font = (w, s) => { g.font = `${w} ${s}px Inter, sans-serif`; g.letterSpacing = s > 60 ? `${-s * 0.045}px` : '-0.5px'; }, glyph = (n, x, y, s, col) => { g.save(); g.translate(x, y); g.scale(s / 256, s / 256); g.fillStyle = col; g.fill(new Path2D(P[n] || P.file)); g.restore(); };
  const glow = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col + a); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  g.fillStyle = '#0d0b12'; g.fillRect(0, 0, W, H); glow(W * 0.95, H * 0.05, H * 0.62, A, '8c'); glow(W * 0.02, H * 0.98, H * 0.6, B, '99'); glow(W * 0.5, H * 0.5, H * 0.35, B, '22');
  // Het logo groot en vaag op de achtergrond.
  g.save(); g.translate(W * 0.6, tall ? H * 0.12 : H * 0.05); g.rotate(-0.18); glyph(LOGO[id], 0, 0, tall ? 760 : 620, 'rgba(255,255,255,.055)'); g.restore();
  const wrap = (t, w, max) => { const l = ['']; for (const q of t.split(' ')) { const n = (l.at(-1) + ' ' + q).trim(); if (g.measureText(n).width <= w || !l.at(-1)) l[l.length - 1] = n; else if (l.length < max) l.push(q); else { l[l.length - 1] += '…'; break; } } return l.map((x) => { while (g.measureText(x).width > w) x = x.replace(/.…?$/u, '…'); return x; }); };
  let y = tall ? 130 : 78; const a = 96; g.textBaseline = 'alphabetic';
  g.save(); g.beginPath(); g.arc(M + a / 2, y + a / 2, a / 2, 0, 7); g.clip(); if (face) g.drawImage(face, M, y, a, a); else { g.fillStyle = A; g.fillRect(M, y, a, a); } g.restore(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(M + a / 2, y + a / 2, a / 2 + 5, 0, 7); g.stroke();
  g.fillStyle = '#fff'; font(700, 40); g.fillText(name, M + a + 28, y + 44); g.fillStyle = 'rgba(255,255,255,.7)'; font(600, 30); g.fillText(c.top, M + a + 28, y + 84); glyph(LOGO[id], W - M - 64, y + 16, 64, '#fff');
  y += a; const line = !!(c.hero[2] && c.hero[2].length > 2 && Math.max(...c.hero[2]) > 0), n = c.rows.length;
  // Van onder naar boven: voet, vakjes. Wat overblijft is voor titel, getal en grafiek.
  const foot = H - (tall ? 150 : 72), cols = tall ? 2 : Math.max(n, 1), boxH = tall ? 210 : 164, gap = 22, lines = Math.ceil(n / cols), top = foot - 74 - lines * boxH - (lines - 1) * gap;
  g.fillStyle = 'rgba(255,255,255,.75)'; font(600, 32); g.textAlign = 'center'; g.fillText(c.handle, W / 2, foot); g.textAlign = 'left';
  c.rows.forEach(([v, lang, ic, kort], i) => {
    const l = tall ? lang : kort;
    const last = i === n - 1 && tall && n % 2, w = last ? W - 2 * M : (W - 2 * M - (cols - 1) * gap) / cols, x = M + (i % cols) * (w + gap), yy = top + Math.floor(i / cols) * (boxH + gap); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.roundRect(x, yy, w, boxH, 38); g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.stroke();
    let s = tall ? 74 : 54; const pad = tall ? 34 : 26; font(700, s); while (g.measureText(v).width > w - 2 * pad - 50 && s > 30) font(700, (s -= 2)); g.fillStyle = '#fff'; g.fillText(v, x + pad, yy + (tall ? 104 : 78)); glyph(ic, x + w - pad - 38, yy + pad - 4, 38, 'rgba(255,255,255,.75)');
    let q = tall ? 30 : 25; font(600, q); while (g.measureText(l).width > w - 2 * pad && q > 15) font(600, (q -= 1)); g.fillStyle = 'rgba(255,255,255,.72)'; g.fillText(l, x + pad, yy + boxH - pad - 4);
  });
  const ts = tall ? 62 : 44; font(700, ts); const T = wrap(c.title, W - 2 * M, tall ? 3 : line ? 1 : 2), num = nf(c.hero[0]); let hs = tall ? 330 : 220; font(800, hs); while (g.measureText(num).width > W - 2 * M && hs > 80) font(800, (hs -= 6));
  const block = T.length * ts * 1.18 + hs * 0.95 + (tall ? 84 : 62), room = top - y, free = room - block, ch = line ? Math.min(tall ? 400 : 200, free - (tall ? 150 : 70)) : 0, start = y + Math.max(tall ? 60 : 28, (free - ch) * (line ? 0.36 : 0.45));
  font(700, ts); g.fillStyle = 'rgba(255,255,255,.92)'; T.forEach((x, i) => g.fillText(x, M, start + ts + i * ts * 1.18)); let by = start + T.length * ts * 1.18 + hs * 0.9;
  font(800, hs); const gr = g.createLinearGradient(M, by - hs, M + g.measureText(num).width, by); gr.addColorStop(0, '#fff'); gr.addColorStop(1, id === 'tiktok' ? '#ffd3dc' : '#ffe3cf'); g.fillStyle = gr; g.fillText(num, M - hs * 0.03, by); by += tall ? 66 : 50; font(700, tall ? 44 : 34); g.fillStyle = '#fff'; g.fillText(c.hero[1], M, by);
  if (line && ch > 60) {
    const raw = c.hero[2], step = Math.max(1, Math.ceil(raw.length / 40)), d = []; for (let i = 0; i < raw.length; i += step) { const q = raw.slice(i, i + step); d.push(q.reduce((p, x) => p + x, 0) / q.length); }
    const base = top - (tall ? 84 : 34), ty = base - ch, mx = Math.max(...d), pt = d.map((v, i) => [(W * i) / (d.length - 1), base - (v / mx) * (ch - 16)]), path = () => { g.beginPath(); g.moveTo(...pt[0]); for (let i = 1; i < pt.length; i++) { const [px, py] = pt[i - 1], [x, yy] = pt[i], c1 = (px + x) / 2; g.bezierCurveTo(c1, py, c1, yy, x, yy); } };
    path(); g.lineTo(W, base + 60); g.lineTo(0, base + 60); g.closePath(); const f = g.createLinearGradient(0, ty, 0, base + 60); f.addColorStop(0, A + '80'); f.addColorStop(1, A + '00'); g.fillStyle = f; g.fill(); path(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineJoin = 'round'; g.shadowColor = A; g.shadowBlur = 30; g.stroke(); g.shadowBlur = 0;
    if (tall) { font(600, 26); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText(c.note, M, base + 44); }
  }
}

let shape = 'story';
export function shareSheet({ S, set, PHONE, kind = 'week', from, video }) {
  const C = cards(S, set, { from, video }), ids = Object.keys(C); if (!ids.length) return toast('Er zijn nog geen cijfers om te delen'); if (!C[kind]) kind = ids[0];
  const cv = h('canvas.dkcv', { role: 'img' }), head = h('div.dkpick'), foot = h('footer'), wrap = h('div.dkwrap', {}, cv); let run = 0;
  const blob = () => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('leeg'))), 'image/png')), fname = () => `fabiannn-${kind}-${shape}.png`;
  const save = async () => { const u = URL.createObjectURL(await blob()), a = h('a', { href: u, download: fname() }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
  const show = async () => {
    const my = ++run; cv.setAttribute('aria-label', `Deelkaart: ${C[kind].name}, ${nf(C[kind].hero[0])} ${C[kind].hero[1]}`);
    head.replaceChildren(segment(ids.map((x) => [x, C[x].name]), kind, (x) => { kind = x; show(); }), segment([['story', 'Story'], ['vierkant', 'Vierkant']], shape, (x) => { shape = x; show(); }));
    const next = document.createElement('canvas'); await draw(next, kind, C[kind], shape === 'story', set.name || 'Fabiannn'); if (my !== run) return; cv.width = next.width; cv.height = next.height; cv.getContext('2d').drawImage(next, 0, 0); cv.dataset.klaar = kind + shape; cv.animate([{ opacity: 0.2, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    // Safari deelt alleen als het bestand al klaar ligt op het moment dat je tikt.
    const file = PHONE ? new File([await blob()], fname(), { type: 'image/png' }) : null; if (my !== run) return;
    foot.replaceChildren(...(PHONE && navigator.canShare?.({ files: [file] }) ? [h('button.pill.w', { onclick: () => navigator.share({ files: [file] }).catch(() => {}) }, 'Delen of bewaren')] : [h('button.pill.w', { onclick: async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); toast('Gekopieerd. Plak hem waar je wilt.'); } catch { toast('Kopiëren lukte niet, gebruik Bewaren'); } } }, icon('copy'), 'Kopiëren'), h('button.pill', { onclick: save }, 'Bewaren')]), h('button.pill', { onclick: closeLayer }, 'Sluiten'));
  };
  layer(h('div.sheet.dksheet', { role: 'dialog', 'aria-label': 'Deelkaart' }, h('header', {}, 'Deelkaart', h('button.rb', { onclick: closeLayer, 'aria-label': 'Sluiten' }, icon('x'))), h('div.body.dkbody', {}, head, wrap), foot)); show();
}
