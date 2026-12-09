// ROOM NINE. Lights Out Motel, in the clean toon look of FINAL LAP: the night clerk's window at the Pinewood Motel on
// Route 9, in a storm. Cold open on night five: the last guest has passed every check, Teddy's hand hovers between KEY and
// SHUTTER; freeze; rewind to night one. Teddy (nineteen, first night) learns the game's checks one night at a time: the
// guest book (a name that isn't there: shutter, and the thing behind it bangs on the metal), the ID and the hand that
// passes it (one, two, three, four, five... six), the lamp (real people cast a shadow: she didn't), asking the room and
// watching the eyes (real people blink: this one never does, and Teddy, reading the book, gives it a key). Later its room
// calls the desk in a voice that isn't right: one breaker a night, cut the power, and something howls in room 6. Night
// five: book, ID, fingers, shadow, all good; but the smile stays too long; Teddy reaches for the key, sees the TV bulletin
// (a man in a yellow raincoat: not a person), and pulls the shutter just in time. Sunrise. And the twist: nobody has ever
// met the manager. On night ten, he comes to the window.
import * as THREE from "three";
import { createPinewood, celShadeSkip } from "../../sets/pinewood.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#1d1b1f", HEAD = "#f6f4ef";

// ------------------------------------------------------------------ the cast (the round-headed folk, FINAL LAP's big style)
const BIG = { shadeHead: true };
const TEDDY = { ...BIG, h: 1.14, headR: 0.29, bw: 0.46, bh: 0.44, top: "#ff6a3d", bottom: "#2a3a5a", split: 0.3, pattern: "buttons", patC: "#fff2dc", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "curly", hairC: "#6a3a22", freckles: true, brows: "#3a2016" };
const HANK = { ...BIG, h: 1.26, headR: 0.29, bw: 0.52, bh: 0.52, top: "#c8323a", bottom: "#3a3a4a", split: 0.3, pattern: "plaid", patC: "#f4f0e6", belt: "#2a2020", hat: "cap", hatC: "#3a6ab8", band: "#24304a", hair: "tuft", hairC: "#2a2222", brows: "#2a2222" };
const NURSE = { ...BIG, h: 1.18, headR: 0.29, bw: 0.48, bh: 0.5, top: "#2ac8c8", bottom: "#2ac8c8", split: 0, pattern: "scrubs", patC: "#f4f0e6", hat: "none", hair: "bun", hairC: "#2a2222", brows: "#2a2222" };
const HOOD = { ...BIG, h: 1.16, headR: 0.29, bw: 0.48, bh: 0.5, top: "#a05aff", bottom: "#2a3a5a", split: 0.3, pattern: "hoodie", patC: "#f4f0e6", hat: "none", hair: "long", hairC: "#c8a050", brows: "#6a4a2a" };
const HIKER = { ...BIG, h: 1.24, headR: 0.29, bw: 0.52, bh: 0.54, top: "#5a8a3a", bottom: "#4a4038", split: 0.3, pattern: "buttons", patC: "#e8dcc0", hat: "headband", hatC: "#ff8a3a", band: "#8a2a2e", hair: "bangs", hairC: "#5a3a22", brows: "#3a2a22" };
const RAIN = { ...BIG, h: 1.28, headR: 0.29, bw: 0.54, bh: 0.56, top: "#ffd23f", bottom: "#2a3a5a", split: 0.22, pattern: "buttons", patC: "#c8941a", belt: "#c8941a", hat: "none", hair: "spiky", hairC: "#2a2222", brows: "#1a1414" };
const GRAN = { ...BIG, h: 1.16, headR: 0.29, bw: 0.5, bh: 0.5, top: "#ff8ab8", bottom: "#5a4a8a", split: 0.3, pattern: "cardigan", patC: "#fff2dc", hat: "none", hair: "curly", hairC: "#d8d4e4", brows: "#8a8494" };
const HASKELL = { ...BIG, h: 1.42, headR: 0.29, bw: 0.5, bh: 0.62, top: "#1d1b2a", bottom: "#1d1b2a", split: 0, pattern: "tie", patC: "#7a1f2c", shirt: "#f2f0ea", hat: "bowler", hatC: "#1d1b2a", band: "#7a1f2c", hair: "sides", hairC: "#e8e4dc", brows: "#d8d4cc", mustache: "#e8e4dc" };

