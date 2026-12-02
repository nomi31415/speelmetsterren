(() => {
  const wrapper = document.getElementById('schaal-verhaal');
  if (!wrapper) return;

  const podium = wrapper.querySelector('.verhaal-podium');
  const kaarten = Array.prototype.slice.call(wrapper.querySelectorAll('.verhaal-kaart'));
  const { begrens, glad, mix } = Scrollverhaal;

  const LICHTJAAR = 9.4607e15;
  const FOCUS_HOLD = 0.2;

  const OBJECTEN = [
    { naam: 'De Aarde', straal: 6.371e6, hoek: 0, kleur: '120, 190, 255' },
    { naam: 'De Maan', straal: 3.844e8, hoek: -35, kleur: '200, 200, 210', lichaam: { straal: 1.737e6, kleur: '#cfcfd6' } },
    { naam: 'De zon', straal: 1.496e11, hoek: -30, kleur: '255, 190, 80', lichaam: { straal: 6.96e8, kleur: '#ffb52e', gloed: true } },
    { naam: 'Neptunus', straal: 4.5e12, hoek: 150, kleur: '110, 150, 255', lichaam: { straal: 2.46e7, kleur: '#4a78f0' } },
    { naam: 'Proxima Centauri', straal: 4.01e16, hoek: 35, kleur: '255, 140, 110', lichaam: { straal: 1e8, kleur: '#ff8a66', gloed: true } },
    { naam: 'De Melkweg', straal: 4.73e20, hoek: 0, kleur: '190, 170, 255', schijf: true },
    { naam: 'Het heelal', straal: 4.4e26, hoek: 0, kleur: '255, 255, 255', sterren: true },
  ];

  const generator = (zaad) => () => {
    zaad = (zaad + 0x6d2b79f5) | 0;
    let a = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };

  const willekeurig = generator(4242);
  const sterren = Array.from({ length: 320 }, () => ({
    hoek: willekeurig() * Math.PI * 2,
    straal: Math.sqrt(willekeurig()),
    grootte: 0.6 + willekeurig() * 1.4,
    helder: 0.35 + willekeurig() * 0.6,
  }));
  const melkwegDeeltjes = Array.from({ length: 260 }, () => {
    const arm = Math.floor(willekeurig() * 3);
    const straal = Math.pow(willekeurig(), 0.7);
    return { hoek: (arm * Math.PI * 2) / 3 + straal * 5.2 + (willekeurig() - 0.5) * 0.7, straal, grootte: 0.6 + willekeurig() * 1.2 };
  });

  const nl = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });
  const nl0 = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });

  const lengte = (meter) => {
    if (meter < 1e3) return `${nl0.format(meter)} m`;
    if (meter < 1e9) return `${nl0.format(meter / 1e3)} km`;
    if (meter < 1e12) return `${nl.format(meter / 1e9)} miljoen km`;
    if (meter < LICHTJAAR * 0.1) return `${nl.format(meter / 1e12)} miljard km`;
    const jaren = meter / LICHTJAAR;
    if (jaren < 1e6) return `${jaren < 100 ? nl.format(jaren) : nl0.format(jaren)} lichtjaar`;
    if (jaren < 1e9) return `${nl.format(jaren / 1e6)} miljoen lichtjaar`;
    return `${nl.format(jaren / 1e9)} miljard lichtjaar`;
  };

  const mooiGetal = (ruw) => {
    const macht = Math.pow(10, Math.floor(Math.log10(ruw)));
    const deel = ruw / macht;
    const keuze = deel >= 5 ? 5 : deel >= 2 ? 2 : 1;
    return keuze * macht;
  };

  const brandpunt = (b, h, staand) =>
    staand
      ? { x: b / 2, y: h * 0.27, straal: Math.min(b * 0.36, h * 0.2) }
      : { x: b * 0.29, y: h * 0.5, straal: Math.min(h * 0.34, b * 0.22) };

  const logSchaal = (index, focusStraal) => Math.log10(focusStraal / OBJECTEN[index].straal);

  const lichaamPlek = (focus, straalPx, hoek) => {
    const rad = (hoek * Math.PI) / 180;
    return { x: focus.x + Math.cos(rad) * straalPx, y: focus.y + Math.sin(rad) * straalPx };
  };

  const aardeSchijf = (ctx, focus, r, alfa) => {
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.beginPath();
    ctx.arc(focus.x, focus.y, Math.max(r, 2.5), 0, Math.PI * 2);
    ctx.clip();
    const verloop = ctx.createRadialGradient(focus.x - r * 0.35, focus.y - r * 0.35, r * 0.1, focus.x, focus.y, Math.max(r, 2.5));
    verloop.addColorStop(0, '#7fc4ff');
    verloop.addColorStop(0.6, '#1f6fd0');
    verloop.addColorStop(1, '#0a2a6e');
    ctx.fillStyle = verloop;
    ctx.fillRect(focus.x - r - 2, focus.y - r - 2, r * 2 + 4, r * 2 + 4);
    if (r > 14) {
      ctx.fillStyle = 'rgba(70, 160, 90, 0.9)';
      ctx.beginPath();
      ctx.ellipse(focus.x - r * 0.25, focus.y - r * 0.1, r * 0.34, r * 0.22, -0.4, 0, Math.PI * 2);
      ctx.ellipse(focus.x + r * 0.32, focus.y + r * 0.28, r * 0.22, r * 0.3, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const teken = (ctx, b, h, positie, staand) => {
    const focus = brandpunt(b, h, staand);
    const laag = Math.floor(positie);
    const hoog = Math.min(OBJECTEN.length - 1, laag + 1);
    const deel = positie - laag;
    const logS = mix(logSchaal(laag, focus.straal), logSchaal(hoog, focus.straal), deel);
    const schaal = Math.pow(10, logS);
    const diagonaal = Math.hypot(b, h);

    ctx.clearRect(0, 0, b, h);

    OBJECTEN.forEach((object, index) => {
      const r = object.straal * schaal;
      if (r < 1.5 || r > diagonaal * 4) return;

      const nabij = begrens(1 - Math.abs(positie - index) * 0.55, 0.12, 1);
      const alfa = nabij;

      if (object.schijf) {
        const verloop = ctx.createRadialGradient(focus.x, focus.y, 0, focus.x, focus.y, r);
        verloop.addColorStop(0, `rgba(${object.kleur}, ${0.32 * alfa})`);
        verloop.addColorStop(1, `rgba(${object.kleur}, 0)`);
        ctx.fillStyle = verloop;
        ctx.beginPath();
        ctx.arc(focus.x, focus.y, r, 0, Math.PI * 2);
        ctx.fill();
        melkwegDeeltjes.forEach((deeltje) => {
          const dr = deeltje.straal * r;
          const px = focus.x + Math.cos(deeltje.hoek) * dr;
          const py = focus.y + Math.sin(deeltje.hoek) * dr * 0.92;
          if (px < -4 || px > b + 4 || py < -4 || py > h + 4) return;
          ctx.fillStyle = `rgba(235, 228, 255, ${0.55 * alfa})`;
          ctx.fillRect(px, py, deeltje.grootte, deeltje.grootte);
        });
      }

      if (object.sterren) {
        sterren.forEach((ster) => {
          const dr = ster.straal * r;
          const px = focus.x + Math.cos(ster.hoek) * dr;
          const py = focus.y + Math.sin(ster.hoek) * dr;
          if (px < -4 || px > b + 4 || py < -4 || py > h + 4) return;
          ctx.fillStyle = `rgba(255, 255, 255, ${ster.helder * alfa})`;
          ctx.fillRect(px, py, ster.grootte, ster.grootte);
        });
      }

      if (index === 0) {
        aardeSchijf(ctx, focus, r, alfa);
      } else {
        ctx.beginPath();
        ctx.arc(focus.x, focus.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${object.kleur}, ${0.85 * alfa})`;
        ctx.lineWidth = index === Math.round(positie) ? 2.5 : 1.4;
        ctx.setLineDash(object.schijf || object.sterren ? [] : [6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (object.lichaam) {
        const plek = lichaamPlek(focus, r, object.hoek);
        const lr = Math.max(3.2, object.lichaam.straal * schaal);
        if (plek.x > -lr && plek.x < b + lr && plek.y > -lr && plek.y < h + lr) {
          if (object.lichaam.gloed) {
            const gloed = ctx.createRadialGradient(plek.x, plek.y, 0, plek.x, plek.y, lr * 3.2);
            gloed.addColorStop(0, `rgba(255, 190, 80, ${0.55 * alfa})`);
            gloed.addColorStop(1, 'rgba(255, 190, 80, 0)');
            ctx.fillStyle = gloed;
            ctx.beginPath();
            ctx.arc(plek.x, plek.y, lr * 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = Math.max(0.5, alfa);
          ctx.fillStyle = object.lichaam.kleur;
          ctx.beginPath();
          ctx.arc(plek.x, plek.y, lr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      const labelY = focus.y - r - 10;
      if (index > 0 && labelY > 18 && r > 24 && r < Math.max(b, h)) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.35, alfa);
        ctx.fillStyle = '#f4f6ff';
        ctx.font = `700 ${b < 520 ? 13 : 15}px system-ui, -apple-system, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(object.naam, focus.x, labelY);
        ctx.restore();
      }
    });

    ctx.save();
    ctx.fillStyle = 'rgba(244, 246, 255, 0.85)';
    ctx.font = `600 ${b < 520 ? 13 : 14}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`Je ziet nu ongeveer ${lengte(b / schaal)} breed`, 16, 26);

    const balkMeter = mooiGetal(110 / schaal);
    const balkPx = balkMeter * schaal;
    const balkY = h - 20;
    ctx.strokeStyle = 'rgba(244, 246, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, balkY - 6);
    ctx.lineTo(16, balkY);
    ctx.lineTo(16 + balkPx, balkY);
    ctx.lineTo(16 + balkPx, balkY - 6);
    ctx.stroke();
    ctx.fillText(lengte(balkMeter), 16, balkY - 12);
    ctx.restore();
  };

  const voorbereiden = (canvas) => {
    const dichtheid = Math.min(window.devicePixelRatio || 1, 2);
    const b = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.round(b * dichtheid);
    canvas.height = Math.round(h * dichtheid);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dichtheid, 0, 0, dichtheid, 0, 0);
    return { ctx, b, h };
  };

  if (Scrollverhaal.rustig()) {
    wrapper.classList.add('rustig');
    kaarten.forEach((kaart, index) => {
      kaart.classList.add('actief');
      const canvas = el('canvas', { class: 'statisch', 'aria-hidden': 'true' });
      const inhoud = kaart.querySelector('.verhaal-kaart-inhoud');
      inhoud.insertBefore(canvas, inhoud.firstChild);
      const toon = () => {
        const { ctx, b, h } = voorbereiden(canvas);
        teken(ctx, b, h, index, true);
      };
      toon();
      window.addEventListener('resize', toon);
    });
    return;
  }

  const canvas = podium.querySelector('canvas');
  let maat = voorbereiden(canvas);
  let doel = 0;
  let huidig = 0;
  let lus = null;
  let laatste = 0;
  let zichtbaar = true;

  const stopCoordinaat = (g) => {
    const m = g - 0.5;
    const laag = Math.floor(m);
    const deel = m - laag;
    let s;
    if (deel < FOCUS_HOLD) s = laag;
    else if (deel > 1 - FOCUS_HOLD) s = laag + 1;
    else s = laag + glad((deel - FOCUS_HOLD) / (1 - 2 * FOCUS_HOLD));
    return begrens(s, 0, OBJECTEN.length - 1);
  };

  const vervaag = () => {
    const onder = wrapper.getBoundingClientRect().bottom;
    podium.style.opacity = String(begrens((onder - window.innerHeight * 0.55) / (window.innerHeight * 0.4)));
  };

  const markeerKaarten = (positie) => {
    kaarten.forEach((kaart, index) => kaart.classList.toggle('actief', Math.abs(positie - index) < 0.2));
  };

  const opnieuw = () => teken(maat.ctx, maat.b, maat.h, huidig, Scrollverhaal.staand());

  const tik = (nu) => {
    const dt = Math.min(0.05, (nu - laatste) / 1000 || 0);
    laatste = nu;
    huidig += (doel - huidig) * (1 - Math.exp(-dt * 8));
    if (Math.abs(doel - huidig) < 0.0005) huidig = doel;
    markeerKaarten(huidig);
    opnieuw();
    lus = Math.abs(doel - huidig) > 0 && zichtbaar && !document.hidden ? window.requestAnimationFrame(tik) : null;
  };

  const wekLus = () => {
    if (lus !== null || !zichtbaar || document.hidden) return;
    laatste = performance.now();
    lus = window.requestAnimationFrame(tik);
  };

  const verhaal = Scrollverhaal.volg({
    kaarten,
    anker: () => (Scrollverhaal.staand() ? 0.7 : 0.55),
    bijwerken: ({ t }) => {
      let k = 0;
      for (let i = 0; i < t.length; i += 1) {
        if (t[i] >= 0) k = i;
      }
      doel = stopCoordinaat(k + t[k]);
      vervaag();
      wekLus();
    },
  });

  if (window.IntersectionObserver) {
    new IntersectionObserver((items) => {
      zichtbaar = items[0].isIntersecting;
      if (zichtbaar) wekLus();
    }).observe(wrapper);
  }

  window.addEventListener('resize', () => {
    maat = voorbereiden(canvas);
    opnieuw();
    verhaal.vernieuw();
  });

  markeerKaarten(0);
  opnieuw();
})();
