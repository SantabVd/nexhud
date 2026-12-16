/* Claude Code asks for permission: a card with "Allow" / "Deny" on the phone.
 *   PDPerm.update(perm)   perm from /api/face or /api/state (null hides the card)
 * Answers go through PDPair.post (pair-ui.js), so only a paired phone (or the PC) can answer;
 * an unpaired phone gets the pairing dialog first. Claude Code asks at the PC at the same time: the first answer wins.
 * perm.pc = only the PC can answer now: the card says so, without buttons (a tap hides it). */
(function () {
  const T = (uk, e, p) => window.PDLang ? PDLang.pick(PDLang.current(), uk, e, p) : ((document.documentElement.lang || '').startsWith('en') ? e : uk);   // the page sets lang later
  const css = `
  #pdPerm { position:fixed; left:50%; bottom:max(18px, env(safe-area-inset-bottom)); z-index:60;
    width:min(560px, calc(100% - 28px)); transform:translate(-50%, 140%); opacity:0;
    transition: transform .45s cubic-bezier(.2,1.3,.4,1), opacity .3s; pointer-events:none;
    background:rgba(20,18,40,.82); -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px);
    border:1px solid rgba(255,190,80,.45); border-radius:22px; padding:16px 16px 12px; color:#f4efe6;
    font:500 15px/1.35 system-ui, "Segoe UI", sans-serif; box-shadow:0 0 0 1px rgba(0,0,0,.3), 0 14px 50px rgba(255,160,40,.22); }
  body.pdPermOn #mood { opacity:0; }
  #pdPerm.on { transform:translate(-50%, 0); opacity:1; pointer-events:auto; }
  #pdPerm .ph { display:flex; align-items:center; gap:10px; font-weight:700; font-size:16px; }
  #pdPerm .ph i { width:10px; height:10px; border-radius:50%; background:#ffb020; box-shadow:0 0 10px #ffb020; animation:pdPermBlink 1s ease-in-out infinite; }
  #pdPerm .ph span { white-space:nowrap; }
  #pdPerm .ph small { margin-left:auto; font-weight:500; opacity:.6; font-size:13px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  #pdPerm .pt { display:inline-block; margin:10px 0 6px; padding:2px 10px; border-radius:99px; background:rgba(255,176,32,.16);
    color:#ffcf7a; font:600 13px/1.6 Consolas, "Courier New", monospace; }
  #pdPerm pre { margin:0; max-height:6.2em; overflow:auto; white-space:pre-wrap; word-break:break-all;
    background:rgba(0,0,0,.35); border-radius:12px; padding:9px 11px; font:13px/1.45 Consolas, "Courier New", monospace; color:#e9e3ff; }
  #pdPerm pre:empty { display:none; }
  #pdPerm .pb { display:flex; gap:10px; margin-top:12px; }
  #pdPerm button { flex:1; border:0; border-radius:14px; padding:14px 8px; font:700 17px system-ui, sans-serif; cursor:pointer; }
  #pdPerm .no { background:transparent; color:#ff8080; box-shadow:inset 0 0 0 2px rgba(255,110,110,.6); }
  #pdPerm .yes { background:linear-gradient(180deg,#4ff09a,#1fbf6a); color:#04210f; box-shadow:0 6px 22px rgba(60,230,140,.35); }
  #pdPerm button:disabled { opacity:.45; }
  #pdPerm .pf { margin-top:9px; font-size:12px; opacity:.55; text-align:center; }
  #pdPerm .bar { height:3px; border-radius:3px; background:rgba(255,255,255,.12); margin-top:8px; overflow:hidden; }
  #pdPerm .bar b { display:block; height:100%; background:#ffb020; transition:width 1s linear; }
  #pdPerm.done .pb, #pdPerm.done .bar { display:none; }
  #pdPerm .ok { display:none; text-align:center; font-weight:800; font-size:18px; padding:12px 0 4px; }
  #pdPerm.done .ok { display:block; }
  #pdPerm.pc .pb, #pdPerm.pc .bar, #pdPerm.ask .pt { display:none; }   /* only the PC can answer: no buttons */
  @keyframes pdPermBlink { 50% { opacity:.3; } }`;
  let box = null, cur = null, answered = null, closed = null, total = 60;

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'pdPerm';
    box.innerHTML = '<div class="ph"><i></i><span></span><small></small></div><span class="pt"></span><pre></pre>'
      + '<div class="pb"><button class="no"></button><button class="yes"></button></div>'
      + '<div class="ok"></div><div class="bar"><b></b></div><div class="pf"></div>';
    box.querySelector('.ph span').textContent = T('Claude просить дозволу', 'Claude asks for permission');
    box.querySelector('.no').textContent = T('Відхилити', 'Deny');
    box.querySelector('.yes').textContent = T('Дозволити', 'Allow');
    box.querySelector('.no').onclick = () => answer('deny');
    box.querySelector('.yes').onclick = () => answer('allow');
    box.onclick = () => { if (cur && cur.pc) { closed = cur.id; hide(); } };   // "waits at the PC" can be tapped away
    document.body.appendChild(box);
  }

  async function answer(a) {
    if (!cur || answered) return;
    answered = cur.id;
    box.querySelectorAll('button').forEach(b => b.disabled = true);
    // the face reacts at once; the server confirms with the same state a moment later
    if (window.setFace) window.setFace(a === 'allow' ? 'granted' : 'denied');
    const post = window.PDPair ? PDPair.post : (u, b) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
    const r = await post('/api/perm', { id: cur.id, answer: a });
    if (r && r.ok) {
      box.querySelector('.ok').textContent = a === 'allow' ? T('✓ Дозволено', '✓ Allowed') : T('✕ Відхилено', '✕ Denied');
      box.querySelector('.ok').style.color = a === 'allow' ? '#4ff09a' : '#ff8080';
      box.classList.add('done');
      setTimeout(() => { if (answered === (cur && cur.id) || !cur) hide(); }, 1300);
    } else {
      answered = null;                       // not paired / already gone: let the next poll decide
      box.querySelectorAll('button').forEach(b => b.disabled = false);
    }
  }

  function hide() { if (box) box.classList.remove('on', 'done'); document.body.classList.remove('pdPermOn'); cur = null; }

  function update(p) {
    if (p && p.pc && p.id === closed) p = null;
    if (!p) { if (box && cur && !box.classList.contains('done')) hide(); return; }   // "done" hides itself
    if (!box) build();
    if (p.pc && cur && !cur.pc && box.classList.contains('done')) return;   // "Allowed" is still on screen
    box.classList.toggle('pc', !!p.pc); box.classList.toggle('ask', !!p.question);
    box.querySelector('.ph span').textContent = !p.pc ? T('Claude просить дозволу', 'Claude asks for permission')
      : p.question ? T('Claude має запитання', 'Claude has a question', 'Claude ma pytanie') : T('Claude чекає на ПК', 'Claude waits at the PC', 'Claude czeka na PC');
    if (!cur || cur.id !== p.id) {
      answered = null; total = Math.max(p.left, 1);
      box.classList.remove('done');
      box.querySelectorAll('button').forEach(b => b.disabled = false);
    }
    cur = p;
    box.querySelector('.ph small').textContent = (p.where || '') + (p.more ? '  +' + p.more : '');
    box.querySelector('.pt').textContent = p.tool;
    box.querySelector('pre').textContent = p.text || '';
    box.querySelector('.bar b').style.width = Math.round(100 * p.left / total) + '%';
    box.querySelector('.pf').textContent = p.pc ? T('Відповісти можна на ПК', 'Answer at the PC', 'Odpowiedz na PC') : p.left > 90 ? T('Відповісти можна тут або на ПК', 'Answer here or at the PC', 'Odpowiedz tutaj lub na PC') : T('тут ще ' + p.left + ' с, далі лише на ПК', p.left + ' s left here, then only at the PC', 'tutaj jeszcze ' + p.left + ' s, potem tylko na PC');
    box.classList.add('on'); document.body.classList.add('pdPermOn');
  }

  window.PDPerm = { update };
})();
