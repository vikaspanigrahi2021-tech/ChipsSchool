/* Tape-out from the lab with the student's own wallet, on X Layer (chain 196).
   Read on chain (Dec 2026):
   - CPU: transistors(), TAPEOUT_FEE() (paid in OKB as msg.value), tapeout(bytes,uint32,uint32).
     tapeout() burns one NAND (id 0) or LATCH (id 1) transistor token per gate from the caller.
   - Transistors (ERC-1155): mint(id, amount) is not payable; it pulls protocolFee + amount × mintPrice
     in the BEM token (ERC-20, read from BEM()), so the wallet approves BEM first.
   The wallet signs every step; nothing is sent without the student's click and approval. */
{
const box = document.getElementById('tape');
if (box) {
const HOME = (box.dataset.cpu || '').trim();
let CPU = HOME, cpuOk = !!HOME;
const btn = document.getElementById('tapeBtn'), msg = document.getElementById('tapeMsg');
const costEl = document.getElementById('tapeCost'), cpuIn = document.getElementById('tapeCpu');
const FACTORY = '0x1f09DAeFA827f02CBb40967cc91b259763760761', REF_CPU = '0x82a4e3c07fa0a95aaca99c2296986416dbe08f17';
const rpc = async (to, data) => { const r = await fetch('https://rpc.xlayer.tech', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] }) }); const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result; };
const CHAIN = '0xc4', EXPLORER = 'https://www.oklink.com/xlayer';
const S = { transistors: '0x6fbd1719', fee: '0xadfb2b69', tapeout: '0x7bd3ac1d', mint: '0x1b2ef1ca', mintPrice: '0x6817c76c',
  protocolFee: '0xb0e21e8a', bem: '0x65bcc02b', bal1155: '0x00fdd58e', bal20: '0x70a08231', allowance: '0xdd62ed3e', approve: '0x095ea7b3', decimals: '0x313ce567' };
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = h => h.replace(/^0x/, '').padStart(64, '0'), num = n => pad(BigInt(n).toString(16));
const hx = b => b.map(x => x.toString(16).padStart(2, '0')).join('');
const dynBytes = b => { const h = hx(b); return num(b.length) + h.padEnd(Math.ceil(h.length / 64) * 64, '0'); };
const addr = h => '0x' + h.slice(-40);
const big = h => BigInt(h && h !== '0x' ? h : 0);
const fmt = (v, d) => { const s = v.toString().padStart(d + 1, '0'); const i = s.slice(0, -d) || '0', f = s.slice(-d).replace(/0+$/, ''); return f ? i + '.' + f : i; };
const W = () => window.okxwallet || window.ethereum;  // prefer the OKX Wallet extension when several wallets are installed
const eth = (method, params = []) => W().request({ method, params });
const call = (to, data) => eth('eth_call', [{ to, data }, 'latest']);
const say = (html, busy) => { if (msg.innerHTML !== html) msg.innerHTML = html; box.classList.toggle('busy', !!busy); };  // unchanged text is not re-announced
let state = window.ChipLab || null, running = false;

/* Live step list: what is done, what is happening now, what is still to come. */
const STEPS = [['wallet', 'Wallet'], ['net', 'Network'], ['check', 'Fees and balances'], ['approve', 'Approve BEM'], ['mint', 'Mint transistors'], ['tape', 'Tape out'], ['verify', 'Check on chain']];
const list = document.createElement('ol'); list.className = 'tsteps'; list.hidden = true; list.setAttribute('aria-label', 'Tape-out progress');
list.innerHTML = STEPS.map(([k, t], i) => `<li data-k="${k}"><i aria-hidden="true"></i><b>${String(i + 1).padStart(2, '0')} · ${t}</b><span>Waiting</span></li>`).join('');
msg.insertAdjacentElement('afterend', list);
const LABEL = { on: 'Now', done: 'Done', skip: 'Not needed', bad: 'Stopped' };
let curStep = null;
const st = (k, state, detail) => {
  const li = list.querySelector(`[data-k="${k}"]`); if (!li) return;
  li.className = state ? 'is-' + state : ''; li.querySelector('span').innerHTML = detail || LABEL[state] || 'Waiting';
  if (state === 'on') { curStep = k; li.setAttribute('aria-current', 'step'); } else { li.removeAttribute('aria-current'); if (curStep === k) curStep = null; }
};
const resetSteps = () => { list.hidden = false; STEPS.forEach(([k]) => st(k, '')); curStep = null; };
const txa = (h, t) => `<a class="link" href="${EXPLORER}/tx/${h}" target="_blank" rel="noopener">${t || 'tx'}</a>`;
const short = a => a.slice(0, 6) + '…' + a.slice(-4);

