const PlaneetSimulatie = (() => {
  const C = PLANEET_CONFIG;
  const T = PLANEET_TEKSTEN;
  const SCHUIF_MAX = 1000;
  const LOG_BEREIK = Math.log(C.AFSTAND.max / C.AFSTAND.min);
  const EXPERT_SLEUTELS = ['ster', 'grootte', 'ashelling', 'manen', 'activiteit', 'baan', 'ringen'];

  const naarAfstand = (waarde) => C.AFSTAND.min * Math.exp((waarde / SCHUIF_MAX) * LOG_BEREIK);
  const naarSchuif = (afstand) => Math.round((Math.log(afstand / C.AFSTAND.min) / LOG_BEREIK) * SCHUIF_MAX);
  const naarProcent = (afstand) => (Math.log(Math.min(C.AFSTAND.max, Math.max(C.AFSTAND.min, afstand)) / C.AFSTAND.min) / LOG_BEREIK) * 100;

  const getal = (waarde, decimalen = 1) => waarde.toLocaleString('nl-NL', { minimumFractionDigits: decimalen, maximumFractionDigits: decimalen });
  const afstandTekst = (afstand) => (afstand < 1 ? getal(afstand, 2) : afstand < 10 ? getal(afstand, 1) : getal(Math.round(afstand), 0));
  const graden = (waarde) => `${Math.round(waarde).toLocaleString('nl-NL')} °C`;

  const breed = window.matchMedia('(min-width: 64rem)');
  const rustig = window.matchMedia('(prefers-reduced-motion: reduce)');

  let staat = { ...C.STANDAARD };
  let modus = 'simpel';
  let dom = {};
  let tekening = null;
  let beoordeling = null;
  let fase = 0;
  let gepauzeerd = rustig.matches;
  let baanLus = 0;
  let laatsteStap = 0;
  let laatsteDom = 0;
  let ariaTimer = 0;
  let automatischGroot = false;
  const luisteraars = [];

  const expertZichtbaar = () => breed.matches || modus === 'expert';
  const excentriciteit = () => PlaneetModel.baanExcentriciteit(staat.baan);

  const verwijzing = (afstand) => {
    const dichtstbij = C.VERWIJZINGEN.reduce((beste, kandidaat) => (Math.abs(Math.log(kandidaat.afstand / afstand)) < Math.abs(Math.log(beste.afstand / afstand)) ? kandidaat : beste));
    return Math.abs(Math.log(dichtstbij.afstand / afstand)) < 0.1 ? `ongeveer zoals ${dichtstbij.naam}` : null;
  };

  const maakPillen = (naam, titel, opties, sleutel, expert, kleurPunt) => {
    const hint = el('span', { class: 'pl-pil-hint' });
    const groep = el('fieldset', { class: `pl-keuzes${expert ? ' pl-expert' : ''}`, 'data-keuze': sleutel }, el('legend', { class: 'pl-label' }, titel, hint));
    const lijst = el('div', { class: 'pl-pillen' });
    opties.forEach((optie) => {
      const invoer = el('input', { type: 'radio', name: naam, value: optie.id, class: 'pl-pil-invoer' });
      invoer.addEventListener('change', () => kies(sleutel, optie.id));
      const inhoud = [];
      if (kleurPunt) inhoud.push(el('span', { class: 'pl-punt', style: `background:${kleurPunt(optie)}` }));
      inhoud.push(optie.naam);
      lijst.append(el('label', { class: 'pl-pil', title: optie.toelichting }, invoer, el('span', { class: 'pl-pil-tekst' }, ...inhoud)));
    });
    groep.append(lijst);
    groep.hintDoel = hint;
    groep.opties = opties;
    return groep;
  };

  const maakMeter = (naam, icoon, groot) => {
    const vulling = el('span', { class: 'pl-meter-vulling' });
    const waarde = el('span', { class: 'pl-meter-waarde' });
    const kop = el('div', { class: 'pl-meter-kop' }, el('span', { class: 'pl-meter-naam' }, el('span', { 'aria-hidden': 'true' }, `${icoon} `), naam), waarde);
    const balk = el('div', { class: 'pl-meter-balk', role: 'meter', 'aria-label': naam, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, vulling);
    return { houder: el('div', { class: `pl-meter${groot ? ' pl-meter-groot' : ''}` }, kop, balk), vulling, waarde, balk };
  };

  const maakSchuif = (id, label, min, max, stap, expert, uiteinden, bijInvoer) => {
    const invoer = el('input', { type: 'range', min: String(min), max: String(max), step: String(stap), class: 'pl-schuif-invoer', id, 'aria-describedby': `${id}-hulp` });
    invoer.addEventListener('input', () => bijInvoer(Number(invoer.value)));
    const waarde = el('output', { for: id, class: 'pl-waarde' });
    const spoor = el('div', { class: 'pl-spoor', 'aria-hidden': 'true' });
    const hulp = el('p', { class: 'pl-hulp', id: `${id}-hulp` });
    const labelEl = el('label', { class: 'pl-label', for: id }, label);
    const houder = el('div', { class: `pl-regel${expert ? ' pl-expert' : ''}`, 'data-regel': id },
      el('div', { class: 'pl-regel-kop' }, labelEl, waarde),
      el('div', { class: 'pl-schuif' }, spoor, invoer),
      el('div', { class: 'pl-schuif-uiteinden', 'aria-hidden': 'true' }, el('span', {}, uiteinden[0]), el('span', {}, uiteinden[1])),
      hulp);
    return { houder, invoer, waarde, spoor, hulp, label: labelEl };
  };

  const bouw = (wortel) => {
    dom.doek = el('canvas', { class: 'pl-doek', role: 'img', 'aria-label': 'Jouw planeet bij zijn ster', 'aria-describedby': 'pl-beeld-tekst' });
    dom.beeldTekst = el('p', { class: 'visueel-verborgen', id: 'pl-beeld-tekst' });

    dom.baanPauze = el('button', { type: 'button', class: 'knop knop-klein knop-secundair' });
    dom.baanPauze.addEventListener('click', () => {
      gepauzeerd = !gepauzeerd;
      baanKnop();
      zorgVoorBaanLus();
    });
    dom.baanPlek = el('input', { type: 'range', min: '0', max: '1000', step: '1', class: 'pl-schuif-invoer', id: 'pl-baanplek', 'aria-label': T.baanBediening.plek });
    dom.baanPlek.addEventListener('input', () => {
      gepauzeerd = true;
      fase = Number(dom.baanPlek.value) / 1000;
      baanKnop();
      zetLive(true);
    });
    dom.baanNu = el('p', { class: 'pl-hulp pl-baan-nu' });
    dom.baanBediening = el('div', { class: 'pl-baan-bediening', hidden: true },
      el('div', { class: 'pl-baan-rij' }, dom.baanPauze, el('div', { class: 'pl-schuif pl-schuif-baan' }, el('div', { class: 'pl-spoor', 'aria-hidden': 'true' }), dom.baanPlek)),
      dom.baanNu);

    dom.graden = el('strong', { class: 'pl-graden' });
    dom.balkMarkering = el('span', { class: 'pl-thermo-markering' });
    const thermo = el('div', { class: 'pl-thermo' },
      el('p', { class: 'pl-thermo-kop' }, el('span', {}, 'Temperatuur op je planeet'), dom.graden),
      el('div', { class: 'pl-thermo-balk', 'aria-hidden': 'true' },
        el('span', { class: 'pl-thermo-zone pl-thermo-ijs' }), el('span', { class: 'pl-thermo-zone pl-thermo-water' }), el('span', { class: 'pl-thermo-zone pl-thermo-kook' }), dom.balkMarkering),
      el('div', { class: 'pl-thermo-tekst', 'aria-hidden': 'true' }, el('span', {}, 'IJs'), el('span', {}, 'Vloeibaar water'), el('span', {}, 'Kokend')));

    dom.uitkomstIcoon = el('span', { class: 'pl-uitkomst-icoon', 'aria-hidden': 'true' });
    dom.uitkomstTitel = el('h3', { class: 'pl-uitkomst-titel' });
    dom.uitkomstTekst = el('div', { class: 'pl-uitkomst-tekst' });
    dom.onmogelijk = el('div', { class: 'pl-onmogelijk', hidden: true });
    const uitkomst = el('div', { class: 'pl-uitkomst' }, el('div', { class: 'pl-uitkomst-kop' }, dom.uitkomstIcoon, dom.uitkomstTitel), dom.uitkomstTekst, dom.onmogelijk);

    dom.meters = {};
    const meterLijst = el('div', { class: 'pl-meters' });
    T.meters.forEach((m) => {
      dom.meters[m.sleutel] = maakMeter(m.naam, m.icoon, false);
      meterLijst.append(dom.meters[m.sleutel].houder);
    });
    dom.leefbaarheid = maakMeter(T.leefbaarheid.naam, '🌱', true);
    dom.leefbaarheidTekst = el('p', { class: 'pl-leef-tekst' });
    const meterBlok = el('div', { class: 'pl-meterblok' }, meterLijst, el('div', { class: 'pl-totaal' }, dom.leefbaarheid.houder, dom.leefbaarheidTekst));

    dom.aria = el('p', { class: 'visueel-verborgen', role: 'status', 'aria-live': 'polite' });

    const afstand = maakSchuif('pl-afstand', 'Afstand tot de ster', 0, SCHUIF_MAX, 1, false, ['Dichtbij', 'Ver weg'], (v) => {
      staat.afstand = naarAfstand(v);
      werkBij();
    });
    dom.afstand = afstand;
    afstand.spoor.append(el('span', { class: 'pl-spoor-zone' }));
    const grootte = maakSchuif('pl-grootte', 'Grootte van de planeet', C.GROOTTE.min, C.GROOTTE.max, C.GROOTTE.stap, true, ['Klein', 'Enorm'], (v) => {
      staat.grootte = v;
      automatischGroot = false;
      werkBij();
    });
    dom.grootte = grootte;
    const ashelling = maakSchuif('pl-ashelling', 'Ashelling', C.ASHELLING.min, C.ASHELLING.max, C.ASHELLING.stap, true, ['Recht', 'Plat'], (v) => {
      staat.ashelling = v;
      werkBij();
    });
    dom.ashelling = ashelling;

    dom.groepen = {
      ster: maakPillen('pl-ster', 'Type ster', Object.entries(C.STERREN).map(([id, s]) => ({ id, naam: s.naam, toelichting: { geel: 'Zoals onze zon', rood: 'Klein en zwak', blauw: 'Enorm en fel' }[id], kleur: s.kleur[1] })), 'ster', true, (o) => o.kleur),
      atmosfeer: maakPillen('pl-atmosfeer', 'Atmosfeer', C.ATMOSFEREN, 'atmosfeer', false),
      ondergrond: maakPillen('pl-ondergrond', 'Ondergrond', C.ONDERGRONDEN, 'ondergrond', false),
      manen: maakPillen('pl-manen', 'Manen', C.MANEN, 'manen', true),
      activiteit: maakPillen('pl-activiteit', 'Steractiviteit', C.ACTIVITEITEN, 'activiteit', true),
      baan: maakPillen('pl-baan', 'Baanvorm', C.BANEN, 'baan', true),
      ringen: maakPillen('pl-ringen', 'Ringen', C.RINGEN, 'ringen', true),
    };
    const g = dom.groepen;
    const plaats = (naam, knoop) => {
      knoop.dataset.plek = naam;
      return knoop;
    };

    dom.modusKnoppen = ['simpel', 'expert'].map((m) => {
      const knop = el('button', { type: 'button', class: 'knop knop-klein knop-secundair', 'data-modus': m, 'aria-pressed': 'false' }, m === 'simpel' ? 'Simpel' : 'Expert');
      knop.addEventListener('click', () => zetModus(m));
      return knop;
    });
    const modusBalk = el('div', { class: 'pl-modus', role: 'group', 'aria-label': 'Kies hoe je de planeet bouwt' }, ...dom.modusKnoppen, el('span', { class: 'pl-modus-hulp' }, 'Expert geeft je meer knoppen.'));

    const bediening = el('div', { class: 'pl-bediening' }, modusBalk,
      plaats('afstand', afstand.houder), plaats('ster', g.ster), plaats('atmosfeer', g.atmosfeer), plaats('ondergrond', g.ondergrond),
      plaats('grootte', grootte.houder), plaats('ashelling', ashelling.houder), plaats('manen', g.manen), plaats('activiteit', g.activiteit),
      plaats('ringen', g.ringen), plaats('baan', g.baan));
    dom.expertDelen = [...bediening.querySelectorAll('.pl-expert')];

    const uitvoer = el('div', { class: 'pl-uitvoer' }, el('div', { class: 'pl-podium' }, dom.doek, dom.beeldTekst), thermo, dom.baanBediening);
    wortel.append(el('div', { class: 'pl-opmaak' },
      el('div', { class: 'pl-kolom pl-links' }, uitvoer, meterBlok),
      el('div', { class: 'pl-kolom pl-rechts' }, bediening, uitkomst)), dom.aria);
  };

  const kies = (sleutel, waarde) => {
    staat[sleutel] = waarde;
    if (sleutel === 'ondergrond' && !expertZichtbaar()) {
      if (waarde === 'gas' && staat.grootte < C.ONMOGELIJK.gasMinimum) {
        staat.grootte = C.GROOTTE.max;
        automatischGroot = true;
      } else if (waarde !== 'gas' && automatischGroot) {
        staat.grootte = C.STANDAARD.grootte;
        automatischGroot = false;
      }
    }
    if (sleutel === 'baan') fase = 0;
    werkBij();
  };

  const zetModus = (nieuw) => {
    modus = nieuw;
    if (nieuw === 'simpel') {
      EXPERT_SLEUTELS.forEach((sleutel) => { staat[sleutel] = C.STANDAARD[sleutel]; });
      automatischGroot = false;
      fase = 0;
    }
    werkBij();
  };

  const alleStandaard = () => EXPERT_SLEUTELS.every((sleutel) => staat[sleutel] === C.STANDAARD[sleutel]);

  const baanKnop = () => {
    dom.baanPauze.textContent = gepauzeerd ? T.baanBediening.speel : T.baanBediening.pauze;
  };

  const meterKleur = (waarde) => (waarde >= 66 ? 'hoog' : waarde >= 33 ? 'midden' : 'laag');

  const zetMeter = (meter, waarde) => {
    meter.vulling.style.width = `${waarde}%`;
    meter.vulling.dataset.niveau = meterKleur(waarde);
    meter.waarde.textContent = `${waarde}%`;
    meter.balk.setAttribute('aria-valuenow', String(waarde));
    meter.balk.setAttribute('aria-valuetext', `${waarde} procent`);
  };

  const plaatsInvoer = () => {
    dom.afstand.invoer.value = String(naarSchuif(staat.afstand));
    dom.grootte.invoer.value = String(staat.grootte);
    dom.ashelling.invoer.value = String(staat.ashelling);
    Object.entries(dom.groepen).forEach(([sleutel, groep]) => {
      groep.querySelectorAll('input').forEach((invoer) => { invoer.checked = invoer.value === staat[sleutel]; });
      const gekozen = groep.opties.find((optie) => optie.id === staat[sleutel]);
      groep.hintDoel.textContent = gekozen ? ` · ${gekozen.toelichting}` : '';
    });
    dom.modusKnoppen.forEach((knop) => knop.setAttribute('aria-pressed', String(knop.dataset.modus === modus)));
    const zichtbaar = expertZichtbaar();
    dom.expertDelen.forEach((deel) => { deel.hidden = !zichtbaar; });
    dom.wortel.classList.toggle('pl-is-expert', zichtbaar);
  };

  const uitlegZinnen = (t) => {
    const s = t.instellingen;
    const zinnen = [];
    const u = t.uitersten;
    if (u) {
      zinnen.push(T.baan.uitersten.replace('{a}', graden(u.dichtbij.graden)).replace('{b}', graden(u.veraf.graden)));
    } else {
      zinnen.push(T.temperatuur[t.uitkomst].replace('{t}', graden(t.graden)));
    }
    if (!t.gas) {
      if (t.afstandStatus !== 'goed') zinnen.push(T.zone[t.afstandStatus]);
      else if (t.uitkomst === 'leefbaar' || t.uitkomst === 'bijna') zinnen.push(T.zone.goed);
    }
    if (t.gas) zinnen.push(T.water.gas);
    else if (t.meters.water >= 50) zinnen.push(T.water.veel);
    else if (t.graden > 100) zinnen.push(T.water.kookt);
    else if (t.graden < 0 && t.index >= 2) zinnen.push(T.water.ijs);
    else zinnen.push(T.water.geen);

    if (!t.gas) {
      zinnen.push(t.verlorenDoor === 'activiteit' ? T.atmosfeer.verlorenActiviteit : t.verloren ? T.atmosfeer.verloren : T.atmosfeer[t.atmosfeer.id]);
    }
    if (s.ster !== 'geel') zinnen.push(T.ster[s.ster]);
    if (s.activiteit === 'actief') zinnen.push(t.schroei ? `${T.activiteit.uitbarsting} ${T.activiteit.schroei}` : T.activiteit.uitbarsting);
    if (!t.gas && t.zwaartekracht > C.GRENZEN.zwaartekrachtTeHoog) zinnen.push(T.zwaartekracht.hoog);
    if (!t.gas && t.seizoen.swing >= 20) zinnen.push(T.seizoen.extreem.replace('{z}', graden(t.seizoen.zomer)).replace('{w}', graden(t.seizoen.winter)));
    if (!t.gas && s.ashelling > 60) zinnen.push(T.seizoen.plat);
    if (t.maanHelpt) zinnen.push(T.seizoen.maan);
    return zinnen;
  };

  const leefTekst = (waarde) => T.leefbaarheid.waarde.find((stap) => waarde >= stap.vanaf).tekst;

  const grootteBeschrijving = (grootte) => {
    if (grootte < 0.4) return 'Klein, zoals Mars of kleiner. Kleine planeten houden moeilijk lucht vast.';
    if (grootte < 0.8) return 'Kleiner dan de aarde. Minder zwaartekracht.';
    if (grootte <= 1.25) return 'Ongeveer zo groot als de aarde.';
    if (grootte <= 2.2) return 'Een superaarde. Sterkere zwaartekracht.';
    return 'Reusachtig! Alles is hier erg zwaar.';
  };

  const ashellingBeschrijving = (hoek) => T.ashelling.find((stap) => hoek < stap.tot).tekst;

  const toonOnmogelijk = (lijst) => {
    dom.onmogelijk.hidden = lijst.length === 0;
    if (lijst.length === 0) {
      dom.onmogelijk.replaceChildren();
      return;
    }
    const link = el('a', { class: 'knop knop-klein', href: `${BASE}verdieping/les2-extremen.html?van=simulatie#${lijst[0]}` }, T.onmogelijk.link);
    dom.onmogelijk.replaceChildren(
      el('p', { class: 'pl-onmogelijk-kop' }, el('span', { 'aria-hidden': 'true' }, '🤔 '), T.onmogelijk.kop),
      ...lijst.map((id) => el('p', {}, T.onmogelijk[id])),
      link);
  };

  const werkBij = () => {
    plaatsInvoer();
    const b = PlaneetModel.beoordeel(staat);
    b.afstandStatus = staat.afstand < b.zone.van ? 'dichtbij' : staat.afstand > b.zone.tot ? 'veraf' : 'goed';
    beoordeling = b;

    const verw = staat.ster === 'geel' ? verwijzing(staat.afstand) : null;
    dom.afstand.label.textContent = excentriciteit() > 0 ? 'Gemiddelde afstand tot de ster' : 'Afstand tot de ster';
    dom.afstand.waarde.textContent = `${afstandTekst(staat.afstand)} AE${verw ? `, ${verw}` : ''}`;
    dom.afstand.hulp.textContent = `1 AE is de afstand van de aarde tot de zon. De leefbare zone van deze ster ligt tussen ${afstandTekst(b.zone.van)} en ${afstandTekst(b.zone.tot)} AE.`;
    dom.afstand.spoor.firstChild.style.left = `${naarProcent(b.zone.van)}%`;
    dom.afstand.spoor.firstChild.style.width = `${naarProcent(b.zone.tot) - naarProcent(b.zone.van)}%`;
    dom.grootte.waarde.textContent = `${getal(staat.grootte, 2)}× de aarde`;
    dom.grootte.hulp.textContent = grootteBeschrijving(staat.grootte);
    dom.ashelling.waarde.textContent = `${staat.ashelling}°`;
    dom.ashelling.hulp.textContent = ashellingBeschrijving(staat.ashelling);

    const info = T.uitkomsten[b.uitkomst];
    dom.uitkomstIcoon.textContent = info.icoon;
    dom.uitkomstTitel.textContent = info.titel;
    dom.uitkomstTekst.replaceChildren(...uitlegZinnen(b).map((zin) => el('p', {}, zin)));
    toonOnmogelijk(b.onmogelijk);
    dom.wortel.dataset.uitkomst = b.uitkomst;
    dom.beeldTekst.textContent = `${info.titel}.`;

    luisteraars.forEach((functie) => functie(instellingen(), b));
    dom.baanBediening.hidden = excentriciteit() === 0;
    baanKnop();
    zetLive(true);
    zorgVoorBaanLus();

    clearTimeout(ariaTimer);
    ariaTimer = setTimeout(() => {
      dom.aria.textContent = `${info.titel}. Leefbaarheid ${b.leefbaarheid} procent.`;
    }, 600);
  };

  const zetLive = (forceer) => {
    const e = excentriciteit();
    const afstand = PlaneetModel.baanAfstand(staat.afstand, e, fase);
    const t = e === 0 ? beoordeling : PlaneetModel.bereken(staat, { afstand });
    tekening.zet(t);
    const nu = performance.now();
    if (!forceer && nu - laatsteDom < 100) return;
    laatsteDom = nu;
    dom.graden.textContent = graden(t.graden);
    dom.balkMarkering.style.left = `${Math.min(100, Math.max(0, ((t.graden + 100) / 250) * 100))}%`;
    Object.entries(t.meters).forEach(([sleutel, waarde]) => zetMeter(dom.meters[sleutel], waarde));
    zetMeter(dom.leefbaarheid, t.leefbaarheid);
    dom.leefbaarheidTekst.textContent = leefTekst(t.leefbaarheid);
    if (e > 0) {
      dom.baanNu.textContent = T.baanBediening.nu.replace('{a}', afstandTekst(afstand));
      if (document.activeElement !== dom.baanPlek) dom.baanPlek.value = String(Math.round(fase * 1000) % 1000);
    }
  };

  const baanStap = (nu) => {
    baanLus = 0;
    if (excentriciteit() === 0 || gepauzeerd || document.hidden) return;
    const dt = laatsteStap ? Math.min(0.1, (nu - laatsteStap) / 1000) : 0;
    laatsteStap = nu;
    fase = (fase + dt / C.BAAN_PERIODE) % 1;
    zetLive(false);
    baanLus = requestAnimationFrame(baanStap);
  };

  const zorgVoorBaanLus = () => {
    if (excentriciteit() > 0 && !gepauzeerd && !baanLus) {
      laatsteStap = 0;
      baanLus = requestAnimationFrame(baanStap);
    }
  };

  const instellingen = () => ({ ...staat });

  const zet = (nieuw) => {
    const schoon = { ...C.STANDAARD };
    Object.keys(C.STANDAARD).forEach((sleutel) => {
      if (nieuw && nieuw[sleutel] !== undefined) schoon[sleutel] = nieuw[sleutel];
    });
    if (!C.STERREN[schoon.ster]) schoon.ster = C.STANDAARD.ster;
    if (!C.ATMOSFEREN.some((a) => a.id === schoon.atmosfeer)) schoon.atmosfeer = C.STANDAARD.atmosfeer;
    if (!C.ONDERGRONDEN.some((o) => o.id === schoon.ondergrond)) schoon.ondergrond = C.STANDAARD.ondergrond;
    if (!C.MANEN.some((o) => o.id === schoon.manen)) schoon.manen = C.STANDAARD.manen;
    if (!C.ACTIVITEITEN.some((o) => o.id === schoon.activiteit)) schoon.activiteit = C.STANDAARD.activiteit;
    if (!C.BANEN.some((o) => o.id === schoon.baan)) schoon.baan = C.STANDAARD.baan;
    if (!C.RINGEN.some((o) => o.id === schoon.ringen)) schoon.ringen = C.STANDAARD.ringen;
    const begrens = (waarde, min, max, standaard) => Math.min(max, Math.max(min, Number(waarde) || standaard));
    schoon.afstand = begrens(schoon.afstand, C.AFSTAND.min, C.AFSTAND.max, C.STANDAARD.afstand);
    schoon.grootte = begrens(schoon.grootte, C.GROOTTE.min, C.GROOTTE.max, C.STANDAARD.grootte);
    schoon.ashelling = Math.round(begrens(schoon.ashelling, C.ASHELLING.min, C.ASHELLING.max, C.STANDAARD.ashelling));
    staat = schoon;
    automatischGroot = false;
    fase = 0;
    modus = alleStandaard() ? 'simpel' : 'expert';
    werkBij();
  };

  const start = () => {
    const wortel = document.getElementById('planeet');
    if (!wortel) return;
    dom.wortel = wortel;
    bouw(wortel);
    tekening = PlaneetTekening.maak(dom.doek);
    breed.addEventListener?.('change', () => {
      if (!breed.matches && !alleStandaard()) modus = 'expert';
      werkBij();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) zorgVoorBaanLus();
    });
    werkBij();
  };

  document.addEventListener('DOMContentLoaded', start);
  const bijWijziging = (functie) => {
    luisteraars.push(functie);
  };

  return { instellingen, zet, bijWijziging };
})();
