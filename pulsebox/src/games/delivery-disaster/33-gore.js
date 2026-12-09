// Gore: blood spurts from wounds, limbs come off as you keep shooting, guts burst out at the end, blasts tear people apart.
// The game has no blood or gore: bloodOn() is always false, so none of the wound, limb or guts code runs and people
// just fall over in confetti. Only the car blasts at the end of this file are used.
// Parked cars also blow up, flip and burn when a blast reaches them, and can set off the cars next to them.
const GORE = { gibs: [], fly: new Set(), booms: [] };
const PART_R = [.5, .4, .28, .28, .3, .3];
// where each severed part joined the torso, in the body mesh's own space (head, arm L, arm R, leg L, leg R)
const STUMP = [[0, .5, 0], [.42, .32, 0], [-.42, .32, 0], [.18, -.46, 0], [-.18, -.46, 0]];
function goreMats() {
  if (GORE.m) return GORE.m;
  GORE.m = {
    wound: new T.MeshBasicMaterial({ color: 0x6a070b }), stump: M({ color: 0xa3121a, rough: .35 }), bone: M({ color: 0xf1e6d2 }),
    guts: [M({ color: 0xd9667a, rough: .3 }), M({ color: 0x9e1a2a, rough: .3 }), M({ color: 0xc94f6d, rough: .3 }), M({ color: 0x6e0f18, rough: .4 })],
    sph: sphereGeo(10), cap: capsuleGeo(.07, .3, 6),
  };
  return GORE.m;
}
// heavier guns tear more off with each shot (a .50 or a close shotgun blast can take someone apart in one go)
const goreWeight = dmg => dmg >= 300 ? 6 : dmg >= 130 ? 3 : dmg >= 80 ? 2 : 1;
function raySphere(o, d, c, r) {
  const wx = o.x - c.x, wy = o.y - c.y, wz = o.z - c.z, b = wx * d.x + wy * d.y + wz * d.z, k = wx * wx + wy * wy + wz * wz - r * r, disc = b * b - k;
  if (disc < 0) return Infinity; const t = -b - Math.sqrt(disc); return t > 0 ? t : Infinity;
}
// a ray against the pieces of everyone lying on the ground: returns [distance, ped, part index]
function rayRagdolls(o, d, best) {
  let hit = null;
  for (const p of LIFE.peds) {
    if (!p.rag) continue;
    const parts = p.rag.rd.parts;
    for (let k = 0; k < parts.length; k++) { const t0 = parts[k].b.translation(), t = raySphere(o, d, t0, PART_R[k]); if (t < best) { best = t; hit = [t, p, k]; } }
  }
  return hit;
}
function gorePart(rig, parent, geo, mat, x, y, z, s) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(s); parent.add(m); (rig.gore || (rig.gore = [])).push(m); return m; }
function goreClean(rig) { if (!rig.gore) return; for (const m of rig.gore) m.parent && m.parent.remove(m); rig.gore.length = 0; }
function goreState(r) { return r.g || (r.g = { hp: 4, cut: [], spurts: [], wounds: 0, gutted: false, bleedT: 0, dieT: 6 }); }
// a dark wound where the bullet went in, which keeps squirting for a few seconds
function goreWound(p, at, dir) {
  const r = p.rag, g = goreState(r), rig = r.rig, body = rig.p.body, m = goreMats();
  if (g.wounds >= 8) { g.spurts.push({ obj: body, local: V3(0, .1, .4), t: 3, k: 0 }); return; }
  body.updateMatrixWorld(true);
  const l = body.worldToLocal(at.clone()); const h = Math.hypot(l.x, l.z) || 1;
  l.set(l.x / h * .42, clamp(l.y, -.3, .4), l.z / h * .4);
  const w = gorePart(rig, body, m.sph, m.wound, l.x, l.y, l.z, rand(.06, .09)); w.scale.z *= .5; w.lookAt(body.localToWorld(l.clone().multiplyScalar(2)));
  g.wounds++;
  g.spurts.push({ obj: body, local: l.clone().multiplyScalar(1.05), t: rand(3.5, 5), k: 0 });
}
// blood squirting out of a point in pulses, like a heartbeat
function goreSpurt(pos, dir, n, sp) {
  n = Math.max(1, Math.round(n * G.quality.parts));
  for (let i = 0; i < n; i++) spawnFX(FX.puff, { x: pos.x, y: pos.y, z: pos.z, vx: dir.x * sp * rand(.7, 1.2) + rand(-.6, .6), vy: dir.y * sp * rand(.7, 1.2) + rand(.5, 2), vz: dir.z * sp * rand(.7, 1.2) + rand(-.6, .6), life: rand(.45, .9), s: rand(.05, .11), g: -15, drag: .4, grow: 0, col: pick(BLOOD) });
}
function bloodBurst(at, n, sp) {
  n = Math.max(4, Math.round(n * G.quality.parts));
  for (let i = 0; i < n; i++) spawnFX(FX.puff, { x: at.x, y: at.y, z: at.z, vx: rand(-1, 1) * sp, vy: rand(.3, 1.4) * sp, vz: rand(-1, 1) * sp, life: rand(.5, 1.2), s: rand(.07, .18), g: -14, drag: .7, grow: .3, col: pick(BLOOD) });
  for (let i = 0; i < Math.round(n / 3); i++) spawnFX(FX.puff, { x: at.x, y: at.y, z: at.z, vx: rand(-1, 1) * sp * .3, vy: rand(0, 1), vz: rand(-1, 1) * sp * .3, life: rand(.6, 1.1), s: rand(.2, .35), g: -1, drag: 2, grow: 1.2, col: 0x8a0d14 });
}
// take a head or limb off: it flies away from the torso and both ends gush blood
function goreSever(p, k, push) {
  const r = p.rag, g = goreState(r), rd = r.rd, j = rd.joints[k - 1];
  if (k < 1 || k > 5 || !j || g.cut.includes(k)) return false;
  try { PH.world.removeImpulseJoint(j, true); } catch (e) {}
  rd.joints[k - 1] = null; g.cut.push(k);
  const m = goreMats(), rig = r.rig, part = rd.parts[k], s = STUMP[k - 1];
  const st = gorePart(rig, rig.p.body, m.sph, m.stump, s[0], s[1], s[2], k === 1 ? .17 : .13);
  gorePart(rig, rig.p.body, m.sph, m.bone, s[0], s[1] + (k > 3 ? -.04 : .04), s[2], .05);
  gorePart(rig, part.obj, m.sph, m.stump, 0, 0, 0, k === 1 ? .16 : .12);
  g.spurts.push({ obj: rig.p.body, local: V3(s[0] * 1.15, s[1] * 1.1, s[2]), t: rand(4, 6), k: 0, big: 1 });
  g.spurts.push({ obj: part.obj, local: V3(0, 0, 0), t: rand(2, 3), k: 0 });
  const bt = part.b.translation(), tt = rd.torso.b.translation();
  const ox = bt.x - tt.x, oy = bt.y - tt.y, oz = bt.z - tt.z, ol = Math.hypot(ox, oy, oz) || 1;
  const kick = push || 4;
  part.b.setLinvel({ x: ox / ol * kick + rand(-1.5, 1.5), y: Math.abs(oy / ol) * kick + rand(2, 5), z: oz / ol * kick + rand(-1.5, 1.5) }, true);
  part.b.setAngvel({ x: rand(-12, 12), y: rand(-12, 12), z: rand(-12, 12) }, true);
  bloodBurst(V3(bt.x, bt.y, bt.z), 10, 3.5);
  sfx('splash', { pos: V3(bt.x, bt.y, bt.z), p: rand(.4, .6), v: .7 });
  GORE.pend = GORE.pend || []; GORE.pend.push({ t: 1.2, b: part.b });
  return true;
}
// guts: pink and dark red chunks thrown out of the body that bounce, slide and settle
function gibBurst(at, n, sp, dir) {
  const m = goreMats();
  n = Math.max(5, Math.round(n * Math.max(.75, G.quality.parts)));
  for (let i = 0; i < n; i++) {
    let q = GORE.gibs.length >= 40 ? GORE.gibs.shift() : null;
    const long = Math.random() < .45;
    if (!q || q.long !== long) { if (q) G.scene.remove(q.m); q = { m: new T.Mesh(long ? m.cap : m.sph, pick(m.guts)), long }; q.m.castShadow = true; G.scene.add(q.m); }
    else q.m.material = pick(m.guts);
    const s = long ? rand(.8, 1.4) : rand(.09, .17);
    q.s = s; q.m.scale.set(s, long ? s : s * rand(.6, 1), s); q.m.position.copy(at); q.m.visible = true;
    q.vx = rand(-1, 1) * sp + (dir ? dir.x * sp * .6 : 0); q.vy = rand(2, 6) + sp * .4; q.vz = rand(-1, 1) * sp + (dir ? dir.z * sp * .6 : 0);
    q.ax = rand(-9, 9); q.ay = rand(-9, 9); q.t = 0; q.rest = false; q.splat = false;
    GORE.gibs.push(q);
  }
}
function goreGuts(p, dir, big) {
  const r = p.rag, g = goreState(r); if (g.gutted) return; g.gutted = true;
  const at = ragdollPos(r.rd);
  gibBurst(at, big ? 12 : 7, big ? 7 : 3.5, dir);
  bloodBurst(at, big ? 40 : 24, big ? 7 : 4);
  for (let i = 0; i < (big ? 4 : 2); i++) bloodPool(at.x + rand(-1.6, 1.6), at.z + rand(-1.6, 1.6), rand(.9, 1.6));
  const m = goreMats(); gorePart(r.rig, r.rig.p.body, m.sph, m.stump, 0, -.05, .32, .26).scale.z = .12;
  g.spurts.push({ obj: r.rig.p.body, local: V3(0, 0, .42), t: 5, k: 0, big: 1 });
  sfx('splash', { pos: at, p: .35, v: 1 }); sfx('impact', { pos: at, p: .5, v: .6 });
  goreDie(p);
}
function goreDie(p) {
  const r = p.rag; if (r.dead) return;
  r.dead = true; const e = r.rig.p; e.eyes.scale.y = .15; e.mouthO.visible = true; e.mouth.visible = false;
}
// a bullet hit a person, standing or already down. n = how many pellets of this shot hit them
function shootPed(p, dir, dmg, at, partK) {
  const force = 3 + dmg * .04, up = 2 + dmg * .02;
  if (!bloodOn()) { if (!p.rag) hurtPed(p, dir, { dead: true, force, up }); return; }
  let w = goreWeight(dmg);
  if (!p.rag) {
    if (!hurtPed(p, dir, { dead: false, wound: true, force, up })) return;
    const r = p.rag; if (!r) return;
    const g = goreState(r); g.hp -= w; w -= 1;
    goreWound(p, at, dir);
    goreSpurt(at, V3(dir.x, .3, dir.z), 22, 4.5); goreSpurt(at, V3(-dir.x, .5, -dir.z), 10, 3);
    if (w <= 0) return;
    partK = 0;
  }
  const r = p.rag, g = goreState(r), part = r.rd.parts[partK] || r.rd.torso;
  part.b.applyImpulse({ x: dir.x * force * .4, y: .6, z: dir.z * force * .4 }, true);
  goreSpurt(at, V3(-dir.x, .4, -dir.z), 8, 3); goreSpurt(at, V3(dir.x, .2, dir.z), 6, 4);
  sfx('bonk', { pos: at, p: rand(.45, .6), v: .6 });
  if (partK === 0 && g.wounds < 8) goreWound(p, at, dir);
  if (!r.dead) g.hp -= w; else g.hp = Math.min(g.hp, 0) - w;
  // each further hit costs them a piece: the one you hit, or a random one if you hit the body
  for (let i = 0; i < w; i++) {
    const left = [1, 2, 3, 4, 5].filter(k => !g.cut.includes(k));
    if (!left.length) break;
    let k = i === 0 && partK > 0 && left.includes(partK) ? partK : pick(left.filter(k => k !== 1).length > 1 ? left.filter(k => k !== 1) : left);
    goreSever(p, k, 3 + dmg * .03);
  }
  if (g.hp <= 0 || g.cut.length >= 4) goreGuts(p, dir, w >= 3);
}
// a blast tears everyone close by apart
function goreBlast(p, at, k) {
  if (!bloodOn() || !p.rag) return;
  const r = p.rag, g = goreState(r);
  const t0 = ragdollPos(r.rd), ox = t0.x - at.x, oz = t0.z - at.z, d = Math.hypot(ox, oz) || 1;
  const dir = V3(ox / d, 0, oz / d);
  const tear = k > .25 ? 5 : 2 + (Math.random() * 2 | 0);
  const left = [1, 2, 3, 4, 5].filter(q => !g.cut.includes(q)).sort(() => Math.random() - .5).slice(0, tear);
  for (const q of left) goreSever(p, q, 8 + k * 14);
  bloodBurst(V3(t0.x, t0.y + .3, t0.z), 50 * (.5 + k), 6 + k * 6);
  for (let i = 0; i < 3; i++) bloodPool(t0.x + dir.x * rand(0, 3) + rand(-1.5, 1.5), t0.z + dir.z * rand(0, 3) + rand(-1.5, 1.5), rand(1, 2));
  g.hp = 0; goreGuts(p, dir, true);
}
// runs on each ped that is down (from updatePeds)
const _gw = V3(), _gc = V3();
function goreStep(p, dt) {
  const r = p.rag, g = r.g; if (!g) return;
  if (!r.dead && (g.dieT -= dt) <= 0) { goreDie(p); bloodPool(...(() => { const q = ragdollPos(r.rd); return [q.x, q.z]; })(), 1.3); }
  // pulsing squirts from each wound and stump
  const beat = Math.sin(r.t * 9) > .3;
  const ct = r.rd.torso.b.translation(); _gc.set(ct.x, ct.y, ct.z);
  for (let i = g.spurts.length - 1; i >= 0; i--) {
    const s = g.spurts[i]; s.t -= dt; if (s.t <= 0) { g.spurts.splice(i, 1); continue; }
    if (!beat || (s.k -= dt) > 0) continue; s.k = .06;
    s.obj.localToWorld(_gw.copy(s.local));
    const dir = _gw.clone().sub(s.obj === r.rig.p.body ? _gc : s.obj.getWorldPosition(tmpV)).normalize();
    if (!isFinite(dir.x)) dir.set(0, 1, 0);
    goreSpurt(_gw, dir, s.big ? 3 : 2, (s.big ? 3.8 : 2.6) * Math.min(1, s.t / 2 + .3));
  }
}
// gibs, flying limbs leaving pools where they land, parked car wrecks and delayed car bombs (from weaponsStep)
function goreUpdate(dt) {
  for (const q of GORE.gibs) {
    q.t += dt;
    if (!q.rest) {
      q.vy -= 20 * dt; const p = q.m.position; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt;
      q.m.rotation.x += q.ax * dt; q.m.rotation.y += q.ay * dt;
      const gy = groundAt(p.x, p.z, p.y + 1) + q.s * .4;
      if (p.y < gy) {
        p.y = gy;
        if (!q.splat) { q.splat = true; if (Math.random() < .35) bloodPool(p.x, p.z, rand(.3, .6)); }
        if (Math.abs(q.vy) < 2.5) { q.rest = true; q.m.rotation.x = q.long ? Math.PI / 2 : q.m.rotation.x * .2; }
        q.vy *= -.25; q.vx *= .45; q.vz *= .45; q.ax *= .4; q.ay *= .4;
      }
    }
    if (q.t > 20) { const f = clamp(1 - (q.t - 20) / 2, 0, 1); q.m.scale.multiplyScalar(f > 0 ? .96 : 0); q.m.visible = f > 0; }
  }
  if (GORE.gibs.length && GORE.gibs[0].t > 22) G.scene.remove(GORE.gibs.shift().m);
  if (GORE.pend) for (let i = GORE.pend.length - 1; i >= 0; i--) {
    const q = GORE.pend[i]; if ((q.t -= dt) > 0) continue; GORE.pend.splice(i, 1);
    try { const t = q.b.translation(); bloodPool(t.x, t.z, rand(.5, .9)); } catch (e) {}
  }
  for (let i = GORE.booms.length - 1; i >= 0; i--) { const b = GORE.booms[i]; if ((b.t -= dt) > 0) continue; GORE.booms.splice(i, 1); explodeAt(b.at, 5.5, 'parked'); }
  parkedWreckStep(dt);
}

