/* New Year garland: a wire with coloured bulbs that light up in a running wave.
 *
 *   PDGarland.show('top')       one garland sagging along the whole top edge (the dashboard)
 *   PDGarland.show('corners')   two short garlands in the top corners, the middle stays free (the face)
 *   PDGarland.hide()
 *
 * Drawn as SVG in page pixels (so the bulbs stay round on any screen) and redrawn on resize.
 * The light wave is a CSS animation with a delay per bulb, so it needs no timer of its own.
 */
(function () {
  const css = document.createElement('style');
  css.textContent = `
  #pdGarland { position:fixed; left:0; top:0; width:100%; pointer-events:none; z-index:46; display:none; }
  #pdGarland.on { display:block; }
  #pdGarland svg { display:block; overflow:visible; }
  #pdGarland .bulb { animation: pdGlow 2.6s ease-in-out infinite; }
  #pdGarland .bulb .glass { filter: drop-shadow(0 0 4px var(--c)) drop-shadow(0 0 10px var(--c)); }
  @keyframes pdGlow { 0%,100% { opacity:1; } 45%,60% { opacity:.22; } }
  @media (prefers-reduced-motion: reduce) { #pdGarland .bulb { animation:none; } }`;
  document.head.appendChild(css);

  const COLS = ['#ff3b48', '#ffd23b', '#35f07a', '#3bb8ff', '#ff5ee6', '#ff8a2b'];
  const NS = 'http://www.w3.org/2000/svg';
  let box = null, mode = null;
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  // one sag of wire from (x0, y0) to (x1, y1) hanging down by `sag`; bulbs every `step` px
  function swag(svg, x0, y0, x1, y1, sag, step, start) {
    const cx = (x0 + x1) / 2, cy = Math.max(y0, y1) + sag * 2 - (y0 + y1) / 2;   // quadratic control point: lowest point = sag below the ends
    svg.appendChild(mk('path', { d: `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`, fill: 'none', stroke: '#1e3a24', 'stroke-width': 2.2 }));
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / step));
    let k = start;
    for (let i = 1; i < n; i++, k++) {
      const t = i / n, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;                          // bulbs hang across the wire
      const c = COLS[k % COLS.length];
      const g = mk('g', { class: 'bulb', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang * 0.35).toFixed(1)})` });
      g.style.setProperty('--c', c);
      g.style.animationDelay = (-(k % 12) * 0.22).toFixed(2) + 's';             // a running wave of light
      g.appendChild(mk('rect', { x: -2.6, y: 0, width: 5.2, height: 4.5, rx: 1, fill: '#4b5a50' }));
      g.appendChild(mk('ellipse', { class: 'glass', cx: 0, cy: 10, rx: 4.6, ry: 7, fill: c }));
      g.appendChild(mk('ellipse', { cx: -1.4, cy: 7.5, rx: 1.3, ry: 2.4, fill: '#fff', opacity: .7 }));
      svg.appendChild(g);
    }
    return k;
  }

  function draw() {
    if (!box || !mode) return;
    const W = innerWidth, H = innerHeight;
    box.innerHTML = '';
    const svg = mk('svg', { width: W, height: Math.round(H * 0.4) });
    let k = 0;
    if (mode === 'top') {                     // loops across the top edge, ~260 px each
      const n = Math.max(2, Math.round(W / 260)), w = W / n;
      for (let i = 0; i < n; i++) k = swag(svg, i * w - 4, -2, (i + 1) * w + 4, -2, 9, 26, k);
    } else {                                   // corners: a long loop and a short one on each side
      const a = Math.min(W * 0.3, 340), sag = Math.min(H * 0.16, 70);
      k = swag(svg, -6, -2, a, -2, sag, 24, k);
      k = swag(svg, -6, sag * 0.9, a * 0.42, -2, sag * 0.35, 24, k);
      k = swag(svg, W - a, -2, W + 6, -2, sag, 24, k);
      swag(svg, W - a * 0.42, -2, W + 6, sag * 0.9, sag * 0.35, 24, k);
    }
    box.appendChild(svg);
  }

  function show(m) {
    if (!box) { box = document.createElement('div'); box.id = 'pdGarland'; (document.body || document.documentElement).appendChild(box); }
    if (mode === m && box.classList.contains('on')) return;
    mode = m; box.classList.add('on'); draw();
  }
  function hide() { mode = null; if (box) { box.classList.remove('on'); box.innerHTML = ''; } }
  addEventListener('resize', draw);
  window.PDGarland = { show, hide };
})();
