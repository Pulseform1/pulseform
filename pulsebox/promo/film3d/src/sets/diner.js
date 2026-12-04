// GUS'S DINER: a little 1950s-style diner for "The Score Nobody Could Beat". A checkered floor, a long counter with
// red stools, vinyl booths by the windows, pendant lamps, a jukebox, a kitchen pass, a wall clock and a calendar,
// and in the back corner the old NEON SERPENT arcade cabinet (its screen is a live canvas: the snake game, game
// over, a new high score, the old champion). Moods: a sunny day, a warm night, a storm (rain on the windows,
// lightning) and a power cut (only lightning, flashlights and, later, the cabinet). Also here: rain and a lightning
// bolt for the street outside, and Gus's old pickup truck with a long cable.
import * as THREE from "three";
import { pbr, hdri, canvas, ctex, V, clamp, lerp } from "./kit.js";
import { worldUV, signTex } from "./town.js";

const TAU = Math.PI * 2;
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const chrome = () => std(0xdfe4ea, 0.18, { metalness: 1 });
const fmt = (n) => Math.round(n).toLocaleString("en-US");

// ------------------------------------------------------------------ the NEON SERPENT screen
// a snake that hunts apples on a grid; deterministic, so any time can be drawn
const GW = 15, GH = 20;
const route = (() => {
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const pts = [[4, 8]], apples = []; let ap = [11, 5], dir = [1, 0];
  for (let i = 0; i < 6000; i++) {
    const [x, y] = pts[pts.length - 1];
    if (x === ap[0] && y === ap[1]) { apples.push(i); ap = [1 + Math.floor(rnd() * (GW - 2)), 1 + Math.floor(rnd() * (GH - 2))]; }
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => !(d[0] === -dir[0] && d[1] === -dir[1])).filter((d) => x + d[0] >= 0 && x + d[0] < GW && y + d[1] >= 0 && y + d[1] < GH);
    opts.sort((a, b) => (Math.abs(x + a[0] - ap[0]) + Math.abs(y + a[1] - ap[1])) - (Math.abs(x + b[0] - ap[0]) + Math.abs(y + b[1] - ap[1])) + (rnd() - 0.5) * 0.6);
    dir = opts[0]; pts.push([x + dir[0], y + dir[1], ap.slice()]);
  }
  return { pts, apples };
})();

