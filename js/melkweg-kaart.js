const MELKWEG_KAART = {
  afbeelding: 'afbeeldingen/les2/melkweg.jpg',
  beschrijving: 'De Melkweg van een afstand gezien: een platte spiraal met een heldere bol in het midden en meerdere spiraalarmen die eromheen draaien.',
  verhouding: '16 / 10',
  punten: [
    {
      id: 'zon',
      titel: 'Hier zijn wij',
      x: 60.3,
      y: 64.2,
      tekst: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ons zonnestelsel ligt in een kleine spiraalarm, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    },
    {
      id: 'centrum',
      titel: 'Het centrum en het zwarte gat',
      x: 50,
      y: 50,
      tekst: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris. In het midden zit Sagittarius A*, duis aute irure dolor in reprehenderit in voluptate velit esse.',
    },
    {
      id: 'arm-1',
      titel: 'Een spiraalarm',
      x: 74.2,
      y: 43.1,
      tekst: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error.',
    },
    {
      id: 'arm-2',
      titel: 'Nog een spiraalarm',
      x: 25.8,
      y: 56.9,
      tekst: 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet.',
    },
  ],
};

const MelkwegKaart = (() => {
  const SVG = 'http://www.w3.org/2000/svg';

  const tekenStelsel = () => {
    let zaad = 7;
    const willekeurig = () => {
      zaad = (zaad * 16807) % 2147483647;
      return zaad / 2147483647;
    };
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 160 100');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('class', 'kaart-stelsel');
    svg.setAttribute('aria-hidden', 'true');

    const verloop = document.createElementNS(SVG, 'radialGradient');
    verloop.setAttribute('id', 'kaart-bol');
    [['0', '#fff3c4', '1'], ['0.35', '#ffc94d', '0.55'], ['1', '#ffc94d', '0']].forEach(([positie, kleur, dekking]) => {
      const stop = document.createElementNS(SVG, 'stop');
      stop.setAttribute('offset', positie);
      stop.setAttribute('stop-color', kleur);
      stop.setAttribute('stop-opacity', dekking);
      verloop.append(stop);
    });
    const defs = document.createElementNS(SVG, 'defs');
    defs.append(verloop);
    svg.append(defs);

    const groep = document.createElementNS(SVG, 'g');
    groep.setAttribute('transform', 'translate(80 50) rotate(-18) scale(1 0.62)');
    const glans = document.createElementNS(SVG, 'circle');
    glans.setAttribute('r', '15');
    glans.setAttribute('fill', 'url(#kaart-bol)');
    groep.append(glans);

    for (let arm = 0; arm < 4; arm += 1) {
      for (let i = 0; i < 300; i += 1) {
        const r = 6 + willekeurig() ** 0.8 * 46;
        const hoek = (arm * Math.PI) / 2 + 2.6 * Math.log(r / 6) + (willekeurig() - 0.5) * 0.5;
        const ster = document.createElementNS(SVG, 'circle');
        ster.setAttribute('cx', (r * Math.cos(hoek)).toFixed(2));
        ster.setAttribute('cy', (r * Math.sin(hoek)).toFixed(2));
        ster.setAttribute('r', (0.25 + willekeurig() * 0.45).toFixed(2));
        ster.setAttribute('fill', willekeurig() > 0.8 ? '#ffd98a' : '#cfe3ff');
        ster.setAttribute('opacity', (0.35 + willekeurig() * 0.6).toFixed(2));
        groep.append(ster);
      }
    }
    svg.append(groep);
    return svg;
  };

  const bouw = (houder) => {
    const config = MELKWEG_KAART;
    const vlak = el('div', { class: 'kaart-vlak' });
    vlak.style.aspectRatio = config.verhouding;
    const afbeelding = el('img', { class: 'kaart-beeld', src: `${BASE}${config.afbeelding}`, alt: '', 'data-optioneel': '' });
    const reserve = tekenStelsel();
    const onderschrift = el('p', { class: 'kaart-onderschrift' }, `Plaatje volgt: ${config.beschrijving}`);
    const popup = el('div', { class: 'kaart-popup', role: 'dialog', 'aria-labelledby': 'kaart-popup-titel', hidden: '' });
    const titel = el('h3', { id: 'kaart-popup-titel' });
    const tekst = el('p', {});
    const sluit = el('button', { class: 'kaart-sluit', type: 'button' }, 'Sluiten');
    popup.append(titel, tekst, sluit);

    let open = null;
    const knoppen = new Map();

    const sluiten = (terug = true) => {
      if (!open) return;
      const knop = knoppen.get(open);
      knop.setAttribute('aria-expanded', 'false');
      knop.classList.remove('kaart-punt-aan');
      popup.hidden = true;
      open = null;
      if (terug) knop.focus();
    };

    const openen = (punt) => {
      if (open && open !== punt.id) sluiten(false);
      open = punt.id;
      const knop = knoppen.get(punt.id);
      knop.setAttribute('aria-expanded', 'true');
      knop.classList.add('kaart-punt-aan', 'kaart-punt-gezien');
      titel.textContent = punt.titel;
      tekst.textContent = punt.tekst;
      popup.hidden = false;
      sluit.focus({ preventScroll: true });
      popup.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    };

    config.punten.forEach((punt) => {
      const knop = el('button', { class: 'kaart-punt', type: 'button', 'aria-label': punt.titel, 'aria-expanded': 'false' });
      knop.style.left = `${punt.x}%`;
      knop.style.top = `${punt.y}%`;
      knop.addEventListener('click', (gebeurtenis) => {
        gebeurtenis.stopPropagation();
        if (open === punt.id) sluiten();
        else openen(punt);
      });
      knoppen.set(punt.id, knop);
    });

    sluit.addEventListener('click', () => sluiten());
    popup.addEventListener('click', (gebeurtenis) => gebeurtenis.stopPropagation());
    vlak.addEventListener('click', () => sluiten(false));
    houder.addEventListener('keydown', (gebeurtenis) => {
      if (gebeurtenis.key === 'Escape' && open) {
        gebeurtenis.stopPropagation();
        sluiten();
      }
    });

    const toon = () => houder.classList.add('kaart-foto');
    const verberg = () => {
      afbeelding.remove();
      houder.classList.remove('kaart-foto');
    };
    afbeelding.addEventListener('load', toon, { once: true });
    afbeelding.addEventListener('error', verberg, { once: true });

    vlak.append(reserve, afbeelding, ...knoppen.values());
    houder.replaceChildren(vlak, popup, onderschrift);
    if (afbeelding.complete && afbeelding.naturalWidth > 0) toon();
  };

  const start = () => {
    const houder = document.getElementById('melkweg-kaart');
    if (houder) bouw(houder);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
