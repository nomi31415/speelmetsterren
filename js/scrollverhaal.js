const Scrollverhaal = (() => {
  const rustig = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const staand = () => Boolean(window.matchMedia && window.matchMedia('(max-width: 45rem), (max-aspect-ratio: 5/4)').matches);
  const begrens = (waarde, min = 0, max = 1) => Math.min(max, Math.max(min, waarde));
  const glad = (waarde) => waarde * waarde * (3 - 2 * waarde);
  const mix = (a, b, deel) => a + (b - a) * deel;

  const volg = ({ kaarten, anker, bijwerken }) => {
    let gepland = false;

    const bereken = () => {
      gepland = false;
      const lijn = window.innerHeight * anker();
      const vlakken = kaarten.map((kaart) => kaart.getBoundingClientRect());
      const eerste = vlakken[0];
      const laatste = vlakken[vlakken.length - 1];
      bijwerken({
        t: vlakken.map((vlak) => (lijn - vlak.top) / vlak.height),
        lijn,
        vlakken,
        p: begrens((lijn - eerste.top) / (laatste.bottom - eerste.top)),
      });
    };

    const plan = () => {
      if (gepland) return;
      gepland = true;
      window.requestAnimationFrame(bereken);
    };

    window.addEventListener('scroll', plan, { passive: true });
    window.addEventListener('resize', plan);
    window.addEventListener('orientationchange', plan);
    plan();

    return { vernieuw: bereken };
  };

  return { volg, rustig, staand, begrens, glad, mix };
})();
