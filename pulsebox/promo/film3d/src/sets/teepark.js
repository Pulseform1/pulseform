// TEE PARK: the world of "Last Putt". All twelve Tiny Tee holes (tiny-tee.js HOLES: the same fairways, walls, blocks,
// bumpers, sand, ice, water, slopes, spinners, sliding gates, portals and cups, at SC metres per game unit) laid out as a
// mini-golf park at sunset, to be cel-shaded (celshade.js). Each fairway is painted like the game draws it (the striped
// green, sand with grains, ice with streaks, the darker slope patch), with the 3D bits on top: the wooden rim, wooden
// blocks, the pink bumpers, the orange spinner bar on its hub, the red-and-white sliding gates, the purple and pink
// portals, the cup and its red flag with the hole number. Water is a moving blue pool and slope arrows drift, as in the
// game. Around it, for the film: stone paths, round trees and bushes, flower beds, lamp posts with strings of bulbs, a
// white picket fence, a little clubhouse, a big leaderboard behind hole 12, low hills, a painted sunset sky.
// Hole hi's game (x, y) maps to world (X, Z) = (ox + (x - 640) * SC, oz + (y - 400) * SC); fairways sit at y = FY.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, rng, glowTex } from "./kit.js";
import { HOLES, BR, CUP, moverRect, spinSeg } from "../films/last-putt/golf.js";

const TAU = Math.PI * 2;
export const SC = 0.008, FY = 0.05, WH = 0.16, BRM = BR * SC;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
// where each hole sits: three columns, four rows (hole 1 front left, hole 12 back right, by the leaderboard)
export const ORIGIN = HOLES.map((_, i) => [((i % 3) - 1) * 10.5, (Math.floor(i / 3) - 1.5) * 6.6]);
export const hw = (hi, x, y, h = FY) => V(ORIGIN[hi][0] + (x - 640) * SC, h, ORIGIN[hi][1] + (y - 400) * SC);

