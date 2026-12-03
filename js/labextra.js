/* Lab extras, driven by the lab:state event from lab.js:
   - after a pass, a real circuit for the same level that already runs on X Layer, one click from a free eval() check
   - progress over the eight levels, with the way to the Progress page, where the certificate is issued */
{
const $ = id => document.getElementById(id);
const chain = $('labChain'), prog = $('certProg'), row = $('certRow');
if (chain && prog) {
const EX = JSON.parse(chain.dataset.ex || '{}');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let st = window.ChipLab || null;

function render() {
  if (!st) return;
  const ex = EX[st.level];
  chain.hidden = !(st.ok && ex);
  if (st.ok && ex) chain.innerHTML = `The same ${esc(st.name)} already runs on X Layer: circuit ${ex.id} on ${esc(ex.name)}, ${ex.gates} gate${ex.gates > 1 ? 's' : ''}. <a class="link" href="verify.html?cpu=${ex.cpu}&amp;id=${ex.id}&amp;lvl=${st.level}">Grade it on chain, free</a>`;
  const done = st.levels.filter(l => st.done[l.id] != null).length, all = st.levels.length;
  const best = st.levels.filter(l => st.done[l.id] != null && st.done[l.id] <= l.best).length;
  const text = done === all
    ? `All ${all} levels passed${best === all ? ', every one with the fewest gates' : `, ${best} with the fewest gates`}. Your certificate is ready.`
    : `${done} of ${all} levels passed. Pass all ${all} for a ChipSchool certificate.`;
  if (prog.textContent !== text) prog.textContent = text;
  prog.style.setProperty('--p', done / all);
  if (row) row.hidden = false;
}
window.addEventListener('lab:state', e => { st = e.detail; render(); });
render();
}
}
