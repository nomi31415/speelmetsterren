const PlaneetGezien = (() => {
  const sleutel = () => {
    const sessie = typeof Student !== 'undefined' ? Student.get() : null;
    return `planeten-gezien-${sessie ? sessie.studentId : 'gast'}`;
  };

  const lees = () => {
    try {
      const lijst = JSON.parse(window.localStorage.getItem(sleutel()) || '[]');
      return new Set(Array.isArray(lijst) ? lijst : []);
    } catch (fout) {
      return new Set();
    }
  };

  const bewaar = (gezien) => {
    try {
      window.localStorage.setItem(sleutel(), JSON.stringify(Array.from(gezien)));
    } catch (fout) {
      return;
    }
  };

  return { lees, bewaar };
})();
