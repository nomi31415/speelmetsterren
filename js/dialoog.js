const Dialoog = (() => {
  let wachtrij = Promise.resolve();

  const maak = (tag, klasse, tekst) => {
    const knoop = document.createElement(tag);
    if (klasse) knoop.className = klasse;
    if (tekst !== undefined) knoop.textContent = tekst;
    return knoop;
  };

  const toon = (opties) => new Promise((klaar) => {
    const vorigeFocus = document.activeElement;
    const sluier = maak('div', 'dialoog-sluier');
    const venster = maak('div', `dialoog${opties.gevaar ? ' dialoog-gevaar' : ''}${opties.breed ? ' dialoog-breed' : ''}`);
    venster.setAttribute('role', opties.alleenOk ? 'alertdialog' : 'dialog');
    venster.setAttribute('aria-modal', 'true');
    const titel = maak('h2', 'dialoog-titel', opties.titel);
    titel.id = `dialoog-titel-${Date.now()}`;
    venster.setAttribute('aria-labelledby', titel.id);
    const tekst = maak('p', 'dialoog-tekst', opties.tekst);
    const knoppen = maak('div', 'dialoog-knoppen');
    let veld = null;
    if (opties.invoer) {
      veld = opties.lang ? maak('textarea', 'dialoog-veld') : maak('input', 'dialoog-veld');
      if (!opties.lang) veld.type = 'text';
      else veld.rows = 4;
      veld.value = opties.standaard || '';
      if (opties.plaatshouder) veld.placeholder = opties.plaatshouder;
      veld.setAttribute('aria-label', opties.tekst);
    }
    const sluit = (waarde) => {
      document.removeEventListener('keydown', toets, true);
      sluier.remove();
      document.body.classList.remove('dialoog-open');
      if (vorigeFocus && vorigeFocus.focus) vorigeFocus.focus();
      klaar(waarde);
    };
    const ok = maak('button', `knop${opties.gevaar ? ' knop-gevaar' : ''}`, opties.ok || 'Oké');
    ok.type = 'button';
    ok.addEventListener('click', () => sluit(veld ? veld.value : true));
    let annuleer = null;
    if (!opties.alleenOk) {
      annuleer = maak('button', 'knop knop-secundair', opties.annuleer || 'Annuleren');
      annuleer.type = 'button';
      annuleer.addEventListener('click', () => sluit(veld ? null : false));
      knoppen.append(annuleer);
    }
    knoppen.append(ok);
    const toets = (gebeurtenis) => {
      if (gebeurtenis.key === 'Escape') {
        gebeurtenis.preventDefault();
        gebeurtenis.stopPropagation();
        sluit(opties.alleenOk ? true : veld ? null : false);
      } else if (gebeurtenis.key === 'Enter' && !(opties.lang && gebeurtenis.target === veld) && gebeurtenis.target.tagName !== 'BUTTON') {
        gebeurtenis.preventDefault();
        gebeurtenis.stopPropagation();
        sluit(veld ? veld.value : true);
      } else if (gebeurtenis.key === 'Tab') {
        const items = [...venster.querySelectorAll('button, input, textarea')];
        const eerste = items[0];
        const laatste = items[items.length - 1];
        if (gebeurtenis.shiftKey && document.activeElement === eerste) {
          gebeurtenis.preventDefault();
          laatste.focus();
        } else if (!gebeurtenis.shiftKey && document.activeElement === laatste) {
          gebeurtenis.preventDefault();
          eerste.focus();
        }
      }
      if (gebeurtenis.key !== 'Tab' && gebeurtenis.key !== 'Escape' && gebeurtenis.key !== 'Enter') gebeurtenis.stopPropagation();
    };
    venster.append(titel);
    if (opties.tekst) venster.append(tekst);
    if (opties.knoop) venster.append(opties.knoop);
    if (veld) venster.append(veld);
    venster.append(knoppen);
    sluier.append(venster);
    sluier.addEventListener('pointerdown', (gebeurtenis) => {
      if (gebeurtenis.target === sluier && !opties.alleenOk) sluit(veld ? null : false);
    });
    document.addEventListener('keydown', toets, true);
    document.body.classList.add('dialoog-open');
    document.body.append(sluier);
    (veld || (opties.gevaar && annuleer ? annuleer : ok)).focus();
    if (veld) veld.select();
  });

  const inWachtrij = (opties) => {
    const volgende = wachtrij.then(() => toon(opties));
    wachtrij = volgende.catch(() => null);
    return volgende;
  };

  const bevestig = (tekst, opties = {}) => inWachtrij({ titel: 'Weet je het zeker?', ok: 'Ja', annuleer: 'Nee', ...opties, tekst });
  const meld = (tekst, opties = {}) => inWachtrij({ titel: 'Let op', ok: 'Oké', ...opties, tekst, alleenOk: true });
  const venster = (titel, knoop, opties = {}) => inWachtrij({ ok: 'Sluiten', ...opties, titel, knoop, alleenOk: true, breed: true });
  const vraag = (tekst, standaard = '', opties = {}) => inWachtrij({ titel: 'Even invullen', ok: 'Verder', annuleer: 'Annuleren', ...opties, tekst, standaard, invoer: true });

  return { bevestig, meld, vraag, venster };
})();
