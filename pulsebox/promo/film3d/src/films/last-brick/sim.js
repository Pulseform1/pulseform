// LAST BRICK: Brick Blitz's own rules, run offline for the film (brick-blitz.js: buildLevel, stepBall, dmg/kill, blast,
// the paddle bounce angle, the speed rule and the bot). A run records every brick hit, break and blast with its game time,
// and the ball and paddle at 120 frames a second, so a shot can show any moment of it.
export const W = 1280, PY = 662, COLS = 12, BW = 92, BH = 32, GAP = 6, ROWH = BH + GAP, TOP = 100, LEFT = (W - COLS * (BW + GAP) + GAP) / 2, CEIL = 52, WALL = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function brick(r, c, t = "n", hp = 1, hue = 200, mv = null) { return { r, c, t, hp, max: hp, hue: Math.round(hue / 6) * 6, x: LEFT + c * (BW + GAP), y: TOP + r * ROWH, w: BW, mv }; }
export const padW = (level, wide = false, zap = false) => Math.max(132, 178 - level * 2.4) * (wide ? 1.5 : 1) * (zap ? 0.62 : 1);
export const speedOf = (level, tLevel, slow = false) => Math.min(860, 440 + level * 17 + Math.min(70, tLevel * 1.4)) * (slow ? 0.62 : 1);

