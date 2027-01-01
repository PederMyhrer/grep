// Øvelsene Grep kjenner. Alt som er ulikt fra øvelse til øvelse står her: typer, hender, felter, mål og hva som kan sammenlignes.
//
// Et sett i loggen:
//   id, t    id og tidspunkt (ms)
//   o        øvelse. Mangler den, er det løfteblokka, så alt som er logget før gjelder uendret
//   k        type innen øvelsen, for blokka er det kanten. Id-ene må være unike på tvers av alle øvelser
//   h        V venstre, H høyre, B begge samtidig
//   kg       vekt, for blokka kilo i fingrene. Kan være null eller negativ (avlastning) hvis øvelsen tillater det
//   s, n     sekunder, og antall runder hvis settet er delt opp
//   a        antall repetisjoner
//   r        utveksling på apparatet
//   g, q, p  grep, metode og hvilken økt settet hører til
//   m        sist endret. Settes av lager.js og skal aldri brukes til noe annet
//
// Ny øvelse: legg den til i OVELSER. Logg, økter, rekorder, Fremgang, retting, eksport og synk følger med.
// Registrering på Tren og liveøkta er laget for blokka og må bygges for hver ny øvelse.
export const BLOKK = 'blokk';
export const HAND = { V: 'Venstre', H: 'Høyre', B: 'Begge' };
export const ENHET = { kg: 'kg', s: 's', a: 'reps' };

export const GREP = {
  h: ['Halv crimp', 'Omtrent 90 grader i det midterste leddet. Lillefingeren kan være rett.'],
  a: ['Åpen hånd', 'Fire fingre, lite bøy. Heng på putene, ikke klem.'],
  t: ['Fremre tre', 'Pekefinger, langfinger og ringfinger. Lillefingeren henger fri.'],
  b: ['Bakre tre', 'Langfinger, ringfinger og lillefinger. Start veldig lett, dette er uvant.'],
  f: ['Full crimp', 'Alle fingrene godt bøyd. La tommelen være, det sparer huden.'],
  k: ['Knip', 'Hele blokka mellom tommelen og fingrene. Klem, ikke heng.'],
};

