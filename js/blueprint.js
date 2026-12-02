// Blueprint reveal, drawn like a CAD sheet being lifted.
// The wipe lives in a small float texture on the GPU. Each frame the cursor's path since the last frame is
// stamped in as a capsule whose width follows the pointer's speed, and every value counts down at a steady
// rate. Values start above the cut level, so a fresh stroke holds for a moment and then closes from its
// edges inward, cleanly, with nothing left behind.
// The sheet: the cut is one crisp line; the drawing casts a soft shadow onto the board below; the board
// sits a little deeper and drifts with the pointer. Dashed CAD guides and a coordinate readout follow the
// pointer over the drawing. A ghost stroke shows the idea until the visitor tries it.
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
  const MW = 512, MH = 288, HOLD = 1.45, CLOSE = .5; // a stamp starts at HOLD and loses CLOSE per second; the cut is at .5
  const rt = () => new THREE.WebGLRenderTarget(MW, MH, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  let mA = rt(), mB = rt();
  const maskUni = { uPrev: { value: null }, uA: { value: new THREE.Vector2(-9, -9) }, uB: { value: new THREE.Vector2(-9, -9) },
    uRA: { value: .1 }, uRB: { value: .1 }, uAsp: { value: 16 / 9 }, uDecay: { value: 0 }, uOn: { value: 0 }, uHold: { value: HOLD } };
  const maskScene = new THREE.Scene(); maskScene.add(new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({ uniforms: maskUni, vertexShader: vert,
    fragmentShader: `
      uniform sampler2D uPrev; uniform vec2 uA, uB; uniform float uRA, uRB, uAsp, uDecay, uOn, uHold; varying vec2 vUv;
      void main() {
        float prev = texture2D(uPrev, vUv).r;
        vec2 p = vUv * vec2(uAsp, 1.0), a = uA * vec2(uAsp, 1.0), b = uB * vec2(uAsp, 1.0);
        vec2 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        float r = mix(uRA, uRB, t), d = length(p - a - ab * t);
        float stamp = uHold * smoothstep(r, r * .15, d) * uOn;   // a dome: the edges reach the cut level first
        gl_FragColor = vec4(max(max(prev - uDecay, 0.0), stamp), 0.0, 0.0, 1.0);
      }` })));

  // ---- the sheet ----
  const loader = new THREE.TextureLoader(), big = innerWidth > 1000;
  const load = src => new Promise(res => loader.load(src, t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, () => res(null)));
  const uni = { uReal: { value: null }, uDraw: { value: null }, uMask: { value: mA.texture }, uCover: { value: new THREE.Vector2(1, 1) },
    uAsp: { value: 16 / 9 }, uRes: { value: new THREE.Vector2(1, 1) }, uPtr: { value: new THREE.Vector2(.5, .5) }, uGuide: { value: 0 },
    uDrift: { value: new THREE.Vector2(0, 0) }, uTime: { value: 0 }, uMotion: { value: 0 }, uMoveDir: { value: new THREE.Vector2(1, 0) } };
  const scene = new THREE.Scene(); scene.add(new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vert,
    fragmentShader: `
      uniform sampler2D uReal, uDraw, uMask; uniform vec2 uCover, uRes, uPtr, uDrift, uMoveDir; uniform float uAsp, uGuide, uTime, uMotion; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 uv = (vUv - .5) * uCover + .5;
        // a fine, paper-like grain on the cut (small, so the edge stays precise, not liquid)
        float grain = (noise(vUv * uRes / 5.0) - .5) * .014;
        float v = texture2D(uMask, vUv).r + grain;
        float aa = max(fwidth(v), 1e-4);
        float cut = smoothstep(.5 - aa, .5 + aa, v);
        // the drawing is a sheet above the board: it casts a soft shadow into the hole, offset down-right
        vec3 draw = texture2D(uDraw, uv).rgb;
        vec3 col = draw;
        if (cut > .001) {
          // Looking through the cut like a lens: the middle is sharp and detailed; toward the edge the board
          // falls into darkness and soft focus. As a stroke closes, the dark and the blur close in with it.
          float depth = smoothstep(.5, .9, v);                         // 0 at the cut, 1 a little way in
          vec2 ruv = uv + uDrift;
          vec2 px1 = uCover / uRes;                                    // one screen pixel in image uv
          float blurPx = mix(6.0, 0.0, depth) + uMotion * 4.0;         // soft focus near the edge, plus motion
          vec3 c = texture2D(uReal, ruv).rgb, acc = c; float wsum = 1.0;
          for (int i = 0; i < 8; i++) {
            float a = float(i) * 2.39996, r = sqrt(float(i) + .5) / sqrt(8.0);   // golden-angle disc
            vec2 o = vec2(cos(a), sin(a)) * r * blurPx * px1 + uMoveDir * (float(i) / 7.0 - .5) * uMotion * 14.0 * px1;
            acc += texture2D(uReal, ruv + o).rgb; wsum += 1.0;
          }
          vec3 soft = acc / wsum;
          // detail: an unsharp mask that bites only where the board is in focus
          vec3 nb = (texture2D(uReal, ruv + vec2(px1.x, 0.0)).rgb + texture2D(uReal, ruv - vec2(px1.x, 0.0)).rgb
                   + texture2D(uReal, ruv + vec2(0.0, px1.y)).rgb + texture2D(uReal, ruv - vec2(0.0, px1.y)).rgb) * .25;
          vec3 sharp = c + (c - nb) * 1.1;
          float focus = smoothstep(.15, .85, depth) * (1.0 - uMotion);
          vec3 real = mix(soft, sharp, focus);
          real = clamp(real * 1.03, 0.0, 1.0);                         // the board stays dark; copper and LEDs carry the light
          // darkness toward the edge (an inner vignette) and a tight shadow right under the sheet
          float sv = texture2D(uMask, vUv + vec2(-.003, .006)).r;
          float shade = 1.0 - smoothstep(.5, .62, sv);
          real *= mix(.5, 1.0, smoothstep(0.0, .8, depth)) * (1.0 - .25 * shade);
          col = mix(draw, real, cut);
        }
        // one crisp line on the cut, about 1.5 px wide at any size
        float line = 1.0 - smoothstep(aa * .6, aa * 2.2, abs(v - .5));
        col = mix(col, vec3(.93, .96, 1.0), line * .9);
        // CAD guides over the drawing: dashed hairlines through the pointer, with a small cross at it
        vec2 px = vUv * uRes, pp = uPtr * uRes;
        float dash = step(.5, fract((px.x + px.y) / 10.0));
        float gx = (1.0 - smoothstep(.5, 1.3, abs(px.x - pp.x))) * dash;
        float gy = (1.0 - smoothstep(.5, 1.3, abs(px.y - pp.y))) * dash;
        float g = max(gx, gy) * uGuide * .32 * (1.0 - cut);
        float cross = (1.0 - smoothstep(.5, 1.3, min(abs(px.x - pp.x), abs(px.y - pp.y)))) * step(max(abs(px.x - pp.x), abs(px.y - pp.y)), 9.0);
        col = mix(col, vec3(1.0), max(g, cross * uGuide * .85 * (1.0 - cut)));
        gl_FragColor = vec4(col, 1.0);
      }` })));
  scene.children[0].material.extensions = { derivatives: true };

  // clear the mask to zero
  renderer.setRenderTarget(mA); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setRenderTarget(mB); renderer.clear(); renderer.setRenderTarget(null);

  // coordinate readout, in millimetres of the drawn sheet (the board drawing is 160 × 90 mm)
  const read = document.createElement('span'); read.className = 'bp__read'; read.setAttribute('aria-hidden', 'true'); stage.append(read);

  Promise.all([load(big ? 'img/bp-real.jpg' : 'img/bp-real-1000.jpg'), load(big ? 'img/bp-draw.jpg' : 'img/bp-draw-1000.jpg')]).then(([r, d]) => {
    if (!r || !d) return; uni.uReal.value = r; uni.uDraw.value = d; stage.append(canvas); resize(); kick(); });

  let BASE = .1;
  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false);
    const img = 16 / 9, box = w / h; uni.uCover.value.set(box > img ? 1 : box / img, box > img ? img / box : 1);
    maskUni.uAsp.value = uni.uAsp.value = box; uni.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    BASE = box < 1 ? .17 : .1; kick(); };
  new ResizeObserver(resize).observe(stage);

  // pointer → stage uv (y up); the stroke runs from where it was last frame to where it is now
  const ptr = { x: -9, y: -9, lx: -9, ly: -9, on: false, r: .1, lr: .1, speed: 0, gx: .5, gy: .5, dx: 0, dy: 0 };
  let touched = false, idle = 0, user = false;
  const toUv = (cx, cy) => { const r = stage.getBoundingClientRect(); ptr.x = (cx - r.left) / r.width; ptr.y = 1 - (cy - r.top) / r.height; ptr.on = true; };
  const showRead = (cx, cy) => { const r = stage.getBoundingClientRect(), u = ((cx - r.left) / r.width - .5) * uni.uCover.value.x + .5, w = ((cy - r.top) / r.height - .5) * uni.uCover.value.y + .5;
    read.textContent = `X ${(u * 160).toFixed(1)}  Y ${(w * 90).toFixed(1)} mm`; read.style.transform = `translate3d(${cx - r.left + 18}px,${cy - r.top + 18}px,0)`; };
  if (!reduced) {
    stage.addEventListener('pointermove', e => { touched = user = true; idle = 0; if (ghostT >= 0) { ghostT = -1; ptr.lx = -9; } toUv(e.clientX, e.clientY);
      if (e.pointerType === 'mouse') { showRead(e.clientX, e.clientY); stage.classList.add('is-reading'); } kick(); });
    stage.addEventListener('pointerleave', () => { ptr.on = false; user = false; stage.classList.remove('is-reading'); });
  }

  // the ghost stroke: a smooth S across the chip, eased in and out like a hand
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const ghostPath = k => { const t = ease(k); return [.28 + .46 * t, .5 + Math.sin(t * Math.PI * 2) * .14 * (1 - .3 * t)]; };

  let raf = 0, visible = false, last = performance.now(), time = 0, ghostT = -1, ghostWait = 1.2;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt; uni.uTime.value = time;
    if (failed || !uni.uReal.value) { raf = 0; return; }
    if (reduced) { ptr.lx = .4; ptr.ly = .55; ptr.x = .62; ptr.y = .5; ptr.on = true; ptr.r = ptr.lr = BASE; }
    else {
      idle += dt;
      if (!touched || idle > 7) {
        if (ghostT < 0) { ghostWait -= dt; if (ghostWait <= 0) { ghostT = 0; ptr.lx = -9; } }
        if (ghostT >= 0) { ghostT = Math.min(1, ghostT + dt / 2.6); [ptr.x, ptr.y] = ghostPath(ghostT); ptr.on = true;
          if (ghostT >= 1) { ghostT = -1; ghostWait = 3; ptr.on = false; } }
      }
      // brush width follows speed, smoothed, so a quick flick cuts wide and a slow move draws a fine line
      if (ptr.lx > -1) { const sp = Math.hypot((ptr.x - ptr.lx) * uni.uAsp.value, ptr.y - ptr.ly) / Math.max(dt, 1e-3); ptr.speed += (sp - ptr.speed) * (1 - Math.exp(-dt / .08)); }
      ptr.r = BASE * (.9 + Math.min(1, ptr.speed / 2.2) * .45);
      // motion blur inside the cut follows the stroke's direction and fades out as the hand slows
      if (ptr.lx > -1 && ptr.on) { const mx = ptr.x - ptr.lx, my = ptr.y - ptr.ly, l = Math.hypot(mx, my); if (l > 1e-4) uni.uMoveDir.value.lerp(new THREE.Vector2(mx / l, my / l), .35).normalize(); }
      const mTarget = ptr.on ? Math.min(1, Math.max(0, (ptr.speed - .4) / 2.4)) : 0;
      uni.uMotion.value += (mTarget - uni.uMotion.value) * (1 - Math.exp(-dt / .1));
    }
    // guides and drift ease in and out
    const guideOn = ptr.on && (user || ghostT >= 0) ? 1 : 0;
    uni.uGuide.value += (guideOn - uni.uGuide.value) * (1 - Math.exp(-dt / .12));
    if (ptr.on) { ptr.gx = ptr.x; ptr.gy = ptr.y; } uni.uPtr.value.set(ptr.gx, ptr.gy);
    const tx = ptr.on ? (ptr.x - .5) * -.008 : 0, ty = ptr.on ? (ptr.y - .5) * -.008 : 0;
    ptr.dx += (tx - ptr.dx) * (1 - Math.exp(-dt / .35)); ptr.dy += (ty - ptr.dy) * (1 - Math.exp(-dt / .35)); uni.uDrift.value.set(ptr.dx, ptr.dy);
    // stamp the path since last frame, count everything down
    maskUni.uPrev.value = mA.texture;
    const fresh = ptr.lx < -1;
    maskUni.uA.value.set(fresh ? ptr.x : ptr.lx, fresh ? ptr.y : ptr.ly); maskUni.uB.value.set(ptr.x, ptr.y);
    maskUni.uRA.value = fresh ? ptr.r : ptr.lr; maskUni.uRB.value = ptr.r;
    maskUni.uOn.value = ptr.on ? 1 : 0; maskUni.uDecay.value = reduced ? 0 : CLOSE * dt;
    renderer.setRenderTarget(mB); renderer.render(maskScene, cam); renderer.setRenderTarget(null);
    [mA, mB] = [mB, mA]; uni.uMask.value = mA.texture;
    if (ptr.on) { ptr.lx = ptr.x; ptr.ly = ptr.y; ptr.lr = ptr.r; } else { ptr.lx = -9; ptr.speed = 0; }
    renderer.render(scene, cam); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  function kick() { if (!raf && (visible || reduced)) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: .05 }).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
