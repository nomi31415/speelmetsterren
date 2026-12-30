const PlaneetTekening = (() => {
  const GROOTTE = 320;
  const LICHT = (() => {
    const lengte = Math.hypot(-0.75, -0.35, 0.55);
    return [-0.75 / lengte, -0.35 / lengte, 0.55 / lengte];
  })();

  const begrens = (waarde, laag = 0, hoog = 1) => Math.min(hoog, Math.max(laag, waarde));
  const meng = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const zacht = (van, tot, x) => {
    const t = begrens((x - van) / (tot - van));
    return t * t * (3 - 2 * t);
  };
  const hex = (kleur) => [parseInt(kleur.slice(1, 3), 16), parseInt(kleur.slice(3, 5), 16), parseInt(kleur.slice(5, 7), 16)];

  const hasj = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const ruis = (x, y, z) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const u = x - xi;
    const v = y - yi;
    const w = z - zi;
    const su = u * u * (3 - 2 * u);
    const sv = v * v * (3 - 2 * v);
    const sw = w * w * (3 - 2 * w);
    const h = (a, b, c) => hasj(xi + a, yi + b, zi + c);
    const x00 = h(0, 0, 0) + (h(1, 0, 0) - h(0, 0, 0)) * su;
    const x10 = h(0, 1, 0) + (h(1, 1, 0) - h(0, 1, 0)) * su;
    const x01 = h(0, 0, 1) + (h(1, 0, 1) - h(0, 0, 1)) * su;
    const x11 = h(0, 1, 1) + (h(1, 1, 1) - h(0, 1, 1)) * su;
    const y0 = x00 + (x10 - x00) * sv;
    const y1 = x01 + (x11 - x01) * sv;
    return y0 + (y1 - y0) * sw;
  };

  const fbm = (x, y, z, lagen) => {
    let som = 0;
    let amplitude = 0.5;
    let frequentie = 1;
    let totaal = 0;
    for (let i = 0; i < lagen; i += 1) {
      som += ruis(x * frequentie, y * frequentie, z * frequentie) * amplitude;
      totaal += amplitude;
      amplitude *= 0.5;
      frequentie *= 2.03;
    }
    return som / totaal;
  };

  const sterren = (() => {
    let zaad = 11;
    const willekeurig = () => {
      zaad = (zaad * 16807) % 2147483647;
      return zaad / 2147483647;
    };
    return Array.from({ length: 70 }, () => ({ x: willekeurig() * GROOTTE, y: willekeurig() * GROOTTE, r: 0.4 + willekeurig() * 0.9, a: 0.3 + willekeurig() * 0.6 }));
  })();

  const KLEUR = {
    zee: hex('#1d5fa8'),
    zeeDiep: hex('#0c2f63'),
    land: hex('#b39a6b'),
    landHoog: hex('#7e6a4c'),
    berg: hex('#a8a39a'),
    sneeuw: hex('#eef6ff'),
    ijsBlauw: hex('#bcd8ee'),
    maan: hex('#9a9a9a'),
    maanDonker: hex('#5f5f64'),
    roest: hex('#b5532f'),
    roestDonker: hex('#6e2d17'),
    verbrand: hex('#4a3b33'),
    lava: hex('#ff6a1a'),
    wolkWit: hex('#ffffff'),
    venus: hex('#e8b550'),
    venusDiep: hex('#b8561a'),
    venusLicht: hex('#f3dca0'),
  };

  const gasPalet = (kelvin) => {
    if (kelvin > 700) return [hex('#3a1208'), hex('#d4541a')];
    if (kelvin > 300) return [hex('#8a4a1f'), hex('#e0a050')];
    if (kelvin > 85) return [hex('#b58a5c'), hex('#f1dcb8')];
    return [hex('#2f6fbf'), hex('#a8e0f4')];
  };

  const oppervlak = (t, ppx, ppy, pz, assen) => {
    const px = ppx * assen.c + ppy * assen.s;
    const py = -ppx * assen.s + ppy * assen.c;
    const { graden, ijsSmelt } = t;
    const index = t.index;
    const water = t.meters.water > 50;
    const kelvin = graden + 273.15;
    const ondergrond = t.instellingen.ondergrond;
    const verbrandAlles = graden > 100;

    if (ondergrond === 'gas') {
      const [donker, licht] = gasPalet(kelvin);
      const golf = fbm(px * 1.4, py * 0.4, pz * 1.4, 3);
      const band = 0.5 + 0.5 * Math.sin(py * 9 + golf * 5);
      return { kleur: meng(donker, licht, begrens(band * 0.9 + golf * 0.2)), gloed: 0, wolk: 0, detail: golf };
    }

    if (index === 3) {
      const draai = fbm(px * 2.2 + 3, py * 2.2, pz * 2.2, 4);
      const strepen = 0.5 + 0.5 * Math.sin(py * 7 + draai * 6);
      const heet = begrens((graden - 300) / 300);
      const donker = meng(KLEUR.venus, KLEUR.venusDiep, heet);
      return { kleur: meng(donker, KLEUR.venusLicht, begrens(strepen * 0.55 + draai * 0.35) * (1 - heet * 0.6)), gloed: heet * 0.25, wolk: 0, detail: draai };
    }

    const hoogteWaarde = fbm(px * 1.6 + 7, py * 1.6, pz * 1.6, 4);
    const detail = fbm(px * 6, py * 6, pz * 6, 2);
    let kleur;
    let gloed = 0;
    const breedteGraad = Math.abs(py);

    if (ondergrond === 'ijs' && !verbrandAlles) {
      const scheur = Math.abs(fbm(px * 3.2, py * 3.2, pz * 3.2, 3) - 0.5) * 2;
      if (ijsSmelt) {
        const zee = hoogteWaarde < 0.68;
        kleur = zee ? meng(KLEUR.zeeDiep, KLEUR.zee, begrens((0.68 - hoogteWaarde) * 3.5)) : KLEUR.ijsBlauw;
      } else {
        kleur = scheur < 0.07 ? meng(KLEUR.ijsBlauw, hex('#5f8fb8'), 0.8) : meng(KLEUR.ijsBlauw, KLEUR.sneeuw, begrens(detail * 1.4));
        if (graden > 0) kleur = meng(kleur, hex('#9a9690'), 0.45);
      }
    } else if (water && !verbrandAlles && ondergrond !== 'ijs') {
      const zeeSpiegel = 0.49;
      if (hoogteWaarde < zeeSpiegel) {
        kleur = meng(KLEUR.zeeDiep, KLEUR.zee, begrens((zeeSpiegel - hoogteWaarde) * 4));
        kleur = meng(kleur, hex('#3b8fd0'), begrens(1 - (zeeSpiegel - hoogteWaarde) * 12) * 0.5);
      } else {
        const hoogte = begrens((hoogteWaarde - zeeSpiegel) * 3.2);
        kleur = meng(KLEUR.land, KLEUR.landHoog, hoogte);
        kleur = meng(kleur, KLEUR.berg, zacht(0.75, 0.9, hoogteWaarde));
        kleur = meng(kleur, [kleur[0] * 0.82, kleur[1] * 0.85, kleur[2] * 0.8], detail * 0.6);
      }
    } else if (index === 0) {
      const krater = zacht(0.42, 0.62, detail);
      kleur = meng(KLEUR.maanDonker, KLEUR.maan, begrens(hoogteWaarde * 0.9 + krater * 0.4));
    } else if (index === 1) {
      kleur = meng(KLEUR.roestDonker, KLEUR.roest, begrens(hoogteWaarde * 1.3 + detail * 0.3));
    } else {
      kleur = meng(KLEUR.landHoog, KLEUR.land, begrens(hoogteWaarde * 1.3));
    }

    if (verbrandAlles && ondergrond !== 'gas') {
      const verkoold = begrens((graden - 100) / 150);
      kleur = meng(kleur, KLEUR.verbrand, verkoold);
      const scheur = 1 - zacht(0.0, 0.1, Math.abs(fbm(px * 3.5, py * 3.5, pz * 3.5, 3) - 0.5));
      gloed = begrens((graden - 250) / 450) * (0.25 + scheur * 0.9);
    }

    const seizoen = t.seizoen;
    const seizoensverschil = seizoen.swing > PLANEET_CONFIG.SEIZOEN.zichtbaarVanaf && index !== 3;
    if (seizoensverschil && !verbrandAlles) {
      const vorst = begrens((seizoen.swing / 2 - graden) / 45);
      if (vorst > 0 && -py > 1 - vorst * 1.15 + (detail - 0.5) * 0.12) kleur = meng(kleur, ondergrond === 'ijs' ? KLEUR.ijsBlauw : KLEUR.sneeuw, 0.92);
      const hitte = begrens((seizoen.zomer - 70) / 150);
      if (hitte > 0 && py > 1 - hitte * 1.15 + (detail - 0.5) * 0.12) {
        kleur = meng(kleur, KLEUR.verbrand, 0.85);
        gloed += hitte * 0.3;
      }
    }

    if (graden < 0 && !(ondergrond === 'ijs')) {
      const vorst = begrens(0.45 + (-graden) / 70);
      if (index >= 2 || water) kleur = meng(kleur, KLEUR.sneeuw, vorst * (index >= 2 ? 0.95 : 0.4));
    }

    if (index >= 2 && graden < 25 && graden > -60 && !(ondergrond === 'ijs') && !seizoensverschil) {
      const kapGrens = 0.96 - begrens((22 - graden) / 70) * 0.85;
      if (breedteGraad > kapGrens + (detail - 0.5) * 0.1) kleur = meng(kleur, KLEUR.sneeuw, 0.92);
    }

    let wolk = 0;
    if (index === 2 && !verbrandAlles) {
      const wolkRuis = fbm(px * 3 + 20, py * 3.4, pz * 3, 4);
      const dichtheid = graden > 60 ? 0.42 : 0.56;
      wolk = zacht(dichtheid, dichtheid + 0.16, wolkRuis) * 0.85;
    } else if (index === 2 && verbrandAlles) {
      const wolkRuis = fbm(px * 3 + 20, py * 3.4, pz * 3, 3);
      wolk = zacht(0.38, 0.55, wolkRuis) * 0.7;
    } else if (index === 1) {
      wolk = zacht(0.62, 0.75, fbm(px * 2.4 + 9, py * 3, pz * 2.4, 3)) * 0.12;
    }
    return { kleur, gloed, wolk, detail };
  };

  const HALO = [
    { dikte: 0, kleur: [0, 0, 0], sterkte: 0 },
    { dikte: 0.035, kleur: [255, 190, 150], sterkte: 0.35 },
    { dikte: 0.09, kleur: [120, 185, 255], sterkte: 0.8 },
    { dikte: 0.16, kleur: [255, 196, 90], sterkte: 0.95 },
  ];

  const maakPlaneetBeeld = (t, straalPx) => {
    const as = (t.instellingen.ashelling * Math.PI) / 180;
    const assen = { c: Math.cos(as), s: Math.sin(as) };
    const buiten = Math.ceil(straalPx * 1.2);
    const doek = document.createElement('canvas');
    doek.width = GROOTTE;
    doek.height = GROOTTE;
    const ctx = doek.getContext('2d');
    const beeld = ctx.createImageData(GROOTTE, GROOTTE);
    const data = beeld.data;
    const midden = GROOTTE / 2;
    const halo = t.gas ? { dikte: 0.05, kleur: [235, 215, 180], sterkte: 0.35 } : HALO[t.index];
    const hoek = 0.7;
    const cos = Math.cos(hoek);
    const sin = Math.sin(hoek);
    const lichtXY = Math.hypot(LICHT[0], LICHT[1]);

    for (let y = midden - buiten; y <= midden + buiten; y += 1) {
      if (y < 0 || y >= GROOTTE) continue;
      for (let x = midden - buiten; x <= midden + buiten; x += 1) {
        if (x < 0 || x >= GROOTTE) continue;
        const nx = (x + 0.5 - midden) / straalPx;
        const ny = (y + 0.5 - midden) / straalPx;
        const afstand2 = nx * nx + ny * ny;
        const o = (y * GROOTTE + x) * 4;

        if (afstand2 <= 1) {
          const nz = Math.sqrt(1 - afstand2);
          const px = nx * cos + nz * sin;
          const pz = -nx * sin + nz * cos;
          const opp = oppervlak(t, px, ny, pz, assen);
          const licht = Math.max(0, nx * LICHT[0] + ny * LICHT[1] + nz * LICHT[2]);
          const schaduw = 0.1 + 0.9 * Math.pow(licht, 0.85);
          let kleur = opp.kleur;
          if (opp.wolk > 0) kleur = meng(kleur, KLEUR.wolkWit, opp.wolk);
          if (t.schroei) kleur = meng(kleur, KLEUR.verbrand, begrens(licht * 0.85));
          let r = kleur[0] * schaduw;
          let g = kleur[1] * schaduw;
          let b = kleur[2] * schaduw;
          const gloed = opp.gloed + (t.schroei ? licht * 0.22 * opp.detail : 0);
          if (gloed > 0) {
            r += KLEUR.lava[0] * gloed;
            g += KLEUR.lava[1] * gloed;
            b += KLEUR.lava[2] * gloed;
          }
          if (halo.dikte > 0) {
            const rand = Math.pow(1 - nz, 2.2);
            const dik = rand * halo.sterkte * 0.55;
            r = r * (1 - dik) + halo.kleur[0] * dik * (0.35 + 0.65 * schaduw);
            g = g * (1 - dik) + halo.kleur[1] * dik * (0.35 + 0.65 * schaduw);
            b = b * (1 - dik) + halo.kleur[2] * dik * (0.35 + 0.65 * schaduw);
          }
          const afrondRand = Math.sqrt(afstand2);
          const alfa = begrens((1 - afrondRand) * straalPx * 1.2 + 0.5);
          data[o] = Math.min(255, r);
          data[o + 1] = Math.min(255, g);
          data[o + 2] = Math.min(255, b);
          data[o + 3] = 255 * alfa;
        } else if (halo.dikte > 0) {
          const afstand = Math.sqrt(afstand2);
          const hoogte = (afstand - 1) / halo.dikte;
          if (hoogte < 1) {
            const richting = (nx * LICHT[0] + ny * LICHT[1]) / (afstand * lichtXY);
            const verlicht = begrens(0.3 + 0.7 * (richting * 0.5 + 0.5) * 1.3);
            const alfa = Math.pow(1 - hoogte, 2) * halo.sterkte * verlicht;
            data[o] = halo.kleur[0];
            data[o + 1] = halo.kleur[1];
            data[o + 2] = halo.kleur[2];
            data[o + 3] = 255 * alfa;
          }
        }
      }
    }
    ctx.putImageData(beeld, 0, 0);
    return doek;
  };

  const MANEN = {
    geen: [],
    klein: [{ r: 0.13, baan: 1.65, snelheid: 0.9, fase: 1.0, kleur: '#bdbdbd' }],
    groot: [{ r: 0.27, baan: 1.9, snelheid: 0.7, fase: 2.2, kleur: '#cfcac0' }],
    meer: [
      { r: 0.12, baan: 1.6, snelheid: 1.3, fase: 0.4, kleur: '#bdbdbd' },
      { r: 0.17, baan: 2.0, snelheid: 0.85, fase: 2.6, kleur: '#d2c9b8' },
      { r: 0.09, baan: 2.4, snelheid: 0.55, fase: 4.4, kleur: '#a9a5a0' },
    ],
  };
  const BAANPLAT = 0.28;

  const tekenSter = (ctx, t, tijd) => {
    const ster = t.ster;
    const verhouding = Math.pow(ster.straal / t.afstand, 0.6) * 0.2;
    const straal = GROOTTE * begrens(verhouding, 0.035, 0.7);
    const x = GROOTTE * 0.05;
    const y = GROOTTE * 0.12;
    const [binnen, midden, buiten] = ster.kleur;
    if (t.instellingen.activiteit === 'actief') {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i += 1) {
        const hoek = 0.05 + i * 0.28 + Math.sin(tijd * 0.8 + i * 1.7) * 0.07;
        const lengte = straal * (0.9 + 0.8 * Math.abs(Math.sin(tijd * 1.3 + i * 2.1)));
        ctx.save();
        ctx.rotate(hoek);
        const vlam = ctx.createLinearGradient(straal * 0.8, 0, straal + lengte, 0);
        vlam.addColorStop(0, `${midden}dd`);
        vlam.addColorStop(1, `${buiten}00`);
        ctx.fillStyle = vlam;
        ctx.beginPath();
        ctx.moveTo(straal * 0.7, -straal * 0.16);
        ctx.quadraticCurveTo(straal + lengte * 0.7, -straal * 0.05, straal + lengte, 0);
        ctx.quadraticCurveTo(straal + lengte * 0.7, straal * 0.05, straal * 0.7, straal * 0.16);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    const gloed = ctx.createRadialGradient(x, y, straal * 0.2, x, y, straal * 3.4);
    gloed.addColorStop(0, `${midden}cc`);
    gloed.addColorStop(0.35, `${midden}44`);
    gloed.addColorStop(1, `${buiten}00`);
    ctx.fillStyle = gloed;
    ctx.fillRect(0, 0, GROOTTE, GROOTTE);
    const bol = ctx.createRadialGradient(x, y, 0, x, y, straal);
    bol.addColorStop(0, binnen);
    bol.addColorStop(0.7, midden);
    bol.addColorStop(1, buiten);
    ctx.fillStyle = bol;
    ctx.beginPath();
    ctx.arc(x, y, straal, 0, Math.PI * 2);
    ctx.fill();
  };

  const planeetStraal = (s) => {
    const verhouding = 0.28 + 0.57 * Math.pow(begrens((s.grootte - 0.2) / 2.8), 0.6);
    const basis = (GROOTTE / 2) * verhouding * 0.82;
    const nodig = s.ringen === 'ringen' ? 2.15 : s.manen === 'meer' ? 2.55 : s.manen !== 'geen' ? 1.95 : 1;
    return Math.min(basis, (GROOTTE / 2 - 8) / nodig);
  };

  const tekenRingen = (ctx, t, straal, deel) => {
    const c = GROOTTE / 2;
    const as = (t.instellingen.ashelling * Math.PI) / 180;
    const ijs = t.instellingen.ondergrond === 'ijs' || t.instellingen.ondergrond === 'gas';
    const banden = [
      [1.35, 0.07, ijs ? 'rgba(230,240,255,0.55)' : 'rgba(210,190,160,0.5)'],
      [1.5, 0.14, ijs ? 'rgba(200,220,245,0.75)' : 'rgba(190,165,130,0.75)'],
      [1.72, 0.06, ijs ? 'rgba(170,195,230,0.4)' : 'rgba(160,140,115,0.4)'],
      [1.88, 0.12, ijs ? 'rgba(225,238,255,0.6)' : 'rgba(205,185,155,0.6)'],
    ];
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(as);
    ctx.scale(1, BAANPLAT);
    banden.forEach(([r, dikte, kleur]) => {
      ctx.strokeStyle = kleur;
      ctx.lineWidth = dikte * straal;
      ctx.beginPath();
      if (deel === 'achter') ctx.arc(0, 0, r * straal, Math.PI, Math.PI * 2);
      else ctx.arc(0, 0, r * straal, 0, Math.PI);
      ctx.stroke();
    });
    ctx.restore();
  };

  const tekenManen = (ctx, t, straal, tijd, deel) => {
    const c = GROOTTE / 2;
    const as = (t.instellingen.ashelling * Math.PI) / 180;
    const manen = MANEN[t.instellingen.manen] || [];
    manen.forEach((maan) => {
      const hoek = maan.fase + tijd * maan.snelheid * 0.6;
      const voor = Math.sin(hoek) > 0;
      if ((deel === 'voor') !== voor) return;
      const ex = Math.cos(hoek) * maan.baan * straal;
      const ey = Math.sin(hoek) * maan.baan * straal * BAANPLAT;
      const x = c + ex * Math.cos(as) - ey * Math.sin(as);
      const y = c + ex * Math.sin(as) + ey * Math.cos(as);
      const r = Math.max(3, maan.r * straal);
      const bol = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      bol.addColorStop(0, maan.kleur);
      bol.addColorStop(1, '#4c4c52');
      ctx.fillStyle = bol;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  const sleutelVan = (t, straal) => {
    const s = t.instellingen;
    return [t.index, s.ondergrond, Math.round(t.graden / 3), t.meters.water > 50 ? 1 : 0, t.ijsSmelt ? 1 : 0, s.ashelling, Math.round(t.seizoen.swing / 4), t.schroei ? 1 : 0, Math.round(straal)].join('|');
  };

  const maak = (doek) => {
    doek.width = GROOTTE;
    doek.height = GROOTTE;
    const ctx = doek.getContext('2d');
    const rustig = window.matchMedia('(prefers-reduced-motion: reduce)');
    const achtergrond = document.createElement('canvas');
    achtergrond.width = GROOTTE;
    achtergrond.height = GROOTTE;
    const bctx = achtergrond.getContext('2d');
    bctx.fillStyle = '#04061c';
    bctx.fillRect(0, 0, GROOTTE, GROOTTE);
    sterren.forEach((ster) => {
      bctx.globalAlpha = ster.a;
      bctx.fillStyle = '#fff';
      bctx.beginPath();
      bctx.arc(ster.x, ster.y, ster.r, 0, Math.PI * 2);
      bctx.fill();
    });

    let huidig = null;
    let beeld = null;
    let beeldSleutel = '';
    let beeldStraal = 0;
    let lus = 0;
    let zichtbaar = true;
    const start = performance.now();

    const tijdNu = () => (rustig.matches ? 0.6 : (performance.now() - start) / 1000);

    const teken = () => {
      if (!huidig) return;
      const tijd = tijdNu();
      const straal = planeetStraal(huidig.instellingen);
      const sleutel = sleutelVan(huidig, straal);
      if (sleutel !== beeldSleutel) {
        beeld = maakPlaneetBeeld(huidig, straal);
        beeldSleutel = sleutel;
        beeldStraal = straal;
      }
      ctx.clearRect(0, 0, GROOTTE, GROOTTE);
      ctx.drawImage(achtergrond, 0, 0);
      tekenSter(ctx, huidig, tijd);
      const ringen = huidig.instellingen.ringen === 'ringen';
      if (ringen) tekenRingen(ctx, huidig, beeldStraal, 'achter');
      tekenManen(ctx, huidig, beeldStraal, tijd, 'achter');
      ctx.drawImage(beeld, 0, 0);
      if (ringen) tekenRingen(ctx, huidig, beeldStraal, 'voor');
      tekenManen(ctx, huidig, beeldStraal, tijd, 'voor');
    };

    const beweegt = () => huidig && !rustig.matches && zichtbaar && (huidig.instellingen.manen !== 'geen' || huidig.instellingen.activiteit === 'actief');

    const lusStap = () => {
      lus = 0;
      teken();
      if (beweegt()) lus = requestAnimationFrame(lusStap);
    };

    const zorgVoorLus = () => {
      if (beweegt() && !lus) lus = requestAnimationFrame(lusStap);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((regels) => {
        zichtbaar = regels[0].isIntersecting;
        if (zichtbaar) {
          teken();
          zorgVoorLus();
        }
      }).observe(doek);
    }
    rustig.addEventListener?.('change', () => {
      teken();
      zorgVoorLus();
    });

    const zet = (t) => {
      huidig = t;
      teken();
      zorgVoorLus();
    };

    return { zet };
  };

  const miniatuur = (t, grootte) => {
    const doek = document.createElement('canvas');
    doek.width = grootte;
    doek.height = grootte;
    doek.getContext('2d').drawImage(maakPlaneetBeeld(t, 100), 35, 35, 250, 250, 0, 0, grootte, grootte);
    return doek;
  };

  return { maak, miniatuur };
})();
