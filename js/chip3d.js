// ChipSchool story: a marked 7400-style chip on a black board, packets of light running along its copper.
// One WebGL context. Poster image stays underneath as the still fallback (no WebGL, reduced motion, error).
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-chip3d]');
if (stage) {
  try { start(stage); } catch (e) { console.warn('chip3d off:', e); }
}

function start(stage) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'chip3d';
  canvas.setAttribute('aria-hidden', 'true');
  const test = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!test) return;
  stage.append(canvas);

  // transparent canvas: the section's own ink shows through, so the scene's edge is the page, not a box
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  // a shader that a strict GPU rejects: drop the canvas so the poster still shows
  let failed = false;
  renderer.debug.onShaderError = () => { failed = true; canvas.remove(); stage.classList.remove('is-live'); };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 100);
  const target = new THREE.Vector3(0.3, 0.2, 0);

  // product-shot light: a large soft top box, a warm side card and a cool rim, prefiltered for reflections
  const env = new THREE.Scene(); env.background = new THREE.Color(0x030303);
  const box = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(36, 14, -8, 34, 6, 0xffffff, 1.6); box(10, 30, -40, 8, 10, 0xffe2c4, .7); box(30, 8, 34, 10, -28, 0xcfdcff, .9); box(60, 3, 0, 2, 48, 0xffffff, .35);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(env, .04).texture;
  scene.add(new THREE.HemisphereLight(0xf3efe8, 0x000000, 0.18));
  // key: a soft spot from above-left, its pool falls off into the page
  const key = new THREE.SpotLight(0xfff4e6, 260, 40, 0.42, 0.85, 2); key.position.set(-4, 13, 5); key.target.position.set(0.3, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0004; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xc9d6ff, 1.1); rim.position.set(7, 3.5, -7); scene.add(rim);

  // board: matte black solder mask whose edge fades to nothing (alpha), so it melts into the section
  const fade = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#fff'); gr.addColorStop(1, '#000');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshStandardMaterial({ color: 0x0c0d0d, roughness: 0.82, metalness: 0, envMapIntensity: .3, alphaMap: fade, transparent: true, depthWrite: false }));
  board.rotation.x = -Math.PI / 2; board.receiveShadow = true; scene.add(board);

  // silkscreen: the footprint outline, reference designator and pin-1 mark, printed in white on the mask
  const sc = document.createElement('canvas'); sc.width = sc.height = 1024; const sg = sc.getContext('2d');
  const drawSilk = () => { sg.clearRect(0, 0, 1024, 1024);
  sg.strokeStyle = 'rgba(236,234,228,.55)'; sg.fillStyle = 'rgba(236,234,228,.55)'; sg.lineWidth = 3;
  sg.strokeRect(232, 232, 560, 560);
  sg.beginPath(); sg.moveTo(232, 282); sg.lineTo(282, 232); sg.stroke();               // chamfer at pin 1
  sg.beginPath(); sg.arc(200, 200, 9, 0, 7); sg.fill();                                 // pin-1 dot
  sg.font = '600 40px "JetBrains Mono", monospace'; sg.textAlign = 'left'; sg.fillText('U1', 812, 214);
  };
  drawSilk();
  const silkTex = new THREE.CanvasTexture(sc); silkTex.colorSpace = THREE.SRGBColorSpace; silkTex.anisotropy = 8;
  const silk = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 9.4), new THREE.MeshStandardMaterial({ map: silkTex, transparent: true, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  silk.rotation.x = -Math.PI / 2; silk.position.y = 0.004; scene.add(silk);

  // chip body with a soft bevel (rounded box from an extruded rounded rect)
  const shape = new THREE.Shape(); const w = 4, r = 0.2, h = w / 2;
  shape.moveTo(-h + r, -h); shape.lineTo(h - r, -h); shape.quadraticCurveTo(h, -h, h, -h + r); shape.lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h); shape.lineTo(-h + r, h); shape.quadraticCurveTo(-h, h, -h, h - r); shape.lineTo(-h, -h + r); shape.quadraticCurveTo(-h, -h, -h + r, -h);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 8 });
  bodyGeo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0x17181b, roughness: 0.62, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.55, envMapIntensity: .9 }));
  body.position.y = 0.12; body.castShadow = true; scene.add(body);

  // laser marking, as on a real part: maker line, part number, function, date code; a moulded pin-1 dimple
  const lc = document.createElement('canvas'); lc.width = lc.height = 1024;
  const g = lc.getContext('2d');
  const ink = a => `rgba(206,205,200,${a})`;
  const drawMark = () => { g.clearRect(0, 0, 1024, 1024);
  // pin-1 dimple: a shallow dark disc with a lit lower lip
  g.beginPath(); g.arc(170, 170, 34, 0, 7); g.fillStyle = 'rgba(0,0,0,.8)'; g.fill();
  g.beginPath(); g.arc(170, 170, 34, 0.15 * Math.PI, 0.85 * Math.PI); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.stroke();
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  // maker mark: a small square logo and the name
  g.strokeStyle = ink(.8); g.lineWidth = 5; g.strokeRect(170, 372, 56, 56); g.fillStyle = ink(.8); g.fillRect(186, 388, 24, 24);
  g.font = '600 64px "Montserrat", system-ui, sans-serif'; g.fillStyle = ink(.82); g.fillText('ChipSchool', 252, 422);
  g.font = '500 128px "JetBrains Mono", monospace'; g.fillStyle = ink(.92); g.fillText('CS7400N', 160, 580);
  g.font = '500 48px "JetBrains Mono", monospace'; g.fillStyle = ink(.68); g.fillText('QUAD 2-INPUT NAND', 168, 666);
  g.font = '500 38px "JetBrains Mono", monospace'; g.fillStyle = ink(.5); g.fillText('2649   X LAYER   e4', 170, 812); };
  drawMark();
  const labelTex = new THREE.CanvasTexture(lc); labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 8;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), new THREE.MeshStandardMaterial({ map: labelTex, transparent: true, roughness: .95, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  label.rotation.x = -Math.PI / 2; label.position.y = 0.731; scene.add(label);
  // the fonts may arrive after the first draw: redraw once they are ready
  if (document.fonts) document.fonts.ready.then(() => { drawMark(); drawSilk(); labelTex.needsUpdate = true; silkTex.needsUpdate = true; kick(); });

  // tin-plated gull-wing leads, 10 a side (instanced)
  const pinGeo = new THREE.BoxGeometry(0.16, 0.07, 0.62);
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xcfccc4, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.6 });
  const pins = new THREE.InstancedMesh(pinGeo, pinMat, 40);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  const ends = []; let k = 0;
  for (let i = 0; i < 10; i++) {
    const t = -1.6 + 3.2 * i / 9;
    for (const [x, z, rot, dx, dz] of [[t, 2.28, 0, 0, 1], [t, -2.28, 0, 0, -1], [2.28, t, Math.PI / 2, 1, 0], [-2.28, t, Math.PI / 2, -1, 0]]) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      m.compose(new THREE.Vector3(x, 0.05, z), q, s); pins.setMatrixAt(k++, m);
      ends.push({ x: x + dx * 0.32, z: z + dz * 0.32, dx, dz });
    }
  }
  pins.castShadow = true; scene.add(pins);

  // traces from every pin outwards, with a 45-degree jog like a real board; solder pads under each lead
  const traceMat = new THREE.MeshStandardMaterial({ color: 0x7a5232, metalness: 0.9, roughness: 0.42, envMapIntensity: 1.0 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xbdb8ad, metalness: 0.85, roughness: 0.4, envMapIntensity: 1.3 });
  const paths = [];
  const rnd = mulberry(7);
  for (const e of ends) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(e.dx ? 0.5 : 0.22, 0.012, e.dz ? 0.5 : 0.22), padMat); pad.position.set(e.x - e.dx * 0.12, 0.006, e.z - e.dz * 0.12); scene.add(pad);
    const L1 = 0.6 + rnd() * 1.6, L2 = 3 + rnd() * 9;
    const p0 = new THREE.Vector3(e.x, 0.012, e.z);
    const p1 = p0.clone().add(new THREE.Vector3(e.dx * L1, 0, e.dz * L1));
    const bend = rnd() < 0.5 ? 1 : -1;
    const d2 = new THREE.Vector3(e.dx || bend * 0.7, 0, e.dz || bend * 0.7).normalize();
    const d3 = new THREE.Vector3(e.dx, 0, e.dz);
    const p2 = p1.clone().add(d2.clone().multiplyScalar(0.9));
    const p3 = p2.clone().add(d3.clone().multiplyScalar(L2));
    const pts = [p0, p1, p2, p3];
    for (let i = 0; i < 3; i++) addSegment(pts[i], pts[i + 1]);
    paths.push(pts);
  }
  function addSegment(a, b) {
    const len = a.distanceTo(b); const seg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, len), traceMat);
    seg.position.copy(a).add(b).multiplyScalar(0.5); seg.lookAt(b.x, seg.position.y, b.z); scene.add(seg);
  }

  // signals: no orbs. A short packet of light runs along the copper itself, pale gold, as a bright
  // stretch of the trace with a soft falloff, three bits long. A few at a time, unhurried.
  const lit = new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const SEG = 18, BIT = 6;
  const pulses = [];
  for (let i = 0; i < 8; i++) {
    const p = { path: paths[(i * 11) % paths.length], t: rnd(), speed: 0.07 + rnd() * 0.05, segs: [] };
    for (let j = 0; j < SEG; j++) { const tm = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.022, 0.16), lit.clone()); scene.add(tm); p.segs.push(tm); }
    pulses.push(p);
  }

  const pointAt = (path, t) => { // t 0 = far end, 1 = at the pin
    const lens = [], P = [...path].reverse(); let total = 0;
    for (let i = 0; i < 3; i++) { const l = P[i].distanceTo(P[i + 1]); lens.push(l); total += l; }
    let d = t * total;
    for (let i = 0; i < 3; i++) { if (d <= lens[i]) { const a = P[i], b = P[i + 1]; return { pos: a.clone().lerp(b, d / lens[i]), dir: b.clone().sub(a).normalize() }; } d -= lens[i]; }
    return { pos: P[3].clone(), dir: new THREE.Vector3() };
  };

  // pointer parallax
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); mouse.tx = (e.clientX - r.left) / r.width - 0.5; mouse.ty = (e.clientY - r.top) / r.height - 0.5; });
  stage.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; });

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1 ? 46 : 32; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage); resize();

  let playing = !reduced, visible = true, raf = 0, last = performance.now(), time = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) time += dt;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const a = 0.62 + Math.sin(time * 0.12) * 0.18 + mouse.x * 0.35;
    const dist = 12.4, elev = 6.4 - mouse.y * 1.6;
    camera.position.set(target.x + Math.sin(a) * dist * 0.9, elev, target.z + Math.cos(a) * dist * 0.9);
    camera.lookAt(target);
    for (const p of pulses) {
      if (playing) p.t += dt * p.speed;
      if (p.t >= 1) { p.t = 0; p.path = paths[Math.floor(rnd() * paths.length)]; }
      const fade = Math.min(1, p.t * 5) * Math.min(1, (1 - p.t) * 8);
      p.segs.forEach((tm, j) => {
        const q2 = pointAt(p.path, Math.max(0, p.t - j * 0.0075));
        tm.position.set(q2.pos.x, 0.026, q2.pos.z); tm.lookAt(q2.pos.x + q2.dir.x, 0.026, q2.pos.z + q2.dir.z);
        const bit = (j % BIT) < BIT - 2 ? 1 : 0.12;                   // a small gap between bits
        tm.material.opacity = 0.75 * fade * bit * Math.pow(1 - j / SEG, 1.3);
      });
    }
    if (failed) return;
    renderer.render(scene, camera);
    if (failed) return;
    stage.classList.add('is-live');
    if ((playing || Math.abs(mouse.tx - mouse.x) > 0.001) && visible) raf = requestAnimationFrame(frame); else raf = 0;
  };
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }).observe(stage);
  stage.addEventListener('pointermove', kick);
  // reduced motion: one still frame with a few pulses placed mid-trace
  if (reduced) pulses.forEach((p, i) => p.t = 0.3 + (i % 5) * 0.12);
  kick();

  // pause control (motion running past 5 s needs one)
  const btn = stage.querySelector('[data-chip3d-pause]');
  if (btn) {
    btn.hidden = false;
    const sync = () => { btn.setAttribute('aria-pressed', String(!playing)); btn.textContent = playing ? 'Pause' : 'Play'; };
    btn.addEventListener('click', () => { playing = !playing; sync(); kick(); });
    sync();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
