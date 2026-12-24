/* The page loads itself again after the program on the PC was updated: the phone keeps a page open for days.
 *   PDFresh(web, busy)   web = the pages' version from /api/state or /api/face, busy = not now (a game, an effect)
 * It waits until nobody uses the screen: no permission card, no open settings, no touch for a while. */
(() => {
  const QUIET = 20000;
  const OPEN = '#modes.on, #cardsEd.on, #ctlDk.on, #ctlAsk.on';
  let mine = null, touched = 0;
  for (const t of ['pointerdown', 'pointermove', 'touchmove', 'keydown', 'wheel'])
    addEventListener(t, () => { touched = Date.now(); }, { capture: true, passive: true });
  const using = () => Date.now() - touched < QUIET || document.body.classList.contains('pdPermOn') || !!document.querySelector(OPEN)
    || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  window.PDFresh = (web, busy) => {
    if (!web || window.top !== window) return;       // a face inside the dashboard comes back together with it
    if (mine === null) { mine = web; return; }
    if (web === mine || busy || using()) return;
    mine = web; location.reload();
  };
})();
