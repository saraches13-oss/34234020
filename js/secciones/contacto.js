/* =========================================================
   CONTACTO
   - Botones de copiar (todo lo que lleva data-copy): copia y avisa abajo.
   - Separa cada cifra de los teléfonos para que se rellenen de rojo.
   - Pone el año actual en el ©.
   (La tinta del correo la hace js/efectos/tinta.js.)
   ========================================================= */
(() => {
  const yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* copiar al portapapeles */
  const toast = document.getElementById('toast');
  let toastTimer;
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      // respaldo para navegadores sin acceso al portapapeles (p. ej. abriendo el archivo en local)
      const t = Object.assign(document.createElement('textarea'), { value: text });
      t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    }
  }
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const ok = await copy(b.dataset.copy);
    b.classList.toggle('copied', ok);                       // el icono pasa a ✓
    toast.textContent = ok ? `${b.dataset.copy} copiado` : 'No se pudo copiar';
    toast.classList.add('show');
    clearTimeout(toastTimer);
    document.querySelectorAll('.c-btn.copied').forEach(x => x !== b && x.classList.remove('copied'));
    toastTimer = setTimeout(() => { toast.classList.remove('show'); b.classList.remove('copied'); }, 1800);
  }));

  /* cada cifra del teléfono en su caja, para rellenarla y que rebote */
  document.querySelectorAll('.ct-tel').forEach(g => {
    g.innerHTML = [...g.textContent].map(ch => ch === ' ' ? '<span class="d sp"> </span>' : `<span class="d">${ch}</span>`).join('');
    g.querySelectorAll('.d').forEach((d, i) => d.style.transitionDelay = `${i * 25}ms`);
  });
})();
