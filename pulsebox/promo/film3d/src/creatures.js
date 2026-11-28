// The thing that hunts Jay through One Life (a pale, long-limbed crawler) and Rooftop Rush's security drone.
import * as THREE from "three";
import { radialGlow } from "./textures.js";

const cap = (r, len, mat, seg = 10) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, seg), mat);

// The crawler runs on all fours along -z (its head points -z). crawl(t, { phase, jaw, rear }) animates it.
export function makeCrawler() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = new THREE.MeshStandardMaterial({ color: 0xcfc4b8, roughness: 0.62, metalness: 0.02 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0a0404, roughness: 0.4 });
  // torso: long and thin, a ridge of spine
  const torso = cap(0.2, 0.95, skin, 14); torso.rotation.x = Math.PI / 2; torso.scale.set(1, 1, 0.8); body.add(torso);
  for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skin); v.position.set(0, 0.17, -0.5 + i * 0.12); body.add(v); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const rib = cap(0.018, 0.16, skin, 6); rib.position.set(0.16 * s, 0.02, -0.35 + i * 0.1); rib.rotation.z = 1.2 * s; body.add(rib); }
  // neck and head (no nose; black eyes with pinprick lights; a mouth that opens too wide)
  const neck = new THREE.Group(); neck.position.set(0, 0.08, -0.62); body.add(neck);
  const neckM = cap(0.07, 0.25, skin); neckM.rotation.x = Math.PI / 2 - 0.5; neckM.position.set(0, 0.05, -0.12); neck.add(neckM);
  const head = new THREE.Group(); head.position.set(0, 0.12, -0.32); neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), skin); skull.scale.set(0.85, 1.05, 1.25); head.add(skull);
  const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), dark); e.position.set(0.075 * s, 0.05, -0.2); e.scale.set(1, 1.4, 0.6); head.add(e);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.075 * s, 0.05, -0.235); head.add(glint); return glint; });
  const jawPivot = new THREE.Group(); jawPivot.position.set(0, -0.06, -0.08); head.add(jawPivot);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skin); jaw.scale.set(0.9, 0.6, 1.3); jaw.position.z = -0.06; jawPivot.add(jaw);
  const maw = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), dark); maw.rotation.x = Math.PI / 2 + 0.2; maw.position.set(0, -0.02, -0.12); maw.scale.set(1, 1.5, 1); jawPivot.add(maw);
  for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275; const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.06, 5), new THREE.MeshStandardMaterial({ color: 0xeee6d0, roughness: 0.3 }));
    tooth.position.set(Math.sin(a) * 0.12, -0.03, -0.08 - Math.cos(a) * 0.14); tooth.rotation.x = Math.PI; head.add(tooth); }
  // four long limbs: shoulder/hip -> elbow/knee -> hand/foot
  const limbs = [[-1, -0.42, 0.62], [1, -0.42, 0.62], [-1, 0.42, 0.55], [1, 0.42, 0.55]].map(([s, z, len]) => {
    const top = new THREE.Group(); top.position.set(0.17 * s, 0, z); body.add(top);
    const upper = cap(0.045, len, skin); upper.position.y = -len / 2; top.add(upper);
    const knee = new THREE.Group(); knee.position.y = -len; top.add(knee);
    const lower = cap(0.035, len * 0.95, skin); lower.position.y = -len * 0.48; knee.add(lower);
    const hand = new THREE.Group(); hand.position.y = -len * 0.95; knee.add(hand);
    for (let f = 0; f < 3; f++) { const finger = cap(0.012, 0.13, skin, 5); finger.position.set((f - 1) * 0.03, -0.03, -0.06); finger.rotation.x = 1.2; hand.add(finger); }
    return { top, knee, s, front: z < 0 };
  });
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  const set = {
    root, head, neck, jawPivot, eyes,
    // phase drives the gait; rear lifts the front half up (rearing), jaw opens the mouth
    crawl(t, { phase = t * 9, jaw = 0.15, rear = 0, lookUp = 0 } = {}) {
      body.position.y = 0.62 + Math.abs(Math.sin(phase)) * 0.05 + rear * 0.35; body.rotation.x = -rear * 0.7 + Math.sin(phase * 2) * 0.03;
      limbs.forEach((l, i) => {
        const q = Math.sin(phase + ((i === 0 || i === 3) ? 0 : Math.PI));
        if (l.front) { l.top.rotation.x = -0.35 + q * 0.75 - rear * 1.2; l.knee.rotation.x = 0.9 + Math.max(0, -q) * 0.7; l.top.rotation.z = 0.35 * l.s; }
        else { l.top.rotation.x = 0.4 + q * 0.7; l.knee.rotation.x = -1.2 - Math.max(0, q) * 0.6; l.top.rotation.z = 0.4 * l.s; }
      });
      neck.rotation.x = 0.3 - lookUp * 0.6 + Math.sin(phase * 2) * 0.05; head.rotation.z = Math.sin(t * 2.3) * 0.15;
      jawPivot.rotation.x = jaw * 0.9;
    },
  };
  set.crawl(0);
  return set;
}

