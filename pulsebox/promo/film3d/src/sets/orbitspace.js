// ORBIT SPACE: the world of "Why Pilots Let Go Early" (Orbit Hop). Two sets:
//  * createOrbitSpace: deep space in clean, saturated colour. A painted backdrop (navy-to-violet gradient, soft nebula
//    clouds in magenta and cyan, crisp stars, a glowing sun), a winding chain of 21 toy planets lying in one flat
//    "orbit plane" (y = 0), each with the game's dashed orbit ring around it, a few big background giants, the academy
//    station, and comet pods: little open bowls with a glowing nose, a thruster and a comet tail, a pilot sitting inside.
//  * createAcademyHall: the Orbit Academy classroom. A deep blue floor with light strips, pale walls, a huge round
//    window onto a ringed giant, and the painted RULE 1 board (setRule swaps its words).
// Flat colours (no photo textures) so celShade() turns them into smooth toon shading with ink outlines.
// The flight model follows orbit-hop.js: a pod circles its planet on its own; a tap sends it straight off along the
// way it was moving (the tangent); it is caught when it reaches the next planet's ring; one thruster per flight swings
// it toward the nearest planet ahead and speeds it up a little (x1.12).
import * as THREE from "three";
import { V, clamp, lerp, rng, canvas, ctex } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });

