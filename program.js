// Øktene, forslag til belastning og oppskriften på hva som skjer i hvilken rekkefølge.
// Metodene følger prinsippene i Beastmaking av Ned Feehally, skrevet om og tilpasset løfteblokk.
import { klasse } from './statistikk.js';

export const GREP = {
  h: ['Halv crimp', 'Omtrent 90 grader i det midterste leddet. Lillefingeren kan være rett.'],
  a: ['Åpen hånd', 'Fire fingre, lite bøy. Heng på putene, ikke klem.'],
  t: ['Fremre tre', 'Pekefinger, langfinger og ringfinger. Lillefingeren henger fri.'],
  b: ['Bakre tre', 'Langfinger, ringfinger og lillefinger. Start veldig lett, dette er uvant.'],
  f: ['Full crimp', 'Alle fingrene godt bøyd. La tommelen være, det sparer huden.'],
  k: ['Knip', 'Hele blokka mellom tommelen og fingrene. Klem, ikke heng.'],
};
// Måter å holde på. sek: holdetid, hvile: sekunder etter at begge hender er ferdige, del: andel av tyngste korte hold
export const METODER = {
  kort: { navn: 'Kort og tungt', sek: 10, maks: 5, hvile: 150, del: .9 },
  lang: { navn: 'Langt', sek: 20, maks: 5, hvile: 180, del: .72 },
  sene: { navn: 'Senehold', sek: 45, maks: 4, hvile: 240, del: .5 },
  rep: { navn: 'Repeaters', sek: 7, av: 3, runder: 6, maks: 3, hvile: 180, del: .58 },
  rep4: { navn: 'Korte repeaters', sek: 7, av: 3, runder: 4, maks: 8, hvile: 75, del: .62 },
  vekk: { navn: 'Vekk fingrene', sek: 8, maks: 4, hvile: 120, del: .9 },
  crimp: { navn: 'Lett og kontrollert', sek: 10, maks: 5, hvile: 90, del: .65 },
  lett: { navn: 'Lett', sek: 30, maks: 4, hvile: 60, del: .35 },
};
const LETTERE = { f: .6, t: .75, b: .55 }; // grep som skal starte lettere enn halv crimp

