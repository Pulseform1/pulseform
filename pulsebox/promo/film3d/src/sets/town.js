// MILLBROOK: a little storybook mountain town, built for "Lights Out at Nine". One main street of cobblestones with
// shops (the bakery, the general store, the sheriff's office, the post office, the diner, the hardware store) and
// houses, Grandma's house with its porch, the town hall with a clock tower at the end of the street, lamp posts,
// trees, hills and mountains. Real CC0 Poly Haven textures (cobblestones, plaster, roof tiles, planks) and skies give
// it soft, believable light; the shapes stay simple and cartoony. Three moods: a golden afternoon, dusk, and night,
// where every window and lamp can be switched off one by one. Grandma's upstairs bedroom and Milo's window are real
// openings with rooms behind them.
import * as THREE from "three";
import { pbr, model, hdri, canvas, ctex, V, clamp, lerp } from "./kit.js";
import { makeFolk, CAST, TOWNSFOLK } from "./folk.js";

const TAU = Math.PI * 2;
// world-scale UVs from position + normal (so every texture tiles at the same real size, whatever the shape)
export function worldUV(geo, size = 2) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v; if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u / size; uv[i * 2 + 1] = v / size;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return geo;
}
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });

// a painted wooden sign (Nunito, cream on a colour, with a border)
export function signTex(text, { bg = "#2f4a3a", fg = "#fff4d6", w = 1024, h = 256, font = "900", px = 150, border = "#e9c46a", radius = 40 } = {}) {
  const c = canvas(w, h), g = c.getContext("2d");
  g.fillStyle = bg; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, radius); g.fill();
  g.strokeStyle = border; g.lineWidth = 12; g.beginPath(); g.roundRect(26, 26, w - 52, h - 52, radius * 0.7); g.stroke();
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let s = px; g.font = `${font} ${s}px Nunito, sans-serif`;
  while (g.measureText(text).width > w - 120 && s > 30) { s -= 4; g.font = `${font} ${s}px Nunito, sans-serif`; }
  g.fillText(text, w / 2, h / 2 + s * 0.04);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  return ctex(c);
}
function stripeTex(a, b, n = 8) { const c = canvas(512, 256), g = c.getContext("2d"); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * 512) / n, 0, 512 / n + 1, 256); } g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, 220, 512, 36); return ctex(c); }

// the race on everyone's screen (Hyperlane): a neon road, two cars, the lap counter
export function drawRace(g, W, H, { t = 0, a = 0, b = 0, lap = 3, names = ["GRANNY_G", "MILO"], view = "both", finish = 0, palette = 0 } = {}) {
  const hz = H * 0.42, sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, ["#1a0b3d", "#06223d", "#2a0b2a"][palette % 3]); sky.addColorStop(1, ["#ff5fa8", "#3de0ff", "#ffb03d"][palette % 3]);
  g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  g.fillStyle = "#ffd65a"; g.beginPath(); g.arc(W / 2, hz, H * 0.2, Math.PI, 0); g.fill();
  g.fillStyle = "#1a0b3d"; for (let i = 0; i < 6; i++) g.fillRect(0, hz - H * 0.17 + i * H * 0.03, W, H * 0.008 + i * 1.5);
  g.fillStyle = "#120a22"; for (let i = 0; i < 14; i++) { const x = (i / 14) * W, h = H * (0.05 + ((i * 37) % 11) / 90); g.fillRect(x, hz - h, W / 16, h); }
  g.fillStyle = "#0c0716"; g.fillRect(0, hz, W, H - hz);
  // the road in perspective
  const cx = W / 2 + Math.sin(t * 0.9) * W * 0.06, top = W * 0.04, bot = W * 0.95;
  g.fillStyle = "#1d1530"; g.beginPath(); g.moveTo(cx - top, hz); g.lineTo(cx + top, hz); g.lineTo(W / 2 + bot / 2, H); g.lineTo(W / 2 - bot / 2, H); g.fill();
  g.strokeStyle = "#ff3df0"; g.lineWidth = W * 0.008; g.beginPath(); g.moveTo(cx - top, hz); g.lineTo(W / 2 - bot / 2, H); g.moveTo(cx + top, hz); g.lineTo(W / 2 + bot / 2, H); g.stroke();
  g.fillStyle = "#3de0ff";
  for (let k = 0; k < 12; k++) { const f = ((k / 12 + t * 1.6) % 1), y = hz + (H - hz) * f * f, w2 = W * 0.004 + W * 0.012 * f * f, x = lerp(cx, W / 2, f * f); g.fillRect(x - w2 / 2, y, w2, (H - hz) * 0.04 * f + 1); }
  // cars: position along the screen from their gap (a, b = metres ahead of the camera car)
  const car = (rel, lane, col, name, me) => {
    const d = clamp(0.95 - rel * 0.09, 0.08, 1.05), y = hz + (H - hz) * d * d * 0.92, s = 0.25 + d * d * 0.85, x = lerp(cx, W / 2, d * d) + lane * W * 0.18 * d * d;
    g.save(); g.translate(x, y); g.scale(s, s);
    g.shadowColor = col; g.shadowBlur = 30; g.fillStyle = col; g.beginPath(); g.roundRect(-W * 0.1, -H * 0.07, W * 0.2, H * 0.08, W * 0.02); g.fill();
    g.shadowBlur = 0; g.fillStyle = "#0b0716"; g.beginPath(); g.roundRect(-W * 0.06, -H * 0.11, W * 0.12, H * 0.05, W * 0.015); g.fill();
    g.fillStyle = "#ffffff"; g.fillRect(-W * 0.085, -H * 0.04, W * 0.035, H * 0.012); g.fillRect(W * 0.05, -H * 0.04, W * 0.035, H * 0.012);
    g.font = `900 ${Math.round(H * 0.06)}px Nunito, sans-serif`; g.textAlign = "center"; g.fillStyle = me ? "#ffffff" : col; g.fillText(name, 0, -H * 0.15);
    g.restore();
  };
  const cols = ["#ff4fa3", "#3df0ff"];
  if (view === "both") { const back = Math.min(a, b) - 1; const items = [[a - back, -0.5, cols[0], names[0]], [b - back, 0.5, cols[1], names[1]]].sort((p, q) => q[0] - p[0]); items.forEach((c) => car(c[0], c[1], c[2], c[3], false)); }
  else { const me = view === "a" ? 0 : 1, other = 1 - me, rel = (me ? a - b : b - a) + 0.2; car(rel + 0.9, me ? -0.5 : 0.5, cols[other], names[other], false); car(0.15, 0, cols[me], names[me], true); }
  // HUD
  g.font = `900 ${Math.round(H * 0.075)}px Nunito, sans-serif`; g.textAlign = "left"; g.fillStyle = "#ffffff"; g.fillText(`LAP ${lap}/3`, W * 0.04, H * 0.11);
  g.textAlign = "right"; g.fillStyle = "#c6ff3d"; g.fillText("HYPERLANE", W * 0.96, H * 0.11);
  if (finish > 0) { g.globalAlpha = clamp(finish); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, W, H); g.font = `900 ${Math.round(H * 0.16)}px Nunito, sans-serif`; g.textAlign = "center"; g.fillStyle = "#ffd65a"; g.fillText("FINISH!", W / 2, H * 0.55); g.globalAlpha = 1; }
}
export function raceScreen(W = 768, H = 432) { const c = canvas(W, H), g = c.getContext("2d"), tex = ctex(c); return { c, g, tex, draw(o) { drawRace(g, W, H, o); tex.needsUpdate = true; } }; }

