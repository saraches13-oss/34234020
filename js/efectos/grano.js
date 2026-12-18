/* =========================================================
   BUNGY SYSTEM — grano vivo del fondo ("tele sin señal", en suave)
   Cada grano mide un píxel y tiene el color del fondo: un poco más
   claro o un poco más oscuro. No parpadea: el grano se desliza muy
   despacio en dos capas que van en direcciones distintas, y unas zonas
   grandes donde se nota algo más se desplazan como nubes.
   Alrededor del ratón, una luz suave que lo sigue con retraso hace que
   el grano se note un poco más; al parar, se apaga despacio.
   Un solo lienzo WebGL que se coloca en la página visible (páginas
   oscuras, modo escritorio). Si no hay WebGL, queda el grano fijo del CSS.
   ========================================================= */
(() => {
  const PAGES = ['empresa', 'ingenieria', 'servicios', 'material', 'clientes', 'contacto'];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (matchMedia('(pointer: coarse)').matches) return;   // en móvil/tablet se queda el grano fijo del CSS: menos batería
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return;
  cv.className = 'grain';
  cv.setAttribute('aria-hidden', 'true');

  const VS = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
  const FS = `precision highp float;
    uniform float t, mv; uniform vec2 m;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    // ruido de 1 px con interpolación: al desplazarse se desliza suave, sin saltos ni parpadeo
    float n(vec2 p){ vec2 i = floor(p), f = fract(p);
      return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
    // ruido grande y suave para las "nubes" que respiran
    float big(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h(i * 7.1), h((i + vec2(1., 0.)) * 7.1), f.x), mix(h((i + vec2(0., 1.)) * 7.1), h((i + 1.) * 7.1), f.x), f.y); }
    void main(){
      vec2 p = gl_FragCoord.xy;
      // dos capas de grano que se deslizan despacio en direcciones distintas
      float g = n(p + t * vec2(1.7, .7)) * .55 + n(p * 1.0 + vec2(311.7, 97.3) - t * vec2(.8, 1.5)) * .45;
      g = g * 2. - 1.;
      // zonas que se notan algo más o algo menos, moviéndose como nubes
      float cloud = .7 + .6 * big(p / 380. + t * vec2(.012, -.008));
      // luz suave alrededor del ratón
      float r = length(p - m), lamp = exp(-r * r / 26000.) * mv;
      float a = .05 * cloud + lamp * .05;
      g *= a;
      gl_FragColor = g > 0. ? vec4(vec3(g), g) : vec4(0., 0., 0., -g * 1.3);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = { t: gl.getUniformLocation(pr, 't'), mv: gl.getUniformLocation(pr, 'mv'), m: gl.getUniformLocation(pr, 'm') };
  document.body.classList.add('live-grain');   // el grano fijo del CSS ya no hace falta

  let W = 0, H = 0;
  function resize() {
    const r = medir(cv);   // medir(): js/medidas.js
    if (!r.width) return;
    W = cv.width = Math.round(r.width); H = cv.height = Math.round(r.height);   // 1 grano = 1 píxel CSS
    gl.viewport(0, 0, W, H);
  }

  // el ratón: una luz que lo sigue con retraso, se enciende al moverlo y se apaga despacio
  let tx = -1e4, ty = -1e4, mx = -1e4, my = -1e4, want = 0, energy = 0;
  addEventListener('pointermove', e => {
    if (!on) return;
    const r = medir(cv), p = punto(e.clientX, e.clientY);
    tx = p.x - r.left; ty = p.y - r.top;
    if (mx < -1e3) { mx = tx; my = ty; }
    want = 1;
  }, { passive: true });

  let raf = 0, last = 0, on = false;
  function frame(t) {
    raf = 0;
    if (!on || document.hidden) { last = 0; return; }
    const dt = last ? Math.min((t - last) / 1000, .05) : 0; last = t;
    const k = 1 - Math.exp(-dt * 3);
    mx += (tx - mx) * k; my += (ty - my) * k;
    energy += (want - energy) * (1 - Math.exp(-dt * (want ? 2 : .7)));
    want *= Math.exp(-dt * 1.2);
    gl.uniform1f(U.t, t / 1000);
    gl.uniform1f(U.mv, energy);
    gl.uniform2f(U.m, mx, H - my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (on && !raf) raf = requestAnimationFrame(frame); };

  addEventListener('bs:page', e => {
    const p = document.getElementById(e.detail);
    on = document.body.classList.contains('pager') && PAGES.includes(e.detail) && !!p;
    if (!on) { cv.remove(); return; }
    if (cv.parentElement !== p) { p.prepend(cv); resize(); }
    wake();
  });
  addEventListener('resize', () => { if (on) resize(); });
  document.addEventListener('visibilitychange', wake);
})();
