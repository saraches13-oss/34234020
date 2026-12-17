/* =========================================================
   MATERIAL — piezas colgadas que se balancean
   - Al pasar el ratón por una pieza, su ficha sale grande a la izquierda.
   - El ratón la empuja un poco y oscila como un péndulo hasta pararse.
   Solo se mueve mientras se está en la página de Material.
   ========================================================= */
(() => {
  const rack = document.getElementById('rack');
  if (!rack) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mats = [...rack.querySelectorAll('.mat')];
  const detail = document.getElementById('mat-detail');

  // Ajustes del movimiento (más pequeño = más tranquilo)
  const PUSH = .0011;        // fuerza del empujón del ratón
  const MAX_ANGLE = .04;     // inclinación máxima (radianes)
  const DAMPING = 2.6;       // cuánto frena

  const sim = mats.map(() => ({ a: 0, w: 0 }));   // ángulo y velocidad de cada pieza
  let on = false, raf = 0, lastT = 0, lastX = null;

  /* ficha grande de la pieza señalada */
  const select = (m, anim = true) => {
    if (m.classList.contains('active')) return;
    mats.forEach(x => x.classList.toggle('active', x === m));
    detail.innerHTML = m.querySelector('.mat-cap').innerHTML;
    detail.classList.remove('swap');
    if (anim) { void detail.offsetWidth; detail.classList.add('swap'); }
  };
  select(mats[0], false);
  mats.forEach(m => {
    m.addEventListener('mouseenter', () => select(m));
    m.addEventListener('focus', () => select(m));
    m.addEventListener('click', () => select(m));
  });

  /* el ratón empuja la pieza que toca, según lo rápido que pase */
  rack.addEventListener('pointermove', e => {
    if (lastX !== null && on) {
      const m = e.target.closest('.mat');
      if (m) { const s = sim[mats.indexOf(m)]; s.w += Math.max(-20, Math.min(20, e.clientX - lastX)) * PUSH; }
    }
    lastX = e.clientX;
  });
  rack.addEventListener('pointerleave', () => { lastX = null; });

  /* péndulo */
  function tick(t) {
    raf = 0;
    if (!on || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min((t - lastT) / 1000, 1 / 30) : 1 / 60;
    lastT = t;
    mats.forEach((m, i) => {
      const s = sim[i], L = Math.max(m.offsetHeight, 100) * .62;   // largo del péndulo
      const breeze = reduced ? 0 : Math.sin(t / 1000 * (.7 + i * .13) + i * 2) * .006;   // brisa muy leve
      s.w += (-(2600 / L) * Math.sin(s.a) - DAMPING * s.w + breeze) * dt;
      s.a = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, s.a + s.w * dt));
      m.style.transform = `rotate(${s.a}rad)`;
    });
    raf = requestAnimationFrame(tick);
  }

  addEventListener('bs:page', e => {
    const was = on;
    on = document.body.classList.contains('pager') && e.detail === 'material';
    if (on && !was && !reduced) sim.forEach((s, i) => { s.w = (i % 2 ? -1 : 1) * (.06 + i * .01); });   // al llegar: recién colgadas
    if (on && !raf) raf = requestAnimationFrame(tick);
    if (!on) mats.forEach(m => { m.style.transform = ''; });
  });
})();
