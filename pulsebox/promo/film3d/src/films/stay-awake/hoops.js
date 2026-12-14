// STAY AWAKE: Flop Hoops itself, run the way src/games/flop-hoops.js runs it (the same numbers, the same order of
// updates), so every jump, swing, grab, steal and bucket on the laptop is the game's own physics. Two people on one
// device (cpu = false): P1 is W (orange, team 0, shoots at the right hoop), P2 the Up arrow (blue, team 1, left hoop).
// The only differences: Math.random is a seeded generator (so a run is the same every frame), the button presses come
// from a script ([t, team, hold]), the kit's K.burst / K.shake / K.sfx are recorded instead of drawn live, and a run
// can start from a set-up state (a point already in play). Drawing (court, players, ball, hoops, scoreboard, banner,
// BUCKET! / PLAYER 2 WINS!, READY / GO!, the two-player hint, the menu) is the game's draw code, on a 1280 x 720 canvas.
export const GW = 1280, GH = 720;
const FLOOR = 610, LW = 40, RW = 1240, HOOPY = 300, RIM = 34;
const HOOP = [{ x: 1150, dir: 1 }, { x: 130, dir: -1 }];
export const MODS = [
  { id: "normal", name: "Classic", sub: "Just basketball", ball: { r: 20, m: 1, b: 0.72 }, g: 1700, size: 1 },
  { id: "beach", name: "Beach Ball", sub: "Huge and floaty", ball: { r: 36, m: 0.35, b: 0.85 }, g: 1700, size: 1 },
  { id: "bowling", name: "Bowling Ball", sub: "Heavy. Very heavy.", ball: { r: 18, m: 2.6, b: 0.3 }, g: 1700, size: 1 },
  { id: "moon", name: "Moon Gravity", sub: "Everything floats", ball: { r: 20, m: 1, b: 0.72 }, g: 700, size: 1 },
  { id: "tiny", name: "Tiny Players", sub: "Little legs, big dreams", ball: { r: 18, m: 1, b: 0.72 }, g: 1700, size: 0.72 },
  { id: "giant", name: "Giant Players", sub: "Tall and wobbly", ball: { r: 20, m: 1, b: 0.72 }, g: 1700, size: 1.3 },
  { id: "ice", name: "Ice Floor", sub: "No grip anywhere", ball: { r: 20, m: 1, b: 0.72 }, g: 1700, size: 1, ice: 1 },
  { id: "bouncy", name: "Super Bouncy", sub: "The ball has opinions", ball: { r: 16, m: 0.8, b: 0.98 }, g: 1700, size: 1 },
];
const COL = [["#ff7a1a", "#7a2a0a", "#ffd23f"], ["#29a8ff", "#0a2a5a", "#e8f4ff"]];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------------ a run
// o: { seed, mod: id, score: [a, b], T (seconds), presses: [[t, team, hold]], fresh: true (a new point: banner + READY),
//      setup(S) (move players / the ball before the first step), stopAfterScore (s after a bucket to stop, default 1.6) }
export function run(o) {
  let s = (o.seed * 7919 + 17) % 2147483647 || 1;
  const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const rnd = (a, b) => a + random() * (b - a);
  const cpu = false, help = () => 1;
  let mode = "play", score = (o.score || [0, 0]).slice(), mod, P, ball, press = [false, false], flash = null, banner = null, t = 0, wait = 0, winner = null, netK = [0, 0], shake = 0;
  const parts = [], events = [];
  const sfx = (kind, x = 0) => events.push({ t: S.time, kind, x });
  const burst = (x, y, c, n = 14, sp = 320) => { for (let i = 0; i < n; i++) { const a = random() * Math.PI * 2, v = sp * (0.3 + random() * 0.7); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.6 * (0.6 + random() * 0.6), c: c[Math.floor(random() * c.length)], s: 7 * (0.5 + random()), gr: 600 }); } };
  const S = { time: 0 };
  function mkPlayer(team, k) { const sz = mod.size, x = team ? 980 - k * 170 : 300 + k * 170; return { team, k, x, y: FLOOR, vx: 0, vy: 0, a: 0, w: 0, L: 120 * sz, arm: 0, armV: 0, ground: true, s: sz, face: team ? -1 : 1, hold: false }; }
  function joints(p) { const ux = Math.sin(p.a), uy = -Math.cos(p.a), L = p.L; const sh = { x: p.x + ux * L * 0.78, y: p.y + uy * L * 0.78 }, head = { x: p.x + ux * (L + 14 * p.s), y: p.y + uy * (L + 14 * p.s) };
    const aa = p.a + Math.PI - p.face * (0.35 + p.arm * 2.6), al = 58 * p.s, hand = { x: sh.x + Math.sin(aa) * al, y: sh.y - Math.cos(aa) * al }; return { sh, head, hand, ux, uy }; }
  function newPoint(modId) {
    mod = MODS.find((m) => m.id === modId) || MODS[0];
    P = [mkPlayer(0, 0), mkPlayer(0, 1), mkPlayer(1, 0), mkPlayer(1, 1)];
    ball = { x: 640, y: 160, vx: rnd(-40, 40), vy: 0, r: mod.ball.r, m: mod.ball.m, b: mod.ball.b, holder: null, cd: 0, spin: 0, last: -1 };
    banner = { t: 0, name: mod.name, sub: mod.sub }; wait = 1.4; press = [false, false]; sfx("point");
  }
  function push(team) {
    if (mode !== "play" || wait > 0) return;
    press[team] = true;
    for (const p of P) if (p.team === team) {
      if (p.ground) { const ours = ball.holder && ball.holder.team === team, tx = ours ? HOOP[team].x : ball.x + (HOOP[team].x > ball.x ? -30 : 30), close = ours && Math.abs(HOOP[team].x - p.x) < 330, dir = (tx > p.x ? 1 : -1) * (close ? -1 : 1); p.vy = -(560 + rnd(0, 120)) * Math.sqrt(mod.g / 1700) * (p.s > 1 ? 0.92 : 1); p.vx += dir * (close ? rnd(40, 110) : rnd(120, 230)); p.w += dir * rnd(2.2, 3.6); p.ground = false; }
      p.armV = 9;
    }
    sfx(team ? "p2" : "p1");
    if (!ball.holder && ball.cd <= 0) { let best = null, bd = 210 * help(team); for (const p of P) if (p.team === team) { const j = joints(p), d = Math.hypot(ball.x - j.hand.x, ball.y - j.hand.y); if (d < bd) { bd = d; best = j.hand; } }
      if (best) { const k = 900 * help(team); ball.vx = ball.vx * 0.3 + (best.x - ball.x) / bd * k; ball.vy = ball.vy * 0.3 + (best.y - ball.y) / bd * k; ball.last = -1; } }
  }
  const release = (team) => { press[team] = false; };
  function stepPlayer(p, dt) {
    const g = mod.g; p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const stand = p.ground ? 34 - (mod.ice ? 14 : 0) : 7;
    p.w += (Math.sin(p.a) * 6 - p.a * stand) * dt - p.w * (p.ground ? 3.2 : 0.6) * dt; p.a += p.w * dt; if (Math.abs(p.a) > 0.95) { p.a = Math.sign(p.a) * 0.95; p.w *= -0.3; }
    p.arm += p.armV * dt; p.armV -= 22 * dt; if (press[p.team]) p.armV += 10 * dt; if (p.arm < 0) { p.arm = 0; p.armV = 0; } if (p.arm > 1) { p.arm = 1; p.armV = Math.min(0, p.armV); }
    if (p.y >= FLOOR) { if (!p.ground && p.vy > 200) sfx("land"); p.y = FLOOR; p.vy = 0; p.ground = true; p.vx *= mod.ice ? 0.995 : 0.86; } else p.ground = false;
    if (p.x < LW + 20) { p.x = LW + 20; p.vx = Math.abs(p.vx) * 0.4; } if (p.x > RW - 20) { p.x = RW - 20; p.vx = -Math.abs(p.vx) * 0.4; }
    p.face = HOOP[p.team].x > p.x ? 1 : -1;
  }
  function collidePlayers() {
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = P[i], b = P[j], ja = joints(a), jb = joints(b), mx = (ja.sh.x + a.x) / 2 - (jb.sh.x + b.x) / 2, my = (ja.sh.y + a.y) / 2 - (jb.sh.y + b.y) / 2, d = Math.hypot(mx, my) || 1, min = 40 * (a.s + b.s) / 2;
      if (d < min) { const pu = (min - d) / 2, nx = mx / d; a.x += nx * pu; b.x -= nx * pu; const rv = (a.vx - b.vx) * nx; if (rv < 0) { a.vx -= rv * nx * 0.6; b.vx += rv * nx * 0.6; a.w += nx * 1.2; b.w -= nx * 1.2; } }
    }
  }
  function segHit(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1, k = clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1), cx = ax + vx * k, cy = ay + vy * k; return { cx, cy, d: Math.hypot(px - cx, py - cy) }; }
  function bounceOff(cx, cy, d, rad, vx = 0, vy = 0, e = ball.b) {
    if (d >= rad || d === 0) return false; const nx = (ball.x - cx) / d, ny = (ball.y - cy) / d;
    ball.x = cx + nx * rad; ball.y = cy + ny * rad; const rvx = ball.vx - vx, rvy = ball.vy - vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { ball.vx -= (1 + e) * vn * nx; ball.vy -= (1 + e) * vn * ny; if (-vn > 120) sfx("bounce", -vn); } return true;
  }
  function stepBall(dt) {
    const B = ball; if (B.cd > 0) B.cd -= dt;
    if (B.holder) { const p = B.holder, j = joints(p); B.x = j.hand.x; B.y = j.hand.y; B.vx = p.vx; B.vy = p.vy;
      if (p.arm > 0.82 && p.armV > 0) { const h = HOOP[p.team], dx = h.x + h.dir * 4 - B.x, dy = HOOPY - B.y, T = clamp(Math.abs(dx) / 620, Math.abs(dx) < 260 ? 0.8 : 0.55, 1.25), g = mod.g * (B.m < 0.5 ? 0.75 : 1);
        const hp = help(p.team), aim = hp === 1 ? rnd(0.95, 1.05) : rnd(0.86, 1.12); B.vx = dx / T * aim + p.vx * 0.15; B.vy = (dy - 0.5 * g * T * T) / T * (hp === 1 ? rnd(0.97, 1.03) : rnd(0.92, 1.06)); B.shot = p.team;
        if (B.m > 2) { B.vx *= 0.8; B.vy *= 0.85; }
        B.holder = null; p.hold = false; B.cd = 0.35; B.last = p.team; sfx("throw", p.team); events[events.length - 1].who = P.indexOf(p); }
      return; }
    B.vy += mod.g * (B.m < 0.5 ? 0.75 : 1) * dt; B.vx *= 1 - 0.08 * dt / Math.max(0.3, B.m); B.x += B.vx * dt; B.y += B.vy * dt; B.spin += B.vx * dt * 0.05;
    if (B.y > FLOOR - B.r) { B.y = FLOOR - B.r; if (B.vy > 80) sfx("bounce", B.vy); B.vy = -B.vy * B.b; B.vx *= mod.ice ? 0.99 : 0.9; }
    if (B.x < LW + B.r) { B.x = LW + B.r; B.vx = Math.abs(B.vx) * B.b; } if (B.x > RW - B.r) { B.x = RW - B.r; B.vx = -Math.abs(B.vx) * B.b; }
    if (B.y < 20 + B.r) { B.y = 20 + B.r; B.vy = Math.abs(B.vy) * B.b; }
    if (B.shot != null) { const h = HOOP[B.shot], dx = h.x - B.x; if (B.vy > 0 && Math.abs(dx) < RIM * 2.6 && B.y < HOOPY + 4 && B.y > HOOPY - 220) { B.vx += dx * 7 * help(B.shot) * dt * 2; B.vx *= 1 - 1.5 * dt; } if (B.y > HOOPY + 60) B.shot = null; }
    for (const [team, h] of HOOP.entries()) {
      const front = h.x - h.dir * RIM, back = h.x + h.dir * (RIM + 4);
      if (B.vy > -60) bounceOff(front, HOOPY, Math.hypot(B.x - front, B.y - HOOPY), B.r + 4);
      const bb = segHit(B.x, B.y, back + h.dir * 10, HOOPY - 110, back + h.dir * 10, HOOPY + 20); bounceOff(bb.cx, bb.cy, bb.d, B.r + 5);
      if (B.vy > 0 && Math.abs(B.x - h.x) < RIM - B.r * 0.4 && B.y > HOOPY - 6 && B.y - B.vy * dt <= HOOPY - 6) return scored(team);
    }
    const spd = Math.hypot(B.vx, B.vy), low = B.y > FLOOR - B.r - 60;
    if (B.cd <= 0 && spd < 520 && B.y > FLOOR - 260 && B.last !== -2) { let best = null, bd = 240, bh = 1; for (const p of P) { const j = joints(p), d = Math.hypot(B.x - j.hand.x, B.y - j.hand.y) / help(p.team); if (d < bd) { bd = d; best = j.hand; bh = help(p.team); } }
      if (best) { bd *= bh; const k = (1 - bd / 240) * 2200 * bh * dt; B.vx += (best.x - B.x) / bd * k; B.vy += (best.y - B.y) / bd * k; } }
    B.idle = low && spd < 260 ? (B.idle || 0) + dt : 0;
    if (B.idle > 1.1) { B.idle = 0; B.vy = -720; B.vx = (640 - B.x) * 0.6; sfx("pop"); burst(B.x, B.y, ["#fff", "#ffd23f"], 12, 200); }
    for (const p of P) {
      if (B.shot === p.team) continue;
      const j = joints(p), body = segHit(B.x, B.y, p.x, p.y - 10, j.sh.x, j.sh.y);
      bounceOff(body.cx, body.cy, body.d, B.r + 13 * p.s, p.vx, p.vy, 0.5);
      bounceOff(j.head.x, j.head.y, Math.hypot(B.x - j.head.x, B.y - j.head.y), B.r + 14 * p.s, p.vx, p.vy, 0.6);
      const hp = help(p.team), scoop = low && spd < 520 && (body.d < B.r + 34 * p.s * hp || Math.hypot(B.x - p.x, B.y - (p.y - 20)) < B.r + 44 * p.s * hp);
      if (B.cd <= 0 && (Math.hypot(B.x - j.hand.x, B.y - j.hand.y) < B.r + (hp === 1 ? 40 : 26) * p.s || scoop)) {
        if (B.holder && B.holder !== p) continue;
        B.holder = p; p.hold = true; B.cd = 0.2; B.last = p.team; B.shot = null; sfx("grab", p.team); events[events.length - 1].who = P.indexOf(p); break;
      }
    }
  }
  function scored(team) {
    score[team]++; netK[team] = 1; sfx("swish", team); shake = Math.max(shake, 10); flash = { t: 0, team }; burst(HOOP[team].x, HOOPY + 20, [COL[team][0], "#fff", "#ffd23f"], 30, 420);
    if (score[team] >= 5) { winner = team; mode = "won"; t = 0; sfx("buzzer"); return; }
    mode = "scored"; t = 0;
  }
  function strips() {
    const B = ball; if (!B.holder) return;
    for (const p of P) if (p.team !== B.holder.team) { const j = joints(p); if (Math.hypot(B.x - j.hand.x, B.y - j.hand.y) < B.r + 12 && p.arm > 0.3) { B.holder.hold = false; B.holder = null; B.vy = -300; B.vx = (B.x < j.hand.x ? -1 : 1) * 220; B.cd = 0.25; sfx("steal", p.team); events[events.length - 1].who = P.indexOf(p); return; } }
  }
  function update(dt) {
    t += dt; netK = netK.map((k) => Math.max(0, k - dt * 1.4));
    dt = Math.min(dt, 1 / 30);
    if (banner && (banner.t += dt) > 2.2) banner = null;
    if (mode === "scored") { for (const p of P) stepPlayer(p, dt); return; }   // (the next point is a new run)
    if (mode === "won") { for (const p of P) stepPlayer(p, dt); return; }
    if (wait > 0) { wait -= dt; return; }
    for (let k = 0; k < 2; k++) { const h = dt / 2; for (const p of P) stepPlayer(p, h); collidePlayers(); stepBall(h); strips(); }
  }
  // ---- go
  newPoint(o.mod || "normal");
  if (!o.fresh) { banner = null; wait = 0; events.length = 0; }
  if (o.setup) o.setup({ P, ball, joints, set: (k, v) => { if (k === "t") t = v; } });
  const DT = 1 / 60, frames = [], held = [0, 0], pr = (o.presses || []).map((x) => ({ t: x[0], team: x[1], hold: x[2] ?? 0.2, on: false, off: false }));
  const snap = () => ({ time: S.time, mode, t, wait, score: score.slice(), mod: mod.id, winner, flash: flash && { ...flash }, banner: banner && { ...banner }, netK: netK.slice(), shake, press: press.slice(),
    P: P.map((p) => ({ team: p.team, k: p.k, x: p.x, y: p.y, a: p.a, arm: p.arm, ground: p.ground, s: p.s, L: p.L, face: p.face, hold: p.hold })),
    ball: { x: ball.x, y: ball.y, r: ball.r, spin: ball.spin, vx: ball.vx, vy: ball.vy, held: !!ball.holder }, parts: parts.map((q) => ({ ...q })) });
  frames.push(snap());
  const N = Math.round(o.T / DT); let doneAt = null;
  for (let i = 0; i < N; i++) {
    for (const q of pr) { if (!q.on && S.time >= q.t) { q.on = true; push(q.team); held[q.team]++; } if (q.on && !q.off && S.time >= q.t + q.hold) { q.off = true; if (--held[q.team] <= 0) { held[q.team] = 0; release(q.team); } } }
    update(DT); S.time += DT;
    for (let j = parts.length - 1; j >= 0; j--) { const q = parts[j]; q.life += DT; if (q.life > q.max) { parts.splice(j, 1); continue; } q.vy += q.gr * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.vx *= 0.99; }
    shake = Math.max(0, shake - 60 * DT); if (flash) flash.t += DT;
    frames.push(snap());
    if ((mode === "scored" || mode === "won") && doneAt == null) doneAt = S.time;
    if (doneAt != null && S.time - doneAt > (o.stopAfterScore ?? 2.4)) break;
  }
  const at = (tt) => { const f = clamp(tt / DT, 0, frames.length - 1), i = Math.floor(f), k = f - i, a = frames[i], b = frames[Math.min(frames.length - 1, i + 1)]; if (k < 0.01 || a === b) return a;
    const L = (x, y) => x + (y - x) * k; return { ...a, t: L(a.t, b.t), P: a.P.map((p, n) => ({ ...p, x: L(p.x, b.P[n].x), y: L(p.y, b.P[n].y), a: L(p.a, b.P[n].a), arm: L(p.arm, b.P[n].arm) })),
      ball: { ...a.ball, x: L(a.ball.x, b.ball.x), y: L(a.ball.y, b.ball.y), spin: L(a.ball.spin, b.ball.spin) } }; };
  const evAt = (kind, n = 0) => { const e = events.filter((x) => x.kind === kind)[n]; return e ? e.t : null; };
  return { frames, events, at, evAt, scoredAt: doneAt, score, T: S.time, last: frames[frames.length - 1] };
}

