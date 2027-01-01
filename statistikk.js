// Regnestykkene bak Fremgang. Rene funksjoner uten skjerm, så de kan testes for seg.
import { ovelse, verdi } from './ovelser.js';
export const DAG = 864e5;
export const dagStart = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const dagerMellom = (a, b) => Math.round((dagStart(b) - dagStart(a)) / DAG); // tåler sommertid
export const ukeStart = t => { const d = new Date(dagStart(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
export const mndStart = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
export const sum = (l, f) => l.reduce((n, e) => n + f(e), 0);

// Hold av ulik lengde og med ulikt grep kan ikke sammenlignes, så de holdes fra hverandre
export const klasse = e => ovelse(e).klasse?.(e) ?? 'alle';
export const gruppe = e => { const k = klasse(e); return k && k + (e.g && e.g !== 'h' && e.g !== 'k' ? '-' + e.g : ''); };
export const holdt = e => (e.s || 0) * (e.n || 1);
// Belastning: kilo ganger sekunder, eller kilo ganger repetisjoner i øvelser som telles
export const last = e => Math.max(0, e.kg || 0) * (e.a || holdt(e));
// Gruppa med flest treningsdager, den nyeste hvis det er likt
export function vanligst(l) { const m = new Map(); for (const e of l) { const g = gruppe(e); if (g) { const q = m.get(g) || { d: new Set(), t: 0 }; q.d.add(dagStart(e.t)); q.t = Math.max(q.t, e.t); m.set(g, q); } } return [...m].sort((a, b) => b[1].d.size - a[1].d.size || b[1].t - a[1].t)[0]?.[0] || ''; }

// Beste sett per dag
export function dagsbeste(l) { const m = new Map(); for (const e of l) { const d = dagStart(e.t), g = m.get(d); if (!g || verdi(e) > verdi(g)) m.set(d, { ...e, d }); } return [...m.values()].sort((a, b) => a.d - b.d); }

// 97,5-prosentilen i t-fordelingen for 1 til 30 frihetsgrader
const T = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
// Rett linje (minste kvadrater) gjennom dagsbeste. Krever minst 4 dager over minst 14 dager.
// Gir kg per 30 dager og 95 % usikkerhet
export function trend(p) {
  const n = p.length; if (n < 4) return null; const x = p.map(q => dagerMellom(p[0].d, q.d)), y = p.map(verdi); if (x[n - 1] < 14) return null;
  const mx = sum(x, a => a) / n, my = sum(y, a => a) / n, sxx = sum(x, a => (a - mx) ** 2), b = x.reduce((s, a, i) => s + (a - mx) * (y[i] - my), 0) / sxx, a = my - b * mx;
  const feil = Math.sqrt(x.reduce((s, q, i) => s + (y[i] - a - b * q) ** 2, 0) / (n - 2) / sxx) * (n - 2 <= 30 ? T[n - 3] : 1.96 + 2.5 / (n - 2));
  return { mnd: b * 30, pm: feil * 30, sikker: Math.abs(b) > feil, fra: a, til: a + b * x[n - 1] };
}
// Første og siste treningsdag for hvert par av kant og hånd
export function endringer(l, kanter, hender = ['V', 'H']) {
  const u = [];
  for (const k of kanter) for (const h of hender) { const q = l.filter(e => e.k === k && e.h === h), g = vanligst(q), p = dagsbeste(q.filter(e => gruppe(e) === g)); if (p.length) { const a = p[0], b = p.at(-1); u.push({ k, h, g, a, b, n: p.length, pst: p.length > 1 && verdi(a) > 0 ? (verdi(b) / verdi(a) - 1) * 100 : null }); } }
  return u;
}
// Søyler per uke, eller per måned når perioden er lang. Tomme uker er med
export function bolker(l, fra, til, hender = ['V', 'H']) {
  if (!l.length) return { enhet: 'uke', b: [] }; const mnd = (til - fra) / DAG > 7 * 54, st = mnd ? mndStart : ukeStart, b = [], ix = new Map();
  for (let t = st(fra); t <= til;) { ix.set(t, b.length); b.push({ t, ...Object.fromEntries(hender.map(h => [h, { sett: 0, tid: 0, last: 0, reps: 0 }])) }); const d = new Date(t); mnd ? d.setMonth(d.getMonth() + 1) : d.setDate(d.getDate() + 7); t = d.getTime(); }
  for (const e of l) { const q = b[ix.get(st(e.t))]?.[e.h]; if (q) { q.sett++; q.tid += holdt(e); q.last += last(e); q.reps += e.a || 0; } }
  return { enhet: mnd ? 'måned' : 'uke', b };
}
