(async () => {
  const sleutel = document.body.dataset.sleutel;
  const params = new URLSearchParams(location.search);
  const les = Number(params.get('les') || document.body.dataset.les);
  const van = params.get('van');
  const sectie = Manifest.les(les) && van ? Manifest.sectie(les, van) : null;

  if (sectie) {
    document.querySelectorAll('.terug-knop').forEach((knop) => {
      knop.href = `${BASE}${Manifest.pad(les, van)}`;
      knop.textContent = `‹ Terug naar ${sectie.titel}`;
    });
  }

  try {
    const sessie = await Student.vereis();
    Voortgang.bekeken(sessie.studentId, sleutel).catch(() => {});
  } catch (fout) {
    void fout;
  }
})();
