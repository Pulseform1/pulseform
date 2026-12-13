// BOWL NIGHT: the world of "Last Down". Pocket Bowl's field (pocket-bowl.js drawField: a 100-yard field in 5-yard
// mowed stripes, white yard lines every five, the numbers every ten, hash marks, the two end zones painted in each
// team's dark colour with the nickname across them, yellow goal posts at the back of each end zone, your team's badge at
// midfield, the blue line of scrimmage and the yellow first-down line) built in 3D for the Pocket Bowl final, which the
// game always plays at night (wxNow: playoff -> 'night'), under the lights: a violet night sky with stars, floodlight
// pylons, a packed bowl of fans (mostly in your colours, some in theirs, as drawStands has it) with flash bulbs going off,
// and a big screen over the stand behind the Sharks' end zone. Cel-shaded by celshade.js.
// Field units: x = yards from your own goal line (0) to theirs (100), y = yards across (0..FW), as in the game; the
// world is x -> (x - 50) * SC, y -> (y - FW / 2) * SC (so +x world runs toward their end zone) at SC metres a yard.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvas, ctex, V, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const SC = 1.1, FW = 53.3;
// the game's teams (pocket-bowl.js TEAMS): Pixel City Pilots (#ff6a1a on #1a1a2a) and Neon Bay Sharks (#29e0ff on #0a1a2a)
export const ME = { city: "Pixel City", nick: "Pilots", c: "#ff6a1a", c2: "#1a1a2a", ab: "PPI" }, OP = { city: "Neon Bay", nick: "Sharks", c: "#29e0ff", c2: "#0a1a2a", ab: "NSH" };
export const fp = (x, y, h = 0) => V((x - 50) * SC, h, (y - FW / 2) * SC);
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
const colorGeo = (geo, hex) => { const c = new THREE.Color(hex), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo; };
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }

function skyTex() {
  // under the lights: a deep blue-violet night, a warm magenta glow low down where the stadium lights hit the haze, stars
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#0c1250"); gr.addColorStop(0.45, "#2a2a9a"); gr.addColorStop(0.78, "#7a3ac0"); gr.addColorStop(1, "#ff6aa8"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#ff8ab8"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  const r = rng(77); for (let i = 0; i < 260; i++) { const x = r() * Wd, y = r() * Hd * 0.36, s = 0.8 + r() * 2.2; g.fillStyle = `rgba(255,255,240,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
  for (let i = 0; i < 14; i++) { const x = r() * Wd, y = r() * Hd * 0.3; g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.stroke(); }
  // soft flat clouds lit pink from below
  for (let k = 0; k < 16; k++) { const cx = r() * Wd, cy = Hd * (0.3 + r() * 0.14), w = 160 + r() * 280, h = w * 0.22;
    for (const [col, dy] of [["rgba(120,60,170,.9)", h * 0.2], ["rgba(200,110,200,.9)", 0]]) { g.fillStyle = col; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy, w / 2, h / 2, 0, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx + ox - w * 0.3 + i * w * 0.2, cy + dy - h * 0.25, h * (0.5 + 0.2 * Math.sin(i * 2 + k)), 0, TAU); g.fill(); } } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// the ball: brown, pointed, white laces and two white stripes (the game's ballSprite)
export function makeFootball(s = 0.2) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 28, 18); geo.scale(1, 0.62, 0.62);
  const b = mesh(geo, std("#8a4a22", 0.5)); b.scale.setScalar(s); g.add(b);
  const wm = std("#ffffff", 0.5);
  for (const sx of [-0.55, 0.55]) { const r = mesh(new THREE.TorusGeometry(0.53, 0.05, 6, 24), wm, sx, 0, 0, false); r.rotation.y = Math.PI / 2; r.scale.set(1, 0.98, 0.98); r.userData.noInk = true; b.add(r); }
  const lace = mesh(new THREE.BoxGeometry(0.6, 0.05, 0.06), wm, 0, 0.6, 0, false); lace.userData.noInk = true; b.add(lace);
  for (let i = 0; i < 5; i++) { const l = mesh(new THREE.BoxGeometry(0.05, 0.04, 0.2), wm, -0.2 + i * 0.1, 0.61, 0, false); l.userData.noInk = true; b.add(l); }
  return g;
}

