/* Lab extras, driven by the lab:state event from lab.js:
   - after a pass, a real circuit for the same level that already runs on X Layer, one click from a free eval() check
   - progress over the eight levels, and a certificate (PNG drawn on a canvas) once all eight pass */
{
const $ = id => document.getElementById(id);
const chain = $('labChain'), prog = $('certProg'), row = $('certRow'), nameIn = $('certName'), btn = $('certBtn');
if (chain && prog) {
const EX = JSON.parse(chain.dataset.ex || '{}');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let st = window.ChipLab || null;
try { nameIn.value = localStorage.getItem('chipschool-name') || ''; } catch (e) {}

function render() {
  if (!st) return;
  const ex = EX[st.level];
  chain.hidden = !(st.ok && ex);
  if (st.ok && ex) chain.innerHTML = `The same ${esc(st.name)} already runs on X Layer: circuit ${ex.id} on ${esc(ex.name)}, ${ex.gates} gate${ex.gates > 1 ? 's' : ''}. <a class="link" href="verify.html?cpu=${ex.cpu}&amp;id=${ex.id}&amp;lvl=${st.level}">Grade it on chain, free</a>`;
  const done = st.levels.filter(l => st.done[l.id] != null).length, all = st.levels.length;
  const best = st.levels.filter(l => st.done[l.id] != null && st.done[l.id] <= l.best).length;
  prog.innerHTML = done === all
    ? `All ${all} levels passed${best === all ? ', every one with the fewest gates' : `, ${best} with the fewest gates`}. Your certificate is ready.`
    : `${done} of ${all} levels passed. Pass all ${all} for a ChipSchool certificate.`;
  prog.style.setProperty('--p', done / all);
  row.hidden = done !== all;
}
window.addEventListener('lab:state', e => { st = e.detail; render(); });
render();

function cert() {
  const name = (nameIn.value.trim() || 'A ChipSchool student').slice(0, 40);
  try { localStorage.setItem('chipschool-name', nameIn.value.trim()); } catch (e) {}
  const W = 1600, H = 1000, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const PAPER = '#cfcecb', INK = '#0b0b0b', RED = '#e3241b', BONE = '#f0efed';
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(40, 40, W - 80, H - 80);
  g.fillStyle = RED; g.fillRect(40, 40, 70, H - 80);
  g.save(); g.translate(86, H - 80); g.rotate(-Math.PI / 2); g.fillStyle = BONE; g.font = '500 20px Montserrat, sans-serif';
  g.fillText('CHIPSCHOOL · CHIP DESIGN ON X LAYER', 0, 0); g.restore();
  g.fillStyle = INK; g.font = '500 22px Montserrat, sans-serif'; g.fillText('CERTIFICATE OF COMPLETION', 170, 150);
  g.font = 'italic 400 104px "Bodoni Moda", Georgia, serif';
  let size = 104; while (g.measureText(name).width > W - 260 && size > 40) { size -= 4; g.font = `italic 400 ${size}px "Bodoni Moda", Georgia, serif`; }
  g.fillText(name, 170, 300);
  g.font = '400 30px Montserrat, sans-serif'; g.fillStyle = '#2b2a28';
  g.fillText('wired every circuit from NAND and LATCH gates, from NOT to a full adder', 170, 380);
  g.fillText('and a 1-bit memory, each one graded on every input.', 170, 424);
  const best = st.levels.filter(l => st.done[l.id] <= l.best).length;
  st.levels.forEach((l, i) => {
    const x = 170 + (i % 4) * 330, y = 520 + Math.floor(i / 4) * 150, used = st.done[l.id];
    g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 300, y); g.stroke();
    g.fillStyle = RED; g.font = '400 44px "Bodoni Moda", Georgia, serif'; g.fillText(String(i + 1).padStart(2, '0'), x, y + 56);
    g.fillStyle = INK; g.font = '500 20px Montserrat, sans-serif'; g.fillText(l.name.toUpperCase(), x + 76, y + 40);
    g.font = '400 18px "JetBrains Mono", monospace'; g.fillStyle = '#4f4e4b';
    g.fillText(`${used} gate${used > 1 ? 's' : ''}${used <= l.best ? ' · fewest' : ''}`, x + 76, y + 70);
  });
  g.fillStyle = INK; g.font = '400 20px "JetBrains Mono", monospace';
  g.fillText(`${best} of ${st.levels.length} levels with the fewest gates · ${new Date().toISOString().slice(0, 10)}`, 170, H - 96);
  g.textAlign = 'right'; g.fillText('chipschool-tawny.vercel.app', W - 90, H - 96);
  c.toBlob(b => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b);
    a.download = 'chipschool-certificate.png'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    const s = document.getElementById('certStatus'); if (s) s.textContent = 'Certificate saved as chipschool-certificate.png.';
  }, 'image/png');
}
btn.addEventListener('click', () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(cert));
}
}
