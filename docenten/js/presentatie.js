const Presentatie = (() => {
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const params = new URLSearchParams(location.search);
  const BEAMER = params.get('beamer') === '1';
  const KANAAL = 'speel-met-sterren-presentatie';
  const NOTITIE_VOORKEUR = 'presentatie-notities';
  const startEl = document.getElementById('pr-start');
  const spelerEl = document.getElementById('pr-speler');

  const OPSLAG_BASIS = 'presentatie-aangepast';
  const TABEL = 'teacher_presentations';
  const STANDAARD_TABEL = 'presentation_default';
  const CONCEPT_TABEL = 'presentation_concept';
  const VOORSTEL_TABEL = 'presentation_proposals';
  const NOTITIE_TABEL = 'teacher_notes';
  const EIGEN_NOTITIES = 'presentatie-eigen-notities';
  let isAdmin = false;
  const geschiedenis = [];
  let huidigeSnap = '';
  let laatstePush = 0;
  const aangepast = { actief: false, verouderd: false, inAccount: false, status: '', admin: false, standaardUitAccount: false, email: '' };
  let standaardKopie = null;
  let eigenKopie = null;
  let eigenNotities = {};
  let notitieTimer = null;
  let notitieSleutelLokaal = `${EIGEN_NOTITIES}-anoniem`;
  let gebruikerId = null;
  let opslagSleutel = `${OPSLAG_BASIS}-anoniem`;
  let uploadTimer = null;

  const hash = (tekst) => {
    let waarde = 5381;
    for (let positie = 0; positie < tekst.length; positie += 1) waarde = ((waarde << 5) + waarde + tekst.charCodeAt(positie)) | 0;
    return String(waarde);
  };

  let basisHash = hash(JSON.stringify(PRESENTATIES));

  const meldStatus = (tekst, fout = false) => {
    aangepast.status = tekst;
    if (typeof PresentatieEditor !== 'undefined') PresentatieEditor.status(tekst, fout);
  };

  const geldig = (data) => Array.isArray(data) && data.length > 0 && data.every((les) => les && Array.isArray(les.afleveringen) && les.afleveringen.length > 0 && les.afleveringen.every((aflevering) => Array.isArray(aflevering.dias) && aflevering.dias.length > 0));

  const leesLokaal = () => {
    try {
      const ruw = localStorage.getItem(opslagSleutel);
      return ruw ? JSON.parse(ruw) : null;
    } catch (fout) {
      void fout;
      return null;
    }
  };

  const schrijfLokaal = (inhoud) => {
    try {
      localStorage.setItem(opslagSleutel, JSON.stringify(inhoud));
      return true;
    } catch (fout) {
      void fout;
      return false;
    }
  };

  const pasToe = (data, basis) => {
    PRESENTATIES.splice(0, PRESENTATIES.length, ...data);
    aangepast.actief = true;
    aangepast.verouderd = basis !== basisHash;
  };

  const laadAangepast = () => {
    const lokaal = leesLokaal();
    if (!lokaal || !geldig(lokaal.data)) return false;
    pasToe(lokaal.data, lokaal.basis);
    return true;
  };

  const uploadNaarAccount = async () => {
    if (!gebruikerId) return false;
    const nu = new Date().toISOString();
    const verzoek = isAdmin
      ? db.from(CONCEPT_TABEL).upsert({ id: 1, data: PRESENTATIES, updated_by: gebruikerId, updated_at: nu }, { onConflict: 'id' })
      : db.from(TABEL).upsert({ user_id: gebruikerId, data: PRESENTATIES, base_hash: basisHash, updated_at: nu }, { onConflict: 'user_id' });
    const { error } = await verzoek;
    if (error) {
      aangepast.inAccount = false;
      meldStatus(isAdmin ? 'Bewaren van het concept lukt nog niet. Je versie staat wel in deze browser. Download hem voor de zekerheid.' : 'Bewaren in je account lukt nog niet. Je versie staat wel in deze browser. Download hem voor de zekerheid.', true);
      return false;
    }
    const lokaal = leesLokaal();
    if (lokaal) schrijfLokaal({ ...lokaal, geupload: true });
    aangepast.inAccount = true;
    if (isAdmin) aangepast.standaardUitAccount = true;
    meldStatus(isAdmin ? 'Bewaard in het gedeelde concept. Docenten zien het pas na publiceren.' : 'Bewaard in je account. Alleen jij ziet deze versie.');
    return true;
  };

  const bewaarAangepast = (zonderGeschiedenis = false) => {
    if (staat.voorbeeldStandaard) return false;
    if (!zonderGeschiedenis && Date.now() - laatstePush > 1500 && huidigeSnap) {
      geschiedenis.push(huidigeSnap);
      if (geschiedenis.length > 30) geschiedenis.shift();
    }
    laatstePush = Date.now();
    huidigeSnap = JSON.stringify(PRESENTATIES);
    const gelukt = schrijfLokaal({ basis: basisHash, data: PRESENTATIES, bewerkt: Date.now(), geupload: false });
    aangepast.actief = !isAdmin;
    aangepast.verouderd = false;
    aangepast.inAccount = false;
    if (gebruikerId) {
      meldStatus(isAdmin ? 'Bezig met opslaan van het concept…' : 'Bezig met opslaan in je account…');
      clearTimeout(uploadTimer);
      uploadTimer = setTimeout(uploadNaarAccount, 1200);
    } else {
      meldStatus('Bewaard in deze browser.');
    }
    return gelukt;
  };

  const laadVanAccount = async () => {
    if (!gebruikerId) return;
    const lokaal = leesLokaal();
    if (lokaal && lokaal.geupload === false && geldig(lokaal.data)) {
      await uploadNaarAccount();
      return;
    }
    const { data, error } = await db.from(TABEL).select('data, base_hash').maybeSingle();
    if (error) {
      meldStatus('Je account kan de dia’s nog niet bewaren. Ze staan nu alleen in deze browser.', true);
      return;
    }
    if (data && geldig(data.data)) {
      pasToe(data.data, data.base_hash);
      aangepast.inAccount = true;
      schrijfLokaal({ basis: data.base_hash, data: data.data, bewerkt: Date.now(), geupload: true });
    }
  };

  const herstelBevestiging = () => (isAdmin
    ? 'Weet je zeker dat je het gedeelde concept weggooit en terugkeert naar de gepubliceerde versie? Alle wijzigingen in het concept gaan verloren, ook voor de andere beheerders. Dit kun je niet ongedaan maken.'
    : 'Weet je zeker dat je terug wilt naar de standaardversie? Je eigen aanpassingen worden gewist uit je account en uit deze browser, dus ook op je andere computers. Dit kun je niet ongedaan maken.');

  const herstelStandaard = async () => {
    clearTimeout(uploadTimer);
    try {
      localStorage.removeItem(opslagSleutel);
    } catch (fout) {
      void fout;
    }
    if (gebruikerId) {
      if (isAdmin) await db.from(CONCEPT_TABEL).delete().eq('id', 1);
      else await db.from(TABEL).delete().eq('user_id', gebruikerId);
    }
    location.reload();
  };

  const laadStandaard = async () => {
    standaardKopie = JSON.parse(JSON.stringify(PRESENTATIES));
    const { data, error } = await db.from(STANDAARD_TABEL).select('data').maybeSingle();
    if (error || !data || !geldig(data.data)) return;
    PRESENTATIES.splice(0, PRESENTATIES.length, ...data.data);
    standaardKopie = JSON.parse(JSON.stringify(data.data));
    basisHash = hash(JSON.stringify(data.data));
    aangepast.standaardUitAccount = true;
  };

  const laadConcept = async () => {
    const { data, error } = await db.from(CONCEPT_TABEL).select('data').maybeSingle();
    if (error || !data || !geldig(data.data)) return false;
    PRESENTATIES.splice(0, PRESENTATIES.length, ...data.data);
    return true;
  };

  const heeftConcept = () => isAdmin && hash(JSON.stringify(PRESENTATIES)) !== basisHash;

  const bekijkStandaard = () => {
    if (!standaardKopie || staat.voorbeeldStandaard) return;
    eigenKopie = JSON.parse(JSON.stringify(PRESENTATIES));
    PRESENTATIES.splice(0, PRESENTATIES.length, ...JSON.parse(JSON.stringify(standaardKopie)));
    staat.voorbeeldStandaard = true;
    staat.aflevering = null;
    staat.overzicht = false;
    toonScherm();
  };

  const stopVoorbeeld = () => {
    if (!staat.voorbeeldStandaard) return;
    PRESENTATIES.splice(0, PRESENTATIES.length, ...eigenKopie);
    eigenKopie = null;
    staat.voorbeeldStandaard = false;
    staat.aflevering = null;
  };

  const terugNaarMijn = () => {
    stopVoorbeeld();
    toonScherm();
  };

  const houdMijnVersie = async () => {
    stopVoorbeeld();
    const lokaal = leesLokaal();
    if (lokaal) schrijfLokaal({ ...lokaal, basis: basisHash, geupload: false });
    aangepast.verouderd = false;
    if (gebruikerId) await uploadNaarAccount();
    toonScherm();
  };

  const gebruikNieuweStandaard = async () => {
    if (!window.confirm(herstelBevestiging())) return;
    stopVoorbeeld();
    await herstelStandaard();
  };

  const stelVoor = async () => {
    if (!gebruikerId || isAdmin) return;
    const toelichting = window.prompt('Wat heb je aangepast en waarom? (mag leeg blijven)', '');
    if (toelichting === null) return;
    const { error } = await db.from(VOORSTEL_TABEL).upsert({ user_id: gebruikerId, data: PRESENTATIES, email: aangepast.email, toelichting: toelichting.slice(0, 500), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    window.alert(error ? 'Het voorstel versturen lukt nu niet. Probeer het later nog eens.' : 'Bedankt! Je voorstel is verstuurd. Een beheerder bekijkt het en kan de dia’s overnemen in de standaardversie.');
  };

  const notitieSleutel = (aflevering, dia) => (aflevering && dia ? `${aflevering.id}|${dia.titel}` : '');

  const laadEigenNotities = async () => {
    try {
      const ruw = localStorage.getItem(notitieSleutelLokaal);
      eigenNotities = ruw ? JSON.parse(ruw) : {};
    } catch (fout) {
      void fout;
      eigenNotities = {};
    }
    if (!gebruikerId || BEAMER) return;
    const { data, error } = await db.from(NOTITIE_TABEL).select('data').maybeSingle();
    if (!error && data && data.data && typeof data.data === 'object') {
      eigenNotities = { ...data.data, ...eigenNotities };
      try {
        localStorage.setItem(notitieSleutelLokaal, JSON.stringify(eigenNotities));
      } catch (fout) {
        void fout;
      }
    }
  };

  const bewaarEigenNotitie = (sleutel, tekst) => {
    if (tekst) eigenNotities[sleutel] = tekst;
    else delete eigenNotities[sleutel];
    try {
      localStorage.setItem(notitieSleutelLokaal, JSON.stringify(eigenNotities));
    } catch (fout) {
      void fout;
    }
    if (!gebruikerId) return;
    clearTimeout(notitieTimer);
    notitieTimer = setTimeout(() => {
      db.from(NOTITIE_TABEL).upsert({ user_id: gebruikerId, data: eigenNotities, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(() => {});
    }, 1200);
  };

  const ongedaan = () => {
    const vorige = geschiedenis.pop();
    if (!vorige) return false;
    PRESENTATIES.splice(0, PRESENTATIES.length, ...JSON.parse(vorige));
    huidigeSnap = vorige;
    bewaarAangepast(true);
    const aflevering = huidigeAflevering();
    if (!aflevering) staat.aflevering = null;
    else staat.dia = Math.min(staat.dia, aflevering.dias.length - 1);
    return true;
  };

  const downloadConfig = () => {
    const tekst = `const PRESENTATIES = ${JSON.stringify(PRESENTATIES, null, 2)};\n`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([tekst], { type: 'text/javascript' }));
    link.download = 'presentatie-config.js';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };

  const staat = {
    les: PRESENTATIES[0].les,
    aflevering: null,
    dia: 0,
    onthul: 0,
    bewerken: false,
    live: false,
    overzicht: false,
    notities: false,
    voorbeeldStandaard: false,
    volledig: false,
    timers: {},
  };

  let kanaal = null;
  let beamerVenster = null;
  let ticker = null;
  let audio = null;

  const voorkeurNotities = () => {
    try {
      return localStorage.getItem(NOTITIE_VOORKEUR) !== 'uit';
    } catch (fout) {
      void fout;
      return true;
    }
  };

  const bewaarVoorkeur = (aan) => {
    try {
      localStorage.setItem(NOTITIE_VOORKEUR, aan ? 'aan' : 'uit');
    } catch (fout) {
      void fout;
    }
  };

  const bron = (pad) => (/^https?:\/\//.test(pad) ? pad : `../${pad}`);
  const ed = (knoop, pad) => {
    knoop.dataset.bewerk = pad;
    return knoop;
  };
  const stappenVan = (dia) => (dia && dia.type === 'vraag' ? 1 : dia && dia.type === 'reeks' ? dia.beelden.length : 0);

  const presentatie = () => PRESENTATIES.find((item) => item.les === staat.les) || PRESENTATIES[0];
  const huidigeAflevering = () => presentatie().afleveringen.find((item) => item.id === staat.aflevering) || null;
  const huidigeDia = () => {
    const aflevering = huidigeAflevering();
    return aflevering ? aflevering.dias[staat.dia] : null;
  };

  const tijdTekst = (seconden) => {
    const heel = Math.max(0, Math.ceil(seconden));
    const minuten = Math.floor(heel / 60);
    return `${String(minuten).padStart(2, '0')}:${String(heel % 60).padStart(2, '0')}`;
  };

  const timerVoor = (aflevering) => {
    if (!aflevering || !aflevering.timer) return null;
    if (!staat.timers[aflevering.id]) {
      staat.timers[aflevering.id] = { duur: aflevering.timer * 60, rest: aflevering.timer * 60, eindTijd: null, afgegaan: false };
    }
    return staat.timers[aflevering.id];
  };

  const timerResterend = (timer) => (timer.eindTijd ? Math.max(0, (timer.eindTijd - Date.now()) / 1000) : timer.rest);

  const piep = () => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((vertraging) => {
        const oscillator = audio.createOscillator();
        const volume = audio.createGain();
        oscillator.frequency.value = 880;
        volume.gain.value = 0.2;
        oscillator.connect(volume);
        volume.connect(audio.destination);
        oscillator.start(audio.currentTime + vertraging);
        oscillator.stop(audio.currentTime + vertraging + 0.25);
      });
    } catch (fout) {
      void fout;
    }
  };

  const verstuur = () => {
    if (!kanaal || BEAMER) return;
    kanaal.postMessage({
      soort: 'staat',
      les: staat.les,
      aflevering: staat.aflevering,
      dia: staat.dia,
      onthul: staat.onthul,
      live: staat.live,
      overzicht: staat.overzicht,
      timers: staat.timers,
    });
  };

  const sjabloonDia = (dia) => {
    const knoop = bouwDia(dia);
    const opmaak = (dia && dia.opmaak) || {};
    if (opmaak.tekst === 'klein' || opmaak.tekst === 'groot') knoop.classList.add(`pr-tekst-${opmaak.tekst}`);
    if (opmaak.beeld === 'klein' || opmaak.beeld === 'groot') knoop.classList.add(`pr-beeld-${opmaak.beeld}`);
    if (opmaak.kant === 'links') knoop.classList.add('pr-beeld-links');
    return knoop;
  };

  const bouwDia = (dia) => {
    if (!dia) return maak('div');
    const kop = ed(maak('h1', { class: 'pr-dia-titel' }, dia.titel), 'titel');
    const onder = dia.ondertitel ? ed(maak('p', { class: 'pr-dia-onder' }, dia.ondertitel), 'ondertitel') : null;
    const lijst = (punten, voorvoegsel = 'punten') => maak('ul', { class: 'pr-punten' }, ...punten.map((punt, positie) => ed(maak('li', {}, punt), `${voorvoegsel}.${positie}`)));

    if (dia.type === 'reeks') {
      const getoond = dia.beelden.slice(0, staat.onthul);
      const huidig = getoond[getoond.length - 1];
      const stuk = huidig
        ? maak(
            'figure',
            { class: 'pr-reeks-beeld' },
            maak('img', { src: bron(huidig.src), alt: huidig.alt || '' }),
            huidig.onderschrift ? ed(maak('figcaption', {}, huidig.onderschrift), `beelden.${getoond.length - 1}.onderschrift`) : null,
          )
        : maak(
            'div',
            { class: 'pr-reeks-start' },
            onder,
            !BEAMER && dia.link ? maak('a', { class: 'pr-knop pr-knop-groot pr-knop-hoofd', href: dia.link.url, target: '_blank', rel: 'noopener noreferrer' }, `${dia.link.tekst} ↗`) : null,
          );
      const mini = getoond.length > 1
        ? maak('ol', { class: 'pr-reeks-mini' }, ...getoond.map((beeld, positie) => maak('li', { class: positie === getoond.length - 1 ? 'pr-reeks-mini-huidig' : '' }, maak('img', { src: bron(beeld.src), alt: '' }))))
        : null;
      return maak('div', { class: `pr-dia pr-dia-reeks${huidig ? ' pr-dia-reeks-actief' : ''}` }, kop, huidig && dia.ondertitel ? onder : null, stuk, mini);
    }
    if (dia.type === 'media') {
      const delen = [];
      if (dia.video) {
        const film = maak('video', { class: 'pr-video', src: bron(dia.video.src), 'aria-label': dia.video.alt || '', preload: 'metadata' });
        if (dia.video.poster) film.poster = bron(dia.video.poster);
        film.loop = true;
        film.muted = true;
        film.playsInline = true;
        film.controls = !BEAMER;
        delen.push(film);
      }
      (dia.beelden || []).forEach((beeld, positie) => {
        delen.push(
          maak('figure', { class: 'pr-figuur' }, maak('img', { src: bron(beeld.src), alt: beeld.alt || '' }), beeld.onderschrift ? ed(maak('figcaption', {}, beeld.onderschrift), `beelden.${positie}.onderschrift`) : null),
        );
      });
      const heeftTekst = Boolean(dia.punten);
      return maak(
        'div',
        { class: `pr-dia pr-dia-media${heeftTekst ? '' : ' pr-dia-media-alleen'}` },
        heeftTekst ? null : kop,
        maak(
          'div',
          { class: 'pr-media-rij' },
          heeftTekst ? maak('div', { class: 'pr-media-tekst' }, kop, onder, lijst(dia.punten)) : null,
          maak('div', { class: `pr-media-beeld pr-media-n${delen.length}` }, ...delen),
        ),
      );
    }
    if (dia.type === 'titel') {
      return maak(
        'div',
        { class: 'pr-dia pr-dia-titelkaart' },
        maak('span', { class: 'pr-titel-symbool', 'aria-hidden': 'true' }, dia.symbool || '⭐'),
        kop,
        onder,
      );
    }
    if (dia.type === 'kaarten') {
      return maak(
        'div',
        { class: 'pr-dia' },
        kop,
        maak(
          'div',
          { class: 'pr-kaarten' },
          ...dia.kaarten.map((kaart, positie) => {
            const blok = maak(
              'section',
              { class: 'pr-kaart' },
              maak('span', { class: 'pr-kaart-symbool', 'aria-hidden': 'true' }, kaart.symbool),
              ed(maak('h2', {}, kaart.soort), `kaarten.${positie}.soort`),
              ed(maak('p', {}, kaart.vraag), `kaarten.${positie}.vraag`),
            );
            blok.style.setProperty('--kaart-kleur', kaart.kleur);
            return blok;
          }),
        ),
      );
    }
    if (dia.type === 'opdracht') {
      return maak('div', { class: 'pr-dia pr-dia-opdracht' }, maak('span', { class: 'pr-etiket' }, 'Opdracht'), ed(maak('p', { class: 'pr-groot' }, dia.tekst), 'tekst'), onder);
    }
    if (dia.type === 'planeet') {
      const bol = maak('div', { class: `pr-bol${dia.ring ? ' pr-bol-ring' : ''}`, 'aria-hidden': 'true' }, maak('span', { class: 'pr-bol-vlak' }));
      bol.style.setProperty('--bol-licht', dia.kleur[0]);
      bol.style.setProperty('--bol-donker', dia.kleur[1]);
      return maak(
        'div',
        { class: 'pr-dia pr-dia-planeet' },
        maak('div', { class: 'pr-planeet-beeld' }, bol),
        maak(
          'div',
          { class: 'pr-planeet-tekst' },
          maak('span', { class: 'pr-etiket' }, dia.soort),
          kop,
          maak('p', { class: 'pr-dia-onder' }, dia.uiterlijk),
          maak(
            'dl',
            { class: 'pr-feiten pr-feiten-rij' },
            ...dia.feiten.map((feit, positie) => maak('div', {}, ed(maak('dt', {}, feit.label), `feiten.${positie}.label`), ed(maak('dd', {}, feit.waarde), `feiten.${positie}.waarde`))),
          ),
        ),
      );
    }
    if (dia.type === 'feiten') {
      return maak(
        'div',
        { class: 'pr-dia' },
        kop,
        maak('dl', { class: 'pr-feiten pr-feiten-raster' }, ...dia.feiten.map((feit, positie) => maak('div', {}, ed(maak('dt', {}, feit.label), `feiten.${positie}.label`), ed(maak('dd', {}, feit.waarde), `feiten.${positie}.waarde`)))),
      );
    }
    if (dia.type === 'twee') {
      const kolom = (inhoud, sleutel) => maak('section', { class: 'pr-kolom' }, ed(maak('h2', {}, inhoud.kop), `${sleutel}.kop`), lijst(inhoud.tekst, `${sleutel}.tekst`));
      return maak('div', { class: 'pr-dia' }, kop, maak('div', { class: 'pr-twee' }, kolom(dia.links, 'links'), kolom(dia.rechts, 'rechts')));
    }
    if (dia.type === 'vraag') {
      return maak(
        'div',
        { class: 'pr-dia pr-dia-opdracht' },
        ed(maak('span', { class: 'pr-etiket' }, dia.titel), 'titel'),
        ed(maak('p', { class: 'pr-groot' }, dia.vraag), 'vraag'),
        staat.onthul || staat.bewerken ? ed(maak('p', { class: 'pr-antwoord pr-antwoord-zichtbaar', 'aria-live': 'polite' }, dia.antwoord), 'antwoord') : maak('p', { class: 'pr-antwoord', 'aria-live': 'polite' }, ' '),
      );
    }
    if (dia.type === 'simulatie') {
      const knop = maak('button', { class: 'pr-knop pr-knop-groot', type: 'button', 'data-actie': 'live' }, dia.knop || 'Start de live simulatie');
      return maak('div', { class: 'pr-dia pr-dia-opdracht' }, maak('span', { class: 'pr-etiket' }, 'Live simulatie'), kop, onder, BEAMER ? null : knop);
    }
    return maak('div', { class: 'pr-dia' }, kop, onder, dia.punten ? lijst(dia.punten) : null);
  };

  const timerBlok = () => {
    const aflevering = huidigeAflevering();
    const timer = timerVoor(aflevering);
    if (!timer) return null;
    const rest = timerResterend(timer);
    const loopt = Boolean(timer.eindTijd);
    const blok = maak(
      'div',
      { class: `pr-timer${rest <= 0 ? ' pr-timer-af' : rest <= 60 && loopt ? ' pr-timer-bijna' : ''}`, role: 'timer', 'aria-label': 'Timer' },
      maak('output', { class: 'pr-timer-cijfers' }, tijdTekst(rest)),
    );
    if (!BEAMER) {
      blok.append(
        maak(
          'div',
          { class: 'pr-timer-knoppen' },
          maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'timer-wissel' }, loopt ? 'Pauze' : rest < timer.duur && rest > 0 ? 'Verder' : 'Start'),
          maak('button', { class: 'pr-knop pr-knop-stil', type: 'button', 'data-actie': 'timer-reset' }, 'Opnieuw'),
        ),
      );
    }
    return blok;
  };

  const notitieBlok = () => {
    const dia = huidigeDia();
    const sleutel = notitieSleutel(huidigeAflevering(), dia);
    const eigen = document.createElement('textarea');
    eigen.className = 'pr-eigen-notitie';
    eigen.rows = 4;
    eigen.id = 'pr-eigen-notitie';
    eigen.value = eigenNotities[sleutel] || '';
    eigen.placeholder = 'Schrijf hier je eigen notitie. Alleen jij ziet die.';
    eigen.addEventListener('input', () => bewaarEigenNotitie(sleutel, eigen.value));
    return maak(
      'aside',
      { class: 'pr-notities', id: 'pr-notities', 'aria-label': 'Notities voor de docent' },
      maak('div', { class: 'pr-notities-standaard' }, maak('h2', {}, 'Notities voor jou'), maak('p', {}, dia && dia.notitie ? dia.notitie : 'Geen standaardnotities bij deze dia.')),
      maak('div', { class: 'pr-notities-eigen' }, maak('label', { class: 'pr-eigen-label', for: 'pr-eigen-notitie' }, 'Mijn eigen notitie'), eigen),
    );
  };

  const overzichtBlok = () => {
    const aflevering = huidigeAflevering();
    const raster = maak('ol', { class: 'pr-overzicht-raster' });
    aflevering.dias.forEach((dia, positie) => {
      const knop = maak(
        'button',
        { class: `pr-mini${positie === staat.dia ? ' pr-mini-huidig' : ''}`, type: 'button', 'data-actie': 'ga', 'data-dia': String(positie) },
        maak('span', { class: 'pr-mini-nummer' }, String(positie + 1)),
        maak('span', { class: 'pr-mini-titel' }, dia.titel),
        maak('span', { class: 'pr-mini-soort' }, { planeet: 'Planeet', feiten: 'Cijfers', vraag: 'Vraag', simulatie: 'Live simulatie', opdracht: 'Opdracht', twee: 'Vergelijking', titel: 'Titel', kaarten: 'Kaarten', reeks: 'Beeldreeks', media: 'Beeld en tekst' }[dia.type] || 'Tekst'),
      );
      raster.append(maak('li', {}, knop));
    });
    return maak(
      'div',
      { class: 'pr-overzicht', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Overzicht van alle dia’s' },
      maak('div', { class: 'pr-overzicht-kop' }, maak('h2', {}, 'Alle dia’s'), maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'overzicht' }, 'Sluiten')),
      raster,
    );
  };

  const liveBlok = (dia) =>
    maak(
      'div',
      { class: 'pr-live' },
      maak('iframe', { class: 'pr-live-kader', src: `../${dia.pad}?voorbeeld=presentatie`, title: dia.titel, allow: 'fullscreen' }),
      BEAMER ? null : maak('button', { class: 'pr-knop pr-knop-groot pr-live-terug', type: 'button', 'data-actie': 'live' }, '← Terug naar de slides'),
    );

  const filmStaat = () => [...spelerEl.querySelectorAll('video')].map((film) => ({ src: film.getAttribute('src'), tijd: film.currentTime, speelt: !film.paused }));

  const zetFilm = (film, tijd, speelt) => {
    const toepassen = () => {
      if (Math.abs(film.currentTime - tijd) > 0.4) film.currentTime = tijd;
      if (speelt && film.paused) film.play().catch(() => {});
      if (!speelt && !film.paused) film.pause();
    };
    if (film.readyState >= 1) toepassen();
    else film.addEventListener('loadedmetadata', toepassen, { once: true });
  };

  const koppelFilms = (bewaard) => {
    spelerEl.querySelectorAll('video').forEach((film) => {
      const eerder = bewaard.find((item) => item.src === film.getAttribute('src'));
      if (eerder) {
        if (eerder.tijd > 0 || eerder.speelt) zetFilm(film, eerder.tijd, eerder.speelt);
      } else {
        film.muted = true;
        film.play().catch(() => {});
      }
      if (BEAMER) return;
      const meld = () => {
        if (kanaal) kanaal.postMessage({ soort: 'film', src: film.getAttribute('src'), tijd: film.currentTime, speelt: !film.paused });
      };
      ['play', 'pause', 'seeked'].forEach((naam) => film.addEventListener(naam, meld));
    });
  };

  const vervangTimer = () => {
    const oud = spelerEl.querySelector('.pr-timer');
    const nieuw = timerBlok();
    if (oud && nieuw) oud.replaceWith(nieuw);
    else toonScherm();
  };

  const speler = () => {
    const bewaardeFilms = filmStaat();
    const aflevering = huidigeAflevering();
    const dia = huidigeDia();
    const totaal = aflevering.dias.length;
    const kleur = aflevering.kleur;
    spelerEl.style.setProperty('--aflevering-1', kleur[0]);
    spelerEl.style.setProperty('--aflevering-2', kleur[1]);
    spelerEl.className = `pr-speler${staat.notities && !BEAMER ? ' pr-met-notities' : ''}${BEAMER ? ' pr-beamer' : ''}`;

    const balk = BEAMER
      ? null
      : maak(
          'div',
          { class: 'pr-balk' },
          maak('button', { class: 'pr-knop pr-knop-stil', type: 'button', 'data-actie': 'menu' }, '← Menu'),
          maak('p', { class: 'pr-balk-titel' }, aflevering.titel),
          maak('p', { class: 'pr-teller', 'aria-live': 'polite' }, `${staat.dia + 1}/${totaal}`),
          maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'overzicht', 'aria-keyshortcuts': 'O' }, 'Overzicht'),
          staat.voorbeeldStandaard ? null : maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'editor', 'aria-keyshortcuts': 'E' }, 'Aanpassen'),
          maak('button', { class: `pr-knop${staat.notities ? ' pr-knop-aan' : ''}`, type: 'button', 'data-actie': 'notities', 'aria-pressed': String(staat.notities), 'aria-keyshortcuts': 'N' }, 'Notities'),
          maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'beamer' }, 'Beamerscherm'),
          maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'volledig', 'aria-keyshortcuts': 'F' }, staat.volledig ? 'Venster' : 'Volledig scherm'),
        );

    const voet = BEAMER
      ? null
      : maak(
          'div',
          { class: 'pr-voet' },
          maak('button', { class: 'pr-knop pr-knop-groot', type: 'button', 'data-actie': 'vorige', disabled: staat.dia === 0 }, '← Vorige'),
          maak('button', { class: 'pr-knop pr-knop-groot pr-knop-hoofd', type: 'button', 'data-actie': 'volgende' }, staat.onthul < stappenVan(dia) ? (dia.type === 'vraag' ? 'Toon antwoord' : 'Volgend beeld →') : staat.dia === totaal - 1 ? 'Klaar' : 'Volgende →'),
        );

    spelerEl.replaceChildren(
      ...[
        balk,
        maak('div', { class: 'pr-podium' }, timerBlok(), sjabloonDia(dia)),
        voet,
        BEAMER || !staat.notities ? null : notitieBlok(),
        staat.overzicht && !BEAMER ? overzichtBlok() : null,
        staat.live && dia.type === 'simulatie' ? liveBlok(dia) : null,
      ].filter(Boolean),
    );
    koppelFilms(bewaardeFilms);
    if (BEAMER) {
      const kader = spelerEl.querySelector('.pr-podium');
      if (kader) kader.dataset.beamer = '1';
    }
  };

  const knop = (tekst, actie, extra = '', data = {}) => maak('button', { class: `pr-knop ${extra}`.trim(), type: 'button', 'data-actie': actie, ...data }, tekst);

  const menuBanner = () => {
    if (staat.voorbeeldStandaard) {
      return maak(
        'div',
        { class: 'pr-aangepast pr-aangepast-voorbeeld', role: 'status' },
        maak('p', {}, 'Je bekijkt nu de nieuwe standaardversie. Je eigen versie blijft bewaard totdat je kiest.'),
        knop('Gebruik de nieuwe standaard', 'gebruik-standaard', 'pr-knop-aan'),
        knop('Houd mijn versie', 'houd-mijn'),
        knop('Terug naar mijn versie', 'terug-mijn', 'pr-knop-stil'),
      );
    }
    if (isAdmin) {
      return maak(
        'div',
        { class: 'pr-aangepast', role: 'status' },
        maak('p', {}, heeftConcept() ? 'Je bent beheerder. Je werkt in het gedeelde concept met niet-gepubliceerde wijzigingen. Docenten zien die pas na publiceren.' : 'Je bent beheerder. Wat je aanpast komt in het gedeelde concept. Docenten zien het pas na publiceren.'),
        knop('Publiceren en beheer', 'beheer', 'pr-knop-aan'),
        knop('Download concept', 'download', 'pr-knop-stil'),
        heeftConcept() ? knop('Concept weggooien', 'herstel', 'pr-knop-stil') : null,
      );
    }
    if (!aangepast.actief) return null;
    return maak(
      'div',
      { class: 'pr-aangepast', role: 'status' },
      maak('p', {}, `${aangepast.verouderd ? 'Er is een nieuwe standaardversie gepubliceerd. Jij gebruikt nog je eigen aangepaste versie. ' : 'Je gebruikt je eigen aangepaste versie. '}${aangepast.inAccount ? 'Alleen jij ziet hem, ook op een andere computer.' : 'Hij staat in deze browser.'}`),
      aangepast.verouderd ? knop('Bekijk de nieuwe standaard', 'bekijk-standaard', 'pr-knop-aan') : null,
      aangepast.verouderd ? knop('Houd mijn versie', 'houd-mijn') : null,
      knop('Download mijn versie', 'download', 'pr-knop-stil'),
      aangepast.verouderd ? null : knop('Stel voor als standaard', 'stel-voor'),
      aangepast.verouderd ? null : knop('Terug naar standaard', 'herstel', 'pr-knop-stil'),
    );
  };

  const offlineBlok = () => {
    if (typeof PresentatieOffline === 'undefined' || typeof PresentatieExport === 'undefined') return null;
    const les = presentatie();
    return maak(
      'details',
      { class: 'pr-hulp pr-offline' },
      maak('summary', {}, 'Voorbereiden en PowerPoint'),
      maak('p', { class: 'hint' }, 'Met Voorbereiden laadt je browser alle beelden en filmpjes van een aflevering vooraf. Daarna werken ze ook als het wifi in de klas haperte. Inloggen blijft online nodig.'),
      maak(
        'ul',
        { class: 'pr-offline-lijst' },
        ...les.afleveringen.map((aflevering) =>
          maak(
            'li',
            {},
            maak('span', { class: 'pr-offline-naam' }, aflevering.titel),
            maak('span', { class: 'pr-offline-status', 'data-voor': aflevering.id }, PresentatieOffline.statusTekst(aflevering.id)),
            knop('Voorbereiden', 'voorbereiden', '', { 'data-id': aflevering.id }),
            knop('PowerPoint', 'powerpoint', 'pr-knop-stil', { 'data-id': aflevering.id }),
          ),
        ),
      ),
    );
  };

  const menu = () => {
    const les = presentatie();
    const kaarten = les.afleveringen.map((aflevering, positie) => {
      const kaart = maak(
        'button',
        { class: 'pr-poster', type: 'button', 'data-actie': 'open', 'data-id': aflevering.id },
        maak('span', { class: 'pr-poster-nummer' }, String(positie + 1)),
        maak('span', { class: 'pr-poster-symbool', 'aria-hidden': 'true' }, aflevering.symbool),
        maak('span', { class: 'pr-poster-titel' }, aflevering.titel),
        maak('span', { class: 'pr-poster-meta' }, `${aflevering.duur} min · ${aflevering.dias.length} dia’s${aflevering.timer ? ' · timer' : ''}`),
      );
      kaart.style.setProperty('--aflevering-1', aflevering.kleur[0]);
      kaart.style.setProperty('--aflevering-2', aflevering.kleur[1]);
      return kaart;
    });
    const totaalMinuten = les.afleveringen.reduce((som, aflevering) => som + aflevering.duur, 0);
    startEl.replaceChildren(
      maak(
        'header',
        { class: 'pr-menu-kop' },
        maak('a', { class: 'pr-knop pr-knop-stil', href: 'dashboard.html' }, '← Terug naar klassen'),
        maak('div', {}, maak('p', { class: 'pr-etiket' }, `Les ${les.les}`), maak('h1', {}, les.titel), maak('p', { class: 'hint' }, `${les.afleveringen.length} afleveringen · ongeveer ${totaalMinuten} minuten`)),
        maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'beamer' }, 'Open beamerscherm'),
      ),
      menuBanner(),
      maak('section', { class: 'pr-poster-raster', 'aria-label': 'Afleveringen' }, ...kaarten, maak('button', { class: 'pr-poster pr-poster-nieuw', type: 'button', 'data-actie': 'nieuwe-aflevering' }, maak('span', { class: 'pr-poster-plus', 'aria-hidden': 'true' }, '+'), maak('span', { class: 'pr-poster-titel' }, 'Nieuwe aflevering'))),
      offlineBlok(),
      maak(
        'details',
        { class: 'pr-hulp' },
        maak('summary', {}, 'Hoe werkt het met de beamer?'),
        maak(
          'ul',
          {},
          maak('li', {}, 'Open dit scherm op je laptop. Klik op "Open beamerscherm": dit opent een tweede venster zonder notities.'),
          maak('li', {}, 'Sleep het beamervenster naar de beamer en druk daar op F voor volledig scherm. Jouw eigen venster houdt de notities.'),
          maak('li', {}, 'Heb je maar één scherm of staat de beamer in spiegelen? Dan zie je op de beamer wat jij ziet. Zet dan de notities uit met N of gebruik volledig scherm: daar staan de notities standaard uit.'),
          maak('li', {}, 'Een live simulatie bedien je in het venster waarin je hem opent. Bij twee vensters bedien je hem dus in het beamervenster.'),
          maak('li', {}, 'Sneltoetsen: pijltjes of spatie = vorige of volgende, N = notities, O = overzicht, F = volledig scherm, Esc = stap terug.'),
        ),
      ),
    );
  };

  const passen = () => {
    const podium = spelerEl.querySelector('.pr-podium');
    const dia = podium && podium.querySelector(':scope > .pr-dia');
    if (!dia) return;
    dia.style.zoom = '';
    if (window.innerWidth < 832 || staat.live) return;
    const past = () => podium.scrollHeight <= podium.clientHeight + 1 && podium.scrollWidth <= podium.clientWidth + 1;
    if (past()) return;
    let laag = 0.3;
    let hoog = 1;
    for (let ronde = 0; ronde < 9; ronde += 1) {
      const midden = (laag + hoog) / 2;
      dia.style.zoom = String(midden);
      if (past()) laag = midden;
      else hoog = midden;
    }
    dia.style.zoom = String(laag);
  };

  const planPassen = () => requestAnimationFrame(passen);

  const zetBewerkbaar = () => {
    spelerEl.classList.toggle('pr-bewerken', staat.bewerken);
    if (!staat.bewerken) return;
    spelerEl.querySelectorAll('[data-bewerk]').forEach((knoop) => {
      knoop.contentEditable = 'plaintext-only';
      if (knoop.contentEditable !== 'plaintext-only') knoop.contentEditable = 'true';
      knoop.classList.add('pr-bewerkbaar');
      knoop.spellcheck = true;
      knoop.lang = 'nl';
    });
  };

  const padOp = (voorwerp, pad) => pad.split('.').reduce((deel, sleutel) => (deel === undefined ? undefined : deel[sleutel]), voorwerp);

  const zetPad = (voorwerp, pad, waarde) => {
    const stukken = pad.split('.');
    const laatste = stukken.pop();
    const doel = stukken.reduce((deel, sleutel) => deel[sleutel], voorwerp);
    doel[laatste] = waarde;
  };

  const toonScherm = (zonderEditor = false) => {
    staat.bewerken = !BEAMER && !staat.volledig && !staat.voorbeeldStandaard && staat.aflevering !== null && typeof PresentatieEditor !== 'undefined' && PresentatieEditor.isOpen();
    if (staat.aflevering === null || !huidigeAflevering()) {
      startEl.hidden = false;
      spelerEl.hidden = true;
      if (!BEAMER) {
        menu();
        if (typeof PresentatieEditor !== 'undefined') PresentatieEditor.ververs();
      } else startEl.replaceChildren(maak('div', { class: 'pr-wacht' }, maak('p', { class: 'pr-groot' }, 'De presentatie begint zo.')));
      document.title = `Presenteren – ${SITE_NAAM}`;
      return;
    }
    startEl.hidden = true;
    spelerEl.hidden = false;
    speler();
    zetBewerkbaar();
    planPassen();
    document.title = `${huidigeAflevering().titel} – ${SITE_NAAM}`;
    if (!BEAMER && !zonderEditor && typeof PresentatieEditor !== 'undefined') PresentatieEditor.ververs();
  };

  const bijwerkenTimer = () => {
    const blok = spelerEl.querySelector('.pr-timer-cijfers');
    const aflevering = huidigeAflevering();
    const timer = timerVoor(aflevering);
    if (!blok || !timer) return;
    const rest = timerResterend(timer);
    blok.textContent = tijdTekst(rest);
    const houder = blok.parentElement;
    houder.classList.toggle('pr-timer-af', rest <= 0);
    houder.classList.toggle('pr-timer-bijna', rest > 0 && rest <= 60 && Boolean(timer.eindTijd));
    if (timer.eindTijd && rest <= 0) {
      timer.eindTijd = null;
      timer.rest = 0;
      if (!timer.afgegaan) {
        timer.afgegaan = true;
        piep();
      }
      if (!BEAMER) {
        verstuur();
        vervangTimer();
      }
    }
  };

  const zetHash = () => {
    const doel = staat.aflevering ? `#${staat.les}/${staat.aflevering}/${staat.dia + 1}` : '';
    if (!BEAMER && location.hash !== doel) history.replaceState(null, '', doel || location.pathname + location.search);
  };

  const wijzig = () => {
    toonScherm();
    zetHash();
    verstuur();
  };

  const open = (id, dia = 0) => {
    const aflevering = presentatie().afleveringen.find((item) => item.id === id);
    if (!aflevering) return;
    staat.aflevering = id;
    staat.dia = Math.min(Math.max(dia, 0), aflevering.dias.length - 1);
    staat.onthul = 0;
    staat.live = false;
    staat.overzicht = false;
    wijzig();
  };

  const naarMenu = () => {
    staat.aflevering = null;
    staat.live = false;
    staat.overzicht = false;
    staat.onthul = 0;
    wijzig();
  };

  const ga = (positie) => {
    const aflevering = huidigeAflevering();
    if (!aflevering) return;
    staat.dia = Math.min(Math.max(positie, 0), aflevering.dias.length - 1);
    staat.onthul = 0;
    staat.live = false;
    staat.overzicht = false;
    wijzig();
  };

  const volgende = () => {
    const aflevering = huidigeAflevering();
    const dia = huidigeDia();
    if (!aflevering || staat.live) return;
    if (staat.onthul < stappenVan(dia)) {
      staat.onthul += 1;
      wijzig();
      return;
    }
    if (staat.dia === aflevering.dias.length - 1) {
      naarMenu();
      return;
    }
    ga(staat.dia + 1);
  };

  const vorige = () => {
    if (!huidigeAflevering() || staat.live) return;
    if (staat.onthul > 0) {
      staat.onthul -= 1;
      wijzig();
      return;
    }
    if (staat.dia > 0) ga(staat.dia - 1);
  };

  const wisselNotities = () => {
    staat.notities = !staat.notities;
    if (!staat.volledig) bewaarVoorkeur(staat.notities);
    toonScherm();
  };

  const wisselOverzicht = () => {
    if (!huidigeAflevering()) return;
    staat.overzicht = !staat.overzicht;
    wijzig();
  };

  const wisselLive = () => {
    const dia = huidigeDia();
    if (!dia || dia.type !== 'simulatie') return;
    staat.live = !staat.live;
    wijzig();
  };

  const wisselTimer = () => {
    const timer = timerVoor(huidigeAflevering());
    if (!timer) return;
    if (timer.eindTijd) {
      timer.rest = timerResterend(timer);
      timer.eindTijd = null;
    } else {
      if (timer.rest <= 0) {
        timer.rest = timer.duur;
        timer.afgegaan = false;
      }
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();
      } catch (fout) {
        void fout;
      }
      timer.eindTijd = Date.now() + timer.rest * 1000;
    }
    vervangTimer();
    verstuur();
  };

  const resetTimer = () => {
    const timer = timerVoor(huidigeAflevering());
    if (!timer) return;
    timer.eindTijd = null;
    timer.rest = timer.duur;
    timer.afgegaan = false;
    vervangTimer();
    verstuur();
  };

  const wisselVolledig = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (fout) {
      void fout;
    }
  };

  const openBeamer = () => {
    if (beamerVenster && !beamerVenster.closed) {
      beamerVenster.focus();
      verstuur();
      return;
    }
    beamerVenster = window.open(`${location.pathname}?beamer=1`, 'speel-met-sterren-beamer', 'popup,width=1280,height=720');
    setTimeout(verstuur, 800);
  };

  const stapTerug = () => {
    if (staat.overzicht) wisselOverzicht();
    else if (staat.live) wisselLive();
    else if (staat.aflevering !== null && !document.fullscreenElement) naarMenu();
  };

  const acties = {
    open: (doel) => open(doel.dataset.id),
    menu: naarMenu,
    ga: (doel) => ga(Number(doel.dataset.dia)),
    vorige,
    volgende,
    overzicht: wisselOverzicht,
    notities: wisselNotities,
    live: wisselLive,
    'timer-wissel': wisselTimer,
    'timer-reset': resetTimer,
    volledig: wisselVolledig,
    beamer: openBeamer,
    editor: () => typeof PresentatieEditor !== 'undefined' && PresentatieEditor.wissel(),
    'nieuwe-aflevering': () => typeof PresentatieEditor !== 'undefined' && PresentatieEditor.nieuweAflevering(),
    download: downloadConfig,
    herstel: () => {
      if (window.confirm(herstelBevestiging())) herstelStandaard();
    },
    'bekijk-standaard': bekijkStandaard,
    'gebruik-standaard': gebruikNieuweStandaard,
    'houd-mijn': houdMijnVersie,
    'terug-mijn': terugNaarMijn,
    'stel-voor': stelVoor,
    beheer: () => typeof PresentatieBeheer !== 'undefined' && PresentatieBeheer.open(),
    voorbereiden: async (doel) => {
      const aflevering = presentatie().afleveringen.find((item) => item.id === doel.dataset.id);
      const status = document.querySelector(`.pr-offline-status[data-voor="${doel.dataset.id}"]`);
      doel.disabled = true;
      await PresentatieOffline.bereid(aflevering, bron, (tekst) => {
        if (status) status.textContent = tekst;
      });
      doel.disabled = false;
    },
    powerpoint: async (doel) => {
      const aflevering = presentatie().afleveringen.find((item) => item.id === doel.dataset.id);
      const status = document.querySelector(`.pr-offline-status[data-voor="${doel.dataset.id}"]`);
      const eerder = doel.textContent;
      doel.disabled = true;
      doel.textContent = 'Bezig…';
      try {
        await PresentatieExport.maak(presentatie(), aflevering, bron, (tekst) => {
          if (status) status.textContent = tekst;
        });
        if (status) status.textContent = 'PowerPoint is gedownload.';
      } catch (fout) {
        void fout;
        if (status) status.textContent = 'De PowerPoint maken lukt nu niet. Controleer je internetverbinding en probeer het opnieuw.';
      }
      doel.disabled = false;
      doel.textContent = eerder;
    },
  };

  const volgFocus = (pad) => {
    const doel = spelerEl.querySelector(`[data-bewerk="${pad}"]`);
    if (!doel) return;
    doel.focus();
    const bereik = document.createRange();
    bereik.selectNodeContents(doel);
    bereik.collapse(false);
    const selectie = window.getSelection();
    selectie.removeAllRanges();
    selectie.addRange(bereik);
  };

  const bindBewerken = () => {
    spelerEl.addEventListener('input', (gebeurtenis) => {
      const knoop = gebeurtenis.target.closest && gebeurtenis.target.closest('[data-bewerk]');
      const dia = huidigeDia();
      if (!knoop || !staat.bewerken || !dia) return;
      zetPad(dia, knoop.dataset.bewerk, knoop.textContent.replace(/\s*\n+\s*/g, ' '));
      bewaarAangepast();
      planPassen();
      if (typeof PresentatieEditor !== 'undefined') PresentatieEditor.synchroniseer();
    });
    spelerEl.addEventListener('keydown', (gebeurtenis) => {
      const knoop = gebeurtenis.target.closest && gebeurtenis.target.closest('li[data-bewerk]');
      const dia = huidigeDia();
      if (!knoop || !staat.bewerken || !dia || gebeurtenis.shiftKey) return;
      const stukken = knoop.dataset.bewerk.split('.');
      const positie = Number(stukken.pop());
      const lijstPad = stukken.join('.');
      const rij = padOp(dia, lijstPad);
      if (!Array.isArray(rij)) return;
      if (gebeurtenis.key === 'Enter') {
        gebeurtenis.preventDefault();
        rij.splice(positie + 1, 0, '');
        bewaarAangepast();
        toonScherm(true);
        volgFocus(`${lijstPad}.${positie + 1}`);
        if (typeof PresentatieEditor !== 'undefined') PresentatieEditor.synchroniseer();
      } else if (gebeurtenis.key === 'Backspace' && knoop.textContent === '' && rij.length > 1) {
        gebeurtenis.preventDefault();
        rij.splice(positie, 1);
        bewaarAangepast();
        toonScherm(true);
        volgFocus(`${lijstPad}.${Math.max(0, positie - 1)}`);
        if (typeof PresentatieEditor !== 'undefined') PresentatieEditor.synchroniseer();
      }
    });
  };

  const bindEvents = () => {
    bindBewerken();
    document.addEventListener('click', (gebeurtenis) => {
      if (BEAMER) return;
      const doel = gebeurtenis.target.closest('[data-actie]');
      if (doel && acties[doel.dataset.actie]) acties[doel.dataset.actie](doel);
    });

    document.addEventListener('keydown', (gebeurtenis) => {
      if (BEAMER) {
        if (gebeurtenis.key.toLowerCase() === 'f') wisselVolledig();
        return;
      }
      if (gebeurtenis.metaKey || gebeurtenis.ctrlKey || gebeurtenis.altKey) return;
      if (gebeurtenis.target.isContentEditable) {
        if (gebeurtenis.key === 'Escape') gebeurtenis.target.blur();
        return;
      }
      if (gebeurtenis.target.closest && gebeurtenis.target.closest('input, textarea, select')) return;
      const toets = gebeurtenis.key;
      const knopFocus = gebeurtenis.target.closest && gebeurtenis.target.closest('button, a, summary');
      if (!huidigeAflevering()) return;
      if (toets === 'ArrowRight' || toets === 'PageDown' || (toets === ' ' && !knopFocus)) {
        gebeurtenis.preventDefault();
        volgende();
      } else if (toets === 'ArrowLeft' || toets === 'PageUp') {
        gebeurtenis.preventDefault();
        vorige();
      } else if (toets === 'Escape') {
        gebeurtenis.preventDefault();
        stapTerug();
      } else if (toets.toLowerCase() === 'o') {
        wisselOverzicht();
      } else if (toets.toLowerCase() === 'n') {
        wisselNotities();
      } else if (toets.toLowerCase() === 'f') {
        wisselVolledig();
      } else if (toets.toLowerCase() === 'e' && !staat.volledig) {
        acties.editor();
      }
    });

    let startX = null;
    spelerEl.addEventListener('touchstart', (gebeurtenis) => {
      startX = gebeurtenis.touches.length === 1 ? gebeurtenis.touches[0].clientX : null;
    }, { passive: true });
    spelerEl.addEventListener('touchend', (gebeurtenis) => {
      if (startX === null || BEAMER || staat.live || staat.overzicht) return;
      const verschil = gebeurtenis.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(verschil) > 60) (verschil < 0 ? volgende : vorige)();
    }, { passive: true });

    document.addEventListener('fullscreenchange', () => {
      staat.volledig = Boolean(document.fullscreenElement);
      if (!BEAMER) staat.notities = staat.volledig ? false : voorkeurNotities();
      toonScherm();
    });

    window.addEventListener('hashchange', () => {
      if (BEAMER) return;
      leesHash();
      wijzig();
    });
  };

  const leesHash = () => {
    const [les, id, dia] = location.hash.slice(1).split('/');
    const gevonden = PRESENTATIES.find((item) => item.les === Number(les));
    if (!gevonden) return;
    staat.les = gevonden.les;
    const aflevering = gevonden.afleveringen.find((item) => item.id === id);
    if (!aflevering) return;
    staat.aflevering = aflevering.id;
    staat.dia = Math.min(Math.max((Number(dia) || 1) - 1, 0), aflevering.dias.length - 1);
  };

  const ontvang = (bericht) => {
    if (bericht.soort === 'vraag-staat' && !BEAMER) {
      verstuur();
      return;
    }
    if (bericht.soort === 'film' && BEAMER) {
      const film = [...spelerEl.querySelectorAll('video')].find((item) => item.getAttribute('src') === bericht.src);
      if (film) zetFilm(film, bericht.tijd, bericht.speelt);
      return;
    }
    if (bericht.soort !== 'staat' || !BEAMER) return;
    const zelfdeDia = staat.les === bericht.les && staat.aflevering === bericht.aflevering && staat.dia === bericht.dia && staat.onthul === bericht.onthul && staat.live === bericht.live;
    Object.assign(staat, {
      les: bericht.les,
      aflevering: bericht.aflevering,
      dia: bericht.dia,
      onthul: bericht.onthul,
      live: bericht.live,
      timers: bericht.timers,
      overzicht: false,
    });
    if (zelfdeDia && staat.aflevering !== null && spelerEl.querySelector('.pr-podium')) vervangTimer();
    else toonScherm();
  };

  const start = async () => {
    const { data } = await db.auth.getSession();
    if (data.session && data.session.user && data.session.user.id) {
      gebruikerId = data.session.user.id;
      opslagSleutel = `${OPSLAG_BASIS}-${gebruikerId}`;
    }
    if (!BEAMER) {
      if (!data.session) {
        location.replace('login.html');
        return;
      }
      staat.notities = voorkeurNotities();
      aangepast.email = (data.session.user && data.session.user.email) || '';
      notitieSleutelLokaal = `${EIGEN_NOTITIES}-${gebruikerId}`;
    } else {
      document.body.classList.add('pr-beamer-modus');
    }
    try {
      kanaal = new BroadcastChannel(KANAAL);
      kanaal.addEventListener('message', (gebeurtenis) => ontvang(gebeurtenis.data));
    } catch (fout) {
      void fout;
    }
    const { data: adminAntwoord } = await db.rpc('is_admin');
    isAdmin = adminAntwoord === true;
    aangepast.admin = isAdmin;
    await laadStandaard();
    if (isAdmin) {
      const lokaal = leesLokaal();
      if (lokaal && lokaal.geupload === false && geldig(lokaal.data)) {
        PRESENTATIES.splice(0, PRESENTATIES.length, ...lokaal.data);
        if (!BEAMER) await uploadNaarAccount();
      } else {
        await laadConcept();
      }
    } else {
      laadAangepast();
      if (!BEAMER) await laadVanAccount();
    }
    huidigeSnap = JSON.stringify(PRESENTATIES);
    if (!BEAMER) await laadEigenNotities();
    if (typeof PresentatieOffline !== 'undefined') PresentatieOffline.registreer();
    bindEvents();
    window.addEventListener('storage', (gebeurtenis) => {
      if (gebeurtenis.key !== opslagSleutel) return;
      if (gebeurtenis.newValue === null) {
        location.reload();
        return;
      }
      laadAangepast();
      if (!huidigeAflevering()) staat.aflevering = null;
      toonScherm();
    });
    window.addEventListener('resize', planPassen);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(planPassen).observe(spelerEl);
    spelerEl.addEventListener('load', planPassen, true);
    spelerEl.addEventListener('loadedmetadata', planPassen, true);
    if (!BEAMER) leesHash();
    toonScherm();
    if (BEAMER && kanaal) kanaal.postMessage({ soort: 'vraag-staat' });
    ticker = setInterval(bijwerkenTimer, 250);
  };

  start();
  const api = {
    staat,
    gegevens: () => PRESENTATIES,
    les: presentatie,
    aflevering: huidigeAflevering,
    dia: huidigeDia,
    toon: toonScherm,
    open,
    ga,
    naarMenu,
    wisselNotities,
    bewaar: () => {
      const gelukt = bewaarAangepast();
      return gelukt;
    },
    vergeetTimer: (id) => {
      delete staat.timers[id];
    },
    aangepast,
    download: downloadConfig,
    herstel: herstelStandaard,
    herstelBevestiging,
    ongedaan,
    kanOngedaan: () => geschiedenis.length > 0,
    zetPad,
    bron,
    gebruiker: () => gebruikerId,
    vervang: (data) => {
      if (!geldig(data)) return false;
      PRESENTATIES.splice(0, PRESENTATIES.length, ...data);
      bewaarAangepast();
      staat.aflevering = null;
      toonScherm();
      return true;
    },
    verstuur,
    isAdmin: () => isAdmin,
    spoel: async () => {
      clearTimeout(uploadTimer);
      return uploadNaarAccount();
    },
    heeftConcept,
    gepubliceerd: () => standaardKopie,
    zetConcept: (data) => {
      if (!isAdmin || !geldig(data)) return false;
      PRESENTATIES.splice(0, PRESENTATIES.length, ...data);
      bewaarAangepast();
      if (!huidigeAflevering()) staat.aflevering = null;
      toonScherm();
      return true;
    },
    naPubliceren: (data) => {
      standaardKopie = JSON.parse(JSON.stringify(data));
      basisHash = hash(JSON.stringify(data));
      aangepast.standaardUitAccount = true;
      toonScherm();
    },
    bekijkStandaard,
    stelVoor,
  };
  return api;
})();
