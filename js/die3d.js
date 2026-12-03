// "Inside the chip": one 3D chip taken apart by the scroll.
// 0.00 the package turns on the board
// 0.25 the lid lifts away, the pins spread, bond wires appear: the die
// 0.50 a signal wave runs across the gate grid on the die
// 0.75 four gates rise out of the grid and wire themselves into XOR
// One WebGL context, drawn only while the section is on screen.
import * as THREE from '../vendor/three.module.js';

const sec = document.querySelector('[data-inside]');
const stage = sec && sec.querySelector('[data-die3d]');
if (stage) { try { start(); } catch (e) { console.warn('die3d off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'die3d'; canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  stage.append(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  let failed = false;
  renderer.debug.onShaderError = () => { failed = true; canvas.remove(); stage.classList.remove('is-live'); };

  const INK = 0x0b0b0b, RED = new THREE.Color(0xe3241b), DIM = new THREE.Color(0x2a2a2a), BONE = new THREE.Color(0xf0efed);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(INK);
  scene.fog = new THREE.Fog(INK, 16, 34);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  // the same studio as the Chips page: soft boxes prefiltered for reflections on the metal and silicon
  const env = new THREE.Scene(); env.background = new THREE.Color(0x040405);
  const sb = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  sb(30, 10, -20, 30, 8, 0xffffff, 2); sb(24, 24, 30, 14, -24, 0xdfe6ff, .6); sb(50, 5, 0, 5, 45, 0xffe6d0, .8); sb(6, 24, -45, 10, -14, 0xe3241b, .9);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, .04).texture;
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight(0xf0efed, 0x060606, 0.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-6, 10, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9d4, 1.1); rim.position.set(7, 3, -7); scene.add(rim);
  const redLight = new THREE.PointLight(0xe3241b, 0, 9, 1.6); redLight.position.set(0, 2.2, 0); scene.add(redLight);

  // board with a faint grid etched in
  const gridTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#121212'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(240,239,237,.05)'; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: gridTex, roughness: .7, metalness: .1 }));
  board.rotation.x = -Math.PI / 2; scene.add(board);

  // lead frame under the die
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, .08, 4.6), new THREE.MeshStandardMaterial({ color: 0xb87a46, metalness: .95, roughness: .34, envMapIntensity: 1.3 }));   // copper die paddle
  frame.position.y = .04; scene.add(frame);

  // the die: a bright silicon square with a hairline border
  const dieTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, '#5a5a5c'); gr.addColorStop(.5, '#8d8c8a'); gr.addColorStop(1, '#4b4b4d');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.strokeRect(14, 14, 484, 484);
    g.fillStyle = 'rgba(240,239,237,.8)'; for (let i = 0; i < 10; i++) { const t = 40 + i * 48; [[t, 22], [t, 478], [22, t], [478, t]].forEach(([x, y]) => g.fillRect(x - 7, y - 7, 14, 14)); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const DIE = 3;
  const die = new THREE.Mesh(new THREE.BoxGeometry(DIE, .14, DIE), [null, null, new THREE.MeshPhysicalMaterial({ map: dieTex, metalness: .55, roughness: .3, envMapIntensity: .9, iridescence: .45, iridescenceIOR: 1.5, iridescenceThicknessRange: [220, 520] }), null, null, null].map(m => m || new THREE.MeshStandardMaterial({ color: 0x4a4c52, metalness: .8, roughness: .32, envMapIntensity: 1.2 })));
  die.position.y = .15; scene.add(die);

  // the gate grid: 16 x 16 cells on the die
  const N = 16, cell = 2.4 / N, cells = new THREE.InstancedMesh(new THREE.BoxGeometry(cell * .78, cell * .5, cell * .78), new THREE.MeshStandardMaterial({ metalness: .3, roughness: .45 }), N * N);
  const cellPos = []; const tmp = new THREE.Object3D(); const col = new THREE.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = -1.2 + cell * (i + .5), z = -1.2 + cell * (j + .5);
    cellPos.push({ x, z, d: Math.hypot(x + 1.2, z + 1.2) / Math.hypot(2.4, 2.4) });
  }
  cellPos.forEach((c, k) => { tmp.position.set(c.x, .25, c.z); tmp.updateMatrix(); cells.setMatrixAt(k, tmp.matrix); cells.setColorAt(k, DIM); });
  scene.add(cells);
  // the four XOR gates are picked from the grid, then rise
  const xorIdx = [N * 5 + 5, N * 5 + 10, N * 10 + 5, N * 10 + 10].map(k => k);
  const xorTo = [new THREE.Vector3(-1.5, 1.9, -.2), new THREE.Vector3(0, 2.6, -1.1), new THREE.Vector3(0, 2.6, .7), new THREE.Vector3(1.5, 1.9, -.2)];
  const isXor = new Set(xorIdx);

  // package: rounded black body with a printed lid, over everything
  const shape = new THREE.Shape(); const h = 2.1, r = .28;
  shape.moveTo(-h + r, -h); shape.lineTo(h - r, -h); shape.quadraticCurveTo(h, -h, h, -h + r); shape.lineTo(h, h - r); shape.quadraticCurveTo(h, h, h - r, h);
  shape.lineTo(-h + r, h); shape.quadraticCurveTo(-h, h, -h, h - r); shape.lineTo(-h, -h + r); shape.quadraticCurveTo(-h, -h, -h + r, -h);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: .62, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4, curveSegments: 8 });
  bodyGeo.rotateX(-Math.PI / 2);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, roughness: .55, metalness: 0, clearcoat: .45, clearcoatRoughness: .4, transparent: true });
  const lid = new THREE.Group(); scene.add(lid);
  const body = new THREE.Mesh(bodyGeo, bodyMat); body.position.y = .08; lid.add(body);
  const printTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.textAlign = 'center'; g.fillStyle = '#f0efed'; g.font = 'italic 400 92px "Bodoni Moda", Georgia, serif'; g.fillText('ChipSchool', 256, 250);
    g.font = '600 22px "Montserrat", system-ui, sans-serif'; g.fillStyle = 'rgba(240,239,237,.6)'; g.fillText('TAP-02 · X LAYER 196', 256, 310);
    g.beginPath(); g.arc(70, 70, 14, 0, Math.PI * 2); g.fillStyle = '#e3241b'; g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const print = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), new THREE.MeshBasicMaterial({ map: printTex, transparent: true, toneMapped: false }));
  print.rotation.x = -Math.PI / 2; print.position.y = .78; lid.add(print);

  // pins, 10 a side
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .07, .66), new THREE.MeshStandardMaterial({ color: 0xd9d6cf, metalness: .8, roughness: .36, envMapIntensity: 1.8 }), 40);
  const pinBase = []; const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 10; i++) { const t = -1.6 + 3.2 * i / 9;
    for (const [x, z, rot, dx, dz] of [[t, 2.42, 0, 0, 1], [t, -2.42, 0, 0, -1], [2.42, t, Math.PI / 2, 1, 0], [-2.42, t, Math.PI / 2, -1, 0]]) pinBase.push({ x, z, rot, dx, dz }); }
  scene.add(pins);

  // bond wires: thin arcs from the die's pads to every pin
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xffc56a, metalness: 1, roughness: .22, envMapIntensity: 2, transparent: true, opacity: 0 });   // gold bond wire
  const wires = new THREE.Group(); scene.add(wires);
  pinBase.forEach(p => {
    const a = new THREE.Vector3(p.dx ? Math.sign(p.dx) * 1.42 : p.x * .86, .24, p.dz ? Math.sign(p.dz) * 1.42 : p.z * .86);
    const b = new THREE.Vector3(p.x + p.dx * .05, .1, p.z + p.dz * .05);
    const m = a.clone().lerp(b, .5); m.y = .75;
    wires.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 16, .012, 5), wireMat));
  });

  // XOR wiring that grows in the last chapter: A, B in; g1 feeds g2 and g3; g2, g3 feed g4; g4 drives Y
  const pinA = new THREE.Vector3(-3, 1.9, -1.1), pinB = new THREE.Vector3(-3, 1.9, .7), pinY = new THREE.Vector3(3, 1.9, -.2);
  const links = [[pinA, 0], [pinB, 0], [pinA, 1], [pinB, 2], [0, 1], [0, 2], [1, 3], [2, 3], [3, pinY]];
  const linkMat = new THREE.MeshBasicMaterial({ color: RED, toneMapped: false, transparent: true });
  const linkMeshes = links.map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), linkMat); m.visible = false; scene.add(m); return m; });
  const ioMat = new THREE.MeshBasicMaterial({ color: BONE, toneMapped: false, transparent: true });
  const ios = [pinA, pinB, pinY].map(p => { const s = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), ioMat); s.position.copy(p); s.scale.setScalar(0); scene.add(s); return s; });
  const tag = (txt) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
    g.font = '600 44px "JetBrains Mono", ui-monospace, monospace'; g.fillStyle = '#f0efed'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 48);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(1.1, .41, 1); scene.add(s); return s; };
  const tags = [tag('A'), tag('B'), tag('Y')]; tags.forEach((t, i) => t.position.copy([pinA, pinB, pinY][i]).add(new THREE.Vector3(i === 2 ? .55 : -.55, .05, 0)));
  // signal sparks running along the XOR wires
  const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,214,1)'); gr.addColorStop(.3, 'rgba(227,36,27,.9)'); gr.addColorStop(1, 'rgba(227,36,27,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sparks = links.map((_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(.5); s.userData.o = i / links.length; scene.add(s); return s; });

  // camera path through the four chapters
  const camPath = new THREE.CatmullRomCurve3([new THREE.Vector3(8.5, 6.2, 9.5), new THREE.Vector3(6.2, 8.4, 6.6), new THREE.Vector3(2.6, 5.2, 4.2), new THREE.Vector3(.2, 7.6, 7.4)]);
  const lookPath = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .2, 0), new THREE.Vector3(0, .6, 0), new THREE.Vector3(0, .3, 0), new THREE.Vector3(0, 1.8, 0)]);

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 50 : 34;
    // on wide screens the captions own the left, so the chip sits right of centre
    if (w / h > 1.1) camera.setViewOffset(w, h, -w * .13, 0, w, h); else if (w / h < .9) camera.setViewOffset(w, h, 0, -h * .1, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();

  let shown = 0, time = 0, last = performance.now(), visible = false, raf = 0;
  const target = () => {
    if (reduced) return .8;
    const r = sec.getBoundingClientRect(); const run = sec.offsetHeight - innerHeight;
    return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
  };
  const v3 = new THREE.Vector3(), cam = new THREE.Vector3(), look = new THREE.Vector3();

  const draw = (p, dt) => {
    time += dt;
    // camera
    camPath.getPoint(ease(p), cam); lookPath.getPoint(ease(p), look);
    mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
    cam.x += mouse.x * 1.4; cam.y -= mouse.y * .9;
    camera.position.copy(cam); camera.lookAt(look);

    // 1 → 2: the lid lifts, turns and fades; pins spread; wires appear
    const open = ease(seg(p, .18, .42));
    lid.position.y = open * 5.2; lid.rotation.z = open * .35; lid.rotation.x = -open * .25;
    bodyMat.opacity = 1 - seg(p, .3, .44); print.material.opacity = bodyMat.opacity; lid.visible = bodyMat.opacity > .01;
    if (p < .18) lid.rotation.y = Math.sin(time * .4) * .06;
    pinBase.forEach((b, k) => { q.setFromAxisAngle(up, b.rot); tmp.position.set(b.x + b.dx * open * .45, .05, b.z + b.dz * open * .45); tmp.quaternion.copy(q); tmp.updateMatrix(); pins.setMatrixAt(k, tmp.matrix); });
    pins.instanceMatrix.needsUpdate = true;
    wireMat.opacity = seg(p, .3, .45) * (1 - seg(p, .8, .92) * .7);

    // 3: the signal wave runs corner to corner across the gates
    const wave = seg(p, .45, .72), front = wave * 1.25 - .1, rise = ease(seg(p, .74, .92)), fadeOthers = seg(p, .72, .82);
    let glow = 0;
    cellPos.forEach((c, k) => {
      const band = Math.max(0, 1 - Math.abs(c.d - front) * 9);
      const passed = c.d < front ? .28 : 0;
      const pulse = (Math.sin(time * 3 + c.d * 14) * .5 + .5) * .2 * wave * (1 - fadeOthers);
      let hgt = 1 + band * 3.4, y = .25 + band * cell * .9;
      const x = isXor.has(k) ? xorIdx.indexOf(k) : -1;
      tmp.rotation.set(0, 0, 0); tmp.scale.set(1, hgt, 1);
      if (x >= 0) {
        // XOR gates rise out of the grid and grow into blocks
        const to = xorTo[x]; tmp.position.set(c.x + (to.x - c.x) * rise, y + (to.y - y) * rise, c.z + (to.z - c.z) * rise);
        const sc = 1 + rise * 3.2; tmp.scale.set(sc, sc * .8 + (hgt - 1) * (1 - rise), sc); tmp.rotation.y = rise * Math.PI * .5;
        col.copy(DIM).lerp(RED, Math.max(band, rise));
      } else {
        tmp.position.set(c.x, y - fadeOthers * .06, c.z);
        col.copy(DIM).lerp(BONE, passed * (1 - fadeOthers) + pulse).lerp(RED, band * (1 - fadeOthers));
        col.multiplyScalar(1 - fadeOthers * .55);
      }
      glow += band;
      tmp.updateMatrix(); cells.setMatrixAt(k, tmp.matrix); cells.setColorAt(k, col);
    });
    cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
    redLight.intensity = Math.min(6, glow * .09) + rise * 5;
    redLight.position.y = 1.2 + rise * 1.6;

    // 4: the wires of XOR grow between the risen gates; sparks run along them
    const grow = seg(p, .83, .95);
    const gatePos = xorIdx.map((k, i) => { cells.getMatrixAt(k, tmp.matrix); return v3.setFromMatrixPosition(tmp.matrix).clone(); });
    links.forEach(([a, b], i) => {
      const A = typeof a === 'number' ? gatePos[a] : a, B = typeof b === 'number' ? gatePos[b] : b;
      const local = Math.min(1, Math.max(0, grow * links.length - i * .6)), m = linkMeshes[i];
      m.visible = local > .01;
      if (!m.visible) { sparks[i].visible = false; return; }
      const end = A.clone().lerp(B, local); const len = A.distanceTo(end);
      m.position.copy(A).lerp(end, .5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(up, end.clone().sub(A).normalize());
      const s = sparks[i]; s.visible = local >= 1; const t = (time * .55 + s.userData.o) % 1; s.position.copy(A).lerp(B, t);
    });
    linkMat.opacity = Math.min(1, grow * 3);
    const ioIn = ease(seg(p, .82, .9)); ios.forEach(s => s.scale.setScalar(ioIn)); tags.forEach(t => t.material.opacity = ioIn);

    renderer.render(scene, camera);
  };

  const frameLoop = (now) => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = target(); shown += (t - shown) * (reduced ? 1 : .085);
    sec.style.setProperty('--p', shown.toFixed(4));
    if (failed) return;
    draw(shown, dt);
    stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(frameLoop) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frameLoop); } }, { rootMargin: '20% 0px' }).observe(sec);
  if (reduced) { shown = .8; requestAnimationFrame(frameLoop); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
