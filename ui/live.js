// De pagina Stream: chat van Twitch en YouTube door elkaar, je kijkers en alles wat er binnenkomt.
// De chat blijft nergens bewaard. Van de alerts onthoudt de hub de laatste zestig, op dit apparaat.
import { h, icon, nf, reduced } from './core.js';

const MAX = 200, KEEP = 60, TYPE = {
  follow: ['user-plus', 'blue'], sub: ['star', 'purple'], gift: ['gift', 'purple'], bits: ['diamond', 'teal'], raid: ['users', 'orange'], tip: ['coins', 'green'], points: ['sparkle', 'pink'], super: ['coins', 'red'], member: ['crown-simple', 'red'], shop: ['shopping-bag', 'green'],
};
const NAME = { twitch: ['twitch-logo', 'Twitch', '#a970ff'], youtube: ['youtube-logo', 'YouTube', '#ff4e45'] };
const time = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
const cash = (n, cur) => { try { return (+n).toLocaleString('nl-NL', { style: 'currency', currency: cur || 'EUR' }); } catch { return nf(n); } };
const months = (n) => (+n > 1 ? `, al ${nf(n)} maanden` : '');
/** Eén zin per alert, zoals je hem op stream zou voorlezen. */
export function sentence(a) {
  const yt = a.p === 'youtube', m = {
    follow: yt ? 'is nu abonnee' : 'volgt je nu', sub: (a.prime ? 'heeft een Prime-sub' : 'heeft een sub') + months(a.n), gift: a.n > 1 ? `geeft ${nf(a.n)} subs weg` : 'geeft een sub weg', bits: `geeft ${nf(a.n || 0)} bits`, raid: a.n > 1 ? `komt binnen met ${nf(a.n)} kijkers` : 'raidt je kanaal',
    tip: `doneert ${cash(a.n || 0, a.cur)}`, points: `wisselt in: ${a.what || 'een beloning'}`, super: `stuurt een Super Chat van ${cash(a.n || 0, a.cur)}`, member: 'is nu kanaallid', shop: `kiest ${a.what || 'iets uit je winkel'}`,
  }; return m[a.kind] || '';
}
/** Een sub, cadeau of raid uit de Twitch-chat als alert. Losse cadeausubs uit een grote gift tellen niet nog eens apart. */
export function fromChat(m, now = Date.now()) {
  const t = m.tags || {}, id = 'tw-' + (t.id || now + Math.random()), who = m.kind === 'event' ? t['display-name'] || t.login : m.name, a = { id, at: +t['tmi-sent-ts'] || now, p: 'twitch', who: who || 'Iemand' };
  if (m.kind === 'msg') return m.bits ? { ...a, kind: 'bits', n: m.bits, note: m.text } : null;
  const k = t['msg-id'], p = (n) => t['msg-param-' + n];
  if (k === 'sub' || k === 'resub') return { ...a, kind: 'sub', n: +p('cumulative-months') || 1, prime: p('sub-plan') === 'Prime', note: m.note };
  if (k === 'submysterygift') return { ...a, kind: 'gift', n: +p('mass-gift-count') || 1 }; if (k === 'subgift') return p('community-gift-id') ? null : { ...a, kind: 'gift', n: 1, note: `Voor ${p('recipient-display-name') || 'iemand'}` };
  if (k === 'raid') return { ...a, kind: 'raid', who: p('displayName') || a.who, n: +p('viewerCount') || 0 }; return null;
}
/** Knipt een Twitch-bericht in tekst en emotes. Twitch telt in hele tekens, dus emoji tellen als één. */
export function parts(text, emotes) {
  const ch = [...text], at = []; for (const e of (emotes || '').split('/')) { const [id, r] = e.split(':'); if (r && /^\w+$/.test(id)) for (const x of r.split(',')) { const [a, b] = x.split('-').map(Number); if (b >= a) at.push([a, b, id]); } }
  const out = []; let i = 0; for (const [a, b, id] of at.sort((x, y) => x[0] - y[0])) { if (a < i) continue; if (a > i) out.push(ch.slice(i, a).join('')); out.push({ id, t: ch.slice(a, b + 1).join('') }); i = b + 1; } if (i < ch.length) out.push(ch.slice(i).join('')); return out;
}
const HUES = ['#ff7f9f', '#ffb340', '#7ddc8f', '#5ac8fa', '#a98bff', '#ff9d6c', '#6fe3d6', '#f2a6ff'], hue = (s) => HUES[[...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length];
const pic = (e) => h('img.emo', { src: `https://static-cdn.jtvnw.net/emoticons/v2/${e.id}/default/dark/2.0`, alt: e.t, title: e.t, onerror: (x) => x.target.replaceWith(e.t) });
const rolesOf = (t) => { const b = t.badges || ''; return [/broadcaster/.test(b) && 'broadcaster', (t.mod === '1' || /moderator/.test(b)) && 'moderator', /vip/.test(b) && 'vip', /subscriber|founder/.test(b) && 'subscriber'].filter(Boolean); };
const ROLE = { broadcaster: ['crown-simple', 'Jij', '#ffb340'], moderator: ['shield-check', 'Moderator', '#4fd08a'], vip: ['diamond', 'VIP', '#ff7fd1'], subscriber: ['star', 'Sub of lid', '#a98bff'] };

export class Live {
  constructor() { this.chat = []; let a = []; try { a = JSON.parse(localStorage.stageAlerts || '[]'); } catch { /* leeg beginnen */ } this.alerts = Array.isArray(a) ? a : []; this.cut = +localStorage.stageCut || 0; this.links = null; this.onChange = () => {}; this.chatBox = this.alertBox = null; }
  /** Bericht uit de Twitch-chat. */
  twitch(m) {
    if (m.kind === 'gone') return m.all ? this.gone({ p: 'twitch', every: true }) : this.gone(m.id ? { id: m.id } : { p: 'twitch', user: m.user });
    const a = fromChat(m), t = m.tags || {}; if (a) this.alert(a);
    if (m.kind === 'msg') { const me = /^\x01ACTION (.*)\x01$/.exec(m.text || ''); this.say({ id: t.id, uid: t['user-id'], p: 'twitch', name: m.name, text: me ? me[1] : m.text, emotes: t.emotes, color: t.color, roles: rolesOf(t), bits: m.bits, at: Date.now() }); }
  }
  /** Bericht van de pc zelf: YouTube, StreamElements en kanaalpunten. */
  pc(m) { if (m.t === 'state') { this.links = m.state; this.onChange(); } if (m.t === 'chat') this.say(m.m); if (m.t === 'gone') this.gone(m); if (m.t === 'alert') this.alert(m.a); }
  say(m) {
    if (m.id && this.chat.some((x) => x.id === m.id)) return; this.chat.push(m); if (this.chat.length > MAX) this.chat.shift(); const b = this.chatBox; if (!b?.isConnected) return;
    const end = this.atEnd(); b.querySelector('.empty')?.remove(); b.append(this.msg(m, true)); while (b.children.length > MAX) b.firstChild.remove(); if (end) b.scrollTop = b.scrollHeight; else if (this.more) this.more.hidden = false;
  }
  atEnd() { const b = this.chatBox; return b.scrollHeight - b.scrollTop - b.clientHeight < 60; }
  gone({ id, p, user, every }) { const hit = (m) => (id ? m.id === id : m.p === p && (every || (user && m.uid === user))); this.chat = this.chat.filter((m) => !hit(m)); if (this.chatBox?.isConnected) for (const e of [...this.chatBox.children]) if (e.m && hit(e.m)) e.remove(); }
  alert(a) {
    if (!TYPE[a.kind] || a.at <= this.cut || this.alerts.some((x) => x.id === a.id)) return; const i = this.alerts.findIndex((x) => x.at <= a.at), at = i < 0 ? this.alerts.length : i; if (at >= KEEP) return; this.alerts.splice(at, 0, a); this.alerts.length = Math.min(this.alerts.length, KEEP); this.keep(); const b = this.alertBox; if (!b?.isConnected) return this.onChange();
    b.querySelector('.empty')?.remove(); b.insertBefore(this.card(a, true), b.children[at] || null); while (b.children.length > KEEP) b.lastChild.remove(); this.onChange();
  }
  keep() { try { localStorage.stageAlerts = JSON.stringify(this.alerts); } catch { /* vol geheugen */ } }
  msg(m, fresh) {
    const yt = m.p === 'youtube', c = /^#[0-9a-f]{6}$/i.test(m.color || '') ? m.color : hue(m.uid || m.name), [ic, l, col] = NAME[m.p] || NAME.twitch, text = yt ? [m.text] : parts(m.text || '', m.emotes).map((x) => (typeof x === 'string' ? x : pic(x)));
    const el = h('div.cm.sel', { class: fresh && !reduced.matches ? 'new' : '' }, h('span.cp', { title: l, style: `color:${col}` }, icon(ic)), h('span', {}, (m.roles || []).filter((r) => ROLE[r]).slice(0, 2).map((r) => h('span.cr', { title: ROLE[r][1], style: `color:${ROLE[r][2]}` }, icon(ROLE[r][0]))), h('b', { style: `color:color-mix(in srgb,${c} 52%,#fff)` }, m.name), h('span.ct', {}, ' ', ...text))); el.m = m; return el;
  }
  card(a, fresh) {
    const [ic, c] = TYPE[a.kind], from = NAME[a.p], el = h('button.al', { class: (a.done ? 'done' : '') + (fresh && !reduced.matches ? ' new' : ''), 'aria-pressed': String(!!a.done), title: 'Klik om af te vinken', onclick: () => { a.done = !a.done; el.classList.toggle('done', a.done); el.setAttribute('aria-pressed', String(a.done)); this.keep(); this.onChange(); } },
      h('span.ic.c-' + c, {}, icon(ic)), h('span.grow', {}, h('span', {}, h('b', {}, a.who), ' ', sentence(a)), a.note && h('span.an', {}, a.note)), h('span.at', {}, from && h('i', { style: `color:${from[2]}`, title: from[1] }, icon(from[0])), time(a.at), h('i.ok', {}, icon('check')))); return el;
  }
  /** De twee kolommen. Bij opnieuw tekenen staat alles er meteen weer. */
  chatPane(none) {
    const box = (this.chatBox = h('div.cl', { role: 'log', 'aria-label': 'Chat' }, this.chat.length ? this.chat.map((m) => this.msg(m)) : none)); this.more = h('button.pill.w.sm.cmore', { onclick: () => { box.scrollTo({ top: box.scrollHeight, behavior: reduced.matches ? 'auto' : 'smooth' }); } }, 'Nieuwe berichten', icon('caret-down')); this.more.hidden = true;
    box.onscroll = () => { if (this.atEnd()) this.more.hidden = true; }; requestAnimationFrame(() => (box.scrollTop = box.scrollHeight)); return [box, this.more];
  }
  alertPane(none) { return (this.alertBox = h('div.cl', { 'aria-label': 'Alerts' }, this.alerts.length ? this.alerts.map((a) => this.card(a)) : none)); }
  open() { const nu = Date.now(); return this.alerts.filter((a) => !a.done && nu - a.at < 2 * 36e5).length; }
  /** Alles afvinken, bijvoorbeeld voor een nieuwe stream. */
  clear() { this.alerts = []; this.cut = localStorage.stageCut = Date.now(); this.keep(); }
}
