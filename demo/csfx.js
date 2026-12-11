// Counter-Strike 2: kill scenes built from a painted metal skull (static/fx/).
//   hs_plate.webp   – the crosshair and the HEADSHOT banner, without the skull (black background)
//   kill_plate.webp – the same crosshair and banner with the letters removed (the text is written in code)
//   hs_skull0.webp  – the skull, whole (transparent background); hs_skull2.webp – the same skull, cracked at the temple
// HEADSHOT keeps the painting's gold. Kill / double / triple / quadra recolour the same picture into their tier colour
// (ice, cyan, purple, red) and show one to four skulls, each shot in turn: a bullet flies in, time nearly stops on the
// hit, the skull cracks and breaks into pieces that fly away from the hole (no explosion), then the banner text lands.
// If the pictures could not be loaded, the older scenes from index.html (playSkullShot / playSkull) play instead.
// Uses the page helpers: $, wr, wpick, wShell, fxTitle, fxSub, sClamp, eOutC, eOutBack, sRgba, SKULL_FONT.
(function () {
  const FREEZE = (q => q == null ? null : parseFloat(q))(new URLSearchParams(location.search).get('csfreeze'));
  const BASE = (document.currentScript && document.currentScript.src || '/static/csfx.js').replace(/[^/]*$/, '') + 'fx/';
  const load = n => { const im = new Image(); im.decoding = 'async'; im.src = BASE + n; return im; };
  const PLATE = load('hs_plate.webp'), PLATE0 = load('kill_plate.webp'), SKULL = load('hs_skull0.webp'), CRACKED = load('hs_skull2.webp');
  const artReady = () => [PLATE, PLATE0, SKULL, CRACKED].every(im => im.complete && im.naturalWidth > 0);
  // picture geometry (in the 413×411 painting): the skull sprite's corner, the bullet hole, the banner text line
  const AW = 413, AH = 411, SK = [153, 112], HOLE = [180, 190], TEXT_Y = 320, TEXT_W = 250;
  // tier colours: the metal is re-tinted from its brightness (dark -> colour -> light)
  const TIERS = {
    hs:   { gold: true, chips: ['#ffe6a8', '#e0b158', '#b07a2a', '#7a4a14'], spark: ['#ffffff', '#ffe7a0', '#ffb347', '#ff7a00'], fl: '#ff9a1a' },
    kill: { col: '#cfe3ff', dark: '#0d1622', hi: '#ffffff' },
    2:    { col: '#22d3ff', dark: '#001a24', hi: '#e6fcff' },
    3:    { col: '#b84dff', dark: '#170026', hi: '#f6e6ff' },
    4:    { col: '#ff2a2a', dark: '#220000', hi: '#ffe0d6' },
  };
  for (const k of ['kill', 2, 3, 4]) { const T = TIERS[k]; T.chips = [T.hi, T.col, T.col, T.dark]; T.spark = ['#ffffff', T.hi, T.col, T.col]; T.fl = T.col; }
  TIERS.ace = TIERS.hs;                         // ACE: the painting's own gold, with the empty banner
  const cache = {};

  function glow(col, r) {                       // a soft round glow, drawn once and stretched later
    const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, sRgba(col, .95)); gr.addColorStop(.5, sRgba(col, .35)); gr.addColorStop(1, sRgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return cv;
  }
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function toCanvas(img, flip) {
    const cv = document.createElement('canvas'); cv.width = img.naturalWidth || img.width; cv.height = img.naturalHeight || img.height;
    const g = cv.getContext('2d'); if (flip) { g.translate(cv.width, 0); g.scale(-1, 1); } g.drawImage(img, 0, 0); return cv;
  }
  // re-tint a painting into a tier colour, keeping its light and shade (a gradient map over brightness)
  function recolor(img, T, flip) {
    const cv = toCanvas(img, flip); if (T.gold) return cv;
    const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height), p = d.data;
    const A = hex(T.dark), B = hex(T.col), C = hex(T.hi);
    for (let i = 0; i < p.length; i += 4) {
      const l = Math.min(1, (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255 * 1.35);
      const [X, Y, f] = l < .5 ? [A, B, l * 2] : [B, C, (l - .5) * 2];
      const z = Math.min(1, l / .22), keep = z * z * (3 - 2 * z);                 // the black background stays black
      p[i] = (X[0] + (Y[0] - X[0]) * f) * keep; p[i + 1] = (X[1] + (Y[1] - X[1]) * f) * keep; p[i + 2] = (X[2] + (Y[2] - X[2]) * f) * keep;
    }
    g.putImageData(d, 0, 0); return cv;
  }
  function art(key) {                           // the pictures for a tier, made once
    if (cache[key]) return cache[key];
    const T = TIERS[key];
    return cache[key] = { T, plate: recolor(key === 'hs' ? PLATE : PLATE0, T), skull: recolor(SKULL, T), cracked: [recolor(CRACKED, T), recolor(CRACKED, T, true)],
                          fl: glow(T.fl, 128), wh: glow('#fff6ea', 128) };
  }
  // cut a cracked skull into pieces: a web of rays and rings around the bullet hole (each piece its own small canvas)
  function pieces(src, hx, hy) {
    const w = src.width, h = src.height, data = src.getContext('2d').getImageData(0, 0, w, h).data;
    const solid = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 60; };
    const rays = 9, rings = [0, 13, 32, 62, 105, 190], ang = [];
    for (let i = 0; i < rays; i++) ang.push(i / rays * 6.2832 + wr(-.25, .25));
    const V = rings.map((r, ri) => ang.map(a => { const rr = r * (ri ? wr(.85, 1.15) : 1), aa = a + (ri ? wr(-.12, .12) : 0); return [hx + Math.cos(aa) * rr, hy + Math.sin(aa) * rr]; }));
    const out = [];
    for (let ri = 0; ri < rings.length - 1; ri++) for (let ai = 0; ai < rays; ai++) {
      const b = (ai + 1) % rays, poly = ri ? [V[ri][ai], V[ri][b], V[ri + 1][b], V[ri + 1][ai]] : [V[0][0], V[1][ai], V[1][b]];
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
      const x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys))), x1 = Math.min(w, Math.ceil(Math.max(...xs))), y1 = Math.min(h, Math.ceil(Math.max(...ys)));
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      let hit = 0;                                                                 // skip pieces that hold no skull
      for (let k = 0; k < 30 && !hit; k++) { const t = poly.length === 3 || Math.random() < .5 ? [poly[0], poly[1], poly[2]] : [poly[0], poly[2], poly[3]];
        let a = Math.random(), c = Math.random(); if (a + c > 1) { a = 1 - a; c = 1 - c; }
        if (solid(t[0][0] + (t[1][0] - t[0][0]) * a + (t[2][0] - t[0][0]) * c, t[0][1] + (t[1][1] - t[0][1]) * a + (t[2][1] - t[0][1]) * c)) hit = 1; }
      if (!hit) continue;
      const cv = document.createElement('canvas'); cv.width = x1 - x0; cv.height = y1 - y0; const g = cv.getContext('2d');
      g.translate(-x0, -y0); g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip(); g.drawImage(src, 0, 0);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      out.push({ cv, cx, cy, w: x1 - x0, h: y1 - y0, ring: ri, poly: poly.map(p => [p[0] - cx, p[1] - cy]) });
    }
    return out;
  }
  // the banner words in the tier's metal: a heavy slanted face, a light-to-dark gradient, a dark rim and a soft glow
  function words(text, T, maxW, fs) {
    const fam = `${SKULL_FONT}`, m = document.createElement('canvas').getContext('2d');
    m.font = `italic 900 ${fs}px ${fam}`; let tw = m.measureText(text).width;
    if (tw > maxW) { fs = Math.floor(fs * maxW / tw); m.font = `italic 900 ${fs}px ${fam}`; tw = m.measureText(text).width; }
    const pad = Math.ceil(fs * .5), cv = document.createElement('canvas'); cv.width = Math.ceil(tw + pad * 2); cv.height = Math.ceil(fs * 1.3 + pad * 2);
    const g = cv.getContext('2d'), x = cv.width / 2, y = cv.height / 2 + fs * .05;
    g.font = `italic 900 ${fs}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.shadowColor = T.col || '#ff9a1a'; g.shadowBlur = fs * .35; g.lineWidth = Math.max(2, fs * .09); g.strokeStyle = T.dark || '#2a1200'; g.strokeText(text, x, y); g.shadowBlur = 0;
    const gr = g.createLinearGradient(0, y - fs * .5, 0, y + fs * .5);
    gr.addColorStop(0, T.hi || '#fff6d6'); gr.addColorStop(.45, T.col || '#ffcf5a'); gr.addColorStop(.55, T.col || '#ff9a12'); gr.addColorStop(1, sRgba(T.col || '#c45a00', 1));
    g.fillStyle = gr; g.fillText(text, x, y);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + fs * .05, cv.width, cv.height);   // the lower half a shade darker, like cut metal
    return { cv, w: cv.width, h: cv.height };
  }

  function rays() {                             // turning light rays behind the ACE skull, drawn once
    if (cache.rays) return cache.rays;
    const R = 256, cv = document.createElement('canvas'); cv.width = cv.height = R * 2; const g = cv.getContext('2d'); g.translate(R, R);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 6.2832, w = i % 2 ? .05 : .1, gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, 'rgba(255,243,176,.9)'); gr.addColorStop(.5, 'rgba(255,184,0,.35)'); gr.addColorStop(1, 'rgba(255,140,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); g.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); g.closePath(); g.fill();
    }
    return cache.rays = cv;
  }

  // one scene for all: n skulls in a row, each shot in turn (alternating sides), pieces fly, then the banner text.
  // ACE: five skulls in the five tier colours; their pieces are pulled into the centre and a big gold skull slams in.
  function playKillScene(e, key, n, done, ace) {
    const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    c.width = W * DPR; c.height = H * DPR; c.style.display = 'block';
    const g = c.getContext('2d'), u = Math.min(W, H) / 360, D = Math.hypot(W, H);
    g.imageSmoothingQuality = 'high';
    const A = art(key), T = A.T, painted = key === 'hs';
    const sub = (fxSub(e) || '').toUpperCase(), title = (fxTitle(e) || '').toUpperCase();
    const land = W > H * 1.2, size = Math.min(W * .98, H * (land ? .96 : .6)), k = size / AW;
    const cx = W / 2, cy = H * (land ? .5 : .42), x0 = cx - size / 2, y0 = cy - AH * k / 2;
    const SW = SKULL.naturalWidth, SH = SKULL.naturalHeight;
    // the row of skulls: one at the painting's place, or several smaller ones side by side
    const sc = n === 1 ? 1 : ace ? .44 : Math.min(.82, 1.9 / n), gap = SW * sc * 1.06, rowY = SK[1] + SH * (1 - sc) * .55;
    const BW = TEXT_W * k, WT = painted ? null : words(title, T, BW, Math.round((ace ? 56 : 46) * k));
    const SA = ace ? ['kill', 2, 3, 4, 'hs'].map(art) : Array(n).fill(A);                        // each skull's colour
    const skulls = [];
    for (let i = 0; i < n; i++) {
      const flip = i % 2 === 1, ix = 206 - SW * sc / 2 + (i - (n - 1) / 2) * gap;                // painting units
      const hole = [flip ? SW - (HOLE[0] - SK[0]) : HOLE[0] - SK[0], HOLE[1] - SK[1]];
      const ang = flip ? Math.PI + .42 : -.42, hit = ace ? .55 + i * .2 : .62 + i * (n > 2 ? .24 : .3), SAi = SA[i];
      const s = { i, flip, x: x0 + ix * k, y: y0 + rowY * k, s: sc * k, hole, ang, hit, brk: hit + .08, A: SAi, T: SAi.T,
                  parts: pieces(SAi.cracked[flip ? 1 : 0], hole[0], hole[1]), fired: 0 };
      s.hx = s.x + hole[0] * s.s; s.hy = s.y + hole[1] * s.s;
      for (const q of s.parts) {
        const px = q.cx - hole[0], py = q.cy - hole[1], d = Math.hypot(px, py) || 1, near = Math.exp(-d / 45), v = (wr(220, 520) * near + wr(60, 200)) * u * (n > 1 ? .8 : 1);
        q.vx = px / d * v + Math.cos(ang) * v * .8; q.vy = py / d * v + Math.sin(ang) * v * .8 - wr(40, 200) * u;
        q.va = wr(-1, 1) * (2.5 + 9 * near); q.x = 0; q.y = 0; q.a = 0; q.delay = q.ring * .012;
      }
      skulls.push(s);
    }
    const lastBrk = skulls[n - 1].brk, PULL = ace ? lastBrk + .14 : 1e9, BIG = PULL + .45, bigY = y0 + (SK[1] + SH * .5) * k;
    const TXT = painted ? 0 : ace ? BIG + .12 : lastBrk + .04, dur = ace ? BIG + 2.1 : lastBrk + 1.55;
    const P = [];
    const spark = (x, y, cnt, ang, spread, v0, v1, cols) => { for (let i = 0; i < cnt; i++) { const a = ang + wr(-spread, spread), v = wr(v0, v1) * u;
      P.push({ k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: wpick(cols), life: wr(.25, .6), age: 0, grav: 500 * u, w: wr(1, 2.4) * u, drag: 1.8 }); } };
    const chips = (x, y, cnt, ang, cols) => { for (let i = 0; i < cnt; i++) { const a = ang + wr(-1.4, 1.4), v = wr(140, 600) * u;
      P.push({ k: 'c', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - wr(60, 200) * u, c: wpick(cols), life: wr(.7, 1.3), age: 0, grav: 1250 * u, r: wr(1.6, 4) * u, a: wr(0, 6), va: wr(-12, 12) }); } };
    const dust = (x, y, cnt, ang) => { for (let i = 0; i < cnt; i++) { const a = wr(0, 6.2832), v = wr(30, 160) * u;
      P.push({ k: 'd', x, y, vx: Math.cos(a) * v + Math.cos(ang) * 80 * u, vy: Math.sin(a) * v, life: wr(.6, 1.1), age: -wr(0, .05), r: wr(12, 30) * u }); } };
    let shake = { t: -1, amp: 0, len: 0 }, punch = -1, flare = -1, bigFired = false, pullFired = false;
    const many = n > 1;

    function draw(t, dt) {
      const endK = sClamp((dur - t) / .45);
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
      g.globalAlpha = .92 * sClamp(t / .15) * endK; g.fillStyle = '#030202'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      for (const s of skulls) {
        if (t >= s.hit && s.fired < 1) {
          s.fired = 1; shake = { t, amp: (many ? 6 : 8) * u, len: .28 }; punch = t; flare = t;
          spark(s.hx, s.hy, many ? 30 : 50, s.ang, .35, 450, 1500, s.T.spark); spark(s.hx, s.hy, many ? 8 : 16, s.ang + Math.PI, .7, 150, 500, s.T.spark);
          if (s.i === n - 1) try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(many ? [14, 40, 14, 40, 40] : [18, 30, 40]); } catch (err) {}
        }
        if (t >= s.brk && s.fired < 2) { s.fired = 2; shake = { t, amp: 5 * u, len: .25 }; chips(s.hx, s.hy, many ? 12 : 22, s.ang, s.T.chips); dust(s.hx, s.hy, many ? 4 : 8, s.ang); }
      }
      if (t >= PULL && !pullFired) {                                               // ACE: gold streaks fly in from the edges
        pullFired = true;
        for (let i = 0; i < 90; i++) { const a = wr(0, 6.2832), r = D * wr(.45, .7);
          P.push({ k: 'i', x: cx + Math.cos(a) * r, y: bigY + Math.sin(a) * r, t0: t + wr(0, .15), len: wr(.3, .45), c: wpick(['#fff3b0', '#ffcf5a', '#ffb800', '#ffffff']), w: wr(1.2, 3) * u, age: 0, life: 9 }); }
      }
      if (t >= BIG && !bigFired) {                                                 // ACE: the big gold skull lands
        bigFired = true; shake = { t, amp: 18 * u, len: .7 }; punch = t; flare = t;
        for (let i = 0; i < 120; i++) { const a = wr(0, 6.2832), v = wr(300, 1600) * u;
          P.push({ k: 's', x: cx, y: bigY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: wpick(['#ffffff', '#fff3b0', '#ffcf5a', '#ffb800', '#ff7a00']), life: wr(.4, 1.1), age: 0, grav: 300 * u, w: wr(1.2, 3.2) * u, drag: 1 }); }
        for (let i = 0; i < 90; i++) P.push({ k: 'f', x: wr(0, W), y: wr(-H * .6, -10), vx: wr(-40, 40) * u, vy: wr(60, 200) * u, a: wr(0, 6), va: wr(-8, 8),
                                             w: wr(3, 7) * u, h: wr(2, 4) * u, c: wpick(['#fff3b0', '#ffcf5a', '#ffb800', '#c47a10', '#ffffff']), life: 9, age: -wr(0, .4) });
        try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate([60, 40, 120]); } catch (err) {}
      }
      let ox = 0, oy = 0;
      if (shake.t >= 0 && t > shake.t && t < shake.t + shake.len) { const q = 1 - (t - shake.t) / shake.len, a = shake.amp * q * q; ox = wr(-a, a); oy = wr(-a, a); }
      const intro = sClamp(t / .35), kick = punch >= 0 ? .045 * Math.exp(-(t - punch) * 10) : 0;
      const zoom = (1.1 - .1 * eOutBack(intro)) * (1 + kick);
      g.translate(cx + ox, cy + oy); g.scale(zoom, zoom); g.translate(-cx, -cy);

      // the crosshair and the banner (screen mode: their black background adds nothing); they flare on each hit
      g.globalCompositeOperation = 'screen'; g.globalAlpha = intro * endK; g.drawImage(A.plate, x0, y0, AW * k, AH * k);
      if (flare >= 0 && t < flare + .35) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6 * (1 - (t - flare) / .35) * endK; g.drawImage(A.plate, x0, y0, AW * k, AH * k); }
      if (ace && t >= BIG) {                                                       // ACE: turning rays behind the gold skull
        const bt = t - BIG, R = D * .62 * (.6 + .4 * eOutC(sClamp(bt / .3)));
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 * sClamp(bt / .15) * endK; g.translate(cx, bigY); g.rotate(bt * .45);
        g.drawImage(rays(), -R, -R, R * 2, R * 2); g.restore();
      }
      g.globalCompositeOperation = 'source-over';

      // the skulls: whole and breathing, cracked on their hit, then in pieces
      for (const s of skulls) {
        const sw = SW * s.s, sh = SH * s.s;
        if (t < s.brk) {
          const born = sClamp((t - s.i * .07) / .3); if (born <= 0) continue;
          const flinch = t > s.hit ? Math.exp(-(t - s.hit) * 28) : 0, br = (1 + .012 * Math.sin(t * 6 + s.i)) * (1 - .04 * flinch) * (1.15 - .15 * eOutBack(born));
          const img = t >= s.hit ? s.A.cracked[s.flip ? 1 : 0] : s.A.skull, w2 = sw * br, h2 = sh * br;
          const px = s.x + (sw - w2) / 2 + Math.cos(s.ang) * 7 * u * flinch, py = s.y + (sh - h2) / 2 + Math.sin(s.ang) * 7 * u * flinch;
          g.globalAlpha = born * endK;
          if (s.flip && t < s.hit) { g.save(); g.translate(px + w2, py); g.scale(-1, 1); g.drawImage(img, 0, 0, w2, h2); g.restore(); }
          else g.drawImage(img, px, py, w2, h2);
        } else {
          const tt = t - s.brk;
          for (const q of s.parts) {
            const lt = tt - q.delay;
            if (lt < 0) { g.globalAlpha = endK; g.drawImage(q.cv, s.x + (q.cx - q.w / 2) * s.s, s.y + (q.cy - q.h / 2) * s.s, q.w * s.s, q.h * s.s); continue; }
            let px, py, a, ps = s.s;
            if (t >= PULL) {                                                       // ACE: the pieces are pulled into the centre
              if (q.px === undefined) { q.px = s.x + q.cx * s.s + q.x; q.py = s.y + q.cy * s.s + q.y; q.pa = sClamp(1 - (lt - .45) / .8); }
              const kq = sClamp((t - PULL) / .45), e2 = kq * kq; if (kq >= 1) continue;
              px = q.px + (cx - q.px) * e2; py = q.py + (bigY - q.py) * e2; q.a += q.va * dt * 3; ps *= 1 - kq * .7; a = Math.max(q.pa, .6) * (1 - kq * .4);
            } else {
              q.vy += (ace ? 500 : 1150) * u * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.vx *= Math.exp(-dt * (ace ? 2.2 : .7)); q.vy *= ace ? Math.exp(-dt * 2.2) : 1;
              px = s.x + q.cx * s.s + q.x; py = s.y + q.cy * s.s + q.y; a = ace ? 1 : sClamp(1 - (lt - .45) / .8);
            }
            if (py - q.h * ps > H + 40) continue;
            g.save(); g.globalAlpha = a * endK; g.translate(px, py); g.rotate(q.a); g.scale(ps, ps);
            g.drawImage(q.cv, -q.w / 2, -q.h / 2);
            if (q.ring < 2 && lt < .3) {                                           // hot edges right at the hole
              g.globalAlpha = (1 - lt / .3) * endK; g.strokeStyle = s.T.gold ? '#ffb347' : s.T.hi; g.lineWidth = 1.6 / ps * u;
              g.beginPath(); q.poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
            }
            g.restore();
          }
        }
      }
      if (ace && t >= BIG) {                                                       // ACE: the big gold skull slams in
        const bt = t - BIG, p = sClamp(bt / .22), sz = SW * k * 1.12 * (2.2 - 1.2 * eOutBack(p)) * (1 + .03 * Math.sin(bt * 6)), sh2 = sz * SH / SW;
        g.save(); g.globalAlpha = Math.min(1, p * 1.5) * endK; g.drawImage(A.skull, cx - sz / 2, bigY - sh2 / 2, sz, sh2);
        if (bt < .3) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - bt / .3) * endK; g.drawImage(A.skull, cx - sz / 2, bigY - sh2 / 2, sz, sh2); }
        g.restore();
      }
      // bullets fly in, one per skull
      g.globalCompositeOperation = 'lighter';
      for (const s of skulls) {
        const t0 = s.hit - (many ? .18 : .22); if (t < t0 || t >= s.hit) continue;
        const q = (t - t0) / (s.hit - t0), d = (1 - q) * D * .55; g.globalAlpha = endK;
        wShell(g, s.hx - Math.cos(s.ang) * d, s.hy - Math.sin(s.ang) * d, s.ang, D * .2, s.T.gold ? '#ffcf6a' : s.T.col, 3.2 * u);
      }
      // the hits: a hot point, a small flash and a thin ring
      for (const s of skulls) {
        if (t < s.hit || t >= s.hit + .45) continue;
        const q = (t - s.hit) / .45, sz = size * (many ? .7 : 1), r1 = sz * (.08 + .14 * eOutC(sClamp(q * 2.5))), r2 = sz * (.2 + .2 * q);
        g.globalAlpha = (1 - q) * .6 * endK; g.drawImage(s.A.fl, s.hx - r2, s.hy - r2, r2 * 2, r2 * 2);
        g.globalAlpha = (1 - sClamp(q * 2)) * endK; g.drawImage(s.A.wh, s.hx - r1, s.hy - r1, r1 * 2, r1 * 2);
        g.globalAlpha = (1 - q) * .7 * endK; g.strokeStyle = s.T.gold ? '#ffd59a' : s.T.hi; g.lineWidth = (3 * (1 - q) + .8) * u;
        g.beginPath(); g.arc(s.hx, s.hy, sz * .6 * eOutC(q), 0, 6.2832); g.stroke();
      }
      if (ace && t >= BIG && t < BIG + 1.2) {                                     // ACE: a gold flash and shock rings
        const bt = t - BIG, q = bt / 1.2, r = size * (.5 + .6 * eOutC(sClamp(bt / .4)));
        g.globalAlpha = (1 - q) * endK; g.drawImage(A.fl, cx - r, bigY - r, r * 2, r * 2);
        for (let i = 0; i < 4; i++) { const rq = (bt - i * .1) / .8; if (rq < 0 || rq > 1) continue;
          g.globalAlpha = (1 - rq) * endK; g.strokeStyle = i % 2 ? '#ffb800' : '#fff3b0'; g.lineWidth = ((10 - i * 2) * (1 - rq) + 1) * u;
          g.beginPath(); g.arc(cx, bigY, D * .7 * eOutC(rq), 0, 6.2832); g.stroke(); }
      }
      // particles
      for (const p of P) {
        p.age += dt;
        if (p.k === 'i') {                                                         // streaks pulled into the centre
          const kq = sClamp((t - p.t0) / p.len); if (kq <= 0 || kq >= 1) continue;
          const e2 = kq * kq, e0 = Math.max(0, e2 - .12), X = p.x + (cx - p.x) * e2, Y = p.y + (bigY - p.y) * e2, X0 = p.x + (cx - p.x) * e0, Y0 = p.y + (bigY - p.y) * e0;
          g.globalAlpha = kq * endK; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X, Y); g.stroke(); continue;
        }
        if (p.age < 0 || p.age > p.life || p.k !== 's') continue;
        const q = p.age / p.life, sx = p.x, sy = p.y;
        p.vx *= Math.exp(-dt * p.drag); p.vy = p.vy * Math.exp(-dt * p.drag) + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = (1 - q) * endK; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(sx - (p.x - sx) * 1.6, sy - (p.y - sy) * 1.6); g.lineTo(p.x, p.y); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
      for (const p of P) {
        if (p.k === 's' || p.k === 'i' || p.age < 0 || p.age > p.life) continue;
        const q = p.age / p.life;
        if (p.k === 'f') {                                                         // falling gold confetti
          p.x += p.vx * dt + Math.sin(p.age * 4 + p.a) * 30 * u * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y > H + 20) continue;
          const fl = Math.abs(Math.cos(p.age * 6 + p.a));
          g.save(); g.globalAlpha = endK; g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2 * fl, p.w, p.h * fl + .5); g.restore(); continue;
        }
        if (p.k === 'd') {
          p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 2.5); p.vy = p.vy * Math.exp(-dt * 2.5) + 15 * u * dt;
          const r = p.r * (1 + q * 1.5); g.globalAlpha = .16 * (1 - q) * endK; g.drawImage(A.wh, p.x - r, p.y - r, r * 2, r * 2); continue;
        }
        p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
        g.save(); g.globalAlpha = (1 - q) * endK; g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c;
        g.beginPath(); g.moveTo(-p.r, -p.r * .6); g.lineTo(p.r, -p.r * .3); g.lineTo(p.r * .2, p.r); g.closePath(); g.fill(); g.restore();
      }
      // the banner words land after the last skull breaks (the painted HEADSHOT already has its own)
      if (WT && t >= TXT) {
        const bt = t - TXT, p = sClamp(bt / .16), s2 = (1.8 - .8 * eOutC(p)) * (WT.w > BW * 1.3 ? BW * 1.3 / WT.w : 1);
        g.save(); g.globalAlpha = Math.min(1, p * 1.5) * endK; g.translate(cx, y0 + TEXT_Y * k); g.scale(s2, s2); g.drawImage(WT.cv, -WT.w / 2, -WT.h / 2);
        if (bt < .2) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - bt / .2) * endK; g.drawImage(WT.cv, -WT.w / 2, -WT.h / 2); }
        g.restore();
      }
      // the weapon under the banner
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
      const subT = painted ? .3 : TXT + .2;
      if (sub && t > subT) {
        g.globalAlpha = sClamp((t - subT) / .25) * endK;
        g.font = `700 ${Math.round(12.5 * u)}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = T.gold ? '#ffcf8a' : T.hi;
        if ('letterSpacing' in g) g.letterSpacing = `${(3 * u).toFixed(1)}px`;
        g.fillText(sub, cx, Math.min(H - 20 * u, y0 + 370 * k)); if ('letterSpacing' in g) g.letterSpacing = '0px';
      }
      g.globalAlpha = 1;
    }

    // time: real seconds, slowed to 10% for a moment right after each hit (the hit-stop)
    const slow = t => skulls.some(s => t >= s.hit && t < s.hit + (many ? .005 : .0085)) || (t >= BIG && t < BIG + .01);
    let prev = performance.now(), t = 0;
    const advance = dt => { const sdt = dt * (slow(t) ? .1 : 1); t += sdt; return sdt; };
    if (FREEZE != null) {                                                          // ?csfreeze=1.2: run the scene to that second at once and hold that frame
      while (t < FREEZE) { const sdt = advance(1 / 60); draw(Math.min(t, FREEZE), sdt); }
      return;
    }
    (function step(now) {
      const dt = Math.min(.05, (now - prev) / 1000); prev = now;
      const sdt = advance(dt); draw(t, sdt);
      if (t < dur && !e.cut) requestAnimationFrame(step);
      else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; done(); }
    })(prev);
  }

  window.playHeadshot = (e, done) => artReady() ? playKillScene(e, 'hs', 1, done) : playSkullShot(e, done);
  // kill, double, triple, quadra, ACE
  window.playKillArt = (e, done) => {
    const lv = e.kind === 'c_multi' ? Math.max(2, Math.min(5, e.level || 2)) : 1;
    if (!artReady()) return lv >= 5 ? playSkullShot(e, done) : playSkull(e, done);
    return lv >= 5 ? playKillScene(e, 'ace', 5, done, true) : playKillScene(e, lv === 1 ? 'kill' : lv, lv, done);
  };
})();
