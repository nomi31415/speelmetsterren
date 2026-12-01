# Migratie fase 1

Deze zip bevat alleen nieuwe en gewijzigde bestanden. De mapstructuur is gelijk aan die van je website, dus je kopieert de inhoud over je bestaande map heen.

## Wat zit erin

**Nieuw**
- `js/lessen-manifest.js`: één plek waar lessen, onderdelen en titels staan. Les 2 en 3 toevoegen is een extra blok in dit bestand.
- `js/leerling-voortgang.js`: opslaan en ophalen van de voortgang van een leerling.
- `js/lesnav.js` en `js/les-sectie.js`: de vaste balk bovenaan elke les, het slot op gesloten onderdelen, de knoppen "vorige/volgende" en de afsluitpagina.
- `js/offline.js` en `js/offline-pagina.js`: de offline-pagina. `offline.js` bevat ook een klein stukje code voor oudere browsers.
- `offline.html`, `lessen/vergrendeld.html`
- `lessen/les1/planeten.html`, `vorming.html`, `zon.html`, `simulatie.html`, `schaal.html`, `feedback.html`: voorlopig lege pagina's met titel. De inhoud komt in fase 2 en 3.
- `lessen/les1/afgerond.html`: de afsluitpagina met sterren.
- `favicon.ico` en de map `favicon/`: tijdelijk icoon (een ster op de donkerblauwe achtergrond), inclusief apple-touch-icon en gegevens voor favorieten op het beginscherm van een telefoon. Dit wordt later vervangen door het echte logo: vervang dan de bestanden in `favicon/` en `favicon.ico` door je logo met dezelfde namen en afmetingen.
- `supabase-migratie-fase1.sql`

**Gewijzigd**
- `css/style.css` (volledig bestand)
- `js/student.js`, `js/code-check.js`
- `index.html`, `naam.html`, `leerling.html`
- `docenten/login.html`, `docenten/js/dashboard.js`, `docenten/uitleg.html`
- `HANDLEIDING.md` (Microsoft-login verwijderd)
- Alle andere `.html`-bestanden: alleen de `<head>` (iconen) en het script `offline.js`. Dat zijn `over.html`, `zoeken.html`, `lessen/les1.html` t/m `les3.html`, `spelletjes/*`, `verdieping/*` en `docenten/dashboard.html`, `voortgang.html`, `lessen.html`.

**Niet in de zip, laat staan**
- `js/supabase-client.js`: daar staan jouw URL, sleutel en sitenaam in.
- `js/woorden.js`, `js/inhoud.js`, `js/zoeken.js`: ongewijzigd (woorden.js verandert in fase 2).

## Stappen

1. **Maak een kopie** van je huidige map als back-up.
2. **Kopieer de bestanden** uit de zip over je map heen en kies "vervangen".
3. **Pas je eigen aanpassingen opnieuw toe.** Heb je in `css/style.css` de regel `--welkom-foto` aangepast, zet dan je eigen foto weer terug. Heb je in een `.html`-bestand zelf iets aangepast, controleer dat dan.
4. **Controleer `js/supabase-client.js`:** `SITE_NAAM` moet `Speel met Sterren` zijn, zodat de link op de startpagina "Over Speel met Sterren" toont.
5. **Voer de SQL uit.** Ga in Supabase naar **SQL Editor → New query**, plak de hele inhoud van `supabase-migratie-fase1.sql` en klik op **Run**. Je ziet "Success. No rows returned". Voer dit bestand maar één keer uit. De bestaande leerlingen blijven bewaard: hun voornaam en eventuele letter van de achternaam worden uit hun huidige naam gehaald.
6. **Microsoft opruimen (optioneel):** zet in Supabase bij **Authentication → Sign In / Providers** de provider Azure uit.
7. **Upload naar GitHub** met GitHub Desktop, of voeg de bestanden toe via de website. Controleer daarna dat bijvoorbeeld `https://speelmetsterren.nl/js/lessen-manifest.js` code laat zien en geen 404.
8. **Laad de pagina's opnieuw** met Ctrl+Shift+R, want de browser bewaart oude bestanden.

## Testlijst

- Startpagina: het veld "Vul hier de code in" staat in het midden. De link onderaan leest "Over Speel met Sterren".
- Nieuwe leerling: code, naam. Een tweede leerling met dezelfde voornaam krijgt de vraag om de eerste letter van de achternaam.
- "Ik was al eerder bezig": code + voornaam geeft inloggen. Bij twee dezelfde voornamen verschijnt een keuzelijst. Een verkeerde naam geeft "Combinatie niet gevonden." met de knop "Ik ben een nieuwe leerling".
- Docent: maak een klas en open het paneel "Onderdelen openen en sluiten". Standaard is alleen "De planeten" open.
- Leerling: de startpagina toont les 1 en de gesloten lessen grijs met een slotje. Een gesloten les of onderdeel geeft de pagina "Helaas, nog geen toegang. Vraag je docent voor toegang."
- Les 1: de balk bovenaan met uitklapmenu, gesloten onderdelen grijs en niet klikbaar. Bezoek alle open onderdelen en je krijgt de knop "Bekijk je sterren".
- Docent, pagina Voortgang: de leerling staat erin met de voortgang van de les.
- Klas hernoemen en verwijderen met de melding. Een verwijderde klas verdwijnt uit het overzicht en de code werkt niet meer.
- Zet je laptop in vliegtuigmodus en laad een leerlingpagina: je krijgt de offline-pagina.

## Keuzes en beperkingen

