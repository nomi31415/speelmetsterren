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
  const toekomst = [];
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

  PresentatieModel.migreer(PRESENTATIES);
  const BASIS_LESSEN = JSON.parse(JSON.stringify(PRESENTATIES));
  let basisHash = hash(JSON.stringify(PRESENTATIES));

  const meldStatus = (tekst, fout = false) => {
    aangepast.status = tekst;
    if (typeof PresentatieEditor !== 'undefined') PresentatieEditor.status(tekst, fout);
  };

  const bruikbaar = (data) => {
    const goed = Array.isArray(data) && data.length > 0 && data.every((les) => les && Array.isArray(les.afleveringen) && les.afleveringen.length > 0 && les.afleveringen.every((aflevering) => Array.isArray(aflevering.dias) && aflevering.dias.length > 0));
    if (goed) {
      PresentatieModel.migreer(data);
      BASIS_LESSEN.forEach((les) => {
        if (!data.some((deel) => deel.les === les.les)) data.push(JSON.parse(JSON.stringify(les)));
      });
      data.sort((a, b) => a.les - b.les);
    }
    return goed;
  };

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
    if (!lokaal || !bruikbaar(lokaal.data)) return false;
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
      if (geschiedenis.length > 60) geschiedenis.shift();
      toekomst.length = 0;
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
    if (lokaal && lokaal.geupload === false && bruikbaar(lokaal.data)) {
      await uploadNaarAccount();
      return;
    }
    const { data, error } = await db.from(TABEL).select('data, base_hash').maybeSingle();
    if (error) {
      meldStatus('Je account kan de dia’s nog niet bewaren. Ze staan nu alleen in deze browser.', true);
      return;
    }
    if (data && bruikbaar(data.data)) {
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
    if (error || !data || !bruikbaar(data.data)) return;
    PRESENTATIES.splice(0, PRESENTATIES.length, ...data.data);
    standaardKopie = JSON.parse(JSON.stringify(data.data));
    basisHash = hash(JSON.stringify(data.data));
    aangepast.standaardUitAccount = true;
  };

  const laadConcept = async () => {
    const { data, error } = await db.from(CONCEPT_TABEL).select('data').maybeSingle();
    if (error || !data || !bruikbaar(data.data)) return false;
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
    if (!(await Dialoog.bevestig(herstelBevestiging(), { titel: 'Nieuwe standaard gebruiken', ok: 'Ja, gebruik de standaard', annuleer: 'Nee, laat maar', gevaar: true }))) return;
    stopVoorbeeld();
    await herstelStandaard();
  };

  const stelVoor = async () => {
    if (!gebruikerId || isAdmin) return;
    const toelichting = await Dialoog.vraag('Wat heb je aangepast en waarom? Je mag dit leeg laten.', '', { titel: 'Voorstel versturen', ok: 'Versturen', lang: true });
    if (toelichting === null) return;
    const { error } = await db.from(VOORSTEL_TABEL).upsert({ user_id: gebruikerId, data: PRESENTATIES, email: aangepast.email, toelichting: toelichting.slice(0, 500), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    await Dialoog.meld(error ? 'Het voorstel versturen lukt nu niet. Probeer het later nog eens.' : 'Bedankt! Je voorstel is verstuurd. Een beheerder bekijkt het en kan de dia’s overnemen in de standaardversie.', { titel: error ? 'Niet gelukt' : 'Verstuurd' });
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

  const herstelSnap = (snap) => {
    PRESENTATIES.splice(0, PRESENTATIES.length, ...JSON.parse(snap));
    huidigeSnap = snap;
    bewaarAangepast(true);
    const aflevering = huidigeAflevering();
    if (!aflevering) staat.aflevering = null;
    else staat.dia = Math.min(staat.dia, aflevering.dias.length - 1);
  };

  const opnieuw = () => {
    const volgende = toekomst.pop();
    if (!volgende) return false;
    geschiedenis.push(huidigeSnap);
    herstelSnap(volgende);
    return true;
  };

  const ongedaan = () => {
    const vorige = geschiedenis.pop();
    if (!vorige) return false;
    toekomst.push(huidigeSnap);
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
    presenteren: false,
    laser: false,
    richting: 1,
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
  const stappenVan = (dia) => PresentatieModel.stappenVan(dia);
  const stapTekst = () => 'Volgende stap →';
  const simulatieVan = (dia) => (dia && dia.objecten ? dia.objecten.find((voorwerp) => voorwerp.type === 'simulatie') || null : null);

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
      richting: staat.richting,
    });
  };

  const bouwStage = (dia) => PresentatieStage.bouw(dia, { aflevering: huidigeAflevering(), bron, beamer: BEAMER, bewerken: staat.bewerken, timer: staat.bewerken ? undefined : timerBlok, stap: staat.onthul });

  const buur = (vanaf, richting) => {
    const dias = huidigeAflevering().dias;
    for (let positie = vanaf + richting; positie >= 0 && positie < dias.length; positie += richting) {
      if (!dias[positie].verborgen) return positie;
    }
    return null;
  };

  const eersteZichtbare = () => {
    const gevonden = huidigeAflevering().dias.findIndex((dia) => !dia.verborgen);
    return gevonden === -1 ? 0 : gevonden;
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
        { class: `pr-mini${positie === staat.dia ? ' pr-mini-huidig' : ''}${dia.verborgen ? ' pr-mini-verborgen' : ''}`, type: 'button', 'data-actie': 'ga', 'data-dia': String(positie) },
        maak('span', { class: 'pr-mini-vlak' }, PresentatieStage.miniatuur(dia, aflevering, bron)),
        maak('span', { class: 'pr-mini-onder' }, maak('span', { class: 'pr-mini-nummer' }, String(positie + 1)), maak('span', { class: 'pr-mini-titel' }, dia.titel), dia.verborgen ? maak('span', { class: 'pr-mini-soort' }, 'Verborgen') : null),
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

  const liveBlok = (dia) => {
    const simulatie = simulatieVan(dia);
    return maak(
      'div',
      { class: 'pr-live' },
      maak('iframe', { class: 'pr-live-kader', src: `../${simulatie.pad}?voorbeeld=presentatie`, title: dia.titel, allow: 'fullscreen' }),
      BEAMER ? null : maak('button', { class: 'pr-knop pr-knop-groot pr-live-terug', type: 'button', 'data-actie': 'live' }, '← Terug naar de slides'),
    );
  };

  const filmStaat = () => [...spelerEl.querySelectorAll('.pr-podium video')].map((film) => ({ src: film.getAttribute('src'), tijd: film.currentTime, speelt: !film.paused }));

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
    spelerEl.querySelectorAll('.pr-podium video').forEach((film) => {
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
    const oud = [...spelerEl.querySelectorAll('.pr-podium .pr-timer:not(.pr-timer-leeg), .pr-pres-zij .pr-timer')];
    if (!oud.length) {
      toonScherm();
      return;
    }
    oud.forEach((blok) => {
      const nieuw = timerBlok();
      if (nieuw) blok.replaceWith(nieuw);
    });
  };

  const volgendeKnopTekst = (dia) => (staat.onthul < stappenVan(dia) ? stapTekst() : buur(staat.dia, 1) === null ? 'Klaar' : 'Volgende →');

  const volgendeVoorbeeld = () => {
    const aflevering = huidigeAflevering();
    const dia = huidigeDia();
    if (staat.onthul < stappenVan(dia)) return PresentatieStage.bouw(dia, { aflevering, bron, stil: true, stap: staat.onthul + 1 });
    const volgendePositie = buur(staat.dia, 1);
    if (volgendePositie === null) return maak('p', { class: 'pr-volgende-einde' }, 'Dit was de laatste dia.');
    return PresentatieStage.bouw(aflevering.dias[volgendePositie], { aflevering, bron, stil: true, stap: 0 });
  };

  const verversVolgende = () => {
    const houder = spelerEl.querySelector('.pr-volgende');
    if (!houder) return;
    houder.replaceChildren(volgendeVoorbeeld());
    PresentatieStage.pas(houder);
  };

  const klokTekst = () => new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });

  const laserPunt = () => {
    const vlak = spelerEl.querySelector('.pr-podium .pr-vlak');
    if (!vlak) return null;
    let punt = vlak.querySelector(':scope > .pr-laser');
    if (!punt) {
      punt = maak('span', { class: 'pr-laser', 'aria-hidden': 'true' });
      punt.hidden = true;
      vlak.append(punt);
    }
    return punt;
  };

  const zetLaser = (x, y, aan) => {
    const punt = laserPunt();
    if (!punt) return;
    punt.hidden = !aan;
    punt.style.left = `${x * 100}%`;
    punt.style.top = `${y * 100}%`;
  };

  let laatsteDia = null;

  const speler = () => {
    const bewaardeFilms = filmStaat();
    const aflevering = huidigeAflevering();
    const dia = huidigeDia();
    const totaal = aflevering.dias.length;
    const presenteren = staat.presenteren && !BEAMER && !staat.bewerken;
    const overgang = dia.overgang || 'geen';
    const kloon = !staat.bewerken && overgang !== 'geen' && laatsteDia && laatsteDia.aflevering === staat.aflevering && laatsteDia.dia !== staat.dia
      ? (spelerEl.querySelector('.pr-podium .pr-vlak') || { cloneNode: () => null }).cloneNode(true)
      : null;
    spelerEl.style.setProperty('--aflevering-1', aflevering.kleur[0]);
    spelerEl.style.setProperty('--aflevering-2', aflevering.kleur[1]);
    spelerEl.className = `pr-speler${staat.notities && !BEAMER && !staat.bewerken ? ' pr-met-notities' : ''}${BEAMER ? ' pr-beamer' : ''}${staat.bewerken ? ' pr-bewerken' : ''}${presenteren ? ' pr-presenteren' : ''}${staat.laser && !BEAMER ? ' pr-laser-aan' : ''}`;

    const balk = BEAMER
      ? null
      : maak(
          'div',
          { class: 'pr-balk' },
          presenteren
            ? maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'stop-presenteren', 'aria-keyshortcuts': 'Escape' }, '■ Stop presenteren')
            : maak('button', { class: 'pr-knop pr-knop-stil', type: 'button', 'data-actie': 'menu' }, '← Menu'),
          maak('p', { class: 'pr-balk-titel' }, aflevering.titel),
          maak('p', { class: 'pr-teller', 'aria-live': 'polite' }, `${staat.dia + 1}/${totaal}`),
          presenteren ? maak('p', { class: 'pr-klok', 'aria-label': 'Klok' }, klokTekst()) : null,
          presenteren ? null : maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'overzicht', 'aria-keyshortcuts': 'O' }, 'Overzicht'),
          presenteren || staat.voorbeeldStandaard ? null : maak('button', { class: `pr-knop${staat.bewerken ? ' pr-knop-aan' : ''}`, type: 'button', 'data-actie': 'editor', 'aria-keyshortcuts': 'E' }, 'Aanpassen'),
          presenteren || staat.bewerken ? null : maak('button', { class: `pr-knop${staat.notities ? ' pr-knop-aan' : ''}`, type: 'button', 'data-actie': 'notities', 'aria-pressed': String(staat.notities), 'aria-keyshortcuts': 'N' }, 'Notities'),
          staat.bewerken ? null : maak('button', { class: `pr-knop${staat.laser ? ' pr-knop-aan' : ''}`, type: 'button', 'data-actie': 'laser', 'aria-pressed': String(staat.laser), 'aria-keyshortcuts': 'L' }, 'Laserpointer'),
          presenteren || staat.bewerken ? null : maak('button', { class: 'pr-knop pr-knop-hoofd', type: 'button', 'data-actie': 'presenteer-dia' }, '▶ Presenteren vanaf deze dia'),
          presenteren || staat.bewerken ? null : maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'presenteer-begin' }, '▶ Vanaf begin'),
          maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'beamer' }, 'Beamerscherm'),
          presenteren ? null : maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'volledig', 'aria-keyshortcuts': 'F' }, staat.volledig ? 'Venster' : 'Volledig scherm'),
        );

    const voet = BEAMER || staat.bewerken
      ? null
      : maak(
          'div',
          { class: 'pr-voet' },
          maak('button', { class: 'pr-knop pr-knop-groot', type: 'button', 'data-actie': 'vorige', disabled: staat.dia === 0 && staat.onthul === 0 }, '← Vorige'),
          maak('button', { class: 'pr-knop pr-knop-groot pr-knop-hoofd', type: 'button', 'data-actie': 'volgende' }, volgendeKnopTekst(dia)),
        );

    const podium = maak('div', { class: 'pr-podium' }, bouwStage(dia));
    const delen = staat.bewerken && typeof PresentatieEditor !== 'undefined' ? PresentatieEditor.onderdelen() : null;
    const midden = presenteren
      ? maak(
          'div',
          { class: 'pr-pres-raster' },
          podium,
          maak(
            'div',
            { class: 'pr-pres-zij' },
            maak('h2', {}, 'Hierna'),
            maak('div', { class: 'pr-volgende' }, volgendeVoorbeeld()),
            aflevering.timer ? timerBlok() : null,
            notitieBlok(),
          ),
        )
      : podium;

    spelerEl.replaceChildren(
      ...[
        balk,
        delen ? delen.lint : null,
        delen ? delen.miniaturen : null,
        midden,
        delen ? delen.paneel : null,
        voet,
        BEAMER || !staat.notities || presenteren || staat.bewerken ? null : notitieBlok(),
        staat.overzicht && !BEAMER ? overzichtBlok() : null,
        staat.live && simulatieVan(dia) ? liveBlok(dia) : null,
      ].filter(Boolean),
    );
    PresentatieStage.pas(spelerEl);
    if (kloon) {
      const houder = podium.querySelector('.pr-vh');
      kloon.classList.add('pr-kloon');
      houder.dataset.over = overgang;
      houder.dataset.richting = String(staat.richting);
      houder.append(kloon);
      setTimeout(() => {
        kloon.remove();
        delete houder.dataset.over;
      }, 700);
    }
    laatsteDia = { aflevering: staat.aflevering, dia: staat.dia };
    koppelFilms(bewaardeFilms);
    if (delen) PresentatieEditor.koppel(podium);
    if (BEAMER) podium.dataset.beamer = '1';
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

  const materialenBlok = () => {
    const les = presentatie();
    const lijst = (typeof MATERIALEN === 'undefined' ? [] : MATERIALEN).filter((item) => item.les === les.les);
    return maak(
      'details',
      { class: 'pr-hulp pr-materialen', ...(lijst.length ? { open: '' } : {}) },
      maak('summary', {}, 'Materialen bij deze les'),
      lijst.length
        ? maak(
            'ul',
            { class: 'pr-materialen-lijst' },
            ...lijst.map((item) =>
              maak(
                'li',
                {},
                maak('span', { class: 'pr-materiaal-soort' }, item.soort || 'Bestand'),
                maak('a', { href: bron(item.bestand), download: '' }, item.titel),
              ),
            ),
          )
        : maak('p', { class: 'hint' }, 'Er zijn nog geen materialen voor deze les.'),
    );
  };

  let kaartMenuEl = null;

  const sluitKaartMenu = () => {
    if (kaartMenuEl) kaartMenuEl.remove();
    kaartMenuEl = null;
  };

  const openKaartMenu = (id, x, y, anker) => {
    sluitKaartMenu();
    const aflevering = presentatie().afleveringen.find((item) => item.id === id);
    if (!aflevering) return;
    const item = (tekst, actie, extra = '') => maak('button', { class: `pr-kaartmenu-item ${extra}`.trim(), type: 'button', role: 'menuitem', 'data-actie': actie, 'data-id': id }, tekst);
    kaartMenuEl = maak(
      'div',
      { class: 'pr-kaartmenu', role: 'menu', 'aria-label': aflevering.titel },
      item('Download als PowerPoint', 'powerpoint'),
      item('Verwijder aflevering', 'verwijder-aflevering', 'pr-kaartmenu-gevaar'),
    );
    document.body.append(kaartMenuEl);
    const breedte = kaartMenuEl.offsetWidth;
    const hoogte = kaartMenuEl.offsetHeight;
    kaartMenuEl.style.left = `${Math.max(8, Math.min(x, window.innerWidth - breedte - 8))}px`;
    kaartMenuEl.style.top = `${Math.max(8, Math.min(y, window.innerHeight - hoogte - 8))}px`;
    kaartMenuEl.querySelector('button').focus();
    kaartMenuEl.dataset.anker = anker ? '1' : '';
  };

  const openSpeelMenu = (x, y) => {
    sluitKaartMenu();
    const aflevering = huidigeAflevering();
    if (!aflevering) return;
    const eerste = buur(staat.dia, -1) === null && staat.onthul === 0;
    const item = (tekst, actie, extra = {}) =>
      maak('button', { class: 'pr-kaartmenu-item pr-rechtsmenu-item', type: 'button', role: 'menuitem', 'data-actie': actie, ...(extra.uit ? { disabled: '' } : {}) }, maak('span', {}, tekst), ...(extra.toets ? [maak('span', { class: 'pr-menu-toets' }, extra.toets)] : []));
    const streep = () => maak('div', { class: 'pr-menu-streep', role: 'separator' });
    kaartMenuEl = maak(
      'div',
      { class: 'pr-kaartmenu pr-rechtsmenu', role: 'menu', 'aria-label': 'Presentatie' },
      item('Volgende', 'volgende', { toets: '→' }),
      item('Vorige', 'vorige', { toets: '←', uit: eerste }),
      streep(),
      item(staat.overzicht ? 'Overzicht sluiten' : 'Overzicht van alle dia’s', 'overzicht'),
      item(staat.laser ? 'Laserpointer uit' : 'Laserpointer aan', 'laser'),
      item(staat.notities ? 'Notities verbergen' : 'Notities tonen', 'notities'),
      streep(),
      item('Volledig scherm', 'volledig', { toets: 'F' }),
      item('Beamerscherm openen', 'beamer'),
      ...(staat.presenteren ? [streep(), item('Stop met presenteren', 'stop-presenteren', { toets: 'Esc' })] : [streep(), item('Presenteren vanaf deze dia', 'presenteer-dia'), item('Terug naar het menu', 'menu')]),
    );
    (document.fullscreenElement || document.body).append(kaartMenuEl);
    kaartMenuEl.style.left = `${Math.max(8, Math.min(x, window.innerWidth - kaartMenuEl.offsetWidth - 8))}px`;
    kaartMenuEl.style.top = `${Math.max(8, Math.min(y, window.innerHeight - kaartMenuEl.offsetHeight - 8))}px`;
    const eersteKnop = kaartMenuEl.querySelector('button:not(:disabled)');
    if (eersteKnop) eersteKnop.focus();
  };

  const verwijderUitMenu = async (id) => {
    const les = presentatie();
    const aflevering = les.afleveringen.find((item) => item.id === id);
    if (!aflevering) return;
    if (les.afleveringen.length < 2) {
      await Dialoog.meld('Er moet minstens één aflevering overblijven.', { titel: 'Aflevering verwijderen' });
      return;
    }
    if (!(await Dialoog.bevestig(`Weet je zeker dat je de aflevering "${aflevering.titel}" wilt verwijderen? Dit verandert alleen jouw eigen versie. Met "Terug naar standaard" haal je hem weer terug.`, { titel: 'Aflevering verwijderen', ok: 'Verwijderen', gevaar: true }))) return;
    les.afleveringen.splice(les.afleveringen.indexOf(aflevering), 1);
    bewaarAangepast();
    toonScherm();
  };

  const lesSchakelaar = () => {
    if (PRESENTATIES.length < 2) return null;
    return maak(
      'div',
      { class: 'pr-lesschakelaar', role: 'group', 'aria-label': 'Kies de les' },
      ...PRESENTATIES.map((les) => maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'kies-les', 'data-les': String(les.les), 'aria-pressed': String(les.les === presentatie().les) }, `Les ${les.les}`)),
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
      const vak = maak(
        'div',
        { class: 'pr-poster-vak', 'data-id': aflevering.id },
        kaart,
        maak('button', { class: 'pr-poster-meer', type: 'button', 'data-actie': 'kaartmenu', 'data-id': aflevering.id, 'aria-label': `Meer opties voor ${aflevering.titel}`, 'aria-haspopup': 'menu', title: 'Meer opties' }, '\u22EF'),
      );
      return vak;
    });
    const totaalMinuten = les.afleveringen.reduce((som, aflevering) => som + aflevering.duur, 0);
    startEl.replaceChildren(
      maak(
        'header',
        { class: 'pr-menu-kop' },
        maak('a', { class: 'pr-knop pr-knop-stil', href: 'dashboard.html' }, '← Terug naar klassen'),
        maak('div', {}, lesSchakelaar(), maak('p', { class: 'pr-etiket' }, `Les ${les.les}`), maak('h1', {}, les.titel), maak('p', { class: 'hint' }, `${les.afleveringen.length} afleveringen · ongeveer ${totaalMinuten} minuten`)),
        maak('button', { class: 'pr-knop', type: 'button', 'data-actie': 'beamer' }, 'Open beamerscherm'),
      ),
      ...[menuBanner()].filter(Boolean),
      maak('div', { class: 'pr-menu-acties' }, knop('Download de hele les als PowerPoint', 'totaal-powerpoint', 'pr-knop-stil')),
      maak('section', { class: 'pr-poster-raster', 'aria-label': 'Afleveringen' }, ...kaarten, maak('button', { class: 'pr-poster pr-poster-nieuw', type: 'button', 'data-actie': 'nieuwe-aflevering' }, maak('span', { class: 'pr-poster-plus', 'aria-hidden': 'true' }, '+'), maak('span', { class: 'pr-poster-titel' }, 'Nieuwe aflevering'))),
      materialenBlok(),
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

  const planPassen = () => requestAnimationFrame(() => PresentatieStage.pas(spelerEl));

  const toonScherm = () => {
    staat.bewerken = !BEAMER && !staat.volledig && !staat.voorbeeldStandaard && staat.aflevering !== null && typeof PresentatieEditor !== 'undefined' && !staat.presenteren && PresentatieEditor.isOpen();
    if (staat.aflevering === null || !huidigeAflevering()) {
      startEl.hidden = false;
      spelerEl.hidden = true;
      if (!BEAMER) {
        menu();
      } else startEl.replaceChildren(maak('div', { class: 'pr-wacht' }, maak('p', { class: 'pr-groot' }, 'De presentatie begint zo.')));
      document.title = `Presenteren – ${SITE_NAAM}`;
      return;
    }
    startEl.hidden = true;
    spelerEl.hidden = false;
    speler();
    planPassen();
    document.title = `${huidigeAflevering().titel} – ${SITE_NAAM}`;
  };

  const bijwerkenTimer = () => {
    const aflevering = huidigeAflevering();
    const timer = timerVoor(aflevering);
    const klok = spelerEl.querySelector('.pr-klok');
    if (klok) klok.textContent = klokTekst();
    const cijfers = [...spelerEl.querySelectorAll('.pr-podium .pr-timer:not(.pr-timer-leeg) .pr-timer-cijfers, .pr-pres-zij .pr-timer-cijfers')];
    if (!cijfers.length || !timer) return;
    const rest = timerResterend(timer);
    cijfers.forEach((blok) => {
      blok.textContent = tijdTekst(rest);
      const houder = blok.parentElement;
      houder.classList.toggle('pr-timer-af', rest <= 0);
      houder.classList.toggle('pr-timer-bijna', rest > 0 && rest <= 60 && Boolean(timer.eindTijd));
    });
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
    laatsteDia = null;
    staat.presenteren = false;
    staat.aflevering = null;
    staat.live = false;
    staat.overzicht = false;
    staat.onthul = 0;
    wijzig();
  };

  const ga = (positie, onthul = 0) => {
    const aflevering = huidigeAflevering();
    if (!aflevering) return;
    const doel = Math.min(Math.max(positie, 0), aflevering.dias.length - 1);
    staat.richting = doel >= staat.dia ? 1 : -1;
    staat.dia = doel;
    staat.onthul = onthul;
    staat.live = false;
    staat.overzicht = false;
    wijzig();
  };

  const naarStap = (nieuw) => {
    const dia = huidigeDia();
    const vorigeStap = staat.onthul;
    staat.onthul = nieuw;
    const stage = spelerEl.querySelector('.pr-podium .pr-stage');
    if (!stage || staat.bewerken) {
      wijzig();
      return;
    }
    PresentatieStage.zetStap(stage, dia, nieuw, nieuw > vorigeStap);
    const volgendeKnop = spelerEl.querySelector('[data-actie="volgende"]');
    if (volgendeKnop) volgendeKnop.textContent = volgendeKnopTekst(dia);
    const vorigeKnop = spelerEl.querySelector('[data-actie="vorige"]');
    if (vorigeKnop) vorigeKnop.disabled = staat.dia === 0 && staat.onthul === 0;
    verversVolgende();
    verstuur();
  };

  const volgende = () => {
    const aflevering = huidigeAflevering();
    const dia = huidigeDia();
    if (!aflevering || staat.live) return;
    if (staat.onthul < stappenVan(dia)) {
      naarStap(staat.onthul + 1);
      return;
    }
    const doel = buur(staat.dia, 1);
    if (doel === null) {
      staat.presenteren = false;
      naarMenu();
      return;
    }
    ga(doel);
  };

  const vorige = () => {
    if (!huidigeAflevering() || staat.live) return;
    if (staat.onthul > 0) {
      naarStap(staat.onthul - 1);
      return;
    }
    const doel = buur(staat.dia, -1);
    if (doel === null) return;
    ga(doel, stappenVan(huidigeAflevering().dias[doel]));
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
    if (!simulatieVan(dia)) return;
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
    const scherm = window.screen || {};
    const links = scherm.availLeft || 0;
    const boven = scherm.availTop || 0;
    const breed = scherm.availWidth || 1280;
    const hoog = scherm.availHeight || 720;
    beamerVenster = window.open(`${location.pathname}?beamer=1`, 'speel-met-sterren-beamer', `popup=yes,left=${links},top=${boven},width=${breed},height=${hoog}`);
    if (beamerVenster && typeof window.getScreenDetails === 'function') {
      const venster = beamerVenster;
      window
        .getScreenDetails()
        .then((details) => {
          const ander = details.screens.find((item) => item !== details.currentScreen);
          if (!ander || venster.closed) return;
          venster.moveTo(ander.availLeft, ander.availTop);
          venster.resizeTo(ander.availWidth, ander.availHeight);
        })
        .catch(() => {});
    }
    setTimeout(verstuur, 800);
  };

  const beamerVolledigKnop = () => {
    const knop = maak('button', { class: 'pr-beamer-start', type: 'button' }, 'Klik hier of druk op F voor volledig scherm');
    const sluit = () => {
      knop.hidden = Boolean(document.fullscreenElement);
    };
    knop.addEventListener('click', () => {
      document.documentElement.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', sluit);
    document.addEventListener('keydown', (gebeurtenis) => {
      if (gebeurtenis.key.toLowerCase() === 'f' && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    });
    document.body.append(knop);
  };

  const wisselLaser = () => {
    staat.laser = !staat.laser;
    if (!staat.laser) {
      zetLaser(0, 0, false);
      if (kanaal) kanaal.postMessage({ soort: 'laser', aan: false });
    }
    toonScherm();
  };

  const startPresenteren = (vanafHuidige) => {
    if (!huidigeAflevering()) return;
    if (typeof PresentatieEditor !== 'undefined' && PresentatieEditor.isOpen()) PresentatieEditor.wissel();
    staat.presenteren = true;
    if (!document.fullscreenElement) openBeamer();
    ga(vanafHuidige ? staat.dia : eersteZichtbare());
  };

  const stopPresenteren = () => {
    staat.presenteren = false;
    zetLaser(0, 0, false);
    if (kanaal) kanaal.postMessage({ soort: 'laser', aan: false });
    wijzig();
  };

  const stapTerug = () => {
    if (staat.presenteren) stopPresenteren();
    else if (staat.overzicht) wisselOverzicht();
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
    laser: wisselLaser,
    'presenteer-dia': () => startPresenteren(true),
    'presenteer-begin': () => startPresenteren(false),
    'stop-presenteren': stopPresenteren,
    editor: () => typeof PresentatieEditor !== 'undefined' && PresentatieEditor.wissel(),
    'kies-les': (doel) => {
      staat.les = Number(doel.dataset.les);
      wijzig();
    },
    'nieuwe-aflevering': () => typeof PresentatieEditor !== 'undefined' && PresentatieEditor.nieuweAflevering(),
    download: downloadConfig,
    herstel: async () => {
      if (await Dialoog.bevestig(herstelBevestiging(), { titel: 'Terug naar de standaardversie', ok: 'Ja, ga terug', annuleer: 'Nee, laat maar', gevaar: true })) herstelStandaard();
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
    kaartmenu: (doel) => {
      const doos = doel.getBoundingClientRect();
      openKaartMenu(doel.dataset.id, doos.right - 190, doos.bottom + 4, true);
    },
    'verwijder-aflevering': (doel) => {
      const id = doel.dataset.id;
      sluitKaartMenu();
      return verwijderUitMenu(id);
    },
    'totaal-powerpoint': async (doel) => {
      const eerder = doel.textContent;
      doel.disabled = true;
      doel.textContent = 'Bezig…';
      try {
        const bestand = await PresentatieExport.maak(presentatie(), presentatie().afleveringen, bron, toonMelding);
        leverBestand(bestand);
      } catch (fout) {
        console.error(fout);
        toonMelding(`De PowerPoint maken lukt niet: ${fout && fout.message ? fout.message : 'onbekende fout'}`, 12000);
      }
      doel.disabled = false;
      doel.textContent = eerder;
    },
    powerpoint: async (doel) => {
      sluitKaartMenu();
      const aflevering = presentatie().afleveringen.find((item) => item.id === doel.dataset.id);
      if (!aflevering) return;
      const status = document.querySelector(`.pr-offline-status[data-voor="${doel.dataset.id}"]`);
      const eerder = doel.textContent;
      const knopEl = doel.isConnected ? doel : null;
      if (knopEl) {
        knopEl.disabled = true;
        knopEl.textContent = 'Bezig…';
      }
      const meld = (tekst, duur) => {
        if (status) status.textContent = tekst;
        toonMelding(tekst, duur);
      };
      try {
        const bestand = await PresentatieExport.maak(presentatie(), aflevering, bron, (tekst) => meld(tekst));
        leverBestand(bestand);
      } catch (fout) {
        console.error(fout);
        meld(`De PowerPoint maken lukt niet: ${fout && fout.message ? fout.message : 'onbekende fout'}`, 12000);
      }
      if (knopEl) {
        knopEl.disabled = false;
        knopEl.textContent = eerder;
      }
    },
  };

  let meldingEl = null;
  let meldingTimer = null;

  const leverBestand = ({ blob, naam }) => {
    const adres = URL.createObjectURL(blob);
    const koppeling = maak('a', { href: adres, download: naam, class: 'pr-toast-link' }, 'Download de PowerPoint hier');
    koppeling.addEventListener('click', () => setTimeout(() => toonMelding('De PowerPoint is gedownload.', 4000), 300));
    koppeling.click();
    toonMelding(['De PowerPoint is klaar. Begint de download niet vanzelf? ', koppeling], 60000);
    setTimeout(() => URL.revokeObjectURL(adres), 10 * 60 * 1000);
  };

  const toonMelding = (tekst, duur = 0) => {
    if (!meldingEl) {
      meldingEl = maak('div', { class: 'pr-toast', role: 'status', 'aria-live': 'polite' });
      document.body.append(meldingEl);
    }
    meldingEl.replaceChildren(...(Array.isArray(tekst) ? tekst : [tekst]));
    meldingEl.hidden = false;
    clearTimeout(meldingTimer);
    if (duur) meldingTimer = setTimeout(() => { meldingEl.hidden = true; }, duur);
  };

  const bindEvents = () => {
    document.addEventListener('click', (gebeurtenis) => {
      if (BEAMER) return;
      if (kaartMenuEl && !gebeurtenis.target.closest('.pr-kaartmenu')) {
        sluitKaartMenu();
        gebeurtenis.stopPropagation();
        return;
      }
      if (!staat.bewerken && !staat.overzicht && !staat.live && gebeurtenis.target.closest('.pr-podium .pr-stage') && !gebeurtenis.target.closest('a, button, input, textarea, video[controls], [data-actie]')) {
        volgende();
        return;
      }
      const doel = gebeurtenis.target.closest('[data-actie]');
      if (kaartMenuEl && !gebeurtenis.target.closest('.pr-kaartmenu')) sluitKaartMenu();
      if (doel && acties[doel.dataset.actie]) {
        const inMenu = Boolean(doel.closest('.pr-kaartmenu'));
        acties[doel.dataset.actie](doel);
        if (inMenu) sluitKaartMenu();
      }
    });

    document.addEventListener('contextmenu', (gebeurtenis) => {
      if (BEAMER) return;
      if (staat.aflevering !== null) {
        if (staat.bewerken || gebeurtenis.target.closest('input, textarea, select, [contenteditable="true"], .pr-kaartmenu')) return;
        if (!gebeurtenis.target.closest('.pr-podium, #pr-speler, .pr-overzicht')) return;
        gebeurtenis.preventDefault();
        openSpeelMenu(gebeurtenis.clientX, gebeurtenis.clientY);
        return;
      }
      const vak = gebeurtenis.target.closest('.pr-poster-vak');
      if (!vak) return;
      gebeurtenis.preventDefault();
      openKaartMenu(vak.dataset.id, gebeurtenis.clientX, gebeurtenis.clientY, false);
    });

    document.addEventListener('keydown', (gebeurtenis) => {
      if (gebeurtenis.key === 'Escape' && kaartMenuEl) {
        sluitKaartMenu();
        return;
      }
      if (BEAMER) {
        if (gebeurtenis.key.toLowerCase() === 'f') wisselVolledig();
        return;
      }
      if (gebeurtenis.metaKey || gebeurtenis.ctrlKey || gebeurtenis.altKey) return;
      if (gebeurtenis.target.isContentEditable) {
        if (gebeurtenis.key === 'Escape') gebeurtenis.target.blur();
        return;
      }
      if (staat.bewerken) return;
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
      } else if (toets.toLowerCase() === 'l') {
        wisselLaser();
      } else if (toets.toLowerCase() === 'e' && !staat.volledig && !staat.presenteren) {
        acties.editor();
      }
    });

    spelerEl.addEventListener('pointermove', (gebeurtenis) => {
      if (!staat.laser || BEAMER || staat.bewerken) return;
      const vlak = gebeurtenis.target.closest && gebeurtenis.target.closest('.pr-podium .pr-vlak');
      if (!vlak) {
        zetLaser(0, 0, false);
        if (kanaal) kanaal.postMessage({ soort: 'laser', aan: false });
        return;
      }
      const vak = vlak.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (gebeurtenis.clientX - vak.left) / vak.width));
      const y = Math.min(1, Math.max(0, (gebeurtenis.clientY - vak.top) / vak.height));
      zetLaser(x, y, true);
      if (kanaal) kanaal.postMessage({ soort: 'laser', x, y, aan: true });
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
      const film = [...spelerEl.querySelectorAll('.pr-podium video')].find((item) => item.getAttribute('src') === bericht.src);
      if (film) zetFilm(film, bericht.tijd, bericht.speelt);
      return;
    }
    if (bericht.soort === 'laser' && BEAMER) {
      zetLaser(bericht.x || 0, bericht.y || 0, bericht.aan === true);
      return;
    }
    if (bericht.soort !== 'staat' || !BEAMER) return;
    const zelfdeDia = staat.les === bericht.les && staat.aflevering === bericht.aflevering && staat.dia === bericht.dia && staat.live === bericht.live;
    const vorigeStap = staat.onthul;
    Object.assign(staat, {
      les: bericht.les,
      aflevering: bericht.aflevering,
      dia: bericht.dia,
      onthul: bericht.onthul,
      live: bericht.live,
      timers: bericht.timers,
      richting: bericht.richting || 1,
      overzicht: false,
    });
    const stage = spelerEl.querySelector('.pr-podium .pr-stage');
    if (zelfdeDia && staat.aflevering !== null && stage) {
      if (vorigeStap !== bericht.onthul) PresentatieStage.zetStap(stage, huidigeDia(), bericht.onthul, bericht.onthul > vorigeStap);
      vervangTimer();
    } else {
      toonScherm();
    }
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
      beamerVolledigKnop();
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
      if (lokaal && lokaal.geupload === false && bruikbaar(lokaal.data)) {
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
    bewaar: (afzonderlijk = false) => {
      if (afzonderlijk) laatstePush = 0;
      return bewaarAangepast();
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
    opnieuw,
    kanOpnieuw: () => toekomst.length > 0,
    bron,
    gebruiker: () => gebruikerId,
    vervang: (data) => {
      if (!bruikbaar(data)) return false;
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
      if (!isAdmin || !bruikbaar(data)) return false;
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
    presenteer: startPresenteren,
    plan: planPassen,
  };
  return api;
})();
