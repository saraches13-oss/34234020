/* =========================================================
   CLIENTES — créditos de película
   1. Dentro de cada nombre se añade una copia que lleva el estampado
      del cliente (los estampados están en css/16-clientes.css).
   2. Se duplica la lista debajo para que los créditos suban sin fin.
   ========================================================= */
(() => {
  // 1. copia del nombre para el estampado (aparece al pasar el ratón)
  document.querySelectorAll('.client-wall li').forEach(li => {
    const s = document.createElement('span');
    s.className = 'cl-photo';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = li.textContent;
    li.append(s);
  });

  // 2. créditos sin fin: una copia exacta debajo; al llegar a la mitad vuelven al principio sin que se note
  const roll = document.querySelector('.credits-roll');
  if (!roll) return;
  const copy = document.createElement('div');
  copy.className = 'cr-copy';
  copy.setAttribute('aria-hidden', 'true');
  [...roll.children].forEach(g => copy.append(g.cloneNode(true)));
  roll.append(copy);

  // velocidad constante (píxeles por segundo), sea cual sea la pantalla
  const SPEED = () => Math.max(18, Math.min(innerHeight, document.getElementById('viewport').clientHeight) * .028);
  const setDuration = () => roll.style.setProperty('--dur', (roll.scrollHeight / 2 / SPEED()).toFixed(1) + 's');
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(setDuration);
  addEventListener('resize', setDuration);
})();
