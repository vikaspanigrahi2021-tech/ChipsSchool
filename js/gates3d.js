// Gates page: a 3D bench with the two TapeOut parts. NAND (with its four transistors visible through
// the glass) and LATCH (with the bit it holds). Wires carrying a 1 glow red and carry pulses.
// Drag to turn the bench; click a pin to flip it. State comes from gates.js ('gate:state').
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-gates3d]');
if (stage) { try { start(); } catch (e) { console.warn('gates3d off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.className = 'gates3d'; canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  stage.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); };

  const RED = new THREE.Color(0xe3241b), GREY = new THREE.Color(0x3b3b3b), BONE = new THREE.Color(0xf0efed);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0b0b); scene.fog = new THREE.Fog(0x0b0b0b, 14, 30);
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x080808, .7));
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-4, 6, 8); scene.add(key);
  const back = new THREE.DirectionalLight(0xffd0c8, 1); back.position.set(5, -2, -6); scene.add(back);
  const world = new THREE.Group(); scene.add(world);

  // a dotted grid behind the parts, like a breadboard
  const dots = (() => { const pts = []; for (let x = -8; x <= 15; x += .5) for (let y = -4; y <= 4; y += .5) pts.push(x, y, -1.2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0x3a3a3a, size: .035 })); })();
  world.add(dots);

  const glass = () => new THREE.MeshPhysicalMaterial({ color: 0x151517, roughness: .18, metalness: .1, clearcoat: 1, clearcoatRoughness: .15, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide });
  const outline = (geo) => new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0xbdbab3, transparent: true, opacity: .55 }));
  const label = (txt, size = 1) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.font = '500 64px "JetBrains Mono", ui-monospace, monospace'; g.fillStyle = '#f0efed'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    s.scale.set(.9 * size, .45 * size, 1); return s; };
  const valTag = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(.5, .5, 1);
    s.userData.set = v => { const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.fillStyle = v ? '#e3241b' : '#1b1b1b'; g.fill(); g.lineWidth = 4; g.strokeStyle = v ? '#ff8a80' : '#5a5a5a'; g.stroke();
      g.font = '600 64px "JetBrains Mono", monospace'; g.fillStyle = '#f0efed'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), 64, 68); t.needsUpdate = true; };
    s.userData.set(0); return s; };

  // wires: a straight run with a value; pulses run along runs carrying a 1
  const wires = [];
  const wire = (parent, a, b) => {
    const len = a.distanceTo(b); const mat = new THREE.MeshStandardMaterial({ color: GREY, emissive: RED, emissiveIntensity: 0, metalness: .6, roughness: .35 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, len, 10), mat);
    m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); parent.add(m);
    const w = { m, mat, a, b, v: 0, shown: 0, parent }; wires.push(w); return w;
  };
  const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,225,220,1)'); gr.addColorStop(.3, 'rgba(227,36,27,.85)'); gr.addColorStop(1, 'rgba(227,36,27,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const pulses = [];
  const addPulses = (w, n) => { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.scale.setScalar(.42); w.parent.add(s); pulses.push({ s, w, t: i / n }); } };

  // ---------------- NAND ----------------
  const nand = new THREE.Group(); world.add(nand);
  const dShape = new THREE.Shape(); dShape.moveTo(-1.1, -.9); dShape.lineTo(.1, -.9); dShape.absarc(.1, 0, .9, -Math.PI / 2, Math.PI / 2, false); dShape.lineTo(-1.1, .9); dShape.lineTo(-1.1, -.9);
  const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: .7, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 32 }); dGeo.translate(0, 0, -.35);
  nand.add(new THREE.Mesh(dGeo, glass())); nand.add(outline(dGeo));
  const bubble = new THREE.Mesh(new THREE.TorusGeometry(.14, .045, 12, 32), new THREE.MeshStandardMaterial({ color: 0xbdbab3, metalness: .8, roughness: .3, emissive: RED, emissiveIntensity: 0 }));
  bubble.position.set(1.17, 0, 0); nand.add(bubble);
  // four transistors inside: two in parallel to the top rail (on when their input is 0), two in series to ground (on when 1)
  const tr = (x, y, kind) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.32, .22, .22), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: RED, emissiveIntensity: 0, metalness: .4, roughness: .4 }));
    m.position.set(x, y, 0); nand.add(m); const o = outline(m.geometry); o.position.copy(m.position); nand.add(o); m.userData.kind = kind; return m; };
  const pA = tr(-.62, .42, 'p'), pB = tr(-.12, .42, 'p'), nA = tr(-.37, -.18, 'n'), nB = tr(-.37, -.56, 'n');
  const node = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: RED, emissiveIntensity: 0 })); node.position.set(.38, .05, 0); nand.add(node);
  const rails = [[-.9, .72, .3, .72], [-.9, -.78, .3, -.78]].map(([x1, y1, x2, y2]) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, y1, 0), new THREE.Vector3(x2, y2, 0)]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x777777 })); nand.add(l); return l; });
  const inA = wire(nand, new THREE.Vector3(-3.2, .45, 0), new THREE.Vector3(-1.12, .45, 0));
  const inB = wire(nand, new THREE.Vector3(-3.2, -.45, 0), new THREE.Vector3(-1.12, -.45, 0));
  const outY = wire(nand, new THREE.Vector3(1.32, 0, 0), new THREE.Vector3(3.2, 0, 0));
  [inA, inB, outY].forEach(w => addPulses(w, 3));
  const pinMat = () => new THREE.MeshStandardMaterial({ color: 0xbdbab3, metalness: .9, roughness: .25, emissive: RED, emissiveIntensity: 0 });
  const pin = (parent, p, key) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 24, 16), pinMat()); m.position.copy(p); m.userData.key = key; parent.add(m); return m; };
  const pinA = pin(nand, inA.a, 'a'), pinB = pin(nand, inB.a, 'b'), pinY = pin(nand, outY.b, null);
  const tA = valTag(), tB = valTag(), tY = valTag();
  tA.position.set(-3.75, .45, 0); tB.position.set(-3.75, -.45, 0); tY.position.set(3.75, 0, 0); nand.add(tA, tB, tY);
  const lA = label('A', .8), lB = label('B', .8), lY = label('Y', .8), lN = label('NAND', 1.3);
  lA.position.set(-3.2, .95, 0); lB.position.set(-3.2, -.95, 0); lY.position.set(3.2, .5, 0); lN.position.set(-.3, 1.45, 0); nand.add(lA, lB, lY, lN);
  const shock = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 64), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide })); shock.position.set(-.3, 0, .4); nand.add(shock);

  // ---------------- LATCH ----------------
  const LX = 10; const latch = new THREE.Group(); latch.position.x = LX; world.add(latch);
  const rr = new THREE.Shape(); const w = 1.2, h = .95, r = .14;
  rr.moveTo(-w + r, -h); rr.lineTo(w - r, -h); rr.quadraticCurveTo(w, -h, w, -h + r); rr.lineTo(w, h - r); rr.quadraticCurveTo(w, h, w - r, h); rr.lineTo(-w + r, h); rr.quadraticCurveTo(-w, h, -w, h - r); rr.lineTo(-w, -h + r); rr.quadraticCurveTo(-w, -h, -w + r, -h);
  const lGeo = new THREE.ExtrudeGeometry(rr, { depth: .7, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }); lGeo.translate(0, 0, -.35);
  latch.add(new THREE.Mesh(lGeo, glass())); latch.add(outline(lGeo));
  const notch = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.2, -.25, .42), new THREE.Vector3(-.95, -.45, .42), new THREE.Vector3(-1.2, -.65, .42)]), new THREE.LineBasicMaterial({ color: 0xbdbab3 })); latch.add(notch);
  const core = new THREE.Mesh(new THREE.BoxGeometry(.62, .62, .62), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: RED, emissiveIntensity: 0, metalness: .3, roughness: .3 }));
  latch.add(core); const coreEdge = outline(core.geometry); core.add(coreEdge);
  const inD = wire(latch, new THREE.Vector3(-3.4, .45, 0), new THREE.Vector3(-1.22, .45, 0));
  const inC = wire(latch, new THREE.Vector3(-3.4, -.45, 0), new THREE.Vector3(-1.22, -.45, 0));
  const outQ = wire(latch, new THREE.Vector3(1.22, 0, 0), new THREE.Vector3(3.3, 0, 0));
  addPulses(inD, 3); addPulses(outQ, 3);
  const pinD = pin(latch, inD.a, 'd'); pin(latch, inC.a, null); pin(latch, outQ.b, null);
  const tD = valTag(), tQ = valTag(); tD.position.set(-3.95, .45, 0); tQ.position.set(3.85, 0, 0); latch.add(tD, tQ);
  const lD = label('D', .8), lC = label('beat', .8), lQ = label('Q', .8), lL = label('LATCH', 1.3);
  lD.position.set(-3.4, .95, 0); lC.position.set(-3.4, -.95, 0); lQ.position.set(3.3, .5, 0); lL.position.set(0, 1.45, 0); latch.add(lD, lC, lQ, lL);
  const beatSpark = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, opacity: 0 })); beatSpark.scale.setScalar(.7); latch.add(beatSpark);
  let beatT = 1, flip = 0;

  // ---------------- state ----------------
  let raf = 0, last = performance.now(), time = 0, visible = true;
  let S = { mode: 'nand', a: 1, b: 0, y: 1, d: 1, q: 0 }, camX = 0, shockT = 1;
  document.addEventListener('gate:state', e => {
    const n = e.detail; if (n.a !== S.a || n.b !== S.b) shockT = 0; S = n;
    inA.v = n.a; inB.v = n.b; outY.v = n.y; inD.v = n.d; outQ.v = n.q;
    tA.userData.set(n.a); tB.userData.set(n.b); tY.userData.set(n.y); tD.userData.set(n.d); tQ.userData.set(n.q);
    kick();
  });
  if (window.__gateState) document.dispatchEvent(new CustomEvent('gate:state', { detail: window.__gateState }));
  document.addEventListener('gate:beat', () => { beatT = 0; flip = 1; kick(); });

  // drag to turn the bench, click a pin to flip it
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let rotY = -.32, rotX = .16, tY0 = -.32, tX0 = .16, drag = null, moved = 0;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry: tY0, rx: tX0 }; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy)); tY0 = Math.max(-1.1, Math.min(1.1, drag.ry + dx * .006)); tX0 = Math.max(-.5, Math.min(.7, drag.rx + dy * .004)); kick(); }
    else { const hit = pick(e); canvas.style.cursor = hit ? 'pointer' : 'grab'; }
  });
  canvas.addEventListener('pointerup', e => { if (drag && moved < 6) { const hit = pick(e); if (hit) document.dispatchEvent(new CustomEvent('gate:toggle', { detail: hit })); } drag = null; });
  const pick = e => { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects([pinA, pinB, pinD]); return hits.length ? hits[0].object.userData.key : null; };

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 58 : 32;
    if (w / h > 1.2) camera.setViewOffset(w, h, -w * .17, h * .03, w, h); else if (w / h < 1) camera.setViewOffset(w, h, 0, h * .12, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
    camX += ((S.mode === 'latch' ? LX : 0) - camX) * (reduced ? 1 : .07);
    rotY += (tY0 - rotY) * .08; rotX += (tX0 - rotX) * .08;
    world.rotation.set(rotX, rotY + (reduced || drag ? 0 : Math.sin(time * .3) * .05), 0);
    world.position.set(camX, 0, 0).applyEuler(world.rotation).negate();
    camera.position.set(0, .6, 12.6); camera.lookAt(0, 0, 0);

    wires.forEach(w => { w.shown += (w.v - w.shown) * .15; w.mat.emissiveIntensity = w.shown * 2.4; w.mat.color.copy(GREY).lerp(RED, w.shown * .6); });
    pulses.forEach(p => { if (!reduced) p.t = (p.t + dt * .55) % 1; p.s.position.copy(p.w.a).lerp(p.w.b, p.t); p.s.position.z += .05; p.s.material.opacity = p.w.shown * Math.min(1, p.t * 8, (1 - p.t) * 8); });
    [[pinA, S.a], [pinB, S.b], [pinY, S.y], [pinD, S.d]].forEach(([m, v]) => m.material.emissiveIntensity += ((v ? 1.6 : 0) - m.material.emissiveIntensity) * .15);
    // transistors: a top one conducts when its input is 0; the bottom pair conducts only when both are 1
    const set = (m, on) => m.material.emissiveIntensity += ((on ? 2.2 : 0) - m.material.emissiveIntensity) * .15;
    set(pA, !S.a); set(pB, !S.b); set(nA, S.a && S.b); set(nB, S.a && S.b);
    node.material.emissiveIntensity += ((S.y ? 2.4 : 0) - node.material.emissiveIntensity) * .15;
    bubble.material.emissiveIntensity = node.material.emissiveIntensity * .8;
    rails[0].material.color.set(S.y ? 0xe3241b : 0x555555);
    shockT = Math.min(1, shockT + dt * 1.6); shock.scale.setScalar(1 + shockT * 1.8); shock.material.opacity = (1 - shockT) * .7;
    // latch: the beat runs in, then the core turns to the new value
    if (beatT < 1) { beatT = Math.min(1, beatT + dt * (reduced ? 10 : 1.4)); beatSpark.position.copy(inC.a).lerp(inC.b, Math.min(1, beatT * 1.3)); beatSpark.material.opacity = beatT < .77 ? 1 : (1 - beatT) * 4; inC.mat.emissiveIntensity = (1 - beatT) * 2; }
    const coreOn = beatT > .7 ? S.q : (core.userData.v ?? 0); if (beatT > .7) core.userData.v = S.q;
    core.material.emissiveIntensity += ((coreOn ? 2.6 : 0) - core.material.emissiveIntensity) * .12;
    if (flip > 0 && beatT > .7) { flip = Math.max(0, flip - dt * 2.4); core.rotation.x = (1 - flip) * Math.PI / 2; } else if (!reduced) { core.rotation.y += dt * .4; }

    if (failed) return;
    renderer.render(scene, camera); stage.classList.add('is-live');
    const busy = !reduced || drag || Math.abs(camX - (S.mode === 'latch' ? LX : 0)) > .01 || beatT < 1;
    raf = visible && busy ? requestAnimationFrame(loop) : 0;
  }
  function kick() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(stage);
  kick();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
