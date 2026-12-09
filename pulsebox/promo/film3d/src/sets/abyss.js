// THE PING's world (Deep Signal): a black sea cave three hundred meters down. A winding rock tunnel behind a cliff mouth,
// marine snow that only shows where a light falls on it, the DSV Halcyon II (a white deep-sea submersible with an orange
// fairing, two lamps and their beams), its cramped personnel sphere (a round viewport, the green sonar CRT, a caged red
// emergency lamp), the Halcyon's orange black box, a marine flare, and the stalker: a pale wet serpent forty meters
// long, ribbed, with bone spines down both flanks, rows of faint photophores, a long head with a split jaw of needle teeth,
// barbels reaching forward, and a cluster of pale eyes (two big, three small behind each). A sonar ping is a shell of
// green light that runs out from the sub over rock and flesh alike (emissive band in the materials), then fades.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, clamp, lerp, pbr, canvas, ctex, beam, glowTex, rng } from "./kit.js";

// ---------------------------------------------------------------- noise
const H3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, s = (t) => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, k) => a + (b - a) * k;
  return L(L(L(H3(xi, yi, zi), H3(xi + 1, yi, zi), u), L(H3(xi, yi + 1, zi), H3(xi + 1, yi + 1, zi), u), v), L(L(H3(xi, yi, zi + 1), H3(xi + 1, yi, zi + 1), u), L(H3(xi, yi + 1, zi + 1), H3(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}
const fbm = (x, y, z, o = 4) => { let a = 0.5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f, z * f) * a; a *= 0.5; f *= 2.03; } return s; };

// the ping: emissive shells (green from the sub, red from it) added to any standard material
export function pingUniforms() {
  return { pA: { value: new THREE.Vector4(0, 0, 0, -10) }, pAa: { value: 0 }, pAc: { value: new THREE.Color(0.35, 1.0, 0.62) },
    pB: { value: new THREE.Vector4(0, 0, 0, -10) }, pBa: { value: 0 }, pBc: { value: new THREE.Color(1.0, 0.25, 0.18) }, pW: { value: 1.3 } };
}
function pingify(mat, U, gain = 1) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.uniforms.pGain = { value: gain };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; uniform vec4 pA, pB; uniform float pAa, pBa, pW, pGain; uniform vec3 pAc, pBc;\nvec3 pingE(vec4 P, float a, vec3 c) { if (a <= 0.001) return vec3(0.0); float d = length(vWP - P.xyz); float band = exp(-pow((d - P.w) / pW, 2.0)) + 0.35 * exp(-pow((d - P.w + pW * 2.5) / (pW * 2.0), 2.0)); float after = step(d, P.w) * exp(-(P.w - d) * 0.07) * 0.045; float lines = 0.75 + 0.25 * step(0.5, fract(vWP.y * 1.6)); return c * (band * 2.2 * lines + after) * a; }")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (pingE(pA, pAa, pAc) + pingE(pB, pBa, pBc)) * pGain;");
  };
  mat.customProgramCacheKey = () => "ping" + gain;
  return mat;
}

