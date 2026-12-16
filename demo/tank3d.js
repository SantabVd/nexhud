// World of Tanks: shots, hits, kills and the end of a battle with NexHUD's own 3D tank, drawn live with WebGL (model: reel/blender/tank.py).
// static/tank3d/: tank.dat + tank.json (hull, turret, gun, one road wheel, idler, sprocket, one track link), color.webp (gloss in the alpha), normal.webp.
// The turret turns, the gun lifts, the wheels and tracks run. One tank is the player's (sand), the same one in cold steel is the enemy.
// Nothing but the tank, the shell and the effects, drawn over the dashboard itself: no dark plate, no ground, no glow behind. The player's gun never fires, a scene starts with the shell in the air.
// No WebGL or the model is not loaded: the older title scenes from dash.js (playWot) play.
// Metres, x right, y away from the muzzle (the tank drives towards -y), z up. Uses PDSkull3D.lib and the page helpers: $, wr, wpick, fxTitle, fxSub, sClamp, eOutC, sRgba, SKULL_FONT, KILL_COL.
(function () {
  const X = window.PDSkull3D && PDSkull3D.lib; if (!X) return;
  const { axis, mm, mul, hex, glowSprite, words } = X;
  const Q = new URLSearchParams(location.search), FREEZE = Q.get('wotfreeze') == null ? null : parseFloat(Q.get('wotfreeze'));
  const BASE = (document.currentScript && document.currentScript.src || '/static/tank3d.js').replace(/[^/]*$/, '') + 'tank3d/', K = 6, NEAR = .4, FARZ = 120;
  let M = null, up = false;

  // --------------------------------------------------------------- small maths: a placement is {m: turn, t: move}
  const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], Z = [0, 0, 0], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc = (c, k) => c.map(v => v * k);
  const len = v => Math.hypot(...v), norm = v => sc(v, 1 / (len(v) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const into = (a, p) => add(mul(a.m, p), a.t), join = (a, b) => ({ m: mm(a.m, b.m), t: into(a, b.t) }), around = (m, c) => ({ m, t: sub(c, mul(m, c)) }), ease = k => { k = sClamp(k); return k * k * (3 - 2 * k); };

  // --------------------------------------------------------------- the model
  const VS = `attribute vec4 aP, aQ; attribute vec2 aT; uniform mat3 uR, uCam; uniform vec3 uT, uEye; uniform vec4 uPr; uniform vec2 uSh; uniform float uK, uPh, uTrack;
    varying vec2 vT, vA; varying vec3 vP; varying float vSh;
    void main() { vec3 p = mix(aP.xyz * uK, mix(aP.xyz, aQ.xyz, uPh), uTrack); float a = uTrack * mix(aP.w, aQ.w, uPh); vA = vec2(cos(a), sin(a)); vT = aT;
      vec3 w = uR * p + uT; vP = w; float y = mix(uSh.y, p.y, uTrack);
      vSh = mix(1.0, mix(.22, 1.0, max(smoothstep(1.02, .34, w.z), smoothstep(2.75, 3.10, abs(y)))), uSh.x);      // wheels and tracks lie in the shade of the shelf
      vec3 v = uCam * (w - uEye); gl_Position = vec4(v.x * uPr.x + uPr.z * v.y, v.z * uPr.y + uPr.w * v.y, (v.y * ${(FARZ + NEAR).toFixed(1)} - ${(2 * FARZ * NEAR).toFixed(1)}) / ${(FARZ - NEAR).toFixed(1)}, v.y); }`;
  const FS = `precision highp float; uniform sampler2D tC, tN; uniform mat3 uR; uniform vec3 uEye, uKeyD, uKey, uRimA, uRimB, uSky, uFire, uFireC, uTint, uWave, uWaveC, uMark, uMarkC, uMarkL, uMarkB; uniform float uA, uChar, uGrey, uWaveR, uMarkR, uScar;
    varying vec2 vT, vA; varying vec3 vP; varying float vSh;
    float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    vec3 fire(vec3 n, vec3 a) { vec3 F = uFire - vP; float f2 = dot(F, F); return uFireC * a * (max(dot(n, F) / sqrt(f2), 0.0) + .12) / (f2 + .8); }
    void main() {
      vec3 v = normalize(uEye - vP);
      vec4 t = texture2D(tC, vT); vec3 n = texture2D(tN, vT).xyz * 2.0 - 1.0; n = normalize(uR * vec3(n.x, n.y * vA.x - n.z * vA.y, n.y * vA.y + n.z * vA.x));
      vec3 a = pow(t.rgb, vec3(2.2)) * uTint; a = mix(a, vec3(dot(a, vec3(.35, .5, .15))), uGrey);
      float soot = uChar * (.80 + .20 * ns(vP.yz * 3.0 + vP.x)); a *= 1.0 - .94 * soot; float gl = t.a * (1.0 - .55 * uChar), e = mix(7.0, 90.0, gl * gl);
      vec3 h = normalize(uKeyD + v); float kd = max(dot(n, uKeyD), 0.0), sp = pow(max(dot(n, h), 0.0), e) * gl * gl * 1.7 * step(.01, kd), rim = pow(1.0 - max(dot(n, v), 0.0), 2.0);
      vec3 c = a * (uKey * kd + uSky * (.55 + .45 * n.z)) + uKey * sp * (.2 + a);
      vec3 ra = normalize(vec3(cross(v, vec3(0, 0, 1))) * 1.0 - v * .55 + vec3(0, 0, .25)), rb = normalize(vec3(cross(v, vec3(0, 0, 1))) * -1.0 - v * .55 + vec3(0, 0, .35));   // two lights behind the tank, right and left of the picture
      c += (a + .012) * (uRimB * pow(max(dot(n, ra), 0.0), 1.3) + uRimA * pow(max(dot(n, rb), 0.0), 1.3)) * (1.0 + 3.0 * rim); c += fire(n, a + .015);
      c *= vSh;
      if (uWaveR > 0.0) { float d = distance(vP, uWave), k = exp(-pow((d - uWaveR) * 3.2, 2.0)) + .35 * exp(-pow((d - uWaveR * .7) * 4.0, 2.0)); c += uWaveC * k * (.25 + rim + a); }                 // a blow runs over the armour
      if (uMarkR > 0.0) { vec3 q = vP - uMark; q -= uMarkL * clamp(dot(q, uMarkL) / max(dot(uMarkL, uMarkL), 1e-5), -1.0, 1.0); float d = length(q) / uMarkR;
        if (uScar > 0.0) { float r = length(q), w = ns(vP.yz * 5.0 + vP.x * 4.0) * .6 + ns(vP.xz * 17.0 + vP.y * 9.0) * .4; c *= mix(1.0, .13, uScar * smoothstep(1.35, .25, r + (w - .5) * 1.1)); c += vec3(1.5, .42, .07) * uScar * smoothstep(.80, .90, ns(vP.xz * 19.0 + vP.y * 13.0)) * smoothstep(1.0, .25, r) * .5; }   /* soot and splinter pits */ c = mix(c, c * .12 + uMarkB, smoothstep(1.5, .75, d)); c += uMarkC * exp(-d * d * 1.5) ; }                                                    // the hot hole
      if (uChar > 0.0) { float g = ns(vP.xy * 15.0 + vP.z * 11.0) * .6 + ns(vP.yz * 31.0 + vP.x * 9.0) * .4, q = ns(vP.xy * 1.3 + vP.z * 1.7); c += vec3(2.2, .34, .03) * uChar * smoothstep(.75, .90, g + .30 * (q - .5)) * .8; }                                             // embers
      c = c * (1.0 + c * .06) / (1.0 + c * .55); gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0) * uA; }`;

  function build(info, bin, pics) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return null;
    const pr = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('tank3d', gl.getShaderInfoLog(s)); return null; } gl.attachShader(pr, s); }
    ['aP', 'aT', 'aQ'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    const U = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
    const buf = (kind, a) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, a, gl.STATIC_DRAW); return b; };
    const tex = (im, alpha) => {
      const t = gl.createTexture(), f = alpha ? gl.RGBA : gl.RGB; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
    };
    const at = info.at, P = info.parts, v0 = new Int16Array(bin, ...at.v), t0 = new Uint16Array(bin, ...at.t), i0 = new Uint16Array(bin, ...at.i);
    const V = buf(gl.ARRAY_BUFFER, v0), T = buf(gl.ARRAY_BUFFER, t0), I = buf(gl.ELEMENT_ARRAY_BUFFER, i0);
    // one side of the track: every link, and where it will be when it has moved on by one
    const [li, ln, lv, lc] = P.link, L = info.links, N = L.length, a1 = new Float32Array(N * lc * 4), a2 = new Float32Array(N * lc * 4), at2 = new Uint16Array(N * lc * 2), ai = new Uint16Array(N * ln);
    for (let k = 0; k < N; k++) {
      const A = L[k], B = L[(k + 1) % N], turn = B[2] + Math.PI * 2 * Math.round((A[2] - B[2]) / (Math.PI * 2));
      for (let j = 0; j < lc; j++) {
        const s = (lv + j) * 4, x = v0[s] / 32767 * K, y = v0[s + 1] / 32767 * K, z = v0[s + 2] / 32767 * K, o = (k * lc + j) * 4;
        [[a1, A, A[2]], [a2, B, turn]].forEach(([a, q, r]) => { a[o] = x; a[o + 1] = q[0] + y * Math.cos(r) - z * Math.sin(r); a[o + 2] = q[1] + y * Math.sin(r) + z * Math.cos(r); a[o + 3] = r; });
        at2[(k * lc + j) * 2] = t0[(lv + j) * 2]; at2[(k * lc + j) * 2 + 1] = t0[(lv + j) * 2 + 1];
      }
      for (let j = 0; j < ln; j++) ai[k * ln + j] = k * lc + i0[li + j] - lv;
    }
    const A1 = buf(gl.ARRAY_BUFFER, a1), A2 = buf(gl.ARRAY_BUFFER, a2), AT = buf(gl.ARRAY_BUFFER, at2), AI = buf(gl.ELEMENT_ARRAY_BUFFER, ai);
    const C = tex(pics[0], true), NM = tex(pics[1], false), PITCH = Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]), step = (() => { let s = 0; for (let k = 0; k < N; k++) s += Math.hypot(L[(k + 1) % N][0] - L[k][0], L[(k + 1) % N][1] - L[k][1]); return s / N; })() || PITCH;
    gl.uniform1i(U.tC, 0); gl.uniform1i(U.tN, 1); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.vertexAttrib4f(2, 0, 0, 0, 0);
    const FLIP = axis(0, 0, 1, Math.PI), put = p => { gl.uniformMatrix3fv(U.uR, false, p.m); gl.uniform3fv(U.uT, p.t); };

    // where the pieces of a tank are. s: {x, y, yaw, pitch, roll, bob, tur, gun, dist, fly}
    function pose(s) {
      const base = { m: axis(0, 0, 1, s.yaw || 0), t: [s.x || 0, s.y || 0, 0] }, body = join(base, join({ m: ONE, t: [0, 0, s.bob || 0] }, around(mm(axis(1, 0, 0, s.pitch || 0), axis(0, 1, 0, s.roll || 0)), [0, 0, .7])));
      const turret = s.fly || join(body, around(axis(0, 0, 1, s.tur || 0), [0, info.ty, 0])), gun = join(turret, join(around(axis(1, 0, 0, -(s.gun || 0)), info.gun), { m: ONE, t: Z }));
      return { base, body, turret, gun };
    }
    function scenery(w, h, cam, L) {                // what every picture needs
      gl.viewport(0, 0, w, h); gl.uniformMatrix3fv(U.uCam, false, cam.m); gl.uniform3fv(U.uEye, cam.eye); gl.uniform4f(U.uPr, cam.f / w * 2, cam.f / h * 2, cam.x / w * 2 - 1, 1 - cam.y / h * 2);
      gl.uniform3fv(U.uKeyD, norm(L.keyD || [-.5, -.75, .75])); for (const [n, v] of [['uKey', L.key], ['uRimA', L.rimA], ['uRimB', L.rimB], ['uSky', L.sky], ['uFire', L.fire], ['uFireC', L.fireC]]) gl.uniform3fv(U[n], v || Z); gl.uniform1f(U.uA, 1);
    }
    function tank(s) {
      const p = pose(s), d = s.dist || 0, ph = ((d / step) % 1 + 1) % 1;
      gl.uniform3fv(U.uTint, s.tint || [1, 1, 1]); gl.uniform1f(U.uChar, s.char || 0); gl.uniform1f(U.uGrey, s.grey || 0);
      const wv = s.wave; gl.uniform1f(U.uWaveR, wv ? wv.r : 0); if (wv) { gl.uniform3fv(U.uWave, wv.p); gl.uniform3fv(U.uWaveC, wv.c); } const mk = s.mark; gl.uniform1f(U.uMarkR, mk ? mk.r : 0); if (mk) { gl.uniform3fv(U.uMark, mk.p); gl.uniform3fv(U.uMarkC, mk.c); gl.uniform3fv(U.uMarkL, mk.l || Z); gl.uniform3fv(U.uMarkB, mk.b || Z); gl.uniform1f(U.uScar, mk.scar || 0); }
      gl.uniform1f(U.uK, K); gl.uniform1f(U.uTrack, 0); gl.uniform2f(U.uSh, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, V); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, T); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I);
      const one = (n, a) => { put(a); gl.drawElements(gl.TRIANGLES, P[n][1], gl.UNSIGNED_SHORT, P[n][0] * 2); };
      one('hull', p.body); if (!s.headless) { one('turret', p.turret); one('gun', p.gun); }
      for (const sd of [-1, 1]) {
        const wheel = (n, y, z, r, o) => { const spin = axis(1, 0, 0, (d / r + o) * 1); gl.uniform2f(U.uSh, 1, y); one(n, join(p.base, { m: sd > 0 ? spin : mm(spin, FLIP), t: [info.tx * sd, y, z] })); };
        info.wy.forEach((y, i) => wheel('wheel', y, info.wz, info.wr, i * 1.1)); wheel('idler', info.idl[0], info.idl[1], info.idl[2], 0); wheel('sprocket', info.spr[0], info.spr[1], info.spr[2], 0);
      }
      gl.uniform1f(U.uTrack, 1); gl.uniform1f(U.uPh, ph); gl.uniform2f(U.uSh, 1, 0); gl.enableVertexAttribArray(2);
      gl.bindBuffer(gl.ARRAY_BUFFER, A1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, A2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, AT); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, AI);
      for (const sd of [-1, 1]) { put(join(p.base, { m: ONE, t: [info.tx * sd, 0, 0] })); gl.drawElements(gl.TRIANGLES, ai.length, gl.UNSIGNED_SHORT, 0); }
      gl.disableVertexAttribArray(2); gl.uniform1f(U.uTrack, 0);
    }
    return {
      cv, info, pose, lost: () => gl.isContextLost(),
      draw(w, h, cam, L, tanks) {
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scenery(w, h, cam, L);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, NM); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, C);
        for (const s of tanks) tank(s);
      },
    };
  }

  async function load() {
    await PDSkull3D.ready; if (window.PDBomb3D) await PDBomb3D.ready;        // one after the other
    const pic = async n => { const im = new Image(); im.src = BASE + n; await im.decode(); return im; };
    const [info, bin, ...pics] = await Promise.all([fetch(BASE + 'tank.json').then(r => r.json()), fetch(BASE + 'tank.dat').then(r => r.arrayBuffer()), pic('color.webp'), pic('normal.webp')]);
    const m = build(info, bin, pics); if (!m) return;
    const D = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(innerWidth * D), h = Math.round(innerHeight * D), eye = document.createElement('canvas'); eye.width = w; eye.height = h;
    m.draw(w, h, lens([-7, -10, 2], [0, 0, 1], h, w / 2, h / 2), {}, [{}]); const g = eye.getContext('2d'); g.drawImage(m.cv, 0, 0); for (const im of Object.values(sprites())) { g.globalCompositeOperation = 'lighter'; g.drawImage(im, 0, 0, h, h); g.globalCompositeOperation = 'source-over'; g.drawImage(im, 0, 0, h / 2, h / 2); } g.drawImage(words('ПРОБИТТЯ!', w, Math.round(h / 6), null).cv, 0, 0); g.getImageData(0, 0, 1, 1); eye.width = eye.height = 1;   // an unseen rehearsal, so the first shot does not stutter
    M = m; mute = true;                              // and three whole scenes on a canvas nobody sees: the browser prepares its brushes once
    for (const kind of ['w_nopen', 'w_pen', 'w_hit']) await new Promise(ok => play({ kind, title: ' ', title_en: ' ', sub: ' ', sub_en: ' ', level: 1, dry: document.createElement('canvas') }, ok));
    mute = false; up = true;
  }
  function lens(eye, look, f, x, y, roll = 0) {     // a camera: f is the focal length in pixels; x, y: where `look` falls on the screen
    const fw = norm(sub(look, eye)), r0 = norm(cross(fw, [0, 0, 1])), u0 = cross(r0, fw), c = Math.cos(roll), s = Math.sin(roll), r = add(sc(r0, c), sc(u0, s)), u = add(sc(u0, c), sc(r0, -s));
    return { eye, f, x, y, m: [r[0], fw[0], u[0], r[1], fw[1], u[1], r[2], fw[2], u[2]] };
  }

  // --------------------------------------------------------------- pictures for fire and smoke
  let art = null;
  const sprites = () => art || (art = { white: glowSprite('#fff2dc'), fire: glowSprite('#ff8a1a', '#ffd27a'), deep: glowSprite('#e03a08', '#ff7a1a'), blue: glowSprite('#3f9cff', '#bfe0ff'),
    flame: puff('#ff9a2a', .42), flame2: puff('#e8480c', .40), smoke: puff('#26221f'), soft: puff('#55504a', .22), hot: puff('#6a3a1c'), dust: puff('#8a7756', .22) });
  function puff(col, k = .34) {
    const R = 80, cv = document.createElement('canvas'); cv.width = cv.height = R * 2; const g = cv.getContext('2d');
    for (let i = 0; i < 26; i++) { const a = wr(0, 6.28), d = wr(0, R * .5), r = wr(R * .2, R * .46), x = R + Math.cos(a) * d, y = R + Math.sin(a) * d, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, sRgba(col, k)); gr.addColorStop(1, sRgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2); }
    return cv;
  }
  let mute = false; const buzz = p => { try { if (!mute && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (err) {} };

  // --------------------------------------------------------------- the scenes
  const FOE = [.27, .35, .43], WARM = [2.9, 2.5, 1.95], COOL = hex('#5a8cff'), AMB = hex('#ff9a3a'), REDL = hex('#ff3a22');
  const LOOKS = {
    w_pen: { col: '#ff8a1e', spark: ['#fffaf0', '#ffe3b0', '#ffb02e', '#ff6a00'] }, w_ric: { col: '#ffc93c', spark: ['#ffffff', '#eef2f6', '#b7c2cd', '#8593a1'] }, w_nopen: { col: '#8593a1', spark: ['#ffffff', '#e6ebf0', '#a9b4bf', '#6f7c88'] },
    w_hit: { col: '#ff2a1a', spark: ['#ffffff', '#ffe0da', '#ff5a44', '#d81408'] }, w_block: { col: '#2f8cff', spark: ['#ffffff', '#dcecff', '#6db2ff', '#1f78e0'] }, w_death: { col: '#c0301c', spark: ['#ffffff', '#dfe4e8', '#98a3ad', '#5c6670'] },
    w_win: { col: '#ffae00', spark: ['#ffffff', '#fff0b8', '#ffcb3a', '#f09600'] }, w_lose: { col: '#8a2018', spark: ['#f4f4f4', '#d8d2d0', '#b0584c', '#7a2018'] }, w_draw: { col: '#7d8792', spark: ['#ffffff', '#e6ebf0', '#a9b4bf', '#7d8792'] },
  };

  function play(e, done) {
    const c = e.dry || $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, u = Math.min(W, H) / 360, D = Math.hypot(W, H), land = W > H * 1.2, S = sprites(), kind = e.kind, lvl = Math.max(1, Math.min(5, e.level || 1)), info = M.info;
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.display = 'block'; const g = c.getContext('2d');
    const tier = kind === 'w_kill' && lvl > 1 && KILL_COL[lvl], LOOK = tier ? { col: tier[1], spark: ['#ffffff', tier[0], tier[1], tier[1]] } : LOOKS[kind] || null;
    const title = words((fxTitle(e) || '').toUpperCase(), W * .92, Math.round((land ? 62 : 50) * u * (kind === 'w_kill' || kind === 'w_win' ? 1.12 : 1)), LOOK), sub2 = (fxSub(e) || '').toUpperCase();
    // the size of things: a tank from the front quarter fills the middle of the screen, upright or not
    const F0 = Math.min(H * 2.12, W * 1.52), CX = W / 2, CY = H * (land ? .435 : .44);
    let t = 0, cam = null, TXT = .5, DUR = 2, shake = 0, shakeT = -9, light = () => ({}), view = () => lens([-7, -10, 2], [0, 0, 1], F0, CX, CY), tick = () => {}, rate = () => 1, shell = null; const trails = [];
    const A = [], P = [], ev = [], rings = [], tanks = [], at = (t, f) => ev.push({ t, f });
    const px = p => { const v = mul(cam.m, sub(p, cam.eye)); if (v[1] < .3) return null; const k = cam.f / v[1]; return [cam.x + v[0] * k, cam.y - v[2] * k, v[1], k]; };          // metres -> screen
    const dirs = (d, s) => norm([d[0] + wr(-s, s), d[1] + wr(-s, s), d[2] + wr(-s, s)]);
    const sparks = (p, d, s, n, v0, v1, cols, life = 1, w = 1) => { for (let i = 0; i < n; i++) { const q = dirs(d, s), v = wr(v0, v1); P.push({ p: p.slice(), v: sc(q, v), c: wpick(cols), life: wr(.3, .95) * life, age: 0, w: wr(.012, .032) * w }); } };
    const cloud = (im, p, d, s, n, v0, v1, r0, r1, life, o = {}) => { for (let i = 0; i < n; i++) A.push(Object.assign({ im, p: add(p, sc(dirs(Z, 1), wr(0, r0 * .5))), v: sc(dirs(d, s), wr(v0, v1)), r: wr(r0, r1), life: wr(.7, 1) * life, age: 0, up: 0, a: .6, add: false, grow: 1.7, drag: 2.4, rot: wr(0, 6), s: wr(-.8, .8) }, o)); };
    const ring = (p, col, r, len, w, flat) => rings.push({ t, p, col, r, len, w, flat });
    const hit = (k) => { shakeT = t; shake = k * u; };
    const HOT = ['#ffffff', '#fff0c0', '#ffd070', '#ff9a30'], FLAME = { add: true, up: 2.2, a: .6 }, BLAST = { add: true, up: 2.6, a: .46, drag: 2.8 }, LICK = { add: true, up: 3.2, a: .46, grow: .5, drag: 1.2 };
    const glare = [];                               // short bright lights: {p, im, r, t, len, a}
    let fire = { p: Z, c: Z, t: -9, k: 6 }; const lamp = (p, c, k = 6) => { fire = { p, c, t, k }; };
    const own = o => Object.assign({ x: 0, y: 0, yaw: 0, tur: .06, gun: .03, dist: 0, kick: 0, kickT: -9, kickR: 0 }, o), foe = o => own(Object.assign({ tint: FOE, grey: .45 }, o));
    // a tank rocks on its springs after a blow
    const rock = s => { const b = t - s.kickT, q = Math.exp(-b * 3.4) * Math.sin(b * 11) * (b > 0 ? 1 : 0); s.pitch = (s.p0 || 0) + s.kick * q; s.roll = (s.r0 || 0) + s.kickR * q; s.bob = -.10 * Math.abs(s.kick + s.kickR) * Math.abs(q); };
    const world = (s, part, p) => into(M.pose(s)[part], p);

    // a shell flies from a to b in `len` seconds, then goes on towards `out`
    const fly = (a, b, len, col = '#ffc070', body = false) => { shell = { a, b, t0: t, len, col, body }; };

    const NEARL = { key: WARM, sky: [.055, .068, .092], rimA: sc(COOL, 1.1), rimB: sc(AMB, 1.2) };
    const beat = { w_hit: .24, w_block: .24, w_death: .26 }[kind], AIR = .14, HIT = beat || AIR + ({ w_pen: .28, w_ric: .40, w_nopen: .34 }[kind] || .20);

    if (kind === 'w_pen' || kind === 'w_ric' || kind === 'w_nopen' || kind === 'w_kill') {
      // the shell arrives at the enemy
      const it = foe({ yaw: wr(-.06, .06), tur: .16, gun: .02 }), kill = kind === 'w_kill', TANG = norm([.80, -.50, .04]); tanks.push(it);
      const V2 = k => lens([-6.6 + .8 * k, -11.0 + .4 * k, 1.75 + .12 * k], [.1, -.9, kill ? 1.62 : 1.25], F0 * (kill ? .90 : kind === 'w_ric' ? .98 : 1.12) * (1 + .04 * k), CX, CY, -.015);
      view = t => V2(ease((t - AIR) / 2.2));
      const spot = { w_pen: ['turret', [-.50, -1.40, 1.72]], w_ric: ['turret', [-.86, -1.02, 1.86]], w_nopen: ['body', [-.10, -2.62, 1.12]], w_kill: ['turret', [-.62, -1.28, 1.66]] }[kind], where = () => world(it, spot[0], spot[1]);
      at(AIR, () => { const b = where(), from = add(b, kind === 'w_ric' ? sc(TANG, -9) : kind === 'w_nopen' ? [2.5, -8, .5] : kind === 'w_pen' ? [-4.2, -8.4, -.15] : [-7.5, -6.5, .25]); fly(from, b, HIT - AIR, kind === 'w_nopen' ? '#dfe6ee' : '#ffc070', !kill); });
      at(HIT, () => {
        const b = where(), d = norm(sub(shell.b, shell.a)); if (!kill) trails.push({ a: mix3(shell.a, shell.b, .35), b: shell.b, t, len: kind === 'w_ric' ? .9 : .3, col: shell.col }); shell = null; it.hitT = t; it.kickT = t;
        if (kind === 'w_ric') {                     // it only grazes the cheek of the turret, leaves a scratch, and tumbles away past the tank
          const out = norm([.74, -.42, .40]); hit(6); buzz(25); it.kickR = .012; glare.push({ p: b, im: S.fire, r: .9, t, len: .22, a: .8 }); lamp(add(b, [-.3, -.6, .3]), sc([1, .78, .4], 3), 7); cloud(S.soft, b, out, .3, 5, 1, 4, .12, .28, .7, { a: .35 });
          shell = { a: b, b: add(b, sc(out, 11)), t0: t, len: .80, col: '#ffd98a', off: true, body: true, spin: 13 };
        } else if (kind === 'w_nopen') {             // the armour holds without a mark, the shell itself goes to pieces
          hit(7); buzz([30, 20, 10]); it.kick = .012; glare.push({ p: b, im: S.white, r: .95, t, len: .13, a: .9 }); lamp(add(b, [0, -.9, .4]), sc([.8, .9, 1], 4), 9); sparks(b, [.1, -.8, .6], .8, 46, 3, 13, ['#ffffff', '#dfe8f0', '#ffe2b0'], .7, .8); cloud(S.soft, b, [0, -.8, .6], .6, 7, .6, 2.6, .18, .4, .8, { a: .35 });
          for (let i = 0; i < 34; i++) P.push({ p: b.slice(), v: sc(dirs([.12, -.75, .75], .75), wr(2.2, 7)), c: wpick(['#d3dae1', '#a3adb7', '#7d8791', '#b98a4e']), life: wr(1.5, 2.1), age: 0, w: wr(.035, .10), chunk: true, cold: true, thin: wr(.35, .9), rot: wr(0, 6) });
          for (const [half, v] of [['nose', [-2.2, -2.2, 4.3]], ['base', [2.4, -1.9, 3.9]]]) P.push({ p: add(b, [0, -.15, .1]), v, half, spin: half === 'nose' ? 9 : -8, rot: wr(0, 6), life: 2.2, age: 0, w: .13 });
        } else {                                     // it goes in: a burning hole, fire out of the hatch
          glare.push({ p: b, im: S.white, r: kill ? 1.25 : 1.5, t, len: .12, a: 1 }, { p: b, im: S.fire, r: kill ? 2.5 : 3, t, len: .30, a: .75 }); hit(kill ? 15 : 17); buzz([40, 20, 60]); it.kick = .040; it.kickR = .018; lamp(add(b, [-.4, -.8, .2]), sc([1, .55, .18], 9), 5); sparks(b, sc(d, -1), .65, 80, 6, 26, HOT, 1); sparks(b, d, .25, 30, 12, 30, HOT, .4); cloud(S.flame, b, sc(d, -1), .5, 14, 2, 10, .25, .6, .38, FLAME); cloud(S.hot, b, sc(d, -1), .7, 10, 1, 5, .3, .7, 1.1, { a: .55, up: .9 }); ring(b, '#ffb45a', 3.4, .40, 6);
          if (!kill) { cloud(S.flame, b, add(sc(d, -1), [0, 0, .5]), .8, 18, 1.2, 5.5, .25, .55, .60, BLAST); cloud(S.flame2, b, add(sc(d, -1), [0, 0, .8]), .8, 14, .8, 4.5, .28, .6, .75, BLAST); cloud(S.smoke, b, add(sc(d, -.6), [0, 0, .8]), .7, 20, 1, 4.5, .4, .9, 2.0, { a: .75, up: 1.4 });
            for (let i = 0; i < 16; i++) P.push({ p: b.slice(), v: sc(dirs(add(sc(d, -.7), [0, 0, .6]), .8), wr(3, 9)), c: '#221d17', life: wr(1, 1.8), age: 0, w: wr(.04, .13), chunk: true, rot: wr(0, 6) }); }
          if (!kill) at(t + .09, () => { const h = world(it, 'turret', [-.40, -.10, 2.22]); glare.push({ p: h, im: S.fire, r: 2.6, t, len: .4, a: .9 }); cloud(S.flame, h, [0, 0, 1], .16, 16, 3, 12, .2, .45, .5, FLAME); cloud(S.flame2, h, [0, 0, 1], .25, 12, 2, 9, .25, .5, .7, FLAME); sparks(h, [0, 0, 1], .35, 46, 5, 15, HOT, 1.1); cloud(S.smoke, h, [0, 0, 1], .3, 14, 1, 5, .3, .7, 1.9, { a: .7, up: 1.6 }); lamp(add(h, [0, -.5, .6]), sc([1, .5, .15], 16), 2.2); });
        }
      });
      light = () => Object.assign({}, NEARL, { keyD: [-.65, -.8, .6], rimA: sc(kind === 'w_ric' ? hex('#ffd27a') : COOL, 1.0), rimB: sc(kind === 'w_nopen' ? hex('#a9c4e6') : AMB, 1.5) });
      TXT = HIT + (kill ? .21 : .08); DUR = kill ? HIT + 2.84 : HIT + (kind === 'w_pen' ? 2.05 : 1.95); if (kind === 'w_ric' || kind === 'w_nopen') TXT = HIT + .30; 
      tick = (t, dt) => {
        rock(it); const b = t - HIT; if (b < 0) return;
        if (kind === 'w_ric') { if (b < .16) { const q = add(where(), sc(TANG, -.25 + b * 4)); sparks(q, [.80, -.45, .35], .16, Math.ceil(dt * 900), 9, 30, HOT, .75, 1.1); sparks(q, [.1, -.8, -.5], .5, Math.ceil(dt * 160), 2, 7, HOT, .8); } }
        if (kind === 'w_pen') { it.gun = .02 - .085 * ease(b / .45); it.tur = .16 + .07 * eOutC(sClamp(b / .35)); }
        if (!it.fly || b < .14) it.mark = kind === 'w_nopen' ? null : { p: world(it, spot[0], spot[1]), r: kind === 'w_ric' ? .055 : .17, l: kind === 'w_ric' ? sc(TANG, .04 + .32 * sClamp(b / .14)) : Z, b: kind === 'w_ric' ? [.42, .44, .46] : Z, scar: kind === 'w_pen' ? ease(b / .2) : 0, c: sc(kind === 'w_ric' ? [5, 2.2, .6] : [9, 2.6, .5], Math.exp(-b * (kind === 'w_pen' ? .7 : 2.2))) };
        it.wave = b < .5 && kind !== 'w_ric' && kind !== 'w_nopen' ? { p: world(it, spot[0], spot[1]), r: .2 + b * 9, c: sc([1.6, .8, .25], (kill ? 1.4 : .7) * (1 - b / .5)) } : null;
        if (kind === 'w_pen' && b > .2 && Math.random() < dt * 22) { cloud(S.smoke, where(), [.1, -.1, 1], .15, 1, .8, 2.2, .25, .5, 1.6, { a: .6, up: 1.2 }); cloud(S.flame2, where(), [0, -.15, 1], .2, 1, .7, 2.0, .14, .30, .5, LICK); }
      };
      rate = t => t >= HIT && t < HIT + .014 ? .12 : t >= HIT + .02 && t < HIT + (kill ? .22 : .40) ? .5 : 1;
      if (kill) wreck(it, HIT + .14, false);
    } else if (kind === 'w_hit' || kind === 'w_block') {
      // somebody shoots at me: the shell comes from behind the viewer
      const me = own({ tur: .10, gun: .03 }), block = kind === 'w_block', part = block ? ['body', [.30, -2.50, 1.18]] : ['turret', [-.56, -1.34, 1.70]], where = () => world(me, part[0], part[1]); tanks.push(me);
      view = t => lens([-6.3 + .5 * t, -10.6 + .25 * t, 1.55], [.1, -1.0, 1.25], F0 * (1.10 + .03 * t), CX, CY, .012);
      at(.04, () => fly(add(where(), block ? [4, -15, 1.4] : [-1.0, -15, 1.3]), where(), HIT - .04, block ? '#bfe0ff' : '#ff9a70'));
      at(HIT, () => {
        const b = where(), d = norm(sub(shell.b, shell.a)); shell = null; me.kickT = t; me.kick = block ? .026 : .050; me.kickR = block ? .008 : .022; glare.push({ p: b, im: S.white, r: 1.5, t, len: .13, a: 1 }, { p: b, im: block ? S.blue : S.fire, r: 3, t, len: .32, a: .8 });
        if (block) {
          hit(10); buzz(30); const out = norm([.75, -.15, .62]); lamp(add(b, [0, -.9, .4]), sc([.35, .65, 1], 6), 5); sparks(b, out, .30, 80, 8, 32, ['#ffffff', '#dff0ff', '#8cc4ff', '#ffe0a0'], .9); sparks(b, [0, -1, .5], .8, 30, 3, 12, HOT, .8); ring(b, '#8cc8ff', 4.2, .5, 6); cloud(S.soft, b, out, .6, 7, 1, 5, .25, .5, .9, { a: .4 });
          shell = { a: b, b: add(b, sc(out, 17)), t0: t, len: .36, col: '#cfe4ff', off: true, spin: 1 };
        } else {
          hit(22); buzz([60, 30, 60]); lamp(add(b, [-.4, -.8, .3]), sc([1, .42, .15], 12), 3.2); sparks(b, sc(d, -1), .8, 110, 5, 26, HOT, 1.1); cloud(S.flame, b, sc(d, -1), .6, 18, 2, 11, .3, .7, .42, FLAME); cloud(S.flame2, b, [0, -.5, 1], .6, 14, 1, 7, .3, .7, .7, FLAME); cloud(S.smoke, b, [0, -.4, 1], .7, 16, 1, 5, .4, .9, 1.8, { a: .65, up: 1.3 }); ring(b, '#ff8a6a', 4, .42, 7);
        }
      });
      tick = (t, dt) => {
        rock(me); const b = t - HIT; if (b < 0) return; const p = where(); me.mark = { p, r: block ? .20 : .19, c: sc(block ? [1.2, 2.2, 4] : [9, 1.8, .4], Math.exp(-b * (block ? 3 : .7))) }; me.wave = b < .7 ? { p, r: .2 + b * 8, c: sc(block ? [.35, 1.0, 2.4] : [1.8, .35, .15], 1.6 * (1 - b / .7)) } : null;
        if (!block && Math.random() < dt * 30) { cloud(S.smoke, p, [.1, .2, 1], .2, 1, .8, 2.2, .3, .55, 1.4, { a: .55, up: 1.3 }); if (Math.random() < .7) cloud(S.flame2, p, [0, 0, 1], .2, 1, .6, 1.8, .16, .32, .5, FLAME); }
      };
      light = t => Object.assign({}, NEARL, block ? { rimA: sc(hex('#3f9cff'), 2.2), rimB: sc(hex('#7ab8ff'), 1.4) } : { key: [2.2, 1.75, 1.5], rimA: sc(REDL, 2.0), rimB: sc(REDL, 2.4) });
      TXT = HIT + .06; DUR = block ? 1.9 : 2.1; rate = t => t >= HIT && t < HIT + .014 ? .12 : t >= HIT + .02 && t < HIT + .16 ? .6 : 1;
    } else if (kind === 'w_death') {
      const me = own({ tur: .08 }), where = () => world(me, 'body', [-.30, -2.3, 1.2]); tanks.push(me); const BM = HIT + .14;
      view = t => { const k = ease((t - .2) / 3.2); return lens([-6.4 - 1.2 * k, -10.8 - 1.2 * k, 1.5 + .9 * k], [.1, -.7, 1.45], F0 * .98, CX, CY, .02 * (1 - k)); };
      at(.04, () => fly(add(where(), [-1.4, -15, 1.4]), where(), HIT - .04, '#ff9a70'));
      at(HIT, () => { const b = where(); shell = null; hit(18); buzz([60, 30, 220]); me.kickT = t; me.kick = .05; glare.push({ p: b, im: S.white, r: 3, t, len: .16, a: 1 }); sparks(b, [0, -1, .4], .8, 70, 5, 24, HOT, .9); lamp(add(b, [0, -.8, .3]), sc([1, .45, .15], 24), 5); });
      tick = () => rock(me); light = t => { const k = sClamp((t - 1.4) / 1.4); return Object.assign({}, NEARL, { key: mix3([2.2, 1.8, 1.5], [.75, .8, .9], sClamp((t - BM) / .6)), rimA: mix3(sc(REDL, 1.6), sc(COOL, .8), k), rimB: sc(REDL, 1.7 - .5 * k) }); };
      TXT = BM + .34; DUR = 4.0; rate = t => t >= BM && t < BM + .016 ? .12 : t >= BM + .03 && t < BM + .28 ? .45 : 1; wreck(me, BM, true);
    } else if (kind === 'w_win') {
      // in from the dark, brakes, swings the turret round and lifts the gun under falling gold
      const me = own({ tur: -.95, gun: .0 }), STOP = .95, SAL = 1.28; tanks.push(me);
      view = t => { const k = ease(t / 3.4); return lens([-6.6 + 1.1 * k, -11.4 + .6 * k, 1.05 + .35 * k], [-.1, -1.5, 1.55], F0 * 1.0, CX, CY * 1.02, 0); };
      at(STOP, () => { me.kickT = t; me.kick = .040; hit(5); for (const s of [-1, 1]) cloud(S.dust, [1.4 * s, -2.9, .2], [.4 * s, -1, .25], .4, 12, 1, 5, .4, .9, 1.5, { a: .4, up: .3 }); });
      at(SAL, () => { hit(5); buzz(45); ring([0, -1, .05], '#ffd27a', 9, .8, 7, true); for (let i = 0; i < 170; i++) P.push({ p: [wr(-6, 6), wr(-3, 4), wr(2.6, 6.5)], v: [wr(-.6, .6), wr(-.4, .4), wr(-2.0, -.8)], c: wpick(['#ffd75a', '#ffb000', '#fff2c0', '#c98a1a']), life: wr(1.4, 2.7), age: -wr(0, .7), w: wr(.035, .075), leaf: true, rot: wr(0, 6) }); });
      let was = 11; tick = (t, dt) => { const k = sClamp(t / STOP), y = 11 * (1 - k) ** 2; me.y = y; me.dist += was - y; was = y; rock(me); me.tur = mix(-.95, .12, ease((t - .35) / .85)); me.gun = mix(0, .20, ease((t - .7) / .55)); if (t < STOP && Math.random() < dt * 60) for (const s of [-1, 1]) cloud(S.dust, [1.4 * s, me.y + 3, .2], [.2 * s, .6, .35], .4, 1, .5, 2, .5, 1, 1.2, { a: .3, up: .3 }); };
      light = t => { const k = sClamp((t - SAL) / .3), a = sClamp(t / .8); return { key: sc([2.9, 2.35, 1.45], .25 + .75 * a), keyD: [-.6, -.7, .7], sky: [.12, .10, .07], rimA: sc(hex('#ffb52e'), 1.4 + 1.2 * k), rimB: sc(hex('#ffc95a'), 1.8 + 1.2 * k) }; };
      TXT = SAL + .05; DUR = 4.0; 
    } else if (kind === 'w_lose') {
      const me = own({ tur: -.30, gun: -.085, char: .86, p0: .012, r0: -.018 }); tanks.push(me); TXT = .30; DUR = 3.6;
      view = t => { const k = ease(t / 3.6); return lens([-7.4 + .9 * k, -11.2 + .7 * k, 2.1 - .35 * k], [.1, -.9, 1.45], F0 * 1.02, CX, CY, 0); };
      const ash = () => ({ p: [wr(-8, 8), wr(-7, 5), wr(1, 7)], v: [wr(-.3, .3), wr(-.2, .2), wr(-.7, -.25)], c: wpick(['#8a8a88', '#5f5f5e', '#b5b0a8']), life: wr(2, 4), age: 0, w: wr(.02, .05), leaf: true, rot: wr(0, 6) }); for (let i = 0; i < 70; i++) P.push(ash());
      at(TXT + .12, () => { hit(9); buzz(60); });
      tick = (t, dt) => { rock(me); burn(me, dt, .55); if (Math.random() < dt * 14) P.push(ash()); }; for (let i = 0; i < 26; i++) { const p = [wr(-.5, .5), wr(-.6, .6), 1.8 + i * .16]; cloud(S.smoke, p, [.2, .3, 1], .2, 1, .6, 1.4, .6, 1.2, 2.2, { a: .55, up: .7 }); }
      light = t => ({ key: sc([.62, .68, .80], sClamp(t / .5)), keyD: [-.6, -.6, .8], sky: [.05, .055, .07], rimA: sc(hex('#8aa4c8'), .8), rimB: sc(REDL, 1.3 + .25 * Math.sin(t * 13) * Math.sin(t * 5.3)) });
      
    } else {
      // a draw: two tanks stop muzzle to muzzle
      const turn = land ? .16 : .98, dirx = [Math.cos(turn), Math.sin(turn)], GAP = 5.75, a = own({ yaw: Math.PI / 2 + turn, tur: 0 }), b = foe({ yaw: -Math.PI / 2 + turn, tur: 0 }); tanks.push(a, b); TXT = .62; DUR = 3.2; let was = 4;
      view = t => { const k = ease(t / 3.2); return lens([-1.6 + 3.2 * k, -26, 3.0], [0, 0, 1.05], Math.min(H * 4.2, W * (land ? 1.25 : 1.8)), CX, CY, 0); };
      at(.62, () => { for (const s of [a, b]) { s.kickT = t; s.kick = .035; } hit(6); buzz(30); });
      tick = t => { const y = 4 * (1 - sClamp(t / .62)) ** 2; for (const s of [a, b]) s.dist += was - y; was = y; const q = GAP + y; a.x = -dirx[0] * q; a.y = -dirx[1] * q; b.x = dirx[0] * q; b.y = dirx[1] * q; rock(a); rock(b); };
      light = t => ({ key: [1.35, 1.42, 1.55], keyD: [-.2, -.8, .7], sky: [.08, .09, .11], rimA: sc(COOL, .9), rimB: sc(hex('#c9d4e2'), .9) }); 
    }

    // the ammunition goes up: the turret flies off (or, for my own tank, is thrown askew), the hull burns on
    function wreck(s, T0, soft) {
      const c0 = [0, info.ty, 1.72]; let v, w, ax, start, rest = false;
      at(T0, () => {
        const p = M.pose(s).turret, c = into(p, c0); s.mark = s.wave = null; start = { c, m: p.m }; v = soft ? [.55, .35, 5.2] : [3.7 + .1 * lvl, .5, 8.0]; ax = norm(soft ? [.25, 1, .1] : [1, .42, .15]); w = soft ? .30 : 3.1; s.boomT = t; s.kickT = t; s.kick = .05; s.kickR = .02;
        const r = [c[0], c[1], 1.45], big = soft ? 1 : 1 + .12 * (lvl - 1); hit(30 * big); buzz([70, 30, 220]); lamp([r[0], r[1] - 1.4, 2.6], sc([1, .50, .16], 34), 2.2);
        glare.push({ p: [r[0], r[1], 2.2], im: S.white, r: 3.4, t, len: .12, a: 1 }, { p: [r[0], r[1], 2.6], im: S.deep, r: 7, t, len: .55, a: .6 }); sparks(r, [0, 0, .8], 1, Math.round(150 * big), 6, 30, HOT.concat(tier ? [tier[1], tier[1]] : []), 1.5, 1.2);
        cloud(S.flame, r, [0, 0, 1], .16, 20, 4, 21, .4, .9, .8, BLAST); cloud(S.flame, r, [0, 0, .4], 1, 16, 3, 12, .5, 1.1, .65, BLAST); cloud(S.flame2, r, [0, 0, .6], .9, 24, 2, 11, .7, 1.4, 1.1, BLAST); cloud(S.hot, r, [0, 0, .7], .9, 14, 2, 8, .8, 1.7, 1.7, { a: .75, up: 1.4 }); cloud(S.smoke, r, [0, 0, .8], .8, 28, 1, 8, .9, 1.9, 2.8, { a: .8, up: 1.5 });
        for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; cloud(S.dust, [Math.cos(a) * 2, Math.sin(a) * 2, .15], [Math.cos(a), Math.sin(a), .06], .06, 1, 7, 12, .7, 1.3, 1.3, { a: .34, drag: 2.2 }); }
        [['#fff4dc', 11, 10], [tier ? tier[1] : '#ff9a3a', 9, 6]].forEach(([col, R, q]) => ring([r[0], r[1], .06], col, R, .7, q, true));
        for (let i = 0; i < 16 * big; i++) P.push({ p: r.slice(), v: sc(dirs([0, 0, .9], .9), wr(5, 14)), c: '#17140f', hot: true, life: wr(1.4, 2.4), age: 0, w: wr(.07, .20), chunk: true, rot: wr(0, 6) });
      });
      const was = tick; tick = (t, dt) => {
        was(t, dt); const b = t - T0; if (b < 0) return; s.char = sClamp(b / .35) * .92; s.mark = null; s.wave = null; burn(s, dt, soft ? .9 : 1);
        if (rest) return; const G = soft ? 13 : 12.5, low = soft ? 1.90 : .82, pos = [start.c[0] + v[0] * b, start.c[1] + v[1] * b, start.c[2] + v[2] * b - G * b * b / 2]; let a = w * (soft ? Math.min(1, b / .8) : b);
        if (b > .2 && pos[2] < low) { pos[2] = low; rest = true; hit(soft ? 8 : 12); buzz(40); if (!soft) { cloud(S.dust, [pos[0], pos[1], .2], [0, 0, .4], 1, 16, 1, 4, .6, 1.2, 1.4, { a: .45 }); sparks([pos[0], pos[1], .4], [0, 0, 1], .9, 24, 2, 8, HOT, .8); } }
        const m = mm(axis(...ax, a), start.m); s.fly = { m, t: sub(pos, mul(m, c0)) };
        if (!soft && !rest && Math.random() < dt * 70) { cloud(S.flame2, pos, Z, 1, 1, 0, 1, .35, .7, .45, FLAME); cloud(S.smoke, pos, Z, 1, 1, 0, 1, .4, .8, 1.3, { a: .5, up: .4 }); }
      };
    }
    function burn(s, dt, k) {                       // flames from the hole where the turret was, a column of smoke
      const p = world(s, 'body', [wr(-.62, .62), info.ty + wr(-.62, .62), s.fly ? 1.45 : 2.2]);
      if (Math.random() < dt * 44 * k) cloud(S.flame, p, [0, 0, 1], .16, 1, 2.0, 5.2, .22, .62, .62, LICK); if (Math.random() < dt * 40 * k) cloud(S.flame2, p, [0, 0, 1], .2, 1, 1.6, 4.4, .35, .85, .85, LICK);
      if (Math.random() < dt * 22) cloud(S.smoke, add(p, [0, 0, .7]), [.2, .3, 1], .15, 1, 1.4, 2.6, .6, 1.1, 2.2, { a: .6, up: 1.1 }); if (Math.random() < dt * 26 * k) sparks(p, [0, 0, 1], .5, 1, 2, 6, HOT, 1.4);
      if (t - fire.t > .7 || s.still) { s.still = true; fire = { p: add(p, [0, -.7, 1.0]), c: sc([1, .42, .10], (6 + 2 * Math.sin(t * 23) + 1.4 * Math.sin(t * 37)) * k), t, k: 0 }; }
    }

    // --------------------------------------------------------------- one picture
    const gl2 = () => { M.draw(c.width, c.height, Object.assign({}, cam, { f: cam.f * DPR, x: cam.x * DPR, y: cam.y * DPR }), L, tanks); g.globalAlpha = fade; g.drawImage(M.cv, 0, 0, W, H); };
    let L = {}, fade = 1;
    function draw(t, dt) {
      for (let i = 0; i < ev.length; i++) { const x = ev[i]; if (!x.done && t >= x.t) { x.done = true; cam = view(t); x.f(t); } }
      tick(t, dt); cam = view(t); const out = sClamp((DUR - t) / .4), inn = sClamp(t / .12); fade = inn * sClamp((DUR - .05 - t) / .4);
      L = light(t); const fk = Math.exp(-(t - fire.t) * fire.k); L.fire = fire.p; L.fireC = sc(fire.c, fk);
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
      const q = Math.exp(-(t - shakeT) * 7); cam.x += wr(-1, 1) * shake * q; cam.y += wr(-1, 1) * shake * q;      // the camera shakes, not the picture: no bare edges
      // smoke behind the tank is drawn first
      for (const p of A) { p.age += dt; if (p.age >= p.life) continue; const dr = Math.exp(-dt * p.drag); p.v = sc(p.v, dr); p.v[2] += p.up * dt * 1.6; p.p = add(p.p, sc(p.v, dt)); if (p.p[2] < .1) { p.p[2] = .1; p.v[2] *= -.2; } p.q = px(p.p); }
      const mid = px([tanks[0].x, tanks[0].y, 1])[2], far = A.filter(p => p.age < p.life && p.q && p.q[2] > mid + .2), near = A.filter(p => p.age < p.life && p.q && p.q[2] <= mid + .2);
      for (let i = A.length - 1; i >= 0; i--) if (A[i].age >= A[i].life) A.splice(i, 1);
      puffs(far, out); gl2();
      puffs(near.filter(p => !p.add), out); puffs(near.filter(p => p.add), out); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const x of glare) { const k = (t - x.t) / x.len, s = k >= 0 && k < 1 && px(x.p); if (!s) continue; const r = x.r * s[3] * (.8 + .4 * k); g.globalAlpha = x.a * (1 - k) ** 1.5 * out; g.drawImage(x.im, s[0] - r, s[1] - r, r * 2, r * 2); g.drawImage(x.im, s[0] - r * 2.1, s[1] - r * .10, r * 4.2, r * .20); }
      for (const x of trails) { const k = (t - x.t) / x.len, a = k >= 0 && k < 1 && px(x.a), b = a && px(x.b); if (!b) continue; const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]); gr.addColorStop(0, sRgba(x.col, 0)); gr.addColorStop(1, x.col); g.globalAlpha = .6 * (1 - k) * out; g.strokeStyle = gr; g.lineWidth = .09 * b[3] * (1 - k * .5); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      if (shell) {
        const k = (t - shell.t0) / shell.len, from = (q, e) => { for (q = Math.max(0, q); q < e; q += .02) { const a = px(mix3(shell.a, shell.b, q)); if (a && a[2] > 1) return a; } return null; };      // the trail starts in front of the lens
        if (k >= 1) { if (shell.off) shell = null; }
        else if (shell.body) {
          const tail = from(k - .42, k), p3 = mix3(shell.a, shell.b, k), c0 = px(p3), d = norm(sub(shell.b, shell.a)), an = (shell.spin || 0) * (t - shell.t0), up = norm(cross(cross(d, [0, 0, 1]), d)), dd = add(sc(d, Math.cos(an)), sc(up, Math.sin(an))), n = px(add(p3, sc(dd, .5))), m = px(add(p3, sc(dd, -.5)));
          if (tail && c0 && n && m && c0[2] > 1.2) {
            const w = .13 * c0[3], gr = g.createLinearGradient(tail[0], tail[1], c0[0], c0[1]); gr.addColorStop(0, sRgba(shell.col, 0)); gr.addColorStop(1, shell.col); g.globalAlpha = .75; g.strokeStyle = gr; g.lineWidth = w * 1.1; g.beginPath(); g.moveTo(tail[0], tail[1]); g.lineTo(c0[0], c0[1]); g.stroke();
            const q = w * 5; g.globalAlpha = .55; g.drawImage(S.fire, m[0] - q, m[1] - q, q * 2, q * 2); steel(c0[0], c0[1], Math.atan2(n[1] - m[1], n[0] - m[0]), Math.max(w * 2.4, Math.hypot(n[0] - m[0], n[1] - m[1])), w); g.globalCompositeOperation = 'lighter';
          }
        }
        else { const a = from(k - (shell.off ? .22 : .34), k), b = px(mix3(shell.a, shell.b, k)); if (a && b && b[2] > 1) { const w = Math.min(.15 * b[3], 9 * u), gr = g.createLinearGradient(a[0], a[1], b[0], b[1]); gr.addColorStop(0, sRgba(shell.col, 0)); gr.addColorStop(.8, shell.col); gr.addColorStop(1, '#ffffff'); g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); const r = w * 4.5; g.drawImage(S.white, b[0] - r, b[1] - r, r * 2, r * 2); } }
      }
      for (const r of rings) { const k = (t - r.t) / r.len, s = k >= 0 && k < 1 && px(r.p); if (!s) continue; const R = r.r * eOutC(k) * s[3]; g.globalAlpha = (1 - k) * .75 * out; g.strokeStyle = r.col; g.lineWidth = (r.w * (1 - k) + .6) * u; g.beginPath(); g.ellipse(s[0], s[1], R, R * (r.flat ? .15 : 1), 0, 0, 6.2832); g.stroke(); }
      bits(dt, out);
      g.globalCompositeOperation = 'source-over';
      if (t >= TXT) {
        const a = t - TXT, p = sClamp(a / .16), drop = kind === 'w_lose', s2 = (drop ? 1 : 2.1 - 1.1 * eOutC(p)) * (1 + .014 * a), ty = H * (land ? .835 : .70) - (drop ? (1 - eOutC(sClamp(a / .22))) * H * .25 : 0), fs = title.h * .42;
        g.save(); g.globalAlpha = Math.min(1, p * 1.4) * out; g.translate(CX, ty); g.scale(s2, s2); g.drawImage(title.cv, -title.w / 2, -title.h / 2); if (a < .25) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - a / .25) * .9; g.drawImage(title.cv, -title.w / 2, -title.h / 2); } g.restore();
        if (sub2 && a > .16) { let f = Math.round(18 * u); g.globalAlpha = sClamp((a - .16) / .2) * out; g.font = `700 ${f}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2ece2'; if ('letterSpacing' in g) g.letterSpacing = `${(2.5 * u).toFixed(1)}px`; const wide = g.measureText(sub2).width; if (wide > W * .92) { f = Math.floor(f * W * .92 / wide); g.font = `700 ${f}px ${SKULL_FONT}`; } g.lineJoin = 'round'; g.lineWidth = 6 * u; g.strokeStyle = '#000'; g.strokeText(sub2, CX, ty + Math.max(fs * .62, 34 * u)); g.fillText(sub2, CX, ty + Math.max(fs * .62, 34 * u)); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
      }
      g.globalAlpha = 1;
    }
    // a shell of steel with a copper band, seen from the side; part: the nose or the base alone, after it broke
    function steel(x, y, ang, L, w, part, al = 1) {
      g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = al; g.translate(x, y); g.rotate(ang); const gr = g.createLinearGradient(0, -w, 0, w); [[0, '#5b636c'], [.28, '#f2f6fa'], [.5, '#a9b3bd'], [1, '#23282e']].forEach(q => gr.addColorStop(...q)); g.fillStyle = gr; g.beginPath();
      if (part === 'nose') { g.moveTo(L * .5, 0); g.quadraticCurveTo(L * .25, -w, -L * .02, -w); g.lineTo(L * .06, -w * .3); g.lineTo(-L * .08, w * .2); g.lineTo(0, w); g.quadraticCurveTo(L * .25, w, L * .5, 0); }
      else if (part === 'base') { g.moveTo(-L * .5, -w); g.lineTo(L * .02, -w); g.lineTo(-L * .06, -w * .2); g.lineTo(L * .08, w * .3); g.lineTo(-L * .02, w); g.lineTo(-L * .5, w); }
      else { g.moveTo(-L * .5, -w * .9); g.lineTo(L * .08, -w); g.quadraticCurveTo(L * .34, -w * .9, L * .5, 0); g.quadraticCurveTo(L * .34, w * .9, L * .08, w); g.lineTo(-L * .5, w * .9); }
      g.closePath(); g.fill(); if (part !== 'nose') { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c8803a'; g.fillRect(-L * .38, -w, L * .10, w * 2); } g.restore();
    }
    function puffs(list, out) {
      for (const p of list) { const k = p.age / p.life, r = Math.min(p.r * (.5 + p.grow * eOutC(k) * .7) * p.q[3], D * .6), a = p.a * Math.min(1, k * 9) * (1 - k) ** 1.3 * out; if (a < .01) continue; g.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; g.save(); g.globalAlpha = a; g.translate(p.q[0], p.q[1]); g.rotate(p.rot + p.s * p.age); g.drawImage(p.im, -r, -r, r * 2, r * 2); g.restore(); }
      g.globalCompositeOperation = 'source-over';
    }
    function bits(dt, out) {                        // sparks that bounce off the ground, pieces of steel, ash and gold leaf
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.age += dt; if (p.age >= p.life) { P.splice(i, 1); continue; } if (p.age < 0) continue; const a = px(p.p); p.v = p.leaf ? p.v : sc(p.v, Math.exp(-dt * .7)); if (!p.leaf) p.v[2] -= 9.8 * dt; p.p = add(p.p, sc(p.v, dt)); if (p.leaf) p.p[0] += Math.sin(p.age * 3 + p.rot) * .5 * dt;
        if (p.p[2] < .03) { p.p[2] = .03; p.v = p.leaf ? Z.slice() : [p.v[0] * .55, p.v[1] * .55, -p.v[2] * .35]; } const b = px(p.p); if (!a || !b) continue; const k = p.age / p.life, w = Math.max(.8, p.w * b[3]);
        if (p.half) { steel(b[0], b[1], p.rot + p.age * p.spin * Math.exp(-p.age * .6), .95 * b[3], p.w * b[3], p.half, Math.min(1, (1 - k) * 4) * out); continue; }
        if (p.leaf || p.chunk) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = (p.leaf ? Math.min(1, p.age * 5) * .85 : 1) * Math.min(1, (1 - k) * 4) * out; g.save(); g.translate(b[0], b[1]); g.rotate(p.rot + p.age * (p.leaf ? 2 : 9)); g.fillStyle = p.c; if (p.chunk) { p.sh = p.sh || Array.from({ length: 6 }, (_, i) => [i / 6 * 6.283 + wr(-.35, .35), wr(.45, 1.1)]); g.scale(1, .35 + .65 * Math.abs(Math.cos(p.age * 7 + p.rot))); g.beginPath(); for (const [a, q] of p.sh) g.lineTo(Math.cos(a) * q * w, Math.sin(a) * q * w * (p.thin || .7)); g.closePath(); g.fill(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .9 * (1 - k) ** 2; g.strokeStyle = p.cold ? '#ffffff' : '#ff7a24'; g.lineWidth = Math.max(1, w * .16); g.stroke(); g.restore(); continue; } g.fillRect(-w, -w * (p.leaf ? .5 * Math.abs(Math.cos(p.age * 5 + p.rot)) + .1 : .6), w * 2, w * 1.2 * (p.leaf ? Math.abs(Math.cos(p.age * 5 + p.rot)) + .15 : 1)); g.restore(); continue; }
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * out; g.strokeStyle = p.c; g.lineWidth = Math.min(w, 4 * u); g.beginPath(); g.moveTo(a[0] - (b[0] - a[0]) * .9, a[1] - (b[1] - a[1]) * .9); g.lineTo(b[0], b[1]); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }

    let prev = performance.now(); const step = dt => { const d = dt * rate(t); t += d; return d; };
    if (FREEZE != null) { while (t < Math.min(FREEZE, DUR)) { const d = step(1 / 60); draw(t, d); } return; }
    if (e.dry) { (function next() { draw(t, step(.05));
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.globalAlpha = 1; g.lineWidth = 9; const gr = g.createLinearGradient(0, 0, W, H / 2); gr.addColorStop(0, 'rgba(255,154,112,0)'); gr.addColorStop(.8, '#ff9a70'); gr.addColorStop(1, '#ffffff'); g.strokeStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H / 2); g.stroke();      // the trail of a shell lives two frames: the rehearsal would miss it
      if (t < DUR) setTimeout(next, 4); else { c.width = c.height = 1; done(); } })(); return; }
    (function frame(now) {
      const dt = Math.min(.05, Math.max(0, (now - prev) / 1000)); prev = now; draw(t, step(dt));
      if (t < DUR && !e.cut && !M.lost()) requestAnimationFrame(frame);
      else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; if (M.lost()) M = null; done(); }
    })(prev);
  }

  window.PDTank3D = { can: e => !!LOOKS[e.kind] || e.kind === 'w_kill' ? up && !!M && !M.lost() : false, play, ready: load().catch(err => console.warn('tank3d', err)), get model() { return M; } };
})();
