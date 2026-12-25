// Grep: skjermbilder, logging, tidtaker og grafer. Lagring og kryptering ligger i lager.js.
import { Lager, aapneBilder } from './lager.js';
const $ = id => document.getElementById(id), alleI = (q, r = document) => [...r.querySelectorAll(q)];
const KANTER = [['20s', 20, 'stein'], ['20t', 20, 'tre'], ['15f', 15, 'flat'], ['15i', 15, 'incut'], ['10f', 10, 'flat'], ['10i', 10, 'incut'], ['6f', 6, 'flat'], ['6i', 6, 'incut']];
const kant = k => KANTER.find(e => e[0] === k), navn = k => `${kant(k)[1]} mm ${kant(k)[2]}`;
const HAND = { V: 'Venstre', H: 'Høyre' }, FARGE = { V: '#1257e6', H: '#d6213f' };
const MAKS = 200, PX = 16, MIN_SEK = 5, LAAS_ETTER = 15 * 60e3; // linjal: 16 px per kilo
const tall = n => String(Math.round(n * 10) / 10).replace('.', ','), les = s => parseFloat(String(s).replace(',', '.')), klem = (n, a, b) => Math.min(b, Math.max(a, n));
const meta = n => document.querySelector(`meta[name="${n}"]`)?.content, DEMO = meta('grep-demo') != null;
const paa = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset, b); });
const nyId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Data ---------- */
// Et sett: k kant, h hånd, kg i fingrene, r utveksling, s sekunder, t tidspunkt (ms)
function rens(e) {
  const kg = +e?.kg, s = +e?.s, t = +e?.t;
  if (!e || !kant(e.k) || !Object.hasOwn(HAND, e.h) || !(kg > 0 && kg <= 500) || !(s > 0 && s <= 3600) || !(t > 0 && t < 8e15)) return null;
  return { id: /^[a-z0-9]{4,24}$/i.test(e.id) ? e.id : nyId(), k: e.k, h: e.h, kg: Math.round(kg * 100) / 100, r: +e.r || 1, s: Math.round(s * 10) / 10, t };
}
const del = location.pathname.split('/').filter(Boolean), paaGithub = location.hostname.endsWith('.github.io');
const lager = new Lager({
  eier: paaGithub ? location.hostname.split('.')[0] : 'PederMyhrer', repo: paaGithub && del[0] ? del[0] : 'grep',
  vedStatus(kode, tekst) {
    const n = Object.keys(lager.data?.sett || {}).length;
    $('synkstatus').textContent = tekst || { synket: `Alt er lagret, kryptert, i ${lager.eier}/${lager.repo}.`, venter: 'Endringer sendes om et øyeblikk.', synker: 'Synker nå.', lokal: `${n} sett ligger bare på denne enheten. Legg inn et token for å lagre dem i repoet.` }[kode] || '';
    $('varsel').hidden = DEMO || !(kode === 'feil' || kode === 'lokal');
  },
  vedData() { hentSett(); oppdater(); },
});
let logg = [];
function hentSett() { logg = Object.values(lager.data.sett).map(rens).filter(Boolean).sort((a, b) => a.t - b.t); }
function lagre(e) { lager.sett(e); hentSett(); oppdater(); }
function fjern(e) { lager.slett(e.id); hentSett(); oppdater(); }
const teller = e => e.s >= MIN_SEK, sett = (k, h) => logg.filter(e => e.k === k && e.h === h), best = l => l.filter(teller).reduce((m, e) => !m || e.kg > m.kg ? e : m, null);

