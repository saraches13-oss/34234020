/* =========================================================
   MEDIDAS — posiciones "sin girar"
   En un móvil en vertical la web se dibuja girada 90° (css/19-movil-girado.css)
   y getBoundingClientRect() devuelve medidas de pantalla, giradas.
   Estas dos funciones devuelven siempre las medidas como si no hubiera giro:
     medir(el)          → { left, top, right, bottom, width, height }
     punto(clientX, clientY) → { x, y }
   Úsalas en vez de getBoundingClientRect() / e.clientX en los scripts de la web.
   ========================================================= */
(() => {
  const girado = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 1100px)');
  const anchoPantalla = () => document.documentElement.clientWidth;

  window.medir = el => {
    const r = el.getBoundingClientRect();
    if (!girado.matches) return r;
    const left = r.top, top = anchoPantalla() - r.right, width = r.height, height = r.width;
    return { left, top, width, height, right: left + width, bottom: top + height };
  };
  window.punto = (x, y) => girado.matches ? { x: y, y: anchoPantalla() - x } : { x, y };
})();
