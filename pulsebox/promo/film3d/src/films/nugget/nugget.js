// Nugget, the film's own toon chicken (an original design in the drawn-folk style: round, thick ink, bright): a big
// round white head with the folk's sleepy heavy-lidded eye and a pink cheek mark, a round egg body, a red comb and
// wattle, an orange beak, stick legs with three-toed feet, a stubby tail and one little wing. Drawn side-on on a card
// that turns to face the camera (like the folk), so she reads the same from any angle; the card rolls in the picture
// plane to point her nose along the flight. All of her gear is drawn on her, named as in the game's shop
// (cluck-launch.html RAMPS / SLEDS / GLIDERS / ROCKETS / TANKS / HATS):
//   sled: 0 Belly Slide (lying on her belly) | 1 Lunch Tray | 2 Wood Sled | 4 Bobsled
//   wing: 0 Tiny Wings (her own) | 1 Box Wings (cardboard and tape) | 3 Hang Glider | 5 Jet Wing
//   rocket: 0 none | 1 Soda Bottle (fizz) | 2 Firework Pack | 3 Twin Boosters | 6 Mega Rocket;  tank: 0 Small Can | 3 Barrel | 7 Mega Tank
//   helmet: the Space Helmet. fire: 0..1 (flame, or foam for the soda bottle)
import * as THREE from "three";

const TAU = Math.PI * 2, INK = "#1d1b1f";
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hsh = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

