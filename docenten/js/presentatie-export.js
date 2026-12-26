const PresentatieExport = (() => {
  const BIBLIOTHEEK = 'https://cdnjs.cloudflare.com/ajax/libs/PptxGenJS/3.12.0/pptxgen.bundle.js';
  const PX = 13.333 / 1920;
  const PT = 0.5;
  const LETTERS = { site: 'Calibri', arial: 'Arial', georgia: 'Georgia', courier: 'Courier New', hand: 'Segoe Print' };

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
          if (kind.nodeValue) uit.push({ text: kind.nodeValue, options: { ...stijl, ...(opsomming ? { bullet: { indent: 28 } } : {}) } });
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
        } else if (naam === 'span') {
          loop(kind, { ...stijl, color: spanKleur(kind, stijl.color) }, opsomming);
        } else {
          loop(kind, stijl, opsomming);
        }
      });
    };
    loop(sjabloon.content, { fontFace: LETTERS[voorwerp.font] || LETTERS.site, fontSize: Math.max(8, Math.round((voorwerp.grootte || 56) * PT)), color: hex(voorwerp.kleur), bold: Boolean(voorwerp.vet) }, false);
    return uit;
  };

  const positie = (voorwerp) => ({ x: inch(voorwerp.x), y: inch(voorwerp.y), w: inch(voorwerp.w), h: inch(voorwerp.h), ...(voorwerp.rot ? { rotate: voorwerp.rot < 0 ? voorwerp.rot + 360 : voorwerp.rot } : {}) });

  const maak = async (les, aflevering, bron, melding = () => {}) => {
    melding('Bezig met voorbereiden…');
    await laadBibliotheek();
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = `${aflevering.titel} – ${les.titel}`;
    pptx.author = 'Speel met Sterren';
    pptx.company = 'Speel met Sterren';
    const achtergrond = kleurCode(aflevering.kleur && aflevering.kleur[1], '12184F');
    const cache = new Map();

    const zetVoorwerp = async (blad, voorwerp, stap) => {
      const plek = positie(voorwerp);
      if (voorwerp.type === 'tekst') {
        const uitlijning = voorwerp.uitlijn === 'midden' ? 'center' : voorwerp.uitlijn === 'rechts' ? 'right' : 'left';
        const vertikaal = voorwerp.verticaal === 'midden' ? 'middle' : voorwerp.verticaal === 'onder' ? 'bottom' : 'top';
        const runs = tekstRuns(voorwerp, Infinity);
        blad.addText(runs.length ? runs : [{ text: ' ' }], { ...plek, align: uitlijning, valign: vertikaal, margin: 0, paraSpaceAfter: voorwerp.opsomming ? 8 : 0, fit: 'shrink' });
      } else if (voorwerp.type === 'vorm') {
        const vulling = { color: hex(voorwerp.vulling, 'FFC94D'), transparency: Math.round((1 - (voorwerp.dekking === undefined ? 1 : voorwerp.dekking)) * 100) };
        const lijn = voorwerp.randdikte && voorwerp.rand ? { color: hex(voorwerp.rand), width: voorwerp.randdikte * PT } : { type: 'none' };
        if (voorwerp.vorm === 'cirkel') blad.addShape(pptx.ShapeType.ellipse, { ...plek, fill: vulling, line: lijn });
        else if (voorwerp.vorm === 'pijl') blad.addShape(pptx.ShapeType.rightArrow, { ...plek, fill: vulling, line: lijn });
        else if (voorwerp.vorm === 'lijn') blad.addShape(pptx.ShapeType.line, { ...plek, h: 0, line: { color: hex(voorwerp.vulling, 'FFC94D'), width: (voorwerp.randdikte || 10) * PT } });
        else blad.addShape(voorwerp.afronding ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, { ...plek, fill: vulling, line: lijn, ...(voorwerp.afronding ? { rectRadius: Math.min(inch(voorwerp.afronding), plek.h / 2) } : {}) });
      } else if (voorwerp.type === 'tabel') {
        const lijnKleur = hex(voorwerp.lijnkleur, 'C5CBF6');
        const rijen = voorwerp.rijen.map((rij, rijNr) => rij.map((tekst) => ({ text: tekst, options: { bold: voorwerp.kop && rijNr === 0, fill: voorwerp.kop && rijNr === 0 ? { color: lijnKleur, transparency: 70 } : undefined } })));
        blad.addTable(rijen, { x: plek.x, y: plek.y, w: plek.w, fontFace: LETTERS[voorwerp.font] || LETTERS.site, fontSize: Math.round((voorwerp.grootte || 40) * PT), color: hex(voorwerp.kleur), border: { type: 'solid', color: lijnKleur, pt: 2 }, valign: 'top' });
      } else if (voorwerp.type === 'knop') {
        blad.addText(voorwerp.tekst, { ...plek, shape: pptx.ShapeType.roundRect, rectRadius: 0.3, fill: { color: hex(voorwerp.vulling, 'FFC94D') }, color: hex(voorwerp.kleur, '1B1445'), fontFace: LETTERS.site, fontSize: Math.round((voorwerp.grootte || 44) * PT), bold: true, align: 'center', valign: 'middle', ...(voorwerp.href ? { hyperlink: { url: voorwerp.href } } : {}) });
      } else if (voorwerp.type === 'simulatie') {
        const adres = new URL(`../${voorwerp.pad}`, location.href).href;
        blad.addText('Open de simulatie op de website', { ...plek, shape: pptx.ShapeType.roundRect, rectRadius: 0.3, fill: { color: 'FFC94D' }, color: '1B1445', fontFace: LETTERS.site, fontSize: 24, bold: true, align: 'center', valign: 'middle', hyperlink: { url: adres, tooltip: aflevering.titel } });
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
        for (const voorwerp of zichtbaar) await zetVoorwerp(blad, voorwerp, stap);
      }
    }

    melding('Bezig met samenstellen…');
    const naam = `${aflevering.titel}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'presentatie';
    await pptx.writeFile({ fileName: `speel-met-sterren-${naam}.pptx` });
  };

  return { maak };
})();
