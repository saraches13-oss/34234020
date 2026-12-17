/* =========================================================
   EMPRESA — años de experiencia y línea de la historia
   Al entrar en Empresa, el número de años cuenta desde 0 a la vez
   que la línea roja recorre la cronología (css/11-empresa.css).
   Los dos llegan al final justo cuando la línea toca "Hoy".
   ========================================================= */
(() => {
  const FOUNDED = 1993;                                   // año de fundación
  const yearsEl = document.getElementById('years');
  const timeline = document.querySelector('.timeline');
  if (!yearsEl || !timeline) return;
  const years = new Date().getFullYear() - FOUNDED;
  yearsEl.textContent = years;

  // Mismos tiempos que la línea en el CSS: empieza a los .6 s (--d) y tarda 1,8 s en llegar a "Hoy"
  const DELAY = 600, DURATION = 1800;

  addEventListener('bs:page', e => {
    if (e.detail !== 'empresa' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // reinicia la animación de la línea (quitar y volver a poner la clase)
    timeline.classList.remove('tl-run'); void timeline.offsetWidth; timeline.classList.add('tl-run');
    const t0 = performance.now() + DELAY;
    const tick = t => {
      const k = Math.max(0, Math.min((t - t0) / DURATION, 1));
      yearsEl.textContent = Math.round(years * k);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
})();
