const PLANEET_PRESETS = [
  {
    id: 'mars',
    naam: 'Mars-achtig',
    icoon: '🔴',
    uitleg: 'Klein, ver van de zon en met een heel dunne lucht. Zo is Mars. Kijk eens wat er met het water en de temperatuur gebeurt.',
    instellingen: { afstand: 1.52, ster: 'geel', atmosfeer: 'dun', ondergrond: 'rots', grootte: 0.53, ashelling: 25, manen: 'meer' },
  },
  {
    id: 'venus',
    naam: 'Venus-achtig',
    icoon: '🟡',
    uitleg: 'Bijna even groot als de aarde, maar met een dikke, giftige lucht die alle warmte vasthoudt. Zo is Venus.',
    instellingen: { afstand: 0.72, ster: 'geel', atmosfeer: 'dik', ondergrond: 'rots', grootte: 0.95, ashelling: 3 },
  },
  {
    id: 'superaarde',
    naam: 'Superaarde',
    icoon: '🌍',
    uitleg: 'Een rotsplaneet die groter is dan de aarde. Hij heeft meer zwaartekracht. Past leven daar ook?',
    instellingen: { afstand: 1, ster: 'geel', atmosfeer: 'aarde', ondergrond: 'rots', grootte: 1.6, ashelling: 20, manen: 'klein' },
  },
  {
    id: 'rode-dwerg',
    naam: 'Rode dwerg',
    icoon: '🟠',
    uitleg: 'Een planeet om een kleine, koele ster. Hij moet er heel dichtbij staan om warm genoeg te zijn.',
    instellingen: { afstand: 0.15, ster: 'rood', atmosfeer: 'aarde', ondergrond: 'rots', grootte: 1, ashelling: 10 },
  },
  {
    id: 'trappist-1e',
    naam: 'TRAPPIST-1e',
    icoon: '⭐',
    uitleg: 'Een planeet zoals TRAPPIST-1e, in de leefbare zone van een rode dwerg. Wij gokken dat hij lucht heeft, want dat weten we nog niet. Zet de steractiviteit eens op actief: de ster uit het echt heeft veel uitbarstingen.',
    instellingen: { afstand: 0.2, ster: 'rood', atmosfeer: 'aarde', ondergrond: 'rots', grootte: 0.92, ashelling: 0 },
  },
];

const PlaneetPresets = (() => {
  let knoppen = [];
  let uitleg = null;
  let gekozen = null;

  const gelijk = (preset, huidig) => {
    const doel = { ...PLANEET_CONFIG.STANDAARD, ...preset.instellingen };
    return Object.keys(PLANEET_CONFIG.STANDAARD).every((sleutel) => {
      const a = doel[sleutel];
      const b = huidig[sleutel];
      return typeof a === 'number' ? Math.abs(a - b) < 0.005 : a === b;
    });
  };

  const markeer = (huidig) => {
    const actief = PLANEET_PRESETS.find((preset) => gelijk(preset, huidig));
    gekozen = actief ? actief.id : null;
    knoppen.forEach((knop) => knop.setAttribute('aria-pressed', String(knop.dataset.preset === gekozen)));
    uitleg.textContent = actief ? actief.uitleg : '';
    uitleg.hidden = !actief;
  };

  const start = () => {
    const houder = document.getElementById('planeet-presets');
    if (!houder) return;
    uitleg = el('p', { class: 'pl-preset-uitleg', hidden: true });
    const rij = el('div', { class: 'pl-preset-rij', role: 'group', 'aria-labelledby': 'pl-preset-kop' });
    knoppen = PLANEET_PRESETS.map((preset) => {
      const knop = el('button', { type: 'button', class: 'knop knop-klein knop-secundair', 'data-preset': preset.id, 'aria-pressed': 'false' }, el('span', { 'aria-hidden': 'true' }, `${preset.icoon} `), preset.naam);
      knop.addEventListener('click', () => PlaneetSimulatie.zet(preset.instellingen));
      rij.append(knop);
      return knop;
    });
    houder.append(el('h3', { id: 'pl-preset-kop', class: 'pl-preset-kop' }, 'Wat als…?'), rij, uitleg);
    PlaneetSimulatie.bijWijziging(markeer);
    markeer(PlaneetSimulatie.instellingen());
  };

  document.addEventListener('DOMContentLoaded', start);
  return {};
})();
