// Fabiannn Hub: widgets voor het beginscherm en toegangsscherm van je iPhone (app: Scriptable).
// Je logt één keer in met het e-mailadres en wachtwoord van de hub. Het wachtwoord wordt niet bewaard;
// de inlogsessie staat in de sleutelhanger van Scriptable. In dit bestand staan geen gegevens van jou.
// Parameter in het widgetmenu: leeg (taken en agenda), taken, agenda, cijfers, twitch of youtube.

const URL_ = 'https://qlomohfptwxvjxyiohzj.supabase.co';
const KEY = 'sb_publishable_xrgPQ_pY_Ffok8fFsE8QNw_028mIY7g'; // openbaar, geeft zonder inloggen nergens toegang toe
const HUB = 'https://fabiannnyt.github.io/fabiannn-hub/';
const VERSIE = '1.2';
const BRON = 'https://raw.githubusercontent.com/fabiannnyt/fabiannn-hub/main/widget/Hub.js'; // alleen gebruikt als jij op Bijwerken tikt
const SLEUTEL = 'fabiannn-hub-sessie';
const KLEUR = { stream: '#8b5cf6', video: '#e42a6b', nexkern: '#e2551f', anders: '#2672ee' };
const VERS = 10 * 60e3; // zo lang blijft een net afgevinkte taak nog staan, zodat je hem terug kunt zetten

/* ---------- datum ---------- */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nu = new Date(), VANDAAG = iso(nu);
const plus = (n) => new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + n);
const DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const MAAND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const dagnaam = (i, d) => (i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : i < 7 ? DAG[d.getDay()][0].toUpperCase() + DAG[d.getDay()].slice(1) : `${d.getDate()} ${MAAND[d.getMonth()]}`);

/* ---------- opslag op de telefoon ---------- */
const fm = FileManager.local();
const bestand = fm.joinPath(fm.documentsDirectory(), 'fabiannn-hub-widget.json');
const lees = () => { try { return JSON.parse(fm.readString(bestand)); } catch { return {}; } };
const bewaar = (c) => fm.writeString(bestand, JSON.stringify(c));
const sessie = () => { try { return Keychain.contains(SLEUTEL) ? JSON.parse(Keychain.get(SLEUTEL)) : null; } catch { return null; } };
const vergeet = () => { if (Keychain.contains(SLEUTEL)) Keychain.remove(SLEUTEL); if (fm.fileExists(bestand)) fm.remove(bestand); };

