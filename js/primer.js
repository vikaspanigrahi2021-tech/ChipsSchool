/* "New to logic?": a 60-second primer before level 1, in three small interactive steps.
   1 a bit (a switch and a lamp), 2 a gate (a live NAND you drive, with its truth table), 3 wiring gates into an
   answer, ending on level 1 with the lab tour. A native <dialog>: Escape closes it and focus returns to the button. */
{
const dlg = document.getElementById('primer'), open = document.getElementById('primerBtn');
if (dlg && open && dlg.showModal) {
const $ = s => dlg.querySelector(s);
const steps = [...dlg.querySelectorAll('[data-step]')], dots = [...dlg.querySelectorAll('.pr__dots i')];
let at = 0;
function go(i) {
  at = Math.max(0, Math.min(steps.length - 1, i));
  steps.forEach((s, k) => { s.hidden = k !== at; });
  dots.forEach((d, k) => d.classList.toggle('on', k === at));
  $('[data-prev]').disabled = at === 0;
  $('[data-next]').hidden = at === steps.length - 1;
  $('[data-start]').hidden = at !== steps.length - 1;
  $('.pr__count').textContent = `${at + 1} / ${steps.length}`;
  const h = steps[at].querySelector('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
open.addEventListener('click', () => { dlg.showModal(); go(0); });
$('[data-prev]').addEventListener('click', () => go(at - 1));
$('[data-next]').addEventListener('click', () => go(at + 1));
$('[data-close]').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   // a click on the backdrop
dlg.addEventListener('close', () => open.focus());

// 1 · a bit: one switch, one lamp
const bit = $('[data-bit]'), lamp1 = $('[data-lamp1]');
bit.addEventListener('click', () => { const on = bit.getAttribute('aria-pressed') !== 'true'; bit.setAttribute('aria-pressed', on); bit.querySelector('b').textContent = on ? 1 : 0; lamp1.classList.toggle('on', on); $('[data-bit-say]').textContent = on ? 'The wire is on: 1.' : 'The wire is off: 0.'; });

// 2 · a gate: drive a NAND; every input pair you try is ticked off in its table
const ins = { a: 0, b: 0 }, tried = new Set(['00']);
const y = () => 1 - (ins.a & ins.b);
function nand() {
  const v = y(); $('[data-y]').textContent = v; $('[data-lamp2]').classList.toggle('on', !!v);
  dlg.querySelectorAll('[data-row]').forEach(r => { r.classList.toggle('cur', r.dataset.row === `${ins.a}${ins.b}`); r.classList.toggle('seen', tried.has(r.dataset.row)); });
  $('[data-tried]').textContent = tried.size === 4 ? 'All four tried. Y is 0 only on the last row: that is NAND.' : `${tried.size} of 4 input pairs tried.`;
}
dlg.querySelectorAll('[data-in]').forEach(btn => btn.addEventListener('click', () => {
  const k = btn.dataset.in; ins[k] ^= 1; btn.setAttribute('aria-pressed', !!ins[k]); btn.querySelector('b').textContent = ins[k];
  tried.add(`${ins.a}${ins.b}`); nand();
}));
nand();

// 3 · on to level 1, with the lab tour
$('[data-start]').addEventListener('click', () => {
  dlg.close();
  const lv = document.querySelector('#levels [data-l="not"]'); if (lv) lv.click();
  document.getElementById('lab').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const t = document.getElementById('tourBtn'); if (t && !(window.ChipLab && window.ChipLab.done && window.ChipLab.done.not != null)) setTimeout(() => t.click(), 600);
});
}
}
