/* TAP-02 decoder: hex in; bytes, gates, a drawn schematic and the truth table out.
   The link keeps the circuit (#hex=…&in=…&out=…), so a decoded circuit can be shared. */
{
const form = document.getElementById('dform');
if (form) {
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.anime;
  const PRE = {
    not: { n: 'NOT', i: ['A'], g: [[0, 2, 2]] },
    and: { n: 'AND', i: ['A', 'B'], g: [[0, 2, 3], [0, 4, 4]] },
    or: { n: 'OR', i: ['A', 'B'], g: [[0, 2, 2], [0, 3, 3], [0, 4, 5]] },
    xor: { n: 'XOR', i: ['A', 'B'], g: [[0, 2, 3], [0, 2, 4], [0, 3, 4], [0, 5, 6]] },
    half: { n: 'Half adder', i: ['A', 'B'], o: 2, g: [[0, 2, 3], [0, 2, 4], [0, 3, 4], [0, 5, 6], [0, 4, 4]] },
    mux: { n: 'Multiplexer', i: ['S', 'A', 'B'], g: [[0, 2, 2], [0, 3, 5], [0, 4, 2], [0, 6, 7]] },
    full: { n: 'Full adder', i: ['A', 'B', 'Cin'], o: 2, g: [[0, 2, 3], [0, 2, 5], [0, 3, 5], [0, 6, 7], [0, 8, 4], [0, 8, 9], [0, 4, 9], [0, 10, 11], [0, 9, 5]] },
    mem: { n: '1-bit memory', i: ['D'], g: [[1, 2]] },
  };
  const h3 = v => v.toString(16).padStart(6, '0');
  const enc = g => g.map(([op, a, b]) => op ? '01 ' + h3(a) : '00 ' + h3(a) + ' ' + h3(b)).join('\n');

  const parse = (hex, nIn, nOut) => {
    const clean = hex.replace(/0x/gi, '').replace(/[\s,_:]/g, '');
    if (!clean) return { err: 'Paste some TAP-02 bytes first, like 00 000002 000003.' };
    if (/[^0-9a-f]/i.test(clean)) return { err: 'Only hex digits (0–9, a–f) belong in a netlist. Remove the other characters.' };
    if (clean.length % 2) return { err: 'The hex has an odd number of digits, so the last byte is cut in half.' };
    const b = clean.match(/../g).map(x => parseInt(x, 16)); const gates = []; let k = 0;
    const total = 2 + nIn;
    while (k < b.length) {
      const op = b[k];
      if (op === 0) { if (k + 7 > b.length) return { err: `Byte ${k}: a NAND needs 7 bytes, and only ${b.length - k} are left.`, b };
        gates.push({ op: 'NAND', a: (b[k + 1] << 16) | (b[k + 2] << 8) | b[k + 3], b: (b[k + 4] << 16) | (b[k + 5] << 8) | b[k + 6], at: k, len: 7 }); k += 7; }
      else if (op === 1) { if (k + 4 > b.length) return { err: `Byte ${k}: a LATCH needs 4 bytes, and only ${b.length - k} are left.`, b };
        gates.push({ op: 'LATCH', a: (b[k + 1] << 16) | (b[k + 2] << 8) | b[k + 3], at: k, len: 4 }); k += 4; }
      else return { err: `Byte ${k} is ${op.toString(16).padStart(2, '0')}. A gate starts with 00 (NAND) or 01 (LATCH).`, b };
    }
    const N = total + gates.length;
    for (let i = 0; i < gates.length; i++) { const g = gates[i], me = total + i;
      for (const s of g.op === 'NAND' ? [g.a, g.b] : [g.a]) {
        if (s >= N) return { err: `Gate g${i + 1} reads signal ${s}, but the circuit has only ${N} signals (0 to ${N - 1}).`, b };
        if (g.op === 'NAND' && s >= me) return { err: `Gate g${i + 1} reads signal ${s}, which comes after it. A NAND can only read earlier signals; use a LATCH to loop back.`, b };
      } }
    if (nOut > gates.length) return { err: `The circuit has ${gates.length} gate${gates.length === 1 ? '' : 's'}, so it cannot have ${nOut} outputs.`, b };
    return { b, gates, nIn, nOut, total };
  };

  const names = (nIn, ins) => i => i === 0 ? '0' : i === 1 ? '1' : i < 2 + nIn ? (ins[i - 2] || 'in' + (i - 1)) : 'g' + (i - 1 - nIn);
  const sim = (c, v) => { const a = [0, 1, ...v]; for (const g of c.gates) a.push(g.op === 'NAND' ? 1 - (a[g.a] & a[g.b]) : 0); return a; };

  const render = (c, ins) => {
    const nm = names(c.nIn, ins), first = c.gates.length - c.nOut;
    // 1. the bytes, grouped per gate
    $('dbytes').innerHTML = c.gates.map((g, i) => {
      const bytes = c.b.slice(g.at, g.at + g.len).map((x, j) => `<span class="${j ? '' : 'op'}">${x.toString(16).padStart(2, '0')}</span>`).join('');
      return `<div class="dgate${i >= first ? ' is-out' : ''}"><i>g${i + 1}${i >= first ? ' · out' : ''}</i><div>${bytes}</div></div>`; }).join('');
    // 2. the gates in words
    $('dlist').innerHTML = `<thead><tr><th>Gate</th><th>Part</th><th>Reads</th><th>Bytes</th></tr></thead><tbody>` + c.gates.map((g, i) =>
      `<tr${i >= first ? ' class="is-out"' : ''}><td>g${i + 1}</td><td>${g.op}</td><td>${g.op === 'NAND' ? nm(g.a) + ', ' + nm(g.b) : nm(g.a) + ' (last beat)'}</td><td>${g.at}–${g.at + g.len - 1}</td></tr>`).join('') + '</tbody>';
    // 3. counts
    const nn = c.gates.filter(g => g.op === 'NAND').length, nl = c.gates.length - nn;
    $('dstats').innerHTML = `<div><b>${c.b.length}</b><span>bytes</span></div><div><b>${nn}</b><span>NAND</span></div><div><b>${nl}</b><span>LATCH</span></div><div><b>${c.gates.length}</b><span>transistor tokens to mint</span></div>`;
    // 4. truth table
    const tt = $('dtt');
    if (nl) tt.innerHTML = '<p class="small">This circuit holds state in a LATCH, so its outputs depend on earlier beats. It runs with step() on X Layer rather than one eval().</p>';
    else if (c.nIn > 6) tt.innerHTML = '<p class="small">More than six inputs: the table would have over 64 rows, so it is left out.</p>';
    else { const rows = []; for (let x = 0; x < 1 << c.nIn; x++) { const v = Array.from({ length: c.nIn }, (_, i) => (x >> (c.nIn - 1 - i)) & 1); const a = sim(c, v); rows.push({ v, o: a.slice(a.length - c.nOut) }); }
      const on = Array.from({ length: c.nOut }, (_, i) => 'out' + (i + 1));
      tt.innerHTML = `<table class="tt"><thead><tr>${Array.from({ length: c.nIn }, (_, i) => `<th>${nm(2 + i)}</th>`).join('')}${on.map(o => `<th class="o">${o}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.v.map(x => `<td>${x}</td>`).join('')}${r.o.map(x => `<td class="o${x ? ' one' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
    // 5. schematic: columns by depth, wires as curves
    drawSch(c, nm, first);
    window.__bytes = c.b; document.dispatchEvent(new CustomEvent('decode:bytes', { detail: c.b }));
    if (!still) {
      anime({ targets: '#dbytes span', opacity: [0, 1], translateY: [10, 0], rotateX: [-80, 0], delay: anime.stagger(14), duration: 520, easing: 'easeOutCubic' });
      anime({ targets: '#dsch .w', strokeDashoffset: [anime.setDashoffset, 0], delay: anime.stagger(40, { start: 200 }), duration: 900, easing: 'easeInOutSine' });
      anime({ targets: '#dsch .g', opacity: [0, 1], scale: [.8, 1], delay: anime.stagger(60), duration: 500, easing: 'easeOutBack' });
      anime({ targets: '#dlist tbody tr, #dtt tbody tr', opacity: [0, 1], translateX: [-8, 0], delay: anime.stagger(30, { start: 300 }), duration: 420, easing: 'easeOutCubic' });
    }
  };

  const drawSch = (c, nm, first) => {
    const svg = $('dsch'), total = c.total, depth = [];
    for (let i = 0; i < total; i++) depth[i] = 0;
    c.gates.forEach((g, i) => { depth[total + i] = g.op === 'NAND' ? 1 + Math.max(depth[g.a], depth[g.b]) : 1 + (g.a < total + i ? depth[g.a] : 0); });
    const cols = Math.max(...depth) + 1; const byCol = Array.from({ length: cols }, () => []);
    for (let i = 2; i < total + c.gates.length; i++) byCol[depth[i]].push(i);
    const W = 1000, colW = W / (cols + .6), rowsMax = Math.max(...byCol.map(x => x.length)), H = Math.max(260, rowsMax * 86 + 60);
    const pos = {}; byCol.forEach((ids, ci) => ids.forEach((id, k) => pos[id] = { x: 60 + ci * colW, y: (H / (ids.length + 1)) * (k + 1) }));
    let wires = '', parts = '';
    const curve = (s, d, dy) => { const a = pos[s], b = pos[d]; if (!a || !b) return ''; const x1 = a.x + (s < total ? 14 : 70), y1 = a.y, x2 = b.x - 6, y2 = b.y + dy, mx = (x1 + x2) / 2;
      return `<path class="w" d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>`; };
    c.gates.forEach((g, i) => { const id = total + i; if (g.op === 'NAND') { wires += curve(g.a, id, -12) + curve(g.b, id, 12); } else wires += curve(g.a, id, 0).replace('class="w"', 'class="w w--loop"'); });
    for (let i = 2; i < total; i++) { const p = pos[i]; if (!p) continue; parts += `<g class="g"><circle cx="${p.x}" cy="${p.y}" r="12"/><text x="${p.x - 22}" y="${p.y + 5}" text-anchor="end">${nm(i)}</text></g>`; }
    c.gates.forEach((g, i) => { const p = pos[total + i], out = i >= first;
      const body = g.op === 'NAND' ? `<path d="M${p.x - 6} ${p.y - 24} h28 a24 24 0 0 1 0 48 h-28 z"/><circle cx="${p.x + 52}" cy="${p.y}" r="5"/>` : `<rect x="${p.x - 6}" y="${p.y - 24}" width="62" height="48" rx="4"/><path d="M${p.x - 6} ${p.y + 6} l8 6 l-8 6" fill="none"/>`;
      parts += `<g class="g${out ? ' out' : ''}" style="transform-origin:${p.x + 20}px ${p.y}px">${body}<text x="${p.x + 22}" y="${p.y + 4}" text-anchor="middle" class="in">g${i + 1}</text>${out ? `<text x="${p.x + 78}" y="${p.y + 5}">out${i - first + 1}</text>` : ''}</g>`; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = `<g>${wires}</g>${parts}`;
  };

  const show = (e) => { const el = $('derr'); el.textContent = e || ''; el.hidden = !e; form.querySelector('textarea').setAttribute('aria-invalid', String(!!e)); };
  const run = (push = true) => {
    const nIn = Math.max(1, Math.min(16, parseInt($('din').value) || 1)), nOut = Math.max(1, Math.min(16, parseInt($('dout').value) || 1));
    const c = parse($('dhex').value, nIn, nOut);
    if (c.err) { show(c.err); $('dout-area').classList.add('is-empty'); return; }
    show(''); $('dout-area').classList.remove('is-empty');
    const ins = ($('dhex').dataset.ins || '').split(',').filter(Boolean);
    render(c, ins.length === nIn ? ins : []);
    if (push) { try { history.replaceState(null, '', `#hex=${c.b.map(x => x.toString(16).padStart(2, '0')).join('')}&in=${nIn}&out=${nOut}`); } catch (e) {} }
  };
  const load = (k) => { const p = PRE[k]; $('dhex').value = enc(p.g); $('din').value = p.i.length; $('dout').value = p.o || 1; $('dhex').dataset.ins = p.i.join(',');
    document.querySelectorAll('[data-pre]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pre === k))); run(); };
  form.addEventListener('submit', e => { e.preventDefault(); $('dhex').dataset.ins = ''; document.querySelectorAll('[data-pre]').forEach(b => b.setAttribute('aria-pressed', 'false')); run(); });
  document.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => load(b.dataset.pre)));
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.get('hex')) { $('dhex').value = q.get('hex').match(/.{1,2}/g).join(' '); $('din').value = q.get('in') || 2; $('dout').value = q.get('out') || 1; run(false); }
  else load('xor');
}
}
