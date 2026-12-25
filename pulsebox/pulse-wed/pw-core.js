/* ==========================================================================
   PULSE WEDNESDAY: the shared game core. The same files run in the browser (to play) and on the server (to replay an
   attempt and work out its real score), so a score is never taken on the browser's word.

   Every game is a deterministic simulation at a fixed 60 steps a second:
     - randomness only from the seeded generator (rng), never Math.random
     - no Math.sin / cos / atan2 / pow / exp / log in the simulation (their last digit can differ between browsers and
       the server); use P.sin, P.cos, P.atan2 below, which only add, multiply and divide. Math.sqrt, floor, round, abs,
       min and max are exact everywhere and fine.
     - drawing (draw, sounds, particles) can use anything: it never changes the game.

   An engine registers itself:
     PW.games.<id> = {
       id, name, icon (one emoji), tagline,
       variants: { <vid>: { name, kind: 'score' | 'time', limit: seconds (hard stop), how: { goal, controls, scoring,
                   length, ends }, max: highest believable score (score games) or min: fastest believable ms (time games) } },
       make(vid, rng, P, seed) -> game   (seed: the same string the rng came from, for games that read settings from it)
     }
     game = {
       step(inp)      one 1/60 s step. inp = { down, x, y, k, tap, rel, kp } (see below)
       done           true when the game is over
       score          an integer: points (score games) or milliseconds (time games, lower wins)
       stats          optional numbers the server checks for cheating, e.g. { fastest: ms }
       events         array the game may push { t: 'pop', x, y } etc. into for sounds and effects (the page empties it)
       draw(g, fx)    paint the playfield on a 1000 x 1000 canvas context g (the page scales it). fx: { t (seconds,
                      for animation), hit(x, y, color, n) particles, shake(n) }
     }
   inp: down (finger or mouse held), x, y (0..1000 in playfield units; last known when not held), k (keys held:
   1 left, 2 right, 4 up, 8 down, 16 action/space), tap (pressed this step), rel (released this step), kp (keys newly
   pressed this step, same bits as k).
   ========================================================================== */
