/* Sandbox: any of seven gates, wired by hand, evaluated live; then compiled to the NAND-only TAP-02 netlist a
   TapeOut processor stores, and the compiled netlist is checked against the circuit on every input.
   Model: inputs i0..i3, constants c0/c1, gates with stable ids (g<id>), outputs o0..o2 each fed by one source. */
{
const root = document.getElementById('sbx');
if (root) {
const $ = id => document.getElementById(id), svg = $('sbxSvg');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ARITY = { NOT: 1, AND: 2, OR: 2, NAND: 2, NOR: 2, XOR: 2, XNOR: 2 };
const FN = { NOT: (a) => 1 - a, AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 - (a ^ b) };
const NANDS = { NOT: 1, NAND: 1, AND: 2, OR: 3, NOR: 4, XOR: 4, XNOR: 5 };
const KEY = 'chipschool-sandbox';
const INK = '#f0efed', RED = '#e3241b', OFF = '#3d3d3d', BG = '#1b1b1b';

let S = { nIn: 2, nOut: 1, next: 1, gates: [], out: [null], vals: [0, 0, 0, 0] }, sel = null, drag = null, geom = { W: 0, H: 0 }, P = {};
const back = [], fwd = [];
function load() {
  let s = null;
  try { const q = new URLSearchParams(location.search).get('s'); if (q) { s = JSON.parse(decodeURIComponent(escape(atob(q.replace(/-/g, '+').replace(/_/g, '/'))))); history.replaceState(null, '', location.pathname); } } catch (e) { s = null; }
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (valid(s)) S = s; else starter();
  S.next = Math.max(S.next | 0, 0, ...S.gates.map(g => g.id)) + (S.gates.some(g => g.id >= (S.next | 0)) ? 1 : 0);
}
function valid(s) {
  if (!s || !Array.isArray(s.gates) || !Array.isArray(s.out) || !(s.nIn >= 1 && s.nIn <= 4) || !(s.nOut >= 1 && s.nOut <= 3) || s.gates.length > 60) return false;
  const ids = new Set(s.gates.map(g => g.id)), ok = r => r == null || /^i[0-3]$/.test(r) || /^c[01]$/.test(r) || (/^g\d+$/.test(r) && ids.has(+r.slice(1)));
  return s.gates.every(g => ARITY[g.t] && Number.isInteger(g.id) && ok(g.a) && ok(g.b) && isFinite(g.x) && isFinite(g.y)) && s.out.every(ok);
}
function starter() { // a half adder in friendly gates, to show the idea at once
  S = { nIn: 2, nOut: 2, next: 3, vals: [1, 0, 0, 0], gates: [{ id: 1, t: 'XOR', a: 'i0', b: 'i1', x: .45, y: .32 }, { id: 2, t: 'AND', a: 'i0', b: 'i1', x: .45, y: .68 }], out: ['g1', 'g2'] };
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const snap = () => { back.push(JSON.stringify(S)); if (back.length > 100) back.shift(); fwd.length = 0; };
const say = t => { $('sbxSay').textContent = t; };
const gById = id => S.gates.find(g => g.id === id);
const outName = k => ['Y', 'Z', 'W'][k], inName = i => 'ABCD'[i];
const srcName = r => r == null ? 'nothing' : r[0] === 'i' ? inName(+r[1]) : r[0] === 'c' ? r[1] : `${gById(+r.slice(1)).t} g${r.slice(1)}`;

/* ---- evaluate: every gate's value for the current inputs; a loop is reported, not hung on ---- */
function evaluate(vals) {
  const memo = {}, state = {};
  const val = r => { if (r == null) return 0; if (r[0] === 'i') return vals[+r[1]] | 0; if (r[0] === 'c') return +r[1];
    const id = +r.slice(1); if (memo[id] != null) return memo[id]; if (state[id]) throw new Error('loop');
    state[id] = 1; const g = gById(id); const v = ARITY[g.t] === 1 ? FN[g.t](val(g.a)) : FN[g.t](val(g.a), val(g.b)); memo[id] = v; return v; };
  S.gates.forEach(g => val('g' + g.id));
  return { g: memo, out: S.out.map(val) };
}

/* ---- compile to NAND: each gate becomes its NAND recipe; the outputs end up as the last gates ---- */
function compile() {
  const b = 2 + S.nIn, nand = [], at = {};
  const sig = r => r == null ? 0 : r[0] === 'i' ? 2 + +r[1] : r[0] === 'c' ? +r[1] : emit(+r.slice(1));
  const N = (x, y) => { nand.push([x, y]); return b + nand.length - 1; };
  function emit(id) {
    if (at[id] != null) return at[id];
    const g = gById(id), x = sig(g.a), y = ARITY[g.t] === 2 ? sig(g.b) : x; let o;
    switch (g.t) {
      case 'NAND': o = N(x, y); break;
      case 'NOT': o = N(x, x); break;
      case 'AND': { const t = N(x, y); o = N(t, t); break; }
      case 'OR': o = N(N(x, x), N(y, y)); break;
      case 'NOR': { const t = N(N(x, x), N(y, y)); o = N(t, t); break; }
      case 'XOR': { const t = N(x, y); o = N(N(x, t), N(y, t)); break; }
      case 'XNOR': { const t = N(x, y), u = N(N(x, t), N(y, t)); o = N(u, u); break; }
    }
    return at[id] = o;
  }
  const drv = S.out.map(sig);
  // put each output's gate last; a gate something else reads, or two outputs share, gets a copy at the end instead
  const reads = s => nand.some(([x, y]) => x === s || y === s), extra = [];
  const order = nand.map((_, k) => k), last = [];
  drv.forEach((s, k) => {
    const dup = drv.indexOf(s) !== k;
    if (s >= b && !reads(s) && !dup && !last.includes(s - b)) last.push(s - b);
    else if (s >= b) { nand.push([...nand[s - b]]); last.push(nand.length - 1); }
    else { nand.push([s, s]); const inv = b + nand.length - 1; nand.push([inv, inv]); last.push(nand.length - 1); }
  });
  const body = order.filter(k => !last.includes(k)).concat(nand.slice(order.length).map((_, q) => order.length + q).filter(k => !last.includes(k)));
  const fin = [...body, ...last], pos = {}; fin.forEach((old, k) => pos[old] = k);
  const map = s => s < b ? s : b + pos[s - b];
  const gates = fin.map(old => nand[old].map(map));
  const bytes = []; const w = v => bytes.push(v >> 16 & 255, v >> 8 & 255, v & 255);
  gates.forEach(([x, y]) => { bytes.push(0); w(x); w(y); });
  return { gates, bytes, used: Object.keys(at).length };
}
function simNand(gates, vals) { const a = [0, 1, ...vals.slice(0, S.nIn)]; gates.forEach(([x, y]) => a.push(1 - (a[x] & a[y]))); return a.slice(a.length - S.nOut); }

/* ---- drawing ---- */
function layout(W, H) {
  P = {}; for (let i = 0; i < S.nIn; i++) P['i' + i] = { x: 56, y: H * (i + 1) / (S.nIn + 1) };
  P.c1 = { x: 56, y: 18 }; P.c0 = { x: 56, y: H - 50 };   // clear of the status line
  for (let k = 0; k < S.nOut; k++) P['o' + k] = { x: W - 56, y: H * (k + 1) / (S.nOut + 1) };
  S.gates.forEach(g => { P['g' + g.id] = { x: Math.max(90, Math.min(W - 130, g.x * W)), y: Math.max(30, Math.min(H - 30, g.y * H)) }; });
}
const outPt = r => { const p = P[r]; return r[0] === 'g' ? { x: p.x + 30, y: p.y } : { x: p.x + 12, y: p.y }; };
const inPt = (id, q) => { const g = gById(id), p = P['g' + id]; return ARITY[g.t] === 1 ? { x: p.x - 26, y: p.y } : { x: p.x - 26, y: p.y + (q === 'b' ? 9 : -9) }; };
const curve = (a, c) => { const m = (a.x + c.x) / 2; return `M${a.x} ${a.y}C${m} ${a.y} ${m} ${c.y} ${c.x} ${c.y}`; };
function symbol(t, x, y, stroke, w) {
  const bubble = (cx) => `<circle cx="${cx}" cy="${y}" r="3.5" fill="${BG}" stroke="${stroke}" stroke-width="${w}"/>`;
  const andBody = `<path d="M${x - 22} ${y - 18}h16a18 18 0 0 1 0 36h-16z" fill="${BG}" stroke="${stroke}" stroke-width="${w}"/>`;
  const orBody = `<path d="M${x - 24} ${y - 18}q10 18 0 36q24 0 40 -18q-16 -18 -40 -18z" fill="${BG}" stroke="${stroke}" stroke-width="${w}"/>`;
  switch (t) {
    case 'AND': return andBody + `<path d="M${x + 12} ${y}h18" stroke="${stroke}" stroke-width="${w}"/>`;
    case 'NAND': return andBody + bubble(x + 16) + `<path d="M${x + 20} ${y}h10" stroke="${stroke}" stroke-width="${w}"/>`;
    case 'OR': return orBody + `<path d="M${x + 16} ${y}h14" stroke="${stroke}" stroke-width="${w}"/>`;
    case 'NOR': return orBody + bubble(x + 20) + `<path d="M${x + 24} ${y}h6" stroke="${stroke}" stroke-width="${w}"/>`;
    case 'XOR': return orBody + `<path d="M${x - 30} ${y - 18}q10 18 0 36" fill="none" stroke="${stroke}" stroke-width="${w}"/><path d="M${x + 16} ${y}h14" stroke="${stroke}" stroke-width="${w}"/>`;
    case 'XNOR': return orBody + `<path d="M${x - 30} ${y - 18}q10 18 0 36" fill="none" stroke="${stroke}" stroke-width="${w}"/>` + bubble(x + 20) + `<path d="M${x + 24} ${y}h6" stroke="${stroke}" stroke-width="${w}"/>`;
    case 'NOT': return `<path d="M${x - 22} ${y - 15}l32 15l-32 15z" fill="${BG}" stroke="${stroke}" stroke-width="${w}"/>` + bubble(x + 14) + `<path d="M${x + 18} ${y}h12" stroke="${stroke}" stroke-width="${w}"/>`;
  }
}
let EV = null;
function draw() {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return; geom = { W, H }; layout(W, H);
  let ev; try { ev = evaluate(S.vals); EV = ev; } catch (e) { ev = null; EV = null; }
  const v = r => !ev || r == null ? 0 : r[0] === 'i' ? S.vals[+r[1]] : r[0] === 'c' ? +r[1] : ev.g[+r.slice(1)] | 0;
  const col = r => v(r) ? RED : OFF;
  let wires = '', hit = '', parts = `<defs><pattern id="sdots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#2a2a2a"/></pattern></defs><rect class="bg" width="${W}" height="${H}" fill="url(#sdots)"/>`;
  S.gates.forEach(g => ['a', ARITY[g.t] === 2 ? 'b' : null].forEach(q => { if (!q || g[q] == null || !P[g[q]]) return;
    const d = curve(outPt(g[q]), inPt(g.id, q)), on = sel && sel.w && sel.id === g.id && sel.q === q;
    wires += `<path class="${v(g[q]) ? 'w1' : 'w0'}" d="${d}" fill="none" stroke="${on ? '#ff6a5f' : col(g[q])}" stroke-width="${v(g[q]) ? 2.4 : 1.4}"/>`;
    hit += `<path class="wire-hit" data-id="${g.id}" data-q="${q}" d="${d}" fill="none" stroke="transparent" stroke-width="12"/>`; }));
  S.out.forEach((r, k) => { if (r && P[r]) wires += `<path d="${curve(outPt(r), { x: P['o' + k].x - 12, y: P['o' + k].y })}" fill="none" stroke="${col(r)}" stroke-width="2.4"/>`; });
  S.gates.forEach(g => { const p = P['g' + g.id], on = sel && !sel.w && sel.id === g.id, stroke = on ? '#ff6a5f' : INK;
    parts += `<g class="gate${on ? ' is-sel' : ''}" data-id="${g.id}">${symbol(g.t, p.x, p.y, stroke, on ? 2 : 1.4)}<text x="${p.x - 4}" y="${p.y - 25}" font-size="10" letter-spacing=".08em" font-family="Montserrat, sans-serif" text-anchor="middle" fill="#8f8d88">${g.t}</text></g>`;
    (ARITY[g.t] === 2 ? ['a', 'b'] : ['a']).forEach(q => { const ip = inPt(g.id, q); parts += `<circle class="port in" data-id="${g.id}" data-q="${q}" cx="${ip.x}" cy="${ip.y}" r="5"/>`; });
    const op = outPt('g' + g.id); parts += `<circle class="port out" data-r="g${g.id}" cx="${op.x}" cy="${op.y}" r="5"/>`; });
  for (let i = 0; i < S.nIn; i++) { const p = P['i' + i], on = S.vals[i];
    parts += `<g class="src sw" data-i="${i}"><rect x="${p.x - 34}" y="${p.y - 13}" width="38" height="26" rx="13" fill="${on ? RED : BG}" stroke="${INK}" stroke-width="1"/><circle cx="${on ? p.x - 8 : p.x - 21}" cy="${p.y}" r="9" fill="${INK}"/><text x="${p.x - 44}" y="${p.y + 6}" font-size="17" font-family="Bodoni Moda, serif" text-anchor="end" fill="${INK}">${inName(i)}</text><circle class="port out" data-r="i${i}" cx="${p.x + 12}" cy="${p.y}" r="5"/></g>`; }
  [1, 0].forEach(c => { const p = P['c' + c]; parts += `<g class="src"><rect x="${p.x - 7}" y="${p.y - 7}" width="14" height="14" fill="${c ? RED : BG}" stroke="${INK}" stroke-width="1"/><text x="${p.x - 14}" y="${p.y + 4}" font-size="11" font-family="JetBrains Mono, monospace" text-anchor="end" fill="#8f8d88">${c}</text><circle class="port out" data-r="c${c}" cx="${p.x + 12}" cy="${p.y}" r="5"/></g>`; });
  for (let k = 0; k < S.nOut; k++) { const p = P['o' + k], on = ev && ev.out[k];
    parts += `<g class="lamp" data-o="${k}"><circle class="port lamp-in" data-o="${k}" cx="${p.x - 12}" cy="${p.y}" r="5"/>${on ? `<circle cx="${p.x + 4}" cy="${p.y}" r="20" fill="${RED}" opacity=".2"/>` : ''}<circle cx="${p.x + 4}" cy="${p.y}" r="11" fill="${on ? RED : BG}" stroke="${on ? RED : INK}" stroke-width="1.4"/><text x="${p.x + 22}" y="${p.y + 6}" font-size="17" font-family="Bodoni Moda, serif" fill="${INK}">${outName(k)}</text></g>`; }
  svg.innerHTML = wires + hit + parts + '<path id="sbxTmp" fill="none" stroke="#ff6a5f" stroke-width="1.6" stroke-dasharray="4 4" d=""/>';
}

/* ---- the panels: truth table, NAND compile and its check ---- */
function panels() {
  const n = S.nIn, rows = [];
  let loop = false;
  for (let x = 0; x < 1 << n; x++) { const vals = Array.from({ length: n }, (_, i) => (x >> (n - 1 - i)) & 1); try { rows.push({ vals, out: evaluate(vals).out }); } catch (e) { loop = true; break; } }
  if (loop) { $('sbxTT').innerHTML = '<p class="sbx-warn">There is a loop: a gate reads its own result. Combinational gates cannot settle in a loop; remove one wire.</p>'; $('sbxNand').innerHTML = ''; return; }
  const cur = S.vals.slice(0, n).join('');
  $('sbxTT').innerHTML = `<table class="sbx-tt"><thead><tr>${Array.from({ length: n }, (_, i) => `<th>${inName(i)}</th>`).join('')}${S.out.map((_, k) => `<th>${outName(k)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr data-v="${r.vals.join('')}" class="${r.vals.join('') === cur ? 'cur' : ''}">${r.vals.map(b => `<td class="${b ? 'one' : ''}">${b}</td>`).join('')}${r.out.map(b => `<td class="o ${b ? 'one' : ''}">${b}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const missing = S.out.map((r, k) => r == null ? outName(k) : null).filter(Boolean);
  const c = compile(), ok = rows.every(r => simNand(c.gates, r.vals).every((b, k) => b === r.out[k]));
  const unused = S.gates.length - c.used, hex = c.bytes.map(x => x.toString(16).padStart(2, '0')).join('');
  const by = {}; S.gates.forEach(g => { by[g.t] = (by[g.t] || 0) + 1; });
  $('sbxNand').innerHTML = `<p class="sbx-n"><b>${c.gates.length}</b> NAND${c.gates.length === 1 ? '' : 's'} on TapeOut</p>
    <p class="sbx-break">${Object.entries(by).map(([t, k]) => `${k} × ${t} (${NANDS[t]} NAND${NANDS[t] > 1 ? 's' : ''} each)`).join(' · ') || 'No gates yet'}</p>
    ${missing.length ? `<p class="sbx-warn">${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} not connected, so ${missing.length > 1 ? 'they read' : 'it reads'} 0.</p>` : ''}
    ${unused > 0 ? `<p class="sbx-warn">${unused} gate${unused > 1 ? 's do' : ' does'} not reach an output and ${unused > 1 ? 'are' : 'is'} left out of the netlist.</p>` : ''}
    <p class="sbx-check ${ok ? 'is-ok' : 'is-bad'}">${ok ? `Compiled and checked: the NAND netlist matches your circuit on all ${rows.length} inputs.` : 'The compiled netlist does not match. Please report this circuit.'}</p>
    <p class="sbx-hex">${c.bytes.length} bytes · TAP-02<br><code>0x${hex || '–'}</code></p>
    ${c.gates.length ? `<a class="link" href="decode.html#hex=${hex}&amp;in=${n}&amp;out=${S.nOut}">Open the netlist in the Decoder</a>` : ''}`;
}
function render() { draw(); panels(); save(); $('sbxIn').textContent = S.nIn; $('sbxOut').textContent = S.nOut; }

/* ---- editing ---- */
function addGate(t, x, y) { snap(); const id = S.next++; const g = { id, t, a: 'i0', b: S.nIn > 1 ? 'i1' : 'i0', x: x ?? .3 + (S.gates.length % 5) * .1, y: y ?? .2 + (S.gates.length % 4) * .18 }; if (ARITY[t] === 1) delete g.b; S.gates.push(g); sel = { id }; render(); say(`Added ${t}. Drag from its right side to wire it on.`); }
function removeGate(id) { snap(); S.gates = S.gates.filter(g => g.id !== id); const r = 'g' + id; S.gates.forEach(g => { if (g.a === r) g.a = null; if (g.b === r) g.b = null; }); S.out = S.out.map(o => o === r ? null : o); sel = null; render(); say('Removed. Anything it fed now reads nothing (0).'); }
function wouldLoop(src, id) { if (src == null || src[0] !== 'g') return false; const seen = new Set(), walk = r => { if (r == null || r[0] !== 'g') return false; const j = +r.slice(1); if (j === id) return true; if (seen.has(j)) return false; seen.add(j); const g = gById(j); return walk(g.a) || (ARITY[g.t] === 2 && walk(g.b)); }; return walk(src); }
function connect(src, id, q) { if (wouldLoop(src, id)) return say('That would make a loop: the gate would read its own result. In the Sandbox every circuit runs left to right.'); snap(); gById(id)[q] = src; render(); say(`${gById(id).t} g${id} now reads ${srcName(src)}.`); }
function setOut(src, k) { snap(); S.out[k] = src; render(); say(`${outName(k)} now shows ${srcName(src)}.`); }

const pt = e => { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
svg.addEventListener('pointerdown', e => { if (e.button > 0) return; const t = e.target, p = pt(e);
  const port = t.closest('.port'), gate = t.closest('.gate'), sw = t.closest('.sw'), wire = t.closest('.wire-hit');
  if (port && port.dataset.r) drag = { k: 'wire', from: port.dataset.r, x0: p.x, y0: p.y };
  else if (port && port.classList.contains('lamp-in')) drag = { k: 'back-out', o: +port.dataset.o, x0: p.x, y0: p.y };
  else if (port) drag = { k: 'back', id: +port.dataset.id, q: port.dataset.q, x0: p.x, y0: p.y };
  else if (sw) drag = { k: 'flip', i: +sw.dataset.i, x0: p.x, y0: p.y, from: 'i' + sw.dataset.i };
  else if (gate) { const id = +gate.dataset.id, gp = P['g' + id]; drag = { k: 'move', id, dx: p.x - gp.x, dy: p.y - gp.y, x0: p.x, y0: p.y }; }
  else if (wire) { sel = { w: 1, id: +wire.dataset.id, q: wire.dataset.q }; draw(); say('Wire selected. Press Delete to remove it.'); return; }
  else { if (sel) { sel = null; draw(); } return; }
  svg.setPointerCapture(e.pointerId); e.preventDefault(); root.focus({ preventScroll: true }); });
svg.addEventListener('pointermove', e => { if (!drag) return; const p = pt(e); if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 4) drag.moved = true; if (!drag.moved) return;
  if (drag.k === 'move') { if (!drag.snapped) { snap(); drag.snapped = true; } const g = gById(drag.id); g.x = Math.max(.08, Math.min(.88, (p.x - drag.dx) / geom.W)); g.y = Math.max(.06, Math.min(.94, (p.y - drag.dy) / geom.H)); draw(); return; }
  const tmp = $('sbxTmp'); if (!tmp) return;
  if (drag.k === 'wire' || drag.k === 'flip') tmp.setAttribute('d', curve(outPt(drag.from), p));
  else if (drag.k === 'back') tmp.setAttribute('d', curve(p, inPt(drag.id, drag.q)));
  else tmp.setAttribute('d', curve(p, { x: P['o' + drag.o].x - 12, y: P['o' + drag.o].y })); });
svg.addEventListener('pointerup', e => { const d = drag; drag = null; const tmp = $('sbxTmp'); if (tmp) tmp.setAttribute('d', ''); if (!d) return;
  if (!d.moved) { if (d.k === 'flip') { S.vals[d.i] ^= 1; render(); say(`${inName(d.i)} is ${S.vals[d.i]}.`); } else if (d.k === 'move') { sel = sel && !sel.w && sel.id === d.id ? null : { id: d.id }; draw(); } return; }
  if (d.k === 'move') { render(); return; }
  const t = document.elementFromPoint(e.clientX, e.clientY), port = t && t.closest('.port');
  if (d.k === 'wire' || d.k === 'flip') { if (port && port.dataset.id) return connect(d.from, +port.dataset.id, port.dataset.q); if (port && port.classList.contains('lamp-in')) return setOut(d.from, +port.dataset.o); return say('Drop the wire on a gate\'s input (its left side) or on an output lamp.'); }
  const src = port && port.dataset.r; if (!src) return say('Drop it on a source: a switch, a constant or a gate\'s right side.');
  if (d.k === 'back') return connect(src, d.id, d.q);
  return setOut(src, d.o); });
svg.addEventListener('pointercancel', () => { drag = null; });

document.querySelectorAll('[data-add]').forEach(btn => {
  btn.addEventListener('click', () => addGate(btn.dataset.add));
  btn.addEventListener('pointerdown', e => { if (e.button > 0) return; const t = btn.dataset.add, x0 = e.clientX, y0 = e.clientY; let ghost = null, moved = false;
    const mv = ev => { if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { moved = true; ghost = document.createElement('div'); ghost.className = 'lab-ghost'; ghost.textContent = t; document.body.append(ghost); } if (ghost) ghost.style.transform = `translate3d(${ev.clientX - 24}px,${ev.clientY - 16}px,0)`; };
    const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (ghost) ghost.remove(); if (!moved) return; const r = svg.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return; addGate(t, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); });
});
$('sbxTT').addEventListener('click', e => { const r = e.target.closest('[data-v]'); if (!r) return; r.dataset.v.split('').forEach((b, i) => S.vals[i] = +b); render(); });
const step = (k, d) => { snap(); if (k === 'in') { S.nIn = Math.max(1, Math.min(4, S.nIn + d)); const lim = 'i' + S.nIn; S.gates.forEach(g => { if (g.a && g.a[0] === 'i' && g.a >= lim) g.a = null; if (g.b && g.b[0] === 'i' && g.b >= lim) g.b = null; }); S.out = S.out.map(o => o && o[0] === 'i' && o >= lim ? null : o); }
  else { S.nOut = Math.max(1, Math.min(3, S.nOut + d)); S.out = Array.from({ length: S.nOut }, (_, k) => S.out[k] ?? null); } render(); };
$('sbxInMinus').onclick = () => step('in', -1); $('sbxInPlus').onclick = () => step('in', 1);
$('sbxOutMinus').onclick = () => step('out', -1); $('sbxOutPlus').onclick = () => step('out', 1);
$('sbxUndo').onclick = () => { if (!back.length) return say('Nothing to undo.'); fwd.push(JSON.stringify(S)); S = JSON.parse(back.pop()); sel = null; render(); say('Undone.'); };
$('sbxRedo').onclick = () => { if (!fwd.length) return say('Nothing to redo.'); back.push(JSON.stringify(S)); S = JSON.parse(fwd.pop()); sel = null; render(); say('Redone.'); };
$('sbxClear').onclick = () => { if (!S.gates.length) return; snap(); S.gates = []; S.out = S.out.map(() => null); sel = null; render(); say('Cleared. Undo brings it back.'); };
$('sbxShare').onclick = async () => { const s = btoa(unescape(encodeURIComponent(JSON.stringify(S)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); const u = location.origin + location.pathname + '?s=' + s;
  try { await navigator.clipboard.writeText(u); say('Link copied: it carries this whole circuit.'); } catch (e) { say('Copy this link: ' + u); } };
root.addEventListener('keydown', e => { if (e.target.closest('input,select,textarea')) return; const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); $('sbxUndo').click(); } else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); $('sbxRedo').click(); }
  else if ((k === 'delete' || k === 'backspace') && sel) { e.preventDefault(); if (sel.w) { snap(); gById(sel.id)[sel.q] = null; sel = null; render(); say('Wire removed.'); } else removeGate(sel.id); } });
new ResizeObserver(() => draw()).observe(svg);
load(); render();
window.ChipSandbox = { get state() { return JSON.parse(JSON.stringify(S)); }, set(s) { if (valid(s)) { S = s; render(); return true; } return false; }, compile, evaluate };
}
}
