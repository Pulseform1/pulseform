// Sunny Pines, for THE PILOT. Two sets:
//  createCommonRoom: the residents' lounge on a sunny afternoon. Tall windows on the left with the sun through
//    them and curtains, a warm oak floor and a patterned rug, cream walls over panelling, armchairs and a sofa
//    (soft rounded boxes), a real rocking chair, a wooden game table with chairs, a big TV on the front wall (its
//    picture is whatever texture the shots give it), a whiteboard (canvas: it can say anything), a wall clock whose
//    hands can be set, a grandfather clock and a bookshelf, potted plants, Grandpa's wall of framed airplane
//    photographs, and the glass front door with the SUNNY PINES sign over it.
//    Room: x -5..5, z -4.5..4.5, ceiling 2.9. Windows on the left (x -5), the TV on the front wall (z -4.5), the door
//    on the right (x 5), the bookshelf and photo wall at the back (z 4.5).
//  createGarden: the garden behind the home at sunset: a lawn, a paved path, a painted bench facing the sun, a
//    jacaranda, shrubs, pines on the hill, the lit back of the building, a hedge and lamp posts.
//    The bench sits at the origin facing -z, and the sun is low in the -z sky.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { pbr, model, hdri, canvas, ctex, V } from "./kit.js";
import { makeChair } from "./library.js";

const TAU = Math.PI * 2;
const std = (c, r = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const uvBox = (w, h, d, k = 1) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const u = ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i); uv.setXY(i, u / k, v / k); } return g; };
const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const safe = async (f) => { try { return await f(); } catch (e) { console.warn(e); return null; } };

// a soft upholstered armchair (n = 1) or sofa (n = 2, 3): you sit facing +z; origin at the floor under the seat's middle
export function makeSofa(n = 1, col = 0x9a6a5a, { leg = 0x5a3a26 } = {}) {
  const g = new THREE.Group(), cloth = std(col, 0.92), dark = std(new THREE.Color(col).multiplyScalar(0.82), 0.95), w = 0.62 * n + 0.32;
  g.add(mesh(rbox(w, 0.22, 0.86, 0.07), dark, 0, 0.24, 0));                         // base
  for (let i = 0; i < n; i++) g.add(mesh(rbox(0.6, 0.14, 0.66, 0.06), cloth, (i - (n - 1) / 2) * 0.62, 0.42, 0.07));   // seat cushions (top 0.49)
  g.add(mesh(rbox(w, 0.62, 0.2, 0.08), cloth, 0, 0.62, -0.34));                     // back
  for (let i = 0; i < n; i++) g.add(mesh(rbox(0.56, 0.36, 0.14, 0.06), dark, (i - (n - 1) / 2) * 0.62, 0.68, -0.22));   // back cushions
  for (const s of [-1, 1]) g.add(mesh(rbox(0.17, 0.5, 0.86, 0.07), cloth, s * (w / 2 - 0.085), 0.42, 0));   // arms
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.13, 8), std(leg, 0.5), sx * (w / 2 - 0.08), 0.065, sz * 0.36));
  g.userData.seatY = 0.49; g.userData.w = w; return g;
}

function photoTex(kind, seed = 1) {   // a framed photograph of an airplane: sky, clouds, a plane, a caption strip
  const c = canvas(512, 384), g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 384); sky.addColorStop(0, ["#5e8ec8", "#e89a5a", "#7aa8d8", "#a8c0d8"][kind % 4]); sky.addColorStop(1, ["#cfe0f0", "#f8dcae", "#e8f0f8", "#e8e8e0"][kind % 4]);
  g.fillStyle = sky; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "rgba(255,255,255,0.75)"; for (let i = 0; i < 5; i++) { const x = (i * 131 + seed * 47) % 512, y = 60 + ((i * 71 + seed * 13) % 200); g.beginPath(); g.ellipse(x, y, 60, 16, 0, 0, TAU); g.ellipse(x + 30, y - 10, 34, 14, 0, 0, TAU); g.fill(); }
  if (kind === 3) { g.fillStyle = "#6a7a5a"; g.fillRect(0, 290, 512, 94); g.fillStyle = "#4a4a4a"; g.fillRect(0, 300, 512, 30); }
  // the plane: fuselage, wings, tail (a classic airliner silhouette in soft grey-white with a stripe)
  g.save(); g.translate(256 + (kind === 3 ? 0 : (seed % 3 - 1) * 40), kind === 3 ? 250 : 180); g.rotate(kind === 3 ? 0 : -0.12 + (seed % 2) * 0.08); const s = kind === 3 ? 1.25 : 1; g.scale(s, s);
  g.fillStyle = "#f4f4f0"; g.strokeStyle = "#3a3a44"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-150, 0); g.quadraticCurveTo(-160, -14, -130, -16); g.lineTo(120, -16); g.quadraticCurveTo(160, -12, 168, 0); g.quadraticCurveTo(160, 12, 120, 14); g.lineTo(-130, 14); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-10, 4); g.lineTo(-70, 70); g.lineTo(-40, 70); g.lineTo(40, 6); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-120, -14); g.lineTo(-160, -64); g.lineTo(-138, -64); g.lineTo(-96, -14); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = ["#c8323a", "#2a4a8a", "#2a7a5a", "#c8323a"][kind % 4]; g.fillRect(-140, -2, 280, 6);
  g.fillStyle = "#2a2a34"; for (let i = 0; i < 12; i++) g.fillRect(-100 + i * 18, -9, 8, 6);
  g.restore();
  // an old-photo wash: warm, a little faded, a vignette
  g.fillStyle = "rgba(240,210,160,0.16)"; g.fillRect(0, 0, 512, 384);
  const v = g.createRadialGradient(256, 192, 120, 256, 192, 330); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(40,20,0,0.35)"); g.fillStyle = v; g.fillRect(0, 0, 512, 384);
  return ctex(c);
}

