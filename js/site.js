/* ChipSchool page behaviour, shared by every page: loader, reveals, the sideways story, the rail, the menu */
{
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => matchMedia('(min-width: 900px)').matches;
const navH = () => (wide() ? 0 : 56);

/* reveals: a heading's lines rise, text fades in, frames open; a clipped frame has no visible area yet, so its parent is watched */
const openHero = () => document.querySelectorAll('[data-first] .reveal, [data-first] .fade').forEach(el => el.classList.add('is-in'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { (e.target.__reveal || e.target).classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll('main > section:not([data-first]) .reveal, main > section:not([data-first]) .fade, .term, .shot, .sand, .bp').forEach(el => io.observe(el));
document.querySelectorAll('.clip').forEach(el => { el.parentElement.__reveal = el; io.observe(el.parentElement); });

/* loader: once a session, on the home page; the NAND mark draws itself, then the page rises out from under it */
const loader = $('loader');
let seen = false; try { seen = sessionStorage.getItem('cs-seen') === '1'; sessionStorage.setItem('cs-seen', '1'); } catch (e) {}
if (loader && (reduced || !window.anime || seen)) { loader.remove(); openHero(); }
else if (loader) {
  const parts = loader.querySelectorAll('path,circle');
  parts.forEach(p => { const l = p.getTotalLength ? p.getTotalLength() : 300; p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
  const done = () => { if (!loader.isConnected) return; loader.classList.add('is-gone'); setTimeout(() => loader.remove(), 1100); openHero(); };
  anime({ targets: parts, strokeDashoffset: 0, duration: 900, delay: anime.stagger(110), easing: 'easeInOutCubic' }).finished.then(done);
  setTimeout(done, 2600);
} else openHero();

/* the sideways story: the section is as tall as its track is wide; the track follows the scroll with a soft lag */
const story = $('story');
if (story) {
  const pin = story.querySelector('.story__pin'), track = $('track'), bar = $('bar');
  let x = 0, tx = 0, run = false;
  const size = () => { if (!wide()) { story.style.height = ''; track.style.transform = ''; return; } story.style.height = (track.scrollWidth - innerWidth + innerHeight) + 'px'; };
  const target = () => { const r = story.getBoundingClientRect(), max = track.scrollWidth - pin.clientWidth; const p = Math.min(1, Math.max(0, -r.top / (story.offsetHeight - innerHeight))); tx = -p * max; if (bar) bar.style.transform = `scaleX(${p})`; };
  const tick = () => {
    x += (tx - x) * (reduced ? 1 : .12);
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    track.querySelectorAll('.reveal:not(.is-in),.fade:not(.is-in),.clip:not(.is-in),.term:not(.is-in),.shot:not(.is-in)').forEach(el => { const b = el.getBoundingClientRect(); if (b.left < innerWidth * .86 && b.right > 0) el.classList.add('is-in'); });
    if (Math.abs(tx - x) > .3) requestAnimationFrame(tick); else run = false;
  };
  const onScroll = () => { if (!wide()) return; target(); if (!run) { run = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { size(); onScroll(); });
  size(); onScroll();
  document.fonts && document.fonts.ready.then(() => { size(); onScroll(); });
}

/* the rail: dark on black plates, the current chapter in its red block */
const now = $('now'), secs = [...document.querySelectorAll('main > section[data-chapter]')];
let curCh = now ? now.textContent : '';
const rail = () => {
  if (!secs.length || !now) return;
  const mid = wide() ? innerHeight / 2 : 60; let s = secs[0];
  for (const el of secs) { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) s = el; }
  document.body.classList.toggle('dark-rail', s.hasAttribute('data-dark'));
  const ch = s.dataset.chapter;
  if (ch !== curCh) { curCh = ch; if (reduced) now.textContent = ch; else { now.classList.add('swap'); setTimeout(() => { now.textContent = ch; now.classList.remove('swap'); }, 260); } }
};
addEventListener('scroll', rail, { passive: true }); rail();

/* the menu sheet */
const btn = document.querySelector('.menu-btn'), sheet = $('sheet');
if (btn && sheet) {
  const setMenu = o => { sheet.classList.toggle('is-open', o); btn.setAttribute('aria-expanded', String(o)); btn.setAttribute('aria-label', o ? 'Close the menu' : 'Open the menu'); if (o) sheet.querySelector('a').focus(); };
  btn.addEventListener('click', () => setMenu(!sheet.classList.contains('is-open')));
  sheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('is-open')) { setMenu(false); btn.focus(); } });
}

/* links to a place on this page land where the chapter starts */
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); const t = id.length > 1 && document.querySelector(id); if (!t) return;
  e.preventDefault(); scrollTo({ top: t.getBoundingClientRect().top + scrollY - navH(), behavior: reduced ? 'auto' : 'smooth' });
}));

/* links that open a level in the lab: remember the level, then the lab opens on it */
document.querySelectorAll('[data-open-level]').forEach(a => a.addEventListener('click', () => {
  try { const s = JSON.parse(localStorage.getItem('chipschool2') || '{}'); s.cur = a.dataset.openLevel; localStorage.setItem('chipschool2', JSON.stringify(s)); } catch (e) {}
}));
}

// offline support: the course keeps working without a network once it has loaded (sw.js, built by build.py)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