function skyTex(az, el) {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#3a5cc0"); gr.addColorStop(0.42, "#8a74d4"); gr.addColorStop(0.74, "#f283a6"); gr.addColorStop(1, "#ffb86a"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#ffb86a"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  const su = (Math.atan2(Math.sin(az), Math.cos(az)) / TAU + 0.5) * Wd, sv = (0.5 - Math.asin(Math.min(0.95, el)) / Math.PI) * Hd;
  for (const dx of [-Wd, 0, Wd]) { const x = su + dx; const gl = g.createRadialGradient(x, sv, 0, x, sv, 380); gl.addColorStop(0, "rgba(255,228,150,0.95)"); gl.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = gl; g.fillRect(x - 380, sv - 380, 760, 760);
    g.fillStyle = "#fff3c8"; g.beginPath(); g.arc(x, sv, 42, 0, TAU); g.fill(); }
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const CL = ["#ffe8d0", "#ffac9a", "#c87c9c"];
  for (let k = 0; k < 26; k++) { const cx = r() * Wd, cy = Hd * (0.16 + r() * 0.28), w = 150 + r() * 300, h = w * (0.2 + r() * 0.1);
    for (const [col, dy, sc] of [[CL[2], h * 0.2, 1], [CL[1], h * 0.07, 0.96], [CL[0], -h * 0.05, 0.82]]) { g.fillStyle = col;
      for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
      for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }

// ------------------------------------------------------------------ a ball (the game's skins: Classic white, Gold Rush)
export function makeBall(skin = "classic") {
  const gold = skin === "gold", g = new THREE.Group();
  const b = mesh(new THREE.SphereGeometry(BRM, 28, 20), std(gold ? "#ffd84a" : "#ffffff", gold ? 0.25 : 0.32, gold ? { metalness: 0.45, emissive: new THREE.Color("#7a5a00"), emissiveIntensity: 0.35 } : { emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.38 }));
  g.add(b);
  // dimples: a few darker dots, like the game's ball
  const dm = std(gold ? "#d89a10" : "#d8dde6", 0.5); for (let i = 0; i < 14; i++) { const u = (i * 2.399) % TAU, v = Math.acos(1 - 2 * ((i + 0.5) / 14)); const d = mesh(new THREE.CircleGeometry(BRM * 0.16, 10), dm, 0, 0, 0, false);
    const n = V(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)); d.position.copy(n.clone().multiplyScalar(BRM * 1.004)); d.lookAt(n.clone().multiplyScalar(2)); d.userData.noInk = true; b.add(d); }
  g.userData = { b, r: BRM };
  // place at world point p (the ground under it), rolled by distance
  g.userData.put = (p, roll = 0, dir = 0) => { g.position.set(p.x, p.y + BRM, p.z); b.rotation.set(0, -dir, 0); b.rotateZ(-roll / BRM); return g; };
  return g;
}

// ------------------------------------------------------------------ one hole
function courseTex(H) {
  const c = canvas(1280, 720), g = c.getContext("2d");
  g.fillStyle = "#4fbf5a"; g.fillRect(0, 0, 1280, 720);
  g.save(); g.beginPath(); for (const p of H.polys) { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } g.clip();
  g.fillStyle = "#43ab4f"; for (let x = -400; x < 1700; x += 64) { g.save(); g.translate(x, 0); g.rotate(0.3); g.fillRect(0, -300, 30, 1500); g.restore(); }
  g.restore();
  for (const r of H.sand || []) { g.fillStyle = "#efd48a"; g.beginPath(); g.roundRect(...r, 28); g.fill(); g.fillStyle = "rgba(160,120,50,.35)"; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(r[0] + 12 + (i * 37) % (r[2] - 24), r[1] + 12 + (i * 53) % (r[3] - 24), 3, 0, TAU); g.fill(); }
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 5; g.beginPath(); g.roundRect(r[0] + 6, r[1] + 6, r[2] - 12, r[3] - 12, 22); g.stroke(); }
  for (const r of H.ice || []) { const gr = g.createLinearGradient(r[0], r[1], r[0] + r[2], r[1] + r[3]); gr.addColorStop(0, "#c8f2ff"); gr.addColorStop(1, "#8ad4f2"); g.fillStyle = gr; g.beginPath(); g.roundRect(...r, 18); g.fill();
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 7; g.lineCap = "round"; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(r[0] + 40 + i * 85, r[1] + 30 + (i % 2) * 120); g.lineTo(r[0] + 90 + i * 85, r[1] + 60 + (i % 2) * 120); g.stroke(); }
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(r[0] + 70 + i * 120, r[1] + 300); g.lineTo(r[0] + 110 + i * 120, r[1] + 325); g.stroke(); } }
  for (const s of H.slopes || []) { g.fillStyle = "rgba(30,90,40,.3)"; g.fillRect(s[0], s[1], s[2], s[3]); }
  // the tee: a slightly darker little square, like a tee mat
  g.fillStyle = "rgba(20,80,30,.28)"; g.beginPath(); g.roundRect(H.tee[0] - 26, H.tee[1] - 26, 52, 52, 10); g.fill();
  const t = ctex(c); t.anisotropy = 8; return t;
}
const ARROW = (() => { let t = null; return () => { if (t) return t; const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = "rgba(255,255,255,.55)";
  for (const [x, y] of [[64, 64], [192, 192]]) { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(30, 0); g.lineTo(-20, -26); g.lineTo(-8, 0); g.lineTo(-20, 26); g.closePath(); g.fill(); g.restore(); }
  t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; })();
const RIPPLE = (() => { let t = null; return () => { if (t) return t; const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = "#2a8ad8"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 6; g.lineCap = "round"; for (let i = 0; i < 4; i++) { const y = 32 + i * 64; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 256 * TAU * 2 + i) * 8); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,.16)"; for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse((i * 71) % 256, (i * 113) % 256, 14, 5, 0, 0, TAU); g.fill(); }
  t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; })();

