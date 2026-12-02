Spelletjes.registreer(
  'les1-planeten-manen',
  QuizMotor.maak({
    titel: 'Planeten met manen',
    intro: 'Hoeveel weet jij over de manen van de planeten? Beantwoord de vragen zo snel en zo goed mogelijk.',
    vragen: [
      {
        vraag: 'Welke planeet heeft precies één maan?',
        antwoorden: ['Aarde', 'Mars', 'Venus', 'Mercurius'],
        goed: 0,
        uitleg: 'De aarde heeft één maan. Die noemen we gewoon "de maan".',
      },
      {
        vraag: 'Welke twee planeten hebben helemaal geen maan?',
        antwoorden: ['Mercurius en Venus', 'Aarde en Mars', 'Jupiter en Saturnus', 'Uranus en Neptunus'],
        goed: 0,
        uitleg: 'Mercurius en Venus hebben geen manen.',
      },
      {
        vraag: 'Hoeveel manen heeft Mars?',
        antwoorden: ['Geen', 'Eén', 'Twee', 'Honderd'],
        goed: 2,
        uitleg: 'Mars heeft twee kleine manen: Phobos en Deimos.',
      },
      {
        vraag: 'Om welke planeet draait de maan Titan?',
        antwoorden: ['Jupiter', 'Saturnus', 'Neptunus', 'Mars'],
        goed: 1,
        uitleg: 'Titan is de grootste maan van Saturnus.',
      },
      {
        vraag: 'Welke planeet heeft de manen Io, Europa, Ganymedes en Callisto?',
        antwoorden: ['Jupiter', 'Venus', 'Uranus', 'Aarde'],
        goed: 0,
        uitleg: 'Dit zijn de vier grote manen van Jupiter.',
      },
      {
        vraag: 'Om welke planeet draait de maan Triton?',
        antwoorden: ['Neptunus', 'Mercurius', 'Aarde', 'Mars'],
        goed: 0,
        uitleg: 'Triton is de grootste maan van Neptunus.',
      },
    ],
  }),
);
