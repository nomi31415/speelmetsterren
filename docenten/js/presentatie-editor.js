const PresentatieEditor = (() => {
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const BUCKET = 'presentatie-media';
  const MAX_FILM = 20 * 1024 * 1024;

  const houder = document.createElement('aside');
  houder.id = 'pr-editor';
  houder.className = 'pr-editor';
  houder.hidden = true;
  houder.setAttribute('aria-label', 'Dia’s aanpassen');
  document.body.append(houder);

  let open = false;
  let lijstEl = null;
  let meldingEl = null;
  let ongedaanKnop = null;
  let tab = 'dia';

  const TYPES = [
    ['tekst', 'Tekst met opsomming'],
    ['media', 'Beeld en tekst, met eventueel filmpje'],
    ['reeks', 'Beeldreeks (beelden één voor één)'],
    ['opdracht', 'Opdracht'],
    ['vraag', 'Vraag met antwoord'],
    ['feiten', 'Cijfers'],
    ['twee', 'Twee kolommen'],
    ['kaarten', 'Drie kaarten'],
    ['titel', 'Titelkaart'],
    ['simulatie', 'Live simulatie'],
  ];

  const SIMULATIES = [
    ['lessen/les1/schaal.html', 'Zoom-uit-simulatie (schaal van het heelal)'],
    ['lessen/les1/simulatie.html', 'Bouw je eigen zonnestelsel'],
  ];

  const SOORTEN = { tekst: 'Tekst', media: 'Beeld en tekst', reeks: 'Beeldreeks', opdracht: 'Opdracht', vraag: 'Vraag', feiten: 'Cijfers', twee: 'Twee kolommen', kaarten: 'Kaarten', titel: 'Titelkaart', simulatie: 'Live simulatie', planeet: 'Planeet' };

  const SJABLONEN = {
    tekst: () => ({ type: 'tekst', titel: 'Nieuwe dia', punten: ['Eerste punt'], notitie: '' }),
    media: () => ({ type: 'media', titel: 'Nieuwe dia', punten: ['Eerste punt'], beelden: [], notitie: '' }),
    reeks: () => ({ type: 'reeks', titel: 'Nieuwe beeldreeks', ondertitel: '', beelden: [], notitie: '' }),
    opdracht: () => ({ type: 'opdracht', titel: 'Opdracht', tekst: 'Schrijf hier de opdracht.', ondertitel: '', notitie: '' }),
    vraag: () => ({ type: 'vraag', titel: 'Vraag aan de klas', vraag: 'Stel hier je vraag.', antwoord: 'Hier staat het antwoord.', notitie: '' }),
    feiten: () => ({ type: 'feiten', titel: 'In cijfers', feiten: [{ label: 'Onderwerp', waarde: 'Waarde' }], notitie: '' }),
    twee: () => ({ type: 'twee', titel: 'Vergelijking', links: { kop: 'Links', tekst: ['Eerste punt'] }, rechts: { kop: 'Rechts', tekst: ['Eerste punt'] }, notitie: '' }),
    kaarten: () => ({ type: 'kaarten', titel: 'Kaarten', kaarten: [{ soort: 'Tips', symbool: '💡', vraag: 'Stel hier je vraag.', kleur: '#2a7f9e' }], notitie: '' }),
    titel: () => ({ type: 'titel', titel: 'Titel', ondertitel: '', symbool: '⭐', notitie: '' }),
    simulatie: () => ({ type: 'simulatie', titel: 'Live simulatie', ondertitel: '', pad: SIMULATIES[0][0], knop: 'Start de live simulatie', notitie: '' }),
  };

  const VELDEN = {
    tekst: ['titel', 'ondertitel', 'punten'],
    opdracht: ['titel', 'tekst', 'ondertitel'],
    titel: ['titel', 'ondertitel', 'symbool'],
    media: ['titel', 'ondertitel', 'punten', 'beelden', 'video'],
    reeks: ['titel', 'ondertitel', 'beelden', 'link'],
    feiten: ['titel', 'feiten'],
    twee: ['titel', 'links', 'rechts'],
    vraag: ['titel', 'vraag', 'antwoord'],
    kaarten: ['titel', 'kaarten'],
    planeet: ['titel', 'soort', 'uiterlijk', 'feiten'],
    simulatie: ['titel', 'ondertitel', 'pad', 'knop'],
  };

  const regels = (tekst) => tekst.split('\n').map((regel) => regel.trim()).filter(Boolean);
  const api = () => Presentatie;
  const gegevensVan = () => api().aflevering();
  const dia = () => api().dia();

  const meld = (tekst, fout = false) => {
    if (!meldingEl) return;
    meldingEl.textContent = tekst;
    meldingEl.classList.toggle('pr-editor-fout', fout);
  };

  const werkOngedaanBij = () => {
    if (ongedaanKnop) ongedaanKnop.disabled = !api().kanOngedaan();
  };

  const wijzigd = () => {
    const gelukt = api().bewaar();
    api().toon(true);
    vulLijst();
    werkOngedaanBij();
    if (!gelukt) meld('Bewaren in de browser lukt niet. Download je versie zodat je niets kwijtraakt.', true);
  };

  const structuur = () => {
    wijzigd();
    bouw();
  };

  const invoer = (label, waarde, bijWijziging, opties = {}) => {
    const veld = opties.lang ? document.createElement('textarea') : document.createElement('input');
    if (opties.lang) veld.rows = opties.rijen || 4;
    else veld.type = opties.soort || 'text';
    if (opties.min !== undefined) veld.min = String(opties.min);
    veld.value = waarde === undefined || waarde === null ? '' : waarde;
    if (opties.plaats) veld.placeholder = opties.plaats;
    veld.addEventListener('input', () => bijWijziging(veld.value));
    return maak('label', { class: 'pr-veld' }, maak('span', {}, label), veld, opties.hint ? maak('small', {}, opties.hint) : null);
  };

  const kleinVeld = (label, waarde, bijWijziging, opties = {}) => {
    const veld = document.createElement('input');
    veld.type = opties.soort || 'text';
    veld.value = waarde || '';
    veld.setAttribute('aria-label', label);
    if (opties.plaats) veld.placeholder = opties.plaats;
    veld.addEventListener('input', () => bijWijziging(veld.value));
    return veld;
  };

  const keuze = (label, waarde, opties, bijWijziging) => {
    const veld = document.createElement('select');
    opties.forEach(([sleutel, tekst]) => {
      const optie = document.createElement('option');
      optie.value = sleutel;
      optie.textContent = tekst;
      veld.append(optie);
    });
    veld.value = waarde;
    veld.addEventListener('change', () => bijWijziging(veld.value));
    return maak('label', { class: 'pr-veld' }, maak('span', {}, label), veld);
  };

  const knopje = (tekst, label, actie, extra = '') => maak('button', { class: `pr-editor-icoon ${extra}`.trim(), type: 'button', 'aria-label': label, title: label, onclick: actie }, tekst);

  const verwijderUit = (rijen, positie) => {
    rijen.splice(positie, 1);
    structuur();
  };

  const verschuif = (rijen, positie, richting) => {
    const doel = positie + richting;
    if (doel < 0 || doel >= rijen.length) return;
    [rijen[positie], rijen[doel]] = [rijen[doel], rijen[positie]];
    structuur();
  };

  const verklein = (bestand) =>
    new Promise((klaar, mislukt) => {
      if (/gif|svg/.test(bestand.type)) {
        klaar({ blob: bestand, type: bestand.type, ext: bestand.type.includes('gif') ? 'gif' : 'svg' });
        return;
      }
      const url = URL.createObjectURL(bestand);
      const afbeelding = new Image();
      afbeelding.onload = () => {
        const schaal = Math.min(1, 1920 / Math.max(afbeelding.naturalWidth, afbeelding.naturalHeight));
        const vlak = document.createElement('canvas');
        vlak.width = Math.round(afbeelding.naturalWidth * schaal);
        vlak.height = Math.round(afbeelding.naturalHeight * schaal);
        const tekenaar = vlak.getContext('2d');
        tekenaar.fillStyle = '#000';
        tekenaar.fillRect(0, 0, vlak.width, vlak.height);
        tekenaar.drawImage(afbeelding, 0, 0, vlak.width, vlak.height);
        URL.revokeObjectURL(url);
        vlak.toBlob((blob) => (blob ? klaar({ blob, type: 'image/jpeg', ext: 'jpg' }) : mislukt(new Error('verkleinen'))), 'image/jpeg', 0.85);
      };
      afbeelding.onerror = () => {
        URL.revokeObjectURL(url);
        mislukt(new Error('lezen'));
      };
      afbeelding.src = url;
    });

  const veiligeNaam = (naam) => naam.toLowerCase().replace(/\.[^.]+$/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'bestand';

  const uploadBestand = async (bestand, soort) => {
    const gebruiker = api().gebruiker();
    if (!gebruiker) throw new Error('Niet ingelogd.');
    let blob = bestand;
    let type = bestand.type;
    let ext;
    if (soort === 'film') {
      if (bestand.type !== 'video/mp4') throw new Error('Kies een mp4-filmpje.');
      if (bestand.size > MAX_FILM) throw new Error('Dit filmpje is groter dan 20 MB. Maak het eerst kleiner.');
      ext = 'mp4';
    } else {
      if (!bestand.type.startsWith('image/')) throw new Error('Kies een afbeelding (jpg, png, webp of gif).');
      const klein = await verklein(bestand);
      ({ blob, type, ext } = klein);
    }
    const pad = `${gebruiker}/${Date.now().toString(36)}-${veiligeNaam(bestand.name)}.${ext}`;
    const { error } = await db.storage.from(BUCKET).upload(pad, blob, { contentType: type, cacheControl: '31536000', upsert: false });
    if (error) throw new Error('Uploaden lukt niet. Is het opslagscript in Supabase uitgevoerd?');
    return db.storage.from(BUCKET).getPublicUrl(pad).data.publicUrl;
  };

  const gebruikteBronnen = (soort) => {
    const bronnen = new Set();
    api().gegevens().forEach((les) => les.afleveringen.forEach((aflevering) => aflevering.dias.forEach((item) => {
      if (soort === 'beeld') {
        (item.beelden || []).forEach((beeld) => bronnen.add(beeld.src));
        if (item.video && item.video.poster) bronnen.add(item.video.poster);
      } else if (item.video) {
        bronnen.add(item.video.src);
      }
    })));
    return [...bronnen].filter(Boolean);
  };

  const kiesBestand = (soort, bijKeuze) => {
    const scherm = maak('div', { class: 'pr-kiezer', role: 'dialog', 'aria-modal': 'true', 'aria-label': soort === 'film' ? 'Kies een filmpje' : 'Kies een afbeelding' });
    const sluit = () => scherm.remove();
    const status = maak('p', { class: 'pr-editor-melding', role: 'status' }, '');
    const raster = maak('div', { class: 'pr-kiezer-raster' });
    const gekozen = (bron) => {
      bijKeuze(bron);
      sluit();
    };
    const toonKeuze = (bron, naam) => {
      const knop = maak('button', { class: 'pr-kiezer-kaart', type: 'button', onclick: () => gekozen(bron), title: naam || bron },
        soort === 'film' ? maak('span', { class: 'pr-kiezer-film' }, '🎬') : maak('img', { src: api().bron(bron), alt: '', loading: 'lazy' }),
        maak('small', {}, (naam || bron).split('/').pop()),
      );
      raster.append(knop);
    };
    const bestandVeld = document.createElement('input');
    bestandVeld.type = 'file';
    bestandVeld.accept = soort === 'film' ? 'video/mp4' : 'image/*';
    bestandVeld.addEventListener('change', async () => {
      const bestand = bestandVeld.files[0];
      if (!bestand) return;
      status.classList.remove('pr-editor-fout');
      status.textContent = 'Bezig met uploaden…';
      try {
        gekozen(await uploadBestand(bestand, soort));
      } catch (fout) {
        status.classList.add('pr-editor-fout');
        status.textContent = fout.message;
      }
    });

    gebruikteBronnen(soort).forEach((bron) => toonKeuze(bron));

    const gebruiker = api().gebruiker();
    if (gebruiker) {
      db.storage.from(BUCKET).list(gebruiker, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } }).then(({ data }) => {
        (data || [])
          .filter((bestand) => (soort === 'film' ? /\.mp4$/i.test(bestand.name) : /\.(jpe?g|png|webp|gif|svg)$/i.test(bestand.name)))
          .forEach((bestand) => toonKeuze(db.storage.from(BUCKET).getPublicUrl(`${gebruiker}/${bestand.name}`).data.publicUrl, bestand.name));
      }).catch(() => {});
    }

    scherm.append(
      maak('div', { class: 'pr-kiezer-venster' },
        maak('div', { class: 'pr-editor-kop' }, maak('h2', {}, soort === 'film' ? 'Kies een filmpje' : 'Kies een afbeelding'), maak('button', { class: 'pr-knop', type: 'button', onclick: sluit }, 'Sluiten')),
        maak('div', { class: 'pr-editor-scroll' },
          maak('label', { class: 'pr-veld' }, maak('span', {}, 'Nieuw bestand van je computer'), bestandVeld, maak('small', {}, soort === 'film' ? 'Een mp4-filmpje tot 20 MB. Het start vanzelf, zonder geluid.' : 'Een plaatje wordt vanzelf verkleind voor de beamer.')),
          status,
          maak('h3', {}, 'Al gebruikt of eerder geüpload'),
          raster,
        ),
      ),
    );
    document.body.append(scherm);
    bestandVeld.focus();
  };

  const beeldRijen = (d) => {
    if (!d.beelden) d.beelden = [];
    const rijen = d.beelden.map((beeld, positie) =>
      maak('div', { class: 'pr-rij pr-rij-beeld' },
        maak('img', { class: 'pr-rij-mini', src: api().bron(beeld.src), alt: '' }),
        maak('div', { class: 'pr-rij-velden' },
          kleinVeld('Onderschrift', beeld.onderschrift, (w) => { beeld.onderschrift = w; wijzigd(); }, { plaats: 'Onderschrift (mag leeg)' }),
          kleinVeld('Omschrijving voor wie het beeld niet ziet', beeld.alt, (w) => { beeld.alt = w; wijzigd(); }, { plaats: 'Omschrijving voor slechtzienden' }),
          maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => kiesBestand('beeld', (bron) => { beeld.src = bron; structuur(); }) }, 'Andere afbeelding'),
        ),
        maak('div', { class: 'pr-rij-acties' },
          knopje('↑', 'Naar boven', () => verschuif(d.beelden, positie, -1)),
          knopje('↓', 'Naar beneden', () => verschuif(d.beelden, positie, 1)),
          knopje('✕', 'Verwijder dit beeld', () => verwijderUit(d.beelden, positie), 'pr-editor-gevaar'),
        ),
      ),
    );
    return maak('div', { class: 'pr-veldgroep' },
      maak('span', { class: 'pr-groepkop' }, 'Afbeeldingen'),
      ...rijen,
      maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => kiesBestand('beeld', (bron) => { d.beelden.push({ src: bron, onderschrift: '', alt: '' }); structuur(); }) }, '+ Afbeelding toevoegen'),
    );
  };

  const filmRij = (d) => {
    if (!d.video) {
      return maak('div', { class: 'pr-veldgroep' },
        maak('span', { class: 'pr-groepkop' }, 'Filmpje'),
        maak('button', { class: 'pr-knop', type: 'button', onclick: () => kiesBestand('film', (bron) => { d.video = { src: bron, alt: '' }; structuur(); }) }, '+ Filmpje toevoegen'),
        maak('small', {}, 'Een filmpje start vanzelf, zonder geluid.'),
      );
    }
    return maak('div', { class: 'pr-veldgroep' },
      maak('span', { class: 'pr-groepkop' }, 'Filmpje'),
      maak('div', { class: 'pr-rij' },
        maak('span', { class: 'pr-rij-mini pr-rij-film', 'aria-hidden': 'true' }, '🎬'),
        maak('div', { class: 'pr-rij-velden' },
          maak('small', {}, d.video.src.split('/').pop()),
          kleinVeld('Omschrijving van het filmpje', d.video.alt, (w) => { d.video.alt = w; wijzigd(); }, { plaats: 'Omschrijving voor slechtzienden' }),
          maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => kiesBestand('film', (bron) => { d.video.src = bron; delete d.video.poster; structuur(); }) }, 'Ander filmpje'),
        ),
        maak('div', { class: 'pr-rij-acties' }, knopje('✕', 'Verwijder het filmpje', () => { delete d.video; structuur(); }, 'pr-editor-gevaar')),
      ),
    );
  };

  const feitenRijen = (d) => {
    if (!d.feiten) d.feiten = [];
    return maak('div', { class: 'pr-veldgroep' },
      maak('span', { class: 'pr-groepkop' }, 'Cijfers'),
      ...d.feiten.map((feit, positie) =>
        maak('div', { class: 'pr-rij' },
          maak('div', { class: 'pr-rij-velden' },
            kleinVeld('Onderwerp', feit.label, (w) => { feit.label = w; wijzigd(); }, { plaats: 'Onderwerp' }),
            kleinVeld('Waarde', feit.waarde, (w) => { feit.waarde = w; wijzigd(); }, { plaats: 'Waarde' }),
          ),
          maak('div', { class: 'pr-rij-acties' }, knopje('↑', 'Naar boven', () => verschuif(d.feiten, positie, -1)), knopje('↓', 'Naar beneden', () => verschuif(d.feiten, positie, 1)), knopje('✕', 'Verwijder deze regel', () => verwijderUit(d.feiten, positie), 'pr-editor-gevaar')),
        ),
      ),
      maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => { d.feiten.push({ label: 'Onderwerp', waarde: 'Waarde' }); structuur(); } }, '+ Regel toevoegen'),
    );
  };

  const kaartRijen = (d) => {
    if (!d.kaarten) d.kaarten = [];
    return maak('div', { class: 'pr-veldgroep' },
      maak('span', { class: 'pr-groepkop' }, 'Kaarten'),
      ...d.kaarten.map((kaart, positie) =>
        maak('div', { class: 'pr-rij' },
          maak('div', { class: 'pr-rij-velden' },
            kleinVeld('Kop', kaart.soort, (w) => { kaart.soort = w; wijzigd(); }, { plaats: 'Kop' }),
            kleinVeld('Emoji', kaart.symbool, (w) => { kaart.symbool = w; wijzigd(); }, { plaats: 'Emoji' }),
            kleinVeld('Vraag of tekst', kaart.vraag, (w) => { kaart.vraag = w; wijzigd(); }, { plaats: 'Tekst' }),
            kleinVeld('Kleur', kaart.kleur || '#2a7f9e', (w) => { kaart.kleur = w; wijzigd(); }, { soort: 'color' }),
          ),
          maak('div', { class: 'pr-rij-acties' }, knopje('↑', 'Naar boven', () => verschuif(d.kaarten, positie, -1)), knopje('↓', 'Naar beneden', () => verschuif(d.kaarten, positie, 1)), knopje('✕', 'Verwijder deze kaart', () => verwijderUit(d.kaarten, positie), 'pr-editor-gevaar')),
        ),
      ),
      maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => { d.kaarten.push({ soort: 'Nieuw', symbool: '⭐', vraag: 'Tekst', kleur: '#2a7f9e' }); structuur(); } }, '+ Kaart toevoegen'),
    );
  };

  const kolomVelden = (d, sleutel, label) => {
    if (!d[sleutel]) d[sleutel] = { kop: '', tekst: [] };
    return maak('div', { class: 'pr-veldgroep' },
      invoer(`${label}: kop`, d[sleutel].kop, (w) => { d[sleutel].kop = w; wijzigd(); }),
      invoer(`${label}: punten`, d[sleutel].tekst.join('\n'), (w) => { d[sleutel].tekst = regels(w); wijzigd(); }, { lang: true, rijen: 3, hint: 'Eén punt per regel.' }),
    );
  };

  const veldBouwers = {
    titel: (d) => invoer('Titel', d.titel, (w) => { d.titel = w; wijzigd(); }),
    ondertitel: (d) => invoer('Ondertitel (mag leeg)', d.ondertitel, (w) => { d.ondertitel = w; wijzigd(); }),
    tekst: (d) => invoer('Tekst', d.tekst, (w) => { d.tekst = w; wijzigd(); }, { lang: true, rijen: 3 }),
    punten: (d) => invoer('Opsomming', (d.punten || []).join('\n'), (w) => { d.punten = regels(w); wijzigd(); }, { lang: true, rijen: 5, hint: 'Eén punt per regel. Je kunt ook in de dia zelf typen.' }),
    symbool: (d) => invoer('Symbool of emoji', d.symbool, (w) => { d.symbool = w; wijzigd(); }),
    beelden: beeldRijen,
    video: filmRij,
    link: (d) => maak('div', { class: 'pr-veldgroep' },
      invoer('Knoptekst voor een link (mag leeg)', d.link ? d.link.tekst : '', (w) => {
        if (w.trim()) d.link = { ...(d.link || { url: '' }), tekst: w };
        else delete d.link;
        wijzigd();
      }),
      invoer('Webadres van de link', d.link ? d.link.url : '', (w) => {
        if (d.link) d.link.url = w.trim();
        wijzigd();
      }, { plaats: 'https://' }),
    ),
    feiten: feitenRijen,
    links: (d) => kolomVelden(d, 'links', 'Linkerkolom'),
    rechts: (d) => kolomVelden(d, 'rechts', 'Rechterkolom'),
    vraag: (d) => invoer('Vraag', d.vraag, (w) => { d.vraag = w; wijzigd(); }, { lang: true, rijen: 2 }),
    antwoord: (d) => invoer('Antwoord (verschijnt bij volgende)', d.antwoord, (w) => { d.antwoord = w; wijzigd(); }),
    kaarten: kaartRijen,
    soort: (d) => invoer('Soort planeet', d.soort, (w) => { d.soort = w; wijzigd(); }),
    uiterlijk: (d) => invoer('Hoe ziet hij eruit?', d.uiterlijk, (w) => { d.uiterlijk = w; wijzigd(); }, { lang: true, rijen: 2 }),
    pad: (d) => keuze('Welke simulatie?', d.pad, SIMULATIES, (w) => { d.pad = w; wijzigd(); }),
    knop: (d) => invoer('Tekst op de startknop', d.knop, (w) => { d.knop = w; wijzigd(); }),
  };

  const verplaats = (positie, richting) => {
    const aflevering = gegevensVan();
    const doel = positie + richting;
    if (doel < 0 || doel >= aflevering.dias.length) return;
    [aflevering.dias[positie], aflevering.dias[doel]] = [aflevering.dias[doel], aflevering.dias[positie]];
    api().bewaar();
    api().ga(api().staat.dia === positie ? doel : api().staat.dia === doel ? positie : api().staat.dia);
  };

  const verwijder = (positie) => {
    const aflevering = gegevensVan();
    if (aflevering.dias.length < 2) {
      window.alert('Een aflevering heeft minstens één dia nodig.');
      return;
    }
    if (!window.confirm(`Weet je zeker dat je de dia "${aflevering.dias[positie].titel}" wilt verwijderen? Je kunt dit met "Ongedaan maken" terugdraaien.`)) return;
    aflevering.dias.splice(positie, 1);
    api().bewaar();
    api().ga(Math.min(api().staat.dia, aflevering.dias.length - 1));
  };

  const kopieer = (positie) => {
    const aflevering = gegevensVan();
    const kopie = JSON.parse(JSON.stringify(aflevering.dias[positie]));
    kopie.titel = `${kopie.titel} (kopie)`;
    aflevering.dias.splice(positie + 1, 0, kopie);
    api().bewaar();
    api().ga(positie + 1);
  };

  const voegToe = (soort) => {
    const aflevering = gegevensVan();
    const positie = api().staat.dia + 1;
    aflevering.dias.splice(positie, 0, SJABLONEN[soort]());
    api().bewaar();
    api().ga(positie);
  };

  const vulLijst = () => {
    if (!lijstEl) return;
    const aflevering = gegevensVan();
    if (!aflevering) return;
    lijstEl.replaceChildren(
      ...aflevering.dias.map((item, positie) =>
        maak(
          'li',
          { class: `pr-editor-rij${positie === api().staat.dia ? ' pr-editor-rij-huidig' : ''}` },
          maak('button', { class: 'pr-editor-naam', type: 'button', onclick: () => api().ga(positie) }, maak('span', { class: 'pr-editor-nr' }, String(positie + 1)), maak('span', {}, item.titel || SOORTEN[item.type] || 'Dia'), maak('small', {}, SOORTEN[item.type] || '')),
          maak('button', { class: 'pr-editor-icoon', type: 'button', 'aria-label': 'Naar boven', title: 'Naar boven', disabled: positie === 0 ? '' : null, onclick: () => verplaats(positie, -1) }, '↑'),
          maak('button', { class: 'pr-editor-icoon', type: 'button', 'aria-label': 'Naar beneden', title: 'Naar beneden', disabled: positie === aflevering.dias.length - 1 ? '' : null, onclick: () => verplaats(positie, 1) }, '↓'),
          maak('button', { class: 'pr-editor-icoon', type: 'button', 'aria-label': 'Kopieer deze dia', title: 'Kopieer deze dia', onclick: () => kopieer(positie) }, '⧉'),
          maak('button', { class: 'pr-editor-icoon pr-editor-gevaar', type: 'button', 'aria-label': 'Verwijder deze dia', title: 'Verwijder deze dia', onclick: () => verwijder(positie) }, '✕'),
        ),
      ),
    );
  };

  const verwijderAflevering = () => {
    const les = api().les();
    const aflevering = gegevensVan();
    if (les.afleveringen.length < 2) {
      window.alert('Er moet minstens één aflevering overblijven.');
      return;
    }
    if (!window.confirm(`Weet je zeker dat je de hele aflevering "${aflevering.titel}" wilt verwijderen? Je kunt dit met "Ongedaan maken" terugdraaien.`)) return;
    les.afleveringen.splice(les.afleveringen.indexOf(aflevering), 1);
    api().bewaar();
    api().naarMenu();
  };

  const importeer = async (bestand) => {
    try {
      const tekst = await bestand.text();
      const gevonden = tekst.match(/const PRESENTATIES = (\[[\s\S]*\]);?\s*$/);
      if (!gevonden) throw new Error('vorm');
      const data = JSON.parse(gevonden[1]);
      if (!api().vervang(data)) throw new Error('inhoud');
    } catch (fout) {
      void fout;
      window.alert('Dit bestand kan ik niet laden. Kies een bestand dat je eerder met "Download" hebt gemaakt.');
    }
  };

  const bouw = () => {
    const aflevering = gegevensVan();
    const huidig = dia();
    const oudeScroll = houder.querySelector('.pr-editor-scroll');
    const scrollPositie = oudeScroll ? oudeScroll.scrollTop : 0;
    if (!aflevering || !huidig) {
      houder.replaceChildren();
      return;
    }
    const admin = api().aangepast.admin;
    meldingEl = maak('p', { class: 'pr-editor-melding', role: 'status' }, api().aangepast.status || (admin ? 'Je werkt in het gedeelde concept.' : 'Elke aanpassing wordt vanzelf bewaard in je account.'));
    lijstEl = maak('ol', { class: 'pr-editor-lijst' });
    ongedaanKnop = maak('button', { class: 'pr-knop pr-editor-ongedaan', type: 'button', onclick: () => { if (api().ongedaan()) api().toon(); } }, '↶ Ongedaan maken');
    werkOngedaanBij();

    const toevoegKeuze = document.createElement('select');
    TYPES.forEach(([sleutel, tekst]) => {
      const optie = document.createElement('option');
      optie.value = sleutel;
      optie.textContent = tekst;
      toevoegKeuze.append(optie);
    });
    toevoegKeuze.setAttribute('aria-label', 'Soort nieuwe dia');

    const bestandKiezer = document.createElement('input');
    bestandKiezer.type = 'file';
    bestandKiezer.accept = '.js,text/javascript';
    bestandKiezer.hidden = true;
    bestandKiezer.addEventListener('change', () => {
      if (bestandKiezer.files[0]) importeer(bestandKiezer.files[0]);
    });

    const velden = (VELDEN[huidig.type] || ['titel']).map((naam) => veldBouwers[naam](huidig));

    const zetOpmaak = (sleutel, waarde, standaard) => {
      const opmaak = { ...(huidig.opmaak || {}) };
      if (waarde === standaard) delete opmaak[sleutel];
      else opmaak[sleutel] = waarde;
      if (Object.keys(opmaak).length) huidig.opmaak = opmaak;
      else delete huidig.opmaak;
      wijzigd();
    };
    const opmaakVelden = [];
    const opmaak = huidig.opmaak || {};
    if (huidig.type !== 'titel' && huidig.type !== 'simulatie') {
      opmaakVelden.push(keuze('Tekstgrootte', opmaak.tekst || 'normaal', [['klein', 'Kleiner'], ['normaal', 'Normaal'], ['groot', 'Groter']], (w) => zetOpmaak('tekst', w, 'normaal')));
    }
    if (huidig.type === 'media' || huidig.type === 'reeks') {
      opmaakVelden.push(keuze('Beeldgrootte', opmaak.beeld || 'normaal', [['klein', 'Kleiner'], ['normaal', 'Normaal'], ['groot', 'Groter']], (w) => zetOpmaak('beeld', w, 'normaal')));
    }
    if ((huidig.type === 'media' && huidig.punten && huidig.punten.length) || huidig.type === 'planeet') {
      opmaakVelden.push(keuze('Beeld staat', opmaak.kant || 'rechts', [['rechts', 'Rechts van de tekst'], ['links', 'Links van de tekst']], (w) => zetOpmaak('kant', w, 'rechts')));
    }

    const tabs = [['dias', 'Dia’s'], ['dia', 'Deze dia'], ['aflevering', 'Aflevering'], ['versie', 'Versie']];
    const tabBalk = maak('div', { class: 'pr-editor-tabs', role: 'tablist' }, ...tabs.map(([sleutel, naam]) => maak('button', { class: `pr-editor-tab${tab === sleutel ? ' pr-editor-tab-actief' : ''}`, type: 'button', role: 'tab', 'aria-selected': String(tab === sleutel), onclick: () => { tab = sleutel; bouw(); } }, naam)));

    const paneel = {
      dias: () => [
        maak('p', { class: 'pr-editor-tip' }, 'Tip: klik op een tekst in de dia en typ er direct in. Met Enter maak je een nieuw punt, met Backspace op een lege regel haal je het weg.'),
        lijstEl,
        maak('div', { class: 'pr-editor-toevoegen' }, toevoegKeuze, maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => voegToe(toevoegKeuze.value) }, '+ Dia toevoegen na deze')),
      ],
      dia: () => [
        maak('h3', {}, `Dia ${api().staat.dia + 1}: ${SOORTEN[huidig.type] || ''}`),
        ...velden,
        opmaakVelden.length ? maak('details', { class: 'pr-editor-blok', open: '' }, maak('summary', {}, 'Opmaak van deze dia'), ...opmaakVelden, maak('small', {}, 'De dia blijft altijd passen op het scherm, ook bij grotere tekst of beelden.')) : null,
        maak('details', { class: 'pr-editor-blok', open: '' }, maak('summary', {}, 'Notities voor jou'), invoer('Standaardnotitie (staat nooit op de beamer)', huidig.notitie, (w) => { huidig.notitie = w; wijzigd(); }, { lang: true, rijen: 5 }), maak('small', {}, 'Je eigen privénotitie schrijf je in het notitievak van de dia zelf met de knop Notities.')),
      ],
      aflevering: () => [
        invoer('Naam van de aflevering', aflevering.titel, (w) => { aflevering.titel = w; wijzigd(); }),
        invoer('Duur in minuten (voor het menu)', aflevering.duur, (w) => { aflevering.duur = Math.max(0, Number(w) || 0); wijzigd(); }, { soort: 'number', min: 0 }),
        invoer('Timer in minuten (0 is geen timer)', aflevering.timer || 0, (w) => {
          const minuten = Math.max(0, Number(w) || 0);
          if (minuten) aflevering.timer = minuten;
          else delete aflevering.timer;
          api().vergeetTimer(aflevering.id);
          wijzigd();
        }, { soort: 'number', min: 0 }),
        invoer('Symbool of emoji', aflevering.symbool, (w) => { aflevering.symbool = w; wijzigd(); }),
        maak('button', { class: 'pr-knop pr-editor-gevaar-knop', type: 'button', onclick: verwijderAflevering }, 'Verwijder deze aflevering'),
      ],
      versie: () => [
        maak('p', { class: 'pr-editor-tip' }, admin ? 'Je werkt in het gedeelde concept. Docenten zien je wijzigingen pas nadat een beheerder het concept publiceert.' : 'Je aanpassingen worden vanzelf bewaard in je account. Alleen jij ziet je versie.'),
        admin ? maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => PresentatieBeheer.open() }, 'Publiceren en beheer') : maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => api().stelVoor() }, 'Stel voor als standaard'),
        maak('button', { class: 'pr-knop', type: 'button', onclick: () => api().download() }, admin ? 'Download concept' : 'Download mijn versie'),
        maak('button', { class: 'pr-knop pr-knop-stil', type: 'button', onclick: () => {
          if (window.confirm(api().herstelBevestiging())) api().herstel();
        } }, admin ? 'Concept weggooien' : 'Terug naar standaard'),
        maak('details', { class: 'pr-editor-blok' },
          maak('summary', {}, 'Bestand laden'),
          maak('small', {}, 'Laad een versie die je (of een collega) eerder met "Download" hebt bewaard.'),
          maak('button', { class: 'pr-knop', type: 'button', onclick: () => bestandKiezer.click() }, 'Kies een bestand'),
          bestandKiezer,
        ),
      ],
    };

    houder.replaceChildren(
      maak('div', { class: 'pr-editor-kop' }, maak('h2', {}, 'Aanpassen'), ongedaanKnop, maak('button', { class: 'pr-knop', type: 'button', onclick: () => wissel() }, 'Sluiten')),
      tabBalk,
      maak('div', { class: 'pr-editor-scroll' }, ...paneel[tab]().filter(Boolean)),
      maak('div', { class: 'pr-editor-voet' }, meldingEl),
    );
    vulLijst();
    const nieuweScroll = houder.querySelector('.pr-editor-scroll');
    if (nieuweScroll) nieuweScroll.scrollTop = scrollPositie;
  };

  const ververs = () => {
    const zichtbaar = open && !api().staat.volledig && Boolean(gegevensVan());
    houder.hidden = !zichtbaar;
    document.body.classList.toggle('pr-editor-open', zichtbaar);
    if (zichtbaar) bouw();
  };

  const synchroniseer = () => {
    if (!houder.hidden) bouw();
  };

  const wissel = () => {
    open = !open;
    ververs();
    api().toon(true);
  };

  const nieuweAflevering = () => {
    const les = api().les();
    const id = `aflevering-${Date.now().toString(36)}`;
    les.afleveringen.push({
      id,
      titel: 'Nieuwe aflevering',
      duur: 10,
      symbool: '✨',
      kleur: ['#3b2a8f', '#12184f'],
      dias: [SJABLONEN.tekst()],
    });
    api().bewaar();
    open = true;
    api().open(id, 0);
  };

  return { ververs, wissel, nieuweAflevering, status: meld, synchroniseer, isOpen: () => open };
})();
