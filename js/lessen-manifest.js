const LESSEN = [
  {
    nummer: 1,
    titel: 'Het zonnestelsel',
    map: 'lessen/les1',
    secties: [
      { slug: 'planeten', titel: 'De planeten' },
      { slug: 'vorming', titel: 'Hoe zijn planeten gevormd?' },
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

const SPELLEN = [
  { id: 'les1-planeten-manen', titel: 'Planeten met manen', les: 1, prototype: true },
  { id: 'les1-zon', titel: 'De zon: waar of niet waar?', les: 1, prototype: true },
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

  return {
    les,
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
