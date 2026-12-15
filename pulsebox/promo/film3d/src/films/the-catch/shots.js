// THE CATCH. A campfire legend, told the way a legend is retold: they say that at the bottom of the Abyss Trench a giant
// sleeps (the game's own hint for its secret Mythic fish, the Void Leviathan). Nova (ten, yellow raincoat) swears she
// hooked it; round the fire, nobody believes her. How it went: Reel Legends, eight spots from the Sunny Pond to the
// Abyss Trench (a quick tour). The pond and a Twig Rod: hold to swing, let go to cast; a nibble is not a bite, wait for
// the big dip; the "!" pops: PERFECT HOOK; hold to reel and keep the fish in the green. Fish run, jump and dive: let go
// when they run or jump or the line snaps. Better rods, tougher lines, and the Legend Lure. Her first trip to the trench,
// something huge bit; it darted, she reeled too hard: SNAP! The line broke. Then one stormy night (her window and the
// game both flashing): she cast as far as she could; nibble, nibble, NOW: PERFECT HOOK. It thrashed, it darted, the
// tension hit the red; in slow motion she eases off, reels, eases off... and up it came: NEW FISH! the Void Leviathan,
// Mythic, 12.50 m. The twist, back at the campfire: it lives in her Fish Bowl now (the game puts every new catch in your
// aquarium). Every rule shown is the game's (public/games/reel-legends.html).
import * as THREE from "three";
import { createReelWorld, createCamp, createDen, makeFish, makeLeviathan, makeRod, makeBobber, makeLure, SPOTS, SPOT_IDS } from "../../sets/reelbay.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";
import { makeScreen } from "./screen.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const NOVA = { ...BIG, h: 0.98, headR: 0.29, bw: 0.44, bh: 0.38, top: "#ffd23f", bottom: "#2a4a8a", split: 0.34, pattern: "hoodie", patC: "#ffb020", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "ponytail", hairC: "#5a2e1a", freckles: true, brows: "#3a2016" };
const PALS = [
  { ...BIG, h: 1.14, headR: 0.29, bw: 0.52, bh: 0.5, top: "#2fd06a", bottom: "#3a3a4a", split: 0.3, pattern: "hoodie", patC: "#1a8a4a", shirt: "#f2f0ea", belt: "#1a1020", hat: "cap", hatC: "#3a6ab8", band: "#1a2a4a", hair: "tuft", hairC: "#2a2222", brows: "#1a1414" },
  { ...BIG, h: 1.04, headR: 0.29, bw: 0.46, bh: 0.44, top: "#a05aff", bottom: "#2a3a5a", split: 0.32, pattern: "stripes", patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: "headband", hatC: "#ff4d6d", band: "#ffffff", hair: "curly", hairC: "#1a1a2a", brows: "#1a1414" },
  { ...BIG, h: 0.92, headR: 0.28, bw: 0.42, bh: 0.36, top: "#ff8a3a", bottom: "#5a4a3a", split: 0.34, pattern: "tee", patC: "#ffffff", shirt: "#f2f0ea", belt: "#2a2020", hat: "none", hair: "bangs", hairC: "#c8783a", freckles: true, brows: "#8a4a1e" },
];
// the game's fish (reel-legends.html F(...)): Frogmouth Bass and Whisker Cat (Sunny Pond)
const BASS = ["#5a8a3a", "#e8e8b0", "#4a6a2a", "#2a4a1a"], CAT = ["#6a6a5a", "#d8d0b8", "#4a4a3a", "#3a3a2a"];

