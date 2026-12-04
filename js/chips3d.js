// Chips page: a studio turntable of six real IC packages, built in code at true size (1 unit = 1 mm).
// Studio light comes from an environment made of soft boxes (PMREM), a key light casts soft shadows, and the
// floor is a dark mirror: a flipped copy of the chip sits under a translucent floor, fading with distance.
// One WebGL context, lazy-loaded, paused off screen; drag turns the chip; reduced motion shows it still.
// The tabs and spec card are plain HTML (js/chips.js); this listens for 'chip:select'.
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-chips3d]');
if (stage) { try { start(); } catch (e) { console.warn('chips3d off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 760;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); stage.classList.remove('is-live'); };
  stage.append(canvas);

  const scene = new THREE.Scene(), BG = 0x0a0b0d;
  scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 150, 320);
  const camera = new THREE.PerspectiveCamera(28, 2, .5, 400);

  // ---- studio environment: three soft boxes and a dim room, prefiltered for reflections ----
  const env = new THREE.Scene(); env.background = new THREE.Color(0x050506);
  const box = (w, h, x, y, z, ry, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(40, 14, -30, 40, 10, 0, 0xffffff, 2.1);     // key strip, above left
  box(30, 30, 40, 20, -30, 0, 0xdfe6ff, .55);     // cool fill, back right (kept low: the floor mirrors it)
  box(60, 6, 0, 6, 60, 0, 0xffe6d0, 1.0);         // low warm bar in front, for edge highlights
  box(8, 30, -60, 15, -20, 0, 0xe3241b, .9);      // a faint red card, the brand in the reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, .04).texture;

  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-18, 34, 14); key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd0ff, 2.2); rim.position.set(20, 10, -24); scene.add(rim);

  // ---- the floor: a dark mirror. The reflection is a flipped copy of the chip under a translucent floor ----
  const fadeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,.80)'); gr.addColorStop(.55, 'rgba(255,255,255,.93)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); return t; })();
  // unlit, so the room stays dark at any camera angle; the shadow and the light pool are their own layers
  const floor = new THREE.Mesh(new THREE.CircleGeometry(260, 96), new THREE.MeshBasicMaterial({ color: BG, transparent: true, alphaMap: fadeTex, opacity: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = 1; scene.add(floor);
  const shadowFloor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.ShadowMaterial({ opacity: .55 }));
  shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.y = .01; shadowFloor.receiveShadow = true; shadowFloor.renderOrder = 2; scene.add(shadowFloor);
  // a soft pool of light on the floor under the chip, so a dark part reads against a dark room (sized per chip)
  const pool = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(150,160,180,.55)'); gr.addColorStop(.45, 'rgba(90,96,110,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .02; m.renderOrder = 3; scene.add(m); return m; })();
  // fine dust in the light, for depth
  const dust = (() => { const n = small ? 140 : 320, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 90; p[i * 3 + 1] = Math.random() * 40 + 2; p[i * 3 + 2] = (Math.random() - .5) * 70 - 10; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .18, transparent: true, opacity: .25, depthWrite: false })); })();
  scene.add(dust);

  // ---- materials ----
  const M = {
    mold: new THREE.MeshPhysicalMaterial({ color: 0x1d1f24, roughness: .55, metalness: 0, clearcoat: .45, clearcoatRoughness: .45 }),
    tin: new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: .38, metalness: .78, envMapIntensity: 1.7 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc8874f, roughness: .32, metalness: 1, envMapIntensity: 2 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffc56a, roughness: .24, metalness: 1, envMapIntensity: 2.2 }),
    ball: new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: .2, metalness: 1, envMapIntensity: 2.4 }),
    sub: new THREE.MeshPhysicalMaterial({ color: 0x0f2a1f, roughness: .45, clearcoat: .5, clearcoatRoughness: .3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x1a1c22, roughness: .15, metalness: 0, transparent: true, opacity: .22, depthWrite: false, clearcoat: 1 }),
  };

  // ---- builders ----
  const rrect = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; r = Math.min(r, x, y);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const slab = (w, d, h, r, bev, mat) => { const g = new THREE.ExtrudeGeometry(rrect(w - bev * 2, d - bev * 2, r), { depth: h - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
  // laser marking on the top: drawn on a canvas, laid on a plane just above the mould
  const mark = (w, d, lines, opts = {}) => { const S = 1024, c = document.createElement('canvas'); c.width = S; c.height = Math.round(S * d / w); const x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = 'rgba(214,214,212,.82)'; x.textAlign = opts.align || 'center'; x.textBaseline = 'middle';
    lines.forEach(([txt, size, dy, font]) => { x.font = `${font || 500} ${size * S}px ${opts.family || '"JetBrains Mono", monospace'}`; x.fillText(txt, opts.align === 'left' ? c.width * .1 : c.width / 2, c.height / 2 + dy * S); });
    if (opts.dot) { x.beginPath(); x.arc(opts.dot[0] * c.width, opts.dot[1] * c.height, opts.dot[2] * S, 0, 7); x.fillStyle = 'rgba(0,0,0,.55)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 3; x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }));
    p.rotation.x = -Math.PI / 2; return p; };
  // a gull-wing lead, drawn as a side profile and extruded to the lead's width (x: out from the body, y: up)
  const gullGeo = (reach, h, t, w) => { const s = new THREE.Shape(), a = reach * .28, b = reach * .55;
    s.moveTo(0, h); s.lineTo(a, h); s.bezierCurveTo(a + .25, h, a + .1, t, b, t * .5); s.lineTo(reach, t * .5); s.lineTo(reach, -t * .5); s.lineTo(b - .05, -t * .5);
    s.bezierCurveTo(a - .05, -t * .5 + .02, a + .02, h - t, a - .05, h - t); s.lineTo(0, h - t); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 10 }); g.translate(0, t * .5, -w / 2); return g; };
  // put n leads along each listed side; the geometry's +x points away from the body
  const leadsAround = (geo, mat, sides) => { const all = sides.reduce((n, s) => n + s.n, 0), im = new THREE.InstancedMesh(geo, mat, all), o = new THREE.Object3D(); let k = 0;
    sides.forEach(s => { for (let i = 0; i < s.n; i++) { const off = (i - (s.n - 1) / 2) * s.pitch;
      o.position.set(s.x + s.ax * off, 0, s.z + s.az * off); o.rotation.set(0, s.rot, 0); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } });
    im.castShadow = im.receiveShadow = true; return im; };

  const models = {
    dip14() { const g = new THREE.Group(), W = 19.3, D = 6.35, H = 3.3, lift = .5;
      const body = slab(W, D, H, .25, .2, M.mold); body.position.y = lift; g.add(body);
      // the notch at pin 1's end and the pin-1 dimple
      const notchHole = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .36, 32, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: .9 }));
      notchHole.rotation.y = Math.PI / 2; notchHole.position.set(-W / 2 + .02, lift + H - .16, 0); g.add(notchHole);
      const m = mark(W - 4, D - 1.2, [['74HC00', .085, -.05, 600], ['QUAD 2-INPUT NAND', .045, .055, 500]], { dot: [.04, .78, .018] }); m.position.y = lift + H + .006; g.add(m);
      // through-hole legs: a shoulder out of the body, then a narrow leg down into the board
      const sh = new THREE.BoxGeometry(1.5, .28, 1.0), leg = new THREE.BoxGeometry(.3, 3.4, .5); sh.translate(.75, 0, 0); leg.translate(1.35, -1.6, 0);
      const pin = mergeGeos([sh, leg]);
      const sides = [{ n: 7, pitch: 2.54, x: 0, z: D / 2, ax: 1, az: 0, rot: -Math.PI / 2 }, { n: 7, pitch: 2.54, x: 0, z: -D / 2, ax: 1, az: 0, rot: Math.PI / 2 }];
      const p = leadsAround(pin, M.tin, sides); p.position.y = lift + 1.4; g.add(p);
      g.position.y = 1.4; return { g, r: 13, tilt: .52 }; },   // legs end on the floor: 1.4 + 1.9 - 3.3 = 0
    soic14() { const g = new THREE.Group(), W = 8.65, D = 3.9, H = 1.5, lift = .12;
      const body = slab(W, D, H, .12, .08, M.mold); body.position.y = lift; g.add(body);
      const m = mark(W - 1, D - .7, [['74HC00', .09, -.05, 600], ['NAND × 4', .05, .065, 500]], { dot: [.05, .78, .025] }); m.position.y = lift + H + .004; g.add(m);
      const geo = gullGeo(1.05, .85, .2, .42);
      g.add(leadsAround(geo, M.tin, [{ n: 7, pitch: 1.27, x: 0, z: D / 2, ax: 1, az: 0, rot: -Math.PI / 2 }, { n: 7, pitch: 1.27, x: 0, z: -D / 2, ax: 1, az: 0, rot: Math.PI / 2 }]));
      return { g, r: 6.4, tilt: .62 }; },
    tqfp44() { const g = new THREE.Group(), S = 10, H = 1.0, lift = .1;
      const body = slab(S, S, H, .2, .08, M.mold); body.position.y = lift; g.add(body);
      const m = mark(S - 1.4, S - 1.4, [['ChipSchool', .118, -.06, 400], ['CS-01 · TAP-02', .052, .06, 500], ['X LAYER 196', .042, .14, 500]], { family: '"Bodoni Moda", Georgia, serif', dot: [.08, .08, .035] });
      m.position.y = lift + H + .004; g.add(m);
      const geo = gullGeo(1.0, .6, .15, .37), n = 11, p = .8, e = S / 2;
      g.add(leadsAround(geo, M.tin, [{ n, pitch: p, x: 0, z: e, ax: 1, az: 0, rot: -Math.PI / 2 }, { n, pitch: p, x: 0, z: -e, ax: 1, az: 0, rot: Math.PI / 2 },
        { n, pitch: p, x: e, z: 0, ax: 0, az: 1, rot: 0 }, { n, pitch: p, x: -e, z: 0, ax: 0, az: 1, rot: Math.PI }]));
      return { g, r: 8.2, tilt: .7 }; },
    qfn32() { const g = new THREE.Group(), S = 5, H = .9;
      const body = slab(S, S, H, .06, .04, M.mold); body.position.y = .02; g.add(body);
      const m = mark(S - .6, S - .6, [['QFN', .14, -.07, 600], ['32 · 0.5', .08, .08, 500]], { dot: [.1, .1, .05] }); m.position.y = H + .025; g.add(m);
      // wettable flank pads on the edges and the exposed thermal pad underneath
      const pad = new THREE.BoxGeometry(.3, .24, .3); pad.translate(-.12, .12, 0);   // flush with the edge, a hair proud
      const n = 8, p = .5, e = S / 2 + .005;
      g.add(leadsAround(pad, M.tin, [{ n, pitch: p, x: 0, z: e, ax: 1, az: 0, rot: -Math.PI / 2 }, { n, pitch: p, x: 0, z: -e, ax: 1, az: 0, rot: Math.PI / 2 },
        { n, pitch: p, x: e, z: 0, ax: 0, az: 1, rot: 0 }, { n, pitch: p, x: -e, z: 0, ax: 0, az: 1, rot: Math.PI }]));
      const ep = new THREE.Mesh(new THREE.BoxGeometry(3.3, .04, 3.3), M.tin); ep.position.y = .01; g.add(ep);
      g.position.y = .02; return { g, r: 3.9, tilt: .75 }; },
    bga64() { const g = new THREE.Group(), S = 9, sub = .42, cap = .62, R = .24, lift = R * 1.6;
      const s = slab(S, S, sub, .05, .03, M.sub); s.position.y = lift; g.add(s);
      const c = slab(7.6, 7.6, cap, .25, .12, M.mold); c.position.y = lift + sub; g.add(c);
      const m = mark(6.6, 6.6, [['BGA-64', .11, -.04, 600], ['8 × 8 · 0.8 mm', .06, .07, 500]], { dot: [.06, .06, .03] }); m.position.y = lift + sub + cap + .004; g.add(m);
      const tri = new THREE.Mesh(new THREE.CircleGeometry(.35, 3), M.gold); tri.rotation.x = -Math.PI / 2; tri.position.set(-S / 2 + .55, lift + sub + .003, -S / 2 + .55); g.add(tri);
      const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 20, 14), M.ball, 64), o = new THREE.Object3D(); let k = 0;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { o.position.set((i - 3.5) * .8, R * .9, (j - 3.5) * .8); o.scale.set(1, .85, 1); o.updateMatrix(); balls.setMatrixAt(k++, o.matrix); }
      balls.castShadow = true; g.add(balls);
      // presented tilted in the air, so the ball grid faces the camera and shows in the floor's mirror
      const p = new THREE.Group(); g.rotation.x = -.46; g.position.y = 3.2; p.add(g);
      return { g: p, r: 8.2, tilt: .34, look: 2.6 }; },
    inside() { const g = new THREE.Group(), S = 10, H = 1.0, lift = .1;
      // the lead frame: gull-wing leads that run inward to the die
      const geo = gullGeo(1.0, .6, .15, .37), n = 11, p = .8, e = S / 2;
      const sides = [{ n, pitch: p, x: 0, z: e, ax: 1, az: 0, rot: -Math.PI / 2 }, { n, pitch: p, x: 0, z: -e, ax: 1, az: 0, rot: Math.PI / 2 }, { n, pitch: p, x: e, z: 0, ax: 0, az: 1, rot: 0 }, { n, pitch: p, x: -e, z: 0, ax: 0, az: 1, rot: Math.PI }];
      g.add(leadsAround(geo, M.tin, sides));
      const inner = new THREE.BoxGeometry(1.9, .12, .3); inner.translate(-.95, .52, 0);
      const fingers = leadsAround(inner, M.copper, sides); g.add(fingers);
      // the die paddle and the die: silicon with a drawn floorplan
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(4.2, .12, 4.2), M.copper); paddle.position.y = .45; paddle.castShadow = true; g.add(paddle);
      const dc = document.createElement('canvas'); dc.width = dc.height = 1024; const x = dc.getContext('2d');
      x.fillStyle = '#1b2230'; x.fillRect(0, 0, 1024, 1024);
      const rnd = (a, b) => a + Math.random() * (b - a);
      const blocks = [['#3a4a6a', 80, 80, 380, 300], ['#5b3d55', 500, 80, 440, 200], ['#2f5a55', 80, 420, 300, 520], ['#6a5a35', 420, 330, 260, 260], ['#3d5a2f', 720, 330, 220, 610], ['#4a3a6a', 420, 640, 260, 300]];
      blocks.forEach(([c, bx, by, bw, bh]) => { x.fillStyle = c; x.fillRect(bx, by, bw, bh); x.globalAlpha = .35;
        for (let i = 0; i < bw * bh / 900; i++) { x.fillStyle = Math.random() < .5 ? '#ffffff' : '#000000'; x.fillRect(bx + rnd(0, bw), by + rnd(0, bh), rnd(2, 10), rnd(1, 3)); } x.globalAlpha = 1; });
      x.strokeStyle = 'rgba(255,210,150,.55)'; x.lineWidth = 3; for (let i = 0; i < 40; i++) { x.beginPath(); const y = rnd(70, 950); x.moveTo(70, y); x.lineTo(955, y + rnd(-4, 4)); x.globalAlpha = .18; x.stroke(); } x.globalAlpha = 1;
      x.fillStyle = '#d9c29a'; for (let i = 0; i < 11; i++) { const t = 120 + i * 78; [[t, 28], [t, 996], [28, t], [996, t]].forEach(([px, py]) => x.fillRect(px - 16, py - 16, 32, 32)); }
      x.font = '600 34px "JetBrains Mono", monospace'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('CS-01  NAND×4096', 600, 990 - 40);
      const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8;
      const die = new THREE.Mesh(new THREE.BoxGeometry(3.4, .25, 3.4), [M.tin, M.tin, new THREE.MeshPhysicalMaterial({ map: dt, roughness: .38, metalness: 0, envMapIntensity: .55, iridescence: .35, iridescenceIOR: 1.5, iridescenceThicknessRange: [200, 500] }), M.tin, M.tin, M.tin]);
      die.position.y = .64; die.castShadow = true; g.add(die);
      // gold bond wires: from each die pad up in an arc and down onto its lead finger
      const pts = []; sides.forEach(s => { for (let i = 0; i < s.n; i++) { const off = (i - (s.n - 1) / 2) * s.pitch, dx = Math.cos(s.rot), dz = -Math.sin(s.rot);
        const end = new THREE.Vector3(s.x + s.ax * off - dx * 1.7, .6, s.z + s.az * off - dz * 1.7), padOff = (i - 5) * .3;
        const start = new THREE.Vector3(Math.abs(dx) > .5 ? Math.sign(dx) * 1.55 : padOff, .78, Math.abs(dz) > .5 ? Math.sign(dz) * 1.55 : padOff);
        pts.push([start, end]); } });
      const wireGeos = pts.map(([a, b]) => { const mid = a.clone().lerp(b, .35); mid.y = 1.45; const c = new THREE.CubicBezierCurve3(a, new THREE.Vector3(a.x, 1.5, a.z), mid, b); return new THREE.TubeGeometry(c, 24, .025, 5, false); });
      const wires = new THREE.Mesh(mergeGeos(wireGeos), M.gold); g.add(wires);
      // the mould, made see-through so the inside shows
      const cap = slab(S, S, H + .7, .2, .08, M.glass); cap.castShadow = false; cap.receiveShadow = false; cap.position.y = lift - .1; cap.renderOrder = 5; g.add(cap);
      return { g, r: 7.6, tilt: .9 }; },
  };

  // merge simple geometries (non-indexed position/normal/uv) without the addon
  function mergeGeos(list) { const parts = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) { const arrs = parts.map(p => p.getAttribute(name)); if (arrs.some(a => !a)) continue;
      const n = arrs.reduce((s, a) => s + a.array.length, 0), buf = new Float32Array(n); let o = 0; arrs.forEach(a => { buf.set(a.array, o); o += a.array.length; });
      out.setAttribute(name, new THREE.BufferAttribute(buf, arrs[0].itemSize)); }
    return out; }

  // ---- labelled parts: points in each model's own millimetres (the BGA's sit in its tilted inner group) ----
  const HS = {
    dip14: [[-9.2, 3.82, 0, 'Notch', 'Pin 1 is just to its left, seen from above. Pins count anticlockwise from there.'],
            [0, 3.86, -.6, 'Laser marking', '74HC00: four 2-input NAND gates in one package.'],
            [-7.62, .2, 4.53, 'Through-hole leg', '2.54 mm apart. Each leg goes through a hole in the board and is soldered underneath.']],
    soic14: [[-3.44, 1.64, .9, 'Pin-1 dot', 'Marks where pin 1 is, so the chip goes on the board the right way round.'],
             [3.81, .08, 2.95, 'Gull-wing lead', '1.27 mm apart, bent to sit flat on a pad on top of the board.']],
    tqfp44: [[-3.6, 1.12, -3.6, 'Pin-1 dot', 'Pins count anticlockwise from this corner.'],
             [5.9, .06, 0, 'Gull-wing leads', '44 leads, 11 on each side, 0.8 mm apart.'],
             [1.4, 1.12, 1.2, 'Laser marking', 'ChipSchool CS-01, the chip of our story.']],
    qfn32: [[-1.76, .94, -1.76, 'Pin-1 dot', 'The corner where the pad count starts.'],
            [2.52, .12, .25, 'Edge pad', 'No legs at all: 32 pads sit flush with the sides, 0.5 mm apart.'],
            [0, .01, 0, 'Exposed pad', 'Underneath, a large pad carries heat straight into the board.']],
    bga64: [[0, .18, 0, 'Solder balls', '64 of them on a 0.8 mm grid. They melt onto matching pads on the board.'],
            [4.45, .6, 1.5, 'Substrate', 'A tiny circuit board that fans the die\'s connections out to the balls.'],
            [0, 1.44, 0, 'Mould cap', 'The silicon die sits under here.'],
            [-4, .82, -4, 'A1 corner', 'The gold triangle marks ball A1, where the grid is counted from.']],
    inside: [[.6, .78, .6, 'Silicon die', 'Where the gates live. A real chip like this holds millions of transistors.'],
             [2.6, 1.3, 0, 'Gold bond wire', 'Thinner than a hair, about 25 µm. One joins each pad on the die to a lead.'],
             [1.95, .52, 1.95, 'Die paddle', 'Copper under the die: it holds it and carries heat away.'],
             [-3.6, .58, 0, 'Lead frame', 'Each lead runs from the outside world in toward a pad on the die.'],
             [-4.6, 1.62, 4.6, 'Mould', 'Made see-through here. In a real chip it is solid black epoxy that seals everything in.']],
  };
  function addMarkers(id, g) {
    const parent = id === 'bga64' ? g.children[0] : g;
    return (HS[id] || []).map(([x, y, z, t, d]) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return { o, t, d }; });
  }

  // ---- show one at a time, with its mirror copy under the floor ----
  const holder = new THREE.Group(), mirror = new THREE.Group(); scene.add(holder); scene.add(mirror);
  mirror.scale.y = -1;
  const cache = {}; let cur = null, curId = '', show = { s: 0, t: 0 }, nextId = '';
  const build = id => cache[id] || (cache[id] = (() => { const m = models[id](); const c = m.g.clone(true);
    c.traverse(o => { if (o.isMesh || o.isInstancedMesh) { o.castShadow = false; o.receiveShadow = false; } }); return { ...m, copy: c, hs: addMarkers(id, m.g) }; })());
  function swap(id) {
    if (holder.children[0]) holder.remove(holder.children[0]); if (mirror.children[0]) mirror.remove(mirror.children[0]);
    cur = build(id); curId = id; holder.add(cur.g); mirror.add(cur.copy); show.t = 0; pool.scale.setScalar(cur.r * 3.2);
    unfocus(true); view.zoom = 1; frameCam(true); makeDots();
  }

  // ---- the overlay: numbered dots on the parts, a callout, zoom controls ----
  const ui = document.createElement('div'); ui.className = 'chips__ui';
  ui.innerHTML = '<div class="chips__dots" role="group" aria-label="Parts of this chip"></div><div class="chips__call" role="status" hidden><b></b><p></p><button type="button" class="chips__back">Back to the whole chip</button></div>'
    + '<div class="chips__zoom" role="group" aria-label="Zoom"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Reset the view">↺</button></div>';
  stage.append(ui);
  const dotsEl = ui.querySelector('.chips__dots'), call = ui.querySelector('.chips__call');
  let dots = [], focused = -1;
  function makeDots() {
    dotsEl.innerHTML = cur.hs.map((h, i) => `<button type="button" class="chips__dot" data-i="${i}" aria-label="${i + 1}: ${h.t}"><span>${i + 1}</span><em>${h.t}</em></button>`).join('');
    dots = [...dotsEl.children];
  }
  const tgt = new THREE.Vector3(), tgtNow = new THREE.Vector3(), wp = new THREE.Vector3();
  function focusOn(i) {
    if (!cur || !cur.hs[i]) return; focused = i; idle = -1e9;                    // the turntable waits while a part is open
    cur.hs[i].o.getWorldPosition(tgt); view.zoom = .42; frameCam(false);
    call.querySelector('b').textContent = `${i + 1} · ${cur.hs[i].t}`; call.querySelector('p').textContent = cur.hs[i].d; call.hidden = false;
    dots.forEach((d, k) => d.classList.toggle('is-on', k === i)); stage.parentElement.classList.add('is-focus'); kick();
  }
  function unfocus(quiet) { focused = -1; idle = 0; call.hidden = true; dots.forEach(d => d.classList.remove('is-on')); stage.parentElement.classList.remove('is-focus'); if (!quiet) { view.zoom = 1; frameCam(false); kick(); } }
  dotsEl.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const i = +b.dataset.i; i === focused ? unfocus() : focusOn(i); } });
  call.querySelector('.chips__back').addEventListener('click', () => { const f = focused; unfocus(); if (dots[f]) dots[f].focus(); });
  ui.querySelector('.chips__zoom').addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (!z) return;
    if (z.dataset.z === 'reset') { unfocus(); view.tYaw = -.6; return; }
    view.zoom = THREE.MathUtils.clamp(view.zoom * (z.dataset.z === 'in' ? .78 : 1.28), .3, 1.6); frameCam(false); kick(); });
  // ctrl/⌘ + wheel zooms (a plain wheel still scrolls the page); two fingers pinch
  stage.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); view.zoom = THREE.MathUtils.clamp(view.zoom * Math.exp(e.deltaY * .002), .3, 1.6); frameCam(false); kick(); }, { passive: false });
  let pinch0 = 0, zoom0 = 1;
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = view.zoom; } });
  stage.addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2 && pinch0) { const [a, b] = [...touches.values()]; view.zoom = THREE.MathUtils.clamp(zoom0 * pinch0 / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), .3, 1.6); frameCam(false); kick(); } });
  const lift1 = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; };
  stage.addEventListener('pointerup', lift1); stage.addEventListener('pointercancel', lift1);
  // dots follow their parts on screen; the callout sits beside the open one
  function placeDots() {
    if (!cur) return; const w = stage.clientWidth, h = stage.clientHeight, shown = (reduced ? 1 : show.s) > .9;
    cur.hs.forEach((hs, i) => { const d = dots[i]; if (!d) return; hs.o.getWorldPosition(wp); wp.project(camera);
      const vis = shown && wp.z < 1 && Math.abs(wp.x) < 1.05 && Math.abs(wp.y) < 1.05, x = (wp.x + 1) / 2 * w, y = (1 - wp.y) / 2 * h;
      d.style.transform = `translate3d(${x}px,${y}px,0)`; d.classList.toggle('is-off', !vis);
      if (i === focused) { const cw = call.offsetWidth; call.style.transform = `translate3d(${Math.min(w - cw - 12, x + 22)}px,${Math.max(12, y - 30)}px,0)`; } });
  }

  // ---- camera framing, drag to turn (touches counts fingers, so a pinch never turns the chip) ----
  const touches = new Map();
  const view = { yaw: -.6, pitch: .55, tYaw: -.6, tPitch: .55, v: 0, dist: 30, tDist: 30, zoom: 1 };
  function frameCam(snap) { if (!cur) return; const fit = cur.r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 1 ? 1.3 : 1.6);
    view.tDist = fit * view.zoom; if (focused < 0 && snap) view.tPitch = cur.under ? .22 : cur.tilt; if (snap) { view.dist = fit * 1.25; } }
  let drag = null;
  stage.addEventListener('pointerdown', e => { if (reduced || e.target.closest('.chips__ui button, .chips__call') || touches.size > 1) { drag = null; return; } drag = { x: e.clientX, y: e.clientY, yaw: view.tYaw, pitch: view.tPitch }; stage.setPointerCapture(e.pointerId); stage.classList.add('is-drag'); });
  stage.addEventListener('pointermove', e => { if (!drag) return; view.tYaw = drag.yaw + (e.clientX - drag.x) * .008; view.tPitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * .004, .08, 1.2); idle = 0; kick(); });
  const end = () => { drag = null; stage.classList.remove('is-drag'); };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    // on wide screens the chip sits a little left of centre, in the space between the title and the spec card
    if (w / h > 1.1) camera.setViewOffset(w, h, w * .0, h * -.03, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); frameCam(false); kick(); };
  new ResizeObserver(resize).observe(stage);

  addEventListener('chip:select', e => { nextId = e.detail; if (!curId) return; if (!reduced) show.t = -1; else swap(nextId); kick(); });

  let raf = 0, visible = false, last = performance.now(), idle = 0, time = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt; idle += dt;
    if (failed) { raf = 0; return; }
    // swap: shrink and spin out, then the next grows in
    if (show.t < 0) { show.s += (0 - show.s) * (1 - Math.exp(-dt / .09)); if (show.s < .03) swap(nextId); }
    else { show.s += (1 - show.s) * (1 - Math.exp(-dt / .16)); }
    const s = reduced ? 1 : show.s, spin = (1 - s) * 1.4;
    holder.scale.setScalar(s); mirror.scale.set(s, -s, s); holder.rotation.y = mirror.rotation.y = spin;
    if (!drag && !reduced && idle > 2.5) view.tYaw += dt * .22;            // a slow turntable when left alone
    const k = 1 - Math.exp(-dt / .18);
    view.yaw += (view.tYaw - view.yaw) * k; view.pitch += (view.tPitch - view.pitch) * k; view.dist += (view.tDist - view.dist) * (1 - Math.exp(-dt / .35));
    const lift = cur && cur.under ? 2.2 : 0;
    // orbit around a target: the chip, or the part that is open
    if (focused >= 0 && cur && cur.hs[focused]) cur.hs[focused].o.getWorldPosition(tgt); else tgt.set(0, cur ? (cur.look ?? cur.r * .08) + lift * .3 : 0, 0);
    tgtNow.lerp(tgt, 1 - Math.exp(-dt / .3));
    camera.position.set(tgtNow.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist, tgtNow.y + Math.sin(view.pitch) * view.dist + (focused >= 0 ? 0 : lift), tgtNow.z + Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist);
    camera.lookAt(tgtNow);
    placeDots();
    dust.rotation.y = time * .01;
    renderer.render(scene, camera); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  function kick() { if (!raf && (visible || reduced)) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: .05 }).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });

  // a tab may have been chosen before this module loaded (it loads lazily): start on that one
  const picked = () => { const t = document.querySelector('#chipTabs [aria-selected="true"]'); return t && t.dataset.chip; };
  // the markings are drawn with the site's fonts, so wait for them before the first chip is built
  resize();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (!curId) swap(nextId || picked() || stage.dataset.start || 'dip14'); kick();
    // build the other chips while the browser is idle, so switching never stalls
    const rest = Object.keys(models).filter(id => !cache[id]), idle1 = window.requestIdleCallback || (f => setTimeout(f, 200));
    const next = () => { const id = rest.shift(); if (!id) return; build(id); idle1(next); }; idle1(next); });
}
