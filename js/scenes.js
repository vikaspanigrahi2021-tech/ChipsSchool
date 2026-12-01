/* Scroll scenes: chapter cards whose scattered letters assemble as you scroll and a slash is drawn
   through them; the "Inside the chip" captions; photographs drifting inside their frames.
   One rAF loop, only while something is on screen. Reduced motion: everything rests assembled. */
{
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const progress = el => { const r = el.getBoundingClientRect(), run = el.offsetHeight - innerHeight; return run > 0 ? clamp(-r.top / run) : clamp(1 - r.top / innerHeight); };

/* ---- chapter cards ---- */
const cards = [...document.querySelectorAll('[data-card]')].map(el => ({
  el, letters: [...el.querySelectorAll('.cl')].map(l => ({ l, x: +l.dataset.x, y: +l.dataset.y, r: +l.dataset.r, z: +l.dataset.z, d: +l.dataset.d })),
  slash: el.querySelector('.card__slash line'), shown: reduced ? .6 : 0, on: false,
}));
cards.forEach(c => { if (c.slash) { c.len = 100; c.slash.style.strokeDasharray = c.len; } });

const paintCard = c => {
  const p = c.shown;
  c.letters.forEach(({ l, x, y, r, z, d }) => {
    const t = ease(clamp((p - d) / .42));
    const k = 1 - t;
    l.style.transform = `translate3d(${x * k}vw, ${y * k}vh, 0) rotate(${r * k}deg) scale(${1 + z * k})`;
    l.style.opacity = (.12 + .88 * t).toFixed(3);
    l.style.filter = k > .02 ? `blur(${(k * 14).toFixed(1)}px)` : 'none';
  });
  if (c.slash) c.slash.style.strokeDashoffset = (c.len * (1 - ease(clamp((p - .42) / .2)))).toFixed(1);
  c.el.style.setProperty('--p', p.toFixed(3));
  // the card fades to black as it leaves, like a scene ending
  c.el.style.setProperty('--out', clamp((p - .8) / .2).toFixed(3));
};

/* ---- inside the chip: which caption is lit ---- */
const inside = document.querySelector('[data-inside]');
const steps = inside ? [...inside.querySelectorAll('.inside__steps li')] : [];
const meter = inside && inside.querySelector('.inside__meter i');
let lastStep = -1;
const paintInside = () => {
  const p = parseFloat(getComputedStyle(inside).getPropertyValue('--p')) || progress(inside);
  const s = Math.min(steps.length - 1, Math.floor(p * steps.length * .999));
  if (s !== lastStep) { steps.forEach((li, i) => { li.classList.toggle('is-on', i === s); li.classList.toggle('is-past', i < s); }); lastStep = s; }
  if (meter) meter.style.transform = `scaleY(${p.toFixed(4)})`;
};

/* ---- photographs drift inside their frames ---- */
const drift = [...document.querySelectorAll('.shot .frame img, .p-wide .frame img, [data-drift] img')];
drift.forEach(img => img.classList.add('drift'));
const paintDrift = () => drift.forEach(img => {
  const r = img.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; img.style.transform = `translate3d(0, ${(t * -9).toFixed(2)}%, 0) scale(1.16)`;
});

const tick = () => {
  cards.forEach(c => {
    const r = c.el.getBoundingClientRect(); c.on = r.bottom > -50 && r.top < innerHeight + 50;
    if (!c.on) return;
    const t = progress(c.el); c.shown += (t - c.shown) * .12; paintCard(c);
  });
  if (inside && steps.length) paintInside();
  paintDrift();
  requestAnimationFrame(tick);
};
if (reduced) { cards.forEach(c => { c.shown = 1; paintCard(c); c.el.style.setProperty('--out', 0); }); if (inside) { steps.forEach(li => li.classList.add('is-on')); } }
else requestAnimationFrame(tick);
}
