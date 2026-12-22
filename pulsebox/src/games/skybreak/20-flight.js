/* ---------- flight: the aircraft model in the air, on the ground and in the hover; landing gear; touchdowns ----------
   Arcade flight: in the air the aircraft flies where its nose points (plus a little sink when slow), pitch/roll/yaw rates come
   from its stats (heavy aircraft are gentle, propeller and aerobatic aircraft roll fast, thrust vectoring keeps the nose alive
   at low speed), speed follows the throttle, climbing bleeds speed and diving adds it. Below stall speed it sinks and the nose
   drops. Pilots (not drones) can sit on the ground: throttle rolls them, yaw or roll steers the nosewheel, brakes stop them,
   pulling back past rotation speed lifts off. Touchdowns are judged: too hard, gear up, nose first, a wing low or rough ground
   is a crash (sparks, smoke and parts; then a respawn). Hover aircraft (VTOL, tiltrotor) can switch to hover mode: nozzles
   down, throttle is lift (50% holds height), the stick slides the aircraft around, and it can take off and land vertically.
   Bots and mouse aim share one steering helper: aimSteer() turns a wanted direction into stick inputs. */
const AX = { x: null, y: null, z: null };
function newCraft(o) {
  const jet = JETBY[o.jet] || JETS[0], spec = jetSpec(jet);
  const c = Object.assign({ id: 0, name: 'Pilot', team: -1, bot: false, remote: false, me: false, owner: 0, persona: null, diff: 'normal', title: '', banner: 'b0', lvl: 1,
    alive: true, respawnT: 0, score: 0, kills: 0, deaths: 0, assists: 0, streak: 0, heat: 0, overheat: 0, gunT: 0, gunSide: 0, dartT: 0, lock: { tgt: null, k: 0, locked: false }, lockedBy: 0, incoming: 0,
    dmgT: 9, hitBy: [], invT: 0, lap: 0, gate: 0, finished: false, finishT: 0, raceDist: 0, ping: 0, loopAcc: 0, rollAcc: 0, pr: 0, rr: 0, yr: 0, slip: 0, ctl: { pitch: 0, roll: 0, yaw: 0, thr: .7, fire: false, msl: false, boost: false, brake: false, aim: null },
    trail: [], wreckT: 0, flightT: 0, warn: '', stallT: 0,
    ground: false, gear: 0, gearDown: false, hover: 0, hoverOn: false, sink: 0, gPitch: 0, vs: 0, aoa: 0, gl: 1, flaps: 0, brakeK: 0, td: null, autoUp: false, takeoffT: -99 }, o);
  c.jet = jet; c.spec = spec; c.armed = !!spec.armed; c.look = o.look || { paint: 'p0', engine: 'e0', trail: 't0', cockpit: 'c0', fx: 'f0' };
  c.pos = new THREE.Vector3(); c.q = new THREE.Quaternion(); c.vel = new THREE.Vector3(); c.fwd = new THREE.Vector3(0, 0, -1); c.up = new THREE.Vector3(0, 1, 0); c.right = new THREE.Vector3(1, 0, 0);
  c.aim = new THREE.Vector3(0, 0, -1); c.hv = new THREE.Vector3();
  c.spd = spec.vmax * .7; c.thr = .7; c.hp = spec.hp; c.boost = spec.boostCap; c.darts = spec.darts; c.boosting = false;
  const L = jet.look || { len: 14, span: 10 };
  c.rad = Math.max(L.len || 14, L.span || 10) * .42 + 1.5; c.gearY = Math.max(1.6, (L.len || 14) * .12);
  return c;
}
function craftModel(c, lod) {
  if (c.obj) { G.scene.remove(c.obj); if (typeof disposeJet === 'function') disposeJet(c.obj); }
  const L = c.jet.look || { len: 14, span: 10, col: ['#9aa', '#666'] };
  try { c.obj = typeof makeJet === 'function' ? makeJet(c.jet.id, c.look, lod) : null; } catch (e) { console.error(e); c.obj = null; }
  if (!c.obj) { c.obj = new THREE.Mesh(new THREE.ConeGeometry(2, 12, 6).rotateX(-PI / 2), mat((L.col || ['#9aa'])[0])); c.obj.userData = {}; }
  c.obj.traverse(o => { if (o.isMesh) { o.castShadow = lod < 2 && !!G.q.shadow; } });
  G.scene.add(c.obj);
  const ud = c.obj.userData || {};
  if (ud.gearY > 0) c.gearY = ud.gearY;
  c.gearFixed = !!ud.gearFixed;
  if (typeof trailMake === 'function') {
    const tr = COSBY.trail[c.look.trail] || TRAILS[0], tips = (ud.tips && ud.tips.length) ? ud.tips : [new THREE.Vector3(-(L.span || 10) / 2, 0, 0), new THREE.Vector3((L.span || 10) / 2, 0, 0)];
    c.trails = tips.slice(0, 2).map(t => ({ h: trailMake(tr.kind, tr.c, tr.kind === 'vapour' ? .5 : .8), local: t.clone() }));
  } else c.trails = [];
}
function craftSync(c) {
  c.fwd.set(0, 0, -1).applyQuaternion(c.q); c.up.set(0, 1, 0).applyQuaternion(c.q); c.right.set(1, 0, 0).applyQuaternion(c.q);
  if (c.obj) { c.obj.position.copy(c.pos); c.obj.quaternion.copy(c.q); }
}
// sp = { p, yaw, ground?, spd? }: a spawn in the air (flying, gear up) or on the ground (stopped, gear down, wheels on the surface)
function placeCraft(c, sp) {
  c.pos.copy(sp.p); c.q.setFromEuler(EU.set(0, sp.yaw || 0, 0, 'YXZ')); craftSync(c); c.aim.copy(c.fwd);
  c.sink = 0; c.gPitch = 0; c.hv.set(0, 0, 0); c.td = null; c.stallT = 0; c.pr = 0; c.rr = 0; c.yr = 0;
  if (sp.ground && c.lands !== false && !c.bot) {
    c.ground = true; c.gear = 1; c.gearDown = true; c.spd = 0; c.thr = 0; c.ctl.thr = 0; c.hoverOn = false; c.hover = 0;
    c.pos.y = gmSurf(c.pos.x, c.pos.z) + c.gearY; craftSync(c); c.vel.set(0, 0, 0);
  } else {
    c.ground = false; const gd = !!sp.gear; c.gear = gd ? 1 : 0; c.gearDown = gd; c.hoverOn = false; c.hover = 0;
    c.spd = sp.spd || c.spec.vmax * .72; c.thr = sp.thr ?? .72; c.ctl.thr = c.thr; c.vel.copy(c.fwd).multiplyScalar(c.spd);
  }
  c.autoUp = false;
  for (const t of c.trails || []) if (typeof trailPush === 'function') trailPush(t.h, c.pos, false);
}
// turns a wanted world direction into pitch/roll/yaw stick values (shared by mouse aim and the bots)
function aimSteer(c, dir, out, agg = 1) {
  QQ2.copy(c.q).invert(); V4.copy(dir).applyQuaternion(QQ2);
  const lx = V4.x, ly = V4.y, f = -V4.z, ang = Math.acos(cl(f, -1, 1));
  V3.set(0, 1, 0).applyQuaternion(QQ2); const bank = Math.atan2(-V3.x, V3.y), upright = V3.y;
  let pitch, roll, yaw = cl(Math.atan2(lx, Math.max(.05, f)) * 3, -1, 1) * .6;
  if (ang > .32) {
    // far off the nose: roll the target over the canopy and pull
    const phi = Math.atan2(lx, ly);
    roll = cl(phi * 2.4, -1, 1);
    pitch = cl(ang * 3, 0, 1) * (Math.abs(phi) < 1 ? 1 : Math.abs(phi) < 1.8 ? .55 : .2) * agg;
    if (ang > 2.4 && Math.abs(phi) > 2.6) { pitch = 1 * agg; roll = 0; }   /* straight behind and below: just pull through */
  } else {
    // nearly ahead: bank a little toward it and point the nose
    const want = cl(Math.atan2(lx, Math.max(.05, f)) * 2.6, -1.15, 1.15) * (upright > 0 ? 1 : -1);
    roll = cl((want - bank) * 2.2, -1, 1);
    pitch = cl(Math.atan2(ly, Math.max(.05, f)) * 4.5, -1, 1) * agg;
  }
  out.pitch = pitch; out.roll = roll; out.yaw = yaw; return ang;
}

