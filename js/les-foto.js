const LES_FOTO = {
  planetenstelsel: {
    pad: 'afbeeldingen/les2/planetenstelsel.jpg',
    beschrijving: 'Een kunstenaarsimpressie van een ver planetenstelsel: een heldere ster met enkele planeten in een baan eromheen.',
    zoek: 'NASA exoplanet system artist concept',
  },
  sterrenstelsel: {
    pad: 'afbeeldingen/les2/sterrenstelsel.jpg',
    beschrijving: 'Een foto van een sterrenstelsel met spiraalarmen, zoals Andromeda, vol met duizenden sterren.',
    zoek: 'NASA Hubble spiral galaxy',
  },
  sterrennevel: {
    pad: 'afbeeldingen/les2/sterrennevel.jpg',
    beschrijving: 'Een kleurrijke sterrennevel met wolken van gas en stof waarin jonge, heldere sterren zichtbaar zijn, zoals de Orionnevel.',
    zoek: 'NASA Hubble Orion Nebula',
  },
  protoster: {
    pad: 'afbeeldingen/les2/protoster.jpg',
    beschrijving: 'Een kunstenaarsimpressie van een babyster: een gloeiende bol omringd door een platte schijf van gas en stof, waaruit later planeten kunnen ontstaan.',
    zoek: 'NASA protostar disk artist concept',
  },
  volwassenster: {
    pad: 'afbeeldingen/les2/volwassenster.jpg',
    beschrijving: 'Een foto van de zon, een volwassen ster, met zonnevlekken en gloeiend gas aan de rand.',
    zoek: 'NASA Solar Dynamics Observatory sun',
  },
  planetairenevel: {
    pad: 'afbeeldingen/les2/planetairenevel.jpg',
    beschrijving: 'Een planetaire nevel: een kleurrijke gaswolk in de vorm van een ring of vlinder, weggeblazen door een stervende ster met in het midden een kleine, hete witte dwerg.',
    zoek: 'NASA Hubble planetary nebula Cat\'s Eye',
  },
  krabnevel: {
    pad: 'afbeeldingen/les2/krabnevel.jpg',
    beschrijving: 'De Krabnevel: de uitdijende gloeiende resten van een ster die in het jaar 1054 als supernova ontplofte.',
    zoek: 'NASA Hubble Crab Nebula',
  },
  exoplaneetmethode: {
    pad: 'afbeeldingen/les2/exoplaneetmethode.jpg',
    beschrijving: 'Een schema van hoe je een exoplaneet vindt: een planeet schuift voor zijn ster langs, de ster wordt heel even iets zwakker, en onder het plaatje staat een grafiek met een kleine dip.',
    zoek: 'NASA transit method exoplanet diagram',
  },
  trappist: {
    pad: 'afbeeldingen/les2/trappist.jpg',
    beschrijving: 'Een kunstenaarsimpressie van de zeven planeten van TRAPPIST-1 vlak bij hun kleine, rode ster.',
    zoek: 'NASA TRAPPIST-1 artist concept',
  },
  mars: {
    pad: 'afbeeldingen/les2/mars.jpg',
    beschrijving: 'Een foto van het oppervlak van Mars: een rode, stenige woestijn met een lichtbruine lucht.',
    zoek: 'NASA Mars surface panorama Curiosity',
  },
  perseverance: {
    pad: 'afbeeldingen/les2/perseverance.jpg',
    beschrijving: 'De Perseverance-rover op Mars: een voertuig met zes wielen, een robotarm en een mast met camera\'s.',
    zoek: 'NASA Perseverance rover Mars',
  },
  lhs1140b: {
    pad: 'afbeeldingen/les2/lhs1140b.jpg',
    beschrijving: 'Een kunstenaarsimpressie van LHS 1140 b: een rotsachtige planeet bij een kleine, rode dwergster.',
    zoek: 'NASA LHS 1140 b artist concept',
  },
  zwartgat: {
    pad: 'afbeeldingen/les2/zwartgat.jpg',
    beschrijving: 'De eerste foto van Sagittarius A*, het zwarte gat in het midden van de Melkweg: een gloeiende, oranje ring rond een donkere schaduw.',
    zoek: 'Event Horizon Telescope Sagittarius A*',
  },
};

const LesFoto = (() => {
  const bouw = (figuur) => {
    const gegevens = LES_FOTO[figuur.dataset.foto];
    if (!gegevens) return;

    const plek = el('p', { class: 'les-foto-tekst' }, `Plaatje volgt: ${gegevens.beschrijving}`);
    const afbeelding = el('img', { src: `${BASE}${gegevens.pad}`, alt: gegevens.beschrijving, 'data-optioneel': '' });

    figuur.classList.add('afbeelding-plaatshouder', 'les-foto');
    figuur.replaceChildren(afbeelding, plek);

    const toon = () => figuur.classList.add('les-foto-klaar');
    const verberg = () => {
      afbeelding.remove();
      figuur.classList.remove('les-foto-klaar');
    };
    afbeelding.addEventListener('load', toon, { once: true });
    afbeelding.addEventListener('error', verberg, { once: true });
    if (afbeelding.complete && afbeelding.naturalWidth > 0) toon();
  };

  const start = () => document.querySelectorAll('figure[data-foto]').forEach(bouw);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  return { bouw };
})();