const kant = (id, mm, flate) => ({ id, mm, flate, navn: `${mm} mm ${flate}`, kort: `${mm} ${flate}` });
export const OVELSER = {
  blokk: {
    navn: 'Løfteblokk', typeNavn: 'Kant', kgNavn: 'Kilo i fingrene', hender: ['V', 'H'],
    typer: [kant('20s', 20, 'stein'), kant('20t', 20, 'tre'), kant('15f', 15, 'flat'), kant('15i', 15, 'incut'), kant('10f', 10, 'flat'), kant('10i', 10, 'incut'), kant('6f', 6, 'flat'), kant('6i', 6, 'incut'), kant('knip', 35, 'knip')],
    felt: { kg: [.01, 500], s: [.1, 3600] }, // påkrevde tall med minste og største verdi
    maal: 'kg', // tallet som skal øke, og som rekorder og kurver følger
    grep: GREP,
    // Bare sett i samme klasse sammenlignes. Tom klasse teller ikke som måling
    klasser: { kort: 'Korte, 5 til 12 s', lang: 'Lange, 13 til 29 s', sene: 'Senehold, 30 s og opp', rep: 'Repeaters' },
    klasse: e => e.n > 1 ? 'rep' : e.s < 5 ? '' : e.s <= 12.5 ? 'kort' : e.s < 30 ? 'lang' : 'sene',
  },
  // Henger i stanga med én arm og holder vekta i den andre hånda. h er armen som henger, og 0 kg er heng uten ekstra vekt
  heng: {
    navn: 'Enarmsheng', typeNavn: 'Arm', kgNavn: 'Ekstra vekt i kilo', hender: ['V', 'H'], typer: [{ id: 'heng', navn: '' }],
    felt: { kg: [0, 200], s: [.1, 3600] }, maal: 'kg', ekstra: true, figur: kg => ({ boks: [930, 1350], bilder: [kg ? 'hb.webp' : 'ha.webp'], skive: kg ? [[312, 1052, 44]] : null }), // ekstra: kilo kommer oppå kroppsvekta, så prosent ville overdrevet
    klasser: { kort: 'Korte, 5 til 12 s', lang: 'Lange, 13 til 29 s', sene: '30 s og opp' },
    klasse: e => e.s < 5 ? '' : e.s <= 12.5 ? 'kort' : e.s < 30 ? 'lang' : 'sene',
  },
  // To mål på én gang: hvor mange reps og hvor mye ekstra vekt. Uten vekt følges repsene, med vekt følges kiloene for omtrent like mange reps
  pull: {
    navn: 'Pullups', typeNavn: 'Type', kgNavn: 'Ekstra vekt i kilo', hender: ['B'], typer: [{ id: 'pull', navn: '' }],
    felt: { kg: [0, 200], a: [1, 100] }, maal: e => e.kg > 0 ? 'kg' : 'a', toMaal: true, ekstra: true, figur: kg => ({ boks: [1060, 1990], bilder: [0, 1, 2].map(i => `p${kg ? 'b' : 'a'}${i}.webp`), skive: kg ? [[544, 1452, 54], [522, 1338, 54], [530, 1137, 54]] : null }), // tre posisjoner, nederst til øverst
    klasser: { uten: 'Uten vekt', r3: 'Med vekt, 1 til 3 reps', r6: 'Med vekt, 4 til 6 reps', r10: 'Med vekt, 7 til 10 reps', r11: 'Med vekt, 11 reps og opp' },
    klasse: e => !e.kg ? 'uten' : e.a <= 3 ? 'r3' : e.a <= 6 ? 'r6' : e.a <= 10 ? 'r10' : 'r11',
  },
};

export const hvilken = e => e.o || BLOKK;
export const ovelse = e => OVELSER[hvilken(e)];
export const typen = e => ovelse(e).typer.find(t => t.id === e.k);
export const maalet = e => { const m = ovelse(e).maal; return typeof m === 'function' ? m(e) : m; };
export const verdi = e => e[maalet(e)];
export const enhet = e => ENHET[maalet(e)];
// «20 mm stein» for blokka. Andre øvelser får med navnet sitt foran
export const fulltNavn = e => { const o = ovelse(e), t = typen(e).navn; return hvilken(e) === BLOKK ? t : t ? `${o.navn}, ${t}` : o.navn; };
export const kortNavn = e => hvilken(e) === BLOKK ? typen(e).kort : fulltNavn(e);

// Slipper bare gjennom gyldige sett. Sett fra en nyere versjon av appen blir liggende urørt i loggen, men vises ikke
export function rens(e, nyId) {
  const t = +e?.t, O = e && Object.hasOwn(OVELSER, hvilken(e)) && ovelse(e); if (!O || !typen(e) || !O.hender.includes(e.h) || !(t > 0 && t < 8e15)) return null;
  const ut = { id: /^[a-z0-9]{4,24}$/i.test(e.id) ? e.id : nyId(), ...(hvilken(e) !== BLOKK && { o: e.o }), k: e.k, h: e.h }, rund = { kg: 100, s: 10, a: 1 };
  for (const [f, [min, maks]] of Object.entries(O.felt)) { const x = e[f] === '' || e[f] == null ? NaN : Math.round(e[f] * rund[f]) / rund[f]; if (!(x >= min && x <= maks)) return null; ut[f] = x; }
  const kode = x => typeof x === 'string' && /^[a-z0-9]{2,12}$/.test(x);
  return { ...ut, r: +e.r || 1, t, ...(e.n > 1 && e.n <= 20 && { n: Math.round(e.n) }), ...(O.grep && Object.hasOwn(O.grep, e.g) && { g: e.g }), ...(kode(e.q) && { q: e.q }), ...(kode(e.p) && { p: e.p }) };
}
