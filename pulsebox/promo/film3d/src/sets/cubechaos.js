// CUBE CHAOS set: the Cube Clash cartoon world, turned up. The platform is now a ring of chunky tiles that flash red and
// tumble into the sea, giant beach balls rain down (a landing target shows where), a MEGA BALL with the Pulsebox logo
// drops in, and sixteen cube characters (each one a free Pulsebox game) try to survive it all. Everything moves exactly
// as the physics sim recorded it (tools/chaossim.mjs -> public/films/cube-chaos/sim.json); faces, squash and stretch,
// flashing, splashes and swim rings are layered on top from what the sim says happened.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, clamp, lerp, canvas, ctex } from "./kit.js";
import { gradientSky } from "./common.js";
import { LOOK, GRAD, toon, outlineMat, inked, drawFace, makeCube } from "./cubeclash.js";

export { LOOK };

function smearGeo(r0, r1, ang, n = 24) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const a = -(i / n) * ang; for (const [r, v] of [[r0, 0], [r1, 1]]) { pos.push(Math.cos(a) * r, 0, -Math.sin(a) * r); uv.push(i / n, v); } }
  for (let i = 0; i < n; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); return geo;
}
// a tile: an annular sector centred on angle 0, extruded downwards from y=0, with its centroid at the origin
function tileGeo(r0, r1, da, T, gap = 0.05) {
  const sh = new THREE.Shape(), n = 10, a0 = -da / 2 + gap / r0, a1 = da / 2 - gap / r0, rm = (r0 + r1) / 2, ri = r0 + gap, ro = r1 - gap;
  const P = (r, a) => [Math.cos(a) * r - rm, -Math.sin(a) * r];   // shape y = -world z
  sh.moveTo(...P(ri, a0)); for (let i = 1; i <= n; i++) sh.lineTo(...P(ri, a0 + ((a1 - a0) * i) / n));
  for (let i = n; i >= 0; i--) sh.lineTo(...P(ro, a0 + ((a1 - a0) * i) / n)); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: T - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -T + 0.05, 0); geo.computeVertexNormals(); return geo;
}
const beachTex = (cols, logo = null) => {
  const c = canvas(1024, 512), g = c.getContext("2d");
  cols.forEach((col, k) => { g.fillStyle = col; g.fillRect((k * 1024) / cols.length, 0, 1024 / cols.length + 1, 512); });
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 46); g.fillRect(0, 466, 1024, 46);
  if (logo) logo(g);
  return ctex(c);
};

