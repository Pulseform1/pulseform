// NUGGET. A hushed nature documentary about one chicken and her one dream. Cluck Launch (public/games/cluck-launch.html)
// stood up in 3D (sets/snowpeak.js): the snowy mountain, the wooden ramp, the valley and the game's sky, layer by layer.
// Cold open: a chicken falls out of the sky into a snowbank, legs up. Deep in the snowy mountains lives Nugget, a chicken
// with one dream: space. Day one: the Bunny Hill, her belly for a sled, Tiny Wings that do not fly. She slides, leaps
// (WHEEE!) and BONK. Nature is cruel. Every flight earns coins (the game's real Day 1 results card); coins buy gear: the
// Tall Ramp, the Lunch Tray, Box Wings (cardboard, tape), her first rocket: a Soda Bottle (FIZZ). Day after day, higher:
// fireworks, a hang glider, twin boosters; Cloud Land (NEW PLACE!) and a pink boing cloud; the Sunset Sky... and a bird.
// BIRD BONK. Nature is still cruel (the bird sits on her foot). Then the Mega Rocket ("big enough for space. Almost.")
// on the Sky Ramp; somewhere a human child holds the space bar; the edge of space, 4,000 metres: YOU MADE IT TO SPACE!
// Next stop: the Moon (12,000 m), and the sky keeps going. Nature... is nervous (the Moon breaks into a sweat).
import * as THREE from "three";
import { createSnowPeak, createKidNook, gameRamp, gy, K, LAYERS } from "../../sets/snowpeak.js";
import { makeNugget } from "./nugget.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.0; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const GF = 9.8 * K, D22 = 22 * Math.PI / 180;

// the human child in the cutaway (a drawn kid, the same rig as every film)
const KID = { shadeHead: true, h: 1.06, headR: 0.28, bw: 0.42, bh: 0.38, top: "#ff8a3a", bottom: "#2a3a5a", split: 0.34, pattern: "hoodie", patC: "#ffd23f", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "curly", hairC: "#3a2416", brows: "#2a1810" };

