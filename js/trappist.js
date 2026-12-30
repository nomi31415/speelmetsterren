const TRAPPIST = [
  { id: 'b', straal: 1.12, zone: 'dichtbij', tekst: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' },
  { id: 'c', straal: 1.1, zone: 'dichtbij', tekst: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.' },
  { id: 'd', straal: 0.79, zone: 'dichtbij', tekst: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.' },
  { id: 'e', straal: 0.92, zone: 'leefbaar', tekst: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.' },
  { id: 'f', straal: 1.05, zone: 'leefbaar', tekst: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.' },
  { id: 'g', straal: 1.13, zone: 'leefbaar', tekst: 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur.' },
  { id: 'h', straal: 0.76, zone: 'veraf', tekst: 'Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.' },
];

const TRAPPIST_ZONES = {
  dichtbij: 'Dicht bij de ster',
  leefbaar: 'In de leefbare zone',
  veraf: 'Ver van de ster',
};

const Trappist = (() => {
  const bouw = (houder) => {
    const rij = el('div', { class: 'trappist-rij', role: 'group', 'aria-label': 'De zeven planeten van TRAPPIST-1' });
    const knoppen = TRAPPIST.map((planeet) => {
      const doorsnede = 1.1 + planeet.straal * 1.4;
      const knop = el(
        'button',
        { class: `trappist-planeet trappist-${planeet.zone}`, type: 'button', 'aria-pressed': 'false', 'aria-label': `TRAPPIST-1${planeet.id}` },
        el('span', { class: 'trappist-bol', 'aria-hidden': 'true' }),
        el('span', { class: 'trappist-naam' }, `1${planeet.id}`),
      );
      knop.querySelector('.trappist-bol').style.setProperty('--d', `${doorsnede}rem`);
      knop.addEventListener('click', () => kies(planeet.id));
      rij.append(knop);
      return knop;
    });

    const ster = el('span', { class: 'trappist-ster', 'aria-hidden': 'true' });
    const zoneband = el('span', { class: 'trappist-zone', 'aria-hidden': 'true' }, el('span', {}, 'Leefbare zone'));
    const veld = el('div', { class: 'trappist-veld' }, ster, zoneband, rij);
    const titel = el('h3', { class: 'cyclus-titel' });
    const label = el('p', { class: 'trappist-label' });
    const tekst = el('p', { class: 'cyclus-tekst' });
    const paneel = el('div', { class: 'cyclus-paneel', 'aria-live': 'polite' }, titel, label, tekst);

    const kies = (id) => {
      const planeet = TRAPPIST.find((item) => item.id === id);
      knoppen.forEach((knop, positie) => {
        const aan = TRAPPIST[positie].id === id;
        knop.setAttribute('aria-pressed', String(aan));
        knop.classList.toggle('trappist-aan', aan);
      });
      titel.textContent = `TRAPPIST-1${planeet.id}`;
      label.textContent = TRAPPIST_ZONES[planeet.zone];
      label.className = `trappist-label trappist-label-${planeet.zone}`;
      tekst.textContent = planeet.tekst;
    };

    houder.replaceChildren(veld, paneel);
    kies('e');
  };

  const start = () => {
    const houder = document.getElementById('trappist');
    if (houder) bouw(houder);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