const d = (m, k, g, reps) => ({ m, k, g, reps });
// deler: det viktigste først. Kort utgave tar de første delene, lang utgave legger på ett hold per del
export const OKTER = [
  { id: 'rep', gruppe: 'Grunnøkter', teller: true, navn: 'Repeaters', kort: '7 sekunder på, 3 av, på tre grep', for: 'Styrke som varer', deler: [d('rep', '20t', 'h', 2), d('rep', '20t', 'a', 2), d('rep', '15f', 'h', 1)],
    om: 'Mange korte hold med nesten ingen pause. Hvert hold er lett nok til å være snilt, men til sammen blir det tungt. Et fint sted å starte.', kjenn: 'De to siste rundene skal være en kamp, og den sjette skal så vidt gå.', pass: 'Formen ryker når du blir sliten. Åpner fingrene seg, er settet ferdig, selv om du kunne holdt.' },
  { id: 'lang', gruppe: 'Grunnøkter', teller: true, navn: 'Lange hold', kort: '20 sekunder, tungt, på tre kanter', for: 'Muskler og varig styrke', deler: [d('lang', '20t', 'h', 3), d('lang', '20t', 'a', 2), d('lang', '15i', 'h', 2)],
    om: 'Bygger muskel i underarmen. Fremgangen kommer saktere enn med korte hold, men sitter lenger.', kjenn: '20 sekunder skal være omtrent det du klarer.', pass: 'Du blir mer sliten av disse enn du tror. Legg dem ikke rett før en hard buldreøkt.' },
  { id: 'kort', gruppe: 'Grunnøkter', teller: true, topp: true, navn: 'Korte makshold', kort: '5 til 12 sekunder, så tungt du kan', for: 'Maks styrke', deler: [d('kort', '20t', 'h', 3), d('kort', '15f', 'h', 3), d('kort', '20t', 'a', 2)],
    om: 'Lærer musklene å bruke mer av kraften de allerede har. Få løft, lange pauser og full innsats.', kjenn: 'Du skal slippe et sted mellom 5 og 12 sekunder. Klarer du hele tiden lett, legg på.', pass: 'Ikke kutt pausene. Da trener du utholdenhet i stedet for maks.' },
  { id: 'sene', gruppe: 'Grunnøkter', teller: true, navn: 'Senehold', kort: '30 til 45 sekunder, moderat', for: 'Sener og bindevev', deler: [d('sene', '20t', 'h', 3), d('sene', '20t', 'a', 2)],
    om: 'Lange hold med mindre vekt. Tanken er stivere sener, som gjør at du griper raskere, og bindevev som tåler mer.', kjenn: 'Det skal begynne å svikte rundt 45 sekunder.', pass: 'Kjennes lett i starten. Ikke legg på før hele holdet er rolig.' },

  { id: 'rundt', gruppe: 'Flere grep og kanter', teller: true, navn: 'Alle grepene', kort: 'Fem grep, to hold på hvert', for: 'Allsidige fingre', deler: [d('kort', '20t', 'h', 2), d('kort', '20t', 'a', 2), d('kort', '20t', 't', 2), d('kort', '15f', 'h', 2), d('kort', 'knip', 'k', 2)],
    om: 'En runde innom det meste blokka kan by på. Fin for å finne ut hva du er god på, og hva du unngår.', kjenn: 'Tungt på hvert hold, men aldri utmattet.', pass: 'Legg merke til grepet du gruer deg til. Det er ofte det du bør trene mest.' },
  { id: 'stige', gruppe: 'Flere grep og kanter', teller: true, topp: true, navn: 'Kantstigen', kort: '20, 15 og 10 mm, tungt på hver', for: 'Styrke på små tak', deler: [d('kort', '20t', 'h', 2), d('kort', '15f', 'h', 2), d('kort', '10i', 'h', 2), d('kort', '10f', 'h', 1)],
    om: 'Start på den største kanten og gå nedover mens du tar av vekt. Da får du både tung last og følelsen av små tak i samme økt.', kjenn: 'Like hardt på alle trinnene, selv om kiloene synker.', pass: 'Under 15 mm er det huden som bestemmer. Svir det, hopp over siste trinn.' },
  { id: 'bland', gruppe: 'Flere grep og kanter', teller: true, topp: true, navn: 'Tungt, langt, mange', kort: 'Tre metoder i samme økt', for: 'Maks, muskel og utholdenhet', deler: [d('kort', '20t', 'h', 3), d('lang', '20t', 'a', 2), d('rep', '15f', 'h', 1)],
    om: 'Det tyngste først, mens du er fersk. Så lange hold, og til slutt en runde repeaters for å tømme fingrene.', kjenn: 'Hver del skal kjennes som en egen type slitenhet.', pass: 'Er du tom etter de lange holdene, dropp repeaterne.' },
  { id: 'seks', gruppe: 'Flere grep og kanter', teller: true, navn: 'Seks korte runder', kort: 'Fire ganger 7 på og 3 av, seks sett', for: 'Kraft når du er sliten', deler: [d('rep4', '20t', 'h', 4), d('rep4', '15f', 'h', 2)],
    om: 'Etter en av favorittøktene til Alex Megos: korte repeaters med kort pause og mange sett. Han gjør alle på samme kant, her er den delt på to.', kjenn: 'De første to settene er greie. De siste to er det ikke.', pass: 'Dette er en hard økt. Ta den når du er uthvilt, og ikke dagen før buldring.' },
  { id: 'knip', gruppe: 'Flere grep og kanter', navn: 'Knip', kort: 'Tommelen må også jobbe', for: 'Tommel og hånd', deler: [d('kort', 'knip', 'k', 3), d('lang', 'knip', 'k', 2)],
    om: 'La vekta henge under blokka, og klem om hele kroppen på den. Den er 35 mm bred, altså et smalt knip.', kjenn: 'Tommelen skal gi seg først.', pass: 'Ikke la fingrene krype inn i lommene. Da er det ikke knip lenger.' },
  { id: 'grupper', gruppe: 'Flere grep og kanter', navn: 'Tre og tre fingre', kort: 'Fremre og bakre tre, lett', for: 'Svake fingre og håndmuskler', deler: [d('crimp', '20t', 't', 3), d('crimp', '20t', 'b', 3)],
    om: 'Fingrene er vant til å jobbe som et lag på fire. Tar du bort én, må de andre og småmusklene i hånda gjøre mer. Å løfte er den tryggeste måten å gjøre det på.', kjenn: 'Rolig og kontrollert. Dette er ikke stedet for rekorder.', pass: 'For deg som har trent fingre en stund. Kjenner du noe i håndflata, stopp for i dag.' },

  { id: 'klar', gruppe: 'Lett og nyttig', topp: true, navn: 'Klar for buldring', kort: 'Oppvarming og tre tunge hold', for: 'Før veggen', deler: [d('vekk', '20t', 'h', 3)],
    om: 'Varmer opp fingrene og vekker dem uten å slite dem ut. Gjør den samme hver gang, så merker du hvordan dagsformen er.', kjenn: 'Du skal gå til veggen skjerpet, ikke pumpa.', pass: 'Kjennes den vanlige vekta uvanlig tung, ta det roligere på veggen i dag.' },
  { id: 'crimp', gruppe: 'Lett og nyttig', navn: 'Bli venn med full crimp', kort: '10 sekunder, lett og kontrollert', for: 'Trygg i full crimp', deler: [d('crimp', '20t', 'f', 4), d('crimp', '15i', 'f', 2)],
    om: 'Mange unngår full crimp til de plutselig trenger det. Her venner du fingrene til stillingen med lett vekt.', kjenn: 'Se på fingrene hele tiden. Du er ferdig med denne når de finner stillingen av seg selv.', pass: 'Start mye lettere enn du tror. Sterk i halv crimp betyr ikke sterk i full.' },
  { id: 'lett', gruppe: 'Lett og nyttig', navn: 'Lett dag', kort: '30 rolige sekunder på tre grep', for: 'Blodgjennomstrømning og vane', deler: [d('lett', '20t', 'a', 2), d('lett', '20t', 'h', 2), d('lett', '20t', 't', 1)],
    om: 'For dagene mellom de harde. Fingre liker jevn belastning bedre enn overraskelser, og en lett økt holder vanen i gang.', kjenn: 'Du skal kunne prate hele veien.', pass: 'Frister det å legge på? La være.' },
];
export const PLEIE = [
  ['Senegli', 'Rett ut alle fingrene. Krøll dem sakte inn mot håndflata til knyttneve, og rett dem ut igjen.', '10 rolige ganger'],
  ['Fingerskyv', 'Hendene flatt på bordet. Press fingertuppene ned og dra dem mot håndleddet med rette fingre.', '15 til 20 ganger'],
  ['Klem med rette fingre', 'Klem en myk ball mellom rette fingre og tommelen.', '15 til 20 per hånd'],
  ['Saks', 'Legg ballen mellom to fingre og klem dem sammen. Gå gjennom alle mellomrommene.', '15 per mellomrom'],
  ['Håndbak opp', 'Støtt underarmen, håndflata ned, med en manual i hånda. Løft håndbaken og senk til rett håndledd.', '3 sett med 5 til 10, tungt'],
];
// To blokker på ti økter. Rekkefølgen er vårt oppsett, ikke bokas
export const BLOKKER = [{ navn: 'Grunnlag', okter: ['rep', 'lang', 'rundt', 'sene'], mal: 10 }, { navn: 'Maks', okter: ['kort', 'bland', 'stige', 'seks'], mal: 10 }];

