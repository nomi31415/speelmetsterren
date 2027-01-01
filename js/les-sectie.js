(async () => {
  const pagina = document.body.dataset.pagina;
  const nummer = Number(document.body.dataset.les);
  const slug = document.body.dataset.sectie || null;
  const les = Manifest.les(nummer);
  const hoofd = document.getElementById('les-inhoud');
  if (!les || !hoofd) return;

  const toonFout = () =>
    hoofd.replaceChildren(
      el('p', { class: 'melding fout' }, 'Er ging iets mis met de verbinding. Probeer het zo nog eens.'),
      el('button', { class: 'knop', type: 'button', onclick: () => location.reload() }, 'Opnieuw proberen'),
    );

  const naarSlot = (sectie) => {
    location.replace(`${BASE}${Manifest.vergrendeldPad(nummer, sectie)}`);
    return new Promise(() => {});
  };

  let sessie;
  let voortgang;
  let toegang;
  let beschikbareLessen;

  try {
    sessie = await Student.vereis();
    [voortgang, toegang, beschikbareLessen] = await Promise.all([
      Voortgang.laden(sessie.studentId),
      Voortgang.toegang(sessie.studentId, nummer),
      Student.lessen(sessie.studentId),
    ]);
  } catch (fout) {
    void fout;
    toonFout();
    return;
  }

  if (!beschikbareLessen.some((item) => item.lesson_number === nummer)) {
    await naarSlot(null);
    return;
  }

  const isOpen = (sectieSlug) =>
    toegang.has(sectieSlug) ? toegang.get(sectieSlug) : Manifest.standaardOpen(nummer, sectieSlug);

  if (slug && !isOpen(slug)) {
    await naarSlot(slug);
    return;
  }

  const bekeken = new Set(voortgang.viewed);
  const sleutel = (sectieSlug) => Manifest.paginaSleutel(nummer, sectieSlug);

  if (slug) {
    Voortgang.bezoek(sessie.studentId, nummer, slug).catch(() => {});
    bekeken.add(sleutel(slug));
  }

  const openSecties = les.secties.filter((sectie) => isOpen(sectie.slug));
  const alleOpenGedaan = openSecties.length > 0 && openSecties.every((sectie) => bekeken.has(sleutel(sectie.slug)));

  LesNav.bouw({ les, huidige: slug, open: isOpen, bekeken });

  if (slug && Voorbeeld.isGesloten(nummer, slug)) {
    hoofd.prepend(el('p', { class: 'voorbeeld-merk voorbeeld-merk-groot', role: 'note' }, 'Dit onderdeel is voor jouw klas nog niet open. Alleen jij ziet het in de voorbeeldweergave.'));
  }

  const sectieLink = (sectie, tekst, secundair) => {
    const dicht = !isOpen(sectie.slug) || Voorbeeld.isGesloten(nummer, sectie.slug);
    return el(
      'a',
      {
        class: `knop les-knop${secundair ? ' knop-secundair' : ''}`,
        href: `${BASE}${Manifest.pad(nummer, sectie.slug)}`,
      },
      tekst,
      ...(dicht ? [LesNav.icoon('slot')] : []),
    );
  };

  const knoppenBalk = () => {
    const vorige = Manifest.vorige(nummer, slug);
    const volgende = Manifest.volgende(nummer, slug);
    return el(
      'nav',
      { class: 'les-knoppen', 'aria-label': 'Verder door de les' },
      ...(vorige ? [sectieLink(vorige, `‹ ${vorige.titel}`, true)] : []),
      volgende
        ? sectieLink(volgende, `${volgende.titel} ›`, false)
        : el('a', { class: 'knop les-knop', href: `${BASE}${Manifest.afgerondPad(nummer)}` }, 'Bekijk je sterren ›'),
    );
  };

  const initSectie = () => {
    const onderkant = document.getElementById('les-onderkant') || hoofd;
    if (alleOpenGedaan) {
      onderkant.append(
        el(
          'aside',
          { class: 'afrond-banner' },
          el('p', {}, 'Je hebt alle open onderdelen gedaan!'),
          el('a', { class: 'knop', href: `${BASE}${Manifest.afgerondPad(nummer)}` }, 'Bekijk je sterren'),
        ),
      );
    }
    onderkant.append(knoppenBalk());
  };

  const procent = (deel) => `${Math.round(deel * 100)}%`;
  const aantalTekst = (aantal) => String(aantal).replace('.', ',');

  const initAfgerond = async () => {
    const terug = el('a', { class: 'knop knop-groot', href: `${BASE}leerling.html` }, 'Terug naar je lessen');
    const uitslag = Sterren.bereken({ les: nummer, isOpen, bekeken, spellen: voortgang.games, toegang });
    const heleLes = uitslag.sterren === Sterren.MAX_STERREN;

    if (alleOpenGedaan) {
      Voortgang.lesAfgerond(sessie.studentId, nummer, uitslag.lezen.gedaan, les.secties.length).catch(() => {});
    }

    const nogTeLezen = uitslag.lezen.open.filter((sectie) => !bekeken.has(sleutel(sectie.slug)));
    const nogTeSpelen = uitslag.spellen.lijst.filter((item) => item.deel < 1);

    const lezenRegel = el(
      'li',
      {},
      el('strong', {}, `Lezen: ${uitslag.lezen.gedaan} van ${uitslag.lezen.totaal} onderdelen bekeken`),
      el('span', {}, `Dit telt voor ${procent(uitslag.gewichtLezen)} van je sterren.`),
      ...(nogTeLezen.length
        ? [
            el(
              'ul',
              { class: 'nog-doen' },
              ...nogTeLezen.map((sectie) => el('li', {}, el('a', { href: `${BASE}${Manifest.pad(nummer, sectie.slug)}` }, sectie.titel))),
            ),
          ]
        : []),
    );

    const spelRegel = uitslag.spellen.lijst.length
      ? el(
          'li',
          {},
          el('strong', {}, `Spelletjes en quizzen: ${procent(uitslag.spellen.deel)} goed`),
          el('span', {}, `Dit telt voor ${procent(uitslag.spellen.gewicht)} van je sterren. Je beste score telt.`),
          ...(nogTeSpelen.length
            ? [
                el(
                  'ul',
                  { class: 'nog-doen' },
                  ...nogTeSpelen.map((item) =>
                    el(
                      'li',
                      {},
                      el('a', { href: `${BASE}${item.spel.pad || Manifest.pad(nummer, item.spel.sectie)}` }, item.spel.titel),
                      item.gespeeld ? ` (beste score ${procent(item.deel)})` : ' (nog niet gespeeld)',
                    ),
                  ),
                ),
              ]
            : []),
        )
      : null;

    hoofd.replaceChildren(
      el('h1', {}, heleLes ? 'Les afgerond!' : 'Jouw sterren'),
      el('p', { class: 'intro' }, `Les ${nummer}: ${les.titel}`),
      Sterren.rij(uitslag.sterren),
      el('p', { class: 'afrond-tekst' }, `${aantalTekst(uitslag.sterren)} van de ${Sterren.MAX_STERREN} sterren`),
      el(
        'p',
        {},
        heleLes
          ? 'Geweldig! Je hebt alles gedaan.'
          : 'Lees alle onderdelen en speel de spelletjes om meer sterren te verdienen.',
      ),
      el('ul', { class: 'sterren-uitleg' }, lezenRegel, ...(spelRegel ? [spelRegel] : [])),
      terug,
    );
  };

  if (pagina === 'afgerond') await initAfgerond();
  else initSectie();
})();
