(() => {
  const podium = document.getElementById('sb-podium');
  if (!podium) return;

  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
  const doek = document.getElementById('sb-doek');
  const melding = document.getElementById('sb-melding');
  const terugvalTekst = document.getElementById('sb-terugval');
  const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getal = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });
  const gehele = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });

  const AE = 20;
  const G = 0.548;
  const ZON_MASSA = 1000;
  const AARDE_MASSA = 1;
  const ZON_STRAAL = 3;
  const AARDE_STRAAL = 1.1;
  const MLN_KM_PER_EENHEID = 149.6 / AE;
  const ZON_KM = 696000;
  const AARDE_KM = 6371;
  const ZON_TEMPERATUUR = 5772;
  const ONDERGRENS_K = 255;
  const BROEI_AARDE = 33;
  const BROEI_PUNT = 3;
  const BROEI_MACHT = 2.15;
  const KELVIN = 273.15;
  const MIN_GRADEN = -150;
  const MAX_GRADEN = 550;
  const IJS_GRENS = 0;
  const WARM_GRENS = 45;
  const KOOK_GRENS = 100;
  const MAX_LOSSE = 10;
  const MAX_DEELTJES = 420;
  const MAX_FLITSEN = 8;
  const SPOOR_LENGTE = 260;
  const WEG_AFSTAND = 230;
  const CAMERA_MIN = 8;
  const CAMERA_MAX = 260;

  const TEKSTEN = {
    ijs: 'Het is hier bevroren. Al het water is ijs. Leven heeft vloeibaar water nodig, dus hier kan geen leven zijn.',
    goed: 'Precies goed. Het water blijft vloeibaar. Hier kan leven ontstaan, net als op de Aarde.',
    warm: 'Het is hier erg warm. Het water verdampt snel en het wordt een woestijn. Leven is hier heel moeilijk.',
    kook: 'Veel te heet. Het water kookt weg. Hier kan geen leven zijn.',
    weg: 'De Aarde is verdwenen. Druk op Opnieuw beginnen om een nieuwe Aarde te maken.',
  };

  const velden = {
    zonMassa: document.getElementById('sb-zon-massa'),
    zonGrootte: document.getElementById('sb-zon-grootte'),
    zonTemperatuur: document.getElementById('sb-zon-temperatuur'),
    aardeMassa: document.getElementById('sb-aarde-massa'),
    aardeGrootte: document.getElementById('sb-aarde-grootte'),
    aardeAfstand: document.getElementById('sb-aarde-afstand'),
    aardeDampkring: document.getElementById('sb-aarde-dampkring'),
  };
  const uitvoer = {};
  Object.keys(velden).forEach((naam) => {
    uitvoer[naam] = velden[naam].parentElement.querySelector('output');
  });
  const zonInfo = document.getElementById('sb-zon-info');
  const aardeInfo = document.getElementById('sb-aarde-info');
  const markering = document.getElementById('sb-markering');
  const graden = document.getElementById('sb-graden');
  const uitleg = document.getElementById('sb-uitleg');
  const tabs = Array.prototype.slice.call(document.querySelectorAll('.sb-tabs [data-doel]'));
  const kijkKnoppen = Array.prototype.slice.call(document.querySelectorAll('.sb-camera [data-kijk]'));
  const paneelZon = document.getElementById('sb-paneel-zon');
  const paneelAarde = document.getElementById('sb-paneel-aarde');
  const leefzoneVeld = document.getElementById('sb-leefzone');
  const sporenVeld = document.getElementById('sb-sporen');
  const netjesVeld = document.getElementById('sb-netjes');
  const pauzeKnop = document.getElementById('sb-pauze');
  const snelheidKnop = document.getElementById('sb-snelheid');
  const opnieuwKnop = document.getElementById('sb-opnieuw');
  const asteroideKnop = document.getElementById('sb-asteroide');
  const komeetKnop = document.getElementById('sb-komeet');
  const planeetKnop = document.getElementById('sb-planeet');
  const stilzettenKnop = document.getElementById('sb-stilzetten');
  const aardeKnoppen = [asteroideKnop, komeetKnop, planeetKnop, stilzettenKnop];

  const SNELHEDEN = [
    { naam: 'rustig', factor: 0.5 },
    { naam: 'normaal', factor: 1 },
    { naam: 'snel', factor: 2.5 },
  ];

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

  const terugval = () => {
    doek.hidden = true;
    podium.classList.add('sb-zonder-3d');
    terugvalTekst.hidden = false;
    Object.keys(velden).forEach((naam) => {
      velden[naam].disabled = true;
    });
    aardeKnoppen.concat([pauzeKnop, snelheidKnop, opnieuwKnop]).forEach((knop) => {
      knop.disabled = true;
    });
  };

  const begrens = (waarde, min, max) => Math.min(max, Math.max(min, waarde));

  const start = () => {
    const THREE = window.THREE;
    const lageEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    const PIXELS = [Math.min(window.devicePixelRatio || 1, 1.5), 1, 0.75];
    let kwaliteit = lageEnd ? 1 : 0;

    const renderer = new THREE.WebGLRenderer({ canvas: doek, antialias: !lageEnd, alpha: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x050816, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 900);

    const zonLicht = new THREE.PointLight(0xffffff, 3, 0, 0);
    scene.add(zonLicht);
    scene.add(new THREE.AmbientLight(0x6070a0, 0.6));

    const maakBol = (segmenten) => new THREE.SphereGeometry(1, segmenten, Math.max(10, Math.round(segmenten / 2)));
    const bolGroot = maakBol(lageEnd ? 28 : 40);
    const bolKlein = maakBol(14);

    const hasj = (x, y, z) => {
      const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const lijn = (a, b, t) => a + (b - a) * t;
    const waarde = (x, y, z) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fy = y - iy;
      const fz = z - iz;
      const u = fx * fx * (3 - 2 * fx);
      const v = fy * fy * (3 - 2 * fy);
      const w = fz * fz * (3 - 2 * fz);
      return lijn(
        lijn(lijn(hasj(ix, iy, iz), hasj(ix + 1, iy, iz), u), lijn(hasj(ix, iy + 1, iz), hasj(ix + 1, iy + 1, iz), u), v),
        lijn(lijn(hasj(ix, iy, iz + 1), hasj(ix + 1, iy, iz + 1), u), lijn(hasj(ix, iy + 1, iz + 1), hasj(ix + 1, iy + 1, iz + 1), u), v),
        w,
      );
    };
    const ruis = (x, y, z, lagen) => {
      let som = 0;
      let amp = 0.5;
      let freq = 1;
      let totaal = 0;
      for (let laag = 0; laag < lagen; laag += 1) {
        som += amp * waarde(x * freq, y * freq, z * freq);
        totaal += amp;
        amp *= 0.5;
        freq *= 2.1;
      }
      return som / totaal;
    };

    const BREEDTE = 256;
    const HOOGTE = 128;
    const landMasker = new Float32Array(BREEDTE * HOOGTE);
    const detail = new Float32Array(BREEDTE * HOOGTE);
    const zonRuis = new Float32Array(BREEDTE * HOOGTE);
    for (let y = 0; y < HOOGTE; y += 1) {
      const breedte = (0.5 - (y + 0.5) / HOOGTE) * Math.PI;
      for (let x = 0; x < BREEDTE; x += 1) {
        const lengte = ((x + 0.5) / BREEDTE) * Math.PI * 2;
        const px = Math.cos(breedte) * Math.cos(lengte);
        const py = Math.sin(breedte);
        const pz = Math.cos(breedte) * Math.sin(lengte);
        const index = y * BREEDTE + x;
        landMasker[index] = ruis(px * 2.1 + 5, py * 2.1 + 5, pz * 2.1 + 5, 4);
        detail[index] = ruis(px * 9 + 1, py * 9 + 1, pz * 9 + 1, 2);
        zonRuis[index] = ruis(px * 7 + 9, py * 7 + 9, pz * 7 + 9, 4);
      }
    }

    const mengen = (a, b, t) => [lijn(a[0], b[0], t), lijn(a[1], b[1], t), lijn(a[2], b[2], t)];

    const maakTextuur = (kleurFunctie) => {
      const vlak = document.createElement('canvas');
      vlak.width = BREEDTE;
      vlak.height = HOOGTE;
      const ctx = vlak.getContext('2d');
      const beeld = ctx.createImageData(BREEDTE, HOOGTE);
      for (let y = 0; y < HOOGTE; y += 1) {
        const poolen = Math.abs(0.5 - (y + 0.5) / HOOGTE) * 2;
        for (let x = 0; x < BREEDTE; x += 1) {
          const index = y * BREEDTE + x;
          const kleur = kleurFunctie(landMasker[index], detail[index], poolen, zonRuis[index]);
          beeld.data[index * 4] = kleur[0];
          beeld.data[index * 4 + 1] = kleur[1];
          beeld.data[index * 4 + 2] = kleur[2];
          beeld.data[index * 4 + 3] = 255;
        }
      }
      ctx.putImageData(beeld, 0, 0);
      const textuur = new THREE.CanvasTexture(vlak);
      textuur.wrapS = THREE.RepeatWrapping;
      return textuur;
    };

    const ZEE = 0.5;
    const AARDE_TEXTUREN = {
      goed: maakTextuur((m, d, pool) => {
        if (pool > 0.86 + d * 0.08) return [238, 246, 250];
        if (m < ZEE) return mengen([40, 124, 204], [16, 48, 124], Math.min(1, (ZEE - m) * 4));
        return mengen([62, 150, 70], d > 0.55 ? [140, 120, 72] : [32, 104, 58], Math.min(1, (m - ZEE) * 4));
      }),
      ijs: maakTextuur((m, d) => (m < ZEE ? mengen([190, 224, 240], [226, 242, 250], d) : mengen([232, 240, 246], [196, 214, 228], d))),
      warm: maakTextuur((m, d) => (m < ZEE - 0.06 ? mengen([36, 98, 128], [74, 140, 150], d) : mengen([196, 150, 82], [150, 100, 48], d))),
      kook: maakTextuur((m, d) => {
        if (Math.abs(d - 0.5) < 0.05) return [255, 160, 40];
        return m < ZEE ? mengen([150, 38, 16], [210, 72, 20], d) : mengen([46, 22, 16], [86, 38, 24], d);
      }),
    };
    const zonTextuur = maakTextuur((m, d, pool, r) => {
      const licht = 0.72 + r * 0.42;
      return [Math.min(255, 255 * licht), Math.min(255, 245 * licht), Math.min(255, 225 * licht)];
    });

    const maakRond = (grootte, stops) => {
      const vlak = document.createElement('canvas');
      vlak.width = grootte;
      vlak.height = grootte;
      const ctx = vlak.getContext('2d');
      const helft = grootte / 2;
      const verloop = ctx.createRadialGradient(helft, helft, 0, helft, helft, helft);
      stops.forEach(([plek, alfa]) => verloop.addColorStop(plek, `rgba(255,255,255,${alfa})`));
      ctx.fillStyle = verloop;
      ctx.fillRect(0, 0, grootte, grootte);
      return new THREE.CanvasTexture(vlak);
    };
    const gloedTextuur = maakRond(128, [[0, 1], [0.25, 0.55], [0.6, 0.12], [1, 0]]);
    const deeltjesTextuur = maakRond(32, [[0, 1], [0.5, 0.8], [1, 0]]);

    const sterAantal = lageEnd ? 700 : 1400;
    const sterPosities = new Float32Array(sterAantal * 3);
    for (let i = 0; i < sterAantal; i += 1) {
      const u = Math.random() * 2 - 1;
      const hoek = Math.random() * Math.PI * 2;
      const wortel = Math.sqrt(1 - u * u);
      const afstand = 520 + Math.random() * 60;
      sterPosities[i * 3] = Math.cos(hoek) * wortel * afstand;
      sterPosities[i * 3 + 1] = u * afstand;
      sterPosities[i * 3 + 2] = Math.sin(hoek) * wortel * afstand;
    }
    const sterGeo = new THREE.BufferGeometry();
    sterGeo.setAttribute('position', new THREE.BufferAttribute(sterPosities, 3));
    scene.add(
      new THREE.Points(sterGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, map: deeltjesTextuur, transparent: true, depthWrite: false, alphaTest: 0.05 })),
    );

    const kleurVanTemperatuur = (kelvin) => {
      const t = kelvin / 100;
      let r;
      let g;
      let b;
      if (t <= 66) {
        r = 255;
        g = 99.47 * Math.log(t) - 161.12;
      } else {
        r = 329.7 * Math.pow(t - 60, -0.1332);
        g = 288.12 * Math.pow(t - 60, -0.0755);
      }
      if (t >= 66) b = 255;
      else if (t <= 19) b = 0;
      else b = 138.52 * Math.log(t - 10) - 305.04;
      const kanaal = (v) => begrens(v, 0, 255) / 255;
      return new THREE.Color(kanaal(r), kanaal(g), kanaal(b)).lerp(new THREE.Color(1, 1, 1), 0.18);
    };

    const zonMateriaal = new THREE.MeshBasicMaterial({ map: zonTextuur });
    const zonMesh = new THREE.Mesh(bolGroot, zonMateriaal);
    const zonGloedMateriaal = new THREE.SpriteMaterial({ map: gloedTextuur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const zonGloed = new THREE.Sprite(zonGloedMateriaal);
    scene.add(zonMesh, zonGloed);

    const aardeMateriaal = new THREE.MeshStandardMaterial({ map: AARDE_TEXTUREN.goed, roughness: 0.92, metalness: 0 });
    const aardeMesh = new THREE.Mesh(bolGroot, aardeMateriaal);
    const dampkringMateriaal = new THREE.ShaderMaterial({
      uniforms: { kleur: { value: new THREE.Color(0.45, 0.72, 1) }, sterkte: { value: 1 } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader:
        'uniform vec3 kleur; uniform float sterkte; varying vec3 vN; void main(){ float i = pow(max(0.0, 0.72 - dot(vN, vec3(0.0,0.0,1.0))), 2.4); gl_FragColor = vec4(kleur * i * sterkte * 0.8, 1.0); }',
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const dampkringMesh = new THREE.Mesh(bolKlein, dampkringMateriaal);
    scene.add(aardeMesh, dampkringMesh);

    const leefzoneMesh = new THREE.Mesh(
      new THREE.RingGeometry(1, 2, 96),
      new THREE.MeshBasicMaterial({ color: 0x3fe0a0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
    );
    leefzoneMesh.rotation.x = -Math.PI / 2;
    scene.add(leefzoneMesh);

    const deeltjesPositie = new Float32Array(MAX_DEELTJES * 3);
    const deeltjesKleur = new Float32Array(MAX_DEELTJES * 3);
    const deeltjesBasis = new Float32Array(MAX_DEELTJES * 3);
    const deeltjesSnelheid = new Float32Array(MAX_DEELTJES * 3);
    const deeltjesLeven = new Float32Array(MAX_DEELTJES);
    const deeltjesDuur = new Float32Array(MAX_DEELTJES);
    const deeltjesGeo = new THREE.BufferGeometry();
    deeltjesGeo.setAttribute('position', new THREE.BufferAttribute(deeltjesPositie, 3));
    deeltjesGeo.setAttribute('color', new THREE.BufferAttribute(deeltjesKleur, 3));
    const deeltjes = new THREE.Points(
      deeltjesGeo,
      new THREE.PointsMaterial({ size: 0.9, map: deeltjesTextuur, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    deeltjes.frustumCulled = false;
    scene.add(deeltjes);
    let volgendDeeltje = 0;

    const flitsen = [];
    for (let i = 0; i < MAX_FLITSEN; i += 1) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTextuur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      sprite.visible = false;
      scene.add(sprite);
      flitsen.push({ sprite, leeftijd: 0, duur: 1, grootte: 1, actief: false });
    }

    const rotsGeometrie = (() => {
      const geo = new THREE.IcosahedronGeometry(1, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const f = 0.78 + hasj(pos.getX(i) * 9, pos.getY(i) * 9, pos.getZ(i) * 9) * 0.4;
        pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
      }
      geo.computeVertexNormals();
      return geo;
    })();

    const lichamen = [];
    let zon = null;
    let aarde = null;
    let ruimteSnelheid = 1;
    let gepauzeerd = rustig;
    let meldingTimer = 0;
    let kijkNaar = 'overzicht';
    let zichtbaar = true;
    let laatsteTik = 0;
    let tikTeller = 0;
    let leefzoneSleutel = '';
    let toegepast = { zon: 1, aarde: 1 };

    const cameraDoel = { hoek: 0.6, hoogte: 0.95, afstand: 58 };
    const cameraNu = { hoek: 0.6, hoogte: 0.95, afstand: 58, midden: new THREE.Vector3() };

    const maakSpoor = (kleur) => {
      const posities = new Float32Array(SPOOR_LENGTE * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posities, 3));
      const spoorLijn = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: kleur, transparent: true, opacity: 0.5, depthWrite: false }));
      spoorLijn.frustumCulled = false;
      scene.add(spoorLijn);
      return { posities, geo, lijn: spoorLijn, aantal: 0 };
    };

    const voegToe = (soort, eigenschappen) => {
      const lichaam = { soort, m: 1, r: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), acc: new THREE.Vector3(), mesh: null, spoor: null, glans: null, verwijderd: false, ...eigenschappen };
      lichamen.push(lichaam);
      return lichaam;
    };

    const verwijder = (lichaam) => {
      lichaam.verwijderd = true;
      if (lichaam.soort !== 'zon' && lichaam.soort !== 'aarde' && lichaam.mesh) {
        scene.remove(lichaam.mesh);
        lichaam.mesh.material.dispose();
      }
      if (lichaam.glans) {
        scene.remove(lichaam.glans);
        lichaam.glans.material.dispose();
      }
      if (lichaam.spoor) {
        scene.remove(lichaam.spoor.lijn);
        lichaam.spoor.geo.dispose();
        lichaam.spoor.lijn.material.dispose();
      }
      const plek = lichamen.indexOf(lichaam);
      if (plek !== -1) lichamen.splice(plek, 1);
      if (lichaam === aarde) aarde = null;
    };

    const toonMelding = (tekst) => {
      melding.textContent = tekst;
      melding.hidden = false;
      window.clearTimeout(meldingTimer);
      meldingTimer = window.setTimeout(() => {
        melding.hidden = true;
      }, 5000);
    };

    const zonKracht = () => {
      const verhouding = Number(velden.zonGrootte.value);
      return verhouding * verhouding * Math.pow(Number(velden.zonTemperatuur.value) / ZON_TEMPERATUUR, 4);
    };

    const broeikas = () => BROEI_AARDE * Math.pow(Number(velden.aardeDampkring.value) / BROEI_PUNT, BROEI_MACHT);

    const afstandTotZon = () => aarde.pos.distanceTo(zon.pos);

    const temperatuurAarde = () => {
      const afstand = Math.max(0.01, afstandTotZon() / AE);
      return (ONDERGRENS_K * Math.pow(zonKracht(), 0.25)) / Math.sqrt(afstand) + broeikas() - KELVIN;
    };

    const toestand = (c) => {
      if (c < IJS_GRENS) return 'ijs';
      if (c <= WARM_GRENS) return 'goed';
      if (c < KOOK_GRENS) return 'warm';
      return 'kook';
    };

    const zetCirkelBaan = (lichaam, richting) => {
      const straal = new THREE.Vector3().subVectors(lichaam.pos, zon.pos);
      straal.y = 0;
      let lengte = straal.length();
      if (lengte < 0.001) {
        straal.set(1, 0, 0);
        lengte = 1;
      }
      straal.divideScalar(lengte);
      const tangent = new THREE.Vector3(-straal.z, 0, straal.x).multiplyScalar(richting);
      const snelheid = Math.sqrt((G * (zon.m + lichaam.m)) / lengte);
      lichaam.vel.copy(zon.vel).addScaledVector(tangent, snelheid);
    };

    const draairichting = (lichaam) => {
      const rel = new THREE.Vector3().subVectors(lichaam.pos, zon.pos);
      const relV = new THREE.Vector3().subVectors(lichaam.vel, zon.vel);
      return rel.z * relV.x - rel.x * relV.z < 0 ? -1 : 1;
    };

    const maakZon = () => {
      zon = voegToe('zon', { m: ZON_MASSA, r: ZON_STRAAL, mesh: zonMesh });
    };

    const maakAarde = () => {
      aarde = voegToe('aarde', { m: AARDE_MASSA, r: AARDE_STRAAL, mesh: aardeMesh, spoor: maakSpoor(0x6fb4ff) });
      aarde.pos.set(AE, 0, 0);
      zetCirkelBaan(aarde, 1);
      zon.vel.copy(aarde.vel).multiplyScalar(-aarde.m / zon.m);
    };

    const flits = (positie, grootte, kleur, duur) => {
      const vrij = flitsen.find((f) => !f.actief) || flitsen[0];
      vrij.actief = true;
      vrij.leeftijd = 0;
      vrij.duur = duur;
      vrij.grootte = grootte;
      vrij.sprite.position.copy(positie);
      vrij.sprite.material.color.set(kleur);
      vrij.sprite.visible = true;
    };

    const spuit = (positie, snelheidMiddel, aantal, kleuren, grootte, meebeweging) => {
      const echt = Math.max(4, Math.round(aantal * (rustig ? 0.35 : 1) * (kwaliteit >= 2 ? 0.6 : 1)));
      for (let n = 0; n < echt; n += 1) {
        const i = volgendDeeltje;
        volgendDeeltje = (volgendDeeltje + 1) % MAX_DEELTJES;
        const richting = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        const snelheid = snelheidMiddel * (0.3 + Math.random() * 0.9);
        const kleur = new THREE.Color(kleuren[Math.floor(Math.random() * kleuren.length)]);
        deeltjesPositie[i * 3] = positie.x + richting.x * grootte * 0.4;
        deeltjesPositie[i * 3 + 1] = positie.y + richting.y * grootte * 0.4;
        deeltjesPositie[i * 3 + 2] = positie.z + richting.z * grootte * 0.4;
        deeltjesSnelheid[i * 3] = richting.x * snelheid + meebeweging.x;
        deeltjesSnelheid[i * 3 + 1] = richting.y * snelheid + meebeweging.y;
        deeltjesSnelheid[i * 3 + 2] = richting.z * snelheid + meebeweging.z;
        deeltjesBasis[i * 3] = kleur.r;
        deeltjesBasis[i * 3 + 1] = kleur.g;
        deeltjesBasis[i * 3 + 2] = kleur.b;
        deeltjesDuur[i] = 1.4 + Math.random() * 1.8;
        deeltjesLeven[i] = deeltjesDuur[i];
      }
    };

    const explosie = (positie, kracht, kleuren, meebeweging) => {
      flits(positie, 2 + kracht * 3.2, kleuren[0], rustig ? 0.5 : 1);
      spuit(positie, 3 + kracht * 3.5, Math.round(30 + kracht * 90), kleuren, kracht, meebeweging);
    };

    const botsing = (a, b) => {
      const groot = a.m >= b.m ? a : b;
      const klein = groot === a ? b : a;
      const raakpunt = new THREE.Vector3().lerpVectors(groot.pos, klein.pos, groot.r / (groot.r + klein.r));
      const relatief = new THREE.Vector3().subVectors(klein.vel, groot.vel).length();

      if (groot.soort === 'zon') {
        explosie(raakpunt, Math.min(3, 0.6 + klein.r), [0xffd36b, 0xff8a1f, 0xffffff], groot.vel);
        groot.m += klein.m;
        if (klein === aarde) {
          toonMelding('De Aarde is door de zon opgeslokt.');
        } else {
          toonMelding(klein.soort === 'planeet' ? 'De planeet is in de zon gevallen.' : 'Het is in de zon verbrand.');
        }
        verwijder(klein);
        return;
      }

      const raaktAarde = groot === aarde || klein === aarde;

      const bewegingsEnergie = 0.5 * klein.m * relatief * relatief;
      const bindingsEnergie = (0.55 * G * groot.m * groot.m) / groot.r;

      if (bewegingsEnergie > bindingsEnergie) {
        const kracht = Math.min(3.5, 1 + Math.sqrt(bewegingsEnergie / Math.max(0.05, bindingsEnergie)) * 0.5);
        explosie(raakpunt, kracht, raaktAarde ? [0xffb347, 0x6fb4ff, 0xffffff, 0xff5a1f] : [0xffcf80, 0xff7a2a, 0xffffff], groot.vel);
        flits(raakpunt, 6 * kracht, 0xff9a40, rustig ? 0.6 : 1.6);
        toonMelding(raaktAarde ? 'Wat een knal! De Aarde is uit elkaar gespat.' : 'Twee hemellichamen zijn uit elkaar gespat.');
        verwijder(klein);
        verwijder(groot);
        return;
      }

      const totaal = groot.m + klein.m;
      groot.vel.multiplyScalar(groot.m / totaal).addScaledVector(klein.vel, klein.m / totaal);
      groot.m = totaal;
      explosie(raakpunt, Math.min(1.4, 0.35 + klein.r * 0.8), [0xffcf80, 0xff7a2a, 0xffffff], groot.vel);
      verwijder(klein);
      if (raaktAarde) toonMelding('Inslag! De Aarde is geraakt en komt daardoor iets uit zijn baan.');
    };

    const versnellingen = () => {
      for (let i = 0; i < lichamen.length; i += 1) lichamen[i].acc.set(0, 0, 0);
      for (let i = 0; i < lichamen.length; i += 1) {
        const a = lichamen[i];
        for (let j = i + 1; j < lichamen.length; j += 1) {
          const b = lichamen[j];
          const dx = b.pos.x - a.pos.x;
          const dy = b.pos.y - a.pos.y;
          const dz = b.pos.z - a.pos.z;
          const kwadraat = dx * dx + dy * dy + dz * dz + 0.04;
          const factor = G / (kwadraat * Math.sqrt(kwadraat));
          a.acc.x += dx * factor * b.m;
          a.acc.y += dy * factor * b.m;
          a.acc.z += dz * factor * b.m;
          b.acc.x -= dx * factor * a.m;
          b.acc.y -= dy * factor * a.m;
          b.acc.z -= dz * factor * a.m;
        }
      }
    };

    const stap = (dt) => {
      versnellingen();
      for (let i = 0; i < lichamen.length; i += 1) {
        const l = lichamen[i];
        l.vel.addScaledVector(l.acc, dt * 0.5);
        l.pos.addScaledVector(l.vel, dt);
      }
      versnellingen();
      for (let i = 0; i < lichamen.length; i += 1) lichamen[i].vel.addScaledVector(lichamen[i].acc, dt * 0.5);
      for (let i = 0; i < lichamen.length; i += 1) {
        for (let j = i + 1; j < lichamen.length; j += 1) {
          const a = lichamen[i];
          const b = lichamen[j];
          if (a && b && !a.verwijderd && !b.verwijderd && a.pos.distanceTo(b.pos) < a.r + b.r) botsing(a, b);
        }
      }
    };

    const schrijfSpoor = (lichaam) => {
      const spoor = lichaam.spoor;
      if (!spoor) return;
      const p = spoor.posities;
      if (spoor.aantal < SPOOR_LENGTE) spoor.aantal += 1;
      else p.copyWithin(0, 3);
      const eind = (spoor.aantal - 1) * 3;
      p[eind] = lichaam.pos.x;
      p[eind + 1] = lichaam.pos.y;
      p[eind + 2] = lichaam.pos.z;
      for (let k = spoor.aantal; k < SPOOR_LENGTE; k += 1) {
        p[k * 3] = lichaam.pos.x;
        p[k * 3 + 1] = lichaam.pos.y;
        p[k * 3 + 2] = lichaam.pos.z;
      }
      spoor.geo.attributes.position.needsUpdate = true;
    };

    const maakLos = (kleur, straal, soort, massa) => {
      const mesh = new THREE.Mesh(soort === 'planeet' ? bolKlein : rotsGeometrie, new THREE.MeshStandardMaterial({ color: kleur, roughness: 0.95, flatShading: soort !== 'planeet' }));
      mesh.scale.setScalar(straal);
      scene.add(mesh);
      return voegToe(soort, { m: massa, r: straal, mesh, spoor: maakSpoor(kleur) });
    };

    const schietOp = (soort) => {
      if (!aarde) return;
      const losse = lichamen.filter((l) => l.soort !== 'zon' && l.soort !== 'aarde');
      if (losse.length >= MAX_LOSSE) verwijder(losse[0]);
      const hoek = Math.random() * Math.PI * 2;
      const richting = new THREE.Vector3(Math.cos(hoek), (Math.random() - 0.5) * 0.6, Math.sin(hoek)).normalize();
      const afstand = soort === 'planeet' ? 12 : 9;
      const snelheid = soort === 'planeet' ? 6 : 7;
      let lichaam;
      if (soort === 'asteroide') lichaam = maakLos(0x9a8b7a, 0.34, 'asteroide', 0.002);
      else if (soort === 'komeet') lichaam = maakLos(0xcfe9ff, 0.3, 'komeet', 0.001);
      else lichaam = maakLos(0xc7794a, 0.8, 'planeet', 0.8);
      lichaam.pos.copy(aarde.pos).addScaledVector(richting, afstand + aarde.r);
      const mik = aarde.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6));
      lichaam.vel.copy(aarde.vel).addScaledVector(mik.sub(lichaam.pos).normalize(), snelheid);
      if (soort === 'komeet') {
        const glans = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedTextuur, color: 0xbfe6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
        glans.scale.setScalar(2.6);
        scene.add(glans);
        lichaam.glans = glans;
      }
      toonMelding(soort === 'planeet' ? 'Een planeet raast op de Aarde af.' : soort === 'komeet' ? 'Een komeet komt eraan.' : 'Een asteroïde komt eraan.');
    };

    const bijwerkenLeefzone = () => {
      const kracht = Math.pow(zonKracht(), 0.25);
      const afstandVoor = (c, onbegrensd) => {
        const noemer = c + KELVIN - broeikas();
        return noemer > 0 ? AE * Math.pow((ONDERGRENS_K * kracht) / noemer, 2) : onbegrensd;
      };
      const binnen = Math.max(0.5, afstandVoor(WARM_GRENS, Infinity));
      const buiten = Math.min(400, afstandVoor(IJS_GRENS, 400));
      const sleutel = `${binnen.toFixed(1)}-${buiten.toFixed(1)}`;
      if (sleutel === leefzoneSleutel) return;
      leefzoneSleutel = sleutel;
      if (!Number.isFinite(binnen) || buiten <= binnen) {
        leefzoneMesh.visible = false;
        return;
      }
      leefzoneMesh.geometry.dispose();
      leefzoneMesh.geometry = new THREE.RingGeometry(binnen, buiten, 96);
      leefzoneMesh.visible = leefzoneVeld.checked;
    };

    const tekstMassa = (factor, eenheid) => (Math.abs(factor - 1) < 0.015 ? `Normaal (${eenheid})` : `${getal.format(factor)} keer zo zwaar`);

    const bijwerkenUitvoer = () => {
      const zonFactor = Math.pow(10, Number(velden.zonMassa.value));
      const aardeFactor = Math.pow(10, Number(velden.aardeMassa.value));
      const zonGrootte = Number(velden.zonGrootte.value);
      const aardeGrootte = Number(velden.aardeGrootte.value);
      const temp = Number(velden.zonTemperatuur.value);
      const afstandMln = Number(velden.aardeAfstand.value);
      const dikte = Number(velden.aardeDampkring.value);

      uitvoer.zonMassa.value = tekstMassa(zonFactor, 'zoals onze zon');
      uitvoer.zonGrootte.value = `${gehele.format(ZON_KM * zonGrootte)} km${Math.abs(zonGrootte - 1) < 0.03 ? ' (zoals onze zon)' : ''}`;
      uitvoer.zonTemperatuur.value = `${gehele.format(temp)} graden${Math.abs(temp - 5800) < 150 ? ' (zoals onze zon)' : ''}`;
      uitvoer.aardeMassa.value = tekstMassa(aardeFactor, 'zoals de Aarde');
      uitvoer.aardeGrootte.value = `${gehele.format(AARDE_KM * aardeGrootte)} km${Math.abs(aardeGrootte - 1) < 0.03 ? ' (zoals de Aarde)' : ''}`;
      uitvoer.aardeAfstand.value = `${gehele.format(afstandMln)} miljoen km${Math.abs(afstandMln - 150) < 2 ? ' (zoals de Aarde)' : ''}`;
      uitvoer.aardeDampkring.value = dikte < 0.05 ? 'Geen dampkring' : dikte < 2 ? 'Heel dun' : dikte < 4 ? 'Gewoon, zoals de Aarde' : dikte < 7 ? 'Dik' : 'Heel dik';
      Object.keys(velden).forEach((naam) => velden[naam].setAttribute('aria-valuetext', uitvoer[naam].value));

      zonInfo.textContent = `Stralingskracht: ${getal.format(zonKracht())} keer die van onze zon.${zonFactor > 3 ? ' Een zware zon trekt de Aarde harder aan.' : ''}`;
      if (aarde) {
        const g = (9.8 * aardeFactor) / (aardeGrootte * aardeGrootte);
        aardeInfo.textContent = `Zwaartekracht op de grond: ${getal.format(g)} m/s². Op de echte Aarde is dat 9,8.`;
      } else {
        aardeInfo.textContent = 'De Aarde is er niet meer.';
      }
    };

    const bijwerkenMeting = () => {
      if (!aarde) {
        graden.textContent = '–';
        markering.style.left = '0%';
        uitleg.textContent = TEKSTEN.weg;
        return;
      }
      const c = temperatuurAarde();
      const stand = toestand(c);
      markering.style.left = `${begrens((c - MIN_GRADEN) / (MAX_GRADEN - MIN_GRADEN), 0, 1) * 100}%`;
      graden.textContent = `${gehele.format(Math.round(c))} °C`;
      uitleg.textContent = TEKSTEN[stand];
      const textuur = AARDE_TEXTUREN[stand];
      if (aardeMateriaal.map !== textuur) {
        aardeMateriaal.map = textuur;
        aardeMateriaal.needsUpdate = true;
      }
      const kleur = { ijs: [0.75, 0.9, 1], goed: [0.45, 0.72, 1], warm: [1, 0.78, 0.45], kook: [1, 0.35, 0.15] }[stand];
      dampkringMateriaal.uniforms.kleur.value.setRGB(kleur[0], kleur[1], kleur[2]);
      dampkringMateriaal.uniforms.sterkte.value = 0.35 + Number(velden.aardeDampkring.value) * 0.09;
    };

    const synchroniseerAfstandVeld = () => {
      if (!aarde || document.activeElement === velden.aardeAfstand) return;
      const mln = afstandTotZon() * MLN_KM_PER_EENHEID;
      velden.aardeAfstand.value = String(Math.round(begrens(mln, 45, 400)));
      uitvoer.aardeAfstand.value = `${gehele.format(mln)} miljoen km${Math.abs(mln - 150) < 2 ? ' (zoals de Aarde)' : ''}`;
    };

    const pasEigenschappenToe = () => {
      const zonFactor = Math.pow(10, Number(velden.zonMassa.value));
      if (Math.abs(zonFactor - toegepast.zon) > 1e-6) {
        const nieuweMassa = ZON_MASSA * zonFactor;
        if (netjesVeld.checked) {
          const schaal = Math.sqrt(nieuweMassa / zon.m);
          lichamen.forEach((l) => {
            if (l !== zon) l.vel.copy(zon.vel).add(new THREE.Vector3().subVectors(l.vel, zon.vel).multiplyScalar(schaal));
          });
        }
        zon.m = nieuweMassa;
        toegepast.zon = zonFactor;
      }
      zon.r = ZON_STRAAL * Number(velden.zonGrootte.value);
      zon.mesh.scale.setScalar(zon.r);
      const kleur = kleurVanTemperatuur(Number(velden.zonTemperatuur.value));
      zonMateriaal.color.copy(kleur);
      zonGloedMateriaal.color.copy(kleur);
      zonLicht.color.copy(kleur);
      const kracht = zonKracht();
      zonLicht.intensity = 1.8 + Math.min(4, Math.pow(kracht, 0.25) * 1.2);
      zonGloed.scale.setScalar(zon.r * (4.2 + Math.min(3, Math.pow(kracht, 0.2))));
      zonGloedMateriaal.opacity = Math.min(1, 0.55 + Math.pow(kracht, 0.15) * 0.25);
      if (aarde) {
        const aardeFactor = Math.pow(10, Number(velden.aardeMassa.value));
        if (Math.abs(aardeFactor - toegepast.aarde) > 1e-6) {
          aarde.m = AARDE_MASSA * aardeFactor;
          toegepast.aarde = aardeFactor;
        }
        aarde.r = AARDE_STRAAL * Number(velden.aardeGrootte.value);
        aarde.mesh.scale.setScalar(aarde.r);
        dampkringMesh.scale.setScalar(aarde.r * 1.14);
      }
      bijwerkenLeefzone();
    };

    const zetAfstand = () => {
      if (!aarde) return;
      const nieuw = Number(velden.aardeAfstand.value) / MLN_KM_PER_EENHEID;
      const rel = new THREE.Vector3().subVectors(aarde.pos, zon.pos);
      rel.y = 0;
      if (rel.length() < 0.001) rel.set(1, 0, 0);
      rel.normalize().multiplyScalar(nieuw);
      const richting = draairichting(aarde);
      aarde.pos.copy(zon.pos).add(rel);
      if (netjesVeld.checked) zetCirkelBaan(aarde, richting);
      aarde.spoor.aantal = 0;
    };

    let stilgezet = false;

    const zetStilStand = (stand) => {
      stilgezet = stand;
      stilzettenKnop.setAttribute('aria-pressed', String(stand));
      stilzettenKnop.textContent = stand ? 'Aarde weer laten draaien' : 'Aarde stilzetten';
    };

    const wisselDraaien = () => {
      if (!aarde) return;
      if (stilgezet) {
        const richting = draairichting(aarde);
        aarde.pos.y = 0;
        zetCirkelBaan(aarde, richting);
        aarde.spoor.aantal = 0;
        zetStilStand(false);
        toonMelding('De Aarde draait weer rond de zon.');
        return;
      }
      aarde.vel.copy(zon.vel);
      zetStilStand(true);
      toonMelding('De Aarde staat stil. Nu trekt de zon hem naar zich toe.');
    };

    const zetKnoppen = () => {
      const bestaat = Boolean(aarde);
      aardeKnoppen.forEach((knop) => {
        knop.disabled = !bestaat;
      });
      ['aardeMassa', 'aardeGrootte', 'aardeAfstand'].forEach((naam) => {
        velden[naam].disabled = !bestaat;
      });
    };

    const kiesDoel = (nieuw) => {
      tabs.forEach((knop) => knop.setAttribute('aria-pressed', String(knop.dataset.doel === nieuw)));
      paneelZon.hidden = nieuw !== 'zon';
      paneelAarde.hidden = nieuw !== 'aarde';
    };

    const kiesKijk = (nieuw) => {
      kijkNaar = nieuw;
      kijkKnoppen.forEach((knop) => knop.setAttribute('aria-pressed', String(knop.dataset.kijk === nieuw)));
      cameraDoel.afstand = nieuw === 'aarde' ? 8.5 : 58;
    };

    const opnieuw = () => {
      lichamen.slice().forEach((l) => {
        if (l.soort !== 'zon') verwijder(l);
      });
      zon.pos.set(0, 0, 0);
      zon.vel.set(0, 0, 0);
      zon.m = ZON_MASSA;
      toegepast = { zon: 1, aarde: 1 };
      velden.zonMassa.value = '0';
      velden.zonGrootte.value = '1';
      velden.zonTemperatuur.value = '5800';
      velden.aardeMassa.value = '0';
      velden.aardeGrootte.value = '1';
      velden.aardeAfstand.value = '150';
      velden.aardeDampkring.value = '3';
      maakAarde();
      pasEigenschappenToe();
      bijwerkenUitvoer();
      bijwerkenMeting();
      zetKnoppen();
      zetStilStand(false);
      melding.hidden = true;
      kiesKijk(kijkNaar);
    };

    const middenVoorCamera = () => {
      const midden = new THREE.Vector3();
      if (kijkNaar === 'aarde' && aarde) return midden.copy(aarde.pos);
      let massa = 0;
      lichamen.forEach((l) => {
        if (l.soort === 'zon' || l.soort === 'aarde') {
          midden.addScaledVector(l.pos, l.m);
          massa += l.m;
        }
      });
      return massa > 0 ? midden.divideScalar(massa) : midden;
    };

    const werkCameraBij = (dt, direct) => {
      const glad = direct ? 1 : 1 - Math.exp(-dt * 6);
      cameraNu.hoek += (cameraDoel.hoek - cameraNu.hoek) * glad;
      cameraNu.hoogte += (cameraDoel.hoogte - cameraNu.hoogte) * glad;
      cameraNu.afstand += (cameraDoel.afstand - cameraNu.afstand) * glad;
      cameraNu.midden.lerp(middenVoorCamera(), direct ? 1 : 1 - Math.exp(-dt * 4));
      const sinus = Math.sin(cameraNu.hoogte);
      camera.position.set(
        cameraNu.midden.x + cameraNu.afstand * sinus * Math.cos(cameraNu.hoek),
        cameraNu.midden.y + cameraNu.afstand * Math.cos(cameraNu.hoogte),
        cameraNu.midden.z + cameraNu.afstand * sinus * Math.sin(cameraNu.hoek),
      );
      camera.lookAt(cameraNu.midden);
    };

    const pas = () => {
      const breedte = Math.max(1, podium.clientWidth);
      const hoogte = Math.max(1, podium.clientHeight);
      renderer.setPixelRatio(PIXELS[kwaliteit]);
      renderer.setSize(breedte, hoogte, false);
      camera.aspect = breedte / hoogte;
      camera.fov = breedte / hoogte < 0.9 ? 62 : 45;
      camera.updateProjectionMatrix();
    };

    const bijwerkenDeeltjes = (dt) => {
      for (let i = 0; i < MAX_DEELTJES; i += 1) {
        if (deeltjesLeven[i] <= 0) {
          deeltjesKleur[i * 3] = 0;
          deeltjesKleur[i * 3 + 1] = 0;
          deeltjesKleur[i * 3 + 2] = 0;
          continue;
        }
        deeltjesLeven[i] -= dt;
        const rest = Math.max(0, deeltjesLeven[i] / deeltjesDuur[i]);
        for (let as = 0; as < 3; as += 1) {
          deeltjesPositie[i * 3 + as] += deeltjesSnelheid[i * 3 + as] * dt;
          deeltjesKleur[i * 3 + as] = deeltjesBasis[i * 3 + as] * rest;
        }
      }
      deeltjesGeo.attributes.position.needsUpdate = true;
      deeltjesGeo.attributes.color.needsUpdate = true;
    };

    const bijwerkenFlitsen = (dt) => {
      flitsen.forEach((f) => {
        if (!f.actief) return;
        f.leeftijd += dt;
        const deel = f.leeftijd / f.duur;
        if (deel >= 1) {
          f.actief = false;
          f.sprite.visible = false;
          return;
        }
        f.sprite.scale.setScalar(f.grootte * (0.4 + deel * 1.6));
        f.sprite.material.opacity = Math.pow(1 - deel, 1.6);
      });
    };

    let langzaam = 0;
    const bewaakSnelheid = (dt) => {
      if (kwaliteit >= PIXELS.length - 1) return;
      langzaam = dt > 0.034 ? langzaam + 1 : Math.max(0, langzaam - 1);
      if (langzaam > 80) {
        langzaam = 0;
        kwaliteit += 1;
        pas();
      }
    };

    const tik = (nu) => {
      window.requestAnimationFrame(tik);
      if (!zichtbaar || document.hidden) {
        laatsteTik = nu;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (nu - laatsteTik) / 1000));
      laatsteTik = nu;
      bewaakSnelheid(dt);

      if (!gepauzeerd) {
        const simDt = dt * ruimteSnelheid;
        const stappen = Math.max(1, Math.ceil(simDt / 0.012));
        for (let n = 0; n < stappen; n += 1) stap(simDt / stappen);
        if (aarde) aardeMesh.rotation.y += simDt * 1.6;
        zonMesh.rotation.y += simDt * 0.12;
      }

      lichamen.slice().forEach((l) => {
        if (l.soort !== 'zon' && l.pos.distanceTo(zon.pos) > WEG_AFSTAND) {
          if (l === aarde) toonMelding('De Aarde vliegt de ruimte in.');
          verwijder(l);
        }
      });

      lichamen.forEach((l) => {
        l.mesh.position.copy(l.pos);
        if (l.glans) l.glans.position.copy(l.pos);
      });
      if (aarde) dampkringMesh.position.copy(aarde.pos);
      zonGloed.position.copy(zon.pos);
      zonLicht.position.copy(zon.pos);
      leefzoneMesh.position.copy(zon.pos);
      dampkringMesh.visible = Boolean(aarde);
      aardeMesh.visible = Boolean(aarde);

      tikTeller += 1;
      if (tikTeller % 3 === 0) {
        lichamen.forEach((l) => {
          if (!l.spoor) return;
          if (!gepauzeerd) schrijfSpoor(l);
          l.spoor.lijn.visible = sporenVeld.checked;
        });
      }
      if (tikTeller % 8 === 0) {
        bijwerkenMeting();
        synchroniseerAfstandVeld();
        zetKnoppen();
      }

      bijwerkenDeeltjes(dt);
      bijwerkenFlitsen(dt);
      werkCameraBij(dt, rustig);
      renderer.render(scene, camera);
    };

    const aanrakingen = new Map();
    let knijpAfstand = 0;

    const afstandTussen = () => {
      const [een, twee] = Array.from(aanrakingen.values());
      return Math.hypot(een.x - twee.x, een.y - twee.y);
    };

    doek.addEventListener('pointerdown', (gebeurtenis) => {
      doek.setPointerCapture(gebeurtenis.pointerId);
      aanrakingen.set(gebeurtenis.pointerId, { x: gebeurtenis.clientX, y: gebeurtenis.clientY });
      if (aanrakingen.size === 2) knijpAfstand = afstandTussen();
    });

    doek.addEventListener('pointermove', (gebeurtenis) => {
      const vorige = aanrakingen.get(gebeurtenis.pointerId);
      if (!vorige) return;
      aanrakingen.set(gebeurtenis.pointerId, { x: gebeurtenis.clientX, y: gebeurtenis.clientY });
      if (aanrakingen.size === 2) {
        const nieuw = afstandTussen();
        if (knijpAfstand > 0 && nieuw > 0) cameraDoel.afstand = begrens(cameraDoel.afstand * (knijpAfstand / nieuw), CAMERA_MIN, CAMERA_MAX);
        knijpAfstand = nieuw;
        return;
      }
      cameraDoel.hoek -= (gebeurtenis.clientX - vorige.x) * 0.006;
      cameraDoel.hoogte = begrens(cameraDoel.hoogte - (gebeurtenis.clientY - vorige.y) * 0.006, 0.12, Math.PI - 0.12);
    });

    const laatLos = (gebeurtenis) => {
      aanrakingen.delete(gebeurtenis.pointerId);
      knijpAfstand = 0;
    };
    doek.addEventListener('pointerup', laatLos);
    doek.addEventListener('pointercancel', laatLos);

    doek.addEventListener(
      'wheel',
      (gebeurtenis) => {
        gebeurtenis.preventDefault();
        cameraDoel.afstand = begrens(cameraDoel.afstand * Math.exp(gebeurtenis.deltaY * 0.0012), CAMERA_MIN, CAMERA_MAX);
      },
      { passive: false },
    );

    const zoomStap = (factor) => {
      cameraDoel.afstand = begrens(cameraDoel.afstand * factor, CAMERA_MIN, CAMERA_MAX);
    };
    const zoomIn = document.getElementById('sb-zoom-in');
    const zoomUit = document.getElementById('sb-zoom-uit');
    const zoomReset = document.getElementById('sb-zoom-reset');
    if (zoomIn) zoomIn.addEventListener('click', () => zoomStap(0.8));
    if (zoomUit) zoomUit.addEventListener('click', () => zoomStap(1.25));
    if (zoomReset) {
      zoomReset.addEventListener('click', () => {
        Object.assign(cameraDoel, { hoek: 0.6, hoogte: 0.95, afstand: kijkNaar === 'aarde' ? 8.5 : 58 });
      });
    }

    doek.addEventListener('keydown', (gebeurtenis) => {
      const toets = gebeurtenis.key;
      if (toets === 'ArrowLeft') cameraDoel.hoek += 0.12;
      else if (toets === 'ArrowRight') cameraDoel.hoek -= 0.12;
      else if (toets === 'ArrowUp') cameraDoel.hoogte = begrens(cameraDoel.hoogte - 0.1, 0.12, Math.PI - 0.12);
      else if (toets === 'ArrowDown') cameraDoel.hoogte = begrens(cameraDoel.hoogte + 0.1, 0.12, Math.PI - 0.12);
      else if (toets === '+' || toets === '=') cameraDoel.afstand = begrens(cameraDoel.afstand * 0.85, CAMERA_MIN, CAMERA_MAX);
      else if (toets === '-') cameraDoel.afstand = begrens(cameraDoel.afstand / 0.85, CAMERA_MIN, CAMERA_MAX);
      else return;
      gebeurtenis.preventDefault();
    });

    const naSchuif = (opAfstand) => {
      pasEigenschappenToe();
      if (opAfstand) zetAfstand();
      bijwerkenUitvoer();
      bijwerkenMeting();
    };

    ['zonMassa', 'zonGrootte', 'zonTemperatuur', 'aardeMassa', 'aardeGrootte', 'aardeDampkring'].forEach((naam) => {
      velden[naam].addEventListener('input', () => naSchuif(false));
    });
    velden.aardeAfstand.addEventListener('input', () => naSchuif(true));

    tabs.forEach((knop) => knop.addEventListener('click', () => kiesDoel(knop.dataset.doel)));
    kijkKnoppen.forEach((knop) => knop.addEventListener('click', () => kiesKijk(knop.dataset.kijk)));
    leefzoneVeld.addEventListener('change', () => {
      leefzoneMesh.visible = leefzoneVeld.checked;
      leefzoneSleutel = '';
      bijwerkenLeefzone();
    });
    asteroideKnop.addEventListener('click', () => schietOp('asteroide'));
    komeetKnop.addEventListener('click', () => schietOp('komeet'));
    planeetKnop.addEventListener('click', () => schietOp('planeet'));
    stilzettenKnop.addEventListener('click', wisselDraaien);
    opnieuwKnop.addEventListener('click', opnieuw);

    const zetPauze = (stand) => {
      gepauzeerd = stand;
      pauzeKnop.setAttribute('aria-pressed', String(stand));
      pauzeKnop.textContent = stand ? 'Verder' : 'Pauze';
    };
    pauzeKnop.addEventListener('click', () => zetPauze(!gepauzeerd));

    let snelheidIndex = 1;
    snelheidKnop.addEventListener('click', () => {
      snelheidIndex = (snelheidIndex + 1) % SNELHEDEN.length;
      ruimteSnelheid = SNELHEDEN[snelheidIndex].factor;
      snelheidKnop.textContent = `Snelheid: ${SNELHEDEN[snelheidIndex].naam}`;
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((rijen) => {
        zichtbaar = rijen.some((rij) => rij.isIntersecting);
      }).observe(podium);
    }
    if ('ResizeObserver' in window) new ResizeObserver(pas).observe(podium);
    else window.addEventListener('resize', pas);

    doek.addEventListener('webglcontextlost', (gebeurtenis) => {
      gebeurtenis.preventDefault();
      terugval();
    });

    maakZon();
    maakAarde();
    pasEigenschappenToe();
    bijwerkenUitvoer();
    bijwerkenMeting();
    zetKnoppen();
    zetPauze(rustig);
    kiesDoel('zon');
    pas();
    werkCameraBij(0, true);
    Object.keys(AARDE_TEXTUREN).forEach((naam) => renderer.initTexture(AARDE_TEXTUREN[naam]));
    window.requestAnimationFrame((nu) => {
      laatsteTik = nu;
      tik(nu);
    });
  };

  laadThree()
    .then(() => {
      try {
        start();
      } catch (fout) {
        terugval();
      }
    })
    .catch(terugval);
})();