(function (G) {
  const PW = G.PW = G.PW || {};
  PW.games = PW.games || {};
  PW.HZ = 60;
  PW.SIZE = 1000;

  /* ---------- deterministic maths ---------- */
  const PI = 3.141592653589793, TAU = 2 * PI;
  function sin(x) {
    x = x % TAU; if (x > PI) x -= TAU; else if (x < -PI) x += TAU;          /* -pi..pi */
    if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;           /* -pi/2..pi/2 */
    const x2 = x * x;
    return x * (1 - x2 / 6 * (1 - x2 / 20 * (1 - x2 / 42 * (1 - x2 / 72 * (1 - x2 / 110 * (1 - x2 / 156))))));
  }
  const cos = x => sin(x + PI / 2);
  function atan(z) {   /* |z| <= 1 via identities, then a series that converges fast near 0 */
    let neg = z < 0; if (neg) z = -z;
    let inv = z > 1; if (inv) z = 1 / z;
    let half = z > .2679491924311227; if (half) z = (z * 1.7320508075688772 - 1) / (z + 1.7320508075688772);   /* tan(pi/6) */
    const z2 = z * z;
    let r = z * (1 - z2 * (1 / 3 - z2 * (1 / 5 - z2 * (1 / 7 - z2 * (1 / 9 - z2 * (1 / 11 - z2 / 13))))));
    if (half) r += PI / 6; if (inv) r = PI / 2 - r; return neg ? -r : r;
  }
  function atan2(y, x) {
    if (x > 0) return atan(y / x);
    if (x < 0) return y >= 0 ? atan(y / x) + PI : atan(y / x) - PI;
    return y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0;
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  PW.P = { PI, TAU, sin, cos, atan2, sqrt: Math.sqrt, hypot: (x, y) => Math.sqrt(x * x + y * y), clamp, lerp: (a, b, t) => a + (b - a) * t,
    dist: (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)), sign: v => v < 0 ? -1 : v > 0 ? 1 : 0 };

  /* ---------- seeded randomness (integer maths only) ---------- */
  function hash(str) {   /* cyrb128 -> four 32-bit numbers */
    let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (let i = 0; i < str.length; i++) { const k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233); h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179); }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233); h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
  }
  PW.rng = function (seed) {
    let [a, b, c, d] = hash(String(seed));
    const next = () => { a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0; let t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); d = (d + 1) | 0; t = (t + d) | 0; c = (c + t) | 0; return (t >>> 0) / 4294967296; };
    for (let i = 0; i < 12; i++) next();
    const r = () => next();
    r.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));      /* lo..hi inclusive */
    r.range = (lo, hi) => lo + next() * (hi - lo);
    r.pick = arr => arr[Math.floor(next() * arr.length)];
    r.chance = p => next() < p;
    r.shuffle = arr => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
    return r;
  };

  /* ---------- the catalogue: every engine x variant ---------- */
  PW.catalog = () => Object.values(PW.games).flatMap(g => Object.entries(g.variants).map(([vid, v]) => ({ key: g.id + '.' + vid, engine: g.id, vid, game: g.name, name: v.name, icon: g.icon, kind: v.kind, limit: v.limit, how: v.how })));
  PW.variant = key => { const [e, v] = String(key).split('.'); const g = PW.games[e]; return g && g.variants[v] ? { g, v: g.variants[v], engine: e, vid: v } : null; };

  /* ---------- inputs: the page records only changes, [tick, down, x, y, keys]; a replay rebuilds every step ---------- */
  PW.inputStepper = function (log) {
    let i = 0, cur = { down: 0, x: 500, y: 500, k: 0 }, prevDown = 0, prevK = 0;
    return tick => {
      while (i < log.length && log[i][0] <= tick) { const e = log[i++]; cur = { down: e[1] ? 1 : 0, x: e[2] | 0, y: e[3] | 0, k: e[4] | 0 }; }
      const inp = { down: !!cur.down, x: cur.x, y: cur.y, k: cur.k, tap: !!(cur.down && !prevDown), rel: !!(!cur.down && prevDown), kp: cur.k & ~prevK };
      prevDown = cur.down; prevK = cur.k; return inp;
    };
  };
  /* checks a recorded log has the right shape: in order, inside the playfield, not absurdly long */
  PW.checkLog = function (log, maxTicks) {
    if (!Array.isArray(log) || log.length > 40000) return 'log';
    let last = -1;
    for (const e of log) {
      if (!Array.isArray(e) || e.length !== 5 || !e.every(Number.isInteger)) return 'entry';
      if (e[0] < last || e[0] < 0 || e[0] > maxTicks) return 'order';
      if (e[2] < -50 || e[2] > 1050 || e[3] < -50 || e[3] > 1050 || e[4] < 0 || e[4] > 31 || (e[1] !== 0 && e[1] !== 1)) return 'range';
      last = e[0];
    }
    return null;
  };
  /* replays an attempt from its seed and log: what the server does with every submission */
  PW.replay = function (key, seed, log, opts = {}) {
    const V = PW.variant(key); if (!V) return { error: 'game' };
    const maxTicks = Math.ceil(V.v.limit * PW.HZ) + 2;
    const bad = PW.checkLog(log, maxTicks); if (bad) return { error: bad };
    const game = V.g.make(V.vid, PW.rng(seed), PW.P, String(seed)), next = PW.inputStepper(log);
    let t = 0;
    for (; t < maxTicks && !game.done; t++) { game.step(next(t)); game.events.length = 0; }
    const finished = !!game.done;   /* a time game that hits its limit did not finish: it ranks below everyone who did */
    return { score: Math.round(game.score), ticks: t, stats: game.stats || {}, kind: V.v.kind, finished, min: game.minMs || null };
  };

  /* ---------- showing a score ---------- */
  PW.fmt = function (kind, score) {
    if (score == null) return '—';
    if (kind === 'time') { const s = score / 1000; return s >= 60 ? Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0') : s.toFixed(2) + 's'; }
    return Math.round(score).toLocaleString('en-US');
  };
  PW.better = (kind, a, b) => kind === 'time' ? a < b : a > b;   /* is score a better than b */
  PW.ms = ticks => Math.round(ticks * 1000 / 60);

  if (typeof module !== 'undefined') module.exports = PW;
})(typeof globalThis !== 'undefined' ? globalThis : this);
