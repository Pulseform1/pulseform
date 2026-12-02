// MARBLE RACE set: a wall-sized DIY marble run in a carpentry workshop. Maple-veneer track, a plywood wall board,
// brass pegs, clear acrylic (the vortex funnel, the plinko front, the guards), and eight glass marbles named after
// Pulsebox games. The marbles move exactly as the physics sim recorded them (public/films/marble-race/sim.json).
import * as THREE from "three";
import { buildCourse, channelMesh, funnelMesh, FUN, PL, slotX } from "./marbletrack.js";
import { V, clamp, lerp, canvas, ctex, pbr, hdri, model } from "./kit.js";

// the eight marbles: glass tint, the colour of the swirl inside, and the HUD colour
export const LOOK = {
  "Hyperlane":   { tint: 0xff4fd8, vane: 0xff1fc8, hud: "#ff4fd8", dist: 2.2 },
  "Neon Drop":   { tint: 0xb6ff3a, vane: 0x8cff10, hud: "#b6ff3a", dist: 2.4 },
  "Block Blast": { tint: 0xffd21f, vane: 0xffb000, hud: "#ffd21f", dist: 1.6 },
  "Orbit Hop":   { tint: 0x2f7bff, vane: 0xe8f0ff, hud: "#4f95ff", dist: 1.4 },
  "Cart Rush":   { tint: 0xff2b2b, vane: 0xff1010, hud: "#ff3b3b", dist: 1.6 },
  "Sky Ace":     { tint: 0x9fe8ff, vane: 0xffffff, hud: "#9fe8ff", dist: 3.5 },
  "Pocket Bowl": { tint: 0xff8a1e, vane: 0xff6a00, hud: "#ff8a1e", dist: 1.8 },
  "The Hollow":  { tint: 0x2a1f3a, vane: 0x9a5cff, hud: "#b48cff", dist: 0.5 },
};

function stencil(text, { w = 1024, h = 256, color = "rgba(244,240,230,.9)", font = "900 170px 'Inter', sans-serif" } = {}) {   // spray-painted stencil lettering
  const c = canvas(w, h), g = c.getContext("2d");
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color;
  g.shadowColor = color; g.shadowBlur = 6; g.fillText(text, w / 2, h / 2 + 6);
  // overspray speckle
  g.shadowBlur = 0; for (let i = 0; i < 1800; i++) { const x = Math.random() * w, y = Math.random() * h; if (Math.random() < 0.5) continue; g.fillStyle = color.replace(/[\d.]+\)$/, `${Math.random() * 0.12})`); g.fillRect(x, y, 2, 2); }
  return ctex(c);
}
function decal(tex, wd, ht, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, ht), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, ...o })); m.renderOrder = 2; return m; }

// a glass marble: tinted glass, a twisted three-blade "cat's eye" inside
function vaneGeo() {
  const geos = [];
  for (let b = 0; b < 3; b++) {
    const g = new THREE.PlaneGeometry(1.32, 1.5, 6, 24), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = (y / 1.5) * 2.2 + (b * Math.PI) / 3, w = x * Math.sqrt(Math.max(0, 1 - (y / 0.78) ** 2)); p.setXYZ(i, w * Math.cos(a), y, w * Math.sin(a)); }
    g.computeVertexNormals(); geos.push(g);
  }
  const merged = new THREE.BufferGeometry(), pos = [], nor = [], idx = []; let off = 0;
  geos.forEach((g) => { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); idx.push(...Array.from(g.index.array, (i) => i + off)); off += g.attributes.position.count; });
  merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); merged.setIndex(idx); return merged;
}
function makeMarble(name) {
  const L = LOOK[name], g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 2, ior: 1.52, roughness: 0.02, metalness: 0, attenuationColor: new THREE.Color(L.tint), attenuationDistance: L.dist, specularIntensity: 1, envMapIntensity: 1.25, clearcoat: 0.3 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), glass); ball.castShadow = true; g.add(ball);
  const vane = new THREE.Mesh(vaneGeo(), new THREE.MeshPhysicalMaterial({ color: L.vane, roughness: 0.35, emissive: L.vane, emissiveIntensity: name === "The Hollow" ? 1.3 : 0.12, side: THREE.DoubleSide }));
  g.add(vane);
  // a faint core of colour so even a far-away marble reads as its colour
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshStandardMaterial({ color: L.tint, roughness: 0.5, emissive: L.tint, emissiveIntensity: name === "The Hollow" ? 0.05 : 0.08 })); g.add(core);
  if (name === "The Hollow") { glass.attenuationDistance = 0.6; glass.color.set(0xb0a6c8); glass.clearcoat = 1; glass.envMapIntensity = 1.8; }
  return { group: g, glass, vane, name, look: L };
}

