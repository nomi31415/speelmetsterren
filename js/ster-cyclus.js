const STER_CYCLUS = [
  {
    id: 'nevel',
    naam: 'De wolk',
    tekst: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Een koude wolk van gas en stof in een nevel, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  },
  {
    id: 'babyster',
    naam: 'De babyster',
    tekst: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit.',
  },
  {
    id: 'volwassen',
    naam: 'De volwassen ster',
    tekst: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus.',
  },
  {
    id: 'einde',
    naam: 'Het einde',
    tekst: 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit. Kies hieronder wat er gebeurt met een ster zoals de zon en met een zware ster.',
    varianten: [
      {
        id: 'zon',
        naam: 'Een ster zoals de zon',
        tekst: 'Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit. De ster zwelt op en wordt een rode reus en daarna een witte dwerg.',
      },
      {
        id: 'zwaar',
        naam: 'Een zware ster',
        tekst: 'Ut labore et dolore magnam aliquam quaerat voluptatem. Een zware ster ontploft als supernova, en de resten vormen weer nieuwe wolken.',
      },
    ],
  },
];

const SterCyclus = (() => {
  const SVG = 'http://www.w3.org/2000/svg';

  const bouw = (houder) => {
    const aantal = STER_CYCLUS.length;
    let huidig = 0;
    let variant = 0;

    const ring = document.createElementNS(SVG, 'svg');
    ring.setAttribute('viewBox', '0 0 100 100');
    ring.setAttribute('class', 'cyclus-ring');
    ring.setAttribute('aria-hidden', 'true');
    const baan = document.createElementNS(SVG, 'circle');
    baan.setAttribute('cx', '50');
    baan.setAttribute('cy', '50');
    baan.setAttribute('r', '36');
    ring.append(baan);

    const hoek = (positie) => (positie / aantal) * 2 * Math.PI - Math.PI / 2;
    const plek = (positie, straal) => [50 + straal * Math.cos(hoek(positie)), 50 + straal * Math.sin(hoek(positie))];

    for (let i = 0; i < aantal; i += 1) {
      const midden = hoek(i + 0.5);
      const [x, y] = [50 + 36 * Math.cos(midden), 50 + 36 * Math.sin(midden)];
      const pijl = document.createElementNS(SVG, 'path');
      pijl.setAttribute('d', 'M -2.6 -2.4 L 2.6 0 L -2.6 2.4 Z');
      pijl.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((midden + Math.PI / 2) * 180) / Math.PI})`);
      ring.append(pijl);
    }

    const veld = el('div', { class: 'cyclus-veld' }, ring);
    const knoppen = STER_CYCLUS.map((stap, positie) => {
      const knop = el(
        'button',
        { class: `cyclus-knoop cyclus-${stap.id}`, type: 'button', 'aria-pressed': 'false' },
        el('span', { class: 'cyclus-beeld', 'aria-hidden': 'true' }),
        el('span', { class: 'cyclus-naam' }, stap.naam),
      );
      const [x, y] = plek(positie, 36);
      knop.style.left = `${x}%`;
      knop.style.top = `${y}%`;
      knop.addEventListener('click', () => kies(positie));
      veld.append(knop);
      return knop;
    });

    const titel = el('h3', { class: 'cyclus-titel' });
    const tekst = el('p', { class: 'cyclus-tekst' });
    const keuzes = el('div', { class: 'cyclus-keuzes', role: 'group', 'aria-label': 'Kies hoe de ster eindigt' });
    const vorige = el('button', { class: 'knop knop-secundair', type: 'button' }, '‹ Vorige stap');
    const volgende = el('button', { class: 'knop', type: 'button' });
    const paneel = el('div', { class: 'cyclus-paneel', 'aria-live': 'polite' }, titel, tekst, keuzes);
    const navigatie = el('div', { class: 'cyclus-navigatie' }, vorige, volgende);

    const toon = () => {
      const stap = STER_CYCLUS[huidig];
      knoppen.forEach((knop, positie) => {
        knop.setAttribute('aria-pressed', String(positie === huidig));
        knop.classList.toggle('cyclus-aan', positie === huidig);
      });
      keuzes.replaceChildren();
      if (stap.varianten) {
        const gekozen = stap.varianten[variant];
        titel.textContent = `${stap.naam}: ${gekozen.naam.toLowerCase()}`;
        tekst.textContent = gekozen.tekst;
        stap.varianten.forEach((optie, positie) => {
          const knop = el('button', { class: 'lagen-knop', type: 'button', 'aria-pressed': String(positie === variant) }, optie.naam);
          knop.addEventListener('click', () => {
            variant = positie;
            toon();
          });
          keuzes.append(knop);
        });
      } else {
        titel.textContent = stap.naam;
        tekst.textContent = stap.tekst;
      }
      keuzes.hidden = !stap.varianten;
      vorige.disabled = huidig === 0;
      volgende.textContent = huidig === aantal - 1 ? 'Opnieuw: de kringloop ↻' : 'Volgende stap ›';
    };

    const kies = (positie) => {
      huidig = positie;
      variant = 0;
      toon();
    };

    vorige.addEventListener('click', () => kies(huidig - 1));
    volgende.addEventListener('click', () => kies((huidig + 1) % aantal));

    houder.replaceChildren(veld, paneel, navigatie);
    toon();
  };

  const start = () => {
    const houder = document.getElementById('ster-cyclus');
    if (houder) bouw(houder);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
