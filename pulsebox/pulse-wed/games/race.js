/* ==========================================================================
   PULSE WEDNESDAY RACE: one 3D race every Wednesday, different every week.
   The week's seed decides everything: the world (theme), the track layout, the rivals, boost pads and gates; the
   format (Grand Prix, Sprint, Endurance, Slalom) is chosen by the schedule. The race itself is a deterministic
   top-down simulation (so the server can replay every attempt exactly); Three.js only draws it, in 3D, with a
   third-person camera above and behind the car.
   Seed format: '<random>~t<theme index>' (the server picks themes so they don't repeat week to week).
   ========================================================================== */
(function (G) {
  const PW = G.PW;
  /* ---------- the worlds ---------- */
  const THEMES = [
    { id: 'coast', skyTop: 0x5aa8ff, skyBot: 0xffd2b0, shoulder: 0xd9c08a, mtn: [0x7f9a8a, 1], name: 'Sunset Coast', icon: '🌅', sky: 0xff9f7a, fog: 0xffc4a0, ground: 0xefd7a2, verge: 0x9ccf6a, asphalt: 0x3a3f4b, line: 0xffffff, curbA: 0xff4d5e, curbB: 0xffffff, wall: 0xffffff, wallB: 0xff4d5e, sun: 0xfff0d8, hemi: [0xffe2c4, 0xc89a6a], deco: 'palm', grip: 1, off: .55, note: 'Golden hour by the sea.' },
    { id: 'neon', skyTop: 0x05030f, skyBot: 0x2a1450, shoulder: 0x2a2d40, mtn: null, name: 'Neon City', icon: '🌃', night: true, sky: 0x120a2e, fog: 0x1b1040, ground: 0x171a2a, verge: 0x1f2236, asphalt: 0x2a2d3d, line: 0x29e0ff, curbA: 0x29e0ff, curbB: 0xff2e88, wall: 0xff2e88, wallB: 0x8b5cff, sun: 0x8b8cff, hemi: [0x6a5cff, 0x10101a], deco: 'city', grip: 1, off: .5, note: 'Night race through glowing streets.' },
    { id: 'alpine', skyTop: 0x4f9cff, skyBot: 0xdcecff, shoulder: 0xcfd8e4, mtn: [0x8a9ab4, 1], name: 'Alpine Snow', icon: '🏔️', sky: 0xcfe6ff, fog: 0xe6f0ff, ground: 0xf4f8ff, verge: 0xe2ebf6, asphalt: 0x474d5a, line: 0xffffff, curbA: 0x2f80ff, curbB: 0xffffff, wall: 0x2f80ff, wallB: 0xffffff, sun: 0xffffff, hemi: [0xeaf4ff, 0x9aa8c0], deco: 'pine', weather: 'snow', grip: .82, off: .5, note: 'Icy roads: less grip, brake early.' },
    { id: 'desert', skyTop: 0x5fb0ff, skyBot: 0xffe2b8, shoulder: 0xc98a52, mtn: [0xc0703f, 0], name: 'Desert Canyon', icon: '🏜️', sky: 0xffd49a, fog: 0xf5c68c, ground: 0xe0a46a, verge: 0xd89a5c, asphalt: 0x4a4340, line: 0xfff3d6, curbA: 0xffb020, curbB: 0xffffff, wall: 0xc96a3a, wallB: 0xffd49a, sun: 0xfff1d6, hemi: [0xffe6c2, 0xb46a3a], deco: 'cactus', grip: 1, off: .45, note: 'Deep sand off the road slows you right down.' },
    { id: 'autumn', skyTop: 0x58a6ff, skyBot: 0xd6ecff, shoulder: 0xa88a5a, mtn: [0x7d8f9e, 1], name: 'Autumn Forest', icon: '🍁', sky: 0xbfe2ff, fog: 0xd8ecff, ground: 0x6fa548, verge: 0x7fb24f, asphalt: 0x3d424d, line: 0xffffff, curbA: 0xff7a1a, curbB: 0xffffff, wall: 0xffffff, wallB: 0xff7a1a, sun: 0xfff4dc, hemi: [0xe8f3ff, 0x6b8a3a], deco: 'tree', grip: 1, off: .55, note: 'Winding roads through red and gold trees.' },
    { id: 'tropic', skyTop: 0x3fb6ff, skyBot: 0xc8f2ff, shoulder: 0xe9d9a0, mtn: [0x3f8a5a, 0], name: 'Tropical Island', icon: '🏝️', sky: 0x8fdfff, fog: 0xb8ecff, ground: 0x5cc56a, verge: 0xf2e2a8, asphalt: 0x3a404c, line: 0xffffff, curbA: 0x00c2a8, curbB: 0xffffff, wall: 0xffd23f, wallB: 0x00c2a8, sun: 0xffffff, hemi: [0xd8f6ff, 0x4f9a5a], deco: 'jungle', grip: 1, off: .55, water: 0x2bb8e8, note: 'Palm trees, sand and turquoise water.' },
    { id: 'rain', skyTop: 0x0a1018, skyBot: 0x2a3644, shoulder: 0x3a3a36, mtn: [0x1c2632, 0], name: 'Midnight Rain', icon: '🌧️', night: true, sky: 0x0e1622, fog: 0x18222e, ground: 0x26392b, verge: 0x2f4634, asphalt: 0x353c46, line: 0xffe9a8, curbA: 0xffd23f, curbB: 0x222833, wall: 0xb8c4d6, wallB: 0xffd23f, sun: 0x8aa0c8, hemi: [0x5a6e8c, 0x0c1218], deco: 'lamps', weather: 'rain', grip: .86, off: .5, note: 'Wet track: the car slides more in corners.' },
    { id: 'candy', skyTop: 0xff9fdc, skyBot: 0xfff0fa, shoulder: 0xffe6f2, mtn: [0xc9a6ff, 1], name: 'Candy Land', icon: '🍭', sky: 0xffcdee, fog: 0xffe0f4, ground: 0xb5efcf, verge: 0xffd4ea, asphalt: 0x6a5b8c, line: 0xffffff, curbA: 0xff5fb0, curbB: 0xffffff, wall: 0x8be0ff, wallB: 0xff5fb0, sun: 0xffffff, hemi: [0xfff0fa, 0xa0d8c0], deco: 'candy', grip: 1, off: .55, note: 'A sweet track lined with lollipops.' },
  ];
  const HOW = (fmt) => ({
    controls: 'Your car speeds up by itself. On a phone or tablet, hold the left or right side of the screen to steer (further from the middle steers harder) and touch the bottom middle to brake. On a computer, use the arrow keys or A / D to steer and Down or S to brake.',
    ends: fmt === 'sprint' ? 'When you cross the finish line at the end of the course.' : 'When you cross the finish line after the last lap.',
  });
  const SPEC = {   /* per format: track kind, laps, target length (units), rivals, gates */
    gp: { closed: true, laps: 3, len: 8600, rivals: 5, gates: false, boosts: 4 },
    sprint: { closed: false, laps: 1, len: 21000, rivals: 5, gates: false, boosts: 6 },
    endurance: { closed: true, laps: 5, len: 5200, rivals: 5, gates: false, boosts: 2 },
    slalom: { closed: true, laps: 2, len: 9200, rivals: 3, gates: true, boosts: 3 },
  };
  const W = 92, WALL = 150, VMAX = 620, CAR_R = 22;   /* half track width, wall distance from the centre, top speed (units/s), car radius */

  PW.games.race = {
    id: 'race', name: 'Pulse Race', icon: '🏁', tagline: 'One race. One chance. A new track every week.', three: true, themes: THEMES,
    variants: {
      gp: { name: 'Grand Prix', kind: 'time', limit: 240, min: 20000,
        how: { goal: 'Three laps of a brand-new circuit against five rival racers. Your finish time is what counts.', scoring: 'Your total time for 3 laps. Fastest time wins. Hitting walls and rivals slows you down; glowing boost pads speed you up.', length: 'About 1 to 2 minutes.', ...HOW('gp') } },
      sprint: { name: 'Sprint', kind: 'time', limit: 240, min: 24000,
        how: { goal: 'One long point-to-point road from the start line to the finish, racing five rivals.', scoring: 'Your time from start to finish. Fastest time wins. Walls and rivals slow you; boost pads speed you up.', length: 'About 1 to 2 minutes.', ...HOW('sprint') } },
      endurance: { name: 'Endurance', kind: 'time', limit: 240, min: 22000,
        how: { goal: 'Five laps of a short, tight circuit. Keep it clean lap after lap.', scoring: 'Your total time for 5 laps. Fastest time wins. Walls and rivals slow you; boost pads speed you up.', length: 'About 1 to 2 minutes.', ...HOW('endurance') } },
      slalom: { name: 'Slalom', kind: 'time', limit: 240, min: 18000,
        how: { goal: 'Two laps through a circuit full of gates. Drive between each pair of cones.', scoring: 'Your time for 2 laps, plus 2.00 seconds for every gate you miss. Fastest total wins.', length: 'About 1 to 2 minutes.', ...HOW('slalom') } },
    },
    themeOf(seed) { const m = /~t(\d+)$/.exec(String(seed || '')); const i = m ? +m[1] : 0; return THEMES[i % THEMES.length]; },
    make(vid, rng, P, seed) {
      const S = SPEC[vid] || SPEC.gp, T = PW.games.race.themeOf(seed), ev = [];
      const trk = buildTrack(rng, P, S);
      const g = { done: false, score: 0, stats: {}, events: ev, t: 0, trk, theme: T, vid, S };
      g.sc = findShortcut(trk, P, rng);
      /* ---- boost pads and gates along the track ---- */
      const N = trk.n, L = trk.len;
      g.boosts = []; for (let i = 0; i < S.boosts; i++) { const s = L * (i + .55) / S.boosts + rng.range(-L * .06, L * .06); g.boosts.push({ s: clampS(s, trk), d: rng.pick([-46, 0, 46]) }); }
      g.gates = []; if (S.gates) { let s = 700, side = 1; while (s < L - 400) { g.gates.push({ s, d: side * rng.range(26, 46), passed: 0 }); side = -side; s += rng.range(430, 600); } }
      if (g.sc) { g.gates = g.gates.filter(q => !inSpan(q.s, g.sc, trk)); g.boosts = g.boosts.filter(q => !inSpan(q.s, g.sc, trk)); }
      /* ---- the grid: rivals ahead, you start at the back ---- */
      const startS = S.closed ? 0 : 160;
      g.car = { s: startS - 0, x: 0, z: 0, h: 0, v: 0, steer: 0, idx: 0, d: 0, lap: 0, sect: 0, boost: 0, off: 0, hitCool: 0, air: 0 };
      { const p = trk.at(startS - 30, 0); g.car.x = p.x; g.car.z = p.z; g.car.h = p.h; g.car.idx = p.i; }
      g.rivals = []; const names = rng.shuffle(['Nova', 'Blaze', 'Comet', 'Turbo', 'Pixel', 'Frost', 'Echo', 'Zippy', 'Rocket', 'Luna']), cols = rng.shuffle([0xff4d5e, 0x29e0ff, 0xffb020, 0x8b5cff, 0xff7ad9, 0x3dff8b, 0xffffff]);
      for (let i = 0; i < S.rivals; i++) g.rivals.push({ s: startS + 40 + (S.rivals - i) * 70, d: (i % 2 ? 1 : -1) * 34, lane: (i % 2 ? 1 : -1) * 34, v: 0, skill: .78 + .035 * i + rng.range(-.015, .015), name: names[i], col: cols[i], prog: 0, fin: 0, ph: rng.range(0, 6) });
      g.missed = 0; g.hits = 0; g.place = S.rivals + 1; g.finishPlace = 0; g.msg = null;
      /* distance along the race: from the start line (closed tracks start just behind it, so that bit counts as negative) */
      g.finishS = S.closed ? L * S.laps : L - 40; g.startS = startS; g.total = g.finishS - startS;
      g.minMs = Math.floor(g.total / (VMAX * 1.4) * 1000);   /* faster than full boost all the way is impossible */
      g.abs = () => S.closed ? g.car.lap * L + (g.car.sect === 0 && g.car.s > L * .5 ? g.car.s - L : g.car.s) : g.car.s;
      g.progress = () => g.abs() - startS;
      g.step = inp => step(g, inp, P, rng);
      g.drawHud = (c, w, h, fx) => drawHud(g, c, w, h, fx);
      g.mount3d = (host, o) => mount3d(g, host, o || {});
      return g;
    },
  };
  /* THE SECRET SHORTCUT: a narrow dirt path straight across the inside of one corner. It must stay clear of every other
     part of the track, and it's bumpy (slower than the road), so it only saves a little. */
  const SC_W = 34;
  function findShortcut(trk, P, rng) {
    const n = trk.n, cands = [];
    for (const pass of [0, 1]) { if (cands.length) break; const mMax = pass ? 150 : 95, saveMin = pass ? 60 : 100;
    for (let i1 = 0; i1 < n; i1 += 4) for (let m = 30; m <= mMax; m += 5) {
      let i2 = i1 + m; if (trk.closed) i2 %= n; else if (i2 >= n - 30 || i1 < 40) continue;
      const ax = trk.x[i1], az = trk.z[i1], bx = trk.x[i2], bz = trk.z[i2], len = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)), arc = m * (trk.len / n);
      const save = arc - len; if (len < 160 || save < saveMin || save > 420) continue;
      /* clear of the road along the middle of the path, clear of other parts of the track everywhere */
      let ok = true;
      for (let t = .1; t <= .9 && ok; t += .04) { const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, mid = t > .25 && t < .75;
        for (let j = 0; j < n; j += 2) { const dx = px - trk.x[j], dz = pz - trk.z[j], dd = dx * dx + dz * dz;
          let k = j - i1; if (trk.closed) k = ((k % n) + n) % n; if (trk.closed && k > n - 45) k -= n;
          const corner = k >= -40 && k <= m + 40; if (corner && !mid) continue;   /* the ends join this corner's road */
          const need = corner ? W + SC_W + 10 : WALL + 60;   /* off the road in the middle; clear of the rest of the track */
          if (dd < need * need) { ok = false; break; } } }
      if (!ok) continue;
      /* gentle ways on and off: the path leaves and rejoins the road at no more than about 50 degrees */
      const hc = P.atan2(bz - az, bx - ax), ang = h => { let d = hc - P.atan2(trk.hz[h], trk.hx[h]); while (d > P.PI) d -= P.TAU; while (d < -P.PI) d += P.TAU; return Math.abs(d); };
      const ain = ang(i1), aout = ang(i2); if (ain > (pass ? 1.15 : .9) || aout > (pass ? 1.15 : .9)) continue;
      cands.push({ i1, i2, m, ax, az, bx, bz, len, s1: trk.s[i1], s2: trk.s[i1] + arc, save, ain, aout });
    }
    }
    if (!cands.length) return null;
    const c = cands[Math.floor(rng() * cands.length)]; c.w = SC_W;
    /* how fast the dirt is: set so a clean run through it beats the road round that corner by about 0.6 s at most */
    let road = 0; for (let k = 0; k < c.m; k++) { const sv = c.s1 + k * (trk.len / n); road += (trk.len / n) / (VMAX * Math.max(.5, 1 - trk.curvAhead(sv, 360) * 52)); }
    const pathTime = road - .6; c.road = road;
    c.speed = Math.max(.6, Math.min(1, pathTime > .3 ? c.len / pathTime / VMAX : 1));
    return c;
  }
  function inSpan(sv, sc, trk) { let d = sv - sc.s1; if (trk.closed) d = ((d % trk.len) + trk.len) % trk.len; return d >= -60 && d <= sc.s2 - sc.s1 + 60; }
  function onShortcut(sc, x, z) {   /* where along the path (0..1) and how far from its middle line */
    const vx = sc.bx - sc.ax, vz = sc.bz - sc.az, t = Math.max(0, Math.min(1, ((x - sc.ax) * vx + (z - sc.az) * vz) / (sc.len * sc.len)));
    const px = sc.ax + vx * t, pz = sc.az + vz * t; return { t, dist: Math.sqrt((x - px) * (x - px) + (z - pz) * (z - pz)), px, pz };
  }
  function clampS(s, trk) { return trk.closed ? ((s % trk.len) + trk.len) % trk.len : Math.max(60, Math.min(trk.len - 60, s)); }

  /* ---------- the track: a smooth closed loop or an open road, checked so its walls never overlap ---------- */
  function buildTrack(rng, P, S) {
    let pts = null;
    for (let tries = 0; tries < 150 && !pts; tries++) {
      const raw = S.closed ? loopPoints(rng, P, S) : roadPoints(rng, P, S);
      const sm = resample(raw, 12, S.closed);
      const len = sm.len; const k = S.len / len;
      const sc = sm.pts.map(p => [p[0] * k, p[1] * k]);
      const fin = resample(sc, 10, S.closed);
      if (valid(fin.pts, S.closed, P)) pts = fin;
    }
    if (!pts) { const raw = []; for (let i = 0; i < 24; i++) { const a = i / 24 * P.TAU; raw.push([P.cos(a) * 1400, P.sin(a) * 900]); } const sm = resample(raw, 12, true), k = S.len / sm.len; pts = resample(sm.pts.map(p => [p[0] * k, p[1] * k]), 10, true); }
    return makeTrack(pts.pts, S.closed, P);
  }
  function loopPoints(rng, P, S) {
    const short = S.len < 7000, n = short ? rng.int(6, 9) : rng.int(9, 14), out = [], ell = rng.range(.7, 1.35), rot = rng.range(0, P.TAU), lo = short ? .62 : .45;
    for (let i = 0; i < n; i++) { const a = (i + rng.range(-.3, .3)) / n * P.TAU, r = 1000 * rng.range(lo, 1); const x = P.cos(a) * r * ell, y = P.sin(a) * r; out.push([x * P.cos(rot) - y * P.sin(rot), x * P.sin(rot) + y * P.cos(rot)]); }
    return catmull(out, true);
  }
  function roadPoints(rng, P, S) {
    const out = [[0, 0]]; let x = 0, y = 0, h = rng.range(0, P.TAU), total = 0;
    while (total < S.len * 1.05) {
      const st = rng.range(350, 1100); for (let s = 30; s <= st; s += 30) { x += P.cos(h) * 30; y += P.sin(h) * 30; out.push([x, y]); } total += st;
      const r = rng.range(W * 2.2, W * 6), ang = rng.range(.5, 2.4) * (rng.chance(.5) ? 1 : -1), steps = Math.max(4, Math.ceil(Math.abs(ang) * r / 30));
      for (let i = 0; i < steps; i++) { h += ang / steps; x += P.cos(h) * Math.abs(ang) * r / steps; y += P.sin(h) * Math.abs(ang) * r / steps; out.push([x, y]); } total += Math.abs(ang) * r;
    }
    return out;
  }
  function catmull(p, closed) {
    const out = [], n = p.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
      for (let t = 0; t < 1; t += .05) { const t2 = t * t, t3 = t2 * t;
        out.push([.5 * ((2 * b[0]) + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3),
                  .5 * ((2 * b[1]) + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3)]); }
    }
    return out;
  }
  function resample(p, step, closed) {   /* points every `step` units along the path */
    const src = closed ? p.concat([p[0]]) : p, out = [[src[0][0], src[0][1]]]; let acc = 0, len = 0;
    for (let i = 1; i < src.length; i++) {
      let [ax, ay] = src[i - 1]; const [bx, by] = src[i]; let seg = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)); len += seg;
      while (acc + seg >= step) { const t = (step - acc) / seg; ax = ax + (bx - ax) * t; ay = ay + (by - ay) * t; out.push([ax, ay]); seg = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)); acc = 0; }
      acc += seg;
    }
    if (closed) { const f = out[0], l = out[out.length - 1]; if ((f[0] - l[0]) * (f[0] - l[0]) + (f[1] - l[1]) * (f[1] - l[1]) < step * step * .25) out.pop(); }
    return { pts: out, len };
  }
  function valid(p, closed, P) {
    /* two stretches of road far apart along the way must also be far apart on the ground, so their walls never meet
       (stretches closer along the road than this are one corner, which the radius check below covers) */
    const n = p.length, need = WALL * 2 + 30, need2 = need * need, gap = Math.ceil(need * 2 / 10);
    for (let i = 0; i < n; i += 2) for (let j = i + gap; j < n; j += 2) {
      if (closed && n - (j - i) < gap) continue;
      const dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1]; if (dx * dx + dy * dy < need2) return false;
    }
    /* corners no tighter than the inner wall allows */
    const k = 8;
    for (let i = 0; i < n; i++) {
      if (!closed && (i < k || i >= n - k)) continue;
      const a = p[(i - k + n) % n], b = p[i], c = p[(i + k) % n];
      const h1 = P.atan2(b[1] - a[1], b[0] - a[0]), h2 = P.atan2(c[1] - b[1], c[0] - b[0]); let dh = h2 - h1; while (dh > P.PI) dh -= P.TAU; while (dh < -P.PI) dh += P.TAU;
      const r = (k * 10) / Math.max(1e-6, Math.abs(dh)); if (r < WALL + 30) return false;
    }
    return true;
  }
  function makeTrack(pts, closed, P) {
    const n = pts.length, cx = pts.reduce((a, p) => a + p[0], 0) / n, cz = pts.reduce((a, p) => a + p[1], 0) / n;
    const x = new Float64Array(n), z = new Float64Array(n), hx = new Float64Array(n), hz = new Float64Array(n), s = new Float64Array(n), curv = new Float64Array(n);
    for (let i = 0; i < n; i++) { x[i] = pts[i][0] - cx; z[i] = pts[i][1] - cz; }
    let acc = 0;
    for (let i = 0; i < n; i++) { const j = closed ? (i + 1) % n : Math.min(n - 1, i + 1), k = closed ? (i - 1 + n) % n : Math.max(0, i - 1);
      let dx = x[j] - x[k], dz = z[j] - z[k]; const l = Math.sqrt(dx * dx + dz * dz) || 1; hx[i] = dx / l; hz[i] = dz / l;
      if (i > 0) acc += Math.sqrt((x[i] - x[i - 1]) * (x[i] - x[i - 1]) + (z[i] - z[i - 1]) * (z[i] - z[i - 1])); s[i] = acc; }
    const len = closed ? acc + Math.sqrt((x[0] - x[n - 1]) * (x[0] - x[n - 1]) + (z[0] - z[n - 1]) * (z[0] - z[n - 1])) : acc;
    for (let i = 0; i < n; i++) { const a = closed ? (i - 6 + n) % n : Math.max(0, i - 6), b = closed ? (i + 6) % n : Math.min(n - 1, i + 6);
      let dh = P.atan2(hz[b], hx[b]) - P.atan2(hz[a], hx[a]); while (dh > P.PI) dh -= P.TAU; while (dh < -P.PI) dh += P.TAU; curv[i] = dh / 120; }
    const T = { n, x, z, hx, hz, s, curv, len, closed,
      idxAt(sv) { sv = closed ? ((sv % len) + len) % len : Math.max(0, Math.min(len, sv)); let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s[m] <= sv) lo = m; else hi = m - 1; } return lo; },
      at(sv, d) { const i = T.idxAt(sv), j = closed ? (i + 1) % n : Math.min(n - 1, i + 1); const segL = (j === 0 ? len : s[j]) - s[i] || 1, svv = closed ? ((sv % len) + len) % len : sv, t = Math.max(0, Math.min(1, (svv - s[i]) / segL));
        const px = x[i] + (x[j] - x[i]) * t, pz = z[i] + (z[j] - z[i]) * t, tx = hx[i] + (hx[j] - hx[i]) * t, tz = hz[i] + (hz[j] - hz[i]) * t, tl = Math.sqrt(tx * tx + tz * tz) || 1;
        return { x: px - (tz / tl) * d, z: pz + (tx / tl) * d, h: P.atan2(tz, tx), i }; },
      curvAhead(sv, look) { let m = 0; for (let k = 0; k <= look; k += 60) { const c = Math.abs(curv[T.idxAt(sv + k)]); if (c > m) m = c; } return m; },
    };
    return T;
  }
  /* where a point is on the track: nearest centre-line sample near the last one, then the exact distance along and across */
  function locate(trk, px, pz, hint, win = 14) {
    const n = trk.n; let best = hint, bd = 1e18;
    for (let k = -win; k <= win; k++) { let i = hint + k; if (trk.closed) i = (i + n) % n; else if (i < 0 || i >= n) continue;
      const dx = px - trk.x[i], dz = pz - trk.z[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } }
    const i = best, dx = px - trk.x[i], dz = pz - trk.z[i];
    const along = dx * trk.hx[i] + dz * trk.hz[i], across = -dx * trk.hz[i] + dz * trk.hx[i];
    let sv = trk.s[i] + along; if (trk.closed) sv = ((sv % trk.len) + trk.len) % trk.len;
    return { i, s: sv, d: across };
  }

  /* ---------- one step of the race ---------- */
  function step(g, inp, P) {
    const c = g.car, trk = g.trk, T = g.theme, S = g.S; g.t++;
    if (g.msg && --g.msg.t <= 0) g.msg = null;
    /* controls: steer toward the side held (analogue on touch), brake at the bottom middle or with Down */
    let target = 0, brake = !!(inp.k & 8);
    if (inp.down) { const bottom = inp.y > 800 && Math.abs(inp.x - 500) < 190; if (bottom) brake = true; else { const dx = inp.x - 500; target = Math.abs(dx) < 30 ? 0 : P.clamp((dx - P.sign(dx) * 30) / 300, -1, 1); } }
    if (inp.k & 1) target = -1; if (inp.k & 2) target = 1;
    c.steer += P.clamp(target - c.steer, -.14, .14);
    /* speed */
    const off = Math.abs(c.d) > W, boosting = c.boost > 0; if (c.boost > 0) c.boost--; if (c.hitCool > 0) c.hitCool--;
    const dirt = off && c.onSc;
    let vmax = VMAX * (boosting ? 1.35 : 1) * (dirt ? g.sc.speed : off ? T.off : 1);
    if (brake) c.v = Math.max(0, c.v - 1100 / 60);
    else c.v += (vmax - c.v) * (c.v > vmax ? .04 : (boosting ? .03 : .0105 + .006 * T.grip));
    if (off && !dirt) { c.off++; c.v *= .996; }
    /* turning: needs some speed, less sharp near top speed, and less grip on snow and rain */
    const sp = c.v / VMAX, turn = 2.55 * T.grip * Math.min(1, c.v / 200) * (1.12 - .42 * Math.min(1.2, sp));
    c.h += c.steer * turn / 60;
    c.x += P.cos(c.h) * c.v / 60; c.z += P.sin(c.h) * c.v / 60;
    /* the secret path: while on it, look for the track near the matching point of the corner */
    let sh = g.sc ? onShortcut(g.sc, c.x, c.z) : null;
    if (sh && sh.dist < g.sc.w && sh.t > 0 && sh.t < 1) { const m = g.sc.m, i = g.sc.i1 + Math.round(sh.t * m); c.idx = trk.closed ? i % trk.n : Math.min(trk.n - 1, i); }
    /* the walls (none across the path; its own edges keep you on it) */
    const near = sh && sh.dist < g.sc.w + 100, win = near ? 14 + (g.sc.m >> 1) : 14;
    let loc = locate(trk, c.x, c.z, c.idx, win); c.idx = loc.i;
    c.onSc = !!(sh && sh.dist < g.sc.w);
    if (sh && !c.onSc && Math.abs(loc.d) > W + 10 && sh.t > .06 && sh.t < .94 && sh.dist < g.sc.w + 90) {
      const k = (sh.dist - (g.sc.w - 4)) / sh.dist; c.x -= (c.x - sh.px) * k; c.z -= (c.z - sh.pz) * k; c.v *= .9; if (c.hitCool === 0 && c.v > 120) { g.events.push({ t: 'hit' }); c.hitCool = 20; }
      sh = onShortcut(g.sc, c.x, c.z); c.onSc = true; loc = locate(trk, c.x, c.z, c.idx, win); c.idx = loc.i;
    }
    if (Math.abs(loc.d) > WALL - CAR_R && !c.onSc) {
      const sd = P.sign(loc.d), push = Math.abs(loc.d) - (WALL - CAR_R), nx = -trk.hz[loc.i] * sd, nz = trk.hx[loc.i] * sd;
      c.x -= nx * push; c.z -= nz * push;
      const into = P.cos(c.h) * nx + P.sin(c.h) * nz; if (into > 0) { c.v *= 1 - .55 * into; c.h -= sd * into * .35; }
      c.v = Math.min(c.v, VMAX * .42) * .975; c.wall = (c.wall || 0) + 1;   /* scraping along a wall slows you right down */
      if (c.hitCool === 0 && c.v > 120) { g.events.push({ t: 'hit' }); g.hits++; c.hitCool = 20; }
      loc = locate(trk, c.x, c.z, c.idx); c.idx = loc.i;
    }
    if (!trk.closed && loc.s < 20) { const p = trk.at(20, loc.d); c.x = p.x; c.z = p.z; c.v *= .5; loc = locate(trk, c.x, c.z, c.idx); }   /* the start line is a wall on a sprint */
    /* laps: eight sectors in order, then the line */
    const prevS = c.s; c.s = loc.s; c.d = loc.d;
    if (c.onSc && Math.abs(loc.d) > W) { let sv = g.sc.s1 + sh.t * (g.sc.s2 - g.sc.s1); if (trk.closed) sv = ((sv % trk.len) + trk.len) % trk.len; c.s = sv; if (!c.usedSc) { c.usedSc = 1; g.found = 1; g.msg = { text: 'SECRET SHORTCUT!', t: 80 }; g.events.push({ t: 'good' }); } }
    if (trk.closed) {
      const sect = Math.floor(c.s / trk.len * 8);
      if (sect !== 0 && (sect === (c.sect + 1) % 8 || sect === (c.sect + 2) % 8)) c.sect = sect;   /* the shortcut may skip a sector boundary */
      if (prevS > trk.len * .85 && c.s < trk.len * .15 && c.sect === 7) { c.lap++; c.sect = 0;
        if (c.lap >= S.laps) finish(g); else { g.events.push({ t: 'score' }); g.msg = { text: c.lap === S.laps - 1 ? 'FINAL LAP!' : 'LAP ' + (c.lap + 1) + ' / ' + S.laps, t: 90 }; } }
    } else if (c.s >= trk.len - 40) finish(g);
    /* boost pads */
    for (const b of g.boosts) { const ds = c.s - b.s; if (ds >= 0 && ds < 70 && Math.abs(c.d - b.d) < 36 && c.boost < 50) { c.boost = 75; g.events.push({ t: 'whoosh' }); g.msg = { text: 'BOOST!', t: 40 }; } }
    /* gates: through each pair of cones, or 2 seconds added */
    for (const gt of g.gates) { if (gt.passed === g.car.lap + 1) continue; const ds = c.s - gt.s;
      if (ds >= 0 && ds < 40 && (prevS < gt.s || prevS > c.s)) { if (Math.abs(c.d - gt.d) <= 40) { g.events.push({ t: 'good' }); } else { g.missed++; g.events.push({ t: 'bad' }); g.msg = { text: 'MISSED GATE  +2.00s', t: 70 }; } gt.passed = g.car.lap + 1; } }
    /* rivals: follow the track, slowing for corners; you can bump into them */
    const me = g.abs(); let ahead = 0;
    for (const r of g.rivals) {
      { const tv = VMAX * r.skill * (r.fin ? .55 : 1) * Math.max(.5, 1 - trk.curvAhead(r.s, 360) * 52);   /* after the line they cruise on */
        r.v += (tv - r.v) * .02; r.s += r.v / 60; r.prog += r.v / 60; if (!S.closed) r.s = Math.min(r.s, trk.len + 400);
        r.d = 34 * P.sin(r.prog / 900 + r.ph); r.lane += P.clamp(r.d - r.lane, -.6, .6);
        if (!r.fin && r.s >= g.finishS) r.fin = g.t; }
      const rp = trk.at(r.s, r.lane); r.x = rp.x; r.z = rp.z; r.h = rp.h;
      const dx = c.x - r.x, dz = c.z - r.z, dd = dx * dx + dz * dz, R2 = (CAR_R * 2) * (CAR_R * 2);
      if (!g.done && !r.fin && dd < R2 && dd > 1e-6) { const dl = Math.sqrt(dd), push = CAR_R * 2 - dl; c.x += dx / dl * push; c.z += dz / dl * push; c.v *= .985; if (c.hitCool === 0) { g.events.push({ t: 'hit' }); c.hitCool = 20; } }
      if (r.fin || r.s > me) ahead++;
    }
    g.place = ahead + 1;
    g.score = Math.round(g.t * 1000 / 60) + g.missed * 2000;
    g.stats = { missed: g.missed, hits: g.hits, off: c.off, place: g.place, shortcut: c.usedSc ? 1 : 0 };
  }
  function finish(g) { g.done = true; g.finishPlace = g.place; g.events.push({ t: 'good' }); g.msg = { text: 'FINISH!', t: 999 }; g.score = Math.round(g.t * 1000 / 60) + g.missed * 2000; }

  /* ---------- the heads-up display (2D, over the 3D view) ---------- */
  function drawHud(g, c, w, h, fx) {
    const D = PW.D, k = Math.min(w, h) / 1000, c0 = g.car, S = g.S;
    c.save(); c.scale(k, k); const W2 = w / k, H2 = h / k;
    const pill = (x, y, ww, hh) => D.box(c, x, y, ww, hh, 20, 'rgba(8,10,20,.62)', 'rgba(255,255,255,.12)', 2);
    pill(24, 24, 260, 92); D.text(c, S.closed ? 'LAP' : 'DISTANCE', 48, 50, 22, 'rgba(255,255,255,.65)', 'left', 800);
    D.text(c, S.closed ? Math.min(S.laps, c0.lap + 1) + ' / ' + S.laps : Math.max(0, Math.min(100, Math.round(g.progress() / g.total * 100))) + '%', 48, 88, 44, '#fff', 'left', 900);
    pill(W2 / 2 - 110, 24, 220, 92); D.text(c, 'POSITION', W2 / 2, 50, 22, 'rgba(255,255,255,.65)', 'center', 800);
    D.text(c, ['1st', '2nd', '3rd', '4th', '5th', '6th'][g.place - 1] + ' / ' + (g.rivals.length + 1), W2 / 2, 88, 44, g.place === 1 ? '#ffd23f' : '#fff', 'center', 900);
    pill(W2 - 284, 24, 260, 92); D.text(c, 'TIME', W2 - 48, 50, 22, 'rgba(255,255,255,.65)', 'right', 800); D.text(c, PW.fmt('time', g.score), W2 - 48, 88, 44, '#c6ff3d', 'right', 900);
    if (g.gates.length) { pill(24, 128, 260, 56); D.text(c, 'Gates missed: ' + g.missed, 48, 157, 26, g.missed ? '#ff8a96' : '#fff', 'left', 800); }
    /* minimap */
    const mm = 220, mx = W2 - mm - 24, my = 132, trk = g.trk; if (!g._mm) { let a = 1e9, b = -1e9, cc = 1e9, d = -1e9; for (let i = 0; i < trk.n; i++) { a = Math.min(a, trk.x[i]); b = Math.max(b, trk.x[i]); cc = Math.min(cc, trk.z[i]); d = Math.max(d, trk.z[i]); } g._mm = { a, b, cc, d, s: (mm - 30) / Math.max(b - a, d - cc) }; }
    const M = g._mm, X = v => mx + 15 + (v - M.a) * M.s + ((mm - 30) - (M.b - M.a) * M.s) / 2, Y = v => my + 15 + (v - M.cc) * M.s + ((mm - 30) - (M.d - M.cc) * M.s) / 2;
    D.box(c, mx, my, mm, mm, 22, 'rgba(8,10,20,.5)', 'rgba(255,255,255,.1)', 2);
    c.beginPath(); for (let i = 0; i < trk.n; i += 3) { i ? c.lineTo(X(trk.x[i]), Y(trk.z[i])) : c.moveTo(X(trk.x[i]), Y(trk.z[i])); } if (trk.closed) c.closePath(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
    for (const r of g.rivals) D.circle(c, X(r.x || 0), Y(r.z || 0), 7, '#' + r.col.toString(16).padStart(6, '0'));
    D.circle(c, X(c0.x), Y(c0.z), 10, '#c6ff3d', '#0a0c12', 3);
    /* speed */
    const kmh = Math.round(c0.v * .36); pill(24, H2 - 120, 230, 96); D.text(c, kmh, 140, H2 - 78, 52, c0.boost > 0 ? '#29e0ff' : '#fff', 'center', 900); D.text(c, 'km/h', 140, H2 - 40, 20, 'rgba(255,255,255,.6)', 'center', 800);
    if (g.t < 240 && !g.done) { c.globalAlpha = Math.max(0, Math.min(1, (240 - g.t) / 60)); const hy = w < h ? H2 - 230 : H2 - 120; D.box(c, W2 / 2 - 330, hy, 660, 70, 24, 'rgba(8,10,20,.55)'); D.text(c, 'Hold left / right to steer · bottom middle to brake', W2 / 2, hy + 35, 26, '#fff', 'center', 700); c.globalAlpha = 1; }
    if (g.msg) { const a = Math.min(1, g.msg.t / 20); c.globalAlpha = a; D.title(c, g.msg.text, W2 / 2, H2 * .34, g.msg.text.length > 12 ? 64 : 96, g.msg.text === 'BOOST!' ? '#29e0ff' : g.msg.text.startsWith('MISSED') ? '#ff8a96' : '#ffd23f'); c.globalAlpha = 1; }
    if (g.done) { D.title(c, g.finishPlace === 1 ? 'YOU WON THE RACE!' : 'FINISH!  ' + ['1st', '2nd', '3rd', '4th', '5th', '6th'][g.finishPlace - 1] + ' place', W2 / 2, H2 * .48, 74, '#ffd23f'); }
    c.restore();
  }

  /* ---------- 3D: the world, the cars and the chase camera (Three.js; drawing only, never changes the race) ---------- */
  function mount3d(g, host, o) {
    const THREE = G.THREE; if (!THREE) throw new Error('3D engine not loaded');
    const T = g.theme, trk = g.trk, U = .1, n = trk.n;   /* world units: 1 track unit = 0.1 m */
    const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || Math.min(innerWidth, innerHeight) < 600;
    const renderer = new THREE.WebGLRenderer({ antialias: !mobile || (G.devicePixelRatio || 1) < 2, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.still });
    renderer.setPixelRatio(Math.min(mobile ? 1.5 : 2, G.devicePixelRatio || 1));
    renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; host.appendChild(cv);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(T.skyBot); scene.fog = new THREE.Fog(T.skyBot, 160, T.night ? 520 : 900);
    const cam = new THREE.PerspectiveCamera(60, 1, .3, 6000);
    const mats = [], geos = []; const keep = gg => (geos.push(gg), gg);
    const M = (color, extra) => { const m = new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {})); mats.push(m); return m; };
    const B = (color, extra) => { const m = new THREE.MeshBasicMaterial(Object.assign({ color }, extra || {})); mats.push(m); return m; };
    scene.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.night ? 1.15 : .62));
    const sun = new THREE.DirectionalLight(T.sun, T.night ? .6 : .95); sun.castShadow = !mobile; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 10; sc.far = 400; sun.shadow.bias = -.0005; scene.add(sun); scene.add(sun.target);
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9; for (let i = 0; i < n; i++) { minX = Math.min(minX, trk.x[i]); maxX = Math.max(maxX, trk.x[i]); minZ = Math.min(minZ, trk.z[i]); maxZ = Math.max(maxZ, trk.z[i]); }
    const cxw = (minX + maxX) / 2 * U, czw = (minZ + maxZ) / 2 * U, half = Math.max(maxX - minX, maxZ - minZ) * U / 2;
    const rnd = PW.rng('deco' + trk.len + n + T.id);
    /* sky: a soft gradient dome that follows the camera, clouds, and a ring of distant mountains */
    const skyG = keep(new THREE.SphereGeometry(3000, 24, 12)), top = new THREE.Color(T.skyTop), bot = new THREE.Color(T.skyBot), cols = [];
    for (let i = 0; i < skyG.attributes.position.count; i++) { const y = skyG.attributes.position.getY(i) / 3000, k = Math.max(0, Math.min(1, y * 1.6)); const c = bot.clone().lerp(top, k); cols.push(c.r, c.g, c.b); }
    skyG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); const sky = new THREE.Mesh(skyG, B(0xffffff, { vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -2; scene.add(sky);
    if (T.night) { const sp = []; for (let i = 0; i < 500; i++) { const a = rnd() * 6.283, e = .15 + rnd() * .8, r = 2800; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); } const sg = keep(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false })); mats.push(stars.material); sky.add(stars); }
    else { const cm = M(0xffffff, { emissive: 0x666666, fog: false }), cg = keep(new THREE.IcosahedronGeometry(1, 1));
      for (let i = 0; i < 18; i++) { const a = rnd() * 6.283, r = half + 500 + rnd() * 900, grp = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(cg, cm); m.scale.set(40 + rnd() * 50, 16 + rnd() * 14, 30 + rnd() * 30); m.position.set((k - 2) * 45 + rnd() * 20, rnd() * 14, rnd() * 30); grp.add(m); } grp.position.set(cxw + Math.cos(a) * r, 220 + rnd() * 160, czw + Math.sin(a) * r); grp.rotation.y = rnd() * 6; scene.add(grp); } }
    if (T.mtn) { const mc = new THREE.Color(T.mtn[0]).lerp(new THREE.Color(T.skyBot), .35), mm = M(mc.getHex(), { fog: false, flatShading: true }), snow = M(0xffffff, { fog: false, flatShading: true }), mg = keep(new THREE.ConeGeometry(1, 1, 6, 1)), sg = keep(new THREE.ConeGeometry(1, 1, 6, 1));
      const R0 = half + 650; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + rnd() * .12, r = R0 + rnd() * 500, h = 160 + rnd() * 260, w = 180 + rnd() * 220, m = new THREE.Mesh(mg, mm); m.scale.set(w, h, w * (.7 + rnd() * .5)); m.position.set(cxw + Math.cos(a) * r, h / 2 - 8, czw + Math.sin(a) * r); m.rotation.y = rnd() * 6; scene.add(m);
        if (T.mtn[1] && h > 250) { const c = new THREE.Mesh(sg, snow); c.scale.set(w * .32, h * .32, w * .32 * (m.scale.z / m.scale.x)); c.position.set(m.position.x, h - 8 - h * .16 + .5, m.position.z); c.rotation.y = m.rotation.y; scene.add(c); } } }
    if (T.deco === 'city') { const bm = M(0x14162a, { fog: false }), wm = [0x29e0ff, 0xff2e88, 0x8b5cff].map(c => B(c, { fog: false })), bg = keep(new THREE.BoxGeometry(1, 1, 1));
      for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, r = half + 500 + rnd() * 600, h = 60 + rnd() * 220, w = 40 + rnd() * 60, m = new THREE.Mesh(bg, bm); m.scale.set(w, h, w); m.position.set(cxw + Math.cos(a) * r, h / 2, czw + Math.sin(a) * r); scene.add(m); const l = new THREE.Mesh(bg, wm[i % 3]); l.scale.set(w * 1.01, 2, w * 1.01); l.position.set(m.position.x, h * (.3 + rnd() * .6), m.position.z); scene.add(l); } }
    /* the ground, and the sea round the island */
    if (T.water) { const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(9000, 9000)), M(T.water)); sea.rotation.x = -Math.PI / 2; sea.position.set(cxw, -.8, czw); scene.add(sea);
      const isl = new THREE.Mesh(keep(new THREE.CircleGeometry(1, 48)), M(T.ground)); isl.rotation.x = -Math.PI / 2; isl.position.set(cxw, -.3, czw); isl.scale.set((maxX - minX) * U / 2 + 180, (maxZ - minZ) * U / 2 + 180, 1); isl.receiveShadow = true; scene.add(isl); }
    else { const gr = new THREE.Mesh(keep(new THREE.PlaneGeometry(9000, 9000)), M(T.ground)); gr.rotation.x = -Math.PI / 2; gr.position.set(cxw, -.3, czw); gr.receiveShadow = true; scene.add(gr); }
    /* road ribbons: grass verge, dirt shoulder (red/white curbs only on the tight corners), asphalt, white lines */
    const tight = i => Math.abs(trk.curv[i]) > .0022;
    function ribbon(d1, d2, y, colorFn, every = 1, from = 0, to = n + (trk.closed ? 1 : 0)) {
      const pos = [], col = [], idx = [], c = new THREE.Color();
      for (let k = from; k < to; k += every) { const i = k % n, nx = -trk.hz[i], nz = trk.hx[i]; pos.push((trk.x[i] + nx * d1) * U, y, (trk.z[i] + nz * d1) * U, (trk.x[i] + nx * d2) * U, y, (trk.z[i] + nz * d2) * U); c.set(colorFn(k, i)); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
      const m = pos.length / 6; for (let k = 0; k < m - 1; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const gg = keep(new THREE.BufferGeometry()); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const mesh = new THREE.Mesh(gg, M(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); mesh.receiveShadow = true; scene.add(mesh); return mesh;
    }
    ribbon(-(WALL + 40), WALL + 40, -.1, () => T.verge, 2);
    const curb = (k, i) => tight(i) ? (Math.floor(k / 2) % 2 ? T.curbA : T.curbB) : T.shoulder;
    ribbon(-W - 16, -W, .02, curb); ribbon(W, W + 16, .02, curb);
    const asph = new THREE.Color(T.asphalt); ribbon(-W, W, .04, (k) => { const c = asph.clone(); c.offsetHSL(0, 0, (((k * 7919) % 11) / 11 - .5) * .018); return c.getHex(); });
    ribbon(-W + 3, -W + 7, .06, () => T.line); ribbon(W - 7, W - 3, .06, () => T.line);
    { const dash = keep(new THREE.PlaneGeometry(.3, 2.4)), dm = M(T.line); for (let i = 0; i < n - 2; i += 9) { const m = new THREE.Mesh(dash, dm); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(trk.hz[i], trk.hx[i]) + Math.PI / 2; m.position.set(trk.x[i] * U, .07, trk.z[i] * U); scene.add(m); } }
    /* the secret shortcut: a narrow, bumpy dirt path across the inside of one corner (no sign, no arrows) */
    const SC = g.sc; const inPath = (x, z, pad) => { if (!SC) return false; const r = onShortcut(SC, x, z); return r.dist < SC.w + pad && r.t > 0 && r.t < 1; };
    if (SC) { const dx = SC.bx - SC.ax, dz = SC.bz - SC.az, L2 = SC.len, steps = Math.ceil(L2 / 20), pos = [], idx = [], nx = -dz / L2, nz = dx / L2;
      for (let k = 0; k <= steps; k++) { const t = k / steps, x = SC.ax + dx * t, z = SC.az + dz * t, w = SC.w * (1 + .12 * Math.sin(k * 1.7)); pos.push((x - nx * w) * U, .03, (z - nz * w) * U, (x + nx * w) * U, .03, (z + nz * w) * U); }
      for (let k = 0; k < steps; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const gg = keep(new THREE.BufferGeometry()); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const path = new THREE.Mesh(gg, M(T.night ? 0x4a4036 : 0xa8865a, { side: THREE.DoubleSide })); path.receiveShadow = true; scene.add(path);
      const tuft = keep(new THREE.ConeGeometry(.35, .7, 5)), tm = M(T.verge); for (let k = 0; k < 40; k++) { const t = rnd(), side = rnd() < .5 ? -1 : 1, x = SC.ax + dx * t + nx * side * SC.w * (.9 + rnd() * .3), z = SC.az + dz * t + nz * side * SC.w * (.9 + rnd() * .3), m = new THREE.Mesh(tuft, tm); m.position.set(x * U, .35, z * U); scene.add(m); } }
    /* barriers: white guard posts with red reflectors (glowing rails in the city), with a gap where the shortcut leaves */
    { const spots = []; for (const sd of [1, -1]) for (let i = 0; i < n; i += 4) { const x = trk.x[i] - trk.hz[i] * WALL * sd, z = trk.z[i] + trk.hx[i] * WALL * sd; if (!inPath(x, z, 20)) spots.push([x * U, z * U]); }
      if (T.deco === 'city') { const im = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(.5, .9, 4.2)), B(0xff2e88), spots.length), o3 = new THREE.Object3D(); spots.forEach((p, k) => { o3.position.set(p[0], .45, p[1]); const i = (k % (n / 4 | 0)) * 4; o3.rotation.y = -Math.atan2(trk.hz[Math.min(n - 1, i)], trk.hx[Math.min(n - 1, i)]) + Math.PI / 2; o3.updateMatrix(); im.setMatrixAt(k, o3.matrix); }); scene.add(im); }
      else { const pg = keep(new THREE.BoxGeometry(.22, 1, .22)), rg = keep(new THREE.BoxGeometry(.24, .16, .24)), pm = new THREE.InstancedMesh(pg, M(T.deco === 'candy' ? 0xffffff : 0xf4f4f0), spots.length), rm = new THREE.InstancedMesh(rg, B(T.deco === 'candy' ? 0xff5fb0 : 0xff3b30), spots.length), o3 = new THREE.Object3D();
        spots.forEach((p, k) => { o3.position.set(p[0], .5, p[1]); o3.updateMatrix(); pm.setMatrixAt(k, o3.matrix); o3.position.y = .82; o3.updateMatrix(); rm.setMatrixAt(k, o3.matrix); }); pm.castShadow = !mobile; scene.add(pm, rm); } }
    /* chevron signs on the outside of the tight corners */
    { const cv2 = document.createElement('canvas'); cv2.width = 128; cv2.height = 96; const x = cv2.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#ffcf1a'; x.beginPath(); x.moveTo(36, 14); x.lineTo(70, 48); x.lineTo(36, 82); x.lineTo(58, 82); x.lineTo(92, 48); x.lineTo(58, 14); x.closePath(); x.fill();
      const tex = new THREE.CanvasTexture(cv2), board = keep(new THREE.PlaneGeometry(1.6, 1.2)), post = keep(new THREE.BoxGeometry(.12, 1.6, .12)), bm = M(0xffffff, { map: tex, side: THREE.DoubleSide }), pm = M(0xdedede);
      let last = -99, count = 0; for (let i = 0; i < n && count < 60; i++) { if (!tight(i) || i - last < 7) continue; last = i; count++;
        const sd = trk.curv[i] > 0 ? -1 : 1, d = WALL - 6, x0 = (trk.x[i] - trk.hz[i] * d * sd) * U, z0 = (trk.z[i] + trk.hx[i] * d * sd) * U; if (inPath(x0 / U, z0 / U, 30)) continue;
        const grp = new THREE.Group(), b = new THREE.Mesh(board, bm), p = new THREE.Mesh(post, pm); b.position.y = 1.9; p.position.y = .8; if (sd > 0) b.scale.x = -1; grp.add(b, p);
        grp.position.set(x0, 0, z0); grp.rotation.y = -Math.atan2(trk.hz[i], trk.hx[i]) - Math.PI / 2; scene.add(grp); } }
    /* start / finish */
    { const c3 = document.createElement('canvas'); c3.width = 128; c3.height = 32; const x = c3.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#111'; x.fillRect(i * 8, j * 8, 8, 8); }
      const tex = new THREE.CanvasTexture(c3), lines = [g.S.closed ? 0 : 20].concat(g.S.closed ? [] : [trk.len - 40]);
      for (const sv of lines) { const p = trk.at(sv, 0), m = new THREE.Mesh(keep(new THREE.PlaneGeometry(W * 2 * U, 2.4)), M(0xffffff, { map: tex })); m.rotation.x = -Math.PI / 2; m.rotation.z = -p.h + Math.PI / 2; m.position.set(p.x * U, .08, p.z * U); scene.add(m);
        const arch = new THREE.Group(), postG = keep(new THREE.BoxGeometry(.7, 6.5, .7)), bar = keep(new THREE.BoxGeometry(W * 2 * U + 3, 1.4, .8)), mp = M(0x2a2e3e);
        const l = new THREE.Mesh(postG, mp), r = new THREE.Mesh(postG, mp); l.position.set(-(W * U + 1.5), 3.25, 0); r.position.set(W * U + 1.5, 3.25, 0);
        const c4 = document.createElement('canvas'); c4.width = 512; c4.height = 64; const y = c4.getContext('2d'); y.fillStyle = '#0a0c12'; y.fillRect(0, 0, 512, 64); y.fillStyle = '#c6ff3d'; y.font = '900 40px system-ui, sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(sv === lines[0] && g.S.closed ? 'PULSE WEDNESDAY' : sv === lines[0] ? 'START' : 'FINISH', 256, 34);
        const bb = new THREE.Mesh(bar, M(0xffffff, { map: new THREE.CanvasTexture(c4) })); bb.position.y = 6.3; arch.add(l, r, bb); arch.position.set(p.x * U, 0, p.z * U); arch.rotation.y = -p.h + Math.PI / 2; scene.add(arch); } }
    /* boost pads and gate cones */
    const boostMat = B(0x29e0ff, { transparent: true, opacity: .9 });
    for (const b of g.boosts) { const p = trk.at(b.s + 35, b.d), grp = new THREE.Group(); for (let i = 0; i < 3; i++) { const sh = new THREE.Shape(); sh.moveTo(-2.2, 0); sh.lineTo(0, 1.6); sh.lineTo(2.2, 0); sh.lineTo(2.2, -.9); sh.lineTo(0, .7); sh.lineTo(-2.2, -.9); const m = new THREE.Mesh(keep(new THREE.ShapeGeometry(sh)), boostMat); m.rotation.x = -Math.PI / 2; m.position.set(0, .09, -i * 2.2 + 2.2); grp.add(m); } grp.position.set(p.x * U, 0, p.z * U); grp.rotation.y = -p.h - Math.PI / 2; scene.add(grp); }
    const coneG = keep(new THREE.ConeGeometry(.6, 1.6, 14)), coneM = M(0xff7a1a), coneS = M(0xffffff);
    for (const gt of g.gates) for (const dd of [-40, 40]) { const p = trk.at(gt.s, gt.d + dd), m = new THREE.Mesh(coneG, dd < 0 ? coneM : coneS); m.position.set(p.x * U, .8, p.z * U); m.castShadow = !mobile; scene.add(m); }
    /* scenery: tree lines close to the road, more further out (never on the road or the shortcut) */
    const deco = new THREE.Group(); scene.add(deco); const spots = [];
    const farEnough = (x, z, minD) => { for (let i = 0; i < n; i += 3) { const dx = x - trk.x[i], dz = z - trk.z[i]; if (dx * dx + dz * dz < minD * minD) return false; } return !inPath(x, z, 60); };
    const want = mobile ? 320 : 600;
    for (let tries = 0; spots.length < want && tries < want * 6; tries++) { const i = rnd.int(0, n - 1), side = rnd() < .5 ? 1 : -1, d = WALL + 45 + (rnd() < .65 ? rnd() * 220 : rnd() * 1400);
      const x = trk.x[i] - trk.hz[i] * d * side, z = trk.z[i] + trk.hx[i] * d * side; if (farEnough(x, z, WALL + 35)) spots.push([x * U, z * U, rnd(), rnd()]); }
    decorate(THREE, T, deco, spots, M, B, keep, mobile);
    /* weather */
    let flakes = null; if (T.weather) { const cnt = mobile ? 600 : 1400, pos = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) { pos[i * 3] = (Math.random() - .5) * 90; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = (Math.random() - .5) * 90; }
      const gg = keep(new THREE.BufferGeometry()); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pm = new THREE.PointsMaterial({ color: T.weather === 'snow' ? 0xffffff : 0xaac4ff, size: T.weather === 'snow' ? .35 : .14, transparent: true, opacity: T.weather === 'snow' ? .95 : .6 }); mats.push(pm); flakes = new THREE.Points(gg, pm); scene.add(flakes); }
    /* the cars */
    const player = rallyCar(THREE, 0xffc61a, 1, M, B, keep, mobile, T.night, true); scene.add(player);
    const rivals = g.rivals.map((r, i) => { const m = rallyCar(THREE, r.col, 7 + i * 11, M, B, keep, mobile, T.night); scene.add(m); return m; });
    const blobTex = (() => { const c5 = document.createElement('canvas'); c5.width = c5.height = 64; const x = c5.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c5); })();
    const blobs = [player, ...rivals].map(() => { const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(3, 5.6)), B(0x000000, { map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .1; scene.add(m); return m; });
    /* the chase camera: low, just behind and above the car, looking down the road */
    const camPos = new THREE.Vector3(), look = new THREE.Vector3(); let first = true, W0 = 0, H0 = 0;
    function resize() { const r = host.getBoundingClientRect(); if (!r.width || !r.height || (r.width === W0 && r.height === H0)) return; W0 = r.width; H0 = r.height; renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
    function placeCar(m, x, z, h, sp, steer) { m.position.set(x * U, 0, z * U); m.rotation.y = -h + Math.PI / 2; for (const wh of m.userData.wheels) { wh.children[0].rotation.x += sp * .02; if (wh.userData.front) wh.rotation.y = -(steer || 0) * .45; } }
    function render() {
      resize(); const c = g.car, portrait = cam.aspect < 1;
      placeCar(player, c.x, c.z, c.h, c.v, c.steer); player.rotation.z = -c.steer * Math.min(1, c.v / VMAX) * .05; player.position.y = c.onSc && Math.abs(c.d) > W ? Math.sin(g.t * .9) * .05 : 0;
      g.rivals.forEach((r, i) => { if (r.x == null) { const p = trk.at(r.s, r.lane); r.x = p.x; r.z = p.z; r.h = p.h; } placeCar(rivals[i], r.x, r.z, r.h, r.v); });
      [player, ...rivals].forEach((m, i) => { blobs[i].position.set(m.position.x, .1, m.position.z); blobs[i].rotation.z = m.rotation.y; });
      player.userData.flame.visible = c.boost > 0;
      const sp = Math.min(1, c.v / VMAX), back = (o.still ? 8 : 5.9 + sp * 1.3) * (portrait ? 1.35 : 1), up = (o.still ? 4 : 2.75 + sp * .4) * (portrait ? 1.75 : 1), hx = Math.cos(c.h), hz = Math.sin(c.h);
      const want = new THREE.Vector3(c.x * U - hx * back, up, c.z * U - hz * back), wantLook = new THREE.Vector3(c.x * U + hx * 6.5, 1.25, c.z * U + hz * 6.5);
      if (first) { camPos.copy(want); look.copy(wantLook); first = false; } else { camPos.lerp(want, .32); look.lerp(wantLook, .4); }
      cam.position.copy(camPos); cam.lookAt(look); cam.fov = (portrait ? 72 : 60) + (c.boost > 0 ? 6 : 0) + sp * 5; cam.updateProjectionMatrix();
      sky.position.copy(camPos);
      sun.position.set(c.x * U - 50, 90, c.z * U + 30); sun.target.position.set(c.x * U, 0, c.z * U);
      if (flakes) { flakes.position.set(c.x * U, 0, c.z * U); const p = flakes.geometry.attributes.position, fall = T.weather === 'snow' ? .07 : .8; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - fall; if (y < 0) y += 40; p.setY(i, y); } p.needsUpdate = true; }
      renderer.render(scene, cam);
    }
    let eng = null; try { const a = PW.audio && PW.audio(); if (a && !o.still) { const os = a.createOscillator(), os2 = a.createOscillator(), gn = a.createGain(), f = a.createBiquadFilter(); os.type = 'sawtooth'; os2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 900; gn.gain.value = 0; os.connect(f); os2.connect(f); f.connect(gn).connect(a.destination); os.start(); os2.start(); eng = { os, os2, gn, a }; } } catch (e) {}
    const engine = on => { if (!eng) return; const v = g.car.v / VMAX, t = eng.a.currentTime; eng.os.frequency.setTargetAtTime(55 + v * 140 + (g.car.boost ? 30 : 0), t, .05); eng.os2.frequency.setTargetAtTime(27 + v * 70, t, .05); eng.gn.gain.setTargetAtTime(on && !g.done ? .035 + v * .03 : 0, t, .08); };
    return { render(fx, live) { engine(live); render(); }, dispose() { try { if (eng) { eng.gn.gain.value = 0; eng.os.stop(); eng.os2.stop(); } } catch (e) {} geos.forEach(x => x.dispose()); mats.forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {} cv.remove(); } };
  }
  /* a rally hatchback: side profile extruded across the car, glasshouse, big rear wing, roof number, lights */
  function rallyCar(THREE, color, num, M, B, keep, mobile, night, isPlayer) {
    const grp = new THREE.Group(), extrude = (pts, w, bevel) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) sh.lineTo(p[0], p[1]); sh.closePath();
      const gg = keep(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1 })); gg.rotateY(-Math.PI / 2); gg.translate(w / 2, 0, 0); return gg; };
    const body = M(color), dark = M(0x16181f), glass = M(0x1b2433, { emissive: 0x05080c }), white = M(0xffffff);
    const shell = new THREE.Mesh(extrude([[-2.15, .3], [2.2, .3], [2.25, .62], [2.1, .84], [1.05, .98], [.35, 1.44], [-1.42, 1.44], [-1.98, 1.02], [-2.2, .98], [-2.22, .62]], 1.72, .09), body); grp.add(shell);
    const gh = new THREE.Mesh(extrude([[-1.55, 1.02], [.98, 1.0], [.4, 1.38], [-1.38, 1.38]], 1.86, .02), glass); grp.add(gh);
    /* the rear window on the sloping hatch, and a dark rear panel between the lights */
    const rw = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.5, .62)), glass); rw.position.set(0, 1.24, -1.73); rw.rotation.x = Math.PI + .64; grp.add(rw);
    const rp = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.2, .2)), dark); rp.position.set(0, .93, -2.33); rp.rotation.y = Math.PI; grp.add(rp);
    const bumper = keep(new THREE.BoxGeometry(1.95, .26, .3)); for (const z of [2.27, -2.24]) { const b = new THREE.Mesh(bumper, dark); b.position.set(0, .38, z); grp.add(b); }
    const skirt = new THREE.Mesh(keep(new THREE.BoxGeometry(1.98, .14, 3.4)), dark); skirt.position.set(0, .34, 0); grp.add(skirt);
    for (const sx of [-1, 1]) { const st = new THREE.Mesh(keep(new THREE.BoxGeometry(.04, .14, 3.6)), white); st.position.set(sx * .955, .72, .05); grp.add(st); }
    const hoodStripe = new THREE.Mesh(keep(new THREE.BoxGeometry(.32, .02, 1.25)), dark); hoodStripe.position.set(0, .985, 1.6); hoodStripe.rotation.x = .15; grp.add(hoodStripe);
    /* roof number */
    const c6 = document.createElement('canvas'); c6.width = 128; c6.height = 96; const x = c6.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#111'; x.font = '900 70px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num).padStart(2, '0'), 64, 52);
    const roofNum = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.1, .8)), M(0xffffff, { map: new THREE.CanvasTexture(c6) })); roofNum.rotation.x = -Math.PI / 2; roofNum.rotation.z = Math.PI; roofNum.position.set(0, 1.565, -.55); grp.add(roofNum);
    /* rear wing */
    const wing = new THREE.Mesh(keep(new THREE.BoxGeometry(2.0, .08, .6)), dark); wing.position.set(0, 1.72, -1.9); wing.rotation.x = -.14; grp.add(wing);
    for (const sx of [-1, 1]) { const ep = new THREE.Mesh(keep(new THREE.BoxGeometry(.06, .28, .62)), body); ep.position.set(sx * 1.0, 1.66, -1.9); grp.add(ep); }
    for (const sx of [-.62, .62]) { const st = new THREE.Mesh(keep(new THREE.BoxGeometry(.07, .34, .16)), dark); st.position.set(sx, 1.55, -1.82); grp.add(st); }
    /* wheels */
    const wheels = [], tg = keep(new THREE.CylinderGeometry(.38, .38, .3, mobile ? 12 : 18)), rg = keep(new THREE.CylinderGeometry(.24, .24, .32, 10)), tm = M(0x14151a), rm = M(0xcfd5df);
    for (const [wx, wz] of [[-.86, 1.38], [.86, 1.38], [-.86, -1.38], [.86, -1.38]]) { const w = new THREE.Group(), t = new THREE.Mesh(tg, tm); t.rotation.z = Math.PI / 2; t.add(new THREE.Mesh(rg, rm)); w.add(t); w.position.set(wx, .38, wz); w.userData.front = wz > 0; grp.add(w); wheels.push(w); }
    /* lights */
    const hl = M(0xfff8e0, { emissive: night ? 0xffeeaa : 0x555544 }), tl = M(0xff2a3a, { emissive: 0x660000 });
    for (const sx of [-.62, .62]) { const h = new THREE.Mesh(keep(new THREE.BoxGeometry(.42, .14, .06)), hl); h.position.set(sx, .74, 2.29); grp.add(h); const t = new THREE.Mesh(keep(new THREE.BoxGeometry(.42, .16, .06)), tl); t.position.set(sx, .9, -2.33); grp.add(t); }
    const plate = new THREE.Mesh(keep(new THREE.BoxGeometry(.5, .14, .03)), M(0xffe680)); plate.position.set(0, .62, -2.42); grp.add(plate);
    for (const sx of [-.45, .45]) { const ex = new THREE.Mesh(keep(new THREE.CylinderGeometry(.06, .06, .2, 8)), dark); ex.rotation.x = Math.PI / 2; ex.position.set(sx, .36, -2.42); grp.add(ex); }
    if (night) { const beam = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.5, 10)), B(0xfff1b8, { transparent: true, opacity: .12, depthWrite: false })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, .12, 7.4); grp.add(beam); }
    const fl = new THREE.Mesh(keep(new THREE.ConeGeometry(.28, 1.4, 10)), B(0x29e0ff, { transparent: true, opacity: .85 })); fl.rotation.x = -Math.PI / 2; fl.position.set(.45, .4, -2.9); fl.visible = false; grp.add(fl); grp.userData.flame = fl;
    /* (no marker under the player's car: it's the yellow one with the number 01) */
    grp.traverse(m => { if (m.isMesh && m.material && !m.material.transparent) { m.castShadow = !mobile; } }); grp.userData.wheels = wheels; return grp;
  }
  function decorate(THREE, T, deco, spots, M, B, keep, mobile) {
    const inst = (geo, mat, list, f) => { if (!list.length) return; const im = new THREE.InstancedMesh(keep(geo), mat, list.length), o = new THREE.Object3D(); list.forEach((s, i) => { f(o, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = !mobile; im.receiveShadow = true; deco.add(im); };
    const pines = (list, dark, light, snow) => {   /* tall layered pines, two greens */
      inst(new THREE.CylinderGeometry(.22, .32, 2.4, 6), M(0x5a3d26), list, (o, s) => { const k = 1 + s[3] * 1.1; o.position.set(s[0], 1.2 * k, s[1]); o.scale.setScalar(k); });
      [[0, 2.9, 2.3, 4.2], [1, 4.9, 1.75, 3.6], [2, 6.6, 1.15, 3]].forEach(([j, y, r, h]) => inst(new THREE.ConeGeometry(r, h, 8), M(j % 2 ? light : dark, { flatShading: true }), list, (o, s) => { const k = 1 + s[3] * 1.1; o.position.set(s[0], y * k, s[1]); o.scale.setScalar(k); o.rotation.y = s[2] * 6; }));
      if (snow) inst(new THREE.ConeGeometry(.75, 1.4, 8), M(0xffffff, { flatShading: true }), list, (o, s) => { const k = 1 + s[3] * 1.1; o.position.set(s[0], 7.6 * k, s[1]); o.scale.setScalar(k); });
    };
    const kind = T.deco;
    if (kind === 'pine') pines(spots, 0x24533a, 0x2f6a47, true);
    else if (kind === 'tree') { const p = spots.filter(s => s[2] < .35), d = spots.filter(s => s[2] >= .35), cols = [0xff7a1a, 0xe8452c, 0xffc23a, 0xd9682a];
      pines(p, 0x2a5a36, 0x3a7a44, false);
      inst(new THREE.CylinderGeometry(.28, .42, 3, 7), M(0x6b4a2a), d, (o, s) => { o.position.set(s[0], 1.5, s[1]); o.scale.setScalar(.9 + s[3] * .7); });
      cols.forEach((col, k) => inst(new THREE.IcosahedronGeometry(2.4, 1), M(col, { flatShading: true }), d.filter((s, i) => i % 4 === k), (o, s) => { const sc = .9 + s[3] * .7; o.position.set(s[0], 4.3 * sc, s[1]); o.scale.setScalar(sc); })); }
    else if (kind === 'palm' || kind === 'jungle') {
      const palms = spots.filter(s => s[2] < (kind === 'palm' ? .55 : .45)), rest = spots.filter(s => s[2] >= (kind === 'palm' ? .55 : .45));
      inst(new THREE.CylinderGeometry(.22, .36, 7, 7), M(0x9a6a3a), palms, (o, s) => { o.position.set(s[0], 3.5, s[1]); o.rotation.set(s[3] * .2, 0, s[3] * .15); o.scale.setScalar(.8 + s[3] * .6); });
      for (let k = 0; k < 6; k++) inst(new THREE.ConeGeometry(.8, 4.4, 4), M(k % 2 ? 0x3fae4f : 0x2f9a45, { flatShading: true }), palms, (o, s) => { const sc = .8 + s[3] * .6; o.position.set(s[0] + Math.cos(k * 1.05) * 1.6 * sc, 7 * sc, s[1] + Math.sin(k * 1.05) * 1.6 * sc); o.rotation.set(Math.sin(k * 1.05) * 1.25, 0, -Math.cos(k * 1.05) * 1.25); o.scale.setScalar(sc); });
      if (kind === 'jungle') pines(rest.filter((s, i) => i % 2), 0x1f7a3a, 0x2f9a45, false);
      inst(new THREE.IcosahedronGeometry(1.4, 0), M(kind === 'jungle' ? 0x2fa24a : 0x7bbf4a, { flatShading: true }), rest.filter((s, i) => kind !== 'jungle' || !(i % 2)), (o, s) => { o.position.set(s[0], .9, s[1]); o.scale.setScalar(.7 + s[3] * 1.2); o.rotation.y = s[3] * 6; }); }
    else if (kind === 'cactus') { const cac = spots.filter(s => s[2] < .6), rock = spots.filter(s => s[2] >= .6);
      inst(new THREE.CylinderGeometry(.42, .48, 4, 8), M(0x3f9a4a), cac, (o, s) => { o.position.set(s[0], 2, s[1]); o.scale.setScalar(.7 + s[3] * .8); });
      inst(new THREE.CylinderGeometry(.28, .28, 1.8, 8), M(0x3f9a4a), cac, (o, s) => { const sc = .7 + s[3] * .8; o.position.set(s[0] + .75 * sc, 2.6 * sc, s[1]); o.scale.setScalar(sc); });
      inst(new THREE.DodecahedronGeometry(3, 0), M(0xc0703f, { flatShading: true }), rock, (o, s) => { o.position.set(s[0], 1.5, s[1]); o.scale.set(1 + s[3] * 2, .8 + s[3] * 3, 1 + s[3]); o.rotation.y = s[3] * 5; }); }
    else if (kind === 'city') { const win = M(0x1c1f33), glow = [0x29e0ff, 0xff2e88, 0x8b5cff, 0xffb020];
      inst(new THREE.BoxGeometry(1, 1, 1), win, spots, (o, s) => { const h = 6 + s[3] * 26; o.position.set(s[0], h / 2, s[1]); o.scale.set(5 + s[2] * 6, h, 5 + s[3] * 6); });
      glow.forEach((col, k) => inst(new THREE.BoxGeometry(1, 1, 1), B(col), spots.filter((s, i) => i % 4 === k), (o, s) => { const h = 6 + s[3] * 26; o.position.set(s[0], h + .15, s[1]); o.scale.set(5.2 + s[2] * 6, .3, 5.2 + s[3] * 6); }));
      glow.forEach((col, k) => inst(new THREE.BoxGeometry(1, 1, 1), B(col, { transparent: true, opacity: .55 }), spots.filter((s, i) => i % 4 === (k + 1) % 4), (o, s) => { const h = 6 + s[3] * 26; o.position.set(s[0], h * .55, s[1]); o.scale.set(5.25 + s[2] * 6, h * .08, 5.25 + s[3] * 6); })); }
    else if (kind === 'lamps') { const lamps = spots.filter(s => s[2] < .25), trees = spots.filter(s => s[2] >= .25);
      inst(new THREE.CylinderGeometry(.12, .15, 6, 6), M(0x4a5262), lamps, (o, s) => o.position.set(s[0], 3, s[1]));
      inst(new THREE.SphereGeometry(.5, 10, 8), B(0xffe29a), lamps, (o, s) => o.position.set(s[0], 6.1, s[1]));
      pines(trees, 0x16301f, 0x1f3f2a, false); }
    else if (kind === 'candy') { const pops = spots.filter(s => s[2] < .55), drops = spots.filter(s => s[2] >= .55), cols = [0xff5fb0, 0x8be0ff, 0xffd23f, 0xa98bff, 0x7dffb0];
      inst(new THREE.CylinderGeometry(.15, .15, 5, 6), M(0xffffff), pops, (o, s) => o.position.set(s[0], 2.5, s[1]));
      cols.forEach((col, k) => inst(new THREE.CylinderGeometry(1.6, 1.6, .5, 20), M(col), pops.filter((s, i) => i % 5 === k), (o, s) => { o.position.set(s[0], 5.6, s[1]); o.rotation.x = Math.PI / 2; o.rotation.z = s[3] * 6; }));
      cols.forEach((col, k) => inst(new THREE.SphereGeometry(1.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(col), drops.filter((s, i) => i % 5 === k), (o, s) => { o.position.set(s[0], 0, s[1]); o.scale.setScalar(.8 + s[3] * 1.4); })); }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
