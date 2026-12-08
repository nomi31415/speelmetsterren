# Fase 4 – hoe krijg ik het weer werkend

Deze map spiegelt de projectmap. Kopieer de bestanden op dezelfde plek in je project en laat bestaande bestanden overschrijven.
`js/supabase-client.js` zit er bewust niet in: daar staan jouw eigen sleutels in. Die blijft ongewijzigd.

## 1. Bestanden plaatsen

Nieuw:

- `afbeeldingen/les1/` (hele map: plaatjes en filmpjes uit je ppt)

- `docenten/feedback.html`
- `docenten/presenteren.html`
- `docenten/js/presentatie.js`
- `docenten/js/presentatie-editor.js`
- `docenten/js/presentatie-beheer.js`
- `docenten/js/presentatie-offline.js`
- `docenten/js/presentatie-export.js`
- `presentatie-sw.js` (in de hoofdmap van de site, naast `index.html`)
- `js/presentatie-config.js`
- `supabase-migratie-fase4.sql`
- `supabase-migratie-fase4-concept.sql`

Vervangen (overschrijven):

- `css/style.css`
- `docenten/dashboard.html`, `docenten/lessen.html`, `docenten/login.html`, `docenten/uitleg.html`, `docenten/voortgang.html`
- `docenten/js/dashboard.js`
- `js/student.js`, `js/lesnav.js`, `js/les-sectie.js`, `js/feedback.js`, `js/lessen-manifest.js`, `js/spel-host.js`
- `spelletjes/gedeeld/quiz-motor.js`, `spelletjes/zon/spel.js`, `spelletjes/planeten-manen/spel.js`

## 2. SQL: volgorde

1. Heb je `supabase-migratie-fase3.sql` nog niet gedraaid? Draai die eerst.
2. Draai daarna `supabase-migratie-fase4.sql` in de Supabase SQL-editor.
3. Draai daarna `supabase-migratie-fase4-standaardpresentatie.sql` (standaardversie voor beheerders en opslag voor plaatjes en filmpjes), na `supabase-migratie-fase4-docentpresentaties.sql`.
4. Draai als laatste `supabase-migratie-fase4-concept.sql` (gedeeld concept, publiceren, eerdere versies, voorstellen en eigen notities). Dit script haalt het schrijfrecht op `presentation_default` bij beheerders weg: voortaan komt er alleen iets in de standaardversie via de knop Publiceren.
5. Volgorde dus: fase 3 sql, fase 4 sql, docentpresentaties, standaardpresentatie, concept.

Nog steeds nodig, onderdeel van stap 3: Zonder dit script bewaart het aanpassen van dia's alleen in de browser.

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

## 4b. Lesopbouw en ppt-inhoud (les 1)

Inleiding, Uitleg deel 1 (ons zonnestelsel), Opdracht 1 (planetenrace), Uitleg deel 2 (de zon), Opdracht 2 (zonnewijzer), Afsluiting.
Uitleg deel 1 en 2 en de Afsluiting komen uit jouw ppt's. De plaatjes en filmpjes staan in `afbeeldingen/les1/`, gekopieerd en verkleind.
Nieuwe dia-types: `reeks` (beelden een voor een), `media` (tekst met beeld en/of filmpje), `titel` en `kaarten`.
Filmpjes lopen mee in het beamervenster. De iStock-voorbeeldfilmpjes en -plaatjes hebben een watermerk; gebruik is jouw keuze en verantwoordelijkheid.

## 4c. Dia's aanpassen, toevoegen en verwijderen

In de speler: knop **Aanpassen** (of toets `E`, niet in volledig scherm). Je kunt ook gewoon in de dia zelf op een tekst klikken en typen.

Het paneel heeft vier tabbladen:

- **Dia’s**: lijst met pijltjes (volgorde), kopieer-icoon en kruisje (verwijderen), plus "Dia toevoegen na deze".
- **Deze dia**: tekst, opsommingen, beelden en filmpjes; de **opmaak** (tekstgrootte, beeldgrootte, beeld links of rechts van de tekst); je standaardnotitie.
- **Aflevering**: naam, duur, timer, symbool, aflevering verwijderen.
- **Versie**: download, terug naar standaard, bestand laden, en afhankelijk van je rol Publiceren en beheer of Stel voor als standaard.

De dia blijft bij elke opmaakkeuze passen zonder scrollen.

Een hele aflevering toevoegen: "Nieuwe aflevering" in het menu.

### Docent

