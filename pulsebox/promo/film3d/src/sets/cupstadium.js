// CUP STADIUM: the world of "Last Kick". Penalty Shootout's stadium (penalty-shootout.js draws it from behind the
// penalty spot: a floodlit bowl of fans in each side's colours, scrolling LED boards behind the goal with PULSEBOX CUP
// and the other Pulsebox games on them, a mowed pitch in 1.5 m stripes, the goal line, the six-yard box, the penalty
// box and the spot), built in 3D at golden hour and cel-shaded (celshade.js). The game's goal is 7.32 m x 2.44 m with
// a 2 m deep net and the spot 11 m out; everything here is that pitch at SC metres per game metre (the chibi cast
// is small), so game (x, y, z) maps straight to (x, y, z) * SC: the goal line at z = 0, the posts at x = +-HW, the spot
// at z = SPOT, the kicker's camera out at +z. Added for the film: four floodlight pylons, a big screen above the stand
// behind the goal (the game's scoreboard: names, five dots each, ticks and crosses), corner flags, a painted dusk sky.
// The ball (the game's Classic ball: white with black patches), its trail (white, yellow when it's hit hard, as the
// game draws it), the net (it bulges where the ball hits) and two big keeper gloves are moved by the film.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvas, ctex, V, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const SC = 0.6, HW = 3.66 * SC, GH = 2.44 * SC, SPOT = 11 * SC, DEPTH = 2 * SC, BR = 0.12;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
const colorGeo = (geo, hex) => { const c = new THREE.Color(hex), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo; };
export const P1C = "#ffd23f", P2C = "#3ddc84";   // the game's 2-player colours (Player 1 yellow, Player 2 green)

