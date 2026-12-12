// LANTERNWOOD: the world of "Last Light" (Lantern Keep). Glimmerwood (the game's first night: "one long trail through the
// old forest") built for the clean toon look (celShade): a round clearing of bright grass in a ring of blue pines, one long
// dirt trail winding out of the dark woods to the great Lantern (a stone plinth, an iron cage, a glowing heart, a warm pool
// of light), glowing cyan mushrooms, rocks, fireflies, a painted night sky with a big moon and stars (and a dawn sky).
// The game's towers, each on its own (Spark Spire, Frost Bell, Ember Brazier, Storm Rod, Beacon), rise out of the grass;
// the game's creatures are made here too (Gloomling, Skitter, Hulk, Shade, the Night Mother): blobs of night with the
// game's eye colours and three little feet, all of them built before celShade so they get the ink outline (the Shades are
// half see-through until a light reveals them). Effects the film drives: bolts, rings, flashes, a particle burst system
// (stateless: positions are a function of time, so any frame renders the same), the eyes out in the dark.
// And far to the east, a corner of Frostfen ("two frozen trails that meet at the ice bridge") for the last shot.
// Ground is y = 0; the Lantern stands at the origin; the trail comes in from -z. Sized for the round-headed folk.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ct = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const ad = (p, o) => { p.add(o); return o; };
let GLOW = null;
export function glowT() { if (GLOW) return GLOW; const c = cv(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,.55)"); gr.addColorStop(0.5, "rgba(255,255,255,.16)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); GLOW = ct(c); return GLOW; }
const glowSprite = (col, s, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); sp.scale.set(s, s, 1); sp.userData.noAO = true; return sp; };

// ---------------------------------------------------------------- the trail (game: one long trail through the old forest)
const TRAIL0 = [[-1.5, -48], [-2, -36], [2.2, -31], [3.6, -25], [0.5, -20.5], [-3.2, -16.5], [-2.6, -12], [1.8, -9], [2.4, -5.8], [0.6, -3.2], [0, -1.2]].map(([x, z]) => V(x, 0, z));
const CURVE = new THREE.CatmullRomCurve3(TRAIL0, false, "centripetal"), CS = Array.from({ length: 241 }, (_, i) => CURVE.getPointAt(i / 240));
const SPOTS = { spark: [3.1, -3.5], frost: [-1.3, -13.4], ember: [3.2, -10.8], storm: [-2.5, -3.2], beacon: [-0.7, -6.8] };
const nearTower = (x, z, d = 1.1) => Object.values(SPOTS).some(([a, b]) => Math.hypot(a - x, b - z) < d);
const trailDist = (x, z) => { let best = 1e9; for (const p of CS) best = Math.min(best, Math.hypot(p.x - x, p.z - z)); return best; };

