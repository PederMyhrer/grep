# Grep

Logg for fingerstyrke med løfteblokk. Trykk på kanten du trener på en 3D-modell, still inn vekta, start tidtakeren og se om du blir sterkere per kant og hånd.

**Bruk den her:** https://pedermyhrer.github.io/grep/

## Oppsett

1. Slå på Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
2. Åpne siden og velg et passord på minst 12 tegn. Det kan ikke gjenopprettes.
3. Lag et fine-grained token på GitHub: velg bare repoet `grep` og gi *Contents: Read and write*. Lim det inn under Mer. Dette gjøres én gang per enhet.
4. Legg siden på hjemskjermen, så oppfører den seg som en app og åpner uten nett.

Uten token kan du fortsatt logge, men settene blir liggende på enheten til tokenet er på plass.

## Filer

| Fil | Innhold |
|---|---|
| `index.html`, `style.css` | Siden og utseendet |
| `app.js` | Skjermbilder, logging, tidtaker og grafer |
| `ovelser.js` | Øvelsene og hva et sett kan inneholde |
| `statistikk.js` | Regnestykkene bak Fremgang |
| `program.js`, `live.js` | Øktene, forslag til vekt og liveøkta |
| `laer.js` | Artikler og figurer under Lær |
| `lager.js` | Kryptering, lagring og synk |
| `blokk.js` | 3D-modellen av blokka |
| `materialer/` | Egenlagde overflater som modellen bruker til vanlig |
| `bilder.enc` | Krypterte bilder av den ekte blokka, åpnes med en egen nøkkel |
| `data.json` | Loggen, kryptert. Lages av appen ved første synk |

## Ny versjon

Øk `VERSJON` i både `sw.js` og `app.js` ved hver endring. Appen sjekker selv når den åpnes eller hentes fram, og laster den nye versjonen.

## Slik regnes det

- **Trinse:** `kilo i fingrene = kilo på apparatet / utveksling`. 40 kg på en 2:1-trinse logges som 20 kg.
- **Enarmsheng:** vekta er det du holder i den andre hånda. 0 kg er heng uten ekstra vekt.
- **Pullups:** reps og ekstra vekt. Rekord er flere reps uten mindre vekt, eller mer vekt uten færre reps.
- **Rekord:** tyngste sett på minst 5 sekunder, per kant og hånd. Kortere sett lagres, men teller ikke.
- **Grafen:** tyngste sett per dag. Korte, lange, senehold og repeaters sammenlignes aldri med hverandre, og heller ikke ulike grep.
- **Trend:** rett linje (minste kvadrater) gjennom tyngste sett per dag, i kg per 30 dager med 95 % usikkerhet. Krever minst fire treningsdager over minst to uker.
- **Samlet endring:** snittet av prosentvis endring fra første til siste treningsdag i perioden, der hver kant og hånd teller likt.
- **Belastning:** kilo ganger sekunder, summert.
- **Økt:** alle sett med samme dato. Under Økter kan du åpne en økt, legge til sett i etterkant, flytte den til en annen dato eller slette den.

## Sikkerhet

- Loggen krypteres med AES-256-GCM, med nøkkel fra passordet (PBKDF2-SHA256, 600 000 runder), samme oppskrift som økonomisiden. Repoet er offentlig, men `data.json` er uleselig uten passordet.
- Ingenting av loggen lagres ukryptert, heller ikke i nettleseren. Tokenet lagres også kryptert.
- Styrken avhenger av passordet. Et kort eller vanlig passord kan gjettes av den som laster ned filen.
- Siden låser seg etter 15 minutter uten bruk. Velger du «Hold meg innlogget», lagres en nøkkel i nettleseren som ikke kan leses ut, men alle som kan åpne enheten kan da se loggen.
- Appen viser alltid om settene er bekreftet lagret i repoet, eller bare ligger på enheten. Safari og ikonet på hjemskjermen har hver sin lagring, så tokenet må legges inn begge steder.
- Føres det på to enheter samtidig, slås loggene sammen automatisk. Nyeste versjon av hvert sett vinner.
- Tidspunkt og antall lagringer er synlig i git-historikken.

## Lisens

Koden er lisensiert under [MIT](LICENSE). Schibsted Grotesk i `fonts/` har SIL Open Font License 1.1, og three.js i `vendor/` har MIT. Innholdet i `bilder.enc` er ikke dekket av lisensen.

Treningsøktene og artiklene bygger på prinsipper fra Beastmaking av Ned Feehally, skrevet om og tilpasset løfteblokk.