export function drawSerpent(g, W, H, o = {}) {
  const { mode = "game", t = 0, score = 0, hi = 999990, hiName = "???", flicker = 0, k = 0 } = o;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0;
  g.fillStyle = "#06061a"; g.fillRect(0, 0, W, H);
  if (mode === "off") { g.fillStyle = "#0a0b10"; g.fillRect(0, 0, W, H); return; }
  if (mode === "collapse") { g.fillStyle = "#0a0b10"; g.fillRect(0, 0, W, H); const a = clamp(1 - k * 1.6), b = clamp(1 - (k - 0.5) * 2.5);
    g.shadowColor = "#cfe8ff"; g.shadowBlur = 30; g.fillStyle = "#ffffff"; if (k < 0.6) g.fillRect(W / 2 - (W / 2) * a, H / 2 - 3 - (1 - clamp(k * 5)) * H * 0.4, W * a, 6 + (1 - clamp(k * 5)) * H * 0.8); else if (b > 0) { g.beginPath(); g.arc(W / 2, H / 2, 10 * b, 0, TAU); g.fill(); } g.shadowBlur = 0; return; }
  const mono = "700 %px 'Chakra Petch', monospace", F = (px) => mono.replace("%", px);
  const glowText = (txt, x, y, px, col, blur = 18, align = "center") => { g.font = F(px); g.textAlign = align; g.textBaseline = "middle"; g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; g.fillText(txt, x, y); g.shadowBlur = 0; };
  // faint grid
  g.strokeStyle = "rgba(80,60,200,.18)"; g.lineWidth = 1;
  for (let x = 0; x <= W; x += W / GW) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x, H); g.stroke(); }
  for (let y = 70; y <= H; y += (H - 70) / GH) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const cw = W / GW, ch = (H - 70) / GH, cell = (x, y) => [x * cw + cw / 2, 70 + y * ch + ch / 2];
  if (mode === "game" || mode === "over") {
    const step = Math.floor(t * 11) % (route.pts.length - 60) + 40, eaten = route.apples.filter((a) => a <= step).length, len = 6 + Math.min(eaten * 2, 60);
    const ap = route.pts[step][2] || [10, 8];
    const [ax, ay] = cell(ap[0], ap[1]); g.shadowColor = "#ff3df0"; g.shadowBlur = 22; g.fillStyle = "#ff4fb8"; g.beginPath(); g.arc(ax, ay, cw * 0.34, 0, TAU); g.fill(); g.shadowBlur = 0;
    g.shadowColor = "#3dff7a"; g.shadowBlur = 20;
    for (let i = Math.max(0, step - len); i <= step; i++) { const [x, y] = cell(route.pts[i][0], route.pts[i][1]), f = (i - (step - len)) / len; g.fillStyle = i === step ? "#eaffd0" : `rgb(${60 + f * 80},${200 + f * 55},${110 + f * 30})`; g.fillRect(x - cw * 0.42, y - ch * 0.42, cw * 0.84, ch * 0.84); }
    g.shadowBlur = 0;
    // score bar
    g.fillStyle = "rgba(10,8,30,.9)"; g.fillRect(0, 0, W, 66); g.fillStyle = "#3df0ff"; g.fillRect(0, 64, W, 3);
    glowText(fmt(score), 14, 34, 28, "#ffffff", 8, "left");
    glowText("HI " + fmt(hi), W - 14, 34, 24, score > hi ? "#3dff7a" : "#ffe27a", 10, "right");
    if (mode === "over") { g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, W, H); if (Math.floor(t * 3) % 2 === 0 || k < 1) glowText("GAME", W / 2, H / 2 - 40, 84, "#ff3d5a", 30), glowText("OVER", W / 2, H / 2 + 50, 84, "#ff3d5a", 30); }
  }
  if (mode === "attract" || mode === "table") {
    glowText("NEON", W / 2, 80, 72, "#3dff7a", 26); glowText("SERPENT", W / 2, 150, 66, "#ff4fb8", 26);
    glowText("HIGH SCORES", W / 2, 240, 30, "#3df0ff", 10);
    const rows = o.rows || [[hiName, hi], ["AAA", 412300], ["JOE", 380150], ["BOB", 297600], ["MAY", 201450]];
    rows.forEach(([n, s], i) => { const y = 310 + i * 56, col = i === 0 ? "#ffe27a" : "#cfd8ff", hot = o.hot === i;
      if (hot && Math.floor(t * 4) % 2) return;
      glowText(`${i + 1}`, 22, y, 30, col, 6, "left"); glowText(n, 60, y, 30, hot ? "#3dff7a" : col, 8, "left"); glowText(fmt(s), W - 20, y, 30, hot ? "#3dff7a" : col, 8, "right"); });
    if (mode === "attract" && Math.floor(t * 2) % 2) glowText("INSERT COIN", W / 2, H - 40, 30, "#ffffff", 8);
  }
  if (mode === "newhigh") {
    const c = ["#3dff7a", "#ff4fb8", "#3df0ff", "#ffe27a"][Math.floor(t * 8) % 4];
    for (let i = 0; i < 60; i++) { const a = i * 2.39 + t * 0.6, r = ((t * 220 + i * 37) % 420); g.fillStyle = ["#3dff7a", "#ff4fb8", "#3df0ff", "#ffe27a"][i % 4]; g.fillRect(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.8, 8, 8); }
    glowText("NEW", W / 2, H / 2 - 170, 84, c, 30); glowText("HIGH", W / 2, H / 2 - 80, 84, c, 30); glowText("SCORE!", W / 2, H / 2 + 10, 84, c, 30);
    glowText(fmt(score), W / 2, H / 2 + 120, 62, "#ffffff", 20);
  }
  if (mode === "champ") {   // whose record was just broken
    glowText("RECORD", W / 2, 70, 54, "#3dff7a", 20); glowText("BROKEN!", W / 2, 130, 54, "#3dff7a", 20);
    glowText("OLD CHAMPION:", W / 2, 230, 34, "#cfd8ff", 8);
    const r = clamp(k * 1.4); g.save(); g.globalAlpha = r; g.translate(W / 2, 340); g.scale(1 + (1 - r) * 0.6, 1 + (1 - r) * 0.6); glowText("GUS", 0, 0, 140, "#ffe27a", 40); g.restore();
    glowText("999,990", W / 2, 460, 44, "#ffffff", 10); glowText("UNBEATEN", W / 2, 530, 34, "#ff4fb8", 12); glowText("SINCE 1985", W / 2, 580, 34, "#ff4fb8", 12);
  }
  if (mode === "boot") {
    const lines = ["NEON SERPENT", "v1.2  (C) 1985", "", "MEMORY ..... OK", "POWER ...... OK", "", "READY", "", "PLAYER 1"];
    lines.slice(0, Math.floor(t * 9)).forEach((l, i) => glowText(l, 28, 70 + i * 52, 28, "#3dff7a", 10, "left"));
  }
  // scanlines + a little flicker
  g.fillStyle = "rgba(0,0,0,.22)"; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
  if (flicker) { g.fillStyle = `rgba(255,255,255,${flicker})`; g.fillRect(0, 0, W, H); }
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ the cabinet
function cabinet() {
  const grp = new THREE.Group();
  // side profile (forward = +z), extruded across x
  const prof = [[-0.36, 0], [0.32, 0], [0.32, 0.84], [0.44, 0.94], [0.42, 0.99], [0.15, 1.03], [0.12, 1.06], [-0.02, 1.74], [0.09, 1.76], [0.09, 2.02], [-0.36, 2.02]];
  const shp = new THREE.Shape(); prof.forEach(([z, y], i) => (i ? shp.lineTo(-z, y) : shp.moveTo(-z, y)));
  const geo = new THREE.ExtrudeGeometry(shp, { depth: 0.74, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); geo.rotateY(Math.PI / 2); geo.translate(-0.37, 0, 0);
  // side art: purple with a neon snake swoosh
  const c = canvas(512, 1024), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#3a1670"); gr.addColorStop(1, "#160a36"); g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  g.lineCap = "round"; g.shadowColor = "#3dff7a"; g.shadowBlur = 30; g.strokeStyle = "#3dff7a"; g.lineWidth = 40; g.beginPath(); g.moveTo(80, 980); g.bezierCurveTo(500, 820, 0, 620, 300, 420); g.bezierCurveTo(480, 300, 200, 200, 360, 120); g.stroke();
  g.fillStyle = "#3dff7a"; g.beginPath(); g.arc(360, 120, 40, 0, TAU); g.fill(); g.shadowBlur = 0; g.fillStyle = "#160a36"; g.beginPath(); g.arc(372, 108, 9, 0, TAU); g.fill();
  g.strokeStyle = "#ff4fb8"; g.lineWidth = 10; g.shadowColor = "#ff4fb8"; g.shadowBlur = 20; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 700 + i * 34); g.lineTo(512, 560 + i * 34); g.stroke(); }
  const sideT = ctex(c); sideT.wrapS = sideT.wrapT = THREE.ClampToEdgeWrapping; sideT.repeat.set(1 / 0.9, 1 / 2.04); sideT.offset.set(0.46 / 0.9, 0.01);
  const sideM = new THREE.MeshStandardMaterial({ map: sideT, roughness: 0.45 }), edgeM = std(0x1a1030, 0.5);
  const body = mesh(geo, [sideM, edgeM]); grp.add(body);
  // screen bezel + screen (tilted back)
  const tilt = Math.atan2(0.14, 0.68), scrC = canvas(480, 640), scrT = ctex(scrC);
  const bez = mesh(new THREE.PlaneGeometry(0.62, 0.7), std(0x050508, 0.3), 0, 1.4, 0.085, false); bez.rotation.x = -tilt; grp.add(bez);
  const scrM = new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false }), screen = mesh(new THREE.PlaneGeometry(0.48, 0.64), scrM, 0, 1.4, 0.09, false); screen.rotation.x = -tilt; grp.add(screen);
  // marquee
  const mc = canvas(1024, 320), mg = mc.getContext("2d"); mg.fillStyle = "#0c0620"; mg.fillRect(0, 0, 1024, 320);
  mg.font = "900 150px 'Luckiest Guy', sans-serif"; mg.textAlign = "center"; mg.textBaseline = "middle"; mg.lineJoin = "round"; mg.shadowBlur = 40;
  mg.shadowColor = "#3dff7a"; mg.fillStyle = "#3dff7a"; mg.fillText("NEON", 512, 105); mg.shadowColor = "#ff4fb8"; mg.fillStyle = "#ff4fb8"; mg.fillText("SERPENT", 512, 235);
  const marqM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ctex(mc), emissiveIntensity: 1.4 }), marq = mesh(new THREE.PlaneGeometry(0.74, 0.25), marqM, 0, 1.89, 0.095, false); grp.add(marq);
  // control panel: joystick + buttons
  const panelY = 1.0, red = std(0xe8303a, 0.3), blk = std(0x111111, 0.4);
  const stick = new THREE.Group(); stick.position.set(-0.16, panelY, 0.3); grp.add(stick);
  stick.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), blk, 0, 0.06, 0)); stick.add(mesh(new THREE.SphereGeometry(0.035, 14, 10), red, 0, 0.13, 0));
  const btns = []; [[0.04, 0.32, 0xffd23d], [0.13, 0.31, 0x3df0ff], [0.22, 0.3, 0xff4fb8]].forEach(([x, z, col]) => { const b = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 16), std(col, 0.3, { emissive: col, emissiveIntensity: 0.25 }), x, panelY + 0.012, z); grp.add(b); btns.push(b); });
  // coin door
  const coin = mesh(new THREE.PlaneGeometry(0.3, 0.3), std(0x18181e, 0.4, { metalness: 0.6 }), 0, 0.55, 0.325, false); grp.add(coin);
  const slotM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a2a, emissiveIntensity: 2 });
  for (const s of [-1, 1]) grp.add(mesh(new THREE.PlaneGeometry(0.04, 0.07), slotM, s * 0.06, 0.6, 0.327, false));
  const cc = canvas(256, 64), cg = cc.getContext("2d"); cg.fillStyle = "#ffe27a"; cg.font = "900 40px Nunito, sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle"; cg.fillText("25¢", 128, 34);
  grp.add(mesh(new THREE.PlaneGeometry(0.12, 0.03), new THREE.MeshBasicMaterial({ map: ctex(cc), transparent: true }), 0, 0.5, 0.327, false));
  const draw = (o) => { drawSerpent(scrC.getContext("2d"), 480, 640, o); scrT.needsUpdate = true; };
  return { grp, screen, scrM, scrC, scrT, marqM, slotM, stick, btns, draw, tilt };
}