// ---------------------------------------------------------------- textures
function skinTex() {   // the stalker: pale, wet, mottled, veined; photophore rows on the flanks (emissive map)
  const W = 2048, H = 512, c = canvas(W, H), g = c.getContext("2d"), e = canvas(W, H), ge = e.getContext("2d"), b = canvas(W, H), gb = b.getContext("2d");
  const R = rng(77);
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, "#c9c2b0"); grd.addColorStop(0.25, "#7d7c72"); grd.addColorStop(0.5, "#4c4d48"); grd.addColorStop(0.75, "#7d7c72"); grd.addColorStop(1, "#c9c2b0");   // v=0.5 is the back
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const x = R() * W, y = R() * H, r = 2 + R() * 22; g.fillStyle = `rgba(${R() < 0.5 ? "40,36,40" : "120,110,100"},${0.05 + R() * 0.12})`; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, 7); g.fill(); }
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) { let x = R() * W, y = R() * H; g.strokeStyle = `rgba(${R() < 0.6 ? "90,40,70" : "40,50,80"},${0.12 + R() * 0.2})`; g.lineWidth = 0.6 + R() * 2.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 50; y += (R() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); }
  for (let x = 0; x < W; x += 34 + R() * 6) { g.fillStyle = "rgba(20,18,20,.22)"; g.fillRect(x, 0, 3 + R() * 3, H); }   // the folds between rings
  for (let i = 0; i < 1400; i++) { let x = R() * W, y = R() * H; g.strokeStyle = `rgba(25,20,25,${0.08 + R() * 0.14})`; g.lineWidth = 0.5 + R() * 1.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 6; y += 4 + R() * 8; g.lineTo(x, y); } g.stroke(); }   // wrinkles across the body
  for (let i = 0; i < 40; i++) { let x = R() * W, y = R() * H; g.strokeStyle = `rgba(210,200,185,${0.25 + R() * 0.2})`; g.lineWidth = 1 + R() * 2.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += 10 + R() * 30; y += (R() - 0.5) * 20; g.lineTo(x, y); } g.stroke(); }   // old pale scars
  gb.fillStyle = "#808080"; gb.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { const x = R() * W, y = R() * H; gb.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${0.08 + R() * 0.15})`; gb.beginPath(); gb.arc(x, y, 0.8 + R() * 3, 0, 7); gb.fill(); }
  for (let x = 0; x < W; x += 34 + R() * 6) { gb.fillStyle = "rgba(0,0,0,.5)"; gb.fillRect(x, 0, 4, H); gb.fillStyle = "rgba(255,255,255,.25)"; gb.fillRect(x + 5, 0, 6, H); }
  for (let i = 0; i < 1800; i++) { let x = R() * W, y = R() * H; gb.strokeStyle = `rgba(0,0,0,${0.25 + R() * 0.3})`; gb.lineWidth = 0.6 + R() * 1.2; gb.beginPath(); gb.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 6; y += 4 + R() * 8; gb.lineTo(x, y); } gb.stroke(); }
  ge.fillStyle = "#000"; ge.fillRect(0, 0, W, H);
  const dot = (x, y, r, a) => { const gr = ge.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(170,235,255,${a})`); gr.addColorStop(0.4, `rgba(90,190,255,${a * 0.5})`); gr.addColorStop(1, "rgba(0,0,0,0)"); ge.fillStyle = gr; ge.beginPath(); ge.arc(x, y, r, 0, 7); ge.fill(); };
  for (const row of [0.3, 0.7, 0.38, 0.62]) for (let x = 6; x < W; x += 11 + R() * 4) dot(x, row * H + (R() - 0.5) * 3, row === 0.3 || row === 0.7 ? 3.2 : 2.2, 0.7 + R() * 0.3);
  for (let i = 0; i < 200; i++) dot(R() * W, R() * H, 2 + R() * 2, 0.3 + R() * 0.4);
  const T = (cv, srgb) => { const t = ctex(cv, srgb); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; return t; };
  return { map: T(c, true), emissiveMap: T(e, true), bumpMap: T(b, false) };
}
function eyeTex() {   // equirectangular; the front of the eye is the middle of the map. A wet, dark, bile-gold iris filling the front, a ragged flat slit
  const c = canvas(1024, 512), g = c.getContext("2d"), R = rng(9);
  g.fillStyle = "#120807"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${R() < 0.6 ? "90,18,16" : "40,8,8"},${0.3 + R() * 0.4})`; g.lineWidth = 0.6 + R() * 2; g.beginPath(); let x = R() * 1024, y = R() * 512; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - 0.5) * 50; y += (R() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
  const cx = 512, cy = 256, Rr = 205, ell = (gg, r) => { gg.beginPath(); gg.ellipse(cx, cy, r, r * 0.92, 0, 0, 7); };
  const iris = (gg, glow) => { const gr = gg.createRadialGradient(cx, cy, 10, cx, cy, Rr);
    if (glow) { gr.addColorStop(0, "rgba(200,190,120,1)"); gr.addColorStop(0.35, "rgba(120,110,50,.6)"); gr.addColorStop(0.7, "rgba(30,28,10,.15)"); gr.addColorStop(1, "rgba(0,0,0,0)"); }
    else { gr.addColorStop(0, "#a8954a"); gr.addColorStop(0.18, "#8e7c36"); gr.addColorStop(0.45, "#5c5224"); gr.addColorStop(0.75, "#332c14"); gr.addColorStop(0.9, "#15110a"); gr.addColorStop(1, "#0a0505"); }
    gg.fillStyle = gr; ell(gg, Rr); gg.fill(); };
  iris(g, false);
  for (let i = 0; i < 1400; i++) { const a = R() * Math.PI * 2, r0 = 30 + R() * 60, r1 = r0 + 30 + R() * 110; g.strokeStyle = `rgba(${R() < 0.6 ? "30,24,8" : "190,170,100"},${0.06 + R() * 0.16})`; g.lineWidth = 0.5 + R() * 1.6; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.92);
    const am = a + (R() - 0.5) * 0.12; g.quadraticCurveTo(cx + Math.cos(am) * (r0 + r1) / 2, cy + Math.sin(am) * (r0 + r1) / 2 * 0.92, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.92); g.stroke(); }   // fibres
  for (let i = 0; i < 90; i++) { const a = R() * Math.PI * 2, r = 50 + R() * 130, w = 4 + R() * 12; g.fillStyle = `rgba(12,8,3,${0.25 + R() * 0.35})`; g.beginPath(); g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92, w * 0.5, w * (1.2 + R()), a + Math.PI / 2, 0, 7); g.fill(); }   // crypts
  g.lineWidth = 9; g.strokeStyle = "rgba(10,6,3,.55)"; ell(g, Rr * 0.97); g.stroke();   // limbal ring
  const slit = (gg) => { gg.fillStyle = "#000"; gg.beginPath(); gg.moveTo(cx - 175, cy + 3); for (let k = 0; k <= 20; k++) { const u = k / 20, x = cx - 175 + 350 * u, w = 17 * Math.pow(Math.sin(Math.PI * u), 0.8) + 3 * Math.sin(u * 37); gg.lineTo(x, cy - w + 2 * Math.sin(u * 9)); }
    for (let k = 20; k >= 0; k--) { const u = k / 20, x = cx - 175 + 350 * u, w = 15 * Math.pow(Math.sin(Math.PI * u), 0.8) + 3 * Math.cos(u * 29); gg.lineTo(x, cy + w + 2 * Math.sin(u * 7)); } gg.fill(); };
  g.save(); g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = 18; slit(g); g.restore(); slit(g);
  const e = canvas(1024, 512), ge = e.getContext("2d"); ge.fillStyle = "#000"; ge.fillRect(0, 0, 1024, 512); iris(ge, true); slit(ge);
  return { map: ctex(c), emissiveMap: ctex(e) };
}
function labelTex(text, w = 1024, h = 160, col = "#1b1b1b", bg = null, px = 110) {
  const c = canvas(w, h), g = c.getContext("2d"); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = `700 ${px}px "Chakra Petch", sans-serif`; g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4); return ctex(c);
}

// ---------------------------------------------------------------- the cave
function makeCave(U) {
  const pts = []; for (let z = 70; z >= -240; z -= 15) pts.push(V(Math.sin(z * 0.021) * 9 + Math.sin(z * 0.05) * 2, Math.sin(z * 0.031 + 1) * 4 - 2, z));
  const path = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const NS = 420, NR = 120, fr = path.computeFrenetFrames(NS, false), len = path.getLength();
  const pos = new Float32Array((NS + 1) * (NR + 1) * 3), uv = new Float32Array((NS + 1) * (NR + 1) * 2), idx = [];
  const up = V(0, 1, 0);
  for (let i = 0; i <= NS; i++) {
    const u = i / NS, c = path.getPointAt(u), tg = path.getTangentAt(u), side = new THREE.Vector3().crossVectors(tg, up).normalize(), upv = new THREE.Vector3().crossVectors(side, tg).normalize();
    const R0 = 13 + 4 * Math.sin(u * 23) + 3 * Math.sin(u * 61 + 1);
    const mouth = clamp(1 - (c.z - 40) / 30);   // flares open toward the mouth
    for (let j = 0; j <= NR; j++) {
      const a = (j / NR) * Math.PI * 2, dir = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(upv, Math.sin(a));
      let r = R0 * (1 + 0.34 * fbm(c.x * 0.06 + dir.x, c.y * 0.06 + dir.y * 1.3, c.z * 0.05 + dir.z, 4) + 0.08 * fbm(c.x * 0.4 + dir.x * 3, c.y * 0.4 + dir.y * 3, c.z * 0.4, 3));
      if (Math.sin(a) < -0.3) r *= 0.82 + 0.18 * (1 + Math.sin(a));   // a flatter floor
      r += (1 - mouth) * 0;
      const p = c.clone().addScaledVector(dir, r), k = (i * (NR + 1) + j);
      pos.set([p.x, p.y, p.z], k * 3); uv.set([(j / NR) * 8, (u * len) / 9], k * 2);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const rockM = pingify(pbr("rocky_terrain", [1, 1], { color: 0x5c5a55, roughness: 0.95, side: THREE.FrontSide }), U);
  rockM.normalScale = new THREE.Vector2(1.6, 1.6);
  const tube = new THREE.Mesh(geo, rockM); tube.receiveShadow = true;
  // the cliff the cave opens out of, and the slope of sea floor in front of it
  const cliffG = new THREE.RingGeometry(13.5, 150, 120, 40), cp = cliffG.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), r = Math.hypot(x, y); cp.setZ(i, fbm(x * 0.05, y * 0.05, 3, 5) * 9 * clamp((r - 13) / 10) + fbm(x * 0.3, y * 0.3, 7, 3) * 1.2 - clamp((r - 13) / 25) * 4 + (r < 16 ? -(16 - r) * 2 : 0)); }
  cliffG.computeVertexNormals();
  const cliffM = pingify(pbr("rocky_terrain", [10, 10], { color: 0x5c5a55, roughness: 0.95 }), U); cliffM.normalScale = new THREE.Vector2(1.6, 1.6);
  const cliff = new THREE.Mesh(cliffG, cliffM); const m0 = path.getPointAt(0); cliff.position.copy(m0).add(V(0, 0, -2)); cliff.rotation.y = 0;
  const floorG = new THREE.PlaneGeometry(260, 200, 120, 90), fp = floorG.attributes.position;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i); fp.setZ(i, fbm(x * 0.04, y * 0.04, 1, 5) * 5 + fbm(x * 0.3, y * 0.3, 2, 3) * 0.5); }
  floorG.computeVertexNormals();
  const floorM = pingify(pbr("rocky_terrain", [16, 12], { color: 0x4a4944, roughness: 1 }), U);
  const floor = new THREE.Mesh(floorG, floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(m0.x, m0.y - 13, m0.z + 95); floor.rotation.z = 0.0;
  // boulders on the tunnel floor
  const bould = new THREE.Group(); const R = rng(31);
  const bg = (s) => { const g2 = new THREE.IcosahedronGeometry(1, 3), p = g2.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.copy(n).multiplyScalar(1 + fbm(n.x * 1.5 + s, n.y * 1.5, n.z * 1.5, 4) * 0.35); p.setXYZ(i, v.x, v.y, v.z); } g2.computeVertexNormals(); return g2; };
  const bgs = [bg(1), bg(5), bg(9)];
  for (let i = 0; i < 40; i++) { const u = R(), c = path.getPointAt(u), s = 0.8 + R() * 3; const m = new THREE.Mesh(bgs[i % 3], cliffM); m.position.copy(c).add(V((R() - 0.5) * 14, -9 - R() * 2, (R() - 0.5) * 6)); m.scale.set(s, s * (0.6 + R() * 0.5), s * (0.8 + R() * 0.5)); m.rotation.set(R() * 3, R() * 3, R() * 3); bould.add(m); }
  return { path, tube, cliff, floor, bould, rockM };
}

// ---------------------------------------------------------------- the sub (faces -z), its personnel sphere inside the front
function makeSub(U, name = "HALCYON II") {
  const sub = new THREE.Group(), ext = new THREE.Group(); sub.add(ext);
  const white = pingify(new THREE.MeshStandardMaterial({ color: 0xc9cbc4, roughness: 0.55, metalness: 0.1 }), U, 0.6);
  const grime = canvas(512, 512), gg = grime.getContext("2d"); gg.fillStyle = "#d6d6cf"; gg.fillRect(0, 0, 512, 512); const R = rng(4);
  for (let i = 0; i < 700; i++) { gg.fillStyle = `rgba(${R() < 0.5 ? "90,70,50" : "40,40,40"},${R() * 0.12})`; gg.fillRect(R() * 512, R() * 512, 2 + R() * 30, 2 + R() * 6); }
  for (let i = 0; i < 60; i++) { gg.fillStyle = "rgba(110,70,30,.18)"; gg.fillRect(R() * 512, R() * 512, 3, 40 + R() * 160); }
  white.map = ctex(grime);
  const orange = pingify(new THREE.MeshStandardMaterial({ color: 0xc4521c, roughness: 0.6, metalness: 0.1, map: white.map }), U, 0.6);
  const steel = new THREE.MeshStandardMaterial({ color: 0x3c3e40, roughness: 0.5, metalness: 0.7 });
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 3.2, 12, 32), white); hull.rotation.x = Math.PI / 2; hull.scale.set(1, 1, 0.95); ext.add(hull);
  const fair = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.9, 4.2, 4, 0.35), orange); fair.position.set(0, 1.1, 0.4); ext.add(fair);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.4), new THREE.MeshStandardMaterial({ map: labelTex(name), transparent: true, roughness: 0.7 })); lab.position.set(0.905, 1.1, 0.4); lab.rotation.y = Math.PI / 2; ext.add(lab);
  const lab2 = lab.clone(); lab2.position.x = -0.905; lab2.rotation.y = -Math.PI / 2; ext.add(lab2);
  const skidG = new THREE.CylinderGeometry(0.08, 0.08, 4.4, 10); for (const x of [-0.9, 0.9]) { const s = new THREE.Mesh(skidG, steel); s.rotation.x = Math.PI / 2; s.position.set(x, -1.45, 0.2); ext.add(s); for (const z of [-1.2, 1.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), steel); p.position.set(x * 0.85, -1.2, z); ext.add(p); } }
  for (const [x, y, z, ry] of [[1.25, 0.2, 1.9, 0], [-1.25, 0.2, 1.9, 0], [0, -0.2, 2.75, 0]]) { const d = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 10, 24), steel); d.position.set(x, y, z); d.rotation.y = ry; ext.add(d); }
  const port = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x0b1416, roughness: 0.05, metalness: 0.2, clearcoat: 1 })); port.position.set(0, -0.1, -2.62); port.scale.z = 0.4; ext.add(port);
  const portRing = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.06, 10, 28), steel); portRing.position.set(0, -0.1, -2.6); ext.add(portRing);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.08), steel); bar.position.set(0, -0.85, -2.3); ext.add(bar);
  const lamps = [], beams = [];
  for (const x of [-1.05, 1.05]) {
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 16), steel); hd.rotation.x = Math.PI / 2; hd.position.set(x, -0.85, -2.45); ext.add(hd);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: 0xffffff })); lens.position.set(x, -0.85, -2.61); lens.rotation.y = Math.PI; ext.add(lens);
    const L = new THREE.SpotLight(0xdff2ff, 0, 60, 0.36, 0.55, 1.2); L.position.set(x, -0.85, -2.6); L.target.position.set(x * 0.5, -3, -22); sub.add(L, L.target); lamps.push({ L, lens });
    const b = beam(0x9fd4ee, 26, 5.2, 0.32); b.position.set(x, -0.85, -2.62); b.quaternion.setFromUnitVectors(V(0, -1, 0), V(x * 0.5 - x, -3 + 0.85, -22 + 2.6).normalize()); sub.add(b); beams.push(b);
  }
  const strobe = new THREE.PointLight(0xff3020, 0, 8, 2); strobe.position.set(0, 1.7, 1.8); sub.add(strobe);
  const strobeS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,60,40"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); strobeS.scale.setScalar(0.6); strobeS.position.copy(strobe.position); sub.add(strobeS);
  const prop = new THREE.Group(); prop.position.set(0, -0.2, 2.75); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.03), steel); b.position.y = 0.13; const h = new THREE.Group(); h.rotation.z = (i / 4) * Math.PI * 2; h.add(b); prop.add(h); } ext.add(prop);
  return { sub, ext, lamps, beams, strobe, strobeS, prop, white };
}

function makeCabin(U, scopeTex) {
  // the personnel sphere: 1.05 m inside radius; its viewport looks forward (-z). Local origin = sphere centre.
  const cab = new THREE.Group(), RS = 1.05, HOLE = 0.36;
  const paint = pbr("rusty_metal_02", [3, 2], { color: 0x3a403c, roughness: 0.8, metalness: 0.35, side: THREE.BackSide });
  const sg = new THREE.SphereGeometry(RS, 64, 48, 0, Math.PI * 2, HOLE, Math.PI - HOLE); sg.rotateX(-Math.PI / 2);
  const shell = new THREE.Mesh(sg, paint); cab.add(shell);
  const steel = new THREE.MeshStandardMaterial({ color: 0x2d3030, roughness: 0.45, metalness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x141716, roughness: 0.6, metalness: 0.5 });
  const wz = -RS * Math.cos(HOLE), wr = RS * Math.sin(HOLE);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(wr + 0.02, 0.055, 14, 48), steel); frame.position.z = wz + 0.02; cab.add(frame);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(wr + 0.04, wr + 0.04, 0.16, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x1d2020, roughness: 0.5, metalness: 0.8, side: THREE.DoubleSide })); collar.rotation.x = Math.PI / 2; collar.position.z = wz - 0.06; cab.add(collar);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), steel); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * (wr + 0.07), Math.sin(a) * (wr + 0.07), wz + 0.06); cab.add(b); }
  // the glass: condensation drops, a faint reflection
  const dc = canvas(512, 512), dg = dc.getContext("2d"), R = rng(12); dg.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { const x = R() * 512, y = R() * 512, r = 0.6 + R() * 2.4; const gr = dg.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.3)"); gr.addColorStop(0.6, "rgba(200,220,220,.06)"); gr.addColorStop(1, "rgba(255,255,255,0)"); dg.fillStyle = gr; dg.beginPath(); dg.arc(x, y, r, 0, 7); dg.fill(); }
  for (let i = 0; i < 0; i++) { const x = R() * 512; let y = R() * 300; dg.strokeStyle = "rgba(220,235,235,.04)"; dg.lineWidth = 1.2 + R() * 1.2; dg.beginPath(); dg.moveTo(x, y); for (let k = 0; k < 8; k++) { y += 10 + R() * 20; dg.lineTo(x + (R() - 0.5) * 1.2, y); } dg.stroke(); }
  const glass = new THREE.Mesh(new THREE.CircleGeometry(wr + 0.03, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: ctex(dc), transparent: true, opacity: 1, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.3, depthWrite: false }));
  glass.position.z = wz - 0.02; cab.add(glass);
  // the console under the viewport, the CRT on it
  const desk = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.26, 0.5, 3, 0.04), dark); desk.position.set(0, -0.86, -0.5); desk.rotation.x = -0.2; cab.add(desk);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.12), dark); stand.position.set(0, -0.68, -0.72); cab.add(stand);
  const crt = new THREE.Group(); crt.position.set(0, -0.38, -0.66); crt.rotation.x = -0.62; cab.add(crt);
  const bez = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.56, 0.12, 4, 0.03), dark); bez.position.z = -0.05; crt.add(bez);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), new THREE.MeshBasicMaterial({ map: scopeTex, toneMapped: false, color: 0xffffff })); scr.position.z = 0.012; crt.add(scr);
  const crtGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), new THREE.MeshPhysicalMaterial({ color: 0x0a1210, transparent: true, opacity: 0.1, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.4, metalness: 0.1, depthWrite: false })); crtGlass.position.z = 0.02; crt.add(crtGlass);
  const crtLight = new THREE.PointLight(0x3dff9a, 0, 1.8, 2); crtLight.position.set(0, 0.05, 0.25); crt.add(crtLight);
  // side panels: switches, little lamps, a gauge, pipes, cables
  const leds = [];
  for (const s of [-1, 1]) {
    const pan = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.55, 0.06, 2, 0.02), dark); pan.position.set(s * 0.78, -0.08, -0.5); pan.lookAt(0, -0.08, -0.5); pan.rotateY(Math.PI); cab.add(pan);
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: i % 5 === 0 ? 0xff3a2a : i % 3 === 0 ? 0xffb02a : 0x2aff8a, toneMapped: false })); m.position.set(-0.13 + (i % 4) * 0.09, -0.18 + Math.floor(i / 4) * 0.1, 0.04); pan.add(m); leds.push(m); }
    for (let i = 0; i < 6; i++) { const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), steel); sw.rotation.x = 1.2; sw.position.set(-0.15 + i * 0.06, 0.15, 0.05); pan.add(sw); }
  }
  const pipeM = new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: 0.5, metalness: 0.7 });
  for (const [a0, a1, y, r] of [[0.6, 2.6, 0.55, 0.03], [3.7, 5.6, 0.42, 0.025], [0.9, 2.2, -0.2, 0.02], [4.0, 5.3, -0.3, 0.02]]) {
    const pts = []; for (let k = 0; k <= 16; k++) { const a = lerp(a0, a1, k / 16), rr = Math.sqrt(Math.max(0.01, (RS - 0.07) ** 2 - y * y)); pts.push(V(Math.cos(a) * rr, y, Math.sin(a) * rr)); }
    cab.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8), pipeM));
  }
  for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const a = -2.2 + i * 0.12 + k * 0.03, y = 0.7 - i * 0.02 + Math.sin(i + k) * 0.02; const rr = Math.sqrt(Math.max(0.01, (RS - 0.05) ** 2 - y * y)); pts.push(V(Math.cos(a) * rr, y, Math.sin(a) * rr)); } cab.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 6), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x1a1a1a : 0x3a1010, roughness: 0.7 }))); }
  // the red emergency lamp in its cage, up and to the right
  const lampP = V(0.42, 0.78, -0.35), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); bulb.position.copy(lampP); cab.add(bulb);
  for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.004, 4, 16, Math.PI), steel); w.position.copy(lampP); w.rotation.y = (i / 6) * Math.PI; cab.add(w); }
  const red = new THREE.PointLight(0xff1a0a, 0, 5, 1.4); red.position.copy(lampP).add(V(-0.05, -0.08, 0)); cab.add(red);
  const redGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,40,20"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); redGlow.position.copy(lampP); redGlow.scale.setScalar(0.35); cab.add(redGlow);
  const fill = new THREE.PointLight(0x507080, 0, 3, 2); fill.position.set(0, 0.3, 0.4); cab.add(fill);
  // the flare launcher: a guarded switch on the right panel, its count
  const fc = canvas(256, 128), fg = fc.getContext("2d"); fg.fillStyle = "#151816"; fg.fillRect(0, 0, 256, 128); fg.strokeStyle = "#ffc94a"; fg.lineWidth = 4; fg.strokeRect(6, 6, 244, 116);
  fg.font = "700 46px 'Chakra Petch', sans-serif"; fg.fillStyle = "#ffc94a"; fg.textAlign = "center"; fg.textBaseline = "middle"; fg.fillText("FLARE", 128, 44); fg.font = "700 40px 'Chakra Petch', sans-serif"; fg.fillStyle = "#ff5a3a"; fg.fillText("x 1", 128, 94);
  const flareSw = new THREE.Group(); flareSw.position.set(0.66, -0.36, -0.6); flareSw.lookAt(0, -0.2, 0.1); cab.add(flareSw);
  const fplate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshStandardMaterial({ map: ctex(fc), emissive: 0xffffff, emissiveMap: ctex(fc), emissiveIntensity: 0.25, roughness: 0.5 })); fplate.position.y = 0.07; flareSw.add(fplate);
  const fcov = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.035, 0.09, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0xc81e14, roughness: 0.35, metalness: 0.2 })); fcov.position.set(0, -0.02, 0.04); flareSw.add(fcov);
  const fbase = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.03, 0.12, 2, 0.01), dark); fbase.position.set(0, -0.04, 0.02); flareSw.add(fbase);
  // cracks in the viewport glass (shown when it hits)
  const kc = canvas(1024, 1024), kg = kc.getContext("2d"); const RK = rng(41); kg.lineCap = "round";
  const crack = (x, y, a, len, w, d) => { if (d > 4 || len < 20) return; let cx = x, cy = y; const n = 6; for (let i = 0; i < n; i++) { a += (RK() - 0.5) * 0.6; const nx = cx + Math.cos(a) * len / n, ny = cy + Math.sin(a) * len / n; kg.strokeStyle = `rgba(215,228,232,${0.55 - d * 0.1})`; kg.lineWidth = w; kg.beginPath(); kg.moveTo(cx, cy); kg.lineTo(nx, ny); kg.stroke(); kg.strokeStyle = "rgba(255,255,255,.05)"; kg.lineWidth = w * 3; kg.stroke(); cx = nx; cy = ny; if (RK() < 0.35) crack(cx, cy, a + (RK() < 0.5 ? 1 : -1) * (0.5 + RK() * 0.6), len * 0.5, w * 0.7, d + 1); } };
  for (let i = 0; i < 13; i++) crack(560, 470, (i / 13) * Math.PI * 2 + RK() * 0.3, 380 + RK() * 260, 1.7, 0);
  for (let r = 60; r < 260; r += 70) { kg.strokeStyle = "rgba(230,240,240,.22)"; kg.lineWidth = 1.1; kg.beginPath(); for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2, rr = r * (0.85 + RK() * 0.3); k ? kg.lineTo(560 + Math.cos(a) * rr, 470 + Math.sin(a) * rr) : kg.moveTo(560 + Math.cos(a) * rr, 470 + Math.sin(a) * rr); } kg.stroke(); }
  const cracks = new THREE.Mesh(new THREE.CircleGeometry(wr + 0.03, 48), new THREE.MeshBasicMaterial({ map: ctex(kc), transparent: true, depthWrite: false, opacity: 0 })); cracks.position.z = wz - 0.015; cab.add(cracks);
  return { cab, RS, wz, wr, glass, cracks, flareSw, fplate, crt, scr, crtLight, red, bulb, redGlow, leds, fill, shell };
}

// ---------------------------------------------------------------- the stalker
const NS = 220, NR = 64, SEGS = 26, PX = 0.09;   // 0.09 m per game pixel: segment radii 2.2..3.3 m, 43 m long
export const SEG_RM = Array.from({ length: SEGS }, (_, j) => (j < 4 ? 25 + j * 3 : 6 + 31 * Math.pow(1 - (j - 4) / 22, 0.85)) * PX);
function makeStalker(U) {
  const grp = new THREE.Group(), T = skinTex();
  const skin = pingify(new THREE.MeshPhysicalMaterial({ map: T.map, bumpMap: T.bumpMap, bumpScale: 9, emissiveMap: T.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.5, clearcoat: 1.0, clearcoatRoughness: 0.18, sheen: 0.4, sheenColor: new THREE.Color(0x9fb0b0), side: THREE.DoubleSide }), U, 1.0);
  T.map.repeat.set(1, 1); T.bumpMap.repeat.set(5, 2);
  const pos = new Float32Array((NS + 1) * (NR + 1) * 3), uv = new Float32Array((NS + 1) * (NR + 1) * 2), idx = [];
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const body = new THREE.Mesh(geo, skin); body.frustumCulled = false; grp.add(body);
  // spines: two rows of long pale bone spines down the flanks (every other segment, as in the game), a low crest on the back
  const boneM = pingify(new THREE.MeshStandardMaterial({ color: 0xd8d2bf, roughness: 0.35, metalness: 0.05 }), U);
  const spG = new THREE.ConeGeometry(0.16, 2.8, 8); spG.translate(0, 1.4, 0);
  const crG = new THREE.ConeGeometry(0.12, 0.9, 6); crG.translate(0, 0.45, 0);
  const NSP = 22, spines = new THREE.InstancedMesh(spG, boneM, NSP), crest = new THREE.InstancedMesh(crG, boneM, 40); grp.add(spines, crest); spines.frustumCulled = crest.frustumCulled = false;
  // the head: a long skull, a hinged jaw, needle teeth, eyes, barbels
  const head = new THREE.Group(); grp.add(head);
  const skullG = new THREE.SphereGeometry(1, 64, 40), sp = skullG.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < sp.count; i++) { v.fromBufferAttribute(sp, i); const n = v.clone();   // bony and wrong: a keel down the top, heavy brows, hollow temples, lumps
    let r = 1 + fbm(n.x * 2.2, n.y * 2.2, n.z * 2.2, 4) * 0.14 + fbm(n.x * 7, n.y * 7, n.z * 7, 2) * 0.03;
    r += 0.16 * Math.exp(-Math.pow(n.x / 0.12, 2)) * Math.max(0, n.y);   // keel
    r += 0.14 * Math.exp(-Math.pow((Math.abs(n.x) - 0.62) / 0.12, 2) - Math.pow((n.y - 0.45) / 0.18, 2) - Math.pow((n.z + 0.35) / 0.35, 2));   // brows over the eyes
    r -= 0.12 * Math.exp(-Math.pow((Math.abs(n.x) - 0.75) / 0.2, 2) - Math.pow((n.y - 0.1) / 0.3, 2) - Math.pow((n.z - 0.2) / 0.3, 2));   // hollow temples
    v.copy(n).multiplyScalar(r); v.y = v.y > 0 ? v.y * 0.85 : v.y * 0.35; sp.setXYZ(i, v.x, v.y, v.z); }
  skullG.computeVertexNormals();
  const skull = new THREE.Mesh(skullG, skin); skull.scale.set(2.3, 1.7, 4.4); skull.position.set(0, 0.3, -2.4); head.add(skull);   // head faces -z
  const jawP = new THREE.Group(); jawP.position.set(0, 0.0, 0.6); head.add(jawP);
  const jawG = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); const jp = jawG.attributes.position;
  for (let i = 0; i < jp.count; i++) { v.fromBufferAttribute(jp, i); v.multiplyScalar(1 + fbm(v.x * 2, v.y * 2, v.z * 2, 3) * 0.07); jp.setXYZ(i, v.x, v.y * 0.6, v.z); } jawG.computeVertexNormals();
  const jawSkin = skin.clone(); jawSkin.side = THREE.FrontSide; jawSkin.onBeforeCompile = skin.onBeforeCompile; jawSkin.customProgramCacheKey = skin.customProgramCacheKey;
  const jaw = new THREE.Mesh(jawG, jawSkin); jaw.scale.set(2.1, 1.3, 4.3); jaw.position.set(0, 0.05, -3.0); jawP.add(jaw);
  const gum = new THREE.Mesh(jawG, new THREE.MeshStandardMaterial({ color: 0x0c0304, roughness: 0.5, side: THREE.BackSide })); gum.scale.set(2.06, 1.26, 4.26); gum.position.copy(jaw.position); jawP.add(gum);
  const palate = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x1e0809, roughness: 0.3, side: THREE.DoubleSide })); palate.rotation.x = Math.PI / 2; palate.scale.set(2.05, 4.2, 1); palate.position.set(0, 0.2, -2.45); head.add(palate);
  const mouthM = new THREE.MeshStandardMaterial({ color: 0x1a0707, roughness: 0.3, side: THREE.BackSide });
  const throat = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mouthM); throat.scale.set(1.9, 0.9, 3.6); throat.position.set(0, 0.1, -2.5); head.add(throat);
  const toothM = new THREE.MeshPhysicalMaterial({ color: 0x8f8470, roughness: 0.35, clearcoat: 0.6 });
  const thG = new THREE.ConeGeometry(0.06, 1, 6); thG.rotateX(Math.PI); thG.translate(0, -0.5, 0);
  const NT = 120, upT = new THREE.InstancedMesh(thG, toothM, NT), loT = new THREE.InstancedMesh(thG, toothM, NT); head.add(upT); jawP.add(loT);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1), R = rng(3);
  for (let i = 0; i < NT; i++) {   // three ragged rows: long crooked needles out front, shorter hooked ones behind, all leaning in
    const row = i % 3, a = lerp(-1.3, 1.3, R()), inset = 1 - row * 0.09, x = Math.sin(a) * 2.1 * inset, z = -2.4 - Math.cos(a) * 4.1 * inset, L = (row === 0 ? 0.6 + Math.pow(R(), 2) * 1.5 : 0.35 + R() * 0.6) * (1 - Math.abs(a) * 0.3), w = 0.7 + R() * 0.9;
    q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.6 + 0.35 + row * 0.15, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5 - Math.sin(a) * 0.3)); sc.set(w, L, w); m4.compose(V(x * 0.95, 0.24, z * 0.98), q, sc); upT.setMatrixAt(i, m4);
    const L2 = (row === 0 ? 0.5 + Math.pow(R(), 2) * 1.3 : 0.3 + R() * 0.5) * (1 - Math.abs(a) * 0.3);
    q.setFromEuler(new THREE.Euler(Math.PI + (R() - 0.5) * 0.6 - 0.35 - row * 0.15, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5 + Math.sin(a) * 0.3)); sc.set(w, L2, w); m4.compose(V(x * 0.9, 0.05, z * 0.98 - 0.6), q, sc); loT.setMatrixAt(i, m4); }
  const E = eyeTex(), eyeM = new THREE.MeshPhysicalMaterial({ map: E.map, emissiveMap: E.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
  const lidM = skin, eyes = [];
  const eyeAt = (x, y, z, r, yaw) => { const piv = new THREE.Group(); piv.position.set(x, y, z); piv.rotation.y = yaw; head.add(piv);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), eyeM); ball.rotation.y = Math.PI / 2; piv.add(ball);   // map centre faces -z of the pivot
    const lids = [1, -1].map((s) => { const p = new THREE.Group(); const l = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM); if (s < 0) l.rotation.x = Math.PI; p.add(l); piv.add(p); return p; });
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,245,200"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 })); glow.scale.setScalar(r * 2.6); glow.position.z = -r * 1.02; piv.add(glow);
    eyes.push({ piv, ball, lids, glow, r }); };
  for (const s of [1, -1]) { eyeAt(s * 1.62, 0.62, -4.6, 0.62, -s * 0.55); for (let k = 0; k < 3; k++) eyeAt(s * (1.95 + k * 0.08), 0.95 - k * 0.05 + (k === 1 ? 0.3 : 0), -3.6 + k * 0.75, 0.2 - k * 0.03, -s * 1.1); }
  const eyeL = new THREE.PointLight(0xfff0c0, 0, 9, 1.8); eyeL.position.set(0, 0.8, -6.5); head.add(eyeL);
  // barbels: four long feelers off the snout, reaching forward
  const barbM = pingify(new THREE.MeshStandardMaterial({ color: 0x2e2b27, roughness: 0.7 }), U), barbs = [];
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), barbM); m.frustumCulled = false; m.visible = false; head.add(m); barbs.push(m); }   // (hidden: they read as strings)
  const st = { pts: null };
  // ---- pose: pts = 26 world points from the head back; jaw 0..1; eyes 0 shut .. 1 open
  const frames = [];
  function pose(pts, { t = 0, jaw: jw = 0, open = 1, glow = 1, breath = 0, sprite = true } = {}) {
    st.pts = pts; const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone()), false, "centripetal");
    // parallel-transport frames, starting with "up" as near world up as possible
    const tg = [], nm = [], bn = [], cs = [];
    let up = V(0, 1, 0);
    for (let i = 0; i <= NS; i++) { const u = i / NS, c = curve.getPoint(u), tt = curve.getTangent(u).normalize(); cs.push(c); tg.push(tt);
      if (i === 0) { up = V(0, 1, 0).addScaledVector(tt, -tt.y).normalize(); } else { const prev = tg[i - 1], ax = new THREE.Vector3().crossVectors(prev, tt), ang = Math.asin(clamp(ax.length(), -1, 1)); if (ax.length() > 1e-6) up.applyAxisAngle(ax.normalize(), ang); up.addScaledVector(tt, -up.dot(tt)).normalize(); }
      nm.push(up.clone()); bn.push(new THREE.Vector3().crossVectors(tt, up).normalize()); }
    frames.length = 0; for (let i = 0; i <= NS; i++) frames.push([cs[i], tg[i], nm[i], bn[i]]);
    let arc = 0; const arcs = [0]; for (let i = 1; i <= NS; i++) { arc += cs[i].distanceTo(cs[i - 1]); arcs.push(arc); }
    for (let i = 0; i <= NS; i++) {
      const u = i / NS, sj = u * (SEGS - 1), j0 = Math.floor(sj), j1 = Math.min(SEGS - 1, j0 + 1), rr = lerp(SEG_RM[j0], SEG_RM[j1], sj - j0) * (u < 0.04 ? 0.82 + u * 4.5 : 1) * (1 + breath * 0.03 * Math.sin(t * 1.3 - u * 9));
      const [c, , n, b] = frames[i], s = arcs[i];
      for (let j = 0; j <= NR; j++) { const a = (j / NR) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        let r = rr * (1 + 0.07 * Math.pow(Math.abs(Math.sin(s * 2.6)), 0.6) + 0.025 * Math.sin(s * 11) + 0.07 * fbm(s * 0.5, ca * 1.5, sa * 1.5, 3) + 0.02 * fbm(s * 3, ca * 4, sa * 4, 2)); if (sa < 0) r *= 1 - 0.12 * sa * sa;   // a flatter belly
        const x = c.x + (n.x * sa + b.x * ca) * r, y = c.y + (n.y * sa + b.y * ca) * r, z = c.z + (n.z * sa + b.z * ca) * r, k = i * (NR + 1) + j;
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = s / 43; uv[k * 2 + 1] = 0.75 - j / NR; }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    // spines on both flanks every other segment past the head; the crest along the back
    let k = 0; for (let j = 4; j < SEGS && k < NSP; j += 2) for (const sg of [1, -1]) { if (k >= NSP) break; const i = Math.round((j / (SEGS - 1)) * NS), [c, tt, n, b] = frames[i], rr = SEG_RM[j];
      const out = b.clone().multiplyScalar(sg).addScaledVector(tt, 0.55).addScaledVector(n, 0.15).normalize(); const base = c.clone().addScaledVector(b, sg * rr * 0.92);
      q.setFromUnitVectors(V(0, 1, 0), out); sc.set(1, 0.7 + (1 - j / SEGS) * 0.8, 1); m4.compose(base, q, sc); spines.setMatrixAt(k++, m4); }
    spines.instanceMatrix.needsUpdate = true;
    for (let i2 = 0; i2 < 40; i2++) { const u = 0.08 + (i2 / 40) * 0.85, i = Math.round(u * NS), [c, tt, n] = frames[i], sj = u * (SEGS - 1), rr = SEG_RM[Math.round(sj)];
      q.setFromUnitVectors(V(0, 1, 0), n.clone().addScaledVector(tt, 0.7).normalize()); sc.set(1, 1 - u * 0.6, 1); m4.compose(c.clone().addScaledVector(n, rr * 0.95), q, sc); crest.setMatrixAt(i2, m4); }
    crest.instanceMatrix.needsUpdate = true;
    // the head sits on the front of the body, looking along -tangent (forward)
    const [c0, t0, n0] = frames[0], fwd = t0.clone().negate();
    head.position.copy(c0).addScaledVector(fwd, -0.6); const mtx = new THREE.Matrix4().lookAt(V(0, 0, 0), fwd, n0); head.quaternion.setFromRotationMatrix(mtx);
    jawP.rotation.x = -jw * 0.95;
    for (const e of eyes) { const ap = 0.06 + open * 0.5; e.lids[0].rotation.x = ap; e.lids[1].rotation.x = -ap; e.glow.material.opacity = sprite ? 0.35 * open * glow : 0; }
    eyeM.emissiveIntensity = 1.4 * glow; eyeL.intensity = 2 * open * glow * glow;
    barbs.forEach((m, k2) => { const sx = k2 < 2 ? 1 : -1, o = k2 % 2 ? 0.35 : 0.9, pts2 = [];
      for (let i = 0; i <= 18; i++) { const u = i / 18; pts2.push(V(sx * (o + u * (1.0 + o) + Math.sin(t * 1.4 + k2 * 2 + u * 3) * u * 0.35), -0.25 - u * 1.4 + Math.sin(t * 1.1 + k2 + u * 4) * u * 0.3, -6.3 - u * 3.2)); }
      m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 30, 0.028, 6); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { /* taper */ }
    });
  }
  return { grp, pose, head, eyes, jawP, skin, frames, curvePts: () => st.pts };
}


// ---------------------------------------------------------------- the eye, close: a mound of wet wrinkled skin, an almond lid, the eye bulging out of it
function makeEyeCU(U) {
  const grp = new THREE.Group(), R = rng(55);
  const c = canvas(1024, 1024), g = c.getContext("2d"), b = canvas(1024, 1024), gb = b.getContext("2d");
  g.fillStyle = "#7d7a6e"; g.fillRect(0, 0, 1024, 1024); gb.fillStyle = "#808080"; gb.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2500; i++) { const x = R() * 1024, y = R() * 1024, r = 3 + R() * 30; g.fillStyle = `rgba(${R() < 0.55 ? "45,40,42" : "150,140,125"},${0.04 + R() * 0.1})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, R() * 3, 0, 7); g.fill(); }
  const sock = g.createRadialGradient(512, 512, 120, 512, 512, 330); sock.addColorStop(0, "rgba(40,20,28,.75)"); sock.addColorStop(1, "rgba(40,20,28,0)"); g.fillStyle = sock; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { const a = R() * Math.PI * 2, r0 = 150 + R() * 260, l = 20 + R() * 90; for (const [cx, col, w] of [[g, `rgba(30,22,26,${0.12 + R() * 0.2})`, 0.8 + R() * 1.5], [gb, `rgba(0,0,0,${0.3 + R() * 0.3})`, 1 + R() * 2]]) { cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath();
    let x = 512 + Math.cos(a) * r0, y = 512 + Math.sin(a) * r0 * 0.8; cx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(a + (R() - 0.5) * 0.5) * l / 4; y += Math.sin(a + (R() - 0.5) * 0.5) * l / 4; cx.lineTo(x, y); } cx.stroke(); } }   // wrinkles radiating from the eye
  for (let i = 0; i < 70; i++) { let x = R() * 1024, y = R() * 1024; g.strokeStyle = `rgba(${R() < 0.5 ? "95,30,55" : "40,45,85"},${0.2 + R() * 0.25})`; g.lineWidth = 0.8 + R() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }   // veins
  for (let i = 0; i < 9000; i++) { gb.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${0.1 + R() * 0.2})`; gb.beginPath(); gb.arc(R() * 1024, R() * 1024, 0.6 + R() * 2, 0, 7); gb.fill(); }   // pores
  const skin = new THREE.MeshPhysicalMaterial({ map: ctex(c), bumpMap: ctex(b, false), bumpScale: 10, roughness: 0.7, clearcoat: 0.15, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
  const NX = 220, NY = 170, SW = 4.4, SH = 3.4, geo = new THREE.PlaneGeometry(SW, SH, NX, NY), P = geo.attributes.position, base = Float32Array.from(P.array);
  const mesh = new THREE.Mesh(geo, skin); grp.add(mesh);
  const E = eyeTex(), eyeM = new THREE.MeshPhysicalMaterial({ map: E.map, emissiveMap: E.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.35, clearcoat: 0.45, clearcoatRoughness: 0.28 });
  const EZ = 0.2, ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 96, 64), eyeM); ball.rotation.y = -Math.PI / 2; ball.position.z = EZ; grp.add(ball);   // map centre faces +z (toward the viewer)
  // the lids: the skin itself wraps over the ball (see set()), and an almond-shaped opening is cut in it in the shader; the edge darkens (lid margin)
  const lidU = { uTop: { value: 0.3 }, uBot: { value: 0.15 }, uW: { value: 0.46 } }, almond = `
    float almondD(vec2 p) { float u = clamp(p.x / uW, -1.0, 1.0), q = max(1.0 - u * u, 0.0);
      float top = uTop * pow(q, 0.75) * (1.0 + 0.18 * u), bot = -uBot * pow(q, 0.9) * (1.0 - 0.1 * u);
      return abs(p.x) > uW ? 1.0 : max(p.y - top, bot - p.y); }`;   // < 0 inside the opening
  skin.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, lidU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLP; uniform float uTop, uBot, uW;" + almond)
      .replace("#include <map_fragment>", "#include <map_fragment>\nfloat ad = (vLP.z > 0.35 && length(vLP.xy) < 0.5) ? almondD(vLP.xy) : 1.0; if (ad < 0.0) discard; diffuseColor.rgb *= mix(0.12, 1.0, smoothstep(0.0, 0.05, ad)) * mix(vec3(1.0,0.6,0.55), vec3(1.0), smoothstep(0.0, 0.015, ad));"); };
  skin.customProgramCacheKey = () => "eyeCUskin";
  eyeM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, lidU, { uG: { value: null } }); sh.uniforms.uG = lidU.uG;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGP; uniform mat4 uG;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvGP = (uG * modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGP; uniform float uTop, uBot, uW;" + almond)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat sd = -almondD(vGP.xy); float ao = smoothstep(0.0, 0.09, sd); diffuseColor.rgb *= mix(0.08, 1.0, ao); totalEmissiveRadiance *= ao;"); };
  eyeM.customProgramCacheKey = () => "eyeCUball"; lidU.uG = { value: new THREE.Matrix4() };
  ball.onBeforeRender = () => { lidU.uG.value.copy(grp.matrixWorld).invert(); };
  const toothM = new THREE.MeshPhysicalMaterial({ color: 0xcfc6a8, roughness: 0.25, clearcoat: 1 }), thG = new THREE.ConeGeometry(0.035, 1, 6); thG.rotateX(Math.PI); thG.translate(0, -0.5, 0);
  const NT = 46, teeth = new THREE.InstancedMesh(thG, toothM, NT); grp.add(teeth); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < NT; i++) { const x = -2 + (i / (NT - 1)) * 4 + (R() - 0.5) * 0.05, L = 0.25 + Math.pow(R(), 2) * 0.75; q.setFromEuler(new THREE.Euler(0.5 + (R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.5)); m4.compose(V(x, -1.05 - Math.abs(x) * 0.08, 0.5 - x * x * 0.05), q, V(0.8 + R(), L, 0.8 + R())); teeth.setMatrixAt(i, m4); }
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 12), skin); lip.rotation.z = Math.PI / 2; lip.position.set(0, -1.02, 0.45); grp.add(lip);
  const maw = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.2), new THREE.MeshBasicMaterial({ color: 0x050102 })); maw.position.set(0, -1.65, 0.3); grp.add(maw);
  function set(open = 1, t = 0, mouth = 0) {   // open 0..1: the lids; mouth: show the jaw and teeth under the eye
    teeth.visible = lip.visible = maw.visible = mouth > 0;
    const Wl = 0.46, Tl = 0.02 + open * 0.3, Bl = 0.015 + open * 0.15;
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1];
      let z = 0.5 * Math.exp(-(x * x * 0.35 + y * y * 0.55)) + 0.03 * fbm(x * 2, y * 2, 1, 4) + 0.012 * Math.sin(Math.atan2(y, x) * 40 + Math.hypot(x, y) * 3) * clamp(Math.hypot(x, y) - 0.5);
      if (mouth > 0 && y < -0.9) z -= (y + 0.9) * -0.6;
      const rr = x * x + y * y, uu = clamp(x / Wl, -1, 1), qq = Math.max(1 - uu * uu, 0), top = Tl * Math.pow(qq, 0.75) * (1 + 0.18 * uu), bot = -Bl * Math.pow(qq, 0.9) * (1 - 0.1 * uu);
      const d = Math.max(0, y - top, bot - y, Math.abs(x) - Wl), fade = clamp((0.36 - rr) / 0.1);
      const zl = EZ + Math.sqrt(Math.max(0, 0.25 - rr)) + 0.03 + fade * (0.055 * Math.exp(-d / 0.045) + 0.008 * Math.sin(d * 80 + x * 3) * Math.exp(-d / 0.12) * clamp(d / 0.03));   // the lids wrap the ball: a thick wet margin, creases
      z = 0.05 * Math.log(Math.exp(z / 0.05) + Math.exp(zl / 0.05));   // smooth max into the face
      P.setZ(i, z); }
    P.needsUpdate = true; geo.computeVertexNormals();
    lidU.uTop.value = 0.02 + open * 0.3; lidU.uBot.value = 0.015 + open * 0.15; ball.rotation.x = Math.sin(t * 0.7) * 0.03;
  }
  set(1);
  return { grp, set, ball, eyeM };
}

// ---------------------------------------------------------------- the world
export async function createAbyss(renderer, scopeTex) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000203); scene.fog = new THREE.FogExp2(0x010a0c, 0.045);
  const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.03, 600);
  const U = pingUniforms();
  const cave = makeCave(U); scene.add(cave.tube, cave.cliff, cave.floor, cave.bould);
  const hemi = new THREE.HemisphereLight(0x1e4a58, 0x020303, 0.05); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x6a9ab0, 0); moon.position.set(-20, 60, 30); scene.add(moon, moon.target);
  const S = makeSub(U, "HALCYON II"); scene.add(S.sub);
  const old = makeSub(U, "HALCYON"); old.sub.visible = false; scene.add(old.sub);   // the first Halcyon, for the cave mouth
  const C = makeCabin(U, scopeTex); C.cab.position.set(0, -0.1, -1.65); S.sub.add(C.cab);
  const beast = makeStalker(U); scene.add(beast.grp);
  const eyeCU = makeEyeCU(U); eyeCU.grp.visible = false; scene.add(eyeCU.grp);
  // the black box: orange, scuffed, a red light blinking
  const box = new THREE.Group(); scene.add(box);
  const boxC = canvas(512, 256), bc = boxC.getContext("2d"); bc.fillStyle = "#c8561a"; bc.fillRect(0, 0, 512, 256); const R = rng(8);
  for (let i = 0; i < 400; i++) { bc.fillStyle = `rgba(${R() < 0.5 ? "60,30,10" : "230,140,80"},${R() * 0.2})`; bc.fillRect(R() * 512, R() * 256, 2 + R() * 20, 1 + R() * 4); }
  bc.fillStyle = "#f1e8d8"; bc.fillRect(0, 70, 512, 60); bc.fillStyle = "#1a1a1a"; bc.font = "700 40px 'Chakra Petch', sans-serif"; bc.textAlign = "center"; bc.fillText("HALCYON  ·  BLACK BOX", 256, 114);
  bc.font = "700 22px 'Chakra Petch', sans-serif"; bc.fillStyle = "#2a1408"; bc.fillText("FLIGHT DATA · DO NOT OPEN", 256, 170);
  const boxM = new THREE.MeshStandardMaterial({ map: ctex(boxC), roughness: 0.55, metalness: 0.2 });
  const bx = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.36, 0.42, 4, 0.05), boxM); box.add(bx);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); led.position.set(0.24, 0.19, 0.12); box.add(led);
  const ledL = new THREE.PointLight(0xff2010, 0, 3, 1.8); ledL.position.set(0.24, 0.26, 0.15); box.add(ledL);
  const ledS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,50,30"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); ledS.position.copy(led.position); ledS.scale.setScalar(0.3); box.add(ledS);
  // the flare: a white-hot core, red-orange light, smoke and bubbles streaming up
  const flare = new THREE.Group(); scene.add(flare);
  const fcore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,220,180"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fcore.scale.setScalar(1.6); flare.add(fcore);
  const fhalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,90,40"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); fhalo.scale.setScalar(9); flare.add(fhalo);
  const fL = new THREE.PointLight(0xff5a28, 0, 70, 1.3); flare.add(fL);
  const NP = 70, puffs = []; const puffT = glowTex("255,150,110"); for (let i = 0; i < NP; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0.2 })); flare.add(s); puffs.push(s); }
  // a red light just outside the viewport (what spills out of the cabin onto whatever is close) and a lamp for the eye
  const spill = new THREE.PointLight(0xff2010, 0, 9, 1.6); scene.add(spill);
  const key = new THREE.SpotLight(0xbfe8ff, 0, 40, 0.5, 0.7, 1.4); scene.add(key, key.target);
  // marine snow: specks that show only where light falls (the lamps' cones, the flare, the ping shell), around the camera
  const NSN = 9000, sp = new Float32Array(NSN * 3), ss = new Float32Array(NSN); const R2 = rng(21); for (let i = 0; i < NSN; i++) { sp.set([R2() * 24 - 12, R2() * 24 - 12, R2() * 24 - 12], i * 3); ss[i] = 0.5 + R2(); }
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute("position", new THREE.BufferAttribute(sp, 3)); snowG.setAttribute("sz", new THREE.BufferAttribute(ss, 1));
  const snowU = { uCam: { value: V(0, 0, 0) }, uT: { value: 0 }, uL0: { value: new THREE.Vector4() }, uD0: { value: new THREE.Vector4() }, uL1: { value: new THREE.Vector4() }, uD1: { value: new THREE.Vector4() }, uF: { value: new THREE.Vector4() }, uR: { value: new THREE.Vector4() }, uBase: { value: 0.04 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uP: U.pA, uPa: U.pAa, uScale: { value: 1 } };
  const snow = new THREE.Points(snowG, new THREE.ShaderMaterial({ uniforms: snowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 uCam; uniform float uT, uBase, uScale; uniform vec4 uL0, uD0, uL1, uD1, uF, uR, uP; uniform float uPa; uniform vec4 uHole; attribute float sz; varying float vB; varying vec3 vC;
      float cone(vec4 L, vec4 D, vec3 p) { if (L.w <= 0.0) return 0.0; vec3 d = p - L.xyz; float l = length(d); float c = dot(d / l, D.xyz); return L.w * smoothstep(D.w, D.w + 0.06, c) / (1.0 + l * l * 0.02); }
      void main() { vec3 p = position + vec3(sin(uT * 0.3 + position.y) * 0.3, -uT * 0.12, cos(uT * 0.25 + position.x) * 0.3); p = uCam + mod(p - uCam + 12.0, 24.0) - 12.0;
        float b = uBase + cone(uL0, uD0, p) + cone(uL1, uD1, p); float fd = length(p - uF.xyz); float f = uF.w / (1.0 + fd * fd * 0.03); float rd = length(p - uR.xyz); float r = uR.w / (1.0 + rd * rd * 0.6);
        float pd = length(p - uP.xyz); float pg = uPa * exp(-pow((pd - uP.w) / 1.5, 2.0)) * 2.0;
        vB = b + f + r + pg; vC = (vec3(0.75, 0.88, 0.95) * (b + 0.0) + vec3(1.0, 0.45, 0.2) * f + vec3(1.0, 0.12, 0.08) * r + vec3(0.35, 1.0, 0.6) * pg) / max(vB, 1e-4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(sz * uScale * 7.0 / -mv.z, 14.0); if (length(p - uHole.xyz) < uHole.w) vB = 0.0; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vB; varying vec3 vC; void main() { vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.1, length(d)); gl_FragColor = vec4(vC * min(vB, 1.6) * a, 1.0); }` }));
  snow.frustumCulled = false; scene.add(snow);

  const set = { scene, camera, U, cave, moon, S, old, C, beast, eyeCU, box, led, ledL, ledS, flare, fL, fcore, fhalo, puffs, spill, key, snow, snowU, hemi,
    bloom: { strength: 0.9, radius: 0.6, threshold: 0.85 }, post: { grade: { grain: 0.06, ca: 1.2, warm: -0.15 } },
    // a ping from world point c: t seconds since it went out (null = none); red = its ping
    ping(c, t, { red = false, speed = 34, life = 3.2, gain = 1 } = {}) { const P = red ? U.pB : U.pA, A = red ? U.pBa : U.pAa; if (t == null || t < 0 || t > life) { A.value = 0; P.value.w = -10; return; } P.value.set(c.x, c.y, c.z, t * speed); A.value = gain * clamp(1 - t / life) * clamp(t * 8); },
    lamps(k) { S.lamps.forEach((l) => { l.L.intensity = 900 * k; l.lens.material.color.setScalar(k > 0.01 ? 1 : 0.05); }); S.beams.forEach((b) => (b.visible = k > 0.01, b.material.uniforms.k.value = 0.32 * k)); },
    flareAt(p, k, t, lt = 0) { flare.visible = k > 0.001; flare.position.copy(p); const fl = 0.8 + 0.2 * Math.sin(t * 37) * Math.sin(t * 23 + 1); fL.intensity = 3500 * k * fl; fcore.scale.setScalar(0.7 * fl * Math.min(1, k * 2)); fhalo.material.opacity = 0.55 * k;
      puffs.forEach((s, i) => { const a = ((lt * 0.45 + i / NP) % 1); s.position.set(Math.sin(i * 7.3 + lt) * (0.2 + a * 1.4), a * 9, Math.cos(i * 3.1) * (0.2 + a * 1.4)); s.scale.setScalar(0.4 + a * 2.5); s.material.opacity = 0.18 * k * (1 - a) * clamp(lt * 2 - i / NP); }); },
    update(t, o = {}) {
      S.prop.rotation.z = t * (o.prop ?? 6); old.prop.rotation.z = t * 6;
      const blink = Math.sin(t * Math.PI * 1.4) > 0.75 ? 1 : 0; led.material.color.setRGB(blink ? 1 : 0.15, blink ? 0.16 : 0.02, blink ? 0.1 : 0.02); ledL.intensity = blink ? 4 : 0; ledS.material.opacity = blink ? 1 : 0.05;
      S.strobe.intensity = 0; S.strobeS.visible = false;
      scene.fog.density = o.fog ?? 0.045;
      const cp = camera.getWorldPosition(V(0, 0, 0)); snowU.uCam.value.copy(cp); snowU.uT.value = t; snowU.uBase.value = o.snowBase ?? 0.035;
      const setCone = (Lu, Du, L, on) => { if (!on || L.intensity <= 0) { Lu.value.w = 0; return; } const p = L.getWorldPosition(V(0, 0, 0)), q2 = L.target.getWorldPosition(V(0, 0, 0)).sub(p).normalize(); Lu.value.set(p.x, p.y, p.z, Math.min(3, L.intensity / 300)); Du.value.set(q2.x, q2.y, q2.z, Math.cos(L.angle)); };
      const cones = o.cones || [S.lamps[0].L, S.lamps[1].L]; setCone(snowU.uL0, snowU.uD0, cones[0], true); setCone(snowU.uL1, snowU.uD1, cones[1] || cones[0], !!cones[1]);
      const fp = flare.getWorldPosition(V(0, 0, 0)); snowU.uF.value.set(fp.x, fp.y, fp.z, flare.visible ? fL.intensity / 600 : 0);
      const hc = C.cab.getWorldPosition(V(0, 0, 0)); snowU.uHole.value.set(hc.x, hc.y, hc.z, S.sub.visible ? 1.12 : 0);
      const spp = spill.getWorldPosition(V(0, 0, 0)); snowU.uR.value.set(spp.x, spp.y, spp.z, spill.intensity / 4);
    },
  };
  return set;
}
