// Deck: a look with its own navigation (theme id "deck", shown as "Пульт / Deck" in the gear menu).
// Four screens in a ring (PC, Sound, Launch, Editing): swipe either way, after the last comes the first.
// A standing phone also has five buttons along the bottom; a lying one gives the whole width to the screens, its settings are the gear on the disks card.
// The PC screen is drawn here; the other screens are pages of control.js's #ctl: this file only gives them their places,
// so the mixer, the Discord keys and the launch buttons are the same ones in every look.
// Nothing is red until something is wrong: heat, a nearly full disk, memory running out.
// dash.js calls PDDeck.show(...) and PDDeck.render(state, hist) every second, PDDeck.media(session) for the player.
(function () {
  'use strict';
  // "12u" = 12 px on a 880x400 (400x860 upright) screen, larger or smaller with the screen
  const css = `
  body.deckOn { --card:#0b0f15; --dline:#1c222b; --ddim:#8b95a3; --dacc:#58a6ff; }
  body.deckOn #app, body.deckOn #gear, body.deckOn #mediaBtn, body.deckOn #ctlDots { display:none !important; }
  #nx, #nxNav { font-family:system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color:#eef2f7; user-select:none; -webkit-user-select:none; -webkit-tap-highlight-color:transparent; }
  #nx svg, #nxNav svg, #ctl.deck svg { display:block; }
  #nx { position:fixed; top:0; left:0; right:0; bottom:var(--foot); z-index:40; background:#000; display:none; }
  #nx.on { display:grid; gap:10u; padding:10u 12u; grid-template-columns:1fr 1fr 1fr 1fr; grid-template-rows:1fr 1fr; }
  #nx.anim { transition:transform .26s cubic-bezier(.2,.8,.3,1); }
  body.garland #nx { padding-top:26px; }
  #nx .c { position:relative; min-width:0; min-height:0; background:var(--card); border:1px solid var(--dline); border-radius:18u; padding:12u 15u; overflow:hidden; display:flex; flex-direction:column; }
  #nx .c > :not(.sp) { position:relative; }
  #nx .lab { color:var(--ddim); font-size:14u; font-weight:600; display:flex; justify-content:space-between; align-items:baseline; white-space:nowrap; }
  #nx .lab b { font-size:21u; color:#eef2f7; font-variant-numeric:tabular-nums; }
  #nx .big { font-size:54u; line-height:1; font-weight:750; letter-spacing:-.02em; font-variant-numeric:tabular-nums; margin-top:auto; }
  #nx .big i { font-style:normal; font-size:.42em; font-weight:600; color:var(--ddim); margin-left:.12em; }
  #nx .sub { color:var(--ddim); font-size:13u; margin-top:3u; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #nx .sp { position:absolute; left:54%; bottom:0; width:46%; height:44%; opacity:.45; -webkit-mask-image:linear-gradient(90deg, transparent, #000 45%); mask-image:linear-gradient(90deg, transparent, #000 45%); }
  #nx .time { grid-column:span 2; flex-direction:row; gap:16u; }
  #nx .tl { display:flex; flex-direction:column; justify-content:center; flex:none; }
  #nx .clk { color:#eef2f7; opacity:1; animation:none; font-size:76u; line-height:.95; font-weight:750; letter-spacing:-.035em; font-variant-numeric:tabular-nums; }
  #nx .date { color:var(--ddim); font-size:15u; margin-top:8u; }
  #nx .date::first-letter { text-transform:uppercase; }
  #nx .wx { flex:1; min-width:0; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer; }
  #nx .now { display:flex; align-items:center; gap:8u; min-width:0; }
  #nx .now svg { width:46u; height:46u; flex:none; } #nx .now b { font-size:34u; line-height:1; }
  #nx .now span { min-width:0; font-size:14u; line-height:1.2; } #nx .now span small { display:block; color:var(--ddim); font-size:12u; }
  #nx .now em { font-style:normal; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
  #nx .city { color:var(--ddim); font-size:12u; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #nx .hrs { display:grid; grid-template-columns:repeat(4,1fr); text-align:center; font-size:12u; color:var(--ddim); font-variant-numeric:tabular-nums; }
  #nx .hrs svg { width:26u; height:26u; margin:1u auto; } #nx .hrs b { color:#eef2f7; font-size:15u; }
  #nx form { display:flex; flex-direction:column; gap:8u; justify-content:center; flex:1; min-width:0; }
  #nx form input { width:100%; min-width:0; font:inherit; font-size:16px; background:#000; color:#eef2f7; border:1px solid #38414d; border-radius:10u; padding:9u 10u; }
  #nx form div { display:flex; gap:8u; } #nx form button { flex:1; min-height:40u; font:inherit; font-size:14u; font-weight:600; color:#eef2f7; background:#1b2430; border:0; border-radius:10u; } #nx form button.y { background:var(--dacc); color:#000; }
  #nx .two { flex:1; display:flex; flex-direction:column; justify-content:space-evenly; }
  #nx .two p { margin:0; display:flex; justify-content:space-between; align-items:baseline; font-size:13u; color:var(--ddim); white-space:nowrap; }
  #nx .two p b { font-size:25u; line-height:1.1; color:#eef2f7; font-variant-numeric:tabular-nums; }
  #nx .net p { justify-content:flex-start; gap:10u; } #nx .net p span { font-size:20u; } #nx .net p b { font-size:28u; } #nx .net b small { font-size:.5em; font-weight:600; color:var(--ddim); margin-left:.2em; }
  #nx .bar { height:7u; border-radius:9px; background:#1b212a; margin-top:6u; overflow:hidden; } #nx .bar u { display:block; height:100%; border-radius:9px; background:var(--dacc); }
  #nx .disk { grid-column:span 2; } #nx .rows { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:space-evenly; }
  #nx .d { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:12u; font-size:14u; white-space:nowrap; font-variant-numeric:tabular-nums; }
  #nx .d > b { font-size:18u; min-width:26u; } #nx .d .bar { margin:0; } #nx .d .bar u { background:#5d6b7d; } #nx .d span { min-width:104u; text-align:right; color:var(--ddim); } #nx .d span b { color:#eef2f7; font-size:16u; }
  #nx .warn .bar u, #nx .d.warn .bar u { background:#e0a526; } #nx .lab b.warn, #nx .two .warn b { color:#f0bd4a; }
  #nx .bad .bar u, #nx .d.bad .bar u { background:#f85149; } #nx .d.bad span, #nx .d.bad span b, #nx .lab b.bad, #nx .two .bad b { color:#ff8a82; }
  #nx .c.hot { border-color:#f85149; background:#1c0d0f; }
  #nxLost { position:fixed; left:50%; top:10px; transform:translateX(-50%); z-index:49; display:none; background:#2a1214; border:1px solid #f85149; color:#ffd2cc; border-radius:99px; padding:7px 16px; font:600 14px system-ui, sans-serif; white-space:nowrap; }
  body.deckOn.nolink #nxLost { display:block; }

  #nxNav { position:fixed; z-index:47; left:0; right:0; bottom:0; height:var(--foot); padding:0 6u 4u; background:#000; display:none; justify-content:space-evenly; align-items:center; transition:opacity .6s; }
  #nxNav.rest { opacity:.4; }
  #nxNav button { width:70u; min-height:56u; padding:0; border:0; background:none; border-radius:16u; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4u; color:#87919f; font:600 11u/1.1 system-ui, "Segoe UI", Roboto, sans-serif; cursor:pointer; }
  #nxNav svg { width:24u; height:24u; fill:currentColor; } #nxNav button.on { color:var(--dacc); background:#0f1c2d; }
  .demo #nxNav button:last-child, .demo #nxSet { display:none; }
  #nxSet { position:absolute !important; right:0; top:0; width:54u; height:44u; padding:0; border:0; background:none; color:var(--ddim); display:flex; align-items:center; justify-content:center; cursor:pointer; } #nxSet svg { width:21u; height:21u; fill:currentColor; }
  /* which screen this is: small dots under the cards, only for a moment after a touch */
  #nxDots { position:fixed; z-index:47; left:0; right:0; bottom:2.5u; display:none; justify-content:center; gap:7u; pointer-events:none; opacity:0; transition:opacity .5s; } #nxDots.on { opacity:1; }
  #nxDots i { width:5u; height:5u; border-radius:50%; background:#3a4553; } #nxDots i.on { background:#eef2f7; }

  /* the other screens: pages side by side in #ctl (placed by control.js) */
  #ctl.deck { left:0; right:auto; bottom:var(--foot); padding:0; gap:0; display:grid; grid-template-columns:repeat(3,1fr); --card:#0b0f15; --dline:#1c222b; --ddim:#8b95a3; color:#eef2f7; }
  #ctl.deck .dk { min-width:0; min-height:0; padding:10u 12u; display:grid; gap:10u; }
  #ctl.deck .pane { background:var(--card); border-color:var(--dline); border-radius:18u; }
  #ctl.deck .dkS { grid-template-columns:1fr 1.12fr; } #ctl.deck .dkL { min-width:0; min-height:0; display:grid; grid-template-rows:1fr auto; gap:10u; }
  #ctl.deck #ctlMix { padding:8u 14u; }
  #ctl.deck #ctlKeys { gap:10u; } #ctl.deck #ctlKeys > button, #ctl.deck .kw > button:first-child { min-height:96u; border-radius:18u; background:var(--card); border-color:var(--dline); font-size:13u; }
  #ctl.deck #ctlKeys button.off { background:#3a1216; border-color:#f85149; } #ctl.deck #ctlKeys button:not(.kset) svg { width:30u; height:30u; }
  #ctl.deck #ctlLaunch { padding:4u 0 0; border:0; background:none; } #ctl.deck #ctlLaunch .head { padding:0 4u; } #ctl.deck #ctlLaunch .head button { min-height:40u; padding:0 12u; font-size:15u; }
  #ctl.deck #ctlGo { grid-template-columns:repeat(auto-fill, minmax(118u, 1fr)); gap:10u; grid-auto-rows:minmax(132u, auto); }
  #ctl.deck #ctlGo .lt { min-height:132u; background:var(--card); border:1px solid var(--dline); border-radius:18u; gap:9u; } #ctl.deck #ctlGo .lt .ic { width:56u; height:56u; font-size:26u; border-radius:15u; } #ctl.deck #ctlGo .lt .ic img { width:100%; height:100%; object-fit:contain; }
  #ctl.deck #ctlGo .lt .nm { font-size:14u; font-weight:600; padding:0 6u; } #ctl.deck #ctlGo .lt.add { background:none; border-style:dashed; } #ctl.deck #ctlGo .lt.hit { background:#14304f; }
  #ctl.deck #ctlAsk, #ctl.deck #ctlDk { left:calc(var(--pw) * var(--pg)); right:auto; width:var(--pw); } #ctl.deck #ctlToast { left:calc(var(--pw) * var(--pg) + var(--pw) / 2); max-width:calc(var(--pw) * .88); bottom:14u; }
  #ctl.deck .dkE { padding:0; } #ctl.deck .dkE iframe { width:100%; height:100%; border:0; display:block; background:#000; } #ctl.deck .dkE p { margin:auto; padding:24u; text-align:center; color:var(--ddim); font-size:16u; line-height:1.4; }
  #nxPl { min-width:0; min-height:0; background:var(--card); border:1px solid var(--dline); border-radius:18u; padding:14u 16u; display:flex; align-items:center; gap:16u; overflow:hidden; }
  #nxPl .art { position:relative; width:112u; height:112u; border-radius:14u; overflow:hidden; flex:none; background:#141b24; display:flex; align-items:center; justify-content:center; color:#3a4553; cursor:pointer; }
  #nxPl .art svg { width:44u; height:44u; fill:currentColor; } #nxPl .art img { position:absolute; left:0; top:0; width:100%; height:100%; object-fit:cover; display:none; } #nxPl .art.has img { display:block; }
  #nxPl .t { flex:1; min-width:0; } #nxPl .t small { display:block; color:var(--ddim); font-size:12u; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } #nxPl h3 { margin:2u 0 0; font-size:20u; line-height:1.15; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow-wrap:anywhere; }
  #nxPl .t p { margin:2u 0 0; color:var(--ddim); font-size:14u; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #nxPl .b { display:flex; align-items:center; gap:6u; margin:8u 0 0 -10u; } #nxPl.idle .b { display:none; }
  #nxPl .b button { width:52u; height:52u; border:0; background:none; border-radius:50%; padding:0; display:flex; align-items:center; justify-content:center; } #nxPl .b button:disabled { opacity:.25; } #nxPl .b svg { width:28u; height:28u; fill:currentColor; } #nxPl .b .pp { background:#eef2f7; color:#000; }

  @media (orientation:portrait) {
    #nx.on { padding:10u 10u 4u; grid-template-columns:1fr 1fr; grid-template-rows:1.25fr 1fr 1fr 1.05fr; } #nx .clk { font-size:70u; } #nx .time { gap:12u; }
    #nx .now svg { width:40u; height:40u; } #nx .now b { font-size:29u; } #nx .hrs { font-size:11u; } #nx .hrs svg { width:23u; height:23u; } #nx .hrs b { font-size:14u; }
    body.deckOn #nxNav { display:flex; } #nxSet { display:none; }
    #ctl.deck { flex-direction:row; } #ctl.deck .dk { padding:10u 10u 4u; } #ctl.deck .dkE { padding:0; }
    #ctl.deck .dkS { grid-template-columns:1fr; grid-template-rows:auto 1fr; } #ctl.deck .dkL { grid-template-rows:auto auto; } #ctl.deck #ctlGo { grid-template-columns:repeat(3, 1fr); }
  }
  @media (orientation:landscape) { body.deckOn #nxDots { display:flex; } }
  html.lite #nx .sp { display:none; } html.lite #nx.anim { transition:none; }`.replace(/(\d*\.?\d+)u\b/g, 'calc(var(--u) * $1)');

  const P = {
    pc: 'M3 4h18v13H3zm2 2v9h14V6zm3 13h8v2H8z', snd: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
    go: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', cut: 'M3 5h18v14H3zm2 2v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zm12-8v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zM9 7v10h6V7z',
    more: 'M4 6.5h8.4a2.7 2.7 0 0 1 5.2 0H20v2h-2.4a2.7 2.7 0 0 1-5.2 0H4zM4 15.5h2.4a2.7 2.7 0 0 1 5.2 0H20v2h-8.4a2.7 2.7 0 0 1-5.2 0H4z',
    note: 'M12 3v10.6A4 4 0 1 0 14 17V7h4V3h-6z', prev: 'M6 5h2.4v14H6zM9.6 12 19 5v14z', next: 'M15.6 5H18v14h-2.4zM5 5l9.4 7L5 19z', play: 'M7 4.5v15l13-7.5z', pause: 'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z',
  };
  const svg = p => `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${p}"/></svg>`;
  const $ = id => document.getElementById(id), pad = n => String(n).padStart(2, '0');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let T = (uk, en) => en, lang = 'uk', demo = false, root = null, nav = null, last = {}, active = false, pcShown = false, page = 0, restT = 0, dots = null, dotsT = 0, editing = false;

  // ---------- size of everything: --u, and the bottom bar ----------
  function fit() {
    const w = innerWidth, h = innerHeight, land = w >= h, b = document.body.style;
    const u = Math.max(.7, Math.min(2.4, land ? Math.min(w / 880, h / 400) : Math.min(w / 400, h / 800)));
    const foot = land ? 0 : Math.round(68 * u);
    b.setProperty('--u', u.toFixed(4) + 'px'); b.setProperty('--foot', foot + 'px'); b.setProperty('--pw', w + 'px');
    if (active && window.PDControl) PDControl.refit();
  }

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'nx';
    const load = (id, name, col) => `<div class="c" id="nx${id}"><svg class="sp" id="nx${id}S" data-c="${col}" viewBox="0 0 100 40" preserveAspectRatio="none"></svg><div class="lab"><span>${name}</span><b id="nx${id}T"></b></div><div class="sub" id="nx${id}I"></div><div class="big" id="nx${id}V"></div></div>`;
    root.innerHTML = `<div class="c time"><div class="tl"><div class="clk" id="nxClk"></div><div class="date" id="nxDate"></div></div><div class="wx" id="nxWx"></div></div>`
      + load('Cpu', T('Процесор', 'Processor', 'Procesor'), '#58a6ff') + load('Gpu', T('Відеокарта', 'Graphics', 'Grafika'), '#3fb950')
      + `<div class="c"><div class="lab"><span>${T("Пам'ять", 'Memory')}</span></div><div class="two" id="nxMem"></div></div>`
      + `<div class="c net"><svg class="sp" id="nxNetS" viewBox="0 0 100 40" preserveAspectRatio="none"></svg><div class="lab"><span>${T('Мережа', 'Network')}</span></div><div class="two" id="nxNet"></div></div>`
      + `<div class="c disk"><div class="lab"><span>${T('Диски', 'Disks')}</span></div><div class="rows" id="nxDisks"></div><button id="nxSet">${svg(P.more)}</button></div>`;
    document.body.appendChild(root);
    nav = document.createElement('nav'); nav.id = 'nxNav';
    [['pc', T('ПК', 'PC', 'PC')], ['snd', T('Звук', 'Sound', 'Dźwięk')], ['go', T('Запуск', 'Launch')], ['cut', T('Монтаж', 'Editing', 'Montaż')], ['more', T('Ще', 'More', 'Więcej')]].forEach(([k, name], i) => {
      const b = document.createElement('button'); b.innerHTML = svg(P[k]) + '<span></span>'; b.lastChild.textContent = name;
      b.onclick = () => { if (i < 4) PDControl.go(i); else $('gear').click(); };
      nav.appendChild(b);
    });
    nav.addEventListener('click', ev => ev.stopPropagation());
    document.body.appendChild(nav);
    dots = document.createElement('div'); dots.id = 'nxDots'; dots.innerHTML = '<i></i>'.repeat(4); document.body.appendChild(dots);
    $('nxSet').setAttribute('aria-label', T('Налаштування', 'Settings', 'Ustawienia')); $('nxSet').onclick = ev => { ev.stopPropagation(); $('gear').click(); };
    const lost = document.createElement('div'); lost.id = 'nxLost'; lost.textContent = T("Немає зв'язку з ПК…", 'No connection to the PC…', 'Brak połączenia z PC…'); document.body.appendChild(lost);
    $('nxWx').onclick = ev => { ev.stopPropagation(); if (demo || editing) return; if (PDPair.paired()) cityForm(); else PDPair.need().then(ok => ok && !editing && cityForm()); };
    for (const t of ['pointerdown', 'wheel']) addEventListener(t, wake, { capture: true, passive: true });
    addEventListener('resize', fit); fit(); wake(); mark();
  }
  // the buttons stand in one place for days: they go dim when nobody touches the phone, so they don't burn in
  function wake() { if (!nav) return; nav.classList.remove('rest'); clearTimeout(restT); restT = setTimeout(() => nav.classList.add('rest'), 15000); dots.classList.add('on'); clearTimeout(dotsT); dotsT = setTimeout(() => dots.classList.remove('on'), 2500); }
  function mark() { if (!nav) return; [...dots.children].forEach((b, i) => b.classList.toggle('on', i === page)); [...nav.children].forEach((b, i) => { b.classList.toggle('on', i === page); if (i < 4) b.setAttribute('aria-current', i === page ? 'page' : 'false'); }); }

  // ---------- the city for the weather ----------
  function cityForm() {
    const box = $('nxWx'), f = document.createElement('form'); editing = true;
    f.innerHTML = '<input autocomplete="off"><div><button type="button"></button><button class="y">OK</button></div>';
    const inp = f.querySelector('input'), close = () => { editing = false; delete last.nxWx; box.innerHTML = ''; };
    inp.placeholder = T('Місто, напр. Київ', 'City, e.g. Kyiv');
    f.querySelector('button').textContent = T('Скасувати', 'Cancel', 'Anuluj'); f.querySelector('button').onclick = close;
    f.onclick = ev => ev.stopPropagation();
    f.onsubmit = async ev => {
      ev.preventDefault();
      try {
        const r = await PDPair.post('/api/weather/city', { city: inp.value.trim() });
        if (!r) return;
        if (r.error === 'not_found') { inp.value = ''; inp.placeholder = T('Не знайдено, спробуй ще', 'Not found, try again'); return; }
      } catch (e) { return; }
      close();
    };
    box.innerHTML = ''; box.appendChild(f); inp.focus();
  }

  // ---------- drawing ----------
  function put(id, html) { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } }
  const cls = (id, name, on) => $(id).classList.toggle(name, on);
  function curve(id, data, max, col) {
    const n = 60, d = (data || []).slice(-n); if (d.length < 2) return put(id, '');
    const x = i => ((n - d.length + i) / (n - 1) * 100).toFixed(1);
    put(id, `<path fill="${col}" d="M${x(0)} 40 ${d.map((v, i) => 'L' + x(i) + ' ' + (39 - Math.min(1, (v || 0) / max) * 37).toFixed(1)).join(' ')} L100 40z"/>`);
  }
  const speed = kb => { if (kb == null) return '–'; const mb = kb / 1024; return kb >= 1000 ? (mb < 100 ? mb.toFixed(1) : Math.round(mb)) + '<small>MB/s</small>' : Math.round(kb) + '<small>KB/s</small>'; };
  const level = (v, warn, bad) => v == null ? '' : v >= bad ? 'bad' : v >= warn ? 'warn' : '';
  function load(id, v, temp, info, hist, bad) {
    const l = level(temp, 85, bad);
    put(id + 'V', (v == null ? '–' : Math.round(v)) + '<i>%</i>'); put(id + 'I', info || '&nbsp;');
    put(id + 'T', temp != null ? Math.round(temp) + '°' : ''); $(id + 'T').className = l; cls(id, 'hot', l === 'bad');
    curve(id + 'S', hist, 100, l === 'bad' ? '#f85149' : $(id + 'S').dataset.c);
  }
  function render(s, H) {
    if (!root || !s || !s.pc) return;
    const pc = s.pc, g = pc.gpu, w = s.weather, now = new Date(), watts = v => v != null ? Math.round(v) + ' W' : null, join = a => a.filter(Boolean).join(' · ');
    put('nxClk', pad(now.getHours()) + ':' + pad(now.getMinutes()));
    put('nxDate', esc(now.toLocaleDateString(lang === 'uk' ? 'uk-UA' : lang === 'pl' ? 'pl-PL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })));
    if (!editing) put('nxWx', w && w.temp != null
      ? `<div class="now">${PDGlass.icon(w.code, w.day)}<b>${w.temp}°</b><span><em>${esc(PDGlass.desc(w.code))}</em>${w.feels != null ? `<small>${T('як ', 'feels ', 'jak ')}${w.feels}°</small>` : ''}</span></div>`
        + `<div class="city">${esc(w.city || '')}</div><div class="hrs">${(w.hours || []).slice(0, 4).map(h => `<div>${esc(h.time)}${PDGlass.icon(h.code, h.day)}<b>${h.temp}°</b></div>`).join('')}</div>`
      : `<div class="city">${T('Погода недоступна', 'No weather')}</div>`);
    load('nxCpu', pc.cpu.load, pc.cpu.temp, join([pc.cpu.freq ? (pc.cpu.freq / 1000).toFixed(1) + ' GHz' : null, watts(pc.cpu.power)]), H.cpu, 97);
    load('nxGpu', g ? g.load : null, g ? g.temp : null, g ? esc(join([(g.name || '').replace(/^NVIDIA |^AMD |^Intel\(R\) /, '').replace(/^GeForce |^Radeon /, '').replace(' Laptop GPU', ''), watts(g.power)])) : T('не знайдено', 'not found', 'nie znaleziono'), H.gpu, 90);
    const mem = (name, p, l) => `<div class="${l}"><p><span>${name}</span><b>${p == null ? '–' : Math.round(p) + '%'}</b></p><div class="bar"><u style="width:${p || 0}%"></u></div></div>`;
    const vp = g && g.vram_total ? g.vram_used / g.vram_total * 100 : null;      // a game fills the video memory: that is no fault
    put('nxMem', mem('RAM', pc.ram.percent, level(pc.ram.percent, 88, 95)) + (vp == null ? '' : mem(T("Відеопам'ять", 'Video memory', 'Pamięć karty'), vp, level(vp, 97, 101))));
    put('nxNet', `<div><p><span>↓</span><b>${speed(pc.net.down)}</b></p></div><div><p><span>↑</span><b>${speed(pc.net.up)}</b></p></div>`);
    curve('nxNetS', H.down, Math.max(64, ...(H.down || []).slice(-60).map(v => v || 0)) * 1.1, '#a371f7');
    // red is for a disk that really runs out of room: 94 % of a big one still leaves a hundred gigabytes
    const all = pc.disks || [], full = d => d.percent >= 90 && d.free < 20 ? 'bad' : d.percent >= 90 && d.free < 50 ? 'warn' : '';
    const max = 4, list = all.length > max ? all.slice().sort((a, b) => !!full(b) - !!full(a)).slice(0, max) : all;
    put('nxDisks', list.map(d => `<div class="d ${full(d)}"><b>${esc(d.name)}</b><div class="bar"><u style="width:${d.percent}%"></u></div><span>${T('вільно', 'free')} <b>${d.free} GB</b></span></div>`).join('') || `<div class="d">${T('Дисків не знайдено', 'No disks found')}</div>`);
  }

  // ---------- pages: control.js gives its #ctl, the screens get their places here ----------
  let secs = null, frame = null, frameT = 0;
  function mount(ctl, on) {
    const q = s => ctl.querySelector(s);
    if (on && !secs) {
      const mk = (c, h) => { const d = document.createElement('div'); d.className = 'dk ' + c; d.innerHTML = h || ''; return d; };
      const S = mk('dkS', `<div class="dkL"><div id="nxPl" class="idle"><div class="art">${svg(P.note)}<img alt=""></div><div class="t"><small></small><h3></h3><p></p><div class="b"><button class="pv">${svg(P.prev)}</button><button class="pp">${svg(P.play)}</button><button class="nt">${svg(P.next)}</button></div></div></div></div>`);
      secs = [S, mk('dkG'), mk('dkE')];
      S.firstChild.appendChild(q('#ctlKeys')); S.appendChild(q('#ctlMix')); secs[1].appendChild(q('#ctlLaunch'));
      secs.slice().reverse().forEach(d => ctl.insertBefore(d, ctl.firstChild));
      q('#ctlRight').style.display = 'none'; ctl.classList.add('deck');
      const pl = q('#nxPl'), img = pl.querySelector('img');
      img.onload = () => img.parentNode.classList.add('has'); img.onerror = () => img.parentNode.classList.remove('has');
      [['pv', 'prev', T('Попередній', 'Previous', 'Poprzedni')], ['pp', 'play_pause', T('Грати або пауза', 'Play or pause', 'Odtwarzaj lub pauza')], ['nt', 'next', T('Наступний', 'Next', 'Następny')]].forEach(([c, a, name]) => {
        const b = pl.querySelector('.' + c); b.setAttribute('aria-label', name); b.onclick = () => mediaCmd(a); });
      pl.querySelector('.art').onclick = () => { if (!demo) location.href = '/panel?tab=media&lang=' + lang; };      // the full player: the place in the song, other sources
      media(null);
    } else if (!on && secs) {
      ctl.classList.remove('deck'); q('#ctlRight').style.display = ''; q('#ctlRight').appendChild(q('#ctlKeys')); q('#ctlRight').appendChild(q('#ctlLaunch'));
      ctl.insertBefore(q('#ctlMix'), q('#ctlRight')); secs.forEach(d => d.remove()); secs = frame = null; ctl.style.width = '';
    }
  }
  function media(m) {
    const pl = $('nxPl'); if (!pl) return;
    const set = (s, t) => { const e = pl.querySelector(s); if (e.textContent !== t) e.textContent = t; }, img = pl.querySelector('img');
    pl.classList.toggle('idle', !m);
    set('small', m ? m.app : T('Музика', 'Music')); set('h3', m ? m.title || T('Без назви', 'Untitled') : T('Нічого не грає', 'Nothing is playing'));
    set('.t p', m ? m.artist || '' : T('Увімкни музику на ПК', 'Play music on the PC', 'Włącz muzykę na PC'));
    const th = m && m.thumb || ''; if (pl.dataset.th !== th) { pl.dataset.th = th; if (th) img.src = '/api/media/thumb/' + th; else { img.removeAttribute('src'); img.parentNode.classList.remove('has'); } }
    if (!m) return;
    pl.querySelector('.pp path').setAttribute('d', m.status === 'playing' ? P.pause : P.play);
    pl.querySelector('.pp').disabled = !m.can.play; pl.querySelector('.pv').disabled = !m.can.prev; pl.querySelector('.nt').disabled = !m.can.next;
  }
  function onPage(n) {
    page = n; mark(); wake(); chrome();
    document.body.style.setProperty('--pg', Math.max(0, n - 1));
    if (!secs) return;
    clearTimeout(frameT);
    if (n === 3) openFrame();
    else if (frame) frameT = setTimeout(() => { if (frame) { frame.remove(); frame = null; } }, 60000);
  }
  function openFrame() {
    if (secs && !frame) {                    // DaVinci and Premiere: the panel's own page, without its tabs
      if (demo) secs[2].innerHTML = '<p>' + T('Тут кнопки DaVinci Resolve і Premiere Pro. Вони працюють із програмою на ПК.', 'The DaVinci Resolve and Premiere Pro buttons are here. They work with the program on the PC.', 'Tu są przyciski DaVinci Resolve i Premiere Pro. Działają z programem na PC.') + '</p>';
      else { frame = document.createElement('iframe'); frame.src = '/panel?embed=1&lang=' + lang; secs[2].appendChild(frame); }
    }
  }
  // in a match or over the Claude face there is nothing of this look on the first page: the usual small buttons come back
  function chrome() { const on = active && (pcShown || page > 0); document.body.classList.toggle('deckOn', on); if (root) root.classList.toggle('on', active && pcShown); }

  window.PDDeck = {
    init(lng, t, isDemo) { lang = lng || 'uk'; if (t) T = t; demo = !!isDemo; },
    show(on, pcOn) {
      pcShown = !!pcOn;
      if (on !== active) {
        if (on && !root) build();
        active = on; if (on) fit(); if (!on) { editing = false; last = {}; }
        if (window.PDControl) PDControl.deck(on);
      }
      chrome();
    },
    /** pos: 0 = the PC screen, 1..3 = the pages after it, 4 = the PC screen again, -1 = the last page (a finger may be between two) */
    slide(pos, anim) { if (pos < 0 || pos > 2) openFrame(); if (root) { root.classList.toggle('anim', !!anim); root.style.transform = pos ? 'translateX(' + ((pos > 3 ? 4 - pos : -Math.min(1, pos)) * 100).toFixed(2) + '%)' : ''; } },
    on: () => active, sound: () => active && page === 1, render, mount, media, onPage,
  };
})();