function clockFace() {
  const cf = canvas(512, 512), cg = cf.getContext("2d");
  cg.fillStyle = "#fffdf6"; cg.beginPath(); cg.arc(256, 256, 250, 0, TAU); cg.fill();
  cg.fillStyle = "#2a2a30"; cg.font = "700 64px Georgia, serif"; cg.textAlign = "center"; cg.textBaseline = "middle";
  for (let h = 1; h <= 12; h++) { const a = (h / 12) * TAU - Math.PI / 2; cg.fillText(String(h), 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); }
  for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU; cg.beginPath(); cg.arc(256 + Math.cos(a) * 234, 256 + Math.sin(a) * 234, k % 5 ? 3 : 6, 0, TAU); cg.fill(); }
  return ctex(cf);
}

export async function createCommonRoom(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 300);
  const sky = await hdri(renderer, scene, "qwantani_late_afternoon_puresky_2k.hdr"); sky.apply(scene, 0.5, 1, 0);
  const X0 = -5, X1 = 5, Z0 = -4.5, Z1 = 4.5, HH = 2.9;
  const floorM = pbr("oak_veneer_01", [1, 1], { color: 0xe8c8a0 }), wallM = pbr("white_plaster_02", [2.5, 2.5], { color: 0xfff4dc }), panelM = pbr("white_planks_clean", [1, 1], { color: 0xf4efe4 });
  for (const m of [floorM, wallM, panelM]) m.normalScale = new THREE.Vector2(0.5, 0.5);
  const fl = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), floorM, 0, 0, 0, false); scene.add(fl);
  { const uv = fl.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2.7); }
  scene.add(mesh(new THREE.BoxGeometry(X1 - X0 + 0.4, 0.1, Z1 - Z0 + 0.4), std(0xf8f4ea, 0.95), 0, HH + 0.05, 0));
  // pendant lights (warm glowing globes)
  const glowM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2b0, emissiveIntensity: 1.2 });
  for (const [x, z] of [[-1.8, -1.6], [1.8, -1.6], [-1.8, 2.0], [1.8, 2.0]]) { scene.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), std(0x222222), x, HH - 0.25, z, false)); scene.add(mesh(new THREE.SphereGeometry(0.15, 24, 16), glowM, x, HH - 0.55, z, false)); }

  // walls; window openings on the left (two wide windows), the door gap on the right
  const wall = (w, h, d, x, y, z) => scene.add(mesh(uvBox(w, h, d, 2.2), wallM, x, y, z));
  const pan = (w, h, d, x, y, z) => scene.add(mesh(uvBox(w, h, d, 1.2), panelM, x, y, z));
  const WZ = [-2.0, 1.9], WW = 2.6, SILL = 0.7, HEAD = 2.5;
  wall(X1 - X0, HH, 0.2, 0, HH / 2, Z0 - 0.1); wall(X1 - X0, HH, 0.2, 0, HH / 2, Z1 + 0.1);
  wall(0.2, SILL, Z1 - Z0, X0 - 0.1, SILL / 2, 0); wall(0.2, HH - HEAD, Z1 - Z0, X0 - 0.1, HEAD + (HH - HEAD) / 2, 0);
  [[Z0, WZ[0] - WW / 2], [WZ[0] + WW / 2, WZ[1] - WW / 2], [WZ[1] + WW / 2, Z1]].forEach(([a, b]) => wall(0.2, HEAD - SILL, b - a, X0 - 0.1, SILL + (HEAD - SILL) / 2, (a + b) / 2));
  const DZ = -2.4, DW = 1.6, DH = 2.3;   // the double front door on the right wall
  wall(0.2, HH, Z1 - (DZ + DW / 2), X1 + 0.1, HH / 2, (Z1 + DZ + DW / 2) / 2); wall(0.2, HH, (DZ - DW / 2) - Z0, X1 + 0.1, HH / 2, (Z0 + DZ - DW / 2) / 2); wall(0.2, HH - DH, DW, X1 + 0.1, DH + (HH - DH) / 2, DZ);
  const frameM = std(0xfbf8f0, 0.45), glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.95, transparent: true, opacity: 0.1, depthWrite: false });
  WZ.forEach((z) => {
    scene.add(mesh(new THREE.BoxGeometry(0.36, 0.06, WW + 0.12), frameM, X0 + 0.03, SILL, z));
    for (const y of [SILL + 0.03, HEAD - 0.03, (SILL + HEAD) / 2 + 0.25]) scene.add(mesh(new THREE.BoxGeometry(0.12, 0.07, WW), frameM, X0 - 0.05, y, z));
    for (const dz of [-WW / 2 + 0.035, -WW / 6, WW / 6, WW / 2 - 0.035]) scene.add(mesh(new THREE.BoxGeometry(0.12, HEAD - SILL, 0.07), frameM, X0 - 0.05, (SILL + HEAD) / 2, z + dz));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(WW, HEAD - SILL), glassM); gl.rotation.y = Math.PI / 2; gl.position.set(X0 - 0.06, (SILL + HEAD) / 2, z); scene.add(gl);
    // curtains: soft folds either side, a rod
    for (const s of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.55, HEAD - SILL + 0.55, 24, 1), p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.035); cg.computeVertexNormals(); cg.rotateY(Math.PI / 2);
      const cu = mesh(cg, std(0x9a5a4a, 0.95, { side: THREE.DoubleSide }), X0 + 0.12, (SILL + HEAD) / 2 + 0.2, z + s * (WW / 2 + 0.18)); scene.add(cu); }
    scene.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, WW + 1.2, 8).rotateX(Math.PI / 2), std(0x8a6a3a, 0.4, { metalness: 0.5 }), X0 + 0.14, HEAD + 0.2, z));
  });
  pan(X1 - X0, 0.9, 0.04, 0, 0.45, Z0 + 0.02); pan(X1 - X0, 0.9, 0.04, 0, 0.45, Z1 - 0.02); pan(0.04, 0.9, Z1 - Z0, X0 + 0.02, 0.45, 0);
  pan(0.04, 0.9, Z1 - (DZ + DW / 2), X1 - 0.02, 0.45, (Z1 + DZ + DW / 2) / 2); pan(0.04, 0.9, (DZ - DW / 2) - Z0, X1 - 0.02, 0.45, (Z0 + DZ - DW / 2) / 2);
  const rail = std(0xb08a5a, 0.5); for (const [w, d, x, z] of [[X1 - X0, 0.05, 0, Z0 + 0.04], [X1 - X0, 0.05, 0, Z1 - 0.04]]) scene.add(mesh(new THREE.BoxGeometry(w, 0.05, d), rail, x, 0.92, z));
  const DZ_OUT = -2.4;
  // outside the windows: lawn, a hedge, trees, a pine hill
  scene.add(mesh(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), std(0x7aa84f, 1), X0 - 30, -0.3, 0, false));
  const leafM = [std(0x5f9a45, 0.85), std(0x4a8a3c, 0.85), std(0x6aa24a, 0.85)], trunkM = std(0x6b4a32, 0.9);
  for (const [x, z, k] of [[-11, -5, 1.3], [-14, 2, 1.6], [-10, 6, 1.1], [-18, -1, 1.8], [-9, -1.5, 0.9]]) {
    scene.add(mesh(new THREE.CylinderGeometry(0.18 * k, 0.24 * k, 3 * k, 8), trunkM, x, 1.1 * k, z));
    for (let b = 0; b < 3; b++) scene.add(mesh(new THREE.SphereGeometry((1.4 - b * 0.25) * k, 14, 10), leafM[b], x + (b - 1) * 0.6 * k, (2.9 + b * 0.8) * k, z + (b % 2 ? 0.4 : -0.3) * k));
  }
  scene.add(mesh(rbox(0.9, 1.0, 22, 0.3), std(0x4a7a3a, 0.95), -7.5, 0.25, 0));
  // outside the front door: the drive, a lawn, a hedge
  scene.add(mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std(0x7aa84f, 1), 25.2, -0.02, 0, false));
  scene.add(mesh(new THREE.PlaneGeometry(6, 3.2).rotateX(-Math.PI / 2), std(0xb8b0a4, 0.9), 8.2, -0.01, DZ_OUT, false));
  scene.add(mesh(rbox(0.9, 1.1, 14, 0.3), std(0x4a7a3a, 0.95), 11.5, 0.45, 0));

  // the big TV on the front wall, a low cabinet under it (tvMat.emissiveMap is set by the shots)
  const TV = V(0.6, 1.55, Z0 + 0.06), TVW = 1.9, TVH = 1.07;
  scene.add(mesh(new THREE.BoxGeometry(TVW + 0.06, TVH + 0.06, 0.06), std(0x16161a, 0.35), TV.x, TV.y, Z0 + 0.03));
  const tvMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.25 });
  const tv = mesh(new THREE.PlaneGeometry(TVW, TVH), tvMat, TV.x, TV.y, Z0 + 0.065, false); scene.add(tv);
  const tvLight = new THREE.RectAreaLight(0xc8d8ff, 0, TVW, TVH); tvLight.position.set(TV.x, TV.y, Z0 + 0.1); tvLight.lookAt(TV.x, TV.y, 3); scene.add(tvLight);
  { const cab = new THREE.Group(); cab.position.set(TV.x, 0, Z0 + 0.3); scene.add(cab); cab.add(mesh(uvBox(2.2, 0.5, 0.45, 1), pbr("oak_veneer_01", [1, 1], { color: 0xc89a6a }), 0, 0.3, 0));
    for (const x of [-0.55, 0.55]) cab.add(mesh(new THREE.BoxGeometry(0.9, 0.36, 0.01), std(0xb8885a, 0.5), x, 0.3, 0.23)); for (const x of [-0.1, 0.1]) cab.add(mesh(new THREE.SphereGeometry(0.018, 8, 6), std(0xc8a050, 0.3, { metalness: 0.8 }), x, 0.3, 0.245)); }
  // the whiteboard (left of the TV)
  const wbc = canvas(1600, 1000), wbg = wbc.getContext("2d"), wbTex = ctex(wbc);
  const drawWB = (lines = []) => { wbg.fillStyle = "#fbfbf8"; wbg.fillRect(0, 0, 1600, 1000); for (let i = 0; i < 120; i++) { wbg.fillStyle = `rgba(150,160,170,${Math.random() * 0.05})`; wbg.fillRect(Math.random() * 1600, Math.random() * 1000, 80 + Math.random() * 300, 3 + Math.random() * 10); }
    wbg.textBaseline = "top"; lines.forEach((l) => { wbg.font = `400 ${l.px || 90}px 'Permanent Marker', 'Comic Sans MS', cursive`; wbg.fillStyle = l.c || "#1a3a8a"; wbg.fillText(l.t, l.x, l.y); }); wbTex.needsUpdate = true; };
  drawWB([{ t: "TODAY", x: 90, y: 60, px: 120 }, { t: "2:00  Bingo", x: 110, y: 260 }, { t: "4:00  Music", x: 110, y: 400 }, { t: "6:00  Dinner", x: 110, y: 540 }]);
  const WB = V(-2.55, 1.6, Z0 + 0.05);
  scene.add(mesh(new THREE.BoxGeometry(1.66, 1.06, 0.04), std(0xc8ccd2, 0.3, { metalness: 0.6 }), WB.x, WB.y, Z0 + 0.02)); scene.add(mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.25 }), WB.x, WB.y, Z0 + 0.045, false));
  scene.add(mesh(new THREE.BoxGeometry(1.5, 0.03, 0.07), std(0xc8ccd2, 0.3, { metalness: 0.6 }), WB.x, WB.y - 0.55, Z0 + 0.07));
  for (let i = 0; i < 3; i++) scene.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8).rotateZ(Math.PI / 2), std([0x1a3a8a, 0xc8323a, 0x2a2a2a][i], 0.5), WB.x - 0.4 + i * 0.16, WB.y - 0.52, Z0 + 0.08));
  // the wall clock (over the TV, right)
  const clock = new THREE.Group(); clock.position.set(2.35, 2.25, Z0 + 0.06); scene.add(clock);
  clock.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 40).rotateX(Math.PI / 2), std(0x6a4a2a, 0.4), 0, 0, 0.02));
  clock.add(mesh(new THREE.CircleGeometry(0.27, 40), new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.5 }), 0, 0, 0.056, false));
  const handM = std(0x1e1e24, 0.5), hH = new THREE.Group(), hM = new THREE.Group(); clock.add(hH, hM);
  hH.add(mesh(new THREE.BoxGeometry(0.026, 0.14, 0.01), handM, 0, 0.06, 0.065, false)); hM.add(mesh(new THREE.BoxGeometry(0.018, 0.21, 0.01), handM, 0, 0.095, 0.075, false));
  const setClock = (h, m) => { hM.rotation.z = -(m / 60) * TAU; hH.rotation.z = -(((h % 12) + m / 60) / 12) * TAU; }; setClock(2, 10);

  // furniture: the game table and chairs (centre), armchairs by the window, the sofa, the rocking chair
  const table = await safe(() => model("WoodenTable_01")); const TBL = V(-0.3, 0, 0.3);
  if (table) { table.position.copy(TBL); scene.add(table); }
  let tableY = 0.76; if (table) { scene.updateMatrixWorld(true); const hit = new THREE.Raycaster(V(TBL.x, 3, TBL.z), V(0, -1, 0)).intersectObject(table, true)[0]; if (hit) tableY = hit.point.y; }
  const chairs = [], wood = std(0x8a5a36, 0.55);
  for (const [x, z, ry] of [[TBL.x - 0.2, TBL.z + 0.85, 0], [TBL.x + 0.55, TBL.z + 0.85, 0], [TBL.x + 1.0, TBL.z - 0.1, Math.PI / 2]]) { const c = makeChair(wood); c.position.set(x, 0, z); c.rotation.y = ry; scene.add(c); chairs.push(c); }
  const arm1 = makeSofa(1, 0x6a8a9a); arm1.position.set(-3.7, 0, 1.5); arm1.rotation.y = Math.PI / 2 - 0.35; scene.add(arm1);      // Grandpa's chair, by the window
  const arm2 = makeSofa(1, 0xb06a5a); arm2.position.set(-3.6, 0, 3.3); arm2.rotation.y = Math.PI * 0.75; scene.add(arm2);
  const sofa = makeSofa(3, 0x8a9a6a); sofa.position.set(1.4, 0, 3.6); sofa.rotation.y = Math.PI; scene.add(sofa);
  const arm3 = makeSofa(1, 0xc8a05a); arm3.position.set(3.8, 0, 1.6); arm3.rotation.y = -Math.PI / 2 - 0.25; scene.add(arm3);
  const rock = await safe(() => model("Rockingchair_01")); if (rock) { rock.position.set(-3.8, 0, -3.4); rock.rotation.y = Math.PI * 0.3; scene.add(rock); }
  // a coffee table by the sofa, a knitted throw, a side lamp
  scene.add(mesh(rbox(1.1, 0.06, 0.55, 0.02), std(0x8a5a3a, 0.5), 1.4, 0.42, 2.55)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), std(0x6a4a2a, 0.5), 1.4 + sx * 0.48, 0.2, 2.55 + sz * 0.22));
  for (let i = 0; i < 3; i++) scene.add(mesh(new THREE.BoxGeometry(0.22, 0.03, 0.28), std([0xc8323a, 0x2a5a8a, 0xe8c050][i], 0.7), 1.2 + i * 0.05, 0.465 + i * 0.03, 2.55));
  const lampG = new THREE.Group(); lampG.position.set(-4.5, 0, -1.0); scene.add(lampG);
  lampG.add(mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 20), std(0x3a3a3a, 0.4, { metalness: 0.5 }), 0, 0.015, 0)); lampG.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 8), std(0x3a3a3a, 0.4, { metalness: 0.5 }), 0, 0.74, 0));
  lampG.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf4e8cc, emissive: 0xffd8a0, emissiveIntensity: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), 0, 1.5, 0));
  // the rug
  { const c = canvas(1024, 700), g = c.getContext("2d"); g.fillStyle = "#8a3a34"; g.fillRect(0, 0, 1024, 700); g.strokeStyle = "#e8c890"; g.lineWidth = 18; g.strokeRect(40, 40, 944, 620); g.strokeStyle = "#2a4a6a"; g.lineWidth = 10; g.strokeRect(80, 80, 864, 540);
    g.fillStyle = "#c8784a"; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { g.save(); g.translate(150 + i * 90, 150 + j * 100); g.rotate(Math.PI / 4); g.fillRect(-18, -18, 36, 36); g.restore(); }
    g.fillStyle = "#e8c890"; g.save(); g.translate(512, 350); g.rotate(Math.PI / 4); g.fillRect(-90, -90, 180, 180); g.restore(); g.fillStyle = "#2a4a6a"; g.save(); g.translate(512, 350); g.rotate(Math.PI / 4); g.fillRect(-55, -55, 110, 110); g.restore();
    const rug = mesh(new THREE.PlaneGeometry(3.6, 2.5).rotateX(-Math.PI / 2), std(0xffffff, 0.98, { map: ctex(c) }), -0.6, 0.006, 0.6, false); scene.add(rug); }
  // the back wall: bookshelf, grandfather clock, plants; Grandpa's photographs on the back wall near his chair
  const shelf = await safe(() => model("Shelf_01")); if (shelf) { shelf.position.set(3.2, 0, Z1 - 0.3); shelf.rotation.y = Math.PI; scene.add(shelf);
    const bcol = [0xa84a3a, 0x3a5a8a, 0xc8a04a, 0x4a7a4a, 0x7a4a7a, 0xc87a3a]; for (const y of [0.42, 0.9, 1.38]) for (let k = 0; k < 9; k++) { const h = 0.22 + ((k * 37) % 7) * 0.012; scene.add(mesh(new THREE.BoxGeometry(0.06 + ((k * 13) % 3) * 0.015, h, 0.18), std(bcol[(k + y * 7) % 6 | 0], 0.7), 2.82 + k * 0.09, y + h / 2, Z1 - 0.18)); } }
  const gfc = await safe(() => model("vintage_grandfather_clock_01")); if (gfc) { gfc.position.set(4.45, 0, 3.9); gfc.rotation.y = -Math.PI / 2; scene.add(gfc); }
  const pots = [await safe(() => model("potted_plant_01")), await safe(() => model("potted_plant_02"))];
  for (const [i, x, z, s] of [[1, -4.55, -4.05, 1.0], [0, 4.5, -4.05, 0.9], [1, -1.0, 4.1, 0.9], [0, -4.6, 4.1, 1.0]]) if (pots[i]) { const p = pots[i].clone(true); p.scale.setScalar(s); p.position.set(x, 0, z); scene.add(p); }
  const frames = [];
  const frame = (kind, seed, x, y, z, ry, w = 0.5, h = 0.38) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    g.add(mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.03), std(0x4a3222, 0.5), 0, 0, 0)); g.add(mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), new THREE.MeshStandardMaterial({ color: 0xf6f0e0, roughness: 0.9 }), 0, 0, 0.016, false));
    g.add(mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), new THREE.MeshStandardMaterial({ map: photoTex(kind, seed), roughness: 0.35 }), 0, 0, 0.018, false)); frames.push(g); return g; };
  // the photo wall: behind Grandpa's chair, on the back wall left of the shelf
  [[0, 1, -3.4, 1.85], [1, 2, -2.75, 1.95], [2, 3, -3.4, 1.35], [3, 4, -2.75, 1.38], [1, 5, -2.1, 1.65]].forEach(([k, sd, x, y], i) => frame(k, sd, x, y, Z1 - 0.03, Math.PI, i === 3 ? 0.62 : 0.5, i === 3 ? 0.46 : 0.38));
  // the front door: two glass-paned doors, the sign over it
  const doors = [];
  for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(X1 + 0.02, 0, DZ + s * DW / 2); scene.add(d);
    const leaf = new THREE.Group(); leaf.position.z = -s * DW / 4; d.add(leaf);
    leaf.add(mesh(new THREE.BoxGeometry(0.05, DH - 0.02, 0.1), frameM, 0, DH / 2, s * (DW / 4 - 0.05))); leaf.add(mesh(new THREE.BoxGeometry(0.05, DH - 0.02, 0.1), frameM, 0, DH / 2, -s * (DW / 4 - 0.05)));
    for (const y of [0.05, 0.9, DH - 0.06]) leaf.add(mesh(new THREE.BoxGeometry(0.05, y === 0.9 ? 0.08 : 0.1, DW / 2), frameM, 0, y, 0));
    leaf.add(mesh(new THREE.BoxGeometry(0.05, 0.85, DW / 2 - 0.1), frameM, 0, 0.47, 0)); const gl = mesh(new THREE.PlaneGeometry(DW / 2 - 0.16, DH - 1.05).rotateY(Math.PI / 2), glassM, 0, (DH + 0.9) / 2, 0, false); leaf.add(gl);
    leaf.add(mesh(new THREE.BoxGeometry(0.06, 0.3, 0.025), std(0xc8a050, 0.3, { metalness: 0.8 }), -0.05, 1.05, -s * (DW / 4 - 0.12))); doors.push(d); }
  { const c = canvas(1024, 256), g = c.getContext("2d"); g.fillStyle = "#2a5a4a"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#e8d8a0"; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
    g.fillStyle = "#f4ead0"; g.font = "700 120px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SUNNY PINES", 512, 130);
    g.fillStyle = "#ffd25a"; g.beginPath(); g.arc(120, 128, 40, 0, TAU); g.arc(904, 128, 40, 0, TAU); g.fill();
    const sg = mesh(new THREE.PlaneGeometry(1.5, 0.375), std(0xffffff, 0.6, { map: ctex(c) }), X1 - 0.03, DH + 0.3, DZ, false); sg.rotation.y = -Math.PI / 2; scene.add(sg); }
  // a coat rack by the door
  { const r = new THREE.Group(); r.position.set(4.55, 0, -3.9); scene.add(r); r.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.8, 10), std(0x5a3a26, 0.5), 0, 0.9, 0)); r.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 16), std(0x5a3a26, 0.5), 0, 0.02, 0));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const p = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), std(0x5a3a26, 0.5), Math.cos(a) * 0.07, 1.72, Math.sin(a) * 0.07); p.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); r.add(p); }
    r.add(mesh(rbox(0.3, 0.7, 0.12, 0.05), std(0x4a5a7a, 0.9), 0.08, 1.35, 0.06)); }

  // light: the afternoon sun low through the windows, sky fill, warm lamps
  const sun = new THREE.DirectionalLight(0xffe0b0, 4.6); sun.position.set(-14, 6.5, 3); sun.target.position.set(0, 0, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xeef2ff, 0xc09a70, 0.85); scene.add(hemi);
  const fill = new THREE.PointLight(0xffe8d0, 9, 12, 1.5); fill.position.set(1.0, 2.6, 1.0); scene.add(fill);
  const fill2 = new THREE.PointLight(0xffe8d0, 6, 10, 1.5); fill2.position.set(1.5, 2.6, -2.8); scene.add(fill2);
  const lampL = new THREE.PointLight(0xffc888, 1.5, 4, 1.6); lampL.position.set(-4.5, 1.45, -1.0); scene.add(lampL);
  const dN = 400, dpos = new Float32Array(dN * 3), dseed = Array.from({ length: dN }, () => [Math.random(), Math.random(), Math.random()]);
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xfff2d0, size: 0.011, transparent: true, opacity: 0.5, depthWrite: false })));
  const setDust = (t) => { dseed.forEach(([a, b, c], i) => { dpos[i * 3] = X0 + 0.3 + a * 5 + Math.sin(t * 0.3 + i) * 0.05; dpos[i * 3 + 1] = 0.3 + ((b + t * 0.01) % 1) * 2.4; dpos[i * 3 + 2] = Z0 + 0.6 + c * 8 + Math.cos(t * 0.2 + i) * 0.05; }); dgeo.attributes.position.needsUpdate = true; };
  setDust(0);

  return { scene, camera, sky, sun, hemi, fill, fill2, lampL, glowM, X0, X1, Z0, Z1, HH, SILL, HEAD, WZ, DZ, DW, TV, TVW, TVH, tv, tvMat, tvLight, WB, drawWB, setClock, clock, TBL, tableY, chairs, arm1, arm2, arm3, sofa, rock, frames, doors, setDust,
    sunDir: sun.position.clone().sub(sun.target.position).normalize(), bloom: { strength: 0.35, radius: 0.5, threshold: 0.9 }, exposure: 1, post: {} };
}

