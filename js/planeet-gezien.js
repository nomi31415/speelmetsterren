(() => {
  const links = Array.from(document.querySelectorAll('.waarom-link[data-planeet]'));
  if (!links.length) return;

  const gezien = PlaneetGezien.lees();
  const oorspronkelijk = new Map(links.map((link) => [link, link.textContent]));

  const zet = (link) => {
    const planeet = link.dataset.planeet;
    const kaart = document.getElementById(planeet);
    const naam = kaart ? kaart.querySelector('h3').textContent : planeet;
    const open = gezien.has(planeet);
    link.classList.toggle('vergrendeld', !open);
    if (open) {
      link.removeAttribute('aria-disabled');
      link.removeAttribute('tabindex');
      link.textContent = oorspronkelijk.get(link);
    } else {
      link.setAttribute('aria-disabled', 'true');
      link.setAttribute('tabindex', '-1');
      link.textContent = `Waarom is dit zo? Scroll eerst naar ${naam}`;
    }
  };

  links.forEach((link) => {
    zet(link);
    link.addEventListener('click', (gebeurtenis) => {
      if (link.getAttribute('aria-disabled') === 'true') gebeurtenis.preventDefault();
    });
  });

  const controleer = () => {
    const grens = window.innerHeight * 0.6;
    let nieuw = false;
    links.forEach((link) => {
      const planeet = link.dataset.planeet;
      if (gezien.has(planeet)) return;
      const kaart = document.getElementById(planeet);
      if (kaart && kaart.getBoundingClientRect().top < grens) {
        gezien.add(planeet);
        nieuw = true;
        zet(link);
      }
    });
    if (nieuw) PlaneetGezien.bewaar(gezien);
  };

  let gepland = false;
  const plan = () => {
    if (gepland) return;
    gepland = true;
    window.requestAnimationFrame(() => {
      gepland = false;
      controleer();
    });
  };

  window.addEventListener('scroll', plan, { passive: true });
  window.addEventListener('resize', plan);
  const kaarten = Array.from(document.querySelectorAll('.verhaal-kaart[data-planeet]'));
  const doel = kaarten.find((kaart) => `#${kaart.id}` === window.location.hash);
  if (doel) {
    kaarten.slice(0, kaarten.indexOf(doel) + 1).forEach((kaart) => gezien.add(kaart.dataset.planeet));
    PlaneetGezien.bewaar(gezien);
    links.forEach(zet);
    window.setTimeout(() => doel.scrollIntoView({ block: 'center' }), 400);
  }

  controleer();
})();