function buildHole(hi, world) {
  const H = HOLES[hi], grp = new THREE.Group(); world.add(grp);
  const P = (x, y, h = FY) => hw(hi, x, y, h);
  const wood = std("#b67c44", 0.75), woodTop = std("#d2a066", 0.6), woodDark = std("#8a5a30", 0.8);
  // the fairway: the polygons with the painted course on them
  const tex = courseTex(H), fmat = std("#ffffff", 0.92, { map: tex });
  for (const p of H.polys) { const sh = new THREE.Shape(); p.forEach(([x, y], i) => (i ? sh.lineTo(x, -y) : sh.moveTo(x, -y))); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2); const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), y = pos.getZ(k); uv.setXY(k, x / 1280, 1 - y / 720); const w = P(x, y); pos.setXYZ(k, w.x, w.y, w.z); }
    geo.computeVertexNormals(); const m = mesh(geo, fmat, 0, 0, 0, false); m.userData.raw = true; m.userData.noInk = true; grp.add(m);
    // a low plinth under it (the fairway is raised a touch off the lawn)
    // the wooden rim: one board per edge, just outside it, the ends overlapping to close the corners
    let area = 0; p.forEach(([x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; area += x * y2 - x2 * y; });
    const T = 22, sgn = area > 0 ? 1 : -1;
    p.forEach(([x, y], i) => { const [x2, y2] = p[(i + 1) % p.length], dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = uy * sgn, ny = -ux * sgn;
      // (outward normal: for a positive-area loop in y-down coordinates the left-hand normal points out)
      const cx = (x + x2) / 2 + nx * T / 2, cy = (y + y2) / 2 + ny * T / 2, c = P(cx, cy, 0), len = (l + T * 2) * SC;
      const b = bx(len, FY + WH, T * SC, wood, c.x, (FY + WH) / 2, c.z); b.rotation.y = -Math.atan2(dy, dx); grp.add(b);
      const top = bx(len, 0.025, T * SC * 1.06, woodTop, c.x, FY + WH + 0.012, c.z); top.rotation.y = b.rotation.y; grp.add(top); }); }
  // blocks (the game's wooden blocks)
  for (const r of H.blocks || []) { const c = P(r[0] + r[2] / 2, r[1] + r[3] / 2, 0); grp.add(bx(r[2] * SC, FY + WH, r[3] * SC, wood, c.x, (FY + WH) / 2, c.z)); grp.add(bx(r[2] * SC * 1.04, 0.025, r[3] * SC * 1.01, woodTop, c.x, FY + WH + 0.012, c.z)); }
  // water: a blue pool with drifting ripples (rounded like the game draws it)
  const waters = (H.water || []).map((r) => { const sh = new THREE.Shape(), rr = 26; const [x, y, w, h] = r;
    sh.moveTo(x + rr, -y); sh.lineTo(x + w - rr, -y); sh.quadraticCurveTo(x + w, -y, x + w, -y - rr); sh.lineTo(x + w, -y - h + rr); sh.quadraticCurveTo(x + w, -y - h, x + w - rr, -y - h); sh.lineTo(x + rr, -y - h); sh.quadraticCurveTo(x, -y - h, x, -y - h + rr); sh.lineTo(x, -y - rr); sh.quadraticCurveTo(x, -y, x + rr, -y);
    const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateX(-Math.PI / 2); const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < pos.count; k++) { const gx = pos.getX(k), gy = pos.getZ(k); uv.setXY(k, gx / 180, gy / 180); const w = P(gx, gy, FY + 0.004); pos.setXYZ(k, w.x, w.y, w.z); }
    const t = RIPPLE().clone(); t.needsUpdate = true; const m = mesh(geo, std("#ffffff", 0.15, { map: t, metalness: 0.05 }), 0, 0, 0, false); m.userData.raw = true; m.userData.noInk = true; grp.add(m);
    // a little rim of darker blue
    return { r, m, t }; });
  // slope arrows drifting along the push
  const slopes = (H.slopes || []).map((s) => { const c = P(s[0] + s[2] / 2, s[1] + s[3] / 2, FY + 0.003), t = ARROW().clone(); t.needsUpdate = true; t.repeat.set(s[2] / 90, s[3] / 90);
    const a = Math.atan2(s[5], s[4]); t.center.set(0.5, 0.5); t.rotation = a;
    const m = mesh(new THREE.PlaneGeometry(s[2] * SC, s[3] * SC), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.85 }), c.x, c.y, c.z, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; grp.add(m); return { s, t, a }; });
  // bumpers: pink drums with a pale top and a white glint
  const bumpers = (H.bumpers || []).map(([x, y, r]) => { const g = new THREE.Group(), c = P(x, y, FY); g.position.copy(c); grp.add(g);
    g.add(mesh(new THREE.CylinderGeometry(r * SC, r * SC * 1.04, 0.13, 28), std("#ff5a8a", 0.45), 0, 0.065, 0));
    const tp = mesh(new THREE.CylinderGeometry(r * SC * 0.62, r * SC * 0.62, 0.02, 24), std("#ffb6cc", 0.4), 0, 0.135, 0); tp.userData.noInk = true; g.add(tp);
    const gl = mesh(new THREE.CircleGeometry(r * SC * 0.17, 12), new THREE.MeshBasicMaterial({ color: "#ffffff" }), -r * SC * 0.25, 0.147, -r * SC * 0.3, false); gl.rotation.x = -Math.PI / 2; gl.userData.noInk = true; g.add(gl);
    return { x, y, r, g }; });
  // spinners: an orange bar on a brown hub
  const spinners = (H.spinners || []).map((s) => { const g = new THREE.Group(), c = P(s[0], s[1], FY); g.position.copy(c); grp.add(g);
    g.add(mesh(new THREE.CylinderGeometry(12 * SC, 14 * SC, 0.17, 16), std("#7a4a24", 0.7), 0, 0.085, 0));
    const bar = new THREE.Group(); g.add(bar); bar.add(mesh(new RoundedBoxGeometry(s[2] * 2 * SC, 0.07, 14 * SC, 2, 0.02), std("#ffb02e", 0.45), 0, 0.07, 0));
    for (const sd of [-1, 1]) bar.add(mesh(new THREE.CylinderGeometry(9 * SC, 9 * SC, 0.09, 12), std("#ff8a1a", 0.5), sd * s[2] * SC, 0.07, 0));
    g.add(mesh(new THREE.SphereGeometry(10 * SC, 12, 8), std("#ffd23f", 0.4), 0, 0.17, 0));
    return { s, g, bar }; });
  // sliding gates: red with white stripes
  const movers = (H.movers || []).map((m) => { const g = new THREE.Group(); grp.add(g); const r = [0, 0, m[2], m[3]];
    g.add(bx(r[2] * SC, 0.15, r[3] * SC, std("#d84a4a", 0.55), 0, FY + 0.075, 0)); for (let y = 8; y < r[3] - 8; y += 28) { const s = bx(r[2] * SC * 1.02, 0.152, 12 * SC, std("#ffffff", 0.5), 0, FY + 0.075, (y + 6 - r[3] / 2) * SC); s.userData.noInk = true; g.add(s); }
    return { m, g }; });
  // portals: the purple way in and the pink way out
  const portals = (H.portals || []).map((q) => [[q[0], q[1], "#b07aff"], [q[2], q[3], "#ff7ad9"]].map(([x, y, col]) => { const g = new THREE.Group(), c = P(x, y, FY + 0.006); g.position.copy(c); grp.add(g);
    const d = mesh(new THREE.CircleGeometry(16 * SC, 28), new THREE.MeshBasicMaterial({ color: "#1a0a3a" }), 0, 0, 0, false); d.rotation.x = -Math.PI / 2; d.userData.noInk = true; g.add(d);
    const rings = [1, 2, 3].map((k) => { const m = mesh(new THREE.TorusGeometry((14 + k * 7) * SC, 2.2 * SC, 6, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35 * (4 - k), toneMapped: false }), 0, 0.01, 0, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; g.add(m); return m; });
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(col === "#b07aff" ? "176,122,255" : "255,122,217"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.7 })); gl.scale.setScalar(0.7); gl.position.y = 0.08; g.add(gl);
    return { x, y, col, g, rings, gl }; }));
  // the cup: a dark hole with a lighter lip, and the flag (white pole, red flag with the hole number)
  const cc = P(H.cup[0], H.cup[1], FY + 0.004);
  const lip = mesh(new THREE.RingGeometry(CUP * SC, (CUP + 6) * SC, 32), new THREE.MeshBasicMaterial({ color: "#2f7a36", transparent: true, opacity: 0.5 }), cc.x, cc.y - 0.001, cc.z, false); lip.rotation.x = -Math.PI / 2; lip.userData.noInk = true; grp.add(lip);
  const hole = mesh(new THREE.CircleGeometry(CUP * SC, 32), new THREE.MeshBasicMaterial({ color: "#0c180c" }), cc.x, cc.y + 0.001, cc.z, false); hole.rotation.x = -Math.PI / 2; hole.userData.noInk = true; grp.add(hole);
  const flag = new THREE.Group(); flag.position.copy(cc); grp.add(flag);
  flag.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.15, 8), std("#f4f4f4", 0.4), 0, 0.575, 0));
  const ft = signTex((g, w, h) => { g.fillStyle = "#ff4a5a"; g.fillRect(0, 0, w, h); g.font = `400 ${h * 0.62}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(String(hi + 1), w * 0.38, h * 0.55); }, 256, 160);
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.quadraticCurveTo(0.2, 0.02, 0.42, -0.1); fs.lineTo(0, -0.3); fs.closePath();
  const fgeo = new THREE.ShapeGeometry(fs, 8); { const p = fgeo.attributes.position, uv = fgeo.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 0.42, 1 + p.getY(k) / 0.3); }
  const cloth = mesh(fgeo, std("#ffffff", 0.6, { map: ft, side: THREE.DoubleSide }), 0.014, 1.14, 0, true); cloth.userData.noInk = true; cloth.userData.raw = true; flag.add(cloth);
  flag.userData.cloth = cloth;
  // a sign at the tee end: the hole number, its name and par
  const sg = new THREE.Group(), tp = P(H.polys[0][0][0] - 70, (Math.min(...H.polys.flat().map((q) => q[1])) + Math.max(...H.polys.flat().map((q) => q[1]))) / 2, 0); sg.position.copy(tp); grp.add(sg);
  const st = signTex((g, w, h) => { g.fillStyle = "#fff6e0"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a8a3e"; g.fillRect(0, 0, w, h * 0.5);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${h * 0.36}px 'Luckiest Guy', sans-serif`; g.fillStyle = "#ffd23f"; g.fillText(`HOLE ${hi + 1}`, w / 2, h * 0.27);
    g.font = `400 ${h * 0.17}px 'Luckiest Guy', sans-serif`; g.fillStyle = "#2a2a30"; g.fillText(H.name.toUpperCase(), w / 2, h * 0.64); g.fillStyle = "#c8323a"; g.fillText(`PAR ${H.par}`, w / 2, h * 0.84); }, 512, 384);
  const em = std("#e8d8b8"), sm2 = std("#ffffff", 0.7, { map: st }); const sb = mesh(new THREE.BoxGeometry(0.84, 0.62, 0.05), [em, em, em, em, sm2, sm2], 0, 0.95, 0); sb.userData.raw = true; sg.add(sb);
  for (const sd of [-1, 1]) sg.add(bx(0.06, 0.66, 0.06, woodDark, sd * 0.3, 0.33, 0));
  sg.rotation.y = -Math.PI / 2;
  return { hi, H, grp, P, waters, slopes, bumpers, spinners, movers, portals, flag, cup: cc, sign: sg };
}