- Aanpassingen worden vanzelf bewaard in jouw account (tabel `teacher_presentations`, alleen door jou te lezen) en ook in de browser als reserve.
- **Stel voor als standaard** stuurt je versie naar de beheerders (tabel `presentation_proposals`, één voorstel per docent, een nieuw voorstel vervangt het vorige).
- Wordt er een nieuwe standaard gepubliceerd terwijl je een eigen versie hebt, dan zie je in het menu drie keuzes: **Bekijk de nieuwe standaard** (alleen kijken, je eigen versie blijft bewaard), **Houd mijn versie** (de melding verdwijnt) of **Gebruik de nieuwe standaard** (je eigen versie wordt gewist, na bevestiging).
- **Eigen notities**: in het notitievak (knop Notities) staat naast de standaardnotitie een vak "Mijn eigen notitie". Alleen jij ziet die, ook op een andere computer (tabel `teacher_notes`). Nooit op de beamer.

### Beheerder

- Alles wat je aanpast komt in **één gedeeld concept** voor alle beheerders (tabel `presentation_concept`). Docenten zien dat niet.
- **Publiceren en beheer** (in het menu of in het tabblad Versie): publiceer het concept met een korte omschrijving. Pas dan krijgen docenten de nieuwe standaard. De server bewaart de laatste 40 gepubliceerde versies.
- **Eerdere versies**: "Zet in concept" haalt een oude versie terug; publiceer hem daarna opnieuw als je hem voor iedereen wilt.
- **Voorstellen van docenten**: per voorstel zie je welke dia’s afwijken van het concept. "Overnemen" zet één dia in het concept (een dia met dezelfde titel wordt vervangen, anders wordt hij op de juiste plek ingevoegd). Daarna publiceer je zelf. Weggelaten of verwijderde dia’s worden niet overgenomen.
- **Concept weggooien** zet het concept terug naar de gepubliceerde versie.

### Voorbereiden en PowerPoint