export const okt = id => OKTER.find(o => o.id === id);
const dag = t => { const x = new Date(t); return x.getFullYear() * 1e4 + x.getMonth() * 100 + x.getDate(); };
export const antall = (logg, id) => new Set(logg.filter(e => e.p === id).map(e => dag(e.t))).size;
export function blokkstatus(logg) {
  const sist = {}, sett = new Set(); for (const e of logg) if (okt(e.p)?.teller) { sett.add(dag(e.t) + e.p); sist[e.p] = Math.max(sist[e.p] || 0, e.t); }
  const b = BLOKKER[Math.floor(sett.size / 10) % 2]; return { ...b, gjort: sett.size % 10, neste: [...b.okter].sort((x, y) => (sist[x] || 0) - (sist[y] || 0))[0] };
}
// Delene i en økt: kort, vanlig eller lang utgave
export function deler(o, lengde = 'vanlig') {
  const l = o.deler.map(x => ({ ...x })); if (lengde === 'kort') return l.length > 1 ? l.slice(0, Math.ceil(l.length / 2)) : l.map(x => ({ ...x, reps: Math.max(1, x.reps - 1) }));
  return lengde === 'lang' ? l.map(x => ({ ...x, reps: Math.min(METODER[x.m].maks, x.reps + 1) })) : l;
}