export function createBowlNight() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 900);
  // the "sun" is the main bank of floodlights: high, bright, slightly warm white
  const sun = new THREE.DirectionalLight(0xfff4e8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 260; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xc8d0ff, 0x3a8a4a, 0.85), amb = new THREE.AmbientLight(0xf0eaff, 0.5); scene.add(hemi, amb);
  const fill = new THREE.DirectionalLight(0xb8c8ff, 0.7); fill.position.set(-40, 50, -60); scene.add(fill);
  scene.fog = new THREE.Fog(0x6a3aa8, 120, 420);
  scene.background = skyTex();
  const sunDir = V(-0.35, 0.82, 0.45).normalize();
  const world = new THREE.Group(); scene.add(world);
  const X0 = -10, X1 = 110, Z = (FW / 2) * SC;

  // ---- the field: 5-yard stripes (a touch brighter than the game's night greens), a darker surround, the end zones
  { const P = [], C = [], A = new THREE.Color("#3aa04a"), B = new THREE.Color("#33924a");
    const quad = (x0, x1, c) => { for (const [x, z] of [[x0, -Z], [x0, Z], [x1, Z], [x0, -Z], [x1, Z], [x1, -Z]]) { const p = fp(x, 0); P.push(p.x, 0, z); C.push(c.r, c.g, c.b); } };
    for (let x = 0; x < 100; x += 5) quad(x, x + 5, Math.floor(x / 5) % 2 ? A : B);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const f = mesh(geo, std(0xffffff, 0.92, { vertexColors: true }), 0, 0, 0, false); f.userData.noInk = true; world.add(f);
    const out = mesh(new THREE.PlaneGeometry(400, 400), std("#2a7a3c", 0.95), 0, -0.01, 0, false); out.rotation.x = -Math.PI / 2; out.userData.noInk = true; world.add(out);
    // end zones: the team's dark colour, the nickname across in its bright colour (yours at x < 0, theirs past 100)
    for (const [a, t] of [[-10, ME], [100, OP]]) { const tx = signTex((g, w, h) => { g.fillStyle = t.c2; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(a < 0 ? -Math.PI / 2 : Math.PI / 2);
        g.font = "400 230px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 18; g.strokeStyle = "rgba(255,255,255,.9)"; g.strokeText(t.nick.toUpperCase(), 0, 8); g.fillStyle = t.c; g.fillText(t.nick.toUpperCase(), 0, 8); g.restore(); }, 512, 2048);
      const m = mesh(new THREE.PlaneGeometry(10 * SC, FW * SC), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }), fp(a + 5, 0).x, 0.002, 0, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; world.add(m); }
    // the midfield badge: your team's abbreviation in a ring (the game draws it faint)
    const bt = signTex((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = ME.c; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, TAU); g.fill(); g.lineWidth = 26; g.strokeStyle = "#ffffff"; g.stroke();
      g.font = "400 260px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ME.c2; g.fillText(ME.ab, w / 2, h / 2 + 10); }, 1024, 1024);
    const bm = mesh(new THREE.PlaneGeometry(9 * SC, 9 * SC), new THREE.MeshStandardMaterial({ map: bt, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), fp(50, 0).x, 0.004, 0, false); bm.rotation.x = -Math.PI / 2; bm.rotation.z = -Math.PI / 2; bm.userData.noInk = true; world.add(bm); }

  // ---- the lines: yard lines every 5, the goal lines, the side and end lines, hash marks every yard
  { const white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), segs = [];
    const seg = (x0, y0, x1, y1, lw = 0.12) => { const a = fp(x0, y0), b = fp(x1, y1), l = a.distanceTo(b), gg = new THREE.PlaneGeometry(l + lw * SC, lw * SC); gg.rotateX(-Math.PI / 2); gg.rotateY(-Math.atan2(b.z - a.z, b.x - a.x)); gg.translate((a.x + b.x) / 2, 0.006, (a.z + b.z) / 2); segs.push(gg); };
    for (let x = 0; x <= 100; x += 5) seg(x, 0, x, FW, x % 100 === 0 ? 0.3 : 0.14);
    seg(X0, 0, X1, 0, 0.3); seg(X0, FW, X1, FW, 0.3); seg(X0, 0, X0, FW, 0.3); seg(X1, 0, X1, FW, 0.3);
    for (let x = 1; x < 100; x++) if (x % 5) for (const y of [FW / 2 - 3.2, FW / 2 + 3.2, 1, FW - 1]) seg(x, y - 0.4, x, y + 0.4, 0.12);
    const m = mesh(mergeGeometries(segs), white, 0, 0, 0, false); m.userData.noInk = true; world.add(m);
    // the numbers every ten (10 20 30 40 50 40 30 20 10), both sides, read from the sideline
    for (let x = 10; x < 100; x += 10) { const n = String(x <= 50 ? x : 100 - x);
      for (const [y, rot] of [[5.5, 0], [FW - 5.5, Math.PI]]) { const t = signTex((g, w, h) => { g.clearRect(0, 0, w, h); g.font = "400 200px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(n.split("").join(" "), w / 2, h / 2 + 10); }, 512, 256);
        const p = fp(x, y), nm = mesh(new THREE.PlaneGeometry(3.6 * SC, 1.8 * SC), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), p.x, 0.007, p.z, false);
        nm.rotation.x = -Math.PI / 2; nm.rotation.z = rot; nm.userData.noInk = true; world.add(nm); } } }

  // ---- the line of scrimmage (blue) and the first-down line (yellow), as the game draws them: moved by the film
  const lineM = (c) => { const m = mesh(new THREE.PlaneGeometry(0.22 * SC, FW * SC), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, 0.012, 0, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; world.add(m); return m; };
  const los = lineM("#29a8ff"), fdl = lineM("#ffd23f");
  const lines = (a, b) => { los.visible = a != null; fdl.visible = b != null && b < 100; if (a != null) los.position.x = fp(a, 0).x; if (b != null) fdl.position.x = fp(b, 0).x; };
  lines(null, null);

  const posts = [];
  // ---- goal posts (yellow, at the back of each end zone) and the orange pylons on the goal-line corners
  { const y = std("#ffd23f", 0.35);
    for (const a of [-10, 110]) { const g = new THREE.Group(), p = fp(a + (a < 0 ? -1.2 : 1.2), FW / 2); g.position.copy(p); world.add(g); posts.push(g);
      g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.4, 12), y, 0, 1.7, 0)); const cr = mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.2 * SC, 12), y, 0, 3.4, 0); cr.rotation.x = Math.PI / 2; g.add(cr);
      for (const sd of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 9, 10), y, 0, 3.4 + 4.5, sd * 3.1 * SC));
      g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 10), std("#2a2e3a", 0.6), 0, 0.7, 0)); }
    const pm = std("#ff7a1a", 0.6); for (const x of [0, 10.0, -10, 100, 110]) for (const y2 of [-0.3, FW + 0.3]) { const p = fp(x, y2); world.add(rbx(0.22, 0.5, 0.22, 0.04, pm, p.x, 0.25, p.z)); } }

  // ---- the stands: tiers of fans down both sidelines and behind both end zones (mostly orange, some cyan, a mix)
  const halves = [], flashes = [];
  { const r = rng(52), skins = ["#f6dcc4", "#e8b48a", "#c8865a", "#f4d0b0", "#e0b088", "#8a5a3a"], MIX = ["#e8e8e8", "#ffd23f", "#29e0ff", "#ff5a8a"];
    const pick = () => { const h = r(); return h < 0.56 ? ME.c : h < 0.78 ? OP.c : MIX[Math.floor(r() * 4)]; };
    const B = [[], []], Hh = [[], []], steps = [];
    const side = (cx, cz, nx, nz, len, rows = 10, h0 = 1.1) => { const tx = -nz, tz = nx, ry = Math.atan2(-tz, tx);
      const at = (u, back, h) => V(cx + tx * u + nx * back, h, cz + tz * u + nz * back);
      { const g = new THREE.BoxGeometry(len, h0, 0.3); g.rotateY(ry); const p = at(0, 0.15, h0 / 2); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, "#1a1a3a")); }
      for (let rr = 0; rr < rows; rr++) { const h = h0 + rr * 0.6, d = 1.0; const g = new THREE.BoxGeometry(len, h, d); g.rotateY(ry); const p = at(0, 0.3 + rr * d + d / 2, h / 2); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, rr % 2 ? "#3a3a6a" : "#30305a"));
        const n = Math.floor(len / 0.62); for (let k = 0; k < n; k++) { if (r() < 0.04) continue; const u = -len / 2 + 0.31 + k * 0.62 + (r() - 0.5) * 0.12, q = at(u, 0.3 + rr * d + 0.45, h), hf = k % 2;
          const b = new THREE.CapsuleGeometry(0.21, 0.28, 3, 8); b.translate(q.x, q.y + 0.38, q.z); B[hf].push(colorGeo(b, pick()));
          const hd = new THREE.SphereGeometry(0.18, 10, 8); hd.translate(q.x, q.y + 0.84, q.z); Hh[hf].push(colorGeo(hd, skins[Math.floor(r() * skins.length)]));
          if (r() < 0.05) flashes.push(V(q.x, q.y + 1.0, q.z)); } }
      { const g = new THREE.BoxGeometry(len, 0.6, 1.4); g.rotateY(ry); const p = at(0, 0.3 + rows * 1.0 + 0.3, h0 + rows * 0.6 + 2.8); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, "#ff6a1a")); } };
    const gap = 9;
    side(0, -Z - gap, 0, -1, 150); side(0, Z + gap, 0, 1, 150); side(fp(X1, 0).x + 8, 0, 1, 0, 2 * Z + 2 * gap - 2); side(fp(X0, 0).x - 8, 0, -1, 0, 2 * Z + 2 * gap - 2);
    world.add(mesh(mergeGeometries(steps), std(0xffffff, 0.8, { vertexColors: true })));
    for (let q = 0; q < 2; q++) { const grp = new THREE.Group(); grp.add(mesh(mergeGeometries(B[q]), std(0xffffff, 0.7, { vertexColors: true }), 0, 0, 0, false)); grp.add(mesh(mergeGeometries(Hh[q]), std(0xffffff, 0.7, { vertexColors: true }), 0, 0, 0, false)); world.add(grp); halves.push(grp); }
    // the front walls' ad boards (the game's: PIXEL COLA, TURBO GUM, HOT DOG HUT, GO PILOTS!, BYTE BANK, MEGA MART)
    const ADS = ["PIXEL COLA", "TURBO GUM", "HOT DOG HUT", "GO PILOTS!", "BYTE BANK", "MEGA MART", "LET'S GO PILOTS"];
    const adT = signTex((g, w, h) => { const n = ADS.length, pw = w / n; for (let i = 0; i < n; i++) { g.fillStyle = ["#1a1a3a", "#2a1040", "#102a40"][i % 3]; g.fillRect(i * pw, 0, pw, h); g.fillStyle = "#0a0a18"; g.fillRect(i * pw, 0, 5, h);
      g.font = `400 ${h * 0.56}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ["#ffd23f", "#ff8ab8", "#7ad0ff"][i % 3]; g.fillText(ADS[i], i * pw + pw / 2, h * 0.54, pw * 0.9); } }, 3584, 128);
    adT.wrapS = THREE.RepeatWrapping;
    for (const sd of [-1, 1]) { const t = adT.clone(); t.repeat.set(150 / 40, 1); t.needsUpdate = true; const f = mesh(new THREE.PlaneGeometry(150, 0.9), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0.6, sd * (Z + gap - 0.02), false); if (sd > 0) f.rotation.y = Math.PI; f.userData.noInk = true; world.add(f); } }
  // the flash bulbs: little white bursts popping all over the stands (the game's night crowd)
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,.8)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, size, add = true, atten = true) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const mat = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, sizeAttenuation: atten });
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, mat, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const bulbs = pool(400, 0.9), turf = pool(3000, 0.13, false), dust = pool(1200, 0.5, false), sparks = pool(1500, 0.12);
  const white = new THREE.Color("#ffffff");
  const crowd = (t, k = 0.4) => { halves.forEach((g, i) => (g.position.y = k * Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.18));
    bulbs.clear(); flashes.forEach((p, i) => { const ph = (t * (0.5 + (i % 7) * 0.09) + i * 0.618) % 1; if (ph < 0.06) bulbs.add(p, white, 1.6 * (1 - ph / 0.06)); }); bulbs.done(); };

  // ---- floodlight pylons at the four corners and two over the sidelines: steel towers, a tilted bank of glowing lamps
  { const steel = std("#8a92a6", 0.5), lampM = new THREE.MeshBasicMaterial({ color: "#fffbe6", toneMapped: false }), housing = std("#2a2e3a", 0.5);
    for (const [x, z] of [[-70, -Z - 22], [70, -Z - 22], [-70, Z + 22], [70, Z + 22], [0, -Z - 24], [0, Z + 24]]) { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
      g.add(mesh(new THREE.CylinderGeometry(0.45, 0.8, 34, 8), steel, 0, 17, 0));
      const head = new THREE.Group(); head.position.set(0, 34.5, 0); g.add(head); head.lookAt(V(x * 0.3, 0, 0));
      head.add(rbx(7, 4.2, 0.5, 0.12, housing, 0, 0, 0)); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const l = mesh(new THREE.CircleGeometry(0.55, 16), lampM, -2.6 + i * 1.3, -1.2 + j * 1.2, 0.27, false); l.userData.noInk = true; head.add(l); }
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,248,220"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.9 })); gl.scale.setScalar(22); gl.position.z = 0.8; head.add(gl); } }

  // ---- the big screen over the stand behind the Sharks' end zone, facing up the field
  const boardTex = signTex(() => {}, 1280, 720);
  const board = new THREE.Group(); board.position.set(fp(X1, 0).x + 22, 16, 0); board.rotation.y = -Math.PI / 2; world.add(board);
  { board.add(rbx(20.8, 12.4, 0.8, 0.2, std("#14142a", 0.6), 0, 0, -0.42)); const f = new THREE.Mesh(new THREE.PlaneGeometry(20, 11.25), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.userData.noInk = true; board.add(f);
    for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 12, 8), std("#3a3e4a", 0.6), sd * 7, -12, -0.6)); }
  let boardKey = "";
  // o: { us, them, clock, q, down, title, big, bigC, sub, flash }
  board.userData.set = (o) => { const key = JSON.stringify(o); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1280, h = 720;
    g.fillStyle = "#06061a"; g.fillRect(0, 0, w, h); g.fillStyle = "#0b2a16"; g.fillRect(0, 0, w, 130); g.fillStyle = "#ffd23f"; g.fillRect(0, 126, w, 8);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 80px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffd23f"; g.fillText(o.title || "POCKET BOWL", w / 2, 68);
    if (o.big) { g.font = "400 150px Bungee, sans-serif"; g.fillStyle = o.bigC || "#ffd23f"; g.fillText(o.big, w / 2, 275); if (o.sub) { g.font = "400 110px Bungee, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(o.sub, w / 2, 430); } if (o.sub2) { g.font = "400 62px Bungee, sans-serif"; g.fillStyle = "#3ddc84"; g.fillText(o.sub2, w / 2, 555); } }
    else { for (const [t, x, n] of [[ME, 330, o.us], [OP, 950, o.them]]) { g.fillStyle = t.c; g.beginPath(); g.roundRect(x - 250, 190, 500, 150, 24); g.fill(); g.font = "400 90px Bungee, sans-serif"; g.fillStyle = t.c2; g.fillText(t.ab, x, 270);
        g.font = "400 200px Bungee, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(String(n ?? 0), x, 480); }
      g.font = "400 76px Bungee, sans-serif"; g.fillStyle = o.clockC || "#ffd23f"; g.fillText(`${o.q || "Q4"} ${o.clock || "0:04"}`, w / 2, 640); }
    if (o.flash) { g.fillStyle = "rgba(255,77,90,.95)"; g.fillRect(0, h / 2 - 80, w, 160); g.font = "400 116px Bungee, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(o.flash, w / 2, h / 2 + 6); }
    boardTex.needsUpdate = true; };
  board.userData.set({ us: 17, them: 21 });

  // ---- benches on both sidelines
  { const bm = std("#3a3e5a", 0.6); for (const sd of [-1, 1]) for (const x of [35, 50, 65]) { const p = fp(x, sd < 0 ? -4 : FW + 4); world.add(rbx(8, 0.5, 0.9, 0.1, sd < 0 ? std(ME.c, 0.6) : std(OP.c, 0.6), p.x, 0.45, p.z)); world.add(rbx(8, 0.9, 0.2, 0.08, bm, p.x, 0.75, p.z + sd * 0.5)); } }

  // ---- the ball
  const ball = makeFootball(); scene.add(ball);

  function focus(p, rad = 10) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 80); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.5, threshold: 0.88 }, post: {}, sunDir };
  return { ...set, posts, set, sun, hemi, amb, focus, board, ball, turf, dust, sparks, crowd, lines, los, fdl };
}
