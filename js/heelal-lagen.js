(() => {
  const schema = document.getElementById('heelal-lagen');
  if (!schema) return;

  const knoppen = [...schema.querySelectorAll('.lagen-knop')];
  const lagen = [...schema.querySelectorAll('.laag')];
  const uitleg = schema.querySelector('.lagen-uitleg');
  const teksten = {
    heelal: 'Het heelal is alles wat er bestaat: alle sterrenstelsels, alle sterren en alle planeten. Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    sterrenstelsel: 'Een sterrenstelsel is een enorme groep sterren die door de zwaartekracht bij elkaar blijft. Sed do eiusmod tempor incididunt ut labore.',
    planetenstelsel: 'Een planetenstelsel is een ster met zijn planeten, manen en asteroïden. Ut enim ad minim veniam, quis nostrud exercitation.',
    exoplaneet: 'Een exoplaneet is een planeet die om een andere ster draait dan de zon. Duis aute irure dolor in reprehenderit in voluptate.',
  };

  const kies = (naam) => {
    knoppen.forEach((knop) => knop.setAttribute('aria-pressed', String(knop.dataset.laag === naam)));
    lagen.forEach((laag) => laag.classList.toggle('laag-aan', laag.dataset.laag === naam));
    uitleg.textContent = teksten[naam];
  };

  knoppen.forEach((knop) => knop.addEventListener('click', () => kies(knop.dataset.laag)));
  lagen.forEach((laag) => {
    laag.addEventListener('click', (gebeurtenis) => {
      gebeurtenis.stopPropagation();
      kies(laag.dataset.laag);
    });
  });
  kies('heelal');
})();
