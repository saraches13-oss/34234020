/* =========================================================
   PÁGINAS — el pase de diapositivas
   Un gesto (rueda, flecha, swipe, teclado o clic en la cuerda) = una página.
   La página entra deslizando y "rebota" al encajar, como un salto bungy.
   En móvil cada sección es una pantalla y el scroll encaja de una en una
   (lo hace el CSS: css/90-movil.css); a la derecha, un punto por página.

   Cada vez que se llega a una página se lanza el evento 'bs:page'
   con el id de la sección (p. ej. 'empresa'). Los archivos de
   js/secciones/ lo escuchan para arrancar sus animaciones.
   Este archivo se carga el último para que ya estén escuchando.
   ========================================================= */
(() => {
  const body = document.body;
  const viewport = document.getElementById('viewport');
  const track = document.getElementById('track');
  const panels = [...document.querySelectorAll('.panel')];
  const cable = document.getElementById('cable');
  const cableFill = document.getElementById('cable-fill');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');

  // misma condición que en css/90-movil.css: tablet en vertical o ventana de ordenador estrecha
  // = páginas en vertical. (Los móviles en vertical no: la web se gira, ver css/19-movil-girado.css)
  const mobileMQ = matchMedia('(orientation: portrait) and (min-width: 601px) and (max-width: 1100px), (pointer: fine) and (max-width: 600px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = reduced ? 600 : 950;   // ms que tarda en pasar de página
  const LOCK = reduced ? 450 : 700;     // ms sin aceptar otro gesto

  let index = 0, locked = false, pager = false;

  /* ---------- La cuerda de abajo: un mosquetón por sección ---------- */
  const knots = panels.map((p, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ir a ${p.dataset.name}`);
    b.innerHTML = `<span>${p.dataset.name}</span>`;
    if (p.id === 'contacto') b.classList.add('cta');   // Contacto siempre en rojo
    b.addEventListener('click', () => go(i));
    li.append(b);
    cable.append(li);
    return b;
  });

  /* ---------- Móvil: un punto por página a la derecha ---------- */
  const dotsBox = document.createElement('nav');
  dotsBox.className = 'm-dots';
  dotsBox.setAttribute('aria-label', 'Páginas');
  const dots = panels.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ir a ${p.dataset.name}`);
    b.addEventListener('click', () => go(i));
    dotsBox.append(b);
    return b;
  });
  body.append(dotsBox);

  /* ---------- Ir a una página ---------- */
  function go(i, instant = false) {
    i = Math.max(0, Math.min(panels.length - 1, i));
    if (pager) {
      track.style.transition = instant || !DURATION ? 'none' : `transform ${DURATION}ms var(--bungy)`;
      track.style.transform = `translate3d(calc(var(--vw) * ${-i * 100}),0,0)`;
      viewport.scrollLeft = 0;
      locked = true;
      setTimeout(() => { locked = false; }, instant ? 0 : LOCK);
    } else if (!instant) {
      panels[i].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
    index = i;
    render();
  }

  function render() {
    const p = panels[index];
    p.classList.add('in');                                            // activa la animación de entrada (CSS)
    dispatchEvent(new CustomEvent('bs:page', { detail: p.id }));     // avisa a las secciones

    knots.forEach((k, j) => {
      k.classList.toggle('current', j === index);
      k.classList.toggle('done', j < index);
      k.toggleAttribute('aria-current', j === index);
    });
    dots.forEach((d, j) => d.classList.toggle('current', j === index));
    cableFill.style.width = (index / (panels.length - 1) * 100) + '%';  // la cuerda roja llega hasta la página actual
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === panels.length - 1;
    body.classList.toggle('on-red', p.id === 'seguridad');     // cabecera adaptada a la página roja
    if (pager) history.replaceState(null, '', index ? '#' + p.id : location.pathname + location.search);
  }

  /* ---------- Controles ---------- */
  document.querySelectorAll('[data-goto]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    go(panels.findIndex(p => p.id === a.dataset.goto));
  }));
  prevBtn.addEventListener('click', () => go(index - 1));
  nextBtn.addEventListener('click', () => go(index + 1));

  // Rueda / trackpad: un gesto = una página (se ignora la inercia del trackpad)
  let acc = 0, lastWheel = 0, quietNeeded = false;
  addEventListener('wheel', e => {
    if (!pager) return;
    e.preventDefault();
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;
    if (gap > 250) { acc = 0; quietNeeded = false; }
    if (locked || quietNeeded) { if (locked) quietNeeded = true; return; }
    acc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(acc) >= 40) {
      go(index + Math.sign(acc));
      acc = 0;
    }
  }, { passive: false });

  // Teclado: flechas, Av/Re Pág, espacio, Inicio y Fin
  addEventListener('keydown', e => {
    const t = e.target.closest ? e.target : document.body;
    if (!pager || t.closest('input, textarea, select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' && t.closest('button, a')) return;
    const next = ['ArrowRight', 'ArrowDown', 'PageDown', ' '];
    const prev = ['ArrowLeft', 'ArrowUp', 'PageUp'];
    if (next.includes(e.key) && !e.shiftKey) { e.preventDefault(); if (!locked) go(index + 1); }
    else if (prev.includes(e.key) || (e.key === ' ' && e.shiftKey)) { e.preventDefault(); if (!locked) go(index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(panels.length - 1); }
  });

  // Deslizar con el dedo (móviles y tablets)
  // Si el móvil está en vertical la web está girada 90°: el gesto se gira igual para que
  // "deslizar hacia la izquierda" sea siempre hacia la izquierda de lo que se ve.
  const rotatedMQ = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 600px)');
  let tx = 0, ty = 0;
  viewport.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  viewport.addEventListener('touchend', e => {
    if (!pager || locked) return;
    let dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (rotatedMQ.matches) [dx, dy] = [dy, -dx];
    const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
    if (Math.abs(d) > 50) go(index + Math.sign(d));
  }, { passive: true });

  // Con el tabulador, al llegar a algo de otra página, esa página se trae a la vista
  addEventListener('focusin', e => {
    if (!pager) return;
    const p = e.target.closest('.panel');
    viewport.scrollLeft = 0;
    if (p && panels.indexOf(p) !== index) go(panels.indexOf(p), true);
  });
  viewport.addEventListener('scroll', () => { if (pager) viewport.scrollLeft = 0; });

  /* ---------- Móvil: marcar cada sección cuando aparece al hacer scroll ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!pager && en.isIntersecting) { index = panels.indexOf(en.target); render(); }
  }), { threshold: 0.6 });
  panels.forEach(p => io.observe(p));

  /* ---------- Modo según el tamaño de pantalla ---------- */
  function setMode() {
    pager = !mobileMQ.matches;
    body.classList.toggle('pager', pager);          // el CSS y las secciones miran esta clase
    if (!pager) track.style.transform = '';
    else go(index, true);
  }
  mobileMQ.addEventListener('change', setMode);

  // si la dirección lleva #seccion, se empieza en esa sección
  const start = panels.findIndex(p => '#' + p.id === location.hash);
  index = start > 0 ? start : 0;
  setMode();
  if (!pager) render();
})();
