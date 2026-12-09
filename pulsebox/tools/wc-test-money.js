// TEST SITE ONLY (injected by tools/test-site.py --inject, never part of the game build): keeps Wreck City's cash
// topped up so every gun, ammo refill and respray can be bought.
(function () {
  function tick() {
    var WC = window.WRECK;
    if (!WC || !WC.ready || !WC.ready() || !WC.give || !WC.cash) return;
    var c = WC.cash();
    if (c < 9000000) WC.give(10000000 - c);
  }
  setInterval(tick, 500);
})();
// TEST SITE ONLY: a small "TEST SITE" tag at the bottom of the screen so nobody mistakes this link for the real game
(function () {
  function tag() {
    if (!document.body) return setTimeout(tag, 200);
    var d = document.createElement('div'); d.textContent = 'TEST SITE';
    d.style.cssText = 'position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:50;pointer-events:none;padding:5px 16px;border-radius:999px;background:#ffd23f;color:#14161c;font:900 13px system-ui,sans-serif;letter-spacing:.5px;box-shadow:0 0 0 2px #14161c';
    document.body.appendChild(d);
  }
  tag();
})();
