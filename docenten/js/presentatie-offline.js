const PresentatieOffline = (() => {
  const CACHE = 'presentatie-media-v1';
  const OPSLAG = 'presentatie-voorbereid';
  const SLEUTELS = ['src', 'poster'];

  const lees = () => {
    try {
      return JSON.parse(localStorage.getItem(OPSLAG) || '{}');
    } catch (fout) {
      void fout;
      return {};
    }
  };

  const schrijf = (waarde) => {
    try {
      localStorage.setItem(OPSLAG, JSON.stringify(waarde));
    } catch (fout) {
      void fout;
    }
  };

  const bestanden = (waarde, bron, uit = new Set()) => {
    if (Array.isArray(waarde)) {
      waarde.forEach((deel) => bestanden(deel, bron, uit));
    } else if (waarde && typeof waarde === 'object') {
      Object.entries(waarde).forEach(([sleutel, deel]) => {
        if (SLEUTELS.includes(sleutel) && typeof deel === 'string' && deel) uit.add(new URL(bron(deel), location.href).href);
        else bestanden(deel, bron, uit);
      });
    }
    return uit;
  };

  const ondersteund = () => typeof caches !== 'undefined' && 'serviceWorker' in navigator;

  const registreer = () => {
    if (!ondersteund()) return;
    navigator.serviceWorker.register('../presentatie-sw.js').catch(() => {});
  };

  const statusTekst = (id) => {
    if (!ondersteund()) return 'Voorbereiden werkt niet in deze browser.';
    const gegevens = lees()[id];
    if (!gegevens) return 'Nog niet voorbereid.';
    return gegevens.mislukt ? `${gegevens.klaar} van ${gegevens.totaal} bestanden klaar.` : `Klaar: ${gegevens.totaal} bestanden staan in je browser.`;
  };

  const bereid = async (aflevering, bron, melding) => {
    if (!ondersteund()) {
      melding(statusTekst(aflevering.id));
      return;
    }
    const lijst = [...bestanden(aflevering.dias, bron)];
    if (!lijst.length) {
      melding('Deze aflevering heeft geen beelden of filmpjes om voor te bereiden.');
      return;
    }
    const opslag = await caches.open(CACHE);
    let klaar = 0;
    let mislukt = 0;
    for (const adres of lijst) {
      melding(`Bezig… ${klaar + mislukt} van ${lijst.length}`);
      try {
        if (await opslag.match(adres, { ignoreVary: true })) {
          klaar += 1;
        } else {
          const antwoord = await fetch(adres, { mode: 'cors' });
          if (!antwoord.ok) throw new Error('status');
          await opslag.put(adres, antwoord);
          klaar += 1;
        }
      } catch (fout) {
        void fout;
        mislukt += 1;
      }
    }
    const alles = lees();
    alles[aflevering.id] = { totaal: lijst.length, klaar, mislukt, tijd: Date.now() };
    schrijf(alles);
    melding(mislukt ? `${klaar} van ${lijst.length} bestanden klaar. De rest laadt gewoon online.` : `Klaar: ${klaar} bestanden staan in je browser.`);
  };

  return { registreer, bereid, statusTekst, bestanden };
})();
