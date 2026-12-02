(async () => {
  const formulier = document.getElementById('zoek-formulier');
  const veld = document.getElementById('zoekterm');
  const knop = formulier.querySelector('button[type="submit"]');
  const status = document.getElementById('zoek-status');
  const resultaten = document.getElementById('resultaten');

  const VERDIEPING = [
    { pad: 'verdieping/les1-planeten.html', context: 'Les 1: Waarom is dit zo? De planeten' },
    { pad: 'verdieping/les1-overig.html', context: 'Les 1: Andere dingen in ons zonnestelsel' },
    { pad: 'verdieping/les1-uitleg.html', context: 'Les 1: Extra uitleg' },
    { pad: 'verdieping/woorden/zwaartekracht.html', context: 'Woordenlijst' },
  ];
  const OVERSLAAN = ['feedback'];
  const MAX_RESULTATEN = 20;
  const SNIPPET_LENGTE = 140;

  const meld = (tekst, fout = false) => {
    status.textContent = tekst;
    status.classList.toggle('fout', fout);
  };

  const normaal = (tekst) =>
    Array.from(tekst)
      .map((teken) => teken.normalize('NFD')[0].toLowerCase())
      .join('');

  const schoon = (tekst) => tekst.replace(/\s+/g, ' ').trim();

  const tekstVan = (knoop) => {
    const kopie = knoop.cloneNode(true);
    kopie.querySelectorAll('script, style, button, .visueel-verborgen').forEach((deel) => deel.remove());
    const uitleg = Array.prototype.slice
      .call(knoop.querySelectorAll('[data-uitleg]'))
      .map((woord) => woord.dataset.uitleg)
      .join(' ');
    return schoon(`${kopie.textContent} ${uitleg}`);
  };

  const eenheden = (document_, pad, context) => {
    const lijst = [];
    const hoofd = document_.querySelector('main') || document_.body;
    const kop = hoofd.querySelector('h1');
    const paginaTitel = kop ? schoon(kop.textContent) : context;
    const intro = hoofd.querySelector('.intro');

    lijst.push({
      titel: paginaTitel,
      tekst: intro ? tekstVan(intro) : '',
      context,
      href: pad,
    });

    hoofd.querySelectorAll('section, .verhaal-kaart, .zon-tegel').forEach((blok) => {
      let titel;
      let anker = blok.id;
      if (blok.classList.contains('zon-tegel')) {
        const titelKnoop = blok.querySelector('.zon-tegel-titel');
        const inhoud = blok.querySelector('.zon-tegel-inhoud');
        titel = titelKnoop ? schoon(titelKnoop.textContent) : '';
        anker = inhoud ? inhoud.id : '';
      } else {
        const kopKnoop = blok.querySelector('h2, h3');
        titel = kopKnoop ? schoon(kopKnoop.textContent) : '';
      }
      if (!titel || (blok.classList.contains('verhaal-kaart') && blok.hasAttribute('data-intro'))) return;
      const tekst = blok.classList.contains('zon-tegel') ? tekstVan(blok.querySelector('.zon-tegel-inhoud')) : tekstVan(blok);
      lijst.push({ titel, tekst, context, href: anker ? `${pad}#${anker}` : pad });
    });

    return lijst;
  };

  const haalOp = async (pad, context) => {
    try {
      const antwoord = await fetch(`${BASE}${pad}`, { credentials: 'same-origin' });
      if (!antwoord.ok) return [];
      const html = await antwoord.text();
      const document_ = new DOMParser().parseFromString(html, 'text/html');
      return eenheden(document_, pad, context);
    } catch {
      return [];
    }
  };

  const bronnenVoor = async (sessie) => {
    const bronnen = [];
    const open = await Student.lessen(sessie.studentId);
    for (const les of open) {
      const gegevens = Manifest.les(les.lesson_number);
      if (!gegevens) continue;
      const toegang = await Voortgang.toegang(sessie.studentId, les.lesson_number);
      gegevens.secties.forEach((sectie) => {
        if (OVERSLAAN.includes(sectie.slug)) return;
        const mag = toegang.has(sectie.slug) ? toegang.get(sectie.slug) : Manifest.standaardOpen(les.lesson_number, sectie.slug);
        if (mag) bronnen.push({ pad: Manifest.pad(les.lesson_number, sectie.slug), context: `Les ${les.lesson_number}: ${sectie.titel}` });
      });
    }
    return bronnen.concat(VERDIEPING);
  };

  let index = null;

  const bouwIndex = async (sessie) => {
    const bronnen = await bronnenVoor(sessie);
    const delen = await Promise.all(bronnen.map((bron) => haalOp(bron.pad, bron.context)));
    const alles = [].concat.apply([], delen);
    if (!alles.length) throw new Error('geen-inhoud');
    return alles.map((eenheid) => ({
      ...eenheid,
      titelNormaal: normaal(eenheid.titel),
      tekstNormaal: normaal(eenheid.tekst),
    }));
  };

  const tel = (haystack, woord) => {
    let aantal = 0;
    let hele = 0;
    let begin = 0;
    for (let plek = haystack.indexOf(woord); plek !== -1; plek = haystack.indexOf(woord, begin)) {
      begin = plek + woord.length;
      aantal += 1;
      const voor = plek === 0 ? ' ' : haystack[plek - 1];
      const na = begin >= haystack.length ? ' ' : haystack[begin];
      const letter = /[a-z0-9]/;
      if (!letter.test(voor) && !letter.test(na)) hele += 1;
    }
    return { aantal, hele };
  };

  const beginsMet = (haystack, woord) => haystack.split(/[^a-z0-9]+/).some((deel) => deel.startsWith(woord));

  const score = (eenheid, woorden) => {
    let totaal = 0;
    for (const woord of woorden) {
      const inTitel = tel(eenheid.titelNormaal, woord);
      const inTekst = tel(eenheid.tekstNormaal, woord);
      if (!inTitel.aantal && !inTekst.aantal) return 0;
      if (inTitel.hele) totaal += 20;
      else if (beginsMet(eenheid.titelNormaal, woord)) totaal += 12;
      else if (inTitel.aantal) totaal += 7;
      totaal += Math.min(inTekst.hele, 5) * 2 + Math.min(inTekst.aantal - inTekst.hele, 5);
    }
    if (eenheid.titelNormaal.replace(/^(de|het|een) /, '') === woorden.join(' ')) totaal += 30;
    if (woorden.length > 1 && eenheid.titelNormaal.includes(woorden.join(' '))) totaal += 15;
    return totaal;
  };

  const markeer = (tekst, woorden) => {
    const normaleTekst = normaal(tekst);
    const bereiken = [];
    woorden.forEach((woord) => {
      for (let plek = normaleTekst.indexOf(woord); plek !== -1; plek = normaleTekst.indexOf(woord, plek + woord.length)) {
        bereiken.push([plek, plek + woord.length]);
      }
    });
    bereiken.sort((a, b) => a[0] - b[0]);
    const samen = [];
    bereiken.forEach((bereik) => {
      const laatste = samen[samen.length - 1];
      if (laatste && bereik[0] <= laatste[1]) laatste[1] = Math.max(laatste[1], bereik[1]);
      else samen.push(bereik.slice());
    });
    const delen = [];
    let van = 0;
    samen.forEach(([begin, eind]) => {
      delen.push(tekst.slice(van, begin), el('mark', {}, tekst.slice(begin, eind)));
      van = eind;
    });
    delen.push(tekst.slice(van));
    return delen;
  };

  const fragment = (eenheid, woorden) => {
    if (!eenheid.tekst) return '';
    let eerste = -1;
    woorden.forEach((woord) => {
      const plek = eenheid.tekstNormaal.indexOf(woord);
      if (plek !== -1 && (eerste === -1 || plek < eerste)) eerste = plek;
    });
    if (eerste === -1) eerste = 0;
    const begin = Math.max(0, eerste - 40);
    const eind = Math.min(eenheid.tekst.length, begin + SNIPPET_LENGTE);
    return `${begin > 0 ? '…' : ''}${eenheid.tekst.slice(begin, eind)}${eind < eenheid.tekst.length ? '…' : ''}`;
  };

  const toonResultaten = (rijen, woorden) => {
    resultaten.replaceChildren(
      ...rijen.map((eenheid) => {
        const uitleg = fragment(eenheid, woorden);
        return el(
          'li',
          {},
          el(
            'a',
            { class: 'resultaat', href: `${BASE}${eenheid.href}` },
            el('strong', {}, ...markeer(eenheid.titel, woorden)),
            el('span', { class: 'resultaat-plek' }, eenheid.context),
            uitleg ? el('span', {}, ...markeer(uitleg, woorden)) : '',
          ),
        );
      }),
    );
  };

  let sessie;
  try {
    sessie = await Student.vereis();
  } catch {
    formulier.hidden = true;
    meld('Er ging iets mis met de verbinding. Probeer het zo nog eens.', true);
    return;
  }

  if (!Student.heeftVolledigeToegang(sessie)) {
    formulier.hidden = true;
    meld('Zoeken is er alleen voor klassen met volledige toegang.');
    return;
  }

  formulier.addEventListener('submit', async (event) => {
    event.preventDefault();
    const invoer = normaal(veld.value).replace(/\s+/g, ' ').trim();
    resultaten.replaceChildren();

    if (invoer.length < 2) {
      meld('Typ minstens 2 letters.', true);
      veld.focus();
      return;
    }

    const woorden = invoer.split(' ').filter(Boolean);

    knop.disabled = true;
    meld('Even zoeken…');

    try {
      if (!index) index = await bouwIndex(sessie);
    } catch {
      knop.disabled = false;
      meld('Er ging iets mis met de verbinding. Probeer het zo nog eens.', true);
      return;
    }

    knop.disabled = false;

    const gevonden = index
      .map((eenheid) => ({ eenheid, punten: score(eenheid, woorden) }))
      .filter((rij) => rij.punten > 0)
      .sort((a, b) => b.punten - a.punten)
      .slice(0, MAX_RESULTATEN)
      .map((rij) => rij.eenheid);

    if (!gevonden.length) {
      meld(`Niets gevonden voor "${veld.value.trim()}". Probeer een ander woord.`);
      return;
    }

    meld(gevonden.length === 1 ? '1 resultaat' : `${gevonden.length} resultaten`);
    toonResultaten(gevonden, woorden);
  });
})();