// ------------------------------------------------------------------ outside: rain, a lightning bolt, Gus's truck
export function makeRain(scene, { n = 4000, size = [30, 14, 30], color = 0xb8c8ff, len = 0.45, opacity = 0.5 } = {}) {
  const pos = new Float32Array(n * 6), geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const seeds = Array.from({ length: n }, (_, i) => [Math.random(), Math.random(), Math.random(), 0.8 + Math.random() * 0.4]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), lines = new THREE.LineSegments(geo, mat); lines.frustumCulled = false; scene.add(lines);
  return { lines, mat, update(t, c, { k = 1, wind = 0.12 } = {}) {
    lines.visible = k > 0.01; mat.opacity = opacity * k;
    seeds.forEach(([a, b, d, v], i) => { const x = c.x + (a - 0.5) * size[0], z = c.z + (d - 0.5) * size[2], y = c.y + size[1] * (1 - (((b - t * 0.9 * v) % 1) + 1) % 1) - size[1] * 0.3;
      pos.set([x, y, z, x - wind * len, y - len, z], i * 6); });
    geo.attributes.position.needsUpdate = true; } };
}
export function makeBolt() {
  const c = canvas(256, 1024), g = c.getContext("2d"), seg = (x, y, a, len, w, depth) => {
    let px = x, py = y; g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
    for (let i = 0; i < 14 && py < 1024; i++) { px += Math.sin(a + (Math.sin(i * 7.3 + depth * 3) * 0.9)) * len * 0.5; py += len; g.lineTo(px, py); if (depth < 2 && i % 4 === 2) { g.stroke(); seg(px, py, a + (i % 8 ? 0.9 : -0.9), len * 0.7, w * 0.5, depth + 1); g.lineWidth = w; g.beginPath(); g.moveTo(px, py); } }
    g.stroke(); };
  g.strokeStyle = "#ffffff"; g.shadowColor = "#9ac8ff"; g.shadowBlur = 30; g.lineCap = "round"; g.lineJoin = "round"; seg(128, 0, 0, 70, 10, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 56), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending }));
  return m;
}
export function makePickup() {
  const t = new THREE.Group(), body = std(0x3a8a8a, 0.45, { metalness: 0.2 }), rust = std(0x7a4a2a, 0.9), dark = std(0x1a1a1e, 0.8), glass = std(0x203040, 0.1, { metalness: 0.5 });
  t.add(mesh(new THREE.BoxGeometry(4.2, 0.55, 1.8), body, 0, 0.75, 0));
  t.add(mesh(new THREE.BoxGeometry(1.5, 0.75, 1.7), body, 0.35, 1.38, 0)); t.add(mesh(new THREE.BoxGeometry(0.05, 0.55, 1.5), glass, 1.11, 1.42, 0));
  for (const s of [-1, 1]) t.add(mesh(new THREE.BoxGeometry(1.0, 0.45, 0.04), glass, 0.35, 1.42, s * 0.86));
  // the bed
  for (const s of [-1, 1]) t.add(mesh(new THREE.BoxGeometry(1.9, 0.45, 0.08), body, -1.1, 1.22, s * 0.86)); t.add(mesh(new THREE.BoxGeometry(0.08, 0.45, 1.8), body, -2.06, 1.22, 0));
  t.add(mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), rust, -1.2, 1.2, 0.3));
  // hood, grille, bumper, round headlights
  t.add(mesh(new THREE.BoxGeometry(0.05, 0.4, 1.4), chrome(), 2.12, 0.8, 0)); t.add(mesh(new THREE.BoxGeometry(0.12, 0.14, 1.9), chrome(), 2.15, 0.5, 0));
  const hl = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 0 }), heads = [-1, 1].map((s) => { const h = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 18), hl, 2.13, 0.9, s * 0.62); h.rotation.z = Math.PI / 2; t.add(h); return h; });
  for (const [x, z] of [[-1.3, -0.9], [-1.3, 0.9], [1.35, -0.9], [1.35, 0.9]]) { const w = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 18), dark, x, 0.4, z); w.rotation.x = Math.PI / 2; t.add(w); const hub = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12), chrome(), x, 0.4, z); hub.rotation.x = Math.PI / 2; t.add(hub); }
  for (const s of [-1, 1]) t.add(mesh(new THREE.BoxGeometry(1.0, 0.12, 0.3), body, 1.35, 0.95, s * 0.9));
  // an open hood for the battery (rotates up)
  const hood = new THREE.Group(); hood.position.set(1.1, 1.05, 0); t.add(hood); hood.add(mesh(new THREE.BoxGeometry(1.05, 0.06, 1.55), body, 0.52, 0, 0));
  const battery = mesh(new THREE.BoxGeometry(0.3, 0.22, 0.2), std(0x222226, 0.5), 1.6, 1.08, 0.35); t.add(battery);
  return { group: t, hood, heads, hl, battery };
}
// a cable along a path, drawn out over k
export function makeCable(points, color = 0x111114, r = 0.025) {
  const curve = new THREE.CatmullRomCurve3(points), geo = new THREE.TubeGeometry(curve, 200, r, 6, false), m = mesh(geo, std(color, 0.35));
  const total = geo.index.count;
  return { mesh: m, curve, set(k) { m.visible = k > 0.001; geo.setDrawRange(0, Math.floor(total * clamp(k) / 36) * 36); } };
}