// ------------------------------------------------------------------ buildings
function windowShape(sh, x, y, w, h) { const p = new THREE.Path(); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.lineTo(x, y); sh.holes.push(p); }
// one building facing the street. side: -1 = north row (front faces +z), +1 = south row (front faces -z)
function building(M, o) {
  const g = new THREE.Group(), w = o.w ?? 7, d = o.d ?? 8, fl = o.floors ?? 2, H = fl * 3.1 + 0.4, wall = o.wallMat;
  // the front wall, with real openings
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, H); sh.lineTo(-w / 2, H); sh.lineTo(-w / 2, 0);
  const wins = [], cols = o.cols ?? 3;
  const door = o.door ?? { x: o.shop ? -w * 0.28 : 0, w: 1.2, h: 2.3 };
  for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) {
    const wx = (-w / 2) + (w / (cols)) * (c + 0.5);
    if (f === 0 && o.shop) continue;
    if (f === 0 && Math.abs(wx - door.x) < door.w / 2 + (o.winW ?? 1.1) / 2 + 0.15) continue;
    const ww = o.winW ?? 1.1, wh = o.winH ?? 1.5, wy = f * 3.1 + 0.95;
    wins.push({ x: wx, y: wy, w: ww, h: wh, f, c }); windowShape(sh, wx - ww / 2, wy, ww, wh);
  }
  if (o.shop) { const sx = door.x + door.w / 2 + 0.3, sw = w / 2 - 0.5 - sx; wins.push({ x: sx + sw / 2, y: 0.7, w: sw, h: 1.9, f: 0, shop: true }); windowShape(sh, sx, 0.7, sw, 1.9); }
  windowShape(sh, door.x - door.w / 2, 0.15, door.w, door.h);
  const front = new THREE.Mesh(worldUV(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }), 2.2), wall); front.castShadow = front.receiveShadow = true; g.add(front);
  // sides and back (hollow box)
  const side = (x) => { const m = mesh(worldUV(new THREE.BoxGeometry(0.25, H, d), 2.2), wall, x, H / 2, -d / 2 + 0.25); g.add(m); };
  side(-w / 2 + 0.125); side(w / 2 - 0.125);
  g.add(mesh(worldUV(new THREE.BoxGeometry(w, H, 0.25), 2.2), wall, 0, H / 2, -d + 0.375));
  g.add(mesh(new THREE.BoxGeometry(w - 0.3, 0.2, d), std(0x1a1612), 0, H - 0.1, -d / 2 + 0.25, false));
  // trim: base and corner boards, a cornice
  const trim = std(o.trim ?? 0xf4ecdc, 0.7);
  g.add(mesh(new THREE.BoxGeometry(w + 0.1, 0.35, 0.35), std(0x6a5a4a, 0.9), 0, 0.17, 0.12));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.22, H, 0.32), trim, s * (w / 2 - 0.05), H / 2, 0.14));
  g.add(mesh(new THREE.BoxGeometry(w + 0.4, 0.3, 0.5), trim, 0, H + 0.05, 0.15));
  if (fl > 1) g.add(mesh(new THREE.BoxGeometry(w + 0.1, 0.16, 0.32), trim, 0, 3.1 + 0.15, 0.15));
  // glass (each building has its own lit-window material, so lights can go out one by one)
  const lit = new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.15, metalness: 0.3, emissive: new THREE.Color(o.glow ?? 0xffc477), emissiveIntensity: 0 });
  const frameM = std(o.frame ?? 0xf8f4ea, 0.6);
  const glassOf = [];
  wins.forEach((wn) => {
    const open = o.open && o.open.find((q) => q.f === wn.f && q.c === wn.c);
    const gl = mesh(new THREE.PlaneGeometry(wn.w, wn.h), lit, wn.x, wn.y + wn.h / 2, open ? -0.6 : 0.1, false); gl.visible = !open; g.add(gl); glassOf.push(gl);
    // frame, mullions, sill, shutters
    const fr = new THREE.Group(); fr.position.set(wn.x, wn.y, 0.2);
    for (const [x, y, ww, hh] of [[0, -0.06, wn.w + 0.24, 0.12], [0, wn.h + 0.06, wn.w + 0.24, 0.14], [-wn.w / 2 - 0.06, wn.h / 2, 0.12, wn.h], [wn.w / 2 + 0.06, wn.h / 2, 0.12, wn.h]]) fr.add(mesh(new THREE.BoxGeometry(ww, hh, 0.14), frameM, x, y, 0));
    if (!open) { fr.add(mesh(new THREE.BoxGeometry(0.05, wn.h, 0.06), frameM, 0, wn.h / 2, -0.06, false)); fr.add(mesh(new THREE.BoxGeometry(wn.w, 0.05, 0.06), frameM, 0, wn.h * (wn.shop ? 0.7 : 0.5), -0.06, false)); }
    fr.add(mesh(new THREE.BoxGeometry(wn.w + 0.4, 0.08, 0.3), frameM, 0, -0.12, 0.08));
    if (o.shutters && !wn.shop) for (const s of [-1, 1]) fr.add(mesh(new THREE.BoxGeometry(wn.w * 0.48, wn.h, 0.05), std(o.shutters, 0.7), s * (wn.w * 0.78), wn.h / 2, -0.02));
    if (wn.f > 0 && o.boxes) { fr.add(mesh(new THREE.BoxGeometry(wn.w + 0.1, 0.25, 0.28), std(0x7a4a2a), 0, -0.3, 0.2)); for (let k = 0; k < 5; k++) fr.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), std([0xff5a7a, 0xffd23d, 0xff8a3d][k % 3], 0.7), -wn.w / 2 + 0.1 + k * (wn.w / 4.5), -0.12, 0.25)); }
    g.add(fr);
  });
  // door
  const dm = std(o.doorColor ?? 0x7a3a2a, 0.55), dg = new THREE.Group(); dg.position.set(door.x - door.w / 2 + 0.03, 0.15, 0.08); g.add(dg);
  const leaf = mesh(new THREE.BoxGeometry(door.w - 0.06, door.h - 0.03, 0.08), dm, (door.w - 0.06) / 2, door.h / 2, 0); dg.add(leaf);
  leaf.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xd8b04a, 0.3, { metalness: 0.8 }), door.w * 0.36, -0.05, 0.07));
  if (o.shop) leaf.add(mesh(new THREE.PlaneGeometry(door.w * 0.6, door.h * 0.35), lit, 0, door.h * 0.18, 0.045, false));
  g.add(mesh(new THREE.BoxGeometry(door.w + 0.3, 0.16, 0.3), frameM, door.x, door.h + 0.22, 0.2));
  g.add(mesh(new THREE.BoxGeometry(door.w + 0.5, 0.15, 0.6), std(0x8a8078, 0.9), door.x, 0.075, 0.45));
  // roof
  if (o.roof === "gable") {
    const rh = o.roofH ?? 2.2, rs = new THREE.Shape(); rs.moveTo(-d / 2 - 0.6, 0); rs.lineTo(d / 2 + 0.6, 0); rs.lineTo(0, rh); rs.lineTo(-d / 2 - 0.6, 0);
    const rg = worldUV(new THREE.ExtrudeGeometry(rs, { depth: w + 0.6, bevelEnabled: false }), 1.6), r = new THREE.Mesh(rg, o.roofMat);
    r.rotation.y = -Math.PI / 2; r.position.set(w / 2 + 0.3, H + 0.15, -d / 2 + 0.25); r.castShadow = r.receiveShadow = true; g.add(r);
    if (o.chimney) g.add(mesh(worldUV(new THREE.BoxGeometry(0.8, 2, 0.8), 1), M.brick, w * 0.28, H + rh * 0.6 + 0.5, -d * 0.6));
  } else {   // a tall false front with the shop's name, the old-town way
    const fh = o.falseH ?? 1.4, fm = worldUV(new THREE.BoxGeometry(w, fh, 0.25), 2.2);
    const ff = mesh(fm, wall, 0, H + fh / 2, 0.125); g.add(ff);
    g.add(mesh(new THREE.BoxGeometry(w + 0.4, 0.22, 0.45), trim, 0, H + fh + 0.1, 0.15));
  }
  // the sign and the awning
  if (o.sign) {
    const sw = o.signW ?? Math.min(w - 1, 5.2), shh = sw / 4, y = o.roof === "gable" ? (fl > 1 ? 3.1 - 0.45 : 2.75) : H + 0.65;
    const s = mesh(new THREE.PlaneGeometry(sw, shh), new THREE.MeshStandardMaterial({ map: signTex(o.sign, o.signStyle), roughness: 0.6 }), o.signX ?? 0, y, 0.3, false); g.add(s);
  }
  if (o.awning) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.06, 1.6), new THREE.MeshStandardMaterial({ map: stripeTex(o.awning[0], o.awning[1], 14), roughness: 0.85 }));
    aw.position.set(0, 2.8, 0.95); aw.rotation.x = 0.32; aw.castShadow = true; g.add(aw);
    const val = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.28, 0.04), new THREE.MeshStandardMaterial({ map: stripeTex(o.awning[0], o.awning[1], 14), roughness: 0.85 })); val.position.set(0, 2.42, 1.72); g.add(val);
  }
  g.position.set(o.x, 0, o.side * 6.5); g.rotation.y = o.side < 0 ? 0 : Math.PI;
  return { group: g, lit, wins, glassOf, door: dg, H, w, d };
}

