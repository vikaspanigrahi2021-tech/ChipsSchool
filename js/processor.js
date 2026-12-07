/* Owner tool: create the ChipSchool processor through the TapeOut factory on X Layer.
   Read on chain (Dec 2026): createCPU(string name, string symbol, string story, uint256 supplyCap, uint256 mintPrice)
   is not payable; the factory pulls deployFee() in the BEM token (BEM(), ERC-20), so BEM is approved first.
   The new processor is found by comparing cpuCount() before and after, then reading cpuAt(). */
{
const F = '0x1f09DAeFA827f02CBb40967cc91b259763760761', CHAIN = '0xc4', EXPLORER = 'https://www.oklink.com/xlayer';
const S = { create: '0x47f9b5fd', deployFee: '0xeb2a5d2c', bem: '0x8765cf7b', count: '0xa94da8a7', at: '0x4bc7cbbd', maxPrice: '0x8efc9196',
  bal20: '0x70a08231', allowance: '0xdd62ed3e', approve: '0x095ea7b3', decimals: '0x313ce567' };
const form = document.getElementById('pform'), out = document.getElementById('presult');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = h => h.replace(/^0x/, '').padStart(64, '0'), num = n => pad(BigInt(n).toString(16));
const big = h => BigInt(h && h !== '0x' ? h : 0), addr = h => '0x' + h.slice(-40);
const str = s => { const b = new TextEncoder().encode(s); const h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''); return num(b.length) + h.padEnd(Math.ceil(h.length / 64) * 64 || 0, '0'); };
const units = (v, d) => { const [i, f = ''] = String(v).trim().split('.'); if (!/^\d*$/.test(i) || !/^\d*$/.test(f) || f.length > d) throw new Error('Write the mint price as a number with at most ' + d + ' decimals.'); return BigInt(i || 0) * 10n ** BigInt(d) + BigInt((f + '0'.repeat(d)).slice(0, d) || 0); };
const fmt = (v, d) => { const s = v.toString().padStart(d + 1, '0'); const i = s.slice(0, -d) || '0', f = s.slice(-d).replace(/0+$/, ''); return f ? i + '.' + f : i; };
const W = () => window.okxwallet || window.ethereum;
const eth = (method, params = []) => W().request({ method, params });
const XLAYER = { chainId: CHAIN, chainName: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: ['https://rpc.xlayer.tech'], blockExplorerUrls: [EXPLORER] };
async function toXLayer() {
  if (await eth('eth_chainId') === CHAIN) return;
  try { await eth('wallet_switchEthereumChain', [{ chainId: CHAIN }]); }
  catch (e) { if (e && (e.code === 4902 || /unrecognized|not added|unknown chain/i.test(e.message || ''))) await eth('wallet_addEthereumChain', [XLAYER]); else throw e; }
  if (await eth('eth_chainId') !== CHAIN) throw new Error('Switch the wallet to X Layer (chain 196) and press the button again.');
}
const call = (to, data) => eth('eth_call', [{ to, data }, 'latest']);
const say = h => { out.innerHTML = `<p class="small">${h}</p>`; };
async function wait(hash, label) {
  say(`${label}: waiting for X Layer… <a class="link" href="${EXPLORER}/tx/${hash}" target="_blank" rel="noopener" style="color:var(--bone)">See transaction</a>`);
  for (;;) { const r = await eth('eth_getTransactionReceipt', [hash]); if (r) { if (r.status !== '0x1') throw new Error(label + ' failed on chain'); return r; } await new Promise(res => setTimeout(res, 1500)); }
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!W()) return say('No wallet found. Install the OKX Wallet (or MetaMask) extension in this browser, unlock it, then reload this page.');
  try {
    const name = form.pname.value.trim(), sym = form.psym.value.trim(), story = form.pstory.value.trim(), cap = form.pcap.value.trim();
    if (!name || !sym) throw new Error('Name and symbol are needed.');
    if (!/^\d+$/.test(cap) || cap === '0') throw new Error('Write the supply cap as a whole number above 0.');
    say('Connecting: approve the request in your wallet popup…');
    const [me] = await eth('eth_requestAccounts');
    say('Connected ' + esc(me.slice(0, 6) + '…' + me.slice(-4)) + '. Switching to X Layer…');
    await toXLayer();
    say('Reading the deploy fee and your BEM balance…');
    const bem = addr(await call(F, S.bem)), dec = Number(big(await call(bem, S.decimals)));
    const fee = big(await call(F, S.deployFee)), price = units(form.pprice.value || '0', dec), max = big(await call(F, S.maxPrice));
    if (price > max) throw new Error(`The factory allows a mint price up to ${fmt(max, dec)} BEM.`);
    const bal = big(await call(bem, S.bal20 + pad(me)));
    if (bal < fee) throw new Error(`The deploy fee is ${fmt(fee, dec)} BEM and this wallet holds ${fmt(bal, dec)} BEM.`);
    if (big(await call(bem, S.allowance + pad(me) + pad(F))) < fee) {
      say(`Step 1 of 2: approve ${fmt(fee, dec)} BEM for the factory…`);
      await wait(await eth('eth_sendTransaction', [{ from: me, to: bem, data: S.approve + pad(F) + num(fee) }]), 'Approval');
    }
    const before = big(await call(F, S.count));
    const a = str(name), b = str(sym), c = str(story), o1 = 160, o2 = o1 + a.length / 2, o3 = o2 + b.length / 2;
    const data = S.create + num(o1) + num(o2) + num(o3) + num(cap) + num(price) + a + b + c;
    say('Step 2 of 2: createCPU()…');
    const r = await wait(await eth('eth_sendTransaction', [{ from: me, to: F, data }]), 'createCPU');
    // Others may create processors in the same blocks, so pick the new one whose transistors were created by this wallet.
    const after = big(await call(F, S.count));
    let cpu = null;
    for (let i = before; i < after && !cpu; i++) {
      const c = addr(await call(F, S.at + num(i)));
      const tr = addr(await call(c, '0x6fbd1719'));
      if (addr(await call(tr, '0x02d05d3f')).toLowerCase() === me.toLowerCase()) cpu = c;
    }
    out.innerHTML = `<p class="verdict">Processor created.</p><p class="small">${cpu ? `Address: <b style="font-family:var(--mono)">${esc(cpu)}</b>. Put it in CPU_ADDR in build.py and rebuild.` : 'Find the new address in the transaction.'} <a class="link" href="${EXPLORER}/tx/${r.transactionHash}" target="_blank" rel="noopener" style="color:var(--bone)">Transaction</a></p>`;
  } catch (err) {
    say(err && err.code === 4001 ? 'Cancelled in the wallet. Nothing more was sent.' : esc(String(err && err.message || err).slice(0, 240)));
  }
});
}
