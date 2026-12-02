(() => {
  const blok = document.getElementById('zon-live');
  if (!blok) return;

  const BASIS = 'https://sdo.gsfc.nasa.gov/assets/img';
  const VERVERSEN = 10 * 60 * 1000;
  const KANALEN = {
    HMIIC: {
      film: 'HMIIC',
      alt: 'Foto van de zon van nu, in gewoon licht, gemaakt door een satelliet van NASA',
      uitleg: 'Zo zou je de zon zien met een speciale bril. De donkere vlekken zijn zonnevlekken.',
    },
    '0193': {
      film: '0193',
      alt: 'Foto van de zon van nu, waarop heet gas te zien is, gemaakt door een satelliet van NASA',
      uitleg: 'Deze foto laat heel heet gas zien, van wel een miljoen graden. De kleuren zijn nagemaakt, want dit licht kun je met je ogen niet zien.',
    },
    '0304': {
      film: '0193',
      alt: 'Foto van de zon van nu, waarop uitbarstingen te zien zijn, gemaakt door een satelliet van NASA',
      uitleg: 'Hier zie je uitbarstingen aan de rand van de zon, waar gas ver de ruimte in schiet. De kleuren zijn nagemaakt.',
    },
  };

  const knoppen = Array.prototype.slice.call(blok.querySelectorAll('[data-golf]'));
  const foto = document.getElementById('zon-live-foto');
  const uitleg = document.getElementById('zon-live-uitleg');
  const fout = document.getElementById('zon-live-fout');
  const figuur = document.getElementById('zon-live-figuur');
  const filmKnop = document.getElementById('zon-film-knop');
  const filmVak = document.getElementById('zon-film-vak');
  const filmFout = document.getElementById('zon-film-fout');

  let kanaal = 'HMIIC';
  let verversTimer = null;

  const toonFoto = () => {
    const gegevens = KANALEN[kanaal];
    fout.hidden = true;
    figuur.hidden = false;
    foto.alt = gegevens.alt;
    uitleg.textContent = gegevens.uitleg;
    foto.src = `${BASIS}/latest/latest_512_${kanaal}.jpg?t=${Math.floor(Date.now() / VERVERSEN)}`;
  };

  foto.addEventListener('error', () => {
    figuur.hidden = true;
    fout.hidden = false;
  });

  const plan = () => {
    window.clearTimeout(verversTimer);
    verversTimer = window.setTimeout(() => {
      if (!document.hidden) toonFoto();
      plan();
    }, VERVERSEN);
  };

  knoppen.forEach((knop) => {
    knop.addEventListener('click', () => {
      kanaal = knop.dataset.golf;
      knoppen.forEach((andere) => andere.setAttribute('aria-pressed', String(andere === knop)));
      toonFoto();
      if (!filmVak.hidden) laadFilm(0);
    });
  });

  const tweecijfers = (getal) => String(getal).padStart(2, '0');

  const filmAdres = (dagenTerug) => {
    const dag = new Date(Date.now() - dagenTerug * 86400000);
    const jaar = dag.getUTCFullYear();
    const maand = tweecijfers(dag.getUTCMonth() + 1);
    const datum = tweecijfers(dag.getUTCDate());
    return `${BASIS}/dailymov/${jaar}/${maand}/${datum}/${jaar}${maand}${datum}_1024_${KANALEN[kanaal].film}.mp4`;
  };

  function laadFilm(dagenTerug) {
    filmFout.hidden = true;
    let film = filmVak.querySelector('video');
    if (!film) {
      film = document.createElement('video');
      film.controls = true;
      film.loop = true;
      film.muted = true;
      film.playsInline = true;
      film.setAttribute('playsinline', '');
      film.setAttribute('aria-label', 'Film van de zon van de afgelopen dag');
      filmVak.prepend(film);
    }
    film.onerror = () => {
      if (dagenTerug < 3) {
        laadFilm(dagenTerug + 1);
        return;
      }
      film.remove();
      filmFout.hidden = false;
    };
    film.src = filmAdres(dagenTerug + 1);
    film.play().catch(() => {});
  }

  filmKnop.addEventListener('click', () => {
    filmVak.hidden = false;
    filmKnop.hidden = true;
    laadFilm(0);
  });

  toonFoto();
  plan();
})();