/* Live cost, read from the chain with no wallet: the tape-out fee of the target processor (or a reference one,
   they share the factory default) and the protocol fee each mint call takes, in BEM. */
/* Two transistor-contract versions are live: current ones take the mint fee in the BEM token (ERC-20, needs an
   approve); early ones have no BEM() and take it in OKB as msg.value. */
async function fees(cpu, read) {
  const tr = addr(await read(cpu, S.transistors));
  const [tapeFee, price, pFee] = (await Promise.all([read(cpu, S.fee), read(tr, S.mintPrice), read(tr, S.protocolFee)])).map(big);
  let bem = null, dec = 18, unit = 'OKB';
  try { const b = await read(tr, S.bem); if (b && b.length >= 42) { bem = addr(b); dec = Number(big(await read(bem, S.decimals))); unit = 'BEM'; } } catch (e) {}
  return { tr, tapeFee, price, pFee, bem, dec, unit };
}
/* Run each transaction as a free eth_call first, so a revert shows its reason before the wallet asks to pay gas. */
async function preflight(from, to, data, value, label, tries = 1) {
  for (let t = 1; t < tries; t++) {  // a mint just confirmed may not be visible to every node yet
    try { await eth('eth_call', [{ from, to, data, ...(value ? { value: '0x' + value.toString(16) } : {}) }, 'latest']); return; }
    catch (e) { if (e && e.code === 4001) throw e; await new Promise(r => setTimeout(r, 2500)); }
  }
  try { await eth('eth_call', [{ from, to, data, ...(value ? { value: '0x' + value.toString(16) } : {}) }, 'latest']); }
  catch (e) {
    // wallets nest revert data differently (e.data, e.data.data, e.data.originalError.data, e.error.data), so search it all
    let raw = ''; try { raw = JSON.stringify(e) + ' ' + String(e && e.message || e); } catch (x) { raw = String(e && e.message || e); }
    const m = raw.match(/08c379a0[0-9a-f]{64}([0-9a-f]{64})([0-9a-f]*)/i);  // Error(string): offset, length, text
    let why = '';
    if (m) why = new TextDecoder().decode(Uint8Array.from((m[2].slice(0, parseInt(m[1], 16) * 2).match(/../g) || []).map(x => parseInt(x, 16))));
    else if (/execution reverted:\s*([^"\\]+)/i.test(raw)) why = raw.match(/execution reverted:\s*([^"\\]+)/i)[1].trim();
    throw new Error(`${label} would fail on X Layer${why ? ': ' + why : ''}. Nothing was sent.`);
  }
}
async function cost() {
  try {
    const f = await fees(cpuOk ? CPU : REF_CPU, rpc);
    costEl.textContent = `Cost, read from X Layer now: ${fmt(f.tapeFee, 18)} OKB tape-out fee, ${fmt(f.pFee, f.dec)} ${f.unit} for each mint${f.price ? ` plus ${fmt(f.price, f.dec)} ${f.unit} per transistor` : ''}, and gas. Transistors you already hold are reused. Learning in the lab stays free.`;
  } catch (e) { costEl.textContent = 'Tape-out costs a small OKB fee and a mint fee, read from the chain when you start. Learning in the lab is free.'; }
}
async function pickCpu() {
  const v = cpuIn.value.trim();
  cpuOk = false; btn.disabled = true;  // no tape-out to the old target while the new one is being checked
  if (!v) { CPU = HOME; cpuOk = !!HOME; refresh(); cost(); return; }
  cpuIn.removeAttribute('aria-invalid');
  if (!/^0x[0-9a-fA-F]{40}$/.test(v)) { cpuOk = false; cpuIn.setAttribute('aria-invalid', 'true'); refresh(); say('Write the processor address as 0x followed by 40 hex characters.'); return; }
  say('Asking the TapeOut factory about that address…');
  try {
    const ok = big(await rpc(FACTORY, '0x5f5a364f' + pad(v))) === 1n;
    if (cpuIn.value.trim() !== v) return;  // the field changed while we asked; its own check decides
    cpuOk = ok; CPU = v;
    refresh(); if (!cpuOk) { cpuIn.setAttribute('aria-invalid', 'true'); } if (!cpuOk) say('The TapeOut factory did not make that address, so the lab will not send to it.'); else cost();
  } catch (e) { if (cpuIn.value.trim() !== v) return; cpuOk = false; refresh(); say('Could not reach X Layer to check that address. Try again.'); }
}
cpuIn && cpuIn.addEventListener('change', pickCpu);
const cpuTarget = () => CPU;

