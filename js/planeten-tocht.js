window.PlanetenTocht = {
  start: () => {
  const wrapper = document.getElementById('planeten-tocht');
  if (!wrapper) return;

  const podium = wrapper.querySelector('.verhaal-podium');
  const hint = wrapper.querySelector('.tocht-hint');
  const kaarten = Array.prototype.slice.call(wrapper.querySelectorAll('.verhaal-kaart:not([data-intro])'));

  const LICHAMEN = [
    { slug: 'zon', verhouding: 0.98 },
    { slug: 'mercurius', verhouding: 0.3 },
    { slug: 'venus', verhouding: 0.48 },
    { slug: 'aarde', verhouding: 0.5 },
    { slug: 'mars', verhouding: 0.38 },
    { slug: 'jupiter', verhouding: 0.95 },
    { slug: 'saturnus', verhouding: 0.54 },
    { slug: 'uranus', verhouding: 0.62 },
    { slug: 'neptunus', verhouding: 0.6 },
  ];

  const lichamen = LICHAMEN.map((definitie) => {
    const foto = el('img', {
      class: 'lichaam-foto',
      src: `${BASE}afbeeldingen/${definitie.slug === 'zon' ? 'zon/zon' : `planeten/${definitie.slug}`}.jpg`,
      alt: '',
      'data-optioneel': '',
    });
    const knoop = el(
      'div',
      { class: `lichaam lichaam-${definitie.slug}`, 'aria-hidden': 'true' },
      el('span', { class: 'lichaam-schijf' }),
      foto,
    );
    OptioneleAfbeelding.koppel(foto);
    podium.append(knoop);
    return { definitie, knoop };
  });

  const planeten = lichamen.slice(1);
  const rustig = Scrollverhaal.rustig();
  let indeling = null;

  const meet = () => {
    const breedte = podium.clientWidth;
    const hoogte = podium.clientHeight;
    const staand = Scrollverhaal.staand();
    const rand = Math.max(10, breedte * 0.03);
    const slot = (breedte - 2 * rand) / LICHAMEN.length;
    const focusD = staand ? Math.min(breedte * 0.62, hoogte * 0.36) : Math.min(hoogte * 0.58, breedte * 0.3);
    const focus = staand ? { x: breedte / 2, y: hoogte * 0.3 } : { x: breedte * 0.31, y: hoogte * 0.46 };
    let rijY = staand ? Math.max(slot * 0.6, 30) : hoogte - Math.max(slot * 0.75, 40);
    if (rustig) rijY = hoogte / 2;

    const rijSchaal = rustig ? Math.min(1, (hoogte * 0.78) / (slot * LICHAMEN[0].verhouding)) : 1;

    indeling = { focusD, focus };
    lichamen.forEach((lichaam, index) => {
      lichaam.rij = { x: rand + slot * (index + 0.5), y: rijY, d: slot * lichaam.definitie.verhouding * rijSchaal };
      lichaam.knoop.style.width = `${focusD}px`;
      lichaam.knoop.style.height = `${focusD}px`;
      lichaam.knoop.style.fontSize = `${focusD}px`;
    });
  };

  const sterkte = (t) => {
    if (t <= 0 || t >= 1) return 0;
    const op = Scrollverhaal.glad(Scrollverhaal.begrens(t / 0.2));
    const neer = Scrollverhaal.glad(Scrollverhaal.begrens((1 - t) / 0.2));
    return Math.min(op, neer);
  };

  const zet = (lichaam, x, y, d, doorzichtig, laag) => {
    const schaal = d / indeling.focusD;
    lichaam.knoop.style.transform = `translate3d(${x - indeling.focusD / 2}px, ${y - indeling.focusD / 2}px, 0) scale(${schaal})`;
    lichaam.knoop.style.opacity = String(doorzichtig);
    lichaam.knoop.style.zIndex = String(laag);
  };

  const teken = (waarden) => {
    const meest = Math.max.apply(null, [0].concat(waarden));
    const anderen = 0.92 - 0.62 * meest;

    zet(lichamen[0], lichamen[0].rij.x, lichamen[0].rij.y, lichamen[0].rij.d, 0.96 - 0.66 * meest, 1);

    planeten.forEach((lichaam, index) => {
      const deel = waarden[index];
      zet(
        lichaam,
        Scrollverhaal.mix(lichaam.rij.x, indeling.focus.x, deel),
        Scrollverhaal.mix(lichaam.rij.y, indeling.focus.y, deel),
        Scrollverhaal.mix(lichaam.rij.d, indeling.focusD, deel),
        anderen + (1 - anderen) * deel,
        deel > 0.01 ? 3 : 2,
      );
      kaarten[index].classList.toggle('actief', deel > 0.55);
    });

    if (hint) hint.style.opacity = String(1 - meest);
  };

  if (rustig) wrapper.classList.add('rustig');
  meet();

  if (rustig) {
    planeten.forEach((lichaam, index) => {
      const mini = el(
        'div',
        { class: `lichaam-mini lichaam-${lichaam.definitie.slug}`, 'aria-hidden': 'true' },
        el('span', { class: 'lichaam-schijf' }),
      );
      const inhoud = kaarten[index].querySelector('.verhaal-kaart-inhoud');
      inhoud.insertBefore(mini, inhoud.firstChild);
    });
    kaarten.forEach((kaart) => kaart.classList.add('actief'));
    teken(planeten.map(() => 0));
    window.addEventListener('resize', () => {
      meet();
      teken(planeten.map(() => 0));
    });
    return;
  }

  const verhaal = Scrollverhaal.volg({
    kaarten,
    anker: () => (Scrollverhaal.staand() ? 0.7 : 0.55),
    bijwerken: ({ t }) => teken(t.map(sterkte)),
  });

  window.addEventListener('resize', () => {
    meet();
    verhaal.vernieuw();
  });
  },
};
