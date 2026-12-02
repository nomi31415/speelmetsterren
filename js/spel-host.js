const Spelletjes = (() => {
  const register = new Map();

  const registreer = (spelId, spel) => {
    register.set(spelId, { id: spelId, titel: spel.titel || spelId, prototype: spel.prototype !== false, mount: spel.mount });
  };

  const lijst = () => Array.from(register.values()).map(({ id, titel, prototype }) => ({ id, titel, prototype }));

  const start = () => {
    document.querySelectorAll('[data-spel]').forEach((container) => {
      const spelId = container.dataset.spel;
      const les = Number(container.dataset.les || document.body.dataset.les);
      const spel = register.get(spelId);
      if (!spel) return;

      spel.mount(container, {
        id: spelId,
        les,
        onKlaar: (resultaat) => {
          const sessie = Student.get();
          if (!sessie) return;
          Voortgang.spelResultaat(sessie.studentId, les, spelId, resultaat.score, resultaat.maximum, resultaat.seconden).catch(() => {});
        },
      });
    });
  };

  document.addEventListener('DOMContentLoaded', start);

  return { registreer, lijst };
})();
