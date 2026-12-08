// LAST PARCEL. Forty seconds to noon, one parcel, and the whole town in the way. If it isn't in the post box when the
// clock tower strikes twelve, it doesn't go, and the big courier from the other post office is already halfway there on
// his bike. So the smallest courier in town skips the streets: tether a chimney post, swing, let go, next one. Through
// the washing (a pair of bloomers ends up on her head), through the pigeons, down the zip line over the river and right
// past him (the bloomers blow off onto his face: he rides into the river). She drops onto the café awning... which rips.
// No rope, no roof, nothing to catch. Except the clock tower's weathervane: one giant swing over the square and the
// parcel goes into the box as the bell strikes. Inside: a birthday cake. Well. It was a cake.
// End card: Tetherpost Express on Pulsebox (one button: hold to throw the tether at the anchor ringed in yellow, let go to fly).
// Made to be loud: cuts every second or two, impact frames (a white frame, a freeze, a shake), speed lines, slow motion,
// whip pans, crash zooms, a vertigo fall. Drawn people (paperfolk) in a cel-shaded 3D town (rooftown.js).
import * as THREE from "three";
import { createRooftown, makePigeon, setRod, groundAt, WATER, TOWER, SQ, STREET } from "../../sets/rooftown.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const ei = (k) => Math.pow(clamp(k), 2.2);
const GRAV = V(0, -9.8, 0);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const PIP = { ...BIG, h: 1.0, headR: 0.27, bw: 0.42, bh: 0.38, top: "#ffd36b", bottom: "#2a3a6a", split: 0.36, pattern: "buttons", patC: "#2a3a6a", belt: "#4a3020",
  hat: "cap", hatC: "#2a3a6a", band: "#ffd36b", hair: "ponytail", hairC: "#4a2a18", freckles: true, brows: "#3a2218" };
const BRUNO = { ...BIG, h: 1.5, headR: 0.31, bw: 0.72, bh: 0.64, top: "#c8323a", bottom: "#3a3a4a", split: 0.3, pattern: "buttons", patC: "#f2ece0", belt: "#2a2020",
  hat: "cap", hatC: "#c8323a", band: "#f2ece0", hair: "sides", hairC: "#2a2222", mustache: "#2a2222", brows: "#2a2222" };
const POSTIE = { ...BIG, h: 1.3, headR: 0.29, bw: 0.56, bh: 0.6, top: "#3a4a7a", bottom: "#2a2a3a", split: 0.3, pattern: "buttons", patC: "#ffd36b", belt: "#2a2020",
  hat: "bowler", hatC: "#2a2a3a", band: "#c8323a", hair: "sides", hairC: "#d8d4d0", mustache: "#d8d4d0", brows: "#c8c4c0", old: true };
const GRAN = { ...BIG, h: 1.12, headR: 0.29, bw: 0.52, bh: 0.62, top: "#8a6aa8", bottom: "#8a6aa8", split: 0, pattern: "apron", patC: "#f4efe4", apron: "#f4efe4",
  hat: "bonnet", hatC: "#f2e8d8", hair: "bun", hairC: "#e8e4e0", brows: "#c8c4c0", old: true };
const CLOTH = ["#2f6a4a", "#7a2a4a", "#c8963a", "#4a3a7a", "#a84a2a", "#2a5a7a", "#6a2a2a", "#3a6a6a", "#8a6aa8", "#4a7a3a"];
const FOLK = (i) => ({ ...BIG, h: 1.2 + (i % 3) * 0.06, headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: 0.6, top: CLOTH[i % CLOTH.length], bottom: i % 2 ? "#4a3a2a" : CLOTH[(i + 3) % CLOTH.length], split: i % 2 ? 0.28 : 0, pattern: ["vest", "buttons", "apron", "stripes", "plaid"][i % 5], patC: "#f2ece0", apron: "#f4efe4", belt: "#4a3020",
  hat: ["farmer", "none", "bonnet", "cap", "none", "boater", "bowler", "none", "chef", "none"][i % 10], hatC: ["#c9a560", "#000", "#f2e8d8", "#5a2a2a", "#000", "#e6cf8a", "#2a2a30", "#000", "#ffffff", "#000"][i % 10], band: "#8a2a2e",
  hair: ["sides", "bun", "long", "tuft", "curly", "none", "none", "ponytail", "sides", "bangs"][i % 10], hairC: ["#2a2222", "#cfcac6", "#6a3a22", "#2a2222", "#3a2a22", "#000", "#000", "#c8a050", "#5a3a22", "#2a2222"][i % 10],
  mustache: [null, null, null, "#3a2a22", null, "#6a6a6a", "#2a2222", null, "#8a8a8a", null][i % 10], brows: "#2a2222", old: i % 4 === 1 });

