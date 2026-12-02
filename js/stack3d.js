// Stack page: the four layers a ChipSchool circuit passes through, taken apart by the scroll.
// Lab (browser) → TAP-02 bytes → processor contract → X Layer. Then tape-out drops a red beam
// down through every layer, and eval() sends a pale one back up.
import * as THREE from '../vendor/three.module.js';

const sec = document.querySelector('[data-stack]');
const stage = sec && sec.querySelector('[data-stack3d]');
if (stage) { try { start(); } catch (e) { console.warn('stack3d off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.className = 'die3d'; canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  stage.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); };

  const RED = new THREE.Color(0xe3241b);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0b0b); scene.fog = new THREE.Fog(0x0b0b0b, 16, 34);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x060606, .65));
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-5, 9, 6); scene.add(key);

  // plate faces are drawn on canvases: each layer shows what lives there
  const face = (draw) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 700; const g = c.getContext('2d');
    g.fillStyle = '#141414'; g.fillRect(0, 0, 1024, 700); g.strokeStyle = 'rgba(240,239,237,.12)'; g.lineWidth = 2; g.strokeRect(18, 18, 988, 664);
    draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const title = (g, n, t, sub) => { g.fillStyle = '#e3241b'; g.font = '300 64px "Montserrat", sans-serif'; g.fillText(n, 56, 116);
    g.fillStyle = '#f0efed'; g.font = 'italic 400 72px "Bodoni Moda", Georgia, serif'; g.fillText(t, 150, 116);
    g.fillStyle = 'rgba(240,239,237,.5)'; g.font = '500 22px "Montserrat", sans-serif'; g.fillText(sub.toUpperCase(), 58, 166); };
  const faces = [
    face(g => { title(g, '04', 'X Layer', 'chain 196 · blocks'); // blocks in a row
      for (let i = 0; i < 7; i++) { const x = 70 + i * 132; g.strokeStyle = i === 6 ? '#e3241b' : 'rgba(240,239,237,.35)'; g.lineWidth = 3; g.strokeRect(x, 300, 104, 104);
        g.fillStyle = 'rgba(240,239,237,.55)'; g.font = '500 20px "JetBrains Mono", monospace'; g.fillText('#' + (61 + i), x + 18, 360);
        if (i < 6) { g.beginPath(); g.moveTo(x + 104, 352); g.lineTo(x + 132, 352); g.stroke(); } }
      g.fillStyle = 'rgba(240,239,237,.4)'; g.font = '500 22px "JetBrains Mono", monospace'; g.fillText('rpc.xlayer.tech', 70, 520); }),
    face(g => { title(g, '03', 'Processor', 'TapeOut contract · circuits by ID');
      ['tapeout(bytes, uint32, uint32)', 'eval(uint256, bytes)', 'step(uint256, bytes, bytes)'].forEach((s, i) => { g.fillStyle = i ? 'rgba(240,239,237,.7)' : '#e3241b'; g.font = '500 30px "JetBrains Mono", monospace'; g.fillText(s, 70, 280 + i * 62); });
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(240,239,237,.3)'; g.lineWidth = 2; g.strokeRect(70 + i * 150, 500, 120, 110); g.fillStyle = 'rgba(240,239,237,.6)'; g.font = '500 22px "JetBrains Mono", monospace'; g.fillText('id ' + (i + 1), 92 + i * 150, 563); } }),
    face(g => { title(g, '02', 'TAP-02', 'the circuit as bytes');
      ['00 000002 000003', '00 000002 000004', '00 000003 000004', '00 000005 000006'].forEach((s, i) => { g.font = '500 40px "JetBrains Mono", monospace'; g.fillStyle = '#e3241b'; g.fillText(s.slice(0, 2), 70, 290 + i * 78); g.fillStyle = 'rgba(240,239,237,.8)'; g.fillText(s.slice(2), 118, 290 + i * 78);
        g.fillStyle = 'rgba(240,239,237,.4)'; g.font = '500 24px "JetBrains Mono", monospace'; g.fillText('g' + (i + 1), 560, 288 + i * 78); });
      g.fillStyle = 'rgba(240,239,237,.45)'; g.font = '500 22px "Montserrat", sans-serif'; g.fillText('28 BYTES · XOR', 760, 600); }),
    face(g => { title(g, '01', 'The lab', 'your browser · graded on every input');
      g.strokeStyle = 'rgba(240,239,237,.55)'; g.lineWidth = 3; const gate = (x, y) => { g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 40, y - 40); g.arc(x + 40, y, 40, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + 40); g.closePath(); g.stroke(); g.beginPath(); g.arc(x + 90, y, 8, 0, Math.PI * 2); g.stroke(); };
      gate(250, 330); gate(450, 260); gate(450, 420); gate(660, 340);
      g.strokeStyle = '#e3241b'; [[110, 300, 250, 300], [110, 380, 250, 360], [348, 330, 450, 270], [348, 330, 450, 410], [548, 260, 660, 320], [548, 420, 660, 360], [758, 340, 900, 340]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
      g.fillStyle = '#f0efed'; g.font = '500 26px "JetBrains Mono", monospace'; g.fillText('A', 80, 308); g.fillText('B', 80, 388); g.fillText('Y', 910, 348); }),
  ];
  const plates = faces.map((t, i) => {
    const mats = Array.from({ length: 6 }, (_, k) => k === 2 ? new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 }) : new THREE.MeshStandardMaterial({ color: 0x1d1d1d, metalness: .5, roughness: .4 }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(5.2, .14, 3.56), mats); scene.add(m);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xf0efed, transparent: true, opacity: .25 })); m.add(edge);
    m.userData = { i, edge, top: mats[2] }; return m;
  });
  // the beams: tape-out going down, eval() coming back up
  const beam = (color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 16), new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(m); return m; };
  const down = beam(0xe3241b), up = beam(0xf0efed);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,230,226,1)'); gr.addColorStop(.3, 'rgba(227,36,27,.85)'); gr.addColorStop(1, 'rgba(227,36,27,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); head.scale.setScalar(1.1); scene.add(head);
  const rings = plates.map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.2, .26, 48), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false })); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const mouse = { x: 0, tx: 0 }; addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; }, { passive: true });
  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 54 : 34;
    if (w / h > 1.1) camera.setViewOffset(w, h, -w * .14, 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();

  let shown = 0, time = 0, last = performance.now(), visible = false, raf = 0;
  const target = () => { if (reduced) return .62; const r = sec.getBoundingClientRect(), run = sec.offsetHeight - innerHeight; return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0; };
  const look = new THREE.Vector3();
  const draw = (p, dt) => {
    time += dt;
    const spread = ease(seg(p, .04, .26));
    const focus = p < .26 ? -1 : Math.min(3, Math.floor((p - .26) / .135)); // which layer is lit, top (lab) first
    const lit = focus < 0 ? -1 : 3 - focus;
    plates.forEach((m, i) => {
      const y = i * (.24 + spread * 1.55);
      m.position.y += (y - m.position.y) * .2;
      m.rotation.y = (1 - spread) * (time * .15) + spread * -.35;
      const on = i === lit || p > .8;
      m.userData.top.emissiveIntensity += ((on ? .55 : (lit < 0 ? .3 : .08)) - m.userData.top.emissiveIntensity) * .1;
      m.userData.edge.material.color.set(i === lit ? 0xe3241b : 0xf0efed); m.userData.edge.material.opacity = i === lit ? .9 : .22;
      m.position.x = i === lit ? Math.sin(time * 1.2) * .03 + .25 : m.position.x * .9;
    });
    const topY = 3 * (.24 + spread * 1.55);
    // tape-out: a beam falls from the lab to X Layer, then eval() climbs back
    const fall = ease(seg(p, .8, .9)), rise = ease(seg(p, .9, .99));
    const yTop = topY + .4, yBot = -.1;
    const dEnd = yTop - (yTop - yBot) * fall; down.visible = fall > 0; down.scale.y = Math.max(.001, yTop - dEnd); down.position.set(-.6, (yTop + dEnd) / 2, 0);
    const uEnd = yBot + (yTop - yBot) * rise; up.visible = rise > 0; up.scale.y = Math.max(.001, uEnd - yBot); up.position.set(.6, (yBot + uEnd) / 2, 0);
    head.visible = fall > 0 && fall < 1 || rise > 0 && rise < 1; head.position.set(rise > 0 ? .6 : -.6, rise > 0 ? uEnd : dEnd, 0);
    down.material.opacity = .9; up.material.opacity = .8;
    rings.forEach((r, i) => { const py = plates[i].position.y + .09; const hitDown = fall > 0 && dEnd <= py + .05; r.position.set(-.6, py, 0); const k = hitDown ? (time * 1.5 + i * .3) % 1 : 0; r.scale.setScalar(1 + k * 4); r.material.opacity = hitDown ? (1 - k) * .8 : 0; });
    // camera follows the lit layer, then pulls back for the beams
    mouse.x += (mouse.tx - mouse.x) * .05;
    const fy = lit < 0 ? topY / 2 : plates[lit].position.y;
    const back = seg(p, .78, .9);
    look.set(0, fy * (1 - back) + topY / 2 * back, 0);
    const dist = 12.6 + back * 3.2 - spread * 1.2;
    const ang = .7 + mouse.x * .5 + (1 - spread) * .3;
    camera.position.set(Math.sin(ang) * dist, look.y + 4.6 - spread * 1.4 + back * 1.5, Math.cos(ang) * dist);
    camera.lookAt(look);
    renderer.render(scene, camera);
  };
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; const t = target(); shown += (t - shown) * (reduced ? 1 : .085);
    sec.style.setProperty('--p', shown.toFixed(4)); if (failed) return; draw(shown, dt); stage.classList.add('is-live'); raf = visible && !reduced ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: '20% 0px' }).observe(sec);
  if (reduced) { for (let i = 0; i < 40; i++) draw(.62, .016); stage.classList.add('is-live'); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
