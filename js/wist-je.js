const WIST_JE = {
  'les1/zonnestelsel': [
    'alle asteroïden bij elkaar opgeteld minder wegen dan de maan?',
    'er meer dan 1,6 miljoen asteroïden ontdekt zijn in ons zonnestelsel?',
  ],
  'les1/planeten': [
    'hemellichamen meestal vernoemd worden naar mythologische figuren? Jupiter was bijvoorbeeld de Griekse oppergod.',
  ],
  'les1/manen': [
    'de maan Europa de meeste kans op ander leven in ons zonnestelsel heeft, omdat er bewijs is dat er een oceaan onder het vaste ijs zit?',
    'we altijd dezelfde kant van de maan zien? De maan draait namelijk met dezelfde snelheid om zijn as als de aarde. De andere kant noemen we vaak de donkere kant van de maan (dark side of the moon).',
    'de maan eb en vloed creëert? De aarde en de maan trekken namelijk een beetje aan elkaar, waardoor er ook licht aan het water wordt getrokken en geduwd.',
  ],
};

(() => {
  const { les, sectie } = document.body.dataset;
  const onderkant = document.getElementById('les-onderkant');
  const lijst = WIST_JE[`les${les}/${sectie}`];
  if (!onderkant || !lijst || !lijst.length) return;

  onderkant.prepend(
    el(
      'aside',
      { class: 'wist-blok', 'aria-label': 'Wist je dat' },
      el('p', { class: 'wist-kop' }, 'Wist je dat\u2026'),
      el('ul', { class: 'wist-lijst' }, ...lijst.map((tekst) => el('li', { class: 'wist-tekst' }, tekst))),
    ),
  );
})();
