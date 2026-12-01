/* Gates page controls: NAND inputs, LATCH beats. Works on its own; the 3D bench listens for 'gate:state'.
   Idle for a while and the NAND bench plays its truth table by itself (never under reduced motion). */
{
const root = document.querySelector('[data-bench]');
if (root) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => root.querySelector(s);
  const st = { mode: 'nand', a: 1, b: 0, d: 1, q: 0, beat: 0, hist: [] };
  const emit = () => {
    st.y = 1 - (st.a & st.b);
    window.__gateState = { ...st, hist: undefined };
    document.dispatchEvent(new CustomEvent('gate:state', { detail: window.__gateState }));
    paint();
  };
  const paint = () => {
    root.dataset.mode = st.mode;
    root.querySelectorAll('[data-tab]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === st.mode)));
    root.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== st.mode);
    root.querySelectorAll('[data-in]').forEach(b => { const v = st[b.dataset.in]; b.setAttribute('aria-pressed', String(!!v)); b.querySelector('b').textContent = v; });
    $('[data-out="y"]').textContent = st.y;
    $('[data-out="q"]').textContent = st.q;
    root.querySelectorAll('.bench__tt tbody tr').forEach(tr => tr.classList.toggle('is-now', +tr.dataset.a === st.a && +tr.dataset.b === st.b));
    const h = $('.bench__hist');
    h.innerHTML = Array.from({ length: 8 }, (_, i) => { const e = st.hist[st.hist.length - 8 + i]; return e ? `<li class="${e.q ? 'one' : ''}" title="Beat ${e.beat}: D ${e.d}, Q ${e.q}"><b>${e.d}</b><span>${e.q}</span></li>` : '<li class="empty"><b></b><span></span></li>'; }).join('');
    $('[data-beatno]').textContent = st.beat;
  };
  let idle = 0, auto = null, row = 0;
  const touch = () => { idle = performance.now(); if (auto) { clearInterval(auto); auto = null; root.classList.remove('is-auto'); } };
  root.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]'); if (tab) { touch(); st.mode = tab.dataset.tab; emit(); return; }
    const inp = e.target.closest('[data-in]'); if (inp) { touch(); st[inp.dataset.in] ^= 1; emit(); return; }
    const tr = e.target.closest('.bench__tt tbody tr'); if (tr) { touch(); st.a = +tr.dataset.a; st.b = +tr.dataset.b; emit(); return; }
    if (e.target.closest('[data-beat]')) { touch(); beat(); }
  });
  root.querySelectorAll('.bench__tt tbody tr').forEach(tr => { tr.tabIndex = 0; tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tr.click(); } }); });
  // the tabs move with the arrow keys
  root.querySelector('[role="tablist"]').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    st.mode = st.mode === 'nand' ? 'latch' : 'nand'; touch(); emit(); root.querySelector(`[data-tab="${st.mode}"]`).focus();
  });
  const beat = () => { st.q = st.d; st.beat++; st.hist.push({ beat: st.beat, d: st.d, q: st.q }); emit(); document.dispatchEvent(new CustomEvent('gate:beat')); };
  // the 3D bench can toggle inputs too (a click on a pin)
  document.addEventListener('gate:toggle', e => { touch(); st[e.detail] ^= 1; emit(); });

  if (!reduced) setInterval(() => {
    if (auto || st.mode !== 'nand' || performance.now() - idle < 7000) return;
    const r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    root.classList.add('is-auto');
    auto = setInterval(() => { row = (row + 1) % 4; st.a = row >> 1; st.b = row & 1; emit(); }, 1700);
  }, 1000);
  idle = performance.now();
  emit();
}
}