// o: { level, bricks, ball: {x, y, vx, vy} | null (served on the paddle), pad: x, T, tLevel0, fire, seed, aim: (bricks) => brick, launchAt }
export function run(o) {
  let s = o.seed || 7; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const level = o.level, bricks = o.bricks.map((b, i) => ({ ...b, id: i, dead: 0 })), ev = [], frames = [];
  const pad = { x: o.pad ?? 640, tx: o.pad ?? 640, w: padW(level, o.wide, o.zap), vx: 0 };
  let tLevel = o.tLevel0 ?? 30, t = 0, combo = 0, score = o.score0 ?? 0, booms = [], botAim = null;
  const balls = [o.ball ? { ...o.ball, r: 11 } : { x: pad.x, y: PY - 12, vx: 0, vy: 0, r: 11, stuck: 1, off: 0 }];
  const speed = () => speedOf(level, tLevel, o.slow);
  const add = (n, why, x, y) => { score += n; ev.push({ t, k: "pts", n, why, score, x, y }); };
  const dmg = (b, n, sx, sy, vx = 0, vy = 0, fire = false, by = "ball") => {
    if (b.dead) return;
    if (b.t === "s" && !fire) { ev.push({ t, k: "clank", id: b.id }); return; }
    b.hp -= n; ev.push({ t, k: "hit", id: b.id, hp: Math.max(0, b.hp), by });
    if (b.hp > 0) return;
    b.dead = t; combo++; const pts = (b.t === "g" ? 3 : b.t === "s" ? 2 : 1) + Math.floor(combo / 8); add(pts, "brick", b.x + b.w / 2, b.y + BH / 2);
    ev.push({ t, k: "break", id: b.id, sx, sy, vx, vy, by, combo });
    if (b.t === "x") booms.push({ x: b.x + b.w / 2, y: b.y + BH / 2, t: 0.1, src: b.id });
  };
  const blast = (x, y, src) => { ev.push({ t, k: "blast", x, y, src }); for (const q of bricks) if (!q.dead && q.t !== "s" && Math.abs(q.x + q.w / 2 - x) < 150 && Math.abs(q.y + BH / 2 - y) < 62) dmg(q, 3, x, y, 0, 0, false, "blast"); };
  const launch = () => { for (const b of balls) if (b.stuck) { const a = b.off ? clamp(b.off / (pad.w / 2), -1, 1) * 0.95 : (rnd() - 0.5) * 0.6, sp = speed(); b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; b.stuck = 0; b.y = PY - b.r - 2; ev.push({ t, k: "launch" }); } };
  const stepBall = (b, sd) => {
    b.x += b.vx * sd; b.y += b.vy * sd;
    if (b.x < WALL + b.r) { b.x = WALL + b.r; b.vx = Math.abs(b.vx); ev.push({ t, k: "wall" }); }
    if (b.x > W - WALL - b.r) { b.x = W - WALL - b.r; b.vx = -Math.abs(b.vx); ev.push({ t, k: "wall" }); }
    if (b.y < CEIL + b.r) { b.y = CEIL + b.r; b.vy = Math.abs(b.vy); ev.push({ t, k: "wall" }); }
    const fire = !!o.fire, pw = pad.w;
    if (b.vy > 0 && b.y + b.r >= PY && b.y - b.r < PY + 20 && Math.abs(b.x - pad.x) < pw / 2 + b.r) {
      const off = clamp((b.x - pad.x) / (pw / 2), -1, 1), sp = speed(), a = clamp(off * 1.08 + clamp(pad.vx / 4000, -0.15, 0.15), -1.15, 1.15);
      b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; b.y = PY - b.r; combo = 0; ev.push({ t, k: "pad", x: b.x });
      if (o.catch) { b.stuck = 1; b.off = b.x - pad.x; b.vx = b.vy = 0; ev.push({ t, k: "caught", off: b.off }); }
      return;
    }
    for (const br of bricks) {
      if (br.dead || b.x + b.r < br.x || b.x - b.r > br.x + br.w || b.y + b.r < br.y || b.y - b.r > br.y + BH) continue;
      const cx = clamp(b.x, br.x, br.x + br.w), cy = clamp(b.y, br.y, br.y + BH), dx = b.x - cx, dy = b.y - cy;
      if (dx * dx + dy * dy < b.r * b.r || (dx === 0 && dy === 0)) {
        if (!fire) { if (dx === 0 && dy === 0) b.vy = -b.vy; else if (Math.abs(dx) > Math.abs(dy)) { b.vx = Math.sign(dx) * Math.abs(b.vx); b.x = cx + Math.sign(dx) * b.r; } else { b.vy = Math.sign(dy) * Math.abs(b.vy); b.y = cy + Math.sign(dy) * b.r; } }
        dmg(br, fire ? 3 : 1, cx, cy, b.vx, b.vy, fire); if (!fire) break;
      }
    }
  };
  // the game's bot: go to where the ball will come down, offset to send it at the chosen brick
  const bot = (dt) => {
    let best = null, bt = 1e9; for (const b of balls) if (!b.stuck && b.vy > 0) { const tt = (PY - b.r - b.y) / b.vy; if (tt < bt) { bt = tt; best = b; } }
    let tx = pad.x;
    if (best) { let x = best.x + best.vx * bt; const lo = WALL + best.r, span = W - 2 * lo; x -= lo; x = ((x % (2 * span)) + 2 * span) % (2 * span); x = (x > span ? 2 * span - x : x) + lo;
      const live = bricks.filter((q) => !q.dead && q.t !== "s"); if (o.aim) botAim = o.aim(live, t) || botAim; else if (!botAim || botAim.dead || rnd() < 0.006) botAim = live[Math.floor(rnd() * live.length)] || null;
      let off = 0; if (botAim && !botAim.dead) { const ax = botAim.x + BW / 2, ay = botAim.y + BH / 2; off = clamp(Math.atan2(ax - x, PY - ay) / 1.08, -0.75, 0.75); }
      tx = x - off * pad.w / 2 * 0.9 + (o.wobble ?? 0) * Math.sin(t * 1.7) * 6; }
    if (o.padPath) tx = o.padPath(t, tx);
    pad.tx = clamp(tx, pad.w / 2 + WALL, W - WALL - pad.w / 2); const ox = pad.x; pad.x += clamp(pad.tx - pad.x, -1150 * dt, 1150 * dt); pad.vx = (pad.x - ox) / dt;
  };
  const DT = 1 / 120;
  const snap = () => frames.push({ t, pad: pad.x, balls: balls.map((b) => [b.x, b.y, b.stuck ? 1 : 0]), score });
  snap();
  while (t < o.T) {
    bot(DT); tLevel += DT;
    if (o.launchAt != null && t >= o.launchAt && balls.some((b) => b.stuck)) launch();
    for (const b of balls) if (b.stuck) { b.x = pad.x + b.off; b.y = PY - b.r - 1; }
    const sp = speed(), n = Math.max(1, Math.ceil(sp * DT / 5));
    for (let k = 0; k < n; k++) for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; if (b.stuck) continue; stepBall(b, DT / n); if (b.y > 760) { ev.push({ t, k: "lost" }); balls.splice(i, 1); } }
    for (const b of balls) if (!b.stuck) { const v = Math.hypot(b.vx, b.vy) || 1, k2 = (v + (sp - v) * Math.min(1, DT * 4)) / v; b.vx *= k2; b.vy *= k2; if (Math.abs(b.vy) < sp * 0.28) { b.vy = Math.sign(b.vy || -1) * sp * 0.28; b.vx = Math.sign(b.vx || 1) * Math.sqrt(Math.max(0, sp * sp - b.vy * b.vy)); } }
    t += DT;
    for (const q of booms) if ((q.t -= DT) <= 0) { q.done = 1; blast(q.x, q.y, q.src); }
    booms = booms.filter((q) => !q.done);
    snap();
    if (o.stop && o.stop(ev, t)) break;
  }
  // brick state at game time g: { alive list with hp and hit flash }
  const at = (g) => { const i = clamp(Math.floor(g * 120), 0, frames.length - 1), f = frames[i], f2 = frames[Math.min(frames.length - 1, i + 1)], u = clamp(g * 120 - i, 0, 1);
    return { pad: f.pad + (f2.pad - f.pad) * u, balls: f.balls.map((b, j) => f2.balls[j] ? [b[0] + (f2.balls[j][0] - b[0]) * u, b[1] + (f2.balls[j][1] - b[1]) * u, b[2]] : b), score: f.score }; };
  const trail = (g, n = 12, dt = 1 / 60) => { const out = []; for (let k = n - 1; k >= 0; k--) { const s = at(Math.max(0, g - k * dt)); if (s.balls[0]) out.push([s.balls[0][0], s.balls[0][1]]); } return out; };
  const bricksAt = (g) => bricks.filter((b) => !b.dead || b.dead > g).map((b) => { let hp = b.max, hitT = -9; for (const e of ev) { if (e.t > g) break; if (e.id === b.id && (e.k === "hit" || e.k === "clank")) { if (e.k === "hit") hp = e.hp; hitT = e.t; } }
    return { x: b.x, y: b.y, t: b.t, hue: b.hue, hp: Math.max(1, hp), max: b.max, hit: g - hitT < 0.14 ? (0.14 - (g - hitT)) / 0.14 : 0, id: b.id }; });
  const breaks = (g) => ev.filter((e) => e.k === "break" && e.t <= g).map((e) => { const b = bricks[e.id]; return { x: b.x + BW / 2, y: b.y + BH / 2, col: b.t === "x" ? "#ff6a2e" : b.t === "p" ? "#c08bff" : b.t === "g" ? "#ffcf2e" : b.t === "s" ? "#b8c4d6" : `hsl(${b.hue},88%,60%)`, t0: e.t, seed: e.id * 7.3 + 1, vx: e.vx, vy: e.vy }; });
  const blasts = (g) => ev.filter((e) => e.k === "blast" && e.t <= g && g - e.t < 0.6);
  const scoreAt = (g) => { let sc = o.score0 ?? 0; for (const e of ev) { if (e.t > g) break; if (e.k === "pts") sc = e.score; } return sc; };
  return { ev, frames, at, trail, bricksAt, breaks, blasts, scoreAt, bricks, get T() { return t; } };
}