// ------------------------------------------------------------------ the painted backdrop
const MOODS = {
  //        top        mid        low        nebula A   nebula B   sun core   sun glow
  deep:   ["#060a2a", "#10206a", "#0a2a5a", "#2a7aff", "#38e0ff", "#fff6e0", "255,210,150"],
  nebula: ["#0a0624", "#3a1470", "#1a0e48", "#ff3fb0", "#7a4aff", "#fff2d8", "255,170,120"],
  gold:   ["#0a0a2a", "#2a1a5a", "#5a2a4a", "#ff7a3a", "#ffc23a", "#fffbe8", "255,190,90"],
};
function spaceSky(mood, { az = 0.6, el = 0.12 } = {}) {
  const P = MOODS[mood] || MOODS.deep, Wd = 4096, Hd = 2048, c = canvas(Wd, Hd), g = c.getContext("2d"), r = rng(mood.length * 97 + 11);
  const gr = g.createLinearGradient(0, 0, 0, Hd); gr.addColorStop(0, P[0]); gr.addColorStop(0.42, P[1]); gr.addColorStop(0.5, P[1]); gr.addColorStop(0.62, P[2]); gr.addColorStop(1, P[0]);
  g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd);
  // the nebula: big soft clouds along a tilted band, two colours, layered (screen) so it glows without going grey
  g.globalCompositeOperation = "screen";
  for (let i = 0; i < 70; i++) { const u = r(), x = u * Wd, y = Hd * (0.5 + 0.16 * Math.sin(u * TAU * 1.5 + 0.7)) + (r() - 0.5) * 380, rad = 140 + r() * 420, col = r() < 0.55 ? P[3] : P[4];
    const a = 0.05 + r() * 0.1; for (const ox of [0, -Wd, Wd]) { const rg = g.createRadialGradient(x + ox, y, 0, x + ox, y, rad); rg.addColorStop(0, hexA(col, a)); rg.addColorStop(1, hexA(col, 0)); g.fillStyle = rg; g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2); } }
  g.globalCompositeOperation = "source-over";
  // stars: crisp dots, a few bigger ones with a cross flare
  for (let i = 0; i < 2600; i++) { const x = r() * Wd, y = r() * Hd, s = r(), rr = 0.7 + s * s * 2.2; g.globalAlpha = 0.45 + 0.55 * r(); g.fillStyle = s > 0.92 ? "#bfe8ff" : s > 0.85 ? "#ffe8c0" : "#ffffff"; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const x = r() * Wd, y = Hd * (0.15 + r() * 0.7), L = 10 + r() * 18; g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); }
  // the sun: where the light comes from (three's equirect: u = atan(z, x) / 2pi + 0.5)
  const su = (Math.atan2(Math.sin(az), Math.cos(az)) / TAU + 0.5) * Wd, sv = (0.5 - Math.asin(Math.min(0.95, el)) / Math.PI) * Hd;
  for (const dx of [-Wd, 0, Wd]) { const x = su + dx; const gl = g.createRadialGradient(x, sv, 0, x, sv, 520); gl.addColorStop(0, `rgba(${P[6]},0.95)`); gl.addColorStop(0.25, `rgba(${P[6]},0.45)`); gl.addColorStop(1, `rgba(${P[6]},0)`);
    g.fillStyle = gl; g.fillRect(x - 520, sv - 520, 1040, 1040); g.fillStyle = P[5]; g.beginPath(); g.arc(x, sv, 46, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function hexA(hex, a) { const c = new THREE.Color(hex); return `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`; }

// ------------------------------------------------------------------ planets
// a planet's skin: a smooth base colour, soft bands, and the game's three darker crater spots
function planetTex(hue, kind, seed) {
  const c = canvas(1024, 512), g = c.getContext("2d"), r = rng(seed), base = new THREE.Color().setHSL(hue / 360, 0.72, 0.56);
  g.fillStyle = "#" + base.getHexString(); g.fillRect(0, 0, 1024, 512);
  if (kind === "bands") for (let i = 0; i < 9; i++) { const y = 40 + i * 50 + (r() - 0.5) * 20, h = 16 + r() * 30, k = new THREE.Color().setHSL((hue + (r() - 0.5) * 30) / 360, 0.7, 0.45 + r() * 0.25); g.fillStyle = "#" + k.getHexString(); g.beginPath();
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x * 0.012 + i) * 6); for (let x = 1024; x >= 0; x -= 16) g.lineTo(x, y + h + Math.sin(x * 0.01 + i * 2) * 6); g.closePath(); g.fill(); }
  else { const dark = new THREE.Color().setHSL(hue / 360, 0.6, 0.42); g.fillStyle = "#" + dark.getHexString();
    for (let i = 0; i < 7; i++) { const x = r() * 1024, y = 120 + r() * 280, rr = 22 + r() * 52; for (const ox of [0, -1024, 1024]) { g.beginPath(); g.ellipse(x + ox, y, rr * 1.4, rr, 0, 0, TAU); g.fill(); } }
    const lite = new THREE.Color().setHSL(hue / 360, 0.75, 0.7); g.fillStyle = "#" + lite.getHexString(); g.globalAlpha = 0.6;
    for (let i = 0; i < 5; i++) { const x = r() * 1024, y = 60 + r() * 390, rr = 30 + r() * 60; for (const ox of [0, -1024, 1024]) { g.beginPath(); g.ellipse(x + ox, y, rr * 1.8, rr * 0.5, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1; }
  return ctex(c);
}
export function makePlanet({ r = 4, hue = 200, kind = "craters", ring = false, seed = 1 } = {}) {
  const g = new THREE.Group();
  const ball = mesh(new THREE.SphereGeometry(r, 64, 32), std(0xffffff, { map: planetTex(hue, kind, seed), roughness: 0.75 })); ball.rotation.z = 0.25; g.add(ball); g.userData.ball = ball;
  if (ring) { const rg = new THREE.RingGeometry(r * 1.35, r * 1.95, 96), rc = new THREE.Color().setHSL(((hue + 60) % 360) / 360, 0.75, 0.72);
    const rm = mesh(rg, std(rc, { side: THREE.DoubleSide, roughness: 0.5 })); rm.rotation.x = -Math.PI / 2 + 0.32; rm.rotation.y = 0.25; rm.userData.noInk = true; g.add(rm); g.userData.ring = rm; }
  return g;
}
// the game's dashed orbit ring: short glowing dashes round the planet in the orbit plane (spinning with the pod)
function orbitRing(R, color = 0x7cf2ff) {
  const g = new THREE.Group(), n = Math.max(24, Math.round(R * TAU / 1.1)), mat = glow(color, { transparent: true, opacity: 0.85 }), dl = (R * TAU / n) * 0.42;
  const geo = new THREE.BoxGeometry(dl, 0.07, 0.16);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, m = new THREE.Mesh(geo, mat); m.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); m.rotation.y = -a + Math.PI / 2; m.userData.noInk = true; g.add(m); }
  g.userData.mat = mat; return g;
}

// ------------------------------------------------------------------ the chain: 21 planets winding away down -z
// each: centre c (y = 0), radius r, orbit radius R (where pods circle), spin s (+1 = counter-clockwise seen from above)
export const CHAIN = (() => {
  const r = rng(4711), out = []; let x = 0, z = 0;
  for (let i = 0; i < 21; i++) {
    const rad = i === 0 ? 4.6 : 2.6 + r() * 2.4, hue = (i * 47 + 190) % 360;
    out.push({ c: V(x, 0, z), r: rad, R: rad + 2.0, s: i % 3 === 1 ? -1 : 1, hue, kind: i % 4 === 2 ? "bands" : "craters", ring: i % 5 === 3 });
    const d = 19 + r() * 6, a = -Math.PI / 2 + Math.sin(i * 1.3) * 0.75 + (r() - 0.5) * 0.3; x += Math.cos(a) * d; z += Math.sin(a) * d;
  }
  return out;
})();

// ------------------------------------------------------------------ the flight model (orbit-hop.js, in metres)
// pos on an orbit, the tangent there, and a whole run of hops as a sampled path. policy(i) for each hop: "early" (let go
// when the straight line from the pod passes through the next planet's centre: a clean hop), or "closest" (let go at the
// point of the orbit nearest the next planet: flies off sideways), with thrust: true to burn one thruster 0.35 s later.
export const orbitPos = (p, a) => V(p.c.x + Math.cos(a) * p.R, 0, p.c.z + Math.sin(a) * p.R);
export const tangent = (p, a) => V(-Math.sin(a) * p.s, 0, Math.cos(a) * p.s);
const W_ORB = 1.7, SPEED = 13;   // orbit spin (rad/s) and launch speed (m/s)
export function releaseAngle(p, q, policy) {
  const toQ = Math.atan2(q.c.z - p.c.z, q.c.x - p.c.x);
  if (policy === "closest") return toQ;
  // early: walk back from the closest point until the tangent line passes through q's centre
  let best = toQ, bv = 1e9;
  for (let k = 0; k < 720; k++) { const a = toQ - p.s * (k / 720) * Math.PI, P = orbitPos(p, a), T = tangent(p, a), d = q.c.clone().sub(P), along = d.dot(T), miss = Math.abs(d.x * T.z - d.z * T.x);
    if (along > 0 && miss < bv) { bv = miss; best = a; } }
  return best;
}
// a run: starts circling planet `from` at angle a0 at t = 0; hops[] = [{ policy, wait, thrust }] (wait: whole extra
// laps before letting go). Returns sample(t) -> { pos, dir, planet (index or -1), fuel, burn (0..1), event }
export function planRun(from, a0, hops, { fuel = 3, dt = 1 / 120, tail = 4 } = {}) {
  const S = []; let i = from, a = a0, t = 0, f = fuel, h = 0, mode = "orbit", pos = orbitPos(CHAIN[i], a), vel = V(0, 0, 0), flyT = 0, used = false, burnT = 0, target = null, lost = false, events = [];
  const push = () => S.push({ t, pos: pos.clone(), dir: mode === "orbit" ? tangent(CHAIN[i], a) : vel.clone().normalize(), planet: mode === "orbit" ? i : -1, fuel: f, burn: clamp(burnT / 0.35), lost });
  let laps = 0, lastA = a;
  while (t < 200) {
    push();
    if (mode === "orbit") {
      const p = CHAIN[i], hop = hops[h];
      a += p.s * W_ORB * dt; pos = orbitPos(p, a);
      if (!hop) { if (t > (events.length ? events[events.length - 1].t : 0) + tail) break; t += dt; continue; }
      const q = CHAIN[i + 1], rel = releaseAngle(p, q, hop.policy), crossed = Math.sin((a - rel)) * p.s >= 0 && Math.sin((lastA - rel)) * p.s < 0 && Math.cos(a - rel) > 0;
      if (crossed) { if (laps >= (hop.wait || 0)) { mode = "fly"; vel = tangent(p, a).multiplyScalar(SPEED); flyT = 0; used = false; target = i + 1; events.push({ t, type: "launch", from: i, hop: h }); } else laps++; }
      lastA = a;
    } else {
      flyT += dt; pos.addScaledVector(vel, dt);
      const hop = hops[h];
      if (hop && hop.thrust && !used && f > 0 && flyT > 0.35) {   // the thruster: turn toward the nearest planet ahead (max 2.4 rad), +12% speed
        let best = CHAIN[target], bd = 1e9; CHAIN.forEach((p, j) => { const d = p.c.clone().sub(pos); if (j !== i && d.dot(vel) > 0 && d.length() < bd) { bd = d.length(); best = p; } });
        const cur = Math.atan2(vel.z, vel.x), want = Math.atan2(best.c.z - pos.z, best.c.x - pos.x); let da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); da = clamp(da, -2.4, 2.4);
        const sp = vel.length() * 1.12; vel.set(Math.cos(cur + da) * sp, 0, Math.sin(cur + da) * sp); used = true; f--; burnT = 0.35; events.push({ t, type: "burn", hop: h });
      }
      if (burnT > 0) burnT -= dt;
      let caught = -1; CHAIN.forEach((p, j) => { if (j !== i && caught < 0 && pos.distanceTo(p.c) <= p.R + 0.25) caught = j; });
      if (caught >= 0) { i = caught; a = Math.atan2(pos.z - CHAIN[i].c.z, pos.x - CHAIN[i].c.x); pos = orbitPos(CHAIN[i], a); lastA = a; mode = "orbit"; laps = 0; events.push({ t, type: "catch", at: i, clean: !used, hop: h }); h++; }
      else if (flyT > 3.2 && !lost) { lost = true; events.push({ t, type: "lost", hop: h }); }
      if (lost && flyT > 3.2 + tail) break;
    }
    t += dt;
  }
  push();
  const sample = (tt) => { const k = clamp(tt / dt, 0, S.length - 1), j = Math.floor(k), u = k - j, A = S[j], B = S[Math.min(S.length - 1, j + 1)];
    return { ...A, pos: A.pos.clone().lerp(B.pos, u), dir: A.dir.clone().lerp(B.dir, u).normalize() }; };
  return { sample, events, end: t, S };
}

