// Houdt pc en iPhone gelijk via Supabase. Wordt door beide gebruikt.
export const CLOUD_URL = 'https://qlomohfptwxvjxyiohzj.supabase.co';
// Openbare sleutel: geeft zonder inloggen nergens toegang toe.
export const CLOUD_KEY = 'sb_publishable_xrgPQ_pY_Ffok8fFsE8QNw_028mIY7g';

const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Tekst met vaste volgorde van velden. De database bewaart die volgorde namelijk niet. */
export const canon = (v) => JSON.stringify(v, (_k, x) => (plain(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x)) ?? 'null';
export const same = (a, b) => canon(a) === canon(b);
const byId = (v) => Array.isArray(v) && v.every((x) => plain(x) && x.id != null);

/** Voegt twee versies samen op basis van hun laatste gedeelde stand. Bij een botsing in hetzelfde veld wint `mine`. */
export function merge(base, mine, theirs) {
  if (same(mine, base) || same(mine, theirs)) return theirs;
  if (same(theirs, base)) return mine;
  if (byId(mine) && byId(theirs) && (base == null || byId(base))) {
    const map = (l) => new Map((l || []).map((x) => [x.id, x])), B = map(base), M = map(mine), T = map(theirs), out = [];
    const ids = (l) => (l || []).map((x) => x.id), moved = !same(ids(mine), ids(base));
    const [first, second] = moved ? [mine, theirs] : [theirs, mine];
    const keep = (id) => {
      const b = B.get(id), m = M.get(id), t = T.get(id);
      if (m && t) return merge(b, m, t);
      const left = m || t; return b && same(left, b) ? null : left;
    };
    const seen = new Set(first.map((x) => x.id));
    for (const x of second) if (!seen.has(x.id)) { const v = keep(x.id); if (v) out.push(v); }
    for (const x of first) { const v = keep(x.id); if (v) out.push(v); }
    return out;
  }
  if (plain(mine) && plain(theirs)) {
    const b = plain(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      if (k in mine && k in theirs) out[k] = merge(b[k], mine[k], theirs[k]);
      else { const left = k in mine ? mine[k] : theirs[k]; if (!(k in b) || !same(left, b[k])) out[k] = left; }
    }
    return out;
  }
  return mine;
}

/**
 * store: { get(), set(state) } bewaart sessie en laatste gedeelde stand.
 * local: { read(name), write(name, value) } leest en schrijft op dit apparaat, zonder wachten.
 * vast: grote lijsten die nooit ter plekke wijzigen maar altijd als geheel worden vervangen.
 * both: verzamelingen die op beide apparaten te bewerken zijn; send en take: alleen heen of alleen terug.
 */
export class Cloud {
  constructor({ store, local, both, send = [], take = [], vast = [], onState = () => {}, fetch: f }) {
    Object.assign(this, { store, local, both, send, take, vast, klaar: {}, onState, http: f || ((...a) => fetch(...a)) });
    this.state = store.get() || {}; this.state.docs ??= {}; this.status = this.state.session ? 'start' : 'uit';
    for (const n of take) if (this.state.docs[n]) delete this.state.docs[n].base; // alleen ophalen: dan is de laatste stand dubbel bewaren niet nodig
  }
  get session() { return this.state.session; }
  keep() { this.store.set(this.state); }
  say(s) { if (s !== this.status) { this.status = s; this.onState(s); } }
  async call(path, { method = 'GET', body, token, headers = {}, raw, slow } = {}) {
    const r = await this.http(CLOUD_URL + path, { method, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)), headers: { apikey: CLOUD_KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(raw ? {} : { 'Content-Type': 'application/json' }), ...headers }, signal: AbortSignal.timeout(raw || slow ? 120000 : 20000) });
    if (!r.ok) { const t = await r.text(); let why = t; try { const j = JSON.parse(t); why = j.fout || j.msg || j.error_description || j.message || t; } catch {} throw Object.assign(new Error(why), { status: r.status }); }
    return r;
  }
  hold(d) { this.state.session = { access: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in - 90) * 1000, uid: d.user.id, email: d.user.email }; this.keep(); }
  async login(email, password) {
    const d = await (await this.call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim(), password } })).json();
    if (this.state.owner && this.state.owner !== d.user.id) this.state.docs = {};
    this.state.owner = d.user.id; this.hold(d); this.say('start');
  }
  async logout() { const t = this.session?.access; this.state = { docs: {} }; this.keep(); this.say('uit'); if (t) await this.call('/auth/v1/logout?scope=local', { method: 'POST', token: t }).catch(() => {}); }
  async password(password) { await this.call('/auth/v1/user', { method: 'PUT', token: await this.token(), body: { password } }); }
  token() {
    const s = this.session; if (!s) return Promise.reject(new Error('Niet ingelogd'));
    if (Date.now() < s.until) return Promise.resolve(s.access);
    return (this.renewing ??= this.call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } }).then((r) => r.json()).then((d) => { if (!this.session) throw new Error('Niet ingelogd'); this.hold(d); return d.access_token; })
      .catch((e) => { if (e.status === 400 || e.status === 401 || e.status === 403) { delete this.state.session; this.keep(); this.say('verlopen'); } throw e; }).finally(() => (this.renewing = null)));
  }
  tick() { return (this.busy ??= this.run().finally(() => (this.busy = null))); }
  async run() {
    if (!this.session) return;
    try {
      const token = await this.token(), D = this.state.docs, mine = [...this.both, ...this.take];
      const heads = await (await this.call('/rest/v1/hub_data?select=name,rev', { token })).json();
      const news = heads.filter((r) => mine.includes(r.name) && r.rev !== D[r.name]?.rev).map((r) => r.name);
      if (news.length) {
        const rows = await (await this.call(`/rest/v1/hub_data?select=name,rev,value&name=in.(${news.join(',')})`, { token })).json();
        for (const r of rows) this.apply(r.name, r);
        this.keep();
      }
      for (const name of [...this.both, ...this.send]) {
        for (let i = 0; i < 4; i++) {
          const v = this.local.read(name), d = D[name]; if (v == null) break;
          if (d && this.vast.includes(name) && this.klaar[name]?.v === v && this.klaar[name].rev === d.rev) break; // dezelfde grote lijst als net: niet opnieuw vergelijken
          if (d && same(v, d.base)) { this.klaar[name] = { v, rev: d.rev }; break; }
          const [r] = await (await this.call('/rest/v1/rpc/hub_save', { method: 'POST', token, body: { p_name: name, p_value: v, p_rev: d?.rev || 0 } })).json();
          if (!this.session) return;
          if (r?.ok) { D[name] = { rev: r.rev, base: structuredClone(v) }; this.keep(); break; }
          if (!r) { delete D[name]; continue; }
          if (this.both.includes(name)) this.apply(name, r); else D[name] = { rev: r.rev, base: r.value };
          this.keep();
        }
      }
      this.at = Date.now(); this.say('gelijk');
    } catch (e) { this.error = e; if (this.session) this.say('offline'); }
  }
  apply(name, r) {
    const cur = this.local.read(name), next = this.both.includes(name) && cur != null ? merge(this.state.docs[name]?.base, cur, r.value) : r.value;
    this.state.docs[name] = this.take.includes(name) ? { rev: r.rev } : { rev: r.rev, base: r.value };
    if (!same(cur, next)) this.local.write(name, next);
  }
  /* bestanden: alleen op verzoek, in een afgeschermde map */
  async upload(id, bytes, type) { await this.call(`/storage/v1/object/docs/${this.session.uid}/${id}`, { method: 'POST', token: await this.token(), raw: bytes, headers: { 'Content-Type': type || 'application/octet-stream', 'x-upsert': 'true' } }); }
  async download(id) { return (await this.call(`/storage/v1/object/authenticated/docs/${this.session.uid}/${id}`, { token: await this.token(), slow: true })).blob(); }
  async discard(ids) { if (ids.length) await this.call('/storage/v1/object/docs', { method: 'DELETE', token: await this.token(), body: { prefixes: ids.map((i) => `${this.session.uid}/${i}`) } }); }
}
/** Instellingen die voor beide apparaten gelden. Thema, streammodus en snelkoppeling blijven per apparaat. */
export const SHARED = ['beeldAan', 'titels', 'name', 'twitch', 'youtube', 'youtubeName', 'checklist', 'prep', 'side'];
export const pick = (o) => Object.fromEntries(SHARED.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));

