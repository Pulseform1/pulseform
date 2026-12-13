// HUE TOWER: the world of "Last Hop". Hue Hop (hue-hop.js) stood up in 3D as a tower of giant spinning colour rings
// rising out of a floating candy island into a bright toon sky. The game's pieces at the game's own sizes: the rings
// (four colour quarters with the little gaps and the white sheen line), dotted rings, sliding bars, the stars, the
// four-colour orbs, the ball (here a space hopper a kid rides), its trail, the hop ripple and the burst of squares
// when it touches the wrong colour. The sky follows the game's zones (Neon Night, Aurora, Deep Sea, Synth Sunset),
// painted bright. Added for the film: the island with its launch pad (the skin-select icon), a crowd and a scoreboard.
// Game (x, y) maps to world (X, Y) = ((x - 640) * S, (573 - y) * S): y = 573 is the launch pad's top (the ball
// starts at 560), up is up, the rings stand in the plane z = 0 and the camera looks from +z.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const S = 0.035, BR = 13, TH = 22;
export const gw = (x, y, z = 0) => V((x - 640) * S, (573 - y) * S, z);
export const wy = (y) => (573 - y) * S;
const std = (color, rough = 0.5, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const basic = (o) => new THREE.MeshBasicMaterial(o);
const rgbOf = (hex) => { const c = new THREE.Color(hex); return `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; };
const glow = (hex, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), color: hex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.renderOrder = 6; return s; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

// the film's skies for the game's zones (the game paints them dark; here they're day-bright, keyed to each zone's colour)
export const SKIES = [
  { top: "#5a4dff", mid: "#b46cff", hor: "#ff9ad6", fog: "#e9a8f0", sun: "#fff2fb" },   // Neon Night
  { top: "#1f8fd8", mid: "#3fd6c0", hor: "#c8ffe0", fog: "#a8f0dc", sun: "#f4fff8" },   // Aurora
  { top: "#1d4fe0", mid: "#2aa8ff", hor: "#a8ecff", fog: "#9ad8ff", sun: "#f2fbff" },   // Deep Sea
  { top: "#7a3cff", mid: "#ff5fa0", hor: "#ffc46a", fog: "#ffb0a0", sun: "#fff6d8" },   // Synth Sunset
];

export function createHueTower() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 3000);
  const sun = new THREE.DirectionalLight(0xfff6f0, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 300; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xf0f4ff, 0xc890d0, 0.9), amb = new THREE.AmbientLight(0xffffff, 0.5); scene.add(hemi, amb);
  const AZ = 1.15, EL = 0.7, sunDir = V(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)).normalize();
  scene.fog = new THREE.Fog(SKIES[0].fog, 140, 520);
  const world = new THREE.Group(); scene.add(world);

  // ---- the sky: a big dome that follows the camera, two zone gradients mixed (so a new zone washes in)
  const skyU = { a0: { value: new THREE.Color() }, a1: { value: new THREE.Color() }, a2: { value: new THREE.Color() }, b0: { value: new THREE.Color() }, b1: { value: new THREE.Color() }, b2: { value: new THREE.Color() }, k: { value: 0 }, sunD: { value: sunDir.clone() }, sunC: { value: new THREE.Color("#ffffff") } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 a0, a1, a2, b0, b1, b2, sunD, sunC; uniform float k; varying vec3 vD;
      vec3 grad(vec3 c0, vec3 c1, vec3 c2, float y) { return y > 0.0 ? mix(c1, c0, smoothstep(0.0, 0.75, y)) : mix(c1, c2, smoothstep(0.0, -0.6, y)); }
      void main() { vec3 d = normalize(vD); float y = d.y + 0.08;
        vec3 c = mix(grad(a0, a1, a2, y), grad(b0, b1, b2, y), k);
        float s = max(0.0, dot(d, normalize(sunD))); c += sunC * (pow(s, 24.0) * 0.55 + pow(s, 4.0) * 0.12);
        gl_FragColor = vec4(c, 1.0); }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; sky.userData.noInk = true; scene.add(sky);
  const setSky = (za, zb = za, k = 0) => { const A = SKIES[za], B = SKIES[zb]; skyU.a0.value.set(A.top); skyU.a1.value.set(A.mid); skyU.a2.value.set(A.hor); skyU.b0.value.set(B.top); skyU.b1.value.set(B.mid); skyU.b2.value.set(B.hor); skyU.k.value = k;
    scene.fog.color.set(A.fog).lerp(new THREE.Color(B.fog), k); };
  setSky(0);

  // ---- clouds: soft toon puffs all the way up the tower (behind it, and some far in front low down)
  { const r = rng(31), puffs = [], cols = ["#ffffff", "#fff4fb", "#f4f6ff"];
    const cloud = (cx, cy, cz, s) => { const n = 4 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(1, 20, 14); const rr = s * (0.55 + r() * 0.5) * (1 - Math.abs(i - n / 2) / n * 0.6);
        g.scale(rr, rr * 0.78, rr * 0.9); g.translate(cx + (i - n / 2) * s * 0.75 + (r() - 0.5) * s * 0.3, cy + (r() - 0.3) * s * 0.35, cz + (r() - 0.5) * s * 0.4); puffs.push(g); }
      const base = new THREE.SphereGeometry(1, 20, 10); base.scale(s * n * 0.42, s * 0.32, s * 0.7); base.translate(cx - s * 0.35, cy - s * 0.2, cz); puffs.push(base); };
    for (let h = -40; h < 560; h += 9) { const side = r() < 0.5 ? -1 : 1; cloud(side * (26 + r() * 60), h + r() * 6, -70 - r() * 90, 4 + r() * 5); if (r() < 0.5) cloud(-side * (40 + r() * 70), h + r() * 6, -110 - r() * 80, 6 + r() * 6); }
    for (let i = 0; i < 10; i++) cloud((r() - 0.5) * 160, -22 - r() * 20, (r() - 0.5) * 120, 6 + r() * 5);
    const cm = mesh(mergeGeometries(puffs), std("#ffffff", 0.9, { emissive: "#ffe8f6", emissiveIntensity: 0.18 }), 0, 0, 0, false); cm.userData.noInk = true; cm.receiveShadow = false; world.add(cm); }

  // ---- the floating island with the launch pad (the skin icon: four colour arcs round a dot), lollipop trees, a crowd
  const plaza = new THREE.Group(); world.add(plaza);
  { const top = mesh(new THREE.CylinderGeometry(15, 14.4, 1.2, 64), std("#8ff0b8", 0.75), 0, -0.85, 0); plaza.add(top);
    const rim = mesh(new THREE.CylinderGeometry(15.2, 15.2, 0.35, 64), std("#ffffff", 0.6), 0, -0.4, 0); plaza.add(rim);
    const rock = mesh(new THREE.ConeGeometry(14.4, 13, 9, 3), std("#b9a2ff", 0.85), 0, -7.95, 0); rock.rotation.y = 0.3; plaza.add(rock);
    const rock2 = mesh(new THREE.ConeGeometry(6, 7, 7, 2), std("#9f86f0", 0.85), 7, -5, 4); plaza.add(rock2);
    // the pad: a white disc, four thick colour arcs round its edge, the centre dot
    plaza.add(mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.24, 48), std("#ffffff", 0.45), 0, -0.12, 0));
    const pc = ["#32e0ff", "#ff3d8b", "#ffd23f", "#8c5bff"];
    for (let i = 0; i < 4; i++) { const a = mesh(new THREE.TorusGeometry(2.15, 0.2, 10, 24, Math.PI / 2 - 0.12), std(pc[i], 0.4, { emissive: pc[i], emissiveIntensity: 0.25 }), 0, 0.02, 0); a.rotation.x = -Math.PI / 2; a.rotation.z = i * Math.PI / 2 + 0.06; plaza.add(a); }
    const dot = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 32), std(pc[1], 0.4, { emissive: pc[1], emissiveIntensity: 0.2 }), 0, 0.03, 0); plaza.add(dot);
    // lollipop trees and round bushes round the edge
    const r = rng(9), tc = ["#ff6fae", "#ffd23f", "#5fd8ff", "#b48cff", "#ff9a5a"];
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + r() * 0.2, rad = 11.6 + r() * 2.4, x = Math.cos(a) * rad, z = Math.sin(a) * rad; if (z > 6 && Math.abs(x) < 7) continue;
      if (i % 2) { const h = 2.2 + r() * 1.6; plaza.add(mesh(new THREE.CylinderGeometry(0.12, 0.15, h, 8), std("#ffffff", 0.6), x, h / 2 - 0.3, z)); plaza.add(mesh(new THREE.SphereGeometry(0.9 + r() * 0.5, 20, 14), std(tc[i % 5], 0.55), x, h - 0.1, z)); }
      else plaza.add(mesh(new THREE.SphereGeometry(0.9 + r() * 0.5, 16, 12), std(["#5fe08a", "#7ff0a0", "#48c878"][i % 3], 0.8), x, 0.05, z)); }
    // two curved stands behind the pad with a crowd of round fans
    const crowdB = [], crowdH = [], cc = ["#ff5fa2", "#5ff3ff", "#ffe36e", "#3dffa8", "#b07cff", "#ff8a2a", "#ffffff", "#3a6ae8"].map((h) => new THREE.Color(h));
    for (const sd of [-1, 1]) { const st = new THREE.Group(); st.position.set(sd * 7.5, -0.3, -6.5); st.rotation.y = -sd * 0.55; plaza.add(st);
      for (let row = 0; row < 3; row++) { st.add(mesh(new THREE.BoxGeometry(7, 0.5 + row * 0.5, 1.2), std(row % 2 ? "#ffffff" : "#ffe1f0", 0.7), 0, (0.5 + row * 0.5) / 2, -row * 1.1));
        st.add(mesh(new THREE.BoxGeometry(6.8, 0.1, 0.3), std(pc[(row + (sd > 0 ? 1 : 0)) % 4], 0.5), 0, 0.5 + row * 0.5 + 0.05, -row * 1.1 + 0.45));
        for (let k = 0; k < 9; k++) { if (r() < 0.12) continue; st.updateMatrix(); const pp = new THREE.Vector3(-3.1 + k * 0.78 + (r() - 0.5) * 0.15, 0.5 + row * 0.5, -row * 1.1 - 0.1).applyMatrix4(st.matrix);
          const b = new THREE.CapsuleGeometry(0.22, 0.3, 3, 8); b.translate(pp.x, pp.y + 0.4, pp.z); const col = cc[Math.floor(r() * cc.length)], ca = new Float32Array(b.attributes.position.count * 3); for (let q = 0; q < ca.length; q += 3) ca.set([col.r, col.g, col.b], q); b.setAttribute("color", new THREE.BufferAttribute(ca, 3)); crowdB.push(b);
          const h = new THREE.SphereGeometry(0.18, 12, 8); h.translate(pp.x, pp.y + 0.86, pp.z); crowdH.push(h); } } }
    plaza.add(mesh(mergeGeometries(crowdB), std(0xffffff, 0.7, { vertexColors: true })), mesh(mergeGeometries(crowdH), std("#f6dcc4", 0.7))); }

  // ---- the scoreboard (only the results shots show it): a big rounded board on two posts, left of the pad
  const boardC = canvas(1024, 768), boardG = boardC.getContext("2d"), boardT = ctex(boardC);
  const board = new THREE.Group(); board.position.set(-9.5, 0, -2); board.rotation.y = 0.45; plaza.add(board);
  { for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.18, 0.22, 4, 10), std("#ffffff", 0.5), sd * 3.2, 1.6, -0.3));
    board.add(mesh(new RoundedBoxGeometry(8.6, 6.6, 0.5, 3, 0.25), std("#2a1a5a", 0.5), 0, 6.6, -0.3));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 6.0), basic({ map: boardT, toneMapped: false })); f.position.set(0, 6.6, -0.04); f.userData.noInk = true; board.add(f);
    const pc = ["#32e0ff", "#ff3d8b", "#ffd23f", "#8c5bff"]; for (let i = 0; i < 4; i++) board.add(mesh(new THREE.BoxGeometry(2.15, 0.3, 0.6), std(pc[i], 0.4, { emissive: pc[i], emissiveIntensity: 0.3 }), -3.225 + i * 2.15, 10.05, -0.3)); }
  let boardKey = "";
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardG, w = 1024, h = 768;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#2a1660"); bg.addColorStop(1, "#140a34"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.font = "400 76px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(o.title ?? "MOST STARS", w / 2, 86);
    const lg = g.createLinearGradient(0, 0, w, 0); ["#32e0ff", "#ff3d8b", "#ffd23f", "#8c5bff"].forEach((c, i) => { lg.addColorStop(i / 4, c); lg.addColorStop((i + 1) / 4 - 0.001, c); }); g.fillStyle = lg; g.fillRect(0, 150, w, 10);
    rows.forEach((r, i) => { const y = 290 + i * 230; if (i === o.hi) { g.fillStyle = "rgba(255,227,110,.2)"; g.beginPath(); g.roundRect(20, y - 95, w - 40, 190, 26); g.fill(); g.strokeStyle = "#ffe36e"; g.lineWidth = 6; g.stroke(); }
      g.fillStyle = r.col; g.beginPath(); g.arc(90, y - 6, 44, 0, TAU); g.fill(); g.textAlign = "left"; g.fillStyle = "#ffffff"; g.font = "400 96px 'Luckiest Guy', sans-serif"; g.fillText(r.name, 160, y);
      if (r.sub) { g.font = "800 36px Nunito, sans-serif"; g.fillStyle = "#cbbcff"; g.fillText(r.sub, 162, y + 64); }
      g.textAlign = "right"; g.font = "400 120px 'Luckiest Guy', sans-serif"; g.fillStyle = i === o.hi ? "#ffe36e" : "#ffffff"; g.fillText(String(r.score), w - 130, y + 4);
      g.fillStyle = "#ffe36e"; g.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? 16 : 38, a = -Math.PI / 2 + j * Math.PI / 5; g.lineTo(w - 75 + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); });
    boardT.needsUpdate = true; };
  board.userData.set([], {});

  // ---- the obstacles (the game's shapes and sizes); a pool of groups, filled each frame
  const tube = TH / 2 * S, ringGeo = {}, shineGeo = {};
  const arcG = (R) => (ringGeo[R] ||= new THREE.TorusGeometry(R * S, tube, 14, 48, Math.PI / 2 - 0.12));
  const shineG = (R) => (shineGeo[R] ||= new THREE.TorusGeometry((R - 5) * S, 2.2 * S, 6, 40, Math.PI / 2 - 0.22));
  const segMat = () => std("#ffffff", 0.32, { emissive: "#000000", emissiveIntensity: 0.22 });
  const rings = Array.from({ length: 8 }, () => { const g = new THREE.Group(); const arcs = [], shines = [];
    for (let i = 0; i < 4; i++) { const m = mesh(arcG(116), segMat(), 0, 0, 0); g.add(m); arcs.push(m); const s = mesh(shineG(116), basic({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false }), 0, 0, tube * 0.72, false); s.userData.noInk = true; g.add(s); shines.push(s); }
    g.visible = false; world.add(g); return { g, arcs, shines }; });
  const dotGeo = new THREE.SphereGeometry(TH * 0.62 * S, 20, 14);
  const dots = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const ds = Array.from({ length: 16 }, () => { const m = mesh(dotGeo, segMat()); g.add(m); return m; }); g.visible = false; world.add(g); return { g, ds }; });
  const barGeo = new RoundedBoxGeometry(314 * S, TH * S, TH * S, 3, TH * S * 0.48);
  const bars = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const bs = Array.from({ length: 12 }, () => { const m = mesh(barGeo, segMat()); g.add(m); return m; }); g.visible = false; world.add(g); return { g, bs }; });
  const setCol = (m, hex, e = 0.22) => { m.material.color.set(hex); m.material.emissive.set(hex); m.material.emissiveIntensity = e; };
  // list: [{ type, y, R, R2, rot (the game's o.r0 + o.w * t), off (bar), hit: colour index to flash }], pal: four colours
  const showObs = (list, pal) => { let ri = 0, di = 0, bi = 0; const rest = () => { rings.slice(ri).forEach((r) => (r.g.visible = false)); dots.slice(di).forEach((d) => (d.g.visible = false)); bars.slice(bi).forEach((b) => (b.g.visible = false)); };
    for (const o of list) {
      if (o.type === "bar") { const b = bars[bi++]; if (!b) continue; b.g.visible = true; const off = ((o.off % 1280) + 1280) % 1280; let k = 0;
        for (let rep = -2; rep < 3; rep++) for (let i = 0; i < 4; i++) { const x = off + rep * 1280 + i * 320 + 3 + 157; if (x < 640 - 900 || x > 640 + 900 || k >= 12) continue; const m = b.bs[k++]; m.visible = true; m.position.copy(gw(x, o.y)); setCol(m, pal[i]); }
        for (; k < 12; k++) b.bs[k].visible = false; continue; }
      if (o.type === "dots") { const d = dots[di++]; if (!d) continue; d.g.visible = true; d.g.position.copy(gw(640, o.y));
        for (let j = 0; j < 16; j++) { const a = o.rot + (j + 0.5) * Math.PI / 8; d.ds[j].position.set(Math.cos(a) * o.R * S, -Math.sin(a) * o.R * S, 0); setCol(d.ds[j], pal[Math.floor(j / 4)]); } continue; }
      const rr = o.type === "double" ? [[o.R, 1], [o.R2, -1]] : [[o.R, 1]];
      for (const [R, dir] of rr) { const r = rings[ri++]; if (!r) continue; r.g.visible = true; r.g.position.copy(gw(640, o.y)); const r2 = o.rot * dir;
        for (let i = 0; i < 4; i++) { const m = r.arcs[i], s = r.shines[i]; const a1 = r2 + (i + 1) * Math.PI / 2 - 0.06;
          m.rotation.z = -a1; s.rotation.z = -a1 + 0.05; const ci = dir < 0 ? i ^ 1 : i; setCol(m, pal[ci], o.hit === ci ? 1.2 : 0.22); } }
    }
    rest(); };

  // ---- stars (the game's: a pale yellow five-point star with a glow, wobbling and pulsing)
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 8 : 20) * S, a = Math.PI / 2 + i * Math.PI / 5; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 }); starGeo.translate(0, 0, -0.13);
  const stars = Array.from({ length: 3 }, () => { const g = new THREE.Group(); const m = mesh(starGeo, std("#fff6c0", 0.35, { emissive: "#ffe36e", emissiveIntensity: 0.55 })); g.add(m); const gl = glow("#ffe36e", 3.2, 0.7); g.add(gl); g.visible = false; world.add(g); return { g, m, gl }; });
  const showStars = (list, t = 0) => stars.forEach((s, i) => { const o = list[i]; s.g.visible = !!o; if (!o) return; s.g.position.copy(gw(640, o.y, 0.05)); s.g.rotation.z = Math.sin(t * 2) * 0.2; s.g.scale.setScalar((1 + 0.1 * Math.sin(t * 5)) * (o.sc ?? 1)); });

  // ---- orbs: four colour quarters spinning, a white rim, a soft pulsing outer ring
  const orbs = Array.from({ length: 3 }, () => { const g = new THREE.Group(); const qs = [];
    for (let i = 0; i < 4; i++) { const q = mesh(new THREE.CylinderGeometry(17 * S, 17 * S, 0.3, 12, 1, false, 0, Math.PI / 2), std("#ffffff", 0.4, { emissive: "#000000", emissiveIntensity: 0.3 })); q.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(q); g.add(w); qs.push(w); }
    const rim = mesh(new THREE.TorusGeometry(19 * S, 1.6 * S, 8, 40), std("#ffffff", 0.3, { emissive: "#ffffff", emissiveIntensity: 0.4 }), 0, 0, 0); g.add(rim);
    const halo = mesh(new THREE.TorusGeometry(26 * S, 1 * S, 6, 48), basic({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false }), 0, 0, 0, false); halo.userData.noInk = true; g.add(halo);
    const gl = glow("#ffffff", 2.4, 0.35); g.add(gl); g.visible = false; world.add(g); return { g, qs, halo }; });
  const showOrbs = (list, pal, t = 0) => orbs.forEach((o, i) => { const s = list[i]; o.g.visible = !!s; if (!s) return; o.g.position.copy(gw(640, s.y, 0.05)); o.g.scale.setScalar((1 + Math.sin(t * 6) * 0.08) * (s.sc ?? 1));
    o.qs.forEach((q, k) => { q.rotation.z = -(t * 3 + k * Math.PI / 2) - Math.PI / 2; q.children[0].material.color.set(pal[k]); q.children[0].material.emissive.set(pal[k]); }); o.halo.scale.setScalar(1 + Math.sin(t * 4) * 3 / 26); });

  // ---- the hoppers (the game's ball): a glossy ball in the player's colour, two little horns to hold, a glow
  const hoppers = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const ball = mesh(new THREE.SphereGeometry(BR * S, 40, 28), std("#ff3d8b", 0.28, { emissive: "#ff3d8b", emissiveIntensity: 0.2 })); g.add(ball);
    const hornM = std("#ffffff", 0.35); const horns = []; for (const sd of [-1, 1]) { const h = mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 10), hornM, sd * 0.17, BR * S * 0.88, BR * S * 0.35); h.rotation.z = -sd * 0.5; h.rotation.x = 0.45; g.add(h); horns.push(h); }
    const shine = mesh(new THREE.SphereGeometry(4.5 * S, 12, 8), basic({ color: "#ffffff", transparent: true, opacity: 0.75 }), -4 * S, 4 * S, BR * S * 0.82, false); shine.userData.noInk = true; g.add(shine);
    const gl = glow("#ff3d8b", 46 * 2 * S, 0.55); g.add(gl); g.visible = false; world.add(g); return { g, ball, gl, horns }; });
  // o: { x (game, default 640), y (game), z, col, sq (0..1 squash after a hop), vis, glow }; returns the seat point (world)
  const setHopper = (i, o) => { const h = hoppers[i]; h.g.visible = o.vis !== false; if (!h.g.visible) return null; const sq = o.sq || 0; h.g.position.copy(o.pos || gw(o.x ?? 640, o.y, o.z ?? 0.9)); h.g.scale.set(1 + sq * 0.25, 1 - sq * 0.2, 1 + sq * 0.25);
    h.ball.material.color.set(o.col); h.ball.material.emissive.set(o.col); h.ball.material.emissiveIntensity = o.em ?? 0.2; h.gl.material.color.set(o.col); h.gl.material.opacity = 0.55 * (o.glow ?? 1); h.g.rotation.z = o.roll || 0;
    return h.g.position.clone().add(V(0, BR * S * (1 - sq * 0.2) * 0.9, 0)); };

  // ---- glowing particles: the trail behind the ball, bursts (orbs, stars), sparkles; filled each frame
  const dotT = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, size, add = true) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); p.frustumCulled = false; p.renderOrder = 7; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); const cc = typeof c === "string" ? new THREE.Color(c) : c; geo.attributes.color.setXYZ(k, cc.r * m, cc.g * m, cc.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const sparks = pool(3000, 0.32), trailP = pool(200, 0.75);
  // the trail: [[y, colourHex], ...] old to new (the game's 14 fading dots, smaller and fainter further back)
  const showTrail = (tr, z = 0.9) => { trailP.clear(); const n = tr.length; tr.forEach(([y, col], i) => { const a = i / n; trailP.add(gw(640, y, z - 0.2), col, a * 0.55); }); trailP.done(); };

  // ---- the hop ripple (the game's flat ellipse growing under the ball) and the burst of squares (the crash)
  const ripples = Array.from({ length: 4 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), basic({ color: "#ffffff", transparent: true, depthWrite: false, toneMapped: false }), 0, 0, 0, false); m.rotation.x = Math.PI / 2 - 0.25; m.userData.noInk = true; m.renderOrder = 6; m.visible = false; world.add(m); return m; });
  // list: [{ y (game, where the ball was), k (0..1 age over 0.5 s), col }]
  const showRipples = (list, z = 0.9) => ripples.forEach((m, i) => { const o = list[i]; m.visible = !!o && o.k >= 0 && o.k < 1; if (!m.visible) return; m.position.copy(gw(640, o.y + 10, z)); const rx = (14 + o.k * 70) * S; m.scale.set(rx, rx, rx);
    m.material.color.set(o.col); m.material.opacity = 0.7 * (1 - o.k); });
  const PN = 80, pieceGeo = new RoundedBoxGeometry(1, 1, 0.5, 1, 0.08), pieces = new THREE.InstancedMesh(pieceGeo, std("#ffffff", 0.4), PN); pieces.count = 0; pieces.frustumCulled = false; pieces.userData.noInk = true; world.add(pieces);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
  // the crash at game (x, y), age a seconds (the game: 36 squares, 150-650 px/s, flung up 200, falling at 1300 px/s²)
  const showPieces = (x, y, a, pal, seed = 1, z = 0.9) => { if (a < 0 || a > 2.5) { pieces.count = 0; return; } let n = 0;
    for (let i = 0; i < 36; i++) { const an = hsh(seed, i) * TAU, sp = 150 + hsh(seed, i, 2) * 500, r = 3 + hsh(seed, i, 3) * 5, vx = Math.cos(an) * sp, vy = Math.sin(an) * sp - 200;
      const px = x + vx * a, py = y + vy * a + 650 * a * a, p = gw(px, py, z + (hsh(seed, i, 4) - 0.5) * 1.6 * a);
      _e.set(a * (hsh(seed, i, 5) - 0.5) * 10, a * (hsh(seed, i, 6) - 0.5) * 10, hsh(seed, i, 7) * 6 + a * 8); _q.setFromEuler(_e); const sz = r * 2 * S * 1.5; _s.set(sz, sz, sz);
      _m.compose(p, _q, _s); pieces.setMatrixAt(n, _m); _c.set(pal[i % 4]); pieces.setColorAt(n, _c); n++; }
    pieces.count = n; pieces.instanceMatrix.needsUpdate = true; if (pieces.instanceColor) pieces.instanceColor.needsUpdate = true; };

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 120); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 2, 0), 20);
  // every frame: the sky dome sits on the camera
  const follow = () => { sky.position.copy(camera.position); };
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.5, radius: 0.45, threshold: 0.88 }, post: {}, sunDir };
  return { ...set, set, sun, focus, follow, world, plaza, board, setSky, showObs, showStars, showOrbs, setHopper, hoppers, sparks, showTrail, showRipples, showPieces, pieces, rings, bars, dots };
}
