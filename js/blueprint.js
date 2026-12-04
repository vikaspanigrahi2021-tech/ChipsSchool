// Blueprint: the drawing on paper; scrolling through the section moves a scan line across it and builds the
// real board behind the line. One CSS variable (--k, 0 to 1) does it all; no WebGL. Reduced motion: half built.
const sec = document.querySelector('[data-blueprint]');
if (sec && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const read = sec.querySelector('.bp__read');
  let raf = 0, shown = -1;
  const update = () => {
    raf = 0;
    const r = sec.getBoundingClientRect(), run = r.height - innerHeight;
    // ease in and out so the line settles at both ends
    let k = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : .5;
    k = k * k * (3 - 2 * k);
    if (Math.abs(k - shown) < .0005) return; shown = k;
    sec.style.setProperty('--k', k.toFixed(4));
    if (read) read.textContent = `X ${(k * 160).toFixed(1).padStart(5, '0')} mm`;   // the sheet is 160 mm wide
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
}