export function createLanternwood() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 700);
  const world = new THREE.Group(); scene.add(world);
  scene.fog = new THREE.Fog(0x1a2266, 22, 70);
  const skies = {};

  // ---------------------------------------------------------------- the painted skies (equirect): night (moon, stars, flat clouds) and dawn
  const sky = (P, seed, stars) => { const Wd = 2048, Hd = 1024, c = cv(Wd, Hd), g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, P.top); gr.addColorStop(0.55, P.mid); gr.addColorStop(1, P.hor); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2); g.fillStyle = P.hor; g.fillRect(0, Hd / 2, Wd, Hd / 2);
    const r = rng(seed);
    if (stars) for (let i = 0; i < 420; i++) { const x = r() * Wd, y = r() * Hd * 0.42, s = 0.8 + r() * 2.2; g.globalAlpha = 0.4 + r() * 0.6; g.fillStyle = r() > 0.8 ? "#ffe9b0" : "#ffffff"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
      if (s > 2.6) { g.globalAlpha *= 0.5; g.fillRect(x - s * 3, y - 0.6, s * 6, 1.2); g.fillRect(x - 0.6, y - s * 3, 1.2, s * 6); } }
    g.globalAlpha = 1;
    // the moon (or the sun): where the light comes from, az / el as three's equirect sees them
    const su = (Math.atan2(Math.sin(P.az), Math.cos(P.az)) / TAU + 0.5) * Wd, sv = (0.5 - Math.asin(P.el) / Math.PI) * Hd;
    for (const dx of [-Wd, 0, Wd]) { const x = su + dx, gl = g.createRadialGradient(x, sv, 0, x, sv, P.gr); gl.addColorStop(0, P.glow + "0.85)"); gl.addColorStop(1, P.glow + "0)"); g.fillStyle = gl; g.fillRect(x - P.gr, sv - P.gr, P.gr * 2, P.gr * 2);
      g.fillStyle = P.sun; g.beginPath(); g.arc(x, sv, P.sr, 0, TAU); g.fill(); if (stars) { g.fillStyle = "rgba(170,180,230,.45)"; for (const [a, b, rr] of [[-14, -10, 12], [12, 8, 8], [4, -18, 6], [-6, 14, 7]]) { g.beginPath(); g.arc(x + a, sv + b, rr, 0, TAU); g.fill(); } } }
    for (let k = 0; k < 22; k++) { const cx = r() * Wd, cy = Hd * (0.16 + r() * 0.26), w = 150 + r() * 300, h = w * (0.2 + r() * 0.1);
      for (const [col, dy, sc] of [[P.cloud[2], h * 0.18, 1], [P.cloud[1], h * 0.06, 0.95], [P.cloud[0], -h * 0.05, 0.8]]) { g.fillStyle = col;
        for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
        for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, TAU); g.fill(); } } }
    const t = ct(c); t.mapping = THREE.EquirectangularReflectionMapping; return t; };
  // the moon hangs up the trail (toward -z), so a camera behind the Lantern looking out at the woods sees it
  skies.night = sky({ top: "#0c1446", mid: "#24307a", hor: "#4a4aa0", sun: "#fff8e0", glow: "rgba(200,210,255,", sr: 46, gr: 300, az: -Math.PI / 2 - 0.25, el: 0.38, cloud: ["#5a62b0", "#3c4690", "#2a3274"] }, 41, true);
  skies.dawn = sky({ top: "#5a8ad8", mid: "#e0a8c8", hor: "#ffcf96", sun: "#fff6d8", glow: "rgba(255,214,150,", sr: 44, gr: 340, az: -Math.PI / 2 + 0.35, el: 0.1, cloud: ["#fff2e4", "#ffc8b0", "#d89aa8"] }, 42, false);
  skies.frost = sky({ top: "#0e1c50", mid: "#2a4a8a", hor: "#6a8ac8", sun: "#f4fbff", glow: "rgba(190,230,255,", sr: 40, gr: 260, az: -Math.PI / 2 + 0.2, el: 0.42, cloud: ["#7090c8", "#4a6aa8", "#2e4884"] }, 43, true);
  scene.background = skies.night;

  // ---------------------------------------------------------------- lights: the moon (blue, shadows), the sky fill, the Lantern (warm)
  const hemi = new THREE.HemisphereLight(0x8aa0ff, 0x2a3a5a, 1.25), amb = new THREE.AmbientLight(0x6a74c8, 0.5); scene.add(hemi, amb);
  const moon = new THREE.DirectionalLight(0xb8c4ff, 1.2); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03;
  const msc = moon.shadow.camera; msc.near = 1; msc.far = 200; scene.add(moon, moon.target);
  const moonDir = V(-0.35, 0.8, -0.5).normalize(), sunDir = moonDir.clone();
  function focus(p, rad = 12) { moon.target.position.copy(p); moon.position.copy(p).addScaledVector(moonDir, 60); msc.left = -rad; msc.right = rad; msc.top = rad; msc.bottom = -rad; msc.updateProjectionMatrix(); }
  const lanternL = new THREE.PointLight(0xffb45a, 40, 16, 1.5); lanternL.position.set(0, 1.85, 0); scene.add(lanternL);
  const flashL = new THREE.PointLight(0xfff0c0, 0, 30, 1.2); scene.add(flashL);   // the Flare's burst

  // ---------------------------------------------------------------- the ground: bright grass, a darker forest floor further out
  { const c = cv(1024, 1024), g = c.getContext("2d"); const gr = g.createRadialGradient(512, 512, 40, 512, 512, 512); gr.addColorStop(0, "#5fd27a"); gr.addColorStop(0.24, "#3fb866"); gr.addColorStop(0.5, "#2a8c5c"); gr.addColorStop(1, "#1e6a56"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
    const r = rng(7); for (let i = 0; i < 2600; i++) { const x = r() * 1024, y = r() * 1024; g.fillStyle = r() > 0.5 ? "rgba(255,255,140,.07)" : "rgba(0,40,30,.09)"; g.beginPath(); g.ellipse(x, y, 3 + r() * 8, 2 + r() * 4, r() * 3, 0, TAU); g.fill(); }
    const gm = mesh(new THREE.PlaneGeometry(120, 120), std(0xffffff, 0.95, { map: ct(c) }), 0, 0, 0, false); gm.rotation.x = -Math.PI / 2; gm.userData.noInk = true; world.add(gm); }
  // grass tufts (blades in clumps), instanced
  { const blade = new THREE.ConeGeometry(0.035, 0.26, 4); blade.translate(0, 0.13, 0); const r = rng(11), N = 1600, im = new THREE.InstancedMesh(blade, std("#4fc070", 0.9), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    let n = 0; for (let i = 0; i < N * 3 && n < N; i++) { const a = r() * TAU, d = 1.5 + Math.pow(r(), 0.8) * 26, x = Math.cos(a) * d, z = Math.sin(a) * d - 6; if (trailDist(x, z) < 1.0 || Math.hypot(x, z) < 1.4 || nearTower(x, z, 0.6)) continue;
      for (let j = 0; j < 3 && n < N; j++, n++) { q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5)); const s = 0.7 + r() * 0.8; m4.compose(V(x + (r() - 0.5) * 0.25, 0, z + (r() - 0.5) * 0.25), q, V(s, s, s)); im.setMatrixAt(n, m4); im.setColorAt(n, col.set(["#5ad27a", "#3fb866", "#7ae08a", "#36a070"][Math.floor(r() * 4)])); } }
    im.count = n; im.castShadow = false; im.receiveShadow = true; world.add(im); }

  // ---------------------------------------------------------------- the trail: a ribbon of warm dirt with a darker rim and pebbles along it
  const curve = CURVE, TL = curve.getLength();
  const ribbon = (w, col, y, rough = 0.95) => { const N = 400, pos = [], idx = [], uv = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), tn = curve.getTangentAt(u), n = V(-tn.z, 0, tn.x).normalize(), ww = w * (0.92 + 0.08 * Math.sin(u * 60));
      pos.push(p.x + n.x * ww, y, p.z + n.z * ww, p.x - n.x * ww, y, p.z - n.z * ww); uv.push(0, u * TL / 2, 1, u * TL / 2); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = mesh(geo, std(col, rough), 0, 0, 0, false); m.userData.noInk = true; world.add(m); return m; };
  { const c = cv(256, 512), g = c.getContext("2d"); g.fillStyle = "#d8a466"; g.fillRect(0, 0, 256, 512); const r = rng(3); for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,230,180,.18)" : "rgba(120,70,30,.16)"; g.beginPath(); g.ellipse(r() * 256, r() * 512, 2 + r() * 7, 2 + r() * 4, r() * 3, 0, TAU); g.fill(); }
    ribbon(0.82, "#8a5a34", 0.012); const tr = ribbon(0.68, 0xffffff, 0.02); tr.material.map = ct(c, [1, 1]); tr.material.map.wrapS = tr.material.map.wrapT = THREE.RepeatWrapping; }
  { const r = rng(5), geo = new THREE.DodecahedronGeometry(0.1, 0); for (let i = 0; i < 150; i++) { const u = r(), p = curve.getPointAt(u), tn = curve.getTangentAt(u), n = V(-tn.z, 0, tn.x), sd = r() > 0.5 ? 1 : -1, d = 0.82 + r() * 0.12;
      const s = mesh(geo, std(["#b8b0d0", "#9a92b8", "#d0c8e0"][i % 3], 0.9), p.x + n.x * d * sd, 0.04, p.z + n.z * d * sd, false); s.scale.set(1 + r(), 0.6 + r() * 0.4, 1 + r()); s.rotation.y = r() * 3; world.add(s); } }

  // ---------------------------------------------------------------- the woods: blue-green pines in rings, bushes, rocks, glowing mushrooms
  const pineMs = [["#1f5e62", "#2a7a74", "#3a9a86"], ["#1d4f6e", "#28698a", "#3a86a2"], ["#245a4a", "#2f7a5e", "#43a070"]].map((a) => a.map((c) => std(c, 0.85)));
  const trunkM = std("#6a4430", 0.9);
  const pines = [];
  function pine(x, z, s = 1, k = 0, snow = false, parent = world) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 7), trunkM, 0, 0.4, 0)); const M = pineMs[k % 3];
    for (let j = 0; j < 3; j++) { const w = 1.25 - j * 0.3, y = 0.7 + j * 0.85; const c = mesh(new THREE.ConeGeometry(w, 1.35, 9), snow ? std(["#2a5a7a", "#3a729a", "#e8f4ff"][j === 2 ? 2 : j], 0.85) : M[j], 0, y + 0.6, 0); c.rotation.y = j * 0.7; g.add(c);
      if (snow && j < 2) { const cap = mesh(new THREE.ConeGeometry(w * 0.62, 0.6, 9), std("#f2f8ff", 0.8), 0, y + 1.0, 0); g.add(cap); } }
    pines.push(g); return g; }
  { const r = rng(21);
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 9 + Math.pow(r(), 0.7) * 32, x = Math.cos(a) * d, z = Math.sin(a) * d - 8; if (trailDist(x, z) < 2.4 || Math.hypot(x, z) < 8.5) continue; if (z > 14) continue;
      pine(x, z, 0.8 + r() * 0.9, Math.floor(r() * 3)); }
    // bushes, rocks and mushrooms nearer in
    const bushM = [std("#2f9a6a", 0.85), std("#3aa87a", 0.85), std("#268a6a", 0.85)];
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 5 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d - 6; if (trailDist(x, z) < 1.4 || Math.hypot(x, z) < 3 || nearTower(x, z)) continue; const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
      for (let j = 0; j < 3; j++) g.add(mesh(new THREE.SphereGeometry(0.32 + r() * 0.2, 12, 9), bushM[j], (j - 1) * 0.3, 0.22, (r() - 0.5) * 0.2)); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 3 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d - 6; if (trailDist(x, z) < 1.4 || Math.hypot(x, z) < 2.6 || nearTower(x, z)) continue;
      const s = mesh(new THREE.DodecahedronGeometry(0.3 + r() * 0.35, 0), std(["#9a92c0", "#b0a8d0", "#8a84b0"][i % 3], 0.9), x, 0.1, z); s.scale.y = 0.6; s.rotation.y = r() * 3; world.add(s); } }
  // glowing mushrooms (the game's darkness has holes cut by them): pale stems, cyan caps, a soft glow
  const mushrooms = [];
  { const r = rng(9), stemM = std("#e8e4f4", 0.8), capM = basic(0x6af6ff, { toneMapped: false }), capM2 = basic(0xb48cff, { toneMapped: false });
    const spots = [[-3.2, -2.4], [4.5, -2.4], [-4.6, -7.4], [4.8, -10.5], [-1.4, -14.6], [5.2, -15.2], [-5.4, -12.2], [1.2, -18.8], [-4.4, -20.5], [5.6, -21.8], [-2.8, 1.6], [3.2, 1.8], [-6.2, -4], [6.4, -6.4], [0.2, -26], [4.8, -29], [-5, -27]];
    spots.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
      for (let j = 0; j < 3; j++) { const h = 0.16 + r() * 0.2, ox = (r() - 0.5) * 0.4, oz = (r() - 0.5) * 0.4; g.add(mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 6), stemM, ox, h / 2, oz, false));
        const cap = mesh(new THREE.SphereGeometry(0.075 + r() * 0.05, 12, 8, 0, TAU, 0, Math.PI / 2), i % 4 === 3 ? capM2 : capM, ox, h, oz, false); cap.scale.y = 0.7; g.add(cap); }
      const gs = glowSprite(i % 4 === 3 ? 0xb48cff : 0x6af6ff, 1.1, 0.5); gs.position.y = 0.25; g.add(gs); mushrooms.push(g); }); }

  // ---------------------------------------------------------------- the great Lantern
  const lantern = new THREE.Group(); world.add(lantern);
  const stone = std("#a8a2c8", 0.85), stone2 = std("#8a84b0", 0.85), iron = std("#2a2646", 0.5, { metalness: 0.3 }), gold = std("#ffc857", 0.35, { metalness: 0.5 });
  lantern.add(mesh(new THREE.CylinderGeometry(1.0, 1.12, 0.3, 24), stone2, 0, 0.15, 0));
  lantern.add(mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.28, 24), stone, 0, 0.44, 0));
  lantern.add(mesh(new RoundedBoxGeometry(0.86, 0.16, 0.86, 3, 0.04), iron, 0, 0.66, 0));
  // the glass: warm amber panes you can see the flame through (brighter at the bottom), the heart: a white-gold flame in an orange one
  const glassT = (() => { const c = cv(64, 256), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,190,90,.35)"); gr.addColorStop(0.6, "rgba(255,200,110,.55)"); gr.addColorStop(1, "rgba(255,170,70,.8)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(8, 10, 6, 236); return ct(c); })();
  const glassM = basic(0xffffff, { map: glassT, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), heartM = basic(0xfff6d0, { toneMapped: false }), flameM = basic(0xff9a2e, { toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false });
  const glass = mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.12, 4, 1, true), glassM, 0, 1.3, 0, false); glass.rotation.y = Math.PI / 4; lantern.add(glass);
  const heart = new THREE.Group(); heart.position.y = 1.08; lantern.add(heart);
  { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(u, 0.8)) * 0.16 * (1 - u * 0.45), u * 0.5)); }
    const outer = mesh(new THREE.LatheGeometry(pts, 20), flameM, 0, 0, 0, false); heart.add(outer); const inner = mesh(new THREE.LatheGeometry(pts, 20), heartM, 0, 0.03, 0, false); inner.scale.set(0.55, 0.62, 0.55); heart.add(inner);
    heart.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), std("#3a2a2a", 0.8), 0, -0.04, 0, false)); }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = mesh(new THREE.BoxGeometry(0.07, 1.2, 0.07), iron, sx * 0.29, 1.3, sz * 0.29); p.rotation.z = -sx * 0.045; p.rotation.x = sz * 0.045; lantern.add(p); }
  for (const y of [0.76, 1.3, 1.86]) { const w = lerp(0.84, 0.7, (y - 0.76) / 1.1); const ring = mesh(new THREE.BoxGeometry(w, 0.06, w), iron, 0, y, 0); ring.userData.noInk = true; lantern.add(ring);
    ring.material = iron; ring.scale.set(1, 1, 1); ring.visible = y !== 1.3; }
  lantern.add(mesh(new THREE.ConeGeometry(0.62, 0.48, 4), iron, 0, 2.14, 0)).rotation.y = Math.PI / 4;
  { const t = mesh(new THREE.TorusGeometry(0.62 * 0.72, 0.03, 6, 4), gold, 0, 1.92, 0); t.rotation.x = Math.PI / 2; t.rotation.z = Math.PI / 4; lantern.add(t); }
  lantern.add(mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 20), iron, 0, 2.5, 0));
  lantern.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), gold, 0, 2.4, 0));
  const lanGlow = glowSprite(0xffb050, 4.6, 0.75); lanGlow.position.y = 1.3; lantern.add(lanGlow);
  const lanGlow2 = glowSprite(0xffe8b0, 1.6, 0.9); lanGlow2.position.y = 1.25; lantern.add(lanGlow2);
  // the warm pool on the ground
  const poolC = cv(256, 256); { const g = poolC.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,200,120,.55)"); gr.addColorStop(0.45, "rgba(255,170,90,.22)"); gr.addColorStop(1, "rgba(255,160,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const pool = mesh(new THREE.PlaneGeometry(14, 14), basic(0xffffff, { map: ct(poolC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, 0.03, 0, false); pool.rotation.x = -Math.PI / 2; pool.renderOrder = 1; world.add(pool);
  let lightK = 1;
  function setLight(k, t = 0, flick = 0) {   // k: the Lantern's light (light / maxLight); flick: a stutter (a hit, or the last flicker)
    lightK = k; const f = 1 - flick * (0.5 + 0.5 * Math.sin(t * 53) * Math.sin(t * 31)), kk = Math.max(0.04, k) * f, wob = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3);
    lanternL.intensity = 40 * (0.25 + 0.75 * kk) * wob * (k <= 0.06 ? 0.45 : 1); lanternL.distance = 6 + 12 * Math.sqrt(kk);
    heart.scale.set(0.45 + 0.75 * kk, (0.35 + 0.95 * kk) * wob, 0.45 + 0.75 * kk); glassM.opacity = 0.55 + 0.45 * kk; glassM.color.setScalar(0.7 + 0.5 * kk);
    lanGlow.scale.setScalar(1.6 + 3.4 * kk * wob); lanGlow.material.opacity = 0.35 + 0.45 * kk; lanGlow2.material.opacity = 0.4 + 0.55 * kk;
    pool.scale.setScalar(0.45 + 0.55 * Math.sqrt(kk)); pool.material.opacity = 0.45 + 0.55 * kk; }

  // ---------------------------------------------------------------- the towers (each a group that rises out of the grass: setTower(name, k, at))
  const towers = {};
  const T = (name, x, z, build) => { const g = new THREE.Group(); g.position.set(x, 0, z); build(g); world.add(g); towers[name] = g; g.userData.base = V(x, 0, z); return g; };
  const plinth = (g, col = "#9a94c0") => { g.add(mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 8), std(col, 0.9), 0, 0.09, 0)); };
  // Spark Spire: a stone spire with a cyan crystal (fast homing bolts)
  T("spark", ...SPOTS.spark, (g) => { plinth(g); g.add(mesh(new THREE.CylinderGeometry(0.14, 0.3, 1.2, 6), std("#b8b2dc", 0.8), 0, 0.78, 0)); { const tr = mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12), gold, 0, 1.32, 0); tr.rotation.x = Math.PI / 2; g.add(tr); }
    const cr = mesh(new THREE.OctahedronGeometry(0.2, 0), basic(0x7fe3ff, { toneMapped: false }), 0, 1.62, 0, false); cr.scale.y = 1.6; g.add(cr); g.userData.tip = V(0, 1.62, 0); g.userData.gem = cr;
    const gs = glowSprite(0x7fe3ff, 1.4, 0.7); gs.position.y = 1.62; g.add(gs); g.userData.glow = gs; });
  // Frost Bell: an arch with a pale blue bell (rings out to slow everything near it)
  T("frost", ...SPOTS.frost, (g) => { plinth(g, "#a0b4d8"); const wood = std("#e8f2ff", 0.7);
    for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.1, 1.3, 0.1), wood, sx * 0.34, 0.83, 0)); g.add(mesh(new THREE.BoxGeometry(0.84, 0.12, 0.14), wood, 0, 1.5, 0));
    const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(0.06 + 0.26 * Math.pow(u, 1.6), 0.5 - u * 0.5)); }
    const bell = mesh(new THREE.LatheGeometry(pts, 16), std("#a8d8ff", 0.35, { metalness: 0.3, emissive: 0x3a6aa0, emissiveIntensity: 0.6, side: THREE.DoubleSide }), 0, 0.92, 0); g.add(bell); g.userData.bell = bell; g.userData.tip = V(0, 1.1, 0);
    const gs = glowSprite(0xa8d8ff, 1.2, 0.45); gs.position.y = 1.1; g.add(gs); });
  // Ember Brazier: a stone bowl of fire (bursts of fire that leave creatures burning)
  T("ember", ...SPOTS.ember, (g) => { plinth(g, "#b09090"); g.add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.6, 8), std("#5a4a5a", 0.7), 0, 0.48, 0)); g.add(mesh(new THREE.CylinderGeometry(0.44, 0.22, 0.3, 12), iron, 0, 0.92, 0));
    const fl = new THREE.Group(); fl.position.y = 1.05; g.add(fl); for (let i = 0; i < 5; i++) { const f = mesh(new THREE.ConeGeometry(0.12 + (i === 0 ? 0.08 : 0), 0.5 + (i === 0 ? 0.25 : 0), 7), basic(i === 0 ? 0xffd23f : 0xff8a3a, { toneMapped: false }), i ? Math.cos(i * 1.6) * 0.18 : 0, 0.22, i ? Math.sin(i * 1.6) * 0.18 : 0, false); fl.add(f); }
    g.userData.flames = fl; g.userData.tip = V(0, 1.3, 0); const gs = glowSprite(0xff8a3a, 1.8, 0.6); gs.position.y = 1.25; g.add(gs); });
  // Storm Rod: a tall rod with a purple orb (lightning that jumps between creatures)
  T("storm", ...SPOTS.storm, (g) => { plinth(g, "#a092c8"); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.7, 8), std("#c8c0e8", 0.4, { metalness: 0.4 }), 0, 1.0, 0));
    for (const y of [0.7, 1.1, 1.5]) { const tr = mesh(new THREE.TorusGeometry(0.14 - y * 0.03, 0.025, 6, 14), gold, 0, y, 0); tr.rotation.x = Math.PI / 2; g.add(tr); }
    const orb = mesh(new THREE.SphereGeometry(0.17, 16, 12), basic(0xc58bff, { toneMapped: false }), 0, 1.95, 0, false); g.add(orb); g.userData.tip = V(0, 1.95, 0); const gs = glowSprite(0xc58bff, 1.5, 0.7); gs.position.y = 1.95; g.add(gs); });
  // Beacon: a little cream lighthouse with a lamp (boosts towers, reveals Shades); its range ring on the ground
  T("beacon", ...SPOTS.beacon, (g) => { plinth(g, "#c8c0a8"); const cream = std("#fff1c4", 0.7), red = std("#ff6a5a", 0.7);
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.0, 10), cream, 0, 0.68, 0)); g.add(mesh(new THREE.CylinderGeometry(0.205, 0.235, 0.16, 10), red, 0, 0.62, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 10), iron, 0, 1.2, 0)); const lamp = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 10), basic(0xfff1c4, { toneMapped: false }), 0, 1.36, 0, false); g.add(lamp);
    g.add(mesh(new THREE.ConeGeometry(0.24, 0.24, 10), red, 0, 1.6, 0)); g.userData.tip = V(0, 1.36, 0);
    const gs = glowSprite(0xfff1c4, 2.2, 0.8); gs.position.y = 1.36; g.add(gs); g.userData.glow = gs;
    const bl = new THREE.PointLight(0xfff1c4, 0, 7, 1.4); bl.position.y = 1.4; g.add(bl); g.userData.light = bl; });
  const beaconRing = (() => { const c = cv(512, 512), g = c.getContext("2d"), gr = g.createRadialGradient(256, 256, 120, 256, 256, 256); gr.addColorStop(0, "rgba(255,241,196,0)"); gr.addColorStop(0.75, "rgba(255,241,196,.12)"); gr.addColorStop(0.96, "rgba(255,241,196,.75)"); gr.addColorStop(1, "rgba(255,241,196,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const m = mesh(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { map: ct(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, 0.04, 0, false); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; world.add(m); m.visible = false; return m; })();
  function setTower(name, k, at = -1) {   // k: built (0..1, it rises); at: seconds since it was built (the dust puff); boost: the ▲
    const g = towers[name]; g.visible = k > 0.001; const e = 1 - Math.pow(1 - clamp(k), 3), b = g.userData.base; g.scale.set(lerp(0.6, 1, e), Math.max(0.001, e), lerp(0.6, 1, e)); g.position.set(b.x, 0, b.z);
    if (at >= 0 && at < 0.6) burst("build" + name, at, b.clone().add(V(0, 0.2, 0)), 22, ["#e8dcc0", "#c8b89a", "#ffffff"], 2.2, 0.6, { up: 2, g: -5, size: 0.11 }); }
  function setBeaconRing(k, t = 0) { beaconRing.visible = k > 0.001; const b = towers.beacon.userData.base; beaconRing.position.set(b.x, 0.045, b.z); const R = 4.6 * clamp(k); beaconRing.scale.set(R * 2, R * 2, 1); beaconRing.material.opacity = 0.9 * clamp(k * 3) * (0.85 + 0.15 * Math.sin(t * 4));
    towers.beacon.userData.light.intensity = 9 * clamp(k * 2); }
  const towerTip = (name) => towers[name].localToWorld(towers[name].userData.tip.clone());

  // ---------------------------------------------------------------- the creatures (game: blobs of night, eyes, three little feet)
  // kind: gloom (Gloomling, ice-blue eyes), skitter (Skitter: low and long, yellow eyes, a spike), hulk (Hulk: big, horns, red
  // eyes), shade (Shade: violet, half see-through until revealed), mother (the Night Mother: huge, a crown of spikes, red eyes, a red aura)
  const KIND = { gloom: { r: 0.32, eye: 0xbff4ff, body: "#3b2f6b" }, skitter: { r: 0.27, eye: 0xffe066, body: "#3a2c5a" }, hulk: { r: 0.58, eye: 0xff5a4a, body: "#40304e" },
    shade: { r: 0.36, eye: 0xc79bff, body: "#3a2468" }, mother: { r: 1.25, eye: 0xff3a3a, body: "#4a2448" }, mite: { r: 0.2, eye: 0x8dff7a, body: "#3a3050" } };
  const creatures = [];
  function makeCreature(kind) {
    const K = KIND[kind], r = K.r, root = new THREE.Group(), body = new THREE.Group(); root.add(body); world.add(root);
    const ghost = kind === "shade", bm = std(K.body, 0.55, { emissive: new THREE.Color(K.body).multiplyScalar(ghost ? 0.5 : 0.25), transparent: ghost, opacity: ghost ? 0.5 : 1, depthWrite: !ghost });
    const blob = mesh(new THREE.SphereGeometry(r, 26, 20), bm, 0, r * 0.95, 0); body.add(blob);
    if (kind === "skitter") { blob.scale.set(1.0, 0.72, 1.4); const sp = mesh(new THREE.ConeGeometry(r * 0.22, r * 0.8, 6), bm, 0, r * 1.5, -r * 0.5); sp.rotation.x = -0.7; body.add(sp); }
    if (kind === "hulk") { for (const sd of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(r * 0.2, r * 0.75, 8), std("#6a5a74", 0.6), sd * r * 0.5, r * 1.75, 0); h.rotation.z = -sd * 0.5; body.add(h); }
      body.add(mesh(new THREE.BoxGeometry(r * 1.3, r * 0.3, r * 0.6), std("#2a2232", 0.6), 0, r * 0.95, r * 0.72)); }
    if (kind === "mother") { for (let i = -2; i <= 2; i++) { const s = mesh(new THREE.ConeGeometry(r * 0.12, r * (0.55 + (2 - Math.abs(i)) * 0.12), 6), std("#1a0a1a", 0.6), i * r * 0.26, r * 1.95 - Math.abs(i) * r * 0.06, r * 0.1); s.rotation.z = -i * 0.18; body.add(s); }
      const au = glowSprite(0xc01440, r * 5.5, 0.55); au.position.y = r; root.add(au); root.userData.aura = au; }
    let hulls = null;
    if (kind === "shade") { const tail = mesh(new THREE.ConeGeometry(r * 0.85, r * 1.4, 18, 1, true), bm, 0, r * 0.35, 0); tail.rotation.x = Math.PI; body.add(tail);
      // a dark core (the game's Shade body is a dark violet gradient), and an ink hull round the see-through shell so it reads crisp
      const core = mesh(new THREE.SphereGeometry(r * 0.72, 22, 16), std("#160c2a", 0.7, { emissive: 0x1a0c34, emissiveIntensity: 0.4 }), 0, r * 0.98, -r * 0.08); body.add(core);
      const ink = basic(0x0c0618, { side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: false });
      const h1 = mesh(new THREE.SphereGeometry(r * 1.07, 26, 20), ink, 0, 0, 0, false); h1.userData.noInk = true; blob.add(h1);
      const h2 = mesh(new THREE.ConeGeometry(r * 0.9, r * 1.48, 18, 1, true), ink, 0, 0, 0, false); h2.userData.noInk = true; tail.add(h2); hulls = ink; }
    // the three little feet (the game draws three dark ovals under every creature, bobbing)
    const feet = []; if (kind !== "shade") for (let i = 0; i < 3; i++) { const f = mesh(new THREE.SphereGeometry(r * 0.2, 10, 8), std("#1c1630", 0.6), (i - 1) * r * 0.5, r * 0.12, r * 0.15); f.scale.y = 1.5; body.add(f); feet.push(f); }
    // the eyes: two glowing ovals with a white glint, and a soft glow round them (they show even in the dark)
    const eyes = new THREE.Group(); body.add(eyes); const em = basic(K.eye, { toneMapped: false, fog: false }), wm = basic(0xffffff, { toneMapped: false, fog: false });
    for (const sd of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(r * 0.15, 14, 10), em, sd * r * 0.3, 0, 0, false); e.scale.set(1, 1.15, 0.5); eyes.add(e); const gh = kind === "shade"; const w = mesh(new THREE.SphereGeometry(r * (gh ? 0.085 : 0.06), 10, 8), wm, sd * r * 0.3 - r * (gh ? 0.01 : 0.03), r * (gh ? 0.01 : 0.04), r * 0.07, false); eyes.add(w); }
    eyes.position.set(0, r * (kind === "skitter" ? 0.95 : 1.12), r * (kind === "skitter" ? 1.25 : 0.86)); const eg = glowSprite(K.eye, r * (kind === "shade" ? 1.9 : 2.6), 0.6); eg.position.copy(eyes.position).add(V(0, 0, 0.05)); body.add(eg);
    // the dark (only the eyes): a stand-in body that is pure eyes; and the blob shadow on the ground
    const sh = mesh(new THREE.CircleGeometry(r * 0.95, 20), basic(0x000010, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.035, 0, false); sh.rotation.x = -Math.PI / 2; root.add(sh);
    const c = { kind, r, root, body, blob, bm, eyes, eg, feet, sh, ghost, hulls, mats: [] };
    body.traverse((o) => { if (o.isMesh && o !== blob && !o.material.isMeshBasicMaterial) c.mats.push(o); });
    root.visible = false; creatures.push(c); return c;
  }
  // pose a creature: at pos, facing yaw (toward +z is the front), t (wobble/feet), o: { eyesOnly, blink, reveal (shade: 0 half see-through .. 1 solid), stun, burn, slow, squash, scale, alpha }
  function poseCreature(c, pos, yaw, t, o = {}) {
    c.root.visible = true; c.root.position.copy(pos); c.root.rotation.y = yaw; const s = o.scale ?? 1; c.root.scale.setScalar(s);
    const ph = t * 6 + (c.seed ?? 0), wob = 1 + 0.05 * Math.sin(ph) * (o.still ? 0 : 1);
    c.blob.scale.set(c.kind === "skitter" ? 1.0 * wob : wob, (c.kind === "skitter" ? 0.72 : 1) * (2 - wob) * (1 - (o.squash || 0) * 0.3), c.kind === "skitter" ? 1.4 : wob);
    c.feet.forEach((f, i) => { f.position.y = c.r * 0.12 + Math.max(0, Math.sin(ph * (o.fast ? 2 : 1) + i * 2.1)) * c.r * 0.12 * (o.still ? 0 : 1); });
    c.body.position.y = c.kind === "shade" ? c.r * 0.35 + Math.sin(t * 2.2 + (c.seed ?? 0)) * 0.06 : 0;
    const bl = o.blink ?? (Math.sin(t * 0.9 + (c.seed ?? 0) * 3) > 0.97 ? 0.15 : 1); c.eyes.scale.set(1, Math.max(0.06, bl), 1); c.eg.material.opacity = (o.eyeGlow ?? 0.6) * Math.max(0.2, bl);
    const only = !!o.eyesOnly, rev = c.ghost ? clamp(o.reveal ?? 0) : 1, al = o.alpha ?? 1;
    c.blob.visible = !only; c.mats.forEach((m) => (m.visible = !only)); c.sh.visible = !only;
    const bm = c.blob.material; if (c.ghost) { const sol = Math.max(rev, o.solid ?? 0); bm.opacity = (0.6 + 0.32 * sol) * al; bm.transparent = true; bm.depthWrite = sol > 0.95; bm.emissive.set(0x4a2a8a).multiplyScalar(0.18 + 0.3 * rev); if (c.hulls) { c.hulls.opacity = (0.55 + 0.4 * sol) * al; c.hulls.visible = !only; } }
    else if (al < 1) { bm.transparent = true; bm.opacity = al; bm.depthWrite = false; } else { bm.transparent = false; bm.opacity = 1; bm.depthWrite = true; }
    if (c.root.userData.aura) c.root.userData.aura.material.opacity = 0.5 * (o.aura ?? 1) * (0.85 + 0.15 * Math.sin(t * 3));
    bm.color.set(KIND[c.kind].body); if (c.ghost && o.solid) { bm.color.lerp(new THREE.Color("#1a0c2e"), 0.75 * o.solid); bm.emissive.multiplyScalar(1 - 0.7 * o.solid); } if (o.burn) bm.color.lerp(new THREE.Color("#ff7a3a"), 0.35 * o.burn); if (o.slow) bm.color.lerp(new THREE.Color("#9ad8ff"), 0.35 * o.slow); if (o.flash) bm.color.lerp(new THREE.Color("#ffffff"), o.flash);
    if (o.stun) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; sparkAt(c.root.position.clone().add(V(Math.cos(a) * c.r * s, (c.r * 2.15 + (c.kind === "shade" ? c.r * 0.35 : 0)) * s + Math.sin(a) * 0.04, Math.sin(a) * c.r * s)), 0xffe28a, 0.16 * Math.max(0.6, s)); }
    if (o.slow) ringAt(c.root.position.clone().add(V(0, 0.05, 0)), c.r * 1.25 * s, 0xbee6ff, 0.75 * o.slow, 0.05);
    if (o.burn && Math.sin(t * 40) > 0) burst("burn" + c.id, (t * 3) % 0.5, c.root.position.clone().add(V(0, c.r * 1.2 * s, 0)), 4, ["#ff9a2e", "#ffd23f"], 0.4, 0.5, { up: 1.6, g: 2, size: 0.09 });
    return c;
  }
  const crowd = { gloom: [], skitter: [], hulk: [], shade: [], mother: [], mite: [] };
  const NUM = { gloom: 14, skitter: 6, hulk: 1, shade: 3, mother: 1, mite: 2 };
  let cid = 0; for (const k of Object.keys(NUM)) for (let i = 0; i < NUM[k]; i++) { const c = makeCreature(k); c.seed = i * 1.37 + cid * 0.21; c.id = cid++; crowd[k].push(c); }
  const hideCreatures = () => creatures.forEach((c) => (c.root.visible = false));
  // a creature on the trail at d metres from its far end (the trail's length is TL); faces along the trail
  function onTrail(c, d, t, o = {}) { const u = clamp(d / TL), p = curve.getPointAt(u), tn = curve.getTangentAt(u); const side = o.side || 0, n = V(-tn.z, 0, tn.x);
    return poseCreature(c, p.clone().addScaledVector(n, side).add(V(0, o.y || 0, 0)), Math.atan2(tn.x, tn.z), t, o); }
  const trailPos = (d, y = 0) => { const p = curve.getPointAt(clamp(d / TL)); p.y = y; return p; };

  // ---------------------------------------------------------------- effects: glow sparks, beams (bolts), rings, and a stateless particle burst system
  const sprites = []; let spN = 0;
  for (let i = 0; i < 60; i++) { const s = glowSprite(0xffffff, 1, 1); s.visible = false; scene.add(s); sprites.push(s); }
  function sparkAt(p, col, size, op = 1) { const s = sprites[spN++ % sprites.length]; s.visible = true; s.position.copy(p); s.scale.setScalar(size); s.material.color.set(col); s.material.opacity = op; return s; }
  const beams = []; let bmN = 0; const bgeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); bgeo.translate(0, 0.5, 0); bgeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(bgeo, basic(0xffffff, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.visible = false; m.userData.noAO = true; scene.add(m); beams.push(m); }
  function beam(a, b, col, w = 0.04, op = 1) { const m = beams[bmN++ % beams.length]; m.visible = true; m.position.copy(a); m.lookAt(b); m.scale.set(w, w, a.distanceTo(b)); m.material.color.set(col); m.material.opacity = op; return m; }
  // a jagged bolt from a to b (lightning: segments, seeded so it holds still within a frame)
  function zap(a, b, col, seed, w = 0.035, n = 7, amp = 0.25) { const r = rng(Math.floor(seed * 997) + 3); let prev = a.clone();
    for (let i = 1; i <= n; i++) { const p = a.clone().lerp(b, i / n); if (i < n) p.add(V((r() - 0.5) * amp, (r() - 0.5) * amp, (r() - 0.5) * amp)); beam(prev, p, col, w); beam(prev, p, 0xffffff, w * 0.4); prev = p; }
    sparkAt(b, col, 0.9, 0.9); }
  const rings = []; let rgN = 0;
  { const c = cv(256, 256), g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 90, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,.5)"); gr.addColorStop(0.9, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const rt = ct(c);
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), basic(0xffffff, { map: rt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; m.userData.noAO = true; scene.add(m); rings.push(m); } }
  function ringAt(p, r, col, op = 1, y = 0.05, upright = false) { const m = rings[rgN++ % rings.length]; m.visible = true; m.position.copy(p); m.position.y = upright ? p.y : y; m.scale.set(r, r, 1); m.rotation.set(upright ? 0 : -Math.PI / 2, 0, 0); m.material.color.set(col); m.material.opacity = op; return m; }
  // particles: bursts are listed per frame (id, age, origin, n, colours, speed, life, {up, g, size}); positions follow from the age
  const PN = 1800, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pSize = new Float32Array(PN);
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3)); pGeo.setAttribute("size", new THREE.BufferAttribute(pSize, 1));
  const pMat = new THREE.ShaderMaterial({ uniforms: { map: { value: glowT() } }, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute float size; varying vec3 vC; void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * 1100.0 / -mv.z; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform sampler2D map; varying vec3 vC; void main() { vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.a * 1.6, 1.0); }" });
  const parts = new THREE.Points(pGeo, pMat); parts.frustumCulled = false; parts.userData.noAO = true; parts.renderOrder = 5; scene.add(parts); let pN = 0;
  const hsh = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  function burst(id, age, p0, n, cols, speed, life, o = {}) { if (age < 0) return; const seed = typeof id === "string" ? [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 9973 : id; const col = new THREE.Color();
    for (let j = 0; j < n && pN < PN; j++) { const lf = life * (0.55 + 0.6 * hsh(seed, j * 3)); if (age > lf) continue; const a = hsh(seed, j * 3 + 1) * TAU, el = (hsh(seed, j * 3 + 2) - 0.3) * (o.flat ? 0.3 : 1.4), v = speed * (0.35 + 0.65 * hsh(seed + 1, j));
      const d = (1 - Math.exp(-3 * age)) / 3, x = p0.x + Math.cos(a) * Math.cos(el) * v * d, z = p0.z + Math.sin(a) * Math.cos(el) * v * d, y = p0.y + (Math.sin(el) * v + (o.up || 0)) * d - 0.5 * (o.g ?? 4) * age * age;
      pPos.set([x, Math.max(0.03, y), z], pN * 3); col.set(cols[j % cols.length]).multiplyScalar(1 - 0.7 * age / lf); pCol.set([col.r, col.g, col.b], pN * 3); pSize[pN] = (o.size || 0.12) * (1 - 0.4 * age / lf); pN++; } }
  // fireflies drifting over the clearing (always on at night)
  function fireflies(t, k = 1) { if (k <= 0) return; const col = new THREE.Color(); for (let i = 0; i < 40 && pN < PN; i++) { const a = hsh(i, 1) * TAU, d = 2 + hsh(i, 2) * 12, x = Math.cos(a) * d + Math.sin(t * 0.4 + i) * 0.6, z = Math.sin(a) * d - 5 + Math.cos(t * 0.3 + i * 2) * 0.6, y = 0.4 + hsh(i, 3) * 1.8 + Math.sin(t * 0.8 + i) * 0.2;
      const bl = Math.max(0, Math.sin(t * (1 + hsh(i, 4)) + i * 3)); pPos.set([x, y, z], pN * 3); col.set("#d9ff6a").multiplyScalar(bl * k); pCol.set([col.r, col.g, col.b], pN * 3); pSize[pN] = 0.07; pN++; } }

  // ---------------------------------------------------------------- the eyes out in the dark (pairs of glowing eyes among the trees; no bodies)
  const darkEyes = []; { const r = rng(61);
    for (let i = 0; i < 56; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 1.5, d = 9 + r() * 12, x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d - 3, y = 0.3 + r() * (i % 9 === 0 ? 2.2 : 0.9), col = [0xbff4ff, 0xbff4ff, 0xffe066, 0xc79bff, 0xff5a4a, 0x8dff7a][i % 6];
      const g = new THREE.Group(); g.position.set(x, y, z); g.lookAt(0, y, 0); const em = basic(col, { toneMapped: false, fog: false }); const s = 0.15 + r() * 0.08;
      for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), em); e.position.x = sd * s * 2.1; e.scale.set(1, 1.15, 0.5); g.add(e); }
      const gs = glowSprite(col, s * 12, 0.5); g.add(gs); g.userData = { s, r: r(), gs }; g.visible = false; world.add(g); darkEyes.push(g); } }
  function setEyes(t, open, o = {}) {   // open: 0..1 how many are open (one pair after another); o.all: every pair at once; o.close: pull them nearer (metres)
    darkEyes.forEach((g, i) => { const k = o.all != null ? o.all : clamp(open * darkEyes.length - g.userData.r * darkEyes.length * 0.6 - i * 0.4); g.visible = k > 0.02;
      if (!g.visible) return; const bl = Math.sin(t * 0.7 + i * 3.1) > 0.985 ? 0.1 : 1; g.scale.set(1, Math.max(0.05, Math.min(1, k * 1.5)) * bl, 1); g.userData.gs.material.opacity = 0.55 * Math.min(1, k * 1.5); }); }

  // ---------------------------------------------------------------- moods: night (default), deeper dark, dawn, the Frostfen corner
  let mood = "night";
  function setMood(m, dark = 0) { mood = m; const D = m === "dawn" ? 0 : clamp(dark);
    scene.background = m === "dawn" ? skies.dawn : m === "frost" ? skies.frost : skies.night; scene.backgroundIntensity = 1 - 0.5 * D;
    if (m === "dawn") { hemi.color.set(0xffe0c0); hemi.groundColor.set(0x6a7a5a); hemi.intensity = 1.6; amb.color.set(0xffe8d8); amb.intensity = 0.6; moon.color.set(0xffd8a8); moon.intensity = 1.8; scene.fog.color.set(0xe8b8a8); }
    else if (m === "frost") { hemi.color.set(0x9ac0ff); hemi.groundColor.set(0x3a5490); hemi.intensity = 1.0; amb.color.set(0x5a74c8); amb.intensity = 0.4; moon.color.set(0xd0e4ff); moon.intensity = 1.25; scene.fog.color.set(0x2a4688); }
    else { hemi.color.set(0x8aa0ff); hemi.groundColor.set(0x2a3a5a); hemi.intensity = 1.25 * (1 - 0.62 * D); amb.color.set(0x6a74c8); amb.intensity = 0.5 * (1 - 0.6 * D); moon.color.set(0xb8c4ff); moon.intensity = 1.2 * (1 - 0.7 * D); scene.fog.color.set(0x1a2266).multiplyScalar(1 - 0.5 * D); }
    mushrooms.forEach((g) => (g.visible = m !== "dawn")); }
  // Frostfen, far to the east (x = 300): snow, two frozen trails that meet, snowy pines, an ice bridge
  const FX0 = 300, frost = new THREE.Group(); frost.position.set(FX0, 0, 0); world.add(frost);
  const FROST = [[[-9, -40], [-7, -26], [-3.5, -17], [-1, -9], [0, -2]], [[9, -40], [7.5, -27], [3.5, -17], [1, -9], [0, -2]]].map((ps) => new THREE.CatmullRomCurve3(ps.map(([x, z]) => V(x, 0, z)), false, "centripetal"));
  { const c = cv(512, 512), g = c.getContext("2d"); const gr = g.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, "#f4f9ff"); gr.addColorStop(0.6, "#d6e4f2"); gr.addColorStop(1, "#a9bed6"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const sn = mesh(new THREE.PlaneGeometry(110, 110), std(0xffffff, 0.9, { map: ct(c) }), 0, 0.005, -10, false); sn.rotation.x = -Math.PI / 2; sn.userData.noInk = true; frost.add(sn);
    for (const cu of FROST) { const N = 200, pos = [], idx = []; for (let i = 0; i <= N; i++) { const u = i / N, p = cu.getPointAt(u), tn = cu.getTangentAt(u), n = V(-tn.z, 0, tn.x).normalize(), w = 0.72; pos.push(p.x + n.x * w, 0.02, p.z + n.z * w, p.x - n.x * w, 0.02, p.z - n.z * w); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = mesh(geo, std("#8fb4e0", 0.6), 0, 0, 0, false); m.userData.noInk = true; frost.add(m); }
    const r = rng(77); for (let i = 0; i < 120; i++) { const x = (r() - 0.5) * 60, z = -4 - r() * 44; const near = FROST.some((cu) => { for (let k = 0; k <= 40; k++) { const p = cu.getPointAt(k / 40); if (Math.hypot(p.x - x, p.z - z) < 2.2) return true; } return false; }); if (near || Math.abs(x) < 1.8 && z > -8) continue; pine(x, z, 0.8 + r() * 0.8, i % 3, true, frost); }
    // the ice bridge where the two trails meet
    const ice = std("#bfe6ff", 0.25, { emissive: 0x2a5a8a, emissiveIntensity: 0.4 }); const br = mesh(new THREE.BoxGeometry(2.2, 0.16, 3.2), ice, 0, 0.12, -5); frost.add(br);
    for (const sx of [-1, 1]) for (const z of [-6.4, -5, -3.6]) frost.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), ice, sx * 1.05, 0.45, z));
    for (const sx of [-1, 1]) { const rail = mesh(new THREE.BoxGeometry(0.08, 0.08, 3.1), ice, sx * 1.05, 0.72, -5); frost.add(rail); } }
  const frostEyes = []; for (let i = 0; i < 2; i++) for (let j = 0; j < 7; j++) { const cu = FROST[i], p = cu.getPointAt(0.12 + j * 0.1), col = [0xbff4ff, 0xc79bff, 0xffe066, 0xff5a4a][(i + j) % 4], g = new THREE.Group(); g.position.set(FX0 + p.x, 0.55, p.z); g.lookAt(FX0, 0.55, 4);
    const em = basic(col, { toneMapped: false, fog: false }); for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), em); e.position.x = sd * 0.15; e.scale.set(1, 1.15, 0.5); g.add(e); } const gs = glowSprite(col, 0.9, 0.55); g.add(gs); g.userData.gs = gs; g.visible = false; world.add(g); frostEyes.push(g); }
  function setFrostEyes(t, open) { frostEyes.forEach((g, i) => { const k = clamp(open * 16 - (i % 7) * 1.6 - (i >= 7 ? 0.8 : 0)); g.visible = k > 0.02; g.scale.set(2.6, 2.6 * Math.max(0.05, k), 2.6); g.userData.gs.material.opacity = 0.55 * k; }); }

  // every frame starts clean: effects off, creatures hidden, the night
  function reset(t) {
    sprites.forEach((s) => (s.visible = false)); beams.forEach((b) => (b.visible = false)); rings.forEach((r) => (r.visible = false)); spN = bmN = rgN = 0; pN = 0;
    hideCreatures(); darkEyes.forEach((g) => (g.visible = false)); frostEyes.forEach((g) => (g.visible = false)); flashL.intensity = 0; beaconRing.visible = false; if (towers.beacon) towers.beacon.userData.light.intensity = 0;
    for (const k of Object.keys(towers)) towers[k].visible = false;
    if (towers.ember) towers.ember.userData.flames.children.forEach((f, i) => { f.scale.set(1, 0.8 + 0.3 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.7 + i), 1); });
    if (towers.spark) towers.spark.userData.gem.rotation.y = t * 1.5;
    setMood("night"); setLight(1, t);
  }
  // after the film poses everything: push the particle buffers
  function flush() { for (let i = pN; i < PN; i++) pSize[i] = 0; pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; pGeo.attributes.size.needsUpdate = true; pGeo.setDrawRange(0, PN); }

  const set = { scene, camera, exposure: 1.1, bloom: { strength: 0.55, radius: 0.5, threshold: 0.9 }, post: {}, sunDir };
  focus(V(0, 0, -4), 14); reset(0);
  return { ...set, set, hemi, amb, moon, lanternL, flashL, lantern, heart, towers, focus, setLight, setTower, setBeaconRing, towerTip, curve, TL, onTrail, trailPos, poseCreature, creatures: crowd,
    beam, zap, ringAt, sparkAt, burst, fireflies, setEyes, setMood, setFrostEyes, frost, FX0, FROST, reset, flush, pines, get lightK() { return lightK; } };
}
