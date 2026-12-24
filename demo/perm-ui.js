/* Claude Code asks for permission: a card with "Allow" / "Deny" on the phone, and a red light runs along the edge
 * of the screen until it is answered, so it is noticed from the corner of the eye.
 *   PDPerm.update(perm)   perm from /api/face or /api/state (null hides the card)
 * A little face (an iframe of /face?card) waves on the card, "hey, I'm here!"; it exists only while the card is up.
 * Answers go through PDPair.post (pair-ui.js), so only a paired phone (or the PC) can answer;
 * an unpaired phone gets the pairing dialog first. Claude Code asks at the PC at the same time: the first answer wins.
 * The card says "sent", not "allowed": if Claude doesn't take the answer, the server sends the same ask with perm.pc.
 * perm.pc = only the PC can answer now: the card says so, without buttons (a tap hides it and the red light). */
(function () {
  const T = (uk, e, p) => window.PDLang ? PDLang.pick(PDLang.current(), uk, e, p) : ((document.documentElement.lang || '').startsWith('en') ? e : uk);   // the page sets lang later
  const css = `
  /* the edge: only opacity and transform move, so it is cheap on weak phones */
  #pdEdge { position:fixed; top:0; left:0; right:0; bottom:0; z-index:59; pointer-events:none; overflow:hidden; opacity:0; visibility:hidden; transition:opacity .3s, visibility 0s .3s; }
  #pdEdge.on { opacity:1; visibility:visible; transition:opacity .3s; }
  #pdEdge .g { position:absolute; top:0; left:0; right:0; bottom:0; opacity:.3;
    box-shadow:inset 0 0 0 4px #ff2b2b, inset 0 0 26px 4px rgba(255,40,40,.95), inset 0 0 110px 18px rgba(255,0,0,.6); }
  #pdEdge.on .g { animation:pdEdgePulse 1.3s ease-in-out infinite; }
  #pdEdge s { position:absolute; overflow:hidden; }
  #pdEdge .t, #pdEdge .b { left:0; right:0; height:7px; }
  #pdEdge .l, #pdEdge .r { top:0; bottom:0; width:7px; }
  #pdEdge .t { top:0; } #pdEdge .b { bottom:0; } #pdEdge .l { left:0; } #pdEdge .r { right:0; }
  #pdEdge s::before { content:''; position:absolute; top:0; left:0; width:100%; height:100%; opacity:0; }
  #pdEdge .t::before { background:linear-gradient(90deg, transparent 35%, #ff3030 75%, #fff 100%); }
  #pdEdge .r::before { background:linear-gradient(180deg, transparent 35%, #ff3030 75%, #fff 100%); }
  #pdEdge .b::before { background:linear-gradient(270deg, transparent 35%, #ff3030 75%, #fff 100%); }
  #pdEdge .l::before { background:linear-gradient(0deg, transparent 35%, #ff3030 75%, #fff 100%); }
  #pdEdge.on .t::before { animation:pdRunR 2s linear infinite; }
  #pdEdge.on .r::before { animation:pdRunD 2s linear .5s infinite; }
  #pdEdge.on .b::before { animation:pdRunL 2s linear infinite; }      /* two lights, on opposite sides */
  #pdEdge.on .l::before { animation:pdRunU 2s linear .5s infinite; }
  #pdEdge.lite s { display:none; }
  @keyframes pdEdgePulse { 0%, 100% { opacity:.3; } 50% { opacity:1; } }
  @keyframes pdRunR { 0% { opacity:1; transform:translateX(-100%); } 50% { opacity:1; transform:translateX(100%); } 50.1%, 100% { opacity:0; transform:translateX(100%); } }
  @keyframes pdRunD { 0% { opacity:1; transform:translateY(-100%); } 50% { opacity:1; transform:translateY(100%); } 50.1%, 100% { opacity:0; transform:translateY(100%); } }
  @keyframes pdRunL { 0% { opacity:1; transform:translateX(100%); } 50% { opacity:1; transform:translateX(-100%); } 50.1%, 100% { opacity:0; transform:translateX(-100%); } }
  @keyframes pdRunU { 0% { opacity:1; transform:translateY(100%); } 50% { opacity:1; transform:translateY(-100%); } 50.1%, 100% { opacity:0; transform:translateY(-100%); } }

  #pdPerm { position:fixed; left:50%; bottom:calc(20px + env(safe-area-inset-bottom, 0px)); z-index:60; box-sizing:border-box;
    width:min(640px, calc(100% - 36px)); max-height:calc(100% - 36px); display:flex; flex-direction:column;
    transform:translate(-50%, 130%); opacity:0; visibility:hidden; pointer-events:none;
    transition:transform .4s cubic-bezier(.2,1.2,.4,1), opacity .25s, visibility 0s .4s;
    background:#14161c; border:1px solid #4a2529; border-radius:24px; padding:20px; color:#f2f4f8;
    font:500 16px/1.4 system-ui, "Segoe UI", Roboto, sans-serif; box-shadow:0 18px 60px rgba(0,0,0,.75); }
  body.pdPermOn #mood { opacity:0; }
  /* upright: the face stands on the card; on the face page (.onface) the big face does the waving */
  #pdPerm .pface { position:absolute; left:50%; bottom:100%; width:240px; height:240px; margin:0 0 -34px -120px; pointer-events:none;
    background:radial-gradient(closest-side, rgba(5,6,10,.92) 55%, rgba(5,6,10,0)); }
  #pdPerm .pface iframe { display:block; width:100%; height:100%; border:0; background:transparent; }
  #pdPerm.onface .pface { display:none; }
  @media not all and (orientation:landscape) and (max-height:560px) { #pdPerm:not(.onface) { max-height:calc(100% - 236px); } }
  #pdPerm.on { transform:translate(-50%, 0); opacity:1; visibility:visible; pointer-events:auto; transition:transform .4s cubic-bezier(.2,1.2,.4,1), opacity .25s; }
  #pdPerm .ph { display:flex; align-items:center; color:#ff8d8d; font-weight:600; font-size:15px; }
  #pdPerm .ph i { flex:none; width:11px; height:11px; margin-right:10px; border-radius:50%; background:#ff3b3b; animation:pdPermBlink 1.3s ease-in-out infinite; }
  #pdPerm .ph span { white-space:nowrap; }
  #pdPerm .ph small { margin-left:auto; padding-left:14px; color:#969eac; font-weight:500; font-size:14px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  #pdPerm .pt { margin:8px 0 10px; font-weight:750; font-size:24px; line-height:1.2; letter-spacing:-.01em; overflow-wrap:anywhere; }
  #pdPerm pre { margin:0; flex:0 1 auto; min-height:44px; max-height:8.6em; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere;
    background:#0a0b0f; border-radius:12px; padding:11px 13px; font:14px/1.45 Consolas, "Roboto Mono", "Courier New", monospace; color:#dfe4ee; }
  #pdPerm pre:empty { display:none; }
  #pdPerm.ask pre { font:500 17px/1.4 system-ui, "Segoe UI", Roboto, sans-serif; }
  #pdPerm .pb { flex:none; display:flex; margin-top:16px; }
  #pdPerm button { flex:1; min-width:0; min-height:64px; border:0; border-radius:16px; padding:10px; font:700 20px/1.15 system-ui, "Segoe UI", Roboto, sans-serif; cursor:pointer; -webkit-tap-highlight-color:transparent; }
  #pdPerm button:active { transform:scale(.97); }
  #pdPerm .no { background:#2a2d36; color:#ffb3b3; margin-right:12px; }
  #pdPerm .yes { flex:1.6; background:#35d07f; color:#04210f; }
  #pdPerm button:disabled { opacity:.45; }
  #pdPerm .pf { flex:none; margin-top:12px; font-size:14px; color:#969eac; text-align:center; }
  #pdPerm .bar { flex:none; height:4px; border-radius:4px; background:#2a2d36; margin-top:14px; overflow:hidden; }
  #pdPerm .bar b { display:block; height:100%; background:#ff5a5a; transition:width 1s linear; }
  #pdPerm .ok { display:none; text-align:center; font-weight:750; font-size:24px; padding:22px 0 14px; }
  #pdPerm.done .ok { display:block; }
  #pdPerm.done .pb, #pdPerm.done .bar, #pdPerm.done .pf, #pdPerm.done pre { display:none; }
  #pdPerm.pc .pb, #pdPerm.pc .bar, #pdPerm.ask .pt { display:none; }   /* only the PC can answer: no buttons */
  #pdPerm.ask pre { margin-top:12px; }
  /* a phone on its side: the text on the left, big buttons under the right thumb */
  @media (orientation:landscape) and (max-height:560px) {
    #pdPerm { width:min(900px, calc(100% - 44px)); display:grid; grid-template-columns:auto minmax(0,1fr) auto; grid-template-rows:auto auto minmax(0,auto) auto auto; column-gap:22px; }
    #pdPerm > * { grid-column:2; }
    #pdPerm .pface, #pdPerm.onface .pface { display:block; position:static; grid-column:1; grid-row:1 / 6; align-self:center; width:clamp(110px, 21vw, 196px); height:clamp(110px, 21vw, 196px); margin:-14px -8px -14px -14px; background:none; }
    body.pdPermOn #stage { opacity:0; }          /* the face page: the card covers the big face, the little one is on it */
    #pdPerm .pb { grid-column:3; grid-row:1 / 6; width:clamp(150px, 25vw, 230px); margin:0; flex-direction:column-reverse; }
    #pdPerm .no { flex:1; margin:12px 0 0; }
    #pdPerm.pc .ph, #pdPerm.pc .pt, #pdPerm.pc pre, #pdPerm.pc .pf, #pdPerm.done .ph, #pdPerm.done .pt, #pdPerm.done .ok { grid-column:2 / 4; }
    #pdPerm .pf { text-align:left; margin-top:8px; }
    #pdPerm pre { max-height:6em; }
    #pdPerm .pt { font-size:22px; margin:6px 0 8px; }
  }
  @keyframes pdPermBlink { 50% { opacity:.25; } }
  @media (prefers-reduced-motion:reduce) { #pdEdge .g { opacity:.9; } #pdEdge.on .g, #pdPerm .ph i { animation:none; } #pdEdge s { display:none; } }`;
  const GUARD = 600;       // ms: a finger already on its way to the dashboard must not answer a card that has just appeared
  let box = null, edge = null, mini = null, cur = null, answered = null, closed = null, total = 60, shownAt = 0;

  /* what Claude wants to do, in words; an unknown tool keeps its own name */
  function toolName(t) {
    const n = {
      Bash: ['Виконати команду', 'Run a command', 'Uruchomić polecenie'], PowerShell: ['Виконати команду', 'Run a command', 'Uruchomić polecenie'],
      Write: ['Записати файл', 'Write a file', 'Zapisać plik'], Edit: ['Змінити файл', 'Change a file', 'Zmienić plik'],
      MultiEdit: ['Змінити файл', 'Change a file', 'Zmienić plik'], NotebookEdit: ['Змінити файл', 'Change a file', 'Zmienić plik'],
      Read: ['Прочитати файл', 'Read a file', 'Odczytać plik'], WebFetch: ['Відкрити сторінку', 'Open a web page', 'Otworzyć stronę'],
      WebSearch: ['Шукати в інтернеті', 'Search the web', 'Szukać w internecie'], ExitPlanMode: ['Схвалити план', 'Approve the plan', 'Zatwierdzić plan'],
      'mcp__computer-use__request_access': ['Доступ до програм на ПК', 'Access to apps on the PC', 'Dostęp do programów na PC'],
      'mcp__computer-use__request_full_control': ['Повний контроль екрана', 'Full control of the screen', 'Pełna kontrola ekranu'],
      'mcp__Claude_Browser__request_access': ['Доступ до сайту', 'Access to a website', 'Dostęp do strony'],
    }[t];
    if (n) return T(n[0], n[1], n[2]);
    const m = /^mcp__(.+?)__(.+)$/.exec(t || '');
    if (!m) return t || '';
    const tool = m[2].replace(/_/g, ' ');
    return /^[0-9a-f-]{30,}$/i.test(m[1]) ? tool : m[1].replace(/_/g, ' ') + ': ' + tool;     // some connectors are only a long id
  }

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    edge = document.createElement('div'); edge.id = 'pdEdge';
    edge.innerHTML = '<div class="g"></div><s class="t"></s><s class="r"></s><s class="b"></s><s class="l"></s>';
    if (window.PD_LITE) edge.className = 'lite';
    box = document.createElement('div'); box.id = 'pdPerm';
    if (window.setFace) box.className = 'onface';
    box.innerHTML = '<div class="pface"></div><div class="ph"><i></i><span></span><small></small></div><div class="pt"></div><pre></pre>'
      + '<div class="pb"><button class="no"></button><button class="yes"></button></div>'
      + '<div class="ok"></div><div class="bar"><b></b></div><div class="pf"></div>';
    box.querySelector('.no').textContent = T('Відхилити', 'Deny');
    box.querySelector('.yes').textContent = T('Дозволити', 'Allow');
    box.querySelector('.no').onclick = () => answer('deny');
    box.querySelector('.yes').onclick = () => answer('allow');
    box.onclick = () => { if (cur && cur.pc && Date.now() - shownAt > GUARD) { closed = cur.id; hide(); } };   // "waits at the PC" can be tapped away
    document.body.appendChild(edge); document.body.appendChild(box);
    box.offsetWidth;                         // the first card slides in too
  }

  function miniFace(on) {
    if (on && !mini) {
      mini = document.createElement('iframe');
      mini.tabIndex = -1; mini.setAttribute('aria-hidden', 'true');
      mini.src = '/face?card&kiosk&noperm&state=asking';
      box.querySelector('.pface').appendChild(mini);
    } else if (!on && mini) { mini.remove(); mini = null; }
  }

  async function answer(a) {
    if (!cur || cur.pc || answered || Date.now() - shownAt < GUARD) return;
    answered = cur.id;
    box.querySelectorAll('button').forEach(b => b.disabled = true);
    // the face reacts at once; the server confirms with the same state a moment later
    if (window.setFace) window.setFace(a === 'allow' ? 'granted' : 'denied');
    const small = s => { try { mini.contentWindow.setFace(s); } catch (e) {} };
    small(a === 'allow' ? 'granted' : 'denied');
    const post = window.PDPair ? PDPair.post : (u, b) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
    const r = await post('/api/perm', { id: cur.id, answer: a });
    if (r && r.ok) {
      box.querySelector('.ok').textContent = a === 'allow' ? T('✓ Дозвіл надіслано', '✓ Allow sent', '✓ Zgoda wysłana') : T('✕ Відмову надіслано', '✕ Deny sent', '✕ Odmowa wysłana');
      box.querySelector('.ok').style.color = a === 'allow' ? '#4ff09a' : '#ff9d9d';
      box.classList.add('done'); edge.classList.remove('on');
      setTimeout(() => { if (answered === (cur && cur.id) || !cur) hide(); }, 1300);
    } else {
      small('asking');
      answered = null;                       // not paired / already gone: let the next poll decide
      box.querySelectorAll('button').forEach(b => b.disabled = false);
    }
  }

  function hide() {
    if (box) { box.classList.remove('on', 'done'); edge.classList.remove('on'); }
    document.body.classList.remove('pdPermOn'); cur = null;
    setTimeout(() => { if (!cur) miniFace(false); }, 450);        // after it has slid away
  }

  function update(p) {
    if (p && p.pc && p.id === closed) p = null;
    if (!p) { if (box && cur && !box.classList.contains('done')) hide(); return; }   // "done" hides itself
    if (!box) build();
    if (p.pc && cur && !cur.pc && box.classList.contains('done')) return;   // "Allow sent" is still on screen
    if (!p.pc && answered === p.id) return;                                // a poll from before the answer
    box.classList.toggle('pc', !!p.pc); box.classList.toggle('ask', !!p.question);
    box.querySelector('.ph span').textContent = !p.pc ? T('Claude просить дозволу', 'Claude asks for permission')
      : p.question ? T('Claude має запитання', 'Claude has a question', 'Claude ma pytanie') : T('Claude чекає на ПК', 'Claude waits at the PC', 'Claude czeka na PC');
    if (!cur || cur.id !== p.id) {
      answered = null; total = Math.max(p.left, 1); shownAt = Date.now();
      box.classList.remove('done');
      if (mini) try { mini.contentWindow.setFace('asking'); } catch (e) {}
      miniFace(true);
      box.querySelectorAll('button').forEach(b => b.disabled = false);
      box.querySelector('pre').scrollTop = 0;
    }
    cur = p;
    total = Math.max(total, p.left);          // the time grows when Claude's window at the PC is known to be open
    box.querySelector('.ph small').textContent = (p.where || '') + (p.more ? '  +' + p.more : '');
    box.querySelector('.pt').textContent = toolName(p.tool);
    const text = (p.text || '') + ((p.text || '').length >= 400 ? '… ' + T('(далі на ПК)', '(the rest is on the PC)', '(reszta na PC)') : '');   // the server cuts at 400
    const pre = box.querySelector('pre'); if (pre.textContent !== text) pre.textContent = text;
    box.querySelector('.bar b').style.width = Math.round(100 * p.left / total) + '%';
    box.querySelector('.pf').textContent = p.pc ? T('Відповісти можна лише на ПК. Торкнись, щоб сховати.', 'Answer at the PC. Tap to hide.', 'Odpowiedz na PC. Dotknij, aby ukryć.')
      : p.left > 90 ? T('Відповісти можна тут або на ПК', 'Answer here or at the PC', 'Odpowiedz tutaj lub na PC') : T('Тут ще ' + p.left + ' с, далі лише на ПК', p.left + ' s left here, then only at the PC', 'Tutaj jeszcze ' + p.left + ' s, potem tylko na PC');
    box.classList.add('on'); edge.classList.add('on'); document.body.classList.add('pdPermOn');
  }

  window.PDPerm = { update };
})();
