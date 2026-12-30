const BRONNEN = {};

(() => {
  const { les, sectie } = document.body.dataset;
  const hoofd = document.querySelector('main');
  if (!hoofd || !les || !sectie) return;

  const lijst = BRONNEN[`les${les}/${sectie}`] || [];
  const inhoud = lijst.length
    ? el(
        'ul',
        { class: 'bronnen-lijst' },
        ...lijst.map((bron) =>
          el('li', {}, bron.url ? el('a', { href: bron.url, target: '_blank', rel: 'noopener' }, bron.titel) : bron.titel),
        ),
      )
    : el('p', { class: 'bronnen-leeg' }, 'De bronnen volgen later.');

  hoofd.after(
    el('footer', { class: 'bronnen' }, el('details', {}, el('summary', {}, 'Bronnen'), inhoud)),
  );
})();
