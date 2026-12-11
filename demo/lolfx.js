// League of Legends scenes for the phone effects: a turret that crumbles, an inhibitor crystal that bursts,
// a drake that is slain and turns into the sigil of its element, the Elder Dragon, Baron rising from his pit,
// the Rift Herald's eye. Our own drawings in the spirit of the game (no game art is used).
// Uses from the page: $, fxTitle, fxSub, wTitle, wShards, wCracks, wPartial.
(() => {
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const eOut = p => 1 - Math.pow(1 - cl(p), 3);
  const eIn = p => Math.pow(cl(p), 2);
  const eInOut = p => { p = cl(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const GOLD = '#c8aa6e', GOLD_D = '#6e5630';
  const mix = (a, b, k) => {                                  // blend two #rrggbb colours (k = share of b)
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = s => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k);
    return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
  };

  // from your side of the map your own team is blue and the enemy red, as in the game
  const ALLY = { c: '#3fa9ff', hi: '#e2f4ff', dark: '#001a3d' };
  const ENEMY = { c: '#ff3d3d', hi: '#ffe1dc', dark: '#3d0000' };
  const ELEM = {
    Fire:     { c: '#ff6a1a', hi: '#ffe08a', dark: '#3a0c00' },
    Water:    { c: '#18c8d8', hi: '#d2fdff', dark: '#00262e' },
    Earth:    { c: '#c98d4a', hi: '#ffe4b8', dark: '#2a1806' },
    Air:      { c: '#b9e3ff', hi: '#ffffff', dark: '#1a2836' },
    Hextech:  { c: '#3fa9ff', hi: '#e6f6ff', dark: '#00183a' },
    Chemtech: { c: '#86ff38', hi: '#eaffd0', dark: '#0d2800' },
    Elder:    { c: '#c7a3ff', hi: '#ffffff', dark: '#1a0933' },
    baron:    { c: '#a24dff', hi: '#f1dcff', dark: '#14002a' },
    herald:   { c: '#b86bff', hi: '#f4e8ff', dark: '#1a0533' },
  };
  const GREY = { c: '#8c949e', hi: '#e6edf3', dark: '#14171b' };

  // which picture: the server says it (e.v); older events and the website demo are guessed from the text
  function variant(e) {
    if (e.v) return e.v;
    const s = ((e.title_en || '') + ' ' + (e.sub_en || '') + ' ' + (e.title || '') + ' ' + (e.sub || '')).toLowerCase();
    if (/baron|барон/.test(s)) return 'baron';
    if (/herald|герольд|herold/.test(s)) return 'herald';
    if (/elder|старійшин|starszy/.test(s)) return 'Elder';
    if (/ocean|океан|ocean/.test(s)) return 'Water';
    if (/mountain|гірськ|górski/.test(s)) return 'Earth';
    if (/cloud|хмарн|chmurn/.test(s)) return 'Air';
    if (/hextech|хекстек/.test(s)) return 'Hextech';
    if (/chemtech|хемтек/.test(s)) return 'Chemtech';
    return 'Fire';
  }

  const FREEZE = (q => q == null ? null : parseFloat(q))(new URLSearchParams(location.search).get('lolfreeze'));

  // ---------------------------------------------------------------- the stage: canvas, dimming, shake, particles, title
  function stage(e, done, dur, build) {
    const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
    c.width = W * DPR; c.height = H * DPR; c.style.display = 'block';
    const g = c.getContext('2d');
    const S = Math.min(H * .6, W * .55);
    const P = [];
    const st = { W, H, S, g, P, u: S / 400, dim: .74, titleAt: 1.2, shakeT: -9, shakeA: 0, shakeL: .3, flashT: -9, flashCol: '#fff', flashA: 0 };
    st.shake = (t, a, l = .35) => { st.shakeT = t; st.shakeA = a * st.u; st.shakeL = l; document.body.classList.remove('fx-shake', 'fx-shake2'); void document.body.offsetWidth; document.body.classList.add(a > 14 ? 'fx-shake2' : 'fx-shake'); };
    st.flash = (t, col, a = .55) => { st.flashT = t; st.flashCol = col; st.flashA = a; };
    st.add = p => { P.push(Object.assign({ age: 0, grav: 0, drag: 0, a0: 1 }, p)); };
    const sc = build(st);
    const title = sc.noTitle ? '' : fxTitle(e), sub = fxSub(e);
    let TT = null, prev = performance.now(), t = 0;
    (function step(now) {
      let dt = Math.min(.05, (now - prev) / 1000); prev = now;
      if (FREEZE != null && t >= FREEZE) dt = 0; else t += dt;           // ?lolfreeze=1.2 holds the scene at that second (for checking a frame)
      const A = t > dur - .45 ? cl((dur - t) / .45) : 1;
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
      g.globalAlpha = st.dim * cl(t / .15) * A; g.fillStyle = '#03050a'; g.fillRect(0, 0, W, H);
      if (sc.tint) {                                                   // a soft light of the scene's colour behind the object
        const gr = g.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, Math.max(W, H) * .6);
        gr.addColorStop(0, rgba(sc.tint, .22)); gr.addColorStop(1, rgba(sc.tint, 0));
        g.globalAlpha = cl(t / .3) * A; g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }
      g.globalAlpha = 1;
      let sx = 0, sy = 0;
      const sk = t - st.shakeT;
      if (sk >= 0 && sk < st.shakeL) { const k = (1 - sk / st.shakeL) * st.shakeA; sx = rnd(-k, k); sy = rnd(-k, k); }
      g.save(); g.translate(sx, sy);
      g.globalAlpha = A; sc.draw(t, dt, A);
      g.globalAlpha = 1; particles(g, P, dt, A);
      g.restore();
      const fk = t - st.flashT;                                         // a flash of light over everything
      if (fk >= 0 && fk < .3) { g.globalAlpha = st.flashA * (1 - fk / .3) * A; g.fillStyle = st.flashCol; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      if (title && t >= st.titleAt) {
        if (!TT) TT = wTitle(title, W, H * .55, sc.spec);
        const p = cl((t - st.titleAt) / .32), s = 1.7 - .7 * eOut(p);
        const y = H * .84;
        g.save(); g.globalAlpha = cl(p * 2.5) * A; g.translate(W / 2, y); g.scale(s, s);
        g.drawImage(TT.cv, -TT.w / 2, -TT.h / 2); g.restore();
        if (sub) {
          const fs = Math.max(12, Math.round(H * .045));
          g.save(); g.globalAlpha = cl((t - st.titleAt - .2) / .3) * A; g.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = sc.spec.text[0]; g.shadowColor = sc.spec.col; g.shadowBlur = fs * .5;
          g.fillText(sub, W / 2, Math.min(H - fs, y + TT.th * .55 + fs * .6)); g.restore();
        }
      }
      if ((t < dur || FREEZE != null) && !e.cut) requestAnimationFrame(step);
      else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; document.body.classList.remove('fx-shake', 'fx-shake2'); done(); }
    })(prev);
  }

  // particles: spark (a streak along its speed), dust (a soft growing puff), chunk (a falling stone),
  // shard (a glowing crystal splinter), orb (a glowing dot that can fly to a target), ring (a growing circle)
  function particles(g, P, dt, A) {
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age > p.life) { P.splice(i, 1); continue; }
      if (p.to && p.age > (p.toAt || 0)) {                             // steer to the target
        const dx = p.to[0] - p.x, dy = p.to[1] - p.y, d = Math.hypot(dx, dy) || 1, k = (p.pull || 900) * dt;
        p.vx += dx / d * k; p.vy += dy / d * k; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt;
        if (d < 8) { P.splice(i, 1); continue; }
      }
      p.vy += p.grav * dt;
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
      if (p.wob) p.vx += Math.sin(p.age * 9 + p.wob) * 60 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.age / p.life, a = p.a0 * A * (p.fadeIn ? cl(p.age / p.fadeIn) : 1);
      if (p.k === 'spark') {
        const sp = Math.hypot(p.vx, p.vy) || 1, len = Math.min(p.len || 40, sp * .05);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * k; g.strokeStyle = p.c; g.lineWidth = p.w * (.4 + .6 * k); g.lineCap = 'round';
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / sp * len, p.y - p.vy / sp * len); g.stroke();
      } else if (p.k === 'dust') {
        p.r += (p.gr || 30) * dt;
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * k * .5; g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      } else if (p.k === 'chunk') {
        p.ang += p.va * dt;
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * cl(k * 3);
        g.save(); g.translate(p.x, p.y); g.rotate(p.ang); g.fillStyle = p.c; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1;
        g.beginPath(); p.pts.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); g.restore();
      } else if (p.k === 'shard') {
        p.ang += p.va * dt;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * cl(k * 2);
        g.save(); g.translate(p.x, p.y); g.rotate(p.ang); g.fillStyle = p.c; g.strokeStyle = p.hi; g.lineWidth = 1;
        g.beginPath(); p.pts.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); g.restore();
      } else if (p.k === 'orb') {
        const r = p.r * (p.grow ? 1 + p.age * p.grow : 1);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * (p.keep ? 1 : k);
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, p.hi || '#ffffff'); gr.addColorStop(.35, p.c); gr.addColorStop(1, rgba(p.c, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
      } else if (p.k === 'ring') {
        const r = p.r0 + p.speed * p.age;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * k; g.strokeStyle = p.c; g.lineWidth = p.w * k + .5;
        g.beginPath(); g.ellipse(p.x, p.y, r, r * (p.flat || 1), 0, 0, TAU); g.stroke();
      }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  // helpers for the effects
  const sparks = (st, x, y, n, v0, v1, cols, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = (o.ang ?? 0) + rnd(-(o.spread ?? Math.PI), o.spread ?? Math.PI), v = rnd(v0, v1) * st.u;
      st.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(cols), w: rnd(1.2, o.w || 3), life: rnd(.25, o.life || .7), grav: (o.grav ?? 500) * st.u, len: (o.len || 40) * st.u });
    }
  };
  const dust = (st, x, y, n, spread, cols, o = {}) => {
    for (let i = 0; i < n; i++) {
      st.add({ k: 'dust', x: x + rnd(-spread, spread), y: y + rnd(-6, 6) * st.u, vx: rnd(-1, 1) * (o.vx || 90) * st.u, vy: -rnd(10, o.up || 70) * st.u,
               r: rnd(.03, .08) * st.S, gr: rnd(15, 45) * st.u, c: pick(cols), life: rnd(1.1, 2.2), age: -rnd(0, o.delay || .2), drag: 1.2 });
    }
  };
  const rock = (st, s) => { const n = 5 + (Math.random() * 3 | 0), pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.3, .3), r = s * rnd(.6, 1); pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return pts; };
  const chunks = (st, x, y, n, cols, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = (o.ang ?? -Math.PI / 2) + rnd(-(o.spread ?? 1.3), o.spread ?? 1.3), v = rnd(o.v0 || 120, o.v1 || 480) * st.u;
      st.add({ k: 'chunk', x: x + rnd(-1, 1) * (o.w || 0), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, pts: rock(st, rnd(3, o.size || 9) * st.u),
               ang: rnd(0, TAU), va: rnd(-9, 9), c: pick(cols), grav: 1300 * st.u, life: rnd(.9, 1.6) });
    }
  };
  const splinter = s => [[0, -s], [s * .35, s * rnd(-.1, .3)], [s * rnd(-.1, .1), s * rnd(.4, .8)], [-s * .3, s * rnd(-.2, .2)]];
  const shards = (st, x, y, n, col, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), v = rnd(o.v0 || 180, o.v1 || 650) * st.u;
      st.add({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 120) * st.u, pts: splinter(rnd(5, o.size || 14) * st.u),
               ang: rnd(0, TAU), va: rnd(-12, 12), c: rgba(col.c, .85), hi: col.hi, grav: (o.grav ?? 700) * st.u, life: rnd(.8, 1.5), drag: .6 });
    }
  };
  const ring = (st, x, y, col, o = {}) => st.add({ k: 'ring', x, y, r0: (o.r0 || 10) * st.u, speed: (o.speed || 700) * st.u, w: (o.w || 8) * st.u, c: col, life: o.life || .6, flat: o.flat || 1, age: -(o.delay || 0) });
  const orb = (st, x, y, col, o = {}) => st.add(Object.assign({ k: 'orb', x, y, vx: 0, vy: 0, r: 20 * st.u, c: col.c, hi: col.hi, life: .5 }, o));

  // a glowing slash across the target (a champion's strike)
  function slash(g, st, x, y, ang, len, p, col) {
    if (p <= 0 || p >= 1) return;
    const a = p < .3 ? p / .3 : 1 - (p - .3) / .7, l = len * eOut(p / .3);
    g.save(); g.translate(x, y); g.rotate(ang); g.globalCompositeOperation = 'lighter';
    for (const [w, c, aa] of [[14, col, .35], [6, col, .8], [2, '#ffffff', 1]]) {
      g.globalAlpha = a * aa; g.fillStyle = c;
      g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(-len / 2 + l / 2, -w * st.u, -len / 2 + l, 0); g.quadraticCurveTo(-len / 2 + l / 2, w * st.u * .3, -len / 2, 0); g.fill();
    }
    g.restore(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- TURRET
  function makeTurret(S, team) {
    const w = Math.ceil(S * .74), h = Math.ceil(S), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), cx = w / 2, u = S;
    const poly = (pts, fill, stroke, lw = 1.5) => {
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
    };
    const vgrad = (y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    const hgrad = (x0, x1, stops) => { const gr = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
    // stone base in two tiers, a gold rim between them
    poly([[cx - .35 * u, h], [cx + .35 * u, h], [cx + .28 * u, .875 * u], [cx - .28 * u, .875 * u]], vgrad(.875 * u, h, '#646a73', '#25282d'), '#111316', 2);
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = Math.max(1, .004 * u);
    g.beginPath(); g.moveTo(cx - .32 * u, .94 * u); g.lineTo(cx + .32 * u, .94 * u); g.stroke();
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(cx + i * .12 * u, .878 * u); g.lineTo(cx + i * .125 * u, .94 * u); g.stroke();
      g.beginPath(); g.moveTo(cx + i * .13 * u + .065 * u, .94 * u); g.lineTo(cx + i * .14 * u + .065 * u, h); g.stroke();
    }
    poly([[cx - .29 * u, .885 * u], [cx + .29 * u, .885 * u], [cx + .27 * u, .868 * u], [cx - .27 * u, .868 * u]], GOLD, GOLD_D, 1);
    poly([[cx - .25 * u, .87 * u], [cx + .25 * u, .87 * u], [cx + .2 * u, .79 * u], [cx - .2 * u, .79 * u]], vgrad(.79 * u, .87 * u, '#5c626b', '#2c3035'), '#111316', 2);
    // the column: tapered dark metal with plates, brass bands and glowing slits
    poly([[cx - .15 * u, .795 * u], [cx + .15 * u, .795 * u], [cx + .095 * u, .35 * u], [cx - .095 * u, .35 * u]],
      hgrad(cx - .15 * u, cx + .15 * u, [[0, '#17191d'], [.3, '#5d646e'], [.55, '#3b4048'], [1, '#121418']]), '#0c0d10', 2);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = Math.max(1, .004 * u);
    for (const f of [-.5, .5]) { g.beginPath(); g.moveTo(cx + f * .15 * u, .795 * u); g.lineTo(cx + f * .095 * u, .35 * u); g.stroke(); }
    for (const [y, hw] of [[.69, .14], [.52, .118], [.4, .104]]) {
      const by = y * u; poly([[cx - hw * u - .012 * u, by], [cx + hw * u + .012 * u, by], [cx + hw * u, by + .026 * u], [cx - hw * u, by + .026 * u]],
        vgrad(by, by + .026 * u, '#f0d898', GOLD_D), '#3a2c12', 1);
    }
    g.save(); g.shadowColor = team.c; g.shadowBlur = .04 * u; g.fillStyle = team.c;
    for (const [y0, y1] of [[.555, .645], [.72, .77]]) { g.fillRect(cx - .011 * u, y0 * u, .022 * u, (y1 - y0) * u); }
    for (const s of [-1, 1]) g.fillRect(cx + s * .07 * u - .007 * u, .57 * u, .014 * u, .06 * u);
    g.restore();
    // side blades curving up beside the column
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(cx + s * .105 * u, .64 * u);
      g.quadraticCurveTo(cx + s * .33 * u, .56 * u, cx + s * .27 * u, .27 * u);
      g.quadraticCurveTo(cx + s * .21 * u, .44 * u, cx + s * .095 * u, .47 * u); g.closePath();
      g.fillStyle = hgrad(cx, cx + s * .33 * u, [[0, '#6c727c'], [1, '#1d2025']]); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = Math.max(1.5, .007 * u); g.stroke();
      g.beginPath(); g.moveTo(cx + s * .12 * u, .6 * u); g.quadraticCurveTo(cx + s * .27 * u, .52 * u, cx + s * .26 * u, .33 * u);
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = Math.max(1, .004 * u); g.stroke();
    }
    // the collar and the claws that hold the crystal
    poly([[cx - .175 * u, .37 * u], [cx + .175 * u, .37 * u], [cx + .13 * u, .315 * u], [cx - .13 * u, .315 * u]], vgrad(.315 * u, .37 * u, '#f3dca0', GOLD_D), '#3a2c12', 1.5);
    for (const s of [-1, -.4, .4, 1]) {
      g.beginPath(); g.moveTo(cx + s * .12 * u, .318 * u);
      g.quadraticCurveTo(cx + s * .22 * u, .2 * u, cx + s * .055 * u, .06 * u);
      g.quadraticCurveTo(cx + s * .13 * u, .19 * u, cx + s * .045 * u, .318 * u); g.closePath();
      g.fillStyle = hgrad(cx, cx + s * .2 * u, [[0, '#8a8f98'], [1, '#2a2d33']]); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = Math.max(1, .005 * u); g.stroke();
    }
    return { cv, w, h, gem: [cx, .2 * u], gemR: .07 * u };
  }

  function drawGem(g, x, y, r, col, glow, a = 1) {
    g.save(); g.globalAlpha *= a;
    g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 4.5 * glow);
    gr.addColorStop(0, rgba(col.c, .55)); gr.addColorStop(1, rgba(col.c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 4.5 * glow, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    const d = g.createLinearGradient(x - r, y - r * 1.3, x + r, y + r * 1.3);
    d.addColorStop(0, col.hi); d.addColorStop(.45, col.c); d.addColorStop(1, col.dark);
    g.fillStyle = d; g.beginPath(); g.moveTo(x, y - r * 1.35); g.lineTo(x + r * .8, y); g.lineTo(x, y + r * 1.35); g.lineTo(x - r * .8, y); g.closePath(); g.fill();
    g.strokeStyle = rgba(col.hi, .8); g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(x, y - r * 1.35); g.lineTo(x, y + r * 1.35); g.moveTo(x - r * .8, y); g.lineTo(x + r * .8, y); g.strokeStyle = rgba('#ffffff', .35); g.stroke();
    g.restore();
  }

  function sceneTurret(st, e) {
    const ours = e.kind === 'l_towerlost', team = ours ? ALLY : ENEMY;
    const { W, H, S, g } = st;
    const T = makeTurret(S, team);
    const ox = W / 2 - T.w / 2, oyEnd = H * .43 - T.h * .55;
    const work = document.createElement('canvas'); work.width = T.w; work.height = T.h;
    const wg = work.getContext('2d');
    const cracks = [];                                   // {lines, t}
    const hits = [.42, .66, .9], BREAK = 1.12;
    let hi = 0, pieces = null;
    st.titleAt = 1.2;
    const strike = ours ? '#ff6a4a' : '#ffd27a';
    function hit(t, i) {
      const px = T.w / 2 + rnd(-.07, .07) * S, py = rnd(.42, .76) * S;
      cracks.push({ lines: wCracks(px, py, 4, S * .2, .55), t });
      const from = i % 2 ? 1 : -1;                        // a bolt flies in from a side
      sparks(st, ox + px, oyEnd + py, 18, 150, 520, [strike, '#ffffff', team.c], { ang: from > 0 ? Math.PI : 0, spread: 1.1, grav: 400 });
      orb(st, ox + px, oyEnd + py, { c: strike, hi: '#ffffff' }, { r: 34 * st.u, life: .25 });
      chunks(st, ox + px, oyEnd + py, 5, ['#4a4f57', '#3a3e45', '#666c75'], { ang: from > 0 ? Math.PI * 1.2 : -Math.PI * .2, spread: .6, size: 6 });
      st.shake(t, 7 + i * 3, .25);
    }
    function breakIt(t) {
      pieces = wShards(T, 6, 10);
      for (const s of pieces) {
        const base = s.cy > T.h * .8;                     // the stone base stays: only the column falls
        if (base) { s.t0 = 1e9; continue; }
        const side = (s.cx - T.w / 2) / T.w;
        s.t0 = BREAK + (s.cy / T.h) * .22 + rnd(0, .05);  // the head goes first, the column follows
        s.vx = side * rnd(180, 420) * st.u + rnd(-40, 40) * st.u; s.vy = -rnd(0, 160) * st.u;
        s.va = rnd(-3, 3); s.grav = 1500 * st.u;
      }
      const gx = ox + T.gem[0], gy = oyEnd + T.gem[1];
      shards(st, gx, gy, 22, team, { size: 16, v1: 760 });
      ring(st, gx, gy, team.c, { speed: 900, w: 10, life: .5 });
      orb(st, gx, gy, team, { r: 80 * st.u, life: .35, grow: 3 });
      sparks(st, gx, gy, 40, 300, 900, [team.c, team.hi, '#ffffff'], { grav: 300 });
      dust(st, W / 2, oyEnd + .85 * S, 34, .34 * S, ['#5b6067', '#40444a', '#7a7f86'], { up: 80, delay: .35, vx: 120 });
      chunks(st, W / 2, oyEnd + .55 * S, 26, ['#4a4f57', '#3a3e45', '#666c75', GOLD_D], { spread: 1.6, w: .1 * S, size: 11 });
      st.shake(t, 22, .7); st.flash(t, team.c, .35);
    }
    return {
      tint: team.c,
      spec: ours ? { col: '#ff3b30', edge: '#000000', text: ['#eeeeee', '#d0443a'] } : { col: GOLD, edge: '#1e2328', text: ['#f0e6d2', '#c8aa6e'] },
      draw(t) {
        const inP = eOut(t / .35), oy = oyEnd + (1 - inP) * H * .06;
        while (hi < hits.length && t >= hits[hi]) { hit(t, hi); hi++; }
        if (t >= BREAK && !pieces) breakIt(t);
        // the turret with its cracks (the cracks glow with the team colour, as if the crystal's light leaks out)
        wg.clearRect(0, 0, T.w, T.h); wg.globalCompositeOperation = 'source-over'; wg.drawImage(T.cv, 0, 0);
        wg.globalCompositeOperation = 'source-atop'; wg.lineCap = 'round';
        for (const c of cracks) {
          const k = eOut((t - c.t) / .18);
          for (const L of c.lines) {
            const kk = cl((k - L.start) / (1 - L.start || 1));
            wg.strokeStyle = 'rgba(0,0,0,.85)'; wg.lineWidth = Math.max(2, S * .012); wPartial(wg, L.pts, kk);
            wg.strokeStyle = team.c; wg.lineWidth = Math.max(1, S * .004); wPartial(wg, L.pts, kk);
          }
        }
        wg.globalCompositeOperation = 'source-over';
        g.globalAlpha *= cl(t / .2);
        if (!pieces) {
          g.drawImage(work, ox, oy);
          const flick = hi ? .55 + .45 * Math.random() : 1, pulse = 1 + .12 * Math.sin(t * 10);
          drawGem(g, ox + T.gem[0], oy + T.gem[1], T.gemR, team, pulse, flick);
        } else {
          for (const s of pieces) {
            const tt = t - s.t0;
            if (tt > 0) { s.x = s.vx * tt; s.y = s.vy * tt + s.grav * tt * tt / 2; s.a = s.va * tt; }
            const fade = tt > 0 ? cl(1 - (tt - .5) / .5) : 1;
            if (fade <= 0) continue;
            g.save(); g.globalAlpha *= fade; g.translate(ox + s.cx + (s.x || 0), oy + s.cy + (s.y || 0)); g.rotate(s.a || 0);
            g.beginPath(); s.p.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
            g.drawImage(work, -s.cx, -s.cy); g.restore();
          }
        }
      },
    };
  }

  // ---------------------------------------------------------------- INHIBITOR
  function sceneInhib(st, e) {
    const ours = e.kind === 'l_inhiblost', team = ours ? ALLY : ENEMY;
    const { W, H, S, g } = st;
    const bx = W / 2, by = H * .66, BREAK = 1.15;
    const cracks = [];
    const hits = [.4, .62, .84];
    let hi = 0, broken = false, spin = 0;
    st.titleAt = 1.25;
    function pedestal(dead) {
      const rx = .34 * S, ry = .075 * S;
      // the side of the dais
      const sg = g.createLinearGradient(0, by, 0, by + .09 * S); sg.addColorStop(0, '#4c5159'); sg.addColorStop(1, '#1c1e22');
      g.fillStyle = sg; g.beginPath(); g.ellipse(bx, by + .09 * S, rx, ry, 0, 0, Math.PI); g.lineTo(bx - rx, by); g.ellipse(bx, by, rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
      const tg = g.createLinearGradient(0, by - ry, 0, by + ry); tg.addColorStop(0, '#7a8089'); tg.addColorStop(1, '#3a3e45');
      g.fillStyle = tg; g.beginPath(); g.ellipse(bx, by, rx, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = Math.max(2, .008 * S); g.beginPath(); g.ellipse(bx, by, rx * .97, ry * .97, 0, 0, TAU); g.stroke();
      g.strokeStyle = dead ? '#3a3f46' : team.c; g.lineWidth = Math.max(1.5, .005 * S); g.setLineDash([.03 * S, .02 * S]);
      g.lineDashOffset = -spin * 40; g.beginPath(); g.ellipse(bx, by, rx * .7, ry * .7, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 6; i++) {                                 // four stone teeth around the edge
        const a = i / 6 * TAU + .3, x = bx + Math.cos(a) * rx * .88, y = by + Math.sin(a) * ry * .88;
        if (Math.sin(a) < -.2) continue;
        g.fillStyle = '#5a6068'; g.strokeStyle = '#15171a'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x - .025 * S, y); g.lineTo(x, y - .07 * S); g.lineTo(x + .025 * S, y); g.closePath(); g.fill(); g.stroke();
      }
    }
    function crystal(x, y, hgt, wid, ang, flick) {
      // light beam from the dais to the crystal
      const bg = g.createLinearGradient(0, y, 0, by); bg.addColorStop(0, rgba(team.c, .0)); bg.addColorStop(1, rgba(team.c, .35 * flick));
      g.fillStyle = bg; g.beginPath(); g.moveTo(x - wid * .5, y); g.lineTo(x + wid * .5, y); g.lineTo(x + wid * 1.2, by); g.lineTo(x - wid * 1.2, by); g.closePath(); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(x, y, 0, x, y, hgt * 1.1); gr.addColorStop(0, rgba(team.c, .5 * flick)); gr.addColorStop(1, rgba(team.c, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, hgt * 1.1, 0, TAU); g.fill(); g.restore();
      // an octahedron turning around its axis: faces drawn back to front, lit from the upper left
      const top = [x, y - hgt / 2], bot = [x, y + hgt / 2], eq = [];
      for (let k = 0; k < 4; k++) { const a = ang + k * Math.PI / 2; eq.push({ x: x + Math.cos(a) * wid, y: y + Math.sin(a) * wid * .18, d: Math.sin(a), a }); }
      const faces = [];
      for (let k = 0; k < 4; k++) {
        const A = eq[k], B = eq[(k + 1) % 4], d = (A.d + B.d) / 2, mid = (A.a + B.a) / 2 + (k === 3 ? Math.PI : 0);
        const light = .5 + .5 * Math.cos(mid - 2.4);
        faces.push({ pts: [top, [A.x, A.y], [B.x, B.y]], d, light: light });
        faces.push({ pts: [bot, [A.x, A.y], [B.x, B.y]], d, light: light * .55 });
      }
      faces.sort((p, q) => p.d - q.d);
      for (const f of faces) {
        g.beginPath(); f.pts.forEach(([px, py], j) => j ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath();
        g.fillStyle = team.dark; g.fill();
        g.globalAlpha = .35 + .65 * f.light * flick; g.fillStyle = team.c; g.fill();
        g.globalAlpha = .45 * Math.pow(f.light, 3) * flick; g.fillStyle = team.hi; g.fill();
        g.globalAlpha = 1; g.strokeStyle = rgba(team.hi, .55); g.lineWidth = 1; g.stroke();
      }
      // cracks in the crystal
      g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.5, S * .005); g.lineCap = 'round'; g.shadowColor = team.c; g.shadowBlur = 8;
      for (const c of cracks) { const k = eOut((g._t - c.t) / .15); for (const L of c.lines) wPartial(g, L.pts.map(([px, py]) => [x + px, y + py]), cl((k - L.start) / (1 - L.start || 1))); }
      g.restore();
    }
    return {
      tint: team.c,
      spec: ours ? { col: '#ff3b30', edge: '#000000', text: ['#eeeeee', '#d0443a'] } : { col: GOLD, edge: '#1e2328', text: ['#f0e6d2', '#c8aa6e'] },
      draw(t, dt) {
        g._t = t;
        const inP = eOut(t / .35), hgt = .4 * S, wid = .13 * S;
        const cy = by - .36 * S + Math.sin(t * 2.4) * .015 * S - (1 - inP) * .05 * S;
        spin += dt * (hi ? 2.5 + hi * 1.5 : 1);
        while (hi < hits.length && t >= hits[hi]) {
          cracks.push({ t, lines: wCracks(rnd(-.3, .3) * wid, rnd(-.25, .25) * hgt, 3, hgt * .35, .5) });
          sparks(st, bx + rnd(-.5, .5) * wid, cy + rnd(-.2, .2) * hgt, 16, 150, 480, [team.c, team.hi, '#ffffff'], { grav: 300 });
          st.shake(t, 6 + hi * 3, .22); hi++;
        }
        g.globalAlpha *= cl(t / .2);
        pedestal(broken);
        if (t >= BREAK && !broken) {
          broken = true;
          shards(st, bx, cy, 36, team, { size: 20, v1: 820, up: 200 });
          ring(st, bx, cy, team.c, { speed: 1000, w: 12, life: .55 });
          ring(st, bx, by, team.c, { speed: 700, w: 8, life: .6, flat: .22 });
          orb(st, bx, cy, team, { r: 110 * st.u, life: .4, grow: 3 });
          sparks(st, bx, cy, 50, 300, 1000, [team.c, team.hi, '#ffffff'], { grav: 250 });
          for (let i = 0; i < 18; i++) orb(st, bx + rnd(-.1, .1) * S, cy, team, { r: rnd(4, 9) * st.u, vx: rnd(-60, 60) * st.u, vy: -rnd(80, 260) * st.u, life: rnd(.8, 1.6), drag: .8 });
          st.shake(t, 20, .6); st.flash(t, team.c, .4);
        }
        if (!broken) crystal(bx, cy, hgt, wid, spin, hi ? .6 + .4 * Math.random() : 1);
      },
    };
  }

  // ---------------------------------------------------------------- DRAGON (drakes and the Elder Dragon)
  // facing left; s = size; flap: -0.6 (wings down) .. 1 (wings up)
  function drawDragon(g, x, y, s, flap, col, a, elder) {
    g.save(); g.translate(x, y); g.globalAlpha *= a;
    const base = mix(col.c, '#0a0a0c', .55), belly = mix(col.c, '#ffffff', .1);
    const body = g.createLinearGradient(0, -s * .2, 0, s * .2);
    body.addColorStop(0, base); body.addColorStop(.55, mix(col.c, '#0a0a0c', .3)); body.addColorStop(1, belly);
    const rim = col.hi;
    function wing(k, dx, dy, shade) {
      const P = ([px, py]) => [dx + px * s, dy + py * s * k];
      const sh = P([0, 0]), wr = P([.18, -.55]), f1 = P([-.34, -.86]), f2 = P([.2, -1.02]), f3 = P([.62, -.74]), tr = P([.42, -.04]);
      g.beginPath(); g.moveTo(...sh); g.lineTo(...wr); g.lineTo(...f1);
      g.quadraticCurveTo(...P([-.02, -.68]), ...f2); g.quadraticCurveTo(...P([.36, -.66]), ...f3); g.quadraticCurveTo(...P([.44, -.32]), ...tr); g.closePath();
      const wg = g.createLinearGradient(sh[0], sh[1], f2[0], f2[1]); wg.addColorStop(0, rgba(mix(col.c, '#0a0a0c', .5), .95)); wg.addColorStop(1, rgba(col.c, shade));
      g.fillStyle = wg; g.fill();
      g.strokeStyle = rgba(col.hi, .5); g.lineWidth = Math.max(1, s * .012);
      g.beginPath(); g.moveTo(...sh); g.lineTo(...wr); g.lineTo(...f1); g.moveTo(...wr); g.lineTo(...f2); g.moveTo(...wr); g.lineTo(...f3); g.stroke();
    }
    wing(flap * .85 - .1, .02 * s, -.12 * s, .35);              // the far wing, behind the body
    // tail: a tapering curve with a spike
    const tail = t => { const u = 1 - t; return [u * u * .32 * s + 2 * u * t * .85 * s + t * t * 1.3 * s, u * u * .02 * s + 2 * u * t * .22 * s + t * t * (-.08 + Math.sin(g._t * 3) * .05) * s]; };
    g.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const [x0, y0] = tail(i / 14), [x1, y1] = tail((i + 1) / 14);
      g.strokeStyle = base; g.lineWidth = s * (.13 - .11 * i / 14); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    const [tx, ty] = tail(1);
    g.fillStyle = rim; g.beginPath(); g.moveTo(tx - .02 * s, ty - .04 * s); g.lineTo(tx + .14 * s, ty); g.lineTo(tx - .02 * s, ty + .04 * s); g.closePath(); g.fill();
    // neck and body
    g.strokeStyle = base; g.lineWidth = s * .15;
    g.beginPath(); g.moveTo(-.25 * s, -.06 * s); g.quadraticCurveTo(-.58 * s, .02 * s, -.74 * s, -.27 * s); g.stroke();
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, .4 * s, .17 * s, -.08, 0, TAU); g.fill();
    g.save(); g.shadowColor = rim; g.shadowBlur = s * .12; g.strokeStyle = rgba(rim, .9); g.lineWidth = Math.max(1.5, s * .014);
    g.beginPath(); g.ellipse(0, 0, .4 * s, .17 * s, -.08, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.beginPath(); g.moveTo(-.25 * s, -.12 * s); g.quadraticCurveTo(-.55 * s, -.06 * s, -.7 * s, -.33 * s); g.stroke(); g.restore();
    // spines along the back
    g.fillStyle = rim;
    for (let i = 0; i < 6; i++) { const px = -.3 * s + i * .12 * s, py = -.16 * s + Math.abs(i - 2) * .01 * s; g.beginPath(); g.moveTo(px - .03 * s, py + .02 * s); g.lineTo(px + .01 * s, py - .08 * s); g.lineTo(px + .04 * s, py + .02 * s); g.closePath(); g.fill(); }
    // legs tucked under
    g.strokeStyle = base; g.lineWidth = s * .06;
    g.beginPath(); g.moveTo(-.18 * s, .1 * s); g.lineTo(-.24 * s, .24 * s); g.lineTo(-.32 * s, .26 * s); g.moveTo(.2 * s, .1 * s); g.lineTo(.18 * s, .25 * s); g.lineTo(.1 * s, .28 * s); g.stroke();
    // head: snout, jaw, horns and a glowing eye
    g.fillStyle = base;
    g.beginPath(); g.moveTo(-.68 * s, -.4 * s); g.lineTo(-.86 * s, -.4 * s); g.lineTo(-1.04 * s, -.27 * s); g.lineTo(-.9 * s, -.22 * s); g.lineTo(-.98 * s, -.17 * s); g.lineTo(-.78 * s, -.18 * s); g.lineTo(-.68 * s, -.24 * s); g.closePath(); g.fill();
    g.strokeStyle = rgba(rim, .9); g.lineWidth = Math.max(1.5, s * .012); g.stroke();
    g.fillStyle = rim;
    for (const [hx, hy, ex, ey] of [[-.74, -.4, -.5, -.56], [-.8, -.4, -.64, -.6]].concat(elder ? [[-.7, -.36, -.42, -.46], [-.86, -.4, -.78, -.66]] : [])) {
      g.beginPath(); g.moveTo(hx * s, hy * s); g.quadraticCurveTo((hx + ex) / 2 * s, (hy - .02) * s, ex * s, ey * s); g.lineTo((hx + .05) * s, (hy + .02) * s); g.closePath(); g.fill();
    }
    g.save(); g.globalCompositeOperation = 'lighter';
    const eg = g.createRadialGradient(-.88 * s, -.31 * s, 0, -.88 * s, -.31 * s, .07 * s); eg.addColorStop(0, '#ffffff'); eg.addColorStop(.3, col.hi); eg.addColorStop(1, rgba(col.c, 0));
    g.fillStyle = eg; g.beginPath(); g.arc(-.88 * s, -.31 * s, .07 * s, 0, TAU); g.fill(); g.restore();
    wing(flap, -.12 * s, -.1 * s, .7);                             // the near wing, over the body
    g.restore();
  }

  // the sigil of an element (and of Baron / the Herald): a ring that draws itself, a turning dashed ring, a glyph
  function drawSigil(g, x, y, R, kind, col, p, t) {
    if (p <= 0) return;
    g.save(); g.translate(x, y);
    g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.8); gl.addColorStop(0, rgba(col.c, .45 * p)); gl.addColorStop(1, rgba(col.c, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, R * 1.8, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.shadowColor = col.c; g.shadowBlur = R * .25; g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = col.hi; g.lineWidth = R * .06;
    g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + TAU * eOut(p)); g.stroke();
    g.strokeStyle = rgba(col.c, .9); g.lineWidth = R * .03; g.setLineDash([R * .12, R * .08]); g.lineDashOffset = -t * R * .4;
    g.beginPath(); g.arc(0, 0, R * .84, 0, TAU); g.stroke(); g.setLineDash([]);
    const q = cl((p - .35) / .65);
    if (q <= 0) { g.restore(); return; }
    g.globalAlpha *= q; g.scale(.6 + .4 * eOut(q), .6 + .4 * eOut(q));
    g.fillStyle = rgba(col.c, .55); g.strokeStyle = col.hi; g.lineWidth = R * .07;
    const r = R * .55;
    g.beginPath();
    if (kind === 'Fire') {
      g.moveTo(0, -r); g.bezierCurveTo(r * .5, -r * .4, r * .7, r * .1, r * .45, r * .55); g.quadraticCurveTo(0, r * .95, -r * .45, r * .55);
      g.bezierCurveTo(-r * .75, r * .1, -r * .3, -r * .2, -r * .15, -r * .55); g.quadraticCurveTo(-r * .05, -r * .2, 0, -r); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, -r * .2); g.quadraticCurveTo(r * .3, r * .2, 0, r * .55); g.quadraticCurveTo(-r * .3, r * .2, 0, -r * .2); g.fillStyle = col.hi; g.fill();
    } else if (kind === 'Water') {
      g.moveTo(0, -r); g.bezierCurveTo(r * .6, -r * .2, r * .75, r * .3, 0, r * .8); g.bezierCurveTo(-r * .75, r * .3, -r * .6, -r * .2, 0, -r); g.fill(); g.stroke();
      g.beginPath(); for (let i = 0; i <= 20; i++) { const xx = -r * .45 + i / 20 * r * .9, yy = r * .25 + Math.sin(i / 20 * TAU * 1.5 + t * 4) * r * .08; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
    } else if (kind === 'Earth') {
      g.moveTo(-r * .9, r * .6); g.lineTo(-r * .2, -r * .7); g.lineTo(r * .1, -r * .1); g.lineTo(r * .35, -r * .45); g.lineTo(r * .9, r * .6); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-r * .42, -r * .26); g.lineTo(-r * .2, -r * .36); g.lineTo(-r * .02, -r * .26); g.stroke();
    } else if (kind === 'Air') {
      g.fillStyle = 'transparent';
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, r * (.35 + k * .25), k * 2.1 + t * 2, k * 2.1 + t * 2 + 3.6); g.stroke(); }
    } else if (kind === 'Hextech') {
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU - Math.PI / 2; k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(r * .1, -r * .6); g.lineTo(-r * .25, r * .05); g.lineTo(r * .05, r * .05); g.lineTo(-r * .1, r * .6); g.lineTo(r * .3, -r * .1); g.lineTo(0, -r * .1); g.closePath(); g.fillStyle = col.hi; g.fill();
    } else if (kind === 'Chemtech') {
      g.moveTo(-r * .2, -r * .8); g.lineTo(r * .2, -r * .8); g.lineTo(r * .2, -r * .3); g.lineTo(r * .65, r * .6); g.quadraticCurveTo(r * .7, r * .8, r * .45, r * .8);
      g.lineTo(-r * .45, r * .8); g.quadraticCurveTo(-r * .7, r * .8, -r * .65, r * .6); g.lineTo(-r * .2, -r * .3); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = col.hi; for (const [bx, by, br] of [[-.15, .45, .12], [.2, .3, .09], [0, .05, .06]]) { g.beginPath(); g.arc(bx * r, (by - Math.sin(t * 3 + bx * 9) * .05) * r, br * r, 0, TAU); g.fill(); }
    } else if (kind === 'Elder') {
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU - Math.PI / 2, rr = k % 2 ? r * .42 : r; k ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke();
    } else if (kind === 'baron') {
      for (const dx of [-.42, 0, .42]) { g.moveTo((dx - .12) * r, -r * .8); g.quadraticCurveTo((dx + .22) * r, 0, (dx - .05) * r, r * .8); g.quadraticCurveTo((dx + .05) * r, 0, (dx - .12) * r, -r * .8); }
      g.fill(); g.stroke();
    } else {                                                        // herald: an eye
      g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * .9, r, 0); g.quadraticCurveTo(0, r * .9, -r, 0); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, 0, r * .16, r * .38, 0, 0, TAU); g.fillStyle = col.hi; g.fill();
    }
    g.restore();
  }

  // particles of an element: fire rises, water drips, earth falls, wind streaks, hextech crackles, chemtech bubbles
  function elemBit(st, kind, col, x, y, o = {}) {
    const u = st.u;
    if (kind === 'Fire' || kind === 'Elder') st.add({ k: 'orb', x, y, vx: rnd(-40, 40) * u, vy: -rnd(40, 160) * u, r: rnd(5, 11) * u, c: col.c, hi: col.hi, life: rnd(.4, .9), drag: .5, ...o });
    else if (kind === 'Water') st.add({ k: 'orb', x, y, vx: rnd(-50, 50) * u, vy: rnd(-40, 60) * u, grav: 500 * u, r: rnd(4, 8) * u, c: col.c, hi: col.hi, life: rnd(.5, 1), ...o });
    else if (kind === 'Earth') st.add({ k: 'chunk', x, y, vx: rnd(-60, 60) * u, vy: rnd(-60, 40) * u, grav: 900 * u, pts: rock(st, rnd(3, 7) * u), ang: rnd(0, TAU), va: rnd(-8, 8), c: pick(['#8a5a2a', '#6a4520', '#b07a40']), life: rnd(.6, 1), ...o });
    else if (kind === 'Air') st.add({ k: 'spark', x, y, vx: rnd(-260, -120) * u, vy: rnd(-30, 30) * u, c: pick([col.c, '#ffffff']), w: rnd(1, 2.5), life: rnd(.3, .6), len: 60 * u, ...o });
    else if (kind === 'Hextech') st.add({ k: 'spark', x, y, vx: rnd(-200, 200) * u, vy: rnd(-200, 200) * u, c: pick([col.c, col.hi, '#ffffff']), w: rnd(1, 2.5), life: rnd(.15, .35), len: 18 * u, ...o });
    else st.add({ k: 'orb', x, y, vx: rnd(-30, 30) * u, vy: -rnd(30, 120) * u, wob: rnd(0, 6), r: rnd(4, 9) * u, c: col.c, hi: col.hi, life: rnd(.6, 1.2), ...o });
  }

  function sceneDragon(st, e) {
    const lost = e.kind === 'l_objlost', v = variant(e), elder = v === 'Elder';
    const col = ELEM[v] || ELEM.Fire, look = lost ? { c: '#7d8792', hi: '#c9d1d9', dark: col.dark } : col;
    const { W, H, S, g } = st;
    const s = S * (elder ? .58 : .5), sigX = W / 2, sigY = H * .42, sigR = S * .28;
    const DIE = 1.25;
    let dead = false, sigP = 0;
    st.titleAt = lost ? .9 : 1.45;
    st.dim = lost ? .62 : .74;
    const pos = t => {
      if (t < 1) { const p = eOut(t); return [W * 1.2 + (W * .52 - W * 1.2) * p, H * .2 + (H * .42 - H * .2) * p - Math.sin(p * Math.PI) * H * .06]; }
      if (lost && t > 1.05) { const p = eIn((t - 1.05) / .8); return [W * .52 - p * W * .85, H * .42 - p * H * .55]; }
      return [W * .52, H * .42 + Math.sin(t * 3) * H * .012];
    };
    return {
      tint: look.c,
      spec: lost ? { col: '#8b949e', edge: '#000000', text: ['#e6edf3', '#6e7681'] } : { col: col.c, edge: col.dark, text: [col.hi, col.c] },
      draw(t, dt) {
        const [x, y] = pos(t);
        const flap = Math.sin(t * (t < 1 ? 11 : 7)) * .8 + .2;
        if (!dead && dt > 0 && Math.random() < .9) elemBit(st, v, look, x + s * rnd(.3, 1.2), y + s * rnd(-.1, .1));   // a trail of its element
        if (!lost && t >= DIE && !dead) {
          dead = true;
          st.shake(t, elder ? 24 : 16, .55); st.flash(t, '#ffffff', .5);
          ring(st, x, y, col.c, { speed: 900, w: 10, life: .55 });
          for (let i = 0; i < (elder ? 140 : 100); i++) {        // the body turns into its element and streams into the sigil
            const px = x + rnd(-1, 1.2) * s, py = y + rnd(-.5, .3) * s;
            st.add({ k: 'orb', x: px, y: py, vx: rnd(-200, 200) * st.u, vy: rnd(-200, 120) * st.u, r: rnd(4, 10) * st.u, c: col.c, hi: col.hi,
                     life: 2.5, to: [sigX, sigY], toAt: rnd(.15, .45), pull: rnd(1400, 2400), drag: 1 });
          }
          for (let i = 0; i < 40; i++) elemBit(st, v, col, x + rnd(-1, 1) * s, y + rnd(-.4, .3) * s, { life: rnd(.8, 1.4) });
        }
        if (dead) sigP = cl((t - DIE - .45) / .6);
        g._t = t;
        const a = dead ? cl(1 - (t - DIE) / .35) : cl(t / .15);
        if (a > 0) drawDragon(g, x, y, s, flap, look, a, elder);
        if (!lost && t >= DIE - .12 && t < DIE + .4) {            // three slashes across it
          for (let i = 0; i < 3; i++) slash(g, st, x - s * .1 + (i - 1) * s * .25, y - s * .1, -.9 + i * .15, s * 1.6, (t - (DIE - .12) - i * .06) / .3, col.hi);
        }
        if (sigP > 0) {
          drawSigil(g, sigX, sigY, sigR * (1 + .03 * Math.sin(t * 6)), v, col, sigP, t);
          if (dt > 0 && Math.random() < .5) elemBit(st, v, col, sigX + rnd(-1, 1) * sigR, sigY + rnd(-1, 1) * sigR * .6);
        }
      },
    };
  }

  // ---------------------------------------------------------------- BARON NASHOR: a great serpent rises from his pit
  function sceneBaron(st, e) {
    const lost = e.kind === 'l_objlost', col = ELEM.baron, look = lost ? GREY : col;
    const { W, H, S, g } = st;
    const pitX = W / 2, pitY = H * .7, rx = .38 * S, ry = .085 * S;
    const DIE = 1.55;
    let dead = false, eyesA = 1;
    st.titleAt = lost ? 1.0 : 1.7;
    const rise = t => lost ? eOut(t / .7) * (1 - eIn((t - 1.2) / .7)) : (t < DIE ? eOut(t / .9) : 1 - eIn((t - DIE - .1) / .7));
    function pit(front) {
      if (!front) {
        const gr = g.createRadialGradient(pitX, pitY, 0, pitX, pitY, rx); gr.addColorStop(0, rgba(look.c, .55)); gr.addColorStop(.6, '#12051f'); gr.addColorStop(1, '#050208');
        g.fillStyle = gr; g.beginPath(); g.ellipse(pitX, pitY, rx, ry, 0, 0, TAU); g.fill();
      } else {
        g.save(); g.shadowColor = look.c; g.shadowBlur = .05 * S; g.strokeStyle = rgba(look.c, .9); g.lineWidth = Math.max(2, .012 * S);
        g.beginPath(); g.ellipse(pitX, pitY, rx, ry, 0, 0, Math.PI); g.stroke(); g.restore();
        g.fillStyle = '#26282d'; g.strokeStyle = '#0d0e10'; g.lineWidth = 1.5;
        for (let i = 0; i <= 8; i++) {                         // rocks on the front lip
          const a = Math.PI * (i / 8), px = pitX + Math.cos(a) * rx * 1.02, py = pitY + Math.sin(a) * ry * 1.05;
          g.beginPath(); g.ellipse(px, py, .05 * S, .025 * S, 0, 0, TAU); g.fill(); g.stroke();
        }
      }
    }
    function serpent(t, r) {
      if (r <= 0) return;
      const hx = pitX - .1 * S + Math.sin(t * 2.2) * .02 * S, hy = pitY - r * .62 * S;
      const P0 = [pitX + .06 * S, pitY + .05 * S], P1 = [pitX + .3 * S, pitY - r * .22 * S], P2 = [pitX - .3 * S, pitY - r * .42 * S], P3 = [hx, hy];
      const B = (k, i) => { const u = 1 - k; return u * u * u * P0[i] + 3 * u * u * k * P1[i] + 3 * u * k * k * P2[i] + k * k * k * P3[i]; };
      g.save();
      g.beginPath(); g.rect(0, 0, W, pitY); g.ellipse(pitX, pitY, rx, ry, 0, 0, Math.PI); g.clip();   // only what is out of the pit
      const N = 26;
      for (let i = 0; i <= N - 2; i++) {                    // the neck stops under the head
        const k = i / N, x = B(k, 0), y = B(k, 1), rad = (.12 - .05 * k) * S;
        const gr = g.createRadialGradient(x - rad * .3, y - rad * .3, rad * .1, x, y, rad);
        gr.addColorStop(0, lost ? '#5a5f66' : '#6a3aa8'); gr.addColorStop(.7, '#1c0d33'); gr.addColorStop(1, '#0a0412');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
        if (i % 3 === 1 && i < N - 2) {                         // plates on its back
          const nx = B(Math.min(1, k + .01), 0) - x, ny = B(Math.min(1, k + .01), 1) - y, d = Math.hypot(nx, ny) || 1, px = -ny / d, py = nx / d;
          g.fillStyle = look.c; g.beginPath(); g.moveTo(x + px * rad * .7 - nx / d * rad * .3, y + py * rad * .7 - ny / d * rad * .3);
          g.lineTo(x + px * rad * 1.6, y + py * rad * 1.6); g.lineTo(x + px * rad * .7 + nx / d * rad * .3, y + py * rad * .7 + ny / d * rad * .3); g.closePath(); g.fill();
        }
      }
      // the head: a heavy wedge with a crest, glowing eyes and an open maw
      const ang = Math.atan2(B(1, 1) - B(.95, 1), B(1, 0) - B(.95, 0)), hs = .2 * S, open = .4 + .25 * Math.sin(t * 5);
      g.translate(hx, hy); g.rotate(ang + Math.PI);
      g.fillStyle = '#16092a'; g.strokeStyle = rgba(look.c, .9); g.lineWidth = Math.max(1.5, .008 * S);
      g.beginPath(); g.moveTo(.2 * hs, -.55 * hs); g.lineTo(1.3 * hs, -.25 * hs); g.lineTo(1.45 * hs, .02 * hs); g.lineTo(.2 * hs, .1 * hs); g.closePath(); g.fill(); g.stroke();
      g.save(); g.rotate(open * .5);
      g.beginPath(); g.moveTo(.2 * hs, .05 * hs); g.lineTo(1.25 * hs, .12 * hs); g.lineTo(.3 * hs, .45 * hs); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f3e8ff'; for (let i = 0; i < 5; i++) { const px = (.4 + i * .17) * hs; g.beginPath(); g.moveTo(px, .1 * hs); g.lineTo(px + .05 * hs, -.05 * hs); g.lineTo(px + .1 * hs, .11 * hs); g.closePath(); g.fill(); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter';
      const mg = g.createRadialGradient(.7 * hs, .1 * hs, 0, .7 * hs, .1 * hs, .6 * hs); mg.addColorStop(0, rgba(look.hi, .7 * open)); mg.addColorStop(1, rgba(look.c, 0));
      g.fillStyle = mg; g.beginPath(); g.arc(.7 * hs, .1 * hs, .6 * hs, 0, TAU); g.fill(); g.restore();
      g.fillStyle = look.c;
      for (const [cx2, cy2, ex, ey] of [[.25, -.5, -.35, -1.05], [.5, -.45, .05, -1.15], [.75, -.38, .5, -.95]]) {
        g.beginPath(); g.moveTo(cx2 * hs, cy2 * hs); g.quadraticCurveTo((cx2 + ex) / 2 * hs - .1 * hs, (cy2 + ey) / 2 * hs, ex * hs, ey * hs); g.lineTo((cx2 + .15) * hs, (cy2 + .02) * hs); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'lighter'; g.globalAlpha *= eyesA;
      for (const [ex, ey] of [[.75, -.3], [.95, -.24], [.58, -.33]]) {
        const eg = g.createRadialGradient(ex * hs, ey * hs, 0, ex * hs, ey * hs, .09 * hs); eg.addColorStop(0, '#ffffff'); eg.addColorStop(.4, lost ? '#c9d1d9' : '#ff6bff'); eg.addColorStop(1, 'rgba(255,0,255,0)');
        g.fillStyle = eg; g.beginPath(); g.arc(ex * hs, ey * hs, .09 * hs, 0, TAU); g.fill();
      }
      g.restore();
      return [hx, hy];
    }
    return {
      tint: look.c,
      spec: lost ? { col: '#8b949e', edge: '#000000', text: ['#e6edf3', '#6e7681'] } : { col: col.c, edge: col.dark, text: [col.hi, col.c] },
      draw(t, dt) {
        g._dt = dt;
        g.globalAlpha *= cl(t / .2);
        pit(false);
        const r = rise(t);
        if (t > .9 && t < 1.4 && Math.random() < .35 * (g._dt > 0)) ring(st, pitX - .1 * S, pitY - r * .62 * S, rgba(look.c, .8), { speed: 500, w: 5, life: .5 });   // the roar
        if (!lost && t >= DIE && !dead) {
          dead = true; eyesA = 0;
          const hx = pitX - .1 * S, hy = pitY - .62 * S;
          st.shake(t, 26, .7); st.flash(t, '#ffffff', .5);
          ring(st, hx, hy, col.c, { speed: 1000, w: 12, life: .6 });
          for (let i = 0; i < 110; i++) {
            st.add({ k: 'orb', x: pitX + rnd(-.3, .3) * S, y: pitY - rnd(0, .62) * S, vx: rnd(-160, 160) * st.u, vy: -rnd(50, 260) * st.u, r: rnd(4, 10) * st.u, c: col.c, hi: col.hi,
                     life: 2.4, to: [W / 2, H * .38], toAt: rnd(.25, .55), pull: rnd(1400, 2200), drag: 1 });
          }
          dust(st, pitX, pitY, 24, rx * .8, ['#2a1840', '#3a2458', '#1a0d2a'], { up: 120, delay: .3 });
        }
        serpent(t, r);
        if (!lost && t >= DIE - .12 && t < DIE + .4) for (let i = 0; i < 3; i++) slash(g, st, pitX - .1 * S + (i - 1) * .12 * S, pitY - .55 * S, -.8 + i * .2, S * .7, (t - (DIE - .12) - i * .06) / .3, col.hi);
        pit(true);
        if (dead) drawSigil(g, W / 2, H * .38, S * .26 * (1 + .03 * Math.sin(t * 6)), 'baron', col, cl((t - DIE - .5) / .6), t);
      },
    };
  }

  // ---------------------------------------------------------------- RIFT HERALD: a great eye in a shell
  function sceneHerald(st, e) {
    const lost = e.kind === 'l_objlost', col = ELEM.herald, look = lost ? GREY : col;
    const { W, H, S, g } = st;
    const x = W / 2, y = H * .42, R = S * .3, DIE = 1.2;
    const cracks = [];
    let dead = false;
    st.titleAt = lost ? .9 : 1.35;
    return {
      tint: look.c,
      spec: lost ? { col: '#8b949e', edge: '#000000', text: ['#e6edf3', '#6e7681'] } : { col: col.c, edge: col.dark, text: [col.hi, col.c] },
      draw(t) {
        g._t = t;
        if (!lost && !dead && t > .6 && cracks.length < 3 && t > .6 + cracks.length * .2) {
          cracks.push({ t, lines: wCracks(rnd(-.4, .4) * R, rnd(-.3, .3) * R, 4, R * .5, .5) }); st.shake(t, 6, .2);
          sparks(st, x, y, 12, 150, 420, [col.c, '#ffffff'], { grav: 300 });
        }
        if (!lost && t >= DIE && !dead) {
          dead = true; st.shake(t, 22, .6); st.flash(t, col.c, .45);
          shards(st, x, y, 30, col, { size: 18, v1: 800 });
          ring(st, x, y, col.c, { speed: 950, w: 12, life: .55 });
          chunks(st, x, y, 24, ['#2a1840', '#3d2560', '#170b26'], { spread: Math.PI, size: 12 });
        }
        const a = dead ? cl(1 - (t - DIE) / .2) : lost ? cl(1 - (t - 1.2) / .6) : cl(t / .25);
        if (a > 0) {
          g.save(); g.globalAlpha *= a; g.translate(x, y + (1 - eOut(t / .4)) * H * .05);
          // shell plates around the eye
          for (let i = 0; i < 9; i++) {
            const a0 = i / 9 * TAU + t * .2, a1 = a0 + TAU / 9 * .85;
            g.fillStyle = i % 2 ? '#22113a' : '#2d1850'; g.strokeStyle = rgba(look.c, .7); g.lineWidth = 1.5;
            g.beginPath(); g.arc(0, 0, R * 1.25, a0, a1); g.arc(0, 0, R * .78, a1, a0, true); g.closePath(); g.fill(); g.stroke();
          }
          // the eye opens
          const open = eOut((t - .15) / .5) * (lost ? 1 - eIn((t - .9) / .3) : 1);
          g.fillStyle = '#0b0412'; g.beginPath(); g.moveTo(-R * .78, 0); g.quadraticCurveTo(0, -R * .95 * open, R * .78, 0); g.quadraticCurveTo(0, R * .95 * open, -R * .78, 0); g.fill();
          g.save(); g.clip();
          const ir = g.createRadialGradient(0, 0, 0, 0, 0, R * .55); ir.addColorStop(0, look.hi); ir.addColorStop(.35, look.c); ir.addColorStop(1, '#1a0533');
          g.fillStyle = ir; g.beginPath(); g.arc(Math.sin(t * 1.7) * R * .12, 0, R * .5, 0, TAU); g.fill();
          g.fillStyle = '#050208'; g.beginPath(); g.ellipse(Math.sin(t * 1.7) * R * .12, 0, R * .09, R * .32, 0, 0, TAU); g.fill();
          g.restore();
          g.strokeStyle = look.c; g.lineWidth = Math.max(2, .012 * S); g.shadowColor = look.c; g.shadowBlur = .05 * S;
          g.beginPath(); g.moveTo(-R * .78, 0); g.quadraticCurveTo(0, -R * .95 * open, R * .78, 0); g.quadraticCurveTo(0, R * .95 * open, -R * .78, 0); g.stroke();
          g.shadowBlur = 0; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.5, S * .005); g.lineCap = 'round';
          for (const c of cracks) { const k = eOut((t - c.t) / .15); for (const L of c.lines) wPartial(g, L.pts, cl((k - L.start) / (1 - L.start || 1))); }
          g.restore();
        }
        if (dead) drawSigil(g, x, y, S * .26, 'herald', col, cl((t - DIE - .4) / .6), t);
      },
    };
  }

  // ---------------------------------------------------------------- KATANA: the title is cut by a sword and falls apart
  // a convex polygon split by a line (point p, normal n): [front, back]
  function splitPoly(pts, px, py, nx, ny) {
    const A = [], B = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const dp = (p[0] - px) * nx + (p[1] - py) * ny, dq = (q[0] - px) * nx + (q[1] - py) * ny;
      if (dp >= 0) A.push(p);
      if (dp <= 0) B.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const k = dp / (dp - dq), m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; A.push(m); B.push(m); }
    }
    return [A.length > 2 ? A : null, B.length > 2 ? B : null];
  }
  const centroid = pts => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; };

  // a katana lying along +x from the hands at (0,0): wrapped handle, guard, slightly curved blade
  function drawKatana(g, L, glow, col) {
    const w = L * .022, hl = L * .26;
    g.fillStyle = '#16161b'; g.beginPath(); g.roundRect ? g.roundRect(-hl, -w * 1.05, hl, w * 2.1, w) : g.rect(-hl, -w * 1.05, hl, w * 2.1); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = Math.max(1, w * .3);
    for (let x = -hl + w; x < -w; x += w * 1.6) { g.beginPath(); g.moveTo(x, -w); g.lineTo(x + w * .8, 0); g.lineTo(x, w); g.stroke(); }
    g.fillStyle = '#2a2418'; g.strokeStyle = GOLD; g.lineWidth = Math.max(1, w * .25);
    g.beginPath(); g.ellipse(0, 0, w * .9, w * 2.6, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = GOLD; g.fillRect(w * .9, -w * .9, w * 1.6, w * 1.8);
    const bg = g.createLinearGradient(0, -w, 0, w); bg.addColorStop(0, '#ffffff'); bg.addColorStop(.45, '#d9e2ee'); bg.addColorStop(1, '#7d8794');
    g.save(); g.shadowColor = col; g.shadowBlur = 30 * glow;
    g.fillStyle = bg; g.beginPath(); g.moveTo(w * 2.5, -w * .85);
    g.quadraticCurveTo(L * .6, -w * 1.1 - L * .035, L, -L * .045);         // the back of the blade
    g.quadraticCurveTo(L * .6, w * .9 - L * .03, w * 2.5, w * .85);        // the edge
    g.closePath(); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, w * .2);   // the hamon along the edge
    g.beginPath(); for (let i = 0; i <= 24; i++) { const k = i / 24, x = w * 2.5 + (L * .97 - w * 2.5) * k; const y = (w * .3 - L * .03 * k * k) + Math.sin(k * 40) * w * .12; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }

  function playSlash(e, done) {
    const spec = (typeof WOT_FX !== 'undefined' && WOT_FX[e.kind]) || { col: GOLD, edge: '#1e2328', text: ['#f0e6d2', GOLD] };
    const L = e.level || 1;
    const n = e.kind === 'l_multi' ? Math.max(2, Math.min(5, L)) : e.kind === 'l_ace' ? 3 : (e.kind === 'l_first' || e.kind === 'l_streak') ? 2 : 1;
    const small = e.kind === 'l_assist';
    const ANG = e.kind === 'l_first' ? [-.62, .62] : [-.34, .4, -.02, 1.15, -1.05];
    const gap = n > 3 ? .17 : .23, T0 = .42, tLast = T0 + (n - 1) * gap, BLOW = tLast + .14;
    const dur = BLOW + (small ? .9 : 1.25);
    const trail = e.kind === 'l_first' ? '#ff3b3b' : e.kind === 'l_assist' ? '#0ac8b9' : e.kind === 'l_streak' ? '#a24dff' : '#7df9ff';
    stage(e, done, dur, st => {
      const { W, H, g } = st;
      st.dim = small ? .5 : .66;
      const sub = fxSub(e);
      const TT = wTitle(fxTitle(e), W, H * (small ? .75 : 1), spec);
      const ox = W / 2 - TT.w / 2, oy = H / 2 - TT.h / 2 - (sub ? H * .04 : 0);
      const cx = W / 2, cy = oy + TT.h / 2;
      let pieces = [{ pts: [[0, 0], [TT.w, 0], [TT.w, TT.h], [0, TT.h]], cx: TT.w / 2, cy: TT.h / 2, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, grav: 0, drag: 4 }];
      const R = Math.max(W, H) * .95;                       // the sword turns around hands this far from the cut
      const cuts = [];
      for (let i = 0; i < n; i++) {
        const ang = ANG[i % ANG.length] + rnd(-.08, .08), dx = Math.cos(ang), dy = Math.sin(ang);
        const side = i % 2 ? 1 : -1, nx = -dy * side, ny = dx * side;       // the hands are on the +n side
        const off = rnd(-.16, .16) * TT.th;
        const px = cx - dy * off, py = cy + dx * off;
        const hx = px + nx * R, hy = py + ny * R;
        const th = Math.atan2(py - hy, px - hx), sweep = Math.asin(Math.min(.95, (TT.w * .75) / R)) * (side > 0 ? 1 : -1);
        cuts.push({ t: T0 + i * gap, px, py, nx, ny, dx: dx * side, dy: dy * side, hx, hy, th, sweep, done: false });
      }
      function cut(c, t, last) {
        const out = [];
        for (const pc of pieces) {
          const ca = Math.cos(-pc.a), sa = Math.sin(-pc.a);
          const lx = c.px - ox - pc.cx - pc.x, ly = c.py - oy - pc.cy - pc.y;
          const lpx = pc.cx + lx * ca - ly * sa, lpy = pc.cy + lx * sa + ly * ca;
          const lnx = c.nx * ca - c.ny * sa, lny = c.nx * sa + c.ny * ca;
          const [A, B] = splitPoly(pc.pts, lpx, lpy, lnx, lny);
          if (!A || !B) { out.push(pc); continue; }
          for (const [poly, sgn] of [[A, 1], [B, -1]]) {
            const [ncx, ncy] = centroid(poly), co = Math.cos(pc.a), si = Math.sin(pc.a);
            const rx = ncx - pc.cx, ry = ncy - pc.cy;
            const imp = (small ? 40 : 70) * st.u, slide = (small ? 30 : 60) * st.u * sgn;
            out.push({ pts: poly, cx: ncx, cy: ncy, a: pc.a, va: pc.va + rnd(-.4, .4) + sgn * .25,
                       x: pc.x + (pc.cx - ncx) + (rx * co - ry * si), y: pc.y + (pc.cy - ncy) + (rx * si + ry * co),
                       vx: pc.vx + c.nx * sgn * imp + c.dx * slide, vy: pc.vy + c.ny * sgn * imp + c.dy * slide, grav: 0, drag: 4 });
          }
        }
        pieces = out;
        // light along the cut, sparks thrown the way the blade went
        for (let i = 0; i < (small ? 10 : 22); i++) {
          const k = rnd(-.5, .5) * TT.w;
          st.add({ k: 'spark', x: c.px + c.dx * k, y: c.py + c.dy * k, vx: c.dx * rnd(300, 900) * st.u + rnd(-80, 80) * st.u, vy: c.dy * rnd(300, 900) * st.u + rnd(-80, 80) * st.u,
                   c: pick(['#ffffff', trail, spec.col]), w: rnd(1.2, 3), life: rnd(.2, .5), grav: 300 * st.u, len: 50 * st.u });
        }
        st.shake(t, last ? (small ? 6 : 12 + n * 2) : 6, last ? .4 : .2);
        if (last && !small) st.flash(t, '#ffffff', .18);
      }
      function blow(t) {                                    // after the last cut the pieces fall apart
        for (const pc of pieces) {
          const rx = pc.cx + pc.x - TT.w / 2, ry = pc.cy + pc.y - TT.h / 2, d = Math.hypot(rx, ry) || 1;
          const v = (small ? 120 : 260 + n * 30) * st.u;
          pc.vx += rx / d * v + rnd(-40, 40) * st.u; pc.vy += ry / d * v * .6 - rnd(40, 160) * st.u;
          pc.va += rnd(-2.5, 2.5); pc.grav = 1100 * st.u; pc.drag = .4;
        }
      }
      let blown = false;
      return {
        tint: trail, spec, noTitle: true,
        draw(t, dt) {
          for (const c of cuts) if (!c.done && t >= c.t) { c.done = true; cut(c, t, c === cuts[cuts.length - 1]); }
          if (!blown && t >= BLOW) { blown = true; blow(t); }
          // title pieces
          const inP = cl(t / .25), sc = 1.5 - .5 * eOut(t / .3);
          for (const pc of pieces) {
            pc.vy += pc.grav * dt; pc.vx *= 1 - Math.min(1, pc.drag * dt); pc.vy *= 1 - Math.min(1, pc.drag * dt * (pc.grav ? .2 : 1));
            pc.x += pc.vx * dt; pc.y += pc.vy * dt; pc.a += pc.va * dt; pc.va *= 1 - Math.min(1, 2 * dt);
            const fade = blown ? cl(1 - (t - BLOW - .35) / .55) : 1;
            if (fade <= 0) continue;
            g.save(); g.globalAlpha *= inP * fade;
            g.translate(W / 2, cy); g.scale(sc, sc); g.translate(-W / 2, -cy);
            g.translate(ox + pc.cx + pc.x, oy + pc.cy + pc.y); g.rotate(pc.a); g.translate(-pc.cx, -pc.cy);
            g.beginPath(); pc.pts.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
            g.drawImage(TT.cv, 0, 0);
            if (pieces.length > 1 && !blown) {                // the fresh cut edges glow
              g.strokeStyle = rgba('#ffffff', .8 * cl(1 - (t - T0) / 1.2)); g.lineWidth = 3; g.stroke();
            }
            g.restore();
          }
          // the sword: a sweep around the hands; the tip passes through the cut at its moment
          for (const c of cuts) {
            const k = (t - (c.t - .07)) / .16;
            if (k < -.05 || k > 1.6) continue;
            const pk = eInOut(cl(k)), ang = c.th - c.sweep + 2 * c.sweep * pk;
            // the bright arc it leaves behind
            const a0 = c.th - c.sweep;
            const fade = k > 1 ? cl(1 - (k - 1) / .6) : 1;
            g.save(); g.globalCompositeOperation = 'lighter';
            const steps = 14;
            for (let j = 0; j < steps; j++) {
              const f0 = j / steps, f1 = (j + 1) / steps;
              const s0 = a0 + (ang - a0) * f0, s1 = a0 + (ang - a0) * f1;
              g.globalAlpha = fade * Math.pow(f1, 2) * .75; g.fillStyle = j > steps - 3 ? '#ffffff' : trail;
              g.beginPath(); g.arc(c.hx, c.hy, R * 1.035, Math.min(s0, s1), Math.max(s0, s1)); g.arc(c.hx, c.hy, R * (.985 - .02 * f1), Math.max(s0, s1), Math.min(s0, s1), true); g.closePath(); g.fill();
            }
            g.restore();
            if (k <= 1.15) {
              g.save(); g.globalAlpha *= cl(1 - (k - .9) / .25) * cl((k + .05) / .15);
              g.translate(c.hx, c.hy); g.rotate(ang); drawKatana(g, R * 1.06, 1, trail); g.restore();
            }
            // the cut line flashes across the title
            const lk = (t - c.t) / .3;
            if (lk >= 0 && lk < 1) {
              g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - lk);
              const len = TT.w * .65 * (1 + lk * .5);
              g.strokeStyle = '#ffffff'; g.lineWidth = (6 - 5 * lk) * st.u + 1; g.lineCap = 'round';
              g.beginPath(); g.moveTo(c.px - c.dx * len, c.py - c.dy * len); g.lineTo(c.px + c.dx * len, c.py + c.dy * len); g.stroke();
              g.strokeStyle = trail; g.lineWidth = (16 - 10 * lk) * st.u; g.globalAlpha = (1 - lk) * .5; g.stroke();
              g.restore();
            }
          }
          if (sub) {
            const fs = Math.max(12, Math.round(H * .05));
            g.save(); g.globalAlpha *= cl((t - tLast - .1) / .3) * (blown ? cl(1 - (t - BLOW - .5) / .6) : 1);
            g.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillStyle = spec.text[0]; g.shadowColor = spec.col; g.shadowBlur = fs * .5;
            g.fillText(sub, W / 2, oy + TT.h + fs * .3); g.restore();
          }
        },
      };
    });
  }

  const SCENES = { l_tower: [sceneTurret, 3.3], l_towerlost: [sceneTurret, 3.0], l_inhib: [sceneInhib, 3.4], l_inhiblost: [sceneInhib, 3.1] };

  window.LOL_SLASH_KINDS = new Set(['l_kill', 'l_first', 'l_assist', 'l_multi', 'l_streak', 'l_ace']);
  window.playLolSlash = playSlash;
  window.LOL_SCENE_KINDS = new Set(['l_tower', 'l_towerlost', 'l_inhib', 'l_inhiblost', 'l_obj', 'l_objlost', 'l_baron']);
  window.playLol = function (e, done) {
    let fn, dur;
    if (SCENES[e.kind]) [fn, dur] = SCENES[e.kind];
    else {
      const v = variant(e), lost = e.kind === 'l_objlost';
      if (v === 'baron') { fn = sceneBaron; dur = lost ? 2.6 : 4.0; }
      else if (v === 'herald') { fn = sceneHerald; dur = lost ? 2.4 : 3.3; }
      else { fn = sceneDragon; dur = lost ? 2.6 : (v === 'Elder' ? 4.2 : 3.8); }
    }
    stage(e, done, dur, st => fn(st, e));
  };
})();
