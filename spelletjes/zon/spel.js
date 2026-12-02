Spelletjes.registreer(
  'les1-zon',
  QuizMotor.maak({
    titel: 'De zon: waar of niet waar?',
    intro: 'Lees de zin en kies of hij waar is of niet waar.',
    schudAntwoorden: false,
    vragen: [
      { vraag: 'De zon is een ster.', antwoorden: ['Waar', 'Niet waar'], goed: 0, uitleg: 'De zon is de ster die het dichtst bij de aarde staat.' },
      { vraag: 'De zon is een planeet.', antwoorden: ['Waar', 'Niet waar'], goed: 1, uitleg: 'De zon is een ster. Planeten draaien om een ster.' },
      { vraag: 'De zon is een enorme bol van heet gas.', antwoorden: ['Waar', 'Niet waar'], goed: 0, uitleg: 'De zon heeft geen vaste grond zoals de aarde.' },
      { vraag: 'Het licht van de zon is ongeveer 8 minuten onderweg naar de aarde.', antwoorden: ['Waar', 'Niet waar'], goed: 0, uitleg: 'Het zonlicht doet er ongeveer 8 minuten over.' },
      { vraag: 'Je kunt zonder bescherming veilig in de zon kijken.', antwoorden: ['Waar', 'Niet waar'], goed: 1, uitleg: 'Kijk nooit recht in de zon. Dat is slecht voor je ogen.' },
      { vraag: 'De zon is groter dan alle planeten bij elkaar.', antwoorden: ['Waar', 'Niet waar'], goed: 0, uitleg: 'De zon is veel groter dan alle planeten samen.' },
    ],
  }),
);
