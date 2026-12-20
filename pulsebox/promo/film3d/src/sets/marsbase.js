// MARS BASE: the low-poly world of RED DUST (Space Colony, pulsebox/src/games/space-colony.js), an original
// early-2000s console-cutscene look: flat-shaded facets (MeshLambert, flatShading), small texel-sharp textures
// (64-128 px, NearestFilter) and a coloured haze. A rust-red plain with faceted rocks, craters and far mesas, a
// butterscotch sky with the game's two little moons and the blue dot of Earth (space-colony.js line 343).
// The colony is the game's buildings rebuilt in 3D (art at lines 263-321): habitat domes with glowing windows and a
// blinking antenna, tilting blue solar panels, the oxygen maker (a white tank, a spinning fan, a cyan O2 badge),
// glass greenhouses full of plants and red tomatoes, the ice drill (a derrick, an orange bob, ice crystals), the
// research lab (a turning dish), metal mines (a yellow gear), the reactor (a glowing core), battery banks, dome
// parks, the spaceport pad, a medbay, and tall terraformers with teal rings. Plus the colonists' rocket (line 327).
// The world can change colour: setWorld({ terra, storm }) turns the ground green and the sky blue as Mars is
// terraformed (the game mixes the ground toward #5aa05a, line 339) and fills the air with a dust storm (line 373).
// Every building has a stage (when the story has it built); show(stage) shows the colony as it stood then.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...o });
const glowMat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
const cyl = (r0, r1, h, mat, x = 0, y = 0, z = 0, seg = 8) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y + h / 2, z);
const ico = (r, mat, x = 0, y = 0, z = 0, d = 0) => mesh(new THREE.IcosahedronGeometry(r, d), mat, x, y, z);
const sprite = (rgb, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.scale.setScalar(s); return sp; };
// a small texel-sharp texture
const pxTex = (w, h, draw, rep = [1, 1]) => { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; };
const speck = (g, w, h, r, cols, n, s = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), s, s); } };

export const T = 6;   // one building plot, in metres
export const plot = (c, r) => V(c * T, 0, r * T);

// the colony, plot by plot: [kind, column, row, stage, level]
//  stage 0: the game's start (line 49: a habitat, two solar panels, an oxygen maker, a greenhouse, an ice drill)
//  1: Nova builds a greenhouse and a habitat; 2: more beds and panels before the rocket; 3: the research lab;
//  4: the grown colony (reactor, mines, battery banks, parks, a spaceport, a medbay, more habitats); 5: terraformers
export const PLAN = [
  ["water", -0.5, -1, 0], ["hab", -0.5, 0, 0], ["farm", -0.5, 1, 0], ["solar", 0.5, -1, 0], ["solar", 0.5, 0, 0], ["o2", 0.5, 1, 0],
  ["farm", -1.5, 1, 1], ["hab", -1.5, 0, 1],
  ["hab", -1.5, -1, 2], ["solar", 1.5, -1, 2], ["solar", 1.5, 0, 2],
  ["lab", 1.5, 1, 3],
  ["reactor", -2.5, -1, 4], ["mine", -2.5, 0, 4], ["hab", -2.5, 1, 4, 2], ["park", 2.5, 1, 4], ["battery", 2.5, 0, 4], ["solar", 2.5, -1, 4], ["hab", -0.5, -2, 4, 2], ["hab", 0.5, -2, 4, 2],
  ["port", 3.6, -2.2, 4], ["medbay", -1.5, -2, 4], ["farm", 1.5, -2, 4, 2], ["park", -3.5, 0, 4], ["hab", -3.5, 1, 4, 3], ["hab", 3.5, 0.6, 4, 3], ["mine", -3.5, -1, 4], ["solar", -2.5, -2, 4], ["solar", 2.5, -2, 4],
  ["hab", -0.5, -3, 4, 2], ["hab", 0.5, -3, 4, 2], ["farm", -1.5, -3, 4], ["o2", 1.5, -3, 4], ["park", 2.5, -3, 4], ["hab", -2.5, -3, 4, 2], ["o2", -3.5, -2, 4], ["farm", 3.5, -1.5, 4],
  ["terra", -2.2, -4.6, 5], ["terra", 0.0, -5.2, 5], ["terra", 2.4, -4.6, 5],
];
export const LAND = V(3.5 * T, 0, 0.2 * T);   // where the rockets land before there is a spaceport (open ground east of the base)

