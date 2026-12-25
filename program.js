// Øktene, forslag til belastning og oppskriften på hva som skjer i hvilken rekkefølge.
// Metodene følger prinsippene i Beastmaking av Ned Feehally, skrevet om og tilpasset løfteblokk.
import { klasse } from './statistikk.js';

export const GREP = { h: ['Halv crimp', 'Omtrent 90 grader i det midterste leddet. Lillefingeren kan være rett.'], f: ['Full crimp', 'Alle fingrene godt bøyd. La tommelen være, det sparer huden.'], a: ['Åpen hånd', 'Fire fingre, lite bøy. Heng på putene, ikke klem.'], t: ['Tre fingre', 'Pekefinger, langfinger og ringfinger. Lillefingeren er med på ingenting.'] };

// sek: holdetid, reps: løft per hånd, hvile: sekunder etter at begge hender er ferdige
export const OKTER = [
  { id: 'rep', navn: 'Repeaters', kort: '7 sekunder på, 3 av, seks ganger', for: 'Styrke som varer', sek: 7, av: 3, runder: 6, reps: 2, maksReps: 3, hvile: 180, grep: ['h', 'a'], maksGrep: 3,
    om: 'Mange korte hold med nesten ingen pause. Hvert hold er lett nok til å være snilt, men til sammen blir det tungt. Et fint sted å starte.', kjenn: 'De to siste rundene skal være en kamp, og den sjette skal så vidt gå.', pass: 'Formen ryker når du blir sliten. Åpner fingrene seg, er settet ferdig, selv om du kunne holdt.' },
  { id: 'lang', navn: 'Lange hold', kort: '20 sekunder, tungt', for: 'Muskler og varig styrke', sek: 20, reps: 3, maksReps: 5, hvile: 180, grep: ['h'], maksGrep: 3,
    om: 'Bygger muskel i underarmen. Fremgangen kommer saktere enn med korte hold, men sitter lenger.', kjenn: '20 sekunder skal være omtrent det du klarer.', pass: 'Du blir mer sliten av disse enn du tror. Legg dem ikke rett før en hard buldreøkt.' },
  { id: 'kort', navn: 'Korte makshold', kort: '5 til 12 sekunder, så tungt du kan', for: 'Maks styrke', sek: 10, reps: 3, maksReps: 5, hvile: 150, grep: ['h'], maksGrep: 3, topp: true,
    om: 'Lærer musklene å bruke mer av kraften de allerede har. Få løft, lange pauser og full innsats.', kjenn: 'Du skal slippe et sted mellom 5 og 12 sekunder. Klarer du hele tiden lett, legg på.', pass: 'Tyngst av alle øktene. Varm opp skikkelig, og hvil til du kan gi alt igjen.' },
  { id: 'sene', navn: 'Senehold', kort: '30 til 45 sekunder, moderat', for: 'Sener og bindevev', sek: 45, reps: 3, maksReps: 4, hvile: 240, grep: ['h'], maksGrep: 2,
    om: 'Lange hold med mindre vekt. Tanken er stivere sener, som gjør at du griper raskere, og bindevev som tåler mer.', kjenn: 'Det skal begynne å svikte rundt 45 sekunder.', pass: 'Kjennes lett i starten. Ikke legg på før hele holdet er rolig.' },
  { id: 'crimp', navn: 'Bli venn med full crimp', kort: '10 sekunder, lett og kontrollert', for: 'Trygg i full crimp', sek: 10, reps: 5, maksReps: 5, hvile: 90, grep: ['f'], maksGrep: 1,
    om: 'Mange unngår full crimp til de plutselig trenger det. Her venner du fingrene til stillingen med lett vekt.', kjenn: 'Se på fingrene hele tiden. Du er ferdig med denne når de finner stillingen av seg selv.', pass: 'Start mye lettere enn du tror. Sterk i halv crimp betyr ikke sterk i full.' },
  { id: 'klar', navn: 'Klar for buldring', kort: 'Oppvarming og tre tunge hold', for: 'Før veggen', sek: 8, reps: 3, maksReps: 3, hvile: 120, grep: ['h'], maksGrep: 1, topp: true,
    om: 'Varmer opp fingrene og vekker dem uten å slite dem ut. Gjør den samme hver gang, så merker du hvordan dagsformen er.', kjenn: 'Du skal gå til veggen skjerpet, ikke pumpa.', pass: 'Kjennes den vanlige vekta uvanlig tung, ta det roligere på veggen i dag.' },
];
export const PLEIE = [
  ['Senegli', 'Rett ut alle fingrene. Krøll dem sakte inn mot håndflata til knyttneve, og rett dem ut igjen.', '10 rolige ganger'],
  ['Fingerskyv', 'Hendene flatt på bordet. Press fingertuppene ned og dra dem mot håndleddet med rette fingre.', '15 til 20 ganger'],
  ['Klem med rette fingre', 'Klem en myk ball mellom rette fingre og tommelen.', '15 til 20 per hånd'],
  ['Saks', 'Legg ballen mellom to fingre og klem dem sammen. Gå gjennom alle mellomrommene.', '15 per mellomrom'],
  ['Håndbak opp', 'Støtt underarmen, håndflata ned, med en manual i hånda. Løft håndbaken og senk til rett håndledd.', '3 sett med 5 til 10, tungt'],
];
// To blokker på ti økter. Rekkefølgen er vårt oppsett, ikke bokas
export const BLOKKER = [{ navn: 'Grunnlag', okter: ['rep', 'lang'], mal: 10 }, { navn: 'Maks', okter: ['kort', 'lang'], mal: 10 }];

