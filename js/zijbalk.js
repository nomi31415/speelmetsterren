(() => {
  const kolom = document.querySelector('main#les-inhoud .tekstkolom');
  if (!kolom) return;
  const koppen = Array.from(kolom.querySelectorAll('h2')).filter((kop) => !kop.classList.contains('visueel-verborgen'));
  if (koppen.length < 2) return;

  koppen.forEach((kop, index) => {
    if (!kop.id) kop.id = `deel-${index + 1}`;
  });

  const links = koppen.map((kop) => el('a', { href: `#${kop.id}` }, kop.textContent));
  const nav = el(
    'nav',
    { class: 'les-zijbalk', 'aria-label': 'In dit onderdeel' },
    el('p', { class: 'les-zijbalk-kop' }, 'In dit onderdeel'),
    el('ol', {}, ...links.map((link) => el('li', {}, link))),
  );
  document.getElementById('les-inhoud').prepend(nav);

  const markeer = () => {
    const lijn = window.innerHeight * 0.35;
    let huidig = 0;
    koppen.forEach((kop, index) => {
      if (kop.getBoundingClientRect().top <= lijn) huidig = index;
    });
    links.forEach((link, index) => {
      if (index === huidig) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  let gepland = false;
  window.addEventListener(
    'scroll',
    () => {
      if (gepland) return;
      gepland = true;
      window.requestAnimationFrame(() => {
        gepland = false;
        markeer();
      });
    },
    { passive: true },
  );
  markeer();
})();
