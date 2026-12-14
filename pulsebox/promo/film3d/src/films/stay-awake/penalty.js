// STAY AWAKE: Penalty Shootout itself, run the way src/games/penalty-shootout.js runs it in "2 Players on one device"
// (mode 'duo'): the same numbers, the same order of updates, so every aim, charge, strike, dive, GOAL!, SAVED! and OVER!
// on the laptop is the game's own logic. Player 1 (Hazel) shoots first; the kicks alternate; the one not shooting keeps
// (no AI keeper in duo: keeper.rate 0, keeper.plan null). Both use the same keys: arrows aim, hold Space to charge, let go to
// shoot; once the ball is in the air, Space dives (at the aim spot). Five each, then sudden death.
// The only differences: Math.random is a seeded generator (so a run is the same every frame), the key presses come from a
// script ([t, code, down]), and the kit's K.sfx / K.shake are recorded instead of played. Drawing (stadium, pitch, goal,
// keeper, kicker, ball, aim ring, charge bar, the two-player hint, scoreboard, banners, results, PLAYER 2 WINS, the menu)
// is the game's draw code, on a 1280 x 720 canvas, with the Classic ball.
export const GW = 1280, GH = 720;
const TEAMS = [
  ['France', 'v', ['#1f3c9a', '#ffffff', '#e1262d']], ['Italy', 'v', ['#119a48', '#ffffff', '#d52b2b']], ['Germany', 'h', ['#111111', '#dd1f26', '#ffce00']], ['Netherlands', 'h', ['#c8102e', '#ffffff', '#1f4d9a']],
  ['Belgium', 'v', ['#111111', '#fdda24', '#ef3340']], ['Ireland', 'v', ['#169b62', '#ffffff', '#ff883e']], ['Nigeria', 'v', ['#008751', '#ffffff', '#008751']], ['Mexico', 'v', ['#006847', '#ffffff', '#ce1126']],
  ['Colombia', 'h', ['#fcd116', '#fcd116', '#003893', '#ce1126']], ['Argentina', 'h', ['#74acdf', '#ffffff', '#74acdf']], ['Japan', 'd', ['#ffffff', '#bc002d']], ['Spain', 'h', ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b']],
  ['Austria', 'h', ['#ed2939', '#ffffff', '#ed2939']], ['Peru', 'v', ['#d91023', '#ffffff', '#d91023']], ['Poland', 'h', ['#ffffff', '#dc143c']], ['Ghana', 'h', ['#ce1126', '#fcd116', '#006b3f']],
].map(([n, d, c], i) => ({ i, n, d, c, kit: c.find((x) => x !== '#ffffff') || c[0], rate: 0.4 + ((i * 37) % 11) / 20 }));
const FD = '"Bebas Neue", Impact, sans-serif', FB = (s) => `800 ${s}px Nunito, system-ui, sans-serif`, fd = (s) => `${s}px ${FD}`;
const HW = 3.66, GOALH = 2.44, SPOT = 11;
const CAM = { x: 0, y: 1.45, z: 16.5 }, FOC = 1250, HZ = 330;
const P = (x, y, z) => { const d = Math.max(0.3, CAM.z - z), k = FOC / d; return [640 + (x - CAM.x) * k, HZ - (y - CAM.y) * k, k]; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SKIN = { name: 'Classic', price: 0, c: ['#ffffff', '#1a1a1a'] };
const VIEW = { x0: 0, x1: GW };
const team = 0, mode = 'duo';

// ------------------------------------------------------------------ a run of the match
// o: { seed, us: [true/false...] (Player 1's kicks so far), them: [...] (Player 2's), kick: 'us' | 'them' (who shoots now),
//      T (seconds), keys: [[t, code, down]], Kt (the kit clock at t = 0: the keeper's idle sway, the crowd, the LED boards) }
export function shootout(o) {
  let s = (o.seed * 7919 + 17) % 2147483647 || 1;
  const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const rnd = (a, b) => a + random() * (b - a), pick = (a) => a[Math.floor(random() * a.length)];
  let st = 'match', match, kick, ball, keeper, kicker, res, resT, aimK, banner, flash = 0, shake = 0, conf = [], slow = 0, net = null, crowdJ = 0, kshake = 0, time = 0, Kt = o.Kt ?? 0;
  const events = [], ev = (kind, x = {}) => events.push({ t: time, kind, kick, ...x });
  match = { us: (o.us || []).slice(), them: (o.them || []).slice(), opp: (team + 5) % 16, n: (o.us || []).length + (o.them || []).length, streak: 0, pts: 0, shots: 0, p: 0 };
  kick = o.kick || 'us';
  function setup() {
    ball = { x: 0, y: 0.11, z: SPOT, t: 0, fly: false, spin: 0, trail: [] }; res = null; resT = 0; slow = 0; net = null;
    keeper = { x: 0, tx: 0, ty: 1, p: 0, dive: false, t: 0, rate: 0 };
    kicker = { run: -1, t: 0, kit: kick === 'us' ? TEAMS[team].kit : '#e8e8e8' };
    aimK = { x: 0, y: 1.2, curve: 0, charge: 0, hold: false, tgt: null };
    banner = { s: `PLAYER ${kick === 'us' ? 1 : 2} SHOOTS`, t: 0 }; ev('setup');
  }
  function decided() {
    const u = match.us.filter(Boolean).length, t = match.them.filter(Boolean).length, nu = match.us.length, nt = match.them.length;
    if (nu <= 5 && nt <= 5) { if (u + (5 - nu) < t) return 'them'; if (t + (5 - nt) < u) return 'us'; if (nu === 5 && nt === 5 && u !== t) return u > t ? 'us' : 'them'; return null; }
    if (nu === nt && u !== t) return u > t ? 'us' : 'them'; return null;
  }
  function confetti() { const t = kick === 'us' ? TEAMS[team] : TEAMS[match.opp]; for (let i = 0; i < 80; i++) conf.push({ x: rnd(0, 1280), y: rnd(-200, 0), vx: rnd(-60, 60), vy: rnd(0, 200), r: rnd(0, 6), vr: rnd(-8, 8), c: pick(t.c) }); }
  function settle(r) {
    res = r; resT = 0; const goal = r === 'GOAL!';
    (kick === 'us' ? match.us : match.them).push(goal); match.n++;
    const ours = kick === 'us' ? goal : !goal;
    if (ours) { flash = 1; crowdJ = 1.4; if (goal) confetti(); } ev('settle', { r, ours });
    if (r === 'POST!' || r === 'BAR!') { ev('woodwork'); shake = 8; }
  }
  function next() {
    const d = decided();
    if (d) { match.win = d === 'us'; st = 'post'; resT = 0; ev('post', { win: match.win }); return; }
    kick = kick === 'us' ? 'them' : 'us'; setup();
  }
  function shoot(tx, ty, power, curve) {
    if (ball.fly) return;
    const pw = clamp(power, 0.12, 1), acc = 1, err = (Math.pow(pw, 2.2) * 0.95 + 0.08) * acc, chip = pw < 0.3 && ty < 2.2;
    tx += (random() - 0.5) * 2 * err; ty += (random() - 0.5) * 1.6 * err;
    const speed = chip ? 11 + pw * 6 : 17 + pw * 14;
    Object.assign(ball, { fly: true, t: 0, T: Math.hypot(SPOT, tx) / speed, tx, ty: Math.max(0.11, ty), curve, loft: chip ? 1.6 : Math.max(0, 0.25 - pw * 0.2), chip, sp: speed });
    kicker.run = 2; ev('kick', { pw, chip, tx, ty });
    keeper.plan = null;   // duo: the other player saves
  }
  function dive(tx, ty) {
    if (keeper.dive) return; keeper.dive = true; keeper.t = 0; keeper.tx = clamp(tx, -3.4, 3.4); keeper.ty = clamp(ty, 0.25, 2.3); keeper.dur = 0.42;
    ev('dive', { x: keeper.tx });
  }
  const ballAt = (u) => { const x = ball.tx * u + ball.curve * 4 * u * (1 - u), y = 0.11 + (ball.ty - 0.11) * u + ball.loft * 4 * u * (1 - u), z = SPOT * (1 - u); return [x, y, z]; };
  function keeperReach(bx, by) {
    const p = keeper.dive ? clamp(keeper.t / keeper.dur, 0, 1) : 0, e = 1 - Math.pow(1 - p, 2);
    const cx = keeper.x + (keeper.tx - keeper.x) * e * 0.55, cy = 1 + (keeper.ty - 1) * e * 0.55, hx = keeper.x + (keeper.tx - keeper.x) * e, hy = 1.75 + (keeper.ty - 1.75) * e;
    const seg = (ax, ay, bx2, by2) => { const vx = bx2 - ax, vy = by2 - ay, l = vx * vx + vy * vy || 1, t = clamp(((bx - ax) * vx + (by - ay) * vy) / l, 0, 1); return Math.hypot(bx - ax - vx * t, by - ay - vy * t); };
    const feet = [keeper.x + (keeper.tx - keeper.x) * e * 0.2, keeper.dive ? 0.2 + e * 0.3 : 0];
    return Math.min(seg(feet[0], feet[1], cx, cy) - 0.32, seg(cx, cy, hx, hy) - 0.3, Math.hypot(bx - hx, by - hy) - 0.32);
  }
  function stepBall(dt) {
    if (!ball.fly || ball.done) return;
    const was = ball.t; ball.t += dt / ball.T; ball.spin += dt * ball.sp;
    if (was < 0.85 && ball.t >= 0.85 && keeper.dive && Math.abs(keeperReach(...ballAt(1).slice(0, 2))) < 0.5) { slow = 0.6; ev('slow'); }
    if (ball.t >= 1 && !ball.cross) {
      ball.cross = 1; const [x, y] = ballAt(1), inside = Math.abs(x) < HW - 0.11 && y < GOALH - 0.11;
      const post = Math.abs(Math.abs(x) - HW) < 0.2 && y < GOALH + 0.1, bar = Math.abs(y - GOALH) < 0.18 && Math.abs(x) < HW + 0.1;
      if (inside && keeperReach(x, y) > 0) { ball.after = { vx: (x - ballAt(0.98)[0]) * 30, vy: -1, vz: -6 }; net = { x, y, t: 0 }; settle('GOAL!'); }
      else if (inside || keeperReach(x, y) <= 0) { ball.after = { vx: rnd(-5, 5) + Math.sign(x || 1) * 3, vy: rnd(2, 5), vz: 7 }; settle(inside || Math.abs(x) < HW + 0.5 ? 'SAVED!' : 'MISS!'); kshake = Math.max(kshake, 6); }
      else if (post || bar) { ball.after = { vx: -Math.sign(x) * rnd(1, 3), vy: post ? 1 : 3, vz: 8 }; settle(post ? 'POST!' : 'BAR!'); }
      else { ball.after = { vx: (x - ballAt(0.98)[0]) * 30, vy: 0, vz: -8 }; settle(y > GOALH ? 'OVER!' : 'WIDE!'); }
    }
    const [x, y, z] = ball.t <= 1 ? ballAt(Math.min(1, ball.t)) : [ball.x, ball.y, ball.z];
    if (ball.t > 1 && ball.after) { const a = ball.after; ball.x += a.vx * dt; ball.y = Math.max(0.11, ball.y + a.vy * dt); a.vy -= 9.8 * dt; ball.z += a.vz * dt; if (res === 'GOAL!' && ball.z < -1.6) { ball.z = -1.6; a.vz = 0; a.vx *= 0.5; } if (ball.y <= 0.11) { a.vy = Math.abs(a.vy) * 0.4; a.vx *= 0.8; a.vz *= 0.8; } }
    else { ball.x = x; ball.y = y; ball.z = z; }
    ball.trail.push([ball.x, ball.y, ball.z]); if (ball.trail.length > 14) ball.trail.shift();
  }
  const canShoot = () => !ball.fly;   // (kick === 'us' || mode === 'duo') && !ball.fly
  function key(c, d) {
    if (st !== 'match') return;
    if (res) return;
    const A = aimK;
    if (canShoot()) {
      if (c === 'Space') { if (d) A.hold = true; else if (A.hold) { A.hold = false; shoot(A.x, A.y, 0.2 + A.charge * 0.8, A.curve); A.charge = 0; } }
      if (d && c === 'KeyA') A.curve = clamp(A.curve - 0.5, -1.5, 1.5); if (d && c === 'KeyD') A.curve = clamp(A.curve + 0.5, -1.5, 1.5);
    } else if (d && c === 'Space') dive(A.x, A.y);
    if (d && c === 'ArrowLeft') A.x = clamp(A.x - 0.8, -3.3, 3.3); if (d && c === 'ArrowRight') A.x = clamp(A.x + 0.8, -3.3, 3.3); if (d && c === 'ArrowUp') A.y = clamp(A.y + 0.55, 0.3, 2.2); if (d && c === 'ArrowDown') A.y = clamp(A.y - 0.55, 0.3, 2.2);
  }
  function update(dt) {
    if (slow > 0) { slow -= dt; dt *= 0.3; }
    resT = (resT || 0) + dt; if (banner) { banner.t += dt; if (banner.t > 1.3) banner = null; }
    flash = Math.max(0, (flash || 0) - dt * 2); shake = Math.max(0, (shake || 0) - dt * 20); crowdJ = Math.max(0, (crowdJ || 0) - dt);
    for (const c of conf) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 300 * dt; c.r += c.vr * dt; } conf = conf.filter((c) => c.y < 760);
    if (st !== 'match') return;
    if (aimK.hold) aimK.charge = Math.min(1, aimK.charge + dt * 0.9);
    if (keeper.dive) keeper.t += dt; else keeper.x = Math.sin(Kt * 1.6) * 0.25;
    if (net) net.t += dt;
    stepBall(dt);
    if (res && resT > 1.6) next();
  }
  // ---- go
  setup(); if (o.noBanner) banner = null;
  const DT = 1 / 60, frames = [], ks = (o.keys || []).map(([t, c, d]) => ({ t, c, d, done: false })).sort((a, b) => a.t - b.t);
  const snap = () => ({ time, Kt, st, kick, res, resT, flash, shake, crowdJ, kshake, slow, win: match.win, us: match.us.slice(), them: match.them.slice(), n: match.n,
    banner: banner && { ...banner }, net: net && { ...net }, aimK: { ...aimK }, kicker: { ...kicker }, keeper: { ...keeper },
    ball: { x: ball.x, y: ball.y, z: ball.z, spin: ball.spin, fly: ball.fly, sp: ball.sp || 0, trail: ball.trail.map((p) => p.slice()) }, conf: conf.map((c) => ({ ...c })) });
  frames.push(snap());
  const N = Math.round(o.T / DT);
  for (let i = 0; i < N; i++) {
    for (const k of ks) if (!k.done && time >= k.t - 1e-9) { k.done = true; key(k.c, !!k.d); ev('key', { c: k.c, d: !!k.d }); }
    update(DT); time += DT; Kt += DT; kshake = Math.max(0, kshake - 60 * DT);
    frames.push(snap());
  }
  const at = (tt) => { const f = clamp(tt / DT, 0, frames.length - 1), i = Math.floor(f), k = f - i, a = frames[i], b = frames[Math.min(frames.length - 1, i + 1)]; if (k < 0.01 || a === b) return a;
    const L = (x, y) => x + (y - x) * k;
    return { ...a, Kt: L(a.Kt, b.Kt), ball: { ...a.ball, x: L(a.ball.x, b.ball.x), y: L(a.ball.y, b.ball.y), z: L(a.ball.z, b.ball.z), spin: L(a.ball.spin, b.ball.spin) },
      keeper: { ...a.keeper, x: L(a.keeper.x, b.keeper.x), t: a.keeper.dive && b.keeper.dive ? L(a.keeper.t, b.keeper.t) : a.keeper.t }, aimK: { ...a.aimK, charge: L(a.aimK.charge, b.aimK.charge) } }; };
  const evAt = (kind, n = 0, f = () => true) => { const e = events.filter((x) => x.kind === kind && f(x))[n]; return e ? e.t : null; };
  return { frames, events, at, evAt, T: time, last: frames[frames.length - 1] };
}

// ------------------------------------------------------------------ drawing (the game's draw code, from a snapshot)
function flag(g, t, x, y, w, h) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, h * 0.12); g.clip();
  if (t.d === 'd') { g.fillStyle = t.c[0]; g.fillRect(x, y, w, h); g.fillStyle = t.c[1]; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.3, 0, 7); g.fill(); }
  else t.c.forEach((c, i) => { g.fillStyle = c; if (t.d === 'v') g.fillRect(x + w * i / t.c.length, y, w / t.c.length + 1, h); else g.fillRect(x, y + h * i / t.c.length, w, h / t.c.length + 1); });
  g.restore(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, h * 0.12); g.stroke();
}
function drawBall(g, x, y, r, rot = 0, s = SKIN) {
  g.save(); g.translate(x, y); g.rotate(rot);
  if (s.glow) { g.shadowColor = s.c[0]; g.shadowBlur = r * 0.9; }
  g.fillStyle = s.c[0]; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowBlur = 0;
  g.fillStyle = s.c[1]; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; g.lineTo(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38); } g.fill();
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57 + 0.63; g.beginPath(); g.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.22, 0, 7); g.fill(); }
  const sh = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.restore();
}
// the crowd (the game seeds each fan's sway phase with Math.random: here a fixed generator)
const fans = (() => { let s = 4242; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; return Array.from({ length: 1500 }, (_, i) => ({ x: (i * 97) % 1320 - 20, row: Math.floor(i / 75), c: i % 7, ph: r() * 6 })); })();
function stadium(g, t, S, menu) {
  const v = VIEW, sky = g.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, '#060a1a'); sky.addColorStop(1, '#1a2448'); g.fillStyle = sky; g.fillRect(v.x0, 0, v.x1 - v.x0, 260);
  for (const X of [330, 950]) { g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(X, 20, 0, X, 20, 260); gl.addColorStop(0, 'rgba(255,250,220,.35)'); gl.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gl; g.fillRect(X - 260, 0, 520, 320); g.restore(); }
  // the menu runs before any match: mode is still 'cup' there, with team 0 and no match (France and Italy in the stands)
  const home = TEAMS[0], away = menu ? TEAMS[1] : TEAMS[3], crowdJ = S ? S.crowdJ : 0;
  for (let r = 0; r < 20; r++) { const y = 56 + r * 15, sh = 0.5 + r * 0.025; g.fillStyle = `rgba(14,18,36,${0.9 - r * 0.02})`; g.fillRect(v.x0, y - 8, v.x1 - v.x0, 15);
    for (const f of fans) { if (f.row !== r) continue; const side = f.x < 640 ? home : away, cols = [...side.c, '#e8e8e8', '#222', side.kit], jump = crowdJ > 0 && f.c % 2 ? -Math.abs(Math.sin(t * 14 + f.ph)) * 5 * crowdJ : Math.sin(t * 2 + f.ph) * 0.6;
      g.globalAlpha = sh; g.fillStyle = cols[f.c % cols.length]; g.fillRect(f.x, y - 4 + jump, 9, 9); g.fillStyle = '#e8c09a'; g.fillRect(f.x + 2, y - 9 + jump, 5, 5); } }
  g.globalAlpha = 1;
  const [, by] = P(0, 1, -5), [, by2] = P(0, 0, -5); g.fillStyle = '#0a0e1c'; g.fillRect(v.x0, by, v.x1 - v.x0, by2 - by);
  const ads = ['PULSEBOX CUP', 'FLOP HOOPS', 'CLUCK LAUNCH', 'STRATA', 'DEAD AIR'], off = (t * 40) % 300;
  g.save(); g.beginPath(); g.rect(v.x0, by + 3, v.x1 - v.x0, by2 - by - 6); g.clip(); for (let i = -2; i < 7; i++) { const x = i * 300 - off; g.fillStyle = i % 2 ? '#0a3a6a' : '#5a1a6a'; g.fillRect(x, by + 3, 294, by2 - by - 6); g.fillStyle = i % 2 ? '#7ad0ff' : '#ff9af0'; g.font = fd(Math.round((by2 - by) * 0.7)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ads[((i + 10) % 5 + 5) % 5], x + 147, (by + by2) / 2); } g.restore();
}
function pitch(g) {
  const v = VIEW, [, gy] = P(0, 0, -5);
  g.fillStyle = '#2a8a3a'; g.fillRect(v.x0, gy, v.x1 - v.x0, 720 - gy);
  for (let z = -5; z < 17; z += 1.5) { const [, y0] = P(0, 0, z), [, y1] = P(0, 0, z + 1.5); if (Math.floor(z / 1.5) % 2) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(v.x0, y0, v.x1 - v.x0, y1 - y0); } }
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => { const [sx, sy] = P(x, 0, z); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.stroke(); };
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
  line([[-30, 0], [30, 0]]); line([[-9.16, 0], [-9.16, 5.5], [9.16, 5.5], [9.16, 0]]); line([[-20.16, 0], [-20.16, 16.4], [20.16, 16.4], [20.16, 0]]);
  const [sx, sy, k] = P(0, 0, SPOT); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(sx, sy, 0.12 * k, 0.05 * k, 0, 0, 7); g.fill();
  const grad = g.createLinearGradient(0, 600, 0, 720); grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = grad; g.fillRect(v.x0, 600, v.x1 - v.x0, 120);
}
function goal(g, net, front) {
  const D = 2;
  if (!front) {
    { const q = [P(-HW, 0, -D), P(HW, 0, -D), P(HW, GOALH, -D), P(-HW, GOALH, -D)]; g.fillStyle = 'rgba(8,14,24,.45)'; g.beginPath(); q.forEach(([a, b]) => g.lineTo(a, b)); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
    const bulge = (x, y) => { if (!net) return 0; const d = Math.hypot(x - net.x, y - net.y); return Math.max(0, 1 - d / 1.4) * Math.max(0, 0.9 - net.t) * 1.2; };
    for (let x = -HW; x <= HW + 0.01; x += 0.3) { g.beginPath(); for (let y = 0; y <= GOALH + 0.01; y += 0.3) { const [a, b] = P(x, y, -D - bulge(x, y)); y ? g.lineTo(a, b) : g.moveTo(a, b); } g.stroke(); }
    for (let y = 0; y <= GOALH + 0.01; y += 0.3) { g.beginPath(); for (let x = -HW; x <= HW + 0.01; x += 0.3) { const [a, b] = P(x, y, -D - bulge(x, y)); x > -HW ? g.lineTo(a, b) : g.moveTo(a, b); } g.stroke(); }
    for (const s of [-1, 1]) for (let z = 0; z >= -D; z -= 0.3) { const [a, b] = P(s * HW, 0, z), [c, d] = P(s * HW, GOALH, z); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    return;
  }
  const post = (x0, y0, x1, y1) => { const [a, b, k] = P(x0, y0, 0), [c, d] = P(x1, y1, 0), w = 0.12 * k; g.fillStyle = '#f4f6fa'; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; if (x0 === x1) { g.fillRect(a - w / 2, d - w / 2, w, b - d + w / 2); g.strokeRect(a - w / 2, d - w / 2, w, b - d + w / 2); } else { g.fillRect(a - w / 2, b - w / 2, c - a + w, w); g.strokeRect(a - w / 2, b - w / 2, c - a + w, w); } };
  post(-HW, 0, -HW, GOALH); post(HW, 0, HW, GOALH); post(-HW, GOALH, HW, GOALH);
}
function keeperDraw(g, S) {
  const keeper = S.keeper, p = keeper.dive ? clamp(keeper.t / keeper.dur, 0, 1) : 0, e = 1 - Math.pow(1 - p, 2), kit = S.kick === 'us' ? '#ffcf3a' : '#3af08a';
  const hx = keeper.x + (keeper.tx - keeper.x) * e, hy = 1.75 + (keeper.ty - 1.75) * e, cx = keeper.x + (keeper.tx - keeper.x) * e * 0.55, cy = 1 + (keeper.ty - 1) * e * 0.55;
  const fx = keeper.x + (keeper.tx - keeper.x) * e * 0.2, fy = keeper.dive ? 0.1 + e * 0.35 : 0, z = 0.35;
  const [sfx, sfy, k] = P(fx, fy, z), [scx, scy] = P(cx, cy, z), [shx, shy] = P(hx, hy, z);
  const [gx, gy] = P(cx, 0, z); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(gx, gy, 0.6 * k, 0.12 * k, 0, 0, 7); g.fill();
  const limb = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const ang = Math.atan2(shy - sfy, shx - sfx), px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
  limb(sfx - px * 0.14 * k, sfy - py * 0.14 * k, scx - px * 0.1 * k, scy - py * 0.1 * k, 0.16, '#1a1a2a'); limb(sfx + px * 0.14 * k, sfy + py * 0.14 * k, scx + px * 0.1 * k, scy + py * 0.1 * k, 0.16, '#1a1a2a');
  limb(scx, scy, scx + (shx - scx) * 0.55, scy + (shy - scy) * 0.55, 0.42, kit);
  const hd = [scx + (shx - scx) * 0.72, scy + (shy - scy) * 0.72]; g.fillStyle = '#e8b896'; g.beginPath(); g.arc(hd[0], hd[1], 0.13 * k, 0, 7); g.fill();
  for (const s of [-1, 1]) { const ax = shx + px * s * 0.28 * k * (keeper.dive ? 0.5 : 1) + (keeper.dive ? 0 : s * 0.35 * k), ay = shy + py * s * 0.28 * k * (keeper.dive ? 0.5 : 1) + (keeper.dive ? 0 : 0.2 * k); limb(scx + (shx - scx) * 0.4, scy + (shy - scy) * 0.4, ax, ay, 0.11, kit); g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(ax, ay, 0.1 * k, 0, 7); g.fill(); g.strokeStyle = '#ff5a3a'; g.lineWidth = 0.03 * k; g.stroke(); }
}
function kickerDraw(g, S) {
  const kicker = S.kicker, run = kicker.run < 0 ? 0 : Math.min(1, kicker.run), kicked = S.ball.fly, z = SPOT + 1.9 - run * 1.5, x = -1.25 + run * 0.75;
  const [sx, sy, k] = P(x, 0, z), s = k * 0.62, step = Math.sin(run * 18) * (kicked ? 0 : 1);
  g.save(); g.translate(sx, sy); g.scale(s / 100, s / 100);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 0, 45, 10, 0, 0, 7); g.fill();
  g.strokeStyle = '#e8b896'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -80); g.lineTo(-14 - step * 8, -2); g.moveTo(10, -80); g.lineTo(kicked ? 30 : 14 + step * 8, kicked ? -30 : -2); g.stroke();
  g.fillStyle = '#111'; g.fillRect(-26, -2 - (step > 0 ? 4 : 0), 22, 8); g.fillRect(kicked ? 22 : 6, kicked ? -36 : -2, 22, 8);
  g.fillStyle = '#fff'; g.fillRect(-24, -96, 48, 24);
  g.fillStyle = kicker.kit; g.beginPath(); g.roundRect(-28, -170, 56, 80, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = fd(40); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10', 0, -120);
  g.strokeStyle = kicker.kit; g.lineWidth = 13; g.beginPath(); g.moveTo(-24, -160); g.lineTo(-44, -110 + step * 6); g.moveTo(24, -160); g.lineTo(44, -110 - step * 6); g.stroke();
  g.fillStyle = '#e8b896'; g.beginPath(); g.arc(0, -192, 22, 0, 7); g.fill(); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(0, -198, 22, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.restore();
}
function ballDraw(g, S) {
  const ball = S.ball;
  for (let i = 0; i < ball.trail.length; i++) { const [x, y, z] = ball.trail[i], [a, b, k] = P(x, y, z); g.globalAlpha = i / ball.trail.length * 0.35; g.fillStyle = ball.sp > 28 ? '#ffd23f' : '#fff'; g.beginPath(); g.arc(a, b, 0.09 * k, 0, 7); g.fill(); } g.globalAlpha = 1;
  const [sx, sy, k] = P(ball.x, ball.y, ball.z), [gx, gy] = P(ball.x, 0, ball.z);
  g.fillStyle = `rgba(0,0,0,${0.35 - Math.min(0.25, ball.y * 0.1)})`; g.beginPath(); g.ellipse(gx, gy, 0.14 * k, 0.05 * k, 0, 0, 7); g.fill();
  drawBall(g, sx, sy, Math.max(4, 0.11 * k), ball.spin);
}
function aimDraw(g, S) {
  const aimK = S.aimK;
  if (!S.ball.fly) {   // canShoot() in duo
    const [ax, ay] = P(aimK.x, aimK.y, 0); g.strokeStyle = 'rgba(255,210,63,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(ax, ay, 18, 0, 7); g.stroke();
    if (aimK.curve) { g.fillStyle = '#ffd23f'; g.font = fd(24); g.textAlign = 'center'; g.fillText(aimK.curve < 0 ? '◀ CURL' : 'CURL ▶', ax, ay - 30); }
    if (aimK.charge > 0) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(1150, 300, 40, 300); g.fillStyle = aimK.charge > 0.85 ? '#ff4d5a' : '#ffd23f'; g.fillRect(1150, 600 - 300 * aimK.charge, 40, 300 * aimK.charge); }
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.roundRect(340, 668, 600, 40, 12); g.fill(); g.fillStyle = '#fff'; g.font = FB(17); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`Player ${S.kick === 'us' ? 1 : 2}: swipe to shoot. Then the other player taps to dive!`, 640, 690);
  }
  if (S.ball.fly && !S.keeper.dive && !S.res) { const [ax, ay] = P(aimK.x, aimK.y, 0); g.strokeStyle = 'rgba(80,255,150,.6)'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.arc(ax, ay, 22, 0, 7); g.stroke(); g.setLineDash([]); if (S.kick === 'them') { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.roundRect(380, 668, 520, 40, 12); g.fill(); g.fillStyle = '#fff'; g.font = FB(17); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Tap where to dive the moment you see the ball go.', 640, 690); } }
}
function scoreboard(g, S) {
  g.fillStyle = 'rgba(6,10,26,.85)'; g.beginPath(); g.roundRect(60, 14, 470, 92, 14); g.fill();
  const rows = [[{ n: 'Player 1', c: ['#ffd23f'], d: 'v' }, S.us], [{ n: 'Player 2', c: ['#3ddc84'], d: 'v' }, S.them]];
  rows.forEach(([tm, arr], r) => { const y = 34 + r * 40; flag(g, tm, 78, y - 12, 38, 26); g.fillStyle = '#fff'; g.font = fd(28); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(tm.n.toUpperCase(), 128, y + 1); for (let i = 0; i < Math.max(5, arr.length); i++) { const v = arr[i], x = 300 + i * 34; g.fillStyle = v === undefined ? 'rgba(255,255,255,.15)' : v ? '#3ddc84' : '#ff4d5a'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); if (v !== undefined) { g.fillStyle = '#fff'; g.font = FB(14); g.textAlign = 'center'; g.fillText(v ? '✓' : '✕', x, y + 1); } } });
  g.fillStyle = 'rgba(6,10,26,.85)'; g.beginPath(); g.roundRect(1040, 14, 200, 48, 12); g.fill(); g.fillStyle = '#ffd23f'; g.font = fd(30); g.textAlign = 'center'; g.fillText('2 PLAYERS', 1140, 40);
}
const jit = (t, a) => [Math.sin(t * 91.7) * 0.5 * a, Math.cos(t * 77.3) * 0.5 * a];   // the random shake, made repeatable
// one frame of the match
export function drawGame(g, S) {
  g.save(); g.fillStyle = '#0b2a16'; g.fillRect(0, 0, GW, GH);
  if (S.kshake > 0) { const [a, b] = jit(S.time, S.kshake); g.translate(a, b); }
  const t = S.Kt; g.save(); if (S.shake) { const [a, b] = jit(S.time + 3, S.shake); g.translate(a, b); }
  stadium(g, t, S); pitch(g); goal(g, S.net, false);
  const behind = S.ball.z < 0.2; if (behind) ballDraw(g, S);
  keeperDraw(g, S); goal(g, S.net, true); if (!behind) ballDraw(g, S);
  if (S.ball.z > SPOT - 1 || !S.ball.fly) kickerDraw(g, S);
  g.restore();
  if (S.st === 'match') aimDraw(g, S); scoreboard(g, S);
  for (const c of S.conf) { g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-5, -3, 10, 6); g.restore(); }
  if (S.flash > 0) { g.fillStyle = `rgba(255,255,255,${S.flash * 0.25})`; g.fillRect(VIEW.x0, 0, VIEW.x1 - VIEW.x0, 720); }
  const txt = S.res || (S.banner && S.banner.s), k = S.res ? S.resT : S.banner ? S.banner.t : 0;
  if (txt && S.st === 'match') { const good = S.res ? (S.kick === 'us' ? S.res === 'GOAL!' : S.res !== 'GOAL!') : true, sc = k < 0.15 ? k / 0.15 : 1;
    g.save(); g.translate(640, 290); g.scale(sc, sc); g.rotate(-0.04); g.globalAlpha = k > 1.2 ? Math.max(0, 1 - (k - 1.2) / 0.4) : 1; g.font = fd(S.res ? 130 : 80); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(txt, 0, 0); g.fillStyle = !S.res ? '#fff' : good ? '#ffd23f' : '#ff4d5a'; g.fillText(txt, 0, 0); g.restore(); g.globalAlpha = 1; }
  if (S.st === 'post') { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(VIEW.x0, 0, VIEW.x1 - VIEW.x0, 720); const gu = S.us.filter(Boolean).length, gt = S.them.filter(Boolean).length;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = S.win ? '#ffd23f' : '#ff4d5a'; g.font = fd(110); g.fillText(S.win ? 'PLAYER 1 WINS' : 'PLAYER 2 WINS', 640, 290);
    g.fillStyle = '#fff'; g.font = fd(60); g.fillText(`${gu} – ${gt}`, 640, 380); if (S.resT > 0.8) { g.font = FB(20); g.fillText('Tap to continue', 640, 450); } }
  g.restore();
}
// the menu (hover: 'duo' lifts the 2 PLAYERS button). Fresh save: no cups, no bests, no coins
const btn = (g, hover, k, x, y, w, h, label, sub, c = '#1d3a26', tc = '#fff') => { const hv = hover === k; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.roundRect(x, y + 6, w, h, 16); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x, y + (hv ? 2 : 0), w, h, 16); g.fill(); g.fillStyle = tc; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = fd(h > 90 ? 46 : 34); g.fillText(label, x + w / 2, y + h / 2 + (sub ? -12 : 2) + (hv ? 2 : 0)); if (sub) { g.font = FB(15); g.fillText(sub, x + w / 2, y + h / 2 + 22 + (hv ? 2 : 0)); } };
export const MENU_DUO = { x: 250, y: 466, w: 380, h: 96 };
export function drawMenu(g, t, hover = null) {
  g.save(); g.fillStyle = '#0b2a16'; g.fillRect(0, 0, GW, GH);
  stadium(g, t, null, true); pitch(g); goal(g, null, false); goal(g, null, true); g.fillStyle = 'rgba(4,12,8,.72)'; g.fillRect(VIEW.x0, 0, VIEW.x1 - VIEW.x0, 720);
  g.fillStyle = '#fff'; g.font = fd(110); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PENALTY SHOOTOUT', 640, 110); g.fillStyle = '#ffd23f'; g.font = FB(20); g.fillText('Swipe to shoot. Tap to dive.', 640, 172);
  btn(g, hover, 'cup', 250, 220, 780, 110, 'WORLD CUP', '16 nations, knockout. Cups won: 0', '#ffd23f', '#141414');
  btn(g, hover, 'survival', 250, 350, 380, 96, 'SURVIVAL', 'Best streak: 0'); btn(g, hover, 'targets', 650, 350, 380, 96, 'TARGET PRACTICE', 'Best: 0 pts');
  btn(g, hover, 'duo', 250, 466, 380, 96, '2 PLAYERS', 'One shoots, one saves'); btn(g, hover, 'skills', 650, 466, 380, 96, 'SKILLS', 'Coins: 0', '#2a3a8a');
  g.restore();
}
