(() => {
  const wrapper = document.getElementById('vorming-verhaal');
  if (!wrapper) return;

  const podium = wrapper.querySelector('.verhaal-podium');
  const kaarten = Array.prototype.slice.call(wrapper.querySelectorAll('.verhaal-kaart'));
  const AANTAL = 520;
  const ROTS_DEEL = 0.36;
  const EINDE_VOOR_LAATSTE = 0.6;

  const generator = (zaad) => () => {
    zaad = (zaad + 0x6d2b79f5) | 0;
    let a = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };

  const willekeurig = generator(20240611);
  const deeltjes = [];
  for (let i = 0; i < AANTAL; i += 1) {
    deeltjes.push({
      rots: i < AANTAL * ROTS_DEEL,
      hoek: willekeurig() * Math.PI * 2,
      straal: Math.sqrt(willekeurig()),
      klomp: { hoek: willekeurig() * Math.PI * 2, straal: Math.sqrt(willekeurig()) },
      eind: { hoek: willekeurig() * Math.PI * 2, straal: Math.sqrt(willekeurig()) },
      grootte: 1 + willekeurig() * 1.8,
      tint: willekeurig(),
    });
  }

  const { begrens, glad, mix } = Scrollverhaal;

  const samenstelling = (b, h, staand) => {
    if (staand) {
      const y = h * 0.22;
      return {
        klomp: { x: b / 2, y, r: b * 0.14 },
        rots: { x: b * 0.27, y, r: b * 0.09 },
        gas: { x: b * 0.68, y, r: b * 0.17 },
        start: { x: b / 2, y, rx: b * 0.46, ry: h * 0.2 },
      };
    }
    const y = h * 0.5;
    return {
      klomp: { x: b * 0.27, y, r: Math.min(h * 0.17, b * 0.085) },
      rots: { x: b * 0.14, y, r: Math.min(h * 0.09, b * 0.045) },
      gas: { x: b * 0.38, y, r: Math.min(h * 0.19, b * 0.095) },
      start: { x: b * 0.27, y, rx: b * 0.25, ry: h * 0.3 },
    };
  };

  const schijf = (ctx, middelpunt, kleuren, strepen, alfa) => {
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.beginPath();
    ctx.arc(middelpunt.x, middelpunt.y, middelpunt.r, 0, Math.PI * 2);
    ctx.clip();
    const verloop = ctx.createRadialGradient(
      middelpunt.x - middelpunt.r * 0.35,
      middelpunt.y - middelpunt.r * 0.35,
      middelpunt.r * 0.1,
      middelpunt.x,
      middelpunt.y,
      middelpunt.r,
    );
    verloop.addColorStop(0, kleuren[0]);
    verloop.addColorStop(0.55, kleuren[1]);
    verloop.addColorStop(1, kleuren[2]);
    ctx.fillStyle = verloop;
    ctx.fillRect(middelpunt.x - middelpunt.r, middelpunt.y - middelpunt.r, middelpunt.r * 2, middelpunt.r * 2);
    if (strepen) {
      const dikte = middelpunt.r / 4.5;
      for (let i = 0; i < 9; i += 1) {
        ctx.fillStyle = i % 2 ? 'rgba(255, 240, 214, 0.28)' : 'rgba(120, 70, 30, 0.28)';
        ctx.fillRect(middelpunt.x - middelpunt.r, middelpunt.y - middelpunt.r + i * dikte, middelpunt.r * 2, dikte);
      }
    }
    ctx.restore();
  };

  const tekst = (ctx, label, x, y, alfa, grootte) => {
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.fillStyle = '#f4f6ff';
    ctx.font = `700 ${grootte}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y);
    ctx.restore();
  };

  const teken = (ctx, b, h, p, staand) => {
    const s = samenstelling(b, h, staand);
    const samen = glad(begrens((p - 0.28) / 0.34));
    const splits = glad(begrens((p - 0.62) / 0.26));
    const vast = glad(begrens((p - 0.84) / 0.16));
    const wervel = p * 2.2;

    ctx.clearRect(0, 0, b, h);

    deeltjes.forEach((deeltje) => {
      const draai = deeltje.hoek + wervel * (1.3 - deeltje.straal);
      const sx = s.start.x + Math.cos(draai) * deeltje.straal * s.start.rx;
      const sy = s.start.y + Math.sin(draai) * deeltje.straal * s.start.ry;
      const kx = s.klomp.x + Math.cos(deeltje.klomp.hoek) * deeltje.klomp.straal * s.klomp.r;
      const ky = s.klomp.y + Math.sin(deeltje.klomp.hoek) * deeltje.klomp.straal * s.klomp.r;
      const doel = deeltje.rots ? s.rots : s.gas;
      const ex = doel.x + Math.cos(deeltje.eind.hoek) * deeltje.eind.straal * doel.r;
      const ey = doel.y + Math.sin(deeltje.eind.hoek) * deeltje.eind.straal * doel.r;
      const x = mix(mix(sx, kx, samen), ex, splits);
      const y = mix(mix(sy, ky, samen), ey, splits);

      const warmte = begrens(samen * 0.6 + splits * 0.4);
      const tint = deeltje.rots ? 28 + deeltje.tint * 14 : 205 - warmte * 165 + deeltje.tint * 18;
      const verzadiging = deeltje.rots ? 18 + warmte * 12 : 25 + warmte * 40;
      ctx.fillStyle = `hsla(${tint}, ${verzadiging}%, ${58 + deeltje.tint * 22}%, ${0.55 + samen * 0.35})`;
      ctx.beginPath();
      ctx.arc(x, y, deeltje.grootte * (b < 500 ? 0.8 : 1), 0, Math.PI * 2);
      ctx.fill();
    });

    if (vast > 0) {
      schijf(ctx, s.rots, ['#d4c0ae', '#9b836f', '#4d3d31'], false, vast);
      schijf(ctx, s.gas, ['#f2d8b0', '#d49a5e', '#6d3f1d'], true, vast);
    }

    const label = glad(begrens((p - 0.9) / 0.1));
    if (label > 0) {
      const maat = b < 500 ? 14 : 18;
      tekst(ctx, 'Rotsplaneet', s.rots.x, s.rots.y + s.rots.r + maat * 1.8, label, maat);
      tekst(ctx, 'Gasplaneet', s.gas.x, s.gas.y + s.gas.r + maat * 1.8, label, maat);
    }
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
      kaart.querySelector('.verhaal-kaart-inhoud').insertBefore(canvas, kaart.querySelector('.verhaal-kaart-inhoud').firstChild);
      const stappen = [0.08, 0.55, 1];
      const toon = () => {
        const { ctx, b, h } = voorbereiden(canvas);
        ctx.save();
        ctx.translate(b * 0.23, 0);
        teken(ctx, b, h, stappen[index] === undefined ? 1 : stappen[index], false);
        ctx.restore();
      };
      toon();
      window.addEventListener('resize', toon);
    });
    return;
  }

  const canvas = podium.querySelector('canvas');
  let maat = voorbereiden(canvas);
  let voortgang = 0;

  const opnieuw = () => teken(maat.ctx, maat.b, maat.h, voortgang, Scrollverhaal.staand());

  const verhaal = Scrollverhaal.volg({
    kaarten,
    anker: () => (Scrollverhaal.staand() ? 0.7 : 0.55),
    bijwerken: ({ t }) => {
      let k = 0;
      for (let i = 0; i < t.length; i += 1) {
        if (t[i] >= 0) k = i;
      }
      voortgang = begrens((k + t[k]) / (kaarten.length - EINDE_VOOR_LAATSTE));
      const onder = wrapper.getBoundingClientRect().bottom;
      podium.style.opacity = String(begrens((onder - window.innerHeight * 0.55) / (window.innerHeight * 0.4)));
      kaarten.forEach((kaart, index) => kaart.classList.toggle('actief', t[index] > 0.12 && t[index] < 0.88));
      opnieuw();
    },
  });

  window.addEventListener('resize', () => {
    maat = voorbereiden(canvas);
    verhaal.vernieuw();
  });
})();
