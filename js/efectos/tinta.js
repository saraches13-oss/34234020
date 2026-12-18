/* =========================================================
   BUNGY · tinta roja flotando en agua (marmolado)
   - Dentro de las letras hay una lámina de agua con anillos de tinta roja.
   - Nada más cargar, la palabra ya está llena: muchas gotas en anillos
     forman un mármol rojo y blanco (la fórmula exacta del marmolado).
   - El ratón o el dedo remueven el agua y deforman el mármol (no lo borran).
   - De vez en cuando una corriente invisible recorre la palabra con una
     curva distinta (onda, rizos, remolino o arco) y lo vuelve a remover.
   Simulación de fluidos en la GPU (WebGL2). Si el navegador no puede,
   la palabra se queda en blanco normal.
   ========================================================= */
(() => {
const TOUCH = matchMedia('(pointer: coarse)').matches;   // móvil o tablet
/* inkWord(elemento, colorBase, colorTinta): la misma tinta para cualquier palabra.
   BUNGY: blanca con tinta roja. Con data-ink="#base,#tinta" en otro elemento se reutiliza. */
function inkWord(big, BASE, INK) {
  const title = big.closest('.hero-title') || big.parentElement;
  if (getComputedStyle(title).position === 'static') title.style.position = 'relative';
  const WORD = big.textContent.trim();

  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
  const mc = document.createElement('canvas'), m2 = mc.getContext('2d');
  // Safari no sabe ensanchar la letra en un canvas (fontStretch): ahí se dibuja normal y se estira a lo ancho
  const canStretch = 'fontStretch' in m2;
  cv.className = 'ink-canvas';
  cv.setAttribute('aria-hidden', 'true');

  const base = document.createElement('i');            // marca la línea base del texto
  base.className = 'ink-base';
  big.append(base);

  /* ---------------- shaders ---------------- */
  const VS = `#version 300 es
  in vec2 aPos; uniform vec2 texel;
  out vec2 vUv, vL, vR, vT, vB;
  void main(){ vUv = aPos*.5+.5; vL = vUv-vec2(texel.x,0.); vR = vUv+vec2(texel.x,0.);
    vT = vUv+vec2(0.,texel.y); vB = vUv-vec2(0.,texel.y); gl_Position = vec4(aPos,0.,1.); }`;
  const H = `#version 300 es
  precision highp float; precision highp sampler2D;
  in vec2 vUv, vL, vR, vT, vB; out vec4 o;`;
  const FS = {
    splat: `${H} uniform sampler2D uTarget; uniform float aspect, radius; uniform vec3 color; uniform vec2 point;
      void main(){ vec2 p = vUv-point; p.x *= aspect; o = vec4(texture(uTarget,vUv).xyz + exp(-dot(p,p)/radius)*color, 1.); }`,
    advect: `${H} uniform sampler2D uVelocity, uSource; uniform vec2 simTexel; uniform float dt, dissipation;
      void main(){ vec2 c = vUv - dt*texture(uVelocity,vUv).xy*simTexel; o = texture(uSource,c)/(1.+dissipation*dt); }`,
    divergence: `${H} uniform sampler2D uVelocity;
      void main(){ float L=texture(uVelocity,vL).x, R=texture(uVelocity,vR).x, T=texture(uVelocity,vT).y, B=texture(uVelocity,vB).y;
        vec2 C=texture(uVelocity,vUv).xy; if(vL.x<0.)L=-C.x; if(vR.x>1.)R=-C.x; if(vT.y>1.)T=-C.y; if(vB.y<0.)B=-C.y;
        o = vec4(.5*(R-L+T-B),0.,0.,1.); }`,
    curl: `${H} uniform sampler2D uVelocity;
      void main(){ float L=texture(uVelocity,vL).y, R=texture(uVelocity,vR).y, T=texture(uVelocity,vT).x, B=texture(uVelocity,vB).x;
        o = vec4(.5*(R-L-T+B),0.,0.,1.); }`,
    vorticity: `${H} uniform sampler2D uVelocity, uCurl; uniform float curl, dt;
      void main(){ float L=texture(uCurl,vL).x, R=texture(uCurl,vR).x, T=texture(uCurl,vT).x, B=texture(uCurl,vB).x, C=texture(uCurl,vUv).x;
        vec2 f = .5*vec2(abs(T)-abs(B), abs(R)-abs(L)); f /= length(f)+1e-4; f *= curl*C; f.y *= -1.;
        o = vec4(clamp(texture(uVelocity,vUv).xy + f*dt, -1000., 1000.), 0., 1.); }`,
    pressure: `${H} uniform sampler2D uPressure, uDivergence;
      void main(){ float L=texture(uPressure,vL).x, R=texture(uPressure,vR).x, T=texture(uPressure,vT).x, B=texture(uPressure,vB).x;
        o = vec4((L+R+B+T-texture(uDivergence,vUv).x)*.25,0.,0.,1.); }`,
    gradient: `${H} uniform sampler2D uPressure, uVelocity;
      void main(){ float L=texture(uPressure,vL).x, R=texture(uPressure,vR).x, T=texture(uPressure,vT).x, B=texture(uPressure,vB).x;
        o = vec4(texture(uVelocity,vUv).xy - vec2(R-L,T-B), 0., 1.); }`,
    clear: `${H} uniform sampler2D uTexture; uniform float value; void main(){ o = value*texture(uTexture,vUv); }`,
    /* gota de marmolado: empuja lo que había hacia fuera conservando el área */
    drop: `${H} uniform sampler2D uDye; uniform vec2 c, res; uniform float dr2, val;
      void main(){ vec2 d = vUv*res - c; float L2 = max(dot(d,d), 1e-4);
        vec4 old = texture(uDye, (c + d*sqrt(max(1.-dr2/L2, 0.)))/res);
        float t = smoothstep(sqrt(dr2)+1., sqrt(dr2)-1., sqrt(L2));
        o = vec4(mix(old.x, val, t), 0., 0., 1.); }`,
    display: `${H} uniform sampler2D uDye, uMask; uniform vec3 red, base;
      void main(){ float d = texture(uDye,vUv).x; float e = max(fwidth(d), 1e-3)*.8;
        float a = smoothstep(.5-e, .5+e, d);
        float m = texture(uMask,vUv).a;
        o = vec4(mix(base, red, a)*m, m); }`
  };

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const P = {};
  try {
    const vs = compile(gl.VERTEX_SHADER, VS);
    for (const k in FS) {
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, FS[k]));
      gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name);
      }
      P[k] = { p, u };
    }
  } catch (e) { console.warn('ink:', e); return; }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function fbo(w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  const dbl = (w, h) => ({ read: fbo(w, h), write: fbo(w, h), swap() { [this.read, this.write] = [this.write, this.read]; } });
  const free = o => { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } };

  function run(name, target, texel, set) {
    const { p, u } = P[name];
    gl.useProgram(p);
    gl.uniform2f(u.texel, texel[0], texel[1]);
    let unit = 0;
    const tex = (n, o) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, o.t || o); gl.uniform1i(u[n], unit++); };
    set(u, tex);
    if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h); }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /* ---------------- medidas y máscara de las letras ---------------- */
  let W = 0, Hh = 0, dpr = 1, fsz = 100, pad = 0, ok = false;
  let sw = 0, sh = 0, dw = 0, dh = 0;          // rejilla de simulación y de tinta
  let vel, dye, divg, curlT, pres, maskT = null;

  function layout() {
    const cs = getComputedStyle(big);
    fsz = parseFloat(cs.fontSize);
    pad = Math.round(fsz * .12);
    const tr = medir(title), br = medir(big), bl = medir(base);   // medir(): js/medidas.js
    const nW = Math.ceil(br.width + pad * 2), nH = Math.ceil(br.height + pad * 2);
    cv.style.left = (br.left - tr.left - pad) + 'px';
    cv.style.top = (br.top - tr.top - pad) + 'px';
    cv.style.width = nW + 'px'; cv.style.height = nH + 'px';
    const nd = Math.min(devicePixelRatio || 1, 1.5);
    const changed = nW !== W || nH !== Hh || nd !== dpr;
    W = nW; Hh = nH; dpr = nd;
    dw = cv.width = Math.round(W * dpr); dh = cv.height = Math.round(Hh * dpr);
    sh = W / Hh > 5 ? 80 : 110; sw = Math.round(sh * W / Hh);

    // máscara: la palabra dibujada en blanco
    mc.width = dw; mc.height = dh;
    m2.setTransform(dpr, 0, 0, dpr, 0, 0);
    m2.font = `${cs.fontWeight} ${fsz}px ${cs.fontFamily}`;
    if (canStretch) m2.fontStretch = 'expanded';
    if ('letterSpacing' in m2) m2.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const sx = br.width / m2.measureText(WORD).width;
    ok = canStretch ? m2.fontStretch === 'expanded' && sx > .9 && sx < 1.1 : sx > .9 && sx < 1.7;
    big.classList.toggle('ink-on', ok);
    if (!ok) { cv.style.display = 'none'; return; }
    cv.style.display = '';
    m2.fillStyle = '#fff';
    m2.translate(pad, bl.bottom - br.top + pad); m2.scale(sx, 1);
    m2.fillText(WORD, 0, 0);
    if (!maskT) maskT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, maskT);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    if (changed || !vel) {
      [vel, dye, pres].forEach(d => d && (free(d.read), free(d.write)));
      [divg, curlT].forEach(free);
      vel = dbl(sw, sh); pres = dbl(sw, sh); divg = fbo(sw, sh); curlT = fbo(sw, sh); dye = dbl(dw, dh);
      drops.length = 0; seed();
    }
    paint();
  }

  /* ---------------- gotas (marmolado) ---------------- */
  const drops = [];
  const now = () => performance.now();
  function bullseye(x, y, R, t0, rings = 4) {          // x, y en px CSS dentro del canvas
    for (let i = 0; i < rings; i++)
      drops.push({ x: x * dpr, y: (Hh - y) * dpr, R: R * dpr * (1 - i * .17) * (i % 2 ? 1 : .78), val: i % 2 ? 0 : 1, t0: t0 + i * 380, dur: 900, done: 0 });
  }
  function seed() {
    const t = now() - 20000, h = Hh;          // en el pasado: el mármol aparece ya hecho, sin esperar
    let spots = [[.08, .55, .55], [.27, .4, .42], [.45, .62, .5], [.63, .38, .46], [.82, .58, .52], [.96, .42, .4]];
    const n = Math.round(6 * W / Hh / 3.5);         // palabras largas: más manchas repartidas
    if (n > 6) spots = Array.from({ length: n }, (_, i) => [.03 + .94 * i / (n - 1), i % 2 ? .4 : .58, .45 + (i % 3) * .05]);
    spots.forEach(([fx, fy, fr], i) => bullseye(fx * W, fy * h, fr * h * .85, t + i * 260, 3));
    // más gotas de anillos encima, para que la palabra quede llena de mármol
    const extra = Math.round(6 * Math.max(1, W / Hh / 3.5));
    for (let i = 0; i < extra; i++) bullseye(W * rnd(.06, .94), h * rnd(.28, .72), h * rnd(.14, .3), t + 1600 + i * 220, 3);
  }
  const ease = k => 1 - Math.pow(1 - k, 3);
  function applyDrops(t) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (t < d.t0) continue;
      const k = Math.min((t - d.t0) / d.dur, 1), r = d.R * ease(k), r2 = r * r, dr2 = r2 - d.done;
      if (dr2 > .5) {
        run('drop', dye.write, [1 / dw, 1 / dh], (u, tex) => {
          tex('uDye', dye.read); gl.uniform2f(u.c, d.x, d.y); gl.uniform2f(u.res, dw, dh);
          gl.uniform1f(u.dr2, dr2); gl.uniform1f(u.val, d.val);
        });
        dye.swap(); d.done = r2;
      }
      if (k >= 1) drops.splice(i, 1);
    }
  }

  /* ---------------- el dedo ---------------- */
  const pushes = [];
  let lastP = null, userAt = -1e9;
  function push(x, y, dx, dy, f = 55) { pushes.push({ x, y, dx, dy, f }); }
  addEventListener('pointermove', e => {
    if (!ok || !visible) return;
    const r = medir(cv), p = punto(e.clientX, e.clientY);
    const x = p.x - r.left, y = p.y - r.top;
    if (x < -30 || y < -30 || x > r.width + 30 || y > r.height + 30) { lastP = null; return; }
    if (lastP) push(x, y, x - lastP.x, y - lastP.y);
    lastP = { x, y }; userAt = now(); wake();
  }, { passive: true });

  /* Barridos: una corriente invisible recorre la palabra con una curva
     distinta cada vez (onda, bucles, espiral o arco) y remueve el mármol. */
  let nextSweep = 0, auto = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function newSweep(t) {
    const span = Math.min(W * 1.1, Hh * rnd(3.2, 4.2));           // tramo que recorre
    const x0 = W <= span ? -W * .05 : rnd(-Hh * .3, W - span + Hh * .3);
    const y0 = rnd(.35, .65), flip = Math.random() < .5;
    const kinds = ['wave', 'loops', 'spiral', 'arc'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    let path;
    if (kind === 'wave') {
      const A = rnd(.14, .26), fq = rnd(.8, 1.7), ph = rnd(0, 6.28);
      path = k => [k * span, Hh * (y0 + A * Math.sin(6.283 * fq * k + ph))];
    } else if (kind === 'loops') {                                  // rizos que van avanzando
      const n = Math.round(rnd(2, 3.4)), R = Hh * rnd(.18, .24);
      path = k => [k * span + R * Math.sin(6.283 * n * k) * 1.6, Hh * y0 + R * Math.cos(6.283 * n * k)];
    } else if (kind === 'spiral') {                                 // remolino que se cierra
      const turns = rnd(1.2, 2), cx = span / 2, dirS = Math.random() < .5 ? 1 : -1;
      path = k => { const th = dirS * 6.283 * turns * k, r = Hh * .42 * (1 - k * .75);
        return [cx + r * Math.cos(th) * 1.5, Hh * .5 + r * Math.sin(th)]; };
    } else {                                                        // arco amplio
      const p = [[0, rnd(.2, .8)], [.33, rnd(-.3, 1.3)], [.66, rnd(-.3, 1.3)], [1, rnd(.2, .8)]];
      path = k => { const u = 1 - k, w = [u * u * u, 3 * u * u * k, 3 * u * k * k, k * k * k];
        return [span * w.reduce((s, c, i) => s + c * p[i][0], 0), Hh * w.reduce((s, c, i) => s + c * p[i][1], 0)]; };
    }
    auto = { t0: t, dur: rnd(2400, 3600), prev: null,
      at: k => { const [x, y] = path(k); return [x0 + (flip ? span - x : x), y]; } };
  }
  function idle(t) {
    if (TOUCH) return;
    if (!nextSweep) nextSweep = t + 1200;
    if (!auto && t > nextSweep && t - userAt > 1200) newSweep(t);
    if (auto) {
      const k = (t - auto.t0) / auto.dur;
      if (k > 1) { auto = null; nextSweep = t + rnd(1200, 3000) * Math.min(1, 3.5 * Hh / W + .35); return; }
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;   // arranca y frena suave
      const [x, y] = auto.at(e);
      if (auto.prev) push(x, y, x - auto.prev[0], y - auto.prev[1], 42);
      auto.prev = [x, y];
    }
  }

  /* ---------------- paso de simulación ---------------- */
  function step(dt) {
    const st = [1 / sw, 1 / sh];
    for (const p of pushes.splice(0)) {
      const f = p.f;
      run('splat', vel.write, st, (u, tex) => {
        tex('uTarget', vel.read); gl.uniform1f(u.aspect, W / Hh); gl.uniform1f(u.radius, .0045);
        gl.uniform2f(u.point, p.x / W, 1 - p.y / Hh);
        gl.uniform3f(u.color, p.dx / W * sw * f, -p.dy / Hh * sh * f, 0);
      });
      vel.swap();
    }
    run('curl', curlT, st, (u, tex) => tex('uVelocity', vel.read));
    run('vorticity', vel.write, st, (u, tex) => { tex('uVelocity', vel.read); tex('uCurl', curlT); gl.uniform1f(u.curl, 10); gl.uniform1f(u.dt, dt); });
    vel.swap();
    run('divergence', divg, st, (u, tex) => tex('uVelocity', vel.read));
    run('clear', pres.write, st, (u, tex) => { tex('uTexture', pres.read); gl.uniform1f(u.value, .8); });
    pres.swap();
    for (let i = 0; i < 20; i++) {
      run('pressure', pres.write, st, (u, tex) => { tex('uPressure', pres.read); tex('uDivergence', divg); });
      pres.swap();
    }
    run('gradient', vel.write, st, (u, tex) => { tex('uPressure', pres.read); tex('uVelocity', vel.read); });
    vel.swap();
    run('advect', vel.write, st, (u, tex) => {
      tex('uVelocity', vel.read); tex('uSource', vel.read);
      gl.uniform2f(u.simTexel, st[0], st[1]); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, .9);
    });
    vel.swap();
    run('advect', dye.write, [1 / dw, 1 / dh], (u, tex) => {
      tex('uVelocity', vel.read); tex('uSource', dye.read);
      gl.uniform2f(u.simTexel, st[0], st[1]); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, 0);
    });
    dye.swap();
  }

  function paint() {
    run('display', null, [1 / dw, 1 / dh], (u, tex) => {
      tex('uDye', dye.read); tex('uMask', maskT); gl.uniform3f(u.red, ...INK); gl.uniform3f(u.base, ...BASE);
    });
  }

  /* ---------------- bucle: solo cuando se ve ----------------
     En móvil/tablet (pantalla táctil) no hay barridos automáticos y el bucle
     se para a los 2,5 s sin tocar: el mármol se queda quieto y el scroll va fluido. */
  let visible = false, raf = 0, lastT = 0;
  function frame(t) {
    raf = 0;
    if (!visible || document.hidden || !ok) { lastT = 0; return; }
    const dt = lastT ? Math.min((t - lastT) / 1000, 1 / 30) : 1 / 60;
    lastT = t;
    idle(t);
    applyDrops(t);
    step(dt);
    paint();
    if (TOUCH && !drops.length && !auto && now() - userAt > 2500) { lastT = 0; return; }   // táctil: reposo
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  new IntersectionObserver(es => {
    const v = es[0].isIntersecting;
    if (v === visible) return;
    visible = v;
    if (v) nextSweep = now() + 900;
    wake();
  }, { threshold: .2 }).observe(title);
  document.addEventListener('visibilitychange', wake);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; big.classList.remove('ink-on'); cv.style.display = 'none'; });

  title.append(cv);
  const start = () => { layout(); new ResizeObserver(() => layout()).observe(big); wake(); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
}

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  // misma condición de móvil que css/90-movil.css: en vertical el correo es pequeño y va sin tinta.
  // Si luego giran el móvil a horizontal, la tinta del correo se pone en ese momento.
  const small = matchMedia('(orientation: portrait) and (min-width: 601px) and (max-width: 1100px), (pointer: fine) and (max-width: 600px)');
  const hb = document.querySelector('.hero-big');
  if (hb) inkWord(hb, rgb('#ffffff'), rgb('#e30613'));
  let inked = false;
  const inkOthers = () => {
    if (inked || small.matches) return;
    inked = true;
    document.querySelectorAll('[data-ink]').forEach(el => {
      const [b, i] = el.dataset.ink.split(',').map(x => x.trim());
      inkWord(el, rgb(b), rgb(i));
    });
  };
  inkOthers();
  small.addEventListener('change', inkOthers);
})();
