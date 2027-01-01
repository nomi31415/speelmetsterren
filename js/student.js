const Voorbeeld = (() => {
  const SLEUTEL = 'voorbeeld-klas';
  const NUL_ID = '00000000-0000-0000-0000-000000000000';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const SCHRIJVEND = ['record_visit', 'record_view', 'complete_lesson', 'save_game_result', 'submit_feedback', 'save_planet', 'delete_planet'];
  const NIVEAUS = { lesson1: 1, lesson2: 2, lesson3: 3, full: 3 };

  let klasId = null;
  let presentatie = false;
  try {
    const aangevraagd = new URLSearchParams(location.search).get('voorbeeld');
    if (aangevraagd === 'presentatie') {
      presentatie = true;
      klasId = NUL_ID;
    } else {
      if (aangevraagd && UUID.test(aangevraagd)) sessionStorage.setItem(SLEUTEL, aangevraagd);
      klasId = sessionStorage.getItem(SLEUTEL);
    }
  } catch (fout) {
    void fout;
  }

  const actief = Boolean(klasId && UUID.test(klasId));
  let klas = null;
  let gesloten = new Set();
  let lesGrens = 0;
  let geladen = null;

  const verlaat = () => {
    if (presentatie) {
      location.href = `${BASE}docenten/presenteren.html`;
      return new Promise(() => {});
    }
    try {
      sessionStorage.removeItem(SLEUTEL);
    } catch (fout) {
      void fout;
    }
    location.href = `${BASE}docenten/dashboard.html`;
    return new Promise(() => {});
  };

  const laad = () => {
    if (geladen) return geladen;
    geladen = (async () => {
      const { data: sessie } = await db.auth.getSession();
      if (!sessie.session) {
        location.replace(`${BASE}docenten/login.html`);
        return new Promise(() => {});
      }
      if (presentatie) {
        klas = { id: NUL_ID, name: 'Presentatie', access_level: 'full' };
        lesGrens = 3;
        gesloten = new Set();
        return klas;
      }
      const [klasAntwoord, toegangAntwoord] = await Promise.all([
        db.from('classes').select('id, name, access_level').eq('id', klasId).maybeSingle(),
        db.from('section_access').select('lesson_number, section_slug, is_open').eq('class_id', klasId),
      ]);
      if (klasAntwoord.error || !klasAntwoord.data) return verlaat();
      klas = klasAntwoord.data;
      lesGrens = NIVEAUS[klas.access_level] || 0;
      const rijen = new Map((toegangAntwoord.data || []).map((rij) => [`${rij.lesson_number}/${rij.section_slug}`, rij.is_open]));
      gesloten = new Set();
      LESSEN.forEach((les) =>
        les.secties.forEach((sectie, positie) => {
          const sleutel = `${les.nummer}/${sectie.slug}`;
          const open = rijen.has(sleutel) ? rijen.get(sleutel) : positie === 0;
          if (!open || les.nummer > lesGrens) gesloten.add(sleutel);
        }),
      );
      return klas;
    })();
    return geladen;
  };

  const lessenLijst = async () => {
    const { data, error } = await db.from('lesson_content').select('lesson_number, title').order('lesson_number');
    if (error) throw error;
    return data || [];
  };

  const antwoord = async (naam, argumenten) => {
    await laad();
    if (naam === 'get_student_session') {
      return { data: [{ student_name: 'Voorbeeld', class_name: klas.name, access_level: klas.access_level }], error: null };
    }
    if (naam === 'get_lessons') return { data: await lessenLijst(), error: null };
    if (naam === 'get_all_lessons') {
      const lessen = await lessenLijst();
      return { data: lessen.map((les) => ({ ...les, unlocked: true, voorbeeld_dicht: les.lesson_number > lesGrens })), error: null };
    }
    if (naam === 'get_section_access') {
      const les = LESSEN.find((item) => item.nummer === Number(argumenten.p_lesson_number));
      return { data: les ? les.secties.map((sectie) => ({ section_slug: sectie.slug, is_open: true })) : [], error: null };
    }
    if (naam === 'get_student_progress') return { data: null, error: null };
    if (naam === 'get_lesson') {
      return db.from('lesson_content').select('lesson_number, title, intro, body').eq('lesson_number', argumenten.p_lesson_number);
    }
    if (naam === 'get_articles') return db.from('articles').select('slug, title, intro').order('sort_order').order('id');
    if (naam === 'get_article') return db.from('articles').select('slug, title, intro, body').eq('slug', argumenten.p_slug);
    return null;
  };

  const koppelRpc = () => {
    const echt = db.rpc.bind(db);
    db.rpc = async (naam, argumenten) => {
      if (SCHRIJVEND.includes(naam)) return { data: null, error: null };
      try {
        const gesimuleerd = await antwoord(naam, argumenten || {});
        return gesimuleerd || echt(naam, argumenten);
      } catch (fout) {
        return { data: null, error: fout };
      }
    };
  };

  const toonBanner = () => {
    const knop = el('button', { class: 'knop knop-klein', type: 'button' }, 'Terug naar docentenweergave');
    knop.addEventListener('click', verlaat);
    const banner = el(
      'aside',
      { class: 'voorbeeld-banner', 'aria-label': 'Voorbeeldweergave' },
      el('span', { class: 'voorbeeld-tekst' }, 'Je bekijkt de leerlingweergave'),
      knop,
    );
    document.body.append(banner);
  };

  if (actief) {
    koppelRpc();
    const start = () => {
      if (presentatie) document.body.classList.add('presentatie-modus');
      else toonBanner();
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
  }

  return {
    actief,
    klasId,
    nulId: NUL_ID,
    laad,
    verlaat,
    isGesloten: (les, slug) => actief && gesloten.has(`${les}/${slug}`),
  };
})();

const Student = (() => {
  const SESSIE_SLEUTEL = 'leerling-sessie';
  const KANDIDAAT_SLEUTEL = 'kandidaat-code';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const VERBINDINGSFOUT = 'Er ging iets mis met de verbinding. Probeer het zo nog eens.';
  const VOORNAAM = /^[\p{L}][\p{L} '’-]*$/u;

  const get = () => {
    if (Voorbeeld.actief) return { studentId: Voorbeeld.nulId, classId: Voorbeeld.klasId, voorbeeld: true };
    try {
      const sessie = JSON.parse(localStorage.getItem(SESSIE_SLEUTEL));
      return sessie && UUID.test(sessie.studentId) && UUID.test(sessie.classId) ? sessie : null;
    } catch (fout) {
      void fout;
      return null;
    }
  };

  const set = (studentId, classId) => {
    try {
      localStorage.setItem(SESSIE_SLEUTEL, JSON.stringify({ studentId, classId }));
      return true;
    } catch (fout) {
      void fout;
      return false;
    }
  };

  const clear = () => {
    try {
      localStorage.removeItem(SESSIE_SLEUTEL);
    } catch (fout) {
      void fout;
    }
  };

  const kandidaat = {
    get: () => {
      try {
        return sessionStorage.getItem(KANDIDAAT_SLEUTEL);
      } catch (fout) {
        void fout;
        return null;
      }
    },
    set: (code) => {
      try {
        sessionStorage.setItem(KANDIDAAT_SLEUTEL, code);
      } catch (fout) {
        void fout;
      }
    },
    clear: () => {
      try {
        sessionStorage.removeItem(KANDIDAAT_SLEUTEL);
      } catch (fout) {
        void fout;
      }
    },
  };

  const naarStart = () => {
    location.replace(`${BASE}index.html`);
    return new Promise(() => {});
  };

  const uitloggen = () => {
    if (Voorbeeld.actief) {
      Voorbeeld.verlaat();
      return;
    }
    clear();
    kandidaat.clear();
    location.href = `${BASE}index.html`;
  };

  const sessieOphalen = async () => {
    const sessie = get();
    if (!sessie) return null;
    const { data, error } = await db.rpc('get_student_session', { p_student_id: sessie.studentId });
    if (error) throw error;
    if (!data || !data.length) {
      clear();
      return null;
    }
    return {
      studentId: sessie.studentId,
      classId: sessie.classId,
      naam: data[0].student_name,
      klas: data[0].class_name,
      toegang: data[0].access_level,
    };
  };

  const vereis = async () => (await sessieOphalen()) || naarStart();

  const heeftVolledigeToegang = (sessie) => sessie.toegang === 'full';

  const lessen = async (studentId) => {
    const { data, error } = await db.rpc('get_lessons', { p_student_id: studentId });
    if (error) throw error;
    return data || [];
  };

  const alleLessen = async (studentId) => {
    const { data, error } = await db.rpc('get_all_lessons', { p_student_id: studentId });
    if (error) throw error;
    return data || [];
  };

  const inloggenAls = (studentId, classId) => {
    if (!set(studentId, classId)) return false;
    kandidaat.clear();
    location.href = 'leerling.html';
    return true;
  };

  const initNaam = () => {
    const code = kandidaat.get();
    if (!code) {
      location.replace('index.html');
      return;
    }

    const formulier = document.getElementById('naam-formulier');
    const veld = document.getElementById('naam');
    const initialenBlok = document.getElementById('initialen-blok');
    const initialenVeld = document.getElementById('initialen');
    const fout = document.getElementById('naam-fout');
    const knop = formulier.querySelector('button[type="submit"]');

    const toonFout = (tekst, veldMetFout) => {
      fout.textContent = tekst;
      fout.hidden = false;
      (veldMetFout || veld).setAttribute('aria-invalid', 'true');
    };

    const wisFout = () => {
      fout.hidden = true;
      veld.removeAttribute('aria-invalid');
      initialenVeld.removeAttribute('aria-invalid');
    };

    veld.addEventListener('input', wisFout);
    initialenVeld.addEventListener('input', () => {
      const schoon = initialenVeld.value.replace(/[^\p{L}]/gu, '').toUpperCase().slice(0, 3);
      if (schoon !== initialenVeld.value) initialenVeld.value = schoon;
      wisFout();
    });

    const vraagInitialen = (tekst) => {
      initialenBlok.hidden = false;
      toonFout(tekst, initialenVeld);
      initialenVeld.focus();
    };

    formulier.addEventListener('submit', async (event) => {
      event.preventDefault();
      const voornaam = veld.value.replace(/\s+/g, ' ').trim();
      const initialen = initialenBlok.hidden ? '' : initialenVeld.value;

      if (!voornaam) {
        toonFout('Vul eerst je voornaam in.');
        veld.focus();
        return;
      }
      if (voornaam.length > 20 || !VOORNAAM.test(voornaam)) {
        toonFout('Gebruik alleen letters in je voornaam (niet meer dan 20).');
        veld.focus();
        return;
      }
      if (!initialenBlok.hidden && !initialen) {
        toonFout('Typ de eerste letter van je achternaam.', initialenVeld);
        initialenVeld.focus();
        return;
      }

      knop.disabled = true;
      const { data, error } = await db.rpc('create_student', {
        p_code: code,
        p_first_name: voornaam,
        p_initials: initialen,
      });
      knop.disabled = false;

      if (error) {
        const bericht = error.message || '';
        if (bericht.includes('initialen_nodig')) {
          vraagInitialen('In jouw klas zit al iemand met deze voornaam. Typ ook de eerste letter van je achternaam.');
        } else if (bericht.includes('initialen_bestaan')) {
          vraagInitialen('Die letter is al in gebruik. Typ er nog een letter van je achternaam bij.');
        } else if (bericht.includes('ongeldige_code')) {
          kandidaat.clear();
          toonFout('Deze klascode werkt niet meer. Ga terug en vraag je juf of meester om hulp.');
        } else if (bericht.includes('ongeldige_naam')) {
          toonFout('Gebruik alleen letters in je voornaam (niet meer dan 20).');
        } else {
          toonFout(VERBINDINGSFOUT);
        }
        return;
      }

      if (!inloggenAls(data.student_id, data.class_id)) {
        toonFout('Je browser laat niet toe dat we je ingelogd houden. Zet privé browsen uit en probeer het opnieuw.');
      }
    });
  };

  const tegel = ({ href, symbool, titel, sub, sterren, vergrendeld, voorbeeldDicht }) =>
    el(
      'li',
      {},
      el(
        'a',
        { class: `tegel${vergrendeld ? ' vergrendeld' : ''}${voorbeeldDicht ? ' tegel-voorbeeld-dicht' : ''}`, href },
        el('span', { class: 'tegel-nummer', 'aria-hidden': 'true' }, symbool),
        el(
          'span',
          { class: 'tegel-tekst' },
          el('span', { class: 'tegel-titel' }, titel),
          ...(sub ? [el('span', { class: 'tegel-sub' }, sub)] : []),
          ...(sterren === undefined ? [] : [Sterren.rij(sterren, 'sterren sterren-klein')]),
        ),
      ),
    );

  const lesLink = (les, voortgang) => {
    const gegevens = Manifest.les(les.lesson_number);
    if (!gegevens) return `lessen/les${les.lesson_number}.html`;
    const laatste = voortgang.last_lesson === les.lesson_number && Manifest.sectie(les.lesson_number, voortgang.last_section);
    return laatste ? Manifest.pad(les.lesson_number, voortgang.last_section) : Manifest.eerstePad(les.lesson_number);
  };

  const lesSterren = (les, voortgang, toegang) => {
    const gegevens = Manifest.les(les.lesson_number);
    if (!gegevens) return undefined;
    const isOpen = (slug) => (toegang.has(slug) ? toegang.get(slug) : Manifest.standaardOpen(les.lesson_number, slug));
    return Sterren.bereken({ les: les.lesson_number, isOpen, bekeken: new Set(voortgang.viewed), spellen: voortgang.games, toegang }).sterren;
  };

  const lesSub = (les, voortgang) => {
    const gegevens = Manifest.les(les.lesson_number);
    if (!gegevens) return '';
    const bekeken = new Set(voortgang.viewed);
    const gedaan = gegevens.secties.filter((sectie) =>
      bekeken.has(Manifest.paginaSleutel(les.lesson_number, sectie.slug)),
    ).length;
    return gedaan ? `${gedaan} van ${gegevens.secties.length} onderdelen bekeken` : '';
  };

  const initHome = async () => {
    const status = document.getElementById('status');
    const lijst = document.getElementById('lessen-lijst');
    const extra = document.getElementById('extra');
    const verder = document.getElementById('verder');

    document.getElementById('uitlog-knop').addEventListener('click', uitloggen);

    const toonVerbindingsfout = () => {
      status.replaceChildren(
        el('p', { class: 'melding fout' }, VERBINDINGSFOUT),
        el('button', { class: 'knop knop-klein', type: 'button', onclick: () => location.reload() }, 'Opnieuw proberen'),
      );
    };

    try {
      const sessie = await vereis();
      document.getElementById('klas-naam').textContent = sessie.klas;
      document.getElementById('leerling-naam').textContent = sessie.naam;

      const [alle, voortgang] = await Promise.all([alleLessen(sessie.studentId), Voortgang.laden(sessie.studentId)]);
      status.replaceChildren();

      if (!alle.some((les) => les.unlocked)) {
        status.append(el('p', { class: 'melding' }, 'Er zijn nog geen lessen geopend. Vraag het aan je juf of meester.'));
      }

      const laatsteLes = alle.find((les) => les.unlocked && les.lesson_number === voortgang.last_lesson);
      const laatsteSectie = laatsteLes && Manifest.sectie(laatsteLes.lesson_number, voortgang.last_section);
      if (laatsteSectie) {
        verder.replaceChildren(
          el('p', { class: 'verder-tekst' }, 'Verder waar je was gebleven:'),
          el(
            'a',
            { class: 'knop knop-groot', href: Manifest.pad(laatsteLes.lesson_number, laatsteSectie.slug) },
            `Les ${laatsteLes.lesson_number}: ${laatsteSectie.titel}`,
          ),
        );
        verder.hidden = false;
      }

      const toegangPerLes = new Map(
        await Promise.all(
          alle
            .filter((les) => les.unlocked)
            .map(async (les) => [les.lesson_number, await Voortgang.toegang(sessie.studentId, les.lesson_number).catch(() => new Map())]),
        ),
      );

      lijst.replaceChildren(
        ...alle.map((les) =>
          les.unlocked
            ? tegel({
                href: lesLink(les, voortgang),
                symbool: String(les.lesson_number),
                titel: les.title,
                sub: les.voorbeeld_dicht ? 'Voor jouw klas nog niet open' : lesSub(les, voortgang),
                sterren: les.voorbeeld_dicht ? undefined : lesSterren(les, voortgang, toegangPerLes.get(les.lesson_number)),
                voorbeeldDicht: Boolean(les.voorbeeld_dicht),
              })
            : tegel({
                href: `lessen/vergrendeld.html?les=${les.lesson_number}`,
                symbool: '🔒',
                titel: les.title,
                sub: 'Nog niet open',
                vergrendeld: true,
              }),
        ),
      );

      extra.hidden = !heeftVolledigeToegang(sessie);
    } catch (fout) {
      void fout;
      toonVerbindingsfout();
    }
  };

  const paginas = { naam: initNaam, leerling: initHome };
  const start = paginas[document.body.dataset.pagina];
  if (start) start();

  return { get, set, clear, kandidaat, uitloggen, vereis, heeftVolledigeToegang, lessen, alleLessen, inloggenAls };
})();