/** De pagina Server. Alleen lezen, plus een naam wijzigen, weghalen of een koppelcode maken. De database laat alleen jouw eigen servers zien. */
export async function servers(cloud, op, a = {}) {
  const token = await cloud.token(), T = '/rest/v1/', id = (v) => { if (!/^[0-9a-f-]{36}$/.test(v)) throw new Error('Onbekende server'); return v; }, get = async (u) => (await cloud.call(T + u, { token })).json();
  if (op === 'lijst') return get('hub_servers?select=id,naam,gemaakt,at,max,tps,versie,spelers,piek,piek_dag&order=gemaakt');
  if (op === 'log') {
    const s = ['join', 'cmd', 'chat'].includes(a.s) ? a.s : 'chat', q = String(a.q || '').replace(/[^\p{L}\p{N} _/.!?-]/gu, '').trim().slice(0, 60);
    return get(`hub_server_log?select=id,t,s,wie,x&server=eq.${id(a.id)}&s=${s === 'join' ? 'in.(join,weg)' : 'eq.' + s}${a.na ? '&id=gt.' + Number(a.na) : ''}${a.voor ? '&id=lt.' + Number(a.voor) : ''}${q ? `&or=${encodeURIComponent(`(wie.ilike."*${q}*",x.ilike."*${q}*")`)}` : ''}&order=id.desc&limit=200`);
  }
  if (op === 'code') {
    const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => L[b % 32]).join(''), hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await cloud.call(T + 'hub_server_codes', { method: 'POST', token, body: { hash, user_id: cloud.session.uid }, headers: { Prefer: 'return=minimal' } }); return code;
  }
  if (op === 'naam') { const naam = String(a.naam || '').trim().slice(0, 60); if (!naam) throw new Error('Geef een naam'); await cloud.call(`${T}hub_servers?id=eq.${id(a.id)}`, { method: 'PATCH', token, body: { naam }, headers: { Prefer: 'return=minimal' } }); return true; }
  if (op === 'weg') { await cloud.call(`${T}hub_servers?id=eq.${id(a.id)}`, { method: 'DELETE', token, headers: { Prefer: 'return=minimal' } }); return true; }
  throw new Error('Onbekend');
}

/** Vraagt de server om een nummer. Vraag je het nog eens voor hetzelfde document, dan komt hetzelfde nummer terug. */
export async function nummer(cloud, { reeks, doc, inhoud }) {
  if (!cloud?.session) throw new Error('Log eerst in bij iPhone in de instellingen. Nummers komen van de server, zodat ze nooit dubbel zijn.');
  try { const r = await (await cloud.call('/rest/v1/rpc/hub_nummer', { method: 'POST', token: await cloud.token(), body: { p_reeks: reeks, p_doc: doc, p_inhoud: inhoud } })).json(); if (!r?.nr || !r.inhoud) throw new Error('Een nummer krijgen lukte niet'); return r; }
  catch (e) { if (!e.status && /fetch|net::|Timeout|abort|Load failed/i.test(e.name + e.message)) throw new Error('Je hebt internet nodig om een nummer te krijgen. Er is niets veranderd.'); throw e; }
}
