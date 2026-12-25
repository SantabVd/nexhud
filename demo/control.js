// The second screen of the dashboard: swipe left for the sound mixer, the microphone, Discord and the launch buttons.
// It slides over the panel, so kill effects, the bomb and Claude's questions still show on top of it.
// Uses dash.js (T, LANG, DEMO, isPro, openLicense, lGet, lTile, lOpenPanel) and pair-ui.js. Sound goes through /api/audio.
(function () {
  const css = `
  body { touch-action:pan-y; }
  #ctl { position:fixed; inset:0; z-index:46; background:#000; transform:translateX(100%); visibility:hidden; display:flex; gap:2.4vmin;
    padding:2.4vmin 2.8vmin 24px; color:var(--text); user-select:none; -webkit-user-select:none; -webkit-tap-highlight-color:transparent; }
  #ctl.show { visibility:visible; }
  #ctl.anim { transition:transform .26s cubic-bezier(.2,.8,.3,1); }
  #ctl svg { display:block; width:1.5em; height:1.5em; flex:none; }
  #ctl button { font:inherit; color:inherit; cursor:pointer; }
  #ctl .pane { background:#0b0f15; border:1px solid var(--line); border-radius:14px; min-height:0; min-width:0; }
  #ctlMix { flex:1.15; display:flex; flex-direction:column; padding:1.2vmin 1.6vmin; }
  #ctlApps { flex:1; min-height:0; overflow-y:auto; scrollbar-width:none; touch-action:pan-y; }
  #ctlApps::-webkit-scrollbar, #ctlGo::-webkit-scrollbar { display:none; }
  #ctl .row { display:grid; grid-template-columns:44px minmax(64px,30%) 1fr 3em; align-items:center; gap:8px; min-height:50px; }
  #ctl .row.main { border-bottom:1px solid var(--line); margin-bottom:4px; min-height:56px; }
  #ctl .row .nm { font-size:clamp(13px,3.5vmin,20px); font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  #ctl .row .nm small { display:block; font-weight:400; font-size:.72em; color:var(--dim); overflow:hidden; text-overflow:ellipsis; }
  #ctl .row .pc { text-align:right; font-size:clamp(13px,3.4vmin,19px); font-variant-numeric:tabular-nums; }
  #ctl .ico { position:relative; width:44px; height:44px; border:0; background:none; padding:0; display:flex; align-items:center; justify-content:center; border-radius:10px; }
  #ctl .ico img { width:30px; height:30px; object-fit:contain; }
  #ctl .ico .x { position:absolute; right:1px; bottom:1px; width:20px; height:20px; border-radius:50%; background:var(--bad); color:#fff; display:none; align-items:center; justify-content:center; }
  #ctl .ico .x svg { width:13px; height:13px; }
  #ctl .row.off .x { display:flex; }
  #ctl .row.off .nm, #ctl .row.off .pc { color:var(--dim); } #ctl .row.off img { opacity:.4; }
  #ctl .row.main.off .ico { color:var(--bad); }
  #ctl input[type=range] { -webkit-appearance:none; appearance:none; width:100%; height:44px; margin:0; background:transparent; pointer-events:none; display:block; }
  #ctl .sl { touch-action:pan-y; cursor:pointer; padding:0 2px; }
  #ctl input[type=range]::-webkit-slider-runnable-track { height:8px; border-radius:99px; background:linear-gradient(90deg, var(--acc) var(--v,0%), #21262d var(--v,0%)); }
  #ctl .row.off input[type=range]::-webkit-slider-runnable-track { background:linear-gradient(90deg, #484f58 var(--v,0%), #21262d var(--v,0%)); }
  #ctl input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:24px; height:24px; border-radius:50%; background:#fff; margin-top:-8px; }
  #ctl input[type=range]::-moz-range-track { height:8px; border-radius:99px; background:#21262d; }
  #ctl input[type=range]::-moz-range-progress { height:8px; border-radius:99px; background:var(--acc); }
  #ctl input[type=range]::-moz-range-thumb { width:24px; height:24px; border:0; border-radius:50%; background:#fff; }
  #ctlRight { flex:1; min-width:0; display:flex; flex-direction:column; gap:2.4vmin; }
  #ctlKeys { display:grid; grid-template-columns:repeat(3,1fr); gap:1.8vmin; flex:none; }
  #ctlKeys button { background:#0b0f15; border:1px solid var(--line); border-radius:14px; min-height:clamp(78px,25vmin,132px); padding:6px 4px; display:flex;
    flex-direction:column; align-items:center; justify-content:center; gap:5px; font-size:clamp(12px,3.1vmin,17px); font-weight:600; line-height:1.15; text-align:center; min-width:0; }
  #ctlKeys button svg { width:clamp(26px,8vmin,42px); height:clamp(26px,8vmin,42px); }
  #ctlKeys button small { font-weight:400; font-size:.82em; color:var(--dim); }
  #ctlKeys button.off { background:#3a1216; border-color:var(--bad); } #ctlKeys button.off svg, #ctlKeys button.off small { color:#ff8a82; }
  #ctlKeys button:disabled { opacity:.42; cursor:default; }
  #ctlKeys button:active:not(:disabled) { transform:scale(.96); }
  #ctlKeys .kw { position:relative; display:grid; min-width:0; }
  #ctlKeys button.kset { position:absolute; top:2px; right:2px; min-height:0; width:34px; height:34px; padding:0; border:0; background:none; color:var(--dim); }
  #ctlKeys button.kset svg { width:20px; height:20px; }
  #ctlDk { position:absolute; inset:0; z-index:2; background:rgba(0,0,0,.92); display:none; align-items:center; justify-content:center; padding:16px; }
  #ctlDk.on { display:flex; }
  #ctlDk .box { background:#0b0f15; border:1px solid var(--line); border-radius:16px; padding:16px 18px; max-width:520px; width:100%; display:flex; flex-direction:column; gap:12px;
    font-size:clamp(14px,3.6vmin,18px); line-height:1.4; }
  #ctlDk h3 { margin:0; font-size:1.15em; } #ctlDk p { margin:0; color:var(--dim); }
  #ctlDk .combo { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
  #ctlDk .combo button, #ctlDk select { background:#161b22; border:1px solid #484f58; border-radius:10px; padding:.5em .9em; font:inherit; color:var(--text); }
  #ctlDk .combo button.on { background:color-mix(in srgb, var(--acc) 35%, #161b22); border-color:var(--acc); }
  #ctlDk .acts { display:flex; flex-wrap:wrap; gap:8px; justify-content:flex-end; }
  #ctlDk .acts button { border-radius:999px; padding:.55em 1.2em; border:1px solid #484f58; background:none; }
  #ctlDk .acts button.main { background:var(--acc); color:#000; border-color:var(--acc); font-weight:700; }
  #ctlLaunch { flex:1; display:flex; flex-direction:column; padding:1.2vmin 1.6vmin; }
  #ctl .head { display:flex; align-items:center; justify-content:space-between; gap:8px; flex:none; }
  #ctl .head button { background:none; border:0; color:var(--acc); padding:8px 4px; font-size:clamp(13px,3vmin,16px); }
  #ctlGo { flex:1; min-height:0; overflow-y:auto; scrollbar-width:none; touch-action:pan-y; display:grid; grid-template-columns:repeat(auto-fill,minmax(68px,1fr)); gap:8px; align-content:start; }
  #ctlGo .lt { width:auto; height:auto; min-width:0; max-width:none; aspect-ratio:auto; min-height:70px; padding:4px 2px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; border-radius:12px; cursor:pointer; }
  #ctlGo .lt .ic { width:40px; height:40px; flex:none; font-size:20px; }
  #ctlGo .lt .nm { font-size:12px; line-height:1.15; text-align:center; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  #ctlGo .lt.hit { background:color-mix(in srgb, var(--acc) 30%, transparent); }
  #ctl .note { color:var(--dim); font-size:clamp(13px,3.2vmin,17px); line-height:1.4; padding:8px 2px; }
  #ctlAsk { position:absolute; inset:0; z-index:2; background:#000; display:none; flex-direction:column; align-items:center; justify-content:center; gap:14px; text-align:center; padding:24px;
    font-size:clamp(15px,4.2vmin,24px); line-height:1.4; }
  #ctlAsk.on { display:flex; }
  #ctlAsk button { background:var(--acc); color:#000; border:0; border-radius:999px; padding:.65em 1.5em; font-weight:700; }
  #ctlToast { position:absolute; left:50%; bottom:30px; transform:translateX(-50%); z-index:3; background:#161b22; border:1px solid #484f58; border-radius:12px; padding:.6em 1em; font-size:15px;
    max-width:88%; text-align:center; opacity:0; pointer-events:none; transition:opacity .25s; }
  #ctlToast.on { opacity:1; }
  #ctlDots { position:fixed; right:42px; bottom:0; z-index:47; display:flex; }
  #ctlDots button { width:26px; height:22px; padding:0; border:0; background:none; display:flex; align-items:center; justify-content:center; cursor:pointer; }
  #ctlDots i { width:7px; height:7px; border-radius:50%; background:#484f58; } #ctlDots button.on i { background:#b1bac4; }
  @media (orientation:portrait) { #ctl { flex-direction:column; } #ctlMix { flex:1.3; } #ctl .row { grid-template-columns:44px 30% 1fr 3em; } }
  html.lite #ctl.anim { transition:none; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const S = d => '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + d + '"/></svg>';
  const SPK = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z';
  const SPK_X = 'M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z';
  const MIC = 'M12 14.5a3.5 3.5 0 0 0 3.5-3.5V5.5a3.5 3.5 0 0 0-7 0V11a3.5 3.5 0 0 0 3.5 3.5zM18 11a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.9V22h2v-3.1A8 8 0 0 0 20 11z';
  const SLASH = '<path d="M4 3 21 20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>';
  const MIC_X = S(MIC).replace('</svg>', SLASH + '</svg>');
  const HEAR = 'M12 3a9 9 0 0 0-9 9v6a3 3 0 0 0 3 3h3v-8H5v-1a7 7 0 0 1 14 0v1h-4v8h3a3 3 0 0 0 3-3v-6a9 9 0 0 0-9-9z';
  const HEAR_X = S(HEAR).replace('</svg>', SLASH + '</svg>');
  const GEAR = 'M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.3 7.3 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.3 7.3 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.3 7.3 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z';

  const ctl = document.createElement('div'); ctl.id = 'ctl'; ctl.setAttribute('aria-hidden', 'true');
  ctl.innerHTML = '<div class="pane" id="ctlMix"><div id="ctlMain"></div><div id="ctlApps"></div></div>'
    + '<div id="ctlRight"><div id="ctlKeys"><button data-k="mic"></button><div class="kw"><button data-k="dmic"></button><button class="kset"></button></div><button data-k="dsnd"></button></div>'
    + '<div class="pane" id="ctlLaunch"><div class="head"><span class="label"></span><button></button></div><div id="ctlGo"></div></div></div>'
    + '<div id="ctlAsk"><span></span><button></button></div><div id="ctlToast"></div>'
    + '<div id="ctlDk"><div class="box"><h3></h3><p class="t1"></p><div class="combo"></div><p class="t2"></p><div class="acts"></div></div></div>';
  document.body.appendChild(ctl);
  const dots = document.createElement('div'); dots.id = 'ctlDots';
  dots.innerHTML = '<button><i></i></button><button><i></i></button>'; document.body.appendChild(dots);
  dots.children[0].setAttribute('aria-label', T('Основний екран', 'Main screen', 'Ekran główny'));
  dots.children[1].setAttribute('aria-label', T('Керування ПК', 'PC controls', 'Sterowanie PC'));
  const q = s => ctl.querySelector(s);
  q('#ctlLaunch .label').textContent = T('Запуск', 'Launch');
  q('#ctlLaunch .head button').textContent = T('Змінити', 'Edit');
  q('#ctlLaunch .head button').onclick = () => { if (!DEMO) lOpenPanel(); };
  // taps here belong to this screen (the dashboard goes full screen on a tap)
  ctl.addEventListener('click', ev => ev.stopPropagation()); dots.addEventListener('click', ev => ev.stopPropagation());

  let toastT = 0;
  function toast(text) { const t = q('#ctlToast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} };

  // ---------- pages and the swipe ----------
  let page = 0, drag = null, noClick = 0;
  // The Deck look (deck.js) has more pages: 1 sound, 2 launch, 3 editing. There #ctl is a strip of them next to the navigation.
  let deck = false;
  const width = () => deck ? innerWidth - ctl.offsetLeft : innerWidth;
  // The pages go round: after the last one comes the first. -1..0 is the way from the first page back to the last one, 3..4 from the last to the first.
  let at = 0;
  function strip(pos, anim) {                     // pos: the page on screen, may be between two while a finger moves it
    at = pos;
    ctl.classList.toggle('anim', !!anim); ctl.classList.add('show'); ctl.style.width = width() * 3 + 'px';
    ctl.style.transform = 'translateX(' + ((1 - (pos < 0 ? pos + 4 : pos)) * width()).toFixed(1) + 'px)'; PDDeck.slide(pos, anim);
  }
  function place(x, anim) {                       // x: 1 = off the right edge, 0 = in place
    ctl.classList.toggle('anim', !!anim); ctl.classList.add('show'); ctl.style.transform = 'translateX(' + (x * 100).toFixed(2) + '%)';
  }
  let hideT = 0;
  function go(n, quick) {
    const to = deck ? Math.max(-1, Math.min(4, n)) : Math.max(0, Math.min(1, n)), from = page;
    n = deck ? (to + 4) % 4 : to; page = n; clearTimeout(hideT);
    if (deck) {
      PDDeck.onPage(n); ask('');
      if (quick) strip(n);
      else {                                      // both screens have to start on the right side, or one of them flies across
        if (Math.abs(at - from) > 1) at = from;   // the last turn round was not finished
        const e = 1e-4; strip(at === from ? at + Math.sign(to - at) * e : at); void ctl.offsetWidth;
        strip(to === 0 && at < 0 ? -e : to === 3 && at > 3 ? 3 + e : to, true);
      }
    } else place(n ? 0 : 1, !quick);
    if (deck || !n) hideT = setTimeout(() => { if (deck) strip(n); if (!n) ctl.classList.remove('show'); }, quick ? 0 : 300);
    ctl.setAttribute('aria-hidden', n ? 'false' : 'true');
    [...dots.children].forEach((b, i) => b.classList.toggle('on', i === n));
    try { sessionStorage.setItem('dashPage', n); } catch (e) {}
    if (n) { load(); loadLaunch(); }
  }
  [...dots.children].forEach((b, i) => { b.onclick = () => go(i); });
  function sideways(el) {                         // this finger moves something else: a slider, a dialog, a row that scrolls sideways
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.matches('input, .sl, textarea, select, #modes, #cardsEd, #pdPair, #pdPerm, #updBar, #ctlDots, #ctlDk')) return true;
      if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    }
    return false;
  }
  addEventListener('pointerdown', ev => {
    drag = ev.isPrimary && ev.button === 0 && !sideways(ev.target) && !document.querySelector('#modes.on, #cardsEd.on') ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp, on: false } : null;
  }, true);
  addEventListener('pointermove', ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      drag.on = true; clearTimeout(hideT);
    }
    drag.dx = dx; follow(dx);
  }, true);
  function follow(dx) {
    clearTimeout(hideT);
    if (deck) strip(Math.min(page + 1, Math.max(page - 1, page - dx / width()))); else place(Math.min(1, Math.max(0, (page ? 0 : 1) + dx / innerWidth)));
  }
  function drop(dx, ms, ok) {                     // the finger let go: on to the next page, or back in place
    const far = Math.abs(dx) > innerWidth * .28 || (Math.abs(dx) > 40 && Math.abs(dx) / Math.max(1, ms) > .45);
    go(ok && far ? page + (dx < 0 ? 1 : -1) : page);
  }
  function up(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; drag = null; if (!d.on) return;
    noClick = performance.now() + 350;
    drop(d.dx, ev.timeStamp - d.t, ev.type === 'pointerup');
  }
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('click', ev => { if (performance.now() < noClick) { noClick = 0; ev.stopPropagation(); ev.preventDefault(); } }, true);   // the end of a swipe is not a tap
  addEventListener('keydown', ev => { if (ev.target.matches('input, textarea, select') || document.querySelector('#modes.on, #cardsEd.on')) return;
    if (ev.key === 'ArrowRight') go(page + 1); else if (ev.key === 'ArrowLeft') go(page - 1); });

  // ---------- sound ----------
  const demo = { ok: true, master: { ok: true, level: 62, mute: false, device: 'Headphones' }, mic: { ok: true, mute: false }, discord: { call: true, key: 'ctrl+shift+f9', mute: false },
    apps: [['cs', 'Counter-Strike 2', 70], ['dc', 'Discord', 85], ['sp', 'Spotify', 40], ['system', '', 30]].map(([id, name, level]) => ({ id, name, level, mute: false, playing: true, discord: id === 'dc' })) };
  let d = null, busy = false, gen = 0, hold = 0;
  const rows = {}, icons = {};
  const iconOf = id => icons[id] || (icons[id] = lGet('/api/audio/icon/' + id).then(r => r.ok ? r.blob() : null).then(b => b && URL.createObjectURL(b)).catch(() => null));

  function send(body) {
    hold = performance.now() + 700; gen++;        // answers that are already on the way are older than this touch
    if (DEMO) return;
    PDPair.post('/api/audio', body).then(j => {
      if (j && j.ok) return;
      hold = 0; toast(j && j.error === 'gone' ? T('Ця програма вже не має звуку на ПК', 'That program has no sound on the PC any more', 'Ten program nie ma już dźwięku na PC') : T('Не вдалося змінити звук на ПК', 'Could not change the sound on the PC', 'Nie udało się zmienić dźwięku na PC'));
      load();
    });
  }
  function makeRow(id, main) {
    const r = document.createElement('div'); r.className = 'row' + (main ? ' main' : '');
    r.innerHTML = '<button class="ico"></button><div class="nm"></div><div class="sl"><input type="range" min="0" max="100" step="1"></div><div class="pc"></div>';
    const o = { r, ico: r.children[0], nm: r.children[1], sl: r.querySelector('input'), pc: r.children[3], a: null, t: 0, last: 0 };
    const target = extra => Object.assign(main ? { target: 'master' } : { target: 'app', id }, extra);
    o.ico.onclick = () => { buzz(); o.a.mute = !o.a.mute; draw(o); keys(); send(target({ mute: o.a.mute })); };
    const push = () => { clearTimeout(o.t); o.last = performance.now(); send(target(o.unmute ? { level: o.a.level, mute: false } : { level: o.a.level })); o.unmute = false; };
    o.sl.oninput = () => {                        // while the finger moves: at most every 90 ms, and always the last place
      hold = performance.now() + 700; o.a.level = +o.sl.value;
      if (o.a.mute) { o.a.mute = false; o.unmute = true; }
      draw(o); keys(); clearTimeout(o.t);
      const left = 90 - (performance.now() - o.last); if (left <= 0) push(); else o.t = setTimeout(push, left);
    };
    // Not the browser's own slider: that one jumps to the finger even when the finger only scrolls the list.
    // Here the knob moves with the finger once it goes sideways, from where it was; a tap puts it under the finger.
    const box = r.querySelector('.sl'); let g = null;
    const set = v => { v = Math.round(Math.min(100, Math.max(0, v))); if (v !== +o.sl.value) { o.sl.value = v; o.sl.oninput(); } };
    const width = () => Math.max(1, box.clientWidth - 28);
    box.onpointerdown = ev => { if (ev.button === 0 && ev.isPrimary) g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, v: o.a.level, on: false }; };
    box.onpointermove = ev => {
      if (!g || ev.pointerId !== g.id) return;
      const dx = ev.clientX - g.x;
      if (!g.on) {
        if (Math.abs(ev.clientY - g.y) > 10 && Math.abs(ev.clientY - g.y) > Math.abs(dx)) { g = null; return; }
        if (Math.abs(dx) < 6) return;
        g.on = true; g.x = ev.clientX; try { box.setPointerCapture(ev.pointerId); } catch (e) {} return;
      }
      hold = performance.now() + 700; set(g.v + dx / width() * 100);
    };
    box.onpointerup = ev => { if (g && ev.pointerId === g.id && !g.on) set((ev.clientX - box.getBoundingClientRect().left - 14) / width() * 100); g = null; };
    box.onpointercancel = () => { g = null; };
    if (!main) {
      o.ico.innerHTML = '<span class="pic"></span><span class="x">' + S(SPK_X) + '</span>';
      const pic = o.ico.firstChild; pic.innerHTML = S(SPK);
      if (id !== 'system' && !DEMO) iconOf(id).then(u => { if (u) { pic.innerHTML = '<img alt="" draggable="false">'; pic.firstChild.src = u; } });
    }
    return o;
  }
  function draw(o) {
    const a = o.a, name = a.id === 'system' ? T('Звуки Windows', 'Windows sounds', 'Dźwięki Windows') : a.name;
    o.r.classList.toggle('off', a.mute);
    o.sl.value = a.level; o.sl.style.setProperty('--v', a.level + '%'); o.pc.textContent = a.level + '%';
    if (a.main) { o.ico.innerHTML = S(a.mute ? SPK_X : SPK); o.nm.innerHTML = '<span></span><small></small>'; o.nm.firstChild.textContent = T('Гучність ПК', 'PC volume', 'Głośność PC'); o.nm.lastChild.textContent = a.device; }
    else o.nm.textContent = name;
    o.sl.setAttribute('aria-label', a.main ? T('Гучність ПК', 'PC volume', 'Głośność PC') : name);
    o.ico.setAttribute('aria-label', T('Вимкнути або ввімкнути звук: ', 'Mute or unmute: ', 'Wycisz lub włącz: ') + (a.main ? T('ПК', 'PC', 'PC') : name));
  }
  const discord = () => (d && d.apps || []).find(a => a.discord);
  function key(k, off, icon, name, sub, dis) {
    const b = q('[data-k=' + k + ']'); b.className = off ? 'off' : ''; b.disabled = !!dis; b.setAttribute('aria-pressed', off ? 'true' : 'false');
    b.innerHTML = icon + '<span></span><small></small>'; b.children[1].textContent = name; b.children[2].textContent = sub;
  }
  function keys() {
    if (!d) return;
    const on = T('увімкнено', 'on', 'włączony'), off = T('вимкнено', 'muted', 'wyciszony'), dc = discord();
    key('mic', d.mic.mute, d.mic.mute ? MIC_X : S(MIC), T('Мікрофон', 'Microphone', 'Mikrofon'), !d.mic.ok ? T('немає', 'none', 'brak') : d.mic.mute ? off : on, !d.mic.ok);
    // Discord switches its own microphone (its shortcut is pressed); the PC reads Discord's state when its window is open (null: unknown)
    const dm = d.discord.mute === true;
    key('dmic', dm, dm ? MIC_X : S(MIC), T('Мікрофон Discord', 'Discord mic', 'Mikrofon Discord'), dm ? off : nice(dkey()), false);
    key('dsnd', !!(dc && dc.mute), dc && dc.mute ? HEAR_X : S(HEAR), T('Звук Discord', 'Discord sound', 'Dźwięk Discord'), !dc ? T('немає звуку', 'no sound', 'brak dźwięku') : dc.mute ? off : on, !dc);
  }
  q('[data-k=mic]').onclick = () => { buzz(); d.mic.mute = !d.mic.mute; keys(); send({ target: 'mic', mute: d.mic.mute }); };
  q('[data-k=dmic]').onclick = () => {
    buzz(); hold = performance.now() + 700;
    const known = typeof d.discord.mute === 'boolean';
    if (known) { d.discord.mute = !d.discord.mute; keys(); }           // shown at once; the next look at the PC confirms it
    if (DEMO) return;
    PDPair.post('/api/audio', { target: 'discord_mic' }).then(j => {
      if (!(j && j.ok)) { toast(T('Не вдалося натиснути клавішу на ПК', 'Could not press the key on the PC', 'Nie udało się nacisnąć klawisza na PC')); hold = 0; load(); return; }
      if (!known) toast(T('Натиснуто ', 'Pressed ', 'Naciśnięto ') + nice(dkey()) + T(' — Discord перемкнув мікрофон', ' — Discord switched the mic', ' — Discord przełączył mikrofon'));
      setTimeout(() => { hold = 0; load(); }, 900);
    });
  };
  // ---------- Discord's shortcut: has to match Discord → Settings → Keybinds → "Toggle Mute" ----------
  const dkey = () => (d && d.discord && d.discord.key) || 'ctrl+shift+f9';
  const nice = k => k.split('+').map(p => p.length === 1 ? p.toUpperCase() : p === 'ctrl' ? 'Ctrl' : p === 'shift' ? 'Shift' : p === 'alt' ? 'Alt' : p.toUpperCase()).join('+');
  const KEYLIST = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('').concat(Array.from({ length: 12 }, (_, i) => 'f' + (i + 1)));
  q('#ctlKeys .kset').innerHTML = S(GEAR);
  q('#ctlKeys .kset').setAttribute('aria-label', T('Клавіша мікрофона Discord', 'Discord mic shortcut', 'Skrót mikrofonu Discord'));
  q('#ctlKeys .kset').onclick = () => {
    buzz();
    const box = q('#ctlDk'), parts = dkey().split('+'), mods = new Set(parts.slice(0, -1));
    box.querySelector('h3').textContent = T('Клавіша мікрофона Discord', 'Discord mic shortcut', 'Skrót mikrofonu Discord');
    box.querySelector('.t1').textContent = T('Один раз додай її в Discord: Налаштування → Система → Власні гарячі клавіші → «Додати гарячу клавішу», дія «Вимкнути/увімкнути мікрофон», і натисни там ту саму комбінацію. Поки ця сторінка Discord відкрита, гарячі клавіші не працюють, тож закрий її.',
      'Add it in Discord once: Settings → System → Custom Keybinds → "Add a Keybind", action "Toggle Mute", and press the same combination there. Keybinds don\'t work while that Discord page is open, so close it.',
      'Dodaj go raz w Discord: Ustawienia → System → Własne skróty klawiszowe → „Dodaj skrót”, akcja „Wycisz/włącz mikrofon”, i naciśnij tam tę samą kombinację. Gdy ta strona Discord jest otwarta, skróty nie działają, więc ją zamknij.');
    box.querySelector('.t2').textContent = T('«Перевірити» натискає її один раз: значок мікрофона в Discord має змінитися. Натисни ще раз, щоб повернути.',
      '"Test" presses it once: the mic icon in Discord should change. Press it again to switch back.',
      '„Sprawdź” naciska go raz: ikona mikrofonu w Discord powinna się zmienić. Naciśnij jeszcze raz, by przywrócić.');
    const combo = box.querySelector('.combo'); combo.innerHTML = '';
    ['ctrl', 'shift', 'alt'].forEach(m => {
      const b = document.createElement('button'); b.textContent = nice(m); b.dataset.m = m; b.classList.toggle('on', mods.has(m));
      b.setAttribute('aria-pressed', mods.has(m) ? 'true' : 'false');
      b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
      combo.appendChild(b); combo.appendChild(document.createTextNode('+'));
    });
    const sel = document.createElement('select'); sel.setAttribute('aria-label', T('Клавіша', 'Key', 'Klawisz'));
    KEYLIST.forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = nice(k); sel.appendChild(o); });
    sel.value = KEYLIST.includes(parts[parts.length - 1]) ? parts[parts.length - 1] : 'f9'; combo.appendChild(sel);
    const chosen = () => [...combo.querySelectorAll('button.on')].map(b => b.dataset.m).concat(sel.value).join('+');
    const acts = box.querySelector('.acts'); acts.innerHTML = '';
    const btn = (text, cls, fn) => { const b = document.createElement('button'); b.textContent = text; if (cls) b.className = cls; b.onclick = fn; acts.appendChild(b); return b; };
    const close = () => box.classList.remove('on');
    btn(T('Скасувати', 'Cancel', 'Anuluj'), '', close);
    btn(T('Стандартна', 'Standard', 'Standardowy'), '', () => { combo.querySelectorAll('button').forEach(b => { const on = b.dataset.m !== 'alt'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); sel.value = 'f9'; });
    btn(T('Перевірити', 'Test', 'Sprawdź'), '', () => {
      buzz(); if (DEMO) return;
      PDPair.post('/api/audio/discord_key', { keys: chosen(), test: true }).then(j => toast(j && j.ok
        ? T('Натиснуто ', 'Pressed ', 'Naciśnięto ') + nice(chosen()) : T('Не вдалося натиснути клавішу на ПК', 'Could not press the key on the PC', 'Nie udało się nacisnąć klawisza na PC')));
    });
    btn(T('Зберегти', 'Save', 'Zapisz'), 'main', () => {
      buzz(); const k = chosen();
      if (DEMO) { d.discord.key = k; keys(); close(); return; }
      PDPair.post('/api/audio/discord_key', { keys: k }).then(j => {
        if (j && j.ok) { d.discord.key = j.keys; keys(); close(); toast(T('Збережено: ', 'Saved: ', 'Zapisano: ') + nice(j.keys)); }
        else toast(T('Не вдалося зберегти на ПК', 'Could not save on the PC', 'Nie udało się zapisać na PC'));
      });
    });
    box.classList.add('on');
  };
  q('[data-k=dsnd]').onclick = () => { const a = discord(); if (!a) return; buzz(); a.mute = !a.mute; keys(); if (rows[a.id]) draw(rows[a.id]); send({ target: 'app', id: a.id, mute: a.mute }); };

  function render() {
    const main = d.master && d.master.ok ? [Object.assign(d.master, { id: ':main', main: true })] : [];
    const list = main.concat(d.apps || []), ids = new Set(list.map(a => a.id));
    for (const id in rows) if (!ids.has(id)) { rows[id].r.remove(); delete rows[id]; }
    list.forEach(a => {
      const o = rows[a.id] || (rows[a.id] = makeRow(a.id, a.main)); o.a = a; draw(o);
    });
    if (rows[':main']) q('#ctlMain').appendChild(rows[':main'].r);
    const box = q('#ctlApps'); (d.apps || []).forEach((a, i) => { if (box.children[i] !== rows[a.id].r) box.insertBefore(rows[a.id].r, box.children[i] || null); });
    let n = q('.note.none');
    if (!(d.apps || []).length) { if (!n) { n = document.createElement('div'); n.className = 'note none'; box.appendChild(n); } n.textContent = T('Зараз жодна програма не грає звук', 'No program is playing sound now', 'Żaden program nie odtwarza teraz dźwięku'); }
    else if (n) n.remove();
    keys();
  }
  function ask(text, label, fn) {
    const a = q('#ctlAsk'); a.classList.toggle('on', !!text); if (!text) return;
    a.firstChild.textContent = text; a.lastChild.textContent = label; a.lastChild.onclick = fn;
  }
  const askPair = () => ask(T('Щоб керувати ПК, під\'єднай цей телефон до нього', 'Pair this phone to control the PC', 'Połącz ten telefon, aby sterować PC'), T('Під\'єднати', 'Pair'), () => PDPair.open());
  async function load() {
    if (deck && page !== 1) return;
    if (DEMO) { if (!d) { d = demo; render(); } return; }
    if (busy || !page || document.hidden || performance.now() < hold) return;
    busy = true; const g = gen;
    try {
      const r = await lGet('/api/audio');
      if (r.status === 401) askPair();
      else if (r.status === 402) ask(T('Екран керування ПК працює з NexHUD Pro', 'The PC control screen works with NexHUD Pro', 'Ekran sterowania PC działa z NexHUD Pro'), 'NexHUD Pro', () => openLicense());
      else {
        const j = await r.json(); ask('');
        if (g === gen && performance.now() >= hold) {
          if (j.ok) { d = j; render(); }
          else if (!d) q('#ctlApps').innerHTML = '<div class="note"></div>', q('#ctlApps .note').textContent = T('Звук на ПК недоступний', 'Sound is not available on the PC', 'Dźwięk na PC jest niedostępny');
        }
      }
    } catch (e) {}
    busy = false;
  }
  setInterval(load, 1000);

  // ---------- launch buttons (the same list as in the panel's Launch tab; they are edited there) ----------
  let goKey = '';
  async function loadLaunch() {
    if (!page || document.hidden || (deck && page !== 2)) return;
    let list = null;
    if (DEMO) list = L_DEMO; else try { const r = await lGet('/api/launch'); if (deck && page === 2) { if (r.status === 401) askPair(); else ask(''); } if (r.ok) list = (await r.json()).buttons || []; } catch (e) {}
    if (!list) return;
    const k = JSON.stringify(list); if (k === goKey) return; goKey = k;
    const box = q('#ctlGo'); box.innerHTML = '';
    list.forEach((b, i) => { const t = lTile(b); t.onclick = () => run(i, b, t); box.appendChild(t); });
    const add = document.createElement('div'); add.className = 'lt add'; add.innerHTML = '<div class="ic">' + L_SVG_PLUS + '</div><div class="nm"></div>';
    add.lastChild.textContent = T('Додати', 'Add'); add.onclick = () => { if (!DEMO) lOpenPanel(); }; box.appendChild(add);
  }
  async function run(i, b, el) {
    el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 220); buzz();
    const j = DEMO ? { ok: true } : await PDPair.post('/api/launch/run', { i });
    if (j && j.ok) toast(T('Відкриваю на ПК: ', 'Opening on the PC: ') + b.name);
    else toast(j && j.error === 'missing' ? T('«' + b.name + '» більше немає на ПК', '"' + b.name + '" is no longer on the PC', '„' + b.name + '” nie ma już na PC') : T('Не вдалося відкрити ', 'Could not open ') + b.name);
  }
  setInterval(loadLaunch, 10000);
  setInterval(() => { if (deck && page === 2 && q('#ctlAsk').classList.contains('on') && PDPair.token()) loadLaunch(); }, 1500);   // just paired
  document.addEventListener('visibilitychange', () => { load(); loadLaunch(); });

  let saved = 0; try { saved = +sessionStorage.getItem('dashPage') || 0; } catch (e) {}
  const first = saved === 1 ? 1 : 0;      // back from the panel: the same screen
  go(first, true);
  function setDeck(on) {
    if (on === deck) return;
    const to = on ? Math.max(page, saved) : Math.min(page, 1); saved = 0;
    if (!on) { ask(''); PDDeck.slide(0); PDDeck.onPage(0); }
    deck = on; PDDeck.mount(ctl, on); go(to, true);
  }
  window.PDControl = { follow, drop, go, page: () => page, deck: setDeck, refit: () => { if (deck) strip(page); } };
  if (window.PDDeck && PDDeck.on()) setDeck(true);
})();
