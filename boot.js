import { cloud, begin } from './hub-web.js';
import { klaar } from './ui/intro.js';
const $ = (s) => document.querySelector(s), door = $('#door');
let app = null, fresh = false;
/** Een webapp op je beginscherm blijft dagen in het geheugen. Daarom kijkt hij zelf of er een nieuwe versie is, en ververst als je niets aan het doen bent. */
function renew() { if (!fresh) return; if (app?.busyNow()) return setTimeout(renew, 2000); if (app) history.replaceState(null, '', '#' + app.here()); location.reload(); }
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) {
  const sw = navigator.serviceWorker; sw.addEventListener('message', (e) => { if (!e.data?.fresh) return; e.ports[0]?.postMessage(1); if (!fresh) { fresh = true; renew(); } });
  sw.register('sw.js').then((r) => { let at = Date.now(); const look = () => { if (document.visibilityState !== 'visible' || Date.now() - at < 30e3) return; at = Date.now(); r.update().catch(() => {}); }; document.addEventListener('visibilitychange', look); addEventListener('pageshow', look); setInterval(look, 5 * 60e3); }).catch(() => {});
}
document.documentElement.classList.add('dark');

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function open() {
  door.classList.add('gone'); setTimeout(() => door.replaceChildren(), 450);
  app = await import('./ui/app.js'); for (const id of ['#panel', '#dock']) $(id).hidden = false; dispatchEvent(new Event('resize')); begin();
}
function login() {
  door.innerHTML = `<form class="lock2"><img src="assets/icon.png" alt=""><h1>Fabiannn Hub</h1><p id="hint"></p>
    <input class="in" id="mail" type="email" autocomplete="username" placeholder="E-mailadres" aria-label="E-mailadres" required>
    <input class="in" id="pw" type="password" autocomplete="current-password" placeholder="Wachtwoord" aria-label="Wachtwoord" required>
    <div id="say" role="alert"></div><button class="pill w" type="submit">Inloggen</button></form>`;
  $('#hint').textContent = installed ? 'Log in met het wachtwoord dat je op je pc hebt gekozen.' : 'Zet de hub eerst op je beginscherm: tik op Deel en dan op Zet op beginscherm. Log daarna daar in.';
  door.querySelector('form').onsubmit = async (e) => {
    e.preventDefault(); const b = door.querySelector('button'), say = $('#say'); b.disabled = true; say.textContent = '';
    try { await cloud.login($('#mail').value, $('#pw').value); b.textContent = 'Je hub wordt opgehaald'; await cloud.tick(); if (cloud.status !== 'gelijk') throw cloud.error || new Error('Geen verbinding'); await open(); }
    catch (err) { say.textContent = /invalid login/i.test(err.message) ? 'E-mailadres of wachtwoord klopt niet' : err.status === 429 ? 'Te vaak geprobeerd. Wacht even.' : 'Inloggen lukte niet. Heb je internet?'; b.disabled = false; b.textContent = 'Inloggen'; }
  };
}
if (cloud.session) open(); else { login(); klaar(); }
