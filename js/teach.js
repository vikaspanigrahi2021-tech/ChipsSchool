/* Teach: set an assignment as a link, and mark a whole class from the answer links students send.
   Marking runs every circuit in this browser with the lab's rules: signals are 0, 1, the inputs, then one per
   gate; a NAND reads two signals, a LATCH outputs what it stored on the beat before; the last gates are the
   outputs. Level data (wanted outputs, memory beats) comes from build.py through data-levels. */
{
const run = document.getElementById('run');
if (run) {
const LV = JSON.parse(run.dataset.levels || '[]'), byId = Object.fromEntries(LV.map(l => [l.id, l]));
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const labUrl = () => new URL('index.html', location.href);
const copy = async (text, btn) => { try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch (e) { btn.textContent = 'Select and copy'; } setTimeout(() => { btn.textContent = 'Copy'; }, 2000); };

/* ---- 1 · assignment link ---- */
const asg = $('asg');
asg.addEventListener('submit', e => {
  e.preventDefault();
  const lv = [...asg.querySelectorAll('input[name=lv]:checked')].map(i => i.value);
  $('asgErr').hidden = lv.length > 0; if (!lv.length) return;
  const u = labUrl(); u.searchParams.set('as', lv.join(','));
  const name = $('asgName').value.trim().slice(0, 40); if (name) u.searchParams.set('cls', name);
  if ($('asgFew').checked) u.searchParams.set('few', '1');
  u.hash = 'lab';
  $('asgLink').value = u.href; $('asgOut').hidden = false; $('asgLink').focus(); $('asgLink').select();
});
$('asgCopy').addEventListener('click', e => copy($('asgLink').value, e.currentTarget));

/* ---- 2 · marking ---- */
function parse(hex, lv) {
  const h = (hex.match(/../g) || []).map(x => parseInt(x, 16)), g = []; let i = 0;
  const r3 = k => h[k] << 16 | h[k + 1] << 8 | h[k + 2];
  while (i < h.length) {
    if (h[i] === 0 && i + 7 <= h.length) { g.push({ op: 'NAND', a: r3(i + 1), b: r3(i + 4) }); i += 7; }
    else if (h[i] === 1 && i + 4 <= h.length) { g.push({ op: 'LATCH', a: r3(i + 1) }); i += 4; }
    else return null;
  }
  const all = 2 + lv.ins + g.length;
  return g.length && g.length <= 64 && g.every(x => x.a < all && (x.op !== 'NAND' || x.b < all)) ? g : null;
}
function sim(g, inp, state) {
  const a = [0, 1, ...inp]; let k = 0;
  for (const x of g) a.push(x.op === 'NAND' ? 1 - ((a[x.a] ?? 0) & (a[x.b] ?? 0)) : (state[k++] ?? 0));
  const ns = []; for (const x of g) if (x.op === 'LATCH') ns.push(a[x.a] ?? 0);
  return { a, ns };
}
function grade(g, lv) {
  if (g.length < lv.outs) return { pass: false, bad: 'too few gates' };
  const outs = a => a.slice(a.length - lv.outs);
  let wrong = 0, total = 0;
  if (lv.seq) {
    let st = g.filter(x => x.op === 'LATCH').map(() => 0), prev = 0;
    lv.seq.forEach((d, t) => { const r = sim(g, [d], st); st = r.ns; if (outs(r.a)[0] !== (t ? prev : 0)) wrong++; total++; prev = d; });
  } else {
    lv.want.forEach((want, x) => {
      const v = Array.from({ length: lv.ins }, (_, i) => (x >> (lv.ins - 1 - i)) & 1);
      const st = g.filter(y => y.op === 'LATCH').map(() => 0);
      const o = outs(sim(g, v, st).a); if (o.some((b, i) => b !== want[i])) wrong++; total++;
    });
  }
  return { pass: wrong === 0, wrong, total };
}
function line(raw, n) {
  const m = raw.match(/[?&]c=([a-z]+)\.([0-9a-f]*)/i);
  const at = raw.search(/https?:\/\/|\S*[?&]c=/i);                  // where the link starts; anything before it is the name
  const nm = (at > 0 ? raw.slice(0, at) : m ? '' : raw.split(':')[0]).replace(/[:\-–—,\s]+$/, '').trim().slice(0, 60) || `Student ${n}`;
  if (!m) return { name: nm, err: 'Not a ChipSchool answer link' };
  const lv = byId[m[1].toLowerCase()]; if (!lv) return { name: nm, err: 'Unknown level' };
  const g = parse(m[2].toLowerCase(), lv); if (!g) return { name: nm, level: lv, err: 'The circuit in the link is broken' };
  return { name: nm, level: lv, gates: g.length, ...grade(g, lv) };
}
let rows = [];
const mark = $('mark'), out = $('markOut');
mark.addEventListener('submit', e => {
  e.preventDefault();
  const lines = $('markIn').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  rows = lines.map((l, i) => line(l, i + 1));
  if (!rows.length) { out.innerHTML = '<p class="small">Paste at least one answer link.</p>'; $('markStatus').textContent = 'Nothing to mark.'; return; }
  const passed = rows.filter(r => r.pass).length, fewest = rows.filter(r => r.pass && r.gates <= r.level.best).length;
  const summary = `${passed} of ${rows.length} pass` + (passed ? `, ${fewest} with the fewest gates.` : '.');
  out.innerHTML = `<p class="run__sum">${esc(summary)}</p>
  <div class="run__scroll"><table class="tt run__tt"><thead><tr><th>Student</th><th>Level</th><th>Result</th><th>Gates</th><th>Fewest</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.pass ? 'ok' : 'no'}"><td>${esc(r.name)}</td><td>${r.level ? esc(r.level.name) : '–'}</td><td>${r.err ? esc(r.err) : r.pass ? 'Pass' : `${r.wrong} of ${r.total} ${r.level.seq ? 'beats' : 'rows'} wrong`}</td><td>${r.gates ?? '–'}</td><td>${r.pass ? (r.gates <= r.level.best ? 'Yes' : `No (best ${r.level.best})`) : '–'}</td></tr>`).join('')}</tbody></table></div>
  <div class="btn-row"><button type="button" class="run__copy" id="csv">Copy as CSV</button></div>`;
  $('markStatus').textContent = summary;
  out.focus({ preventScroll: false });
  $('csv').addEventListener('click', ev => {
    const q = s => `"${String(s).replace(/"/g, '""')}"`;
    const csv = ['Student,Level,Result,Gates,Fewest', ...rows.map(r => [r.name, r.level ? r.level.name : '', r.err || (r.pass ? 'Pass' : `${r.wrong}/${r.total} wrong`), r.gates ?? '', r.pass ? (r.gates <= r.level.best ? 'Yes' : 'No') : ''].map(q).join(','))].join('\n');
    copy(csv, ev.currentTarget);
  });
});
}
}