function skyTex() {
  // dusk behind the goal: deep blue overhead, violet, a pink band and warm gold at the horizon, flat painted clouds
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#1e2c86"); gr.addColorStop(0.4, "#5a4cc4"); gr.addColorStop(0.72, "#ff7ea6"); gr.addColorStop(1, "#ffbe6a"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#ffbe6a"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  for (let i = 0; i < 90; i++) { const x = (i * 733) % Wd, y = ((i * 379) % 140) + 10; g.fillStyle = `rgba(255,255,240,${0.25 + (i % 5) * 0.1})`; g.beginPath(); g.arc(x, y, 1.5 + (i % 3), 0, TAU); g.fill(); }
  let s = 23; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const CL = ["#ffe6d4", "#ffa2a6", "#b07ab8"];
  for (let k = 0; k < 24; k++) { const cx = r() * Wd, cy = Hd * (0.2 + r() * 0.24), w = 150 + r() * 300, h = w * (0.2 + r() * 0.1);
    for (const [col, dy, sc] of [[CL[2], h * 0.2, 1], [CL[1], h * 0.07, 0.96], [CL[0], -h * 0.05, 0.82]]) { g.fillStyle = col;
      for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
      for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }

// the game's ad boards: blue and purple panels with the names in pale blue and pink (penalty-shootout.js stadium())
const ADS = ["PULSEBOX CUP", "FLOP HOOPS", "CLUCK LAUNCH", "STRATA", "DEAD AIR"];
function adTex() {
  return signTex((g, w, h) => { const n = 5, pw = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "#0a3a6a" : "#5a1a6a"; g.fillRect(i * pw, 0, pw, h); g.fillStyle = "#0a0e1c"; g.fillRect(i * pw, 0, 4, h);
      g.font = `400 ${h * 0.62}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = i % 2 ? "#7ad0ff" : "#ff9af0"; g.fillText(ADS[i], i * pw + pw / 2, h * 0.54, pw * 0.9); } }, 2560, 128);
}

// the Classic ball: white, twelve black pentagons (an icosahedron's corners)
export function makeBall(r = BR) {
  const g = new THREE.Group(), b = mesh(new THREE.SphereGeometry(r, 32, 22), std("#ffffff", 0.35, { emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }));
  g.add(b); const ico = new THREE.IcosahedronGeometry(1, 0), pos = ico.attributes.position, seen = [], pm = std("#1a1a1a", 0.5);
  for (let i = 0; i < pos.count; i++) { const n = V(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize(); if (seen.some((q) => q.distanceTo(n) < 0.01)) continue; seen.push(n);
    const p = mesh(new THREE.CircleGeometry(r * 0.36, 5), pm, 0, 0, 0, false); p.position.copy(n.clone().multiplyScalar(r * 1.004)); p.lookAt(n.clone().multiplyScalar(3)); p.userData.noInk = true; b.add(p); }
  g.userData = { b, r }; return g;
}

export function createCupStadium() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 600);
  const sun = new THREE.DirectionalLight(0xffe2c4, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 200; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xc8d4ff, 0x3a7a3a, 0.65), amb = new THREE.AmbientLight(0xffeef4, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xe8a0b0, 60, 260);
  scene.background = skyTex();
  // the low sun is behind the kicker's camera, a little to the right: it lights the goal, the keeper and the far stand
  const sunDir = V(0.42, 0.5, 0.76).normalize();
  const world = new THREE.Group(); scene.add(world);

  // ---- the pitch: mowed stripes 1.5 game metres deep (as the game draws them), a darker surround
  { const P = [], C = [], A = new THREE.Color("#46b848"), B = new THREE.Color("#3aa63e"), st = 1.5 * SC;
    for (let z = -12; z < 44; z += st) { const k = Math.floor(z / st + 1000) % 2, c = k ? A : B; for (const [px, pz] of [[-26, z], [-26, z + st], [26, z + st], [-26, z], [26, z + st], [26, z]]) { P.push(px, 0, pz); C.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const f = mesh(geo, std(0xffffff, 0.92, { vertexColors: true }), 0, 0, 0, false); f.userData.noInk = true; world.add(f);
    const out = mesh(new THREE.PlaneGeometry(300, 300), std("#2e7a36", 0.95), 0, -0.01, 0, false); out.rotation.x = -Math.PI / 2; out.userData.noInk = true; world.add(out); }
  // ---- the lines (game metres: the goal line, the six-yard box 5.5 deep and 18.32 wide, the penalty box 16.4 deep and
  // 40.32 wide, the spot), plus the arc and the touchlines a real pitch has
  { const white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), lw = 0.09;
    const seg = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), m = mesh(new THREE.PlaneGeometry(l + lw, lw), white, (x0 + x1) / 2, 0.004, (z0 + z1) / 2, false); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(z1 - z0, x1 - x0); m.userData.noInk = true; world.add(m); };
    const g = (x0, z0, x1, z1) => seg(x0 * SC, z0 * SC, x1 * SC, z1 * SC);
    g(-34, 0, 34, 0); g(-9.16, 0, -9.16, 5.5); g(-9.16, 5.5, 9.16, 5.5); g(9.16, 5.5, 9.16, 0); g(-20.16, 0, -20.16, 16.4); g(-20.16, 16.4, 20.16, 16.4); g(20.16, 16.4, 20.16, 0);
    g(-34, 0, -34, 60); g(34, 0, 34, 60);
    const a0 = Math.acos(5.4 / 9.15); for (let i = 0; i < 24; i++) { const u0 = -Math.PI / 2 + (i / 24 - 0.5) * 2 * (Math.PI / 2 - a0) * 1.0, u1 = -Math.PI / 2 + ((i + 1) / 24 - 0.5) * 2 * (Math.PI / 2 - a0);
      g(Math.cos(u0) * 9.15, 11 - Math.sin(u0) * 9.15, Math.cos(u1) * 9.15, 11 - Math.sin(u1) * 9.15); }
    const spot = mesh(new THREE.CircleGeometry(0.16, 24), white, 0, 0.005, SPOT, false); spot.rotation.x = -Math.PI / 2; spot.userData.noInk = true; world.add(spot); }

  // ---- the goal: white posts and bar, the net (a fine white mesh) back, sides and roof, two dark frame bars behind
  const goal = new THREE.Group(); world.add(goal);
  const NETC = (() => { const c = canvas(256, 256), g = c.getContext("2d"); g.clearRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 5; for (let k = 0; k <= 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } return c; })();
  const netMat = (rx, ry) => { const t = ctex(NETC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, depthWrite: true, fog: true, color: "#f4f2ff" }); };
  const cell = 0.3 * SC;   // the game's net squares: 0.3 m
  const back = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, GH, 48, 16), netMat(HW * 2 / cell, GH / cell)); back.position.set(0, GH / 2, -DEPTH); back.userData.noInk = true; goal.add(back);
  const base = back.geometry.attributes.position.array.slice();
  for (const sd of [-1, 1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(DEPTH, GH), netMat(DEPTH / cell, GH / cell)); s.rotation.y = Math.PI / 2; s.position.set(sd * HW, GH / 2, -DEPTH / 2); s.userData.noInk = true; goal.add(s); }
  { const r = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, DEPTH), netMat(HW * 2 / cell, DEPTH / cell)); r.rotation.x = -Math.PI / 2; r.position.set(0, GH, -DEPTH / 2); r.userData.noInk = true; goal.add(r); }
  { const pm = std("#f6f7fb", 0.35), pr = 0.065, dark = std("#3a3e4a", 0.6);
    for (const sd of [-1, 1]) goal.add(mesh(new THREE.CylinderGeometry(pr, pr, GH + pr, 18), pm, sd * HW, (GH + pr) / 2, 0));
    const bar = mesh(new THREE.CylinderGeometry(pr, pr, HW * 2 + pr * 2, 18), pm, 0, GH, 0); bar.rotation.z = Math.PI / 2; goal.add(bar); goal.userData.bar = bar;
    for (const sd of [-1, 1]) { goal.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, GH, 8), dark, sd * HW, GH / 2, -DEPTH)); const t = mesh(new THREE.CylinderGeometry(0.025, 0.025, DEPTH, 8), dark, sd * HW, GH, -DEPTH / 2); t.rotation.x = Math.PI / 2; goal.add(t);
      const gb = mesh(new THREE.CylinderGeometry(0.025, 0.025, DEPTH, 8), dark, sd * HW, 0.02, -DEPTH / 2); gb.rotation.x = Math.PI / 2; goal.add(gb); }
    const bb = mesh(new THREE.CylinderGeometry(0.025, 0.025, HW * 2, 8), dark, 0, 0.02, -DEPTH); bb.rotation.z = Math.PI / 2; goal.add(bb); }
  // the net bulge (the game pushes the back of the net out round where the ball hits, and lets it settle): x, y in world
  // metres, k the amount (0..1)
  const net = { bulge(x = 0, y = 0, k = 0) { const p = back.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const bxv = base[i * 3], byv = base[i * 3 + 1] + GH / 2, d = Math.hypot(bxv - x, byv - y);
      p.setZ(i, -Math.max(0, 1 - d / (1.4 * SC)) * k * 1.2 * SC * (k > 0 ? 1 : 0)); } p.needsUpdate = true; back.geometry.computeBoundingSphere(); }, back };

  // ---- LED boards: a ring round the pitch, the scrolling ads (the game's five), and the row behind the goal 5 m back
  const adT = adTex(); adT.wrapS = THREE.RepeatWrapping;
  { const frame = std("#141826", 0.6); const run = (cx, cz, len, ry) => { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; world.add(g); g.add(bx(len, 0.62, 0.12, frame, 0, 0.31, 0));
      const t = adT.clone(); t.repeat.set(len / 9, 1); t.needsUpdate = true; const f = mesh(new THREE.PlaneGeometry(len - 0.06, 0.5), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0.32, 0.065, false); f.userData.noInk = true; g.add(f); g.userData.t = t; return g; };
    const ads = [run(0, -5 * SC, 26, 0), run(-17.5, 14, 34, Math.PI / 2), run(17.5, 14, 34, -Math.PI / 2), run(0, 31.5, 36, Math.PI)];
    world.userData.ads = ads; }
  const scrollAds = (t) => world.userData.ads.forEach((g, i) => (g.userData.t.offset.x = (t * 0.06 + i * 0.3) % 1));

  // ---- the stands: a bowl of tiers round the pitch, packed with fans (round bodies and heads, merged), Player 1's yellow
  // on the left and Player 2's green on the right (the game splits its crowd by side); split in two halves that bounce
  const crowd = [], halves = { L: [], R: [] };
  { const r = rng(31), skins = ["#f6dcc4", "#e8b48a", "#c8865a", "#f4d0b0", "#e0b088", "#8a5a3a"];
    const L = [P1C, P1C, P1C, "#ffffff", "#1a1a1a", "#ff9f1c", "#ffe680"], Rr = [P2C, P2C, P2C, "#ffffff", "#0b6a3a", "#9af0c0", "#1d2a5c"], MIX = ["#ff4d6d", "#3ec5ff", "#a05aff", "#ff8a2a", "#ffffff"];
    const B = { L: [], R: [] }, Hh = { L: [], R: [] }, steps = [];
    const side = (cx, cz, nx, nz, len, rows = 9, h0 = 0.9) => { const tx = -nz, tz = nx, ry = Math.atan2(-tz, tx);
      const at = (u, back, h) => V(cx + tx * u + nx * back, h, cz + tz * u + nz * back);
      // the front wall
      { const g = new THREE.BoxGeometry(len, h0, 0.3); g.rotateY(ry); const p = at(0, 0.15, h0 / 2); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, "#1d2a5c")); }
      for (let rr = 0; rr < rows; rr++) { const h = h0 + rr * 0.55, d = 0.95; const g = new THREE.BoxGeometry(len, h, d); g.rotateY(ry); const p = at(0, 0.3 + rr * d + d / 2, h / 2); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, rr % 2 ? "#d4d8ea" : "#bcc4dc"));
        const n = Math.floor(len / 0.6); for (let k = 0; k < n; k++) { if (r() < 0.05) continue; const u = -len / 2 + 0.3 + k * 0.6 + (r() - 0.5) * 0.12, q = at(u, 0.3 + rr * d + 0.45, h);
          const wx = q.x, half = wx < 0 ? "L" : "R", pal = r() < 0.18 ? MIX : half === "L" ? L : Rr;
          const b = new THREE.CapsuleGeometry(0.2, 0.26, 3, 8); b.translate(q.x, q.y + 0.36, q.z); B[half].push(colorGeo(b, pal[Math.floor(r() * pal.length)]));
          const hd = new THREE.SphereGeometry(0.17, 10, 8); hd.translate(q.x, q.y + 0.8, q.z); Hh[half].push(colorGeo(hd, skins[Math.floor(r() * skins.length)])); } }
      // the roof edge: a deep blue fascia over the back rows
      { const g = new THREE.BoxGeometry(len, 0.5, 1.2); g.rotateY(ry); const p = at(0, 0.3 + rows * 0.95 + 0.2, h0 + rows * 0.55 + 2.6); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, "#2a3a8a")); } };
    side(0, -5.6, 0, -1, 40); side(-18.6, 14, -1, 0, 38); side(18.6, 14, 1, 0, 38); side(0, 33, 0, 1, 40);
    world.add(mesh(mergeGeometries(steps), std(0xffffff, 0.8, { vertexColors: true })));
    for (const h of ["L", "R"]) for (let q = 0; q < 2; q++) { const grp = new THREE.Group(), bs = B[h].filter((_, i) => i % 2 === q), hs = Hh[h].filter((_, i) => i % 2 === q);
      grp.add(mesh(mergeGeometries(bs), std(0xffffff, 0.7, { vertexColors: true }), 0, 0, 0, false)); grp.add(mesh(mergeGeometries(hs), std(0xffffff, 0.7, { vertexColors: true }), 0, 0, 0, false)); world.add(grp); crowd.push(grp); halves[h].push(grp); }
    // big flags waving in the crowd behind the goal
    const fl = []; for (let i = 0; i < 6; i++) { const x = -15 + i * 6, col = x < 0 ? P1C : P2C, f = mesh(new THREE.PlaneGeometry(1.6, 1.0, 8, 1), std(col, 0.7, { side: THREE.DoubleSide }), x, 4.6 + (i % 2) * 1.2, -8.5 - (i % 2) * 1.5, false); f.userData.noInk = true; world.add(f); fl.push(f);
      world.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), std("#3a2a1a"), x - 0.8, 4.2 + (i % 2) * 1.2, -8.5 - (i % 2) * 1.5)); }
    world.userData.flags = fl; }
  // the crowd: k 0..1 how hard they cheer; side "L" (Player 1's fans), "R" (Player 2's) or both
  const cheer = (t, k = 0, sideK = { L: 1, R: 1 }) => { for (const h of ["L", "R"]) halves[h].forEach((g, i) => (g.position.y = k * (sideK[h] ?? 1) * Math.abs(Math.sin(t * 9 + i * 1.7 + (h === "R" ? 0.8 : 0))) * 0.16));
    world.userData.flags.forEach((f, i) => { const p = f.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j); p.setZ(j, Math.sin(t * 5 + x * 3 + i) * 0.12 * (x + 0.8)); } p.needsUpdate = true; }); };

  // ---- floodlight pylons in the four corners: grey lattice towers, a tilted bank of lamps that glows
  { const steel = std("#7a8296", 0.5), lampM = new THREE.MeshBasicMaterial({ color: "#fffbe6", toneMapped: false }), housing = std("#2a2e3a", 0.5);
    for (const [x, z] of [[-25, -11], [25, -11], [-25, 40], [25, 40]]) { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
      g.add(mesh(new THREE.CylinderGeometry(0.35, 0.6, 26, 8), steel, 0, 13, 0));
      const head = new THREE.Group(); head.position.set(0, 26.5, 0); g.add(head); head.lookAt(V(0, 0, 14));
      head.add(rbx(5.4, 3.4, 0.4, 0.1, housing, 0, 0, 0)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const l = mesh(new THREE.CircleGeometry(0.48, 16), lampM, -1.95 + i * 1.3, -1.0 + j * 1.0, 0.22, false); l.userData.noInk = true; head.add(l); }
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,248,220"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.85 })); gl.scale.setScalar(16); gl.position.z = 0.6; head.add(gl); } }

  // ---- the big screen above the stand behind the goal: the game's scoreboard (rows with a flag, the name and five or
  // more dots: green tick = scored, red cross = missed), a title strip, a banner over it
  const boardTex = signTex(() => {}, 1280, 720);
  const board = new THREE.Group(); board.position.set(-7.5, 10.4, -15.3); world.add(board);
  { board.add(rbx(9.4, 5.6, 0.6, 0.12, std("#1a1e2c", 0.6), 0, 0, -0.32)); const f = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 5.06), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.position.z = 0.0; f.userData.noInk = true; board.add(f);
    for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.2, 0.25, 7.5, 8), std("#3a3e4a", 0.6), sd * 3.2, -6.0, -0.5)); }
  let boardKey = "";
  // o: { rows: [[name, colour, [true/false/null...]], [..]], title, flash, big (a line of huge text instead of the rows), sub }
  board.userData.set = (o) => { const key = JSON.stringify(o); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1280, h = 720;
    g.fillStyle = "#060a1a"; g.fillRect(0, 0, w, h); g.fillStyle = "#0b2a16"; g.fillRect(0, 0, w, 120); g.fillStyle = P1C; g.fillRect(0, 116, w, 8);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 76px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffd23f"; g.fillText(o.title || "PENALTY SHOOTOUT", w / 2, 64);
    if (o.big) { g.font = "400 150px Bungee, sans-serif"; g.fillStyle = o.bigC || "#ffd23f"; g.fillText(o.big, w / 2, 290); if (o.sub) { g.font = "400 130px Bungee, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(o.sub, w / 2, 460); } }
    else (o.rows || []).forEach(([n, c, arr], r) => { const y = 260 + r * 230; g.fillStyle = c; g.beginPath(); g.roundRect(60, y - 55, 120, 110, 14); g.fill(); g.font = "400 92px Bungee, sans-serif"; g.textAlign = "left"; g.fillStyle = "#ffffff"; g.fillText(n, 210, y + 4);
      const nd = Math.max(5, arr.length); for (let i = 0; i < nd; i++) { const v = arr[i], x = 640 + i * 100 - (nd - 5) * 50, rr = 40; g.fillStyle = v == null ? "rgba(255,255,255,.15)" : v ? "#3ddc84" : "#ff4d5a"; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
        if (v != null) { g.fillStyle = "#ffffff"; g.font = "800 50px Nunito, sans-serif"; g.textAlign = "center"; g.fillText(v ? "✓" : "✕", x, y + 3); } } g.textAlign = "center"; });
    if (o.flash) { g.fillStyle = "rgba(255,77,90,.95)"; g.fillRect(0, h / 2 - 80, w, 160); g.font = "400 116px Bungee, sans-serif"; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText(o.flash, w / 2, h / 2 + 6); }
    boardTex.needsUpdate = true; };
  board.userData.set({ rows: [["BLAZE", P1C, []], ["LULU", P2C, []]] });

  // ---- corner flags, the benches on the far side
  { const pole = std("#f2f2f2", 0.5); for (const sx of [-1, 1]) { const x = sx * 34 * SC; world.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), pole, x, 0.55, 0)); const f = mesh(new THREE.PlaneGeometry(0.4, 0.28), std("#ff4d5a", 0.6, { side: THREE.DoubleSide }), x + 0.2, 0.95, 0, false); f.userData.noInk = true; world.add(f); }
    for (const sx of [-1, 1]) { const g = new THREE.Group(); g.position.set(sx * 9, 0, 22); world.add(g); g.add(rbx(5, 1.4, 1.4, 0.15, std("#2a3a8a", 0.6), 0, 0.7, 0)); g.add(rbx(4.8, 1.2, 0.2, 0.1, std("#9ad0ff", 0.3, { transparent: true, opacity: 0.6 }), 0, 1.3, 0.7)); } }

  // ---- the ball, its trail, two big gloves (white, the game's red-orange trim), sparks (bar hits) and turf spray
  const ball = makeBall(); ball.position.set(0, BR, SPOT); scene.add(ball);
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, size, add = true) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const mat = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, sizeAttenuation: true });
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, mat, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const trail = pool(4000, 0.2), sparks = pool(1500, 0.09), turf = pool(1500, 0.07, false);
  const gloves = [0, 1].map(() => { const g = new THREE.Group(); const palm = mesh(new THREE.SphereGeometry(1, 18, 14), std("#f6f6f6", 0.45)); palm.scale.set(1, 1.08, 0.72); g.add(palm);
    const cuff = mesh(new THREE.TorusGeometry(0.78, 0.22, 8, 20), std("#ff5a3a", 0.5), 0, -0.82, 0); cuff.rotation.x = Math.PI / 2; g.add(cuff);
    const th = mesh(new THREE.SphereGeometry(0.38, 12, 10), std("#f6f6f6", 0.45), 0.78, -0.15, 0.1); g.add(th); g.visible = false; scene.add(g); return g; });

  function focus(p, rad = 10) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 60); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 3));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, goal, net, board, ball, trail, sparks, turf, gloves, cheer, scrollAds, crowd };
}
