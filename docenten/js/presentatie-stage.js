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
    inhoud.style.justifyContent = voorwerp.verticaal === 'midden' ? 'center' : voorwerp.verticaal === 'onder' ? 'flex-end' : 'flex-start';
  };

  const vulTekst = (inhoud, voorwerp) => {
    inhoud.className = 'pr-inh pr-t';
    zetTekstStijl(inhoud, voorwerp);
    const tekst = maak('div', { class: 'pr-t-tekst', 'data-teken': voorwerp.teken || 'bol' });
    tekst.innerHTML = PresentatieModel.schoon(voorwerp.html);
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
    const tabel = maak('table', { class: 'pr-tabel' });
    tabel.style.setProperty('--lijn', voorwerp.lijnkleur || '#c5cbf6');
    (voorwerp.rijen || []).forEach((rij, rijNr) => {
      const regel = maak('tr', {});
      rij.forEach((tekst, kolomNr) => {
        const cel = document.createElement(voorwerp.kop && rijNr === 0 ? 'th' : 'td');
        cel.textContent = tekst;
        cel.dataset.rij = String(rijNr);
        cel.dataset.kolom = String(kolomNr);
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

  const SCHADUWEN = { zacht: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.45))', sterk: 'drop-shadow(0 16px 28px rgba(0, 0, 0, 0.75))' };

  const VULLERS = { tekst: vulTekst, vorm: vulVorm, beeld: vulBeeld, film: vulFilm, tabel: vulTabel, knop: vulKnop, simulatie: vulSimulatie, timer: vulTimer };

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
      const schaal = Math.min(breed / BREED, hoog / HOOG);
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
