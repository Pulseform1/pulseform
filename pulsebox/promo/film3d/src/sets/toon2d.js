// Flat, hand-drawn 2D cartoon people (and a dog) standing in a 3D world. Each character is a canvas that is
// redrawn every frame from a little 2D rig, shown on an upright card that always turns to the camera (and casts a
// soft shadow on the ground). The rig is posed in 3D body space (hips, knees, shoulders, elbows) and drawn
// orthographically at the character's turn, so a character can turn smoothly from front to 3/4 to profile.
// Limbs are bendy rubber-hose curves; a walk/run cycle with real foot contact (the body bobs so the lowest foot is
// always on the floor), arm swing that lags a little behind the legs, breathing, blinking, head bob and squash and
// stretch keep everything moving fluidly. Faces: big eyes with pupils that look where told, brows and a mouth for
// a dozen expressions, plus talking.
import * as THREE from "three";

const TAU = Math.PI * 2, PPM = 360, CW = 720, CH = 1080, FOOT = 60;   // pixels per metre, canvas size, floor line
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const INK = "#2a1d2c";
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
const mix = (h1, h2, k) => { const a = new THREE.Color(h1), b = new THREE.Color(h2); a.lerp(b, k); return "#" + a.getHexString(); };
let blob = null;
function blobTex() {
  if (blob) return blob; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.75)"); gr.addColorStop(0.55, "rgba(0,0,0,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); blob = new THREE.CanvasTexture(c); return blob;
}

// ------------------------------------------------------------------ the people
export const PEOPLE = {
  rosie: { h: 1.22, headR: 0.25, sw: 0.17, ww: 0.15, hw: 0.17, belly: 0, skin: "#f6c9a4", hair: "puffs", hairC: "#e4562b", shirt: "#3cc6b8", stripes: "#2aa597", pants: "#3f66b8", overalls: true, shoes: "#e83a4a", freckles: true, cheeks: true, lashes: true, sleeves: "short" },
  gus: { h: 1.86, headR: 0.3, sw: 0.27, ww: 0.33, hw: 0.27, belly: 0.13, skin: "#eab48e", hair: "sides", hairC: "#c9c4c0", shirt: "#f4f1ea", pants: "#3a3a48", shoes: "#2a2224", apron: "#ffffff", hat: "paper", mustache: "#d9d4d0", brows: "bushy", cheeks: true, sleeves: "rolled", nose: "big" },
  mayor: { h: 1.48, headR: 0.29, sw: 0.22, ww: 0.27, hw: 0.24, belly: 0.1, skin: "#f1c39d", hair: "short", hairC: "#5a3a2a", shirt: "#6b3fa0", pants: "#3a2a5a", shoes: "#1e1a24", hat: "top", sash: "MAYOR", glasses: true, bowtie: "#ffd23d", sleeves: "long", jacket: true },
  sheriff: { h: 1.84, headR: 0.28, sw: 0.23, ww: 0.19, hw: 0.19, belly: 0, skin: "#d8a27c", hair: "short", hairC: "#3a2a1e", shirt: "#c9a46a", pants: "#6a4a2e", shoes: "#4a2e1e", hat: "cowboy", star: true, sleeves: "long", jaw: true, brows: "thick", stubble: true },
  nico: { h: 1.3, headR: 0.26, sw: 0.18, ww: 0.16, hw: 0.17, belly: 0, skin: "#f1c39d", hair: "spiky", hairC: "#4a2e1e", shirt: "#e0443a", hoodie: true, pants: "#35507a", shoes: "#f4f0e8", freckles: true, cheeks: true, sleeves: "long", watch: "#ffcc22", watchCrack: true },
  oldnico: { h: 1.66, headR: 0.27, sw: 0.21, ww: 0.2, hw: 0.2, belly: 0.03, skin: "#ecbf9a", hair: "spiky", hairC: "#e8e6e2", shirt: "#c8483c", hoodie: true, pants: "#5a5a68", shoes: "#6a4a3a", freckles: true, sleeves: "long", watch: "#ffcc22", watchCrack: true, glasses: true, brows: "bushy", mustache: null },
  girl: { h: 1.0, headR: 0.24, sw: 0.15, ww: 0.14, hw: 0.15, belly: 0, skin: "#c98e64", hair: "puffs", hairC: "#2a1e1a", shirt: "#9a5ae8", pants: "#f2a0c0", shoes: "#e83a4a", cheeks: true, lashes: true, sleeves: "short", backpack: "#3ac6c6" },
  bully: { h: 1.52, headR: 0.27, sw: 0.25, ww: 0.24, hw: 0.22, belly: 0.04, skin: "#f6c9a4", hair: "short", hairC: "#c9a24a", shirt: "#4a5a6a", pants: "#2e3a4a", shoes: "#2a2224", sleeves: "short", brows: "thick", jaw: true, hat: "cap", hatC: "#2a8a4a" },
  teacher: { h: 1.7, headR: 0.27, sw: 0.2, ww: 0.17, hw: 0.21, belly: 0, skin: "#8e5a3c", hair: "bun", hairC: "#1a1a2a", shirt: "#3a8a7a", pants: "#3a3a48", shoes: "#3a2a24", lashes: true, glasses: true, sleeves: "long", lips: true, cheeks: true },
  mom: { h: 1.66, headR: 0.27, sw: 0.19, ww: 0.16, hw: 0.2, belly: 0, skin: "#f6c9a4", hair: "bob", hairC: "#e4562b", shirt: "#f2a33a", pants: "#3a4a6a", shoes: "#6a3a2a", lashes: true, cheeks: true, sleeves: "long", lips: true },
};
// townsfolk for crowds: mix and match
const SK = ["#f6c9a4", "#e9b48e", "#c98e64", "#8e5a3c", "#f1c39d", "#5e3a26"], HC = ["#2a1e1a", "#5a3a2a", "#c9a24a", "#e4562b", "#8a8a8a", "#1a1a2a"];
const SH = ["#e84a5a", "#3a8ee8", "#4ac86a", "#f2c23a", "#9a5ae8", "#f28a3a", "#3ac6c6", "#e86ab0"], PA = ["#3a3a48", "#4a5a8a", "#6a4a2e", "#2e4a3a", "#5a2e3a"];
const HAIRS = ["short", "bob", "spiky", "bun", "curly", "long", "short", "bald"], HATS = [null, null, "cap", null, "beanie", null, "bucket", null];
export function townsperson(i) {
  const r = (k) => ((Math.sin(i * 91.7 + k * 13.1) * 43758.5) % 1 + 1) % 1, h = 1.45 + r(1) * 0.42;
  return { h, headR: 0.25 + r(2) * 0.04, sw: 0.18 + r(3) * 0.07, ww: 0.16 + r(4) * 0.1, hw: 0.18 + r(5) * 0.05, belly: r(6) > 0.7 ? 0.08 : 0, skin: SK[i % SK.length], hair: HAIRS[i % HAIRS.length], hairC: HC[(i * 3) % HC.length],
    shirt: SH[i % SH.length], stripes: r(7) > 0.7 ? shade(SH[i % SH.length], 0.8) : null, pants: PA[(i * 2) % PA.length], shoes: "#2a2224", hat: HATS[(i * 5) % HATS.length], hatC: SH[(i + 3) % SH.length],
    glasses: r(8) > 0.75, cheeks: r(9) > 0.5, lashes: i % 2 === 1, mustache: i % 5 === 2 ? HC[(i * 3) % HC.length] : null, sleeves: r(10) > 0.5 ? "long" : "short", raincoat: null };
}

// ------------------------------------------------------------------ drawing helpers (metres, y up)
function curve(g, a, c, b, w, col, ol = 0.016) {
  g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  if (ol) { g.strokeStyle = INK; g.lineWidth = w + ol * 2; g.stroke(); }
  g.strokeStyle = col; g.lineWidth = w; g.stroke();
}
function partQuad(a, c, b, f) { const q0 = [lerp(a[0], c[0], f), lerp(a[1], c[1], f)], q1 = [lerp(c[0], b[0], f), lerp(c[1], b[1], f)]; return [q0, [lerp(q0[0], q1[0], f), lerp(q0[1], q1[1], f)]]; }
function ell(g, x, y, rx, ry, fill, ol = 0.016, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(rx, 0.0001), Math.max(ry, 0.0001), rot, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (ol) { g.strokeStyle = INK; g.lineWidth = ol; g.stroke(); } }

