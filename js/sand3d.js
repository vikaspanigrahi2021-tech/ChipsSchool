// "Nothing is set in silicon": a NAND gate made of sand. Every grain has its own velocity: the cursor
// carries the grains it passes through, so they stream behind it in ribbons; a soft spring brings each
// grain home over a few seconds. A still cursor disturbs nothing. On arrival the grains gather in
// from a loose cloud under the same physics; a thin stream keeps falling from the base.
import * as THREE from '../vendor/three.module.js';

const stage = document.querySelector('[data-sand]');
if (stage) { try { start(); } catch (e) { console.warn('sand off:', e); } }

function start() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 760;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) return;
  stage.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2); renderer.setPixelRatio(dpr);
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 100); camera.position.set(0, 0, 11);

  // ---- sample a chip: a square QFP package (8 gull-wing leads a side), the die window and pin-1 dot on its face,
  // a falling stream of sand from its lower edge ----
  const N = small ? 24000 : 64000;
  const rest = new Float32Array(N * 3), nor = new Float32Array(N * 3), rnd = new Float32Array(N * 4), kind = new Float32Array(N);
  const H = 1.3, D = .3, SHIFT = 0, PINS = 8, PL = .55;
  const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * .02;
  // a point on side s (0 right, 1 top, 2 left, 3 bottom) at offset a along it and distance d out from the centre
  const side = (s, a, d) => [[d, a], [-a, d], [-d, -a], [a, -d]][s];
  const out = s => [[1, 0], [0, 1], [-1, 0], [0, -1]][s];
  const ry = -.32, cy = Math.cos(ry), sy = Math.sin(ry);
  for (let i = 0; i < N; i++) {
    const t = Math.random(); let x, y, z, nx = 0, ny = 0, nz = 0, k = 0;
    if (t < .3) { // side walls, softly bevelled into the faces
      const s = Math.random() * 4 | 0, a = (Math.random() * 2 - 1) * H, zz = (Math.random() * 2 - 1) * D;
      const bev = Math.max(0, Math.abs(zz) - D + .1) / .1, [ox, oy] = out(s);
      [x, y] = side(s, a, H - bev * .08); z = zz; nx = ox; ny = oy; nz = Math.sign(zz) * bev; }
    else if (t < .58) { x = (Math.random() * 2 - 1) * (H - .06); y = (Math.random() * 2 - 1) * (H - .06); z = Math.random() < .72 ? D : -D; nz = Math.sign(z); }
    else if (t < .68) { // the die window: a raised square ring and a fine grid inside it
      const w = .62, r = Math.random();
      if (r < .6) { const s = Math.random() * 4 | 0, a = (Math.random() * 2 - 1) * w; [x, y] = side(s, a, w + (Math.random() - .5) * .06); }
      else if (r < .85) { const a = (Math.random() * 2 - 1) * w, c = (Math.round((Math.random() * 2 - 1) * 3) / 3) * w * .8; [x, y] = Math.random() < .5 ? [a * .8, c] : [c, a * .8]; }
      else { const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * .11; x = -H + .3 + Math.cos(a) * rr; y = H - .3 + Math.sin(a) * rr; }
      z = D + .035; nz = 1; nx = (Math.random() - .5) * .3; ny = (Math.random() - .5) * .3; }
    else if (t < .73) { x = (Math.random() * 2 - 1) * H; y = (Math.random() * 2 - 1) * H; z = (Math.random() * 2 - 1) * D; nx = Math.random() - .5; ny = Math.random() - .5; nz = Math.random() - .5; }
    else if (t < .975) { // leads: out flat from mid-height, bend down, foot flat
      const s = Math.random() * 4 | 0, p = Math.random() * PINS | 0, a = -H + .22 + p * (2 * H - .44) / (PINS - 1) + (Math.random() - .5) * .1;
      const u = Math.random(), [ox, oy] = out(s); let d, zz;
      if (u < .35) { d = H + u / .35 * PL * .4; zz = 0; } else if (u < .6) { const v = (u - .35) / .25; d = H + PL * (.4 + v * .2); zz = -v * (D + .12); } else { d = H + PL * (.6 + (u - .6) / .4 * .4); zz = -D - .12; }
      zz += (Math.random() - .5) * .04; [x, y] = side(s, a, d); z = zz; nx = ox * .3; ny = oy * .3; nz = 1; }
    else { x = -1.1 + Math.random() * 2.2; y = -H - PL - .05; z = (Math.random() * 2 - 1) * D * .8; k = 2; ny = -1; }
    // the chip stands three-quarters on to the viewer, like a statue on a plinth
    const SC = 1.18, X = (x + SHIFT) * SC + g(), Y = (y + .1) * SC + g(), Z = z * SC + g();
    rest.set([X * cy + Z * sy, Y, -X * sy + Z * cy], i * 3);
    const l = Math.hypot(nx, ny, nz) || 1; nor.set([(nx * cy + nz * sy) / l, ny / l, (-nx * sy + nz * cy) / l], i * 3);
    rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); kind[i] = k;
  }

  // ---- per-grain physics state (world units) ----
  const off = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  if (!reduced) for (let i = 0; i < N; i++) { if (kind[i] > 1.5) continue; // start as a loose cloud and gather in
    off[i * 3] = (Math.random() - .5) * 12; off[i * 3 + 1] = (Math.random() - .5) * 7 + 1.5; off[i * 3 + 2] = (Math.random() - .5) * 5; }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(rest, 3));
  const offAttr = new THREE.BufferAttribute(off, 3); offAttr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aOff', offAttr);
  geo.setAttribute('aNormal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4)); geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

  const uni = { uTime: { value: 0 }, uSize: { value: small ? 30 : 26 }, uPix: { value: dpr } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float uTime, uSize, uPix;
      attribute vec4 aRand; attribute vec3 aNormal, aOff; attribute float aKind;
      varying float vLight; varying float vAlpha; varying float vRed;
      void main() {
        vec3 p = position; vAlpha = 1.0;
        if (aKind > 1.5) { float t = fract(uTime * (.12 + .1 * aRand.x) + aRand.y); p.y -= t * 3.4; p.x += sin(t * 5.0 + aRand.z * 6.28) * .06; p.z += cos(t * 4.0 + aRand.w * 6.28) * .05; vAlpha = (1.0 - t) * .8; }
        p += aNormal * sin(uTime * 1.1 + aRand.w * 40.0) * .006;
        p += aOff;
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float moved = min(length(aOff), 1.5);
        gl_PointSize = uSize * (.45 + aRand.y * .9) * uPix / -mv.z * (1.0 - moved * .12);
        vLight = .26 + .82 * max(dot(aNormal, normalize(vec3(-.55, .75, .6))), 0.0) + .16 * aRand.z + moved * .35;
        vRed = step(.988, aRand.w);
      }`,
    fragmentShader: `
      varying float vLight; varying float vAlpha; varying float vRed;
      void main() {
        vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard;
        float a = smoothstep(.5, .12, d) * vAlpha;
        vec3 sand = vec3(.9, .85, .76) * vLight;
        vec3 col = mix(sand, vec3(.93, .16, .11) * (.7 + vLight * .5), vRed);
        gl_FragColor = vec4(col, a);
      }` });
  const gate = new THREE.Points(geo, mat); scene.add(gate);

  // ---- the cursor in world space (on the plane through the gate) ----
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const cur = { x: 99, y: 99, px: 99, py: 99, vx: 0, vy: 0, on: false };
  let touched = false;
  const aim = (cx, cy) => { const r = canvas.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); if (ray.ray.intersectPlane(plane, hit)) { cur.x = hit.x; cur.y = hit.y; cur.on = true; } };
  if (!reduced) {
    stage.addEventListener('pointermove', e => { touched = true; aim(e.clientX, e.clientY); });
    stage.addEventListener('pointerleave', () => { cur.on = false; });
  }

  // ---- physics: grains the cursor passes through are caught and stream along its path ----
  // Each caught grain follows the point where the cursor was a moment ago (its own lag, 0 to 0.6 s),
  // so the caught sand lays itself out along the cursor's path as a ribbon. After about a second it
  // lets go and a soft spring brings it home. A cursor that is not moving catches nothing.
  const RAD = small ? .62 : .5, K = 2.2, DAMP = 2.0, BINS = 16, LAG = .6;
  const cap = new Float32Array(N).fill(-1), lagBin = new Uint8Array(N), hold = new Float32Array(N), jx = new Float32Array(N), jy = new Float32Array(N), eligible = new Uint8Array(N);
  for (let i = 0; i < N; i++) { lagBin[i] = Math.min(BINS - 1, rnd[i * 4 + 1] * BINS | 0); hold[i] = .75 + Math.random() * .5; jx[i] = (Math.random() - .5) * .32; jy[i] = (Math.random() - .5) * .32; eligible[i] = Math.random() < .85 ? 1 : 0; }
  const hist = []; const tx = new Float32Array(BINS), ty = new Float32Array(BINS);
  const at = (tq, k) => { // where the cursor was at time tq
    if (!hist.length) return;
    let i = hist.length - 1; while (i > 0 && hist[i].t > tq) i--;
    const h0 = hist[i], h1 = hist[Math.min(i + 1, hist.length - 1)]; const span = h1.t - h0.t;
    const a = span > 1e-6 ? Math.min(1, Math.max(0, (tq - h0.t) / span)) : 0;
    tx[k] = h0.x + (h1.x - h0.x) * a; ty[k] = h0.y + (h1.y - h0.y) * a; };
  let simT = 0, anyHeld = false;
  const step = (dt, sx, sy, ex, ey, moving) => {
    simT += dt;
    if (moving) { hist.push({ t: simT, x: ex, y: ey }); while (hist.length > 2 && hist[0].t < simT - LAG - .15) hist.shift(); }
    if (anyHeld || moving) for (let k = 0; k < BINS; k++) at(simT - k / (BINS - 1) * LAG, k);
    const segx = ex - sx, segy = ey - sy, seg2 = Math.max(segx * segx + segy * segy, 1e-8), R2 = RAD * RAD;
    const damp = Math.exp(-DAMP * dt), hdamp = Math.exp(-9 * dt), pull = 38 * dt;
    anyHeld = false;
    for (let i = 0; i < N; i++) {
      if (kind[i] > 1.5) continue;
      const j = i * 3;
      let ox = off[j], oy = off[j + 1], oz = off[j + 2], vx = vel[j], vy = vel[j + 1], vz = vel[j + 2];
      const px = rest[j] + ox, py = rest[j + 1] + oy;
      if (moving && cap[i] < 0 && eligible[i]) {
        let t = ((px - sx) * segx + (py - sy) * segy) / seg2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = px - (sx + segx * t), dy = py - (sy + segy * t);
        if (dx * dx + dy * dy < R2) cap[i] = simT;
      }
      if (cap[i] >= 0 && simT - cap[i] > hold[i]) cap[i] = -1;
      if (cap[i] >= 0) {
        anyHeld = true; const k = lagBin[i];
        vx = (vx + (tx[k] + jx[i] - px) * pull) * hdamp; vy = (vy + (ty[k] + jy[i] - py) * pull) * hdamp;
        vz = (vz + ((rnd[i * 4 + 2] - .5) * .5 - oz) * pull * .5) * hdamp;
      } else {
        vx = (vx - ox * K * dt) * damp; vy = (vy - oy * K * dt) * damp; vz = (vz - oz * K * dt) * damp;
      }
      off[j] = ox + vx * dt; off[j + 1] = oy + vy * dt; off[j + 2] = oz + vz * dt; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz;
    }
  };
  // advance by a real time span in sub-steps of at most 1/60 s
  const advance = (span) => {
    const on = cur.on && cur.px < 90, speed = on ? Math.hypot(cur.x - cur.px, cur.y - cur.py) / span : 0, moving = on && speed > .8;
    const n = Math.min(6, Math.ceil(span / (1 / 60))), h = span / n;
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n;
      step(h, on ? cur.px + (cur.x - cur.px) * a : 0, on ? cur.py + (cur.y - cur.py) * a : 0, on ? cur.px + (cur.x - cur.px) * b : 0, on ? cur.py + (cur.y - cur.py) * b : 0, moving);
    }
    cur.px = cur.on ? cur.x : 99; cur.py = cur.on ? cur.y : 99;
    offAttr.needsUpdate = true;
  };

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = w / h < 1 ? 15.5 : 11; camera.fov = w / h < 1 ? 52 : 34;
    if (w / h > 1.2) camera.setViewOffset(w, h, -w * .1, h * .05, w, h); else if (w / h < 1) camera.setViewOffset(w, h, 0, h * .1, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();

  // the camera drifts a touch with the pointer; the gate itself stays put, like a statue
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { look.tx = e.clientX / innerWidth - .5; look.ty = e.clientY / innerHeight - .5; }, { passive: true });

  let raf = 0, visible = false, last = performance.now(), time = 0, seen = 0, ghostAt = 3.2;
  // until someone tries it, a ghost hand stirs an S through the gate every few seconds
  const ghost = k => { const e = k * k * (3 - 2 * k); cur.x = -2.8 + e * 5; cur.y = Math.sin(e * Math.PI * 2) * .85 + .1; cur.on = true; };
  const loop = now => {
    const dt = Math.min(.1, Math.max(1 / 240, (now - last) / 1000)); last = now; time += dt; seen += dt;
    uni.uTime.value = time;
    if (!reduced) {
      if (!touched && seen > ghostAt) { const k = (seen - ghostAt) / 1.7; if (k > 1) { ghostAt = seen + 5; cur.on = false; cur.px = 99; } else ghost(k); }
      advance(dt);
      look.x += (look.tx - look.x) * .04; look.y += (look.ty - look.y) * .04;
      camera.position.x = look.x * .5; camera.position.y = -look.y * .3; camera.lookAt(look.x * .2, -look.y * .1, 0);
    }
    if (failed) return;
    renderer.render(scene, camera); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { threshold: .05 }).observe(stage);
  if (reduced) requestAnimationFrame(loop);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
