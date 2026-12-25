// Widgets: a whole-screen look for the PC screen (theme id "glass", shown as "Віджети / Widgets" in the gear menu).
// Soft dark cards with ring gauges, numbers and a history curve each, a disks card, temperatures
// and a big clock with the weather. Drawn on a fixed stage (about 1400x600 on its side, 640 wide upright)
// scaled to the screen. index.html calls PDGlass.render(state, hist) every second.
(function () {
  'use strict';
  const css = `
  #glass { position:fixed; inset:0; z-index:40; background:#14161c; overflow:hidden; display:none; color:#e8ebf0;
    font-family:system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  #glass.on { display:block; }
  #glass .st { position:absolute; left:0; top:0; transform-origin:0 0; }
  #glass .grid { position:absolute; inset:16px; display:grid; gap:14px; }
  #glass.land .grid { grid-template-columns:repeat(4, 1fr); grid-template-rows:1fr 1fr; }
  #glass.port .grid { grid-template-columns:1fr 1fr; grid-template-rows:1fr 1fr 1fr .9fr; }
  #glass .gc { background:linear-gradient(180deg, #23272f, #1e2229); border:1px solid #2e333d; border-radius:16px; padding:14px 16px 10px;
    display:flex; flex-direction:column; min-width:0; min-height:0; box-shadow:0 8px 30px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.04); overflow:hidden; }
  #glass .gc h3 { margin:0 0 8px; font-size:24px; font-weight:700; display:flex; align-items:center; gap:9px; white-space:nowrap; }
  #glass .gc h3 i { width:18px; height:18px; border-radius:5px; display:inline-block; flex:none; }
  #glass .gc h3 span { font-size:17px; color:#8f97a4; font-weight:600; overflow:hidden; text-overflow:ellipsis; }
  #glass .gb { display:flex; align-items:center; gap:14px; }
  #glass .ring { position:relative; width:128px; height:128px; flex:none; }
  #glass.port .ring { width:112px; height:112px; }
  #glass .ring svg { display:block; width:100%; height:100%; }
  #glass .ring .rv { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; }
  #glass .ring .rv b { font-size:34px; font-weight:800; letter-spacing:-.02em; }
  #glass.port .ring .rv b { font-size:30px; }
  #glass .ring .rv span { font-size:15px; color:#8f97a4; }
  #glass .stats { flex:1; min-width:0; display:flex; flex-direction:column; gap:6px; }
  #glass .stats div { display:flex; flex-direction:column; color:#8f97a4; font-size:17px; line-height:1.1; }
  #glass .stats div b { color:#e8ebf0; font-size:27px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #glass .gsp { flex:1; min-height:20px; margin-top:6px; }
  #glass .gsp svg { width:100%; height:100%; display:block; }
  #glass .dbars { display:flex; flex-direction:column; gap:12px; flex:1; justify-content:center; }
  #glass .dbar .dl { display:flex; justify-content:space-between; align-items:baseline; font-size:18px; color:#8f97a4; margin-bottom:5px; }
  #glass .dbar .dl b { color:#e8ebf0; font-size:24px; }
  #glass .dbar .tr { height:12px; border-radius:12px; background:#2c313b; overflow:hidden; }
  #glass .dbar .tr i { display:block; height:100%; border-radius:12px; }
  #glass .wc { flex-direction:row; align-items:center; gap:22px; grid-column:span 2; }
  #glass .wclock { flex:none; padding-left:6px; }
  #glass .wclock .t { font-size:112px; font-weight:800; letter-spacing:-.04em; line-height:1; font-variant-numeric:tabular-nums; }
  #glass .wclock .d { font-size:22px; color:#8f97a4; margin-top:6px; }
  #glass .wclock .d:first-letter { text-transform:uppercase; }
  #glass .wnow { flex:1; min-width:0; border-left:1px solid #333944; padding-left:22px; }
  #glass .wnow .top { display:flex; align-items:center; gap:10px; }
  #glass .wnow .top svg { width:80px; height:80px; }
  #glass .wnow .top b { font-size:66px; font-weight:800; }
  #glass .wnow .desc { font-size:20px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #glass .whrs { display:flex; gap:6px; margin-top:8px; }
  #glass .whrs div { flex:1; text-align:center; font-size:16px; color:#8f97a4; background:#272c35; border-radius:10px; padding:4px 0; }
  #glass .whrs svg { width:32px; height:32px; display:block; margin:0 auto; }
  #glass .whrs b { display:block; color:#e8ebf0; font-size:20px; }
  #glass .netbig { display:flex; flex-direction:column; gap:6px; }
  #glass .netbig span { display:flex; align-items:center; gap:10px; }
  #glass .netbig b { font-size:36px; font-weight:800; }
  #glass .arrow { width:30px; height:30px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:19px; font-weight:800; color:#11151b; font-style:normal; flex:none; }
  #glass .na { color:#8f97a4; font-size:20px; }
  `;
  let root = null, stage = null, orient = '', lang = 'uk', T = (uk, en) => en, last = null;
  const ctemp = [];                          // the page keeps no CPU temperature history: kept here

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'glass';
    const card = (id, c1, c2, title, body) => `<div class="gc" id="${id}"><h3><i style="background:linear-gradient(135deg,${c1},${c2})"></i>${title}</h3>${body}</div>`;
    const stats = (...rows) => `<div class="stats">${rows.map(r => `<div>${r[0]}<b id="${r[1]}"></b></div>`).join('')}</div>`;
    const F = T('Частота', 'Clock'), P = T('Живлення', 'Power'), V = T('Напруга', 'Voltage');
    root.innerHTML = `<div class="st"><div class="grid">
      ${card('gCpu', '#4f8cff', '#5fd47a', 'CPU', `<div class="gb"><div class="ring" id="gCpuR"></div>${stats([F, 'gCpuF'], [P, 'gCpuP'], [V, 'gCpuV'])}</div><div class="gsp" id="gCpuS"></div>`)}
      ${card('gGpu', '#7c5cff', '#3ad0ff', 'GPU <span id="gGpuN"></span>', `<div class="gb"><div class="ring" id="gGpuR"></div>${stats([F, 'gGpuF'], [P, 'gGpuP'], [V, 'gGpuV'])}</div><div class="gsp" id="gGpuS"></div>`)}
      ${card('gRam', '#f0a030', '#f5d742', T("Пам'ять", 'Memory'), `<div class="gb"><div class="ring" id="gRamR"></div>${stats([T('Зайнято', 'Used'), 'gRamU'], [T('Усього', 'Total'), 'gRamA'], ['VRAM', 'gVram'])}</div><div class="gsp" id="gRamS"></div>`)}
      ${card('gNet', '#b45cff', '#ff5cc8', T('Мережа', 'Network'), `<div class="netbig"><span><i class="arrow" style="background:#5fd47a">↓</i><b id="gDown"></b></span>
          <span><i class="arrow" style="background:#4f8cff">↑</i><b id="gUp"></b></span></div><div class="gsp" id="gNetS"></div>`)}
      ${card('gDsk', '#5fd47a', '#d8e05a', T('Диски', 'Disks'), '<div class="dbars" id="gDisks"></div>')}
      ${card('gTmp', '#ff7a45', '#ffc94a', T('Температура', 'Temperature'), `<div class="gb"><div class="ring" id="gTmpR"></div>${stats(['CPU', 'gT1'], ['GPU', 'gT2'], [T('Стан', 'State'), 'gT3'])}</div><div class="gsp" id="gTmpS"></div>`)}
      <div class="gc wc"><div class="wclock"><div class="t" id="gTime"></div><div class="d" id="gDate"></div></div><div class="wnow" id="gWx"></div></div>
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
    // a strip along the bottom stays free for the page's ⚙ and Media buttons
    // the cards stretch, so the stage takes the screen's own proportions (within limits) instead of leaving bands
    const BTN = 28, ah = Math.max(1, h - BTN);
    const W = o === 'land' ? Math.max(1150, Math.min(1600, Math.round(600 * w / ah))) : 640;
    const H = o === 'land' ? 600 : Math.max(1050, Math.min(1600, Math.round(640 * ah / w)));
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    const s = Math.min(w / W, ah / H);
    stage.style.transform = `translate(${((w - W * s) / 2).toFixed(1)}px, ${((h - BTN - H * s) / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }

  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const fix = (v, d = 1) => v == null || isNaN(v) ? '—' : (+v).toFixed(d);
  const speed = v => v == null ? '—' : v >= 1000 ? (v / 1024).toFixed(1) + ' MB/s' : Math.round(v) + ' KB/s';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function put(id, html, text) { if (last[id] !== html) { last[id] = html; if (text) $(id).textContent = html; else $(id).innerHTML = html; } }

  function ring(id, p, c1, c2, label, sub) {
    const r = 54, C = 2 * Math.PI * r, v = Math.max(0, Math.min(100, p || 0));
    return `<svg viewBox="0 0 128 128" width="128" height="128"><defs><linearGradient id="gr${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <circle cx="64" cy="64" r="${r}" fill="none" stroke="#2c313b" stroke-width="12"/>
      ${v > 0 ? `<circle cx="64" cy="64" r="${r}" fill="none" stroke="url(#gr${id})" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * v / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 64 64)"/>` : ''}</svg>
      <div class="rv"><b>${label}</b><span>${sub}</span></div>`;
  }
  /** History curves: [values, colour] pairs; the first gets a soft fill under it. */
  function spark(id, series, max) {
    const N = 90, W = 300, H = 70; let out = '';
    series.forEach(([all, col], i) => {
      const data = (all || []).slice(-N);
      if (data.length < 2) return;
      const off = (N - data.length) / (N - 1) * W;
      const pts = data.map((v, j) => [off + j / (N - 1) * W, H - 4 - (Math.min(v || 0, max) / max) * (H - 10)]);
      const d = pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      out += `<defs><linearGradient id="sp${id}${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="${i ? 0 : .35}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
        <path d="${d} L${W} ${H} L${pts[0][0].toFixed(1)} ${H} Z" fill="url(#sp${id}${i})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${out}</svg>`;
  }
  function icon(code, day) {      // the same weather icons as the HUD and the phone's clock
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

  function render(s, hist) {
    if (!root || !s || !s.pc) return;
    if (!last) last = {};
    const pc = s.pc, g = pc.gpu || {}, w = s.weather, H = hist || {}, now = new Date();
    const loc = lang === 'uk' ? 'uk-UA' : lang === 'pl' ? 'pl-PL' : 'en-GB';
    ctemp.push(pc.cpu.temp); if (ctemp.length > 180) ctemp.shift();

    put('gCpuR', ring('c', pc.cpu.load, '#4f8cff', '#5fd47a', fix(pc.cpu.load) + '%', 'CPU'));
    put('gCpuF', pc.cpu.freq ? (pc.cpu.freq / 1000).toFixed(2) + ' GHz' : '—', 1);
    put('gCpuP', pc.cpu.power != null ? pc.cpu.power + ' W' : '—', 1);
    put('gCpuV', pc.cpu.volt != null ? (+pc.cpu.volt).toFixed(3) + ' V' : '—', 1);
    put('gCpuS', spark('c', [[H.cpu, '#4f8cff']], 100));

    put('gGpuR', ring('g', g.load, '#7c5cff', '#3ad0ff', fix(g.load, 0) + '%', 'GPU'));
    put('gGpuN', (g.name || '—').replace(/^NVIDIA GeForce |^AMD Radeon |^Intel\(R\) /, '').replace(' Laptop GPU', ' Laptop'), 1);
    put('gGpuF', g.clock != null ? g.clock + ' MHz' : '—', 1);
    put('gGpuP', g.power != null ? g.power + ' W' : '—', 1);
    put('gGpuV', g.volt != null ? (+g.volt).toFixed(3) + ' V' : '—', 1);
    put('gGpuS', spark('g', [[H.gpu, '#7c5cff']], 100));

    put('gRamR', ring('r', pc.ram.percent, '#f0a030', '#f5d742', fix(pc.ram.percent) + '%', 'RAM'));
    put('gRamU', fix(pc.ram.used) + ' GB', 1);
    put('gRamA', fix(pc.ram.total, 0) + ' GB', 1);
    put('gVram', g.vram_total ? fix(g.vram_used) + '/' + fix(g.vram_total, 0) + ' GB' : '—', 1);
    put('gRamS', spark('r', [[H.ram, '#f0a030']], 100));

    put('gDown', speed(pc.net.down), 1); put('gUp', speed(pc.net.up), 1);
    const nd = (H.down || []).slice(-90), nu = (H.up || []).slice(-90);
    const nmax = Math.max(64, ...nd.filter(v => v != null), ...nu.filter(v => v != null)) * 1.1;
    put('gNetS', spark('n', [[nd, '#5fd47a'], [nu, '#4f8cff']], nmax));

    const fans = pc.fans || [];
    put('gDisks', (pc.disks || []).slice(0, orient === 'land' ? 4 : 3).map(d => {
      const c = d.percent > 90 ? 'linear-gradient(90deg,#f0a030,#ff6b5a)' : 'linear-gradient(90deg,#5fd47a,#d8e05a)';
      return `<div class="dbar"><div class="dl"><span><b>${esc(d.name)}</b> ${d.free} GB ${T('вільно', 'free')}</span><b>${Math.round(d.percent)}%</b></div><div class="tr"><i style="width:${d.percent}%;background:${c}"></i></div></div>`;
    }).join('') || `<div class="na">${T('Дисків не знайдено', 'No disks found')}</div>`);

    const t1 = pc.cpu.temp, t2 = g.temp, hot = Math.max(t1 || 0, t2 || 0);
    put('gTmpR', ring('t', hot, '#ff7a45', '#ffc94a', hot ? Math.round(hot) + '°' : '—', T('макс.', 'max')));
    put('gT1', t1 != null ? Math.round(t1) + '°C' : '—', 1);
    put('gT2', t2 != null ? t2 + '°C' : '—', 1);
    // the third row: the fans where the PC reports them, otherwise how warm it is overall
    put('gT3', fans.length ? fans.slice(0, 2).map(f => f.rpm).join(' / ') + ' RPM'
      : hot >= 85 ? T('Гаряче', 'Hot') : hot >= 70 ? T('Тепло', 'Warm') : hot ? T('Норма', 'Normal') : '—', 1);
    put('gTmpS', spark('t', [[ctemp, '#ff7a45'], [H.gpu_temp, '#ffc94a']], 100));

    put('gTime', pad(now.getHours()) + ':' + pad(now.getMinutes()), 1);
    put('gDate', now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }), 1);
    put('gWx', w && w.temp != null ? `<div class="top">${icon(w.code, w.day)}<b>${w.temp}°</b></div>
      <div class="desc">${esc(desc(w.code))}</div>
      <div class="whrs">${(w.hours || []).slice(0, 4).map(h => `<div>${esc(h.time)}${icon(h.code, h.day)}<b>${h.temp}°</b></div>`).join('')}</div>`
      : `<div class="na">${T('Погода недоступна', 'No weather')}</div>`);
  }

  window.PDGlass = {
    init(lng, t) { lang = lng || 'uk'; if (t) T = t; },
    show(on) {
      if (on && !root) build();
      if (root) { root.classList.toggle('on', !!on); if (on) fit(); }
    },
    render, icon, desc,             // the weather pictures and words are used by the Deck look too
  };
})();
