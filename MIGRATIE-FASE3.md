# Fase 3: simulatie, schaal en feedback

## Stap 1: database
1. Open Supabase, ga naar **SQL Editor** en kies **New query**.
2. Plak de hele inhoud van `supabase-migratie-fase3.sql` en klik op **Run**.
3. Je ziet "Success. No rows returned". Dit voegt een beoordelingskolom en een kolom `wants_to_know` ("Wat zou je nog meer willen weten?") toe aan `feedback` en vervangt de functie `submit_feedback`. Heb je het vorige SQL-bestand al uitgevoerd? Voer deze nieuwe versie dan opnieuw uit; dat kan zonder problemen.

## Stap 2: bestanden
Kopieer de bestanden uit deze map over je projectmap heen (zelfde mapnamen):
- `lessen/les1/simulatie.html`, `lessen/les1/schaal.html`, `lessen/les1/feedback.html`
- `js/simulatie.js`, `js/schaal-zoom.js`, `js/feedback.js`
- `css/style.css` (vervangt je huidige bestand; bevat ook alle Fase 2-opmaak)

Zorg dat Fase 2 (versie 3c) al in je map staat.

## Stap 3: sectie openen
De secties "Hoe beïnvloedt de zon het leven op aarde?", "De schaal van het heelal" en "Feedback" staan standaard dicht voor leerlingen. Open ze per klas in het docentendashboard.

## Testlijst
1. Sandbox: de zon en de Aarde draaien. Sleep op de ruimte om te draaien, scroll of knijp om te zoomen. Test ook de pijltjestoetsen en plus en min.
2. Schuif bij "De zon" de massa, de straal en de warmte. Kijk naar de kleur van de zon en naar de groene leefzone-ring.
3. Schuif bij "De Aarde" de afstand en de dampkring. Verwacht ongeveer: 150 miljoen km = 16 °C, 300 miljoen km = -59 °C, dampkring op 10 = 420 °C.
4. Klik op Asteroïde afvuren (inslag, de Aarde overleeft), Planeet afvuren (grote explosie, de Aarde spat uit elkaar) en Aarde stilzetten (de Aarde valt naar de zon). Klik op Aarde weer laten draaien om de baan te herstellen. Met Opnieuw beginnen zet je alles terug.
5. Op een laptop staat alles op één scherm, zonder scrollen in de bediening.
6. Zet "Beweging verminderen" aan: de sandbox start dan op pauze en de explosies zijn kleiner.
7. Schaal: scroll naar beneden. De zoom gaat van de Aarde naar het heelal. Test ook op een telefoon.
8. Feedback: alle drie de vakken zijn verplicht (gezichtje, opmerking en "Wat zou je nog meer willen weten?"). Klik op Versturen met een leeg vak: je krijgt een melding en het vak krijgt de cursor. Vul alles in en verstuur. Controleer in Supabase bij **Table Editor** > `feedback` of `message`, `rating` en `wants_to_know` gevuld zijn.
9. Zoek op "Neptunus", "dampkring", "leefzone" en "lichtjaar".

## Responsiveness
- Telefoon (390 px): de 3D-sandbox blijft bovenaan het scherm staan terwijl je de schuifjes onder de ruimte bedient. De kaarten van de schaalpagina staan onder de zoomtekening.
- Tablet staand (820 px) en liggend (1180 px): zelfde indeling als telefoon of laptop, afhankelijk van de breedte.
- Laptop (1280 px): de sandbox blijft naast de bediening staan bij scrollen.
- Alle schuifjes en knoppen zijn minstens 48 px hoog en werken met toetsenbord (pijltjestoetsen) en scherm-lezers.

## Afbeeldingen van NASA
Voor deze fase zijn geen afbeeldingen nodig. Alles is getekend met code.

## Chromebooks
De sandbox gebruikt three.js met lage-resolutie bollen, maximaal 1,5 keer de schermresolutie en maximaal 420 deeltjes voor explosies. Op apparaten met 4 GB geheugen of minder of 4 processorkernen of minder start hij met een lagere resolutie en zonder kantenvereffening. Als het beeld toch haperen gaat, verlaagt de sandbox zelf de resolutie. Als WebGL niet werkt, staat er een melding met de uitleg eronder.
Test het liefst één keer op een echte oudere Chromebook uit de klas en laat mij weten hoe het loopt.

## Notities
- De missies zijn verwijderd.
- De sandbox is een vereenvoudigd model, niet op schaal. Temperatuur = zonnewarmte (hangt af van afstand, straal en warmte van de zon) + broeikaseffect (dampkring). De zon en de Aarde trekken elkaar echt aan, daarom veranderen de banen als je de massa verandert. Met "Baan netjes rond houden" aan past de snelheid van de Aarde zich aan; zet dit uit om te zien wat er gebeurt zonder die hulp.
- Bij een botsing hangt de uitkomst af van de energie en de massa: kleine dingen blijven plakken, harde botsingen laten alles uit elkaar spatten, en alles wat in de zon valt verdampt.
- `js/simulatie.js` en `lessen/les1/simulatie.html` vervangen de oude schuifjes-simulatie. De oude SVG-opmaak is uit `css/style.css` gehaald.
- Teksten op deze pagina's zijn voorbeeldteksten. Je kunt ze vrij aanpassen in de HTML-bestanden.
- De beoordeling van leerlingen (1 tot 5) wordt bewaard bij het bericht. Docenten kunnen dit lezen in Fase 4.
- Realistische afbeeldingen voor de schaalreis (bijvoorbeeld de Melkweg) volgen later. De pagina is daar nog niet op aangepast.
