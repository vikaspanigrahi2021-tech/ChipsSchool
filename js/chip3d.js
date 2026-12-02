// ChipSchool hero: a live 3D chip on a board, signal pulses running along its traces.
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

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  // a shader that a strict GPU rejects: drop the canvas so the poster still shows
  let failed = false;
  renderer.debug.onShaderError = () => { failed = true; canvas.remove(); stage.classList.remove('is-live'); };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b0b);
  scene.fog = new THREE.Fog(0x0b0b0b, 14, 30);

  const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 100);
  const target = new THREE.Vector3(0.4, 0.2, 0);

  // light
  scene.add(new THREE.HemisphereLight(0xf0efed, 0x050a14, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-5, 9, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xf0efed, 1.2); rim.position.set(7, 4, -6); scene.add(rim);

  // board
  const board = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.1 }));
  board.rotation.x = -Math.PI / 2; scene.add(board);

  // chip body with a soft bevel (rounded box from an extruded rounded rect)
  const shape = new THREE.Shape(); const w = 4, r = 0.25, h = w / 2;
  shape.moveTo(-h + r, -h); shape.lineTo(h - r, -h); shape.quadraticCurveTo(h, -h, h, -h + r); shape.lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h); shape.lineTo(-h + r, h); shape.quadraticCurveTo(-h, h, -h, h - r); shape.lineTo(-h, -h + r); shape.quadraticCurveTo(-h, -h, -h + r, -h);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 8 });
  bodyGeo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0x0c0d10, roughness: 0.42, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.35 }));
  body.position.y = 0.12; scene.add(body);

  // the die label: NAND, drawn on a canvas, glows when a pulse arrives
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 512;
  const g = lc.getContext('2d');
  const drawLabel = (glow) => {
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 6; g.strokeRect(70, 70, 372, 372);
    g.font = '600 118px "Montserrat", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = `rgba(227,36,27,${0.35 + glow * 0.65})`; g.shadowBlur = 12 + glow * 40;
    g.fillStyle = glow > 0.05 ? `rgb(${Math.round(240 - 13 * glow)},${Math.round(239 - 203 * glow)},${Math.round(237 - 210 * glow)})` : '#f0efed';
    g.fillText('NAND', 256, 262);
  };
  drawLabel(0);
  const labelTex = new THREE.CanvasTexture(lc); labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 8;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, toneMapped: false }));
  label.rotation.x = -Math.PI / 2; label.position.y = 0.74; scene.add(label);

  // gold pins, 10 a side (instanced)
  const pinGeo = new THREE.BoxGeometry(0.16, 0.07, 0.62);
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xbdbab3, metalness: 1, roughness: 0.3 });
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
  scene.add(pins);

  // traces from every pin outwards, with a right-angle bend like a real board
  const traceMat = new THREE.MeshStandardMaterial({ color: 0x2e2e2e, metalness: 0.6, roughness: 0.4 });
  const paths = [];
  const rnd = mulberry(7);
  for (const e of ends) {
    const L1 = 0.6 + rnd() * 1.6, L2 = 3 + rnd() * 9;
    const p0 = new THREE.Vector3(e.x, 0.012, e.z);
    const p1 = p0.clone().add(new THREE.Vector3(e.dx * L1, 0, e.dz * L1));
    const bend = rnd() < 0.5 ? 1 : -1;
    // bend 45 degrees, then run straight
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

  // pulses: glowing sprites travelling inwards along a trace to the chip
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,180,1)'); gr.addColorStop(0.25, 'rgba(227,36,27,0.85)'); gr.addColorStop(1, 'rgba(227,36,27,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const pulses = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    sp.scale.set(0.75, 0.75, 1); scene.add(sp);
    pulses.push({ sp, path: paths[(i * 7) % paths.length], t: rnd(), speed: 0.12 + rnd() * 0.14, tail: [] });
  }
  // a lit copy of the trace under each pulse's path: short trailing segments
  const lit = new THREE.MeshBasicMaterial({ color: 0xe3241b, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const p of pulses) for (let j = 0; j < 6; j++) { const tm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.28), lit.clone()); scene.add(tm); p.tail.push(tm); }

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

  let glow = 0, playing = !reduced, visible = true, raf = 0, last = performance.now(), time = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) time += dt;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const a = 0.62 + Math.sin(time * 0.12) * 0.18 + mouse.x * 0.35;
    const dist = 12.4, elev = 6.4 - mouse.y * 1.6;
    camera.position.set(target.x + Math.sin(a) * dist * 0.9, elev, target.z + Math.cos(a) * dist * 0.9);
    camera.lookAt(target);
    let arrived = 0;
    for (const p of pulses) {
      if (playing) p.t += dt * p.speed;
      if (p.t >= 1) { p.t = 0; arrived++; p.path = paths[Math.floor(rnd() * paths.length)]; }
      const { pos, dir } = pointAt(p.path, p.t);
      p.sp.position.set(pos.x, 0.4, pos.z);
      const fade = Math.min(1, p.t * 6) * Math.min(1, (1 - p.t) * 10);
      p.sp.material.opacity = fade;
      p.tail.forEach((tm, j) => { const q2 = pointAt(p.path, Math.max(0, p.t - (j + 1) * 0.012)); tm.position.set(q2.pos.x, 0.03, q2.pos.z); tm.lookAt(q2.pos.x + q2.dir.x, 0.03, q2.pos.z + q2.dir.z); tm.material.opacity = 0.5 * fade * (1 - j / 6); });
    }
    glow = Math.max(0, glow - dt * 1.4) + arrived * 0.45; glow = Math.min(1, glow);
    drawLabel(glow); labelTex.needsUpdate = true;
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
