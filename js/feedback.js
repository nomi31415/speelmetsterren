(() => {
  const formulier = document.getElementById('feedback-formulier');
  if (!formulier) return;

  const MAX_TEKENS = 500;
  const LES = Number(document.body.dataset.les);
  const tekstveld = document.getElementById('fb-tekst');
  const vraagveld = document.getElementById('fb-vraag');
  const tekstTeller = document.getElementById('fb-teller');
  const vraagTeller = document.getElementById('fb-vraag-teller');
  const fout = document.getElementById('fb-fout');
  const klaar = document.getElementById('fb-klaar');
  const eerstegezicht = document.getElementById('fb-1');
  const knop = formulier.querySelector('button[type="submit"]');

  const toonFout = (tekst, veld) => {
    fout.textContent = tekst;
    fout.hidden = false;
    [tekstveld, vraagveld].forEach((vak) => vak.removeAttribute('aria-invalid'));
    if (veld) {
      if (veld.tagName === 'TEXTAREA') veld.setAttribute('aria-invalid', 'true');
      veld.focus();
    }
  };

  const verbergFout = () => {
    fout.hidden = true;
    [tekstveld, vraagveld].forEach((vak) => vak.removeAttribute('aria-invalid'));
  };

  const beoordeling = () => {
    const gekozen = formulier.querySelector('input[name="beoordeling"]:checked');
    return gekozen ? Number(gekozen.value) : null;
  };

  const schoon = (tekst) => tekst.replace(/\s+/g, ' ').trim();

  const tellen = () => {
    tekstTeller.textContent = `${tekstveld.value.length} van ${MAX_TEKENS} tekens`;
    vraagTeller.textContent = `${vraagveld.value.length} van ${MAX_TEKENS} tekens`;
  };

  [tekstveld, vraagveld].forEach((veld) =>
    veld.addEventListener('input', () => {
      tellen();
      verbergFout();
    }),
  );

  formulier.addEventListener('change', verbergFout);

  formulier.addEventListener('submit', async (event) => {
    event.preventDefault();
    const waardering = beoordeling();
    const tekst = schoon(tekstveld.value);
    const vraag = schoon(vraagveld.value);

    if (waardering === null) {
      toonFout('Kies eerst een gezichtje.', eerstegezicht);
      return;
    }
    if (!tekst) {
      toonFout('Vertel eerst wat je van de les vond.', tekstveld);
      return;
    }
    if (!vraag) {
      toonFout('Schrijf op wat je nog meer wilt weten.', vraagveld);
      return;
    }

    const sessie = Student.get();
    if (!sessie) {
      toonFout('Je bent niet meer ingelogd. Ga terug naar het begin en vul je klascode opnieuw in.');
      return;
    }

    knop.disabled = true;
    const { error } = await db.rpc('submit_feedback', {
      p_student_id: sessie.studentId,
      p_lesson_number: LES,
      p_message: tekst,
      p_rating: waardering,
      p_wants_to_know: vraag,
    });
    knop.disabled = false;

    if (error) {
      toonFout(
        error.message.includes('te_vaak')
          ? 'Je hebt vandaag al veel berichten gestuurd. Probeer het morgen nog eens.'
          : 'Er ging iets mis met de verbinding. Probeer het zo nog eens.',
      );
      return;
    }

    formulier.hidden = true;
    klaar.hidden = false;
    klaar.setAttribute('tabindex', '-1');
    klaar.focus();
  });

  tellen();
})();
