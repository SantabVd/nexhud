// Counter-Strike 2 kills (headshot, kill, double, triple, quadra, ACE) with NexHUD's own 3D skull, drawn live with WebGL (model: reel/blender/skull_export.py).
// static/skull3d/: skull.dat + skull.json (the whole head, its 32 pieces, 14 teeth), *_color.webp (bone; the alpha holds
// the embers) and *_normal.webp (relief). The pieces are real and thick, they turn and fly differently every time.
// No WebGL or the model is not loaded: the older painted scene from csfx.js plays.
// Uses the page helpers: $, wr, wpick, wShell, fxTitle, fxSub, sClamp, eOutC, eOutBack, sRgba, SKULL_FONT.
(function () {
  const Q = new URLSearchParams(location.search), FREEZE = Q.get('csfreeze') == null ? null : parseFloat(Q.get('csfreeze'));
  const BASE = (document.currentScript && document.currentScript.src || '/static/skull3d.js').replace(/[^/]*$/, '') + 'skull3d/';
  const CAM = 9.2, hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
  let M = null;                                                        // the model, once it is ready

  // --------------------------------------------------------------- the model
  const VS = `attribute vec4 aP; attribute vec2 aT; uniform mat3 uH, uR; uniform vec3 uC, uO, uHit, uW; uniform vec4 uV; uniform float uK;
    varying vec2 vT; varying vec3 vP, vR; varying float vCut, vD;
    void main() {
      vec3 r = aP.xyz * 1.6; vR = r; vT = aT; vCut = aP.w; vD = distance(r, uHit);
      vec3 q = uH * ((uR * (r - uC)) * uK + uC + uO); vP = q; q += uW;
      float w = (${CAM.toFixed(1)} + q.y) / ${CAM.toFixed(1)};
      gl_Position = vec4(q.x * uV.x + uV.z * w, q.z * uV.y + uV.w * w, q.y / 16.0 * w, w);
    }`;
  const FS = `precision highp float; uniform sampler2D tC, tN; uniform mat3 uH, uR; uniform vec3 uFire, uLamp; uniform float uHeat, uBlast, uFlash, uEmber, uA;
    varying vec2 vT; varying vec3 vP, vR; varying float vCut, vD;
    float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main() {
      vec4 t = texture2D(tC, vT); vec3 n = normalize(uH * (uR * (texture2D(tN, vT).xyz * 2.0 - 1.0)));
      vec3 bone = pow(t.rgb, vec3(2.2)) * .92; bone *= smoothstep(.0, .22, bone.g) * .75 + .25;
      float open = smoothstep(.015, .16, bone.g), sp0 = vCut > .01 ? noise(vR * 26.0) * .6 + noise(vR * 61.0) * .4 : 0.0;   // open: not in a socket or a crease
      bone = mix(bone, vec3(.150, .132, .088) * (.55 + .75 * smoothstep(.2, .8, sp0)), vCut); open = mix(open, .22, vCut);
      vec3 v = normalize(vec3(0.0, -${CAM.toFixed(1)}, 0.2) - vP), k = normalize(vec3(-1.7, -3.6, 4.8)), h = normalize(k + v);
      float kd = max(dot(n, k), 0.0), sp = pow(max(dot(n, h), 0.0), 26.0) * .22 * step(.01, kd);
      vec3 c = bone * (vec3(2.05, 2.1, 2.2) * kd + vec3(.16, .18, .24) * (.55 - .45 * n.y) + .02) + vec3(sp * open) * (.3 + bone);
      float rim = pow(1.0 - max(dot(n, v), 0.0), 2.0);
      c += uFire * bone * open * (pow(max(dot(n, normalize(vec3(2.7, 1.5, 1.0))), 0.0), 1.2) + pow(max(dot(n, normalize(vec3(-2.8, 1.3, -.4))), 0.0), 1.2)) * (1.7 + 3.4 * rim) * (1.0 - .6 * vCut);
      vec3 L = uLamp - vP; float d2 = dot(L, L);
      c += uFire * (bone + .02) * uBlast * max(dot(n, L) / sqrt(d2), 0.0) / (d2 + .12);
      c += uFire * (1.0 - t.a) * 1.25 * uEmber * (1.0 - vCut);
      c += (uFire * vec3(1.0, .85, 1.0) * (.7 + .4 * sp0) + (uFire * .7 + vec3(.22, .38, .22)) * max(uHeat - .7, 0.0) * exp(-vD * 2.6)) * vCut * max(uHeat - .2, 0.0) * exp(-vD * .9);
      c += uFlash * (bone + .1) * vec3(1.0, .93, .8) * exp(-vD * 1.6);
      c = c * (1.0 + c * .06) / (1.0 + c * .55);
      gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0) * uA;
    }`;

  function build(info, bin, pics) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('skull3d', gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, 'aP'); gl.bindAttribLocation(pr, 1, 'aT'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const U = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
    const buf = (kind, T, name) => { const [o, n] = info.at[name], b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, new T(bin, o, n), gl.STATIC_DRAW); return b; };
    const tex = (im, alpha) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const f = alpha ? gl.RGBA : gl.RGB; gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    };
    const set = (k, i) => ({ v: buf(gl.ARRAY_BUFFER, Int16Array, k + 'v'), t: buf(gl.ARRAY_BUFFER, Uint16Array, k + 't'), i: buf(gl.ELEMENT_ARRAY_BUFFER, Uint16Array, k + 'i'), c: tex(pics[i], true), n: tex(pics[i + 1], false) });
    const W = set('W', 0), P = set('P', 2);
    gl.uniform1i(U.tC, 0); gl.uniform1i(U.tN, 1); gl.uniform3fv(U.uHit, info.hit);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const use = s => {
      gl.bindBuffer(gl.ARRAY_BUFFER, s.v); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.t); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.i);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.n);
    };
    const I = [1, 0, 0, 0, 1, 0, 0, 0, 1], part = (p, q) => {
      if (q && q.o[2] < -7) return;                                    // fell out of the picture long ago
      gl.uniformMatrix3fv(U.uR, false, q ? q.m : I); gl.uniform3f(U.uC, p[2], p[3], p[4]); gl.uniform3f(U.uO, q ? q.o[0] : 0, q ? q.o[1] : 0, q ? q.o[2] : 0); gl.uniform1f(U.uK, q ? q.k : 1);
      gl.drawElements(gl.TRIANGLES, p[1], gl.UNSIGNED_SHORT, p[0] * 2);
    };
    return {
      cv, info, lost: () => gl.isContextLost(),
      begin(w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
      // one skull: head turn (matrix), centre and unit in pixels, its light; `pose` = null (whole) or {pieces, teeth}; `at` = its place in space
      skull(head, x, y, size, L, pose, at, mirror) {
        const w = cv.width, h = cv.height;
        gl.frontFace(mirror ? gl.CW : gl.CCW); gl.uniform3fv(U.uW, at || [0, 0, 0]); gl.uniformMatrix3fv(U.uH, false, head); gl.uniform4f(U.uV, size / w * 2, size / h * 2, x / w * 2 - 1, 1 - y / h * 2);
        gl.uniform3fv(U.uFire, L.fire); gl.uniform3fv(U.uLamp, mul(head, [-.15, -.25, .35]));
        for (const [u, v] of [['uHeat', L.heat || 0], ['uBlast', L.blast || 0], ['uFlash', L.flash || 0], ['uEmber', L.ember == null ? 1 : L.ember], ['uA', L.a == null ? 1 : L.a]]) gl.uniform1f(U[u], v);
        use(W);
        if (!pose) part(info.whole[0]);
        for (let i = 1; i < info.whole.length; i++) part(info.whole[i], pose && pose.teeth[i - 1]);
        if (pose) { use(P); info.pieces.forEach((p, i) => part(p, pose.pieces[i])); }
      },
    };
  }

  // matrices by columns, as WebGL wants them; x right, y away from the viewer, z up
  const mul = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  function axis(x, y, z, a) {
    const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
    return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
  }
  const mm = (a, b) => [...mul(a, b.slice(0, 3)), ...mul(a, b.slice(3, 6)), ...mul(a, b.slice(6, 9))];
  const headTurn = (yaw, pitch, roll) => mm(axis(0, 0, 1, yaw), mm(axis(1, 0, 0, pitch), axis(0, 1, 0, roll)));

  async function load() {
    const pic = async n => { const im = new Image(); im.src = BASE + n; await im.decode(); return im; };
    const [info, bin, ...pics] = await Promise.all([fetch(BASE + 'skull.json').then(r => r.json()), fetch(BASE + 'skull.dat').then(r => r.arrayBuffer()),
      pic('w_color.webp'), pic('w_normal.webp'), pic('p_color.webp'), pic('p_normal.webp')]);
    const m = build(info, bin, pics); if (!m) return;
    // a full-size rehearsal nobody sees: both sets of pictures reach the graphics chip now, so the first headshot does not stutter
    const D = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(innerWidth * D), h = Math.round(innerHeight * D), L = { fire: [1, .5, 0] }, eye = document.createElement('canvas'); eye.width = eye.height = 8;
    for (const pose of [null, rest(info)]) { m.begin(w, h); m.skull(headTurn(0, 0, 0), w / 2, h / 2, h * .3, L, pose); eye.getContext('2d').drawImage(m.cv, 0, 0, 8, 8); }
    M = m;
  }
  const rest = info => ({ pieces: info.pieces.map(() => null), teeth: info.whole.slice(1).map(() => null) });

  // how every piece flies: away from the hole, the near ones fast, the face slower
  function scatter(info, push) {
    const H = info.hit;
    const one = (p, tooth) => {
      const d = [p[2] - H[0], p[3] - H[1], p[4] - H[2]], l = Math.hypot(...d) || 1, near = Math.exp(-((l / .75) ** 2)), v = (tooth ? wr(1.2, 2.6) : wr(1.3, 2.1)) + near * wr(2.2, 4.2);
      const ax = [wr(-1, 1), wr(-1, 1), wr(-1, 1)], al = Math.hypot(...ax) || 1;
      return { v: [d[0] / l * v + push[0] * wr(.5, 1) + wr(-.4, .4), d[1] / l * v * .8 + push[1] + wr(-1.6, .5) - near * 1.2, d[2] / l * v + push[2] + wr(.3, 1.5)], d: d.map(x => x / l),
               ax: ax.map(x => x / al), w: wr(1.2, 3.2) * (tooth ? 2.5 : 1) + near * wr(3, 7), delay: tooth ? .05 + l * .03 : l * .045, near, m: axis(0, 0, 1, 0), o: [0, 0, 0], k: 1 };
    };
    return { pieces: info.pieces.map(p => one(p, false)), teeth: info.whole.slice(1).map(p => one(p, true)) };
  }
  function fly(q, t, gap) {                        // t: seconds since the break; gap: how far the cracks have opened before it
    const lt = Math.max(0, t - q.delay), dr = 1.1, e = (1 - Math.exp(-dr * lt)) / dr;
    for (let i = 0; i < 3; i++) q.o[i] = q.v[i] * e + q.d[i] * gap * (.35 + q.near);
    q.o[2] -= 2.6 * lt * lt;
    const a = q.w * e * 1.2, m = axis(q.ax[0], q.ax[1], q.ax[2], a); q.m = m;
  }

  // --------------------------------------------------------------- the scene
  function glowSprite(col, core = 'rgba(255,255,255,1)') {
    const R = 128, cv = document.createElement('canvas'); cv.width = cv.height = R * 2; const g = cv.getContext('2d'), gr = g.createRadialGradient(R, R, 0, R, R, R);
    gr.addColorStop(0, core); gr.addColorStop(.16, sRgba(col, .9)); gr.addColorStop(.45, sRgba(col, .3)); gr.addColorStop(1, sRgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2); return cv;
  }
  function words(text, maxW, fs, T) {              // the title: heavy slanted letters, hot at the bottom; T: a tier's colours instead of gold
    const m = document.createElement('canvas').getContext('2d'), F = () => `italic 900 ${fs}px ${SKULL_FONT}`;
    m.font = F(); let tw = m.measureText(text).width; if (tw > maxW) { fs = Math.floor(fs * maxW / tw); m.font = F(); tw = m.measureText(text).width; }
    const pad = Math.ceil(fs * .6), cv = document.createElement('canvas'); cv.width = Math.ceil(tw + pad * 2); cv.height = Math.ceil(fs * 1.1 + pad * 2);
    const g = cv.getContext('2d'), x = cv.width / 2, y = cv.height / 2 + fs * .05; g.font = F(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.shadowColor = T ? T.col : '#ff7a00'; g.shadowBlur = fs * .45; g.lineWidth = Math.max(3, fs * .12); g.strokeStyle = T ? '#04060c' : '#140700'; g.strokeText(text, x, y); g.strokeText(text, x, y); g.shadowBlur = 0;
    const gr = g.createLinearGradient(0, y - fs * .42, 0, y + fs * .42); (T ? T.spark : ['#fffaf0', '#ffe3b0', '#ffb02e', '#ff6a00']).forEach((k, i) => gr.addColorStop([0, .5, .62, 1][i], k));
    g.fillStyle = gr; g.fillText(text, x, y); return { cv, w: cv.width, h: cv.height };
  }
  let sprites = null;

  function playHead(e, done) {
    const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, u = Math.min(W, H) / 360, D = Math.hypot(W, H);
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.display = 'block';
    const g = c.getContext('2d'), land = W > H * 1.2, S = sprites || (sprites = { fire: glowSprite('#ff8a12'), white: glowSprite('#fff2dc'), back: glowSprite('#ff7a0a', '#ff7a0a') });
    const FIRE = hex('#ff7d0a'), SPARK = ['#ffffff', '#ffe7a0', '#ffb347', '#ff7a00'];
    const size = Math.min(W * .27, H * (land ? .225 : .16)), cx = W / 2, cy = H * (land ? .385 : .40);                     // pixels per one unit of the model (the skull is about 2 x 2.3)
    const HIT = .78, BRK = HIT + .13, TXT = BRK + .10, DUR = BRK + 1.95, ANG = .20;                                          // the bullet comes from the left, slightly down
    const pose = scatter(M.info, [1.5, .5, .1]), title = words((fxTitle(e) || 'HEADSHOT!').toUpperCase(), W * .9, Math.round((land ? 74 : 58) * u)), sub = (fxSub(e) || '').toUpperCase();
    const P = [], embers = Array.from({ length: 34 }, () => ({ x: wr(0, W), y: wr(0, H), v: wr(12, 46) * u, r: wr(.6, 1.7) * u, p: wr(0, 6) }));
    const turn = t => {
      const i = eOutC(sClamp(t / .7)), k = t > HIT ? Math.exp(-(t - HIT) * 5) * (1 - Math.exp(-(t - HIT) * 60)) : 0;
      return headTurn(-.62 * (1 - i) + .16 + .03 * Math.sin(t * 2.1) + .26 * k, .05 * Math.sin(t * 1.7) + .04 - .12 * k, .10 * k);
    };
    const spot = (m, p) => { const q = mul(m, p), w = (CAM + q[1]) / CAM; return [cx + q[0] * size / w, cy - q[2] * size / w]; };   // a point of the model on the screen
    const burst = (x, y, n, a, spread, v0, v1) => { for (let i = 0; i < n; i++) { const b = a + wr(-spread, spread), v = wr(v0, v1) * u; P.push({ k: 's', x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, c: wpick(SPARK), life: wr(.3, .8), age: 0, w: wr(.9, 2.3) * u }); } };
    let fired = 0, shake = 0, shakeT = -1;
    const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (err) {} };

    function draw(t, dt) {
      const out = sClamp((DUR - t) / .4), head = turn(t), [hx, hy] = spot(head, M.info.hit);
      if (t >= HIT && fired < 1) { fired = 1; shake = 9 * u; shakeT = t; burst(hx, hy, 46, ANG, .4, 400, 1400); burst(hx, hy, 18, ANG + Math.PI, .8, 150, 520); buzz([18, 30, 50]); }
      if (t >= BRK && fired < 2) {
        fired = 2; shake = 12 * u; shakeT = t; burst(hx, hy, 70, ANG, 2.2, 200, 1100);
        for (let i = 0; i < 12; i++) { const a = wr(0, 6.28), v = wr(40, 190) * u; P.push({ k: 'd', x: hx, y: hy, vx: Math.cos(a) * v + 60 * u, vy: Math.sin(a) * v, life: wr(.7, 1.3), age: 0, r: wr(16, 38) * u }); }
      }
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const q = shakeT >= 0 ? Math.exp(-(t - shakeT) * 9) : 0, ox = wr(-1, 1) * shake * q, oy = wr(-1, 1) * shake * q; g.translate(ox, oy);
      g.globalCompositeOperation = 'lighter';
      // no dark plate: the dashboard shows around the skull. Embers in the air, and fire behind the head only when it breaks
      const br = size * (2.1 + .08 * Math.sin(t * 5)), be = t < BRK ? 0 : .5 * Math.exp(-(t - BRK) * 4);
      g.globalAlpha = be * out; g.drawImage(S.back, cx - br, cy - br, br * 2, br * 2);
      for (const p of embers) { p.y -= p.v * dt; if (p.y < -5) p.y = H + 5; g.globalAlpha = (.35 + .35 * Math.sin(t * 5 + p.p)) * sClamp(t / .4) * out; g.fillStyle = '#ffa53a'; g.beginPath(); g.ellipse(p.x + Math.sin(t * 1.5 + p.p) * 6 * u, p.y, p.r, p.r * 1.9, 0, 0, 6.2832); g.fill(); }
      // the skull
      const bt = t - BRK, gap = t < HIT ? 0 : .055 * eOutC(sClamp((t - HIT) / .10)), broken = t >= HIT;
      if (broken) { for (const k of ['pieces', 'teeth']) for (const s of pose[k]) fly(s, bt, k === 'teeth' ? gap * .3 : gap); }
      const L = { fire: FIRE, a: 1, ember: 1 + (broken ? 1.4 * Math.exp(-Math.max(0, bt) * 2) : .25 * Math.sin(t * 7)), heat: broken ? (bt < 0 ? 1.5 : 1.7 * Math.exp(-bt * 2.6)) : 0,
                  blast: broken ? (bt < 0 ? .5 : 2.6 * Math.exp(-bt * 5)) : 0, flash: broken ? 3.2 * Math.exp(-(t - HIT) * 22) : 0 };
      const born = eOutBack(sClamp(t / .4)), sz = size * (.72 + .28 * born);
      M.begin(c.width, c.height); M.skull(head, cx * DPR, cy * DPR, sz * DPR, L, broken ? pose : null);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = sClamp(t / .22) * sClamp((DUR - .1 - t) / .4); g.drawImage(M.cv, 0, 0, W, H);
      // the bullet, the flash and the ring
      g.globalCompositeOperation = 'lighter';
      // the sight closes in on the temple
      if (t < HIT + .3) {
        const a = sClamp((t - .25) / .25), cl = eOutC(sClamp((t - .25) / .4)), R = (58 - 34 * cl) * u * (t > HIT ? 1 + (t - HIT) * 5 : 1), ga = a * (t > HIT ? 1 - sClamp((t - HIT) / .3) : 1) * out;
        g.globalAlpha = ga * .9; g.strokeStyle = '#ffb347'; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(hx, hy, R, 0, 6.2832); g.stroke();
        g.lineWidth = 2.2 * u; g.beginPath(); for (let i = 0; i < 4; i++) { const b = i * Math.PI / 2 + (1 - cl) * .8; g.moveTo(hx + Math.cos(b) * R * .72, hy + Math.sin(b) * R * .72); g.lineTo(hx + Math.cos(b) * R * 1.32, hy + Math.sin(b) * R * 1.32); } g.stroke();
      }
      const t0 = HIT - .2; if (t >= t0 && t < HIT) { const d = (HIT - t) / .2 * D * .55; g.globalAlpha = 1; wShell(g, hx - Math.cos(ANG) * d, hy - Math.sin(ANG) * d, ANG, D * .22, '#ffcf6a', 3.4 * u); }
      if (t >= HIT && t < HIT + .4) {
        const k = (t - HIT) / .4, r1 = size * (.35 + .5 * eOutC(k)), r2 = size * (.9 + 1.2 * k);
        g.globalAlpha = (1 - k) * .55; g.drawImage(S.fire, hx - r2, hy - r2, r2 * 2, r2 * 2); g.globalAlpha = sClamp(1 - k * 2.6); g.drawImage(S.white, hx - r1, hy - r1, r1 * 2, r1 * 2);
      }
      if (bt >= 0 && bt < .6) { const k = bt / .6; g.globalAlpha = (1 - k) * .6; g.strokeStyle = '#ffc277'; g.lineWidth = (5 * (1 - k) + .6) * u; g.beginPath(); g.arc(hx, hy, size * 3.1 * eOutC(k), 0, 6.2832); g.stroke(); }
      for (const p of P) {
        p.age += dt; if (p.age > p.life) continue; const k = p.age / p.life, sx = p.x, sy = p.y, dr = Math.exp(-dt * (p.k === 's' ? 1.8 : 2.4));
        p.vx *= dr; p.vy = p.vy * dr + (p.k === 's' ? 480 : -12) * u * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.k === 's') { g.globalAlpha = (1 - k) * out; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx - (p.x - sx) * 1.5, sy - (p.y - sy) * 1.5); g.lineTo(p.x, p.y); g.stroke(); }
        else { const r = p.r * (1 + k * 1.8); g.globalAlpha = .09 * (1 - k) * out; g.drawImage(S.fire, p.x - r, p.y - r, r * 2, r * 2); }
      }
      // the title lands
      g.globalCompositeOperation = 'source-over';
      if (t >= TXT) {
        const a = t - TXT, p = sClamp(a / .15), s2 = (2.1 - 1.1 * eOutC(p)) * (1 + .015 * a), ty = H * (land ? .80 : .66);
        g.save(); g.globalAlpha = Math.min(1, p * 1.4) * out; g.translate(cx, ty); g.scale(s2, s2); g.drawImage(title.cv, -title.w / 2, -title.h / 2);
        if (a < .22) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - a / .22; g.drawImage(title.cv, -title.w / 2, -title.h / 2); }
        g.restore();
        if (sub && a > .18) { g.globalAlpha = sClamp((a - .18) / .25) * out; g.font = `700 ${Math.round(14 * u)}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffcf8a';
          if ('letterSpacing' in g) g.letterSpacing = `${(4 * u).toFixed(1)}px`; g.lineJoin = 'round'; g.lineWidth = 5 * u; g.strokeStyle = '#000'; g.strokeText(sub, cx, ty + (land ? 48 : 40) * u); g.fillText(sub, cx, ty + (land ? 48 : 40) * u); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
      }
      g.globalAlpha = 1;
    }
    // time nearly stops on the hit, then runs slowly while the skull opens up
    run(t => t >= HIT && t < HIT + .012 ? .10 : t >= BRK && t < BRK + .16 ? .38 : 1, draw, DUR, e, c, g, done);
  }

  // --------------------------------------------------------------- KILL, DOUBLE, TRIPLE, QUADRA
  // One to four skulls in the colour of the tier (ice, cyan, purple, red), shot in turn from both sides. Places in order of the shots.
  const ROWS = {
    1: { size: [.225, .16], at: [[0, 0]], up: [[0, 0]] },
    2: { size: [.205, .120], at: [[-1.25, 0], [1.25, 0]], up: [[-1.08, 0], [1.08, 0]] },
    3: { size: [.185, .112], at: [[-2.40, 0], [2.40, 0], [0, 0]], up: [[-1.10, 1.25], [1.10, 1.25], [0, -1.15]] },
    4: { size: [.165, .108], at: [[-3.45, 0], [3.45, 0], [-1.15, 0], [1.15, 0]], up: [[-1.10, 1.28], [1.10, 1.28], [-1.10, -1.18], [1.10, -1.18]] },
  };
  const row = n => ROWS[n].at.map((a, i) => ({ ...ACE[n - 1], at: [a[0], 0, a[1]], up: [ROWS[n].up[i][0], 0, ROWS[n].up[i][1]], yaw: n === 1 ? .12 : Math.abs(a[0]) < .1 ? 0 : (i % 2 ? 1 : -1) * (.10 + Math.abs(a[0]) * .09) }));

  // --------------------------------------------------------------- ACE
  // Five skulls in a fan, each with the fire of its kill (ice, cyan, purple, red, gold). Bullets take the outer ones in turn
  // from both sides; then the view closes in on the middle one, and the last shot blows it up.
  const ACE = [                                    // landscape place, portrait place, turn, colour, sparks; in the order they are shot
    { at: [-3.30, 1.5, 0], up: [-1.25, .9, 2.35], yaw: -.86, col: '#7db4ff', spark: ['#ffffff', '#dcecff', '#9cc8ff', '#5a9cff'] },
    { at: [3.30, 1.5, 0], up: [1.25, .9, 2.35], yaw: .86, col: '#00c4e0', spark: ['#ffffff', '#c8f8ff', '#3fe0ff', '#00a8d8'] },
    { at: [-1.75, .6, 0], up: [-1.25, .5, -2.45], yaw: -.46, col: '#8a24ff', spark: ['#ffffff', '#ecd8ff', '#b46bff', '#7a1cff'] },
    { at: [1.75, .6, 0], up: [1.25, .5, -2.45], yaw: .46, col: '#ff1a10', spark: ['#ffffff', '#ffd0c4', '#ff5a3c', '#ff1a10'] },
    { at: [0, -.35, 0], up: [0, -.5, 0], yaw: 0, col: '#ff7d0a', spark: ['#ffffff', '#ffe7a0', '#ffb347', '#ff7a00'] },
  ];
  const FLIP = [-1, 0, 0, 0, 1, 0, 0, 0, 1];
  function raySprite() {                           // turning light rays behind the last one
    const R = 256, cv = document.createElement('canvas'); cv.width = cv.height = R * 2; const g = cv.getContext('2d'); g.translate(R, R);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.2832, w = i % 2 ? .045 : .10, gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, 'rgba(255,220,140,.9)'); gr.addColorStop(.45, 'rgba(255,150,20,.35)'); gr.addColorStop(1, 'rgba(255,110,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); g.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); g.closePath(); g.fill();
    }
    return cv;
  }
  let aceArt = null;

  // the scene for all of them: N = 1..5 skulls, 5 is the ACE
  function playFan(e, done, N) {
    const ace = N === 5;
    const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, u = Math.min(W, H) / 360, D = Math.hypot(W, H);
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.display = 'block';
    const g = c.getContext('2d'), land = W > H * 1.2;
    const S = aceArt || (aceArt = { white: glowSprite('#fff2dc'), back: glowSprite('#ff7a0a', '#ff7a0a'), rays: raySprite(), tier: ACE.map(a => glowSprite(a.col)), soft: ACE.map(a => glowSprite(a.col, a.col)) });
    const size = ace ? (land ? Math.min(W * .116, H * .31) : Math.min(W * .205, H * .112)) : Math.min(H * ROWS[N].size[land ? 0 : 1], W * (land ? .46 / N : N === 1 ? .27 : .205)), cx = W / 2, cy = H * (ace ? (land ? .47 : .44) : land ? .385 : .40);
    const OUTER = ace ? [.95, 1.30, 1.61, 1.88] : [0, 1, 2, 3].map(i => .62 + i * (N > 2 ? .24 : .30)), HIT5 = ace ? 2.62 : 1e9, END = OUTER[N - 1] + .06, TXT = ace ? HIT5 + .30 : END + .08, DUR = ace ? HIT5 + 2.75 : END + 1.75;
    const K = (ace ? ACE : row(N)).map((a, i) => { const m = i % 2 === 1; return { ...a, i, c: ace ? i : N - 1, mirror: m, last: i === 4, fire: hex(a.col), hit: i < 4 ? OUTER[i] : HIT5, brk: (i < 4 ? OUTER[i] + .05 : HIT5 + .12), ang: i === 4 ? .20 : m ? Math.PI - .16 : .16,
      pose: scatter(M.info, i === 4 ? [1.2, -1.2, .4] : N === 1 ? [1.5, .5, .1] : N === 3 && i === 2 ? [.6, .2, .2] : [ace ? -1.1 : -.3, 1.0, ace ? -.4 : 0]), fired: 0, wob: wr(0, 6) }; });
    const title = ace ? words((fxTitle(e) || 'ACE!').toUpperCase(), W * .86, Math.round((land ? 150 : 124) * u)) : words((fxTitle(e) || 'KILL!').toUpperCase(), W * .9, Math.round((land ? 74 : 58) * u), K[0]), sub = (fxSub(e) || '').toUpperCase();
    const P = [], embers = Array.from({ length: 44 }, () => ({ x: wr(0, W), y: wr(0, H), v: wr(14, 60) * u, r: wr(.6, 1.8) * u, p: wr(0, 6), c: wpick(K).spark[2] }));
    const burst = (x, y, n, a, spread, v0, v1, cols) => { for (let i = 0; i < n; i++) { const b = a + wr(-spread, spread), v = wr(v0, v1) * u; P.push({ k: 's', x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, c: wpick(cols), life: wr(.3, .9), age: 0, w: wr(.9, 2.5) * u }); } };
    const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (err) {} };
    let shake = 0, shakeT = -9;

    // where the eye is: it drifts over the fan and closes in on the middle one before the last shot
    const near = t => { if (!ace) return 0; const k = sClamp((t - OUTER[3] - .12) / .55); return k * k * (3 - 2 * k); };
    function place(s, t) {
      const open = eOutC(sClamp((t - .05 - (s.last ? 0 : .08 + s.i * .03)) / .55)), to = land ? s.at : s.up, n = near(t);
      const at = [to[0] * open, to[1] + (1 - open) * 2.5, to[2] * open + .03 * Math.sin(t * 2 + s.wob)];
      const k = t > s.hit ? Math.exp(-(t - s.hit) * 5) * (1 - Math.exp(-(t - s.hit) * 60)) : 0;
      let head = headTurn((s.mirror ? -1 : 1) * (s.yaw * open) + .03 * Math.sin(t * 2.2 + s.wob) + .30 * k + (s.last ? .10 * n : 0), .05 + .03 * Math.sin(t * 1.8 + s.wob) - .10 * k - (s.last ? .07 * n : 0), .08 * k);
      if (s.mirror) head = mm(FLIP, head);
      return { at, head };
    }
    function draw(t, dt) {
      const out = sClamp((DUR - t) / .4), n = near(t), zoom = size * (1 + .42 * n) * (1 + .02 * Math.sin(t * 1.3)), L5 = t - HIT5;
      const spot = (pl, p) => { const q = mul(pl.head, p), w = (CAM + q[1] + pl.at[1]) / CAM; return [cx + (q[0] + pl.at[0]) * zoom / w, cy - (q[2] + pl.at[2]) * zoom / w]; };
      for (const s of K) { s.pl = place(s, t); [s.hx, s.hy] = spot(s.pl, M.info.hit); }
      for (const s of K) {
        if (t >= s.hit && s.fired < 1) {
          s.fired = 1; shakeT = t; shake = (s.last ? 16 : 6) * u; s.x0 = s.hx; s.y0 = s.hy;
          burst(s.hx, s.hy, s.last ? 70 : 30, s.ang, .4, 400, 1500, s.spark); burst(s.hx, s.hy, s.last ? 26 : 10, s.ang + Math.PI, .8, 150, 520, s.spark); buzz(s.last ? [30, 40, 120] : !ace && s.i === N - 1 ? [18, 30, 50] : 16);
        }
        if (t >= s.brk && s.fired < 2) {
          s.fired = 2; burst(s.hx, s.hy, s.last ? 150 : 34, s.ang, s.last ? 3.14 : 1.8, 200, s.last ? 1700 : 1000, s.spark);
          if (s.last) { shakeT = t; shake = 22 * u; }
          for (let i = 0; i < (s.last ? 12 : 5); i++) { const a = wr(0, 6.28), v = wr(40, s.last ? 260 : 150) * u; P.push({ k: 'd', i: s.c, x: s.hx, y: s.hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: wr(.6, 1.2), age: 0, r: wr(14, s.last ? 46 : 28) * u }); }
        }
      }
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const q = Math.exp(-(t - shakeT) * 8); g.translate(wr(-1, 1) * shake * q, wr(-1, 1) * shake * q);
      g.globalCompositeOperation = 'lighter';
      // the fire behind a skull when it is shot, and the rays behind the last one
      for (const s of K) {
        const x = cx + s.pl.at[0] * zoom, y = cy - s.pl.at[2] * zoom, rr = zoom * (s.last ? 2.3 : 1.7), a = t < s.hit ? 0 : .5 * Math.exp(-(t - s.hit) * 5);
        g.globalAlpha = a * out; g.drawImage(S.soft[s.c], x - rr, y - rr, rr * 2, rr * 2);
      }
      if (L5 > .12) { const b = L5 - .12, R = D * .62 * (.55 + .45 * eOutC(sClamp(b / .35))); g.save(); g.globalAlpha = .42 * sClamp(b / .12) * out * (.75 + .25 * Math.sin(t * 5)); g.translate(cx, cy); g.rotate(b * .35); g.drawImage(S.rays, -R, -R, R * 2, R * 2); g.restore(); }
      for (const p of embers) { p.y -= p.v * dt; if (p.y < -5) p.y = H + 5; g.globalAlpha = (.35 + .35 * Math.sin(t * 5 + p.p)) * sClamp(t / .4) * out; g.fillStyle = L5 > 0 ? '#ffa53a' : p.c; g.beginPath(); g.ellipse(p.x + Math.sin(t * 1.5 + p.p) * 6 * u, p.y, p.r, p.r * 1.9, 0, 0, 6.2832); g.fill(); }
      // the skulls, in one 3D picture
      M.begin(c.width, c.height);
      for (const s of K) {
        const bt = t - s.brk, hit = t >= s.hit; if (hit && bt > 2.4) continue;
        const gap = !hit ? 0 : .06 * eOutC(sClamp((t - s.hit) / (s.last ? .10 : .05)));
        if (hit) for (const k of ['pieces', 'teeth']) for (const o of s.pose[k]) fly(o, bt * (s.last ? 1.12 : 1.35), k === 'teeth' ? gap * .3 : gap);
        M.skull(s.pl.head, cx * DPR, cy * DPR, zoom * DPR, { fire: s.fire, ember: (hit ? 1 + 1.4 * Math.exp(-Math.max(0, bt) * 2) : 1.1 + .3 * Math.sin(t * 7 + s.wob)) + (s.last && !hit ? 1.5 * n : 0),
          heat: hit ? (bt < 0 ? 1.5 : 1.7 * Math.exp(-bt * 2.6)) : 0, blast: hit ? (bt < 0 ? .5 : (s.last ? 4 : 2.6) * Math.exp(-bt * (s.last ? 3.5 : 5))) : (s.last ? .5 * n : 0), flash: hit ? 3.2 * Math.exp(-(t - s.hit) * 22) : 0 }, hit ? s.pose : null, s.pl.at, s.mirror);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = sClamp(t / .22) * sClamp((DUR - .1 - t) / .4); g.drawImage(M.cv, 0, 0, W, H);
      // bullets, flashes and rings
      g.globalCompositeOperation = 'lighter';
      for (const s of K) {
        const fl = s.last ? .26 : .16;
        if (t >= s.hit - fl && t < s.hit) { const d = (s.hit - t) / fl * D * .55; g.globalAlpha = 1; wShell(g, s.hx - Math.cos(s.ang) * d, s.hy - Math.sin(s.ang) * d, s.ang, D * .2, s.spark[2], (s.last ? 4 : 3) * u); }
        const dur = s.last ? .6 : .35, k = (t - s.hit) / dur;
        if (k >= 0 && k < 1) {
          const b = s.last ? 1.9 : 1, r1 = zoom * (.3 + .5 * eOutC(k)) * b, r2 = zoom * (.8 + 1.2 * k) * b;
          g.globalAlpha = (1 - k) * .6; g.drawImage(S.tier[s.c], s.x0 - r2, s.y0 - r2, r2 * 2, r2 * 2); g.globalAlpha = sClamp(1 - k * 2.4); g.drawImage(S.white, s.x0 - r1, s.y0 - r1, r1 * 2, r1 * 2);
        }
        for (let j = 0; j < (s.last ? 3 : 1); j++) { const kr = (t - s.brk - j * .1) / (s.last ? .8 : .5); if (kr < 0 || kr >= 1) continue;
          g.globalAlpha = (1 - kr) * .6; g.strokeStyle = s.spark[j ? 2 : 1]; g.lineWidth = ((s.last ? 8 : 4) * (1 - kr) + .6) * u; g.beginPath(); g.arc(s.x0, s.y0, (s.last ? D * .6 : zoom * 2.2) * eOutC(kr), 0, 6.2832); g.stroke(); }
      }
      for (const p of P) {
        p.age += dt; if (p.age > p.life) continue; const k = p.age / p.life, sx = p.x, sy = p.y, dr = Math.exp(-dt * (p.k === 's' ? 1.8 : 2.4));
        p.vx *= dr; p.vy = p.vy * dr + (p.k === 's' ? 480 : -12) * u * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.k === 's') { g.globalAlpha = (1 - k) * out; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx - (p.x - sx) * 1.5, sy - (p.y - sy) * 1.5); g.lineTo(p.x, p.y); g.stroke(); }
        else { const rr = p.r * (1 + k * 1.8); g.globalAlpha = .10 * (1 - k) * out; g.drawImage(S.soft[p.i], p.x - rr, p.y - rr, rr * 2, rr * 2); }
      }
      // five marks: one lights up with every kill
      const my = H * (land ? .93 : .88);
      if (ace) for (const s of K) {
        const x = cx + (s.i - 2) * 26 * u, on = t >= s.hit, k = on ? eOutBack(sClamp((t - s.hit) / .25)) : 1, rr = 6 * u * (on ? .4 + .6 * k + .9 * Math.exp(-(t - s.hit) * 9) : .8);
        g.save(); g.translate(x, my); g.rotate(Math.PI / 4); g.globalAlpha = sClamp((t - .4) / .3) * out * (on ? 1 : .35); g.lineWidth = 1.4 * u; g.strokeStyle = s.spark[2]; g.fillStyle = s.spark[2]; if (on) g.fillRect(-rr, -rr, rr * 2, rr * 2); g.strokeRect(-rr, -rr, rr * 2, rr * 2); g.restore();
      }
      // the title lands: ACE in the middle of the blast, the others under the skulls
      g.globalCompositeOperation = 'source-over';
      if (t >= TXT) {
        const a = t - TXT, p = sClamp(a / .17), s2 = ((ace ? 2.6 : 2.1) - (ace ? 1.6 : 1.1) * eOutC(p)) * (1 + .018 * a), ty = H * (ace ? (land ? .46 : .45) : land ? .80 : .66);
        g.save(); g.globalAlpha = Math.min(1, p * 1.4) * out; g.translate(cx, ty); g.scale(s2, s2); g.drawImage(title.cv, -title.w / 2, -title.h / 2);
        if (a < .3) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - a / .3; g.drawImage(title.cv, -title.w / 2, -title.h / 2); }
        g.restore();
        if (sub && a > .25) { g.globalAlpha = sClamp((a - .25) / .25) * out; g.font = `700 ${Math.round(15 * u)}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ace ? '#ffcf8a' : K[0].spark[1]; g.shadowColor = '#000'; g.shadowBlur = 6 * u;
          if ('letterSpacing' in g) g.letterSpacing = `${(3 * u).toFixed(1)}px`; const sy = ace && land ? H * .80 : ty + (ace ? 92 : land ? 48 : 40) * u; g.lineJoin = 'round'; g.lineWidth = 5 * u; g.strokeStyle = '#000'; g.strokeText(sub, cx, sy); g.fillText(sub, cx, sy); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.shadowBlur = 0; }
      }
      g.globalAlpha = 1;
    }
    run(t => K.some(s => t >= s.hit && t < s.hit + (s.last ? .014 : N === 1 ? .012 : .005)) ? .10 : N === 1 && t >= END && t < END + .14 ? .42 : t >= HIT5 - .26 && t < HIT5 ? .55 : t >= HIT5 + .12 && t < HIT5 + .32 ? .40 : 1, draw, DUR, e, c, g, done);
  }

  // plays a scene: `rate` bends time, ?csfreeze=1.2 stops at that second
  function run(rate, draw, dur, e, c, g, done) {
    let t = 0, prev = performance.now(); const step = dt => { const d = dt * rate(t); t += d; return d; };
    if (FREEZE != null) { while (t < Math.min(FREEZE, dur)) { const d = step(1 / 60); draw(t, d); } return; }
    (function frame(now) {
      const dt = Math.min(.05, Math.max(0, (now - prev) / 1000)); prev = now; draw(t, step(dt));
      if (t < dur && !e.cut && !M.lost()) requestAnimationFrame(frame);
      else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; if (M.lost()) M = null; done(); }
    })(prev);
  }

  const old = window.playHeadshot, oldKill = window.playKillArt;
  window.playHeadshot = (e, done) => M && !M.lost() ? playHead(e, done) : old(e, done);
  window.playKillArt = (e, done) => M && !M.lost() ? playFan(e, done, e.kind === 'c_multi' ? Math.max(2, Math.min(5, e.level || 2)) : 1) : oldKill(e, done);
  window.PDSkull3D = { headTurn, lib: { headTurn, axis, mm, mul, hex, glowSprite, words }, ready: load().catch(err => console.warn('skull3d', err)), get model() { return M; } };
})();