/* ---------- airports: runways, pads, hangar spots and rescue sites, from WORLD (12-world) or made up here ----------
   12-world provides WORLD.runways / pads / hangars / rescues. When a map has none (an older world part), gmPrepWorld finds the
   flattest long strip near the middle and lays a simple runway deck there, so takeoffs and landings always work. */
const GW = { world: null, rw: [], pads: [], hangars: [], rescues: [], decks: [] };
const gmV = { a: null, b: null };
function gmRwFrame(rw) {
  if (!rw._d) {
    rw._d = new THREE.Vector3(-Math.sin(rw.yaw), 0, -Math.cos(rw.yaw)); rw._r = new THREE.Vector3(Math.cos(rw.yaw), 0, -Math.sin(rw.yaw));
    rw._thr = rw.p.clone().addScaledVector(rw._d, -rw.len / 2); rw._aim = rw._thr.clone().addScaledVector(rw._d, Math.min(300, rw.len * .16));
  }
  return rw;
}
// runway-local coordinates: along (from the centre, + toward the far end) and lat (+ right of the centreline)
function gmRwLocal(rw, p) { gmRwFrame(rw); const dx = p.x - rw.p.x, dz = p.z - rw.p.z; return { along: dx * rw._d.x + dz * rw._d.z, lat: dx * rw._r.x + dz * rw._r.z }; }
function gmRwAt(p, pad = 0) { for (const rw of GW.rw) { const l = gmRwLocal(rw, p); if (Math.abs(l.along) <= rw.len / 2 + 8 + pad && Math.abs(l.lat) <= rw.w / 2 + 3 + pad) return rw; } return null; }
function gmPadAt(p, pad = 0) { for (const d of GW.pads) if (Math.hypot(p.x - d.p.x, p.z - d.p.z) <= d.r + pad) return d; return null; }
// the solid surface under a point: terrain/water from 12-world, or a runway deck laid by gmPrepWorld
function gmSurf(x, z) {
  let y = typeof groundY === 'function' && WORLD ? groundY(x, z) : 0;
  for (const d of GW.decks) { const dx = x - d.x, dz = z - d.z, a = dx * d.dx + dz * d.dz, l = dx * d.rx + dz * d.rz; if (Math.abs(a) <= d.hl && Math.abs(l) <= d.hw && d.y > y) y = d.y; }
  return y;
}
function gmIsWater(x, z, y) { const w = WORLD && WORLD.water; if (w === null || w === undefined) return false; if (y > w + .08) return false; gmV.a = gmV.a || new THREE.Vector3(); gmV.a.set(x, y, z); return !gmRwAt(gmV.a) && !gmPadAt(gmV.a); }
function gmSlope(x, z) { const h = 6, a = gmSurf(x + h, z) - gmSurf(x - h, z), b = gmSurf(x, z + h) - gmSurf(x, z - h); return Math.hypot(a, b) / (2 * h); }
function gmPrepWorld(P) {
  const W = WORLD; GW.world = W; GW.decks = []; GW.rw = []; GW.pads = []; GW.hangars = []; GW.rescues = [];
  if (!W) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (Array.isArray(W.runways) && W.runways.length) GW.rw = W.runways.filter(r => r && r.p && r.len > 100).map(r => Object.assign({ name: 'Runway', w: 45 }, r));
  if (!GW.rw.length) {
    /* no runway in this world: the flattest 2.4 km strip we can find, with a deck laid on top */
    const L = Math.min(2400, W.size * .7), Wd = 46, r = rng(hash32('rw' + W.id)), cands = [];
    for (const sp of W.spawns || []) cands.push([sp.p.x * .5, sp.p.z * .5]);
    for (let i = 0; i < 40; i++) { const a = r() * TAU, d = r() * W.size * .55; cands.push([Math.cos(a) * d, Math.sin(a) * d]); }
    let best = null, bs = 1e9;
    for (const [x, z] of cands) for (let k = 0; k < 8; k++) {
      const yaw = k * PI / 4 + .2, dx = -Math.sin(yaw), dz = -Math.cos(yaw); let lo = 1e9, hi = -1e9, block = 0;
      for (let i = -6; i <= 6; i++) for (const lat of [-Wd / 2, 0, Wd / 2]) { const px = x + dx * L / 12 * i + Math.cos(yaw) * lat, pz = z + dz * L / 12 * i - Math.sin(yaw) * lat, y = groundY(px, pz); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      /* the final approach (4 km before the threshold on a 3 degree path) must be clear of hills */
      for (let d = 300; d <= 4500; d += 300) { const px = x - dx * (L / 2 + d), pz = z - dz * (L / 2 + d); block = Math.max(block, groundY(px, pz) - (hi + Math.tan(3 * DEG) * d + 25)); }
      const wet = W.water !== null && W.water !== undefined && lo <= W.water + .5, sc = hi - lo + Math.hypot(x, z) / 400 + (wet ? 40 : 0) + Math.max(0, block) * 3; if (sc < bs) { bs = sc; best = { x, z, yaw, lo, hi }; }
    }
    const rw = { id: 'rw0', name: 'Runway 1', p: V(best.x, best.hi + .25, best.z), yaw: best.yaw, len: L, w: Wd, deck: true };
    GW.rw.push(rw); gmDeck(P, rw, best.lo);
  }
  GW.rw.forEach(gmRwFrame);
  if (Array.isArray(W.pads) && W.pads.length) GW.pads = W.pads.filter(d => d && d.p).map(d => ({ p: d.p, r: d.r || 20 }));
  if (!GW.pads.length) for (const rw of GW.rw) for (const k of [-.3, 0, .3]) GW.pads.push({ p: rw.p.clone().addScaledVector(rw._d, rw.len * k), r: 22, onRw: true });
  if (Array.isArray(W.hangars) && W.hangars.length) GW.hangars = W.hangars.filter(h => h && h.p).map(h => ({ p: h.p, yaw: h.yaw || 0 }));
  if (!GW.hangars.length) { const rw = GW.rw[0]; GW.hangars.push({ p: rw._thr.clone().addScaledVector(rw._d, 60), yaw: rw.yaw }); }
  if (Array.isArray(W.rescues) && W.rescues.length >= 2) GW.rescues = W.rescues.filter(x => x && x.p).map(x => x.pad ? { p: x.pad, site: x.p, name: x.name, kind: x.kind || 'hiker', r: (x.padR || 14) + 8 } : { p: x.p, name: x.name, kind: x.kind || 'hiker', r: x.r || 60 }); /* land on the site's flat pad when it has one (the smoke marker itself can sit on a ridge or a boat) */
  else GW.rescues = gmFindRescues(W);
  /* rescue landing pads count as pads (flat by construction, even when cut into a slope) */
  for (const r of GW.rescues) if (r.site && !gmPadAt(r.p)) GW.pads.push({ p: r.p, r: r.r - 4, rescue: true });
}
// a dark runway deck (with edge stripes and centreline marks) for worlds without an airport
function gmDeck(P, rw, lo) {
  const d = { x: rw.p.x, z: rw.p.z, y: rw.p.y - .02, dx: rw._d ? rw._d.x : -Math.sin(rw.yaw), dz: rw._d ? rw._d.z : -Math.cos(rw.yaw), rx: Math.cos(rw.yaw), rz: -Math.sin(rw.yaw), hl: rw.len / 2, hw: rw.w / 2 + 2 };
  GW.decks.push(d);
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#3b3e42'; x.fillRect(0, 0, 64, 512); x.fillStyle = '#e8e8e2'; x.fillRect(2, 0, 2, 512); x.fillRect(60, 0, 2, 512);
  for (let i = 0; i < 512; i += 64) x.fillRect(31, i, 2, 34);
  for (let i = 0; i < 9; i++) { x.fillRect(8 + i * 5.5 - (i > 4 ? -6 : 0), 4, 3, 30); x.fillRect(8 + i * 5.5 - (i > 4 ? -6 : 0), 478, 3, 30); }
  const tex = new THREE.CanvasTexture(c); tex.wrapT = THREE.RepeatWrapping;
  const g = new THREE.Group(), h = Math.max(1, rw.p.y - lo + 2);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(rw.w, rw.len), new THREE.MeshLambertMaterial({ map: tex })); top.rotation.x = -PI / 2; top.position.y = .03; g.add(top);
  const base = new THREE.Mesh(new THREE.BoxGeometry(rw.w + 6, h, rw.len + 6), new THREE.MeshLambertMaterial({ color: '#6d6a64' })); base.position.y = -h / 2; g.add(base);
  g.position.copy(rw.p); g.rotation.y = rw.yaw; G.scene.add(g); (P.objs = P.objs || []).push(g);
}
// rescue sites when the world gives none: flat, dry, spread-out spots away from the runways
function gmFindRescues(W) {
  const r = rng(hash32('rs' + W.id)), out = [], tmp = new THREE.Vector3();
  for (let i = 0; i < 160 && out.length < 6; i++) {
    const a = r() * TAU, d = W.size * r.r(.2, .75), x = Math.cos(a) * d, z = Math.sin(a) * d, y = gmSurf(x, z);
    tmp.set(x, y, z); if (gmIsWater(x, z, y) || gmRwAt(tmp, 200) || gmSlope(x, z) > .08 || gmSlope(x + 25, z) > .12 || gmSlope(x, z + 25) > .12) continue;
    if (out.some(o => Math.hypot(o.p.x - x, o.p.z - z) < W.size * .3)) continue;
    out.push({ p: new THREE.Vector3(x, y, z), kind: pick(['hiker', 'village', 'hiker']), r: 70 });
  }
  if (out.length < 3) for (const d of GW.pads) out.push({ p: d.p.clone(), kind: 'village', r: Math.max(40, d.r * 2) });
  return out;
}
// ground start spots: a runway threshold (lined up, ready to roll) or the hangar apron
function gmRunwayStart(rw, back = 40) { rw = rw || GW.rw[0]; gmRwFrame(rw); const p = rw._thr.clone().addScaledVector(rw._d, back); p.y = gmSurf(p.x, p.z); return { p, yaw: rw.yaw, ground: true }; }
function gmApronStart(i = 0) { const h = GW.hangars[i % GW.hangars.length]; const p = h.p.clone(); p.y = gmSurf(p.x, p.z); return { p, yaw: h.yaw, ground: true }; }
// the runway nearest a point (and its distance)
function gmNearRw(p) { let best = null, bd = 1e12; for (const rw of GW.rw) { const d = rw.p.distanceToSquared(p); if (d < bd) { bd = d; best = rw; } } return best; }

