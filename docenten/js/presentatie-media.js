const PresentatieMedia = (() => {
  const maak = (tag, props, ...kinderen) => el(tag, props, ...kinderen.filter((kind) => kind !== null && kind !== undefined && kind !== false));
  const BUCKET = 'presentatie-media';
  const MAX_FILM = 20 * 1024 * 1024;
  const api = () => Presentatie;

  const verklein = (bestand) =>
    new Promise((klaar, mislukt) => {
      if (/gif|svg/.test(bestand.type)) {
        klaar({ blob: bestand, type: bestand.type, ext: bestand.type.includes('gif') ? 'gif' : 'svg' });
        return;
      }
      const url = URL.createObjectURL(bestand);
      const afbeelding = new Image();
      afbeelding.onload = () => {
        const schaal = Math.min(1, 1920 / Math.max(afbeelding.naturalWidth, afbeelding.naturalHeight));
        const vlak = document.createElement('canvas');
        vlak.width = Math.round(afbeelding.naturalWidth * schaal);
        vlak.height = Math.round(afbeelding.naturalHeight * schaal);
        const tekenaar = vlak.getContext('2d');
        tekenaar.fillStyle = '#000';
        tekenaar.fillRect(0, 0, vlak.width, vlak.height);
        tekenaar.drawImage(afbeelding, 0, 0, vlak.width, vlak.height);
        URL.revokeObjectURL(url);
        vlak.toBlob((blob) => (blob ? klaar({ blob, type: 'image/jpeg', ext: 'jpg' }) : mislukt(new Error('verkleinen'))), 'image/jpeg', 0.85);
      };
      afbeelding.onerror = () => {
        URL.revokeObjectURL(url);
        mislukt(new Error('lezen'));
      };
      afbeelding.src = url;
    });

  const veiligeNaam = (naam) => naam.toLowerCase().replace(/\.[^.]+$/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'bestand';

  const uploadBestand = async (bestand, soort) => {
    const gebruiker = api().gebruiker();
    if (!gebruiker) throw new Error('Niet ingelogd.');
    let blob = bestand;
    let type = bestand.type;
    let ext;
    if (soort === 'film') {
      if (bestand.type !== 'video/mp4') throw new Error('Kies een mp4-filmpje.');
      if (bestand.size > MAX_FILM) throw new Error('Dit filmpje is groter dan 20 MB. Maak het eerst kleiner.');
      ext = 'mp4';
    } else {
      if (!bestand.type.startsWith('image/')) throw new Error('Kies een afbeelding (jpg, png, webp of gif).');
      const klein = await verklein(bestand);
      ({ blob, type, ext } = klein);
    }
    const pad = `${gebruiker}/${Date.now().toString(36)}-${veiligeNaam(bestand.name)}.${ext}`;
    const { error } = await db.storage.from(BUCKET).upload(pad, blob, { contentType: type, cacheControl: '31536000', upsert: false });
    if (error) throw new Error('Uploaden lukt niet. Is het opslagscript in Supabase uitgevoerd?');
    return db.storage.from(BUCKET).getPublicUrl(pad).data.publicUrl;
  };

  const gebruikteBronnen = (soort) => {
    const bronnen = new Set();
    api().gegevens().forEach((les) => les.afleveringen.forEach((aflevering) => aflevering.dias.forEach((item) => (item.objecten || []).forEach((voorwerp) => {
      if (soort === 'beeld' && voorwerp.type === 'beeld') bronnen.add(voorwerp.src);
      if (soort === 'beeld' && voorwerp.type === 'film' && voorwerp.poster) bronnen.add(voorwerp.poster);
      if (soort === 'film' && voorwerp.type === 'film') bronnen.add(voorwerp.src);
    }))));
    return [...bronnen].filter(Boolean);
  };

  const kies = (soort, bijKeuze) => {
    const scherm = maak('div', { class: 'pr-kiezer', role: 'dialog', 'aria-modal': 'true', 'aria-label': soort === 'film' ? 'Kies een filmpje' : 'Kies een afbeelding' });
    const sluit = () => scherm.remove();
    const status = maak('p', { class: 'pr-editor-melding', role: 'status' }, '');
    const raster = maak('div', { class: 'pr-kiezer-raster' });
    const gekozen = (bron) => {
      bijKeuze(bron);
      sluit();
    };
    const toonKeuze = (bron, naam) => {
      const knop = maak('button', { class: 'pr-kiezer-kaart', type: 'button', onclick: () => gekozen(bron), title: naam || bron },
        soort === 'film' ? maak('span', { class: 'pr-kiezer-film' }, '🎬') : maak('img', { src: api().bron(bron), alt: '', loading: 'lazy' }),
        maak('small', {}, (naam || bron).split('/').pop()),
      );
      raster.append(knop);
    };
    const bestandVeld = document.createElement('input');
    bestandVeld.type = 'file';
    bestandVeld.accept = soort === 'film' ? 'video/mp4' : 'image/*';
    bestandVeld.addEventListener('change', async () => {
      const bestand = bestandVeld.files[0];
      if (!bestand) return;
      status.classList.remove('pr-editor-fout');
      status.textContent = 'Bezig met uploaden…';
      try {
        gekozen(await uploadBestand(bestand, soort));
      } catch (fout) {
        status.classList.add('pr-editor-fout');
        status.textContent = fout.message;
      }
    });

    gebruikteBronnen(soort).forEach((bron) => toonKeuze(bron));

    const gebruiker = api().gebruiker();
    if (gebruiker) {
      db.storage.from(BUCKET).list(gebruiker, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } }).then(({ data }) => {
        (data || [])
          .filter((bestand) => (soort === 'film' ? /\.mp4$/i.test(bestand.name) : /\.(jpe?g|png|webp|gif|svg)$/i.test(bestand.name)))
          .forEach((bestand) => toonKeuze(db.storage.from(BUCKET).getPublicUrl(`${gebruiker}/${bestand.name}`).data.publicUrl, bestand.name));
      }).catch(() => {});
    }

    scherm.append(
      maak('div', { class: 'pr-kiezer-venster' },
        maak('div', { class: 'pr-editor-kop' }, maak('h2', {}, soort === 'film' ? 'Kies een filmpje' : 'Kies een afbeelding'), maak('button', { class: 'pr-knop', type: 'button', onclick: sluit }, 'Sluiten')),
        maak('div', { class: 'pr-editor-scroll' },
          maak('label', { class: 'pr-veld' }, maak('span', {}, 'Nieuw bestand van je computer'), bestandVeld, maak('small', {}, soort === 'film' ? 'Een mp4-filmpje tot 20 MB. Het start vanzelf, zonder geluid.' : 'Een plaatje wordt vanzelf verkleind voor de beamer.')),
          status,
          maak('h3', {}, 'Al gebruikt of eerder geüpload'),
          raster,
        ),
      ),
    );
    document.body.append(scherm);
    bestandVeld.focus();
  };

  const afmetingen = (soort, bron) =>
    new Promise((klaar) => {
      const url = api().bron(bron);
      const klaarMet = (breed, hoog) => klaar(breed && hoog ? { breed, hoog } : { breed: 1600, hoog: 900 });
      if (soort === 'film') {
        const film = document.createElement('video');
        film.preload = 'metadata';
        film.addEventListener('loadedmetadata', () => klaarMet(film.videoWidth, film.videoHeight), { once: true });
        film.addEventListener('error', () => klaarMet(0, 0), { once: true });
        film.src = url;
      } else {
        const beeld = new Image();
        beeld.addEventListener('load', () => klaarMet(beeld.naturalWidth, beeld.naturalHeight), { once: true });
        beeld.addEventListener('error', () => klaarMet(0, 0), { once: true });
        beeld.src = url;
      }
    });

  return { kies, afmetingen, uploadBestand };
})();
