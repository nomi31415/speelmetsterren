(() => {
  const BEHEERDER_EMAIL = '600020710@arentheemcollege.nl';
  const pagina = document.body.dataset.pagina;
  const ALGEMENE_FOUT = 'Er ging iets mis. Probeer het zo nog eens.';
  const TOEGANG = {
    lesson1: 'Les 1',
    lesson2: 'Les 1 t/m 2',
    lesson3: 'Les 1 t/m 3',
    full: 'Volledige toegang',
  };

  const nooitKlaar = () => new Promise(() => {});

  const huidigeSessie = async () => {
    const { data } = await db.auth.getSession();
    return data.session;
  };

  const vereisSessie = async () => {
    const sessie = await huidigeSessie();
    if (sessie) return sessie;
    location.replace('login.html');
    return nooitKlaar();
  };

  const initKop = (sessie) => {
    document.getElementById('docent-email').textContent = sessie.user.email || '';
    const foutKnop = document.getElementById('fout-melden-knop');
    if (foutKnop) foutKnop.addEventListener('click', foutMelden);
    document.getElementById('uitlog-knop').addEventListener('click', async () => {
      await db.auth.signOut();
      location.href = 'login.html';
    });
  };

  const verzendKnop = (event, formulier) => event.submitter || formulier.querySelector('button[type="submit"]');

  const zetMelding = (node, tekst, soort = '') => {
    node.textContent = tekst;
    node.className = `melding ${soort}`.trim();
    node.hidden = !tekst;
  };

  const toegangOpties = (select, waarde) => {
    select.replaceChildren(
      ...Object.entries(TOEGANG).map(([sleutel, label]) =>
        el('option', { value: sleutel, selected: sleutel === waarde }, label),
      ),
    );
  };

  const datum = (iso) => new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });

  const tijd = (seconden) =>
    seconden === null || seconden === undefined
      ? ''
      : `${Math.floor(seconden / 60)}:${String(seconden % 60).padStart(2, '0')}`;

  const toonDialoog = (dialoog, beginFocus) =>
    new Promise((klaar) => {
      const vorigeFocus = document.activeElement;
      const achtergrond = el('div', { class: 'modal-achtergrond' }, dialoog);

      const sluit = (resultaat) => {
        document.removeEventListener('keydown', toets);
        achtergrond.remove();
        if (vorigeFocus && vorigeFocus.focus) vorigeFocus.focus();
        klaar(resultaat);
      };

      const toets = (event) => {
        if (event.key === 'Escape') {
          sluit(null);
          return;
        }
        if (event.key !== 'Tab') return;
        const items = Array.prototype.slice.call(dialoog.querySelectorAll('button, input, textarea, select'));
        const eerste = items[0];
        const laatste = items[items.length - 1];
        if (event.shiftKey && document.activeElement === eerste) {
          event.preventDefault();
          laatste.focus();
        } else if (!event.shiftKey && document.activeElement === laatste) {
          event.preventDefault();
          eerste.focus();
        }
      };

      achtergrond.addEventListener('click', (event) => {
        if (event.target === achtergrond) sluit(null);
      });
      dialoog.sluit = sluit;

      document.addEventListener('keydown', toets);
      document.body.append(achtergrond);
      const doel = beginFocus || dialoog.querySelector('button');
      if (doel) doel.focus();
      if (doel && doel.select) doel.select();
    });

  const modal = ({ titel, tekst, invoer, bevestigTekst, gevaar = false }) => {
    const veld = invoer
      ? el('input', { id: 'modal-veld', class: 'veld', type: 'text', maxlength: '120', value: invoer.waarde })
      : null;
    const annuleer = el('button', { class: 'knop knop-secundair', type: 'button' }, 'Annuleren');
    const bevestig = el('button', { class: `knop${gevaar ? ' knop-gevaar' : ''}`, type: 'button' }, bevestigTekst);
    const dialoog = el(
      'div',
      { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-titel' },
      el('h2', { id: 'modal-titel' }, titel),
      el('p', {}, tekst),
      ...(veld ? [el('label', { class: 'visueel-verborgen', for: 'modal-veld' }, invoer.label), veld] : []),
      el('div', { class: 'modal-knoppen' }, annuleer, bevestig),
    );

    annuleer.addEventListener('click', () => dialoog.sluit(null));
    bevestig.addEventListener('click', () => {
      if (!veld) {
        dialoog.sluit(true);
        return;
      }
      const waarde = veld.value.trim();
      if (!waarde) {
        veld.setAttribute('aria-invalid', 'true');
        veld.focus();
        return;
      }
      dialoog.sluit(waarde);
    });

    return toonDialoog(dialoog, veld || bevestig);
  };

  const foutMelden = async () => {
    const paginaVeld = el('input', { id: 'fout-pagina', class: 'veld', type: 'text', maxlength: '200', value: document.title.replace(/ – .*$/, '') });
    const wat = el('input', { id: 'fout-wat', class: 'veld', type: 'text', maxlength: '200', placeholder: 'Bijvoorbeeld: de knop doet niets' });
    const beschrijving = el('textarea', { id: 'fout-beschrijving', class: 'veld', maxlength: '2000', rows: '5', placeholder: 'Wat deed je en wat gebeurde er?' });
    const naam = el('input', { id: 'fout-naam', class: 'veld', type: 'text', maxlength: '80', autocomplete: 'name' });
    const melding = el('p', { class: 'melding fout', role: 'alert', hidden: true });
    const annuleer = el('button', { class: 'knop knop-secundair', type: 'button' }, 'Annuleren');
    const verstuur = el('button', { class: 'knop', type: 'submit' }, 'Melding versturen');
    const formulier = el(
      'form',
      { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fout-titel', novalidate: true },
      el('h2', { id: 'fout-titel' }, 'Fout melden'),
      el('p', {}, 'Werkt iets niet goed of klopt er iets niet? Laat het ons weten.'),
      el('label', { class: 'veldlabel', for: 'fout-pagina' }, 'Op welke pagina?'),
      paginaVeld,
      el('label', { class: 'veldlabel', for: 'fout-wat' }, 'Wat gebeurde er? (kort)'),
      wat,
      el('label', { class: 'veldlabel', for: 'fout-beschrijving' }, 'Vertel meer'),
      beschrijving,
      el('label', { class: 'veldlabel', for: 'fout-naam' }, 'Je naam (niet verplicht)'),
      naam,
      melding,
      el('div', { class: 'modal-knoppen' }, annuleer, verstuur),
    );

    annuleer.addEventListener('click', () => formulier.sluit(null));
    formulier.addEventListener('submit', async (event) => {
      event.preventDefault();
      const velden = [
        [paginaVeld, 'Vul in op welke pagina het gebeurde.'],
        [wat, 'Vul kort in wat er gebeurde.'],
        [beschrijving, 'Vertel iets meer over wat er gebeurde.'],
      ];
      for (const [veld, tekst] of velden) {
        if (!veld.value.trim()) {
          zetMelding(melding, tekst, 'fout');
          veld.focus();
          return;
        }
      }
      verstuur.disabled = true;
      const { error } = await db.from('bug_reports').insert({
        page: paginaVeld.value.trim(),
        what_happened: wat.value.trim(),
        description: beschrijving.value.trim(),
        reporter_name: naam.value.trim() || null,
      });
      verstuur.disabled = false;
      if (error) {
        zetMelding(melding, 'Versturen is niet gelukt. Probeer het zo nog eens.', 'fout');
        return;
      }
      formulier.sluit(true);
    });

    const gelukt = await toonDialoog(formulier, paginaVeld);
    if (gelukt) await modal({ titel: 'Bedankt!', tekst: 'Je melding is verstuurd. We kijken er zo snel mogelijk naar.', bevestigTekst: 'Sluiten' });
  };

  const authFout = (error) => {
    console.error('Inloggen mislukt:', error);
    const tekst = (error.message || '').toLowerCase();
    if (tekst.includes('api key') || tekst.includes('apikey')) return 'De sleutel in js/supabase-client.js klopt niet of ontbreekt.';
    if (tekst.includes('failed to fetch') || tekst.includes('networkerror')) return 'Er is geen verbinding met Supabase. Controleer de URL in js/supabase-client.js.';
    if (tekst.includes('provider is not enabled') || tekst.includes('unsupported provider')) return 'Dit type inloggen is nog niet aangezet in Supabase.';
    if (tekst.includes('email logins are disabled')) return 'Inloggen met e-mail staat uit in Supabase.';
    if (tekst.includes('invalid login')) return 'Het e-mailadres of wachtwoord klopt niet.';
    if (tekst.includes('not confirmed')) return 'Bevestig eerst je e-mailadres via de e-mail die we je hebben gestuurd.';
    if (tekst.includes('already registered')) return 'Er bestaat al een account met dit e-mailadres.';
    if (tekst.includes('rate limit')) return 'Je hebt te vaak geprobeerd. Wacht even en probeer het later opnieuw.';
    if (tekst.includes('password')) return 'Kies een wachtwoord van minstens 8 tekens.';
    return ALGEMENE_FOUT;
  };

  const initLogin = async () => {
    if (await huidigeSessie()) {
      location.replace('dashboard.html');
      return;
    }

    const doel = new URL('dashboard.html', location.href).href;
    const melding = document.getElementById('login-melding');
    const inlogWeergave = document.getElementById('inlog-weergave');
    const aanmaakWeergave = document.getElementById('aanmaak-weergave');

    const wissel = (naarAanmaken) => {
      inlogWeergave.hidden = naarAanmaken;
      aanmaakWeergave.hidden = !naarAanmaken;
      zetMelding(melding, '');
      document.getElementById(naarAanmaken ? 'aanmaak-email' : 'inlog-email').focus();
    };

    document.getElementById('naar-aanmaken').addEventListener('click', () => wissel(true));
    document.getElementById('naar-inloggen').addEventListener('click', () => wissel(false));

    document.querySelectorAll('[data-provider]').forEach((knop) => {
      knop.addEventListener('click', async () => {
        knop.disabled = true;
        zetMelding(melding, '');
        const { data, error } = await db.auth.signInWithOAuth({
          provider: knop.dataset.provider,
          options: { redirectTo: doel, skipBrowserRedirect: true },
        });
        if (error || !data || !data.url) {
          knop.disabled = false;
          zetMelding(melding, error ? authFout(error) : ALGEMENE_FOUT, 'fout');
          return;
        }
        const adres = new URL(data.url);
        adres.searchParams.set('apikey', SUPABASE_ANON_KEY);
        location.assign(adres.href);
      });
    });

    const inlogFormulier = document.getElementById('inlog-formulier');
    inlogFormulier.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('inlog-email').value.trim();
      const wachtwoord = document.getElementById('inlog-wachtwoord').value;
      if (!email || !wachtwoord) {
        zetMelding(melding, 'Vul je e-mailadres en wachtwoord in.', 'fout');
        return;
      }

      const knop = verzendKnop(event, inlogFormulier);
      knop.disabled = true;
      const { error } = await db.auth.signInWithPassword({ email, password: wachtwoord });
      knop.disabled = false;

      if (error) {
        zetMelding(melding, authFout(error), 'fout');
        return;
      }
      location.href = 'dashboard.html';
    });

    const aanmaakFormulier = document.getElementById('aanmaak-formulier');
    aanmaakFormulier.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('aanmaak-email').value.trim();
      const wachtwoord = document.getElementById('aanmaak-wachtwoord').value;
      if (!email) {
        zetMelding(melding, 'Vul je e-mailadres in.', 'fout');
        return;
      }
      if (wachtwoord.length < 8) {
        zetMelding(melding, 'Kies een wachtwoord van minstens 8 tekens.', 'fout');
        return;
      }

      const knop = verzendKnop(event, aanmaakFormulier);
      knop.disabled = true;
      const { data, error } = await db.auth.signUp({
        email,
        password: wachtwoord,
        options: { emailRedirectTo: doel },
      });
      knop.disabled = false;

      if (error) {
        zetMelding(melding, authFout(error), 'fout');
        return;
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        zetMelding(melding, 'Er bestaat al een account met dit e-mailadres.', 'fout');
        return;
      }
      if (data.session) {
        location.href = 'dashboard.html';
        return;
      }
      zetMelding(melding, `We hebben een e-mail gestuurd naar ${email}. Klik op de link in die e-mail om je account te bevestigen en log daarna in.`, 'succes');
    });
  };

  const sectiePaneel = (klas, rijen) => {
    const melding = el('p', { class: 'melding', role: 'status', hidden: true });

    const lessen = LESSEN.map((les) =>
      el(
        'div',
        {},
        el('h4', { style: 'margin: 0.75rem 0 0.25rem' }, `Les ${les.nummer}: ${les.titel}`),
        el(
          'ul',
          { class: 'sectie-lijst' },
          ...les.secties.map((sectie, positie) => {
            const sleutel = `${les.nummer}/${sectie.slug}`;
            const open = rijen.has(sleutel) ? rijen.get(sleutel) : positie === 0;
            const vak = el('input', { type: 'checkbox', checked: open });
            vak.addEventListener('change', async () => {
              vak.disabled = true;
              const { error } = await db.rpc('set_section_access', {
                p_class_id: klas.id,
                p_lesson_number: les.nummer,
                p_section_slug: sectie.slug,
                p_open: vak.checked,
              });
              vak.disabled = false;
              if (error) {
                vak.checked = !vak.checked;
                zetMelding(melding, 'Opslaan is niet gelukt. Probeer het opnieuw.', 'fout');
                return;
              }
              rijen.set(sleutel, vak.checked);
              zetMelding(melding, `${sectie.titel}: ${vak.checked ? 'open' : 'gesloten'} voor deze klas.`, 'succes');
            });
            return el('li', {}, el('label', { class: 'schakelaar' }, vak, el('span', {}, `${positie + 1}. ${sectie.titel}`)));
          }),
        ),
      ),
    );

    return el(
      'details',
      { class: 'sectie-paneel' },
      el('summary', {}, 'Onderdelen openen en sluiten'),
      el('p', { class: 'hint' }, 'Leerlingen zien alleen de onderdelen die hier open staan. Standaard is alleen het eerste onderdeel open.'),
      ...lessen,
      melding,
    );
  };

  const klasKaart = (klas, rijen, opnieuwLaden) => {
    const aantal = (klas.students && klas.students[0] && klas.students[0].count) || 0;
    const melding = el('p', { class: 'melding', role: 'status', hidden: true });
    const naamKop = el('h3', {}, klas.name);
    const codeVeld = el('span', { class: 'code-groot' }, klas.code);
    const kopieerKnop = el('button', { class: 'knop knop-secundair', type: 'button' }, 'Kopieer code');
    const selectId = `toegang-${klas.id}`;
    const select = el('select', { id: selectId, class: 'veld' });
    toegangOpties(select, klas.access_level);
    const nieuweCodeKnop = el('button', { class: 'knop knop-secundair', type: 'button' }, 'Nieuwe code genereren');
    const hernoemKnop = el('button', { class: 'knop knop-secundair', type: 'button' }, 'Naam wijzigen');
    const verwijderKnop = el('button', { class: 'knop knop-secundair', type: 'button' }, 'Klas verwijderen');

    kopieerKnop.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(codeVeld.textContent);
        kopieerKnop.textContent = 'Gekopieerd!';
        setTimeout(() => {
          kopieerKnop.textContent = 'Kopieer code';
        }, 2000);
      } catch (fout) {
        void fout;
        zetMelding(melding, 'Kopiëren lukt niet. Selecteer de code en kopieer hem zelf.', 'fout');
      }
    });

    select.addEventListener('change', async () => {
      select.disabled = true;
      const { data, error } = await db
        .from('classes')
        .update({ access_level: select.value })
        .eq('id', klas.id)
        .select('id');
      select.disabled = false;

      if (error || !data || !data.length) {
        zetMelding(melding, 'Opslaan is niet gelukt. Probeer het opnieuw.', 'fout');
        select.value = klas.access_level;
        return;
      }
      klas.access_level = select.value;
      zetMelding(melding, 'Toegang opgeslagen.', 'succes');
    });

    nieuweCodeKnop.addEventListener('click', async () => {
      const zeker = await modal({
        titel: 'Nieuwe code genereren?',
        tekst: `De oude code van klas ${klas.name} werkt daarna niet meer. Leerlingen die al zijn aangemeld, blijven in de klas.`,
        bevestigTekst: 'Nieuwe code maken',
      });
      if (!zeker) return;

      nieuweCodeKnop.disabled = true;
      const { data, error } = await db.rpc('regenerate_class_code', { p_class_id: klas.id });
      nieuweCodeKnop.disabled = false;

      if (error) {
        zetMelding(melding, 'Een nieuwe code maken is niet gelukt. Probeer het opnieuw.', 'fout');
        return;
      }
      codeVeld.textContent = data;
      codeVeld.classList.add('code-nieuw');
      zetMelding(melding, `Nieuwe code: ${data}. De oude code werkt niet meer. Geef de nieuwe code aan je leerlingen.`, 'succes');
    });

    hernoemKnop.addEventListener('click', async () => {
      const nieuweNaam = await modal({
        titel: 'Klas hernoemen',
        tekst: `Geef klas ${klas.name} een nieuwe naam. De klascode blijft hetzelfde.`,
        invoer: { waarde: klas.name, label: 'Nieuwe naam van de klas' },
        bevestigTekst: 'Doorgaan',
      });
      if (!nieuweNaam || nieuweNaam === klas.name) return;

      const zeker = await modal({
        titel: 'Naam wijzigen?',
        tekst: `Weet je zeker dat je de naam wilt veranderen naar ${nieuweNaam}?`,
        bevestigTekst: 'Ja, wijzigen',
      });
      if (!zeker) return;

      const { error } = await db.rpc('rename_class', { p_class_id: klas.id, p_name: nieuweNaam });
      if (error) {
        zetMelding(melding, 'Hernoemen is niet gelukt. Probeer het opnieuw.', 'fout');
        return;
      }
      klas.name = nieuweNaam;
      naamKop.textContent = nieuweNaam;
      zetMelding(melding, 'Naam opgeslagen.', 'succes');
    });

    verwijderKnop.addEventListener('click', async () => {
      const zeker = await modal({
        titel: 'Klas verwijderen?',
        tekst: `Weet je zeker dat je klas ${klas.name} wilt verwijderen? Hiermee verdwijnen ook alle leerlingen en resultaten. De klascode werkt direct niet meer. Na 30 dagen wordt alles definitief gewist.`,
        bevestigTekst: 'Verwijderen',
        gevaar: true,
      });
      if (!zeker) return;

      const { error } = await db.rpc('delete_class', { p_class_id: klas.id });
      if (error) {
        zetMelding(melding, 'Verwijderen is niet gelukt. Probeer het opnieuw.', 'fout');
        return;
      }
      await opnieuwLaden();
    });

    return el(
      'article',
      { class: 'kaart' },
      el('div', { class: 'klas-kop' }, el('div', {}, naamKop, el('p', { class: 'klas-meta' }, `${aantal} ${aantal === 1 ? 'leerling' : 'leerlingen'} aangemeld`))),
      el('div', { class: 'code-blok' }, codeVeld, kopieerKnop),
      el('p', { class: 'hint' }, 'Geef deze code aan je leerlingen; hiermee loggen ze in tijdens de les.'),
      el('label', { class: 'veldlabel', for: selectId }, 'Toegang'),
      select,
      sectiePaneel(klas, rijen),
      el(
        'div',
        { class: 'acties' },
        nieuweCodeKnop,
        hernoemKnop,
        el('a', { class: 'knop knop-secundair', href: `voortgang.html?klas=${klas.id}` }, 'Voortgang bekijken'),
        el('a', { class: 'knop', href: `../leerling.html?voorbeeld=${klas.id}`, target: '_blank', rel: 'noopener' }, 'Bekijk als leerling'),
        verwijderKnop,
      ),
      melding,
    );
  };

  const initDashboard = async () => {
    const sessie = await vereisSessie();
    initKop(sessie);

    const lijst = document.getElementById('klassen-lijst');
    const status = document.getElementById('lijst-status');
    const formulier = document.getElementById('klas-formulier');
    const naamVeld = document.getElementById('klas-naam');
    const toegangVeld = document.getElementById('klas-toegang');
    const formMelding = document.getElementById('klas-melding');

    toegangOpties(toegangVeld, 'lesson1');

    const laden = async () => {
      const [klassen, toegang] = await Promise.all([
        db
          .from('classes')
          .select('id, name, code, access_level, created_at, students(count)')
          .order('created_at', { ascending: false }),
        db.from('section_access').select('class_id, lesson_number, section_slug, is_open'),
      ]);

      if (klassen.error || toegang.error) {
        lijst.replaceChildren();
        status.textContent = ALGEMENE_FOUT;
        status.className = 'melding fout';
        return;
      }

      const perKlas = {};
      toegang.data.forEach((rij) => {
        if (!perKlas[rij.class_id]) perKlas[rij.class_id] = new Map();
        perKlas[rij.class_id].set(`${rij.lesson_number}/${rij.section_slug}`, rij.is_open);
      });

      status.className = 'melding';
      status.textContent = klassen.data.length ? '' : 'Je hebt nog geen klassen. Maak hierboven je eerste klas aan.';
      lijst.replaceChildren(...klassen.data.map((klas) => klasKaart(klas, perKlas[klas.id] || new Map(), laden)));
    };

    formulier.addEventListener('submit', async (event) => {
      event.preventDefault();
      const naam = naamVeld.value.trim();
      if (!naam) {
        zetMelding(formMelding, 'Geef de klas een naam.', 'fout');
        naamVeld.focus();
        return;
      }

      const knop = verzendKnop(event, formulier);
      knop.disabled = true;
      const { data, error } = await db.rpc('create_class', {
        p_name: naam,
        p_access_level: toegangVeld.value,
      });
      knop.disabled = false;

      if (error) {
        zetMelding(formMelding, 'De klas kon niet worden aangemaakt. Probeer het opnieuw.', 'fout');
        return;
      }

      naamVeld.value = '';
      zetMelding(formMelding, `Klas aangemaakt. De code is ${data.code}.`, 'succes');
      await laden();
    });

    await laden();
  };

  const lesStatus = (leerling) => {
    const bekeken = new Set((leerling.viewed_pages || []).map((rij) => rij.page_key));
    const afgerond = leerling.lesson_completion || [];
    return LESSEN.map((les) => {
      const gedaan = les.secties.filter((sectie) => bekeken.has(`les${les.nummer}/${sectie.slug}`)).length;
      const rij = afgerond.find((item) => item.lesson_number === les.nummer);
      return { les, gedaan, totaal: les.secties.length, afgerond: rij, bekeken };
    });
  };

  const lesSamenvatting = (leerling) => {
    const regels = lesStatus(leerling).map(({ les, gedaan, totaal, afgerond }) => {
      if (afgerond && gedaan >= totaal) return `Les ${les.nummer}: afgerond`;
      if (afgerond) return `Les ${les.nummer}: ${gedaan} van ${totaal} (open onderdelen afgerond)`;
      if (gedaan) return `Les ${les.nummer}: bezig (${gedaan} van ${totaal})`;
      return `Les ${les.nummer}: nog niet gestart`;
    });
    return el('div', {}, ...regels.map((regel) => el('div', {}, regel)));
  };

  const spelStand = (resultaten) => {
    const stand = new Map();
    resultaten
      .slice()
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .forEach((resultaat) => {
        const huidig = stand.get(resultaat.game_id) || { keer: 0, beste: null, laatste: null };
        huidig.keer += 1;
        huidig.laatste = resultaat;
        const deel = resultaat.score / resultaat.max_score;
        const besteDeel = huidig.beste ? huidig.beste.score / huidig.beste.max_score : -1;
        const sneller = huidig.beste && deel === besteDeel && (resultaat.duration_seconds ?? Infinity) < (huidig.beste.duration_seconds ?? Infinity);
        if (deel > besteDeel || sneller) huidig.beste = resultaat;
        stand.set(resultaat.game_id, huidig);
      });
    return stand;
  };

  const scoreTekst = (resultaat) => {
    const duur = tijd(resultaat.duration_seconds);
    return `${resultaat.score} van ${resultaat.max_score}${duur ? ` in ${duur}` : ''}`;
  };

  const spelSamenvatting = (leerling) => {
    const stand = spelStand(leerling.game_results || []);
    const gespeeld = SPELLEN.filter((spel) => stand.has(spel.id)).length;
    return `${gespeeld} van ${SPELLEN.length} gespeeld`;
  };

  const gemiddeldeScore = (leerling) => {
    const stand = spelStand(leerling.game_results || []);
    const delen = Array.from(stand.values()).map((spel) => spel.beste.score / spel.beste.max_score);
    return delen.length ? `${Math.round((delen.reduce((som, deel) => som + deel, 0) / delen.length) * 100)}%` : '–';
  };

  const resultatenDetail = (leerling) => {
    const stand = spelStand(leerling.game_results || []);
    const delen = [];

    lesStatus(leerling).forEach(({ les, gedaan, totaal, afgerond, bekeken }) => {
      delen.push(
        el(
          'h4',
          { class: 'detail-kop' },
          `Les ${les.nummer}: ${les.titel}`,
          el('span', { class: `badge${afgerond ? ' badge-goed' : ''}` }, afgerond ? 'Les afgerond' : `${gedaan} van ${totaal} onderdelen bekeken`),
        ),
        el(
          'ul',
          { class: 'les-voortgang' },
          ...les.secties.map((sectie) => el('li', {}, `${bekeken.has(`les${les.nummer}/${sectie.slug}`) ? '✓' : '○'} ${sectie.titel}`)),
        ),
      );
    });

    delen.push(el('h4', { class: 'detail-kop' }, 'Spelletjes'));
    const bekend = SPELLEN.map((spel) => ({ id: spel.id, titel: spel.titel }));
    stand.forEach((_, id) => {
      if (!bekend.some((spel) => spel.id === id)) bekend.push({ id, titel: id });
    });

    delen.push(
      el(
        'ul',
        { class: 'spel-lijst' },
        ...bekend.map((spel) => {
          const gegevens = stand.get(spel.id);
          if (!gegevens) {
            return el('li', {}, el('strong', {}, spel.titel), el('span', { class: 'badge' }, 'Nog niet gespeeld'));
          }
          return el(
            'li',
            {},
            el('strong', {}, spel.titel),
            el('span', { class: 'badge badge-goed' }, `${gegevens.keer}× gespeeld`),
            el('span', {}, `Beste: ${scoreTekst(gegevens.beste)}`),
            el('span', {}, `Laatste: ${scoreTekst(gegevens.laatste)} (${datum(gegevens.laatste.created_at)})`),
          );
        }),
      ),
    );

    return el('div', {}, ...delen);
  };

  const leerlingRijen = (leerling) => {
    const detailId = `details-${leerling.id}`;
    const knop = el('button', { class: 'tabel-knop', type: 'button', 'aria-expanded': 'false', 'aria-controls': detailId }, leerling.name);
    const detail = el('tr', { id: detailId, hidden: true }, el('td', { colspan: '4' }, resultatenDetail(leerling)));

    knop.addEventListener('click', () => {
      const open = knop.getAttribute('aria-expanded') === 'true';
      knop.setAttribute('aria-expanded', String(!open));
      detail.hidden = open;
    });

    return [
      el(
        'tr',
        {},
        el('td', {}, knop),
        el('td', {}, lesSamenvatting(leerling)),
        el('td', {}, spelSamenvatting(leerling)),
        el('td', {}, gemiddeldeScore(leerling)),
      ),
      detail,
    ];
  };

  const initVoortgang = async () => {
    const sessie = await vereisSessie();
    initKop(sessie);

    const keuze = document.getElementById('klas-keuze');
    const inhoud = document.getElementById('voortgang-inhoud');
    let aanvraag = 0;

    const { data: klassen, error } = await db.from('classes').select('id, name').order('name');

    if (error) {
      inhoud.replaceChildren(el('p', { class: 'melding fout' }, ALGEMENE_FOUT));
      return;
    }

    if (!klassen.length) {
      keuze.disabled = true;
      inhoud.replaceChildren(
        el('p', { class: 'melding' }, 'Je hebt nog geen klassen.'),
        el('a', { class: 'knop', href: 'dashboard.html' }, 'Klas aanmaken'),
      );
      return;
    }

    const gewenst = new URLSearchParams(location.search).get('klas');
    keuze.replaceChildren(
      ...klassen.map((klas) => el('option', { value: klas.id, selected: klas.id === gewenst }, klas.name)),
    );

    const toon = async (klasId) => {
      const dezeAanvraag = ++aanvraag;
      inhoud.replaceChildren(el('p', { class: 'melding' }, 'Even laden…'));

      const { data, error: fout } = await db
        .from('students')
        .select(
          'id, name, created_at, game_results(id, lesson_number, game_id, score, max_score, duration_seconds, created_at), lesson_completion(lesson_number, sections_done, sections_total, completed_at), viewed_pages(page_key)',
        )
        .eq('class_id', klasId)
        .order('name');

      if (dezeAanvraag !== aanvraag) return;

      if (fout) {
        inhoud.replaceChildren(el('p', { class: 'melding fout' }, ALGEMENE_FOUT));
        return;
      }

      if (!data.length) {
        inhoud.replaceChildren(el('p', { class: 'melding' }, 'Er hebben zich nog geen leerlingen aangemeld in deze klas.'));
        return;
      }

      const rijen = [];
      data.forEach((leerling) => {
        leerlingRijen(leerling).forEach((rij) => rijen.push(rij));
      });

      inhoud.replaceChildren(
        el(
          'p',
          { class: 'klas-meta' },
          `${data.length} ${data.length === 1 ? 'leerling' : 'leerlingen'} aangemeld. Klik op een naam voor de details. `,
          el('a', { href: `../leerling.html?voorbeeld=${klasId}`, target: '_blank', rel: 'noopener' }, 'Bekijk als leerling'),
        ),
        el(
          'div',
          { class: 'tabel-wrap' },
          el(
            'table',
            { class: 'tabel' },
            el(
              'thead',
              {},
              el(
                'tr',
                {},
                el('th', { scope: 'col' }, 'Leerling'),
                el('th', { scope: 'col' }, 'Lessen'),
                el('th', { scope: 'col' }, 'Spelletjes'),
                el('th', { scope: 'col' }, 'Gemiddelde beste score'),
              ),
            ),
            el('tbody', {}, ...rijen),
          ),
        ),
      );
    };

    keuze.addEventListener('change', () => toon(keuze.value));
    await toon(keuze.value);
  };

  const lesKaart = (les, beheerder) => {
    if (!beheerder) {
      return el(
        'article',
        { class: 'kaart' },
        el('h2', {}, les.title),
        el('p', { class: 'lestekst' }, les.teaching_guide || 'Er zijn nog geen aanwijzingen voor deze les.'),
      );
    }

    const titelId = `titel-${les.lesson_number}`;
    const uitlegId = `uitleg-${les.lesson_number}`;
    const titel = el('input', { id: titelId, class: 'veld', type: 'text', maxlength: '200', value: les.title });
    const uitleg = el('textarea', { id: uitlegId, class: 'veld' });
    uitleg.value = les.teaching_guide;
    const melding = el('p', { class: 'melding', role: 'status', hidden: true });
    const formulier = el(
      'form',
      { novalidate: true },
      el('label', { class: 'veldlabel', for: titelId }, 'Titel van de les'),
      titel,
      el('label', { class: 'veldlabel', for: uitlegId, style: 'margin-top: 1rem' }, 'Uitleg hoe je de les geeft'),
      uitleg,
      el('p', {}, el('button', { class: 'knop', type: 'submit' }, 'Opslaan')),
      melding,
    );

    formulier.addEventListener('submit', async (event) => {
      event.preventDefault();
      const nieuweTitel = titel.value.trim();
      if (!nieuweTitel) {
        zetMelding(melding, 'De titel mag niet leeg zijn.', 'fout');
        titel.focus();
        return;
      }

      const knop = verzendKnop(event, formulier);
      knop.disabled = true;
      const { data, error } = await db
        .from('lesson_content')
        .update({ title: nieuweTitel, teaching_guide: uitleg.value })
        .eq('lesson_number', les.lesson_number)
        .select('lesson_number');
      knop.disabled = false;

      if (error || !data || !data.length) {
        zetMelding(melding, 'Opslaan is niet gelukt. Alleen de beheerder mag lessen aanpassen.', 'fout');
        return;
      }
      zetMelding(melding, 'Opgeslagen.', 'succes');
    });

    return el('article', { class: 'kaart' }, el('h2', {}, `Les ${les.lesson_number}`), formulier);
  };

  const initLessen = async () => {
    const sessie = await vereisSessie();
    initKop(sessie);

    const lijst = document.getElementById('lessen-lijst');
    const [beheerderAntwoord, lessenAntwoord] = await Promise.all([
      db.rpc('is_admin'),
      db.from('lesson_content').select('lesson_number, title, teaching_guide').order('lesson_number'),
    ]);

    if (lessenAntwoord.error) {
      lijst.replaceChildren(el('p', { class: 'melding fout' }, ALGEMENE_FOUT));
      return;
    }

    const beheerder = beheerderAntwoord.data === true;
    document.getElementById('lessen-uitleg').hidden = beheerder;
    lijst.replaceChildren(...lessenAntwoord.data.map((les) => lesKaart(les, beheerder)));
  };

  const initUitleg = async () => {
    const sessie = await huidigeSessie();
    if (sessie) {
      initKop(sessie);
      return;
    }
    document.querySelector('.docent-gebruiker').replaceChildren(el('a', { href: 'login.html' }, 'Inloggen'));
  };

  const GEZICHTEN = {
    1: ['😞', 'Niet leuk'],
    2: ['😕', 'Een beetje saai'],
    3: ['😐', 'Gaat wel'],
    4: ['🙂', 'Leuk'],
    5: ['😄', 'Heel leuk'],
  };

  const langeDatum = (iso) =>
    new Date(iso).toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const doorstuurKnop = (soort, item, onderwerp, regels) => {
    const adres = `mailto:${BEHEERDER_EMAIL}?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(regels.join('\n'))}`;
    const knop = el('a', { class: 'knop knop-klein knop-secundair', href: adres }, item.forwarded ? 'Opnieuw doorsturen' : 'Doorsturen naar beheerder');
    const badge = el('span', { class: 'badge badge-goed', hidden: !item.forwarded }, 'Doorgestuurd');

    knop.addEventListener('click', async () => {
      const { error } = await db.rpc('mark_forwarded', { p_kind: soort, p_id: item.id });
      if (error) return;
      item.forwarded = true;
      badge.hidden = false;
      knop.textContent = 'Opnieuw doorsturen';
    });

    return { knop, badge };
  };

  const feedbackKaart = (item) => {
    const leerling = item.students;
    const klasNaam = leerling && leerling.classes ? leerling.classes.name : 'onbekende klas';
    const wie = leerling ? `${leerling.name} (${klasNaam})` : 'Onbekende leerling';
    const gezicht = GEZICHTEN[item.rating];
    const regels = [
      'Feedback van een leerling',
      '',
      `Pagina: les ${item.lesson_number}, feedback`,
      `Datum: ${langeDatum(item.created_at)}`,
      `Leerling: ${wie}`,
      ...(gezicht ? [`Beoordeling: ${gezicht[1]} (${item.rating} van 5)`] : []),
      '',
      'Bericht:',
      `"${item.message}"`,
      ...(item.wants_to_know ? ['', 'Wil nog meer weten:', `"${item.wants_to_know}"`] : []),
    ];
    const { knop, badge } = doorstuurKnop('feedback', item, `Feedback les ${item.lesson_number} van ${wie}`, regels);

    return el(
      'article',
      { class: 'kaart feedback-kaart' },
      el(
        'div',
        { class: 'feedback-kop' },
        el('span', { class: 'feedback-gezicht', 'aria-hidden': 'true' }, gezicht ? gezicht[0] : '💬'),
        el(
          'div',
          {},
          el('strong', {}, wie),
          el('p', { class: 'klas-meta' }, `Les ${item.lesson_number} · ${langeDatum(item.created_at)}${gezicht ? ` · ${gezicht[1]}` : ''}`),
        ),
        badge,
      ),
      el('p', { class: 'feedback-tekst' }, item.message),
      ...(item.wants_to_know
        ? [el('p', { class: 'feedback-vraag' }, el('strong', {}, 'Wil nog meer weten: '), item.wants_to_know)]
        : []),
      el('div', { class: 'acties' }, knop),
    );
  };

  const foutKaart = (item) => {
    const wie = item.reporter_name || 'Anoniem';
    const regels = [
      'Foutmelding van een docent',
      '',
      `Pagina: ${item.page}`,
      `Datum: ${langeDatum(item.created_at)}`,
      `Gemeld door: ${wie}`,
      '',
      `Wat gebeurde er: ${item.what_happened}`,
      '',
      'Beschrijving:',
      item.description,
    ];
    const { knop, badge } = doorstuurKnop('bug', item, `Foutmelding: ${item.page}`, regels);

    return el(
      'article',
      { class: 'kaart feedback-kaart' },
      el(
        'div',
        { class: 'feedback-kop' },
        el('span', { class: 'feedback-gezicht', 'aria-hidden': 'true' }, '🐞'),
        el('div', {}, el('strong', {}, item.page), el('p', { class: 'klas-meta' }, `${wie} · ${langeDatum(item.created_at)}`)),
        badge,
      ),
      el('p', { class: 'feedback-tekst' }, el('strong', {}, `${item.what_happened}. `), item.description),
      el('div', { class: 'acties' }, knop),
    );
  };

  const initFeedback = async () => {
    const sessie = await vereisSessie();
    initKop(sessie);

    const feedbackLijst = document.getElementById('feedback-lijst');
    const foutenLijst = document.getElementById('fouten-lijst');

    const [feedback, fouten] = await Promise.all([
      db
        .from('feedback')
        .select('id, lesson_number, message, rating, wants_to_know, forwarded, created_at, students(name, classes(name))')
        .order('created_at', { ascending: false })
        .limit(200),
      db
        .from('bug_reports')
        .select('id, page, what_happened, description, reporter_name, forwarded, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    const toon = (antwoord, lijst, kaart, leeg) => {
      if (antwoord.error) {
        lijst.replaceChildren(el('p', { class: 'melding fout' }, ALGEMENE_FOUT));
        return;
      }
      lijst.replaceChildren(...(antwoord.data.length ? antwoord.data.map(kaart) : [el('p', { class: 'melding' }, leeg)]));
    };

    toon(feedback, feedbackLijst, feedbackKaart, 'Er is nog geen feedback van leerlingen.');
    toon(fouten, foutenLijst, foutKaart, 'Er zijn nog geen foutmeldingen.');
  };

  const paginas = {
    login: initLogin,
    feedback: initFeedback,
    dashboard: initDashboard,
    voortgang: initVoortgang,
    lessen: initLessen,
    uitleg: initUitleg,
  };

  const start = paginas[pagina];
  if (start) start();
})();
