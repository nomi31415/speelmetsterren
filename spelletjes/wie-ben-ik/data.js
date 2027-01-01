const WieBenIkData = (() => {
  const VRAGEN = [
    { id: 'zonnestelsel', tekst: 'Zit je in ons zonnestelsel?' },
    { id: 'ster', tekst: 'Draai je om een ster?' },
    { id: 'planeet', tekst: 'Draai je om een planeet?' },
    { id: 'bol', tekst: 'Ben je bolvormig?' },
    { id: 'enig', tekst: 'Ben je de enige in je baan?' },
    { id: 'licht', tekst: 'Geef je zelf licht?' },
    { id: 'staart', tekst: 'Heb je een staart?' },
    { id: 'ringen', tekst: 'Heb je ringen?' },
    { id: 'manen', tekst: 'Heb je zelf manen?' },
    { id: 'melk', tekst: 'Zit je in de Melkweg?' },
    { id: 'staan', tekst: 'Kun je op jou staan?' },
    { id: 'dichter', tekst: 'Ben je dichter bij de zon dan de aarde?' },
    { id: 'groter', tekst: 'Ben je groter dan de aarde?' },
    { id: 'gas', tekst: 'Bestaat een groot deel van jou uit gas?' },
    { id: 'kraters', tekst: 'Heb je veel kraters?' },
    { id: 'gordel', tekst: 'Zit je tussen Mars en Jupiter?' },
    { id: 'vroeger', tekst: 'Was je vroeger een planeet, maar nu niet meer?' },
    { id: 'eb', tekst: 'Veroorzaak je eb en vloed op aarde?' },
    { id: 'myth', tekst: 'Heb je een naam uit een mythe?' },
    { id: 'oog', tekst: 'Kunnen mensen je zien zonder telescoop?' },
    { id: 'sonde', tekst: 'Ben je bezocht door een ruimtesonde?' },
    { id: 'leven', tekst: 'Is er leven op jou?' },
    { id: 'vrienden', tekst: 'Heb je vrienden?' },
    { id: 'meermanen', tekst: 'Heb je meerdere manen?' },
    { id: 'kleuren', tekst: 'Heb je meerdere kleuren?' },
    { id: 'dampkring', tekst: 'Heb je een dikke atmosfeer?' },
    { id: 'verder', tekst: 'Ben je verder van de zon dan Pluto?' },
  ];

  const GROEPEN = [
    { titel: 'Plek', ids: ['zonnestelsel', 'melk', 'ster', 'planeet', 'gordel', 'dichter', 'verder', 'enig'] },
    { titel: 'Vorm', ids: ['bol', 'ringen', 'staart', 'kraters', 'groter', 'kleuren'] },
    { titel: 'Materiaal', ids: ['licht', 'gas', 'staan', 'dampkring', 'vroeger'] },
    { titel: 'Manen', ids: ['manen', 'meermanen'] },
    { titel: 'Overig', ids: ['eb', 'myth', 'leven', 'vrienden', 'oog', 'sonde'] },
  ];

  GROEPEN.flatMap((groep) => groep.ids).forEach((id) => {
    if (!VRAGEN.some((vraag) => vraag.id === id)) throw new Error(`Onbekende vraag ${id}`);
  });
  if (GROEPEN.flatMap((groep) => groep.ids).length !== VRAGEN.length) throw new Error('Niet elke vraag zit in een groep');

  const bol = (kleur, extra = '', r = 40) => `<circle cx="85" cy="85" r="${r}" fill="${kleur}"/>${extra}`;
  const banden = (kleuren, r = 40) =>
    kleuren.map((kleur, i) => `<rect x="${85 - r}" y="${85 - r + (i * 2 * r) / kleuren.length}" width="${2 * r}" height="${(2 * r) / kleuren.length + 0.5}" fill="${kleur}" clip-path="url(#k${r})"/>`).join('');
  const bolBanden = (kleuren, r = 40, extra = '') =>
    `<defs><clipPath id="k${r}"><circle cx="85" cy="85" r="${r}"/></clipPath></defs>${banden(kleuren, r)}${extra}`;
  const krater = (x, y, r, kleur = 'rgba(0,0,0,0.22)') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${kleur}"/>`;
  const ring = (kleur, rx = 72, ry = 15, draai = -18, breed = 6) =>
    `<ellipse cx="85" cy="85" rx="${rx}" ry="${ry}" fill="none" stroke="${kleur}" stroke-width="${breed}" transform="rotate(${draai} 85 85)"/>`;
  const klont = (kleur, d) => `<path d="${d}" fill="${kleur}"/>${krater(78, 80, 6)}${krater(98, 92, 4)}${krater(88, 70, 3)}`;
  const ster = (kleur, glans) =>
    `<circle cx="85" cy="85" r="62" fill="${glans}" opacity="0.25"/><circle cx="85" cy="85" r="50" fill="${glans}" opacity="0.35"/><circle cx="85" cy="85" r="38" fill="${kleur}"/>`;
  const kleinRodeSter = '<circle cx="148" cy="28" r="14" fill="#d9573f"/>';

  const LICHAMEN = [
    { naam: 'Mercurius', soort: 'Planeet', weet: 'Mercurius is de kleinste planeet en staat het dichtst bij de zon.', a: 'JJNJJNNNNJJJNNJNNNJJJNJNNNN', tekening: PlaneetTekeningen.tekening('mercurius') },
    { naam: 'Venus', soort: 'Planeet', weet: 'Op Venus is het ruim 460 graden. Dat komt door de dikke dampkring.', a: 'JJNJJNNNNJJJNNNNNNJJJNJNNJN', tekening: PlaneetTekeningen.tekening('venus') },
    { naam: 'De aarde', soort: 'Planeet', weet: 'De aarde is de enige planeet waarop we zeker weten dat er leven is.', a: 'JJNJJNNNJJJNNNNNNNN?JJJNJJN', tekening: PlaneetTekeningen.tekening('aarde') },
    { naam: 'Mars', soort: 'Planeet', weet: 'Mars is de rode planeet. Het ijzer in het stof maakt hem roestrood.', a: 'JJNJJNNNJJJNNNJNNNJJJNJJNNN', tekening: PlaneetTekeningen.tekening('mars') },
    { naam: 'Jupiter', soort: 'Planeet', weet: 'Jupiter is de grootste planeet van ons zonnestelsel.', a: 'JJNJJNNJJJNNJJNNNNJJJNJJJJN', tekening: PlaneetTekeningen.tekening('jupiter') },
    { naam: 'Saturnus', soort: 'Planeet', weet: 'Saturnus heeft prachtige ringen van ijs en stof.', a: 'JJNJJNNJJJNNJJNNNNJJJNJJJJN', tekening: PlaneetTekeningen.tekening('saturnus') },
    { naam: 'Uranus', soort: 'Planeet', weet: 'Uranus draait op zijn zij, als een bal die over de grond rolt.', a: 'JJNJJNNJJJNNJNNNNNJ?JNJJNJN', tekening: PlaneetTekeningen.tekening('uranus') },
    { naam: 'Neptunus', soort: 'Planeet', weet: 'Neptunus is de verste planeet van de zon en heeft de hardste wind.', a: 'JJNJJNNJJJNNJNNNNNJNJNJJNJN', tekening: PlaneetTekeningen.tekening('neptunus') },
    { naam: 'Pluto', soort: 'Dwergplaneet', weet: 'Pluto was de negende planeet, maar is sinds 2006 een dwergplaneet.', a: 'JJNJNNNNJJJNNNJNJNJNJNJJJNN', tekening: bol('#b89d86', '<path d="M78 76 q8 -10 16 0 q8 -10 14 4 q0 14 -14 22 q-14 -8 -16 -26z" fill="#ecdfce"/>', 28) },
    { naam: 'Ceres', soort: 'Dwergplaneet', weet: 'Ceres is de enige dwergplaneet tussen Mars en Jupiter.', a: 'JJNJNNNNNJJNNNJJJNJNJNJNNNN', tekening: bol('#8a8a8a', krater(70, 72, 5) + krater(96, 78, 7) + krater(84, 100, 4) + '<circle cx="104" cy="70" r="3" fill="#f2f2f2"/>', 26) },
    { naam: 'Eris', soort: 'Dwergplaneet', weet: 'Eris is bijna even groot als Pluto en veel verder weg.', a: 'JJNJNNNNJJJNNN?NNNJNNNJNNNJ', tekening: bol('#dcdcdc', krater(76, 84, 5, 'rgba(0,0,0,0.12)'), 28) },
    { naam: 'Makemake', soort: 'Dwergplaneet', weet: 'Makemake is een dwergplaneet ver voorbij Neptunus, in de Kuipergordel.', a: 'JJNJNNNNJJJNNN?NNNJNNNJNNNJ', tekening: bol('#c9825a', krater(94, 88, 5, 'rgba(0,0,0,0.15)'), 27) },
    { naam: 'De maan', soort: 'Maan', weet: 'De maan draait om de aarde en is vol kraters door meteorietinslagen.', a: 'JNJJJNNNNJJNNNJNNJNJJNJNNNN', tekening: bol('#c8c8c8', krater(68, 68, 9) + krater(102, 80, 6) + krater(88, 108, 11) + krater(62, 100, 4), 42) },
    { naam: 'Titan', soort: 'Maan', weet: 'Titan is een maan van Saturnus met een dikke oranje dampkring.', a: 'JNJJJNNNNJJNNNNNNNJNJ?JNNJN', tekening: `<circle cx="85" cy="85" r="46" fill="#e0a64c" opacity="0.35"/>${bol('#d19a45', '<path d="M52 82 q33 -10 66 0" fill="none" stroke="#f0c377" stroke-width="4" opacity="0.7"/>', 38)}` },
    { naam: 'Io', soort: 'Maan', weet: 'Io is een maan van Jupiter met meer actieve vulkanen dan welk ander hemellichaam ook.', a: 'JNJJJNNNNJJNNNNNNNJNJNJNJNN', tekening: bol('#e8d35a', '<circle cx="72" cy="76" r="6" fill="#c9602c"/><circle cx="100" cy="94" r="5" fill="#8a3b1c"/><circle cx="84" cy="106" r="4" fill="#c9602c"/><circle cx="102" cy="68" r="3" fill="#f4f0d0"/>', 38) },
    { naam: 'Europa', soort: 'Maan', weet: 'Europa is een maan van Jupiter met onder het ijs waarschijnlijk een oceaan.', a: 'JNJJJNNNNJJNNNNNNNJNJ?JNJNN', tekening: bol('#e6dccb', '<path d="M60 72 L98 84 L110 100 M70 100 L96 70 M58 88 L80 98" fill="none" stroke="#a0623b" stroke-width="2.5" opacity="0.8"/>', 38) },
    { naam: 'Komeet Halley', soort: 'Komeet', weet: 'De komeet van Halley komt ongeveer elke 76 jaar langs de aarde.', a: 'JJNNNNJNNJJ?NNNNNNNJJNJNNNN', tekening: '<path d="M96 80 L168 40 L168 56 Z" fill="#a8dcff" opacity="0.55"/><path d="M96 88 L168 80 L168 100 Z" fill="#a8dcff" opacity="0.35"/><path d="M96 94 L168 122 L168 132 Z" fill="#a8dcff" opacity="0.25"/><path d="M70 76 q12 -14 28 -4 q12 12 2 26 q-16 12 -30 0 q-8 -10 0 -22z" fill="#c4bdae"/>' },
    { naam: 'Bennu', soort: 'Planetoïde', weet: 'Bennu is een planetoïde. Een ruimtesonde heeft er stof van naar de aarde gebracht.', a: 'JJNNNNNNNJJ?NNJNNNJNJNJNNNN', tekening: klont('#5c5a58', 'M60 90 q-6 -26 18 -36 q26 -10 38 10 q10 22 -8 36 q-24 14 -42 -2z') },
    { naam: 'Eros', soort: 'Planetoïde', weet: 'Eros is een planetoïde in de vorm van een langgerekte aardappel.', a: 'JJNNNNNNNJJNNNJNNNJNJNJNNNN', tekening: klont('#a08a72', 'M36 96 q-6 -24 22 -30 q40 -14 70 -4 q16 10 -4 26 q-34 22 -66 14 q-14 -2 -22 -6z') },
    { naam: 'De zon', soort: 'Ster', weet: 'De zon is een ster: een gloeiende bol gas die zelf licht geeft.', a: 'JNNJ?JNNNJN?JJNNNJNJJNJNN?N', tekening: ster('#ffd24d', '#ffb347') },
    { naam: 'Sirius', soort: 'Ster', weet: 'Sirius is de helderste ster aan de nachtelijke hemel.', a: 'NNNJ?JNNNJNNJJNNNNNJNNJNN?J', tekening: ster('#dfeaff', '#9ec2ff') },
    { naam: 'TRAPPIST-1e', soort: 'Exoplaneet', weet: 'TRAPPIST-1e is een exoplaneet: een planeet die om een andere ster draait dan de zon.', a: 'NJNJJNN??J?NN??NNNNNN?J???J', tekening: `${bol('#4f8fb8', '<path d="M62 74 q18 -14 36 2 q-6 18 -22 20 q-16 -8 -14 -22z" fill="#6fae7c"/>', 34)}${kleinRodeSter}` },
    { naam: 'Proxima b', soort: 'Exoplaneet', weet: 'Proxima b draait om Proxima Centauri, de dichtstbijzijnde ster na de zon.', a: 'NJNJJNN??J?N???NNNNNN?J???J', tekening: `${bol('#a97a5c', krater(74, 80, 5) + krater(96, 96, 6), 32)}${kleinRodeSter}` },
    { naam: '51 Pegasi b', soort: 'Exoplaneet', weet: '51 Pegasi b was de eerste exoplaneet die rond een ster zoals de zon werd gevonden.', a: 'NJNJJNN??JNNJJNNNNNNN?J??JJ', tekening: `${bolBanden(['#f0b070', '#d98a4a', '#f4c487', '#c97a3e'], 40)}<circle cx="150" cy="26" r="14" fill="#ffd24d"/>` },
  ];

  LICHAMEN.forEach((lichaam) => {
    if (lichaam.a.length !== VRAGEN.length) throw new Error(`Antwoorden kloppen niet voor ${lichaam.naam}`);
  });

  const SOORTEN = ['Planeet', 'Dwergplaneet', 'Maan', 'Planetoïde', 'Komeet', 'Ster', 'Exoplaneet', 'Iets anders'];
  const ANTWOORD = { J: 'Ja', N: 'Nee', '?': 'Weet ik niet' };

  const antwoord = (lichaam, vraagId) => {
    const positie = VRAGEN.findIndex((vraag) => vraag.id === vraagId);
    return ANTWOORD[lichaam.a[positie]];
  };

  return { VRAGEN, GROEPEN, LICHAMEN, SOORTEN, antwoord };
})();
