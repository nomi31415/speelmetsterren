# Migratie fase 2

Fase 1 moet al zijn geïnstalleerd, inclusief de SQL. **In deze fase hoef je geen SQL uit te voeren.**

## Wat zit erin

**Nieuw**
- `js/scrollverhaal.js`: meet hoe ver de leerling heeft gescrolld en stuurt de animaties aan.
- `js/planeten-tocht.js`: de rondreis langs de planeten.
- `js/vorming-animatie.js`: de animatie van stofdeeltjes tot planeet.
- `js/zon-tegels.js`: de uitklapvakken rond de zon.
- `js/spel-host.js`: zet de minispellen op de pagina en slaat de resultaten op.
- `js/optionele-afbeelding.js`: toont een foto alleen als het bestand bestaat.
- `js/verdieping-pagina.js`: houdt bij dat een leerling een extra-uitlegpagina heeft bekeken en zet de terugknop goed.
- `spelletjes/gedeeld/quiz-motor.js`, `spelletjes/planeten-manen/spel.js`, `spelletjes/zon/spel.js`
- `verdieping/les1-planeten.html`, `verdieping/les1-overig.html`, `verdieping/les1-uitleg.html`
- `verdieping/woorden/zwaartekracht.html`: voorbeeld van een uitlegpagina voor een moeilijk woord (niveau 2).
- `AFBEELDINGEN-FASE2.md`

**Gewijzigd**
- `js/woorden.js`: nu met twee niveaus.
- `js/les-sectie.js`: de knoppen onderaan staan nu in het vak `les-onderkant` als de pagina dat heeft.
- `css/style.css` (volledig bestand; hier staan ook de nieuwe stijlen in).
- `lessen/les1/planeten.html`, `vorming.html`, `zon.html`: nu met inhoud.

`lessen/les1/simulatie.html`, `schaal.html` en `feedback.html` zijn nog steeds de lege pagina's uit fase 1. Die komen in fase 3.

## Stappen

1. Maak een kopie van je map als back-up.
2. Kopieer de bestanden uit de zip over je map heen. Als je `--welkom-foto` in `css/style.css` had aangepast, zet je eigen foto dan weer terug.
3. Zet de bestanden op GitHub en laad de pagina's opnieuw met Ctrl+Shift+R.
4. Open als docent het dashboard en zet bij je testklas alle onderdelen open ("Onderdelen openen en sluiten").

## Testlijst

- Les 1, "De planeten": scroll door de rondreis. De planeet bij de tekst wordt groot, de andere worden vager, en daarna krimpt hij weer terug. Probeer ook op een telefoon en een tablet.
- Tik op "zonnestelsel" (niveau 1): een kleine uitleg. Tik op "zwaartekracht" (niveau 2): een uitleg met "Meer weten?". Die link opent de uitlegpagina in een nieuw tabblad.
- Tik op "Waarom is dit zo?" bij een planeet: de extra uitleg opent met een terugknop naar de les.
- Speel het spel onder "Planeten met manen". Kijk daarna bij de docent onder Voortgang of de score en de tijd er staan.
- "De zon": tik op de vakjes en kijk of ze netjes open en dicht gaan.
- Zet op je laptop "minder beweging" aan (bij Windows: Toegankelijkheid, Visuele effecten, Animatie-effecten uit) en laad de lespagina's opnieuw. De inhoud moet dan leesbaar blijven zonder scrollanimaties.

## Keuzes die ik heb gemaakt

- **Het gedeelde uitlegbestand** is `verdieping/les1-uitleg.html`, met de delen `#vorming`, `#zon-ontstaan`, `#leven-zon` en `#schaal`. De delen voor fase 3 staan er al in, zodat de koppelingen straks kloppen.
- **Terugknop:** de links naar extra pagina's krijgen `?van=planeten` (of een ander onderdeel) mee. Zo weet de pagina waar de terugknop heen moet.
- **Moeilijke woorden:** niveau 1 is `moeilijk-woord`, niveau 2 is `moeilijk-woord-zwaar` met `data-pagina`. Een nieuw niveau-2-woord maak je door `verdieping/woorden/zwaartekracht.html` te kopiëren, de tekst aan te passen en de sleutel in `data-sleutel` te wijzigen.
- **Extra-uitlegkleur:** alle extra links en het woordonderstreep van niveau 2 gebruiken één kleur (lichtpaars, `--extra` in `style.css`).
- **Zoeken:** de zoekpagina doorzoekt alleen de lessen en artikelen uit de database. De nieuwe statische pagina's worden daar niet in gevonden.
- **Spelletjes:** een spel is een bestand dat zich aanmeldt met `Spelletjes.registreer(id, { mount(container, { les, onKlaar }) })` en op de pagina in een vak met `data-spel="id"` staat. Een echt spel vervangt dus alleen het bestand. De `QuizMotor` is alleen voor deze prototypes.
- **Vragen:** de spelvragen zijn echte, niet-veranderende feiten (bijvoorbeeld "Mars heeft twee manen"). Getallen die steeds veranderen, zoals het precieze aantal manen van Jupiter, heb ik bewust vermeden.