export function createMarsBase() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 3000);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 500; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffe2cc, 0x9a4a2a, 0.95), amb = new THREE.AmbientLight(0xfff0e8, 0.45); scene.add(hemi, amb);
  const sunDir = V(0.42, 0.78, 0.46).normalize();
  scene.fog = new THREE.Fog(0xffc8a0, 140, 700);
  const world = new THREE.Group(); scene.add(world);

  // ---------------------------------------------------------------- the sky: a faceted dome coloured per vertex
  const skyGeo = new THREE.SphereGeometry(1400, 24, 14), skyCol = new Float32Array(skyGeo.attributes.position.count * 3); skyGeo.setAttribute("color", new THREE.BufferAttribute(skyCol, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; scene.add(sky);
  const SKY = { mars: ["#c25a3a", "#ee9a68", "#ffd6b0"], terra: ["#2a74d8", "#6cb6ff", "#d4f0ff"], storm: ["#9a4a26", "#c8743e", "#e0985a"] };
  const C = (h) => new THREE.Color(h);
  // the sun disc, the two little moons and the blue dot of Earth (line 342-343), far out on the dome
  const sunDisc = sprite("255,246,220", 260); sunDisc.position.copy(sunDir.clone().multiplyScalar(1200)); sunDisc.material.fog = false; scene.add(sunDisc);
  const moonM = new THREE.MeshBasicMaterial({ color: "#f4dcc8", fog: false, toneMapped: false }), moons = new THREE.Group(); scene.add(moons);
  { const m1 = ico(8, moonM, -260, 420, -1100); m1.scale.set(1.3, 1, 1); const m2 = ico(4.5, moonM, 120, 500, -1150); moons.add(m1, m2);
    const earth = ico(7, new THREE.MeshBasicMaterial({ color: "#6aa8ff", fog: false, toneMapped: false }), -520, 260, -1100); const eg = sprite("106,168,255", 70); eg.position.copy(earth.position); moons.add(earth, eg); }

  // ---------------------------------------------------------------- the ground: rust dust, pebbles, darker patches
  const groundT = pxTex(128, 128, (g, w, h) => { const r = rng(3); g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.fillStyle = r() > 0.5 ? "#ead8cc" : "#f6ece4"; const x = r() * w, y = r() * h, rr = 6 + r() * 14; g.beginPath(); g.ellipse(x, y, rr * 1.6, rr * 0.7, 0, 0, TAU); g.fill(); }
    speck(g, w, h, r, ["#d8c0b0", "#e8d4c4", "#c8a890", "#fff6f0"], 900); speck(g, w, h, r, ["#b08870", "#a07860"], 90, 2); }, [70, 70]);
  const groundM = lam("#c2552a", { map: groundT }); const ground = mesh(new THREE.PlaneGeometry(1600, 1600), groundM, 0, 0, 0, false); ground.rotation.x = -Math.PI / 2; world.add(ground);
  // a paved yard under the colony: big metal deck tiles (the game's grid, line 349)
  const deckT = pxTex(64, 64, (g, w, h) => { g.fillStyle = "#c9c2bc"; g.fillRect(0, 0, w, h); g.fillStyle = "#d8d2cc"; g.fillRect(2, 2, 28, 28); g.fillRect(34, 34, 28, 28); g.fillStyle = "#bcb4ae"; g.fillRect(34, 2, 28, 28); g.fillRect(2, 34, 28, 28);
    g.fillStyle = "#8e8680"; for (const [x, y] of [[4, 4], [26, 4], [4, 26], [26, 26], [36, 36], [58, 36], [36, 58], [58, 58], [36, 4], [58, 4], [4, 36], [4, 58]]) g.fillRect(x, y, 2, 2); }, [1, 1]);
  const deckM = lam("#e4dcd4", { map: deckT });
  const pads = new THREE.Group(); world.add(pads);
  const rocks = new THREE.Group(); world.add(rocks);
  const rockM = [lam("#a8462a"), lam("#8a3820"), lam("#c0603a")];
  const r = rng(11);
  const rock = (x, z, s, k = 0) => { const m = mesh(new THREE.DodecahedronGeometry(s, 0), rockM[k % 3], x, s * 0.35, z); m.scale.set(1.2 + r() * 0.5, 0.55 + r() * 0.35, 1 + r() * 0.4); m.rotation.y = r() * TAU; rocks.add(m); return m; };
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 34 + r() * 200, s = 0.4 + r() * (d > 90 ? 3.5 : 1.6); rock(Math.cos(a) * d, Math.sin(a) * d - 10, s, i); }
  // close little pebbles inside the base's gaps (never on a plot)
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 50, z = (r() - 0.5) * 40 + 2; const near = PLAN.some(([, c, rr]) => Math.abs(x - c * T) < 3.6 && Math.abs(z - rr * T) < 3.6); if (!near) rock(x, z, 0.18 + r() * 0.35, i); }
  // the near ground in front of the base (where the cameras look down): scattered stones and a few boulders
  for (let i = 0; i < 140; i++) { const x = (r() - 0.5) * 70, z = 14 + r() * 40; if (Math.abs(x) < 4 && z < 26) continue; rock(x, z, 0.15 + r() * (r() > 0.85 ? 1.1 : 0.45), i); }
  // craters: a low faceted rim and a darker floor
  const craterM = lam("#9a4228"), floorM = lam("#a84a2c");
  for (const [x, z, R] of [[-46, -30, 9], [52, -60, 14], [-20, 40, 6], [70, 24, 10], [-90, -90, 22], [30, 60, 8], [-70, 30, 12]]) {
    const rim = mesh(new THREE.TorusGeometry(R, R * 0.22, 4, 14), craterM, x, 0.1, z); rim.rotation.x = -Math.PI / 2; rim.scale.z = 0.55; rocks.add(rim);
    const fl = mesh(new THREE.CircleGeometry(R * 0.9, 14), floorM, x, 0.03, z, false); fl.rotation.x = -Math.PI / 2; rocks.add(fl); }
  // far mesas: layered flat-topped buttes along the horizon
  const mesaM = [lam("#b04e2e"), lam("#c86440"), lam("#9a4024")];
  for (let i = 0; i < 26; i++) { const a = -Math.PI * 0.95 + (i / 25) * Math.PI * 0.9 + (r() - 0.5) * 0.08, d = 300 + r() * 260, x = Math.cos(a) * d, z = Math.sin(a) * d, R = 14 + r() * 34, H = 10 + r() * 34;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * TAU;
    g.add(mesh(new THREE.CylinderGeometry(R * 0.7, R, H * 0.55, 7), mesaM[i % 3], 0, H * 0.275, 0)); g.add(mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.68, H * 0.45, 7), mesaM[(i + 1) % 3], 0, H * 0.55 + H * 0.225, 0)); rocks.add(g); }
  // the green that comes with terraforming: grass tufts, little bushes, flowers (hidden until terra > 0)
  const green = new THREE.Group(); world.add(green); const grassM = [lam("#4fb84a"), lam("#6ad25a"), lam("#3a9a40")], flowerM = [lam("#ffd23f"), lam("#ff8fd0"), lam("#ffffff")];
  for (let i = 0; i < 520; i++) { const a = r() * TAU, d = 14 + r() * 150, x = Math.cos(a) * d, z = Math.sin(a) * d - 6; if (Math.abs(x) < 10 && z > 10 && z < 28) continue; if (PLAN.some(([, c, rr]) => Math.abs(x - c * T) < 3.4 && Math.abs(z - rr * T) < 3.4)) continue;
    const k = r(); let m; if (k < 0.7) { m = mesh(new THREE.ConeGeometry(0.35 + r() * 0.35, 0.7 + r() * 0.8, 4), grassM[i % 3], x, 0.4, z); } else if (k < 0.9) { m = ico(0.6 + r() * 0.9, grassM[(i + 1) % 3], x, 0.5, z); m.scale.y = 0.7; } else { m = ico(0.22, flowerM[i % 3], x, 0.3, z); }
    m.userData.th = r(); green.add(m); }
  // trees for the green Mars (low-poly cones and balls)
  const trunkM = lam("#8a5a32");
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 40 + r() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d - 10, s = 1 + r() * 1.2, t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); t.userData.th = 0.3 + r() * 0.6;
    t.add(mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 5), trunkM, 0, 1.1, 0)); if (r() > 0.5) { t.add(ico(1.6, grassM[0], 0, 3.2, 0)); t.add(ico(1.0, grassM[1], 0.5, 4.2, 0.2)); } else { t.add(mesh(new THREE.ConeGeometry(1.7, 2.6, 6), grassM[2], 0, 2.9, 0)); t.add(mesh(new THREE.ConeGeometry(1.2, 2.0, 6), grassM[0], 0, 4.1, 0)); } green.add(t); }
  // a lake that fills in the crater by the base (the game's "first rain", line 202)
  const lake = mesh(new THREE.CircleGeometry(5.6, 14), lam("#3aa0e8", { emissive: "#1a4a8a", emissiveIntensity: 0.25 }), -20, 0.12, 40, false); lake.rotation.x = -Math.PI / 2; world.add(lake);

  // ---------------------------------------------------------------- the buildings (the game's art, lines 263-321)
  const white = lam("#f6f3ec"), grey = lam("#9a9488"), grey2 = lam("#c8c4bc"), steel = lam("#8a8f9c"), dark = lam("#4a4e5a"), orange = lam("#ff8a4a");
  const lights = [];   // window/lamp materials: dim in the storm
  const winM = () => { const m = glowMat("#ffe08a"); lights.push(m); return m; };
  const tex64 = {};
  const panelT = pxTex(64, 40, (g, w, h) => { g.fillStyle = "#2a4aa2"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? "#3a6ad2" : "#4a7ae2"; g.fillRect(2 + i * 15, 2 + j * 12, 14, 11); }
    g.fillStyle = "#a0c4ff"; g.fillRect(2, 2, 14, 2); g.fillRect(17, 2, 14, 2); g.fillStyle = "#6aa0ff"; for (let i = 0; i < 6; i++) g.fillRect(4 + i * 10, 4 + (i % 3) * 12, 2, 2); });
  const dustT = pxTex(64, 40, (g, w, h) => { const rr = rng(9); g.fillStyle = "#c8703c"; g.fillRect(0, 0, w, h); speck(g, w, h, rr, ["#b05a2a", "#e08a4a", "#d07a40"], 600); });
  tex64.o2 = pxTex(64, 64, (g, w) => { g.fillStyle = "#7cf2ff"; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = "#0a3a4a"; g.stroke(); g.fillStyle = "#0a3a4a"; g.font = "700 26px Orbitron, Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("O₂", 32, 34); });
  tex64.h = pxTex(128, 128, (g) => { g.fillStyle = "#7a7a84"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.stroke(); g.fillStyle = "#ffd23f"; g.fillRect(40, 34, 12, 60); g.fillRect(76, 34, 12, 60); g.fillRect(40, 58, 48, 12); });
  tex64.cross = pxTex(32, 32, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#ff4a5a"; g.fillRect(12, 4, 8, 24); g.fillRect(4, 12, 24, 8); });
  const blink = [];   // [material, phase, colourOn, colourOff, speed]

  const B = {
    hab(g, lv) { const n = lv >= 2 ? 2 : 1;
      for (let m = 0; m < n; m++) { const R = n > 1 ? (m ? 1.9 : 2.4) : 2.6 + (lv >= 3 ? 0.3 : 0), x = n > 1 ? (m ? 1.4 : -1.1) : 0, z = n > 1 ? (m ? 0.9 : -0.6) : 0;
        g.add(cyl(R + 0.15, R + 0.25, 0.55, grey, x, 0, z, 12)); const d = mesh(new THREE.SphereGeometry(R, 12, 5, 0, TAU, 0, Math.PI / 2), white, x, 0.55, z); g.add(d);
        g.add(cyl(R + 0.05, R + 0.05, 0.22, lam("#d8d0c0"), x, 0.75, z, 12));
        for (const a of [-0.55, 0, 0.55]) { const w = mesh(new THREE.BoxGeometry(0.5, 0.36, 0.2), winM(), x + Math.sin(a) * R * 0.93, 1.25, z + Math.cos(a) * R * 0.93); w.rotation.y = a; w.castShadow = false; g.add(w); } }
      g.add(bx(1.1, 1.3, 0.9, grey2, 0.3, 0, 2.55)); g.add(bx(0.7, 1.0, 0.1, lam("#5a6a7a"), 0.3, 0.05, 3.0));
      g.add(cyl(0.05, 0.05, 1.6, steel, 1.0, 2.2, -0.6, 4)); const bl = lam("#7a3a2a", { emissive: "#ff4a2a", emissiveIntensity: 0 }); const b = ico(0.16, bl, 1.0, 3.85, -0.6); g.add(b); blink.push([bl, g.position.x, 2]); },
    solar(g) { g.add(bx(1.4, 0.4, 1.4, grey2, 0, 0, 0)); g.add(cyl(0.16, 0.16, 2.2, steel, 0, 0.4, 0, 6));
      const p = new THREE.Group(); p.position.set(0, 2.6, 0); p.rotation.x = 0.5; g.add(p); g.userData.panel = p;
      p.add(bx(4.2, 0.16, 2.8, lam("#1a2a5a"), 0, -0.08, 0)); const top = mesh(new THREE.PlaneGeometry(4.0, 2.6), lam("#ffffff", { map: panelT, emissive: "#1a3a8a", emissiveIntensity: 0.25 }), 0, 0.09, 0, false); top.rotation.x = -Math.PI / 2; p.add(top);
      // the dust that cakes it in a storm (opacity = how much), and the dust wiper (a rubber blade on an arm that sweeps across)
      const dm = lam("#ffffff", { map: dustT, transparent: true, opacity: 0, depthWrite: false }); const du = mesh(new THREE.PlaneGeometry(4.0, 2.6), dm, 0, 0.11, 0, false); du.rotation.x = -Math.PI / 2; p.add(du); g.userData.dust = dm;
      const wp = new THREE.Group(); wp.position.set(0, 0.16, -1.35); p.add(wp); wp.visible = false; g.userData.wiper = wp;
      wp.add(bx(0.18, 0.18, 0.18, dark, 0, -0.06, 0)); const arm = new THREE.Group(); wp.add(arm); g.userData.arm = arm;
      arm.add(bx(0.1, 0.08, 2.5, lam("#ffd23f"), 0, 0, 1.25)); arm.add(bx(0.22, 0.14, 2.5, lam("#1d1b1f"), 0, 0.02, 1.25)); },
    o2(g, lv) { g.add(cyl(1.15, 1.15, 3.4 + lv * 0.3, lam("#e8eef4"), -0.9, 0, 0, 8)); g.add(mesh(new THREE.ConeGeometry(1.15, 0.6, 8), lam("#e8eef4"), -0.9, 3.7 + lv * 0.3, 0));
      g.add(bx(1.9, 2.1, 1.7, lam("#c8d4de"), 1.3, 0, 0.1)); const badge = mesh(new THREE.CircleGeometry(0.62, 12), lam("#ffffff", { map: tex64.o2, emissive: "#3aa0b0", emissiveIntensity: 0.25 }), -0.9, 2.3, 1.17, false); g.add(badge);
      const fan = new THREE.Group(); fan.position.set(1.3, 1.1, 0.97); g.add(fan); g.userData.fan = fan; fan.add(cyl(0.2, 0.2, 0.12, dark, 0, -0.06, 0, 6).rotateX(Math.PI / 2));
      for (let q = 0; q < 4; q++) { const b = bx(0.18, 0.7, 0.06, lam("#4a5a6a"), 0, 0, 0.05); b.position.set(Math.sin(q * Math.PI / 2) * 0.35, Math.cos(q * Math.PI / 2) * 0.35, 0.05); b.rotation.z = -q * Math.PI / 2; fan.add(b); }
      g.add(cyl(0.12, 0.12, 0.8, steel, 0.2, 0.4, 0.8, 5).rotateZ(Math.PI / 2)); },
    farm(g, lv) { const R = 2.7 + lv * 0.15; g.add(cyl(R + 0.1, R + 0.2, 0.4, lam("#6a4a32"), 0, 0, 0, 12)); g.add(cyl(R - 0.1, R - 0.1, 0.1, lam("#4a3220"), 0, 0.4, 0, 12));
      const pl = [lam("#3a9a3a"), lam("#5ac84a")], tm = lam("#ff5a4a", { emissive: "#a01a10", emissiveIntensity: 0.2 });
      for (let q = -3; q <= 3; q++) for (const zz of [-1, 0.2, 1.3]) { if (Math.abs(q * 0.65) + Math.abs(zz) > R - 0.6) continue; const pp = ico(0.42, pl[(q + 7) % 2], q * 0.65, 0.95, zz); pp.scale.set(0.9, 1.5, 0.9); g.add(pp); if ((q + 3) % 2 === 0) g.add(ico(0.15, tm, q * 0.65 + 0.18, 1.2, zz + 0.25)); }
      const gm = new THREE.MeshLambertMaterial({ color: "#dcfff0", transparent: true, opacity: 0.3, flatShading: true, depthWrite: false, emissive: "#3aa060", emissiveIntensity: 0.15 });
      const d = mesh(new THREE.SphereGeometry(R, 10, 5, 0, TAU, 0, Math.PI / 2), gm, 0, 0.4, 0, false); d.renderOrder = 2; g.add(d);
      const rib = lam("#e8fff4"); for (let q = 0; q < 3; q++) { const t = mesh(new THREE.TorusGeometry(R, 0.06, 3, 12, Math.PI), rib, 0, 0.4, 0, false); t.rotation.y = q * Math.PI / 3; g.add(t); }
      g.add(sprite("140,255,160", R * 2.0).translateY(1.3)); },
    water(g, lv) { g.add(bx(3.6, 0.9, 2.6, lam("#5a6a7a"), 0, 0, 0)); g.add(bx(3.7, 0.15, 2.7, lam("#8a9aaa"), 0, 0.9, 0));
      const H = 5 + lv * 0.4; for (const [x, z] of [[-1.2, -0.8], [1.2, -0.8], [0, 1.0]]) { const leg = mesh(new THREE.CylinderGeometry(0.09, 0.09, Math.hypot(H, Math.hypot(x, z)), 4), lam("#c0c8d0"), x / 2, 1 + H / 2, z / 2); leg.lookAt(0, 1 + H, 0); leg.rotateX(Math.PI / 2); g.add(leg); }
      g.add(bx(1.6, 0.12, 0.12, lam("#c0c8d0"), 0, 2.6, -0.4)); const bob = bx(0.6, 1.2, 0.6, lam("#ffb030"), 0, 2.0, 0); g.add(bob); g.userData.bob = bob; g.add(cyl(0.08, 0.08, 1.4, grey2, 0, 1.0, 0, 4));
      const bl = lam("#7a2a2a", { emissive: "#ff4a4a", emissiveIntensity: 0 }); g.add(ico(0.2, bl, 0, 1.15 + H, 0)); blink.push([bl, 3, 3]);
      const ice = lam("#bfeaff", { emissive: "#5ab0d0", emissiveIntensity: 0.3 }); for (let q = 0; q < 4; q++) { const c = mesh(new THREE.OctahedronGeometry(0.4 + q * 0.07, 0), ice, 2.1 + q * 0.45, 0.4 + (q % 2) * 0.15, 1.2 - q * 0.3); c.scale.y = 1.6; c.rotation.z = 0.3 * (q % 2 ? 1 : -1); g.add(c); } },
    lab(g, lv) { g.add(bx(4.2, 2.4 + lv * 0.3, 3.2, lam("#f0e8f0"), -0.3, 0, 0)); g.add(bx(4.3, 0.2, 3.3, lam("#b8a8c0"), -0.3, 2.4 + lv * 0.3, 0));
      const w = bx(3.4, 0.5, 0.1, winM(), -0.3, 1.3, 1.62); w.castShadow = false; g.add(w);
      const dish = new THREE.Group(); dish.position.set(1.0, 2.8 + lv * 0.3, -0.6); g.add(dish); g.userData.dish = dish; dish.add(cyl(0.08, 0.08, 1.0, steel, 0, 0, 0, 4));
      const cup = mesh(new THREE.SphereGeometry(0.9, 8, 3, 0, TAU, 0, Math.PI / 2.6), lam("#e0e0ea", { side: THREE.DoubleSide }), 0, 1.3, 0); cup.rotation.x = Math.PI * 0.7; dish.add(cup);
      const bl = lam("#7a3a6a", { emissive: "#ff8adf", emissiveIntensity: 0 }); g.add(ico(0.18, bl, -1.8, 3.0 + lv * 0.3, 0.6)); blink.push([bl, 1, 2.6]); },
    mine(g, lv) { const m = ico(1.8, lam("#6a3a24"), 1.4, 0.2, 0.6); m.scale.set(1.2, 0.6, 1); g.add(m); for (let q = 0; q < 4; q++) g.add(ico(0.35, lam("#c09a6a"), 0.8 + q * 0.5, 0.9 - (q % 2) * 0.3, 1.3));
      g.add(bx(2.6, 1.8, 2.2, lam("#c8b8a0"), -0.9, 0, 0)); const gear = new THREE.Group(); gear.position.set(-0.9, 2.9, 0.4); g.add(gear); g.userData.gear = gear; gear.userData.speed = 1.5 + lv * 0.5;
      gear.add(mesh(new THREE.TorusGeometry(0.85, 0.16, 4, 10), lam("#ffd23f"))); for (let q = 0; q < 6; q++) { const tt = bx(0.34, 0.34, 0.25, lam("#d0a020"), 0, -0.17, 0); tt.position.set(Math.cos(q * TAU / 6) * 1.05, Math.sin(q * TAU / 6) * 1.05 - 0.17 + 0.17, 0); tt.rotation.z = q * TAU / 6; gear.add(tt); } },
    reactor(g, lv) { g.add(mesh(new THREE.CylinderGeometry(1.5, 2.3, 4.6, 8), lam("#b8b8c4"), 0, 2.3, 0)); g.add(cyl(1.5, 1.5, 0.25, lam("#4a4a54"), 0, 4.6, 0, 8));
      const core = mesh(new THREE.BoxGeometry(1.1, 1.4, 0.3), glowMat("#ffd23f"), 0, 1.7, 2.0, false); core.rotation.x = -0.15; g.add(core); g.add(sprite("255,220,90", 4.0).translateY(1.7).translateZ(2.2));
      for (let q = 0; q < lv; q++) { const t = mesh(new THREE.TorusGeometry(1.95 - q * 0.05, 0.07, 3, 12), glowMat("#ffe070"), 0, 1.4 + q * 0.6, 0, false); t.rotation.x = Math.PI / 2; g.add(t); } },
    battery(g, lv) { g.add(bx(4.2, 1.1, 2.0, lam("#5a6a5a"), 0, 0, 0)); for (let q = -1; q <= 1; q++) { g.add(cyl(0.5, 0.5, 2.2 + lv * 0.2, lam("#e8f0e8"), q * 1.3, 1.1, 0, 8)); g.add(bx(0.3, 1.6, 0.1, glowMat("#9aff6a"), q * 1.3, 1.4, 0.48)); } },
    park(g, lv) { const R = 2.9 + lv * 0.2; g.add(cyl(R + 0.1, R + 0.2, 0.4, lam("#4a3a2a"), 0, 0, 0, 12)); g.add(cyl(R - 0.1, R - 0.1, 0.12, lam("#3a8a3a"), 0, 0.4, 0, 12));
      for (const [px, h] of [[-1.2, 1.5], [0.2, 2.2], [1.4, 1.3]]) { g.add(cyl(0.12, 0.16, h, trunkM, px, 0.5, -0.3, 5)); g.add(ico(0.75 + lv * 0.08, lam("#2e9a4a"), px, 0.5 + h + 0.4, -0.3)); g.add(ico(0.4, lam("#5ad27a"), px - 0.25, 0.5 + h + 0.7, -0.1)); }
      g.add(ico(0.16, lam("#ff6aa0"), -0.6, 0.6, 1.1)); g.add(ico(0.16, lam("#ffd23f"), 0.8, 0.6, 1.3));
      const gm = new THREE.MeshLambertMaterial({ color: "#dcffff", transparent: true, opacity: 0.22, flatShading: true, depthWrite: false }); const d = mesh(new THREE.SphereGeometry(R, 10, 5, 0, TAU, 0, Math.PI / 2), gm, 0, 0.4, 0, false); d.renderOrder = 2; g.add(d);
      const t = mesh(new THREE.TorusGeometry(R, 0.06, 3, 12, Math.PI), lam("#e8ffff"), 0, 0.4, 0, false); g.add(t); },
    port(g) { g.add(cyl(4.6, 4.9, 0.4, lam("#5a5a64"), 0, 0, 0, 12)); const top = mesh(new THREE.CircleGeometry(4.3, 12), lam("#ffffff", { map: tex64.h }), 0, 0.42, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
      for (let q = 0; q < 8; q++) { const a = q / 8 * TAU, bl = lam("#5a3a2a", { emissive: "#ff8a4a", emissiveIntensity: 0 }); g.add(ico(0.2, bl, Math.cos(a) * 4.6, 0.55, Math.sin(a) * 4.6)); blink.push([bl, q * 0.7, 5]); }
      g.add(bx(0.8, 6, 0.8, lam("#c8c8d0"), 4.2, 0, -3.6)); g.add(bx(1.4, 0.3, 1.4, orange, 4.2, 6, -3.6)); },
    medbay(g, lv) { g.add(bx(4.4, 2.4, 3.0, lam("#f4f4f8"), 0, 0, 0)); g.add(mesh(new THREE.SphereGeometry(1.2, 8, 4, 0, TAU, 0, Math.PI / 2), lam("#ffffff"), -0.9, 2.4, 0));
      const c = mesh(new THREE.PlaneGeometry(1.1, 1.1), lam("#ffffff", { map: tex64.cross }), 1.1, 1.3, 1.52, false); g.add(c); },
    terra(g, lv) { g.add(bx(4.0, 1.2, 4.0, lam("#7a8a8a"), 0, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.75, 1.1, 12, 8), lam("#c8f0e8"), 0, 7.2, 0));
      const rings = []; for (let q = 0; q < 4; q++) { const t = mesh(new THREE.TorusGeometry(2.0 + q * 0.2, 0.14, 4, 14), glowMat("#5ae0c0"), 0, 4 + q * 2.4, 0, false); t.rotation.x = Math.PI / 2; g.add(t); rings.push(t); } g.userData.rings = rings;
      g.add(ico(0.9, glowMat("#5ae0c0"), 0, 13.6, 0)); g.add(sprite("90,224,192", 7).translateY(13.6)); },
  };
  const blds = PLAN.map(([k, c, rr, stage, lv = 1], i) => { const g = new THREE.Group(); g.position.copy(plot(c, rr)); g.rotation.y = k === "port" ? 0.3 : (hash(i) - 0.5) * 0.25; B[k](g, lv); world.add(g);
    // a deck pad under each plot (the game's grid tile, line 355)
    if (k !== "port" && k !== "terra") { const pd = mesh(new THREE.BoxGeometry(T - 0.6, 0.12, T - 0.6), deckM, g.position.x, 0.0, g.position.z, false); pads.add(pd); g.userData.pad = pd; }
    return { k, g, stage, lv, i, pos: g.position.clone() }; });
  function hash(i) { const x = Math.sin(i * 91.7) * 43758.5453; return x - Math.floor(x); }
  // show(stage, pop): the colony as it stood at that stage; pop(i) -> 0..1 scales one building in (a build puff)
  function show(stage, pop = () => 1) { blds.forEach((b) => { const k = b.stage <= stage ? clamp(pop(b)) : 0; b.g.visible = k > 0.001; if (b.g.userData.pad) b.g.userData.pad.visible = b.g.visible || b.stage <= stage;
    const s = Math.max(0.001, k); b.g.scale.set(s, s, s); }); }
  const byKind = (k) => blds.filter((b) => b.k === k);

  // ---------------------------------------------------------------- the rocket (line 327-332): white, an orange band, a porthole, fins, a flame
  const rocket = new THREE.Group(); world.add(rocket); rocket.visible = false;
  { const prof = [[0, 0], [1.25, 0.2], [1.5, 1.6], [1.55, 4.2], [1.35, 6.6], [0.85, 8.4], [0.2, 9.4], [0, 9.6]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = mesh(new THREE.LatheGeometry(prof, 8), lam("#f4f4fa"), 0, 0.9, 0); rocket.add(body);
    rocket.add(cyl(1.58, 1.58, 0.7, orange, 0, 2.2, 0, 8)); const pw = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 8), lam("#2a4a6a"), 0, 6.0, 1.35); pw.rotation.x = Math.PI / 2; rocket.add(pw);
    const pg = mesh(new THREE.CircleGeometry(0.42, 8), glowMat("#7cf2ff"), 0, 6.0, 1.47, false); rocket.add(pg);
    for (let q = 0; q < 3; q++) { const f = new THREE.Group(); f.rotation.y = q * TAU / 3; rocket.add(f); const fin = mesh(new THREE.BoxGeometry(0.2, 2.6, 1.6), lam("#c8c8d0"), 0, 1.4, 1.8); fin.rotation.x = 0.35; f.add(fin); const fo = mesh(new THREE.BoxGeometry(0.22, 0.7, 0.9), orange, 0, 0.6, 2.35); f.add(fo); }
    rocket.add(cyl(0.9, 1.1, 0.9, dark, 0, 0.0, 0, 8));
    const flame = new THREE.Group(); rocket.add(flame); rocket.userData.flame = flame;
    const fc = mesh(new THREE.ConeGeometry(1.0, 5, 8), new THREE.MeshBasicMaterial({ color: "#ffb030", transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }), 0, -2.5, 0, false); fc.rotation.x = Math.PI; flame.add(fc);
    const fi = mesh(new THREE.ConeGeometry(0.55, 3, 8), new THREE.MeshBasicMaterial({ color: "#fff6c0", toneMapped: false }), 0, -1.5, 0, false); fi.rotation.x = Math.PI; flame.add(fi);
    flame.add(sprite("255,190,90", 9).translateY(-2.2)); }
  // the dust kicked up by a landing, by a build or by the storm: faceted puffs (Points), filled per frame
  const puffT = (() => { const c = canvas(64, 64), g = c.getContext("2d"), P = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * TAU / 8; P.push([32 + Math.cos(a) * 29, 32 + Math.sin(a) * 29]); }
    g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = "#e2d2c6"; g.fill();
    g.beginPath(); g.moveTo(P[4][0], P[4][1]); for (const i of [5, 6, 7, 0]) g.lineTo(P[i][0], P[i][1]); g.lineTo(46, 36); g.lineTo(20, 34); g.closePath(); g.fillStyle = "#ffffff"; g.fill();
    g.fillStyle = "#f2e8e0"; g.beginPath(); g.moveTo(P[3][0], P[3][1]); g.lineTo(P[4][0], P[4][1]); g.lineTo(20, 34); g.closePath(); g.fill();
    const t = ctex(c); t.magFilter = THREE.NearestFilter; return t; })();
  const mkPts = (n, col, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: puffT, alphaTest: 0.5, color: col, sizeAttenuation: true })); p.frustumCulled = false; scene.add(p); let k = 0;
    return { pts: p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v) { if (k >= n) return; geo.attributes.position.setXYZ(k++, v.x, v.y, v.z); }, done() { geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, k); }, size(s) { p.material.size = s; }, color(c) { p.material.color.set(c); } }; };
  const puffs = mkPts(800, "#f4dccb", 2.8);
  // the storm: a wall of dust (big faceted billows) that rolls in, and streaks of blowing dust in the air
  const wall = new THREE.Group(); world.add(wall); const wallM = [lam("#7a3216", { fog: false }), lam("#94401c", { fog: false }), lam("#6a2a12", { fog: false }), lam("#b0562a", { fog: false })];
  for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 520, h = r(), y = h * 110 * (0.6 + 0.4 * Math.cos(x / 260)), s = 14 + r() * 26 + (1 - h) * 12; const b = ico(s, wallM[i % 4], x, y, (r() - 0.5) * 40, 0); b.rotation.set(r() * 3, r() * 3, 0); b.castShadow = false; wall.add(b); }
  wall.visible = false;
  const streakT = (() => { const c = canvas(64, 16), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(4, 6, 56, 4); g.fillRect(14, 5, 30, 6); const t = ctex(c); t.magFilter = THREE.NearestFilter; return t; })();
  const streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 0.12), new THREE.MeshBasicMaterial({ color: "#ffd0a0", map: streakT, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false }), 500);
  streaks.frustumCulled = false; streaks.visible = false; scene.add(streaks); const sd = Array.from({ length: 500 }, () => [r(), r(), r(), 0.6 + r() * 0.8]); const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  // the blowing dust around a point (the camera's view): streaks fly right-to-left across a box in front of the camera
  function blow(cam, t, k) { streaks.visible = k > 0.01; if (!streaks.visible) return; streaks.material.opacity = 0.6 * k;
    const f = new THREE.Vector3(); cam.getWorldDirection(f); const rt = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(); _q.copy(cam.quaternion);
    sd.forEach(([a, b, c, sp], i) => { const d = 3 + c * 40, w = d * 0.9, u = ((a - t * sp * 2.2 / (1 + c)) % 1 + 1) % 1; _p.copy(cam.position).addScaledVector(f, d).addScaledVector(rt, (u - 0.5) * w).add(V(0, (b - 0.5) * d * 1.6, 0)); _s.set(1 + c * 2, 1 + c, 1); _m.compose(_p, _q, _s); streaks.setMatrixAt(i, _m); });
    streaks.instanceMatrix.needsUpdate = true; }

  // ---------------------------------------------------------------- the world's mood: terraforming and storm
  let wk = "";
  function setWorld({ terra = 0, storm = 0, dim = 0 } = {}) {
    const key = `${terra.toFixed(3)}|${storm.toFixed(3)}|${dim.toFixed(2)}`; if (key === wk) return; wk = key;
    const top = C(SKY.mars[0]).lerp(C(SKY.terra[0]), terra).lerp(C(SKY.storm[0]), storm), mid = C(SKY.mars[1]).lerp(C(SKY.terra[1]), terra).lerp(C(SKY.storm[1]), storm), hor = C(SKY.mars[2]).lerp(C(SKY.terra[2]), terra).lerp(C(SKY.storm[2]), storm);
    const pos = skyGeo.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 1400, c = y > 0.35 ? mid.clone().lerp(top, (y - 0.35) / 0.65) : y > 0 ? hor.clone().lerp(mid, y / 0.35) : hor; skyCol.set([c.r, c.g, c.b], i * 3); } skyGeo.attributes.color.needsUpdate = true;
    scene.fog.color.copy(hor); scene.fog.near = lerp(140, 8, storm); scene.fog.far = lerp(700, 120, storm);
    groundM.color.set("#c2552a").lerp(C("#5aa05a"), terra * 0.85); rockM.forEach((m, i) => m.color.set(["#a8462a", "#8a3820", "#c0603a"][i]).lerp(C(["#8a7a5a", "#6a6a4a", "#9a8a62"][i]), terra * 0.7));
    craterM.color.set("#9a4228").lerp(C("#4a8a42"), terra * 0.8); floorM.color.set("#a84a2c").lerp(C("#5aa04a"), terra * 0.8); mesaM.forEach((m, i) => m.color.set(["#b04e2e", "#c86440", "#9a4024"][i]).lerp(C(["#8a7a5a", "#a08a62", "#6a8a4a"][i]), terra * 0.6));
    green.children.forEach((m) => { const s = clamp((terra - m.userData.th * 0.8) / 0.25); m.visible = s > 0.01; m.scale.setScalar(Math.max(0.01, s)); });
    lake.visible = terra > 0.45; lake.scale.setScalar(clamp((terra - 0.45) / 0.35) + 0.001);
    hemi.color.set("#ffe2cc").lerp(C("#d4ecff"), terra).lerp(C("#ffb080"), storm); hemi.groundColor.set("#9a4a2a").lerp(C("#4a8a3a"), terra);
    sun.intensity = lerp(2.5, 0.8, storm) * (1 - dim * 0.4); sun.color.set("#fff0dc").lerp(C("#ffb070"), storm); amb.intensity = lerp(0.45, 0.7, storm);
    sunDisc.visible = storm < 0.6; moons.visible = storm < 0.3 && terra < 0.7;
    lights.forEach((m) => m.color.set("#ffe08a").lerp(C("#5a4020"), dim));
    blds.forEach((b) => { if (b.g.userData.dust) b.g.userData.dust.opacity = clamp(storm * 1.5) * (b.g.userData.clean != null ? 1 - b.g.userData.clean : 1); });
  }
  // animate the little machines (fans, gears, dishes, bobs, blinking lights, terraformer rings)
  function tick(t, { power = 1 } = {}) {
    blds.forEach((b) => { const u = b.g.userData; if (u.fan) u.fan.rotation.z = -t * 9 * power; if (u.gear) u.gear.rotation.z = t * u.gear.userData.speed * power; if (u.dish) u.dish.rotation.y = Math.sin(t * 0.8) * 0.9;
      if (u.bob) u.bob.position.y = 2.0 + Math.sin(t * 4 + b.i) * 0.5 * power; if (u.panel) u.panel.rotation.z = Math.sin(t * 0.15 + b.i) * 0.08;
      if (u.rings) u.rings.forEach((rg, q) => { rg.scale.setScalar(1 + 0.12 * Math.sin(t * 2 + q * 2)); }); });
    blink.forEach(([m, ph, sp]) => (m.emissiveIntensity = Math.sin(t * sp + ph) > 0.3 ? 1.4 * power : 0));
  }
  // solar panel dust and wiper: clean 0..1 (0 = caked), wipe angle phase
  // (call after setWorld: storm sets how much dust there is, clean takes it off)
  function wipe(b, clean, ang, on = true, storm = 1) { const u = b.g.userData; if (!u.wiper) return; u.clean = clean; u.wiper.visible = on; u.arm.rotation.y = ang; if (u.dust) u.dust.opacity = clamp(storm * 1.5) * (1 - clean); }
  // every frame starts from a clean slate: wipers off, no rocket, no wall, no puffs
  function reset() { wk = ""; blds.forEach((b) => { const u = b.g.userData; u.clean = null; if (u.wiper) u.wiper.visible = false; }); rocket.visible = false; wall.visible = false; streaks.visible = false; puffs.clear(); puffs.done(); puffs.size(2.8); puffs.color("#f4dccb"); }

  function focus(p, rad = 40) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 200); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0)); setWorld({});
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.3, radius: 0.5, threshold: 0.93 }, post: {}, sunDir };
  return { ...set, set, reset, sun, hemi, amb, focus, world, setWorld, tick, show, blds, byKind, rocket, puffs, wall, blow, wipe, plot, lake, groundM };
}