function refresh() {
  if (running) return;
  if (!cpuOk) { btn.disabled = true; say(HOME ? 'Pick a processor to tape out to.' : 'The ChipSchool processor is not live yet. You can tape out to any other TapeOut processor below, with your own wallet and fees.'); return; }
  const ok = state && state.ok && state.bytes.length;
  btn.disabled = !ok;
  say(ok ? `Ready: ${state.nand} NAND${state.latch ? ' and ' + state.latch + ' LATCH' : ''}. Your wallet will ask you to approve each step.` : 'Pass the level to tape it out with your wallet.');
}
window.addEventListener('lab:state', e => { state = e.detail; refresh(); });

async function wait(hash, label) {
  say(`${label}: waiting for X Layer… <a class="link" href="${EXPLORER}/tx/${hash}" target="_blank" rel="noopener">See transaction</a>`, true);
  if (curStep) st(curStep, 'on', 'Confirming on X Layer… ' + txa(hash));
  for (;;) {
    const r = await eth('eth_getTransactionReceipt', [hash]);
    if (r) { if (r.status !== '0x1') throw new Error(label + ' failed on chain'); return r; }
    await new Promise(res => setTimeout(res, 1500));
  }
}
const send = (from, to, data, value) => eth('eth_sendTransaction', [{ from, to, data, ...(value ? { value: '0x' + value.toString(16) } : {}) }]);

async function chain() {
  if (await eth('eth_chainId') === CHAIN) return;
  try { await eth('wallet_switchEthereumChain', [{ chainId: CHAIN }]); }
  catch (e) {
    if (e && e.code !== 4902) throw e;
    await eth('wallet_addEthereumChain', [{ chainId: CHAIN, chainName: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: ['https://rpc.xlayer.tech'], blockExplorerUrls: [EXPLORER] }]);
  }
}

