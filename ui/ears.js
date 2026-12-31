// Inspreken in een tekstvak. Op de pc schrijft de hub zelf uit, op de iPhone doet Safari dat.
import { toast } from './core.js';
import { verbeter, kijkNa } from './woorden.js';
const PHONE = !globalThis.hub?.ears, Web = PHONE && (globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);
export const canHear = !PHONE || !!Web;
let now = null, off = null;

/** Zet de microfoon aan of uit voor dit vak. Er luistert er altijd maar één. */
export function hear(box, btn, changed = () => {}) {
  if (now) { const same = now.box === box; now.stop(); if (same) return; }
  const before = box.value.slice(0, box.selectionStart ?? box.value.length), after = box.value.slice(before.length), gap = before && !/\s$/.test(before) ? ' ' : '';
  const put = (t) => {
    t = verbeter(t); const mid = t && before ? gap + t : t; box.value = before + mid + (mid && after && !/^\s/.test(after) ? ' ' : '') + after;
    const at = before.length + mid.length; if (document.activeElement === box) box.setSelectionRange(at, at); box.scrollTop = box.scrollHeight; changed();
  };
  now = (PHONE ? phone : pc)(box, btn, put); return now;
}
/** Stopt met luisteren. Met weg=true telt wat nog onderweg is niet meer mee. */
export const hush = (weg) => (weg ? now?.drop() : now?.stop());
/** Wacht tot de laatste woorden erin staan. */
export const heard = async () => { if (!now) return; const n = now; n.stop(); await n.end; };

function pc(box, btn, put) {
  let stream = null, ctx = null, state = 'open', finish, late = null; const end = new Promise((r) => (finish = r)), label = btn.getAttribute('aria-label');
  const shut = () => { stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); stream = ctx = null; };
  const over = () => { if (state === 'dicht') return; state = 'dicht'; clearTimeout(late); shut(); btn.classList.remove('on', 'wacht'); btn.style.removeProperty('--lvl'); btn.setAttribute('aria-label', label); if (now === me) now = off = null; finish(); };
  const me = {
    box, end,
    stop() { if (state === 'open') { state = 'uit'; hub.ears.cancel(); return over(); } if (state !== 'aan') return; state = 'uit'; shut(); btn.classList.remove('on'); btn.classList.add('wacht'); hub.ears.stop(); late = setTimeout(over, 60000); },
    drop() { if (state !== 'dicht') { hub.ears.cancel(); over(); } },
  };
  off = (m) => {
    if (state === 'dicht') return; if (!box.isConnected) return me.drop();
    if (m.type === 'text' && m.text) put(m.text);
    if (m.type === 'end') { put(m.text); if (!m.text) toast('Ik hoorde niets. Staat de goede microfoon aan in Windows?'); over(); }
    if (m.type === 'error') { toast(m.text); over(); }
  };
  (async () => {
    btn.classList.add('wacht'); btn.setAttribute('aria-label', 'Stoppen met inspreken');
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
      if (state !== 'open') return got.getTracks().forEach((t) => t.stop()); stream = got;
      await hub.ears.start(); ctx = new AudioContext({ sampleRate: 16000 }); await ctx.audioWorklet.addModule('ui/ears-tap.js'); if (state !== 'open') return shut();
      const tap = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 });
      tap.port.onmessage = ({ data }) => { if (state !== 'aan') return; if (!box.isConnected) return me.drop(); let s = 0; for (const x of data) s += x * x; btn.style.setProperty('--lvl', Math.min(1, Math.sqrt(s / data.length) * 9).toFixed(2)); hub.ears.audio(data); };
      ctx.createMediaStreamSource(stream).connect(tap); state = 'aan'; btn.classList.remove('wacht'); btn.classList.add('on');
    } catch (e) {
      if (state === 'dicht') return; hub.ears.cancel(); over();
      toast(e.name === 'NotFoundError' ? 'Er is geen microfoon aangesloten' : e.name === 'NotAllowedError' ? 'Windows laat de microfoon niet toe. Zet hem aan bij Privacy, Microfoon.' : e.name === 'NotReadableError' ? 'De microfoon is bezet door een ander programma' : String(e.message).replace(/^.*Error: /, ''));
    }
  })();
  return me;
}
function phone(box, btn, put) {
  let finish; const end = new Promise((r) => (finish = r)), ears = new Web(); ears.lang = 'nl-NL'; ears.continuous = true; ears.interimResults = true; let gone = false;
  const me = { box, end, stop: () => ears.stop(), drop: () => { gone = true; ears.abort(); } };
  ears.onresult = (e) => { if (!gone) put([...e.results].map((r) => r[0].transcript).join('')); };
  ears.onerror = (e) => { if (e.error !== 'aborted' && e.error !== 'no-speech') toast('Dat lukt hier niet. Tik op het microfoontje op je toetsenbord om in te spreken.'); };
  ears.onend = () => { if (now === me) now = null; btn.classList.remove('on'); finish(); };
  try { ears.start(); btn.classList.add('on'); } catch { finish(); queueMicrotask(() => { if (now === me) now = null; }); }
  return me;
}
if (!PHONE) hub.ears.onText((m) => off?.(m));
else { const na = (b) => { if (b?.matches?.('textarea:not(.nktekst)') && now?.box !== b) kijkNa(b); }; document.addEventListener('focusout', (e) => na(e.target), true); document.addEventListener('click', (e) => e.target.closest?.('button') && na(document.activeElement), true); }
