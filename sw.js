/* ChipSchool offline support (built by build.py from parts/sw.js; do not edit sw.js by hand).
   Once a page has loaded, the whole course works without a network: the lab, levels, sandbox, decoder, progress.
   Pages, scripts and styles: network first, so a deploy shows at once; the cached copy only when offline.
   Fonts, vendor libraries and images: cache first, they never change under the same cache name.
   Only this site's own files are touched; calls to the X Layer RPC always go to the network. */
const CACHE = 'chipschool-58ecaef37bdd';
const PAGES = ["index.html", "levels.html", "how-it-works.html", "verify.html", "about.html", "gates.html", "chips.html", "sandbox.html", "decode.html", "stack.html", "teach.html", "progress.html", "certificate.html", "privacy.html", "processor.html", "404.html"];
const ASSETS = ["css/site.css", "favicon.svg", "fonts/BodoniModa-Italic.woff2", "fonts/BodoniModa.woff2", "fonts/JetBrainsMono.woff2", "fonts/Montserrat.woff2", "img/bp-draw-1000.jpg", "img/bp-real-1000.jpg", "img/chip-poster.jpg", "img/icon-192.png", "img/icon-512.png", "img/step-check-600.jpg", "img/step-tape-600.jpg", "img/step-wire-600.jpg", "js/blueprint.js", "js/bytes3d.js", "js/certificate.js", "js/chip3d.js", "js/chips.js", "js/chips3d.js", "js/decode.js", "js/die3d.js", "js/fx.js", "js/gates.js", "js/gates3d.js", "js/lab.js", "js/labextra.js", "js/primer.js", "js/processor.js", "js/progress.js", "js/sand3d.js", "js/sandbox.js", "js/scenes.js", "js/site.js", "js/stack3d.js", "js/tapeout.js", "js/teach.js", "js/tour.js", "js/verify.js", "js/wins.js", "manifest.webmanifest", "vendor/anime.min.js", "vendor/three.core.js", "vendor/three.module.js"];

// the host may serve /levels for levels.html (clean URLs): keep both spellings
const twins = u => { const p = new URL(u, self.registration.scope); const s = p.pathname;
  return s.endsWith('.html') ? [s, s.slice(0, -5)] : [s, s + '.html']; };

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ASSETS.map(a => c.add(new Request(a, { cache: 'reload' })).catch(() => {})));
    await Promise.all(PAGES.map(async p => {
      try { const r = await fetch(new Request(p, { cache: 'reload' })); if (!r.ok) return;
        const body = await r.blob(), init = { headers: { 'Content-Type': 'text/html; charset=utf-8' } };
        for (const k of twins(p)) await c.put(k, new Response(body, init)); } catch (er) {}
    }));
    if (PAGES.includes('index.html')) { const r = await c.match(twins('index.html')[0]); if (r) await c.put(new URL('./', self.registration.scope).pathname, r); }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('chipschool-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r.ok && !r.redirected && r.type === 'basic') { const c = await caches.open(CACHE), b = await r.clone().blob(); for (const k of twins(url.pathname)) c.put(k, new Response(b, { headers: r.headers })); }
        return r;
      } catch (er) {
        const c = await caches.open(CACHE);
        for (const k of twins(url.pathname)) { const hit = await c.match(k); if (hit) return hit; }
        return (await c.match(twins('404.html')[0])) || Response.error();
      }
    })());
    return;
  }
  const stable = /\/(fonts|vendor|img)\//.test(url.pathname) || url.pathname.endsWith('.jpg') || url.pathname.endsWith('.png');
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (stable) { const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit; }
    try {
      const r = await fetch(req);
      if (r.ok && r.type === 'basic' && !req.headers.has('range')) c.put(req, r.clone());
      return r;
    } catch (er) {
      const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit; throw er;
    }
  })());
});
