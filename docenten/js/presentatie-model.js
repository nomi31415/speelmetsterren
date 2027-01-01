const PresentatieModel = (() => {
  const BREED = 1920;
  const HOOG = 1080;

  const PALET = [
    ['#ffffff', 'Wit'],
    ['#000000', 'Zwart'],
    ['#ffc94d', 'Zonnegeel'],
    ['#ff9a4d', 'Oranje'],
    ['#ff7a7a', 'Marsrood'],
    ['#ff7eb6', 'Roze'],
    ['#c9a8ff', 'Nevelpaars'],
    ['#7c4dff', 'Diep paars'],
    ['#5b8cff', 'Blauw'],
    ['#8fe3ff', 'Hemelsblauw'],
    ['#2a7f9e', 'Oceaanblauw'],
    ['#9ff0c0', 'Muntgroen'],
    ['#c5cbf6', 'Maanlicht'],
    ['#1b1445', 'Middernacht'],
  ];

  const LETTERTYPEN = {
    site: ['Sitelettertype', 'var(--lettertype)'],
    arial: ['Arial', 'Arial, Helvetica, sans-serif'],
    georgia: ['Georgia', 'Georgia, "Times New Roman", serif'],
    courier: ['Courier', '"Courier New", Courier, monospace'],
    hand: ['Handschrift', '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive'],
  };

  const ANIMATIES = [
    ['geen', 'Geen animatie'],
    ['verschijnen', 'Verschijnen'],
    ['zacht', 'Zacht verschijnen'],
    ['invliegen-links', 'Invliegen van links'],
    ['invliegen-onder', 'Invliegen van onder'],
    ['zoom', 'Zoom in'],
  ];

  const OVERGANGEN = [
    ['geen', 'Geen overgang'],
    ['vervagen', 'Vervagen'],
    ['oplossen', 'Zacht oplossen'],
    ['schuiven', 'Schuiven'],
  ];

  const VORMEN = [
    ['rechthoek', 'Rechthoek'],
    ['cirkel', 'Cirkel'],
    ['pijl', 'Pijl'],
    ['lijn', 'Lijn'],
  ];

  const SOORTEN = ['tekst', 'beeld', 'film', 'vorm', 'tabel', 'knop', 'simulatie', 'timer', 'grafiek'];

  const esc = (tekst) => String(tekst === undefined || tekst === null ? '' : tekst).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const HEX = /^#[0-9a-f]{6}$/i;
  const naarHex = (waarde) => {
    const tekst = String(waarde || '').trim();
    if (HEX.test(tekst)) return tekst.toLowerCase();
    const rgb = tekst.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (!rgb) return null;
    return `#${[rgb[1], rgb[2], rgb[3]].map((deel) => Math.min(255, Number(deel)).toString(16).padStart(2, '0')).join('')}`;
  };

  const schoon = (html) => {
    const sjabloon = document.createElement('template');
    sjabloon.innerHTML = String(html || '');
    const uit = [];
    const loop = (knoop) => {
      knoop.childNodes.forEach((kind) => {
        if (kind.nodeType === 3) {
          uit.push(esc(kind.nodeValue));
          return;
        }
        if (kind.nodeType !== 1) return;
        const naam = kind.nodeName.toLowerCase();
        if (naam === 'br') {
          uit.push('<br>');
        } else if (naam === 'a') {
          const adres = (kind.getAttribute('href') || '').trim();
          const echt = /^https?:\/\/[^\s"<>]+$/i.test(adres);
          if (echt) uit.push(`<a href="${adres}">`);
          loop(kind);
          if (echt) uit.push('</a>');
        } else if (naam === 'b' || naam === 'strong' || naam === 'i' || naam === 'em' || naam === 'u' || naam === 'sup' || naam === 'sub') {
          const tag = naam === 'strong' ? 'b' : naam === 'em' ? 'i' : naam;
          uit.push(`<${tag}>`);
          loop(kind);
          uit.push(`</${tag}>`);
        } else if (naam === 'ul' || naam === 'li') {
          uit.push(`<${naam}>`);
          loop(kind);
          uit.push(`</${naam}>`);
        } else if (naam === 'span' || naam === 'font') {
          const kleur = naarHex(kind.style && kind.style.color) || naarHex(kind.getAttribute('color'));
          const vet = kind.style && (kind.style.fontWeight === 'bold' || Number(kind.style.fontWeight) >= 600);
          const schuin = kind.style && kind.style.fontStyle === 'italic';
          const streep = kind.style && /underline/.test(kind.style.textDecoration || '');
          const hoogLaag = kind.style && (kind.style.verticalAlign === 'super' ? 'sup' : kind.style.verticalAlign === 'sub' ? 'sub' : '');
          if (hoogLaag) uit.push(`<${hoogLaag}>`);
          if (vet) uit.push('<b>');
          if (schuin) uit.push('<i>');
          if (streep) uit.push('<u>');
          const achtergrond = kind.style && kind.style.backgroundColor && !/transparent|,\s*0\)$/.test(kind.style.backgroundColor) ? naarHex(kind.style.backgroundColor) : null;
          const stijl = [kleur ? `color:${kleur}` : '', achtergrond ? `background-color:${achtergrond}` : ''].filter(Boolean).join(';');
          if (stijl) uit.push(`<span style="${stijl}">`);
          loop(kind);
          if (stijl) uit.push('</span>');
          if (streep) uit.push('</u>');
          if (schuin) uit.push('</i>');
          if (vet) uit.push('</b>');
          if (hoogLaag) uit.push(`</${hoogLaag}>`);
        } else if (naam === 'div' || naam === 'p') {
          const eerder = uit.length;
          loop(kind);
          if (uit.length > eerder && uit[uit.length - 1] !== '<br>') uit.push('<br>');
        } else {
          loop(kind);
        }
      });
    };
    loop(sjabloon.content);
    return uit.join('').replace(/(<br>)+$/, '');
  };

  const tekstVan = (html) => {
    const sjabloon = document.createElement('template');
    sjabloon.innerHTML = String(html || '').replace(/<\/li>|<br>/g, ' ');
    return sjabloon.content.textContent.replace(/\s+/g, ' ').trim();
  };

  const regelsVan = (html) => {
    const sjabloon = document.createElement('template');
    sjabloon.innerHTML = String(html || '');
    const items = [...sjabloon.content.querySelectorAll('li')];
    return items.length ? items.map((item) => item.textContent) : [sjabloon.content.textContent];
  };

  const aantalPunten = (voorwerp) => (voorwerp.opsomming ? Math.max(1, (String(voorwerp.html || '').match(/<li>/g) || []).length) : 1);

  const puntStappen = (voorwerp) => {
    if (!voorwerp || voorwerp.type !== 'tekst' || !voorwerp.opsomming || !voorwerp.stapsgewijs) return null;
    const begin = voorwerp.animatie && voorwerp.animatie.stap ? voorwerp.animatie.stap : 1;
    const aantal = aantalPunten(voorwerp);
    const keuzes = Array.isArray(voorwerp.punten) ? voorwerp.punten : [];
    const stappen = [];
    for (let positie = 0; positie < aantal; positie += 1) {
      if (positie === 0) stappen.push(begin);
      else stappen.push(stappen[positie - 1] + (keuzes[positie] === 'met' ? 0 : 1));
    }
    return stappen;
  };

  const eindStap = (voorwerp) => {
    const animatie = voorwerp.animatie;
    if (!animatie || !animatie.stap) return 0;
    const stappen = puntStappen(voorwerp);
    if (stappen) return stappen[stappen.length - 1];
    return animatie.stap;
  };

  const stappenVan = (dia) => {
    if (!dia || !Array.isArray(dia.objecten)) return 0;
    return dia.objecten.reduce((hoogste, voorwerp) => Math.max(hoogste, eindStap(voorwerp), voorwerp.animatie && voorwerp.animatie.weg ? voorwerp.animatie.weg : 0), 0);
  };

  const zichtbaarBij = (voorwerp, stap) => {
    const animatie = voorwerp.animatie;
    if (!animatie) return true;
    if (animatie.stap && stap < animatie.stap) return false;
    if (animatie.weg && stap >= animatie.weg) return false;
    return true;
  };

  const volgendId = (dia, voorvoegsel = 'o') => {
    let hoogste = 0;
    (dia.objecten || []).forEach((voorwerp) => {
      [voorwerp.id, voorwerp.groep].forEach((id) => {
        const gevonden = typeof id === 'string' && id.startsWith(voorvoegsel) ? Number(id.slice(voorvoegsel.length)) : 0;
        if (gevonden > hoogste) hoogste = gevonden;
      });
    });
    return `${voorvoegsel}${hoogste + 1}`;
  };

  const basis = (dia, type, x, y, w, h, rest = {}) => ({ id: volgendId(dia), type, x, y, w, h, rot: 0, ...rest });

  const nieuwTekst = (dia, x, y, w, h, html, opties = {}) => basis(dia, 'tekst', x, y, w, h, {
    html,
    grootte: 56,
    kleur: '#ffffff',
    font: 'site',
    uitlijn: 'links',
    vet: false,
    opsomming: false,
    stapsgewijs: false,
    ...opties,
  });

  const nieuwBeeld = (dia, x, y, w, h, bron, alt = '', rest = {}) => basis(dia, 'beeld', x, y, w, h, { src: bron, alt, passen: 'passen', ...rest });
  const nieuwFilm = (dia, x, y, w, h, bron, rest = {}) => basis(dia, 'film', x, y, w, h, { src: bron, poster: '', alt: '', bediening: false, ...rest });
  const nieuwVorm = (dia, vorm, x, y, w, h, rest = {}) => basis(dia, 'vorm', x, y, w, h, { vorm, vulling: '#ffc94d', dekking: 1, rand: '', randdikte: 0, afronding: 0, ...rest });
  const nieuwTabel = (dia, x, y, w, h, rijen, rest = {}) => basis(dia, 'tabel', x, y, w, h, { rijen, kop: true, grootte: 40, kleur: '#ffffff', font: 'site', lijnkleur: '#c5cbf6', ...rest });
  const GRAFIEKSOORTEN = [['staaf', 'Staafgrafiek'], ['lijn', 'Lijngrafiek'], ['taart', 'Cirkeldiagram']];
  const nieuwGrafiek = (dia, x, y, w, h, rest = {}) => basis(dia, 'grafiek', x, y, w, h, {
    soort: 'staaf',
    titel: 'Titel van de grafiek',
    reeks: [{ naam: 'Mercurius', waarde: 4 }, { naam: 'Venus', waarde: 7 }, { naam: 'Aarde', waarde: 8 }, { naam: 'Mars', waarde: 5 }],
    grootte: 32,
    kleur: '#ffffff',
    font: 'site',
    ...rest,
  });
  const nieuwKnop = (dia, x, y, w, h, tekst, href, rest = {}) => basis(dia, 'knop', x, y, w, h, { tekst, href, vulling: '#ffc94d', kleur: '#1b1445', grootte: 44, ...rest });

  const nieuweDia = (titel = 'Nieuwe dia') => {
    const dia = { titel, notitie: '', overgang: 'geen', objecten: [] };
    dia.objecten.push(nieuwTekst(dia, 120, 60, 1680, 140, esc(titel), { grootte: 84, vet: true }));
    dia.objecten.push(nieuwTekst(dia, 120, 260, 1680, 700, '<ul><li>Eerste punt</li></ul>', { grootte: 56, opsomming: true }));
    return dia;
  };

  const GEMIDDELD = 0.5;

  const pasGrootte = (regels, breedte, hoogte, grootst, kleinst, opsomming = true) => {
    for (let grootte = grootst; grootte >= kleinst; grootte -= 2) {
      const tekenBreedte = grootte * GEMIDDELD;
      const nuttig = breedte - (opsomming ? grootte * 1.2 : 0);
      const lijnen = regels.reduce((som, regel) => som + Math.max(1, Math.ceil((String(regel).length * tekenBreedte) / nuttig)), 0);
      const hoogteNodig = lijnen * grootte * 1.3 + (opsomming ? regels.length * grootte * 0.3 : 0);
      if (hoogteNodig <= hoogte) return grootte;
    }
    return kleinst;
  };

  const lijstHtml = (punten) => `<ul>${punten.map((punt) => `<li>${esc(punt)}</li>`).join('')}</ul>`;

  const migreerDia = (dia, aflevering) => {
    if (Array.isArray(dia.objecten)) {
      if (!dia.overgang) dia.overgang = 'geen';
      return dia;
    }
    const oud = { ...dia };
    const nieuw = { titel: oud.titel || 'Dia', notitie: oud.notitie || '', overgang: 'geen', objecten: [] };
    const heeftTimer = Boolean(aflevering && aflevering.timer);
    const tel = (voorwerp) => {
      nieuw.objecten.push(voorwerp);
      return voorwerp;
    };
    const titelBreedte = heeftTimer ? 1340 : 1680;
    const kop = (tekst = oud.titel, rest = {}) => {
      const grootte = [84, 72, 60].find((kandidaat) => String(tekst).length * kandidaat * 0.55 <= titelBreedte) || 52;
      return tel(nieuwTekst(nieuw, 120, 60, titelBreedte, 140, esc(tekst), { grootte, vet: true, ...rest }));
    };
    const onder = (tekst, y, rest = {}) => tel(nieuwTekst(nieuw, 120, y, 1680, 90, esc(tekst), { grootte: 44, kleur: '#c5cbf6', ...rest }));
    const etiket = (tekst, y = 150, rest = {}) => tel(nieuwTekst(nieuw, 120, y, 1680, 70, esc(String(tekst).toUpperCase()), { grootte: 38, kleur: '#ffc94d', vet: true, uitlijn: 'midden', ...rest }));
    const opsomming = (punten, x, y, w, h, rest = {}) => {
      const grootte = pasGrootte(punten, w, h, rest.maxGrootte || 60, 32);
      const { maxGrootte, ...overig } = rest;
      void maxGrootte;
      const voorwerp = tel(nieuwTekst(nieuw, x, y, w, h, lijstHtml(punten), { grootte, opsomming: true, ...overig }));
      if (oud.stapsgewijs && punten.length > 1 && !rest.vast) voorwerp.stapsgewijs = true;
      if (voorwerp.stapsgewijs) voorwerp.animatie = { soort: 'verschijnen', stap: 1 };
      delete voorwerp.vast;
      return voorwerp;
    };
    const cel = (feit, x, y, w, h) => {
      tel(nieuwVorm(nieuw, 'rechthoek', x, y, w, h, { vulling: '#ffffff', dekking: 0.1, afronding: 24 }));
      const grootte = String(feit.waarde).length * 44 * 0.55 > w - 48 ? 34 : 42;
      tel(nieuwTekst(nieuw, x + 24, y + 14, w - 48, h - 28, `<span style="color:#c5cbf6">${esc(feit.label)}</span><br><b>${esc(feit.waarde)}</b>`, { grootte }));
    };
    const filmOf = (video, x, y, w, h) => tel(nieuwFilm(nieuw, x, y, w, h, video.src, { poster: video.poster || '', alt: video.alt || '' }));
    const beeldVak = (beeld, x, y, w, h) => {
      const voorwerp = tel(nieuwBeeld(nieuw, x, y, w, beeld.onderschrift ? h - 70 : h, beeld.src, beeld.alt || '', { passen: beeld.vullen ? 'vullen' : 'passen' }));
      if (beeld.onderschrift) tel(nieuwTekst(nieuw, x, y + h - 60, w, 56, esc(beeld.onderschrift), { grootte: 32, kleur: '#c5cbf6', uitlijn: 'midden' }));
      return voorwerp;
    };
    const verdeel = (delen, x, y, w, h) => {
      const aantal = delen.length;
      if (!aantal) return;
      const tussen = 30;
      if (aantal === 1) {
        delen[0](x, y, w, h);
      } else if (aantal === 2) {
        const liggend = w >= h * 1.6;
        const veld = liggend ? (w - tussen) / 2 : w;
        const hoog = liggend ? h : (h - tussen) / 2;
        delen[0](x, y, veld, hoog);
        delen[1](liggend ? x + veld + tussen : x, liggend ? y : y + hoog + tussen, veld, hoog);
      } else {
        const kolommen = 2;
        const rijen = Math.ceil(aantal / kolommen);
        const veld = (w - tussen) / kolommen;
        const hoog = (h - tussen * (rijen - 1)) / rijen;
        delen.forEach((deel, positie) => deel(x + (positie % kolommen) * (veld + tussen), y + Math.floor(positie / kolommen) * (hoog + tussen), veld, hoog));
      }
    };

    switch (oud.type) {
      case 'titel': {
        tel(nieuwTekst(nieuw, 360, 140, 1200, 280, esc(oud.symbool || '⭐'), { grootte: 220, uitlijn: 'midden' }));
        const grootte = [120, 100, 84, 72].find((kandidaat) => String(oud.titel).length * kandidaat * 0.55 <= 1680) || 64;
        tel(nieuwTekst(nieuw, 120, 450, 1680, 200, esc(oud.titel), { grootte, vet: true, uitlijn: 'midden' }));
        if (oud.ondertitel) tel(nieuwTekst(nieuw, 220, 680, 1480, 220, esc(oud.ondertitel), { grootte: 56, kleur: '#c5cbf6', uitlijn: 'midden' }));
        break;
      }
      case 'vraag': {
        etiket(oud.titel, 140);
        const vraagGrootte = [88, 76, 64, 54].find((kandidaat) => String(oud.vraag).length * kandidaat * 0.5 <= 1600 * 2) || 48;
        tel(nieuwTekst(nieuw, 160, 260, 1600, 340, esc(oud.vraag), { grootte: vraagGrootte, vet: true, uitlijn: 'midden' }));
        const antwoord = tel(nieuwTekst(nieuw, 160, 660, 1600, 260, esc(oud.antwoord), { grootte: pasGrootte([oud.antwoord], 1600, 260, 76, 44, false), kleur: '#ffc94d', vet: true, uitlijn: 'midden' }));
        antwoord.animatie = { soort: 'verschijnen', stap: 1 };
        break;
      }
      case 'opdracht': {
        etiket('Opdracht', 140);
        const grootte = pasGrootte([oud.tekst], 1600, 560, 84, 40, false);
        tel(nieuwTekst(nieuw, 160, 240, 1600, 560, esc(oud.tekst), { grootte, vet: true, uitlijn: 'midden' }));
        if (oud.ondertitel) tel(nieuwTekst(nieuw, 160, 830, 1600, 130, esc(oud.ondertitel), { grootte: 52, kleur: '#c5cbf6', uitlijn: 'midden' }));
        break;
      }
      case 'simulatie': {
        etiket('Live simulatie', 220);
        tel(nieuwTekst(nieuw, 120, 320, 1680, 200, esc(oud.titel), { grootte: 110, vet: true, uitlijn: 'midden' }));
        if (oud.ondertitel) tel(nieuwTekst(nieuw, 220, 540, 1480, 140, esc(oud.ondertitel), { grootte: 52, kleur: '#c5cbf6', uitlijn: 'midden' }));
        tel(basis(nieuw, 'simulatie', 640, 760, 640, 130, { pad: oud.pad, knop: oud.knop || 'Start de live simulatie' }));
        break;
      }
      case 'kaarten': {
        kop();
        (oud.kaarten || []).forEach((kaart, positie) => {
          const x = 120 + positie * 570;
          const groep = `g${positie + 1}`;
          const lid = (voorwerp) => {
            voorwerp.groep = groep;
            return voorwerp;
          };
          lid(tel(nieuwVorm(nieuw, 'rechthoek', x, 260, 540, 700, { vulling: kaart.kleur || '#2a7f9e', dekking: 0.55, afronding: 36 })));
          lid(tel(nieuwTekst(nieuw, x + 20, 290, 500, 180, esc(kaart.symbool), { grootte: 130, uitlijn: 'midden' })));
          lid(tel(nieuwTekst(nieuw, x + 30, 480, 480, 90, esc(kaart.soort), { grootte: 56, vet: true, uitlijn: 'midden', kleur: '#ffc94d' })));
          lid(tel(nieuwTekst(nieuw, x + 30, 580, 480, 360, esc(kaart.vraag), { grootte: pasGrootte([kaart.vraag], 480, 360, 44, 28, false), uitlijn: 'midden' })));
        });
        break;
      }
      case 'feiten': {
        kop();
        const feiten = oud.feiten || [];
        const kolommen = feiten.length > 6 ? 3 : 2;
        const rijen = Math.ceil(feiten.length / kolommen);
        const celB = (1680 - 30 * (kolommen - 1)) / kolommen;
        const celH = Math.min(220, (720 - 30 * (rijen - 1)) / rijen);
        feiten.forEach((feit, positie) => cel(feit, 120 + (positie % kolommen) * (celB + 30), 260 + Math.floor(positie / kolommen) * (celH + 30), celB, celH));
        break;
      }
      case 'planeet': {
        const [licht, donker] = oud.kleur || ['#ffc94d', '#b4631f'];
        tel(nieuwVorm(nieuw, 'cirkel', 130, 240, 560, 560, { vulling: licht, vulling2: donker }));
        if (oud.ring) tel(nieuwVorm(nieuw, 'cirkel', 40, 420, 740, 200, { vulling: '#ffffff', dekking: 0, rand: licht, randdikte: 10, rot: -18 }));
        etiket(oud.soort, 130, { x: 800, w: 1000, uitlijn: 'links' });
        tel(nieuwTekst(nieuw, 800, 200, 1000, 130, esc(oud.titel), { grootte: 100, vet: true }));
        tel(nieuwTekst(nieuw, 800, 340, 1000, 200, esc(oud.uiterlijk), { grootte: 44, kleur: '#c5cbf6' }));
        (oud.feiten || []).forEach((feit, positie) => cel(feit, 800 + (positie % 2) * 510, 570 + Math.floor(positie / 2) * 200, 490, 170));
        break;
      }
      case 'twee': {
        kop();
        [oud.links, oud.rechts].forEach((kolom, positie) => {
          const x = 120 + positie * 880;
          tel(nieuwTekst(nieuw, x, 250, 800, 90, esc(kolom.kop), { grootte: 60, vet: true, kleur: '#ffc94d' }));
          opsomming(kolom.tekst, x, 350, 800, 640, { maxGrootte: 52, vast: true });
        });
        break;
      }
      case 'media': {
        const films = oud.video ? [(x, y, w, h) => filmOf(oud.video, x, y, w, h)] : [];
        const beelden = (oud.beelden || []).map((beeld) => (x, y, w, h) => beeldVak(beeld, x, y, w, h));
        const delen = [...films, ...beelden];
        if (oud.punten) {
          const links = oud.opmaak && oud.opmaak.kant === 'links';
          const tekstX = links ? 1000 : 120;
          const beeldX = links ? 120 : 1000;
          kop(oud.titel, { w: titelBreedte });
          if (oud.ondertitel) onder(oud.ondertitel, 190);
          opsomming(oud.punten, tekstX, oud.ondertitel ? 300 : 250, 800, oud.ondertitel ? 700 : 750, { maxGrootte: 52 });
          verdeel(delen, beeldX, 250, 800, 750);
        } else {
          kop();
          if (oud.ondertitel) onder(oud.ondertitel, 190);
          verdeel(delen, 120, oud.ondertitel ? 290 : 220, 1680, oud.ondertitel ? 710 : 780);
        }
        break;
      }
      case 'reeks': {
        kop();
        const metTekst = Array.isArray(oud.punten) && oud.punten.length;
        const x = metTekst ? 900 : 120;
        const b = metTekst ? 900 : 1680;
        if (metTekst) opsomming(oud.punten, 120, 260, 720, 740, { maxGrootte: 52, vast: true });
        const aantal = (oud.beelden || []).length;
        if (oud.ondertitel) {
          const start = onder(oud.ondertitel, 440, { uitlijn: 'midden' });
          if (aantal > 1) start.animatie = { soort: 'geen', stap: 0, weg: 1 };
        }
        if (oud.link) {
          const knop = tel(nieuwKnop(nieuw, 640, 580, 640, 110, `${oud.link.tekst} ↗`, oud.link.url));
          if (aantal > 1) knop.animatie = { soort: 'geen', stap: 0, weg: 1 };
        }
        (oud.beelden || []).forEach((beeld, positie) => {
          const eerder = nieuw.objecten.length;
          beeldVak(beeld, x, 230, b, 780);
          if (aantal < 2) return;
          nieuw.objecten.slice(eerder).forEach((voorwerp) => {
            voorwerp.animatie = { soort: 'verschijnen', stap: positie + 1 };
            if (positie < aantal - 1) voorwerp.animatie.weg = positie + 2;
          });
        });
        break;
      }
      default: {
        kop();
        let y = 210;
        if (oud.ondertitel) {
          onder(oud.ondertitel, 190);
          y = 300;
        }
        if (oud.punten && oud.punten.length) opsomming(oud.punten, 120, y, 1680, 1010 - y, { maxGrootte: 64 });
      }
    }

    if (heeftTimer) tel(basis(nieuw, 'timer', 1450, 20, 450, 190));
    return nieuw;
  };

  const migreer = (data) => {
    (data || []).forEach((les) => (les.afleveringen || []).forEach((aflevering) => {
      aflevering.dias = (aflevering.dias || []).map((dia) => migreerDia(dia, aflevering));
    }));
    return data;
  };

  const kopVoet = (aflevering, index) => {
    if (!aflevering || (aflevering.kopvoetNietEerste && index === 0)) return { kop: '', voet: '', nummer: '' };
    return { kop: aflevering.kop || '', voet: aflevering.voet || '', nummer: aflevering.dianummer ? String(index + 1) : '' };
  };

  const kopieerDia = (dia) => JSON.parse(JSON.stringify(dia));

  const delen = (voorwerp, dia) => {
    if (!voorwerp.groep) return [voorwerp];
    return dia.objecten.filter((ander) => ander.groep === voorwerp.groep);
  };

  const omlijning = (voorwerpen) => {
    const rechts = voorwerpen.map((voorwerp) => voorwerp.x + voorwerp.w);
    const onder = voorwerpen.map((voorwerp) => voorwerp.y + voorwerp.h);
    const x = Math.min(...voorwerpen.map((voorwerp) => voorwerp.x));
    const y = Math.min(...voorwerpen.map((voorwerp) => voorwerp.y));
    return { x, y, w: Math.max(...rechts) - x, h: Math.max(...onder) - y };
  };


  const TABEL = (() => {
    const maten = (voorwerp) => ({ rijen: voorwerp.rijen.length, kolommen: voorwerp.rijen[0].length });

    const gelijkTrekken = (voorwerp) => {
      const { rijen, kolommen } = maten(voorwerp);
      const bron = voorwerp.cellen || [];
      voorwerp.cellen = Array.from({ length: rijen }, (_, rij) => Array.from({ length: kolommen }, (_, kolom) => (bron[rij] && bron[rij][kolom]) || null));
      voorwerp.samen = (voorwerp.samen || []).filter((deel) => deel.r + deel.h <= rijen && deel.k + deel.b <= kolommen);
    };

    const cel = (voorwerp, rij, kolom) => (voorwerp.cellen && voorwerp.cellen[rij] && voorwerp.cellen[rij][kolom]) || {};

    const zetCel = (voorwerp, rij, kolom, sleutel, waarde) => {
      gelijkTrekken(voorwerp);
      const huidig = { ...(voorwerp.cellen[rij][kolom] || {}) };
      if (waarde === undefined || waarde === null || waarde === '') delete huidig[sleutel];
      else huidig[sleutel] = waarde;
      voorwerp.cellen[rij][kolom] = Object.keys(huidig).length ? huidig : null;
    };

    const deelOp = (voorwerp, rij, kolom) => (voorwerp.samen || []).find((deel) => rij >= deel.r && rij < deel.r + deel.h && kolom >= deel.k && kolom < deel.k + deel.b) || null;

    const kaart = (voorwerp) => {
      const { rijen, kolommen } = maten(voorwerp);
      const uit = Array.from({ length: rijen }, () => Array.from({ length: kolommen }, () => ({ b: 1, h: 1, verborgen: false })));
      (voorwerp.samen || []).forEach((deel) => {
        for (let rij = deel.r; rij < deel.r + deel.h; rij += 1) {
          for (let kolom = deel.k; kolom < deel.k + deel.b; kolom += 1) {
            if (uit[rij] && uit[rij][kolom]) uit[rij][kolom] = { b: 1, h: 1, verborgen: true };
          }
        }
        if (uit[deel.r] && uit[deel.r][deel.k]) uit[deel.r][deel.k] = { b: deel.b, h: deel.h, verborgen: false };
      });
      return uit;
    };

    const schuifDelen = (voorwerp, as, index, stap) => {
      const start = as === 'rij' ? 'r' : 'k';
      const lengte = as === 'rij' ? 'h' : 'b';
      voorwerp.samen = (voorwerp.samen || []).map((deel) => {
        const nieuw = { ...deel };
        if (stap > 0) {
          if (index <= nieuw[start]) nieuw[start] += 1;
          else if (index < nieuw[start] + nieuw[lengte]) nieuw[lengte] += 1;
        } else if (index < nieuw[start]) nieuw[start] -= 1;
        else if (index < nieuw[start] + nieuw[lengte]) nieuw[lengte] -= 1;
        return nieuw;
      }).filter((deel) => deel.b > 1 || deel.h > 1);
    };

    const voegRij = (voorwerp, index) => {
      gelijkTrekken(voorwerp);
      const { kolommen } = maten(voorwerp);
      const plek = Math.max(0, Math.min(index, voorwerp.rijen.length));
      voorwerp.rijen.splice(plek, 0, Array.from({ length: kolommen }, () => ''));
      voorwerp.cellen.splice(plek, 0, Array.from({ length: kolommen }, () => null));
      schuifDelen(voorwerp, 'rij', plek, 1);
    };

    const voegKolom = (voorwerp, index) => {
      gelijkTrekken(voorwerp);
      const plek = Math.max(0, Math.min(index, voorwerp.rijen[0].length));
      voorwerp.rijen.forEach((rij) => rij.splice(plek, 0, ''));
      voorwerp.cellen.forEach((rij) => rij.splice(plek, 0, null));
      schuifDelen(voorwerp, 'kolom', plek, 1);
    };

    const verwijderRij = (voorwerp, index) => {
      if (voorwerp.rijen.length < 2) return false;
      gelijkTrekken(voorwerp);
      voorwerp.rijen.splice(index, 1);
      voorwerp.cellen.splice(index, 1);
      schuifDelen(voorwerp, 'rij', index, -1);
      return true;
    };

    const verwijderKolom = (voorwerp, index) => {
      if (voorwerp.rijen[0].length < 2) return false;
      gelijkTrekken(voorwerp);
      voorwerp.rijen.forEach((rij) => rij.splice(index, 1));
      voorwerp.cellen.forEach((rij) => rij.splice(index, 1));
      schuifDelen(voorwerp, 'kolom', index, -1);
      return true;
    };

    const samenvoegen = (voorwerp, rij, kolom, richting) => {
      gelijkTrekken(voorwerp);
      const { rijen, kolommen } = maten(voorwerp);
      const basis = deelOp(voorwerp, rij, kolom) || { r: rij, k: kolom, b: 1, h: 1 };
      const nieuw = { ...basis };
      if (richting === 'rechts') {
        if (basis.k + basis.b >= kolommen) return false;
        nieuw.b += 1;
      } else {
        if (basis.r + basis.h >= rijen) return false;
        nieuw.h += 1;
      }
      const raakt = (deel) => deel !== basis && !(deel.r >= nieuw.r + nieuw.h || deel.r + deel.h <= nieuw.r || deel.k >= nieuw.k + nieuw.b || deel.k + deel.b <= nieuw.k);
      const storend = (voorwerp.samen || []).filter(raakt);
      if (storend.some((deel) => deel.r < nieuw.r || deel.k < nieuw.k || deel.r + deel.h > nieuw.r + nieuw.h || deel.k + deel.b > nieuw.k + nieuw.b)) return false;
      const teksten = [];
      for (let r = nieuw.r; r < nieuw.r + nieuw.h; r += 1) {
        for (let k = nieuw.k; k < nieuw.k + nieuw.b; k += 1) {
          if (r === nieuw.r && k === nieuw.k) continue;
          if (voorwerp.rijen[r][k]) teksten.push(voorwerp.rijen[r][k]);
          voorwerp.rijen[r][k] = '';
        }
      }
      voorwerp.rijen[nieuw.r][nieuw.k] = [voorwerp.rijen[nieuw.r][nieuw.k], ...teksten].filter(Boolean).join(' ');
      voorwerp.samen = (voorwerp.samen || []).filter((deel) => deel !== basis && !storend.includes(deel));
      voorwerp.samen.push(nieuw);
      return true;
    };

    const splitsen = (voorwerp, rij, kolom) => {
      const deel = deelOp(voorwerp, rij, kolom);
      if (!deel) return false;
      voorwerp.samen = voorwerp.samen.filter((ander) => ander !== deel);
      return true;
    };

    return { cel, zetCel, kaart, deelOp, voegRij, voegKolom, verwijderRij, verwijderKolom, samenvoegen, splitsen };
  })();

  return {
    BREED,
    TABEL,
    kopVoet,
    HOOG,
    PALET,
    LETTERTYPEN,
    ANIMATIES,
    OVERGANGEN,
    VORMEN,
    SOORTEN,
    esc,
    schoon,
    tekstVan,
    regelsVan,
    aantalPunten,
    eindStap,
    stappenVan,
    zichtbaarBij,
    puntStappen,
    volgendId,
    nieuweDia,
    nieuwTekst,
    nieuwBeeld,
    nieuwFilm,
    nieuwVorm,
    nieuwTabel,
    nieuwKnop,
    nieuwGrafiek,
    GRAFIEKSOORTEN,
    basis,
    migreer,
    migreerDia,
    kopieerDia,
    delen,
    omlijning,
  };
})();
