// TRAIL CAM: a pine forest a mile from Dale's cabin, and the cabin. Built from Poly Haven's CC0 photoscanned "pine
// forest" kit (firs, ferns, mossy rocks, stumps, roots, a fallen trunk, dry branches, grass) on real forest-floor and
// leaf-litter textures, with tall pine trunks made here (the scanned full-size pines are 1 GB of geometry: in a trail
// camera's frame you only ever see trunks anyway). Night is lit the way a trail camera sees it: by its own infrared
// flash, falling off fast into black. Day uses a misty-pines HDRI. The cabin (siding, roof, porch, window) and its one
// room (bed, table, laptop, lantern) are built here from Poly Haven planks / floor textures and furniture scans.
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { V, clamp, lerp, model, pieces, pbr, tex, hdri, noiseCanvas, canvas, ctex, glowTex, rng } from "./kit.js";
import { mergeGeometries as mergeGeos } from "three/addons/utils/BufferGeometryUtils.js";

// the ground's gentle rise and fall (flattened along the trail, the road and the cabin clearing)
const trailX = (z) => 1.2 * Math.sin(z * 0.055) - 0.4;
export const CABIN = V(-9, 0, -46);
function rawH(x, z) { return 0.45 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 0.22 * Math.sin(x * 0.27 + z * 0.21) + 0.08 * Math.sin(x * 0.83 - z * 0.67) + 0.05 * Math.sin(x * 1.9 + z * 1.3); }
export function groundY(x, z) {
  const dt = Math.abs(x - trailX(z)), flatT = clamp(1 - (dt - 0.8) / 2.5);
  const dc = Math.hypot(x - CABIN.x, z - CABIN.z), flatC = clamp(1 - (dc - 7) / 6);
  const road = clamp(1 - (Math.abs(z - (CABIN.z + 9)) - 2) / 3) * (x > CABIN.x - 30 ? 1 : 0);
  const f = Math.max(flatT * 0.8, flatC, road * 0.9);
  return rawH(x, z) * (1 - f) + (flatC > 0 ? 0 : 0);
}

// a tall pine trunk: tapered, slightly crooked, with a root flare; bark is the Poly Haven pine bark
function trunkGeo(r, h, seed) {
  const R = rng(seed), g = new THREE.CylinderGeometry(r * 0.35, r, h, 28, 60, true); g.translate(0, h / 2, 0);
  const p = g.attributes.position, bend = [(R() - 0.5) * 0.6, (R() - 0.5) * 0.6], ph = R() * 6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = y / h;
    const flare = 1 + 0.9 * Math.exp(-y * 3.2) * (0.75 + 0.25 * Math.sin(a * 5 + ph)), bark = 1 + 0.03 * Math.sin(a * 13 + y * 3) + 0.02 * Math.sin(a * 29 - y * 7);
    p.setXYZ(i, x * flare * bark + bend[0] * k * k * h * 0.06, y, z * flare * bark + bend[1] * k * k * h * 0.06);
  }
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r * 2 * Math.PI / 0.9)), uv.getY(i) * h / 0.9);
  return g;
}

