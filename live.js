// Program-siden og liveøkta: velg økt, still inn, og følg den fase for fase.
import { GREP, METODER, OKTER, PLEIE, okt, antall, blokkstatus, deler, forslag, lagFaser, holdlengde, varighet } from './program.js';
import * as laer from './laer.js';

export function lagProgram(A) { // A: det programmet låner av app.js
  const { $, tall, les, navn, HAND, FARGE, KANTER } = A, stor = s => s[0].toUpperCase() + s.slice(1), min = s => `${Math.max(1, Math.round(s / 60))} min`, klokke = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
  const PIL = '<svg viewBox="0 0 10 16"><path d="M2 1l6 7-6 7"/></svg>';
  let valgt = null, oppsett = null, fane = 'okter';

  /* ---------- Oversikt ---------- */
  function vis() {
    for (const b of $('pfane').children) b.setAttribute('aria-pressed', b.dataset.f === fane); $('pOkter').hidden = fane !== 'okter'; $('pLaer').hidden = fane !== 'laer';
    if (fane === 'laer') return $('pLaer').innerHTML = `<p class="stille" style="margin-bottom:8px">Korte leseøkter til pausene. Trykk og dra i figurene der du kan.</p>${laer.liste()}<p class="stille smaa">Bygger på Beastmaking av Ned Feehally, gjenfortalt og tilpasset løfteblokk. Boka går mye dypere, særlig om boardtrening, smidighet og kjerne.</p>`;
    const logg = A.logg(), b = blokkstatus(logg), n = okt(b.neste), l = A.v.live, kan = l && Date.now() - l.tid < 3 * 36e5;
    $('pOkter').innerHTML = `${kan ? `<button class="fortsett" id="fortsett"><span><strong>Fortsett ${okt(l.id).navn.toLowerCase()}</strong><small>Du var i gang for ${min((Date.now() - l.tid) / 1000)} siden</small></span>${PIL}</button>` : ''}
      <button class="neste" data-o="${n.id}"><small>Neste i ${b.navn.toLowerCase()}</small><strong>${n.navn}</strong><span>${n.kort}</span><span class="prikker" aria-hidden="true">${Array.from({ length: b.mal }, (_, i) => `<i class="${i < b.gjort ? 'gjort' : ''}"></i>`).join('')}</span><small>${b.gjort} av ${b.mal} økter i blokka</small></button>
      <p class="stille smaa">To økter i uka holder. Etter ti økter bytter programmet fokus, så fingrene får noe nytt å svare på.</p>
      ${[...new Set(OKTER.map(o => o.gruppe))].map(G => `<h3 class="gruppe">${G}</h3>${OKTER.filter(o => o.gruppe === G).map(o => { const a = antall(logg, o.id), m = min(varighet(lagFaser(o, deler(o), true))); return `<button class="lkort" data-o="${o.id}"><span><strong>${o.navn}</strong><small>${o.kort}</small><small class="meta">${m}${a ? `, gjort ${a} ${a === 1 ? 'gang' : 'ganger'}` : ''}</small></span>${PIL}</button>`; }).join('')}`).join('')}
      <button class="lkort" data-o="pleie"><span><strong>Håndpleie</strong><small>Fem øvelser for friske hender, uten blokk</small></span>${PIL}</button>`;
  }
  $('pfane').onclick = e => { const f = e.target.closest('button')?.dataset.f; if (f) { fane = f; vis(); } };
  $('v-program').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'fortsett') fortsett(); else if (b.dataset.o) location.hash = 'program-' + b.dataset.o; else if (b.dataset.a) location.hash = 'laer-' + b.dataset.a; });
  $('v-les').addEventListener('click', e => { const a = e.target.closest('.lkort')?.dataset.a; if (a) location.hash = 'laer-' + a; });
  $('lesTilbake').onclick = () => { fane = 'laer'; location.hash = 'program'; }; $('plTilbake').onclick = () => { fane = 'okter'; location.hash = 'program'; };
  const visArtikkel = id => { if (!laer.vis(id, $('lesI'))) location.hash = 'program'; };

  /* ---------- Én økt ---------- */
  // Trener du mest på steinen, bruker øktene den i stedet for 20 mm tre
  const kantFor = k => { const n = q => A.logg().filter(e => e.k === q).length; return k === '20t' && n('20s') > n('20t') ? '20s' : k; };
  const medVekt = x => { const f = forslag(A.logg(), x.m, x.k, x.g); return { ...x, kg: f.kg, grunn: f.grunn }; };
  const lagOppsett = (o, lengde) => ({ varm: true, lengde, ex: deler(o, lengde).map(x => medVekt({ ...x, k: kantFor(x.k) })) });
  const huskOppsett = () => { const h = A.v.mine ||= {}; if (oppsett.endret) h[valgt] = { varm: oppsett.varm, ex: oppsett.ex.map(({ m, k, g, reps }) => ({ m, k, g, reps })) }; A.lagreValg(); };
  const gyldig = x => METODER[x.m] && GREP[x.g] && KANTER.some(([k]) => k === x.k) && x.reps >= 1 && x.reps <= 8;
  function visPlan(id) {
    if (id === 'pleie') { $('planI').innerHTML = `<h2>Håndpleie</h2><p class="ingress">Gjør dem på hviledager, eller mens kaffen trekker. Ingenting skal gjøre vondt.</p><ol class="pleie">${PLEIE.map(([n, t, r]) => `<li><strong>${n}</strong><p>${t}</p><small>${r}</small></li>`).join('')}</ol>`; return; }
    const o = okt(id); if (!o) return location.hash = 'program';
    if (valgt !== id || !oppsett) { valgt = id; const h = A.v.mine?.[id]; oppsett = h?.ex?.length && h.ex.every(gyldig) ? { varm: h.varm !== false, endret: true, ex: h.ex.map(medVekt) } : lagOppsett(o, 'vanlig'); }
    $('planI').innerHTML = `<h2>${o.navn}</h2><p class="ingress">${o.om}</p><dl class="fakta"><div><dt>Trener</dt><dd>${o.for}</dd></div><div><dt>Skal kjennes</dt><dd>${o.kjenn}</dd></div><div><dt>Pass på</dt><dd>${o.pass}</dd></div></dl>
      <div class="pille" style="margin-top:22px"><span>Lengde</span><div id="pLengde" role="group" aria-label="Lengde"><button data-l="kort">Kort</button><button data-l="vanlig">Vanlig</button><button data-l="lang">Lang</button></div></div><div id="planR"></div><label class="kryss" style="margin-top:14px"><input type="checkbox" id="pVarm" ${oppsett.varm ? 'checked' : ''}><span>Varm opp med lettere vekt først</span></label><p class="stille smaa" id="planS"></p>`; visRader();
    $('pVarm').onchange = e => { oppsett.varm = e.target.checked; visRader(); };
    $('pLengde').onclick = e => { const l = e.target.closest('button')?.dataset.l; if (!l) return; if (A.v.mine) delete A.v.mine[valgt]; oppsett = { ...lagOppsett(okt(valgt), l), varm: oppsett.varm }; A.lagreValg(); visRader(); };
  }
  function visRader() {
    const o = okt(valgt), r = A.v.r; for (const b of $('pLengde').children) b.setAttribute('aria-pressed', !oppsett.endret && b.dataset.l === oppsett.lengde);
    $('planR').innerHTML = (oppsett.endret ? '<p class="stille smaa" style="margin:12px 0 0">Ditt eget oppsett. Velg en lengde over for å gå tilbake.</p>' : '') + oppsett.ex.map((e, i) => { const M = METODER[e.m]; return `<div class="exrad" data-i="${i}"><div class="exh"><select data-f="k" aria-label="Kant">${KANTER.map(([k]) => `<option value="${k}" ${k === e.k ? 'selected' : ''}>${navn(k)}</option>`).join('')}</select>${e.k === 'knip' ? '' : `<select data-f="g" aria-label="Grep">${Object.entries(GREP).filter(([g]) => g !== 'k').map(([g, [n]]) => `<option value="${g}" ${g === e.g ? 'selected' : ''}>${n}</option>`).join('')}</select>`}${oppsett.ex.length > 1 ? '<button data-f="bort" aria-label="Fjern delen">Fjern</button>' : ''}</div>
      <div class="exm"><select data-f="m" aria-label="Metode">${Object.entries(METODER).map(([m, q]) => `<option value="${m}" ${m === e.m ? 'selected' : ''}>${q.navn}, ${q.runder ? `${q.runder} × ${q.sek} s` : `${q.sek} s`}</option>`).join('')}</select></div>
      <div class="exv"><div class="stepp"><button data-f="kg-" aria-label="Mindre vekt">−</button><span><b>${tall(e.kg * r)}</b> kg${r > 1 ? ' på apparatet' : ''}</span><button data-f="kg+" aria-label="Mer vekt">+</button></div><div class="stepp"><button data-f="n-" aria-label="Færre">−</button><span><b>${e.reps}</b> ${M.runder ? 'sett' : 'hold'} per hånd</span><button data-f="n+" aria-label="Flere">+</button></div></div><p class="stille smaa">${GREP[e.g][1]} ${e.grunn}</p></div>`; }).join('') + (oppsett.ex.length < 6 ? '<button class="lenke" id="leggGrep">Legg til en del</button>' : '');
    const f = lagFaser(o, oppsett.ex, oppsett.varm); $('planS').textContent = 'Pausene er tilpasset hver del og starter når begge hender er ferdige.'; $('startLive').textContent = `Start økta, ${min(varighet(f))}`;
  }
  $('planI').addEventListener('change', e => { const f = e.target.dataset.f, i = e.target.closest('.exrad')?.dataset.i; if (!f || i == null) return; const x = { ...oppsett.ex[i], [f]: e.target.value }; if (x.k === 'knip') x.g = 'k'; else if (x.g === 'k') x.g = 'h'; x.reps = Math.min(x.reps, METODER[x.m].maks); oppsett.ex[i] = medVekt(x); oppsett.endret = true; visRader(); });
  $('planI').addEventListener('click', e => {
    if (e.target.id === 'leggGrep') { const s = oppsett.ex.at(-1), brukt = oppsett.ex.map(x => x.k + x.g), n = [['20t', 'h'], ['20t', 'a'], ['15f', 'h'], ['20t', 't'], ['15i', 'h'], ['10i', 'h']].map(([k, q]) => [kantFor(k), q]).find(([k, q]) => !brukt.includes(k + q)) || [s.k, s.g]; oppsett.ex.push(medVekt({ m: s.m, k: n[0], g: n[1], reps: Math.min(2, METODER[s.m].maks) })); oppsett.endret = true; return visRader(); }
    const f = e.target.closest('button')?.dataset.f, i = e.target.closest('.exrad')?.dataset.i; if (!f || i == null) return; const x = oppsett.ex[i], r = A.v.r;
    if (f === 'bort') { oppsett.ex.splice(i, 1); oppsett.endret = true; } else if (f === 'kg-') x.kg = Math.max(.5, (Math.round(x.kg * r * 2) / 2 - .5) / r); else if (f === 'kg+') x.kg = (Math.round(x.kg * r * 2) / 2 + .5) / r; else if (f === 'n-') { x.reps = Math.max(1, x.reps - 1); oppsett.endret = true; } else if (f === 'n+') { x.reps = Math.min(METODER[x.m].maks, x.reps + 1); oppsett.endret = true; } visRader();
  });

  // Logge hele økta i etterkant, uten nedtelling
  $('bareLogg').onclick = () => { const o = okt(valgt); $('rT').textContent = `Logg ${o.navn.toLowerCase()}`; $('rI').innerHTML = oppsett.ex.map(e => `<li><strong>${navn(e.k)}${e.g === "k" ? "" : `, ${GREP[e.g][0].toLowerCase()}`}</strong><span>${e.reps} ${METODER[e.m].runder ? `sett à ${METODER[e.m].runder} × ${METODER[e.m].sek} s` : `hold à ${METODER[e.m].sek} s`} per hånd, ${tall(e.kg)} kg i fingrene</span></li>`).join(''); $('rD').value = $('rD').max = A.iso(Date.now()); $('raskD').showModal(); };
  $('rA').onclick = () => $('raskD').close();
  $('raskskjema').onsubmit = e => {
    e.preventDefault(); const o = okt(valgt), dag = $('rD').value, l = oppsett.ex.flatMap(x => Array.from({ length: x.reps }, () => ['V', 'H'].map(h => ({ k: x.k, h, kg: Math.round(x.kg * 100) / 100, r: A.v.r, s: METODER[x.m].sek, ...(METODER[x.m].runder && { n: METODER[x.m].runder }), g: x.g, m: x.m, p: o.id }))).flat()); if (dag > A.iso(Date.now())) return;
    huskOppsett(); const t = A.tider(dag, l.length), ider = l.map((x, i) => A.loggfor({ ...x, t: t[i] })); $('raskD').close(); oppsett = null; location.hash = 'okt-' + dag; A.angre(`${o.navn} er logget med ${l.length} sett.`, ider);
  };

  /* ---------- Live ---------- */
  let L = null, hjem = null; // L: økta som går
  const fase = () => L.f[L.i], ex = f => L.ex[f.x], kgFor = f => Math.max(.5, Math.round(ex(f).kg * (f.del || 1) * A.v.r * 2) / 2);
  const lagre = () => { A.v.live = L && { id: L.o.id, ex: L.ex, varm: L.varm, i: L.i, tid: Date.now(), start: L.start, ider: L.ider }; A.lagreValg(); };
  function begynn(o, exer, varm, i = 0, start = Date.now(), ider = []) {
    A.lydPaa(); A.stoppPause(); $('toast').hidden = true; L = { o, ex: exer.map(e => ({ ...e })), varm, f: lagFaser(o, exer, varm), i, start, ider, pauset: false };
    $('live').hidden = false; document.body.classList.add('laast'); $('liveFerdig').hidden = true; $('liveI').hidden = false; const c = $('blokk'); hjem = c.nextSibling; $('liveBlokk').append(c); A.vaken(true);
    $('liveStrek').innerHTML = L.f.map((f, n) => f.t === 'hold' ? `<i data-n="${n}" class="${f.varm ? 'varm' : ''}"></i>` : '').join(''); gaa(i); requestAnimationFrame(tikk);
  }
  $('startLive').onclick = () => { huskOppsett(); begynn(okt(valgt), oppsett.ex, oppsett.varm); };
  const fortsett = () => { const l = A.v.live; if (!l) return; const o = okt(l.id); l.ex = l.ex.map(e => ({ m: o.deler[0].m, ...e })); const f = lagFaser(o, l.ex, l.varm), i = Math.min(l.i, f.length - 1); begynn(o, l.ex, l.varm, f[i].t === 'hold' ? i - 1 : i, l.start, l.ider); };
  function gaa(i) {
    if (i >= L.f.length) return ferdig(); L.i = i; const f = fase(); L.fra = Date.now(); L.pip = null; L.runde = -1; L.sek = f.t === 'hold' ? holdlengde(f) : f.sek; if (f.t === 'hold') { A.pip(880, 350); A.rist(80); } lagre(); tegn();
  }
  const igjen = () => L.sek - ((L.pauset || Date.now()) - L.fra) / 1000;
  function tegn() {
    const f = fase(), hold = f.t === 'hold', neste = hold ? null : f.t === 'klar' ? f : L.f[L.i + 1], m = neste || f, e = ex(m), E = $('live'); E.style.setProperty('--hand', FARGE[m.h]);
    E.className = hold ? 'paa' : ''; $('liveTittel').textContent = f.varm ? 'Oppvarming' : L.ex.length > 1 ? `${L.o.navn}, del ${f.x + 1} av ${L.ex.length}` : L.o.navn; for (const s of $('liveStrek').children) s.className = (L.f[s.dataset.n].varm ? 'varm ' : '') + (+s.dataset.n < L.i ? 'gjort' : +s.dataset.n === L.i ? 'naa' : '');
    $('liveHva').textContent = L.pauset ? 'Satt på pause' : hold ? `Hold ${HAND[f.h].toLowerCase()}` : f.t === 'hvile' ? (f.nytt ? 'Hvil, så nytt grep' : 'Hvil') : f.bytt ? `Bytt til ${HAND[f.h].toLowerCase()}` : `Gjør klar ${HAND[f.h].toLowerCase()}`;
    $('liveDet').innerHTML = `<strong>${f.t === 'hvile' ? 'Neste: ' + HAND[m.h].toLowerCase() + ', ' : ''}${navn(e.k)}</strong><span>${GREP[e.g][0]}. ${m.varm ? `Oppvarming ${m.rep} av ${m.av}, ${m.holdt} s` : `${m.runder ? 'Sett' : 'Hold'} ${m.rep} av ${m.av}, ${m.runder ? `${m.runder} runder` : `${m.holdt} s`}`}</span>`;
    $('liveKg').textContent = tall(kgFor(m)); $('liveKgE').textContent = A.v.r > 1 ? `kg, ${tall(kgFor(m) / A.v.r)} i fingrene` : 'kg'; $('liveVekt').hidden = hold; $('liveBlokk').hidden = hold;
    $('livePause').textContent = L.pauset ? 'Fortsett' : 'Pause'; $('livePause').hidden = hold; $('liveNeste').textContent = hold ? 'Jeg slapp' : f.t === 'hvile' ? 'Hopp over' : 'Start nå'; $('liveJust').hidden = f.t !== 'hvile'; if (!hold) A.blokk()?.vis(e.k, FARGE[m.h]); klokk();
  }
  function klokk() {
    const f = fase(), g = igjen(); let n = Math.max(0, Math.ceil(g)), luft = false;
    if (f.runder && f.t === 'hold') { const t = L.sek - g, per = f.holdt + f.luft, r = Math.min(f.runder - 1, Math.floor(t / per)), u = t - r * per; luft = u >= f.holdt; n = Math.max(0, Math.ceil(luft ? per - u : f.holdt - u)); if (!L.pauset && (r !== L.runde || luft !== L.luft)) { if (L.runde >= 0) A.pip(luft ? 520 : 880, luft ? 200 : 300); L.runde = r; L.luft = luft; L.pip = null; $('live').className = luft ? '' : 'paa'; $('liveHva').textContent = luft ? 'Slipp, tre sekunder' : `Hold ${HAND[f.h].toLowerCase()}, runde ${r + 1} av ${f.runder}`; } }
    $('liveTid').textContent = f.t === 'hvile' ? klokke(n) : n; $('liveTid').classList.toggle('stor', f.t === 'hold'); $('liveFyll').style.transform = `scaleX(${Math.max(0, Math.min(1, g / L.sek))})`;
    if (!L.pauset && n !== L.pip) { L.pip = n; if (n > 0 && n <= 3) A.pip(f.t === 'hold' ? 660 : 520, 80); }
  }
  function tikk() {
    if (!L || $('live').hidden || !$('liveFerdig').hidden) return; if (!L.pauset) { if (igjen() <= 0) { const f = fase(); if (f.t === 'hold') { A.pip(1175, 500); A.rist([90, 60, 90]); loggHold(f, f.holdt, f.runder); } gaa(L.i + 1); } else klokk(); } requestAnimationFrame(tikk);
  }
  function loggHold(f, s, n) { if (f.varm || s < .5) return; const e = ex(f), id = A.loggfor({ k: e.k, h: f.h, kg: kgFor(f) / A.v.r, r: A.v.r, s, ...(n > 1 && { n }), g: e.g, m: e.m, p: L.o.id }); L.ider.push(id); }
  $('liveNeste').onclick = () => {
    const f = fase(); if (L.pauset) { L.pauset = false; } if (f.t !== 'hold') return gaa(f.t === 'hvile' ? L.i + 1 : L.i + 1);
    const t = L.sek - igjen(); if (f.runder) { const per = f.holdt + f.luft, r = Math.floor(t / per), hele = r + (t - r * per >= f.holdt ? 1 : 0); if (hele > 1) loggHold(f, f.holdt, hele); else loggHold(f, hele ? f.holdt : Math.round(t * 10) / 10); } else loggHold(f, Math.round(Math.min(t, f.holdt) * 10) / 10); gaa(L.i + 1);
  };
  const settPause = p => { if (!L || !!L.pauset === p) return; if (p) L.pauset = Date.now(); else { L.fra += Date.now() - L.pauset; L.pauset = false; } tegn(); };
  $('livePause').onclick = () => settPause(!L.pauset);
  $('liveJust').onclick = e => { const s = +e.target.dataset.s; if (s) { L.sek = Math.max(1, L.sek + s); klokk(); } };
  $('liveVekt').onclick = e => { const d = +e.target.closest('button')?.dataset.d; if (!d) return; const f = fase(), m = f.t === 'hvile' ? L.f[L.i + 1] : f, x = ex(m), r = A.v.r; x.kg = Math.max(.5, (Math.round(x.kg * r * 2) / 2 + d) / r); lagre(); tegn(); };
  document.addEventListener('visibilitychange', () => { if (!L || !$('liveFerdig').hidden) return; if (document.hidden) { if (fase().t !== 'hvile') settPause(true); } else A.vaken(true); });
  function lukk() { const c = $('blokk'); hjem.before(c); $('live').hidden = true; document.body.classList.remove('laast'); A.vaken(false); L = null; oppsett = null; A.oppdater(); if (location.hash.startsWith('#program-')) { fane = 'okter'; location.hash = 'program'; } }
  $('liveLukk').onclick = () => { if (!$('liveFerdig').hidden) return lukk(); settPause(true); $('avsluttD').showModal(); };
  $('avFortsett').onclick = () => { $('avsluttD').close(); settPause(false); }; $('avSenere').onclick = () => { $('avsluttD').close(); lagre(); lukk(); }; $('avFerdig').onclick = () => { $('avsluttD').close(); L.pauset = false; ferdig(); };
  function ferdig() {
    const l = A.logg().filter(e => L.ider.includes(e.id)), rek = A.rekorder(), n = l.filter(e => rek.has(e.id)).length, s = l.reduce((a, e) => a + e.s * (e.n || 1), 0); A.v.live = null; A.lagreValg(); A.vaken(false); A.pip(880, 200); setTimeout(() => A.pip(1175, 500), 200);
    $('live').className = ''; $('liveI').hidden = true; $('liveFerdig').hidden = false; $('liveTittel').textContent = L.o.navn;
    const a = L.ex.map(e => { const q = l.filter(x => x.k === e.k && (x.g || 'h') === e.g); return q.length ? `<li><strong>${navn(e.k)}${e.g === "k" ? "" : `, ${GREP[e.g][0].toLowerCase()}`}</strong>${['V', 'H'].map(h => { const z = q.filter(x => x.h === h); return z.length ? `<span class="${h} prikk">${HAND[h]} ${z.map(x => `${tall(x.kg)} kg ${x.n ? `${x.n} × ${tall(x.s)}` : tall(x.s)} s`).join(', ')}</span>` : ''; }).join('')}</li>` : ''; }).join('');
    $('ferdigI').innerHTML = l.length ? `<h2>Ferdig</h2><div class="sum"><div><b>${l.length}</b>sett</div><div><b>${s < 120 ? Math.round(s) + ' s' : tall(s / 60) + ' min'}</b>holdt</div><div><b>${n}</b>${n === 1 ? 'rekord' : 'rekorder'}</div></div><ul class="opps">${a}</ul><p class="stille">Rist løs, og vent til i overmorgen med neste tunge økt.</p>` : '<h2>Avsluttet</h2><p class="stille">Ingen sett ble logget.</p>'; $('ferdigOkt').hidden = !l.length;
  }
  $('ferdigLukk').onclick = () => lukk(); $('ferdigOkt').onclick = () => { lukk(); location.hash = 'okt-' + A.iso(Date.now()); };
  return { vis, visPlan, visArtikkel, aktiv: () => !!L, stopp: () => { if (L) { lagre(); lukk(); } valgt = oppsett = null; } };
}
