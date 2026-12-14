/* ---------- the shooting and the missions ----------
   Hold the fire button (or the mouse) to zoom into the scope; move to aim; let go to fire a round. Rounds are real projectiles:
   they fly, drop on Heavy Rounds levels, drift in Crosswind, bounce off mirrors, and only hit what they touch. */
let PLAY = null;
const IN = { hold: false, holdT: 0, pid: null, lx: 0, ly: 0, dragPid: null, dx: 0, dy: 0, locked: false, cancel: false };
const blasterStats = id => { const b = BBY[id] || BLASTERS[0], up = hqPerk('upgrade', S.hq.upgrade).n; return { pow: b.st.pow, vel: 200 + b.st.vel * 60, stab: Math.min(10.5, b.st.stab + up), mag: 2.4 + b.st.zoom * .62, cd: Math.max(.22, 1.12 - b.st.rof * .085) * (b.sp === 'rapid' ? .6 : 1), sp: b.sp }; };
// a level in play: L is the generated level; mode is 'campaign' or one of the extra modes (45-modes); opts carries mode details
function startLevel(L, mode = 'campaign', opts = {}) {
  validateLevel(L);
  if (PLAY) endPlayObjects();
  freeLevelGpu(); buildWorld(L);
  const bl = opts.blaster || S.eq.bl;
  PLAY = { L, mode, opts, bl, B: blasterStats(bl), t: 0, real: 0, state: 'intro', introT: 0, objs: [], proj: [], shots: 0, hits: 0, misses: 0, streak: 0, bestStreak: 0, score: 0,
    yaw: 0, pitch: -.06, zk: 0, cd: 0, kick: 0, sway: { x: 0, y: 0 }, ammo: L.ammo || Infinity, timeLeft: L.time0 || 0, nextSwitch: 0, escapes: 0, friendHits: 0, weakHits: 0, coreFound: false,
    spawnI: 0, gens: [], boss: null, orbs: [], hp: 3, slow: 1, killcam: null, msg: '', msgT: 0, round: 0, roundT: 0, roundScore: [0, 0, 0], popT: 0, chainBest: 0, ended: false, wind: L.mods.wind || 0, drop: L.mods.drop || 0,
    longest: 0, rnd: rng(L.seed ^ 0x51ab), done: false, killsBy: { robots: 0, drones: 0, holo: 0, balloons: 0, switches: 0 } };
  const P = PLAY, r = rng(L.seed ^ 0x77);
  P.B.mag *= cl((L.dist[0] + L.dist[1]) / 2 / 55, 1, 5);   // long-range levels: a stronger scope so far targets are a fair size
  for (const t of L.targets) addObj(t, r);
  for (const g of L.gens) { const m = generatorModel(); m.position.set(g.x, 0, g.z); G.world.add(m); P.gens.push({ g: m, hp: g.hp, max: g.hp, x: g.x, z: g.z, hitT: 0 }); }
  P.wallMs = L.walls.map(w => { const m = M('box', L.mission === 'puzzle' ? new THREE.MeshStandardMaterial({ color: '#9fd8ff', roughness: .1, metalness: .2, transparent: true, opacity: .32, depthWrite: false }) : mat('#8a8478', { roughness: .85 }), w.x, w.y, w.z, w.w, w.h, w.dpt);   /* trick-shot walls are bulletproof glass: you see the target, you bank the shot */ if (L.mission === 'puzzle') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#d8f2ff' })); m.add(e); } m.castShadow = m.receiveShadow = true; G.world.add(m); return m; });
  P.mirrors = L.mirrors.map(m => { const o = mirrorModel(m); G.world.add(o); return { m, o }; });
  P.weights = L.weights.map(w => { const o = weightModel(w); G.world.add(o); const ob = { w, o, state: 'hang', y: w.y, vy: 0, hits: o.userData.hits, alive: true, isWeight: true }; return ob; });
  if (L.core) { const c = coreModel(); c.position.set(L.core.x, L.core.y, L.core.z); G.world.add(c); P.coreObj = { g: c, hits: c.userData.hits, alive: true, isCore: true, t: { k: 'core' } }; }
  if (L.boss) { const bm = bossModel(L.boss); bm.position.set(L.boss.x, L.boss.y, L.boss.z); bm.rotation.y = L.boss.kind === 'dragon' ? PI : 0; /* face the perch (the wyrm is built head-first along -z) */ if (G.q.props >= .6) outlineObj(bm, 1.03); G.world.add(bm); P.boss = { g: bm, B: L.boss, cores: bm.userData.cores, parts: bm.userData.parts, left: L.boss.cores, cycle: 0, phase: 1, orbT: 4, hitT: 0, dead: false }; }
  // the blaster in your hands
  if (G.vm) { G.cam.remove(G.vm); dropDyn(G.vm); freeTree(G.vm); }
  G.vm = blasterModel(BBY[bl] || BLASTERS[0], S.eq.sk, S.eq.ch); G.vm.scale.setScalar(.55); G.vm.rotation.set(0, PI / 2 + .05, 0); G.vm.position.set(.3, -.27, -.72); G.cam.add(G.vm); { const mz = G.vm.userData.muzzle, mf = M('cone', new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }), mz.x + .07, mz.y, 0, .08, .18, .08, 0, 0, -PI / 2); mf.visible = false; G.vm.add(mf); G.vm.userData.mf = (BBY[bl] || BLASTERS[0]).frame === 'arc' ? null : mf; }
  P.ready = true; clearSight(P.objs, true);
  G.cam.clearViewOffset(); G.cam.position.set(0, L.perchH, 0); G.cam.fov = 62; G.cam.updateProjectionMatrix();
  P.state = S.set.intro && !opts.noIntro ? 'intro' : 'aim';
  if (P.state === 'aim') P.introT = 9;
  hudShow(); SFX('start'); music(L.boss ? 'boss' : 'play');
  if (mode === 'campaign') { const b = S.best[L.n] || {}; b.seed = L.seed; S.best[L.n] = b; saveSoon(); }
}
const isZombie = k => k === 'robot' || k === 'holo' || k === 'crawler' || k === 'popup';
function addObj(t, r) {
  const P = PLAY; let g;
  switch (t.k) { case 'robot': g = robotModel(t, r); break; case 'drone': g = droneModel(t, r); break; case 'holo': g = holoModel(t, r); break; case 'balloon': g = balloonModel(t); break; case 'switch': g = switchModel(t); break; case 'crawler': g = crawlerModel(t); break; case 'popup': g = popupModel(t); break; default: g = robotModel(t, r); }
  g.position.set(t.x, t.y, t.z); g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(-t.x, -t.z); /* face the perch */ g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (t.shield) { const sh = M('sph', new THREE.MeshBasicMaterial({ color: '#7fe8ff', transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }), 0, (isZombie(t.k) ? 1.4 : 0) * t.r, 0, 4.4 * t.r, 4.4 * t.r, 4.4 * t.r); g.add(sh); g.userData.shield = sh; }
  if (G.q.props >= .6) outlineObj(g);
  if (t.delay > 0) g.visible = false;
  G.world.add(g);
  let cm = null; if (t.cover) { cm = coverModel(t.cover, P.L.world, rng(hash32('cover' + t.x + ',' + t.z))); cm.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); if (G.q.props >= .6) outlineObj(cm, 1.03); G.world.add(cm); }
  const o = { t, g, cm, coverOn: !!cm, aim: t.aim || 0, pk: 1, shield: t.shield, alive: true, bx: t.x, by: t.y, bz: t.z, hits: g.userData.hits, born: P.t, slowT: 0, lx: t.x, ly: t.y, lz: t.z, vx: 0, vy: 0, vz: 0, mt: 0, solid: true, active: !(t.delay > 0) };
  P.objs.push(o); if (P.ready) clearSight([o]); return o;
}
/* every target can be seen from the perch: scenery is only for looks (rounds pass through it), so anything standing between the
   perch and a target, or anywhere along the path a target moves, is removed. Bushes and trees are single copies inside one big
   instanced mesh, so only the copy in the way goes. */