export async function createForest(renderer) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.03, 400);
  const fog = new THREE.FogExp2(0x000000, 0.03); scene.fog = fog;
  const [day, night] = await Promise.all([hdri(renderer, scene, "misty_pines_2k.hdr"), hdri(renderer, scene, "moonless_golf_1k.hdr")]);

  // ---- the forest floor: needles and soil, patches of brown leaf litter, a muddy trail
  const SZ = 160, SEG = 200;
  const gGeo = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); gGeo.rotateX(-Math.PI / 2);
  { const p = gGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i))); gGeo.computeVertexNormals(); }
  const gm = pbr("forest_ground_04", [SZ / 2.2, SZ / 2.2], { roughness: 1, envMapIntensity: 0.9 });
  const leafD = tex("tex/forest_leaves_02/diff.jpg", true, [SZ / 2.6, SZ / 2.6]), leafN = tex("tex/forest_leaves_02/nor_gl.jpg", false, [SZ / 2.6, SZ / 2.6]);
  const mudD = tex("tex/muddy_tracks/diff.jpg", true, [SZ / 3, SZ / 3]), mudN = tex("tex/muddy_tracks/nor_gl.jpg", false, [SZ / 3, SZ / 3]);
  const mask = ctex(noiseCanvas(512, 7, 21, 5), false); mask.wrapS = mask.wrapT = THREE.RepeatWrapping;
  gm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { leafD: { value: leafD }, leafN: { value: leafN }, mudD: { value: mudD }, mudN: { value: mudN }, lmask: { value: mask } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D leafD, leafN, mudD, mudN, lmask; varying vec3 vWP;
      float trailMask(vec3 p) { float tx = 1.2 * sin(p.z * 0.055) - 0.4; float d = abs(p.x - tx) + (texture2D(lmask, p.xz * 0.05).r - 0.5) * 1.2; return 1.0 - smoothstep(0.45, 1.1, d); }
      float roadMask(vec3 p) { float d = abs(p.z - (${(CABIN.z + 9).toFixed(1)})) + (texture2D(lmask, p.xz * 0.04).r - 0.5) * 1.5; return (1.0 - smoothstep(1.4, 2.4, d)) * step(${(CABIN.x - 30).toFixed(1)}, p.x); }
      float leafMask(vec3 p) { return smoothstep(0.5, 0.62, texture2D(lmask, p.xz * 0.02).r); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
      float lm = leafMask(vWP), tm = max(trailMask(vWP), roadMask(vWP)) ;
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(leafD, vMapUv * 0.85).rgb, lm * 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(mudD, vMapUv * 0.73).rgb * 0.85, tm);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float lm2 = leafMask(vWP), tm2 = max(trailMask(vWP), roadMask(vWP)); vec3 n2 = texture2D(leafN, vNormalMapUv * 0.85).xyz * 2.0 - 1.0; vec3 n3 = texture2D(mudN, vNormalMapUv * 0.73).xyz * 2.0 - 1.0;
        vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0; mapN = normalize(mix(mix(mapN, n2, lm2 * 0.8), n3, tm2)); mapN.xy *= normalScale; normal = normalize(tbn * mapN); }`);
  };
  const ground = new THREE.Mesh(gGeo, gm); ground.receiveShadow = true; scene.add(ground);
  ground.geometry.setAttribute("uv1", ground.geometry.attributes.uv);

  // ---- trunks (procedural) and their dead lower branches
  const barkM = pbr("pine_bark", [1, 1], { roughness: 1, envMapIntensity: 0.8 });
  const geos = Array.from({ length: 7 }, (_, i) => trunkGeo(0.16 + i * 0.035, 30, 100 + i));
  const stubGeo = (() => { const parts = [], main = new THREE.ConeGeometry(0.035, 1.8, 6, 4); main.translate(0, 0.9, 0); { const p = main.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 3) * 0.04); p.setZ(i, p.getZ(i) + y * y * 0.05); } } parts.push(main);
    for (let k = 0; k < 5; k++) { const tw = new THREE.ConeGeometry(0.01, 0.5 + k * 0.05, 4); tw.translate(0, 0.25, 0); tw.rotateZ((k % 2 ? 1 : -1) * (0.6 + k * 0.1)); tw.rotateY(k * 1.7); tw.translate(0, 0.35 + k * 0.28, 0); parts.push(tw); }
    return mergeGeos(parts); })();
  const stubM = new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 1 });
  const trees = [], R = rng(77), keepOut = [];
  const okAt = (x, z, d) => Math.abs(x - trailX(z)) > 1.6 && Math.hypot(x - CABIN.x, z - CABIN.z) > 9.5 && Math.abs(z - (CABIN.z + 9)) > 3 && trees.every((t) => Math.hypot(t.x - x, t.z - z) > d) && keepOut.every(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) > kr);
  // the camera's own tree, beside the trail
  const CT = { x: 2.3, z: 4.0, r: 0.27 };
  trees.push({ x: CT.x, z: CT.z, gi: 4 });
  for (let i = 0; i < 2400 && trees.length < 230; i++) {
    const x = (R() - 0.5) * 120, z = (R() - 0.5) * 120 - 10; const d = 2.4 + R() * 2.2;
    if (okAt(x, z, d)) trees.push({ x, z, gi: Math.floor(R() * 7) });
  }
  // (instanced: one draw per trunk shape and one for all the branches; same layout, same random sequence)
  const trunkMats = geos.map(() => []), stubMats = [], o3 = new THREE.Object3D();
  trees.forEach((t, i) => {
    o3.position.set(t.x, groundY(t.x, t.z) - 0.05, t.z); o3.rotation.set(0, R() * 6, 0); o3.scale.setScalar(1); o3.updateMatrix(); trunkMats[t.gi].push(o3.matrix.clone()); const baseY = o3.position.y;
    const r0 = 0.16 + t.gi * 0.035;   // (nothing low on the camera's own tree)
    for (let k = 0; k < 16; k++) { const a = R() * 6.28, y = (i === 0 ? 3.2 : 1.7) + k * 0.62 + R() * 0.6; o3.position.set(t.x + Math.cos(a) * r0 * 0.7, baseY + y, t.z + Math.sin(a) * r0 * 0.7); o3.rotation.set(0, -a, 0); o3.rotateZ(-(1.9 + R() * 0.5)); o3.scale.setScalar((0.5 + R() * 0.9) * (1 + k * 0.03)); o3.updateMatrix(); stubMats.push(o3.matrix.clone()); }
  });
  const outdoor = new THREE.Group(); scene.add(outdoor);   // hidden while we're inside the cabin
  // instanced, in 16 m squares of forest so whatever's off-screen is skipped
  const inst = (geo, mat, list, shadow = true) => { const cells = new Map(), p = new THREE.Vector3();
    for (const x of list) { p.setFromMatrixPosition(x); const k = `${Math.floor(p.x / 16)},${Math.floor(p.z / 16)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(x); }
    for (const l of cells.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); outdoor.add(m); } };
  geos.forEach((g, i) => trunkMats[i].length && inst(g, barkM, trunkMats[i]));
  inst(stubGeo, stubM, stubMats);
  const trunkMeshes = geos.map((g) => new THREE.Mesh(g, barkM));   // loose copies, for a shot that needs one tree of its own

  // ---- the scanned understory
  const [firM, firS, ferns, rocks1, rocks2, stump, log, branches, grass, roots, moss] = await Promise.all([
    pieces("fir_sapling_medium", { slim: true }), pieces("fir_sapling", { slim: true }), pieces("fern_02"), pieces("rock_moss_set_01"), pieces("rock_moss_set_02"),
    model("tree_stump_01"), model("dead_tree_trunk"), pieces("dry_branches_medium_01"), pieces("grass_medium_01"), pieces("pine_roots"), pieces("moss_01")]);
  const placed = new Map();   // source -> placement matrices; drawn instanced at the end
  const place = (src, x, z, s = 1, ry = R() * 6.28, sink = 0.02) => { o3.position.set(x, groundY(x, z) - sink, z); o3.rotation.set(0, ry, 0); o3.scale.setScalar(s); o3.updateMatrix(); if (!placed.has(src)) placed.set(src, []); placed.get(src).push(o3.matrix.clone()); return null; };
  const pick = (obj) => { const v = Object.values(obj); return v[Math.floor(R() * v.length)]; };
  const scatter = (n, fn, d = 0.8, area = [-60, 60, -70, 50]) => { let c = 0; for (let i = 0; i < n * 20 && c < n; i++) { const x = lerp(area[0], area[1], R()), z = lerp(area[2], area[3], R()); if (Math.abs(x - trailX(z)) > d && Math.hypot(x - CABIN.x, z - CABIN.z) > 8 && Math.abs(z - (CABIN.z + 9)) > 2.6 && trees.every((t) => Math.hypot(t.x - x, t.z - z) > 0.5)) { fn(x, z); c++; } } };
  // dense near the camera tree and its view down the trail, sparser further out
  const near = [-14, 16, -26, 14];
  scatter(150, (x, z) => place(pick(ferns), x, z, 0.8 + R() * 0.7), 0.9, near);
  scatter(120, (x, z) => place(pick(ferns), x, z, 0.7 + R() * 0.8), 1.0);
  scatter(12, (x, z) => place(pick(firM), x, z, 0.55 + R() * 0.5), 2.0, near);
  scatter(16, (x, z) => place(pick(firM), x, z, 0.6 + R() * 0.5), 2.0);
  scatter(18, (x, z) => place(pick(firS), x, z, 0.9 + R() * 0.8), 1.4, near);
  scatter(14, (x, z) => place(pick(rocks1), x, z, 0.5 + R() * 0.6, undefined, 0.1), 1.2);
  scatter(10, (x, z) => place(pick(rocks2), x, z, 0.5 + R() * 0.6, undefined, 0.1), 1.2);
  scatter(60, (x, z) => place(pick(branches), x, z, 0.9 + R() * 0.6), 0.6, near);
  scatter(80, (x, z) => place(pick(grass), x, z, 0.8 + R() * 0.5), 0.5, near);
  scatter(40, (x, z) => place(pick(moss), x, z, 3 + R() * 3), 0.6, near);
  trees.slice(0, 80).forEach((t) => { if (R() < 0.5) place(pick(roots), t.x, t.z, 0.6 + R() * 0.3); });
  place(stump, -2.4, -3.5, 1.1); place(stump, 4.8, -11, 0.9); place(stump, -6, 9, 1.0);
  place(log, -1.9, -8.6, 1.6, 0.4); place(log, 5.5, -2, 1.3, 2.2);
  for (const [src, list] of placed) { src.updateMatrixWorld(true); src.traverse((mesh) => { if (!mesh.isMesh) return; const rel = mesh.matrixWorld.clone(); inst(mesh.geometry, mesh.material, list.map((m) => m.clone().multiply(rel))); }); }

  // ---- the trail camera on its tree: a camo box with a dark lens, an IR flash grid, a strap round the trunk
  const camC = canvas(256, 256), cg = camC.getContext("2d"); cg.fillStyle = "#4a4a32"; cg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { cg.fillStyle = ["#2e3020", "#5e5a3a", "#3a2e22", "#6a6a48"][i % 4]; cg.beginPath(); cg.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 30, 6 + Math.random() * 18, Math.random() * 3, 0, 7); cg.fill(); }
  const camoM = new THREE.MeshStandardMaterial({ map: ctex(camC), roughness: 0.8 });
  const tcam = new THREE.Group(); { const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.075), camoM); body.castShadow = true; tcam.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.13), new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.35, metalness: 0.2 })); face.position.z = 0.0381; tcam.add(face);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 24), new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.05, metalness: 0.3, clearcoat: 1 })); lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.015, 0.042); tcam.add(lens);
    const ledM = new THREE.MeshStandardMaterial({ color: 0x1a0606, emissive: 0xff1a10, emissiveIntensity: 0, roughness: 0.4 }); tcam.userData.ledM = ledM;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 12), ledM); l.position.set(-0.03 + c * 0.012, 0.03 + r * 0.011, 0.0385); tcam.add(l); }
    const pir = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xd8d8cc, roughness: 0.2, transmission: 0.3 })); pir.rotation.x = Math.PI / 2; pir.position.set(0, -0.05, 0.039); tcam.add(pir);
  }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(CT.r * 1.02 + 0.03, 0.006, 4, 40), new THREE.MeshStandardMaterial({ color: 0x1e2016, roughness: 0.9 })); strap.scale.set(1, 1, 2.6); strap.rotation.x = Math.PI / 2;
  const CTy = groundY(CT.x, CT.z);
  // the camera faces back down the trail (toward -z, a little toward the trail)
  const camYaw = Math.atan2(trailX(-6) - CT.x, -6 - CT.z);
  const camOn = new THREE.Group(); camOn.position.set(CT.x, CTy + 1.0, CT.z); camOn.rotation.y = camYaw; scene.add(camOn);
  tcam.position.set(0, 0, CT.r + 0.07); camOn.add(tcam);
  strap.position.set(CT.x, CTy + 1.0, CT.z); scene.add(strap);
  const lensW = () => tcam.localToWorld(V(0, -0.015, 0.05));

  // ---- the cabin: plank siding, a dark shingled roof, a porch, a lit window; one room inside
  const cab = new THREE.Group(); cab.position.copy(CABIN); cab.position.y = groundY(CABIN.x, CABIN.z); scene.add(cab);
  const CW = 6.0, CD = 4.6, CH = 2.7;   // outside size (x, z, wall height)
  const sideM = pbr("weathered_plank_siding", [3, 1.4], { roughness: 0.95, envMapIntensity: 0.6 }), inM = pbr("wood_plank_wall", [3, 1.3], { roughness: 0.9 }), floorM = pbr("old_wood_floor", [3, 2.3], { roughness: 0.8 });
  const roofM = pbr("weathered_plank_siding", [4, 2], { color: 0x5a5a5a, roughness: 1 });
  const WIN = { x: -CW / 2, z: 0.4, y: 1.0, w: 1.0, h: 1.0 };   // the window on the west wall (toward the woods)
  function wall(len, h, holes = []) {   // a wall slab with rectangular holes (shape extrude), outside face +z
    const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.lineTo(-len / 2, 0);
    holes.forEach(([cx, cy, w, hh]) => { const p = new THREE.Path(); p.moveTo(cx - w / 2, cy); p.lineTo(cx - w / 2, cy + hh); p.lineTo(cx + w / 2, cy + hh); p.lineTo(cx + w / 2, cy); p.lineTo(cx - w / 2, cy); s.holes.push(p); });
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }); g.translate(0, 0, -0.14);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
    g.setAttribute("uv1", g.attributes.uv);
    const m = new THREE.Mesh(g, [sideM, sideM]); m.castShadow = m.receiveShadow = true; return m;
  }
  const wS = wall(CW, CH, [[1.4, 0, 0.95, 2.05]]); wS.position.set(0, 0, CD / 2); cab.add(wS);   // front, the door
  const wN = wall(CW, CH); wN.position.set(0, 0, -CD / 2); wN.rotation.y = Math.PI; cab.add(wN);
  const wW = wall(CD, CH, [[-WIN.z, WIN.y, WIN.w, WIN.h]]); wW.position.set(-CW / 2, 0, 0); wW.rotation.y = -Math.PI / 2; cab.add(wW);
  const wE = wall(CD, CH); wE.position.set(CW / 2, 0, 0); wE.rotation.y = Math.PI / 2; cab.add(wE);
  // inside lining (the room's own plank walls) and floor/ceiling
  const room = new THREE.Group(); cab.add(room);
  const lin = (w, h, x, z, ry) => { const g = new THREE.PlaneGeometry(w, h); g.setAttribute("uv1", g.attributes.uv); const m = new THREE.Mesh(g, inM); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; room.add(m); return m; };
  lin(CW - 0.3, CH, 0, -CD / 2 + 0.15, 0); lin(CD - 0.3, CH, CW / 2 - 0.15, 0, -Math.PI / 2);
  { // west lining with the window hole, south lining with the door hole
    const mk = (len, holes, x, z, ry) => { const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, CH); s.lineTo(-len / 2, CH); s.lineTo(-len / 2, 0);
      holes.forEach(([cx, cy, w, hh]) => { const p = new THREE.Path(); p.moveTo(cx - w / 2, cy); p.lineTo(cx - w / 2, cy + hh); p.lineTo(cx + w / 2, cy + hh); p.lineTo(cx + w / 2, cy); p.lineTo(cx - w / 2, cy); s.holes.push(p); });
      const g = new THREE.ShapeGeometry(s); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2 + 0.5, uv.getY(i) / 2); g.setAttribute("uv1", g.attributes.uv);
      const m = new THREE.Mesh(g, inM); m.position.set(x, 0, z); m.rotation.y = ry; m.receiveShadow = true; room.add(m); };
    mk(CD - 0.3, [[WIN.z, WIN.y, WIN.w, WIN.h]], -CW / 2 + 0.15, 0, Math.PI / 2);
    mk(CW - 0.3, [[-1.4, 0, 0.95, 2.05]], 0, CD / 2 - 0.15, Math.PI);
  }
  { const g = new THREE.PlaneGeometry(CW - 0.3, CD - 0.3); g.setAttribute("uv1", g.attributes.uv); const f = new THREE.Mesh(g, floorM); f.rotation.x = -Math.PI / 2; f.position.y = 0.02; f.receiveShadow = true; room.add(f);
    const c = new THREE.Mesh(g, pbr("wood_plank_wall", [3, 2], { color: 0x6a5a4a })); c.rotation.x = Math.PI / 2; c.position.y = CH - 0.01; room.add(c); }
  // ceiling beams
  for (let i = -2; i <= 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, CD - 0.3), pbr("pine_bark", [1, 3], { color: 0x8a7a6a })); b.position.set(i * 1.2, CH - 0.1, 0); b.castShadow = true; room.add(b); }
  // roof: two pitched slabs with an overhang, a ridge beam
  const pitch = 0.5, RL = (CW / 2 + 0.5) / Math.cos(pitch);
  [-1, 1].forEach((sd) => { const g = new THREE.BoxGeometry(RL, 0.1, CD + 1.2); g.setAttribute("uv1", g.attributes.uv); const r = new THREE.Mesh(g, roofM); r.position.set(sd * (CW / 4 + 0.25), CH + Math.tan(pitch) * (CW / 4 + 0.25) - 0.05 , 0); r.rotation.z = -sd * pitch; r.castShadow = r.receiveShadow = true; cab.add(r); });
  { const tri = new THREE.Shape(); tri.moveTo(-CW / 2, 0); tri.lineTo(CW / 2, 0); tri.lineTo(0, Math.tan(pitch) * CW / 2); tri.lineTo(-CW / 2, 0);
    [CD / 2, -CD / 2].forEach((z) => { const g = new THREE.ShapeGeometry(tri); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2); g.setAttribute("uv1", g.attributes.uv); const m = new THREE.Mesh(g, sideM); m.position.set(0, CH, z); if (z < 0) m.rotation.y = Math.PI; cab.add(m); }); }
  // the window: frame, mullions, glass (reflective, faintly dirty)
  const frameM = new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.8 });
  const win = new THREE.Group(); win.position.set(-CW / 2 + 0.02, WIN.y, WIN.z); win.rotation.y = -Math.PI / 2; cab.add(win);
  [[0, WIN.h / 2, WIN.w + 0.12, 0.07], [0, -WIN.h / 2, WIN.w + 0.16, 0.09], [-WIN.w / 2, 0, 0.07, WIN.h + 0.1], [WIN.w / 2, 0, 0.07, WIN.h + 0.1], [0, 0, 0.04, WIN.h], [0, 0, WIN.w, 0.04]].forEach(([x, y, w, h]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frameM); b.position.set(x, y + WIN.h / 2, 0.01); b.castShadow = true; win.add(b); });
  const dirt = ctex(noiseCanvas(256, 5, 9, 4), false);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), new THREE.MeshPhysicalMaterial({ color: 0x101214, roughness: 0.08, metalness: 0, transmission: 0.85, thickness: 0.01, transparent: true, opacity: 0.55, roughnessMap: dirt, envMapIntensity: 1.2 }));
  glass.position.set(0, WIN.h / 2, -0.03); win.add(glass);
  // a thin curtain inside, half drawn
  const curC = canvas(128, 256), ccg = curC.getContext("2d"); ccg.fillStyle = "#8a7e6a"; ccg.fillRect(0, 0, 128, 256); for (let x = 0; x < 128; x += 6) { ccg.fillStyle = `rgba(0,0,0,${0.15 + 0.1 * Math.sin(x)})`; ccg.fillRect(x, 0, 3, 256); }
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.15, 12, 1), new THREE.MeshStandardMaterial({ map: ctex(curC), roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
  { const p = curtain.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.025); curtain.geometry.computeVertexNormals(); }
  curtain.position.set(-CW / 2 + 0.24, WIN.y + WIN.h / 2, WIN.z - 0.32); curtain.rotation.y = Math.PI / 2; cab.add(curtain);
  // the door (closed), porch boards, steps, a stack of logs, the fire pit
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.03, 0.06), pbr("weathered_plank_siding", [0.6, 1], { color: 0x8a7a6a })); door.position.set(1.4, 1.02, CD / 2 - 0.07); cab.add(door);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.6, 0.18, 1.6), pbr("old_wood_floor", [3, 1], { color: 0x9a8a7a })); porch.position.set(0, -0.05, CD / 2 + 0.8); porch.receiveShadow = porch.castShadow = true; cab.add(porch);
  // a foundation skirt so the cabin sits on the slope
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.1, 0.8, CD + 0.1), pbr("pine_bark", [4, 1], { color: 0x4a4038 })); skirt.position.y = -0.4; cab.add(skirt);
  const [bed, laptop, lantern, chair, table, stand, pit, flash] = await Promise.all(["old_bed_frame", "classic_laptop", "Lantern_01", "plastic_monobloc_chair_01", "WoodenTable_01", "painted_wooden_nightstand", "stone_fire_pit", "vintage_flashlight"].map((m) => model(m)));
  pit.position.set(CABIN.x + 1.5, groundY(CABIN.x + 1.5, CABIN.z + 6.5) + 0.05, CABIN.z + 6.5); scene.add(pit);
  // inside: the bed along the north wall (head to the east), a nightstand, the table under the window with the laptop
  bed.position.set(1.3, 0.02, -CD / 2 + 1.25); bed.rotation.y = Math.PI / 2; room.add(bed);
  const fabric = (base, stripe) => { const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) { g.fillStyle = stripe; g.fillRect(0, y, 256, 10); } for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } return new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 1 }); };
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.2, 0.86), fabric("#cfc8b8", "#c4bcac")); mattress.position.set(1.3, 0.55, -CD / 2 + 1.25); mattress.castShadow = mattress.receiveShadow = true; room.add(mattress);
  const blanketG = new THREE.BoxGeometry(1.35, 0.08, 1.02, 24, 1, 12); { const p = blanketG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + 0.03 * Math.sin(x * 9) * Math.cos(z * 7) - Math.max(0, Math.abs(z) - 0.38) * 0.9); } blanketG.computeVertexNormals(); }
  const blanket = new THREE.Mesh(blanketG, fabric("#4a2a24", "#6a3a2e")); blanket.position.set(0.95, 0.68, -CD / 2 + 1.25); blanket.castShadow = blanket.receiveShadow = true; room.add(blanket);
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 16), fabric("#e0dccf", "#d8d2c4")); pillow.rotation.x = Math.PI / 2; pillow.scale.set(1.25, 1, 0.55); pillow.position.set(2.05, 0.7, -CD / 2 + 1.25); pillow.castShadow = true; room.add(pillow);
  stand.position.set(2.55, 0.02, -CD / 2 + 0.45); room.add(stand);
  table.position.set(-CW / 2 + 0.55, 0.02, WIN.z); table.rotation.y = Math.PI / 2; room.add(table);
  // the table scan is a low bench: lift it to desk height
  table.scale.set(1, 1.35, 1);
  chair.position.set(-CW / 2 + 1.3, 0.02, WIN.z); chair.rotation.y = Math.PI / 2; room.add(chair);
  laptop.position.set(-CW / 2 + 0.6, 0.02 + 0.55 * 1.35, WIN.z); laptop.rotation.y = Math.PI / 2; room.add(laptop);
  lantern.position.set(-CW / 2 + 0.5, 0.76, WIN.z + 0.62); room.add(lantern); flash.position.set(-CW / 2 + 0.5, 0.75, WIN.z - 0.6); room.add(flash);
  // the laptop's screen: a canvas we draw the photo viewer on
  const lapC = canvas(800, 500); const lapT = ctex(lapC);
  let screenMesh = null; laptop.traverse((o) => { if (o.isMesh && /screen/i.test(o.name)) screenMesh = o; });
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31), new THREE.MeshBasicMaterial({ map: lapT, toneMapped: false })); room.add(screenPlane);
  const screenLight = new THREE.RectAreaLight(0xbfd4ff, 0, 0.5, 0.31); room.add(screenLight);
  // the lantern (warm) and a cold moonlight through the window
  const lanternL = new THREE.PointLight(0xffa04a, 0, 5, 2); lanternL.position.set(-CW / 2 + 0.5, 0.95, WIN.z + 0.62); lanternL.castShadow = true; lanternL.shadow.mapSize.set(512, 512); room.add(lanternL);
  const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,170,90"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); lanternGlow.scale.setScalar(0.35); lanternGlow.position.copy(lanternL.position); lanternGlow.userData.noAO = true; room.add(lanternGlow);
  const moonIn = new THREE.SpotLight(0x8aa0d0, 0, 7, 0.5, 0.8, 1.5); moonIn.position.set(-CW / 2 - 2.5, 2.2, WIN.z); moonIn.target.position.set(0, 0, WIN.z + 0.3); cab.add(moonIn, moonIn.target);

  // ---- lights: a hazy sun for day; for night only the trail camera's IR flash (and a whisper of sky)
  const sun = new THREE.DirectionalLight(0xfff2e0, 0); sun.position.set(30, 40, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 120 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xb8c4c8, 0x2a2418, 0); scene.add(hemi);
  const moonL = new THREE.DirectionalLight(0x8aa4d8, 0); moonL.position.set(-20, 30, -10); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 100 }); scene.add(moonL);
  const irFlash = new THREE.SpotLight(0xffffff, 0, 40, 0.8, 0.5, 2); scene.add(irFlash, irFlash.target);   // no shadows: from the lens they fall exactly behind what casts them
  const dirTmp = V(0, 0, 0);

  return {
    scene, camera, trees, trunkMeshes, barkM, CT, camOn, tcam, strap, lensW, cab, room, CW, CD, CH, WIN, bed, laptop, screenPlane, screenLight, lapC, lapT, lanternL, lanternGlow, moonIn, chair, table, mattress, blanket, pillow, curtain, glass, win, groundY, trailX, irFlash,
    bloom: { strength: 0.4, radius: 0.5, threshold: 0.85 },
    post: { ao: { intensity: 1, radius: 0.5 }, grade: { grain: 0.03, ca: 0.5, warm: 0.15 } },
    exposure: 1.0,
    flashAt() { camera.updateMatrixWorld(true); irFlash.position.copy(camera.position); camera.getWorldDirection(dirTmp); irFlash.target.position.copy(camera.position).addScaledVector(dirTmp, 10); irFlash.target.updateMatrixWorld(); },
    // mode: "day" (overcast morning), "dusk", "ir" (a trail camera photo at night), "night" (cabin interior, lantern + laptop)
    update(t, { mode = "day", flash = 1, lantern = 1, screen = 1, leds = 0, fogD } = {}) {
      const isDay = mode === "day" || mode === "dusk", moon = mode === "moon";
      (isDay ? day : night).apply(scene, isDay ? (mode === "dusk" ? 0.35 : 0.8) : 0.03, isDay ? (mode === "dusk" ? 0.35 : 0.9) : 0, 0.02);
      if (moon) { night.apply(scene, 0.16, 0.03, 0.05); moonL.intensity = 1.6; } else moonL.intensity = 0;
      fog.color.set(isDay ? (mode === "dusk" ? 0x4a4c52 : 0x8a9294) : moon ? 0x05070c : 0x000000); fog.density = fogD ?? (isDay ? 0.028 : mode === "ir" ? 0.035 : 0.05);
      sun.intensity = isDay ? (mode === "dusk" ? 0.6 : 1.4) : 0; sun.color.set(mode === "dusk" ? 0xffb070 : 0xfff2e0); hemi.intensity = isDay ? 0.5 : 0.0;
      if (mode === "dusk") sun.position.set(40, 12, 10);
      // the flash sits on the camera; its cone covers the frame and falls off with distance squared
      irFlash.intensity = mode === "ir" ? 260 * flash : 0; this.flashAt();
      const inside = mode === "night"; lanternL.intensity = inside ? 6 * lantern * (0.92 + 0.08 * Math.sin(t * 11) * Math.sin(t * 5.3)) : 0; lanternGlow.material.opacity = inside ? 0.5 * lantern : 0;
      screenLight.intensity = inside || mode === "ir" ? 30 * screen : 0; moonIn.intensity = inside ? 9 : 0;
      tcam.userData.ledM.emissiveIntensity = leds;
      // a light that's off is taken out entirely (an unlit shadow-caster still re-renders the forest for its shadow map every frame)
      for (const l of [sun, hemi, moonL, irFlash, lanternL, screenLight, moonIn]) l.visible = l.intensity > 0;
      outdoor.visible = !inside || this.showOutdoor; ground.visible = outdoor.visible;
      // the laptop screen floats just in front of the scanned screen (it faces east, into the room)
      laptop.updateMatrixWorld(true);
      if (screenMesh) { const b = new THREE.Box3().setFromObject(screenMesh), c = b.getCenter(V(0, 0, 0)); room.worldToLocal(c); screenPlane.position.set(c.x + 0.012, c.y, c.z); screenPlane.rotation.set(0, Math.PI / 2, 0); screenPlane.rotateX(-0.12); screenLight.position.copy(screenPlane.position).add(V(0.02, 0, 0)); screenLight.lookAt(room.localToWorld(screenPlane.position.clone().add(V(1, 0, 0)))); }
    },
  };
}