export const okt = id => OKTER.find(o => o.id === id);
const dag = t => { const d = new Date(t); return d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(); };
export const antall = (logg, id) => new Set(logg.filter(e => e.p === id).map(e => dag(e.t))).size;
export function blokkstatus(logg) {
  const u = [], x = [...logg].sort((a, b) => a.t - b.t), sett = new Set(); for (const e of x) if (['rep', 'lang', 'kort'].includes(e.p) && !sett.has(dag(e.t) + e.p)) { sett.add(dag(e.t) + e.p); u.push(e.p); }
  let nr = Math.floor(u.length / 10) % 2, i = u.length % 10; const b = BLOKKER[nr], sist = u.at(-1); return { ...b, gjort: i, neste: b.okter.find(o => o !== sist) || b.okter[0] };
}

const rund = kg => Math.max(.5, Math.round(kg * 2) / 2), DEL = { kort: 1, lang: .8, rep: .65, sene: .55 };
// Forslag til vekt i fingrene. Klarte du alt sist, øker den litt. Glapp det flere ganger, går den ned
export function forslag(logg, o, k, g) {
  const lik = logg.filter(e => e.p === o.id && e.k === k && (e.g || 'h') === g);
  if (lik.length) {
    const d = dag(Math.max(...lik.map(e => e.t))), s = lik.filter(e => dag(e.t) === d), kg = Math.max(...s.map(e => e.kg)), tunge = s.filter(e => e.kg === kg), glapp = tunge.filter(e => e.s < (o.id === 'kort' || o.id === 'klar' ? 5 : o.sek * .95) || (o.runder && (e.n || 1) < o.runder)).length, helt = tunge.every(e => e.s >= o.sek && (!o.runder || e.n >= o.runder)) && tunge.length >= 2;
    if (helt && o.id !== 'crimp') return { kg: rund(Math.max(kg + .5, kg * 1.025)), grunn: `Du klarte alt med ${String(kg).replace('.', ',')} kg sist, så litt opp.` };
    if (glapp > tunge.length / 2) return { kg: rund(kg * .95), grunn: 'Flere hold glapp sist, så litt ned.' };
    return { kg: rund(kg), grunn: 'Samme som sist.' };
  }
  const ny = Date.now() - 120 * 864e5, bas = logg.filter(e => e.k === k && e.t > ny && klasse(e) && (e.g || 'h') !== 'f').map(e => e.kg / DEL[klasse(e)]);
  if (bas.length) return { kg: rund(Math.max(...bas) * DEL[o.id === 'rep' ? 'rep' : o.id === 'lang' ? 'lang' : o.id === 'sene' ? 'sene' : 'kort'] * (o.id === 'crimp' ? .4 : g === 'f' ? .6 : .9)), grunn: 'Startforslag ut fra det du har løftet på kanten. Litt lett med vilje, så juster underveis.' };
  return { kg: 10, grunn: 'Du har ikke løftet på denne kanten ennå. Start lett og finn riktig vekt i oppvarmingen.' };
}

// Lager hele økta som en liste med faser. ex: [{ k, g, kg, reps }]
export function lagFaser(o, ex, oppvarming) {
  const f = [], par = (m, bytt) => { f.push({ t: 'klar', h: 'V', sek: f.length ? 8 : 10, ...m }, { t: 'hold', h: 'V', ...m }, { t: 'klar', h: 'H', sek: bytt, bytt: true, ...m }, { t: 'hold', h: 'H', ...m }); };
  if (oppvarming) {
    const trinn = o.topp ? [[.4, 10], [.6, 10], [.8, 8], [1, 4]] : o.id === 'crimp' ? [[.5, 10]] : [[.4, 10], [.7, 10]];
    trinn.forEach(([del, holdt], i) => { par({ x: 0, del, holdt, varm: true, rep: i + 1, av: trinn.length }, 12); f.push({ t: 'hvile', sek: i === trinn.length - 1 ? 90 : 45, varm: true, x: 0 }); });
  }
  ex.forEach((e, x) => { for (let r = 1; r <= e.reps; r++) { par({ x, rep: r, av: e.reps, holdt: o.sek, runder: o.runder, luft: o.av }, 15); if (r < e.reps || x < ex.length - 1) f.push({ t: 'hvile', sek: o.hvile, x: r < e.reps ? x : x + 1 }); } });
  return f;
}
export const holdlengde = f => f.runder ? f.runder * f.holdt + (f.runder - 1) * f.luft : f.holdt;
export const varighet = f => f.reduce((n, x) => n + (x.t === 'hold' ? holdlengde(x) : x.sek), 0);
