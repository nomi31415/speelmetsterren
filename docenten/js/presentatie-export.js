const PresentatieExport = (() => {
  const BIBLIOTHEKEN = ['https://cdnjs.cloudflare.com/ajax/libs/PptxGenJS/3.12.0/pptxgen.bundle.js', 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js', 'https://unpkg.com/pptxgenjs@3.12.0/dist/pptxgen.bundle.js'];
  const PX = 13.333 / 1920;
  const PT = 0.5;
  const LETTERS = { site: 'Calibri', arial: 'Arial', georgia: 'Georgia', courier: 'Courier New', hand: 'Segoe Print' };

  const laadScript = (adres) => new Promise((klaar, mislukt) => {
    const script = document.createElement('script');
    script.src = adres;
    script.crossOrigin = 'anonymous';
    script.onload = klaar;
    script.onerror = () => {
      script.remove();
      mislukt(new Error('bibliotheek'));
    };
    document.head.append(script);
  });

  const laadBibliotheek = async () => {
    if (window.PptxGenJS) return;
    for (const adres of BIBLIOTHEKEN) {
      try {
        await laadScript(adres);
        if (window.PptxGenJS) return;
      } catch (fout) {
        void fout;
      }
    }
    throw new Error('De PowerPoint-bibliotheek kon niet worden geladen. Controleer je internetverbinding of een adblocker.');
  };

  const kleurCode = (kleur, reserve) => (/^#[0-9a-f]{6}$/i.test(kleur || '') ? kleur.slice(1).toUpperCase() : reserve);

  const alsDataUrl = (blob) => new Promise((klaar, mislukt) => {
    const lezer = new FileReader();
    lezer.onload = () => klaar(lezer.result);
    lezer.onerror = () => mislukt(lezer.error);
    lezer.readAsDataURL(blob);
  });

  const haal = async (adres, cache, melding, naam) => {
    if (cache.has(adres)) return cache.get(adres);
    const belofte = (async () => {
      try {
        const antwoord = await fetch(adres, { mode: 'cors' });
        if (!antwoord.ok) return null;
        melding(`Bezig met ${naam}…`);
        return await alsDataUrl(await antwoord.blob());
      } catch (fout) {
        void fout;
        return null;
      }
    })();
    cache.set(adres, belofte);
    return belofte;
  };

  const absoluut = (pad, bron) => new URL(bron(pad), location.href).href;

  const snijBij = (gegevens, snij) => new Promise((klaar) => {
    if (!snij || !(snij.l || snij.t || snij.r || snij.b)) {
      klaar(gegevens);
      return;
    }
    const beeld = new Image();
    beeld.onload = () => {
      const links = Math.round(beeld.naturalWidth * (snij.l || 0));
      const boven = Math.round(beeld.naturalHeight * (snij.t || 0));
      const breed = Math.max(1, Math.round(beeld.naturalWidth * (1 - (snij.l || 0) - (snij.r || 0))));
      const hoog = Math.max(1, Math.round(beeld.naturalHeight * (1 - (snij.t || 0) - (snij.b || 0))));
      const vlak = document.createElement('canvas');
      vlak.width = breed;
      vlak.height = hoog;
      vlak.getContext('2d').drawImage(beeld, links, boven, breed, hoog, 0, 0, breed, hoog);
      klaar(vlak.toDataURL('image/png'));
    };
    beeld.onerror = () => klaar(gegevens);
    beeld.src = gegevens;
  });

  const inch = (waarde) => waarde * PX;
  const hex = (kleur, reserve = 'FFFFFF') => kleurCode(kleur, reserve);

  const wissels = (dia) => {
    const stappen = new Set([0]);
    dia.objecten.forEach((voorwerp) => {
      if (voorwerp.animatie && voorwerp.animatie.stap) stappen.add(voorwerp.animatie.stap);
      if (voorwerp.animatie && voorwerp.animatie.weg) stappen.add(voorwerp.animatie.weg);
    });
    return [...stappen].sort((eerste, tweede) => eerste - tweede);
  };

  const zichtbaarBij = (voorwerp, stap) => PresentatieModel.zichtbaarBij(voorwerp, stap);

  const spanKleur = (knoop, reserve) => {
    const gevonden = /color:\s*([^;]+)/i.exec(knoop.getAttribute('style') || '');
    if (!gevonden) return reserve;
    const waarde = gevonden[1].trim();
    if (/^#[0-9a-f]{6}$/i.test(waarde)) return waarde.slice(1).toUpperCase();
    const delen = waarde.match(/\d+/g);
    return delen && delen.length >= 3 ? delen.slice(0, 3).map((deel) => Number(deel).toString(16).padStart(2, '0')).join('').toUpperCase() : reserve;
  };

  const tekstRuns = (voorwerp, stap) => {
    const puntStappen = PresentatieModel.puntStappen(voorwerp);
    let teller = -1;
    const sjabloon = document.createElement('template');
    sjabloon.innerHTML = PresentatieModel.schoon(voorwerp.html);
    const uit = [];
    const loop = (knoop, stijl, opsomming) => {
      knoop.childNodes.forEach((kind) => {
        if (kind.nodeType === 3) {
          if (kind.nodeValue) uit.push({ text: voorwerp.hoofdletters === 'hoofd' ? kind.nodeValue.toUpperCase() : voorwerp.hoofdletters === 'klein' ? kind.nodeValue.toLowerCase() : kind.nodeValue, options: { ...stijl, ...(opsomming ? { bullet: { indent: 28 } } : {}) } });
          return;
        }
        const naam = kind.nodeName.toLowerCase();
        if (naam === 'br') {
          uit.push({ text: '', options: { breakLine: true } });
        } else if (naam === 'ul') {
          loop(kind, stijl, true);
        } else if (naam === 'li') {
          teller += 1;
          if (puntStappen && puntStappen[teller] > stap) return;
          const eerder = uit.length;
          loop(kind, stijl, true);
          if (uit.length > eerder) uit[uit.length - 1].options = { ...uit[uit.length - 1].options, breakLine: true };
          else uit.push({ text: ' ', options: { ...stijl, bullet: { indent: 28 }, breakLine: true } });
        } else if (naam === 'b') {
          loop(kind, { ...stijl, bold: true }, opsomming);
        } else if (naam === 'i') {
          loop(kind, { ...stijl, italic: true }, opsomming);
        } else if (naam === 'u') {
          loop(kind, { ...stijl, underline: { style: 'sng' } }, opsomming);
        } else if (naam === 'sup') {
          loop(kind, { ...stijl, superscript: true }, opsomming);
        } else if (naam === 'sub') {
          loop(kind, { ...stijl, subscript: true }, opsomming);
        } else if (naam === 'a') {
          loop(kind, { ...stijl, hyperlink: { url: kind.getAttribute('href') }, color: '6FB5FF', underline: { style: 'sng' } }, opsomming);
        } else if (naam === 'span') {
          const markering = /background-color:\s*(#[0-9a-f]{6})/i.exec(kind.getAttribute('style') || '');
          loop(kind, { ...stijl, color: spanKleur(kind, stijl.color), ...(markering ? { highlight: markering[1].slice(1).toUpperCase() } : {}) }, opsomming);
        } else {
          loop(kind, stijl, opsomming);
        }
      });
    };
    loop(sjabloon.content, { fontFace: LETTERS[voorwerp.font] || LETTERS.site, fontSize: Math.max(8, Math.round((voorwerp.grootte || 56) * PT)), color: hex(voorwerp.kleur), bold: Boolean(voorwerp.vet) }, false);
    return uit;
  };

  const positie = (voorwerp) => ({ x: inch(voorwerp.x), y: inch(voorwerp.y), w: inch(voorwerp.w), h: inch(voorwerp.h), ...(voorwerp.rot ? { rotate: voorwerp.rot < 0 ? voorwerp.rot + 360 : voorwerp.rot } : {}) });

  const maak = async (les, doel, bron, melding = () => {}) => {
    const totaal = Array.isArray(doel);
    const lijst = totaal ? doel : [doel];
    melding('Bezig met voorbereiden…');
    await laadBibliotheek();
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = totaal ? `Les ${les.les}: ${les.titel}` : `${doel.titel} – ${les.titel}`;
    pptx.author = 'Speel met Sterren';
    pptx.company = 'Speel met Sterren';
    const cache = new Map();
    let huidige = lijst[0];

    const zetVoorwerpVeilig = async (blad, voorwerp, stap) => {
      try {
        await zetVoorwerp(blad, voorwerp, stap);
      } catch (fout) {
        console.error(fout);
        blad.addText('Dit onderdeel kon niet worden omgezet.', { ...positie(voorwerp), fontFace: LETTERS.site, fontSize: 16, color: 'C9D4FF', italic: true });
      }
    };

    const zetVoorwerp = async (blad, voorwerp, stap) => {
      const plek = positie(voorwerp);
      if (voorwerp.type === 'tekst') {
        const uitlijning = voorwerp.uitlijn === 'midden' ? 'center' : voorwerp.uitlijn === 'rechts' ? 'right' : 'left';
        const vertikaal = voorwerp.verticaal === 'midden' ? 'middle' : voorwerp.verticaal === 'onder' ? 'bottom' : 'top';
        const runs = tekstRuns(voorwerp, Infinity);
        blad.addText(runs.length ? runs : [{ text: ' ' }], { ...plek, align: uitlijning, valign: vertikaal, margin: 0, paraSpaceAfter: voorwerp.opsomming ? 8 : 0, lineSpacingMultiple: Math.round(((voorwerp.regelafstand || 1.25) / 1.2) * 100) / 100, fit: 'shrink' });
      } else if (voorwerp.type === 'vorm') {
        const vulling = { color: hex(voorwerp.vulling, 'FFC94D'), transparency: Math.round((1 - (voorwerp.dekking === undefined ? 1 : voorwerp.dekking)) * 100) };
        const lijn = voorwerp.randdikte && voorwerp.rand ? { color: hex(voorwerp.rand), width: voorwerp.randdikte * PT } : { type: 'none' };
        if (voorwerp.vorm === 'cirkel') blad.addShape(pptx.ShapeType.ellipse, { ...plek, fill: vulling, line: lijn });
        else if (voorwerp.vorm === 'pijl') blad.addShape(pptx.ShapeType.rightArrow, { ...plek, fill: vulling, line: lijn });
        else if (voorwerp.vorm === 'lijn') blad.addShape(pptx.ShapeType.line, { ...plek, h: 0, line: { color: hex(voorwerp.vulling, 'FFC94D'), width: (voorwerp.randdikte || 10) * PT } });
        else blad.addShape(voorwerp.afronding ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, { ...plek, fill: vulling, line: lijn, ...(voorwerp.afronding ? { rectRadius: Math.min(inch(voorwerp.afronding), plek.h / 2) } : {}) });
      } else if (voorwerp.type === 'tabel') {
        const lijnKleur = hex(voorwerp.lijnkleur, 'C5CBF6');
        const ontwerp = PresentatieModel.TABEL;
        const kaart = ontwerp.kaart(voorwerp);
        const stijl = voorwerp.stijl || 'standaard';
        const vlak = (kleur, doorzicht) => ({ color: kleur, transparency: doorzicht });
        const rijen = voorwerp.rijen.map((rij, rijNr) => rij.flatMap((tekst, kolomNr) => {
          const plek = kaart[rijNr][kolomNr];
          if (plek.verborgen) return [];
          const eigen = ontwerp.cel(voorwerp, rijNr, kolomNr);
          const isKop = voorwerp.kop && rijNr === 0;
          let vulling;
          if (eigen.vul) vulling = vlak(hex(eigen.vul), 0);
          else if (isKop) vulling = vlak(stijl === 'vlakken' ? 'FFFFFF' : lijnKleur, stijl === 'vlakken' ? 76 : 70);
          else if (voorwerp.strepen && rijNr % 2 === 1) vulling = vlak('FFFFFF', 92);
          else if (stijl === 'vlakken') vulling = vlak('FFFFFF', 90);
          return [{
            text: tekst,
            options: {
              bold: isKop || Boolean(voorwerp.eersteKolom && kolomNr === 0),
              fill: vulling,
              align: eigen.uitl === 'midden' ? 'center' : eigen.uitl === 'rechts' ? 'right' : 'left',
              valign: eigen.vert === 'midden' ? 'middle' : eigen.vert === 'onder' ? 'bottom' : 'top',
              ...(plek.b > 1 ? { colspan: plek.b } : {}),
              ...(plek.h > 1 ? { rowspan: plek.h } : {}),
            },
          }];
        }));
        const lijn = { type: 'solid', color: lijnKleur, pt: 2 };
        const geen = { type: 'none' };
        const rand = stijl === 'zonder' || stijl === 'vlakken' ? geen : lijn;
        blad.addTable(rijen, { x: plek.x, y: plek.y, w: plek.w, fontFace: LETTERS[voorwerp.font] || LETTERS.site, fontSize: Math.round((voorwerp.grootte || 40) * PT), color: hex(voorwerp.kleur), border: stijl === 'horizontaal' ? [lijn, geen, lijn, geen] : rand, valign: 'top' });
      } else if (voorwerp.type === 'grafiek') {
        const reeks = (voorwerp.reeks || []).filter((rij) => Number.isFinite(Number(rij.waarde)));
        if (!reeks.length) {
          blad.addText('Deze grafiek heeft nog geen gegevens.', { ...plek, fontFace: LETTERS.site, fontSize: 16, color: 'C9D4FF', align: 'center', valign: 'middle' });
        } else {
          const soort = voorwerp.soort === 'taart' ? pptx.charts.PIE : voorwerp.soort === 'lijn' ? pptx.charts.LINE : pptx.charts.BAR;
          const tekstKleur = hex(voorwerp.kleur);
          blad.addChart(soort, [{ name: voorwerp.titel || 'Waarde', labels: reeks.map((rij) => String(rij.naam)), values: reeks.map((rij) => Number(rij.waarde)) }], {
            ...plek,
            showTitle: Boolean(voorwerp.titel),
            title: voorwerp.titel || '',
            titleColor: tekstKleur,
            titleFontFace: LETTERS[voorwerp.font] || LETTERS.site,
            titleFontSize: Math.round((voorwerp.grootte || 32) * 1.15 * PT),
            chartColors: ['FFC94D', '5FE0B8', 'C9A8FF', '7FB2FF', 'FF8F8F', 'F5A25D', 'E6E6E6', '8FD3FF'].slice(0, soort === pptx.charts.PIE ? reeks.length : soort === pptx.charts.LINE ? 1 : reeks.length),
            ...(soort === pptx.charts.BAR ? { barDir: 'col', chartColorsOpacity: 100 } : {}),
            ...(soort === pptx.charts.PIE ? { showPercent: true, showLegend: true, legendPos: 'r', legendColor: tekstKleur, dataLabelColor: '12184F' } : { showValue: true, dataLabelColor: tekstKleur, catAxisLabelColor: tekstKleur, valAxisLabelColor: tekstKleur, valGridLine: { color: '6E79B8', size: 0.5 }, showLegend: false }),
            dataLabelFontSize: Math.max(8, Math.round((voorwerp.grootte || 32) * 0.85 * PT)),
            catAxisLabelFontSize: Math.max(8, Math.round((voorwerp.grootte || 32) * 0.85 * PT)),
            valAxisLabelFontSize: Math.max(8, Math.round((voorwerp.grootte || 32) * 0.8 * PT)),
          });
        }
      } else if (voorwerp.type === 'knop') {
        blad.addText(voorwerp.tekst, { ...plek, shape: pptx.ShapeType.roundRect, rectRadius: 0.3, fill: { color: hex(voorwerp.vulling, 'FFC94D') }, color: hex(voorwerp.kleur, '1B1445'), fontFace: LETTERS.site, fontSize: Math.round((voorwerp.grootte || 44) * PT), bold: true, align: 'center', valign: 'middle', ...(voorwerp.href ? { hyperlink: { url: voorwerp.href } } : {}) });
      } else if (voorwerp.type === 'simulatie') {
        const adres = new URL(`../${voorwerp.pad}`, location.href).href;
        blad.addText('Open de simulatie op de website', { ...plek, shape: pptx.ShapeType.roundRect, rectRadius: 0.3, fill: { color: 'FFC94D' }, color: '1B1445', fontFace: LETTERS.site, fontSize: 24, bold: true, align: 'center', valign: 'middle', hyperlink: { url: adres, tooltip: huidige.titel } });
      } else if (voorwerp.type === 'beeld' || voorwerp.type === 'film') {
        const gegevens = await haal(absoluut(voorwerp.src, bron), cache, melding, voorwerp.type === 'film' ? 'filmpje' : 'beeld');
        if (!gegevens) {
          blad.addText(`Dit ${voorwerp.type === 'film' ? 'filmpje' : 'beeld'} kon niet worden geladen.`, { ...plek, fontFace: LETTERS.site, fontSize: 16, color: 'C9D4FF', align: 'center', valign: 'middle' });
        } else if (voorwerp.type === 'film') {
          const omslag = voorwerp.poster ? await haal(absoluut(voorwerp.poster, bron), cache, melding, 'omslag') : null;
          blad.addMedia({ type: 'video', data: gegevens, cover: omslag || undefined, ...plek });
        } else {
          const bron = await snijBij(gegevens, voorwerp.snij);
          const transparantie = voorwerp.dekking !== undefined && voorwerp.dekking < 1 ? Math.round((1 - voorwerp.dekking) * 100) : 0;
          blad.addImage({ data: bron, ...plek, ...(transparantie ? { transparency: transparantie } : {}), sizing: { type: voorwerp.snij ? 'stretch' : voorwerp.passen === 'vullen' ? 'cover' : 'contain', w: plek.w, h: plek.h } });
        }
      }
    };

    for (const aflevering of lijst) {
      huidige = aflevering;
      const achtergrond = kleurCode(aflevering.kleur && aflevering.kleur[1], '12184F');
      for (const dia of aflevering.dias) {
        const stappen = wissels(dia);
        let laatste = '';
        for (const stap of stappen) {
          const zichtbaar = dia.objecten.filter((voorwerp) => voorwerp.type !== 'timer' && zichtbaarBij(voorwerp, stap));
          const handtekening = zichtbaar.map((voorwerp) => `${voorwerp.id}:${(PresentatieModel.puntStappen(voorwerp) || []).filter((punt) => punt <= stap).length}`).join('|');
          if (stap > 0 && handtekening === laatste) continue;
          laatste = handtekening;
          const blad = pptx.addSlide();
          blad.background = { color: achtergrond };
          if (dia.verborgen) blad.hidden = true;
          if (dia.notitie) blad.addNotes(dia.notitie);
          for (const voorwerp of zichtbaar) await zetVoorwerpVeilig(blad, voorwerp, stap);
          const rand = PresentatieModel.kopVoet(aflevering, aflevering.dias.indexOf(dia));
          const randTekst = { fontFace: LETTERS.site, fontSize: 14, color: 'C5CBF6', margin: 0, valign: 'middle' };
          if (rand.kop) blad.addText(rand.kop, { x: 0.4, y: 0.1, w: 9, h: 0.35, ...randTekst });
          if (rand.voet) blad.addText(rand.voet, { x: 0.4, y: 7.05, w: 9, h: 0.35, ...randTekst });
          if (rand.nummer) blad.addText(rand.nummer, { x: 12.2, y: 7.05, w: 0.75, h: 0.35, align: 'right', ...randTekst });
        }
      }
    }

    melding('Bezig met samenstellen…');
    const naam = (totaal ? `les-${les.les}-${les.titel}` : `${doel.titel}`).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'presentatie';
    const blob = await pptx.write({ outputType: 'blob' });
    return { blob, naam: `speel-met-sterren-${naam}.pptx` };
  };

  return { maak };
})();