// the thing in the photos: tall, starved, pale, on long thin limbs; a face that's mostly eyes (they shine in IR)
export function makeCreature(cast, makeActor) {
  // the robot's smooth body (it's only ever seen far off, or half behind a tree) in pale, faintly veined skin
  const f = makeActor(cast.xbot, Object.fromEntries(Object.entries(cast.xbot.animations).map(([, c]) => [c.name.toLowerCase(), c])));
  const cv = canvas(512, 512), cg2 = cv.getContext("2d"); cg2.fillStyle = "#d6d0c6"; cg2.fillRect(0, 0, 512, 512); cg2.globalAlpha = 0.16; cg2.drawImage(noiseCanvas(256, 10, 5, 4), 0, 0, 512, 512); cg2.globalAlpha = 1;
  for (let i = 0; i < 160; i++) { cg2.strokeStyle = `rgba(90,80,90,${Math.random() * 0.14})`; cg2.lineWidth = 1 + Math.random(); cg2.beginPath(); let x = Math.random() * 512, y = Math.random() * 512; cg2.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; cg2.lineTo(x, y); } cg2.stroke(); }
  const skinT = ctex(cv); skinT.wrapS = skinT.wrapT = THREE.RepeatWrapping; skinT.repeat.set(2, 2);
  const bump = ctex(noiseCanvas(256, 40, 8, 4), false); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(4, 4);
  const skin = new THREE.MeshPhysicalMaterial({ map: skinT, color: 0xb8b0a8, roughness: 0.66, bumpMap: bump, bumpScale: 1.5, sheen: 0.3, sheenColor: new THREE.Color(0x998888), sheenRoughness: 0.6 });
  f.root.traverse((o) => { if (o.isMesh) o.material = skin; });
  f.root.scale.set(0.9, 1.2, 0.9);
  const B = f.bones, thin = (n, s) => B[n] && B[n].scale.set(...s);
  ["LeftArm", "RightArm"].forEach((n) => thin(n, [0.74, 1.28, 0.74])); ["LeftUpLeg", "RightUpLeg"].forEach((n) => thin(n, [0.8, 1.1, 0.8])); thin("Spine1", [0.86, 1.0, 0.82]);
  f.restScale = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.scale.clone()]));
  f.root.updateMatrixWorld(true); const hs = B.Head.getWorldScale(new THREE.Vector3()).y / f.root.scale.y;   // metres per head-bone unit
  // the face: sculpted, not painted on. A pale, starved face pushed out over the robot's head: the eye sockets and a
  // long hanging mouth are pressed deep into the surface (so the flash throws real shadows into them), cheek hollows,
  // grey streaks running down from the eyes; a pin-prick of eyeshine deep in each socket.
  const PHI0 = Math.PI * 0.08, PHIL = Math.PI * 0.84, TH0 = Math.PI * 0.08, THL = Math.PI * 0.8, FR = 0.105;
  const ell = (u, w, cu, cw, ru, rw) => { const d = Math.hypot((u - cu) / ru, (w - cw) / rw); return d; };
  const eyeL = [0.34, 0.4], eyeR = [0.66, 0.4], ER = [0.11, 0.095], MO = [0.5, 0.75], MR = [0.075, 0.16];
  const depth = (u, w) => { const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    let d = 0.032 * (1 - sm(0.55, 1.15, ell(u, w, ...eyeL, ...ER))) + 0.032 * (1 - sm(0.55, 1.15, ell(u, w, ...eyeR, ...ER)));
    d += 0.03 * (1 - sm(0.45, 1.1, ell(u, w, ...MO, ...MR)));
    d += 0.008 * (1 - sm(0.3, 1.2, ell(u, w, 0.25, 0.62, 0.09, 0.12))) + 0.008 * (1 - sm(0.3, 1.2, ell(u, w, 0.75, 0.62, 0.09, 0.12)));   // cheek hollows
    d -= 0.006 * (1 - sm(0.2, 1.0, ell(u, w, 0.5, 0.25, 0.25, 0.08)));   // a heavy brow
    return d; };
  const fg = new THREE.SphereGeometry(FR, 96, 80, PHI0, PHIL, TH0, THL);
  { const p = fg.attributes.position, uv = fg.attributes.uv, n = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { n.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const d = depth(uv.getX(i), 1 - uv.getY(i)); p.setXYZ(i, p.getX(i) - n.x * d, p.getY(i) - n.y * d, p.getZ(i) - n.z * d); }
    fg.computeVertexNormals(); }
  const FW = 1024, FH = 1024, c = canvas(FW, FH), g = c.getContext("2d");
  const fgr = g.createRadialGradient(FW / 2, FH * 0.45, 40, FW / 2, FH * 0.5, FW * 0.62); fgr.addColorStop(0, "#e6e0d6"); fgr.addColorStop(0.75, "#b6aea4"); fgr.addColorStop(1, "#6a625c"); g.fillStyle = fgr; g.fillRect(0, 0, FW, FH);
  { const nz = noiseCanvas(256, 22, 31, 5); g.globalAlpha = 0.25; g.globalCompositeOperation = "multiply"; g.drawImage(nz, 0, 0, FW, FH); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
  const blob = (u, w, ru, rw, inner, outer) => { const x = u * FW, y = w * FH, gr = g.createRadialGradient(x, y, 2, x, y, Math.max(ru * FW, rw * FH)); gr.addColorStop(0, inner); gr.addColorStop(0.6, inner); gr.addColorStop(1, outer); g.save(); g.translate(x, y); g.scale(ru * FW / Math.max(ru * FW, rw * FH), rw * FH / Math.max(ru * FW, rw * FH)); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(ru * FW, rw * FH), 0, 7); g.fill(); g.restore(); };
  blob(0.25, 0.62, 0.11, 0.14, "rgba(70,60,66,.35)", "rgba(70,60,66,0)"); blob(0.75, 0.62, 0.11, 0.14, "rgba(70,60,66,.35)", "rgba(70,60,66,0)");
  for (const [u, w] of [eyeL, eyeR]) { blob(u, w, ER[0] * 1.25, ER[1] * 1.35, "rgba(30,22,26,.85)", "rgba(30,22,26,0)"); blob(u, w, ER[0] * 0.75, ER[1] * 0.75, "#020102", "rgba(2,1,2,0)"); blob(u, w, ER[0] * 1.05, ER[1] * 1.05, "rgba(0,0,0,.95)", "rgba(0,0,0,0)");
    g.fillStyle = "rgba(40,34,38,.55)"; for (let k = 0; k < 5; k++) { const x = (u - 0.05 + k * 0.025) * FW; g.fillRect(x, (w + 0.06) * FH, 3 + Math.random() * 4, (0.08 + Math.random() * 0.16) * FH); } }   // streaks
  blob(MO[0], MO[1], MR[0] * 1.3, MR[1] * 1.15, "rgba(20,12,14,.9)", "rgba(20,12,14,0)"); blob(MO[0], MO[1], MR[0] * 0.8, MR[1] * 0.85, "#010000", "rgba(1,0,0,0)");
  g.strokeStyle = "rgba(40,30,30,.5)"; g.lineWidth = 2; for (let i = 0; i < 30; i++) { let x = Math.random() * FW, y = Math.random() * FH * 0.9; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 50; y += Math.random() * 36; g.lineTo(x, y); } g.stroke(); }   // cracks in the skin
  const face = new THREE.Mesh(fg, new THREE.MeshPhysicalMaterial({ map: ctex(c), roughness: 0.55, bumpMap: bump, bumpScale: 0.8, sheen: 0.25, sheenColor: new THREE.Color(0x887777) }));
  face.scale.set(0.84, 1.45, 1.05).multiplyScalar(1.12 / hs); face.position.set(0, 0.09 / hs, 0.045 / hs); B.Head.add(face); f.face = face;
  // eyeshine: a pin-prick deep in each socket, retroreflecting the flash
  const ptOn = (u, w, inset) => { const phi = PHI0 + u * PHIL, th = TH0 + w * THL, r = FR - inset; return V(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th)).multiply(face.scale).add(face.position); };
  const eyes = [eyeL, eyeR].map(([u, w]) => { const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 })); e.scale.setScalar(0.006 / hs); e.position.copy(ptOn(u, w, 0.02)); e.renderOrder = 9; e.userData.noAO = true; B.Head.add(e); return e; });
  f.eyes = eyes;
  return f;
}