export async function createCubeChaos() {
  const sim = await (await fetch("./films/cube-chaos/sim.json")).json(), A = sim.arena, PF = sim.poseFps, G = sim.g;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.2, 3000);
  scene.fog = new THREE.Fog(0xbfe9ff, 120, 900);
  scene.add(gradientSky([[0, "#2f8cff"], [0.32, "#6cc0ff"], [0.49, "#c9efff"], [0.5, "#bfe9ff"], [1, "#bfe9ff"]], { radius: 1500 }));

  // ---------------------------------------------------------------- lights
  scene.add(new THREE.HemisphereLight(0xd8f0ff, 0x8a7ab0, 1.25));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(30, 60, 25); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -17; sc.right = sc.top = 17; sc.near = 20; sc.far = 140; scene.add(sun, sun.target);

  // ---------------------------------------------------------------- the sea
  const seaU = { time: { value: 0 }, fogCol: { value: new THREE.Color(0xbfe9ff) } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1), new THREE.ShaderMaterial({ uniforms: seaU, fog: false,
    vertexShader: "varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; uniform vec3 fogCol; varying vec3 wp;
      float h(vec2 p){ return sin(p.x*0.21+time*0.9)*sin(p.y*0.17-time*0.7) + 0.6*sin((p.x+p.y)*0.37+time*1.4) + 0.35*sin((p.x-p.y)*0.61-time*1.9); }
      void main(){
        float d = length(wp.xz), w = h(wp.xz), w2 = h(wp.xz * 2.3 + 7.0);
        vec3 c = mix(vec3(0.06,0.50,0.88), vec3(0.10,0.58,0.93), step(0.2, w));
        c = mix(c, vec3(0.75,0.93,1.0), (1.0 - smoothstep(0.0, 0.07, abs(w2 - 1.05))) * 0.85);
        float foam = smoothstep(4.2, 2.4, d + 0.5*sin(atan(wp.z,wp.x)*9. + time*2.));
        c = mix(c, vec3(1.0), step(0.5, foam));
        float f = smoothstep(150., 900., length(wp.xz - cameraPosition.xz));
        gl_FragColor = vec4(mix(c, fogCol, f), 1.0);
        #include <colorspace_fragment>
      }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = A.water; scene.add(sea);

  // ---------------------------------------------------------------- the tiles
  const RING_COL = [[0xc6ff3d, 0xf4ffe0], [0xe3d8ff, 0xffffff], [0xffffff, 0xe3d8ff], [0xe3d8ff, 0xffffff], [0xff3df0, 0xff7af5]];
  const sideM = toon(0x3a1d6e), WARN = new THREE.Color(0xff3b30), WARN2 = new THREE.Color(0xffd21f);
  const ringGeo = sim.rings.map(([r0, r1, n]) => tileGeo(r0, r1, (Math.PI * 2) / n, A.tileT));
  const tiles = [];
  { let idx = 0;
    sim.rings.forEach(([r0, r1, n], ri) => { const da = (Math.PI * 2) / n, off = ri % 2 ? da / 2 : 0, rm = (r0 + r1) / 2;
      for (let k = 0; k < n; k++) {
        const am = off + (k + 0.5) * da, base = new THREE.Color(RING_COL[ri][(k + ri) % 2]);
        const topM = toon(base.clone()), m = new THREE.Mesh(ringGeo[ri], [topM, sideM]); m.castShadow = m.receiveShadow = true;
        const o = new THREE.Mesh(ringGeo[ri], outlineMat(0.04));
        const g = new THREE.Group(); g.add(m, o); g.position.set(Math.cos(am) * rm, 0, Math.sin(am) * rm); g.rotation.y = -am; scene.add(g);
        const [warn, fall] = sim.tiles[idx];
        tiles.push({ g, topM, base, am, rm, ri, warn: warn ?? Infinity, fall: fall ?? Infinity, spin: V(((idx * 37) % 7) - 3, 0, ((idx * 53) % 5) - 2).multiplyScalar(0.35) }); idx++;
      } });
  }
  // little light bulbs round the rim, on the outer tiles (they go when their tile goes)
  const bulbG = new THREE.SphereGeometry(0.13, 10, 8), bulbM = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
  tiles.filter((t) => t.ri === sim.rings.length - 1).forEach((t) => { for (const s of [-0.4, 0, 0.4]) { const b = new THREE.Mesh(bulbG, bulbM); const a = s * ((Math.PI * 2) / sim.rings[sim.rings.length - 1][2]) * 0.8;
    b.position.set(Math.cos(a) * (A.R + 0.02) - t.rm, -A.tileT / 2, -Math.sin(a) * (A.R + 0.02)); t.g.add(b); } });

  // ---------------------------------------------------------------- the pillar (now all the way down to the sea) + the Pulsebox cube
  const stripes = (() => { const c = canvas(512, 256), g = c.getContext("2d"); g.fillStyle = "#2a1450"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#c6ff3d"; for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(i * 64, 256); g.lineTo(i * 64 + 32, 256); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 0); g.fill(); } const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3.6); return t; })();
  const hubH = A.hubH - A.water;
  const hub = inked(new THREE.CylinderGeometry(A.hub, A.hub, hubH, 48), toon(0xffffff, { map: stripes }), 0.05); hub.position.y = A.water + hubH / 2; scene.add(hub);
  const cap = inked(new THREE.CylinderGeometry(A.hub + 0.15, A.hub + 0.15, 0.35, 48), toon(0xff3df0), 0.04); cap.position.y = A.hubH + 0.17; scene.add(cap);
  const collar = inked(new THREE.CylinderGeometry(A.hub + 0.12, A.hub + 0.3, 0.5, 48), toon(0xff3df0), 0.04); collar.position.y = -A.tileT - 0.1; scene.add(collar);
  const logoTex = (() => { const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#120a26"; g.fillRect(0, 0, 512, 512);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.strokeStyle = "#c6ff3d"; g.lineWidth = 30; rr(116, 96, 280, 280, 64); g.stroke(); g.fillStyle = "#c6ff3d"; rr(176, 190, 160, 32, 16); g.fill(); rr(176, 258, 160, 32, 16); g.fill();
    g.font = "700 74px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("PULSEBOX", 256, 462); return ctex(c); })();
  const pcube = inked(new RoundedBoxGeometry(1.6, 1.6, 1.6, 5, 0.22), new THREE.MeshToonMaterial({ color: 0xffffff, map: logoTex, gradientMap: GRAD, emissive: 0xffffff, emissiveMap: logoTex, emissiveIntensity: 0.35 }), 0.06);
  pcube.position.y = A.hubH + 0.35 + 0.9; scene.add(pcube);

  // ---------------------------------------------------------------- the sweeper
  const barTex = (() => { const c = canvas(512, 64), g = c.getContext("2d"); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff2a3d"; g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 32, 64); g.lineTo(i * 32 + 64, 0); g.lineTo(i * 32 + 32, 0); g.fill(); } const t = ctex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(1, 6); return t; })();
  const sweeper = new THREE.Group(); sweeper.position.y = A.barY; scene.add(sweeper);
  const pole = inked(new THREE.CylinderGeometry(A.barH + 0.02, A.barH + 0.02, A.barL * 2, 28), toon(0xffffff, { map: barTex }), 0.045); pole.rotation.z = Math.PI / 2; sweeper.add(pole);
  for (const s of [-1, 1]) { const end = inked(new THREE.SphereGeometry(0.46, 22, 14), toon(0xffd21f), 0.04); end.position.x = s * A.barL; sweeper.add(end); }
  const smearTex = (() => { const c = canvas(256, 8), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,.75)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 8); return ctex(c); })();
  const smearM = new THREE.MeshBasicMaterial({ map: smearTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
  for (const s of [0, Math.PI]) { const sm = new THREE.Mesh(smearGeo(A.hub, A.barL + 0.4, 0.55), smearM); sm.rotation.y = s; sweeper.add(sm); }

  // ---------------------------------------------------------------- far away: clouds, islands, a Pulsebox blimp
  const cloudM = toon(0xffffff, { emissive: 0x6080a0, emissiveIntensity: 0.25 });
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Group(), a = rnd() * Math.PI * 2, d = 160 + rnd() * 380, n = 5 + Math.floor(rnd() * 5), sz = 6 + rnd() * 12;
    for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(sz * (0.5 + rnd() * 0.6), 16, 12), cloudM); b.position.set((k - n / 2) * sz * 0.7, rnd() * sz * 0.4, (rnd() - 0.5) * sz); c.add(b); }
    c.position.set(Math.cos(a) * d, 10 + rnd() * 70, Math.sin(a) * d); c.lookAt(0, c.position.y, 0); scene.add(c);
  }
  for (const [x, z, r] of [[-180, -260, 40], [240, -320, 55], [320, 160, 34], [-300, 220, 46]]) {
    const isl = new THREE.Group(); isl.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.2, 2, 40), toon(0xffe3a0)));
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x4fd36a)); hill.scale.y = 0.45; hill.position.y = 0.8; isl.add(hill);
    isl.position.set(x, A.water, z); scene.add(isl);
  }
  const blimp = new THREE.Group(); scene.add(blimp);
  const env = inked(new THREE.SphereGeometry(6, 32, 18), toon(0x2a1450), 0.18); env.scale.set(2.4, 1, 1); blimp.add(env);
  for (const [y, z] of [[3.8, 0], [-3.8, 0], [0, 3.8], [0, -3.8]]) { const fin = inked(new RoundedBoxGeometry(4, y ? 3 : 0.4, z ? 3 : 0.4, 2, 0.15), toon(0xc6ff3d), 0.1); fin.position.set(-13, y * 0.6, z * 0.6); blimp.add(fin); }
  const ban = (() => { const c = canvas(1024, 256), g = c.getContext("2d"); g.fillStyle = "#c6ff3d"; g.fillRect(0, 0, 1024, 256); g.fillStyle = "#120a26"; g.font = "400 120px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PULSEBOX", 512, 138); return ctex(c); })();
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2), toon(0xffffff, { map: ban })); b.position.set(0, 0, s * 6.05); if (s < 0) b.rotation.y = Math.PI; blimp.add(b); }

  // ---------------------------------------------------------------- balls: beach balls, and the MEGA BALL (Pulsebox branded)
  const BEACH = [["#ff2a3d", "#ffffff", "#2a7bff", "#ffd21f", "#ffffff", "#2fd35a"], ["#ff3df0", "#ffffff", "#ffd21f", "#2ad1ff", "#ffffff", "#ff7a1a"], ["#9b5cff", "#ffffff", "#c6ff3d", "#ff2a3d", "#ffffff", "#2ad1ff"]];
  const megaTex = beachTex(["#120a26", "#c6ff3d", "#120a26", "#ff3df0", "#120a26", "#c6ff3d"], (g) => {
    g.font = "400 96px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "#120a26";
    for (const x of [256, 768]) { g.strokeText("PULSEBOX", x, 256); g.fillStyle = "#ffffff"; g.fillText("PULSEBOX", x, 256); } });
  const balls = sim.balls.map((b, k) => {
    const g = inked(new THREE.SphereGeometry(b.rad, 40, 28), toon(0xffffff, { map: b.mega ? megaTex : beachTex(BEACH[k % 3]) }), b.mega ? 0.09 : 0.05);
    g.visible = false; scene.add(g);
    // landing: the first frame it comes down onto the floor (or the water)
    let land = null; const n = b.pose.length / 7;
    for (let j = 1; j < n; j++) { const y0 = b.pose[(j - 1) * 7 + 1], y1 = b.pose[j * 7 + 1], vy = (y1 - y0) * PF; if (y1 < b.rad + 0.15 && vy > -0.5 && y0 > y1 - 0.001) { land = { t: (b.f0 + j) / PF, x: b.pose[j * 7], z: b.pose[j * 7 + 2] }; break; } }
    if (!land) land = { t: b.t0 + Math.sqrt((2 * 15) / G), x: b.pose[0], z: b.pose[2] };
    // a landing target on the floor
    const tc = canvas(256, 256), tg = tc.getContext("2d"); for (const [r, col] of [[120, "#ff2a3d"], [88, "#ffffff"], [56, "#ff2a3d"], [24, "#ffffff"]]) { tg.fillStyle = col; tg.beginPath(); tg.arc(128, 128, r, 0, 7); tg.fill(); }
    const target = new THREE.Mesh(new THREE.CircleGeometry(b.rad * 1.1, 40), new THREE.MeshBasicMaterial({ map: ctex(tc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    target.rotation.x = -Math.PI / 2; target.position.set(land.x, 0.03, land.z); target.visible = false; scene.add(target);
    return { ...b, g, land, target, n };
  });
  const qb = new THREE.Quaternion(), qb2 = new THREE.Quaternion();
  function ballAt(k, st, out = new THREE.Vector3(), q = null) {
    const b = balls[k], f = clamp(st * PF - b.f0, 0, b.n - 1.001), j = Math.floor(f), u = f - j, P = b.pose;
    out.set(lerp(P[j * 7], P[j * 7 + 7], u), lerp(P[j * 7 + 1], P[j * 7 + 8], u), lerp(P[j * 7 + 2], P[j * 7 + 9], u));
    if (q) { qb.set(P[j * 7 + 3], P[j * 7 + 4], P[j * 7 + 5], P[j * 7 + 6]); qb2.set(P[j * 7 + 10], P[j * 7 + 11], P[j * 7 + 12], P[j * 7 + 13]); q.slerpQuaternions(qb, qb2, u); }
    return out;
  }
  const ballEnd = (b) => (b.splash ? b.splash.t : (b.f0 + b.n) / PF);

  // ---------------------------------------------------------------- the cubes
  const cubes = sim.names.map((n) => { const c = makeCube(n); scene.add(c.root); return c; });
  const N = cubes.length;
  const ev = sim.names.map(() => ({ bar: [], bump: [], ball: [], jumps: [], gaps: [], lands: [] }));
  for (const h of sim.hits) {
    const [t, i, j, imp, mat] = h; if (i < 0) continue;
    const push = (e, o) => { if (!e.length || t - e[e.length - 1].t > 0.4) e.push({ t, imp, ...o }); else e[e.length - 1].imp = Math.max(e[e.length - 1].imp, imp); };
    if (mat === "bar" && imp > 1.5) push(ev[i].bar, {});
    if ((mat === "ball" || mat === "mega") && imp > 1.2) push(ev[i].ball, { k: j, mega: mat === "mega" });
    if (mat === "cube" && imp > 2) { push(ev[i].bump, { by: j }); push(ev[j].bump, { by: i }); }
  }
  sim.jumps.forEach(([t, i, gap]) => (gap ? ev[i].gaps : ev[i].jumps).push(t));
  for (let i = 0; i < N; i++) for (let k = 2; k < sim.pose.length; k++) { const y0 = sim.pose[k - 2][i * 7 + 1], y1 = sim.pose[k][i * 7 + 1]; if (y0 > 0.66 && y1 <= 0.66 && y0 - y1 > 0.04 && y1 > 0.3) ev[i].lands.push(k / PF); }
  const outT = sim.out.map((o) => (o ? o.t : Infinity)), splT = sim.splash.map((s) => (s ? s.t : Infinity));
  const winner = sim.names.findIndex((_, i) => !sim.out[i]), endT = Math.max(...outT.filter(isFinite));

  // ---------------------------------------------------------------- splashes: one shared pool for cubes, tiles and balls
  const SPL = [];
  sim.splash.forEach((s, i) => s && SPL.push({ t: s.t, x: s.x, z: s.z, size: 1 }));
  balls.forEach((b) => b.splash && SPL.push({ t: b.splash.t, x: b.splash.x, z: b.splash.z, size: b.mega ? 3 : 1.6 }));
  const tDrop = Math.sqrt((2 * (0 - A.water)) / (G * 0.9));
  tiles.forEach((t) => isFinite(t.fall) && SPL.push({ t: t.fall + tDrop, x: Math.cos(t.am) * t.rm, z: Math.sin(t.am) * t.rm, size: 1.2 }));
  const dropM = toon(0xffffff, { emissive: 0x5ab8ff, emissiveIntensity: 0.4 }), ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const pool = Array.from({ length: 28 }, () => {
    const g = new THREE.Group(); g.visible = false; scene.add(g); const drops = [];
    for (let k = 0; k < 16; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (k % 3) * 0.08, 10, 8), dropM); const a = (k / 16) * Math.PI * 2 + (k % 2) * 0.2; drops.push({ m: d, vx: Math.cos(a) * (2.5 + (k % 4)), vz: Math.sin(a) * (2.5 + (k % 4)), vy: 7 + (k % 5) * 1.6 }); g.add(d); }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 1, 20, 1, true), dropM); g.add(col);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.2, 40), ringM.clone()); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
    return { g, drops, col, ring };
  });
  function splashes(st) {
    let n = 0;
    for (const s of SPL) { const d = st - s.t; if (d < 0 || d > 1.6 || n >= pool.length) continue; const sp = pool[n++], z = s.size;
      sp.g.visible = true; sp.g.position.set(s.x, A.water, s.z); sp.g.scale.setScalar(z);
      sp.drops.forEach((q) => { q.m.position.set(q.vx * d, Math.max(-1, q.vy * d - 0.5 * 22 * d * d), q.vz * d); q.m.scale.setScalar(clamp(1.3 - d * 0.8)); });
      const ck = clamp(d / 0.18), cd = clamp((d - 0.25) / 0.5); sp.col.scale.set(1 + d * 1.2, Math.max(0.01, 3.4 * ck * (1 - cd)), 1 + d * 1.2); sp.col.position.y = sp.col.scale.y / 2; sp.col.visible = cd < 1;
      sp.ring.scale.setScalar(1 + d * 3.2); sp.ring.material.opacity = clamp(1 - d / 1.6) * 0.9; }
    for (; n < pool.length; n++) pool[n].g.visible = false;
  }

  // ---------------------------------------------------------------- driving everything from sim time st
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qa = new THREE.Quaternion();
  function poseAt(i, st, out = new THREE.Vector3(), q = null) {
    if (typeof i === "string") i = sim.names.indexOf(i);
    const f = clamp(st * PF, 0, sim.pose.length - 1.001), j = Math.floor(f), k = f - j, P = sim.pose[j], Q = sim.pose[j + 1], o = i * 7;
    out.set(lerp(P[o], Q[o], k), lerp(P[o + 1], Q[o + 1], k), lerp(P[o + 2], Q[o + 2], k));
    if (q) { q0.set(P[o + 3], P[o + 4], P[o + 5], P[o + 6]); q1.set(Q[o + 3], Q[o + 4], Q[o + 5], Q[o + 6]); q.slerpQuaternions(q0, q1, k); }
    return out;
  }
  function posAt(i, st, out = new THREE.Vector3()) {
    if (typeof i === "string") i = sim.names.indexOf(i);
    if (st > splT[i]) { const s = sim.splash[i], d = st - splT[i], k = 1 - Math.exp(-d * 1.2), r = Math.hypot(s.x, s.z), dir = r > 0.5 ? V(s.x / r, 0, s.z / r) : V(1, 0, 0), push = r < A.R ? 2.5 : 3;
      // under the platform, they paddle out from beneath it
      const tgtR = r < A.R + 1.5 ? A.R + 2.2 + (i % 4) * 0.7 : r + push, rr = lerp(r, tgtR, 1 - Math.exp(-d * 0.9));
      return out.set(dir.x * rr, A.water + 0.25 - 1.6 * Math.exp(-d * 3) * Math.sin(Math.min(d * 5, Math.PI)) + Math.sin(st * 2.4 + i) * 0.12, dir.z * rr); }
    return poseAt(i, st, out);
  }
  function smoothAt(i, st, w = 0.3, n = 9) { const s = new THREE.Vector3(), v = new THREE.Vector3(); for (let j = 0; j < n; j++) s.add(posAt(i, st - (w * j) / (n - 1), v)); return s.multiplyScalar(1 / n); }
  function barAt(st) { const f = clamp(st * PF, 0, sim.bar.length - 1.001), j = Math.floor(f); return lerp(sim.bar[j], sim.bar[j + 1], f - j); }
  const omegaAt = (st) => (barAt(st + 0.05) - barAt(st - 0.05)) / 0.1;
  const recent = (list, st, w) => { for (let k = list.length - 1; k >= 0; k--) { const t = list[k].t ?? list[k]; if (t <= st) return st - t < w ? st - t : null; } return null; };
  const alive = (st) => sim.names.map((n, i) => i).filter((i) => !(outT[i] <= st));
  const tileIdx = (x, z) => { const r = Math.hypot(x, z); const ri = sim.rings.findIndex(([r0, r1]) => r >= r0 && r < r1); if (ri < 0) return -1;
    const n = sim.rings[ri][2], da = (Math.PI * 2) / n, off = ri % 2 ? da / 2 : 0; let a = Math.atan2(z, x) - off; a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let s = 0; for (let k = 0; k < ri; k++) s += sim.rings[k][2]; return s + Math.min(n - 1, Math.floor(a / da)); };
  const tilesLeft = (st) => tiles.filter((t) => !(t.fall <= st)).length;
  let shake = 0;

  const p = new THREE.Vector3(), pv = new THREE.Vector3(), bp = new THREE.Vector3(), bq = new THREE.Quaternion(), eu = new THREE.Euler();
  function play(st, t = st) {
    const th = barAt(st), w = omegaAt(st);
    sweeper.rotation.y = -th; pcube.rotation.y = -th * 0.25 + 0.6; smearM.opacity = clamp((w - 0.9) / 2.2) * 0.35;
    seaU.time.value = t;
    blimp.position.set(Math.cos(t * 0.03 + 2.2) * 95, 34, Math.sin(t * 0.03 + 2.2) * 95 - 20); blimp.rotation.y = -(t * 0.03 + 2.2) - Math.PI / 2 + Math.PI;
    // tiles: flash and shake while warned, then fall and tumble
    for (const T of tiles) {
      if (st >= T.fall) { const d = st - T.fall; T.g.visible = d < tDrop + 0.6; if (!T.g.visible) continue;
        T.g.position.set(Math.cos(T.am) * T.rm, -0.5 * G * 0.9 * d * d, Math.sin(T.am) * T.rm); T.g.rotation.set(T.spin.x * d * d * 3, -T.am, T.spin.z * d * d * 3); T.topM.color.copy(WARN); continue; }
      T.g.visible = true;
      if (st >= T.warn) { const d = st - T.warn, hz = 3 + d * 7, on = Math.sin(d * hz * Math.PI * 2) > 0;
        T.topM.color.copy(on ? WARN : T.base).lerp(WARN2, on ? 0 : 0.15 * d);
        const sh = 0.03 + d * 0.05; T.g.position.set(Math.cos(T.am) * T.rm + Math.sin(st * 61 + T.am * 9) * sh, Math.sin(st * 47) * sh * 0.5 - d * 0.05, Math.sin(T.am) * T.rm + Math.cos(st * 53 + T.am * 7) * sh); T.g.rotation.set(0, -T.am, 0); }
      else { T.topM.color.copy(T.base); T.g.position.set(Math.cos(T.am) * T.rm, 0, Math.sin(T.am) * T.rm); T.g.rotation.set(0, -T.am, 0); }
    }
    // balls
    shake = 0;
    for (const b of balls) {
      const end = ballEnd(b), on = st >= b.t0 && st < end + 0.4;
      b.g.visible = on; b.target.visible = st >= b.t0 && st < b.land.t + 0.1;
      if (b.target.visible) { const k = clamp((st - b.t0) / 0.3), pulse = 1 + Math.sin(st * 18) * 0.06; b.target.scale.setScalar(k * pulse); b.target.material.opacity = 0.85; }
      if (!on) continue;
      ballAt(b.k ?? balls.indexOf(b), st, bp, bq); b.g.position.copy(bp); b.g.quaternion.copy(bq);
      const dl = st - b.land.t; if (dl > 0 && dl < 0.35) { const s = 1 - 0.22 * Math.exp(-dl / 0.06) * Math.cos(dl * 26); b.g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); if (b.mega) shake = Math.max(shake, (1 - dl / 0.35) * 0.6); }
      else b.g.scale.setScalar(1);
    }
    for (let i = 0; i < N; i++) {
      const c = cubes[i];
      if (st > splT[i] + 0.15) {
        posAt(i, st, p); c.root.position.copy(p); c.root.scale.set(1, 1, 1);
        const d = st - splT[i]; c.body.quaternion.setFromEuler(eu.set(Math.sin(st * 1.9 + i) * 0.12, d * 0.3 + i, Math.cos(st * 1.6 + i) * 0.12));
        c.swim.visible = true; const k = clamp((d - 0.15) / 0.35); c.swim.scale.setScalar(k < 1 ? 1.25 - 0.25 * Math.cos(k * 9) * (1 - k) : 1); c.swim.position.y = -0.25;
      } else {
        c.swim.visible = false;
        poseAt(i, st, p, qa); c.body.quaternion.copy(qa);
        const vy = (poseAt(i, st + 1 / PF, pv).y - poseAt(i, st - 1 / PF, pv).y) * PF / 2;
        let s = 1; const air = p.y > 0.72;
        if (air) s = 1 + clamp(Math.abs(vy) / 12) * 0.14;
        const ld = recent(ev[i].lands, st, 0.4); if (ld !== null) s *= 1 - 0.24 * Math.exp(-ld / 0.07) * Math.cos(ld * 22);
        const nj = [...ev[i].jumps, ...ev[i].gaps].filter((x) => x > st).sort((a, b) => a - b)[0]; if (nj !== undefined && nj - st < 0.1) s *= 1 - 0.18 * (1 - (nj - st) / 0.1);
        c.root.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); c.root.position.set(p.x, p.y - (air ? 0 : 0.6 * (1 - s)), p.z);
      }
      // the face
      const f = { t: st, mood: "idle", blink: (st * 0.9 + i * 0.37) % 3.1 < 0.12, lookX: Math.sin(st * 0.7 + i * 2) * 0.6, lookY: 0 };
      const r = Math.hypot(p.x, p.z), phi = Math.atan2(p.z, p.x), hw = 0.6 / Math.max(r, 1);
      const dF = (((phi - th - hw) % Math.PI) + Math.PI) % Math.PI, tF = w > 0.05 ? dF / w : 99;
      const ti = tileIdx(p.x, p.z), onWarn = ti >= 0 && st >= tiles[ti].warn && st < tiles[ti].fall + 0.3;
      let ballNear = false; for (const b of balls) if (st >= b.t0 && st < ballEnd(b)) { ballAt(balls.indexOf(b), st, bp); if (Math.hypot(bp.x - p.x, bp.z - p.z) < b.rad + 2 && bp.y < 9) ballNear = true; }
      if (st >= outT[i] || r > A.R + 0.15 || (p.y < -0.3 && st < splT[i])) f.mood = st > splT[i] + 0.15 ? "float" : "out";
      else if (recent(ev[i].bar, st, 0.55) !== null || recent(ev[i].bump, st, 0.45) !== null || recent(ev[i].ball, st, 0.55) !== null) f.mood = "hit";
      else if (i === winner && st > endT + 0.4) f.mood = "win";
      else if (p.y > 0.8) f.mood = "jump";
      else if (tF < 0.45 || onWarn || ballNear) { f.mood = "scared"; f.lookX = tF < 0.45 ? -0.9 : 0.8 * Math.sin(st * 9 + i); }
      if (window.thumbFace && window.thumbFace[c.name]) f.mood = window.thumbFace[c.name];
      const key = `${f.mood}${f.blink}${Math.round(f.lookX * 8)}${f.mood === "scared" ? Math.round(st * 70) % 6 : ""}`;
      if (key !== c.last) { drawFace(c.g, f, c.L); c.tex.needsUpdate = true; c.last = key; }
      if (c.hat.spin) c.hat.spin.rotation.y = st * (c.name === "Sky Ace" ? 22 : 2.2);
      if (c.hat.wings) c.hat.wings.forEach((wg, k) => (wg.rotation.z = (k ? 1 : -1) * (0.4 + (p.y > 0.8 || f.mood === "scared" ? Math.abs(Math.sin(st * 30)) * 0.9 : 0))));
    }
    splashes(st);
  }
  function shadowAt(c, size = 17) { sun.target.position.copy(c); sun.position.copy(c).add(V(30, 60, 25)); const s = sun.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.updateProjectionMatrix(); sun.target.updateMatrixWorld(); }
  play(0);
  return { scene, camera, sim, A, cubes, ev, outT, splT, winner, endT, play, posAt, poseAt, smoothAt, barAt, omegaAt, alive, shadowAt, LOOK, sweeper, pcube, blimp, sun,
    tiles, balls, ballAt, ballEnd, tilesLeft, tileIdx, shakeNow: () => shake,
    bloom: { strength: 0.18, radius: 0.35, threshold: 0.95 }, exposure: 1.0 };
}