// ------------------------------------------------------------------ drawing (the game's draw code, from a snapshot)
const FD = '"Lilita One", Impact, sans-serif', FB = "Nunito, system-ui, sans-serif";
function rr(g, x, y, w, h, r, f) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); }
function tx(g, s, x, y, font, c, al = "center", st) { g.font = font; g.textAlign = al; g.textBaseline = "middle"; if (st) { g.lineJoin = "round"; g.lineWidth = st[1]; g.strokeStyle = st[0]; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); }
const SKIN = ["#f0c8a0", "#c88a5a", "#8a5a3a", "#ffe0c0", "#e0a878", "#6a4028"], CROWD = ["#ff7a1a", "#29a8ff", "#ffd23f", "#e8e8e8", "#ff5fa2", "#7ad86a", "#9a6aff"];
const V = { x0: 0, x1: GW, y0: 0, y1: GH };
function court(g, S) {
  const v = V, W = v.x1 - v.x0, mod = MODS.find((m) => m.id === S.mod), ice = mod && mod.ice, t = S.t, mode = S.mode;
  const wall = g.createLinearGradient(0, 0, 0, FLOOR); wall.addColorStop(0, "#121a36"); wall.addColorStop(0.45, "#1e2c5a"); wall.addColorStop(1, "#30478a"); g.fillStyle = wall; g.fillRect(v.x0, v.y0, W, FLOOR - v.y0);
  for (let row = 0; row < 4; row++) {
    const y = 96 + row * 34, dk = 0.55 + row * 0.15; g.fillStyle = `rgba(10,14,34,${0.75 - row * 0.12})`; g.fillRect(v.x0, y - 22, W, 34);
    for (let i = -2; i < 96; i++) { const x = i * 14 + (row % 2) * 7, h = (i * 7 + row * 13) % 17, cheer = (mode === "scored" || mode === "won") && h % 2, hop = cheer ? -Math.abs(Math.sin(t * 13 + i)) * 7 : Math.sin(t * 2 + i * 1.7) * 0.8;
      g.globalAlpha = dk; g.fillStyle = CROWD[h % 7]; g.beginPath(); g.roundRect(x - 5, y - 4 + hop, 11, 14, [5, 5, 0, 0]); g.fill();
      g.fillStyle = SKIN[h % 6]; g.beginPath(); g.arc(x, y - 9 + hop, 4.6, 0, 7); g.fill();
      if (cheer) { g.fillRect(x - 7, y - 16 + hop, 2, 9); g.fillRect(x + 5, y - 16 + hop, 2, 9); } }
    g.globalAlpha = 1; g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(v.x0, y + 11, W, 2);
  }
  g.fillStyle = "#0a0e20"; g.fillRect(v.x0, 226, W, 14); g.fillStyle = "#ffd23f"; g.fillRect(v.x0, 238, W, 3);
  for (let i = 0; i < 8; i++) { const x = 90 + i * 160, c = COL[i % 2][0]; g.fillStyle = c; g.beginPath(); g.moveTo(x - 22, 241); g.lineTo(x + 22, 241); g.lineTo(x, 286 + Math.sin(t * 2 + i) * 3); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x - 22, 241, 44, 4); }
  g.save(); g.globalCompositeOperation = "lighter"; for (const [x, a] of [[240, 0.07], [640, 0.09], [1040, 0.07]]) { const gr = g.createLinearGradient(0, 0, 0, FLOOR); gr.addColorStop(0, `rgba(180,210,255,${a * 1.6})`); gr.addColorStop(1, "rgba(180,210,255,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 30, 0); g.lineTo(x + 230, FLOOR); g.lineTo(x - 230, FLOOR); g.fill(); } g.restore();
  const adY = FLOOR - 46; g.fillStyle = "#0a0c18"; g.fillRect(v.x0, adY, W, 46);
  const ads = ["FLOP HOOPS", "PULSEBOX", "SLAM CITY", "BOING", "HOOP DREAMS"], off = (t * 30) % 260;
  g.save(); g.beginPath(); g.rect(v.x0, adY + 4, W, 38); g.clip(); for (let i = -1; i < 7; i++) { const x = i * 260 - off + 20; g.fillStyle = i % 2 ? "#14306a" : "#5a1a0a"; g.fillRect(x, adY + 4, 252, 38); tx(g, ads[(i + 10) % 5], x + 126, adY + 24, `24px ${FD}`, i % 2 ? "#7ac8ff" : "#ffb07a"); } g.restore();
  g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(v.x0, adY + 4, W, 2);
  const fl = g.createLinearGradient(0, FLOOR, 0, 720); fl.addColorStop(0, ice ? "#d8f2ff" : "#e8aa66"); fl.addColorStop(1, ice ? "#8ac8f0" : "#b0702e"); g.fillStyle = fl; g.fillRect(v.x0, FLOOR, W, v.y1 - FLOOR);
  if (!ice) for (let i = -2; i < 44; i++) { const x = i * 32; g.fillStyle = i % 3 === 0 ? "rgba(120,60,20,.10)" : i % 3 === 1 ? "rgba(255,220,170,.07)" : "rgba(0,0,0,0)"; g.beginPath(); g.moveTo(x, FLOOR); g.lineTo(x + 32, FLOOR); g.lineTo(x + 32 - 40, 720); g.lineTo(x - 40, 720); g.fill(); }
  g.strokeStyle = ice ? "rgba(255,255,255,.5)" : "rgba(90,50,20,.28)"; g.lineWidth = 1.5; for (let x = 0; x < 1300; x += 32) { g.beginPath(); g.moveTo(x, FLOOR); g.lineTo(x - 40, 720); g.stroke(); }
  for (const [team, h] of HOOP.entries()) { const kx = h.x; g.fillStyle = ice ? "rgba(120,180,230,.25)" : "rgba(140,50,10,.22)"; g.beginPath(); g.moveTo(kx - 150 * h.dir, FLOOR + 8); g.lineTo(kx + 120 * h.dir, FLOOR + 8); g.lineTo(kx + 150 * h.dir, 712); g.lineTo(kx - 210 * h.dir, 712); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.stroke(); g.fillStyle = COL[1 - team][0]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(kx - 15 * h.dir, FLOOR + 40, 40, 10, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.beginPath(); g.ellipse(kx, FLOOR + 60, 380, 52, 0, h.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.dir > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 3; g.beginPath(); g.ellipse(640, FLOOR + 56, 120, 36, 0, 0, 7); g.stroke(); g.fillStyle = "rgba(255,210,63,.35)"; g.beginPath(); g.ellipse(640, FLOOR + 56, 60, 18, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(v.x0, FLOOR, W, 4); g.fillRect(638, FLOOR, 4, 110);
  const sh = g.createLinearGradient(0, FLOOR, 0, FLOOR + 50); sh.addColorStop(0, "rgba(255,255,255,.22)"); sh.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sh; g.fillRect(v.x0, FLOOR + 4, W, 50);
  for (const [team, h] of HOOP.entries()) {
    const back = h.x + h.dir * (RIM + 14), pole = h.x + h.dir * 96;
    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(pole, FLOOR + 6, 40, 7, 0, 0, 7); g.fill();
    g.fillStyle = "#3a4050"; g.fillRect(pole - 9, HOOPY - 60, 18, FLOOR - HOOPY + 60); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(pole - 6, HOOPY - 60, 4, FLOOR - HOOPY + 60);
    g.fillStyle = COL[1 - team][0]; g.beginPath(); g.roundRect(pole - 16, FLOOR - 120, 32, 120, 6); g.fill(); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(pole + (h.dir > 0 ? 6 : -16), FLOOR - 120, 10, 120);
    g.fillStyle = "#3a4050"; g.fillRect(Math.min(pole, back), HOOPY - 50, Math.abs(pole - back), 10);
    g.fillStyle = "rgba(220,240,255,.35)"; g.fillRect(back - 8, HOOPY - 128, 16, 150); g.strokeStyle = "#f4f6fa"; g.lineWidth = 3; g.strokeRect(back - 8, HOOPY - 128, 16, 150);
    g.fillStyle = COL[1 - team][0]; g.fillRect(back - 5, HOOPY - 56, 10, 40);
  }
}
function hoopFront(g, S) {
  for (const [team, h] of HOOP.entries()) {
    const k = S.netK[team], sway = Math.sin(S.t * 30) * 6 * k, drop = 10 * k;
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2;
    for (let i = 0; i <= 6; i++) { const x0 = h.x - RIM + i * RIM / 3, x1 = h.x - RIM * 0.55 + i * RIM * 0.55 / 3 + sway; g.beginPath(); g.moveTo(x0, HOOPY); g.quadraticCurveTo((x0 + x1) / 2 + sway * 0.5, HOOPY + 30, x1, HOOPY + 54 + drop); g.stroke(); }
    for (let r = 1; r <= 3; r++) { const yy = HOOPY + r * (17 + drop / 3); g.beginPath(); g.moveTo(h.x - RIM + r * 5 + sway * r / 3, yy); g.lineTo(h.x + RIM - r * 5 + sway * r / 3, yy); g.stroke(); }
    const rg = g.createLinearGradient(0, HOOPY - 5, 0, HOOPY + 5); rg.addColorStop(0, "#ff8a4a"); rg.addColorStop(1, "#c8300a"); g.fillStyle = rg; g.beginPath(); g.roundRect(h.x - RIM - 5, HOOPY - 5, RIM * 2 + 10, 10, 5); g.fill(); g.strokeStyle = "#6a1a0a"; g.lineWidth = 1.5; g.stroke();
  }
}
function jointsOf(p) { const ux = Math.sin(p.a), uy = -Math.cos(p.a), L = p.L; const sh = { x: p.x + ux * L * 0.78, y: p.y + uy * L * 0.78 }, head = { x: p.x + ux * (L + 14 * p.s), y: p.y + uy * (L + 14 * p.s) };
  const aa = p.a + Math.PI - p.face * (0.35 + p.arm * 2.6), al = 58 * p.s, hand = { x: sh.x + Math.sin(aa) * al, y: sh.y - Math.cos(aa) * al }; return { sh, head, hand, ux, uy }; }
function drawPlayer(g, p, refl) {
  const j = jointsOf(p), [c, dark, light] = COL[p.team], s = p.s, O = "#141420";
  g.lineCap = "round";
  if (!refl) { const hgt = clamp((FLOOR - p.y) / 300, 0, 1); g.fillStyle = `rgba(0,0,0,${0.28 - hgt * 0.18})`; g.beginPath(); g.ellipse(p.x + j.ux * 20, FLOOR + 5, (34 - hgt * 14) * s, 7, 0, 0, 7); g.fill(); }
  const hip = { x: p.x + j.ux * p.L * 0.32, y: p.y + j.uy * p.L * 0.32 }, mid = { x: p.x + j.ux * p.L * 0.45, y: p.y + j.uy * p.L * 0.45 }, feet = [-1, 1].map((k) => ({ x: p.x + k * 10 * s + (p.ground ? 0 : k * 6), y: p.y }));
  const line = (a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); };
  for (const f of feet) line(hip, f, 12 * s + 5, O);
  line(hip, mid, 30 * s + 5, O); line(mid, j.sh, 32 * s + 5, O); line(j.sh, j.hand, 11 * s + 5, O);
  g.fillStyle = O; g.beginPath(); g.arc(j.head.x, j.head.y, 16 * s + 2.5, 0, 7); g.fill();
  for (const f of feet) { g.beginPath(); g.ellipse(f.x + p.face * 4, f.y - 2, 10 * s + 2.5, 6 * s + 2.5, 0, 0, 7); g.fill(); }
  for (const f of feet) { line(hip, f, 12 * s, "#f0b888"); line({ x: f.x + (hip.x - f.x) * 0.22, y: f.y + (hip.y - f.y) * 0.22 }, f, 12 * s, "#f4f4f4"); }
  for (const f of feet) { g.fillStyle = c; g.beginPath(); g.ellipse(f.x + p.face * 4, f.y - 2, 10 * s, 6 * s, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(f.x + p.face * 4 - 8 * s, f.y + 1, 16 * s, 2); }
  line(hip, mid, 30 * s, dark); line(mid, j.sh, 32 * s, c);
  g.strokeStyle = light; g.lineWidth = 3; g.beginPath(); g.moveTo(mid.x - j.uy * 14 * s, mid.y + j.ux * 14 * s); g.lineTo(mid.x + j.uy * 14 * s, mid.y - j.ux * 14 * s); g.stroke();
  g.save(); g.translate((p.x + j.ux * p.L * 0.6 + j.sh.x) / 2, (p.y + j.uy * p.L * 0.6 + j.sh.y) / 2); g.rotate(p.a); tx(g, String(p.k ? 7 : 23), 0, 0, `${18 * s}px ${FD}`, light, "center", [dark, 3]); g.restore();
  g.fillStyle = p.team ? "#c88a5a" : "#f0c090"; if (p.k) g.fillStyle = p.team ? "#f0c8a0" : "#8a5a3a"; g.beginPath(); g.arc(j.head.x, j.head.y, 16 * s, 0, 7); g.fill();
  g.save(); g.translate(j.head.x, j.head.y); g.rotate(p.a);
  g.fillStyle = ["#3a2210", "#1a1a1a", "#e8b84a", "#6a3a1a"][p.team * 2 + p.k]; g.beginPath(); g.arc(0, -3 * s, 16 * s, Math.PI * 1.05, Math.PI * 1.95); g.fill(); if (p.k) { g.beginPath(); g.arc(-p.face * 9 * s, -12 * s, 7 * s, 0, 7); g.fill(); }
  g.fillStyle = light; g.fillRect(-16 * s, -8 * s, 32 * s, 5 * s);
  g.fillStyle = "#fff"; g.beginPath(); g.arc(p.face * 6 * s, 0, 3.4 * s, 0, 7); g.fill(); g.fillStyle = "#141420"; g.beginPath(); g.arc(p.face * 7 * s, 0, 1.8 * s, 0, 7); g.fill();
  g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(p.face * 5 * s - 4, 8 * s, 8 * s, 2 * s); g.fillStyle = "rgba(255,120,120,.35)"; g.beginPath(); g.arc(p.face * 3 * s, 5 * s, 3 * s, 0, 7); g.fill();
  g.restore();
  line(j.sh, j.hand, 11 * s, p.team ? "#c88a5a" : "#f0c090"); line(j.sh, { x: j.sh.x + (j.hand.x - j.sh.x) * 0.35, y: j.sh.y + (j.hand.y - j.sh.y) * 0.35 }, 13 * s, c);
  line({ x: j.sh.x + (j.hand.x - j.sh.x) * 0.78, y: j.sh.y + (j.hand.y - j.sh.y) * 0.78 }, { x: j.sh.x + (j.hand.x - j.sh.x) * 0.86, y: j.sh.y + (j.hand.y - j.sh.y) * 0.86 }, 12 * s, light);
}
function drawBall(g, S) {
  const B = S.ball, beach = S.mod === "beach", bowl = S.mod === "bowling", sp = Math.hypot(B.vx, B.vy);
  if (sp > 700 && !B.held) { for (let i = 1; i <= 5; i++) { g.fillStyle = `rgba(255,${beach ? 255 : 160},60,${0.16 - i * 0.025})`; g.beginPath(); g.arc(B.x - B.vx * i * 0.012, B.y - B.vy * i * 0.012, B.r * (1 - i * 0.1), 0, 7); g.fill(); } }
  g.fillStyle = "rgba(0,0,0,.2)"; g.beginPath(); g.ellipse(B.x, FLOOR + 4, B.r * clamp(1 - (FLOOR - B.y) / 900, 0.3, 1), 5, 0, 0, 7); g.fill();
  g.save(); g.translate(B.x, B.y); g.rotate(B.spin);
  if (beach) { for (let i = 0; i < 6; i++) { g.fillStyle = ["#ff4a4a", "#fff", "#3a8aff", "#fff", "#ffd23f", "#fff"][i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, B.r, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.fill(); } }
  else { g.fillStyle = bowl ? "#3a2a6a" : "#f07020"; g.beginPath(); g.arc(0, 0, B.r, 0, 7); g.fill(); g.strokeStyle = bowl ? "#1a1030" : "#5a2a0a"; g.lineWidth = 2.5;
    if (bowl) { g.fillStyle = "#1a1030"; for (const [a, b] of [[-5, -6], [4, -7], [0, 2]]) { g.beginPath(); g.arc(a, b, 3, 0, 7); g.fill(); } }
    else { g.beginPath(); g.moveTo(-B.r, 0); g.lineTo(B.r, 0); g.moveTo(0, -B.r); g.lineTo(0, B.r); g.stroke(); g.beginPath(); g.arc(-B.r * 1.25, 0, B.r * 0.9, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(B.r * 1.25, 0, B.r * 0.9, Math.PI - 0.8, Math.PI + 0.8); g.stroke(); } }
  g.fillStyle = "rgba(255,255,255,.3)"; g.beginPath(); g.arc(-B.r * 0.35, -B.r * 0.35, B.r * 0.35, 0, 7); g.fill();
  g.restore();
}
function scoreboard(g, S) {
  rr(g, 496, 4, 288, 66, 14, "#0a0c18"); rr(g, 500, 8, 280, 58, 12, "#1a1e34"); rr(g, 510, 16, 110, 42, 8, COL[0][0]); rr(g, 660, 16, 110, 42, 8, COL[1][0]); rr(g, 510, 16, 110, 16, [8, 8, 0, 0], "rgba(255,255,255,.18)"); rr(g, 660, 16, 110, 16, [8, 8, 0, 0], "rgba(255,255,255,.18)");
  tx(g, String(S.score[0]), 565, 38, `34px ${FD}`, "#fff"); tx(g, String(S.score[1]), 715, 38, `34px ${FD}`, "#fff"); tx(g, "to 5", 640, 38, `16px ${FD}`, "#9fb0d0");
  tx(g, "P1  (W)", 420, 38, `22px ${FD}`, COL[0][0], "right"); tx(g, "P2  (↑)", 860, 38, `22px ${FD}`, COL[1][0], "left");
}
const BT = { cpu: { x: 340, y: 380, w: 600, h: 96 }, two: { x: 340, y: 496, w: 600, h: 96 } };
// the game's menu (hover: "two" lifts the two-player button)
export function drawMenu(g, tt, hover = null) {
  court(g, { mod: "normal", t: tt, mode: "menu", netK: [0, 0] }); g.fillStyle = "rgba(10,14,30,.55)"; g.fillRect(0, 0, GW, GH);
  tx(g, "FLOP HOOPS", 640, 150, `110px ${FD}`, "#ffd23f", "center", ["#1a1a2a", 14]);
  tx(g, "One button. Floppy players. Random rules.", 640, 236, `800 24px ${FB}`, "#fff");
  tx(g, "Every point the game changes: beach ball, moon gravity, ice floor...", 640, 280, `700 19px ${FB}`, "#cfd8f0");
  for (const [k, b] of Object.entries(BT)) { const hv = hover === k; rr(g, b.x, b.y + 6, b.w, b.h, 18, "rgba(0,0,0,.35)"); rr(g, b.x, b.y + (hv ? 3 : 0), b.w, b.h, 18, k === "cpu" ? "#ff7a1a" : "#29a8ff"); tx(g, k === "cpu" ? "1 PLAYER  vs  CPU" : "2 PLAYERS  ·  ONE DEVICE", 640, b.y + 40 + (hv ? 3 : 0), `38px ${FD}`, "#fff", "center", ["rgba(0,0,0,.25)", 6]); tx(g, k === "cpu" ? "Your button: W, Space, or tap anywhere" : "P1: W or tap left  ·  P2: Up arrow or tap right", 640, b.y + 74 + (hv ? 3 : 0), `800 17px ${FB}`, "#fff"); }
}
// one frame of play. o.hint: the two-player hint along the bottom (the game shows it on the first point)
export function drawGame(g, S, o = {}) {
  g.save(); g.fillStyle = "#1a2a48"; g.fillRect(0, 0, GW, GH);
  if (S.shake > 0) { const h = Math.sin(S.time * 91.7) * 0.5, k = Math.cos(S.time * 77.3) * 0.5; g.translate(h * S.shake, k * S.shake); }
  court(g, S);
  const mod = MODS.find((m) => m.id === S.mod);
  g.save(); g.beginPath(); g.rect(0, FLOOR + 4, GW, 720); g.clip(); g.translate(0, FLOOR * 2 + 8); g.scale(1, -1); g.globalAlpha = mod.ice ? 0.3 : 0.16; for (const p of S.P) drawPlayer(g, p, true); drawBall(g, S); g.restore(); g.globalAlpha = 1;
  for (const p of S.P) drawPlayer(g, p); drawBall(g, S); hoopFront(g, S); scoreboard(g, S);
  if (S.banner) { const a = Math.min(1, S.banner.t * 4, (2.2 - S.banner.t) * 3); g.globalAlpha = Math.max(0, a); rr(g, 390, 250, 500, 120, 18, "rgba(10,14,30,.85)"); tx(g, S.banner.name.toUpperCase(), 640, 296, `48px ${FD}`, "#ffd23f"); tx(g, S.banner.sub, 640, 340, `800 20px ${FB}`, "#fff"); g.globalAlpha = 1; }
  if (S.mode === "scored" || S.mode === "won") { const tm = S.flash.team, w = S.mode !== "scored"; tx(g, w ? `PLAYER ${tm + 1} WINS!` : "BUCKET!", 640, 200, `${w ? 96 : 84}px ${FD}`, COL[tm][0], "center", ["#141420", 12]); }
  if (S.wait > 0 && S.mode === "play") tx(g, S.wait > 0.7 ? "READY" : "GO!", 640, 420, `64px ${FD}`, "#fff", "center", ["#141420", 10]);
  if (o.hint) tx(g, "P1: W or tap the left half  ·  P2: Up arrow or tap the right half", 640, 690, `800 18px ${FB}`, "#fff", "center", ["rgba(0,0,0,.5)", 5]);
  for (const q of S.parts) { g.globalAlpha = 1 - q.life / q.max; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s / 2, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.restore();
}