// ------------------------------------------------------------------ the diner
export async function createDiner(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.05, 120);
  const env = await hdri(renderer, scene, "small_workshop_2k.hdr"); env.apply(scene, 0.35, 0, 0);
  const X0 = -6, X1 = 6, Z0 = -4.5, Z1 = 4.5, HH = 3.2;
  // checkered floor
  const fc = canvas(512, 512), fg = fc.getContext("2d"); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { fg.fillStyle = (i + j) % 2 ? "#1d1d24" : "#f2ede2"; fg.fillRect(i * 64, j * 64, 64, 64); }
  for (let i = 0; i < 4000; i++) { fg.fillStyle = `rgba(80,60,40,${Math.random() * 0.06})`; fg.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
  const floorT = ctex(fc); floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set((X1 - X0) / 2.4, (Z1 - Z0) / 2.4);
  scene.add(mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.28, metalness: 0.05 }), 0, 0, 0, false));
  scene.add(mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(Math.PI / 2), std(0xf4efe4, 0.9), 0, HH, 0, false));
  // walls: teal tiles below a chrome rail, cream plaster above
  const tileM = pbr("square_tiled_wall", [1, 1], { color: 0x6ad0c4 });
  for (const t of [tileM.map, tileM.normalMap, tileM.roughnessMap, tileM.aoMap]) if (t) t.repeat.set(1, 1);
  const wc = canvas(256, 256), wg = wc.getContext("2d"); wg.fillStyle = "#fbefd6"; wg.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 64) { wg.fillStyle = "#f4e2c0"; wg.fillRect(x, 0, 28, 256); }
  wg.fillStyle = "rgba(216,50,58,.35)"; for (let y = 32; y < 256; y += 64) for (let x = 46; x < 256; x += 64) { wg.beginPath(); wg.arc(x, y, 5, 0, TAU); wg.fill(); }
  for (let i = 0; i < 1500; i++) { wg.fillStyle = `rgba(90,60,30,${Math.random() * 0.04})`; wg.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const wpT = ctex(wc); wpT.wrapS = wpT.wrapT = THREE.RepeatWrapping; const plM = new THREE.MeshStandardMaterial({ map: wpT, roughness: 0.85 });
  const wall = (w, h, x, y, z, ry, m) => { const p = mesh(worldUV(new THREE.PlaneGeometry(w, h), 1.2), m, x, y, z, false); p.rotation.y = ry; scene.add(p); return p; };
  const WAIN = 1.1;
  // back wall (with the kitchen pass), side walls
  wall(X1 - X0, WAIN, 0, WAIN / 2, Z0, 0, tileM); wall(X1 - X0, HH - WAIN, 0, WAIN + (HH - WAIN) / 2, Z0, 0, plM);
  for (const s of [-1, 1]) { wall(Z1 - Z0, WAIN, s * X1, WAIN / 2, 0, -s * Math.PI / 2, tileM); wall(Z1 - Z0, HH - WAIN, s * X1, WAIN + (HH - WAIN) / 2, 0, -s * Math.PI / 2, plM); }
  const rail = chrome();
  scene.add(mesh(new THREE.BoxGeometry(X1 - X0, 0.05, 0.03), rail, 0, WAIN, Z0 + 0.015)); for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(0.03, 0.05, Z1 - Z0), rail, s * (X1 - 0.015), WAIN, 0));
  // front wall: big windows and the door (glass), outside a painted street
  const front = new THREE.Group(); front.position.z = Z1; scene.add(front);
  const fw = (w, h, x, y) => front.add(mesh(worldUV(new THREE.BoxGeometry(w, h, 0.2), 1.2), x === undefined ? plM : plM, x, y, 0.1, false));
  fw(6.3, 0.8, -2.85, 0.4); fw(4.5, 0.8, 3.75, 0.4); fw(X1 - X0, HH - 2.7, 0, 2.7 + (HH - 2.7) / 2); fw(1.3, 0.22, 0.9, 2.6);
  const wins = [[-4.2, 3.2], [-1.0, 2.2], [3.65, 3.9]];   // [centre x, width]; the door at x = 1.0
  const frameM = std(0xd8323a, 0.4);
  // pillars between windows
  [[-5.9, 0.2], [-2.5, 0.6], [0.1, 0.4], [1.55, 0.1], [5.8, 0.4]].forEach(([x, w]) => fw(w, 1.9, x, 1.75));
  wins.forEach(([x, w]) => { front.add(mesh(new THREE.BoxGeometry(w, 0.06, 0.24), frameM, x, 0.8, 0.1, false)); front.add(mesh(new THREE.BoxGeometry(w, 0.06, 0.24), frameM, x, 2.7, 0.1, false)); });
  const door = new THREE.Group(); door.position.set(0.3, 0, Z1); scene.add(door);
  door.add(mesh(new THREE.BoxGeometry(1.2, 2.5, 0.06), frameM, 0.6, 1.25, 0)); const dGlass = mesh(new THREE.PlaneGeometry(0.85, 1.4), std(0x8ab0c8, 0.05, { metalness: 0.3, transparent: true, opacity: 0.25 }), 0.6, 1.55, -0.035, false); dGlass.rotation.y = Math.PI; door.add(dGlass);
  // a hole in the door frame (the door panel is the red frame; we see through its glass because the box is behind)
  door.children[0].geometry = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.2, 0); s.lineTo(1.2, 2.5); s.lineTo(0, 2.5); s.closePath(); const h = new THREE.Path(); h.moveTo(0.175, 0.85); h.lineTo(1.025, 0.85); h.lineTo(1.025, 2.25); h.lineTo(0.175, 2.25); h.closePath(); s.holes.push(h); const gg = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }); gg.translate(0, 0, -0.03); return gg; })();
  door.children[0].position.set(0, 0, 0);
  const openSign = mesh(new THREE.PlaneGeometry(0.5, 0.2), new THREE.MeshStandardMaterial({ map: signTex("OPEN", { bg: "#2f8a4a", w: 512, h: 200, px: 110, radius: 30 }), emissive: 0xffffff, emissiveIntensity: 0.15, emissiveMap: null }), 0.6, 1.9, -0.05, false); openSign.rotation.y = Math.PI; door.add(openSign);
  // the street outside, painted (day / night), plus rain sheets just outside the glass
  const street = (night) => {
    const c = canvas(2048, 1024), g = c.getContext("2d"), sky = g.createLinearGradient(0, 0, 0, 1024);
    if (night) { sky.addColorStop(0, "#0a0f24"); sky.addColorStop(1, "#1c2440"); } else { sky.addColorStop(0, "#8ec8f0"); sky.addColorStop(1, "#d8ecf8"); }
    g.fillStyle = sky; g.fillRect(0, 0, 2048, 1024);
    const cols = night ? ["#1c2234", "#232a3e", "#1a2030", "#262c40"] : ["#ffc8d4", "#f2e6c8", "#b8d8f0", "#ffe6a8", "#e0b0a0"];
    for (let i = 0; i < 8; i++) { const x = i * 270 - 40, h = 380 + ((i * 97) % 160), col = cols[i % cols.length]; g.fillStyle = col; g.fillRect(x, 1024 - 260 - h, 250, h);
      g.fillStyle = night ? "rgba(0,0,0,.2)" : "rgba(0,0,0,.08)"; g.fillRect(x, 1024 - 260 - h, 250, 30);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const lit = night && ((i * 3 + r * 5 + k) % 4 === 0); g.fillStyle = lit ? "#ffd890" : night ? "#0e1220" : "#5a7a9a"; g.fillRect(x + 30 + k * 72, 1024 - 260 - h + 70 + r * 100, 48, 66); } }
    g.fillStyle = night ? "#20242c" : "#b8ac9c"; g.fillRect(0, 1024 - 260, 2048, 70); g.fillStyle = night ? "#15171d" : "#8a8070"; g.fillRect(0, 1024 - 190, 2048, 190);
    if (night) for (let i = 0; i < 5; i++) { const x = 200 + i * 420, gr = g.createRadialGradient(x, 560, 0, x, 560, 160); gr.addColorStop(0, "rgba(255,210,140,.8)"); gr.addColorStop(1, "rgba(255,210,140,0)"); g.fillStyle = gr; g.fillRect(x - 160, 400, 320, 320); g.fillStyle = "#0a0a10"; g.fillRect(x - 5, 560, 10, 280); }
    return ctex(c);
  };
  const streetDay = street(false), streetNight = street(true);
  const backM = new THREE.MeshBasicMaterial({ map: streetDay, fog: false }), back = mesh(new THREE.PlaneGeometry(30, 15), backM, 0, 2.5, Z1 + 7, false); back.rotation.y = Math.PI; scene.add(back);
  const rc = canvas(256, 512), rg = rc.getContext("2d"); rg.strokeStyle = "rgba(200,215,255,.55)"; rg.lineCap = "round";
  for (let i = 0; i < 260; i++) { const x = Math.random() * 256, y = Math.random() * 512, l = 20 + Math.random() * 40; rg.lineWidth = 1 + Math.random() * 1.5; rg.beginPath(); rg.moveTo(x, y); rg.lineTo(x - 3, y + l); rg.stroke(); }
  const rainT = ctex(rc); rainT.wrapS = rainT.wrapT = THREE.RepeatWrapping; rainT.repeat.set(6, 2);
  const rainM = new THREE.MeshBasicMaterial({ map: rainT, transparent: true, opacity: 0, depthWrite: false, fog: false }), rainSheet = mesh(new THREE.PlaneGeometry(14, 4), rainM, 0, 1.8, Z1 + 0.8, false); rainSheet.rotation.y = Math.PI; scene.add(rainSheet);
  const dc = canvas(512, 512), dg = dc.getContext("2d"); for (let i = 0; i < 500; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 1 + Math.random() * 3.5; dg.fillStyle = "rgba(220,230,255,.5)"; dg.beginPath(); dg.ellipse(x, y, r * 0.8, r, 0, 0, TAU); dg.fill(); if (Math.random() < 0.15) { dg.strokeStyle = "rgba(220,230,255,.35)"; dg.lineWidth = r * 0.8; dg.beginPath(); dg.moveTo(x, y); dg.lineTo(x + (Math.random() - 0.5) * 6, y + 20 + Math.random() * 60); dg.stroke(); } }
  const dropT = ctex(dc); dropT.wrapS = dropT.wrapT = THREE.RepeatWrapping; dropT.repeat.set(5, 1.6);
  const dropM = new THREE.MeshBasicMaterial({ map: dropT, transparent: true, opacity: 0, depthWrite: false }), drops = mesh(new THREE.PlaneGeometry(X1 - X0, 2.0), dropM, 0, 1.75, Z1 + 0.02, false); drops.rotation.y = Math.PI; scene.add(drops);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xa8c8e0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.12, depthWrite: false });
  wins.forEach(([x, w]) => { const p = mesh(new THREE.PlaneGeometry(w, 1.9), glassM, x, 1.75, Z1 + 0.04, false); p.rotation.y = Math.PI; scene.add(p); });

  // the counter
  const cX0 = -4.6, cX1 = 2.6, cZ = -2.0, cH = 1.05;
  const counterFront = std(0xd8323a, 0.35);
  scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0, cH - 0.06, 0.62), counterFront, (cX0 + cX1) / 2, (cH - 0.06) / 2, cZ));
  scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0 + 0.1, 0.06, 0.8), std(0xf2f2ee, 0.25), (cX0 + cX1) / 2, cH - 0.03, cZ + 0.05));
  scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0 + 0.12, 0.04, 0.02), chrome(), (cX0 + cX1) / 2, cH - 0.03, cZ + 0.46));
  for (const y of [0.3, 0.62]) scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0, 0.05, 0.02), chrome(), (cX0 + cX1) / 2, y, cZ + 0.32));
  scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0, 0.12, 0.06), std(0x2a2a30, 0.6), (cX0 + cX1) / 2, 0.06, cZ + 0.3));
  // stools
  const stools = []; const cush = std(0xe83a4a, 0.35);
  for (let x = cX0 + 0.6; x < cX1 - 0.2; x += 1.0) { const s = new THREE.Group(); s.position.set(x, 0, cZ + 0.85); scene.add(s);
    s.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.04, 20), chrome(), 0, 0.02, 0)); s.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 10), chrome(), 0, 0.33, 0));
    s.add(mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 24), cush, 0, 0.69, 0)); s.add(mesh(new THREE.TorusGeometry(0.21, 0.015, 6, 24).rotateX(Math.PI / 2), chrome(), 0, 0.69, 0)); stools.push(s); }
  // on the counter: napkin holders, ketchup, a pie under a dome, a coffee pot
  const glass2 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.28 });
  [[-3.9, 0], [-1.4, 0], [1.1, 0]].forEach(([x]) => { scene.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), chrome(), x, cH + 0.06, cZ)); scene.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 10), std(0xd8202a, 0.3), x + 0.14, cH + 0.09, cZ)); scene.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 10), std(0xf2c81a, 0.3), x + 0.22, cH + 0.09, cZ)); });
  const pie = new THREE.Group(); pie.position.set(-2.6, cH, cZ - 0.05); scene.add(pie); pie.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), chrome(), 0, 0.01, 0)); pie.add(mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.06, 24), std(0xe0a050, 0.7), 0, 0.05, 0)); pie.add(mesh(new THREE.SphereGeometry(0.19, 20, 12, 0, TAU, 0, Math.PI / 2), glass2, 0, 0.02, 0, false));
  // back bar: shelf, coffee machine, glasses, the kitchen pass
  scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0, 0.95, 0.5), std(0xe8e2d4, 0.5), (cX0 + cX1) / 2, 0.475, Z0 + 0.27));
  scene.add(mesh(new THREE.BoxGeometry(cX1 - cX0, 0.04, 0.55), chrome(), (cX0 + cX1) / 2, 0.97, Z0 + 0.28));
  const cm = new THREE.Group(); cm.position.set(-3.6, 0.99, Z0 + 0.3); scene.add(cm); cm.add(mesh(new THREE.BoxGeometry(0.5, 0.55, 0.35), chrome(), 0, 0.275, 0)); cm.add(mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.2, 14), new THREE.MeshStandardMaterial({ color: 0x3a1a0a, roughness: 0.1, transparent: true, opacity: 0.8 }), -0.1, 0.12, 0.22));
  for (let i = 0; i < 8; i++) scene.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.11, 10), glass2, -2.6 + i * 0.12, 1.05, Z0 + 0.22, false));
  // the kitchen pass (a warm opening) and a ticket rail
  const passX = -0.4, kitM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc890, emissiveIntensity: 0.6 });
  scene.add(mesh(new THREE.PlaneGeometry(2.4, 0.7), kitM, passX, 1.7, Z0 + 0.01, false));
  scene.add(mesh(new THREE.BoxGeometry(2.6, 0.06, 0.3), chrome(), passX, 1.34, Z0 + 0.12)); scene.add(mesh(new THREE.BoxGeometry(2.5, 0.02, 0.02), chrome(), passX, 2.02, Z0 + 0.08));
  for (let i = 0; i < 4; i++) { const tk = mesh(new THREE.PlaneGeometry(0.1, 0.16), std(0xffffff, 0.9), passX - 0.9 + i * 0.25, 1.94, Z0 + 0.1, false); tk.rotation.z = (i % 2 - 0.5) * 0.1; scene.add(tk); }
  // the neon "EAT" sign over the pass, the menu boards
  const nc = canvas(512, 256), ng = nc.getContext("2d"); ng.font = "900 200px 'Luckiest Guy', sans-serif"; ng.textAlign = "center"; ng.textBaseline = "middle"; ng.shadowColor = "#ff3d5a"; ng.shadowBlur = 30; ng.fillStyle = "#ff6070"; ng.fillText("EAT", 256, 140);
  const neonM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ctex(nc), emissiveIntensity: 2.2, transparent: true, alphaMap: null }); neonM.map = ctex(nc);
  const neon = mesh(new THREE.PlaneGeometry(1.2, 0.6), neonM, passX, 2.55, Z0 + 0.02, false); scene.add(neon);
  const menu = (x, lines) => { const c = canvas(512, 384), g = c.getContext("2d"); g.fillStyle = "#1c1c20"; g.fillRect(0, 0, 512, 384); g.strokeStyle = "#c8c0a8"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 374); g.fillStyle = "#fff4d6"; g.font = "800 40px Nunito, sans-serif"; g.textAlign = "left"; lines.forEach(([a, b], i) => { g.fillText(a, 30, 70 + i * 62); g.textAlign = "right"; g.fillText(b, 482, 70 + i * 62); g.textAlign = "left"; }); scene.add(mesh(new THREE.PlaneGeometry(1.1, 0.82), new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.8 }), x, 2.3, Z0 + 0.02, false)); };
  menu(-3.4, [["PANCAKES", "2.50"], ["BURGER", "3.25"], ["FRIES", "1.00"], ["PIE", "1.75"], ["SHAKE", "1.50"]]); menu(1.9, [["COFFEE", ".50"], ["EGGS", "2.00"], ["HOT DOG", "1.25"], ["SODA", ".75"], ["SUNDAE", "1.75"]]);
  // the clock and the calendar (on the right wall, near the arcade)
  const clockC = canvas(256, 256), clockT = ctex(clockC), clockG = clockC.getContext("2d");
  const setClock = (h, m) => { const g = clockG; g.clearRect(0, 0, 256, 256); g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill(); g.lineWidth = 12; g.strokeStyle = "#d8323a"; g.stroke();
    g.fillStyle = "#222"; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillRect(128 + Math.sin(a) * 96 - 4, 128 - Math.cos(a) * 96 - 4, 8, 8); }
    const hand = (a, l, w) => { g.lineWidth = w; g.lineCap = "round"; g.strokeStyle = "#222"; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
    hand(((h % 12) + m / 60) / 12 * TAU, 56, 10); hand(m / 60 * TAU, 84, 6); clockT.needsUpdate = true; };
  setClock(9, 0);
  const clock = mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshStandardMaterial({ map: clockT, roughness: 0.4, transparent: true }), 4.95, 2.62, Z0 + 0.02, false); scene.add(clock);
  const calC = canvas(256, 320), calT = ctex(calC), calG = calC.getContext("2d");
  const setCalendar = (month, crossed = 0) => { const g = calG; g.fillStyle = "#fffaf0"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#d8323a"; g.fillRect(0, 0, 256, 70); g.fillStyle = "#fff"; g.font = "900 44px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(month, 128, 38);
    g.font = "700 22px Nunito, sans-serif"; for (let d = 0; d < 31; d++) { const x = 22 + (d % 7) * 35, y = 100 + Math.floor(d / 7) * 44; g.fillStyle = "#333"; g.fillText(String(d + 1), x + 8, y + 8); if (d < crossed) { g.strokeStyle = "#d8323a"; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 22, y + 22); g.moveTo(x + 22, y - 6); g.lineTo(x - 6, y + 22); g.stroke(); } }
    calT.needsUpdate = true; };
  setCalendar("JUNE", 0);
  const cal = mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({ map: calT, roughness: 0.85 }), 5.45, 1.8, Z0 + 0.02, false); scene.add(cal);
  // booths along the left wall
  const vinyl = std(0xd8323a, 0.4), table = std(0xf2f0ea, 0.25);
  const booths = [-0.6, 2.4].map((z) => { const b = new THREE.Group(); b.position.set(X0 + 0.95, 0, z); scene.add(b);
    for (const s of [-1, 1]) { b.add(mesh(new THREE.BoxGeometry(1.6, 0.45, 0.55), vinyl, 0, 0.225, s * 0.8)); b.add(mesh(new THREE.BoxGeometry(1.6, 0.75, 0.16), vinyl, 0, 0.82, s * 1.06)); b.add(mesh(new THREE.BoxGeometry(1.62, 0.05, 0.18), chrome(), 0, 1.2, s * 1.06)); }
    b.add(mesh(new THREE.BoxGeometry(1.3, 0.05, 0.75), table, 0, 0.76, 0)); b.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.74, 10), chrome(), 0, 0.37, 0)); return b; });
  // the jukebox
  const juke = new THREE.Group(); juke.position.set(X1 - 0.45, 0, 1.6); juke.rotation.y = -Math.PI / 2; scene.add(juke);
  juke.add(mesh(new THREE.BoxGeometry(0.9, 1.15, 0.6), std(0x7a3a1a, 0.4), 0, 0.575, 0));
  const jukeGlow = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, emissiveIntensity: 1.4 });
  const arch = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 24, 1, false, -Math.PI / 2, Math.PI), jukeGlow, 0, 1.15, 0); arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2; juke.add(arch);
  juke.add(mesh(new THREE.PlaneGeometry(0.6, 0.35), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x3df0ff, emissiveIntensity: 0.8 }), 0, 0.8, 0.305, false));
  // pendant lamps over the counter, ceiling lights
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0b0, emissiveIntensity: 3 }), shadeM = std(0xd8323a, 0.4, { side: THREE.DoubleSide });
  const pendants = [-3.6, -1.2, 1.2].map((x) => { const g = new THREE.Group(); g.position.set(x, HH, cZ + 0.2); scene.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.9, 4), std(0x222222), 0, -0.45, 0, false)); g.add(mesh(new THREE.ConeGeometry(0.26, 0.24, 24, 1, true), shadeM, 0, -1.0, 0, false)); g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), lampM, 0, -1.1, 0, false));
    const L = new THREE.PointLight(0xffd8a8, 9, 7, 1.6); L.position.set(x, HH - 1.2, cZ + 0.3); scene.add(L); return { g, L }; });
  const ceilLamps = [[-4, 1.8], [-1, 1.8], [2.2, 1.8], [4.6, -2.0]].map(([x, z]) => { scene.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 24), lampM, x, HH - 0.03, z, false)); const L = new THREE.PointLight(0xfff0d8, 4, 9, 1.5); L.position.set(x, HH - 0.75, z); scene.add(L); return L; });
  const hemi = new THREE.HemisphereLight(0xfff0e0, 0x504038, 0.6); scene.add(hemi);
  // window light (sun by day, lightning in a storm): comes in through the front
  const sun = new THREE.DirectionalLight(0xfff0d0, 0); sun.position.set(-3, 9, 14); sun.target.position.set(0, 0, -1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40; scene.add(sun, sun.target);
  const kitchen = new THREE.PointLight(0xffc080, 4, 6, 1.5); kitchen.position.set(passX, 1.7, Z0 + 0.6); scene.add(kitchen);
  // the arcade cabinet, in the back right corner, and Rosie's milk crate
  const cab = cabinet(); cab.grp.position.set(4.4, 0, Z0 + 0.4); scene.add(cab.grp);
  const crate = new THREE.Group(); crate.position.set(4.4, 0, Z0 + 1.15); scene.add(crate);
  const crateM = std(0xd8323a, 0.5); crate.add(mesh(new THREE.BoxGeometry(0.42, 0.04, 0.34), crateM, 0, 0.3, 0)); for (const [x, z, w, d] of [[-0.19, 0, 0.04, 0.34], [0.19, 0, 0.04, 0.34], [0, -0.15, 0.42, 0.04], [0, 0.15, 0.42, 0.04]]) crate.add(mesh(new THREE.BoxGeometry(w, 0.3, d), crateM, x, 0.15, z));
  const crate2 = crate.clone(); crate2.children.forEach((m) => (m.material = std(0x2a6ad8, 0.5))); crate2.position.set(3.55, 0, Z0 + 1.3); crate2.rotation.y = 0.3; crate2.visible = false; scene.add(crate2);
  const scrLight = new THREE.PointLight(0x5ad8ff, 3, 4.5, 1.4); scrLight.position.set(4.4, 1.4, Z0 + 1.0); scene.add(scrLight);
  const flash = new THREE.SpotLight(0xfff2d8, 0, 12, 0.32, 0.5, 1.2); flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); scene.add(flash, flash.target);
  const flash2 = new THREE.SpotLight(0xfff2d8, 0, 10, 0.4, 0.6, 1.3); scene.add(flash2, flash2.target);
  // a coin (Gus hands it over), a cable coming in under the door
  const coinM = std(0xd8d0c0, 0.25, { metalness: 1 }), coin = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 24), coinM); coin.visible = false; scene.add(coin);
  const cable = makeCable([V(0.9, 0.02, Z1 + 0.5), V(1.0, 0.02, Z1 - 0.4), V(2.6, 0.02, 0.5), V(4.0, 0.02, -2.4), V(4.6, 0.02, Z0 + 0.15), V(4.6, 0.3, Z0 + 0.06)]); scene.add(cable.mesh); cable.set(0);

  // ------------------------------------------------------------------ moods
  // light({ mood: 'day' | 'night' | 'storm' | 'dark', power 0..1, bolt 0..1 (a lightning flash), screen 0..1, rain 0..1, t })
  let curMood = "night";
  function light({ mood = "night", power = 1, bolt = 0, screen = 1, rain = 0, t = 0 } = {}) {
    const day = mood === "day", p = mood === "dark" ? 0 : power; curMood = mood;
    pendants.forEach((q) => (q.L.intensity = 9 * p)); ceilLamps.forEach((L) => (L.intensity = (day ? 2 : 4) * p)); lampM.emissiveIntensity = 3 * p;
    kitchen.intensity = 4 * p; kitM.emissiveIntensity = 0.6 * p; neonM.emissiveIntensity = 2.2 * p * (p < 1 ? 1 : 0.95 + 0.05 * Math.sin(t * 40)); jukeGlow.emissiveIntensity = 1.4 * p; openSign.material.emissiveIntensity = 0.15 * p;
    hemi.intensity = day ? 0.9 : lerp(0.07, 0.55, p) + bolt * 1.4; hemi.color.set(day ? 0xfff4e4 : p > 0.2 ? 0xfff0e0 : 0x8aa0d8);
    sun.intensity = day ? 3.2 : bolt * 7; sun.color.set(day ? 0xfff0d0 : 0xc8d8ff); sun.position.set(day ? -3 : 2, day ? 9 : 12, 14);
    backM.map = day ? streetDay : streetNight; backM.color.setScalar(day ? 1 : 0.55 + bolt * 1.5 + p * 0.25);
    rainM.opacity = rain * 0.6; rainT.offset.set(t * 0.05, t * 1.6); dropM.opacity = rain * 0.7; dropT.offset.y = -t * 0.01;
    cab.marqM.emissiveIntensity = 1.4 * screen; cab.slotM.emissiveIntensity = 2 * screen; scrLight.intensity = 3 * screen; cab.btns.forEach((b) => (b.material.emissiveIntensity = 0.25 * screen));
    scene.environmentIntensity = day ? 0.45 : lerp(0.06, 0.32, p) + bolt * 0.4;
  }
  light();
  return { scene, camera, bloom: { strength: 0.75, radius: 0.5, threshold: 0.85 }, exposure: 1, post: {}, light, get mood() { return curMood; }, cab, pie, openSign, crate, crate2, stools, booths, pendants, clock, setClock, cal, setCalendar, door, juke, flash, flash2, coin, cable, scrLight, sun, hemi, kitchen, X0, X1, Z0, Z1, HH, cZ, cH, cX0, cX1 };
}