// ------------------------------------------------------------------ a comet pod
// an open round bowl (the pilot sits in it), a rim, a glowing nose orb in front (+x), a thruster at the back with a
// flame, and a soft comet tail. setPod(pod, { burn, tail })
export function makePod(c0 = "#7cf2ff", c1 = "#2a7bff") {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const shell = mesh(new THREE.SphereGeometry(0.78, 40, 20, 0, TAU, Math.PI * 0.46, Math.PI * 0.54), std(c1, { side: THREE.DoubleSide, roughness: 0.4 })); body.add(shell);
  const rim = mesh(new THREE.TorusGeometry(0.77, 0.09, 12, 40), std(0xf2f4ff, { roughness: 0.35 }), 0, 0.09, 0); rim.rotation.x = Math.PI / 2; body.add(rim);
  const stripe = mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 40), std(c0, { roughness: 0.4 }), 0, -0.22, 0); stripe.rotation.x = Math.PI / 2; stripe.userData.noInk = true; body.add(stripe);
  const nose = mesh(new THREE.SphereGeometry(0.26, 24, 12), glow(c0), 0.86, -0.06, 0, false); nose.userData.noInk = true; body.add(nose);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(1.3); halo.position.set(0.86, -0.06, 0); body.add(halo);
  const noz = mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.34, 16), std(0x5a6278, { roughness: 0.4, metalness: 0.3 }), -0.86, -0.1, 0); noz.rotation.z = Math.PI / 2; body.add(noz);
  const flame = mesh(new THREE.ConeGeometry(0.2, 1.2, 16, 1, true), glow(0xffb347, { transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }), -1.6, -0.1, 0, false); flame.rotation.z = Math.PI / 2; flame.userData.noInk = true; body.add(flame);
  const fcore = mesh(new THREE.ConeGeometry(0.1, 0.7, 12, 1, true), glow(0xfff2c0, { transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }), -1.35, -0.1, 0, false); fcore.rotation.z = Math.PI / 2; fcore.userData.noInk = true; body.add(fcore);
  // the tail: a long soft cone in the skin's second colour, fading out behind
  const tail = mesh(new THREE.ConeGeometry(0.5, 1, 24, 1, true), new THREE.MeshBasicMaterial({ map: tailTex(), color: c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }), 0, 0, 0, false);
  tail.rotation.z = -Math.PI / 2; tail.userData.noInk = true; body.add(tail);
  g.userData = { body, flame, fcore, tail, halo, nose };
  setPod(g, {}); return g;
}
export function setPod(pod, { burn = 0, tail = 1, dir = null, t = 0 } = {}) {
  const u = pod.userData, b = burn > 0.01;
  u.flame.visible = u.fcore.visible = b; const fl = 0.6 + burn * 1.6 + Math.sin(t * 60) * 0.12; u.flame.scale.set(1, fl, 1); u.flame.position.x = -1.0 - fl * 0.6; u.fcore.scale.set(1, fl, 1); u.fcore.position.x = -0.95 - fl * 0.35;
  u.tail.visible = tail > 0.02; const L = 1.5 + tail * 4.5; u.tail.scale.set(1, L, 1); u.tail.position.set(-0.6 - L / 2, 0.05, 0); u.tail.material.opacity = clamp(tail) * 0.75;
  if (dir) pod.rotation.y = -Math.atan2(dir.z, dir.x);
}
let gT = null, tT = null;
function glowTex() { if (gT) return gT; const c = canvas(128, 128), g = c.getContext("2d"), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.3, "rgba(255,255,255,0.5)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); return (gT = ctex(c)); }
function tailTex() { if (tT) return tT; const c = canvas(64, 256), g = c.getContext("2d"), lg = g.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.75, "rgba(255,255,255,0.55)"); lg.addColorStop(1, "rgba(255,255,255,0.95)"); g.fillStyle = lg; g.fillRect(0, 0, 64, 256); return (tT = ctex(c)); }

