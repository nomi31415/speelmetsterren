Spelletjes.registreer(
  'les1-planeet-quiz',
  QuizMotor.maak({
    titel: 'Planeet of niet?',
    intro: 'Lees de vraag en kies ja of nee.',
    schudAntwoorden: false,
    hulp: {
      titel: 'Weet je het niet meer? Dit is het verschil',
      items: [
        { kop: 'Planeet', tekst: 'Een hemellichaam dat om een ster draait, bolvormig is en de enige is in zijn baan.' },
        { kop: 'Dwergplaneet', tekst: 'Draait om een ster en is bolvormig, maar deelt zijn baan met andere hemelobjecten.' },
        { kop: 'Ster', tekst: 'Een gloeiende bol gas die zelf licht geeft. Onze zon is een ster.' },
      ],
    },
    vragen: [
      { vraag: 'Is Mars een planeet?', kaart: { naam: 'Mars', soort: 'Rotsplaneet', afbeelding: 'afbeeldingen/planeten/mars.jpg', feiten: [['Draait om', 'de zon'], ['Straal', '3.390 km'], ['Jaar', '687 aarddagen'], ['Vorm', 'bolvormig']] }, antwoorden: ['Ja', 'Nee'], goed: 0, uitleg: 'Mars is bolvormig, draait om de zon en is de enige in zijn baan.' },
      { vraag: 'Is Pluto een planeet?', kaart: { naam: 'Pluto', soort: 'Klein hemellichaam ver weg, voorbij Neptunus', afbeelding: 'afbeeldingen/quiz/pluto.jpg', feiten: [['Draait om', 'de zon'], ['Straal', 'ongeveer 1.190 km'], ['Jaar', 'ongeveer 248 aardjaren'], ['Vorm', 'bolvormig'], ['Baan', 'gedeeld met andere hemelobjecten']] }, antwoorden: ['Ja', 'Nee'], goed: 1, uitleg: 'Pluto deelt zijn baan met andere hemelobjecten. Daarom is Pluto een dwergplaneet.' },
      { vraag: 'Is Saturnus een planeet?', kaart: { naam: 'Saturnus', soort: 'Gasreus met ringen', afbeelding: 'afbeeldingen/planeten/saturnus.jpg', feiten: [['Draait om', 'de zon'], ['Straal', '60.250 km'], ['Jaar', '29,4 aardjaren'], ['Vorm', 'bolvormig']] }, antwoorden: ['Ja', 'Nee'], goed: 0, uitleg: 'Saturnus is bolvormig, draait om de zon en is de enige in zijn baan. Dat hij ringen heeft, maakt niet uit.' },
      { vraag: 'Is Ceres een planeet?', kaart: { naam: 'Ceres', soort: 'Rotsbol tussen Mars en Jupiter', afbeelding: 'afbeeldingen/quiz/ceres.jpg', feiten: [['Draait om', 'de zon'], ['Straal', 'ongeveer 470 km'], ['Jaar', 'ongeveer 4,6 aardjaren'], ['Vorm', 'bolvormig'], ['Baan', 'gedeeld met heel veel planetoïden']] }, antwoorden: ['Ja', 'Nee'], goed: 1, uitleg: 'Ceres deelt zijn baan met heel veel andere objecten. Daarom is Ceres een dwergplaneet.' },
      { vraag: 'Is de maan een planeet?', kaart: { naam: 'De maan', soort: 'Natuurlijke satelliet van de aarde', afbeelding: 'afbeeldingen/quiz/maan.jpg', feiten: [['Draait om', 'de aarde'], ['Straal', '1.737 km'], ['Rondje om de aarde', 'ongeveer 27 dagen'], ['Vorm', 'bolvormig']] }, antwoorden: ['Ja', 'Nee'], goed: 1, uitleg: 'De maan draait niet om een ster, maar om de aarde. Daarom is de maan geen planeet.' },
      { vraag: 'Is een planetoïde met een onregelmatige vorm een planeet?', kaart: { naam: 'Planetoïde met een onregelmatige vorm', soort: 'Rotsblok in de ruimte', afbeelding: 'afbeeldingen/quiz/planetoide.jpg', feiten: [['Draait om', 'de zon'], ['Grootte', 'van enkele meters tot honderden kilometers'], ['Vorm', 'onregelmatig, een beetje als een aardappel']] }, antwoorden: ['Ja', 'Nee'], goed: 1, uitleg: 'Een planeet moet bolvormig zijn. Planetoïden hebben een onregelmatige vorm.' },
      { vraag: 'Is Eris een planeet?', kaart: { naam: 'Eris', soort: 'Klein hemellichaam heel ver weg, voorbij Pluto', afbeelding: 'afbeeldingen/quiz/eris.jpg', feiten: [['Draait om', 'de zon'], ['Straal', 'ongeveer 1.160 km'], ['Jaar', 'ongeveer 559 aardjaren'], ['Vorm', 'bolvormig'], ['Baan', 'gedeeld met andere hemelobjecten']] }, antwoorden: ['Ja', 'Nee'], goed: 1, uitleg: 'Eris deelt zijn baan met andere hemelobjecten. Daarom is Eris een dwergplaneet.' },
      { vraag: 'Is de aarde een planeet?', kaart: { naam: 'De aarde', soort: 'Rotsplaneet', afbeelding: 'afbeeldingen/planeten/aarde.jpg', feiten: [['Draait om', 'de zon'], ['Straal', '6.378 km'], ['Jaar', '365,25 aarddagen'], ['Vorm', 'bolvormig']] }, antwoorden: ['Ja', 'Nee'], goed: 0, uitleg: 'De aarde is bolvormig, draait om de zon en is de enige in zijn baan.' },
    ],
  }),
);
