const BRONNEN = {
  'les1/zonnestelsel': [
    {
      kop: 'Het zonnestelsel op schaal',
      bronnen: [
        { tekst: 'Cermak, A. (25 september 2026). Solar System Facts. NASA Science.', url: 'https://science.nasa.gov/solar-system/solar-system-facts/#h-size-and-distance' },
      ],
    },
  ],
  'les1/zon': [
    {
      bronnen: [
        { tekst: 'Borst, D. (23 augustus 2024). Wat is een ster? Een stralende bol van plasma. Infoversum.', url: 'https://www.infoversum.nl/ster/' },
        { tekst: 'Scienceaq. (z.d.-a). Hoe kan de zon beïnvloeden wat er op aarde gebeurt?', url: 'https://nl.scienceaq.com/Astronomie/1007274904.html' },
      ],
    },
  ],
  'les1/planeten': [
    {
      bronnen: [
        { tekst: 'Tran, L. (28 oktober 2026). About the Planets. NASA Science.', url: 'https://science.nasa.gov/solar-system/planets/' },
        { tekst: 'Cermak, A. (25 september 2026). Solar System Facts. NASA Science.', url: 'https://science.nasa.gov/solar-system/solar-system-facts/#h-size-and-distance' },
        { tekst: 'Webwoordenboek. (z.d.). Hoeveel procent is water op de wereld?', url: 'https://webwoordenboek.nl/kenniscentrum/hoeveel-procent-is-water-op-de-wereld' },
      ],
    },
  ],
  'les1/dwergplaneten': [
    {
      bronnen: [
        { tekst: 'Scienceaq. (z.d.-b). Wat zijn de criteria voor iets in de ruimte om een planeet te zijn?', url: 'https://nl.scienceaq.com/Astronomie/1007280536.html' },
        { tekst: 'Kuuke. (30 december 2012). Dwergplaneten.', url: 'https://www.kuuke.nl/dwergplaneten/' },
      ],
    },
  ],
  'les1/manen': [
    {
      kop: 'Kraters op de maan',
      bronnen: [{ tekst: 'Barry, C. (23 juli 2026a). Moon Craters. NASA Science.', url: 'https://science.nasa.gov/moon/lunar-craters/' }],
    },
    {
      kop: 'Wat zijn maanfases?',
      bronnen: [
        { tekst: 'Barry, C. (15 december 2026b). Moon Phases. NASA Science.', url: 'https://science.nasa.gov/moon/moon-phases/' },
        { tekst: 'Starwalk. (z.d.). Maanfasenkalender: in welke fases staat de Maan nu?', url: 'https://starwalk.space/nl/moon-calendar#alle-maanfasen-op-volgorde' },
      ],
    },
  ],
  'verdieping/les1-kleine-lichamen': [
    {
      kop: 'Wat zijn planetoïden?',
      bronnen: [
        { tekst: 'Kuuke. (24 maart 2017). Asteroïden - feiten en informatie over asteroïden.', url: 'https://www.kuuke.nl/asteroiden-feiten-en-informatie-over-asteroiden/' },
        { tekst: 'Cermak, A. (16 januari 2025a). Chapter 1: The Solar System. NASA Science.', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter1-3/' },
        { tekst: 'Portillo. (z.d.). Asteroïden.', url: 'https://nl.meteorologiaenred.com/asteroïden.html' },
      ],
    },
    {
      kop: 'Wat zijn kometen?',
      bronnen: [
        { tekst: 'Starwalk. (1 september 2026). What Is a Comet? All About The Cosmic "Dirty Snowballs".', url: 'https://starwalk.space/en/news/what-are-comets' },
        { tekst: 'Talbert, T. (17 november 2023). What\u2019s the difference between asteroids, comets and meteors? We asked a NASA scientist: episode 16.', url: 'https://www.nasa.gov/directorates/smd/whats-the-difference-between-asteroids-comets-and-meteors-we-asked-a-nasa-scientist-episode-16/' },
        { tekst: 'Cermak, A. (16 januari 2025a). Chapter 1: The Solar System. NASA Science.', url: 'https://science.nasa.gov/learn/basics-of-space-flight/chapter1-3/' },
        { tekst: 'Cermak, A. (13 maart 2025b). Kuiper Belt Facts. NASA Science.', url: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/' },
      ],
    },
    {
      kop: 'Wat zijn de verschillen tussen meteoor, meteoriet en meteoroïde?',
      bronnen: [
        { tekst: 'Talbert, T. (17 november 2023). What\u2019s the difference between asteroids, comets and meteors? We asked a NASA scientist: episode 16.', url: 'https://www.nasa.gov/directorates/smd/whats-the-difference-between-asteroids-comets-and-meteors-we-asked-a-nasa-scientist-episode-16/' },
      ],
    },
  ],
};

(() => {
  const body = document.body;
  const params = new URLSearchParams(location.search);
  const isPagina = body.dataset.pagina === 'bronnen';

  const alsGroepen = (lijst) => (lijst || []).filter((groep) => groep.bronnen && groep.bronnen.length);

  const bouwLijst = (bronnen) =>
    el(
      'ul',
      { class: 'bron-lijst' },
      ...bronnen.map((bron) =>
        el('li', {}, `${bron.tekst} `, ...(bron.url ? [el('a', { href: bron.url, target: '_blank', rel: 'noopener' }, bron.url)] : [])),
      ),
    );

  if (isPagina) {
    const hoofd = document.getElementById('inhoud');
    const sleutel = params.get('sleutel') || '';
    const titel = (params.get('titel') || '').slice(0, 120);
    const terug = params.get('terug') || '';
    const veiligeTerug = /^\/(?!\/)[A-Za-z0-9/_.-]*\.html$/.test(terug) ? terug : `${BASE}leerling.html`;
    const groepen = alsGroepen(BRONNEN[sleutel]);

    hoofd.replaceChildren(
      el('p', {}, el('a', { class: 'knop knop-secundair', href: veiligeTerug }, '\u2039 Terug naar de pagina')),
      el('h1', {}, 'Waar hebben we onze informatie vandaan?'),
      ...(titel ? [el('p', { class: 'intro' }, `Bronnen bij: ${titel}`)] : []),
      ...(groepen.length
        ? groepen.flatMap((groep) => [...(groep.kop ? [el('h2', {}, groep.kop)] : []), bouwLijst(groep.bronnen)])
        : [el('p', { class: 'bron-leeg' }, 'Voor deze pagina zijn nog geen bronnen toegevoegd.')]),
    );
    return;
  }

  const hoofd = document.querySelector('main');
  const { les, sectie, sleutel: eigenSleutel } = body.dataset;
  if (!hoofd) return;

  const sleutel = sectie && les ? `les${les}/${sectie}` : eigenSleutel;
  if (!sleutel || !alsGroepen(BRONNEN[sleutel]).length) return;

  const kop = hoofd.querySelector('h1');
  const link = new URL(`${BASE}lessen/bronnen.html`, location.href);
  link.searchParams.set('sleutel', sleutel);
  link.searchParams.set('titel', kop ? kop.textContent.trim() : '');
  link.searchParams.set('terug', location.pathname);

  hoofd.after(
    el(
      'footer',
      { class: 'bronnen' },
      el('a', { class: 'bronnen-link', href: `${link.pathname}${link.search}` }, 'Waar hebben we onze informatie vandaan?'),
    ),
  );
})();
