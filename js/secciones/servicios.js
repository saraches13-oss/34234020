/* =========================================================
   SERVICIOS — franjas
   Al pasar el ratón (o pulsar) una franja, se abre y las demás se cierran.
   ========================================================= */
(() => {
  const strips = [...document.querySelectorAll('.strip')];
  const open = s => strips.forEach(x => x.classList.toggle('is-open', x === s));
  strips.forEach(s => {
    s.addEventListener('mouseenter', () => { if (document.body.classList.contains('pager')) open(s); });
    s.addEventListener('focus', () => open(s));
    s.addEventListener('click', () => open(s));
  });
})();
