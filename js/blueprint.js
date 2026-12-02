// Blueprint reveal: the cursor wipes the drawing away and the built board shows through.
// The wipe lives in a small float texture on the GPU: each frame it fades a little and the cursor's
// path since the last frame is stamped in as a soft capsule, so the stroke is continuous at any speed.
// Near the cursor the cut is crisp, with a thin light along its edge; the older tail turns
// see-through and melts back into the drawing, leaving a faint white haze behind.
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-blueprint]');
if (stage) { try { start(); } catch (e) { console.warn('blueprint off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const gl2 = canvas.getContext('webgl2'); if (!gl2) return; // float targets need WebGL2; the drawing stays as an image
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl2, antialias: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); stage.classList.remove('is-live'); };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
  const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // ---- the wipe mask: ping-pong float targets ----
  const MW = 384, MH = 216;
  const rt = () => new THREE.WebGLRenderTarget(MW, MH, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  let mA = rt(), mB = rt();
  const maskUni = { uPrev: { value: null }, uA: { value: new THREE.Vector2(-9, -9) }, uB: { value: new THREE.Vector2(-9, -9) }, uR: { value: .16 }, uAsp: { value: 16 / 9 }, uKeep: { value: 1 }, uOn: { value: 0 } };
  const maskScene = new THREE.Scene(); maskScene.add(new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({ uniforms: maskUni, vertexShader: vert,
    fragmentShader: `
      uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uR, uAsp, uKeep, uOn; varying vec2 vUv;
      void main() {
        float prev = texture2D(uPrev, vUv).r;
        vec2 p = vUv * vec2(uAsp, 1.0), a = uA * vec2(uAsp, 1.0), b = uB * vec2(uAsp, 1.0);
        vec2 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        float d = length(p - a - ab * t);
        float stamp = smoothstep(uR, uR * .3, d) * uOn;
        float v = max(prev * uKeep - .0015, 0.0);
        gl_FragColor = vec4(max(v, stamp), 0.0, 0.0, 1.0);
      }` })));

  // ---- the picture ----
  const loader = new THREE.TextureLoader(), big = innerWidth > 1000;
  const load = src => new Promise(res => loader.load(src, t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(null)));
  const uni = { uReal: { value: null }, uDraw: { value: null }, uMask: { value: mA.texture }, uCover: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uAsp: { value: 16 / 9 } };
  const scene = new THREE.Scene(); scene.add(new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vert,
    fragmentShader: `
      uniform sampler2D uReal, uDraw, uMask; uniform vec2 uCover; uniform float uTime, uAsp; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 uv = (vUv - .5) * uCover + .5;
        float m = texture2D(uMask, vUv).r;
        // an organic, slowly shifting edge
        vec2 q = vUv * vec2(uAsp, 1.0) * 5.0;
        float n = noise(q + uTime * .25) * .6 + noise(q * 2.3 - uTime * .18) * .4 - .5;
        float v = m + n * .3;
        float cut = smoothstep(.55, .6, v);                          // the crisp head of the wipe
        float ghost = smoothstep(.05, .55, m) * .6 * (1.0 - cut);     // the tail: see-through, fading back
        float rim = smoothstep(.49, .555, v) * (1.0 - cut);           // a thin light along the cut
        float haze = smoothstep(.08, .4, m) * (1.0 - smoothstep(.4, .6, m)) * .16;
        vec3 draw = texture2D(uDraw, uv).rgb, real = texture2D(uReal, uv).rgb;
        vec3 col = mix(draw, real, max(cut, ghost));
        col += vec3(.92, .95, 1.0) * (rim * .55 + haze);
        gl_FragColor = vec4(col, 1.0);
      }` })));

  // clear the mask to zero
  renderer.setRenderTarget(mA); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setRenderTarget(mB); renderer.clear(); renderer.setRenderTarget(null);

  Promise.all([load(big ? 'img/bp-real.jpg' : 'img/bp-real-1000.jpg'), load(big ? 'img/bp-draw.jpg' : 'img/bp-draw-1000.jpg')]).then(([r, d]) => {
    if (!r || !d) return; uni.uReal.value = r; uni.uDraw.value = d; stage.append(canvas); resize(); kick(); });

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false);
    const img = 16 / 9, box = w / h; uni.uCover.value.set(box > img ? 1 : box / img, box > img ? img / box : 1);
    maskUni.uAsp.value = uni.uAsp.value = box; maskUni.uR.value = box < 1 ? .32 : .21; kick(); };
  new ResizeObserver(resize).observe(stage);

  // pointer → stage uv (y up); the stroke runs from where it was last frame to where it is now
  const ptr = { x: -9, y: -9, lx: -9, ly: -9, on: false }; let touched = false, idle = 0;
  const toUv = (cx, cy) => { const r = stage.getBoundingClientRect(); ptr.x = (cx - r.left) / r.width; ptr.y = 1 - (cy - r.top) / r.height; ptr.on = true; };
  if (!reduced) {
    stage.addEventListener('pointermove', e => { touched = true; idle = 0; if (ghostT >= 0) { ghostT = -1; ptr.lx = -9; } toUv(e.clientX, e.clientY); kick(); });
    stage.addEventListener('pointerleave', () => { ptr.on = false; });
  }

  let raf = 0, visible = false, last = performance.now(), time = 0, ghostT = -1, ghostWait = 1.4;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt; uni.uTime.value = time;
    if (failed || !uni.uReal.value) { raf = 0; return; }
    if (reduced) { ptr.lx = .4; ptr.ly = .55; ptr.x = .62; ptr.y = .5; ptr.on = true; }
    else {
      idle += dt;
      // a ghost hand wipes a loop until the visitor tries it
      if (!touched || idle > 6) {
        if (ghostT < 0) { ghostWait -= dt; if (ghostWait <= 0) { ghostT = 0; ptr.lx = -9; } }
        if (ghostT >= 0) { ghostT += dt / 2.8; const k = ghostT;
          ptr.x = .3 + .42 * k + Math.sin(k * 9) * .03; ptr.y = .5 + Math.sin(k * Math.PI * 2) * .16; ptr.on = true;
          if (ghostT >= 1) { ghostT = -1; ghostWait = 2.6; ptr.on = false; } }
      }
    }
    // stamp the path since last frame, fade what is there
    maskUni.uPrev.value = mA.texture;
    maskUni.uA.value.set(ptr.lx < -1 ? ptr.x : ptr.lx, ptr.lx < -1 ? ptr.y : ptr.ly); maskUni.uB.value.set(ptr.x, ptr.y);
    maskUni.uOn.value = ptr.on ? 1 : 0; maskUni.uKeep.value = reduced ? 1 : Math.exp(-.85 * dt);
    renderer.setRenderTarget(mB); renderer.render(maskScene, cam); renderer.setRenderTarget(null);
    [mA, mB] = [mB, mA]; uni.uMask.value = mA.texture;
    if (ptr.on) { ptr.lx = ptr.x; ptr.ly = ptr.y; } else ptr.lx = -9;
    renderer.render(scene, cam); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  function kick() { if (!raf && (visible || reduced)) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: .05 }).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
