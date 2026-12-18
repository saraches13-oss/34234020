/* =========================================================
   BUNGY SYSTEM — render 3D de Ingeniería
   Plataforma de movimiento en el suelo del plató: seis cilindros
   inclinan un coche a los lados y hacia delante y atrás
   sin salir del set. Modelo GENÉRICO e ilustrativo, generado en
   tiempo real con Three.js: no reproduce ningún diseño real.
   - Aparece "materializándose" desde líneas rojas de plano.
   - Gira solo; se puede girar arrastrando (sin zoom, para no
     interferir con la rueda que pasa de página).
   - El encuadre se ajusta al hueco: crece y encoge con la pantalla.
   - Solo se dibuja mientras la página de Ingeniería está visible.
   Si WebGL o la librería no cargan, se queda el esquema SVG.
   ========================================================= */
(async () => {
  const host = document.getElementById('bp3d');
  if (!host) return;
  const frame = host.closest('.blueprint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let THREE, OrbitControls, RoomEnvironment, RoundedBoxGeometry;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    ({ RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js'));
  } catch (e) { console.warn('3D no disponible, se mantiene el esquema', e); return; }

  /* ---------- Escena ---------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { console.warn('WebGL no disponible', e); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const VIEW_DIR = new THREE.Vector3(5.2, 2.5, 6.4).normalize();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.95, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = reduced ? 0.3 : 0.55;   // con "reducir movimiento": gira más despacio y sin vaivenes
  controls.minPolarAngle = Math.PI * 0.26;
  controls.maxPolarAngle = Math.PI * 0.47;
  // En pantallas táctiles el dedo es para hacer scroll: la máquina solo gira sola
  if (matchMedia('(pointer: coarse)').matches) {
    controls.enableRotate = false;
    renderer.domElement.style.touchAction = 'pan-y';
  }

  // Luz de plató: cenital blanca + contraluces rojos
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 6, 3); scene.add(key);
  const rim = new THREE.PointLight(0xff1020, 40, 14); rim.position.set(3, 1.2, -3); scene.add(rim);
  const fill = new THREE.PointLight(0xff3030, 8, 10); fill.position.set(-3.5, 0.4, 2); scene.add(fill);
  const flash = new THREE.PointLight(0xff2a2a, 0, 6); flash.position.set(0, 1.6, 1.6); scene.add(flash);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  /* ---------- Materiales ---------- */
  const M = {
    red:   new THREE.MeshPhysicalMaterial({ color: 0xc8050e, metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 }),
    dark:  new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: 0.6, roughness: 0.45 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xa9a9a9, metalness: 1, roughness: 0.22 }),
    alu:   new THREE.MeshStandardMaterial({ color: 0x6d6d6d, metalness: 1, roughness: 0.4 }),
    paint: new THREE.MeshPhysicalMaterial({ color: 0xe9e9e6, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, metalness: 0.2, roughness: 0.05, clearcoat: 1 }),
    tyre:  new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0, roughness: 0.85 }),
  };
  const lineMat = new THREE.LineBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 1 });

  const model = new THREE.Group();
  scene.add(model);

  function add(geo, mat, parent = model, edges = true) {
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    // contorno "de plano" que se ve antes de que aparezca el sólido
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), lineMat));
    return m;
  }

  /* ---------- Suelo del plató: brillo rojo y marcas ---------- */
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(227,6,19,.5)'); gr.addColorStop(.35, 'rgba(227,6,19,.16)'); gr.addColorStop(.7, 'rgba(227,6,19,.03)'); gr.addColorStop(1, 'rgba(227,6,19,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const floorMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.5, 96), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; model.add(floor);
  const ringMats = [];
  [1.75, 2.12, 2.5].forEach((r, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: i === 1 ? 0xe30613 : 0x555555, transparent: true, opacity: i === 1 ? 0.7 : 0.35, side: THREE.DoubleSide });
    ringMats.push(mat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + (i === 1 ? 0.012 : 0.006), 128), mat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; model.add(ring);
  });

  /* ---------- Base anclada al suelo ---------- */
  const base = add(new THREE.CylinderGeometry(1.55, 1.65, 0.14, 6), M.dark);
  base.position.y = 0.07; base.rotation.y = Math.PI / 6;
  const baseTop = add(new THREE.CylinderGeometry(1.35, 1.35, 0.02, 6), M.alu);
  baseTop.position.y = 0.15; baseTop.rotation.y = Math.PI / 6;
  // anclajes
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const b = add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), M.steel);
    b.position.set(Math.cos(a) * 1.45, 0.16, Math.sin(a) * 1.45);
  }

  /* ---------- Plataforma móvil (lo que se mueve) ---------- */
  const HOME_Y = 1.05;
  const deck = new THREE.Group(); model.add(deck);
  const deckPlate = add(new RoundedBoxGeometry(2.7, 0.1, 1.55, 3, 0.03), M.dark, deck);
  const deckTop = add(new THREE.BoxGeometry(2.6, 0.012, 1.45), M.alu, deck);
  deckTop.position.y = 0.056;
  // larguero rojo perimetral
  [[0, 0.79, 2.7, 0.04], [0, -0.79, 2.7, 0.04]].forEach(([x, z, w, d]) => {
    const r = add(new THREE.BoxGeometry(w, 0.13, d), M.red, deck); r.position.set(x, 0, z);
  });
  // cuna inferior donde se unen los cilindros
  const cradle = add(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 6), M.dark, deck);
  cradle.position.y = -0.11; cradle.rotation.y = Math.PI / 6;

  /* ---------- Coche (silueta genérica) ---------- */
  const car = new THREE.Group(); deck.add(car);
  car.position.y = 0.06;
  const W = 0.86;
  const profile = new THREE.Shape();
  profile.moveTo(-1.1, 0.15);
  profile.quadraticCurveTo(-1.17, 0.26, -1.15, 0.38);       // trasera
  profile.quadraticCurveTo(-1.12, 0.48, -0.96, 0.5);        // maletero
  profile.lineTo(-0.72, 0.53);
  profile.quadraticCurveTo(-0.48, 0.79, -0.24, 0.82);       // luneta
  profile.lineTo(0.18, 0.83);
  profile.quadraticCurveTo(0.4, 0.81, 0.72, 0.57);          // parabrisas
  profile.quadraticCurveTo(1.04, 0.52, 1.14, 0.44);         // capó
  profile.quadraticCurveTo(1.2, 0.3, 1.12, 0.15);           // morro
  profile.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: W, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 5, curveSegments: 14 });
  bodyGeo.translate(0, 0, -W / 2);
  add(bodyGeo, M.paint, car);
  // lunas: la cabina en negro brillante, un pelín más ancha
  const glass = new THREE.Shape();
  glass.moveTo(-0.66, 0.55);
  glass.quadraticCurveTo(-0.45, 0.76, -0.23, 0.785);
  glass.lineTo(0.17, 0.795);
  glass.quadraticCurveTo(0.37, 0.78, 0.66, 0.575);
  glass.closePath();
  const GW = W + 0.16;   // un pelín más ancha que la carrocería: asoma en los laterales
  const glassGeo = new THREE.ExtrudeGeometry(glass, { depth: GW, bevelEnabled: false });
  glassGeo.translate(0, 0, -GW / 2);
  add(glassGeo, M.glass, car, false);
  // franja roja lateral
  [-1, 1].forEach(sd => { const st = add(new THREE.BoxGeometry(2.05, 0.05, 0.01), M.red, car, false); st.position.set(0.02, 0.34, sd * (W / 2 + 0.075)); });
  // pilotos traseros y faros
  [[-1.19, 0xe30613], [1.19, 0xffffff]].forEach(([x, c]) => {
    const mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 });
    [-0.3, 0.3].forEach(z => { const l = add(new THREE.BoxGeometry(0.02, 0.06, 0.2), mat, car, false); l.position.set(x, 0.38, z); });
  });
  // ruedas
  const wheels = [];
  [[-0.72, 0.47], [0.72, 0.47], [-0.72, -0.47], [0.72, -0.47]].forEach(([x, z]) => {
    const w = new THREE.Group(); w.position.set(x, 0.2, z); car.add(w); wheels.push(w);
    const t = add(new THREE.CylinderGeometry(0.2, 0.2, 0.17, 28), M.tyre, w); t.rotation.x = Math.PI / 2;
    const h = add(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 20), M.steel, w); h.rotation.x = Math.PI / 2;
  });
  // eslingas rojas que sujetan las ruedas a la plataforma
  [[-0.72, 1], [0.72, 1], [-0.72, -1], [0.72, -1]].forEach(([x, s]) => {
    [-0.17, 0.17].forEach(dx => {
      const st = add(new THREE.BoxGeometry(0.035, 0.32, 0.012), M.red, car, false);
      st.position.set(x + dx, 0.1, s * 0.6); st.rotation.x = s * 0.6;
    });
  });

  /* ---------- Seis cilindros (plataforma Stewart) ---------- */
  const baseJ = [], topJ = [];
  for (let k = 0; k < 3; k++) {
    for (const s of [-1, 1]) {
      const ab = (k * 120 + s * 11) * Math.PI / 180;
      const at = (k * 120 + s * 50) * Math.PI / 180;   // cada pareja de la base se abre hacia dos puntos distintos arriba
      baseJ.push(new THREE.Vector3(Math.cos(ab) * 1.3, 0.2, Math.sin(ab) * 1.3));
      topJ.push(new THREE.Vector3(Math.cos(at) * 0.85, -0.17, Math.sin(at) * 0.85));
    }
  }
  const BARREL = 0.62;
  const legs = baseJ.map(b => {
    const g = new THREE.Group(); model.add(g);
    const barrel = add(new THREE.CylinderGeometry(0.075, 0.075, BARREL, 18), M.red, g);
    barrel.position.y = BARREL / 2 + 0.06;
    const ringA = add(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 18), M.dark, g); ringA.position.y = 0.08;
    const ringB = add(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 18), M.dark, g); ringB.position.y = BARREL + 0.04;
    const rod = add(new THREE.CylinderGeometry(0.035, 0.035, 1, 14), M.steel, g, false);
    const jb = add(new THREE.SphereGeometry(0.07, 16, 12), M.steel, model, false); jb.position.copy(b);
    const jt = add(new THREE.SphereGeometry(0.06, 16, 12), M.steel, model, false);
    return { g, rod, jt, b };
  });

  /* ---------- Tamaño: el modelo llena el hueco disponible ---------- */
  const RADIUS = 2.55;   // radio de la esfera que envuelve plataforma + coche
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vFov = camera.fov * Math.PI / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const dist = RADIUS / Math.sin(Math.min(vFov, hFov) / 2) * 0.82;
    const dir = camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).add((dir.lengthSq() > 0.01 ? dir.normalize() : VIEW_DIR).multiplyScalar(dist));
    camera.updateProjectionMatrix();
  }
  camera.position.copy(VIEW_DIR).multiplyScalar(10).add(controls.target);
  new ResizeObserver(resize).observe(host);
  resize();

  /* ---------- Movimiento: secuencia suave en bucle ----------
     La plataforma inclina el coche a un lado, al otro, hacia delante y hacia atrás,
     pasando de una postura a otra con calma (arranca y frena sin tirones). */
  const KEYS = [   // t (s), roll = lado, pitch = delante/detrás, heave = altura
    { t: 0,    roll: 0,     pitch: 0,     heave: 0 },
    { t: 2.6,  roll: 0.13,  pitch: 0.01,  heave: 0.03 },    // se inclina a un lado
    { t: 5.4,  roll: -0.13, pitch: -0.01, heave: 0.03 },    // al otro
    { t: 7.8,  roll: 0,     pitch: 0,     heave: 0 },
    { t: 10.2, roll: 0.02,  pitch: 0.11,  heave: -0.02 },   // morro abajo (frenada)
    { t: 12.8, roll: -0.02, pitch: -0.1,  heave: 0.04 },    // morro arriba (acelerón)
    { t: 15.2, roll: 0,     pitch: 0,     heave: 0 },
  ];
  const CYCLE = 16;
  const ease = k => 0.5 - 0.5 * Math.cos(Math.PI * k);

  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function pose(time) {
    const c = time % CYCLE;
    let i = KEYS.length - 1;
    while (i > 0 && KEYS[i].t > c) i--;
    const A = KEYS[i], B = KEYS[i + 1] || { ...KEYS[0], t: CYCLE };
    const k = ease((c - A.t) / (B.t - A.t));
    const mix = n => A[n] + (B[n] - A[n]) * k;
    // un vaivén muy leve encima, para que nunca esté del todo quieta
    let roll = mix('roll') + Math.sin(time * 0.67 + 1) * 0.008;
    let pitch = mix('pitch') + Math.sin(time * 0.9) * 0.006;
    let heave = mix('heave') + Math.sin(time * 1.3) * 0.008;
    let sway = -roll * 0.25, surge = pitch * 0.3, yaw = Math.sin(time * 0.31) * 0.035;
    let shock = 0;
    if (reduced) { pitch = roll = heave = surge = sway = yaw = shock = 0; }
    deck.position.set(surge, HOME_Y + heave, sway);
    deck.rotation.set(roll, yaw, pitch, 'YXZ');
    flash.intensity = shock * 25;
    ringMats[1].opacity = 0.7 + shock * 0.3;
    deck.updateMatrixWorld();
    legs.forEach((L, i) => {
      const t = tmp.copy(topJ[i]).applyMatrix4(deck.matrixWorld);
      L.jt.position.copy(t);
      const dir = t.clone().sub(L.b), len = dir.length();
      L.g.position.copy(L.b);
      L.g.quaternion.setFromUnitVectors(up, dir.normalize());
      const rl = Math.max(len - BARREL - 0.05, 0.02);
      L.rod.scale.y = rl;
      L.rod.position.y = BARREL + 0.05 + rl / 2;
    });
    wheels.forEach(w => { w.rotation.z = -time * 3; });
  }

  /* ---------- Animación ---------- */
  let active = false, revealT = 0, raf = 0, last = performance.now(), time = 0;
  const solids = Object.values(M);
  solids.forEach(m => { m.transparent = true; m.opacity = 0; });

  function frameLoop(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    time += dt;

    // aparición: de líneas rojas a sólido (1,6 s)
    if (revealT < 1) {
      revealT = reduced ? 1 : Math.min(revealT + dt / 1.6, 1);
      solids.forEach(m => { m.transparent = revealT < 1; m.opacity = revealT; m.depthWrite = revealT > 0.5; });
      lineMat.opacity = 1 - revealT;
      lineMat.visible = revealT < 1;
    }

    pose(time);
    controls.update();
    renderer.render(scene, camera);
    raf = active ? requestAnimationFrame(frameLoop) : 0;
  }

  function setActive(on) {
    if (on === active) return;
    active = on;
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frameLoop); }
  }

  // primer fotograma: ya podemos ocultar el SVG
  pose(0);
  renderer.render(scene, camera);
  frame.classList.add('has-3d');

  let page = location.hash === '#ingenieria' ? 'ingenieria' : null;
  addEventListener('bs:page', e => { page = e.detail; setActive(e.detail === 'ingenieria' && !document.hidden); });
  // en móvil (scroll normal) se activa al verse en pantalla
  new IntersectionObserver(([en]) => {
    if (!document.body.classList.contains('pager')) setActive(en.isIntersecting);
  }).observe(frame);
  if (page === 'ingenieria' && document.body.classList.contains('pager')) setActive(true);
  document.addEventListener('visibilitychange', () => setActive(!document.hidden && page === 'ingenieria'));
})();
