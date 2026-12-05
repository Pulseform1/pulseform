// Chaos events: announced with a big animated banner, each lasts a little while and messes with physics, traffic or vehicles.
const CHAOS = { haz: [], next: 0, t: 0, dur: 0, spawnT: 0, def: null };
const EVT = Object.fromEntries(EVENTS.map(e => [e.id, e]));
function chaosReset() { CHAOS.next = 0; if (G.eventId) endEvent(); clearHazards(); }
function scheduleNext() {
  const m = MODES[G.mode], rangeS = m && m.chaos;
  if (G.mode === 'free' && !S.set.frc) { CHAOS.next = Infinity; return; }
  const r = rangeS || [90, 150];
  CHAOS.next = G.clock + rand(r[0], r[1]);
}
// career skips the rubber duck rain and the beach ball storm
const chaosPool = () => G.mode === 'career' ? EVENTS.filter(e => e.id !== 'ducks' && e.id !== 'balls') : EVENTS;
function startEvent(id, o = {}) {
  if (G.eventId) endEvent();
  const def = EVT[id]; if (!def) return;
  G.eventId = id; CHAOS.def = def; CHAOS.t = 0; CHAOS.dur = o.dur || def.dur; CHAOS.spawnT = 0;
  let sub = def.sub;
  if (id === 'malf') { const mf = o.malf ? MALFUNCTIONS.find(x => x.id === o.malf) : pick(MALFUNCTIONS); G.malf = mf.id; sub = mf.sub; }
  if (id === 'lowgrav') { G.gravity = .35; PH.world.gravity = { x: 0, y: -PH.G * .35, z: 0 }; }
  if (id === 'wind') { const a = o.ang !== undefined ? o.ang : rand(0, TAU); U.windDir.value.set(Math.cos(a), Math.sin(a)); U.wind.value = 4; windSet(1); }
  if (id === 'bouncy') for (const p of PK.list) if (p.body) p.body.collider(0).setRestitution(.95);
  showBanner(def, sub);
  sfx('event'); shake(.3); AU.intensity = 1;
  const i = EVENTS.indexOf(def);
  if (!(S.st.ev & (1 << i))) { S.st.ev |= 1 << i; if (S.st.ev === (1 << EVENTS.length) - 1) achieve('chaos'); saveSoon(); }
  if (G.run) G.run.events++;
}
function endEvent() {
  const id = G.eventId; if (!id) return;
  if (id === 'lowgrav') { G.gravity = 1; PH.world.gravity = { x: 0, y: -PH.G, z: 0 }; }
  if (id === 'wind') { U.wind.value = 1; windSet(0); }
  if (id === 'bouncy') for (const p of PK.list) if (p.body) p.body.collider(0).setRestitution(PKG[p.type].rest);
  G.eventId = null; G.malf = null; CHAOS.def = null; AU.intensity = 0;
  for (const h of CHAOS.haz) h.life = Math.min(h.life, 4);
  $('#hEvent').hidden = true;
}
function updateChaos(dt) {
  if (!G.playing) return;
  if (!NET.active && CHAOS.next && G.clock > CHAOS.next && !G.eventId) { startEvent(pick(chaosPool()).id); scheduleNext(); }
  if (!NET.active && !CHAOS.next) scheduleNext();
  if (G.eventId) {
    CHAOS.t += dt; CHAOS.spawnT -= dt;
    const left = CHAOS.dur - CHAOS.t, P = G.player, c = P.vehicle ? P.vehicle.pos : P.pos;
    const ev = $('#hEvent'); ev.hidden = false; $('#hEvIcon').textContent = CHAOS.def.icon; $('#hEvName').textContent = CHAOS.def.name.replace('!', '') + ' ' + Math.ceil(left) + 's'; $('#hEvBar').style.width = clamp(left / CHAOS.dur * 100, 0, 100) + '%';
    const cap = G.quality.id === 'low' ? 7 : 12;
    if (G.eventId === 'balls' && CHAOS.spawnT < 0 && CHAOS.haz.length < cap) { CHAOS.spawnT = 1.2; spawnHazard('ball', c); }
    if (G.eventId === 'carts' && CHAOS.spawnT < 0 && CHAOS.haz.length < cap) { CHAOS.spawnT = 1.4; spawnHazard('cart', c); }
    if (G.eventId === 'ducks' && CHAOS.spawnT < 0 && CHAOS.haz.length < cap + 2) { CHAOS.spawnT = 1; spawnHazard('duck', c); }
    if (G.eventId === 'wind') { if (P.vehicle) { P.vehicle.vel.x += U.windDir.value.x * dt * 2.2; P.vehicle.vel.z += U.windDir.value.y * dt * 2.2; } if (Math.random() < dt * 10 * G.quality.parts) spawnFX(FX.puff, { x: c.x + rand(-20, 20) - U.windDir.value.x * 15, y: c.y + rand(1, 8), z: c.z + rand(-20, 20) - U.windDir.value.y * 15, vx: U.windDir.value.x * 14, vy: rand(-1, 1), vz: U.windDir.value.y * 14, life: 2, s: .12, drag: 0, col: pick([0x6fd35a, 0xffd23f, 0xe0a050]), grow: 0 }); }
    if (G.eventId === 'boost' && Math.random() < dt * 20 * G.quality.parts) puff(tmpV.copy(c).add(tmpV2.set(0, .5, 0)), 1, pick(CONFETTI), { s: .25, up: .2, sp: .5, life: .6 });
    if (G.eventId === 'slip' && Math.random() < dt * 6 * G.quality.parts) spawnFX(FX.puff, { x: c.x + rand(-6, 6), y: c.y + .2, z: c.z + rand(-6, 6), vx: 0, vy: rand(.5, 1.5), vz: 0, life: 1.4, s: .18, col: 0xdff6ff, grow: .5 });
    if (!NET.active && left <= 0) endEvent();
    if (NET.active && left <= -2) endEvent();
  }
  updateHazards(dt);
}
const HAZM = {};
function hazardMesh(kind) {
  const g = new T.Group(), add = (geo, c, x, y, z, a = 1, b = a, d = a, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, HAZM[c] || (HAZM[c] = M({ color: c, rough: .35 }))); m.position.set(x, y, z); m.scale.set(a, b, d); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  if (kind === 'ball') { const cols = [0xff6fae, 0xffffff, 0x3aa0ff, 0xffffff, 0xffd23f, 0xffffff]; for (let i = 0; i < 6; i++) { const geo = GEO.cache['bseg' + i] || (GEO.cache['bseg' + i] = new T.SphereGeometry(2, 16, 12, i / 6 * TAU, TAU / 6)); add(geo, cols[i], 0, 0, 0); } add(sphereGeo(8), 0xffffff, 0, 2, 0, .3, .1, .3); }
  if (kind === 'cart') {
    add(roundedBox(1.1, .8, 1.5, .08, 1), 0xb9c4d8, 0, .35, 0); add(roundedBox(1.2, .1, 1.6, .04, 1), 0xf0533a, 0, .78, 0);
    add(BX, 0xf0533a, 0, .95, -.85, 1.1, .08, .08); for (const [x, z] of [[-.45, .6], [.45, .6], [-.45, -.6], [.45, -.6]]) add(sphereGeo(6), 0x2b2d42, x, -.4, z, .14);
    add(roundedBox(.5, .4, .4, .06, 1), 0xffd23f, .2, .45, .2); add(roundedBox(.4, .5, .3, .06, 1), 0x22c3b4, -.25, .5, -.2);
  }
  if (kind === 'duck') { add(sphereGeo(14), 0xffd23f, 0, 0, 0, 1.3, 1, 1.5); add(sphereGeo(12), 0xffd23f, 0, 1.1, .8, .8); add(sphereGeo(10), 0xff8a1f, 0, .95, 1.55, .4, .2, .45); for (const s of [-1, 1]) add(sphereGeo(6), 0x1a1a24, s * .35, 1.35, 1.4, .12); add(sphereGeo(10), 0xffc000, 0, .5, -1.3, .5, .6, .4, .5); }
  G.scene.add(g);
  return g;
}
function spawnHazard(kind, c) {
  const R = RAP, a = rand(0, TAU), d = kind === 'duck' ? rand(4, 22) : rand(22, 34);
  let x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y;
  if (kind === 'cart') { const cc = collideCircle(x, z, 1, groundAt(x, z, c.y + 5), 1.5); x = cc.x; z = cc.z; y = groundAt(x, z, c.y + 6) + 1; }
  else y = c.y + (kind === 'duck' ? rand(18, 26) : rand(8, 14));
  const r = kind === 'ball' ? 2 : kind === 'duck' ? 1.3 : .8;
  const toP = V3(c.x - x, 0, c.z - z).normalize();
  const vel = kind === 'cart' ? toP.multiplyScalar(rand(9, 13)) : kind === 'ball' ? toP.multiplyScalar(rand(5, 9)).add(V3(0, -2, 0)) : V3(rand(-1, 1), -4, rand(-1, 1));
  const body = PH.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(vel.x, vel.y, vel.z).setAngularDamping(kind === 'cart' ? 2 : .3).setCcdEnabled(true));
  const cd = kind === 'cart' ? R.ColliderDesc.roundCuboid(.5, .45, .7, .1) : R.ColliderDesc.ball(r);
  cd.setMass(kind === 'ball' ? 6 : kind === 'duck' ? 10 : 30).setRestitution(kind === 'ball' ? .85 : kind === 'duck' ? .6 : .15).setFriction(kind === 'cart' ? .05 : .6).setCollisionGroups(groups(GRP.HAZ, GRP.STATIC | GRP.PKG | GRP.HAZ | GRP.RAG | GRP.KIN));
  PH.world.createCollider(cd, body);
  const mesh = (CHAOS.pool && CHAOS.pool[kind] && CHAOS.pool[kind].pop()) || hazardMesh(kind);
  mesh.visible = true; if (!mesh.parent) G.scene.add(mesh);
  CHAOS.haz.push({ kind, body, mesh, r, life: 40, bonked: 0, pv: vel.clone() });
}
function updateHazards(dt) {
  const P = G.player;
  for (let i = CHAOS.haz.length - 1; i >= 0; i--) {
    const h = CHAOS.haz[i]; h.life -= dt;
    const t = h.body.translation(), r = h.body.rotation(), v = h.body.linvel();
    h.mesh.position.set(t.x, t.y - (h.kind === 'cart' ? .1 : 0), t.z); h.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    const dv = Math.hypot(v.x - h.pv.x, v.y - h.pv.y, v.z - h.pv.z); h.pv.set(v.x, v.y, v.z);
    if (dv > 6) { sfx(h.kind === 'duck' ? 'squeak' : h.kind === 'ball' ? 'boing' : 'impact', { pos: h.mesh.position, v: .6 }); }
    if (h.kind === 'cart' && Math.hypot(v.x, v.z) < 4 && P && h.life > 4) { const dx = P.pos.x - t.x, dz = P.pos.z - t.z, d = Math.hypot(dx, dz) || 1; if (d < 40) h.body.applyImpulse({ x: dx / d * 60 * dt, y: 0, z: dz / d * 60 * dt }, true); }
    if (h.kind === 'ball' && G.eventId === 'balls' && Math.random() < dt * .3) h.body.applyImpulse({ x: rand(-10, 10), y: 40, z: rand(-10, 10) }, true);
    if (h.life < 0 || t.y < -20) {
      puff(h.mesh.position, 6, 0xffffff); removeBody(h.body);
      h.mesh.visible = false; CHAOS.pool = CHAOS.pool || {}; (CHAOS.pool[h.kind] = CHAOS.pool[h.kind] || []).push(h.mesh);
      CHAOS.haz.splice(i, 1);
    }
  }
}
function clearHazards() { for (const h of CHAOS.haz) h.life = 0; updateHazards(0); }
function showBanner(def, sub) {
  const b = $('#banner'); $('#bnIcon').textContent = def.icon; $('#bnName').textContent = def.name; $('#bnSub').textContent = sub; b.querySelector('.bn-kick').textContent = 'CHAOS EVENT!';
  b.hidden = false; b.classList.remove('out'); b.classList.remove('detour');
  clearTimeout(showBanner.t1); clearTimeout(showBanner.t2);
  showBanner.t1 = setTimeout(() => b.classList.add('out'), 2800);
  showBanner.t2 = setTimeout(() => { b.hidden = true; }, 3250);
}
