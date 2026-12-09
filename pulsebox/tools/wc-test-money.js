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
