/* Certificate: rebuilds the ID from the name, date and gate counts in the link and compares it with the ID in the
   link, so any edit shows. It says plainly what that does and does not prove. Prints on one A4 page. */
{
const root = document.querySelector('[data-cert-page]');
if (root) {
const LV = JSON.parse(root.dataset.levels || '[]');
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = new URLSearchParams(location.search);
const n = (q.get('n') || '').slice(0, 40), d = q.get('d') || '', g = (q.get('g') || '').split('.').map(Number), id = (q.get('id') || '').toUpperCase();
const check = $('certCheck');
const bad = msg => { check.innerHTML = `<p class="cert-verdict is-bad">${msg}</p><p class="small">Certificates are issued from the Progress page once all eight levels pass. <a class="link" href="progress.html">Open Progress</a></p>`; };

(async () => {
  if (!n || !/^\d{4}-\d{2}-\d{2}$/.test(d) || g.length !== LV.length || g.some(x => !Number.isInteger(x) || x < 1 || x > 64) || !/^CS-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/.test(id))
    return bad('This link is not a complete ChipSchool certificate.');
  if (!(window.crypto && crypto.subtle)) return bad('This browser cannot check the ID. Open the link over https.');
  const data = new TextEncoder().encode(`ChipSchool|v1|${n}|${d}|${g.join('.')}`);
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const want = `CS-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`;
  if (want !== id) return bad('The details in this link do not match its ID: something was changed after it was issued.');
  check.innerHTML = `<p class="cert-verdict is-ok">The details match the ID <span class="mono">${esc(id)}</span>.</p>`;
  $('cert-name').textContent = n;
  $('certDate').textContent = new Date(d + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  $('certId').textContent = id;
  $('certLevels').innerHTML = LV.map((l, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><b>${esc(l.name)}</b><small>${g[i]} gate${g[i] > 1 ? 's' : ''}${g[i] <= l.best ? ' · fewest' : ''}</small></li>`).join('');
  $('cert').hidden = false; $('certActions').hidden = false; $('certNote').hidden = false;
  document.title = `${n} · ChipSchool certificate`;
})();

$('certPrint').addEventListener('click', () => print());
$('certCopy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; } catch (er) { b.textContent = 'Copy the address bar'; } setTimeout(() => { b.textContent = 'Copy link'; }, 2000); });
}
}
