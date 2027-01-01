(() => {
  const RONDES = 5;
  const BEGIN_PUNTEN = 100;
  const KOST_VRAAG = 10;
  const KOST_FOUT = 20;
  const SPEL_ID = 'les1-wie-ben-ik';
  const { VRAGEN, GROEPEN, LICHAMEN, SOORTEN, antwoord } = WieBenIkData;

  const tijd = (seconden) => `${Math.floor(seconden / 60)}:${String(seconden % 60).padStart(2, '0')}`;

  const schud = (lijst) => {
    const kopie = lijst.slice();
    for (let i = kopie.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
    }
    return kopie;
  };

  const kiesLichamen = () => {
    const telling = {};
    const gekozen = [];
    schud(LICHAMEN).forEach((lichaam) => {
      if (gekozen.length >= RONDES) return;
      if ((telling[lichaam.soort] || 0) >= 2) return;
      telling[lichaam.soort] = (telling[lichaam.soort] || 0) + 1;
      gekozen.push(lichaam);
    });
    return gekozen;
  };

  const tekening = (lichaam) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 170 170');
    svg.setAttribute('class', 'wbi-tekening');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Tekening van een hemellichaam. Raad wie het is.');
    svg.innerHTML = `<rect width="170" height="170" fill="#0b1030"/><circle cx="20" cy="25" r="1.5" fill="#fff"/><circle cx="150" cy="62" r="1.5" fill="#fff"/><circle cx="132" cy="152" r="1.5" fill="#fff"/><circle cx="34" cy="142" r="1.5" fill="#fff"/>${lichaam.tekening}`;
    return svg;
  };

  const mount = (container, opties) => {
    const paneel = el('section', { class: 'spel wbi', 'aria-label': 'Wie ben ik?' });
    container.replaceChildren(paneel);

    let lichamen = [];
    let ronde = 0;
    let punten = BEGIN_PUNTEN;
    let vragen = 0;
    let totaal = 0;
    let beginSpel = 0;
    let klok = null;
    let pauzeStart = null;
    let pauzeTotaal = 0;

    const speelSeconden = () => Math.round(((pauzeStart || Date.now()) - beginSpel - pauzeTotaal) / 1000);

    const hervat = () => {
      if (pauzeStart === null) return;
      pauzeTotaal += Date.now() - pauzeStart;
      pauzeStart = null;
    };

    const stopKlok = () => {
      if (klok) window.clearInterval(klok);
      klok = null;
    };

    const toonIntro = () => {
      stopKlok();
      paneel.replaceChildren(
        el('h3', { class: 'spel-titel' }, 'Wie ben ik?'),
        el('p', {}, 'Je ziet een tekening van een hemellichaam. Stel vragen om te ontdekken wie het is en kies dan wat voor soort hemellichaam het is. Je krijgt Ja of Nee als antwoord.'),
        el(
          'ul',
          { class: 'wbi-regels' },
          el('li', {}, 'Je begint elke ronde met 100 punten.'),
          el('li', {}, 'Je eerste vraag is gratis. Elke volgende vraag kost 10 punten.'),
          el('li', {}, 'Gokken kan na je eerste vraag. Fout gokken kost 20 punten en je mag opnieuw kiezen.'),
          el('li', {}, `Je speelt ${RONDES} rondes. Hoe minder vragen je nodig hebt, hoe meer punten je krijgt.`),
        ),
        el('button', { class: 'knop knop-groot', type: 'button', onclick: () => startSpel() }, 'Start het spel'),
      );
    };

    const startSpel = () => {
      lichamen = kiesLichamen();
      ronde = 0;
      totaal = 0;
      beginSpel = Date.now();
      pauzeStart = null;
      pauzeTotaal = 0;
      stopKlok();
      toonRonde();
    };

    const toonRonde = () => {
      const lichaam = lichamen[ronde];
      punten = BEGIN_PUNTEN;
      vragen = 0;

      const waarde = (naam, begin) => el('b', { id: `wbi-${naam}` }, begin);
      const meter = (label, knoop) => el('div', { class: 'wbi-meter' }, el('span', {}, label), knoop);
      const bubbelVraag = el('span', { class: 'wbi-bubbel-vraag' }, 'Stel een vraag om het te ontdekken.');
      const bubbelAntwoord = el('span', { class: 'wbi-bubbel-antwoord' }, 'Wie ben ik?');
      const bubbel = el('div', { class: 'wbi-bubbel', 'aria-live': 'polite', 'aria-atomic': 'true' }, bubbelVraag, bubbelAntwoord);
      const zetBubbel = (vraag, uitkomst) => {
        bubbelVraag.textContent = vraag;
        bubbelAntwoord.textContent = uitkomst;
      };
      const melding = el('p', { class: 'wbi-melding', 'aria-live': 'polite', 'aria-atomic': 'true' });
      const log = el('ul', { class: 'wbi-log' });
      const gokken = el('div', { class: 'wbi-gok' });
      const vraagVakken = el('div', { class: 'wbi-vakken' });
      const tabbalk = el('div', { class: 'wbi-tabs', role: 'tablist', 'aria-label': 'Soorten vragen' });
      const rechts = el('div', { class: 'wbi-rechts' });
      const kaartVak = el('div', { class: 'wbi-kaartvak', hidden: true });
      const volgende = el('div', { class: 'wbi-volgende' });

      const ververs = () => {
        document.getElementById('wbi-punten').textContent = String(punten);
        document.getElementById('wbi-vragen').textContent = String(vragen);
        document.getElementById('wbi-totaal').textContent = String(totaal);
        document.getElementById('wbi-tijd').textContent = tijd(speelSeconden());
      };

      const gokKnoppen = SOORTEN.map((soort) => {
        const knop = el('button', { class: 'knop knop-secundair wbi-gokknop', type: 'button', disabled: true }, soort);
        knop.addEventListener('click', () => gok(soort, knop));
        return knop;
      });
      gokken.replaceChildren(...gokKnoppen);

      const alleKnoppenUit = () => {
        vraagVakken.querySelectorAll('button').forEach((knop) => {
          knop.disabled = true;
        });
        gokKnoppen.forEach((knop) => {
          knop.disabled = true;
        });
      };

      const gok = (soort, knop) => {
        if (soort === lichaam.soort) {
          totaal += punten;
          alleKnoppenUit();
          zetBubbel(`Goed! Ik ben ${lichaam.naam}.`, lichaam.weet);
          bubbel.classList.add('wbi-goed');
          melding.textContent = `Je verdient ${punten} ${punten === 1 ? 'punt' : 'punten'}.`;
          ververs();
          const laatste = ronde === lichamen.length - 1;
          const verder = el('button', { class: 'knop knop-groot', type: 'button' }, laatste ? 'Bekijk je score' : 'Volgende ronde');
          verder.addEventListener('click', () => {
            hervat();
            if (laatste) toonEinde();
            else {
              ronde += 1;
              toonRonde();
            }
          });
          const kaartKnop = el('button', { class: 'knop knop-secundair wbi-kaartknop', type: 'button', 'aria-expanded': 'false' }, 'Waar ben ik?');
          kaartKnop.addEventListener('click', () => {
            const open = kaartVak.hidden;
            rechts.querySelector('.wbi-vraagkop').hidden = open;
            kaartVak.hidden = !open;
            tabbalk.hidden = open;
            vraagVakken.hidden = open;
            kaartKnop.textContent = open ? 'Terug naar de vragen' : 'Waar ben ik?';
            kaartKnop.setAttribute('aria-expanded', String(open));
          });
          kaartVak.replaceChildren(el('h3', { class: 'wbi-kopje' }, `Waar zit ${lichaam.naam}?`), WieBenIkKaart.maak(lichaam));
          pauzeStart = Date.now();
          volgende.replaceChildren(verder, kaartKnop);
          verder.focus();
          return;
        }
        punten = Math.max(0, punten - KOST_FOUT);
        knop.disabled = true;
        knop.dataset.fout = '1';
        melding.textContent = `Nee, ik ben geen ${soort.toLowerCase()}. Dat kostte ${KOST_FOUT} punten. Kies opnieuw.`;
        ververs();
      };

      const knoppen = new Map();
      const tellers = new Map();
      const groepVakken = GROEPEN.map((groep) => el('div', { class: 'wbi-vragen', role: 'tabpanel', hidden: true }));

      const kiesGroep = (nummer, focus = false) => {
        GROEPEN.forEach((groep, i) => {
          const tab = tabbalk.children[i];
          const actief = i === nummer;
          tab.setAttribute('aria-selected', String(actief));
          tab.tabIndex = actief ? 0 : -1;
          groepVakken[i].hidden = !actief;
          if (actief && focus) tab.focus();
        });
      };

      const werkTellersBij = () => {
        GROEPEN.forEach((groep, i) => {
          const gesteld = groep.ids.filter((id) => knoppen.get(id).dataset.gesteld).length;
          tellers.get(i).textContent = `${gesteld}/${groep.ids.length}`;
        });
      };

      GROEPEN.forEach((groep, i) => {
        const teller = el('span', { class: 'wbi-tab-teller' }, `0/${groep.ids.length}`);
        tellers.set(i, teller);
        const tab = el('button', { class: 'wbi-tab', type: 'button', role: 'tab', 'aria-selected': 'false' }, groep.titel, teller);
        tab.addEventListener('click', () => kiesGroep(i));
        tab.addEventListener('keydown', (gebeurtenis) => {
          const stap = gebeurtenis.key === 'ArrowRight' ? 1 : gebeurtenis.key === 'ArrowLeft' ? -1 : 0;
          if (!stap) return;
          gebeurtenis.preventDefault();
          kiesGroep((i + stap + GROEPEN.length) % GROEPEN.length, true);
        });
        tabbalk.append(tab);
      });

      VRAGEN.forEach((vraag) => {
        const knop = el('button', { class: 'knop knop-secundair wbi-vraag', type: 'button' }, vraag.tekst);
        knoppen.set(vraag.id, knop);
        knop.addEventListener('click', () => {
          knop.disabled = true;
          knop.dataset.gesteld = '1';
          if (vragen > 0) punten = Math.max(0, punten - KOST_VRAAG);
          vragen += 1;
          const uitkomst = antwoord(lichaam, vraag.id);
          zetBubbel(vraag.tekst, uitkomst);
          knop.append(el('b', { class: `wbi-chip wbi-chip-${uitkomst === 'Ja' ? 'ja' : uitkomst === 'Nee' ? 'nee' : 'weet'}` }, uitkomst));
          log.append(el('li', {}, `${vraag.tekst} `, el('b', {}, uitkomst)));
          gokKnoppen.forEach((gokKnop) => {
            if (!gokKnop.dataset.fout) gokKnop.disabled = false;
          });
          melding.textContent = vragen === 1 ? 'Je eerste vraag was gratis.' : `Die vraag kostte ${KOST_VRAAG} punten.`;
          werkTellersBij();
          ververs();
        });
      });

      GROEPEN.forEach((groep, i) => {
        groepVakken[i].append(...groep.ids.map((id) => knoppen.get(id)));
      });
      vraagVakken.append(...groepVakken);
      kiesGroep(0);

      paneel.replaceChildren(
        el(
          'div',
          { class: 'wbi-kop' },
          meter('Ronde', el('b', {}, `${ronde + 1} / ${lichamen.length}`)),
          meter('Punten', waarde('punten', String(punten))),
          meter('Vragen', waarde('vragen', '0')),
          meter('Tijd', waarde('tijd', '0:00')),
          meter('Totaal', waarde('totaal', String(totaal))),
        ),
        el(
          'div',
          { class: 'wbi-bord-layout' },
          el(
            'div',
            { class: 'wbi-links' },
            el('div', { class: 'wbi-scene' }, tekening(lichaam), bubbel),
            el('h3', { class: 'wbi-kopje' }, 'Weet je wie ik ben? Kies wat ik ben'),
            gokken,
            melding,
            volgende,
          ),
          rechts,
        ),
      );
      rechts.replaceChildren(el('h3', { class: 'wbi-kopje wbi-vraagkop' }, 'Kies een vraag'), tabbalk, vraagVakken, kaartVak, log);

      stopKlok();
      klok = window.setInterval(ververs, 500);
      ververs();
    };

    const scorebordKnoop = (bord) => {
      if (!bord || !bord.enabled) {
        return el('p', { class: 'wbi-noot' }, 'Het scorebord staat voor jouw klas uit.');
      }
      if (!bord.rows.length) return el('p', { class: 'wbi-noot' }, 'Er zijn nog geen scores in jouw klas.');
      return el(
        'table',
        { class: 'wbi-bord' },
        el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, 'Naam'), el('th', {}, 'Punten'), el('th', {}, 'Tijd'))),
        el(
          'tbody',
          {},
          ...bord.rows.map((rij) =>
            el(
              'tr',
              { class: rij.me ? 'wbi-ik' : '' },
              el('td', {}, String(rij.rank)),
              el('td', {}, rij.me ? `${rij.name} (jij)` : rij.name),
              el('td', {}, String(rij.score)),
              el('td', {}, rij.seconds == null ? '' : tijd(rij.seconds)),
            ),
          ),
        ),
      );
    };

    const toonEinde = async () => {
      stopKlok();
      hervat();
      const seconden = speelSeconden();
      const maximum = RONDES * BEGIN_PUNTEN;
      const sessie = Student.get();

      paneel.replaceChildren(
        el('h3', { class: 'spel-titel' }, 'Klaar!'),
        el('p', { class: 'spel-uitslag' }, `Je hebt ${totaal} van de ${maximum} punten in ${tijd(seconden)}.`),
        el('p', { class: 'wbi-noot', 'aria-live': 'polite' }, 'Je score wordt opgeslagen…'),
      );

      let vorige = null;
      let bord = null;
      if (sessie) {
        vorige = await Voortgang.scorebord(sessie.studentId, SPEL_ID).catch(() => null);
      }
      await opties.onKlaar({ score: totaal, maximum, seconden });
      if (sessie) {
        bord = await Voortgang.scorebord(sessie.studentId, SPEL_ID).catch(() => null);
      }

      const eerder = vorige && vorige.mine ? vorige.mine.score : null;
      const record = eerder === null || totaal > eerder;
      const beste = bord && bord.mine ? bord.mine : { score: totaal, seconds: seconden };

      paneel.replaceChildren(
        el('h3', { class: 'spel-titel' }, record ? 'Nieuw record!' : 'Goed gedaan!'),
        el('p', { class: 'spel-uitslag' }, `Je hebt ${totaal} van de ${maximum} punten in ${tijd(seconden)}.`),
        el('p', { class: 'wbi-record' }, `Jouw beste score: ${beste.score} punten${beste.seconds == null ? '' : ` in ${tijd(beste.seconds)}`}.`),
        el('h4', { class: 'wbi-kopje' }, 'Scorebord van je klas'),
        scorebordKnoop(bord),
        el('button', { class: 'knop knop-groot', type: 'button', onclick: () => startSpel() }, 'Nog een keer'),
      );
    };

    toonIntro();
  };

  Spelletjes.registreer(SPEL_ID, { titel: 'Wie ben ik?', prototype: true, mount });
})();