/* ---------- one physics step ---------- */
function flyCraft(c, dt) {
  if (c.bot || c.lands === false) { flyAir(c, dt, false); return; }
  const sp = c.spec, k = c.ctl;
  gearStep(c, dt);
  // hover mode: nozzles swing down over ~1.3 s; leaving it they swing back while the engine pushes the aircraft forward
  if (k.hoverEdge) { k.hoverEdge = false; hoverToggle(c); }
  c.hover = cl(c.hover + (c.hoverOn ? dt / 1.3 : -dt / 1.8), 0, 1);
  if (c.ground) groundStep(c, dt);
  else if (c.hoverOn) hoverStep(c, dt);
  else flyAir(c, dt, true);
  c.vs = c.vel.y;
  c.flightT += dt;
  if (c.obj) { c.obj.position.copy(c.pos); c.obj.quaternion.copy(c.q); }
}
function hoverToggle(c) {
  const sp = c.spec;
  if (!sp.hover) { if (c.me && typeof bigMsg === 'function') bigMsg('NO HOVER', c.jet.name + ' cannot hover. Try a vertical takeoff aircraft.', 1.6); return; }
  if (!c.hoverOn && !c.ground && c.spd > sp.vmax * .75) { if (c.me && typeof bigMsg === 'function') bigMsg('TOO FAST TO HOVER', 'Slow down first', 1.2); return; }
  c.hoverOn = !c.hoverOn;
  if (c.hoverOn) {
    /* keep the current motion and blend into the hover; throttle 50% holds the height */
    if (!c.ground) c.hv.copy(c.vel); else c.hv.set(0, 0, 0);
    c.ctl.thr = .5; if (c.me && typeof TOUCH_IN !== 'undefined' && TOUCH_IN.active) TOUCH_IN.thr = .5;
    if (c.me && typeof bigMsg === 'function') bigMsg('HOVER MODE', IS_TOUCH || S.set.control === 'touch' ? 'Throttle sets lift (half = hold height) · stick slides' : 'Throttle sets lift (50% holds height) · W/S/A/D slide · Q/E turn · H again to fly', 2.2);
  } else {
    if (!c.ground) { c.spd = Math.max(sp.vmin * .7, V1.copy(c.hv).setY(0).dot(V2.copy(c.fwd).setY(0).normalize())); c.sink = Math.min(0, c.hv.y); }
    c.ctl.thr = Math.max(c.ctl.thr, .85); if (c.me && typeof TOUCH_IN !== 'undefined' && TOUCH_IN.active && TOUCH_IN.thr >= 0) TOUCH_IN.thr = .85;
    if (c.me && typeof bigMsg === 'function' && !c.ground) bigMsg('WINGBORNE', 'Nozzles aft, picking up speed', 1.2);
  }
  if (c.me) { if (typeof SFX === 'function') SFX('flaps', { vol: .7 }); if (typeof callout === 'function' && c.hoverOn) callout('hover'); }
}
// landing gear: G (or the touch button) toggles it in the air; with automatic gear it comes up after takeoff and down on approach
function gearStep(c, dt) {
  const k = c.ctl, sp = c.spec;
  // fixed landing gear (some propeller aircraft): always down
  if (c.gearFixed) { if (k.gearEdge && c.me && typeof bigMsg === 'function') bigMsg('FIXED GEAR', c.jet.name + ' has a fixed undercarriage', 1); k.gearEdge = false; c.gearDown = true; c.gear = 1; c.flaps = c.spd < sp.vmin * 2.2 && !c.ground ? 1 : 0; return; }
  if (k.gearEdge) {
    k.gearEdge = false;
    if (c.ground) { if (c.me && typeof bigMsg === 'function') bigMsg('GEAR LOCKED', 'The gear stays down on the ground', 1); }
    else { c.gearDown = !c.gearDown; c.gearManT = G.t; if (c.me) gmGearSnd(c); }
  }
  const auto = c.me ? S.set.autoGear !== false : true;
  if (auto && !c.ground && G.t - (c.gearManT || -99) > 6) {
    const agl = c.agl ?? 999;
    if (c.gearDown && c.autoUp && agl > 40 && c.vel.y > 1 && !c.hoverOn) { c.gearDown = false; c.autoUp = false; if (c.me) gmGearSnd(c); }
    else if (!c.gearDown && ((c.hoverOn && agl < 90) || (agl < 140 && c.vel.y < -1 && c.spd < sp.vrot * 1.9 && gmNearLanding(c)))) { c.gearDown = true; if (c.me) gmGearSnd(c); }
  }
  const want = c.gearDown ? 1 : 0; c.gear = c.gear < want ? Math.min(want, c.gear + dt / 2.2) : Math.max(want, c.gear - dt / 2.2);
  c.flaps = c.gearDown && c.spd < sp.vmin * 2.2 && !c.hoverOn ? Math.min(1, (c.flaps || 0) + dt * .6) : Math.max(0, (c.flaps || 0) - dt * .6);
}
// within reach of a runway, a pad, or (in a rescue) the site the player is heading for
function gmNearLanding(c) {
  for (const rw of GW.rw) { const l = gmRwLocal(rw, c.pos); if (l.along > -rw.len / 2 - 5000 && l.along < rw.len / 2 && Math.abs(l.lat) < 900) return true; }
  for (const d of GW.pads) if (Math.hypot(c.pos.x - d.p.x, c.pos.z - d.p.z) < 1500) return true;
  const P = PLAY; if (P && P.landHint && Math.hypot(c.pos.x - P.landHint.x, c.pos.z - P.landHint.z) < 1800) return true;
  return false;
}
function gmGearSnd(c) { if (typeof SFX === 'function') SFX(c.gearDown ? 'gearDown' : 'gearUp'); if (typeof callout === 'function') callout(c.gearDown ? 'gearDown' : 'gearUp'); else if (typeof announce === 'function' && c.gearDown) announce('Gear down'); }
// flying on the wings (every bot, and pilots off the ground and out of the hover)
function flyAir(c, dt, land) {
  const sp = c.spec, k = c.ctl;
  const flapK = land ? 1 - .12 * (c.flaps || 0) : 1, vmin = sp.vmin * flapK;
  // speed shapes how hard the aircraft can turn: sluggish when slow (thrust vectoring keeps authority), a little wider while boosting
  const turnK = cl((c.spd - 30) / 70, land ? sp.lowPitch : .3, 1) * (c.boosting ? .82 : 1) * (c.bot ? (DIFFS[c.diff] || DIFFS.normal).turn : 1);
  c.pr = damp(c.pr, k.pitch * sp.pitch * turnK, 7, dt); c.rr = damp(c.rr, k.roll * sp.roll * (land ? cl(c.spd / (vmin * 1.2), .35, 1) : 1), 9, dt); c.yr = damp(c.yr, k.yaw * sp.yaw, 5, dt);
  // stall: below stall speed the nose falls toward the ground (thrust vectoring holds it up longer)
  if (c.spd < vmin + 4) {
    c.stallT += dt; V4.crossVectors(c.fwd, V1.set(0, -1, 0)); const l = V4.length(), deep = land ? cl((vmin + 4 - c.spd) / 14, .15, 1) : 1;
    if (l > .01) { QQ.setFromAxisAngle(V4.multiplyScalar(1 / l), Math.min(Math.asin(Math.min(1, l)), (sp.tv ? .35 : .8) * deep * (1 - c.hover) * dt)); c.q.premultiply(QQ); }
  } else c.stallT = 0;
  QQ.setFromAxisAngle(V1.set(1, 0, 0), c.pr * dt); c.q.multiply(QQ);
  QQ.setFromAxisAngle(V1.set(0, 0, 1), -c.rr * dt); c.q.multiply(QQ);
  QQ.setFromAxisAngle(V1.set(0, 1, 0), -c.yr * dt); c.q.multiply(QQ);
  // pilots: a banked aircraft also turns a little by itself (the lift leans over), so a gentle roll is enough to line up
  if (land) { craftSync(c); const bank = -Math.atan2(c.right.y, c.up.y), w = 2.2 * 9.81 * Math.sin(bank) / Math.max(c.spd, 40) * cl(c.up.y * 2, 0, 1); if (Math.abs(w) > 1e-4) { QQ.setFromAxisAngle(V1.set(0, 1, 0), -w * dt); c.q.premultiply(QQ); } }
  c.q.normalize();
  // loops and rolls (for stats and achievements)
  c.loopAcc += c.pr * dt; c.rollAcc += c.rr * dt;
  if (Math.abs(c.loopAcc) > TAU) { c.loopAcc = 0; if (c.me) stat('loops', 1); }
  if (Math.abs(c.rollAcc) > TAU) { c.rollAcc = 0; if (c.me) stat('rolls', 1); }
  craftSync(c);
  // throttle and boost
  c.thr = damp(c.thr, k.thr, 3, dt);
  c.boosting = k.boost && c.boost > .05 && !(PLAY && PLAY.noBoost);
  if (c.boosting) { c.boost = Math.max(0, c.boost - dt); if (c.me) stat('boostSec', dt); } else c.boost = Math.min(sp.boostCap, c.boost + sp.boostCap * sp.boostRegen * .35 * dt);
  const drag = land ? 1 - .14 * c.gear : 1;
  const target = c.boosting ? sp.vmax * sp.boostMul * drag : (land ? lp(vmin * .9, sp.vmax * drag, c.thr) : lp(sp.vmin + 25, sp.vmax, c.thr));
  const a = c.spd < target ? sp.acc * (c.boosting ? 2.2 : 1) * (land && sp.heavy ? .6 : 1) : sp.acc * (land ? .45 : .7);
  c.spd += cl(target - c.spd, -a * dt, a * dt);
  c.spd -= c.fwd.y * 9 * dt;                                   /* climbing slows you down, diving speeds you up */
  c.spd -= Math.abs(c.pr) * c.spd * .06 * dt;                  /* pulling hard bleeds energy */
  c.spd = cl(c.spd, land ? vmin * .5 : 32, sp.vmax * sp.boostMul * 1.12);
  // lift: full above ~1.08 x stall speed; slower than that the aircraft sinks (nozzles still pointing down after a hover hold it up)
  if (land) {
    const lift = cl((c.spd - vmin * .78) / (vmin * .3), 0, 1), want = -(1 - lift) * 22 * (1 - c.hover);
    c.sink = damp(c.sink, want, want < c.sink ? 1.4 : 3, dt);
  } else c.sink = 0;
  c.vel.copy(c.fwd).multiplyScalar(c.spd); c.vel.y += c.sink;
  c.aoa = Math.atan2(-c.sink, Math.max(10, c.spd)) + Math.max(0, c.pr) * .08;
  c.gl = 1 + c.pr * c.spd / 9.81 * .32;
  if (typeof windAt === 'function' && WORLD) { const w = windAt(c.pos); if (w) c.vel.addScaledVector(w, .35); }
  if (land && PLAY && PLAY.xwind) c.vel.add(PLAY.xwind);
  c.pos.addScaledVector(c.vel, dt);
  gmBounds(c);
  if (!land) { c.flightT += dt; if (c.obj) { c.obj.position.copy(c.pos); c.obj.quaternion.copy(c.q); } }
  else gmContact(c);
}
// the soft walls: past the map edge or the ceiling, the aircraft is turned back
function gmBounds(c) {
  const W = WORLD, lim = W ? W.size : 5000, ceil = W ? W.ceil : 3000, r = Math.hypot(c.pos.x, c.pos.z);
  c.out = r > lim || c.pos.y > ceil;
  if (c.pos.y > ceil + 400) c.pos.y = ceil + 400;
}
// hover: throttle is lift, the stick slides the aircraft and turns it gently, the nose stays near level
function hoverStep(c, dt) {
  const sp = c.spec, k = c.ctl;
  c.thr = damp(c.thr, k.thr, 4, dt);
  c.boosting = false; c.boost = Math.min(sp.boostCap, c.boost + sp.boostCap * sp.boostRegen * .35 * dt);
  const e = EU.setFromQuaternion(c.q, 'YXZ'); let yaw = e.y;
  const fwdIn = -k.pitch, sideIn = k.roll, yawIn = k.yaw + k.roll * .45;
  yaw -= yawIn * .85 * dt;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const vf = fwdIn > 0 ? fwdIn * 30 : fwdIn * 10, vsd = sideIn * 11;
  const tx = fx * vf + rx * vsd, tz = fz * vf + rz * vsd;
  // throttle above half climbs, below half descends; close to the ground the descent eases off (an arcade cushion)
  let ty = (c.thr - .5) * 2 * (c.thr > .5 ? 14 : 8); const ag = c.agl ?? 99; if (ty < 0 && ag < 18) ty = Math.max(ty, -1.2 - ag * .2);
  const ah = 9 * dt, av = 7 * dt;
  c.hv.x += cl(tx - c.hv.x, -ah, ah); c.hv.z += cl(tz - c.hv.z, -ah, ah); c.hv.y += cl(ty - c.hv.y, -av, av);
  // attitude: lean a little into the slide, settle the wings
  const lf = (c.hv.x * fx + c.hv.z * fz), ls = (c.hv.x * rx + c.hv.z * rz);
  c.gPitch = damp(c.gPitch, cl(-fwdIn * .1 - lf * .002, -.2, .2), 3, dt);
  QQ.setFromEuler(EU.set(damp(e.x, c.gPitch, 3, dt), yaw, damp(e.z, cl(-sideIn * .16 - ls * .006, -.3, .3), 3, dt), 'YXZ'));
  c.q.copy(QQ); craftSync(c);
  c.pr = damp(c.pr, 0, 6, dt); c.rr = damp(c.rr, 0, 6, dt); c.yr = yawIn * .85;
  c.vel.copy(c.hv);
  if (typeof windAt === 'function' && WORLD) { const w = windAt(c.pos); if (w) c.vel.addScaledVector(w, .2); }
  if (PLAY && PLAY.xwind) c.vel.addScaledVector(PLAY.xwind, .4);
  c.pos.addScaledVector(c.vel, dt);
  c.spd = Math.hypot(c.hv.x, c.hv.z); c.aoa = 0; c.gl = 1; c.sink = 0; c.stallT = 0;
  if (c.me) stat('hoverSec', dt);
  gmBounds(c); gmContact(c);
}
// rolling on the wheels: throttle pushes, brakes stop, yaw/roll steer the nosewheel, pull back at rotation speed to lift off
function groundStep(c, dt) {
  const sp = c.spec, k = c.ctl;
  c.thr = damp(c.thr, k.thr, 3, dt);
  c.boosting = k.boost && c.boost > .05 && c.thr > .5;
  if (c.boosting) c.boost = Math.max(0, c.boost - dt); else c.boost = Math.min(sp.boostCap, c.boost + sp.boostCap * sp.boostRegen * .35 * dt);
  const e = EU.setFromQuaternion(c.q, 'YXZ'); let yaw = e.y;
  // nosewheel steering: quick at taxi speed, gentle on the takeoff run
  const steer = cl(Math.abs(k.yaw) > Math.abs(k.roll) ? k.yaw : k.roll, -1, 1);
  const yr = steer * .95 * cl(c.spd / 5, 0, 1) / (1 + c.spd / 30);
  yaw -= yr * dt; c.yr = yr;
  // thrust, rolling drag, brakes (idle throttle also brakes gently)
  const hoverLift = c.hoverOn ? 1 : 0;
  const thrust = hoverLift ? 0 : sp.gAcc * c.thr * (c.boosting ? 1.5 : 1);
  const brake = k.brake ? 11 : c.thr < .03 ? 1.6 : 0; if (c.me && k.brake && !c.brakeK && c.spd > 3 && typeof SFX === 'function') SFX('brake'); c.brakeK = k.brake ? 1 : 0;
  const drag = .25 + c.spd * .01 + c.spd * c.spd * .00025;
  c.spd = Math.max(0, c.spd + (thrust - drag - brake) * dt);
  if (c.spd < .05 && thrust < drag) c.spd = 0;
  // rotation: pull back past rotation speed to raise the nose; the wings lift it off
  const pull = Math.max(k.pitch, 0);
  const canRot = c.spd > sp.vrot * .85;
  c.gPitch = damp(c.gPitch, canRot ? pull * .2 : 0, 2.5, dt);
  c.pr = 0; c.rr = damp(c.rr, 0, 8, dt);
  QQ.setFromEuler(EU.set(c.gPitch, yaw, 0, 'YXZ')); c.q.copy(QQ); craftSync(c);
  V1.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  c.vel.copy(V1).multiplyScalar(c.spd);
  c.pos.addScaledVector(c.vel, dt);
  const sy = gmSurf(c.pos.x, c.pos.z); c.pos.y = sy + c.gearY; c.agl = 0; c.aoa = 0; c.gl = 1; c.sink = 0;
  craftSync(c);
  gmBounds(c);
  // trouble on the ground: water, a cliff edge, or scenery
  if (gmIsWater(c.pos.x, c.pos.z, sy)) { crashCraft(c, 'rolled into the water'); return; }
  if (c.spd > 12 && gmSlope(c.pos.x, c.pos.z) > .38) { crashCraft(c, 'ran off onto rough ground'); return; }
  if (typeof worldCollide === 'function') {
    V2.copy(c.pos).addScaledVector(V3.set(0, 1, 0), c.rad * .35 + 1);
    const h = worldCollide(V2, c.rad * .3);
    if (h && !h.ground) { if (c.spd > 14) { crashCraft(c, 'hit an obstacle on the ground'); return; } c.spd = 0; if (h.n) c.pos.addScaledVector(V3.set(h.n.x, 0, h.n.z), Math.min(2, (h.d || .5) + .1)); }
  }
  // liftoff
  if (c.hoverOn && c.thr > .56) { c.ground = false; c.hv.set(0, 2, 0); c.pos.y += .3; liftOff(c, true); return; }
  if (!c.hoverOn && c.spd >= sp.vrot && c.gPitch > .07) { c.ground = false; c.sink = 0; liftOff(c, false); }
}
function liftOff(c, vertical) {
  c.takeoffT = G.t; c.autoUp = true; c.td = null;
  if (c.me) { stat('takeoffs', 1); if (typeof bigMsg === 'function' && (PLAY && (PLAY.tutorial || PLAY.mode === 'free'))) bigMsg(vertical ? 'VERTICAL TAKEOFF' : 'AIRBORNE', vertical ? 'Throttle sets lift · H to fly on the wings' : 'Positive climb · gear comes up by itself (G)', 1.6); }
  if (PLAY && PLAY.md && PLAY.md.onTakeoff) PLAY.md.onTakeoff(c, vertical);
}
// in the air: the wheels meet the surface (or scenery is in the way)
function gmContact(c) {
  const sy = gmSurf(c.pos.x, c.pos.z), gy = c.gearY * Math.max(.35, c.up.y);
  c.agl = c.pos.y - gy - sy;
  if (c.invT > 0 && c.flightT < 1) { if (c.agl < 0) c.pos.y = sy + gy; return; }
  if (c.agl <= 0) { touchdown(c, sy); return; }
  if (typeof worldCollide === 'function' && c.agl < 900) {
    const r = Math.min(c.rad * .55, Math.max(1, c.agl + gy - .6));
    const h = worldCollide(c.pos, r);
    if (h && !h.ground) crashCraft(c, h.lava ? 'flew into the eruption' : 'hit an obstacle');
  }
}
function touchdown(c, sy) {
  const sp = c.spec, vs = c.vel.y, hs = Math.hypot(c.vel.x, c.vel.z), P = PLAY;
  const onRw = gmRwAt(c.pos), pad = gmPadAt(c.pos), water = gmIsWater(c.pos.x, c.pos.z, sy), slope = gmSlope(c.pos.x, c.pos.z);
  let why = '';
  if (water) why = 'ditched in the water';
  else if (vs < -sp.sinkMax * 2.2 || (c.fwd.y < -.35 && !c.hoverOn)) why = 'flew into the ground';
  else if (c.gear < .75) { why = 'landed with the gear up'; if (c.me) stat('gearUpLand', 1); }
  else if (vs < -sp.sinkMax) why = 'touched down too hard (' + (-vs).toFixed(1) + ' m/s)';
  else if (c.up.y < .82) why = 'caught a wingtip';
  else if (c.fwd.y < -.16 && !c.hoverOn) why = 'landed nose first';
  else if (!onRw && !pad && slope > .26) why = 'touched down on steep ground';
  else if (!onRw && hs > (c.hoverOn ? 20 : sp.vrot * 1.7)) why = 'too fast for rough ground';
  if (why) { crashCraft(c, why); return; }
  c.ground = true; c.spd = hs; c.sink = 0; c.pos.y = sy + c.gearY;
  const e = EU.setFromQuaternion(c.q, 'YXZ'); c.gPitch = cl(e.x, 0, .25); c.q.setFromEuler(EU.set(c.gPitch, e.y, 0, 'YXZ')); craftSync(c);
  c.vel.set(c.fwd.x, 0, c.fwd.z).normalize().multiplyScalar(hs);
  const td = { vs, spd: hs, p: c.pos.clone(), rw: onRw, pad, hard: vs < -sp.sinkHard, hover: c.hoverOn, t: P ? P.t : 0, fwd: c.fwd.clone() };
  c.td = td;
  if (c.me) {
    stat('landings', 1); if (vs > -1.2 && !c.hoverOn) stat('greasers', 1); if (c.hoverOn) stat('vlandings', 1);
    if (typeof SFX === 'function') SFX('touchdown', { vol: cl(-vs / 4, .3, 1) });
    if (td.hard && typeof announce === 'function') announce('Hard landing');
    shake(cl(-vs / 6, .05, .6));
  }
  if (P && P.md && P.md.onTouchdown) P.md.onTouchdown(c, td);
  else if (c.me && typeof bigMsg === 'function') bigMsg(td.hard ? 'HARD LANDING' : -vs < 1.2 ? 'SMOOTH TOUCHDOWN' : 'TOUCHDOWN', (-vs).toFixed(1) + ' m/s sink · ' + Math.round(hs * 3.6) + ' km/h' + (onRw ? '' : ' · off the runway'), 1.8);
}
// a crash: the aircraft breaks up into sparks, smoke and parts (25-combat draws it) and the mode decides the respawn
function crashCraft(c, why) {
  if (!c.alive) return;
  c.crashWhy = why || 'crashed'; if (PLAY) PLAY.lastWhy = c.crashWhy;
  if (c.me && typeof bigMsg === 'function') bigMsg('CRASHED', 'You ' + c.crashWhy + '.', 2.2);
  if (typeof killCraft === 'function') killCraft(c, null, 'crash');
}
// collisions with the world for bots: a crash destroys the aircraft
function craftCollide(c) {
  if (!c.bot && c.lands !== false) return false;
  if (!WORLD || c.invT > 0 && c.flightT < 1) return false;
  const gy = typeof groundY === 'function' ? groundY(c.pos.x, c.pos.z) : 0;
  c.agl = c.pos.y - gy;
  if (c.pos.y < gy + 1.5) return true;
  if (typeof worldCollide === 'function' && c.agl < 900) { const h = worldCollide(c.pos, c.rad * .55); if (h) return true; }
  return false;
}
/* ---------- cameras ----------
   Chase: a heavy, cinematic follow (the offset and the view lag behind turns), a soft speed-dependent FOV with a kick when the
   afterburner lights, and smooth noise for shake: turbulence/airframe buffet that grows with speed, G and weather, and sharp
   decaying impact shake from shake(k). Cockpit: locked to the jet for aiming, with a small G-sag and the same buffet.
   G effects: sustained hard pulls drain colour into a tunnel (greyout), hard pushes tint red; drawn by gfxOverlay (10-gfx). */
