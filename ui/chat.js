// Leest je Twitch-chat mee, voor de streamcijfers en de pagina Stream. Zonder account, en berichten worden niet bewaard.
const URL_IRC = 'wss://irc-ws.chat.twitch.tv:443';
const un = (s = '') => s.replace(/\\([s:rn\\])/g, (_, c) => ({ s: ' ', ':': ';', r: '', n: ' ', '\\': '\\' })[c]);
/** Het bericht zelf, achter de kanaalnaam. */
const say = (rest) => { const i = rest.indexOf(' :'); return i < 0 ? '' : rest.slice(i + 2); };
export class ChatCounter {
  constructor(onItem) { this.onItem = onItem; this.wait = 1000; }
  set(channel) { channel = (channel || '').toLowerCase(); if (channel === this.channel) return; this.channel = channel; clearTimeout(this.timer); const old = this.ws; this.ws = null; old?.close(); if (channel) this.connect(); }
  connect() {
    const ws = (this.ws = new WebSocket(URL_IRC)); this.seen = Date.now();
    ws.onopen = () => { ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + this.channel); };
    ws.onmessage = (e) => { this.seen = Date.now(); for (const l of e.data.split('\r\n')) if (l) this.line(l); };
    ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; this.timer = setTimeout(() => this.connect(), this.wait); this.wait = Math.min(30000, this.wait * 2); };
    clearInterval(this.beat);
    this.beat = setInterval(() => { if (this.ws?.readyState === 1) this.ws.send('PING :hub'); if (Date.now() - this.seen > 150000) this.ws?.close(); }, 60000);
  }
  line(raw) {
    let rest = raw; const tags = {};
    if (rest[0] === '@') { const i = rest.indexOf(' '); for (const kv of rest.slice(1, i).split(';')) { const j = kv.indexOf('='); tags[kv.slice(0, j)] = kv.slice(j + 1); } rest = rest.slice(i + 1); }
    const cmd = rest.replace(/^:\S+ /, '').split(' ')[0];
    if (cmd === 'PING') this.ws?.send('PONG :tmi.twitch.tv');
    else if (cmd === 'RECONNECT') this.ws?.close();
    else if (cmd === '366') this.wait = 1000;
    else if (cmd === 'USERNOTICE') this.onItem({ kind: 'event', text: un(tags['system-msg']), tags, note: say(rest) });
    else if (cmd === 'PRIVMSG') this.onItem({ kind: 'msg', name: un(tags['display-name']) || rest.slice(1).split('!')[0], bits: +tags.bits || 0, text: say(rest), tags });
    else if (cmd === 'CLEARMSG') this.onItem({ kind: 'gone', id: tags['target-msg-id'] });
    else if (cmd === 'CLEARCHAT') this.onItem({ kind: 'gone', user: tags['target-user-id'] || null, all: !tags['target-user-id'] });
  }
}
