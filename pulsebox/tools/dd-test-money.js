// TEST SITE ONLY (injected by tools/test-site.py --inject, never part of the game build): keeps Delivery Disaster's
// money topped up and puts the player on the top level (60) so every gun, vehicle, job type and district is unlocked.
(function () {
  var MAX = 60, xpFor = function (n) { return Math.round(120 * Math.pow(n, 1.45)); }, need = 0;
  for (var l = 1; l < MAX; l++) need += xpFor(l);
  function tick() {
    var DD = window.DD;
    if (!DD || !DD.ready || !DD.state || !DD.give) return;
    var s = DD.state();
    if (s.money < 9000000) DD.give(10000000 - s.money);
    if (s.lvl < MAX && s.xp !== undefined) DD.give(0, need - s.xp);
  }
  setInterval(tick, 500);
})();
