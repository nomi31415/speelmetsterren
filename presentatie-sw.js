const CACHE = 'presentatie-media-v1';
const MEDIA = /\.(jpe?g|png|webp|gif|svg|mp4)(\?|$)/i;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (gebeurtenis) => {
  gebeurtenis.waitUntil(self.clients.claim());
});

const metBereik = async (verzoek, antwoord) => {
  const bereik = /bytes=(\d*)-(\d*)/.exec(verzoek.headers.get('range') || '');
  if (!bereik) return antwoord;
  const blob = await antwoord.blob();
  const totaal = blob.size;
  const begin = bereik[1] ? Number(bereik[1]) : Math.max(0, totaal - Number(bereik[2]));
  const eind = bereik[1] && bereik[2] ? Math.min(Number(bereik[2]), totaal - 1) : totaal - 1;
  return new Response(blob.slice(begin, eind + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': antwoord.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${begin}-${eind}/${totaal}`,
      'Content-Length': String(eind - begin + 1),
    },
  });
};

const antwoord = async (verzoek) => {
  const opslag = await caches.open(CACHE);
  const gevonden = await opslag.match(verzoek.url, { ignoreVary: true });
  if (!gevonden) return fetch(verzoek);
  return metBereik(verzoek, gevonden);
};

self.addEventListener('fetch', (gebeurtenis) => {
  const verzoek = gebeurtenis.request;
  if (verzoek.method !== 'GET' || !MEDIA.test(verzoek.url)) return;
  gebeurtenis.respondWith(antwoord(verzoek));
});
