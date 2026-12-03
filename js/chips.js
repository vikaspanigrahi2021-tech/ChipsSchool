/* Chips page: the package tabs and spec card. Works without WebGL; the 3D stage listens for 'chip:select'. */
{
const list = document.getElementById('chipTabs');
if (list) {
const tabs = [...list.querySelectorAll('[role=tab]')], card = document.getElementById('chipCard');
const fields = ['name', 'line', 'pins', 'pitch', 'body', 'link'].map(k => [k, card.querySelector(`[data-f="${k}"]`)]);
function select(tab, focus) {
  tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  const d = tab.dataset;
  fields.forEach(([k, el]) => { if (el) el.textContent = d[k] || ''; });
  card.setAttribute('aria-labelledby', tab.id);
  card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
  if (focus) tab.focus();
  dispatchEvent(new CustomEvent('chip:select', { detail: d.chip }));
}
list.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) select(t); });
list.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement); if (i < 0) return;
  const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
  else if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
  else if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
});
}
}
