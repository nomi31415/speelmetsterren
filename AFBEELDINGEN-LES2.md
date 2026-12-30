# Afbeeldingen les 2

Er zitten geen echte foto's in de bestanden. Zolang een bestand ontbreekt, staat er een vakje met een beschrijving van wat erin moet. Zet je een bestand met de juiste naam in de map, dan komt de foto automatisch in de plaats van het vakje.

Welk bestand waar staat, en de beschrijving, staat in `js/les-foto.js` (`LES_FOTO`). Daar kun je ook een pad of beschrijving aanpassen.

| Bestand | Pagina | Wat erin hoort | Zoek op images.nasa.gov |
|---|---|---|---|
| `afbeeldingen/les2/planetenstelsel.jpg` | Heelal | Kunstenaarsimpressie van een ver planetenstelsel: een ster met planeten | NASA exoplanet system artist concept |
| `afbeeldingen/les2/sterrenstelsel.jpg` | Heelal | Een spiraalstelsel zoals Andromeda | NASA Hubble spiral galaxy |
| `afbeeldingen/les2/sterrennevel.jpg` | Heelal | Een kleurrijke nevel met jonge sterren, bijvoorbeeld de Orionnevel | NASA Hubble Orion Nebula |
| `afbeeldingen/les2/melkweg.jpg` | De Melkweg (klikbare afbeelding) | De Melkweg van een afstand: platte spiraal, heldere bol in het midden, meerdere spiraalarmen. Gebruik een afbeelding met de verhouding 16 : 10 | NASA Milky Way artist concept Spitzer |
| `afbeeldingen/les2/zwartgat.jpg` | De Melkweg | De foto van Sagittarius A*: oranje ring rond een donkere schaduw. Deze foto komt van de Event Horizon Telescope en niet van NASA. Lees de licentie op de pagina van ESO | Event Horizon Telescope Sagittarius A* |
| `afbeeldingen/les2/protoster.jpg` | Het leven van een ster | Kunstenaarsimpressie van een babyster met een schijf van gas en stof | NASA protostar disk artist concept |
| `afbeeldingen/les2/volwassenster.jpg` | Het leven van een ster | De zon als volwassen ster | NASA Solar Dynamics Observatory sun |
| `afbeeldingen/les2/planetairenevel.jpg` | Het leven van een ster | Een planetaire nevel, bijvoorbeeld de Kattenoognevel | NASA Hubble planetary nebula Cat's Eye |
| `afbeeldingen/les2/krabnevel.jpg` | Het leven van een ster en de verdieping | De Krabnevel, rest van een supernova uit 1054 | NASA Hubble Crab Nebula |
| `afbeeldingen/les2/exoplaneetmethode.jpg` | Exoplaneten | Schema van de transitmethode met lichtgrafiek | NASA transit method exoplanet diagram |
| `afbeeldingen/les2/trappist.jpg` | Exoplaneten | Kunstenaarsimpressie van de 7 planeten van TRAPPIST-1 | NASA TRAPPIST-1 artist concept |
| `afbeeldingen/les2/mars.jpg` | Buitenaards leven | Het oppervlak van Mars, rode steenwoestijn | NASA Mars surface panorama |
| `afbeeldingen/les2/perseverance.jpg` | Buitenaards leven | De Perseverance-rover op Mars | NASA Perseverance rover Mars |
| `afbeeldingen/les2/lhs1140b.jpg` | Buitenaards leven | Kunstenaarsimpressie van LHS 1140 b | NASA LHS 1140 b artist concept |

Tips:
- Gebruik JPG, breed (ongeveer 1200 × 700) en houd elk bestand onder ongeveer 300 kB.
- Controleer bij elke afbeelding de licentie en de bronvermelding op de NASA-pagina. Ik heb niet gecontroleerd welke afbeeldingen vrij te gebruiken zijn.
- Zet de bron van elke afbeelding later in de Bronnen-lijst van de pagina (`js/bronnen.js`) of in `over.html`.

## De klikpunten op de Melkweg verplaatsen

De klikpunten staan in `js/melkweg-kaart.js`, bovenaan in `MELKWEG_KAART`. Elk punt heeft:

- `x` en `y`: de plek in procenten van de afbeelding. `x: 0` is links, `x: 100` is rechts, `y: 0` is boven, `y: 100` is onder.
- `titel` en `tekst`: wat in de popup staat.
- `id`: een unieke naam.

Je kunt punten toevoegen of weghalen zonder iets anders aan te passen. `verhouding` bepaalt de vorm van het kader (nu `16 / 10`). Gebruik een afbeelding met dezelfde verhouding, anders klopt de plek van de punten niet.

Zolang er geen foto staat, tekent de pagina zelf een spiraal als voorbeeld, zodat je de punten kunt controleren.
