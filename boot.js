import { cloud, begin } from './hub-web.js';
const $ = (s) => document.querySelector(s), door = $('#door');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
document.documentElement.classList.add('dark');

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function open() {
  door.classList.add('gone'); setTimeout(() => door.replaceChildren(), 450);
  await import('./ui/app.js'); for (const id of ['#panel', '#dock']) $(id).hidden = false; dispatchEvent(new Event('resize')); begin();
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
if (cloud.session) open(); else login();