const RC = { m: null, z: null };
// where a target's body can be over the whole level: its movement is sampled densely over a full cycle (the same formulas as
// stepTargets), and at every spot each of its hit points is checked, so no prop can hide it partway along its path
function pathAt(o, k) {
  const t = o.t, mv = t.mv || { t: 'static' }, w = mv.ax ? (mv.sp || 1) / mv.ax : 1, a = k * TAU;
  let x = o.bx, y = o.by, z = o.bz;
  switch (mv.t) {
    case 'patrol': x += Math.sin(a + mv.ph) * mv.ax; break;
    case 'hover': y += Math.sin(a + mv.ph) * mv.ay; break;
    case 'circle': x += Math.cos(a + mv.ph) * mv.ax; z += Math.sin(a + mv.ph) * mv.ax * .6; break;
    case 'strafe': x += Math.sin(a + mv.ph) * mv.ax; break;
    case 'fig8': x += Math.sin(a + mv.ph) * mv.ax; y += Math.sin(2 * (a + mv.ph)) * mv.ax * .3; break;
    case 'rise': y += ((PLAY.L.ceiling || 40) - o.by) * k; x += Math.sin(a * 2 + mv.ph) * mv.ax; break;
  }
  return { x, y, z };
}
function objPts(o) {
  const t = o.t;
  if (t.mv && t.mv.t === 'walk') { const g = PLAY.gens[t.g], out = []; if (g) for (let k = 0; k <= 12; k++) for (const hy of [ZHEAD, ZCHEST, ZHIP]) out.push({ x: lp(o.bx, g.x, k / 12), y: hy * t.r, z: lp(o.bz, g.z, k / 12) }); return out; }
  if (t.mv && t.mv.t === 'pop') return [{ x: t.x, y: ZHEAD * t.r, z: t.z }, { x: t.x, y: ZCHEST * t.r, z: t.z }];
  // body points relative to the target's origin: a covered target only needs the part that shows over its cover
  let offs;
  if (t.cover) { const v = visPoint(t); offs = [{ x: 0, y: v.y - t.y, z: 0 }]; }
  else if (isZombie(t.k)) offs = [ZHEAD, ZCHEST, ZHIP].map(h => ({ x: 0, y: h * t.r, z: 0 }));
  else { o.g.updateMatrixWorld(true); const gp = o.g.getWorldPosition(new THREE.Vector3()); offs = [{ x: 0, y: 0, z: 0 }].concat((o.hits || []).map(h => { const p = h.o.getWorldPosition(new THREE.Vector3()); return { x: p.x - gp.x, y: p.y - gp.y, z: p.z - gp.z }; })); }
  const moving = t.mv && t.mv.t !== 'static', N = moving ? 24 : 1, out = [];
  for (let i = 0; i < N; i++) { const c = moving ? pathAt(o, i / N) : { x: o.bx, y: o.by, z: o.bz }; for (const d of offs) out.push({ x: c.x + d.x, y: c.y + d.y, z: c.z + d.z }); }
  return out;
}
function clearSight(objs, withBoss, given) {
  const P = PLAY; if (!P) return; if (!given) G.world.updateMatrixWorld(true); /* freshly built scenery has no world matrices until the first render: without this the rays miss it */ RC.m = RC.m || new THREE.Matrix4(); RC.z = RC.z || new THREE.Matrix4().makeScale(0, 0, 0);
  const skip = new Set([...P.objs.map(o => o.g), ...P.objs.map(o => o.cm).filter(Boolean), ...P.mirrors.map(m => m.o), ...P.weights.map(w => w.o), ...P.gens.map(g => g.g), ...(P.wallMs || [])]);
  if (P.boss) skip.add(P.boss.g); if (P.coreObj) skip.add(P.coreObj.g);
  const roots = G.world.children.filter(c => !skip.has(c) && c.visible), eye = new THREE.Vector3(0, P.L.perchH - .05, 0), rc = new THREE.Raycaster(), to = new THREE.Vector3();
  const pts = given || []; if (!given) for (const o of objs) pts.push(...objPts(o));
  if (withBoss && P.boss) { P.boss.g.updateMatrixWorld(true); for (const c of P.boss.cores) pts.push(c.g.getWorldPosition(new THREE.Vector3())); }
  const big = (geo_, mw) => { if (!geo_.boundingSphere) geo_.computeBoundingSphere(); return geo_.boundingSphere.radius * mw.getMaxScaleOnAxis() > 120; };
  let gone = 0;
  for (const p of pts) for (let pass = 0; pass < 6; pass++) {
    to.set(p.x, p.y, p.z).sub(eye); const dist = to.length(); rc.set(eye, to.normalize()); rc.far = dist - 1.2;
    const hit = rc.intersectObjects(roots, true).find(h => h.object.visible && !h.object.userData.ol && h.object.material && !(h.object.material.transparent && h.object.material.opacity < .5) && !(h.object.material.side === THREE.BackSide));
    if (!hit) break; const ob = hit.object;
    if (ob.isInstancedMesh && hit.instanceId !== undefined) {
      ob.getMatrixAt(hit.instanceId, RC.m); RC.m.premultiply(ob.matrixWorld); if (big(ob.geometry, RC.m)) break;
      ob.setMatrixAt(hit.instanceId, RC.z); ob.instanceMatrix.needsUpdate = true;
      if (ob.parent && ob.parent !== G.world) for (const sib of ob.parent.children) if (sib !== ob && sib.isInstancedMesh && sib.count === ob.count) { sib.setMatrixAt(hit.instanceId, RC.z); sib.instanceMatrix.needsUpdate = true; }
    } else {
      if (big(ob.geometry, ob.matrixWorld)) break;
      let top = ob; while (top.parent && top.parent !== G.world) top = top.parent;
      const bb = new THREE.Box3().setFromObject(top), sz = bb.getSize(new THREE.Vector3()); (Math.max(sz.x, sz.z) < 150 && sz.y < 400 ? top : ob).visible = false;
    }
    gone++;
  }
  if (window.DE_TRACE) DE_TRACE.push({ k: 'clearSight', n: gone });
  return gone;
}
// take a target (and its cover) out of the world for good: Endless, Time Trial and Practice reuse the field
function dropObj(o) { G.world.remove(o.g); freeTree(o.g, true); if (o.cm) { G.world.remove(o.cm); o.cm = null; } o.coverOn = false; }
function endPlayObjects() { hudHide(); if (document.pointerLockElement) document.exitPointerLock(); }
// GPU memory: geometries built for one level (the blaster in your hands, baked target parts, targets already removed from the world) are freed
// when the level goes, so a long session doesn't pile them up. Shared shapes from geo() are kept. (Freeing is safe: three.js re-uploads on next use.)
function freeTree(root, keepBaked) { if (!root) return; const keep = new Set(Object.values(GEOS).concat(keepBaked ? Object.values(BAKED) : [])); root.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); }); }
function freeLevelGpu() {
  const keep = new Set(Object.values(GEOS)); for (const g of Object.values(BAKED)) if (g && g.dispose && !keep.has(g)) g.dispose();
  if (PLAY) for (const o of PLAY.objs) if (o.g && !o.g.parent) freeTree(o.g);
}
function dropDyn(root) { G.dyn = G.dyn.filter(o => { let p = o; while (p) { if (p === root) return false; p = p.parent; } return true; }); }
/* ---------- input ---------- */
let DE_LOCK = null;
function bindPlayInput() {
  const gl = $('gl'), lock = () => { if (!TOUCH && !document.pointerLockElement && gl.requestPointerLock) { try { const r = gl.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (er) {} } };
  DE_LOCK = lock;
  addEventListener('pointerdown', e => {
    if (!PLAY || PLAY.state === 'end' || e.target.closest('.hud-btn,.panel,.modal')) return;
    if (PLAY.state === 'intro') { PLAY.introT = 9; if (e.pointerType === 'mouse') lock(); return; }
    if (e.pointerType === 'mouse') {
      if (e.button === 2) { if (IN.hold) { IN.cancel = true; endHold(); } return; }   // right-click: cancel the shot
      if (e.button !== 0) return; lock(); beginHold(e.pointerId, e.clientX, e.clientY);
    }
    else if (e.target.closest('#fireBtn')) beginHold(e.pointerId, e.clientX, e.clientY);
    else if (IN.dragPid === null) { IN.dragPid = e.pointerId; IN.lx = e.clientX; IN.ly = e.clientY; }
  });
  addEventListener('contextmenu', e => { if (PLAY && PLAY.state !== 'end') e.preventDefault(); });
  // right button pressed while the left is held: browsers send no new pointerdown for a second button, but they do send mousedown
  addEventListener('mousedown', e => { if (e.button === 2 && PLAY && IN.hold) { IN.cancel = true; endHold(); } });
  addEventListener('pointermove', e => {
    if (!PLAY || PLAY.state !== 'aim') return;
    let dx = 0, dy = 0;
    if (document.pointerLockElement) { dx = e.movementX; dy = e.movementY; }
    else if (e.pointerType === 'mouse') { dx = e.movementX || 0; dy = e.movementY || 0; IN.lx = e.clientX; IN.ly = e.clientY; }
    else if (e.pointerId === IN.pid || e.pointerId === IN.dragPid) { dx = e.clientX - IN.lx; dy = e.clientY - IN.ly; IN.lx = e.clientX; IN.ly = e.clientY; }
    // some browsers report a huge jump on the first move after the pointer locks
    if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return;
    if (e.pointerId === IN.pid && TOUCH) { const fb = $('cancelBtn'); if (fb) { const rc = fb.getBoundingClientRect(); IN.cancel = e.clientX > rc.left && e.clientX < rc.right && e.clientY > rc.top && e.clientY < rc.bottom; fb.classList.toggle('on', IN.cancel); } }
    aimBy(dx, dy);
  });
  // mouse wheel: change the scope's zoom while holding (and remember it for the next shot)
  addEventListener('wheel', e => { if (!PLAY || PLAY.state !== 'aim') return; IN.zoomK = cl((IN.zoomK || 1) * (e.deltaY > 0 ? .88 : 1.14), .45, 1.6); e.preventDefault(); }, { passive: false });
  const up = e => { if (e.pointerId === IN.dragPid) IN.dragPid = null; if (e.pointerId === IN.pid) endHold(); };
  addEventListener('pointerup', up); addEventListener('pointercancel', e => { if (e.pointerId === IN.pid) { IN.cancel = true; endHold(); } if (e.pointerId === IN.dragPid) IN.dragPid = null; });
  addEventListener('keydown', e => {
    if (!PLAY) return;
    // Esc (without pointer lock: with it the browser takes the key and pointerlockchange pauses). Stop here so the menu's Esc handler doesn't close the new pause popup at once
    if (e.code === 'Escape' && PLAY.state === 'aim') { if (IN.hold) { IN.cancel = true; endHold(); } else pauseGame(); e.stopImmediatePropagation(); return; }
    if ((e.code === 'Space' || e.code === 'KeyF') && PLAY.state === 'aim' && !IN.hold && !e.repeat) { e.preventDefault(); beginHold('key', 0, 0); }
    if ((e.code === 'KeyP') && PLAY.state === 'aim') pauseGame();
    // arrow keys / WASD nudge the aim (fine aim for trackpads)
    const k = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
    if (k && PLAY.state === 'aim') { IN.keys = IN.keys || {}; IN.keys[e.code] = k; e.preventDefault(); }
  });
  addEventListener('keyup', e => { if ((e.code === 'Space' || e.code === 'KeyF') && IN.pid === 'key') endHold(); if (IN.keys) delete IN.keys[e.code]; });
  addEventListener('blur', () => { IN.keys = {}; if (IN.hold && IN.pid !== 'key') { IN.cancel = true; endHold(); } });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement || !PLAY || PLAY.state !== 'aim' || TOUCH) return;
    // Esc while locked: the browser eats the key, so treat losing the lock as "cancel the shot and pause"
    if (IN.hold && IN.pid !== 'key') { IN.cancel = true; endHold(); }
    pauseGame();
  });
}
function beginHold(pid, x, y) { if (!PLAY || PLAY.state !== 'aim' || PLAY.ended || PLAY.cd > 0 || PLAY.ammo <= 0) { if (PLAY && PLAY.ammo <= 0) SFX('empty'); return; } IN.hold = true; IN.holdT = 0; IN.pid = pid; IN.lx = x; IN.ly = y; IN.cancel = false; SFX('zoomIn'); $('fireBtn') && $('fireBtn').classList.add('held'); $('cancelBtn') && $('cancelBtn').classList.add('show'); }
function endHold() {
  if (!IN.hold) return; IN.hold = false; IN.pid = null; $('fireBtn') && $('fireBtn').classList.remove('held'); const cb = $('cancelBtn'); if (cb) cb.classList.remove('show', 'on');
  if (IN.cancel) { IN.cancel = false; SFX('zoomOut'); return; }
  fire();
}
function aimBy(dx, dy) {
  const P = PLAY, fovK = G.cam.fov / 62, sens = .0032 * S.set.sens * (TOUCH ? 1.25 : 1) * fovK * (S.set.aimAssist && overTarget() ? .55 : 1);
  P.yaw = cl(P.yaw - dx * sens, -FIELD_YAW, FIELD_YAW); P.pitch = cl(P.pitch - dy * sens * (S.set.invert ? -1 : 1), -.55, .42);
}
// is the crosshair over a live target right now (for the gentle aim slow-down)?
function overTarget() { const d = aimDir(), o = G.cam.position; for (const ob of PLAY.objs) { if (!ob.alive || !ob.active || ob.t.friendly) continue; for (const h of ob.hits) { const p = h.o.getWorldPosition(V1); const tt = (p.x - o.x) * d.x + (p.y - o.y) * d.y + (p.z - o.z) * d.z; if (tt < 0) continue; const cx = o.x + d.x * tt - p.x, cy = o.y + d.y * tt - p.y, cz = o.z + d.z * tt - p.z; if (cx * cx + cy * cy + cz * cz < h.r * h.r * 2.2) return true; } } return false; }
let V1, V2, V3, QQ;
function aimDir(extra = true) { const P = PLAY, y = P.yaw + (extra ? P.sway.x : 0), p = P.pitch + (extra ? P.sway.y : 0); return (V2 || (V2 = new THREE.Vector3())).set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); }
/* ---------- the rifle in your hands: recoil, muzzle flash, working the bolt, spent brass ---------- */
function vmStep(P, dt) {
  const vm = G.vm; if (!vm) return; vm.visible = P.zk < .6; const k = P.kick;
  vm.position.set(.3 + P.zk * .3, -.27 - P.zk * .4 - k * .03, -.72 + k * .14); vm.rotation.z = k * .22;
  if (vm.userData.mf) { vm.userData.mf.visible = k > .8 && vm.visible; vm.userData.mf.scale.set(.08, .14 + Math.random() * .1, .08); }
  const bo = vm.userData.bolt, kind = vm.userData.boltKind;
  if (bo) { if (bo.userData.x0 === undefined) bo.userData.x0 = bo.position.x;
    const cd = P.B.cd, u = cd > 0 ? 1 - Math.max(0, P.cd) / cd : 1;
    if (kind === 'bolt') { const s = cl((u - .1) / .75, 0, 1), lift = s < .2 ? s / .2 : s > .8 ? (1 - s) / .2 : 1, pull = s <= .2 || s >= .8 ? 0 : Math.sin((s - .2) / .6 * PI);
      bo.rotation.x = -lift * 1.1; bo.position.x = bo.userData.x0 - pull * .11;
      if (P.cd > 0 && s > 0 && !P.boltSnd) { P.boltSnd = true; SFX('bolt'); }
      if (P.cd > 0 && pull > .85 && !P.ejected) { P.ejected = true; ejectShell(); } }
    else { bo.position.x = bo.userData.x0 - Math.max(0, k - .55) / .45 * .07; if (k > .9 && !P.ejected && kind === 'semi') { P.ejected = true; ejectShell(); } } }
  for (const sh of FX2.shells || []) { sh.t += dt; sh.v.y -= 9 * dt; sh.m.position.addScaledVector(sh.v, dt); sh.m.rotation.x += dt * 14; sh.m.rotation.z += dt * 9; if (sh.t > .9) { G.cam.remove(sh.m); sh.dead = true; } }
  if (FX2.shells) FX2.shells = FX2.shells.filter(s => !s.dead);
}
function ejectShell() {
  const m = M('cyl', mat('#c8a03a', { std: true, metalness: 1, roughness: .25 }), .33, -.2, -.72, .012, .045, .012, 0, 0, PI / 2); G.cam.add(m);
  (FX2.shells = FX2.shells || []).push({ m, t: 0, v: new THREE.Vector3(1.4 + Math.random() * .5, 1.5 + Math.random() * .4, .25) }); setTimeout(() => SFX('shell'), 500);
}
/* ---------- firing ---------- */
function fire() {
  const P = PLAY; if (P.state !== 'aim' || P.cd > 0 || P.ammo <= 0) return;
  const d = aimDir().clone(), o = G.cam.position.clone().add(new THREE.Vector3(0, -.05, 0)), B = P.B;
  P.shots++; S.st.shots++; if (P.ammo !== Infinity) P.ammo--; P.cd = B.cd; P.kick = 1; P.ejected = false; P.boltSnd = false;
  const make = (off) => { const p = o.clone().add(off); const pr = { p, v: d.clone().multiplyScalar(B.vel), life: 5, hit: false, pierced: 0, bounced: 0, trail: newTrail(S.eq.tr), dist: 0, sp: B.sp, pow: B.pow, chain: 0, kills: 0 }; P.proj.push(pr); return pr; };
  if (B.sp === 'twin') { const side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(.35); make(side); make(side.clone().negate()).twin = true; } else make(new THREE.Vector3());
  // the finishing shot gets the slow-motion camera when it's on target and far enough to be worth watching
  if (S.set.slowmo && remainingNeeded() === 1 && P.proj.length) { const pr = P.proj[0], hit = predictHit(pr); if (hit && hit.tt > .18) { P.killcam = { pr, t: 0, hold: 0, fromPos: G.cam.position.clone(), fromQ: G.cam.quaternion.clone() }; S.st.slowmo++; } }
  SFX('fire', { b: BBY[P.bl] }); shake(.25); flash(G.cam.position.clone().add(d.clone().multiplyScalar(2)), '#ffe0a0', .6);
  hudUpdate();
}
const remainingNeeded = () => { const P = PLAY; if (P.boss) return P.boss.left; if (P.L.mission === 'defend' || P.L.mission === 'tourney' || P.mode === 'trial' || P.mode === 'endless' || P.mode === 'practice') return 99; return P.objs.filter(o => o.alive && !o.t.friendly && !o.t.immune && !o.t.bonus).length + P.weights.filter(w => w.state === 'hang').length; };
function predictHit(pr) {
  const P = PLAY, p = pr.p.clone(), v = pr.v.clone(); let tt = 0; const dt = 1 / 120;
  for (let i = 0; i < 360; i++) { v.y -= P.drop * dt; v.x += P.wind * dt * .5; const q = p.clone().addScaledVector(v, dt); tt += dt;
    let wt = null; for (const w of P.L.walls) { const r_ = segWall(p, q, w); if (r_ && (wt === null || r_.t < wt)) wt = r_.t; } for (const ob of P.objs) if (ob.coverOn) { const r_ = segWall(p, q, ob.t.cover); if (r_ && (wt === null || r_.t < wt)) wt = r_.t; }
    for (const ob of P.objs) { if (!ob.alive || ob.t.friendly || !ob.active || (ob.t.k === 'holo' && !ob.solid)) continue; for (const h of ob.hits) { const c = h.o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(ob.vx * tt, ob.vy * tt, ob.vz * tt)); const st = segSphere(p, q, c, h.r); if (st !== null && (wt === null || st < wt)) return { ob, tt }; } }
    if (wt !== null) return null;
    if (P.boss) for (const c of P.boss.cores) if (c.alive && c.open > .6) { const cp = c.c.getWorldPosition(new THREE.Vector3()); if (segSphere(p, q, cp, .8 * c.g.scale.x * P.boss.B.scale) !== null) return { ob: c, tt }; }
    p.copy(q); if (p.y < 0) return null; }
  return null;
}
// distance along segment a->b (0..1) where it first enters the sphere, or null
function segSphere(a, b, c, r) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, fx = a.x - c.x, fy = a.y - c.y, fz = a.z - c.z;
  const A = dx * dx + dy * dy + dz * dz, Bq = 2 * (fx * dx + fy * dy + fz * dz), C = fx * fx + fy * fy + fz * fz - r * r; if (C < 0) return 0;
  const disc = Bq * Bq - 4 * A * C; if (disc < 0) return null; const t = (-Bq - Math.sqrt(disc)) / (2 * A); return t >= 0 && t <= 1 ? t : null;
}
function segQuad(a, b, m) { // mirror panel: centre, normal, size
  const n = m.n, da = (a.x - m.x) * n.x + (a.y - m.y) * n.y + (a.z - m.z) * n.z, db = (b.x - m.x) * n.x + (b.y - m.y) * n.y + (b.z - m.z) * n.z; if (da * db > 0) return null;
  const t = da / (da - db), px = a.x + (b.x - a.x) * t - m.x, py = a.y + (b.y - a.y) * t - m.y, pz = a.z + (b.z - a.z) * t - m.z;
  const ux = n.z, uz = -n.x, ul = Math.hypot(ux, uz) || 1, lx = (px * ux + pz * uz) / ul; if (Math.abs(lx) > m.w / 2 || Math.abs(py) > m.h / 2) return null; return t;
}
function segWall(a, b, w) { const mn = [w.x - w.w / 2, w.y - w.h / 2, w.z - w.dpt / 2], mx = [w.x + w.w / 2, w.y + w.h / 2, w.z + w.dpt / 2], A = [a.x, a.y, a.z], Bv = [b.x, b.y, b.z]; let t0 = 0, t1 = 1, ax = -1;
  for (let k = 0; k < 3; k++) { const d = Bv[k] - A[k]; if (Math.abs(d) < 1e-9) { if (A[k] < mn[k] || A[k] > mx[k]) return null; continue; } let u = (mn[k] - A[k]) / d, v = (mx[k] - A[k]) / d; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; ax = k; } t1 = Math.min(t1, v); if (t0 > t1) return null; } return { t: t0, ax }; }