/* ---------- verbinding, met dezelfde login en regels als de hub zelf ---------- */
async function vraag(pad_, { method = 'GET', body, token } = {}) {
  const r = new Request(URL_ + pad_);
  r.method = method; r.timeoutInterval = 12;
  r.headers = { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) };
  if (body !== undefined) r.body = JSON.stringify(body);
  const tekst = await r.loadString(), status = r.response.statusCode;
  if (status < 200 || status > 299) throw Object.assign(new Error('Antwoord ' + status), { status });
  return JSON.parse(tekst);
}
const onthoud = (d) => { Keychain.set(SLEUTEL, JSON.stringify({ access: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in - 90) * 1000 })); return d.access_token; };
const login = (email, password) => vraag('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim(), password } }).then(onthoud);
async function toegang() {
  const s = sessie(); if (!s) throw new Error('uit');
  if (Date.now() < s.until) return s.access;
  try { return onthoud(await vraag('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } })); }
  catch (e) {
    // Een tweede widget kan net eerder vernieuwd hebben.
    const s2 = sessie(); if (s2 && s2.refresh !== s.refresh) return s2.access;
    if ([400, 401, 403].includes(e.status)) { vergeet(); throw new Error('uit'); }
    throw e;
  }
}
async function haal() {
  const rijen = await vraag('/rest/v1/hub_data?select=name,rev,value&name=in.(tasks,events,nexkern,settings,cache)', { token: await toegang() });
  const v = Object.fromEntries(rijen.map((r) => [r.name, r.value]));
  // Alleen wat de widget toont blijft op de telefoon staan.
  const c = {
    ...lees(), at: Date.now(),
    tasks: (v.tasks || []).map(({ id, title, due, done }) => ({ id, title, due, done: !!done })),
    events: (v.events || []).map(({ note, prep, prepped, ...e }) => e),
    leads: ((v.nexkern || {}).leads || []).filter((l) => l.nextDate && !['klant', 'verloren'].includes(l.stage)).map((l) => ({ title: `${l.next || 'Opvolgen'}: ${l.name}`, date: l.nextDate })),
    kanaal: { twitch: (v.settings || {}).twitch || '', youtube: (v.settings || {}).youtube || '', naam: (v.settings || {}).youtubeName || 'YouTube' },
  };
  // De cijfers van de pc, behalve als de telefoon zelf al nieuwere heeft.
  const pc = v.cache || {}, neem = (k, n, at) => { if (n != null && (at || 0) > ((c.cijfers || {})[k] || { at: 0 }).at) c.cijfers = { ...c.cijfers, [k]: { n, at } }; };
  neem('twitch', (pc.twitch || {}).followers, (pc.twitch || {}).at); neem('youtube', (pc.youtube || {}).subs, (pc.youtube || {}).at);
  bewaar(c); return c;
}
async function pagina(url) {
  const r = new Request(url); r.timeoutInterval = 10; r.headers = { 'Accept-Language': 'en' };
  const t = await r.loadString(); if (r.response.statusCode !== 200) throw new Error('Antwoord ' + r.response.statusCode); return t;
}
/** Haalt volgers en abonnees zelf op, van dezelfde openbare plekken als de hub. Zo klopt het ook als de pc uitstaat. */
async function tel(c) {
  const k = c.kanaal || {}, oud = c.cijfers || {}, nodig = (n) => Date.now() - (oud[n] || { at: 0 }).at > 10 * 60e3;
  const [t, y] = await Promise.all([
    nodig('twitch') && /^\w{3,25}$/.test(k.twitch) ? pagina('https://decapi.me/twitch/followcount/' + k.twitch).then((x) => (/^\d+$/.test(x.trim()) ? +x.trim() : null)).catch(() => null) : null,
    nodig('youtube') && /^UC[\w-]{20,24}$/.test(k.youtube) ? pagina(`https://www.youtube.com/subscribe_embed?channelid=${k.youtube}&layout=full`).then((x) => {
      const m = x.match(/subscriber-count-branded-horizontal"[^>]*>([\d.,]+)\s*([KM]?)</i); if (!m) return null;
      return m[2] ? Math.round(parseFloat(m[1].replace(',', '.')) * (m[2].toUpperCase() === 'K' ? 1e3 : 1e6)) : +m[1].replace(/[.,]/g, '');
    }).catch(() => null) : null,
  ]);
  const nieuw = { ...oud }; if (t != null) nieuw.twitch = { n: t, at: Date.now() }; if (y != null) nieuw.youtube = { n: y, at: Date.now() };
  c.cijfers = nieuw; bewaar({ ...lees(), cijfers: nieuw }); return c;
}
/** Zet alleen het vinkje van deze ene taak om, op de nieuwste versie. Bij een botsing opnieuw proberen. */
async function vink(id, done) {
  for (let i = 0; i < 4; i++) {
    const token = await toegang();
    const [rij] = await vraag('/rest/v1/hub_data?select=rev,value&name=in.(tasks)', { token });
    if (!rij || !rij.value.some((t) => t.id === id)) return;
    const value = rij.value.map((t) => (t.id === id ? { ...t, done } : t));
    const [r] = await vraag('/rest/v1/rpc/hub_save', { method: 'POST', token, body: { p_name: 'tasks', p_value: value, p_rev: rij.rev } });
    if (r && r.ok) { const c = lees(); c.net = { ...(c.net || {}), [id]: done ? Date.now() : 0 }; bewaar(c); return; }
  }
  throw new Error('Opslaan lukte niet');
}

/* ---------- wat laten we zien ---------- */
function taken(c) {
  const net = c.net || {}, vers = (t) => t.done && Date.now() - (net[t.id] || 0) < VERS;
  // Een taak die in de agenda op een tijd is gezet, krijgt die tijd hier achter zijn naam.
  const tijden = Object.fromEntries((c.events || []).filter((e) => e.task && e.time && opDag(e, nu)).map((e) => [e.task, e.time]));
  const zicht = (c.tasks || []).filter((t) => !t.done || vers(t)).map((t) => ({ ...t, time: tijden[t.id] }));
  const dag = zicht.filter((t) => t.due && t.due <= VANDAAG).sort((a, b) => a.due.localeCompare(b.due) || (a.time || '99').localeCompare(b.time || '99'));
  const los = zicht.filter((t) => !t.due);
  return { dag, los, open: dag.filter((t) => !t.done).length };
}
const maandag = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - ((d.getDay() + 6) % 7)) / 7);
/** Zelfde regels als de hub: eenmalig, elke week of om de zoveel weken, met overgeslagen dagen. */
function opDag(e, d) {
  const dag = iso(d); if (e.date) return e.date === dag;
  if ((e.skip || []).includes(dag) || (e.from && dag < e.from) || (e.until && dag > e.until)) return false;
  if (!(e.days ? e.days.includes(d.getDay()) : e.weekday === d.getDay())) return false;
  return !(e.every > 1 && e.from) || (maandag(d) - maandag(new Date(e.from + 'T00:00'))) % e.every === 0;
}
const minuut = (t) => { const [u, m] = t.split(':').map(Number); return u * 60 + m; };
const tijd = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const duur = (e) => Number(e.mins) || 0;
function agenda(c, { dagen = 45, klanten = true, taken: metTaken = true } = {}) {
  const uit = [], hm = nu.getHours() * 60 + nu.getMinutes(), T = new Map((c.tasks || []).map((t) => [t.id, t]));
  for (let i = -1; i < dagen; i++) {
    const d = plus(i), l = (c.events || []).filter((e) => opDag(e, d) && (!e.task || (metTaken && T.has(e.task) && !T.get(e.task).done))).map((e) => (e.task ? { ...e, title: T.get(e.task).title } : e));
    if (klanten && i >= 0) l.push(...(c.leads || []).filter((x) => x.date === iso(d)).map((x) => ({ ...x, type: 'nexkern' })));
    l.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    for (const e of l) {
      const s = e.time ? minuut(e.time) : null, eind = s === null ? null : s + (duur(e) || 60);
      if (i < 0 ? s === null || eind - 1440 <= hm : i === 0 && s !== null && eind <= hm) continue; // een late stream loopt door na middernacht
      uit.push({ ...e, i: Math.max(i, 0), d, bezig: i < 0 || (i === 0 && s !== null && s <= hm), van: e.time || '', tot: s !== null && duur(e) ? tijd(s + duur(e)) : '' });
    }
  }
  return uit;
}

/* ---------- tekenen ---------- */
const wit = (a = 1) => new Color('#ffffff', a);
const verloop = (a, b) => { const g = new LinearGradient(); g.colors = [new Color(a), new Color(b)]; g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1); return g; };
function tekst(s, t, maat, { dik = 'regular', kleur = wit(), regels = 1 } = {}) {
  const x = s.addText(String(t));
  x.font = { regular: Font.regularSystemFont, medium: Font.mediumSystemFont, semi: Font.semiboldSystemFont, bold: Font.boldSystemFont }[dik](maat);
  x.textColor = kleur; x.lineLimit = regels; x.minimumScaleFactor = regels === 1 ? 0.9 : 1; return x;
}
const symbool = (s, naam, maat, kleur) => { const y = SFSymbol.named(naam); y.applyFont(Font.semiboldSystemFont(maat)); const i = s.addImage(y.image); i.imageSize = new Size(maat + 3, maat + 3); i.tintColor = kleur; return i; };
const doel = (p) => HUB + '#' + p;

function kop(s, titel, rechts, pagina) {
  const r = s.addStack(); r.centerAlignContent(); r.url = doel(pagina);
  tekst(r, titel, 15, { dik: 'semi' }); r.addSpacer();
  if (rechts) { const p = r.addStack(); p.setPadding(2, 8, 2, 8); p.cornerRadius = 10; p.backgroundColor = wit(0.14); tekst(p, rechts, 11, { dik: 'semi' }); }
}
function taakRij(s, t, { maat = 13, regels = 1 } = {}) {
  const r = s.addStack(); r.centerAlignContent(); r.spacing = 8;
  const v = r.addStack(); v.size = new Size(26, 26); v.centerAlignContent();
  symbool(v, t.done ? 'checkmark.circle.fill' : 'circle', 18, t.done ? new Color('#4fd39a') : wit(0.62));
  if (typeof v.setAction === 'function') v.setAction(t.done ? 'Terugzetten' : 'Afvinken', { id: `${t.done ? 'open' : 'klaar'}:${t.id}` });
  const laat = !t.done && t.due && t.due < VANDAAG;
  const extra = t.done ? '' : laat ? 'te laat' : t.time || '', stijl = { dik: 'semi', kleur: laat ? new Color('#ffb057') : wit(0.7) };
  const naam = { dik: 'medium', kleur: wit(t.done ? 0.45 : 1) };
  if (regels > 1 && extra) { const k = r.addStack(); k.layoutVertically(); tekst(k, t.title, maat, naam); tekst(k, extra, 11, stijl); r.addSpacer(); return; }
  tekst(r, t.title, maat, { ...naam, regels }); r.addSpacer();
  if (extra) { const k = r.addStack(); k.size = new Size(42, 0); k.addSpacer(); tekst(k, extra, 11, stijl); }
}
function afspraak(s, e, smal) {
  const r = s.addStack(); r.centerAlignContent(); r.setPadding(5, 10, 5, 10); r.cornerRadius = 11; r.backgroundColor = new Color(KLEUR[e.type] || KLEUR.anders); r.spacing = 6; r.url = doel('agenda');
  const l = r.addStack(); l.layoutVertically();
  tekst(l, e.title, 13, { dik: 'semi' });
  const wanneer = e.bezig ? 'Nu' + (e.tot ? ` tot ${e.tot}` : ' bezig') : [dagnaam(e.i, e.d), e.van + (e.tot && !smal ? ` tot ${e.tot}` : '')].filter(Boolean).join(smal ? ' ' : ', ');
  tekst(l, wanneer, 11, { dik: 'medium', kleur: wit(0.9) });
  r.addSpacer();
}
function leeg(s, naam, zin) { s.addSpacer(); const r = s.addStack(); r.centerAlignContent(); r.spacing = 7; symbool(r, naam, 15, wit(0.6)); tekst(r, zin, 13, { dik: 'medium', kleur: wit(0.75), regels: 2 }); s.addSpacer(); }
const meer = (s, n) => { if (n > 0) tekst(s, `en nog ${n}`, 11, { dik: 'medium', kleur: wit(0.6) }); };

/** Eerst de taken van vandaag. Is er ruimte over, dan taken zonder datum onder een eigen kopje. */
function takenBlok(s, c, { rijen, regels = 1, ruimte = 3 }) {
  const { dag, los, open } = taken(c);
  kop(s, 'Vandaag', dag.length ? `${open} open` : '', 'vandaag'); s.addSpacer(5);
  let over = rijen;
  if (!dag.length) { const r = s.addStack(); r.setPadding(0, 2, 0, 0); tekst(r, 'Niets voor vandaag', 12, { kleur: wit(0.75) }); s.addSpacer(ruimte); over -= 1; }
  dag.slice(0, over).forEach((t, i) => { if (i) s.addSpacer(ruimte); taakRij(s, t, { regels }); });
  const rest = dag.length - over; over -= dag.length;
  if (rest > 0) { if (regels === 1) { s.addSpacer(2); meer(s, rest); } } else if (over > 1 && los.length) {
    s.addSpacer(ruimte + 2); tekst(s, 'Zonder datum', 11, { dik: 'semi', kleur: wit(0.6) }); s.addSpacer(2);
    los.slice(0, dag.length ? over - 1 : over).forEach((t, i) => { if (i) s.addSpacer(ruimte); taakRij(s, t, { regels }); });
  }
  s.addSpacer();
}
function agendaBlok(s, c, { rijen, titel = 'Agenda', taken: metTaken = true }) {
  const l = agenda(c, { taken: metTaken }); kop(s, titel, '', 'agenda'); s.addSpacer(6);
  if (!l.length) return leeg(s, 'calendar', 'Niets gepland');
  l.slice(0, rijen).forEach((e, i) => { if (i) s.addSpacer(5); afspraak(s, e, true); });
  s.addSpacer();
}
/** Weekstrook zoals de maandkalender in de hub: vandaag wit, een streepje per soort afspraak. */
function week(s, c) {
  const l = agenda(c, { dagen: 7 }), r = s.addStack(); r.spacing = 5;
  for (let i = 0; i < 7; i++) {
    const d = plus(i), k = r.addStack(); k.layoutVertically(); k.size = new Size(0, 50); k.setPadding(5, 0, 5, 0); k.cornerRadius = 10; k.backgroundColor = i ? wit(0.07) : wit(1);
    const regel = (f) => { const x = k.addStack(); x.addSpacer(); f(x); x.addSpacer(); };
    regel((x) => tekst(x, DAG[d.getDay()].slice(0, 2), 10, { dik: 'medium', kleur: i ? wit(0.6) : new Color('#1c1a20', 0.7) }));
    regel((x) => tekst(x, d.getDate(), 14, { dik: 'semi', kleur: i ? wit() : new Color('#1c1a20') }));
    k.addSpacer();
    const soorten = [...new Set(l.filter((e) => e.i === i).map((e) => e.type))].slice(0, 3);
    regel((x) => { x.spacing = 2; for (const t of soorten.length ? soorten : [null]) { const b = x.addStack(); b.size = new Size(9, 4); b.cornerRadius = 2; b.backgroundColor = t ? new Color(KLEUR[t] || KLEUR.anders) : wit(0); } });
  }
}

/* cijfers: kaarten zoals op het overzicht van de hub, in de kleuren van Twitch en YouTube */
const LOGO = {
  twitch: 'iVBORw0KGgoAAAANSUhEUgAAAEgAAABICAYAAABV7bNHAAAD90lEQVR4AeybO2gVQRSGc310gthpJ0rEF5IYjYWixkdEsBNBQRC0UCEWPsA2aSyUpFILQbQRFAQhhRJBiVEERWzEgKCg+CgURI1BEPX6Hdckm3vP3Lmb2c1udiec/87szJyZOd+dnWx2N9Ma/E9NAh5QTTwNDR6QB2QhYKn2K8gVULlc3o560F3UnxNJLN3E0m7hY96DcF6IHtDBTXQUtaENOZHEcoxY+ojxPlpAXjX1FMNhOq170VqUd1tHgL3ErLJQC3HoQEtRUWwZgR5CVWYCtLWqZf4L1JhNgBbln0dVhIurSigwATKV45Jbm6FFVkQQGgdjmQdkRBNURAcU+BXm0wOyfNUekAdkIWCp9ivIA7IQsFRnYQXdZo7d6DGKam9wOIuuIVf7o3WQNqC9pVJpGzqB1jDBU6heG8BnPjqCduPUiIZRrJYmoB8EdqUimvMVx7UOL4Yr6eslx31ooqayUAsnOkJEv3eV7QnyfWVZjeOPSt0HpazeosydYqV6Z25o5+pf2a26WNTCSs8iH3tAlm/fA8oAIMsUsl3tV5Dl+/GAPCALAUu1X0EekIWApdqvIA/IQsBS7VeQB2QhYKlOcwWpj3ot8w1Xa/4zww0i5sta+zQBzS+Xy3PCk+J4dfjYkl+h1DcrZU5FaQKSiZ+RDxFwZpNGueXagc8SfP4Z+X1kWlGsljagAwQ2hJ4Q1Re0BdVrc2k4iO8zJHcSL3PsYpk7xUaCmUWmBY1ZtNxyms9DrqYuFrXQdaQ8+XtAlm/TAxoDVPWURao8IKEQ6FGQjP/0gAIeQyTyCJtkvHlAAY/DPLT0p1jAYtznL446gFP5CJziwIq8gr6BYDNwzpEaraiA5EWHlcAZMJL5X1FEQPeIXeC8IrVa0QBdgsgmVo781iJrt6IA+g0KedFqP3DU11yoV60IgGQzllWjXueoVEKFJkA/Q22mQtY0R3mHsZVVY92MTR2YAA2aHKZQuWzGTcB54TJnEyDp3KXftH0vAGYjkptwTnMxAZKXKZ879ZyO88hmfDCu4VVAkJeBdjKIXFCRTAn7xCzlleIJbcb4qqYCkpZAknO3iXwXuor6kZx6YUV5KxX3mvaU2nDf9eav49eJGpnzHdJYzQhIRmHAYdSJ9qA2JOf1qGhzA7maXJecpO8WNNp3hPwu2nahr64T0fxrAtIcYi77Tn87CO40aSYtTUBvIbIKOLdIM2tpAXoIEedrFPpI3NIAJDen1rNyPiceXQwDTCYg2YyPA0b+w0cuI2KYfvJdTBYg2YzbgdOTfEjxjjAZgF4zZdmMY79God/ELWlAshk3s3LkojPxYCINUGfjJAHJ3TvZjJ3/YKwzlkSa/QUAAP//Sn6hBQAAAAZJREFUAwAkLoKz8DwgEgAAAABJRU5ErkJggg==',
  youtube: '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',
};
const logo = (s, soort, maat) => { const i = s.addImage(Image.fromData(Data.fromBase64String(LOGO[soort]))); i.imageSize = new Size(maat, maat); i.tintColor = wit(); return i; };
const KANAAL = {
  twitch: { kop: 'Volgers', naam: () => 'Twitch', wat: 'volgers', kleuren: ['#9146ff', '#5a1fc4'], url: (k) => 'https://www.twitch.tv/' + k.twitch },
  youtube: { kop: 'Abonnees', naam: (k) => k.naam, wat: 'abonnees', kleuren: ['#e8000f', '#96000a'], url: (k) => 'https://www.youtube.com/channel/' + k.youtube },
};
const punt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const stap = (n) => (n < 1000 ? 100 : n < 10000 ? 500 : 5000);
const sinds = (at) => { const u = Math.round((Date.now() - at) / 36e5); return u < 48 ? `${u} uur geleden` : `${Math.round(u / 24)} dagen geleden`; };
function cijferKaart(s, c, soort, { hoog = 0, breed = 0, groot = 30, balk = 0 } = {}) {
  const K = KANAAL[soort], k = c.kanaal || {}, d = (c.cijfers || {})[soort], r = s.addStack();
  r.layoutVertically(); r.size = new Size(breed, hoog); r.setPadding(9, 12, 9, 12); r.cornerRadius = 15; r.backgroundGradient = verloop(...K.kleuren); if (k[soort]) r.url = K.url(k);
  const op = r.addStack(); op.centerAlignContent(); op.spacing = 6; logo(op, soort, 17); tekst(op, K.kop, 13, { dik: 'semi' }); op.addSpacer();
  r.addSpacer();
  const rij = r.addStack(); rij.centerAlignContent(); rij.spacing = 5; const oud = d && Date.now() - d.at > 2 * 36e5;
  tekst(rij, d ? punt(d.n) : '?', groot, { dik: 'bold' }).minimumScaleFactor = 0.6; rij.addSpacer();
  if (balk && d) {
    const doelN = (Math.floor(d.n / stap(d.n)) + 1) * stap(d.n), deel = Math.max(0.03, 1 - (doelN - d.n) / stap(d.n));
    r.addSpacer(6); const b = r.addStack(); b.size = new Size(balk, 7); b.cornerRadius = 3.5; b.backgroundColor = wit(0.28);
    const v = b.addStack(); v.size = new Size(Math.max(7, balk * deel), 7); v.cornerRadius = 3.5; v.backgroundColor = wit(); b.addSpacer();
    r.addSpacer(5); tekst(r, oud ? sinds(d.at) : `Nog ${punt(doelN - d.n)} tot ${punt(doelN)}`, 11, { dik: 'medium', kleur: wit(0.92) });
  } else if (oud) tekst(rij, sinds(d.at).replace(/ uur geleden/, ' u oud').replace(/ dagen geleden/, ' d oud'), 11, { dik: 'medium', kleur: wit(0.92) });
}
function cijferBlok(w, c, maat, keuze) {
  const br = Math.min(Device.screenSize().width - 83, 336), kl = Device.screenSize().height < 700;
  if (keuze !== 'cijfers') {
    w.setPadding(8, 8, 8, 8); w.url = (c.kanaal || {})[keuze] ? KANAAL[keuze].url(c.kanaal) : HUB;
    return cijferKaart(w, c, keuze, { groot: maat === 'small' ? 34 : 44, balk: maat === 'small' ? (kl ? 104 : 112) : br - 14 });
  }
  if (maat === 'small') { w.setPadding(8, 8, 8, 8); cijferKaart(w, c, 'twitch', { groot: 25 }); w.addSpacer(6); return cijferKaart(w, c, 'youtube', { groot: 25 }); }
  const r = w.addStack(); r.spacing = 10; const b = (br - 10) / 2;
  for (const x of ['twitch', 'youtube']) cijferKaart(r, c, x, { breed: b, hoog: maat === 'medium' ? 0 : 124, groot: 32, balk: b - 24 });
  if (maat !== 'medium') { w.addSpacer(12); kop(w, 'Agenda', '', 'agenda'); w.addSpacer(6); week(w, c); w.addSpacer(8); agenda(c).slice(0, kl ? 1 : 2).forEach((e, i) => { if (i) w.addSpacer(5); afspraak(w, e); }); w.addSpacer(); }
}

function widget(c, maat, keuze) {
  const w = new ListWidget(); w.backgroundGradient = verloop('#2a2530', '#17151a'); w.setPadding(14, 14, 12, 14);
  const klein = Device.screenSize().height < 700 ? 1 : 0; // iPhone SE en mini-formaat
  if (!c) {
    w.url = 'scriptable:///run/' + encodeURIComponent(Script.name());
    symbool(w, 'person.crop.circle', 24, wit()); w.addSpacer(8); tekst(w, 'Fabiannn Hub', 15, { dik: 'semi' }); w.addSpacer(2); tekst(w, 'Tik hier om in te loggen', 12, { kleur: wit(0.75), regels: 2 }); return w;
  }
  if (KANAAL[keuze] || keuze === 'cijfers') { cijferBlok(w, c, maat, keuze); return w; }
  const alleen = keuze || (maat === 'small' ? 'taken' : '');
  w.url = doel(alleen === 'agenda' ? 'agenda' : 'vandaag');
  if (maat === 'small') alleen === 'agenda' ? agendaBlok(w, c, { rijen: 2 }) : takenBlok(w, c, { rijen: 3 - klein, regels: 2 });
  else if (maat === 'medium') {
    if (alleen === 'taken') takenBlok(w, c, { rijen: 4 - klein, ruimte: 1 });
    else if (alleen === 'agenda') { kop(w, 'Agenda', '', 'agenda'); w.addSpacer(6); week(w, c); w.addSpacer(6); const l = agenda(c); if (l[0]) afspraak(w, l[0]); else leeg(w, 'calendar', 'Niets gepland'); }
    else {
      const r = w.addStack(); r.spacing = 14; const br = Math.min(Device.screenSize().width - 83, 336);
      for (const f of [(k) => takenBlok(k, c, { rijen: 3 - klein, regels: 2 }), (k) => agendaBlok(k, c, { rijen: 2, taken: false })]) { const k = r.addStack(); k.layoutVertically(); k.size = new Size((br - 14) / 2, 0); f(k); }
    }
  } else if (alleen === 'taken') takenBlok(w, c, { rijen: 10 - klein });
  else if (alleen === 'agenda') { kop(w, `${DAG[nu.getDay()][0].toUpperCase()}${DAG[nu.getDay()].slice(1)} ${nu.getDate()} ${MAAND[nu.getMonth()]}`, '', 'agenda'); w.addSpacer(8); week(w, c); w.addSpacer(10); const l = agenda(c); if (!l.length) leeg(w, 'calendar', 'Niets gepland'); else { l.slice(0, 5 - klein).forEach((e, i) => { if (i) w.addSpacer(5); afspraak(w, e); }); w.addSpacer(); } }
  else { takenBlok(w, c, { rijen: 5 - klein }); kop(w, 'Agenda', '', 'agenda'); w.addSpacer(6); week(w, c); w.addSpacer(6); const l = agenda(c, { taken: false }); l.slice(0, 1).forEach((e) => afspraak(w, e)); }
  if (Date.now() - c.at > 2 * 36e5) { const u = Math.round((Date.now() - c.at) / 36e5); tekst(w, `Stand van ${u} uur geleden`, 10, { kleur: wit(0.6) }); }
  return w;
}
/** Toegangsscherm: geen namen van klanten, want dat kan iedereen zien. */
function slot(c, maat, keuze) {
  const w = new ListWidget(); if (!c) { w.addText('Hub: log in'); return w; }
  if (KANAAL[keuze] || keuze === 'cijfers') {
    const n = (k) => { const d = (c.cijfers || {})[k]; return d ? punt(d.n) : '?'; }, l = keuze === 'cijfers' ? ['twitch', 'youtube'] : [keuze];
    if (maat === 'accessoryInline') w.addText(l.length > 1 ? `Twitch ${n('twitch')}, YouTube ${n('youtube')}` : `${n(keuze)} ${KANAAL[keuze].wat}`);
    else if (maat === 'accessoryCircular') { w.addAccessoryWidgetBackground = true; const f = (t, m, d) => { const r = w.addStack(); r.addSpacer(); tekst(r, t, m, { dik: d }); r.addSpacer(); }; if (l.length > 1) { f(n('twitch'), 16, 'bold'); f(n('youtube'), 16, 'bold'); } else { const r = w.addStack(); r.addSpacer(); logo(r, keuze, 18); r.addSpacer(); f(n(keuze), 17, 'bold'); } }
    else for (const k of l) { const r = w.addStack(); r.centerAlignContent(); r.spacing = 6; logo(r, k, 17); tekst(r, `${n(k)} ${KANAAL[k].wat}`, 16, { dik: 'semi' }); if (l.length === 1) tekst(w, 'op ' + KANAAL[k].naam(c.kanaal || {}), 13, { kleur: wit(0.75) }); }
    return w;
  }
  const { open } = taken(c), e = agenda(c, { klanten: false, taken: false })[0], wat = e ? `${e.type === 'nexkern' ? 'Afspraak' : e.title}` : '';
  const n = open === 1 ? '1 to-do' : `${open} to-do's`, wanneer = e ? [e.i ? dagnaam(e.i, e.d) : '', e.bezig ? 'nu' : e.van || (e.i ? '' : 'vandaag')].filter(Boolean).join(' ') : '';
  w.url = doel('vandaag');
  if (maat === 'accessoryInline') w.addText(e && e.i === 0 ? `${n}, ${wat} ${wanneer}` : `${n} vandaag`);
  else if (maat === 'accessoryCircular') { w.addAccessoryWidgetBackground = true; const f = (t, m, d) => { const r = w.addStack(); r.addSpacer(); tekst(r, t, m, { dik: d }); r.addSpacer(); }; f(open, 22, 'bold'); f(open === 1 ? 'to-do' : "to-do's", 10, 'medium'); }
  else { tekst(w, `${n} vandaag`, 15, { dik: 'semi' }); if (e) { tekst(w, wat, 14); tekst(w, wanneer, 13, { kleur: wit(0.75) }); } else tekst(w, 'Niets gepland', 14); }
  return w;
}

/* ---------- starten ---------- */
async function stand() {
  if (!sessie()) return null;
  try { return await haal(); } catch (e) { if (e.message === 'uit') return null; const c = lees(); return c.at ? c : { at: Date.now(), tasks: [], events: [], leads: [], fout: true }; }
}
async function melding(titel, zin) { const a = new Alert(); a.title = titel; a.message = zin; a.addAction('Oké'); await a.present(); }
/** Haalt de nieuwste versie van dit script op. Je login en geplaatste widgets blijven zoals ze zijn. */
async function bijwerken() {
  let nieuw; try { nieuw = await pagina(BRON + '?t=' + Date.now()); } catch { return melding('Bijwerken lukte niet', 'Heb je internet?'); }
  const v = (nieuw.match(/^const VERSIE = '([\d.]+)';$/m) || [])[1];
  if (!v || !nieuw.startsWith('// Fabiannn Hub') || !nieuw.trimEnd().endsWith('Script.complete();')) return melding('Bijwerken lukte niet', 'Het bestand is niet compleet. Er is niets veranderd.');
  if (v === VERSIE) return melding('Alles is bij', `Je hebt al versie ${VERSIE}.`);
  const f = /Mobile Documents/.test(module.filename) ? FileManager.iCloud() : fm; f.writeString(module.filename, nieuw);
  await melding('Bijgewerkt naar versie ' + v, 'Sluit het script en open het opnieuw als je het nu ziet staan. Je widgets volgen vanzelf.');
}
async function inApp() {
  while (!sessie()) {
    const a = new Alert(); a.title = 'Fabiannn Hub'; a.message = 'Log in met het e-mailadres en wachtwoord van je hub. Je wachtwoord wordt niet bewaard.';
    a.addTextField('E-mailadres'); a.addSecureTextField('Wachtwoord'); a.addAction('Inloggen'); a.addCancelAction('Annuleren');
    if ((await a.present()) === -1) return;
    try { await login(a.textFieldValue(0), a.textFieldValue(1)); await melding('Ingelogd', 'Zet nu een widget van Scriptable op je beginscherm en kies daar dit script.'); }
    catch (e) { await melding('Inloggen lukte niet', e.status === 400 ? 'E-mailadres of wachtwoord klopt niet.' : e.status === 429 ? 'Te vaak geprobeerd. Wacht even.' : 'Heb je internet?'); }
  }
  const a = new Alert(); a.title = 'Fabiannn Hub'; a.message = 'Versie ' + VERSIE; ['Klein bekijken', 'Middel bekijken', 'Groot bekijken', 'Cijfers bekijken', 'Script bijwerken'].forEach((t) => a.addAction(t)); a.addDestructiveAction('Uitloggen'); a.addCancelAction('Sluiten');
  const k = await a.presentSheet(); if (k === 4) return bijwerken();
  if (k === 5) { const s = sessie(); vergeet(); await vraag('/auth/v1/logout?scope=local', { method: 'POST', token: s.access }).catch(() => {}); return; }
  if (k < 0) return;
  let c = await stand(); if (k === 3 && c) c = await tel(c);
  const m = ['small', 'medium', 'large', 'medium'][k], w = widget(c, m, k === 3 ? 'cijfers' : ''); await [() => w.presentSmall(), () => w.presentMedium(), () => w.presentLarge(), () => w.presentMedium()][k]();
}

if (config.runsInWidget) {
  const actie = args.widgetAction;
  if (actie && actie.id) { const [wat, ...id] = actie.id.split(':'); try { await vink(id.join(':'), wat === 'klaar'); } catch (e) { console.warn(e.message); } }
  let c = await stand(); const maat = config.widgetFamily || 'medium', keuze = String(args.widgetParameter || '').trim().toLowerCase();
  const wat = ['taken', 'agenda', 'cijfers', 'twitch', 'youtube'].includes(keuze) ? keuze : '';
  if (c && (KANAAL[wat] || wat === 'cijfers')) c = await tel(c);
  const w = maat.startsWith('accessory') ? slot(c, maat, wat) : widget(c, maat, wat);
  // Verzoek aan iOS: over een kwartier opnieuw, en in elk geval bij middernacht. iOS beslist zelf wanneer precies.
  w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 60e3, plus(1).getTime() + 5000));
  Script.setWidget(w);
} else await inApp();
Script.complete();
