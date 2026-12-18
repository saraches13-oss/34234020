/* =========================================================
   PANTALLA COMPLETA (botón de la cabecera)
   Solo aparece en móviles y tablets cuyo navegador lo permite
   (Android sí; iPhone no deja). En pantalla completa desaparece la
   barra del navegador y, si se puede, el móvil se queda en horizontal.
   ========================================================= */
(() => {
  const btn = document.getElementById('full');
  const root = document.documentElement;
  const touch = matchMedia('(pointer: coarse)').matches;
  const enabled = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (!btn || !touch || !enabled) return;
  btn.hidden = false;

  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

  btn.addEventListener('click', async () => {
    try {
      if (isFull()) {
        await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' });
      // en pantalla completa algunos móviles dejan fijar la orientación horizontal
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    } catch (e) { /* si el navegador no deja, no pasa nada */ }
  });

  const sync = () => {
    const on = isFull();
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-label', on ? 'Salir de pantalla completa' : 'Pantalla completa');
    btn.title = btn.getAttribute('aria-label');
  };
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
})();