function stepProjectiles(dt) {
  const P = PLAY;
  for (let i = P.proj.length - 1; i >= 0; i--) {
    const pr = P.proj[i]; let rem = dt;
    while (rem > 0 && !pr.dead) {
      const h = Math.min(rem, 1 / 90); rem -= h;
      pr.v.y -= P.drop * h; pr.v.x += P.wind * h * .5;
      if (pr.sp === 'mark') homing(pr, h);
      const a = pr.p, b = a.clone().addScaledVector(pr.v, h);
      // nearest thing the round touches along this step
      let best = null; const take = (t, kind, ob, hh) => { if (t !== null && (!best || t < best.t)) best = { t, kind, ob, h: hh }; };
      for (const ob of P.objs) { if (!ob.alive || !ob.active || ob === pr.lastHit || ob.lit) continue; if (ob.t.k === 'holo' && !ob.solid) continue;   // lit switches let rounds pass
        // a weak spot touched during this step wins over the armour around it
        const wk = ob.hits.find(hh => hh.part === 'weak'); if (wk) { const tw = segSphere(a, b, wk.o.getWorldPosition(V3 || (V3 = new THREE.Vector3())), wk.r * 1.25); if (tw !== null) { take(tw, 'obj', ob, wk); continue; } }
        for (const hh of ob.hits) take(segSphere(a, b, hh.o.getWorldPosition(V3 || (V3 = new THREE.Vector3())), hh.r), 'obj', ob, hh); }
      for (const w of P.weights) if (w.state === 'hang') take(segSphere(a, b, w.hits[0].o.getWorldPosition(V3), 1.1), 'weight', w);
      if (P.coreObj && P.coreObj.alive) take(segSphere(a, b, P.coreObj.hits[0].o.getWorldPosition(V3), 1.1), 'core', P.coreObj);
      for (const orb of P.orbs) if (orb.alive) take(segSphere(a, b, orb.m.position, orb.rock ? 3 : 1.8), 'orb', orb);
      if (P.boss && !P.boss.dead) for (const c of P.boss.cores) if (c.alive) take(segSphere(a, b, c.c.getWorldPosition(V3), .95 * c.g.scale.x * P.boss.B.scale * (c.open > .6 ? 1 : 1.2)), 'bcore', c);
      for (const m of P.mirrors) if (m !== pr.lastMirror) take(segQuad(a, b, m.m), 'mirror', m);
      for (const w of P.L.walls) { const r_ = segWall(a, b, w); if (r_) take(r_.t, 'wall', w, r_.ax); }
      for (const ob of P.objs) if (ob.coverOn) { const r_ = segWall(a, b, ob.t.cover); if (r_) take(r_.t, 'wall', ob.t.cover, r_.ax); }
      if (b.y <= 0) take(a.y / Math.max(1e-6, a.y - b.y), 'ground');
      if (best) { const hp = a.clone().lerp(b, best.t); pr.p.copy(hp); trailPush(pr.trail, hp, 0); onImpact(pr, best, hp); }
      else { pr.dist += pr.v.length() * h; pr.p.copy(b); }
      pr.life -= h; if (pr.life <= 0 || pr.p.y < -5 || pr.dist > 2500) pr.dead = true;
    }
    if (!pr.dead) trailPush(pr.trail, pr.p, dt);
    if (pr.dead) { pr.trail.live = false; if (!pr.anyHit && !pr.twin) shotMissed(pr); P.proj.splice(i, 1); }
  }
}
function homing(pr, h) {
  const P = PLAY; let best = null, bd = .06; const dir = pr.v.clone().normalize();
  for (const ob of P.objs) { if (!ob.alive || ob.t.friendly || !ob.active) continue; const c = ob.hits[0].o.getWorldPosition(new THREE.Vector3()), to = c.sub(pr.p); const dist = to.length(); to.normalize(); const ang = Math.acos(cl(to.dot(dir), -1, 1)); if (ang < bd && dist > 2) { bd = ang; best = to; } }
  if (best) { const sp = pr.v.length(); pr.v.addScaledVector(best, sp * 1.6 * h).setLength(sp); }
}
function onImpact(pr, hit, p) {
  const P = PLAY; if (window.DE_TRACE) DE_TRACE.push({ k: hit.kind, t: hit.ob && hit.ob.t ? hit.ob.t.k : '', p: [p.x, p.y, p.z].map(Math.round) });
  if (hit.kind === 'mirror') { const n = new THREE.Vector3(hit.ob.m.n.x, hit.ob.m.n.y, hit.ob.m.n.z); pr.v.reflect(n); pr.lastMirror = hit.ob; pr.bounced++; pr.mirrored = true; sparks(p, '#e8f4ff', 14, 6); SFX('ping'); pr.p.addScaledVector(pr.v.clone().normalize(), .05); return; }
  if (hit.kind === 'wall' || hit.kind === 'ground') {
    if (pr.sp === 'bounce' && !pr.bounced) { const n = hit.kind === 'ground' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(hit.h === 0 ? 1 : 0, hit.h === 1 ? 1 : 0, hit.h === 2 ? 1 : 0); pr.v.reflect(n).multiplyScalar(.85); pr.bounced++; pr.p.addScaledVector(pr.v.clone().normalize(), .1); sparks(p, '#ffe9a8', 10, 5); SFX('ping'); return; }
    sparks(p, hit.kind === 'ground' ? ['#c8b8a0', '#ffffff'] : ['#d8d0c0'], 12, 5, 3); if (pr.sp === 'blast') blastAt(pr, p); pr.dead = true; return;
  }
  if (hit.kind === 'weight') { pr.anyHit = true; scoreHit(pr, p, 120, 'CHAIN CUT'); hit.ob.state = 'fall'; sparks(p, '#ffe14a', 20, 8); SFX('clank'); pr.dead = true; return; }
  if (hit.kind === 'core') { pr.anyHit = true; hit.ob.alive = false; hit.ob.g.visible = false; P.coreFound = true; sparks(p, ['#5affd2', '#ffffff'], 40, 10); ring(p, '#5affd2', 5, true); popAt(p, 'DATA CORE', '#5affd2', 26); SFX('collect'); pr.dead = true; return; }
  if (hit.kind === 'orb') { pr.anyHit = true; hit.ob.alive = false; G.world.remove(hit.ob.m); boom(p, hit.ob.rock ? ['#8a7a68', '#c8b8a0'] : ['#ff4fd8', '#ffb020'], .7); scoreHit(pr, p, 80, hit.ob.rock ? 'BOULDER SMASHED' : 'INTERCEPT'); pr.dead = true; return; }
  if (hit.kind === 'bcore') {
    const c = hit.ob;
    if (c.open < .6) { sparks(p, ['#c8d0dc', '#ffffff'], 14, 7); SFX('ping'); popAt(p, 'SHIELDED', '#9aa4b8', 18); pr.dead = true; pr.anyHit = true; streakBreak(); return; }
    pr.anyHit = true; c.alive = false; c.c.visible = false; c.sh.forEach(s => s.visible = false); P.boss.left--; P.weakHits++; S.st.headshots++; chProgress('weak', 1);
    boom(p, ['#ff3b6a', '#ffb020', '#4a505c'], 1.4); scoreHit(pr, p, 400, 'CORE DESTROYED'); shake(.8); SFX('bossHit');
    if (P.boss.left <= Math.floor(P.boss.B.cores / 2) && P.boss.phase === 1) { P.boss.phase = 2; showMsg('PHASE 2 — it is angry'); }
    pr.dead = true; if (P.boss.left <= 0) bossDown(); return;
  }
  // a target
  const ob = hit.ob, t = ob.t;
  pr.anyHit = true;
  if (t.friendly) { P.friendHits++; P.score = Math.max(0, P.score - 250); popAt(p, 'SURVIVOR! −250', '#4dc3ff', 22); sparks(p, '#4dc3ff', 20, 6); SFX('wrong'); pr.dead = true; streakBreak(); return; }
  if (t.immune) { sparks(p, ['#c8d0dc'], 12, 6); popAt(p, 'TOO TOUGH — drop the weight', '#ffd23f', 16); SFX('ping'); pr.dead = true; pr.anyHit = false; return; }
  if (t.k === 'switch') { hitSwitch(ob, pr, p); pr.dead = true; return; }
  if (t.armor && hit.h.part === 'armor' && pr.pow < 8) { sparks(p, ['#c8d0dc', '#ffffff'], 16, 7); popAt(p, 'ARMOR — go for the head', '#ffd23f', 16); SFX('ping'); pr.dead = true; streakBreak(); return; }
  const weak = hit.h.part === 'weak' || hit.h.part === 'head';
  if (ob.shield > 0 && pr.pow < 6) { ob.shield--; if (!ob.shield && ob.g.userData.shield) ob.g.userData.shield.visible = false; ring(p, '#7fe8ff', 3, true); sparks(p, '#7fe8ff', 18, 7); popAt(p, 'SHIELD DOWN', '#7fe8ff', 18); SFX('shield'); scoreHit(pr, p, 40); pr.dead = true; return; }
  if (pr.sp === 'slow') ob.slowT = 3;
  killObj(ob, p, pr, weak);
  if (pr.sp === 'blast') blastAt(pr, p);
  if (pr.sp === 'chain') chainZap(pr, ob, p);
  if (pr.sp === 'pierce' && pr.pierced < 1) { pr.pierced++; pr.lastHit = ob; S.st.pierces++; return; }
  pr.dead = true;
}
function killObj(ob, p, pr, weak) {
  const P = PLAY, t = ob.t; ob.alive = false;
  if (isZombie(t.k)) { sparks(p, ['#ffffff', '#ffe14a', '#b8ff8a'], 22, 6, 2); ring(p, '#ffffff', 2.4, true); SFX('zombieDie'); P.dying = P.dying || []; P.dying.push({ o: ob, t: 0 }); }   // knocked over, then a cartoon poof
  else if (t.k === 'switch') { boom(p, ['#e8eef5', '#37f0ff'], .7); SFX('droneDie'); ob.g.visible = false; }
  else { boom(p, t.k === 'balloon' ? [BALLOON_COLS[t.col % 6], '#ffffff', '#b0844a'] : ['#e8eef5', '#3a414d', '#ff3b3b'], t.k === 'balloon' ? .9 : 1); SFX('droneDie'); ob.g.visible = false; }
  ob.deadT = P.t; if (ob.cm && (P.mode === 'trial' || P.mode === 'endless')) { G.world.remove(ob.cm); ob.cm = null; ob.coverOn = false; }
  const kk = { robot: 'robots', drone: 'drones', holo: 'holo', balloon: 'balloons', crawler: 'robots', popup: 'holo' }[t.k] || 'robots';
  S.st[kk] = (S.st[kk] || 0) + 1; S.st.kills++; P.killsBy[kk] = (P.killsBy[kk] || 0) + 1; chProgress(kk === 'holo' ? 'robots' : kk, 1);   // peekers and pop-ups are zombies too (their hit was already counted once, in scoreHit)
  if (weak) { P.weakHits++; S.st.headshots++; chProgress('weak', 1); }
  if (pr && pr.mirrored) { S.st.ricochets++; }
  pr && pr.kills++; if (pr && pr.kills > P.chainBest) P.chainBest = pr.kills;
  const pts = t.k === 'popup' ? t.pts : 100;
  if (pr) scoreHit(pr, p, pts + (weak ? 150 : 0), weak ? (isZombie(t.k) ? 'HEADSHOT' : 'WEAK SPOT') : pr.mirrored ? 'BANK SHOT' : null);
  if (P.mode === 'trial' || P.mode === 'endless') modeKill(ob);
}
function scoreHit(pr, p, base, label) {
  const P = PLAY, dist = p.distanceTo(G.cam.position);
  if (!pr.counted) { pr.counted = true; P.hits++; S.st.hits++; P.streak++; P.bestStreak = Math.max(P.bestStreak, P.streak); S.st.bestStreak = Math.max(S.st.bestStreak, P.streak); chProgress('hits', 1); chProgress('streak', P.streak);
    if (dist > P.longest) P.longest = dist; if (dist > S.st.longShot) S.st.longShot = Math.round(dist); if (dist > 150) chProgress('long', 1);
    const m = BBY[P.bl]; S.mast[P.bl] = (S.mast[P.bl] || 0) + 1; }
  const mult = 1 + Math.min(1.5, P.streak * .1), pts = Math.round(base * (1 + dist / 120) * mult);
  P.score += pts; popAt(p, (label ? label + '  ' : '') + '+' + fmt(pts), label ? '#ffd23f' : '#ffffff', label ? 22 : 18);
  if (dist > 100) popText(Math.round(dist) + ' m', G.viewW / 2, G.viewH / 2 + 60, '#9fe8ff', 15);
  hitMark('hit'); hudUpdate();
}
function shotMissed(pr) { const P = PLAY; P.misses++; streakBreak(); hitMark('miss'); if (P.L.mission === 'perfect' && P.mode !== 'practice') failLevel('A shot missed. Zero Miss means every shot must hit.'); }
const streakBreak = () => { PLAY.streak = 0; };
function blastAt(pr, p) { const P = PLAY; ring(p, '#ffb040', 6, false); flash(p, '#ffb040', 3); for (const ob of P.objs) { if (!ob.alive || !ob.active || ob.t.friendly || ob.t.immune) continue; const c = ob.hits[0].o.getWorldPosition(new THREE.Vector3()); if (c.distanceTo(p) < 3.6) { if (ob.shield) { ob.shield = 0; ob.g.userData.shield && (ob.g.userData.shield.visible = false); } else if (!ob.t.armor) killObj(ob, c, pr, false); } } }
function chainZap(pr, from, p) { const P = PLAY; let best = null, bd = 14; for (const ob of P.objs) { if (!ob.alive || !ob.active || ob === from || ob.t.friendly || ob.t.immune || ob.t.k === 'switch') continue; const c = ob.hits[0].o.getWorldPosition(new THREE.Vector3()), d = c.distanceTo(p); if (d < bd) { bd = d; best = { ob, c }; } }
  if (!best) return; zapLine(p, best.c); if (best.ob.shield) { best.ob.shield = 0; best.ob.g.userData.shield && (best.ob.g.userData.shield.visible = false); } else if (!best.ob.t.armor) killObj(best.ob, best.c, pr, false); }