// Rooftop Rush's drone: a quadcopter with spinning rotors, a red eye and a searchlight
export function makeDrone() {
  const root = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.35, metalness: 0.7 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.16, 8), shell); root.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), shell); dome.position.y = 0.08; root.add(dome);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff2a3a })); eye.position.set(0, -0.08, -0.26); root.add(eye);
  const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow(), color: 0xff2a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); eyeGlow.scale.setScalar(0.5); eye.add(eyeGlow);
  const rotors = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.5), shell);
    arm.position.set(Math.sin(a) * 0.32, 0.02, Math.cos(a) * 0.32); arm.rotation.y = a; root.add(arm);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: 0x8890a0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    blur.rotation.x = -Math.PI / 2; blur.position.set(Math.sin(a) * 0.55, 0.07, Math.cos(a) * 0.55); root.add(blur); rotors.push(blur);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: i < 2 ? 0x3dff7a : 0xff3d3d })); nav.position.set(Math.sin(a) * 0.55, 0.0, Math.cos(a) * 0.55); root.add(nav);
  }
  // the searchlight: a real spotlight and a soft visible beam
  const light = new THREE.SpotLight(0xdde8ff, 140, 30, 0.32, 0.5, 1.2); light.position.set(0, -0.1, -0.1); root.add(light, light.target); light.target.position.set(0, -8, -4);
  const bc = document.createElement("canvas"); bc.width = 4; bc.height = 256; { const g = bc.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(220,232,255,0)"); gr.addColorStop(1, "rgba(220,232,255,.05)"); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.3, 9, 32, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  root.add(beam);
  const aimBeam = () => { const d = light.target.position.clone().sub(light.position); const len = d.length(); beam.scale.set(1, len / 9, 1); beam.position.copy(light.position).addScaledVector(d, 0.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); };
  aimBeam();
  return {
    root, light, beam,
    update(t, target = null) {   // target: a world point to light up
      rotors.forEach((r, i) => (r.rotation.z = t * 40 + i)); root.rotation.z = Math.sin(t * 1.7) * 0.06; root.rotation.x = Math.sin(t * 1.3) * 0.05;
      eye.material.color.setRGB(1, 0.16 + (Math.sin(t * 6) > 0 ? 0.1 : 0), 0.2);
      if (target) { root.updateMatrixWorld(); light.target.position.copy(root.worldToLocal(target.clone())); }
      aimBeam();
    },
  };
}

// The Endless Halls' Watcher as a tall, pale man: a smooth grey-white mannequin with ball joints, arms that hang
// past its knees, long fingers, and a small featureless head with two dark hollows. It faces +z. pose(p) sets it.
export function makePaleMan() {
  const root = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xe4e0d8, roughness: 0.62, metalness: 0.0, sheen: 0.5, sheenColor: new THREE.Color(0xfff4ea), emissive: 0x14130f });   // pale even in the dark
  const joint = new THREE.MeshPhysicalMaterial({ color: 0xd8d3ca, roughness: 0.6, emissive: 0x100f0c });
  const hollow = new THREE.MeshBasicMaterial({ color: 0x050403 });
  const seg = (r, len, m = skin) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m);
  const ball = (r, m = joint) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
  const J = {};
  const add = (parent, name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
  const hips = add(root, "hips", 0, 1.32, 0);
  const pelvis = seg(0.13, 0.08); pelvis.scale.set(1.25, 1, 0.75); hips.add(pelvis);
  const spine = add(hips, "spine", 0, 0.08, 0);
  const torso = seg(0.135, 0.62); torso.position.y = 0.4; torso.scale.set(1.12, 1, 0.6); spine.add(torso);
  const chest = seg(0.15, 0.16); chest.position.y = 0.62; chest.scale.set(1.2, 1, 0.62); spine.add(chest);
  const neck = add(spine, "neck", 0, 0.84, 0.02);
  const nm = seg(0.058, 0.12); nm.position.y = 0.08; neck.add(nm);
  const head = add(neck, "head", 0, 0.27, 0.03);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), skin); skull.scale.set(0.88, 1.42, 1.0); head.add(skull);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), hollow); e.position.set(0.047 * s, 0.03, 0.112); e.scale.set(1.05, 1.7, 0.55); head.add(e); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), hollow); mouth.position.set(0, -0.1, 0.112); mouth.scale.set(1.0, 2.4, 0.5); head.add(mouth); J.mouth = mouth;
  for (const s of [-1, 1]) {
    const sh = add(spine, "shoulder" + s, 0.215 * s, 0.7, 0); sh.add(ball(0.06));
    const up = seg(0.046, 0.5); up.position.y = -0.3; sh.add(up);
    const el = add(sh, "elbow" + s, 0, -0.6, 0); el.add(ball(0.046));
    const fo = seg(0.04, 0.5); fo.position.y = -0.3; el.add(fo);
    const wr = add(el, "wrist" + s, 0, -0.6, 0); wr.add(ball(0.034));
    const palm = seg(0.035, 0.08); palm.position.y = -0.08; palm.scale.set(1, 1, 0.5); wr.add(palm);
    for (let f = 0; f < 4; f++) { const fi = seg(0.011, 0.19); fi.position.set((f - 1.5) * 0.019, -0.25, 0.005); fi.rotation.x = 0.12; wr.add(fi); }
    const hp = add(hips, "hip" + s, 0.1 * s, -0.06, 0); hp.add(ball(0.065));
    const th = seg(0.066, 0.5); th.position.y = -0.33; hp.add(th);
    const kn = add(hp, "knee" + s, 0, -0.64, 0); kn.add(ball(0.055));
    const sn = seg(0.054, 0.5); sn.position.y = -0.31; kn.add(sn);
    const ft = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 4, 10), skin); ft.rotation.x = Math.PI / 2; ft.position.set(0, -0.62, 0.07); ft.scale.set(1, 1, 0.6); kn.add(ft);
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const set = {
    root, J, skin,
    // tilt/turn the head, reach (0..1) the right arm forward, hunch, a frozen "mannequin" pose
    pose({ tilt = 0.18, turn = 0, reach = 0, hunch = 0.12, arms = 0 } = {}) {
      J.spine.rotation.x = hunch; J.neck.rotation.x = 0.15 + hunch * 0.5; J.head.rotation.set(0.05, turn, tilt);
      for (const s of [-1, 1]) { J["shoulder" + s].rotation.set(0, 0, 0.06 * s + arms * 0.1 * s); J["elbow" + s].rotation.set(-0.08, 0, 0); J["wrist" + s].rotation.set(0.1, 0, 0); }
      J.shoulder1.rotation.x = -reach * 1.25; J.elbow1.rotation.x = -0.08 - reach * 0.25;
      for (const s of [-1, 1]) { J["hip" + s].rotation.set(0, 0, 0.03 * s); J["knee" + s].rotation.set(0.02, 0, 0); }
    },
  };
  set.pose();
  return set;
}

