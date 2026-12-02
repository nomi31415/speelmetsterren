(() => {
  const tegels = Array.prototype.slice.call(document.querySelectorAll('.zon-tegel'));
  if (!tegels.length) return;

  const rustig = Scrollverhaal.rustig();

  const open = (tegel) => {
    const knop = tegel.querySelector('.zon-tegel-knop');
    const inhoud = tegel.querySelector('.zon-tegel-inhoud');
    tegel.classList.add('open');
    knop.setAttribute('aria-expanded', 'true');
    inhoud.hidden = false;

    if (rustig) {
      inhoud.style.height = 'auto';
      return;
    }

    inhoud.style.height = '0px';
    void inhoud.offsetHeight;
    inhoud.style.height = `${inhoud.scrollHeight}px`;
    const klaar = () => {
      if (tegel.classList.contains('open')) inhoud.style.height = 'auto';
      inhoud.removeEventListener('transitionend', klaar);
    };
    inhoud.addEventListener('transitionend', klaar);
  };

  const sluit = (tegel) => {
    const knop = tegel.querySelector('.zon-tegel-knop');
    const inhoud = tegel.querySelector('.zon-tegel-inhoud');
    tegel.classList.remove('open');
    knop.setAttribute('aria-expanded', 'false');

    if (rustig) {
      inhoud.hidden = true;
      return;
    }

    inhoud.style.height = `${inhoud.scrollHeight}px`;
    void inhoud.offsetHeight;
    inhoud.style.height = '0px';
    const klaar = () => {
      if (!tegel.classList.contains('open')) inhoud.hidden = true;
      inhoud.removeEventListener('transitionend', klaar);
    };
    inhoud.addEventListener('transitionend', klaar);
    window.setTimeout(klaar, 500);
  };

  tegels.forEach((tegel) => {
    tegel.querySelector('.zon-tegel-knop').addEventListener('click', () => {
      if (tegel.classList.contains('open')) sluit(tegel);
      else open(tegel);
    });
  });

  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash) {
    const gekozen = tegels.find((tegel) => tegel.querySelector('.zon-tegel-inhoud').id === hash);
    if (gekozen) {
      open(gekozen);
      window.setTimeout(() => gekozen.scrollIntoView({ block: 'center' }), 60);
    }
  }
})();