function zapLine(a, b) { const pts = []; for (let i = 0; i <= 8; i++) { const p = a.clone().lerp(b, i / 8); if (i && i < 8) p.add(new THREE.Vector3(rr(-.6, .6), rr(-.6, .6), rr(-.6, .6))); pts.push(p); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true })); G.scene.add(l); SFX('zap'); setTimeout(() => { G.scene.remove(l); l.geometry.dispose(); }, 180); }
function hitSwitch(ob, pr, p) {
  const P = PLAY, t = ob.t;
  if (ob.lit) { sparks(p, '#5aff9a', 8, 4); return; }
  if (t.order === P.nextSwitch) { ob.lit = true; P.nextSwitch++; ob.g.userData.ring.material = glowMat('#5aff9a', 2.6); sparks(p, '#5aff9a', 30, 8); ring(p, '#5aff9a', 4, true); SFX('switch'); S.st.switches++; P.killsBy.switches++; scoreHit(pr, p, 150, 'SIGN ' + (t.order + 1));
    if (P.objs.filter(o => o.t.k === 'switch').every(o => o.lit)) ob.alive = false; else ob.alive = true;
    if (P.objs.filter(o => o.t.k === 'switch').every(o => o.lit)) P.objs.forEach(o => { if (o.t.k === 'switch') o.alive = false; }); }
  else { P.nextSwitch = 0; P.objs.forEach(o => { if (o.t.k === 'switch') { o.lit = false; o.g.userData.ring.material = glowMat('#37f0ff', 2); } }); sparks(p, '#ff3b3b', 26, 8); popAt(p, 'WRONG ORDER — sequence reset', '#ff5a5a', 18); SFX('wrong'); pr.anyHit = true; streakBreak(); pr.counted = true; P.hits++; }
}
/* ---------- the world ticking ---------- */
function stepPlay(dt) {
  const P = PLAY; if (!P) return;
  P.real += dt;
  // slow motion for the kill camera
  if (P.killcam) { const kc = P.killcam; if (!kc.pr.dead) { P.slow = lp(P.slow, .1, Math.min(1, dt * 8)); } else { kc.hold += dt; P.slow = lp(P.slow, kc.hold > .55 ? 1 : .25, Math.min(1, dt * 6)); if (kc.hold > .9) { P.killcam = null; P.slow = 1; } } }
  const gdt = dt * P.slow;
  // sight guard: about three times a second one live target is checked where it is right now; any prop that has drifted into the
  // line between the perch and it is taken away, so a target is never hidden for long
  P.sgT = (P.sgT || 0) - dt;
  if (P.sgT <= 0 && P.state === 'aim') { P.sgT = .35; const live = P.objs.filter(o => o.alive && o.active && o.g.visible && !(o.t.k === 'holo' && !o.solid));
    if (live.length) { const o = live[(P.sgI = ((P.sgI || 0) + 1) % live.length)]; o.g.updateMatrixWorld(true); const h = o.hits && (o.hits[o.aim || 0] || o.hits[0]); if (h) clearSight([], false, [h.o.getWorldPosition(new THREE.Vector3())]); } }   // one aim point per check keeps it cheap on phones
  if (P.state === 'intro') { P.introT += dt; if (P.introT > 3.2) { P.state = 'aim'; hudUpdate(); } }
  if (P.state === 'aim' || (P.state === 'end' && P.killcam)) P.t += gdt;
  if (P.state === 'aim') {
    if (P.cd > 0) P.cd -= gdt;
    if (IN.hold) IN.holdT += dt;
    if (IN.keys) { let kx = 0, ky = 0; for (const c in IN.keys) { kx += IN.keys[c][0]; ky += IN.keys[c][1]; } if (kx || ky) aimBy(kx * dt * 260, ky * dt * 260); }
    if (P.L.time0 && P.mode !== 'practice') { P.timeLeft -= gdt; if (P.timeLeft <= 0) { P.timeLeft = 0; if (P.mode === 'trial') return trialEnd(); failLevel('Time ran out.'); } }
  }
  // zoom and sway
  const zt = IN.hold && P.state === 'aim' ? 1 : 0; P.zk = lp(P.zk, zt, Math.min(1, dt * (zt ? 7 : 9)));
  const mag = lp(1, Math.max(1.4, P.B.mag * (IN.zoomK || 1)), sm(P.zk)); G.cam.fov = 62 / mag; G.cam.updateProjectionMatrix();
  const steady = IN.hold ? (IN.holdT < .5 ? 1 - IN.holdT : IN.holdT < 4 ? .5 : .5 + (IN.holdT - 4) * .25) : 1;
  const amp = (.0065 - P.B.stab * .00055) * steady * (P.L.mods.sway ? 2.2 : 1) * (1 / Math.max(1, mag * .35)), tt = P.real;
  P.sway.x = (Math.sin(tt * .9) * .7 + Math.sin(tt * 2.3 + 1) * .3) * amp * (P.zk > .3 ? 1 : .3); P.sway.y = (Math.cos(tt * 1.3) * .6 + Math.sin(tt * 2.9) * .4) * amp * (P.zk > .3 ? 1 : .3);
  if (P.L.mods.sway) { P.sway.x += Math.sin(tt * .4) * .012; P.sway.y += Math.sin(tt * .55) * .006; }
  P.kick = Math.max(0, P.kick - dt * 5);
  // camera: intro sweep, kill camera, or the perch
  const perch = new THREE.Vector3(0, P.L.perchH, 0);
  if (P.state === 'intro') { const k = sm(Math.min(1, P.introT / 3)), mid = (P.L.dist[0] + P.L.dist[1]) / 2, a = (1 - k) * 1.2;
    G.cam.position.set(Math.sin(a) * mid * .9 * (1 - k), lp(P.L.perchH + 45, P.L.perchH, k), lp(-mid * .2, 0, k) + Math.cos(a) * 0); const look = new THREE.Vector3(0, lp(4, P.L.perchH + Math.sin(P.pitch) * 30, k), -mid); G.cam.lookAt(look); if (G.vm) G.vm.visible = k > .9; }
  else if (P.killcam && !P.killcam.pr.dead) { const pr = P.killcam.pr, back = pr.v.clone().normalize(); G.cam.position.lerp(pr.p.clone().addScaledVector(back, -3.2).add(new THREE.Vector3(.4, .5, 0)), Math.min(1, dt * 10)); G.cam.lookAt(pr.p.clone().addScaledVector(back, 6)); if (G.vm) G.vm.visible = false; }
  else if (P.killcam) { /* hold on the impact */ }
  else { G.cam.position.copy(perch); const shk = SHAKE.k * (S.set.shake ? 1 : 0); G.cam.rotation.set(0, 0, 0, 'YXZ'); G.cam.rotation.order = 'YXZ'; G.cam.rotation.y = P.yaw + P.sway.x + (Math.random() - .5) * shk * .02; G.cam.rotation.x = P.pitch + P.sway.y + P.kick * .02 + (Math.random() - .5) * shk * .02;
    vmStep(P, dt); }
  SHAKE.k = Math.max(0, SHAKE.k - dt * 2.5);
  stepTargets(gdt);
  stepProjectiles(gdt);
  if (P.boss) stepBoss(gdt);
  if (P.mode === 'trial' || P.mode === 'endless' || P.mode === 'practice') modeStep(gdt);
  if (P.L.mission === 'tourney' && P.state === 'aim') stepTourney(gdt);
  if (P.L.mission === 'defend') stepDefend(gdt);
  for (const w of P.weights) stepWeight(w, gdt);
  if (P.msgT > 0) P.msgT -= dt;
  checkWin();
}
function stepTargets(dt) {
  const P = PLAY, T = P.t;
  // knocked-down zombies tip over backwards, then vanish in a puff
  if (P.dying) P.dying = P.dying.filter(d => { d.t += dt; const k = Math.min(1, d.t / .32); d.o.g.rotation.x = -k * k * 1.45; if (d.t > .55) { d.o.g.visible = false; const p = d.o.g.position.clone(); p.y += .5 * d.o.t.r; sparks(p, ['#e8e8e8', '#ffffff', '#c8d8c0'], 26, 4, 3); debris(p, ['#d8d8d8', '#ffffff'], 5, .4, .45); return false; } return true; });
  for (const o of P.objs) {
    const t = o.t; if (!o.alive) continue;
    if (!o.active) { if (T >= t.delay) { o.active = true; o.g.visible = true; o.born = T; } else continue; }
    const sl = o.slowT > 0 ? .45 : 1; if (o.slowT > 0) o.slowT -= dt; o.mt += dt * sl; const mt = o.mt, mv = t.mv || { t: 'static' }, w = mv.ax ? (mv.sp || 1) / mv.ax : 1;
    let x = o.bx, y = o.by, z = o.bz;
    switch (mv.t) {
      case 'patrol': x = o.bx + Math.sin(mt * w + mv.ph) * mv.ax; break;
      case 'hover': y = o.by + Math.sin(mt * mv.sp + mv.ph) * mv.ay; break;
      case 'circle': x = o.bx + Math.cos(mt * w + mv.ph) * mv.ax; z = o.bz + Math.sin(mt * w + mv.ph) * mv.ax * .6; break;
      case 'strafe': x = o.bx + Math.sin(mt * w + mv.ph) * mv.ax; y = o.by + (t.k === 'drone' ? Math.sin(mt * 2) * .5 : 0); break;
      case 'fig8': x = o.bx + Math.sin(mt * w + mv.ph) * mv.ax; y = o.by + Math.sin(2 * (mt * w + mv.ph)) * mv.ax * .3; break;
      case 'rise': y = o.by + (T - t.delay) * mv.sp; x = o.bx + Math.sin(mt * .8 + mv.ph) * mv.ax; break;
      case 'walk': { const g = PLAY.gens[t.g]; if (g) { const dx = g.x - o.bx, dz = g.z - o.bz, d = Math.hypot(dx, dz); if (d > 4) { o.bx += dx / d * mv.sp * dt * sl; o.bz += dz / d * mv.sp * dt * sl; } else { genHit(g, o); continue; } x = o.bx; z = o.bz; } break; }
      case 'pop': { const age = T - o.born, life = t.life; const up = age < .3 ? age / .3 : age > life - .3 ? (life - age) / .3 : 1; y = o.by - (1 - sm(cl(up, 0, 1))) * 2.9 * t.r; if (age > life) { o.alive = false; o.g.visible = false; } break; }   // climbs out of the ground
    }
    if (dt > 0) { o.vx = (x - o.lx) / dt; o.vy = (y - o.ly) / dt; o.vz = (z - o.lz) / dt; }
    o.lx = x; o.ly = y; o.lz = z; o.g.position.set(x, y, z);
    // animation
    if (isZombie(t.k)) { const moving = Math.abs(o.vx) + Math.abs(o.vz) > .2, ud = o.g.userData, ph = P.t * (moving ? 6 : 2) + o.bx;
      if (ud.legs) ud.legs.forEach((l, i) => l.rotation.x = moving ? Math.sin(ph + i * PI) * .45 : 0); if (moving) o.g.rotation.y = Math.atan2(o.vx, o.vz);
      if (ud.head) ud.head.rotation.y = Math.sin(P.t * .9 + o.bx) * .35; if (ud.body) ud.body.rotation.z = Math.sin(ph * .5) * .06;
      for (const sd of [-1, 1]) if (ud['arm' + sd]) ud['arm' + sd].rotation.x = ud.zombie ? -1.45 + Math.sin(ph + sd) * .12 : PI * .9 + Math.sin(P.t * 7 + sd * 1.5) * .35; }   // survivors wave for help
    if (o.g.userData.rotors) { o.g.userData.rotors.forEach((p, i) => p.rotation.y += dt * 40 + i); if (t.k === 'drone') o.g.rotation.z = -o.vx * .02; }
    // peekers: up for a moment, then duck behind their cover (they can't be hit while down)
    if (t.k === 'holo') { const cyc = t.on + t.off, ph = (P.t + t.ph) % cyc, on = ph < t.on; o.solid = on; o.pk = lp(o.pk, on ? 1 : 0, Math.min(1, dt * 12)); y = o.by - (1 - o.pk) * 1.25 * t.r; o.g.position.y = y; }
    if (t.k === 'balloon') { o.g.rotation.z = Math.sin(P.t * 1.4 + o.bx) * .08; if (y > (P.L.ceiling || 40)) { o.alive = false; o.g.visible = false; P.escapes++; showMsg('A drone got away! (' + P.escapes + ')'); SFX('wrong'); if (P.escapes > (P.L.escapes || 0) && P.mode !== 'practice') failLevel('Too many drones got away.'); } }
    if (t.k === 'switch') { const next = !o.lit && t.order === P.nextSwitch; o.g.userData.ring.scale.setScalar(next ? 2.6 * t.r * 1.2 * (1 + Math.sin(P.t * 6) * .06) : 2.6 * t.r * 1.2); }
  }
  if (P.coreObj && P.coreObj.alive) P.coreObj.g.position.y = P.L.core.y + Math.sin(P.t * 1.5) * .4;
  for (const g of P.gens) { g.g.userData.rings.forEach((r, i) => { r.rotation.z = P.t * (1 + i * .5); r.visible = i < g.hp; }); g.g.userData.core.material.emissiveIntensity = 1 + g.hp / g.max + (g.hitT > 0 ? 2 : 0); if (g.hitT > 0) g.hitT -= dt; }
}
function genHit(g, o) { const P = PLAY; o.alive = false; o.g.visible = false; boom(o.g.position.clone().add(new THREE.Vector3(0, 1, 0)), ['#ff5a3a', '#ffb020', '#4a4e58'], 1); g.hp--; g.hitT = .4; shake(.4); SFX('genHit'); showMsg('Generator hit! ' + Math.max(0, g.hp) + ' power left');
  if (g.hp <= 0 && P.mode !== 'practice') failLevel('A generator lost all power.'); }
