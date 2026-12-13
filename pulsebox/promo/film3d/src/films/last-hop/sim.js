// LAST HOP: Hue Hop's rules (pulsebox/src/games/hue-hop.js), so every hop, pass and crash in the film is one the game
// would allow. The constants, hitColor() and the update order (gravity, orbs, the colour check, falling off the bottom,
// passing, stars, the camera) are the game's; the film only chooses the obstacles' starting angles and when to tap.
export const BX = 640, BR = 13, GRAV = 1500, HOP = -540, GAP = 450, TH = 22, GW = 1280, GH = 720;
export const yOf = (n) => 440 - n * GAP;                                   // build(n): the obstacle's height
export const spinOf = (n) => 1.3 + Math.min(1, n / 40) * 1.5;               // build(n): how fast it turns (rad/s) at obstacle n
export const PAL = { classic: ["#32e0ff", "#ff3d8b", "#ffd23f", "#8c5bff"], neon: ["#39ff14", "#ff073a", "#00f0ff", "#ffe600"] };
export const ZONES = [
  { n: "Neon Night", p: "#ff3d8b" }, { n: "Aurora", p: "#5dffb0" }, { n: "Deep Sea", p: "#32e0ff" }, { n: "Synth Sunset", p: "#ffa94d" }, { n: "Galaxy", p: "#c9b5ff" },
];

// an obstacle: { n, type: ring | double | dots | bar | cross, y, r0, w, R, R2, cx, L, side }
export function obstacle(n, type, r0, o = {}) {
  const y = yOf(n), d = Math.min(1, n / 40), sp = spinOf(n) * (o.dir ?? 1);
  const ob = { n, type, y, r0, w: sp, R: o.R ?? 120 - d * 6 };
  if (type === "bar") { ob.w = (240 + d * 200) * (o.dir ?? 1); ob.r0 = r0; }
  if (type === "double") { ob.R = o.R ?? 100; ob.R2 = ob.R + 42; }
  if (type === "cross") { ob.side = o.side ?? 1; ob.cx = BX + ob.side * 120; ob.L = 150; ob.w = sp * 0.7; }
  return ob;
}
// the colour touching the ball's column at height y and time t, or null (hue-hop.js hitColor, unchanged)
export function hitColor(o, y, t) {
  if (o.type === "bar") { if (Math.abs(y - o.y) > TH / 2 + BR) return null; const off = o.r0 + o.w * t; return Math.floor((((BX - off) % 1280) + 1280) % 1280 / 320); }
  if (o.type === "cross") {
    if (Math.abs(y - o.y) > o.L + BR) return null;
    for (let i = 0; i < 4; i++) {
      const a = o.r0 + o.w * t + i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      if (Math.abs(ca) < .05) continue; const rr = (BX - o.cx) / ca; if (rr < 0 || rr > o.L) continue;
      const hy = o.y + rr * sa; if (Math.abs(y - hy) < (TH / 2) / Math.abs(ca) + BR * .8) return i;
    }
    return null;
  }
  const rings2 = o.type === "double" ? [[o.R, 1], [o.R2, -1]] : [[o.R, 1]];
  for (const [R, dir] of rings2) {
    const dy = y - o.y; if (Math.abs(Math.abs(dy) - R) > TH / 2 + BR) continue;
    const ang = dy > 0 ? Math.PI / 2 : -Math.PI / 2, rot = (o.r0 + o.w * t) * dir, rel = (((ang - rot) % 6.283) + 6.283) % 6.283;
    const i = Math.floor(rel / (Math.PI / 2)) % 4;
    if (o.type === "dots") { const seg = rel / (Math.PI / 8) % 1; if (seg < .22 || seg > .78) return null; }
    return dir < 0 ? i ^ 1 : i;
  }
  return null;
}
// the colour at the bottom (or top) of a ring right now: handy for choosing starting angles
export const colourAt = (o, t, top = false) => hitColor(o, o.y + (top ? -o.R : o.R), t);

