const PresentatieEditor = (() => {
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const M = PresentatieModel;
  const api = () => Presentatie;
  const gegevensVan = () => api().aflevering();
  const dia = () => api().dia();

  const SIMULATIES = [
    ['lessen/les1/schaal.html', 'Zoom-uit-simulatie (schaal van het heelal)'],
    ['lessen/les1/simulatie.html', 'Bouw je eigen zonnestelsel'],
  ];

  const INDELINGEN = [
    ['opsomming', 'Titel en opsomming'],
    ['titel', 'Alleen een titel'],
    ['leeg', 'Lege dia'],
  ];

  const TEKSTTYPES = ['tekst', 'tabel', 'knop'];

  let open = false;
  let gekozen = [];
  let lintTab = 'start';
  let paneelTab = 'object';
  let bewerktId = null;
  let bewerktCel = null;
  let actieveCel = null;
  let sleutelDia = '';
  let indeling = 'opsomming';
  let nieuweSimulatie = SIMULATIES[0][0];
  let lintEl = null;
  let miniEl = null;
  let paneelEl = null;
  let vlakEl = null;
  let stageEl = null;
  let lagenEl = null;
  let meldingEl = null;
  let ongedaanKnop = null;
  let sessie = null;
  let miniTimer = null;
  let klem = null;
  let klemTeller = 0;
  let kwast = null;
  let focusPlek = 'object';
  let diaKeuze = [];
  let diaKlem = null;
  let ongedaanOpnieuwKnop = null;
  let bewaardeRange = null;

  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const MOD = MAC ? '⌘' : 'Ctrl';

  const voorkeur = (sleutel, standaard) => {
    try {
      const waarde = localStorage.getItem(sleutel);
      return waarde === null ? standaard : waarde;
    } catch (fout) {
      void fout;
      return standaard;
    }
  };

  const bewaarVoorkeur = (sleutel, waarde) => {
    try {
      localStorage.setItem(sleutel, waarde);
    } catch (fout) {
      void fout;
    }
  };

  let hulplijnen = voorkeur('presentatie-hulplijnen', 'aan') !== 'uit';
  let thema = voorkeur('presentatie-thema', 'auto');
  const donkerQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  const bestandKiezer = document.createElement('input');
  bestandKiezer.type = 'file';
  bestandKiezer.accept = '.js,text/javascript';
  bestandKiezer.hidden = true;
  bestandKiezer.addEventListener('change', () => {
    if (bestandKiezer.files[0]) importeer(bestandKiezer.files[0]);
  });

  const meld = (tekst, fout = false) => {
    if (!meldingEl) return;
    meldingEl.textContent = tekst;
    meldingEl.classList.toggle('pr-editor-fout', fout);
  };

  const werkOngedaanBij = () => {
    if (ongedaanKnop) ongedaanKnop.disabled = !api().kanOngedaan();
    if (ongedaanOpnieuwKnop) ongedaanOpnieuwKnop.disabled = !api().kanOpnieuw();
  };

  const pasThema = () => {
    const werkelijk = thema === 'auto' ? (donkerQuery && donkerQuery.matches ? 'donker' : 'licht') : thema;
    document.documentElement.dataset.prThema = werkelijk;
  };

  const wisselThema = () => {
    thema = thema === 'auto' ? 'donker' : thema === 'donker' ? 'licht' : 'auto';
    bewaarVoorkeur('presentatie-thema', thema);
    pasThema();
    bouwLint();
  };

  if (donkerQuery && donkerQuery.addEventListener) donkerQuery.addEventListener('change', pasThema);

  const wijzigd = (afzonderlijk = false) => {
    const gelukt = api().bewaar(afzonderlijk);
    werkOngedaanBij();
    if (!gelukt) meld('Bewaren in de browser lukt niet. Download je versie zodat je niets kwijtraakt.', true);
  };

  const herteken = () => {
    wijzigd(true);
    api().toon();
  };

  const vind = (id) => dia().objecten.find((voorwerp) => voorwerp.id === id) || null;
  const gekozenObjecten = () => dia().objecten.filter((voorwerp) => gekozen.includes(voorwerp.id));
  const knoopVan = (id) => (stageEl ? stageEl.querySelector(`.pr-obj[data-id="${id}"]`) : null);
  const schaal = () => (stageEl ? Number(stageEl.dataset.schaal) || 1 : 1);
  const enkel = () => {
    const lijst = gekozenObjecten();
    return lijst.length === 1 ? lijst[0] : null;
  };

  const metGroep = (ids) => {
    const uit = new Set(ids);
    const groepen = new Set(ids.map((id) => (vind(id) || {}).groep).filter(Boolean));
    dia().objecten.forEach((voorwerp) => {
      if (voorwerp.groep && groepen.has(voorwerp.groep)) uit.add(voorwerp.id);
    });
    return [...uit];
  };

  const stageOpties = () => ({ aflevering: gegevensVan(), bron: api().bron, bewerken: true, stap: 0 });

  const zetBox = (voorwerp) => {
    const knoop = knoopVan(voorwerp.id);
    if (!knoop) return;
    knoop.style.left = `${voorwerp.x}px`;
    knoop.style.top = `${voorwerp.y}px`;
    knoop.style.width = `${voorwerp.w}px`;
    knoop.style.height = `${voorwerp.h}px`;
    knoop.style.transform = voorwerp.rot ? `rotate(${voorwerp.rot}deg)` : '';
  };

  const verversObject = (voorwerp) => {
    const knoop = knoopVan(voorwerp.id);
    if (knoop) PresentatieStage.vulObject(knoop, voorwerp, stageOpties());
  };

  const verversMiniatuur = () => {
    clearTimeout(miniTimer);
    miniTimer = setTimeout(() => {
      if (!miniEl) return;
      const vak = miniEl.querySelector(`.pr-ed-mini-vlak[data-positie="${api().staat.dia}"]`);
      if (!vak) return;
      vak.replaceChildren(PresentatieStage.miniatuur(dia(), gegevensVan(), api().bron));
      PresentatieStage.pas(vak);
    }, 250);
  };

  const invoer = (label, waarde, bijWijziging, opties = {}) => {
    const veld = opties.lang ? document.createElement('textarea') : document.createElement('input');
    if (opties.lang) veld.rows = opties.rijen || 4;
    else veld.type = opties.soort || 'text';
    if (opties.min !== undefined) veld.min = String(opties.min);
    if (opties.max !== undefined) veld.max = String(opties.max);
    if (opties.stap !== undefined) veld.step = String(opties.stap);
    veld.value = waarde === undefined || waarde === null ? '' : waarde;
    if (opties.plaats) veld.placeholder = opties.plaats;
    veld.addEventListener('input', () => bijWijziging(veld.value));
    return maak('label', { class: 'pr-veld' }, maak('span', {}, label), veld, opties.hint ? maak('small', {}, opties.hint) : null);
  };

  const getal = (label, waarde, bijWijziging, opties = {}) => {
    const { leegToegestaan, ...rest } = opties;
    return invoer(label, waarde === undefined || waarde === null ? '' : Math.round(waarde * 10) / 10, (tekst) => {
      if (tekst === '' && leegToegestaan) {
        bijWijziging(null);
        return;
      }
      const nummer = Number(tekst);
      if (tekst !== '' && Number.isFinite(nummer)) bijWijziging(nummer);
    }, { soort: 'number', ...rest });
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

  const vink = (label, aan, bijWijziging, hint) => {
    const veld = document.createElement('input');
    veld.type = 'checkbox';
    veld.checked = Boolean(aan);
    veld.addEventListener('change', () => bijWijziging(veld.checked));
    return maak('label', { class: 'pr-vink' }, veld, maak('span', {}, label), hint ? maak('small', {}, hint) : null);
  };

  const kleuren = (label, huidig, bijKeuze) =>
    maak(
      'div',
      { class: 'pr-kleuren', role: 'group', 'aria-label': label },
      ...M.PALET.map(([waarde, naam]) => {
        const knop = maak('button', {
          class: `pr-kleur${huidig === waarde ? ' pr-kleur-aan' : ''}`,
          type: 'button',
          title: naam,
          'aria-label': naam,
          'aria-pressed': String(huidig === waarde),
          onmousedown: (gebeurtenis) => gebeurtenis.preventDefault(),
          onclick: () => bijKeuze(waarde),
        });
        knop.style.background = waarde;
        return knop;
      }),
    );

  let openKleurPaneel = null;

  const sluitKleurPaneel = () => {
    if (!openKleurPaneel) return;
    openKleurPaneel.paneel.hidden = true;
    openKleurPaneel.knop.setAttribute('aria-expanded', 'false');
    openKleurPaneel = null;
  };

  document.addEventListener('mousedown', (gebeurtenis) => {
    if (openKleurPaneel && !openKleurPaneel.omhulsel.contains(gebeurtenis.target)) sluitKleurPaneel();
  });
  document.addEventListener('keydown', (gebeurtenis) => {
    if (gebeurtenis.key === 'Escape' && openKleurPaneel) {
      const { knop } = openKleurPaneel;
      sluitKleurPaneel();
      knop.focus();
    }
  });

  const kleurMenu = (label, huidig, bijKeuze) => {
    const staal = maak('span', { class: `pr-kleurstaal${huidig ? '' : ' pr-kleurstaal-leeg'}`, 'aria-hidden': 'true' });
    if (huidig) staal.style.background = huidig;
    const knop = maak('button', {
      class: 'pr-lint-knop pr-kleurknop',
      type: 'button',
      title: label,
      'aria-label': label,
      'aria-haspopup': 'true',
      'aria-expanded': 'false',
      onmousedown: (gebeurtenis) => gebeurtenis.preventDefault(),
    }, staal, maak('span', { class: 'pr-kleurpijl', 'aria-hidden': 'true' }, '\u25BE'));
    const paneel = maak('div', { class: 'pr-kleurpaneel', hidden: '' }, kleuren(label, huidig, (waarde) => {
      sluitKleurPaneel();
      bijKeuze(waarde);
    }));
    const omhulsel = maak('div', { class: 'pr-kleurmenu' }, knop, paneel);
    knop.addEventListener('click', () => {
      const wasOpen = openKleurPaneel && openKleurPaneel.paneel === paneel;
      sluitKleurPaneel();
      if (wasOpen) return;
      const doos = knop.getBoundingClientRect();
      paneel.hidden = false;
      paneel.style.top = `${Math.round(doos.bottom + 4)}px`;
      paneel.style.left = `${Math.round(Math.min(doos.left, window.innerWidth - paneel.offsetWidth - 8))}px`;
      knop.setAttribute('aria-expanded', 'true');
      openKleurPaneel = { paneel, knop, omhulsel };
    });
    return omhulsel;
  };

  const knopL = (tekst, titel, actie, opties = {}) => maak('button', {
    class: `pr-lint-knop${opties.aan ? ' pr-lint-aan' : ''}${opties.klasse ? ` ${opties.klasse}` : ''}`,
    type: 'button',
    title: titel,
    'aria-label': titel,
    'aria-pressed': opties.aan === undefined ? null : String(Boolean(opties.aan)),
    disabled: opties.uit ? '' : null,
    onmousedown: (gebeurtenis) => gebeurtenis.preventDefault(),
    onclick: actie,
  }, tekst);

  const veldL = (label, veld) => maak('label', { class: 'pr-lint-veld' }, maak('span', {}, label), veld);

  const selectL = (label, waarde, opties, bijWijziging) => {
    const veld = document.createElement('select');
    opties.forEach(([sleutel, tekst]) => {
      const optie = document.createElement('option');
      optie.value = sleutel;
      optie.textContent = tekst;
      veld.append(optie);
    });
    veld.value = waarde;
    veld.addEventListener('change', () => bijWijziging(veld.value));
    return veldL(label, veld);
  };

  const groepL = (naam, ...kinderen) => maak('div', { class: 'pr-lint-groep', role: 'group', 'aria-label': naam }, maak('div', { class: 'pr-lint-rij' }, ...kinderen.filter(Boolean)), maak('span', { class: 'pr-lint-naam' }, naam));

  const kloon = (voorwerp) => JSON.parse(JSON.stringify(voorwerp));

  const tekenFrames = () => {
    if (!lagenEl) return;
    lagenEl.replaceChildren();
    dia().objecten.forEach((voorwerp) => {
      if (!voorwerp.animatie || !voorwerp.animatie.stap) return;
      const badge = maak('span', { class: 'pr-badge', title: 'Verschijnt bij deze klik' }, String(voorwerp.animatie.stap));
      badge.style.left = `${voorwerp.x - 18}px`;
      badge.style.top = `${voorwerp.y - 18}px`;
      lagenEl.append(badge);
    });
    const lijst = gekozenObjecten();
    if (!lijst.length) return;
    const bouwFrame = (box, rot, grepen, draai) => {
      const frame = maak('div', { class: 'pr-sel' });
      frame.style.left = `${box.x}px`;
      frame.style.top = `${box.y}px`;
      frame.style.width = `${box.w}px`;
      frame.style.height = `${box.h}px`;
      if (rot) frame.style.transform = `rotate(${rot}deg)`;
      ['n', 'e', 's', 'w'].forEach((kant) => frame.append(maak('div', { class: `pr-rand pr-rand-${kant}`, 'data-greep': 'verplaats' })));
      grepen.forEach((greep) => frame.append(maak('div', { class: `pr-greep pr-greep-${greep}`, 'data-greep': greep })));
      if (draai) frame.append(maak('div', { class: 'pr-draai', 'data-greep': 'draai' }));
      return frame;
    };
    const alle = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    if (lijst.length === 1) {
      const voorwerp = lijst[0];
      const grepen = voorwerp.type === 'vorm' && voorwerp.vorm === 'lijn' ? ['e', 'w'] : alle;
      const frame = bouwFrame(voorwerp, voorwerp.rot, grepen, true);
      if (bewerktId === voorwerp.id || bewerktCel) frame.classList.add('pr-sel-tekst');
      lagenEl.append(frame);
    } else {
      lijst.forEach((voorwerp) => {
        const dun = maak('div', { class: 'pr-sel pr-sel-dun' });
        dun.style.left = `${voorwerp.x}px`;
        dun.style.top = `${voorwerp.y}px`;
        dun.style.width = `${voorwerp.w}px`;
        dun.style.height = `${voorwerp.h}px`;
        if (voorwerp.rot) dun.style.transform = `rotate(${voorwerp.rot}deg)`;
        lagenEl.append(dun);
      });
      lagenEl.append(bouwFrame(M.omlijning(lijst), 0, alle, false));
    }
  };

  const kies = (ids, bouwOpnieuw = true) => {
    gekozen = ids;
    if (ids.length) paneelTab = 'object';
    tekenFrames();
    if (bouwOpnieuw) {
      bouwPaneel();
      bouwLint();
    }
  };

  const naarStage = (gebeurtenis) => {
    const vak = stageEl.getBoundingClientRect();
    return { x: (gebeurtenis.clientX - vak.left) / schaal(), y: (gebeurtenis.clientY - vak.top) / schaal() };
  };

  const plaatsCaret = (tekst, x, y) => {
    let bereik = null;
    if (document.caretPositionFromPoint) {
      const positie = document.caretPositionFromPoint(x, y);
      if (positie) {
        bereik = document.createRange();
        bereik.setStart(positie.offsetNode, positie.offset);
      }
    } else if (document.caretRangeFromPoint) {
      bereik = document.caretRangeFromPoint(x, y);
    }
    if (!bereik || !tekst.contains(bereik.startContainer)) {
      bereik = document.createRange();
      bereik.selectNodeContents(tekst);
      bereik.collapse(false);
    }
    bereik.collapse(true);
    const selectie = window.getSelection();
    selectie.removeAllRanges();
    selectie.addRange(bereik);
  };

  const startTekstBewerken = (voorwerp, punt, alles = false) => {
    const knoop = knoopVan(voorwerp.id);
    const tekst = knoop && knoop.querySelector('.pr-t-tekst');
    if (!tekst) return;
    bewerktId = voorwerp.id;
    tekst.contentEditable = 'true';
    tekst.spellcheck = true;
    tekst.lang = 'nl';
    knoop.classList.add('pr-bewerkt');
    tekst.focus();
    if (alles) {
      const bereik = document.createRange();
      bereik.selectNodeContents(tekst);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(bereik);
    } else {
      plaatsCaret(tekst, punt ? punt.x : 0, punt ? punt.y : 0);
    }
    tekenFrames();
  };

  const celVan = (voorwerp) => {
    const bron = actieveCel && actieveCel.id === voorwerp.id ? actieveCel : { rij: 0, kolom: 0 };
    const rij = Math.min(bron.rij, voorwerp.rijen.length - 1);
    const kolom = Math.min(bron.kolom, voorwerp.rijen[0].length - 1);
    const deel = M.TABEL.deelOp(voorwerp, rij, kolom);
    return deel ? { rij: deel.r, kolom: deel.k } : { rij, kolom };
  };

  const markeerCel = () => {
    if (!stageEl) return;
    stageEl.querySelectorAll('.pr-cel-actief').forEach((knoop) => knoop.classList.remove('pr-cel-actief'));
    const voorwerp = enkel();
    if (!voorwerp || voorwerp.type !== 'tabel' || lintTab !== 'tabelindeling') return;
    const knoop = knoopVan(voorwerp.id);
    const plek = celVan(voorwerp);
    const cel = knoop && knoop.querySelector(`[data-rij="${plek.rij}"][data-kolom="${plek.kolom}"]`);
    if (cel) cel.classList.add('pr-cel-actief');
  };

  const startCelBewerken = (cel) => {
    const eigenaar = cel.closest('.pr-obj');
    if (eigenaar) actieveCel = { id: eigenaar.dataset.id, rij: Number(cel.dataset.rij), kolom: Number(cel.dataset.kolom) };
    bewerktCel = cel;
    cel.contentEditable = 'plaintext-only';
    if (cel.contentEditable !== 'plaintext-only') cel.contentEditable = 'true';
    cel.focus();
    const bereik = document.createRange();
    bereik.selectNodeContents(cel);
    bereik.collapse(false);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(bereik);
  };

  const stopBewerken = () => {
    if (bewerktCel) {
      const cel = bewerktCel;
      bewerktCel = null;
      cel.removeAttribute('contenteditable');
    }
    if (!bewerktId) return;
    const id = bewerktId;
    bewerktId = null;
    const voorwerp = vind(id);
    const knoop = knoopVan(id);
    if (knoop) {
      const tekst = knoop.querySelector('.pr-t-tekst');
      if (tekst) tekst.removeAttribute('contenteditable');
      knoop.classList.remove('pr-bewerkt');
    }
    if (voorwerp && voorwerp.type === 'tekst' && !M.tekstVan(voorwerp.html)) {
      dia().objecten.splice(dia().objecten.indexOf(voorwerp), 1);
      gekozen = gekozen.filter((andere) => andere !== id);
      herteken();
      return;
    }
    tekenFrames();
    bouwPaneel();
  };

  const leesTekst = () => {
    if (!bewerktId) return;
    const voorwerp = vind(bewerktId);
    const knoop = knoopVan(bewerktId);
    const tekst = knoop && knoop.querySelector('.pr-t-tekst');
    if (!voorwerp || !tekst) return;
    voorwerp.html = M.schoon(tekst.innerHTML);
    const nodig = Math.ceil(tekst.offsetHeight);
    if (nodig > voorwerp.h) {
      voorwerp.h = nodig;
      zetBox(voorwerp);
      tekenFrames();
    }
    wijzigd();
    verversMiniatuur();
  };

  const bijInvoer = (gebeurtenis) => {
    if (bewerktId && gebeurtenis.target.closest('.pr-t-tekst')) {
      leesTekst();
      return;
    }
    if (bewerktCel) {
      const tabel = bewerktCel.closest('.pr-obj');
      const voorwerp = tabel && vind(tabel.dataset.id);
      if (!voorwerp) return;
      voorwerp.rijen[Number(bewerktCel.dataset.rij)][Number(bewerktCel.dataset.kolom)] = bewerktCel.textContent;
      const nodig = Math.ceil(tabel.querySelector('.pr-tabel').offsetHeight);
      if (nodig > voorwerp.h) {
        voorwerp.h = nodig;
        zetBox(voorwerp);
        tekenFrames();
      }
      wijzigd();
      verversMiniatuur();
    }
  };

  const bijFocusUit = (gebeurtenis) => {
    if (!(bewerktId || bewerktCel)) return;
    const doel = gebeurtenis.relatedTarget;
    if (doel && doel.closest && (doel.closest('.pr-t-tekst') || doel.closest('.pr-tabel td, .pr-tabel th') || doel.closest('.pr-ed-lint, .pr-ed-paneel'))) return;
    stopBewerken();
  };

  const bijToetsInTekst = (gebeurtenis) => {
    if (!(bewerktId || bewerktCel)) return;
    if (gebeurtenis.key === 'Escape') {
      gebeurtenis.preventDefault();
      gebeurtenis.stopPropagation();
      const actief = document.activeElement;
      if (actief && actief.blur) actief.blur();
      stopBewerken();
    } else if (gebeurtenis.key === 'Enter' && bewerktCel) {
      gebeurtenis.preventDefault();
      bewerktCel.blur();
    } else if (gebeurtenis.key === 'Tab' && bewerktId) {
      gebeurtenis.preventDefault();
      const voorwerp = vind(bewerktId);
      if (voorwerp && voorwerp.opsomming) {
        document.execCommand(gebeurtenis.shiftKey ? 'outdent' : 'indent');
        leesTekst();
      }
    } else if ((gebeurtenis.metaKey || gebeurtenis.ctrlKey) && !gebeurtenis.altKey && !gebeurtenis.shiftKey && bewerktId && ['b', 'i', 'u'].includes(gebeurtenis.key.toLowerCase())) {
      gebeurtenis.preventDefault();
      gebeurtenis.stopPropagation();
      opmaakInTekst({ b: 'bold', i: 'italic', u: 'underline' }[gebeurtenis.key.toLowerCase()]);
      bouwLint();
    } else if ((gebeurtenis.metaKey || gebeurtenis.ctrlKey) && bewerktId && [']', '[', '>', '<'].includes(gebeurtenis.key)) {
      gebeurtenis.preventDefault();
      groterKleiner(gebeurtenis.key === ']' || gebeurtenis.key === '>' ? 1.1 : 0.9);
    } else if ((gebeurtenis.metaKey || gebeurtenis.ctrlKey) && bewerktId && ['e', 'l', 'r'].includes(gebeurtenis.key.toLowerCase()) && !gebeurtenis.shiftKey && !gebeurtenis.altKey) {
      gebeurtenis.preventDefault();
      const voorwerp = vind(bewerktId);
      const richting = { e: 'midden', l: 'links', r: 'rechts' }[gebeurtenis.key.toLowerCase()];
      if (voorwerp) {
        voorwerp.uitlijn = richting;
        const knoop = knoopVan(voorwerp.id);
        if (knoop) PresentatieStage.zetTekstStijl(knoop.querySelector('.pr-inh'), voorwerp);
        wijzigd();
        bouwLint();
      }
    }
  };

  const plakAfbeelding = async (bestand) => {
    try {
      meld('Afbeelding wordt geüpload…');
      const bron = await PresentatieMedia.uploadBestand(bestand.name ? bestand : new File([bestand], 'geplakt.png', { type: bestand.type }), 'beeld');
      const { breed, hoog } = await PresentatieMedia.afmetingen('beeld', bron);
      const factor = Math.min(1200 / breed, 700 / hoog);
      const w = Math.round(breed * factor);
      const h = Math.round(hoog * factor);
      const plek = midden(w, h);
      voegToe(M.nieuwBeeld(dia(), plek.x, plek.y, w, h, bron));
      meld('Afbeelding geplakt.');
    } catch (fout) {
      meld(fout && fout.message ? fout.message : 'Plakken lukt niet.', true);
    }
  };

  const bijPlakkenOpDia = (gebeurtenis) => {
    if (!open || !api().staat.bewerken || bewerktId || bewerktCel) return;
    const doel = gebeurtenis.target;
    if (doel && doel.closest && doel.closest('input, textarea, select, [contenteditable="true"]')) return;
    const bestanden = [...((gebeurtenis.clipboardData && gebeurtenis.clipboardData.files) || [])].filter((bestand) => bestand.type.startsWith('image/'));
    if (bestanden.length) {
      gebeurtenis.preventDefault();
      plakAfbeelding(bestanden[0]);
    } else if (focusPlek === 'dia' && diaKlem) {
      gebeurtenis.preventDefault();
      plakDias();
    } else if (klem) {
      gebeurtenis.preventDefault();
      plakKlem();
    }
  };

  document.addEventListener('paste', bijPlakkenOpDia);

  const bijPlakken = (gebeurtenis) => {
    if (!(bewerktId || bewerktCel)) return;
    gebeurtenis.preventDefault();
    const tekst = (gebeurtenis.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, tekst);
  };

  const beginSessie = (soort, gebeurtenis, extra = {}) => {
    const lijst = gekozenObjecten();
    sessie = {
      soort,
      start: naarStage(gebeurtenis),
      client: { x: gebeurtenis.clientX, y: gebeurtenis.clientY },
      bewogen: false,
      origineel: lijst.map((voorwerp) => ({ voorwerp, x: voorwerp.x, y: voorwerp.y, w: voorwerp.w, h: voorwerp.h, rot: voorwerp.rot || 0, grootte: voorwerp.grootte })),
      ...extra,
    };
    document.addEventListener('pointermove', beweeg);
    document.addEventListener('pointerup', eind, { once: true });
    document.addEventListener('pointercancel', eind, { once: true });
  };

  const lijnKandidaten = () => {
    const uit = { x: [0, M.BREED / 2, M.BREED], y: [0, M.HOOG / 2, M.HOOG] };
    dia().objecten.forEach((voorwerp) => {
      if (gekozen.includes(voorwerp.id) || voorwerp.rot) return;
      uit.x.push(voorwerp.x, voorwerp.x + voorwerp.w / 2, voorwerp.x + voorwerp.w);
      uit.y.push(voorwerp.y, voorwerp.y + voorwerp.h / 2, voorwerp.y + voorwerp.h);
    });
    return uit;
  };

  const dichtstbij = (waarden, kandidaten, drempel) => {
    let beste = null;
    waarden.forEach((waarde) => {
      kandidaten.forEach((kandidaat) => {
        const afstand = kandidaat - waarde;
        if (Math.abs(afstand) <= drempel && (beste === null || Math.abs(afstand) < Math.abs(beste.afstand))) beste = { afstand, lijn: kandidaat };
      });
    });
    return beste;
  };

  const gelijkeAfstand = (doos, as, drempel) => {
    const [pos, maat, dwars, dwarsMaat] = as === 'x' ? ['x', 'w', 'y', 'h'] : ['y', 'h', 'x', 'w'];
    const buren = dia().objecten.filter((voorwerp) => !gekozen.includes(voorwerp.id) && !voorwerp.rot && voorwerp[dwars] < doos[dwars] + doos[dwarsMaat] && voorwerp[dwars] + voorwerp[dwarsMaat] > doos[dwars]);
    const voor = buren.filter((voorwerp) => voorwerp[pos] + voorwerp[maat] <= doos[pos]).sort((eerste, tweede) => tweede[pos] + tweede[maat] - (eerste[pos] + eerste[maat]))[0];
    const na = buren.filter((voorwerp) => voorwerp[pos] >= doos[pos] + doos[maat]).sort((eerste, tweede) => eerste[pos] - tweede[pos])[0];
    if (!voor || !na) return null;
    const links = doos[pos] - (voor[pos] + voor[maat]);
    const rechts = na[pos] - (doos[pos] + doos[maat]);
    const verschil = (rechts - links) / 2;
    if (Math.abs(verschil) > drempel) return null;
    const midden = doos[dwars] + doos[dwarsMaat] / 2;
    return { verschuif: verschil, spaties: [{ van: voor[pos] + voor[maat], tot: doos[pos] + verschil, midden }, { van: doos[pos] + doos[maat] + verschil, tot: na[pos], midden }] };
  };

  const snapVerplaatsing = (doos, uitgezet) => {
    sessie.lijnen = [];
    if (!hulplijnen || uitgezet) return { dx: 0, dy: 0 };
    const drempel = 7 / schaal();
    const kandidaten = lijnKandidaten();
    const resultaat = { dx: 0, dy: 0 };
    const sx = dichtstbij([doos.x, doos.x + doos.w / 2, doos.x + doos.w], kandidaten.x, drempel);
    const sy = dichtstbij([doos.y, doos.y + doos.h / 2, doos.y + doos.h], kandidaten.y, drempel);
    if (sx) {
      resultaat.dx = sx.afstand;
      sessie.lijnen.push({ soort: 'v', pos: sx.lijn });
    }
    if (sy) {
      resultaat.dy = sy.afstand;
      sessie.lijnen.push({ soort: 'h', pos: sy.lijn });
    }
    if (!sx) {
      const gelijk = gelijkeAfstand(doos, 'x', drempel);
      if (gelijk) {
        resultaat.dx = gelijk.verschuif;
        gelijk.spaties.forEach((spatie) => sessie.lijnen.push({ soort: 'sx', van: spatie.van, tot: spatie.tot, pos: spatie.midden }));
      }
    }
    if (!sy) {
      const gelijk = gelijkeAfstand(doos, 'y', drempel);
      if (gelijk) {
        resultaat.dy = gelijk.verschuif;
        gelijk.spaties.forEach((spatie) => sessie.lijnen.push({ soort: 'sy', van: spatie.van, tot: spatie.tot, pos: spatie.midden }));
      }
    }
    return resultaat;
  };

  const tekenLijnen = () => {
    if (!lagenEl || !sessie || !sessie.lijnen) return;
    sessie.lijnen.forEach((lijn) => {
      const streep = maak('div', { class: `pr-hulplijn pr-hulplijn-${lijn.soort}` });
      if (lijn.soort === 'v') {
        streep.style.left = `${lijn.pos}px`;
      } else if (lijn.soort === 'h') {
        streep.style.top = `${lijn.pos}px`;
      } else if (lijn.soort === 'sx') {
        streep.style.left = `${lijn.van}px`;
        streep.style.width = `${Math.max(0, lijn.tot - lijn.van)}px`;
        streep.style.top = `${lijn.pos}px`;
      } else {
        streep.style.top = `${lijn.van}px`;
        streep.style.height = `${Math.max(0, lijn.tot - lijn.van)}px`;
        streep.style.left = `${lijn.pos}px`;
      }
      lagenEl.append(streep);
    });
  };

  const verplaatsen = (punt, gebeurtenis) => {
    let dx = punt.x - sessie.start.x;
    let dy = punt.y - sessie.start.y;
    if (gebeurtenis.shiftKey) {
      if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    if (!sessie.doos0) sessie.doos0 = M.omlijning(sessie.origineel.map((deel) => ({ x: deel.x, y: deel.y, w: deel.w, h: deel.h })));
    const snap = snapVerplaatsing({ x: sessie.doos0.x + dx, y: sessie.doos0.y + dy, w: sessie.doos0.w, h: sessie.doos0.h }, gebeurtenis.altKey);
    if (!gebeurtenis.shiftKey || dx !== 0) dx += snap.dx;
    if (!gebeurtenis.shiftKey || dy !== 0) dy += snap.dy;
    sessie.origineel.forEach((deel) => {
      deel.voorwerp.x = Math.round(deel.x + dx);
      deel.voorwerp.y = Math.round(deel.y + dy);
      zetBox(deel.voorwerp);
    });
  };

  const draaien = (punt, gebeurtenis) => {
    const deel = sessie.origineel[0];
    const middenX = deel.x + deel.w / 2;
    const middenY = deel.y + deel.h / 2;
    let hoek = (Math.atan2(punt.y - middenY, punt.x - middenX) * 180) / Math.PI + 90;
    if (gebeurtenis.shiftKey) hoek = Math.round(hoek / 15) * 15;
    hoek = (((hoek % 360) + 540) % 360) - 180;
    deel.voorwerp.rot = Math.round(hoek * 10) / 10;
    zetBox(deel.voorwerp);
  };

  const schalenEnkel = (punt, gebeurtenis, hx, hy) => {
    const deel = sessie.origineel[0];
    const voorwerp = deel.voorwerp;
    const dx = punt.x - sessie.start.x;
    const dy = punt.y - sessie.start.y;
    const hoek = (deel.rot * Math.PI) / 180;
    const lokaalX = dx * Math.cos(hoek) + dy * Math.sin(hoek);
    const lokaalY = -dx * Math.sin(hoek) + dy * Math.cos(hoek);
    let nieuwB = deel.w + hx * lokaalX;
    let nieuwH = deel.h + hy * lokaalY;
    const verhoudingBehouden = voorwerp.type === 'beeld' || voorwerp.type === 'film';
    if (hx && hy && verhoudingBehouden !== gebeurtenis.shiftKey) {
      const verhouding = deel.w / deel.h;
      if (Math.abs(nieuwB / deel.w) >= Math.abs(nieuwH / deel.h)) nieuwH = nieuwB / verhouding;
      else nieuwB = nieuwH * verhouding;
    }
    if (hulplijnen && !gebeurtenis.altKey && !deel.rot && !(hx && hy && verhoudingBehouden !== gebeurtenis.shiftKey)) {
      const kandidaten = lijnKandidaten();
      const drempel = 7 / schaal();
      sessie.lijnen = [];
      if (hx) {
        const rand = hx === 1 ? deel.x + nieuwB : deel.x + deel.w - nieuwB;
        const gevonden = dichtstbij([rand], kandidaten.x, drempel);
        if (gevonden) {
          nieuwB += hx * gevonden.afstand;
          sessie.lijnen.push({ soort: 'v', pos: gevonden.lijn });
        }
      }
      if (hy) {
        const rand = hy === 1 ? deel.y + nieuwH : deel.y + deel.h - nieuwH;
        const gevonden = dichtstbij([rand], kandidaten.y, drempel);
        if (gevonden) {
          nieuwH += hy * gevonden.afstand;
          sessie.lijnen.push({ soort: 'h', pos: gevonden.lijn });
        }
      }
    }
    nieuwB = Math.max(20, nieuwB);
    nieuwH = Math.max(voorwerp.type === 'vorm' && voorwerp.vorm === 'lijn' ? 4 : 20, nieuwH);
    const verschuifX = (hx * (nieuwB - deel.w)) / 2;
    const verschuifY = (hy * (nieuwH - deel.h)) / 2;
    const middenX = deel.x + deel.w / 2 + verschuifX * Math.cos(hoek) - verschuifY * Math.sin(hoek);
    const middenY = deel.y + deel.h / 2 + verschuifX * Math.sin(hoek) + verschuifY * Math.cos(hoek);
    voorwerp.w = Math.round(nieuwB);
    voorwerp.h = Math.round(nieuwH);
    voorwerp.x = Math.round(middenX - voorwerp.w / 2);
    voorwerp.y = Math.round(middenY - voorwerp.h / 2);
    zetBox(voorwerp);
    if (voorwerp.type === 'vorm' || voorwerp.type === 'tabel') verversObject(voorwerp);
  };

  const schalenMeer = (punt, hx, hy) => {
    const doos = sessie.doos;
    const dx = punt.x - sessie.start.x;
    const dy = punt.y - sessie.start.y;
    const schaalX = Math.max(0.1, (doos.w + hx * dx) / doos.w);
    const schaalY = Math.max(0.1, (doos.h + hy * dy) / doos.h);
    const ankerX = hx === -1 ? doos.x + doos.w : doos.x;
    const ankerY = hy === -1 ? doos.y + doos.h : doos.y;
    const letter = hx && hy ? (schaalX + schaalY) / 2 : hx ? schaalX : schaalY;
    sessie.origineel.forEach((deel) => {
      const voorwerp = deel.voorwerp;
      voorwerp.x = Math.round(ankerX + (deel.x - ankerX) * (hx ? schaalX : 1));
      voorwerp.y = Math.round(ankerY + (deel.y - ankerY) * (hy ? schaalY : 1));
      voorwerp.w = Math.max(20, Math.round(deel.w * (hx ? schaalX : 1)));
      voorwerp.h = Math.max(20, Math.round(deel.h * (hy ? schaalY : 1)));
      if (deel.grootte) voorwerp.grootte = Math.max(8, Math.round(deel.grootte * letter));
      zetBox(voorwerp);
      verversObject(voorwerp);
    });
  };

  const schalen = (punt, gebeurtenis) => {
    const greep = sessie.greep;
    const hx = greep.includes('e') ? 1 : greep.includes('w') ? -1 : 0;
    const hy = greep.includes('s') ? 1 : greep.includes('n') ? -1 : 0;
    if (sessie.origineel.length === 1) schalenEnkel(punt, gebeurtenis, hx, hy);
    else schalenMeer(punt, hx, hy);
  };

  const lasso = (punt) => {
    if (!sessie.vak) sessie.vak = maak('div', { class: 'pr-lasso' });
    if (!sessie.vak.isConnected) lagenEl.append(sessie.vak);
    sessie.vak.style.left = `${Math.min(sessie.start.x, punt.x)}px`;
    sessie.vak.style.top = `${Math.min(sessie.start.y, punt.y)}px`;
    sessie.vak.style.width = `${Math.abs(punt.x - sessie.start.x)}px`;
    sessie.vak.style.height = `${Math.abs(punt.y - sessie.start.y)}px`;
  };

  const beweeg = (gebeurtenis) => {
    if (!sessie) return;
    if (!sessie.bewogen) {
      if (Math.hypot(gebeurtenis.clientX - sessie.client.x, gebeurtenis.clientY - sessie.client.y) < 4) return;
      sessie.bewogen = true;
    }
    const punt = naarStage(gebeurtenis);
    if (sessie.soort === 'verplaats') verplaatsen(punt, gebeurtenis);
    else if (sessie.soort === 'draai') draaien(punt, gebeurtenis);
    else if (sessie.soort === 'schaal') schalen(punt, gebeurtenis);
    else lasso(punt);
    if (sessie.soort !== 'lasso') tekenFrames();
    tekenLijnen();
  };

  const klikZonderSleep = (huidigeSessie, gebeurtenis) => {
    const voorwerp = huidigeSessie.voorwerp;
    if (!voorwerp || !enkel() || enkel().id !== voorwerp.id) return;
    if (voorwerp.type === 'tekst') {
      startTekstBewerken(voorwerp, { x: gebeurtenis.clientX, y: gebeurtenis.clientY });
    } else if (voorwerp.type === 'tabel') {
      const cel = huidigeSessie.doel && huidigeSessie.doel.closest ? huidigeSessie.doel.closest('td, th') : null;
      if (cel) startCelBewerken(cel);
    }
  };

  const eind = (gebeurtenis) => {
    document.removeEventListener('pointermove', beweeg);
    const huidigeSessie = sessie;
    sessie = null;
    if (!huidigeSessie) return;
    if (huidigeSessie.soort === 'lasso') {
      if (huidigeSessie.vak) huidigeSessie.vak.remove();
      if (!huidigeSessie.bewogen) {
        if (!huidigeSessie.shift) kies([]);
        return;
      }
      const punt = naarStage(gebeurtenis);
      const links = Math.min(huidigeSessie.start.x, punt.x);
      const boven = Math.min(huidigeSessie.start.y, punt.y);
      const rechts = Math.max(huidigeSessie.start.x, punt.x);
      const onder = Math.max(huidigeSessie.start.y, punt.y);
      const geraakt = dia().objecten.filter((voorwerp) => voorwerp.x < rechts && voorwerp.x + voorwerp.w > links && voorwerp.y < onder && voorwerp.y + voorwerp.h > boven).map((voorwerp) => voorwerp.id);
      kies(metGroep(huidigeSessie.shift ? [...new Set([...gekozen, ...geraakt])] : geraakt));
      return;
    }
    if (!huidigeSessie.bewogen) {
      if (huidigeSessie.klik) klikZonderSleep(huidigeSessie, gebeurtenis);
      return;
    }
    tekenFrames();
    wijzigd();
    bouwPaneel();
    verversMiniatuur();
  };

  const begin = (gebeurtenis) => {
    if (gebeurtenis.button !== 0) return;
    if (gebeurtenis.target.closest('[contenteditable]')) return;
    const greep = gebeurtenis.target.closest('[data-greep]');
    const knoop = gebeurtenis.target.closest('.pr-obj');
    gebeurtenis.preventDefault();
    if (greep && greep.dataset.greep === 'draai') {
      beginSessie('draai', gebeurtenis);
      return;
    }
    if (greep && greep.dataset.greep !== 'verplaats') {
      beginSessie('schaal', gebeurtenis, { greep: greep.dataset.greep, doos: gekozenObjecten().length > 1 ? M.omlijning(gekozenObjecten()) : null });
      return;
    }
    if (greep) {
      beginSessie('verplaats', gebeurtenis, { klik: false });
      return;
    }
    stopBewerken();
    focusPlek = 'object';
    if (knoop) {
      const voorwerp = vind(knoop.dataset.id);
      if (!voorwerp) return;
      if (gebeurtenis.shiftKey) {
        const ids = metGroep([voorwerp.id]);
        const alGekozen = ids.every((id) => gekozen.includes(id));
        kies(alGekozen ? gekozen.filter((id) => !ids.includes(id)) : [...new Set([...gekozen, ...ids])]);
        return;
      }
      if (kwast) {
        plakOpmaak(gekozenObjecten().length > 1 && gekozen.includes(voorwerp.id) ? gekozenObjecten() : [voorwerp]);
        return;
      }
      if (!gekozen.includes(voorwerp.id)) kies(metGroep([voorwerp.id]));
      beginSessie('verplaats', gebeurtenis, { klik: true, voorwerp, doel: gebeurtenis.target });
      return;
    }
    beginSessie('lasso', gebeurtenis, { shift: gebeurtenis.shiftKey });
  };

  const dubbelKlik = (gebeurtenis) => {
    const knoop = gebeurtenis.target.closest('.pr-obj');
    const voorwerp = knoop && vind(knoop.dataset.id);
    if (voorwerp && voorwerp.type === 'tekst' && !bewerktId) startTekstBewerken(voorwerp, { x: gebeurtenis.clientX, y: gebeurtenis.clientY });
  };

  const verwijderGekozen = () => {
    if (!gekozen.length) return;
    dia().objecten = dia().objecten.filter((voorwerp) => !gekozen.includes(voorwerp.id));
    gekozen = [];
    herteken();
  };

  const plakObjecten = (bron, verschuiving) => {
    const geschikt = bron.filter((voorwerp) => voorwerp.type !== 'timer' && voorwerp.type !== 'simulatie');
    if (!geschikt.length) return false;
    const groepen = {};
    const nieuwe = [];
    const tijdelijk = () => ({ objecten: [...dia().objecten, ...nieuwe] });
    geschikt.forEach((voorwerp) => {
      const copie = kloon(voorwerp);
      copie.x += verschuiving;
      copie.y += verschuiving;
      if (copie.groep) {
        if (!groepen[copie.groep]) {
          const ander = { objecten: [...tijdelijk().objecten, ...Object.values(groepen).map((groep) => ({ groep }))] };
          groepen[copie.groep] = M.volgendId(ander, 'g');
        }
        copie.groep = groepen[copie.groep];
      }
      copie.id = M.volgendId(tijdelijk());
      nieuwe.push(copie);
    });
    dia().objecten.push(...nieuwe);
    gekozen = nieuwe.map((voorwerp) => voorwerp.id);
    herteken();
    return true;
  };

  const dupliceer = () => {
    plakObjecten(gekozenObjecten(), 40);
  };

  const kopieerObjecten = (knippen = false) => {
    const bron = gekozenObjecten().filter((voorwerp) => voorwerp.type !== 'timer' && voorwerp.type !== 'simulatie');
    if (!bron.length) return false;
    klem = { objecten: bron.map(kloon), sleutel: `${gegevensVan().id}|${api().staat.dia}` };
    klemTeller = 0;
    if (knippen) verwijderGekozen();
    meld(knippen ? 'Geknipt. Plak met Ctrl of Cmd + V.' : 'Gekopieerd. Plak met Ctrl of Cmd + V.');
    return true;
  };

  const plakKlem = () => {
    if (!klem) return false;
    const zelfde = klem.sleutel === `${gegevensVan().id}|${api().staat.dia}`;
    klemTeller += 1;
    return plakObjecten(klem.objecten, zelfde ? 40 * klemTeller : 0);
  };

  const OPMAAKSLEUTELS = {
    tekst: ['grootte', 'kleur', 'font', 'vet', 'uitlijn', 'verticaal', 'regelafstand', 'hoofdletters', 'teken', 'dekking', 'schaduw'],
    tabel: ['grootte', 'kleur', 'font', 'lijnkleur', 'dekking', 'schaduw'],
    knop: ['grootte', 'kleur', 'vulling', 'dekking', 'schaduw'],
    vorm: ['vulling', 'vulling2', 'dekking', 'rand', 'randdikte', 'afronding', 'schaduw'],
    beeld: ['dekking', 'schaduw', 'rand', 'randdikte', 'masker'],
    film: ['dekking', 'schaduw'],
    grafiek: ['grootte', 'kleur', 'font', 'dekking', 'schaduw'],
  };

  const kopieerOpmaak = () => {
    const voorwerp = enkel();
    const sleutels = voorwerp && OPMAAKSLEUTELS[voorwerp.type];
    if (!sleutels) return;
    const stijl = {};
    sleutels.forEach((sleutel) => {
      stijl[sleutel] = voorwerp[sleutel];
    });
    kwast = { stijl };
    if (vlakEl) vlakEl.classList.add('pr-kwast');
    meld('Opmaak gekopieerd. Klik op het object waar je de opmaak op wilt zetten.');
    bouwLint();
  };

  const stopKwast = () => {
    kwast = null;
    if (vlakEl) vlakEl.classList.remove('pr-kwast');
  };

  const plakOpmaak = (doelen) => {
    if (!kwast) return;
    doelen.forEach((voorwerp) => {
      (OPMAAKSLEUTELS[voorwerp.type] || []).forEach((sleutel) => {
        if (!(sleutel in kwast.stijl)) return;
        if (kwast.stijl[sleutel] === undefined) delete voorwerp[sleutel];
        else voorwerp[sleutel] = kwast.stijl[sleutel];
      });
    });
    stopKwast();
    herteken();
  };

  const rangschik = (soort) => {
    const lijst = dia().objecten;
    const geselecteerd = new Set(gekozen);
    if (!geselecteerd.size) return;
    if (soort === 'vooraan' || soort === 'achteraan') {
      const kern = lijst.filter((voorwerp) => geselecteerd.has(voorwerp.id));
      const rest = lijst.filter((voorwerp) => !geselecteerd.has(voorwerp.id));
      dia().objecten = soort === 'vooraan' ? [...rest, ...kern] : [...kern, ...rest];
    } else if (soort === 'voren') {
      for (let positie = lijst.length - 2; positie >= 0; positie -= 1) {
        if (geselecteerd.has(lijst[positie].id) && !geselecteerd.has(lijst[positie + 1].id)) [lijst[positie], lijst[positie + 1]] = [lijst[positie + 1], lijst[positie]];
      }
    } else {
      for (let positie = 1; positie < lijst.length; positie += 1) {
        if (geselecteerd.has(lijst[positie].id) && !geselecteerd.has(lijst[positie - 1].id)) [lijst[positie], lijst[positie - 1]] = [lijst[positie - 1], lijst[positie]];
      }
    }
    herteken();
  };

  const groepeer = () => {
    const lijst = gekozenObjecten();
    if (lijst.length < 2) return;
    const id = M.volgendId(dia(), 'g');
    lijst.forEach((voorwerp) => {
      voorwerp.groep = id;
    });
    herteken();
  };

  const losmaken = () => {
    gekozenObjecten().forEach((voorwerp) => {
      delete voorwerp.groep;
    });
    herteken();
  };

  const uitlijnen = (richting) => {
    const lijst = gekozenObjecten();
    if (!lijst.length) return;
    const doos = lijst.length === 1 ? { x: 0, y: 0, w: M.BREED, h: M.HOOG } : M.omlijning(lijst);
    lijst.forEach((voorwerp) => {
      if (richting === 'links') voorwerp.x = doos.x;
      else if (richting === 'midden') voorwerp.x = Math.round(doos.x + (doos.w - voorwerp.w) / 2);
      else if (richting === 'rechts') voorwerp.x = doos.x + doos.w - voorwerp.w;
      else if (richting === 'boven') voorwerp.y = doos.y;
      else if (richting === 'midden-v') voorwerp.y = Math.round(doos.y + (doos.h - voorwerp.h) / 2);
      else voorwerp.y = doos.y + doos.h - voorwerp.h;
    });
    herteken();
  };

  const verdeel = (as) => {
    const lijst = gekozenObjecten().slice();
    if (lijst.length < 3) return;
    const [pos, maat] = as === 'h' ? ['x', 'w'] : ['y', 'h'];
    lijst.sort((eerste, tweede) => eerste[pos] - tweede[pos]);
    const eerste = lijst[0];
    const laatste = lijst[lijst.length - 1];
    const totaal = laatste[pos] + laatste[maat] - eerste[pos];
    const gevuld = lijst.reduce((som, voorwerp) => som + voorwerp[maat], 0);
    const tussen = (totaal - gevuld) / (lijst.length - 1);
    let huidig = eerste[pos];
    lijst.forEach((voorwerp) => {
      voorwerp[pos] = Math.round(huidig);
      huidig += voorwerp[maat] + tussen;
    });
    herteken();
  };

  const voegToe = (voorwerp, bewerkMeteen = false) => {
    dia().objecten.push(voorwerp);
    gekozen = [voorwerp.id];
    paneelTab = 'object';
    herteken();
    if (bewerkMeteen) startTekstBewerken(voorwerp, null, true);
  };

  const midden = (breed, hoog) => ({ x: Math.round((M.BREED - breed) / 2), y: Math.round((M.HOOG - hoog) / 2) });

  const voegTekstToe = () => {
    const plek = midden(1000, 160);
    voegToe(M.nieuwTekst(dia(), plek.x, plek.y, 1000, 160, 'Typ hier', {}), true);
  };

  const voegVormToe = (vorm) => {
    const maten = { rechthoek: [520, 300], cirkel: [360, 360], pijl: [560, 140], lijn: [560, 24] };
    const [breed, hoog] = maten[vorm];
    const plek = midden(breed, hoog);
    voegToe(M.nieuwVorm(dia(), vorm, plek.x, plek.y, breed, hoog, vorm === 'rechthoek' ? { afronding: 24 } : vorm === 'lijn' ? { randdikte: 10 } : {}));
  };

  const voegTabelToe = () => {
    const plek = midden(1200, 300);
    voegToe(M.nieuwTabel(dia(), plek.x, plek.y, 1200, 300, [['Kop 1', 'Kop 2', 'Kop 3'], ['Tekst', 'Tekst', 'Tekst'], ['Tekst', 'Tekst', 'Tekst']]));
  };

  const voegGrafiekToe = () => {
    const plek = midden(1100, 640);
    voegToe(M.nieuwGrafiek(dia(), plek.x, plek.y, 1100, 640));
  };

  const grafiekTekst = (reeks) => reeks.map((rij) => `${rij.naam}: ${rij.waarde}`).join('\n');

  const leesGrafiek = (tekst) => {
    const regels = tekst.split('\n').map((regel) => regel.trim()).filter(Boolean);
    const reeks = [];
    for (const regel of regels) {
      const delen = regel.match(/^(.*?)\s*[:;\t]\s*(-?[\d.,]+)$/);
      const waarde = delen ? Number(delen[2].replace(',', '.')) : NaN;
      if (!delen || !delen[1] || !Number.isFinite(waarde)) return { fout: `Deze regel begrijp ik niet: "${regel}". Schrijf bijvoorbeeld: Aarde: 8` };
      reeks.push({ naam: delen[1], waarde });
    }
    if (!reeks.length) return { fout: 'Vul minstens één regel in, bijvoorbeeld: Aarde: 8' };
    if (reeks.length > 12) return { fout: 'Een grafiek kan maximaal 12 regels hebben.' };
    return { reeks };
  };

  const grafiekGegevens = async (voorwerp) => {
    if (!voorwerp) return;
    let tekst = grafiekTekst(voorwerp.reeks || []);
    for (;;) {
      const antwoord = await Dialoog.vraag('Zet elke staaf of taartpunt op een eigen regel: naam, dubbele punt, getal. Bijvoorbeeld "Aarde: 8".', tekst, { titel: 'Gegevens van de grafiek', ok: 'Opslaan', lang: true });
      if (antwoord === null || antwoord === undefined || antwoord === false) return;
      tekst = antwoord;
      const uitkomst = leesGrafiek(antwoord);
      if (uitkomst.fout) {
        await Dialoog.meld(uitkomst.fout, { titel: 'Gegevens van de grafiek' });
        continue;
      }
      voorwerp.reeks = uitkomst.reeks;
      verversObject(voorwerp);
      wijzigd();
      verversMiniatuur();
      bouwLint();
      bouwPaneel();
      return;
    }
  };

  const voegKoppelingToe = async () => {
    if (!bewerktId) return;
    const id = bewerktId;
    const bereik = bewaardeRange ? bewaardeRange.cloneRange() : null;
    const antwoord = await Dialoog.vraag('Naar welk webadres moet de koppeling gaan? Selecteer eerst de woorden in je tekst die je wilt koppelen.', 'https://', { titel: 'Koppeling invoegen', plaatshouder: 'https://…' });
    if (!antwoord) return;
    let adres = antwoord.trim();
    if (!/^https?:\/\//i.test(adres)) adres = `https://${adres}`;
    try {
      const gelezen = new URL(adres);
      if (!gelezen.hostname.includes('.')) throw new Error('geen domein');
    } catch (fout) {
      void fout;
      meld('Dat webadres klopt niet. Probeer bijvoorbeeld https://www.nasa.gov', true);
      return;
    }
    const voorwerp = vind(id);
    if (!voorwerp) return;
    if (bewerktId !== id) startTekstBewerken(voorwerp, null);
    if (bereik) {
      const selectie = window.getSelection();
      selectie.removeAllRanges();
      selectie.addRange(bereik);
      bewaardeRange = bereik;
    }
    opmaakInTekst('createLink', adres);
  };

  const zetKopVoet = (sleutel, waarde) => {
    const aflevering = gegevensVan();
    if (waarde === '' || waarde === false || waarde === undefined) delete aflevering[sleutel];
    else aflevering[sleutel] = waarde;
    herteken();
    bouwLint();
  };

  const voegKnopToe = () => {
    const plek = midden(600, 110);
    voegToe(M.nieuwKnop(dia(), plek.x, plek.y, 600, 110, 'Open de link', 'https://'));
  };

  const voegTimerToe = () => {
    if (!gegevensVan().timer) {
      meld('Zet eerst een timer bij het tabblad Aflevering.', true);
      paneelTab = 'aflevering';
      bouwPaneel();
      return;
    }
    if (dia().objecten.some((voorwerp) => voorwerp.type === 'timer')) {
      meld('Deze dia heeft al een timer.', true);
      return;
    }
    voegToe(M.basis(dia(), 'timer', 1450, 20, 450, 190));
  };

  const voegSimulatieToe = () => {
    if (dia().objecten.some((voorwerp) => voorwerp.type === 'simulatie')) {
      meld('Deze dia heeft al een live simulatie.', true);
      return;
    }
    const plek = midden(640, 130);
    voegToe(M.basis(dia(), 'simulatie', plek.x, plek.y, 640, 130, { pad: nieuweSimulatie, knop: 'Start de live simulatie' }));
  };

  const voegMediaToe = (soort) => {
    PresentatieMedia.kies(soort, async (bron) => {
      const { breed, hoog } = await PresentatieMedia.afmetingen(soort, bron);
      const factor = Math.min(1200 / breed, 700 / hoog);
      const w = Math.round(breed * factor);
      const h = Math.round(hoog * factor);
      const plek = midden(w, h);
      voegToe(soort === 'film' ? M.nieuwFilm(dia(), plek.x, plek.y, w, h, bron, { bediening: true }) : M.nieuwBeeld(dia(), plek.x, plek.y, w, h, bron));
    });
  };

  const wisselMedia = (voorwerp) => {
    PresentatieMedia.kies(voorwerp.type, (bron) => {
      voorwerp.src = bron;
      if (voorwerp.type === 'film') voorwerp.poster = '';
      verversObject(voorwerp);
      wijzigd();
      verversMiniatuur();
    });
  };

  const kaderAanpassen = async (voorwerp) => {
    const { breed, hoog } = await PresentatieMedia.afmetingen(voorwerp.type, voorwerp.src);
    let nieuwH = Math.round((voorwerp.w * hoog) / breed);
    let nieuwB = voorwerp.w;
    if (nieuwH > 1040) {
      nieuwH = 1040;
      nieuwB = Math.round((nieuwH * breed) / hoog);
    }
    voorwerp.w = nieuwB;
    voorwerp.h = nieuwH;
    zetBox(voorwerp);
    tekenFrames();
    wijzigd();
    bouwPaneel();
    verversMiniatuur();
  };

  const doelenVan = (types) => gekozenObjecten().filter((voorwerp) => types.includes(voorwerp.type));

  const zetEigenschap = (sleutel, waarde, types) => {
    const doelen = doelenVan(types);
    if (!doelen.length) return;
    doelen.forEach((voorwerp) => {
      voorwerp[sleutel] = waarde;
      const knoop = knoopVan(voorwerp.id);
      if (voorwerp.type === 'tekst' && knoop) PresentatieStage.zetTekstStijl(knoop.querySelector('.pr-inh'), voorwerp);
      else verversObject(voorwerp);
    });
    wijzigd();
    verversMiniatuur();
  };

  const selectieIsRange = () => {
    const selectie = window.getSelection();
    return Boolean(selectie && selectie.rangeCount && !selectie.isCollapsed);
  };

  const herstelSelectie = (tekst) => {
    tekst.focus();
    const selectie = window.getSelection();
    const binnen = selectie && selectie.rangeCount && tekst.contains(selectie.getRangeAt(0).commonAncestorContainer);
    if (!binnen && bewaardeRange && tekst.contains(bewaardeRange.commonAncestorContainer)) {
      selectie.removeAllRanges();
      selectie.addRange(bewaardeRange);
    }
  };

  const herstelFocus = () => {
    if (!bewerktId) return;
    const knoop = knoopVan(bewerktId);
    const tekst = knoop && knoop.querySelector('.pr-t-tekst');
    if (tekst) herstelSelectie(tekst);
  };

  document.addEventListener('selectionchange', () => {
    if (!bewerktId) return;
    const selectie = window.getSelection();
    if (!selectie || !selectie.rangeCount) return;
    const knoop = knoopVan(bewerktId);
    const tekst = knoop && knoop.querySelector('.pr-t-tekst');
    const bereik = selectie.getRangeAt(0);
    if (tekst && tekst.contains(bereik.commonAncestorContainer)) bewaardeRange = bereik.cloneRange();
  });

  const opmaakInTekst = (opdracht, waarde) => {
    const knoop = knoopVan(bewerktId);
    const tekst = knoop && knoop.querySelector('.pr-t-tekst');
    if (!tekst) return false;
    herstelSelectie(tekst);
    if (!selectieIsRange()) document.execCommand('selectAll');
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(opdracht, false, waarde);
    leesTekst();
    return true;
  };

  const wikkel = (html, tag) => {
    const open_ = `<${tag}>`;
    const dicht = `</${tag}>`;
    if (html.includes(open_)) return html.split(open_).join('').split(dicht).join('');
    return `${open_}${html}${dicht}`;
  };

  const opmaakKnop = (soort) => {
    if (bewerktId && opmaakInTekst(soort)) return;
    const doelen = doelenVan(['tekst']);
    if (!doelen.length) return;
    if (soort === 'bold') {
      const alleVet = doelen.every((voorwerp) => voorwerp.vet);
      zetEigenschap('vet', !alleVet, ['tekst']);
    } else {
      const tag = soort === 'italic' ? 'i' : 'u';
      doelen.forEach((voorwerp) => {
        voorwerp.html = wikkel(voorwerp.html, tag);
        verversObject(voorwerp);
      });
      wijzigd();
      verversMiniatuur();
    }
    bouwLint();
  };

  const MARKERINGEN = [['Geel', '#ffe066'], ['Groen', '#7ff0b0'], ['Roze', '#ff9ec7'], ['Lichtblauw', '#8fd3ff']];

  const markeer = (kleur) => {
    if (!bewerktId) return;
    const doel = vind(bewerktId);
    opmaakInTekst('hiliteColor', kleur || 'transparent');
    opmaakInTekst('foreColor', kleur ? '#1b1445' : ((doel && doel.kleur) || '#ffffff'));
  };

  const OBJECTNAMEN = { tekst: 'Tekst', beeld: 'Afbeelding', film: 'Filmpje', vorm: 'Vorm', tabel: 'Tabel', knop: 'Knop', simulatie: 'Live simulatie', timer: 'Timer', grafiek: 'Grafiek' };

  const objectNaam = (voorwerp) => {
    const basis = OBJECTNAMEN[voorwerp.type] || voorwerp.type;
    const inhoud = voorwerp.type === 'tekst' ? M.tekstVan(voorwerp.html) : voorwerp.type === 'knop' ? voorwerp.tekst : voorwerp.type === 'grafiek' ? voorwerp.titel : '';
    return inhoud ? `${basis}: ${inhoud.length > 28 ? `${inhoud.slice(0, 28)}…` : inhoud}` : basis;
  };

  const tekstKleur = (kleur) => {
    if (bewerktId && opmaakInTekst('foreColor', kleur)) return;
    zetEigenschap('kleur', kleur, TEKSTTYPES);
    bouwLint();
  };

  const wisselOpsomming = () => {
    const doelen = doelenVan(['tekst']);
    if (!doelen.length) return;
    const aan = !doelen.every((voorwerp) => voorwerp.opsomming);
    stopBewerken();
    doelen.forEach((voorwerp) => {
      if (aan === Boolean(voorwerp.opsomming)) return;
      if (aan) {
        const regels = voorwerp.html.split('<br>').map((regel) => regel.trim()).filter(Boolean);
        voorwerp.html = `<ul>${(regels.length ? regels : ['']).map((regel) => `<li>${regel}</li>`).join('')}</ul>`;
        voorwerp.opsomming = true;
      } else {
        voorwerp.html = M.schoon(voorwerp.html.replace(/<\/li>/g, '<br>').replace(/<\/?ul>|<li>/g, ''));
        voorwerp.opsomming = false;
        voorwerp.stapsgewijs = false;
      }
    });
    herteken();
  };

  const zetAnimatie = (wijziging) => {
    const lijst = gekozenObjecten();
    if (!lijst.length) return;
    lijst.forEach((voorwerp) => {
      const nieuw = { soort: 'geen', stap: 0, ...(voorwerp.animatie || {}), ...wijziging };
      if (nieuw.soort === 'geen') nieuw.stap = 0;
      else nieuw.stap = Math.max(1, Math.round(nieuw.stap || 1));
      if (!nieuw.weg || nieuw.weg < 1) delete nieuw.weg;
      if (nieuw.soort === 'geen' && !nieuw.weg) delete voorwerp.animatie;
      else voorwerp.animatie = nieuw;
      if (nieuw.soort === 'geen' && voorwerp.stapsgewijs) voorwerp.stapsgewijs = false;
    });
    wijzigd();
    tekenFrames();
    bouwPaneel();
    bouwLint();
  };

  const stapsgewijsZetten = (voorwerp, aan) => {
    voorwerp.stapsgewijs = aan;
    if (aan && (!voorwerp.animatie || voorwerp.animatie.soort === 'geen')) voorwerp.animatie = { ...(voorwerp.animatie || {}), soort: 'verschijnen', stap: 1 };
    wijzigd();
    tekenFrames();
    bouwPaneel();
  };

  const maakDia = (soort) => {
    const aflevering = gegevensVan();
    const nieuw = M.nieuweDia();
    if (soort === 'titel') nieuw.objecten.splice(1);
    if (soort === 'leeg') nieuw.objecten = [];
    if (aflevering.timer) {
      const titel = nieuw.objecten.find((voorwerp) => voorwerp.vet);
      if (titel) titel.w = 1300;
      nieuw.objecten.push(M.basis(nieuw, 'timer', 1450, 20, 450, 190));
    }
    return nieuw;
  };

  const gekozenDias = () => {
    const aantal = gegevensVan().dias.length;
    const lijst = diaKeuze.filter((positie) => positie >= 0 && positie < aantal);
    return lijst.length > 1 ? [...new Set(lijst)].sort((eerste, tweede) => eerste - tweede) : [api().staat.dia];
  };

  const kopieerDias = (knippen = false) => {
    const posities = gekozenDias();
    const aflevering = gegevensVan();
    diaKlem = posities.map((positie) => M.kopieerDia(aflevering.dias[positie]));
    meld(`${posities.length === 1 ? 'Dia' : `${posities.length} dia’s`} ${knippen ? 'geknipt' : 'gekopieerd'}. Plak met Ctrl of Cmd + V.`);
    if (knippen) verwijderDias(true);
  };

  const plakDias = () => {
    if (!diaKlem || !diaKlem.length) return;
    const aflevering = gegevensVan();
    const posities = gekozenDias();
    const invoegPunt = posities[posities.length - 1] + 1;
    const nieuw = diaKlem.map((item) => M.kopieerDia(item));
    aflevering.dias.splice(invoegPunt, 0, ...nieuw);
    diaKeuze = nieuw.length > 1 ? nieuw.map((item, plek) => invoegPunt + plek) : [];
    api().bewaar(true);
    api().ga(invoegPunt);
  };

  const verwijderDias = async (zonderVraag = false) => {
    const aflevering = gegevensVan();
    const posities = gekozenDias();
    if (aflevering.dias.length - posities.length < 1) {
      await Dialoog.meld('Een aflevering heeft minstens één dia nodig.', { titel: 'Dia verwijderen' });
      return;
    }
    if (!zonderVraag) {
      const tekst = posities.length === 1 ? `Weet je zeker dat je de dia "${aflevering.dias[posities[0]].titel}" wilt verwijderen? Je kunt dit met "Ongedaan maken" terugdraaien.` : `Weet je zeker dat je deze ${posities.length} dia’s wilt verwijderen? Je kunt dit met "Ongedaan maken" terugdraaien.`;
      if (!(await Dialoog.bevestig(tekst, { titel: 'Dia verwijderen', ok: 'Verwijderen', gevaar: true }))) return;
    }
    [...posities].reverse().forEach((positie) => aflevering.dias.splice(positie, 1));
    diaKeuze = [];
    api().bewaar(true);
    api().ga(Math.min(posities[0], aflevering.dias.length - 1));
  };

  const diaToevoegen = () => {
    const positie = api().staat.dia + 1;
    gegevensVan().dias.splice(positie, 0, maakDia(indeling));
    api().bewaar(true);
    api().ga(positie);
  };

  const diaKopieren = () => {
    const positie = api().staat.dia;
    const kopie = M.kopieerDia(dia());
    kopie.titel = `${kopie.titel} (kopie)`;
    gegevensVan().dias.splice(positie + 1, 0, kopie);
    api().bewaar(true);
    api().ga(positie + 1);
  };

  const verplaatsDia = (positie, richting) => {
    const aflevering = gegevensVan();
    const doel = positie + richting;
    if (doel < 0 || doel >= aflevering.dias.length) return;
    [aflevering.dias[positie], aflevering.dias[doel]] = [aflevering.dias[doel], aflevering.dias[positie]];
    api().bewaar(true);
    api().ga(doel);
  };

  const verwijderDia = () => verwijderDias(false);

  const verwijderAflevering = async () => {
    const les = api().les();
    const aflevering = gegevensVan();
    if (les.afleveringen.length < 2) {
      await Dialoog.meld('Er moet minstens één aflevering overblijven.', { titel: 'Aflevering verwijderen' });
      return;
    }
    if (!(await Dialoog.bevestig(`Weet je zeker dat je de hele aflevering "${aflevering.titel}" wilt verwijderen? Je kunt dit met "Ongedaan maken" terugdraaien.`, { titel: 'Aflevering verwijderen', ok: 'Verwijderen', gevaar: true }))) return;
    les.afleveringen.splice(les.afleveringen.indexOf(aflevering), 1);
    api().bewaar(true);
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
      await Dialoog.meld('Dit bestand kan ik niet laden. Kies een bestand dat je eerder met "Download" hebt gemaakt.', { titel: 'Bestand laden' });
    }
  };

  const doeOpnieuw = () => {
    stopBewerken();
    if (api().opnieuw()) {
      gekozen = [];
      api().toon();
    }
  };

  const doeOngedaan = () => {
    stopBewerken();
    if (api().ongedaan()) {
      gekozen = [];
      api().toon();
    }
  };

  const grootteVeld = (eerste) => {
    const veld = document.createElement('input');
    veld.type = 'number';
    veld.min = '8';
    veld.max = '400';
    veld.value = eerste ? String(eerste.grootte || '') : '';
    veld.disabled = !eerste;
    veld.setAttribute('aria-label', 'Lettergrootte');
    veld.addEventListener('change', () => {
      const nummer = Math.min(400, Math.max(8, Number(veld.value) || 0));
      if (nummer) zetEigenschap('grootte', nummer, TEKSTTYPES);
    });
    return veld;
  };

  const SNELTOETSEN = [
    ['Bewerken', [
      [`${MOD} + Z`, 'Ongedaan maken'],
      [`${MOD} + Y of ${MOD} + Shift + Z`, 'Opnieuw doen'],
      [`${MOD} + C / X / V`, 'Kopiëren, knippen, plakken (objecten of dia’s)'],
      [`${MOD} + D`, 'Dupliceren'],
      [`${MOD} + Shift + C / V`, 'Opmaak kopiëren en plakken'],
      [`${MOD} + A`, 'Alles selecteren'],
      ['Delete', 'Verwijderen'],
      [`${MOD} + M`, 'Nieuwe dia'],
      [`${MOD} + S`, 'Bewaren (gebeurt ook vanzelf)'],
    ]],
    ['Objecten', [
      [`${MOD} + G`, 'Groeperen'],
      [`${MOD} + Shift + G`, 'Groep losmaken'],
      ['Pijltjes', 'Verplaatsen (Shift is groter, Ctrl of Cmd is heel klein)'],
      ['Tab / Shift + Tab', 'Volgende of vorige object kiezen'],
      ['Enter of F2', 'Tekst bewerken'],
      ['Shift tijdens slepen', 'Recht slepen of meerdere objecten kiezen'],
      ['Alt of Option tijdens slepen', 'Hulplijnen even uitzetten'],
      ['Escape', 'Selectie opheffen'],
    ]],
    ['Tekst', [
      [`${MOD} + B / I / U`, 'Vet, cursief, onderstreept'],
      [`${MOD} + E / L / R`, 'Midden, links, rechts uitlijnen'],
      [`${MOD} + ] of ${MOD} + Shift + >`, 'Letters groter'],
      [`${MOD} + [ of ${MOD} + Shift + <`, 'Letters kleiner'],
      ['Tab / Shift + Tab in een lijst', 'Punt inspringen of terug'],
    ]],
    ['Presenteren', [
      ['F5', 'Presenteren vanaf het begin'],
      ['Shift + F5', 'Presenteren vanaf deze dia'],
      ['Spatie, Enter of pijl rechts', 'Volgende stap'],
      ['L', 'Laserpointer'],
      ['Escape', 'Stoppen met presenteren'],
    ]],
  ];

  const toonSneltoetsen = () => {
    const houder = maak('div', { class: 'pr-sneltoetsen' });
    SNELTOETSEN.forEach(([kop, regels]) => {
      houder.append(maak('h3', {}, kop), maak('dl', {}, ...regels.flatMap(([toets, uitleg]) => [maak('dt', {}, maak('kbd', {}, toets)), maak('dd', {}, uitleg)])));
    });
    Dialoog.venster('Sneltoetsen', houder);
  };

  const nieuweDiaViaToets = () => diaToevoegen();

  const bewaarMelding = () => {
    wijzigd();
    meld('Je werk wordt vanzelf bewaard.');
  };

  const bouwLint = () => {
    if (!lintEl) return;
    const lijst = gekozenObjecten();
    const eerste = lijst.find((voorwerp) => TEKSTTYPES.includes(voorwerp.type)) || null;
    const tekstLijst = lijst.filter((voorwerp) => voorwerp.type === 'tekst');
    const heeftTekst = tekstLijst.length > 0;
    const alleOpsomming = heeftTekst && tekstLijst.every((voorwerp) => voorwerp.opsomming);
    const alleVet = heeftTekst && tekstLijst.every((voorwerp) => voorwerp.vet);
    const uitlijning = heeftTekst ? tekstLijst[0].uitlijn : null;
    const diaIndex = api().staat.dia;
    const aantalDias = gegevensVan().dias.length;
    const enkelType = lijst.length && lijst.every((voorwerp) => voorwerp.type === lijst[0].type) ? lijst[0].type : null;
    const bijzonder = [];
    if (enkelType === 'beeld') bijzonder.push(['beeld', 'Afbeeldingsopmaak']);
    if (enkelType === 'film') bijzonder.push(['beeld', 'Filmopmaak']);
    if (enkelType === 'vorm' || enkelType === 'knop') bijzonder.push(['vorm', 'Vormopmaak']);
    if (enkelType === 'grafiek') bijzonder.push(['grafiek', 'Grafiekopmaak']);
    if (enkelType === 'tabel') bijzonder.push(['tabelontwerp', 'Tabelontwerp'], ['tabelindeling', 'Tabelindeling']);
    const tabs = [['start', 'Start'], ['invoegen', 'Invoegen'], ['show', 'Dia en show'], ['beeldtab', 'Beeld']];
    if (![...tabs, ...bijzonder].some(([sleutel]) => sleutel === lintTab)) lintTab = 'start';
    const enkelVoorwerp = lijst.length === 1 ? lijst[0] : null;
    const wijzigObj = (sleutel, waarde, opties = {}) => {
      lijst.forEach((voorwerp) => {
        if (waarde === undefined || waarde === null) delete voorwerp[sleutel];
        else voorwerp[sleutel] = waarde;
        if (opties.ververs !== false) verversObject(voorwerp);
      });
      wijzigd();
      verversMiniatuur();
      if (opties.lint !== false) bouwLint();
      bouwPaneel();
    };
    const getalL = (label, waarde, bijWijziging, opties = {}) => {
      const veld = document.createElement('input');
      veld.type = 'number';
      if (opties.min !== undefined) veld.min = String(opties.min);
      if (opties.max !== undefined) veld.max = String(opties.max);
      veld.step = String(opties.stap || 1);
      veld.value = waarde === undefined || waarde === null ? '' : String(Math.round(waarde * 10) / 10);
      veld.disabled = Boolean(opties.uit);
      veld.setAttribute('aria-label', label);
      veld.addEventListener('change', () => {
        const nummer = Number(veld.value);
        if (veld.value !== '' && Number.isFinite(nummer)) bijWijziging(nummer);
      });
      return veldL(label, veld);
    };
    const tekstL = (label, waarde, bijWijziging, plaats = '') => {
      const veld = document.createElement('input');
      veld.type = 'text';
      veld.value = waarde || '';
      veld.placeholder = plaats;
      veld.setAttribute('aria-label', label);
      veld.addEventListener('change', () => bijWijziging(veld.value));
      return veldL(label, veld);
    };
    const menuL = (tekst, titel, regelsBouwer, opties = {}) => {
      const knop = knopL(`${tekst} \u25BE`, titel, () => {
        const doos = knop.getBoundingClientRect();
        toonRechtsMenu(doos.left, doos.bottom + 4, regelsBouwer(), titel, true);
      }, opties);
      return knop;
    };
    const schikMenu = () => menuL('Schikken', 'Volgorde, groeperen en uitlijnen', () => [
      { tekst: 'Dupliceren', toets: `${MOD}${MAC ? '' : '+'}D`, actie: dupliceer },
      '-',
      { tekst: 'Vooraan', actie: () => rangschik('vooraan') },
      { tekst: 'Naar voren', actie: () => rangschik('voren') },
      { tekst: 'Naar achteren', actie: () => rangschik('achter') },
      { tekst: 'Achteraan', actie: () => rangschik('achteraan') },
      '-',
      { tekst: 'Groeperen', toets: `${MOD}${MAC ? '' : '+'}G`, uit: lijst.length < 2, actie: groepeer },
      { tekst: 'Groep losmaken', uit: !lijst.some((voorwerp) => voorwerp.groep), actie: losmaken },
      '-',
      { tekst: 'Links uitlijnen', actie: () => uitlijnen('links') },
      { tekst: 'Horizontaal midden', actie: () => uitlijnen('midden') },
      { tekst: 'Rechts uitlijnen', actie: () => uitlijnen('rechts') },
      { tekst: 'Boven uitlijnen', actie: () => uitlijnen('boven') },
      { tekst: 'Verticaal midden', actie: () => uitlijnen('midden-v') },
      { tekst: 'Onder uitlijnen', actie: () => uitlijnen('onder') },
      '-',
      { tekst: 'Horizontaal verdelen', uit: lijst.length < 3, actie: () => verdeel('h') },
      { tekst: 'Verticaal verdelen', uit: lijst.length < 3, actie: () => verdeel('v') },
    ], { uit: !lijst.length });
    const groepOpmaak = (naam) => groepL(naam,
      knopL('\u29C9', 'Dupliceer (Ctrl of Cmd + D)', dupliceer, { uit: !lijst.length }),
      knopL('\u2715', 'Verwijder (Delete)', verwijderGekozen, { uit: !lijst.length, klasse: 'pr-lint-gevaar' }),
    );
    const groepGrootte = () => groepL('Grootte',
      getalL('Breed', enkelVoorwerp && enkelVoorwerp.w, (waarde) => { enkelVoorwerp.w = Math.max(4, waarde); zetBox(enkelVoorwerp); verversObject(enkelVoorwerp); tekenFrames(); wijzigd(); verversMiniatuur(); bouwPaneel(); }, { min: 4, uit: !enkelVoorwerp }),
      getalL('Hoog', enkelVoorwerp && enkelVoorwerp.h, (waarde) => { enkelVoorwerp.h = Math.max(4, waarde); zetBox(enkelVoorwerp); verversObject(enkelVoorwerp); tekenFrames(); wijzigd(); verversMiniatuur(); bouwPaneel(); }, { min: 4, uit: !enkelVoorwerp }),
    );
    const DEKKING = [['1', 'Geen'], ['0.75', 'Een beetje'], ['0.5', 'Half'], ['0.25', 'Veel'], ['0.1', 'Bijna weg']];
    const SCHADUW = [['geen', 'Geen'], ['zacht', 'Zacht'], ['sterk', 'Sterk']];
    const groepEffecten = (metDekking) => groepL('Effecten',
      ...(metDekking ? [selectL('Doorzichtig', String(enkelVoorwerp && enkelVoorwerp.dekking !== undefined ? enkelVoorwerp.dekking : 1), DEKKING, (waarde) => wijzigObj('dekking', waarde === '1' ? undefined : Number(waarde)))] : []),
      selectL('Schaduw', (enkelVoorwerp && enkelVoorwerp.schaduw) || 'geen', SCHADUW, (waarde) => wijzigObj('schaduw', waarde === 'geen' ? undefined : waarde)),
    );
    const groepAnimatie = () => {
      const animatie = (lijst[0] && lijst[0].animatie) || { soort: 'geen', stap: 0 };
      const metLijst = enkelVoorwerp && enkelVoorwerp.type === 'tekst' && enkelVoorwerp.opsomming;
      return groepL('Animatie',
        selectL('Effect', animatie.soort, M.ANIMATIES, (waarde) => zetAnimatie({ soort: waarde })),
        ...(animatie.soort !== 'geen' ? [getalL('Bij klik nummer', animatie.stap, (waarde) => zetAnimatie({ stap: waarde }), { min: 1 })] : []),
        getalL('Weg bij klik', animatie.weg, (waarde) => zetAnimatie({ weg: waarde }), { min: 1, uit: !lijst.length }),
        ...(metLijst ? [selectL('Tekst', enkelVoorwerp.stapsgewijs ? 'perpunt' : 'samen', [['samen', 'Alles tegelijk'], ['perpunt', 'Per punt']], (waarde) => { stapsgewijsZetten(enkelVoorwerp, waarde === 'perpunt'); bouwLint(); })] : []),
      );
    };
    ongedaanKnop = knopL('↶ Ongedaan maken', `Ongedaan maken (${MOD} + Z)`, doeOngedaan, { klasse: 'pr-lint-ongedaan' });
    ongedaanOpnieuwKnop = knopL('↷ Opnieuw', `Opnieuw doen (${MOD} + Y)`, doeOpnieuw, { klasse: 'pr-lint-ongedaan' });
    meldingEl = maak('p', { class: 'pr-ed-status', role: 'status' }, api().aangepast.status || (api().aangepast.admin ? 'Je werkt in het gedeelde concept.' : 'Elke aanpassing wordt vanzelf bewaard in je account.'));
    werkOngedaanBij();

    const panelen = {
      start: () => [
        groepL('Dia’s',
          knopL('+ Nieuwe dia', 'Nieuwe dia na deze', diaToevoegen, { klasse: 'pr-lint-hoofd' }),
          menuL('Indeling', 'Kies een indeling voor een nieuwe dia', () => INDELINGEN.map(([sleutel, naam]) => ({ tekst: naam, actie: () => { indeling = sleutel; diaToevoegen(); bouwLint(); } }))),
          knopL('\u29C9', 'Kopieer deze dia', diaKopieren),
          knopL('\u2715', 'Verwijder deze dia', verwijderDia, { klasse: 'pr-lint-gevaar' }),
        ),
        groepL('Tekst',
          selectL('Lettertype', eerste && eerste.font ? eerste.font : 'site', Object.entries(M.LETTERTYPEN).map(([sleutel, [naam]]) => [sleutel, naam]), (waarde) => {
            zetEigenschap('font', waarde, ['tekst', 'tabel']);
            herstelFocus();
          }),
          veldL('Grootte', grootteVeld(eerste)),
          knopL('A\u2212', 'Kleiner', () => zetEigenschap('grootte', Math.max(8, Math.round(((eerste && eerste.grootte) || 56) * 0.9)), TEKSTTYPES), { uit: !eerste }),
          knopL('A+', 'Groter', () => zetEigenschap('grootte', Math.min(400, Math.round(((eerste && eerste.grootte) || 56) * 1.1)), TEKSTTYPES), { uit: !eerste }),
          knopL('B', 'Vet', () => opmaakKnop('bold'), { aan: alleVet, uit: !heeftTekst, klasse: 'pr-lint-vet' }),
          knopL('I', 'Cursief', () => opmaakKnop('italic'), { uit: !heeftTekst, klasse: 'pr-lint-schuin' }),
          knopL('U', 'Onderstreept', () => opmaakKnop('underline'), { uit: !heeftTekst, klasse: 'pr-lint-streep' }),
          kleurMenu('Tekstkleur', eerste ? eerste.kleur : '', tekstKleur),
          menuL('\u22EF', 'Meer tekstopmaak: hoger of lager zetten, markeren, hoofdletters en regelafstand', () => [
            { tekst: 'Hoger zetten (x²)', uit: !bewerktId, actie: () => opmaakInTekst('superscript') },
            { tekst: 'Lager zetten (x₂)', uit: !bewerktId, actie: () => opmaakInTekst('subscript') },
            '-',
            ...MARKERINGEN.map(([naam, kleur]) => ({ tekst: `Markeren: ${naam}`, uit: !bewerktId, actie: () => markeer(kleur) })),
            { tekst: 'Markering wissen', uit: !bewerktId, actie: () => markeer('') },
            '-',
            { tekst: 'Gewone hoofdletters', uit: !heeftTekst, actie: () => zetEigenschap('hoofdletters', 'geen', ['tekst']) },
            { tekst: 'HOOFDLETTERS', uit: !heeftTekst, actie: () => zetEigenschap('hoofdletters', 'hoofd', ['tekst']) },
            { tekst: 'kleine letters', uit: !heeftTekst, actie: () => zetEigenschap('hoofdletters', 'klein', ['tekst']) },
            '-',
            ...[['1', 'Regelafstand: dicht'], ['1.25', 'Regelafstand: normaal'], ['1.5', 'Regelafstand: ruim'], ['2', 'Regelafstand: heel ruim']].map(([waarde, naam]) => ({ tekst: naam, uit: !heeftTekst, actie: () => zetEigenschap('regelafstand', Number(waarde), ['tekst']) })),
          ], { uit: !heeftTekst }),
          knopL('\uD83D\uDD8C', `Opmaak kopiëren (${MOD} + Shift + C), klik daarna op een ander object`, () => (kwast ? stopKwast() || bouwLint() : kopieerOpmaak()), { aan: Boolean(kwast), uit: !enkel() }),
        ),
        groepL('Alinea',
          knopL('\u2022', 'Opsommingstekens aan of uit', wisselOpsomming, { aan: alleOpsomming, uit: !heeftTekst }),
          knopL('\u21E5', 'Punt laten inspringen (Tab in een lijst)', () => opmaakInTekst('indent') && leesTekst(), { uit: !bewerktId }),
          knopL('\u21E4', 'Punt terugzetten (Shift + Tab in een lijst)', () => opmaakInTekst('outdent') && leesTekst(), { uit: !bewerktId }),
          knopL('\u2BC7', 'Links uitlijnen (Ctrl of Cmd + L)', () => zetEigenschap('uitlijn', 'links', ['tekst']), { aan: uitlijning === 'links', uit: !heeftTekst }),
          knopL('\u2261', 'Midden uitlijnen', () => zetEigenschap('uitlijn', 'midden', ['tekst']), { aan: uitlijning === 'midden', uit: !heeftTekst }),
          knopL('\u2BC8', 'Rechts uitlijnen', () => zetEigenschap('uitlijn', 'rechts', ['tekst']), { aan: uitlijning === 'rechts', uit: !heeftTekst }),
        ),
        groepL('Object', schikMenu(), knopL('\u2715', 'Verwijder object (Delete)', verwijderGekozen, { uit: !lijst.length, klasse: 'pr-lint-gevaar' })),
      ],
      invoegen: () => [
        groepL('Tekst en beeld',
          knopL('T Tekst', 'Tekstvak toevoegen', voegTekstToe),
          knopL('Afbeelding', 'Afbeelding toevoegen of uploaden', () => voegMediaToe('beeld')),
          knopL('Filmpje', 'Filmpje (mp4) toevoegen of uploaden', () => voegMediaToe('film')),
        ),
        groepL('Vormen',
          knopL('\u25AD', 'Rechthoek', () => voegVormToe('rechthoek')),
          knopL('\u25EF', 'Cirkel', () => voegVormToe('cirkel')),
          knopL('\u2794', 'Pijl', () => voegVormToe('pijl')),
          knopL('\u2571', 'Lijn', () => voegVormToe('lijn')),
        ),
        groepL('Meer',
          knopL('\u25A6 Tabel', 'Tabel toevoegen', voegTabelToe),
          knopL('\uD83D\uDCCA Grafiek', 'Grafiek toevoegen', voegGrafiekToe),
          menuL('Koppeling', 'Webadres koppelen aan geselecteerde woorden in een tekst', () => [
            { tekst: 'Koppeling toevoegen…', uit: !bewerktId, actie: voegKoppelingToe },
            { tekst: 'Koppeling verwijderen', uit: !bewerktId, actie: () => opmaakInTekst('unlink') },
          ]),
          knopL('Link of knop', 'Knop met link toevoegen', voegKnopToe),
          knopL('\u23F1 Timer', 'Timer van de aflevering op deze dia zetten', voegTimerToe),
        ),
        groepL('Kop- en voettekst',
          tekstL('Koptekst', gegevensVan().kop, (waarde) => zetKopVoet('kop', waarde), 'Bovenaan elke dia'),
          tekstL('Voettekst', gegevensVan().voet, (waarde) => zetKopVoet('voet', waarde), 'Onderaan elke dia'),
          vink('Dianummer', gegevensVan().dianummer, (aan) => zetKopVoet('dianummer', aan)),
          vink('Niet op eerste dia', gegevensVan().kopvoetNietEerste, (aan) => zetKopVoet('kopvoetNietEerste', aan)),
        ),
        groepL('Simulatie',
          selectL('Kies', nieuweSimulatie, SIMULATIES, (waarde) => { nieuweSimulatie = waarde; }),
          knopL('+ Live simulatie', 'Live simulatie toevoegen', voegSimulatieToe),
        ),
      ],
      show: () => [
        groepL('Overgang',
          selectL('Naar deze dia', dia().overgang || 'geen', M.OVERGANGEN, (waarde) => {
            dia().overgang = waarde;
            wijzigd();
            bouwPaneel();
          }),
        ),
        groepAnimatie(),
        groepL('Dia',
          vink('Overslaan tijdens presenteren', dia().verborgen, (aan) => {
            if (aan) dia().verborgen = true;
            else delete dia().verborgen;
            wijzigd();
            vulMiniaturen();
            bouwPaneel();
          }),
        ),
        groepL('Presenteren',
          knopL('\u25B6 Vanaf begin', 'Presenteren vanaf de eerste dia', () => api().presenteer(false), { klasse: 'pr-lint-hoofd' }),
          knopL('\u25B6 Vanaf deze dia', 'Presenteren vanaf de huidige dia', () => api().presenteer(true), { klasse: 'pr-lint-hoofd' }),
        ),
      ],
      beeldtab: () => [
        groepL('Hulplijnen',
          vink('Slimme hulplijnen', hulplijnen, (aan) => {
            hulplijnen = aan;
            bewaarVoorkeur('presentatie-hulplijnen', aan ? 'aan' : 'uit');
          }, 'Slepen klikt vast op het midden, de randen en andere objecten.'),
        ),
        groepL('Lagen',
          menuL('Selectiedeelvenster', 'Alle onderdelen van deze dia, bovenste eerst: klik om te kiezen', () => [...dia().objecten].reverse().map((voorwerp) => ({ tekst: `${gekozen.includes(voorwerp.id) ? '\u2713 ' : ''}${objectNaam(voorwerp)}`, actie: () => kies([voorwerp.id]) })), { uit: !dia().objecten.length }),
        ),
        groepL('Zoomen',
          selectL('Dia in beeld', String(Math.round(zoom * 100)), [['25', '25%'], ['50', '50%'], ['75', '75%'], ['100', '100% (passend)'], ['150', '150%'], ['200', '200%'], ['300', '300%']], (waarde) => zoomZet(Number(waarde) / 100)),
        ),
      ],
      beeld: () => {
        const voorwerp = enkelVoorwerp;
        const snij = { l: 0, t: 0, r: 0, b: 0, ...((voorwerp && voorwerp.snij) || {}) };
        const procent = (sleutel) => Math.round(snij[sleutel] * 100);
        const isBeeld = enkelType === 'beeld';
        return [
          groepL('Aanpassen',
            knopL(enkelType === 'film' ? 'Ander filmpje' : 'Ander beeld', 'Kies een ander bestand', () => wisselMedia(voorwerp), { uit: !voorwerp }),
            knopL('Kader passend', 'Kader aanpassen aan het beeld', () => kaderAanpassen(voorwerp), { uit: !voorwerp }),
            selectL('Weergave', voorwerp && voorwerp.passen === 'vullen' ? 'vullen' : 'passen', [['passen', 'Hele beeld'], ['vullen', 'Vak vullen']], (waarde) => wijzigObj('passen', waarde)),
          ),
          ...(isBeeld ? [groepL('Bijsnijden',
            getalL('Links', voorwerp ? procent('l') : 0, (waarde) => zetSnij(voorwerp, 'l', waarde), { min: 0, max: 80, uit: !voorwerp }),
            getalL('Rechts', voorwerp ? procent('r') : 0, (waarde) => zetSnij(voorwerp, 'r', waarde), { min: 0, max: 80, uit: !voorwerp }),
            getalL('Boven', voorwerp ? procent('t') : 0, (waarde) => zetSnij(voorwerp, 't', waarde), { min: 0, max: 80, uit: !voorwerp }),
            getalL('Onder', voorwerp ? procent('b') : 0, (waarde) => zetSnij(voorwerp, 'b', waarde), { min: 0, max: 80, uit: !voorwerp }),
            knopL('\u21BA', 'Bijsnijden ongedaan maken', () => ['l', 't', 'r', 'b'].forEach((sleutel) => zetSnij(voorwerp, sleutel, 0)), { uit: !(voorwerp && voorwerp.snij) }),
          ), groepL('Stijl',
            selectL('Vorm', (voorwerp && voorwerp.masker) || 'geen', [['geen', 'Rechthoek'], ['afgerond', 'Afgerond'], ['rond', 'Rond of ovaal']], (waarde) => wijzigObj('masker', waarde === 'geen' ? undefined : waarde)),
            kleurMenu('Randkleur', voorwerp ? voorwerp.rand : '', (waarde) => { if (voorwerp && !voorwerp.randdikte) voorwerp.randdikte = 8; wijzigObj('rand', waarde); }),
            getalL('Randdikte', voorwerp && (voorwerp.randdikte || 0), (waarde) => wijzigObj('randdikte', Math.max(0, waarde)), { min: 0, uit: !voorwerp }),
          )] : []),
          groepEffecten(true),
          ...(voorwerp && enkelType === 'film' ? [groepL('Film', vink('Toon afspeelknoppen', voorwerp.bediening, (aan) => wijzigObj('bediening', aan)))] : []),
          groepL('Toegankelijk', tekstL('Beschrijving (alt-tekst)', voorwerp && voorwerp.alt, (waarde) => wijzigObj('alt', waarde || undefined, { ververs: false }), 'Voor screenreaders')),
          groepGrootte(),
          groepL('Schikken', schikMenu()),
          groepOpmaak('Object'),
        ];
      },
      grafiek: () => {
        const voorwerp = enkelVoorwerp;
        return [
          groepL('Grafiek',
            selectL('Soort', (voorwerp && voorwerp.soort) || 'staaf', M.GRAFIEKSOORTEN, (waarde) => wijzigObj('soort', waarde)),
            tekstL('Titel', voorwerp && voorwerp.titel, (waarde) => wijzigObj('titel', waarde), 'Titel'),
            knopL('Gegevens…', 'Namen en getallen van de grafiek aanpassen', () => grafiekGegevens(voorwerp), { uit: !voorwerp, klasse: 'pr-lint-hoofd' }),
          ),
          groepL('Tekst',
            getalL('Lettergrootte', voorwerp && voorwerp.grootte, (waarde) => wijzigObj('grootte', Math.max(10, waarde)), { min: 10, uit: !voorwerp }),
            kleurMenu('Tekstkleur', voorwerp ? voorwerp.kleur : '', (waarde) => wijzigObj('kleur', waarde)),
          ),
          groepEffecten(true),
          groepGrootte(),
          groepL('Schikken', schikMenu()),
          groepOpmaak('Object'),
        ];
      },
      vorm: () => {
        const voorwerp = enkelVoorwerp;
        const isLijn = voorwerp && voorwerp.type === 'vorm' && voorwerp.vorm === 'lijn';
        if (voorwerp && voorwerp.type === 'knop') {
          return [
            groepL('Knop',
              tekstL('Tekst op de knop', voorwerp.tekst, (waarde) => wijzigObj('tekst', waarde)),
              tekstL('Link', voorwerp.href, (waarde) => wijzigObj('href', waarde, { ververs: false }), 'https://…'),
              kleurMenu('Kleur van de knop', voorwerp.vulling, (waarde) => wijzigObj('vulling', waarde)),
              getalL('Lettergrootte', voorwerp.grootte, (waarde) => wijzigObj('grootte', Math.max(8, waarde)), { min: 8 }),
            ),
            groepEffecten(false),
            groepGrootte(),
            groepL('Schikken', schikMenu()),
            groepOpmaak('Object'),
          ];
        }
        return [
          groepL('Vormstijl',
            kleurMenu(isLijn ? 'Kleur van de lijn' : 'Vulling', voorwerp ? voorwerp.vulling : '', (waarde) => wijzigObj('vulling', waarde)),
            ...(isLijn ? [getalL('Dikte', voorwerp && (voorwerp.randdikte || 10), (waarde) => wijzigObj('randdikte', Math.max(2, waarde)), { min: 2 })] : [
              kleurMenu('Omtrek', voorwerp ? voorwerp.rand : '', (waarde) => { if (voorwerp && !voorwerp.randdikte) voorwerp.randdikte = 6; wijzigObj('rand', waarde); }),
              getalL('Omtrekdikte', voorwerp && (voorwerp.randdikte || 0), (waarde) => wijzigObj('randdikte', Math.max(0, waarde)), { min: 0 }),
            ]),
            ...(voorwerp && voorwerp.vorm === 'rechthoek' ? [getalL('Afronding', voorwerp.afronding || 0, (waarde) => wijzigObj('afronding', Math.max(0, waarde)), { min: 0 })] : []),
          ),
          groepEffecten(true),
          groepGrootte(),
          groepL('Schikken', schikMenu()),
          groepOpmaak('Object'),
        ];
      },
      tabelontwerp: () => {
        const voorwerp = enkelVoorwerp;
        return [
          groepL('Opties',
            vink('Kop', voorwerp && voorwerp.kop, (aan) => wijzigObj('kop', aan)),
            vink('Gestreepte rijen', voorwerp && voorwerp.strepen, (aan) => wijzigObj('strepen', aan || undefined)),
            vink('Eerste kolom vet', voorwerp && voorwerp.eersteKolom, (aan) => wijzigObj('eersteKolom', aan || undefined)),
          ),
          groepL('Tabelstijl',
            selectL('Stijl', (voorwerp && voorwerp.stijl) || 'standaard', [['standaard', 'Lijnen rondom'], ['horizontaal', 'Alleen horizontaal'], ['zonder', 'Zonder lijnen'], ['vlakken', 'Blokken']], (waarde) => wijzigObj('stijl', waarde === 'standaard' ? undefined : waarde)),
          ),
          groepL('Tekst',
            getalL('Lettergrootte', voorwerp && voorwerp.grootte, (waarde) => wijzigObj('grootte', Math.max(8, waarde)), { min: 8, uit: !voorwerp }),
            kleurMenu('Kleur van de lijnen', voorwerp ? voorwerp.lijnkleur : '', (waarde) => wijzigObj('lijnkleur', waarde)),
            kleurMenu('Tekstkleur', voorwerp ? voorwerp.kleur : '', tekstKleur),
            selectL('Lettertype', (voorwerp && voorwerp.font) || 'site', Object.entries(M.LETTERTYPEN).map(([sleutel, [naam]]) => [sleutel, naam]), (waarde) => zetEigenschap('font', waarde, ['tekst', 'tabel'])),
          ),
          groepEffecten(true),
        ];
      },
      tabelindeling: () => {
        const voorwerp = enkelVoorwerp;
        const ontwerp = M.TABEL;
        const plek = voorwerp ? celVan(voorwerp) : { rij: 0, kolom: 0 };
        const eigen = voorwerp ? ontwerp.cel(voorwerp, plek.rij, plek.kolom) : {};
        const past = () => {
          const knoop = knoopVan(voorwerp.id);
          const tabel = knoop && knoop.querySelector('.pr-tabel');
          if (tabel && Math.ceil(tabel.offsetHeight) > voorwerp.h) {
            voorwerp.h = Math.ceil(tabel.offsetHeight);
            zetBox(voorwerp);
            tekenFrames();
          }
        };
        const klaar = () => {
          verversObject(voorwerp);
          past();
          wijzigd();
          verversMiniatuur();
          bouwLint();
          bouwPaneel();
        };
        const doe = (actie) => () => {
          if (actie() === false) {
            meld('Dat kan hier niet. Een andere samengevoegde cel zit in de weg.', true);
            return;
          }
          klaar();
        };
        const zetCelEigen = (sleutel, waarde) => {
          ontwerp.zetCel(voorwerp, plek.rij, plek.kolom, sleutel, waarde);
          klaar();
        };
        const onthoud = (rij, kolom) => { actieveCel = { id: voorwerp.id, rij, kolom }; };
        const gedeeld = (sleutel, waarde) => eigen[sleutel] === waarde;
        const omvang = () => {
          const deel = ontwerp.deelOp(voorwerp, plek.rij, plek.kolom);
          return { b: deel ? deel.b : 1, h: deel ? deel.h : 1 };
        };
        return [
          groepL('Invoegen',
            menuL('Invoegen', 'Rij of kolom invoegen bij de gekozen cel', () => [
              { tekst: 'Rij erboven', actie: doe(() => { ontwerp.voegRij(voorwerp, plek.rij); onthoud(plek.rij + 1, plek.kolom); }) },
              { tekst: 'Rij eronder', actie: doe(() => { ontwerp.voegRij(voorwerp, plek.rij + omvang().h); }) },
              { tekst: 'Kolom links', actie: doe(() => { ontwerp.voegKolom(voorwerp, plek.kolom); onthoud(plek.rij, plek.kolom + 1); }) },
              { tekst: 'Kolom rechts', actie: doe(() => { ontwerp.voegKolom(voorwerp, plek.kolom + omvang().b); }) },
            ], { uit: !voorwerp }),
            menuL('Verwijderen', 'Rij of kolom van de gekozen cel verwijderen', () => [
              { tekst: 'Deze rij', uit: voorwerp.rijen.length < 2, actie: doe(() => ontwerp.verwijderRij(voorwerp, plek.rij)) },
              { tekst: 'Deze kolom', uit: voorwerp.rijen[0].length < 2, actie: doe(() => ontwerp.verwijderKolom(voorwerp, plek.kolom)) },
            ], { uit: !voorwerp }),
          ),
          groepL('Cellen',
            menuL('Samenvoegen', 'Cellen samenvoegen of splitsen', () => [
              { tekst: 'Samenvoegen met cel rechts', actie: doe(() => ontwerp.samenvoegen(voorwerp, plek.rij, plek.kolom, 'rechts')) },
              { tekst: 'Samenvoegen met cel eronder', actie: doe(() => ontwerp.samenvoegen(voorwerp, plek.rij, plek.kolom, 'onder')) },
              '-',
              { tekst: 'Cel splitsen', uit: !ontwerp.deelOp(voorwerp, plek.rij, plek.kolom), actie: doe(() => ontwerp.splitsen(voorwerp, plek.rij, plek.kolom)) },
            ], { uit: !voorwerp }),
            kleurMenu('Celkleur', eigen.vul || '', (waarde) => zetCelEigen('vul', waarde)),
            knopL('Geen', 'Celkleur wissen', () => zetCelEigen('vul', ''), { uit: !voorwerp || !eigen.vul }),
          ),
          groepL('Tekst in cel',
            knopL('Links', 'Tekst links', () => zetCelEigen('uitl', ''), { aan: voorwerp && (!eigen.uitl || eigen.uitl === 'links'), uit: !voorwerp }),
            knopL('Midden', 'Tekst horizontaal midden', () => zetCelEigen('uitl', 'midden'), { aan: voorwerp && gedeeld('uitl', 'midden'), uit: !voorwerp }),
            knopL('Rechts', 'Tekst rechts', () => zetCelEigen('uitl', 'rechts'), { aan: voorwerp && gedeeld('uitl', 'rechts'), uit: !voorwerp }),
            selectL('Hoogte', eigen.vert || 'boven', [['boven', 'Boven'], ['midden', 'Midden'], ['onder', 'Onder']], (waarde) => zetCelEigen('vert', waarde === 'boven' ? '' : waarde)),
          ),
          groepGrootte(),
          groepL('Schikken', schikMenu()),
          groepOpmaak('Object'),
        ];
      },
    };

    lintEl.replaceChildren(
      maak(
        'div',
        { class: 'pr-lint-tabs', role: 'tablist' },
        ...[...tabs, ...bijzonder.map(([sleutel, naam]) => [sleutel, naam, true])].map(([sleutel, naam, extra]) => maak('button', {
          class: `pr-lint-tab${lintTab === sleutel ? ' pr-lint-tab-aan' : ''}${extra ? ' pr-lint-tab-extra' : ''}`,
          type: 'button',
          role: 'tab',
          'aria-selected': String(lintTab === sleutel),
          onmousedown: (gebeurtenis) => gebeurtenis.preventDefault(),
          onclick: () => {
            lintTab = sleutel;
            bouwLint();
          },
        }, naam)),
        maak('span', { class: 'pr-lint-ruimte' }),
        meldingEl,
        ongedaanKnop,
        ongedaanOpnieuwKnop,
        knopL(`Thema: ${thema === 'auto' ? 'Auto' : thema === 'donker' ? 'Donker' : 'Licht'}`, 'Kleurthema van de editor wisselen: automatisch, donker of licht', wisselThema),
        knopL('⌨', 'Sneltoetsen bekijken (F1)', toonSneltoetsen),
        knopL('Klaar', 'Sluit het aanpassen', () => wissel(), { klasse: 'pr-lint-hoofd' }),
      ),
      maak('div', { class: 'pr-lint-inhoud' }, ...panelen[lintTab]()),
    );
    markeerCel();
  };

  const vulMiniaturen = () => {
    if (!miniEl) return;
    const aflevering = gegevensVan();
    let sleepVan = null;
    miniEl.replaceChildren(
      maak(
        'ol',
        { class: 'pr-ed-minilijst' },
        ...aflevering.dias.map((item, positie) => {
          const vak = maak('span', { class: 'pr-ed-mini-vlak', 'data-positie': String(positie) }, PresentatieStage.miniatuur(item, aflevering, api().bron));
          const knop = maak(
            'button',
            {
              class: `pr-ed-mini${positie === api().staat.dia ? ' pr-ed-mini-huidig' : ''}${diaKeuze.length > 1 && diaKeuze.includes(positie) ? ' pr-ed-mini-gekozen' : ''}${item.verborgen ? ' pr-ed-mini-verborgen' : ''}`,
              type: 'button',
              draggable: 'true',
              'aria-label': `Dia ${positie + 1}: ${item.titel}${item.verborgen ? ' (wordt overgeslagen)' : ''}`,
              'aria-current': positie === api().staat.dia ? 'true' : null,
              onclick: (gebeurtenis) => {
                focusPlek = 'dia';
                if (gebeurtenis.shiftKey) {
                  const van = Math.min(api().staat.dia, positie);
                  const tot = Math.max(api().staat.dia, positie);
                  diaKeuze = Array.from({ length: tot - van + 1 }, (_, plek) => van + plek);
                  vulMiniaturen();
                  bouwLint();
                } else if (gebeurtenis.metaKey || gebeurtenis.ctrlKey) {
                  const huidig = diaKeuze.length > 1 ? diaKeuze : [api().staat.dia];
                  diaKeuze = huidig.includes(positie) ? huidig.filter((plek) => plek !== positie) : [...huidig, positie];
                  vulMiniaturen();
                  bouwLint();
                } else {
                  diaKeuze = [];
                  api().ga(positie);
                }
              },
              ondragstart: (gebeurtenis) => {
                sleepVan = positie;
                gebeurtenis.dataTransfer.effectAllowed = 'move';
                gebeurtenis.dataTransfer.setData('text/plain', String(positie));
              },
              ondragover: (gebeurtenis) => gebeurtenis.preventDefault(),
              ondrop: (gebeurtenis) => {
                gebeurtenis.preventDefault();
                if (sleepVan === null || sleepVan === positie) return;
                const [verplaatst] = aflevering.dias.splice(sleepVan, 1);
                aflevering.dias.splice(positie, 0, verplaatst);
                sleepVan = null;
                api().bewaar(true);
                api().ga(positie);
              },
            },
            maak('span', { class: 'pr-ed-mini-nr' }, String(positie + 1)),
            vak,
          );
          return maak('li', {}, knop);
        }),
      ),
    );
    PresentatieStage.pas(miniEl);
  };

  const puntenLijst = (voorwerp) => {
    const stappen = M.puntStappen(voorwerp) || [];
    const namen = M.regelsVan(voorwerp.html);
    const wijzig = (positie, waarde) => {
      const lijstje = Array.isArray(voorwerp.punten) ? voorwerp.punten.slice() : [];
      while (lijstje.length < namen.length) lijstje.push('klik');
      lijstje[positie] = waarde;
      voorwerp.punten = lijstje;
      wijzigd();
      tekenFrames();
      bouwPaneel();
    };
    return maak(
      'div',
      { class: 'pr-puntenlijst' },
      maak('span', { class: 'pr-groepkop' }, 'Volgorde van de punten'),
      ...namen.map((naam, positie) => {
        const veld = document.createElement('select');
        veld.className = 'pr-punt-keuze';
        veld.setAttribute('aria-label', `Start van punt ${positie + 1}`);
        [['klik', 'Bij klik'], ['met', 'Met vorige']].forEach(([waarde, tekst]) => {
          const optie = document.createElement('option');
          optie.value = waarde;
          optie.textContent = tekst;
          veld.append(optie);
        });
        veld.value = positie > 0 && (voorwerp.punten || [])[positie] === 'met' ? 'met' : 'klik';
        veld.disabled = positie === 0;
        veld.addEventListener('change', () => wijzig(positie, veld.value));
        return maak('div', { class: 'pr-punt-rij' }, maak('span', { class: 'pr-punt-stap', title: 'Klik nummer' }, String(stappen[positie] || '')), maak('span', { class: 'pr-punt-naam' }, naam || '…'), veld);
      }),
    );
  };

  const animatieVelden = (lijst) => {
    const eerste = lijst[0];
    const animatie = eerste.animatie || { soort: 'geen', stap: 0 };
    const metLijst = lijst.length === 1 && eerste.type === 'tekst' && eerste.opsomming;
    return maak(
      'section',
      { class: 'pr-editor-blok' },
      maak('h3', {}, 'Animatie'),
      keuze('Effect', animatie.soort, M.ANIMATIES, (waarde) => zetAnimatie({ soort: waarde })),
      animatie.soort !== 'geen' ? getal('Verschijnt bij klik nummer', animatie.stap, (waarde) => zetAnimatie({ stap: waarde }), { min: 1, stap: 1 }) : null,
      getal('Verdwijnt weer bij klik nummer (leeg is blijven staan)', animatie.weg, (waarde) => zetAnimatie({ weg: waarde }), { min: 1, stap: 1, leegToegestaan: true }),
      metLijst ? keuze('Tekst animeren', eerste.stapsgewijs ? 'perpunt' : 'samen', [['samen', 'Alles tegelijk'], ['perpunt', 'Per opsommingspunt']], (waarde) => stapsgewijsZetten(eerste, waarde === 'perpunt')) : null,
      metLijst && eerste.stapsgewijs ? puntenLijst(eerste) : null,
      maak('small', {}, 'De cijfertjes bij objecten in de dia laten zien bij welke klik ze verschijnen.'),
    );
  };

  const positieVelden = (voorwerp) => {
    const zet = (sleutel) => (waarde) => {
      voorwerp[sleutel] = sleutel === 'w' || sleutel === 'h' ? Math.max(4, waarde) : waarde;
      zetBox(voorwerp);
      if (voorwerp.type === 'vorm' || voorwerp.type === 'tabel') verversObject(voorwerp);
      tekenFrames();
      wijzigd();
      verversMiniatuur();
    };
    return maak(
      'section',
      { class: 'pr-editor-blok' },
      maak('h3', {}, 'Plek en grootte'),
      maak('div', { class: 'pr-velden-raster' },
        getal('Links', voorwerp.x, zet('x'), { stap: 1 }),
        getal('Boven', voorwerp.y, zet('y'), { stap: 1 }),
        getal('Breed', voorwerp.w, zet('w'), { min: 4, stap: 1 }),
        getal('Hoog', voorwerp.h, zet('h'), { min: 4, stap: 1 }),
        getal('Draaien (graden)', voorwerp.rot || 0, zet('rot'), { min: -180, max: 180, stap: 1 }),
      ),
    );
  };

  const kleurGroep = (label, huidig, bijKeuze) => maak('div', { class: 'pr-veldgroep' }, maak('span', { class: 'pr-groepkop' }, label), kleuren(label, huidig, bijKeuze));

  const zetSnij = (voorwerp, sleutel, procent) => {
    const oud = { l: 0, t: 0, r: 0, b: 0, ...(voorwerp.snij || {}) };
    const nieuw = { ...oud, [sleutel]: Math.min(0.8, Math.max(0, (Number(procent) || 0) / 100)) };
    if (nieuw.l + nieuw.r > 0.9) nieuw[sleutel] = 0.9 - (sleutel === 'l' ? nieuw.r : sleutel === 'r' ? nieuw.l : 0);
    if (nieuw.t + nieuw.b > 0.9) nieuw[sleutel] = Math.min(nieuw[sleutel], 0.9 - (sleutel === 't' ? nieuw.b : sleutel === 'b' ? nieuw.t : 0));
    const oudB = 1 - oud.l - oud.r;
    const oudH = 1 - oud.t - oud.b;
    const nieuwB = 1 - nieuw.l - nieuw.r;
    const nieuwH = 1 - nieuw.t - nieuw.b;
    const volB = voorwerp.w / oudB;
    const volH = voorwerp.h / oudH;
    voorwerp.x = Math.round(voorwerp.x + (nieuw.l - oud.l) * volB);
    voorwerp.y = Math.round(voorwerp.y + (nieuw.t - oud.t) * volH);
    voorwerp.w = Math.max(20, Math.round(nieuwB * volB));
    voorwerp.h = Math.max(20, Math.round(nieuwH * volH));
    if (nieuw.l || nieuw.t || nieuw.r || nieuw.b) voorwerp.snij = nieuw;
    else delete voorwerp.snij;
    zetBox(voorwerp);
    verversObject(voorwerp);
    tekenFrames();
    wijzigd();
    bouwPaneel();
    verversMiniatuur();
  };

  const bijsnijdVelden = (voorwerp) => {
    if (voorwerp.type !== 'beeld') return [];
    const snij = { l: 0, t: 0, r: 0, b: 0, ...(voorwerp.snij || {}) };
    const procent = (sleutel) => Math.round(snij[sleutel] * 100);
    const wijzig = (sleutel, waarde) => {
      voorwerp[sleutel] = waarde;
      verversObject(voorwerp);
      wijzigd();
      verversMiniatuur();
    };
    return [
      maak('h3', {}, 'Bijsnijden'),
      maak('div', { class: 'pr-velden-raster' },
        getal('Links (%)', procent('l'), (waarde) => zetSnij(voorwerp, 'l', waarde), { min: 0, max: 80, stap: 1 }),
        getal('Rechts (%)', procent('r'), (waarde) => zetSnij(voorwerp, 'r', waarde), { min: 0, max: 80, stap: 1 }),
        getal('Boven (%)', procent('t'), (waarde) => zetSnij(voorwerp, 't', waarde), { min: 0, max: 80, stap: 1 }),
        getal('Onder (%)', procent('b'), (waarde) => zetSnij(voorwerp, 'b', waarde), { min: 0, max: 80, stap: 1 }),
      ),
      voorwerp.snij ? maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => {
        ['l', 't', 'r', 'b'].forEach((sleutel) => zetSnij(voorwerp, sleutel, 0));
      } }, 'Bijsnijden ongedaan maken') : null,
      keuze('Vorm van het beeld', voorwerp.masker || 'geen', [['geen', 'Rechthoek'], ['afgerond', 'Afgeronde hoeken'], ['rond', 'Rond of ovaal']], (waarde) => wijzig('masker', waarde)),
      kleurGroep('Rand om het beeld', voorwerp.rand, (waarde) => {
        voorwerp.rand = waarde;
        if (!voorwerp.randdikte) voorwerp.randdikte = 8;
        verversObject(voorwerp);
        wijzigd();
        bouwPaneel();
      }),
      getal('Randdikte (0 is geen rand)', voorwerp.randdikte || 0, (waarde) => wijzig('randdikte', Math.max(0, waarde)), { min: 0, stap: 1 }),
    ];
  };

  const effectVelden = (voorwerp) => {
    if (voorwerp.type === 'timer' || voorwerp.type === 'simulatie') return [];
    const wijzig = (sleutel, waarde) => {
      if (waarde === undefined) delete voorwerp[sleutel];
      else voorwerp[sleutel] = waarde;
      verversObject(voorwerp);
      wijzigd();
      verversMiniatuur();
    };
    return [
      maak('h3', {}, 'Effecten'),
      voorwerp.type === 'vorm' ? null : keuze('Doorzichtigheid', String(voorwerp.dekking === undefined ? 1 : voorwerp.dekking), [['1', 'Niet doorzichtig'], ['0.75', 'Een beetje'], ['0.5', 'Half'], ['0.25', 'Heel doorzichtig']], (waarde) => wijzig('dekking', Number(waarde) === 1 ? undefined : Number(waarde))),
      keuze('Schaduw', voorwerp.schaduw || 'geen', [['geen', 'Geen schaduw'], ['zacht', 'Zachte schaduw'], ['sterk', 'Sterke schaduw']], (waarde) => wijzig('schaduw', waarde === 'geen' ? undefined : waarde)),
    ];
  };

  const typeVelden = (voorwerp) => [...typeVeldenBasis(voorwerp), ...bijsnijdVelden(voorwerp), ...effectVelden(voorwerp)].filter(Boolean);

  const typeVeldenBasis = (voorwerp) => {
    const wijzig = (sleutel, waarde, ververs = true) => {
      voorwerp[sleutel] = waarde;
      if (ververs) verversObject(voorwerp);
      wijzigd();
      verversMiniatuur();
    };
    const wijzigKleur = (sleutel) => (waarde) => {
      wijzig(sleutel, waarde);
      bouwPaneel();
    };
    if (voorwerp.type === 'tekst') {
      return [
        keuze('Verticaal in het vak', voorwerp.verticaal || 'boven', [['boven', 'Boven'], ['midden', 'Midden'], ['onder', 'Onder']], (waarde) => {
          voorwerp.verticaal = waarde;
          const knoop = knoopVan(voorwerp.id);
          if (knoop) PresentatieStage.zetTekstStijl(knoop.querySelector('.pr-inh'), voorwerp);
          wijzigd();
          verversMiniatuur();
        }),
        keuze('Regelafstand', String(voorwerp.regelafstand || 1.25), [['1', 'Dicht op elkaar'], ['1.25', 'Normaal'], ['1.5', 'Ruim'], ['2', 'Heel ruim']], (waarde) => {
          voorwerp.regelafstand = Number(waarde);
          const knoop = knoopVan(voorwerp.id);
          if (knoop) PresentatieStage.zetTekstStijl(knoop.querySelector('.pr-inh'), voorwerp);
          wijzigd();
          verversMiniatuur();
        }),
        voorwerp.opsomming ? keuze('Opsommingsteken', voorwerp.teken || 'bol', [['bol', 'Bolletjes'], ['nummer', 'Nummers'], ['vierkant', 'Vierkantjes'], ['streep', 'Streepjes'], ['geen', 'Geen teken']], (waarde) => wijzig('teken', waarde)) : null,
        maak('small', {}, 'Tip: klik op de tekst om erin te typen. Met Escape stop je het typen, daarna kun je het hele vak opmaken. In een lijst springt Tab het punt in en Shift+Tab weer terug.'),
      ];
    }
    if (voorwerp.type === 'beeld' || voorwerp.type === 'film') {
      return [
        maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => wisselMedia(voorwerp) }, voorwerp.type === 'film' ? 'Ander filmpje kiezen' : 'Ander beeld kiezen'),
        maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => kaderAanpassen(voorwerp) }, 'Kader aanpassen aan het beeld'),
        keuze('Weergave', voorwerp.passen === 'vullen' ? 'vullen' : 'passen', [['passen', 'Hele beeld tonen'], ['vullen', 'Vak vullen (randen worden afgesneden)']], (waarde) => wijzig('passen', waarde)),
        voorwerp.type === 'film' ? vink('Toon afspeelknoppen', voorwerp.bediening, (aan) => wijzig('bediening', aan), 'Het filmpje start altijd vanzelf, zonder geluid.') : null,
        invoer('Beschrijving voor screenreaders (mag leeg)', voorwerp.alt, (waarde) => wijzig('alt', waarde, false)),
      ];
    }
    if (voorwerp.type === 'vorm') {
      const lijn = voorwerp.vorm === 'lijn';
      return [
        kleurGroep(lijn ? 'Kleur van de lijn' : 'Vulling', voorwerp.vulling, wijzigKleur('vulling')),
        lijn ? getal('Dikte', voorwerp.randdikte || 10, (waarde) => wijzig('randdikte', Math.max(2, waarde)), { min: 2, stap: 1 }) : null,
        lijn ? null : kleurGroep('Rand', voorwerp.rand, (waarde) => {
          voorwerp.rand = waarde;
          if (!voorwerp.randdikte) voorwerp.randdikte = 6;
          verversObject(voorwerp);
          wijzigd();
          bouwPaneel();
        }),
        lijn ? null : getal('Randdikte (0 is geen rand)', voorwerp.randdikte || 0, (waarde) => wijzig('randdikte', Math.max(0, waarde)), { min: 0, stap: 1 }),
        voorwerp.vorm === 'rechthoek' ? getal('Afgeronde hoeken', voorwerp.afronding || 0, (waarde) => wijzig('afronding', Math.max(0, waarde)), { min: 0, stap: 1 }) : null,
        keuze('Doorzichtigheid', String(voorwerp.dekking === undefined ? 1 : voorwerp.dekking), [['1', 'Niet doorzichtig'], ['0.75', 'Een beetje'], ['0.5', 'Half'], ['0.25', 'Heel doorzichtig'], ['0.1', 'Bijna onzichtbaar']], (waarde) => wijzig('dekking', Number(waarde))),
      ];
    }
    if (voorwerp.type === 'tabel') {
      const rijen = voorwerp.rijen;
      const wijzigTabel = () => {
        verversObject(voorwerp);
        wijzigd();
        bouwPaneel();
        verversMiniatuur();
      };
      return [
        maak('div', { class: 'pr-editor-knoppen' },
          maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => { rijen.push(rijen[0].map(() => '')); wijzigTabel(); } }, '+ Rij'),
          maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', disabled: rijen.length < 2 ? '' : null, onclick: () => { rijen.pop(); wijzigTabel(); } }, '− Rij'),
          maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => { rijen.forEach((rij) => rij.push('')); wijzigTabel(); } }, '+ Kolom'),
          maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', disabled: rijen[0].length < 2 ? '' : null, onclick: () => { rijen.forEach((rij) => rij.pop()); wijzigTabel(); } }, '− Kolom'),
        ),
        vink('Eerste rij is een kop', voorwerp.kop, (aan) => wijzig('kop', aan)),
        getal('Lettergrootte', voorwerp.grootte, (waarde) => wijzig('grootte', Math.max(8, waarde)), { min: 8, stap: 1 }),
        kleurGroep('Kleur van de lijnen', voorwerp.lijnkleur, wijzigKleur('lijnkleur')),
        maak('small', {}, 'Klik op een cel van de geselecteerde tabel om erin te typen.'),
      ];
    }
    if (voorwerp.type === 'knop') {
      return [
        invoer('Tekst op de knop', voorwerp.tekst, (waarde) => wijzig('tekst', waarde)),
        invoer('Waar gaat de link naartoe?', voorwerp.href, (waarde) => wijzig('href', waarde, false), { plaats: 'https://…', hint: 'Op de beamer is de knop alleen te zien. Klik hem aan op je eigen scherm.' }),
        kleurGroep('Kleur van de knop', voorwerp.vulling, wijzigKleur('vulling')),
        getal('Lettergrootte', voorwerp.grootte, (waarde) => wijzig('grootte', Math.max(8, waarde)), { min: 8, stap: 1 }),
      ];
    }
    if (voorwerp.type === 'grafiek') {
      return [
        keuze('Soort grafiek', voorwerp.soort || 'staaf', M.GRAFIEKSOORTEN, (waarde) => wijzig('soort', waarde)),
        invoer('Titel', voorwerp.titel, (waarde) => wijzig('titel', waarde)),
        maak('div', { class: 'pr-editor-knoppen' }, maak('button', { class: 'pr-knop pr-knop-klein', type: 'button', onclick: () => grafiekGegevens(voorwerp) }, 'Gegevens aanpassen…')),
        getal('Lettergrootte', voorwerp.grootte, (waarde) => wijzig('grootte', Math.max(10, waarde)), { min: 10, stap: 1 }),
        kleurGroep('Tekstkleur', voorwerp.kleur, wijzigKleur('kleur')),
      ];
    }
    if (voorwerp.type === 'simulatie') {
      return [
        keuze('Welke simulatie?', voorwerp.pad, SIMULATIES, (waarde) => wijzig('pad', waarde, false)),
        invoer('Tekst op de startknop', voorwerp.knop, (waarde) => wijzig('knop', waarde)),
      ];
    }
    return [maak('small', {}, 'De timer van de aflevering. De duur stel je in bij het tabblad Aflevering.')];
  };

  const bouwPaneel = () => {
    if (!paneelEl) return;
    const aflevering = gegevensVan();
    const huidig = dia();
    const admin = api().aangepast.admin;
    const lijst = gekozenObjecten();
    const tabs = [['object', 'Object'], ['dia', 'Dia'], ['aflevering', 'Aflevering'], ['versie', 'Versie']];
    const oudeScroll = paneelEl.querySelector('.pr-editor-scroll');
    const scrollPositie = oudeScroll ? oudeScroll.scrollTop : 0;
    const NAMEN = { tekst: 'Tekstvak', beeld: 'Afbeelding', film: 'Filmpje', vorm: 'Vorm', tabel: 'Tabel', knop: 'Knop', simulatie: 'Live simulatie', timer: 'Timer', grafiek: 'Grafiek' };

    const inhoud = {
      object: () => {
        if (!lijst.length) {
          return [maak('p', { class: 'pr-editor-tip' }, 'Klik op iets in de dia om het aan te passen. Sleep om te verplaatsen. Houd Shift ingedrukt om meer objecten te kiezen, of sleep een kader om ze heen. Nieuwe dingen voeg je toe via Invoegen in het lint.')];
        }
        const eerste = lijst[0];
        return [
          maak('h3', {}, lijst.length === 1 ? NAMEN[eerste.type] : `${lijst.length} objecten gekozen`),
          lijst.length === 1 ? positieVelden(eerste) : maak('small', {}, 'Sleep de hoekpunten om alle gekozen objecten samen groter of kleiner te maken.'),
          ...(lijst.length === 1 ? typeVelden(eerste) : []),
          animatieVelden(lijst),
        ];
      },
      dia: () => [
        maak('h3', {}, `Dia ${api().staat.dia + 1}`),
        invoer('Naam van de dia', huidig.titel, (waarde) => { huidig.titel = waarde; wijzigd(); }, { hint: 'Deze naam zie je in het overzicht en bij je eigen notities.' }),
        keuze('Overgang naar deze dia', huidig.overgang || 'geen', M.OVERGANGEN, (waarde) => { huidig.overgang = waarde; wijzigd(); bouwLint(); }),
        vink('Deze dia overslaan tijdens presenteren', huidig.verborgen, (aan) => {
          if (aan) huidig.verborgen = true;
          else delete huidig.verborgen;
          wijzigd();
          vulMiniaturen();
          bouwLint();
        }),
        maak('section', { class: 'pr-editor-blok' },
          maak('h3', {}, 'Notities voor jou'),
          invoer('Standaardnotitie (staat nooit op de beamer)', huidig.notitie, (waarde) => { huidig.notitie = waarde; wijzigd(); }, { lang: true, rijen: 6 }),
        ),
      ],
      aflevering: () => [
        invoer('Naam van de aflevering', aflevering.titel, (waarde) => { aflevering.titel = waarde; wijzigd(); }),
        invoer('Duur in minuten (voor het menu)', aflevering.duur, (waarde) => { aflevering.duur = Math.max(0, Number(waarde) || 0); wijzigd(); }, { soort: 'number', min: 0 }),
        invoer('Timer in minuten (0 is geen timer)', aflevering.timer || 0, (waarde) => {
          const minuten = Math.max(0, Number(waarde) || 0);
          if (minuten) aflevering.timer = minuten;
          else delete aflevering.timer;
          api().vergeetTimer(aflevering.id);
          wijzigd();
        }, { soort: 'number', min: 0, hint: 'Zet de timer zelf op een dia via Invoegen en dan Timer.' }),
        invoer('Symbool of emoji', aflevering.symbool, (waarde) => { aflevering.symbool = waarde; wijzigd(); }),
        maak('button', { class: 'pr-knop pr-editor-gevaar-knop', type: 'button', onclick: verwijderAflevering }, 'Verwijder deze aflevering'),
      ],
      versie: () => [
        maak('p', { class: 'pr-editor-tip' }, admin ? 'Je werkt in het gedeelde concept. Docenten zien je wijzigingen pas nadat een beheerder het concept publiceert.' : 'Je aanpassingen worden vanzelf bewaard in je account. Alleen jij ziet jouw versie. Wil je hem delen? Stel hem dan voor als standaard.'),
        admin ? maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => PresentatieBeheer.open() }, 'Publiceren en beheer') : maak('button', { class: 'pr-knop pr-knop-aan', type: 'button', onclick: () => api().stelVoor() }, 'Stel voor als standaard'),
        maak('button', { class: 'pr-knop', type: 'button', onclick: () => api().download() }, admin ? 'Download concept' : 'Download mijn versie'),
        maak('button', { class: 'pr-knop pr-knop-stil', type: 'button', onclick: async () => {
          if (await Dialoog.bevestig(api().herstelBevestiging(), { titel: admin ? 'Concept weggooien' : 'Terug naar standaard', ok: 'Ja, doe maar', annuleer: 'Nee, laat maar', gevaar: true })) api().herstel();
        } }, admin ? 'Concept weggooien' : 'Terug naar standaard'),
        maak('details', { class: 'pr-editor-blok' },
          maak('summary', {}, 'Bestand laden'),
          maak('small', {}, 'Laad een versie die je (of een collega) eerder met "Download" hebt bewaard.'),
          maak('button', { class: 'pr-knop', type: 'button', onclick: () => bestandKiezer.click() }, 'Kies een bestand'),
          bestandKiezer,
        ),
      ],
    };

    paneelEl.replaceChildren(
      maak(
        'div',
        { class: 'pr-editor-tabs', role: 'tablist' },
        ...tabs.map(([sleutel, naam]) => maak('button', {
          class: `pr-editor-tab${paneelTab === sleutel ? ' pr-editor-tab-actief' : ''}`,
          type: 'button',
          role: 'tab',
          'aria-selected': String(paneelTab === sleutel),
          onclick: () => {
            paneelTab = sleutel;
            bouwPaneel();
          },
        }, naam)),
      ),
      maak('div', { class: 'pr-editor-scroll' }, ...inhoud[paneelTab]().filter(Boolean)),
    );
    const nieuweScroll = paneelEl.querySelector('.pr-editor-scroll');
    if (nieuweScroll) nieuweScroll.scrollTop = scrollPositie;
  };

  const onderdelen = () => {
    const sleutel = `${gegevensVan().id}|${api().staat.dia}`;
    if (sleutel !== sleutelDia) {
      gekozen = [];
      bewerktId = null;
      bewerktCel = null;
      sleutelDia = sleutel;
    }
    gekozen = gekozen.filter((id) => Boolean(vind(id)));
    pasThema();
    lintEl = maak('div', { class: 'pr-ed-lint' });
    miniEl = maak('nav', { class: 'pr-ed-minis', 'aria-label': 'Dia’s van deze aflevering', onfocusin: () => { focusPlek = 'dia'; } });
    paneelEl = maak('aside', { class: 'pr-ed-paneel', 'aria-label': 'Eigenschappen' });
    bouwLint();
    vulMiniaturen();
    bouwPaneel();
    return { lint: lintEl, miniaturen: miniEl, paneel: paneelEl };
  };

  let rechtsMenuEl = null;

  const sluitRechtsMenu = () => {
    if (rechtsMenuEl) rechtsMenuEl.remove();
    rechtsMenuEl = null;
  };

  const toonRechtsMenu = (x, y, regels, naam, behoudFocus = false) => {
    sluitRechtsMenu();
    const menu = maak('div', { class: 'pr-kaartmenu pr-rechtsmenu', role: 'menu', 'aria-label': naam });
    regels.forEach((regel) => {
      if (regel === '-') {
        menu.append(maak('div', { class: 'pr-menu-streep', role: 'separator' }));
        return;
      }
      const knop = maak(
        'button',
        { class: `pr-kaartmenu-item pr-rechtsmenu-item${regel.gevaar ? ' pr-kaartmenu-gevaar' : ''}`, type: 'button', role: 'menuitem', ...(regel.uit ? { disabled: '' } : {}) },
        maak('span', {}, regel.tekst),
        ...(regel.toets ? [maak('span', { class: 'pr-menu-toets' }, regel.toets)] : []),
      );
      if (behoudFocus) knop.addEventListener('mousedown', (gebeurtenis) => gebeurtenis.preventDefault());
      knop.addEventListener('click', () => {
        sluitRechtsMenu();
        regel.actie();
      });
      menu.append(knop);
    });
    document.body.append(menu);
    const breed = menu.offsetWidth;
    const hoog = menu.offsetHeight;
    menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - breed - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - hoog - 8))}px`;
    rechtsMenuEl = menu;
    const eerste = menu.querySelector('button:not(:disabled)');
    if (eerste && !behoudFocus) eerste.focus();
  };


  const objectMenu = (x, y) => {
    const lijst = gekozenObjecten();
    const meer = lijst.length > 1;
    const tekst = lijst.length === 1 && TEKSTTYPES.includes(lijst[0].type) && lijst[0].type === 'tekst';
    const heeftTekst = lijst.some((voorwerp) => voorwerp.type === 'tekst');
    const gegroepeerd = lijst.some((voorwerp) => voorwerp.groep);
    toonRechtsMenu(x, y, [
      ...(tekst ? [{ tekst: 'Tekst bewerken', toets: 'Enter', actie: () => startTekstBewerken(lijst[0], null) }, '-'] : []),
      { tekst: 'Knippen', toets: `${MOD}${MAC ? '' : '+'}X`, actie: () => kopieerObjecten(true) },
      { tekst: 'Kopiëren', toets: `${MOD}${MAC ? '' : '+'}C`, actie: () => kopieerObjecten(false) },
      { tekst: 'Plakken', toets: `${MOD}${MAC ? '' : '+'}V`, uit: !klem, actie: plakKlem },
      { tekst: 'Dupliceren', toets: `${MOD}${MAC ? '' : '+'}D`, actie: dupliceer },
      '-',
      { tekst: 'Vooraan', actie: () => rangschik('vooraan') },
      { tekst: 'Naar voren', actie: () => rangschik('voren') },
      { tekst: 'Naar achteren', actie: () => rangschik('achter') },
      { tekst: 'Achteraan', actie: () => rangschik('achteraan') },
      '-',
      { tekst: 'Links uitlijnen op de dia', actie: () => uitlijnen('links') },
      { tekst: 'Horizontaal centreren', actie: () => uitlijnen('midden') },
      { tekst: 'Rechts uitlijnen op de dia', actie: () => uitlijnen('rechts') },
      ...(meer || gegroepeerd ? [{ tekst: meer && !gegroepeerd ? 'Groeperen' : 'Groep losmaken', toets: `${MOD}${MAC ? '' : '+'}${meer && !gegroepeerd ? '' : '⇧'}G`, actie: meer && !gegroepeerd ? groepeer : losmaken }] : []),
      '-',
      ...(heeftTekst ? [{ tekst: 'Vet', toets: `${MOD}${MAC ? '' : '+'}B`, actie: () => opmaakKnop('bold') }, { tekst: 'Cursief', toets: `${MOD}${MAC ? '' : '+'}I`, actie: () => opmaakKnop('italic') }, { tekst: 'Letters groter', actie: () => groterKleiner(1.1) }, { tekst: 'Letters kleiner', actie: () => groterKleiner(0.9) }] : []),
      { tekst: 'Opmaak kopiëren', toets: `${MOD}${MAC ? '' : '+'}⇧C`, actie: kopieerOpmaak },
      { tekst: 'Opmaak plakken', toets: `${MOD}${MAC ? '' : '+'}⇧V`, actie: () => plakOpmaak(gekozenObjecten()) },
      '-',
      { tekst: 'Verwijderen', toets: 'Del', gevaar: true, actie: verwijderGekozen },
    ], 'Object');
  };

  const tekstMenu = (x, y) => {
    const heeftSelectie = String(window.getSelection()).length > 0;
    const uitvoeren = (opdracht) => () => document.execCommand(opdracht);
    toonRechtsMenu(x, y, [
      { tekst: 'Knippen', toets: `${MOD}${MAC ? '' : '+'}X`, uit: !heeftSelectie, actie: uitvoeren('cut') },
      { tekst: 'Kopiëren', toets: `${MOD}${MAC ? '' : '+'}C`, uit: !heeftSelectie, actie: uitvoeren('copy') },
      { tekst: 'Plakken', toets: `${MOD}${MAC ? '' : '+'}V`, actie: () => {
        if (!navigator.clipboard || !navigator.clipboard.readText) return;
        navigator.clipboard.readText().then((tekst) => document.execCommand('insertText', false, tekst)).catch(() => {});
      } },
      { tekst: 'Alles selecteren', toets: `${MOD}${MAC ? '' : '+'}A`, actie: uitvoeren('selectAll') },
      '-',
      { tekst: 'Vet', toets: `${MOD}${MAC ? '' : '+'}B`, actie: uitvoeren('bold') },
      { tekst: 'Cursief', toets: `${MOD}${MAC ? '' : '+'}I`, actie: uitvoeren('italic') },
      { tekst: 'Onderstrepen', toets: `${MOD}${MAC ? '' : '+'}U`, actie: uitvoeren('underline') },
    ], 'Tekst', true);
  };

  const leegMenu = (x, y) => {
    toonRechtsMenu(x, y, [
      { tekst: 'Plakken', toets: `${MOD}${MAC ? '' : '+'}V`, uit: !klem, actie: plakKlem },
      { tekst: 'Alles selecteren', toets: `${MOD}${MAC ? '' : '+'}A`, actie: () => kies(dia().objecten.map((voorwerp) => voorwerp.id)) },
      '-',
      { tekst: 'Nieuwe dia', toets: `${MOD}${MAC ? '' : '+'}M`, actie: diaToevoegen },
      { tekst: 'Deze dia dupliceren', actie: diaKopieren },
    ], 'Dia');
  };

  const diaMenu = (x, y) => {
    const aflevering = gegevensVan();
    const posities = gekozenDias();
    const eerste = posities[0];
    const laatste = posities[posities.length - 1];
    const meer = posities.length > 1;
    const huidig = aflevering.dias[api().staat.dia];
    toonRechtsMenu(x, y, [
      { tekst: 'Nieuwe dia', toets: `${MOD}${MAC ? '' : '+'}M`, actie: diaToevoegen },
      { tekst: meer ? 'Dia’s dupliceren' : 'Dia dupliceren', toets: `${MOD}${MAC ? '' : '+'}D`, actie: meer ? () => { kopieerDias(false); plakDias(); } : diaKopieren },
      '-',
      { tekst: 'Knippen', toets: `${MOD}${MAC ? '' : '+'}X`, actie: () => kopieerDias(true) },
      { tekst: 'Kopiëren', toets: `${MOD}${MAC ? '' : '+'}C`, actie: () => kopieerDias(false) },
      { tekst: 'Plakken', toets: `${MOD}${MAC ? '' : '+'}V`, uit: !diaKlem, actie: plakDias },
      '-',
      { tekst: 'Omhoog verplaatsen', uit: meer || eerste === 0, actie: () => verplaatsDia(eerste, -1) },
      { tekst: 'Omlaag verplaatsen', uit: meer || laatste === aflevering.dias.length - 1, actie: () => verplaatsDia(laatste, 1) },
      { tekst: huidig.verborgen ? 'Niet meer overslaan tijdens presenteren' : 'Overslaan tijdens presenteren', uit: meer, actie: () => {
        if (huidig.verborgen) delete huidig.verborgen;
        else huidig.verborgen = true;
        api().bewaar(true);
        api().toon();
      } },
      '-',
      { tekst: meer ? 'Dia’s verwijderen' : 'Dia verwijderen', toets: 'Del', gevaar: true, actie: () => verwijderDias(false) },
    ], 'Dia in de lijst');
  };

  const bijRechtsklik = (gebeurtenis) => {
    if (!open || !api().staat.bewerken) return;
    const doel = gebeurtenis.target;
    if (!doel.closest) return;
    if (doel.closest('input, textarea, select')) return;
    if (doel.closest('[contenteditable="true"]')) {
      gebeurtenis.preventDefault();
      tekstMenu(gebeurtenis.clientX, gebeurtenis.clientY);
      return;
    }
    if (vlakEl && vlakEl.contains(doel) && doel.closest('.pr-sel') && gekozenObjecten().length) {
      gebeurtenis.preventDefault();
      focusPlek = 'object';
      objectMenu(gebeurtenis.clientX, gebeurtenis.clientY);
      return;
    }
    const knoop = doel.closest('.pr-obj');
    const mini = doel.closest('.pr-ed-mini');
    if (knoop && vlakEl && vlakEl.contains(knoop)) {
      gebeurtenis.preventDefault();
      const voorwerp = vind(knoop.dataset.id);
      if (!voorwerp) return;
      focusPlek = 'object';
      if (!gekozen.includes(voorwerp.id)) kies(metGroep([voorwerp.id]));
      objectMenu(gebeurtenis.clientX, gebeurtenis.clientY);
    } else if (mini && miniEl && miniEl.contains(mini)) {
      gebeurtenis.preventDefault();
      focusPlek = 'dia';
      const lijst = [...miniEl.querySelectorAll('.pr-ed-mini')];
      const positie = lijst.indexOf(mini);
      if (positie < 0) return;
      const keuze = diaKeuze.length > 1 ? diaKeuze : [];
      if (!keuze.includes(positie)) {
        diaKeuze = [];
        api().ga(positie);
      }
      diaMenu(gebeurtenis.clientX, gebeurtenis.clientY);
    } else if (vlakEl && vlakEl.contains(doel)) {
      gebeurtenis.preventDefault();
      focusPlek = 'object';
      kies([]);
      leegMenu(gebeurtenis.clientX, gebeurtenis.clientY);
    }
  };

  document.addEventListener('contextmenu', bijRechtsklik);
  document.addEventListener('pointerdown', (gebeurtenis) => {
    if (rechtsMenuEl && !gebeurtenis.target.closest('.pr-rechtsmenu')) sluitRechtsMenu();
  }, true);
  document.addEventListener('keydown', (gebeurtenis) => {
    if (gebeurtenis.key === 'Escape' && rechtsMenuEl) {
      sluitRechtsMenu();
      gebeurtenis.stopPropagation();
    }
  }, true);

  let zoom = 1;
  let zoomZet = () => {};
  const ZOOM_MIN = 0.25;
  const ZOOM_MAX = 3;

  const zoomBalk = (podium) => {
    const houder = podium.querySelector('.pr-vh');
    const schuif = maak('input', { class: 'pr-zoom-schuif', type: 'range', min: String(ZOOM_MIN * 100), max: String(ZOOM_MAX * 100), step: '5', 'aria-label': 'Inzoomen op de dia' });
    const getal = maak('span', { class: 'pr-zoom-getal', 'aria-live': 'polite' });
    const zet = (nieuw, ankerX, ankerY) => {
      const oud = zoom;
      zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(nieuw * 100) / 100));
      const vlak = houder.querySelector('.pr-vlak');
      const voorBreed = vlak.offsetWidth;
      const voorHoog = vlak.offsetHeight;
      const doos = houder.getBoundingClientRect();
      const px = ankerX === undefined ? doos.width / 2 : ankerX - doos.left;
      const py = ankerY === undefined ? doos.height / 2 : ankerY - doos.top;
      const relX = voorBreed ? (houder.scrollLeft + px - vlak.offsetLeft) / voorBreed : 0.5;
      const relY = voorHoog ? (houder.scrollTop + py - vlak.offsetTop) / voorHoog : 0.5;
      houder.dataset.zoom = String(zoom);
      PresentatieStage.pas(podium);
      if (zoom !== oud) {
        houder.scrollLeft = vlak.offsetLeft + relX * vlak.offsetWidth - px;
        houder.scrollTop = vlak.offsetTop + relY * vlak.offsetHeight - py;
      }
      schuif.value = String(Math.round(zoom * 100));
      getal.textContent = `${Math.round(zoom * 100)}%`;
    };
    zoomZet = (waarde) => zet(waarde);
    const stap = (richting) => zet(zoom * (richting > 0 ? 1.15 : 1 / 1.15));
    schuif.addEventListener('input', () => zet(Number(schuif.value) / 100));
    houder.addEventListener(
      'wheel',
      (gebeurtenis) => {
        gebeurtenis.preventDefault();
        const beweging = Math.max(-60, Math.min(60, gebeurtenis.deltaMode === 1 ? gebeurtenis.deltaY * 20 : gebeurtenis.deltaY));
        zet(zoom * Math.exp(-beweging * 0.006), gebeurtenis.clientX, gebeurtenis.clientY);
      },
      { passive: false },
    );
    let gebaarStart = 1;
    houder.addEventListener('gesturestart', (gebeurtenis) => {
      gebeurtenis.preventDefault();
      gebaarStart = zoom;
    });
    houder.addEventListener('gesturechange', (gebeurtenis) => {
      gebeurtenis.preventDefault();
      zet(gebaarStart * gebeurtenis.scale, gebeurtenis.clientX, gebeurtenis.clientY);
    });
    const balk = maak(
      'div',
      { class: 'pr-zoom', role: 'group', 'aria-label': 'Zoomen' },
      maak('button', { class: 'pr-zoom-knop', type: 'button', title: 'Uitzoomen', 'aria-label': 'Uitzoomen', onclick: () => stap(-1) }, '−'),
      schuif,
      maak('button', { class: 'pr-zoom-knop', type: 'button', title: 'Inzoomen', 'aria-label': 'Inzoomen', onclick: () => stap(1) }, '+'),
      getal,
      maak('button', { class: 'pr-zoom-passen', type: 'button', title: 'Hele dia passend in beeld', onclick: () => zet(1) }, 'Passend'),
    );
    podium.append(balk);
    houder.dataset.zoom = String(zoom);
    schuif.value = String(Math.round(zoom * 100));
    getal.textContent = `${Math.round(zoom * 100)}%`;
  };

  const koppel = (podium) => {
    zoomBalk(podium);
    vlakEl = podium.querySelector('.pr-vlak');
    stageEl = podium.querySelector('.pr-stage');
    lagenEl = maak('div', { class: 'pr-lagen' });
    vlakEl.append(lagenEl);
    PresentatieStage.pas(podium);
    bewerktId = null;
    bewerktCel = null;
    tekenFrames();
    vlakEl.addEventListener('pointerdown', begin);
    vlakEl.addEventListener('dblclick', dubbelKlik);
    vlakEl.addEventListener('input', bijInvoer);
    vlakEl.addEventListener('focusout', bijFocusUit);
    vlakEl.addEventListener('keydown', bijToetsInTekst, true);
    vlakEl.addEventListener('paste', bijPlakken);
  };

  const groterKleiner = (factor) => {
    const eerste = gekozenObjecten().find((voorwerp) => TEKSTTYPES.includes(voorwerp.type));
    if (!eerste) return;
    zetEigenschap('grootte', Math.min(400, Math.max(8, Math.round((eerste.grootte || 56) * factor))), TEKSTTYPES);
    bouwLint();
  };

  const volgendeObject = (richting) => {
    const lijst = dia().objecten;
    if (!lijst.length) return;
    const huidig = enkel() ? lijst.indexOf(enkel()) : richting > 0 ? -1 : 0;
    const volgende = lijst[(huidig + richting + lijst.length) % lijst.length];
    kies(metGroep([volgende.id]));
  };

  const bijToets = (gebeurtenis) => {
    if (!open || !api().staat.bewerken || !stageEl) return;
    if (document.querySelector('.dialoog-sluier')) return;
    const doel = gebeurtenis.target;
    const toets = gebeurtenis.key;
    const modifier = gebeurtenis.metaKey || gebeurtenis.ctrlKey;
    const letter = toets.length === 1 ? toets.toLowerCase() : toets;
    if (doel.isContentEditable) return;
    if (doel.closest && doel.closest('input, textarea, select')) {
      const inLint = doel.closest('.pr-ed-lint, .pr-ed-paneel');
      if (!(inLint && modifier && !gebeurtenis.altKey && !gebeurtenis.shiftKey && ['b', 'i', 'u'].includes(letter) && doel.tagName !== 'TEXTAREA' && doel.type !== 'text')) return;
    }
    const inDia = focusPlek === 'dia';
    if (toets === 'F1' || (toets === '?' && !modifier)) {
      gebeurtenis.preventDefault();
      toonSneltoetsen();
      return;
    }
    if (toets === 'F5') {
      gebeurtenis.preventDefault();
      stopBewerken();
      api().presenteer(gebeurtenis.shiftKey);
      return;
    }
    if (modifier) {
      if (letter === 'z') (gebeurtenis.shiftKey ? doeOpnieuw : doeOngedaan)();
      else if (letter === 'y') doeOpnieuw();
      else if (letter === 'c' && gebeurtenis.shiftKey) kopieerOpmaak();
      else if (letter === 'v' && gebeurtenis.shiftKey) plakOpmaak(gekozenObjecten());
      else if (letter === 'c') (inDia ? kopieerDias(false) : kopieerObjecten(false));
      else if (letter === 'x') (inDia ? kopieerDias(true) : kopieerObjecten(true));
      else if (letter === 'v') return;
      else if (letter === 'd') (inDia ? (() => { diaKopieren(); })() : dupliceer());
      else if (letter === 'a') {
        if (inDia) {
          diaKeuze = gegevensVan().dias.map((_, positie) => positie);
          vulMiniaturen();
        } else {
          kies(dia().objecten.map((voorwerp) => voorwerp.id));
        }
      } else if (letter === 'g') (gebeurtenis.shiftKey ? losmaken : groepeer)();
      else if (letter === 'b') opmaakKnop('bold');
      else if (letter === 'i') opmaakKnop('italic');
      else if (letter === 'u') opmaakKnop('underline');
      else if (letter === 'e') zetEigenschap('uitlijn', 'midden', ['tekst']);
      else if (letter === 'l') zetEigenschap('uitlijn', 'links', ['tekst']);
      else if (letter === 'r') zetEigenschap('uitlijn', 'rechts', ['tekst']);
      else if (toets === ']' || toets === '>' || toets === '.') groterKleiner(1.1);
      else if (toets === '[' || toets === '<' || toets === ',') groterKleiner(0.9);
      else if (letter === 'm') nieuweDiaViaToets();
      else if (letter === 's') bewaarMelding();
      else if (toets.startsWith('Arrow') && gekozen.length) {
        verplaatsMetToets(toets, 1);
      } else return;
      gebeurtenis.preventDefault();
    } else if ((toets === 'Delete' || toets === 'Backspace') && (inDia || gekozen.length)) {
      gebeurtenis.preventDefault();
      if (inDia && !gekozen.length) verwijderDias(false);
      else verwijderGekozen();
    } else if (toets.startsWith('Arrow') && gekozen.length) {
      gebeurtenis.preventDefault();
      verplaatsMetToets(toets, gebeurtenis.shiftKey ? 40 : 8);
    } else if ((toets === 'ArrowDown' || toets === 'ArrowUp' || toets === 'PageDown' || toets === 'PageUp') && !gekozen.length) {
      gebeurtenis.preventDefault();
      api().ga(api().staat.dia + (toets === 'ArrowDown' || toets === 'PageDown' ? 1 : -1));
    } else if (toets === 'Tab') {
      gebeurtenis.preventDefault();
      volgendeObject(gebeurtenis.shiftKey ? -1 : 1);
    } else if ((toets === 'Enter' || toets === 'F2') && enkel() && enkel().type === 'tekst') {
      gebeurtenis.preventDefault();
      startTekstBewerken(enkel(), null);
    } else if (toets === 'Escape') {
      if (kwast) {
        stopKwast();
        bouwLint();
      } else {
        kies([]);
      }
    }
  };

  const verplaatsMetToets = (toets, stap) => {
    gekozenObjecten().forEach((voorwerp) => {
      if (toets === 'ArrowLeft') voorwerp.x -= stap;
      else if (toets === 'ArrowRight') voorwerp.x += stap;
      else if (toets === 'ArrowUp') voorwerp.y -= stap;
      else voorwerp.y += stap;
      zetBox(voorwerp);
    });
    tekenFrames();
    wijzigd();
    verversMiniatuur();
  };

  document.addEventListener('keydown', bijToets);

  const wissel = () => {
    open = !open;
    if (!open) {
      stopBewerken();
      gekozen = [];
      stageEl = null;
      lagenEl = null;
    }
    api().toon();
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
      dias: [M.nieuweDia()],
    });
    api().bewaar(true);
    open = true;
    api().open(id, 0);
  };

  return { wissel, nieuweAflevering, status: meld, isOpen: () => open, onderdelen, koppel };
})();