export async function makeShots(renderer, tl) {
  const G = createPinewood();
  celShade(G, { skip: celShadeSkip.get(G.scene) });
  const kit = makeKit(tl, { G }), { use, wordAt, mk, head } = kit; window.__rn = G;
  const P = (c, o) => kit.P(c, { sweat: 0, ...o });
  const teddy = mk(TEDDY, { res: 1.6 }), teddyHi = mk(TEDDY, { res: 3.2 });
  const hank = mk(HANK, { res: 2.4 }), nurse = mk(NURSE, { res: 2.4 }), hood = mk(HOOD, { res: 2.6 }), hiker = mk(HIKER, { res: 2.6 }), rain = mk(RAIN, { res: 2.6 }), haskell = mk(HASKELL, { res: 2.6 }), gran = mk(GRAN, { res: 2.4 });
  const figure = mk({ ...HANK, top: "#141226", bottom: "#141226", hatC: "#141226", hairC: "#141226" }, { res: 0.8, shadow: false });

  // ------------------------------------------------------------------ positions
  const TOP = G.TOP, GP = V(0, 0.08, 0.5), TP = V(-0.16, 0, -1.12), SIT = 0.5; G.stool.position.x = TP.x;
  const ghead = (c, p = GP) => p.clone().add(V(0, c.spec.h - c.spec.headR * 1.1 - 0.02, 0));
  const thead = () => TP.clone().add(V(0, SIT - 0.02 + TEDDY.bh + TEDDY.headR * 0.62, 0));
  const tint = { out: "#d8d6f4", lamp: "#fff0dc", in: "#ffffff" };

  // ------------------------------------------------------------------ painting over a folk's face after it is drawn (the wrongness)
  // eyes: "stare" (wide, tiny pupils, never a lid) or "void" (black, a pinprick of light); mouth: "held" (a smile too wide,
  // a clean closed row of teeth) or "maw" (the jaw dropping open past the chin); stretch: the head pulling long
  let paints = [];
  const face = (c, o) => paints.push([c, o]);
  function paintFace(c, o) {
    const S = c.spec, cvs = c.canvas, g = cvs.getContext("2d"), PPM = cvs.width / 1.3, u = S.headR, k = clamp(o.k ?? 1), st = clamp(o.stretch ?? 0);
    const hipY = (o.sit || (S.h - u * 1.72 - S.bh)) + (o.bounce || 0), hy = hipY - 0.02 + S.bh + u * 0.62;
    g.save(); g.setTransform(PPM * (o.dir ?? 1), 0, 0, -PPM, cvs.width / 2, cvs.height - 0.1 * PPM); g.translate(0, hy); g.rotate(-(o.tilt || 0)); g.lineCap = "round"; g.lineJoin = "round";
    const lw = 0.0115, jawY = -u * (1.0 + 1.9 * st);
    const headFill = () => { const hg = g.createRadialGradient(-u * 0.35, u * 0.4, u * 0.1, 0, 0, u * 1.05); hg.addColorStop(0, "#ffffff"); hg.addColorStop(0.6, HEAD); hg.addColorStop(1, "#dcd8d0"); return hg; };
    const jaw = () => { g.beginPath(); g.moveTo(-u * 0.97, u * 0.05); g.bezierCurveTo(-u * 1.02, jawY * 0.55, -u * 0.6, jawY, 0, jawY); g.bezierCurveTo(u * 0.6, jawY, u * 1.02, jawY * 0.55, u * 0.97, u * 0.05); g.closePath(); };
    if (st > 0) { jaw(); g.fillStyle = headFill(); g.fill(); g.lineWidth = lw * 1.05; g.strokeStyle = INK; g.stroke(); }
    // wipe the face (below the hair line) clean, keep the soft shading of the head
    g.save(); g.beginPath(); g.arc(0, 0, u * 0.965, 0, TAU); if (st > 0) { const jy = jawY * 0.985; g.moveTo(-u * 0.95, u * 0.05); g.bezierCurveTo(-u * 0.99, jy * 0.55, -u * 0.58, jy, 0, jy); g.bezierCurveTo(u * 0.58, jy, u * 0.99, jy * 0.55, u * 0.95, u * 0.05); g.closePath(); } g.clip("nonzero");
    g.beginPath(); g.rect(-u * 1.2, jawY - u, u * 2.4, u * 1.0 - jawY + u * (o.top ?? 0.22)); g.clip(); g.fillStyle = headFill(); g.fillRect(-u * 1.2, jawY - u, u * 2.4, u * 3);
    g.fillStyle = "rgba(150,138,140,0.30)"; g.beginPath(); g.arc(0, 0, u * 1.2, 0, TAU); g.arc(-u * 0.2, u * 0.17, u * 1.05, 0, TAU, true); g.fill("evenodd");
    if (o.flush) { g.fillStyle = `rgba(120,150,200,${0.25 * o.flush})`; g.fillRect(-u * 1.2, jawY - u, u * 2.4, u * 3); }
    g.restore();
    const ex = u * 0.36, ey = u * 0.04 + (o.eyeUp || 0) * u;
    if (o.eyes === "stare") { for (const sd of [-1, 1]) { const x = sd * ex; g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, ey, u * 0.17, u * 0.19, 0, 0, TAU); g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(x + (o.look?.[0] || 0) * u * 0.06, ey + (o.look?.[1] || 0) * u * 0.05, u * (o.pupil ?? 0.045), 0, TAU); g.fill();
        g.lineWidth = lw * 0.6; g.globalAlpha = 0.5; g.beginPath(); g.arc(x, ey - u * 0.02, u * 0.2, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); g.globalAlpha = 1; } }
    if (o.eyes === "void") { for (const sd of [-1, 1]) { const x = sd * ex * (1 + 0.1 * k); g.fillStyle = "#08060c"; g.beginPath(); g.ellipse(x, ey, u * (0.12 + 0.07 * k), u * (0.14 + 0.1 * k), sd * 0.25, 0, TAU); g.fill();
        g.shadowColor = "#ffcf6a"; g.shadowBlur = 30; g.fillStyle = "#fff2c0"; g.beginPath(); g.arc(x, ey - u * 0.02, u * 0.035, 0, TAU); g.fill(); g.shadowBlur = 0; } }
    if (o.eyes === "shine") { for (const sd of [-1, 1]) { const x = sd * ex; g.shadowColor = "#b8ffd8"; g.shadowBlur = 40; g.fillStyle = "#e8fff0"; g.beginPath(); g.ellipse(x, ey, u * 0.1, u * 0.12, 0, 0, TAU); g.fill(); g.shadowBlur = 0; g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
    // brows: flat, too still
    if (o.brows !== false) { g.strokeStyle = S.brows || INK; g.lineWidth = lw * 1.2; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * u * 0.2, ey + u * 0.26 + (o.browUp || 0) * u); g.lineTo(sd * u * 0.52, ey + u * 0.28 + (o.browUp || 0) * u); g.stroke(); } }
    // cheek marks
    g.lineWidth = lw; g.strokeStyle = INK; g.globalAlpha = 0.85; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * u * 0.62, -u * 0.2, u * 0.11, sd < 0 ? Math.PI * 0.7 : -Math.PI * 0.3, sd < 0 ? Math.PI * 1.3 : Math.PI * 0.3); g.stroke(); } g.globalAlpha = 1;
    if (S.mustache && o.mouth !== "maw") { g.fillStyle = S.mustache; g.strokeStyle = INK; g.lineWidth = lw * 0.8; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * u * 0.13, -u * 0.27, u * 0.15, u * 0.065, sd * -0.25, 0, TAU); g.fill(); g.stroke(); } }
    const my = -u * 0.42;
    if (o.mouth === "held") {   // the corners pulled up and out, far too wide; a clean closed row of teeth
      const w = u * (0.3 + 0.32 * k), up = u * (0.06 + 0.1 * k), d = u * (0.07 + 0.09 * k);
      const path = () => { g.beginPath(); g.moveTo(-w, my + up); g.quadraticCurveTo(0, my - d * 0.2, w, my + up); g.quadraticCurveTo(w * 0.6, my - d * 1.6, 0, my - d * 1.7); g.quadraticCurveTo(-w * 0.6, my - d * 1.6, -w, my + up); g.closePath(); };
      path(); g.fillStyle = "#ffffff"; g.fill(); g.save(); g.clip(); g.strokeStyle = "rgba(29,27,31,.55)"; g.lineWidth = lw * 0.55; const n = Math.round(6 + 6 * k);
      for (let i = 1; i < n; i++) { const x = -w + (2 * w * i) / n; g.beginPath(); g.moveTo(x, my + up + u * 0.1); g.lineTo(x, my - d * 1.8); g.stroke(); } g.beginPath(); g.moveTo(-w, my - d * 0.7); g.quadraticCurveTo(0, my - d * 1.15, w, my - d * 0.7); g.stroke(); g.restore();
      path(); g.lineWidth = lw * 1.1; g.strokeStyle = INK; g.stroke();
      for (const sd of [-1, 1]) { g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(sd * w * 0.98, my + up + u * 0.02); g.quadraticCurveTo(sd * (w + u * 0.08), my + up + u * 0.08, sd * (w + u * 0.05), my + up + u * 0.15); g.stroke(); } }
    if (o.mouth === "maw") {   // the jaw drops open: dark red-black, two rows of teeth
      const top = my + u * 0.12, bot = jawY + u * 0.28, w = u * (0.45 + 0.3 * k);
      const path = () => { g.beginPath(); g.moveTo(-w, top); g.quadraticCurveTo(0, top + u * 0.12, w, top); g.bezierCurveTo(w * 1.05, (top + bot) / 2, w * 0.6, bot, 0, bot); g.bezierCurveTo(-w * 0.6, bot, -w * 1.05, (top + bot) / 2, -w, top); g.closePath(); };
      path(); g.fillStyle = "#3a0a1a"; g.fill(); g.save(); g.clip(); g.fillStyle = "#6a1028"; g.beginPath(); g.ellipse(0, bot + u * 0.12, w * 0.6, u * 0.3, 0, 0, TAU); g.fill();
      g.fillStyle = "#fff8ec"; g.strokeStyle = INK; g.lineWidth = lw * 0.6; const n = 9;
      for (let i = 0; i < n; i++) { const x0 = -w + (2 * w * i) / n, x1 = x0 + (2 * w) / n, xm = (x0 + x1) / 2; const ty = top + u * 0.1 * (1 - Math.pow((xm / w), 2)); g.beginPath(); g.moveTo(x0, ty + u * 0.02); g.lineTo(xm, ty - u * 0.2); g.lineTo(x1, ty + u * 0.02); g.closePath(); g.fill(); g.stroke();
        const by = bot + u * 0.25 * (1 - Math.pow(xm / w, 2)) * 0; if (i % 1 === 0) { const yy = bot - (bot - top) * 0.0 + u * 0.02 + Math.pow(Math.abs(xm / w), 2) * (top - bot) * 0.55; g.beginPath(); g.moveTo(x0, yy - u * 0.02); g.lineTo(xm, yy + u * 0.18); g.lineTo(x1, yy - u * 0.02); g.closePath(); g.fill(); g.stroke(); } }
      g.restore(); path(); g.lineWidth = lw * 1.2; g.strokeStyle = INK; g.stroke(); }
    if (o.mouth === "flat") { g.lineWidth = lw * 1.1; g.strokeStyle = INK; g.beginPath(); g.moveTo(-u * 0.12, my); g.lineTo(u * 0.12, my); g.stroke(); }
    g.restore(); c.card.material.map.needsUpdate = true;
  }

  // ------------------------------------------------------------------ the hand that passes the ID (drawn flat on the counter): n fingers, the last one curled
  const handC = document.createElement("canvas"); handC.width = 600; handC.height = 840; const handT = new THREE.CanvasTexture(handC); handT.colorSpace = THREE.SRGBColorSpace; handT.anisotropy = 8;
  const handM = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshBasicMaterial({ map: handT, transparent: true, alphaTest: 0.05, depthWrite: false })); handM.rotation.x = -Math.PI / 2; handM.renderOrder = 5; G.scene.add(handM); handM.visible = false;
  let tips = [];
  function drawHand(six = 0, twitch = 0, t = 0) {
    const g = handC.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600, 840); g.lineCap = "round"; g.lineJoin = "round";
    // the sleeve (teal scrubs) coming in from the bottom (out through the slot)
    g.fillStyle = "#2ac8c8"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.moveTo(205, 870); g.lineTo(220, 690); g.quadraticCurveTo(300, 668, 380, 690); g.lineTo(395, 870); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#1fa8a8"; g.fillRect(222, 690, 156, 22);
    const cx = 300, cy = 560, tw = (i) => Math.sin(t * 30 + i * 1.7) * 0.035 * twitch;
    const finger = (a, L, w) => { const bx = cx + Math.sin(a) * 62, by = cy - Math.cos(a) * 62, tx = bx + Math.sin(a) * L, ty = by - Math.cos(a) * L;
      g.strokeStyle = INK; g.lineWidth = w + 14; g.beginPath(); g.moveTo(bx, by); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = HEAD; g.lineWidth = w; g.stroke();
      g.strokeStyle = "rgba(29,27,31,.35)"; g.lineWidth = 4; for (const f of [0.45, 0.72]) { const mx = bx + Math.sin(a) * L * f, my = by - Math.cos(a) * L * f; g.beginPath(); g.moveTo(mx - Math.cos(a) * w * 0.28, my - Math.sin(a) * w * 0.28); g.lineTo(mx + Math.cos(a) * w * 0.28, my + Math.sin(a) * w * 0.28); g.stroke(); }
      g.fillStyle = "#ece4dc"; g.strokeStyle = "rgba(29,27,31,.5)"; g.lineWidth = 3; g.beginPath(); g.ellipse(tx - Math.sin(a) * w * 0.18, ty + Math.cos(a) * w * 0.18, w * 0.3, w * 0.24, a, 0, TAU); g.fill(); g.stroke(); return [tx, ty]; };
    const order = [finger(-1.2 + tw(9), 120, 54)];   // the thumb, out to the side
    const A = [-0.46, -0.16, 0.14, 0.44], Ls = [205, 235, 222, 196];
    for (let i = 0; i < 4; i++) order.push(finger(A[i] + tw(i), Ls[i], 48));
    const e = eo(six), aL = 0.78 + 0.16 * e;   // the little finger is pushed out as the sixth unfolds between it and the ring finger
    if (six > 0.01) order.push(finger(0.61 + tw(7), 40 + 150 * e, 30 + 14 * e));
    order.push(finger(aL + tw(5), 160, 44));
    g.fillStyle = HEAD; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.ellipse(cx, cy + 14, 104, 100, 0, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = "rgba(29,27,31,.28)"; g.lineWidth = 5; g.beginPath(); g.arc(cx - 26, cy + 36, 56, -0.6, 0.9); g.stroke();
    tips = order; handT.needsUpdate = true; return order;
  }
  const handAt = (p) => { handM.position.copy(p); handM.visible = true; };
  const tipWorld = (i) => { const [px, py] = tips[i]; return handM.position.clone().add(V((px / 600 - 0.5) * 0.3, 0.01, (py / 840 - 0.5) * 0.42)); };

  // ------------------------------------------------------------------ the ID card and the TV screen
  function drawID(name, photo) {
    const g = G.idC.getContext("2d"), w = 512, h = 320; g.setTransform(1, 0, 0, 1, 0, 0);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#eef4f6"); gr.addColorStop(1, "#c2d2de"); g.fillStyle = gr; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill();
    g.fillStyle = "#23457a"; g.beginPath(); g.roundRect(0, 0, w, 64, [26, 26, 0, 0]); g.fill(); g.fillStyle = "#fff"; g.font = "400 34px 'Luckiest Guy', sans-serif"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText("ROUTE 9 STATE", 22, 36); g.textAlign = "right"; g.font = "900 18px Nunito, sans-serif"; g.fillText("DRIVER LICENSE", w - 20, 36);
    g.fillStyle = "#9fb3c2"; g.fillRect(320, 82, 168, 210); photo(g, 404, 190); g.strokeStyle = "#6a7a88"; g.lineWidth = 3; g.strokeRect(320, 82, 168, 210);
    g.fillStyle = "#16243a"; g.textAlign = "left"; g.font = "900 30px 'Courier New', monospace"; g.fillText(name.toUpperCase(), 24, 104); g.font = "800 22px 'Courier New', monospace"; ["DOB  04/17/1988", "EYES BROWN", "HAIR BLACK", "NO.  482915"].forEach((t, i) => g.fillText(t, 24, 150 + i * 34));
    g.strokeStyle = "#2a3a6a"; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 290); for (let i = 0; i < 9; i++) g.quadraticCurveTo(40 + i * 22, 268 + (i % 2) * 34, 50 + i * 22, 288); g.stroke();
    G.idT.needsUpdate = true; }
  const mini = (spec) => (g, x, y) => { const r = 54; g.save(); g.translate(x, y); g.fillStyle = spec.top; g.beginPath(); g.ellipse(0, 108, 76, 60, 0, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
    if (spec.hair === "bun") { g.fillStyle = spec.hairC; g.beginPath(); g.arc(0, -r - 8, 20, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = HEAD; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke(); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = spec.hairC; g.beginPath(); g.ellipse(0, -r * 0.9, r * 1.2, r * 0.55, 0, 0, TAU); g.fill();
    if (spec.hair === "spiky") for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-r + i * r * 0.5, -r * 0.4); g.lineTo(-r + i * r * 0.5 + r * 0.25, -r * 0.05); g.lineTo(-r + i * r * 0.5 + r * 0.5, -r * 0.4); g.fill(); }
    g.restore(); g.fillStyle = INK; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * r * 0.36, r * 0.05, 5, 0, TAU); g.fill(); } g.lineWidth = 4; g.beginPath(); g.arc(0, r * 0.3, 9, 0.2, Math.PI - 0.2); g.stroke(); g.restore(); };
  // the TV: NEWS 9, a red bar, a ticker; on night five the bulletin and his picture
  function drawTV(mode, t, k = 1) {
    const g = G.tvC.getContext("2d"), w = 640, h = 480; g.setTransform(1, 0, 0, 1, 0, 0);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a5aa8"); gr.addColorStop(1, "#0c1a48"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; g.font = "900 30px Nunito, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("NEWS 9", 24, 34); g.fillStyle = "#ff3a4a"; g.beginPath(); g.arc(150, 34, 9, 0, TAU); g.fill();
    const bul = mode === "bulletin", title = bul ? "BULLETIN" : "STORM WARNING", tick = bul ? "Police ask Route 9 motels not to open the window to a man in a yellow raincoat. It knows the names in your guest book. It is not a person.   " : "Route 9 flooding through Friday.   ";
    if (bul) { g.fillStyle = "#3a0a14"; g.fillRect(330, 70, 270, 250); mini(RAIN)(g, 465, 200); g.fillStyle = "rgba(160,0,20,.25)"; g.fillRect(330, 70, 270, 250); g.strokeStyle = "#ff3a4a"; g.lineWidth = 6; g.strokeRect(330, 70, 270, 250);
      g.fillStyle = "#fff"; g.font = "400 44px 'Luckiest Guy', sans-serif"; g.fillText("DO NOT", 30, 140); g.fillText("OPEN THE", 30, 192); g.fillText("WINDOW", 30, 244); }
    else { g.fillStyle = "#081436"; g.beginPath(); g.arc(200, 210, 60, 0, TAU); g.fill(); g.beginPath(); g.ellipse(200, 330, 120, 80, 0, Math.PI, 0); g.fill(); for (let i = 0; i < 30; i++) { g.strokeStyle = "rgba(180,200,255,.35)"; g.lineWidth = 3; const x = (i * 53 + t * 300) % w, y = (i * 97 + t * 900) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 24); g.stroke(); } }
    g.fillStyle = "#d81e2e"; g.fillRect(0, 352, w, 56); g.fillStyle = "#fff"; g.font = "900 34px Nunito, sans-serif"; g.fillText(title, 20, 381);
    g.fillStyle = "#05070c"; g.fillRect(0, 408, w, 72); g.fillStyle = "#ffe9a0"; g.font = "800 30px Nunito, sans-serif"; const tw = g.measureText(tick).width, off = (t * 150) % tw; g.fillText(tick + tick, w - 40 - off - (bul ? 120 : 0), 444);
    g.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
    if (k < 1) { for (let i = 0; i < 500; i++) { g.fillStyle = hsh(i, t * 7) > 0.5 ? "#ddd" : "#111"; g.fillRect(hsh(i, 1, t) * w, hsh(i, 2, t) * h, 6, 4); } }
    G.tvT.needsUpdate = true; }

  // ------------------------------------------------------------------ the frame: overlay helpers (FINAL LAP's banners and labels)
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const ink2 = (text, x, y, px, col, k, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; kit.ink(g, text, x, y, px * (0.6 + 0.4 * eo(k * 3)), col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const black = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#06040c"; g.fillRect(0, 0, W, H); g.restore(); });
  const bubble = (p, text, k, col = "#ffffff", dy = -150, dx = 0, me = false) => k > 0 && kit.draw((g) => { const [x0, y0] = Array.isArray(p) ? p : kit.toScreen(p), n = Math.max(1, Math.floor(text.length * clamp(k * 2.2))), s = text.slice(0, n);
    g.save(); g.font = "900 46px Nunito, sans-serif"; const tw = Math.max(g.measureText(text).width, 120), bw = tw + 64, bh = 88, x = clamp(x0 + dx - bw / 2, 40, W - 40 - bw), y = y0 + dy - bh;
    g.globalAlpha = clamp(k * 5); g.fillStyle = me ? "#14302c" : "#ffffff"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(x, y, bw, bh, 30); g.fill(); g.stroke();
    const tx = clamp(x0 + dx, x + 40, x + bw - 40); g.beginPath(); g.moveTo(tx - 20, y + bh - 4); g.lineTo(tx, y + bh + 30); g.lineTo(tx + 20, y + bh - 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = me ? "#14302c" : "#ffffff"; g.fillRect(tx - 16, y + bh - 10, 32, 10);
    g.fillStyle = me ? "#9ff8e0" : col; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(s, x + 32, y + bh / 2 + 2); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // a game-style checklist (the HOUSE RULES board's lines), each row ticking on its word
  const checklist = (rows, a, y0 = 300) => a > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(a * 4); const x0 = 120, w = W - 240, rh = 104;
    g.fillStyle = "rgba(12,10,26,.82)"; g.beginPath(); g.roundRect(x0, y0, w, 40 + rows.length * rh, 36); g.fill(); g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 4; g.stroke();
    rows.forEach(([txt, k, col], i) => { const y = y0 + 40 + i * rh + rh / 2 - 14; const on = k > 0; g.font = "400 58px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = on ? "#ffffff" : "rgba(255,255,255,.35)"; g.fillText(txt, x0 + 50, y);
      if (on) { const s = 0.5 + 0.5 * eo(k * 3); g.save(); g.translate(x0 + w - 90, y); g.scale(s, s); g.lineWidth = 22; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#141018"; g.beginPath(); g.moveTo(-30, 0); g.lineTo(-8, 24); g.lineTo(34, -28); g.stroke(); g.lineWidth = 12; g.strokeStyle = col || "#3dff7a"; g.stroke(); g.restore(); } }); g.restore(); });
  const stamp = (text, x, y, k, col = "#ff3a4a", rot = -0.12, px = 110) => k > 0 && kit.draw((g) => { const s = k < 0.12 ? 1.8 - 0.8 * (k / 0.12) : 1; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.globalAlpha = clamp(k * 8);
    g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; const tw = g.measureText(text).width; g.lineWidth = 14; g.strokeStyle = col; g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.roundRect(-tw / 2 - 40, -px * 0.75, tw + 80, px * 1.5, 24); g.fill(); g.stroke();
    g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 6); g.restore(); });
  const callCard = (room, quote, k, lt) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k * 4); const x = 70, y = 360, w = W - 140, h = 520; g.fillStyle = "rgba(14,10,24,.9)"; g.beginPath(); g.roundRect(x, y, w, h, 40); g.fill(); g.strokeStyle = "#ff5a6a"; g.lineWidth = 6; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ff6a6a"; g.font = "400 66px 'Luckiest Guy', sans-serif"; g.fillText(`ROOM ${room} IS CALLING`, W / 2, y + 90); g.fillText("THE DESK", W / 2, y + 160);
    g.fillStyle = "#ffd8d8"; g.font = "italic 800 52px Nunito, sans-serif"; const n = Math.floor(quote.length * clamp(lt * 1.6)); const words = quote.slice(0, n).split("|"); words.forEach((l, i) => g.fillText(l, W / 2, y + 280 + i * 70)); g.restore(); });
  const sigil = (p, lt, k) => k > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); g.globalAlpha = clamp(k); g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.lineCap = "round"; for (let i = 0; i < 3; i++) { const r = 60 + i * 34 + ((lt * 120) % 34); g.globalAlpha = clamp(k) * (1 - i * 0.3); g.beginPath(); g.arc(x, y, r, -2.4, -0.7); g.stroke(); } g.restore(); });

  // ------------------------------------------------------------------ cameras
  const aimC = (cam, pos, look, fov) => aim(cam, pos, look, fov);
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#d8d0ff"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });

  // ------------------------------------------------------------------ people in place
  const teddyAt = (o = {}) => P(o.c || teddy, { pos: TP, sit: SIT, dir: 1, expr: "worried", armA: [0.5, 0.6], armB: [0.5, 0.6], ...o });
  const guestAt = (c, o = {}) => P(c, { pos: o.pos || GP, dir: 1, expr: "neutral", armA: [0.15, 0.1], armB: [0.15, 0.1], tint: tint.out, ...o });
  // the lamp: on, and the folk cards cast toward it (the guest's shadow lands on the brick pillar behind them)
  const lampOn = (k, gp = GP) => { G.setLamp(k); if (k > 0) G.sunDir.copy(G.LAMP).sub(gp).setY(0.25).normalize(); };
  const nightN = (n) => { G.setNeon({ motel: 1, vac: 1, no: n >= 5 ? 1 : 0 }); G.setRooms((r) => (r <= n + 2 && r !== 4 ? 1 : 0)); G.setKeyLights((r) => (r <= n + 2 && r !== 4 ? 1 : 0)); G.drawBook(`NIGHT ${n}`, BOOK[n] || []); };
  const BOOK = { 1: [["Ruth Moss", 2], ["Dale Pike", 3], ["Iris Vance", 5], ["Earl Banks", 7]], 2: [["Mara Crane", 1], ["Gus Reyes", 5], ["June Ashby", 6], ["Roy Fenn", 8]], 4: [["Neil Sato", 2], ["Opal Greer", 3], ["Leon Hollow", 6], ["Faye Kowal", 8]], 5: [["Bea Lund", 1], ["Walt Mercer", 3], ["Abe Quill", 5], ["Lena Dunn", 7]] };
  // a lightning strike at film-local time a (a flash that decays)
  const strike = (lt, a, seed = 1, bx0 = -4) => { const d = lt - a; const k = d < 0 ? 0 : d < 0.06 ? 1 : d < 0.12 ? 0.4 : d < 0.18 ? 0.85 : Math.exp(-(d - 0.18) * 7) * 0.85; G.setFlash(k, seed, bx0); return k; };

  const FX = { grain: 0, vignette: 0.24 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const dofTo = (v, a = 0.0008, m = 0.008) => kit.dofTo(v, a, m);

  // the standard over-the-shoulder: from behind Teddy (on his left), across the desk to the guest at the glass
  const ots = (k, o = {}) => aimC(use(G), V(lerp(0.5, 0.42, k), lerp(1.34, 1.3, k), lerp(-2.15, -1.85, k)), V(o.lx ?? 0.02, o.ly ?? 1.06, 0.4), o.fov ?? 42);
  // through the window from outside, onto Teddy at the desk (the raindrops on the glass in front)
  const thru = (k, d = 1.45, o = {}) => { const hp = thead(); aimC(use(G), V(hp.x + (o.x ?? 0.22), hp.y + (o.y ?? 0.04), hp.z + lerp(d, d - 0.25, k)), hp.clone().add(V(0, o.ly ?? -0.1, 0)), o.fov ?? 40); return hp; };
  const LP = () => G.book.localToWorld(V(0.155, 0.03, 0));   // the guest book's left page (the names)
  const pageCam = (k) => { const lp = LP(); aimC(use(G), lp.clone().add(V(0.0, lerp(0.74, 0.66, k), lerp(-0.3, -0.26, k))), lp.clone().add(V(0, 0, 0.01)), 40); return lp; };

  // the lamp's pool of light on the bricks behind the guest, and (for a real person) their shadow in it
  const shD = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), new THREE.MeshBasicMaterial({ color: 0x2a1030, transparent: true, opacity: 0.55, depthWrite: false })); shD.rotation.y = Math.PI; shD.renderOrder = 3; G.scene.add(shD); shD.visible = false;
  const poolC = document.createElement("canvas"); poolC.width = poolC.height = 256; { const g = poolC.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,214,140,.55)"); gr.addColorStop(0.55, "rgba(255,190,110,.25)"); gr.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const poolT = new THREE.CanvasTexture(poolC); poolT.colorSpace = THREE.SRGBColorSpace;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.y = Math.PI; pool.position.set(-1.15, 1.05, 1.54); pool.renderOrder = 2; G.scene.add(pool); pool.visible = false;
  const wallShadow = (c, on) => { pool.visible = true; if (!on) return; const s = 1.32; if (shD.material.map !== c.card.material.map) { shD.material.map = c.card.material.map; shD.material.needsUpdate = true; }
    shD.scale.set(s, s, 1); shD.position.set(-1.15, 0.08 - 0.1 * s + 1.15 * s, 1.545); shD.visible = true; };
  // the shadow view: from inside, past the lamp, onto the guest and the lit bricks behind and to the left of them
  const shadowCam = (k) => aimC(use(G), V(lerp(1.0, 0.9, k), lerp(1.32, 1.3, k), lerp(-1.95, -1.7, k)), V(lerp(-0.4, -0.5, k), 1.0, 1.1), 50);

  const SH = {
    // 1-2. Night five. Last guest. Everything checks out. / Key... or shutter? (over Teddy's shoulder: the man in the yellow
    // raincoat smiling at the glass; Teddy's hand between the two buttons; freeze, lightning, labels)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") + 0.05; nightN(5); lampOn(1); drawTV("bulletin", Math.min(lt, fz));
      const l = Math.max(0, lt - fz), k = ease(clamp(Math.min(lt, fz) / fz)), ev = wordAt(sh, "h1", /^everything/i, 0.7);
      if (lt < fz) { ots(k, { ly: 1.02 }); hand(cam, 0.008, lt); }
      else { const kk = ease(clamp(l / (D - fz))); aimC(cam, V(lerp(0.95, 0.9, kk), lerp(1.55, 1.5, kk), lerp(-1.8, -1.68, kk)), V(0.3, 0.7, 0.0), 46); }
      const reach = sm(0.3, fz, Math.min(lt, fz));
      teddyAt({ c: teddyHi, back: true, armA: [lerp(0.5, 1.2, reach), lerp(0.6, 0.2, reach)], t: Math.min(lt, fz) });
      guestAt(rain, { tint: tint.lamp, t: Math.min(lt, fz) }); face(rain, { eyes: "stare", mouth: "held", k: 0.4 + 0.3 * reach, look: [0, -0.2] });
      if (lt < fz) checklist([["BOOK", lt - ev], ["ID", lt - ev - 0.12], ["FINGERS", lt - ev - 0.24], ["SHADOW", lt - ev - 0.36]], (lt - ev + 0.15) * (1 - clamp((lt - fz + 0.3) / 0.2)), 200);
      strike(lt, fz - 0.02, 3, 6);
      if (lt > fz) { flash(0.55 * (1 - l / 0.25)); label(V(0.28, TOP + 0.16, -0.66), "KEY?", (l - 0.15) / 0.4, "#3dff7a", 100, 0, -70, 0.05); label(V(0.56, TOP + 0.16, -0.66), "SHUTTER?", (l - 0.35) / 0.4, "#ff4a5a", 100, 0, -70, -0.05);
        label(ghead(rain).add(V(0, -0.5, 0)), "LAST GUEST", (l - 0.6) / 0.4, "#ffd23f", 80); }
      return R0({ capY: lt > fz ? H * 0.9 : H * 0.84, post: lt > fz ? dofTo(V(0.4, TOP, -0.66)) : {} });
    },

    // 3. Rewind to night one. (the motel from high over the lot, the rain falling up, lightning backwards)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); nightN(1); G.tick(10 - lt * 6);
      aimC(cam, V(lerp(-7, -4, k), lerp(10, 7, k), lerp(16, 12, k)), V(0.5, 0.8, 1.5), 46); strike(D - lt, 0.4, 7, 2);
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 230, 96, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      ink2("NIGHT 1", W / 2, H * 0.8, 130, "#ffd23f", (lt - D * 0.45) / 0.3);
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.6 });
    },

    // 4. Lights Out Motel. The night desk on Route 9. Not every guest is human. (the neon sign in the rain, down to the
    // office window; on "human", lightning: a dark figure standing out in the lot)
    motel(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); nightN(1); G.focus(V(0, 0, 4), 14);
      const hu = wordAt(sh, "s1", /^human/i, 0.85), ro = wordAt(sh, "s1", /^route/i, 0.4), ev = wordAt(sh, "s1", /^every/i, 0.65), k2 = ease(clamp(lt / (ev - 0.1)));
      aimC(cam, V(lerp(3.4, 1.5, k2), lerp(4.5, 1.45, k2), lerp(12.5, 5.6, k2)), V(lerp(3.4, 0.0, k2), lerp(4.3, 1.15, k2), lerp(5.4, 0.2, k2)), lerp(40, 42, k2));
      if (lt > ev - 0.1) { const k3 = ease(clamp((lt - ev + 0.1) / (D - ev))); aimC(cam, V(lerp(1.5, 1.25, k3), lerp(1.45, 1.4, k3), lerp(5.6, 5.0, k3)), V(lerp(0, -0.6, k3), 1.1, lerp(0.2, 0.6, k3)), 42); }
      teddyAt({ expr: "worried", look: [0.3, 0.2] });
      const f = strike(lt, hu - 0.12, 11, -6); if (f > 0.05) { P(figure, { pos: V(0.5, 0.08, 1.75), dir: 1, expr: "neutral", alpha: clamp(f * 1.4), tint: "#141226" }); const eh = V(0.5, 0.08 + figure.spec.h - figure.spec.headR * 1.1, 1.75); kit.draw((g) => { const [x, y] = kit.toScreen(eh); g.save(); g.globalAlpha = clamp(f * 2); g.shadowColor = "#ffcf6a"; g.shadowBlur = 20; g.fillStyle = "#fff2c0"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + sd * 14, y, 6, 4.5, 0, 0, TAU); g.fill(); } g.restore(); }); }
      banner("LIGHTS OUT MOTEL", "#ff4f9b", lt - 0.1, H * 0.2, 96, Math.max(1.4, ro - 0.2));
      if (lt > ro - 0.1 && lt < ev) ink2("ROUTE 9", W / 2, H * 0.27, 100, "#4ff0c8", (lt - ro) / 0.3);
      if (lt > ev - 0.1) ink2("NOT EVERY GUEST", W / 2, H * 0.1, 92, "#ffffff", (lt - ev) / 0.4); if (lt > hu - 0.1) ink2("IS HUMAN", W / 2, H * 0.165, 120, "#ff4a5a", (lt - hu) / 0.3);
      return R0({ capY: H * 0.82 });
    },

    // 5. Teddy. Nineteen. First night. (through the rainy glass: Teddy at the desk, hunched, sweating, eyes darting)
    teddy(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)); nightN(1); drawTV("storm", lt); G.setClock(0.05);
      const nn = wordAt(sh, "s2", /^nineteen/i, 0.4), fi = wordAt(sh, "s2", /^first/i, 0.7), hp = thru(k, 2.15, { fov: 38 });
      teddyAt({ c: teddyHi, expr: "worried", look: [Math.sin(lt * 3) * 0.8, 0.1], sweat: 1, armA: [0.4, 1.2], armB: [0.4, 1.2] });
      kit.sweat(hp.clone().add(V(-0.3, 0.12, 0)), lt, 1);
      ink2("TEDDY", W / 2, H * 0.09, 120, "#ff8a5a", (lt - 0.05) / 0.4);
      if (lt > nn - 0.1) ink2("AGE 19", W / 2, H * 0.155, 90, "#ffffff", (lt - nn) / 0.4, 0.03);
      banner("NIGHT 1", "#ffd23f", lt - fi, H * 0.62, 130, D - fi + 0.3);
      return R0({ post: dofTo(hp), capY: H * 0.8 });
    },

    // 6. Night one: their name must be in the guest book. (Hank at the glass: "Room under Hank Doyle." Then the book.)
    book(lt, sh) {
      const D = sh.dur, na = wordAt(sh, "s4", /^name/i, 0.35); nightN(1); drawTV("storm", lt);
      if (lt < na) { const k = ease(clamp(lt / na)); ots(k); hand(use(G), 0.005, lt);
        teddyAt({ back: true }); guestAt(hank, { expr: "smile", talk: lt > 0.2 && lt < na - 0.2 ? 1 : 0 }); bubble(ghead(hank), "Room under Hank Doyle.", (lt - 0.15) / 0.6, "#24160c", -200);
        banner("NIGHT 1", "#ffd23f", lt + 0.4, H * 0.18, 120, 1.2); }
      else { const l = lt - na, k = ease(clamp(l / (D - na))), lp = pageCam(k); teddyAt({}); whipDraw(whip(use(G), l, 1));
        const sc = clamp((l - 0.2) / (D - na - 0.3)); kit.draw((g) => { const y0 = kit.toScreen(lp.clone().add(V(0, 0, -0.13)))[1], y1 = kit.toScreen(lp.clone().add(V(0, 0, 0.17)))[1], y = lerp(y0, y1, sc); g.save(); g.globalAlpha = 0.85 * clamp(l * 4); g.fillStyle = "rgba(255,210,63,.28)"; g.fillRect(80, y - 34, W - 160, 68); g.restore(); });
        ink2("HANK DOYLE?", W / 2, H * 0.16, 110, "#ffd23f", (l - 0.05) / 0.4); }
      return R0({ capY: H * 0.84 });
    },

    // 7. It wasn't. Pull the shutter! (NOT IN BOOK; Teddy slams the red button, the shutter drops, the face behind the glass
    // splits open as it comes down; then it bangs on the metal, three times)
    shut1(lt, sh) {
      const cam = use(G), D = sh.dur, pu = wordAt(sh, "s5", /^pull/i, 0.45), st = wordAt(sh, "s5", /^shutter/i, 0.7); nightN(1); drawTV("storm", lt);
      if (lt < pu - 0.05) { pageCam(1); teddyAt({}); stamp("NOT IN BOOK", W / 2, H * 0.4, lt / 0.6, "#ff3a4a", -0.1, 100); return R0({ capY: H * 0.84 }); }
      const l = lt - pu, drop = st + 0.05 - pu, sk = clamp((l - drop) / 0.24), bangs = [drop + 0.5, drop + 0.85, drop + 1.15];
      const bang = bangs.reduce((a, b) => (l >= b ? Math.max(a, Math.exp(-(l - b) * 12)) : a), 0);
      G.setShutter(sk, -0.06 * bang); G.press("shut", l < drop + 0.3 ? sm(drop - 0.25, drop - 0.1, l) : 1 - sm(drop + 0.3, drop + 0.5, l));
      const k = ease(clamp(l / (D - pu))); aimC(cam, V(0.55, 1.12 - 0.03 * k, lerp(-1.45, -1.3, k)), V(0.0, 1.02, 0.4), 44); shake(cam, 0.03 * bang + 0.02 * clamp(1 - (l - drop - 0.2) * 4) * (l > drop ? 1 : 0), lt);
      const rv = sm(drop - 0.3, drop + 0.1, l);
      teddyAt({ back: true, expr: "shock", armA: l < drop ? [lerp(0.5, 1.3, sm(0, drop - 0.15, l)), 0.2] : [1.3, 0.2], armB: l > drop + 0.4 ? [2.6, 0.3] : [0.5, 0.6], bounce: bang * 0.03 });
      if (sk < 1) { guestAt(hank, { expr: "neutral", tint: tint.out, pos: V(0, 0.08, lerp(0.5, 0.25, rv)) }); face(hank, { eyes: rv > 0.3 ? "void" : "stare", mouth: rv > 0.12 ? "maw" : "held", k: rv, stretch: rv * 0.9 }); }
      if (l > drop + 0.4) bangs.forEach((b, i) => label(V(-0.45 + i * 0.42, 1.2 + (i % 2) * 0.16, -0.08), "BANG!", (l - b) / 0.25, "#ffffff", 120 - i * 6, 0, 0, (i - 1) * 0.15));
      flash(0.35 * bang);
      return R0({ capY: H * 0.84 });
    },

    // 8. Night two: check the ID, and count the fingers. (the nurse; her ID comes under the glass, her hand on it)
    id(lt, sh) {
      const D = sh.dur, idw = wordAt(sh, "s6", /^ID/i, 0.4), fg = wordAt(sh, "s6", /^fingers/i, 0.85); nightN(2); drawTV("storm", lt);
      drawID("June Ashby", mini(NURSE)); const slide = sm(idw - 0.5, idw + 0.5, lt); G.idCard.visible = true; G.idCard.position.set(0.02, TOP + 0.012, lerp(0.3, -0.14, slide)); G.idCard.rotation.z = 0.08;
      drawHand(0); handAt(V(0.04, TOP + 0.03, lerp(0.42, -0.06, slide)));
      ots(ease(clamp(lt / D)));
      teddyAt({ back: true }); guestAt(nurse, { expr: "smile", armB: [0.6 + slide * 0.2, 0.3] });
      banner("NIGHT 2", "#4ff0c8", lt + 0.3, H * 0.18, 120, 1.3);
      if (lt > idw - 0.1 && lt < fg - 0.3) label(ghead(nurse).add(V(0, 0.45, 0)), "PHOTO MATCHES", (lt - idw - 0.2) / 0.4, "#3dff7a", 70);
      return R0({ capY: H * 0.84 });
    },

    // 9. One, two, three, four, five... (from Teddy's side, down on the hand on the card; a number pops on each finger as it's said)
    count(lt, sh) {
      const cam = use(G), D = sh.dur; nightN(2); drawID("June Ashby", mini(NURSE)); G.idCard.visible = true; G.idCard.position.set(0.02, TOP + 0.012, -0.14); G.idCard.rotation.z = 0.08;
      drawHand(0, 0, lt); handAt(V(0.04, TOP + 0.03, -0.08));
      const k = ease(clamp(lt / D)); aimC(cam, V(0.04, lerp(1.04, 1.0, k), lerp(-0.56, -0.52, k)), V(0.04, TOP, lerp(-0.12, -0.13, k)), 44);
      teddyAt({ back: true }); guestAt(nurse, { expr: "smile" });
      const ws = [/^one/i, /^two/i, /^three/i, /^four/i, /^five/i].map((re, i) => wordAt(sh, "s7", re, 0.1 + i * 0.18));
      ws.forEach((w, i) => label(tipWorld(i), String(i + 1), (lt - w + 0.05) / 0.3, "#ffffff", 120, 0, 80, 0));
      return R0({ capY: H * 0.86, fx: { vignette: 0.32 } });
    },

    // 10. (silence) Six. (the sixth finger unfolds between the ring and little fingers; the number, red; the hand twitches)
    six(lt, sh) {
      const cam = use(G), sx = wordAt(sh, "s7b", /^six/i, 0.5); nightN(2); drawID("June Ashby", mini(NURSE)); G.idCard.visible = true; G.idCard.position.set(0.02, TOP + 0.012, -0.14); G.idCard.rotation.z = 0.08;
      const six = sm(0.1, sx - 0.05, lt), tw = lt > sx ? 1 : 0; drawHand(six, tw, lt); handAt(V(0.04, TOP + 0.03, -0.08));
      const k = ease(clamp(lt / sx)), z = lt > sx ? eo((lt - sx) / 0.15) : 0;
      aimC(cam, V(0.04, lerp(1.0, 0.97, k) - 0.06 * z, lerp(-0.52, -0.5, k) + 0.05 * z), V(0.05, TOP, -0.13), lerp(44, 42, z)); shake(cam, 0.006 * tw * clamp(1 - (lt - sx) * 2), lt);
      teddyAt({ back: true }); guestAt(nurse, { expr: "smile" });
      [0, 1, 2, 3, 5].forEach((ti, i) => label(tipWorld(six > 0.01 ? ti : Math.min(ti, 4)), String(i + 1), 1, "#ffffff", 120 * (1 - z * 0.3), 0, 80, 0));
      if (lt > sx - 0.05) { label(tipWorld(4), "6", (lt - sx + 0.05) / 0.2, "#ff3a4a", 240, 0, 130, 0.05); flash(0.5 * (1 - (lt - sx) / 0.2), "#ff2a3a"); }
      return R0({ capY: H * 0.86, fx: { vignette: 0.42 } });
    },

    // 11. Night three: the lamp. Real people cast a shadow. (the green lamp clicks on; a cowboy at the glass, and his shadow
    // big on the bricks behind him)
    lamp(lt, sh) {
      const cam = use(G), D = sh.dur, la = wordAt(sh, "s8", /^lamp/i, 0.3), re = wordAt(sh, "s8", /^real/i, 0.5), shw = wordAt(sh, "s8", /^shadow/i, 0.85), on = lt > la - 0.05 ? 1 : 0; nightN(3); lampOn(on); drawTV("storm", lt);
      if (lt < re - 0.1) { const k = ease(clamp(lt / re)); aimC(cam, V(lerp(1.85, 1.75, k), lerp(1.68, 1.62, k), lerp(-0.05, -0.15, k)), V(0.25, 0.9, -0.9), 46);
        teddyAt({ expr: "determined", look: [1, 0], armB: [lerp(0.5, 1.6, sm(la - 0.5, la - 0.1, lt)), 0.2] }); guestAt(gran, { expr: "smile" }); banner("NIGHT 3", "#d18cff", lt + 0.3, H * 0.18, 120, 1.3);
        if (lt > la) label(G.LAMP.clone().add(V(0, 0.22, 0)), "LAMP ON", (lt - la) / 0.3, "#fff0a0", 90); }
      else { const l = lt - re + 0.1, k = ease(clamp(l / (D - re))); shadowCam(k); whipDraw(whip(cam, l, -1));
        teddyAt({ back: true }); guestAt(gran, { expr: "smile", tint: tint.lamp });
        wallShadow(gran, 1); if (lt > shw - 0.15) label(V(-1.15, 2.1, 1.5), "SHADOW", (lt - shw + 0.1) / 0.3, "#3dff7a", 100, 0, 0); }
      return R0({ capY: H * 0.84 });
    },

    // 12. (silence) She didn't. (the same view, the purple hood at the glass: the bricks behind her bare; then she's right at
    // the glass, head over, staring)
    noshadow(lt, sh) {
      const cam = use(G), dn = wordAt(sh, "s9", /^didn/i, 0.6), jump = dn + 0.45; nightN(3); lampOn(1); drawTV("storm", lt);
      if (lt < jump) { const k = ease(clamp(lt / jump)); shadowCam(k * 0.6 + 0.4);
        teddyAt({ back: true }); guestAt(hood, { expr: "neutral", tint: tint.lamp }); hood.group.children[1].castShadow = false;
        wallShadow(hood, 0); if (lt > dn - 0.1) label(V(-1.15, 1.5, 1.5), "NO SHADOW", (lt - dn + 0.1) / 0.3, "#ff3a4a", 110, 0, 0); return R0({ capY: H * 0.84, fx: { vignette: 0.35 } }); }
      // the jump: she is right at the glass, head over, staring, smiling
      const l = lt - jump, hp = V(0, 0.08, 0.14); aimC(cam, V(0.0, 1.0, -0.5), ghead(hood, hp).add(V(0, -0.04, 0)), 44); shake(cam, 0.012 * clamp(1 - l * 3), lt);
      teddyAt({}); guestAt(hood, { pos: hp, expr: "neutral", tint: tint.lamp, tilt: 0.42 }); hood.group.children[1].castShadow = false; face(hood, { eyes: "stare", mouth: "held", k: 0.85, tilt: 0.42, pupil: 0.035 });
      strike(lt, jump, 5, 4); flash(0.45 * (1 - l / 0.2));
      return R0({ capY: H * 0.86, fx: { vignette: 0.4 } });
    },

    // 13. Night four: ask which room they booked. Real people blink. ("Which room did you book?" "Room 6." Then his eyes:
    // wide open, no blink, ever)
    blink(lt, sh) {
      const D = sh.dur, as = wordAt(sh, "s10", /^ask/i, 0.25), bo = wordAt(sh, "s10", /^booked/i, 0.55), re = wordAt(sh, "s10", /^real/i, 0.62); nightN(4); drawTV("storm", lt);
      if (lt < re - 0.1) { ots(ease(clamp(lt / re)));
        teddyAt({ back: true, talk: lt > as && lt < bo ? 1 : 0 }); guestAt(hiker, { expr: "neutral", talk: lt > bo && lt < bo + 0.5 ? 1 : 0 }); face(hiker, { eyes: "stare", mouth: "flat", pupil: 0.05 });
        banner("NIGHT 4", "#ff9f43", lt + 0.3, H * 0.18, 120, 1.3);
        bubble([W * 0.3, H * 0.7], "Which room did you book?", (lt - as) / 0.5 * clamp((bo + 0.2 - lt) / 0.1 + 1), "#24160c", 0, 0, true);
        bubble(ghead(hiker), "Room 6.", (lt - bo - 0.15) / 0.3, "#24160c", -200); }
      else { const l = lt - re + 0.1, k = ease(clamp(l / (D - re))), hp = ghead(hiker); aimC(use(G), hp.clone().add(V(0.02, -0.02, lerp(-1.0, -0.78, k))), hp.clone().add(V(0, -0.03, 0)), 40);
        teddyAt({}); guestAt(hiker, { expr: "neutral" }); face(hiker, { eyes: "stare", mouth: "flat", pupil: 0.04 }); whipDraw(whip(use(G), l, 1));
        ink2(`BLINKS: 0`, W / 2, H * 0.16, 120, "#ff4a5a", (l - 0.2) / 0.4); }
      return R0({ capY: H * 0.84 });
    },

    // 14. Teddy was reading the book. He gave it a key. (from the side: Teddy bent over the book; behind the glass the grin
    // opens; the key goes through the slot: "Thank you. Room 6. Room 6.")
    givekey(lt, sh) {
      const cam = use(G), D = sh.dur, gv = wordAt(sh, "s11", /^gave/i, 0.6); nightN(4); drawTV("storm", lt); G.drawBook("NIGHT 4", BOOK[4], { hi: 2 });
      const k = ease(clamp(lt / D)); aimC(cam, V(lerp(1.0, 0.92, k), lerp(1.42, 1.38, k), lerp(-2.0, -1.88, k)), V(-0.22, 0.88, -0.1), 44);
      const kg = sm(gv + 0.05, gv + 0.7, lt); G.press("key", sm(gv - 0.3, gv - 0.1, lt) * (1 - sm(gv + 0.1, gv + 0.3, lt)));
      G.keyProp.visible = kg > 0 && kg < 1; G.keyProp.position.set(0.05, TOP + 0.03, lerp(-0.3, 0.3, kg)); G.keyProp.rotation.y = Math.PI / 2;
      teddyAt({ back: true, tilt: -0.25, armB: [0.9, 0.9], armA: [lerp(0.6, 1.3, sm(gv - 0.4, gv, lt)), 0.3] });
      guestAt(hiker, { expr: "neutral" }); face(hiker, { eyes: "stare", mouth: "held", k: 0.25 + 0.65 * sm(gv, gv + 0.5, lt), pupil: 0.04, look: [-0.6, -0.6] });
      label(G.book.getWorldPosition(V(0, 0, 0)).add(V(0, 0.08, 0)), "READING", (lt - 0.1) / 0.4 * (1 - sm(gv - 0.3, gv, lt)), "#ffffff", 70, -110, -20);
      if (lt > gv + 0.3) bubble(ghead(hiker), "Thank you. Room 6. Room 6.", (lt - gv - 0.3) / 0.9, "#24160c", -190);
      return R0({ capY: H * 0.84 });
    },

    // 15. Later, its room called the desk. (the red phone jumping on the desk, Teddy behind it; room 6's key light flickers;
    // the call card)
    call(lt, sh) {
      const cam = use(G), D = sh.dur, ro = wordAt(sh, "s12", /^room/i, 0.35); nightN(4); G.setClock(0.35); drawTV("storm", lt);
      G.setKeyLights((r) => (r === 6 ? (Math.sin(lt * 23) > 0.3 ? 0 : 1) : r <= 6 && r !== 4 ? 1 : 0));
      const hs = G.phone.userData.hs; hs.position.y += Math.abs(Math.sin(lt * 28)) * 0.025; hs.rotation.z = Math.sin(lt * 60) * 0.05;
      const pp = G.phone.getWorldPosition(V(0, 0, 0)), k = ease(clamp(lt / D)); aimC(cam, pp.clone().add(V(lerp(0.55, 0.45, k), lerp(0.42, 0.36, k), lerp(-0.75, -0.6, k))), pp.clone().add(V(0.1, 0.12, -0.2)), 46);
      teddyAt({ expr: "shock", look: [-1, -0.3], armA: [0.9, 0.6], armB: [0.9, 0.6] }); sigil(pp.clone().add(V(0, 0.25, 0)), lt, 1 - sm(ro, ro + 0.2, lt));
      callCard(6, "\"Room 6 is mine now.|Room 6 is mine now.\"", sm(ro - 0.1, ro + 0.1, lt), Math.max(0, lt - ro));
      return R0({ capY: H * 0.86 });
    },

    // 16. Wrong voice. Cut the power! (the breaker for room 6 thrown; across the lot, room 6's window goes dark; for a blink,
    // two eyes in it; a howl; gone)
    cut(lt, sh) {
      const cam = use(G), cu = wordAt(sh, "s13", /^cut/i, 0.55); nightN(4); drawTV("storm", lt);
      const thrown = sm(cu - 0.05, cu + 0.08, lt);
      if (lt < cu + 0.35) { G.setBreaker(6, thrown); const bp = V(2.42, 1.35, -1.0); aimC(cam, bp.clone().add(V(-1.25, -0.05, 0.3)), bp.clone().add(V(0, -0.2, 0)), 42); shake(cam, 0.01 * thrown * clamp(1 - (lt - cu) * 4), lt);
        teddyAt({ expr: "determined" }); if (lt > cu) label(bp.clone().add(V(-0.05, 0.3, 0.0)), "ROOM 6: OFF", (lt - cu) / 0.25, "#ff3a4a", 90, 0, 0);
        ink2("ONE BREAKER A NIGHT", W / 2, H * 0.16, 76, "#ffd23f", (lt - 0.15) / 0.4); return R0({ capY: H * 0.86 }); }
      G.setBreaker(6, 1); const l = lt - cu - 0.35, rp = G.rooms[6].pos; G.setRooms((r) => (r === 6 ? (l < 0.12 ? 1 : 0) : r <= 6 && r !== 4 ? 1 : 0));
      aimC(cam, rp.clone().add(V(-1.2, 0.2 - 0.1 * ease(clamp(l / 1.2)), lerp(-6.5, -5.2, ease(clamp(l / 1.2))))), rp.clone().add(V(0, -0.1, 0)), 40); shake(cam, 0.03 * clamp(1 - l * 1.5), lt);
      const eyes = l > 0.15 && l < 0.75; if (eyes) kit.draw((g) => { const [x, y] = kit.toScreen(rp); g.save(); g.shadowColor = "#ffcf6a"; g.shadowBlur = 30; g.fillStyle = "#fff2c0"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + sd * 30, y + 6, 12, 8, sd * 0.2, 0, TAU); g.fill(); } g.restore(); });
      if (l > 0.12) label(rp.clone().add(V(0, 1.3, 0)), "ROOM 6: DARK", (l - 0.12) / 0.3, "#ffffff", 84);
      return R0({ capY: H * 0.84, fx: { vignette: 0.36 } });
    },

    // 17. Night five. Book, ID, fingers, shadow: all good. (the man in the yellow raincoat; NO VACANCY; the checklist ticks)
    last(lt, sh) {
      const D = sh.dur; nightN(5); lampOn(1); drawTV("bulletin", lt, 0); G.setClock(0.6); ots(ease(clamp(lt / D)), { ly: 1.02 });
      teddyAt({ back: true }); guestAt(rain, { expr: "smile", tint: tint.lamp });
      banner("NIGHT 5", "#ff4f7b", lt + 0.2, H * 0.16, 120, 1.0);
      const ws = [/^book/i, /^ID/i, /^fingers/i, /^shadow/i].map((re, i) => wordAt(sh, "s14", re, 0.3 + i * 0.15));
      checklist([["BOOK", lt - ws[0]], ["ID", lt - ws[1]], ["FINGERS", lt - ws[2]], ["SHADOW", lt - ws[3]]], (lt - ws[0] + 0.15), 110);
      return R0({ capY: H * 0.84 });
    },

    // 18. But his smile stayed. Too long. (close through the glass: the smile widening and not going away; a timer)
    smile(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); nightN(5); lampOn(1); const hp = ghead(rain);
      aimC(cam, hp.clone().add(V(0.0, -0.02, lerp(-1.05, -0.8, k))), hp.clone().add(V(0, -0.04, 0)), 40); hand(cam, 0.004, lt);
      teddyAt({}); guestAt(rain, { expr: "smile", tint: tint.lamp }); face(rain, { eyes: "stare", mouth: "held", k: 0.35 + 0.65 * sm(0, D, lt), pupil: 0.05, look: [0, -0.2] });
      ink2(`SMILING: ${Math.floor(4 + lt * 2.5)}s`, W / 2, H * 0.14, 100, "#ffd23f", (lt - 0.2) / 0.3, -0.03);
      return R0({ capY: H * 0.86, post: dofTo(hp), fx: { vignette: 0.36 } });
    },

    // 19. Teddy reached for the key... then saw the TV. (slow: his hand creeping to the green button; then his face, the eyes
    // sliding to the TV)
    reach(lt, sh) {
      const cam = use(G), D = sh.dur, tvw = wordAt(sh, "s16", /^TV/i, 0.85), saw = wordAt(sh, "s16", /^saw/i, 0.7); nightN(5); lampOn(1); drawTV("bulletin", lt, clamp((lt - saw + 0.3) * 3));
      const r = sm(0, saw, lt), turn = sm(saw - 0.1, tvw, lt);
      if (lt < saw - 0.15) { const k = ease(clamp(lt / saw)); aimC(cam, V(lerp(1.0, 0.92, k), lerp(1.05, 1.0, k), lerp(-1.25, -1.15, k)), V(0.2, 0.74, -0.72), 46);
        teddyAt({ c: teddyHi, back: true, armA: [lerp(0.5, 1.25, r), lerp(0.6, 0.15, r)], t: lt * 0.4 }); guestAt(rain, { expr: "smile", tint: tint.lamp });
        label(V(0.28, TOP + 0.16, -0.66), "KEY", (lt - 0.2) / 0.4, "#3dff7a", 96, 0, -40); return R0({ capY: H * 0.86, post: dofTo(V(0.28, TOP, -0.66)), fx: { vignette: 0.36 } }); }
      const hp = thru(ease(clamp((lt - saw) / (D - saw))), 1.3, { x: -0.1 });
      teddyAt({ c: teddyHi, expr: turn > 0.5 ? "shock" : "worried", look: [lerp(0, 1, turn), lerp(-0.6, 0.3, turn)], armA: [1.25, 0.15], sweat: 1, t: lt * 0.4 });
      kit.sweat(hp.clone().add(V(0.28, 0.12, 0)), lt * 0.5, 1);
      if (lt > tvw - 0.15) ink2("TV!  ▶", W * 0.7, H * 0.13, 120, "#ff4a5a", (lt - tvw + 0.15) / 0.3, -0.06);
      return R0({ capY: H * 0.84, post: dofTo(hp), fx: { vignette: 0.36 } });
    },

    // 20. The bulletin: a man in a yellow raincoat. Not a person. (the TV, close; then him, at the glass, in a yellow raincoat)
    tv(lt, sh) {
      const cam = use(G), D = sh.dur, ra = wordAt(sh, "s17", /^raincoat/i, 0.5), np = wordAt(sh, "s17", /^not/i, 0.75); nightN(5); lampOn(1); drawTV("bulletin", lt + 2);
      if (lt < ra - 0.05) { const k = ease(clamp(lt / ra)), scr = G.tv.userData.scr, tp = scr.getWorldPosition(V(0, 0, 0)), n = V(0, 0, 1).applyQuaternion(scr.getWorldQuaternion(new THREE.Quaternion()));
        aimC(cam, tp.clone().addScaledVector(n, lerp(1.85, 1.7, k)).add(V(0, -0.2, 0)), tp.clone().add(V(0, -0.16, 0)), 40); teddyAt({}); guestAt(rain, { tint: tint.lamp }); return R0({ capY: H * 0.86 }); }
      const l = lt - ra + 0.05, k = ease(clamp(l / (D - ra))), hp = ghead(rain); aimC(cam, V(lerp(0.3, 0.15, k), lerp(1.14, 1.08, k), lerp(-1.25, -0.95, k)), hp.clone().add(V(0, -0.2, 0)), 44); whipDraw(whip(cam, l, -1));
      teddyAt({}); guestAt(rain, { tint: tint.lamp }); const v = sm(np - 0.1, np + 0.5, lt); face(rain, { eyes: v > 0.4 ? "void" : "stare", mouth: "held", k: 0.85 + 0.15 * v, pupil: 0.05 });
      label(hp.clone().add(V(0, 0.45, 0)), "YELLOW RAINCOAT", (l - 0.15) / 0.4, "#ffd23f", 80, 0, 0);
      if (lt > np - 0.1) ink2("NOT A PERSON", W / 2, H * 0.14, 110, "#ff4a5a", (lt - np) / 0.3);
      return R0({ capY: H * 0.86, fx: { vignette: 0.34 } });
    },

    // 21. Shutter! (he lunges as it comes down: the jaw drops, the eyes go black; then the banging)
    shutter(lt, sh) {
      const cam = use(G), D = sh.dur, st = wordAt(sh, "s18", /^shutter/i, 0.2); nightN(5); lampOn(1);
      const drop = st + 0.05, sk = clamp((lt - drop) / 0.2), bangs = [drop + 0.4, drop + 0.65, drop + 0.9, drop + 1.2]; const bang = bangs.reduce((a, b) => (lt >= b ? Math.max(a, Math.exp(-(lt - b) * 12)) : a), 0);
      G.setShutter(sk, -0.08 * bang); G.press("shut", lt < drop + 0.3 ? sm(drop - 0.25, drop - 0.08, lt) : 1);
      const lunge = sm(0, drop + 0.05, lt), gp = V(0, 0.08, lerp(0.45, 0.1, lunge));
      aimC(cam, V(0.42, 1.06, -1.25), V(0.0, 1.1, 0.2), 46); shake(cam, 0.04 * bang + 0.03 * lunge * (1 - sk), lt);
      teddyAt({ back: true, expr: "shock", armA: [1.3, 0.2], armB: lt > drop + 0.3 ? [2.7, 0.3] : [0.5, 0.6], bounce: bang * 0.04 });
      if (sk < 1) { guestAt(rain, { pos: gp, tint: tint.lamp }); face(rain, { eyes: "void", mouth: "maw", k: lunge, stretch: lunge }); }
      banner("SHUTTER!", "#ff3a4a", lt - drop - 0.05, H * 0.2, 150, 1.6);
      if (lt > drop + 0.3) bangs.forEach((b, i) => label(V(-0.45 + (i % 3) * 0.45, 1.15 + (i % 2) * 0.18, -0.08), "BANG!", (lt - b) / 0.25, "#ffffff", 120, 0, 0, (i % 3 - 1) * 0.15));
      flash(0.3 * bang + 0.5 * clamp(1 - (lt - drop) / 0.15) * (lt > drop ? 1 : 0), "#ffffff");
      return R0({ capY: H * 0.86 });
    },

    // 22. Sunrise. Teddy made it. (the storm gone; the sky orange; Teddy out on the walkway, arms up, alive)
    dawn(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); nightN(5); G.setDawn(1); G.setNeon({ motel: 0, vac: 0, no: 0 }); G.setRooms(() => 0); G.focus(V(0, 0, 2), 10);
      const tp = V(0.5, 0.08, 1.0); aimC(cam, V(lerp(1.9, 1.6, k), lerp(0.55, 0.6, k), lerp(4.0, 3.5, k)), V(0.4, 1.25, 0.8), 46);
      P(teddy, { pos: tp, dir: 1, expr: lt > 0.5 ? "happy" : "smile", armA: [2.7 + Math.sin(lt * 4) * 0.1, 0.3], armB: [2.7 - Math.sin(lt * 4) * 0.1, 0.3], bounce: Math.abs(Math.sin(lt * 7)) * 0.03 });
      ink2("6:00 AM", W / 2, H * 0.14, 130, "#ffd8a8", (lt - 0.05) / 0.3); banner("SURVIVED!", "#3dff7a", lt - 0.5, H * 0.22, 120, D);
      kit.sparkle(tp.clone().add(V(0, 1.1, 0)), lt, sm(0.4, 0.8, lt), 220);
      return R0({ capY: H * 0.84, exposure: 1.0 });
    },

    // 23. But nobody has ever met the manager. On night ten, he comes to the window. (the phone: THE MANAGER, NEVER SEEN; then
    // the storm again, night ten: a tall man in black walks up to the window, smiling; lightning: his eyes)
    manager(lt, sh) {
      const cam = use(G), D = sh.dur, on = wordAt(sh, "s20", /^on$/i, 0.45), wi = wordAt(sh, "s20", /^window/i, 0.9);
      if (lt < on - 0.05) { G.setDawn(1); G.setNeon({ motel: 0, vac: 0, no: 0 }); G.setRooms(() => 0); const pp = G.phone.getWorldPosition(V(0, 0, 0)), k = ease(clamp(lt / on));
        aimC(cam, pp.clone().add(V(lerp(0.55, 0.45, k), lerp(0.42, 0.36, k), lerp(-0.75, -0.6, k))), pp.clone().add(V(0.1, 0.12, -0.2)), 46); teddyAt({ expr: "worried", look: [-1, -0.4] });
        ink2("THE MANAGER", W / 2, H * 0.14, 100, "#ffffff", (lt - 0.15) / 0.4); ink2("NEVER SEEN", W / 2, H * 0.21, 110, "#ff4a5a", (lt - 0.7) / 0.4); return R0({ capY: H * 0.86, exposure: 1.0 }); }
      G.setDawn(0); nightN(5); G.setNeon({ motel: Math.sin(lt * 41) > -0.3 ? 1 : 0, vac: 1, no: 1 }); G.setRooms((r) => (r % 3 ? 1 : 0)); drawTV("storm", lt, 0);
      const l = lt - on, walkT = clamp(l / Math.max(0.6, wi - on - 0.25)), w = eo(walkT), gp = V(lerp(1.4, 0.0, w), 0.08, lerp(5.5, 0.5, w));
      const k = ease(clamp(l / (D - on))); aimC(cam, V(lerp(0.62, 0.45, k), lerp(1.26, 1.2, k), lerp(-2.15, -1.75, k)), V(0.0, lerp(1.0, 1.1, k), lerp(2, 0.4, w)), 42);
      teddyAt({ back: true, armA: [0.4, 0.4], armB: [0.4, 0.4] });
      P(haskell, { pos: gp, dir: 1, expr: "neutral", walk: walkT < 1 ? l * 1.6 : 0, amt: walkT < 1 ? 1 : 0, tint: tint.out, armA: [0.12, 0.1], armB: [0.12, 0.1] });
      const fk = strike(lt, wi - 0.05, 13, 3), atW = walkT >= 1; face(haskell, { eyes: atW && fk > 0.1 ? "shine" : "stare", mouth: "held", k: atW ? 0.9 : 0.4, pupil: 0.04 });
      banner("NIGHT 10", "#ff4f7b", l - 0.05, H * 0.16, 130, 1.4);
      if (lt > wi - 0.05) { label(ghead(haskell, gp).add(V(0, 0.5, 0)), "THE MANAGER", (lt - wi) / 0.4, "#ffd23f", 84); flash(0.4 * (1 - (lt - wi) / 0.25)); }
      black(sm(D - 0.2, D, lt));
      return R0({ capY: H * 0.86, fx: { vignette: 0.4 } });
    },
  };

  const shadowsOn = () => [teddy, teddyHi, hank, nurse, hood, hiker, rain, haskell, gran].forEach((c) => (c.group.children[1].castShadow = true));
  // the banging on the shutter runs on into the silence before the next line (the next shot's lead)
  const CARRY = { id: "shut1", dawn: "shutter" }, ORIG = { ...SH };
  for (const kk of Object.keys(SH)) { const f0 = SH[kk]; SH[kk] = (lt, sh, t) => {
    let f = f0; if (CARRY[sh.id] && lt < sh.lead - 0.04) { const pv = tl.shots[tl.shots.indexOf(sh) - 1]; f = ORIG[pv.id]; lt += pv.dur; sh = pv; }
    paints = []; G.tick(t); shadowsOn(); G.sunDir.copy(V(-0.45, 0.75, 0.5).normalize()); G.setLamp(0); G.setShutter(0); G.setFlash(0); G.setDawn(0); G.setBreaker(6, 0); G.press("key", 0); G.press("shut", 0);
    G.idCard.visible = false; handM.visible = false; shD.visible = false; pool.visible = false; G.keyProp.visible = false; G.focus(V(0, 0, 1.5), 9); G.setClock(0.2); drawTV("storm", t);
    const hs = G.phone.userData.hs; hs.position.y = 0.2; hs.rotation.z = 0;
    const r = f(lt, sh, t); if (window.dbgCam) { const [p, l, fv] = window.dbgCam; aim(G.camera, V(...p), V(...l), fv); } if (window.dbgFn) window.dbgFn(G); return r; }; }
  const r0 = kit.makeRoute(SH, { update: () => paints.forEach(([c, o]) => paintFace(c, o)),
    cta: { at: (a, b, wt) => ({ freeText: "CHECK EVERY GUEST.", chips: [["LIGHTS OUT MOTEL", "#ff4f7b"]], tFree: a.t + 0.05, genres: [wt(a, /^lights/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
