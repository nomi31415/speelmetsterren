const PresentatieStage = (() => {
  const { BREED, HOOG } = PresentatieModel;
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const SVG = 'http://www.w3.org/2000/svg';

  const svgKnoop = (naam, eigenschappen) => {
    const knoop = document.createElementNS(SVG, naam);
    Object.entries(eigenschappen).forEach(([sleutel, waarde]) => knoop.setAttribute(sleutel, String(waarde)));
    return knoop;
  };

  const lettertype = (sleutel) => (PresentatieModel.LETTERTYPEN[sleutel] || PresentatieModel.LETTERTYPEN.site)[1];

  const bronVan = (opties, pad) => (opties.bron ? opties.bron(pad) : pad);

  const zetTekstStijl = (inhoud, voorwerp) => {
    inhoud.style.fontSize = `${voorwerp.grootte || 56}px`;
    inhoud.style.color = voorwerp.kleur || '#ffffff';
    inhoud.style.fontFamily = lettertype(voorwerp.font);
    inhoud.style.textAlign = voorwerp.uitlijn === 'midden' ? 'center' : voorwerp.uitlijn === 'rechts' ? 'right' : 'left';
    inhoud.style.fontWeight = voorwerp.vet ? '800' : '500';
    inhoud.style.lineHeight = String(voorwerp.regelafstand || 1.25);
    inhoud.style.textTransform = voorwerp.hoofdletters === 'hoofd' ? 'uppercase' : voorwerp.hoofdletters === 'klein' ? 'lowercase' : 'none';
    inhoud.style.justifyContent = voorwerp.verticaal === 'midden' ? 'center' : voorwerp.verticaal === 'onder' ? 'flex-end' : 'flex-start';
  };

  const vulTekst = (inhoud, voorwerp) => {
    inhoud.className = 'pr-inh pr-t';
    zetTekstStijl(inhoud, voorwerp);
    const tekst = maak('div', { class: 'pr-t-tekst', 'data-teken': voorwerp.teken || 'bol' });
    tekst.innerHTML = PresentatieModel.schoon(voorwerp.html);
    tekst.querySelectorAll('a').forEach((koppeling) => {
      koppeling.target = '_blank';
      koppeling.rel = 'noopener noreferrer';
    });
    inhoud.replaceChildren(tekst);
  };

  const vulVorm = (inhoud, voorwerp) => {
    inhoud.className = 'pr-inh pr-v';
    inhoud.replaceChildren();
    inhoud.style.opacity = String(voorwerp.dekking === undefined ? 1 : voorwerp.dekking);
    const rand = voorwerp.randdikte && voorwerp.rand ? `${voorwerp.randdikte}px solid ${voorwerp.rand}` : 'none';
    const breed = Math.max(1, voorwerp.w);
    const hoog = Math.max(1, voorwerp.h);
    if (voorwerp.vorm === 'pijl' || voorwerp.vorm === 'lijn') {
      const vlak = svgKnoop('svg', { width: breed, height: hoog, viewBox: `0 0 ${breed} ${hoog}`, 'aria-hidden': 'true' });
      vlak.style.overflow = 'visible';
      if (voorwerp.vorm === 'lijn') {
        const dikte = Math.max(2, voorwerp.randdikte || 10);
        vlak.append(svgKnoop('line', { x1: dikte / 2, y1: hoog / 2, x2: breed - dikte / 2, y2: hoog / 2, stroke: voorwerp.vulling, 'stroke-width': dikte, 'stroke-linecap': 'round' }));
      } else {
        const schacht = hoog * 0.38;
        const kop = Math.min(breed * 0.45, hoog * 0.9);
        const midden = hoog / 2;
        const punten = [[0, midden - schacht / 2], [breed - kop, midden - schacht / 2], [breed - kop, 0], [breed, midden], [breed - kop, hoog], [breed - kop, midden + schacht / 2], [0, midden + schacht / 2]];
        vlak.append(svgKnoop('polygon', { points: punten.map((punt) => punt.join(',')).join(' '), fill: voorwerp.vulling, stroke: voorwerp.randdikte && voorwerp.rand ? voorwerp.rand : 'none', 'stroke-width': voorwerp.randdikte || 0, 'stroke-linejoin': 'round' }));
      }
      inhoud.append(vlak);
      return;
    }
    inhoud.style.border = rand;
    inhoud.style.boxSizing = 'border-box';
    inhoud.style.borderRadius = voorwerp.vorm === 'cirkel' ? '50%' : `${voorwerp.afronding || 0}px`;
    inhoud.style.background = voorwerp.vulling2 ? `radial-gradient(circle at 32% 30%, ${voorwerp.vulling}, ${voorwerp.vulling2})` : voorwerp.vulling;
    if (voorwerp.vulling2) inhoud.style.boxShadow = 'inset -18px -22px 50px rgba(0,0,0,0.35)';
    else inhoud.style.boxShadow = '';
  };

  const vulBeeld = (inhoud, voorwerp, opties) => {
    inhoud.className = 'pr-inh pr-b';
    const beeld = maak('img', { src: bronVan(opties, voorwerp.src), alt: voorwerp.alt || '', draggable: 'false' });
    const snij = voorwerp.snij || {};
    const links = snij.l || 0;
    const boven = snij.t || 0;
    const breedDeel = 1 - links - (snij.r || 0);
    const hoogDeel = 1 - boven - (snij.b || 0);
    const bijgesneden = links > 0 || boven > 0 || breedDeel < 1 || hoogDeel < 1;
    if (bijgesneden) {
      beeld.style.cssText = `position:absolute;max-width:none;object-fit:fill;width:${100 / breedDeel}%;height:${100 / hoogDeel}%;left:${(-links / breedDeel) * 100}%;top:${(-boven / hoogDeel) * 100}%`;
    } else {
      beeld.style.objectFit = voorwerp.passen === 'vullen' ? 'cover' : 'contain';
    }
    const masker = voorwerp.masker || 'geen';
    inhoud.style.position = 'relative';
    inhoud.style.overflow = bijgesneden || masker !== 'geen' || voorwerp.randdikte ? 'hidden' : '';
    inhoud.style.borderRadius = masker === 'rond' ? '50%' : masker === 'afgerond' ? '6%' : '';
    inhoud.style.boxSizing = 'border-box';
    inhoud.style.border = voorwerp.randdikte && voorwerp.rand ? `${voorwerp.randdikte}px solid ${voorwerp.rand}` : '';
    inhoud.replaceChildren(beeld);
  };

  const vulFilm = (inhoud, voorwerp, opties) => {
    inhoud.className = 'pr-inh pr-f';
    const film = maak('video', { src: bronVan(opties, voorwerp.src), 'aria-label': voorwerp.alt || '', preload: 'metadata', draggable: 'false' });
    if (voorwerp.poster) film.poster = bronVan(opties, voorwerp.poster);
    film.loop = true;
    film.muted = true;
    film.playsInline = true;
    film.controls = Boolean(voorwerp.bediening) && !opties.beamer && !opties.stil && !opties.bewerken;
    film.style.objectFit = voorwerp.passen === 'vullen' ? 'cover' : 'contain';
    inhoud.replaceChildren(film);
  };

  const vulTabel = (inhoud, voorwerp) => {
    inhoud.className = 'pr-inh pr-tabel-houder';
    inhoud.style.fontSize = `${voorwerp.grootte || 40}px`;
    inhoud.style.color = voorwerp.kleur || '#ffffff';
    inhoud.style.fontFamily = lettertype(voorwerp.font);
    const ontwerp = PresentatieModel.TABEL;
    const kaart = ontwerp.kaart(voorwerp);
    const tabel = maak('table', { class: `pr-tabel pr-tabel-${voorwerp.stijl || 'standaard'}${voorwerp.strepen ? ' pr-tabel-strepen' : ''}${voorwerp.eersteKolom ? ' pr-tabel-eerstekolom' : ''}` });
    tabel.style.setProperty('--lijn', voorwerp.lijnkleur || '#c5cbf6');
    (voorwerp.rijen || []).forEach((rij, rijNr) => {
      const regel = maak('tr', {});
      rij.forEach((tekst, kolomNr) => {
        const plek = kaart[rijNr][kolomNr];
        if (plek.verborgen) return;
        const cel = document.createElement(voorwerp.kop && rijNr === 0 ? 'th' : 'td');
        cel.textContent = tekst;
        cel.dataset.rij = String(rijNr);
        cel.dataset.kolom = String(kolomNr);
        if (plek.b > 1) cel.colSpan = plek.b;
        if (plek.h > 1) cel.rowSpan = plek.h;
        const eigen = ontwerp.cel(voorwerp, rijNr, kolomNr);
        if (eigen.uitl) cel.style.textAlign = eigen.uitl === 'midden' ? 'center' : eigen.uitl === 'rechts' ? 'right' : 'left';
        if (eigen.vert) cel.style.verticalAlign = eigen.vert === 'midden' ? 'middle' : eigen.vert === 'onder' ? 'bottom' : 'top';
        if (eigen.vul) cel.style.background = eigen.vul;
        regel.append(cel);
      });
      tabel.append(regel);
    });
    inhoud.replaceChildren(tabel);
  };

  const vulKnop = (inhoud, voorwerp, opties) => {
    inhoud.className = 'pr-inh pr-k';
    const echt = voorwerp.href && !opties.bewerken && !opties.beamer && !opties.stil;
    const knop = echt
      ? maak('a', { href: voorwerp.href, target: '_blank', rel: 'noopener noreferrer' }, voorwerp.tekst)
      : maak('span', {}, voorwerp.tekst);
    knop.style.background = voorwerp.vulling || '#ffc94d';
    knop.style.color = voorwerp.kleur || '#1b1445';
    knop.style.fontSize = `${voorwerp.grootte || 44}px`;
    inhoud.replaceChildren(knop);
  };

  const vulSimulatie = (inhoud, voorwerp, opties) => {
    inhoud.className = 'pr-inh pr-k pr-sim';
    if (opties.beamer && !opties.bewerken) {
      inhoud.replaceChildren();
      return;
    }
    const knop = maak('button', { type: 'button', 'data-actie': 'live', tabindex: opties.bewerken || opties.stil ? '-1' : null }, voorwerp.knop || 'Start de live simulatie');
    inhoud.replaceChildren(knop);
  };

  const vulTimer = (inhoud, voorwerp, opties) => {
    inhoud.className = 'pr-inh pr-tm';
    const blok = opties.timer ? opties.timer() : null;
    const toon = blok || (opties.stil || opties.bewerken ? maak('div', { class: 'pr-timer pr-timer-leeg' }, maak('output', { class: 'pr-timer-cijfers' }, '00:00')) : null);
    inhoud.replaceChildren(...(toon ? [toon] : []));
  };

  const GRAFIEKKLEUREN = ['#ffc94d', '#5fe0b8', '#c9a8ff', '#7fb2ff', '#ff8f8f', '#f5a25d', '#e6e6e6', '#8fd3ff'];

  const mooiMaximum = (waarde) => {
    if (!(waarde > 0)) return 4;
    const kwart = waarde / 4;
    const macht = 10 ** Math.floor(Math.log10(kwart));
    const stap = [1, 2, 2.5, 5, 10].map((deel) => deel * macht).find((kandidaat) => kandidaat >= kwart);
    return stap * 4;
  };

  const getalTekst = (waarde) => Number(waarde).toLocaleString('nl-NL', { maximumFractionDigits: 2 });

  const vulGrafiek = (inhoud, voorwerp) => {
    inhoud.className = 'pr-inh pr-gr';
    const breed = Math.max(40, voorwerp.w);
    const hoog = Math.max(40, voorwerp.h);
    const g = voorwerp.grootte || 32;
    const kleur = voorwerp.kleur || '#ffffff';
    const reeks = (voorwerp.reeks || []).filter((rij) => Number.isFinite(Number(rij.waarde))).map((rij) => ({ naam: String(rij.naam), waarde: Math.max(0, Number(rij.waarde)) }));
    const svg = svgKnoop('svg', { width: breed, height: hoog, viewBox: `0 0 ${breed} ${hoog}`, role: 'img', 'aria-label': `${voorwerp.titel || 'Grafiek'}: ${reeks.map((rij) => `${rij.naam} ${getalTekst(rij.waarde)}`).join(', ')}` });
    const tekst = (x, y, inhoudTekst, opties = {}) => {
      const knoop = svgKnoop('text', { x, y, fill: kleur, 'font-size': opties.grootte || g, 'text-anchor': opties.anker || 'middle', 'font-family': lettertype(voorwerp.font), 'font-weight': opties.vet ? 800 : 500 });
      knoop.textContent = inhoudTekst;
      return knoop;
    };
    const kopHoogte = voorwerp.titel ? g * 1.9 : g * 0.6;
    if (voorwerp.titel) svg.append(tekst(breed / 2, g * 1.25, voorwerp.titel, { vet: true, grootte: g * 1.15 }));
    const totaal = reeks.reduce((som, rij) => som + rij.waarde, 0);
    if (!reeks.length || (voorwerp.soort === 'taart' && totaal <= 0)) {
      svg.append(tekst(breed / 2, hoog / 2, 'Vul gegevens in', { anker: 'middle' }));
    } else if (voorwerp.soort === 'taart') {
      const straal = Math.max(10, Math.min((breed * 0.5) / 2, (hoog - kopHoogte) / 2) - 6);
      const midX = straal + 16;
      const midY = kopHoogte + (hoog - kopHoogte) / 2;
      let hoek = -Math.PI / 2;
      reeks.forEach((rij, nummer) => {
        const deel = rij.waarde / totaal;
        if (deel <= 0) return;
        const eind = hoek + deel * Math.PI * 2;
        const kleurTaart = GRAFIEKKLEUREN[nummer % GRAFIEKKLEUREN.length];
        if (deel >= 0.9999) {
          svg.append(svgKnoop('circle', { cx: midX, cy: midY, r: straal, fill: kleurTaart, stroke: '#12184f', 'stroke-width': 3 }));
        } else {
          const groot = deel > 0.5 ? 1 : 0;
          const d = `M ${midX} ${midY} L ${midX + straal * Math.cos(hoek)} ${midY + straal * Math.sin(hoek)} A ${straal} ${straal} 0 ${groot} 1 ${midX + straal * Math.cos(eind)} ${midY + straal * Math.sin(eind)} Z`;
          svg.append(svgKnoop('path', { d, fill: kleurTaart, stroke: '#12184f', 'stroke-width': 3 }));
        }
        hoek = eind;
      });
      const legendaX = midX + straal + 40;
      const regel = g * 1.5;
      const startY = midY - ((reeks.length - 1) * regel) / 2;
      reeks.forEach((rij, nummer) => {
        const y = startY + nummer * regel;
        svg.append(svgKnoop('rect', { x: legendaX, y: y - g * 0.7, width: g * 0.8, height: g * 0.8, fill: GRAFIEKKLEUREN[nummer % GRAFIEKKLEUREN.length], rx: 4 }));
        svg.append(tekst(legendaX + g, y, `${rij.naam}: ${getalTekst(rij.waarde)} (${Math.round((rij.waarde / totaal) * 100)}%)`, { anker: 'start', grootte: g * 0.85 }));
      });
    } else {
      const maximum = mooiMaximum(Math.max(...reeks.map((rij) => rij.waarde)));
      const links = g * 0.6 + String(getalTekst(maximum)).length * g * 0.55;
      const onder = g * 1.9;
      const vlakB = breed - links - g * 0.6;
      const vlakH = hoog - kopHoogte - onder - g * 0.6;
      const y0 = kopHoogte + g * 0.6 + vlakH;
      for (let streep = 0; streep <= 4; streep += 1) {
        const y = y0 - (vlakH * streep) / 4;
        svg.append(svgKnoop('line', { x1: links, y1: y, x2: links + vlakB, y2: y, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': streep === 0 ? 3 : 1.5 }));
        svg.append(tekst(links - g * 0.4, y + g * 0.32, getalTekst((maximum * streep) / 4), { anker: 'end', grootte: g * 0.8 }));
      }
      const vak = vlakB / reeks.length;
      const punten = reeks.map((rij, nummer) => ({ x: links + vak * (nummer + 0.5), y: y0 - (rij.waarde / maximum) * vlakH, rij, nummer }));
      if (voorwerp.soort === 'lijn') {
        svg.append(svgKnoop('polyline', { points: punten.map((punt) => `${punt.x},${punt.y}`).join(' '), fill: 'none', stroke: GRAFIEKKLEUREN[0], 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
        punten.forEach((punt) => svg.append(svgKnoop('circle', { cx: punt.x, cy: punt.y, r: 9, fill: GRAFIEKKLEUREN[0], stroke: '#12184f', 'stroke-width': 3 })));
      } else {
        punten.forEach((punt) => svg.append(svgKnoop('rect', { x: punt.x - vak * 0.3, y: punt.y, width: vak * 0.6, height: Math.max(0, y0 - punt.y), fill: GRAFIEKKLEUREN[punt.nummer % GRAFIEKKLEUREN.length], rx: 4 })));
      }
      punten.forEach((punt) => {
        svg.append(tekst(punt.x, punt.y - g * 0.4, getalTekst(punt.rij.waarde), { grootte: g * 0.85, vet: true }));
        svg.append(tekst(punt.x, y0 + g * 1.3, punt.rij.naam.length > Math.max(6, vak / (g * 0.5)) ? `${punt.rij.naam.slice(0, Math.max(5, Math.floor(vak / (g * 0.5)) - 1))}…` : punt.rij.naam, { grootte: g * 0.85 }));
      });
    }
    inhoud.replaceChildren(svg);
  };

  const SCHADUWEN = { zacht: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.45))', sterk: 'drop-shadow(0 16px 28px rgba(0, 0, 0, 0.75))' };

  const VULLERS = { tekst: vulTekst, vorm: vulVorm, beeld: vulBeeld, film: vulFilm, tabel: vulTabel, knop: vulKnop, simulatie: vulSimulatie, timer: vulTimer, grafiek: vulGrafiek };

  const vulObject = (knoop, voorwerp, opties) => {
    knoop.style.left = `${voorwerp.x}px`;
    knoop.style.top = `${voorwerp.y}px`;
    knoop.style.width = `${voorwerp.w}px`;
    knoop.style.height = `${voorwerp.h}px`;
    knoop.style.transform = voorwerp.rot ? `rotate(${voorwerp.rot}deg)` : '';
    const inhoud = knoop.querySelector(':scope > .pr-inh');
    if (VULLERS[voorwerp.type]) VULLERS[voorwerp.type](inhoud, voorwerp, opties);
    inhoud.style.opacity = voorwerp.dekking === undefined || voorwerp.dekking === 1 ? '' : String(voorwerp.dekking);
    inhoud.style.filter = SCHADUWEN[voorwerp.schaduw] || '';
    if (voorwerp.type === 'tekst' && voorwerp.opsomming && voorwerp.stapsgewijs && !opties.bewerken) stapLijst(knoop, voorwerp, opties.stap || 0, false);
  };

  const animatieKlasse = (soort) => `pr-in-${soort}`;

  const stapLijst = (knoop, voorwerp, stap, animeer) => {
    const items = [...knoop.querySelectorAll('li')];
    const stappen = PresentatieModel.puntStappen(voorwerp) || [];
    items.forEach((item, positie) => {
      const zichtbaar = stap >= (stappen[positie] || 1);
      const was = !item.classList.contains('pr-punt-verborgen');
      item.classList.toggle('pr-punt-verborgen', !zichtbaar);
      if (zichtbaar && !was && animeer) animeerKnoop(item, voorwerp.animatie ? voorwerp.animatie.soort : 'verschijnen');
    });
  };

  const animeerKnoop = (knoop, soort) => {
    if (!soort || soort === 'geen') return;
    const klasse = animatieKlasse(soort);
    knoop.classList.remove(klasse);
    void knoop.offsetWidth;
    knoop.classList.add(klasse);
    knoop.addEventListener('animationend', () => knoop.classList.remove(klasse), { once: true });
  };

  const zetStap = (stage, dia, stap, animeer) => {
    dia.objecten.forEach((voorwerp) => {
      const knoop = stage.querySelector(`.pr-obj[data-id="${voorwerp.id}"]`);
      if (!knoop) return;
      const zichtbaar = PresentatieModel.zichtbaarBij(voorwerp, stap) && !(voorwerp.type === 'tekst' && voorwerp.opsomming && voorwerp.stapsgewijs && voorwerp.animatie && stap < voorwerp.animatie.stap);
      const was = !knoop.classList.contains('pr-weg');
      knoop.classList.toggle('pr-weg', !zichtbaar);
      if (zichtbaar && !was && animeer && voorwerp.animatie) animeerKnoop(knoop.querySelector(':scope > .pr-inh'), voorwerp.animatie.soort);
      if (voorwerp.type === 'tekst' && voorwerp.opsomming && voorwerp.stapsgewijs) stapLijst(knoop, voorwerp, stap, animeer && zichtbaar);
    });
  };

  const bouw = (dia, opties = {}) => {
    const aflevering = opties.aflevering;
    const stage = maak('div', { class: 'pr-stage' });
    if (aflevering && aflevering.kleur) {
      stage.style.setProperty('--aflevering-1', aflevering.kleur[0]);
      stage.style.setProperty('--aflevering-2', aflevering.kleur[1]);
    }
    const stap = opties.bewerken ? PresentatieModel.stappenVan(dia) + 1 : opties.stap || 0;
    (dia.objecten || []).forEach((voorwerp) => {
      const knoop = maak('div', { class: 'pr-obj', 'data-id': voorwerp.id, 'data-type': voorwerp.type }, maak('div', { class: 'pr-inh' }));
      vulObject(knoop, voorwerp, { ...opties, stap });
      stage.append(knoop);
    });
    const rand = PresentatieModel.kopVoet(aflevering, aflevering && aflevering.dias ? aflevering.dias.indexOf(dia) : -1);
    if (rand.kop) stage.append(maak('div', { class: 'pr-rand pr-rand-kop' }, rand.kop));
    if (rand.voet) stage.append(maak('div', { class: 'pr-rand pr-rand-voet' }, rand.voet));
    if (rand.nummer) stage.append(maak('div', { class: 'pr-rand pr-rand-nummer' }, rand.nummer));
    const vlak = maak('div', { class: 'pr-vlak' }, stage);
    const houder = maak('div', { class: `pr-vh${opties.stil ? ' pr-vh-stil' : ''}` }, vlak);
    if (!opties.bewerken) zetStap(stage, dia, opties.stap || 0, false);
    return houder;
  };

  const pas = (wortel) => {
    wortel.querySelectorAll('.pr-vh').forEach((houder) => {
      const vlak = houder.firstElementChild;
      const stage = vlak && vlak.firstElementChild;
      if (!stage) return;
      const breed = houder.clientWidth;
      const hoog = houder.clientHeight;
      if (!breed || !hoog) return;
      const zoom = Number(houder.dataset.zoom) || 1;
      const schaal = Math.min(breed / BREED, hoog / HOOG) * zoom;
      vlak.style.width = `${BREED * schaal}px`;
      vlak.style.height = `${HOOG * schaal}px`;
      stage.style.transform = `scale(${schaal})`;
      stage.dataset.schaal = String(schaal);
      const lagen = vlak.querySelector(':scope > .pr-lagen');
      if (lagen) {
        lagen.style.transform = `scale(${schaal})`;
        lagen.style.setProperty('--inv', String(1 / schaal));
      }
      stage.style.setProperty('--inv', String(1 / schaal));
    });
  };

  const miniatuur = (dia, aflevering, bron) => bouw(dia, { aflevering, bron, stil: true, stap: PresentatieModel.stappenVan(dia) });

  return { bouw, vulObject, zetStap, pas, miniatuur, animeerKnoop, zetTekstStijl };
})();
