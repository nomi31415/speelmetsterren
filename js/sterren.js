const Sterren = (() => {
  const MAX_STERREN = 3;
  const GEWICHT_LEZEN = 0.6;
  const GEWICHT_SPELLEN = 0.4;

  const afronden = (waarde) => Math.round(waarde * 100) / 100;

  const bereken = ({ les, isOpen, bekeken, spellen, toegang }) => {
    const gegevens = Manifest.les(les);
    const sleutel = (slug) => Manifest.paginaSleutel(les, slug);
    const open = gegevens.secties.filter((sectie) => isOpen(sectie.slug));
    const gelezen = open.filter((sectie) => bekeken.has(sleutel(sectie.slug)));
    const lezen = open.length ? gelezen.length / open.length : 0;

    const resultaten = new Map((spellen || []).map((spel) => [spel.game_id, spel]));
    const spelLijst = SPELLEN.filter((spel) => spel.les === les && Manifest.spelOpen(spel, isOpen, toegang));
    const gespeeld = spelLijst.map((spel) => {
      const resultaat = resultaten.get(spel.id);
      const deel = !resultaat ? 0 : spel.afmaken ? 1 : resultaat.max_score > 0 ? Math.min(1, resultaat.best_score / resultaat.max_score) : 0;
      return { spel, deel, gespeeld: Boolean(resultaat) };
    });
    const spelDeel = gespeeld.length ? gespeeld.reduce((som, item) => som + item.deel, 0) / gespeeld.length : 0;

    const totaal = gespeeld.length ? GEWICHT_LEZEN * lezen + GEWICHT_SPELLEN * spelDeel : lezen;
    const sterren = Math.floor(totaal * MAX_STERREN * 2 + 1e-9) / 2;

    return {
      sterren: Math.min(MAX_STERREN, sterren),
      totaal: afronden(totaal),
      lezen: { gedaan: gelezen.length, totaal: open.length, open, gelezen },
      spellen: { lijst: gespeeld, deel: afronden(spelDeel), gewicht: gespeeld.length ? GEWICHT_SPELLEN : 0 },
      gewichtLezen: gespeeld.length ? GEWICHT_LEZEN : 1,
    };
  };

  const ster = (vulling, positie = 0) => {
    const vol = Math.min(1, Math.max(0, vulling));
    const knoop = el(
      'li',
      { class: `ster${vol > 0 ? ' verdiend' : ''}${vol > 0 && vol < 1 ? ' halfvol' : ''}`, style: `--i:${positie};--vul:${vol}` },
      LesNav.icoon('ster', 'ster-icoon ster-leeg'),
      LesNav.icoon('ster', 'ster-icoon ster-vol'),
    );
    return knoop;
  };

  const rij = (aantal, klasse = 'sterren') => {
    const lijst = el('ul', { class: klasse, role: 'img', 'aria-label': `${String(aantal).replace('.', ',')} van de ${MAX_STERREN} sterren` });
    let volgorde = 0;
    for (let i = 0; i < MAX_STERREN; i += 1) {
      const vulling = aantal - i;
      lijst.append(ster(vulling, vulling > 0 ? volgorde++ : 0));
    }
    return lijst;
  };

  return { bereken, rij, MAX_STERREN };
})();