export async function createGarden(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 600);
  const sky = await hdri(renderer, scene, "qwantani_dusk_2_puresky_2k.hdr"); sky.apply(scene, 0.7, 0.6, 0);
  scene.backgroundRotation = new THREE.Euler(0, 2.25, 0); scene.environmentRotation = new THREE.Euler(0, 2.25, 0);   // the sun low in the -z sky
  scene.fog = new THREE.Fog(0xe8a888, 90, 340);
  // the lawn: a big ground with gentle hills toward the sunset, the grass texture, a paved path
  const grassM = pbr("leafy_grass", [1, 1], { color: 0xc8d8a0 }); for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (grassM[k]) grassM[k].repeat.set(60, 60);
  const gg = new THREE.PlaneGeometry(240, 240, 120, 120).rotateX(-Math.PI / 2); { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
    p.setY(i, d < 14 ? 0 : (d - 14) * 0.04 * (1 + Math.sin(x * 0.05) * 0.6 + Math.cos(z * 0.07) * 0.4) * (z < 0 ? 0.6 : 1.4)); } gg.computeVertexNormals(); }
  const ground = mesh(gg, grassM, 0, 0, 0, false); scene.add(ground);
  const pave = pbr("rectangular_paving", [1, 1], { color: 0xe8dcc8 }); for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (pave[k]) pave[k].repeat.set(1, 8);
  scene.add(mesh(new THREE.PlaneGeometry(1.4, 16).rotateX(-Math.PI / 2), pave, -1.6, 0.01, 4, false));
  scene.add(mesh(new THREE.CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), pave, 0, 0.012, 0.3, false));
  // the bench (facing -z, toward the sun)
  const bench = await safe(() => model("painted_wooden_bench")); if (bench) { bench.position.set(0, 0, 0.35); bench.rotation.y = Math.PI; scene.add(bench); }
  let benchY = 0.45; if (bench) { scene.updateMatrixWorld(true); const hit = new THREE.Raycaster(V(0, 3, 0.35), V(0, -1, 0)).intersectObject(bench, true)[0]; if (hit) benchY = hit.point.y; }
  // trees and shrubs
  const jac = await safe(() => model("jacaranda_tree")); if (jac) { const j = jac.clone(true); j.position.set(6.5, 0, 4.8); j.rotation.y = 1.2; scene.add(j); const j2 = jac.clone(true); j2.position.set(-12, 0, 7); j2.scale.setScalar(0.9); scene.add(j2); }
  const pine = await safe(() => model("pine_tree_01")); if (pine) for (const [x, z, s] of [[-22, -26, 1.2], [-17, -34, 1.0], [18, -30, 1.3], [24, -22, 1.1], [30, -36, 1.4], [-30, -18, 1.0], [-26, -40, 1.1], [34, -16, 0.9]]) { const p = pine.clone(true); p.position.set(x, (Math.hypot(x, z) - 14) * 0.04 * 0.6, z); p.scale.setScalar(s); scene.add(p); }
  const shrubs = [await safe(() => model("shrub_01")), await safe(() => model("shrub_02")), await safe(() => model("shrub_03"))].filter(Boolean);
  if (shrubs.length) for (const [i, x, z, s] of [[0, -3.4, 6.2, 1.1], [1, 3.4, 6.4, 1.0], [2, -4.4, -1.5, 1.2], [0, 5.5, -2.5, 1.3], [1, -6.8, 5.5, 1.1], [2, 3.6, -4.5, 0.9]]) { const sh = shrubs[i % shrubs.length].clone(true); sh.position.set(x, 0, z); sh.scale.setScalar(s); scene.add(sh); }
  const grass = await safe(() => model("grass_medium_01")); if (grass) for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 2.2 + (i % 9) * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r; if ((Math.abs(x + 1.6) < 1 && z > -1) || (z > 1.5 && Math.abs(x) < 2.5)) continue; const g = grass.clone(true); g.position.set(x, 0, z); g.rotation.y = a; g.scale.setScalar(0.8 + (i % 4) * 0.15); scene.add(g); }
  // the back of the building behind the bench: plaster, a row of lit windows, a roof edge
  const bld = new THREE.Group(); bld.position.set(0, 0, 9); scene.add(bld);
  const plM = pbr("yellow_plaster", [1, 1], { color: 0xf4e8d0 }); for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (plM[k]) plM[k].repeat.set(8, 2);
  bld.add(mesh(new THREE.BoxGeometry(30, 6.4, 0.4), plM, 0, 3.2, 0)); bld.add(mesh(new THREE.BoxGeometry(31, 0.3, 1.2), std(0x6a4a3a, 0.7), 0, 6.5, -0.2));
  const winM = new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffc070, emissiveIntensity: 1.4 });
  for (let i = -6; i <= 6; i++) for (const y of [1.6, 4.6]) { if (i === 0 && y < 3) continue; bld.add(mesh(new THREE.BoxGeometry(1.3, 1.4, 0.05), std(0xf8f4ea, 0.5), i * 2.2, y, -0.22)); bld.add(mesh(new THREE.PlaneGeometry(1.1, 1.2), winM, i * 2.2, y, -0.25, false).rotateY(Math.PI)); }
  bld.add(mesh(new THREE.BoxGeometry(1.8, 2.6, 0.05), std(0xf8f4ea, 0.5), 0, 1.3, -0.22)); bld.add(mesh(new THREE.PlaneGeometry(1.5, 2.4), winM, 0, 1.2, -0.25, false).rotateY(Math.PI));
  // lamp posts along the path, a low hedge either side
  const lp = await safe(() => model("street_lamp_02")); const lamps = [];
  if (lp) for (const [x, z] of [[-2.7, 2.2], [-2.7, 7.0]]) { const l = lp.clone(true); l.position.set(x, 0, z); scene.add(l); const L = new THREE.PointLight(0xffc070, 4, 8, 1.6); L.position.set(x, 3.2, z); scene.add(L); lamps.push(L); }
  for (const s of [-1, 1]) scene.add(mesh(rbox(9, 0.8, 0.8, 0.3), std(0x3e6a34, 0.95), s * 8.5, 0.35, 6.5));
  // the low sun in the -z sky, warm; a cool fill from the sky behind
  const sun = new THREE.DirectionalLight(0xffb070, 3.2); sun.position.set(0, 5.6, -30); sun.target.position.set(0, 0, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 80 }); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xb8c8ff, 0x8a6a4a, 0.5); scene.add(hemi);
  const fill = new THREE.PointLight(0xffd0a0, 4, 10, 1.5); fill.position.set(0, 2.5, -3); scene.add(fill);
  return { scene, camera, sky, sun, hemi, fill, lamps, bench, benchY, bld, sunDir: sun.position.clone().sub(sun.target.position).normalize(), bloom: { strength: 0.45, radius: 0.6, threshold: 0.85 }, exposure: 0.88, post: {} };
}
