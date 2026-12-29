// De pagina Clips: alle clips uit je map, per dag, met per clip een status en een notitie hoe je hem monteert.
import { heelKnop, heelRij } from './heel.js';
import { $, h, icon, iso, dateNL, pad, empty, segment, layer, closeLayer, toast, reduced } from './core.js';

const STATE = { nieuw: ['Te bekijken', '#5aa7ff'], monteren: ['Monteren', '#ffb340'], klaar: ['Klaar', '#4fd08a'], nee: ['Niet gebruiken', '#8d8791'] };
const len = (s) => (s ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : ''), at = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
const plain = (e) => String(e?.message || e).replace(/^.*Error: /, '');
export const title = (x) => (/^\d{4}-\d\d-\d\d[ _]\d\d-\d\d/.test(x.name) ? `Clip van ${at(x.time)}` : x.name), mb = (n) => `${Math.round(n / 1e6)} MB`;
export function dayName(d) { const t = new Date(d + 'T12:00'), y = new Date(); if (d === iso(y)) return 'Vandaag'; y.setDate(y.getDate() - 1); return d === iso(y) ? 'Gisteren' : dateNL(t, { weekday: 'long', day: 'numeric', month: 'long', ...(t.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); }
let only = 'alles';
const isKlaar = (x) => !!x.klaar;

export function clipsPage({ hub, PHONE, S, save, rerender, mic, start: first }) {
  const box = S.clips, l = (box?.list || []).slice(), note = (id) => S.clipnotes.find((n) => n.id === id), stateOf = (x) => (isKlaar(x) ? 'klaar' : note(x.id)?.state || 'nieuw');
  const put = (id, v) => { const n = note(id); if (n) Object.assign(n, v); else S.clipnotes.push({ id, state: 'nieuw', note: '', ...v }); save('clipnotes'); };
  const photo = (x, klaar) => { const el = h('div.cpic', {}, icon('film-strip')); if (x.pic) hub.clips.photo(x.id).then((src) => el.prepend(h('img', { src, alt: '', draggable: false, loading: 'lazy', onload: (e) => { e.target.classList.add('vis'); klaar?.(e.target); }, onerror: (e) => e.target.remove() }))).catch(() => {}); return el; };
  const shown = () => l.filter((x) => only === 'alles' || stateOf(x) === only), out = h('div');

  const card = (x, i) => {
    const st = stateOf(x), n = note(x.id), pic = photo(x), el = h('button.clip.rise', { class: st === 'nee' ? 'off' : '', style: `--d:${Math.min(i, 14)}`, 'data-id': x.id, title: PHONE ? null : `${title(x)}, ${mb(x.size)}`, draggable: PHONE ? null : 'true', onclick: () => open(x.id), ondragstart: (e) => { e.preventDefault(); hub.clips.drag(x.id); } },
      pic, x.dur > 0 && h('span.clen.num', {}, len(x.dur)), h('span.cst', { class: 's-' + st, style: `--c:${STATE[st][1]}`, title: STATE[st][0] }), h('div.cinf', {}, h('div.row', { style: 'gap:.4rem' }, h('b.grow.cut', {}, title(x)), h('span.faint.num', {}, at(x.time))), n?.note && h('div.dim.cut', {}, n.note.replace(/\s*\n\s*/g, ', '))));
    // Met je muis erop speelt de clip alvast zonder geluid. Sleep hem anders meteen naar Premiere.
    if (!PHONE && !reduced.matches) { let t = 0; const stop = () => { clearTimeout(t); const v = pic.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } };
      el.addEventListener('mouseenter', () => { t = setTimeout(() => { const v = h('video', { src: hub.clips.url(x.id), playsinline: true }); v.muted = true; v.currentTime = Math.max(0, x.dur * 0.7); v.onplaying = () => v.videoWidth && v.classList.add('vis'); v.onerror = () => v.remove(); pic.append(v); v.play().catch(() => {}); }, 350); }); el.addEventListener('mouseleave', stop); el.addEventListener('dragstart', stop); el.addEventListener('click', stop); }
    return el;
  };
  function fill() {
    const v = shown(), days = [...new Set(v.map((x) => x.day))]; let i = 0;
    out.replaceChildren(...(v.length ? days.map((d) => { const a = v.filter((x) => x.day === d); return h('section', { 'data-day': d }, h('div.sec', {}, dayName(d), h('span.faint', {}, a.length === 1 ? '1 clip' : `${a.length} clips`)), h('div.clips', {}, a.map((x) => card(x, i++)))); })
      : [h('div.card', { style: 'min-height:20rem;display:grid' }, l.length ? empty('film-strip', only === 'monteren' ? 'Niets om te monteren' : only === 'klaar' ? 'Nog niets klaar' : 'Alles bekeken', only === 'monteren' ? 'Zet een clip op Monteren, dan vind je hem hier terug.' : only === 'klaar' && !PHONE ? 'Alles wat je in Videos\\Shorts opslaat, komt hier vanzelf te staan.' : null) : PHONE ? empty('film-strip', 'Nog geen clips', 'Zet je pc aan met de hub open, dan komen ze hier vanzelf te staan.') : empty('film-strip', box?.missing ? 'De map met clips is er niet' : 'Nog geen clips', box?.missing ? 'Kies de map waar je clips in staan.' : 'Bewaar een clip in OBS, dan staat hij hier vanzelf.'), !PHONE && !l.length && h('button.pill.w', { style: 'justify-self:center;align-self:start', onclick: pick }, 'Map kiezen'))]));
  }
  const pick = async () => { try { if (await hub.clips.pick(only === 'klaar')) { toast('Map gekozen'); S.clips = await hub.clips.state(); rerender(); } } catch (e) { toast(plain(e)); } };

  function open(id) {
    let x, video = null, turn = 0; const order = (shown().some((y) => y.id === id) ? shown() : l).map((y) => y.id), stage = h('div.stage'), side = h('div.body'), foot = h('footer'), head = h('span'), count = h('span.count');
    const back = h('button.vnav.l', { 'aria-label': 'Vorige clip', onclick: () => step(-1) }, icon('caret-left')), next = h('button.vnav.r', { 'aria-label': 'Volgende clip', onclick: () => step(1) }, icon('caret-right'));
    const step = (d) => { const i = order.indexOf(x.id) + d; if (order[i]) show(order[i]); };
    const words = (t, sub) => h('div.empty', {}, icon('film-strip'), h('b', {}, t), sub && h('div', {}, sub));
    const staand = (m) => { const w = m.videoWidth || m.naturalWidth, g = m.videoHeight || m.naturalHeight; if (w && m.isConnected) stage.closest('.look')?.classList.toggle('staand', g > w * 1.05); };
    async function play(src, light) {
      const my = turn, v = h('video', { src, controls: true, playsinline: true, preload: 'auto', poster: x.pic ? await hub.clips.photo(x.id).catch(() => null) : null }); if (my !== turn) return; const id = x.id; video = v;
      // Kan de pc het origineel niet afspelen, dan maakt hij zelf een lichte versie.
      let done = false; const small = async () => { if (done || my !== turn) return; done = true; if (light) return stage.replaceChildren(words('Deze clip speelt niet af', PHONE ? 'Probeer het zo nog eens.' : 'Open hem met de knop Openen.')); v.remove(); stage.replaceChildren(words('Even klaarmaken', 'Dit duurt een paar tellen.')); try { const u = await hub.clips.light(id); if (my === turn) play(u, true); } catch (e) { if (my === turn) stage.replaceChildren(words('Afspelen lukte niet', plain(e))); } };
      v.onerror = small; v.onloadedmetadata = () => staand(v); v.onloadeddata = () => { if (!v.videoWidth) small(); }; stage.replaceChildren(v); v.play().catch(() => {});
    }
    async function start() {
      const my = ++turn, y = x; video?.pause(); video = null; if (!PHONE) return play(hub.clips.url(y.id));
      const have = await hub.clips.cached(y.id); if (my !== turn) return; if (have) return play(have, true);
      const pic = photo(y, staand), go = h('button.pill.w.again', { onclick: async () => { go.disabled = true; go.textContent = 'Je pc maakt hem klaar'; try { const u = await hub.clips.light(y.id); if (my === turn) play(u, true); } catch (e) { if (my === turn) { go.disabled = false; go.replaceChildren(icon('play'), 'Opnieuw'); toast(plain(e)); } } } }, icon('play'), 'Bekijk'); pic.classList.add('post'); stage.replaceChildren(pic, go);
    }
    function paint() {
      const n = note(x.id), st = stateOf(x), box = h('textarea.in', { rows: 7, placeholder: 'Bijvoorbeeld: begin bij 1:12, zoom in op de kill, tekst erbij', 'aria-label': 'Hoe monteer je deze clip' }), chips = h('div.row', { style: 'flex-wrap:wrap;gap:.4rem;margin-top:.5rem' });
      const times = () => chips.replaceChildren(...[...new Set(box.value.match(/\b\d{1,2}:[0-5]\d\b/g) || [])].slice(0, 12).map((t) => h('button.pill.sm.num', { title: 'Ga naar dit moment', onclick: () => { if (!video) return toast('Speel de clip eerst af'); const [a, b] = t.split(':'); video.currentTime = +a * 60 + +b; video.play().catch(() => {}); } }, icon('play'), t)));
      let t = 0; const id = x.id, keep = () => { clearTimeout(t); t = 0; if ((note(id)?.note || '') !== box.value) put(id, { note: box.value }); }; box.value = n?.note || ''; box.oninput = () => { times(); clearTimeout(t); t = setTimeout(keep, 600); }; box.onblur = keep; times();
      const mark = () => { const s = video?.currentTime; if (s == null) return toast('Speel de clip eerst af'); const v = box.value.replace(/\s+$/, ''); box.value = `${v}${v ? '\n' : ''}${len(s) || '0:00'} `; box.dispatchEvent(new Event('input')); if (!PHONE) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); } };
      side.replaceChildren(...[h('div.dim', { style: 'line-height:1.5' }, [`${dayName(x.day)} om ${at(x.time)}`, len(x.dur), mb(x.size)].filter(Boolean).join(' · ')), x.vol && heelKnop({ hub, PHONE, S, x }),
        !isKlaar(x) && h('div.f', {}, h('label', {}, 'Wat ga je ermee doen'), h('div.opts', {}, Object.entries(STATE).map(([k, [name]]) => h('button', { class: k === st ? 'on' : '', onclick: () => { put(x.id, { state: k }); paint(); } }, name)))),
        !isKlaar(x) && h('div.f', {}, h('label', {}, 'Hoe monteer je hem'), h('div.saybox.klein', {}, box, mic?.(box, () => { times(); keep(); })), h('button.pill.sm', { style: 'align-self:flex-start;margin-top:.5rem', onclick: mark }, icon('clock'), 'Dit moment noteren'), chips)].filter(Boolean));
      foot.replaceChildren(...(PHONE ? [h('span.dim', { style: 'font-size:.8rem;line-height:1.45' }, x.vol ? 'Je kijkt een lichte versie. Bewaren doet het origineel, in volle kwaliteit.' : 'Je kijkt een lichte versie. Het origineel staat op je pc.')] : [h('button.pill.w', { onclick: () => hub.clips.reveal(x.id).catch((e) => toast(plain(e))) }, icon('folder-open'), 'Toon in map'), h('button.pill', { onclick: () => { video?.pause(); hub.clips.open(x.id).catch((e) => toast(plain(e))); } }, 'Openen'), h('span.pill.cdrag', { draggable: 'true', title: 'Sleep deze knop naar je tijdlijn', ondragstart: (e) => { e.preventDefault(); video?.pause(); hub.clips.drag(x.id); } }, icon('scissors'), 'Sleep naar Premiere')]));
    }
    function show(to) {
      const y = (S.clips?.list || []).find((q) => q.id === to); if (!y) return toast('Deze clip staat niet meer in de map'); document.activeElement?.blur?.(); x = y; const i = order.indexOf(to); head.textContent = title(x); count.textContent = `${i + 1} van ${order.length}`; back.hidden = i < 1; next.hidden = i > order.length - 2; paint(); start();
    }
    layer(h('div.sheet.look.clook', { role: 'dialog', 'aria-label': 'Clip', tabindex: '-1', onkeydown: (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && e.target.tagName !== 'VIDEO') { e.preventDefault(); step(d); } if (e.key === ' ' && video && !/BUTTON|VIDEO/.test(e.target.tagName)) { e.preventDefault(); video.paused ? video.play() : video.pause(); } } },
      h('div.lside', {}, h('header', {}, head, h('button.rb', { 'aria-label': 'Sluiten', onclick: closeLayer }, icon('x'))), side, foot), h('div.lmain', {}, h('div.view', {}, stage, back, next, count))));
    show(id); const el = $('.sheet.look'); el.focus({ preventScroll: true });
    // Bij sluiten: video stoppen en de pagina bijwerken met wat je hebt aangepast.
    const ob = new MutationObserver(() => { if (el.isConnected) return; ob.disconnect(); turn++; video?.pause(); video?.removeAttribute('src'); video?.load(); setTimeout(rerender, 0); }); ob.observe($('#layer'), { childList: true });
  }
  fill();
  if (first) setTimeout(() => open(first), 60);
  const rij = heelRij({ hub, PHONE, S, photo });
  const seg = segment([['alles', 'Alles'], ['nieuw', 'Te bekijken'], ['monteren', 'Monteren'], ['klaar', 'Klaar']], only, (v) => { only = v; fill(); });
  return { tools: PHONE ? [] : [seg, h('button.rb', { 'aria-label': 'Andere map kiezen', title: 'Andere map kiezen', onclick: pick }, icon('gear-six')), h('button.pill.w', { onclick: () => hub.clips.folder(only === 'klaar') }, icon('folder-open'), 'Map openen')], body: PHONE ? [h('div.cseg', {}, seg), rij, out] : [rij, out] };
}
