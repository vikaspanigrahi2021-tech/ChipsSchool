/* Home page: the "try it" NAND gate in the hero, and the share card that opens when a lab level is passed.
   No network: the card is drawn on a canvas and shared with the Web Share API, or saved as a PNG. */
(() => {
  // ---- hero: tap A and B, watch Y ----
  const t = document.querySelector('[data-try]');
  if (t) {
    const v = { a: 0, b: 0 };
    const draw = () => {
      const y = v.a && v.b ? 0 : 1;
      t.querySelectorAll('.try__sw').forEach(b => { const on = v[b.dataset.in]; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.querySelector('b').textContent = on; });
      t.querySelectorAll('.try__w').forEach(w => w.classList.toggle('is-on', !!(w.dataset.w === 'y' ? y : v[w.dataset.w])));
      t.classList.toggle('is-lit', !!y);
      t.querySelector('.try__out b').textContent = y;
    };
    t.addEventListener('click', e => { const b = e.target.closest('.try__sw'); if (!b) return; v[b.dataset.in] ^= 1; draw(); });
    draw();
  }

  // ---- lab: a card to share each pass ----
  const W = 1200, H = 630;
  const card = d => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#cfcecb'; x.fillRect(0, 0, 440, H);
    x.fillStyle = '#e3241b'; x.fillRect(0, H - 10, W, 10);
    x.fillStyle = '#0b0b0b'; x.font = '500 18px Montserrat, sans-serif'; x.fillText('CHIPSCHOOL · X LAYER', 48, 70);
    x.font = '400 96px "Bodoni Moda", Georgia, serif'; x.fillText('Level', 48, 330); x.font = 'italic 400 96px "Bodoni Moda", Georgia, serif'; x.fillText('passed', 48, 420);
    x.fillStyle = '#f0efed'; let fs = 120; do { x.font = `400 ${fs}px "Bodoni Moda", Georgia, serif`; fs -= 6; } while (x.measureText(d.name).width > 640 && fs > 50); x.fillText(d.name, 500, 290);
    x.font = '500 30px Montserrat, sans-serif'; x.fillText(`Built from ${d.g} NAND gate${d.g === 1 ? '' : 's'}`, 504, 360);
    if (d.g <= d.best) { x.fillStyle = '#e3241b'; x.fillText('The fewest possible', 504, 402); x.fillStyle = '#f0efed'; }
    x.fillStyle = '#a3a19c'; x.font = '500 22px Montserrat, sans-serif'; x.fillText('Graded on every input. Try it yourself:', 504, 470);
    x.fillStyle = '#f0efed'; x.font = '500 24px "JetBrains Mono", monospace'; x.fillText(location.host, 504, 510);
    // a small NAND mark
    x.strokeStyle = '#e3241b'; x.lineWidth = 4; x.beginPath(); x.moveTo(1040, 70); x.lineTo(1090, 70); x.arc(1090, 100, 30, -Math.PI / 2, Math.PI / 2); x.lineTo(1040, 130); x.closePath(); x.stroke();
    x.beginPath(); x.arc(1130, 100, 8, 0, Math.PI * 2); x.stroke();
    return c;
  };

  let box = null, last = null;
  const show = d => {
    last = d;
    if (!box) {
      box = document.createElement('aside'); box.className = 'win'; box.setAttribute('role', 'status');
      box.innerHTML = '<p class="win__k">Level passed</p><p class="win__h"></p><div class="win__row"><button type="button" class="btn btn--fill win__share">Share my pass</button><button type="button" class="win__x" aria-label="Close">×</button></div>';
      document.body.appendChild(box);
      box.querySelector('.win__x').addEventListener('click', () => box.classList.remove('is-on'));
      box.querySelector('.win__share').addEventListener('click', share);
    }
    box.querySelector('.win__h').textContent = `${d.name} from ${d.g} NAND gate${d.g === 1 ? '' : 's'}${d.g <= d.best ? ', the fewest possible' : ''}.`;
    requestAnimationFrame(() => box.classList.add('is-on'));
    clearTimeout(show.t); show.t = setTimeout(() => box.classList.remove('is-on'), 12000);
  };
  const share = async () => {
    const d = last; if (!d) return;
    const text = `I built ${d.name} from ${d.g} NAND gate${d.g === 1 ? '' : 's'} on ChipSchool. Try it:`;
    const blob = await new Promise(r => card(d).toBlob(r, 'image/png'));
    const file = blob && new File([blob], `chipschool-${d.id}.png`, { type: 'image/png' });
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], text, url: d.url });
      if (navigator.share) return await navigator.share({ text, url: d.url });
    } catch (e) { if (e && e.name === 'AbortError') return; }
    if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    try { await navigator.clipboard.writeText(`${text} ${d.url}`); box.querySelector('.win__share').textContent = 'Card saved · link copied'; } catch (e) {}
  };
  addEventListener('lab:pass', e => { if (!e.detail.demo) show(e.detail); });
})();