// a cartoon tree / bush
function treeKit() {
  const trunk = new THREE.CylinderGeometry(0.16, 0.24, 2.2, 8), blob = new THREE.IcosahedronGeometry(1, 2);
  const tm = std(0x6b4a32, 0.9), lm = std(0x5f9a45, 0.85), lm2 = std(0x4a8a3c, 0.85), lm3 = std(0x7aae4f, 0.85);
  return { trunk, blob, tm, leaves: [lm, lm2, lm3] };
}

// ------------------------------------------------------------------ the town
export async function createTown(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.1, 900);
  const M = {
    cobble: pbr("cobblestone_floor_08", [1, 1], { color: 0xd8d0c4 }), pave: pbr("rectangular_paving", [1, 1], { color: 0xe6ddd0 }),
    grass: pbr("sparse_grass", [1, 1], { color: 0xb8d890 }), brick: pbr("brick_wall_02", [1, 1], { color: 0xe0b0a0 }),
    plaster: pbr("white_plaster_02", [1, 1], { color: new THREE.Color().setRGB(1.3, 1.3, 1.3) }), yellow: pbr("yellow_plaster", [1, 1]), blue: pbr("blue_plaster_wall", [1, 1]),
    siding: pbr("weathered_plank_siding", [1, 1], { color: 0xd8c8b0 }), planks: pbr("wood_plank_wall", [1, 1]),
    slate: pbr("red_slate_roof_tiles_01", [1, 1]), clay: pbr("clay_roof_tiles_02", [1, 1]), roofPl: pbr("roof_planks", [1, 1], { color: 0x9a8a7a }),
  };
  for (const k of Object.keys(M)) { const m = M[k]; for (const t of [m.map, m.normalMap, m.roughnessMap, m.aoMap]) if (t) t.repeat.set(1, 1); m.normalScale = new THREE.Vector2(0.7, 0.7); }
  const tint = (base, color) => { const m = base.clone(); m.color = new THREE.Color(color); return m; };

  // sky + light
  const skies = {
    day: await hdri(renderer, scene, "qwantani_late_afternoon_puresky_2k.hdr"), dusk: await hdri(renderer, scene, "qwantani_dusk_2_puresky_2k.hdr"), night: await hdri(renderer, scene, "qwantani_night_puresky_2k.hdr"),
  };
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 160; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7a6a50, 0.35); scene.add(hemi);
  scene.fog = new THREE.Fog(0xc9dbe8, 60, 260);

  // ground: grass everywhere, the cobbled street, sidewalks
  const ground = mesh(worldUV(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), 3), M.grass, 0, 0, 0, false); scene.add(ground);
  const road = mesh(worldUV(new THREE.PlaneGeometry(90, 8).rotateX(-Math.PI / 2), 2.4), M.cobble, -15, 0.02, 0, false); scene.add(road);
  const plaza = mesh(worldUV(new THREE.PlaneGeometry(24, 30).rotateX(-Math.PI / 2), 2.4), M.cobble, 36, 0.025, 0, false); scene.add(plaza);
  for (const s of [-1, 1]) { const sw = mesh(worldUV(new THREE.BoxGeometry(62, 0.15, 2.5), 1.6), M.pave, -4, 0.075, s * 5.25); scene.add(sw); scene.add(mesh(new THREE.BoxGeometry(62, 0.16, 0.18), std(0xb8b0a4, 0.9), -4, 0.08, s * 4.05)); }

  // buildings
  const B = {};
  const add = (name, o) => { const b = building(M, o); scene.add(b.group); B[name] = b; return b; };
  add("houseNW", { x: -24, side: -1, w: 7, floors: 2, wallMat: tint(M.blue, 0xbfe0f0), roofMat: tint(M.slate, 0x8a8f9a), roof: "gable", shutters: 0x2f5a7a, boxes: true, chimney: true });
  add("bakery", { x: -15.5, side: -1, w: 7.5, floors: 2, wallMat: tint(M.plaster, 0xffc8d4), roofMat: tint(M.clay, 0xd07a6a), roof: "gable", shop: true, sign: "BAKERY", signStyle: { bg: "#b8325a", border: "#ffe7a8" }, awning: ["#ff7aa0", "#fff4ec"], boxes: true, doorColor: 0xb8325a });
  add("store", { x: -7, side: -1, w: 7.5, floors: 2, wallMat: M.siding, roof: "flat", shop: true, sign: "GENERAL STORE", signStyle: { bg: "#2f4a3a" }, awning: ["#2f7a4a", "#f4ecd6"], falseH: 1.6, doorColor: 0x2f4a3a });
  add("sheriff", { x: 1.5, side: -1, w: 7, floors: 1, wallMat: M.brick, roof: "flat", sign: "SHERIFF", signStyle: { bg: "#3a2a1e", fg: "#ffd23d", border: "#ffd23d" }, falseH: 1.8, cols: 2, winW: 1.5, winH: 1.6, doorColor: 0x4a3020, door: { x: 0, w: 1.3, h: 2.4 } });
  add("post", { x: 10, side: -1, w: 7.5, floors: 2, wallMat: tint(M.yellow, 0xffe6a8), roofMat: tint(M.slate, 0x5a7a9a), roof: "gable", sign: "POST OFFICE", signStyle: { bg: "#1f4a8a" }, shutters: 0x1f4a8a, doorColor: 0x1f4a8a });
  add("houseNE", { x: 18.5, side: -1, w: 7, floors: 2, wallMat: tint(M.plaster, 0xfff6e8), roofMat: tint(M.clay, 0xc0584a), roof: "gable", shutters: 0x7a3a3a, boxes: true, chimney: true });
  add("houseSW", { x: -24, side: 1, w: 7, floors: 2, wallMat: tint(M.yellow, 0xffefb8), roofMat: tint(M.slate, 0x6a5a5a), roof: "gable", shutters: 0x4a7a3a, boxes: true });
  const gma = add("grandma", { x: -14, side: 1, w: 9, d: 9, floors: 2, wallMat: tint(M.plaster, 0xfff2e2), roofMat: tint(M.slate, 0x9a4a4a), roof: "gable", shutters: 0x6a4a9a, boxes: true, chimney: true, cols: 3, open: [{ f: 1, c: 1 }, { f: 1, c: 0 }], doorColor: 0x6a4a9a });
  add("diner", { x: -3.5, side: 1, w: 8, floors: 1, wallMat: tint(M.plaster, 0xc8f0e0), roof: "flat", shop: true, sign: "DINER", signStyle: { bg: "#d8323a", fg: "#fff", border: "#fff" }, awning: ["#d8323a", "#ffffff"], falseH: 1.5 });
  add("houseS", { x: 5, side: 1, w: 7, floors: 2, wallMat: tint(M.blue, 0xa8d0f0), roofMat: tint(M.clay, 0xc07050), roof: "gable", shutters: 0xffffff, boxes: true });
  add("hardware", { x: 13, side: 1, w: 7.5, floors: 2, wallMat: M.brick, roof: "flat", shop: true, sign: "HARDWARE", signStyle: { bg: "#8a3a1a" }, falseH: 1.2, awning: ["#3a5a8a", "#e8e0d0"] });
  add("houseSE", { x: 21, side: 1, w: 7, floors: 2, wallMat: tint(M.plaster, 0xffd8b0), roofMat: tint(M.slate, 0x5a6a5a), roof: "gable", shutters: 0x2a4a6a, boxes: true, chimney: true });

  // Grandma's porch (and its roof Milo climbs down), the rocking chair
  const porch = new THREE.Group(); gma.group.add(porch);
  porch.add(mesh(worldUV(new THREE.BoxGeometry(6, 0.3, 2.4), 1.5), M.planks, 0, 0.15, 1.2));
  const pr = mesh(worldUV(new THREE.BoxGeometry(6.4, 0.18, 2.8), 1.5), tint(M.roofPl, 0x9a4a4a), 0, 3.05, 1.35); pr.rotation.x = 0.16; porch.add(pr);
  for (const x of [-2.9, 2.9, -1.0, 1.0].slice(0, 2)) porch.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.9, 10), std(0xf4ecdc), x, 1.6, 2.45));
  for (let k = 0; k < 14; k++) { const x = -2.9 + k * (5.8 / 13); if (Math.abs(x) < 0.8) continue; porch.add(mesh(new THREE.BoxGeometry(0.05, 0.8, 0.05), std(0xf4ecdc), x, 0.7, 2.45)); }
  for (const s of [-1, 1]) porch.add(mesh(new THREE.BoxGeometry(2.1, 0.07, 0.08), std(0xf4ecdc), s * 1.9, 1.1, 2.45));
  // a drainpipe Milo climbs down
  porch.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.4, 8), std(0x8a8a90, 0.4, { metalness: 0.6 }), -4.3, 3.2, 0.35));
  try { const rc = await model("Rockingchair_01"); rc.scale.setScalar(1); rc.position.set(1.8, 0.3, 1.0); rc.rotation.y = Math.PI * 0.85; porch.add(rc); } catch (e) {}
  // the rooms behind the two open upstairs windows: Milo's (left) and Grandma's bedroom (middle)
  const room = (cx, paper) => {
    const r = new THREE.Group(), W2 = 2.9, D = 3.2, H2 = 2.9, y0 = 3.25;
    const c = canvas(256, 256), gg = c.getContext("2d"); gg.fillStyle = paper[0]; gg.fillRect(0, 0, 256, 256); gg.fillStyle = paper[1]; for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { gg.beginPath(); gg.arc(x + ((y / 64) % 2) * 32 + 16, y + 32, 9, 0, TAU); gg.fill(); }
    const pt = ctex(c); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(4, 3);
    const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, side: THREE.BackSide });
    const box = mesh(new THREE.BoxGeometry(W2, H2, D), pm, cx, y0 + H2 / 2, -D / 2 - 0.05, false); r.add(box);
    r.add(mesh(new THREE.PlaneGeometry(W2, D).rotateX(-Math.PI / 2), std(0x7a5a3a, 0.8), cx, y0 + 0.01, -D / 2 - 0.05, false));
    return r;
  };
  const wM = gma.wins.find((q) => q.f === 1 && q.c === 0), wG = gma.wins.find((q) => q.f === 1 && q.c === 1);
  const miloRoom = room(wM.x, ["#3a4a6a", "#4a5a7a"]), gRoom = room(wG.x, ["#e8d8f0", "#d0b8e0"]); gma.group.add(miloRoom, gRoom);
  // Grandma's bed and lamp, and her laptop (for the very end)
  const bed = new THREE.Group(); bed.position.set(wG.x, 3.25, -1.9); gRoom.add(bed);
  bed.add(mesh(new THREE.BoxGeometry(1.9, 0.45, 2.1), std(0x8a5a3a), 0, 0.22, 0));
  bed.add(mesh(new THREE.BoxGeometry(1.95, 0.25, 1.6), std(0xb48ae0, 0.95), 0, 0.55, 0.25));
  bed.add(mesh(new THREE.BoxGeometry(1.95, 1.2, 0.12), std(0x6a4028), 0, 0.6, -1.05));
  bed.add(mesh(new THREE.BoxGeometry(0.8, 0.2, 0.45), std(0xffffff, 0.95), 0, 0.55, -0.7));
  const laptop = new THREE.Group(); laptop.position.set(0, 0.72, 0.15); bed.add(laptop);
  laptop.add(mesh(new THREE.BoxGeometry(0.5, 0.03, 0.34), std(0x2a2a30, 0.4, { metalness: 0.5 })));
  const lapScr = raceScreen(512, 320), lapLid = mesh(new THREE.BoxGeometry(0.5, 0.32, 0.02), std(0x2a2a30, 0.4, { metalness: 0.5 }), 0, 0.16, -0.17); lapLid.rotation.x = -0.25; laptop.add(lapLid);
  const lapFace = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.28), new THREE.MeshBasicMaterial({ map: lapScr.tex })); lapFace.position.set(0, 0, -0.012); lapFace.rotation.y = Math.PI; lapLid.add(lapFace);
  const lapLight = new THREE.PointLight(0x7ae0ff, 0, 3, 1.5); lapLight.position.set(wG.x, 4.3, -1.6); gRoom.add(lapLight);
  laptop.rotation.y = Math.PI;   // screen faces Grandma (who sits at the headboard end)

  // the town hall: columns, steps, double doors, a clock tower
  const hall = new THREE.Group(); hall.position.set(36, 0, 0); hall.rotation.y = -Math.PI / 2; scene.add(hall);   // front faces -x
  const hallWall = M.plaster.clone(); hallWall.color.setRGB(1.55, 1.5, 1.42); const hallTrim = std(0xffffff, 0.6);
  const hb = building(M, { x: 0, side: -1, w: 16, d: 11, floors: 2, wallMat: hallWall, roof: "gable", roofMat: tint(M.slate, 0x4a5a6a), cols: 6, winW: 1.2, winH: 1.9, door: { x: 0, w: 2.4, h: 3.2 }, glow: 0xffd08a, trim: 0xffffff, frame: 0xffffff, doorColor: 0x5a2a1e });
  hb.group.position.set(0, 0, 4.5); hb.group.rotation.y = 0; hall.add(hb.group);
  // the second door leaf (the building made one): split it into two that can open
  const dl = hb.door.children[0]; dl.scale.x = 0.5; dl.position.x = (2.34) / 4;
  const door2 = new THREE.Group(); door2.position.set(1.2 - 0.03, 0.15, 0.08 + 4.5); hall.add(door2);
  const leaf2 = mesh(new THREE.BoxGeometry(1.17, 3.17, 0.08), dl.material, -1.17 / 2, 3.2 / 2, 0); door2.add(leaf2);
  const doorGlow = mesh(new THREE.PlaneGeometry(2.3, 3.1), new THREE.MeshBasicMaterial({ color: 0xffc070 }), 0, 1.7, 4.45, false); hall.add(doorGlow);
  for (let k = 0; k < 3; k++) hall.add(mesh(worldUV(new THREE.BoxGeometry(9, 0.2, 0.6), 1.5), M.pave, 0, 0.1 + k * 0.2, 4.5 + 2.2 - k * 0.6));
  hall.add(mesh(worldUV(new THREE.BoxGeometry(9, 0.6, 1.5), 1.5), M.pave, 0, 0.3, 5.3));
  hall.add(mesh(new THREE.BoxGeometry(9.2, 0.3, 2.6), hallTrim, 0, 6.65, 5.6));
  const ped = new THREE.Shape(); ped.moveTo(-4.8, 0); ped.lineTo(4.8, 0); ped.lineTo(0, 1.6); ped.lineTo(-4.8, 0);
  hall.add(mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.4, bevelEnabled: false }), hallTrim, 0, 6.8, 6.55));
  for (const x of [-3.9, -1.5, 1.5, 3.9]) { hall.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.3, 18), hallTrim, x, 3.45, 6.4)); hall.add(mesh(new THREE.BoxGeometry(0.8, 0.25, 0.8), hallTrim, x, 0.75, 6.4)); }
  hall.add(mesh(new THREE.PlaneGeometry(4.6, 0.9), new THREE.MeshStandardMaterial({ map: signTex("TOWN HALL", { bg: "#1e3a5a", border: "#ffd65a" }), roughness: 0.6 }), 0, 4.15, 4.81, false));
  // tower
  const tw = new THREE.Group(); tw.position.set(0, 6.6, -1.2); hall.add(tw);
  tw.add(mesh(worldUV(new THREE.BoxGeometry(3.4, 5.2, 3.4), 2.2), hallWall, 0, 2.6 + 2.2, 0));
  tw.add(mesh(new THREE.BoxGeometry(3.7, 0.3, 3.7), hallTrim, 0, 7.55, 0));
  for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) tw.add(mesh(new THREE.BoxGeometry(0.35, 2.2, 0.35), hallTrim, x, 8.8, z));
  const bell = mesh(new THREE.LatheGeometry([[0, 0.7], [0.25, 0.68], [0.35, 0.5], [0.45, 0.15], [0.6, 0], [0.55, -0.03], [0, -0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 24), std(0xc89a3a, 0.35, { metalness: 0.8 }), 0, 8.3, 0); tw.add(bell);
  tw.add(mesh(new THREE.BoxGeometry(3.7, 0.3, 3.7), hallTrim, 0, 9.95, 0));
  const spire = mesh(new THREE.ConeGeometry(2.7, 3.6, 4), tint(M.slate, 0x4a5a6a), 0, 11.9, 0); spire.rotation.y = Math.PI / 4; tw.add(spire);
  tw.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), std(0x333333), 0, 14.4, 0));
  const flag = mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ color: 0xe8323a, side: THREE.DoubleSide }), 0.45, 14.9, 0); tw.add(flag);
  // the clock face (front, towards the street)
  const cface = canvas(512, 512), cg = cface.getContext("2d");
  cg.fillStyle = "#fffaf0"; cg.beginPath(); cg.arc(256, 256, 250, 0, TAU); cg.fill(); cg.lineWidth = 18; cg.strokeStyle = "#1e2a3a"; cg.stroke();
  cg.fillStyle = "#1e2a3a"; cg.font = "900 64px Nunito, sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle";
  for (let h = 1; h <= 12; h++) { const a = (h / 12) * TAU - Math.PI / 2; cg.fillText(String(h), 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); }
  for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU; cg.fillRect(256 + Math.cos(a) * 228 - 3, 256 + Math.sin(a) * 228 - 3, 6, 6); }
  const clockGlowM = new THREE.MeshStandardMaterial({ map: ctex(cface), roughness: 0.5, emissive: 0xfff0c8, emissiveMap: ctex(cface), emissiveIntensity: 0 });
  const clock = new THREE.Group(); clock.position.set(0, 4.9 + 1.2, 1.72); tw.add(clock);
  clock.add(mesh(new THREE.CircleGeometry(1.25, 48), clockGlowM, 0, 0, 0.01, false));
  clock.add(mesh(new THREE.TorusGeometry(1.27, 0.08, 10, 48), std(0xc89a3a, 0.35, { metalness: 0.8 }), 0, 0, 0.02));
  const handM = std(0x1e2a3a, 0.5); const hHour = new THREE.Group(), hMin = new THREE.Group(); clock.add(hHour, hMin);
  hHour.add(mesh(new THREE.BoxGeometry(0.11, 0.62, 0.04), handM, 0, 0.27, 0.06, false)); hMin.add(mesh(new THREE.BoxGeometry(0.07, 0.95, 0.04), handM, 0, 0.43, 0.09, false));
  clock.add(mesh(new THREE.SphereGeometry(0.08, 12, 8), handM, 0, 0, 0.1));
  const setClock = (h, m) => { hMin.rotation.z = -(m / 60) * TAU; hHour.rotation.z = -(((h % 12) + m / 60) / 12) * TAU; };
  setClock(4, 10);

  // lamp posts (and their warm glow)
  const lampM = std(0x23352c, 0.5, { metalness: 0.4 }), bulbM = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc070, emissiveIntensity: 0 });
  const lamps = [];
  const lamp = (x, z) => {
    const l = new THREE.Group(); l.position.set(x, 0.15, z); scene.add(l);
    l.add(mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.5, 10), lampM, 0, 0.25, 0)); l.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 10), lampM, 0, 2, 0));
    l.add(mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.1, 4), lampM, 0, 3.72, 0)); const bm = bulbM.clone(); l.userData.bulb = bm; const b = mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.4, 4), bm, 0, 3.96, 0, false); l.add(b);
    l.add(mesh(new THREE.ConeGeometry(0.26, 0.26, 4), lampM, 0, 4.28, 0)); l.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), lampM, 0, 4.44, 0));
    lamps.push(l); return l;
  };
  for (let x = -26; x <= 24; x += 8) { lamp(x, -4.4); lamp(x + 4, 4.4); }
  const lampLights = [0, 1, 2, 3].map(() => { const p = new THREE.PointLight(0xffb060, 0, 14, 1.6); scene.add(p); return p; });

  // props from Poly Haven
  const place = async (id, x, z, ry = 0, s = 1) => { try { const m = await model(id); m.position.set(x, 0.15, z); m.rotation.y = ry; m.scale.setScalar(s); scene.add(m); return m; } catch (e) { return null; } };
  await place("wooden_barrels_01", -9.6, -5.6, 0.3); await place("wooden_crate_01", -4.2, -5.7, 0.5); await place("wooden_crate_01", -3.6, -5.8, 1.2, 0.8);
  await place("potted_plant_02", -12.4, -5.8); await place("potted_plant_02", -18.6, -5.8); await place("planter_box_01", 7.5, -5.7); await place("planter_box_01", 12.6, -5.7);
  await place("painted_wooden_bench", 4.4, 5.6, Math.PI); await place("fire_hydrant", -1.6, -4.6); await place("wooden_bucket_01", -8.9, -5.9);
  await place("painted_wooden_bench", 26, -6, 0); await place("potted_plant_02", 30.5, -5.2); await place("potted_plant_02", 30.5, 5.2);

  // trees, hills, mountains
  const T = treeKit(), trees = []; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tree = (x, z, k = 1) => { trees.push([x, z, k * (0.8 + r() * 0.5), r()]); };
  for (let x = -40; x <= 44; x += 3.2) for (const sd of [-1, 1]) { const z = sd * (17 + r() * 10); tree(x + r() * 2, z, 1.2); if (r() < 0.6) tree(x + r() * 2, sd * (30 + r() * 25), 1.6); }
  for (const [x, z] of [[-30, -8], [-31, 8], [27.5, -10.5], [27.5, 10.5], [-33, -2.5], [-33, 3]]) tree(x, z, 1.1);
  const nT = trees.length, trI = new THREE.InstancedMesh(T.trunk, T.tm, nT), lvs = T.leaves.map((m) => new THREE.InstancedMesh(T.blob, m, nT * 2));
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(); const cnt = [0, 0, 0];
  trees.forEach(([x, z, k, rr], i) => {
    mtx.compose(V(x, 1.1 * k, z), q.identity(), sv.set(k, k, k)); trI.setMatrixAt(i, mtx);
    for (let b = 0; b < 2; b++) { const li = (i + b) % 3, m = lvs[li]; const rad = (1.2 + rr * 0.5) * k * (b ? 0.75 : 1); mtx.compose(V(x + (b ? 0.6 : -0.2) * k, (2.6 + b * 1.1 + rr * 0.4) * k, z + (b ? -0.3 : 0.2) * k), q.setFromEuler(new THREE.Euler(rr, rr * 3, 0)), sv.set(rad, rad * 0.9, rad)); if (cnt[li] < nT * 2) m.setMatrixAt(cnt[li]++, mtx); }
  });
  trI.castShadow = true; scene.add(trI); lvs.forEach((m, i) => { m.count = cnt[i]; m.castShadow = true; m.receiveShadow = true; scene.add(m); });
  const hillM = std(0x86b060, 0.95), hillM2 = std(0x6a9a52, 0.95);
  for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, R = 95 + r() * 30; const h = mesh(new THREE.SphereGeometry(1, 24, 12), k % 2 ? hillM : hillM2, Math.cos(a) * R, -6, Math.sin(a) * R, false); h.scale.set(30 + r() * 20, 14 + r() * 10, 30 + r() * 20); scene.add(h); }
  const mtM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const mountain = (rad, hgt, seed) => {
    const geo = new THREE.ConeGeometry(rad, hgt, 72, 18, true), p = geo.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), f = (y + hgt / 2) / hgt;
      const n = Math.sin(a * 3 + seed) * 0.16 + Math.sin(a * 7 + seed * 2) * 0.08 + Math.sin(a * 13 + seed * 3) * 0.04 + Math.sin(f * 9 + a * 5) * 0.05;
      const k = 1 + n * (0.3 + f); p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y * (1 - (1 - f) * 0.15) - Math.pow(Math.max(0, f - 0.85), 2) * hgt * 1.5);
      if (f > 0.68 + n * 0.3) c.set(0xf2f5fa); else c.set(0x6f8a9a).lerp(new THREE.Color(0x5a7a5a), clamp(1 - f * 1.6));
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
  };
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + r() * 0.3, R = 230 + r() * 70, hgt = 80 + r() * 70; const m = mesh(mountain(60 + r() * 30, hgt, k * 1.7), mtM, Math.cos(a) * R, hgt / 2 - 10, Math.sin(a) * R, false); m.rotation.y = r() * TAU; scene.add(m); }
  // cartoon clouds
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 }), cloudG = new THREE.SphereGeometry(1, 16, 12), clouds = new THREE.Group(); scene.add(clouds);
  for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU + r(), R = 170 + r() * 90, cg2 = new THREE.Group(); cg2.position.set(Math.cos(a) * R, 70 + r() * 50, Math.sin(a) * R); cg2.lookAt(0, cg2.position.y, 0);
    for (let b = 0; b < 6; b++) { const m = new THREE.Mesh(cloudG, cloudM); const s2 = 7 + r() * 8; m.position.set((b - 2.5) * 8 + r() * 4, r() * 4 - (Math.abs(b - 2.5) * 1.5), r() * 4); m.scale.set(s2 * 1.3, s2 * 0.8, s2); cg2.add(m); } clouds.add(cg2); }

  // the town sign at the edge of town, and a moving truck outside Grandma's
  const ts = new THREE.Group(); ts.position.set(-31, 0, -5.8); ts.rotation.y = Math.PI / 2 - 0.3; scene.add(ts);
  for (const x of [-1.3, 1.3]) ts.add(mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), std(0x6b4a32), x, 1.1, 0));
  ts.add(mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshStandardMaterial({ map: signTex("MILLBROOK  ·  POP. 212", { bg: "#2f5a3a", w: 1024, h: 420, px: 110 }), roughness: 0.6, side: THREE.DoubleSide }), 0, 1.75, 0.09, false));
  const truck = new THREE.Group(); truck.position.set(-14.5, 0, 2.2); scene.add(truck);
  const tc = canvas(1024, 512), tg = tc.getContext("2d"); tg.fillStyle = "#f4f0e8"; tg.fillRect(0, 0, 1024, 512); tg.fillStyle = "#e86a3a"; tg.fillRect(0, 380, 1024, 50); tg.font = "900 150px Nunito, sans-serif"; tg.textAlign = "center"; tg.fillText("MOVING", 512, 250); tg.font = "900 50px Nunito, sans-serif"; tg.fillStyle = "#3a3a44"; tg.fillText("SAFE · FRIENDLY · ON TIME", 512, 330);
  truck.add(mesh(new THREE.BoxGeometry(5, 2.6, 2.3), [std(0xf4f0e8), std(0xf4f0e8), std(0xf4f0e8), std(0xf4f0e8), new THREE.MeshStandardMaterial({ map: ctex(tc), roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: ctex(tc), roughness: 0.7 })], 0, 1.85, 0));
  truck.add(mesh(new THREE.BoxGeometry(1.8, 1.9, 2.2), std(0xe86a3a, 0.45), 3.4, 1.5, 0)); truck.add(mesh(new THREE.BoxGeometry(0.05, 0.8, 1.9), std(0x203040, 0.1, { metalness: 0.5 }), 4.31, 1.95, 0));
  for (const [x, z] of [[-1.6, -1.15], [-1.6, 1.15], [3.3, -1.15], [3.3, 1.15]]) { const w2 = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 18), std(0x1a1a1e, 0.8), x, 0.45, z); w2.rotation.x = Math.PI / 2; truck.add(w2); }
  for (let k = 0; k < 3; k++) { const b = mesh(new THREE.BoxGeometry(0.6, 0.45, 0.5), std(0xc8a070, 0.9), -3.1 + k * 0.1, 0.38 + k * 0.45, -1.2 + (k % 2) * 0.15); b.rotation.y = k * 0.3; truck.add(b); }

  // people
  const cast = { milo: makeFolk(CAST.milo), grandma: makeFolk(CAST.grandma), baker: makeFolk(CAST.baker), sheriff: makeFolk(CAST.sheriff), mayor: makeFolk(CAST.mayor) };
  const folk = TOWNSFOLK.slice(0, 6).map((o) => makeFolk(o));
  Object.values(cast).forEach((f) => scene.add(f.root)); folk.forEach((f) => scene.add(f.root));
  // the bakery sign that flips (OPEN / CLOSED), the sheriff's blinds
  const bk = B.bakery, bs = new THREE.Group(); bs.position.set(bk.group.position.x - 7.5 * 0.28, 1.75, -6.5 + 0.2); scene.add(bs);
  bs.add(mesh(new THREE.PlaneGeometry(0.62, 0.32), new THREE.MeshStandardMaterial({ map: signTex("OPEN", { bg: "#2f8a4a", w: 512, h: 256, px: 120, radius: 30 }) }), 0, 0, 0.012, false));
  const closed = mesh(new THREE.PlaneGeometry(0.62, 0.32), new THREE.MeshStandardMaterial({ map: signTex("CLOSED", { bg: "#c8323a", w: 512, h: 256, px: 110, radius: 30 }) }), 0, 0, -0.012, false); closed.rotation.y = Math.PI; bs.add(closed);
  bs.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), std(0x333333), 0, 0.3, 0, false));
  const shf = B.sheriff, blindTex = (() => { const c = canvas(64, 256), g = c.getContext("2d"); for (let y = 0; y < 256; y += 16) { g.fillStyle = "#e8dcc0"; g.fillRect(0, y, 64, 13); g.fillStyle = "#a89870"; g.fillRect(0, y + 13, 64, 3); } const t = ctex(c); t.wrapT = THREE.RepeatWrapping; return t; })();
  const blinds = shf.wins.filter((w) => w.f === 0).map((w) => { const p = new THREE.Group(); p.position.set(shf.group.position.x + w.x, 0.15 + w.y + w.h, -6.5 + 0.16); scene.add(p); const m = mesh(new THREE.PlaneGeometry(w.w, w.h), new THREE.MeshStandardMaterial({ map: blindTex, roughness: 0.9 }), 0, -w.h / 2, 0, false); p.add(m); p.scale.y = 0.05; return p; });

  // ------------------------------------------------------------------ moods
  const windowList = Object.entries(B);
  let mood = "day";
  function setMood(m) {
    mood = m; const k = skies[m];
    if (m === "day") { k.apply(scene, 0.85, 1, 0); sun.color.set(0xfff0d8); sun.intensity = 3.4; hemi.intensity = 0.55; scene.fog.color.set(0xbcd6ec); scene.fog.near = 120; scene.fog.far = 520; cloudM.visible = true; cloudM.color.set(0xffffff); cloudM.emissiveIntensity = 0.25; }
    if (m === "dusk") { k.apply(scene, 0.7, 1, 0); sun.color.set(0xffa060); sun.intensity = 2.0; hemi.intensity = 0.3; scene.fog.color.set(0xd8a090); scene.fog.near = 90; scene.fog.far = 420; cloudM.visible = true; cloudM.color.set(0xffc0a0); cloudM.emissiveIntensity = 0.15; }
    if (m === "night") { k.apply(scene, 0.45, 0.6, 0); sun.color.set(0x9ab8ff); sun.intensity = 0.7; hemi.intensity = 0.16; scene.fog.color.set(0x18223c); scene.fog.near = 60; scene.fog.far = 380; cloudM.visible = false; }
  }
  const sunDir = { day: V(-0.55, 0.62, 0.55), dusk: V(-0.85, 0.22, 0.45), night: V(0.4, 0.75, 0.5) };
  function focus(x, z, rad = 22) { sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); sun.target.position.set(x, 0, z); sun.position.copy(sun.target.position).addScaledVector(sunDir[mood].clone().normalize(), 70); }
  setMood("day"); focus(0, 0);
  // lights: windows[name] = 0..1, lamps 0..1; lamp point lights near a spot
  // windows: { name: 0..1 } (or a function of the building), lamps: 0..1 or a function (lamp index, its position) -> 0..1
  function lights({ windows = {}, all = null, lampsOn = 0, near = V(0, 0, 0), hall = null, clockGlow = 0 } = {}) {
    windowList.forEach(([n, b]) => { if (b === hb) return; const v = typeof windows === "function" ? windows(n, b) : windows[n] ?? all ?? 0; b.lit.emissiveIntensity = v * 1.6; b.lit.color.set(v > 0.05 ? 0x403020 : 0x1a2030); });
    if (hall !== null) { hb.lit.emissiveIntensity = hall * 2.4; hb.lit.color.set(hall > 0.05 ? 0x403020 : 0x1a2030); doorGlow.visible = hall > 0.05; }
    const lv = lamps.map((l, i) => (typeof lampsOn === "function" ? lampsOn(i, l.position) : lampsOn));
    lamps.forEach((l, i) => (l.userData.bulb.emissiveIntensity = lv[i] * 3));
    const ls = lamps.map((l, i) => [l.position, lv[i]]).filter(([p, v]) => v > 0.02 && Math.abs(p.x - near.x) < 30).sort((a, b) => a[0].distanceTo(near) - b[0].distanceTo(near)).slice(0, 4);
    lampLights.forEach((L, i) => { const q = ls[i]; L.intensity = q ? q[1] * 14 : 0; if (q) L.position.set(q[0].x, 4.1, q[0].z); });
    clockGlowM.emissiveIntensity = clockGlow;
  }
  const officeLight = new THREE.PointLight(0xffd8a0, 0, 8, 1.5); officeLight.position.set(1.5, 2.4, -8.5); scene.add(officeLight);
  B.hall = hb;
  return {
    scene, camera, bloom: { strength: 0.5, radius: 0.5, threshold: 0.9 }, exposure: 1, post: {},
    cast, folk, B, gma, wM, wG, porch, bed, laptop, lapScr, lapLight, gRoom, miloRoom, hall, door: hb.door, door2, doorGlow, bell, flag, clock, setClock,
    lamps, bs, blinds, truck, officeLight, setMood, focus, lights, sun, M, mood: () => mood, hallFront: V(36 - 4.5 - 2.2, 0, 0),
  };
}

