const Presentatie = (() => {
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const params = new URLSearchParams(location.search);
  const BEAMER = params.get('beamer') === '1';
  const KANAAL = 'speel-met-sterren-presentatie';
  const NOTITIE_VOORKEUR = 'presentatie-notities';
  const startEl = document.getElementById('pr-start');
  const spelerEl = document.getElementById('pr-speler');

  const staat = {
    les: PRESENTATIES[0].les,
    aflevering: null,
    dia: 0,
    onthul: false,
    live: false,
    overzicht: false,
    notities: false,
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
    if (!dia) return maak('div');
    const kop = maak('h1', { class: 'pr-dia-titel' }, dia.titel);
    const onder = dia.ondertitel ? maak('p', { class: 'pr-dia-onder' }, dia.ondertitel) : null;
    const lijst = (punten) => maak('ul', { class: 'pr-punten' }, ...punten.map((punt) => maak('li', {}, punt)));

    if (dia.type === 'opdracht') {
      return maak('div', { class: 'pr-dia pr-dia-opdracht' }, maak('span', { class: 'pr-etiket' }, 'Opdracht'), maak('p', { class: 'pr-groot' }, dia.tekst), onder);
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
            ...dia.feiten.map((feit) => maak('div', {}, maak('dt', {}, feit.label), maak('dd', {}, feit.waarde))),
          ),
        ),
      );
    }
    if (dia.type === 'feiten') {
      return maak(
        'div',
        { class: 'pr-dia' },
        kop,
        maak('dl', { class: 'pr-feiten pr-feiten-raster' }, ...dia.feiten.map((feit) => maak('div', {}, maak('dt', {}, feit.label), maak('dd', {}, feit.waarde)))),
      );
    }
    if (dia.type === 'twee') {
      const kolom = (inhoud) => maak('section', { class: 'pr-kolom' }, maak('h2', {}, inhoud.kop), lijst(inhoud.tekst));
      return maak('div', { class: 'pr-dia' }, kop, maak('div', { class: 'pr-twee' }, kolom(dia.links), kolom(dia.rechts)));
    }
    if (dia.type === 'vraag') {
      return maak(
        'div',
        { class: 'pr-dia pr-dia-opdracht' },
        maak('span', { class: 'pr-etiket' }, dia.titel),
        maak('p', { class: 'pr-groot' }, dia.vraag),
        maak('p', { class: `pr-antwoord${staat.onthul ? ' pr-antwoord-zichtbaar' : ''}`, 'aria-live': 'polite' }, staat.onthul ? dia.antwoord : ' '),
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
    return maak(
      'aside',
      { class: 'pr-notities', id: 'pr-notities', 'aria-label': 'Notities voor de docent' },
      maak('h2', {}, 'Notities voor jou'),
      maak('p', {}, dia && dia.notitie ? dia.notitie : 'Geen notities bij deze dia.'),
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
        maak('span', { class: 'pr-mini-soort' }, { planeet: 'Planeet', feiten: 'Cijfers', vraag: 'Vraag', simulatie: 'Live simulatie', opdracht: 'Opdracht', twee: 'Vergelijking' }[dia.type] || 'Tekst'),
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

  const speler = () => {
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
          maak('button', { class: 'pr-knop pr-knop-groot pr-knop-hoofd', type: 'button', 'data-actie': 'volgende' }, staat.dia === totaal - 1 && !(dia.type === 'vraag' && !staat.onthul) ? 'Klaar' : dia.type === 'vraag' && !staat.onthul ? 'Toon antwoord' : 'Volgende →'),
        );

    spelerEl.replaceChildren(
      ...[
        balk,
        maak('div', { class: 'pr-podium' }, sjabloonDia(dia), timerBlok()),
        voet,
        BEAMER || !staat.notities ? null : notitieBlok(),
        staat.overzicht && !BEAMER ? overzichtBlok() : null,
        staat.live && dia.type === 'simulatie' ? liveBlok(dia) : null,
      ].filter(Boolean),
    );
    if (BEAMER) {
      const kader = spelerEl.querySelector('.pr-podium');
      if (kader) kader.dataset.beamer = '1';
    }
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
      maak('section', { class: 'pr-poster-raster', 'aria-label': 'Afleveringen' }, ...kaarten),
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

  const toonScherm = () => {
    if (staat.aflevering === null || !huidigeAflevering()) {
      startEl.hidden = false;
      spelerEl.hidden = true;
      if (!BEAMER) menu();
      else startEl.replaceChildren(maak('div', { class: 'pr-wacht' }, maak('p', { class: 'pr-groot' }, 'De presentatie begint zo.')));
      document.title = `Presenteren – ${SITE_NAAM}`;
      return;
    }
    startEl.hidden = true;
    spelerEl.hidden = false;
    speler();
    document.title = `${huidigeAflevering().titel} – ${SITE_NAAM}`;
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
        toonScherm();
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
    staat.onthul = false;
    staat.live = false;
    staat.overzicht = false;
    wijzig();
  };

  const naarMenu = () => {
    staat.aflevering = null;
    staat.live = false;
    staat.overzicht = false;
    staat.onthul = false;
    wijzig();
  };

  const ga = (positie) => {
    const aflevering = huidigeAflevering();
    if (!aflevering) return;
    staat.dia = Math.min(Math.max(positie, 0), aflevering.dias.length - 1);
    staat.onthul = false;
    staat.live = false;
    staat.overzicht = false;
    wijzig();
  };

  const volgende = () => {
    const aflevering = huidigeAflevering();
    const dia = huidigeDia();
    if (!aflevering || staat.live) return;
    if (dia.type === 'vraag' && !staat.onthul) {
      staat.onthul = true;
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
    if (staat.onthul) {
      staat.onthul = false;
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
    wijzig();
  };

  const resetTimer = () => {
    const timer = timerVoor(huidigeAflevering());
    if (!timer) return;
    timer.eindTijd = null;
    timer.rest = timer.duur;
    timer.afgegaan = false;
    wijzig();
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
  };

  const bindEvents = () => {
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
    if (bericht.soort !== 'staat' || !BEAMER) return;
    Object.assign(staat, {
      les: bericht.les,
      aflevering: bericht.aflevering,
      dia: bericht.dia,
      onthul: bericht.onthul,
      live: bericht.live,
      timers: bericht.timers,
      overzicht: false,
    });
    toonScherm();
  };

  const start = async () => {
    if (!BEAMER) {
      const { data } = await db.auth.getSession();
      if (!data.session) {
        location.replace('login.html');
        return;
      }
      staat.notities = voorkeurNotities();
    } else {
      document.body.classList.add('pr-beamer-modus');
    }
    try {
      kanaal = new BroadcastChannel(KANAAL);
      kanaal.addEventListener('message', (gebeurtenis) => ontvang(gebeurtenis.data));
    } catch (fout) {
      void fout;
    }
    bindEvents();
    if (!BEAMER) leesHash();
    toonScherm();
    if (BEAMER && kanaal) kanaal.postMessage({ soort: 'vraag-staat' });
    ticker = setInterval(bijwerkenTimer, 250);
  };

  start();
  return { staat };
})();