export function makeNugget({ res = 2 } = {}) {
  const WM = 2.8, HM = 2.0, PPM = Math.round(260 * res), c = document.createElement("canvas"); c.width = Math.round(WM * PPM); c.height = Math.round(HM * PPM); const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.04, side: THREE.DoubleSide, fog: true }); mat.alphaToCoverage = true;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(WM, HM), mat); card.renderOrder = 3; card.userData.noAO = true;
  const group = new THREE.Group(); group.add(card); group.userData.folk = true;
  card.userData.cutDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  const blobC = document.createElement("canvas"); blobC.width = blobC.height = 64; { const b = blobC.getContext("2d"), gr = b.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(40,50,90,.5)"); gr.addColorStop(1, "rgba(40,50,90,0)"); b.fillStyle = gr; b.fillRect(0, 0, 64, 64); }
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobC), transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.scale.set(1.3, 0.6, 1); blob.userData.noAO = true; group.add(blob);
  let P = {};
  const fill = (col, w = 0.022) => { g.fillStyle = col; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
  const line = (pts, w, col = INK) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  function draw(p) {
    const t = p.t || 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.setTransform(PPM * p.dir, 0, 0, -PPM, c.width / 2, c.height / 2); const S = p.scale || 1; g.scale(S, S);
    const belly = p.sled === 0 && p.lying, bob = p.bounce || 0;
    g.save(); g.translate(0, bob);
    // ---------- behind her: the flame / fizz, the rocket, the tank, the far wing of a glider
    const rk = p.rocket || 0, fire = p.fire || 0, noz = rk === 6 ? [-0.92, 0.02] : rk === 3 ? [-0.62, 0.04] : rk === 2 ? [-0.56, 0.06] : [-0.6, 0.1];
    if (rk && fire > 0.01) { const f = fire * (0.85 + 0.3 * hsh(Math.floor(t * 24))), L = (rk === 6 ? 0.9 : rk === 1 ? 0.55 : 0.6) * f, w = (rk === 6 ? 0.2 : 0.12) * (0.6 + 0.4 * f);
      if (rk === 1) {   // a soda bottle: a fizzing jet of foam and drops
        g.beginPath(); g.moveTo(noz[0], noz[1] + 0.05); g.quadraticCurveTo(noz[0] - L * 0.6, noz[1] + 0.12, noz[0] - L, noz[1] + 0.02 * Math.sin(t * 30)); g.quadraticCurveTo(noz[0] - L * 0.6, noz[1] - 0.1, noz[0], noz[1] - 0.05); fill("#fff6e6", 0.016);
        for (let i = 0; i < 9; i++) { const k = (t * 3 + i / 9) % 1, x = noz[0] - k * L * 1.6, y = noz[1] + (hsh(i, 3) - 0.5) * 0.3 * k; g.beginPath(); g.arc(x, y, 0.025 + 0.03 * (1 - k), 0, TAU); fill(i % 3 ? "#ffffff" : "#c88a3a", 0.01); } }
      else { const twin = rk === 3 ? [0.07, -0.09] : [0]; for (const dy of twin) { const nx = noz[0], ny = noz[1] + dy;
          g.beginPath(); g.moveTo(nx, ny + w); g.quadraticCurveTo(nx - L * 0.5, ny + w * 1.3, nx - L, ny + Math.sin(t * 40 + dy * 10) * 0.03); g.quadraticCurveTo(nx - L * 0.5, ny - w * 1.3, nx, ny - w); fill("#ff7a2a", 0.018);
          g.beginPath(); g.moveTo(nx, ny + w * 0.6); g.quadraticCurveTo(nx - L * 0.35, ny + w * 0.7, nx - L * 0.62, ny); g.quadraticCurveTo(nx - L * 0.35, ny - w * 0.7, nx, ny - w * 0.6); g.fillStyle = "#ffd23f"; g.fill();
          g.beginPath(); g.moveTo(nx, ny + w * 0.3); g.quadraticCurveTo(nx - L * 0.15, ny + w * 0.3, nx - L * 0.28, ny); g.quadraticCurveTo(nx - L * 0.15, ny - w * 0.3, nx, ny - w * 0.3); g.fillStyle = "#fff8d8"; g.fill(); } } }
    const tk = p.tank ?? 0;
    if (rk) {   // the tank on her back
      if (tk >= 7) { rr(-0.42, 0.02, 0.3, 0.34, 0.08); fill("#d8dde6"); g.fillStyle = "#e8362f"; g.fillRect(-0.42, 0.13, 0.3, 0.07); line([[-0.42, 0.13], [-0.12, 0.13]], 0.012); line([[-0.42, 0.2], [-0.12, 0.2]], 0.012); }
      else if (tk >= 3) { rr(-0.4, 0.03, 0.24, 0.3, 0.05); fill("#b8763a"); line([[-0.4, 0.1], [-0.16, 0.1]], 0.014); line([[-0.4, 0.26], [-0.16, 0.26]], 0.014); }
      else { rr(-0.36, 0.06, 0.16, 0.2, 0.03); fill("#e8362f"); g.fillStyle = "#ffcf3a"; g.fillRect(-0.33, 0.25, 0.06, 0.04); } }
    if (rk === 1) { g.save(); g.translate(-0.33, 0.15); g.rotate(0.12); rr(-0.25, -0.08, 0.5, 0.16, 0.07); fill("#5ac27a", 0.02); g.fillStyle = "#e8362f"; g.fillRect(-0.08, -0.08, 0.18, 0.16); line([[-0.08, -0.08], [-0.08, 0.08]], 0.01); line([[0.1, -0.08], [0.1, 0.08]], 0.01);
      g.beginPath(); g.moveTo(-0.25, 0.05); g.lineTo(-0.33, 0.035); g.lineTo(-0.33, -0.035); g.lineTo(-0.25, -0.05); fill("#5ac27a", 0.016); rr(-0.37, -0.03, 0.05, 0.06, 0.01); fill("#ffffff", 0.012); g.restore(); }
    else if (rk === 2) { for (const [dy, col] of [[0.24, "#e8362f"], [0.12, "#3a7ae8"], [0.0, "#ffcf3a"]]) { rr(-0.5, dy - 0.04, 0.36, 0.09, 0.02); fill(col, 0.016); g.beginPath(); g.moveTo(-0.14, dy - 0.04); g.lineTo(-0.06, dy + 0.005); g.lineTo(-0.14, dy + 0.05); fill("#f6f2ea", 0.014); } }
    else if (rk === 3) { for (const dy of [0.11, -0.05]) { rr(-0.58, dy - 0.055, 0.46, 0.11, 0.05); fill("#eef1f6", 0.018); g.fillStyle = "#e8362f"; g.fillRect(-0.3, dy - 0.055, 0.05, 0.11); rr(-0.63, dy - 0.04, 0.06, 0.08, 0.01); fill("#5a5a66", 0.012); } }
    else if (rk === 6) {   // the Mega Rocket: big, white, red nose and fins
      g.save(); g.translate(-0.42, 0.04); rr(-0.42, -0.12, 0.78, 0.24, 0.1); fill("#f4f6fa", 0.024); g.fillStyle = "#e8362f"; g.fillRect(0.0, -0.12, 0.08, 0.24); line([[0, -0.12], [0, 0.12]], 0.012); line([[0.08, -0.12], [0.08, 0.12]], 0.012);
      g.beginPath(); g.moveTo(0.36, 0.1); g.quadraticCurveTo(0.56, 0.06, 0.6, 0); g.quadraticCurveTo(0.56, -0.06, 0.36, -0.1); fill("#e8362f", 0.02);
      for (const sd of [1, -1]) { g.beginPath(); g.moveTo(-0.28, sd * 0.11); g.lineTo(-0.48, sd * 0.24); g.lineTo(-0.44, sd * 0.11); g.closePath(); fill("#e8362f", 0.018); }
      rr(-0.5, -0.07, 0.09, 0.14, 0.02); fill("#5a5a66", 0.014); g.beginPath(); g.arc(0.2, 0, 0.045, 0, TAU); fill("#9fd6ff", 0.012); g.restore(); }
    // ---------- a glider: the big wing goes above / behind her
    const wg = p.wing || 0, flap = p.flap || 0;
    if (wg === 1) {   // Box Wings: two cardboard panels taped on, one each side (the far one peeks out behind)
      const ang = 0.25 + Math.sin(t * 22) * 0.35 * flap;
      for (const [sd, sh] of [[-1, 0.78], [1, 1]]) { g.save(); g.translate(-0.02, 0.1); g.rotate(sd < 0 ? ang * 0.6 + 0.35 : ang); g.scale(sh, sh);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-0.12, 0.5); g.lineTo(-0.5, 0.42); g.lineTo(-0.36, 0.02); g.closePath(); fill(sd < 0 ? "#b88a4a" : "#d0a060", 0.02);
        g.strokeStyle = "rgba(110,70,30,.55)"; g.lineWidth = 0.008; for (const f of [0.33, 0.66]) { g.beginPath(); g.moveTo(-0.36 * f - 0.02, 0.02 + 0.4 * f * 0.1); g.lineTo(-0.12 - 0.36 * f, 0.5 - 0.08 * f); g.stroke(); }
        if (sd > 0) { g.save(); g.rotate(0.5); g.fillStyle = "rgba(235,232,215,.95)"; g.fillRect(-0.09, -0.02, 0.18, 0.05); g.rotate(-1.0); g.fillRect(-0.09, 0.0, 0.18, 0.05); g.restore(); } g.restore(); } }
    if (wg === 3) {   // Hang Glider: a striped sail over her on an A-frame
      line([[0.02, 0.52], [-0.02, 0.12]], 0.02); line([[0.02, 0.52], [0.18, 0.14]], 0.02); line([[-0.06, 0.16], [0.24, 0.16]], 0.024);
      g.beginPath(); g.moveTo(0.48, 0.62); g.quadraticCurveTo(0.0, 0.76, -0.74, 0.5); g.lineTo(-0.5, 0.44); g.quadraticCurveTo(0.0, 0.56, 0.48, 0.62); fill("#ff6a4a", 0.022);
      g.save(); g.clip(); g.fillStyle = "#ffd23f"; for (let i = 0; i < 6; i++) g.fillRect(0.4 - i * 0.22, 0.3, 0.09, 0.6); g.restore(); g.beginPath(); g.moveTo(0.48, 0.62); g.quadraticCurveTo(0.0, 0.76, -0.74, 0.5); g.lineTo(-0.5, 0.44); g.quadraticCurveTo(0.0, 0.56, 0.48, 0.62); g.lineWidth = 0.022; g.strokeStyle = INK; g.stroke(); }
    if (wg === 5) {   // Jet Wing: a sleek swept wing under her with glowing tips
      g.beginPath(); g.moveTo(0.32, -0.12); g.lineTo(-0.62, -0.04); g.lineTo(-0.66, -0.12); g.lineTo(0.2, -0.2); g.closePath(); fill("#3a4a6a", 0.022);
      g.beginPath(); g.arc(-0.64, -0.08, 0.05, 0, TAU); g.fillStyle = "#7df9ff"; g.fill(); g.lineWidth = 0.012; g.strokeStyle = INK; g.stroke(); line([[0.24, -0.15], [-0.5, -0.09]], 0.01, "#7df9ff"); }
    // ---------- the sled under her
    const sled = p.sled ?? 0;
    if (sled === 1) { rr(-0.34, -0.46, 0.68, 0.07, 0.025); fill("#7ac2b0", 0.02); g.fillStyle = "#4f9a8a"; g.fillRect(-0.27, -0.405, 0.2, 0.015); g.fillRect(-0.03, -0.405, 0.12, 0.015); g.fillRect(0.13, -0.405, 0.14, 0.015); }
    if (sled === 2) { rr(-0.36, -0.44, 0.66, 0.06, 0.02); fill("#c8945a", 0.02); line([[-0.34, -0.5], [0.3, -0.5], [0.4, -0.46], [0.42, -0.38]], 0.024, "#8a8f9a"); line([[-0.2, -0.44], [-0.2, -0.5]], 0.018); line([[0.16, -0.44], [0.16, -0.5]], 0.018); }
    if (sled === 4) { g.beginPath(); g.moveTo(-0.44, -0.48); g.lineTo(0.3, -0.48); g.quadraticCurveTo(0.5, -0.46, 0.5, -0.32); g.quadraticCurveTo(0.36, -0.2, 0.2, -0.16); g.lineTo(-0.44, -0.16); g.closePath(); fill("#2f6fe0", 0.022);
      g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(-0.36, -0.3, 0.6, 0.03); line([[-0.46, -0.52], [0.36, -0.52]], 0.02, "#8a8f9a"); }
    // ---------- her
    g.save(); if (belly) { g.translate(0, -0.12); g.rotate(-0.18); }
    // legs and feet (stick legs; tucked back when lying or flying)
    const tuck = belly ? 1 : p.tuck || 0, sitY = sled === 1 ? -0.4 : sled === 2 ? -0.38 : sled === 4 ? -0.24 : -0.36;
    if (sled !== 4) for (const sd of [-1, 1]) { const hx = sd * 0.06, hy = -0.16, run = p.run ? Math.sin(t * 18 + (sd > 0 ? Math.PI : 0)) * 0.08 * p.run : 0;
      const fx = tuck ? hx - 0.3 : hx + run, fy = tuck ? -0.24 + sd * 0.02 : sitY + (p.run ? Math.max(0, -Math.sin(t * 18 + (sd > 0 ? Math.PI : 0))) * 0.05 * p.run : 0);
      line([[hx, hy], [fx, fy]], 0.022, "#e8902a"); line([[hx, hy], [fx, fy]], 0.0, INK);
      for (const a of [-0.55, 0, 0.55]) { const d = tuck ? -1 : 1; line([[fx, fy], [fx + Math.cos(a) * 0.06 * d, fy + Math.sin(a) * 0.03 - (tuck ? 0 : 0.002)]], 0.018, "#e8902a"); } }
    // tail
    g.beginPath(); g.moveTo(-0.2, 0.06); g.quadraticCurveTo(-0.38, 0.12, -0.36, 0.26); g.quadraticCurveTo(-0.3, 0.18, -0.26, 0.2); g.quadraticCurveTo(-0.33, 0.3, -0.25, 0.34); g.quadraticCurveTo(-0.2, 0.2, -0.13, 0.16); g.closePath(); fill("#f6f3ea");
    // body: a round egg
    g.beginPath(); g.ellipse(-0.02, 0.02, 0.26, 0.22, -0.08, 0, TAU); { const gr = g.createRadialGradient(-0.1, 0.1, 0.02, -0.02, 0.0, 0.3); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.65, "#f6f3ea"); gr.addColorStop(1, "#d8d2c8"); fill(gr, 0.024); }
    // her little wing (flaps)
    { g.save(); g.translate(-0.04, 0.06); g.rotate(0.2 + (flap ? Math.sin(t * 30) * 0.7 * flap + 0.4 * flap : 0) + (p.wave || 0));
      g.beginPath(); g.moveTo(0.06, 0.03); g.quadraticCurveTo(-0.1, 0.08, -0.16, -0.03); g.quadraticCurveTo(-0.04, -0.1, 0.06, 0.03); fill("#ece6da", 0.018);
      g.strokeStyle = "rgba(29,27,31,.45)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(-0.1, 0.0); g.lineTo(-0.02, 0.02); g.moveTo(-0.08, -0.04); g.lineTo(0.0, -0.015); g.stroke(); g.restore(); }
    if (sled === 4) { g.beginPath(); g.moveTo(-0.44, -0.16); g.lineTo(0.2, -0.16); g.quadraticCurveTo(0.36, -0.2, 0.42, -0.26); g.lineTo(0.42, -0.2); g.quadraticCurveTo(0.3, -0.1, 0.1, -0.08); g.lineTo(-0.44, -0.08); g.closePath(); fill("#2f6fe0", 0.02); }
    // head: big and round
    const hx = 0.16, hy = 0.27, hr = 0.2;
    g.beginPath(); g.moveTo(hx - 0.06, hy + hr * 0.92); g.arc(hx - 0.04, hy + hr + 0.025, 0.045, Math.PI, 0); g.arc(hx + 0.04, hy + hr + 0.045, 0.05, Math.PI, 0); g.arc(hx + 0.12, hy + hr + 0.015, 0.042, Math.PI * 1.05, 0.25); g.lineTo(hx + 0.08, hy + hr * 0.85); g.closePath(); fill("#ee3340", 0.018);
    g.beginPath(); g.arc(hx, hy, hr, 0, TAU); { const gr = g.createRadialGradient(hx - 0.07, hy + 0.08, 0.02, hx, hy, hr * 1.05); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.65, "#f8f6f0"); gr.addColorStop(1, "#dcd6cc"); fill(gr, 0.024); }
    // beak (open when she shouts, gasps or grins) and wattle
    const open = p.expr === "shock" || p.expr === "happy" || p.expr === "awe" || p.talk ? 0.045 + (p.talk ? Math.abs(Math.sin(t * 16)) * 0.03 : 0) : 0;
    g.beginPath(); g.moveTo(hx + 0.17, hy + 0.04); g.lineTo(hx + 0.3, hy - 0.0 + open * 0.3); g.lineTo(hx + 0.175, hy - 0.04 + open * 0.2); g.closePath(); fill("#ffb02e", 0.018);
    if (open) { g.beginPath(); g.moveTo(hx + 0.175, hy - 0.045); g.lineTo(hx + 0.27, hy - 0.06 - open); g.lineTo(hx + 0.165, hy - 0.08 - open * 0.4); g.closePath(); fill("#f09020", 0.016); }
    g.beginPath(); g.ellipse(hx + 0.17, hy - 0.11 - open * 0.5, 0.035, 0.055, 0.2, 0, TAU); fill("#ee3340", 0.016);
    // the eye: the folk's sleepy heavy lid, a dark pupil; and a pink cheek mark
    const ex = hx + 0.06, ey = hy + 0.05, E = p.expr || "neutral", lk = p.look || [0, 0];
    g.fillStyle = "rgba(255,120,150,.55)"; g.beginPath(); g.ellipse(hx + 0.07, hy - 0.06, 0.045, 0.028, 0, 0, TAU); g.fill();
    if (E === "happy") line([[ex - 0.045, ey - 0.005], [ex, ey + 0.035], [ex + 0.045, ey - 0.005]], 0.02);
    else if (E === "dazed") { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.55 + t * 8, r = 0.006 + i * 0.0018; g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); } g.lineWidth = 0.012; g.strokeStyle = INK; g.stroke(); }
    else if (E === "squint") { line([[ex - 0.045, ey + 0.012], [ex + 0.045, ey - 0.008]], 0.022); line([[ex - 0.05, ey + 0.05], [ex + 0.05, ey + 0.03]], 0.02); }
    else { const big = E === "shock" || E === "awe", ew = big ? 0.06 : 0.052, eh = big ? 0.07 : 0.05;
      g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, TAU); fill("#ffffff", 0.016);
      const pr = big ? 0.02 : 0.026; g.fillStyle = INK; g.beginPath(); g.arc(ex + 0.012 + lk[0] * 0.02, ey - 0.006 + lk[1] * 0.02, pr, 0, TAU); g.fill();
      if (E === "awe" || E === "teary") { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ex + 0.02 + lk[0] * 0.02, ey + 0.004 + lk[1] * 0.02, 0.009, 0, TAU); g.fill(); }
      if (!big) {   // the heavy lid: the top of the eye covered, its edge a thick ink line (tilted when determined)
        const tilt = E === "determined" ? -0.35 : E === "sad" || E === "teary" ? 0.3 : 0, ly = ey + (E === "determined" ? 0.004 : 0.012);
        g.save(); g.beginPath(); g.ellipse(ex, ey, ew + 0.004, eh + 0.004, 0, 0, TAU); g.clip(); g.translate(ex, ly); g.rotate(tilt); g.fillStyle = "#f2eee6"; g.fillRect(-0.1, 0, 0.2, 0.1); g.restore();
        g.save(); g.translate(ex, ly); g.rotate(tilt); line([[-ew - 0.004, 0], [ew + 0.004, 0]], 0.02); g.restore(); }
      if (E === "determined") { g.save(); g.translate(ex, ey + 0.08); g.rotate(-0.4); line([[-0.05, 0], [0.05, 0]], 0.02); g.restore(); }
      if (E === "teary") { const k = (t * 0.7) % 1; g.fillStyle = "#8ad0ff"; g.beginPath(); g.ellipse(ex + 0.03, ey - 0.06 - k * 0.1, 0.014, 0.022, 0, 0, TAU); g.fill(); g.lineWidth = 0.008; g.strokeStyle = INK; g.stroke(); } }
    // the Space Helmet: a glass bubble with a white rim
    if (p.helmet) { g.beginPath(); g.arc(hx + 0.01, hy + 0.02, hr * 1.42, 0, TAU); g.fillStyle = "rgba(190,230,255,.28)"; g.fill(); g.lineWidth = 0.02; g.strokeStyle = INK; g.stroke();
      g.save(); g.beginPath(); g.arc(hx + 0.01, hy + 0.02, hr * 1.42, 0, TAU); g.clip(); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 0.03; g.beginPath(); g.arc(hx + 0.01, hy + 0.02, hr * 1.2, 2.1, 2.7); g.stroke(); g.restore();
      g.beginPath(); g.ellipse(hx - 0.02, hy - hr * 1.2, hr * 1.05, 0.05, -0.3, 0, TAU); fill("#f4f6fa", 0.018); }
    g.restore(); g.restore();
  }

  function pose(o = {}) {
    P = { dir: 1, t: 0, expr: "neutral", sled: 1, wing: 0, rocket: 0, tank: 0, fire: 0, flap: 0, tuck: 0, run: 0, look: [0, 0], ...o };
    if (o.pos) group.position.copy(o.pos);
    group.visible = o.visible ?? true; draw(P); tex.needsUpdate = true;
    card.rotation.order = "YXZ"; card.rotation.z = o.roll || 0; card.scale.setScalar(o.size || 1);
    blob.visible = o.ground !== undefined && o.ground !== null; if (blob.visible) { blob.position.set(0, o.ground - group.position.y + 0.02, 0); const k = clamp(1 - (group.position.y - o.ground) / 3); blob.material.opacity = k; blob.scale.set(1.3 * (o.size || 1), 0.6 * (o.size || 1), 1); }
    return group;
  }
  function face(cam) { const dx = cam.position.x - group.position.x, dz = cam.position.z - group.position.z; card.rotation.y = Math.atan2(dx, dz); }
  return { group, card, pose, face, canvas: c };
}
