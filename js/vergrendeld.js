(async () => {
  const params = new URLSearchParams(location.search);
  const nummer = Number(params.get('les'));
  const les = Manifest.les(nummer);
  if (!les) return;

  try {
    const sessie = await Student.vereis();
    const [voortgang, toegang, beschikbaar] = await Promise.all([
      Voortgang.laden(sessie.studentId),
      Voortgang.toegang(sessie.studentId, nummer),
      Student.lessen(sessie.studentId),
    ]);
    if (!beschikbaar.some((item) => item.lesson_number === nummer)) return;

    const isOpen = (slug) => (toegang.has(slug) ? toegang.get(slug) : Manifest.standaardOpen(nummer, slug));
    LesNav.bouw({ les, huidige: null, open: isOpen, bekeken: new Set(voortgang.viewed) });

    const eerste = les.secties.find((sectie) => isOpen(sectie.slug));
    const titel = document.querySelector('h1');
    const intro = document.querySelector('.intro');
    const knop = document.querySelector('.knop-groot');
    const gevraagd = params.get('sectie') ? Manifest.sectie(nummer, params.get('sectie')) : null;

    titel.textContent = gevraagd ? 'Dit onderdeel is nog niet open.' : 'Deze les is nog niet open.';
    intro.textContent = 'Je docent zet onderdelen open. Open het menu bovenin om te zien welke onderdelen al klaar staan.';
    if (eerste) {
      knop.href = `${BASE}${Manifest.pad(nummer, eerste.slug)}`;
      knop.textContent = `Ga naar: ${eerste.titel}`;
    }
  } catch (fout) {
    void fout;
  }
})();
