(() => {
  const wrapper = document.getElementById('planeten-tocht');
  if (!wrapper) return;

  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
  const podium = wrapper.querySelector('.verhaal-podium');
    const kaarten = Array.prototype.slice.call(wrapper.querySelectorAll('.verhaal-kaart'));

  const terugval = () => {
    if (window.PlanetenTocht) window.PlanetenTocht.start();
  };

  const heeftWebgl = () => {
    try {
      const doek = document.createElement('canvas');
      return Boolean(window.WebGLRenderingContext && (doek.getContext('webgl2') || doek.getContext('webgl')));
    } catch {
      return false;
    }
  };

  const laadThree = () =>
    new Promise((klaar, mislukt) => {
      if (window.THREE) {
        klaar();
        return;
      }
      const script = document.createElement('script');
      const wacht = window.setTimeout(() => mislukt(new Error('three-timeout')), 10000);
      script.src = THREE_URL;
      script.onload = () => {
        window.clearTimeout(wacht);
        klaar();
      };
      script.onerror = () => {
        window.clearTimeout(wacht);
        mislukt(new Error('three-laden'));
      };
      document.head.append(script);
    });

  const DEFINITIES = [
    { slug: 'mercurius', straal: 0.94, verhouding: 0.38, tilt: 0.03, snelheid: 0.05, atmosfeer: null, manen: [] },
    { slug: 'venus', straal: 1.9, verhouding: 0.95, tilt: 3.1, snelheid: -0.02, atmosfeer: [1, 0.78, 0.4], manen: [] },
    {
      slug: 'aarde',
      straal: 2,
      verhouding: 1,
      tilt: 0.41,
      snelheid: 0.14,
      atmosfeer: [0.3, 0.6, 1],
      wolken: true,
      manen: [{ straal: 0.55, baan: 3.1, snelheid: 0.35, soort: 'grijs' }],
    },
    {
      slug: 'mars',
      straal: 1.22,
      verhouding: 0.53,
      tilt: 0.44,
      snelheid: 0.13,
      atmosfeer: [1, 0.5, 0.3],
      manen: [
        { straal: 0.2, baan: 2.1, snelheid: 1.1, soort: 'bruin' },
        { straal: 0.15, baan: 3, snelheid: 0.7, soort: 'grijs' },
      ],
    },
    {
      slug: 'jupiter',
      straal: 13.2,
      verhouding: 11.2,
      tilt: 0.05,
      snelheid: 0.3,
      atmosfeer: null,
      manen: [
        { straal: 0.55, baan: 1.45, snelheid: 0.9, soort: 'geel' },
        { straal: 0.5, baan: 1.7, snelheid: 0.6, soort: 'wit' },
        { straal: 0.75, baan: 2, snelheid: 0.4, soort: 'bruin' },
        { straal: 0.7, baan: 2.35, snelheid: 0.25, soort: 'donker' },
      ],
    },
    {
      slug: 'saturnus',
      straal: 11.4,
      verhouding: 9.4,
      tilt: 0.47,
      snelheid: 0.26,
      atmosfeer: null,
      ring: true,
      manen: [
        { straal: 0.42, baan: 2.6, snelheid: 0.55, soort: 'wit' },
        { straal: 0.5, baan: 3, snelheid: 0.4, soort: 'grijs' },
        { straal: 0.8, baan: 3.7, snelheid: 0.25, soort: 'oranje' },
      ],
    },
    {
      slug: 'uranus',
      straal: 5.9,
      verhouding: 4,
      tilt: 1.7,
      snelheid: 0.18,
      atmosfeer: [0.5, 0.9, 0.95],
      manen: [
        { straal: 0.45, baan: 1.9, snelheid: 0.5, soort: 'grijs' },
        { straal: 0.42, baan: 2.4, snelheid: 0.35, soort: 'donker' },
      ],
    },
    {
      slug: 'neptunus',
      straal: 5.8,
      verhouding: 3.9,
      tilt: 0.5,
      snelheid: 0.19,
      atmosfeer: [0.3, 0.5, 1],
      manen: [{ straal: 0.55, baan: 2.4, snelheid: -0.4, soort: 'wit' }],
    },
  ];

  const MAAN_KLEUREN = {
    grijs: ['#8d8a86', '#4c4945', '#cfc9c0'],
    bruin: ['#7a6652', '#3e3126', '#b59f86'],
    geel: ['#d8b84a', '#8a6a1c', '#f3e08a'],
    wit: ['#d9d6cf', '#8c8a85', '#f7f5ef'],
    donker: ['#5a544d', '#2a2622', '#8f877d'],
    oranje: ['#c98a3c', '#7d4d18', '#e8b567'],
  };

  const ZON_STRAAL = 13;
  const RING_FACTOR = 2.3;
  const RING_PASSING = 0.85;
  const GROOTTE_MAX = 11.2;
  const GROOTTE_MACHT = 0.4;
  const GROOTTE_MIN = 0.26;
  const VEILIGE_RUIMTE = 26;
  const FOV = 45;

  const zaadGenerator = (zaad) => {
    let toestand = zaad | 0;
    return () => {
      toestand = (toestand + 0x6d2b79f5) | 0;
      let t = Math.imul(toestand ^ (toestand >>> 15), 1 | toestand);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const nieuwDoek = (breedte, hoogte) => {
    const doek = document.createElement('canvas');
    doek.width = breedte;
    doek.height = hoogte;
    return doek;
  };

  const hexNaarRgb = (hex) => [1, 3, 5].map((positie) => parseInt(hex.slice(positie, positie + 2), 16));

  const kleurOp = (palet, plek) => {
    const schaal = Math.min(0.9999, Math.max(0, plek)) * (palet.length - 1);
    const laag = Math.floor(schaal);
    const deel = schaal - laag;
    const a = hexNaarRgb(palet[laag]);
    const b = hexNaarRgb(palet[laag + 1]);
    return `rgb(${a.map((waarde, i) => Math.round(waarde + (b[i] - waarde) * deel)).join(',')})`;
  };

  const gladdeRuis = (lengte, zacht, willekeur) => {
    const ruw = Array.from({ length: lengte }, willekeur);
    return ruw.map((_, index) => {
      let som = 0;
      let aantal = 0;
      for (let stap = -zacht; stap <= zacht; stap += 1) {
        const plek = (index + stap + lengte) % lengte;
        som += ruw[plek];
        aantal += 1;
      }
      return som / aantal;
    });
  };

  const bandenDoek = (palet, zaad, opties) => {
    const willekeur = zaadGenerator(zaad);
    const doek = nieuwDoek(1024, 512);
    const ctx = doek.getContext('2d');
    const ruis = gladdeRuis(512, opties.zacht, willekeur);
    const laag = Math.min.apply(null, ruis);
    const hoog = Math.max.apply(null, ruis);
    for (let y = 0; y < 512; y += 1) {
      ctx.fillStyle = kleurOp(palet, (ruis[y] - laag) / (hoog - laag || 1));
      ctx.fillRect(0, y, 1024, 1);
    }
    for (let i = 0; i < opties.wervels; i += 1) {
      const y = willekeur() * 512;
      const x = willekeur() * 1024;
      const breedte = 40 + willekeur() * 160;
      ctx.fillStyle = kleurOp(palet, willekeur());
      ctx.globalAlpha = 0.12 + willekeur() * 0.18;
      [-1024, 0, 1024].forEach((verschuiving) => {
        ctx.beginPath();
        ctx.ellipse(x + verschuiving, y, breedte, 2 + willekeur() * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
    if (opties.vlek) {
      const { x, y, b, h, kleur, rand } = opties.vlek;
      ctx.fillStyle = rand;
      ctx.beginPath();
      ctx.ellipse(x, y, b + 6, h + 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = kleur;
      ctx.beginPath();
      ctx.ellipse(x, y, b, h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return doek;
  };

  const kratersDoek = (basis, donker, licht, zaad, aantalVlekken) => {
    const willekeur = zaadGenerator(zaad);
    const doek = nieuwDoek(1024, 512);
    const ctx = doek.getContext('2d');
    ctx.fillStyle = basis;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < aantalVlekken; i += 1) {
      ctx.fillStyle = willekeur() > 0.5 ? donker : licht;
      ctx.globalAlpha = 0.03 + willekeur() * 0.05;
      ctx.beginPath();
      ctx.ellipse(willekeur() * 1024, willekeur() * 512, 40 + willekeur() * 140, 20 + willekeur() * 80, willekeur() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 140; i += 1) {
      const x = willekeur() * 1024;
      const y = 30 + willekeur() * 452;
      const straal = 3 + willekeur() * willekeur() * 26;
      ctx.fillStyle = donker;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(x, y, straal, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = licht;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = Math.max(1, straal * 0.18);
      ctx.beginPath();
      ctx.arc(x - straal * 0.12, y - straal * 0.12, straal, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return doek;
  };

  const aardeDoek = () => {
    const willekeur = zaadGenerator(11);
    const doek = nieuwDoek(1024, 512);
    const ctx = doek.getContext('2d');
    const zee = ctx.createLinearGradient(0, 0, 0, 512);
    zee.addColorStop(0, '#1a5fb0');
    zee.addColorStop(0.5, '#0c3f94');
    zee.addColorStop(1, '#1a5fb0');
    ctx.fillStyle = zee;
    ctx.fillRect(0, 0, 1024, 512);
    const kleuren = ['#3f8f3f', '#4f9a45', '#3f8f3f', '#6f9a42', '#8a8a4a', '#b8a465'];
    for (let continent = 0; continent < 9; continent += 1) {
      const midX = willekeur() * 1024;
      const midY = 100 + willekeur() * 310;
      const grootte = 30 + willekeur() * 45;
      for (let i = 0; i < 90; i += 1) {
        const x = midX + (willekeur() - 0.5) * grootte * 3.2;
        const y = midY + (willekeur() - 0.5) * grootte * 2;
        ctx.fillStyle = kleuren[Math.floor(willekeur() * kleuren.length)];
        [-1024, 0, 1024].forEach((verschuiving) => {
          ctx.beginPath();
          ctx.arc(x + verschuiving, y, 4 + willekeur() * grootte * 0.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
    ctx.fillStyle = '#f2f6fb';
    ctx.fillRect(0, 0, 1024, 26);
    ctx.fillRect(0, 486, 1024, 26);
    return doek;
  };

  const wolkenDoek = () => {
    const willekeur = zaadGenerator(23);
    const doek = nieuwDoek(1024, 512);
    const ctx = doek.getContext('2d');
    for (let i = 0; i < 220; i += 1) {
      const x = willekeur() * 1024;
      const y = 50 + willekeur() * 412;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.12 + willekeur() * 0.2;
      for (let deel = 0; deel < 5; deel += 1) {
        const dx = x + (willekeur() - 0.5) * 70;
        const dy = y + (willekeur() - 0.5) * 18;
        [-1024, 0, 1024].forEach((verschuiving) => {
          ctx.beginPath();
          ctx.arc(dx + verschuiving, dy, 3 + willekeur() * 8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
    return doek;
  };

  const zonDoek = () => {
    const willekeur = zaadGenerator(5);
    const doek = nieuwDoek(1024, 512);
    const ctx = doek.getContext('2d');
    ctx.fillStyle = '#ff9a1e';
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 1400; i += 1) {
      const licht = willekeur() > 0.5;
      ctx.fillStyle = licht ? '#ffd35a' : '#d9620a';
      ctx.globalAlpha = 0.1 + willekeur() * 0.25;
      ctx.beginPath();
      ctx.arc(willekeur() * 1024, willekeur() * 512, 3 + willekeur() * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return doek;
  };

  const ringDoek = () => {
    const doek = nieuwDoek(512, 4);
    const ctx = doek.getContext('2d');
    const willekeur = zaadGenerator(31);
    for (let x = 0; x < 512; x += 1) {
      const plek = x / 512;
      let dekking = 0.85;
      if (plek < 0.1) dekking = 0.25 * (plek / 0.1);
      else if (plek > 0.9) dekking = 0.5 * ((1 - plek) / 0.1);
      else if (plek > 0.58 && plek < 0.64) dekking = 0.06;
      dekking *= 0.7 + willekeur() * 0.5;
      const tint = 190 + Math.round(willekeur() * 45);
      ctx.fillStyle = `rgba(${tint},${tint - 22},${tint - 70},${Math.min(1, dekking)})`;
      ctx.fillRect(x, 0, 1, 4);
    }
    return doek;
  };

  const gloedDoek = () => {
    const doek = nieuwDoek(256, 256);
    const ctx = doek.getContext('2d');
    const verloop = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    verloop.addColorStop(0, 'rgba(255,214,120,0.95)');
    verloop.addColorStop(0.28, 'rgba(255,160,50,0.55)');
    verloop.addColorStop(0.6, 'rgba(255,110,20,0.16)');
    verloop.addColorStop(1, 'rgba(255,90,10,0)');
    ctx.fillStyle = verloop;
    ctx.fillRect(0, 0, 256, 256);
    return doek;
  };

  const planeetDoek = (slug) => {
    switch (slug) {
      case 'mercurius':
        return kratersDoek('#8c8782', '#4d4944', '#c9c3bb', 3, 90);
      case 'venus':
        return bandenDoek(['#d9b27a', '#ecd29a', '#c79a62', '#f0dcae'], 7, { zacht: 14, wervels: 220 });
      case 'aarde':
        return aardeDoek();
      case 'mars':
        return kratersDoek('#b5522b', '#5e2512', '#e08a58', 9, 70);
      case 'jupiter':
        return bandenDoek(['#e8d6b8', '#b98457', '#f1e4cc', '#9a6540', '#d9b88c', '#7c5238'], 13, {
          zacht: 5,
          wervels: 380,
          vlek: { x: 640, y: 322, b: 52, h: 26, kleur: '#b8442a', rand: '#d8a47a' },
        });
      case 'saturnus':
        return bandenDoek(['#e9d6a4', '#caa86a', '#f2e4be', '#b8975c'], 17, { zacht: 9, wervels: 160 });
      case 'uranus':
        return bandenDoek(['#a9e4e6', '#8fd6da', '#b9eef0'], 19, { zacht: 40, wervels: 30 });
      case 'neptunus':
        return bandenDoek(['#2b4fd0', '#3e68e6', '#1d3aa8', '#4a78f0'], 23, { zacht: 12, wervels: 120 });
      default:
        return kratersDoek('#999999', '#555555', '#dddddd', 1, 40);
    }
  };

  const groottefactor = (definitie) =>
    Math.max(GROOTTE_MIN, Math.pow(definitie.verhouding / GROOTTE_MAX, GROOTTE_MACHT));

  const uitsteekVan = (definitie) => (definitie.ring ? definitie.straal * RING_FACTOR * RING_PASSING : definitie.straal);

  const DESKTOP = { nx: -0.36, ny: 0, hoogteDeel: 0.6, breedteRuimte: 0.88 };
  const STAAND = { nx: 0, ny: 0.4, hoogteDeel: 0.33, breedteRuimte: 0.88 };

  const afstandVoor = (definitie, instelling, beeldverhouding, tanHalf) => {
    const naarHoogte = definitie.straal / (tanHalf * instelling.hoogteDeel * groottefactor(definitie));
    const naarBreedte = uitsteekVan(definitie) / (tanHalf * beeldverhouding * (instelling.breedteRuimte - Math.abs(instelling.nx)));
    return Math.max(naarHoogte, naarBreedte);
  };

  const planeetStanden = (tanHalf) => {
    let vorigeZ = -(ZON_STRAAL + VEILIGE_RUIMTE);
    let vorigeStraal = 0;
    return DEFINITIES.map((definitie, index) => {
      const ruimte = Math.max(afstandVoor(definitie, STAAND, 0.38, tanHalf), afstandVoor(definitie, DESKTOP, 1.25, tanHalf)) * 1.08;
      const z = vorigeZ - ruimte - vorigeStraal - (index === 0 ? 0 : VEILIGE_RUIMTE);
      vorigeZ = z;
      vorigeStraal = definitie.straal;
      return new window.THREE.Vector3(Math.sin(index * 1.15 + 0.6) * 10, Math.cos(index * 0.9) * 3.5, z);
    });
  };

  const AANTAL_STERREN_PER_EENHEID = 5;

  const start3D = () => {
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const doek = renderer.domElement;
    doek.setAttribute('aria-hidden', 'true');
    doek.className = 'tocht-doek';
    podium.insertBefore(doek, podium.firstChild);
    wrapper.classList.add('driedimensionaal');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 4000);
    const tanHalf = Math.tan((FOV * Math.PI) / 360);

    scene.add(new THREE.HemisphereLight(0x8aa4ff, 0x20123a, 0.55));
    const licht = new THREE.DirectionalLight(0xfff1d6, 2.6);
    licht.position.set(-0.9, 0.45, 0.8);
    scene.add(licht);

    const standen = planeetStanden(tanHalf);
    const totaleLengte = Math.abs(standen[standen.length - 1].z) + 400;
    const AANTAL_STERREN = Math.min(9000, Math.round(totaleLengte * AANTAL_STERREN_PER_EENHEID));
    const sterrenPos = new Float32Array(AANTAL_STERREN * 3);
    const sterrenKleur = new Float32Array(AANTAL_STERREN * 3);
    const willekeur = zaadGenerator(77);
    for (let i = 0; i < AANTAL_STERREN; i += 1) {
      sterrenPos[i * 3] = (willekeur() - 0.5) * 520;
      sterrenPos[i * 3 + 1] = (willekeur() - 0.5) * 340;
      sterrenPos[i * 3 + 2] = 120 - willekeur() * (totaleLengte + 160);
      const helder = 0.55 + willekeur() * 0.45;
      const warm = willekeur();
      sterrenKleur[i * 3] = helder * (0.85 + warm * 0.15);
      sterrenKleur[i * 3 + 1] = helder * 0.92;
      sterrenKleur[i * 3 + 2] = helder * (1 - warm * 0.2);
    }
    const sterDoek = nieuwDoek(64, 64);
    const sterCtx = sterDoek.getContext('2d');
    const sterVerloop = sterCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sterVerloop.addColorStop(0, 'rgba(255,255,255,1)');
    sterVerloop.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    sterVerloop.addColorStop(1, 'rgba(255,255,255,0)');
    sterCtx.fillStyle = sterVerloop;
    sterCtx.fillRect(0, 0, 64, 64);
    const sterTextuur = new THREE.CanvasTexture(sterDoek);
    const sterrenGeometrie = new THREE.BufferGeometry();
    sterrenGeometrie.setAttribute('position', new THREE.BufferAttribute(sterrenPos, 3));
    sterrenGeometrie.setAttribute('color', new THREE.BufferAttribute(sterrenKleur, 3));
    scene.add(
      new THREE.Points(
        sterrenGeometrie,
        new THREE.PointsMaterial({ size: 2.4, map: sterTextuur, alphaTest: 0.05, vertexColors: true, sizeAttenuation: true, transparent: true, depthWrite: false }),
      ),
    );

    const doekTextuur = (bron) => {
      const textuur = new THREE.CanvasTexture(bron);
      textuur.colorSpace = THREE.SRGBColorSpace;
      textuur.anisotropy = 4;
      return textuur;
    };

    const zonGroep = new THREE.Group();
    const zon = new THREE.Mesh(
      new THREE.SphereGeometry(ZON_STRAAL, 64, 48),
      new THREE.MeshBasicMaterial({ map: doekTextuur(zonDoek()) }),
    );
    const gloed = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: doekTextuur(gloedDoek()), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    );
    gloed.scale.set(ZON_STRAAL * 4.6, ZON_STRAAL * 4.6, 1);
    zonGroep.add(zon, gloed);
    scene.add(zonGroep);

    const atmosfeerMateriaal = (kleur) =>
      new THREE.ShaderMaterial({
        uniforms: { kleur: { value: new THREE.Color(kleur[0], kleur[1], kleur[2]) }, helder: { value: 1 } },
        vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 kleur; uniform float helder; varying vec3 vN; void main(){ float s = pow(max(0.0, 0.62 - dot(vN, vec3(0.0, 0.0, 1.0))), 4.0) * 1.1; gl_FragColor = vec4(kleur, 1.0) * s * helder; }',
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });

    const maanTexturen = {};

    const maanTextuur = (soort) => {
      if (!maanTexturen[soort]) {
        const [basis, donker, licht] = MAAN_KLEUREN[soort];
        maanTexturen[soort] = doekTextuur(kratersDoek(basis, donker, licht, soort.length * 7, 40));
      }
      return maanTexturen[soort];
    };

    const maakManen = (definitie, kantel) =>
      definitie.manen.map((maan, nummer) => {
        const baan = definitie.straal * maan.baan;
        const draaier = new THREE.Group();
        draaier.rotation.x = 0.32 + nummer * 0.04;
        draaier.rotation.y = nummer * 1.7;
        const punten = [];
        for (let stap = 0; stap <= 96; stap += 1) {
          const hoek = (stap / 96) * Math.PI * 2;
          punten.push(new THREE.Vector3(Math.cos(hoek) * baan, 0, Math.sin(hoek) * baan));
        }
        const spoor = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(punten),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false }),
        );
        const bol = new THREE.Mesh(
          new THREE.SphereGeometry(maan.straal, 28, 20),
          new THREE.MeshStandardMaterial({ map: maanTextuur(maan.soort), roughness: 0.95, metalness: 0 }),
        );
        bol.position.set(baan, 0, 0);
        const arm = new THREE.Group();
        arm.rotation.y = nummer * 2.1;
        arm.add(bol);
        draaier.add(spoor, arm);
        kantel.add(draaier);
        return { arm, bol, spoor, snelheid: maan.snelheid };
      });

    const planeten = DEFINITIES.map((definitie, index) => {
      const positie = standen[index];
      const groep = new THREE.Group();
      groep.position.copy(positie);
      const kantel = new THREE.Group();
      kantel.rotation.z = definitie.tilt;
      groep.add(kantel);

      const materiaal = new THREE.MeshStandardMaterial({ map: doekTextuur(planeetDoek(definitie.slug)), roughness: 0.92, metalness: 0 });
      const bol = new THREE.Mesh(new THREE.SphereGeometry(definitie.straal, 64, 48), materiaal);
      kantel.add(bol);

      let randMateriaal = null;
      let ringMateriaal = null;
      let wolken = null;
      if (definitie.wolken) {
        wolken = new THREE.Mesh(
          new THREE.SphereGeometry(definitie.straal * 1.012, 64, 48),
          new THREE.MeshStandardMaterial({ map: doekTextuur(wolkenDoek()), transparent: true, depthWrite: false, roughness: 1 }),
        );
        kantel.add(wolken);
      }

      if (definitie.atmosfeer) {
        const rand = new THREE.Mesh(new THREE.SphereGeometry(definitie.straal * 1.09, 48, 32), atmosfeerMateriaal(definitie.atmosfeer));
        groep.add(rand);
        randMateriaal = rand.material;
      }

      if (definitie.ring) {
        const geometrie = new THREE.RingGeometry(definitie.straal * 1.28, definitie.straal * RING_FACTOR, 160, 1);
        const posities = geometrie.attributes.position;
        const uv = geometrie.attributes.uv;
        const binnen = definitie.straal * 1.28;
        const buiten = definitie.straal * RING_FACTOR;
        for (let i = 0; i < posities.count; i += 1) {
          const afstand = Math.hypot(posities.getX(i), posities.getY(i));
          uv.setXY(i, (afstand - binnen) / (buiten - binnen), 0.5);
        }
        const ring = new THREE.Mesh(
          geometrie,
          new THREE.MeshBasicMaterial({ map: doekTextuur(ringDoek()), side: THREE.DoubleSide, transparent: true, depthWrite: false }),
        );
        ring.rotation.x = Math.PI / 2 - 0.1;
        kantel.add(ring);
        ringMateriaal = ring.material;
      }

      scene.add(groep);
      const manen = maakManen(definitie, kantel);
      return { definitie, positie, bol, wolken, manen, randMateriaal, ringMateriaal };
    });

    DEFINITIES.forEach((definitie, index) => {
      const bron = `${BASE}afbeeldingen/planeten/${definitie.slug}.jpg`;
      const afbeelding = new Image();
      afbeelding.onload = () => {
        const textuur = new THREE.Texture(afbeelding);
        textuur.colorSpace = THREE.SRGBColorSpace;
        textuur.anisotropy = 4;
        textuur.needsUpdate = true;
        planeten[index].bol.material.map = textuur;
        planeten[index].bol.material.needsUpdate = true;
      };
      afbeelding.src = bron;
    });

    const zonFoto = new Image();
    zonFoto.onload = () => {
      const textuur = new THREE.Texture(zonFoto);
      textuur.colorSpace = THREE.SRGBColorSpace;
      textuur.needsUpdate = true;
      zon.material.map = textuur;
      zon.material.needsUpdate = true;
    };
    zonFoto.src = `${BASE}afbeeldingen/zon/zon.jpg`;

    let houdingen = [];

    const plaats = (breedte, hoogte) => {
      const staand = Scrollverhaal.staand();
      const beeldverhouding = breedte / hoogte;
      const { nx, ny } = staand ? STAAND : DESKTOP;
      const instelling = staand ? STAAND : DESKTOP;
      const zonDefinitie = { straal: ZON_STRAAL, verhouding: GROOTTE_MAX, ring: false };

      const lijst = [];

      const introPositie = new THREE.Vector3(staand ? 10 : 30, staand ? 6 : 9, 62);
      const introKijkt = new THREE.Vector3(staand ? -4 : 6, 0, -90);
      const hulp = new THREE.Camera();
      hulp.position.copy(introPositie);
      hulp.lookAt(introKijkt);
      const zonAfstand = afstandVoor(zonDefinitie, instelling, beeldverhouding, tanHalf);
      lijst.push({
        positie: staand ? new THREE.Vector3(0, -ny * zonAfstand * tanHalf, zonAfstand) : introPositie,
        kwartair: staand ? new THREE.Quaternion() : hulp.quaternion.clone(),
      });

      planeten.forEach((planeet) => {
        const afstand = afstandVoor(planeet.definitie, instelling, beeldverhouding, tanHalf);
        const halveBreedte = afstand * tanHalf * beeldverhouding;
        const halveHoogte = afstand * tanHalf;
        lijst.push({
          positie: new THREE.Vector3(
            planeet.positie.x - nx * halveBreedte,
            planeet.positie.y - ny * halveHoogte,
            planeet.positie.z + afstand,
          ),
          kwartair: new THREE.Quaternion(),
        });
      });

      houdingen = lijst;
    };

    const grootte = () => {
      const breedte = Math.max(1, podium.clientWidth);
      const hoogte = Math.max(1, podium.clientHeight);
      renderer.setSize(breedte, hoogte, false);
      camera.aspect = breedte / hoogte;
      camera.updateProjectionMatrix();
      plaats(breedte, hoogte);
    };

    const tijdelijk = new THREE.Quaternion();
    let huidig = 0;
    let doel = 0;

    const zetCamera = (s) => {
      const lijstPositie = s;
      const laag = Math.min(houdingen.length - 1, Math.max(0, Math.floor(lijstPositie)));
      const hoog = Math.min(houdingen.length - 1, laag + 1);
      const deel = Math.min(1, Math.max(0, lijstPositie - laag));
      const van = houdingen[laag];
      const naar = houdingen[hoog];
      camera.position.lerpVectors(van.positie, naar.positie, deel);
      camera.quaternion.copy(van.kwartair).slerp(naar.kwartair, deel);
      const golf = Math.sin(Math.PI * deel);
      const zijwaarts = naar.positie.x - van.positie.x;
      tijdelijk.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -zijwaarts * 0.004 * golf);
      camera.quaternion.multiply(tijdelijk);
      camera.fov = FOV + 16 * golf;
      camera.updateProjectionMatrix();
    };

    const vervaag = () => {
      const onder = wrapper.getBoundingClientRect().bottom;
      const zicht = Math.min(1, Math.max(0, (onder - window.innerHeight * 0.55) / (window.innerHeight * 0.4)));
      podium.style.opacity = String(zicht);
    };

    const bijwerkenKaarten = (s) => {
      kaarten.forEach((kaart, index) => kaart.classList.toggle('actief', Math.abs(s - index) < 0.2));
    };

    const MIST = new THREE.Color(0.5, 0.58, 0.86);
    const VAAG_MIN = 0.2;
    const VAAG_DOORZICHT = 0.6;

    const maakVaag = () => {
      planeten.forEach((planeet, index) => {
        const voor = index + 1 - huidig;
        const deel = voor <= 0.3 ? 0 : voor < 1 ? (0.5 * (voor - 0.3)) / 0.7 : Math.min(1, 0.5 + 0.22 * (voor - 1));
        const helder = 1 - (1 - VAAG_MIN) * deel;
        const mist = 0.55 * deel;
        const zet = (materiaal) => {
          if (!materiaal || !materiaal.color) return;
          materiaal.color.setScalar(helder);
          materiaal.color.lerp(MIST, mist * 0.4);
          materiaal.transparent = true;
          materiaal.opacity = 1 - VAAG_DOORZICHT * deel;
        };
        zet(planeet.bol.material);
        zet(planeet.ringMateriaal);
        if (planeet.wolken) zet(planeet.wolken.material);
        if (planeet.randMateriaal) planeet.randMateriaal.uniforms.helder.value = 1 - 0.8 * deel;
      });
    };

    const teken = (dt) => {
      maakVaag();
      planeten.forEach((planeet) => {
        planeet.bol.rotation.y += dt * planeet.definitie.snelheid;
        if (planeet.wolken) planeet.wolken.rotation.y += dt * (planeet.definitie.snelheid * 1.35);
      });
      planeten.forEach((planeet) => {
        planeet.manen.forEach((maan) => {
          maan.arm.rotation.y += dt * maan.snelheid;
        });
      });
      planeten.forEach((planeet, index) => {
        const dichtbij = Math.min(1, Math.max(0, 1 - Math.abs(huidig - (index + 1)) * 2));
        planeet.manen.forEach((maan) => {
          maan.arm.visible = dichtbij > 0.01;
          maan.spoor.visible = dichtbij > 0.01;
          maan.spoor.material.opacity = 0.16 * dichtbij;
        });
      });
      zon.rotation.y += dt * 0.02;
      zetCamera(huidig);
      renderer.render(scene, camera);
    };

    let lus = null;
    let laatste = 0;
    let zichtbaar = true;

    const tik = (nu) => {
      const dt = Math.min(0.05, (nu - laatste) / 1000 || 0);
      laatste = nu;
      huidig += (doel - huidig) * (1 - Math.exp(-dt * 7));
      if (Math.abs(doel - huidig) < 0.0005) huidig = doel;
      bijwerkenKaarten(huidig);
      teken(dt);
      lus = zichtbaar && !document.hidden ? window.requestAnimationFrame(tik) : null;
    };

    const wekLus = () => {
      if (lus !== null || !zichtbaar || document.hidden) return;
      laatste = performance.now();
      lus = window.requestAnimationFrame(tik);
    };

    scene.traverse((object) => {
      if (object.material && object.material.map) renderer.initTexture(object.material.map);
    });
    grootte();
    huidig = doel = 0;
    bijwerkenKaarten(0);
    teken(0);

    const verhaal = Scrollverhaal.volg({
      kaarten,
      anker: () => (Scrollverhaal.staand() ? 0.7 : 0.55),
      bijwerken: ({ lijn, vlakken }) => {
        const zone = window.innerHeight * 0.26;
        let s = 0;
        for (let i = 0; i < vlakken.length - 1; i += 1) {
          const grens = (vlakken[i].bottom + vlakken[i + 1].top) / 2;
          s += Scrollverhaal.glad(Scrollverhaal.begrens((lijn - (grens - zone)) / (2 * zone)));
        }
        doel = Math.min(planeten.length, Math.max(0, s));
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

    document.addEventListener('visibilitychange', wekLus);

    const opnieuw = () => {
      grootte();
      teken(0);
      verhaal.vernieuw();
    };

    if (window.ResizeObserver) new ResizeObserver(opnieuw).observe(podium);
    else window.addEventListener('resize', opnieuw);

    doek.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      zichtbaar = false;
      doek.remove();
      wrapper.classList.remove('driedimensionaal');
      terugval();
    });
  };

  const SLEUTEL = 'planeten-3d-aan';

  const voorkeur = () => {
    try {
      return localStorage.getItem(SLEUTEL) === '1';
    } catch {
      return false;
    }
  };

  const bewaarVoorkeur = (aan) => {
    try {
      if (aan) localStorage.setItem(SLEUTEL, '1');
      else localStorage.removeItem(SLEUTEL);
    } catch {
      return;
    }
  };

  const toonKeuze = (aan) => {
    const knop = el(
      'button',
      {
        class: 'knop knop-klein',
        type: 'button',
        onclick: () => {
          bewaarVoorkeur(!aan);
          location.reload();
        },
      },
      aan ? 'Terug naar de rustige versie' : 'Toch de 3D-reis bekijken',
    );
    const tekst = aan
      ? 'Je bekijkt de 3D-reis, ook al staat je apparaat op "minder beweging".'
      : 'Je apparaat staat op "minder beweging", daarom zie je de rustige versie.';
    wrapper.parentNode.insertBefore(el('div', { class: 'tocht-keuze' }, el('p', {}, tekst), knop), wrapper);
  };

  const rustigGevraagd = Scrollverhaal.rustig();

  if (rustigGevraagd) toonKeuze(voorkeur());

  if ((rustigGevraagd && !voorkeur()) || !heeftWebgl()) {
    terugval();
    return;
  }

  laadThree()
    .then(() => {
      try {
        start3D();
      } catch (fout) {
        const doek = podium.querySelector('canvas.tocht-doek');
        if (doek) doek.remove();
        wrapper.classList.remove('driedimensionaal');
        terugval();
      }
    })
    .catch(terugval);
})();
