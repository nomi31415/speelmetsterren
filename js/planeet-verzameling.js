const PlaneetVerzameling = (() => {
  const MAXIMUM = 30;
  const MELDINGEN = {
    ongeldige_naam: 'Geef je planeet eerst een naam.',
    verzameling_vol: `Je hebt al ${MAXIMUM} planeten. Verwijder er eerst één.`,
    ongeldige_leerling: 'Opslaan lukt nu niet. Log opnieuw in en probeer het nog eens.',
    standaard: 'Opslaan lukt nu niet. Probeer het zo nog eens.',
    laden: 'Je planeten konden niet worden geladen. Probeer de pagina opnieuw te laden.',
    verwijderen: 'Verwijderen lukt nu niet. Probeer het zo nog eens.',
  };

  let sessie = null;
  let lijst = [];
  let dom = {};
  let lokaal = false;
  let bevestig = null;
  const miniaturen = new Map();

  const aanroepen = async (naam, argumenten) => {
    const { data, error } = await db.rpc(naam, argumenten);
    if (error) throw error;
    return data;
  };

  const sorteer = (items) => [...items].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));

  const laden = async () => {
    if (lokaal) return lijst;
    return sorteer((await aanroepen('list_planets', { p_student_id: sessie.studentId })) || []);
  };

  const opslaan = async (naam, instellingen) => {
    if (lokaal) {
      const schoon = naam.trim().slice(0, 40);
      if (!schoon) throw new Error('ongeldige_naam');
      const bestaand = lijst.find((item) => item.name.trim().toLowerCase() === schoon.toLowerCase());
      if (!bestaand && lijst.length >= MAXIMUM) throw new Error('verzameling_vol');
      const nu = new Date().toISOString();
      if (bestaand) Object.assign(bestaand, { settings: instellingen, updated_at: nu });
      else lijst.push({ id: crypto.randomUUID(), name: schoon, settings: instellingen, updated_at: nu });
      return;
    }
    await aanroepen('save_planet', { p_student_id: sessie.studentId, p_name: naam, p_settings: instellingen });
  };

  const verwijderen = async (planeet) => {
    if (lokaal) {
      lijst = lijst.filter((item) => item.id !== planeet.id);
      return;
    }
    await aanroepen('delete_planet', { p_student_id: sessie.studentId, p_planet_id: planeet.id });
  };

  const melding = (tekst, fout) => {
    dom.status.textContent = tekst || '';
    dom.status.dataset.soort = fout ? 'fout' : 'goed';
  };

  const foutTekst = (fout, standaard) => {
    const tekst = String((fout && fout.message) || '');
    const sleutel = Object.keys(MELDINGEN).find((naam) => tekst.includes(naam));
    return sleutel ? MELDINGEN[sleutel] : standaard;
  };

  const miniatuur = (planeet) => {
    const sleutel = `${planeet.id}|${planeet.updated_at}`;
    if (!miniaturen.has(sleutel)) {
      const t = PlaneetModel.beoordeel(planeet.settings);
      miniaturen.set(sleutel, { doek: PlaneetTekening.miniatuur(t, 88), t });
    }
    const { doek, t } = miniaturen.get(sleutel);
    const kopie = doek.cloneNode();
    kopie.getContext('2d').drawImage(doek, 0, 0);
    kopie.className = 'pl-kaart-plaatje';
    kopie.setAttribute('aria-hidden', 'true');
    return { plaatje: kopie, t };
  };

  const laad = (planeet) => {
    PlaneetSimulatie.zet(planeet.settings);
    dom.naam.value = planeet.name;
    bijNaam();
    melding(`${planeet.name} is geladen.`);
    document.getElementById('planeet').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  const kaart = (planeet) => {
    const { plaatje, t } = miniatuur(planeet);
    const info = PLANEET_TEKSTEN.uitkomsten[t.uitkomst];
    const open = el('button', { type: 'button', class: 'pl-kaart-open', 'aria-label': `Laad planeet ${planeet.name}. Leefbaarheid ${t.leefbaarheid} procent.` },
      plaatje,
      el('span', { class: 'pl-kaart-naam' }, planeet.name),
      el('span', { class: 'pl-kaart-leef' }, el('span', { 'aria-hidden': 'true' }, `${info.icoon} `), `${t.leefbaarheid}% leefbaar`));
    open.addEventListener('click', () => laad(planeet));
    const onderkant = el('div', { class: 'pl-kaart-onder' });
    if (bevestig === planeet.id) {
      const ja = el('button', { type: 'button', class: 'knop knop-klein' }, 'Ja, verwijder');
      const nee = el('button', { type: 'button', class: 'knop knop-klein knop-secundair' }, 'Nee');
      ja.addEventListener('click', () => verwijderStap(planeet));
      nee.addEventListener('click', () => {
        bevestig = null;
        toon();
        dom.lijst.querySelector(`[data-id="${planeet.id}"] .pl-kaart-weg`)?.focus();
      });
      onderkant.append(el('span', { class: 'pl-kaart-vraag' }, 'Zeker weten?'), ja, nee);
    } else {
      const weg = el('button', { type: 'button', class: 'knop knop-klein knop-secundair pl-kaart-weg', 'aria-label': `Verwijder planeet ${planeet.name}` }, 'Verwijder');
      weg.addEventListener('click', () => {
        bevestig = planeet.id;
        toon();
        dom.lijst.querySelector(`[data-id="${planeet.id}"] .knop`)?.focus();
      });
      onderkant.append(weg);
    }
    return el('li', { class: 'pl-kaart', 'data-id': planeet.id }, open, onderkant);
  };

  const toon = () => {
    dom.leeg.hidden = lijst.length > 0;
    dom.teller.textContent = lijst.length ? `${lijst.length} van ${MAXIMUM}` : '';
    dom.lijst.replaceChildren(...lijst.map(kaart));
  };

  const verwijderStap = async (planeet) => {
    try {
      await verwijderen(planeet);
      bevestig = null;
      lijst = await laden();
      toon();
      bijNaam();
      melding(`${planeet.name} is verwijderd.`);
      dom.naam.focus();
    } catch (fout) {
      void fout;
      melding(MELDINGEN.verwijderen, true);
    }
  };

  const bijNaam = () => {
    const naam = dom.naam.value.trim().toLowerCase();
    const bestaand = naam && lijst.some((item) => item.name.trim().toLowerCase() === naam);
    dom.hint.textContent = bestaand ? 'Er is al een planeet met deze naam. Bewaren vervangt die.' : '';
    dom.knop.textContent = bestaand ? 'Vervang planeet' : 'Bewaar planeet';
  };

  const bewaar = async (gebeurtenis) => {
    gebeurtenis.preventDefault();
    const naam = dom.naam.value.trim();
    if (!naam) {
      melding(MELDINGEN.ongeldige_naam, true);
      dom.naam.setAttribute('aria-invalid', 'true');
      dom.naam.focus();
      return;
    }
    dom.naam.removeAttribute('aria-invalid');
    dom.knop.disabled = true;
    try {
      await opslaan(naam, PlaneetSimulatie.instellingen());
      lijst = await laden();
      bevestig = null;
      toon();
      bijNaam();
      melding(`${naam} is bewaard.`);
    } catch (fout) {
      melding(foutTekst(fout, MELDINGEN.standaard), true);
    } finally {
      dom.knop.disabled = false;
    }
  };

  const bouw = (houder) => {
    dom.naam = el('input', { type: 'text', id: 'pl-naam', class: 'veld', maxlength: '40', autocomplete: 'off', placeholder: 'Bijvoorbeeld: Zorgon', 'aria-describedby': 'pl-naam-hint' });
    dom.naam.addEventListener('input', () => {
      dom.naam.removeAttribute('aria-invalid');
      bijNaam();
    });
    dom.knop = el('button', { type: 'submit', class: 'knop' }, 'Bewaar planeet');
    dom.hint = el('p', { class: 'pl-hulp', id: 'pl-naam-hint' });
    dom.status = el('p', { class: 'pl-status', role: 'status' });
    const formulier = el('form', { class: 'pl-bewaar', novalidate: true },
      el('label', { class: 'pl-label', for: 'pl-naam' }, 'Naam van je planeet'),
      el('div', { class: 'pl-bewaar-rij' }, dom.naam, dom.knop),
      dom.hint);
    formulier.addEventListener('submit', bewaar);
    dom.teller = el('span', { class: 'pl-teller' });
    dom.leeg = el('p', { class: 'pl-leeg' }, 'Je hebt nog geen planeten bewaard.');
    dom.lijst = el('ul', { class: 'pl-kaarten' });
    houder.append(
      el('h2', { id: 'verzameling-kop' }, 'Mijn planeten'),
      el('p', {}, 'Bewaar je planeet en bekijk later wat je hebt gemaakt. Tik op een planeet om hem terug te halen.'),
      formulier, dom.status,
      el('p', { class: 'pl-teller-rij' }, dom.teller),
      dom.leeg, dom.lijst);
  };

  const start = async () => {
    const houder = document.getElementById('planeet-verzameling');
    if (!houder) return;
    sessie = Student.get();
    if (!sessie) return;
    lokaal = Boolean(sessie.voorbeeld);
    bouw(houder);
    try {
      lijst = await laden();
      toon();
    } catch (fout) {
      void fout;
      dom.leeg.hidden = true;
      melding(MELDINGEN.laden, true);
    }
  };

  document.addEventListener('DOMContentLoaded', start);
  return {};
})();