// a floating hologram sign (a flat card, unlit, glowing edge): the final-test board, labels
export function holoSign(lines, { w = 6, h = 2.4, col = "#7cf2ff", bg = "rgba(10,20,60,0.82)" } = {}) {
  const c = canvas(1024, Math.round(1024 * h / w)), g = c.getContext("2d"), H2 = c.height;
  g.fillStyle = bg; roundRect(g, 8, 8, 1008, H2 - 16, 40); g.fill(); g.lineWidth = 12; g.strokeStyle = col; g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; const n = lines.length;
  lines.forEach((ln, i) => { const [txt, px, fc] = Array.isArray(ln) ? ln : [ln, 120, "#ffffff"]; g.font = `400 ${px}px 'Luckiest Guy', Nunito`; g.lineJoin = "round"; g.lineWidth = px * 0.14; g.strokeStyle = "#0b0d1a"; const y = H2 * (i + 0.5) / n + 6; g.strokeText(txt, 512, y); g.fillStyle = fc; g.fillText(txt, 512, y); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  m.userData.noInk = true; m.renderOrder = 3; return m;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ------------------------------------------------------------------ the station (the academy's dock, by planet 0)
function station() {
  const g = new THREE.Group(), hull = std(0xe8ecf8, { roughness: 0.45 }), trim = std(0x2a3a7a, { roughness: 0.5 }), acc = std(0xff7a3a, { roughness: 0.5 });
  g.add(mesh(new THREE.CylinderGeometry(6, 6.6, 1.6, 48), hull, 0, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(6.7, 6.7, 0.35, 48), trim, 0, -0.9, 0));
  const dome = mesh(new THREE.SphereGeometry(4.2, 40, 16, 0, TAU, 0, Math.PI / 2), std(0x9fe8ff, { transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 0.8, 0, false); dome.userData.noInk = true; g.add(dome);
  g.add(mesh(new THREE.CylinderGeometry(1.2, 1.6, 5, 24), hull, 0, -3.2, 0)); g.add(mesh(new THREE.SphereGeometry(1.4, 24, 12), acc, 0, -5.8, 0));
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, arm = bx(5, 0.4, 0.8, hull, Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5); arm.rotation.y = -a; g.add(arm);
    const pan = bx(4.6, 0.12, 2.4, std(0x2a5ad8, { roughness: 0.3, metalness: 0.2 }), Math.cos(a) * 12.4, 0, Math.sin(a) * 12.4); pan.rotation.y = -a; g.add(pan);
    const lamp = mesh(new THREE.SphereGeometry(0.28, 12, 8), glow(i % 2 ? 0x7cf2ff : 0xff7ae0), Math.cos(a) * 6.7, 0.2, Math.sin(a) * 6.7, false); lamp.userData.noInk = true; g.add(lamp); }
  return g;
}

export function createOrbitSpace(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 20000);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 1200; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0x9ab8ff, 0x6a3a9a, 0.55), amb = new THREE.AmbientLight(0xd8d0ff, 0.35); scene.add(hemi, amb);
  const world = new THREE.Group(); scene.add(world);
  // the chain
  const planets = CHAIN.map((p, i) => { const pl = makePlanet({ r: p.r, hue: p.hue, kind: p.kind, ring: p.ring, seed: 31 + i * 7 }); pl.position.copy(p.c); world.add(pl);
    const ring = orbitRing(p.R); ring.position.copy(p.c); ring.position.y -= 0.85; world.add(ring);   /* (just under the pods, so close-ups are not sliced by it) */ pl.userData.orbit = ring; return pl; });
  // the finish beacon on the last planet: a gold ring and a chequered flag on a pole
  const last = CHAIN[20], beacon = new THREE.Group(); beacon.position.copy(last.c); world.add(beacon);
  { const gr = mesh(new THREE.TorusGeometry(last.R + 0.5, 0.12, 8, 96), glow(0xffd23d)); gr.rotation.x = Math.PI / 2; gr.position.y = -0.85; gr.userData.noInk = true; beacon.add(gr);
    beacon.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 8), std(0xf2f2f2), 0, last.r + 2.2, 0));
    const fc = canvas(256, 160), fg = fc.getContext("2d"); for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) { fg.fillStyle = (x + y) % 2 ? "#111" : "#fff"; fg.fillRect(x * 32, y * 32, 32, 32); }
    const flag = mesh(new THREE.PlaneGeometry(2.2, 1.4), std(0xffffff, { map: ctex(fc), side: THREE.DoubleSide }), 1.15, last.r + 3.7, 0); flag.userData.noInk = true; beacon.add(flag); }
  // big background giants (far off, for scale and colour) and the academy station near the start
  const giants = [[V(-230, -70, -160), 80, 280, "bands", false], [V(220, 30, -420), 46, 20, "craters", false], [V(-90, 60, -640), 30, 330, "craters", true], [V(140, -70, 60), 40, 150, "bands", false]].map(([p, r, h, k, ring], i) => {
    const pl = makePlanet({ r, hue: h, kind: k, ring, seed: 500 + i }); pl.position.copy(p); world.add(pl); return pl; });
  const dock = station(); dock.position.set(-26, -4, 10); dock.rotation.y = 0.5; world.add(dock);
  // the final-test board floating over the start
  const board = holoSign([["FINAL TEST", 150, "#ffd23d"], ["20 PLANETS · 3 THRUSTERS", 92, "#ffffff"]], { w: 9, h: 3.2 }); board.position.set(-3, 7.5, 6); world.add(board);

  // ---- moods: the backdrop is painted, the light follows it
  let mood = null; const sunDir = new THREE.Vector3(), skyCache = {};
  const L = { deep: [0xfff2e0, 2.3, 0x8ab0ff, 0.55, 0.3], nebula: [0xffe0d0, 2.2, 0xd08aff, 0.6, 0.32], gold: [0xffc890, 2.5, 0xff9ab8, 0.5, 0.3] };
  function setMood(m, o = {}) {
    mood = m; const az = o.az ?? 0.6, el = o.el ?? 0.18;
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2) + el.toFixed(2); scene.background = skyCache[key] ||= spaceSky(m, { az, el }); scene.backgroundIntensity = 1;
    const l = L[m]; sun.color.set(l[0]); sun.intensity = o.sunI ?? l[1]; hemi.color.set(l[2]); hemi.intensity = l[3]; amb.intensity = l[4];
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 500); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  // spin the planets and run the dashes round each orbit
  const tick = (t) => { planets.forEach((pl, i) => { pl.userData.ball.rotation.y = t * 0.15 * (i % 2 ? 1 : -1); pl.userData.orbit.rotation.y = -t * 0.35 * CHAIN[i].s; }); giants.forEach((g, i) => (g.userData.ball.rotation.y = t * 0.03 * (i + 1))); dock.rotation.y = 0.5 + t * 0.05; };
  setMood("deep"); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.5, radius: 0.5, threshold: 0.88 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, tick, planets, giants, dock, board, beacon, world, get mood() { return mood; } };
}