export async function makeShots(renderer, tl) {
  const G = await createRooftown();
  const add = (o) => { G.scene.add(o); return o; };
  // ---- props built here (then cel-shaded with the town)
  const tm = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  // the bike: two wheels, a red frame, a basket full of parcels
  const bike = new THREE.Group(); add(bike);
  { const red = tm(0xc8323a), blk = tm(0x1d1b1f), grey = tm(0x9a9aa0); const wheels = [];
    for (const x of [-0.62, 0.62]) { const w = new THREE.Group(); w.position.set(x, 0.42, 0); bike.add(w); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 20), blk));
      for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.74, 0.02), grey); s.rotation.z = i * Math.PI / 4; w.add(s); } wheels.push(w); }
    const r = (a, b) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), red); setRod(m, a, b); bike.add(m); };
    r(V(-0.62, 0.42, 0), V(-0.1, 0.45, 0)); r(V(-0.1, 0.45, 0), V(-0.22, 0.95, 0)); r(V(-0.22, 0.95, 0), V(0.42, 0.95, 0)); r(V(0.42, 0.95, 0), V(0.62, 0.42, 0)); r(V(-0.1, 0.45, 0), V(0.42, 0.95, 0)); r(V(0.42, 0.95, 0), V(0.5, 1.2, 0));
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), blk); hb.rotation.x = Math.PI / 2; hb.position.set(0.5, 1.22, 0); bike.add(hb);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.16), blk); seat.position.set(-0.24, 1.0, 0); bike.add(seat);
    const bas = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.5), tm(0xb8864a)); bas.position.set(0.78, 1.05, 0); bike.add(bas);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.26), tm(0xc89a5a)); p.position.set(0.72 + (i - 1) * 0.08, 1.3 + i * 0.14, (i - 1) * 0.06); p.rotation.y = i; bike.add(p); }
    bike.userData.wheels = wheels; }
  // the parcel (for the close shots), with twine and a label
  const mkParcel = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.26), tm(0xc89a5a)));
    const tw = tm(0xf4ecd8); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.03), tw)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.25, 0.27), tw));
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.004, 0.08), tm(0xf8f4ea)); lb.position.set(0.09, 0.122, 0.07); g.add(lb); const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.005, 0.04), tm(0xc8323a)); st.position.set(0.12, 0.124, 0.08); g.add(st); return g; };
  const parcel = add(mkParcel());
  // the cake: squashed flat, a lopsided candle still burning
  const cake = new THREE.Group(); add(cake);
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.07, 20), tm(0xf8d8e0)); base.scale.set(1.25, 1, 0.9); cake.add(base);
    const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.2, 0.02, 20), tm(0xffffff)); icing.position.y = 0.04; icing.scale.set(1.25, 1, 0.9); cake.add(icing);
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), tm([0xe8323a, 0x3a8ae8, 0xffd23d, 0x3ab85a][i % 4])); const a = i * 0.9; b.position.set(Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.13); cake.add(b); }
    const smear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), tm(0xf8d8e0)); smear.scale.set(1.6, 0.25, 0.8); smear.position.set(0.27, 0.0, 0.05); cake.add(smear);
    const cdl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), tm(0x5ab4e8)); cdl.position.set(0.02, 0.1, 0); cdl.rotation.z = 0.5; cake.add(cdl);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc040 })); fl.scale.set(1, 1.7, 1); fl.position.set(-0.012, 0.165, 0); fl.userData.noInk = true; cake.add(fl); cake.userData.flame = fl;
    const lid = new THREE.Group(); cake.add(lid); const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.5), tm(0xc89a5a)); box.position.y = -0.04; cake.add(box);
    for (const [x, z, w, d] of [[0, 0.25, 0.62, 0.01], [0, -0.25, 0.62, 0.01], [0.31, 0, 0.01, 0.5], [-0.31, 0, 0.01, 0.5]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), tm(0xc89a5a)); s.position.set(x, 0.03, z); cake.add(s); } }
  // pigeons
  const pigeons = Array.from({ length: 34 }, () => add(makePigeon()));
  // granny's balcony over the laundry street
  { const by = groundAt(-63, 0) + 5.0, wood = tm(0x6a4a2a), bz = -STREET + 0.55; const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.1), wood); f.position.set(-63, by - 0.08, bz); add(f);
    for (let i = 0; i <= 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), wood); b.position.set(-64.15 + i * 0.29, by + 0.35, bz + 0.52); add(b); }
    const rl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.1), wood); rl.position.set(-63, by + 0.72, bz + 0.52); add(rl); }
  // flying laundry: a pair of bloomers that sticks to her head, then flies off onto his face
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { reachA: 1, reachB: 1, ...o });
  const pip = mk(PIP, { res: 1.6 }), pipHi = mk(PIP, { res: 3.2 }), bruno = mk(BRUNO, { res: 1.6 }), brunoHi = mk(BRUNO, { res: 3 }), postie = mk(POSTIE, { res: 2.2 }), gran = mk(GRAN, { res: 1.6 });
  const folk = Array.from({ length: 12 }, (_, i) => mk(FOLK(i), { res: 1.0 }));
  // the tether: a dark rope (unit rods moved each frame), and a little bit of drawn energy where it bites
  const ropeM = new THREE.MeshBasicMaterial({ color: 0x3a2618 }), ropes = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), ropeM); m.userData.noInk = true; m.visible = false; G.scene.add(m); return m; });
  let nRope = 0; const rope = (a, b, w = 1) => { const m = ropes[nRope++]; if (!m) return; m.visible = true; setRod(m, a, b); m.scale.x = m.scale.z = w; };
  // a 3D pair of bloomers (white with red spots), and the cloud of washing
  const bloomers = G.lines[1].userData.items.find((m) => m.userData.base.kind === 1) || G.lines[1].userData.items[0];
  const allWash = G.lines.flatMap((l) => l.userData.items);
  const splash = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshToonMaterial({ color: 0xd8f0ff })); m.visible = false; G.scene.add(m); return m; });
  kit.onReset(() => { nRope = 0; ropes.forEach((m) => (m.visible = false)); bike.visible = false; parcel.visible = false; cake.visible = false; pigeons.forEach((p) => (p.visible = false)); splash.forEach((m) => (m.visible = false));
    allWash.forEach((m) => { const b = m.userData.base; m.position.copy(b.p); m.rotation.set(0, b.ry, 0); m.scale.setScalar(1); m.visible = true; }); G.awn.userData.set(0); G.clock(59); G.tower.userData.bell.rotation.set(0, 0, 0); hangs.length = 0; flyers.length = 0; });
  const POST = (o = {}) => ({ grade: { grain: 0.035, warm: o.warm ?? 0.35, ca: o.ca ?? 0.25 }, ...(o.dof ? o.dof : {}) });

  // ------------------------------------------------------------------ hanging and flying
  // hanging from a rope: both hands on it above her head; the drawn figure is tipped in the picture plane so the body
  // hangs straight down the rope as seen on screen (done after the camera is set, in the route update)
  const ARM_A = [2.84, 0.05], ARM_B = [2.88, 0.04], hangs = [], flyers = [];
  const shY = (S) => S.h - S.headR * 1.72 - S.bh - 0.02 + S.bh * 0.82;
  const reachOf = (S) => (S.h + 0.12 - shY(S)) / (-(Math.cos(ARM_A[0]) + Math.cos(ARM_B[0])) / 2 * 0.42 * S.bh - (Math.cos(ARM_A[0] + ARM_A[1]) + Math.cos(ARM_B[0] + ARM_B[1])) / 2 * 0.4 * S.bh);
  const handY = (c) => c.spec.h + 0.12;
  const hang = (c, hand, up, o = {}) => { hangs.push([c, hand.clone(), up.clone()]); const R = reachOf(c.spec); return P(c, { pos: hand.clone().add(V(0, -handY(c), 0)), dir: o.dir ?? 1, ...o, armA: o.oneHand ? o.armA ?? [1.9, 0.5] : ARM_A, armB: ARM_B, reachA: o.oneHand ? 1 : R, reachB: R }); };
  // flying free: the body leans into the direction of travel (as seen on screen) by `lean`, spinning adds `spin`
  const fly = (c, pos, vel, o = {}) => { flyers.push([c, pos.clone(), vel.clone(), o.lean ?? 0.8, o.spin ?? 0]); return P(c, { pos: pos.clone().add(V(0, -c.spec.h * 0.5, 0)), ...o }); };
  const fixRig = (set) => {
    const cam = set.camera; cam.updateMatrixWorld(true); const asp = cam.aspect || 9 / 16;
    kit.all.forEach((c) => { const b = c.group.children.find((m) => m.geometry && m.geometry.type === "CircleGeometry"); if (b) b.visible = true; });
    hangs.forEach(([c, hand, up]) => {
      const a = hand.clone().project(cam), b = up.clone().project(cam), ux = (b.x - a.x) * asp, uy = b.y - a.y, len = Math.hypot(ux, uy);
      const r = len > 0.004 ? Math.atan2(-ux, uy) : 0, hy = handY(c), th = c.card.rotation.y, xA = V(Math.cos(th), 0, -Math.sin(th));
      c.group.position.copy(hand).add(xA.multiplyScalar(hy * Math.sin(r))).add(V(0, -hy * Math.cos(r), 0)); c.card.rotation.z = r;
      const bl = c.group.children.find((m) => m.geometry && m.geometry.type === "CircleGeometry"); if (bl) bl.visible = false; });
    flyers.forEach(([c, pos, vel, lean, spin]) => {
      const a = pos.clone().project(cam), b = pos.clone().add(vel.clone().multiplyScalar(0.05)).project(cam), ux = (b.x - a.x) * asp, uy = b.y - a.y;
      let r = Math.hypot(ux, uy) > 1e-5 ? Math.atan2(-ux, uy) : 0; r = r * lean + spin; const hh = c.spec.h * 0.5, th = c.card.rotation.y, xA = V(Math.cos(th), 0, -Math.sin(th));
      c.group.position.copy(pos).add(xA.multiplyScalar(hh * Math.sin(r))).add(V(0, -hh * Math.cos(r), 0)); c.card.rotation.z = r;
      const bl = c.group.children.find((m) => m.geometry && m.geometry.type === "CircleGeometry"); if (bl) bl.visible = false; });
  };

  // ------------------------------------------------------------------ her route over the old town: swing, let go, swing
  // Each anchor (an iron post ringed in yellow on a ridge) swings her through an arc whose low point is over the middle
  // of the street, a few metres above the cobbles; she lets go on the way up and flies to the next one.
  const SW0 = -0.6, SW1 = 0.8, TS = 1.0, TF = 0.5, BOT = 6.8;
  const phiAt = (u) => lerp(SW0, SW1, (1 - Math.cos(Math.PI * clamp(u))) / 2);
  const segs = []; let T = 0;
  const anchorsR = G.route.filter(Boolean);
  const swingAt = (A, phi) => { const B = V(A.x, groundAt(A.x, 0) + BOT, 0), L = A.distanceTo(B), dn = B.clone().sub(A).normalize(); return A.clone().addScaledVector(V(1, 0, 0), Math.sin(phi) * L).addScaledVector(dn, Math.cos(phi) * L); };
  anchorsR.forEach((A, i) => {
    segs.push({ k: "swing", A, t0: T, t1: T + TS }); T += TS;
    const p0 = swingAt(A, SW1), p1 = i < anchorsR.length - 1 ? swingAt(anchorsR[i + 1], SW0) : G.ZIP_A.clone().lerp(G.ZIP_B, 0.05).add(V(0, -0.1, 0));
    const tf = i < anchorsR.length - 1 ? TF : 0.75, v = p1.clone().sub(p0).sub(GRAV.clone().multiplyScalar(0.5 * tf * tf)).divideScalar(tf);
    segs.push({ k: "fly", p0, v, t0: T, t1: T + tf, A, next: anchorsR[i + 1] }); T += tf;
  });
  const T_ZIP = T, TZ = 2.4; T += TZ;
  const zipU = (s) => lerp(0.05, 1, Math.pow(clamp(s / TZ), 1.5));
  const zipHand = (s) => G.ZIP_A.clone().lerp(G.ZIP_B, zipU(s)).add(V(0, -0.12, 0));
  // where she is at route time t: { hand, up (the anchor or cable), pos (body centre), vel, k }
  const at = (t) => {
    if (t >= T_ZIP) { const s = t - T_ZIP, h = zipHand(s), c = h.clone().add(V(0, 0.12, 0)); const h2 = zipHand(s + 0.02); return { k: "zip", hand: h, up: c, pos: h.clone().add(V(0, -0.6, 0)), vel: h2.sub(h).multiplyScalar(50) }; }
    const sg = segs.find((s) => t < s.t1) || segs[segs.length - 1];
    if (sg.k === "swing") { const u = clamp((t - sg.t0) / TS), phi = phiAt(u), h = swingAt(sg.A, phi), h2 = swingAt(sg.A, phiAt(u + 0.01)); return { k: "swing", hand: h, up: sg.A, pos: h.clone().add(V(0, -0.6, 0)), vel: h2.sub(h).multiplyScalar(100 / TS), u, A: sg.A }; }
    const s = t - sg.t0, p = sg.p0.clone().addScaledVector(sg.v, s).addScaledVector(GRAV, 0.5 * s * s); return { k: "fly", hand: p, pos: p.clone().add(V(0, -0.4, 0)), vel: sg.v.clone().addScaledVector(GRAV, s), u: s / (sg.t1 - sg.t0), A: sg.A, next: sg.next };
  };
  // put her on the route at time t (with the rope drawn when she is on one); o: expression etc.
  const courier = (t, c = pip, o = {}) => {
    const s = at(t);
    if (s.k === "swing") { rope(s.hand.clone().add(V(0, 0.05, 0)), s.up); hang(c, s.hand, s.up, { dir: 1, expr: o.expr ?? "determined", props: { A: "box" }, oneHand: true, armA: [2.2, 0.9], ...o }); }
    else if (s.k === "zip") { rope(s.hand, s.up, 0.8); hang(c, s.hand, s.up, { dir: 1, expr: o.expr ?? "laugh", props: { A: "box" }, oneHand: true, armA: [1.6, 0.4], ...o }); }
    else { const shoot = s.next && s.u > 0.55; if (shoot) { const k = clamp((s.u - 0.55) / 0.35); rope(s.hand, s.hand.clone().lerp(s.next, k)); }
      fly(c, s.pos, s.vel, { dir: 1, expr: o.expr ?? "grin", props: { A: "box" }, armA: [1.5, 0.3], armB: shoot ? [2.6, 0.05] : [2.2, -0.3], walk: t * 4, amt: 0.6, lean: 0.75, ...o }); }
    return s;
  };

  // ------------------------------------------------------------------ the loud bits: impacts, freezes, slow motion, speed lines
  // an impact at tH: one white frame, then a quick shake that dies away
  const impact = (lt, tH, big = 1) => { const d = lt - tH; if (d < 0) return { flash: 0, shake: 0 }; return { flash: d < 0.05 ? 0.9 * big : Math.max(0, 0.45 * big * (1 - (d - 0.05) / 0.18)), shake: big * 0.6 * Math.exp(-d * 7) * (d < 0.6 ? 1 : 0) }; };
  const shakeCam = (cam, amt, lt) => { if (amt <= 0) return; cam.position.x += Math.sin(lt * 71) * amt * 0.25; cam.position.y += Math.cos(lt * 63) * amt * 0.25; cam.rotateZ(Math.sin(lt * 57) * amt * 0.05); };
  // time remap: a freeze of `hold` seconds at tH (the impact frame holds), then on
  const freeze = (lt, tH, hold = 0.12) => (lt < tH ? lt : lt < tH + hold ? tH : lt - hold);
  // anime speed lines: thin wedges from the edges toward a centre (screen px), flickering each frame
  const speed = (k, cx = W / 2, cy = H / 2, lt = 0, col = "#ffffff") => kit.draw((g) => { if (k <= 0) return; const r = rng(1 + Math.floor(lt * 30) * 7); g.save(); g.fillStyle = col; g.globalAlpha = clamp(k) * 0.85;
    for (let i = 0; i < 70; i++) { const a = r() * TAU, r0 = 420 + r() * 420, w = 0.004 + r() * 0.012; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a - w) * 2400, cy + Math.sin(a - w) * 2400); g.lineTo(cx + Math.cos(a + w) * 2400, cy + Math.sin(a + w) * 2400); g.closePath(); g.fill(); } g.restore(); });
  // streaks: parallel motion lines across the frame (whip pans, the rush past)
  const streaks = (k, ang = 0, lt = 0, col = "#ffffff") => kit.draw((g) => { if (k <= 0) return; const r = rng(3 + Math.floor(lt * 30) * 5); g.save(); g.translate(W / 2, H / 2); g.rotate(ang); g.globalAlpha = clamp(k) * 0.8; g.fillStyle = col;
    for (let i = 0; i < 36; i++) { const y = (r() - 0.5) * 2400, x = (r() - 0.5) * 1600, l = 300 + r() * 900, w = 3 + r() * 9; g.fillRect(x - l / 2, y, l, w); } g.restore(); });
  // a big drawn sound word (BONG!, RIIIP!, SNAP!) that punches in
  const word = (p, text, k, fill = "#ffd23d", px = 170, rot = -0.12) => kit.draw((g) => { if (k <= 0 || k > 1) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.5 * eo(k * 4) - 0.1 * k; kit.ink(g, text, x, y, px * s, fill, rot, clamp((1 - k) * 4)); });
  const word2 = (x, y, text, k, fill = "#ffd23d", px = 170, rot = -0.12) => kit.draw((g) => { if (k <= 0 || k > 1) return; const s = 0.6 + 0.5 * eo(k * 4) - 0.1 * k; kit.ink(g, text, x, y, px * s, fill, rot, clamp((1 - k) * 4)); });
  // rings of sound off the bell
  const rings = (p, k) => kit.draw((g) => { if (k <= 0 || k >= 1) return; const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < 3; i++) { const u = clamp(k * 1.4 - i * 0.18); if (u <= 0 || u >= 1) continue; g.globalAlpha = (1 - u) * 0.9; g.lineWidth = 16; g.strokeStyle = "#1d1b1f"; g.beginPath(); g.arc(x, y, 80 + u * 700, 0, TAU); g.stroke(); g.lineWidth = 8; g.strokeStyle = "#ffd23d"; g.stroke(); } g.restore(); });
  // the countdown stamp in the corner: seconds to noon
  const clockStamp = (sec, k = 1) => kit.draw((g) => { if (k <= 0) return; const s = Math.max(0, sec); g.save(); g.globalAlpha = k; const x = W - 170, y = 190; g.beginPath(); g.arc(x, y, 104, 0, TAU); g.fillStyle = "#f8f0dc"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#1d1b1f"; g.stroke();
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, 86, -Math.PI / 2, -Math.PI / 2 - (s / 60) * TAU, true); g.closePath(); g.fillStyle = s < 10 ? "#e8504a" : "#ffd23d"; g.fill(); g.lineWidth = 6; g.stroke();
    kit.ink(g, String(Math.ceil(s)), x, y + 6, 92, "#ffffff", 0, 1); g.restore(); });
  // a crowd in the square
  const SQC = SQ.clone(); SQC.y = groundAt(SQ.x, SQ.z);
  const CROWD = [[-6, 9], [-4.2, 10.5], [-2.4, 9.2], [2.6, 9.6], [4.4, 10.8], [6.2, 9.4], [-7.5, 6], [8, 6.5], [-5, 12.6], [5.6, 12.8], [0.8, 11.6], [-1.2, 13.4]];
  const crowd = (lt, o = {}) => folk.forEach((c, i) => { const [dx, dz] = CROWD[i], p = SQC.clone().add(V(dx, 0, dz)); const ex = typeof o.expr === "function" ? o.expr(i) : o.expr;
    P(c, { pos: p, dir: dx < 0 ? 1 : -1, expr: ex ?? "surprised", armA: o.arms ? [2.7, 0.2] : [0.3, 0.3], armB: o.arms ? [2.7, 0.2] : [0.3, 0.3], bounce: o.jump ? Math.abs(Math.sin(lt * 8 + i)) * 0.08 : 0, crouch: o.duck ? 0.9 : 0, look: [0, o.up ? 1 : 0] }); });

  // ------------------------------------------------------------------ places
  const BOX = G.box.position.clone(), SLOT = BOX.clone().add(G.box.userData.slot);
  const VANE = G.tower.position.clone().add(V(0, G.tower.userData.top - 0.3, 0)), BELL = G.tower.position.clone().add(V(0, G.tower.userData.belfry - 0.8, 0)), FACE = G.tower.position.clone().add(V(0, 14.2, 3.3));
  const awnLand = G.AWN.clone().add(V(0, -0.42, 1.35));
  // the bike route: up the old-town street and over the bridge, always ahead of her
  const bikeAt = (x) => V(x, Math.abs(x) < 11.5 ? 1.2 : groundAt(x, 1.4), 1.4);
  const ride = (x, lt, c = bruno, o = {}) => { const p = bikeAt(x); bike.visible = true; bike.position.copy(p); bike.rotation.set(0, 0, o.tip ?? 0); bike.userData.wheels.forEach((w) => (w.rotation.z = -lt * 14));
    return P(c, { pos: p.clone().add(V(-0.12, 0.42, 0.02)), dir: 1, sit: 0.52, walk: lt * 7, amt: 0.9, expr: o.expr ?? "smug", armA: [1.35, 0.25], armB: [1.4, 0.2], ...o }); };
  // the pigeons sit along the ridge she flies through; they burst out from her path
  const PIG_T = segs.find((s) => s.k === "fly" && s.A === anchorsR[3]).t0 + 0.22;
  const PW = at(PIG_T).hand.clone(); PW.y -= 0.95;
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), new THREE.MeshBasicMaterial({ color: 0x2a2a30 })); setRod(wire, V(PW.x, PW.y, -STREET), V(PW.x + 0.3, PW.y, STREET)); G.scene.add(wire);
  for (const z of [-STREET, STREET]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), new THREE.MeshToonMaterial({ color: 0x2a2a30 })); br.position.set(PW.x + (z > 0 ? 0.3 : 0), PW.y, z * 0.95); G.scene.add(br); }
  const pigHome = (i) => { const r = rng(500 + i * 3), z = -STREET + 0.4 + (i / pigeons.length) * (2 * STREET - 0.8) + (r() - 0.5) * 0.15; return V(PW.x + 0.15 + (z / STREET) * 0.15, PW.y + 0.2 - Math.cos((z / STREET) * Math.PI / 2) * 0.12, z); };
  const pigeonsAt = (t, lt) => pigeons.forEach((g, i) => { const h = pigHome(i), d = t - PIG_T + 0.08, r = rng(900 + i * 7); g.visible = true;
    if (d < 0) { g.position.copy(h); g.rotation.set(0, (r() - 0.5) * 2 + Math.PI / 2, 0); g.userData.fold(); g.position.y += Math.abs(Math.sin(lt * 3 + i)) * 0.03; return; }
    const v = V((r() - 0.5) * 2, 0.6 + r() * 1.2, (r() - 0.5) * 2).normalize().multiplyScalar(5 + r() * 6); const p = h.clone().addScaledVector(v, d).add(V(0, 0.8 * d * d, 0));
    g.position.copy(p); g.rotation.set(0, Math.atan2(-v.z, v.x), -0.4); g.userData.flap(lt * 30 + i, 1); });
  // the washing: as she sweeps the low point under the laundry lines, everything she touches is flung along with her
  const LAUN_T = segs.find((s) => s.k === "swing" && s.A === anchorsR[2]).t0 + TS * 0.5;
  const washAt = (t) => { const q = at(t).hand; allWash.forEach((m, i) => { const b = m.userData.base, d = Math.abs(b.p.x - q.x) < 1.4 && b.p.distanceTo(q) < 3.2; if (m === bloomers) return;
    const hitT = LAUN_T + (b.p.x - at(LAUN_T).hand.x) / 12; const s = t - hitT; if (s < 0 || Math.abs(b.p.z - at(hitT).hand.z) > 2.6) return; const r = rng(77 + i);
    if (s > 1.1) { m.visible = false; return; } const v = V(6 + r() * 6, 2 + r() * 4, (r() - 0.5) * 6); m.position.copy(b.p).addScaledVector(v, s).add(V(0, -2.2 * s * s, 0)); m.rotation.set(s * (3 + r() * 5), b.ry + s * 4 * (r() - 0.5), s * (r() - 0.5) * 6); }); };
  const BL_T = LAUN_T + 0.05;   // when the bloomers land on her head

  window.__lp = { segs, at, anchorsR, T_ZIP, LAUN_T, PIG_T, G, groundAt };
  // the roof she starts on (just behind the first anchor)
  const START_X = anchorsR[0].x - 7, START = G.roofAt(START_X, -1) || G.spans[0][3];

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Forty seconds to noon. One parcel. And the whole town in her way. (mid-swing, mid-chaos: four cuts)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "h1", /^noon/i, 0.22) - 0.05, c2 = wordAt(sh, "h1", /^one/i, 0.42) - 0.05, c3 = wordAt(sh, "h1", /^and/i, 0.66) - 0.05; G.setMood("gold");
      if (lt < c1) {   // she swings straight at us out of the sun, lets go, and flies over the lens
        const t = segs[2].t0 + 0.3 + lt * 0.8, s = courier(t, pipHi, { expr: "grin" }); G.focus(s.hand, 25);
        aim(cam, V(s.pos.x - 4 - lt, s.pos.y - 1.2, 1.6), s.pos.clone().add(V(2.5, 0.6, 0)), lerp(50, 44, lt / c1));
        speed(0.6, ...kit.toScreen(s.pos), lt); const im = impact(lt, 0.02, 0.6); shakeCam(cam, im.shake + 0.2, lt);
        return { post: POST({ warm: 0.4 }), fx: { flash: im.flash, chroma: 0.4 } };
      }
      if (lt < c2) {   // crash zoom into the clock: the minute hand clunks onto 59
        const l = lt - c1, k = eo(l / 0.25); G.focus(FACE, 20); G.clock(lerp(58, 59, sm(0.12, 0.2, l)) + 0.0);
        aim(cam, FACE.clone().add(V(0.4, -1.6, lerp(22, 9, k))), FACE.clone().add(V(0, 0.2, 0)), lerp(40, 30, k)); const im = impact(l, 0.18, 0.8); shakeCam(cam, im.shake, lt);
        speed(1 - k + 0.2, W / 2, H * 0.45, lt); word(FACE.clone().add(V(0.6, -1.6, 0)), "CLUNK!", (l - 0.18) / 0.8, "#ffd23d", 150);
        return { post: POST({ warm: 0.3 }), fx: { flash: im.flash } };
      }
      if (lt < c3) {   // the parcel, gripped tight, the street rushing past far below (low: the parcel fills the frame)
        const l = lt - c2, t = segs[6].t0 + 0.35 + l * 0.6, s = courier(t, pipHi, { expr: "determined" }); G.focus(s.hand, 20);
        aim(cam, s.pos.clone().add(V(lerp(1.4, 1.1, l), lerp(-0.1, 0.1, l), 1.8)), s.pos.clone().add(V(0.1, 0.25, 0)), 38); shakeCam(cam, 0.15, lt);
        streaks(0.55, 0.15, lt); kit.sparkle(s.pos.clone().add(V(-0.1, 0.3, 0)), lt, 0.6, 90);
        return { post: POST({ warm: 0.4, dof: dofTo(s.pos, 0.003, 0.012) }) };
      }
      // whip out to the whole town: she's a dot over the roofs, the tower far off, pigeons bursting below her
      const l = lt - c3, k = eo(l / (D - c3)), t = segs[7].t0 + l * 0.9, s = courier(t, pip, { expr: "grin" }); G.focus(s.hand, 40);
      const tgt = s.pos.clone().lerp(V(10, 10, -8), 0.35 * k); aim(cam, s.pos.clone().add(V(lerp(-6, -13, k), lerp(4, 8, k), lerp(10, 17, k))), tgt, lerp(40, 48, k));
      pigeons.forEach((g, i) => { const r = rng(40 + i), d = l + 0.2; const p = s.pos.clone().add(V((r() - 0.5) * 3, -2 + d * (3 + r() * 3), (r() - 0.5) * 3)).add(V((r() - 0.5) * d * 7, 0, (r() - 0.5) * d * 7)); g.visible = i < 18; g.position.copy(p); g.rotation.y = r() * 6; g.userData.flap(lt * 30 + i); });
      streaks(clamp(1 - l / 0.25), 0.4, lt);
      return { post: POST({ warm: 0.4 }), fx: { flash: clamp(1 - l / 0.08) * 0.4 } };
    },

    // 2. If it's not in the post box when the bell strikes, it doesn't go.
    tower(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s1", /^bell/i, 0.45) - 0.1, c2 = wordAt(sh, "s1", /^it$/i, 0.72) - 0.08; G.setMood("gold"); G.clock(59);
      if (lt < c1) {   // the post box, low and heroic; the postmaster beside it with the key, checking his watch
        G.focus(BOX, 12); const k = ease(lt / c1);
        P(postie, { pos: BOX.clone().add(V(1.25, 0, 0.6)), dir: -1, expr: "smug", armB: [1.7, 1.1], armA: [0.4, 0.3], props: { B: "phone" }, phoneRot: 0.4 });
        aim(cam, BOX.clone().add(V(lerp(-1.4, -0.9, k), 0.5, lerp(5.6, 4.8, k))), BOX.clone().add(V(0.75, 1.5, 0)), 46);
        crowd(lt, { expr: "neutral" });
        return { post: POST({ dof: dofTo(BOX.clone().add(V(0.4, 1.2, 0.6)), 0.0015, 0.008) }), capY: H * 0.8 };
      }
      if (lt < c2) {   // the bell, waiting (crash zoom up the tower)
        const l = lt - c1, k = eo(l / 0.3); G.focus(BELL, 14); G.tower.userData.bell.rotation.z = Math.sin(l * 9) * 0.02;
        aim(cam, BELL.clone().add(V(lerp(-3, -1, k), lerp(-14, -2.5, k), lerp(16, 8, k))), BELL.clone().add(V(0, 0.2, 0)), lerp(46, 34, k)); speed((1 - k) * 0.8, W / 2, H * 0.4, lt);
        return { post: POST({ warm: 0.3 }), capY: H * 0.78 };
      }
      // he taps the watch: tick tock (the stamp counts down in the corner from here on)
      const l = lt - c2; G.focus(BOX, 12);
      P(postie, { pos: BOX.clone().add(V(1.25, 0, 0.6)), dir: -1, expr: "smug", armB: [1.9 + Math.sin(l * 10) * 0.12, 0.9], armA: [1.3, 0.8], props: { B: "phone" }, phoneRot: 0.6, talk: 1 });
      aim(cam, head(postie).add(V(-1.3, -0.15, 2.4 - l * 0.25)), head(postie).add(V(-0.1, -0.15, 0)), 34);
      clockStamp(38 - l, clamp(l / 0.2)); word(head(postie).add(V(-0.7, 0.6, 0)), "tick", (l % 0.5) / 0.5, "#ffffff", 90);
      return { post: POST({ dof: dofTo(head(postie), 0.002, 0.01) }), capY: H * 0.78 };
    },

    // 3. And the big courier from the other post office? Already halfway there.
    rival(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s2", /^already/i, 0.55) - 0.1; G.setMood("gold");
      if (lt < c1) {   // he barrels over the bridge, huge grin, a basket piled with parcels
        const x = -4 + lt * 6, p = bikeAt(x); ride(x, lt, brunoHi, { expr: "grin" }); G.focus(p, 15);
        aim(cam, p.clone().add(V(3.2 - lt * 0.6, 3.0, 8.5)), p.clone().add(V(0, 1.1, 0)), 36); shakeCam(cam, 0.08, lt);
        streaks(0.4, 0, lt); clockStamp(36 - lt, 1);
        return { post: POST({ dof: dofTo(p.clone().add(V(0, 1, 0)), 0.0012, 0.008) }), capY: H * 0.78 };
      }
      // crash zoom out up into the sky: he's halfway to the square; she's a speck way back up the hill
      const l = lt - c1, k = eo(l / (D - c1)), x = -4 + c1 * 6 + l * 6, p = bikeAt(x); ride(x, lt, bruno, { expr: "grin" });
      const t = 0.4 + l, s = courier(t, pip, { expr: "determined" }); G.focus(V(-50, 0, 0), 70);
      aim(cam, V(lerp(p.x + 6, 34, k), lerp(4, 46, k), lerp(4, 6, k)), V(lerp(p.x, -40, k), lerp(p.y + 1, 10, k), 0), lerp(40, 50, k));
      kit.mark(p.clone().add(V(0, 3.2, 0)), "HIM", clamp((l - 0.2) * 2), "#ff6a5a", 90);
      kit.mark(s.pos.clone().add(V(0, 2.6, 0)), "HER", clamp((l - 0.45) * 2), "#ffd23d", 90);
      clockStamp(36 - lt, 1);
      return { post: POST({ warm: 0.4 }), fx: { flash: clamp(1 - l / 0.08) * 0.35 }, capY: H * 0.5 };
    },

    // 4. So she skipped the streets. Tether a chimney. Swing. Let go. Next chimney.
    roofs(lt, sh) {
      const cam = use(G), D = sh.dur, w1 = wordAt(sh, "s3", /^tether/i, 0.3) - 0.08, w2 = wordAt(sh, "s3", /^swing/i, 0.55) - 0.05, w3 = wordAt(sh, "s3", /^let/i, 0.7) - 0.05, w4 = wordAt(sh, "s3", /^next/i, 0.85) - 0.05; G.setMood("gold");
      clockStamp(34 - lt, 1);
      const A0 = anchorsR[0], roofTop = V(A0.x - 9, 0, 0);
      if (lt < w1) {   // on the first roof's edge: she looks down at the street (folk tiny below), then up at the first post
        const hs = START, ridge = hs.position.y + hs.userData.ridge, p = V(START_X, ridge, hs.position.z); G.focus(p, 20);
        P(pipHi, { pos: p, dir: 1, expr: lt < w1 * 0.5 ? "grin" : "determined", props: { A: "box" }, armA: [0.5, 0.6], armB: lt > w1 * 0.6 ? [2.4, 0.1] : [0.6, 0.6], crouch: 0.5 });
        folk.slice(0, 3).forEach((c, i) => P(c, { pos: V(A0.x - 8 + i * 1.6, groundAt(A0.x - 8, 0), 0.5 + i * 0.4), dir: i % 2 ? -1 : 1, walk: lt * 2 + i, amt: 0.6 }));
        const k = ease(lt / w1); aim(cam, p.clone().add(V(-2.6, lerp(1.7, 1.2, k), 2.0)), p.clone().add(V(0.6, lerp(0.3, 1.0, k), 0)), 40);
        return { post: POST({ dof: dofTo(head(pipHi), 0.0015, 0.008) }), capY: H * 0.78 };
      }
      if (lt < w2) {   // THWIP: the tether flies to the post and bites (impact frame)
        const l = lt - w1, hs = START, ridge = hs.position.y + hs.userData.ridge, p0 = V(START_X, ridge, hs.position.z);
        const t = segs[0].t0 + Math.max(0, l - 0.25) * 0.9, s = at(t), jump = clamp(l / 0.25), hand = p0.clone().add(V(0, 1.0, 0)).lerp(s.hand, ease(jump));
        const k = clamp(l / 0.2); rope(hand, hand.clone().lerp(A0, k)); if (l < 0.25) P(pipHi, { pos: p0, dir: 1, expr: "determined", props: { A: "box" }, armA: [0.5, 0.6], armB: [2.6, 0.05], crouch: 0.7 - l * 2 }); else hang(pipHi, hand, A0, { dir: 1, expr: "grin", props: { A: "box" }, oneHand: true, armA: [2.0, 0.9] });
        G.focus(A0, 20); const im = impact(l, 0.2); aim(cam, p0.clone().add(V(-1.8, 1.6, 1.4)), A0.clone().lerp(p0, 0.3), 50); shakeCam(cam, im.shake, lt);
        word(A0.clone().add(V(0.6, 1.0, 0)), "THWIP!", (l - 0.18) / 0.8, "#ffd23d", 140); kit.burst(A0, (l - 0.2) / 0.4, 50);
        return { post: POST({ warm: 0.4 }), fx: { flash: im.flash } };
      }
      if (lt < w3) {   // the swing: from the street, looking straight up as she sweeps over the canyon of roofs
        const l = lt - w2, t = segs[0].t0 + (w2 - w1 - 0.25) * 0.9 + l * 1.1, s = courier(t, pipHi, { expr: "laugh" }); G.focus(s.hand, 25);
        aim(cam, V(s.pos.x - 2.2, s.pos.y - 0.6, 2.6), s.pos.clone().add(V(0.6, 0.6, 0)), 56); speed(0.35, ...kit.toScreen(s.pos), lt);
        return { post: POST({ warm: 0.45 }), fx: { chroma: 0.3 } };
      }
      if (lt < w4) {   // let go: slow motion at the top of the arc, the town below
        const l = lt - w3, tr = segs[1].t0, t = tr - 0.08 + l * 0.22, s = courier(t, pipHi, { expr: "happy" }); G.focus(s.hand, 25);
        aim(cam, s.pos.clone().add(V(-0.4, 1.2, 3.6)), s.pos.clone().add(V(0.4, -0.6, 0)), 48);
        if (t > tr) { kit.sparkle(s.pos, lt, 0.6, 140); }
        return { post: POST({ warm: 0.45, dof: dofTo(s.pos, 0.002, 0.01) }), fx: { gray: 0 } };
      }
      // next chimney: whip pan to the next post, the tether bites again, and again (the rhythm)
      const l = lt - w4, t = segs[2].t0 - 0.1 + l * 1.15, s = courier(t, pip, { expr: "grin" }); G.focus(s.hand, 30);
      const whip = clamp(1 - l / 0.18);
      aim(cam, V(s.pos.x - 6, s.pos.y + 1.4, s.pos.z * 0.3 + 1.2), s.pos.clone().add(V(lerp(2, 6, whip), 0.4, lerp(0, -4, whip))), 50); streaks(whip, 0, lt);
      const im = impact(t, segs[2].t0 + 0.0, 0.5), im2 = impact(t, segs[4].t0, 0.5); shakeCam(cam, im.shake + im2.shake, lt);
      return { post: POST({ warm: 0.4 }), fx: { flash: Math.max(im.flash, im2.flash) * 0.7 } };
    },

    // 5. Through the laundry. Sorry! Sorry!
    laundry(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s4", /^sorry/i, 0.55) - 0.08; G.setMood("gold"); clockStamp(29 - lt, 1);
      const t0 = LAUN_T - 0.35;
      if (lt < c1) {   // straight down the street into the washing lines: everything explodes off the lines
        const t = t0 + lt * 0.9; washAt(t); const s = courier(t, pipHi, { expr: lt > 0.3 ? "shock" : "grin" }); G.focus(s.hand, 18);
        if (t > BL_T) { bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pipHi)).add(V(0, 0.15, 0)); bloomers.rotation.set(0, Math.PI / 2, 0); }
        aim(cam, V(s.pos.x + 7.5, s.pos.y - 0.6, 1.2), s.pos.clone().add(V(0, 0.1, 0)), 44); const im = impact(t, LAUN_T - 0.1, 0.6); shakeCam(cam, im.shake + 0.1, lt);
        word(s.pos.clone().add(V(0.4, 1.2, -1)), "FWUMP!", (t - LAUN_T + 0.1) / 0.8, "#ffffff", 130);
        return { post: POST({ warm: 0.4 }), fx: { flash: im.flash * 0.6 } };
      }
      const l = lt - c1, c2 = (D - c1) * 0.5;
      if (l < c2) {   // close: bloomers on her head, laughing, shirts and socks tumbling past
        const t = LAUN_T + 0.2 + l * 0.35; washAt(t); const s = courier(t, pipHi, { expr: "laugh" }); G.focus(s.hand, 18);
        bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pipHi)).add(V(0, 0.22, 0.02)); bloomers.rotation.set(0.1, 0, 0.15); bloomers.scale.setScalar(0.42);
        aim(cam, s.pos.clone().add(V(1.3, 0.35, 2.5)), s.pos.clone().add(V(0, 0.35, 0)), 36); shakeCam(cam, 0.08, lt);
        word(head(pipHi).add(V(0.7, 0.5, 0)), "SORRY!", l / 0.9, "#ffffff", 120, 0.1);
        return { post: POST({ warm: 0.4, dof: dofTo(head(pipHi), 0.002, 0.01) }) };
      }
      // a granny on her balcony shakes her fist: her washing is gone
      const l2 = l - c2, wy = groundAt(-63, 0) + 5.0, gp = V(-63, wy, -STREET + 0.45); G.focus(gp, 12);
      P(gran, { pos: gp, dir: 1, expr: "angry", armB: [2.5 + Math.sin(lt * 14) * 0.25, 1.0], armA: [0.4, 0.3], talk: 1 });
      const t = LAUN_T + 0.6 + l2; const s = courier(t, pip, { expr: "laugh" }); bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pip)).add(V(0, 0.22, 0)); bloomers.rotation.set(0, 0, 0.15);
      aim(cam, gp.clone().add(V(-2.0, 0.6, 2.8)), gp.clone().add(V(0.9, 1.0, 0)), 44);
      word(head(gran).add(V(0.5, 0.6, 0)), "!!", l2 / 0.8, "#ff6a5a", 120); word(s.pos.clone().add(V(0, 1, 0)), "SORRY!", (l2 - 0.15) / 0.9, "#ffffff", 100, 0.1);
      return { post: POST({ warm: 0.4, dof: dofTo(head(gran), 0.0012, 0.008) }) };
    },

    // 6. Straight through the pigeons.
    pigeons(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = Math.min(0.55, D * 0.35); G.setMood("gold"); clockStamp(26.5 - lt, 1);
      const home = PW;
      if (lt < c1) {   // the flock dozing on the ridge... she's coming (a tiny dot, growing)
        const t = PIG_T - 0.6 + lt * 0.5; pigeonsAt(t, lt); const s = courier(t, pip, { expr: "grin" }); bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pip)).add(V(0, 0.22, 0)); G.focus(home, 12);
        aim(cam, V(PW.x + 3.6, PW.y + 0.1, 0.4), V(PW.x, PW.y + 0.35, 0.2), 50);
        return { post: POST({ dof: dofTo(home, 0.0015, 0.008) }) };
      }
      // KABOOM of pigeons: impact, slow motion, feathers everywhere
      const l = lt - c1, t = PIG_T - 0.1 + (l < 0.12 ? l : l < 0.8 ? 0.12 + (l - 0.12) * 0.25 : 0.29 + (l - 0.8)), s = courier(t, pipHi, { expr: "shock" }); pigeonsAt(t, lt);
      bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pipHi)).add(V(0, 0.22, 0)); bloomers.rotation.set(0, 0, 0.2); G.focus(s.pos, 15);
      const im = impact(l, 0.08); aim(cam, V(s.pos.x - 3.4 - l * 0.8, s.pos.y + 0.6, 0.2), s.pos.clone().add(V(0.3, 0.2, 0)), 50); shakeCam(cam, im.shake, lt);
      speed(0.5, ...kit.toScreen(s.pos), lt); word(s.pos.clone().add(V(-0.6, 1.3, 0)), "COO!", (l - 0.1) / 0.8, "#ffffff", 120);
      kit.draw((g) => { const r = rng(11); for (let i = 0; i < 30; i++) { const a = r() * TAU, d = 120 + l * (400 + r() * 600), [x, y] = kit.toScreen(s.pos); g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + l * l * 200); g.rotate(a + l * 3); g.globalAlpha = clamp(1.2 - l * 0.8); g.fillStyle = "#f2f2f6"; g.beginPath(); g.ellipse(0, 0, 26, 8, 0, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = "#1d1b1f"; g.stroke(); g.restore(); } });
      return { post: POST({ warm: 0.4 }), fx: { flash: im.flash } };
    },

    // 7. Down the zip line, over the river, and right past him.
    zip(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s6", /^over/i, 0.3) - 0.05, c2 = wordAt(sh, "s6", /^right/i, 0.65) - 0.1; G.setMood("gold"); clockStamp(25 - lt, 1);
      if (lt < c1) {   // she snaps the tether over the cable at the top of the mast and drops away down it
        const t = T_ZIP - 0.35 + lt * 0.9, s = courier(t, pipHi, { expr: "laugh" }); bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pipHi)).add(V(0, 0.22, 0)); bloomers.rotation.set(0, 0, 0.1); G.focus(G.ZIP_A, 20);
        aim(cam, G.ZIP_A.clone().add(V(3.0, -1.2, 4.4)), s.pos.clone().add(V(0.6, 0.2, 0)), lerp(50, 44, lt / c1)); const im = impact(t, T_ZIP); shakeCam(cam, im.shake, lt);
        word(G.ZIP_A.clone().add(V(1.0, 0.6, 0)), "ZZZING!", (t - T_ZIP) / 1.0, "#ffd23d", 130);
        return { post: POST({ warm: 0.4 }), fx: { flash: im.flash * 0.6 } };
      }
      if (lt < c2) {   // riding along with her: the river flashing by below, speed lines
        const l = lt - c1, t = T_ZIP + (c1 - 0.35) * 0.9 + l, s = courier(t, pipHi, { expr: "laugh" }); bloomers.scale.setScalar(0.42); bloomers.position.copy(head(pipHi)).add(V(0, 0.22, 0)); bloomers.rotation.set(0, 0, 0.1 + Math.sin(lt * 20) * 0.1); G.focus(s.pos, 20);
        aim(cam, s.pos.clone().add(V(1.6, -0.6, 2.4)), s.pos.clone().add(V(-0.3, 0.1, 0)), 46); shakeCam(cam, 0.12, lt); speed(0.7, ...kit.toScreen(s.pos), lt);
        const x = lerp(-3, 2, l / (c2 - c1)); ride(x, lt, bruno, { expr: "smug" });
        return { post: POST({ warm: 0.4 }), fx: { chroma: 0.4 } };
      }
      // over the bridge: the bloomers blow off her head, flop onto his face, and he rides straight into the river
      const l = lt - c2, t = T_ZIP + 1.4 + l * 0.5, s = courier(t, pip, { expr: "laugh" }); G.focus(V(4, 1, 0), 18);
      const fall = clamp((l - 0.3) / 1.1), xb = 3.0 + ease(clamp(l / 0.8)) * 2.2, bp = bikeAt(xb);
      const bl = s.pos.clone().add(V(0, 0.8, 0)).lerp(bp.clone().add(V(0.3, 2.35, 0.1)), ei(clamp(l / 0.35)));
      bloomers.position.copy(bl); bloomers.scale.setScalar(0.45); bloomers.rotation.set(l * 4, 0, l * 3 * (1 - clamp(l / 0.35)));
      if (l < 0.6) { ride(xb, lt, bruno, { expr: l > 0.35 ? "shock" : "smug", tip: l > 0.35 ? Math.sin(lt * 18) * 0.15 : 0 }); }
      else { const u = clamp((l - 0.6) / 0.5), p = bikeAt(5.2).add(V(u * 1.5, u * 0.6 + 0.8 * Math.sin(u * Math.PI) - u * u * 2.6, u * 2.6)); bike.visible = true; bike.position.copy(p); bike.rotation.set(-u * 2, 0, u * 1.2); P(bruno, { pos: p.clone().add(V(0, 0.4, 0)), dir: 1, roll: u * 2.4, expr: "shock", armA: [2.7, 0.2], armB: [2.6, 0.3] }); bloomers.scale.setScalar(0.42); bloomers.position.copy(head(bruno)).add(V(0, 0.1, 0.05)); }
      const sp = l - 1.05; if (sp > 0) splash.forEach((m, i) => { const r = rng(i + 9), v = V((r() - 0.5) * 3, 4 + r() * 4, (r() - 0.5) * 3); m.visible = sp < 1.2; m.position.set(6.7 + v.x * sp, WATER + v.y * sp - 4.9 * sp * sp, 4.2 + v.z * sp); m.scale.setScalar(0.6 + r()); });
      aim(cam, V(-3, 8.5, 17), V(4.2, 2.2, 0.5), 44); const im = impact(l, 1.05, 0.6); shakeCam(cam, im.shake, lt);
      word(V(6.2, 2.8, 4.2), "SPLOOSH!", (l - 1.05) / 0.9, "#8ad0ff", 150);
      return { post: POST({ warm: 0.4 }), fx: { flash: im.flash * 0.5 }, capY: H * 0.76 };
    },

    // 8. Then the awning gave way.
    awning(lt, sh) {
      const cam = use(G), D = sh.dur, rip = Math.max(0.6, wordAt(sh, "s7", /^gave/i, 0.6) - 0.1); G.setMood("gold"); clockStamp(21 - lt, 1); G.focus(G.AWN, 14);
      const drop0 = G.ZIP_B.clone().add(V(0, -0.6, 0));
      if (lt < rip) {   // she drops off the end of the line and lands on the café awning: BOING. Ta-da.
        const u = clamp(lt / 0.4), p = drop0.clone().lerp(awnLand, u); p.y += Math.sin(u * Math.PI) * 1.0;
        const sag = u < 1 ? 0 : 0.3 * Math.exp(-(lt - 0.4) * 4) * Math.abs(Math.cos((lt - 0.4) * 14)) + 0.25;
        G.awn.userData.set(sag, lt); if (u < 1) fly(pipHi, p, awnLand.clone().sub(drop0), { dir: 1, expr: "grin", props: { A: "box" }, armA: [2.2, 0.2], armB: [2.4, 0.2], lean: 0.3 });
        else P(pipHi, { pos: awnLand.clone().add(V(0, -sag * 0.6, 0)), dir: 1, expr: "happy", props: { A: "box" }, armA: [2.6, 0.3], armB: [2.7, 0.2], crouch: clamp(0.6 - (lt - 0.4) * 2) });
        aim(cam, G.AWN.clone().add(V(-3.2, 0.4, 5.6)), G.AWN.clone().add(V(0.2, 0.2, 1.2)), 40); const im = impact(lt, 0.4, 0.4); shakeCam(cam, im.shake, lt);
        word(awnLand.clone().add(V(0.8, 0.9, 0)), "BOING!", (lt - 0.4) / 0.8, "#ffffff", 120);
        return { post: POST({ warm: 0.4, dof: dofTo(awnLand, 0.0012, 0.008) }), fx: { flash: im.flash * 0.4 } };
      }
      // RIIIP: freeze on the tear, she looks at us, then gone
      const l = lt - rip, lf = freeze(l, 0.05, 0.35), k = clamp(lf / 0.5); G.awn.userData.set(0.3 + 0.7 * eo(k), lt);
      const p = awnLand.clone().add(V(0, -lf * lf * 4.9 - 0.2 * k, 0));
      P(pipHi, { pos: p, dir: 1, expr: l < 0.4 ? "grimace" : "shock", props: { A: "box" }, armA: [2.6, 0.3], armB: [2.7, 0.2] });
      aim(cam, G.AWN.clone().add(V(-1.6, 0.0, 4.2)), awnLand.clone().add(V(0, 0.4, 0)), 34); const im = impact(l, 0.05, 1.1); shakeCam(cam, im.shake, lt);
      word(awnLand.clone().add(V(0.4, 1.2, 0)), "RIIIP!", l / 1.0, "#ff6a5a", 170);
      return { post: POST({ warm: 0.3 }), fx: { flash: im.flash, red: l > 0.05 && l < 0.4 ? 0.12 : 0 } };
    },

    // 9. No rope. No roof. Nothing left to catch. (the vertigo fall, in slow motion)
    fall(lt, sh) {
      const cam = use(G), D = sh.dur, k = clamp(lt / D); G.setMood("gold"); G.awn.userData.set(1, lt); clockStamp(19 - lt * 0.3, 1);
      const s = 0.42 + lt * 0.12, p = awnLand.clone().add(V(lt * 0.25, -0.2 - 4.9 * s * s * 0.6, 0.4)); G.focus(p, 15);
      fly(pipHi, p, V(0, -1, 0), { dir: 1, expr: "shock", props: { A: "box" }, armA: [2.4 + Math.sin(lt * 9) * 0.3, 0.6], armB: [2.5 + Math.cos(lt * 8) * 0.3, 0.5], walk: lt * 6, amt: 1, lean: 0, spin: Math.sin(lt * 1.6) * 0.5 });
      // the vertigo shot: straight down past her at the cobbles, dolly in while the lens widens (the street stretches away)
      const fov = lerp(22, 78, ease(k)), dist = 1.1 / Math.tan((fov * Math.PI) / 360);
      const cp = p.clone().add(V(0.15, 0.6 + dist * 0.85, 0.4 + dist * 0.35)); aim(cam, cp, p.clone().add(V(0, -1.5, 0)), fov);
      cam.rotateZ(lt * 0.25);
      speed(0.35 + 0.3 * k, ...kit.toScreen(p), lt, "#ffffff");
      return { post: POST({ warm: 0.2, ca: 0.6 }), fx: { gray: 0.45 * sm(0, 0.6, lt), vignette: 0.6 }, capY: H * 0.84 };
    },

    // 10. Except the weathervane.
    catch(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = Math.min(0.55, D * 0.35); G.setMood("gold"); G.awn.userData.set(1, lt); clockStamp(17, 1);
      const p = awnLand.clone().add(V(0.6, -2.4, 0.5));
      if (lt < c1) {   // her eyes snap to the tower: the big yellow ring glints
        G.focus(p, 14); fly(pipHi, p, V(0, -1, 0), { dir: 1, expr: "determined", props: { A: "box" }, armA: [2.4, 0.4], armB: [2.0, 0.2], lean: 0 });
        aim(cam, head(pipHi).add(V(-0.9, 0.1, 1.5)), head(pipHi).add(V(0, 0.05, 0)), 30); kit.sparkle(head(pipHi).add(V(0.15, 0.05, 0)), lt, 0.8, 50);
        return { post: POST({ dof: dofTo(head(pipHi), 0.003, 0.012) }), fx: { gray: 0.3 * (1 - lt / c1) } };
      }
      // the tether shoots the whole way up to the spire and bites: CLANK (looking down the rope from the vane)
      const l = lt - c1, k = clamp(l / 0.22), tip = p.clone().add(V(0, 1.0, 0)).lerp(VANE, ease(k)); rope(p.clone().add(V(0, 1.0, 0)), tip, 1.6);
      G.focus(p, 30); fly(pipHi, p.clone().add(V(0, -l * 1.2, 0)), V(0, -1, 0), { dir: 1, expr: "grin", props: { A: "box" }, armA: [2.0, 0.6], armB: [2.75, 0.05], lean: 0 });
      const im = impact(l, 0.22, 1.2), lf = freeze(l, 0.22, 0.1);
      if (lf < 0.22) aim(cam, p.clone().add(V(-2.4, -1.4, 4.4)), tip, 50); else { const up = VANE.clone().sub(p).normalize(); aim(cam, p.clone().addScaledVector(up, lerp(4, 6.5, clamp((l - 0.3) / 0.8))).add(V(0.5, 0, 0.6)), p.clone().add(V(0, -0.3, 0)), 44); }
      shakeCam(cam, im.shake, lt); word(VANE.clone().add(V(0.6, 0.4, 0)), "CLANK!", (l - 0.22) / 0.9, "#ffd23d", 160); kit.burst(VANE, (l - 0.22) / 0.4, 60);
      return { post: POST({ warm: 0.4 }), fx: { flash: im.flash } };
    },

    // 11. One giant swing over the square, and straight into the box!
    sling(lt, sh) {
      const cam = use(G), D = sh.dur, rel = wordAt(sh, "s10", /^straight/i, 0.6) - 0.15, w1 = (rel) * 0.45; G.setMood("gold"); clockStamp(Math.max(1, 15 - lt * 4), 1);
      // the swing path: from beside the café, down low over the crowd, up high over the box (the rope shortening as she holds on)
      const P0 = awnLand.clone().add(V(0.6, -3.6, 0.5)), P1 = V(48, 2.7, 8), P2 = V(57, 9.5, 8.5);
      const swingP = (u) => { const a = P0.clone().lerp(P1, u * 2), b = P1.clone().lerp(P2, u * 2 - 1); const q = u < 0.5 ? a : b; const lo = Math.sin(u * Math.PI) * -1.5; return q.add(V(0, (u < 0.5 ? lo : 0), 0)); };
      if (lt < rel) {
        const u = clamp(lt / rel), uu = u < 0.5 ? ei(u * 2) * 0.5 : 0.5 + eo((u - 0.5) * 2) * 0.5, hp = swingP(uu); rope(hp.clone().add(V(0, 0.05, 0)), VANE, 1.6);
        hang(lt < w1 ? pipHi : pip, hp, VANE, { dir: 1, expr: "laugh", props: { A: "box" }, oneHand: true, armA: [1.6, 0.2] });
        G.focus(SQC, 30);
        if (lt < w1) {   // from the cobbles: she comes screaming in low over the crowd; they duck; hats fly
          crowd(lt, { expr: "shock", duck: uu > 0.3 && uu < 0.6, up: true });
          aim(cam, V(52, 0.8, 16.5), hp.clone().add(V(0, -0.4, 0)), 56); speed(0.5, ...kit.toScreen(hp), lt); shakeCam(cam, 0.12, lt);
          return { post: POST({ warm: 0.45 }), fx: { chroma: 0.4 }, capY: H * 0.32 };
        }
        // and up: a wide of the whole square, the tower, the rope, the town, her at the end of it
        crowd(lt, { expr: "surprised", up: true }); const l = lt - w1, k = ease(l / (rel - w1));
        aim(cam, V(lerp(42, 40, k), lerp(10, 12, k), lerp(21, 22, k)), V(lerp(55, 57, k), lerp(10, 12, k), -8), 52); streaks(clamp(1 - l / 0.15), 0.2, lt);
        return { post: POST({ warm: 0.45 }) };
      }
      // let go at the top: SLOW MOTION over the square, the box right below... she slam-dunks it
      const l = lt - rel, slow = l < 0.7 ? l * 0.3 : 0.21 + (l - 0.7) * 1.2, tt = clamp(slow / 0.8), p = P2.clone().lerp(SLOT.clone().add(V(0.1, 0.6, 0.2)), tt); p.y += Math.sin(tt * Math.PI) * 1.2;
      crowd(lt, { expr: "shock", up: true });
      fly(pipHi, p, SLOT.clone().sub(P2), { dir: 1, expr: tt > 0.8 ? "grin" : "determined", props: { A: "box" }, armA: [lerp(2.6, 1.2, tt), 0.1], armB: [2.4, 0.2], lean: 0.5, spin: l < 0.7 ? 0.3 : 0 });
      G.focus(BOX, 15);
      aim(cam, BOX.clone().add(V(-3.2 + tt * 1.5, 2.2 - tt * 0.6, 9 - tt * 3.4)), p.clone().lerp(SLOT, 0.08 + 0.6 * tt), lerp(50, 40, tt));
      speed(l < 0.7 ? 0.25 : 0.7, ...kit.toScreen(p), lt);
      return { post: POST({ warm: 0.4, dof: dofTo(p, 0.0012, 0.008) }), fx: { gray: l < 0.7 ? 0.15 : 0 }, capY: H * 0.3 };
    },

    // 12. Bong. (the parcel drops through the slot as the hands meet at twelve; the bell; the square goes wild)
    bell(lt, sh) {
      const cam = use(G), D = sh.dur, bong = wordAt(sh, "s11", /^bong/i, 0.4) - 0.04; G.setMood("gold");
      G.clock(lt < bong ? 59.6 : 60);
      if (lt < bong) {   // the slot: in goes the parcel
        G.focus(BOX, 8); parcel.visible = true; const k = ei(clamp(lt / Math.max(0.2, bong - 0.05))); parcel.position.copy(SLOT).add(V(0, 0.02, lerp(0.7, -0.1, k))); parcel.rotation.set(0, 0, 0); parcel.scale.set(1, 0.5, 1);
        aim(cam, SLOT.clone().add(V(0.5, 0.25, 1.6)), SLOT.clone().add(V(0, 0, 0.1)), 30); clockStamp(0.6 - lt, 1);
        return { post: POST({ dof: dofTo(SLOT, 0.002, 0.01) }) };
      }
      const l = lt - bong, c2 = 0.75;
      if (l < c2) {   // BONG: the bell swings, rings of sound, everything shakes
        G.focus(BELL, 15); G.tower.userData.bell.rotation.z = Math.sin(l * 6) * 0.5 * Math.exp(-l * 1.2); const im = impact(l, 0, 1.3);
        aim(cam, BELL.clone().add(V(-2.6, -1.4, 7.5)), BELL.clone().add(V(0, -0.3, 0)), 38); shakeCam(cam, im.shake, lt);
        rings(BELL.clone().add(V(0, -0.6, 0)), l / 1.3); word(BELL.clone().add(V(0.2, 1.9, 0)), "BONG!", l / 1.0, "#ffd23d", 200);
        return { post: POST({ warm: 0.4 }), fx: { flash: im.flash } };
      }
      // the square erupts: she sits up on the cobbles by the box, cap askew, thumb up
      const l2 = l - c2; G.focus(SQC, 20); G.tower.userData.bell.rotation.z = Math.sin(l * 6) * 0.5 * Math.exp(-l * 1.2);
      crowd(lt, { expr: (i) => (i % 3 ? "happy" : "laugh"), arms: true, jump: true });
      P(pipHi, { pos: BOX.clone().add(V(1.6, 0, 1.6)), dir: -1, expr: "laugh", sit: 0.3, armB: [2.6, 0.4], armA: [0.8, 0.4] });
      P(postie, { pos: BOX.clone().add(V(-1.3, 0, 0.9)), dir: 1, expr: "surprised", armA: [0.4, 0.3], armB: [1.6, 1.0], props: { B: "phone" } });
      kit.confetti(l2, 1); rings(BELL.clone().add(V(0, -0.6, 0)), (l + 0.3) / 2);
      aim(cam, BOX.clone().add(V(0.4, 1.4, 7.6 + l2 * 0.4)), BOX.clone().add(V(0.4, 1.0, 0)), 42);
      return { post: POST({ warm: 0.45 }), capY: H * 0.3 };
    },

    // 13. And inside the parcel? A birthday cake. Well. It was a cake.
    cake(lt, sh) {
      const cam = use(G), D = sh.dur, c1 = wordAt(sh, "s12", /^birthday/i, 0.35) - 0.12, c2 = wordAt(sh, "s12", /^well/i, 0.6) - 0.1, c3 = wordAt(sh, "s12", /^was$/i, 0.8) - 0.05; G.setMood("gold", { el: 0.22 }); G.clock(61);
      const CK = BOX.clone().add(V(2.6, 0, 2.2)), pp = CK.clone().add(V(0.05, 0.92, 0.42)); cake.visible = true; cake.position.copy(pp); cake.rotation.set(0, 0, 0); cake.scale.setScalar(1);
      cake.userData.flame.scale.set(1 + Math.sin(lt * 23) * 0.2, 1.7 + Math.sin(lt * 31) * 0.3, 1);
      P(postie, { pos: CK.clone(), dir: 1, expr: lt < c3 ? (lt < c1 ? "surprised" : "shock") : "laugh", armA: [1.35, 0.4], armB: [1.35, 0.4], laughTears: lt > c3 ? 1 : 0 });
      P(pipHi, { pos: CK.clone().add(V(1.0, 0, 0.3)), dir: -1, expr: lt < c2 ? "happy" : lt < c3 ? "grimace" : "laugh", armA: lt > c2 && lt < c3 ? [2.6, 1.2] : [0.4, 0.3], armB: [0.4, 0.3] });
      G.focus(pp, 8);
      if (lt < c1) {   // the lid comes off: a warm glow... (slow push in)
        cake.visible = false; parcel.visible = true; parcel.scale.set(1.2, 1.2, 1.2); parcel.position.copy(pp).add(V(0, 0.12, 0)); parcel.rotation.set(0, 0.2, 0);
        const k = ease(lt / c1); aim(cam, CK.clone().add(V(0.5, 1.3, lerp(3.6, 3.0, k))), CK.clone().add(V(0.45, 0.95, 0)), 40); kit.sparkle(pp.clone().add(V(0, 0.4, 0)), lt, 0.8, 120);
        return { post: POST({ warm: 0.5, dof: dofTo(pp, 0.002, 0.01) }), capY: H * 0.78 };
      }
      if (lt < c2) {   // a birthday cake! (top down: it's... flat. very flat.)
        const l = lt - c1, im = impact(l, 0.02, 0.5); aim(cam, pp.clone().add(V(0.0, 1.15, 0.5)), pp.clone(), 30); shakeCam(cam, im.shake * 0.3, lt); kit.sparkle(pp.clone().add(V(0, 0.1, 0)), lt, 0.7, 160);
        return { post: POST({ warm: 0.5, dof: dofTo(pp, 0.002, 0.01) }), fx: { flash: im.flash * 0.3 }, capY: H * 0.8 };
      }
      if (lt < c3) {   // well. (the two of them, a long silent look; she sweats)
        aim(cam, CK.clone().add(V(0.55, 1.2, 3.6)), CK.clone().add(V(0.55, 0.95, 0)), 40); kit.sweat(head(pipHi).add(V(0.25, 0.2, 0)), lt, 1);
        return { post: POST({ warm: 0.45 }), capY: H * 0.8 };
      }
      // it was a cake. He laughs, scoops a finger of icing; candle still burning. Pull back: the whole square, confetti
      const l = lt - c3, k = ease(clamp(l / (D - c3)));
      crowd(lt, { expr: "laugh", arms: l > 0.3, jump: l > 0.3 }); kit.confetti(l, 0.8);
      aim(cam, pp.clone().add(V(lerp(0.3, 1.5, k), lerp(0.55, 3.5, k), lerp(3.0, 11, k))), pp.clone().add(V(0.3, lerp(0.25, 1.5, k), 0)), lerp(38, 46, k));
      return { post: POST({ warm: 0.5 }), capY: H * 0.8 };
    },
  };
  const XF = { cake: 0 };
  const r0 = kit.makeRoute(SH, { update: (set) => fixRig(set), CAPY: { hook: 0.62, laundry: 0.74, pigeons: 0.74, fall: 0.84 }, cta: { at: (a, b, wt) => ({ freeText: "HOLD. SWING. LET GO.", chips: [["TETHERPOST EXPRESS", "#ffd36b"]], tFree: a.t + 0.05, genres: [wt(a, /^tetherpost/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
