const LESSEN = [
  {
    nummer: 1,
    titel: 'Het zonnestelsel',
    map: 'lessen/les1',
    secties: [
      { slug: 'zonnestelsel', titel: 'Ons zonnestelsel' },
      { slug: 'planeten', titel: 'De planeten' },
      { slug: 'dwergplaneten', titel: 'Dwergplaneten' },
      { slug: 'vorming', titel: 'Hoe zijn planeten gevormd?' },
      { slug: 'manen', titel: 'Manen' },
      { slug: 'zon', titel: 'De zon' },
      { slug: 'simulatie', titel: 'Hoe beïnvloedt de zon het leven op aarde?' },
      { slug: 'schaal', titel: 'De schaal van het heelal' },
      { slug: 'feedback', titel: 'Feedback' },
    ],
  },
  {
    nummer: 2,
    titel: 'Buitenaards leven',
    map: 'lessen/les2',
    secties: [
      { slug: 'heelal', titel: 'Waaruit bestaat het heelal?' },
      { slug: 'melkweg', titel: 'De Melkweg' },
      { slug: 'ster', titel: 'Het leven van een ster' },
      { slug: 'exoplaneten', titel: 'Wat zijn exoplaneten?' },
      { slug: 'buitenaardsleven', titel: 'Buitenaards leven' },
      { slug: 'simulatie', titel: 'Maak je eigen planeet' },
    ],
  },
];

const VERDIEPING = [
  { les: 1, slug: 'planeten', titel: 'Waarom is dit zo? De planeten', pad: 'verdieping/les1-planeten.html', ouders: ['planeten'] },
  { les: 1, slug: 'kleine-lichamen', titel: 'Kleine lichamen in ons zonnestelsel', pad: 'verdieping/les1-kleine-lichamen.html', ouders: ['zonnestelsel'] },
  { les: 1, slug: 'ontstaan', titel: 'Hoe is het zonnestelsel ontstaan?', pad: 'verdieping/les1-ontstaan.html', ouders: ['zonnestelsel'] },
  { les: 1, slug: 'overig', titel: 'Andere dingen in ons zonnestelsel', pad: 'verdieping/les1-overig.html', ouders: ['planeten'] },
  { les: 1, slug: 'wie-ben-ik', titel: 'Wie ben ik?', soort: 'spel', pad: 'verdieping/les1-wie-ben-ik.html', ouders: ['dwergplaneten'] },
  { les: 1, slug: 'uitleg', titel: 'Extra uitleg bij les 1', pad: 'verdieping/les1-uitleg.html', ouders: ['vorming', 'zon'] },
  { les: 1, slug: 'zonnewijzer', titel: 'Wat is een zonnewijzer?', pad: 'verdieping/les1-zonnewijzer.html', ouders: ['zon'] },
  { les: 1, slug: 'seizoenen', titel: 'Hoe ontstaan de seizoenen?', pad: 'verdieping/les1-seizoenen.html', ouders: ['simulatie'] },
  { les: 2, slug: 'extremen', titel: 'Waarom is dit onmogelijk?', pad: 'verdieping/les2-extremen.html', ouders: ['simulatie'] },
  { les: 2, slug: 'levenscyclus', titel: 'Hoe leeft en sterft een ster?', pad: 'verdieping/les2-levenscyclus.html', ouders: ['heelal', 'ster'] },
  { les: 2, slug: 'zwaartekracht', titel: 'Waarom blijft een grote groep sterren bij elkaar?', pad: 'verdieping/les2-zwaartekracht.html', ouders: ['heelal'] },
];

const SPELLEN = [
  { id: 'les1-planeten-manen', titel: 'Planeten met manen', les: 1, sectie: 'manen', prototype: true },
  { id: 'les1-zon', titel: 'De zon: waar of niet waar?', les: 1, sectie: 'zon', prototype: true },
  { id: 'les1-wie-ben-ik', titel: 'Wie ben ik?', les: 1, sectie: 'dwergplaneten', extra: 'wie-ben-ik', pad: 'verdieping/les1-wie-ben-ik.html?van=dwergplaneten', afmaken: true, prototype: true },
];

const Manifest = (() => {
  const les = (nummer) => LESSEN.find((item) => item.nummer === Number(nummer)) || null;

  const index = (nummer, slug) => {
    const gevonden = les(nummer);
    return gevonden ? gevonden.secties.findIndex((item) => item.slug === slug) : -1;
  };

  const sectie = (nummer, slug) => {
    const gevonden = les(nummer);
    return gevonden ? gevonden.secties.find((item) => item.slug === slug) || null : null;
  };

  const buur = (nummer, slug, verschil) => {
    const gevonden = les(nummer);
    const positie = index(nummer, slug);
    return gevonden && positie !== -1 ? gevonden.secties[positie + verschil] || null : null;
  };

  const pad = (nummer, slug) => `${les(nummer).map}/${slug}.html`;
  const eerstePad = (nummer) => pad(nummer, les(nummer).secties[0].slug);
  const afgerondPad = (nummer) => `${les(nummer).map}/afgerond.html`;
  const vergrendeldPad = (nummer, slug) =>
    `lessen/vergrendeld.html?les=${encodeURIComponent(nummer)}${slug ? `&sectie=${encodeURIComponent(slug)}` : ''}`;
  const paginaSleutel = (nummer, slug) => `les${nummer}/${slug}`;
  const standaardOpen = (nummer, slug) => index(nummer, slug) === 0;

  const extras = (nummer) => VERDIEPING.filter((item) => item.les === Number(nummer));
  const extraVoorSleutel = (sleutel) => VERDIEPING.find((item) => item.pad === `${sleutel}.html`) || null;
  const extraSlug = (item) => `extra-${item.slug}`;
  const extraOpen = (item, isOpen, toegang) =>
    item.ouders.some((ouder) => isOpen(ouder)) && !(toegang && toegang.get(extraSlug(item)) === false);
  const spelSlug = (spel) => `spel-${spel.id}`;
  const spelOpen = (spel, isOpen, toegang) => {
    if (spel.extra) {
      const extra = VERDIEPING.find((item) => item.les === spel.les && item.slug === spel.extra);
      return extra ? extraOpen(extra, isOpen, toegang) : true;
    }
    if (spel.sectie && !isOpen(spel.sectie)) return false;
    return !(toegang && toegang.get(spelSlug(spel)) === false);
  };
  const ingebouwdeSpellen = (nummer) => SPELLEN.filter((spel) => spel.les === Number(nummer) && !spel.extra);

  return {
    les,
    extras,
    extraVoorSleutel,
    extraSlug,
    extraOpen,
    spelSlug,
    spelOpen,
    ingebouwdeSpellen,
    sectie,
    index,
    volgende: (nummer, slug) => buur(nummer, slug, 1),
    vorige: (nummer, slug) => buur(nummer, slug, -1),
    pad,
    eerstePad,
    afgerondPad,
    vergrendeldPad,
    paginaSleutel,
    standaardOpen,
  };
})();
