(() => {
  const terug = () => {
    let adres = 'index.html';
    try {
      adres = sessionStorage.getItem('offline-terug') || adres;
    } catch (fout) {
      void fout;
    }
    location.href = adres;
  };

  document.getElementById('opnieuw-knop').addEventListener('click', () => {
    if (navigator.onLine === false) {
      const melding = document.getElementById('offline-melding');
      melding.textContent = 'Je bent nog steeds offline. Probeer het later opnieuw.';
      melding.hidden = false;
      return;
    }
    terug();
  });

  window.addEventListener('online', terug);
})();
