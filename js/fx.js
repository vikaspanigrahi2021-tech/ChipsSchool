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

  /* ---- cursor: a probe. A square pad sits on the pointer; four corner brackets trail it and, over
     something you can press, lock onto its edges like a part selected on a die. Big areas with
     data-cursor show a small tag instead. Easing is time-based, so it feels the same at 60 or 144 Hz,
     and the loop sleeps once everything has settled. Text fields and canvases keep the system cursor. ---- */
  if (fine) {
    const c = document.createElement('div'); c.className = 'cursor'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<i class="cursor__c tl"></i><i class="cursor__c tr"></i><i class="cursor__c br"></i><i class="cursor__c bl"></i><i class="cursor__dot"></i><b class="cursor__tag"></b>';
    document.body.append(c); root.classList.add('has-cursor');
    const [tl, tr, br, bl] = c.querySelectorAll('.cursor__c'), dot = c.querySelector('.cursor__dot'), tag = c.querySelector('.cursor__tag');
    const PRESS = 'a[href], button, select, summary, label, [role="button"], tbody tr, [data-l], [data-cursor]';
    const NATIVE = 'input, textarea, select, canvas, [contenteditable="true"], [data-native-cursor]';
    const SIZE = 22, PAD = 7, BIG_W = 560, BIG_H = 240;
    let mx = -100, my = -100, lock = null, down = false, raf = 0, last = 0;
    const box = { x: mx, y: my, w: SIZE, h: SIZE };   // centre and size of the bracket box, eased
    const place = (el, x, y, s = 1) => { el.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`; };
    const goal = () => {
      if (lock && lock.isConnected) {
        const r = lock.getBoundingClientRect();
        if (r.width && r.height) return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + PAD * 2, h: r.height + PAD * 2, k: 60 };
      }
      const s = down ? SIZE * .7 : SIZE;
      return { x: mx, y: my, w: s, h: s, k: 42 };
    };
    const frame = now => {
      const dt = Math.min(64, now - (last || now)); last = now;
      const g = goal(), a = 1 - Math.exp(-dt / g.k);
      let moving = false;
      for (const p of ['x', 'y', 'w', 'h']) {
        const d = g[p] - box[p];
        if (Math.abs(d) > .1) { box[p] += d * a; moving = true; } else box[p] = g[p];
      }
      const x0 = box.x - box.w / 2, y0 = box.y - box.h / 2, x1 = box.x + box.w / 2, y1 = box.y + box.h / 2;
      place(tl, x0, y0); place(tr, x1, y0); place(br, x1, y1); place(bl, x0, y1);
      raf = moving || lock ? requestAnimationFrame(frame) : 0;   // a locked target may move (scroll, magnetic buttons)
      if (!raf) last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const hover = t => {
      const native = !!t.closest(NATIVE);
      c.classList.toggle('is-native', native);
      const p = native ? null : t.closest(PRESS);
      const txt = p ? (p.dataset.cursor || '') : (t.closest('[data-cursor]') || { dataset: {} }).dataset.cursor || '';
      let l = null;
      if (p && !p.matches(':disabled, [aria-disabled="true"]')) { const r = p.getBoundingClientRect(); if (r.width < BIG_W && r.height < BIG_H) l = p; }
      if (l !== lock) { lock = l; c.classList.toggle('is-lock', !!l); }
      tag.textContent = txt; c.classList.toggle('has-tag', !!txt && !l);
      wake();
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!c.classList.contains('is-on')) { box.x = mx; box.y = my; c.classList.add('is-on'); }
      place(dot, mx, my, down ? .6 : 1); place(tag, mx, my);
      wake();
    }, { passive: true });
    document.addEventListener('pointerover', e => hover(e.target));
    document.documentElement.addEventListener('pointerleave', () => { c.classList.remove('is-on'); lock = null; c.classList.remove('is-lock'); });
    addEventListener('blur', () => c.classList.remove('is-on'));
    addEventListener('scroll', () => { if (lock) wake(); }, { passive: true });
    addEventListener('pointerdown', () => { down = true; c.classList.add('is-down'); place(dot, mx, my, .6); wake(); });
    addEventListener('pointerup', () => { down = false; c.classList.remove('is-down'); place(dot, mx, my); wake(); });
  }

  /* ---- level cards: hovering a level in a list brings its question (truth table, target) along with the
     pointer, leaning a little with the motion, like a card held by its corner. Never the answer. ---- */
  if (fine) document.querySelectorAll('.toc').forEach(toc => {
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0, card = null;
    const step = () => {
      raf = 0; if (!card) return;
      const dx = x - cx; cx += dx * .18; cy += (y - cy) * .18;
      const w = card.offsetWidth, h = card.offsetHeight, left = cx + 64 + w > innerWidth - 16 ? cx - 40 - w : cx + 64;   // clear of the cursor and its tag
      const top = Math.max(16, Math.min(innerHeight - h - 16, cy - h * .45));
      card.style.transform = `translate3d(${left}px,${top}px,0) rotate(${Math.max(-7, Math.min(7, dx * .07))}deg)`;
      if (Math.abs(dx) > .4 || Math.abs(y - cy) > .4) raf = requestAnimationFrame(step);
    };
    toc.addEventListener('pointerover', e => { const a = e.target.closest('a'); const c = a && a.querySelector('.lc'); if (c && c !== card) { if (card) card.classList.remove('is-on'); card = c; card.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(step); } });
    toc.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!cx && !cy) { cx = x; cy = y; } if (!raf) raf = requestAnimationFrame(step); }, { passive: true });
    toc.addEventListener('pointerleave', () => { if (card) card.classList.remove('is-on'); card = null; });
  });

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