export async function makeShots(renderer, tl) {
  // the kid's monitor: the game, drawn small (the sky climbing, Nugget and her flame, the height)
  const scrC = document.createElement("canvas"); scrC.width = 840; scrC.height = 500;
  const G = createSnowPeak(), N = createKidNook(scrC);
  // a soft foreground snow drift for the snowbank shots (lumpy flattened balls, placed in front of the camera)
  const drift = new THREE.Group(); G.scene.add(drift); drift.visible = false;
  { const m = new THREE.MeshStandardMaterial({ color: 0xdce8fa, roughness: 0.95 });
    [[-0.9, 0, 0, 1.0], [-0.2, 0.05, 0.1, 0.8], [0.55, -0.02, -0.05, 0.95], [1.3, 0.02, 0.05, 0.75], [-1.6, -0.03, 0.05, 0.8]].forEach(([x, y, z, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); b.position.set(x, y, z); b.scale.set(1, 0.32, 0.55); b.receiveShadow = true; drift.add(b); }); }
  celShade(G); celShade(N);
  const kit = makeKit(tl, { G, N }), { use, wordAt, dofTo, head, mk, draw, ink } = kit;
  const kid = mk(KID, { res: 2.6 });
  const nug = makeNugget({ res: 2.6 }); G.scene.add(nug.group); nug.group.visible = false;
  // the kid's hand on the space bar (a drawn card: hoodie cuff, a round hand, the thumb down)
  const handC = document.createElement("canvas"); handC.width = 420; handC.height = 420;
  const handT = new THREE.CanvasTexture(handC); handT.colorSpace = THREE.SRGBColorSpace;
  const handM = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: handT, alphaTest: 0.05, side: THREE.DoubleSide })); handM.userData.noInk = true; N.scene.add(handM); handM.visible = false;
  function drawHand(press) {
    const g = handC.getContext("2d"); g.clearRect(0, 0, 420, 420); g.save(); g.translate(210, 200); g.lineJoin = "round"; g.lineCap = "round";
    const ink2 = (f, w = 9) => { g.fillStyle = f; g.fill(); g.lineWidth = w; g.strokeStyle = "#1d1b1f"; g.stroke(); };
    g.beginPath(); g.roundRect(-150, -200, 190, 150, 30); ink2("#ff8a3a"); g.fillStyle = "#ffd23f"; for (let i = 0; i < 5; i++) g.fillRect(-140 + i * 36, -62, 16, 12);   // the sleeve and its cuff
    g.beginPath(); g.roundRect(-150, -70, 190, 26, 12); ink2("#ffd23f", 8);
    g.beginPath(); g.ellipse(-50, 10 + press * 6, 92, 72, -0.15, 0, TAU); ink2("#f6f4ef");   // the hand
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(-110 + i * 40, 70 + press * 6, 22, 28, 0, 0, TAU); ink2("#f6f4ef", 7); }   // fingertips curled under
    g.save(); g.translate(40, 30 + press * 14); g.rotate(0.5); g.beginPath(); g.roundRect(-24, -10, 48, 110, 24); ink2("#f6f4ef"); g.beginPath(); g.ellipse(0, 86, 12, 8, 0, 0, TAU); g.fillStyle = "#e8e2d6"; g.fill(); g.restore();   // the thumb
    g.restore(); handT.needsUpdate = true;
  }

  // ------------------------------------------------------------------ helpers
  const aimC = (cam, pos, look, fov) => { aim(cam, pos, look, fov); cam.updateMatrixWorld(); };
  const R = [0, 1, 2, 3].map((i) => G.ramps[i].userData.R);
  // a point on ramp i, s game metres from the top, lifted off the deck by `lift` (her body centre)
  const onRamp = (i, s, lift = 0.45) => { const q = R[i].at(s), n = V(-Math.sin(q.a), Math.cos(q.a), 0); return { p: V(q.x, q.y, 0).addScaledVector(n, lift), a: q.a }; };
  const LIP = V(0, gy(40), 0);
  // a flight off the lip (film units): v0 along 22 deg, gravity, an optional rocket (thrust along the nose, `burn` s),
  // a glide (lift that eases the fall). Returns position and the angle of travel at time t.
  const fly = (t, o = {}) => { const v0 = o.v0 ?? 3.8, dt = 1 / 120; let x = (o.p0 || LIP).x, y = (o.p0 || LIP).y + 0.45, vx = v0 * Math.cos(o.ang0 ?? D22), vy = v0 * Math.sin(o.ang0 ?? D22);
    for (let s = 0; s < t; s += dt) { const h = Math.min(dt, t - s); let ax = 0, ay = -GF; const v = Math.hypot(vx, vy) || 1;
      if (o.thrust && s < (o.burn ?? 1)) { const na = o.nose ?? Math.atan2(vy, vx) + 0.25; ax += Math.cos(na) * o.thrust; ay += Math.sin(na) * o.thrust; }
      if (o.lift && vy < 0) ay += Math.min(GF * o.lift, -vy * 1.4);
      ax -= vx * (o.drag ?? 0.04); ay -= vy * (o.drag ?? 0.04); vx += ax * h; vy += ay * h; x += vx * h; y += vy * h; }
    return { p: V(x, y, o.z ?? 0), a: Math.atan2(vy, vx), v: Math.hypot(vx, vy) }; };
  // pose Nugget at p, travelling at world angle a (in the x-y plane): her nose follows it on screen; faces the camera
  const chick = (p, a, o = {}) => { const cam = kit.cur.camera, q = p.clone().add(V(Math.cos(a), Math.sin(a), 0)), [x1, y1] = kit.toScreen(p), [x2, y2] = kit.toScreen(q);
    const dir = o.dir ?? (x2 >= x1 - 0.5 ? 1 : -1), sa = Math.atan2(-(y2 - y1), x2 - x1); let roll = (dir > 0 ? sa : sa - Math.PI) + (o.spin || 0); roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    if (o.noRoll) roll = o.spin || 0;
    nug.pose({ ...o, pos: p, dir, roll: o.roll ?? roll, t: o.t ?? TT }); nug.face(cam); return p; };
  let TT = 0;   // film time (for her flicker and flaps)
  const NUG = (p, a, o) => chick(p, a, { t: TT, ...o });

  // ------------------------------------------------------------------ overlay: game-style words, banners, HUD
  const label = (p, text, k, col = "#ffffff", px = 70, dx = 0, dy = 0, rot = -0.05) => draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); g.font = `400 ${px}px 'Luckiest Guy'`; const hw = g.measureText(text).width * 0.5 + 40;
    ink(g, text, clamp(x + dx, hw, W - hw), clamp(y + dy, 140, H - 140), px * s, col, rot, 1); });
  const title = (text, k, y, col = "#ffffff", px = 96, rot = -0.04) => draw((g) => { if (k <= 0) return; ink(g, text, W / 2, y, px * (0.7 + 0.3 * eo(k * 3)), col, rot, 1); });
  // the game's pop words (WHEEE!, BONK!, BOING!, BIRD BONK!, FIZZ!): pop in big, hold, snap away
  const pop = (text, col, a, x, y, px = 150, dur = 1.1) => { if (a <= 0 || a > dur) return; draw((g) => { const k = clamp(a / 0.12), out = a > dur - 0.1 ? (dur - a) / 0.1 : 1, s = (0.5 + 0.5 * back(k)) * (0.4 + 0.6 * out);
    g.save(); g.translate(x, y - a * 30); g.scale(s, s); g.rotate(-0.06); g.font = `400 ${px}px 'Luckiest Guy'`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#1d2440"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // the game's zone banner: a small yellow line over a big white one (NEW PLACE! / Cloud Land; YOU MADE IT TO / SPACE!)
  const zone = (b1, b2, a, y = H * 0.225, dur = 2.2, px = 140) => { if (a <= 0 || a > dur) return; draw((g) => { const k = clamp(a / 0.14), out = a > dur - 0.12 ? (dur - a) / 0.12 : 1, s = (0.55 + 0.45 * back(k)) * (0.5 + 0.5 * out);
    g.save(); g.translate(W / 2, y); g.scale(s, s); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = `400 ${px * 0.5}px 'Luckiest Guy'`; g.lineWidth = px * 0.13; g.strokeStyle = "#1d2440"; g.strokeText(b1, 0, -px * 0.62); g.fillStyle = "#ffd23f"; g.fillText(b1, 0, -px * 0.62);
    g.font = `400 ${px}px 'Luckiest Guy'`; let w = g.measureText(b2).width; if (w > 760) g.scale(760 / w, 760 / w); g.lineWidth = px * 0.17; g.strokeText(b2, 0, px * 0.12); g.fillStyle = "#ffffff"; g.fillText(b2, 0, px * 0.12); g.restore(); }); };
  // a shop tag: the item's name, a coin and its price (the game's prices); optional line of the shop's own description
  const coinIcon = (g, x, y, r) => { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, "#fff5b0"); gr.addColorStop(0.45, "#f2c230"); gr.addColorStop(1, "#a8760a"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = "#6b4a00"; g.stroke(); };
  const tag = (name, price, k, x, y, desc = null, col = "#1d2440") => { if (k <= 0) return; draw((g) => { const s = 0.6 + 0.4 * back(clamp(k * 2.5)); g.save(); g.font = "400 76px 'Luckiest Guy'"; const nw = g.measureText(name).width; g.font = "400 58px 'Luckiest Guy'"; const pw = g.measureText(price).width;
    let dw = 0; if (desc) { g.font = "900 40px Nunito"; dw = g.measureText(desc).width; } const w = Math.max(nw + pw + 150, dw + 70), h = desc ? 196 : 130, cx = clamp(x, w / 2 + 40, W - w / 2 - 40);
    g.translate(cx, y); g.scale(s, s); g.rotate(-0.03); g.fillStyle = "#1d2440"; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 10, w, h, 30); g.fill(); g.fillStyle = "#f7fbff"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 30); g.fill(); g.lineWidth = 7; g.strokeStyle = "#1d2440"; g.stroke();
    const ty = desc ? -h / 2 + 64 : 4; g.textBaseline = "middle"; g.textAlign = "left"; g.font = "400 76px 'Luckiest Guy'"; g.fillStyle = col; g.fillText(name, -w / 2 + 34, ty + 4);
    coinIcon(g, w / 2 - pw - 66, ty, 26); g.font = "400 58px 'Luckiest Guy'"; g.fillStyle = "#1d2440"; g.fillText(price, w / 2 - pw - 30, ty + 4);
    if (desc) { g.font = "900 40px Nunito"; g.fillStyle = "#56607e"; g.textAlign = "center"; g.fillText(desc, 0, h / 2 - 50); } g.restore(); }); };
  // the game's altitude meter (a bar from the valley to space, sqrt scale, a tick at every sky layer, the star on top)
  // and its height readout, drawn big down the left side
  const meter = (m, a = 1, top = 4000) => a > 0 && draw((g) => { const x = 70, y0 = 330, y1 = 1240, pos = (v) => y1 - (y1 - y0) * Math.sqrt(clamp(v / top));
    g.save(); g.globalAlpha = a; const gr = g.createLinearGradient(0, y1, 0, y0); [["#bfe4ff", 0], ["#6fb4f7", 0.22], ["#ffb86b", 0.38], ["#b1589b", 0.5], ["#34469a", 0.65], ["#121a52", 0.82], ["#02030b", 1]].forEach(([c, s]) => gr.addColorStop(s, c));
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y0, 34, y1 - y0, 17); g.fill(); g.lineWidth = 7; g.strokeStyle = "#1d2440"; g.stroke();
    g.fillStyle = "#1d2440"; for (const [, at] of LAYERS) if (at > 0 && at <= top) g.fillRect(x + 38, pos(at) - 3, 18, 6);
    g.save(); g.translate(x + 17, y0 - 34); g.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fillStyle = "#ffd23f"; g.fill(); g.lineWidth = 6; g.stroke(); g.restore();
    const my = pos(m); g.beginPath(); g.arc(x + 17, my, 32, 0, TAU); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 7; g.stroke();
    g.beginPath(); g.arc(x + 15, my + 3, 15, 0, TAU); g.fillStyle = "#f6f3ea"; g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = "#ee3340"; g.beginPath(); g.arc(x + 12, my - 14, 7, 0, TAU); g.fill(); g.fillStyle = "#ffb02e"; g.beginPath(); g.moveTo(x + 28, my); g.lineTo(x + 40, my + 4); g.lineTo(x + 28, my + 8); g.fill();
    g.font = "400 84px 'Luckiest Guy'"; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = "#1d2440"; const s = fmt(m); g.strokeText(s, x + 80, 236); g.fillStyle = "#ffffff"; g.fillText(s, x + 80, 236);
    const w = g.measureText(s).width; g.font = "400 46px 'Luckiest Guy'"; g.lineWidth = 11; g.strokeText("m", x + 92 + w, 248); g.fillText("m", x + 92 + w, 248);
    g.font = "900 36px Nunito"; g.lineWidth = 9; g.strokeText("HEIGHT", x + 82, 176); g.fillStyle = "#ffd23f"; g.fillText("HEIGHT", x + 82, 176); g.restore(); });
  // the fuel bar (FUEL, an orange bar that empties), low in the frame
  const fuelBar = (f, a = 1, y = H * 0.905) => a > 0 && draw((g) => { const w = 520, x0 = W / 2 - w / 2 + 70; g.save(); g.globalAlpha = a; g.font = "400 56px 'Luckiest Guy'"; g.textAlign = "right"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 13; g.strokeStyle = "#1d2440"; g.strokeText("FUEL", x0 - 22, y + 4); g.fillStyle = "#ffffff"; g.fillText("FUEL", x0 - 22, y + 4);
    g.fillStyle = "rgba(255,255,255,.92)"; g.beginPath(); g.roundRect(x0, y - 28, w, 56, 28); g.fill(); const lo = f > 0 && f < 0.25 && Math.sin(TT * 25) > 0; const gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, "#ff5a1f"); gr.addColorStop(1, "#ffb52e");
    if (f > 0) { g.save(); g.beginPath(); g.roundRect(x0, y - 28, w, 56, 28); g.clip(); g.fillStyle = lo ? "#ffe0a0" : gr; g.fillRect(x0, y - 28, w * clamp(f), 56); g.restore(); } g.beginPath(); g.roundRect(x0, y - 28, w, 56, 28); g.lineWidth = 8; g.strokeStyle = "#1d2440"; g.stroke(); g.restore(); });
  // feathers bursting from a point (age a seconds), drifting down and rocking
  const feathers = (p, a, n = 12, spread = 1, seed = 1) => { if (a < 0 || a > 3.2) return; draw((g) => { const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < n; i++) { const h1 = hsh(i, seed), h2 = hsh(i, seed, 2), an = h1 * TAU, sp = (160 + 260 * h2) * spread, k = 1 - Math.exp(-a * 3);
      const fx = x + Math.cos(an) * sp * k + Math.sin(a * 3 + i) * 30 * a, fy = y + Math.sin(an) * sp * k * 0.7 + a * a * 40 + a * 30, s = 34 * (0.7 + 0.5 * hsh(i, seed, 3)) * spread, al = clamp((3.2 - a) / 0.6);
      g.save(); g.globalAlpha = al; g.translate(fx, fy); g.rotate(Math.sin(a * 4 + i) * 0.7 + i); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.2, -s * 0.45, s, 0); g.quadraticCurveTo(-s * 0.2, s * 0.45, -s, 0); g.fillStyle = i % 4 ? "#ffffff" : "#ece6da"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#1d1b1f"; g.stroke();
      g.beginPath(); g.moveTo(-s * 1.15, 0); g.lineTo(s * 0.75, 0); g.lineWidth = 3; g.stroke(); g.restore(); } g.restore(); }); };
  // the foreground drift and feathers lying on the snow around a snowbank spot
  const snowFront = (spot, dp, seed = 1, n = 7) => { drift.visible = true; drift.position.copy(spot).add(dp);
    draw((g) => { for (let i = 0; i < n; i++) { const q = spot.clone().add(V((hsh(i, seed) - 0.5) * 1.4, 0.02, 0.25 + hsh(i, seed, 2) * 0.8)); const [x, y] = kit.toScreen(q), sc = 30 * (0.7 + 0.6 * hsh(i, seed, 3));
      g.save(); g.translate(x, y); g.scale(1, 0.55); g.rotate(hsh(i, seed, 4) * TAU); g.beginPath(); g.moveTo(-sc, 0); g.quadraticCurveTo(-sc * 0.2, -sc * 0.45, sc, 0); g.quadraticCurveTo(-sc * 0.2, sc * 0.45, -sc, 0); g.fillStyle = i % 3 ? "#ffffff" : "#ece6da"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#1d1b1f"; g.stroke();
      g.beginPath(); g.moveTo(-sc * 1.15, 0); g.lineTo(sc * 0.75, 0); g.lineWidth = 3; g.stroke(); g.restore(); }
      // on the drift itself: a few bigger feathers stuck in the snow and glints of light
      for (let i = 0; i < (n ? 4 : 0); i++) { const q = drift.position.clone().add(V(-1.2 + i * 0.8 + (hsh(i, seed, 5) - 0.5) * 0.3, 0.24 + 0.06 * hsh(i, seed, 6), 0.05)); const [x, y] = kit.toScreen(q), sc = 58;
        g.save(); g.translate(x, y); g.rotate(-0.6 + hsh(i, seed, 7) * 1.2); g.beginPath(); g.moveTo(-sc, 0); g.quadraticCurveTo(-sc * 0.2, -sc * 0.45, sc, 0); g.quadraticCurveTo(-sc * 0.2, sc * 0.45, -sc, 0); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#1d1b1f"; g.stroke(); g.beginPath(); g.moveTo(-sc * 1.15, 0); g.lineTo(sc * 0.75, 0); g.lineWidth = 3.5; g.stroke(); g.restore(); }
      for (let i = 0; i < 9; i++) { const q = drift.position.clone().add(V(-1.5 + 3 * hsh(i, seed, 8), 0.12 + 0.18 * hsh(i, seed, 9), 0.2)); const [x, y] = kit.toScreen(q), tw = 0.5 + 0.5 * Math.sin(TT * 3 + i * 1.7), r = 24 * tw;
        g.save(); g.translate(x, y); g.fillStyle = "#ffffff"; g.strokeStyle = "#9ab8e8"; g.lineWidth = 3; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? r * 0.3 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.stroke(); g.restore(); } }); };
  // a burst of snow (white puffs) from a point
  const snowPuff = (p, a, r0 = 1, seed = 3) => { if (a < 0 || a > 1.2) return; draw((g) => { const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < 16; i++) { const an = Math.PI + hsh(i, seed) * Math.PI, sp = (120 + 220 * hsh(i, seed, 2)) * r0, k = 1 - Math.exp(-a * 4), px = x + Math.cos(an) * sp * k, py = y + Math.sin(an) * sp * k * 0.8 + a * a * 260;
      g.globalAlpha = clamp((1.2 - a) / 0.5); g.beginPath(); g.arc(px, py, (18 + 26 * hsh(i, seed, 3)) * r0 * (1 - a * 0.4), 0, TAU); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#9ab0d0"; g.stroke(); } g.restore(); }); };
  // stars circling a dazed head
  const dazeStars = (p, lt) => draw((g) => { const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < 3; i++) { const an = lt * 4 + i * TAU / 3, sx = x + Math.cos(an) * 110, sy = y - 20 + Math.sin(an) * 30; g.beginPath(); for (let j = 0; j < 10; j++) { const b = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 11 : 26; g.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } g.closePath(); g.fillStyle = "#ffd23f"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#1d1b1f"; g.stroke(); } g.restore(); });
  const flash = (k) => k > 0 && draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  // speed lines streaming past (the climb)
  const streaks = (k, lt, col = "#ffffff", vert = true) => k > 0.02 && draw((g) => { g.save(); g.lineCap = "round"; for (let i = 0; i < 24; i++) { const ph = (lt * 2.2 + hsh(i, 3)) % 1, xx = hsh(i, 5) * W, yy = -200 + ph * (H + 400), len = 180 + 260 * hsh(i, 7);
    g.globalAlpha = k * 0.5 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 9); g.beginPath(); if (vert) { g.moveTo(xx, yy); g.lineTo(xx, yy + len); } else { g.moveTo(yy * 0.56, xx * 1.78); g.lineTo(yy * 0.56 - len, xx * 1.78); } g.stroke(); } g.restore(); });
  // the game's results card (the Day 1 run, from the game's own physics with the starting gear: see the report)
  const results = (a, y0 = 250) => a > 0 && draw((g) => { const w = 900, x0 = (W - w) / 2, rows = [["Distance", "38 m", 10], ["Height", "41 m", 1], ["Top speed", "70 km/h", 13], ["Air time", "3.2 s", 5], ["Coins grabbed", "4", 4]], h = 150 + rows.length * 84 + 110, k = eo(clamp(a / 0.3));
    g.save(); g.translate(W / 2, y0 + h / 2); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.translate(-W / 2, -(y0 + h / 2)); g.globalAlpha = clamp(a / 0.15);
    g.fillStyle = "#1d2440"; g.beginPath(); g.roundRect(x0, y0 + 14, w, h, 40); g.fill(); g.fillStyle = "#f7fbff"; g.beginPath(); g.roundRect(x0, y0, w, h, 40); g.fill(); g.lineWidth = 7; g.strokeStyle = "#1d2440"; g.stroke();
    g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = "#1d2440"; g.font = "400 82px 'Luckiest Guy'"; g.fillText("Day 1 done!", x0 + 44, y0 + 82); g.textAlign = "right"; g.font = "900 40px Nunito"; g.fillStyle = "#56607e"; g.fillText("Not bad at all!", x0 + w - 44, y0 + 80);
    let total = 0; rows.forEach(([n, v, c], i) => { const ri = clamp((a - 0.25 - i * 0.15) / 0.25); if (ri <= 0) return; const y = y0 + 170 + i * 84; g.globalAlpha = ri; g.textAlign = "left"; g.font = "900 46px Nunito"; g.fillStyle = "#1d2440"; g.fillText(n, x0 + 44 - (1 - ri) * 20, y);
      const nw = g.measureText(n).width; g.font = "800 40px Nunito"; g.fillStyle = "#56607e"; g.fillText(v, x0 + 64 + nw, y + 2); g.textAlign = "right"; g.font = "400 54px 'Luckiest Guy'"; g.fillStyle = "#1d2440"; const cv = Math.round(c * eo(clamp((a - 0.25 - i * 0.15) / 0.6))); total += cv; g.fillText("+" + cv, x0 + w - 104, y + 4); coinIcon(g, x0 + w - 66, y, 22);
      g.globalAlpha = 1; g.setLineDash([10, 10]); g.strokeStyle = "#c6d6ea"; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 + 40, y + 42); g.lineTo(x0 + w - 40, y + 42); g.stroke(); g.setLineDash([]); });
    const ty = y0 + 170 + rows.length * 84 + 20; g.globalAlpha = 1; g.fillStyle = "#1d2440"; g.fillRect(x0 + 40, ty - 22, w - 80, 7); g.textAlign = "left"; g.font = "400 58px 'Luckiest Guy'"; g.fillText("Total", x0 + 44, ty + 40);
    g.textAlign = "right"; g.font = "400 76px 'Luckiest Guy'"; g.fillStyle = "#2fb36a"; g.fillText("+" + Math.round(33 * eo(clamp((a - 0.4) / 1.1))), x0 + w - 104, ty + 44); coinIcon(g, x0 + w - 62, ty + 38, 28); g.restore(); });

  // ------------------------------------------------------------------ props
  const PR = G.props;
  const putCoin = (i, p, lt, seen = true, sc = 0.5) => { const c = PR.coins[i]; c.visible = seen; c.scale.setScalar(sc); c.position.copy(p); c.rotation.y = lt * 3 + i; return c; };
  const R0 = (o = {}) => ({ fx: { vignette: 0.22, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.79, exposure: o.exposure });
  // the kid's monitor: the game at the given height
  function drawScreen(m, lt) {
    const g = scrC.getContext("2d"), w = 840, h = 500, s = G.set ? null : null; void s;
    const top = new THREE.Color(), mid = new THREE.Color(), bot = new THREE.Color(); { const sk = skyCols(m); top.copy(sk.top); mid.copy(sk.mid); bot.copy(sk.bot); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#" + top.getHexString()); gr.addColorStop(0.55, "#" + mid.getHexString()); gr.addColorStop(1, "#" + bot.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { const x = hsh(i, 1) * w, y = (hsh(i, 2) * h + lt * 260) % h; g.globalAlpha = clamp((m - 1300) / 1400) * (0.5 + 0.5 * hsh(i, 3)); g.fillRect(x, y, 3, 3); } g.globalAlpha = 1;
    g.save(); g.translate(w * 0.5, h * 0.55); g.rotate(-1.1);
    for (let i = 0; i < 3; i++) { g.fillStyle = ["#ff7a2a", "#ffd23f", "#fff8d8"][i]; g.beginPath(); g.ellipse(-70 + i * 14 - Math.sin(lt * 40) * 4, 0, 60 - i * 16, 18 - i * 5, 0, 0, TAU); g.fill(); }
    g.fillStyle = "#f4f6fa"; g.strokeStyle = "#1d2440"; g.lineWidth = 5; g.beginPath(); g.roundRect(-40, -10, 70, 22, 10); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, 30, 26, 0, 0, TAU); g.fillStyle = "#fbfbf7"; g.fill(); g.stroke(); g.beginPath(); g.arc(24, 18, 20, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#ee3340"; g.beginPath(); g.arc(22, 40, 8, 0, TAU); g.fill(); g.fillStyle = "#ffb02e"; g.beginPath(); g.moveTo(42, 22); g.lineTo(56, 18); g.lineTo(42, 12); g.fill(); g.restore();
    g.font = "900 58px Nunito"; g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.roundRect(20, 18, 380, 80, 18); g.fill(); g.fillStyle = "#1d2440"; g.fillText(fmt(m) + " m", 40, 80);
    g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.roundRect(w / 2 - 130, h - 46, 260, 26, 13); g.fill(); g.fillStyle = "#ff7a2a"; g.beginPath(); g.roundRect(w / 2 - 128, h - 44, 256 * clamp(0.7 - lt * 0.12), 22, 11); g.fill();
    N.stex.needsUpdate = true;
  }
  const skyCols = (m) => { const S = [["#3d9bf0", "#7cc4ff", "#d4efff", 0], ["#347fe0", "#6fb4f7", "#bfe4ff", 300], ["#5563cf", "#c58fd0", "#ffc98a", 750], ["#3a2f8e", "#b1589b", "#ff8a5c", 1200], ["#141c5c", "#34469a", "#7a7fd0", 1800], ["#060927", "#121a52", "#2c3a88", 2800], ["#02030b", "#060920", "#101845", 4000]];
    let i = 0; while (i < S.length - 2 && m > S[i + 1][3]) i++; const A = S[i], B = S[i + 1], t = clamp((m - A[3]) / (B[3] - A[3])); const C = (k) => new THREE.Color(A[k]).lerp(new THREE.Color(B[k]), t); return { top: C(0), mid: C(1), bot: C(2) }; };

  // ------------------------------------------------------------------ the shots
  const gear0 = { sled: 0, wing: 0, rocket: 0 }, gear1 = { sled: 1, wing: 1, rocket: 0 }, gearSoda = { sled: 1, wing: 1, rocket: 1, tank: 0 };
  const gearMid = { sled: 2, wing: 3, rocket: 3, tank: 3 }, gearMega = { sled: 4, wing: 5, rocket: 6, tank: 7, helmet: true };
  const SH = {
    // 1-2. (a chicken falls out of the sky into the snowbank: BONK, feathers, legs up) Deep in the snowy mountains lives
    // Nugget, a chicken with one dream. (she pops out, snow on her head) / Space. (she looks up; the pale Moon)
    hook(lt, sh) {
      const cam = use(G); G.setAlt(0, { moon: 0.85, moonR: 0.09 }); G.setRamp(0); const D = sh.dur, hit = 0.62, po = Math.max(hit + 0.8, sh.L("h1") + 1.3), up = sh.L("h2") - 0.35;
      const spot = V(9, G.heightAt(9, 1.2), 1.2); G.focus(spot, 14);
      const k = ease(clamp((lt - up) / 0.9));
      const cp = V(spot.x + lerp(0.5, 0.9, k), spot.y + lerp(0.4, 0.45, k), spot.z + lerp(3.1, 3.8, k)), lk = spot.clone().add(V(lerp(0, 0.2, k), lerp(0.42, 1.2, k), 0));
      aimC(cam, cp, lk, lerp(38, 50, k)); if (lt > hit && lt < hit + 0.35) shake(cam, 0.06 * (1 - (lt - hit) / 0.35), lt); hand(cam, 0.015, lt); cam.updateMatrixWorld(); G.frame(cam, { moonDir: V(-0.03, 0.42, -0.9) });
      if (lt < hit) { const u = lt / hit, p = spot.clone().add(V(lerp(-0.7, 0, u), lerp(1.9, 0.2, u * u), 0)); NUG(p, -1.2, { ...gear0, expr: "shock", spin: lt * 9, flap: 1, tuck: 1 }); }
      else if (lt < po) { const w = Math.sin(lt * 17) * 0.12; NUG(spot.clone().add(V(0, -0.02, 0)), 0, { ...gear0, expr: "dazed", roll: Math.PI + w, run: 1, noRoll: true }); }
      else { const u = clamp((lt - po) / 0.35), p = spot.clone().add(V(0, lerp(-0.3, 0.38, back(u)), 0)); NUG(p, 0, { ...gear0, expr: lt > up ? "awe" : u < 1 ? "shock" : "neutral", look: lt > up ? [0.5, 1] : [0, 0], dir: lt > up ? 1 : -1, roll: 0, ground: spot.y }); }
      snowPuff(spot.clone().add(V(0, 0.3, 0)), lt - hit, 1.2); feathers(spot.clone().add(V(0, 0.4, 0)), lt - hit, 14, 1.1, 5); pop("BONK!", "#ff7a6a", lt - hit, W * 0.5, H * 0.3, 170);
      if (lt > po) snowPuff(spot.clone().add(V(0, 0.45, 0)), lt - po, 0.7, 9);
      snowFront(spot, V(0.2, -0.12, 1.5), 3, lt > hit ? 7 : 0);
      const wn = wordAt(sh, "h1", /^nugget/i, 0.55); if (lt > wn - 0.05 && lt < up) label(spot.clone().add(V(0, 1.25, 0)), "NUGGET", (lt - wn) / 0.4, "#ffd23f", 110);
      return R0({ capY: H * 0.87, post: dofTo(spot, 0.0006, 0.007) });
    },

    // 3. This is Cluck Launch. Day one. (the whole mountain, the little Bunny Hill ramp, the valley and the farm; the
    // game's logo, then DAY 1)
    title(lt, sh) {
      const cam = use(G); G.setAlt(0); G.setRamp(0); const D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(-4, 4, 0), 30);
      aimC(cam, V(lerp(26, 20, k), lerp(14, 9, k), lerp(34, 27, k)), V(lerp(2, -2, k), lerp(4.5, 4.2, k), 0), 42); cam.updateMatrixWorld(); G.frame(cam);
      const st = onRamp(0, 0.5); NUG(st.p.clone().add(V(-0.6, 0.0, 0)), 0, { ...gear0, expr: "determined" });
      const dl = wordAt(sh, "s1", /^day/i, 0.7);
      draw((g) => { const a = clamp(lt / 0.3), s1 = 0.6 + 0.4 * back(clamp(lt / 0.4)), s2 = 0.6 + 0.4 * back(clamp((lt - 0.15) / 0.4)); if (a <= 0) return;
        g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.translate(W / 2, H * 0.17); g.save(); g.scale(s1, s1); g.rotate(-0.07); g.font = "400 170px 'Luckiest Guy'"; g.lineWidth = 30; g.strokeStyle = "#1d2440"; g.fillStyle = "#1d2440"; g.fillText("CLUCK", 0, 14); g.strokeText("CLUCK", 0, 0); g.fillStyle = "#ffffff"; g.fillText("CLUCK", 0, 0); g.restore();
        g.save(); g.translate(0, 160); g.scale(s2, s2); g.rotate(0.035); g.font = "400 190px 'Luckiest Guy'"; const w1 = g.measureText("LAUNCH").width, w2 = g.measureText("!").width; g.textAlign = "left"; const x0 = -(w1 + w2) / 2; g.lineWidth = 32; g.strokeStyle = "#1d2440"; g.fillStyle = "#1d2440"; g.fillText("LAUNCH!", x0, 16);
          g.strokeText("LAUNCH!", x0, 0); g.fillStyle = "#ffd23f"; g.fillText("LAUNCH", x0, 0); g.fillStyle = "#e8362f"; g.fillText("!", x0 + w1, 0); g.restore(); g.restore(); });
      if (lt > dl - 0.05) label(st.p.clone().add(V(-0.6, 1.4, 0)), "DAY 1", (lt - dl) / 0.4, "#ffffff", 100);
      return R0();
    },

    // 4. Her sled is her belly. Her wings do not fly. (at the top of the Bunny Hill: lying on her belly; then the Tiny
    // Wings flapping like mad, and nothing)
    gear(lt, sh) {
      const cam = use(G); G.setAlt(0); G.setRamp(0); G.ramps[0].userData.flag.visible = false; const D = sh.dur, k = ease(clamp(lt / D)), st = onRamp(0, 1.2, 0.32), p = st.p; G.focus(p, 6);
      aimC(cam, p.clone().add(V(lerp(1.2, 0.9, k), lerp(0.9, 0.8, k), lerp(6.0, 5.4, k))), p.clone().add(V(0.1, 0.35, 0)), 40); hand(cam, 0.008, lt); cam.updateMatrixWorld(); G.frame(cam);
      const wb = wordAt(sh, "s2", /^belly/i, 0.35), ww = wordAt(sh, "s2", /^wings/i, 0.6), nf = wordAt(sh, "s2", /^fly/i, 0.9), flap = lt > ww - 0.1 ? sm(ww - 0.1, ww + 0.1, lt) : 0;
      NUG(p.clone().add(V(0, Math.abs(Math.sin(lt * 30)) * 0.02 * flap, 0)), st.a, { ...gear0, lying: true, expr: lt > nf + 0.15 ? "squint" : flap ? "determined" : "neutral", flap: flap * (lt < nf + 0.3 ? 1 : 0), dir: 1, ground: null });
      if (lt > wb - 0.05 && lt < ww - 0.05) label(p.clone().add(V(0, 0.5, 0)), "BELLY SLIDE", (lt - wb) / 0.4, "#ffd23f", 78, 0, -170);
      if (lt > ww - 0.05) label(p.clone().add(V(0, 0.5, 0)), "TINY WINGS", (lt - ww) / 0.4, "#ffffff", 78, 0, -170);
      if (flap > 0.5 && lt < nf + 0.3) kit.lines(p.clone().add(V(-0.1, 0.25, 0)), lt, 0.8);
      return R0({ post: dofTo(p, 0.0008, 0.008) });
    },

    // 5. She slides... she leaps... (tracking down the ramp on her belly, the snow spraying; off the lip: WHEEE! and the
    // flapping arc out over the valley; a coin or two on the way)
    slide(lt, sh) {
      const cam = use(G); G.setAlt(0); G.setRamp(0); const D = sh.dur, lp = Math.max(1.1, wordAt(sh, "s3", /^leaps/i, 0.6) - 0.15), len = R[0].len;
      let p, a; if (lt < lp) { const u = lt / lp, s = len * (0.04 + 0.96 * u * u); const q = onRamp(0, s, 0.32); p = q.p; a = q.a; } else { const f = fly((lt - lp) * 0.9, { v0: 3.9, lift: 0.1 }); p = f.p; a = f.a; }
      G.focus(p, 10);
      const sp = lt < lp ? 0 : lt - lp; aimC(cam, p.clone().add(V(lerp(-1.2, 0.8, clamp(lt / D)), 0.6 + sp * 0.3, 5.0 + sp * 0.6)), p.clone().add(V(0.6, 0.1, 0)), 44); hand(cam, 0.02, lt); cam.updateMatrixWorld(); G.frame(cam);
      NUG(p, a, { ...gear0, lying: lt < lp, expr: lt < lp ? "determined" : "happy", flap: lt > lp + 0.2 ? 1 : 0, tuck: lt > lp ? 1 : 0, ground: lt < lp ? null : G.heightAt(p.x, 0) });
      if (lt < lp) snowPuff(p.clone().add(V(-0.4, -0.2, 0)), (lt * 3) % 0.6, 0.35, Math.floor(lt * 5));
      pop("WHEEE!", "#ffd23f", lt - lp, W * 0.55, H * 0.3, 150, 1.3);
      for (let i = 0; i < 4; i++) { const f = fly(0.35 + i * 0.32, { v0: 3.9, lift: 0.1 }), got = lt - lp > 0.35 + i * 0.32; putCoin(i, f.p.clone().add(V(0, 0.1, 0)), lt, !got); if (got && lt - lp < 0.55 + i * 0.32) kit.sparkle(f.p, lt, 1, 50); }
      return R0();
    },

    // 6. (BONK! into the snow, feathers) Nature... is cruel. (stillness: her feet sticking up out of the snow, one
    // feather drifting down, the wind)
    cruel(lt, sh) {
      const cam = use(G); G.setAlt(0); G.setRamp(0); const spot = V(8.6, G.heightAt(8.6, 0), 0); G.focus(spot, 10); const ph = 0.55;
      if (lt < ph) { const u = lt / ph, p = spot.clone().add(V(lerp(-1.6, 0, u), lerp(1.4, 0.1, u), 0)); aimC(cam, spot.clone().add(V(0.6, 0.9, 5.6)), spot.clone().add(V(-0.4, 0.5, 0)), 42); cam.updateMatrixWorld(); G.frame(cam);
        NUG(p, -0.9, { ...gear0, expr: "shock", tuck: 1, flap: 1 }); }
      else { const l = lt - ph, k = ease(clamp(l / (sh.dur - ph))); aimC(cam, spot.clone().add(V(lerp(0.85, 0.7, k), lerp(0.4, 0.36, k), lerp(3.3, 2.9, k))), spot.clone().add(V(0, 0.4, 0)), 36); cam.updateMatrixWorld(); G.frame(cam); snowFront(spot, V(0.15, -0.12, 1.45), 8);
        NUG(spot.clone().add(V(0, -0.02, 0)), 0, { ...gear0, roll: Math.PI + Math.sin(l * 2) * 0.04, noRoll: true, run: l < 0.6 ? 1 - l / 0.6 : 0, expr: "dazed" });
        // one feather drifting down past her feet
        draw((g) => { const [x, y] = kit.toScreen(spot.clone().add(V(0.25, 1.25 - l * 0.32, 0))); const s = 36; g.save(); g.translate(x + Math.sin(l * 2.4) * 60, y); g.rotate(Math.sin(l * 2.4) * 0.6); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.2, -s * 0.45, s, 0); g.quadraticCurveTo(-s * 0.2, s * 0.45, -s, 0); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#1d1b1f"; g.stroke(); g.beginPath(); g.moveTo(-s * 1.15, 0); g.lineTo(s * 0.75, 0); g.lineWidth = 3; g.stroke(); g.restore(); }); }
      snowPuff(spot.clone().add(V(0, 0.3, 0)), lt - ph, 1.2, 11); feathers(spot.clone().add(V(0, 0.5, 0)), lt - ph, 12, 1, 8); pop("BONK!", "#ff7a6a", lt - ph, W * 0.5, H * 0.28, 170, 1.0);
      return R0({ capY: H * 0.89, fx: { vignette: 0.32 }, post: lt > ph ? dofTo(spot, 0.0008, 0.008) : {} });
    },

    // 7. But every flight earns coins. And coins buy gear. (the game's results card for that very flight; Nugget sits up
    // in the snow, dazed, stars round her head)
    coins(lt, sh) {
      const cam = use(G); G.setAlt(0); G.setRamp(0); const spot = V(8.6, G.heightAt(8.6, 0), 0); G.focus(spot, 10); const k = ease(clamp(lt / sh.dur));
      aimC(cam, spot.clone().add(V(lerp(0.55, 0.45, k), lerp(0.8, 0.75, k), lerp(3.5, 3.3, k))), spot.clone().add(V(0, 0.95, 0)), 40); cam.updateMatrixWorld(); G.frame(cam); snowFront(spot, V(0.1, -0.14, 1.35), 4, 5);
      NUG(spot.clone().add(V(0, 0.28, 0)), 0, { ...gear0, dir: -1, roll: 0.08, expr: "dazed", ground: spot.y });
      dazeStars(spot.clone().add(V(0.1, 0.85, 0)), lt);
      results(lt - 0.15, 210);
      return R0({ capY: H * 0.9, post: dofTo(spot, 0.0006, 0.007) });
    },

    // 8. A taller ramp. A lunch tray. Cardboard wings, held on with tape. (the shop, item by item: the Bunny Hill grows
    // into the Tall Ramp; the Lunch Tray slides under her; the Box Wings, taped on)
    shop(lt, sh) {
      const cam = use(G); G.setAlt(0); const D = sh.dur, w1 = wordAt(sh, "s6", /^lunch/i, 0.3) - 0.15, w2 = wordAt(sh, "s6", /^cardboard/i, 0.6) - 0.15;
      if (lt < w1) { const k = ease(clamp(lt / w1)), grow = lt > 0.35; G.setRamp(grow ? 1 : 0); G.focus(V(-6, 4, 0), 20); const sc = grow ? 0.75 + 0.25 * back(clamp((lt - 0.35) / 0.35)) : 1;
        G.ramps[1].scale.set(1, sc, 1); aimC(cam, V(lerp(14, 12, k), lerp(7, 6.5, k), lerp(19, 17, k)), V(-4.5, 4.6, 0), 42); cam.updateMatrixWorld(); G.frame(cam);
        const st = onRamp(grow ? 1 : 0, 0.5); NUG(st.p.clone().add(V(-0.5, (grow ? sc - 1 : 0) * st.p.y, 0)), 0, { ...gear0, expr: "awe", look: [0.3, 0.4] });
        if (grow) { tag("TALL RAMP", "25", (lt - 0.35) / 0.4, W / 2, H * 0.2); kit.burst(st.p.clone().add(V(-0.5, 0.3, 0)), clamp((lt - 0.35) / 0.5), 120); } }
      else { G.setRamp(1); G.ramps[1].scale.set(1, 1, 1); G.ramps[1].userData.flag.visible = false; const st = onRamp(1, 0.9, 0.45), p = st.p.clone().add(V(-0.2, 0.05, 0)); G.focus(p, 6); const seg2 = lt > w2, l = seg2 ? lt - w2 : lt - w1, k = ease(clamp(l / 1.4));
        aimC(cam, p.clone().add(V(lerp(1.3, 1.0, k), lerp(0.9, 0.85, k), lerp(5.8, 5.3, k))), p.clone().add(V(0.05, 0.4, 0)), 40); hand(cam, 0.006, lt); cam.updateMatrixWorld(); G.frame(cam);
        const tray = seg2 ? 1 : sm(0, 0.25, l), wings = seg2 ? sm(0, 0.2, l) : 0;
        NUG(p.clone().add(V(0, (1 - tray) * 0.06, 0)), st.a, { sled: tray > 0.5 ? 1 : 0, lying: tray <= 0.5, wing: wings > 0.5 ? 1 : 0, rocket: 0, expr: seg2 ? "happy" : "determined", flap: seg2 && l > 0.4 && l < 1.2 ? 0.6 : 0, dir: 1 });
        if (!seg2) { tag("LUNCH TRAY", "20", l / 0.4, W / 2, H * 0.2); kit.burst(p.clone().add(V(0, -0.3, 0)), clamp(l / 0.45), 90); }
        else { tag("BOX WINGS", "35", l / 0.4, W / 2, H * 0.2, "Cardboard wings held on with tape."); kit.burst(p.clone().add(V(-0.2, 0.3, 0)), clamp(l / 0.45), 110); } }
      return R0({ post: lt >= w1 ? dofTo(onRamp(1, 0.9).p, 0.0008, 0.008) : {} });
    },

    // 9. And her first rocket: a soda bottle. (the bottle on her back, the shop tag; off the Tall Ramp's lip with a
    // fizzing jet of foam: FIZZ!, the fuel (the Small Can, 1.2 s) running out)
    soda(lt, sh) {
      const cam = use(G); G.setAlt(0); G.setRamp(1); const D = sh.dur, sb = wordAt(sh, "s7", /^soda/i, 0.6) - 0.1, go = Math.max(sb + 0.5, D - 1.25);
      if (lt < go) { G.ramps[1].userData.flag.visible = false; const st = onRamp(1, 0.9, 0.45), p = st.p.clone().add(V(-0.2, 0.05, 0)); G.focus(p, 6); const k = ease(clamp(lt / go));
        aimC(cam, p.clone().add(V(lerp(0.9, 0.6, k), lerp(0.9, 0.85, k), lerp(5.8, 5.2, k))), p.clone().add(V(-0.1, 0.4, 0)), 40); cam.updateMatrixWorld(); G.frame(cam);
        const sh2 = lt > sb ? Math.sin(lt * 40) * 0.015 * sm(sb, sb + 0.2, lt) : 0;
        NUG(p.clone().add(V(sh2, 0, 0)), st.a, { ...gearSoda, rocket: lt > sb - 0.15 ? 1 : 0, expr: lt > sb ? "determined" : "neutral", dir: 1 });
        if (lt > sb - 0.1) tag("SODA BOTTLE", "50", (lt - sb + 0.1) / 0.4, W / 2, H * 0.2, "Shake it up and point it backward. Fizz!"); }
      else { const l = lt - go, f = fly(l * 1.0, { v0: 5.2, thrust: 2.4, burn: 1.2, nose: 0.75, lift: 0.1 }); G.focus(f.p, 12);
        aimC(cam, f.p.clone().add(V(-0.4, 0.2, 6.5)), f.p.clone().add(V(0.6, 0.3, 0)), 46); shake(cam, 0.015, lt); cam.updateMatrixWorld(); G.frame(cam);
        NUG(f.p, f.a, { ...gearSoda, expr: "happy", fire: l < 1.2 ? 1 : 0, tuck: 1 }); pop("FIZZ!", "#7ce35a", l - 0.05, W * 0.6, H * 0.3, 150, 1.0);
        fuelBar(clamp(1 - l / 1.2), 1); }
      return R0({ post: lt < go ? dofTo(onRamp(1, 0.9).p, 0.0008, 0.008) : {} });
    },

    // 10. Day after day, she flew higher. (three flights, each new piece of gear named: FIREWORK PACK, HANG GLIDER, TWIN
    // BOOSTERS; the height meter climbing 90, 170, 260 m)
    higher(lt, sh) {
      const cam = use(G); G.setRamp(2); const D = sh.dur, seg = Math.min(2, Math.floor(lt / (D / 3))), l = lt - seg * D / 3, d = D / 3;
      const gearS = [{ sled: 2, wing: 1, rocket: 2, tank: 1 }, { sled: 2, wing: 3, rocket: 2, tank: 1 }, { sled: 2, wing: 3, rocket: 3, tank: 3 }][seg], alt0 = [70, 140, 220][seg], alt1 = [95, 175, 265][seg];
      const m = lerp(alt0, alt1, l / d); G.setAlt(m);
      const p = V(30 + seg * 25 + l * 9, gy(m), 0), a = 0.5 + 0.2 * Math.sin(l * 2); G.focus(p, 14);
      const side = [1, -1, 1][seg]; aimC(cam, p.clone().add(V(side * -1.2, [-0.6, 1.0, -1.2][seg], [5.4, 4.8, 5.8][seg])), p.clone().add(V(0.4, 0.2, 0)), 46); hand(cam, 0.03, lt); cam.updateMatrixWorld(); G.frame(cam);
      NUG(p, a, { ...gearS, expr: "happy", fire: 1, tuck: 1 });
      const names = [["FIREWORK PACK", "220"], ["HANG GLIDER", "450"], ["TWIN BOOSTERS", "650"]][seg]; tag(names[0], names[1], l / 0.3, W / 2 + 60, H * 0.3);
      for (let i = 0; i < 5; i++) { const cp = p.clone().add(V(1.2 + i * 0.7 - l * 9 * 0.0, Math.sin(i) * 0.3, 0)); putCoin(i, cp.add(V(-l * 2, 0, 0)), lt, l < 0.2 + i * 0.12); }
      meter(m, 1); streaks(0.5, lt);
      return R0({ capY: H * 0.79 });
    },

    // 11. Cloud Land. (up through the cloud band: NEW PLACE! Cloud Land; a pink boing cloud: BOING!; balloons and coins)
    clouds(lt, sh) {
      const cam = use(G); G.setRamp(2); const D = sh.dur, bo = Math.min(D * 0.55, 0.9), m = lerp(285, 340, clamp(lt / D)); G.setAlt(m);
      const base = V(140, gy(300), 0), bc = base.clone().add(V(0.9, -0.5, -0.3));
      let p, a; if (lt < bo) { const u = lt / bo; p = base.clone().add(V(lerp(-0.7, 0.9, u), lerp(-2.4, -0.05, eo(u)), 0)); a = lerp(0.9, -0.5, u); } else { const u = (lt - bo); p = bc.clone().add(V(0.1 + u * 0.5, 0.5 + u * 2.2 - u * u * 1.0, 0.4)); a = Math.atan2(2.2 - 2.0 * u, 0.5); }
      G.focus(base, 16); const b = PR.boings[0]; b.visible = true; b.position.copy(bc); const sq = lt > bo ? Math.sin(clamp((lt - bo) / 0.35) * Math.PI) * 0.25 : 0; b.scale.set(0.38 * (1 + sq), 0.38 * (1 - sq), 0.38);
      PR.balloons.forEach((bl, i) => { if (i > 2) return; bl.visible = true; bl.position.copy(base.clone().add(V(-1.4 + i * 1.5, 1.4 + i * 0.35 + Math.sin(lt * 1.1 + i) * 0.1, -2.5 - i))); bl.scale.setScalar(0.6); });
      for (let i = 0; i < 5; i++) putCoin(i, base.clone().add(V(-1.2 + i * 0.45, -1.6 + i * 0.35, 0)), lt, p.x < base.x - 1.2 + i * 0.45, 0.35);
      const k = ease(clamp(lt / D)); aimC(cam, base.clone().add(V(lerp(-0.2, 0.9, k), lerp(-0.6, 0.2, k), 6.5)), base.clone().add(V(lerp(0.1, 0.9, k), lerp(-0.6, 0.4, k), 0)), 46); cam.updateMatrixWorld(); G.frame(cam);
      NUG(p, a, { ...gearMid, expr: lt > bo ? "happy" : "awe", fire: lt < bo ? 0 : 0, tuck: 1, flap: lt > bo ? 0.6 : 0 });
      zone("NEW PLACE!", "Cloud Land", lt - 0.05); pop("BOING!", "#ff9ad5", lt - bo, W * 0.5, H * 0.62, 150, 1.0);
      meter(m, 1);
      return R0({ capY: H * 0.79 });
    },

    // 12. The Sunset Sky. Then... a bird. (gliding through the sunset: NEW PLACE! Sunset Sky; an angry slate bird flaps in)
    sunset(lt, sh) {
      const cam = use(G); const D = sh.dur, m = lerp(920, 980, clamp(lt / D)); G.setAlt(m); const bw = wordAt(sh, "s10", /^bird/i, 0.85);
      const p = V(260 + lt * 4, gy(m), 0); G.focus(p, 16);
      const k = ease(clamp(lt / D)); aimC(cam, p.clone().add(V(lerp(0.2, 0.4, k), lerp(-0.3, 0.0, k), lerp(5.6, 4.6, k))), p.clone().add(V(-0.2, 0.25, 0)), 46); hand(cam, 0.02, lt); cam.updateMatrixWorld(); G.frame(cam);
      const th = wordAt(sh, "s10", /^then/i, 0.55);
      NUG(p, 0.08 + Math.sin(lt * 1.3) * 0.04, { ...gearMid, expr: lt > bw - 0.1 ? "shock" : "happy", tuck: 1 });
      const bd = PR.birds[0], bu = clamp((lt - th) / Math.max(0.3, bw - th + 0.25)); bd.visible = lt > th - 0.2; bd.position.copy(p.clone().add(V(lerp(2.0, 0.62, bu), lerp(1.2, 0.4, bu), 0.2))); bd.rotation.y = Math.PI; bd.scale.setScalar(0.5);
      zone("NEW PLACE!", "Sunset Sky", lt - 0.05, H * 0.225, Math.min(2.2, th - 0.1));
      if (lt > bw - 0.1) label(bd.position.clone().add(V(0, 0.8, 0)), "!", (lt - bw) / 0.3, "#ff7a6a", 120);
      meter(m, 1);
      return R0({ capY: H * 0.79 });
    },

    // 13. (BIRD BONK! feathers) Nature... is still cruel. (dusk: back in the snowbank, feet up; the bird lands on her foot)
    cruel2(lt, sh) {
      const cam = use(G); const ph = 0.6;
      if (lt < ph) { G.setAlt(985); const p = V(262, gy(985), 0); G.focus(p, 16); aimC(cam, p.clone().add(V(-0.2, 0.1, 4.6)), p.clone().add(V(0.3, 0.1, 0)), 46); shake(cam, 0.05 * clamp(1 - lt / ph), lt); cam.updateMatrixWorld(); G.frame(cam);
        const sp = lt * 14; NUG(p.clone().add(V(-lt * 0.6, -lt * 0.8, 0)), 0, { ...gearMid, expr: "dazed", spin: sp, tuck: 1 }); const bd = PR.birds[0]; bd.visible = true; bd.position.copy(p.clone().add(V(0.8 + lt * 2, 0.4 + lt, 0.2))); bd.rotation.y = 0; bd.scale.setScalar(0.65);
        feathers(p.clone().add(V(0.1, 0.2, 0)), lt, 16, 1.1, 21); pop("BIRD BONK!", "#ff7a6a", lt, W * 0.5, H * 0.3, 130, 1.0); flash(0.4 * (1 - lt / 0.2)); }
      else { G.setAlt(1050, { land: true, clouds: false, stars: 0.15 }); const l = lt - ph, spot = V(8.6, G.heightAt(8.6, 0), 0), k = ease(clamp(l / (sh.dur - ph))); G.focus(spot, 10); G.setRamp(2);
        aimC(cam, spot.clone().add(V(lerp(0.85, 0.7, k), lerp(0.45, 0.4, k), lerp(3.4, 3.0, k))), spot.clone().add(V(0, 0.5, 0)), 38); cam.updateMatrixWorld(); G.frame(cam); snowFront(spot, V(0.15, -0.12, 1.45), 12);
        NUG(spot.clone().add(V(0, -0.02, 0)), 0, { ...gear0, roll: Math.PI, noRoll: true, expr: "dazed" });
        const bd = PR.birds[0], land = clamp(l / 0.9); bd.visible = true; bd.scale.setScalar(0.42); bd.rotation.y = -0.4; bd.position.copy(spot.clone().add(V(lerp(1.0, 0.06, eo(land)), lerp(1.1, 0.6, eo(land)) + Math.sin(land * Math.PI) * 0.3, 0.05)));
        if (land >= 1) bd.userData.flap(0); }
      return R0({ capY: H * 0.89, fx: { vignette: 0.32 }, post: lt > ph ? dofTo(V(8.6, G.heightAt(8.6, 0) + 0.5, 0), 0.0008, 0.008) : {} });
    },

    // 14. Then came the Mega Rocket. Big enough for space. Almost. (the Sky Ramp towering up the mountain, dawn; Nugget
    // at the top in her Space Helmet with the Mega Rocket and Mega Tank; the shop's own words; her eye twitches)
    mega(lt, sh) {
      const cam = use(G); G.setAlt(0, { moon: 0 }); G.setRamp(3); const D = sh.dur, al = wordAt(sh, "s12", /^almost/i, 0.85) - 0.1, bg = wordAt(sh, "s12", /^big/i, 0.45) - 0.1;
      const st = { ...onRamp(3, 0, 0.45), a: 0 }, p = st.p.clone().add(V(-0.75, 0.0, 0)); G.ramps[3].userData.flag.visible = false;
      if (lt < bg) { const k = ease(clamp(lt / bg)); G.focus(p, 20); aimC(cam, p.clone().add(V(lerp(11, 6.5, k), lerp(-5, -2.2, k), lerp(14, 8.5, k))), p.clone().add(V(lerp(2.2, 0.9, k), lerp(-1.5, 0.2, k), 0)), 46); cam.updateMatrixWorld(); G.frame(cam, { moonDir: V(-0.5, 0.6, -0.6) });
        NUG(p, st.a, { ...gearMega, expr: "determined", size: 1.4 }); label(p.clone().add(V(0, 1.3, 0)), "SKY RAMP", (lt - 0.2) / 0.4, "#ffffff", 80); }
      else { const l = lt - bg, k = ease(clamp(l / (D - bg))); G.focus(p, 6); const close = lt > al ? ease(clamp((lt - al) / 0.35)) : 0;
        aimC(cam, p.clone().add(V(lerp(1.4, 0.7, close), lerp(0.9, 0.7, close), lerp(6.0, 3.4, close))), p.clone().add(V(lerp(-0.1, 0.12, close), lerp(0.35, 0.4, close), 0)), 40); hand(cam, 0.006, lt); cam.updateMatrixWorld(); G.frame(cam, { moonDir: V(-0.5, 0.6, -0.6) });
        NUG(p, st.a, { ...gearMega, expr: lt > al ? "squint" : "determined", dir: 1 });
        if (lt < al + 0.05) tag("MEGA ROCKET", "4,200", l / 0.35, W / 2, H * 0.19, "A rocket big enough for space. Almost.");
        if (lt > al) kit.sweat(p.clone().add(V(0.32, 0.55, 0)), lt, 1); }
      return R0({ post: lt > bg ? dofTo(p, 0.0008, 0.008) : {} });
    },

    // 15. Somewhere, a human child holds the space bar. (a bedroom at night, the game on the monitor: the kid's face in
    // its blue light; then the space bar, held down)
    kid(lt, sh) {
      const D = sh.dur, cut = wordAt(sh, "s13", /^holds/i, 0.5) - 0.15, m = 1500 + lt * 300; drawScreen(m, lt); kit.setTint(null);
      const cam = use(N); N.scrL.intensity = 2.6 + Math.sin(lt * 30) * 0.2;
      const kp = V(0.05, 0, 0.5);
      N.scene.updateMatrixWorld();
      if (lt < cut) { const k = ease(clamp(lt / cut)); N.chair.children[2].visible = false; aimC(cam, V(lerp(1.8, 1.6, k), lerp(1.6, 1.5, k), lerp(2.4, 2.15, k)), V(-0.32, 0.95, -0.2), 48); cam.updateMatrixWorld();
        kit.P(kid, { pos: kp, sit: 0.42, dir: 1, expr: "determined", look: [0, 0.1], armA: [0.9, 0.9], armB: [0.9, 0.9] }); handM.visible = false; }
      else { const l = lt - cut, k = ease(clamp(l / (D - cut))), sp = N.space.getWorldPosition(V(0, 0, 0)); aimC(cam, sp.clone().add(V(lerp(0.17, 0.15, k), lerp(0.4, 0.37, k), lerp(0.46, 0.42, k))), sp.clone().add(V(0, 0.0, -0.05)), 38); cam.updateMatrixWorld();
        const press = sm(0.1, 0.3, l); drawHand(press); handM.visible = true; handM.position.copy(sp.clone().add(V(-0.02, 0.03 - press * 0.012, 0.075))); handM.rotation.set(-Math.PI / 2 + 0.25, 0, Math.PI); N.space.position.y = 0.022 - press * 0.012;
        label(sp.clone().add(V(0, 0.15, 0)), "HOLD SPACE", (l - 0.25) / 0.4, "#ffd23f", 86, 0, -260); }
      return R0();
    },

    // 16. The edge of space... and at four thousand metres... (the launch, then the long climb: the sky going dark, the
    // stars coming out, the Earth curving away below; NEW PLACE! Edge of Space; the meter and the fuel running down)
    ascent(lt, sh) {
      const cam = use(G); G.setRamp(3); const D = sh.dur, lch = 0.55;
      if (lt < lch) { G.setAlt(0, { moon: 0.7, moonR: 0.07 }); const u = lt / lch, s = R[3].len * (0.78 + 0.22 * u), q = onRamp(3, s, 0.5), p = q.p; G.focus(p, 10);
        aimC(cam, p.clone().add(V(-2.2, 0.2, 5.2)), p.clone().add(V(0.6, 0.3, 0)), 50); shake(cam, 0.03, lt); cam.updateMatrixWorld(); G.frame(cam, { moonDir: V(-0.5, 0.6, -0.6) });
        NUG(p, q.a, { ...gearMega, expr: "determined", fire: 1 }); streaks(0.6, lt, "#ffffff", false); fuelBar(1, 1); meter(40, 1); return R0(); }
      const l = lt - lch, u = clamp(l / (D - lch)), m = lerp(2300, 3996, Math.pow(u, 0.8)); G.setAlt(m, { land: false });
      const p = V(400 + l * 6, gy(m), 0); G.focus(p, 12); const k = ease(u);
      aimC(cam, p.clone().add(V(lerp(-2.4, -1.4, k), lerp(-1.8, -1.0, k), lerp(5.2, 4.0, k))), p.clone().add(V(0.2, 0.6, 0)), lerp(50, 44, k)); shake(cam, 0.012 * (1 - u), lt); cam.updateMatrixWorld(); G.frame(cam);
      NUG(p, 1.05, { ...gearMega, expr: "determined", fire: 1, tuck: 1 });
      if (m > 3700) { const st = PR.ufo; st.visible = true; st.position.copy(p.clone().add(V(4.5 - l * 0.8, 3.5 - l * 0.3, -6))); st.scale.setScalar(0.8); }
      streaks(0.65 * (1 - u * 0.6), l * 1.6, "#ffffff"); meter(m, 1); fuelBar(clamp(0.62 - u * 0.6), 1);
      zone("NEW PLACE!", "Edge of Space", l - 0.1, H * 0.225, 1.9);
      return R0({ capY: H * 0.79 });
    },

    // 17. Space. (the game's own banner: YOU MADE IT TO / SPACE!; stars burst, the Earth below)
    space(lt, sh) {
      const cam = use(G); G.setAlt(4000, { land: false }); const p = V(420, gy(4000), 0); G.focus(p, 12); const k = ease(clamp(lt / sh.dur));
      aimC(cam, p.clone().add(V(lerp(0.4, 0.2, k), lerp(1.0, 0.8, k), lerp(4.6, 4.0, k))), p.clone().add(V(0, 0.3, 0)), 46); cam.updateMatrixWorld(); G.frame(cam);
      NUG(p.clone().add(V(0, Math.sin(lt * 1.5) * 0.05, 0)), 0, { ...gearMega, expr: "awe", look: [0.2, 0.3], roll: 0.15 + lt * 0.05, noRoll: false, dir: 1, tuck: 1 });
      
      flash(0.8 * (1 - lt / 0.3)); zone("YOU MADE IT TO", "SPACE!", lt - 0.05, H * 0.25, 9, 170);
      kit.sparkle(p.clone().add(V(0, 0.3, 0)), lt, 1, 260); meter(4000, 1);
      return R0({ capY: H * 0.79 });
    },

    // 18-19. (she celebrates) Next stop: the Moon. (she turns: the Moon; the sky keeps going: the game's next places,
    // the Moon at 12,000 m up to the Cosmic Egg at 65,000 m) / Nature... is nervous. (the Moon breaks into a sweat)
    moon(lt, sh) {
      const cam = use(G); G.setAlt(4300, { land: false, moon: 1, moonR: 0.12 }); const D = sh.dur, ns = sh.L("s16") - 0.2, nv = sh.L("s17"), p = V(424, gy(4010), 0); G.focus(p, 12);
      const k = ease(clamp((lt - ns + 0.3) / 0.6));
      aimC(cam, p.clone().add(V(lerp(0.2, -1.3, k), lerp(-0.6, -1.2, k), lerp(3.8, 4.6, k))), p.clone().add(V(lerp(0, 0.9, k), lerp(0.35, 1.7, k), 0)), lerp(44, 50, k)); cam.updateMatrixWorld();
      const md = V(0.42, 0.62, -0.66); G.frame(cam, { moonDir: md, moonScale: 1 });
      const cheer = lt < ns;
      NUG(p.clone().add(V(lerp(0.05, 0.75, k), lerp(0.1, 0.42, k) + (cheer ? Math.abs(Math.sin(lt * 7)) * 0.12 : 0), 0)), 0, { ...gearMega, expr: cheer ? "happy" : lt > nv ? "squint" : "awe", look: cheer ? [0, 0] : [0.6, 0.8], dir: 1, roll: 0.1, flap: cheer ? 1 : 0, tuck: 1 });
      if (cheer) kit.confetti(lt, clamp(1 - (lt - ns + 0.4) / 0.4));
      // the sky keeps going: the game's places past space (cluck-launch.html LAYERS), stacked up the right side
      const moonS = (() => { const q = cam.position.clone().addScaledVector(md.clone().normalize(), 2600); return kit.toScreen(q); })();
      const ladder = [["THE MOON", "12,000 m"], ["ASTEROID BELT", "20,000 m"], ["RINGED GIANT", "30,000 m"], ["STAR NEBULA", "45,000 m"], ["THE COSMIC EGG", "65,000 m"]];
      if (lt > ns) draw((g) => { ladder.forEach(([n, h], i) => { const a = clamp((lt - ns - 0.2 - i * 0.22) / 0.25); if (a <= 0) return; const y = i === 0 ? clamp(moonS[1] + 250, 600, 1100) : 480 - i * 88, x = W / 2 + 60;
          g.save(); g.globalAlpha = 1; const s = 0.6 + 0.4 * back(a); g.translate(x, y); g.scale(s, s); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `400 ${i ? 58 : 84}px 'Luckiest Guy'`; g.lineWidth = i ? 12 : 16; g.strokeStyle = "#1d2440";
          const tx = `${n}  ${h}`; g.strokeText(tx, 0, 0); g.fillStyle = i ? "#ffffff" : "#ffd23f"; g.fillText(tx, 0, 0); g.restore(); }); });
      if (lt > nv + 0.15) draw((g) => { const [mx, my] = moonS, k = eo(clamp((lt - nv - 0.15) / 0.3)); [[-150, -70, 1], [140, -10, 0.8]].forEach(([dx, dy, s], i) => { const ph = clamp((lt - nv - 0.15 - i * 0.25) / 1.4); if (ph <= 0) return; const sz = 46 * s * k;
        g.save(); g.translate(mx + dx, my + dy + ph * 60); g.beginPath(); g.moveTo(0, -sz * 1.6); g.bezierCurveTo(sz * 0.9, -sz * 0.4, sz, sz * 0.6, 0, sz); g.bezierCurveTo(-sz, sz * 0.6, -sz * 0.9, -sz * 0.4, 0, -sz * 1.6); g.fillStyle = "#8ad0ff"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#1d1b1f"; g.stroke();
        g.beginPath(); g.ellipse(-sz * 0.3, -sz * 0.1, sz * 0.15, sz * 0.3, 0.3, 0, TAU); g.fillStyle = "#ffffff"; g.fill(); g.restore(); }); });
      meter(4010, lt < ns ? 1 : 0, 4000);
      return R0({ capY: H * 0.87 });
    },
  };
  const XF = {};
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { TT = t; G.tick(t); G.hideProps(); nug.group.visible = false; handM.visible = false; G.ramps[1].scale.set(1, 1, 1); G.ramps.forEach((r) => r.userData.flag && (r.userData.flag.visible = true)); drift.visible = false; return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "FLY ALL THE WAY TO SPACE", chips: [["CLUCK LAUNCH", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^cluck/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
