// Grep: skjermbilder, logging, tidtaker og grafer. Lagring og kryptering ligger i lager.js.
import { Lager, aapneBilder } from './lager.js';
import * as st from './statistikk.js';
import * as ov from './ovelser.js';
import { lagProgram } from './live.js';
import { GREP, OKTER, okt } from './program.js';
const $ = id => document.getElementById(id), alleI = (q, r = document) => [...r.querySelectorAll(q)];
const { HAND, OVELSER, BLOKK, hvilken, verdi, enhet } = ov, FARGE = { V: '#1257e6', H: '#d6213f', B: '#14181a' };
const KANTER = OVELSER.blokk.typer.map(t => [t.id, t.mm, t.flate]), kant = k => KANTER.find(e => e[0] === k), navn = k => `${kant(k)[1]} mm ${kant(k)[2]}`;
const MAKS = 200, PX = 16, LAAS_ETTER = 15 * 60e3; // linjal: 16 px per kilo
const tall = n => String(Math.round(n * 10) / 10).replace('.', ','), les = s => parseFloat(String(s).replace(',', '.')), klem = (n, a, b) => Math.min(b, Math.max(a, n));
const meta = n => document.querySelector(`meta[name="${n}"]`)?.content, DEMO = meta('grep-demo') != null;
const paa = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset, b); });
const nyId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Data ---------- */
const rens = e => ov.rens(e, nyId);
const del = location.pathname.split('/').filter(Boolean), paaGithub = location.hostname.endsWith('.github.io');
const lager = new Lager({
  eier: paaGithub ? location.hostname.split('.')[0] : 'PederMyhrer', repo: paaGithub && del[0] ? del[0] : 'grep',
  vedStatus(kode, tekst) {
    visLagring(kode, tekst);
  },
  vedData() { hentSett(); oppdater(); },
});
const SKY = i => `<svg viewBox="0 0 24 24"><path d="M7 18.5a4.500 4.500 0 0 1-.6-8.960A6 6 0 0 1 18 10.500a4 4 0 0 1-.5 8z"/>${i}</svg>`.replace(/(\d\.\d+?)0+(?=\D)/g, '$1');
// Sier alltid fra hvor settene ligger: grønt når alt er bekreftet i repoet, gult varsel ellers
function visLagring(kode, tekst) {
  if (!lager.data) return $('lagrevarsel').hidden = true; const n = Object.keys(lager.data.sett).length, u = lager.usendt, sett_ = x => `${x} sett`, kl = lager.sist && new Date(lager.sist).toLocaleString('nb-NO', { ...(iso(lager.sist) !== iso(Date.now()) && { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit' }), dager = lager.utloper && Math.ceil((lager.utloper - Date.now()) / 864e5), snart = dager !== null && dager <= 14;
  const uten = !lager.token, feil = kode === 'feil', ok = !uten && !feil && !u, bare = u === 1 ? '1 sett ligger bare på denne enheten' : `${u} sett ligger bare på denne enheten`;
  $('synktittel').textContent = DEMO ? 'Av i forhåndsvisningen' : uten ? 'Token mangler på denne enheten' : feil ? 'Token er lagt inn, men lagringen feilet' : ok ? 'Token er på plass' : 'Token er på plass, sender';
  $('synkstatus').textContent = DEMO ? 'Ingenting lagres.' : uten ? (u ? bare + '.' : 'Legg inn tokenet før du logger.') : feil ? `${tekst}${u ? ` ${bare}.` : ''}` : ok ? `Alle ${sett_(n)} er lagret i ${lager.eier}/${lager.repo}${kl ? `, sist ${kl}` : ''}.` : `${sett_(u)} er på vei til GitHub.`;
  $('synkmer').textContent = lager.utloper && !uten ? `Tokenet utløper ${new Date(lager.utloper).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' })}.` : ''; $('skykort').className = ok ? 'ok' : ''; $('skyikon').innerHTML = SKY(ok ? '<path d="M9 14l2.200 2.200L15 12"/>' : '<path d="M12 11.500v3M12 16.500v.01"/>');
  $('sky').hidden = DEMO || uten || feil; $('sky').innerHTML = SKY(ok ? '<path d="M9 14l2.200 2.200L15 12"/>' : '<path d="M12 16v-4.500M10 13l2-2 2 2"/>') + (ok ? 'Lagret' : 'Sender'); $('sky').setAttribute('aria-label', $('synkstatus').textContent);
  const v_ = DEMO ? '' : uten ? (u ? bare : 'Token mangler på denne enheten') : feil ? tekst + (u ? ` ${bare}.` : '') : snart ? (dager > 0 ? `Tokenet utløper om ${dager} ${dager === 1 ? 'dag' : 'dager'}` : 'Tokenet er utløpt') : '';
  $('lagrevarsel').hidden = !v_; $('lagrevarsel').firstElementChild.textContent = v_; $('varsel').hidden = !v_; document.body.classList.toggle('medvarsel', !!v_);
}
$('sky').onclick = $('lagrevarsel').onclick = () => location.hash = 'mer';
let logg = [];
function hentSett() { logg = Object.values(lager.data.sett).map(rens).filter(Boolean).sort((a, b) => a.t - b.t); }
// Ved endring beholdes felter denne versjonen ikke kjenner
const skriv_ = e => lager.sett({ ...lager.data.sett[e.id], ...e });
function lagre(e) { skriv_(e); hentSett(); oppdater(); }
function fjern(e) { lager.slett(e.id); hentSett(); oppdater(); }
const teller = e => st.klasse(e) !== '', tid = e => `${e.n ? `${e.n} × ` : ''}${tall(e.s)} s`, mengde = e => `${tall(verdi(e))} ${enhet(e)}`, resten = e => Object.keys(ov.ovelse(e).felt).filter(f => f !== ov.maalet(e)).map(f => f === 's' ? tid(e) : f === 'a' ? `${e.a} reps` : e.kg ? `${tall(e.kg)} kg` : 'uten vekt').join(', '), grepTekst = e => e.g && !'hk'.includes(e.g) ? `, ${GREP[e.g][0].toLowerCase()}` : '', sett = (k, h, o = BLOKK) => logg.filter(e => hvilken(e) === o && e.k === k && e.h === h), best = l => l.filter(teller).reduce((m, e) => !m || verdi(e) > verdi(m) ? e : m, null);

/* ---------- Valg ---------- */
const v = { o: BLOKK, k: '20s', h: 'V', vis: 20, r: 1, s: 10, a: 5, p: 120 };
let blokk = null;
// Trinse finnes bare på løfteblokka. De andre øvelsene bruker ren vekt
const paaBlokk = () => v.o === BLOKK, kk = () => paaBlokk() ? v.k : OVELSER[v.o].typer[0].id, rr = () => paaBlokk() ? v.r : 1, minst = () => OVELSER[v.o].felt.kg[0] === 0 ? 0 : .5, harReps = () => !!OVELSER[v.o].felt.a, hh = () => OVELSER[v.o].hender.includes(v.h) ? v.h : OVELSER[v.o].hender[0], hva = () => paaBlokk() ? navn(v.k) : ov.fulltNavn({ o: v.o, k: kk() });
const iFingre = () => Math.round(v.vis / rr() * 100) / 100;
$('ovelser').innerHTML = Object.entries(OVELSER).map(([o, O]) => `<button data-o="${o}">${O.navn}</button>`).join(''); $('lO').innerHTML = Object.entries(OVELSER).map(([o, O]) => `<option value="${o}">${O.navn}</option>`).join('');
for (const id of ['kanter']) $(id).innerHTML = KANTER.map(([k, mm, t]) => `<button data-k="${k}">${mm} ${t}</button>`).join('');
for (const id of ['lK']) $(id).innerHTML = KANTER.map(([k]) => `<option value="${k}">${navn(k)}</option>`).join('');
$('skala').style.width = MAKS * PX + 'px'; $('skala').innerHTML = Array.from({ length: MAKS / 5 + 1 }, (_, i) => `<span style="left:${i * 5 * PX}px">${i * 5}</span>`).join('');
function trykk(id, attr, verdi) { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[attr] === String(verdi)); }
function midtstill(id) { const r = $(id), b = r.querySelector('[aria-pressed="true"]'); if (b && r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }
function valg() {
  if (lager.data) lager.valg({ ...v });
  document.body.dataset.h = hh();
  document.body.dataset.o = v.o; trykk('ovelser', 'o', v.o); trykk('kanter', 'k', v.k); $('kanter').hidden = $('utstyrL').hidden = $('regnestykke').hidden = !paaBlokk();
  $('hender').hidden = hh() === 'B'; $('repsL').hidden = !harReps(); $('sekL').hidden = harReps(); $('hak').hidden = harReps(); $('start').parentElement.classList.toggle('alene', harReps()); $('figur').classList.toggle('snudd', hh() === 'H'); visFigur();
  trykk('hender', 'h', v.h); trykk('utstyr', 'r', v.r); trykk('sek', 's', v.s); trykk('pau', 'p', v.p);
  $('merke').firstElementChild.textContent = kant(v.k)[1] + ' mm'; $('kanttype').textContent = kant(v.k)[2][0].toUpperCase() + kant(v.k)[2].slice(1);
  if (!paaBlokk()) { $('merke').firstElementChild.textContent = OVELSER[v.o].navn; $('kanttype').textContent = hh() === 'B' ? '' : `${HAND[v.h]} arm i stanga`; }
  for (const b of $('hender').children) { const l = sett(kk(), b.dataset.h, v.o), r = best(l.filter(e => st.gruppe(e) === st.gruppe({ o: v.o, s: v.s }))); b.lastElementChild.textContent = l.length ? `Sist ${tall(l.at(-1).kg)}${r ? `, rekord ${tall(r.kg)}` : ''}` : 'Ikke prøvd'; }
  if (harReps()) visReps(); $('start').textContent = harReps() ? `Logg ${v.a} ${v.a === 1 ? 'rep' : 'reps'}` : `Start ${v.s} sekunder`;
  $('ekte').hidden = DEMO || !lager.data || !!lager.data.bilder;
  if (paaBlokk()) blokk?.vis(v.k, FARGE[v.h]); regn();
}
function regn() {
  $('oppsett').firstElementChild.innerHTML = `${!paaBlokk() ? '' : v.r === 1 ? '<b>Skiver</b>' : `<b>Trinse ${v.r}:1</b>, ${tall(iFingre())} kg i fingrene`}${paaBlokk() ? ', ' : ''}<b>${v.p ? `${v.p / 60} min` : 'ingen'}</b> pause`;
  $('regnestykke').textContent = v.r === 1 ? 'Vekta du løfter er vekta fingrene holder.' : `${tall(v.vis)} kg på apparatet gir omtrent ${tall(iFingre())} kg i fingrene. Det er det som logges.`;
}
// Figuren til øvelsen, fra bildepakken. Skiva viser vekta som er valgt. Uten nøkkelen har Enarmsheng en egen reserve
let pakke = null, rute = 0, film = null, forlastet = new Set();
function visFigur(i = rute) {
  const F = OVELSER[v.o].figur?.(iFingre()), svg = $('figur'), [bilde, tekst] = svg.children; rute = F && i < F.bilder.length ? i : 0; if (!F) return svg.toggleAttribute('hidden', true);
  let u = pakke?.(F.bilder[rute]), boks = F.boks; const egen = !u && v.o === 'heng'; if (egen) { u = 'materialer/heng.webp'; boks = [440, 760]; } svg.toggleAttribute('hidden', !u); if (!u) return;
  for (const f of F.bilder) { const x = pakke?.(f); if (x && !forlastet.has(x)) { forlastet.add(x); new Image().src = x; } }
  svg.setAttribute('viewBox', `0 0 ${boks[0]} ${boks[1]}`); bilde.setAttribute('width', boks[0]); bilde.setAttribute('height', boks[1]); if (bilde.getAttribute('href') !== u) bilde.setAttribute('href', u);
  const S = !egen && F.skive?.[rute], t = S ? `${tall(iFingre())} KG` : ''; tekst.textContent = t;
  if (S) { const snudd = hh() === 'H'; tekst.setAttribute('font-size', S[2] * Math.min(1, 5.4 / t.length)); tekst.setAttribute('transform', `translate(${S[0]} ${S[1]}) scale(${snudd ? -1 : 1} 1)`); }
  svg.setAttribute('aria-label', v.o === 'pull' ? 'Mann som tar pullups' : 'Mann som henger i en stang med én arm');
}
// Figuren tar én pullup når du logger
function spill() {
  clearInterval(film); rute = 0; if (!pakke || matchMedia('(prefers-reduced-motion: reduce)').matches) return visFigur(); const R = [1, 2, 2, 2, 1, 0]; let n = 0;
  film = setInterval(() => { if (n >= R.length || (OVELSER[v.o].figur?.(0).bilder.length || 0) < 3) { clearInterval(film); return visFigur(0); } visFigur(R[n++]); }, 150);
}
function visReps() {
  if (document.activeElement !== $('reps')) $('reps').value = v.a; const l = sett(kk(), hh(), v.o), q = l.filter(e => e.kg === iFingre()), b = Math.max(0, ...q.map(e => e.a)), x = l.at(-1);
  $('repsI').textContent = b ? `Flest med ${iFingre() ? tall(iFingre()) + ' kg' : 'kroppsvekt'}: ${b}` : x ? `Sist ${x.a} ${x.kg ? `med ${tall(x.kg)} kg` : 'uten vekt'}` : 'Ikke prøvd';
}
function settReps(n) { v.a = klem(Math.round(n) || 1, 1, 100); valg(); }
$('aMinus').onclick = () => settReps(v.a - 1); $('aPluss').onclick = () => settReps(v.a + 1); $('reps').onfocus = e => e.target.select(); $('reps').oninput = e => { const n = les(e.target.value); if (n >= 1) settReps(n); }; $('reps').onblur = () => $('reps').value = v.a; $('reps').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
let styrer = 0;
function settVekt(kg, fra) {
  v.vis = klem(Math.round(kg * 2) / 2 || 0, minst(), MAKS);
  if (fra !== 'felt') $('kg').value = tall(v.vis);
  if (fra !== 'linjal') { styrer = performance.now() + 200; $('linjal').scrollLeft = v.vis * PX; }
  bredKg(); regn(); if (!paaBlokk()) visFigur(); if (harReps()) visReps(); if (lager.data) lager.valg({ ...v });
}
function bredKg() { $('kg').style.width = Math.max(1.1, [...$('kg').value].reduce((n, c) => n + (c === ',' || c === '.' ? .25 : c === '1' ? .5 : .64), .14)) + 'em'; }
// Henter forrige vekt når du bytter kant. Bytter du bare hånd, blir vekta stående
function husk() { const s = sett(kk(), hh(), v.o).at(-1) || sett(kk(), v.h === 'V' ? 'H' : 'V', v.o).at(-1); if (s?.a) v.a = s.a; if (s) settVekt(s.kg * rr()); else if (!paaBlokk()) settVekt(0); }
function velgOvelse(o) { if (o === v.o) return; v.o = o; clearInterval(film); rute = 0; husk(); stoppPause(); oppdater(); midtstill('kanter'); }
function velgKant(k) { if (k === v.k) return; v.k = k; husk(); oppdater(); midtstill('kanter'); midtstill('kanter2'); }
paa('ovelser', d => velgOvelse(d.o)); paa('kanter', d => velgKant(d.k)); paa('kanter2', d => velgType(d.k));
paa('hender', d => { v.h = d.h; valg(); });
paa('utstyr', d => { const f = iFingre(); v.r = +d.r; settVekt(f * v.r); valg(); });
paa('sek', d => { v.s = +d.s; valg(); }); paa('pau', d => { v.p = +d.p; valg(); });
$('oppsett').onclick = () => $('oppsettD').showModal(); $('snu').onclick = () => blokk?.snu();
$('minus').onclick = () => settVekt(v.vis - .5); $('pluss').onclick = () => settVekt(v.vis + .5);
$('kg').onfocus = e => e.target.select(); $('kg').onblur = () => settVekt(v.vis); $('kg').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('kg').oninput = e => { bredKg(); const n = les(e.target.value); if (n >= minst()) settVekt(n, 'felt'); };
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
function loggSett(sek, medPause) {
  const e = { id: nyId(), ...(!paaBlokk() && { o: v.o }), k: kk(), h: hh(), kg: iFingre(), r: rr(), ...(harReps() ? { a: v.a } : { s: sek }), t: Date.now() };
  lager.sett(e); hentSett(); const f = slaatt().get(e.id); if (e.h !== 'B') v.h = e.h === 'V' ? 'H' : 'V'; oppdater(); if (e.a) spill(); if (medPause) startPause(); else stoppPause();
  toast(f ? `Ny rekord, ${e.a ? `${mengde(e)}${e.kg ? ` × ${e.a}` : ''}` : mengde(e)}. Opp ${opp(e, f)}.` : e.a ? `${e.a} ${e.a === 1 ? 'rep' : 'reps'} ${e.kg ? `med ${tall(e.kg)} kg` : 'uten vekt'}` : `${HAND[e.h]}: ${tall(e.kg)} kg i ${tall(e.s)} s`, () => { if (e.h !== 'B') v.h = e.h; stoppPause(); fjern(e); if (hvilken(e) === v.o) settVekt(e.kg * rr()); });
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
  if (harReps()) { try { lyd ??= new (window.AudioContext || window.webkitAudioContext)(); lyd.resume(); } catch {} return loggSett(0, true); }
  try { lyd ??= new (window.AudioContext || window.webkitAudioContext)(); lyd.resume(); } catch {}
  $('toast').hidden = true; heng = { t0: performance.now() + 5000, sek: v.s };
  $('heng').hidden = false; $('farget').style.clipPath = 'inset(100% 0 0 0)'; $('slapp').disabled = true; $('avbryt').focus();
  skriv('p', `Gjør klar ${HAND[v.h].toLowerCase()} ${paaBlokk() ? 'hånd' : 'arm'}\n${hva()}, ${tall(v.vis)} kg`); requestAnimationFrame(tikk);
  try { vakt = await navigator.wakeLock?.request('screen'); if (!heng) slippVakt(); } catch {}
};
function tikk() {
  if (!heng) return; const g = (performance.now() - heng.t0) / 1000;
  if (g < 0) { const n = Math.ceil(-g); if (n !== heng.n) { heng.n = n; skriv('div', n); if (n <= 3) pip(520); } }
  else {
    if (!heng.holder) { heng.holder = true; heng.n = null; skriv('p', `Hold ${HAND[v.h].toLowerCase()} ${paaBlokk() ? 'hånd' : 'arm'}\n${hva()}, ${tall(v.vis)} kg`); $('slapp').disabled = false; pip(880, 350); rist(80); }
    const n = Math.max(0, Math.ceil(heng.sek - g)); $('farget').style.clipPath = `inset(${Math.max(0, 100 - g / heng.sek * 100)}% 0 0 0)`;
    if (n !== heng.n) { heng.n = n; skriv('div', n); if (n && n <= 3) pip(660, 80); }
    if (g >= heng.sek) { const s = heng.sek; pip(1175, 600); rist([90, 60, 90]); lukkHeng(); return loggSett(s, true); }
  }
  requestAnimationFrame(tikk);
}
const slippVakt = () => { vakt?.release?.().catch(() => {}); vakt = null; };
function lukkHeng() { heng = null; $('heng').hidden = true; slippVakt(); $('start').focus({ preventScroll: true }); aktiv(); }
$('avbryt').onclick = lukkHeng;
$('slapp').onclick = () => { if (!heng?.holder) return; const s = Math.round((performance.now() - heng.t0) / 100) / 10; lukkHeng(); if (s >= .5) loggSett(s, true); };
addEventListener('keydown', e => { if (e.key === 'Escape' && heng) lukkHeng(); });
let pause = null, pInt;
function startPause() { stoppPause(); if (!v.p) return; pause = { slutt: Date.now() + v.p * 1000, tot: v.p }; $('pause').hidden = false; visPause(); pInt = setInterval(visPause, 250); }
function stoppPause() { clearInterval(pInt); pause = null; $('pause').hidden = true; }
function visPause() {
  const s = Math.ceil((pause.slutt - Date.now()) / 1000);
  if (s <= 0) { stoppPause(); aktiv(); pip(880, 250); setTimeout(() => pip(1175, 400), 220); rist([80, 80, 80]); if (!heng) toast(hh() === 'B' ? 'Pausen er over.' : `Pausen er over. ${HAND[v.h]} hånd neste.`); return; }
  $('pause').querySelector('b').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('pause').querySelector('span').textContent = ''; $('pause').firstElementChild.style.transform = `scaleX(${s / pause.tot})`;
}
paa('pause', d => { if (d.s === '0') return stoppPause(); pause.slutt += d.s * 1000; pause.tot = Math.max(pause.tot, (pause.slutt - Date.now()) / 1000); visPause(); });

/* ---------- Visning ---------- */
const dagnr = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const dato = (t, aar) => new Date(t).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', ...(aar && { year: 'numeric' }) });
let visDager = 30, punkter = [];
const serie = e => [hvilken(e), e.k, e.h, st.gruppe(e)].join(); // sett som kan sammenlignes
const slaatt = () => st.rekorder(logg, serie), rekorder = () => new Set(slaatt().keys());
const opp = (e, f) => e.a && e.a > f.a && e.kg === f.kg ? `${e.a - f.a} ${e.a - f.a === 1 ? 'rep' : 'reps'}` : e.a && e.a > f.a ? `${tall(e.kg - f.kg)} kg og ${e.a - f.a} reps` : `${tall(e.a ? e.kg - f.kg : verdi(e) - verdi(f))}${e.a ? ' kg' : ''}`;
const rad = (e, r) => `<button class="sett ${e.h}" data-id="${e.id}" aria-label="Endre ${HAND[e.h]} ${ov.fulltNavn(e)} ${mengde(e)}"><span class="prikk">${ov.fulltNavn(e)}${grepTekst(e)}${r.has(e.id) ? '<em>Rekord</em>' : ''}</span><span class="stille">${resten(e)}</span><b>${mengde(e)}</b></button>`;
let side = 'tren';
function oppdater() { valg(); if (side === 'tren') visIdag(); else if (side === 'fremgang') visFremgang(); else if (side === 'logg') visLogg(); else if (side === 'okt') visOkt(); }
function visIdag() { const r = rekorder(), l = logg.filter(e => dagnr(e.t) === dagnr(Date.now())).reverse(); $('idag').innerHTML = l.length ? `<button id="seOkt">I dag, ${l.length} sett<span>Se økta</span></button>` + l.map(e => rad(e, r)).join('') : ''; }
// En økt er alle settene med samme dato
const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const okter = () => { const m = new Map(); for (const e of logg) { const d = iso(e.t); m.has(d) ? m.get(d).push(e) : m.set(d, [e]); } return m; };
const fraIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }, stor = s => s[0].toUpperCase() + s.slice(1);
const fler = (n, en, fl) => `${n} ${n === 1 ? en : fl}`, brukte = l => Object.entries(OVELSER).flatMap(([o, O]) => O.typer.map(t => l.filter(e => hvilken(e) === o && e.k === t.id))).filter(q => q.length); // settene samlet per øvelse og type
function visLogg() {
  const r = rekorder(), alle = [...okter()].reverse(); let mnd = '';
  $('liste').innerHTML = alle.slice(0, visDager).map(([d, l]) => {
    const D = fraIso(d), m = stor(D.toLocaleDateString('nb-NO', { month: 'long', year: 'numeric' })), n = l.filter(e => r.has(e.id)).length, ny = m !== mnd; mnd = m;
    return `${ny ? `<h3 class="mnd">${m}</h3>` : ''}<button class="okt" data-d="${d}"><time datetime="${d}">${D.toLocaleDateString('nb-NO', { weekday: 'short' }).replace('.', '')}<b>${D.getDate()}</b></time><span><strong>${d === iso(Date.now()) ? 'I dag, ' : ''}${l.length} sett${n ? `, ${fler(n, 'rekord', 'rekorder')}` : ''}</strong><small>${[...new Set(l.map(e => okt(e.p)?.navn).filter(Boolean))].map(n => n + ': ').join('')}${brukte(l).map(q => ov.kortNavn(q[0])).join(', ')}</small></span><svg viewBox="0 0 10 16"><path d="M2 1l6 7-6 7"/></svg></button>`;
  }).join('') || '<p class="stille" style="padding-top:14px">Ingen økter ennå. Alt du logger på samme dato samles til én økt her.</p>';
  $('mer').hidden = alle.length <= visDager;
}
paa('liste', d => { if (d.d) location.hash = 'okt-' + d.d; });
$('mer').onclick = () => { visDager += 30; visLogg(); };

let oktDag = null;
function visOkt() {
  const l = okter().get(oktDag) || [], r = rekorder(), D = fraIso(oktDag), sek = Math.round(l.reduce((n, e) => n + st.holdt(e), 0)), nr = l.filter(e => r.has(e.id)).length;
  $('oktT').textContent = stor(D.toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long', ...(D.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }));
  $('oktDato').disabled = !l.length; $('oktSlett').hidden = !l.length;
  $('oktI').innerHTML = !l.length ? '<p class="stille" style="padding-top:12px">Ingen sett på denne datoen.</p>' : `<div class="sum"><div><b>${l.length}</b>sett</div><div><b>${nr}</b>${nr === 1 ? 'rekord' : 'rekorder'}</div>${sek ? `<div><b>${sek < 120 ? sek + ' s' : tall(sek / 60) + ' min'}</b>holdt totalt</div>` : ''}</div>` +
    brukte(l).map(alle => { const { k } = alle[0], o = hvilken(alle[0]), H = OVELSER[o].hender; return `<div class="oktkant"><h3>${ov.fulltNavn(alle[0])}</h3><div class="kol${H.length === 1 ? ' en' : ''}">${H.map(h => {
      const q = alle.filter(e => e.h === h), G = st.vanligst(q), b = best(q.filter(e => st.gruppe(e) === G)), tidl = sett(k, h, o).filter(e => iso(e.t) < oktDag && teller(e) && st.gruppe(e) === G), siste = tidl.length ? iso(tidl.at(-1).t) : null, f = siste && best(tidl.filter(e => iso(e.t) === siste)), df = b && f ? verdi(b) - verdi(f) : null;
      return `<div class="${h}"><p class="prikk">${HAND[h]}</p>${q.map(e => `<button data-id="${e.id}" aria-label="Endre ${HAND[h].toLowerCase()} ${mengde(e)}, ${resten(e)}"><span><b>${mengde(e)}</b>${r.has(e.id) ? '<em>Rekord</em>' : ''}${e.g && !'hk'.includes(e.g) ? `<small>${GREP[e.g][0]}</small>` : ''}</span><span class="stille">${resten(e)}</span></button>`).join('')}${df === null ? '' : `<p class="diff">${df ? `${df > 0 ? '+' : '−'}${tall(Math.abs(df))} ${enhet(b)}` : 'Likt'} fra ${dato(fraIso(siste))}</p>`}</div>`; }).join('')}</div></div>`; }).join('');
}
paa('oktI', d => aapneRed(d)); $('tilbake').onclick = () => location.hash = 'logg';
$('oktSlett').onclick = () => { const l = (okter().get(oktDag) || []).map(e => lager.data.sett[e.id]); for (const e of l) lager.slett(e.id); hentSett(); location.hash = 'logg'; toast(`Økta med ${l.length} sett er slettet.`, () => { for (const e of l) lager.sett(e); hentSett(); oppdater(); }); };
$('oktDato').onclick = () => { $('dD').value = oktDag; $('dD').max = iso(Date.now()); $('datoD').showModal(); }; $('dA').onclick = () => $('datoD').close();
$('datoskjema').onsubmit = e => {
  e.preventDefault(); const til = $('dD').value, D = fraIso(til), l = okter().get(oktDag) || [], fra = oktDag; $('datoD').close(); if (til === fra) return;
  for (const x of l) { const t = new Date(x.t); t.setFullYear(D.getFullYear(), D.getMonth(), D.getDate()); skriv_({ ...x, t: t.getTime() }); }
  hentSett(); location.hash = 'okt-' + til; toast('Økta er flyttet.', () => { for (const x of l) skriv_(x); hentSett(); location.hash = 'okt-' + fra; });
};

// Føre sett i etterkant, uten tidtaker
let lh = 'B', lant = 0;
// Tidspunkter for n sett ført i etterkant: nå hvis det er i dag, ellers etter det siste på dagen
function tider(dag, n) { const forrige = (okter().get(dag) || []).at(-1), i = [...Array(n).keys()]; if (dag === iso(Date.now())) return i.map(x => Date.now() - (n - 1 - x) * 1000); const a = forrige ? forrige.t + 6e4 : fraIso(dag).setHours(12), slutt = fraIso(dag).setHours(23, 59, 59); return i.map(x => Math.min(slutt - (n - 1 - x), a + x * 6e4)); }
function aapneLegg(dag) {
  $('lT').textContent = dag ? 'Legg til sett' : 'Legg inn økt'; $('lDL').hidden = !!dag; $('lD').value = dag || iso(Date.now()); $('lD').max = iso(Date.now()); $('lO').value = v.o; $('lK').value = v.k; $('lS').value = tall(v.s); $('lR').value = v.r; $('lN').value = 1; lh = 'B'; lant = 0; $('lA').value = v.a;
  $('lF').className = 'stille'; $('lF').textContent = 'Ingen nedtelling her. Velg antall, så logges alle på én gang.'; fyllKg(); $('leggD').showModal();
}
const lo = () => $('lO').value, lk = () => lo() === BLOKK ? $('lK').value : OVELSER[lo()].typer[0].id, lr = () => lo() === BLOKK ? +$('lR').value : 1;
function fyllKg() { const B = lo() === BLOKK; $('lKL').hidden = $('lRL').hidden = !B; $('lKgT').textContent = B ? 'Kilo' : 'Ekstra vekt'; const F = OVELSER[lo()].felt, en = OVELSER[lo()].hender.length < 2; $('lAL').hidden = !F.a; $('lA').required = !!F.a; $('lSL').hidden = !F.s; $('lS').required = !!F.s; $('lHL').hidden = en; $('lNT').textContent = en ? 'Antall sett' : 'Sett per hånd'; const q = logg.filter(e => hvilken(e) === lo() && e.k === lk()), s = q.filter(e => lh === 'B' || e.h === lh).at(-1) || q.at(-1); if (s?.a) $('lA').value = s.a; $('lKg').value = s ? tall(s.kg * lr()) : ''; trykk('lH', 'h', lh); }
$('nyOkt').onclick = () => aapneLegg(); $('oktLeggTil').onclick = () => aapneLegg(oktDag);
$('lO').onchange = $('lK').onchange = $('lR').onchange = fyllKg; paa('lH', d => { lh = d.h; trykk('lH', 'h', lh); });
$('leggskjema').onsubmit = e => {
  e.preventDefault(); const dag = $('lD').value, vis = les($('lKg').value), r = lr(), antall = Math.round(les($('lN').value)), hender = OVELSER[lo()].hender.length < 2 ? OVELSER[lo()].hender : lh === 'B' ? ['V', 'H'] : [lh], fram = dag > iso(Date.now());
  const nye = !fram && antall >= 1 && antall <= 20 ? tider(dag, antall * hender.length).map((t, i) => rens({ id: nyId(), ...(lo() !== BLOKK && { o: lo() }), k: lk(), h: hender[i % hender.length], kg: vis / r, r, s: les($('lS').value), a: les($('lA').value), t })) : [null];
  if (nye.includes(null)) { $('lF').className = 'feil'; $('lF').textContent = fram ? 'Datoen kan ikke være fram i tid.' : 'Sjekk tallene. Sett må være 1 til 20, og alle feltene må være fylt ut.'; return; }
  for (const n of nye) lager.sett(n); hentSett(); oppdater(); lant += nye.length; const n = nye[0];
  $('lF').className = ''; $('lF').textContent = `${lant} sett logget. Sist: ${antall} × ${n.a ? `${n.a} reps ${n.kg ? `med ${tall(n.kg)} kg` : 'uten vekt'}` : `${tall(n.kg)} kg i ${tall(n.s)} s, ${lh === 'B' ? 'begge hender' : HAND[lh].toLowerCase()}`}.`;
};
$('lFerdig').onclick = () => $('leggD').close();
$('leggD').addEventListener('close', () => { if (lant && lager.data && side === 'logg') location.hash = 'okt-' + $('lD').value; });

// Fremgang viser én øvelse om gangen. Velgeren vises først når flere øvelser er tatt i bruk
let fo = BLOKK; const fk = {}, FO = () => OVELSER[fo], fType = () => fo === BLOKK ? v.k : fk[fo] ||= FO().typer[0].id, typenavn = k => FO().typer.find(t => t.id === k).navn || FO().navn;
function velgType(k) { if (fo === BLOKK) return velgKant(k); fk[fo] = k; visFremgang(); midtstill('kanter2'); }
$('fOvelse').onchange = e => { fo = e.target.value; maal = 'sett'; hold = ''; visFremgang(); };
let periode = 91, maal = 'sett', hold = '', volum = null;
const pst = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.round(Math.abs(n))} %`, medFortegn = n => { const a = tall(Math.abs(n)); return a === '0' ? '0' : (n > 0 ? '+' : '−') + a; };
const varighet = s => s < 120 ? `${Math.round(s)} s` : s < 7200 ? `${tall(s / 60)} min` : `${tall(s / 3600)} t`;
paa('periode', d => { periode = +d.d; visFremgang(); }); paa('maal', d => { maal = d.m; visFremgang(); }); $('holdvalg').onchange = e => { hold = e.target.value; visFremgang(); };
function visFremgang() {
  const ibruk = Object.keys(OVELSER).filter(o => o === BLOKK || logg.some(e => hvilken(e) === o)); if (!ibruk.includes(fo)) fo = BLOKK; const O = FO(), alle = logg.filter(e => hvilken(e) === fo);
  $('fOvelseL').hidden = ibruk.length < 2; $('fOvelse').innerHTML = ibruk.map(o => `<option value="${o}">${OVELSER[o].navn}</option>`).join(''); $('fOvelse').value = fo; $('kanter2').innerHTML = O.typer.map(t => `<button data-k="${t.id}">${t.kort || t.navn || O.navn}</button>`).join(''); $('kanter2').hidden = O.typer.length < 2; trykk('kanter2', 'k', fType());
  for (const [m, f] of [['tid', 's'], ['last', 'kg'], ['reps', 'a']]) $('maal').querySelector(`[data-m=${m}]`).hidden = !O.felt[f]; $('volF').hidden = $('balansedel').hidden = !O.hender.includes('V'); $('endT').textContent = `Endring per ${O.typeNavn.toLowerCase()}`;
  const na = Date.now(), fra = periode ? st.dagStart(na) - (periode - 1) * st.DAG : alle.length ? st.dagStart(alle[0].t) : na, l = alle.filter(e => e.t >= fra && e.t <= na), forrige = periode ? alle.filter(e => e.t >= fra - periode * st.DAG && e.t < fra) : [];
  trykk('periode', 'd', periode); trykk('maal', 'm', maal); $('dash').hidden = !l.length; $('grafTom').hidden = !!l.length; $('ingress').textContent = '';
  if (!l.length) { $('overskrift').textContent = 'Fremgang'; $('tomtekst').textContent = alle.length ? 'Ingen sett i denne perioden. Velg en lengre periode over.' : 'Statistikken fylles når du har logget ditt første sett.'; $('tilTren').hidden = !!alle.length; return; }
  // Overskrift: snittet av prosentvis endring for alle par av kant og hånd med minst to treningsdager
  const E = st.endringer(l.filter(teller), O.typer.map(x => x.id), O.hender), par = E.filter(e => e.pst !== null), snitt = par.length ? st.sum(par, e => e.pst) / par.length : null, r = Math.round(snitt);
  $('overskrift').textContent = snitt === null ? E.some(e => e.n > 1) ? (n => n ? `${n} ${n === 1 ? 'ny rekord' : 'nye rekorder'} i perioden` : 'Ingen nye rekorder i perioden')((R => l.filter(e => R.has(e.id)).length)(rekorder())) : 'Første målinger er på plass' : r ? `${Math.abs(r)} % ${r > 0 ? 'sterkere' : 'svakere'} enn da perioden startet` : 'Like sterk som da perioden startet';
  $('ingress').textContent = snitt === null ? E.some(e => e.n > 1) ? `${O.toMaal ? 'Se reps per vekt og kurven under.' : `Se endringen per ${O.typeNavn.toLowerCase()} under.`}` : `Tren samme ${O.typeNavn.toLowerCase()} på en ny dag, så ser du endringen her.` : `Snitt av ${par.length} ${par.length === 1 ? 'måling' : 'målinger'}, der hver ${O.typeNavn.toLowerCase()}${O.hender.length > 1 && O.typer.length > 1 ? ' og hånd' : ''} teller likt.`;
  const rek = rekorder(), tallene = x => [new Set(x.map(e => st.dagStart(e.t))).size, x.length, st.sum(x, O.felt.s ? st.holdt : e => e.a || 0), x.filter(e => rek.has(e.id)).length], A = tallene(l), B = tallene(forrige), harForrige = forrige.length > 0;
  $('nokkel').innerHTML = [['økter', x => x], ['sett', x => x], [O.felt.s ? 'holdt totalt' : 'reps', O.felt.s ? varighet : x => x], ['rekorder', x => x]].map(([n, f], i) => `<div><b>${f(A[i])}</b>${A[i] === 1 ? { økter: 'økt', rekorder: 'rekord' }[n] || n : n}${harForrige ? `<small>${f(B[i])} forrige periode</small>` : ''}</div>`).join('');
  visEndring(E); visKant(l); $('rpvdel').hidden = !O.toMaal; $('fotnote').hidden = !!O.toMaal; $('holdT').textContent = O.toMaal ? 'Type sett' : 'Type hold'; $('balT').textContent = O.ekstra ? 'Hvor mange kilo mer den sterkeste armen har holdt på sitt beste i perioden.' : 'Hvor mye mer den sterkeste hånda har holdt på sitt beste i perioden.'; $('enddel').hidden = O.toMaal; if (O.toMaal) visRpv(l); visVolum(l, Math.max(fra, alle[0].t), na); visBalanse(l); visKalender(na); visRekorder();
}
function visRpv(l) { const q = st.repsPerVekt(l), m = Math.max(...q.map(e => e.a)); $('rpv').innerHTML = q.map(e => `<button class="rpv" data-d="${iso(e.t)}"><span>${e.kg ? tall(e.kg) + ' kg' : 'Uten vekt'}</span><i style="width:${e.a / m * 100}%"></i><span>${e.a} ${e.a === 1 ? 'rep' : 'reps'} <small>${dato(e.t)}</small></span></button>`).join(''); }
paa('rpv', d => location.hash = 'okt-' + d.d);
function visEndring(E) {
  const a = E.flatMap(e => [verdi(e.a), verdi(e.b)]), lo = Math.min(...a), sp = Math.max(...a) - lo || 1, x = kg => (kg - lo) / sp * 100;
  $('endring').innerHTML = FO().typer.map(t => t.id).filter(k => E.some(e => e.k === k)).map(k => `<button data-k="${k}"><span>${typenavn(k)}</span><span class="sp">${E.filter(e => e.k === k).map(({ h, a, b, n, pst: p }) => `<span class="${h}" aria-label="${HAND[h]} fra ${tall(verdi(a))} til ${mengde(b)}"><span class="bane"><i style="left:${Math.min(x(verdi(a)), x(verdi(b)))}%;width:${Math.abs(x(verdi(b)) - x(verdi(a)))}%"></i>${p === null ? '' : `<u class="fra" style="left:${x(verdi(a))}%"></u>`}<u style="left:${x(verdi(b))}%"></u></span><span><b>${mengde(b)}</b> ${p !== null ? pst(p) : n > 1 ? `${medFortegn(verdi(b) - verdi(a))} ${enhet(b)}` : 'ny'}</span></span>`).join('')}</span></button>`).join('') || '<p class="stille" style="padding-top:10px">Ingen sett som kan måles i perioden.</p>';
}
paa('endring', d => { velgType(d.k); $('kantdel').scrollIntoView({ behavior: 'smooth' }); });
let kantdata = null;
function visKant(l) {
  $('kantT').textContent = fo === BLOKK ? `Styrke på ${navn(v.k)}` : typenavn(fType()); const H = FO().hender, alleK = l.filter(e => e.k === fType() && teller(e)), grupper = [...new Set(alleK.map(st.gruppe))]; if (!grupper.includes(hold)) hold = st.vanligst(alleK);
  const GN = FO().klasser || { alle: 'Alle' }, gn = g => { const [a, b] = g.split('-'); return GN[a] + (b ? `, ${FO().grep[b][0].toLowerCase()}` : ''); };
  $('holdvalg').innerHTML = grupper.map(g => `<option value="${g}">${gn(g)}</option>`).join(''); $('holdvalg').value = hold;
  const q = alleK.filter(e => st.gruppe(e) === hold), S = Object.fromEntries(H.map(h => [h, st.dagsbeste(q.filter(e => e.h === h))])), t = Object.fromEntries(H.map(h => [h, st.trend(S[h])])); $('holdvalg').closest('label').hidden = !FO().klasser;
  $('grafboks').hidden = !alleK.length; $('kantTom').hidden = !!alleK.length; $('kantTom').textContent = `Ingen sett på ${typenavn(fType())} i perioden.`; if (!alleK.length) return kantdata = null;
  $('fremgang').innerHTML = H.map(h => { const s = S[h], T = t[h]; return `<div class="${h}">${h === 'B' ? '' : `<span class="prikk">${HAND[h]}</span>`}${!s.length ? '<b>Ingen</b><small>sett i perioden</small>' : `<b>${mengde(best(s))}</b><small>best ${dato(best(s).d)}</small><small>${!T ? 'Trend kommer med flere økter' : T.sikker ? `${medFortegn(T.mnd)} ${enhet(s[0])} per måned, ±${tall(T.pm)}` : `Ingen sikker trend (${medFortegn(T.mnd)} ±${tall(T.pm)})`}</small>`}</div>`; }).join('');
  $('grafinfo').textContent = 'Trykk på grafen for å se et sett.'; kantdata = [S, t]; graf(S, t);
}
function graf(S, tr) {
  const svg = $('graf'), w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
  const H = Object.keys(S), a = Object.values(S).flat(), y = [...a.map(verdi), ...H.flatMap(q => tr[q] ? [tr[q].fra, tr[q].til] : [])], x0 = Math.min(...a.map(e => e.d)), x1 = Math.max(...a.map(e => e.d)), lo = Math.min(...y), hi = Math.max(...y);
  const s = [1, 2, 5, 10, 20, 50].find(s => (hi - lo) / s <= 4) || 100, y0 = Math.max(Math.min(0, Math.floor(lo / s) * s), Math.floor(lo / s - .3) * s), y1 = Math.ceil(hi / s + .2) * s;
  const L = 32, R = w - 10, B = h - 26, U = 10, X = d => x1 === x0 ? (L + R) / 2 : L + 8 + (d - x0) / (x1 - x0) * (R - L - 8), Y = k => B - (k - y0) / (y1 - y0) * (B - U);
  let o = ''; for (let k = y0; k <= y1; k += s) o += `<line x1="${L}" x2="${w}" y1="${Y(k)}" y2="${Y(k)}" stroke="#e8eae8"/><text x="0" y="${Y(k) + 4}">${tall(k)}</text>`;
  o += x1 === x0 ? `<text x="${X(x0)}" y="${h - 4}" text-anchor="middle">${dato(x0)}</text>` : `<text x="${L + 4}" y="${h - 4}">${dato(x0)}</text><text x="${w}" y="${h - 4}" text-anchor="end">${dato(x1)}</text>`;
  punkter = [];
  for (const q of H) { const p = S[q].map(e => ({ x: X(e.d), y: Y(verdi(e)), e })), T = tr[q]; punkter.push(...p);
    if (T) o += `<line x1="${p[0].x}" y1="${Y(T.fra)}" x2="${p.at(-1).x}" y2="${Y(T.til)}" stroke="${FARGE[q]}" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" opacity=".7"/>`;
    o += `<polyline points="${p.map(c => c.x + ',' + c.y).join(' ')}" fill="none" stroke="${FARGE[q]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` + p.map((c, i) => i === p.length - 1 || p.length < 25 ? `<circle cx="${c.x}" cy="${c.y}" r="${i === p.length - 1 ? 6 : 4}" fill="${FARGE[q]}" stroke="#fff" stroke-width="2"/>` : '').join(''); }
  svg.innerHTML = o + '<circle id="pek" r="9" fill="none" stroke="#14181a" stroke-width="1.5" visibility="hidden"/>';
}
function pek(e) {
  const r = $('graf').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!punkter.length) return;
  const a = q => Math.hypot(q.x - x, (q.y - y) * .5), p = punkter.reduce((m, q) => a(q) < a(m) ? q : m), c = $('pek'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('visibility', 'visible');
  $('grafinfo').textContent = `${dato(p.e.t, true)}: ${HAND[p.e.h].toLowerCase()} ${mengde(p.e)}, ${resten(p.e)}`;
}
$('graf').addEventListener('pointerdown', pek); $('graf').addEventListener('pointermove', pek);

const MAAL = { reps: x => `${x} reps`, sett: x => `${x} sett`, tid: varighet, last: x => `${Math.round(x).toLocaleString('nb-NO')} ${FO().felt.a ? 'kg' : 'kg·s'}` };
function visVolum(l, fra, til) { volum = st.bolker(l, fra, til, FO().hender); $('volT').textContent = `Volum per ${volum.enhet}`; tegnVolum(); }
function tegnVolum(valgt = -1) {
  const svg = $('vol'), w = svg.clientWidth, h = svg.clientHeight, { b, enhet } = volum, H = FO().hender; if (!w || !b.length) return;
  const tot = b.map(q => st.sum(H, h => q[h][maal])), maks = Math.max(...tot, 1), grunn = 10 ** Math.floor(Math.log10(maks / 2)), s = maal === 'tid' ? [10, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600].find(s => maks / s <= 4) || 7200 : Math.max(1, [1, 2, 2.5, 5, 10].map(f => f * grunn).find(s => maks / s <= 4 && (!['sett', 'reps'].includes(maal) || Number.isInteger(s))) || 10 * grunn), y1 = Math.ceil(maks / s) * s;
  const merk = k => maal === 'tid' ? (k >= 120 || (k && s >= 60) ? tall(k / 60) + ' m' : k + ' s') : k >= 1000 ? tall(k / 1000) + 'k' : tall(k), L = 38, B = h - 26, U = 8, Y = k => B - k / y1 * (B - U), bw = (w - L) / b.length, bb = Math.min(24, Math.max(2, bw - 2));
  let o = ''; for (let k = 0; k <= y1 + 1e-9; k += s) o += `<line x1="${L}" x2="${w}" y1="${Y(k)}" y2="${Y(k)}" stroke="${k ? '#e8eae8' : '#c3c8c6'}"/><text x="0" y="${Y(k) + 4}">${merk(k)}</text>`;
  const topp = (x, y, H, r) => (r = Math.min(r, H, bb / 2), `M${x} ${y + H}v${-(H - r)}q0 ${-r} ${r} ${-r}h${bb - 2 * r}q${r} 0 ${r} ${r}v${H - r}z`);
  b.forEach((q, i) => { const x = L + i * bw + (bw - bb) / 2, op = valgt >= 0 && i !== valgt ? .35 : 1, hs = H.map(k => [k, B - Y(q[k][maal])]).filter(([, y]) => y > 0); let bunn = B;
    hs.forEach(([k, hh], j) => { const mr = j && hh > 3 ? 2 : 0; o += `<path opacity="${op}" fill="${FARGE[k]}" d="${topp(x, bunn - hh, hh - mr, j === hs.length - 1 ? 4 : 0)}"/>`; bunn -= hh; }); });
  const navnB = q => enhet === 'uke' ? dato(q.t) : new Date(q.t).toLocaleDateString('nb-NO', { month: 'short', year: '2-digit' });
  o += `<text x="${L}" y="${h - 4}">${navnB(b[0])}</text>${b.length > 1 ? `<text x="${w}" y="${h - 4}" text-anchor="end">${navnB(b.at(-1))}</text>` : ''}`; svg.innerHTML = o;
  const f = MAAL[maal], q = b[valgt], aktive = tot.filter(Boolean).length;
  $('volinfo').textContent = q ? `${enhet === 'uke' ? 'Uka fra ' : ''}${navnB(q)}: ${f(tot[valgt])}${H.length > 1 ? H.map(h => `, ${HAND[h].toLowerCase()} ${f(q[h][maal])}`).join('') : ''}` : `Snitt ${['sett', 'reps'].includes(maal) ? `${tall(st.sum(tot, x => x) / b.length)} ${maal}` : f(st.sum(tot, x => x) / b.length)} per ${enhet}. Trent ${aktive} av ${b.length} ${enhet === 'uke' ? 'uker' : 'måneder'}.`;
}
for (const t of ['pointerdown', 'pointermove']) $('vol').addEventListener(t, e => { if (!volum?.b.length) return; const r = $('vol').getBoundingClientRect(); tegnVolum(klem(Math.floor((e.clientX - r.left - 38) / ((r.width - 38) / volum.b.length)), 0, volum.b.length - 1)); });
$('vol').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tegnVolum(); });

