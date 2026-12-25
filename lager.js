// Kryptert lagring og synk. Samme oppskrift som budsjettappen:
// passord -> PBKDF2-SHA256 (600 000 runder) -> AES-256-GCM -> data.json i repoet.
// Ingenting av loggen ligger ukryptert, verken i repoet eller i nettleseren.
export const RUNDER = 600000;
const te = new TextEncoder(), td = new TextDecoder();
export const b64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const fraB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const tilfeldig = n => crypto.getRandomValues(new Uint8Array(n));

export async function lagNokkel(passord, salt, runder = RUNDER) {
  const g = await crypto.subtle.importKey('raw', te.encode(passord.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fraB64(salt), iterations: runder, hash: 'SHA-256' }, g, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function laas(n, obj) { const iv = tilfeldig(12); return { app: 'grep', v: 1, kdf: 'PBKDF2-SHA256', iter: n.runder, salt: n.salt, iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, n.key, te.encode(JSON.stringify(obj)))) }; }
export async function aapne(n, e) { return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fraB64(e.iv) }, n.key, fraB64(e.ct)))); }
export const erHvelv = e => !!(e && e.app === 'grep' && e.v === 1 && typeof e.salt === 'string' && typeof e.iv === 'string' && typeof e.ct === 'string' && e.iter >= 100000 && e.iter <= 5000000);

export const tom = () => ({ v: 1, sett: {}, slettet: {}, valg: {} });
// Slår sammen to utgaver: nyeste versjon av hvert sett vinner, og sletting vinner over eldre versjoner
export function slaaSammen(a, b) {
  const u = { ...tom(), ...a, sett: {}, slettet: { ...b.slettet } };
  for (const [id, t] of Object.entries(a.slettet || {})) u.slettet[id] = Math.max(t, u.slettet[id] || 0);
  for (const kilde of [b.sett || {}, a.sett || {}]) for (const [id, e] of Object.entries(kilde)) if (!u.sett[id] || (e.m || 0) >= (u.sett[id].m || 0)) u.sett[id] = e;
  for (const [id, t] of Object.entries(u.slettet)) if (u.sett[id]) { if (t >= (u.sett[id].m || 0)) delete u.sett[id]; else delete u.slettet[id]; }
  u.bilder = a.bilder || b.bilder; return u;
}
const likt = (a, b) => { const f = s => JSON.stringify([s.bilder || '', ...['sett', 'slettet'].map(k => Object.entries(s[k] || {}).sort((x, y) => x[0] < y[0] ? -1 : 1))]); return f(a) === f(b); };

