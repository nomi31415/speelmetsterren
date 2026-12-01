(() => {
  if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function replaceChildren() {
      while (this.firstChild) this.removeChild(this.firstChild);
      this.append.apply(this, arguments);
    };
  }
})();

(() => {
  const script = document.currentScript;
  if (!script || !window.fetch) return;

  const offlinePagina = new URL('../offline.html', script.src).href;
  const origineleFetch = window.fetch.bind(window);

  const naarOffline = () => {
    try {
      sessionStorage.setItem('offline-terug', location.href);
    } catch (fout) {
      void fout;
    }
    location.replace(offlinePagina);
  };

  window.fetch = (...argumenten) =>
    origineleFetch(...argumenten).catch((fout) => {
      if (navigator.onLine === false) naarOffline();
      throw fout;
    });
})();