// ------------------------------------------------------------------ the levels the film uses (buildLevel's rules)
export const hue0 = (level) => (level * 47 + 190) % 360;
// level 1, Warm-Up: four full rows, plain bricks
export function warmUp() { const out = [], h = hue0(1); for (let r = 0; r < 4; r++) for (let c = 0; c < COLS; c++) out.push(brick(r, c, "n", 1, h + r * 24)); return out; }
// level 2, Pyramid (five rows): three red explosives side by side in its bottom row, a gold and a purple
export function pyramid() { const out = [], h = hue0(2), R = 5; for (let r = 0; r < R; r++) for (let c = 0; c < COLS; c++) { if (!(Math.abs(c - 5.5) <= (r + 1) * 6 / R)) continue;
    let t = "n", hp = 1; if (r === 4 && c >= 4 && c <= 6) t = "x"; if (r === 2 && c === 3) t = "g"; if (r === 3 && c === 9) t = "p"; if (r === 4 && (c === 1 || c === 10)) hp = 2; if (t === "g") hp = 2;
    out.push(brick(r, c, t, hp, h + r * 24)); } return out; }
// level 3, Stripes (rows 0, 2, 4): five red explosives side by side in row 4, a steel brick, a regenerating one
export function stripes() { const out = [], h = hue0(3), R = 5; for (let r = 0; r < R; r++) { if (r % 2) continue; for (let c = 0; c < COLS; c++) {
    let t = "n", hp = 1 + ((r * 5 + c * 3) % 7 === 0 ? 1 : 0); if (r === 4 && c >= 4 && c <= 8) { t = "x"; hp = 1; } if (r === 0 && c === 2) { t = "s"; hp = 1; } if (r === 4 && c === 10) { t = "r"; hp = 3; } if (r === 0 && c === 9) { t = "p"; hp = 1; }
    out.push(brick(r, c, t, hp, h + r * 24)); } } return out; }
// level 5, the CYCLOPS: one row of bricks (row 8) under it: steel at the ends, explosives at 2 and 10, purple at 4 and 8
export function bossRow() { const out = [], h = hue0(5); for (let c = 0; c < COLS; c++) if (c !== 5 && c !== 6) out.push(brick(8, c, c === 0 || c === 11 ? "s" : c % 4 === 2 ? "x" : c % 4 === 0 ? "p" : "n", 1, h + c * 10)); return out; }
export const bossHp = (level) => Math.round(16 + level * 1.6);
// the boss's sway (updBoss): x = W/2 + sin(t * (.42 + rage * .3)) * 320, y = 214 + sin(t * 1.3) * 20; it turns its orbs at .7 + rage * .8
export const bossAt = (bt, rage) => ({ x: W / 2 + Math.sin(bt * (0.42 + rage * 0.3)) * 320, y: 214 + Math.sin(bt * 1.3) * 20, rot: bt * (0.7 + rage * 0.8) });
