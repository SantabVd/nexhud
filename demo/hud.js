// Cyber HUD: a whole-screen look for the PC screen (theme "hud" in the gear menu).
// Two big neon gauges (CPU, GPU), free RAM / VRAM, a gradient strip with clocks and watts,
// and Storage / Weather / Internet panels. Drawn on a fixed stage (1600x720 on its side,
// 900x1600 upright) that is scaled to the screen. index.html calls PDHud.render(state, hist) every second.
(function () {
  'use strict';
  const CY = '#4ff3ff', MG = '#ff5ce1';
  const css = `
  #hud { position:fixed; inset:0; z-index:40; background:#000; overflow:hidden; display:none;
    font-family:"Bahnschrift", "sans-serif-condensed", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif; color:#c8faff; }
  #hud.on { display:block; }
  #hud .st { position:absolute; left:0; top:0; transform-origin:0 0; }
  #hud.land .st { width:1600px; height:720px; background:
      radial-gradient(ellipse 520px 420px at 330px 260px, rgba(0,229,255,.10), transparent 70%),
      radial-gradient(ellipse 520px 420px at 1270px 260px, rgba(255,43,214,.10), transparent 70%),
      radial-gradient(ellipse 900px 260px at 800px 760px, rgba(162,77,255,.14), transparent 70%); }
  #hud.port .st { width:900px; height:1600px; background:
      radial-gradient(ellipse 420px 380px at 222px 230px, rgba(0,229,255,.10), transparent 70%),
      radial-gradient(ellipse 420px 380px at 678px 230px, rgba(255,43,214,.10), transparent 70%),
      radial-gradient(ellipse 700px 400px at 450px 1500px, rgba(162,77,255,.14), transparent 70%); }
  #hud .c, #hud .m { text-shadow:0 0 10px rgba(0,229,255,.7), 0 0 2px #000; color:${CY}; }
  #hud .m { text-shadow:0 0 10px rgba(255,43,214,.7), 0 0 2px #000; color:${MG}; }
  #hud .g { position:absolute; }
  #hud .g svg { width:100%; height:100%; display:block; }
  #hud.land #hCpuG { left:90px; top:14px; width:480px; height:420px; }
  #hud.land #hGpuG { left:1030px; top:14px; width:480px; height:420px; }
  #hud.port #hCpuG { left:6px; top:40px; width:432px; height:378px; }
  #hud.port #hGpuG { left:462px; top:40px; width:432px; height:378px; }
  #hud .lbl { position:absolute; text-align:center; font-weight:800; letter-spacing:.12em; color:transparent;
    -webkit-text-stroke:2px ${CY}; text-shadow:0 0 16px rgba(0,229,255,.55); font-size:58px; line-height:1; }
  #hud .lbl.m2 { -webkit-text-stroke-color:${MG}; text-shadow:0 0 16px rgba(255,43,214,.55); }
  #hud.land #hCpuL { left:90px; width:480px; top:378px; }
  #hud.land #hGpuL { left:1030px; width:480px; top:378px; }
  #hud.port #hCpuL { left:6px; width:432px; top:404px; font-size:52px; }
  #hud.port #hGpuL { left:462px; width:432px; top:404px; font-size:52px; }
  #hud .col { position:absolute; border-radius:18px; background:rgba(8,10,16,.9);
    border:1px solid rgba(79,243,255,.35); box-shadow:0 0 30px rgba(0,229,255,.18), inset 0 0 40px rgba(162,77,255,.08); overflow:hidden; }
  #hud.land .col { left:640px; top:26px; width:320px; height:380px; }
  #hud.port .col { left:30px; top:500px; width:840px; height:200px; }
  #hud .col svg { position:absolute; left:0; top:0; }
  #hud .hd { position:absolute; text-align:center; font-weight:800; line-height:1.05; }
  #hud .hd small { display:block; font-size:13px; letter-spacing:.12em; }
  #hud .hd b { font-size:30px; }
  #hud .hd span { font-size:12px; color:#8fb8c4; letter-spacing:.1em; }
  #hud .strip { position:absolute; border-radius:12px; color:#0a0418; display:flex; flex-wrap:wrap; align-items:center;
    background:linear-gradient(90deg, #5ff6ff 0%, #8fd8ff 30%, #c38bff 62%, #ff5ce1 100%);
    box-shadow:0 0 34px rgba(162,77,255,.45), 0 0 12px rgba(0,229,255,.5); }
  #hud.land .strip { left:60px; width:1480px; top:452px; height:72px; }
  #hud.port .strip { left:30px; width:840px; top:730px; height:150px; }
  #hud .strip .cell { text-align:center; font-weight:800; display:flex; flex-direction:column; justify-content:center; }
  #hud.land .strip .cell { flex:1; height:100%; }
  #hud.land .strip .cell.w { flex:1.6; }
  #hud.port .strip .cell { width:33.33%; height:50%; }
  #hud .strip .cell + .cell { box-shadow:-2px 0 0 -0px rgba(10,4,24,.18); }
  #hud .strip .big { font-size:40px; letter-spacing:.02em; line-height:1; flex-direction:row; align-items:center; }
  #hud .strip .big small { font-size:16px; margin-left:3px; }
  #hud .strip .mid { font-size:14px; letter-spacing:.1em; line-height:1.3; }
  #hud .strip .mid b { font-size:22px; letter-spacing:.04em; }
  #hud .strip .mid b.t { font-size:30px; }
  #hud .pns { position:absolute; display:grid; gap:14px; }
  #hud.land .pns { left:24px; width:1552px; top:546px; height:156px; grid-template-columns:1.1fr .9fr 1.2fr; }
  #hud.port .pns { left:30px; width:840px; top:910px; height:660px; grid-template-rows:1fr .75fr 1fr; }
  #hud .pn { border-radius:14px; background:rgba(6,8,14,.92); border:1px solid rgba(162,77,255,.45);
    box-shadow:0 0 24px rgba(162,77,255,.18), inset 0 0 30px rgba(0,229,255,.05); padding:10px 18px; overflow:hidden;
    display:flex; flex-direction:column; }
  #hud .pn h4 { margin:0 0 6px; text-align:center; font-size:22px; letter-spacing:.22em; font-weight:800; }
  #hud.port .pn h4 { font-size:28px; margin:6px 0 10px; }
  #hud .drives { display:flex; gap:16px; justify-content:space-around; flex:1; align-items:center; }
  #hud .drv { flex:1; text-align:center; min-width:0; }
  #hud .drv .n { font-size:18px; font-weight:800; color:#e6f6ff; }
  #hud .drv .b { height:5px; background:#1b2430; border-radius:5px; margin:6px 0; overflow:hidden; }
  #hud .drv .b i { display:block; height:100%; background:linear-gradient(90deg, ${CY}, ${MG}); box-shadow:0 0 8px ${CY}; }
  #hud .drv .p { font-size:28px; font-weight:800; }
  #hud .drv .f { font-size:12px; color:#8fb8c4; letter-spacing:.06em; white-space:nowrap; }
  #hud.port .drv .n { font-size:26px; } #hud.port .drv .p { font-size:44px; } #hud.port .drv .f { font-size:16px; } #hud.port .drv .b { height:8px; margin:10px 0; }
  #hud .hw { display:flex; align-items:center; justify-content:center; gap:16px; flex:1; }
  #hud .hw svg { width:76px; height:76px; filter:drop-shadow(0 0 8px rgba(0,229,255,.5)); }
  #hud .hw b { font-size:52px; font-weight:800; }
  #hud .hw small { display:block; font-size:13px; color:#8fb8c4; letter-spacing:.08em; }
  #hud.port .hw svg { width:110px; height:110px; } #hud.port .hw b { font-size:76px; } #hud.port .hw small { font-size:18px; }
  #hud .nr { display:flex; align-items:flex-end; gap:12px; flex:1; min-height:0; }
  #hud .nr .lb { width:150px; font-size:14px; font-weight:800; letter-spacing:.08em; padding-bottom:2px; }
  #hud .nr .lb b { display:block; font-size:20px; color:#e6f6ff; }
  #hud .nr svg { flex:1; height:100%; max-height:44px; }
  #hud.port .nr .lb { width:220px; font-size:18px; } #hud.port .nr .lb b { font-size:30px; } #hud.port .nr svg { max-height:110px; }
  #hud .strip .pv { font-size:24px; letter-spacing:.02em; line-height:1.1; }
  #hud .strip .pv small { font-size:13px; margin-left:2px; }
  #hud .strip .pv i { font-style:normal; display:block; font-size:12px; letter-spacing:.14em; opacity:.75; }
  #hud.land.fans .pns { grid-template-columns:1.05fr .75fr 1.1fr 1fr; }
  #hud.port.fans .pns { grid-template-rows:1fr 1fr 1.25fr; grid-template-columns:.8fr 1.2fr;
    grid-template-areas:"st st" "net net" "wx fan"; }
  #hud.port.fans .pn.p-st { grid-area:st; } #hud.port.fans .pn.p-net { grid-area:net; }
  #hud.port.fans .pn.p-wx { grid-area:wx; } #hud.port.fans .pn.fp { grid-area:fan; }
  #hud.port.fans .p-wx .hw { flex-direction:column; gap:4px; text-align:center; }
  #hud.port.fans .p-wx .hw svg { width:84px; height:84px; } #hud.port.fans .p-wx .hw b { font-size:60px; } #hud.port.fans .p-wx .hw small { font-size:15px; }
  #hud.port.fans .fr .fn { width:110px; font-size:17px; } #hud.port.fans .fr .fv { width:120px; font-size:26px; }
  #hud .pn.fp { display:none; }
  #hud.fans .pn.fp { display:flex; }
  #hud .fl { display:flex; flex-direction:column; justify-content:center; gap:7px; flex:1; }
  #hud .fr { display:flex; align-items:center; gap:10px; font-weight:800; }
  #hud .fr .fn { width:90px; font-size:14px; color:#e6f6ff; letter-spacing:.04em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #hud .fr .fb { flex:1; height:6px; background:#1b2430; border-radius:6px; overflow:hidden; }
  #hud .fr .fb i { display:block; height:100%; background:linear-gradient(90deg, ${CY}, ${MG}); box-shadow:0 0 8px ${MG}; }
  #hud .fr .fv { width:92px; text-align:right; font-size:20px; }
  #hud .fr .fv small { font-size:11px; margin-left:2px; color:#8fb8c4; }
  #hud.port .fr .fn { width:150px; font-size:20px; } #hud.port .fr .fv { width:140px; font-size:30px; } #hud.port .fr .fb { height:9px; } #hud.port .fl { gap:16px; }
  #hud .na { font-size:13px; color:#6f8f9a; text-align:center; letter-spacing:.08em; }
  `;
  let root = null, stage = null, orient = '', lang = 'uk', T = (uk, en) => en;

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'hud';
    root.innerHTML = `<div class="st">
      <div class="g" id="hCpuG"></div><div class="g" id="hGpuG"></div>
      <div class="lbl" id="hCpuL">CPU</div><div class="lbl m2" id="hGpuL">GPU</div>
      <div class="col" id="hCol"></div>
      <div class="strip" id="hStrip"></div>
      <div class="pns">
        <div class="pn p-st"><h4 class="c">STORAGE</h4><div class="drives" id="hDisks"></div></div>
        <div class="pn p-wx"><h4 class="m">WEATHER</h4><div class="hw" id="hWx"></div></div>
        <div class="pn p-net"><h4 class="c">INTERNET</h4>
          <div class="nr"><div class="lb m">DOWNLOAD<b id="hDown"></b></div><svg id="hDownB" viewBox="0 0 300 40" preserveAspectRatio="none"></svg></div>
          <div class="nr"><div class="lb c">UPLOAD<b id="hUp"></b></div><svg id="hUpB" viewBox="0 0 300 40" preserveAspectRatio="none"></svg></div>
        </div>
        <div class="pn fp"><h4 class="m">FANS</h4><div class="fl" id="hFans"></div></div>
      </div></div>`;
    document.body.appendChild(root);
    stage = root.firstChild;
    addEventListener('resize', fit);
    fit();
  }

  function fit() {
    if (!root) return;
    const w = innerWidth, h = innerHeight, o = w >= h ? 'land' : 'port';
    if (o !== orient) { orient = o; root.className = root.className.replace(/\b(land|port)\b/g, '').trim() + ' ' + o; last = null; }
    // a strip along the bottom stays free for the page's ⚙ and Media buttons (they sit in the bottom corners)
    const BTN = 28, W = o === 'land' ? 1600 : 900, H = o === 'land' ? 720 : 1600, s = Math.min(w / W, (h - BTN) / H);
    stage.style.transform = `translate(${((w - W * s) / 2).toFixed(1)}px, ${((h - BTN - H * s) / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }

  // ------------------------------------------------------------------ drawing helpers
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const fix = (v, d = 1) => v == null || isNaN(v) ? '—' : (+v).toFixed(d);
  const speed = v => v == null ? '—' : v >= 1000 ? (v / 1024).toFixed(1) + ' MB/s' : Math.round(v) + ' KB/s';
  const polar = (cx, cy, r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const f1 = v => v.toFixed(1);
  function arc(cx, cy, r, a0, a1) {
    const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
    return `M${f1(x0)} ${f1(y0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f1(x1)} ${f1(y1)}`;
  }

  /** A 270° gauge: outer ticks light up with the load, the inner arc is the temperature (red zone from 85 °C). */
  function gauge(load, temp, mirror) {
    const cx = 240, cy = 236, A0 = 135, SW = 270, id = mirror ? 'r' : 'l';
    const L = Math.max(0, Math.min(100, load || 0)), hasT = temp != null && !isNaN(temp), Tc = Math.max(0, Math.min(100, temp || 0));
    let lit = '', dark = '', labels = '', red = '';
    for (let i = 0; i <= 60; i++) {
      const a = A0 + SW * i / 60, big = i % 6 === 0;
      const [x0, y0] = polar(cx, cy, 206, a), [x1, y1] = polar(cx, cy, big ? 176 : 188, a);
      const ln = `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke-width="${big ? 5 : 4}"/>`;
      if (i / 60 * 100 <= L && L > 0) lit += ln; else dark += ln;
      if (big) { const [tx, ty] = polar(cx, cy, 160, a); labels += `<text x="${f1(mirror ? 480 - tx : tx)}" y="${f1(ty + 5)}">${i / 6 * 10}</text>`; }
    }
    for (let i = 0; i < 4; i++) {
      const a = A0 + SW * (0.86 + i * 0.035), [x0, y0] = polar(cx, cy, 128, a), [x1, y1] = polar(cx, cy, 112, a);
      red += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}"/>`;
    }
    const tA = A0 + SW * Tc / 100, [nx, ny] = polar(cx, cy, 120, tA);
    return `<svg viewBox="0 0 480 420"><defs>
        <filter id="hg${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <linearGradient id="ht${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${MG}"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
      <g ${mirror ? 'transform="translate(480 0) scale(-1 1)"' : ''} stroke-linecap="round">
        <g stroke="#16303a">${dark}</g><g stroke="${CY}" filter="url(#hg${id})">${lit}</g>
        <path d="${arc(cx, cy, 120, A0, A0 + SW)}" fill="none" stroke="#1d1430" stroke-width="16"/>
        ${hasT && Tc > 0 ? `<path d="${arc(cx, cy, 120, A0, Math.max(A0 + 0.5, tA))}" fill="none" stroke="url(#ht${id})" stroke-width="16" filter="url(#hg${id})"/>` : ''}
        <g stroke="#ff3b4e" stroke-width="5">${red}</g>
        ${hasT ? `<circle cx="${f1(nx)}" cy="${f1(ny)}" r="9" fill="#fff" filter="url(#hg${id})"/>` : ''}
        <path d="${arc(cx, cy, 92, 150, 390)}" fill="none" stroke="#2a3b48" stroke-width="2" stroke-dasharray="2 6"/></g>
      <g font-size="13" font-weight="700" fill="#6f8f9a" text-anchor="middle">${labels}</g>
      <g text-anchor="middle" font-weight="800" filter="url(#hg${id})">
        <text x="${cx}" y="${cy + 14}" font-size="76" fill="${MG}">${Math.round(L)}<tspan font-size="34">%</tspan></text>
        <text x="${cx}" y="${cy + 62}" font-size="34" fill="${CY}">${hasT ? Math.round(temp) + '°C' : '—'}</text></g>
      <text x="${cx}" y="${cy + 86}" text-anchor="middle" font-size="12" font-weight="700" fill="#6f8f9a" letter-spacing="2">LOAD · TEMP</text>
    </svg>`;
  }

  /** Free RAM / VRAM: two markers on one scale (upright column on its side, a wide bar upright). */
  function memory(pc, g) {
    const ramFree = pc.ram.total - pc.ram.used, vFree = g.vram_total ? g.vram_total - g.vram_used : null;
    const rp = pc.ram.percent || 0, vp = g.vram_total ? g.vram_used / g.vram_total * 100 : 0;
    const head = (side, small, cls, big, bcls) => `<div class="hd" style="${side}"><small class="${cls}">${small}</small><span>FREE</span><br><b class="${bcls}">${big}</b> <span>GB</span></div>`;
    const fl = '<defs><filter id="hcg"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    if (orient === 'land') {
      let sc = '';
      for (let i = 0; i <= 50; i++) { const y = 96 + i * 5.2, big = i % 10 === 0; sc += `<line x1="${160 - (big ? 14 : 8)}" y1="${y}" x2="${160 + (big ? 14 : 8)}" y2="${y}" stroke="${big ? CY : '#2a4550'}" stroke-width="${big ? 2 : 1.5}"/>`; }
      const my = p => f1(96 + 260 * (1 - Math.max(0, Math.min(100, p)) / 100));
      return head('left:0;width:50%;top:16px', 'RAM', 'm', fix(ramFree), 'c') + head('right:0;width:50%;top:16px', 'VRAM', 'c', vFree != null ? fix(vFree) : '—', 'm') +
        `<svg width="320" height="380">${fl}${sc}<g filter="url(#hcg)" stroke-linecap="round" stroke-width="5">
          <path d="M40 ${my(rp)} h100" stroke="${MG}"/><circle cx="140" cy="${my(rp)}" r="5" fill="#fff"/>
          ${vFree != null ? `<path d="M180 ${my(vp)} h100" stroke="${CY}"/><circle cx="180" cy="${my(vp)}" r="5" fill="#fff"/>` : ''}</g>
          <text x="40" y="${+my(rp) - 10}" fill="${MG}" font-size="18" font-weight="800">${Math.round(rp)}%</text>
          ${vFree != null ? `<text x="280" y="${+my(vp) - 10}" fill="${CY}" font-size="18" font-weight="800" text-anchor="end">${Math.round(vp)}%</text>` : ''}</svg>`;
    }
    // upright: RAM on the left, VRAM on the right, each a horizontal scale with a marker
    const bar = (x, p, col, lbl) => {
      let sc = '';
      for (let i = 0; i <= 30; i++) { const xx = x + i * 10, big = i % 10 === 0; sc += `<line x1="${xx}" y1="${big ? 112 : 118}" x2="${xx}" y2="${big ? 140 : 134}" stroke="${big ? col : '#2a4550'}" stroke-width="${big ? 2 : 1.5}"/>`; }
      const mx = f1(x + 300 * Math.max(0, Math.min(100, p)) / 100);
      return sc + `<g filter="url(#hcg)"><path d="M${x} 160 H${mx}" stroke="${col}" stroke-width="6" stroke-linecap="round"/><circle cx="${mx}" cy="160" r="6" fill="#fff"/></g>
        <text x="${x + 300}" y="100" text-anchor="end" fill="${col}" font-size="22" font-weight="800">${lbl}</text>`;
    };
    return head('left:30px;top:22px;text-align:left', 'RAM', 'm', fix(ramFree), 'c') + head('left:450px;top:22px;text-align:left', 'VRAM', 'c', vFree != null ? fix(vFree) : '—', 'm') +
      `<svg width="840" height="200">${fl}${bar(30, rp, MG, Math.round(rp) + '%')}${vFree != null ? bar(450, vp, CY, Math.round(vp) + '%') : ''}</svg>`;
  }

  function icon(code, day) {      // the same weather icons as the clock in the Android app (assets/offline.html)
    const SUN = '<circle cx="32" cy="32" r="11" fill="#ffc94a"/><g stroke="#ffc94a" stroke-width="3.5" stroke-linecap="round"><path d="M32 9v6M32 49v6M9 32h6M49 32h6M15.7 15.7l4.2 4.2M44.1 44.1l4.2 4.2M15.7 48.3l4.2-4.2M44.1 19.9l4.2-4.2"/></g>';
    const MOON = '<path d="M40 12a20 20 0 1 0 12 30 16 16 0 0 1-12-30z" fill="#f6dc8c"/>';
    const cloud = (f, dx = 0, dy = 0, s = 1) => `<path transform="translate(${dx} ${dy}) scale(${s})" fill="${f}" d="M20 50h26a10 10 0 0 0 1.6-19.9A14 14 0 0 0 20.8 27 11.5 11.5 0 0 0 20 50z"/>`;
    const drops = (c, n, snow) => { let s = ''; for (let i = 0; i < n; i++) { const x = 22 + i * 10; s += snow ? `<circle cx="${x}" cy="${57 + (i % 2) * 3}" r="2.4" fill="${c}"/>` : `<path d="M${x} 54l-3 7" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; } return s; };
    const c = code | 0; let b;
    if (c === 0) b = day ? SUN : MOON;
    else if (c <= 2) b = `<g transform="translate(6 -6) scale(.9)">${day ? SUN : MOON}</g>` + cloud('#c9d1db', 2, 4, .92);
    else if (c === 3) b = cloud('#8b96a5', 8, -6, .8) + cloud('#d4dbe4');
    else if (c === 45 || c === 48) b = cloud('#aab4c0', 0, -6) + '<g stroke="#aab4c0" stroke-width="3" stroke-linecap="round"><path d="M12 52h40M18 59h30"/></g>';
    else if (c >= 51 && c <= 67) b = cloud('#b7c2cf', 0, -6) + drops('#58a6ff', c >= 63 ? 4 : 3);
    else if ((c >= 71 && c <= 77) || c === 85 || c === 86) b = cloud('#d4dbe4', 0, -6) + drops('#fff', 4, true);
    else if (c >= 80 && c <= 82) b = `<g transform="translate(8 -8) scale(.75)">${day ? SUN : MOON}</g>` + cloud('#b7c2cf', 0, -6) + drops('#58a6ff', 3);
    else if (c >= 95) b = cloud('#7d8794', 0, -6) + '<path d="M34 44l-7 11h6l-4 9 10-13h-6l4-7z" fill="#ffc94a"/>';
    else b = cloud('#d4dbe4');
    return `<svg viewBox="0 0 64 64">${b}</svg>`;
  }
  function desc(c) {
    c = c | 0;
    return c === 0 ? T('Ясно', 'Clear') : c <= 2 ? T('Мінлива хмарність', 'Partly cloudy') : c === 3 ? T('Хмарно', 'Overcast')
      : (c === 45 || c === 48) ? T('Туман', 'Fog') : c <= 57 ? T('Мряка', 'Drizzle') : c <= 67 ? T('Дощ', 'Rain')
      : c <= 77 ? T('Сніг', 'Snow') : c <= 82 ? T('Злива', 'Showers') : c <= 86 ? T('Снігопад', 'Snow showers') : T('Гроза', 'Thunderstorm');
  }
  function bars(data, max, col) {
    const n = 40, d = (data || []).slice(-n); let s = '';
    d.forEach((v, i) => { const h = Math.max(1.5, (v || 0) / max * 38); s += `<rect x="${(n - d.length + i) * 7.5}" y="${f1(40 - h)}" width="5" height="${f1(h)}"/>`; });
    return `<g fill="${col}">${s}</g>`;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // only what changed is rewritten (each part keeps its last HTML)
  let last = null;
  function put(id, html) { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } }

  function render(s, hist) {
    if (!root || !s || !s.pc) return;
    if (!last) last = {};
    const pc = s.pc, g = pc.gpu || {}, w = s.weather, now = new Date();
    const loc = lang === 'uk' ? 'uk-UA' : lang === 'pl' ? 'pl-PL' : 'en-GB';
    put('hCpuG', gauge(pc.cpu.load, pc.cpu.temp, false));
    put('hGpuG', gauge(g.load, g.temp, true));
    put('hCol', memory(pc, g));
    const time = pad(now.getHours()) + ':' + pad(now.getMinutes());
    const date = now.toLocaleDateString(loc, { weekday: 'long', day: '2-digit', month: 'short' }).toUpperCase();
    const gname = esc((g.name || '').replace(/^NVIDIA GeForce |^AMD Radeon |^Intel\(R\) /, '').toUpperCase());
    // watts and volts come from LibreHardwareMonitor; without it the cell shows the temperature instead
    const pv = (lbl, w, v, t) => (w != null || v != null)
      ? `<div class="cell pv"><i>${lbl}</i><span>${w != null ? w + '<small>W</small>' : ''}${w != null && v != null ? '&nbsp;&nbsp;' : ''}${v != null ? (+v).toFixed(3) + '<small>V</small>' : ''}</span></div>`
      : `<div class="cell mid">${lbl}<br><b>${t != null ? Math.round(t) + '°C' : '—'}</b></div>`;
    const freq = `<div class="cell big">${pc.cpu.freq || '—'}<small>MHz</small></div>`;
    const right = g.clock != null ? `<div class="cell big">${g.clock}<small>MHz</small></div>`
      : `<div class="cell big">${g.power != null ? g.power : '—'}<small>W</small></div>`;
    const ct = pv('CPU', pc.cpu.power, pc.cpu.volt, pc.cpu.temp);
    const gt = pv('GPU', g.clock != null ? g.power : null, g.volt, g.temp);
    put('hStrip', orient === 'land'
      ? freq + ct + `<div class="cell mid w"><b class="t">${time}</b>${date}${gname ? ' · ' + gname : ''}</div>` + gt + right
      : freq + `<div class="cell mid"><b class="t">${time}</b></div>` + right + ct + `<div class="cell mid">${date}<br>${gname}</div>` + gt);
    // fans: a fourth panel, only where the board or the card reports them
    const fans = pc.fans || [];
    root.classList.toggle('fans', fans.length > 0);
    if (fans.length) {
      const top = Math.max(3000, ...fans.map(f => f.rpm || 0));
      put('hFans', fans.slice(0, orient === 'land' ? 4 : 5).map(f => `<div class="fr"><span class="fn">${esc(String(f.name).toUpperCase())}</span>
        <span class="fb"><i style="width:${Math.min(100, (f.rpm || 0) / top * 100).toFixed(1)}%"></i></span><span class="fv ${f.rpm ? 'c' : ''}">${f.rpm}<small>RPM</small></span></div>`).join(''));
    }
    put('hDisks', (pc.disks || []).slice(0, 4).map(d => `<div class="drv"><div class="n">${esc(d.name)}</div><div class="b"><i style="width:${d.percent}%"></i></div>
      <div class="p ${d.percent > 90 ? 'm' : 'c'}">${Math.round(d.percent)}<span style="font-size:.5em">%</span></div><div class="f">${d.free} GB FREE</div></div>`).join('') || '<div class="na">NO DISKS</div>');
    put('hWx', w && w.temp != null ? `${icon(w.code, w.day)}<div><b class="c">${w.temp}°</b><small>${esc((w.city || '').toUpperCase())} · ${esc(desc(w.code).toUpperCase())}</small></div>`
      : `<div class="na">${T('НЕМАЄ ДАНИХ', 'NO DATA')}</div>`);
    const dn = (hist && hist.down) || [], up = (hist && hist.up) || [];
    const nmax = Math.max(64, ...dn.slice(-40).filter(v => v != null), ...up.slice(-40).filter(v => v != null));
    put('hDown', speed(pc.net.down)); put('hUp', speed(pc.net.up));
    put('hDownB', bars(dn, nmax, MG)); put('hUpB', bars(up, nmax, CY));
  }

  window.PDHud = {
    /** lng: 'uk' | 'en' | 'pl'; t: the page's T(uk, en) */
    init(lng, t) { lang = lng || 'uk'; if (t) T = t; },
    show(on) {
      if (on && !root) build();
      if (root) { root.classList.toggle('on', !!on); if (on) fit(); }
    },
    render,
  };
})();