async function tapeOut() {
  if (running) return;
  if (!W()) { say('Tape-out needs a wallet in this browser: install the OKX Wallet extension, unlock it and reload.'); return; }
  const snap = { ...state, bytes: [...state.bytes] };
  const CPU = cpuTarget();  // fixed for the whole flow, even if the field is edited
  running = true; btn.setAttribute('aria-disabled', 'true'); if (cpuIn) cpuIn.disabled = true;  // keeps focus on the button
  resetSteps();
  try {
    say('Connecting: approve the request in your wallet popup (click the wallet icon in the toolbar if it does not open)…', true);
    st('wallet', 'on', 'Approve in your wallet popup…');
    const [me] = await eth('eth_requestAccounts');
    st('wallet', 'done', 'Connected ' + esc(short(me)));
    st('net', 'on', 'Switching to X Layer…');
    await chain();
    st('net', 'done', 'X Layer · chain 196');
    st('check', 'on', 'Reading from the processor…');
    say('Reading fees from the processor…', true);
    const fx = await fees(CPU, call);
    const { tr, tapeFee, price, pFee, bem, dec, unit } = fx;
    const mints = [];
    for (const [id, n] of [[0, snap.nand], [1, snap.latch]]) {
      if (!n) continue;
      const have = big(await call(tr, S.bal1155 + pad(me) + num(id)));
      if (have < BigInt(n)) mints.push([id, BigInt(n) - have]);
    }
    const mintCost = mints.reduce((t, [, k]) => t + pFee + k * price, 0n);
    const okb = big(await eth('eth_getBalance', [me, 'latest']));
    const okbNeed = tapeFee + (bem ? 0n : mintCost);
    if (okb < okbNeed) throw new Error(`This tape-out needs ${fmt(okbNeed, 18)} OKB plus a little gas, and this wallet holds ${fmt(okb, 18)}.`);
    const need = [snap.nand && `${snap.nand} NAND`, snap.latch && `${snap.latch} LATCH`].filter(Boolean).join(' + ');
    st('check', 'done', `${fmt(okb, 18).slice(0, 8)} OKB in wallet · fee ${fmt(tapeFee, 18)} OKB · needs ${need}${mints.length ? '' : ' (already held)'}`);
    if (!(bem && mintCost)) st('approve', 'skip', mintCost ? 'Paid in OKB' : 'No mint needed');
    if (!mints.length) st('mint', 'skip', 'You already hold the transistors');
    const steps = mints.length + 1 + (bem && mintCost ? 1 : 0);
    let step = 1;
    if (bem && mintCost) {
      const bal = big(await call(bem, S.bal20 + pad(me)));
      st('approve', 'on', `${fmt(mintCost, dec)} BEM · you hold ${fmt(bal, dec)}`);
      if (bal < mintCost) throw new Error(`Minting the transistors costs ${fmt(mintCost, dec)} ${unit}, and this wallet holds ${fmt(bal, dec)}.`);
      const allowed = big(await call(bem, S.allowance + pad(me) + pad(tr)));
      if (allowed < mintCost) {
        say(`Step ${step} of ${steps}: approve ${fmt(mintCost, dec)} BEM for the transistor mint…`, true);
        st('approve', 'on', 'Confirm the approval in your wallet…');
        const ar = await wait(await send(me, bem, S.approve + pad(tr) + num(mintCost)), 'Approval');
        st('approve', 'done', `Approved ${fmt(mintCost, dec)} BEM · ${txa(ar.transactionHash)}`);
      } else st('approve', 'done', 'Already approved');
      step++;
    }
    for (const [id, k] of mints) {
      const value = bem ? 0n : pFee + k * price, data = S.mint + num(id) + num(k);
      st('mint', 'on', `Checking the mint of ${k} ${id ? 'LATCH' : 'NAND'}…`);
      await preflight(me, tr, data, value, 'Mint', 3);
      say(`Step ${step++} of ${steps}: mint ${k} ${id ? 'LATCH' : 'NAND'} transistor${k > 1n ? 's' : ''}…`, true);
      st('mint', 'on', `Confirm the mint of ${k} ${id ? 'LATCH' : 'NAND'} in your wallet…`);
      const mr = await wait(await send(me, tr, data, value), 'Mint');
      st('mint', 'done', `Minted ${k} ${id ? 'LATCH' : 'NAND'} · ${txa(mr.transactionHash)}`);
    }
    const data = S.tapeout + num(96) + num(snap.nIn) + num(snap.nOut) + dynBytes(snap.bytes);
    st('tape', 'on', 'Checking the tape-out on X Layer…');
    await preflight(me, CPU, data, tapeFee, 'Tape-out', mints.length ? 6 : 2);
    say(`Step ${step} of ${steps}: tapeout(), with the ${fmt(tapeFee, 18)} OKB tape-out fee…`, true);
    st('tape', 'on', `Confirm the tape-out (${fmt(tapeFee, 18)} OKB) in your wallet…`);
    const r = await wait(await send(me, CPU, data, tapeFee), 'Tape-out');
    const log = (r.logs || []).find(l => l.address.toLowerCase() === CPU.toLowerCase() && l.topics[0] === TRANSFER && l.topics.length === 4);
    const id = log ? BigInt(log.topics[3]).toString() : null;
    st('tape', 'done', `${id ? 'Circuit ' + esc(id) + ' · ' : ''}${txa(r.transactionHash)}`);
    st('verify', id ? 'done' : 'skip', id ? `<a class="link" href="verify.html?cpu=${CPU}&amp;id=${id}&amp;lvl=${encodeURIComponent(snap.level)}">Open Verify: eval() runs every input</a>` : 'Find the circuit in the transaction');
    say(`Taped out${id ? `: circuit <b>${esc(id)}</b> on ${CPU === HOME ? 'the ChipSchool processor' : 'that processor'}` : ''}. <a class="link" href="${EXPLORER}/tx/${r.transactionHash}" target="_blank" rel="noopener">Transaction</a>${id ? ` · <a class="link" href="verify.html?cpu=${CPU}&amp;id=${id}&amp;lvl=${encodeURIComponent(snap.level)}">Check it with eval()</a>` : ''}`);
  } catch (e) {
    const m = String(e && (e.message || e.reason) || e);
    say(e && e.code === 4001 ? 'You cancelled in the wallet. Nothing more was sent.' : esc(m.slice(0, 220)));
    if (curStep) st(curStep, 'bad', e && e.code === 4001 ? 'Cancelled in the wallet' : esc(m.slice(0, 120)));
  } finally { running = false; btn.removeAttribute('aria-disabled'); if (cpuIn) cpuIn.disabled = false; btn.disabled = !(cpuOk && state && state.ok); }
}
btn.addEventListener('click', tapeOut);
refresh();
// read the cost only when the lab comes near the screen, so visitors who never reach it make no RPC calls
const costIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { costIO.disconnect(); cost(); } }, { rootMargin: '400px 0px' });
costIO.observe(box);
}
}