// ------------------------------------------------------------------ the world
export function createTeePark() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2000);
  const sun = new THREE.DirectionalLight(0xffe6cc, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x4a7a3a, 0.65), amb = new THREE.AmbientLight(0xffe8f0, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xf2bca8, 70, 420);
  const world = new THREE.Group(); scene.add(world);
  const AZ = -0.55, EL = 0.3;   // the low sun behind the far end of the park (the cameras mostly look along +X)
  const sunDir = new THREE.Vector3(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL));
  scene.background = skyTex(AZ, EL);

  // ---- the lawn: a big two-tone chequer, and plain green beyond
  { const Q = 4, P = [], C = [], A = new THREE.Color("#4cae3f"), B = new THREE.Color("#5ac04a");
    for (let x = -36; x < 36; x += Q) for (let z = -32; z < 32; z += Q) { const c = (((x + z) / Q) % 2 + 2) % 2 === 0 ? B : A; for (const [px, pz] of [[x, z], [x, z + Q], [x + Q, z + Q], [x, z], [x + Q, z + Q], [x + Q, z]]) { P.push(px, 0, pz); C.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const n = geo.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0);
    const lawn = mesh(geo, std(0xffffff, 0.95, { vertexColors: true }), 0, 0, 0, false); lawn.userData.noInk = true; world.add(lawn);
    const far = mesh(new THREE.CircleGeometry(600, 64), std("#4aa63e", 1), 0, -0.02, 0, false); far.rotation.x = -Math.PI / 2; far.userData.noInk = true; world.add(far); }
  // ---- gravel paths between the rows and columns, edged with little stones
  { const strips = [], stones = [], r = rng(3); const lay = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), along = x1 !== x0;
      const g = new THREE.PlaneGeometry(along ? L : 1.3, along ? 1.3 : L); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0.006, (z0 + z1) / 2); strips.push(g);
      for (let d = 0; d < L; d += 0.9) for (const o of [-0.7, 0.7]) { const s = new THREE.SphereGeometry(0.09 + r() * 0.04, 6, 4); s.scale(1.3, 0.55, 1); const x = x0 + (along ? d : o), z = z0 + (along ? o : d); s.translate(x, 0.02, z); stones.push(s); } };
    for (const z of [-13.2, -6.6, 0, 6.6, 13.2]) lay(-15.75, z, 15.75, z); for (const x of [-15.75, -5.25, 5.25, 15.75]) lay(x, -13.2, x, 13.2);
    const m = mesh(mergeGeometries(strips), std("#ecdcbc", 0.95), 0, 0, 0, false); m.userData.noInk = true; world.add(m); world.add(mesh(mergeGeometries(stones), std("#d8d0c4", 0.9), 0, 0, 0, false)); }
  // ---- the twelve holes
  const holes = HOLES.map((_, i) => buildHole(i, world));
  // ---- round trees and bushes around the edge, flower beds at the path crossings
  { const r = rng(17), trunk = [], can = [], can2 = [], bush = [], fl = [], flC = [];
    const tree = (x, z, s) => { const H = 1.6 + s * 1.4, R = 1.0 * s; const t = new THREE.CylinderGeometry(0.12 * s, 0.18 * s, H, 7); t.translate(x, H / 2, z); trunk.push(t);
      const c = new THREE.IcosahedronGeometry(R * 1.3, 1); c.scale(1, 0.9, 1); c.translate(x, H + R * 0.8, z); can.push(c); const c2 = new THREE.IcosahedronGeometry(R * 0.8, 1); c2.translate(x - R * 0.35, H + R * 1.55, z - R * 0.3); can2.push(c2); };
    for (let i = 0; i < 70; i++) { const a = r() * TAU, R = 22 + r() * 16, x = Math.cos(a) * R * 1.05, z = Math.sin(a) * R * 0.95; if (x > 14 && Math.abs(z - 10) < 6) continue; if (x > 8 && z > 14) continue; tree(x, z, 0.8 + r() * 0.7); }
    for (let i = 0; i < 90; i++) { const a = r() * TAU, R = 18.5 + r() * 3, x = Math.cos(a) * R * 1.05, z = Math.sin(a) * R * 0.95; if (x > 14 && Math.abs(z - 10) < 5) continue; const s = 0.35 + r() * 0.35, b = new THREE.IcosahedronGeometry(s, 1); b.scale(1.2, 0.8, 1); b.translate(x, s * 0.55, z); bush.push(b); }
    const FC = ["#ff5a8a", "#ffd23f", "#ffffff", "#ff8a3a", "#b07aff"].map((h) => new THREE.Color(h));
    for (const x of [-15.75, -5.25, 5.25, 15.75]) for (const z of [-13.2, 0, 13.2]) for (let i = 0; i < 22; i++) { const a = r() * TAU, d = 0.9 + r() * 0.7, s = 0.09 + r() * 0.06, f = new THREE.IcosahedronGeometry(s, 0); f.translate(x + Math.cos(a) * d, 0.12 + r() * 0.1, z + Math.sin(a) * d);
      const c = FC[Math.floor(r() * FC.length)], cc = new Float32Array(f.attributes.position.count * 3); for (let k = 0; k < cc.length; k += 3) cc.set([c.r, c.g, c.b], k); f.setAttribute("color", new THREE.BufferAttribute(cc, 3)); fl.push(f);
      const b = new THREE.IcosahedronGeometry(0.16, 0); b.scale(1, 0.6, 1); b.translate(x + Math.cos(a) * d, 0.06, z + Math.sin(a) * d); bush.push(b); }
    const put = (arr, mat) => arr.length && world.add(mesh(mergeGeometries(arr), mat));
    put(trunk, std("#7a4a2a", 0.9)); put(can, std("#2b8a3e", 0.85)); put(can2, std("#45ad4c", 0.85)); put(bush, std("#33964a", 0.85)); put(fl, std(0xffffff, 0.6, { vertexColors: true })); }
  // ---- a white picket fence round the park
  { const ps = [], rails = [], X = 18.2, Z = 16.4; const post = (x, z) => { const g = new THREE.BoxGeometry(0.1, 0.7, 0.1); g.translate(x, 0.35, z); ps.push(g); const t = new THREE.ConeGeometry(0.075, 0.12, 4); t.rotateY(Math.PI / 4); t.translate(x, 0.76, z); ps.push(t); };
    for (let x = -X; x <= X; x += 0.32) { post(x, -Z); if (!(x > 2 && x < 6)) post(x, Z); } for (let z = -Z; z <= Z; z += 0.32) { post(-X, z); if (Math.abs(z - 9.9) > 2.4) post(X, z); }
    for (const y of [0.25, 0.55]) { for (const z of [-Z, Z]) { const g = new THREE.BoxGeometry(X * 2, 0.06, 0.04); g.translate(0, y, z); rails.push(g); } for (const x of [-X, X]) { const g = new THREE.BoxGeometry(0.04, 0.06, Z * 2); g.translate(x, y, 0); rails.push(g); } }
    world.add(mesh(mergeGeometries([...ps, ...rails]), std("#fbf8f0", 0.6))); }
  // ---- lamp posts with strings of warm bulbs between them (along the paths)
  const bulbs = []; { const poles = [], bulbM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", toneMapped: false }), wire = [];
    const pts = []; for (const x of [-15.75, -5.25, 5.25, 15.75]) for (const z of [-13.2, -6.6, 0, 6.6, 13.2]) pts.push([x, z]);
    for (const [x, z] of pts) { const g = new THREE.CylinderGeometry(0.05, 0.07, 3.0, 8); g.translate(x, 1.5, z); poles.push(g); const c = new THREE.SphereGeometry(0.12, 10, 8); c.translate(x, 3.05, z); poles.push(c); }
    const string = (a, b) => { const n = 14; for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, y = 2.85 - Math.sin(k * Math.PI) * 0.55; const s = new THREE.SphereGeometry(0.055, 8, 6); s.translate(x, y - 0.06, z); bulbs.push(s);
      if (i < n) { const k2 = (i + 1) / n, x2 = a[0] + (b[0] - a[0]) * k2, z2 = a[1] + (b[1] - a[1]) * k2, y2 = 2.85 - Math.sin(k2 * Math.PI) * 0.55, L = Math.hypot(x2 - x, y2 - y, z2 - z), w = new THREE.CylinderGeometry(0.008, 0.008, L, 4);
        w.rotateX(Math.PI / 2); w.lookAt(new THREE.Vector3(x2 - x, y2 - y, z2 - z)); w.translate((x + x2) / 2, (y + y2) / 2, (z + z2) / 2); wire.push(w); } } };
    for (const z of [-13.2, -6.6, 0, 6.6, 13.2]) for (let i = 0; i < 3; i++) string([[-15.75, -5.25, 5.25][i], z], [[-5.25, 5.25, 15.75][i], z]);
    world.add(mesh(mergeGeometries(poles), std("#2e3440", 0.5))); const wm = mesh(mergeGeometries(wire), std("#2a2a30", 0.8), 0, 0, 0, false); wm.userData.noInk = true; world.add(wm);
    const bm = mesh(mergeGeometries(bulbs), bulbM, 0, 0, 0, false); bm.userData.noInk = true; world.add(bm); }
  // ---- the clubhouse (back right corner) with a striped awning and the TINY TEE sign
  { const ch = new THREE.Group(); ch.position.set(11, 0, 20.5); world.add(ch);
    ch.add(bx(7, 3.2, 4, std("#fff0d8", 0.8), 0, 1.6, 0)); ch.add(bx(7.4, 0.3, 4.4, std("#e8d0b0"), 0, 3.3, 0));
    const roof = mesh(new THREE.CylinderGeometry(0.01, 4.6, 1.6, 4, 1), std("#ff6a7a", 0.6), 0, 4.25, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.75); ch.add(roof);
    for (let k = 0; k < 9; k++) { const s = bx(7 / 9, 0.08, 1.3, std(k % 2 ? "#ffffff" : "#ff4d6d", 0.6), -3.5 + (k + 0.5) * 7 / 9, 2.55, -2.6); s.rotation.x = 0.35; ch.add(s); }
    ch.add(bx(1.1, 2.0, 0.1, std("#7a4a2a"), 0, 1.0, -2.02)); for (const x of [-2.4, 2.4]) { ch.add(bx(1.3, 1.0, 0.1, std("#9fd8ff", 0.2), x, 1.6, -2.02)); }
    const tt = signTex((g, w, h) => { g.fillStyle = "#2a8a3e"; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); g.font = `400 ${h * 0.6}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#1d1b1f"; g.strokeText("TINY TEE", w / 2, h * 0.56); g.fillStyle = "#ffd23f"; g.fillText("TINY TEE", w / 2, h * 0.56); }, 1024, 256);
    const sgn = mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: tt, transparent: true }), 0, 3.9, -2.25, false); sgn.rotation.y = Math.PI; sgn.userData.noInk = true; ch.add(sgn); }
  // ---- the leaderboard behind hole 12's cup, facing back down the course
  const boardTex = signTex(() => {}, 1024, 1024), board = new THREE.Group(); board.position.set(18.9, 0, 9.9); board.rotation.y = -Math.PI / 2; world.add(board);
  { for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.6, 10), std("#2a2a34"), sd * 1.9, 1.3, -0.2));
    board.add(bx(4.9, 4.9, 0.35, std("#20202a"), 0, 4.75, -0.2));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.position.set(0, 4.75, 0); f.userData.noInk = true; board.add(f);
    board.add(bx(4.9, 0.35, 0.4, std("#ffd23f", 0.5), 0, 7.3, -0.2)); }
  let boardKey = "";
  // rows: [{ name, col, cards: [12 numbers or null], total, extra }], o: { title, hi (row), k (0..1 reveal), cur (hole column to light) }
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1024, h = 1024;
    g.fillStyle = "#10142a"; g.fillRect(0, 0, w, h); g.fillStyle = o.flash ? "#ff4d6d" : "#ffd23f"; g.fillRect(0, 0, w, 150);
    g.font = "400 100px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#10142a"; g.fillText(o.title || "LEADERBOARD", w / 2, 82);
    g.font = "700 40px 'Chakra Petch', monospace"; g.fillStyle = "#8a92b8"; g.fillText(o.sub || "12 HOLES · PAR 35", w / 2, 196);
    rows.forEach((r, j) => { const y0 = 240 + j * 390, show = clamp((o.k ?? 1) * rows.length - j); if (show <= 0) return; g.globalAlpha = show;
      if (j === o.hi) { g.fillStyle = "rgba(255,210,63,.25)"; g.fillRect(12, y0, w - 24, 370); }
      g.fillStyle = r.col; g.fillRect(24, y0 + 24, 26, 170); g.textAlign = "left"; g.fillStyle = "#ffffff"; g.font = "400 112px Bungee, 'Luckiest Guy', sans-serif"; g.fillText(r.name, 76, y0 + 116);
      if (r.total != null) { g.textAlign = "right"; g.font = "700 190px 'Chakra Petch', monospace"; g.fillStyle = "#7cf2ff"; g.fillText(String(r.total), w - (r.extra ? 150 : 40), y0 + 112);
        if (r.extra) { g.font = "400 80px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "#7ad8ff"; g.fillText(r.extra, w - 24, y0 + 112); } }
      // the card strip (like the game's: green under par, red over)
      const cw = 78, x0 = (w - cw * 12) / 2; for (let i = 0; i < 12; i++) { const x = x0 + i * cw, c = r.cards[i], d = c != null ? c - HOLES[i].par : null;
        g.fillStyle = o.cur === i ? "rgba(255,210,63,.55)" : "rgba(255,255,255,.1)"; g.beginPath(); g.roundRect(x + 4, y0 + 240, cw - 8, 92, 12); g.fill();
        g.textAlign = "center"; g.font = "700 26px 'Chakra Petch', monospace"; g.fillStyle = "#8a92b8"; g.fillText(String(i + 1), x + cw / 2, y0 + 224);
        if (c != null) { g.font = "700 62px 'Chakra Petch', monospace"; g.fillStyle = d < 0 ? "#5fe08a" : d > 0 ? "#ff9a8a" : "#ffffff"; g.fillText(String(c), x + cw / 2, y0 + 290); } }
      g.globalAlpha = 1; });
    boardTex.needsUpdate = true; };
  // ---- low hills and a ring of cone trees far off
  { const r = rng(33), hm = std("#58b04a", 1), hm2 = std("#4a9e48", 1), tm = std("#2b7e3e", 0.9);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + r() * 0.2, R = 120 + r() * 50, w = 50 + r() * 50, h = 10 + r() * 16; const hill = mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), i % 2 ? hm : hm2, Math.cos(a) * R, -1, Math.sin(a) * R, false);
      hill.scale.set(w, h, w * 0.7); hill.rotation.y = r() * TAU; hill.userData.noInk = true; world.add(hill); }
    const tg = []; for (let i = 0; i < 140; i++) { const a = r() * TAU, R = 48 + r() * 40, s = 1.6 + r() * 2.0, c = new THREE.ConeGeometry(s * 0.8, s * 2.6, 7); c.translate(Math.cos(a) * R, s * 1.3, Math.sin(a) * R); tg.push(c); }
    world.add(mesh(mergeGeometries(tg), tm, 0, 0, 0, false)); }

  // ---- particles (filled every frame by the film): sparks (additive), drops (water), dust (sand)
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const sparks = pool(3000, new THREE.PointsMaterial({ size: 0.06, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
  const drops = pool(1500, new THREE.PointsMaterial({ size: 0.05, map: dot, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
  // a ball trail: a flat fading ribbon on the fairway (the game's: white, or gold for Gold Rush)
  const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(400 * 3), 3)); trailGeo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(400 * 4), 4)); trailGeo.setDrawRange(0, 0);
  const trailM = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); trailM.frustumCulled = false; trailM.userData.noInk = true; trailM.renderOrder = 4; scene.add(trailM);
  // pts: [Vector3 ground points, oldest first], col: [r,g,b], a: peak alpha, w: width (m)
  const trail = (pts, col = [1, 1, 1], a = 0.45, w = BRM * 1.5) => { const P = trailGeo.attributes.position, C = trailGeo.attributes.color; let k = 0; const n = Math.min(pts.length, 60);
    for (let i = pts.length - n + 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i]; const dx = p1.x - p0.x, dz = p1.z - p0.z, l = Math.hypot(dx, dz); if (l < 1e-5) continue;
      const f0 = (i - (pts.length - n)) / n, f1 = (i + 1 - (pts.length - n)) / n, nx0 = -dz / l * w * f0 / 2, nz0 = dx / l * w * f0 / 2, nx1 = -dz / l * w * f1 / 2, nz1 = dx / l * w * f1 / 2, y = FY + 0.006;
      const q = [[p0.x + nx0, p0.z + nz0, f0], [p1.x + nx1, p1.z + nz1, f1], [p1.x - nx1, p1.z - nz1, f1], [p0.x + nx0, p0.z + nz0, f0], [p1.x - nx1, p1.z - nz1, f1], [p0.x - nx0, p0.z - nz0, f0]];
      for (const [x, z, f] of q) { if (k >= 396) break; P.setXYZ(k, x, y, z); C.setXYZW(k, col[0], col[1], col[2], a * f); k++; } }
    P.needsUpdate = true; C.needsUpdate = true; trailGeo.setDrawRange(0, k); };

  function focus(p, rad = 12) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  // the moving parts at game clock t (per hole), and the water and slope arrows drifting
  const animate = (t, holeT = {}) => { holes.forEach((h) => { const ht = holeT[h.hi] ?? t;
    h.spinners.forEach(({ s, bar }) => { bar.rotation.y = -(ht * s[3]); });
    h.movers.forEach(({ m, g }) => { const r = moverRect(m, ht), c = h.P(r[0] + r[2] / 2, r[1] + r[3] / 2, 0); g.position.set(c.x, 0, c.z); });
    h.waters.forEach(({ t: tx }) => { tx.offset.set(t * 0.08, Math.sin(t * 0.7) * 0.05); });
    h.slopes.forEach(({ t: tx, a }) => { tx.offset.set((-t * 40 / 90) % 1, 0); });
    h.portals.forEach((pp) => pp.forEach(({ rings, gl }, j) => { rings.forEach((m, k) => m.scale.setScalar(1 + Math.sin(t * 4 + k) * 0.08)); gl.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + j); }));
    h.flag.userData.cloth.rotation.y = Math.sin(t * 2.4 + h.hi) * 0.25; }); };
  focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, animate, holes, board, sparks, drops, trail, hw };
}