export async function makeShots(renderer, tl) {
  const G = createReelWorld(), camp = createCamp(), den = createDen();
  const rods = { twig: makeRod("twig"), oak: makeRod("oak"), carbon: makeRod("carbon"), titan: makeRod("titan"), star: makeRod("star") };
  Object.values(rods).forEach((r) => G.scene.add(r));
  const bob = makeBobber(); G.scene.add(bob); const lure = makeLure("legend"); G.scene.add(lure); const worm = makeLure("worm"); G.scene.add(worm);
  const bass = makeFish(BASS, { type: "classic", len: 0.48, pat: "hstripe", mouth: 1.4 }), cat = makeFish(CAT, { type: "catfish", len: 0.62, pat: "spots" }); G.scene.add(bass, cat);
  const lev = makeLeviathan(); G.scene.add(lev);
  // spray / splash drops and bubbles (points refilled per frame)
  const dotT = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const pool = (n, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotT, color: 0xffffff, transparent: true, depthWrite: false, sizeAttenuation: true })); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 6; G.scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v) { if (k >= n) return; geo.attributes.position.setXYZ(k++, v.x, v.y, v.z); }, done() { geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const spray = pool(3000, 0.12), bubbles = pool(600, 0.08);
  // a boat lamp that lights Nova at night
  const lampL = new THREE.PointLight(0xffd8a0, 0, 12, 1.5); G.scene.add(lampL);
  const flashL = new THREE.DirectionalLight(0xdfe8ff, 0); flashL.position.set(40, 80, -60); G.scene.add(flashL);
  celShade(G, { skip: (o) => !!o.userData.raw }); celShade(camp); celShade(den);
  // the leviathan's outline hull follows its moving surface: point it back at the live normals
  lev.traverse((o) => { if (o.isMesh && o.geometry.attributes.normal && o.geometry.index && o.geometry.attributes.uv && o.geometry.attributes.position.count > 2000) { o.geometry.setAttribute("onormal", o.geometry.attributes.normal); } });
  const scr = makeScreen(1280, 720), lapScr = makeScreen(960, 600); den.scrM.map = scr.tex; den.scrM.needsUpdate = true; camp.scrM.map = lapScr.tex; camp.scrM.needsUpdate = true;
  const sticks = [0, 1, 2].map(() => camp.stick());
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.28, 14), new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: 0.85 })); stump.position.set(0.02, 0.14, 2.6); stump.visible = false; camp.scene.add(stump);

  const kit = makeKit(tl, { G, camp, den }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, laughTears: 0, ...o });
  const nova = mk(NOVA, { res: 1.6 }), novaHi = mk(NOVA, { res: 3.2 }), pals = PALS.map((s) => mk(s, { res: 1.8 }));

  // ------------------------------------------------------------------ helpers
  const aimC = (cam, pos, look, fov) => { aim(cam, pos, look, fov); };
  // where the hands are on a drawn person (card space), as THE LAST PUTT works it out
  const handsAt = (c, armA, armB) => { const S = c.spec, hr = S.headR, bw = S.bw, bh = S.bh, legL = S.h - hr * 1.72 - bh, by = legL - 0.02, top = by + bh, shY = top - bh * 0.18, shX = bw * 0.44;
    const arm = (side, a) => { const L1 = bh * 0.42, L2 = bh * 0.4, sx = side * shX, ex = sx + side * Math.sin(a[0]) * L1, ey = shY - Math.cos(a[0]) * L1; return [ex + side * Math.sin(a[0] + a[1]) * L2, ey - Math.cos(a[0] + a[1]) * L2]; };
    const A = arm(-1, armA), B = arm(1, armB); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; };
  const dirTo = (from, to) => { const [ax] = kit.toScreen(from), [bx] = kit.toScreen(to); return bx >= ax ? 1 : -1; };
  // a fisher: posed (after the camera is set) holding `rod`; returns the hand and the rod tip
  const fisher = (c, feet, o = {}) => {
    const cam = kit.cur.camera, dir = o.dir ?? dirTo(feet, feet.clone().add(o.face || V(1, 0, 0))), armA = o.armA || [-1.05, -0.55], armB = o.armB || [0.95, 0.55];
    P(c, { pos: feet, dir, expr: o.expr || "determined", armA, armB, look: o.look || [0.6, -0.1], tint: o.tint, bounce: o.bounce || 0, sit: o.sit || 0, t: o.t, sweat: o.sweat || 0, laughTears: o.laughTears || 0, roll: o.roll || 0 });
    if (!o.rod) return { dir };
    const th = Math.atan2(cam.position.x - feet.x, cam.position.z - feet.z), R = V(Math.cos(th), 0, -Math.sin(th)), [hx, hy] = handsAt(c, armA, armB);
    const handW = feet.clone().addScaledVector(R, hx * dir).add(V(0, hy + (o.sit ? o.sit - (c.spec.h - c.spec.headR * 1.72 - c.spec.bh) : 0), 0));
    const r = rods[o.rod]; r.visible = true;
    const tip = r.userData.place({ hand: handW, dir: o.rodDir || V(0.55, 0.85, 0), len: o.len ?? 1.9, bend: o.bend || 0, pull: o.pull || null, end: o.end || null, sag: o.sag ?? 0.3, cam, w: o.lw ?? 0.008, lineCol: o.lineCol });
    return { dir, hand: handW, tip };
  };
  const hideProps = () => { Object.values(rods).forEach((r) => (r.visible = false)); bob.visible = lure.visible = worm.visible = false; bass.visible = cat.visible = lev.visible = false; spray.clear(); spray.done(); bubbles.clear(); bubbles.done(); G.clearRings(); lampL.intensity = 0; flashL.intensity = 0; G.setRain(false); G.setBolt(0); G.wm.uniforms.uDark.value = 0; sticks.forEach((s) => (s.visible = false)); stump.visible = false; };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, clamp(x + dx, 140, W - 140), y + dy, px * s, col, rot, clamp(k * 4)); });
  const inkAt = (text, x, y, k, col = "#ffffff", px = 80, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x, y, px * s, col, rot, clamp(k * 4)); });
  // a game-style banner (PERFECT HOOK!, SNAP!, RUN!): pops in, holds at full strength, fades at the end
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.25 ? Math.max(0, (dur - a) / 0.25) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = Math.min(k, f); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let w = g.measureText(text).width; if (w > W - 120) { const sc = (W - 120) / w; g.scale(sc, sc); } g.lineWidth = px * 0.22; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = "#ffffff"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5); g.globalAlpha = k * 0.5 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // the game's "!" over the bobber: a yellow disc, a dark "!", the green ring of the perfect-hook window shrinking in
  const bang = (p, k, win = 1, lt = 0) => k > 0 && kit.draw((g) => { const [x, y0] = kit.toScreen(p), y = y0 - 150 + Math.sin(lt * 20) * 6, s = (0.5 + 0.5 * eo(k * 4)) * (1 + Math.sin(lt * 16) * 0.08); g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = "#ffd23f"; g.strokeStyle = "#1a1a2a"; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 66, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#1a1a2a"; g.font = "900 100px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 0, 6);
    if (win > 0) { g.strokeStyle = "#5dff8f"; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 78 + win * 90, 0, TAU); g.stroke(); } g.restore(); });
  // the game's cast power bar (green -> yellow -> red, a white mark where the bubbly hot spot is)
  const powerBar = (p, a, x, y, mark = 0.62) => a > 0 && kit.draw((g) => { const bw = 70, bh = 420; g.save(); g.globalAlpha = a; g.fillStyle = "rgba(0,0,0,.6)"; rr(g, x - 10, y - 10, bw + 20, bh + 20, 22); g.fill();
    const gr = g.createLinearGradient(0, y + bh, 0, y); gr.addColorStop(0, "#5dff8f"); gr.addColorStop(0.6, "#ffd23f"); gr.addColorStop(1, "#ff5a3a"); g.fillStyle = gr; g.fillRect(x, y + bh * (1 - p), bw, bh * p);
    g.fillStyle = "#ffffff"; g.fillRect(x - 22, y + bh * (1 - mark) - 7, bw + 44, 14); g.strokeStyle = "#141018"; g.lineWidth = 3; g.strokeRect(x - 22, y + bh * (1 - mark) - 7, bw + 44, 14); g.restore(); });
  // the game's reel bar, drawn big: the water channel with the fish zone (green in the zone, gold just after a perfect hook,
  // orange-red while the fish runs), your marker, the catch progress on the left, the TENSION dial underneath, LET GO! / EASE OFF!
  const reelBar = (s, a, x0 = W - 330, y0 = H * 0.17, sc = 1) => a > 0 && kit.draw((g) => {
    const bw = 96 * sc, bh = 560 * sc, bx = x0, by = y0, Y = (v) => by + bh * (1 - v), hz = s.hz ?? 0.17;
    const fx0 = bx - 110 * sc, fw = bw + 150 * sc, fy0 = by - 90 * sc, fh = bh + 330 * sc;
    g.save(); g.globalAlpha = a; g.fillStyle = "rgba(8,22,44,.96)"; rr(g, fx0, fy0, fw, fh, 40 * sc); g.fill(); g.lineWidth = 6 * sc; g.strokeStyle = s.run || s.jump ? (Math.sin((s.t || 0) * 20) > 0 ? "#ff6a5a" : "#ffffff") : "rgba(160,220,255,.7)"; g.stroke();
    const wg = g.createLinearGradient(0, by, 0, by + bh); wg.addColorStop(0, "#3a9fd0"); wg.addColorStop(1, "#0a2a4a"); g.fillStyle = wg; rr(g, bx, by, bw, bh, 18 * sc); g.fill();
    g.save(); rr(g, bx, by, bw, bh, 18 * sc); g.clip(); g.fillStyle = "rgba(255,58,74,.45)"; g.fillRect(bx, by, bw, bh * 0.08);
    const zc = s.run ? "#ff7a5a" : s.boost ? "#ffe66a" : s.in === false ? "#ffd23f" : "#5dff8f", zy = Y(s.z + hz), zh = bh * hz * 2;
    g.fillStyle = zc; g.globalAlpha = a * 0.75; rr(g, bx + 5 * sc, zy, bw - 10 * sc, zh, 12 * sc); g.fill(); g.globalAlpha = a; g.strokeStyle = zc; g.lineWidth = 6 * sc; g.stroke();
    // the fish in the zone
    const fy = zy + zh / 2, fl = bw * 0.9; g.save(); g.translate(bx + bw / 2, fy); g.rotate(Math.sin((s.t || 0) * (s.run ? 18 : 7)) * 0.15); g.fillStyle = s.fishC || "#2a1a4a"; g.beginPath(); g.ellipse(0, 0, fl * 0.42, fl * 0.2, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-fl * 0.36, 0); g.lineTo(-fl * 0.56, -fl * 0.16); g.lineTo(-fl * 0.56, fl * 0.16); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(fl * 0.22, -fl * 0.04, fl * 0.06, 0, TAU); g.fill(); g.restore();
    g.restore();
    const my = Y(s.m); g.fillStyle = "#ffffff"; rr(g, bx - 18 * sc, my - 15 * sc, bw + 36 * sc, 30 * sc, 15 * sc); g.fill(); g.strokeStyle = "#1a2340"; g.lineWidth = 5 * sc; g.stroke(); g.fillStyle = "#1a2340"; g.fillRect(bx + bw / 2 - 18 * sc, my - 4 * sc, 36 * sc, 8 * sc);
    const px = bx - 76 * sc, pw = 30 * sc; g.fillStyle = "rgba(0,0,0,.55)"; rr(g, px, by, pw, bh, 15 * sc); g.fill(); const pg = g.createLinearGradient(0, by + bh, 0, by); pg.addColorStop(0, "#2ee6ff"); pg.addColorStop(1, "#5dff8f"); const ph = bh * clamp(s.prog); g.fillStyle = pg; rr(g, px, by + bh - ph, pw, Math.max(ph, 1), 15 * sc); g.fill();
    // the dial
    const cx = bx + bw / 2 - 30 * sc, cy = by + bh + 165 * sc, rad = 70 * sc, st = clamp(s.strain);
    g.lineWidth = 20 * sc; g.lineCap = "butt"; for (let i = 0; i < 20; i++) { const a0 = Math.PI + i / 20 * Math.PI; g.strokeStyle = i < 10 ? "#5dff8f" : i < 15 ? "#ffd23f" : "#ff3a4a"; g.globalAlpha = a * ((i + 0.5) / 20 <= st ? 1 : 0.22); g.beginPath(); g.arc(cx, cy, rad, a0 + 0.02, a0 + Math.PI / 20 - 0.02); g.stroke(); }
    g.globalAlpha = a; g.lineCap = "round"; const na = Math.PI + st * Math.PI + (st > 0.6 ? Math.sin((s.t || 0) * 50) * 0.05 : 0); g.strokeStyle = "#ffffff"; g.lineWidth = 7 * sc; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(na) * rad * 0.95, cy + Math.sin(na) * rad * 0.95); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(cx, cy, 10 * sc, 0, TAU); g.fill();
    g.font = `900 ${32 * sc}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "top"; g.fillStyle = st > 0.6 ? (Math.sin((s.t || 0) * 24) > 0 ? "#ff6a5a" : "#ffffff") : "#cfe6ff"; g.fillText("TENSION", cx, cy + 22 * sc);
    g.fillStyle = "#cfe6ff"; g.textBaseline = "bottom"; g.fillText("PULL", bx + bw / 2, by - 22 * sc);
    g.restore(); });
  const warn = (text, a, y = H * 0.12, col = "#ffd23f") => a > 0 && kit.draw((g) => kit.ink(g, text, W / 2, y, 92, col, -0.03, a));
  // the catch card (the game's: the banner, the name, the rarity chip, length and weight), in the rarity colour
  const card = (k, o) => k > 0 && kit.draw((g) => { const s = 0.7 + 0.3 * eo(k * 2.5), a = clamp(k * 4), cw = 820, ch = 560, x = W / 2, y = o.y ?? H * 0.3; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
    g.fillStyle = "#101a2e"; rr(g, -cw / 2, -ch / 2, cw, ch, 50); g.fill(); g.lineWidth = 14; g.strokeStyle = o.rc; g.stroke(); g.shadowColor = o.rc; g.shadowBlur = 50; g.stroke(); g.shadowBlur = 0;
    kit.ink(g, o.ban, 0, -ch / 2 + 6, 96, "#ffd23f", -0.03, 1);
    g.font = "400 92px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(o.name, 0, -110);
    g.font = "900 46px Nunito, sans-serif"; const tw = g.measureText(o.rar).width + 60; g.fillStyle = o.rc; rr(g, -tw / 2, -50, tw, 70, 35); g.fill(); g.fillStyle = "#1a0a1a"; g.fillText(o.rar, 0, -14);
    g.font = "900 64px Nunito, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(o.len, -190, 110); g.fillText(o.kg, 190, 110); g.font = "800 34px Nunito, sans-serif"; g.fillStyle = "#9ec6e6"; g.fillText("LENGTH", -190, 170); g.fillText("WEIGHT", 190, 170);
    g.restore(); });

  // ------------------------------------------------------------------ places
  const POND = V(0, 0.5, 0), STAND = { pond: V(0, 0.5, 0), river: V(-4.6, 0.25, 0), pier: V(0, 1.2, 0), reef: V(0.2, 0.32, 0), ice: V(0, 0.12, 0), swamp: V(-4.6, 0.25, 0), volcano: V(-4.6, 0.25, 0), abyss: V(1.6, 0.64, 0) };
  const boatOf = (id) => G.groups[id].userData.boat;
  // the boat rides the waves (and pitches in a storm); returns the deck point where Nova stands
  const rideBoat = (id, t, k = 1) => { const b = boatOf(id); if (!b) return STAND[id].clone(); b.position.y = G.waveY(0.5, 0, t) * 0.8; b.rotation.z = Math.sin(t * 1.05 + 0.4) * 0.05 * k; b.rotation.x = Math.sin(t * 0.8) * 0.035 * k;
    b.updateMatrixWorld(true); return b.localToWorld(V(STAND[id].x - b.position.x * 0, b.userData.deck + 0.02, 0).clone()); };
  // the bobber on the water at (x, z)
  const bobAt = (x, z, t, dip = 0) => { bob.visible = true; const y = G.waveY(x, z, t) + 0.01 - dip * 0.12; bob.position.set(x, y, z); bob.rotation.z = Math.sin(t * 2) * 0.1 + dip * 0.2; return bob.position.clone(); };
  // splash: drops thrown up from p at time age (seeded)
  const splash = (p, age, n = 60, up = 4, spread = 2.2, seed = 1, life = 1.1) => { if (age < 0 || age > life) return; for (let i = 0; i < n; i++) { const a = hsh(seed, i) * TAU, v = spread * (0.3 + 0.7 * hsh(seed, i, 2)), vy = up * (0.5 + 0.6 * hsh(seed, i, 3)), tt = age;
    const y = p.y + vy * tt - 4.9 * tt * tt; if (y < p.y - 0.2) continue; spray.add(V(p.x + Math.cos(a) * v * tt, y, p.z + Math.sin(a) * v * tt)); } };
  const rainOn = (cam, t) => G.setRain(true, cam.position.clone().add(V(0, 0, 0)), t, 22);
  const NIGHT = "#b8c0e8", STORMT = "#aab4dc";
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.8, exposure: o.exposure });
  // the leviathan's spines
  const coil = (c, t, lift = 0) => (u) => { const th = u * TAU * 1.15 + 0.6, r = 3.2 - u * 1.9; return [c.x + Math.cos(th) * r, c.y + 0.55 + (u < 0.08 ? (0.08 - u) / 0.08 * 0.45 : 0) + Math.sin(u * 9 + t) * 0.04, c.z + Math.sin(th) * r]; };
  const swimSp = (h, d, t, len = 12.5, amp = 0.8, wl = 2.2) => { const n = d.clone().normalize(), side = V(-n.z, 0, n.x); return (u) => { const s = u * len, w = Math.sin(u * wl * TAU - t * 5) * amp * Math.min(1, u * 3); return [h.x - n.x * s + side.x * w, h.y - n.y * s + Math.sin(u * 4 - t * 2) * 0.2, h.z - n.z * s + side.z * w]; }; };
  // the leap: the head flies along an arc; the body follows the same path
  const arcSp = (p0, v, t, len = 12.5) => { const at = (tt) => V(p0.x + v.x * tt, p0.y + v.y * tt - 4.9 * tt * tt, p0.z + v.z * tt); const spd = v.length(); return (u) => { const q = at(t - u * len / spd); return [q.x, q.y, q.z]; }; };

  const SH = {
    // 1. They say, at the bottom of the Abyss Trench, a giant sleeps. (the storm on the trench, the little boat; then down,
    // all the way down, to something enormous asleep on the bottom: and its eye opens)
    hook(lt, sh, t) {
      const cam = use(G), D = sh.dur, bt = wordAt(sh, "h1", /^bottom/i, 0.35) - 0.05; G.setSpot("abyss", "storm"); G.tick(t);
      if (lt < bt) { G.view(false); const k = ease(clamp(lt / bt)), p = rideBoat("abyss", t, 1.6);
        aimC(cam, V(lerp(9, 7, k), lerp(3.2, 2.4, k), lerp(9.5, 7.5, k)), V(1.2, lerp(1.2, 0.6, k), 0), 46); hand(cam, 0.06, lt); G.focus(V(0, 0, 0), 14);
        rainOn(cam, t); const fl = Math.max(0, 1 - Math.abs(lt - bt * 0.45) / 0.18); G.setBolt(fl, V(-30, 70, -70), 3); flashL.intensity = fl * 3; G.amb.intensity = 0.36 + fl * 0.8;
        lampL.position.copy(boatOf("abyss").localToWorld(V(-0.4, 1.9, 0))); lampL.intensity = 6;
        fisher(nova, p, { rod: "star", expr: "determined", tint: fl > 0.3 ? "#ffffff" : STORMT, rodDir: V(0.6, 0.8, 0.1), bend: 0.3, end: V(14, 0, 2), sag: 0.6 });
        inkAt("ABYSS TRENCH", W / 2, H * 0.14, sm(0.2, 0.5, lt), "#9ec6ff", 100);
        return R0({ capY: H * 0.8, fx: { vignette: 0.3 } }); }
      // down below: the trench floor, the giant coiled asleep; the eye opens on "sleeps"
      const l = lt - bt, L = D - bt, k = ease(clamp(l / L)), sl = wordAt(sh, "h1", /^sleeps/i, 0.85) - bt;
      G.view(true, 0.03); lev.visible = true; const c = V(30, -88.0, 0), hp = lev.userData.pose(coil(c, t), { R: 0.62, t, open: sm(sl + 0.15, sl + 0.6, l) }).head; G.focus(c, 12);
      const far = c.clone().add(V(3, 12, 9)), near = hp.clone().add(V(3.6, 3.0, 3.0));
      aimC(cam, far.clone().lerp(near, k), c.clone().add(V(0.8, 0, 0.3)).lerp(hp.clone().add(V(0, -0.2, 0)), k), lerp(50, 42, k));
      // bubbles rising from it
      for (let i = 0; i < 40; i++) { const ph = (t * 0.25 + hsh(i, 1)) % 1; bubbles.add(V(c.x + (hsh(i, 2) - 0.5) * 6, c.y + ph * 14, c.z + (hsh(i, 3) - 0.5) * 6)); } bubbles.done();
      flash(0.5 * (1 - l / 0.2), "#0a1430");
      return R0({ capY: H * 0.8, fx: { vignette: 0.35 } });
    },

    // 2. Nova swears she hooked it. (the campfire: she's up on the log, arms out as wide as they go)
    brag(lt, sh, t) {
      const cam = use(camp), D = sh.dur, k = ease(clamp(lt / D)); camp.tick(t);
      aimC(cam, V(lerp(0.7, 0.55, k), lerp(1.2, 1.15, k), lerp(5.6, 5.0, k)), V(0, 0.9, 0.9), 46);
      const sw = wordAt(sh, "h2", /^swears/i, 0.3);
      P(nova, { pos: V(0, 0.4, 1.75), dir: 1, expr: lt > sw ? "grin" : "determined", armA: lt > sw ? [2.0, 0.1] : [0.4, 0.3], armB: lt > sw ? [2.0, 0.1] : [0.4, 0.3], look: [0, 0.2], tint: "#ffd8b0", bounce: lt > sw ? Math.abs(Math.sin(lt * 8)) * 0.03 : 0 });
      P(pals[0], { pos: V(-0.8, 0, -1.25), sit: 0.42, dir: 1, expr: "smug", look: [0.3, 0.3], armA: [0.5, 0.6], armB: [0.5, 0.6], tint: "#ffd8b0" });
      P(pals[1], { pos: V(0.05, 0, -1.6), sit: 0.42, dir: 1, expr: "worried", look: [0, 0.3], armA: [0.5, 0.6], armB: [0.5, 0.6], tint: "#ffc8a0" });
      P(pals[2], { pos: V(0.85, 0, -1.25), sit: 0.42, dir: -1, expr: "surprised", look: [-0.3, 0.3], armA: [0.6, 0.6], armB: [0.9, 0.9], tint: "#ffd8b0" });
      if (lt > sw) { label(V(0, 1.45, 1.75), "THIS BIG!", (lt - sw) / 0.35, "#ffd23f", 96, 0, -180); kit.lines(V(-0.75, 1.0, 1.75), lt, 0.6); }
      return R0({ capY: H * 0.82 });
    },

    // 3. Nobody believed her. (the others fall about laughing)
    laugh(lt, sh, t) {
      const cam = use(camp), D = sh.dur, k = ease(clamp(lt / D)); camp.tick(t);
      aimC(cam, V(lerp(0.35, 0.3, k), lerp(1.4, 1.35, k), lerp(3.8, 3.4, k)), V(0, 0.75, -0.8), 50);
      P(nova, { pos: V(0.62, 0, 1.75), sit: 0.42, dir: -1, expr: "frown", look: [-0.5, 0.2], armA: [0.6, 1.2], armB: [0.6, 1.2], tint: "#ffd8b0" });
      const lo = (i) => ({ expr: "laugh", laughTears: 1, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.04, armA: [0.9 + Math.sin(lt * 9 + i) * 0.2, 1.2], armB: [1.6, 1.1], tint: "#ffd8b0" });
      P(pals[0], { pos: V(-0.8, 0, -1.25), sit: 0.42, dir: 1, ...lo(0), tilt: 0.2 });
      P(pals[1], { pos: V(0.05, 0, -1.6), sit: 0.42, dir: 1, ...lo(1), tilt: 0.15 });
      P(pals[2], { pos: V(0.85, 0, -1.25), sit: 0.42, dir: -1, ...lo(2), tilt: -0.25 });
      [V(-0.8, 1.5, -1.25), V(0.85, 1.5, -1.25)].forEach((p, i) => label(p, "HA HA!", (lt - 0.1 - i * 0.2) / 0.3, "#ffffff", 76, i ? -40 : 40, -60 - i * 30, i ? 0.08 : -0.08));
      return R0({ capY: H * 0.82 });
    },

    // 4. Reel Legends. Eight spots, from the Sunny Pond to the Abyss Trench. (her computer, the title screen; then a
    // quick tour of all eight)
    title(lt, sh, t) {
      const D = sh.dur, e8 = wordAt(sh, "s1", /^eight/i, 0.25) - 0.08;
      if (lt < e8) { const cam = use(den), k = ease(clamp(lt / e8)); den.drawWindow(t, { storm: false }); scr.title(t);
        aimC(cam, V(lerp(0.46, 0.4, k), lerp(1.5, 1.46, k), lerp(0.45, 0.25, k)), V(0.02, 1.17, -1.38), 38);
        P(nova, { pos: V(-0.22, 0, -0.38), sit: 0.5, dir: 1, back: true, expr: "happy", armA: [0.9, 0.6], armB: [0.9, 0.6], tint: "#e8e4ff" });
        return R0({ capY: H * 0.82 }); }
      // the tour: Sunny Pond on "Sunny", the Abyss Trench on "Abyss", the six between them evenly
      const cam = use(G), wS = wordAt(sh, "s1", /^sunny/i, 0.45) - 0.08, wA = wordAt(sh, "s1", /^abyss/i, 0.85) - 0.05;
      let i = 0; if (lt < wS) i = 0; else if (lt >= wA) i = 7; else i = 1 + Math.floor((lt - wS) / ((wA - wS) / 6)); i = Math.min(7, i);
      const i0 = lt < wS ? e8 : lt >= wA ? wA : wS + (i - 1) * (wA - wS) / 6, l = lt - i0, id = SPOT_IDS[i];
      G.setSpot(id, "day"); G.view(false); G.tick(t);
      const p = id === "reef" || id === "abyss" ? rideBoat(id, t) : STAND[id].clone(), k = l * 0.6;
      aimC(cam, p.clone().add(V(lerp(3.2, 2.8, k), lerp(1.7, 1.5, k), lerp(5.6, 5.0, k))), p.clone().add(V(0.6, 0.5, 0)), 50); G.focus(p, 16);
      fisher(nova, p, { rod: i < 2 ? "twig" : i < 5 ? "carbon" : "star", expr: "happy", rodDir: V(0.6, 0.8, 0), end: V(p.x + 7, 0, 1.5), sag: 0.4, t });
      bobAt(p.x + 7, 1.5, t);
      const wk = whipDraw(1 - eo(l / 0.18)); if (l < 0.18) whipDraw(1 - l / 0.18);
      kit.draw((g) => { kit.ink(g, "8 SPOTS", W / 2, H * 0.1, 96, "#ffd23f", -0.04, clamp((lt - e8) * 5)); kit.ink(g, SPOTS[id].name.toUpperCase(), W / 2, H * 0.19, 92 * (0.8 + 0.2 * eo(l * 5)), "#ffffff", -0.03, clamp(l * 8)); kit.ink(g, `${i + 1}/8`, W / 2, H * 0.26, 64, "#9ef0ff", 0, clamp(l * 8)); });
      return R0({ capY: H * 0.8 });
    },

    // 5. It all started at the pond, with a Twig Rod. (the Sunny Pond in the morning: the dock, lily pads, a frog)
    pond(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setSpot("pond", "day"); G.view(false); G.tick(t); G.focus(POND, 12);
      aimC(cam, V(lerp(3.4, 2.4, k), lerp(1.5, 1.3, k), lerp(4.2, 3.2, k)), V(0.5, 1.0, 0), 44);
      const tw = wordAt(sh, "s2", /^twig/i, 0.7);
      const f = fisher(novaHi, POND, { rod: "twig", expr: "happy", rodDir: V(0.45, 0.9, 0.05), end: null, look: [0.4, 0.2] });
      worm.visible = true; worm.position.copy(f.tip).add(V(0, -0.35, 0)); worm.rotation.z = Math.sin(t * 3) * 0.3;
      kit.draw((g) => { const [x1, y1] = kit.toScreen(f.tip), [x2, y2] = kit.toScreen(worm.position.clone().add(V(0, 0.06, 0))); g.save(); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); });
      if (lt > tw - 0.1) label(f.tip.clone().lerp(f.hand, 0.5), "TWIG ROD", (lt - tw) / 0.4, "#ffd23f", 80, 130, -40);
      label(V(0, 1.6, 0), "SUNNY POND", sm(0.1, 0.4, lt) * clamp((tw - 0.2 - lt) / 0.2 + 1), "#ffffff", 76, -60, -260);
      return R0({ capY: H * 0.82, post: dofTo(head(novaHi), 0.0004, 0.005) });
    },

    // 6. Hold to swing. Let go to cast. (the power bar fills, she lets go at the white mark; the bobber sails out to the
    // bubbly hot spot)
    cast(lt, sh, t) {
      const cam = use(G), D = sh.dur, lg = wordAt(sh, "s3", /^let/i, 0.5) - 0.05, k = ease(clamp(lt / D)); G.setSpot("pond", "day"); G.view(false); G.tick(t); G.focus(V(3, 0, 0), 16);
      const pk = ease(sm(lg, lg + 0.9, lt)); aimC(cam, V(lerp(1.4, 4.4, pk), lerp(1.3, 1.4, pk), lerp(4.4, 4.6, pk)), V(lerp(0.5, 6.6, pk), lerp(1.0, 0.3, pk), lerp(0, 0.5, pk)), 46);
      const HOT = V(7.2, 0, 0.6), p = lt < lg ? clamp(lt / lg * 0.66) : 0.62;
      for (let i = 0; i < 26; i++) { const ph = (t * 0.8 + hsh(i, 9)) % 1; bubbles.add(V(HOT.x + (hsh(i, 1) - 0.5) * 0.9, 0.03 + ph * 0.12, HOT.z + (hsh(i, 2) - 0.5) * 0.9)); } bubbles.done();
      if (lt < lg) { const sw = clamp(lt / lg); fisher(nova, POND, { rod: "twig", expr: "determined", armA: [-2.4 + sw * 0.4, -0.4], armB: [-2.2 + sw * 0.3, 0.4], rodDir: V(-0.7, 0.55 + sw * 0.2, -0.5), armA: [0.7, 0.8], armB: [0.9, 0.7] });
        powerBar(p, 1, W - 200, H * 0.2, 0.62); inkAt("HOLD...", W / 2, H * 0.14, sm(0.05, 0.3, lt), "#ffffff", 110); }
      else { const l = lt - lg, fl = clamp(l / 0.75), tipP = V(1.3, 2.3, 0); const f = fisher(nova, POND, { rod: "twig", expr: "happy", armA: [-0.6, -0.4], armB: [0.7, 0.4], rodDir: V(0.85, 0.5, 0), end: null });
        const bp = fl < 1 ? f.tip.clone().lerp(HOT, fl).add(V(0, Math.sin(fl * Math.PI) * 2.2, 0)) : bobAt(HOT.x, HOT.z, t); bob.visible = true; if (fl < 1) bob.position.copy(bp);
        rods.twig.userData.place({ hand: f.hand, dir: V(0.85, 0.5, 0), len: 1.9, bend: 0, end: bob.position.clone(), sag: fl < 1 ? 0.05 : 0.4, cam });
        if (fl >= 1) { G.ring(0, HOT.x, HOT.z, t - (l - 0.75), 1); splash(HOT.clone().add(V(0, 0.02, 0)), l - 0.75, 40, 2.5, 1.2, 5); }
        powerBar(0.62, clamp(1 - l / 0.3), W - 200, H * 0.2, 0.62); inkAt("LET GO!", W / 2, H * 0.14, l / 0.3, "#5dff8f", 120);
        if (fl >= 1) label(HOT, "HOT SPOT", (l - 0.85) / 0.3, "#9ef0ff", 64, 0, -90); }
      spray.done();
      return R0({ capY: H * 0.82 });
    },

    // 7. A nibble? Not yet. Wait for the big dip... (under the water: a Frogmouth Bass mouthing the worm; up top the bobber
    // only twitches)
    nib(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), ny = wordAt(sh, "s4", /^not/i, 0.35), wt = wordAt(sh, "s4", /^wait/i, 0.6); G.setSpot("pond", "day"); G.tick(t);
      const HOT = V(7.2, 0, 0.6); G.view(true, 0.06); G.focus(HOT, 8);
      aimC(cam, HOT.clone().add(V(lerp(-1.6, -1.2, k), lerp(-0.95, -0.9, k), lerp(2.6, 2.1, k))), HOT.clone().add(V(0.05, -1.05, 0)), 52);
      const nibK = Math.max(0, Math.sin(lt * 7)) * (lt < wt ? 1 : 0.3), bp = bobAt(HOT.x, HOT.z, t, nibK * 0.4);
      worm.visible = true; worm.position.copy(bp).add(V(0, -0.9, 0)); worm.rotation.z = Math.sin(t * 4) * 0.3;
      bass.visible = true; const nose = Math.max(0, Math.sin(lt * 7)) * 0.08; bass.position.copy(worm.position).add(V(0.36 - nose, -0.05, 0.05)); bass.rotation.set(0, Math.PI, 0); bass.userData.swim(t, 0.5);
      // the line down from the bobber
      rods.twig.visible = true; rods.twig.userData.place({ hand: V(-1, 2, 0), dir: V(1, 0.4, 0), len: 0.01, end: null, cam }); rods.twig.visible = false;
      kit.draw((g) => { const [x1, y1] = kit.toScreen(bp), [x2, y2] = kit.toScreen(worm.position.clone().add(V(0, 0.02, 0))); g.save(); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); });
      for (let i = 0; i < 12; i++) { const ph = (t * 0.6 + hsh(i, 4)) % 1; bubbles.add(bass.position.clone().add(V(0.25 + hsh(i, 5) * 0.1, ph * 0.9, (hsh(i, 6) - 0.5) * 0.1))); } bubbles.done();
      label(bass.position, "NIBBLE?", (lt - 0.15) / 0.3 * clamp((ny - lt) / 0.15 + 1), "#ffffff", 80, 0, -200);
      if (lt > ny - 0.05) inkAt("NOT YET...", W / 2, H * 0.16, (lt - ny) / 0.3, "#ffd23f", 100);
      if (lt > wt - 0.1) kit.draw((g) => { const a = clamp((lt - wt) * 4); g.save(); g.globalAlpha = a; g.font = "900 46px Nunito, sans-serif"; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText("Not yet... wait for the big dip", W / 2, H * 0.24); g.fillStyle = "#ffffff"; g.fillText("Not yet... wait for the big dip", W / 2, H * 0.24); g.restore(); });
      return R0({ capY: H * 0.82, post: { grade: { water: 0.25, grain: 0 } } });
    },

    // 8. Now! Perfect hook! (the bobber goes right under, the "!" pops, she strikes inside the green ring)
    bite(lt, sh, t) {
      const cam = use(G), D = sh.dur, pf = wordAt(sh, "s5", /^perfect/i, 0.5) - 0.12, k = ease(clamp(lt / D)); G.setSpot("pond", "day"); G.view(false); G.tick(t); G.focus(V(3, 0, 0), 14);
      const HOT = V(7.2, 0, 0.6); aimC(cam, HOT.clone().add(V(lerp(-2.0, -1.7, k), lerp(0.75, 0.7, k), lerp(2.6, 2.2, k))), HOT.clone().add(V(0, 0.45, 0)), 44); if (lt > pf) shake(cam, 0.03 * clamp(1 - (lt - pf) * 2), lt);
      const dip = lt < pf ? sm(0, 0.15, lt) : 1 - sm(pf, pf + 0.3, lt), bp = bobAt(HOT.x, HOT.z, t, dip * 2.5); G.ring(0, HOT.x, HOT.z, t - lt, 0.4); splash(HOT, lt - 0.02, 30, 2, 1, 9, 0.6); spray.done();
      const f = fisher(nova, POND, { rod: "twig", expr: lt > pf ? "grin" : "determined", armA: lt > pf ? [-2.3, -0.2] : [-0.7, -0.4], armB: lt > pf ? [2.4, 0.2] : [0.7, 0.4], rodDir: lt > pf ? V(0.2, 1, 0) : V(0.85, 0.5, 0), bend: lt > pf ? 0.5 : 0, pull: bp, end: bp, sag: lt > pf ? 0 : 0.3 });
      bang(bp, lt < pf + 0.2 ? lt / 0.25 : 0, clamp(1 - lt / pf), lt);
      if (lt > pf) { banner("PERFECT HOOK!", "#5dff8f", lt - pf, H * 0.22, 118, 2); flash(0.35 * (1 - (lt - pf) / 0.3), "#c8ffd8"); kit.sparkle(bp.clone().add(V(0, 0.5, 0)), lt, 1, 200); }
      else warn("NOW! TAP!", sm(0, 0.12, lt), H * 0.16);
      return R0({ capY: H * 0.82 });
    },

    // 9. Hold to reel. Keep the fish in the green. (the rod bent, the game's reel bar: her marker riding the green zone)
    reel(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), gr = wordAt(sh, "s6", /^green/i, 0.8); G.setSpot("pond", "day"); G.view(false); G.tick(t); G.focus(POND, 12);
      aimC(cam, V(lerp(1.0, 0.8, k), lerp(1.25, 1.2, k), lerp(3.4, 3.0, k)), V(0.2, 1.0, 0), 50); hand(cam, 0.015, lt);
      const fishP = V(5.2 - lt * 0.5, 0, 0.6 + Math.sin(lt * 3) * 0.4); G.ring(0, fishP.x, fishP.z, t - (lt % 0.8), 0.3); G.ring(1, fishP.x, fishP.z, t - ((lt + 0.4) % 0.8), 0.3);
      fisher(novaHi, POND, { rod: "twig", expr: "determined", armA: [-1.3, -0.5], armB: [1.1, 0.6], rodDir: V(0.45, 0.9, 0), bend: 0.7, pull: fishP, end: fishP, sag: 0, look: [0.6, -0.2], sweat: 0 });
      const z = 0.45 + Math.sin(lt * 1.8) * 0.18, m = z + Math.sin(lt * 1.8 - 0.5) * 0.06;
      reelBar({ z, m, hz: 0.145, prog: 0.42 + lt * 0.12, strain: 0.12 + Math.max(0, Math.sin(lt * 2)) * 0.12, t: lt, boost: false, fishC: BASS[0] }, sm(0.05, 0.3, lt), W - 280, H * 0.2, 1.2);
      label(V(-0.2, 1.8, 0), "HOLD = REEL", sm(0.1, 0.4, lt), "#ffffff", 80, -40, -230);
      if (lt > gr - 0.15) inkAt("IN THE GREEN!", W * 0.62, H * 0.1, (lt - gr) / 0.3, "#5dff8f", 84);
      return R0({ capY: H * 0.84, post: dofTo(head(novaHi), 0.0003, 0.004) });
    },

    // 10. Fish run. Fish jump. Fish dive. (three quick cuts: a Whisker Cat tearing off with the line, a Frogmouth Bass
    // leaping clear, the Whisker Cat diving for the bottom)
    moves(lt, sh, t) {
      const cam = use(G), D = sh.dur, w = [/^run/i, /^jump/i, /^dive/i].map((re, i) => wordAt(sh, "s7", re, 0.15 + i * 0.3) - 0.22), seg = lt < w[1] ? 0 : lt < w[2] ? 1 : 2, l = lt - (seg ? w[seg] : 0);
      G.setSpot("pond", "day"); G.tick(t);
      if (seg === 0) { G.view(true, 0.05); const p = V(4 + l * 2.6, -1.6, 0.2); cat.visible = true; cat.position.copy(p); cat.rotation.set(0, 0, 0.05); cat.userData.swim(t * 2, 1.4); G.focus(p, 8);
        aimC(cam, p.clone().add(V(-1.8 + l * 1.5, 0.2, 2.2)), p.clone().add(V(0.4, 0, 0)), 52); const pw = whipDraw(1 - eo(l / 0.15));
        kit.draw((g) => { const [x1, y1] = kit.toScreen(p.clone().add(V(0.3, 0.02, 0))), [x2, y2] = kit.toScreen(V(0, 1.6, 0)); g.save(); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); });
        for (let i = 0; i < 30; i++) { const ph = (t * 1.5 + hsh(i, 4)) % 1; bubbles.add(p.clone().add(V(-0.4 - ph * 1.4, ph * 0.5, (hsh(i, 6) - 0.5) * 0.3))); } bubbles.done();
        banner("RUN!", "#ff7a5a", l - 0.05, H * 0.2, 170, 1.2); kit.draw((g) => kit.ink(g, "It's running! LET GO!", W / 2, H * 0.3, 60, "#ffffff", 0, clamp((l - 0.2) * 5))); return R0({ capY: H * 0.82, post: { grade: { water: 0.25, grain: 0 } } }); }
      if (seg === 1) { G.view(false); const k = clamp(l / 0.9), p = V(lerp(5.5, 6.6, k), Math.sin(k * Math.PI) * 1.5 - 0.1, 0.8); bass.visible = true; bass.position.copy(p); bass.rotation.set(0, 0, lerp(0.9, -0.9, k)); bass.userData.swim(t * 1.5, 1.6); G.focus(p, 8);
        aimC(cam, V(6.2, 0.6, 4.2), V(6.0, 0.9, 0.6), 46); splash(V(5.5, 0, 0.8), l, 60, 3.5, 1.4, 11, 1); splash(V(6.6, 0, 0.8), l - 0.9, 60, 3, 1.2, 12, 1); spray.done(); G.ring(0, 5.5, 0.8, t - l, 1); if (l > 0.9) G.ring(1, 6.6, 0.8, t - l + 0.9, 1);
        banner("JUMP!", "#ffd23f", l - 0.05, H * 0.2, 170, 1.2); kit.draw((g) => kit.ink(g, "It jumped! LET GO!", W / 2, H * 0.3, 60, "#ffffff", 0, clamp((l - 0.2) * 5))); whipDraw(1 - eo(l / 0.15)); return R0({ capY: H * 0.82 }); }
      G.view(true, 0.05); const p = V(10, -0.5 - l * 1.6, 0.3); cat.visible = true; cat.position.copy(p); cat.rotation.set(0, 0, -1.0); cat.userData.swim(t * 2, 1.2); G.focus(p, 8);
      aimC(cam, p.clone().add(V(0.3, 0.4 + l * 0.4, 2.4)), p.clone().add(V(0, -0.1, 0)), 52); whipDraw(1 - eo(l / 0.15));
      for (let i = 0; i < 30; i++) { const ph = (t * 1.2 + hsh(i, 4)) % 1; bubbles.add(p.clone().add(V((hsh(i, 6) - 0.5) * 0.3, 0.3 + ph * 1.6, (hsh(i, 7) - 0.5) * 0.3))); } bubbles.done();
      banner("DIVE!", "#3ec5ff", l - 0.05, H * 0.2, 170, 1.4); return R0({ capY: H * 0.82, post: { grade: { water: 0.25, grain: 0 } } });
    },

    // 11. When they run or jump, let go, or the line snaps. (the bass jumps again; Nova lets go of the reel: the TENSION
    // needle drops out of the red)
    letgo(lt, sh, t) {
      const cam = use(G), D = sh.dur, lg = wordAt(sh, "s8", /^let/i, 0.45), sn = wordAt(sh, "s8", /^snaps/i, 0.85), k = ease(clamp(lt / D)); G.setSpot("pond", "day"); G.view(false); G.tick(t); G.focus(POND, 12);
      aimC(cam, V(lerp(0.4, 0.35, k), lerp(1.6, 1.55, k), lerp(6.0, 5.6, k)), V(1.0, 0.95, 0.2), 52);
      const jk = clamp((lt - 0.2) / 1.1), fp = V(lerp(0.8, 1.4, jk), jk > 0 && jk < 1 ? Math.sin(jk * Math.PI) * 1.0 - 0.1 : -0.3, 1.4); bass.visible = jk > 0 && jk < 1; bass.position.copy(fp); bass.rotation.set(0, 0, lerp(0.9, -0.9, jk)); bass.userData.swim(t * 1.5, 1.4);
      splash(V(0.8, 0, 1.4), lt - 0.2, 40, 3, 1.2, 21); splash(V(1.4, 0, 1.4), lt - 1.3, 40, 3, 1.2, 22); spray.done();
      const ease_ = lt > lg - 0.1;
      fisher(novaHi, POND, { rod: "twig", expr: ease_ ? "determined" : "worried", armA: ease_ ? [-0.8, -0.6] : [-1.5, -0.4], armB: ease_ ? [0.6, 0.8] : [1.4, 0.4], rodDir: ease_ ? V(0.8, 0.6, 0) : V(0.4, 0.95, 0), bend: ease_ ? 0.25 : 0.8, pull: fp, end: fp, sag: ease_ ? 0.3 : 0, lineCol: ease_ ? null : "#ff8a8a" });
      const strain = ease_ ? lerp(0.85, 0.15, sm(lg, lg + 0.9, lt)) : 0.35 + lt / lg * 0.55;
      reelBar({ z: 0.5 + Math.sin(lt * 2) * 0.1, m: ease_ ? lerp(0.8, 0.4, sm(lg, lg + 0.6, lt)) : 0.8, hz: 0.145, prog: 0.55, strain, t: lt, jump: !ease_ || lt < lg + 0.5, fishC: BASS[0], in: false }, sm(0.05, 0.3, lt), W - 190, H * 0.16, 0.9);
      if (!ease_) warn("It jumped! LET GO!", 1, H * 0.08, "#ffffff"); else warn("LET GO!", 1 - sm(lg + 1.2, lg + 1.4, lt), H * 0.08, "#5dff8f");
      if (lt > sn - 0.1) inkAt("OR... SNAP!", W * 0.36, H * 0.24, (lt - sn) / 0.3, "#ff5a5a", 96, -0.06);
      return R0({ capY: H * 0.84, post: dofTo(head(novaHi), 0.0003, 0.004) });
    },

    // 12. Better rods. Tougher lines. And the Legend Lure. (her rod changes in her hands: Twig Rod... Starcaster; the line:
    // Cotton String... Dragon Silk; then the old golden lure, glinting)
    gear(lt, sh, t) {
      const D = sh.dur, tl_ = wordAt(sh, "s9", /^tougher/i, 0.35) - 0.1, an = wordAt(sh, "s9", /^and/i, 0.62) - 0.1;
      const cam = use(G); G.setSpot("pier", "dusk"); G.view(false); G.tick(t); const p = STAND.pier; G.focus(p, 10);
      if (lt < an) { const k = ease(clamp(lt / an)); aimC(cam, p.clone().add(V(lerp(1.4, 1.25, k), lerp(1.3, 1.25, k), lerp(3.6, 3.3, k))), p.clone().add(V(0.4, 0.85, 0)), 46);
        const ROD = ["twig", "oak", "carbon", "titan", "star"], NM = ["TWIG ROD", "OAK ROD", "CARBON ROD", "TITAN ROD", "STARCASTER"], ri = Math.min(4, Math.floor(lt / (tl_ / 5))), li = lt < tl_ ? -1 : Math.min(4, Math.floor((lt - tl_) / ((an - tl_) / 5)));
        const LN = ["COTTON STRING", "NYLON LINE", "BRAIDED LINE", "STEEL WIRE", "DRAGON SILK"], LC = ["#f4f8ff", "#e0f0ff", "#c8b070", "#b8c0c8", "#ff6a3a"];
        const f = fisher(novaHi, p, { rod: ROD[ri], expr: "happy", rodDir: V(0.5, 0.9, 0.1), end: li >= 0 ? p.clone().add(V(3.4, -1.25, 0.6)) : null, sag: 0.5, lw: li >= 0 ? 0.008 + li * 0.004 : 0.008, lineCol: li >= 0 ? LC[li] : null, look: [0.5, 0.3] });
        if (lt < tl_) { const l = lt - ri * (tl_ / 5); kit.sparkle(f.tip.clone().lerp(f.hand, 0.5), lt, 1 - clamp(l * 3), 140); inkAt(NM[ri], W / 2, H * 0.14, 1, ri === 4 ? "#ffd23f" : "#ffffff", 92); kit.draw((g) => { for (let i = 0; i < 5; i++) { g.save(); g.fillStyle = i <= ri ? "#ffd23f" : "rgba(255,255,255,.3)"; g.strokeStyle = "#141018"; g.lineWidth = 5; g.beginPath(); g.arc(W / 2 - 120 + i * 60, H * 0.205, 16, 0, TAU); g.fill(); g.stroke(); g.restore(); } }); }
        else { inkAt(LN[li], W / 2, H * 0.14, 1, li === 4 ? "#ff8a4a" : "#ffffff", 88); inkAt("STARCASTER", W / 2, H * 0.07, 1, "#ffd23f", 56); kit.draw((g) => { for (let i = 0; i < 5; i++) { g.save(); g.fillStyle = i <= li ? "#ff8a4a" : "rgba(255,255,255,.3)"; g.strokeStyle = "#141018"; g.lineWidth = 5; g.beginPath(); g.arc(W / 2 - 120 + i * 60, H * 0.205, 16, 0, TAU); g.fill(); g.stroke(); g.restore(); } }); }
        return R0({ capY: H * 0.84, post: dofTo(head(novaHi), 0.0003, 0.004) }); }
      // the Legend Lure: close, turning, golden
      const l = lt - an, k = ease(clamp(l / (D - an))), lp = p.clone().add(V(1.0, 1.2, 0.2)); lure.visible = true; lure.position.copy(lp); lure.rotation.set(0.2, l * 1.6 - 0.8, Math.sin(l * 3) * 0.2); lure.scale.setScalar(1.6);
      aimC(cam, lp.clone().add(V(lerp(0.35, 0.28, k), lerp(0.07, 0.04, k), lerp(1.05, 0.9, k))), lp.clone().add(V(0, -0.01, 0)), 40); G.focus(lp, 4);
      kit.sparkle(lp, lt, 1, 230); flash(0.5 * (1 - l / 0.25), "#fff2c0");
      inkAt("LEGEND LURE", W / 2, H * 0.14, l / 0.3, "#ffd23f", 104); kit.draw((g) => { const a = clamp((l - 0.25) * 4); g.save(); g.globalAlpha = a; g.font = "900 50px Nunito, sans-serif"; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = "rgba(20,16,24,.9)"; g.strokeText("Secret fish follow it.", W / 2, H * 0.215); g.fillStyle = "#ffffff"; g.fillText("Secret fish follow it.", W / 2, H * 0.215); g.restore(); });
      return R0({ capY: H * 0.84, post: dofTo(lp, 0.0008, 0.008) });
    },

    // 13. Her first trip to the trench, something huge bit. (the Deep Diver at dusk on dark water; the rod bends double; a
    // vast glowing shape slides under the boat)
    first(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), hg = wordAt(sh, "s10", /^huge/i, 0.6); G.setSpot("abyss", "dusk"); G.view(false); G.tick(t);
      const p = rideBoat("abyss", t); G.focus(p, 18);
      aimC(cam, V(lerp(-2.5, -3.6, k), lerp(5.5, 7.0, k), lerp(7.5, 8.5, k)), V(lerp(3, 4.5, k), 0, 0), 46);
      const bit = lt > hg - 0.2; lev.visible = true; lev.userData.pose(swimSp(V(lerp(16, 4, clamp(lt / D)), -2.4, -2.2), V(-1, 0, 0.25), t, 12.5, 0.7), { R: 0.62, t, open: 1 });
      G.wm.uniforms.uOp.value = 0.78;
      const end = V(9, 0, 0.6), f = fisher(nova, p, { rod: "star", expr: bit ? "shock" : "happy", armA: bit ? [-1.4, -0.4] : [-1.0, -0.5], armB: bit ? [1.4, 0.4] : [0.9, 0.5], rodDir: bit ? V(0.6, 0.6, 0) : V(0.6, 0.8, 0), bend: bit ? 0.9 : 0.1, pull: end, end, sag: bit ? 0 : 0.6, lw: 0.02 });
      if (bit) { bobAt(end.x, end.z, t, 3); G.ring(0, end.x, end.z, t - (lt - hg), 1.2); splash(end, lt - hg, 50, 3, 1.4, 31); } else bobAt(end.x, end.z, t); spray.done();
      if (bit) label(V(3, 1, 0), "WHOA!", (lt - hg) / 0.3, "#ffd23f", 96, 0, -320);
      inkAt("ABYSS TRENCH", W / 2, H * 0.12, sm(0.1, 0.4, lt) * clamp((hg - 0.2 - lt) / 0.2 + 1), "#9ec6ff", 92);
      return R0({ capY: H * 0.84 });
    },

    // 14. It darted. She reeled too hard. Snap! (the zone darts to the bottom, she keeps holding, the needle into the red:
    // SNAP! The line broke.)
    snap(lt, sh, t) {
      const cam = use(G), D = sh.dur, dt = wordAt(sh, "s11", /^darted/i, 0.2) - 0.1, sp = wordAt(sh, "s11", /^snap/i, 0.85) - 0.05, k = ease(clamp(lt / D)); G.setSpot("abyss", "dusk"); G.view(false); G.tick(t);
      const p = rideBoat("abyss", t); G.focus(p, 12);
      aimC(cam, p.clone().add(V(lerp(1.1, 0.9, k), lerp(0.95, 0.85, k), lerp(2.9, 2.6, k))), p.clone().add(V(0.05, 0.95, 0)), 50); if (lt > sp) shake(cam, 0.04 * clamp(1 - (lt - sp) * 2), lt);
      const end = V(9, 0, 0.6), snapped = lt > sp;
      const f = fisher(novaHi, snapped ? p.clone().add(V(-0.15 * sm(sp, sp + 0.25, lt), 0, 0)) : p, { rod: "star", expr: snapped ? "shock" : "grimace", armA: snapped ? [-2.4, -0.2] : [-1.5, -0.4], armB: snapped ? [2.5, 0.2] : [1.4, 0.4], rodDir: snapped ? V(-0.3, 1, 0) : V(0.4, 0.9, 0), bend: snapped ? 0 : 0.95, pull: end, end: snapped ? null : end, sag: 0, lw: 0.02, lineCol: lt > dt ? "#ff6a6a" : null, roll: snapped ? 0.35 * sm(sp, sp + 0.25, lt) : 0, sweat: lt > dt ? 1 : 0 });
      if (lt > dt && !snapped) kit.sweat(head(novaHi).add(V(0.25, 0.1, 0)), lt, 1);
      const z = lt < dt ? 0.6 : lerp(0.6, 0.2, sm(dt, dt + 0.3, lt)), m = lt < dt ? 0.6 : lerp(0.6, 0.9, sm(dt, dt + 0.6, lt)), strain = lt < dt ? 0.2 : Math.min(1, 0.2 + (lt - dt) / (sp - dt) * 0.8);
      reelBar({ z, m, hz: 0.21, prog: 0.4, strain: snapped ? 1 : strain, t: lt, in: false, fishC: "#2a0e5a" }, snapped ? 0 : sm(0.05, 0.3, lt), W - 280, H * 0.2, 1.2);
      if (lt > dt) inkAt("DARTED!", W * 0.34, H * 0.12, (lt - dt) / 0.3 * (snapped ? 0 : 1), "#ff9f43", 96);
      if (snapped) { banner("SNAP!", "#ff4a5a", lt - sp, H * 0.24, 190, 2.4); kit.draw((g) => kit.ink(g, "The line broke.", W / 2, H * 0.33, 70, "#ffffff", -0.03, clamp((lt - sp - 0.15) * 5))); flash(0.4 * (1 - (lt - sp) / 0.2), "#ffd0d0"); }
      return R0({ capY: H * 0.84, post: dofTo(head(novaHi), 0.0003, 0.004) });
    },

    // 15. Then, one stormy night... (her room: rain on the window, lightning; the game on the screen in the same storm)
    storm(lt, sh, t) {
      const cam = use(den), D = sh.dur, k = ease(clamp(lt / D)), fl = Math.max(0, 1 - Math.abs(lt - D * 0.42) / 0.15); den.drawWindow(t, { storm: true, flash: fl }); scr.storm(t, { flash: fl * 0.6, hint: "Waiting for a bite..." });
      // push in over the keyboard until the game fills the frame; the window (rain, lightning) above it
      aimC(cam, V(0, lerp(1.4, 1.38, k), lerp(0.2, 0.06, k)), V(0, lerp(1.62, 1.6, k), -1.38), 46);
      return R0({ capY: H * 0.84 });
    },

    // 16. She cast as far as she could. (the Deep Diver in the storm, the Starcaster bent back, the cast flying out into the dark)
    far(lt, sh, t) {
      const cam = use(G), D = sh.dur, rl = Math.min(D * 0.35, 0.6); G.setSpot("abyss", "storm"); G.view(false); G.tick(t);
      const p = rideBoat("abyss", t, 1.6); G.focus(p, 16); rainOn(cam, t); lampL.position.copy(boatOf("abyss").localToWorld(V(-0.4, 1.9, 0))); lampL.intensity = 6;
      const k = ease(sm(rl - 0.1, rl + 0.8, lt)); aimC(cam, p.clone().add(V(lerp(1.0, -2.4, k), lerp(1.3, 1.8, k), lerp(3.6, 2.2, k))), p.clone().add(V(lerp(0.5, 9, k), lerp(1.1, 1.2, k), lerp(0, 0.6, k))), 50);
      const END = V(22, 0, 1.5);
      if (lt < rl) { fisher(nova, p, { rod: "star", expr: "determined", armA: [0.7, 0.8], armB: [0.9, 0.7], rodDir: V(-0.7, 0.6, -0.5), tint: STORMT, bend: 0.2 }); powerBar(clamp(lt / rl), 1, 120, H * 0.18, 0.95); }
      else { const l = lt - rl, fl = clamp(l / 1.3), f = fisher(nova, p, { rod: "star", expr: "grin", armA: [-0.6, -0.4], armB: [0.7, 0.4], rodDir: V(0.85, 0.5, 0), tint: STORMT });
        const lp = f.tip.clone().lerp(END, eo(fl)).add(V(0, Math.sin(fl * Math.PI) * 2.5, 0)); lure.visible = true; lure.scale.setScalar(4); lure.position.copy(lp); lure.rotation.set(0, 0, -fl * 3);
        kit.draw((g) => { g.save(); g.lineCap = "round"; let pr = null; for (let j = 0; j <= 14; j++) { const f2 = Math.max(0, fl - j * 0.025), q = f.tip.clone().lerp(END, eo(f2)).add(V(0, Math.sin(f2 * Math.PI) * 2.5, 0)), [x, y] = kit.toScreen(q);
          if (pr) { g.globalAlpha = 1 - j / 15; g.strokeStyle = "#ffd23f"; g.lineWidth = 26 * (1 - j / 15) + 4; g.beginPath(); g.moveTo(pr[0], pr[1]); g.lineTo(x, y); g.stroke(); } pr = [x, y]; } g.restore(); });
        rods.star.userData.place({ hand: f.hand, dir: V(0.85, 0.5, 0), len: 1.9, end: lp, sag: 0.05, cam, w: 0.012 });
        powerBar(1, clamp(1 - l / 0.3), 120, H * 0.18, 0.95); inkAt("FULL POWER!", W / 2, H * 0.14, l / 0.25, "#ff8a4a", 96); kit.sparkle(lp, lt, 1, 90); }
      const fl = Math.max(0, 1 - Math.abs(lt - D * 0.75) / 0.14); G.setBolt(fl, V(40, 70, -60), 7); flashL.intensity = fl * 3;
      return R0({ capY: H * 0.84 });
    },

    // 17. Nibble. Nibble. Now! Perfect hook! (the bobber in the storm waves: two little twitches, then under; the "!")
    bite2(lt, sh, t) {
      const cam = use(G), D = sh.dur, n1 = wordAt(sh, "s14", /^nibble/i, 0.1), nw = wordAt(sh, "s14", /^now/i, 0.5) - 0.05, pf = wordAt(sh, "s14", /^perfect/i, 0.75) - 0.1, k = ease(clamp(lt / D));
      G.setSpot("abyss", "storm"); G.view(false); G.tick(t); rainOn(cam, t);
      const END = V(22, 0, 1.5); G.focus(END, 10);
      aimC(cam, END.clone().add(V(lerp(-2.6, -2.2, k), lerp(0.9, 0.8, k), lerp(2.4, 2.0, k))), END.clone().add(V(0, 0.25, 0)), 44); if (lt > pf) shake(cam, 0.03 * clamp(1 - (lt - pf) * 2), lt);
      const nb = lt < nw ? Math.max(0, Math.sin((lt - n1) * 9)) * 0.5 : lt < pf ? 2.5 : 2.5 * (1 - sm(pf, pf + 0.3, lt));
      const bp = bobAt(END.x, END.z, t, nb); lampL.position.copy(END.clone().add(V(-2, 3, 2))); lampL.intensity = 4;
      if (lt > nw) { G.ring(0, END.x, END.z, t - (lt - nw), 0.6); splash(END, lt - nw, 40, 2.5, 1.2, 41, 0.8); } spray.done();
      kit.draw((g) => { const [x1, y1] = kit.toScreen(bp.clone().add(V(0, 0.1, 0))); g.save(); g.strokeStyle = lt > pf ? "#ffffff" : "rgba(255,255,255,.8)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 900, y1 - 900 + (lt > pf ? 200 : 0)); g.stroke(); g.restore(); });
      if (lt < nw) { const nn = lt > wordAt(sh, "s14", /^nibble/i, 0.3) + 0.45 ? 2 : 1; inkAt(nn === 1 ? "NIBBLE..." : "NIBBLE...", W / 2 + (nn === 1 ? -120 : 120), H * (nn === 1 ? 0.16 : 0.24), 1, "#ffffff", 84); }
      bang(bp, lt > nw && lt < pf + 0.25 ? (lt - nw) / 0.2 : 0, clamp(1 - (lt - nw) / (pf - nw + 0.05)), lt);
      if (lt > pf) { banner("PERFECT HOOK!", "#5dff8f", lt - pf, H * 0.22, 118, 2); flash(0.35 * (1 - (lt - pf) / 0.3), "#c8ffd8"); }
      else if (lt > nw) warn("NOW! TAP!", 1, H * 0.14);
      const fl = Math.max(0, 1 - Math.abs(lt - 0.3) / 0.12); G.setBolt(fl, V(50, 60, -70), 9); flashL.intensity = fl * 2.5;
      return R0({ capY: H * 0.84 });
    },

    // 18. It thrashed. It darted. The tension hit the red! (Nova hanging on in the rain, the rod bent double, the zone
    // shaking and darting; under the boat the giant twisting; the dial into the red)
    fight(lt, sh, t) {
      const D = sh.dur, dt = wordAt(sh, "s15", /^darted/i, 0.3) - 0.1, tn = wordAt(sh, "s15", /^tension/i, 0.6) - 0.1;
      const cam = use(G); G.setSpot("abyss", "storm"); G.tick(t);
      G.view(false); const p = rideBoat("abyss", t, 2.2); G.focus(p, 12); rainOn(cam, t); lampL.position.copy(boatOf("abyss").localToWorld(V(-0.4, 1.9, 0))); lampL.intensity = 6;
      const k = ease(clamp(lt / D)), wide = lt >= dt && lt < tn, red = lt > tn, end = wide ? V(lerp(9, 6, sm(dt, dt + 0.3, lt)), 0, lerp(1, -3.5, sm(dt, dt + 0.3, lt))) : V(16, 0, 2);
      if (wide) { aimC(cam, p.clone().add(V(-1.6, 2.0, 6.0)), p.clone().add(V(2.0, 0.6, -0.6)), 52); const l = lt - dt; splash(end, l % 0.5, 50, 3.5, 1.6, 61 + Math.floor(l / 0.5)); spray.done(); G.ring(0, end.x, end.z, t - l, 1.5); whipDraw(1 - eo(l / 0.15)); }
      else aimC(cam, p.clone().add(V(lerp(1.4, 1.1, k), lerp(1.0, 0.95, k), lerp(2.6, 2.3, k))), p.clone().add(V(0.3, 0.8, 0)), 50);
      shake(cam, 0.012, lt);
      fisher(wide ? nova : novaHi, p, { rod: "star", expr: red ? "grimace" : "determined", armA: [-1.5, -0.4], armB: [1.4, 0.4], rodDir: V(0.35, 0.95, 0), bend: 1.0, pull: end, end, sag: 0, lw: 0.02, lineCol: red ? "#ff7a7a" : null, tint: STORMT, sweat: red ? 1 : 0, bounce: Math.sin(lt * 30) * 0.01 });
      if (red) kit.sweat(head(novaHi).add(V(0.25, 0.1, 0)), lt, 1);
      const thrash = lt < dt; const z = thrash ? 0.5 + Math.sin(lt * 31) * 0.07 : !red ? lerp(0.5, 0.15, sm(dt, dt + 0.25, lt)) : lerp(0.15, 0.75, sm(tn, tn + 0.4, lt)), m = thrash ? 0.5 + Math.sin(lt * 4) * 0.05 : 0.88;
      reelBar({ z, m, hz: 0.21, prog: 0.45 + lt * 0.03, strain: red ? 0.82 + Math.sin(lt * 20) * 0.08 : 0.35 + lt * 0.08, t: lt, in: !red, fishC: "#2a0e5a" }, sm(0.05, 0.3, lt), W - 280, H * 0.2, 1.2);
      if (thrash) inkAt("THRASH!", W * 0.32, H * 0.12, lt / 0.25, "#ff9f43", 100, -0.08 + Math.sin(lt * 30) * 0.03);
      else if (!red) banner("DARTED!", "#ff9f43", lt - dt, H * 0.12, 130, tn - dt + 0.1);
      if (red) { inkAt("RED!", W * 0.3, H * 0.13, (lt - tn) / 0.25, "#ff4a5a", 140); }
      const fl = Math.max(0, 1 - Math.abs(lt - D * 0.85) / 0.12); G.setBolt(fl, V(-20, 70, -80), 13); flashL.intensity = fl * 3;
      return R0({ capY: H * 0.84, post: wide ? {} : dofTo(head(novaHi), 0.0003, 0.004) });
    },

    // 19. She eased off... reeled... eased off... (slow motion: her face in the rain; on the bar she lets the marker drop,
    // pulls it back up into the zone, lets it drop; the needle slides out of the red; the catch bar creeps up)
    slowmo(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), st = t * 0.25 + 40; G.setSpot("abyss", "storm"); G.view(false); G.tick(st);
      const p = rideBoat("abyss", st, 2.2); G.focus(p, 10); G.setRain(true, cam.position.clone(), st, 22); lampL.position.copy(boatOf("abyss").localToWorld(V(-0.4, 1.9, 0))); lampL.intensity = 6;
      aimC(cam, p.clone().add(V(lerp(1.4, 1.2, k), lerp(1.0, 0.98, k), lerp(2.6, 2.2, k))), p.clone().add(V(0.25, 0.85, 0)), lerp(46, 42, k));
      const w1 = wordAt(sh, "s16", /^eased/i, 0.1), w2 = wordAt(sh, "s16", /^reeled/i, 0.45), w3 = wordAt(sh, "s16", /^eased/i, 0.8), w3b = (() => { const l = kit.line("s16"); const ws = l.words.filter((x) => /^eased/i.test(x.w)); return ws.length > 1 ? ws[1].t - sh.t0 : D * 0.8; })();
      const phase = lt < w2 ? 0 : lt < w3b ? 1 : 2, hold = phase === 1;
      const end = V(16, 0, 2);
      fisher(novaHi, p, { rod: "star", expr: "determined", armA: hold ? [-1.5, -0.4] : [-1.0, -0.6], armB: hold ? [1.4, 0.4] : [0.8, 0.7], rodDir: hold ? V(0.35, 0.95, 0) : V(0.7, 0.7, 0), bend: hold ? 0.9 : 0.5, pull: end, end, sag: 0, lw: 0.02, tint: STORMT, look: [0.6, 0] });
      const m = phase === 0 ? lerp(0.85, 0.5, sm(w1, w1 + 0.7, lt)) : phase === 1 ? lerp(0.5, 0.62, sm(w2, w2 + 0.5, lt)) : lerp(0.62, 0.5, sm(w3b, w3b + 0.6, lt));
      const strain = lerp(0.85, 0.3, sm(w1, D, lt)), prog = lerp(0.55, 0.92, sm(0, D, lt));
      reelBar({ z: 0.52 + Math.sin(lt * 1.2) * 0.05, m, hz: 0.21, prog, strain, t: lt * 0.3, in: true, fishC: "#2a0e5a" }, 1, W - 280, H * 0.2, 1.2);
      inkAt(phase === 1 ? "REEL..." : "EASE OFF...", W * 0.32, H * 0.12, 1, phase === 1 ? "#5dff8f" : "#9ef0ff", 92);
      return R0({ capY: H * 0.84, post: dofTo(head(novaHi), 0.0005, 0.006), fx: { vignette: 0.32 } });
    },

    // 20. And up it came! (the giant bursts out of the sea beside the boat, high into the lightning)
    up(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setSpot("abyss", "storm"); G.view(false); G.tick(t);
      const p = rideBoat("abyss", t, 2.2); rainOn(cam, t); lampL.position.copy(boatOf("abyss").localToWorld(V(-0.4, 1.9, 0))); lampL.intensity = 6;
      const tt = 0.2 + lt * 0.42, p0 = V(2.6, -1.5, -6.5), v = V(2.6, 9.5, 3.3); lev.visible = true; const sp = arcSp(p0, v, tt); lev.userData.pose((u) => { const q = sp(u); return [q[0], Math.max(q[1], -6), q[2]]; }, { R: 0.62, t, open: 1 }); G.focus(V(8, 4, -3), 20);
      aimC(cam, p.clone().add(V(lerp(-3.0, -3.6, k), lerp(0.9, 0.7, k), lerp(4.4, 5.2, k))), V(lerp(4.4, 4.8, k), lerp(1.8, 2.4, k), -3.0), lerp(58, 60, k));
      fisher(nova, p, { rod: "star", expr: "shock", armA: [-1.6, -0.4], armB: [1.5, 0.4], rodDir: V(0.4, 0.95, -0.2), bend: 0.8, pull: V(...sp(0)), end: V(...sp(0)), sag: 0, lw: 0.02, tint: "#ffffff" });
      splash(V(3.1, 0, -5.9), tt - 0.2, 220, 8, 4, 51, 2.2); spray.done(); G.ring(0, 3.1, -5.9, t - lt, 3); G.ring(1, 3.1, -5.9, t - lt + 0.3, 3);
      const fl = Math.max(0, 1 - Math.abs(lt - 0.35) / 0.2); G.setBolt(Math.max(fl, 0.0), V(-5, 80, -90), 17); flashL.intensity = 1.5 + fl * 3; G.amb.intensity = 0.5 + fl * 0.6;
      flash(0.4 * fl, "#e8f0ff"); speedLines(sm(0.05, 0.25, lt) * 0.8, lt, W / 2, H * 0.4, "#e0e8ff");
      return R0({ capY: H * 0.84, fx: { vignette: 0.25 } });
    },

    // 21. The Void Leviathan. Twelve and a half meters! (high in the air over the boat, glowing; the game's catch card:
    // NEW FISH! Void Leviathan, Mythic, 12.50 m, 4297 kg)
    reveal(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), tw = wordAt(sh, "s18", /^twelve/i, 0.5); G.setSpot("abyss", "storm"); G.view(false); G.tick(t);
      const p = rideBoat("abyss", t, 1.4); rainOn(cam, t); lampL.position.copy(boatOf("abyss").localToWorld(V(-0.4, 1.9, 0))); lampL.intensity = 6;
      const tt = 0.97 + lt * 0.06, p0 = V(2.6, -1.5, -6.5), v = V(2.6, 9.5, 3.3); lev.visible = true; const sp = arcSp(p0, v, tt); lev.userData.pose((u) => { const q = sp(u); return [q[0], Math.max(q[1], -6), q[2]]; }, { R: 0.62, t, open: 1 }); const hd = V(...sp(0)); G.focus(hd, 20);
      aimC(cam, p.clone().add(V(lerp(-3.4, -3.8, k), lerp(0.5, 0.4, k), lerp(5.4, 6.0, k))), V(4.8, lerp(2.6, 2.8, k), -3.0), 62);
      fisher(nova, p, { rod: "star", expr: "laugh", armA: [-2.5, 0.1], armB: [2.5, 0.1], rodDir: V(0.3, 0.95, -0.1), bend: 0.5, pull: hd, end: hd, sag: 0, lw: 0.02, tint: "#ffffff", bounce: Math.abs(Math.sin(lt * 9)) * 0.05 });
      flashL.intensity = 2; G.amb.intensity = 0.6; flash(0.6 * (1 - lt / 0.25), "#ff9ad8");
      if (lt > tw) kit.confetti(lt - tw, clamp((lt - tw) * 3) * 0.9);
      card(sm(0.05, 0.3, lt), { ban: "NEW FISH!", name: "Void Leviathan", rar: "Mythic", rc: "#ff58b0", len: "12.50 m", kg: "4297 kg", y: H * 0.2 });
      return R0({ capY: H * 0.84 });
    },

    // 22. And now it lives in her fish bowl. (back at the campfire: the laptop, the game's Aquarium, "Fish Bowl"; the
    // others crowding in behind her, jaws on the floor; a marshmallow catching fire)
    twist(lt, sh, t) {
      const cam = use(camp), D = sh.dur, k = ease(clamp(lt / D)), fb = wordAt(sh, "s19", /^fish/i, 0.6) - 0.1; camp.tick(t); lapScr.aq(t);
      const lap = camp.laptop; lap.position.set(0, 0.5, 2.08); lap.rotation.y = 0; camp.lid.rotation.x = -0.2; camp.scrGlow.intensity = 0.35;
      const sc = lap.localToWorld(V(0, 0.16, -0.12));
      const back = sm(fb + 0.15, D, lt);
      aimC(cam, sc.clone().add(V(lerp(0.05, 0.2, back), lerp(0.3, 0.75, back), lerp(2.2, 3.0, back))), sc.clone().add(V(0, lerp(0.85, 0.42, back), lerp(-0.3, -0.6, back))), lerp(44, 44, back));
      // the game's Aquarium on her laptop, full frame width, until the pull back
      const pa = 1 - sm(fb + 0.1, fb + 0.35, lt), PW = W - 40, PH = PW * 600 / 960, PX = 20, PY = H * 0.11;
      if (pa > 0) kit.draw((g) => { const s0 = 0.92 + 0.08 * eo(lt / 0.3); g.save(); g.globalAlpha = pa; g.translate(W / 2, PY + PH / 2); g.scale(s0, s0); g.translate(-W / 2, -(PY + PH / 2));
        g.fillStyle = "#1e222c"; rr(g, PX - 14, PY - 14, PW + 28, PH + 28, 30); g.fill(); g.lineWidth = 6; g.strokeStyle = "#0a0a12"; g.stroke(); g.drawImage(lapScr.canvas, PX, PY, PW, PH);
        const [ex, ey] = lapScr.canvas.eel || [480, 300], X = PX + ex * PW / 960, Y = PY + ey * PH / 600, lx = W * 0.62, ly = PY - 58;
        g.strokeStyle = "#141018"; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.moveTo(lx, ly + 40); g.lineTo(X + 10, Y - 50); g.stroke(); g.strokeStyle = "#ffd23f"; g.lineWidth = 11; g.stroke();
        const an = Math.atan2(Y - 50 - ly - 40, X + 10 - lx); g.save(); g.translate(X + 10, Y - 42); g.rotate(an); g.beginPath(); g.moveTo(14, 0); g.lineTo(-26, -22); g.lineTo(-26, 22); g.closePath(); g.lineWidth = 8; g.strokeStyle = "#141018"; g.stroke(); g.fillStyle = "#ffd23f"; g.fill(); g.restore();
        g.restore(); kit.ink(g, "HER FISH BOWL!", lx, ly, 92, "#ffd23f", -0.04, pa * clamp(lt / 0.25)); });
      P(nova, { pos: V(0, 0, 1.75), sit: 0.42, dir: -1, expr: "smug", armA: [0.6, 0.9], armB: [0.6, 0.9], look: [0, 0.3], tint: "#ffd8b0" });
      const jaw = lt > fb + 0.35; [[V(-0.58, 0, 1.3), 1], [V(0.6, 0, 1.3), -1]].forEach(([q, d], i) => P(pals[i], { pos: q, dir: d, expr: jaw ? "shock" : "surprised", look: [0, -0.4], armA: jaw ? [2.6, 0.3] : [0.5, 0.6], armB: jaw ? [2.5, 0.3] : [0.5, 0.6], tint: "#ffd8b0", bounce: jaw ? Math.abs(Math.sin(lt * 10 + i)) * 0.02 : 0 }));
      // a forgotten marshmallow, on fire
      const s0 = sticks[0]; s0.visible = true; s0.position.set(0.55, 0.3, 1.5); s0.rotation.set(0.9, 0, 0.3); s0.userData.m.material.color.set(jaw ? "#2a1a12" : "#fff8f0");
      
      if (jaw) inkAt("WHAT?!", W / 2, H * 0.12, (lt - fb - 0.4) / 0.3, "#ffd23f", 120, 0.05);
      return R0({ capY: H * 0.85, exposure: 1.05 });
    },
  };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { hideProps(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "HOOK A LEGEND.", chips: [["REEL LEGENDS", "#5dff8f"]], tFree: a.t + 0.05, genres: [wt(a, /^reel/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
