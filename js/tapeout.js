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
const CPU = (box.dataset.cpu || '').trim();
const btn = document.getElementById('tapeBtn'), msg = document.getElementById('tapeMsg');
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
const eth = (method, params = []) => window.ethereum.request({ method, params });
const call = (to, data) => eth('eth_call', [{ to, data }, 'latest']);
const say = (html, busy) => { msg.innerHTML = html; box.classList.toggle('busy', !!busy); };
let state = window.ChipLab || null, running = false;

function refresh() {
  if (running) return;
  if (!CPU) { btn.disabled = true; say('Wallet tape-out opens once the ChipSchool processor is live on X Layer.'); return; }
  const ok = state && state.ok && state.bytes.length;
  btn.disabled = !ok;
  say(ok ? `Ready: ${state.nand} NAND${state.latch ? ' and ' + state.latch + ' LATCH' : ''}. Your wallet will ask you to approve each step.` : 'Pass the level to tape it out with your wallet.');
}
window.addEventListener('lab:state', e => { state = e.detail; refresh(); });

async function wait(hash, label) {
  say(`${label}: waiting for X Layer… <a class="link" href="${EXPLORER}/tx/${hash}" target="_blank" rel="noopener">See transaction</a>`, true);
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
  if (!window.ethereum) { say('Tape-out needs a wallet in this browser, such as OKX Wallet.'); return; }
  const snap = { ...state, bytes: [...state.bytes] };
  running = true; btn.disabled = true;
  try {
    say('Connecting your wallet…', true);
    const [me] = await eth('eth_requestAccounts');
    await chain();
    say('Reading fees from the processor…', true);
    const tr = addr(await call(CPU, S.transistors));
    const [tapeFee, price, pFee, bem] = await Promise.all([call(CPU, S.fee), call(tr, S.mintPrice), call(tr, S.protocolFee), call(tr, S.bem)]).then(([a, b, c, d]) => [big(a), big(b), big(c), addr(d)]);
    const dec = Number(big(await call(bem, S.decimals)));
    const need = [[0, snap.nand], [1, snap.latch]];
    const mints = [];
    for (const [id, n] of need) {
      if (!n) continue;
      const have = big(await call(tr, S.bal1155 + pad(me) + num(id)));
      if (have < BigInt(n)) mints.push([id, BigInt(n) - have]);
    }
    const bemCost = mints.reduce((t, [, k]) => t + pFee + k * price, 0n);
    const okb = big(await eth('eth_getBalance', [me, 'latest']));
    if (okb < tapeFee) throw new Error(`You need ${fmt(tapeFee, 18)} OKB for the tape-out fee, plus a little for gas.`);
    if (bemCost) {
      const bal = big(await call(bem, S.bal20 + pad(me)));
      if (bal < bemCost) throw new Error(`Minting the transistors costs ${fmt(bemCost, dec)} BEM, and this wallet holds ${fmt(bal, dec)}.`);
      const allowed = big(await call(bem, S.allowance + pad(me) + pad(tr)));
      if (allowed < bemCost) {
        say(`Step 1 of ${mints.length + 2}: approve ${fmt(bemCost, dec)} BEM for the transistor mint…`, true);
        await wait(await send(me, bem, S.approve + pad(tr) + num(bemCost)), 'Approval');
      }
      for (const [i, [id, k]] of mints.entries()) {
        say(`Step ${i + 2} of ${mints.length + 2}: mint ${k} ${id ? 'LATCH' : 'NAND'} transistor${k > 1n ? 's' : ''}…`, true);
        await wait(await send(me, tr, S.mint + num(id) + num(k)), 'Mint');
      }
    }
    say(`Last step: tapeout(), with the ${fmt(tapeFee, 18)} OKB tape-out fee…`, true);
    const data = S.tapeout + num(96) + num(snap.nIn) + num(snap.nOut) + dynBytes(snap.bytes);
    const r = await wait(await send(me, CPU, data, tapeFee), 'Tape-out');
    const log = (r.logs || []).find(l => l.address.toLowerCase() === CPU.toLowerCase() && l.topics[0] === TRANSFER && l.topics.length === 4);
    const id = log ? BigInt(log.topics[3]).toString() : null;
    say(`Taped out${id ? `: circuit <b>${esc(id)}</b> on the ChipSchool processor` : ''}. <a class="link" href="${EXPLORER}/tx/${r.transactionHash}" target="_blank" rel="noopener">Transaction</a>${id ? ` · <a class="link" href="verify.html?cpu=${CPU}&amp;id=${id}&amp;lvl=${encodeURIComponent(snap.level)}">Check it with eval()</a>` : ''}`);
  } catch (e) {
    const m = String(e && (e.message || e.reason) || e);
    say(e && e.code === 4001 ? 'You cancelled in the wallet. Nothing more was sent.' : esc(m.slice(0, 220)));
  } finally { running = false; btn.disabled = !(state && state.ok); }
}
btn.addEventListener('click', tapeOut);
refresh();
}
}
