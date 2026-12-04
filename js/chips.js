/* Chips page: the package tabs and the terminal spec panel. Works without WebGL; the 3D stage listens for 'chip:select'.
   Each package's panel is plain HTML (built by build.py); choosing a tab shows it and replays its lines. */
{
const list = document.getElementById('chipTabs');
if (list) {
const tabs = [...list.querySelectorAll('[role=tab]')], card = document.getElementById('chipCard');
const terms = [...card.querySelectorAll('[data-term]')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function play(pre) {
  if (still) return;
  [...pre.children].forEach((l, i) => { l.style.animationDelay = `${i * 38}ms`; });
  pre.classList.remove('is-type'); void pre.offsetWidth; pre.classList.add('is-type');
}
function select(tab, focus) {
  tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  const id = tab.dataset.chip;
  terms.forEach(p => { p.hidden = p.dataset.term !== id; if (!p.hidden) play(p); });
  card.setAttribute('aria-labelledby', tab.id);
  if (focus) tab.focus();
  dispatchEvent(new CustomEvent('chip:select', { detail: id }));
}
list.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) select(t); });
list.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement); if (i < 0) return;
  const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
  else if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
  else if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
});
const first = terms.find(p => !p.hidden); if (first) play(first);
}
}
