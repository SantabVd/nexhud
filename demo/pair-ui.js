/* Phone pairing for the pages that control the PC (the panel, the media card on the dashboard).
 *
 * Buttons that press keys or change the volume only work from a paired phone: the phone gets a token once,
 * by typing a 6-digit code shown on the PC. The token is kept by the Android app (window.PDApp), so it
 * survives the PC getting a new IP address, and in localStorage for a plain browser.
 *
 *   PDPair.token()                      current token ('' when not paired)
 *   PDPair.post(url, body)              POST with the token; asks to pair (and then retries) on 401
 *   PDPair.forget()                     drop the token on this phone
 *   PDPair.paired()                     this phone has a token (or the page is open on the PC itself)
 *   await PDPair.need()                 true when paired; otherwise asks for the code first (false = "Not now")
 */
(function () {
  // the page may pick its language after this script runs, so look it up each time
  const isEn = () => (document.documentElement.lang || '').startsWith('en');
  const T = (uk, en, p) => window.PDLang ? PDLang.pick(PDLang.current(), uk, en, p) : (isEn() ? en : uk);

  function appGet() { try { return window.PDApp && PDApp.token ? (PDApp.token() || '') : ''; } catch (e) { return ''; } }
  function appSet(t) { try { if (window.PDApp && PDApp.setToken) PDApp.setToken(t); } catch (e) {} }
  let tok = appGet();
  try {
    const ls = localStorage.getItem('pdToken') || '';
    if (!tok && ls) { tok = ls; appSet(ls); }            // paired before the app kept tokens: hand it over
    else if (tok && tok !== ls) localStorage.setItem('pdToken', tok);
  } catch (e) {}
  function save(t) { tok = t; appSet(t); try { if (t) localStorage.setItem('pdToken', t); else localStorage.removeItem('pdToken'); } catch (e) {} }

  // ---------- dialog ----------
  const css = document.createElement('style');
  css.textContent = `
  #pdPair { position:fixed; inset:0; z-index:200; display:none; align-items:center; justify-content:center; background:rgba(0,0,0,.78); padding:4vmin;
    font-family:system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color:#e6edf3; }
  #pdPair.on { display:flex; }
  #pdPair .box { background:#0d1117; border:1px solid #30363d; border-radius:20px; padding:22px 24px; width:min(520px,94vw); max-height:94vh; overflow:auto; text-align:center; }
  #pdPair h3 { margin:0 0 6px; font-size:clamp(18px,4.6vmin,24px); }
  #pdPair p { color:#b1bac4; margin:0 0 16px; font-size:15px; line-height:1.45; }
  #pdPair input { width:100%; box-sizing:border-box; font:700 30px/1 Consolas, "Roboto Mono", ui-monospace, monospace; letter-spacing:.3em; text-align:center;
    background:#000; color:#e6edf3; border:1px solid #30363d; border-radius:12px; padding:12px; margin-bottom:12px; }
  #pdPair .row { display:flex; gap:10px; }
  #pdPair .row button { flex:1; padding:12px; border-radius:12px; border:1px solid #30363d; background:#161b22; color:#e6edf3; font-size:16px; cursor:pointer; }
  #pdPair .row button.pri { background:#1f6feb; border-color:#1f6feb; color:#fff; font-weight:600; }
  #pdPair .err { color:#f85149; min-height:1.3em; font-size:14px; margin:-4px 0 10px; }
  #pdPair .s2 { display:none; } #pdPair.step2 .s1 { display:none; } #pdPair.step2 .s2 { display:block; }`;
  document.head.appendChild(css);
  const dlg = document.createElement('div');
  dlg.id = 'pdPair';
  dlg.innerHTML = `<div class="box">
    <div class="s1"><h3></h3><p></p><div class="err" data-e="1"></div>
      <div class="row"><button data-b="cancel"></button><button class="pri" data-b="start"></button></div></div>
    <div class="s2"><h3></h3><p></p><input inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000"><div class="err" data-e="2"></div>
      <div class="row"><button data-b="again"></button><button class="pri" data-b="ok"></button></div></div></div>`;
  const q = s => dlg.querySelector(s);
  function texts() {
  q('.s1 h3').textContent = T('Прив\'яжи телефон', 'Pair this phone');
  q('.s1 p').textContent = T('Один раз, щоб керувати цим ПК міг лише твій телефон. На ПК відкриється сторінка з кодом із 6 цифр.',
    'Once, so that only your phone can control this PC. A page with a 6-digit code will open on the PC.');
  q('.s2 h3').textContent = T('Введи код з ПК', 'Type the code from the PC');
  q('.s2 p').textContent = T('Він показаний у браузері на ПК і діє 2 хвилини.', 'It is shown in the browser on the PC and is valid for 2 minutes.');
  q('[data-b=cancel]').textContent = T('Не зараз', 'Not now');
  q('[data-b=start]').textContent = T('Отримати код', 'Get a code');
  q('[data-b=again]').textContent = T('Новий код', 'New code');
  q('[data-b=ok]').textContent = T('Прив\'язати', 'Pair');
  }
  const add = () => { if (!dlg.parentNode) document.body.appendChild(dlg); };
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
  // taps inside the dialog must not reach the page (the dashboard goes full screen on a tap)
  dlg.addEventListener('click', ev => { ev.stopPropagation(); if (ev.target === dlg) close(); });

  let pending = null, onCancel = null;
  const input = q('input'), err = n => q('[data-e="' + n + '"]');
  function open(step2) { add(); texts(); dlg.classList.add('on'); dlg.classList.toggle('step2', !!step2); err(1).textContent = err(2).textContent = ''; }
  function close() { dlg.classList.remove('on'); pending = null; const c = onCancel; onCancel = null; if (c) c(); }
  async function start() {
    try {
      const r = await fetch('/api/pair/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: window.PDLang ? PDLang.current() : (isEn() ? 'en' : 'uk') }) });
      if (!r.ok) throw 0;
      open(true); input.value = ''; setTimeout(() => input.focus(), 50);
    } catch (e) { err(1).textContent = T('ПК не відповідає', 'The PC does not answer'); }
  }
  async function finish() {
    const code = input.value.replace(/\D/g, '');
    if (code.length !== 6) { err(2).textContent = T('Потрібно 6 цифр', '6 digits are needed'); return; }
    try {
      const r = await fetch('/api/pair/finish', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, name: navigator.userAgent.slice(0, 40) }) });
      const j = await r.json();
      if (j.ok) { save(j.token); const p = pending; onCancel = null; close(); if (p) p(); }
      else if (j.error === 'wait') err(2).textContent = T('Забагато неправильних кодів. Спробуй за 10 хвилин.', 'Too many wrong codes. Try again in 10 minutes.', 'Za dużo błędnych kodów. Spróbuj za 10 minut.');
      else if (j.error === 'wrong') err(2).textContent = T('Код не той. Спроб лишилось: ', 'Wrong code. Tries left: ') + j.left;
      else err(2).textContent = T('Код закінчився. Натисни «Новий код».', 'The code expired. Tap "New code".');
    } catch (e) { err(2).textContent = T('ПК не відповідає', 'The PC does not answer'); }
  }
  q('[data-b=cancel]').onclick = close;
  q('[data-b=start]').onclick = start;
  q('[data-b=again]').onclick = start;
  q('[data-b=ok]').onclick = finish;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') finish(); });

  async function post(url, body) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PD-Token': tok }, body: JSON.stringify(body || {}) });
      if (r.status === 401) {
        if (tok) save('');                    // the PC no longer knows this token (unpaired there)
        return new Promise(res => { pending = () => post(url, body).then(res); open(false); });
      }
      return await r.json();
    } catch (e) { return null; }
  }

  const paired = () => !!tok || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  function need() {
    if (paired()) return Promise.resolve(true);
    return new Promise(res => { open(false); pending = () => res(true); onCancel = () => res(false); });
  }

  window.PDPair = { token: () => tok, paired, need, post, forget: () => save(''), open: () => open(false) };
})();
