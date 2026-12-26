const PresentatieBeheer = (() => {
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const api = () => Presentatie;
  let dialoog = null;
  let inhoud = null;
  let melding = '';
  let versies = null;
  let voorstellen = null;

  const gelijk = (een, twee) => JSON.stringify(een) === JSON.stringify(twee);
  const kopie = (waarde) => JSON.parse(JSON.stringify(waarde));

  const datum = (tekst) => {
    const waarde = new Date(tekst);
    return Number.isNaN(waarde.getTime()) ? '' : waarde.toLocaleString('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  };

  const verschillen = (voorstel) => {
    const concept = api().gegevens();
    const lijst = [];
    (voorstel.data || []).forEach((les) => {
      const eigenLes = concept.find((item) => item.les === les.les);
      if (!eigenLes) return;
      les.afleveringen.forEach((aflevering) => {
        const eigen = eigenLes.afleveringen.find((item) => item.id === aflevering.id);
        if (!eigen) {
          lijst.push({ les: les.les, aflevering, nieuw: true, titel: aflevering.titel, dias: [] });
          return;
        }
        const gewijzigd = [];
        aflevering.dias.forEach((dia, positie) => {
          if (eigen.dias.some((andere) => gelijk(andere, dia))) return;
          gewijzigd.push({ dia, positie, vorige: aflevering.dias.slice(0, positie) });
        });
        if (gewijzigd.length) lijst.push({ les: les.les, aflevering, nieuw: false, titel: aflevering.titel, dias: gewijzigd });
      });
    });
    return lijst;
  };

  const neemDiaOver = (verschil, item) => {
    const data = kopie(api().gegevens());
    const les = data.find((deel) => deel.les === verschil.les);
    const aflevering = les.afleveringen.find((deel) => deel.id === verschil.aflevering.id);
    const nieuw = kopie(item.dia);
    const zelfde = aflevering.dias.findIndex((dia) => dia.titel === nieuw.titel);
    if (zelfde >= 0) {
      aflevering.dias[zelfde] = nieuw;
    } else {
      let invoegen = 0;
      for (let teller = item.vorige.length - 1; teller >= 0; teller -= 1) {
        const plek = aflevering.dias.findIndex((dia) => gelijk(dia, item.vorige[teller]));
        if (plek >= 0) {
          invoegen = plek + 1;
          break;
        }
      }
      aflevering.dias.splice(invoegen, 0, nieuw);
    }
    return data;
  };

  const neemAflevering = (verschil) => {
    const data = kopie(api().gegevens());
    data.find((deel) => deel.les === verschil.les).afleveringen.push(kopie(verschil.aflevering));
    return data;
  };

  const zet = (data, tekst) => {
    if (!api().zetConcept(data)) {
      melding = 'Dit lukt niet.';
    } else {
      melding = tekst;
    }
    bouw();
  };

  const laadLijsten = async () => {
    const [{ data: v }, { data: p }] = await Promise.all([
      db.from('presentation_versions').select('id, label, published_by_email, published_at, data').order('published_at', { ascending: false }).limit(40),
      db.from('presentation_proposals').select('user_id, email, toelichting, updated_at, data').order('updated_at', { ascending: false }),
    ]);
    versies = v || [];
    voorstellen = p || [];
  };

  const publiceer = async (label) => {
    melding = 'Bezig met publiceren…';
    bouw();
    const bewaard = await api().spoel();
    if (!bewaard) {
      melding = 'Het concept kon niet worden bewaard, dus er is niets gepubliceerd. Probeer het zo nog eens.';
      bouw();
      return;
    }
    const { error } = await db.rpc('publish_presentation', { p_label: label });
    if (error) {
      melding = 'Publiceren lukt niet. Controleer of de nieuwste SQL-migratie is uitgevoerd.';
      bouw();
      return;
    }
    api().naPubliceren(api().gegevens());
    await laadLijsten();
    melding = 'Gepubliceerd. Docenten zien de nieuwe versie bij hun volgende bezoek.';
    bouw();
  };

  const versieKaart = (versie) =>
    maak(
      'li',
      { class: 'pr-beheer-rij' },
      maak('div', {}, maak('strong', {}, versie.label || 'Zonder omschrijving'), maak('small', {}, `${datum(versie.published_at)} · ${versie.published_by_email || 'onbekend'}`)),
      maak('button', { class: 'pr-knop', type: 'button', onclick: async () => {
        if (!(await Dialoog.bevestig('Weet je zeker dat je deze versie in het concept zet? Het huidige concept wordt dan overschreven. Daarna kun je hem publiceren.', { titel: 'Zet in concept', ok: 'Zet in concept', gevaar: true }))) return;
        zet(kopie(versie.data), 'De eerdere versie staat nu in het concept. Publiceer hem als je hem weer voor alle docenten wilt gebruiken.');
      } }, 'Zet in concept'),
    );

  const voorstelKaart = (voorstel) => {
    const lijst = verschillen(voorstel);
    return maak(
      'li',
      { class: 'pr-beheer-voorstel' },
      maak('div', { class: 'pr-beheer-kop' }, maak('strong', {}, voorstel.email || 'Een docent'), maak('small', {}, datum(voorstel.updated_at))),
      voorstel.toelichting ? maak('p', { class: 'pr-beheer-toelichting' }, `“${voorstel.toelichting}”`) : null,
      lijst.length === 0 ? maak('p', { class: 'hint' }, 'Alles uit dit voorstel staat al in het concept.') : null,
      ...lijst.map((verschil) =>
        maak(
          'div',
          { class: 'pr-beheer-afl' },
          maak('h4', {}, verschil.nieuw ? `Nieuwe aflevering: ${verschil.titel}` : verschil.titel),
          verschil.nieuw
            ? maak('button', { class: 'pr-knop', type: 'button', onclick: () => zet(neemAflevering(verschil), 'De aflevering staat in het concept.') }, 'Hele aflevering overnemen')
            : maak(
                'ul',
                {},
                ...verschil.dias.map((item) =>
                  maak(
                    'li',
                    {},
                    maak('span', {}, `Dia ${item.positie + 1}: ${item.dia.titel}`),
                    maak('button', { class: 'pr-knop', type: 'button', onclick: () => zet(neemDiaOver(verschil, item), 'De dia staat in het concept.') }, 'Overnemen'),
                  ),
                ),
              ),
        ),
      ),
      maak('div', { class: 'pr-beheer-acties' }, maak('button', { class: 'pr-knop pr-knop-stil', type: 'button', onclick: async () => {
        if (!(await Dialoog.bevestig('Dit voorstel verwijderen? De docent houdt zijn eigen versie.', { titel: 'Voorstel verwijderen', ok: 'Verwijderen', gevaar: true }))) return;
        await db.from('presentation_proposals').delete().eq('user_id', voorstel.user_id);
        await laadLijsten();
        bouw();
      } }, 'Voorstel afwijzen')),
    );
  };

  const bouw = () => {
    if (!inhoud) return;
    const omschrijving = document.createElement('input');
    omschrijving.type = 'text';
    omschrijving.maxLength = 120;
    omschrijving.placeholder = 'Korte omschrijving, bijvoorbeeld: nieuwe dia’s over de zon';
    omschrijving.setAttribute('aria-label', 'Omschrijving van deze publicatie');
    const heeft = api().heeftConcept();
    inhoud.replaceChildren(
      ...[
        maak('div', { class: 'pr-beheer-kopbalk' }, maak('h2', {}, 'Publiceren en beheer'), maak('button', { class: 'pr-knop', type: 'button', onclick: sluit }, 'Sluiten')),
        melding ? maak('p', { class: 'pr-beheer-melding', role: 'status' }, melding) : null,
        maak('section', {}, maak('h3', {}, 'Concept publiceren'), maak('p', { class: 'hint' }, heeft ? 'Het concept wijkt af van de gepubliceerde versie. Alle beheerders werken in hetzelfde concept.' : 'Het concept is gelijk aan de gepubliceerde versie.'), omschrijving, maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', disabled: heeft ? null : '', onclick: async () => {
          if (await Dialoog.bevestig('Weet je zeker dat je het concept publiceert? Alle docenten krijgen daarna de melding dat er een nieuwe standaardversie is.', { titel: 'Concept publiceren', ok: 'Publiceren' })) publiceer(omschrijving.value.trim());
        } }, 'Publiceren')),
        maak('section', {}, maak('h3', {}, `Voorstellen van docenten (${voorstellen ? voorstellen.length : 0})`), voorstellen && voorstellen.length ? maak('ul', { class: 'pr-beheer-lijst' }, ...voorstellen.map(voorstelKaart)) : maak('p', { class: 'hint' }, 'Er zijn nu geen voorstellen.')),
        maak('section', {}, maak('h3', {}, 'Eerdere gepubliceerde versies'), versies && versies.length ? maak('ul', { class: 'pr-beheer-lijst' }, ...versies.map(versieKaart)) : maak('p', { class: 'hint' }, 'Er zijn nog geen eerdere versies.')),
      ].filter(Boolean),
    );
  };

  const sluit = () => {
    if (dialoog) dialoog.remove();
    dialoog = null;
    inhoud = null;
  };

  const open = async () => {
    if (!api().isAdmin() || dialoog) return;
    melding = '';
    inhoud = maak('div', { class: 'pr-beheer', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Publiceren en beheer' }, maak('p', {}, 'Even laden…'));
    dialoog = maak('div', { class: 'pr-beheer-achter' }, inhoud);
    dialoog.addEventListener('click', (gebeurtenis) => {
      if (gebeurtenis.target === dialoog) sluit();
    });
    document.body.append(dialoog);
    await laadLijsten();
    bouw();
  };

  document.addEventListener('keydown', (gebeurtenis) => {
    if (gebeurtenis.key === 'Escape' && dialoog) {
      gebeurtenis.stopPropagation();
      sluit();
    }
  }, true);

  return { open, sluit };
})();
