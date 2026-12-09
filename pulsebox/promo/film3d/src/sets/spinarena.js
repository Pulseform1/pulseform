// SPIN ARENA: the world of "Match Point". The Spin Rally Open (spin-rally.js draws its arena with a "SPIN RALLY OPEN"
// banner running along the stands): a bright indoor table-tennis hall, cel-shaded (celshade.js). A coral court inside
// low navy barriers printed with the game's banner, the blue table with its white lines (the game's #1f5ac8 top), the
// net, a ring of packed stands (round little people, merged, in two halves that can bounce when the crowd cheers), a
// centre-hung scoreboard cube showing the score like the game's (YOU / rival name, the score, the server dot, MATCH n/5 ·
// FIRST TO 7), the cup on a podium at the end of the hall, an umpire's chair, hanging banners and a ring of lights.
// The ball (with its spin-coloured trail: orange for topspin, blue for backspin, white for none, as the game draws it)
// and the trail are shared objects the film moves every frame. Units are metres; the table's long axis is x (the
// player at -x, the rival at +x, like the game's side view), the top of the table is y = TOP.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvas, ctex, V, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const TOP = 0.46, TLEN = 2.0, TWID = 1.12, NETH = 0.12, BALLR = 0.03;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
const colorGeo = (geo, hex) => { const c = new THREE.Color(hex), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo; };

