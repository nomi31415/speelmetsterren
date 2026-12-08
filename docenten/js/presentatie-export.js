const PresentatieExport = (() => {
  const BIBLIOTHEEK = 'https://cdnjs.cloudflare.com/ajax/libs/PptxGenJS/3.12.0/pptxgen.bundle.js';
  const BREED = 13.33;
  const HOOG = 7.5;
  const MARGE = 0.6;
  const LETTER = 'Calibri';
  const WIT = 'FFFFFF';
  const LICHT = 'C9D4FF';

  const laadBibliotheek = () => {
    if (window.PptxGenJS) return Promise.resolve();
    return new Promise((klaar, mislukt) => {
      const script = document.createElement('script');
      script.src = BIBLIOTHEEK;
      script.crossOrigin = 'anonymous';
      script.onload = klaar;
      script.onerror = () => mislukt(new Error('bibliotheek'));
      document.head.append(script);
    });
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

  const vakken = (aantal, x, y, b, h, tussen = 0.25) => {
    const kolommen = aantal <= 1 ? 1 : aantal <= 4 ? 2 : 3;
    const rijen = Math.ceil(aantal / kolommen);
    const vakB = (b - tussen * (kolommen - 1)) / kolommen;
    const vakH = (h - tussen * (rijen - 1)) / rijen;
    return Array.from({ length: aantal }, (_, positie) => ({
      x: x + (positie % kolommen) * (vakB + tussen),
      y: y + Math.floor(positie / kolommen) * (vakH + tussen),
      w: vakB,
      h: vakH,
    }));
  };

  const maak = async (les, aflevering, bron, melding = () => {}) => {
    melding('Bezig met voorbereiden…');
    await laadBibliotheek();
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = `${aflevering.titel} – ${les.titel}`;
    pptx.author = 'Speel met Sterren';
    pptx.company = 'Speel met Sterren';
    const achtergrond = kleurCode(aflevering.kleur && aflevering.kleur[1], '12184F');
    const accent = kleurCode(aflevering.kleur && aflevering.kleur[0], '3B2A8F');
    const cache = new Map();

    const nieuweDia = (dia, titelTekst = dia.titel) => {
      const blad = pptx.addSlide();
      blad.background = { color: achtergrond };
      blad.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: BREED, h: 0.14, fill: { color: accent }, line: { color: accent } });
      if (titelTekst) blad.addText(titelTekst, { x: MARGE, y: 0.35, w: BREED - 2 * MARGE, h: 0.9, fontFace: LETTER, fontSize: 34, bold: true, color: WIT, fit: 'shrink', valign: 'middle' });
      if (dia.notitie) blad.addNotes(dia.notitie);
      return blad;
    };

    const onder = (blad, tekst, y = 1.2) => {
      if (tekst) blad.addText(tekst, { x: MARGE, y, w: BREED - 2 * MARGE, h: 0.6, fontFace: LETTER, fontSize: 20, color: LICHT, fit: 'shrink', valign: 'middle' });
    };

    const opsomming = (blad, punten, x, y, b, h) => {
      if (!punten || !punten.length) return;
      blad.addText(
        punten.map((punt) => ({ text: punt, options: { bullet: { indent: 24 }, breakLine: true, paraSpaceAfter: 10 } })),
        { x, y, w: b, h, fontFace: LETTER, fontSize: 24, color: WIT, valign: 'top', fit: 'shrink' },
      );
    };

    const plaatsMedia = async (blad, dia, x, y, b, h) => {
      const delen = [];
      if (dia.video) delen.push({ soort: 'film', item: dia.video });
      (dia.beelden || []).forEach((beeld) => delen.push({ soort: 'beeld', item: beeld }));
      const plekken = vakken(delen.length, x, y, b, h);
      for (let positie = 0; positie < delen.length; positie += 1) {
        const { soort, item } = delen[positie];
        const plek = plekken[positie];
        const gegevens = await haal(absoluut(item.src, bron), cache, melding, soort === 'film' ? 'filmpje' : 'beeld');
        if (!gegevens) {
          blad.addText(`Dit ${soort === 'film' ? 'filmpje' : 'beeld'} kon niet worden geladen.`, { ...plek, fontFace: LETTER, fontSize: 16, color: LICHT, align: 'center', valign: 'middle' });
        } else if (soort === 'film') {
          const omslag = item.poster ? await haal(absoluut(item.poster, bron), cache, melding, 'omslag') : null;
          const breedte = Math.min(plek.w, plek.h * (16 / 9));
          const hoogte = breedte * (9 / 16);
          blad.addMedia({ type: 'video', data: gegevens, cover: omslag || undefined, x: plek.x + (plek.w - breedte) / 2, y: plek.y + (plek.h - hoogte) / 2, w: breedte, h: hoogte });
        } else {
          blad.addImage({ data: gegevens, x: plek.x, y: plek.y, w: plek.w, h: plek.h - (item.onderschrift ? 0.4 : 0), sizing: { type: 'contain', w: plek.w, h: plek.h - (item.onderschrift ? 0.4 : 0) } });
          if (item.onderschrift) blad.addText(item.onderschrift, { x: plek.x, y: plek.y + plek.h - 0.4, w: plek.w, h: 0.4, fontFace: LETTER, fontSize: 14, color: LICHT, align: 'center', fit: 'shrink' });
        }
      }
    };

    const feitenRaster = (blad, feiten, y, h) => {
      const plekken = vakken(feiten.length, MARGE, y, BREED - 2 * MARGE, h);
      feiten.forEach((feit, positie) => {
        const plek = plekken[positie];
        blad.addShape(pptx.ShapeType.roundRect, { ...plek, fill: { color: accent, transparency: 35 }, line: { color: accent }, rectRadius: 0.15 });
        blad.addText(feit.label, { x: plek.x + 0.15, y: plek.y + 0.1, w: plek.w - 0.3, h: plek.h * 0.35, fontFace: LETTER, fontSize: 16, color: LICHT, fit: 'shrink', valign: 'middle' });
        blad.addText(feit.waarde, { x: plek.x + 0.15, y: plek.y + plek.h * 0.4, w: plek.w - 0.3, h: plek.h * 0.5, fontFace: LETTER, fontSize: 28, bold: true, color: WIT, fit: 'shrink', valign: 'middle' });
      });
    };

    for (const dia of aflevering.dias) {
      const kant = dia.opmaak && dia.opmaak.kant === 'links' ? 'links' : 'rechts';
      if (dia.type === 'titel') {
        const blad = nieuweDia(dia, '');
        blad.addText(dia.symbool || '⭐', { x: 0, y: 1.2, w: BREED, h: 1.6, fontSize: 80, align: 'center' });
        blad.addText(dia.titel, { x: MARGE, y: 3, w: BREED - 2 * MARGE, h: 1.3, fontFace: LETTER, fontSize: 48, bold: true, color: WIT, align: 'center', fit: 'shrink' });
        if (dia.ondertitel) blad.addText(dia.ondertitel, { x: MARGE, y: 4.4, w: BREED - 2 * MARGE, h: 0.9, fontFace: LETTER, fontSize: 24, color: LICHT, align: 'center', fit: 'shrink' });
      } else if (dia.type === 'opdracht') {
        const blad = nieuweDia(dia, 'Opdracht');
        blad.addText(dia.tekst, { x: MARGE + 0.4, y: 1.8, w: BREED - 2 * MARGE - 0.8, h: 3.2, fontFace: LETTER, fontSize: 44, bold: true, color: WIT, align: 'center', valign: 'middle', fit: 'shrink' });
        onder(blad, dia.ondertitel, 5.3);
      } else if (dia.type === 'vraag') {
        const vraag = nieuweDia(dia, dia.titel);
        vraag.addText(dia.vraag, { x: MARGE + 0.4, y: 1.8, w: BREED - 2 * MARGE - 0.8, h: 3.6, fontFace: LETTER, fontSize: 44, bold: true, color: WIT, align: 'center', valign: 'middle', fit: 'shrink' });
        const antwoord = nieuweDia(dia, 'Het antwoord');
        antwoord.addText(dia.antwoord, { x: MARGE + 0.4, y: 1.8, w: BREED - 2 * MARGE - 0.8, h: 3.6, fontFace: LETTER, fontSize: 40, color: WIT, align: 'center', valign: 'middle', fit: 'shrink' });
      } else if (dia.type === 'feiten') {
        const blad = nieuweDia(dia);
        feitenRaster(blad, dia.feiten, 1.6, HOOG - 2.4);
      } else if (dia.type === 'planeet') {
        const blad = nieuweDia(dia, `${dia.titel} · ${dia.soort}`);
        blad.addShape(pptx.ShapeType.ellipse, { x: MARGE, y: 2, w: 3.6, h: 3.6, fill: { color: kleurCode(dia.kleur && dia.kleur[0], 'B0B0B0') }, line: { color: kleurCode(dia.kleur && dia.kleur[1], '606060'), width: 3 } });
        onder(blad, dia.uiterlijk);
        const plekken = vakken(dia.feiten.length, 4.8, 2, BREED - 4.8 - MARGE, HOOG - 2.8);
        dia.feiten.forEach((feit, positie) => {
          const plek = plekken[positie];
          blad.addShape(pptx.ShapeType.roundRect, { ...plek, fill: { color: accent, transparency: 35 }, line: { color: accent }, rectRadius: 0.12 });
          blad.addText([{ text: feit.label, options: { fontSize: 14, color: LICHT, breakLine: true } }, { text: feit.waarde, options: { fontSize: 22, bold: true, color: WIT } }], { x: plek.x + 0.1, y: plek.y, w: plek.w - 0.2, h: plek.h, fontFace: LETTER, valign: 'middle', fit: 'shrink' });
        });
      } else if (dia.type === 'twee') {
        const blad = nieuweDia(dia);
        [dia.links, dia.rechts].forEach((kolom, positie) => {
          const x = MARGE + positie * ((BREED - 2 * MARGE) / 2 + 0.15);
          const b = (BREED - 2 * MARGE) / 2 - 0.15;
          blad.addText(kolom.kop, { x, y: 1.5, w: b, h: 0.7, fontFace: LETTER, fontSize: 28, bold: true, color: LICHT, fit: 'shrink' });
          opsomming(blad, kolom.tekst, x, 2.3, b, HOOG - 3);
        });
      } else if (dia.type === 'kaarten') {
        const blad = nieuweDia(dia);
        const plekken = vakken(dia.kaarten.length, MARGE, 1.8, BREED - 2 * MARGE, 4.5, 0.3);
        dia.kaarten.forEach((kaart, positie) => {
          const plek = plekken[positie];
          blad.addShape(pptx.ShapeType.roundRect, { ...plek, fill: { color: kleurCode(kaart.kleur, accent), transparency: 25 }, line: { color: kleurCode(kaart.kleur, accent) }, rectRadius: 0.15 });
          blad.addText(kaart.symbool, { x: plek.x, y: plek.y + 0.15, w: plek.w, h: 0.9, fontSize: 40, align: 'center' });
          blad.addText(kaart.soort, { x: plek.x + 0.1, y: plek.y + 1.1, w: plek.w - 0.2, h: 0.6, fontFace: LETTER, fontSize: 24, bold: true, color: WIT, align: 'center', fit: 'shrink' });
          blad.addText(kaart.vraag, { x: plek.x + 0.2, y: plek.y + 1.8, w: plek.w - 0.4, h: plek.h - 2, fontFace: LETTER, fontSize: 18, color: WIT, align: 'center', valign: 'top', fit: 'shrink' });
        });
      } else if (dia.type === 'simulatie') {
        const blad = nieuweDia(dia, `Live simulatie: ${dia.titel}`);
        onder(blad, dia.ondertitel);
        const adres = new URL(`../${dia.pad}`, location.href).href;
        blad.addText('Open de simulatie op de website', { x: MARGE, y: 3, w: BREED - 2 * MARGE, h: 1, fontFace: LETTER, fontSize: 32, bold: true, color: WIT, align: 'center', hyperlink: { url: adres, tooltip: dia.titel } });
      } else if (dia.type === 'reeks') {
        const eerste = nieuweDia(dia);
        onder(eerste, dia.ondertitel);
        if (dia.link) eerste.addText(`${dia.link.tekst} ↗`, { x: MARGE, y: 3, w: BREED - 2 * MARGE, h: 1, fontFace: LETTER, fontSize: 32, bold: true, color: WIT, align: 'center', hyperlink: { url: dia.link.url } });
        for (const beeld of dia.beelden) {
          const blad = nieuweDia(dia);
          await plaatsMedia(blad, { beelden: [beeld] }, MARGE, 1.4, BREED - 2 * MARGE, HOOG - 1.9);
        }
      } else if (dia.type === 'media') {
        const heeftTekst = Boolean(dia.punten && dia.punten.length);
        const blad = nieuweDia(dia);
        if (heeftTekst) {
          const tekstB = 5;
          const mediaB = BREED - 2 * MARGE - tekstB - 0.4;
          const tekstX = kant === 'links' ? BREED - MARGE - tekstB : MARGE;
          const mediaX = kant === 'links' ? MARGE : MARGE + tekstB + 0.4;
          onder(blad, dia.ondertitel);
          opsomming(blad, dia.punten, tekstX, 1.9, tekstB, HOOG - 2.5);
          await plaatsMedia(blad, dia, mediaX, 1.4, mediaB, HOOG - 1.9);
        } else {
          await plaatsMedia(blad, dia, MARGE, 1.4, BREED - 2 * MARGE, HOOG - 1.9);
        }
      } else {
        const blad = nieuweDia(dia);
        onder(blad, dia.ondertitel);
        opsomming(blad, dia.punten, MARGE, dia.ondertitel ? 1.9 : 1.5, BREED - 2 * MARGE, HOOG - 2.5);
      }
    }

    melding('Bezig met samenstellen…');
    const naam = `${aflevering.titel}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'presentatie';
    await pptx.writeFile({ fileName: `speel-met-sterren-${naam}.pptx` });
  };

  return { maak };
})();
