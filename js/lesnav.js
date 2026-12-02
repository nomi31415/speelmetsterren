const LesNav = (() => {
  const ICONEN = {
    chevron: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    slot: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
    vink: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    huis: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" fill="currentColor"/></svg>',
    ster: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" fill="currentColor"/></svg>',
  };

  const icoon = (naam, klasse = 'icoon') => {
    const node = el('span', { class: klasse });
    node.innerHTML = ICONEN[naam];
    return node;
  };

  const menuItem = (les, sectie, positie, { huidige, open, bekeken }) => {
    const isOpen = open(sectie.slug);
    const isHuidig = sectie.slug === huidige;
    const isBekeken = bekeken.has(Manifest.paginaSleutel(les.nummer, sectie.slug));
    const inhoud = [
      el('span', { class: 'les-menu-nummer', 'aria-hidden': 'true' }, String(positie + 1)),
      el('span', { class: 'les-menu-tekst' }, sectie.titel),
      isOpen ? (isBekeken ? icoon('vink', 'les-menu-status') : null) : icoon('slot', 'les-menu-status'),
      Voorbeeld.isGesloten(les.nummer, sectie.slug) ? el('span', { class: 'voorbeeld-merk' }, 'Dicht voor klas') : null,
    ].filter(Boolean);

    if (!isOpen) {
      return el(
        'li',
        {},
        el(
          'span',
          { class: 'les-menu-item vergrendeld', 'aria-disabled': 'true' },
          ...inhoud,
          el('span', { class: 'visueel-verborgen' }, ' (nog niet open)'),
        ),
      );
    }

    return el(
      'li',
      {},
      el(
        'a',
        {
          class: `les-menu-item${isHuidig ? ' huidig' : ''}`,
          href: `${BASE}${Manifest.pad(les.nummer, sectie.slug)}`,
          'aria-current': isHuidig ? 'page' : false,
        },
        ...inhoud,
      ),
    );
  };

  const bouw = ({ les, huidige, open, bekeken }) => {
    const gedaan = les.secties.filter((sectie) => bekeken.has(Manifest.paginaSleutel(les.nummer, sectie.slug))).length;
    const huidigeSectie = huidige ? Manifest.sectie(les.nummer, huidige) : null;
    const opties = { huidige, open, bekeken };

    const knop = el(
      'button',
      { class: 'les-balk-knop', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'les-menu' },
      el('span', { class: 'les-balk-label' }, `Les ${les.nummer}`),
      el('span', { class: 'les-balk-titel' }, les.titel),
      el('span', { class: 'les-balk-teller' }, `${gedaan}/${les.secties.length}`),
      icoon('chevron', 'les-balk-pijl'),
    );

    const menu = el(
      'nav',
      { id: 'les-menu', class: 'les-menu', hidden: true, 'aria-label': 'Onderdelen van de les' },
      el('ol', { class: 'les-menu-lijst' }, ...les.secties.map((sectie, positie) => menuItem(les, sectie, positie, opties))),
    );

    const balk = el(
      'header',
      { class: 'les-balk' },
      el(
        'div',
        { class: 'les-balk-binnen' },
        knop,
        el('p', { class: 'les-balk-sectie' }, huidigeSectie ? huidigeSectie.titel : ''),
        el(
          'a',
          { class: 'les-balk-thuis', href: `${BASE}leerling.html`, 'aria-label': 'Naar je lessen' },
          icoon('huis'),
          el('span', { class: 'les-balk-thuis-tekst' }, 'Mijn lessen'),
        ),
      ),
      menu,
    );

    const zet = (open) => {
      knop.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
      balk.classList.toggle('open', open);
    };

    knop.addEventListener('click', () => zet(menu.hidden));
    document.addEventListener('click', (event) => {
      if (!menu.hidden && !balk.contains(event.target)) zet(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !menu.hidden) {
        zet(false);
        knop.focus();
      }
    });

    document.body.classList.add('met-les-balk');
    document.body.insertBefore(balk, document.body.firstChild);
  };

  return { bouw, icoon };
})();
