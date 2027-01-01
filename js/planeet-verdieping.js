(() => {
  const gezien = PlaneetGezien.lees();

  document.querySelectorAll('section[id]').forEach((sectie) => {
    const figuur = sectie.querySelector('figure.verdieping-planeet');
    if (!figuur) return;
    const slug = sectie.id;
    const kop = sectie.querySelector('h2');
    const foto = figuur.querySelector('img');

    figuur.prepend(PlaneetTekeningen.svg(slug));
    if (foto) {
      foto.addEventListener('load', () => {
        figuur.classList.add('met-foto');
        foto.hidden = false;
      });
      foto.addEventListener('error', () => foto.remove());
    }

    if (gezien.has(slug)) return;

    sectie.classList.add('vergrendeld');
    Array.from(sectie.children).forEach((kind) => {
      if (kind !== kop) kind.remove();
    });
    sectie.append(
      el(
        'p',
        { class: 'planeet-slot' },
        'Dit onderdeel is nog op slot. ',
        el('a', { href: `../lessen/les1/planeten.html#${slug}` }, `Bekijk eerst ${kop.textContent} in de les`),
        '.',
      ),
    );
  });
})();
