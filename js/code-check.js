(() => {
  if (Student.get()) {
    location.replace('leerling.html');
    return;
  }

  const VERBINDINGSFOUT = 'Er ging iets mis met de verbinding. Probeer het zo nog eens.';
  const ONBEKENDE_CODE = 'Deze code kennen we niet. Kijk nog eens goed naar de code van je juf of meester.';
  const OPSLAAN_GEBLOKKEERD = 'Je browser laat niet toe dat we je ingelogd houden. Zet privé browsen uit en probeer het opnieuw.';

  const stappen = {
    code: document.getElementById('code-stap'),
    bevestig: document.getElementById('bevestig-stap'),
    terug: document.getElementById('terug-stap'),
  };

  const toonStap = (naam) => {
    Object.entries(stappen).forEach(([sleutel, node]) => {
      node.hidden = sleutel !== naam;
    });
  };

  const maakCodeSchoon = (veld, naWijziging) => {
    veld.addEventListener('input', () => {
      const schoon = veld.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
      if (schoon !== veld.value) veld.value = schoon;
      naWijziging();
    });
  };

  const formulier = document.getElementById('code-formulier');
  const veld = document.getElementById('code');
  const knop = formulier.querySelector('button[type="submit"]');
  const fout = document.getElementById('code-fout');
  const klasNaam = document.getElementById('klas-naam');
  const bevestigKnop = document.getElementById('bevestig-knop');
  const andereKnop = document.getElementById('andere-knop');
  let gevondenCode = null;

  const toonFout = (tekst) => {
    fout.textContent = tekst;
    fout.hidden = false;
    veld.setAttribute('aria-invalid', 'true');
  };

  const verbergFout = () => {
    fout.hidden = true;
    veld.removeAttribute('aria-invalid');
  };

  maakCodeSchoon(veld, verbergFout);

  formulier.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = veld.value;

    if (code.length !== 6) {
      toonFout('Een klascode heeft 6 tekens. Kijk nog eens goed naar de code.');
      veld.focus();
      return;
    }

    knop.disabled = true;
    const { data, error } = await db.rpc('check_code', { p_code: code });
    knop.disabled = false;

    if (error) {
      toonFout(VERBINDINGSFOUT);
      return;
    }

    if (!data) {
      toonFout(ONBEKENDE_CODE);
      veld.focus();
      return;
    }

    gevondenCode = code;
    klasNaam.textContent = data;
    toonStap('bevestig');
    bevestigKnop.focus();
  });

  bevestigKnop.addEventListener('click', () => {
    Student.kandidaat.set(gevondenCode);
    location.href = 'naam.html';
  });

  andereKnop.addEventListener('click', () => {
    gevondenCode = null;
    veld.value = '';
    verbergFout();
    toonStap('code');
    veld.focus();
  });

  const terugFormulier = document.getElementById('terug-formulier');
  const terugCode = document.getElementById('terug-code');
  const terugNaam = document.getElementById('terug-naam');
  const terugKnop = terugFormulier.querySelector('button[type="submit"]');
  const terugFout = document.getElementById('terug-fout');
  const kiezen = document.getElementById('terug-kiezen');
  const opties = document.getElementById('terug-opties');
  const nietGevonden = document.getElementById('terug-niet-gevonden');
  const nieuwKnop = document.getElementById('terug-nieuw');

  const wisTerug = () => {
    terugFout.hidden = true;
    kiezen.hidden = true;
    nietGevonden.hidden = true;
    terugCode.removeAttribute('aria-invalid');
  };

  const toonTerugFout = (tekst) => {
    terugFout.textContent = tekst;
    terugFout.hidden = false;
  };

  maakCodeSchoon(terugCode, wisTerug);
  terugNaam.addEventListener('input', wisTerug);

  const poging = async (initialen) => {
    wisTerug();
    terugKnop.disabled = true;
    const { data, error } = await db.rpc('login_student', {
      p_code: terugCode.value,
      p_first_name: terugNaam.value,
      p_initials: initialen === undefined ? null : initialen,
    });
    terugKnop.disabled = false;

    if (error) {
      toonTerugFout(VERBINDINGSFOUT);
      return;
    }

    if (data.status === 'ok') {
      if (!Student.inloggenAls(data.student_id, data.class_id)) toonTerugFout(OPSLAAN_GEBLOKKEERD);
      return;
    }

    if (data.status === 'kies') {
      opties.replaceChildren(
        ...data.opties.map((optie) =>
          el('button', { class: 'knop knop-groot knop-secundair', type: 'button', onclick: () => poging(optie.initialen) }, optie.label),
        ),
      );
      kiezen.hidden = false;
      return;
    }

    if (data.status === 'code_onbekend') {
      terugCode.setAttribute('aria-invalid', 'true');
      toonTerugFout(ONBEKENDE_CODE);
      return;
    }

    toonTerugFout('Combinatie niet gevonden.');
    nietGevonden.hidden = false;
  };

  terugFormulier.addEventListener('submit', (event) => {
    event.preventDefault();
    if (terugCode.value.length !== 6) {
      toonTerugFout('Een klascode heeft 6 tekens. Kijk nog eens goed naar de code.');
      terugCode.focus();
      return;
    }
    if (!terugNaam.value.trim()) {
      toonTerugFout('Vul je voornaam in.');
      terugNaam.focus();
      return;
    }
    poging(undefined);
  });

  nieuwKnop.addEventListener('click', async () => {
    nieuwKnop.disabled = true;
    const { data, error } = await db.rpc('check_code', { p_code: terugCode.value });
    nieuwKnop.disabled = false;

    if (error) {
      toonTerugFout(VERBINDINGSFOUT);
      return;
    }
    if (!data) {
      toonTerugFout(ONBEKENDE_CODE);
      return;
    }
    Student.kandidaat.set(terugCode.value);
    location.href = 'naam.html';
  });

  document.getElementById('terug-link').addEventListener('click', () => {
    wisTerug();
    toonStap('terug');
    terugCode.value = veld.value;
    (terugCode.value ? terugNaam : terugCode).focus();
  });

  document.getElementById('terug-annuleer').addEventListener('click', () => {
    wisTerug();
    toonStap('code');
    veld.focus();
  });
})();
