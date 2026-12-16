// Counter-Strike 2 bomb: planted, defused, exploded – with NexHUD's own 3D model, drawn live with WebGL (model: reel/blender/bomb.py).
// static/bomb3d/: bomb.dat + bomb.json (25-odd parts: blocks, tape, keypad box, keys, lamp, wires), color.webp (gloss in the alpha), normal.webp.
// The little screen is a canvas: it shows the code being typed, then the real countdown of the round (bombEnd from dash.js).
// No WebGL or the model is not loaded: the older title scene from dash.js (playWot) plays.
// Uses PDSkull3D.lib (matrices, sprites, title) and the page helpers: $, wr, wpick, fxTitle, fxSub, sClamp, eOutC, eOutBack, sRgba, SKULL_FONT.
(function () {
  const X = window.PDSkull3D && PDSkull3D.lib; if (!X) return;
  const { axis, mm, mul, hex, glowSprite, words } = X;
  const Q = new URLSearchParams(location.search), FREEZE = Q.get('csfreeze') == null ? null : parseFloat(Q.get('csfreeze'));
  const BASE = (document.currentScript && document.currentScript.src || '/static/bomb3d.js').replace(/[^/]*$/, '') + 'bomb3d/', CAM = 9.2;
  let M = null;

  // --------------------------------------------------------------- the model
  const VS = `attribute vec4 aP; attribute vec2 aT; uniform mat3 uH, uR; uniform vec3 uC, uO, uW; uniform vec4 uV; uniform float uK;
    varying vec2 vT; varying vec3 vP, vR;
    void main() { vec3 r = aP.xyz * uK; vR = r; vT = aT; vec3 q = uH * (uR * (r - uC) + uC + uO); vP = q; q += uW; float w = (${CAM.toFixed(1)} + q.y) / ${CAM.toFixed(1)};
      gl_Position = vec4(q.x * uV.x + uV.z * w, q.z * uV.y + uV.w * w, q.y / 16.0 * w, w); }`;
  const FS = `precision highp float; uniform sampler2D tC, tN; uniform mat3 uH, uR; uniform vec3 uRim, uLed, uLedAt, uGlow, uHot, uCore; uniform float uMode, uA, uLcd, uChar;
    varying vec2 vT; varying vec3 vP, vR;
    void main() {
      vec4 t = texture2D(tC, vT);
      if (uMode > .5) {                                                    // the little screen: digits from a canvas, lines of the glass
        vec3 d = t.rgb * uLcd; d += vec3(.02, .002, .002) + .05 * smoothstep(.62, .60, abs(vT.x + vT.y * .35 - .55)) * vec3(.5, .55, .6) * .3; gl_FragColor = vec4(d, 1.0) * uA; return; }
      vec3 n = normalize(uH * (uR * (texture2D(tN, vT).xyz * 2.0 - 1.0))), a = pow(t.rgb, vec3(2.2)) * (1.0 - uChar * (.55 + .4 * smoothstep(-.4, .5, sin(vR.x * 9.0 + 2.0 * sin(vR.z * 7.0)) * sin(vR.z * 8.0 + vR.y * 6.0)))); float gl = t.a * (1.0 - .6 * uChar);
      vec3 v = normalize(vec3(0.0, -${CAM.toFixed(1)}, .2) - vP), k = normalize(vec3(-2.2, -4.2, 4.6)), h = normalize(k + v), k2 = normalize(vec3(3.2, -3.4, .8));
      float kd = max(dot(n, k), 0.0), e = mix(8.0, 90.0, gl * gl), sp = pow(max(dot(n, h), 0.0), e) * gl * gl * 2.2 * step(.01, kd);
      vec3 c = a * (vec3(1.9, 1.92, 2.0) * kd + vec3(.20, .24, .32) * max(dot(n, k2), 0.0) + vec3(.13, .14, .18) * (.6 + .4 * n.z)) + vec3(sp) * (.25 + a);
      float rim = pow(1.0 - max(dot(n, v), 0.0), 2.0);
      c += uRim * (a + .03) * (pow(max(dot(n, normalize(vec3(2.8, 1.5, .9))), 0.0), 1.2) + pow(max(dot(n, normalize(vec3(-2.8, 1.5, .1))), 0.0), 1.2)) * (1.4 + 4.0 * rim);
      vec3 L = uH * uLedAt - vP; float d2 = dot(L, L); c += uLed * (a + .02) * max(dot(n, L) / sqrt(d2), 0.0) / (d2 + .10) * .55;   // the lamp lights its surroundings
      vec3 B = uH * vec3(0.0, .05, 0.0) - vP; float b2 = dot(B, B); c += uCore * (a + .04) * (max(dot(n, B) / sqrt(b2), 0.0) + .18) / (b2 + .25);   // fire from the middle
      c += uGlow * (.35 + .65 * max(dot(n, v), 0.0)) + uHot * (a + .06);
      c = c * (1.0 + c * .06) / (1.0 + c * .55); gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0) * uA; }`;

  function build(info, bin, pics) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return null;
    const pr = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('bomb3d', gl.getShaderInfoLog(s)); return null; } gl.attachShader(pr, s); }
    gl.bindAttribLocation(pr, 0, 'aP'); gl.bindAttribLocation(pr, 1, 'aT'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    const U = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
    const buf = (kind, a) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, a, gl.STATIC_DRAW); return b; };
    const tex = (im, alpha) => {
      const t = gl.createTexture(), f = alpha ? gl.RGBA : gl.RGB; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, im);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return t;
    };
    const at = info.at, [lx, ly, lz, lw, lh] = info.lcd, lcv = document.createElement('canvas'); lcv.width = 320; lcv.height = 96; const lg = lcv.getContext('2d');
    const V = buf(gl.ARRAY_BUFFER, new Int16Array(bin, ...at.v)), T = buf(gl.ARRAY_BUFFER, new Uint16Array(bin, ...at.t)), I = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bin, ...at.i));
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], LV = buf(gl.ARRAY_BUFFER, new Float32Array(q.flatMap(([a, b]) => [lx + a * lw / 2, ly, lz + b * lh / 2, 0]))), LT = buf(gl.ARRAY_BUFFER, new Float32Array(q.flatMap(([a, b]) => [(a + 1) / 2, (b + 1) / 2])));
    const LI = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3])), C = tex(pics[0], true), N = tex(pics[1], false), LC = tex(lcv, true);
    gl.uniform1i(U.tC, 0); gl.uniform1i(U.tN, 1); gl.uniform3fv(U.uLedAt, info.led); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], Z = [0, 0, 0], BOX = info.parts.findIndex(p => p[5] === 'box'), LEDP = info.parts.findIndex(p => p[5] === 'led');
    let shown = null;
    const place = (p, f) => { gl.uniformMatrix3fv(U.uR, false, f ? f.m : ONE); gl.uniform3f(U.uC, p[2], p[3], p[4]); gl.uniform3fv(U.uO, f ? f.o : Z); };
    return {
      cv, info, lost: () => gl.isContextLost(),
      lcd(text, col) {                             // seven-segment text on the little screen
        if (shown === text + col) return; shown = text + col; lg.fillStyle = '#120202'; lg.fillRect(0, 0, 320, 96); segments(lg, text, 160, 48, 62, col);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, LC); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lcv);
      },
      // head: turn; x, y, size in pixels; L: lights; pose: null or one {m, o} for every part (null in it = in place)
      draw(w, h, head, x, y, size, L, pose, at2) {
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix3fv(U.uH, false, head); gl.uniform3fv(U.uW, at2 || Z); gl.uniform4f(U.uV, size / w * 2, size / h * 2, x / w * 2 - 1, 1 - y / h * 2);
        gl.uniform1f(U.uChar, L.char || 0); gl.uniform3fv(U.uRim, L.rim || Z); gl.uniform3fv(U.uLed, L.led || Z); gl.uniform3fv(U.uHot, L.hot || Z); gl.uniform3fv(U.uCore, L.core || Z); gl.uniform1f(U.uA, 1); gl.uniform1f(U.uMode, 0); gl.uniform1f(U.uK, 1.6);
        gl.bindBuffer(gl.ARRAY_BUFFER, V); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, T); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, N); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, C);
        info.parts.forEach((p, i) => { const f = pose && pose[i]; if (f && f.gone) return; place(p, f); gl.uniform3fv(U.uGlow, i === LEDP ? (L.led || Z).map(v => v * 2.2) : Z); gl.drawElements(gl.TRIANGLES, p[1], gl.UNSIGNED_SHORT, p[0] * 2); });
        // the screen goes with the box
        const f = pose && pose[BOX]; place(info.parts[BOX], f); gl.uniform1f(U.uMode, 1); gl.uniform1f(U.uK, 1); gl.uniform1f(U.uLcd, L.lcd == null ? 1 : L.lcd);
        gl.bindBuffer(gl.ARRAY_BUFFER, LV); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, LT); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, LI);
        gl.bindTexture(gl.TEXTURE_2D, LC); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      },
    };
  }
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', O: 'abcdef', F: 'aefg', ' ': '' };
  function segments(g, text, cx, cy, h, col, blur = 10, ghost = .07, fat = 1) {
    const w = h * .52, gap = h * .22, k = h * .12, wide = [...text].map(c => c === '.' ? gap * .9 : w + gap), all = wide.reduce((a, b) => a + b, 0) - gap; let x = cx - all / 2;
    g.lineCap = 'round'; g.lineWidth = k * fat; g.save(); g.transform(1, 0, -.08, 1, cy * .08, 0);
    const bar = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }, t = cy - h / 2, m = cy, b = cy + h / 2, q = k * .75;
    [...text].forEach((ch, i) => {
      const r = x + w, S = { a: [x + q, t, r - q, t], b: [r, t + q, r, m - q], c: [r, m + q, r, b - q], d: [x + q, b, r - q, b], e: [x, m + q, x, b - q], f: [x, t + q, x, m - q], g: [x + q, m, r - q, m] };
      if (ch === '.') { g.fillStyle = col; g.shadowColor = col; g.shadowBlur = blur; g.beginPath(); g.arc(x - gap * .05, b, k * (.22 + .5 * fat), 0, 6.2832); g.fill(); }
      else for (const s of 'abcdefg') { const on = (SEG[ch] || '').includes(s); if (!on && !ghost) continue; g.strokeStyle = on ? col : `rgba(255,60,40,${ghost})`; g.shadowColor = col; g.shadowBlur = on ? blur : 0; bar(...S[s]); }
      x += wide[i];
    });
    g.restore(); g.shadowBlur = 0;
  }

  async function load() {
    await PDSkull3D.ready;                         // one after the other, the headshot first
    const pic = async n => { const im = new Image(); im.src = BASE + n; await im.decode(); return im; };
    const [info, bin, ...pics] = await Promise.all([fetch(BASE + 'bomb.json').then(r => r.json()), fetch(BASE + 'bomb.dat').then(r => r.arrayBuffer()), pic('color.webp'), pic('normal.webp')]);
    const m = build(info, bin, pics); if (!m) return;
    const D = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(innerWidth * D), h = Math.round(innerHeight * D), eye = document.createElement('canvas'); eye.width = eye.height = 8;
    m.lcd('40.0', '#ff3a1c'); m.draw(w, h, X.headTurn(0, 0, 0), w / 2, h / 2, h * .2, {}, null); eye.getContext('2d').drawImage(m.cv, 0, 0, 8, 8);   // an unseen rehearsal, so the first plant does not stutter
    prep(); M = m;
  }

  // --------------------------------------------------------------- the scenes
  const RED = hex('#ff2412'), BLUE = hex('#3fb4ff'), FIRE = hex('#ff8a1a'), sc = (c, k) => c.map(v => v * k);
  const TITLES = { c_bomb: { col: '#ff2a1a', spark: ['#ffffff', '#ffe0da', '#ff5a44', '#d81408'] }, c_defuse: { col: '#2fb4ff', spark: ['#ffffff', '#dcf4ff', '#58c8ff', '#1486e0'] } };
  let art = null;
  const sprites = () => art || (art = { red: glowSprite('#ff2412'), redSoft: glowSprite('#ff2412', '#ff2412'), blue: glowSprite('#3fb4ff'), blueSoft: glowSprite('#2a9cff', '#2a9cff'), white: glowSprite('#fff2dc'), fire: glowSprite('#ff8a1a', '#ffd27a'), deep: glowSprite('#e03a08', '#ff7a1a'), flame: puff('#ff9a2a', .42), flame2: puff('#e8480c', .40), smoke: puff('#2a2522'), smokeHot: puff('#6a3a1c') });
  function puff(col, k = .34) {                    // a ragged ball of smoke or flame
    const R = 96, cv = document.createElement('canvas'); cv.width = cv.height = R * 2; const g = cv.getContext('2d');
    for (let i = 0; i < 26; i++) { const a = wr(0, 6.28), d = wr(0, R * .5), r = wr(R * .2, R * .46), x = R + Math.cos(a) * d, y = R + Math.sin(a) * d, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, sRgba(col, k)); gr.addColorStop(1, sRgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2); }
    return cv;
  }
  const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (err) {} };
  const bombLeft = () => {                        // seconds left in the round now, or where the clock stopped a moment ago
    const now = performance.now() / 1000; if (bombEnd !== null) return Math.max(0, bombEnd - now);
    return window.bombWas && now - bombWas.at < 6 ? Math.max(0, bombWas.left) : null;
  };
  const left = t => { const v = bombEnd !== null ? bombLeft() : null; return Math.max(0, v == null ? 40 - t : v); };
  const clock = v => { const n = Math.floor(v * 10 + 1e-6) / 10; return (n < 10 ? '0' : '') + n.toFixed(1); };

  const sway = t => X.headTurn(-.34 + .05 * Math.sin(t * 1.3), .20 + .03 * Math.sin(t * 1.7), .02 * Math.sin(t * 1.1));

  // --------------------------------------------------------------- the countdown after the plant
  // The planted bomb melts away and only its digits stay, at the top. From GROW seconds the bomb is back and grows with the digits until zero;
  // next to them: is there still time to defuse, with and without pliers (a defuse takes 5 s with them, 10 s without).
  const GROW = 20; let cdn = null, scene = null, hand = null, glyph = null;
  function glyphs() {                              // every digit drawn once, with its glow
    const K = 4, all = {}; for (const [set, col] of [['red', '#ff3a1c'], ['hot', '#ffd9cf']]) { all[set] = {}; for (const ch of '0123456789.') { const cv = document.createElement('canvas'); cv.width = 92 * K; cv.height = 110 * K; const g = cv.getContext('2d'); if (set === 'hot') segments(g, ch, 46 * K, 55 * K, 62 * K, '#ff2a12', 20 * K, 0); else for (let i = 0; i < 2; i++) segments(g, ch, 46 * K, 55 * K, 62 * K, '#000000', 5 * K, 0, 2.1);      /* a black edge: readable over the dashboard */  segments(g, ch, 46 * K, 55 * K, 62 * K, col, (set === 'hot' ? 5 : 13) * K, 0); all[set][ch] = cv; } }
    return all;
  }
  function digits(g, text, set) {                  // around 0, 0; a digit is 62 high (the same layout as segments())
    const w = 62 * .52, gap = 62 * .22, wide = [...text].map(c => c === '.' ? gap * .9 : w + gap); let x = -(wide.reduce((a, b) => a + b, 0) - gap) / 2;
    [...text].forEach((ch, i) => { const at = ch === '.' ? x - gap * .05 - gap * .05 : x + w / 2; g.drawImage(glyph[set][ch], at - 46, -55, 92, 110); x += wide[i]; });
  }
  // who: 'kit' (I have pliers), 'nokit' (I play CT without them), anything else: not my job (T side, dead or watching)
  function verdict(v, who) {
    const n = s => Math.max(1, Math.floor(v - s)), go = s => T('почни за {n} с', 'start within {n} s').replace('{n}', n(s)), RUN = T('ТІКАЙ!', 'RUN!');
    if (who === 'kit') return v > 5 ? ['ok', T('ЗІ ЩИПЦЯМИ ВСТИГАЄШ', 'YOUR KIT MAKES IT'), go(5)] : ['bad', RUN, T('якщо ще не розміновуєш', 'unless you are already defusing')];
    if (who === 'nokit') return v > 10 ? ['ok', T('ВСТИГАЄШ БЕЗ ЩИПЦІВ', 'TIME ENOUGH WITHOUT A KIT'), go(10)] : v > 5 ? ['warn', T('БЕЗ ЩИПЦІВ НЕ ВСТИГНЕШ', 'TOO LATE WITHOUT A KIT'), T('починати пізно: треба 10 с', 'too late to start: it takes 10 s')] : ['bad', RUN, T('якщо ще не розміновуєш', 'unless you are already defusing')];
    const more = s => T('щоб почати, лишилось {n} с', '{n} s left to start').replace('{n}', n(s));
    return v > 10 ? ['ok', T('ЩЕ ВСТИГНУТЬ БЕЗ ЩИПЦІВ', 'CAN DEFUSE WITHOUT A KIT'), more(10)] : v > 5 ? ['warn', T('ВСТИГНУТЬ ЛИШЕ ЗІ ЩИПЦЯМИ', 'ONLY WITH A KIT NOW'), more(5)] : ['bad', T('УЖЕ НЕ РОЗМІНУЮТЬ', 'TOO LATE TO DEFUSE'), ''];
  }
  const VCOL = { ok: '#6dffa4', warn: '#ffc93c', bad: '#ff5a48' }, ease = k => { k = sClamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  function countOff() { if (cdn) { cdn.cv.style.display = 'none'; cdn.pres = 0; cdn.on = false; } hand = null; }
  function prep() {                                // made while the page loads, so the hand-over after the plant does not stutter
    if (cdn) return; const cv = document.createElement('canvas'); cv.id = 'bombCv'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:52;pointer-events:none;display:none'; document.body.appendChild(cv); cdn = { cv, g: cv.getContext('2d'), pres: 0, prev: 0, t0: 0, key: '', keyT: 0, on: false, last: null }; glyph = glyphs();
    const D = Math.min(window.devicePixelRatio || 1, 2), g = cdn.g; cdn.cv.width = Math.round(innerWidth * D); cdn.cv.height = Math.round(innerHeight * D);
    for (const set of ['red', 'hot']) digits(g, '0123456789.', set); g.getImageData(0, 0, 1, 1); g.clearRect(0, 0, cdn.cv.width, cdn.cv.height);
  }
  function count(v, now, who, k) {                 // one frame; v: seconds left, k: 1 on a beep, then fades. false: no 3D here, the old box is needed
    if (!M || M.lost()) { if (cdn) cdn.cv.style.display = 'none'; return false; }
    prep(); const C = cdn, dt = Math.min(.05, Math.max(0, now - C.prev)); C.prev = now;
    if (scene && !scene.handed) { C.cv.style.display = 'none'; C.on = false; return true; }
    const S = sprites(), g = C.g, DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, land = W > H * 1.2, w = Math.round(W * DPR), h = Math.round(H * DPR), hd = hand && now - hand.at < 2.4 ? hand : null;
    if (C.cv.width !== w || C.cv.height !== h) { C.cv.width = w; C.cv.height = h; } if (!C.on) { C.on = true; C.cv.style.display = 'block'; }
    const away = fxBusy && fxCur && fxCur.kind !== 'c_bomb' && !WOT_SMALL.has(fxCur.kind), want = v < GROW && !hd && !away ? 1 : 0;      // a kill plays: step aside, only the digits stay
    C.pres = want ? Math.min(1, C.pres + dt / 1.1) : Math.max(0, C.pres - dt / .25);
    C.side = land ? Math.max(0, Math.min(1, (C.side || 0) + (away ? dt / .25 : -dt / .5))) : 0;                                                // and out of the skull's way, to the corner
    const P = ease(C.pres), n = sClamp((GROW - v) / GROW) ** 1.2, end = v < 5 ? 1 - v / 5 : 0, jig = v > 0 && v < 5 ? .6 + end : 0, jx = wr(-1, 1) * jig * H * .004, jy = wr(-1, 1) * jig * H * .004;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.setTransform(DPR, 0, 0, DPR, 0, 0);
    // the bomb
    let bx, by, bs, ba, t0 = C.t0, th = 0;
    if (hd) { th = now - hd.at; C.t0 = t0 = hd.t0; [bx, by, bs] = [hd.x, hd.y, hd.size]; ba = 1 - ease((th - .45) / 1.75); }
    else { bx = land ? W * .265 : W * .5; by = H * (land ? .52 : .56); bs = land ? Math.min(H * .40, W * .19) * mix(.36, 1, n) : Math.min(W * .345, H * .19) * mix(.36, 1, n); ba = P; }
    const at = p => { const q = mul(head, p), z = (CAM + q[1]) / CAM; return [bx + jx + q[0] * bs / z, by + jy - q[2] * bs / z]; }, head = mm(X.headTurn(.10 * end * Math.sin(now * 9), 0, 0), sway(now - t0)), text = clock(v);
    if (ba > 0) {
      const r = bs * mix(2.6, 3.4, k * n); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (hd ? 0 : .30 * k * (.4 + .6 * n)) * ba; g.drawImage(S.redSoft, bx - r, by - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
      M.lcd(hd ? '' : text, '#ff3a1c'); M.draw(w, h, head, (bx + jx) * DPR, (by + jy) * DPR, bs * (1 + .03 * k * n) * DPR, { rim: sc(RED, .55 + .5 * k + .9 * end), led: sc(RED, .25 + 5 * k), hot: sc(FIRE, .9 * end ** 3), lcd: 1.25 }, null, [0, 0, 0]);
      g.globalAlpha = ba; g.drawImage(M.cv, 0, 0, W, H);
      const [x, y] = at(M.info.led), q = bs * (.16 + .55 * k); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .85 * k * ba; g.drawImage(S.red, x - q, y - q, q * 2, q * 2); g.globalCompositeOperation = 'source-over';
    }
    if (!hd) C.last = { at: now, x: bx, y: by, size: bs, a: ba, t0 };
    // the digits: from the bomb's own screen up to the top; later they grow next to the bomb
    const ha = Math.min(W, H) * .125, hb = land ? Math.min(H * .34, W * .155) * mix(.52, 1, n) : Math.min(W * .32, H * .18) * mix(.52, 1, n), hh = mix(ha, hb, P) * (1 + (.03 + .05 * end) * k * P);
    const dx = mix(mix(W / 2, W - ha * 1.45, ease(C.side)), land ? W * .74 : W / 2, P), dy = mix(ha * .86, H * (land ? .40 : .20), P); let m = [hh / 62, 0, 0, hh / 62, dx + jx * 1.5, dy + jy * 1.5];
    if (hd && th < 1.5) { const [lx, ly, lz, lw, lh] = M.info.lcd, o = at([lx, ly, lz]), a = at([lx - lw / 2, ly, lz]), b = at([lx + lw / 2, ly, lz]), c = at([lx, ly, lz + lh / 2]), d = at([lx, ly, lz - lh / 2]), q = ease((th - .35) / 1.1), f = [(b[0] - a[0]) / 320, (b[1] - a[1]) / 320, (d[0] - c[0]) / 96, (d[1] - c[1]) / 96, ...o]; m = m.map((x, i) => mix(f[i], x, q)); g.globalAlpha = q; }
    g.save(); g.transform(...m); g.globalAlpha = 1; digits(g, text, 'red'); const hot = Math.max(v < 10 ? .55 * k : 0, end * .8); if (hot > 0) { g.globalAlpha = hot; digits(g, text, 'hot'); } g.restore();
    // is there still time?
    if (P > 0) {
      const [lvl, big, small] = verdict(v, who); if (C.key !== lvl + big) { C.key = lvl + big; C.keyT = now; }
      const pop = 1 + .22 * Math.exp(-(now - C.keyT) * 7), room = land ? W * .47 : W * .92, f0 = land ? H * .088 : W * .078, cy = land ? dy + hb * .5 + H * .13 : H * .865, put = (s, y, px, col, sc2) => {
        g.font = `800 ${px}px ${SKULL_FONT}`; const z = Math.min(1, room / Math.max(1, g.measureText(s).width)) * sc2; g.save(); g.translate(dx, y); g.scale(z, z); g.lineJoin = 'round'; g.lineWidth = px * .34; g.strokeStyle = '#000'; g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
      g.globalAlpha = P; g.textAlign = 'center'; g.textBaseline = 'middle'; put(big, cy, f0 * (lvl === 'bad' && v < 5 ? 1.25 : 1), VCOL[lvl], pop * (lvl === 'bad' ? 1 + .05 * k : 1)); if (small) put(small, cy + f0 * 1.05, f0 * .60, '#ffe9e4', 1);
    }
    g.globalAlpha = 1; return true;
  }

  function play(e, done) {
    const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, u = Math.min(W, H) / 360, D = Math.hypot(W, H), land = W > H * 1.2;
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.display = 'block';
    const g = c.getContext('2d'), S = sprites(), kind = e.kind, boom = kind === 'c_boom', CX = W / 2, CY = H * .40, SIZE = land ? Math.min(H * .235, W * .2) : Math.min(W * .275, H * .17);
    const name = { c_bomb: 'BOMB PLANTED', c_defuse: 'BOMB DEFUSED', c_boom: 'BOOM!' }[kind], title = words((fxTitle(e) || name).toUpperCase(), W * .92, Math.round((boom ? (land ? 132 : 104) : land ? 66 : 54) * u), boom ? null : TITLES[kind]), sub = (fxSub(e) || '').toUpperCase();
    let t = 0; const P = [], A = [], ev = [], at = (t, f) => ev.push({ t, f });
    const near = kind !== 'c_bomb' && cdn && cdn.last && performance.now() / 1000 - cdn.last.at < .4 && cdn.last.a > .5 ? cdn.last : null;   // the countdown's big bomb is on screen: go on from it
    const now0 = performance.now() / 1000, me = scene = { kind, handed: false };
    let cx = CX, cy = CY, size = SIZE, sw = 0, floorY = 0; const put = (x, y, s) => { cx = x; cy = y; size = s; floorY = y + s * 1.16; }; put(...(near ? [near.x, near.y, near.size] : [CX, CY, SIZE]));
    let from = 0, shake = 0, shakeT = -9, turn, light, text = '40.0', tcol = '#ff3a1c', TXT, DUR, rate = () => 1, pose = null, led = 0, flash = null, rings = [], lift = t => 0, under = 1, hide = false;
    const spot = (m, p, dy) => { const q = mul(m, p), w = (CAM + q[1]) / CAM; return [cx + q[0] * size / w, cy - (q[2] + (dy || 0)) * size / w]; };
    const burst = (x, y, n, a, spread, v0, v1, cols, life = 1) => { for (let i = 0; i < n; i++) { const b = a + wr(-spread, spread), v = wr(v0, v1) * u; P.push({ x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, c: wpick(cols), life: wr(.3, .9) * life, age: 0, w: wr(.9, 2.5) * u }); } };
    const cloud = (im, x, y, n, v0, v1, r0, r1, life, up = 0, a = .5, add = false) => { for (let i = 0; i < n; i++) { const b = wr(0, 6.28), v = wr(v0, v1) * u; A.push({ im, x: x + Math.cos(b) * r0 * u * .3, y: y + Math.sin(b) * r0 * u * .3, vx: Math.cos(b) * v, vy: Math.sin(b) * v * .8, up: up * u, r: wr(r0, r1) * u, life: wr(.7, 1) * life, age: 0, a, add, s: wr(-1, 1), rot: wr(0, 6) }); } };
    const ring = (t, x, y, col, r, len, w, flat = 1) => rings.push({ t, x, y, col, r, len, w, flat });
    const hit = (t, k) => { shakeT = t; shake = k * u; };
    const base = t => sway(t + sw);

    if (kind === 'c_bomb') {
      // it drops out of the dark spinning, hits the ground, the code goes in, the clock starts
      const LAND = .42, CODE = LAND + .16, KEYS = 7, STEP = .075, ARM = CODE + KEYS * STEP + .06; TXT = ARM + .04; DUR = 3.3;
      lift = t => t < LAND ? 4.2 * (1 - (t / LAND) ** 2) : .16 * Math.abs(Math.sin((t - LAND) * 14)) * Math.exp(-(t - LAND) * 9); under = 1;
      turn = t => { const k = 1 - Math.min(1, t / LAND), r = t > LAND ? Math.exp(-(t - LAND) * 8) * Math.sin((t - LAND) * 26) : 0; return mm(X.headTurn(-2.6 * k, -.9 * k, .7 * k + .05 * r), base(t)); };
      at(LAND, t => { hit(t, 13); buzz(35); cloud(S.smoke, cx, floorY, 16, 60, 260, 16, 40, 1.1, 0, .55); burst(cx, floorY, 26, -Math.PI / 2, 1.5, 120, 620, ['#ffd9a0', '#ffb060', '#ffffff'], .7); ring(t, cx, floorY, '#ffb4a6', W * .42, .5, 3, .22); });
      const code = wpick(['7418529', '1593574', '3692581']).split(''); pose = M.info.parts.map(() => null);
      code.forEach((d, i) => at(CODE + i * STEP, t => { text = code.slice(0, i + 1).join(''); led = t; const k = M.info.parts.findIndex(p => p[5] === 'key' + '123456789*0#'.indexOf(d)); if (k >= 0) pose[k] = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: [0, .035, 0], t }; }));
      at(ARM, t => { text = null; from = t; led = t; hit(t, 7); buzz([20, 30, 40]); const [x, y] = spot(turn(t), M.info.led); ring(t, x, y, '#ff5a44', D * .55, .7, 5); flash = { t, col: '#ff2a1a', a: .30, len: .3 }; });
      for (let b = ARM + .5; b < DUR - .3; b += .5) at(b, t => { led = t; const [x, y] = spot(turn(t), M.info.led); ring(t, x, y, '#ff5a44', D * .42, .55, 3); });
      light = t => { const k = Math.exp(-(t - led) * 6) * (led ? 1 : 0); return { rim: sc(RED, .55 + .5 * k), led: sc(RED, .25 + 5 * k), lcd: t < CODE ? .25 : 1.25 }; };
      rate = t => t >= LAND && t < LAND + .010 ? .12 : 1;
    } else if (kind === 'c_defuse') {
      // the lamp races, the red wire is cut, everything goes cold and blue
      const CUT = .78; TXT = CUT + .10; DUR = 3.0; pose = M.info.parts.map(() => null); let off = false; const was = bombLeft(), freeze = was != null ? clock(was) : e.demo ? '06.7' : '--.-';
      const iA = M.info.parts.findIndex(p => p[5] === 'cutA'), iB = M.info.parts.findIndex(p => p[5] === 'cutB'); text = freeze;
      if (near) sw = now0 - near.t0;
      turn = t => { const k = eOutC(sClamp(t / .7)); if (near) put(near.x + (CX - near.x) * k, near.y + (CY - near.y) * k, near.size + (SIZE - near.size) * k); return mm(X.headTurn((near ? 0 : .5) * (1 - k) - .20 * k, 0, 0), base(t)); };
      for (let b = .10; b < CUT; b += .11) at(b, t => { led = t; });
      at(CUT, t => { off = true; if (text === '--.-') text = 'OFF'; hit(t, 8); buzz([15, 40, 15]); const [x, y] = spot(turn(t), M.info.cut); burst(x, y, 70, 0, 3.14, 160, 900, ['#ffffff', '#dcf4ff', '#58c8ff', '#2fb4ff']); ring(t, x, y, '#9fe0ff', D * .7, .7, 7); ring(t + .10, x, y, '#3fb4ff', D * .55, .7, 4); flash = { t, col: '#bfeaff', a: .55, len: .28, x, y }; tcol = '#4cc8ff'; });
      lift = t => .05 * Math.sin(t * 2);
      light = t => {
        const b = t - CUT; if (off) { const k = sClamp(b * 14), q = .9 * Math.exp(-b * 5); pose[iA] = { m: axis(0, 0, 1, -.28 * k * (1 + q * Math.sin(b * 40))), o: [-.05 * k, -.10 * k, -.16 * k] }; pose[iB] = { m: axis(0, 1, 0, .22 * k * (1 + q * Math.sin(b * 36))), o: [.10 * k, -.05 * k, .05 * k] }; }
        const k = Math.exp(-(t - led) * 14); return off ? { rim: sc(BLUE, .9 + 1.6 * Math.exp(-b * 3)), led: sc(hex('#35ff7a'), .25 + 2.2 * Math.exp(-((b - .5) ** 2) * 20) + (b > .5 ? .9 : 0)), lcd: b < .5 && Math.sin(b * 60) > 0 ? .2 : 1.1, hot: sc(BLUE, 1.2 * Math.exp(-b * 8)) } : { rim: sc(RED, .9), led: sc(RED, .3 + 5 * k), lcd: 1.25 };
      };
      rate = t => t >= CUT - .12 && t < CUT ? .45 : t >= CUT && t < CUT + .012 ? .10 : 1;
    } else {
      // the last beeps, light through the seams, then everything flies at the viewer
      const B = .92, KICK = B + .06; TXT = B + .34; DUR = B + 2.35; pose = null; let F = null, swell = 0;
      [0, .22, .40, .54, .65, .73, .79, .84, .88].forEach(b => at(b, t => { led = t; hit(t, 2 + b * 7); }));
      if (near) { t = B - .10; sw = now0 - near.t0 - t; }
      turn = t => { const n = near ? 0 : sClamp(t / B); return mm(X.headTurn(.30 * n, -.08 * n, 0), base(t)); };
      lift = t => 0; text = null;
      at(B, t => {
        hit(t, 30); buzz([60, 30, 180]); under = 0; const m = turn(t), [x, y] = [cx, cy]; flash = { t, col: '#fff4dc', a: 1, len: .30 };
        F = M.info.parts.map(p => { const d = [p[2], p[3] * .6, p[4]], l = Math.hypot(...d) || 1, big = /block|box|tape/.test(p[5]), v = big ? wr(3.2, 5.4) : wr(5, 10), ax = [wr(-1, 1), wr(-1, 1), wr(-1, 1)], al = Math.hypot(...ax) || 1; return { v: [d[0] / l * v + wr(-1, 1), d[1] / l * v * .6 - wr(.5, big ? 3.2 : 5), d[2] / l * v + wr(.5, 2.6)], ax: ax.map(q => q / al), w: wr(2, big ? 5 : 13), o: [0, 0, 0], m: null }; }); pose = F;
        burst(x, y, 170, 0, 3.14, 300, 2100, ['#ffffff', '#ffe7a0', '#ffb347', '#ff6a00'], 1.25);
        cloud(S.fire, x, y, 8, 60, 300, 40, 80, .5, 40, .6, true); cloud(S.flame, x, y, 24, 90, 620, 50, 110, .95, 60, .8, true); cloud(S.flame2, x, y, 30, 140, 760, 56, 130, 1.45, 80, .8, true); cloud(S.smokeHot, x, y, 20, 120, 460, 60, 120, 1.9, 70, .7); cloud(S.smoke, x, y, 26, 60, 420, 70, 150, 2.7, 60, .75);
        [['#fff4dc', .75, 12], ['#ffb347', .65, 8], ['#ff7a00', .55, 5]].forEach(([col, r, w], i) => ring(t + i * .08, x, y, col, D * r, .75, w)); ring(t, x, floorY, '#ffd9a0', W * .9, .8, 9, .20);
      });
      light = t => {
        const b = t - B, k = Math.exp(-(t - led) * 12);
        if (F) { const dr = .9, q = (1 - Math.exp(-dr * b)) / dr; for (const f of F) { for (let i = 0; i < 3; i++) f.o[i] = f.v[i] * q; f.o[2] -= 2.8 * b * b; f.gone = f.o[1] < -7.4 || f.o[2] < -8; f.m = axis(f.ax[0], f.ax[1], f.ax[2], f.w * q); } return { char: sClamp((b - .05) / .3), rim: sc(FIRE, 1.4 + 2 * Math.exp(-b * 3)), core: sc(FIRE, 26 * Math.exp(-b * 2.6)), hot: sc(FIRE, 5 * Math.exp(-b * 5)), lcd: Math.sin(b * 50) > 0 ? .9 * Math.exp(-b) : .1 }; }
        const n = sClamp((t - .35) / (B - .35)); return { rim: sc(RED, .9 + 1.5 * n), led: sc(RED, .3 + 6 * k), hot: sc(FIRE, 1.6 * n ** 4), lcd: 1.3 };
      };
      rate = t => t >= B && t < B + .016 ? .10 : t >= KICK && t < KICK + .16 ? .42 : 1;
      text = 'run';
    }

    const embers = Array.from({ length: 30 }, () => ({ x: wr(0, W), y: wr(0, H), v: wr(12, 46) * u, r: wr(.6, 1.7) * u, p: wr(0, 6) }));
    function draw(t, dt) {
      for (const x of ev) if (!x.done && t >= x.t) { x.done = true; x.f(t); }
      const out = sClamp((DUR - t) / .4), L = light(t), head = turn(t), dy = lift(t), B = .92;
      if (pose && kind === 'c_bomb') pose.forEach((f, i) => { if (f) { f.o[1] = .045 * Math.max(0, 1 - (t - f.t) / .10); } });
      M.lcd(text === null ? clock(left(t - from)) : text === 'run' ? clock(Math.max(0, B - t)) : text, tcol);
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const q = Math.exp(-(t - shakeT) * 8); g.translate(wr(-1, 1) * shake * q, wr(-1, 1) * shake * q);
      const cold = kind === 'c_defuse' && tcol !== '#ff3a1c', glow = Math.exp(-(t - led) * 6);
      g.globalCompositeOperation = 'lighter';
      const br = size * 3.1; g.globalAlpha = (boom && t > B ? .55 * Math.exp(-(t - B) * 2) : 0) * out; g.drawImage(cold ? S.blueSoft : boom && t > B ? S.deep : S.redSoft, cx - br, cy - br, br * 2, br * 2);
      for (const p of embers) { p.y -= p.v * dt; if (p.y < -5) p.y = H + 5; g.globalAlpha = (.35 + .35 * Math.sin(t * 5 + p.p)) * sClamp(t / .4) * out; g.fillStyle = cold ? '#7fd0ff' : boom ? '#ffa53a' : '#ff6a4a'; g.beginPath(); g.ellipse(p.x + Math.sin(t * 1.5 + p.p) * 6 * u, p.y, p.r, p.r * 1.9, 0, 0, 6.2832); g.fill(); }
      g.globalCompositeOperation = 'source-over';
      puffs(false, t, dt, out);
      const w0 = boom && t < B ? 1 + .05 * sClamp((t - .4) / .5) ** 2 + .02 * glow : 1, fade = (near ? 1 : sClamp(t / .14)) * sClamp((DUR - .1 - t) / .4);
      const gone = me.handed;                       // the countdown has taken the bomb over
      if (kind === 'c_bomb' && !gone && t >= DUR - .5 && bombEnd !== null && !e.still) { me.handed = true; const n = performance.now() / 1000; hand = { at: n, x: cx, y: cy, size, t0: n - t }; }
      if (!gone && (!boom || t < B + 2.2)) { M.draw(c.width, c.height, head, cx * DPR, cy * DPR, size * w0 * DPR, L, pose, [0, 0, dy]); g.globalAlpha = fade; g.drawImage(M.cv, 0, 0, W, H); }
      g.globalCompositeOperation = 'lighter';
      if (boom && t < B && t > .35) { const n = sClamp((t - .35) / (B - .35)), r = size * (1 + 1.6 * n); g.globalAlpha = .75 * n ** 3; g.drawImage(S.fire, cx - r, cy - r, r * 2, r * 2); }
      // the lamp's halo
      if (!gone && !(boom && t > B)) { const [x, y] = spot(head, M.info.led, dy), r = size * (cold ? .35 : .16 + .55 * glow); g.globalAlpha = (cold ? 0 : led ? .85 * glow : 0) * fade; g.drawImage(S.red, x - r, y - r, r * 2, r * 2); }
      puffs(true, t, dt, out);
      for (const r of rings) { const k = (t - r.t) / r.len; if (k < 0 || k >= 1) continue; g.globalAlpha = (1 - k) * .7 * out; g.strokeStyle = r.col; g.lineWidth = (r.w * (1 - k) + .6) * u; g.beginPath(); g.ellipse(r.x, r.y, r.r * eOutC(k), r.r * eOutC(k) * r.flat, 0, 0, 6.2832); g.stroke(); }
      for (const p of P) {
        p.age += dt; if (p.age > p.life) continue; const k = p.age / p.life, sx = p.x, sy = p.y, dr = Math.exp(-dt * 1.8); p.vx *= dr; p.vy = p.vy * dr + 480 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.globalAlpha = (1 - k) * out; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx - (p.x - sx) * 1.5, sy - (p.y - sy) * 1.5); g.lineTo(p.x, p.y); g.stroke();
      }
      if (flash && t < flash.t + flash.len) {
        const k = 1 - (t - flash.t) / flash.len; g.globalAlpha = flash.a * k * k;
        const r = boom ? D * .55 * (1.2 - k * .4) : flash.x != null ? size * 2.4 * (1.2 - k * .5) : size * 1.8, x = flash.x != null ? flash.x : cx, y = flash.x != null ? flash.y : cy; g.drawImage(boom ? S.white : flash.x != null ? S.blue : S.red, x - r, y - r, r * 2, r * 2);
      }
      g.globalCompositeOperation = 'source-over';
      if (t >= TXT) {
        const a = t - TXT, p = sClamp(a / .16), big = boom ? 1.6 : 1.1, s2 = (1 + big - big * eOutC(p)) * (1 + .016 * a), ty = H * (boom ? (land ? .47 : .42) : land ? .82 : .66);
        g.save(); g.globalAlpha = Math.min(1, p * 1.4) * out; g.translate(CX, ty); g.scale(s2, s2); g.drawImage(title.cv, -title.w / 2, -title.h / 2);
        if (a < .25) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - a / .25; g.drawImage(title.cv, -title.w / 2, -title.h / 2); }
        g.restore();
        if (sub && a > .2) { g.globalAlpha = sClamp((a - .2) / .25) * out; g.font = `700 ${Math.round(14 * u)}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd2ca'; if ('letterSpacing' in g) g.letterSpacing = `${(4 * u).toFixed(1)}px`; g.lineJoin = 'round'; g.lineWidth = 5 * u; g.strokeStyle = '#000'; g.strokeText(sub, CX, ty + (land ? 44 : 38) * u); g.fillText(sub, CX, ty + (land ? 44 : 38) * u); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
      }
      g.globalAlpha = 1;
    }
    function puffs(add, t, dt, out) {              // fire and smoke
      g.globalCompositeOperation = add ? 'lighter' : 'source-over';
      for (const p of A) {
        if (p.add !== add) continue; p.age += dt; if (p.age > p.life) continue;
        const k = p.age / p.life, dr = Math.exp(-dt * 2.6); p.vx *= dr; p.vy = p.vy * dr - p.up * dt; p.x += p.vx * dt; p.y += p.vy * dt; const r = p.r * (.55 + 1.15 * eOutC(k));
        g.save(); g.globalAlpha = p.a * Math.min(1, k * 8) * (1 - k) ** 1.2 * out; g.translate(p.x, p.y); g.rotate(p.rot + p.s * p.age); g.drawImage(p.im, -r, -r, r * 2, r * 2); g.restore();
      }
    }

    let prev = performance.now(); const step = dt => { const d = dt * rate(t); t += d; return d; };
    if (FREEZE != null) { while (t < Math.min(FREEZE, DUR)) { const d = step(1 / 60); draw(t, d); } return; }
    (function frame(now) {
      const dt = Math.min(.05, Math.max(0, (now - prev) / 1000)); prev = now; draw(t, step(dt));
      if (t < DUR && !e.cut && !M.lost()) requestAnimationFrame(frame);
      else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; if (scene === me) scene = null; if (M.lost()) M = null; done(); }
    })(prev);
  }

  const KINDS = new Set(['c_bomb', 'c_defuse', 'c_boom']);
  window.PDBomb3D = { can: e => KINDS.has(e.kind) && !!M && !M.lost(), play, count, countOff, ready: load().catch(err => console.warn('bomb3d', err)), get model() { return M; } };
})();