/* ---------- Valg ---------- */
const v = { k: '20s', h: 'V', vis: 20, r: 1, s: 10, p: 120 };
let blokk = null;
const iFingre = () => Math.round(v.vis / v.r * 100) / 100;
for (const id of ['kanter', 'kanter2']) $(id).innerHTML = KANTER.map(([k, mm, t]) => `<button data-k="${k}">${mm} ${t}</button>`).join('');
for (const id of ['rk', 'lK']) $(id).innerHTML = KANTER.map(([k]) => `<option value="${k}">${navn(k)}</option>`).join('');
$('skala').style.width = MAKS * PX + 'px'; $('skala').innerHTML = Array.from({ length: MAKS / 5 + 1 }, (_, i) => `<span style="left:${i * 5 * PX}px">${i * 5}</span>`).join('');
function trykk(id, attr, verdi) { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[attr] === String(verdi)); }
function midtstill(id) { const r = $(id), b = r.querySelector('[aria-pressed="true"]'); if (b && r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }
function valg() {
  if (lager.data) lager.valg({ ...v });
  document.body.dataset.h = v.h;
  for (const id of ['kanter', 'kanter2']) trykk(id, 'k', v.k);
  trykk('hender', 'h', v.h); trykk('utstyr', 'r', v.r); trykk('sek', 's', v.s); trykk('pau', 'p', v.p);
  $('merke').firstElementChild.textContent = kant(v.k)[1] + ' mm'; $('kanttype').textContent = kant(v.k)[2][0].toUpperCase() + kant(v.k)[2].slice(1);
  for (const b of $('hender').children) { const l = sett(v.k, b.dataset.h), r = best(l); b.lastElementChild.textContent = l.length ? `Sist ${tall(l.at(-1).kg)}${r ? `, rekord ${tall(r.kg)}` : ''}` : 'Ikke prøvd'; }
  $('start').textContent = `Start ${v.s} sekunder`;
  $('ekte').hidden = DEMO || !lager.data || !!lager.data.bilder;
  blokk?.vis(v.k, FARGE[v.h]); regn();
}
function regn() {
  $('oppsett').firstElementChild.innerHTML = `${v.r === 1 ? '<b>Skiver</b>' : `<b>Trinse ${v.r}:1</b>, ${tall(iFingre())} kg i fingrene`}, <b>${v.p ? `${v.p / 60} min` : 'ingen'}</b> pause`;
  $('regnestykke').textContent = v.r === 1 ? 'Vekta du løfter er vekta fingrene holder.' : `${tall(v.vis)} kg på apparatet gir omtrent ${tall(iFingre())} kg i fingrene. Det er det som logges.`;
}
let styrer = 0;
function settVekt(kg, fra) {
  v.vis = klem(Math.round(kg * 2) / 2 || 0, .5, MAKS);
  if (fra !== 'felt') $('kg').value = tall(v.vis);
  if (fra !== 'linjal') { styrer = performance.now() + 200; $('linjal').scrollLeft = v.vis * PX; }
  bredKg(); regn(); if (lager.data) lager.valg({ ...v });
}
function bredKg() { $('kg').style.width = Math.max(1.1, [...$('kg').value].reduce((n, c) => n + (c === ',' || c === '.' ? .25 : c === '1' ? .5 : .64), .14)) + 'em'; }
function husk() { const s = sett(v.k, v.h).at(-1); if (s) settVekt(s.kg * v.r); }
function velgKant(k) { if (k === v.k) return; v.k = k; husk(); oppdater(); midtstill('kanter'); midtstill('kanter2'); }
paa('kanter', d => velgKant(d.k)); paa('kanter2', d => velgKant(d.k));
paa('hender', d => { v.h = d.h; husk(); valg(); });
paa('utstyr', d => { const f = iFingre(); v.r = +d.r; settVekt(f * v.r); valg(); });
paa('sek', d => { v.s = +d.s; valg(); }); paa('pau', d => { v.p = +d.p; valg(); });
$('oppsett').onclick = () => $('oppsettD').showModal(); $('snu').onclick = () => blokk?.snu();
$('minus').onclick = () => settVekt(v.vis - .5); $('pluss').onclick = () => settVekt(v.vis + .5);
$('kg').onfocus = e => e.target.select(); $('kg').onblur = () => settVekt(v.vis); $('kg').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('kg').oninput = e => { bredKg(); const n = les(e.target.value); if (n > 0) settVekt(n, 'felt'); };
{ let ro, m = null; const L = $('linjal');
  L.addEventListener('scroll', () => { if (performance.now() < styrer || !L.clientWidth) return; settVekt(L.scrollLeft / PX, 'linjal'); clearTimeout(ro); ro = setTimeout(() => { if (Math.abs(L.scrollLeft - v.vis * PX) > 1) settVekt(v.vis); }, 160); }, { passive: true });
  L.onpointerdown = e => { if (e.pointerType === 'mouse') { m = { x: e.clientX, s: L.scrollLeft }; L.setPointerCapture(e.pointerId); } };
  L.onpointermove = e => { if (m) L.scrollLeft = m.s - (e.clientX - m.x); }; L.onpointerup = L.onpointercancel = () => m = null; }
for (const d of alleI('dialog')) d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close(); } });

/* ---------- Logging ---------- */
let toastT;
function toast(tekst, angre) {
  const t = $('toast'); t.hidden = true; void t.offsetWidth; t.hidden = false; t.firstElementChild.textContent = tekst;
  const b = t.lastElementChild; b.hidden = !angre; b.onclick = () => { t.hidden = true; angre(); }; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 5000);
}
function loggSett(sek) {
  const e = { id: nyId(), k: v.k, h: v.h, kg: iFingre(), r: v.r, s: sek, t: Date.now() }, f = best(sett(e.k, e.h)), rek = teller(e) && f && e.kg > f.kg;
  lager.sett(e); hentSett(); v.h = e.h === 'V' ? 'H' : 'V'; husk(); oppdater(); startPause();
  toast(rek ? `Ny rekord, ${tall(e.kg)} kg. Opp ${tall(e.kg - f.kg)}.` : `${HAND[e.h]}: ${tall(e.kg)} kg i ${tall(e.s)} s`, () => { v.h = e.h; stoppPause(); fjern(e); settVekt(e.kg * v.r); });
}
$('idag').addEventListener('click', e => { if (e.target.closest('#seOkt')) location.hash = 'okt-' + iso(Date.now()); });
$('hak').onclick = () => loggSett(v.s);

