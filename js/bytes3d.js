// Decoder hero: the decoded netlist as a turning helix of byte tiles. Opcode bytes are red.
// Rebuilt every time the decoder reads a new circuit ('decode:bytes').
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-bytes3d]');
if (stage) { try { start(); } catch (e) { console.warn('bytes3d off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  stage.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(30, 1, .1, 100); camera.position.set(0, 0, 15);
  const helix = new THREE.Group(); scene.add(helix);

  // one texture atlas: 256 byte values, 16 x 16 cells, in two colours
  const atlas = (ink, bg) => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.font = '500 30px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let v = 0; v < 256; v++) { const x = (v % 16) * 64, y = Math.floor(v / 16) * 64; g.fillStyle = bg; g.fillRect(x + 3, y + 3, 58, 58); g.fillStyle = ink; g.fillText(v.toString(16).padStart(2, '0'), x + 32, y + 34); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const texInk = atlas('#0b0b0b', '#f0efed'), texRed = atlas('#f0efed', '#e3241b');
  const tile = new THREE.PlaneGeometry(.78, .78);
  const uvFor = (geo, v) => { const g = geo.clone(), u = g.attributes.uv; const cx = v % 16, cy = 15 - Math.floor(v / 16);
    for (let i = 0; i < u.count; i++) u.setXY(i, (cx + u.getX(i)) / 16, (cy + u.getY(i)) / 16); return g; };

  let tiles = [];
  const build = (bytes) => {
    tiles.forEach(t => { helix.remove(t); t.geometry.dispose(); }); tiles = [];
    const n = Math.min(bytes.length, 160); let k = 0, isOp = true, left = 0;
    for (let i = 0; i < n; i++) {
      const v = bytes[i]; if (left === 0) { isOp = true; left = v === 0 ? 7 : v === 1 ? 4 : 1; }
      const m = new THREE.Mesh(uvFor(tile, v), new THREE.MeshBasicMaterial({ map: isOp ? texRed : texInk, side: THREE.DoubleSide, transparent: true }));
      const a = i * .52, y = (i - n / 2) * .2;
      m.userData = { a, y, born: performance.now() + i * 22 }; helix.add(m); tiles.push(m); isOp = false; left--; k++;
    }
  };
  build(window.__bytes || [0, 0, 0, 2, 0, 0, 3, 0, 0, 0, 2, 0, 0, 4, 0, 0, 0, 3, 0, 0, 4, 0, 0, 0, 5, 0, 0, 6]);
  document.addEventListener('decode:bytes', e => build(e.detail));

  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();
  let raf = 0, visible = true, t0 = performance.now();
  const loop = now => {
    const t = (now - t0) / 1000;
    helix.rotation.y = reduced ? .4 : t * .35 + mouse.x * .6; helix.rotation.x = .25 + mouse.y * .2; helix.rotation.z = -.35;
    const R = 2.4;
    tiles.forEach(m => { const { a, y, born } = m.userData; const k = reduced ? 1 : Math.min(1, Math.max(0, (now - born) / 600)); const e = 1 - Math.pow(1 - k, 3);
      m.position.set(Math.cos(a) * R * (1.6 - .6 * e), y * e, Math.sin(a) * R * (1.6 - .6 * e)); m.rotation.y = -a + Math.PI / 2; m.material.opacity = e; m.scale.setScalar(.4 + .6 * e); });
    renderer.render(scene, camera); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(stage);
  if (reduced) { document.addEventListener('decode:bytes', () => requestAnimationFrame(loop)); }
  raf = requestAnimationFrame(loop);
}
