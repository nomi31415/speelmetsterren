const PLANEET_TEKSTEN = {
  uitkomsten: {
    leefbaar: { titel: 'Leefbaar! Hier kan leven ontstaan', icoon: '🌍' },
    bijna: { titel: 'Bijna leefbaar', icoon: '🌤️' },
    moeilijk: { titel: 'Een zware plek voor leven', icoon: '🪨' },
    oceaan: { titel: 'Een wereld vol water', icoon: '🌊' },
    bevroren: { titel: 'Een bevroren wereld', icoon: '🧊' },
    verbrand: { titel: 'Een verschroeide wereld', icoon: '🔥' },
    broeikas: { titel: 'Een hel vol broeikasgas', icoon: '🌋' },
    verstikt: { titel: 'Te weinig lucht', icoon: '💨' },
    gasbol: { titel: 'Een gasreus: geen vaste grond', icoon: '🪐' },
  },

  temperatuur: {
    leefbaar: 'Gemiddeld is het hier {t}. Dat is precies warm genoeg om water vloeibaar te houden.',
    bijna: 'Gemiddeld is het hier {t}. Dat is bijna goed, maar nog niet helemaal.',
    moeilijk: 'Gemiddeld is het hier {t}. Dat lijkt op een plek waar leven het erg zwaar zou hebben.',
    oceaan: 'Gemiddeld is het hier {t}. Het ijs smelt en er ontstaat een enorme oceaan.',
    bevroren: 'Gemiddeld is het hier {t}. Dat is onder het vriespunt, dus alle water is ijs.',
    verbrand: 'Gemiddeld is het hier {t}. Dat is boven het kookpunt van water, dus het water kookt weg.',
    broeikas: 'Gemiddeld is het hier {t}. De dikke lucht houdt alle warmte vast, zelfs heter dan op Mercurius.',
    verstikt: 'Gemiddeld is het hier {t}. De temperatuur is prima, maar er is te weinig lucht.',
    gasbol: 'De buitenste wolken zijn ongeveer {t}. Een gasreus heeft geen vaste grond om op te staan.',
  },

  zone: {
    dichtbij: 'Je planeet staat te dicht bij zijn ster. De leefbare zone van deze ster ligt verder weg.',
    veraf: 'Je planeet staat te ver van zijn ster. De leefbare zone van deze ster ligt dichterbij.',
    goed: 'Je planeet staat in de leefbare zone van zijn ster.',
  },

  water: {
    geen: 'Er is geen vloeibaar water. Zonder water kan leven zoals wij het kennen niet bestaan.',
    ijs: 'Er is wel water, maar het is bevroren.',
    kookt: 'Het water kookt of verdampt, dus er blijft niets over.',
    veel: 'Er kan vloeibaar water zijn: meren, rivieren en oceanen.',
    gas: 'Een gasbol heeft geen vaste grond waar water op kan blijven liggen.',
  },

  atmosfeer: {
    geen: 'Zonder atmosfeer is er geen bescherming tegen straling en kleine meteorieten.',
    dun: 'De dunne atmosfeer houdt bijna geen warmte vast en beschermt maar een beetje.',
    aarde: 'De atmosfeer houdt de warmte vast en beschermt tegen schadelijke straling.',
    dik: 'De atmosfeer is zo dik en giftig dat de druk enorm is en geen warmte kan ontsnappen.',
    verlorenActiviteit: 'De uitbarstingen van de actieve ster hebben een deel van de atmosfeer weggeblazen.',
    verloren: 'Je planeet is zo klein dat de zwaartekracht de lucht niet kan vasthouden. De atmosfeer is de ruimte in ontsnapt.',
  },

  ster: {
    rood: 'Een rode dwerg is zwak: je planeet moet er heel dichtbij staan. Daar kan de ster wel uitbarstingen hebben.',
    blauw: 'Een blauwe reus brandt zo fel dat hij maar kort leeft. Voor leven is meestal te weinig tijd om te ontstaan.',
  },

  seizoen: {
    extreem: 'Door de scheve as zijn de seizoenen extreem: in de zomer wordt het {z}, in de winter {w}.',
    plat: 'De as ligt bijna plat, zoals bij Uranus. Het ene halfrond heeft maandenlang zon, het andere maandenlang nacht.',
    maan: 'Een grote maan houdt de ashelling stabiel, dus de seizoenen blijven rustiger.',
  },

  activiteit: {
    uitbarsting: 'De ster is actief en schiet uitbarstingen af.',
    schroei: 'Zo dicht bij een actieve ster wordt de kant die naar de ster wijst geschroeid.',
  },

  baan: {
    uitersten: 'Je planeet draait in een langgerekte baan. Op het dichtste punt is het {a}, op het verste punt {b}.',
  },

  onmogelijk: {
    'gasbol-klein': 'Een gasplaneet zo klein bestaat niet. Gas blijft alleen vastzitten bij hele grote planeten.',
    'ijs-te-heet': 'IJs kan niet bestaan bij zulke hoge temperaturen. Het zou meteen smelten en verdampen.',
    'in-de-ster': 'Je planeet zit midden in de ster. Daar kan een planeet niet bestaan.',
    kop: 'Dit kan in het echt niet',
    link: 'Waarom is dit onmogelijk?',
  },

  zwaartekracht: {
    hoog: 'De zwaartekracht is enorm. Alles zou zwaar zijn en veel levensvormen zouden het niet volhouden.',
  },

  baanBediening: {
    speel: 'Speel baan af',
    pauze: 'Pauzeer baan',
    plek: 'Plek in de baan',
    nu: 'Nu: {a} AE van de ster',
  },

  ashelling: [
    { tot: 3, tekst: 'Recht, bijna geen seizoenen.' },
    { tot: 30, tekst: 'Zoals de aarde (23°): milde seizoenen.' },
    { tot: 60, tekst: 'Scheef: stevige seizoenen.' },
    { tot: 91, tekst: 'Bijna plat, zoals Uranus: extreme seizoenen.' },
  ],

  meters: [
    { sleutel: 'water', naam: 'Water', icoon: '💧' },
    { sleutel: 'temperatuur', naam: 'Temperatuur', icoon: '🌡️' },
    { sleutel: 'bescherming', naam: 'Bescherming', icoon: '🛡️' },
  ],

  leefbaarheid: {
    naam: 'Leefbaarheid',
    waarde: [
      { vanaf: 80, tekst: 'Een droomplek voor leven' },
      { vanaf: 55, tekst: 'Er is een kans op leven' },
      { vanaf: 30, tekst: 'Alleen de sterkste microben redden het' },
      { vanaf: 1, tekst: 'Bijna geen kans op leven' },
      { vanaf: 0, tekst: 'Hier kan geen leven bestaan' },
    ],
  },
};
