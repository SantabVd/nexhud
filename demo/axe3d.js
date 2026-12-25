// Dota 2 reactions (kill, first blood, double .. rampage, streaks up to godlike, death) with NexHUD's own rune axe, drawn live
// with WebGL over the dashboard (model: reel/blender/axe.py, axe_export.py).
// static/axe3d/: axe.dat + axe.json (the whole axe and its 19 pieces), *_color.webp (the alpha holds the light of the runes)
// and *_normal.webp (relief; the alpha holds the shine). No WebGL or no model: the older flat titles from dash.js play.
// Uses the page helpers $, wr, wpick, fxTitle, fxSub, sClamp, eOutC, eOutBack, SKULL_FONT and the matrices from skull3d.js.
(function () {
  if (!window.PDSkull3D) return;
  const { axis, mm, mul, hex, glowSprite, words } = PDSkull3D.lib;
  const Q = new URLSearchParams(location.search), FREEZE = Q.get('csfreeze') == null ? null : parseFloat(Q.get('csfreeze'));
  const BASE = (document.currentScript && document.currentScript.src || '/static/axe3d.js').replace(/[^/]*$/, '') + 'axe3d/';
  const CAM = 9.2, FLIP = [-1, 0, 0, 0, 1, 0, 0, 0, 1], ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  let M = null;

  // the colour of the fire tells how big the moment is
  const TIER = [null,
    { col: '#6fa8ff', spark: ['#ffffff', '#dcecff', '#9cc8ff', '#5a9cff'] },
    { col: '#00c4e0', spark: ['#ffffff', '#c8f8ff', '#3fe0ff', '#00a8d8'] },
    { col: '#8a24ff', spark: ['#ffffff', '#ecd8ff', '#b46bff', '#7a1cff'] },
    { col: '#ff7d0a', spark: ['#ffffff', '#ffe7a0', '#ffb347', '#ff7a00'] },
    { col: '#ff1a10', spark: ['#ffffff', '#ffd0c4', '#ff5a3c', '#ff1a10'] }];
  const ASH = { col: '#7f8a99', spark: ['#ffffff', '#dfe4ea', '#aab3bf', '#6e7681'] };

  // --------------------------------------------------------------- the model
  const VS = `attribute vec4 aP; attribute vec2 aT; uniform mat3 uH, uR; uniform vec3 uC, uO, uW; uniform vec4 uV;
    varying vec2 vT; varying vec3 vP, vR; varying float vCut;
    void main() {
      vec3 r = aP.xyz * 3.2; vR = r; vT = aT; vCut = aP.w;
      vec3 q = uH * (uR * (r - uC) + uC + uO) + uW; vP = q;
      float w = max(.2, (${CAM.toFixed(1)} + q.y) / ${CAM.toFixed(1)});
      gl_Position = vec4(q.x * uV.x + uV.z * w, q.z * uV.y + uV.w * w, q.y / 16.0 * w, w);
    }`;
  const FS = `precision highp float; uniform sampler2D tC, tN; uniform mat3 uH, uR; uniform vec3 uFire; uniform float uEmber, uLit, uFlash, uHeat, uClip, uBurn;
    varying vec2 vT; varying vec3 vP, vR; varying float vCut;
    float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float box(vec3 r, vec3 d, float a, float b) { return smoothstep(a, b, dot(r, d)); }
    // a made-up studio for the metal to mirror: a big cold lamp above, a narrow one at the side, the fire behind
    vec3 room(vec3 r, float g) {
      float s = (1.0 - g) * .45;
      vec3 c = vec3(.045, .05, .06) + vec3(.10, .11, .13) * smoothstep(-.5, 1.0, r.z);
      c += vec3(2.3, 2.4, 2.55) * box(r, vec3(-.35, -.62, .70), .62 - s, 1.02) + vec3(1.5, 1.55, 1.65) * box(r, vec3(.66, -.74, .10), .80 - s, 1.0);
      c += vec3(.75, .70, .62) * box(r, vec3(-.86, -.46, -.20), .78 - s, 1.0) + vec3(.20) * box(r, vec3(.05, -1.0, .0), .70 - s, 1.05);
      return c + uFire * (box(r, vec3(.80, .56, .20), .30 - s, 1.0) + box(r, vec3(-.83, .55, -.05), .30 - s, 1.0)) * 1.8;
    }
    void main() {
      if (vP.y > uClip) discard;
      float bn = 1.0;
      if (uBurn > 0.0) { bn = noise(vR * 5.0) * .62 + noise(vR * 17.0) * .38 - uBurn * 1.15 + .12; if (bn < 0.0) discard; }
      vec4 t = texture2D(tC, vT), nn = texture2D(tN, vT);
      vec3 n = normalize(uH * (uR * (nn.xyz * 2.0 - 1.0))), v = normalize(vec3(0.0, -${CAM.toFixed(1)}, .2) - vP), base = pow(t.rgb, vec3(2.2));
      float shine = clamp((nn.a * 255.0 - 40.0) / 214.0, 0.0, 1.0), metal = smoothstep(.03, .10, shine) * (1.0 - vCut), k = max(dot(n, normalize(vec3(-1.7, -3.6, 4.0))), 0.0);
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      vec3 dull = base * (vec3(2.3, 2.35, 2.45) * k + vec3(.30, .31, .35) * (.7 - .3 * n.y)) + uFire * base * (max(dot(n, vec3(.8, .55, .2)), 0.0) + max(dot(n, vec3(-.83, .55, 0.0)), 0.0)) * 2.0;
      vec3 c = mix(dull, base * room(reflect(-v, n), shine) * 1.55 + room(reflect(-v, n), shine) * rim * .06, metal);
      // the broken faces: grey grain that is still hot
      vec3 grain = vec3(.13, .13, .14) * (.5 + .9 * noise(vR * 40.0)) * (.35 + k * 1.6);
      c = mix(c, grain + uFire * uHeat * (.5 + .9 * noise(vR * 22.0)), vCut);
      // runes and cracks light up one after another, from the top one down
      float e = (1.0 - t.a) * 1.25, a = (.95 - atan(vR.z + .04, max(vR.x + .09, .02))) / 1.9, on = smoothstep(a - .02, a + .16, uLit * 1.2);
      c += mix(uFire, uFire * .55 + vec3(.52, .50, .46), smoothstep(.52, .78, e)) * e * uEmber * 4.2 * on * (1.0 - vCut);
      c += uFlash * (base * 2.0 + .12) * (uFire * .6 + .5);
      if (uBurn > 0.0) c += (uFire * 3.0 + .25) * (1.0 - smoothstep(0.0, .11, bn));
      c = c * (1.0 + c * .06) / (1.0 + c * .50);
      gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
    }`;

  function build(info, bin, pics) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('axe3d', gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, 'aP'); gl.bindAttribLocation(pr, 1, 'aT'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const U = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
    const buf = (kind, T, name) => { const [o, n] = info.at[name], b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, new T(bin, o, n), gl.STATIC_DRAW); return b; };
    const tex = im => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const set = (k, i) => ({ v: buf(gl.ARRAY_BUFFER, Int16Array, k + 'v'), t: buf(gl.ARRAY_BUFFER, Uint16Array, k + 't'), i: buf(gl.ELEMENT_ARRAY_BUFFER, Uint16Array, k + 'i'), c: tex(pics[i]), n: tex(pics[i + 1]) });
    const W = set('W', 0), P = set('P', 2);
    gl.uniform1i(U.tC, 0); gl.uniform1i(U.tN, 1);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const use = s => {
      gl.bindBuffer(gl.ARRAY_BUFFER, s.v); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.t); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.i);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.n);
    };
    const part = (p, q) => {
      gl.uniformMatrix3fv(U.uR, false, q ? q.m : ONE); gl.uniform3f(U.uC, p[2], p[3], p[4]); gl.uniform3fv(U.uO, q ? q.o : [0, 0, 0]);
      gl.drawElements(gl.TRIANGLES, p[1], gl.UNSIGNED_SHORT, p[0] * 2);
    };
    return {
      cv, info, lost: () => gl.isContextLost(),
      begin(w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
      // one axe: its turn, its place in space, the centre of the picture and one unit in pixels, its light; pose: the pieces, or null
      axe(head, at, x, y, size, L, pose) {
        const w = cv.width, h = cv.height, det = head[0] * (head[4] * head[8] - head[7] * head[5]) - head[3] * (head[1] * head[8] - head[7] * head[2]) + head[6] * (head[1] * head[5] - head[4] * head[2]);
        gl.frontFace(det < 0 ? gl.CW : gl.CCW); gl.uniformMatrix3fv(U.uH, false, head); gl.uniform3fv(U.uW, at); gl.uniform4f(U.uV, size / w * 2, size / h * 2, x / w * 2 - 1, 1 - y / h * 2);
        gl.uniform3fv(U.uFire, L.fire);
        for (const [u, v] of [['uEmber', L.ember == null ? 1 : L.ember], ['uLit', L.lit == null ? 1 : L.lit], ['uFlash', L.flash || 0], ['uHeat', L.heat || 0], ['uClip', L.clip == null ? 99 : L.clip], ['uBurn', L.burn || 0]]) gl.uniform1f(U[u], v);
        if (!pose) { use(W); part(info.whole[0]); } else { use(P); info.pieces.forEach((p, i) => part(p, pose[i])); }
      },
    };
  }

  async function load() {
    const pic = async n => { const im = new Image(); im.src = BASE + n; await im.decode(); return im; };
    const [info, bin, ...pics] = await Promise.all([fetch(BASE + 'axe.json').then(r => r.json()), fetch(BASE + 'axe.dat').then(r => r.arrayBuffer()), pic('w_color.webp'), pic('w_normal.webp'), pic('p_color.webp'), pic('p_normal.webp')]);
    const m = build(info, bin, pics); if (!m) return;
    // a rehearsal nobody sees: the pictures reach the graphics chip now, so the first kill does not stutter
    const D = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(innerWidth * D), h = Math.round(innerHeight * D), eye = document.createElement('canvas'); eye.width = eye.height = 8;
    for (const pose of [null, info.pieces.map(() => null)]) { m.begin(w, h); m.axe(ONE, [0, 0, 0], w / 2, h / 2, h * .2, { fire: [1, .5, 0] }, pose); eye.getContext('2d').drawImage(m.cv, 0, 0, 8, 8); }
    M = m;
  }

  // --------------------------------------------------------------- where the axes stand
  // the grip, the two ends of the blade and the line where the blade goes into the screen, in the model's own axes
  const GRIP = [-.15, 0, -1.9], HORN = [.85, 0, 1.08], HEEL = [.66, 0, -1.26], BITE = 1.06, YAW = .50;
  const lean = a => axis(0, 1, 0, a), yawed = a => axis(0, 0, 1, a);
  // places of the blows, in the order they land: x, z of the head and how far the axe leans; odd ones come from the right
  const BLOWS = {
    1: { size: [.245, .145], at: [[-.25, -.10, .62]], up: [[-.35, .1, .62]] },
    2: { size: [.190, .098], at: [[-2.0, .05, .55], [2.0, .05, .55]], up: [[-1.55, 1.3, .5], [1.55, -1.1, .5]] },
    3: { size: [.172, .092], at: [[-3.15, .15, .50], [3.15, .15, .50], [-.50, .05, .66]], up: [[-1.35, 1.9, .5], [1.35, .3, .5], [-1.35, -1.5, .5]] },
    4: { size: [.152, .084], at: [[-4.4, .25, .45], [4.4, .25, .45], [-1.65, -.05, .60], [1.65, -.05, .60]], up: [[-1.55, 2.2, .5], [1.55, 1.0, .5], [-1.55, -.5, .5], [1.55, -1.7, .5]] },
  };

  function play(e, done) {
    const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, u = Math.min(W, H) / 360, D = Math.hypot(W, H), land = W > H * 1.2;
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.display = 'block';
    const g = c.getContext('2d'), kind = e.kind, L0 = Math.max(1, Math.min(5, e.level || 1)), name = (fxTitle(e) || '').toUpperCase();
    const mode = kind === 'death' ? 'death' : kind === 'streak' ? 'streak' : kind === 'multi' && L0 >= 5 ? 'fan' : 'blow';
    const first = kind === 'firstblood', beyond = mode === 'streak' && /BEYOND/.test(name), N = mode === 'blow' ? (kind === 'multi' ? Math.max(2, Math.min(4, L0)) : 1) : mode === 'fan' ? 5 : 1;
    const T = mode === 'death' ? ASH : TIER[first || mode === 'fan' ? 5 : kind === 'multi' ? N : mode === 'streak' ? Math.max(2, L0) : 1], FIRE = hex(T.col);
    const S = art(T.col), cx = W / 2, cy = H * (land ? (mode === 'fan' ? .80 : mode === 'blow' ? .40 : .355) : mode === 'fan' ? .56 : .42);
    const row = BLOWS[Math.min(N, 4)], size = mode === 'blow' ? Math.min(H * row.size[land ? 0 : 1], W * (land ? .118 : .24)) * (first ? 1.12 : 1) : mode === 'fan' ? (land ? Math.min(H * .225, W * .125) : W * .165) : land ? Math.min(H * .205, W * .13) : Math.min(H * .125, W * .25);
    const P = [], K = [];                                  // particles; the axes

    // times: when each axe lands, when the title lands, when it all burns away
    const HITS = mode === 'blow' ? [0, 1, 2, 3].slice(0, N).map(i => .50 + i * (N > 2 ? .25 : .32)) : mode === 'fan' ? [.42, .64, .84, 1.02, 1.34] : mode === 'streak' ? [.62] : [.80];
    const last = HITS[HITS.length - 1], TXT = last + (mode === 'fan' ? .20 : .10), END = last + (mode === 'fan' ? 2.35 : mode === 'streak' ? 1.75 + L0 * .12 : first ? 1.75 : mode === 'death' ? 1.55 : 1.35), DUR = END + .60;
    if (mode === 'blow') (land ? row.at : row.up).forEach((p, i) => K.push({ i, hit: HITS[i], x: p[0], z: p[1], A: p[2], mirror: i % 2 === 1 }));
    else if (mode === 'fan') [-1.10, 1.10, -.56, .56, 0].forEach((q, i) => K.push({ i, hit: HITS[i], q, y: [.9, .9, .45, .45, 0][i], mirror: q < 0 }));
    else if (mode === 'streak') { K.push({ i: 0, hit: HITS[0], q: L0 >= 4 ? -.50 : .16, y: 0, mirror: L0 >= 4 }); if (L0 >= 4) K.push({ i: 1, hit: HITS[0] + .12, q: .50, y: .75, mirror: false }); }
    else K.push({ i: 0, hit: HITS[0], q: .10, y: 0 });
    for (const s of K) { s.fired = false; s.wob = wr(0, 6); s.cracks = Array.from({ length: 9 }, (_, i) => crackLine(i / 9 * 6.283 + wr(-.25, .25), wr(1.1, 2.6))); }
    const pose = mode === 'death' ? M.info.pieces.map(p => { const ax = [wr(-1, 1), wr(-1, 1), wr(-1, 1)], l = Math.hypot(...ax) || 1; return { v: [p[2] * wr(.5, 1.1) + wr(-.3, .3), wr(-1.6, .2), p[4] * wr(.2, .5) + wr(.1, .9)], ax: ax.map(v => v / l), w: wr(.8, 3.2), d: wr(0, .16) + Math.max(0, .9 - p[4]) * .05, m: ONE, o: [0, 0, 0] }; }) : null;

    // the turn and the place of an axe at any moment (the swing is a function of time, so its trail can be drawn from the past)
    function place(s, t) {
      if (mode === 'blow') {
        const LEAD = .46, k = sClamp((t - s.hit + LEAD) / LEAD), q = Math.pow(k, 2.5), o = 1 - q, f = Math.max(0, t - s.hit), x = s.mirror ? -s.x : s.x;
        const jolt = t > s.hit ? .055 * Math.sin(f * 62) * Math.exp(-f * 9) : 0, a = s.A - 2.35 * o + jolt, R0 = mm(lean(s.A), yawed(YAW)), R = mm(lean(a), yawed(YAW));
        const grip0 = mul(R0, GRIP), grip = [x + grip0[0] - 1.1 * o, grip0[1] - 2.4 * o, s.z + grip0[2] + .5 * o], b = mul(R, GRIP), at = grip.map((v, i) => v - b[i]);
        return { at: s.mirror ? [-at[0], at[1], at[2]] : at, head: s.mirror ? mm(FLIP, R) : R, a: sClamp(k * 3.5) };
      }
      const k = sClamp((t - s.hit + .42) / .42), o = Math.pow(1 - k, 2), f = Math.max(0, t - s.hit), side = s.mirror ? mm(FLIP, yawed(.16 + .05 * Math.sin(t * 1.9 + s.wob))) : yawed(.16 + .05 * Math.sin(t * 1.9 + s.wob));
      if (mode === 'fan') {
        const q = s.q + (s.q < 0 ? 1 : -1) * 1.5 * o + .05 * Math.sin(f * 50) * Math.exp(-f * 10) * (f > 0 ? 1 : 0), r = (land ? 2.05 : 2.25) + .5 * Math.max(0, .16 - Math.abs(f - .08)) * (t > last ? 0 : 1);
        return { at: [r * Math.sin(q), s.y - 5.2 * o, r * Math.cos(q)], head: mm(lean(q), side), a: sClamp(k * 3) };
      }
      if (mode === 'streak') {
        const spin = (s.mirror ? -1 : 1) * 7.5 * Math.pow(1 - sClamp(t / s.hit), 2);
        return { at: [(K.length > 1 ? (s.q < 0 ? -.62 : .62) : -.10), s.y - 3.5 * o, .05 * Math.sin(t * 2.2 + s.wob) + 2.2 * o * (s.mirror ? 1 : -1)], head: mm(lean(s.q + .025 * Math.sin(t * 1.7 + s.wob)), mm(yawed(spin), side)), a: sClamp(k * 3) };
      }
      const j = t > .32 && t < s.hit ? (t - .32) * .10 : 0;
      return { at: [-.05 + wr(-j, j), 0, .1 + 2.6 * Math.pow(1 - sClamp(t / .34), 2) + wr(-j, j)], head: mm(lean(s.q), yawed(.22)), a: sClamp(t / .2) };
    }
    const spot = (pl, p) => { const q = mul(pl.head, p), w = Math.max(.2, (CAM + q[1] + pl.at[1]) / CAM); return [cx + (q[0] + pl.at[0]) * size / w, cy - (q[2] + pl.at[2]) * size / w]; };

    const title = words(name || 'KILL!', W * (mode === 'fan' ? .92 : .9), Math.round((mode === 'fan' ? (land ? 98 : 74) : land ? 76 : 58) * u), T), sub = (fxSub(e) || '').toUpperCase();
    const sparks = (x, y, n, a, spread, v0, v1) => { for (let i = 0; i < n; i++) { const b = a + wr(-spread, spread), v = wr(v0, v1) * u; P.push({ k: 's', x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, c: wpick(T.spark), life: wr(.3, .9), age: 0, w: wr(.9, 2.4) * u }); } };
    const flame = (x, y, r, up, life) => P.push({ k: 'f', x, y, vx: wr(-14, 14) * u, vy: -up * u, r, life, age: 0, p: wr(0, 6) });
    const embers = Array.from({ length: mode === 'death' ? 14 : 30 + L0 * 6 }, () => ({ x: wr(0, W), y: wr(0, H), v: wr(12, 56) * u, r: wr(.6, 1.7) * u, p: wr(0, 6) }));
    const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (err) {} };
    let shake = 0, shakeT = -9, owed = 0;
    const fury = mode === 'fan' ? 1.5 : mode === 'streak' ? [0, 0, .35, .6, .95, 1.35][L0] * (beyond ? 1.35 : 1) : 0;     // how much the axes burn

    function draw(t, dt) {
      const out = sClamp((DUR - t) / .35), burn = mode === 'death' ? 0 : sClamp((t - END) / .5), broke = mode === 'death' && t >= last;
      for (const s of K) {
        s.pl = place(s, t);
        if (t >= s.hit && !s.fired) {
          s.fired = true; shakeT = t; const end = s.i === K.length - 1, big = mode === 'fan' && end;
          const [x, y] = s.at = spot(s.pl, mode === 'blow' ? [BITE, 0, 0] : [.35, 0, 0]);
          shake = (big ? 20 : mode === 'blow' ? (N === 1 ? 13 : 9) : 7) * u; buzz(big ? [30, 40, 130] : end ? [18, 30, 55] : 18);
          if (mode === 'blow') { const dir = s.mirror ? Math.PI : 0; sparks(x, y, N === 1 ? 70 : 42, dir + (s.mirror ? -.5 : .5), .75, 260, 1350); sparks(x, y, 22, dir + Math.PI, 1.1, 120, 520); }
          else sparks(x, y, big ? 150 : mode === 'death' ? 46 : 34, 0, 3.14, 160, big ? 1700 : 900);
          if (mode !== 'death') for (let i = 0; i < (big ? 14 : 6); i++) { const a = wr(0, 6.28), r = wr(20, big ? 120 : 50) * u; flame(x + Math.cos(a) * r, y + Math.sin(a) * r, wr(16, big ? 56 : 34) * u, wr(30, 90), wr(.4, .9)); }
          else for (let i = 0; i < 10; i++) flame(x + wr(-70, 70) * u, y + wr(-50, 50) * u, wr(18, 40) * u, wr(4, 26), wr(.7, 1.3));
        }
      }
      // fire that climbs from the blades; the bigger the streak, the more of it
      if (fury && t > K[0].hit && t < END + .15) {
        owed += dt * 95 * fury * (mode === 'fan' && t < last ? .35 : 1);
        while (owed > 1) { owed--; const s = wpick(K); if (!s.fired) continue; const [x, y] = spot(s.pl, wpick([[wr(.2, 1.3), 0, wr(-.5, 1.0)], [wr(.2, 1.3), 0, wr(-.5, 1.0)], [wr(-1.1, -.2), 0, wr(-.3, .3)], [wr(-.2, 0), 0, wr(-.6, .6)]])); flame(x, y, wr(12, 26) * u * (.7 + .5 * fury), wr(60, 170) * (.7 + .4 * fury), wr(.35, .75)); if (Math.random() < .25) sparks(x, y, 1, -1.57, .5, 80, 330); }
      }
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const q = Math.exp(-(t - shakeT) * 8); g.translate(wr(-1, 1) * shake * q, wr(-1, 1) * shake * q);
      g.globalCompositeOperation = 'lighter';
      const since = t - last;
      if ((mode === 'fan' || beyond) && since > 0) { const R = D * .62 * (.55 + .45 * eOutC(sClamp(since / .35))); g.save(); g.globalAlpha = .40 * sClamp(since / .12) * (1 - burn) * out * (.75 + .25 * Math.sin(t * 5)); g.translate(cx, H * (land ? .46 : .42)); g.rotate(t * .3); g.drawImage(S.rays, -R, -R, R * 2, R * 2); g.restore(); }
      if (first && since > 0) { const R = D * .7; g.globalAlpha = .34 * Math.exp(-since * 1.6) * out; g.drawImage(S.soft, cx - R, H * .45 - R, R * 2, R * 2); }     // the whole screen answers in red
      for (const p of embers) { p.y -= p.v * dt; if (p.y < -5) p.y = H + 5; g.globalAlpha = (.35 + .35 * Math.sin(t * 5 + p.p)) * sClamp(t / .4) * out; g.fillStyle = T.spark[2]; g.beginPath(); g.ellipse(p.x + Math.sin(t * 1.5 + p.p) * 6 * u, p.y, p.r, p.r * 1.9, 0, 0, 6.2832); g.fill(); }
      if (mode === 'blow') for (const s of K) if (s.fired) gash(s, t, out);
      if (mode !== 'blow' && mode !== 'death') for (const s of K) if (t > s.hit) { const [x, y] = spot(s.pl, [.35, 0, 0]), r = size * 1.7, a = .5 * Math.exp(-(t - s.hit) * 4) + .16 * fury; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.6, a) * (1 - burn) * out; g.drawImage(S.soft, x - r, y - r, r * 2, r * 2); }
      parts('f', dt, out, false);
      // the trails of the swings
      for (const s of K) trail(s, t);
      // the axes, in one 3D picture
      M.begin(c.width, c.height);
      if (broke) for (const o of pose) { const b = Math.max(0, t - last - o.d), h = (1 - Math.exp(-1.3 * b)) / 1.3; o.o = [o.v[0] * h, o.v[1] * h, o.v[2] * h - 3.3 * b * b]; o.m = axis(o.ax[0], o.ax[1], o.ax[2], o.w * h * 1.5); }
      for (const s of K) {
        if (s.pl.a <= 0) continue;
        const f = t - s.hit, on = f >= 0, L = { fire: FIRE, flash: on ? (mode === 'death' ? .5 : 1.5) * Math.exp(-f * 13) : 0, burn, ember: .95 + .12 * Math.sin(t * 9 + s.wob) + (on ? .9 * Math.exp(-f * 3) : 0) + .35 * fury };
        if (mode === 'blow') { if (on) L.clip = mul(s.pl.head, [BITE, 0, 0])[1] + s.pl.at[1]; if (first) L.lit = on ? sClamp((f - .05) / .75) : 0; }
        if (mode === 'streak') L.lit = sClamp((t - .25) / .7);
        if (mode === 'fan' && t > last) L.flash += .8 * Math.exp(-since * 7);
        if (mode === 'death') { L.lit = 1; L.ember = t < .34 ? 1 : Math.max(0, 1 - (t - .34) / .42) * (Math.sin(t * 71) > -.35 ? 1 : .25); L.heat = broke ? .9 * Math.exp(-f * 2.2) : 0; }
        if (mode === 'death' || s.pl.a >= 0) M.axe(s.pl.head, s.pl.at, cx * DPR, cy * DPR, size * DPR, L, broke ? pose : null);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = sClamp(t / .12) * (mode === 'death' ? sClamp((DUR - .1 - t) / .4) : 1); g.drawImage(M.cv, -0, 0, W, H);
      // flashes and rings
      g.globalCompositeOperation = 'lighter';
      for (const s of K) {
        if (!s.fired) continue; const big = mode === 'fan' && s.i === 4, len = big ? .6 : .34, k = (t - s.hit) / len, [x, y] = s.at, al = mode === 'death' ? .45 : 1;
        if (k < 1) { const b = big ? 2.2 : 1, r1 = size * (.35 + .6 * eOutC(k)) * b, r2 = size * (.9 + 1.4 * k) * b; g.globalAlpha = (1 - k) * .6 * al; g.drawImage(S.fire, x - r2, y - r2, r2 * 2, r2 * 2); g.globalAlpha = sClamp(1 - k * 2.4) * al; g.drawImage(S.white, x - r1, y - r1, r1 * 2, r1 * 2); }
        for (let j = 0; j < (big ? 3 : 1); j++) { const r = (t - s.hit - j * .1) / (big ? .8 : .5); if (r < 0 || r >= 1) continue; g.globalAlpha = (1 - r) * .55 * al; g.strokeStyle = T.spark[1]; g.lineWidth = ((big ? 8 : 4) * (1 - r) + .6) * u; g.beginPath(); g.arc(x, y, (big ? D * .6 : size * 2.6) * eOutC(r), 0, 6.2832); g.stroke(); }
      }
      parts('f', 0, out * (fury ? .75 : .45), true); parts('s', dt, out);
      for (let i = P.length - 1; i >= 0; i--) if (P[i].age >= P[i].life) P.splice(i, 1);
      // the title lands
      g.globalCompositeOperation = 'source-over';
      if (t >= TXT) {
        const a = t - TXT, p = sClamp(a / .16), fan = mode === 'fan', s2 = ((fan ? 2.6 : 2.1) - (fan ? 1.6 : 1.1) * eOutC(p)) * (1 + .015 * a), ty = H * (land ? .80 : fan ? .70 : .72), gap = (fan ? (land ? 62 : 52) : land ? 48 : 40) * u;
        g.save(); g.globalAlpha = Math.min(1, p * 1.4) * out; g.translate(cx, ty); g.scale(s2, s2); g.drawImage(title.cv, -title.w / 2, -title.h / 2);
        if (a < .25) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - a / .25) * out; g.drawImage(title.cv, -title.w / 2, -title.h / 2); }
        g.restore();
        if (sub && a > .18) {
          g.globalAlpha = sClamp((a - .18) / .25) * out; g.font = `700 ${Math.round(15 * u)}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = T.spark[1]; if ('letterSpacing' in g) g.letterSpacing = `${(3 * u).toFixed(1)}px`;
          g.lineJoin = 'round'; g.lineWidth = 5 * u; g.strokeStyle = '#000'; g.strokeText(sub, cx, ty + gap); g.fillText(sub, cx, ty + gap); if ('letterSpacing' in g) g.letterSpacing = '0px';
        }
      }
      g.globalAlpha = 1;
    }

    // the light the edge leaves behind while the axe swings
    function trail(s, t) {
      const span = .15, n = 12, t1 = Math.min(t, s.hit); if (t > s.hit + .14 || mode === 'death') return;
      const fade = t > s.hit ? 1 - (t - s.hit) / .14 : 1; g.globalCompositeOperation = 'lighter'; g.fillStyle = T.col; let a = null;
      for (let i = 0; i <= n; i++) {
        const tt = t1 - span * (1 - i / n), pl = place(s, Math.max(0, tt)), b = [spot(pl, HORN), spot(pl, HEEL)];
        if (a && pl.a > .3) { g.globalAlpha = .34 * fade * Math.pow(i / n, 2); g.beginPath(); g.moveTo(...a[0]); g.lineTo(...b[0]); g.lineTo(...b[1]); g.lineTo(...a[1]); g.closePath(); g.fill(); }
        a = b;
      }
    }
    // the wound in the screen: a dark slit with burning lips and cracks in the glass round it
    function gash(s, t, out) {
      const f = t - s.hit, o = eOutC(sClamp(f / .09)), rest = place(s, s.hit + 9), A = spot(rest, [BITE, 0, 1.30]), B = spot(rest, [BITE, 0, -1.30]), al = out * (1 - sClamp((t - END) / .45));
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = (A[0] - B[0]) / 2 * o, dy = (A[1] - B[1]) / 2 * o, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = size * .085 * (1 + .5 * Math.exp(-f * 8));
      const lips = k => { g.beginPath(); for (let i = -8; i <= 8; i++) { const v = i / 8, r = (1 - v * v) * w * k * (1 + .5 * Math.sin(i * 2.7 + s.wob)); g.lineTo(mx + dx * v + nx * r, my + dy * v + ny * r); } for (let i = 8; i >= -8; i--) { const v = i / 8, r = (1 - v * v) * w * k * (1 + .5 * Math.sin(i * 3.9 + s.wob)); g.lineTo(mx + dx * v - nx * r, my + dy * v - ny * r); } g.closePath(); };
      g.lineJoin = 'round'; g.lineCap = 'round';
      const cr = eOutC(sClamp(f / .16)); g.globalCompositeOperation = 'source-over';
      for (const [col, lw, a] of [['#000000', 4.2, .6], [T.col, 3.2, .55], [T.spark[1], 1.3, 1]]) {
        g.strokeStyle = col; g.lineWidth = lw * u; g.globalAlpha = a * al * (.55 + .45 * Math.exp(-f * 2)); g.beginPath();
        for (const [i, k] of s.cracks.entries()) { const v = (i % 5 - 2) / 2.6, x = mx + dx * v, y = my + dy * v; k.forEach((p, j) => j ? g.lineTo(x + p[0] * size * cr, y + p[1] * size * cr) : g.moveTo(x, y)); }
        g.stroke();
      }
      g.globalCompositeOperation = 'lighter'; const r = size * 1.5; g.globalAlpha = al * (.30 + .5 * Math.exp(-f * 4)); g.drawImage(S.soft, mx - r, my - r, r * 2, r * 2);
      g.globalAlpha = al * .55; g.strokeStyle = T.col; lips(1.5); g.lineWidth = 7 * u; g.stroke();
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = al; lips(1.35); g.fillStyle = '#060305'; g.fill();
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = T.spark[2]; g.lineWidth = 2.2 * u; g.stroke(); g.globalAlpha = al * .8 * Math.exp(-f * 1.5); g.strokeStyle = '#ffffff'; g.lineWidth = 1.0 * u; g.stroke();
      if (t < END && Math.random() < .5) { const v = wr(-.8, .8); flame(mx + dx * v, my + dy * v, wr(7, 15) * u, wr(30, 80), wr(.3, .6)); }
    }
    function parts(k, dt, out, over) {
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const p of P) {
        if (p.k !== k) continue; p.age += dt; if (p.age >= p.life) continue; const a = p.age / p.life, x = p.x, y = p.y;
        if (k === 's') { const dr = Math.exp(-dt * 1.8); p.vx *= dr; p.vy = p.vy * dr + 480 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = (1 - a) * out; g.strokeStyle = p.c; g.lineWidth = p.w; g.beginPath(); g.moveTo(x - (p.x - x) * 1.5, y - (p.y - y) * 1.5); g.lineTo(p.x, p.y); g.stroke(); }
        else {
          p.vy -= 60 * u * dt; p.x += (p.vx + Math.sin(p.age * 9 + p.p) * 26 * u) * dt; p.y += p.vy * dt;
          const r = p.r * (1 - .45 * a) * (a < .15 ? .5 + a / .3 : 1), h = r * 1.75; g.globalAlpha = (mode === 'death' ? .16 : .42) * Math.min(1, a * 8) * Math.pow(1 - a, 1.2) * out; g.drawImage(a < .3 && !over ? S.hot : S.soft, p.x - r, p.y - h, r * 2, h * 2);
        }
      }
    }

    // time nearly stops at the blows
    const rate = t => K.some(s => t >= s.hit && t < s.hit + (mode === 'fan' && s.i === 4 ? .014 : N === 1 ? .012 : .006)) ? .10 : mode === 'fan' && t > last && t < last + .2 ? .5 : 1;
    let t = 0, prev = performance.now(); const step = dt => { const d = dt * rate(t); t += d; return d; };
    if (FREEZE != null) { while (t < Math.min(FREEZE, DUR)) { const d = step(1 / 60); draw(t, d); } return; }
    (function frame(now) {
      const dt = Math.min(.05, Math.max(0, (now - prev) / 1000)); prev = now; draw(t, step(dt));
      if (t < DUR && !e.cut && !M.lost()) requestAnimationFrame(frame);
      else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; if (M.lost()) M = null; done(); }
    })(prev);
  }

  function crackLine(a, len) {                             // one crooked crack from the zero point
    const out = [[0, 0]]; let x = 0, y = 0; for (let i = 0; i < 5; i++) { a += wr(-.55, .55); x += Math.cos(a) * len / 5; y += Math.sin(a) * len / 5; out.push([x, y]); } return out;
  }
  const arts = {};
  function art(col) {
    if (arts[col]) return arts[col];
    const R = 256, rays = document.createElement('canvas'); rays.width = rays.height = R * 2; const g = rays.getContext('2d'); g.translate(R, R);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, w = i % 2 ? .045 : .10, gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, sRgba(col, .9)); gr.addColorStop(.45, sRgba(col, .35)); gr.addColorStop(1, sRgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); g.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); g.closePath(); g.fill(); }
    return arts[col] = { fire: glowSprite(col), soft: glowSprite(col, col), hot: glowSprite(col, '#fff4dc'), white: glowSprite('#fff2dc'), rays };
  }

  const KINDS = new Set(['kill', 'multi', 'streak', 'firstblood', 'death']);
  let loading = true; const ready = load().catch(err => console.warn('axe3d', err)).then(() => { loading = false; });
  window.PDAxe3D = { can: e => KINDS.has(e.kind) && !!M && !M.lost(), play, ready, get loading() { return loading; }, get model() { return M; } };
})();
