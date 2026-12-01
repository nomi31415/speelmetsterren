const Student = (() => {
  const SESSIE_SLEUTEL = 'leerling-sessie';
  const KANDIDAAT_SLEUTEL = 'kandidaat-code';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const VERBINDINGSFOUT = 'Er ging iets mis met de verbinding. Probeer het zo nog eens.';
  const VOORNAAM = /^[\p{L}][\p{L} '’-]*$/u;

  const get = () => {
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

  const tegel = ({ href, symbool, titel, sub, vergrendeld }) =>
    el(
      'li',
      {},
      el(
        'a',
        { class: `tegel${vergrendeld ? ' vergrendeld' : ''}`, href },
        el('span', { class: 'tegel-nummer', 'aria-hidden': 'true' }, symbool),
        el(
          'span',
          { class: 'tegel-tekst' },
          el('span', { class: 'tegel-titel' }, titel),
          ...(sub ? [el('span', { class: 'tegel-sub' }, sub)] : []),
        ),
      ),
    );

  const lesLink = (les, voortgang) => {
    const gegevens = Manifest.les(les.lesson_number);
    if (!gegevens) return `lessen/les${les.lesson_number}.html`;
    const laatste = voortgang.last_lesson === les.lesson_number && Manifest.sectie(les.lesson_number, voortgang.last_section);
    return laatste ? Manifest.pad(les.lesson_number, voortgang.last_section) : Manifest.eerstePad(les.lesson_number);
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

      lijst.replaceChildren(
        ...alle.map((les) =>
          les.unlocked
            ? tegel({
                href: lesLink(les, voortgang),
                symbool: String(les.lesson_number),
                titel: les.title,
                sub: lesSub(les, voortgang),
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
