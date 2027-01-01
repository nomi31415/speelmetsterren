const QuizMotor = (() => {
  const schud = (lijst) => {
    const kopie = lijst.slice();
    for (let i = kopie.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tijdelijk = kopie[i];
      kopie[i] = kopie[j];
      kopie[j] = tijdelijk;
    }
    return kopie;
  };

  const tijd = (seconden) => `${Math.floor(seconden / 60)}:${String(seconden % 60).padStart(2, '0')}`;

  const hulpBlok = (hulp) =>
    el(
      'details',
      { class: 'spel-hulp' },
      el('summary', {}, hulp.titel),
      el('dl', {}, ...hulp.items.flatMap((item) => [el('dt', {}, item.kop), el('dd', {}, item.tekst)])),
    );

  const kaartBlok = (kaart) => {
    const basis = document.documentElement.dataset.base || '';
    const foto = kaart.afbeelding ? el('img', { class: 'spel-kaart-foto', src: `${basis}${kaart.afbeelding}`, alt: '', loading: 'lazy' }) : null;
    if (foto) foto.addEventListener('error', () => foto.remove(), { once: true });
    return el(
      'aside',
      { class: 'spel-kaart', 'aria-label': `Informatie over ${kaart.naam}` },
      ...(foto ? [foto] : []),
      el(
        'div',
        { class: 'spel-kaart-tekst' },
        el('h4', {}, kaart.naam),
        el('p', { class: 'spel-kaart-soort' }, kaart.soort),
        el('dl', { class: 'kaart-feiten' }, ...kaart.feiten.map(([kop, waarde]) => el('div', {}, el('dt', {}, kop), el('dd', {}, waarde)))),
      ),
    );
  };

  const maak = ({ titel, intro, vragen, schudAntwoorden = true, prototype = true, hulp = null }) => ({
    titel,
    prototype,
    mount(container, opties) {
      const paneel = el('section', { class: 'spel', 'aria-label': titel });
      container.replaceChildren(paneel);

      let volgorde = [];
      let positie = 0;
      let score = 0;
      let begin = 0;
      let klok = null;

      const stopKlok = () => {
        if (klok) window.clearInterval(klok);
        klok = null;
      };

      const verstreken = () => Math.round((Date.now() - begin) / 1000);

      const toonEinde = () => {
        const seconden = verstreken();
        stopKlok();
        const deel = score / volgorde.length;
        const bericht = deel === 1 ? 'Geweldig!' : deel >= 0.6 ? 'Goed gedaan!' : 'Probeer het nog eens!';
        paneel.replaceChildren(
          el('h3', { class: 'spel-titel' }, bericht),
          el('p', { class: 'spel-uitslag' }, `Je hebt ${score} van de ${volgorde.length} vragen goed, in ${tijd(seconden)}.`),
          el('button', { class: 'knop knop-groot', type: 'button', onclick: () => startSpel() }, 'Nog een keer'),
        );
        opties.onKlaar({ score, maximum: volgorde.length, seconden });
      };

      const toonVraag = () => {
        const vraag = volgorde[positie];
        const laatste = positie === volgorde.length - 1;
        const tijdveld = el('span', { 'aria-hidden': 'true' }, tijd(verstreken()));
        const feedback = el('p', { class: 'spel-feedback', role: 'status' });
        const volgende = el('button', { class: 'knop knop-groot', type: 'button', hidden: true }, laatste ? 'Klaar' : 'Volgende vraag');
        const opgaven = vraag.antwoorden.map((tekst, index) => ({ tekst, index }));
        const antwoorden = schudAntwoorden ? schud(opgaven) : opgaven;
        const knoppen = antwoorden.map((antwoord) => el('button', { class: 'spel-antwoord', type: 'button' }, antwoord.tekst));

        knoppen.forEach((knop, gekozen) => {
          knop.addEventListener('click', () => {
            const goed = antwoorden[gekozen].index === vraag.goed;
            if (goed) score += 1;
            knoppen.forEach((andere, plek) => {
              andere.disabled = true;
              if (antwoorden[plek].index === vraag.goed) {
                andere.classList.add('goed');
                andere.append(' ✓');
              } else if (plek === gekozen) {
                andere.classList.add('fout');
                andere.append(' ✗');
              }
            });
            feedback.textContent = `${goed ? 'Goed zo!' : 'Helaas, niet goed.'} ${vraag.uitleg || ''}`.trim();
            volgende.hidden = false;
            volgende.focus();
          });
        });

        volgende.addEventListener('click', () => {
          positie += 1;
          if (positie >= volgorde.length) toonEinde();
          else toonVraag();
        });

        if (!klok) {
          klok = window.setInterval(() => {
            const veld = paneel.querySelector('.spel-klok');
            if (veld) veld.textContent = tijd(verstreken());
          }, 1000);
        }
        tijdveld.className = 'spel-klok';

        paneel.replaceChildren(
          el('div', { class: 'spel-info' }, el('span', {}, `Vraag ${positie + 1} van ${volgorde.length}`), tijdveld),
          el('h3', { class: 'spel-vraag' }, vraag.vraag),
          ...(vraag.kaart ? [kaartBlok(vraag.kaart)] : []),
          ...(hulp ? [hulpBlok(hulp)] : []),
          el('div', { class: 'spel-antwoorden' }, ...knoppen),
          feedback,
          volgende,
        );
      };

      const startSpel = () => {
        volgorde = schud(vragen);
        positie = 0;
        score = 0;
        begin = Date.now();
        toonVraag();
      };

      paneel.replaceChildren(
        el('h3', { class: 'spel-titel' }, titel),
        el('p', {}, intro),
        el('button', { class: 'knop knop-groot', type: 'button', onclick: () => startSpel() }, 'Start het spel'),
      );
    },
  });

  return { maak };
})();
