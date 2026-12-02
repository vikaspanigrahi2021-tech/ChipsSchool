// Blueprint reveal: the cursor wipes the drawing away and the built board shows through.
// The wiped area is a soft mask painted on a small canvas; the shader cuts it with a crisp,
// organic edge and a pale line along the cut. The drawing slowly grows back over the board.
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-blueprint]');
if (stage) { try { start(); } catch (e) { console.warn('blueprint off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); stage.classList.remove('is-live'); };
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // the mask: white where the drawing has been wiped away
  const MW = 512, MH = 288; const mask = document.createElement('canvas'); mask.width = MW; mask.height = MH;
  const mx = mask.getContext('2d'); const maskTex = new THREE.CanvasTexture(mask); maskTex.minFilter = THREE.LinearFilter;
  const big = innerWidth > 1000; const loader = new THREE.TextureLoader();
  const load = src => new Promise(res => loader.load(src, t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(null)));
  const uni = { uReal: { value: null }, uDraw: { value: null }, uMask: { value: maskTex }, uCover: { value: new THREE.Vector2(1, 1) }, uPar: { value: new THREE.Vector2() }, uTime: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D uReal, uDraw, uMask; uniform vec2 uCover, uPar; uniform float uTime; varying vec2 vUv;
      void main() {
        vec2 uv = (vUv - .5) * uCover + .5;
        float m = texture2D(uMask, vUv).r;
        // a little wobble on the cut so it reads as a hand-wiped edge
        m += (sin(vUv.x * 60.0 + uTime * 1.3) * sin(vUv.y * 48.0 - uTime) ) * .025;
        float cut = smoothstep(.44, .5, m);
        float line = smoothstep(.36, .44, m) * (1.0 - cut);
        vec3 draw = texture2D(uDraw, uv).rgb;
        vec3 real = texture2D(uReal, uv + uPar * cut).rgb;
        vec3 col = mix(draw, real, cut) + line * vec3(.95, .97, 1.0) * .85;
        gl_FragColor = vec4(col, 1.0);
      }` }));
  scene.add(quad);

  Promise.all([load(big ? 'img/bp-real.jpg' : 'img/bp-real-1000.jpg'), load(big ? 'img/bp-draw.jpg' : 'img/bp-draw-1000.jpg')]).then(([r, d]) => {
    if (!r || !d) return; uni.uReal.value = r; uni.uDraw.value = d; stage.append(canvas); resize(); kick(); });

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false);
    sx = (MW / w) / (MH / h); const img = 16 / 9, box = w / h; uni.uCover.value.set(box > img ? 1 : box / img, box > img ? img / box : 1); kick(); };
  new ResizeObserver(resize).observe(stage);

  // painting: soft round brushes along the pointer path
  // a brush round on screen: the mask is stretched over the stage, so squash it back
  let sx = 1;
  const brush = (x, y, r, a = 1) => { mx.save(); mx.translate(x, y); mx.scale(sx, 1); const gr = mx.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.6, `rgba(255,255,255,${a * .8})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); mx.fillStyle = gr; mx.fillRect(-r, -r, r * 2, r * 2); mx.restore(); };
  let lp = null, touched = false, lastMove = 0;
  const paint = (cx, cy) => {
    const rc = stage.getBoundingClientRect(); const x = (cx - rc.left) / rc.width * MW, y = (cy - rc.top) / rc.height * MH;
    const r = MH * (rc.width < 700 ? .13 : .17);
    if (lp) { const dx = x - lp[0], dy = y - lp[1], d = Math.hypot(dx, dy), n = Math.ceil(d / (r * .25)); for (let i = 1; i <= n; i++) brush(lp[0] + dx * i / n, lp[1] + dy * i / n, r); } else brush(x, y, r);
    lp = [x, y]; maskTex.needsUpdate = true; lastMove = performance.now(); kick();
  };
  if (!reduced) {
    stage.addEventListener('pointermove', e => { touched = true; paint(e.clientX, e.clientY); });
    stage.addEventListener('pointerleave', () => { lp = null; });
  } else {
    // still: one wiped window over the chip, so both states are visible
    mx.filter = 'blur(6px)'; brush(MW * .55, MH * .45, MH * .32); maskTex.needsUpdate = true;
  }
  const mouse = { x: 0, y: 0 };
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width - .5; mouse.y = (e.clientY - r.top) / r.height - .5; });

  let raf = 0, visible = false, last = performance.now(), time = 0, ghostT = -1, ghostWait = 1.2;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt; uni.uTime.value = time;
    if (!reduced) {
      // the drawing grows back: fade the mask a little each frame
      mx.globalCompositeOperation = 'destination-out'; mx.fillStyle = `rgba(0,0,0,${(dt * .35).toFixed(4)})`; mx.fillRect(0, 0, MW, MH); mx.globalCompositeOperation = 'source-over'; maskTex.needsUpdate = true;
      // a ghost hand wipes a loop until the visitor does it themselves
      if (!touched && performance.now() - lastMove > 1500) {
        ghostWait -= dt;
        if (ghostWait <= 0) { if (ghostT < 0) { ghostT = 0; lp = null; } ghostT += dt / 2.6;
          const k = ghostT, rc = stage.getBoundingClientRect();
          paint(rc.left + rc.width * (.3 + .4 * k), rc.top + rc.height * (.5 + Math.sin(k * Math.PI * 2) * .18));
          lastMove = 0; if (ghostT >= 1) { ghostT = -1; ghostWait = 3; lp = null; } }
      }
      uni.uPar.value.set(mouse.x * -.006, mouse.y * .006);
    }
    if (failed || !uni.uReal.value) { raf = 0; return; }
    renderer.render(scene, camera); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  function kick() { if (!raf && (visible || reduced)) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: .05 }).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