// play a stretch of the game: obs (with their stars and orbs: orbs [{ y, to }]), the ball { y, vy, c }, the camera,
// a list of tap times; 60 steps a second like the game. Returns every frame and what happened when.
export function play({ obs, orbs = [], ball, cam, t0 = 0, T = 4, taps = [], passed = 0, stars = 0 }) {
  const b = { ...ball }, os = obs.map((o) => ({ ...o, passed: o.passed ?? false })), ob = orbs.map((o) => ({ ...o, used: o.used ?? false }));
  const st = os.map((o) => ({ y: o.type === "bar" || o.type === "cross" ? o.y - 110 : o.y, got: o.gotStar ?? false }));
  const frames = [], ev = []; let t = t0, dead = false, tapI = 0; const dt = 1 / 60; const tp = [...taps].sort((a, b) => a - b);
  const near = (y) => os.filter((o) => Math.abs(o.y - y) < 220);
  const bad = (y, tt, c) => near(y).some((o) => { const h = hitColor(o, y, tt); return h !== null && h !== c; });
  frames.push({ t, y: b.y, vy: b.vy, c: b.c, cam, passed, stars, dead, sq: 0 });
  let sq = 0;
  while (t < t0 + T - 1e-9) {
    while (tapI < tp.length && tp[tapI] <= t + 1e-9) { if (!dead) { b.vy = HOP; sq = 1; ev.push({ k: "hop", t, y: b.y, c: b.c }); } tapI++; }
    t += dt;
    if (!dead) {
      const started = b.vy !== 0 || stars > 0 || passed > 0;   // (the game: the ball sits still on the pad until the first tap)
      if (started) { const py = b.y; b.vy += GRAV * dt; b.y += b.vy * dt; sq = Math.max(0, sq - dt * 5);
        for (const s of ob) if (!s.used && s.y <= py + 20 && s.y >= b.y - 20) { s.used = true; ev.push({ k: "orb", t, y: s.y, from: b.c, to: s.to }); b.c = s.to; } }
      const hit = near(b.y).find((o) => { const h = hitColor(o, b.y, t); return h !== null && h !== b.c; });
      if (hit) { dead = true; ev.push({ k: "die", t, y: b.y, c: b.c, n: hit.n, col: hitColor(hit, b.y, t) }); }
      else if (b.y - cam > GH + 20) { dead = true; ev.push({ k: "fall", t, y: b.y }); }
      else {
        for (const o of os) if (!o.passed && b.y < o.y - (o.R2 || o.R || o.L || 20) - BR) { o.passed = true; passed++; ev.push({ k: "pass", t, n: o.n, passed }); if (passed % 10 === 0) ev.push({ k: "zone", t, zone: passed / 10 }); }
        st.forEach((s, i) => { if (!s.got && Math.abs(b.y - s.y) < 30) { s.got = true; stars++; ev.push({ k: "star", t, y: s.y, n: os[i].n, stars }); } });
        cam = Math.min(cam, b.y - GH * 0.55);
      }
    }
    frames.push({ t, y: b.y, vy: b.vy, c: b.c, cam, passed, stars, dead, sq });
  }
  // at(t): the state at time t (between steps: the ball's height eased between frames)
  const at = (tt) => { const k = Math.max(0, Math.min(frames.length - 1.001, (tt - t0) / dt)), i = Math.floor(k), f = k - i, a = frames[i], c = frames[i + 1] || a;
    return { ...a, y: a.y + (c.y - a.y) * f, cam: a.cam + (c.cam - a.cam) * f, t: tt }; };
  const trail = (tt, n = 14) => { const out = []; for (let j = n - 1; j >= 0; j--) { const s = at(tt - j / 60); out.push([s.y, s.c]); } return out; };
  const evAt = (k, i = 0) => ev.filter((e) => e.k === k)[i];
  return { frames, ev, at, trail, evAt, obs: os, orbs: ob, t0, T, dead: ev.find((e) => e.k === "die" || e.k === "fall") };
}