const LS = { les(k) { try { return JSON.parse(localStorage.getItem('grep.' + k)); } catch { return null; } }, skriv(k, v) { try { v == null ? localStorage.removeItem('grep.' + k) : localStorage.setItem('grep.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
// «Husk på denne enheten» lagrer en nøkkel som ikke kan hentes ut igjen, aldri passordet
const idb = (modus, f) => new Promise((ja, nei) => { const r = indexedDB.open('grep', 1); r.onupgradeneeded = () => r.result.createObjectStore('nokkel'); r.onerror = () => nei(r.error); r.onsuccess = () => { const t = r.result.transaction('nokkel', modus), q = f(t.objectStore('nokkel')); t.oncomplete = () => { r.result.close(); ja(q.result); }; t.onerror = () => nei(t.error); }; });

// Én om gangen på tvers av faner, der nettleseren støtter det
const medLaas = f => navigator.locks ? navigator.locks.request('grep-hvelv', f) : f();
const delOpp = o => { const { _m, ...d } = o; return [{ ...tom(), ...d }, _m || {}]; };

export class Lager {
  data = null; n = null; token = null; sha = null; sist = 0; fjernt = {}; utloper = null; iv = null; endret = false; versjon = 0; husket = false; status = '';
  constructor({ eier, repo, vedStatus, vedData }) { Object.assign(this, { eier, repo, vedStatus, vedData }); addEventListener('storage', e => { if (e.key === 'grep.hvelv' && this.n) this.lagreLokalt(); }); }
  // Sett som ikke er bekreftet lagret i repoet
  get usendt() { return this.data ? Object.values(this.data.sett).filter(e => this.fjernt[e.id] !== e.m).length : 0; }
  si(kode, tekst) { this.status = kode; this.tekst = tekst; this.vedStatus(kode, tekst); }

  // Gir 'ny', 'laast' eller 'aapen'
  async start() {
    this.lokal = LS.les('hvelv'); if (!erHvelv(this.lokal)) this.lokal = null;
    if (!this.lokal) this.fjern = await this.hentSiden(); else this.fjern = null;
    try { const h = this.lokal && await idb('readonly', s => s.get('n')); if (h?.key && h.salt === this.lokal.salt) { this.taInn(await aapne(h, this.lokal)); this.n = h; this.husket = true; await this.klar(); return 'aapen'; } } catch { /* spør om passordet */ }
    if (this.lokal || this.fjern) return 'laast';
    return this.usikker ? 'usikker' : 'ny';
  }
  taInn(o) { const [d, m] = delOpp(o); this.data = d; this.sha = null; this.sist = m.sist || 0; this.fjernt = m.fjernt || {}; this.endret = !!m.endret || !!LS.les('endret'); this.utloper = m.utloper || null; } // sha nullstilles, så oppstart alltid sammenligner med repoet
  async hentSiden() { // data.json slik den ligger på nettsiden
    this.usikker = false;
    try { const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' }); if (r.status === 404) return null; if (!r.ok) throw 0; const e = await r.json(); return erHvelv(e) ? e : null; } catch { this.usikker = true; return null; }
  }
  async lagNy(passord, husk) {
    const salt = b64(tilfeldig(16)); this.n = { key: await lagNokkel(passord, salt), salt, runder: RUNDER };
    this.data = tom(); this.endret = true; await this.lagreLokalt(true); await this.husk(husk); await this.klar();
  }
  async aapneMed(passord, husk) {
    let e = this.lokal || this.fjern;
    const prov = async h => { const n = { key: await lagNokkel(passord, h.salt, h.iter), salt: h.salt, runder: h.iter }; return [n, await aapne(n, h)]; };
    let ut, bytt = !this.lokal; try { ut = await prov(e); }
    catch (feil) { // passordet kan være byttet på en annen enhet
      const f = this.lokal && (this.fjern || await this.hentSiden()); if (!f || f.salt === e.salt) throw feil;
      ut = await prov(f); bytt = true; LS.skriv('gammelt', this.lokal); LS.skriv('token', null); LS.skriv('endret', null);
    }
    this.n = ut[0]; this.taInn(ut[1]); await this.lagreLokalt(bytt); await this.husk(husk); await this.klar();
  }
  async klar() {
    LS.skriv('sha', null); LS.skriv('endret', null); try { navigator.storage?.persist?.(); } catch {}
    const t = LS.les('token'); try { this.token = t ? (await aapne(this.n, t)).token : null; } catch { this.token = null; }
    this.si(this.token ? 'venter' : 'lokal'); this.synk();
  }
  async husk(paa) { this.husket = !!paa; try { await idb('readwrite', s => paa ? s.put(this.n, 'n') : s.delete('n')); } catch { this.husket = false; } }
  async laasIgjen() { await this.ko; clearTimeout(this.vent); await this.husk(false); this.data = this.n = this.token = this.iv = null; this.fjernt = {}; this.lokal = LS.les('hvelv'); }
  lagreLokalt(nyttHvelv = false) { return this.ko = (this.ko || Promise.resolve()).then(() => medLaas(async () => {
    if (!this.n) return; const naa = LS.les('hvelv'); let nytt = false;
    if (!nyttHvelv && erHvelv(naa) && naa.iv !== this.iv) { // en annen fane har skrevet siden sist: slå sammen, aldri skriv over
      if (naa.salt !== this.n.salt) return this.si('feil', 'Passordet er byttet i en annen fane. Lås og åpne med det nye.');
      const [d, m] = delOpp(await aapne(this.n, naa)); if (!this.n) return; const s = slaaSammen(this.data, d); nytt = !likt(s, this.data); this.data = s; this.endret ||= !!m.endret; if ((m.sist || 0) > this.sist) { this.sist = m.sist; this.fjernt = m.fjernt || {}; }
    }
    const e = await laas(this.n, { ...this.data, _m: { sist: this.sist, fjernt: this.fjernt, endret: this.endret, utloper: this.utloper } }); if (!this.n) return;
    if (!LS.skriv('hvelv', e)) return this.si('feil', 'Nettleseren blokkerer lagring. Settene blir borte når du lukker.');
    this.iv = e.iv; if (nytt) this.vedData();
  })).catch(f => console.warn('Lokal lagring feilet', f)); }

  sett(e) { this.data.sett[e.id] = { ...e, m: Math.max(Date.now(), (this.data.slettet[e.id] || 0) + 1) }; delete this.data.slettet[e.id]; this.merk(); }
  slett(id) { this.data.slettet[id] = Math.max(Date.now(), (this.data.sett[id]?.m || 0)); delete this.data.sett[id]; this.merk(); }
  valg(v) { this.data.valg = v; clearTimeout(this.vv); this.vv = setTimeout(() => this.data && this.lagreLokalt(), 400); } // bare på enheten til neste synk
  merk() { this.endret = true; this.versjon++; this.lagreLokalt(); this.si(this.token ? 'venter' : 'lokal'); clearTimeout(this.vent); this.vent = setTimeout(() => this.synk(), 3000); }
  async settToken(t) { this.token = t || null; this.sha = null; LS.skriv('token', t ? await laas(this.n, { token: t }) : null); this.si(t ? 'venter' : 'lokal'); if (t) await this.synk(); }
  async byttPassord(gammelt, nytt) {
    await aapne({ key: await lagNokkel(gammelt, this.n.salt, this.n.runder) }, await laas(this.n, 1)); // kaster hvis det gamle er feil
    if (this.token) { await this.synk(); if (this.status !== 'synket') throw new Error('synk'); }
    const salt = b64(tilfeldig(16)), h = this.husket; this.n = { key: await lagNokkel(nytt, salt), salt, runder: RUNDER };
    this.endret = true; this.versjon++; await this.lagreLokalt(true); await this.husk(h); if (this.token) { LS.skriv('token', await laas(this.n, { token: this.token })); await this.synk(); }
  }

  adresse() { return `https://api.github.com/repos/${this.eier}/${this.repo}/contents/data.json`; }
  async kall(o = {}) {
    const r = await fetch(this.adresse() + (o.method ? '' : '?t=' + Date.now()), { cache: 'no-store', ...o, headers: { Authorization: 'Bearer ' + this.token, Accept: 'application/vnd.github+json' } });
    if (r.status === 401 || r.status === 403) throw new Error('token'); const u = r.headers.get('github-authentication-token-expiration'); if (u) this.utloper = Date.parse(u.replace(' UTC', 'Z').replace(' ', 'T')) || null; return r;
  }
  synk() { if (this.gaar) { this.igjen = true; return this.gaar; } return this.gaar = this._synk().finally(() => { this.gaar = null; if (this.igjen) { this.igjen = false; if (this.endret) this.synk(); } }); }
  async _synk() {
    if (!this.data) return; clearTimeout(this.vent);
    if (!this.token) { // uten token kan vi lese, men ikke skrive
      const e = await this.hentSiden(); if (this.data && e && e.salt === this.n.salt) try { const f = await aapne(this.n, e), s = slaaSammen(this.data, f); this.fjernt = Object.fromEntries(Object.values(f.sett || {}).map(x => [x.id, x.m])); if (!likt(s, this.data)) { this.data = s; await this.lagreLokalt(); this.vedData(); } } catch {}
      return this.data && this.si('lokal');
    }
    this.si('synker');
    try {
      for (let i = 0; i < 4; i++) {
        const r = await this.kall(); if (!r.ok && r.status !== 404) throw new Error('nett'); if (!this.data) return;
        let skriv = this.endret || r.status === 404, sha = null;
        if (r.ok) {
          const j = await r.json(); sha = j.sha;
          if (sha !== this.sha) {
            const e = JSON.parse(td.decode(fraB64(j.content.replace(/\s/g, '')))); if (!erHvelv(e)) throw new Error('format');
            if (e.salt !== this.n.salt) throw new Error('passord');
            const f = await aapne(this.n, e), s = slaaSammen(this.data, f), nytt = !likt(s, this.data); this.data = s; skriv = !likt(s, f); if (nytt) { await this.lagreLokalt(); this.vedData(); }
          }
        }
        if (skriv) {
          const v = this.versjon, sendt = Object.fromEntries(Object.values(this.data.sett).map(e => [e.id, e.m])), p = await this.kall({ method: 'PUT', body: JSON.stringify({ message: 'Oppdater logg', content: b64(te.encode(JSON.stringify(await laas(this.n, this.data)))), ...(sha && { sha }) }) });
          if (p.status === 409 || p.status === 422) { this.sha = null; await new Promise(f => setTimeout(f, 400 * (i + 1))); continue; }
          if (p.status === 404) throw new Error('token'); if (!p.ok) throw new Error('nett');
          sha = (await p.json()).content.sha; this.fjernt = sendt; if (v === this.versjon) this.endret = false; else this.igjen = true;
        } else { this.endret = false; if (sha !== this.sha) this.fjernt = Object.fromEntries(Object.values(this.data.sett).map(e => [e.id, e.m])); }
        this.sha = sha; this.sist = Date.now(); await this.lagreLokalt(); return this.si('synket');
      }
      throw new Error('nett');
    } catch (f) {
      const m = f.message; if (!this.data) return;
      if (!['token', 'passord', 'format'].includes(m)) this.vent = setTimeout(() => this.synk(), 60e3);
      this.si('feil', m === 'token' ? 'GitHub avviste tokenet. Legg inn et nytt.' : m === 'passord' ? 'Passordet er byttet på en annen enhet. Lås og åpne med det nye.' : m === 'format' ? 'data.json i repoet er ikke en Grep-fil.' : 'Får ikke kontakt med GitHub. Prøver igjen senere.');
    }
  }
}

// Bildepakka: bilder.enc er kryptert med en egen nøkkel, så bildene ikke ligger åpent på nett
export async function aapneBilder(nokkel) {
  const key = await crypto.subtle.importKey('raw', fraB64(nokkel.replace(/-/g, '+').replace(/_/g, '/')), 'AES-GCM', false, ['decrypt']);
  const r = await fetch('bilder.enc'); if (!r.ok) throw new Error('mangler');
  const u = new Uint8Array(await r.arrayBuffer()), d = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)));
  const n = new DataView(d.buffer).getUint32(0), liste = JSON.parse(td.decode(d.slice(4, 4 + n))), ut = {};
  for (const [navn, fra, lengde] of liste) ut[navn] = URL.createObjectURL(new Blob([d.slice(4 + n + fra, 4 + n + fra + lengde)], { type: 'image/webp' }));
  return f => ut[f];
}
