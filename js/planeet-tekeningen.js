const PlaneetTekeningen = (() => {
  const bol = (kleur, extra = '', r = 40) => `<circle cx="85" cy="85" r="${r}" fill="${kleur}"/>${extra}`;
  const banden = (kleuren, r = 40) =>
    kleuren.map((kleur, i) => `<rect x="${85 - r}" y="${85 - r + (i * 2 * r) / kleuren.length}" width="${2 * r}" height="${(2 * r) / kleuren.length + 0.5}" fill="${kleur}" clip-path="url(#k${r})"/>`).join('');
  const bolBanden = (kleuren, r = 40, extra = '') =>
    `<defs><clipPath id="k${r}"><circle cx="85" cy="85" r="${r}"/></clipPath></defs>${banden(kleuren, r)}${extra}`;
  const krater = (x, y, r, kleur = 'rgba(0,0,0,0.22)') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${kleur}"/>`;
  const ring = (kleur, rx = 72, ry = 15, draai = -18, breed = 6) =>
    `<ellipse cx="85" cy="85" rx="${rx}" ry="${ry}" fill="none" stroke="${kleur}" stroke-width="${breed}" transform="rotate(${draai} 85 85)"/>`;
  const TEKENINGEN = {
    mercurius: () => bol('#9c9689', krater(70, 72, 7) + krater(98, 84, 5) + krater(82, 106, 8) + krater(104, 66, 4), 34),
    venus: () => bol('#e3b56f', '<path d="M50 78 q35 -14 70 0 M48 92 q38 12 74 0 M56 108 q30 -8 58 0" fill="none" stroke="#f3d79b" stroke-width="5" opacity="0.7"/>', 38),
    aarde: () => bol('#3f7fc4', '<path d="M66 66 q16 -12 26 0 q6 14 -6 22 q-18 4 -20 -22z M96 100 q14 -4 20 8 q-8 14 -18 8z" fill="#5fa56a"/><path d="M60 100 q20 8 36 -2" fill="none" stroke="#fff" stroke-width="4" opacity="0.5"/>', 40),
    mars: () => bol('#c2623e', krater(70, 76, 6) + krater(100, 92, 5) + '<ellipse cx="85" cy="52" rx="14" ry="5" fill="#f2e6e0"/>', 36),
    jupiter: () => bolBanden(['#d8b896', '#b78a63', '#e8d3b8', '#a8714a', '#dcc3a2', '#b78a63', '#e6cfae'], 48, '<ellipse cx="98" cy="96" rx="10" ry="6" fill="#b5503a"/>'),
    saturnus: () => `${ring('#d9c38a', 76, 17)}${bolBanden(['#e8d29a', '#d6bb7c', '#ecd8a8', '#cdb070', '#e2c88a'], 36)}`,
    uranus: () => `${bol('#8fd6d9', '', 38)}${ring('#cfeff0', 12, 62, 8, 3)}`,
    neptunus: () => bol('#3a58c8', '<ellipse cx="96" cy="92" rx="9" ry="5" fill="#1f3590"/><path d="M52 76 q34 -8 66 2" fill="none" stroke="#7d95e8" stroke-width="3" opacity="0.7"/>', 38),
  };

  const tekening = (slug) => (TEKENINGEN[slug] ? TEKENINGEN[slug]() : '');

  const svg = (slug) => {
    const knoop = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    knoop.setAttribute('viewBox', '0 0 170 170');
    knoop.setAttribute('aria-hidden', 'true');
    knoop.innerHTML = `<rect width="170" height="170" fill="#0b1030"/>${tekening(slug)}`;
    return knoop;
  };

  return { tekening, svg };
})();
