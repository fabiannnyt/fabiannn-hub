// Het live beeld van OBS in de hub. Loopt vanzelf zolang er een scherm in beeld is dat het toont, anders staat het stil en kost het niets.
// Pc: OBS stuurt het rechtstreeks naar dit venster. iPhone: de hub op je pc geeft het door, via je eigen wifi. Zonder geluid.
import { h, icon, layer, closeLayer, toast } from './core.js';

let pc = null, stroom = null, uitT = 0, hubb = null, SS = null, tel = null; const kijkers = new Map(), IJS = { iceServers: [] };
const meld = () => { for (const k of kijkers.keys()) k(stroom); }, dicht = () => { pc?.close(); pc = null; if (stroom) { stroom = null; meld(); } };
const klaar = (p) => (p.iceGatheringState === 'complete' ? null : new Promise((ok) => { p.addEventListener('icegatheringstatechange', () => p.iceGatheringState === 'complete' && ok()); setTimeout(ok, 1200); }));
function vang(p) {
  const s = new MediaStream(); p.ontrack = (e) => { try { e.receiver.jitterBufferTarget = 0; } catch { /* oudere versie */ } if (e.track.kind !== 'video') return; s.addTrack(e.track); e.track.onunmute = () => { if (pc === p) { stroom = s; fout = 0; meld(); } }; };
  p.onconnectionstatechange = () => { if (pc === p && ['failed', 'closed', PHONE() && 'disconnected'].includes(p.connectionState)) { if (p.connectionState === 'failed') fout++; dicht(); } };
}
const PHONE = () => !!hubb?.phone, mag = () => SS?.settings?.beeldAan === true; // Uit tot je het zelf aanzet: extra beeld kan je stream iets kosten.

/* OBS op Windows begrijpt het lange welkomstbericht van Chromium niet (DTLS met ML-KEM, mbedTLS). Daarom laat de hub OBS beginnen: setup:passive. */
/* pc: het beeld van OBS aannemen, en doorgeven aan je iPhone als die kijkt */
async function vanObs(m) {
  pc?.close(); const p = (pc = new RTCPeerConnection(IJS)); vang(p);
  try { await p.setRemoteDescription({ type: 'offer', sdp: m.sdp }); const a = await p.createAnswer(); await p.setLocalDescription({ type: 'answer', sdp: a.sdp.replace(/a=setup:active/g, 'a=setup:passive') }); await klaar(p); hubb.beeld.antwoord(m.id, p.localDescription.sdp); }
  catch (e) { console.error(e); hubb.beeld.antwoord(m.id, ''); if (pc === p) dicht(); }
}
function telWeg() { const t = tel; tel = null; t?.p.close(); t?.stop(); }
async function vanTel(k) {
  telWeg(); const p = new RTCPeerConnection(IJS), t = (tel = { p, stop: () => {} });
  try {
    await p.setRemoteDescription({ type: 'offer', sdp: k.sdp }); const tr = p.getTransceivers()[0]; tr.direction = 'sendonly'; t.stop = kijkMee((s) => { if (tel === t) tr.sender.replaceTrack(s?.getVideoTracks()[0] || null).catch(() => {}); }, 'tel');
    await p.setLocalDescription(await p.createAnswer()); const pr = tr.sender.getParameters(); if (pr.encodings?.[0]) { pr.encodings[0].maxBitrate = 2.5e6; pr.encodings[0].maxFramerate = 30; await tr.sender.setParameters(pr).catch(() => {}); } await klaar(p); if (tel === t) hubb.beeld.telAntwoord(k.id, p.localDescription.sdp);
  } catch (e) { console.error(e); if (tel === t) telWeg(); }
}

/* iPhone: vraag het beeld aan bij de pc */
let vraag = null, straks = 0, fout = 0;
async function telVraag() {
  if (!mag() || !kijkers.size || pc || !SS.knoppen?.obs || Date.now() < straks || document.visibilityState !== 'visible') return; straks = Date.now() + 14e3; const p = (pc = new RTCPeerConnection(IJS)), v = (vraag = { id: crypto.randomUUID(), p, ok: false }); vang(p);
  try { p.addTransceiver('video', { direction: 'recvonly' }); await p.setLocalDescription(await p.createOffer()); await klaar(p); if (vraag === v) hubb.beeld.vraag({ id: v.id, at: Date.now(), sdp: p.localDescription.sdp }); } catch { if (pc === p) dicht(); }
  setTimeout(() => { if (pc === p && p.connectionState !== 'connected') { if (v.ok) fout++; dicht(); meld(); } }, 13e3);
}
function telAntwoord() { const b = SS.knoppen?.beeld, v = vraag; if (!v || v.ok || b?.id !== v.id) return; v.ok = true; v.p.setRemoteDescription({ type: 'answer', sdp: b.sdp }).catch(() => dicht()); }

