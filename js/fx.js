/* ChipSchool motion layer: smooth wheel scroll, cursor, magnetic buttons, letter reveals,
   scroll-speed marquees, page curtains, counting numbers. Everything rests under reduced motion
   and on touch screens the pointer effects stay off. */
{
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;

/* ---- letters: every display heading is split into letters that rise one after another ---- */
document.querySelectorAll('.display .ln > span').forEach(line => {
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const ch of n.textContent) {
          const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
          s.style.setProperty('--i', i++); frag.append(s);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('sm')) walk(n);
    });
  };
  walk(line);
  const label = line.closest('.display');
  if (label && !label.hasAttribute('aria-label')) label.setAttribute('aria-label', label.textContent.replace(/\s+/g, ' ').trim());
  line.setAttribute('aria-hidden', 'true');
});

/* ---- counting numbers in fact rows ---- */
const countIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; countIO.unobserve(e.target);
  const el = e.target, to = +el.dataset.count, suffix = el.dataset.suffix || '';
  if (reduced || !window.anime) { el.textContent = to + suffix; return; }
  const o = { v: 0 };
  anime({ targets: o, v: to, round: 1, duration: 1400, easing: 'easeOutExpo', update: () => el.textContent = o.v + suffix });
}), { threshold: .6 });
document.querySelectorAll('[data-count]').forEach(el => countIO.observe(el));

/* ---- hero traces: the board lines draw themselves behind the title ---- */
const traces = document.querySelectorAll('.traces path');
if (traces.length && !reduced && window.anime) {
  traces.forEach(p => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
  anime({ targets: traces, strokeDashoffset: 0, duration: 2200, delay: anime.stagger(60, { start: 500 }), easing: 'easeInOutQuart' });
  anime({ targets: '.traces circle', r: [0, 3.2], opacity: [0, 1], duration: 600, delay: anime.stagger(60, { start: 1800 }), easing: 'easeOutBack' });
}

if (reduced) { root.classList.add('fx-still'); }
else {
  /* ---- smooth wheel scroll (keys, touch and scrollbars stay native) ---- */
  let target = scrollY, current = scrollY, ticking = false, velocity = 0;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  let lastSet = scrollY;
  const step = () => {
    /* something else moved the page (a link, a key, the scrollbar): hand over to it */
    if (Math.abs(scrollY - lastSet) > 3) { target = current = scrollY; ticking = false; velocity = 0; return; }
    const prev = current;
    current += (target - current) * 0.11;
    if (Math.abs(target - current) < 0.5) current = target;
    velocity = current - prev;
    scrollTo(0, current); lastSet = scrollY;
    if (current !== target) requestAnimationFrame(step); else { ticking = false; velocity = 0; }
  };
  if (fine) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (e.target.closest('select, .sheet.is-open, textarea, [data-native-scroll]')) return;
      e.preventDefault();
      if (!ticking) { current = scrollY; target = scrollY; lastSet = scrollY; }
      target = Math.max(0, Math.min(max(), target + e.deltaY * (e.deltaMode === 1 ? 32 : 1)));
      if (!ticking) { ticking = true; requestAnimationFrame(step); }
    }, { passive: false });
    addEventListener('scroll', () => { if (!ticking) { target = current = scrollY; } }, { passive: true });
    /* in-page links and keys hand control back to the browser */
    addEventListener('keydown', () => { target = current = scrollY; });
  }

  /* ---- marquees run on their own and speed up with the scroll ---- */
  const bands = [...document.querySelectorAll('.marquee__track')];
  if (bands.length) {
    let last = scrollY, v = 0; const pos = bands.map(() => 0);
    const loop = () => {
      const d = scrollY - last; last = scrollY; v += (d - v) * 0.1;
      bands.forEach((t, i) => {
        const dir = t.dataset.dir === 'right' ? 1 : -1;
        pos[i] += dir * (0.6 + Math.min(14, Math.abs(v) * 0.35));
        const w = t.scrollWidth / 2; if (pos[i] <= -w) pos[i] += w; if (pos[i] > 0) pos[i] -= w;
        t.style.transform = `translate3d(${pos[i]}px,0,0) skewX(${Math.max(-8, Math.min(8, -v * 0.25))}deg)`;
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ---- cursor: a dot and a ring; the ring opens over things you can press ---- */
  if (fine) {
    const c = document.createElement('div'); c.className = 'cursor'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<i class="cursor__ring"><b class="cursor__label"></b></i><i class="cursor__dot"></i>';
    document.body.append(c);
    const ring = c.querySelector('.cursor__ring'), dot = c.querySelector('.cursor__dot'), label = c.querySelector('.cursor__label');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; c.classList.add('is-on'); dot.style.transform = `translate3d(${mx}px,${my}px,0)`; }, { passive: true });
    document.addEventListener('pointerleave', () => c.classList.remove('is-on'));
    const follow = () => { rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(follow); };
    follow();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('a, button, select, [data-cursor], tbody tr, label');
      c.classList.toggle('is-hover', !!t);
      const txt = t && (t.dataset.cursor || (t.closest('[data-cursor]') || {}).dataset?.cursor) || '';
      label.textContent = txt; c.classList.toggle('has-label', !!txt);
    });
    document.addEventListener('pointerdown', () => c.classList.add('is-down'));
    document.addEventListener('pointerup', () => c.classList.remove('is-down'));
  }

  /* ---- magnetic buttons lean toward the pointer ---- */
  if (fine) document.querySelectorAll('.btn, .menu-btn, .scroll').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; b.style.transform = `translate(${x * .22}px,${y * .3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  /* ---- page curtains: leaving drops a red then black curtain, arriving lifts it ---- */
  const cur = document.createElement('div'); cur.className = 'curtain'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<i></i><i></i>'; document.body.append(cur);
  let arriving = false; try { arriving = sessionStorage.getItem('cs-curtain') === '1'; sessionStorage.removeItem('cs-curtain'); } catch (e) {}
  if (arriving) { cur.classList.add('is-in'); requestAnimationFrame(() => requestAnimationFrame(() => cur.classList.add('is-out'))); setTimeout(() => cur.classList.remove('is-in', 'is-out'), 1300); }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || a.hasAttribute('download')) return;
    e.preventDefault();
    try { sessionStorage.setItem('cs-curtain', '1'); } catch (err) {}
    cur.classList.remove('is-out'); cur.classList.add('is-in');
    setTimeout(() => { location.href = url.href; }, 720);
  });
  addEventListener('pageshow', e => { if (e.persisted) cur.classList.remove('is-in', 'is-out'); });
}
}