// The Hollow (Still Here): two and a half metres of grey skin and bone. A long skull with deep sockets, eyes that throw
// the light back (eyeshine) and a mouth that hangs open. Arms down to its knees, long fingers. pose({ lean, tilt,
// reach, crane, mouth, shine }); shine (0..1) is how much the eyes catch the light.
export function makeHollow() {
  const root = new THREE.Group(), J = {};
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a9286, roughness: 0.88, vertexColors: true });
  const limb = new THREE.MeshStandardMaterial({ color: 0x7c766c, roughness: 0.92 });
  const black = new THREE.MeshBasicMaterial({ color: 0x030202 });
  const add = (parent, name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
  const bone = (r, len, m = limb) => { const c = cap(r, len, m, 8); c.position.y = -len / 2 - r; return c; };
  const hips = add(root, "hips", 0, 1.5, 0);
  const pel = cap(0.13, 0.06, limb); pel.scale.set(1.1, 1, 0.7); hips.add(pel);
  const spine = add(hips, "spine", 0, 0.05, 0);
  const torso = cap(0.12, 0.62, limb); torso.position.y = 0.4; torso.scale.set(1.05, 1, 0.55); spine.add(torso);
  for (let i = 0; i < 5; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 5, 18, Math.PI), limb); rib.position.set(0, 0.48 + i * 0.06, 0.004); rib.rotation.set(Math.PI / 2, 0, 0); rib.scale.set(1.05, 0.62, 1); spine.add(rib); }   // ribs under the skin
  { // a filthy hospital gown, ragged at the hem
    const gg = new THREE.CylinderGeometry(0.17, 0.31, 1.15, 32, 12, true), gp = gg.attributes.position, gc = new Float32Array(gp.count * 3);
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 7 + y * 5) * 0.06 + Math.sin(a * 13 - y * 9) * 0.04;
      const yy = y < -0.45 ? y - Math.abs(Math.sin(a * 9 + 1)) * 0.16 - Math.abs(Math.sin(a * 23)) * 0.06 : y; gp.setXYZ(i, x * k, yy, z * k * 0.78);
      const st = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(a * 3 + y * 4)) * (0.6 + 0.4 * Math.sin(a * 11 - y * 7)) - (y < -0.3 ? 0.25 : 0); gc.set([st, st * 0.95, st * 0.85], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(gc, 3)); gg.computeVertexNormals();
    const gown = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: 0x8a857a, roughness: 1, side: THREE.DoubleSide, vertexColors: true })); gown.position.y = 0.2; spine.add(gown); }
  const neck = add(spine, "neck", 0, 0.86, 0.03); const nk = cap(0.045, 0.2, limb); nk.position.y = 0.12; neck.add(nk);
  const head = add(neck, "head", 0, 0.34, 0.02);
  // the skull: a sphere pushed in at the sockets, the nose, the cheeks and a long hanging mouth; darker where it's deep
  const g = new THREE.SphereGeometry(0.15, 72, 56), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  const dent = (q, c, s) => Math.exp(-((q.x - c[0]) ** 2 / s[0] + (q.y - c[1]) ** 2 / s[1] + (q.z - c[2]) ** 2 / (s[2] || 0.2)));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(0.15); const front = Math.max(0, v.z);
    let d = 0.3 * dent(v, [0.37, 0.16, 0.9], [0.03, 0.04]) + 0.3 * dent(v, [-0.37, 0.16, 0.9], [0.03, 0.04])   // sockets
      + 0.2 * dent(v, [0, -0.06, 0.98], [0.006, 0.014]) + 0.5 * dent(v, [0, -0.5, 0.85], [0.022, 0.07])        // nose, mouth
      + 0.12 * dent(v, [0.6, -0.28, 0.75], [0.03, 0.05]) + 0.12 * dent(v, [-0.6, -0.28, 0.75], [0.03, 0.05]);   // cheeks
    d *= front > 0.2 ? 1 : front / 0.2;
    const narrow = v.y < -0.2 ? 1 - 0.3 * (-v.y - 0.2) : 1;
    const bump = 1 + 0.012 * Math.sin(v.x * 31 + v.y * 17) * Math.sin(v.y * 23 - v.z * 29) + 0.006 * Math.sin(v.x * 71 + v.z * 53);   // lumpy, wrinkled
    p.setXYZ(i, v.x * 0.15 * (1 - d) * narrow * 0.86 * bump, v.y * 0.15 * (1 - d * 0.4) * 1.5 * bump, v.z * 0.15 * (1 - d) * narrow * bump);
    const vein = Math.abs(Math.sin(v.x * 19 + Math.sin(v.y * 9) * 2)) < 0.06 ? 0.75 : 1, blot = 0.82 + 0.18 * Math.sin(v.x * 7 + v.y * 5) * Math.sin(v.z * 6 - v.y * 4);
    const c = Math.max(0.04, 1 - d * 3.2) * vein * blot; col.set([c, c * 0.95, c * 0.9], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const skull = new THREE.Mesh(g, skin); head.add(skull);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), black); mouth.position.set(0, -0.075, 0.105); mouth.scale.set(0.9, 2.6, 0.6); head.add(mouth); J.mouth = mouth;
  const tooth = new THREE.MeshStandardMaterial({ color: 0xcfc6a8, roughness: 0.5 });
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.6, up = i % 2 === 0; const t = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.03, 5), tooth); t.position.set(Math.sin(a) * 0.026, up ? -0.025 : -0.13, 0.112); t.rotation.z = up ? Math.PI : 0; head.add(t); }
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); e.position.set(0.048 * s, 0.022, 0.09); head.add(e);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("255,250,225"), color: 0xfff2d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.scale.setScalar(0.055); glow.position.copy(e.position).add(new THREE.Vector3(0, 0, 0.01)); head.add(glow); eyes.push(e, glow); }
  for (const s of [-1, 1]) {
    const sh = add(spine, "shoulder" + s, 0.2 * s, 0.76, 0); sh.add(cap(0.05, 0.02, limb));
    sh.add(bone(0.036, 0.62)); const el = add(sh, "elbow" + s, 0, -0.72, 0); el.add(bone(0.03, 0.6));
    const wr = add(el, "wrist" + s, 0, -0.68, 0); const palm = cap(0.03, 0.06, limb); palm.position.y = -0.06; palm.scale.set(1, 1, 0.5); wr.add(palm);
    for (let f = 0; f < 4; f++) { const fg = add(wr, `f${s}${f}`, (f - 1.5) * 0.017, -0.11, 0); fg.add(bone(0.008, 0.15)); const f2 = add(fg, `g${s}${f}`, 0, -0.17, 0); f2.add(bone(0.007, 0.12)); }
    const hp = add(hips, "hip" + s, 0.09 * s, -0.05, 0); hp.add(bone(0.05, 0.62)); const kn = add(hp, "knee" + s, 0, -0.72, 0); kn.add(bone(0.04, 0.62));
    const ft = cap(0.035, 0.16, limb); ft.rotation.x = Math.PI / 2; ft.position.set(0, -0.74, 0.07); ft.scale.set(1, 1, 0.6); kn.add(ft);
  }
  root.traverse((o) => { if (o.isMesh && o.material !== black) { o.castShadow = true; o.receiveShadow = true; } });
  const set = {
    root, J, eyes,
    pose({ lean = 0.15, tilt = 0.25, turn = 0, reach = 0, crane = 0, mouth = 1, shine = 0.6, t = 0 } = {}) {
      J.spine.rotation.set(lean, 0, 0); J.neck.rotation.set(0.25 + crane, 0, 0); J.head.rotation.set(-0.1 - crane * 0.6, turn, tilt);
      for (const s of [-1, 1]) { J["shoulder" + s].rotation.set(-reach * 1.35, 0, 0.05 * s); J["elbow" + s].rotation.set(-0.1 - reach * 0.2, 0, 0); J["wrist" + s].rotation.set(0.15, 0, 0);
        for (let f = 0; f < 4; f++) { J[`f${s}${f}`].rotation.set(0.2 + Math.sin(t * 3 + f) * 0.06, 0, (f - 1.5) * 0.05); J[`g${s}${f}`].rotation.set(0.35, 0, 0); }
        J["hip" + s].rotation.set(-lean * 0.3, 0, 0.02 * s); J["knee" + s].rotation.set(0.12, 0, 0); }
      J.mouth.scale.set(0.9, 1.2 + mouth * 1.6, 0.6);
      eyes.forEach((e, i) => { e.material.opacity = i % 2 ? shine * 0.9 : 0.25 + shine * 0.75; e.visible = shine > 0.01; });
    },
  };
  set.pose();
  return set;
}

