// Paper folk: flat hand-drawn people standing in a detailed 3D world. A plain white round head with a sleepy,
// deadpan face (heavy half-shut lids, two dark pupils, little ( ) marks on the cheeks, a tiny mouth), a soft
// bean-shaped body in painted, textured clothes, thin black stick legs and arms, and a hat. Each person is a canvas
// redrawn every frame from a small 2D rig and shown on an upright card that turns to face the camera; a second,
// invisible card turned to the sun casts the shadow. Outlines wobble a little like ink on paper (fixed per person).
import * as THREE from "three";

const TAU = Math.PI * 2, INK = "#1d1b1f", HEAD = "#f6f4ef";
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
const mixC = (h1, h2, k) => { const a = new THREE.Color(h1), b = new THREE.Color(h2); a.lerp(b, k); return "#" + a.getHexString(); };
function rnd(seed) { let s = seed % 2147483647 || 7; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

// a painted-paper grain shared by every body: soft brush strokes and speckle, multiplied over the cloth colour
let grainC = null;
function grain() {
  if (grainC) return grainC;
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), r = rnd(4242);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) {   // brush strokes, mostly vertical-ish like a quick gouache fill
    const x = r() * N, y = r() * N, l = 20 + r() * 70, a = Math.PI / 2 + (r() - 0.5) * 0.9, w = 3 + r() * 10, v = 200 + r() * 55;
    g.strokeStyle = `rgba(${v | 0},${v | 0},${(v - 6) | 0},${0.18 + r() * 0.25})`; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const img = g.getImageData(0, 0, N, N), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0); grainC = c; return c;
}

// ------------------------------------------------------------------ the cast
// h: top of the head (metres), headR, bw/bh: body width/height, top/bottom: cloth colours (split: where top ends,
// from the bottom), pattern, hat, hair, extras. Every face is the same plain white paper.
export const FOLK = {
  walt: { h: 1.72, headR: 0.215, bw: 0.34, bh: 0.64, top: "#86955e", bottom: "#5e5040", split: 0.24, pattern: "buttons", patC: "#3a3326", suspenders: "#5a3a26",
    hat: "farmer", hatC: "#c9a560", band: "#6a4a2a", hair: "sides", hairC: "#d8d6d2", mustache: "#d8d6d2", brows: "#b8b6b2", old: true },
  june: { h: 1.62, headR: 0.205, bw: 0.32, bh: 0.62, top: "#e0a3a8", bottom: "#e0a3a8", split: 0, pattern: "dots", patC: "#f6e8e8", apron: "#f4efe4",
    hat: "none", hair: "bun", hairC: "#cfcac6", old: true },
  pip: { h: 1.12, headR: 0.2, bw: 0.25, bh: 0.4, top: "#e8c34a", bottom: "#3f5f8f", split: 0.38, pattern: "overalls", patC: "#3f5f8f",
    hat: "none", hair: "pigtails", hairC: "#c8642a", freckles: true },
  mayor: { h: 1.7, headR: 0.215, bw: 0.42, bh: 0.62, top: "#2e2c3a", bottom: "#2e2c3a", split: 0, pattern: "vest", patC: "#8a2a2e",
    hat: "top", hatC: "#24222c", band: "#8a2a2e", mustache: "#3a2a22", sash: "#d8b04a", hair: "none" },
  fiddler: { h: 1.76, headR: 0.21, bw: 0.3, bh: 0.6, top: "#d6d0c2", bottom: "#3a3a46", split: 0.4, pattern: "vest", patC: "#5a3a5a",
    hat: "bowler", hatC: "#3a3436", band: "#1e1c1e", hair: "tuft", hairC: "#3a2a22", brows: "#2a2222" },
  baker: { h: 1.68, headR: 0.215, bw: 0.4, bh: 0.62, top: "#f2efe6", bottom: "#f2efe6", split: 0, pattern: "apron", patC: "#ffffff",
    hat: "chef", hatC: "#f6f4ee", mustache: "#5a3a26", hair: "none" },
  sheriff: { h: 1.8, headR: 0.215, bw: 0.33, bh: 0.62, top: "#b9925a", bottom: "#4a3a2e", split: 0.42, pattern: "star", patC: "#e8c34a",
    hat: "cowboy", hatC: "#6a4a2e", band: "#3a2a1e", mustache: "#4a3226" },
  librarian: { h: 1.66, headR: 0.21, bw: 0.32, bh: 0.6, top: "#8a5a7a", bottom: "#3a3446", split: 0.36, pattern: "buttons", patC: "#f2e6d8",
    hat: "none", hair: "bun", hairC: "#7a4a2e", glasses: "#3a2a22" },
  clerk: { h: 1.72, headR: 0.21, bw: 0.3, bh: 0.6, top: "#c8323a", bottom: "#24304a", split: 0.36, pattern: "stripes", patC: "#f4efe6",
    hat: "boater", hatC: "#e6cf8a", band: "#24304a", hair: "tuft", hairC: "#d8783a" },
};
const TOPS = ["#c8323a", "#4a6a9a", "#7d8a5a", "#c98a3a", "#8a5a8a", "#3a7a7a", "#b05a3a", "#6a6a7a", "#d6c08a", "#5a7a4a"];
const BOTS = ["#2e3346", "#4a4038", "#3a3a46", "#5a4a3a", "#24304a", "#3e3a30"];
const PATS = ["stripes", "buttons", "vest", "plain", "suspenders", "plaid", "buttons", "plain", "apron", "dots"];
const HATS = ["bowler", "cap", "boater", "farmer", "none", "cap", "bonnet", "cowboy", "bowler", "none", "boater", "cap"];
const HATC = ["#3a3436", "#6a6a72", "#e6cf8a", "#c9a560", "#000", "#5a4a3a", "#e8d6c0", "#6a4a2e", "#f0ece2", "#000", "#d8c27a", "#3a4a5a"];
const HAIRC = ["#3a2a22", "#d8783a", "#c8a050", "#2a2222", "#8a8a8a", "#6a3a22"];
export function townsfolk(i) {
  const r = rnd(1000 + i * 77), k = (n) => Math.floor(r() * n) % n;
  const kid = i % 7 === 3, hat = HATS[i % HATS.length];
  return { h: kid ? 1.08 + r() * 0.12 : 1.6 + r() * 0.24, headR: kid ? 0.195 : 0.2 + r() * 0.025, bw: kid ? 0.24 : 0.28 + r() * 0.14, bh: kid ? 0.4 : 0.55 + r() * 0.1,
    top: TOPS[(i * 3) % TOPS.length], bottom: BOTS[k(BOTS.length)], split: PATS[i % PATS.length] === "apron" ? 0 : 0.34 + r() * 0.1, pattern: PATS[i % PATS.length], patC: r() > 0.5 ? "#f2ece0" : shade(TOPS[(i * 3) % TOPS.length], 0.6),
    hat, hatC: HATC[i % HATC.length], band: shade(HATC[i % HATC.length], 0.45), hair: hat === "bonnet" ? "bangs" : r() > 0.5 ? "tuft" : r() > 0.5 ? "sides" : "none", hairC: HAIRC[k(HAIRC.length)],
    mustache: !kid && r() > 0.72 ? HAIRC[k(HAIRC.length)] : null, brows: r() > 0.6 ? "#2a2222" : null, freckles: kid && r() > 0.5, old: !kid && r() > 0.8, apron: PATS[i % PATS.length] === "apron" ? "#f2eee4" : null };
}

// ------------------------------------------------------------------ wobbly ink paths
// a closed shape as points; each point nudged by the person's fixed noise so the line looks drawn by hand
function wob(W, s, a) { return 1 + (W[(s * 7 + Math.floor(a * 3)) % W.length] - 0.5) * 0.035 + Math.sin(a * 3 + s) * 0.008; }
function circlePath(g, x, y, r, W, s = 0) {
  g.beginPath();
  for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, k = wob(W, s, a + 0.0); const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath();
}
// the bean body: rounded shoulders, slightly tapered, a round bottom
function beanPath(g, w, h, y0, W, s = 3) {
  const pts = [], n = 60;
  for (let i = 0; i < n; i++) {
    const t = i / n, a = t * TAU;
    // superellipse-ish: wider and squarer on top, round at the bottom
    const c = Math.cos(a), sn = Math.sin(a), up = sn > 0;
    const ex = up ? 0.5 : 0.62, ey = up ? 0.5 : 0.6;   // a rounded box: square shoulders, a slightly rounder hem
    const x = Math.sign(c) * Math.pow(Math.abs(c), ex) * (w / 2) * (up ? 1 : 0.94 + 0.06 * Math.abs(c));
    const y = y0 + h / 2 + Math.sign(sn) * Math.pow(Math.abs(sn), ey) * (h / 2);
    const k = wob(W, s, a); pts.push([x * k, y0 + h / 2 + (y - y0 - h / 2) * (0.995 + (k - 1) * 0.4)]);
  }
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
}
function inkLine(g, pts, w, col = INK) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
  if (pts.length === 3) { g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); } else pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
}

