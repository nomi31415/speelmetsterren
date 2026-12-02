# Fase 4 – hoe krijg ik het weer werkend

Deze map spiegelt de projectmap. Kopieer de bestanden op dezelfde plek in je project en laat bestaande bestanden overschrijven.
`js/supabase-client.js` zit er bewust niet in: daar staan jouw eigen sleutels in. Die blijft ongewijzigd.

## 1. Bestanden plaatsen

Nieuw:

- `docenten/feedback.html`
- `docenten/presenteren.html`
- `docenten/js/presentatie.js`
- `js/presentatie-config.js`
- `supabase-migratie-fase4.sql`

Vervangen (overschrijven):

- `css/style.css`
- `docenten/dashboard.html`, `docenten/lessen.html`, `docenten/login.html`, `docenten/uitleg.html`, `docenten/voortgang.html`
- `docenten/js/dashboard.js`
- `js/student.js`, `js/lesnav.js`, `js/les-sectie.js`, `js/feedback.js`, `js/lessen-manifest.js`, `js/spel-host.js`
- `spelletjes/gedeeld/quiz-motor.js`, `spelletjes/zon/spel.js`, `spelletjes/planeten-manen/spel.js`

## 2. SQL: volgorde

1. Heb je `supabase-migratie-fase3.sql` nog niet gedraaid? Draai die eerst.
2. Draai daarna `supabase-migratie-fase4.sql` in de Supabase SQL-editor.

Beide scripts kun je veilig opnieuw draaien. Het fase 4-script vervangt het feedbackdeel van fase 3.

## 3. Handmatige stappen

- Open `docenten/js/dashboard.js` en vervang bovenaan `BEHEERDER_EMAIL` door jouw eigen e-mailadres. Daar komen de doorgestuurde feedback en foutmeldingen terecht.
- Vervang `[naam docent]`, `[naam collega]`, de materialen van de zonnewijzer en de onderwerpen van les 2 en 3 in `js/presentatie-config.js`.
- Controleer de zoncijfers bovenaan `js/presentatie-config.js` (`ZON_CIJFERS`).
- Publiceer naar GitHub Pages en test daarna in een privévenster, zodat oude bestanden uit de cache niet meespelen.
- Verwijderen van klassen: de definitieve opruiming na 30 dagen draait binnen `create_class` en `delete_class` (via `purge_deleted_classes`). Wil je dat het ook gebeurt zonder dat er iets wordt aangemaakt of verwijderd, plan dan optioneel `select purge_deleted_classes();` dagelijks in met pg_cron (Database, Extensions).

## 4. Laptop en beamer

1. Log in als docent en open **Presenteren**. Kies een aflevering.
2. Klik op **Beamerscherm**. Er opent een tweede venster dat alleen de dia toont. Hier staan nooit notities, knoppen of cursor.
3. Sleep dat venster naar de beamer en druk er op `F` voor volledig scherm.
4. Op je laptop bedien je alles: dia's, timer en notities. Het beamervenster volgt direct.
5. Alleen één scherm, of beamer in spiegelmodus? Gebruik dan volledig scherm (`F`). Daar staan de notities standaard uit. Met `N` zet je ze bewust aan.
6. Een live simulatie bedien je in het venster waarin je hem opent. Bij twee vensters is dat het beamervenster.
7. Sneltoetsen: pijltjes, PageUp/PageDown of spatie = vorige en volgende, `N` = notities, `O` = overzicht, `F` = volledig scherm, `Esc` = stap terug (overzicht, live simulatie, menu).

## 5. Nieuwe afleveringen of lessen toevoegen

Alles staat in `js/presentatie-config.js`. Een nieuwe les is een extra object in `PRESENTATIES` met `les`, `titel` en `afleveringen`. Dia-types: `tekst`, `opdracht`, `planeet`, `feiten`, `twee`, `vraag`, `simulatie`. De speler zelf hoeft niet te veranderen.

## 6. Responsiviteitscheck

Test elk punt op een smal scherm (telefoon, 390 px), tablet en laptop (1366 × 768):

- [ ] Docent: klassenoverzicht, dialogen (naam wijzigen, verwijderen, nieuwe code) passen zonder zijwaarts scrollen.
- [ ] Docent: voortgang met uitklapbare details leesbaar op telefoon.
- [ ] Docent: feedbackpagina en "Fout melden" werken op telefoon.
- [ ] Leerling: "Bekijk als leerling" toont de banner en past op een smal scherm.
- [ ] Spelletjes: antwoorden zijn groot genoeg om aan te tikken.
- [ ] Presenteren: menu toont de posters in een raster dat meeschuift.
- [ ] Presenteren: knoppen Vorige en Volgende zijn groot; vegen werkt op touch.
- [ ] Presenteren op laptop: de tekst past in beeld, ook met notities open.
- [ ] Presenteren op beamer: tekst is groot genoeg voor achterin de klas.

## 7. Eigen keuzes

- **Voorbeeldweergave** werkt via `sessionStorage` en een overschrijving van `db.rpc` in `js/student.js`. Zo blijft `supabase-client.js` ongemoeid en schrijft het voorbeeld nooit naar de database. Lees-aanroepen worden gesimuleerd.
- **Naam wijzigen** gaat via een RPC (`rename_class`) en niet via een directe update, zodat de eigenaar wordt gecontroleerd. Daarvoor staat een bevestigingsstap.
- **Feedback doorsturen**: een mailto-link plus `mark_forwarded`, zonder mailserver. Zo blijft alles gratis en simpel. Het badge "Doorgestuurd" onthoudt dat het gedaan is.
- **Spelletjes** blijven prototypes. Ze krijgen alleen metadata in een register (`SPELLEN`) en sturen score en tijd naar `save_game_result`.
- **Presentatie-instellingen** staan in een config-bestand en niet in de database. Zo is het eenvoudig aan te passen en zijn er geen extra tabellen.
- **Beamervenster** werkt met `BroadcastChannel`. Dat werkt zonder server, tussen twee vensters in dezelfde browser.
- **Timers** gebruiken een eindtijd in plaats van een teller. Zo loopt hij door als het tabblad op de achtergrond staat. Het piepje klinkt op het scherm waar de docent op Start drukte.
- **Notities** staan nooit in het beamervenster. In volledig scherm staan ze standaard uit; buiten volledig scherm onthoudt de browser je keuze.
- **Live simulaties** laden de leerlingpagina in een iframe met `?voorbeeld=presentatie`. Dat gebruikt de bestaande simulaties, verbergt de lesbalk en schrijft nergens naar de database. Deze modus bewaart niets in `sessionStorage`, zodat jouw docentenbrowser niet blijft hangen in een voorbeeld.
- **Simulaties op de beamer** worden niet gesynchroniseerd tussen de twee vensters. Elk venster draait zijn eigen simulatie.
- **Planeetcijfers** (doorsnede, afstand, jaarlengte, manen) zijn afgeronde standaardwaarden; check ze zelf nog voor je ze op het bord toont.
- **Analoge onderdelen** (mindmap, estafette-kaarten, zonnewijzer, briefjes) blijven analoog. De dia's zijn alleen een hulpmiddel.
