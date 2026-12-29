// Titel, game en tags van je stream aanpassen, vanaf de streampagina. Op Twitch meteen, op YouTube de titel. Werkt op je pc en je iPhone.
import { $, h, icon, layer, closeLayer, toast } from './core.js';

const plain = (e) => String(e?.message || e).replace(/^.*Error: /, ''), kaal = (s) => String(s).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 25), YT = 100, TW = 140;
let ytOok = null;
/** `klaar` hoort wat er nu op je kanaal staat, `bewaar` legt je laatste titels vast. */
export function kanaalSheet({ hub, set, PHONE, bewaar, klaar, koppelTwitch }) {
  const v = { title: '', game: null, tags: [] }; let info = null, bezig = false, was = '';
  const titel = h('textarea.in.ktitel', { rows: 2, maxlength: TW, 'aria-label': 'Titel van je stream', placeholder: 'Waar gaat je stream over?', oninput: () => { titel.value = titel.value.replace(/\n/g, ' '); v.title = titel.value; tel(); } });
  const teller = h('span.num.dim'), melding = h('div.kmeld', { role: 'status', hidden: true }), body = h('div.body'), ok = h('button.pill.w', { disabled: true, onclick: () => opslaan() }, 'Opslaan');
  const zeg = (t, fout) => { melding.hidden = !t; melding.className = 'kmeld' + (fout ? ' fout' : ''); melding.replaceChildren(icon(fout ? 'warning' : 'check'), h('span', {}, t || '')); };
  const tel = () => { const n = v.title.length, kort = ytAan() && n > YT; teller.textContent = `${n} van ${TW}`; ytHint.textContent = kort ? `YouTube kan ${YT} tekens aan en krijgt een ingekorte titel.` : ytTekst(); ok.disabled = bezig || !info || !v.title.trim() || !(info.tw?.mag || ytAan()); };

  /* game zoeken */
  const zoek = h('input.in', { 'aria-label': 'Zoek een game', placeholder: 'Zoek een game of categorie', autocomplete: 'off', oninput: () => straks(), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); lijst.querySelector('button')?.click(); } } }), lijst = h('div.kgames'), gekozen = h('div');
  let t = 0, loopt = false, volgende = null; const blok = () => h('span.ic.c-purple', {}, icon('twitch-logo')), doos = (g) => (g.box ? h('img', { src: g.box, alt: '', onerror: (e) => e.target.replaceWith(blok()) }) : blok());
  const kies = (g) => { v.game = g; zoek.value = ''; volgende = null; clearTimeout(t); lijst.replaceChildren(); game(); };
  const game = () => { gekozen.replaceChildren(v.game ? h('div.kgame', {}, doos(v.game), h('b.grow.cut', {}, v.game.name), h('button.rb.sm', { 'aria-label': 'Andere game kiezen', title: 'Andere game kiezen', onclick: () => { v.game = null; game(); zoek.focus(); } }, icon('x'))) : ''); zoek.hidden = !!v.game; };
  const straks = () => { clearTimeout(t); t = setTimeout(() => { volgende = zoek.value.trim(); ga(); }, PHONE ? 500 : 280); };
  /* Eén vraag tegelijk, daarna meteen de nieuwste. Zo komt een oud antwoord nooit over een nieuw heen. */
  const ga = async () => { if (loopt || volgende == null) return; const q = volgende; volgende = null; if (!q) return lijst.replaceChildren(); loopt = true; if (!lijst.children.length) lijst.replaceChildren(h('div.dim.kwacht', {}, 'Zoeken')); try { const l = await hub.kanaal('zoek', q); if (volgende == null && zoek.value.trim() === q) lijst.replaceChildren(...(l.length ? l.map((g) => h('button.kgame', { onclick: () => kies(g) }, doos(g), h('span.grow.cut', {}, g.name))) : [h('div.dim.kwacht', {}, 'Niets gevonden')])); } catch (e) { lijst.replaceChildren(h('div.dim.kwacht', {}, plain(e))); } finally { loopt = false; if (volgende != null) ga(); } };

  /* tags */
  const chips = h('div.opts.ktags'), tagIn = h('input.in', { 'aria-label': 'Tag toevoegen', placeholder: 'Tag erbij, bijvoorbeeld Nederlands', maxlength: 40, autocomplete: 'off', onkeydown: (e) => { if (['Enter', ',', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); erbij(); } }, onblur: () => erbij() });
  const erbij = () => { for (const x of tagIn.value.split(/[,\s]+/).map(kaal).filter(Boolean)) if (v.tags.length < 10 && !v.tags.some((y) => y.toLowerCase() === x.toLowerCase())) v.tags.push(x); tagIn.value = ''; tags(); };
  const tags = () => { chips.replaceChildren(...v.tags.map((x) => h('button.on', { 'aria-label': `Tag ${x} weghalen`, onclick: () => { v.tags = v.tags.filter((y) => y !== x); tags(); } }, x, icon('x')))); chips.hidden = !v.tags.length; tagIn.hidden = v.tags.length >= 10; };

  /* youtube */
  const ytAan = () => !!info?.yt?.mag && !info.yt.fout && ytOok !== false, ytHint = h('div.dim.khint'), ytKnop = h('button', { onclick: () => { ytOok = !ytAan(); yt(); tel(); } }, 'Ook op YouTube');
  const ytTekst = () => { const y = info?.yt; return !y?.mag ? '' : y.fout ? y.fout + '.' : !ytAan() ? 'De titel op YouTube blijft zoals hij is.' : y.nu ? `${y.nu.live ? 'Nu live' : 'Staat klaar'}${y.nu.wie ? ' op ' + y.nu.wie : ''}. Alleen de titel, want YouTube laat de game niet aanpassen.` : 'Er staat nog geen stream klaar. De hub zet de titel erop zodra je live gaat.'; };
  const yt = () => { ytKnop.className = ytAan() ? 'on' : ''; ytKnop.setAttribute('aria-pressed', String(ytAan())); ytKnop.disabled = !!info?.yt?.fout; ytHint.textContent = ytTekst(); };
  const vraag = (ic, c, naam, waarom, doe) => h('div.card.kvraag', {}, h('span.ic.c-' + c, {}, icon(ic)), h('div.grow', {}, h('b', {}, naam), h('div.dim', {}, PHONE ? 'Geef één keer toestemming in de hub op je pc. Daarna werkt het ook hier.' : waarom)), !PHONE && h('button.pill.w.sm', { onclick: doe }, 'Toestemming geven'));

  const teken = () => {
    const x = info.tw || {}, y = info.yt || {}, oud = (set.titels || []).filter((r) => r.title !== v.title).slice(0, 5), f = (l, ...k) => h('div.f', {}, h('label', {}, l), ...k);
    body.replaceChildren(...[
      x.fout ? h('div.kmeld.fout', {}, icon('warning'), h('span', {}, x.fout)) : !x.mag && vraag('twitch-logo', 'purple', 'Twitch', 'De hub mag nu alleen meelezen. Geef één keer toestemming om je titel, game en tags aan te passen.', koppelTwitch),
      (x.mag || y.mag) && h('div.f', {}, h('div.row', {}, h('label.grow', {}, 'Titel'), teller), titel),
      x.mag && f('Game', gekozen, zoek, lijst), x.mag && f('Tags', chips, tagIn),
      y.mag ? f('YouTube', h('div.opts', {}, ytKnop), ytHint) : y.on && vraag('youtube-logo', 'red', 'YouTube', 'Laat de hub ook de titel van je YouTube-stream aanpassen. Google noemt dit het beheren van je video\'s. De hub verandert alleen de titel van je stream.', async () => { try { await hub.stage.youtube(true); toast('Ga verder in je browser'); } catch (e) { toast(plain(e)); } }),
      (x.mag || y.mag) && oud.length > 0 && f('Laatst gebruikt', h('div.koud', {}, ...oud.map((r) => h('button', { onclick: () => { v.title = titel.value = r.title; if (x.mag) { v.game = r.game || null; v.tags = [...(r.tags || [])]; } game(); tags(); tel(); } }, h('b.cut', {}, r.title), h('span.dim.cut', {}, [r.game?.name, ...(r.tags || [])].filter(Boolean).join(', ')))))),
      melding].filter(Boolean));
    game(); tags(); yt(); tel();
  };
  const haal = async (eerst) => {
    try { const n = await hub.kanaal('lees'); if (!el.isConnected) return; const s = JSON.stringify([n.tw?.mag, n.tw?.on, n.yt?.mag, n.yt?.on]); if (!eerst && s === was) return; was = s; info = n; if (eerst || !v.title) { v.title = titel.value = n.tw?.title || n.yt?.nu?.title || n.yt?.straks || ''; v.game = n.tw?.game || null; v.tags = [...(n.tw?.tags || [])]; } teken(); }
    catch (e) { if (eerst && el.isConnected) body.replaceChildren(h('div.kmeld.fout', {}, icon('warning'), h('span', {}, plain(e))), h('button.pill.sm', { style: 'align-self:flex-start', onclick: () => { laad(); haal(true); } }, 'Opnieuw proberen')); }
  };
  const opslaan = async () => {
    if (ok.disabled) return; erbij(); bezig = true; ok.textContent = 'Opslaan bezig'; tel(); zeg('');
    try {
      const b = { title: v.title.trim(), game: v.game?.id || '', tags: v.tags, tw: !!info.tw?.mag, yt: info.yt?.mag ? ytAan() : undefined }; if (!info.tw?.mag) { delete b.game; delete b.tags; } else if (!v.game) b.game = info.tw.game ? '0' : undefined;
      const r = await hub.kanaal('zet', b), fout = [r.tw && !r.tw.ok && (/Twitch/.test(r.tw.why) ? r.tw.why : 'Twitch: ' + r.tw.why), r.yt && !r.yt.ok && (/YouTube/.test(r.yt.why) ? r.yt.why : 'YouTube: ' + r.yt.why)].filter(Boolean), goed = [r.tw?.ok && 'Twitch', r.yt?.ok && !r.yt.straks && 'YouTube'].filter(Boolean);
      if (r.tw?.ok || r.yt?.ok) { set.titels = [{ title: b.title, game: v.game && { id: v.game.id, name: v.game.name, box: v.game.box || '' }, tags: [...v.tags] }, ...(set.titels || []).filter((x) => x.title !== b.title)].slice(0, 8); bewaar(); if (r.tw?.ok) klaar({ title: b.title, game: v.game?.name || '' }); }
      if (fout.length) return zeg((goed.length ? `Aangepast op ${goed.join(' en ')}. ` : '') + fout.join('. ') + '.', true); if (el.isConnected) closeLayer(); toast(goed.length ? `Aangepast op ${goed.join(' en ')}${r.yt?.straks ? '. YouTube volgt zodra je live gaat' : ''}` : 'Bewaard. YouTube volgt zodra je live gaat');
    } catch (e) { zeg(plain(e), true); } finally { bezig = false; ok.textContent = 'Opslaan'; tel(); }
  };
  const laad = () => body.replaceChildren(h('div.dim.kwacht', {}, PHONE ? 'Ophalen bij je pc' : 'Ophalen'));
  const el = h('div.sheet.kanaal', { role: 'dialog', 'aria-label': 'Je stream aanpassen', onkeydown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.target === titel)) { e.preventDefault(); opslaan(); } } },
    h('header', {}, 'Je stream aanpassen', h('button.rb', { onclick: closeLayer, 'aria-label': 'Sluiten' }, icon('x'))), body, h('footer', {}, ok, h('button.pill', { onclick: closeLayer }, 'Annuleren')));
  laad(); layer(el); haal(true); const k = setInterval(() => { if (!el.isConnected) return clearInterval(k); if (!PHONE && !bezig && info?.yt?.on && !info.yt.mag) haal(false); }, 3000);
}