// ------------------------------------------------------------------ one person
export function makeFolk(spec, { res = 1, shadow = true, castScale = 1, wm = 1.3 } = {}) {   // wm: canvas width in metres (wider for long reaches)
  const S = typeof spec === "string" ? { ...FOLK[spec] } : { ...spec };
  const PPM = Math.round(520 * res), WM = wm, HM = 2.3, FOOTM = 0.1;   // canvas covers 1.3 m x 2.3 m; feet 0.1 m above its bottom
  const c = document.createElement("canvas"); c.width = Math.round(WM * PPM); c.height = Math.round(HM * PPM); const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const geo = new THREE.PlaneGeometry(WM, HM); geo.translate(0, HM / 2 - FOOTM, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: false, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: true, fog: true });
  mat.alphaToCoverage = true;
  const card = new THREE.Mesh(geo, mat); card.renderOrder = 2; card.userData.noAO = true;
  const group = new THREE.Group(); group.add(card);
  // the shadow: the same picture on a card turned to the sun, drawn only into the shadow map
  const shMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });   // (three copies map/alphaTest into the shadow depth material)
  const sh = new THREE.Mesh(geo, shMat); sh.castShadow = shadow; sh.userData.noAO = true;
  sh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  sh.scale.setScalar(castScale); group.add(sh);
  card.userData.cutDepth = sh.customDepthMaterial;   // the depth of field sees the outline, not the card
  // soft contact shadow under the feet (helps them sit on the ground in shade too)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; blob.scale.set(1, 0.55, 1); blob.userData.noAO = true; group.add(blob);
  const W = Array.from({ length: 64 }, rnd(Math.round((S.h * 1000 + S.bw * 777 + (S.top || "").length * 31) * 13)));
  const P = { walk: 0, amt: 0, look: [0, 0], expr: "neutral", talk: 0, dir: 1, armA: null, armB: null, tilt: 0, sit: 0, props: {}, tears: 0, drop: -1, wobble: 0, blink: true, bounce: 0, tint: null, t: 0, crouch: 0, umbrella: 0, hatOff: 0 };

  // ---- the drawing, in metres with y up, origin at the feet
  function draw(p) {
    const ppm = PPM; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.setTransform(ppm * p.dir, 0, 0, -ppm, c.width / 2, c.height - FOOTM * ppm);
    if (S.kind === "hen") { drawHen(g, p, S, W); return; }
    const lw = 0.017, hr = S.headR, bw = S.bw, bh = S.bh;
    const legL = S.h - hr * 1.72 - bh, t = p.t;
    // walking: legs swing, body bobs on each step
    const ph = p.walk * TAU, A = p.amt, sw = Math.sin(ph) * 0.42 * A;
    const bob = Math.abs(Math.sin(ph)) * 0.03 * A + p.bounce;
    const sit = p.sit, crouch = p.crouch;
    const hipY = (sit ? sit : legL * (1 - crouch * 0.35)) + bob, x0 = 0;
    // legs
    const legW = 0.024, hipX = bw * 0.2;
    const leg = (side, ang) => {
      const hx = x0 + side * hipX, hy = hipY + 0.03;
      let fx, fy, kx, ky;
      const cst = p.cast && side === 1;   // (THE DRAFT) p.cast: a plaster cast on the near leg; p.castOut: sitting with that leg straight out on a stool
      if (sit && cst && p.castOut) { kx = hx + 0.22; ky = hy + 0.025; fx = hx + 0.46; fy = hy + 0.0; }
      else if (sit) { fx = hx + 0.26; fy = 0; kx = hx + 0.3; ky = hy + 0.02; }   // knees forward (to the right), shins down
      else { const L = hy; fx = hx + Math.sin(ang) * L * 0.9; fy = Math.max(0, hy - Math.cos(ang) * L * 1.0); kx = (hx + fx) / 2 + 0.03 + crouch * 0.12; ky = (hy + fy) / 2; }
      inkLine(g, [[hx, hy], [kx, ky], [fx, fy + 0.012]], legW);
      if (cst) {   // knee to toes in white plaster (ink rim, a soft shade line, the friends' scribbles), the toes poking out
        const ax = kx + (hx - kx) * 0.18, ay = ky + (hy - ky) * 0.18, bx = fx + (kx - fx) * 0.02, by = fy + 0.03 + (ky - fy) * 0.02;
        inkLine(g, [[ax, ay], [bx, by]], 0.098); inkLine(g, [[ax, ay], [bx, by]], 0.074, "#fbf8f0");
        g.save(); g.globalAlpha = 0.5; inkLine(g, [[ax + 0.012, ay - 0.022], [bx + 0.012, by - 0.022]], 0.016, "#d8d2c6"); g.restore();
        const sc = p.castInk || ["#ff6a1a", "#2a6aff", "#e8343a", "#1f9a5a"], dx = bx - ax, dy = by - ay;
        sc.forEach((c, i) => { const k = 0.22 + i * 0.17, x = ax + dx * k, y = ay + dy * k + (i % 2 ? 0.012 : -0.01); g.strokeStyle = c; g.lineWidth = 0.007; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 0.022, y); g.quadraticCurveTo(x - 0.008, y + 0.016, x + 0.004, y - 0.004); g.quadraticCurveTo(x + 0.014, y - 0.016, x + 0.024, y + 0.006); g.stroke(); });
        if (p.castOut && sit) { g.beginPath(); g.arc(bx + 0.045, by, 0.022, 0, TAU); g.fillStyle = HEAD; g.fill(); g.lineWidth = 0.01; g.strokeStyle = INK; g.stroke(); return; }
      }
      // a little shoe: a short rounded stroke pointing forward
      inkLine(g, [[fx - 0.012, fy + 0.014], [fx + 0.05, fy + 0.012]], legW * 1.5);
    };
    leg(-1, sw); leg(1, -sw);
    // body
    const by = hipY - 0.02, bodyTop = by + bh;
    const tilt = p.tilt + Math.sin(ph) * 0.02 * A;
    g.save(); g.translate(0, by); g.rotate(-tilt * 0.3); g.translate(0, -by);
    // arms behind the body first (the far arm), then the body, then the near arm
    const shY = bodyTop - bh * 0.18, shX = bw * 0.44;
    const armPose = (side) => {
      const a = (side < 0 ? p.armA : p.armB) || [0.14, 0.12];   // [angle out from straight down, elbow bend]
      const ang = a[0] + (A ? Math.sin(ph) * 0.38 * A * side : 0), bend = a[1], R = (side < 0 ? p.reachA : p.reachB) || 1, L1 = bh * 0.42 * R, L2 = bh * 0.4 * R;
      const sx = side * shX, sy = shY, ex = sx + side * Math.sin(ang) * L1, ey = sy - Math.cos(ang) * L1;
      return { sx, sy, ex, ey, hx: ex + side * Math.sin(ang + bend) * L2, hy: ey - Math.cos(ang + bend) * L2 };
    };
    const arm = (side) => {
      const q = armPose(side);
      inkLine(g, [[q.sx, q.sy], [q.ex, q.ey], [q.hx, q.hy]], 0.02);
      g.beginPath(); g.arc(q.hx, q.hy, 0.026, 0, TAU); g.fillStyle = HEAD; g.fill(); g.lineWidth = 0.012; g.strokeStyle = INK; g.stroke();
      return q;
    };
    // body fill
    beanPath(g, bw, bh, by, W);
    g.save(); g.clip();
    const split = by + bh * (S.split ?? 0.4);
    g.fillStyle = S.top; g.fillRect(-bw, by, bw * 2, bh + 0.1);
    if (S.split > 0) { g.fillStyle = S.bottom; g.fillRect(-bw, by - 0.05, bw * 2, split - by + 0.05); }
    pattern(g, S, bw, bh, by, split);
    // painted grain and soft light from the upper left
    g.globalCompositeOperation = "multiply"; g.globalAlpha = S.grain ?? 0.55;
    g.drawImage(grain(), -bw * 0.8, by - 0.05, bw * 1.6, bh + 0.1); g.globalAlpha = 1;
    const sh = g.createLinearGradient(-bw * 0.5, bodyTop, bw * 0.6, by);
    sh.addColorStop(0, "rgba(255,255,255,1)"); sh.addColorStop(0.55, "rgba(235,232,228,1)"); sh.addColorStop(1, "rgba(170,165,170,1)");
    g.fillStyle = sh; g.fillRect(-bw, by - 0.05, bw * 2, bh + 0.1);
    g.globalCompositeOperation = "source-over";
    g.restore();
    beanPath(g, bw, bh, by, W); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    // arms (both drawn in front, thin, like the reference: they hang along the sides)
    const qa = arm(-1), qb = arm(1);
    g.restore();
    // props in the hands
    drawProps(g, p, qa, qb, S, t);
    // head
    const hx = 0, hy = bodyTop + hr * 0.62 + Math.sin(ph * 2) * 0.006 * A;
    // a stethoscope (p.steth: "ears" = tips in the ears, "neck" = hung round the neck); the chestpiece is in hand A when
    // p.props.A === "steth", else it hangs on the chest. p.stethC: tube colour (a gold one is the better stethoscope)
    if (p.steth) { const tc = p.stethC || "#2a2e3a", jx = 0.0, jy = bodyTop - bh * 0.12, cp = p.props && p.props.A === "steth" ? [qa.hx, qa.hy] : [bw * 0.05, bodyTop - bh * 0.5];
      const tube = (pts, w) => { g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]); g.strokeStyle = INK; g.lineWidth = w + 0.014; g.stroke(); g.strokeStyle = tc; g.lineWidth = w; g.stroke(); };
      if (p.steth === "ears") for (const sd of [-1, 1]) tube([[jx, jy], [sd * hr * 0.9, jy + 0.02], [sd * hr * 0.98, hy - hr * 0.1]], 0.012);
      else tube([[-hr * 0.55, bodyTop + 0.02], [-hr * 0.7, jy - 0.02], [jx, jy], [hr * 0.7, jy - 0.02], [hr * 0.55, bodyTop + 0.02]], 0.012);
      tube([[jx, jy], [(jx + cp[0]) / 2 + 0.06, (jy + cp[1]) / 2 - 0.08], [cp[0], cp[1]]], 0.016);
      g.beginPath(); g.arc(cp[0], cp[1], 0.045, 0, TAU); g.fillStyle = p.stethC || "#c8ccd4"; g.fill(); g.lineWidth = 0.012; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.arc(cp[0], cp[1], 0.026, 0, TAU); g.fillStyle = "#8a92a0"; g.fill(); }
    g.save(); g.translate(hx, hy); g.rotate(-p.tilt);
    if (S.hair === "pigtails") { for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * hr * 1.02, hr * 0.05, hr * 0.26, hr * 0.32, sd * 0.5, 0, TAU); g.fillStyle = S.hairC; g.fill(); g.lineWidth = lw * 0.9; g.strokeStyle = INK; g.stroke(); } }
    if (S.hair === "bun") { g.beginPath(); g.arc(0, hr * 1.02, hr * 0.32, 0, TAU); g.fillStyle = S.hairC; g.fill(); g.lineWidth = lw * 0.9; g.strokeStyle = INK; g.stroke(); }
    if (S.hair === "long") { g.beginPath(); g.moveTo(-hr * 1.18, hr * 0.2); g.quadraticCurveTo(-hr * 1.25, -hr * 1.2, -hr * 0.95, -hr * 1.45); g.lineTo(hr * 0.95, -hr * 1.45); g.quadraticCurveTo(hr * 1.25, -hr * 1.2, hr * 1.18, hr * 0.2); g.quadraticCurveTo(hr * 1.1, hr * 1.2, 0, hr * 1.16); g.quadraticCurveTo(-hr * 1.1, hr * 1.2, -hr * 1.18, hr * 0.2); g.closePath(); g.fillStyle = S.hairC; g.fill(); g.lineWidth = lw * 0.9; g.strokeStyle = INK; g.stroke(); }
    if (S.hair === "ponytail") { const sw = Math.sin(t * 3) * 0.06; g.save(); g.translate(hr * 0.82, hr * 0.45); g.rotate(-0.5 + sw); g.beginPath(); g.ellipse(hr * 0.42, 0, hr * 0.5, hr * 0.2, 0, 0, TAU); g.fillStyle = S.hairC; g.fill(); g.lineWidth = lw * 0.9; g.strokeStyle = INK; g.stroke(); g.restore();
      g.beginPath(); g.arc(hr * 0.86, hr * 0.48, hr * 0.09, 0, TAU); g.fillStyle = S.tieC || "#e84a6a"; g.fill(); }
    circlePath(g, 0, 0, hr, W, 11);
    const hg = g.createRadialGradient(-hr * 0.35, hr * 0.4, hr * 0.1, 0, 0, hr * 1.05);
    hg.addColorStop(0, "#ffffff"); hg.addColorStop(0.6, HEAD); hg.addColorStop(1, "#dcd8d0");
    g.fillStyle = hg; g.fill();
    if (S.shadeHead) { g.save(); circlePath(g, 0, 0, hr, W, 11); g.clip(); g.fillStyle = "rgba(150,138,140,0.30)"; g.beginPath(); g.arc(0, 0, hr * 1.2, 0, TAU); g.arc(-hr * 0.2, hr * 0.17, hr * 1.05, 0, TAU, true); g.fill("evenodd"); g.restore(); }
    // hair that shows under the hat (a tuft on one side, sides, bangs)
    g.save(); circlePath(g, 0, 0, hr, W, 11); g.clip();
    if (S.hair === "tuft") { g.fillStyle = S.hairC; g.beginPath(); g.moveTo(-hr * 1.1, hr * 0.75); g.quadraticCurveTo(-hr * 0.55, hr * 0.7, -hr * 0.62, hr * 0.15); g.quadraticCurveTo(-hr * 0.85, hr * 0.2, -hr * 1.1, hr * 0.05); g.closePath(); g.fill(); }
    if (S.hair === "sides") { g.fillStyle = S.hairC; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * hr * 0.98, hr * 0.12, hr * 0.2, hr * 0.38, 0, 0, TAU); g.fill(); } }
    if (S.hair === "spiky") { g.fillStyle = S.hairC; g.beginPath(); g.moveTo(-hr * 1.1, hr * 0.35); for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.92 - i * 0.105); g.lineTo(Math.cos(a) * hr * (i % 2 ? 1.3 : 0.82), Math.sin(a) * hr * (i % 2 ? 1.3 : 0.82) + hr * 0.12); } g.lineTo(hr * 1.1, hr * 0.35); g.lineTo(hr * 1.2, hr * 1.4); g.lineTo(-hr * 1.2, hr * 1.4); g.closePath(); g.fill(); }
    if (S.hair === "curly") { g.fillStyle = S.hairC; g.beginPath(); g.rect(-hr * 1.2, hr * 0.42, hr * 2.4, hr); g.fill(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + i * 0.11); g.beginPath(); g.arc(Math.cos(a) * hr * 0.88, Math.sin(a) * hr * 0.6 + hr * 0.12, hr * 0.24, 0, TAU); g.fill(); } }
    if (S.hair === "bangs" || S.hair === "pigtails" || S.hair === "bun" || S.hair === "long" || S.hair === "ponytail") { g.fillStyle = S.hairC; g.beginPath(); g.moveTo(-hr * 1.1, hr * 0.2); g.quadraticCurveTo(-hr * 0.5, hr * 0.62, 0, hr * 0.5); g.quadraticCurveTo(hr * 0.5, hr * 0.66, hr * 1.1, hr * 0.2); g.lineTo(hr * 1.1, hr * 1.2); g.lineTo(-hr * 1.1, hr * 1.2); g.closePath(); g.fill(); }
    g.restore();
    if (S.hair === "mohawk" && !p.back) {   // (THE DRAFT) a tall spiky crest straight up the middle, the sides shaved
      g.fillStyle = S.hairC; g.strokeStyle = INK; g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(-hr * 0.24, hr * 0.8);
      [[-0.3, 1.32], [-0.14, 1.12], [-0.12, 1.5], [0.0, 1.2], [0.06, 1.62], [0.13, 1.22], [0.3, 1.48], [0.22, 1.08], [0.36, 1.22]].forEach(([x, y]) => g.lineTo(hr * x, hr * y));
      g.lineTo(hr * 0.26, hr * 0.8); g.closePath(); g.fill(); g.stroke(); }
    if (S.hair === "curly") { g.fillStyle = S.hairC; g.strokeStyle = INK; g.lineWidth = lw * 0.8; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + i * 0.105); g.beginPath(); g.arc(Math.cos(a) * hr * 0.98, Math.sin(a) * hr * 0.98, hr * 0.2, a - 1.5, a + 1.5); g.fill(); g.stroke(); } }
    if (S.hair === "spiky") { g.fillStyle = S.hairC; g.strokeStyle = INK; g.lineWidth = lw * 0.8; g.beginPath(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.86 - i * 0.09), r = i % 2 ? 1.24 : 0.96; const x = Math.cos(a) * hr * r, y = Math.sin(a) * hr * r + hr * 0.04; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.fill(); g.stroke(); }
    if (p.back) {   // seen from behind: the hair (or a plain head) and no face
      g.save(); circlePath(g, 0, 0, hr, W, 11); g.clip();
      if (S.hair && S.hair !== "none" && S.backHair === "full") { g.fillStyle = S.hairC; g.fillRect(-hr * 1.3, -hr * 1.3, hr * 2.6, hr * 2.6); }   // (LIVE CALL) opt-in: hair all the way down to the neck
      else if (S.hair && S.hair !== "none") { g.fillStyle = S.hairC; g.beginPath(); g.moveTo(-hr * 1.2, -hr * 0.35); g.quadraticCurveTo(0, -hr * 0.1, hr * 1.2, -hr * 0.35); g.lineTo(hr * 1.2, hr * 1.3); g.lineTo(-hr * 1.2, hr * 1.3); g.closePath(); g.fill(); }
      
      g.restore();
    }
    circlePath(g, 0, 0, hr, W, 11); g.lineWidth = lw * 1.05; g.strokeStyle = INK; g.stroke();
    if (!p.back) face(g, p, S, hr, t);
    // fume (0..1): fuming mad, the whole face flushes purple (the ink stays dark) and steam puffs off the top of the head
    if (p.fume > 0) { g.save(); circlePath(g, 0, 0, hr, W, 11); g.clip(); g.globalCompositeOperation = "multiply"; g.globalAlpha = clamp(p.fume); g.fillStyle = "#b25cd8"; g.fillRect(-hr * 1.3, -hr * 1.3, hr * 2.6, hr * 2.6); g.restore(); }
    hat(g, S, hr, lw, p);
    if (p.fume > 0) for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) {   // two puffs a side, rising and swelling
      const k = (t * 1.4 + i * 0.5 + (sd > 0 ? 0.25 : 0)) % 1, x = sd * hr * (0.95 + k * 0.5), y = hr * (0.75 + k * 0.9), r = hr * (0.16 + k * 0.22);
      g.globalAlpha = clamp(p.fume) * Math.sin(k * Math.PI); g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = lw * 0.7;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + sd * r * 0.7, y + r * 0.35, r * 0.7, 0, TAU); g.arc(x - sd * r * 0.5, y + r * 0.55, r * 0.6, 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1; }
    g.restore();
  }

  function pose(o = {}) {
    Object.assign(P, { walk: 0, amt: 0, look: [0, 0], expr: "neutral", talk: 0, dir: 1, blink: true, tint: null, armA: null, armB: null, tilt: 0, sit: 0, props: {}, tears: 0, drop: -1, wobble: 0, bounce: 0, crouch: 0, umbrella: 0, hatOff: 0, torch: 0, back: false }, o);
    if (o.pos) group.position.copy(o.pos);
    group.visible = o.visible ?? true;
    draw(P); if (o.splats && o.splats.length) splat(o.splats); tex.needsUpdate = true;
    if (P.tint) mat.color.set(P.tint); else mat.color.set(0xffffff);
    // roll: tip the whole figure in the picture plane (jumps, slides, tumbles); alpha: see-through (a ghost)
    card.rotation.order = "YXZ"; card.rotation.z = o.roll || 0;
    const al = o.alpha ?? 1; mat.transparent = al < 1; mat.opacity = al; mat.depthWrite = al >= 1; blob.material.opacity = 0.55 * al;
    return group;
  }
  // splats: paint blobs on the figure (PAINT WAR). [{ c: colour, k: 0..1 how much, seed }]. Drawn only over what is
  // already drawn (source-atop), and never over the eyes and mouth, so the face still reads
  function splat(list) {
    const hr = S.headR, hy = S.h - hr * 1.0;
    // an optional full coat ({ cover: 0..1 }): every painted pixel but the ink lines and the middle of the face turns that colour
    for (const sp of list) { const cv = clamp(sp.cover ?? 0); if (cv <= 0) continue;
      const hx = new THREE.Color(sp.c).getHex(), cr = hx >> 16, cg = (hx >> 8) & 255, cb = hx & 255, im = g.getImageData(0, 0, c.width, c.height), d = im.data;
      const cx = c.width / 2, cy = c.height - FOOTM * PPM - hy * PPM, sd = sp.seed ?? 7;
      for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) { const q = (py * c.width + px) * 4; if (d[q + 3] < 8) continue;
        const l = 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]; if (l < 42 || (l < 90 && Math.max(d[q], d[q + 1], d[q + 2]) - Math.min(d[q], d[q + 1], d[q + 2]) < 12)) continue;   // keep the ink (dark and grey), paint over dark colours
        const fx = (px - cx) / PPM, fy = (cy - py) / PPM, an = Math.atan2(fy, fx);
        if (Math.hypot(fx * 1.1, fy * 1.3) < hr * 0.72 * (1 + 0.1 * Math.sin(an * 7 + sd) + 0.06 * Math.sin(an * 13 + sd * 2))) continue;   // a ragged clean patch for the face
        const sh = 0.9 + 0.1 * (l / 255), a = cv; d[q] = d[q] * (1 - a) + cr * sh * a; d[q + 1] = d[q + 1] * (1 - a) + cg * sh * a; d[q + 2] = d[q + 2] * (1 - a) + cb * sh * a; }
      g.putImageData(im, 0, 0); }
    g.save(); g.setTransform(PPM * P.dir, 0, 0, -PPM, c.width / 2, c.height - FOOTM * PPM); g.globalCompositeOperation = "source-atop";
    for (const sp of list) { const k = clamp(sp.k ?? 1); if (k <= 0) continue; const r = rnd(sp.seed ?? 7), n = Math.round(4 + k * 18);
      g.fillStyle = sp.c;
      for (let i = 0; i < n; i++) { const x = (r() - 0.5) * S.bw * 1.5, y = r() * (S.h + hr * 0.2), rad = (0.035 + r() * 0.07) * (0.6 + k * 0.7);
        if (Math.hypot(x * 1.1, (y - hy) * 1.3) < hr * 0.78) continue;   // keep the face clear
        g.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, rr = rad * (0.75 + r() * 0.5); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
        if (r() > 0.5) { g.beginPath(); g.arc(x + (r() - 0.5) * rad * 3, y - rad * (1 + r()), rad * 0.3, 0, TAU); g.fill(); }   // a drip or fleck
        if (r() > 0.6) g.fillRect(x - rad * 0.15, y - rad * 2.2, rad * 0.3, rad * 2.2); } }
    g.restore();
  }
  // turn the picture to the camera and the shadow card to the sun (call after the camera is placed)
  function faceTo(cam, sunDir) {
    const dx = cam.position.x - group.position.x, dz = cam.position.z - group.position.z;
    card.rotation.y = Math.atan2(dx, dz);
    if (sunDir) sh.rotation.y = Math.atan2(sunDir.x, sunDir.z);
  }
  group.userData.folk = true;
  return { group, card, pose, face: faceTo, spec: S, canvas: c, headY: () => S.h - S.headR * 0.95 };
}

