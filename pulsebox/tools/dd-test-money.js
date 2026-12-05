// TEST SITE ONLY (injected by tools/test-site.py --inject, never part of the game build): keeps Delivery Disaster's
// money topped up and lifts the player to level 10 so every gun in Ka-Blam Arms can be bought and tried.
(function () {
  function tick() {
    var DD = window.DD;
    if (!DD || !DD.ready || !DD.state || !DD.give) return;
    var s = DD.state();
    if (s.money < 9000000) DD.give(10000000 - s.money);
    if (s.lvl < 10) DD.give(0, 2000);
  }
  setInterval(tick, 500);
})();
