// THE PING: the sonar scope of the DSV Halcyon II, drawn the way Deep Signal draws it (src/games/deep-signal.js):
// a black-green disc, range rings, the green sweep, cave walls as contour lines that flare when a ping ring passes
// and fade over seven seconds, the stalker as a red outline with ribs, side spines, feelers and two pale eyes, the
// small things as magenta darts, the black-box log readout with its amber header, and the death screen's eye.
// One canvas (1024 x 1024) that the cockpit's CRT shows as a texture.
const TAU = Math.PI * 2, G1 = "57,255,156", C = 32, N = 96, HALF = (N * C) / 2;
export const MONO = (s, w = 700) => `${w} ${s}px "DejaVu Sans Mono", "Liberation Mono", monospace`;

// ---------------------------------------------------------------- the cave around the sub (fixed seed)
function makeCave(seed = 11) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let grid = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { const x = i % N, y = (i / N) | 0; grid[i] = x < 2 || y < 2 || x >= N - 2 || y >= N - 2 || r() < 0.47 ? 1 : 0; }
  const open = (x, y) => { const wx = x * C - HALF, wy = y * C - HALF;   // a winding tunnel through the middle, and a chamber where the sub sits
    const cx = Math.sin(wy * 0.004) * 160 + Math.sin(wy * 0.011) * 50; return Math.hypot(wx, wy) < 190 || Math.abs(wx - cx) < 105 + 40 * Math.sin(wy * 0.007) || Math.hypot(wx + 420, wy - 120) < 150 || Math.hypot(wx - 380, wy + 300) < 170; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (open(x, y)) grid[y * N + x] = 0;
  for (let it = 0; it < 5; it++) { const n = grid.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += grid[(y + dy) * N + x + dx]; n[y * N + x] = open(x, y) ? 0 : c >= 5 ? 1 : 0; } grid = n; }
  const cell = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 1 : grid[y * N + x]);
  const sf = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) v += (dx || dy ? (dx && dy ? 1 : 2) : 4) * cell(x + dx, y + dy); sf[y * N + x] = v / 16; }
  const S = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 1 : sf[y * N + x]);
  const MS = [null, [3, 2], [2, 1], [3, 1], [0, 1], [3, 0, 2, 1], [0, 2], [3, 0], [3, 0], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], null];
  const lay = [0.5, 0.82].map((lv) => { const segs = [];
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
      const a = S(x, y), b = S(x + 1, y), c = S(x + 1, y + 1), d = S(x, y + 1), e = MS[(a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0)]; if (!e) continue;
      const fr = (u, v) => (lv - u) / (v - u), X = (x + 0.5) * C - HALF, Y = (y + 0.5) * C - HALF;
      const P = (k) => (k === 0 ? [X + C * fr(a, b), Y] : k === 1 ? [X + C, Y + C * fr(b, c)] : k === 2 ? [X + C * fr(d, c), Y + C] : [X, Y + C * fr(a, d)]);
      for (let j = 0; j < e.length; j += 2) { const p = P(e[j]), q = P(e[j + 1]); segs.push([p[0], p[1], q[0], q[1], Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)]); }
    }
    return segs; });
  const field = (px, py) => { const gx = (px + HALF) / C - 0.5, gy = (py + HALF) / C - 0.5, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
    return (S(ix, iy) * (1 - fx) + S(ix + 1, iy) * fx) * (1 - fy) + (S(ix, iy + 1) * (1 - fx) + S(ix + 1, iy + 1) * fx) * fy; };
  // dots of rock texture inside the walls (the game's speckle)
  const dots = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (sf[y * N + x] > 0.7) for (let k = 0; k < 2; k++) { const px = x * C - HALF + r() * 28, py = y * C - HALF + r() * 28; dots.push([px, py, Math.hypot(px, py)]); }
  return { lay, field, dots };
}

// a stalker body: 26 segments from the head back, radii as in the game (head 25..34, then 37 tapering to 6)
export const SEG_R = Array.from({ length: 26 }, (_, j) => (j < 4 ? 25 + j * 3 : 6 + 31 * Math.pow(1 - (j - 4) / 22, 0.85)));
export function bodyAlong(fn, n = 26) { return Array.from({ length: n }, (_, j) => { const [x, y] = fn(j / (n - 1), j); return { x, y, r: SEG_R[j] }; }); }

