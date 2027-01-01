(() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const R = 50;
  const FASES = [
    { deel: 0, kant: 'rechts' },
    { deel: 0.25, kant: 'rechts' },
    { deel: 0.5, kant: 'rechts' },
    { deel: 0.75, kant: 'rechts' },
    { deel: 1, kant: 'rechts' },
    { deel: 0.75, kant: 'links' },
    { deel: 0.5, kant: 'links' },
    { deel: 0.25, kant: 'links' },
  ];
  const KRATERS = [
    [38, 38, 9],
    [62, 52, 7],
    [48, 70, 11],
    [70, 32, 5],
    [30, 62, 5],
  ];

  const lichtVlak = (deel) => {
    if (deel >= 1) return `M ${R + 5} 5 a ${R} ${R} 0 1 1 0 ${2 * R} a ${R} ${R} 0 1 1 0 ${-2 * R}`;
    const breedte = R * Math.abs(1 - 2 * deel);
    const bol = deel > 0.5 ? 1 : 0;
    return `M ${R + 5} 5 A ${R} ${R} 0 0 1 ${R + 5} ${R * 2 + 5} A ${breedte} ${R} 0 0 ${bol} ${R + 5} 5 Z`;
  };

  const tekenFase = (fase, nummer) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 110 110');
    svg.setAttribute('class', 'maanfase-plaatje');
    svg.setAttribute('aria-hidden', 'true');
    const clip = `maanfase-${nummer}`;
    const vlak = fase.deel > 0 ? lichtVlak(fase.deel) : '';
    const spiegel = fase.kant === 'links' ? ' transform="translate(110 0) scale(-1 1)"' : '';
    const kraters = KRATERS.map(([x, y, r]) => `<circle cx="${x + 5}" cy="${y + 5}" r="${r}" fill="rgba(60,60,80,0.22)"/>`).join('');
    svg.innerHTML = `<circle cx="${R + 5}" cy="${R + 5}" r="${R}" fill="#1b2046" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>${
      fase.deel > 0
        ? `<g${spiegel}><clipPath id="${clip}"><path d="${vlak}"/></clipPath><path d="${vlak}" fill="#ece7d2"/><g clip-path="url(#${clip})">${kraters}</g></g>`
        : ''
    }`;
    return svg;
  };

  document.querySelectorAll('.maanfases > li').forEach((li, i) => {
    if (FASES[i]) li.prepend(tekenFase(FASES[i], i));
  });
})();