let blobT = null;
function blobTex() {
  if (blobT) return blobT; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.6)"); gr.addColorStop(0.6, "rgba(0,0,0,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); blobT = new THREE.CanvasTexture(c); return blobT;
}

// ------------------------------------------------------------------ clothes
function pattern(g, S, bw, bh, by, split) {
  const top = by + bh, pc = S.patC || "#ffffff";
  switch (S.pattern) {
    case "hoodie": { g.fillStyle = shade(S.top, 0.82); g.beginPath(); g.ellipse(0, top - 0.005, bw * 0.34, bh * 0.1, 0, Math.PI, TAU); g.fill();
      g.strokeStyle = S.patC || "#f2ece0"; g.lineWidth = 0.008; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * bw * 0.1, top - bh * 0.06); g.lineTo(sd * bw * 0.11, top - bh * 0.3); g.stroke(); }
      g.fillStyle = shade(S.top, 0.85); g.beginPath(); g.moveTo(-bw * 0.28, split + bh * 0.08); g.lineTo(bw * 0.28, split + bh * 0.08); g.lineTo(bw * 0.22, split + bh * 0.3); g.lineTo(-bw * 0.22, split + bh * 0.3); g.closePath(); g.fill(); break; }
    case "jersey": {   // a football jersey (LAST DOWN): two stripes over the shoulders and the number on the front
      g.fillStyle = pc; for (const sd of [-1, 1]) { g.fillRect(sd * bw * 0.5 - (sd > 0 ? bw * 0.16 : 0), top - bh * 0.3, bw * 0.16, bh * 0.07); g.fillRect(sd * bw * 0.5 - (sd > 0 ? bw * 0.16 : 0), top - bh * 0.42, bw * 0.16, bh * 0.05); }
      if (S.num != null) { const m = g.getTransform(); g.save(); g.translate(0, split + (top - split) * 0.5); g.scale(m.a < 0 ? -1 : 1, -1); g.font = `900 ${bh * 0.46}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.lineJoin = "round"; g.lineWidth = bh * 0.07; g.strokeStyle = S.numO || "#1d1b1f"; g.strokeText(String(S.num), 0, 0); g.fillStyle = S.numC || "#ffffff"; g.fillText(String(S.num), 0, 0); g.restore(); }
      break; }
    case "tee": { g.fillStyle = S.patC || "#ffffff"; const cy = split + (top - split) * 0.58; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.022 : 0.05; g.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill();
      g.fillStyle = shade(S.top, 0.8); g.beginPath(); g.ellipse(0, top - 0.005, bw * 0.2, bh * 0.06, 0, Math.PI, TAU); g.fill(); break; }
    case "cardigan": { g.fillStyle = S.patC || "#f2ece0"; g.beginPath(); g.moveTo(-bw * 0.14, split); g.lineTo(-bw * 0.02, top); g.lineTo(bw * 0.02, top); g.lineTo(bw * 0.14, split); g.closePath(); g.fill();
      g.fillStyle = shade(S.top, 0.6); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-bw * 0.17, split + (top - split) * (0.2 + i * 0.22), 0.009, 0, TAU); g.fill(); }
      g.fillStyle = shade(S.top, 0.85); for (const sd of [-1, 1]) g.fillRect(sd * bw * 0.32 - 0.04, split + bh * 0.06, 0.08, bh * 0.12); break; }
    case "tie": { g.fillStyle = S.shirt || "#f2f0ea"; g.beginPath(); g.moveTo(-bw * 0.16, top); g.lineTo(0, top - bh * 0.5); g.lineTo(bw * 0.16, top); g.closePath(); g.fill();
      g.fillStyle = S.patC || "#c8323a"; g.beginPath(); g.moveTo(-0.018, top - 0.01); g.lineTo(0.018, top - 0.01); g.lineTo(0.026, top - bh * 0.42); g.lineTo(0, top - bh * 0.5); g.lineTo(-0.026, top - bh * 0.42); g.closePath(); g.fill(); break; }
    case "scrubs": { g.fillStyle = shade(S.top, 0.72); g.beginPath(); g.moveTo(-bw * 0.17, top); g.lineTo(0, top - bh * 0.24); g.lineTo(bw * 0.17, top); g.closePath(); g.fill();
      g.strokeStyle = shade(S.top, 0.6); g.lineWidth = 0.007; g.strokeRect(bw * 0.08, top - bh * 0.42, bw * 0.2, bh * 0.14); g.fillStyle = "#f4f0e6"; g.fillRect(bw * 0.1, top - bh * 0.38, bw * 0.16, bh * 0.05); break; }
    case "stripes": { g.fillStyle = pc; const n = 7; for (let i = 0; i < n; i++) { const x = -bw / 2 + (i + 0.5) * (bw / n); g.fillRect(x - bw / n * 0.22, split, bw / n * 0.44, top - split + 0.05); } break; }
    case "plaid": { g.strokeStyle = shade(S.top, 0.6); g.globalAlpha = 0.5; g.lineWidth = 0.014; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * bw / 7, split); g.lineTo(i * bw / 7, top + 0.1); g.stroke(); } for (let y = split; y < top; y += bh / 7) { g.beginPath(); g.moveTo(-bw, y); g.lineTo(bw, y); g.stroke(); } g.globalAlpha = 1; break; }
    case "dots": { g.fillStyle = pc; for (let y = by + 0.04; y < top; y += 0.06) for (let x = -bw / 2; x < bw / 2; x += 0.06) { g.beginPath(); g.arc(x + ((y * 50) % 2 ? 0.03 : 0), y, 0.011, 0, TAU); g.fill(); } break; }
    case "vest": { g.fillStyle = pc; g.beginPath(); g.moveTo(-bw * 0.5, split); g.lineTo(-bw * 0.5, top - bh * 0.05); g.lineTo(-bw * 0.08, top - bh * 0.4); g.lineTo(-bw * 0.08, split); g.fill();
      g.beginPath(); g.moveTo(bw * 0.5, split); g.lineTo(bw * 0.5, top - bh * 0.05); g.lineTo(bw * 0.08, top - bh * 0.4); g.lineTo(bw * 0.08, split); g.fill();
      g.fillStyle = "#e8d6a0"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-bw * 0.14, split + bh * 0.1 + i * bh * 0.1, 0.009, 0, TAU); g.fill(); } break; }
    case "buttons": { g.strokeStyle = shade(S.top, 0.65); g.lineWidth = 0.008; g.beginPath(); g.moveTo(0, split); g.lineTo(0, top); g.stroke(); g.fillStyle = S.patC || "#f2ece0"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0.018, split + (i + 0.6) * (top - split) / 4.6, 0.012, 0, TAU); g.fill(); } break; }
    case "suspenders": case "overalls": {
      g.fillStyle = S.suspenders || pc;
      if (S.pattern === "overalls") { g.fillRect(-bw * 0.32, split - 0.02, bw * 0.64, bh * 0.24); }
      for (const sd of [-1, 1]) { g.fillRect(sd * bw * 0.24 - 0.018, split, 0.036, top - split); }
      g.fillStyle = "#e8d6a0"; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * bw * 0.24, split + bh * 0.2, 0.011, 0, TAU); g.fill(); } break; }
    case "apron": { g.fillStyle = S.patC || "#ffffff"; g.fillRect(-bw * 0.3, by - 0.05, bw * 0.6, bh * 0.75); g.fillStyle = shade(S.patC || "#ffffff", 0.85); g.fillRect(-bw * 0.12, by + bh * 0.25, bw * 0.24, bh * 0.15); break; }
    case "scales": { g.strokeStyle = shade(S.top, 0.55); g.lineWidth = 0.007; g.fillStyle = shade(S.top, 1.12); const r = 0.032;
      for (let row = 0, y = top - 0.02; y > split; y -= r * 1.1, row++) for (let x = -bw / 2 - r + (row % 2) * r; x < bw / 2 + r; x += r * 2) { g.beginPath(); g.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.95, false); g.stroke(); g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y - r * 0.3, r * 0.45, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.globalAlpha = 1; }
      if (S.tabard) { g.fillStyle = S.tabard; g.fillRect(-bw * 0.2, by - 0.05, bw * 0.4, top - by - bh * 0.25); g.fillStyle = "#f0c840"; g.beginPath(); g.arc(0, by + bh * 0.5, bw * 0.1, 0, TAU); g.fill(); } break; }
    case "chevron": { const cy = top - bh * 0.12; for (const [col, w] of [["#e8c35a", 0.075], ["#c8283a", 0.045]]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "miter"; g.beginPath(); g.moveTo(-bw * 0.36, cy); g.lineTo(0, cy - bh * 0.34); g.lineTo(bw * 0.36, cy); g.stroke(); }
      g.strokeStyle = "#e8c35a"; g.lineWidth = 0.022; g.beginPath(); g.moveTo(-bw * 0.5, by + bh * 0.07); g.lineTo(bw * 0.5, by + bh * 0.07); g.stroke(); g.strokeStyle = "#c8283a"; g.lineWidth = 0.01; g.stroke(); break; }
    case "star": { g.fillStyle = pc; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.018 : 0.042; g.lineTo(-bw * 0.2 + Math.cos(a) * r, split + bh * 0.32 + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = shade(pc, 0.6); g.lineWidth = 0.005; g.stroke(); break; }
  }
  if (S.suspenders && S.pattern !== "suspenders" && S.pattern !== "overalls") { g.fillStyle = S.suspenders; for (const sd of [-1, 1]) g.fillRect(sd * bw * 0.24 - 0.016, split, 0.032, top - split); }
  if (S.apron && S.pattern !== "apron") { g.fillStyle = S.apron; g.fillRect(-bw * 0.32, by - 0.05, bw * 0.64, bh * 0.7); g.fillRect(-bw * 0.2, by + bh * 0.6, bw * 0.4, bh * 0.2); }
  if (S.belt) { g.fillStyle = S.belt; g.fillRect(-bw, split - 0.025, bw * 2, 0.05); g.fillStyle = "#e8c35a"; g.fillRect(-0.03, split - 0.03, 0.06, 0.06); }
  if (S.kerchief) { g.fillStyle = S.kerchief; g.beginPath(); g.moveTo(-bw * 0.36, top + 0.01); g.lineTo(bw * 0.36, top + 0.01); g.lineTo(0, top - bh * 0.3); g.closePath(); g.fill(); g.strokeStyle = shade(S.kerchief, 0.6); g.lineWidth = 0.006; g.stroke(); }
  if (S.sash) { g.strokeStyle = S.sash; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-bw * 0.55, top - 0.02); g.lineTo(bw * 0.55, by + bh * 0.25); g.stroke(); }
}

// ------------------------------------------------------------------ the face (head-local, metres)
function face(g, p, S, hr, t) {
  const lk = p.look, ex = p.expr, u = hr;
  const lw = 0.0115;
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
  const eyeY = u * 0.02, eyeX = u * 0.36, pr = u * 0.085;
  const blink = p.blink && ((p.t * 0.31 + S.h) % 3.7) < 0.12;
  const px = lk[0] * u * 0.1, py = lk[1] * u * 0.08;
  const closed = blink || ex === "happy" || ex === "cry" || ex === "laugh" || ex === "peace";
  for (const sd of [-1, 1]) {
    const x = sd * eyeX;
    if (closed) {
      g.lineWidth = lw * 1.1; g.beginPath();
      if (ex === "happy" || ex === "laugh") g.arc(x, eyeY - u * 0.03, u * 0.11, Math.PI * 0.15, Math.PI * 0.85);   // ^ ^
      else if (ex === "cry") { g.moveTo(x - sd * u * 0.13, eyeY + u * 0.05); g.lineTo(x + sd * u * 0.02, eyeY - u * 0.01); g.lineTo(x - sd * u * 0.12, eyeY - u * 0.07); }   // > <
      else if (ex === "peace") g.arc(x, eyeY + u * 0.04, u * 0.11, Math.PI * 1.15, Math.PI * 1.85);
      else { g.moveTo(x - u * 0.12, eyeY); g.quadraticCurveTo(x, eyeY - u * 0.04, x + u * 0.12, eyeY); }
      g.stroke(); continue;
    }
    // how open: neutral = half shut (the deadpan look), wide = surprised
    const open = { neutral: 0.45, talk: 0.5, bored: 0.3, sad: 0.5, worried: 0.75, surprised: 1.0, shock: 1.15, angry: 0.5, smile: 0.5, determined: 0.55, wobble: 0.55, sleepy: 0.15, look: 0.6, smug: 0.3, grimace: 1.0, grin: 0.4, frown: 0.32 }[ex] ?? 0.45;
    const big = open > 0.9;
    const prr = big ? pr * 0.85 : pr;
    // pupil
    g.fillStyle = INK; g.beginPath(); g.arc(x + px, eyeY + py - (big ? 0 : u * 0.01), prr, 0, TAU); g.fill();
    if (big) { g.lineWidth = lw * 0.9; g.beginPath(); g.ellipse(x, eyeY, u * 0.15, u * 0.17 * (ex === "shock" ? 1.1 : 1), 0, 0, TAU); g.stroke(); continue; }
    // the lid: covers the top of the pupil; its line slopes by mood
    const lidY = eyeY + py + prr * (1 - open * 2) + u * 0.0;
    const slope = { sad: -0.07, worried: -0.06, wobble: -0.06, angry: 0.08, determined: 0.05, smug: 0.05, frown: 0.03 }[ex] ?? 0.012;   // outer end up(+)/down(-)
    const l0 = [x - u * 0.15, lidY - sd * slope * u], l1 = [x + u * 0.15, lidY + sd * slope * u];   // outer end lower when sad
    const ya = sd < 0 ? l1[1] : l0[1];   // (keep the lid level near the nose side)
    g.fillStyle = HEAD; g.beginPath(); g.moveTo(x - u * 0.17, lidY - sd * slope * u - 0.001); g.lineTo(x + u * 0.17, lidY + sd * slope * u - 0.001); g.lineTo(x + u * 0.17, eyeY + u * 0.3); g.lineTo(x - u * 0.17, eyeY + u * 0.3); g.closePath(); g.fill();
    g.lineWidth = lw * 1.15; g.beginPath(); g.moveTo(l0[0], l0[1]); g.quadraticCurveTo(x, (l0[1] + l1[1]) / 2 + u * 0.03, l1[0], l1[1]); g.stroke();
    // a faint under-eye line on the old folk
    if (S.old) { g.lineWidth = lw * 0.6; g.globalAlpha = 0.6; g.beginPath(); g.arc(x, eyeY - u * 0.02, u * 0.13, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); g.globalAlpha = 1; }
  }
  // sunglasses: two dark rounded lenses on a bar, a white glint
  if (S.shades && !p.shadesOff) { g.fillStyle = INK; g.fillRect(-eyeX, eyeY - u * 0.05, eyeX * 2, u * 0.06);
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * eyeX, eyeY - u * 0.02, u * 0.27, u * 0.19, 0, 0, TAU); g.fillStyle = S.shades; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.ellipse(sd * eyeX - u * 0.1, eyeY + u * 0.04, u * 0.07, u * 0.035, -0.5, 0, TAU); g.fill(); } }
  // round glasses
  if (S.glasses) { g.strokeStyle = S.glasses; g.lineWidth = lw * 1.15; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * eyeX, eyeY, u * 0.2, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(-eyeX + u * 0.2, eyeY + u * 0.02); g.quadraticCurveTo(0, eyeY + u * 0.07, eyeX - u * 0.2, eyeY + u * 0.02); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = lw * 0.6; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * eyeX, eyeY, u * 0.15, Math.PI * 0.6, Math.PI * 0.85); g.stroke(); } g.strokeStyle = INK; }
  // brows
  if (S.brows || ex === "sad" || ex === "worried" || ex === "angry" || ex === "wobble" || ex === "determined" || ex === "smug" || ex === "grimace" || ex === "frown" || ex === "laugh") {
    g.strokeStyle = S.brows && S.brows !== true ? S.brows : INK; g.lineWidth = lw * (S.old ? 1.8 : 1.2);
    const by = eyeY + u * 0.27, tilt = { sad: -0.1, worried: -0.11, wobble: -0.12, angry: 0.12, determined: 0.08, surprised: 0, shock: 0, smug: 0.09, frown: 0.1, grimace: -0.12, laugh: -0.06 }[ex] ?? 0;
    const lift = ex === "surprised" || ex === "shock" || ex === "grimace" ? u * 0.08 : 0;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * u * 0.22, by + lift - tilt * u); g.lineTo(sd * u * 0.5, by + lift + tilt * u * 0.4); g.stroke(); }
    g.strokeStyle = INK;
  }
  // the ( ) marks on the cheeks
  g.lineWidth = lw; g.globalAlpha = 0.85;
  for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * u * 0.55, -u * 0.2, u * 0.11, sd < 0 ? Math.PI * 0.7 : -Math.PI * 0.3, sd < 0 ? Math.PI * 1.3 : Math.PI * 0.3); g.stroke(); }
  g.globalAlpha = 1;
  if (S.freckles) { g.fillStyle = "#c98a6a"; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(sd * u * (0.38 + i * 0.07), -u * (0.2 + (i % 2) * 0.05), u * 0.018, 0, TAU); g.fill(); } }
  // a full beard (an old sea captain): sideburns from the ears, then a big fluffy scalloped cloud that hangs BELOW the
  // chin onto the chest and ends in a soft point; its top edge dips under the mouth so the mouth stays visible
  if (S.beard) {
    const O = [[-0.97, 0.24], [-1.04, -0.2], [-1.0, -0.66], [-0.8, -1.1], [-0.46, -1.44], [0, -1.64], [0.46, -1.44], [0.8, -1.1], [1.0, -0.66], [1.04, -0.2], [0.97, 0.24]].map(([x, y]) => [x * u, y * u]);
    const I = [[0.8, 0.22], [0.74, -0.14], [0.5, -0.47], [0.22, -0.6], [0, -0.63], [-0.22, -0.6], [-0.5, -0.47], [-0.74, -0.14], [-0.8, 0.22]].map(([x, y]) => [x * u, y * u]);
    const cx = 0, cy = -u * 0.7, path = () => { g.beginPath(); g.moveTo(O[0][0], O[0][1]);
      for (let i = 1; i < O.length; i++) { const [x0, y0] = O[i - 1], [x1, y1] = O[i], mx = (x0 + x1) / 2, my2 = (y0 + y1) / 2; let nx = y1 - y0, ny = -(x1 - x0); if (nx * (mx - cx) + ny * (my2 - cy) < 0) { nx = -nx; ny = -ny; }
        g.quadraticCurveTo(mx + nx * 0.42, my2 + ny * 0.42, x1, y1); }
      g.lineTo(I[0][0], I[0][1]); for (let i = 1; i < I.length; i++) { const [x0, y0] = I[i - 1], [x1, y1] = I[i]; g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); } g.lineTo(I[I.length - 1][0], I[I.length - 1][1]); g.closePath(); };
    const bg = g.createLinearGradient(0, u * 0.2, 0, -u * 1.64); bg.addColorStop(0, S.beard); bg.addColorStop(0.55, S.beard); bg.addColorStop(1, "#c2beb4");
    path(); g.fillStyle = bg; g.fill();
    g.save(); path(); g.clip();   // soft shade: a darker band under the mouth and down each side, so it never melts into the white face
    g.fillStyle = "rgba(110,100,92,0.20)"; g.beginPath(); g.ellipse(0, -u * 0.66, u * 0.5, u * 0.12, 0, 0, TAU); g.fill();
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * u * 0.95, -u * 0.75, u * 0.22, u * 0.8, sd * 0.25, 0, TAU); g.fill(); }
    g.lineWidth = lw * 0.6; g.strokeStyle = "rgba(29,27,31,.32)";   // curly strands
    for (const [x, y, s] of [[-0.62, -0.75, 1], [-0.3, -0.95, -1], [0.05, -1.15, 1], [0.38, -0.9, -1], [0.66, -0.7, 1], [-0.42, -1.25, 1], [0.3, -1.3, -1], [-0.82, -0.3, 1], [0.82, -0.3, -1]]) {
      g.beginPath(); g.arc(x * u, y * u, u * 0.09, s > 0 ? 0.2 : Math.PI * 0.8, s > 0 ? Math.PI * 0.9 : Math.PI * 1.9 + 0.3); g.stroke(); }
    g.restore();
    path(); g.strokeStyle = INK; g.lineWidth = lw * 1.0; g.stroke();
  }
  // mustache
  const my = -u * 0.33;
  if (S.mustache && S.beard) {   // a bushy captain's mustache: two fat lobes with curled tips that sit over the top of the mouth
    g.fillStyle = S.mustache; g.strokeStyle = INK; g.lineWidth = lw * 0.9;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, my + u * 0.1); g.bezierCurveTo(sd * u * 0.12, my + u * 0.16, sd * u * 0.34, my + u * 0.14, sd * u * 0.42, my + u * 0.0);
      g.quadraticCurveTo(sd * u * 0.48, my - u * 0.08, sd * u * 0.4, my - u * 0.09); g.quadraticCurveTo(sd * u * 0.3, my - u * 0.1, sd * u * 0.2, my - u * 0.03); g.quadraticCurveTo(sd * u * 0.08, my - u * 0.0, 0, my + u * 0.04); g.closePath(); g.fill(); g.stroke(); } }
  else if (S.mustache) { g.fillStyle = S.mustache; g.strokeStyle = INK; g.lineWidth = lw * 0.8; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * u * 0.13, my + u * 0.06, u * 0.15, u * 0.065, sd * -0.25, 0, TAU); g.fill(); g.stroke(); } }
  // mouth
  const talk = p.talk > 0 ? (0.5 + 0.5 * Math.sin(t * 19)) * p.talk : 0;
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = lw;
  const mY = -u * 0.43;
  if (p.wobble > 0) {   // the chin going: a wavy, pressed mouth that trembles
    g.beginPath(); const w = u * 0.17; for (let i = 0; i <= 10; i++) { const k = i / 10, x = -w / 2 + k * w, y = mY + Math.sin(k * Math.PI * 3 + t * 30 * p.wobble) * u * 0.025 * p.wobble + Math.sin(k * Math.PI) * u * 0.035; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.lineWidth = lw * 0.8; g.beginPath(); g.arc(0, mY - u * 0.2 + Math.sin(t * 40) * u * 0.008 * p.wobble, u * 0.06, Math.PI * 0.2, Math.PI * 0.8); g.stroke();   // the chin dimple
  } else if (ex === "smug") { g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(-u * 0.13, mY + u * 0.02); g.quadraticCurveTo(u * 0.02, mY - u * 0.05, u * 0.15, mY + u * 0.07); g.stroke(); }
  else if (ex === "frown") { g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(-u * 0.15, mY - u * 0.05); g.quadraticCurveTo(0, mY + u * 0.07, u * 0.15, mY - u * 0.05); g.stroke(); }
  else if (ex === "laugh" || ex === "grin") {   // a wide D of a mouth: dark inside, a band of top teeth, a pink tongue
    const w = u * (ex === "laugh" ? 0.26 : 0.22), d = u * (ex === "laugh" ? 0.3 + Math.sin(t * 22) * 0.03 : 0.16), y0 = mY + u * 0.08;
    g.beginPath(); g.moveTo(-w, y0); g.quadraticCurveTo(0, y0 + u * 0.03, w, y0); g.bezierCurveTo(w * 0.9, y0 - d * 1.2, -w * 0.9, y0 - d * 1.2, -w, y0); g.closePath();
    g.fillStyle = "#4a1e24"; g.fill(); g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(-w, y0 - u * 0.075, w * 2, u * 0.12); g.fillStyle = "#e86a7a"; g.beginPath(); g.ellipse(0, y0 - d * 0.95, w * 0.55, d * 0.35, 0, 0, TAU); g.fill(); g.restore();
    g.lineWidth = lw * 1.1; g.strokeStyle = INK; g.beginPath(); g.moveTo(-w, y0); g.quadraticCurveTo(0, y0 + u * 0.03, w, y0); g.bezierCurveTo(w * 0.9, y0 - d * 1.2, -w * 0.9, y0 - d * 1.2, -w, y0); g.closePath(); g.stroke(); }
  else if (ex === "grimace") {   // clenched teeth: a white box with the gaps drawn in
    const w = u * 0.2, hh = u * 0.075; g.beginPath(); g.roundRect(-w, mY - hh, w * 2, hh * 2, u * 0.04); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(-w, mY); g.lineTo(w, mY); for (let i = 1; i < 6; i++) { const x = -w + (i * 2 * w) / 6; g.moveTo(x, mY - hh); g.lineTo(x, mY + hh); } g.stroke(); }
  else if (ex === "smile" || ex === "happy" || ex === "peace") { g.beginPath(); g.arc(0, mY + u * 0.08, u * 0.12, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else if (ex === "laugh" || talk > 0.55) { g.beginPath(); g.ellipse(0, mY, u * (ex === "laugh" ? 0.12 : 0.06), u * (ex === "laugh" ? 0.1 : 0.03 + talk * 0.06), 0, 0, TAU); g.fill(); }
  else if (ex === "sad" || ex === "cry") { g.beginPath(); g.arc(0, mY - u * 0.12, u * 0.12, Math.PI * 0.25, Math.PI * 0.75); g.stroke(); if (ex === "cry") { g.beginPath(); g.ellipse(0, mY - u * 0.03, u * 0.08, u * 0.05, 0, 0, TAU); g.fill(); } }
  else if (ex === "surprised" || ex === "shock") { g.beginPath(); g.ellipse(0, mY, u * 0.045, u * 0.06, 0, 0, TAU); g.fill(); }
  else if (ex === "angry" || ex === "determined") { g.beginPath(); g.moveTo(-u * 0.08, mY); g.lineTo(u * 0.08, mY - u * 0.01); g.stroke(); }
  else { g.beginPath(); g.ellipse(0, mY, u * 0.035 + talk * u * 0.02, u * 0.03 + talk * u * 0.04, 0, 0, TAU); g.fill(); }   // the little "o"
  // tears: two streams down the cheeks, and one drop on its way down
  if (p.tears > 0) {
    g.strokeStyle = "rgba(120,190,255,0.95)"; g.lineWidth = u * 0.07 * Math.min(1, p.tears * 1.5);
    for (const sd of [-1, 1]) { const L = u * (0.2 + 0.7 * clamp(p.tears)); g.beginPath(); g.moveTo(sd * eyeX, eyeY - u * 0.08); g.quadraticCurveTo(sd * (eyeX + u * 0.03), eyeY - L * 0.5, sd * (eyeX - u * 0.02), eyeY - L); g.stroke(); }
    g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = u * 0.018; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * eyeX - u * 0.015, eyeY - u * 0.1); g.lineTo(sd * eyeX - u * 0.015, eyeY - u * 0.25); g.stroke(); }
  }
  if (p.sweat > 0) {   // a big sweat drop on the temple
    const r = u * 0.1 * p.sweat, x = u * 0.78, y = u * 0.42 - (p.t * 0.3 % 1) * u * 0.15;
    g.fillStyle = "#9ad8ff"; g.strokeStyle = INK; g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(x, y + r * 2.2); g.quadraticCurveTo(x + r * 1.2, y - r * 0.2, x, y - r); g.quadraticCurveTo(x - r * 1.2, y - r * 0.2, x, y + r * 2.2); g.fill(); g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x - r * 0.3, y, r * 0.25, 0, TAU); g.fill(); }
  if (p.laughTears > 0) {   // tears flying sideways off a laughing face
    g.fillStyle = "#8fd0ff"; g.strokeStyle = INK; g.lineWidth = lw * 0.6;
    for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (p.t * 1.6 + i * 0.5) % 1, x = sd * (eyeX + u * 0.18 + k * u * 0.45), y = eyeY + u * 0.05 + Math.sin(k * Math.PI) * u * 0.18 - k * u * 0.2, r = u * 0.055 * (1 - k * 0.4);
      g.globalAlpha = p.laughTears * (1 - k * 0.6); g.beginPath(); g.ellipse(x, y, r * 1.3, r, sd * 0.4, 0, TAU); g.fill(); g.stroke(); } g.globalAlpha = 1; }
  if (p.drop >= 0 && p.drop <= 1) {   // a single tear sliding down the right cheek
    const k = p.drop, x = eyeX + u * 0.04 - k * u * 0.06, y = eyeY - u * 0.12 - k * u * 0.62, r = u * 0.05 * (0.6 + 0.6 * k);
    g.strokeStyle = "rgba(140,200,255,0.55)"; g.lineWidth = r * 0.7; g.beginPath(); g.moveTo(eyeX + u * 0.04, eyeY - u * 0.1); g.lineTo(x, y + r); g.stroke();
    g.fillStyle = "#8fd0ff"; g.strokeStyle = INK; g.lineWidth = lw * 0.7; g.beginPath(); g.moveTo(x, y + r * 1.9); g.quadraticCurveTo(x + r * 1.1, y - r * 0.1, x, y - r); g.quadraticCurveTo(x - r * 1.1, y - r * 0.1, x, y + r * 1.9); g.fill(); g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x - r * 0.3, y + r * 0.1, r * 0.22, 0, TAU); g.fill();
  }
}

// ------------------------------------------------------------------ hats (drawn over the top of the head)
function hat(g, S, hr, lw, p) {
  if (!S.hat || S.hat === "none" || p.hatOff >= 1) return;
  g.save(); g.translate(0, p.hatOff * hr * 1.5);
  const c = S.hatC, band = S.band || shade(c, 0.5), u = hr;
  const fill = (col) => { g.fillStyle = col; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  const grad = (col) => { const gr = g.createLinearGradient(-u, u * 1.5, u, u * 0.4); gr.addColorStop(0, shade(col, 1.1)); gr.addColorStop(1, shade(col, 0.82)); return gr; };
  switch (S.hat) {
    case "headband": {   // a sporty sweatband round the forehead, two tails flapping off the back
      for (const sd of [1]) { g.beginPath(); g.moveTo(sd * u * 0.9, u * 0.5); g.quadraticCurveTo(sd * u * 1.35, u * 0.62, sd * u * 1.55, u * 0.3); g.lineTo(sd * u * 1.4, u * 0.22); g.quadraticCurveTo(sd * u * 1.2, u * 0.45, sd * u * 0.9, u * 0.36); g.closePath(); fill(shade(c, 0.85));
        g.beginPath(); g.moveTo(sd * u * 0.9, u * 0.45); g.quadraticCurveTo(sd * u * 1.3, u * 0.42, sd * u * 1.38, u * 0.06); g.lineTo(sd * u * 1.24, u * 0.02); g.quadraticCurveTo(sd * u * 1.15, u * 0.32, sd * u * 0.9, u * 0.33); g.closePath(); fill(shade(c, 0.75)); }
      g.beginPath(); g.moveTo(-u * 0.99, u * 0.3); g.quadraticCurveTo(0, u * 0.5, u * 0.99, u * 0.3); g.lineTo(u * 0.93, u * 0.56); g.quadraticCurveTo(0, u * 0.76, -u * 0.93, u * 0.56); g.closePath(); fill(grad(c));
      g.strokeStyle = band; g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(-u * 0.95, u * 0.43); g.quadraticCurveTo(0, u * 0.63, u * 0.95, u * 0.43); g.stroke(); break;
    }
    case "bowler": {
      g.beginPath(); g.ellipse(0, u * 0.55, u * 1.08, u * 0.17, 0, 0, TAU); fill(grad(c));
      g.beginPath(); g.moveTo(-u * 0.82, u * 0.58); g.bezierCurveTo(-u * 0.86, u * 1.45, u * 0.86, u * 1.45, u * 0.82, u * 0.58); g.closePath(); fill(grad(c));
      g.fillStyle = band; g.fillRect(-u * 0.8, u * 0.6, u * 1.6, u * 0.14); g.lineWidth = lw * 0.6; g.strokeStyle = INK; g.strokeRect(-u * 0.8, u * 0.6, u * 1.6, u * 0.14); break;
    }
    case "cap": {   // a flat newsboy cap
      g.beginPath(); g.moveTo(-u * 0.98, u * 0.45); g.bezierCurveTo(-u * 1.1, u * 1.2, u * 1.0, u * 1.25, u * 1.05, u * 0.55); g.lineTo(u * 0.9, u * 0.42); g.closePath(); fill(grad(c));
      g.beginPath(); g.ellipse(u * 0.15, u * 0.44, u * 0.95, u * 0.13, 0.03, 0, Math.PI); fill(shade(c, 0.6));
      g.fillStyle = shade(c, 0.75); g.beginPath(); g.arc(0, u * 1.12, u * 0.06, 0, TAU); g.fill(); break;
    }
    case "boater": {
      g.beginPath(); g.ellipse(0, u * 0.62, u * 1.3, u * 0.2, -0.05, 0, TAU); fill(grad(c));
      g.beginPath(); g.rect(-u * 0.78, u * 0.64, u * 1.56, u * 0.48); fill(grad(c));
      g.beginPath(); g.ellipse(0, u * 1.12, u * 0.78, u * 0.1, 0, 0, TAU); fill(shade(c, 1.05));
      g.fillStyle = band; g.fillRect(-u * 0.77, u * 0.66, u * 1.54, u * 0.2);
      g.strokeStyle = shade(c, 0.7); g.lineWidth = 0.004; for (let y = u * 0.9; y < u * 1.1; y += 0.012) { g.beginPath(); g.moveTo(-u * 0.76, y); g.lineTo(u * 0.76, y); g.stroke(); } break;
    }
    case "farmer": {   // a wide straw hat with a soft crown
      g.beginPath(); g.ellipse(0, u * 0.6, u * 1.45, u * 0.24, -0.04, 0, TAU); fill(grad(c));
      g.beginPath(); g.moveTo(-u * 0.75, u * 0.66); g.bezierCurveTo(-u * 0.8, u * 1.3, u * 0.8, u * 1.32, u * 0.75, u * 0.66); g.closePath(); fill(grad(c));
      g.fillStyle = band; g.beginPath(); g.moveTo(-u * 0.76, u * 0.66); g.lineTo(u * 0.76, u * 0.66); g.lineTo(u * 0.74, u * 0.82); g.lineTo(-u * 0.74, u * 0.82); g.fill();
      g.strokeStyle = shade(c, 0.72); g.lineWidth = 0.004; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * u * 0.8, u * 0.6 + Math.sin(a) * u * 0.1); g.lineTo(Math.cos(a) * u * 1.4, u * 0.6 + Math.sin(a) * u * 0.2); g.stroke(); } break;
    }
    case "cowboy": {
      g.beginPath(); g.moveTo(-u * 1.4, u * 0.78); g.quadraticCurveTo(-u * 1.2, u * 0.45, 0, u * 0.5); g.quadraticCurveTo(u * 1.2, u * 0.45, u * 1.4, u * 0.78); g.quadraticCurveTo(u * 1.0, u * 0.62, 0, u * 0.66); g.quadraticCurveTo(-u * 1.0, u * 0.62, -u * 1.4, u * 0.78); fill(grad(c));
      g.beginPath(); g.moveTo(-u * 0.7, u * 0.62); g.bezierCurveTo(-u * 0.8, u * 1.45, -u * 0.2, u * 1.3, 0, u * 1.22); g.bezierCurveTo(u * 0.2, u * 1.3, u * 0.8, u * 1.45, u * 0.7, u * 0.62); g.closePath(); fill(grad(c));
      g.fillStyle = band; g.fillRect(-u * 0.7, u * 0.64, u * 1.4, u * 0.13); break;
    }
    case "top": {
      g.beginPath(); g.ellipse(0, u * 0.6, u * 1.05, u * 0.15, 0, 0, TAU); fill(grad(c));
      g.beginPath(); g.moveTo(-u * 0.7, u * 0.62); g.lineTo(-u * 0.76, u * 1.75); g.lineTo(u * 0.76, u * 1.75); g.lineTo(u * 0.7, u * 0.62); g.closePath(); fill(grad(c));
      g.beginPath(); g.ellipse(0, u * 1.75, u * 0.76, u * 0.09, 0, 0, TAU); fill(shade(c, 1.2));
      g.fillStyle = band; g.fillRect(-u * 0.69, u * 0.64, u * 1.38, u * 0.2); break;
    }
    case "chef": {
      g.beginPath(); g.rect(-u * 0.7, u * 0.55, u * 1.4, u * 0.4); fill(c);
      g.beginPath(); for (const [x, y, r] of [[-u * 0.5, u * 1.15, u * 0.38], [0, u * 1.35, u * 0.45], [u * 0.5, u * 1.15, u * 0.38]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } fill(c); break;
    }
    case "flyhelm": {   // a modern glider pilot's helmet: a rounded shell, a racing stripe, goggles pushed up on the front
      g.beginPath(); g.moveTo(-u * 1.04, u * 0.3); g.bezierCurveTo(-u * 1.12, u * 1.42, u * 1.12, u * 1.42, u * 1.04, u * 0.3); g.quadraticCurveTo(0, u * 0.42, -u * 1.04, u * 0.3); g.closePath(); fill(grad(c));
      g.save(); g.clip(); g.fillStyle = S.band || "#ffffff"; g.fillRect(-u * 0.16, u * 0.3, u * 0.32, u * 1.2); g.restore();
      g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.ellipse(-u * 0.5, u * 1.02, u * 0.22, u * 0.09, -0.5, 0, TAU); g.fill();
      g.fillStyle = "#2a2630"; g.beginPath(); g.moveTo(-u * 1.06, u * 0.5); g.quadraticCurveTo(0, u * 0.66, u * 1.06, u * 0.5); g.lineTo(u * 1.04, u * 0.64); g.quadraticCurveTo(0, u * 0.8, -u * 1.04, u * 0.64); g.closePath(); g.fill();
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * u * 0.36, u * 0.66, u * 0.3, u * 0.22, 0, 0, TAU); fill("#3a3640");
        const gr = g.createLinearGradient(sd * u * 0.36 - u * 0.2, u * 0.84, sd * u * 0.36 + u * 0.2, u * 0.5); gr.addColorStop(0, "#c8f0ff"); gr.addColorStop(1, S.lens || "#3aa8e8");
        g.beginPath(); g.ellipse(sd * u * 0.36, u * 0.66, u * 0.21, u * 0.14, 0, 0, TAU); g.fillStyle = gr; g.fill();
        g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.ellipse(sd * u * 0.36 - u * 0.08, u * 0.71, u * 0.06, u * 0.03, -0.4, 0, TAU); g.fill(); }
      break;
    }
    case "gridiron": {   // a football helmet (LAST DOWN): a glossy rounded shell down over the ears, a stripe over the top, the ear hole, and the face mask's bars under the chin (clear of the face)
      g.strokeStyle = "#c8ccd4"; g.lineWidth = lw * 1.5; g.lineCap = "round"; g.beginPath(); g.moveTo(-u * 0.92, -u * 0.25); g.quadraticCurveTo(-u * 0.7, -u * 1.08, 0, -u * 1.12); g.quadraticCurveTo(u * 0.7, -u * 1.08, u * 0.92, -u * 0.25); g.stroke();
      g.strokeStyle = INK; g.lineWidth = lw * 0.6; g.stroke();
      g.beginPath(); g.moveTo(-u * 1.08, -u * 0.32); g.bezierCurveTo(-u * 1.22, u * 1.5, u * 1.22, u * 1.5, u * 1.08, -u * 0.32); g.lineTo(u * 0.86, -u * 0.34); g.quadraticCurveTo(u * 0.92, u * 0.32, u * 0.62, u * 0.42); g.quadraticCurveTo(0, u * 0.6, -u * 0.62, u * 0.42); g.quadraticCurveTo(-u * 0.92, u * 0.32, -u * 0.86, -u * 0.34); g.closePath(); fill(grad(c));
      g.save(); g.clip(); g.fillStyle = band; g.fillRect(-u * 0.13, u * 0.3, u * 0.26, u * 1.3); g.fillStyle = "#ffffff"; g.fillRect(-u * 0.2, u * 0.3, u * 0.05, u * 1.3); g.fillRect(u * 0.15, u * 0.3, u * 0.05, u * 1.3); g.restore();
      g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(-u * 0.5, u * 1.0, u * 0.24, u * 0.1, -0.5, 0, TAU); g.fill();
      for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * u * 0.98, -u * 0.02, u * 0.09, 0, TAU); fill(shade(c, 0.55)); }
      break;
    }
    case "pilot": {   // a captain's cap: a navy crown flaring wider at the top, a black visor, a gold band and wings
      g.beginPath(); g.moveTo(-u * 0.78, u * 0.62); g.lineTo(-u * 1.02, u * 1.2); g.quadraticCurveTo(0, u * 1.42, u * 1.02, u * 1.2); g.lineTo(u * 0.78, u * 0.62); g.closePath(); fill(grad(c));
      g.fillStyle = S.band || "#d8b04a"; g.beginPath(); g.moveTo(-u * 0.79, u * 0.64); g.lineTo(u * 0.79, u * 0.64); g.lineTo(u * 0.83, u * 0.76); g.lineTo(-u * 0.83, u * 0.76); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-u * 0.82, u * 0.62); g.quadraticCurveTo(0, u * 0.3, u * 0.82, u * 0.62); g.quadraticCurveTo(0, u * 0.5, -u * 0.82, u * 0.62); fill("#1a1a1e");
      g.fillStyle = "#e8c35a"; g.beginPath(); g.arc(0, u * 0.98, u * 0.1, 0, TAU); g.fill();
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * u * 0.08, u * 0.98); g.quadraticCurveTo(sd * u * 0.3, u * 1.12, sd * u * 0.48, u * 1.06); g.quadraticCurveTo(sd * u * 0.3, u * 0.98, sd * u * 0.08, u * 0.94); g.fill(); }
      break;
    }
    case "crown": {   // a king's crown: a gold band with five points, jewels, a red velvet cap inside
      g.beginPath(); g.ellipse(0, u * 1.05, u * 0.62, u * 0.42, 0, Math.PI, TAU); fill("#b8283a");
      g.beginPath(); g.moveTo(-u * 0.78, u * 0.6); g.lineTo(-u * 0.82, u * 1.25); g.lineTo(-u * 0.5, u * 0.98); g.lineTo(-u * 0.27, u * 1.42); g.lineTo(0, u * 1.02); g.lineTo(u * 0.27, u * 1.42); g.lineTo(u * 0.5, u * 0.98); g.lineTo(u * 0.82, u * 1.25); g.lineTo(u * 0.78, u * 0.6); g.closePath();
      { const gr = g.createLinearGradient(-u, u * 1.4, u * 0.6, u * 0.5); gr.addColorStop(0, "#fff2a8"); gr.addColorStop(0.45, "#f0c23a"); gr.addColorStop(1, "#b07a18"); fill(gr); }
      for (const [x, y] of [[-u * 0.82, u * 1.25], [-u * 0.27, u * 1.42], [u * 0.27, u * 1.42], [u * 0.82, u * 1.25]]) { g.beginPath(); g.arc(x, y, u * 0.07, 0, TAU); fill("#f6e08a"); }
      g.fillStyle = "#f6d24a"; g.fillRect(-u * 0.79, u * 0.6, u * 1.58, u * 0.16); g.lineWidth = lw * 0.7; g.strokeStyle = INK; g.strokeRect(-u * 0.79, u * 0.6, u * 1.58, u * 0.16);
      for (const [x, col] of [[-u * 0.45, "#2a6ad8"], [0, "#d82a3a"], [u * 0.45, "#2aa85a"]]) { g.beginPath(); g.arc(x, u * 0.68, u * 0.065, 0, TAU); fill(col); g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc(x - u * 0.02, u * 0.7, u * 0.02, 0, TAU); g.fill(); }
      break;
    }
    case "helmet": {   // a round steel kettle helmet with a brim, rivets and a red plume
      if (S.plume) { g.beginPath(); g.moveTo(-u * 0.05, u * 1.3); g.bezierCurveTo(-u * 0.5, u * 1.9, u * 0.6, u * 2.0, u * 0.55, u * 1.45); g.bezierCurveTo(u * 0.35, u * 1.6, u * 0.1, u * 1.5, u * 0.05, u * 1.3); g.closePath(); fill(S.plume); }
      g.beginPath(); g.arc(0, u * 0.62, u * 0.98, 0, Math.PI); g.closePath(); { const gr = g.createLinearGradient(-u, u * 1.5, u, u * 0.5); gr.addColorStop(0, "#e6eaf0"); gr.addColorStop(0.5, "#9aa2ae"); gr.addColorStop(1, "#5a606a"); fill(gr); }
      g.beginPath(); g.ellipse(0, u * 0.6, u * 1.2, u * 0.12, 0, 0, TAU); fill("#7a828e");
      g.fillStyle = "#4a505a"; for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + i * 0.127); g.beginPath(); g.arc(Math.cos(a) * u * 0.82, u * 0.62 + Math.sin(a) * u * 0.16, u * 0.03, 0, TAU); g.fill(); }
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = lw * 0.8; g.beginPath(); g.arc(0, u * 0.62, u * 0.78, Math.PI * 0.6, Math.PI * 0.85); g.stroke(); break;
    }
    case "bicorne": {   // an admiral's bicorne: a wide black crescent worn side to side, gold trim and a cockade
      g.beginPath(); g.moveTo(-u * 1.45, u * 0.55); g.quadraticCurveTo(-u * 1.2, u * 0.8, -u * 0.6, u * 1.25); g.quadraticCurveTo(0, u * 1.75, u * 0.6, u * 1.25); g.quadraticCurveTo(u * 1.2, u * 0.8, u * 1.45, u * 0.55);
      g.quadraticCurveTo(u * 0.8, u * 0.62, 0, u * 0.6); g.quadraticCurveTo(-u * 0.8, u * 0.62, -u * 1.45, u * 0.55); g.closePath(); fill(grad(c));
      g.strokeStyle = S.band || "#e8c35a"; g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(-u * 1.36, u * 0.6); g.quadraticCurveTo(-u * 1.12, u * 0.84, -u * 0.58, u * 1.18); g.quadraticCurveTo(0, u * 1.64, u * 0.58, u * 1.18); g.quadraticCurveTo(u * 1.12, u * 0.84, u * 1.36, u * 0.6); g.stroke();
      g.beginPath(); g.arc(0, u * 1.0, u * 0.17, 0, TAU); fill("#f2efe6"); g.beginPath(); g.arc(0, u * 1.0, u * 0.08, 0, TAU); fill("#c8323a"); break;
    }
    case "bonnet": {
      g.beginPath(); g.arc(0, u * 0.15, u * 1.15, Math.PI * -0.05, Math.PI * 1.05); g.closePath(); fill(grad(c));
      g.strokeStyle = shade(c, 0.7); g.lineWidth = lw * 0.6; g.beginPath(); g.arc(0, u * 0.15, u * 0.95, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
      g.strokeStyle = shade(c, 0.8); g.lineWidth = 0.02; g.beginPath(); g.moveTo(u * 0.9, -u * 0.1); g.quadraticCurveTo(u * 0.6, -u * 0.95, u * 0.1, -u * 1.05); g.stroke(); break;
    }
  }
  g.restore();
}

// ------------------------------------------------------------------ things people hold (drawn in the same ink)
function drawProps(g, p, qa, qb, S, t) {
  const pr = p.props || {}, lw = 0.012;
  const at = (q) => [q.hx, q.hy];
  const ink = (col) => { g.fillStyle = col; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
  for (const [side, what] of [["A", pr.A], ["B", pr.B]]) {
    if (!what) continue;
    const [x, y] = at(side === "A" ? qa : qb);
    g.save(); g.translate(x, y);
    switch (what) {
      case "onion": g.beginPath(); g.moveTo(0, 0.1); g.bezierCurveTo(0.08, 0.06, 0.07, -0.05, 0, -0.05); g.bezierCurveTo(-0.07, -0.05, -0.08, 0.06, 0, 0.1); ink("#d8a24a"); g.strokeStyle = "#a8722a"; g.lineWidth = 0.004; g.beginPath(); g.moveTo(0, 0.09); g.lineTo(0, -0.04); g.stroke(); break;
      case "halfonion": g.beginPath(); g.arc(0, 0.02, 0.06, 0, Math.PI); g.closePath(); ink("#f4ecd0"); g.strokeStyle = "#d8c890"; g.lineWidth = 0.004; for (const r of [0.02, 0.035, 0.05]) { g.beginPath(); g.arc(0, 0.02, r, 0, Math.PI); g.stroke(); } break;
      case "knife": g.beginPath(); g.rect(-0.012, -0.02, 0.024, 0.07); ink("#5a3a26"); g.beginPath(); g.moveTo(-0.014, 0.05); g.lineTo(-0.014, 0.2); g.quadraticCurveTo(0.03, 0.15, 0.016, 0.05); g.closePath(); ink("#d8dce2"); break;
      case "fiddle": { g.translate(0.1, -0.06); g.rotate(1.25); const bodyP = () => { g.beginPath(); g.moveTo(0, -0.02); g.bezierCurveTo(0.1, -0.02, 0.1, 0.1, 0.055, 0.13); g.bezierCurveTo(0.04, 0.15, 0.04, 0.17, 0.06, 0.19); g.bezierCurveTo(0.09, 0.25, 0.05, 0.29, 0, 0.29); g.bezierCurveTo(-0.05, 0.29, -0.09, 0.25, -0.06, 0.19); g.bezierCurveTo(-0.04, 0.17, -0.04, 0.15, -0.055, 0.13); g.bezierCurveTo(-0.1, 0.1, -0.1, -0.02, 0, -0.02); g.closePath(); };
        bodyP(); const gr = g.createRadialGradient(-0.02, 0.08, 0.01, 0, 0.12, 0.16); gr.addColorStop(0, "#e0903e"); gr.addColorStop(1, "#8a3c18"); g.fillStyle = gr; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
        g.strokeStyle = INK; g.lineWidth = 0.006; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 0.03, 0.07); g.bezierCurveTo(sx * 0.045, 0.1, sx * 0.015, 0.13, sx * 0.03, 0.16); g.stroke(); }
        g.beginPath(); g.rect(-0.012, 0.0, 0.024, 0.012); ink("#2a1a12");   // the bridge... and the chinrest end
        g.beginPath(); g.moveTo(-0.014, 0.1); g.lineTo(-0.011, 0.42); g.lineTo(0.011, 0.42); g.lineTo(0.014, 0.1); g.closePath(); ink("#241612");
        g.beginPath(); g.arc(0.004, 0.445, 0.024, 0, TAU); ink("#8a3c18"); g.beginPath(); g.arc(0.004, 0.445, 0.01, 0, TAU); g.lineWidth = 0.005; g.stroke();
        g.strokeStyle = "rgba(240,232,210,0.85)"; g.lineWidth = 0.0025; for (const sx of [-0.006, 0.006]) { g.beginPath(); g.moveTo(sx, 0.01); g.lineTo(sx * 0.7, 0.42); g.stroke(); } break; }
      case "bow": g.rotate(-0.4 + Math.sin(t * 6) * 0.35); inkLine(g, [[-0.02, 0], [0.38, 0.02]], 0.008); g.strokeStyle = "#e8e0d0"; g.lineWidth = 0.004; g.beginPath(); g.moveTo(0.0, 0.012); g.lineTo(0.36, 0.03); g.stroke(); break;
      case "pointer": g.rotate(p.pointRot ?? 0.5); inkLine(g, [[0, -0.04], [0, 0.62]], 0.012, "#7a4a2a"); g.beginPath(); g.arc(0, 0.62, 0.012, 0, TAU); g.fillStyle = "#c8323a"; g.fill(); break;
      case "plane": g.rotate(p.planeRot ?? 0.25); g.lineJoin = "round"; g.beginPath(); g.moveTo(0.16, 0.06); g.lineTo(-0.12, 0.13); g.lineTo(-0.06, 0.05); g.closePath(); ink("#f6f4ee");
        g.beginPath(); g.moveTo(0.16, 0.06); g.lineTo(-0.12, -0.0); g.lineTo(-0.06, 0.05); g.closePath(); ink("#e2e6ee"); g.strokeStyle = "rgba(80,120,200,0.5)"; g.lineWidth = 0.004; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-0.08 + i * 0.05, 0.1 - i * 0.01); g.lineTo(-0.06 + i * 0.05, 0.075 - i * 0.008); g.stroke(); } break;
      case "paper": g.rotate(-0.1); g.beginPath(); g.rect(-0.2, -0.03, 0.38, 0.27); ink("#efe8d4"); g.fillStyle = "#3a3430"; g.fillRect(-0.17, 0.17, 0.32, 0.035); for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(58,52,48,0.45)"; g.fillRect(-0.17, 0.12 - i * 0.025, i % 3 === 2 ? 0.18 : 0.32, 0.008); } break;
      case "box": g.beginPath(); g.rect(-0.1, -0.03, 0.2, 0.12); ink("#8a4a2a"); g.beginPath(); g.rect(-0.1, 0.09, 0.2, 0.04); ink("#a65e34"); g.fillStyle = "#e8c34a"; g.beginPath(); g.arc(0, 0.04, 0.012, 0, TAU); g.fill(); break;
      case "pillow": { g.rotate(0.08); const rrp = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
        rrp(-0.2, -0.1, 0.4, 0.26, 0.08); ink(p.pillowC || "#ece8e0"); g.strokeStyle = "rgba(29,27,31,.35)"; g.lineWidth = 0.005; g.beginPath(); g.moveTo(-0.15, 0.03); g.quadraticCurveTo(0, 0.06, 0.15, 0.03); g.stroke(); break; }
      case "phone": { g.rotate(p.phoneRot ?? -0.2); g.beginPath(); g.rect(-0.035, -0.02, 0.07, 0.14); ink("#1d1d24"); g.fillStyle = p.phoneLit ? "#cfe4ff" : "#2a2e3a"; g.fillRect(-0.027, -0.01, 0.054, 0.118); break; }
      case "hanky": g.beginPath(); g.moveTo(-0.05, 0); g.quadraticCurveTo(0, 0.12, 0.07, 0.04); g.quadraticCurveTo(0.03, -0.08, -0.05, 0); ink("#f4f0e6"); g.strokeStyle = "#6a8ac8"; g.lineWidth = 0.006; g.beginPath(); g.moveTo(-0.03, 0.01); g.quadraticCurveTo(0.01, 0.09, 0.05, 0.04); g.stroke(); break;
      case "umbrella": { const o = clamp(p.umbrella ?? 1); inkLine(g, [[0, -0.05], [0, 0.85]], 0.016); g.translate(0, 0.85); g.beginPath();
        const R = 0.18 + 0.42 * o; g.moveTo(-R, -0.05 * o); for (let i = 0; i <= 4; i++) { const x0 = -R + (i * 2 * R) / 4; if (i) g.quadraticCurveTo(x0 - R / 4, 0.04, x0, -0.05 * o); } g.quadraticCurveTo(R * 0.6, R * 0.75, 0, R * 0.55); g.quadraticCurveTo(-R * 0.6, R * 0.75, -R, -0.05 * o); ink(p.umbrellaC || "#2a2a32");
        inkLine(g, [[0, 0], [0, R * 0.6]], 0.01); break; }
      case "bucket": g.beginPath(); g.moveTo(-0.09, -0.02); g.lineTo(-0.07, -0.2); g.lineTo(0.07, -0.2); g.lineTo(0.09, -0.02); g.closePath(); ink("#8a8e94"); inkLine(g, [[-0.09, -0.02], [0, 0.04], [0.09, -0.02]], 0.006); break;
      case "shovel": g.rotate(0.15); inkLine(g, [[0, 0.3], [0, -0.55]], 0.018, "#6a4a2a"); g.beginPath(); g.moveTo(-0.07, -0.55); g.lineTo(0.07, -0.55); g.lineTo(0.05, -0.75); g.quadraticCurveTo(0, -0.8, -0.05, -0.75); g.closePath(); ink("#8a8e94"); break;
      case "popcorn": g.beginPath(); g.moveTo(-0.07, 0.0); g.lineTo(-0.09, 0.17); g.lineTo(0.09, 0.17); g.lineTo(0.07, 0.0); g.closePath(); ink("#f4efe4");
        g.fillStyle = "#c8323a"; for (const x of [-0.055, 0.0, 0.055]) { g.beginPath(); g.moveTo(x - 0.012, 0.0); g.lineTo(x * 1.25 - 0.014, 0.17); g.lineTo(x * 1.25 + 0.014, 0.17); g.lineTo(x + 0.012, 0.0); g.fill(); }
        for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-0.07 + (i % 5) * 0.035 + (i > 4 ? 0.017 : 0), 0.19 + (i > 4 ? 0.03 : 0), 0.024, 0, TAU); ink("#fff6dc"); } break;
      case "junebox": { g.beginPath(); g.rect(-0.13, -0.04, 0.26, 0.15); ink("#7a4a2e"); g.beginPath(); g.rect(-0.135, 0.11, 0.27, 0.045); ink("#94603a");
        g.save(); g.scale(0.001, -0.001); g.fillStyle = "#f2e6c8"; g.font = "bold 52px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("JUNE", 0, -35); g.restore();
        g.fillStyle = "rgba(220,210,190,0.5)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(-0.11 + ((i * 37) % 22) / 100, -0.03 + ((i * 53) % 17) / 100, 0.008, 0, TAU); g.fill(); } break; }
      case "matchbox": g.beginPath(); g.rect(-0.07, -0.02, 0.14, 0.06); ink("#e8dcc0"); g.fillStyle = "#c84a3a"; g.fillRect(-0.06, -0.01, 0.12, 0.012); inkLine(g, [[0, 0.04], [0, 0.11]], 0.006, "#4a7a3a"); g.beginPath(); g.arc(0, 0.12, 0.02, 0, TAU); ink("#f4e05a"); break;
      case "mouse": g.rotate(0.2); g.beginPath(); g.ellipse(0, 0.02, 0.04, 0.06, 0, 0, TAU); ink("#e6dcc4"); inkLine(g, [[-0.03, 0.035], [0.03, 0.035]], 0.004); inkLine(g, [[0, 0.035], [0, 0.08]], 0.004);
        g.strokeStyle = "#3a3632"; g.lineWidth = 0.006; g.beginPath(); g.moveTo(0, 0.08); g.bezierCurveTo(0.02, 0.2, -0.12, 0.12, -0.1, -0.12); g.stroke(); break;
      case "note": g.rotate(-0.12); g.beginPath(); g.rect(-0.1, -0.02, 0.2, 0.14); ink("#f6f0dc"); g.fillStyle = "rgba(58,52,48,0.55)"; for (let i = 0; i < 3; i++) g.fillRect(-0.075, 0.08 - i * 0.03, i === 2 ? 0.08 : 0.15, 0.008); break;
      case "chips": g.rotate(0.15); g.beginPath(); g.moveTo(-0.08, -0.04); g.lineTo(-0.085, 0.16); g.lineTo(0.085, 0.16); g.lineTo(0.08, -0.04); g.closePath(); ink("#e8483a"); g.fillStyle = "#f4d23a"; g.beginPath(); g.arc(0, 0.06, 0.04, 0, TAU); g.fill();
        for (const [x, y] of [[-0.03, 0.19], [0.02, 0.2], [0.05, 0.18]]) { g.beginPath(); g.ellipse(x, y, 0.025, 0.018, x * 9, 0, TAU); ink("#f4c84a"); } break;
      case "flashlight": g.rotate(-1.2); g.beginPath(); g.rect(-0.018, -0.03, 0.036, 0.15); ink("#3a3e46"); g.beginPath(); g.moveTo(-0.028, 0.12); g.lineTo(0.028, 0.12); g.lineTo(0.022, 0.16); g.lineTo(-0.022, 0.16); g.closePath(); ink("#c8ccd2");
        if (p.torch) { g.globalAlpha = 0.35 * p.torch; const gr = g.createLinearGradient(0, 0.16, 0, 0.9); gr.addColorStop(0, "rgba(255,246,200,0.9)"); gr.addColorStop(1, "rgba(255,246,200,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(-0.02, 0.16); g.lineTo(-0.22, 0.9); g.lineTo(0.22, 0.9); g.lineTo(0.02, 0.16); g.closePath(); g.fill(); g.globalAlpha = 1; } break;
      case "sack": g.rotate(0.3); g.beginPath(); g.moveTo(-0.02, 0.0); g.quadraticCurveTo(-0.16, -0.05, -0.13, -0.2); g.quadraticCurveTo(0, -0.28, 0.13, -0.2); g.quadraticCurveTo(0.16, -0.05, 0.02, 0.0); g.closePath(); ink("#c8b088");
        g.save(); g.scale(0.001, -0.001); g.fillStyle = "#3a6a3a"; g.font = "bold 110px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$", 0, 140); g.restore(); inkLine(g, [[-0.03, 0.0], [0.03, 0.01]], 0.012, "#8a6a3a"); break;
      case "placard": { g.translate(0, 0.02); inkLine(g, [[0, -0.1], [0, 0.55]], 0.016, "#8a6a3a"); g.translate(0, 0.55); g.rotate(p.placardTilt || 0); g.beginPath(); g.rect(-0.26, -0.02, 0.52, 0.3); ink("#f6f0e0");
        const txt = p.placard || "!"; g.save(); g.scale(0.001, -0.001); g.fillStyle = p.placardC || "#c8323a"; let fs = 120; g.font = `bold ${fs}px 'Luckiest Guy', sans-serif`; const lines = txt.split("\n"); const mw = Math.max(...lines.map((l) => g.measureText(l).width)); fs = Math.min(fs, 120 * 470 / mw, lines.length > 1 ? 105 : 200); g.font = `bold ${fs}px 'Luckiest Guy', sans-serif`;
        g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((l, i) => g.fillText(l, 0, -130 + (i - (lines.length - 1) / 2) * fs * 1.05)); g.restore(); break; }
      case "chalk": g.rotate(p.chalkRot ?? 0.4); g.beginPath(); g.rect(-0.016, -0.01, 0.032, 0.1); ink("#f8f6ee"); break;
      case "peg": g.beginPath(); g.rect(-0.012, -0.0, 0.024, 0.05); ink(p.pegC || "#f4f2ec"); g.beginPath(); g.arc(0, 0.06, 0.022, 0, TAU); ink(p.pegC || "#f4f2ec"); break;
      case "hammer": g.rotate(p.hammerRot ?? 0.3); inkLine(g, [[0, -0.06], [0, 0.26]], 0.022, "#8a5a32"); g.beginPath(); g.rect(-0.07, 0.24, 0.14, 0.06); ink("#8a8e96"); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(-0.06, 0.28, 0.12, 0.012); break;
      case "plank": g.rotate(p.plankRot ?? 0.9); g.beginPath(); g.rect(-0.05, -0.45, 0.1, 0.9); ink("#c8945a"); g.strokeStyle = "rgba(120,70,30,.5)"; g.lineWidth = 0.005; for (const x of [-0.02, 0.015]) { g.beginPath(); g.moveTo(x, -0.43); g.quadraticCurveTo(x + 0.01, 0, x, 0.43); g.stroke(); } break;
      case "spear": g.rotate(p.spearRot ?? 0.05); inkLine(g, [[0, -0.5], [0, 1.0]], 0.02, "#7a5232"); g.beginPath(); g.moveTo(-0.04, 1.0); g.lineTo(0, 1.2); g.lineTo(0.04, 1.0); g.closePath(); ink("#c8ccd4"); g.fillStyle = "#c8283a"; g.fillRect(-0.03, 0.94, 0.06, 0.05); break;
      case "cup": g.beginPath(); g.moveTo(-0.045, 0.1); g.lineTo(-0.035, 0.0); g.lineTo(0.035, 0.0); g.lineTo(0.045, 0.1); g.closePath(); ink("#f4f0e6"); g.strokeStyle = INK; g.lineWidth = 0.008; g.beginPath(); g.arc(0.055, 0.055, 0.022, -1.4, 1.4); g.stroke(); g.fillStyle = "#6a3a1e"; g.fillRect(-0.04, 0.085, 0.08, 0.012);
        if (p.steamCup) { g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 0.008; for (const x of [-0.015, 0.015]) { g.beginPath(); g.moveTo(x, 0.12); g.bezierCurveTo(x + 0.02, 0.16, x - 0.02, 0.19, x + Math.sin(t * 3) * 0.01, 0.24); g.stroke(); } } break;
      // a bowl of noodles with chopsticks stuck in (NIGHT MARKET); bowlSteam: a wisp rising off it
      case "bowl": g.beginPath(); g.moveTo(-0.11, 0.08); g.quadraticCurveTo(-0.1, -0.02, 0, -0.02); g.quadraticCurveTo(0.1, -0.02, 0.11, 0.08); g.closePath(); ink("#f6f2ea"); g.fillStyle = "#c8282e"; g.fillRect(-0.095, 0.035, 0.19, 0.014);
        g.beginPath(); g.ellipse(0, 0.08, 0.11, 0.028, 0, 0, TAU); ink("#f2d27a"); g.strokeStyle = "#d8a84a"; g.lineWidth = 0.005; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 0.035 - 0.02, 0.07); g.quadraticCurveTo(i * 0.035, 0.1, i * 0.035 + 0.02, 0.075); g.stroke(); }
        g.fillStyle = "#4ab84a"; g.beginPath(); g.arc(-0.04, 0.09, 0.012, 0, TAU); g.fill(); g.fillStyle = "#e8503a"; g.beginPath(); g.arc(0.045, 0.088, 0.012, 0, TAU); g.fill();
        inkLine(g, [[0.02, 0.08], [0.09, 0.24]], 0.012, "#c8945a"); inkLine(g, [[0.035, 0.08], [0.115, 0.22]], 0.012, "#c8945a");
        if (p.bowlSteam) { g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 0.008; for (const x of [-0.04, 0.0]) { g.beginPath(); g.moveTo(x, 0.11); g.bezierCurveTo(x + 0.025, 0.16, x - 0.025, 0.2, x + Math.sin(t * 3 + x * 40) * 0.015, 0.27); g.stroke(); } } break;
      case "skewer": g.rotate(p.skewerRot ?? 0.35); inkLine(g, [[0, -0.04], [0, 0.26]], 0.008, "#e8d8b0"); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, 0.08 + i * 0.055, 0.03, 0.026, 0, 0, TAU); ink(i % 2 ? "#c8602a" : "#a8402a"); } break;
      case "goblet": g.beginPath(); g.moveTo(-0.05, 0.14); g.quadraticCurveTo(-0.05, 0.06, 0, 0.05); g.quadraticCurveTo(0.05, 0.06, 0.05, 0.14); g.closePath(); ink("#e8c35a"); inkLine(g, [[0, 0.05], [0, -0.01]], 0.012, "#c8a030"); g.beginPath(); g.ellipse(0, -0.01, 0.035, 0.01, 0, 0, TAU); ink("#e8c35a"); break;
      case "flower": inkLine(g, [[0, 0], [0.01, 0.2]], 0.008, "#4a7a3a"); g.translate(0.01, 0.22); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.26) * 0.03, Math.sin(i * 1.26) * 0.03, 0.025, 0, TAU); ink("#f4e05a"); } g.beginPath(); g.arc(0, 0, 0.02, 0, TAU); ink("#c8642a"); break;
      // a table-tennis paddle (MATCH POINT): paddleRot tips it (0 = blade straight up from the hand, + = towards the
      // way they face), paddleC the rubber, paddleB the edge / back rubber
      case "paddle": g.rotate(-(p.paddleRot ?? 0.5)); g.beginPath(); g.roundRect(-0.017, -0.035, 0.034, 0.12, 0.012); ink("#c89a5a");
        g.beginPath(); g.ellipse(0, 0.17, 0.094, 0.104, 0, 0, TAU); ink(p.paddleB || "#1a1a1a"); g.beginPath(); g.ellipse(0, 0.172, 0.078, 0.088, 0, 0, TAU); g.fillStyle = p.paddleC || "#e8303a"; g.fill();
        g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.ellipse(-0.028, 0.2, 0.018, 0.045, 0.3, 0, TAU); g.fill(); break;
    }
    g.restore();
  }
}

// a speech bubble drawn on the overlay, in screen pixels (single or two lines, auto width)
export function bubble(g, text, x, y, { size = 44, tail = "down", maxW = 820 } = {}) {
  g.save(); g.font = `800 ${size}px Nunito`;
  const words = text.split(" "), lines = []; let cur = "";
  for (const w of words) { const tr = cur ? cur + " " + w : w; if (g.measureText(tr).width > maxW - 60 && cur) { lines.push(cur); cur = w; } else cur = tr; } lines.push(cur);
  const tw = Math.max(...lines.map((l) => g.measureText(l).width)), bw = tw + size * 1.2, bh = lines.length * size * 1.15 + size * 0.75;
  const bx = clamp(x - bw / 2, 30, 1080 - 30 - bw), by = y - bh;
  g.fillStyle = "#fffdf8"; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = "round";
  g.beginPath(); g.roundRect(bx, by, bw, bh, size * 0.55);
  if (tail === "down") { const tx = clamp(x, bx + 40, bx + bw - 40); g.moveTo(tx - 18, by + bh - 1); g.lineTo(tx - 4, by + bh + 26); g.lineTo(tx + 16, by + bh - 1); }
  g.fill(); g.stroke(); g.fillStyle = "#fffdf8"; g.fillRect(bx + 6, by + bh - 8, bw - 12, 6);
  g.beginPath(); g.roundRect(bx, by, bw, bh, size * 0.55); g.stroke();
  if (tail === "down") { const tx = clamp(x, bx + 40, bx + bw - 40); g.beginPath(); g.moveTo(tx - 18, by + bh); g.lineTo(tx - 4, by + bh + 26); g.lineTo(tx + 16, by + bh); g.fillStyle = "#fffdf8"; g.fill(); g.beginPath(); g.moveTo(tx - 18, by + bh); g.lineTo(tx - 4, by + bh + 26); g.lineTo(tx + 16, by + bh); g.stroke(); }
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, bx + bw / 2, by + size * 0.95 + i * size * 1.15));
  g.restore();
}

// ------------------------------------------------------------------ the hen (same ink, same paper): a round white body,
// a red comb, a yellow beak, orange stick legs. Pose bits: p.flap (wing), p.tray (a lunch tray under her),
// p.wings (taped-on cardboard wings, 0..1 spread), p.expr (neutral / shock / happy / determined), p.dir.
function drawHen(g, p, S, W) {
  const t = p.t, k = S.scale || 1, ink = (col, w = 0.014) => { g.fillStyle = col; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
  g.save(); g.scale(k, k);
  const sit = p.sit || 0, legH = 0.17 * (1 - sit), bx = 0, by = legH + 0.2 + (p.bounce || 0);
  // legs and feet
  if (!p.tray) for (const sd of [-1, 1]) { const x = sd * 0.06 + (p.amt ? Math.sin(p.walk * TAU + (sd > 0 ? Math.PI : 0)) * 0.04 * p.amt : 0); inkLine(g, [[sd * 0.06, by - 0.12], [x, 0.01]], 0.016, "#e88a1a"); for (const a of [-0.5, 0, 0.5]) inkLine(g, [[x, 0.01], [x + Math.sin(a + 0.6) * 0.06, 0.004]], 0.012, "#e88a1a"); }
  // the lunch tray
  if (p.tray) { g.beginPath(); g.roundRect(-0.3, 0.0, 0.62, 0.05, 0.02); ink("#7aa89a", 0.012); g.fillStyle = "#5a8a7c"; g.fillRect(-0.24, 0.035, 0.18, 0.01); g.fillRect(-0.02, 0.035, 0.12, 0.01); g.fillRect(0.14, 0.035, 0.12, 0.01); }
  const ty = p.tray ? 0.24 : by;
  g.save(); g.translate(bx, ty); g.rotate(-(p.tilt || 0));
  // cardboard wings behind the body
  if (p.wings > 0) { const sp = p.wings, fl = Math.sin(t * 9) * 0.04 * (p.flap || 0);
    for (const sd of [-1, 1]) { g.save(); g.translate(sd * 0.05, 0.08); g.rotate(sd * (0.35 - sp * 0.6) + fl * sd);
      g.beginPath(); g.moveTo(0, -0.03); g.lineTo(sd * (0.18 + 0.34 * sp), 0.02 + 0.05 * sp); g.lineTo(sd * (0.16 + 0.3 * sp), 0.11 + 0.05 * sp); g.lineTo(0, 0.07); g.closePath(); ink("#c89a5a", 0.012);
      g.strokeStyle = "rgba(120,80,40,.6)"; g.lineWidth = 0.006; for (const f of [0.35, 0.65]) { g.beginPath(); g.moveTo(sd * (0.16 + 0.3 * sp) * f, 0.0 + 0.04 * f); g.lineTo(sd * (0.16 + 0.3 * sp) * f, 0.09); g.stroke(); }
      g.fillStyle = "rgba(240,236,220,.9)"; g.save(); g.rotate(sd * 0.2); g.fillRect(-0.05, 0.015, 0.1, 0.03); g.restore(); g.restore(); } }
  // tail feathers
  g.beginPath(); g.moveTo(-0.17, 0.05); g.quadraticCurveTo(-0.33, 0.2, -0.26, 0.28); g.quadraticCurveTo(-0.22, 0.18, -0.16, 0.2); g.quadraticCurveTo(-0.24, 0.3, -0.15, 0.31); g.quadraticCurveTo(-0.12, 0.18, -0.08, 0.14); g.closePath(); ink("#f4f0e8");
  // the body: a round egg leaning forward
  g.beginPath(); g.ellipse(0, 0.02, 0.22, 0.18, 0.12, 0, TAU);
  { const gr = g.createRadialGradient(-0.06, 0.08, 0.02, 0, 0.02, 0.24); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.7, "#f4f0e8"); gr.addColorStop(1, "#d8d0c8"); ink(gr, 0.016); }
  // the neck and head
  g.beginPath(); g.ellipse(0.13, 0.17, 0.11, 0.13, -0.2, 0, TAU); ink("#f6f2ea", 0.016);
  g.fillStyle = "#f6f2ea"; g.beginPath(); g.ellipse(0.06, 0.08, 0.12, 0.08, -0.4, 0, TAU); g.fill();
  // comb, beak, wattle
  g.beginPath(); g.moveTo(0.06, 0.27); g.arc(0.08, 0.3, 0.035, Math.PI, 0); g.arc(0.14, 0.31, 0.035, Math.PI, 0); g.arc(0.2, 0.28, 0.03, Math.PI * 1.1, 0.2); g.lineTo(0.12, 0.26); g.closePath(); ink("#e0303a", 0.012);
  g.beginPath(); g.moveTo(0.225, 0.2); g.lineTo(0.31, 0.175); g.lineTo(0.225, 0.145); g.closePath(); ink("#f4b82a", 0.012);
  if (p.expr === "shock" || p.expr === "happy" || p.talk) { g.beginPath(); g.moveTo(0.225, 0.17); g.lineTo(0.29, 0.14); g.lineTo(0.22, 0.13); g.closePath(); ink("#e8a020", 0.01); }
  g.beginPath(); g.ellipse(0.215, 0.115, 0.022, 0.035, 0, 0, TAU); ink("#e0303a", 0.01);
  // the eye
  const ex = p.expr;
  if (ex === "happy") { inkLine(g, [[0.135, 0.2], [0.16, 0.225], [0.185, 0.2]], 0.012); }
  else if (ex === "shock") { g.beginPath(); g.arc(0.16, 0.205, 0.04, 0, TAU); ink("#ffffff", 0.01); g.fillStyle = INK; g.beginPath(); g.arc(0.168, 0.205, 0.013, 0, TAU); g.fill(); }
  else { g.fillStyle = INK; g.beginPath(); g.arc(0.165, 0.205, 0.017, 0, TAU); g.fill(); if (ex === "determined") inkLine(g, [[0.12, 0.25], [0.2, 0.232]], 0.012); else inkLine(g, [[0.135, 0.212], [0.195, 0.212]], 0.012); g.fillStyle = "#f6f2ea"; g.fillRect(0.13, 0.214, 0.07, 0.03); inkLine(g, [[0.135, 0.212], [0.195, 0.212]], 0.011); }
  // her own little wing
  g.save(); g.translate(-0.02, 0.05); g.rotate(-(p.flap ? 0.4 + Math.sin(t * 24) * 0.5 * p.flap : 0)); g.beginPath(); g.moveTo(0.06, 0.04); g.quadraticCurveTo(-0.08, 0.08, -0.12, -0.02); g.quadraticCurveTo(-0.02, -0.08, 0.06, 0.04); ink("#ece6da", 0.012);
  g.strokeStyle = "rgba(29,27,31,.5)"; g.lineWidth = 0.006; g.beginPath(); g.moveTo(-0.08, 0.0); g.lineTo(-0.02, 0.02); g.moveTo(-0.06, -0.03); g.lineTo(0.0, -0.005); g.stroke(); g.restore();
  // a tiny scarf, when she has one
  if (S.scarf) { g.beginPath(); g.moveTo(0.04, 0.1); g.quadraticCurveTo(0.14, 0.06, 0.22, 0.1); g.lineTo(0.21, 0.07); g.quadraticCurveTo(0.14, 0.03, 0.05, 0.07); g.closePath(); ink(S.scarf, 0.01); g.beginPath(); g.moveTo(0.06, 0.08); g.lineTo(-0.04 - Math.sin(t * 10) * 0.02 * (p.wind || 0), 0.02 - (p.wind || 0) * 0.02); g.lineTo(0.0, 0.0); g.lineTo(0.08, 0.07); g.closePath(); ink(S.scarf, 0.01); }
  g.restore(); g.restore();
}
