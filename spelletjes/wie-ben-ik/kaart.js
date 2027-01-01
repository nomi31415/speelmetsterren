const WieBenIkKaart = (() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const MIDDEN = 170;

  const BAAN = {
    Mercurius: 20,
    Venus: 32,
    Aarde: 44,
    Mars: 56,
    Jupiter: 88,
    Saturnus: 106,
    Uranus: 122,
    Neptunus: 136,
  };

  const PLEKKEN = {
    Mercurius: { kaart: 'zonnestelsel', planeet: 'Mercurius', hoek: 200, tekst: 'Mercurius is de planeet die het dichtst bij de zon staat.' },
    Venus: { kaart: 'zonnestelsel', planeet: 'Venus', hoek: 320, tekst: 'Venus is de tweede planeet vanaf de zon.' },
    'De aarde': { kaart: 'zonnestelsel', planeet: 'Aarde', hoek: 70, tekst: 'De aarde is de derde planeet vanaf de zon.' },
    Mars: { kaart: 'zonnestelsel', planeet: 'Mars', hoek: 250, tekst: 'Mars is de vierde planeet vanaf de zon.' },
    Jupiter: { kaart: 'zonnestelsel', planeet: 'Jupiter', hoek: 150, tekst: 'Jupiter is de vijfde planeet vanaf de zon. Hij staat achter de planetoïdengordel.' },
    Saturnus: { kaart: 'zonnestelsel', planeet: 'Saturnus', hoek: 20, tekst: 'Saturnus is de zesde planeet vanaf de zon.' },
    Uranus: { kaart: 'zonnestelsel', planeet: 'Uranus', hoek: 295, tekst: 'Uranus is de zevende planeet vanaf de zon.' },
    Neptunus: { kaart: 'zonnestelsel', planeet: 'Neptunus', hoek: 110, tekst: 'Neptunus is de achtste en laatste planeet vanaf de zon.' },
    Pluto: { kaart: 'zonnestelsel', straal: 146, hoek: 40, tekst: 'Pluto zit in de Kuipergordel, voorbij Neptunus.' },
    Ceres: { kaart: 'zonnestelsel', straal: 72, hoek: 200, tekst: 'Ceres zit in de planetoïdengordel, tussen Mars en Jupiter.' },
    Eris: { kaart: 'zonnestelsel', straal: 159, hoek: 230, tekst: 'Eris draait nog veel verder weg dan Pluto.' },
    Makemake: { kaart: 'zonnestelsel', straal: 152, hoek: 330, tekst: 'Makemake zit in de Kuipergordel, voorbij Neptunus.' },
    'De maan': { kaart: 'zonnestelsel', planeet: 'Aarde', hoek: 70, maan: true, tekst: 'De maan draait om de aarde.' },
    Titan: { kaart: 'zonnestelsel', planeet: 'Saturnus', hoek: 20, maan: true, tekst: 'Titan draait om Saturnus.' },
    Io: { kaart: 'zonnestelsel', planeet: 'Jupiter', hoek: 150, maan: true, tekst: 'Io draait om Jupiter.' },
    Europa: { kaart: 'zonnestelsel', planeet: 'Jupiter', hoek: 150, maan: true, tekst: 'Europa draait om Jupiter.' },
    'Komeet Halley': { kaart: 'zonnestelsel', komeet: true, tekst: 'De komeet van Halley draait in een lange, platte baan om de zon. Hij komt tot voorbij Neptunus.' },
    Bennu: { kaart: 'zonnestelsel', straal: 50, hoek: 150, tekst: 'Bennu is een planetoïde die soms dicht bij de aarde komt.' },
    Eros: { kaart: 'zonnestelsel', straal: 50, hoek: 330, tekst: 'Eros is een planetoïde die in het binnenste deel van het zonnestelsel draait, dicht bij de aarde en Mars.' },
    'De zon': { kaart: 'beide', tekst: 'De zon staat in het midden van ons zonnestelsel. Ons zonnestelsel ligt in een spiraalarm van de Melkweg.' },
    Sirius: { kaart: 'melkweg', tekst: 'Sirius zit in de Melkweg, dichtbij ons: ongeveer 9 lichtjaar bij ons vandaan.' },
    'TRAPPIST-1e': { kaart: 'melkweg', tekst: 'TRAPPIST-1e zit in de Melkweg, ongeveer 40 lichtjaar bij ons vandaan.' },
    'Proxima b': { kaart: 'melkweg', tekst: 'Proxima b zit in de Melkweg, ongeveer 4 lichtjaar bij ons vandaan.' },
    '51 Pegasi b': { kaart: 'melkweg', tekst: '51 Pegasi b zit in de Melkweg, ongeveer 50 lichtjaar bij ons vandaan.' },
  };

  const punt = (straal, hoek) => {
    const radialen = (hoek * Math.PI) / 180;
    return { x: MIDDEN + straal * Math.cos(radialen), y: MIDDEN - straal * Math.sin(radialen) };
  };

  const afronden = (getal) => Math.round(getal * 10) / 10;

  const label = (x, y, tekst, extra = '') => {
    const dy = y - MIDDEN;
    const lengte = Math.hypot(x - MIDDEN, dy) || 1;
    const breed = tekst.length * 8;
    let rechts = x >= MIDDEN;
    if (rechts && x + 16 + breed > 336) rechts = false;
    else if (!rechts && x - 16 - breed < 4) rechts = true;
    const lx = x + (rechts ? 16 : -16);
    const ly = y + (dy / lengte) * 8 + 4;
    return `<text x="${afronden(lx)}" y="${afronden(ly)}" text-anchor="${rechts ? 'start' : 'end'}" class="wbk-label ${extra}">${tekst}</text>`;
  };

  const zonnestelselSvg = (lichaam, plek) => {
    const banen = Object.values(BAAN)
      .map((straal) => `<circle cx="${MIDDEN}" cy="${MIDDEN}" r="${straal}" class="wbk-baan"/>`)
      .join('');
    const gordels = `<circle cx="${MIDDEN}" cy="${MIDDEN}" r="72" class="wbk-gordel"/><circle cx="${MIDDEN}" cy="${MIDDEN}" r="150" class="wbk-gordel wbk-kuiper"/>`;
    const planeten = Object.entries(BAAN)
      .map(([, straal], i) => {
        const { x, y } = punt(straal, 30 + i * 47);
        return `<circle cx="${afronden(x)}" cy="${afronden(y)}" r="3" class="wbk-planeet"/>`;
      })
      .join('');

    let doel = '';
    let uitgelicht = null;
    if (plek.komeet) {
      doel += `<ellipse cx="228" cy="${MIDDEN}" rx="82" ry="58" class="wbk-komeetbaan"/>`;
      const t = (-52 * Math.PI) / 180;
      uitgelicht = { x: 228 + 82 * Math.cos(t), y: MIDDEN + 58 * Math.sin(t) };
    } else if (plek.planeet) {
      uitgelicht = punt(BAAN[plek.planeet], plek.hoek);
    } else if (plek.straal) {
      uitgelicht = punt(plek.straal, plek.hoek);
    } else {
      uitgelicht = { x: MIDDEN, y: MIDDEN };
    }

    let markering;
    if (plek.maan) {
      markering = `<circle cx="${afronden(uitgelicht.x)}" cy="${afronden(uitgelicht.y)}" r="3.5" class="wbk-planeet wbk-gastheer"/><circle cx="${afronden(uitgelicht.x + 9)}" cy="${afronden(uitgelicht.y - 9)}" r="4" class="wbk-doel"/><circle cx="${afronden(uitgelicht.x + 9)}" cy="${afronden(uitgelicht.y - 9)}" r="9" class="wbk-ring"/>`;
      uitgelicht = { x: uitgelicht.x + 9, y: uitgelicht.y - 9 };
    } else if (plek.kaart === 'beide') {
      markering = `<circle cx="${MIDDEN}" cy="${MIDDEN}" r="16" class="wbk-ring"/>`;
    } else {
      markering = `<circle cx="${afronden(uitgelicht.x)}" cy="${afronden(uitgelicht.y)}" r="5" class="wbk-doel"/><circle cx="${afronden(uitgelicht.x)}" cy="${afronden(uitgelicht.y)}" r="10" class="wbk-ring"/>`;
    }

    const naamLabel = plek.kaart === 'beide' ? label(MIDDEN + 6, MIDDEN + 6, lichaam.naam, 'wbk-doeltekst') : label(uitgelicht.x, uitgelicht.y, lichaam.naam, 'wbk-doeltekst');
    return `<rect width="340" height="340" class="wbk-achter"/>${banen}${gordels}${doel}<circle cx="${MIDDEN}" cy="${MIDDEN}" r="7" class="wbk-zon"/>${planeten}${markering}${naamLabel}<text x="170" y="330" text-anchor="middle" class="wbk-onder">Het zonnestelsel van boven gezien</text>`;
  };

  const ARM = (k, straal) => {
    const hoek = (k * Math.PI) / 2 + 1.9 * Math.log(straal / 18);
    return { x: MIDDEN + straal * Math.cos(hoek), y: MIDDEN + straal * Math.sin(hoek) };
  };

  const melkwegSvg = (lichaam, plek) => {
    const armen = [0, 1, 2, 3]
      .map((k) => {
        const punten = [];
        for (let straal = 18; straal <= 158; straal += 4) {
          const p = ARM(k, straal);
          punten.push(`${afronden(p.x)},${afronden(p.y)}`);
        }
        return `<polyline points="${punten.join(' ')}" class="wbk-arm"/>`;
      })
      .join('');
    const zon = ARM(1, 96);
    const dichtbij = plek.kaart === 'melkweg';
    const zonLabel = `<text x="${afronden(zon.x - 12)}" y="${afronden(zon.y + 22)}" text-anchor="end" class="wbk-label">Ons zonnestelsel</text>`;
    const doel = dichtbij
      ? `<circle cx="${afronden(zon.x)}" cy="${afronden(zon.y)}" r="3.5" class="wbk-zon"/><circle cx="${afronden(zon.x)}" cy="${afronden(zon.y)}" r="14" class="wbk-ring"/><text x="${afronden(zon.x + 6)}" y="${afronden(zon.y - 20)}" text-anchor="start" class="wbk-label wbk-doeltekst">${lichaam.naam}</text>${zonLabel}`
      : `<circle cx="${afronden(zon.x)}" cy="${afronden(zon.y)}" r="3.5" class="wbk-zon"/><circle cx="${afronden(zon.x)}" cy="${afronden(zon.y)}" r="12" class="wbk-ring"/><text x="${afronden(zon.x + 6)}" y="${afronden(zon.y - 18)}" text-anchor="start" class="wbk-label wbk-doeltekst">${lichaam.naam}</text>`;
    return `<rect width="340" height="340" class="wbk-achter"/>${armen}<circle cx="${MIDDEN}" cy="${MIDDEN}" r="26" class="wbk-kern"/><circle cx="${MIDDEN}" cy="${MIDDEN}" r="9" class="wbk-kern-licht"/>${doel}<text x="170" y="330" text-anchor="middle" class="wbk-onder">De Melkweg van boven gezien</text>`;
  };

  const maakSvg = (inhoud, beschrijving) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 340 340');
    svg.setAttribute('class', 'wbk-kaart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', beschrijving);
    svg.innerHTML = inhoud;
    return svg;
  };

  const maak = (lichaam) => {
    const plek = PLEKKEN[lichaam.naam];
    const vak = document.createElement('div');
    vak.className = 'wbk';
    if (!plek) return vak;
    const kaarten = document.createElement('div');
    kaarten.className = `wbk-kaarten${plek.kaart === 'beide' ? ' wbk-twee' : ''}`;
    if (plek.kaart === 'zonnestelsel' || plek.kaart === 'beide') {
      kaarten.append(maakSvg(zonnestelselSvg(lichaam, plek), `Kaartje van het zonnestelsel. ${plek.tekst}`));
    }
    if (plek.kaart === 'melkweg' || plek.kaart === 'beide') {
      kaarten.append(maakSvg(melkwegSvg(lichaam, plek), `Kaartje van de Melkweg. ${plek.tekst}`));
    }
    const tekst = document.createElement('p');
    tekst.className = 'wbk-tekst';
    tekst.textContent = plek.tekst;
    const noot = document.createElement('p');
    noot.className = 'wbi-noot wbk-noot';
    noot.textContent = 'Dit kaartje is niet op schaal. In het echt liggen de afstanden veel groter.';
    vak.append(kaarten, tekst, noot);
    return vak;
  };

  const namen = () => Object.keys(PLEKKEN);

  return { maak, namen };
})();
