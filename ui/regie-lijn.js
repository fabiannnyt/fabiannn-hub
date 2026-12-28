// Verbinding van de Regiekamer: meldt dat er gekeken wordt en krijgt daarna elke seconde alle wedstrijden binnen via Supabase Realtime.
import { CLOUD_URL, CLOUD_KEY } from './sync.js';
export class Lijn {
  /** onState: verbinden, klaar, sleutel (klopt niet) of fout. */
  constructor({ key, onMessage, onState = () => {}, url = CLOUD_URL }) { Object.assign(this, { key, onMessage, onState, url }); this.servers = []; this.lag = []; this.skew = null; this.wait = 1000; }
  /** Klok van de server, geschat uit de snelste berichten. Schuift rustig bij, zodat het beeld niet verspringt. */
  now() { return Date.now() - (this.skew ?? 0); }
  start() { if (this.on) return; this.on = true; this.last = 0; this.onState('verbinden'); this.kijk(); this.beat = setInterval(() => { if (this.ws?.readyState === 1) this.send('phoenix', 'heartbeat', {}); }, 25000); this.quiet = setInterval(() => { if (this.skew != null && Date.now() - this.last > 5000) this.onMessage({ t: this.now(), stap: 200, matches: [] }); }, 1000); }
  stop() { this.on = false; clearTimeout(this.t); clearTimeout(this.r); clearInterval(this.beat); clearInterval(this.quiet); this.close(); }
  close() { const w = this.ws; this.ws = null; this.topic = null; w?.close(); }
  async kijk() {
    if (!this.on) return; clearTimeout(this.t); let next = 20000;
    try {
      const r = await fetch(this.url + '/functions/v1/server', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'kijk', key: this.key }), signal: AbortSignal.timeout(8000) }), j = await r.json().catch(() => ({})); if (!this.on) return;
      if (r.status === 401) { this.onState('sleutel'); this.close(); next = 60000; } else if (!r.ok || !j.kanaal) throw new Error('kijk ' + r.status); else if (j.kanaal !== this.topic) this.open(j.kanaal);
    } catch { next = 5000; if (!this.ws) this.onState('fout'); }
    if (this.on) this.t = setTimeout(() => this.kijk(), next);
  }
  send(topic, event, payload) { this.ref = (this.ref || 0) + 1; this.ws.send(JSON.stringify({ topic, event, payload, ref: String(this.ref), join_ref: event === 'phx_join' ? String(this.ref) : undefined })); }
  open(topic) {
    this.close(); this.topic = topic; const ws = (this.ws = new WebSocket(`${this.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${CLOUD_KEY}&vsn=1.0.0`)), name = 'realtime:' + topic;
    ws.onopen = () => this.send(name, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } });
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== name) return; if (m.event === 'phx_reply' && m.payload?.status === 'ok') { this.wait = 1000; this.onState('klaar'); this.skew ??= 0; } else if (m.event === 'phx_reply' || m.event === 'phx_error' || m.event === 'phx_close') ws.close(); else if (m.event === 'broadcast' && m.payload?.event === 'live') this.take(m.payload.payload); };
    ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; this.topic = null; if (!this.on) return; this.onState('verbinden'); clearTimeout(this.r); this.r = setTimeout(() => this.kijk(), this.wait); this.wait = Math.min(20000, this.wait * 2); };
  }
  take(m) {
    if (!m || !Array.isArray(m.matches)) return; const d = Date.now() - m.t; this.last = Date.now(); this.lag = [...this.lag, d].slice(-20); const best = Math.min(...this.lag); this.skew = this.fixed ? this.skew + Math.max(-40, Math.min(40, best - this.skew)) : best; this.fixed = true;
    let s = this.servers.indexOf(m.server); if (s < 0) s = this.servers.push(m.server) - 1; this.onMessage(s ? { ...m, caster: m.caster && { ...m.caster, match: m.caster.match + s * 1e6 }, matches: m.matches.map((x) => ({ ...x, id: x.id + s * 1e6 })) } : m);
  }
}