// ------------------------------------------------------------------ inside the town hall: the nightly tournament
export async function createHall(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.05, 200);
  const floorM = pbr("old_wood_floor", [1, 1], { color: 0xc89a70 }), wallM = pbr("wood_plank_wall", [1, 1], { color: 0xb07850 }), plM = pbr("white_plaster_02", [1, 1], { color: 0xf0e0c8 });
  for (const m of [floorM, wallM, plM]) for (const t of [m.map, m.normalMap, m.roughnessMap, m.aoMap]) if (t) t.repeat.set(1, 1);
  const X = 10, Z0 = -14, Z1 = 8, HH = 7;
  scene.add(mesh(worldUV(new THREE.PlaneGeometry(2 * X, Z1 - Z0).rotateX(-Math.PI / 2), 2), floorM, 0, 0, (Z0 + Z1) / 2, false));
  const wallBox = (w, h, d, x, y, z, m) => scene.add(mesh(worldUV(new THREE.BoxGeometry(w, h, d), 2), m, x, y, z, false));
  for (const s of [-1, 1]) { wallBox(0.3, 2.6, Z1 - Z0, s * X, 1.3, (Z0 + Z1) / 2, wallM); wallBox(0.3, HH - 2.6, Z1 - Z0, s * X, 2.6 + (HH - 2.6) / 2, (Z0 + Z1) / 2, plM); }
  wallBox(2 * X, 2.6, 0.3, 0, 1.3, Z0, wallM); wallBox(2 * X, HH - 2.6, 0.3, 0, 2.6 + (HH - 2.6) / 2, Z0, plM);
  wallBox(2 * X, 2.6, 0.3, 0, 1.3, Z1, wallM); wallBox(2 * X, HH - 2.6, 0.3, 0, 2.6 + (HH - 2.6) / 2, Z1, plM);
  scene.add(mesh(new THREE.PlaneGeometry(2 * X, Z1 - Z0).rotateX(Math.PI / 2), std(0x4a3020, 0.9), 0, HH, (Z0 + Z1) / 2, false));
  for (let z = Z0 + 2; z < Z1; z += 3.5) scene.add(mesh(new THREE.BoxGeometry(2 * X, 0.4, 0.35), std(0x5a3a24, 0.8), 0, HH - 0.2, z));
  for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(0.1, 0.12, Z1 - Z0), std(0x6a4a30), s * (X - 0.2), 2.62, (Z0 + Z1) / 2));
  // tall night windows on the side walls
  const nightGlass = new THREE.MeshStandardMaterial({ color: 0x0c1830, roughness: 0.1, metalness: 0.4, emissive: 0x0a1428, emissiveIntensity: 0.6 });
  for (const s of [-1, 1]) for (let z = -10; z <= 5; z += 5) { scene.add(mesh(new THREE.PlaneGeometry(1.6, 2.8).rotateY(-s * Math.PI / 2), nightGlass, s * (X - 0.16), 3.9, z, false)); scene.add(mesh(new THREE.BoxGeometry(0.2, 3.0, 1.85), std(0xf4ecdc), s * (X - 0.12), 3.9, z)); }
  // the big screen, the banner
  const big = raceScreen(1280, 720);
  const screen = mesh(new THREE.PlaneGeometry(10, 5.6), new THREE.MeshBasicMaterial({ map: big.tex }), 0, 3.9, Z0 + 0.2, false); scene.add(screen);
  scene.add(mesh(new THREE.BoxGeometry(10.4, 6.0, 0.15), std(0x141218), 0, 3.9, Z0 + 0.12));
  const bc = canvas(2048, 256), bg = bc.getContext("2d"); bg.fillStyle = "#1e2a4a"; bg.fillRect(0, 0, 2048, 256); bg.strokeStyle = "#ffd65a"; bg.lineWidth = 14; bg.strokeRect(20, 20, 2008, 216);
  bg.fillStyle = "#ffd65a"; bg.font = "900 104px Nunito, sans-serif"; bg.textAlign = "center"; bg.textBaseline = "middle"; bg.fillText("MILLBROOK NIGHTLY TOURNAMENT", 1024, 132);
  const banner = mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshStandardMaterial({ map: ctex(bc), roughness: 0.8, side: THREE.DoubleSide }), 0, HH - 0.55 - 0.15, Z0 + 0.35, false); scene.add(banner);
  // string lights
  const bulbs = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 24; i++) { const f = i / 24, z = Z0 + 2.5 + k * 5, x = lerp(-X + 0.3, X - 0.3, f); bulbs.push(V(x, HH - 0.6 - Math.sin(f * Math.PI) * 0.9, z)); }
  const bulbI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd090 }), bulbs.length);
  bulbs.forEach((p, i) => { bulbI.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); }); scene.add(bulbI);
  // light
  scene.add(new THREE.HemisphereLight(0xffe0c0, 0x5a4030, 1.1));
  const warm = [[-5, -9], [5, -9], [-5, 0], [5, 0], [0, 5]].map(([x, z]) => { const p = new THREE.PointLight(0xffc888, 26, 18, 1.4); p.position.set(x, HH - 1, z); scene.add(p); return p; });
  const blueFill = new THREE.PointLight(0x6ac8ff, 10, 18, 1.5); blueFill.position.set(0, 3.5, Z0 + 3); scene.add(blueFill);
  const key = new THREE.SpotLight(0xffe8c8, 60, 30, 0.42, 0.6, 1.3); key.position.set(0, HH - 0.3, -6); key.target.position.set(0, 0, -9.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffe0c0, 0.7); fill.position.set(4, 10, 10); fill.castShadow = true; fill.shadow.mapSize.set(2048, 2048); const fc = fill.shadow.camera; fc.left = -14; fc.right = 14; fc.top = 14; fc.bottom = -14; fc.far = 60; scene.add(fill);
  // desks, monitors, chairs
  const deskM = std(0x8a5a36, 0.6), chairM = std(0x3a3a44, 0.7), bezelM = std(0x121216, 0.4);
  const crowd = raceScreen(512, 288);
  const seats = [];
  const desk = (x, z, scr = crowd) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    g.add(mesh(new THREE.BoxGeometry(2.0, 0.08, 0.85), deskM, 0, 0.78, 0)); for (const [dx, dz] of [[-0.9, -0.35], [0.9, -0.35], [-0.9, 0.35], [0.9, 0.35]]) g.add(mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), deskM, dx, 0.39, dz));
    const mon = new THREE.Group(); mon.position.set(0, 0.82, -0.2); g.add(mon);
    mon.add(mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), bezelM, 0, 0.15, -0.02)); mon.add(mesh(new THREE.BoxGeometry(0.3, 0.02, 0.2), bezelM, 0, 0.01, 0));
    mon.add(mesh(new THREE.BoxGeometry(0.95, 0.58, 0.05), bezelM, 0, 0.55, 0)); const face = mesh(new THREE.PlaneGeometry(0.88, 0.5), new THREE.MeshBasicMaterial({ map: scr.tex }), 0, 0.55, 0.03, false); mon.add(face);
    g.add(mesh(new THREE.BoxGeometry(0.6, 0.03, 0.2), bezelM, 0, 0.83, 0.15));
    const ch = new THREE.Group(); ch.position.set(0, 0, 0.75); g.add(ch);
    ch.add(mesh(new THREE.BoxGeometry(0.55, 0.08, 0.5), chairM, 0, 0.47, 0)); ch.add(mesh(new THREE.BoxGeometry(0.55, 0.7, 0.07), chairM, 0, 0.85, 0.26)); ch.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), chairM, 0, 0.22, 0));
    const seat = { pos: V(x, 0.06, z + 0.72), yaw: Math.PI, face, mon, group: g, chair: ch }; seats.push(seat); return seat;
  };
  const rows = [-5.2, -2.2, 0.8, 3.8], cols = [-3.9, -1.6, 1.6, 3.9];
  rows.forEach((z) => cols.forEach((x) => desk(x, z)));
  // the champion's throne, her monitor, the trophy
  const gScr = raceScreen(768, 432), mScr = raceScreen(768, 432);
  const throne = new THREE.Group(); throne.position.set(0, 0, -9.6); scene.add(throne);
  const red = std(0xc8263a, 0.45), gold = std(0xe8b83a, 0.25, { metalness: 0.9 });
  const chairT = new THREE.Group(); throne.add(chairT);
  chairT.add(mesh(new THREE.BoxGeometry(0.85, 0.16, 0.75), red, 0, 0.5, 0)); chairT.add(mesh(new THREE.BoxGeometry(0.9, 1.6, 0.16), red, 0, 1.3, 0.36));
  chairT.add(mesh(new THREE.BoxGeometry(0.95, 0.08, 0.2), gold, 0, 2.12, 0.36)); for (const s of [-1, 1]) { chairT.add(mesh(new THREE.BoxGeometry(0.1, 0.35, 0.65), red, s * 0.46, 0.72, 0.02)); chairT.add(mesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), gold, s * 0.47, 1.3, 0.45)); }
  chairT.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), std(0x222222), 0, 0.21, 0)); chairT.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 5), std(0x222222), 0, 0.03, 0));
  // a gold star on the back
  const starS = new THREE.Shape(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 0.08 : 0.2, a = Math.PI / 2 + k * Math.PI / 5; k ? starS.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : starS.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  chairT.add(mesh(new THREE.ExtrudeGeometry(starS, { depth: 0.04, bevelEnabled: false }), gold, 0, 1.65, 0.45));
  const gDesk = new THREE.Group(); gDesk.position.set(0, 0, -10.7); scene.add(gDesk);
  gDesk.add(mesh(new THREE.BoxGeometry(2.4, 0.1, 0.9), std(0x2a2a34, 0.4), 0, 0.8, 0)); for (const s of [-1, 1]) gDesk.add(mesh(new THREE.BoxGeometry(0.1, 0.8, 0.8), std(0x2a2a34, 0.4), s * 1.1, 0.4, 0));
  const gMon = new THREE.Group(); gMon.position.set(0, 0.86, -0.1); gDesk.add(gMon); gMon.add(mesh(new THREE.BoxGeometry(1.3, 0.76, 0.06), bezelM, 0, 0.6, 0)); gMon.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.06), bezelM, 0, 0.15, -0.02));
  gMon.add(mesh(new THREE.PlaneGeometry(1.22, 0.68), new THREE.MeshBasicMaterial({ map: gScr.tex }), 0, 0.6, 0.035, false));
  const trophy = new THREE.Group(); trophy.position.set(2.0, 0, -9.8); scene.add(trophy);
  trophy.add(mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.0, 16), std(0x2a2a34, 0.5), 0, 0.5, 0));
  const cup = mesh(new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.22, 0.06], [0.07, 0.12], [0.06, 0.35], [0.12, 0.42], [0.3, 0.62], [0.34, 0.95], [0.32, 0.97], [0.27, 0.66], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 32), gold, 0, 1.0, 0); trophy.add(cup);
  for (const s of [-1, 1]) { const hnd = mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16, Math.PI * 1.2), gold, s * 0.36, 1.78, 0); hnd.rotation.z = s > 0 ? -1.0 : Math.PI + 1.0; trophy.add(hnd); }
  const trophyGlow = new THREE.PointLight(0xffd070, 4, 4, 1.6); trophyGlow.position.set(2, 2.4, -9.2); scene.add(trophyGlow);
  try { const gc = await model("vintage_grandfather_clock_01"); gc.position.set(-X + 0.6, 0, Z1 - 1.5); gc.rotation.y = Math.PI / 2; scene.add(gc); } catch (e) {}
  // the door at the back (Milo comes in here)
  const dmat = std(0x5a2a1e, 0.6), hallDoors = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 1.2, 0, Z1 - 0.2); scene.add(p); p.add(mesh(new THREE.BoxGeometry(1.18, 3.1, 0.1), dmat, -s * 0.59, 1.55, 0)); return p; });

  // the people: Grandma on the throne, the baker, the sheriff, the mayor, townsfolk, Milo
  const cast = { milo: makeFolk(CAST.milo), grandma: makeFolk(CAST.grandma), baker: makeFolk(CAST.baker), sheriff: makeFolk(CAST.sheriff), mayor: makeFolk(CAST.mayor) };
  const folk = TOWNSFOLK.slice(0, 12).map((o) => makeFolk(o));
  [...Object.values(cast), ...folk].forEach((f) => { scene.add(f.root); f.headset.visible = true; });
  cast.milo.headset.visible = false;
  // who sits where: the front row centre gets the baker / sheriff / mayor; Milo's seat (last row, far right) is empty
  const seatOf = new Map(); const order = [cast.baker, cast.sheriff, cast.mayor, ...folk];
  const pick = [1, 2, 0, 3, 5, 6, 4, 7, 8, 9, 10, 11, 13, 14, 12];   // seat indices (row*4+col); 15 = Milo's
  order.forEach((f, i) => seatOf.set(f, seats[pick[i]]));
  const miloSeat = seats[15];
  return { scene, camera, bloom: { strength: 0.6, radius: 0.5, threshold: 0.85 }, exposure: 1, post: {}, cast, folk, seats, seatOf, miloSeat, throne, chairT, gDesk, trophy, big, crowd, gScr, mScr, hallDoors, key, blueFill, warm, banner, screen, X, Z0, Z1, HH };
}
