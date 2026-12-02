# Afbeeldingen in fase 2

In deze fase zitten **geen echte NASA-foto's** in de bestanden. Ik kan geen afbeeldingen van NASA-websites binnenhalen en kan de licentie van een losse foto niet controleren. In plaats daarvan:

- De planeten en de zon worden met CSS getekend (kleurverlopen, strepen, een ring bij Saturnus). Dat is een nette plaatshouder, geen foto.
- Op dezelfde plek is een vakje voor een echte afbeelding. Zet je daar een bestand met de juiste naam neer, dan komt de foto automatisch bovenop de tekening. Staat er geen bestand, dan blijft de tekening zichtbaar.

## Waar welk bestand heen moet

| Bestand | Wat erin hoort | Vierkant, ongeveer |
| --- | --- | --- |
| `afbeeldingen/planeten/mercurius.jpg` | Foto of render van Mercurius, de planeet midden in beeld | 800 × 800 |
| `afbeeldingen/planeten/venus.jpg` | Venus | 800 × 800 |
| `afbeeldingen/planeten/aarde.jpg` | De aarde vanuit de ruimte | 800 × 800 |
| `afbeeldingen/planeten/mars.jpg` | Mars | 800 × 800 |
| `afbeeldingen/planeten/jupiter.jpg` | Jupiter | 800 × 800 |
| `afbeeldingen/planeten/saturnus.jpg` | Saturnus | 800 × 800 |
| `afbeeldingen/planeten/uranus.jpg` | Uranus | 800 × 800 |
| `afbeeldingen/planeten/neptunus.jpg` | Neptunus | 800 × 800 |
| `afbeeldingen/zon/zon.jpg` | De zon, bijvoorbeeld een opname van een zonnesatelliet | 1000 × 1000 |

Let op:
- De afbeelding wordt in een cirkel getoond. Snijd hem daarom vierkant bij, met de planeet in het midden. Bij Saturnus met ring wordt de ring afgesneden. Kies daar een uitsnede van alleen de schijf, of laat de CSS-tekening met ring staan.
- Gebruik JPG en houd elk bestand onder ongeveer 300 kB, zodat de pagina snel laadt op schoolwifi.

## Waar vind je ze

Zoek op `images.nasa.gov` (de beeld- en videobibliotheek van NASA) op de naam van de planeet of "Sun". Controleer bij elke afbeelding de pagina met de gegevens (de licentie en de bronvermelding), want niet alles op NASA-sites valt onder dezelfde regels. Zet de bron en de naam van de maker, als die er staat, in `over.html`.

Mogelijke bronnen voor de zon: de afbeeldingen van het Solar Dynamics Observatory (SDO) op de NASA-website. Ik heb niet gecontroleerd welke afbeeldingen vrij te gebruiken zijn.

## Andere plaatshouders

| Plek | Wat er hoort te komen |
| --- | --- |
| `lessen/les1/planeten.html`, onder "Wat is een zonnestelsel?" | Een geanimeerd plaatje van het zonnestelsel waarin de planeten rond de zon draaien. Nu staat er een eenvoudige CSS-animatie met drie banen. |
| `verdieping/woorden/zwaartekracht.html` | Een tekening van een appel die naar de aarde valt, met pijltjes die de aantrekkingskracht laten zien. |