export async function createMarbleSet(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.3, 4000);
  const env = await hdri(renderer, scene, "carpentry_shop_01_2k.hdr"); env.apply(scene, 1.0, 0.55, 0.28);
  scene.backgroundRotation = new THREE.Euler(0, 1.2, 0); scene.environmentRotation = new THREE.Euler(0, 1.2, 0);
  const sim = await (await fetch("./films/marble-race/sim.json")).json();
  const C = buildCourse();

  // ---------------------------------------------------------------- materials
  const maple = pbr("white_maple_veneer", [1, 1], { roughness: 0.55, color: 0xf2e6d2 }); maple.side = THREE.DoubleSide;
  const oak = pbr("oak_veneer_01", [1, 1], { roughness: 0.6 }); oak.side = THREE.DoubleSide;
  const ply = pbr("plywood", [1, 1], { roughness: 0.75 });
  // the wall board: MDF painted a deep slate blue (bright glass and pale maple read against it; the grain shows through faintly)
  const paint = new THREE.MeshStandardMaterial({ color: 0x5d7a90, roughness: 0.78, normalMap: ply.normalMap, normalScale: new THREE.Vector2(0.3, 0.3), roughnessMap: ply.roughnessMap });
  const red = new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.45 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.22 });
  // clear acrylic: a thin transparent sheet with real reflections (not "transmission": a transmissive sheet would hide the
  // glass marbles behind it, because transmissive things can't see each other)
  const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, transparent: true, opacity: 0.07, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.0, specularIntensity: 1, side: THREE.DoubleSide, depthWrite: false });
  const funnelM = acrylic.clone(); funnelM.color.set(0xcfeaff); funnelM.opacity = 0.11;
  const concrete = pbr("concrete_floor_02", [60, 60], { roughness: 0.9 });
  const MAT = { wood: maple, plywood: ply, red, brass, acrylic, concrete, oak };
  const uvScale = (geo, s) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s); };

  // ---------------------------------------------------------------- the course
  const course = new THREE.Group(); scene.add(course);
  let gateMesh = null;
  for (const p of C.parts) {
    let mesh;
    if (p.kind === "channel" || p.kind === "funnel") {
      const m = p.kind === "channel" ? channelMesh(p) : funnelMesh();
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(m.pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(m.uv, 2)); geo.setIndex(new THREE.BufferAttribute(m.idx, 1)); geo.computeVertexNormals();
      if (p.kind === "channel") uvScale(geo, 0.9);
      mesh = new THREE.Mesh(geo, p.kind === "funnel" ? funnelM : maple);
    } else if (p.kind === "box") {
      if (p.name === "floor") continue;
      const geo = new THREE.BoxGeometry(p.h.x * 2, p.h.y * 2, p.h.z * 2); uvScale(geo, Math.max(p.h.x, p.h.y, p.h.z) / 12);
      mesh = new THREE.Mesh(geo, p.mat === "wood" ? oak : MAT[p.mat] || oak); mesh.position.copy(p.c); mesh.rotation.set(...p.rot);
      if (p.kinematic) { gateMesh = mesh; const gm = acrylic.clone(); gm.color.set(0xff2a3a); gm.opacity = 0.45; mesh.material = gm; }
    } else if (p.kind === "peg") { mesh = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, p.hl * 2, 20), brass); mesh.position.copy(p.c); mesh.rotation.x = Math.PI / 2; }
    else if (p.kind === "post") { mesh = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, p.hl * 2, 32), oak); mesh.position.copy(p.c); }
    if (!mesh) continue;
    mesh.name = p.name; const clear = mesh.material === acrylic || mesh.material === funnelM;
    mesh.castShadow = !clear; mesh.receiveShadow = true; course.add(mesh);
  }

  // the wall board behind everything, and the floor
  const board = new THREE.Mesh(new THREE.BoxGeometry(150, 268, 1.5), paint); board.position.set(-8, 132, -31.5); board.receiveShadow = true; scene.add(board);
  { const uv = board.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 10.7); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), concrete); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // stand-off dowels from the board to the track (every ~16 units along each channel's outside edge)
  const dowelM = oak, dowels = [];
  C.parts.filter((p) => p.kind === "channel").forEach((ch) => {
    const f = ch.frames, L = ch.path.L; for (let s = 6; s < L - 3; s += 16) { const i = ch.path.s.findIndex((x) => x >= s), q = f[i]; if (!q) continue;
      const under = q.p.clone().addScaledVector(q.n, -ch.th - 0.5); if (under.z < -26) continue; const back = V(under.x, under.y, -30.8), len = under.z - back.z; if (len < 2) continue;
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, len, 14), dowelM); d.position.copy(under.clone().add(back).multiplyScalar(0.5)); d.rotation.x = Math.PI / 2; d.castShadow = d.receiveShadow = true; dowels.push(d); scene.add(d); }
  });
  // the funnel's three struts, the plinko's mounting blocks
  [0, 120, 240].forEach((a) => { const t = (a * Math.PI) / 180, p = V(FUN.c.x + Math.cos(t) * (FUN.R + 0.6), FUN.c.y - 1.5, FUN.c.z + Math.sin(t) * (FUN.R + 0.6)); const back = V(p.x, p.y, -30.8), len = p.z - back.z; if (len > 1) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, len, 14), dowelM); d.position.copy(p.clone().add(back).multiplyScalar(0.5)); d.rotation.x = Math.PI / 2; d.castShadow = true; scene.add(d); } });
  [[-13, 150], [13, 150], [-13, 124], [13, 124]].forEach(([x, y]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 28.6), oak); b.position.set(x, y, -16.2); b.castShadow = b.receiveShadow = true; scene.add(b); });

  // ---------------------------------------------------------------- signs, the finish line, the OUT slots
  const sign = (txt, x, y, w = 40, o = {}) => { const d = decal(stencil(txt, o), w, w / 4); d.position.set(x, y, -30.7); scene.add(d); return d; };
  sign("START", 0, 243, 34); sign("THE VORTEX", -26, 196, 44); sign("PLINKO", 0, 164, 34); sign("THE HELIX", 22, 122, 34); sign("THE JUMP", -10, 86, 36);
  sign("8 MARBLES · 1 WINNER", 0, 252.5, 60, { font: "900 120px 'Inter', sans-serif" });
  const finish = new THREE.Group(); scene.add(finish);
  // finish: a checkered strip across the channel floor, and a little banner over it
  { const c = canvas(512, 64), g = c.getContext("2d"); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4"; g.fillRect(i * 32, j * 32, 32, 32); }
    const fz = C.finishZ, q = C.land.frames[C.land.frames.findIndex((f) => f.p.z >= fz)];
    const strip = decal(ctex(c), (q.hw + 0.05) * 2, 1.6); strip.position.copy(q.p).addScaledVector(q.n, 0.03); strip.lookAt(strip.position.clone().add(q.n)); strip.rotateZ(0); scene.add(strip);
    // banner posts and cloth
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 16, 12), oak), postR = postL.clone();
    postL.position.copy(q.p).add(V(-(q.hw + 1.3), 7, 0)); postR.position.copy(q.p).add(V(q.hw + 1.3, 7, 0)); finish.add(postL, postR);
    const bc = canvas(1024, 192), bg = bc.getContext("2d"); bg.fillStyle = "#111"; bg.fillRect(0, 0, 1024, 192); for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) { bg.fillStyle = "#eee"; bg.fillRect(i * 32, j * 24 + 144, 32, 24); }
    bg.font = "900 120px 'Inter', sans-serif"; bg.fillStyle = "#fff"; bg.textAlign = "center"; bg.textBaseline = "middle"; bg.fillText("FINISH", 512, 74);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry((q.hw + 1.3) * 2, 3.6), new THREE.MeshStandardMaterial({ map: ctex(bc), roughness: 0.8, side: THREE.DoubleSide }));
    banner.position.copy(q.p).add(V(0, 13.2, 0)); finish.add(banner); }
  // the red OUT slots: "OUT" on the deflectors, red stickers above the slots on the clear front
  PL.out.forEach((j) => { const d = decal(stencil("OUT", { color: "rgba(255,255,255,.95)", font: "900 200px 'Inter', sans-serif" }), 3.6, 0.9); const box = course.getObjectByName(`out${j}`); d.position.copy(box.position); d.quaternion.copy(box.quaternion); d.rotateX(-Math.PI / 2); d.position.y += 0.2; d.translateZ(0.01); scene.add(d);
    const st = decal(stencil("OUT", { color: "rgba(230,25,35,.95)", font: "900 200px 'Inter', sans-serif" }), 3.6, 0.9); st.position.set(slotX(j), PL.yBot + 4.2, PL.gap + 0.62); scene.add(st); });
  const tray = decal(stencil("OUT", { color: "rgba(200,25,30,.9)" }), 14, 3.5); tray.position.set(0, 101.2, 15.55); scene.add(tray);
  const tray2 = decal(stencil("MISSED IT", { color: "rgba(200,25,30,.9)", font: "900 130px 'Inter', sans-serif" }), 14, 3.5); tray2.position.set(-17, 45.4, -14.65); scene.add(tray2);

  // ---------------------------------------------------------------- workshop props on the floor (for scale)
  try {
    const box = await model("cardboard_box_01"); box.scale.setScalar(125); box.position.set(-95, 0, 30); box.rotation.y = 0.4; scene.add(box);
    const box2 = box.clone(); box2.position.set(-70, 0, 70); box2.rotation.y = -0.3; box2.scale.setScalar(110); scene.add(box2);
    const paint = await model("spray_paint_bottles_02"); paint.scale.setScalar(125); paint.position.set(-28, 0, 70); scene.add(paint);
  } catch (e) { console.warn("props", e); }

  // ---------------------------------------------------------------- lights
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(-120, 320, 260); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.25; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xdce8ff, 0.5); fill.position.set(200, 120, 200); scene.add(fill);
  // aim the shadow at what the camera is looking at: tight = sharp close-up shadows
  function shadowAt(c, size) { const d = sun.position.clone().sub(sun.target.position).normalize(); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 600);
    const s = sun.shadow.camera; s.left = -size; s.right = size; s.top = size; s.bottom = -size; s.near = 10; s.far = 1400; s.updateProjectionMatrix(); sun.target.updateMatrixWorld(); }
  shadowAt(V(0, 130, 0), 160);

  // ---------------------------------------------------------------- the marbles, driven by the sim
  const marbles = sim.names.map((n) => { const m = makeMarble(n); scene.add(m.group); return m; });
  const N = marbles.length, PF = sim.poseFps, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  function race(st) {   // put everything where the sim had it at sim time st (seconds)
    const f = clamp(st * PF, 0, sim.pose.length - 1.001), i = Math.floor(f), k = f - i, A = sim.pose[i], B = sim.pose[i + 1];
    marbles.forEach((m, j) => { const o = j * 7;
      m.group.position.set(lerp(A[o], B[o], k), lerp(A[o + 1], B[o + 1], k), lerp(A[o + 2], B[o + 2], k));
      q0.set(A[o + 3], A[o + 4], A[o + 5], A[o + 6]); q1.set(B[o + 3], B[o + 4], B[o + 5], B[o + 6]); m.group.quaternion.slerpQuaternions(q0, q1, k); });
    const gk = clamp((st - sim.gateT) / 0.18); gateMesh.position.y = C.gate.c.y + gk * gk * 5;
  }
  // standings at sim time st: finished (by time), then still racing (by distance), then out (latest first)
  function standings(st) {
    const k = clamp(Math.round(st * sim.fps), 0, sim.frames.length - 1), fr = sim.frames[k];
    return sim.names.map((n, i) => ({ i, name: n, prog: fr[i][9], fin: sim.fin[i] !== null && sim.fin[i] <= st ? sim.fin[i] : null, out: sim.out[i] && sim.out[i].t <= st ? sim.out[i] : null, speed: fr[i][7], sec: fr[i][10] }))
      .sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || (a.out && b.out ? b.out.t - a.out.t : 0) || (a.fin !== null && b.fin !== null ? a.fin - b.fin : a.fin !== null ? -1 : b.fin !== null ? 1 : b.prog - a.prog));
  }
  const byName = (n) => marbles[sim.names.indexOf(n)];
  // where marble i was at sim time st (no scene changes): for cameras and labels
  function posAt(i, st, out = new THREE.Vector3()) { if (typeof i === "string") i = sim.names.indexOf(i);
    const f = clamp(st * PF, 0, sim.pose.length - 1.001), j = Math.floor(f), k = f - j, A = sim.pose[j], B = sim.pose[j + 1], o = i * 7;
    return out.set(lerp(A[o], B[o], k), lerp(A[o + 1], B[o + 1], k), lerp(A[o + 2], B[o + 2], k)); }
  // a steadied position: the average over the last `w` seconds of sim time (a camera operator's lag)
  function smoothAt(i, st, w = 0.3, n = 9) { const s = new THREE.Vector3(), v = new THREE.Vector3(); for (let j = 0; j < n; j++) s.add(posAt(i, st - (w * j) / (n - 1), v)); return s.multiplyScalar(1 / n); }
  race(0);
  return { finish, scene, camera, C, sim, marbles, byName, race, standings, posAt, smoothAt, LOOK, shadowAt, sun, board, course, bloom: { strength: 0.25, radius: 0.4, threshold: 0.92 }, exposure: 1.0 };
}
