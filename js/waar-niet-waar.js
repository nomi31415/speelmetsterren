const WAAR_NIET_WAAR = {
  melkweg: [
    { tekst: 'De zon is de enige ster in de Melkweg.', waar: false, uitleg: 'Er zijn honderden miljarden sterren. De zon is er één van.' },
    { tekst: 'De aarde bevindt zich in de Melkweg.', waar: true, uitleg: 'Ons zonnestelsel ligt in de Orionarm.' },
    { tekst: 'In het midden zit een superzwaar zwart gat.', waar: true, uitleg: 'Het heet Sagittarius A*. We zien sterren eromheen draaien.' },
    { tekst: 'Alle sterren zijn even groot.', waar: false, uitleg: 'Sommige zijn veel kleiner, andere honderden keren groter dan de zon.' },
    { tekst: 'In sommige nevels ontstaan sterren.', waar: true, uitleg: 'Zwaartekracht trekt gas en stof samen.' },
    { tekst: 'Een zwart gat zie je doordat het licht geeft.', waar: false, uitleg: 'Licht kan er niet uit. We zien wat het met de omgeving doet.' },
    { tekst: 'De zon draait om het centrum van de Melkweg.', waar: true, uitleg: 'Eén rondje duurt ongeveer 230 miljoen jaar.' },
    { tekst: 'De Melkweg is het enige sterrenstelsel.', waar: false, uitleg: 'Er zijn er waarschijnlijk honderden miljarden of meer.' },
  ],
};

const WaarNietWaar = (() => {
  const bouw = (houder) => {
    const stellingen = WAAR_NIET_WAAR[houder.dataset.waarniet];
    if (!stellingen || !stellingen.length) return;

    let nummer = 0;
    let goed = 0;

    const toonStelling = () => {
      const stelling = stellingen[nummer];
      const voortgang = el('p', { class: 'wnw-voortgang' }, `Stelling ${nummer + 1} van ${stellingen.length}`);
      const tekst = el('p', { class: 'wnw-stelling' }, stelling.tekst);
      const terugkoppeling = el('div', { class: 'wnw-terugkoppeling', 'aria-live': 'polite' });
      const knoppen = el('div', { class: 'wnw-knoppen' });

      const antwoord = (gekozen) => {
        const juist = gekozen === stelling.waar;
        if (juist) goed += 1;
        knoppen.querySelectorAll('button').forEach((knop) => {
          knop.disabled = true;
          if ((knop.dataset.waarde === 'waar') === stelling.waar) knop.classList.add('wnw-juist');
          else if (knop.dataset.waarde === (gekozen ? 'waar' : 'niet')) knop.classList.add('wnw-onjuist');
        });
        const volgende = el('button', { class: 'knop', type: 'button' }, nummer + 1 < stellingen.length ? 'Volgende stelling' : 'Bekijk je score');
        volgende.addEventListener('click', () => {
          nummer += 1;
          if (nummer < stellingen.length) toonStelling();
          else toonEinde();
        });
        terugkoppeling.replaceChildren(
          el('p', { class: juist ? 'wnw-goed' : 'wnw-fout' }, juist ? 'Goed zo!' : `Bijna! Het antwoord is: ${stelling.waar ? 'waar' : 'niet waar'}.`),
          el('p', {}, stelling.uitleg),
          volgende,
        );
        volgende.focus();
      };

      [['waar', 'Waar', true], ['niet', 'Niet waar', false]].forEach(([waarde, label, uitkomst]) => {
        const knop = el('button', { class: 'wnw-knop', type: 'button', 'data-waarde': waarde }, label);
        knop.addEventListener('click', () => antwoord(uitkomst));
        knoppen.append(knop);
      });

      houder.replaceChildren(voortgang, tekst, knoppen, terugkoppeling);
    };

    const toonEinde = () => {
      const totaal = stellingen.length;
      const bericht =
        goed >= totaal - 1 ? 'Wat een Melkweg-expert!' : goed >= Math.ceil(totaal / 2) ? 'Goed bezig!' : 'Lees de pagina nog eens door en probeer het opnieuw.';
      const opnieuw = el('button', { class: 'knop', type: 'button' }, 'Opnieuw proberen');
      opnieuw.addEventListener('click', () => {
        nummer = 0;
        goed = 0;
        toonStelling();
      });
      houder.replaceChildren(
        el('p', { class: 'wnw-voortgang' }, 'Klaar!'),
        el('p', { class: 'wnw-score', 'aria-live': 'polite' }, `Je hebt ${goed} van de ${totaal} goed.`),
        el('p', {}, bericht),
        opnieuw,
      );
      opnieuw.focus();
    };

    toonStelling();
  };

  const start = () => document.querySelectorAll('[data-waarniet]').forEach(bouw);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
