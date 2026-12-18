/* =========================================================
   INGENIERÍA — medidor de carga
   La primera vez que se entra, el arco rojo se llena y el número
   sube hasta 1.000 kg. (El render 3D está en ingenieria-3d.js.)
   ========================================================= */
(() => {
  const MAX_KG = 1000;
  const fill = document.getElementById('gauge-fill');
  const num = document.getElementById('gauge-num');
  if (!fill || !num) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let done = false;

  addEventListener('bs:page', e => {
    if (e.detail !== 'ingenieria' || done) return;
    done = true;
    const dur = reduced ? 1200 : 2200, t0 = performance.now() + 300;
    fill.style.transitionDelay = '.3s';
    fill.style.strokeDashoffset = 0;                       // el arco se llena (transición en el CSS)
    (function step(t) {
      const k = dur ? Math.min(Math.max((t - t0) / dur, 0), 1) : 1;
      num.textContent = Math.round(MAX_KG * (1 - Math.pow(1 - k, 3))).toLocaleString('es-ES');
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  });
})();