- **Gesloten onderdelen zijn een slot in de browser.** De lespagina's zijn losse bestanden op GitHub Pages. Wie het adres van een onderdeel kent, kan de pagina technisch openen door de controle te omzeilen. Voor lorem ipsum en lessen voor groep 7/8 is dat acceptabel. Echte geheimhouding kan alleen als de inhoud uit de database komt, zoals bij de oude lessen en de verdieping.
- **Opnieuw inloggen zonder wachtwoord** betekent dat iemand die de klascode en de voornaam van een klasgenoot weet, als die leerling kan inloggen. Dat hoort bij de gekozen werkwijze zonder wachtwoord. De gegevens zijn beperkt tot voornaam, voortgang en spelresultaten.
- **Namen:** een leerling vult alleen de voornaam in. Pas bij een tweede kind met dezelfde voornaam komen er 1 tot 3 letters van de achternaam bij. De eerste leerling met die naam blijft zonder letters staan.
- **Oude lespagina:** `lessen/les1.html` (uit de database) wordt niet meer gebruikt. Les 1 gaat naar de nieuwe onderdelen. Les 2 en 3 werken nog zoals eerder.
- **Spelresultaten:** de bestaande tabel `game_results` heeft nu een kolom voor de speeltijd. Een aparte tabel `game_progress` was niet nodig, omdat nieuwe spellen gewoon een nieuwe `game_id` gebruiken.
- **Verwijderde klassen** worden definitief gewist als er iemand een nieuwe klas aanmaakt na 30 dagen. Wil je dat het op een vast tijdstip gebeurt, dan kun je in Supabase de extensie `pg_cron` aanzetten en `select public.purge_deleted_classes();` dagelijks laten uitvoeren.
- **Offline-pagina:** die verschijnt als de browser offline is en een verzoek mislukt. Andere fouten, zoals een verkeerde URL in `supabase-client.js`, krijgen nog steeds de gewone foutmelding.
- **Afgeronde les:** als een leerling alle open onderdelen heeft gedaan, telt de les als afgerond. In het dashboard staat erbij of de les ook helemaal klaar is ("afgerond") of dat er nog onderdelen dicht stonden.

## Compatibiliteit

- Bedoeld voor Chrome, Firefox, Edge en Safari van de laatste ongeveer vier jaar, dus onder meer iPadOS/iOS 14 en nieuwer.
- Voor `scrollbar-gutter` (nog niet overal beschikbaar) is een terugvaloptie ingebouwd. `replaceChildren` en `inset` hebben een terugvaloptie.
- `Map.groupBy` en `event.submitter` uit de oude dashboardcode zijn vervangen, want die werken niet in oudere Safari.
- Ik heb dit niet op echte apparaten kunnen testen. Probeer het op minstens één iPad of tablet en één telefoon.

## Responsiviteitslijst (fase 1)

Gecontroleerd door de opmaak en code door te lopen op breedtes van ongeveer 360 tot 430 px (telefoon) en 768 tot 1024 px (tablet). Dit is geen test op echte toestellen.

| Pagina | Gecontroleerd en aangepast |
| --- | --- |
| Startpagina | Codeveld en tekst "Vul hier de code in" gecentreerd (horizontaal en verticaal). Panelen en knoppen zijn minimaal 48 px hoog en gaan over de volle breedte. Linkjes onderaan wikkelen netjes. Het spatieprobleem in "Over Speel met Sterren" is opgelost. |
| Naam | Velden en knoppen over de volle breedte. Het veld voor de letter(s) van de achternaam verschijnt alleen als het nodig is. |
| "Ik was al eerder bezig" | Keuzeknoppen onder elkaar over de volle breedte. Foutmeldingen blijven in beeld. |
| Leerlingstartpagina | Tegels gaan onder elkaar op smalle schermen. Lange lestitels breken af. Gesloten lessen zijn grijs en duidelijk herkenbaar. |
| Lessen met de vaste balk | De balk is compact op telefoons (alleen "Les 1", teller en pijl) en toont titel en onderdeel op tablets. Het uitklapmenu scrolt zelf en elk item is minimaal 52 px hoog. |
| Vorige/volgende-knoppen | Onder elkaar op telefoons, naast elkaar op tablets. |
| Afsluitpagina | Sterren schalen mee met de schermbreedte en lopen door naar de volgende regel. |
| Slotpagina en offline-pagina | Gecentreerd, één knop over de volle breedte. |
| Docentenlogin | Eén kolom van maximaal 32 rem, grote knop "Terug naar de leerlingenwebsite", Google-knop over de volle breedte. |
| Dashboard | Klaskaarten onder elkaar op smalle schermen. De code past op één regel. Keuzevakjes voor onderdelen zijn minimaal 48 px. Het venster voor bevestigen scrolt zelf en de knoppen staan onder elkaar op telefoons. |
| Voortgang | De tabel scrolt zijdelings in een eigen vak, de pagina zelf niet. |
| Lessen, Uitleg, Zoeken, Verdieping, Spelletjes, Over | Marges en lettergrootte aangepast voor smalle schermen. |

Nog niet gecontroleerd: de lesinhoud zelf (planeten, simulaties), want die komt in fase 2 en 3.

## NASA-afbeeldingen

In fase 1 zijn er geen NASA-afbeeldingen gebruikt. Ik kan afbeeldingen niet vanaf de NASA-sites binnenhalen en kan de licentie per afbeelding niet controleren. In fase 2 gebruik ik voor de planeten en de zon een plaatshouder met een duidelijke beschrijving van de afbeelding die erbij hoort. Daarbij komt een lijst met waar je de afbeelding vindt (bijvoorbeeld images.nasa.gov, zoeken op de naam van de planeet), zodat je ze zelf kunt toevoegen en de bron kunt vermelden.