export function createScope(size = 1024) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d");
  const cave = makeCave();
  const SX = size / 2, SY = size / 2, SR = size * 0.44;
  let scan = null; const scanPat = () => { if (!scan) { const c = document.createElement("canvas"); c.width = 4; c.height = 4; const p = c.getContext("2d"); p.fillStyle = "rgba(0,0,0,.32)"; p.fillRect(0, 2, 4, 2); scan = g.createPattern(c, "repeat"); } return scan; };
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  function drawBody(pts, a, al, t) {
    const side = pts.map((q, k) => { const p0 = pts[k - 1] || q, p1 = pts[k + 1] || q, d = p0 === p1 ? a : Math.atan2(p0.y - p1.y, p0.x - p1.x); return { q, d, nx: -Math.sin(d), ny: Math.cos(d), j: k }; });
    g.fillStyle = `rgba(255,45,35,${al * 0.17})`; g.strokeStyle = `rgba(255,95,70,${al * 0.85})`; g.lineWidth = 2.6;
    g.beginPath(); side.forEach((s, i) => { const x = s.q.x + s.nx * s.q.r, y = s.q.y + s.ny * s.q.r; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    for (let i = side.length - 1; i >= 0; i--) { const s = side[i]; g.lineTo(s.q.x - s.nx * s.q.r, s.q.y - s.ny * s.q.r); }
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = `rgba(255,150,110,${al * 0.45})`; g.lineWidth = 1.5; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
    for (const s of side) { const q = s.q, cd = Math.cos(s.d), sd = Math.sin(s.d);
      g.strokeStyle = `rgba(255,110,80,${al * 0.32})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q.x + s.nx * q.r * 0.85, q.y + s.ny * q.r * 0.85); g.quadraticCurveTo(q.x - cd * q.r * 0.5, q.y - sd * q.r * 0.5, q.x - s.nx * q.r * 0.85, q.y - s.ny * q.r * 0.85); g.stroke();
      if (s.j > 3 && s.j % 2 === 0) { g.strokeStyle = `rgba(255,90,70,${al * 0.75})`; g.lineWidth = 2; for (const sg of [1, -1]) { g.beginPath(); g.moveTo(q.x + s.nx * q.r * sg, q.y + s.ny * q.r * sg); g.lineTo(q.x + s.nx * (q.r + 17) * sg - cd * 15, q.y + s.ny * (q.r + 17) * sg - sd * 15); g.stroke(); } } }
    const q = pts[0], ca = Math.cos(a), sa = Math.sin(a);
    g.save(); g.translate(q.x, q.y); g.rotate(a); g.fillStyle = `rgba(255,50,40,${al * 0.22})`; g.strokeStyle = `rgba(255,110,80,${al})`; g.lineWidth = 3;
    g.beginPath(); g.ellipse(q.r * 0.5, 0, q.r * 1.7, q.r * 1.05, 0, 0, TAU); g.fill(); g.stroke();
    g.lineWidth = 2; g.strokeStyle = `rgba(255,90,70,${al * 0.7})`;
    for (let k = 0; k < 4; k++) { const sg = k < 2 ? 1 : -1, o = (k % 2 ? 0.5 : 0.85) * q.r * sg; g.beginPath(); g.moveTo(q.r * 1.8, o); g.quadraticCurveTo(q.r * 3, o * 1.6 + Math.sin(t * 2 + k) * 14, q.r * 4.2, o * 2.4 + Math.sin(t * 1.4 + k * 2) * 22); g.stroke(); }
    g.restore();
    for (const sg of [1, -1]) { const ex = q.x + ca * q.r * 1.1 - sa * q.r * 0.45 * sg, ey = q.y + sa * q.r * 1.1 + ca * q.r * 0.45 * sg;
      const eg = g.createRadialGradient(ex, ey, 0, ex, ey, 16); eg.addColorStop(0, `rgba(255,245,190,${al})`); eg.addColorStop(0.3, `rgba(255,190,90,${al * 0.6})`); eg.addColorStop(1, "rgba(255,120,40,0)");
      g.fillStyle = eg; g.beginPath(); g.arc(ex, ey, 16, 0, TAU); g.fill(); }
  }
  function drawSub(a = -Math.PI / 2, lamp = 1) {
    g.save(); g.rotate(a);
    if (lamp > 0) { const hl = g.createRadialGradient(20, 0, 0, 20, 0, 130); hl.addColorStop(0, `rgba(190,255,225,${0.16 * lamp})`); hl.addColorStop(1, "rgba(190,255,225,0)"); g.fillStyle = hl; g.beginPath(); g.moveTo(20, 0); g.arc(20, 0, 130, -0.38, 0.38); g.closePath(); g.fill(); }
    g.fillStyle = "rgba(57,255,156,.22)"; g.beginPath(); g.ellipse(0, 0, 32, 15, 0, 0, TAU); g.fill();
    const bg = g.createLinearGradient(0, -9, 0, 9); bg.addColorStop(0, "#f2fff8"); bg.addColorStop(1, "#7fd8ac"); g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, 25, 9, 0, 0, TAU); g.fill();
    g.fillStyle = "#04140c"; for (const x of [-10, -2, 6]) { g.beginPath(); g.arc(x, 1, 1.8, 0, TAU); g.fill(); }
    g.restore();
  }
  // the eye from the game's "Signal lost" screen: contour rings closing in on an eye that opens, a slit pupil, a jaw line
  function deathEye(t, op) {
    const ex = 70, ey = -40, s = 1 + t * 0.05;
    g.save(); g.scale(s, s); g.globalCompositeOperation = "lighter";
    for (let k = 0; k < 12; k++) { const f = 1 - k * 0.078, cx = ex * (1 - f), cy = 30 + (ey - 30) * (1 - f); g.beginPath();
      for (let i = 0; i <= 96; i++) { const th = (i / 96) * TAU, w = 1 + 0.07 * Math.sin(th * 5 + k * 0.7) + 0.04 * Math.sin(th * 11 - k) + 0.025 * Math.sin(t * 2 + th * 3), x = cx + Math.cos(th) * 390 * f * w, y = cy + Math.sin(th) * 260 * f * w; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.strokeStyle = `rgba(255,${60 + k * 9},${45 + k * 5},${0.14 + k * 0.05})`; g.lineWidth = 2; g.stroke(); }
    g.strokeStyle = "rgba(255,80,60,.35)"; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const x0 = -260 + i * 70; g.beginPath(); g.moveTo(x0, 230); g.bezierCurveTo(x0 + Math.sin(t * 1.5 + i) * 40, 300, x0 - 30 + Math.sin(t + i * 2) * 60, 360, x0 + Math.sin(t * 0.8 + i) * 80, 420); g.stroke(); }
    g.strokeStyle = "rgba(255,90,60,.5)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-250, 120); g.quadraticCurveTo(20, 200 + Math.sin(t * 3) * 6, 280, 110); g.stroke();
    if (op > 0) { const eg = g.createRadialGradient(ex, ey, 0, ex, ey, 170); eg.addColorStop(0, `rgba(255,170,60,${0.45 * op})`); eg.addColorStop(1, "rgba(255,80,20,0)"); g.fillStyle = eg; g.beginPath(); g.arc(ex, ey, 170, 0, TAU); g.fill();
      g.globalCompositeOperation = "source-over"; g.save(); g.beginPath(); g.ellipse(ex, ey, 100, 56 * op, -0.08, 0, TAU); g.clip();
      const ir = g.createRadialGradient(ex, ey, 4, ex, ey, 70); ir.addColorStop(0, "#fff3b8"); ir.addColorStop(0.35, "#ffb23a"); ir.addColorStop(0.8, "#b23a0c"); ir.addColorStop(1, "#2a0600");
      g.fillStyle = "#1a0402"; g.fillRect(ex - 110, ey - 70, 220, 140); g.fillStyle = ir; g.beginPath(); g.arc(ex, ey, 70, 0, TAU); g.fill();
      g.strokeStyle = "rgba(90,20,0,.45)"; g.lineWidth = 2; for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; g.beginPath(); g.moveTo(ex + Math.cos(a) * 18, ey + Math.sin(a) * 18); g.lineTo(ex + Math.cos(a) * 66, ey + Math.sin(a) * 66); g.stroke(); }
      g.fillStyle = "#000"; g.beginPath(); g.ellipse(ex + Math.sin(t * 1.3) * 3, ey, 6 + 10 * (1 - op), 62, 0, 0, TAU); g.fill();
      g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(ex - 26, ey - 20, 7, 0, TAU); g.fill(); g.restore();
      g.strokeStyle = "rgba(255,130,90,.85)"; g.lineWidth = 3; g.beginPath(); g.ellipse(ex, ey, 100, 56 * op, -0.08, 0, TAU); g.stroke(); }
    g.restore();
  }
  const wrap = (txt, w) => { const out = []; let cur = ""; for (const word of txt.split(" ")) { const tr = cur ? cur + " " + word : word; if (g.measureText(tr).width > w && cur) { out.push(cur); cur = word; } else cur = tr; } if (cur) out.push(cur); return out; };
  const TXT = (s, x, y, px, col, al = "left", w = 700) => { g.font = MONO(px, w); g.fillStyle = col; g.textAlign = al; g.textBaseline = "alphabetic"; g.fillText(s, x, y); };

  /* st: { t, power, zoom, pings:[{t0, x, y, kind:'sub'|'it', range}], body:{pts, a, lit:'ping'|'always'|seconds-since, al}, sweep, sweepOn,
         mites:[[x,y,a]], red, status, range, log:{head, text, t0, cut}, eye:{t, op}, tear, inRing, contact } */
  function draw(st) {
    const t = st.t, P = st.power ?? 1, Z = (SR / 560) * (st.zoom ?? 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    g.fillStyle = "#020504"; g.fillRect(0, 0, size, size);
    if (P <= 0.001) { g.strokeStyle = "rgba(57,255,156,.06)"; g.lineWidth = 3; g.beginPath(); g.arc(SX, SY, SR, 0, TAU); g.stroke(); return cv; }
    g.globalAlpha = P;
    g.save(); g.beginPath(); g.arc(SX, SY, SR, 0, TAU); g.clip();
    const bg = g.createRadialGradient(SX, SY, 0, SX, SY, SR); bg.addColorStop(0, st.red ? "#1a0504" : "#052a1a"); bg.addColorStop(1, "#010604"); g.fillStyle = bg; g.fillRect(SX - SR, SY - SR, SR * 2, SR * 2);
    if (st.eye) { g.save(); g.translate(SX, SY); deathEye(st.eye.t, st.eye.op); g.restore(); }
    else {
      g.strokeStyle = "rgba(57,255,156,.09)"; g.lineWidth = 1.5;
      for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(SX, SY, (SR * k) / 4, 0, TAU); g.stroke(); }
      g.beginPath(); g.moveTo(SX - SR, SY); g.lineTo(SX + SR, SY); g.moveTo(SX, SY - SR); g.lineTo(SX, SY + SR); g.stroke();
      for (let k = 1; k <= 3; k++) TXT(Math.round(((560 * k) / 4) * 0.25 / (st.zoom ?? 1)) + " m", SX + 8, SY - (SR * k) / 4 - 8, 20, "rgba(57,255,156,.32)", "left", 400);
      g.save(); g.translate(SX + (st.jit || 0) * (Math.random() - 0.5), SY + (st.jit || 0) * (Math.random() - 0.5)); g.scale(Z, Z);
      // the walls: lit by each ping as its ring passes (bright, then fading over 7 s), dimly remembered after
      const pings = (st.pings || []).filter((p) => t >= p.t0);
      const litA = (x, y, d) => { let a = st.mem ?? 0.09; for (const p of pings) { const dd = p.x || p.y ? Math.hypot(x - p.x, y - p.y) : d; if (dd > (p.range || 600)) continue; const lt = p.t0 + dd / 860, pa = t - lt; if (pa < 0) continue; a = Math.max(a, pa < 0.3 ? 2 : pa < 7 ? Math.pow(1 - pa / 7, 1.5) : 0); } return a * (st.wall ?? 1); };
      g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
      const VR = 600 / (st.zoom ?? 1);
      for (const [x, y, d] of cave.dots) { if (d > VR) continue; const a = litA(x, y, d); if (a > 0.16) { g.fillStyle = `rgba(${G1},${Math.min(1, a) * 0.3})`; g.fillRect(x, y, 2.6, 2.6); } }
      cave.lay.forEach((L, li) => { const B = [];
        for (const sg of L) { if (sg[4] > VR) continue; let a = litA((sg[0] + sg[2]) / 2, (sg[1] + sg[3]) / 2, sg[4]); if (a < 0.03) continue; if (li) a = a > 1 ? 0.7 : a * 0.45; const b = a > 1 ? 12 : Math.min(11, (a * 12) | 0); (B[b] ||= []).push(sg); }
        B.forEach((arr, b) => { if (!arr) return; const P2 = new Path2D(); for (const s of arr) { P2.moveTo(s[0], s[1]); P2.lineTo(s[2], s[3]); } const al = b === 12 ? 1 : (b + 0.5) / 12;
          g.strokeStyle = `rgba(${G1},${al * 0.15})`; g.lineWidth = li ? 6 : 13; g.stroke(P2); g.strokeStyle = b === 12 ? "rgb(225,255,238)" : `rgba(${G1},${al})`; g.lineWidth = li ? 1.6 : 3; g.stroke(P2); }); });
      // ping rings (ours green from the sub; its own red, from somewhere out there)
      for (const p of pings) { const r = (t - p.t0) * 860, rg = p.range || 600; if (r > rg) continue; const al = 1 - r / rg, col = p.kind === "it" ? "255,80,60" : G1, P3 = new Path2D(); let on = false;
        for (let k = 0; k <= 360; k += 2) { const a = (k / 360) * TAU, x = (p.x || 0) + Math.cos(a) * r, y = (p.y || 0) + Math.sin(a) * r; if (cave.field(x, y) < 0.5) { on ? P3.lineTo(x, y) : P3.moveTo(x, y); on = true; } else on = false; }
        g.strokeStyle = `rgba(${col},${al * 0.18})`; g.lineWidth = 16; g.stroke(P3); g.strokeStyle = `rgba(${col},${al})`; g.lineWidth = 3; g.stroke(P3); }
      // the small things
      for (const [x, y, a, al = 1] of st.mites || []) { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = `rgba(255,90,200,${al})`; g.lineWidth = 2; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.stroke(); g.restore(); }
      // it
      if (st.body && st.body.al > 0.01) drawBody(st.body.pts, st.body.a, Math.min(1, st.body.al), t);
      g.globalCompositeOperation = "source-over";
      drawSub(st.subA ?? -Math.PI / 2, st.lamp ?? 1);
      g.restore();
      // the sweep
      if (st.sweepOn !== false) { g.globalCompositeOperation = "lighter"; const a0 = st.sweep ?? t * 2.1;
        for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(57,255,156,${0.16 * Math.pow(1 - k / 26, 1.5)})`; g.beginPath(); g.moveTo(SX, SY); g.arc(SX, SY, SR, a0 - (k + 1) * 0.042, a0 - k * 0.042); g.closePath(); g.fill(); }
        g.strokeStyle = "rgba(170,255,210,.75)"; g.lineWidth = 2; g.beginPath(); g.moveTo(SX, SY); g.lineTo(SX + Math.cos(a0) * SR, SY + Math.sin(a0) * SR); g.stroke(); g.globalCompositeOperation = "source-over"; }
    }
    if (st.red) { g.fillStyle = `rgba(255,0,0,${st.red * 0.22 * (0.6 + 0.4 * Math.sin(t * 8))})`; g.fillRect(SX - SR, SY - SR, SR * 2, SR * 2); }
    g.fillStyle = scanPat(); g.fillRect(SX - SR, SY - SR, SR * 2, SR * 2);
    const vg = g.createRadialGradient(SX, SY, SR * 0.55, SX, SY, SR); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.72)"); g.fillStyle = vg; g.fillRect(SX - SR, SY - SR, SR * 2, SR * 2);
    g.strokeStyle = "rgba(220,255,240,.05)"; g.lineWidth = 16; g.beginPath(); g.arc(SX, SY, SR - 16, 3.5, 4.7); g.stroke();
    // interference: torn scanlines and static when it is close
    const tear = st.tear || 0;
    if (tear > 0.05) { const n = 1 + ((tear * 7) | 0);
      for (let i = 0; i < n; i++) { const y = SY - SR + hash(i, Math.floor(t * 30)) * SR * 2, h = 4 + hash(i + 9, Math.floor(t * 30)) * 28, off = (hash(i + 3, Math.floor(t * 30)) - 0.5) * tear * 60; g.drawImage(cv, SX - SR, y, SR * 2, h, SX - SR + off, y, SR * 2, h); }
      for (let i = 0; i < 260 * tear; i++) { g.fillStyle = hash(i, t * 50) < 0.5 ? `rgba(255,90,80,${hash(i + 1, t) * 0.5})` : `rgba(160,255,200,${hash(i + 2, t) * 0.4})`; g.fillRect(SX - SR + hash(i + 5, t * 30) * SR * 2, SY - SR + hash(i + 7, t * 30) * SR * 2, 2 + hash(i, 3) * 4, 2); } }
    if (st.flash) { g.fillStyle = `rgba(255,235,225,${st.flash * 0.9})`; g.fillRect(SX - SR, SY - SR, SR * 2, SR * 2); }
    g.restore();
    // the bezel ring and its bearing ticks (red when it hunts)
    const rd = Math.min(1, st.red || 0), rc = `${Math.round(57 + 198 * rd)},${Math.round(255 - 185 * rd)},${Math.round(156 - 96 * rd)}`;
    g.strokeStyle = `rgba(${rc},.16)`; g.lineWidth = 12; g.beginPath(); g.arc(SX, SY, SR, 0, TAU); g.stroke(); g.strokeStyle = `rgba(${rc},.9)`; g.lineWidth = 3; g.stroke();
    g.strokeStyle = `rgba(${rc},.5)`; g.lineWidth = 1.5; g.beginPath();
    for (let d = 0; d < 360; d += 5) { const a = ((d - 90) / 180) * Math.PI, r1 = SR - (d % 30 === 0 ? 15 : d % 10 === 0 ? 9 : 5); g.moveTo(SX + Math.cos(a) * r1, SY + Math.sin(a) * r1); g.lineTo(SX + Math.cos(a) * SR, SY + Math.sin(a) * SR); }
    g.stroke();
    for (let d = 0; d < 360; d += 30) { const a = ((d - 90) / 180) * Math.PI; g.font = MONO(20, 400); g.fillStyle = "rgba(134,163,152,.8)"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(d).padStart(3, "0"), SX + Math.cos(a) * (SR + 28), SY + Math.sin(a) * (SR + 28)); }
    // a contact's bearing: a red arc on the rim
    if (st.bearing != null) { g.strokeStyle = `rgba(255,74,60,${0.55 + 0.4 * Math.sin(t * 9)})`; g.lineWidth = 12; g.beginPath(); g.arc(SX, SY, SR - 8, st.bearing - (st.bearingW || 0.2), st.bearing + (st.bearingW || 0.2)); g.stroke(); }
    // readouts in the corners
    g.textBaseline = "alphabetic";
    TXT("DSV HALCYON II", 22, 34, 22, "rgba(95,130,119,.95)"); TXT("SONAR CONTROL", size - 22, 34, 22, "rgba(95,130,119,.95)", "right");
    if (st.status) { const [w, c] = st.status; g.fillStyle = c; g.beginPath(); g.arc(34, size - 40, 10, 0, TAU); g.fill(); TXT(w, 54, size - 31, 28, c); }
    if (st.range) TXT(st.range, size - 22, size - 31, 26, st.rangeCol || "#7dffc0", "right");
    if (st.depth) TXT(st.depth, 22, 70, 30, "#7dffc0");
    // the black box readout (the game's log box: amber header, typed at 26 letters a second)
    if (st.log) { const L = st.log, n = Math.max(0, Math.floor((t - L.t0) * 26)), shown = L.text.slice(0, L.cut != null ? Math.min(n, L.cut) : n);
      g.font = MONO(27, 700); const lines = wrap(L.text, 760), h = 82 + lines.length * 38, y = size * 0.5 + 60, x0 = size / 2 - 410;
      g.fillStyle = "rgba(2,10,8,.9)"; g.fillRect(x0, y, 820, h); g.strokeStyle = "rgba(255,201,74,.6)"; g.lineWidth = 2; g.strokeRect(x0, y, 820, h);
      TXT(L.head, x0 + 26, y + 40, 24, "#ffc94a");
      let left = shown.length; lines.forEach((ln, i) => { if (left <= 0) return; const s = ln.slice(0, left); left -= ln.length + 1; TXT(s, x0 + 26, y + 84 + i * 38, 27, "#cfe9dd", "left", 700);
        if (left <= 0 && Math.sin(t * 12) > 0) { g.font = MONO(27, 700); g.fillStyle = "#cfe9dd"; g.fillRect(x0 + 28 + g.measureText(s).width, y + 62 + i * 38, 14, 26); } }); }
    g.globalAlpha = 1;
    return cv;
  }
  return { canvas: cv, draw, cave, SR, size };
}
