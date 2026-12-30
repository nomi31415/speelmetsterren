const PLANEET_CONFIG = {
  AFSTAND: { min: 0.05, max: 100, standaard: 1 },
  GROOTTE: { min: 0.2, max: 3, stap: 0.05, standaard: 1 },

  VERWIJZINGEN: [
    { naam: 'Mercurius', afstand: 0.39 },
    { naam: 'Venus', afstand: 0.72 },
    { naam: 'de aarde', afstand: 1 },
    { naam: 'Mars', afstand: 1.52 },
    { naam: 'Jupiter', afstand: 5.2 },
    { naam: 'Saturnus', afstand: 9.6 },
    { naam: 'Uranus', afstand: 19.2 },
    { naam: 'Neptunus', afstand: 30 },
  ],

  STERREN: {
    geel: { naam: 'Gele zon', helderheid: 1, straal: 1, uv: 1, levensduur: 1, uitbarstingen: 1, kleur: ['#fffbe0', '#ffd45e', '#ff9a1f'] },
    rood: { naam: 'Rode dwerg', helderheid: 0.04, straal: 0.3, uv: 0.85, levensduur: 1, uitbarstingen: 1.5, kleur: ['#ffd2b8', '#ff6a3d', '#8a1d0f'] },
    blauw: { naam: 'Blauwe reus', helderheid: 1000, straal: 8, uv: 0.4, levensduur: 0.5, uitbarstingen: 1, kleur: ['#ffffff', '#a8ccff', '#4f86ff'] },
  },

  ATMOSFEREN: [
    { id: 'geen', naam: 'Geen', toelichting: 'Kaal, zoals de maan', broeikas: 0, bescherming: 0, vloeibaar: 0 },
    { id: 'dun', naam: 'Heel dun', toelichting: 'Zoals Mars', broeikas: 5, bescherming: 20, vloeibaar: 0 },
    { id: 'aarde', naam: 'Aardachtig', toelichting: 'Lucht om te ademen, zoals op de aarde', broeikas: 33, bescherming: 100, vloeibaar: 100 },
    { id: 'dik', naam: 'Dik en giftig', toelichting: 'Zoals Venus', broeikas: 500, bescherming: 40, vloeibaar: 300 },
  ],

  ONDERGRONDEN: [
    { id: 'rots', naam: 'Rotsachtig', toelichting: 'Vaste grond' },
    { id: 'ijs', naam: 'IJs', toelichting: 'Alles bevroren water' },
    { id: 'gas', naam: 'Gasachtig', toelichting: 'Geen bodem' },
  ],

  ASHELLING: { min: 0, max: 90, stap: 1 },
  ZONNESTRAAL_AE: 0.00465,
  BAAN_PERIODE: 14,

  MANEN: [
    { id: 'geen', naam: 'Geen', toelichting: 'Geen manen' },
    { id: 'klein', naam: 'Eén kleine', toelichting: 'Eén kleine maan' },
    { id: 'groot', naam: 'Eén grote', toelichting: 'Eén grote maan, zoals de onze' },
    { id: 'meer', naam: 'Meerdere', toelichting: 'Drie manen' },
  ],

  ACTIVITEITEN: [
    { id: 'rustig', naam: 'Rustig', toelichting: 'Een kalme ster' },
    { id: 'actief', naam: 'Actief', toelichting: 'Een ster met veel uitbarstingen' },
  ],

  BANEN: [
    { id: 'rond', naam: 'Rond', toelichting: 'Een ronde baan', e: 0 },
    { id: 'ellips', naam: 'Ellips', toelichting: 'Een langgerekte baan', e: 0.4 },
    { id: 'langwerpig', naam: 'Heel langwerpig', toelichting: 'Een heel langgerekte baan', e: 0.75 },
  ],

  RINGEN: [
    { id: 'geen', naam: 'Geen', toelichting: 'Geen ringen' },
    { id: 'ringen', naam: 'Met ringen', toelichting: 'Ringen zijn alleen om mooi te zien' },
  ],

  SEIZOEN: { basis: 60, demping: [1.6, 1.3, 0.6, 0.15], grootMaan: 0.7, vanaf: 25, maxStraf: 0.6, zichtbaarVanaf: 10 },
  ACTIVITEIT: { beschermingVerlies: 0.3, schroeiAfstand: 1.25, schroeiWater: 0.4, schroeiTemperatuur: 0.8 },
  MAAN_BONUS: 4,
  ONMOGELIJK: { gasMinimum: 2.5, ijsMaximum: 50, sterMarge: 1.5 },

  ALBEDO: {
    rots: [0.12, 0.25, 0.3, 0.77],
    ijs: [0.55, 0.6, 0.65, 0.77],
    gas: [0.34, 0.34, 0.34, 0.34],
  },

  GRENZEN: {
    leefbaar: 65,
    bijna: 35,
    zwaartekrachtTeHoog: 2.2,
    atmosfeerVerdwijntOnder: 0.3,
    atmosfeerDunOnder: 0.6,
  },

  STANDAARD: {
    afstand: 1,
    ster: 'geel',
    atmosfeer: 'aarde',
    ondergrond: 'rots',
    grootte: 1,
    ashelling: 23,
    manen: 'geen',
    activiteit: 'rustig',
    baan: 'rond',
    ringen: 'geen',
  },
};
