/* Progress: a local profile worked out from what the student actually did in the lab (localStorage 'chipschool2':
   done = fewest gates each passed level used, ch = finished challenges, log = dated events). Nothing is stored
   here that the lab did not record, and nothing is sent anywhere. */
{
const root = document.querySelector('[data-progress-page]');
if (root) {
const LV = JSON.parse(root.dataset.levels || '[]');
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let S = {}; try { S = JSON.parse(localStorage.getItem('chipschool2') || '{}'); } catch (e) {}
const done = S.done || {}, ch = S.ch || {}, log = (S.log || []).filter(e => e && e.at);
const name = () => { try { return localStorage.getItem('chipschool-name') || ''; } catch (e) { return ''; } };

// days are counted in the student's own time zone
const dayOf = t => Math.floor(t / 86400000);   // UTC days: the daily level is the same everywhere at once
const today = dayOf(Date.now());
const dailyFor = day => LV[((day % LV.length) + LV.length) % LV.length];

const passed = LV.filter(l => done[l.id] != null), fewest = LV.filter(l => done[l.id] != null && done[l.id] <= l.best);
const chDone = LV.reduce((n, l) => n + Math.min(2, (ch[l.id] || []).length), 0);
const xp = passed.length * 100 + fewest.length * 50 + chDone * 25;
const days = [...new Set(log.map(e => dayOf(e.at)))].sort((a, b) => b - a);
let streak = 0; if (days.length && (days[0] === today || days[0] === today - 1)) { streak = 1; for (let i = 1; i < days.length && days[i] === days[i - 1] - 1; i++) streak++; }
const dailyDone = d => log.some(e => e.t === 'pass' && dayOf(e.at) === d && e.lv === dailyFor(d).id);
const everDaily = log.some(e => e.t === 'pass' && e.lv === dailyFor(dayOf(e.at)).id);
const rank = ['Just arrived', 'Gate apprentice', 'Gate apprentice', 'Logic builder', 'Logic builder', 'Logic builder', 'Adder maker', 'Adder maker', 'Chip designer'][passed.length];

// numbers, counting up once
document.querySelectorAll('[data-stat]').forEach(el => {
  const v = { xp, passed: passed.length, fewest: fewest.length, ch: chDone, streak, rank }[el.dataset.stat];
  if (typeof v !== 'number' || matchMedia('(prefers-reduced-motion: reduce)').matches || !window.anime) { el.textContent = v; return; }
  const o = { n: 0 }; anime({ targets: o, n: v, round: 1, duration: 1200, easing: 'easeOutExpo', update: () => { el.textContent = o.n; } });
});

// continue where they are: the first level not passed yet
const next = LV.find(l => done[l.id] == null);
const cont = $('pgContinue');
if (next) { cont.dataset.openLevel = next.id; cont.firstChild.textContent = passed.length ? `Continue with ${next.name} ` : 'Start with level 1 '; }
else { cont.firstChild.textContent = 'Back to the lab '; }
cont.addEventListener('click', () => { if (!next) return; try { const s = JSON.parse(localStorage.getItem('chipschool2') || '{}'); s.cur = next.id; localStorage.setItem('chipschool2', JSON.stringify(s)); } catch (e) {} });

// name, kept for the certificate
const nm = $('pgName'); nm.value = name();
nm.addEventListener('change', () => { try { localStorage.setItem('chipschool-name', nm.value.trim().slice(0, 40)); } catch (e) {} renderCert(); });

// levels
$('pgLevels').innerHTML = LV.map((l, i) => {
  const g = done[l.id], c = Math.min(2, (ch[l.id] || []).length), st = g == null ? 'todo' : g <= l.best ? 'best' : 'pass';
  const label = g == null ? 'Not yet' : `${g} gate${g > 1 ? 's' : ''}${g <= l.best ? ' · fewest' : ` · best is ${l.best}`}`;
  return `<li class="pg-lv is-${st}"><span class="pg-lv__n">${String(i + 1).padStart(2, '0')}</span><b>${esc(l.name)}</b><span class="pg-lv__g">${label}</span><span class="pg-lv__c" aria-label="${c} of 2 challenges">${'<i class="on"></i>'.repeat(c)}${'<i></i>'.repeat(2 - c)}</span><a class="link" href="index.html#lab" data-open-level="${l.id}">${g == null ? 'Start' : 'Open'}</a></li>`;
}).join('');
$('pgLevels').addEventListener('click', e => { const a = e.target.closest('[data-open-level]'); if (!a) return; try { const s = JSON.parse(localStorage.getItem('chipschool2') || '{}'); s.cur = a.dataset.openLevel; localStorage.setItem('chipschool2', JSON.stringify(s)); } catch (er) {} });

// today's challenge: one level a day, the same for everyone; done when it passes again today
const dl = dailyFor(today), dd = dailyDone(today);
$('pgDaily').innerHTML = `<p class="pg-daily__k">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
  <h3>Rebuild ${esc(dl.name)} from scratch.</h3>
  <p class="small">Clear the circuit and pass the level again today, without the hint. ${dl.best} gate${dl.best > 1 ? 's' : ''} is the best anyone can do.</p>
  <p class="pg-daily__s ${dd ? 'is-done' : ''}">${dd ? 'Done today. Come back tomorrow for the next one.' : 'Not done yet today.'}</p>
  <a class="btn" href="index.html#lab" data-open-level="${dl.id}" style="color:var(--bone)">${dd ? 'Open the lab' : `Open ${esc(dl.name)}`} <i class="arr" aria-hidden="true"></i></a>`;
$('pgDaily').querySelector('[data-open-level]').addEventListener('click', () => { try { const s = JSON.parse(localStorage.getItem('chipschool2') || '{}'); s.cur = dl.id; localStorage.setItem('chipschool2', JSON.stringify(s)); } catch (e) {} });

// badges, each from the record
const earned = { first: passed.length > 0, not: done.not != null, half: passed.length >= 4, full: done.full != null, mem: done.mem != null,
  min: fewest.length === LV.length, ch: chDone === LV.length * 2, streak: streak >= 3 || hasRun(3), daily: everDaily };
function hasRun(n) { let run = 1; for (let i = 1; i < days.length; i++) { run = days[i] === days[i - 1] - 1 ? run + 1 : 1; if (run >= n) return true; } return days.length >= n && run >= n; }
document.querySelectorAll('[data-badge]').forEach(b => { const on = !!earned[b.dataset.badge]; b.classList.toggle('is-on', on); b.querySelector('[data-badge-state]').textContent = on ? 'earned' : 'not earned yet'; });

// recent work
const fmt = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const lvName = id => (LV.find(l => l.id === id) || { name: id }).name;
$('pgActivity').innerHTML = log.length ? log.slice(-10).reverse().map(e => `<li><time datetime="${new Date(e.at).toISOString()}">${fmt(e.at)}</time><span>${e.t === 'pass' ? `Passed <b>${esc(lvName(e.lv))}</b> with ${e.g} gate${e.g > 1 ? 's' : ''}` : e.t === 'ch' ? `Finished challenge ${e.i + 1} on <b>${esc(lvName(e.lv))}</b>` : e.t === 'cert' ? 'Issued your certificate' : esc(e.t)}</span></li>`).join('')
  : '<li class="pg-empty">Nothing yet. Your passes and challenges will show here, with their dates.</li>';

// the certificate: only after all eight levels pass
async function certId(n, date, gates) {
  const data = new TextEncoder().encode(`ChipSchool|v1|${n}|${date}|${gates.join('.')}`);
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `CS-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`;
}
function renderCert() {
  const box = $('pgCert');
  if (passed.length < LV.length) { box.innerHTML = `<p class="pg-cert__k">Locked</p><h3>${passed.length} of ${LV.length} levels passed.</h3><p class="small">Your certificate opens when all eight pass. It lists the gates you used on each, with an ID anyone can check.</p>`; return; }
  const n = name();
  box.innerHTML = `<p class="pg-cert__k">Ready</p><h3>All eight levels passed.</h3>${n ? `<p class="small">It will be issued to <b>${esc(n)}</b>, with today's date and your gate counts.</p><button type="button" class="btn btn--fill" id="pgIssue">Issue my certificate <i class="arr" aria-hidden="true"></i></button>` : '<p class="small">Write your name at the top of this page first; it goes on the certificate.</p>'}`;
  const b = $('pgIssue'); if (!b) return;
  b.addEventListener('click', async () => {
    if (!(window.crypto && crypto.subtle)) { box.insertAdjacentHTML('beforeend', '<p class="small">This browser cannot make the certificate ID. Open ChipSchool over https.</p>'); return; }
    const date = new Date().toISOString().slice(0, 10), gates = LV.map(l => done[l.id]), id = await certId(n, date, gates);
    const u = new URL('certificate.html', location.href); u.search = new URLSearchParams({ n, d: date, g: gates.join('.'), id }).toString();
    try { const s = JSON.parse(localStorage.getItem('chipschool2') || '{}'); s.log = s.log || []; s.log.push({ t: 'cert', at: Date.now(), id }); s.certs = [...(s.certs || []), { id, n, d: date, g: gates }]; localStorage.setItem('chipschool2', JSON.stringify(s)); } catch (e) {}
    location.href = u.href;
  });
}
renderCert();

// clear everything, after a clear warning
$('pgClear').addEventListener('click', () => {
  if (!confirm('Clear all your ChipSchool progress in this browser? Your circuits, passes, challenges, history and saved name will be deleted. This cannot be undone.')) return;
  try { ['chipschool2', 'chipschool-tour', 'chipschool-name'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.reload();
});
}
}