export function beeldStart(hub, S) {
  hubb = hub; SS = S; if (hub.phone) { addEventListener('hub-knoppen', telAntwoord); setInterval(telVraag, 1000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { straks = 0; telVraag(); } else if (pc) { hub.beeld.vraag(null); dicht(); } }); return; }
  hub.beeld.wens(false, false); hub.beeld.on((m) => (m.weg ? dicht() : m.tel ? vanTel(m.tel) : m.telweg ? telWeg() : vanObs(m)));
}
export const wens = () => { if (PHONE()) { if (kijkers.size && mag()) telVraag(); else { vraag = null; straks = 0; if (pc) hubb.beeld.vraag(null); dicht(); } } else { const w = mag() ? [...kijkers.values()] : []; hubb.beeld.wens(w.includes('hier'), w.includes('tel')); } };
/** Kijk mee met OBS. `fn` krijgt de MediaStream, of null als er geen beeld is. Geeft de functie terug waarmee je stopt. */
export function kijkMee(fn, wie = 'hier') { kijkers.set(fn, wie); clearTimeout(uitT); wens(); fn(stroom); return () => { if (kijkers.delete(fn)) { clearTimeout(uitT); uitT = setTimeout(wens, 4000); } }; }

/** De kaart met het beeld. Klik of tik voor groot. Dezelfde stroom, dus groot kijken kost OBS niets extra. */
export function beeldKaart({ S, hub, PHONE, scherm = false, zet }) {
  const v = h('video', { autoplay: true, playsinline: true, 'aria-label': 'Live beeld uit OBS' }); v.muted = true; v.playsInline = true; v.disablePictureInPicture = true;
  const leeg = h('div.empty.bdleeg'), live = h('span.tag.bdlive'), scene = h('span.bdsc.cut'), el = h('div.card.beeld' + (scherm ? '' : '.pop'), {}, leeg, v, h('div.bdvoet', {}, live, scene, h('span.grow'), zet && h('button.rb.sm.bduit', { 'aria-label': 'Live beeld uitzetten', title: 'Live beeld uitzetten', onclick: (e) => { e.stopPropagation(); zet(false); wens(); verf(); } }, icon('eye-slash')), h('button.rb.sm', { 'aria-label': scherm ? 'Sluiten' : 'Groot bekijken', title: scherm ? 'Sluiten' : 'Groot bekijken', onclick: (e) => { e.stopPropagation(); groot(); } }, icon(scherm ? 'x' : 'corners-out'))));
  const groot = () => (PHONE ? v.classList.contains('speelt') && (v.webkitEnterFullscreen ? v.webkitEnterFullscreen() : v.requestFullscreen?.()) : scherm ? closeLayer() : zet && !mag() ? 0 : layer(h('div.sheet.bdgroot', { role: 'dialog', 'aria-label': 'Live beeld' }, beeldKaart({ S, hub, PHONE, scherm: true }))));
  el.onclick = groot; let was = '', start = 0, weg = false, sinds = Date.now();
  const verf = () => {
    const o = S.knoppen?.obs, st = !mag() && zet ? 'dicht' : v.classList.contains('speelt') ? 'beeld' : o ? (fout > 1 && PHONE ? 'wifi' : Date.now() - sinds > 15e3 ? 'lang' : 'laden') : start && Date.now() - start < 45e3 ? 'starten' : 'uit'; if (!o || v.classList.contains('speelt')) sinds = Date.now(); live.textContent = o?.live ? 'Live' : 'Niet live'; live.classList.toggle('aan', !!o?.live); scene.textContent = o?.scene || ''; el.classList.toggle('zonder', !o); if (st === was) return; was = st; leeg.hidden = st === 'beeld';
    el.classList.toggle('dicht', st === 'dicht'); if (st === 'dicht') leeg.replaceChildren(icon('webcam'), h('b', {}, 'Live beeld staat uit'), h('div', {}, 'Zo kost het je stream niets.'), h('button.pill.w.sm', { style: 'margin-top:.6rem', onclick: (e) => { e.stopPropagation(); zet(true); sinds = Date.now(); wens(); verf(); } }, 'Beeld aanzetten'));
    if (st === 'laden') leeg.replaceChildren(icon('webcam'), h('div', {}, 'Beeld laden')); if (st === 'lang') leeg.replaceChildren(icon('webcam'), h('b', {}, 'Het beeld komt niet door'), h('div', {}, 'De hub blijft het proberen. Sluit OBS en open het opnieuw als dit blijft staan.')); if (st === 'wifi') leeg.replaceChildren(icon('webcam'), h('b', {}, 'Geen beeld'), h('div', {}, 'Dit werkt als je iPhone op dezelfde wifi zit als je pc.')); if (st === 'starten') leeg.replaceChildren(icon('webcam'), h('div', {}, 'OBS start op'));
    if (st === 'uit') leeg.replaceChildren(icon('webcam'), h('b', {}, 'OBS staat uit'), PHONE ? h('div', {}, 'Zet OBS aan op je pc, dan zie je hier je beeld.') : h('button.pill.w.sm', { style: 'margin-top:.6rem', onclick: async (e) => { e.stopPropagation(); start = Date.now(); verf(); try { await hub.beeld.start(); } catch (e) { start = 0; verf(); toast(String(e?.message || e).replace(/^.*Error: /, '') || 'OBS starten lukte niet. Open het zelf.'); } } }, 'OBS starten'));
  };
  const stop = kijkMee((s) => { if (weg) return; if (!s) { v.classList.remove('speelt'); } else if (v.srcObject !== s) { v.srcObject = s; v.onplaying = () => { v.classList.add('speelt'); verf(); }; v.play().catch(() => {}); } verf(); });
  let gezien = false, van = Date.now(); const t = setInterval(() => { if (el.isConnected) { gezien = true; return verf(); } if (gezien || Date.now() - van > 3000) { weg = true; clearInterval(t); stop(); v.srcObject = null; } }, 500); return el;
}