/* ---------- Tidtaker ---------- */
let lyd, vakt, heng = null;
function pip(hz, ms = 120) { try { const o = lyd.createOscillator(), g = lyd.createGain(), t = lyd.currentTime; o.frequency.value = hz; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000); o.connect(g).connect(lyd.destination); o.start(); o.stop(t + ms / 1000); } catch {} }
const rist = m => { try { navigator.vibrate?.(m); } catch {} };
// Teksten ligger i to lag, mørk og hvit, så den er lesbar mens fargen stiger
const skriv = (el, t) => alleI('#heng .lag ' + el).forEach(x => x.textContent = t);
$('start').onclick = async () => {
  try { lyd ??= new (window.AudioContext || window.webkitAudioContext)(); lyd.resume(); } catch {}
  $('toast').hidden = true; heng = { t0: performance.now() + 5000, sek: v.s };
  $('heng').hidden = false; $('farget').style.clipPath = 'inset(100% 0 0 0)'; $('slapp').disabled = true; $('avbryt').focus();
  skriv('p', `Gjør klar ${HAND[v.h].toLowerCase()} hånd\n${navn(v.k)}, ${tall(v.vis)} kg`); requestAnimationFrame(tikk);
  try { vakt = await navigator.wakeLock?.request('screen'); if (!heng) slippVakt(); } catch {}
};
function tikk() {
  if (!heng) return; const g = (performance.now() - heng.t0) / 1000;
  if (g < 0) { const n = Math.ceil(-g); if (n !== heng.n) { heng.n = n; skriv('div', n); if (n <= 3) pip(520); } }
  else {
    if (!heng.holder) { heng.holder = true; heng.n = null; skriv('p', `Hold ${HAND[v.h].toLowerCase()} hånd\n${navn(v.k)}, ${tall(v.vis)} kg`); $('slapp').disabled = false; pip(880, 350); rist(80); }
    const n = Math.max(0, Math.ceil(heng.sek - g)); $('farget').style.clipPath = `inset(${Math.max(0, 100 - g / heng.sek * 100)}% 0 0 0)`;
    if (n !== heng.n) { heng.n = n; skriv('div', n); if (n && n <= 3) pip(660, 80); }
    if (g >= heng.sek) { const s = heng.sek; pip(1175, 600); rist([90, 60, 90]); lukkHeng(); return loggSett(s); }
  }
  requestAnimationFrame(tikk);
}
const slippVakt = () => { vakt?.release?.().catch(() => {}); vakt = null; };
function lukkHeng() { heng = null; $('heng').hidden = true; slippVakt(); $('start').focus({ preventScroll: true }); aktiv(); }
$('avbryt').onclick = lukkHeng;
$('slapp').onclick = () => { if (!heng?.holder) return; const s = Math.round((performance.now() - heng.t0) / 100) / 10; lukkHeng(); if (s >= .5) loggSett(s); };
addEventListener('keydown', e => { if (e.key === 'Escape' && heng) lukkHeng(); });
let pause = null, pInt;
function startPause() { stoppPause(); if (!v.p) return; pause = { slutt: Date.now() + v.p * 1000, tot: v.p }; $('pause').hidden = false; visPause(); pInt = setInterval(visPause, 250); }
function stoppPause() { clearInterval(pInt); pause = null; $('pause').hidden = true; }
function visPause() {
  const s = Math.ceil((pause.slutt - Date.now()) / 1000);
  if (s <= 0) { stoppPause(); aktiv(); pip(880, 250); setTimeout(() => pip(1175, 400), 220); rist([80, 80, 80]); if (!heng) toast(`Pausen er over. ${HAND[v.h]} hånd neste.`); return; }
  $('pause').querySelector('b').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('pause').querySelector('span').textContent = ''; $('pause').firstElementChild.style.transform = `scaleX(${s / pause.tot})`;
}
paa('pause', d => { if (d.s === '0') return stoppPause(); pause.slutt += d.s * 1000; pause.tot = Math.max(pause.tot, (pause.slutt - Date.now()) / 1000); visPause(); });

/* ---------- Visning ---------- */
const dagnr = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const dato = (t, aar) => new Date(t).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', ...(aar && { year: 'numeric' }) });
let visDager = 30, punkter = [];
function serie(k, h) { const m = new Map(); for (const e of sett(k, h).filter(teller)) { const d = dagnr(e.t); if (!m.has(d) || m.get(d).kg < e.kg) m.set(d, { ...e, d }); } return [...m.values()]; }
function rekorder() { const r = new Set(), m = {}; for (const e of logg) if (teller(e)) { const n = e.k + e.h; if (m[n] && e.kg > m[n]) r.add(e.id); m[n] = Math.max(m[n] || 0, e.kg); } return r; }
const rad = (e, r) => `<button class="sett ${e.h}" data-id="${e.id}" aria-label="Endre ${HAND[e.h]} ${navn(e.k)} ${tall(e.kg)} kg"><span class="prikk">${navn(e.k)}${r.has(e.id) ? '<em>Rekord</em>' : ''}</span><span class="stille">${tall(e.s)} s</span><b>${tall(e.kg)} kg</b></button>`;
let side = 'tren';
function oppdater() { valg(); if (side === 'tren') visIdag(); else if (side === 'fremgang') visFremgang(); else if (side === 'logg') visLogg(); else if (side === 'okt') visOkt(); }
function visIdag() { const r = rekorder(), l = logg.filter(e => dagnr(e.t) === dagnr(Date.now())).reverse(); $('idag').innerHTML = l.length ? `<button id="seOkt">I dag, ${l.length} sett<span>Se økta</span></button>` + l.map(e => rad(e, r)).join('') : ''; }
// En økt er alle settene med samme dato
const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const okter = () => { const m = new Map(); for (const e of logg) { const d = iso(e.t); m.has(d) ? m.get(d).push(e) : m.set(d, [e]); } return m; };
const fraIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }, stor = s => s[0].toUpperCase() + s.slice(1);
const fler = (n, en, fl) => `${n} ${n === 1 ? en : fl}`, brukte = l => KANTER.filter(([k]) => l.some(e => e.k === k));
function visLogg() {
  const r = rekorder(), alle = [...okter()].reverse(); let mnd = '';
  $('liste').innerHTML = alle.slice(0, visDager).map(([d, l]) => {
    const D = fraIso(d), m = stor(D.toLocaleDateString('nb-NO', { month: 'long', year: 'numeric' })), n = l.filter(e => r.has(e.id)).length, ny = m !== mnd; mnd = m;
    return `${ny ? `<h3 class="mnd">${m}</h3>` : ''}<button class="okt" data-d="${d}"><time datetime="${d}">${D.toLocaleDateString('nb-NO', { weekday: 'short' }).replace('.', '')}<b>${D.getDate()}</b></time><span><strong>${d === iso(Date.now()) ? 'I dag, ' : ''}${l.length} sett${n ? `, ${fler(n, 'rekord', 'rekorder')}` : ''}</strong><small>${brukte(l).map(([, mm, ty]) => `${mm} ${ty}`).join(', ')}</small></span><svg viewBox="0 0 10 16"><path d="M2 1l6 7-6 7"/></svg></button>`;
  }).join('') || '<p class="stille" style="padding-top:14px">Ingen økter ennå. Alt du logger på samme dato samles til én økt her.</p>';
  $('mer').hidden = alle.length <= visDager;
}
paa('liste', d => { if (d.d) location.hash = 'okt-' + d.d; });
$('mer').onclick = () => { visDager += 30; visLogg(); };