- In het menu, onder "Voorbereiden en PowerPoint": **Voorbereiden** laadt alle beelden en filmpjes van een aflevering vooraf in je browser, zodat ze ook bij haperend wifi werken. Inloggen blijft online nodig. Dit werkt alleen op `https` (GitHub Pages) of `localhost` en per browser/computer.
- **PowerPoint** maakt een .pptx van de aflevering inclusief de filmpjes (ingesloten), de beelden en je standaardnotities. Hij laadt een bibliotheek van cdnjs.cloudflare.com en heeft internet nodig.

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
- [ ] Presenteren: met Notities open staat het vak "Mijn eigen notitie" naast de standaardnotitie en blijft het zichtbaar.
- [ ] Presenteren: kies bij een dia Tekstgrootte groter en Beeldgrootte groter; er verschijnt geen scrollbalk.
- [ ] Aanpassen-paneel en Publiceren en beheer passen op een telefoon zonder zijwaarts scrollen.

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
- **Lesopbouw** volgt je nieuwe indeling. In de Inleiding verving ik mijn dia "Wat gaan we de komende weken doen?" door jouw dia "Waar gaan we het vandaag over hebben?".
- **Uitleg deel 1** gebruikt alleen jouw ppt. Mijn planeetdia's, steen/gas, Pluto en de schaal-simulatie zijn eruit. De Pluto-vraag staat als bullet, met het antwoord in de notities.
- **Beeldreeksen**: "Waar zijn we?" en "Hoe is het zonnestelsel ontstaan?" tonen de beelden een voor een (volgende = volgend beeld). Google Earth is een knop die in een nieuw tabblad opent.
- **Uitleg deel 2**: jouw dia "De zon" is gesplitst in twee dia's (cijfers; zonnevlekken en zonsverduistering) zodat de tekst groot blijft. De zoncijfers zijn die van jouw ppt. Mijn vraagdia "Waarom is de zon zo belangrijk?" staat vooraf aan "Het belang van de zon", en de sandbox-simulatie blijft optioneel aan het eind.
- **Opdracht 1 en 2** hebben nog geen ppt; ze behouden mijn dia's, met de nieuwe namen.
- **Timer** staat nu als balk bovenaan, niet meer over de dia heen.
- **Filmpjes** hebben geen geluid. Ze lopen gelijk op in beide vensters (afspelen, pauze, spoelen).
- **Geen scrollen**: de speler verkleint een dia automatisch met `zoom` tot hij past. Op telefoonbreedte (onder 832 px) mag je wel scrollen.
- **Filmpjes** starten muted en lopen in een lus, omdat browsers automatisch afspelen met geluid blokkeren. De filmpjes hebben geen geluid.
- **Eigen versie per docent**: elke docent heeft één rij in `teacher_presentations`. Row Level Security laat alleen de eigenaar lezen, schrijven en wissen; ook leerlingen (zonder login) en collega's komen er niet bij. Bewaren gebeurt ruim een seconde na de laatste wijziging. Bij problemen met de tabel valt het terug op de browser en zie je een melding.
- **Lokale reserve per account**: de reservekopie in de browser heeft de gebruikers-id in de naam, zodat twee docenten op dezelfde computer elkaars versie niet overnemen.
- **Standaard blijft bepalend voor nieuwe docenten**: wie nog niets heeft aangepast ziet `js/presentatie-config.js`.
- **Makkelijker aanpassen**: klik op tekst in de dia en typ direct (Enter = nieuw punt, Backspace op een lege regel haalt het weg). Plaatjes en filmpjes kies of upload je met een knop; ze worden verkleind en in Supabase Storage bewaard (bucket `presentatie-media`, filmpjes tot 20 MB). Cijfers, kaarten en beelden staan als rijen met knoppen in plaats van tekst met streepjes. Ongedaan maken bewaart de laatste 30 stappen.
- **Beheerders bepalen de standaardversie, via een concept**: iemand waarvoor `is_admin()` waar is, bewaart in `presentation_concept`. Alleen de functie `publish_presentation` (alleen voor beheerders) kopieert het concept naar `presentation_default` (één rij, door iedereen leesbaar, door niemand rechtstreeks te schrijven) en maakt een rij in `presentation_versions`. Gewone docenten zien die als standaard en bewaren hun eigen aanpassing apart. Heeft een docent een eigen versie en wijzigt een beheerder de standaard, dan staat in het menu "Nieuwe standaard gebruiken".
- **Beheerder werkt in het concept**: een beheerder heeft geen persoonlijke variant. Wil hij iets privé proberen, dan kan hij het eerst als gewone docent doen en als voorstel indienen, of een bestand laden via "Bestand laden".
- **Een versie van een collega standaard maken**: via de knop Stel voor als standaard. Alternatief: de collega downloadt zijn versie en de beheerder laadt hem in het concept via "Bestand laden".
- **Beschikbare beelden**: de lijst bij "Kies een afbeelding" toont wat al in de presentatie staat en wat je zelf eerder uploadde. Geüploade bestanden hebben een openbaar webadres (niet te raden), zodat ze ook op de beamer en bij collega's laden.
- **Gedeeld concept, laatste wijziging wint**: werken twee beheerders tegelijk in het concept, dan overschrijft de laatste opslag de eerdere. Spreek af wie wanneer aanpast.
- **Eigen notities horen bij aflevering en titel van de dia**: wordt de titel van een dia aangepast, dan hoort een eerdere eigen notitie niet meer bij die dia. Zo blijven notities kloppen als dia’s worden verplaatst.
- **Opmaakopties** staan per dia in het veld `opmaak` (`tekst`, `beeld`, `kant`). Tekst en beeld schalen met `zoom` en de dia past daarna nog steeds binnen het scherm. Tekstuitlijning en eigen kleuren zijn er bewust niet.
- **Voorbereiden** gebruikt de Cache API en een kleine service worker (`presentatie-sw.js`) die alleen beelden en filmpjes uit die cache teruggeeft en al het andere ongemoeid laat. Beelden van andere websites die geen CORS toestaan, kunnen niet worden voorbereid; die laden gewoon online.
- **PowerPoint-export**: gebruikt PptxGenJS (cdnjs). Filmpjes zijn ingesloten, dus het bestand kan enkele tientallen MB groot worden. In PowerPoint spelen ze af bij klikken; ze starten niet automatisch en hebben geen geluid. Live simulaties worden een link naar de website. Beeldreeksen worden één dia per beeld, vragen krijgen een aparte antwoorddia. De opmaak in PowerPoint is een eenvoudige weergave in dezelfde kleuren, niet identiek aan het scherm. Controleer het bestand in PowerPoint zelf voordat je het gebruikt; ik kon alleen met LibreOffice controleren.
- **Bekijken van de nieuwe standaard** gebeurt in het geheugen van de pagina: je eigen versie wordt pas aangepast als je Houd mijn versie of Gebruik de nieuwe standaard kiest. In deze weergave kun je niets aanpassen.