function stepDefend(dt) {
  const P = PLAY; if (P.state !== 'aim') return;
  while (P.spawnI < P.L.waves.length && P.t >= P.L.waves[P.spawnI].t) { const w = P.L.waves[P.spawnI++]; addObj({ k: 'crawler', x: w.x, y: 0, z: w.z, r: w.r, hp: 1, shield: w.shield, armor: false, friendly: false, mv: { t: 'walk', sp: w.sp }, g: w.g, delay: 0 }, P.rnd); }
}
function stepWeight(w, dt) {
  if (w.state !== 'fall') return; w.vy -= 30 * dt; w.y += w.vy * dt; const blk = w.o.userData.block; blk.position.y = w.y; w.o.userData.chain.visible = false;
  if (w.y <= w.w.r * .8) { w.y = w.w.r * .8; blk.position.y = w.y; w.state = 'down'; const p = new THREE.Vector3(w.w.x, 1, w.w.z); boom(p, ['#8a8070', '#5a5048', '#ffd23f'], 1.4); ring(p, '#ffd23f', 9, false); shake(.9); SFX('crash');
    let n = 0; for (const ob of PLAY.objs) if (ob.alive && ob.t.puzzle === 'weight' && Math.hypot(ob.lx - w.w.x, ob.lz - w.w.z) < 5) { killObj(ob, ob.g.position.clone().add(new THREE.Vector3(0, 1.5, 0)), null, false); n++; }
    if (n >= 3) S.st.chain = Math.max(S.st.chain, n); popAt(p.clone().add(new THREE.Vector3(0, 4, 0)), n + ' CRUSHED', '#ffd23f', 24); PLAY.score += n * 200; }
}
/* ---------- bosses ---------- */
function stepBoss(dt) {
  const P = PLAY, Bo = P.boss, B = Bo.B, g = Bo.g, T = P.t, ph = Bo.phase, sp = B.sp * (ph === 2 ? 1.5 : 1); if (Bo.dead) { g.position.y -= dt * 3; g.rotation.z += dt * .2; return; }
  // movement by kind
  const k = B.kind; g.position.x = B.x + Math.sin(T * .3 * sp) * (k === 'carrier' || k === 'sentinel' ? 22 : 12);
  if (k === 'carrier' || k === 'sentinel') g.position.y = B.y + Math.sin(T * .7) * 2;
  if (k === 'dragon') { g.position.y = B.y + Math.sin(T * .8) * 5; g.rotation.y = PI + Math.sin(T * .3 * sp) * .4; Bo.parts.seg.forEach((s, i) => { s.position.x = Math.sin(T * 2 - i * .6) * 1.6 * B.scale; s.position.y = Math.cos(T * 1.6 - i * .5) * 1.2 * B.scale; }); Bo.parts.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(T * 3) * .5); }
  if (k === 'spider') Bo.parts.legs.forEach((l, i) => l.rotation.z = Math.sin(T * 4 * sp + i) * .15);
  if (k === 'carrier') Bo.parts.ring.rotation.y = T * .5;
  if (k === 'titan' || k === 'omega' || k === 'crawler') { Bo.parts.arm1.rotation.x = -1.3 + Math.sin(T * 1.2) * .25; Bo.parts['arm-1'].rotation.x = -1.3 - Math.sin(T * 1.2) * .25; g.rotation.z = Math.sin(T * 1.4 * sp) * .04; }
  if (k === 'crawler') Bo.parts.tur.rotation.y = Math.sin(T * .6) * .5;
  if (k === 'sentinel') { Bo.parts.shards.forEach((s, i) => { const a = T * .8 + i * TAU / 6; s.position.set(Math.cos(a) * 12 * B.scale, Math.sin(a * 1.3) * 3 * B.scale, Math.sin(a) * 12 * B.scale); s.rotation.y = a; }); g.rotation.y = PI + T * .2; }
  // cores open in turn: a different one or two each cycle
  const cyc = B.open + B.shut; Bo.cycle += dt; const idx = Math.floor(Bo.cycle / cyc), inOpen = (Bo.cycle % cyc) < B.open;
  const alive = Bo.cores.filter(c => c.alive), nOpen = ph === 2 && alive.length > 2 ? 2 : 1;
  Bo.cores.forEach(c => { if (!c.alive) return; const ai = alive.indexOf(c); const isOpen = inOpen && ((ai - idx % Math.max(1, alive.length) + alive.length) % alive.length) < nOpen; c.open = lp(c.open, isOpen ? 1 : 0, Math.min(1, dt * 8)); c.sh[0].rotation.y = PI / 2 + c.open * 1.3; c.sh[1].rotation.y = -PI / 2 - c.open * 1.3; c.c.material.emissiveIntensity = 1 + c.open * 2 + Math.sin(T * 10) * .3 * c.open; });
  // energy orbs: drift toward you, shoot them down before they hit (three hits and the fight is lost)
  const Z = k === 'titan' || k === 'omega' || k === 'crawler', perch = new THREE.Vector3(0, P.L.perchH, 0), flight = lp(5.8, 4.4, Math.min(1, P.L.d)) * (ph === 2 ? .9 : 1);
  if (Z) { // walks toward you (stops at a distance), legs swinging; winds up an arm before each throw
    const stopZ = -Math.max(60, P.L.dist[0] * .75); Bo.wz = Math.min((Bo.wz || 0) + dt * (1 + P.L.d) * (ph === 2 ? 1.6 : 1), B.z < stopZ ? stopZ - B.z : 0); g.position.z = B.z + Bo.wz;
    const walking = B.z + Bo.wz < stopZ - .1; Bo.parts.legs.forEach((l, i) => l.rotation.x = walking ? Math.sin(T * 2.2 + i * PI) * .18 : 0);
    if (Bo.throwT > 0) { Bo.throwT -= dt; Bo.parts.arm1.rotation.x = -1.3 - Math.sin((1 - Bo.throwT / .9) * PI) * 1.6;
      if (Bo.throwT <= 0) { const hand = new THREE.Vector3(); Bo.parts.arm1.getWorldPosition(hand); hand.y += 4 * B.scale;
        const m = M('dod', mat('#8a7a68'), 0, 0, 0, 3.2, 2.8, 3.2); m.position.copy(hand); G.world.add(m); if (G.q.props >= .6) outlineObj(m, 1.06);
        P.orbs.push({ m, alive: true, rock: true, from: hand.clone(), aim: perch.clone().add(new THREE.Vector3(rr(-1.5, 1.5), rr(-.5, 1), 0)), t: 0, T: flight, arc: 18 + hand.distanceTo(perch) * .06 }); SFX('throw'); } } }
  // energy orbs or boulders: they take a few seconds to reach you; shoot them down before they hit (three hits and the fight is lost)
  Bo.orbT -= dt; if (Bo.orbT <= 0 && P.state === 'aim') { Bo.orbT = Math.max(3.2, (ph === 2 ? 3.8 : 5.4) - P.L.d * 1.2); if (P.orbs.filter(o => o.alive).length >= 2) Bo.orbT = .5; else {
    if (Z) { Bo.throwT = .9; SFX('roar'); }
    else { const m = M('sph', glowMat('#ff4fd8', 2.6), 0, 0, 0, 2.2, 2.2, 2.2); m.position.copy(g.position).add(new THREE.Vector3(rr(-4, 4), 6 * B.scale, 4)); G.world.add(m); P.orbs.push({ m, alive: true, from: m.position.clone(), aim: perch.clone(), t: 0, T: flight, arc: 0 }); SFX('orb'); } } }
  for (const o of P.orbs) { if (!o.alive) continue; o.t += dt; const kk = Math.min(1, o.t / o.T); o.m.position.copy(o.from).lerp(o.aim, kk); o.m.position.y += Math.sin(kk * PI) * o.arc;
    if (o.rock) { o.m.rotation.x += dt * 3; o.m.rotation.z += dt * 2; } else o.m.scale.setScalar(2.2 + Math.sin(T * 8) * .2);
    if (kk >= 1) { o.alive = false; G.world.remove(o.m); if (P.mode !== 'practice') { P.hp--; shake(1.4); SFX('hurt'); showMsg((o.rock ? 'A boulder hit you! ' : 'Hit by an energy orb! ') + '♥ ' + P.hp + ' left'); flashScreen(o.rock ? '#ff3b3b' : '#ff4fd8'); if (P.hp <= 0) failLevel(o.rock ? 'The giant zombie knocked you off your perch.' : 'Your perch took three orb hits.'); } } }
}
function bossDown() {
  const P = PLAY, Bo = P.boss; Bo.dead = true; P.orbs.forEach(o => { if (o.alive) { o.alive = false; G.world.remove(o.m); } });
  for (let i = 0; i < 8; i++) setTimeout(() => { if (PLAY !== P) return; const p = Bo.g.position.clone().add(new THREE.Vector3(rr(-8, 8), rr(2, 16) * Bo.B.scale, rr(-6, 6))); boom(p, ['#ff7a2a', '#ffd23f', '#4a505c'], 2); SFX('boom'); shake(1); }, i * 160);
  S.st.bossKills++; chProgress('boss', 1); if (!S.bosses.includes(Bo.B.kind)) S.bosses.push(Bo.B.kind);
}
/* ---------- tournaments: three timed rounds of pop-up targets; outscore the rival bots ---------- */
function stepTourney(dt) {
  const P = PLAY, L = P.L;
  if (P.round >= 3) return;
  P.roundT += dt;
  if (P.roundT < 0) return;
  if (P.roundT > L.roundT) { const s = P.score - P.roundScore.slice(0, P.round).reduce((a, b) => a + b, 0); P.roundScore[P.round] = s; showMsg(`Round ${P.round + 1}: you ${fmt(s)} — rival ${fmt(L.rival[P.round])}`); P.round++; P.roundT = -3; P.objs.forEach(o => { if (o.t.k === 'popup' && o.alive) { o.alive = false; o.g.visible = false; } }); SFX('round'); return; }
  P.popT -= dt; if (P.popT <= 0) { P.popT = L.popRate * rr(.7, 1.2); const r = P.rnd, z = -r.r(L.dist[0], L.dist[1]), x = r.r(-.4, .4) * -z, far = -z / L.dist[1], s = r.r(.75, 1.15) * (1.1 - L.d * .3);
    addObj({ k: 'popup', x, y: 0, z, r: s, hp: 1, shield: 0, armor: false, friendly: false, mv: { t: 'pop' }, life: lp(4.6, 3, Math.min(1, L.d)), pts: Math.round(50 + far * 150 + (1.2 - s) * 120) }, r); }
}
function tourneyTotals() { const P = PLAY; return { me: P.score, rival: P.L.rival.reduce((a, b) => a + b, 0) }; }
/* ---------- winning and losing ---------- */
function checkWin() {
  const P = PLAY; if (P.state !== 'aim' || P.ended) return; const L = P.L;
  if (P.mode === 'trial' || (P.mode === 'practice' && L.mission !== 'boss')) return;
  if (P.proj.length) return;   // let rounds in flight land first
  let won = false;
  if (L.mission === 'boss') won = P.boss && P.boss.dead;
  else if (L.mission === 'tourney') { if (P.round >= 3) { const tt = tourneyTotals(); if (tt.me >= tt.rival) won = true; else return failLevel(`The rival bots won ${fmt(tt.rival)} to ${fmt(tt.me)}.`); } }
  else if (L.mission === 'defend') won = P.spawnI >= L.waves.length && P.objs.every(o => !o.alive || o.t.k !== 'crawler');
  else won = remainingNeeded() === 0;
  // the results wait a moment for the kill camera; the timer only finishes this same level (not one restarted meanwhile)
  if (won) { P.ended = true; IN.hold = false; setTimeout(() => winLevel(P), L.mission === 'boss' ? 1600 : P.killcam ? 900 : 500); return; }
  if (P.ammo <= 0 && P.ammo !== Infinity && !P.proj.length && remainingNeeded() > 0 && P.mode !== 'practice') failLevel('Out of shots.');
}
function failLevel(why) { const P = PLAY; if (!P || P.ended) return; P.ended = true; P.state = 'end'; IN.hold = false; SFX('fail'); music('menu'); setTimeout(() => { if (PLAY === P) showResults(false, why); }, 700); }
function winLevel(P0) {
  const P = PLAY; if (!P || P.state === 'end' || (P0 && P0 !== P)) return; P.state = 'end'; IN.hold = false; SFX('win'); music('menu');
  const res = computeResults(true); showResults(true, '', res);
}
function computeResults(won) {
  const P = PLAY, L = P.L, acc = P.shots ? Math.round(P.hits / P.shots * 100) : 0, time = Math.round(P.t);
  let stars = won ? 1 : 0; if (won && acc >= L.stars.acc2) stars = 2; if (won && acc >= L.stars.acc3 && (L.mission === 'tourney' || L.mission === 'defend' || time <= L.par)) stars = 3;
  const objs = L.obj.map(o => ({ text: o.text, ok: won && ({ acc: acc >= o.v, time: time <= o.v, nofriend: P.friendHits === 0, weak: P.weakHits > 0, gens: P.gens.every(g => g.hp === g.max) })[o.k] }));
  return { won, acc, time, stars, objs, score: P.score + (won ? Math.round(acc * 12 + Math.max(0, L.par - time) * 25) : 0), hits: P.hits, shots: P.shots, streak: P.bestStreak, core: P.coreFound, longest: Math.round(P.longest) };
}
const SHAKE = { k: 0 };
function shake(k) { SHAKE.k = Math.min(1.5, SHAKE.k + k); }
function popAt(p, txt, col, size) { const v = p.clone().project(G.cam); if (v.z > 1) return; popText(txt, (v.x + 1) / 2 * G.viewW, (1 - v.y) / 2 * G.viewH - 20, col, size); }
function showMsg(t) { PLAY.msg = t; PLAY.msgT = 2.6; const el = $('hudMsg'); if (el) { el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); } }
function flashScreen(c) { const el = $('hudFlash'); if (!el) return; el.style.background = c; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
function pauseGame() { if (!PLAY || PLAY.state !== 'aim' || PLAY.ended) return; PLAY.state = 'paused'; if (IN.hold) { IN.cancel = true; endHold(); } showPause(); if (document.pointerLockElement) document.exitPointerLock(); }   // free the mouse so the pause menu can be clicked
function resumeGame() { if (!PLAY) return; PLAY.state = 'aim'; closeModal(); if (DE_LOCK) DE_LOCK(); }
/* ---------- the overlay: scope, crosshair, hit markers ---------- */
function drawOverlay() {
  const cv = $('fx'), g = cv.getContext('2d'), dp = FX2.dpr, W = G.viewW, H = G.viewH; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H);
  const P = PLAY;
  if (P && (P.state === 'aim' || P.state === 'paused') && !P.killcam) {
    const sc = SCOPES.find(s => s.id === S.eq.sc) || SCOPES[0], cx = W / 2, cy = H / 2, z = sm(P.zk);
    if (z > .05) {
      const R_ = Math.min(W, H) * lp(.9, .46, z);
      g.save(); g.globalAlpha = z; g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, R_, 0, TAU, true); g.fill();
      const vg = g.createRadialGradient(cx, cy, R_ * .7, cx, cy, R_); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = vg; g.beginPath(); g.arc(cx, cy, R_, 0, TAU); g.fill();
      g.strokeStyle = '#1c2026'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, R_ + 4, 0, TAU); g.stroke(); g.strokeStyle = sc.c; g.globalAlpha = z * .35; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R_ - 3, 0, TAU); g.stroke(); g.globalAlpha = z;
      drawReticle(g, cx, cy, R_, sc, P.real);
      // readouts: magnification, range to what's under the crosshair, wind
      g.font = '700 13px Rajdhani, sans-serif'; g.fillStyle = sc.c; g.textAlign = 'left'; g.fillText((62 / G.cam.fov).toFixed(1) + '×', cx + R_ * .55, cy + R_ * .62);
      const rng_ = rangeUnderCrosshair(); if (rng_) { g.textAlign = 'right'; g.fillText(Math.round(rng_) + ' m', cx - R_ * .55, cy + R_ * .62); }
      if (P.wind) { g.textAlign = 'center'; g.fillText('WIND ' + (P.wind > 0 ? '→ ' : '← ') + Math.abs(P.wind).toFixed(1), cx, cy - R_ * .7); }
      if (IN.holdT > 4) { g.textAlign = 'center'; g.fillStyle = '#ffb020'; g.fillText('BREATH RUNNING OUT', cx, cy + R_ * .78); }
      g.restore();
    } else { // zoomed out: a small crosshair
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.shadowColor = '#000'; g.shadowBlur = 4; g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.moveTo(cx - 18, cy); g.lineTo(cx - 6, cy); g.moveTo(cx + 6, cy); g.lineTo(cx + 18, cy); g.moveTo(cx, cy - 18); g.lineTo(cx, cy - 6); g.moveTo(cx, cy + 6); g.lineTo(cx, cy + 18); g.stroke(); g.shadowBlur = 0;
      if (P.cd > 0) { g.strokeStyle = '#ffb020'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 14, -PI / 2, -PI / 2 + TAU * (1 - P.cd / P.B.cd)); g.stroke(); }
      // markers at the screen edge pointing to targets off screen
      edgeMarkers(g, W, H); targetMarks(g, W, H);
    }
    for (const m of FX2.marks) { const k = 1 - m.t / .35; g.strokeStyle = m.kind === 'hit' ? `rgba(255,255,255,${k})` : `rgba(255,80,80,${k})`; g.lineWidth = 3; const s = 10 + m.t * 30; if (m.kind === 'hit') { g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.moveTo(cx + a * s, cy + b * s); g.lineTo(cx + a * (s + 9), cy + b * (s + 9)); } g.stroke(); } else { g.font = '900 16px Orbitron'; g.textAlign = 'center'; g.fillStyle = g.strokeStyle; g.fillText('MISS', cx, cy - 34 - m.t * 30); } }
  }
  if (P && P.killcam) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, 40); g.fillRect(0, H - 40, W, 40); g.font = '900 15px Orbitron'; g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.fillText('FINAL SHOT', W / 2, 27); }
  for (const p of FX2.pops) { const k = Math.min(1, (1.2 - p.t) * 2); g.globalAlpha = Math.max(0, k); g.font = `900 ${p.size}px Rajdhani, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(p.txt, p.x, p.y - p.t * 40); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - p.t * 40); }
  g.globalAlpha = 1;
}
function stepOverlay(dt) { FX2.pops.forEach(p => p.t += dt); FX2.pops = FX2.pops.filter(p => p.t < 1.2); FX2.marks.forEach(m => m.t += dt); FX2.marks = FX2.marks.filter(m => m.t < .35); }
function rangeUnderCrosshair() { const P = PLAY, d = aimDir(), o = G.cam.position; let best = null; for (const ob of P.objs) { if (!ob.alive || !ob.active) continue; const p = ob.hits[0].o.getWorldPosition(V1 || (V1 = new THREE.Vector3())); const tt = (p.x - o.x) * d.x + (p.y - o.y) * d.y + (p.z - o.z) * d.z; if (tt < 0) continue; const cx = o.x + d.x * tt - p.x, cy = o.y + d.y * tt - p.y, cz = o.z + d.z * tt - p.z; if (cx * cx + cy * cy + cz * cz < 9 && (!best || tt < best)) best = tt; } if (!best && P.boss) best = G.cam.position.distanceTo(P.boss.g.position); return best; }
// small arrows over targets that are on screen, so far-away zombies and drones can be found before zooming in
function targetMarks(g, W, H) {
  const P = PLAY, v = V1 || (V1 = new THREE.Vector3());
  for (const ob of P.objs) { if (!ob.alive || !ob.active || ob.t.immune) continue; v.copy(ob.g.position); v.y += (isZombie(ob.t.k) ? 3.2 : 2.4) * ob.t.r; v.project(G.cam); if (v.z > 1 || Math.abs(v.x) > .98 || Math.abs(v.y) > .98) continue;
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H - 4; g.fillStyle = ob.t.friendly ? '#4dc3ff' : ob.t.k === 'switch' && ob.t.order === P.nextSwitch ? '#5aff9a' : '#ff5a5a'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x - 5, y - 3); g.lineTo(x + 5, y - 3); g.closePath(); g.fill(); g.stroke(); }
}
function edgeMarkers(g, W, H) {
  const P = PLAY, v = V1 || (V1 = new THREE.Vector3());
  const mark = (p, col) => { v.copy(p).project(G.cam); const behind = v.z > 1; let x = v.x, y = v.y; if (!behind && Math.abs(x) < .95 && Math.abs(y) < .95) return; if (behind) { x = -x; y = -y; } const a = Math.atan2(-y, x), r = Math.min(W, H) * .42, cx = W / 2 + Math.cos(a) * Math.min(W * .45, r * 1.3), cy = H / 2 + Math.sin(a) * Math.min(H * .42, r);
    g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.fill(); g.restore(); };
  for (const ob of P.objs) if (ob.alive && ob.active && !ob.t.friendly && !ob.t.immune) mark(ob.g.position, ob.t.k === 'switch' && ob.t.order === P.nextSwitch ? '#5aff9a' : '#ff5a5a');
  for (const o of P.orbs) if (o.alive) mark(o.m.position, '#ff4fd8');
}