// ------------------------------------------------------------------ the Orbit Academy classroom
function ruleTex(lines, crossed = false) {
  const c = canvas(1024, 720), g = c.getContext("2d");
  g.fillStyle = "#1e2a6a"; roundRect(g, 10, 10, 1004, 700, 36); g.fill(); g.lineWidth = 20; g.strokeStyle = "#ffd23d"; g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "400 150px 'Luckiest Guy', Nunito"; g.lineJoin = "round"; g.lineWidth = 20; g.strokeStyle = "#0b0d1a"; g.strokeText("RULE 1", 512, 150); g.fillStyle = "#ffd23d"; g.fillText("RULE 1", 512, 150);
  lines.forEach((ln, i) => { const y = 340 + i * 150; g.font = "400 112px 'Luckiest Guy', Nunito"; g.lineWidth = 16; g.strokeStyle = "#0b0d1a"; g.strokeText(ln, 512, y); g.fillStyle = "#ffffff"; g.fillText(ln, 512, y); });
  if (crossed) { g.lineCap = "round"; g.lineWidth = 34; g.strokeStyle = "#ff3a4a"; g.beginPath(); g.moveTo(120, 280); g.lineTo(900, 620); g.stroke(); }
  return ctex(c);
}
export function createAcademyHall(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 6000);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x3a4a8a, 0.75), amb = new THREE.AmbientLight(0xe8ecff, 0.55); scene.add(hemi, amb);
  const fill = new THREE.PointLight(0x9fd8ff, 18, 22, 1.6); fill.position.set(0, 6.5, 4); scene.add(fill);
  const room = new THREE.Group(); scene.add(room);
  const WIN = { x: 0, y: 4.4, r: 3.7 }, wall = std(0x2fb8c4, { roughness: 0.7 }), trim = std(0x2a3a7a, { roughness: 0.5 });
  // floor: deep blue panels with glowing strips
  const floor = mesh(new THREE.PlaneGeometry(22, 18), std(0x26346e, { roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 2; floor.userData.noInk = true; room.add(floor);
  for (let i = -3; i <= 3; i++) { const s = mesh(new THREE.BoxGeometry(0.08, 0.02, 16), glow(0x5fd8ff), i * 2.8, 0.01, 2, false); s.userData.noInk = true; room.add(s); }
  // the back wall with the big round window
  const sh = new THREE.Shape(); sh.moveTo(-11, 0); sh.lineTo(11, 0); sh.lineTo(11, 9.5); sh.lineTo(-11, 9.5); sh.closePath();
  const hole = new THREE.Path(); hole.absarc(WIN.x, WIN.y, WIN.r, 0, TAU, true); sh.holes.push(hole);
  const back = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 64 }), wall); back.position.z = -6.5; room.add(back);
  const frame = mesh(new THREE.TorusGeometry(WIN.r, 0.28, 16, 96), trim, WIN.x, WIN.y, -5.95); room.add(frame);
  const bar = bx(WIN.r * 2, 0.16, 0.16, trim, WIN.x, WIN.y, -6.1); room.add(bar); const bar2 = bx(0.16, WIN.r * 2, 0.16, trim, WIN.x, WIN.y, -6.1); room.add(bar2);
  // side walls, a low ceiling band, wall panels and lamps
  for (const s of [-1, 1]) { const w = bx(0.5, 9.5, 18, wall, s * 11, 4.75, 2.5); room.add(w);
    for (let k = 0; k < 3; k++) { const p = bx(0.12, 2.6, 3.4, std(0x2490a8), s * 10.7, 3.4, -3.6 + k * 4.6); room.add(p); const l = mesh(new THREE.BoxGeometry(0.1, 0.12, 3.2), glow(0x9fe8ff), s * 10.62, 5.1, -3.6 + k * 4.6, false); l.userData.noInk = true; room.add(l); } }
  room.add(bx(22.5, 0.5, 18, std(0x26346e), 0, 9.75, 2.5));
  // the front wall (behind the class): a big door with a glowing frame, round portholes, a pennant row
  room.add(bx(22, 9.5, 0.5, wall, 0, 4.75, 11.5));
  room.add(bx(3.2, 5.2, 0.2, std(0x3a4a8a), 0, 2.6, 11.2)); { const fr = mesh(new THREE.BoxGeometry(3.5, 0.14, 0.1), glow(0x7cf2ff), 0, 5.25, 11.1, false); fr.userData.noInk = true; room.add(fr); }
  for (const x of [-7, -3.8, 3.8, 7]) { const ph = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 32), std(0x9fd0ff, { roughness: 0.2 }), x, 5.6, 11.2); ph.rotation.x = Math.PI / 2; room.add(ph); const tr = mesh(new THREE.TorusGeometry(0.82, 0.1, 10, 32), trim, x, 5.6, 11.12); room.add(tr); }
  { const cols = ["#ff3d5e", "#ffd23d", "#3de0ff", "#3dff7a", "#ff7ae0"]; for (let i = 0; i < 18; i++) { const f = mesh(new THREE.ConeGeometry(0.28, 0.6, 3), std(cols[i % 5]), -9.5 + i * 1.12, 8.4, 11.1); f.rotation.z = Math.PI; f.userData.noInk = true; room.add(f); } }
  // the rule board on the wall to the right of the window
  const rule = mesh(new THREE.PlaneGeometry(4.6, 3.24), new THREE.MeshBasicMaterial({ map: ruleTex(["LET GO AT THE", "CLOSEST POINT"]), toneMapped: false }), 7.4, 4.6, -5.95, false); rule.userData.noInk = true; room.add(rule);
  room.add(bx(4.9, 3.5, 0.1, trim, 7.4, 4.6, -6.02));
  const rules = {};
  const setRule = (key, lines, crossed) => { rules[key] ||= ruleTex(lines, crossed); rule.material.map = rules[key]; };
  setRule("old", ["LET GO AT THE", "CLOSEST POINT"]);
  // a teacher's desk and a model planet on a stand (orbit ring and a little pod) on the left
  const desk = new THREE.Group(); desk.position.set(-6.4, 0, -3.4); room.add(desk);
  desk.add(bx(3.2, 0.18, 1.4, std(0x3a4a8a), 0, 1.05, 0)); for (const s of [-1, 1]) desk.add(bx(0.18, 1.0, 1.2, std(0x2a3a6a), s * 1.4, 0.5, 0));
  const model = makePlanet({ r: 0.42, hue: 30, seed: 9 }); model.position.set(-0.6, 1.62, 0); desk.add(model); desk.add(mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.4, 8), std(0x8890a8), -0.6, 1.2, 0));
  const mring = orbitRing(0.72, 0x7cf2ff); mring.position.copy(model.position); desk.add(mring); mring.children.forEach((m) => m.scale.set(0.35, 0.6, 0.6));
  // outside the window: a ringed giant, a little moon and the backdrop
  const outside = new THREE.Group(); scene.add(outside);
  const giant = makePlanet({ r: 60, hue: 22, kind: "bands", ring: true, seed: 77 }); giant.position.set(-30, -18, -190); outside.add(giant);
  const moon = makePlanet({ r: 9, hue: 190, seed: 78 }); moon.position.set(46, 28, -150); outside.add(moon);
  let mood = null; const sunDir = new THREE.Vector3(), skyCache = {};
  const L = { deep: [0xfff2e0, 2.2, 0xc8d8ff, 0.75, 0.55, 0x9fd8ff], gold: [0xffc890, 2.8, 0xffc8b0, 0.7, 0.5, 0xffb070], nebula: [0xffe0d0, 2.2, 0xe0b0ff, 0.75, 0.55, 0xd08aff] };
  function setMood(m, o = {}) {
    mood = m; const az = o.az ?? -1.75, el = o.el ?? 0.2;
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2) + el.toFixed(2); scene.background = skyCache[key] ||= spaceSky(m, { az, el }); scene.backgroundIntensity = 1;
    const l = L[m]; sun.color.set(l[0]); sun.intensity = o.sunI ?? l[1]; hemi.color.set(l[2]); hemi.intensity = l[3]; amb.intensity = l[4]; fill.color.set(l[5]);
  }
  function focus(p, rad = 14) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 120); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const tick = (t) => { giant.userData.ball.rotation.y = t * 0.02; model.userData.ball.rotation.y = t * 0.5; mring.rotation.y = -t * 0.6; };
  setMood("deep"); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.5, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, tick, setRule, rule, desk, model, WIN, giant, get mood() { return mood; } };
}
