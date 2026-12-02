const OptioneleAfbeelding = (() => {
  const koppel = (afbeelding) => {
    if (afbeelding.complete && afbeelding.naturalWidth === 0 && afbeelding.getAttribute('src')) {
      afbeelding.remove();
      return;
    }
    afbeelding.addEventListener('error', () => afbeelding.remove(), { once: true });
  };

  const start = () => document.querySelectorAll('img[data-optioneel]').forEach(koppel);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  return { koppel };
})();