let oktDag = null;
function visOkt() {
  const l = okter().get(oktDag) || [], r = rekorder(), D = fraIso(oktDag), sek = Math.round(l.reduce((n, e) => n + e.s, 0)), nr = l.filter(e => r.has(e.id)).length;
  $('oktT').textContent = stor(D.toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long', ...(D.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }));
  $('oktDato').disabled = !l.length; $('oktSlett').hidden = !l.length;
  $('oktI').innerHTML = !l.length ? '<p class="stille" style="padding-top:12px">Ingen sett på denne datoen.</p>' : `<div class="sum"><div><b>${l.length}</b>sett</div><div><b>${nr}</b>${nr === 1 ? 'rekord' : 'rekorder'}</div><div><b>${sek < 120 ? sek + ' s' : tall(sek / 60) + ' min'}</b>holdt totalt</div></div>` +
    brukte(l).map(([k]) => `<div class="oktkant"><h3>${navn(k)}</h3><div class="kol">${['V', 'H'].map(h => {
      const q = l.filter(e => e.k === k && e.h === h), b = best(q), tidl = sett(k, h).filter(e => iso(e.t) < oktDag && teller(e)), siste = tidl.length ? iso(tidl.at(-1).t) : null, f = siste && best(tidl.filter(e => iso(e.t) === siste)), o = b && f ? b.kg - f.kg : null;
      return `<div class="${h}"><p class="prikk">${HAND[h]}</p>${q.map(e => `<button data-id="${e.id}" aria-label="Endre ${HAND[h].toLowerCase()} ${tall(e.kg)} kg i ${tall(e.s)} sekunder"><span><b>${tall(e.kg)} kg</b>${r.has(e.id) ? '<em>Rekord</em>' : ''}</span><span class="stille">${tall(e.s)} s</span></button>`).join('')}${o === null ? '' : `<p class="diff">${o ? `${o > 0 ? '+' : '−'}${tall(Math.abs(o))} kg` : 'Likt'} fra ${dato(fraIso(siste))}</p>`}</div>`; }).join('')}</div></div>`).join('');
}
paa('oktI', d => aapneRed(d)); $('tilbake').onclick = () => location.hash = 'logg';
$('oktSlett').onclick = () => { const l = okter().get(oktDag) || []; for (const e of l) lager.slett(e.id); hentSett(); location.hash = 'logg'; toast(`Økta med ${l.length} sett er slettet.`, () => { for (const e of l) lager.sett(e); hentSett(); oppdater(); }); };
$('oktDato').onclick = () => { $('dD').value = oktDag; $('dD').max = iso(Date.now()); $('datoD').showModal(); }; $('dA').onclick = () => $('datoD').close();
$('datoskjema').onsubmit = e => {
  e.preventDefault(); const til = $('dD').value, D = fraIso(til), l = okter().get(oktDag) || [], fra = oktDag; $('datoD').close(); if (til === fra) return;
  for (const x of l) { const t = new Date(x.t); t.setFullYear(D.getFullYear(), D.getMonth(), D.getDate()); lager.sett({ ...x, t: t.getTime() }); }
  hentSett(); location.hash = 'okt-' + til; toast('Økta er flyttet.', () => { for (const x of l) lager.sett(x); hentSett(); location.hash = 'okt-' + fra; });
};

// Føre sett i etterkant, uten tidtaker
let lh = 'V', lkg = {}, lant = 0;
function aapneLegg(dag) {
  $('lT').textContent = dag ? 'Legg til sett' : 'Legg inn økt'; $('lDL').hidden = !!dag; $('lD').value = dag || iso(Date.now()); $('lD').max = iso(Date.now()); $('lK').value = v.k; $('lS').value = tall(v.s); $('lR').value = v.r; lh = 'V'; lant = 0;
  $('lF').className = 'stille'; $('lF').textContent = 'Hånda bytter av seg selv etter hvert sett.'; fyllKg(); $('leggD').showModal();
}
function fyllKg() { lkg = {}; for (const h of ['V', 'H']) { const s = sett($('lK').value, h).at(-1); lkg[h] = s ? s.kg * $('lR').value : ''; } visLh(); }
function visLh() { trykk('lH', 'h', lh); $('lKg').value = lkg[lh] ? tall(lkg[lh]) : ''; }
$('nyOkt').onclick = () => aapneLegg(); $('oktLeggTil').onclick = () => aapneLegg(oktDag);
$('lK').onchange = $('lR').onchange = fyllKg; paa('lH', d => { lkg[lh] = les($('lKg').value) || ''; lh = d.h; visLh(); });
$('leggskjema').onsubmit = e => {
  e.preventDefault(); const dag = $('lD').value, idag = iso(Date.now()), forrige = (okter().get(dag) || []).at(-1), vis = les($('lKg').value), r = +$('lR').value;
  const t = dag === idag ? Date.now() : Math.min(fraIso(dag).setHours(23, 59, 59), forrige ? forrige.t + 6e4 : fraIso(dag).setHours(12));
  const n = dag <= idag && rens({ id: nyId(), k: $('lK').value, h: lh, kg: vis / r, r, s: les($('lS').value), t });
  if (!n) { $('lF').className = 'feil'; $('lF').textContent = dag > idag ? 'Datoen kan ikke være fram i tid.' : 'Kilo og sekunder må være tall over null.'; return; }
  lagre(n); lant++; lkg[lh] = vis; lh = lh === 'V' ? 'H' : 'V'; if (!lkg[lh]) lkg[lh] = vis; visLh();
  $('lF').className = ''; $('lF').textContent = `${lant} sett lagt til. Sist: ${HAND[n.h].toLowerCase()} ${tall(n.kg)} kg i ${tall(n.s)} s.`;
};
$('lFerdig').onclick = () => $('leggD').close();
$('leggD').addEventListener('close', () => { if (lant && lager.data && side === 'logg') location.hash = 'okt-' + $('lD').value; });

function visFremgang() {
  const S = { V: serie(v.k, 'V'), H: serie(v.k, 'H') }, noe = S.V.length + S.H.length > 0, b = { V: best(S.V), H: best(S.H) };
  const forskjell = b.V && b.H ? Math.round(Math.abs(b.V.kg - b.H.kg) / Math.min(b.V.kg, b.H.kg) * 100) : null;
  $('overskrift').textContent = forskjell === null ? 'Fremgang' : forskjell ? `${b.V.kg > b.H.kg ? 'Venstre' : 'Høyre'} er ${forskjell} % sterkere på ${navn(v.k)}` : `Hendene er like sterke på ${navn(v.k)}`;
  $('grafboks').hidden = !noe; $('grafTom').hidden = noe; $('tomtekst').textContent = `Ingen sett på 5 sekunder eller mer på ${navn(v.k)} ennå. Kurven starter med det første.`;
  $('fremgang').innerHTML = ['V', 'H'].map(h => { const s = S[h], o = s.length ? b[h].kg - s[0].kg : 0; return `<div class="${h}"><span class="prikk">${HAND[h]}</span><b>${!s.length ? 'Ingen' : s.length > 1 ? (o > 0 ? '+' : '') + tall(o) + ' kg' : tall(s[0].kg) + ' kg'}</b>${!s.length ? 'sett ennå' : (s.length > 1 ? 'siden ' : 'første gang ') + dato(s[0].d)}</div>`; }).join('');
  $('grafinfo').textContent = noe ? 'Trykk på grafen for å se et sett.' : ''; if (noe) graf(S);
  const topp = Object.fromEntries(KANTER.map(([k]) => [k, { V: best(sett(k, 'V')), H: best(sett(k, 'H')) }])), maks = Math.max(1, ...Object.values(topp).flatMap(x => [x.V?.kg || 0, x.H?.kg || 0]));
  $('profil').innerHTML = KANTER.map(([k]) => `<button data-k="${k}"><span>${navn(k)}</span><span class="st">${topp[k].V || topp[k].H ? ['V', 'H'].map(h => `<span class="${h}"><i style="--p:${(topp[k][h]?.kg || 0) / maks}"></i>${topp[k][h] ? tall(topp[k][h].kg) + ' kg' : 'ingen'}</span>`).join('') : '<span class="stille">Ikke prøvd</span>'}</span></button>`).join('');
}
paa('profil', d => { velgKant(d.k); scrollTo({ top: 0, behavior: 'smooth' }); });
function graf(S) {
  const svg = $('graf'), w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
  const a = [...S.V, ...S.H], x0 = Math.min(...a.map(e => e.d)), x1 = Math.max(...a.map(e => e.d)), lo = Math.min(...a.map(e => e.kg)), hi = Math.max(...a.map(e => e.kg));
  const st = [1, 2, 5, 10, 20, 50].find(s => (hi - lo) / s <= 4) || 100, y0 = Math.max(0, Math.floor(lo / st - .3) * st), y1 = Math.ceil(hi / st + .2) * st;
  const L = 32, R = w - 10, B = h - 26, U = 10, X = d => x1 === x0 ? (L + R) / 2 : L + 8 + (d - x0) / (x1 - x0) * (R - L - 8), Y = k => B - (k - y0) / (y1 - y0) * (B - U);
  let o = ''; for (let k = y0; k <= y1; k += st) o += `<line x1="${L}" x2="${w}" y1="${Y(k)}" y2="${Y(k)}" stroke="#e8eae8"/><text x="0" y="${Y(k) + 4}">${tall(k)}</text>`;
  o += x1 === x0 ? `<text x="${X(x0)}" y="${h - 4}" text-anchor="middle">${dato(x0)}</text>` : `<text x="${L + 4}" y="${h - 4}">${dato(x0)}</text><text x="${w}" y="${h - 4}" text-anchor="end">${dato(x1)}</text>`;
  punkter = [];
  for (const q of ['V', 'H']) { const p = S[q].map(e => ({ x: X(e.d), y: Y(e.kg), e })); punkter.push(...p);
    o += `<polyline points="${p.map(c => c.x + ',' + c.y).join(' ')}" fill="none" stroke="${FARGE[q]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` + p.map((c, i) => i === p.length - 1 ? `<circle cx="${c.x}" cy="${c.y}" r="6" fill="${FARGE[q]}" stroke="#fff" stroke-width="2"/>` : p.length < 20 ? `<circle cx="${c.x}" cy="${c.y}" r="3" fill="${FARGE[q]}"/>` : '').join(''); }
  svg.innerHTML = o + '<circle id="pek" r="9" fill="none" stroke="#14181a" stroke-width="1.5" visibility="hidden"/>';
}
function pek(e) {
  const r = $('graf').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!punkter.length) return;
  const a = q => Math.hypot(q.x - x, (q.y - y) * .5), p = punkter.reduce((m, q) => a(q) < a(m) ? q : m), c = $('pek'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('visibility', 'visible');
  $('grafinfo').textContent = `${dato(p.e.t, true)}: ${HAND[p.e.h].toLowerCase()} ${tall(p.e.kg)} kg i ${tall(p.e.s)} s`;
}
$('graf').addEventListener('pointerdown', pek); $('graf').addEventListener('pointermove', pek);
{ let b = 0; new ResizeObserver(([e]) => { if (Math.abs(e.contentRect.width - b) > 1) { b = e.contentRect.width; if (side === 'fremgang' && !$('grafboks').hidden) graf({ V: serie(v.k, 'V'), H: serie(v.k, 'H') }); } }).observe($('graf')); }

const SIDER = ['tren', 'fremgang', 'logg', 'okt', 'mer'];
function visSide(anim) {
  const gjor = () => { const o = location.hash.match(/^#okt-(\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))$/); if (o) oktDag = o[1]; side = o ? 'okt' : SIDER.find(x => x !== 'okt' && '#' + x === location.hash) || 'tren'; for (const x of SIDER) { $('v-' + x).hidden = x !== side; document.querySelector(`.faner [data-v=${x}]`)?.setAttribute('aria-selected', x === side || (x === 'logg' && side === 'okt')); } scrollTo(0, 0); oppdater(); if (side === 'tren') { settVekt(v.vis); midtstill('kanter'); } if (side === 'fremgang') midtstill('kanter2'); if (side === 'mer') visMer(); };
  if (anim && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(gjor).finished.catch(() => {}); else gjor();
}
for (const b of alleI('.faner button')) b.onclick = () => { if (location.hash !== '#' + b.dataset.v) location.hash = b.dataset.v; };
$('tilTren').onclick = () => location.hash = 'tren';
addEventListener('hashchange', async () => {
  if (location.hash.startsWith('#bilder=')) { // lenken åpnet mens appen allerede er oppe
    let k = null; try { k = finnNokkel(location.hash); } catch {} history.replaceState(null, '', location.pathname);
    if (k && !lager.data) lenkenokkel = k; else if (k) try { await brukBilder(k); } catch { toast('Bildenøkkelen passer ikke.'); }
  }
  if (lager.data) visSide(true);
});

/* ---------- Endre sett ---------- */
let red = null;
const aapneRed = d => { red = logg.find(e => e.id === d.id); if (!red) return; $('rk').value = red.k; $('rh').value = red.h; $('rd').value = iso(red.t); $('rkg').value = tall(red.kg); $('rs').value = tall(red.s); $('redF').hidden = true; $('rediger').showModal(); };
paa('idag', d => { if (d.id) aapneRed(d); }); $('lukkRed').onclick = () => $('rediger').close();
$('redskjema').onsubmit = e => {
  e.preventDefault(); const [y, m, d] = $('rd').value.split('-').map(Number), t = new Date(red.t); t.setFullYear(y, m - 1, d);
  const n = rens({ ...red, k: $('rk').value, h: $('rh').value, kg: les($('rkg').value), s: les($('rs').value), t: t.getTime() }), g = red;
  if (!n) { $('redF').textContent = 'Kilo og sekunder må være tall over null.'; $('redF').hidden = false; return; }
  $('rediger').close(); lagre(n); toast('Settet er endret.', () => lagre(g));
};
$('slett').onclick = () => { const g = red; $('rediger').close(); fjern(g); toast('Settet er slettet.', () => lagre(g)); };

/* ---------- Mer ---------- */
function visMer() {
  $('token').placeholder = lager.token ? 'Tokenet er lagret. Lim inn et nytt for å bytte.' : 'github_pat_...'; $('husk2').checked = lager.husket; for (const r of alleI('.repo')) r.textContent = lager.repo;
  $('husktekst').textContent = lager.husket ? 'Alle som kan åpne telefonen din kan se loggen.' : 'Appen låser seg etter 15 minutter uten bruk.';
  $('bildetekst').textContent = lager.data.bilder ? 'Modellen bruker bildene av din blokk. De ligger kryptert i repoet.' : 'Modellen bruker nøytrale materialer. Med bildenøkkelen viser den bildene av din blokk.'; $('synkNaa').disabled = !lager.token;
}
$('tokenskjema').onsubmit = async e => { e.preventDefault(); const t = $('token').value.trim(); if (!t) return $('token').focus(); $('token').value = ''; if (DEMO) return; await lager.settToken(t); visMer(); };
$('synkNaa').onclick = () => lager.synk();
$('husk2').onchange = async e => { if (!DEMO) await lager.husk(e.target.checked); visMer(); };
$('laasNaa').onclick = () => { if (!DEMO) laasApp(); };
$('byttskjema').onsubmit = async e => {
  e.preventDefault(); if (DEMO) return; const [g, a, b] = ['g', 'n1', 'n2'].map(i => $(i).value); const f = svakt(a, b); if (f) return toast(f);
  try { await lager.byttPassord(g, a); e.target.reset(); toast('Passordet er byttet.'); } catch (x) { toast(x.message === 'synk' ? 'Får ikke synket nå. Prøv igjen når du er på nett.' : 'Det nåværende passordet stemmer ikke.'); }
};
$('ekte').onclick = () => { $('ekteF').hidden = true; $('ekteN').value = ''; $('ekteD').showModal(); };
$('ekteL').onclick = () => $('ekteD').close();
$('ekteskjema').onsubmit = async e => { e.preventDefault(); try { await brukBilder(finnNokkel($('ekteN').value)); $('ekteD').close(); $('ekteN').value = ''; } catch (x) { $('ekteF').textContent = x instanceof TypeError || x.message === 'mangler' ? 'Får ikke hentet bildene. Sjekk at du er på nett.' : 'Nøkkelen passer ikke. Kopier hele lenken og prøv igjen.'; $('ekteF').hidden = false; } };
$('bildeskjema').onsubmit = async e => { e.preventDefault(); const k = $('bnokkel').value.trim(); if (!k) return; try { await brukBilder(finnNokkel(k)); $('bnokkel').value = ''; visMer(); toast('Modellen bruker nå bildene.'); } catch { toast('Bildenøkkelen passer ikke.'); } };
$('kopier').onclick = async () => { $('dtxt').value = JSON.stringify(logg); try { await navigator.clipboard.writeText($('dtxt').value); toast('Loggen er kopiert.'); } catch { $('dtxt').select(); toast('Marker teksten og kopier den selv.'); } };
$('hent').onclick = () => { try { const har = new Set(logg.map(e => e.id)), inn = JSON.parse($('dtxt').value).map(rens).filter(e => e && !har.has(e.id)); inn.forEach(e => lager.sett(e)); hentSett(); oppdater(); $('dtxt').value = ''; toast(`Hentet inn ${inn.length} sett.`); } catch { toast('Teksten er ikke en logg fra Grep.'); } };

/* ---------- 3D ---------- */
function flyttet(x, y, synlig) {
  const m = $('merke'), s = $('viser'), r = m.getBoundingClientRect(), o = s.getBoundingClientRect(); s.style.opacity = synlig ? 1 : 0; if (!synlig) return;
  const bx = r.left - o.left + 1, by = r.bottom - o.top + 8; s.firstElementChild.setAttribute('d', `M${bx} ${by}V${Math.max(by, y)}H${x}`); s.lastElementChild.setAttribute('cx', x); s.lastElementChild.setAttribute('cy', y);
}
let modul;
async function lag3D(bilder) {
  modul ??= await import('./blokk.js'); let c = $('blokk');
  if (blokk) { const n = c.cloneNode(); blokk.stopp(); blokk = null; c.replaceWith(n); c = n; }
  const b = await modul.lagBlokk(c, { velg: velgKant, flyttet, bilder }); blokk = b; window.__blokk = b; b.vis(v.k, FARGE[v.h]);
}
// Godtar både hele lenken og bare nøkkelen
function finnNokkel(s) { const t = s.trim(), m = t.match(/#bilder=([\w-]{43})/) || t.match(/^([\w-]{43})$/); if (!m) throw new Error('nokkel'); return m[1]; }
async function brukBilder(k) { const f = await aapneBilder(k); if (lager.data.bilder !== k) { lager.data.bilder = k; if (!DEMO) lager.merk(); } $('ekte').hidden = true; await lag3D(f); }

/* ---------- Åpne og låse ---------- */
const VANLIGE = /^(.)\1+$|^(passord|password|123456|qwerty|grep)/i;
const svakt = (a, b) => a !== b ? 'Passordene er ikke like.' : a.length < 12 ? 'Bruk minst 12 tegn, gjerne fire tilfeldige ord.' : VANLIGE.test(a) ? 'Passordet er for lett å gjette.' : '';
let modus, lenkenokkel = null;
{ const m = location.hash.match(/^#bilder=([\w-]{43})$/); if (m) { lenkenokkel = m[1]; history.replaceState(null, '', location.pathname); } }
function visPort(m) {
  modus = m; const ny = m === 'ny'; $('port').hidden = false; $('app').hidden = true; $('portF').hidden = true;
  $('portT').textContent = ny ? 'Velg et passord' : m === 'usikker' ? 'Får ikke lest loggen' : 'Lås opp Grep'; $('portK').textContent = ny ? 'Kom i gang' : m === 'usikker' ? 'Prøv igjen' : 'Lås opp';
  $('portX').textContent = ny ? 'Loggen krypteres med passordet. Det kan ikke gjenopprettes, så skriv det ned et trygt sted.' : m === 'usikker' ? 'Sjekk at du er på nett.' : 'Loggen er kryptert på denne enheten og i repoet.';
  for (const l of alleI('#portskjema label')) l.hidden = m === 'usikker'; $('pw2L').hidden = !ny; $('pw2').required = ny; $('pw').required = m !== 'usikker'; $('pw').autocomplete = ny ? 'new-password' : 'current-password'; $('pw').value = $('pw2').value = '';
}
$('portskjema').onsubmit = async e => {
  e.preventDefault(); if (modus === 'usikker') return aapne(); const p = $('pw').value, k = $('portK'), f = modus === 'ny' ? svakt(p, $('pw2').value) : ''; $('portF').hidden = !f; $('portF').textContent = f; if (f) return;
  k.disabled = true; const t = k.textContent; k.textContent = 'Et øyeblikk';
  try { modus === 'ny' ? await lager.lagNy(p, $('husk').checked) : await lager.aapneMed(p, $('husk').checked); inn(); }
  catch (x) { console.warn(x); $('portF').textContent = 'Passordet stemmer ikke.'; $('portF').hidden = false; $('pw').select(); } finally { k.disabled = false; if (k.textContent === 'Et øyeblikk') k.textContent = t; }
};
async function inn() {
  $('port').hidden = true; $('app').hidden = false; $('pw').value = $('pw2').value = ''; const g = lager.data.valg || {};
  if (kant(g.k)) v.k = g.k; if (HAND[g.h]) v.h = g.h; if ([1, 2, 3, 4].includes(g.r)) v.r = g.r; if (g.s > 0 && g.s <= 60) v.s = g.s; if (g.p >= 0 && g.p <= 600) v.p = g.p; if (g.vis > 0) v.vis = klem(+g.vis, .5, MAKS);
  hentSett(); if (DEMO || !g.vis) husk(); visSide(); aktiv();
  const k = lenkenokkel || lager.data.bilder; lenkenokkel = null;
  try { if (k) try { await brukBilder(k); return; } catch (e) { console.warn('Bildene kunne ikke åpnes', e); } const mappe = meta('grep-bildemappe'); if (!blokk) await lag3D(mappe && (f => mappe + f)); } catch (e) { console.warn('3D er ikke tilgjengelig', e); $('blokk').style.visibility = 'hidden'; }
}
async function laasApp() { stoppPause(); if (heng) lukkHeng(); for (const d of alleI('dialog[open]')) d.close(); $('toast').hidden = true; await lager.laasIgjen(); logg = []; for (const i of ['idag', 'liste', 'oktI', 'profil', 'fremgang', 'graf']) $(i).innerHTML = ''; $('dtxt').value = ''; visPort('laast'); }
let sisteAktiv = Date.now(); function aktiv() { sisteAktiv = Date.now(); }
for (const t of ['pointerdown', 'keydown']) addEventListener(t, aktiv, true);
const sjekkLaas = () => { if (lager.data && !DEMO && !lager.husket && !heng && !pause && Date.now() - sisteAktiv > LAAS_ETTER) laasApp(); };
setInterval(sjekkLaas, 20e3);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (lager.data && lager.endret && !DEMO) lager.synk(); } else { sjekkLaas(); if (lager.data && !DEMO) lager.synk(); } });
addEventListener('online', () => { if (lager.data && !DEMO) lager.synk(); });

function eksempel() {
  const d = { v: 1, sett: {}, slettet: {}, valg: { k: '20s', h: 'V' } }, n = Date.now(), start = { '20s': 31, '20t': 32, '15i': 28, '15f': 25, '10i': 19, '10f': 16 };
  for (let u = 0; u < 12; u++) for (const [k, kg] of Object.entries(start)) if (k === '20s' || (u + kg) % 3 === 0) for (const h of ['V', 'H']) { const id = `eks${u}${k}${h}`; d.sett[id] = { id, k, h, r: 1, s: 10, m: 1, t: n - (11 - u) * 7 * 864e5 - 6e5 + (h === 'H' ? 9e4 : 0), kg: Math.round((kg * (1 + u * .022) + (h === 'H' ? 2 : 0) + [0, .8, -.9, .3][(u + (h === 'H')) % 4]) * 2) / 2 }; }
  return d;
}
async function aapne() {
  if (DEMO) { lager.data = eksempel(); lager.lagreLokalt = async () => {}; lager.synk = async () => {}; lager.si('lokal', 'Synk er av i forhåndsvisningen.'); $('demo').hidden = false; return inn(); }
  if (!crypto.subtle) { visPort('usikker'); $('portX').textContent = 'Appen må åpnes over https.'; return; }
  const m = await lager.start(); if (m === 'aapen') inn(); else visPort(m);
}
aapne();
if (paaGithub) navigator.serviceWorker?.register('sw.js').catch(() => {});
