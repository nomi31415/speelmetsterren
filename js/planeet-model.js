const PlaneetModel = (() => {
  const C = PLANEET_CONFIG;
  const KELVIN = 273.15;

  const begrens = (waarde, laag = 0, hoog = 100) => Math.min(hoog, Math.max(laag, waarde));
  const schaal = (waarde, van, tot, naarVan, naarTot) => naarVan + ((waarde - van) / (tot - van)) * (naarTot - naarVan);

  const indexVan = (id) => Math.max(0, C.ATMOSFEREN.findIndex((atmosfeer) => atmosfeer.id === id));

  const afstandBij = (sterId, graden) => {
    const albedo = C.ALBEDO.rots[2];
    const broeikas = C.ATMOSFEREN[2].broeikas;
    const evenwicht = graden + KELVIN - broeikas;
    const grondtal = (278.6 * Math.pow(1 - albedo, 0.25) * Math.pow(C.STERREN[sterId].helderheid, 0.25)) / evenwicht;
    return grondtal * grondtal;
  };

  const bewoonbareZone = (sterId) => ({ van: afstandBij(sterId, 100), tot: afstandBij(sterId, 0) });

  const temperatuurScore = (graden) => {
    if (graden >= 10 && graden <= 25) return 100;
    if (graden < 10) return begrens(schaal(graden, -50, 10, 0, 100));
    return begrens(schaal(graden, 25, 90, 100, 0));
  };

  const waterScore = (graden, atmosfeer, ondergrond) => {
    if (ondergrond === 'gas') return 0;
    const grens = atmosfeer.vloeibaar;
    if (grens === 0) return graden < 0 && graden > -120 ? (atmosfeer.id === 'dun' ? 6 : 3) : 0;
    if (graden < 0) return graden > -100 ? 12 : 5;
    if (graden >= grens) return 0;
    return 100 * begrens(Math.min(graden, grens - graden) / (grens === 100 ? 12 : 40), 0, 1);
  };

  const effectieveAtmosfeer = (index, grootte) => {
    if (grootte < C.GRENZEN.atmosfeerVerdwijntOnder) return 0;
    if (grootte < C.GRENZEN.atmosfeerDunOnder) return Math.min(index, 1);
    return index;
  };

  const baanExcentriciteit = (baanId) => C.BANEN.find((b) => b.id === baanId).e;

  const bereken = (invoer, opties = {}) => {
    const s = { ...C.STANDAARD, ...invoer };
    const ster = C.STERREN[s.ster];
    const d = opties.afstand ?? s.afstand;
    const gas = s.ondergrond === 'gas';
    const actief = s.activiteit === 'actief';
    const zone = bewoonbareZone(s.ster);
    const gevraagdeIndex = indexVan(s.atmosfeer);

    let index = gas ? 0 : effectieveAtmosfeer(gevraagdeIndex, s.grootte);
    let verlorenDoor = !gas && index < gevraagdeIndex ? 'klein' : null;
    if (!gas && actief) {
      if (index === 1) {
        index = 0;
        verlorenDoor = verlorenDoor || 'activiteit';
      } else if (index === 2 && (s.grootte < 0.8 || s.ster === 'rood')) {
        index = 1;
        verlorenDoor = verlorenDoor || 'activiteit';
      }
    }
    const atmosfeer = C.ATMOSFEREN[index];
    const schroei = actief && !gas && d < zone.van * C.ACTIVITEIT.schroeiAfstand;

    const albedo = C.ALBEDO[s.ondergrond][index];
    const evenwicht = 278.6 * Math.pow(1 - albedo, 0.25) * Math.pow(ster.helderheid, 0.25) / Math.sqrt(d);
    const kelvin = evenwicht + (gas ? 0 : atmosfeer.broeikas);
    const graden = kelvin - KELVIN;

    const grootMaan = s.manen === 'groot';
    const swing = gas ? 0 : (s.ashelling / 90) * C.SEIZOEN.basis * C.SEIZOEN.demping[index] * (grootMaan ? C.SEIZOEN.grootMaan : 1);
    const seizoenStraf = begrens((swing - C.SEIZOEN.vanaf) / 70, 0, C.SEIZOEN.maxStraf);

    const zwaartekracht = s.grootte;
    const inZone = d >= zone.van && d <= zone.tot;

    const water = waterScore(graden, atmosfeer, s.ondergrond) * (schroei ? C.ACTIVITEIT.schroeiWater : 1);
    const temperatuur = gas ? 0 : temperatuurScore(graden) * (1 - seizoenStraf) * (schroei ? C.ACTIVITEIT.schroeiTemperatuur : 1);
    const beschermingsfactor = actief ? 1 - C.ACTIVITEIT.beschermingVerlies * ster.uitbarstingen : 1;
    const bescherming = gas ? 0 : begrens(atmosfeer.bescherming * ster.uv * beschermingsfactor);

    const zwaartefactor = zwaartekracht > C.GRENZEN.zwaartekrachtTeHoog ? begrens(1 - (zwaartekracht - C.GRENZEN.zwaartekrachtTeHoog) / 1.2, 0.2, 1) : 1;
    const gemiddelde = Math.cbrt((water / 100) * (temperatuur / 100) * (bescherming / 100)) * 100;
    const basis = 0.5 * gemiddelde + 0.5 * Math.min(water, temperatuur, bescherming);
    let leefbaarheid = gas ? 0 : Math.round(begrens(basis * ster.levensduur * zwaartefactor));
    if (leefbaarheid > 0 && grootMaan) leefbaarheid = Math.min(100, leefbaarheid + C.MAAN_BONUS);

    const ijsSmelt = s.ondergrond === 'ijs' && water > 50;
    let uitkomst;
    if (gas) uitkomst = 'gasbol';
    else if (index === 3 && graden > 300) uitkomst = 'broeikas';
    else if (graden > 100) uitkomst = 'verbrand';
    else if (graden < 0) uitkomst = 'bevroren';
    else if (index <= 1) uitkomst = 'verstikt';
    else if (ijsSmelt && leefbaarheid >= C.GRENZEN.bijna) uitkomst = 'oceaan';
    else if (leefbaarheid >= C.GRENZEN.leefbaar) uitkomst = 'leefbaar';
    else if (leefbaarheid >= C.GRENZEN.bijna) uitkomst = 'bijna';
    else uitkomst = 'moeilijk';

    const onmogelijk = [];
    if (gas && s.grootte < C.ONMOGELIJK.gasMinimum) onmogelijk.push('gasbol-klein');
    if (!gas && s.ondergrond === 'ijs' && graden > C.ONMOGELIJK.ijsMaximum) onmogelijk.push('ijs-te-heet');
    if (d < ster.straal * C.ZONNESTRAAL_AE * C.ONMOGELIJK.sterMarge) onmogelijk.push('in-de-ster');

    return {
      instellingen: s,
      ster,
      gas,
      index,
      atmosfeer,
      verloren: verlorenDoor !== null,
      verlorenDoor,
      schroei,
      albedo,
      graden,
      zwaartekracht,
      zone,
      inZone,
      afstand: d,
      seizoen: { swing, zomer: graden + swing / 2, winter: graden - swing / 2 },
      maanHelpt: grootMaan && s.ashelling >= 15 && !gas,
      meters: { water: Math.round(water), temperatuur: Math.round(temperatuur), bescherming: Math.round(bescherming) },
      leefbaarheid,
      uitkomst,
      ijsSmelt,
      onmogelijk,
    };
  };

  const beoordeel = (invoer) => {
    const s = { ...C.STANDAARD, ...invoer };
    const e = baanExcentriciteit(s.baan);
    const midden = bereken(s, { afstand: s.afstand });
    if (e === 0) return { ...midden, uitersten: null };
    const dichtbij = bereken(s, { afstand: s.afstand * (1 - e) });
    const veraf = bereken(s, { afstand: s.afstand * (1 + e) });
    const slechtste = [midden, dichtbij, veraf].reduce((a, b) => (b.leefbaarheid < a.leefbaarheid ? b : a));
    const onmogelijk = [...new Set([...midden.onmogelijk, ...dichtbij.onmogelijk, ...veraf.onmogelijk])];
    return { ...slechtste, onmogelijk, uitersten: { dichtbij, veraf } };
  };

  const baanAfstand = (a, e, fase) => {
    if (e === 0) return a;
    const M = fase * 2 * Math.PI;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 6; i += 1) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    return a * (1 - e * Math.cos(E));
  };

  return { bereken, beoordeel, baanAfstand, baanExcentriciteit, bewoonbareZone, temperatuurScore };
})();