## Beperkingen

- Ik heb de scripts in een nagebootste browser gedraaid om fouten te vinden (geen fouten), maar ik heb de animaties niet met eigen ogen gezien. Of ze er goed uitzien, hoe soepel ze lopen op een schooltablet en of de tekst goed tegenover de planeet staat, moet jij kijken. De plek waar de tekst "actief" wordt (rond het midden van het scherm) is een schatting en makkelijk aan te passen in `planeten-tocht.js` en `vorming-animatie.js` (zoek `anker`).
- De planeten en de zon zijn getekend met CSS en geen foto's. Zie `AFBEELDINGEN-FASE2.md`.
- De tekst is lorem ipsum, behalve de koppen en de spelvragen.

## Responsiviteitslijst (fase 2)

Gecontroleerd door de opmaak en code door te lopen op breedtes van ongeveer 360 tot 430 px en 768 tot 1024 px. Dit is geen test op echte toestellen.

| Pagina | Gecontroleerd en aangepast |
| --- | --- |
| De planeten | Op telefoons staat de rij met planeten bovenaan en de grote planeet in het midden boven de tekst. Op tablets en laptops staat de planeet links en de tekst rechts. De tekstkaarten zijn smaller dan het scherm en worden op een telefoon over de volle breedte getoond. |
| Hoe zijn planeten gevormd? | De animatie schaalt mee met de breedte. Op telefoons staan de rotsplaneet en de gasplaneet naast elkaar bovenin, op tablets links. |
| De zon | Op telefoons staat de zon bovenaan en de vakjes eronder in één kolom, op brede schermen staan ze links en rechts van de zon. Elke vakjeskop is minimaal 68 px hoog. |
| Minispellen | Antwoordknoppen zijn minimaal 56 px hoog en gaan over de volle breedte. De teller en de klok blijven op één regel. |
| Verdieping en woordpagina's | Eén kolom met marges van 1,25 rem, grote terugknoppen bovenaan en onderaan. |

## Aanvulling (versie 3)

Nieuw of gewijzigd ten opzichte van de vorige zip:

- `js/planeten-3d.js` (nieuw) en `js/planeten-tocht.js`, `lessen/les1/planeten.html`: de planetenreis is nu een echte 3D-reis. De pagina laadt three.js (v0.160.0) van jsdelivr. Zonder WebGL, zonder internet naar jsdelivr, of met "Beweging verminderen" aan, krijgt de leerling de vorige 2D-versie.
- `js/zoeken.js`, `zoeken.html` (gewijzigd): zoeken leest nu de pagina's zelf in, niet meer de oude database. Je hoeft in Supabase niets te veranderen. Nieuwe pagina's voor zoeken toevoegen: zet ze in de lijst `VERDIEPING` bovenaan `zoeken.js` (lespagina's worden vanzelf gevonden via het manifest).
- `lessen/les1/zon.html`, `js/zon-live.js` (nieuw), `js/zon-tegels.js`, `css/style.css`: zon blijft staan als je vakjes opent; nieuw blok "De zon van nu" met een actuele NASA-foto en een film van de afgelopen dag.

Echte planeetfoto's (optioneel): zet `mercurius.jpg`, `venus.jpg`, `aarde.jpg`, `mars.jpg`, `jupiter.jpg`, `saturnus.jpg`, `uranus.jpg`, `neptunus.jpg` in `afbeeldingen/planeten/` en `zon.jpg` in `afbeeldingen/zon/`. Dit moeten kaarten in "equirectangular" formaat zijn (2:1, bijvoorbeeld 2048x1024). Zonder die bestanden gebruikt de site getekende texturen.

Testlijst:
1. Planeten: scroll van boven naar beneden; de camera vliegt naar elke planeet. Test ook op een telefoon.
2. Zoek op "Mars", "zon" en "zwaartekracht".
3. Zon: open alle vakjes; de zon verandert niet van plek.
4. Zon: onderaan staat een foto. Wissel tussen de drie knoppen en start de film.

## Aanvulling (versie 3b)

- Planetenpagina: manen met baanlijnen (Aarde, Mars, Jupiter, Saturnus, Uranus, Neptunus), planeetgroottes beter in verhouding, regel "Doorsnede" in elke kaart, de scene verdwijnt aan het einde van de planetenreeks zodat de tekst eronder leesbaar blijft.
- De kaarten in de 3D-versie hebben geen wazige achtergrond meer en verschijnen rustiger. Dat was de meest waarschijnlijke oorzaak van de "flits".