// A porcelain doll from the old pediatric ward: white face, painted black eyes, a faded dress. It sits.
export function makeDoll() {
  const root = new THREE.Group();
  const china = new THREE.MeshStandardMaterial({ color: 0xece4da, roughness: 0.35 }), dress = new THREE.MeshStandardMaterial({ color: 0x7a5a6a, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 16), dress); body.position.y = 0.16; root.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), china); head.position.y = 0.36; root.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.8 })); hair.position.y = 0.37; hair.rotation.x = -0.3; root.add(hair);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), new THREE.MeshBasicMaterial({ color: 0x050303 })); e.position.set(0.03 * s, 0.37, 0.075); e.scale.set(1, 1.3, 0.5); root.add(e);
    const arm = cap(0.018, 0.12, china); arm.position.set(0.12 * s, 0.2, 0.02); arm.rotation.z = 0.35 * s; root.add(arm);
    const leg = cap(0.022, 0.12, china); leg.position.set(0.05 * s, 0.03, 0.1); leg.rotation.x = Math.PI / 2; root.add(leg); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5a0a0a })); mouth.position.set(0, 0.325, 0.08); mouth.scale.set(1.4, 0.6, 0.5); root.add(mouth);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, head };
}

// The ghost in Dead Air: a thin woman in a long dirty gown, barefoot, grey-white skin, and long black hair that hangs
// over her face (always toward the floor, even when she crawls along the ceiling). Under it: dead white eyes with tiny
// pupils and a mouth that opens too far. pose(name, { t, phase, veil (1 = hair over the face), mouth, tilt, turn, reach }).
export function makeGhost() {
  const root = new THREE.Group(), J = {};
  const skin = new THREE.MeshStandardMaterial({ color: 0x8a8e90, roughness: 0.7, vertexColors: true });
  const limbM = new THREE.MeshStandardMaterial({ color: 0x80868a, roughness: 0.8 });
  const gownM = new THREE.MeshStandardMaterial({ color: 0xbdb8aa, roughness: 1, side: THREE.DoubleSide, vertexColors: true });
  const hairM = new THREE.MeshStandardMaterial({ color: 0x060505, roughness: 0.55, side: THREE.DoubleSide });
  const black = new THREE.MeshBasicMaterial({ color: 0x050303 });
  const add = (parent, name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
  const bone = (r, len, m = limbM) => { const c = cap(r, len, m, 8); c.position.y = -len / 2 - r; return c; };
  const hips = add(root, "hips", 0, 0.98, 0); const pel = cap(0.1, 0.05, limbM); pel.scale.set(1.1, 1, 0.7); hips.add(pel);
  const spine = add(hips, "spine", 0, 0.04, 0); const torso = cap(0.09, 0.42, limbM); torso.position.y = 0.28; torso.scale.set(1, 1, 0.6); spine.add(torso);
  { // the gown: shoulders to ankles, ragged hem, stained low down
    const gg = new THREE.CylinderGeometry(0.13, 0.27, 1.3, 32, 14, true), gp = gg.attributes.position, gc = new Float32Array(gp.count * 3);
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 6 + y * 4) * 0.05 + Math.sin(a * 11 - y * 7) * 0.03;
      const yy = y < -0.55 ? y - Math.abs(Math.sin(a * 7 + 2)) * 0.12 - Math.abs(Math.sin(a * 19)) * 0.05 : y; gp.setXYZ(i, x * k, yy, z * k * 0.8);
      const st = (0.8 + 0.2 * Math.sin(a * 5 + y * 3)) * (y < -0.2 ? 0.6 + 0.4 * (y + 0.65) : 1); gc.set([st, st * 0.96, st * 0.88], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(gc, 3)); gg.computeVertexNormals();
    const gown = new THREE.Mesh(gg, gownM); gown.position.y = -0.1; spine.add(gown); J.gown = gown; }
  const neck = add(spine, "neck", 0, 0.6, 0.02); const nk = cap(0.035, 0.1, limbM); nk.position.y = 0.07; neck.add(nk);
  const head = add(neck, "head", 0, 0.2, 0.01);
  { // the face: a human skull shape, sunken eyes, a mouth that can open too wide
    const g = new THREE.SphereGeometry(0.1, 64, 48), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    const dent = (q, c, s) => Math.exp(-((q.x - c[0]) ** 2 / s[0] + (q.y - c[1]) ** 2 / s[1] + (q.z - c[2]) ** 2 / 0.2));
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).divideScalar(0.1); const front = Math.max(0, v.z);
      let d = (0.17 * dent(v, [0.38, 0.12, 0.9], [0.035, 0.03]) + 0.17 * dent(v, [-0.38, 0.12, 0.9], [0.035, 0.03]) + 0.14 * dent(v, [0.55, -0.3, 0.75], [0.04, 0.07]) + 0.14 * dent(v, [-0.55, -0.3, 0.75], [0.04, 0.07])) * Math.min(1, front / 0.3);
      const nose = 0.1 * Math.exp(-((v.x) ** 2 / 0.006 + (v.y + 0.05) ** 2 / 0.03)) * front;
      const narrow = v.y < -0.1 ? 1 - 0.28 * (-v.y - 0.1) : 1;
      p.setXYZ(i, v.x * 0.1 * (1 - d) * narrow * 0.8, v.y * 0.1 * 1.34, (v.z * (1 - d) + nose) * 0.1 * narrow);
      const vein = Math.abs(Math.sin(v.x * 21 + Math.sin(v.y * 13) * 2.2) * Math.sin(v.y * 17 + Math.sin(v.z * 11) * 2)) < 0.07 ? 0.55 : 1, rot = 0.85 + 0.15 * Math.sin(v.x * 9 + v.y * 7);
      const c = Math.max(0.22, 1 - d * 3.8) * (0.9 + 0.1 * Math.sin(v.x * 23) * Math.sin(v.y * 19)) * rot; col.set([c * 0.93 * (vein < 1 ? 0.8 : 1), c * 0.95 * vein, c * (vein < 1 ? 0.95 : 1)], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); head.add(new THREE.Mesh(g, skin)); }
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 16, 12), new THREE.MeshStandardMaterial({ color: 0x060404, roughness: 0.05, metalness: 0.2 })); e.position.set(0.032 * s, 0.016, 0.07); e.scale.set(1, 0.8, 1); head.add(e);   // black, wet
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0032, 6, 18), new THREE.MeshStandardMaterial({ color: 0x5a0808, roughness: 0.4 })); rim.position.set(0.032 * s, 0.016, 0.075); rim.scale.y = 0.8; head.add(rim);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8d4cc })); pu.position.set(0.032 * s + 0.003, 0.02, 0.083); head.add(pu); eyes.push(e, pu); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), black); mouth.position.set(0, -0.07, 0.07); mouth.scale.set(1.1, 0.4, 0.5); head.add(mouth); J.mouth = mouth;
  const gum = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 8, 28), new THREE.MeshStandardMaterial({ color: 0x3a0606, roughness: 0.5 })); gum.position.set(0, -0.07, 0.078); head.add(gum);
  const toothM = new THREE.MeshStandardMaterial({ color: 0xbfb08a, roughness: 0.45 }), teeth = [];
  for (let i = 0; i < 16; i++) { const up = i < 8, k = (i % 8) / 7, tt = new THREE.Mesh(new THREE.ConeGeometry(0.0042 + (i * 7 % 3) * 0.001, 0.016 + (i * 5 % 4) * 0.004, 4), toothM); tt.userData = { up, k, lean: ((i * 13) % 5 - 2) * 0.12 }; head.add(tt); teeth.push(tt); }
  // the hair: strands from the crown; each hangs toward the floor whatever way the head is turned
  const hair = new THREE.Group(); head.add(hair); const strands = [];
  for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2, front = Math.cos(a) > 0.35, len = front ? 0.55 + (i % 5) * 0.04 : 0.75 + (i % 7) * 0.05;
    const piv = new THREE.Group(); const r = 0.095; piv.position.set(Math.sin(a) * r * 0.9, 0.08 - (front ? 0.02 : 0), Math.cos(a) * r * 0.95 + (front ? 0.02 : 0)); hair.add(piv);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.024, len, 0.004), hairM); st.position.y = -len / 2; st.rotation.y = a; piv.add(st);
    strands.push({ piv, a, front, home: piv.position.clone(), seed: i * 1.7 }); }
  const cap0 = new THREE.Mesh(new THREE.SphereGeometry(0.106, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), hairM); cap0.position.y = 0.012; cap0.rotation.x = -0.6; head.add(cap0);
  for (const s of [-1, 1]) {
    const sh = add(spine, "shoulder" + s, 0.15 * s, 0.53, 0); sh.add(bone(0.03, 0.4)); const el = add(sh, "elbow" + s, 0, -0.47, 0); el.add(bone(0.025, 0.4));
    const wr = add(el, "wrist" + s, 0, -0.46, 0); const palm = cap(0.024, 0.05, skin); palm.position.y = -0.05; palm.scale.set(1, 1, 0.5); wr.add(palm);
    for (let f = 0; f < 4; f++) { const fg = add(wr, `f${s}${f}`, (f - 1.5) * 0.014, -0.09, 0); fg.add(bone(0.006, 0.1, skin)); const f2 = add(fg, `g${s}${f}`, 0, -0.12, 0); f2.add(bone(0.005, 0.08, skin)); const nail = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.03, 5), black); nail.position.y = -0.105; nail.rotation.x = Math.PI; f2.add(nail); }
    const hp = add(hips, "hip" + s, 0.08 * s, -0.04, 0); hp.add(bone(0.04, 0.38)); const kn = add(hp, "knee" + s, 0, -0.46, 0); kn.add(bone(0.032, 0.36));
    const ft = add(kn, "foot" + s, 0, -0.45, 0); const sole = cap(0.03, 0.12, skin); sole.rotation.x = Math.PI / 2; sole.position.set(0, -0.02, 0.06); sole.scale.set(1, 1, 0.5); ft.add(sole);
    for (let k = 0; k < 4; k++) { const toe = cap(0.008, 0.012, skin); toe.rotation.x = Math.PI / 2; toe.position.set((k - 1.5) * 0.014, -0.025, 0.15); ft.add(toe); } }
  root.traverse((o) => { if (o.isMesh && o.material !== black) { o.castShadow = true; o.receiveShadow = true; } });
  const q = new THREE.Quaternion(), down = new THREE.Vector3(), up = new THREE.Vector3(0, -1, 0);
  const set = {
    root, J, eyes,
    pose(name = "stand", { t = 0, phase = 0, veil = 1, mouth: mo = 0.2, tilt = 0.3, turn = 0, reach = 0, lean = 0, twitch = 0.6 } = {}) {
      for (const k in J) if (J[k].isGroup && k !== "hips") J[k].rotation.set(0, 0, 0);
      J.hips.position.set(0, 0.98, 0); J.hips.rotation.set(0, 0, 0); J.gown.visible = true;
      if (name === "stand" || name === "walk") {
        J.spine.rotation.x = lean; J.neck.rotation.x = 0.2; J.head.rotation.set(0.1, turn, tilt);
        for (const s of [-1, 1]) { J["shoulder" + s].rotation.set(-reach * 1.3, 0, 0.04 * s); J["elbow" + s].rotation.x = -0.05 - reach * 0.2; J["wrist" + s].rotation.x = 0.1; }
        if (name === "walk") for (const s of [-1, 1]) { const w = Math.sin(phase + (s > 0 ? 0 : Math.PI)); J["hip" + s].rotation.x = -w * 0.35; J["knee" + s].rotation.x = Math.max(0, -Math.cos(phase + (s > 0 ? 0 : Math.PI))) * 0.6; J["foot" + s].rotation.x = 0.1; }
      } else if (name === "crawl") {   // on all fours, spine level, limbs bent out like a spider's; phase walks it
        J.hips.position.set(0, 0.42, 0); J.spine.rotation.x = Math.PI / 2 - 0.12; J.neck.rotation.x = -1.2; J.head.rotation.set(-0.15, turn, tilt); J.gown.visible = false;
        for (const s of [-1, 1]) { const w = Math.sin(phase + (s > 0 ? 0 : Math.PI)), w2 = Math.sin(phase + (s > 0 ? Math.PI : 0));
          J["shoulder" + s].rotation.set(-1.45 + w * 0.35, 0, 0.55 * s); J["elbow" + s].rotation.set(0.9, 0, -0.5 * s); J["wrist" + s].rotation.x = 0.6;
          J["hip" + s].rotation.set(-1.0 + w2 * 0.35, 0, -0.6 * s); J["knee" + s].rotation.x = 1.9; J["foot" + s].rotation.x = 0.5; }
      } else if (name === "prone") {   // lying on her side (under a bed), looking at you
        J.hips.position.set(0, 0.12, 0); J.spine.rotation.set(Math.PI / 2, 0, 0); J.neck.rotation.x = -0.75; J.head.rotation.set(-0.8, turn, tilt); J.gown.visible = false;   // chin up: looking along the floor
        for (const s of [-1, 1]) { J["shoulder" + s].rotation.set(-1.3 - reach * 0.4, 0, 0.2 * s); J["elbow" + s].rotation.x = -0.8; J["hip" + s].rotation.x = 0.1; J["knee" + s].rotation.x = 0.4; }
      }
      for (let f = 0; f < 4; f++) for (const s of [-1, 1]) { J[`f${s}${f}`].rotation.set(0.25 + Math.sin(t * 2 + f) * 0.08, 0, (f - 1.5) * 0.06); J[`g${s}${f}`].rotation.x = 0.4; }
      J.mouth.scale.set(1.1 + mo * 0.5, 0.4 + mo * 4.2, 0.6);
      { const hw = 0.02 * (1.1 + mo * 0.5), hh = 0.02 * (0.4 + mo * 4.2); gum.scale.set(hw, hh, 0.012);
        teeth.forEach((tt) => { const { up, k, lean } = tt.userData, x = (k - 0.5) * 2 * hw * 0.82, edge = Math.sqrt(Math.max(0, 1 - (x / hw) ** 2)) * hh;
          tt.position.set(x, -0.07 + (up ? edge - 0.005 : -edge + 0.005), 0.084); tt.rotation.set(0, 0, (up ? Math.PI : 0) + lean); tt.visible = mo > 0.05; }); }
      if (twitch) { const j = Math.sin(t * 31) > 0.86 ? Math.sign(Math.sin(t * 7.3)) * 0.28 : 0, j2 = Math.sin(t * 47 + 1) > 0.9 ? 0.15 : 0; J.head.rotation.z += j * twitch; J.head.rotation.x += j2 * twitch; J.neck.rotation.z += j * 0.4 * twitch; }   // the jerk of a broken neck
      root.updateMatrixWorld(true); J.head.getWorldQuaternion(q); down.copy(up).applyQuaternion(q.invert());   // which way is down, in the head's own space
      strands.forEach((s) => { const sway = Math.sin(t * 1.3 + s.seed) * 0.05; const dir = down.clone(); dir.x += sway; dir.normalize();
        const open = s.front ? (1 - veil) : 0; s.piv.position.copy(s.home); if (open) s.piv.position.x += Math.sign(Math.sin(s.a) || 1) * open * 0.07;
        s.piv.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); });
    },
  };
  set.pose();
  return set;
}

