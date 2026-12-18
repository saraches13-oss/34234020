/* =========================================================
   AVISO "GIRA EL MÓVIL" (estilos en css/18-aviso-girar.css)
   - Sale una vez al entrar, si es un móvil o tablet en vertical.
   - Si lo giran, el aviso se va solo; si pulsan "Seguir en vertical", también.
   - No vuelve a salir hasta que recarguen. No guarda nada en el navegador.
   ========================================================= */
(() => {
  const tip = document.getElementById('rotate-tip');
  if (!tip) return;
  // pantalla táctil: se comprueba de dos formas porque algunos móviles solo responden a una
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
  const portraitTouch = matchMedia('(orientation: portrait) and (max-width: 1100px)');
  let done = false;

  function show() {
    if (done || !touch || !portraitTouch.matches) return;
    tip.hidden = false;
    requestAnimationFrame(() => tip.classList.add('show'));
    tip.querySelector('.rt-close').focus({ preventScroll: true });
  }
  function close() {
    done = true;
    tip.classList.remove('show');
    setTimeout(() => { tip.hidden = true; }, 400);
  }

  setTimeout(show, 900);                                    // un momento después de entrar
  portraitTouch.addEventListener('change', () => { if (!portraitTouch.matches && !tip.hidden) close(); });
  tip.querySelector('.rt-close').addEventListener('click', close);
  tip.addEventListener('click', e => { if (e.target === tip) close(); });   // tocar fuera también cierra
  addEventListener('keydown', e => { if (e.key === 'Escape' && !tip.hidden) close(); });
})();
