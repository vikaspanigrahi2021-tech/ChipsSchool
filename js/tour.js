/* First-run tour of the lab, on level 1 (NOT). It follows the lab's state instead of a fixed script, so a student
   who does a step early, or undoes one, always sees the right hint. It starts once, the first time the lab comes
   into view for someone who has not passed NOT, and "Show me how" in the lab tools runs it again.
   No focus trap: the popover sits beside what it points at, and Escape or "Skip" closes it. */
{
const lab = document.querySelector('.lab'), $ = id => document.getElementById(id);
if (lab && $('levels')) {
const KEY = 'chipschool-tour';
const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };

const pop = document.createElement('div');
pop.className = 'tour'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Lab tour');
pop.innerHTML = '<p class="tour__step"></p><p class="tour__text" role="status"></p><div class="tour__btns"></div><i class="tour__arrow" aria-hidden="true"></i>';
document.body.append(pop);
const stepEl = pop.querySelector('.tour__step'), textEl = pop.querySelector('.tour__text'), btns = pop.querySelector('.tour__btns'), arrow = pop.querySelector('.tour__arrow');

let on = false, step = 0, target = null, st = window.ChipLab || null, raf = 0;
const tgt = {
  add: () => $('addNand'),
  row: () => document.querySelector('#gates .lab-row'),
  table: () => $('tt'),
  next: () => document.querySelector('#levels [data-l="and"]'),
};
/* what to show, given the step the student reached and what the lab says now */
function view() {
  if (!st || st.level !== 'not') return { t: document.querySelector('#levels [data-l="not"]'), n: 'Level 1', text: 'This tour runs on level 1, NOT.', b: [['Open NOT', () => openLevel('not')], ['Skip', close]] };
  if (st.gates === 0) return { t: tgt.add(), n: 'Step 1 of 4', text: 'Add a NAND gate. Every circuit on TapeOut is built from NAND, plus LATCH for memory.', b: [['Skip', close]] };
  if (!st.ok) return { t: tgt.row(), n: 'Step 2 of 4', text: 'A NAND gives 0 only when both of its inputs are 1. Set In 1 and In 2 both to A, and the gate turns A upside down: that is NOT.', b: [['Skip', close]] };
  if (step <= 2) return { t: tgt.row(), n: 'Step 2 of 4', text: 'This is your gate, g1. It reads A on both inputs, so it gives 0 when A is 1 and 1 when A is 0. The last gate always drives the output Y.', b: [['Next', () => go(3)], ['Skip', close]] };
  if (step === 3) return { t: tgt.table(), n: 'Step 3 of 4', text: 'The lab checks every input. Both rows match what NOT should give, so the level passes. Click a row to see which wires carry a 1.', b: [['Next', () => go(4)], ['Skip', close]] };
  return { t: tgt.next(), n: 'Step 4 of 4', text: 'Level 2 is AND. NAND means “not AND”, so think about what undoes a “not”. When you pass a level, Copy link shares your circuit.', b: [['Open AND', () => { openLevel('and'); close(); }], ['Finish', close]] };
}
function openLevel(id) { const b = document.querySelector(`#levels [data-l="${id}"]`); if (b) b.click(); }
function go(n) { step = n; render(true); }
function render(moveFocus) {
  if (!on) return;
  const v = view();
  if (target && target !== v.t) target.classList.remove('tour-on');
  target = v.t || null; if (target) target.classList.add('tour-on');
  stepEl.textContent = v.n;
  if (textEl.textContent !== v.text) textEl.textContent = v.text;
  const sig = v.n + '|' + v.text.length + '|' + v.b.map(b => b[0]).join('|');   // new step => new buttons (their handlers differ)
  if (btns.dataset.sig !== sig) {
    btns.dataset.sig = sig; btns.innerHTML = '';
    v.b.forEach(([label, fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = i ? 'tour__ghost' : 'tour__go'; b.addEventListener('click', fn); btns.append(b); });
    if (moveFocus) btns.firstChild.focus({ preventScroll: true });
  }
  place();
}
function place() {
  if (!on) return;
  if (!target) { pop.style.transform = 'translate3d(16px,16px,0)'; return; }
  const r = target.getBoundingClientRect(), pw = Math.min(320, innerWidth - 32), ph = pop.offsetHeight;
  pop.style.width = pw + 'px';
  const below = r.bottom + 14 + ph < innerHeight || r.top - 14 - ph < 0;
  let x = Math.max(16, Math.min(innerWidth - pw - 16, r.left + r.width / 2 - pw / 2));
  const y = below ? r.bottom + 14 : r.top - 14 - ph;
  pop.style.transform = `translate3d(${x}px,${y}px,0)`;
  pop.classList.toggle('is-above', !below);
  arrow.style.left = Math.max(14, Math.min(pw - 14, r.left + r.width / 2 - x)) + 'px';
}
const schedule = () => { if (on && !raf) raf = requestAnimationFrame(() => { raf = 0; place(); }); };
addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule);

function start(byUser) {
  on = true; step = 1; pop.hidden = false; markSeen();
  if (!st || st.level !== 'not') openLevel('not');
  render(false);
  if (byUser) { const b = btns.querySelector('button'); if (b) b.focus({ preventScroll: true }); }   // an automatic start never takes focus
}
function close() {
  on = false; pop.hidden = true; if (target) target.classList.remove('tour-on'); target = null; btns.dataset.sig = '';
  const b = $('tourBtn'); if (b && pop.contains(document.activeElement)) b.focus();
}
window.addEventListener('lab:state', e => {
  st = e.detail;
  if (on && st.level === 'not' && st.ok && step < 2) step = 2;    // they passed on their own: carry on from there
  render(false);
});
document.addEventListener('keydown', e => { if (on && e.key === 'Escape') close(); });
$('tourBtn') && $('tourBtn').addEventListener('click', () => (on ? close() : start(true)));

// first visit: start when the lab is well into view, for someone who has not passed NOT yet
if (!seen() && !(st && st.done && st.done.not != null)) {
  // the lab is taller than most screens, so "in view" means its top has reached the upper 60% of the screen
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => { if (!seen()) start(); }, 500); } }, { rootMargin: '0px 0px -40% 0px' });
  io.observe(lab);
}
}
}