// The thing in the mirror (11:11): tall and thin in a black, ragged robe, long pale hands, and a white porcelain mask with
// crescent "smiling" eye slits and a thin red grin from ear to ear. pose({ tilt, lean, reach, t }).
export function makeMasked() {
  const root = new THREE.Group(), J = {};
  const robe = new THREE.MeshStandardMaterial({ color: 0x0b0a0d, roughness: 0.95, side: THREE.DoubleSide }), handM = new THREE.MeshStandardMaterial({ color: 0xb8b2aa, roughness: 0.7 });
  const add = (parent, name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
  const hips = add(root, "hips", 0, 1.05, 0);
  { const gg = new THREE.CylinderGeometry(0.16, 0.34, 1.75, 28, 10, true), gp = gg.attributes.position;
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 5 + y * 3) * 0.06; gp.setXYZ(i, x * k, y < -0.75 ? y - Math.abs(Math.sin(a * 8)) * 0.1 : y, z * k * 0.8); }
    gg.computeVertexNormals(); const body = new THREE.Mesh(gg, robe); body.position.y = -0.18; hips.add(body); }
  const spine = add(hips, "spine", 0, 0.62, 0), neck = add(spine, "neck", 0, 0.12, 0.02), head = add(neck, "head", 0, 0.16, 0);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, Math.PI * 0.8), robe);   // open at the front hood.scale.set(1, 1.25, 1.05); hood.position.z = -0.02; head.add(hood);
  const mc = document.createElement("canvas"); mc.width = 256; mc.height = 320; { const g = mc.getContext("2d"); g.fillStyle = "#efe9df"; g.fillRect(0, 0, 256, 320);
    const gr = g.createRadialGradient(128, 150, 40, 128, 160, 190); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(60,50,40,.35)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
    g.fillStyle = "#050404"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 18, 130); g.quadraticCurveTo(128 + s * 52, 86, 128 + s * 90, 126); g.quadraticCurveTo(128 + s * 52, 116, 128 + s * 18, 130); g.fill(); }   // eyes: crescents, smiling
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = 128 + s * (40 + k * 14); const gr2 = g.createLinearGradient(0, 124, 0, 250); gr2.addColorStop(0, "rgba(20,10,8,.75)"); gr2.addColorStop(1, "rgba(20,10,8,0)"); g.fillStyle = gr2; g.fillRect(x - 2 - k, 124, 3 + k, 90 + k * 30); }   // tear streaks
    g.strokeStyle = "#5a0408"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(26, 190); g.quadraticCurveTo(128, 276, 230, 190); g.stroke();   // the grin, ear to ear
    g.strokeStyle = "#140606"; g.lineWidth = 2; for (let k = 0; k <= 16; k++) { const u = k / 16, x = 26 + u * 204, y = 190 + 86 * 2 * u * (1 - u) * 1.0; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke(); }   // teeth marks across it
    g.strokeStyle = "rgba(40,28,20,.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 20); g.lineTo(170, 80); g.lineTo(160, 120); g.moveTo(210, 160); g.lineTo(240, 210); g.stroke();   // cracks
    g.globalCompositeOperation = "destination-out"; g.beginPath(); const hx = 186, hy = 118; for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI * 2, r = 34 + (k % 2 ? 12 : -4) + (k % 3) * 5; g.lineTo(hx + Math.cos(a) * r * 1.1, hy + Math.sin(a) * r); } g.fill(); g.globalCompositeOperation = "source-over"; }   // a piece broken out over the right eye
  const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24, 0, Math.PI, 0, Math.PI), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.25, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); mask.scale.set(0.95, 1.3, 0.75); mask.position.z = 0.03; head.add(mask); J.mask = mask;
  // under the mask: grey, rotten skin... and one real eye, bloodshot, staring out through the hole
  const flesh = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), new THREE.MeshStandardMaterial({ color: 0x3a302a, roughness: 0.9 })); flesh.scale.set(0.92, 1.25, 0.7); flesh.position.z = 0.02; head.add(flesh);
  const ec = document.createElement("canvas"); ec.width = ec.height = 128; { const g = ec.getContext("2d"); g.fillStyle = "#e8ddd0"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "rgba(170,20,20,.85)"; g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { let x = Math.random() * 128, y = Math.random() < 0.5 ? 2 : 126; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 22; y += (y < 64 ? 1 : -1) * (6 + Math.random() * 8); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = "#2a1a0e"; g.beginPath(); g.arc(64, 64, 26, 0, 7); g.fill(); g.fillStyle = "#020101"; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc(57, 56, 4, 0, 7); g.fill(); }
  const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 16), new THREE.MeshStandardMaterial({ map: et, roughness: 0.15 })); eye.position.set(0.056, 0.07, 0.07); eye.rotation.y = -Math.PI / 2 + 0.25; head.add(eye); J.eye = eye;
  for (const s of [-1, 1]) { const sh = add(spine, "shoulder" + s, 0.17 * s, 0.02, 0); const arm = cap(0.045, 0.65, robe, 8); arm.position.y = -0.37; sh.add(arm);
    const wr = add(sh, "wrist" + s, 0, -0.78, 0); const palm = cap(0.026, 0.05, handM); palm.position.y = -0.04; wr.add(palm);
    for (let f = 0; f < 4; f++) { const fg = cap(0.007, 0.19, handM, 6); fg.position.set((f - 1.5) * 0.014, -0.17, 0); fg.rotation.x = 0.15; wr.add(fg); const nl = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.035, 5), new THREE.MeshBasicMaterial({ color: 0x050404 })); nl.position.set((f - 1.5) * 0.014, -0.295, 0.018); nl.rotation.x = Math.PI + 0.15; wr.add(nl); } }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const set = { root, J, mask,
    pose({ tilt = 0.25, lean = 0.05, reach = 0, t = 0, twitch = 0.6 } = {}) { J.spine.rotation.x = lean; J.neck.rotation.x = 0.1; const j = Math.sin(t * 29) > 0.88 ? Math.sign(Math.sin(t * 6.1)) * 0.3 * twitch : 0; J.head.rotation.set(0.05, 0, tilt + Math.sin(t * 0.7) * 0.02 + j);
      for (const s of [-1, 1]) { J["shoulder" + s].rotation.set(-reach * 1.2, 0, 0.06 * s); J["wrist" + s].rotation.x = 0.1; } } };
  set.pose();
  return set;
}
