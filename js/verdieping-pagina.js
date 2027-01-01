(async () => {
  const sleutel = document.body.dataset.sleutel;
  const params = new URLSearchParams(location.search);
  const les = Number(params.get('les') || document.body.dataset.les);
  const van = params.get('van');
  const sectie = Manifest.les(les) && van ? Manifest.sectie(les, van) : null;

  if (sectie) {
    document.querySelectorAll('.terug-knop').forEach((knop) => {
      knop.href = `${BASE}${Manifest.pad(les, van)}${van === 'planeten' ? location.hash : ''}`;
      knop.textContent = `‹ Terug naar ${sectie.titel}`;
    });
  }

  try {
    const sessie = await Student.vereis();
    const extra = Manifest.extraVoorSleutel(sleutel);
    if (extra) {
      const toegang = await Voortgang.toegang(sessie.studentId, extra.les);
      const isOpen = (slug) => (toegang.has(slug) ? toegang.get(slug) : Manifest.standaardOpen(extra.les, slug));
      if (!Manifest.extraOpen(extra, isOpen, toegang)) {
        location.replace(`${BASE}${Manifest.vergrendeldPad(extra.les, extra.ouders[0])}`);
        return;
      }
    }
    Voortgang.bekeken(sessie.studentId, sleutel).catch(() => {});
  } catch (fout) {
    void fout;
  }
})();