// ---------- parked cars ----------
// chain: a burning car's fuel tank can reach the next car along the kerb (they are parked about 13 m apart)
function parkedBlast(at, r, chain) {
  let n = 0; const reach = chain ? 15 : r + 1.6;
  for (const c of LOOK.parked) {
    if (c.burnt) continue;
    const d = Math.hypot(c.x - at.x, c.z - at.z);
    if (d < reach && Math.abs(c.y - at.y) < r + 1 && (!chain || d < r + 1.6 || Math.random() < .6)) { parkedBlow(c, at, Math.max(.15, 1 - d / reach)); n++; }
  }
  return n;
}
function parkedBlow(c, at, k) {
  c.burnt = true; PARK_ACT.delete(c); c.alarm = 0;
  const ox = c.x - at.x, oz = c.z - at.z, d = Math.hypot(ox, oz) || 1;
  const ax = V3(-oz / d, 0, ox / d);
  c.wr = { vx: ox / d * (3 + k * 6), vz: oz / d * (3 + k * 6), vy: 7 + k * 8, ax, ang: 0, av: rand(4, 7) * (Math.random() < .5 ? -1 : 1), spinY: rand(-2, 2), t: 0, land: false, fire: 16 };
  const pm = LOOK.parkedMesh;
  if (pm && pm.instanceColor) { pm.setColorAt(c.i, tmpC.set(0x2a2522)); pm.instanceColor.needsUpdate = true; }
  GORE.fly.add(c);
  // the fuel tank goes up a moment later, which can set off the next car along
  GORE.booms.push({ t: rand(.7, 1.3), at: V3(c.x + ox / d * 2, c.y + .8, c.z + oz / d * 2) });
  sfx('crash', { pos: V3(c.x, c.y, c.z) }); sfx('glass', { pos: V3(c.x, c.y + 1, c.z) });
}
function parkedWreckStep(dt) {
  const pm = LOOK.parkedMesh; if (!pm || !GORE.fly.size) return;
  for (const c of GORE.fly) {
    const w = c.wr; w.t += dt;
    if (!w.land) {
      w.vy -= 20 * dt; c.x += w.vx * dt; c.z += w.vz * dt; c.yaw += w.spinY * dt; w.ang += w.av * dt;
      const lift = (w.ly || 0) + w.vy * dt; w.ly = lift;
      if (w.ly <= 0 && w.vy < 0 && w.t > .2) {
        // settle on its wheels or on its roof, whichever is closer
        w.land = true; w.ly = 0; w.target = Math.round(w.ang / Math.PI) * Math.PI;
        sfx('crash', { pos: V3(c.x, c.y, c.z) }); shake(.2); puff(V3(c.x, c.y + .3, c.z), 8, 0x6b6b6b, { sp: 3 });
        const hw = Math.abs(Math.sin(c.yaw)) > .7 ? [2.1, 1] : [1, 2.1], b = c.box;
        b.x0 = c.x - hw[0]; b.x1 = c.x + hw[0]; b.z0 = c.z - hw[1]; b.z1 = c.z + hw[1]; gridAdd(b, b.x0, b.x1, b.z0, b.z1);
      }
    } else w.ang = damp(w.ang, w.target, 6, dt);
    c.y = terrainH(c.x, c.z);
    const flip = (1 - Math.cos(w.ang)) / 2;
    _pq.setFromAxisAngle(w.ax, w.ang); _pq2.setFromAxisAngle(UP, c.yaw); _pq.multiply(_pq2);
    tmpM.compose(tmpV.set(c.x, c.y + (w.ly || 0) + flip * 1.65, c.z), _pq, tmpV2.set(1, 1, 1)); pm.setMatrixAt(c.i, tmpM);
    // fire and black smoke while it burns
    w.fire -= dt;
    if (w.fire > 0 && (w.ft = (w.ft || 0) - dt) < 0) {
      w.ft = .06; const top = c.y + (w.ly || 0) + 1.2, hot = Math.min(1, w.fire / 4);
      spawnFX(FX.puff, { x: c.x + rand(-.9, .9), y: top, z: c.z + rand(-.9, .9), vx: rand(-.4, .4), vy: rand(2, 3.5), vz: rand(-.4, .4), life: rand(.35, .6) * (.4 + hot), s: rand(.25, .45), grow: .4, drag: 1, col: pick([0xff8a1f, 0xffd23f, 0xff5a1f]) });
      if (Math.random() < .6) spawnFX(FX.puff, { x: c.x + rand(-.6, .6), y: top + .6, z: c.z + rand(-.6, .6), vx: rand(-.5, .5), vy: rand(1.5, 2.5), vz: rand(-.5, .5), life: rand(1.6, 2.6), s: rand(.3, .5), grow: 1.6, drag: .6, col: pick([0x2b2b2b, 0x3a3a3a, 0x4a4a4a]) });
    }
    if (w.land && Math.abs(w.ang - w.target) < .01 && w.fire <= 0) GORE.fly.delete(c);
  }
  pm.instanceMatrix.needsUpdate = true;
}
function goreReset() {
  for (const q of GORE.gibs) G.scene.remove(q.m); GORE.gibs.length = 0; GORE.booms.length = 0; GORE.pend = [];
}