// Metoden lagres som q (m er tidspunktet for siste endring). Sett fra før versjon 13 mangler q, og da leses den ut av økta
export function metodeAv(e) {
  if (e.q) return e.q; const o = okt(e.p); if (!o) return; if (e.n > 1) return e.n <= 4 && o.deler.some(x => x.m === 'rep4') ? 'rep4' : 'rep';
  const lik = o.deler.filter(x => x.g === (e.g || 'h') && (x.k === e.k || (x.k === '20t' && e.k === '20s'))), l = (lik.length ? lik : o.deler).map(x => x.m).filter(m => METODER[m].sek >= e.s).sort((a, b) => METODER[a].sek - METODER[b].sek);
  return l[0] || (e.s <= 12.5 ? 'kort' : e.s < 30 ? 'lang' : 'sene');
}
const rund = kg => Math.max(.5, Math.round(kg * 2) / 2), DEL = { kort: 1, lang: .8, rep: .65, sene: .55 }, KANTDEL = { '20s': 1, '20t': 1, '15i': .9, '15f': .82, '10i': .66, '10f': .55, '6i': .42, '6f': .34 };
// Forslag til vekt i fingrene. Klarte du alt sist, øker den litt. Glapp det flere ganger, går den ned
export function forslag(logg, m, k, g) {
  const M = METODER[m], lik = logg.filter(e => metodeAv(e) === m && e.k === k && (e.g || 'h') === g);
  if (lik.length) {
    const x = dag(Math.max(...lik.map(e => e.t))), s = lik.filter(e => dag(e.t) === x), kg = Math.max(...s.map(e => e.kg)), tunge = s.filter(e => e.kg === kg), glapp = tunge.filter(e => e.s < (m === 'kort' || m === 'vekk' ? 5 : M.sek * .95) || (M.runder && (e.n || 1) < M.runder)).length, helt = tunge.every(e => e.s >= M.sek && (!M.runder || e.n >= M.runder)) && tunge.length >= 2;
    if (helt && m !== 'crimp' && m !== 'lett') return { kg: rund(Math.max(kg + .5, kg * 1.025)), grunn: `Du klarte alt med ${String(kg).replace('.', ',')} kg sist, så litt opp.` };
    if (glapp > tunge.length / 2) return { kg: rund(kg * .95), grunn: 'Flere hold glapp sist, så litt ned.' };
    return { kg: rund(kg), grunn: 'Samme som sist.' };
  }
  // Ellers: regn om fra det tyngste du har gjort, helst på samme kant
  const ny = Date.now() - 120 * 864e5, maks = f => Math.max(0, ...logg.filter(e => e.t > ny && klasse(e) && f(e)).map(e => e.kg / DEL[klasse(e)] / (LETTERE[e.g] || 1) / (['lett', 'crimp'].includes(metodeAv(e)) ? .5 : 1)));
  const egen = maks(e => e.k === k), annen = k === 'knip' ? 0 : Math.max(0, ...Object.entries(KANTDEL).map(([q, x]) => maks(e => e.k === q) / x * KANTDEL[k]));
  if (egen || annen) return { kg: rund((egen || annen * .9) * M.del * (LETTERE[g] || 1)), grunn: egen ? 'Startforslag ut fra det du har løftet på kanten. Litt lett med vilje.' : 'Anslag ut fra andre kanter. Prøv deg fram.' };
  return { kg: k === 'knip' ? 5 : 10, grunn: 'Du har ikke prøvd dette ennå. Start lett og finn riktig vekt i oppvarmingen.' };
}

// Lager hele økta som en liste med faser. ex: [{ m, k, g, kg, reps }]
export function lagFaser(o, ex, oppvarming) {
  const f = [], par = (x, bytt) => { f.push({ t: 'klar', h: 'V', sek: f.length ? 8 : 10, ...x }, { t: 'hold', h: 'V', ...x }, { t: 'klar', h: 'H', sek: bytt, bytt: true, ...x }, { t: 'hold', h: 'H', ...x }); };
  if (oppvarming) {
    const lett = ['crimp', 'lett'].includes(ex[0].m), trinn = o.topp ? [[.4, 10], [.6, 10], [.8, 8], [1, 4]] : lett ? [[.5, 10]] : [[.4, 10], [.7, 10]];
    trinn.forEach(([del, holdt], i) => { par({ x: 0, del, holdt, varm: true, rep: i + 1, av: trinn.length }, 12); f.push({ t: 'hvile', sek: i === trinn.length - 1 ? (lett ? 45 : 90) : 45, varm: true, x: 0 }); });
  }
  ex.forEach((e, x) => { const M = METODER[e.m]; for (let r = 1; r <= e.reps; r++) { par({ x, rep: r, av: e.reps, holdt: M.sek, runder: M.runder, luft: M.av }, 15); const siste = r === e.reps; if (!siste || x < ex.length - 1) f.push({ t: 'hvile', sek: siste ? Math.max(M.hvile, Math.min(150, METODER[ex[x + 1].m].hvile)) : M.hvile, x: siste ? x + 1 : x, nytt: siste }); } });
  return f;
}
export const holdlengde = f => f.runder ? f.runder * f.holdt + (f.runder - 1) * f.luft : f.holdt;
export const varighet = f => f.reduce((n, x) => n + (x.t === 'hold' ? holdlengde(x) : x.sek), 0);