const CAM = { mode: 'chase', pos: null, look: null, q: null, shake: 0, fov: 70, ck: null, off: null, deadT: 0, orbit: 0, fpsBlend: 0, kick: 0, wasBoost: false, gx: 0, rx: 0, gk: 0, nt: 0, bf: 0 };
function camInit() { CAM.pos = new THREE.Vector3(); CAM.look = new THREE.Vector3(); CAM.q = new THREE.Quaternion(); CAM.off = new THREE.Vector3(0, 6, 30); CAM.mode = S.set.cam === 'cockpit' ? 'cockpit' : 'chase'; CAM.shake = 0; CAM.kick = 0; CAM.gx = 0; CAM.rx = 0; CAM.gk = 0; }
function shake(k) { CAM.shake = Math.min(1.6, CAM.shake + k * (S.set.shake ?? 1)); }
function camToggle() {
  CAM.mode = CAM.mode === 'chase' ? 'cockpit' : 'chase'; S.set.cam = CAM.mode; saveSoon();
  if (typeof SFX === 'function') SFX('select');
  camApplyMode();
}
function camApplyMode() {
  const me = PLAY && PLAY.me; if (!me) return;
  const fp = CAM.mode === 'cockpit' && me.alive;
  if (me.obj) me.obj.visible = !fp;
  if (fp && !CAM.ck && typeof makeCockpit === 'function') { try { CAM.ck = makeCockpit(me.look.cockpit || 'c0', me.jet.id); G.cam.add(CAM.ck); } catch (e) { console.error(e); CAM.ck = null; } }
  if (CAM.ck) CAM.ck.visible = fp;
  camBtnLabel();
}
/* the HUD's view button shows which view you are in (tap / click it, or press the camera key, to switch) */
function camBtnLabel() {
  const b = typeof document !== 'undefined' && document.querySelector('[data-hd="cam"]'); if (!b) return;
  const fp = CAM.mode === 'cockpit', k = typeof keyOf === 'function' ? keyOf('camera') : 'C';
  b.innerHTML = `<b>${fp ? '1ST' : '3RD'}</b><small>VIEW</small>`; b.title = (fp ? 'First person (cockpit). Switch to third person' : 'Third person (chase). Switch to first person') + ' · ' + k;
}
function camDispose() { if (CAM.ck) { G.cam.remove(CAM.ck); CAM.ck.traverse(o => { if (o.geometry) o.geometry.dispose(); }); CAM.ck = null; } if (typeof gfxOverlayHide === 'function') gfxOverlayHide(); }
// smooth value noise in -1..1 (a few incommensurate sines: cheap, no allocations)
const camN = (t, s) => Math.sin(t * 1.0 + s) * .5 + Math.sin(t * 2.31 + s * 1.7) * .3 + Math.sin(t * 4.67 + s * 2.9) * .2;
function camStep(dt) {
  const P = PLAY, me = P.me, c = P.spec && P.spec.alive ? P.spec : me;
  const ratio = cl((c.spd - 60) / 180, 0, 1);
  // afterburner: a quick FOV kick on light-up that settles into a slightly wider view
  if (c.boosting && !CAM.wasBoost) CAM.kick = 1; CAM.wasBoost = c.boosting; CAM.kick = Math.max(0, CAM.kick - dt * 1.6);
  CAM.fov = damp(CAM.fov, S.set.fov + ratio * 7 + (c.boosting ? 5 : 0), 2.5, dt);
  const fov = CAM.fov + Math.sin(Math.min(1, 1 - CAM.kick) * PI) * 4 * (CAM.kick > 0 ? 1 : 0);
  if (Math.abs(G.cam.fov - fov) > .05) { G.cam.fov = fov; G.cam.updateProjectionMatrix(); }
  // G load on the pilot (-1..1 of the jet's pitch authority, scaled by speed) → greyout / red-out
  const pull = c.alive && c.spec ? cl((c.pr || 0) / c.spec.pitch, -1, 1) * cl((c.spd - 50) / 120, 0, 1) : 0;
  CAM.gk = damp(CAM.gk, pull, 6, dt);
  if (CAM.gk > .62) CAM.gx = Math.min(1.6, CAM.gx + (CAM.gk - .62) * dt * 1.25); else CAM.gx = Math.max(0, CAM.gx - dt * (CAM.gk < .3 ? .7 : .35));
  if (CAM.gk < -.55) CAM.rx = Math.min(1.2, CAM.rx + (-CAM.gk - .55) * dt * 2.2); else CAM.rx = Math.max(0, CAM.rx - dt * .8);
  CAM.nt += dt;
  let sk = CAM.shake; CAM.shake = Math.max(0, CAM.shake - dt * 1.6);
  // buffet: airframe rumble that grows with speed past cruise, hard pulls, the afterburner and the weather
  const turb = typeof weatherShake === 'function' && WORLD ? weatherShake() : 0;
  CAM.bf = damp(CAM.bf, (c.boosting ? .12 : 0) + turb * .2 + (c.spd > c.spec.vmax ? .06 + (c.spd - c.spec.vmax) / 900 : 0) + Math.max(0, Math.abs(CAM.gk) - .5) * .25 + ((c.agl ?? 999) < 60 ? .05 : 0), 3, dt);
  const sset = S.set.shake ?? 1;
  if (!me.alive && !(P.spec && P.spec.alive)) {
    // waiting to respawn: a slow cinematic orbit around the wreck
    CAM.orbit += dt * .3; const w = me.wreckPos || me.pos;
    V1.set(Math.sin(CAM.orbit) * 75, 28 + Math.sin(CAM.orbit * .7) * 8, Math.cos(CAM.orbit) * 75).add(w);
    if (typeof groundY === 'function' && WORLD) { let gy = -1e9; for (const k of [0, .5, 1]) gy = Math.max(gy, groundY(lp(w.x, V1.x, k), lp(w.z, V1.z, k))); V1.y = Math.max(V1.y, gy + 12); }
    G.cam.position.lerp(V1, 1 - Math.exp(-2 * dt));
    if (typeof groundY === 'function' && WORLD) { const gy = groundY(G.cam.position.x, G.cam.position.z) + 6; if (G.cam.position.y < gy) G.cam.position.y = gy; }
    M4.lookAt(G.cam.position, w, V2.set(0, 1, 0)); QQ.setFromRotationMatrix(M4); G.cam.quaternion.slerp(QQ, 1 - Math.exp(-4 * dt));
    if (CAM.ck) CAM.ck.visible = false;
    CAM.gx = 0; CAM.rx = 0;
    if (typeof gfxOverlay === 'function') gfxOverlay({ tunnel: 0, red: 0, ck: false, spd: 0, dt });
    return;
  }
  const fp = CAM.mode === 'cockpit' && c === me;
  if (fp) {
    const ey = (me.obj && me.obj.userData.eyeY) || 1.2;
    // the head sinks a little under positive G and lifts under negative G
    G.cam.position.copy(c.pos).addScaledVector(c.up, ey - CAM.gk * .07).addScaledVector(c.fwd, (c.jet.look || { len: 14 }).len * .18);
    G.cam.quaternion.copy(c.q);
    if (IN.back) { QQ.setFromAxisAngle(V1.set(0, 1, 0), PI); G.cam.quaternion.multiply(QQ); }
    if (CAM.ck && typeof updateCockpit === 'function') updateCockpit(CAM.ck, cockpitState(c));
  } else {
    const L = c.jet.look || { len: 14 }, back = (c.ground ? 11 : 15) + L.len * (c.ground ? .95 : 1.05) + ratio * 7, upo = (c.ground ? 3.2 : 4.5) + L.len * .2;
    const aimCam = IN.aimMode && c === me && !IN.back && !c.ground && !c.hoverOn;
    const dir = aimCam ? c.aim : c.fwd;
    // the offset in the jet's frame is smoothed, so the camera swings wide behind turns and drops back when it accelerates
    V1.copy(dir).multiplyScalar(IN.back && c === me ? back * 1.2 : -back);
    V2.copy(aimCam ? V3.set(0, 1, 0).lerp(c.up, .35).normalize() : c.up).multiplyScalar(upo);
    V1.add(V2);
    CAM.off.lerp(V1, 1 - Math.exp(-(aimCam ? 12 : 4.5) * dt));
    G.cam.position.copy(c.pos).add(CAM.off);
    const la = V3.copy(c.pos).addScaledVector(dir, IN.back && c === me ? -80 : 140);
    if (!aimCam) la.addScaledVector(c.up, 4);
    const camUp = aimCam ? V4.set(0, 1, 0) : V4.set(0, 1, 0).lerp(c.up, .7).normalize();
    M4.lookAt(G.cam.position, la, camUp); QQ.setFromRotationMatrix(M4);
    G.cam.quaternion.slerp(QQ, 1 - Math.exp(-(aimCam ? 16 : 7) * dt));
    if (P.md && P.md.camFix) P.md.camFix(G.cam.position, c);
  }
  // shake: slow buffet + fast impact jolts, both smooth noise (no per-frame jitter)
  const t = CAM.nt, bA = CAM.bf * .006 * sset * (fp ? .7 : 1), iA = Math.min(1.6, sk) * .016 * sset;
  if (bA + iA > 1e-5) {
    G.cam.rotateX(camN(t * 9, 1.3) * bA + camN(t * 31, 4.1) * iA);
    G.cam.rotateY(camN(t * 8, 7.7) * bA + camN(t * 29, 2.2) * iA);
    G.cam.rotateZ((camN(t * 6, 3.9) * bA + camN(t * 23, 9.1) * iA) * .6);
  }
  // keep the camera above the ground and out of the cloud sea
  if (typeof groundY === 'function' && WORLD) { const gy = groundY(G.cam.position.x, G.cam.position.z) + (fp ? .4 : 3); if (G.cam.position.y < gy) G.cam.position.y = gy; }
  sunFollow(c.pos);
  if (typeof gfxOverlay === 'function') gfxOverlay({ tunnel: c === me ? cl((CAM.gx - .25) / .9, 0, 1) : 0, red: c === me ? cl((CAM.rx - .15) / .7, 0, 1) : 0, ck: fp, spd: c.spd, dt });
}
function cockpitState(c) {
  const e = EU.setFromQuaternion(c.q, 'YXZ');
  return { spd: c.spd, alt: c.agl ?? c.pos.y, msl: c.pos.y, thr: c.thr, boost: c.boost / c.spec.boostCap, hp: c.hp / c.spec.hp, heading: e.y, pitch: e.x, roll: e.z,
    warn: c.warn, heat: c.heat, darts: c.darts, dartsMax: c.spec.darts, lock: c.lock.k, t: G.t, gear: c.gear, vs: c.vs || 0, aoa: (c.aoa || 0) / DEG, flaps: c.flaps || 0, hover: c.hover || 0,
    ground: !!c.ground, brake: c.brakeK || 0, g: c.gl || 1, boosting: !!c.boosting, ab: !!c.boosting && c.spec.eng === 'ab', armed: !!c.armed, kind: c.spec.eng };
}
