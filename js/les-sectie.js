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
        : el('a', { class: 'knop les-knop', href: `${BASE}${Manifest.afgerondPad(nummer)}` }, 'Les afronden ›'),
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

  const initAfgerond = async () => {
    const gedaan = les.secties.filter((sectie) => bekeken.has(sleutel(sectie.slug))).length;
    const terug = el('a', { class: 'knop knop-groot', href: `${BASE}leerling.html` }, 'Terug naar je lessen');

    if (!alleOpenGedaan) {
      const volgende = openSecties.find((sectie) => !bekeken.has(sleutel(sectie.slug)));
      hoofd.replaceChildren(
        el('h1', {}, 'Je bent er bijna!'),
        el('p', { class: 'intro' }, 'Bekijk eerst alle onderdelen die nu open zijn. Dan krijg je je sterren.'),
        ...(volgende
          ? [el('a', { class: 'knop knop-groot', href: `${BASE}${Manifest.pad(nummer, volgende.slug)}` }, `Verder met: ${volgende.titel}`)]
          : []),
        terug,
      );
      return;
    }

    Voortgang.lesAfgerond(sessie.studentId, nummer, gedaan, les.secties.length).catch(() => {});

    let volgorde = 0;
    const sterren = el(
      'ul',
      { class: 'sterren', 'aria-label': `${gedaan} van ${les.secties.length} sterren verdiend` },
      ...les.secties.map((sectie) => {
        const verdiend = bekeken.has(sleutel(sectie.slug));
        const positie = verdiend ? volgorde++ : 0;
        return el(
          'li',
          { class: `ster${verdiend ? ' verdiend' : ''}`, style: `--i:${positie}` },
          LesNav.icoon('ster', 'ster-icoon'),
        );
      }),
    );

    const heleLes = gedaan === les.secties.length;
    hoofd.replaceChildren(
      el('h1', {}, 'Les afgerond!'),
      el('p', { class: 'intro' }, `Les ${nummer}: ${les.titel}`),
      sterren,
      el(
        'p',
        { class: 'afrond-tekst' },
        heleLes
          ? 'Geweldig! Je hebt de hele les gedaan.'
          : 'Goed gedaan! Je docent opent later de volgende onderdelen.',
      ),
      terug,
    );
  };

  if (pagina === 'afgerond') await initAfgerond();
  else initSectie();
})();
