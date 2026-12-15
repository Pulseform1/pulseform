// TEST SITE ONLY (injected by tools/test-site.py --inject, never part of the game build): keeps Wreck City's cash
// topped up so every gun, ammo refill and respray can be bought, and Dead End Blvd's Red Gems topped up so every
// headquarters piece, building and land expansion can be bought.
(function () {
  function tick() {
    var WC = window.WRECK;
    if (!WC || !WC.ready || !WC.ready() || !WC.give || !WC.cash) return;
    var c = WC.cash();
    if (c < 9000000) WC.give(10000000 - c);
    var H = WC.hq, A = H && H.api;
    if (A && A.hqGems && H.gems) { var g = A.hqGems(); if (typeof g === 'number' && g < 500000) H.gems(1000000 - g); }
  }
  setInterval(tick, 500);
})();
