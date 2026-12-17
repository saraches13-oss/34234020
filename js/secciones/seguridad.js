/* =========================================================
   SEGURIDAD — la cuerda que une los pasos
   Dibuja la cuerda negra pasando por el centro de cada mosquetón.
   Se recalcula al cambiar el tamaño de la ventana.
   La animación de "dibujarse" está en css/14-seguridad.css.
   ========================================================= */
(() => {
  const rope = document.querySelector('.rope');
  if (!rope) return;
  const path = rope.querySelector('path');

  function draw() {
    const wrap = rope.parentElement.getBoundingClientRect();
    if (!wrap.width) return;
    const edge = rope.closest('.panel').getBoundingClientRect().left - wrap.left;   // borde izquierdo de la página
    // centro de cada mosquetón (el ::before de cada paso)
    const pts = [...rope.parentElement.querySelectorAll('.steps li')].map(li => {
      const r = li.getBoundingClientRect(), k = getComputedStyle(li, '::before');
      return [r.left - wrap.left + parseFloat(k.left) + parseFloat(k.width) / 2,
              r.top - wrap.top + parseFloat(k.top) + parseFloat(k.height) / 2];
    });
    if (!pts.length) return;
    const y = pts[0][1];
    // entra desde el borde, cuelga un poco entre mosquetones y sale ondulando hasta el final
    let d = `M${edge} ${y - 6} C${edge * .6} ${y + 10} ${pts[0][0] * .4 + edge * .1} ${y} ${pts[0][0]} ${y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1][0], b = pts[i][0], sag = (b - a) * .07;
      d += ` C${a + (b - a) * .3} ${y + sag} ${a + (b - a) * .7} ${y + sag} ${b} ${y}`;
    }
    const a = pts[pts.length - 1][0], b = wrap.width, s = Math.max(14, (b - a) * .08);
    d += ` C${a + (b - a) * .35} ${y + s} ${a + (b - a) * .7} ${y - s * .7} ${b} ${y - 4}`;
    path.setAttribute('d', d);
    rope.style.setProperty('--len', Math.ceil(path.getTotalLength()) + 2);   // largo, para la animación
  }
  addEventListener('resize', draw);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
})();