// ------------------------------------------------------------------ one character
export function makeToon(spec, { scale = 1, shadow = true, paper = false } = {}) {
  const S = typeof spec === "string" ? PEOPLE[spec] : spec;
  const c = document.createElement("canvas"); c.width = CW; c.height = CH; const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, depthWrite: true });
  const wM = CW / PPM, hM = CH / PPM, geo = new THREE.PlaneGeometry(wM, hM, 24, 12); geo.translate(0, hM / 2 - FOOT / PPM, 0);
  const card = new THREE.Mesh(geo, mat); card.castShadow = true; card.renderOrder = 2;
  card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  const root = new THREE.Group(); root.add(card); root.scale.setScalar(scale);
  // paper mode (opts.paper): the card can stop turning to the camera and stay a flat sheet in the world (p.flat =
  // { yaw, bend }), with a proper back view drawn on its other side; and any character can turn to paper (p.paperK)
  let backCard = null, bg2 = null, btex = null, bgeo = null, wasFlat = false, bent = 0;
  const base = Float32Array.from(geo.attributes.position.array);
  if (paper) {
    const bc = document.createElement("canvas"); bc.width = CW; bc.height = CH; bg2 = bc.getContext("2d");
    btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace; btex.anisotropy = 8;
    bgeo = geo.clone(); backCard = new THREE.Mesh(bgeo, new THREE.MeshBasicMaterial({ map: btex, transparent: true, alphaTest: 0.04, side: THREE.FrontSide }));
    backCard.castShadow = true; backCard.renderOrder = 2; backCard.visible = false; backCard.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: btex, alphaTest: 0.5 });
    root.add(backCard);
  }
  const bendTo = (k) => {   // curl the sheet: its sides (and top) come forward toward whatever it faces
    if (Math.abs(k - bent) < 1e-4) return; bent = k;
    for (const [G, sg] of [[geo, 1], [bgeo, -1]]) { if (!G) continue; const a = G.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], u = x / (wM / 2), v = clamp((y + FOOT / PPM) / hM);
        a.setZ(i, sg * k * (u * u * 0.32 + v * v * v * 0.22)); }
      a.needsUpdate = true; G.computeBoundingSphere(); }
  };
  const pc = document.createElement("canvas"); pc.width = CW; pc.height = CH; const pg = pc.getContext("2d");
  const hatch = Array.from({ length: 70 }, (_, i) => [((i * 97) % 100) / 100 * CW * 1.4 - CW * 0.2, ((i * 61) % 100) / 100 * CH, 30 + ((i * 37) % 50)]);
  function sketch(src) {   // the drawing as an unfinished pencil sketch on paper (same silhouette)
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = "source-over"; pg.globalAlpha = 1; pg.filter = "none"; pg.clearRect(0, 0, CW, CH);
    pg.drawImage(src, 0, 0); pg.globalCompositeOperation = "source-in"; pg.fillStyle = "#f2ede0"; pg.fillRect(0, 0, CW, CH);
    pg.globalCompositeOperation = "source-atop"; pg.filter = "grayscale(1) contrast(2.4) brightness(1.3)"; pg.globalAlpha = 0.55; pg.drawImage(src, 0, 0); pg.filter = "none";
    pg.globalAlpha = 1; pg.strokeStyle = "rgba(70,70,80,0.16)"; pg.lineWidth = 2; pg.beginPath();
    for (const [x, y, l] of hatch) for (let k = 0; k < 4; k++) { pg.moveTo(x + k * 7, y); pg.lineTo(x + k * 7 + l * 0.7, y - l); }
    pg.stroke(); pg.globalCompositeOperation = "source-over"; return pc;
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.5 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; sh.scale.set((S.hw || 0.2) * 3.2 + 0.3, (S.hw || 0.2) * 2.2 + 0.2, 1); sh.visible = shadow; sh.renderOrder = 1; root.add(sh);
  const seed = [...(S.name || S.hair || "x")].reduce((a, ch) => a + ch.charCodeAt(0), 0) + (S.h * 100 | 0);
  const T = { root, card, mat, tex, spec: S, head: new THREE.Vector3(), headY: 0, last: {} };

  // ---------------------------------------------------------------- pose + draw
  // p: { pos, heading (world yaw the body faces; 0 = +z), dir (override screen turn -1..1), back, t,
  //      walk (cycles), amt (0..1 stride), run (0..1), sit (0..1), seatH, crouch, lean, jump (m), squash,
  //      armA/armB: [elev, forward 0..1, elbowBend] (A = character's right arm), legs: [[swing, knee], [swing, knee]],
  //      headTilt, headTurn, nod, look: [x, y], expr, talk (0..1), blink (bool), props: {A: 'coin'|..., B: ...},
  //      tint, hatOff (0..1), hide: {hat} }
  T.pose = (cam, p = {}) => {
    const t = p.t ?? 0;
    if (p.pos) root.position.copy(p.pos);
    // turn: from heading relative to the camera, unless given
    const cp = cam.getWorldPosition(new THREE.Vector3()), wp = root.getWorldPosition(new THREE.Vector3());
    const toCam = new THREE.Vector3(cp.x - wp.x, 0, cp.z - wp.z).normalize();
    const flat = paper && p.flat;
    card.rotation.y = flat ? flat.yaw : Math.atan2(toCam.x, toCam.z);
    if (!!flat !== wasFlat) { wasFlat = !!flat; mat.side = flat ? THREE.FrontSide : THREE.DoubleSide; mat.needsUpdate = true; backCard.visible = !!flat; }
    bendTo(flat ? flat.bend || 0 : 0);
    let dir = flat ? 0 : p.dir, back = flat ? false : p.back;
    if (dir === undefined) {
      const hd = p.heading ?? 0, f = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
      const right = new THREE.Vector3(toCam.z, 0, -toCam.x);   // screen right as seen from the camera
      const side = f.dot(right), toward = f.dot(toCam);
      dir = clamp(Math.atan2(side, Math.max(toward, -1)) / 1.15, -1, 1);
      if (back === undefined) back = toward < -0.45;
    }
    T.last = { ...p, dir, back };
    draw(g, S, { ...p, dir, back: !!back, t, seed });
    if (p.paperK > 0) {   // turning to paper, from the feet up (a ragged pencil line)
      const pk = sketch(c), top = CH - FOOT - clamp(p.paperK) * (S.h * PPM * 1.12 + 40);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.moveTo(0, CH);
      for (let x = 0; x <= CW; x += 24) g.lineTo(x, top + Math.sin(x * 0.05 + t * 3) * 14 + Math.sin(x * 0.13) * 8);
      g.lineTo(CW, CH); g.closePath(); g.clip(); g.drawImage(pk, 0, 0); g.restore();
    }
    tex.needsUpdate = true;
    if (flat) { backCard.rotation.y = flat.yaw + Math.PI; draw(bg2, S, { ...p, dir: 0, back: true, t, seed, expr: "neutral" });
      if (p.paperK > 0) { bg2.save(); bg2.setTransform(1, 0, 0, 1, 0, 0); bg2.clearRect(0, 0, CW, CH); bg2.drawImage(sketch(c), 0, 0); bg2.restore(); }
      btex.needsUpdate = true; if (p.tint !== undefined) backCard.material.color.set(p.tint); }
    if (p.tint !== undefined) mat.color.set(p.tint);
    sh.visible = shadow && !(p.noShadow); sh.material.opacity = (p.shadowK ?? 0.5) * (1 - clamp((p.jump || 0) * 1.5, 0, 0.7));
    return T;
  };
  // the head's world position (for speech bubbles, aiming cameras)
  T.headWorld = () => { const v = new THREE.Vector3(0, T.headY * scale, 0); return v.add(root.getWorldPosition(new THREE.Vector3())); };

  function draw(g, S, p) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH);
    g.setTransform(PPM, 0, 0, -PPM, CW / 2, CH - FOOT);
    if (S.kind === "dog") { drawDog(g, S, p); return; }
    const th = p.dir * 1.05, sn = Math.sin(th), cs = Math.cos(th), back = p.back;
    const prj = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];   // body space -> screen (x, y, depth)
    const H = S.h, R = S.headR, legL = H * 0.3 * (S.legK || 1), torso = H * 0.27 - (S.belly ? 0.02 : 0);
    const t = p.t, amt = p.amt ?? 0, run = p.run ?? 0, ph = (p.walk ?? 0) * TAU, sit = p.sit ?? 0, crouch = p.crouch ?? 0;
    // legs: swing (+ forward) and knee bend, from the walk cycle unless given
    const stride = lerp(0.42, 0.75, run) * amt;
    const legs = [0, 1].map((i) => {
      if (p.legs) return p.legs[i];
      const q = ph + i * Math.PI, sw = Math.sin(q) * stride, lift = Math.max(0, Math.cos(q)) * (0.55 + run * 0.5) * amt;
      const front = 1 - Math.abs(p.dir);   // seen from the front, a step is a knee lift
      return [sw * (0.35 + 0.65 * Math.abs(p.dir)) + lift * 0.35 * front, lift + (sit ? 0 : crouch * 1.2) + Math.max(0, -sw) * 0.25];
    }).map(([s, k], i) => sit ? [lerp(s, Math.PI / 2, sit), lerp(k, Math.PI / 2, sit)] : [s - crouch * 0.6, k]);
    const thigh = legL * 0.5, shin = legL * 0.5, hipW = S.hw * 0.55;
    const legPts = legs.map(([s, k], i) => { const side = i ? 1 : -1, hip = [side * hipW, 0, 0];
      const knee = [hip[0], hip[1] - Math.cos(s) * thigh, hip[2] + Math.sin(s) * thigh], foot = [knee[0], knee[1] - Math.cos(s - k) * shin, knee[2] + Math.sin(s - k) * shin];
      return { side, hip, knee, foot }; });
    // the body sits so the lowest foot is on the floor (or the hips on the seat), plus a jump
    const lowest = Math.min(...legPts.map((L) => L.foot[1]));
    let hipY = sit ? lerp(-lowest, p.seatH ?? 0.45, sit) : -lowest;
    hipY += (p.jump || 0) + Math.sin(ph * 2) * 0.006 * amt;
    const breath = Math.sin(t * 2.1 + seed) * 0.008, squash = p.squash ?? 1;
    const lean = (p.lean ?? 0) + run * 0.18 + amt * 0.04;
    const up = [Math.sin(lean) * sn, Math.cos(lean)];   // the spine direction on screen (forward lean shows in profile)
    const tor = torso * squash * (1 + breath), shY = hipY + tor * up[1], shX = tor * up[0];
    const neck = [shX + up[0] * R * 0.55, shY + up[1] * R * 0.55], bob = Math.cos(ph * 2) * 0.012 * amt;
    const headC = [neck[0] + (p.headTilt ?? 0) * 0.08 + Math.sin(t * 1.3 + seed) * 0.004, neck[1] + R * 0.78 + (p.nod ?? 0) * 0.05 + bob];
    T.headY = headC[1] + (FOOT / PPM) * 0;

    // arms: [elevation, forward, elbow] in body space; walk swing unless given
    const armOf = (which) => { const given = which ? p.armB : p.armA; if (given) return given;
      const q = ph + (which ? 0 : Math.PI) - 0.35, sw = Math.sin(q) * lerp(0.45, 0.9, run) * amt;
      const idle = 0.24 + Math.sin(t * 1.7 + which + seed) * 0.04; return [Math.abs(sw) * 0.85 + idle, sw >= 0 ? 0.6 : -0.6, lerp(0.25, 1.3, run) * amt + 0.42 + Math.sin(t * 1.3 + which * 2 + seed) * 0.06]; };
    const L1 = H * 0.17, L2 = H * 0.17;
    const arms = [0, 1].map((which) => { const side = which ? 1 : -1, [a, fw, bend] = armOf(which);
      const sh3 = [side * S.sw * 0.95, 0, 0], f = clamp(Math.abs(fw)), s = Math.sign(fw) || 1;
      const u = [side * Math.sin(a) * (1 - f), -Math.cos(a), Math.sin(a) * f * s], a2 = a + bend;
      const v = [side * Math.sin(a2) * (1 - f), -Math.cos(a2), Math.sin(a2) * f * s];
      const el = [sh3[0] + u[0] * L1, sh3[1] + u[1] * L1, sh3[2] + u[2] * L1], hd = [el[0] + v[0] * L2, el[1] + v[1] * L2, el[2] + v[2] * L2];
      return { which, side, sh: sh3, el, hd }; });
    // to screen
    const spine = (yy) => [shX * (yy / tor), hipY + yy];
    const sc = (P, base) => { const q = prj(P[0], P[1], P[2]); return [base[0] + q[0], base[1] + q[1], q[2]]; };
    const legS = legPts.map((L) => ({ ...L, hipS: sc(L.hip, [0, hipY]), kneeS: sc(L.knee, [0, hipY]), footS: sc(L.foot, [0, hipY]) }));
    const armS = arms.map((A) => ({ ...A, shS: sc(A.sh, [shX, shY - 0.04]), elS: sc(A.el, [shX, shY - 0.04]), hdS: sc(A.hd, [shX, shY - 0.04]) }));
    const legW = S.legW ?? (S.h > 1.6 ? 0.095 : 0.08), armW = S.armW ?? 0.068;

    const drawLeg = (L) => {
      const a = L.hipS, k = L.kneeS, f = L.footS, c = [2 * k[0] - (a[0] + f[0]) / 2, 2 * k[1] - (a[1] + f[1]) / 2];
      curve(g, a, c, f, legW, S.pants);
      if (S.socks) { const [, e] = partQuad(a, c, f, 0.85); curve(g, e, [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2], f, legW, S.socks, 0); }
      // shoe: points the way the body faces (in profile) or out a little (from the front)
      const fwd = sn * (back ? -1 : 1), len = 0.075 + Math.abs(fwd) * 0.06, sx = f[0] + fwd * 0.05 + (1 - Math.abs(fwd)) * L.side * 0.015;
      ell(g, sx, f[1] - 0.005, len, 0.045, S.shoes, 0.016, 0);
      g.save(); g.beginPath(); g.ellipse(sx, f[1] - 0.005, len, 0.045, 0, 0, TAU); g.clip(); g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(sx - len, f[1] + 0.01, len * 2, 0.04); g.restore();
    };
    const sleeve = S.sleeves === "long" ? 0.92 : S.sleeves === "rolled" ? 0.55 : 0.4;
    const drawArm = (A) => {
      const a = A.shS, e = A.elS, h = A.hdS, c = [2 * e[0] - (a[0] + h[0]) / 2, 2 * e[1] - (a[1] + h[1]) / 2];
      curve(g, a, c, h, armW, S.skin);
      const [q0, m] = partQuad(a, c, h, sleeve); curve(g, a, q0, m, armW + 0.012, S.jacket ? S.shirt : S.raincoat || S.shirt, 0);
      if (S.sleeves === "rolled") { g.save(); g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.moveTo(m[0] - 0.035, m[1] - 0.005); g.lineTo(m[0] + 0.035, m[1] + 0.005); g.stroke(); g.restore(); }
      // a wristwatch on the left wrist (S.watch = strap colour; S.watchCrack draws the crack)
      if (S.watch && A.which === 1) { const [, wq] = partQuad(a, c, h, 0.86), wa = Math.atan2(h[1] - e[1], h[0] - e[0]);
        g.save(); g.translate(wq[0], wq[1]); g.rotate(wa); g.fillStyle = S.watch; g.strokeStyle = INK; g.lineWidth = 0.01; g.beginPath(); g.roundRect(-0.022, -armW * 0.62, 0.044, armW * 1.24, 0.012); g.fill(); g.stroke();
        if (!back) { ell(g, 0, 0, 0.03, 0.03, "#f4f6f8", 0.01); if (S.watchCrack) { g.strokeStyle = INK; g.lineWidth = 0.005; g.beginPath(); g.moveTo(-0.022, 0.014); g.lineTo(0.004, -0.004); g.lineTo(0.02, -0.018); g.stroke(); } }
        g.restore(); }
      // mitten hand with a thumb
      const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
      ell(g, h[0], h[1], 0.058, 0.052, S.skin, 0.016, ang);
      const th = [h[0] + Math.cos(ang + 1.6 * (A.side * (back ? -1 : 1))) * 0.04, h[1] + Math.sin(ang + 1.6 * (A.side * (back ? -1 : 1))) * 0.04];
      ell(g, th[0], th[1], 0.02, 0.016, S.skin, 0.012, ang);
      const prop = p.props && p.props[A.which ? "B" : "A"]; if (prop) drawProp(g, prop, h, ang, t);
    };

    // painter's order: things further away first
    const far = (z) => (back ? -z : z) < 0;
    const order = [];
    legS.forEach((L) => order.push({ z: L.hipS[2], f: () => drawLeg(L), kind: "leg" }));
    armS.forEach((A) => order.push({ z: A.shS[2] + (A.hdS[2] - A.shS[2]) * 0.3, f: () => drawArm(A), kind: "arm" }));
    const behind = order.filter((o) => far(o.z) && Math.abs(p.dir) > 0.2).sort((a, b) => (back ? b.z - a.z : a.z - b.z));
    const front = order.filter((o) => !behind.includes(o));
    behind.forEach((o) => o.f());
    if (S.cape || S.hair === "long" || S.hair === "bob") drawHair(g, S, headC, R, sn, back, "back", t);
    front.filter((o) => o.kind === "leg").forEach((o) => o.f());
    drawTorso(g, S, p, { hipY, shY, shX, sn, cs, back, tor });
    drawHead(g, S, p, headC, R, sn, back, t);
    front.filter((o) => o.kind === "arm").sort((a, b) => (back ? b.z - a.z : a.z - b.z)).forEach((o) => o.f());
  }

  function drawTorso(g, S, p, { hipY, shY, shX, sn, cs, back, tor }) {
    const sw = S.sw, ww = S.ww, hw = S.hw, belly = (S.belly || 0) * (back ? -1 : 1);
    const yb = hipY - 0.05, yt = shY, xm = shX * 0.5, bx = belly * sn;
    const path = () => {
      g.beginPath(); g.moveTo(-hw * 0.95, yb);
      g.bezierCurveTo(-ww - Math.min(0, bx) * 1.6 - 0.02, lerp(yb, yt, 0.35), -sw * 1.05 + shX * 0.6, yt - 0.06, -sw * 0.75 + shX, yt);
      g.quadraticCurveTo(shX, yt + 0.045, sw * 0.75 + shX, yt);
      g.bezierCurveTo(sw * 1.05 + shX * 0.6, yt - 0.06, ww + Math.max(0, bx) * 1.6 + 0.02, lerp(yb, yt, 0.35), hw * 0.95, yb);
      g.quadraticCurveTo(0, yb - 0.035, -hw * 0.95, yb); g.closePath();
    };
    const top = S.raincoat || S.shirt;
    if (S.backpack && !back) { g.fillStyle = shade(S.backpack, 0.8); g.beginPath(); g.roundRect(-ww * 1.05, lerp(yb, yt, 0.25), ww * 2.1, (yt - yb) * 0.7, 0.05); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.014; g.stroke(); }
    if (S.hoodie && !back) { g.fillStyle = shade(top, 0.78); g.beginPath(); g.ellipse(shX, yt + 0.035, sw * 0.82, 0.085, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.014; g.stroke(); }
    path(); g.fillStyle = top; g.fill();
    g.save(); path(); g.clip();
    const cx = sn * ww * 0.55 * (back ? -1 : 1) + xm;   // the front centre line
    if (S.stripes && !S.raincoat) { g.fillStyle = S.stripes; for (let y = yb; y < yt; y += 0.07) g.fillRect(-1, y, 2, 0.032); }
    // pants up to the waist
    g.fillStyle = S.pants; g.fillRect(-1, yb - 0.1, 2, (yt - yb) * 0.22 + 0.1);
    if (S.overalls && !S.raincoat) { g.fillStyle = S.pants; const bw = ww * 0.95 * (0.75 + 0.25 * cs); g.beginPath(); g.roundRect(cx - bw / 2, yb, bw, (yt - yb) * 0.62, 0.03); g.fill();
      g.strokeStyle = shade(S.pants, 0.75); g.lineWidth = 0.012; g.stroke();
      for (const s of [-1, 1]) { g.fillStyle = S.pants; g.fillRect(cx + s * bw * 0.38 - 0.018, yb + (yt - yb) * 0.55, 0.036, (yt - yb) * 0.5); ell(g, cx + s * bw * 0.36, yb + (yt - yb) * 0.6, 0.016, 0.016, "#ffd23d", 0.008); } }
    if (S.apron) { const aw = ww * 1.3 * (0.75 + 0.25 * cs); g.fillStyle = S.apron; g.beginPath(); g.roundRect(cx - aw / 2, yb - 0.12, aw, (yt - yb) * 0.75 + 0.12, 0.04); g.fill(); g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 0.01; g.stroke();
      g.fillStyle = "rgba(160,110,60,0.25)"; ell(g, cx - aw * 0.2, yb + 0.12, 0.03, 0.02, "rgba(170,120,70,0.25)", 0); ell(g, cx + aw * 0.15, yb + 0.25, 0.02, 0.014, "rgba(170,120,70,0.22)", 0);
      g.strokeStyle = S.apron; g.lineWidth = 0.025; g.beginPath(); g.moveTo(cx - aw * 0.4, yb + (yt - yb) * 0.72); g.lineTo(cx - aw * 0.25, yt + 0.02); g.moveTo(cx + aw * 0.4, yb + (yt - yb) * 0.72); g.lineTo(cx + aw * 0.25, yt + 0.02); g.stroke(); }
    if (S.raincoat && !back) { g.fillStyle = shade(S.raincoat, 0.85); for (let k = 0; k < 4; k++) ell(g, cx, lerp(yb + 0.08, yt - 0.08, k / 3), 0.018, 0.018, "#2a2a2a", 0); }
    if (S.jacket && !back) { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(cx - 0.05, yt); g.lineTo(cx + 0.05, yt); g.lineTo(cx, yt - 0.16); g.closePath(); g.fill(); }
    if (S.sash && !back) { g.save(); g.translate(cx, lerp(yb, yt, 0.55)); g.rotate(-0.75); g.fillStyle = "#e83a4a"; g.fillRect(-0.4, -0.04, 0.8, 0.08); g.restore(); }
    if (S.star && !back) { const sx = cx + sn * 0.0 - 0.07 * cs, sy = lerp(yb, yt, 0.7); g.fillStyle = "#ffd23d"; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.018 : 0.042, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(sx + Math.cos(a) * r, sy - Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.008; g.stroke(); }
    if (S.buttons && !back) for (let k = 0; k < 3; k++) ell(g, cx, lerp(yb + 0.1, yt - 0.06, k / 2), 0.012, 0.012, INK, 0);
    if (S.hoodie && !back) { const pw = ww * 1.1 * (0.7 + 0.3 * cs), py = lerp(yb, yt, 0.12); g.fillStyle = shade(top, 0.88); g.beginPath(); g.moveTo(cx - pw / 2, py); g.lineTo(cx + pw / 2, py); g.lineTo(cx + pw * 0.38, py + (yt - yb) * 0.32); g.lineTo(cx - pw * 0.38, py + (yt - yb) * 0.32); g.closePath(); g.fill(); g.strokeStyle = shade(top, 0.6); g.lineWidth = 0.01; g.stroke();
      g.strokeStyle = "#f4f0e8"; g.lineWidth = 0.012; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(cx + s2 * 0.035, yt - 0.01); g.lineTo(cx + s2 * 0.04, yt - 0.13); g.stroke(); ell(g, cx + s2 * 0.04, yt - 0.135, 0.008, 0.008, "#f4f0e8", 0); } }
    if (S.hoodie && back) { g.fillStyle = shade(top, 0.82); g.beginPath(); g.moveTo(-sw * 0.55 + shX, yt + 0.02); g.quadraticCurveTo(shX, yt + 0.08, sw * 0.55 + shX, yt + 0.02); g.quadraticCurveTo(sw * 0.3 + shX, yt - 0.2, shX, yt - 0.24); g.quadraticCurveTo(-sw * 0.3 + shX, yt - 0.2, -sw * 0.55 + shX, yt + 0.02); g.fill(); g.strokeStyle = shade(top, 0.55); g.lineWidth = 0.012; g.stroke(); }
    if (S.backpack && back) { g.fillStyle = S.backpack; g.beginPath(); g.roundRect(cx - ww * 0.75, lerp(yb, yt, 0.12), ww * 1.5, (yt - yb) * 0.78, 0.06); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.014; g.stroke(); g.fillStyle = shade(S.backpack, 0.82); g.beginPath(); g.roundRect(cx - ww * 0.5, lerp(yb, yt, 0.18), ww, (yt - yb) * 0.3, 0.04); g.fill(); g.stroke(); }
    if (S.backpack && !back) { g.strokeStyle = shade(S.backpack, 0.75); g.lineWidth = 0.03; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(cx + s2 * sw * 0.55, yt); g.lineTo(cx + s2 * sw * 0.62, lerp(yb, yt, 0.35)); g.stroke(); } }
    // a soft shadow down the side away from the light, and a highlight
    const gr = g.createLinearGradient(-0.4, 0, 0.4, 0); gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(40,20,60,0.22)");
    g.fillStyle = gr; g.fillRect(-1, yb - 0.2, 2, 2); g.restore();
    path(); g.strokeStyle = INK; g.lineWidth = 0.016; g.stroke();
    if (S.bowtie && !back) { const bx2 = cx, by = yt - 0.02; g.fillStyle = S.bowtie; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx2, by); g.lineTo(bx2 + s * 0.05, by + 0.03); g.lineTo(bx2 + s * 0.05, by - 0.03); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.008; g.stroke(); } }
    if (S.sash && !back) { g.save(); g.beginPath(); path(); g.clip(); g.translate(cx, lerp(yb, yt, 0.55)); g.rotate(-0.75); g.fillStyle = "#fff"; g.font = "bold 0.05px Nunito, sans-serif"; g.scale(1, -1); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(S.sash, 0, 0.003); g.restore(); }
  }

  function drawHead(g, S, p, C, R, sn, back, t) {
    const [cx, cy] = C, tilt = (p.headTilt ?? 0), turn = clamp(sn * (back ? -1 : 1) + (p.headTurn ?? 0) * 0.6, -0.95, 0.95);
    g.save(); g.translate(cx, cy); g.rotate(-tilt * 0.5); g.translate(-cx, -cy);
    const hatOff = p.hatOff ?? 0;
    // ears
    if (!S.noEars) { const ex = back ? 0 : 1; for (const s of [-1, 1]) { const vis = Math.abs(turn) < 0.25 ? 1 : (Math.sign(turn) === -s ? 1 : 0); if (!vis && !back) continue;
      const x = cx + s * R * (0.98 - Math.abs(turn) * 0.5) - turn * R * 0.35; ell(g, x, cy - R * 0.05, R * 0.17, R * 0.22, S.skin); ell(g, x, cy - R * 0.05, R * 0.08, R * 0.12, shade(S.skin, 0.85), 0); } }
    if (S.hat === "hood" && !back && (p.hatOff ?? 0) < 1) { g.fillStyle = shade(S.raincoat || "#f2c23a", 0.8); g.beginPath(); g.ellipse(cx, cy - R * 0.06, R * 1.16, R * 1.14, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.016; g.stroke(); }
    if (S.hair && S.hair !== "bald" && S.hair !== "sides" && S.hat !== "hood") drawHair(g, S, C, R, turn, back, "under", t);
    // the head: a slightly squashed ball, a jaw for some
    g.beginPath(); if (S.jaw) { g.moveTo(cx - R, cy + R * 0.1); g.bezierCurveTo(cx - R, cy + R * 1.25, cx + R, cy + R * 1.25, cx + R, cy + R * 0.1); g.bezierCurveTo(cx + R * 0.98, cy - R * 0.75, cx + R * 0.4, cy - R * 1.02, cx, cy - R * 1.02); g.bezierCurveTo(cx - R * 0.4, cy - R * 1.02, cx - R * 0.98, cy - R * 0.75, cx - R, cy + R * 0.1); }
    else g.ellipse(cx, cy, R, R * 0.96, 0, 0, TAU);
    g.fillStyle = S.skin; g.fill();
    g.save(); g.clip(); const gr = g.createLinearGradient(cx - R, 0, cx + R, 0); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(0.6, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(120,40,40,0.18)"); g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    if (S.stubble && !back) { g.fillStyle = "rgba(60,40,30,0.18)"; g.beginPath(); g.ellipse(cx + turn * R * 0.3, cy - R * 0.55, R * 0.7, R * 0.4, 0, 0, TAU); g.fill(); }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 0.016; g.stroke();
    if (back) { drawHair(g, S, C, R, turn, true, "over", t); if (hatOff < 1) { g.save(); g.translate(0, hatOff * 0.6); drawHat(g, S, C, R, turn, true, p); g.restore(); } g.restore(); return; }
    if (S.creepy) { creepyFace(g, S, p, C, R, turn, t); if (hatOff < 1) drawHat(g, S, C, R, turn, false, p); g.restore(); return; }
    // face
    const fx = cx + turn * R * 0.5, ey = cy + R * 0.08, sp = R * 0.34 * (1 - Math.abs(turn) * 0.3);
    const blink = p.blink !== false && ((t + seed * 0.37) % 3.6) < 0.11;
    const ex = p.expr || "neutral", talk = clamp(p.talk ?? 0);
    const look = p.look || [turn * 0.4, 0];
    if (S.freckles) { g.fillStyle = "rgba(190,90,50,0.55)"; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) ell(g, fx + s * sp * 0.95 + (k - 1) * 0.022, ey - R * 0.32 + (k % 2) * 0.012, 0.007, 0.007, "rgba(190,90,50,0.55)", 0); }
    if (S.cheeks || ["happy", "cheer", "grin", "shy"].includes(ex)) for (const s of [-1, 1]) ell(g, fx + s * sp * 1.15, ey - R * 0.33, R * 0.15, R * 0.09, "rgba(255,110,110,0.35)", 0);
    // eyes
    const eyeR = R * 0.15 * (S.eyeK || 1);
    for (const s of [-1, 1]) {
      const near = Math.sign(turn) === s ? 1 : 0, k = 1 - (Math.sign(turn) === -s ? Math.abs(turn) * 0.25 : 0);
      const x = fx + s * sp, y = ey, rx = eyeR * 0.8 * k, ry = eyeR * k;
      const closed = blink || ["happy", "cheer", "laugh"].includes(ex) || ex === "sleep";
      if (closed) { g.strokeStyle = INK; g.lineWidth = 0.016; g.beginPath(); if (ex === "happy" || ex === "cheer" || ex === "laugh") g.arc(x, y - ry * 0.4, rx * 0.9, 0.2, Math.PI - 0.2); else g.arc(x, y + ry * 0.2, rx * 0.9, Math.PI + 0.2, -0.2); g.stroke(); continue; }
      const big = ["surprised", "shocked", "scared", "amazed"].includes(ex) ? 1.25 : 1;
      ell(g, x, y, rx * big, ry * big, "#ffffff", 0.014);
      const pr = (ex === "shocked" ? 0.45 : 0.62) * rx, px = x + clamp(look[0]) * rx * 0.45, py = y + clamp(look[1], -1, 1) * ry * 0.4 - ry * 0.05;
      g.save(); g.beginPath(); g.ellipse(x, y, rx * big, ry * big, 0, 0, TAU); g.clip();
      ell(g, px, py, pr, pr * 1.15, ex === "tears" ? "#2a1d2c" : INK, 0); ell(g, px + pr * 0.35, py + pr * 0.4, pr * 0.32, pr * 0.32, "#ffffff", 0);
      // lids for some moods
      const lid = { smug: 0.45, sleepy: 0.55, determined: 0.25, angry: 0.3, bored: 0.5, suspicious: 0.5 }[ex] || 0;
      if (lid) { g.fillStyle = S.skin; g.fillRect(x - rx * 1.3, y + ry * (1 - lid * 2), rx * 2.6, ry * 2); g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.moveTo(x - rx * 1.2, y + ry * (1 - lid * 2)); g.lineTo(x + rx * 1.2, y + ry * (1 - lid * 2)); g.stroke(); }
      g.restore(); g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.ellipse(x, y, rx * big, ry * big, 0, 0, TAU); g.stroke();
      if (S.lashes) { g.lineWidth = 0.012; g.beginPath(); g.moveTo(x + s * rx * 0.7, y + ry * 0.75); g.lineTo(x + s * rx * 1.15, y + ry * 1.05); g.stroke(); }
      if (S.glasses) { g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.arc(x, y, ry * 1.45, 0, TAU); g.stroke(); if (s === 1) { g.beginPath(); g.moveTo(x - ry * 1.45 - sp * 2 + ry * 2.9, y); g.lineTo(x - ry * 1.45, y); g.stroke(); } }
      if (ex === "tears" || ex === "cry" || p.tear) { g.fillStyle = "rgba(120,200,255,0.85)"; g.beginPath(); g.moveTo(x - rx * 0.3, y - ry); g.quadraticCurveTo(x - rx * 0.6, y - ry * 2.2 - ((t * 0.5) % 0.1), x - rx * 0.2, y - ry * 2.6); g.lineTo(x, y - ry); g.fill(); }
    }
    // brows
    const browY = ey + eyeR * 1.45, bw = eyeR * (S.brows === "bushy" ? 1.15 : 0.9), bt = S.brows === "bushy" ? 0.04 : S.brows === "thick" ? 0.026 : 0.016;
    const tiltB = { angry: 0.45, determined: 0.25, suspicious: 0.2, sad: -0.4, worried: -0.45, scared: -0.35, tears: -0.45, cry: -0.45, surprised: 0, shocked: 0, smug: 0.12, happy: -0.05 }[ex] ?? 0;
    const lift = ["surprised", "shocked", "amazed", "scared"].includes(ex) ? eyeR * 0.6 : 0;
    for (const s of [-1, 1]) { const x = fx + s * sp; g.strokeStyle = S.brows === "bushy" ? S.mustache || S.hairC : shade(S.hairC || INK, 0.8); g.lineWidth = bt; g.lineCap = "round";
      g.beginPath(); g.moveTo(x - s * bw * 0.9, browY + lift - s * 0 + tiltB * bw * 0.6); g.quadraticCurveTo(x, browY + lift + bw * 0.25, x + s * bw * 0.9, browY + lift - tiltB * bw * 0.4 + 0.004); g.stroke();
      if (S.brows === "bushy") { g.strokeStyle = INK; g.lineWidth = 0.008; g.stroke(); } }
    // nose
    const nx = fx + turn * R * 0.28, ny = ey - R * 0.2;
    if (S.nose === "big") ell(g, nx, ny, R * 0.16, R * 0.13, shade(S.skin, 0.92), 0.014); else { g.strokeStyle = shade(S.skin, 0.62); g.lineWidth = 0.014; g.beginPath(); g.arc(nx + turn * 0.01, ny, R * 0.07, Math.PI * 0.15 + (turn > 0 ? -0.6 : 0.6), Math.PI * 0.85 + (turn > 0 ? -0.6 : 0.6)); g.stroke(); }
    // mouth
    const mx = fx + turn * R * 0.18, my = cy - R * 0.5, mw = R * 0.3;
    drawMouth(g, S, ex, talk, mx, my, mw, t);
    if (S.mustache) { const mm = S.mustache, lift2 = talk * 0.02; g.fillStyle = mm; g.strokeStyle = INK; g.lineWidth = 0.012;
      g.beginPath(); g.moveTo(mx, my + R * 0.22 + lift2); for (const s of [1, -1]) { g.bezierCurveTo(mx + s * R * 0.2, my + R * 0.32 + lift2, mx + s * R * 0.55, my + R * 0.2 + lift2, mx + s * R * 0.58, my + R * 0.02 + lift2); g.bezierCurveTo(mx + s * R * 0.45, my - R * 0.02 + lift2, mx + s * R * 0.2, my + R * 0.04 + lift2, mx, my + R * 0.12 + lift2); } g.fill(); g.stroke(); }
    if (S.hair === "sides" || S.hair === "bald") drawHair(g, S, C, R, turn, false, "over", t);
    else drawHair(g, S, C, R, turn, false, "over", t);
    if (hatOff < 1) { g.save(); g.translate(0, hatOff * 0.6); g.globalAlpha = 1 - hatOff * 0.3; drawHat(g, S, C, R, turn, false, p); g.restore(); }
    g.restore();
  }

  // the thirteenth camper's face: black eyes with a pin-prick of light, no brows, a smile far too wide; 'scream' opens it
  function creepyFace(g, S, p, [cx, cy], R, turn, t) {
    const ex = p.expr || "smile", scream = ex === "scream", fx = cx + turn * R * 0.5, ey = cy + R * 0.12, sp = R * 0.37 * (1 - Math.abs(turn) * 0.3);
    const look = p.look || [0, 0], big = scream ? 1.35 : 1;
    for (const s of [-1, 1]) { const x = fx + s * sp;
      ell(g, x, ey - R * 0.04, R * 0.24 * big, R * 0.3 * big, "rgba(70,55,85,0.28)", 0);
      ell(g, x, ey, R * 0.15 * big, R * 0.21 * big, "#07050a", 0.012);
      ell(g, x + look[0] * R * 0.05 - R * 0.03, ey + R * 0.07 + look[1] * R * 0.04, R * 0.024, R * 0.024, "#ffffff", 0); }
    const my = cy - R * 0.45, mw = R * 0.66;
    if (scream) { ell(g, fx, my - R * 0.25, R * 0.36, R * 0.62, "#0a0508", 0.016); ell(g, fx, my - R * 0.5, R * 0.18, R * 0.25, "#3a0a12", 0); return; }
    const open = clamp(p.talk ?? 0) * 0.1;
    g.beginPath(); g.moveTo(fx - mw, my + R * 0.16); g.quadraticCurveTo(fx, my - R * 0.42 - open, fx + mw, my + R * 0.16); g.quadraticCurveTo(fx, my - R * 0.12, fx - mw, my + R * 0.16); g.closePath();
    g.fillStyle = "#2a0a10"; g.fill(); g.save(); g.clip(); g.fillStyle = "#f4f0e4"; g.fillRect(fx - mw, my - R * 0.2, mw * 2, R * 0.12);
    g.strokeStyle = INK; g.lineWidth = 0.007; g.beginPath(); for (let k = -6; k <= 6; k++) { g.moveTo(fx + k * mw / 7, my - R * 0.3); g.lineTo(fx + k * mw / 7, my - R * 0.06); } g.stroke(); g.restore();
    g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.moveTo(fx - mw, my + R * 0.16); g.quadraticCurveTo(fx, my - R * 0.42 - open, fx + mw, my + R * 0.16); g.quadraticCurveTo(fx, my - R * 0.12, fx - mw, my + R * 0.16); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx + s * mw, my + R * 0.16); g.lineTo(fx + s * (mw + R * 0.06), my + R * 0.24); g.stroke(); }
  }
  function drawMouth(g, S, ex, talk, x, y, w, t) {
    g.strokeStyle = INK; g.lineWidth = 0.016; g.lineCap = "round";
    const open = talk > 0.05 ? talk : ({ shocked: 0.8, surprised: 0.55, scared: 0.45, cheer: 0.85, laugh: 0.8, amazed: 0.6, cry: 0.4 }[ex] || 0);
    if (open > 0) { const happy = ["cheer", "laugh", "happy", "grin"].includes(ex);
      g.beginPath(); if (happy) { g.moveTo(x - w * 0.8, y + 0.01); g.quadraticCurveTo(x, y + 0.02, x + w * 0.8, y + 0.01); g.quadraticCurveTo(x, y - w * 1.6 * open - 0.01, x - w * 0.8, y + 0.01); }
      else g.ellipse(x, y - w * 0.3 * open, w * (0.38 + 0.2 * open), w * (0.18 + 0.55 * open), 0, 0, TAU);
      g.fillStyle = "#5a1e2a"; g.fill(); g.save(); g.clip(); ell(g, x, y - w * 1.3 * open, w * 0.5, w * 0.35, "#e8707a", 0); if (happy) { g.fillStyle = "#fff"; g.fillRect(x - w * 0.7, y - 0.012, w * 1.4, 0.025); } g.restore(); g.stroke(); return; }
    g.beginPath();
    if (["happy", "grin", "smug", "shy"].includes(ex)) { const k = ex === "smug" ? 0.6 : 1; g.moveTo(x - w * 0.7 * k, y + 0.012); g.quadraticCurveTo(x + (ex === "smug" ? w * 0.3 : 0), y - w * 0.55, x + w * 0.8, y + 0.02 + (ex === "smug" ? 0.02 : 0)); }
    else if (["sad", "worried", "tears", "scared"].includes(ex)) { g.moveTo(x - w * 0.55, y - 0.012); g.quadraticCurveTo(x, y + w * 0.38, x + w * 0.55, y - 0.012); }
    else if (["angry", "determined", "suspicious", "bored"].includes(ex)) { g.moveTo(x - w * 0.5, y); g.lineTo(x + w * 0.5, y - (ex === "suspicious" ? 0.012 : 0)); }
    else if (ex === "whistle") { ell(g, x + 0.01, y, w * 0.18, w * 0.2, "#5a1e2a", 0.014); return; }
    else { g.moveTo(x - w * 0.45, y + 0.006); g.quadraticCurveTo(x, y - w * 0.22, x + w * 0.45, y + 0.006); }
    g.stroke();
  }

  function drawHair(g, S, [cx, cy], R, turn, back, layer, t) {
    const c = S.hairC, st = S.hair; if (!st) return;
    const blobs = (list) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 0.016; for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); } for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r - 0.008, 0, TAU); g.fill(); } };
    const ox = -turn * R * 0.2;
    if (st === "puffs") {
      if (layer === "under") { const bounce = Math.sin(t * 6) * 0.004; blobs([[cx - R * 1.0 + ox, cy + R * 0.55 + bounce, R * 0.42], [cx + R * 1.0 + ox, cy + R * 0.55 - bounce, R * 0.42]]); return; }
      if (layer === "over") { g.save(); g.beginPath(); g.ellipse(cx, cy, R * 1.02, R * 0.98, 0, 0, TAU); g.clip(); g.fillStyle = c;
        if (back) { g.fillRect(cx - R * 2, cy - R * 0.72, R * 4, R * 3); g.strokeStyle = shade(c, 0.8); g.lineWidth = 0.012; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(cx + k * R * 0.3, cy + R * 0.7); g.quadraticCurveTo(cx + k * R * 0.38, cy, cx + k * R * 0.3, cy - R * 0.6); g.stroke(); } } else { g.beginPath(); g.moveTo(cx - R * 1.1, cy + R * 0.1); for (let k = 0; k <= 6; k++) { const x = cx - R * 1.05 + (k / 6) * R * 2.1 + turn * R * 0.25; g.quadraticCurveTo(x - R * 0.12, cy + R * (k % 2 ? 0.45 : 0.62), x, cy + R * 0.48 + (k % 2) * 0.03); } g.lineTo(cx + R * 1.2, cy + R * 1.2); g.lineTo(cx - R * 1.2, cy + R * 1.2); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.014; g.stroke(); }
        g.restore(); g.beginPath(); g.ellipse(cx, cy, R, R * 0.96, 0, 0, TAU); g.strokeStyle = INK; g.lineWidth = 0.016; g.stroke(); }
      return;
    }
    if (st === "sides") { if (layer !== "over") return; g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 0.014;
      for (const s of [-1, 1]) { if (!back && Math.abs(turn) > 0.5 && Math.sign(turn) === s) continue; const x = cx + s * R * (0.86 - Math.abs(turn) * 0.3) - turn * R * 0.3; g.beginPath(); g.ellipse(x, cy + R * 0.12, R * 0.2, R * 0.32, s * 0.2, 0, TAU); g.fill(); g.stroke(); }
      if (back) { g.beginPath(); g.ellipse(cx, cy - R * 0.1, R * 0.9, R * 0.45, 0, 0, Math.PI); g.fill(); }
      g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.ellipse(cx - R * 0.35 + ox, cy + R * 0.62, R * 0.2, R * 0.1, -0.4, 0, TAU); g.fill(); return; }
    if (st === "bald") { if (layer !== "over") return; g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.ellipse(cx - R * 0.35 + ox, cy + R * 0.62, R * 0.2, R * 0.1, -0.4, 0, TAU); g.fill(); return; }
    if (layer === "back") { // long hair / bob hangs behind the body
      g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 0.016; g.beginPath(); const len = st === "long" ? R * 2.4 : R * 1.15;
      g.moveTo(cx - R * 1.05, cy + R * 0.2); g.quadraticCurveTo(cx - R * 1.15, cy - len * 0.7, cx - R * 0.8, cy - len); g.lineTo(cx + R * 0.8, cy - len); g.quadraticCurveTo(cx + R * 1.15, cy - len * 0.7, cx + R * 1.05, cy + R * 0.2); g.closePath(); g.fill(); g.stroke(); return; }
    if (layer === "under") { if (st === "bun") blobs([[cx + ox * 0.5, cy + R * 1.08, R * 0.38]]); if (st === "curly") blobs([[cx - R * 0.8, cy + R * 0.5, R * 0.35], [cx + R * 0.8, cy + R * 0.5, R * 0.35], [cx, cy + R * 0.85, R * 0.42], [cx - R * 0.45, cy + R * 0.8, R * 0.38], [cx + R * 0.45, cy + R * 0.8, R * 0.38]]); return; }
    // the hair cap over the top of the head
    g.save(); g.beginPath(); g.ellipse(cx, cy, R * 1.03, R * 0.99, 0, 0, TAU); g.clip(); g.fillStyle = c;
    const line = back ? -R * 0.68 : st === "spiky" ? R * 0.45 : st === "short" ? R * 0.5 : R * 0.4;
    g.beginPath(); g.moveTo(cx - R * 1.2, cy + line); if (back) g.lineTo(cx + R * 1.2, cy + line);
    else if (st === "spiky") { for (let k = 0; k <= 5; k++) g.lineTo(cx - R * 1.1 + k * R * 0.44 + ox, cy + line + (k % 2 ? 0.06 : -0.02)); }
    else { g.quadraticCurveTo(cx - R * 0.2 + turn * R * 0.5, cy + line - R * 0.25, cx + R * 0.35 + turn * R * 0.4, cy + line + R * 0.05); g.quadraticCurveTo(cx + R * 0.8, cy + line - R * 0.1, cx + R * 1.2, cy + line - R * 0.35); }
    g.lineTo(cx + R * 1.2, cy + R * 1.3); g.lineTo(cx - R * 1.2, cy + R * 1.3); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.014; g.stroke();
    if (st === "bob" || st === "long") { g.fillRect(cx - R * 1.2, cy - R * 0.6, R * 0.25, R * 1.2); g.fillRect(cx + R * 0.95, cy - R * 0.6, R * 0.25, R * 1.2); }
    g.restore(); g.beginPath(); g.ellipse(cx, cy, R, R * 0.96, 0, 0, TAU); g.strokeStyle = INK; g.lineWidth = 0.016; g.stroke();
    if (st === "spiky") { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 0.014; for (let k = 0; k < 4; k++) { const x = cx - R * 0.6 + k * R * 0.4 + ox; g.beginPath(); g.moveTo(x - 0.05, cy + R * 0.85); g.lineTo(x, cy + R * 1.18 + (k % 2) * 0.03); g.lineTo(x + 0.05, cy + R * 0.85); g.fill(); g.stroke(); } }
  }

  function drawHat(g, S, [cx, cy], R, turn, back, p) {
    const k = S.hat; if (!k) return; const ox = turn * R * 0.1, col = S.hatC;
    g.strokeStyle = INK; g.lineWidth = 0.016; g.lineJoin = "round";
    if (k === "paper") { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(cx - R * 0.95 + ox, cy + R * 0.55); g.lineTo(cx + R * 0.95 + ox, cy + R * 0.55); g.lineTo(cx + R * 0.75 + ox, cy + R * 1.05); g.quadraticCurveTo(cx + ox, cy + R * 1.35, cx - R * 0.75 + ox, cy + R * 1.05); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - R * 0.9 + ox, cy + R * 0.68); g.lineTo(cx + R * 0.9 + ox, cy + R * 0.68); g.strokeStyle = "rgba(0,0,0,0.15)"; g.stroke(); return; }
    if (k === "witch") { const c = col || "#3a2458"; g.fillStyle = c; g.beginPath(); g.ellipse(cx + ox, cy + R * 0.78, R * 1.5, R * 0.22, 0, 0, TAU); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - R * 0.72 + ox, cy + R * 0.82); g.quadraticCurveTo(cx - R * 0.2 + ox, cy + R * 1.6, cx + R * 0.15 + ox, cy + R * 2.3); g.quadraticCurveTo(cx + R * 0.55 + ox, cy + R * 2.15, cx + R * 0.75 + ox, cy + R * 2.0); g.quadraticCurveTo(cx + R * 0.45 + ox, cy + R * 1.4, cx + R * 0.72 + ox, cy + R * 0.82); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#ff8a2a"; g.fillRect(cx - R * 0.7 + ox, cy + R * 0.86, R * 1.4, R * 0.17); g.fillStyle = "#ffd23d"; g.fillRect(cx - R * 0.12 + ox, cy + R * 0.84, R * 0.24, R * 0.21); return; }
    if (k === "top") { g.fillStyle = "#1e1a24"; g.beginPath(); g.ellipse(cx + ox, cy + R * 0.78, R * 1.05, R * 0.16, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.roundRect(cx - R * 0.6 + ox, cy + R * 0.78, R * 1.2, R * 1.05, 0.02); g.fill(); g.stroke(); g.fillStyle = "#e83a4a"; g.fillRect(cx - R * 0.6 + ox, cy + R * 0.86, R * 1.2, R * 0.16); return; }
    if (k === "cowboy") { const c = col || "#8a5a2e"; g.fillStyle = c; g.beginPath(); g.moveTo(cx - R * 1.45 + ox, cy + R * 0.8); g.quadraticCurveTo(cx + ox, cy + R * 0.5, cx + R * 1.45 + ox, cy + R * 0.8); g.quadraticCurveTo(cx + ox, cy + R * 0.62, cx - R * 1.45 + ox, cy + R * 0.8); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - R * 0.7 + ox, cy + R * 0.7); g.bezierCurveTo(cx - R * 0.75 + ox, cy + R * 1.45, cx + R * 0.75 + ox, cy + R * 1.45, cx + R * 0.7 + ox, cy + R * 0.7); g.closePath(); g.fill(); g.stroke(); g.fillStyle = shade(c, 0.6); g.fillRect(cx - R * 0.7 + ox, cy + R * 0.72, R * 1.4, R * 0.12); return; }
    if (k === "cap") { const c = col || "#e83a4a"; g.fillStyle = c; g.beginPath(); g.ellipse(cx + ox, cy + R * 0.55, R * 1.0, R * 0.62, 0, Math.PI, 0, true); g.fill(); g.stroke(); g.beginPath(); g.ellipse(cx + (back ? -1 : 1) * Math.sign(turn || 1) * R * (0.4 + Math.abs(turn) * 0.6) + ox, cy + R * 0.55, R * 0.7, R * 0.12, 0, 0, TAU); g.fill(); g.stroke(); return; }
    if (k === "beanie") { const c = col || "#3a8ee8"; g.fillStyle = c; g.beginPath(); g.ellipse(cx + ox, cy + R * 0.45, R * 1.03, R * 0.75, 0, Math.PI, 0, true); g.fill(); g.stroke(); g.fillStyle = shade(c, 0.8); g.beginPath(); g.roundRect(cx - R * 1.05 + ox, cy + R * 0.35, R * 2.1, R * 0.22, 0.02); g.fill(); g.stroke(); ell(g, cx + ox, cy + R * 1.25, R * 0.16, R * 0.16, "#fff"); return; }
    if (k === "bucket") { const c = col || "#f2c23a"; g.fillStyle = c; g.beginPath(); g.moveTo(cx - R * 1.25 + ox, cy + R * 0.55); g.lineTo(cx + R * 1.25 + ox, cy + R * 0.55); g.lineTo(cx + R * 0.8 + ox, cy + R * 1.15); g.lineTo(cx - R * 0.8 + ox, cy + R * 1.15); g.closePath(); g.fill(); g.stroke(); return; }
    if (k === "hood") { const c = S.raincoat || col; g.fillStyle = c;
      if (back) { g.beginPath(); g.ellipse(cx, cy - R * 0.02, R * 1.16, R * 1.12, 0, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = shade(c, 0.7); g.lineWidth = 0.01; g.beginPath(); g.moveTo(cx, cy + R * 1.05); g.quadraticCurveTo(cx + R * 0.1, cy, cx, cy - R * 0.9); g.stroke(); }
      else { const ox = turn * R * 0.35; g.beginPath(); g.ellipse(cx, cy - R * 0.02, R * 1.16, R * 1.12, 0, 0, TAU); g.ellipse(cx + ox, cy - R * 0.08, R * 0.86, R * 0.9, 0, 0, TAU, true); g.fill("evenodd"); g.stroke();
        g.beginPath(); g.ellipse(cx + ox, cy - R * 0.08, R * 0.86, R * 0.9, 0, 0, TAU); g.strokeStyle = shade(c, 0.6); g.lineWidth = 0.02; g.stroke(); } }
  }

  function drawProp(g, prop, h, ang, t) {
    g.lineWidth = 0.012; g.strokeStyle = INK;
    if (prop === "bone") { g.save(); g.translate(h[0], h[1] + 0.04); g.rotate(0.5); g.fillStyle = "#fbf4e2"; g.beginPath(); g.roundRect(-0.08, -0.018, 0.16, 0.036, 0.01); g.fill(); g.stroke(); for (const s of [-1, 1]) for (const u of [-1, 1]) ell(g, s * 0.085, u * 0.02, 0.026, 0.026, "#fbf4e2", 0.012); g.fillStyle = "#fbf4e2"; g.fillRect(-0.08, -0.016, 0.16, 0.032); g.restore(); return; }
    if (prop === "muffin") { g.fillStyle = "#e86a8a"; g.beginPath(); g.moveTo(h[0] - 0.05, h[1] + 0.06); g.lineTo(h[0] + 0.05, h[1] + 0.06); g.lineTo(h[0] + 0.035, h[1] - 0.01); g.lineTo(h[0] - 0.035, h[1] - 0.01); g.closePath(); g.fill(); g.stroke(); ell(g, h[0], h[1] + 0.08, 0.062, 0.042, "#c8823a", 0.012); ell(g, h[0] + 0.01, h[1] + 0.1, 0.012, 0.012, "#e83a4a", 0); return; }
    if (prop === "lunchbox") { g.fillStyle = "#e84a5a"; g.beginPath(); g.roundRect(h[0] - 0.12, h[1] - 0.1, 0.24, 0.17, 0.02); g.fill(); g.stroke(); g.fillStyle = "#ffd23d"; g.fillRect(h[0] - 0.09, h[1] - 0.06, 0.18, 0.05); g.strokeStyle = INK; g.beginPath(); g.arc(h[0], h[1] + 0.07, 0.04, Math.PI, 0); g.stroke(); return; }
    if (prop === "pie") { ell(g, h[0], h[1] + 0.02, 0.15, 0.04, "#f4f4f0", 0.012); g.fillStyle = "#d89a4a"; g.beginPath(); g.ellipse(h[0], h[1] + 0.045, 0.12, 0.05, 0, Math.PI, 0); g.lineTo(h[0] + 0.12, h[1] + 0.03); g.ellipse(h[0], h[1] + 0.03, 0.12, 0.035, 0, 0, Math.PI); g.fill(); g.stroke();
      g.strokeStyle = "#a8682a"; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(h[0] + k * 0.04, h[1] + 0.07); g.lineTo(h[0] + k * 0.04 + 0.02, h[1] + 0.035); g.stroke(); } return; }
    if (prop === "slice") { g.fillStyle = "#d89a4a"; g.beginPath(); g.moveTo(h[0] - 0.07, h[1] + 0.02); g.lineTo(h[0] + 0.08, h[1] + 0.07); g.lineTo(h[0] + 0.08, h[1] + 0.0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#c83a4a"; g.fillRect(h[0] + 0.02, h[1] + 0.005, 0.055, 0.025); return; }
    if (prop === "candy") { g.save(); g.translate(h[0], h[1] + 0.05); g.rotate(ang * 0.15 - 0.2); g.fillStyle = "#6a3a9a"; g.beginPath(); g.roundRect(-0.13, -0.045, 0.26, 0.09, 0.012); g.fill(); g.stroke(); g.fillStyle = "#ffd23d"; g.fillRect(-0.07, -0.03, 0.14, 0.06); g.fillStyle = "#e83a4a"; g.font = "900 0.045px Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.scale(1, -1); g.fillText("YUM", 0, 0.004); g.restore(); return; }
    if (prop === "flour") { // a paper sack of flour (a blue band, a white puff at the open top)
      g.fillStyle = "#f4ecd8"; g.beginPath(); g.moveTo(h[0] - 0.08, h[1] - 0.04); g.lineTo(h[0] + 0.08, h[1] - 0.04); g.lineTo(h[0] + 0.095, h[1] + 0.2); g.lineTo(h[0] - 0.095, h[1] + 0.2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#3a6ec8"; g.fillRect(h[0] - 0.088, h[1] + 0.04, 0.176, 0.05); ell(g, h[0], h[1] + 0.22, 0.09, 0.035, "#ffffff", 0.008); ell(g, h[0] + 0.04, h[1] + 0.25, 0.04, 0.03, "#ffffff", 0); }
    if (prop === "bowl") { g.fillStyle = "#ff8a2a"; g.beginPath(); g.ellipse(h[0], h[1] + 0.06, 0.17, 0.05, 0, 0, TAU); g.fill(); g.stroke(); for (const [x, y, c2] of [[-0.08, 0.08, "#e83a4a"], [0, 0.1, "#3ac6c6"], [0.08, 0.08, "#ffd23d"], [-0.03, 0.095, "#9a5ae8"], [0.05, 0.1, "#4ac86a"]]) ell(g, h[0] + x, h[1] + y, 0.03, 0.022, c2, 0.008);
      g.fillStyle = "#ff8a2a"; g.beginPath(); g.moveTo(h[0] - 0.17, h[1] + 0.06); g.quadraticCurveTo(h[0], h[1] - 0.12, h[0] + 0.17, h[1] + 0.06); g.closePath(); g.fill(); g.stroke(); return; }
    if (prop === "pail") { g.fillStyle = "#ff8a2a"; ell(g, h[0], h[1] - 0.1, 0.1, 0.09, "#ff8a2a", 0.012); g.fillStyle = INK; g.beginPath(); g.moveTo(h[0] - 0.05, h[1] - 0.08); g.lineTo(h[0] - 0.02, h[1] - 0.06); g.lineTo(h[0] - 0.05, h[1] - 0.05); g.fill(); g.beginPath(); g.moveTo(h[0] + 0.05, h[1] - 0.08); g.lineTo(h[0] + 0.02, h[1] - 0.06); g.lineTo(h[0] + 0.05, h[1] - 0.05); g.fill();
      g.beginPath(); g.moveTo(h[0] - 0.05, h[1] - 0.13); g.lineTo(h[0] + 0.05, h[1] - 0.13); g.lineTo(h[0], h[1] - 0.15); g.fill(); g.strokeStyle = INK; g.beginPath(); g.moveTo(h[0] - 0.08, h[1] - 0.06); g.quadraticCurveTo(h[0], h[1] + 0.03, h[0] + 0.08, h[1] - 0.06); g.stroke(); return; }
    if (prop === "coffee") { g.fillStyle = "#f4f0e8"; g.beginPath(); g.moveTo(h[0] - 0.04, h[1] + 0.1); g.lineTo(h[0] + 0.04, h[1] + 0.1); g.lineTo(h[0] + 0.03, h[1] - 0.02); g.lineTo(h[0] - 0.03, h[1] - 0.02); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#8a5a3a"; g.fillRect(h[0] - 0.038, h[1] + 0.03, 0.076, 0.03); g.fillStyle = "#3a2a24"; g.fillRect(h[0] - 0.045, h[1] + 0.095, 0.09, 0.02); return; }
    if (prop === "phone") { g.fillStyle = "#2a2a34"; g.beginPath(); g.roundRect(h[0] - 0.035, h[1] - 0.02, 0.07, 0.13, 0.012); g.fill(); g.stroke(); g.fillStyle = "#6ad0ff"; g.fillRect(h[0] - 0.026, h[1] - 0.008, 0.052, 0.1); return; }
    if (prop === "yoyo") { g.strokeStyle = INK; g.lineWidth = 0.006; g.beginPath(); g.moveTo(h[0], h[1]); const yy = h[1] - 0.18 - Math.sin(t * 6) * 0.08; g.lineTo(h[0], yy); g.stroke(); ell(g, h[0], yy, 0.045, 0.045, "#3ae86a", 0.012); return; }
    if (prop === "magnifier") { g.save(); g.translate(h[0], h[1]); g.rotate(ang - Math.PI / 2 + 0.4); g.strokeStyle = INK; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.12); g.stroke(); g.strokeStyle = "#7a4a2a"; g.lineWidth = 0.018; g.stroke(); ell(g, 0, 0.19, 0.075, 0.075, "rgba(200,235,255,0.55)", 0.02); g.restore(); return; }
    if (prop === "game") { g.fillStyle = "#c8c8c0"; g.beginPath(); g.roundRect(h[0] - 0.06, h[1] - 0.06, 0.12, 0.19, 0.015); g.fill(); g.stroke(); g.fillStyle = "#8ab070"; g.fillRect(h[0] - 0.042, h[1] + 0.04, 0.084, 0.07); ell(g, h[0] + 0.03, h[1] - 0.025, 0.012, 0.012, "#c8323a", 0.006); ell(g, h[0] - 0.03, h[1] - 0.025, 0.014, 0.006, INK, 0); return; }
    if (prop === "coin") { ell(g, h[0], h[1] + 0.05, 0.035, 0.035, "#ffd23d", 0.012); g.fillStyle = "#e8a82a"; g.beginPath(); g.arc(h[0], h[1] + 0.05, 0.02, 0, TAU); g.fill(); return; }
    if (prop === "glass") { g.fillStyle = "rgba(200,235,255,0.75)"; g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.roundRect(h[0] - 0.04, h[1] - 0.01, 0.08, 0.13, 0.01); g.fill(); g.stroke(); return; }
    if (prop === "rag") { g.fillStyle = "#e8e0c8"; g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.moveTo(h[0] - 0.05, h[1]); g.quadraticCurveTo(h[0], h[1] + 0.05 + Math.sin(t * 8) * 0.01, h[0] + 0.06, h[1] - 0.02); g.lineTo(h[0] + 0.02, h[1] - 0.09); g.closePath(); g.fill(); g.stroke(); return; }
    if (prop === "flashlight") { g.save(); g.translate(h[0], h[1]); g.rotate(ang - Math.PI / 2); g.fillStyle = "#3a3a48"; g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.roundRect(-0.025, -0.02, 0.05, 0.16, 0.01); g.fill(); g.stroke(); ell(g, 0, 0.15, 0.035, 0.015, "#fff8c0", 0.01); g.restore(); return; }
    if (prop === "umbrella") { g.save(); g.translate(h[0], h[1]); g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.75); g.stroke(); g.fillStyle = "#3a8ee8"; g.beginPath(); g.moveTo(-0.45, 0.6); g.quadraticCurveTo(0, 1.05, 0.45, 0.6); for (let k = 3; k >= 0; k--) g.quadraticCurveTo(-0.45 + (k + 0.5) * 0.225, 0.66, -0.45 + k * 0.225, 0.6); g.fill(); g.stroke(); g.restore(); return; }
    if (prop === "cable") { g.strokeStyle = "#1a1a1a"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(h[0], h[1]); g.quadraticCurveTo(h[0] + 0.3, h[1] - 0.6, h[0] + 0.9, h[1] - 0.9); g.stroke(); ell(g, h[0], h[1] + 0.03, 0.025, 0.04, "#e83a4a", 0.01); return; }
    if (prop === "box") { g.fillStyle = "#c8a070"; g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.roundRect(h[0] - 0.2, h[1] - 0.05, 0.4, 0.28, 0.02); g.fill(); g.stroke(); g.fillStyle = "#e8d8b0"; g.fillRect(h[0] - 0.03, h[1] - 0.05, 0.06, 0.28); return; }
    if (prop === "backpack") return;
    if (prop === "cane") { g.strokeStyle = INK; g.lineWidth = 0.034; g.lineCap = "round"; g.beginPath(); g.moveTo(h[0] + 0.02, h[1]); g.lineTo(h[0] + 0.05, 0.0); g.stroke(); g.strokeStyle = "#7a4a2a"; g.lineWidth = 0.02; g.stroke();
      g.beginPath(); g.arc(h[0] - 0.02, h[1] + 0.01, 0.045, -0.2, Math.PI * 1.05, true); g.strokeStyle = INK; g.lineWidth = 0.034; g.stroke(); g.strokeStyle = "#7a4a2a"; g.lineWidth = 0.02; g.stroke(); return; }
    if (prop === "note") { g.save(); g.translate(h[0], h[1] + 0.04); g.rotate(ang * 0.2 - 0.15); g.fillStyle = "#ffe066"; g.strokeStyle = INK; g.lineWidth = 0.008; g.fillRect(-0.06, -0.04, 0.12, 0.12); g.strokeRect(-0.06, -0.04, 0.12, 0.12);
      g.strokeStyle = "rgba(40,40,90,0.7)"; g.lineWidth = 0.006; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-0.04, 0.05 - k * 0.03); g.lineTo(0.035 - (k === 2 ? 0.03 : 0), 0.05 - k * 0.03); g.stroke(); } g.restore(); return; }
    if (prop === "tophat") { g.save(); g.translate(h[0], h[1] + 0.05); g.fillStyle = "#1e1a24"; g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.ellipse(0, 0, 0.17, 0.03, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-0.1, 0, 0.2, 0.18, 0.01); g.fill(); g.stroke(); g.fillStyle = "#e83a4a"; g.fillRect(-0.1, 0.015, 0.2, 0.03); g.restore(); return; }
    if (prop === "ball") { ell(g, h[0], h[1] + 0.06, 0.09, 0.09, "#e8423a", 0.012); g.strokeStyle = "#fff"; g.lineWidth = 0.012; g.beginPath(); g.arc(h[0], h[1] + 0.06, 0.06, 0.4, 2.2); g.stroke(); return; }
  }

  // ---------------------------------------------------------------- the dog
  function drawDog(g, S, p) {
    const t = p.t, s = p.dir >= 0 ? 1 : -1, amt = p.amt ?? 0, ph = (p.walk ?? 0) * TAU, sit = p.sit ?? 0;
    g.save(); g.scale(s, 1);
    if (p.beg) { g.translate(-0.2, 0.04); g.rotate(p.beg * 0.95); g.translate(0.2, -0.04); }
    if (p.leap) { g.translate(0, p.leap * 0.55); g.rotate(p.leap * 0.32); }
    const c = S.coat, dk = shade(c, 0.78), bodyY = lerp(0.36, 0.3, sit) + Math.abs(Math.sin(ph)) * 0.02 * amt + (p.jump || 0);
    const leg = (x, i, front) => { const q = ph + i * Math.PI, sw = p.leap ? (front ? 0.9 : -0.9) * p.leap : Math.sin(q) * 0.45 * amt; const top = [x, bodyY - 0.02], len = front ? 0.3 : lerp(0.3, 0.12, sit);
      const foot = [x + Math.sin(sw) * len, Math.max(0.03, bodyY - Math.cos(sw) * len - (p.jump || 0)) - (p.jump || 0) * 0]; curve(g, top, [(top[0] + foot[0]) / 2 + 0.02, (top[1] + foot[1]) / 2], foot, 0.07, i ? dk : c); ell(g, foot[0] + 0.02, foot[1], 0.045, 0.028, i ? dk : c, 0.014); };
    leg(-0.22, 1, false); leg(0.2, 0, true);
    // tail
    const wag = Math.sin(t * (p.wag ?? 10)) * 0.5 * (p.wagAmt ?? 1);
    curve(g, [-0.3, bodyY + 0.06 - sit * 0.08], [-0.42, bodyY + 0.22], [-0.42 + Math.sin(wag) * 0.15, bodyY + 0.3 + Math.cos(wag) * 0.05 - (p.droop || 0) * 0.3], 0.06, c);
    ell(g, -0.02, bodyY + 0.05 - sit * 0.06, 0.34, 0.16, c, 0.016, sit * 0.5);
    g.save(); g.beginPath(); g.ellipse(-0.02, bodyY + 0.05 - sit * 0.06, 0.34, 0.16, sit * 0.5, 0, TAU); g.clip(); ell(g, 0.05, bodyY + 0.12, 0.12, 0.08, S.patch || shade(c, 0.9), 0); g.restore();
    leg(-0.18, 0, false); leg(0.24, 1, true);
    // head
    const bk = clamp(p.bark || 0), hx = 0.32, hy = bodyY + 0.24 + (p.nod || 0) * 0.04 + sit * 0.06 + bk * 0.02, tilt = (p.headTilt || 0) - bk * 0.3;
    g.save(); g.translate(hx, hy); g.rotate(-tilt);
    if (bk > 0) {   // barking: the jaw drops open (a dark mouth, a pink tongue, a lower jaw)
      g.save(); g.translate(0.02, -0.1); g.rotate(-0.6 * bk);
      g.fillStyle = "#5a1a24"; g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.moveTo(0, 0.03); g.lineTo(0.19, 0.03 + 0.11 * bk); g.lineTo(0.19, -0.01); g.quadraticCurveTo(0.1, -0.05, 0, -0.01); g.closePath(); g.fill(); g.stroke();
      ell(g, 0.1, -0.005, 0.05, 0.022, "#e8707a", 0.01);
      ell(g, 0.1, -0.03, 0.095, 0.03, shade(c, 1.05), 0.016);
      g.restore();
    }
    ell(g, 0.1, -0.075, 0.095, 0.065, shade(c, 1.05), 0.016);   // muzzle
    ell(g, 0, 0, 0.16, 0.15, c, 0.016);
    ell(g, 0.185, -0.045, 0.04, 0.032, INK, 0);   // nose
    const ex = p.expr || "neutral", blink = ((t + 1.3) % 3.1) < 0.1;
    if (blink || ex === "happy") { g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.arc(0.06, 0.04, 0.03, 0.2, Math.PI - 0.2); g.stroke(); }
    else { ell(g, 0.06, 0.04, 0.035, 0.042, "#fff", 0.012); ell(g, 0.07 + (p.look ? p.look[0] * 0.01 : 0), 0.035, 0.022, 0.026, INK, 0); ell(g, 0.078, 0.045, 0.008, 0.008, "#fff", 0); }
    if (ex === "suspicious" && !blink) { g.fillStyle = c; g.fillRect(0.01, 0.045, 0.1, 0.05); g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.moveTo(0.015, 0.048); g.lineTo(0.11, 0.042); g.stroke(); }
    if (p.coverEyes) { const k = p.coverEyes; ell(g, lerp(0.15, 0.06, k), lerp(-0.2, 0.04, k), 0.06, 0.05, c, 0.014, 0.4); }
    if (ex === "sad" || ex === "worried") { g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.moveTo(0.02, 0.1); g.lineTo(0.1, 0.08); g.stroke(); }
    if (p.talk || ex === "happy" || ex === "cheer") { g.fillStyle = "#e8707a"; g.beginPath(); g.ellipse(0.1, -0.12, 0.03, 0.05 + (p.talk || 0) * 0.03, 0.2, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.01; g.stroke(); }
    // ears flop
    const flop = Math.sin(t * 5) * 0.08 * (amt + 0.3) + (ex === "sad" ? 0.5 : 0);
    g.fillStyle = dk; g.strokeStyle = INK; g.lineWidth = 0.014; g.beginPath(); g.ellipse(-0.08, 0.02, 0.06, 0.14, 0.4 + flop, 0, TAU); g.fill(); g.stroke();
    if (p.tophat) { g.save(); g.translate(-0.01, 0.13); g.rotate(0.12); g.fillStyle = "#1e1a24"; g.strokeStyle = INK; g.lineWidth = 0.012; g.beginPath(); g.ellipse(0, 0, 0.15, 0.028, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-0.09, 0, 0.18, 0.17, 0.01); g.fill(); g.stroke(); g.fillStyle = "#e83a4a"; g.fillRect(-0.09, 0.012, 0.18, 0.028); g.restore(); }
    if (p.sunglasses) { g.fillStyle = "#111"; g.beginPath(); g.roundRect(0.0, 0.01, 0.13, 0.06, 0.02); g.fill(); g.strokeStyle = "#111"; g.lineWidth = 0.012; g.beginPath(); g.moveTo(0, 0.04); g.lineTo(-0.1, 0.06); g.stroke(); }
    g.restore();
    g.restore();
    T.headY = hy;
  }
  return T;
}

export const DOG = { kind: "dog", name: "biscuit", h: 0.6, hw: 0.3, coat: "#d9a066", patch: "#f2e0c4" };

// a comic speech bubble on the 2D overlay at a screen point (the tail points at it)
export function bubble(g, text, x, y, { a = 1, size = 64, color = "#ffffff", ink = "#2a1d2c", tail = 1 } = {}) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `900 ${size}px Nunito, sans-serif`;
  const w = g.measureText(text).width + size * 1.1, h = size * 1.6, bx = x - w / 2 + tail * w * 0.15, by = y - h - size * 0.9;
  const pop = 0.6 + 0.4 * Math.min(1, a * 1.4); g.translate(x, y); g.scale(pop, pop); g.translate(-x, -y);
  g.fillStyle = color; g.strokeStyle = ink; g.lineWidth = size * 0.11; g.lineJoin = "round";
  g.beginPath(); g.roundRect(bx, by, w, h, h * 0.45); g.moveTo(x + tail * size * 0.2, by + h - 2); g.lineTo(x, y - size * 0.2); g.lineTo(x + tail * size * 0.75, by + h - 2); g.fill(); g.stroke();
  g.fillStyle = color; g.fillRect(x + tail * size * 0.18 - (tail < 0 ? size * 0.6 : 0), by + h - size * 0.12, size * 0.62, size * 0.2);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, bx + w / 2, by + h / 2 + size * 0.05); g.restore();
}
