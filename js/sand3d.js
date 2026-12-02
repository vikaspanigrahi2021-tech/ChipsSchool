// "Nothing is set in silicon": a NAND gate made of sand grains. The cursor blows through it and the
// grains drift back. On arrival the grains gather out of a loose cloud; a thin stream keeps falling
// from the base. Before anyone touches it, a ghost hand sweeps through now and then.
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
  const dpr = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(dpr);
  let failed = false; renderer.debug.onShaderError = () => { failed = true; canvas.remove(); };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 100); camera.position.set(0, 0, 9);

  // ---- sample the gate: D-shaped body, bubble, three wires, a falling stream ----
  const N = small ? 18000 : 46000;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), rnd = new Float32Array(N * 4), kind = new Float32Array(N);
  const R = 1.25, X0 = -1.7, D = .5;
  const inside = (x, y) => (x >= X0 && x <= 0 && Math.abs(y) <= R) || (x > 0 && x * x + y * y <= R * R);
  const per = [1.7, Math.PI * R, 1.7, 2 * R]; const perT = per.reduce((a, b) => a + b);
  const edge = () => { let u = Math.random() * perT;
    if ((u -= per[0]) < 0) return [X0 + (u + per[0]), -R, 0, -1];
    if ((u -= per[1]) < 0) { const a = -Math.PI / 2 + (u + per[1]) / R; return [Math.cos(a) * R, Math.sin(a) * R, Math.cos(a), Math.sin(a)]; }
    if ((u -= per[2]) < 0) return [-(u + per[2]), R, 0, 1];
    return [X0, -R + u, -1, 0]; };
  const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * .02;
  for (let i = 0; i < N; i++) {
    const t = Math.random(); let x, y, z, nx = 0, ny = 0, nz = 0, k = 0;
    if (t < .42) { const [ex, ey, enx, eny] = edge(); const zz = (Math.random() * 2 - 1) * D; const bev = Math.max(0, Math.abs(zz) - D + .12) / .12; x = ex - enx * bev * .1; y = ey - eny * bev * .1; z = zz; nx = enx; ny = eny; nz = Math.sign(zz) * bev; }
    else if (t < .74) { do { x = X0 + Math.random() * (1.7 + R); y = (Math.random() * 2 - 1) * R; } while (!inside(x, y)); z = Math.random() < .5 ? -D : D; nz = Math.sign(z); }
    else if (t < .8) { do { x = X0 + Math.random() * (1.7 + R); y = (Math.random() * 2 - 1) * R; } while (!inside(x, y)); z = (Math.random() * 2 - 1) * D; nx = Math.random() - .5; ny = Math.random() - .5; nz = Math.random() - .5; }
    else if (t < .87) { const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 2; const cx = R + .27, rr = .2, tube = .075;
      x = cx + (rr + tube * Math.cos(b)) * Math.cos(a); y = (rr + tube * Math.cos(b)) * Math.sin(a); z = tube * Math.sin(b); nx = Math.cos(b) * Math.cos(a); ny = Math.cos(b) * Math.sin(a); nz = Math.sin(b); }
    else if (t < .975) { const w = Math.random(); const a = Math.random() * Math.PI * 2, rr = .055;
      if (w < .33) { x = -3.5 + Math.random() * 1.8; y = .62; } else if (w < .66) { x = -3.5 + Math.random() * 1.8; y = -.62; } else { x = R + .55 + Math.random() * 1.9; y = 0; }
      y += Math.cos(a) * rr; z = Math.sin(a) * rr; ny = Math.cos(a); nz = Math.sin(a); }
    else { x = -1.2 + Math.random() * 2.2; y = -R; z = (Math.random() * 2 - 1) * D * .8; k = 2; ny = -1; }
    pos.set([x + g(), y + g(), z + g()], i * 3);
    const l = Math.hypot(nx, ny, nz) || 1; nor.set([nx / l, ny / l, nz / l], i * 3);
    rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); kind[i] = k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aNormal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4)); geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  geo.translate(-.3, 0, 0); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);

  const T = 8;
  const uni = { uTime: { value: 0 }, uSize: { value: small ? 34 : 30 }, uPix: { value: dpr }, uGather: { value: reduced ? 1 : 0 },
    uTrail: { value: Array.from({ length: T }, () => new THREE.Vector3(99, 99, 0)) }, uTrailV: { value: Array.from({ length: T }, () => new THREE.Vector3()) }, uTrailS: { value: new Array(T).fill(0) } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float uTime, uSize, uPix, uGather; uniform vec3 uTrail[${T}]; uniform vec3 uTrailV[${T}]; uniform float uTrailS[${T}];
      attribute vec4 aRand; attribute vec3 aNormal; attribute float aKind;
      varying float vLight; varying float vAlpha; varying float vRed;
      void main() {
        vec3 p = position; vAlpha = 1.0;
        if (aKind > 1.5) { float t = fract(uTime * (.12 + .1 * aRand.x) + aRand.y); p.y -= t * 3.4; p.x += sin(t * 5.0 + aRand.z * 6.28) * .06; p.z += cos(t * 4.0 + aRand.w * 6.28) * .05; vAlpha = (1.0 - t) * .8; }
        p += aNormal * sin(uTime * 1.2 + aRand.w * 40.0) * .008;
        // gathering out of a loose cloud
        float gth = clamp(uGather * 1.6 - aRand.x * .6, 0.0, 1.0); gth = gth * gth * (3.0 - 2.0 * gth);
        vec3 cloud = (aRand.xyz - .5) * vec3(11.0, 7.0, 6.0) + vec3(0.0, 1.5, 0.0);
        p = mix(cloud, p, gth);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vec3 off = vec3(0.0);
        for (int i = 0; i < ${T}; i++) {
          float s = uTrailS[i];
          if (s < .01) continue;
          vec2 d = wp.xy - uTrail[i].xy; float dist = length(d);
          float f = s * smoothstep(1.25, 0.0, dist);
          vec3 away = normalize(vec3(d, (aRand.z - .5) * 1.6) + 1e-4);
          off += (away * 1.5 + uTrailV[i] * 2.6 + vec3(0.0, .25, 0.0)) * f * (.35 + aRand.x * 1.1);
        }
        wp.xyz += off;
        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (.45 + aRand.y * .9) * uPix / -mv.z;
        vec3 n = normalize(mat3(modelMatrix) * aNormal);
        vLight = .28 + .8 * max(dot(n, normalize(vec3(-.55, .75, .6))), 0.0) + .18 * aRand.z + min(length(off), 1.0) * .35;
        vRed = step(.988, aRand.w);
      }`,
    fragmentShader: `
      varying float vLight; varying float vAlpha; varying float vRed;
      void main() {
        vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard;
        float a = smoothstep(.5, .15, d) * vAlpha;
        vec3 sand = vec3(.88, .84, .77) * vLight;
        vec3 col = mix(sand, vec3(.93, .16, .11) * (.7 + vLight * .5), vRed);
        gl_FragColor = vec4(col, a);
      }` });
  const gate = new THREE.Points(geo, mat); scene.add(gate);

  // ---- the trail the cursor leaves ----
  const trail = uni.uTrail.value, trailV = uni.uTrailV.value, trailS = uni.uTrailS.value;
  let head = 0, lastP = null, touched = false;
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const push = (cx, cy) => {
    const r = canvas.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); if (!ray.ray.intersectPlane(plane, hit)) return;
    const v = lastP ? hit.clone().sub(lastP) : new THREE.Vector3(); if (v.length() > .7) v.setLength(.7);
    if (lastP && hit.distanceTo(lastP) < .06) return;
    trail[head].copy(hit); trailV[head].copy(v); trailS[head] = 1; head = (head + 1) % T; lastP = hit.clone();
  };
  if (!reduced) {
    stage.addEventListener('pointermove', e => { touched = true; push(e.clientX, e.clientY); });
    stage.addEventListener('pointerleave', () => { lastP = null; });
  }

  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = w / h < 1 ? 15.5 : 11; camera.fov = w / h < 1 ? 52 : 34;
    if (w / h > 1.2) camera.setViewOffset(w, h, -w * .1, -h * .06, w, h); else if (w / h < 1) camera.setViewOffset(w, h, 0, h * .1, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });
  let raf = 0, visible = false, last = performance.now(), time = 0, seen = 0, ghostAt = 2.2;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt; seen += dt;
    uni.uTime.value = time;
    if (!reduced) uni.uGather.value = Math.min(1, uni.uGather.value + dt / 2.6);
    for (let i = 0; i < T; i++) trailS[i] *= Math.pow(.38, dt);
    // a ghost hand sweeps through until someone tries it
    if (!reduced && !touched && seen > ghostAt) {
      const k = (seen - ghostAt) / 1.3;
      if (k > 1) { ghostAt = seen + 4.5; lastP = null; }
      else { const r = canvas.getBoundingClientRect(); push(r.left + r.width * (.42 + k * .5), r.top + r.height * (.35 + Math.sin(k * Math.PI) * .25)); }
    }
    mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
    gate.rotation.y = (reduced ? -.3 : Math.sin(time * .22) * .38 - .18) + mouse.x * .3;
    gate.rotation.x = .1 + mouse.y * .15;
    if (failed) return;
    renderer.render(scene, camera); stage.classList.add('is-live');
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { threshold: .05 }).observe(stage);
  if (reduced) requestAnimationFrame(loop);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); stage.classList.remove('is-live'); });
}