function hallSky() {
  // the hall around and above the stands: a deep blue roof with rows of lights, warm glowing walls lower down
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#151d52"); gr.addColorStop(0.55, "#2b3a8c"); gr.addColorStop(0.85, "#5a4cb0"); gr.addColorStop(1, "#ff8a6a"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#ff9a6a"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  // roof trusses and light rows
  g.strokeStyle = "rgba(10,14,40,.55)"; g.lineWidth = 10; for (let k = 0; k < 6; k++) { const y = Hd * (0.06 + k * 0.055); g.beginPath(); g.moveTo(0, y); g.lineTo(Wd, y); g.stroke(); }
  for (let k = 0; k < 5; k++) { const y = Hd * (0.09 + k * 0.07); for (let x = 20; x < Wd; x += 64) { const gl = g.createRadialGradient(x, y, 0, x, y, 26); gl.addColorStop(0, "rgba(255,250,225,.95)"); gl.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gl; g.fillRect(x - 26, y - 26, 52, 52); } }
  // banner stripes round the wall
  const BC = ["#ff7a2e", "#3dd6ff", "#ffd23f", "#ff4a8a", "#5fe08a", "#c47cff"];
  for (let i = 0; i < 24; i++) { const x = i * Wd / 24; g.fillStyle = BC[i % BC.length]; g.fillRect(x + 8, Hd * 0.4, Wd / 24 - 16, Hd * 0.085); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }
const bannerTex = () => signTex((g, w, h) => { g.fillStyle = "#1d2a5c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff7a2e"; g.fillRect(0, h * 0.86, w, h * 0.14);
  g.font = `400 ${h * 0.46}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("SPIN RALLY OPEN", w / 2, h * 0.44); }, 1024, 200);

export function createSpinArena() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 400);
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 120; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdfe8ff, 0xc86a50, 0.75), amb = new THREE.AmbientLight(0xfff0f4, 0.5); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0x8a6ab8, 40, 140);
  scene.background = hallSky();
  const sunDir = V(0.35, 1, 0.55).normalize();
  const world = new THREE.Group(); scene.add(world);

  // ---- floors: the coral court inside the barriers, a deep blue hall floor outside
  { const f = mesh(new THREE.PlaneGeometry(80, 80), std("#3550b0", 0.9), 0, 0, 0, false); f.rotation.x = -Math.PI / 2; f.userData.noInk = true; world.add(f);
    const c = mesh(new THREE.PlaneGeometry(11.6, 6.6), std("#e0583e", 0.85), 0, 0.004, 0, false); c.rotation.x = -Math.PI / 2; c.userData.noInk = true; world.add(c);
    // a faint lighter square under the table
    const c2 = mesh(new THREE.PlaneGeometry(7.6, 4.4), std("#ea6a4c", 0.85), 0, 0.006, 0, false); c2.rotation.x = -Math.PI / 2; c2.userData.noInk = true; world.add(c2); }
  // ---- the barriers: low navy panels round the court with the game's banner
  { const bt = bannerTex(), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7 }), back = std("#1d2a5c", 0.7), foot = std("#141c40", 0.8);
    const panel = (x, z, ry, w = 1.9) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = ry; world.add(p);
      p.add(bx(w, 0.5, 0.05, back, 0, 0.27, 0)); const f = mesh(new THREE.PlaneGeometry(w - 0.04, 0.46), bm, 0, 0.27, 0.027, false); f.userData.noInk = true; p.add(f);
      const f2 = f.clone(); f2.rotation.y = Math.PI; f2.position.z = -0.027; p.add(f2);
      for (const sd of [-1, 1]) p.add(bx(0.05, 0.06, 0.4, foot, sd * (w / 2 - 0.1), 0.03, -0.12)); };
    for (let i = 0; i < 6; i++) { const x = -5.7 + 0.95 + i * 1.9; panel(x, -3.3, 0); panel(x, 3.3, Math.PI); }
    for (let i = 0; i < 3; i++) { const z = -3.3 + 0.95 + i * 2.2; panel(-5.8, z, Math.PI / 2, 2.1); panel(5.8, z, -Math.PI / 2, 2.1); } }

  // ---- the table: blue top with white edge lines and the centre line, dark legs, the net with its white tape and posts
  const table = new THREE.Group(); world.add(table);
  { const top = std("#1f5ac8", 0.45), white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), leg = std("#1a2238", 0.6);
    table.add(rbx(TLEN, 0.045, TWID, 0.012, top, 0, TOP - 0.0225, 0));
    const ln = (w, d, x, z) => { const m = mesh(new THREE.PlaneGeometry(w, d), white, x, TOP + 0.0015, z, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; table.add(m); };
    ln(TLEN, 0.025, 0, TWID / 2 - 0.0125); ln(TLEN, 0.025, 0, -TWID / 2 + 0.0125); ln(0.025, TWID, TLEN / 2 - 0.0125, 0); ln(0.025, TWID, -TLEN / 2 + 0.0125, 0); ln(TLEN, 0.008, 0, 0);
    table.add(bx(TLEN - 0.02, 0.03, 0.02, std("#174aa8", 0.5), 0, TOP - 0.06, TWID / 2 - 0.02)); table.add(bx(TLEN - 0.02, 0.03, 0.02, std("#174aa8", 0.5), 0, TOP - 0.06, -TWID / 2 + 0.02));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) table.add(bx(0.06, TOP - 0.05, 0.06, leg, sx * (TLEN / 2 - 0.22), (TOP - 0.05) / 2, sz * (TWID / 2 - 0.14)));
    for (const sx of [-1, 1]) table.add(bx(0.05, 0.05, TWID - 0.3, leg, sx * (TLEN / 2 - 0.22), 0.12, 0));
    table.add(bx(TLEN - 0.5, 0.05, 0.05, leg, 0, 0.12, 0));
    // the net: a see-through mesh (a fine grid on a canvas), the white tape along the top, two posts
    const nc = canvas(256, 64), ng = nc.getContext("2d"); ng.clearRect(0, 0, 256, 64); ng.strokeStyle = "rgba(20,24,40,.85)"; ng.lineWidth = 2; for (let x = 0; x <= 256; x += 8) { ng.beginPath(); ng.moveTo(x, 0); ng.lineTo(x, 64); ng.stroke(); } for (let y = 0; y <= 64; y += 8) { ng.beginPath(); ng.moveTo(0, y); ng.lineTo(256, y); ng.stroke(); }
    const nt = ctex(nc); nt.wrapS = THREE.RepeatWrapping; nt.repeat.set(4, 1);
    const net = mesh(new THREE.PlaneGeometry(TWID + 0.12, NETH - 0.012), new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0, TOP + (NETH - 0.012) / 2, 0, false); net.rotation.y = Math.PI / 2; net.userData.noInk = true; table.add(net);
    const tape = bx(0.012, 0.016, TWID + 0.12, std("#ffffff", 0.5), 0, TOP + NETH - 0.008, 0); table.add(tape);
    for (const sz of [-1, 1]) table.add(bx(0.03, NETH + 0.02, 0.03, std("#1a2238", 0.5), 0, TOP + NETH / 2 - 0.01, sz * (TWID / 2 + 0.07)));
    table.userData = { net, tape }; }

  // ---- the stands: a ring of tiered seats round the hall, packed with little round people (two halves that can bounce)
  const crowd = [];
  { const r = rng(17), cols = ["#ff4d6d", "#3ec5ff", "#ffd23f", "#2fd06a", "#a05aff", "#ff8a2a", "#ffffff", "#2a5a9a", "#ff7a2e", "#5fe08a"];
    const skins = ["#f6dcc4", "#e8b48a", "#c8865a", "#f4d0b0", "#e0b088"];
    const B = [[], []], Hh = [[], []], steps = [];
    // a stand along one side: (nx, nz) points away from the court, u runs along it
    const side = (cx, cz, nx, nz, len) => { const rows = 7, tx = -nz, tz = nx, ry = Math.atan2(-tz, tx);
      const at = (u, back, h) => V(cx + tx * u + nx * back, h, cz + tz * u + nz * back);
      for (let rr = 0; rr < rows; rr++) { const h = 0.25 + rr * 0.42, d = 0.95; const g = new THREE.BoxGeometry(len, h, d); g.rotateY(ry); const p = at(0, rr * d + d / 2, h / 2); g.translate(p.x, p.y, p.z); steps.push(colorGeo(g, rr % 2 ? "#d8dcea" : "#c2c8dc"));
        const sg = new THREE.BoxGeometry(len - 0.2, 0.16, 0.36); sg.rotateY(ry); const sp = at(0, rr * d + 0.7, h + 0.08); sg.translate(sp.x, sp.y, sp.z); steps.push(colorGeo(sg, ["#ff4d6d", "#ffd23f", "#3ec5ff", "#2fd06a"][rr % 4]));
        const n = Math.floor(len / 0.62); for (let k = 0; k < n; k++) { if (r() < 0.06) continue; const u = -len / 2 + 0.31 + k * 0.62 + (r() - 0.5) * 0.12, q = at(u, rr * d + 0.45, h), half = (k + rr) % 2;
          const b = new THREE.CapsuleGeometry(0.2, 0.26, 3, 8); b.translate(q.x, q.y + 0.36, q.z); B[half].push(colorGeo(b, cols[Math.floor(r() * cols.length)]));
          const hd = new THREE.SphereGeometry(0.17, 10, 8); hd.translate(q.x, q.y + 0.8, q.z); Hh[half].push(colorGeo(hd, skins[Math.floor(r() * skins.length)])); } } };
    side(0, -4.2, 0, -1, 14); side(0, 4.2, 0, 1, 14); side(-7.4, 0, -1, 0, 9); side(7.4, 0, 1, 0, 9);
    world.add(mesh(mergeGeometries(steps), std(0xffffff, 0.8, { vertexColors: true })));
    for (const h of [0, 1]) { const grp = new THREE.Group(); grp.add(mesh(mergeGeometries(B[h]), std(0xffffff, 0.7, { vertexColors: true }))); grp.add(mesh(mergeGeometries(Hh[h]), std(0xffffff, 0.7, { vertexColors: true }))); world.add(grp); crowd.push(grp); } }
  // the crowd cheering: k 0..1
  const cheer = (t, k = 0) => crowd.forEach((g, i) => (g.position.y = k * Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.12));

  // ---- the centre-hung scoreboard: four screens showing the score like the game's board
  const boardTex = signTex(() => {}, 1024, 640);
  const board = new THREE.Group(); board.position.set(0, 7.2, 0); world.add(board);
  { const frame = std("#20202a", 0.6); board.add(bx(4.2, 2.8, 4.2, frame, 0, 0, 0)); board.add(bx(4.4, 0.25, 4.4, std("#ff7a2e", 0.5), 0, 1.5, 0)); board.add(bx(4.4, 0.25, 4.4, std("#3dd6ff", 0.5), 0, -1.5, 0));
    const sm = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), sm); const a = k * Math.PI / 2; f.position.set(Math.sin(a) * 2.11, 0, Math.cos(a) * 2.11); f.rotation.y = a; f.userData.noInk = true; board.add(f); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 8, 4), std("#30303a"), sx * 1.6, 5.4, sz * 1.6, false)); }
  let boardKey = "";
  // o: { a, b, names: [left, right], cols, server (0 | 1 | -1), sub, flash (a banner word over the score), match: n }
  board.userData.set = (o) => { const key = JSON.stringify(o); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1024, h = 640;
    g.fillStyle = "#0c1426"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff7a2e"; g.fillRect(0, 0, w, 14); g.fillStyle = "#3dd6ff"; g.fillRect(0, h - 14, w, 14);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 46px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "rgba(255,255,255,.6)"; g.fillText(o.sub ?? `MATCH ${o.match ?? 5}/5 · FIRST TO 7`, w / 2, 70);
    const [n0, n1] = o.names || ["RUBY", "KENJI"], [c0, c1] = o.cols || ["#ffffff", "#ff4a5a"];
    g.font = "400 84px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = c0; g.fillText(n0, w * 0.25, 180); g.fillStyle = c1; g.fillText(n1, w * 0.75, 180);
    g.font = "400 260px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffffff"; g.fillText(`${o.a ?? 0}`, w * 0.25, 410); g.fillText(`${o.b ?? 0}`, w * 0.75, 410); g.font = "400 160px Bungee, sans-serif"; g.fillText("-", w / 2, 400);
    if (o.server === 0 || o.server === 1) { g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(o.server ? w * 0.75 + 190 : w * 0.25 - 190, 410, 26, 0, TAU); g.fill(); }
    if (o.flash) { g.fillStyle = "rgba(255,122,46,.94)"; g.fillRect(0, h / 2 - 90, w, 180); g.font = "400 120px Bungee, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(o.flash, w / 2, h / 2 + 4); }
    boardTex.needsUpdate = true; };
  board.userData.set({ a: 0, b: 0, server: 0 });

  // ---- the cup on its podium at the end of the hall (behind the rival's end), and a spot of light on it
  const cup = new THREE.Group(); cup.position.set(4.6, 0, 0); world.add(cup);
  { const gold = std("#ffcc33", 0.25, { metalness: 0.6, emissive: new THREE.Color("#5a3a00"), emissiveIntensity: 0.4 });
    cup.add(rbx(0.9, 0.5, 0.9, 0.04, std("#ffffff", 0.6), 0, 0.25, 0)); cup.add(rbx(0.7, 0.3, 0.7, 0.04, std("#1d2a5c", 0.6), 0, 0.65, 0));
    const prof = [[0, 0], [0.2, 0], [0.2, 0.05], [0.08, 0.1], [0.05, 0.3], [0.08, 0.36], [0.24, 0.46], [0.3, 0.7], [0.31, 0.78], [0.28, 0.8], [0.26, 0.72], [0.2, 0.5], [0, 0.46]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = mesh(new THREE.LatheGeometry(prof, 40), gold, 0, 0.8, 0); cup.add(body);
    for (const sd of [-1, 1]) { const hnd = mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 20, Math.PI * 1.2), gold, sd * 0.3, 1.38, 0); hnd.rotation.z = sd > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; cup.add(hnd); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,220,120"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.6 })); gl.scale.setScalar(1.8); gl.position.y = 1.3; cup.add(gl); }
  // the cup can be lifted out: a second one for a character to hold (the film moves it)
  const cupHeld = cup.children[2].clone(); { const g = new THREE.Group(); g.add(cupHeld); cupHeld.position.set(0, 0, 0); for (const c of cup.children) if (c.geometry && c.geometry.type === "TorusGeometry") { const h = c.clone(); h.position.y -= 0.8; g.add(h); } g.visible = false; world.add(g); cup.userData.held = g; }

  const ump = new THREE.Group();

  // ---- banners hanging from the roof, a ring of lights
  { const BC = ["#ff7a2e", "#3dd6ff", "#ffd23f", "#ff4a8a", "#5fe08a", "#c47cff"]; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26, R = 9.5;
      const b = mesh(new THREE.PlaneGeometry(1.1, 2.6), std(BC[i % 6], 0.7, { side: THREE.DoubleSide }), Math.cos(a) * R * 1.3, 7.6, Math.sin(a) * R * 0.8, false); b.lookAt(0, 7.6, 0); b.userData.noInk = true; world.add(b); }
    const lm = new THREE.MeshBasicMaterial({ color: "#fff6dc", toneMapped: false }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; const l = mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.3, 14), std("#2a2a34", 0.5), Math.cos(a) * 6.5, 10.5, Math.sin(a) * 4.5, false); world.add(l);
      const d = mesh(new THREE.CircleGeometry(0.26, 14), lm, Math.cos(a) * 6.5, 10.34, Math.sin(a) * 4.5, false); d.rotation.x = Math.PI / 2; d.userData.noInk = true; world.add(d); } }

  // ---- the ball and its trail (orange = topspin, blue = backspin, white = none, as spin-rally.js colours it)
  const ball = mesh(new THREE.SphereGeometry(BALLR, 20, 14), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35, emissive: new THREE.Color("#ffe8d0"), emissiveIntensity: 0.35 }), 0, TOP + 0.3, 0); ball.castShadow = true; scene.add(ball);
  const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 })); ballGlow.scale.setScalar(0.18); ball.add(ballGlow);
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, mat, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const trail = pool(3000, new THREE.PointsMaterial({ size: 0.06, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
  const sparks = pool(2000, new THREE.PointsMaterial({ size: 0.05, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
  // a second paddle as a 3D thing (one that gets dropped): the rubber, the black back, the handle
  const paddle = new THREE.Group(); { const rub = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 28), std("#ff4a5a", 0.6), 0, 0.17, 0); rub.rotation.x = Math.PI / 2; rub.scale.set(0.92, 1, 1); rub.position.z = 0.004;
    const bk = mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.01, 28), std("#1a1a1a", 0.6), 0, 0.17, -0.004); bk.rotation.x = Math.PI / 2; bk.scale.set(0.92, 1, 1);
    paddle.add(rub, bk, mesh(new THREE.BoxGeometry(0.035, 0.12, 0.03), std("#c89a5a", 0.7), 0, 0.03, 0)); paddle.visible = false; scene.add(paddle); }

  function focus(p, rad = 6) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 40); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, table, board, cup, ump, ball, ballGlow, trail, sparks, paddle, cheer, crowd };
}
