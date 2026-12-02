/* Verify: ask X Layer for a circuit's outputs on every input and compare them with a level's truth table.
   Reads go to the wallet's provider when one is present, else to the public X Layer node. */
{
const LV = {
  not: { ins: ['A'], outs: ['Y'], f: v => [1 - v[0]] },
  and: { ins: ['A', 'B'], outs: ['Y'], f: v => [v[0] & v[1]] },
  or: { ins: ['A', 'B'], outs: ['Y'], f: v => [v[0] | v[1]] },
  xor: { ins: ['A', 'B'], outs: ['Y'], f: v => [v[0] ^ v[1]] },
  half: { ins: ['A', 'B'], outs: ['Sum', 'Carry'], f: v => [v[0] ^ v[1], v[0] & v[1]] },
  mux: { ins: ['S', 'A', 'B'], outs: ['Y'], f: v => [v[0] ? v[2] : v[1]] },
  full: { ins: ['A', 'B', 'Cin'], outs: ['Sum', 'Cout'], f: v => { const s = v[0] + v[1] + v[2]; return [s & 1, s >> 1]; } },
};
const RPC = 'https://rpc.xlayer.tech';
const form = document.getElementById('vform'), out = document.getElementById('result');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = h => h.replace(/^0x/, '').padStart(64, '0'), num = n => pad(BigInt(n).toString(16));
const hx = b => b.map(x => x.toString(16).padStart(2, '0')).join('');
const dynBytes = b => { const h = hx(b); return num(b.length) + h.padEnd(Math.ceil(h.length / 64) * 64, '0'); };
const packBits = v => { const o = new Array(Math.ceil(v.length / 8)).fill(0); v.forEach((b, i) => { if (b) o[i >> 3] |= 1 << (i & 7); }); return o; };
const decBytes = h => { h = h.slice(2); const off = parseInt(h.slice(0, 64), 16) * 2, len = parseInt(h.slice(off, off + 64), 16); const d = h.slice(off + 64, off + 64 + len * 2); const o = []; for (let i = 0; i < d.length; i += 2) o.push(parseInt(d.slice(i, i + 2), 16)); return o; };
async function call(to, data) {
  if (window.ethereum) return window.ethereum.request({ method: 'eth_call', params: [{ to, data }, 'latest'] });
  const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
}
const showErr = (id, on) => { const f = document.getElementById(id), e = document.getElementById(id + '-err'); e.hidden = !on; f.setAttribute('aria-invalid', on ? 'true' : 'false'); };
{ const q = new URLSearchParams(location.search);
  if (q.get('cpu')) form.cpu.value = q.get('cpu'); if (q.get('id')) form.cid.value = q.get('id');
  if (q.get('lvl') && LV[q.get('lvl')]) form.lvl.value = q.get('lvl');
  if (q.get('cpu') && q.get('id')) setTimeout(() => form.requestSubmit(), 0); }
document.querySelectorAll('[data-ex-cpu]').forEach(b => b.addEventListener('click', () => {
  form.cpu.value = b.dataset.exCpu; form.cid.value = b.dataset.exId; form.lvl.value = b.dataset.exLvl;
  form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  form.requestSubmit();
}));
form.addEventListener('submit', async e => {
  e.preventDefault();
  const cpu = form.cpu.value.trim(), cid = form.cid.value.trim(), lv = LV[form.lvl.value];
  const badCpu = !/^0x[0-9a-fA-F]{40}$/.test(cpu), badId = !/^\d+$/.test(cid);
  showErr('cpu', badCpu); showErr('cid', badId);
  if (badCpu) return form.cpu.focus(); if (badId) return form.cid.focus();
  out.innerHTML = '<p class="verdict">Asking X Layer…</p>';
  const n = lv.ins.length, rows = []; let bad = 0;
  try {
    for (let x = 0; x < 1 << n; x++) {
      const v = lv.ins.map((_, i) => (x >> (n - 1 - i)) & 1);
      const res = decBytes(await call(cpu, '0x934d06ea' + num(cid) + num(64) + dynBytes(packBits(v))));
      const got = lv.outs.map((_, i) => ((res[i >> 3] ?? 0) >> (i & 7)) & 1), want = lv.f(v);
      const ok = got.every((g, i) => g === want[i]); if (!ok) bad++;
      rows.push({ v, got, want, ok });
    }
  } catch (err) {
    const m = String(err && err.message || err);
    out.innerHTML = `<p class="verdict">The check could not reach that circuit.</p><p class="small">${/fetch|network|Failed/i.test(m) ? 'This page could not reach X Layer from here. Open ChipSchool from its own address, or in a browser with a wallet, and try again.' : 'X Layer answered: ' + esc(m) + '. Check the processor address and that the circuit ID exists on it.'}</p>`;
    return;
  }
  const head = [...lv.ins, ...lv.outs.map(o => o + ' on chain'), 'Want'];
  out.innerHTML = `<p class="verdict">${bad ? `Circuit ${esc(cid)} disagrees on ${bad} of ${rows.length} inputs.` : `Circuit ${esc(cid)} matches all ${rows.length} inputs.`}</p>
  <table class="tt"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.v.map(b => `<td class="${b ? 'one' : ''}">${b}</td>`).join('')}${r.got.map(b => `<td class="${r.ok ? (b ? 'one' : '') : ''}" style="${r.ok ? '' : 'text-decoration:underline'}">${b}</td>`).join('')}<td>${r.want.join('')}</td></tr>`).join('')}</tbody></table>`;
});
}