function visBalanse(l) {
  if (!FO().hender.includes('V')) return; const B = FO().typer.map(({ id: k }) => { const q = l.filter(e => e.k === k), felles = q.filter(e => q.some(x => x.h !== e.h && st.gruppe(x) === st.gruppe(e))), g = st.vanligst(felles), f = h => best(q.filter(e => e.h === h && st.gruppe(e) === g)); return { k, V: f('V'), H: f('H') }; }).filter(x => x.V && x.H && (FO().ekstra || Math.min(verdi(x.V), verdi(x.H)) > 0)).map(x => ({ ...x, d: FO().ekstra ? Math.abs(verdi(x.V) - verdi(x.H)) : (Math.max(verdi(x.V), verdi(x.H)) / Math.min(verdi(x.V), verdi(x.H)) - 1) * 100, h: verdi(x.V) > verdi(x.H) ? 'V' : 'H' })), maks = Math.max(10, ...B.map(x => x.d));
  $('balanse').innerHTML = B.length ? '<div class="balhode"><span></span><span class="V prikk">Venstre</span><span class="H prikk">Høyre</span></div>' + B.map(x => { const p = x.d / maks * 32; return `<div class="bal"><span style="position:static;font-weight:500;font-size:15px">${typenavn(x.k)}</span><div class="${x.h}"><i style="width:${p}%"></i><span style="${Math.round(x.d) === 0 ? 'left:calc(50% + 8px)' : x.h === 'V' ? `right:calc(${50 + p}% + 8px)` : `left:calc(${50 + p}% + 8px)`}">${Math.round(x.d) ? FO().ekstra ? tall(x.d) + ' kg' : Math.round(x.d) + ' %' : 'Likt'}</span></div></div>`; }).join('') : `<p class="stille" style="padding-top:10px">${FO().typer.length > 1 ? `Kommer når du har trent begge hender på samme ${FO().typeNavn.toLowerCase()}.` : 'Kommer når du har trent begge armer.'}</p>`;
}
function visKalender(na) {
  const UKER = 26, forst = new Date(st.ukeStart(na)); forst.setDate(forst.getDate() - 7 * (UKER - 1)); const n = new Map(); for (const e of logg) { const d = iso(e.t); n.set(d, (n.get(d) || 0) + 1); }
  const F = ['#eceeec', '#b9c0c3', '#7c868b', '#454e53', '#14181a'], trinn = x => !x ? 0 : x <= 4 ? 1 : x <= 8 ? 2 : x <= 14 ? 3 : 4, c = 13, X = 22; let o = '', mnd = -1, dager = 0, d = new Date(forst);
  for (let u = 0; u < UKER; u++) for (let i = 0; i < 7; i++, d.setDate(d.getDate() + 1)) { if (d > na) break; const k = iso(d), x = n.get(k) || 0; if (x) dager++; if (!i && d.getMonth() !== mnd) { if (d.getDate() <= 7 || mnd < 0) o += u < UKER - 1 && !(mnd < 0 && d.getDate() > 20) ? `<text x="${X + u * c}" y="8">${d.toLocaleDateString('nb-NO', { month: 'short' }).replace('.', '')}</text>` : ''; mnd = d.getMonth(); } o += `<rect data-d="${k}" x="${X + u * c}" y="${14 + i * c}" width="11" height="11" rx="2.5" fill="${F[trinn(x)]}"/>`; }
  for (const [i, t] of [[0, 'ma'], [2, 'on'], [4, 'fr']]) o += `<text x="0" y="${23 + i * c}">${t}</text>`;
  $('kal').innerHTML = `<svg viewBox="0 0 ${X + UKER * c} ${14 + 7 * c}" role="img" aria-label="Treningsdager siste ${UKER} uker">${o}</svg>`; $('kalT').textContent = `${dager} ${dager === 1 ? 'dag' : 'dager'} siste halvår. Mørkere rute betyr flere sett.`; $('kalinfo').textContent = '';
}
$('kal').addEventListener('click', e => { const k = e.target.dataset?.d; if (!k) return; const l = okter().get(k); $('kalinfo').innerHTML = `${dato(fraIso(k), true)}: ${l ? `${l.length} sett. <a href="#okt-${k}">Se økta</a>` : 'ingen trening'}`; });
function visRekorder() {
  const R = slaatt(), u = logg.filter(e => hvilken(e) === fo && R.has(e.id)).map(e => ({ e, o: opp(e, R.get(e.id)) }));
  $('reklist').innerHTML = u.reverse().slice(0, 8).map(({ e, o }) => `<button class="rekrad ${e.h}" data-d="${iso(e.t)}"><span><span class="prikk">${ov.fulltNavn(e)}</span><small>${e.h === 'B' ? '' : HAND[e.h] + ', '}${dato(e.t)}</small></span><span class="stille">+${o}</span><b>${mengde(e)}${e.a && e.kg ? ` × ${e.a}` : ''}</b></button>`).join('') || '<p class="stille" style="padding-top:10px">Første rekord kommer når du slår et tidligere sett.</p>';
}
paa('reklist', d => location.hash = 'okt-' + d.d);
$('csv').onclick = () => { // semikolon og komma, slik norsk Excel vil ha det
  const k = n => String(n).replace('.', ','), r = [['Dato', 'Klokkeslett', 'Kant mm', 'Type', 'Hånd', 'Kilo i fingrene', 'Sekunder', 'Runder', 'Grep', 'Program', 'Utveksling', 'Belastning', 'Øvelse', 'Repetisjoner'], ...logg.map(e => [iso(e.t), new Date(e.t).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' }), ov.typen(e).mm ?? '', ov.typen(e).flate ?? ov.typen(e).navn, HAND[e.h], k(e.kg ?? ''), k(e.s ?? ''), e.n || 1, e.g ? GREP[e.g][0] : '', okt(e.p)?.navn || '', e.r, k(Math.round(st.last(e) * 10) / 10), ov.ovelse(e).navn, e.a ?? ''])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + r.map(x => x.join(';')).join('\r\n')], { type: 'text/csv' })); a.download = `grep-${iso(Date.now())}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
{ let b = 0; new ResizeObserver(([e]) => { if (Math.abs(e.contentRect.width - b) > 1) { b = e.contentRect.width; if (side === 'fremgang' && b) { if (kantdata) graf(...kantdata); if (volum) tegnVolum(); } } }).observe($('dash')); }

const SIDER = ['tren', 'program', 'plan', 'les', 'fremgang', 'logg', 'okt', 'mer'];
let under = '';
function visSide(anim) {
  const gjor = () => { const o = location.hash.match(/^#okt-(\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))$/); if (o) oktDag = o[1]; const u = location.hash.match(/^#(program|laer)-([a-z]+)$/); if (u) under = u[2]; side = o ? 'okt' : u ? (u[1] === 'laer' ? 'les' : 'plan') : ['tren', 'program', 'fremgang', 'logg', 'mer'].find(x => '#' + x === location.hash) || 'tren'; for (const x of SIDER) { $('v-' + x).hidden = x !== side; document.querySelector(`.faner [data-v=${x}]`)?.setAttribute('aria-selected', x === side || (x === 'logg' && side === 'okt') || (x === 'program' && (side === 'plan' || side === 'les'))); } scrollTo(0, 0); oppdater(); if (side === 'tren') { settVekt(v.vis); midtstill('kanter'); } if (side === 'fremgang') midtstill('kanter2'); if (side === 'mer') visMer(); if (side === 'program') program.vis(); if (side === 'plan') { program.visPlan(under); $('startrad').hidden = under === 'pleie'; } if (side === 'les') program.visArtikkel(under); };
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

/* ---------- Program ---------- */
const program = lagProgram({ $, tall, les, navn, HAND, FARGE, KANTER, v, pip, rist, rekorder, iso, oppdater: () => { oppdater(); if (side === 'program') program.vis(); }, logg: () => logg, blokk: () => blokk, stoppPause: () => stoppPause(), lagreValg: () => lager.data && lager.valg({ ...v }),
  lydPaa: () => { try { lyd ??= new (window.AudioContext || window.webkitAudioContext)(); lyd.resume(); } catch {} },
  vaken: async paa => { if (!paa) return slippVakt(); try { vakt = await navigator.wakeLock?.request('screen'); } catch {} },
  tider, angre: (tekst, ider) => toast(tekst, () => { for (const id of ider) lager.slett(id); hentSett(); oppdater(); }),
  loggfor: e => { const n = { id: nyId(), t: Date.now(), ...e }; lager.sett(n); hentSett(); return n.id; } });

/* ---------- Endre sett ---------- */
let red = null;
const aapneRed = d => { red = logg.find(e => e.id === d.id); if (!red) return; const O = ov.ovelse(red), F = O.felt;
  $('rk').innerHTML = O.typer.map(t => `<option value="${t.id}">${t.navn || O.navn}</option>`).join(''); $('rh').innerHTML = O.hender.map(h => `<option value="${h}">${HAND[h]}</option>`).join(''); $('rkT').textContent = O.typeNavn; $('rkgT').textContent = O.kgNavn || 'Kilo'; $('rkL').hidden = O.typer.length < 2; $('rhL').hidden = O.hender.length < 2;
  for (const [f, id] of [['kg', 'rkg'], ['s', 'rs'], ['a', 'ra']]) { $(id).closest('label').hidden = !F[f]; $(id).required = !!F[f]; $(id).value = F[f] ? tall(red[f]) : ''; }
  $('rk').value = red.k; $('rh').value = red.h; $('rd').value = iso(red.t); $('redF').hidden = true; $('rediger').showModal(); };
paa('idag', d => { if (d.id) aapneRed(d); }); $('lukkRed').onclick = () => $('rediger').close();
$('redskjema').onsubmit = e => {
  e.preventDefault(); const [y, m, d] = $('rd').value.split('-').map(Number), t = new Date(red.t); t.setFullYear(y, m - 1, d);
  const n = rens({ ...red, k: $('rk').value, h: $('rh').value, kg: les($('rkg').value), s: les($('rs').value), a: les($('ra').value), t: t.getTime() }), g = lager.data.sett[red.id];
  if (!n) { $('redF').textContent = 'Sjekk tallene. Minst ett av dem er tomt eller utenfor det som er mulig.'; $('redF').hidden = false; return; }
  $('rediger').close(); lagre(n); toast('Settet er endret.', () => lagre(g));
};
$('slett').onclick = () => { const g = lager.data.sett[red.id]; $('rediger').close(); fjern(g); toast('Settet er slettet.', () => lagre(g)); };

/* ---------- Mer ---------- */
function visMer() {
  visLagring(lager.status, lager.tekst); $('token').placeholder = lager.token ? 'Tokenet er lagret. Lim inn et nytt for å bytte.' : 'github_pat_...'; $('husk2').checked = lager.husket; for (const r of alleI('.repo')) r.textContent = lager.repo;
  $('husktekst').textContent = lager.husket ? 'Alle som kan åpne telefonen din kan se loggen.' : 'Appen låser seg etter 15 minutter uten bruk.';
  $('bildetekst').textContent = lager.data.bilder ? 'Modellen bruker bildene av din blokk. De ligger kryptert i repoet.' : 'Modellen bruker nøytrale materialer. Med bildenøkkelen viser den bildene av din blokk.'; $('synkNaa').disabled = !lager.token;
}
$('tokenskjema').onsubmit = async e => { e.preventDefault(); const t = $('token').value.trim(); if (!t) return $('token').focus(); $('token').value = ''; if (DEMO) return; await lager.settToken(t); visMer(); toast(lager.status === 'synket' ? 'Token er på plass, og alt er lagret.' : 'Tokenet virket ikke. Se meldingen over.'); };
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
$('kopier').onclick = async () => { $('dtxt').value = JSON.stringify(Object.values(lager.data.sett)); try { await navigator.clipboard.writeText($('dtxt').value); toast('Loggen er kopiert.'); } catch { $('dtxt').select(); toast('Marker teksten og kopier den selv.'); } };
$('hent').onclick = () => { try { const har = new Set(logg.map(e => e.id)), inn = JSON.parse($('dtxt').value).map(rens).filter(e => e && !har.has(e.id)); inn.forEach(e => lager.sett(e)); hentSett(); oppdater(); $('dtxt').value = ''; toast(`Hentet inn ${inn.length} sett.`); } catch { toast('Teksten er ikke en logg fra Grep.'); } };

/* ---------- 3D ---------- */
function flyttet(x, y, synlig) {
  const m = $('merke'), s = $('viser'), r = m.getBoundingClientRect(), o = s.getBoundingClientRect(); s.style.opacity = synlig ? 1 : 0; if (!synlig) return;
  const bx = r.left - o.left + 1, by = r.bottom - o.top + 8; s.firstElementChild.setAttribute('d', y < by + 6 ? `M${Math.min(x - 14, r.right - o.left + 10)} ${y}H${x}` : `M${bx} ${by}V${y}H${x}`); s.lastElementChild.setAttribute('cx', x); s.lastElementChild.setAttribute('cy', y);
}
let modul;
async function lag3D(bilder) {
  pakke = bilder; visFigur();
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
  if (Object.hasOwn(OVELSER, g.o)) v.o = g.o; if (kant(g.k)) v.k = g.k; if (HAND[g.h]) v.h = g.h; if ([1, 2, 3, 4].includes(g.r)) v.r = g.r; if (g.s > 0 && g.s <= 60) v.s = g.s; if (g.a >= 1 && g.a <= 100) v.a = Math.round(g.a); if (g.p >= 0 && g.p <= 600) v.p = g.p; if (g.vis >= 0) v.vis = klem(+g.vis, minst(), MAKS); v.live = g.live && OKTER.some(o => o.id === g.live.id) ? g.live : null; v.mine = g.mine || {};
  hentSett(); if (DEMO || g.vis == null) husk(); visSide(); aktiv(); if (!DEMO) meldOppdatert();
  const k = lenkenokkel || lager.data.bilder; lenkenokkel = null;
  try { if (k) try { await brukBilder(k); return; } catch (e) { console.warn('Bildene kunne ikke åpnes', e); } const mappe = meta('grep-bildemappe'); if (!blokk) await lag3D(mappe && (f => mappe + f)); } catch (e) { console.warn('3D er ikke tilgjengelig', e); $('blokk').style.visibility = 'hidden'; }
}
async function laasApp() { program.stopp(); v.live = null; stoppPause(); if (heng) lukkHeng(); for (const d of alleI('dialog[open]')) d.close(); $('toast').hidden = true; await lager.laasIgjen(); logg = []; for (const i of ['idag', 'liste', 'oktI', 'pOkter', 'planI', 'ferdigI', 'nokkel', 'endring', 'fremgang', 'graf', 'vol', 'balanse', 'kal', 'reklist']) $(i).innerHTML = ''; $('dtxt').value = ''; visPort('laast'); }
let sisteAktiv = Date.now(); function aktiv() { sisteAktiv = Date.now(); }
for (const t of ['pointerdown', 'keydown']) addEventListener(t, aktiv, true);
const sjekkLaas = () => { if (lager.data && !DEMO && !lager.husket && !heng && !pause && !program.aktiv() && Date.now() - sisteAktiv > LAAS_ETTER) laasApp(); };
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

/* ---------- Oppdatering ---------- */
// Ikonet på hjemskjermen hentes ofte fram fra minnet uten å lastes på nytt. Derfor spør appen selv etter ny versjon
const VERSJON = 16, DATO = '1. januar 2027'; $('versjon').textContent = `Versjon ${VERSJON}, ${DATO}`;
// Sier fra én gang etter en oppdatering
function meldOppdatert() { try { const f = localStorage.getItem('grep.versjon'); localStorage.setItem('grep.versjon', VERSJON); if (f !== String(VERSJON) && (f || Object.keys(lager.data.sett).length)) toast(`Oppdatert til versjon ${VERSJON}.`); } catch {} }
let reg = null, nyKlar = false, forste = false; // forste: første installasjon er ferdig
const opptatt = () => heng || pause || program.aktiv() || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
async function lastNy() { try { if (lager.data) await lager.lagreLokalt(); } catch {} location.reload(); }
// Oppdaterer av seg selv når det ikke forstyrrer. Må du ha passordet på nytt, spør den først
function visNy() { if (!nyKlar) return; if ((!lager.data || lager.husket) && !opptatt()) return lastNy(); $('nyversjon').hidden = false; }
$('nyversjon').onclick = lastNy;
const sjekkNy = () => reg?.update().catch(() => {});
if ((paaGithub || location.search === '?sw') && navigator.serviceWorker) {
  const hadde = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadde || forste) { nyKlar = true; visNy(); } else forste = true; });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; sjekkNy(); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { sjekkNy(); visNy(); } }); addEventListener('pageshow', e => { if (e.persisted) sjekkNy(); }); setInterval(sjekkNy, 15 * 60e3);
}
$('sjekkNy').onclick = async () => { const b = $('sjekkNy'); if (nyKlar) return lastNy(); if (!reg) return toast('Oppdatering virker bare på den ekte siden.'); b.disabled = true; try { const r = await reg.update(); await new Promise(f => setTimeout(f, 2500)); toast(r.installing || r.waiting || nyKlar ? 'Ny versjon hentes. Den åpner straks.' : 'Du har nyeste versjon.'); } catch { toast('Får ikke sjekket nå. Er du på nett?'); } finally { b.disabled = false; } };
