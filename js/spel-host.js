const Spelletjes = (() => {
  const register = new Map();

  const registreer = (spelId, spel) => {
    register.set(spelId, { id: spelId, titel: spel.titel || spelId, prototype: spel.prototype !== false, mount: spel.mount });
  };

  const lijst = () => Array.from(register.values()).map(({ id, titel, prototype }) => ({ id, titel, prototype }));

  const spelIsOpen = async (spelId, les) => {
    const sessie = Student.get();
    const gegevens = SPELLEN.find((item) => item.id === spelId);
    if (!sessie || !gegevens) return true;
    try {
      const toegang = await Voortgang.toegang(sessie.studentId, les);
      const isOpen = (slug) => (toegang.has(slug) ? toegang.get(slug) : Manifest.standaardOpen(les, slug));
      return Manifest.spelOpen(gegevens, isOpen, toegang);
    } catch (fout) {
      void fout;
      return true;
    }
  };

  const start = () => {
    document.querySelectorAll('[data-spel]').forEach(async (container) => {
      const spelId = container.dataset.spel;
      const les = Number(container.dataset.les || document.body.dataset.les);
      const spel = register.get(spelId);
      if (!spel) return;

      if (!(await spelIsOpen(spelId, les))) {
        container.replaceChildren(el('p', { class: 'melding', role: 'status' }, 'Dit spel is nog niet open. Vraag het aan je docent.'));
        return;
      }

      spel.mount(container, {
        id: spelId,
        les,
        onKlaar: (resultaat) => {
          const sessie = Student.get();
          if (!sessie) return Promise.resolve();
          return Voortgang.spelResultaat(sessie.studentId, les, spelId, resultaat.score, resultaat.maximum, resultaat.seconden).catch(() => {});
        },
      });
    });
  };

  document.addEventListener('DOMContentLoaded', start);

  return { registreer, lijst };
})();
