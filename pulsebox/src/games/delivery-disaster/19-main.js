// Boot, game loop, modes and the window.DD test hooks.
const STATS = { frames: [], js: [] }, PROF = { on: false, t: {} };
const prof = (k, f) => { if (!PROF.on) return f(); const a = performance.now(); f(); PROF.t[k] = (PROF.t[k] || 0) + performance.now() - a; };
let lastT = 0;
function progress(p, msg) { $('#ldBar').style.width = Math.round(p * 100) + '%'; if (msg) $('#ldMsg').textContent = msg; }
const tick = () => new Promise(r => setTimeout(r, 0));
async function boot() {
  const rap = loadRapier().catch(e => { throw e; });
  progress(.05, 'Painting the sky…'); await tick();
  initRenderer(); makeSky();
  progress(.12, 'Paving the roads…'); await tick();
  buildSurfaceGrid(); buildTerrain(); buildRoads();
  progress(.3, 'Building Bumbleton Bay…'); await tick();
  buildTown(); decorateTown(); buildPlayground(); buildGunShop();
  progress(.5, 'Planting trees…'); await tick();
  buildTrees(); buildChunks(); buildMapBase();
  progress(.62, 'Waking up the physics…'); await tick();
  try { await rap; } catch (e) { progress(.62, 'Could not load the physics engine. Check your connection and try again.'); $('#ldRetry').hidden = false; $('#ldRetry').onclick = () => location.reload(); return; }
  initPhysics();
  progress(.75, 'Starting the traffic…'); await tick();
  initFX(); makeClouds(); initTraffic(); initPeds(); initAnimals(); initAmbient(); initLook(); initGold(); initGigs();
  initInput(); initUI();
  makePlayer(); G.player.rig.root.visible = false;
  G.myVehicle = new Vehicle(VEH[S.veh], S.paint[S.veh], W.vspawn.x, W.vspawn.z, Math.PI);
  G.board = [];
  progress(.95, 'Loading the van…'); await tick();
  G.renderer.compile(G.scene, G.camera);
  progress(1, 'Ready!');
  setTimeout(() => $('#loading').classList.add('done'), 200);
  setTimeout(() => { $('#loading').hidden = true; }, 800);
  openScreen('main'); musicStart('menu');
  NET.probe && NET.probe();
  if (QS.get('room')) { openScreen('mp'); setTimeout(() => NET.join(QS.get('room')), 300); }
  requestAnimationFrame(loop);
  DD.ready = true;
}
function loop(t) {
  requestAnimationFrame(loop);
  const t0 = performance.now();
  let dt = (t - lastT) / 1000; lastT = t;
  const raw = dt;
  if (!(dt > 0)) dt = 1 / 60; dt = Math.min(dt, .1);
  G.dt = dt; G.avgDt = G.avgDt ? lerp(G.avgDt, dt, .05) : dt; G.frame++;
  U.time.value += dt;
  inputFrame();
  const live = G.playing && !G.paused;
  let simSteps = 0;
  if (live) {
    G.clock += dt;
    runTick(dt);
    PH.acc += dt; let n = 0;
    while (PH.acc >= PH.step && n < 3) { smoothSnap(); prof('sim', () => stepSim(PH.step)); PH.acc -= PH.step; n++; }
    if (n === 3) PH.acc = 0;
    simSteps = n; smoothAlpha(n);
    smoothView(() => cameraUpdate(dt));
    prof('hud', () => { updateHUD(dt); weaponsHud(); });
    NET.update(dt);
    adaptQuality(dt); dynRes(dt);
  } else if (!G.playing) {
    G.clock += dt;
    menuCamera(dt);
    if (PH.world && G.frame % 2 === 0) { PH.world.step(); }
  } else if (NET.active) { NET.update(dt); }
  if (PH.world) {
    prof('traffic', () => updateTraffic(dt)); prof('peds', () => updatePeds(dt)); prof('animals', () => updateAnimals(dt)); prof('ambient', () => updateAmbient(dt));
    if (G.playing) { updateCustomers(dt); updateBeacons(); }
  }
  prof('fx', () => { updateClouds(dt); updateFX(dt); updateChunkLOD(); updateLook(dt); rainUpdate(dt); smashFrame(dt); });
  if (PHOTO.on) photoUpdate(dt);
  smoothView(() => { for (const v of G.vehicles) v.sync(dt); if (G.myVehicle) G.myVehicle.sync(dt); blobStep(); });
  const f = G.camera.position, tgt = G.player && G.playing ? G.player.pos : CAM.look;
  G.sun.target.position.set(Math.round(tgt.x), 0, Math.round(tgt.z)); G.sun.position.copy(G.sun.target.position).addScaledVector(G.sunDir, 120);
  if (G.sky) G.sky.position.copy(f);
  prof('render', () => G.renderer.render(G.scene, G.camera));
  // keep key taps until a sim step has seen them (fast screens skip steps on some frames)
  if (!live || simSteps > 0) IN.endFrame();
  musicTick();
  const js = performance.now() - t0;
  if (raw > 0 && raw < 2) { STATS.frames.push(raw * 1000); STATS.js.push(js); } if (STATS.frames.length > 600) { STATS.frames.shift(); STATS.js.shift(); }
}
function stepSim(dt) {
  prof('s.player', () => playerUpdate(dt));
  const v = G.myVehicle;
  smashCheck(dt);
  prof('s.veh', () => { if (v) { if (!v.driver) { v.input.thr = 0; v.input.steer = 0; v.input.hb = true; } v.update(dt); } });
  for (const o of G.vehicles) o.update(dt);
  prof('s.rapier', physStep);
  prof('s.pkg', () => updatePackages(dt));
  checkDeliveries();
  updateChaos(dt);
  stuntStep(dt);
  jobs2Step(dt);
  policeStep(dt); heliStep(dt);
  weaponsStep(dt);
  gigStep(dt);
  detStep(dt); mayhemStep(dt);
  for (const rd of PH.rag) if (rd.rig !== G.player.rig) {}
}
// a "run" is one session in a mode: its timer, earnings and end conditions
function runTick(dt) {
  const r = G.run; if (!r) return;
  if (r.limit && !NET.active) {
    r.timeLeft = Math.max(0, r.limit - (G.clock - r.start));
    if (r.timeLeft <= 0 && !r.over) { r.over = true; timeUp(); }
  }
  if (NET.active && NET.room && NET.room.endsAt) r.timeLeft = Math.max(0, (NET.room.endsAt - NET.serverNow()) / 1000);
  S.st.time += dt;
}
function startGame(mode) {
  audioInit();
  G.mode = mode; G.playing = true; G.paused = false;
  clearWorldState();
  smashReset();
  const m = MODES[mode];
  G.run = { mode, earned: 0, del: 0, events: 0, spills: 0, start: G.clock, limit: m.timer || 0, timeLeft: m.timer ? m.timer : null };
  const P = G.player; P.rig.root.visible = true;
  if (P.state === 'drive') exitVehicle();
  if (P.state === 'ragdoll') standUp();
  P.state = 'walk'; respawn(); P.yaw = 0; CAM.yaw = .15; CAM.pitch = .32;
  P.rig.root.position.copy(P.pos);
  if (!G.myVehicle || G.myVehicle.def.id !== S.veh) swapVehicle(S.veh);
  const v = G.myVehicle; v.pos.set(W.vspawn.x, 0, W.vspawn.z); v.pos.y = groundAt(v.pos.x, v.pos.z, 5); v.yaw = 0; v.vel.set(0, 0, 0);
  if (!NET.active) refillBoard();
  chaosReset(); scheduleNext(); gigReset();
  $('#hud').hidden = false; $('#touch').hidden = !IS_TOUCH;
  previewVehicle(null); previewChar(false); turntable(false);
  musicStart('game'); AU.beat = 0;
  HUD.jobsKey = ''; HUD.shownMoney = S.m;
  if (mode === 'time') toast('Time Attack! Five minutes. Go go go!', 'good', '⏱');
  else if (!S.tut) { S.tut = 1; saveSoon(); }
  else toast(`${MODES[mode].name}: welcome back to ${S.co}!`, '', '🚚');
}
function clearWorldState() {
  rivalStop(); for (const k in CHAINS) delete CHAINS[k]; comboEnd(false); STUNT.n = 0;
  for (const p of PK.list.slice()) freePkg(p);
  G.jobs = []; G.board = []; G.track = null;
  for (const [, c] of PK.customers) freeRig(c.rig); PK.customers.clear();
  detReset(); mayhemReset(); polReset(); weaponsReset(); chaosReset(); gigReset(); goreReset(); G.gravity = 1; if (PH.world) PH.world.gravity = { x: 0, y: -PH.G, z: 0 };
}
function timeUp() {
  const r = G.run, rec = { earned: r.earned, del: r.del };
  const day = Math.floor(Date.now() / 86400000);
  S.lb.ta.push([r.earned, day, r.del]); S.lb.ta.sort((a, b) => b[0] - a[0]); S.lb.ta = S.lb.ta.slice(0, 10);
  const record = S.lb.ta[0][0] === r.earned && r.earned > 0;
  if (r.earned >= 1500) achieve('ta');
  saveNow();
  stopPlay();
  openScreen('results', { title: "Time's up!", earned: rec.earned, record, again: 'time', lines: [['Deliveries', rec.del], ['Chaos events', r.events], ['Packages spilled', r.spills], ['Best ever', money(S.lb.ta[0][0])]] });
  sfx('level');
}
function stopPlay() {
  const P = G.player;
  if (P.state === 'drive') exitVehicle();
  if (P.state === 'ragdoll') standUp();
  if (P.held) { const h = P.held; P.held = null; freePkg(h); }
  clearWorldState();
  G.playing = false; G.paused = false; G.run = null;
  $('#hud').hidden = true; $('#touch').hidden = true; $('#bigMap').hidden = true;
  P.rig.root.visible = false; engineStop(); windSet(0);
  if (document.pointerLockElement) document.exitPointerLock();
  musicStart('menu');
}
function endGame(fromQuit) {
  const r = G.run;
  if (r && G.mode === 'chaos' && r.earned > 0) { S.lb.chaos.push([r.earned, Math.floor(Date.now() / 86400000), r.del]); S.lb.chaos.sort((a, b) => b[0] - a[0]); S.lb.chaos = S.lb.chaos.slice(0, 10); }
  saveNow();
  if (G.playing) stopPlay();
  openScreen('main');
}
function swapVehicle(id, keepPos) {
  const old = G.myVehicle, P = G.player, driving = P && P.state === 'drive' && P.vehicle === old;
  let x = W.vspawn.x, z = W.vspawn.z, yaw = Math.PI;
  if (old && (keepPos || G.playing)) { x = old.pos.x; z = old.pos.z; yaw = old.yaw; }
  if (G.playing && !keepPos && P && Math.hypot(P.pos.x - W.garage.x, P.pos.z - W.garage.z) < 12) { x = W.vspawn.x; z = W.vspawn.z; }
  // swapped from somewhere else in town (V): the new one is dropped on the road nearest to you
  else if (G.playing && !keepPos && P && !driving && Math.hypot(P.pos.x - x, P.pos.z - z) > 25) { const rp = nearestRoadPoint(P.pos.x, P.pos.z); x = rp.x; z = rp.z; yaw = rp.yaw; }
  if (driving) exitVehicle();
  const nv = new Vehicle(VEH[id], S.paint[id], x, z, yaw);
  if (old) {
    for (const p of old.cargo.slice()) { old.unload(p); if (nv.load(p) !== 'ok') pkgLoose(p, V3(x + 3, 2, z), V3()); }
    old.dispose();
  }
  G.myVehicle = nv;
  if (driving) enterVehicle(nv);
  puff(nv.pos, 10, 0xffffff, { sp: 3 });
}
// menu camera: a slow flight over town, or a showroom orbit for the garage and character screens
const MENU_PATH = [[-20, 60, 140, 0, 0, 0], [180, 45, -40, 240, 0, -100], [-120, 80, -260, -30, 20, -160], [-230, 50, 60, -150, 0, 180], [40, 40, 200, 80, 0, 110], [-60, 30, 70, -15, 5, 30]];
function menuCamera(dt) {
  const cam = G.camera;
  if (G.menuView === 'vehicle' || G.menuView === 'char') {
    const ch = G.menuView === 'char', a = Math.sin(G.clock * .15) * .6 + .5, vl = VEH[UI.tab.veh || S.veh].l, r = ch ? 5 : 4 + vl * 1.25, cx = W.show.x, cz = W.show.z;
    if (ch) previewChar(true); else previewChar(false);
    if (!ch && (!G.preview || !G.preview.veh)) previewVehicle(UI.tab.veh || S.veh);
    if (ch && G.preview.veh) previewVehicle(null);
    const off = innerWidth > innerHeight * 1.1 ? (ch ? 1.6 : -(1 + vl * .5)) : 0;
    const px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r, fx = -Math.sin(a), fz = -Math.cos(a);
    const tx = cx - fz * off, tz = cz + fx * off, ty = innerWidth > innerHeight * 1.1 ? (ch ? 1.15 : 1.2) : (ch ? .6 : -.4);
    cam.position.lerp(tmpV.set(px, ch ? 2.1 : 1.4 + vl * .55, pz), 1 - Math.exp(-3 * dt));
    CAM.look.lerp(tmpV.set(tx, ty, tz), 1 - Math.exp(-3 * dt)); cam.lookAt(CAM.look);
    if (ch && G.preview.rig) animRig(G.preview.rig, { speed: 0, grounded: true }, dt);
    if (G.preview && G.preview.veh) G.preview.veh.group.rotation.y += dt * .25;
    return;
  }
  if (G.preview) { previewChar(false); if (G.preview.veh) previewVehicle(null); }
  turntable(false);
  const n = MENU_PATH.length, seg = 14, t = (G.clock / seg) % n, i = Math.floor(t), f = smooth(0, 1, t - i);
  const A = MENU_PATH[i], B = MENU_PATH[(i + 1) % n];
  cam.position.lerp(tmpV.set(lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)), 1 - Math.exp(-1.5 * dt));
  CAM.look.lerp(tmpV.set(lerp(A[3], B[3], f), lerp(A[4], B[4], f), lerp(A[5], B[5], f)), 1 - Math.exp(-1.5 * dt));
  cam.lookAt(CAM.look);
}
// automatic preset: if frames are slow for a while, step down once or twice
const AQ = { t: 0, n: 0, sum: 0, steps: 0 };
// auto graphics: step the preset down when the game runs slow, and on any preset render fewer pixels while it is
// still slow (resolution comes back once it is smooth again)
function adaptQuality(dt) {
  AQ.t += dt; AQ.sum += dt; AQ.n++;
  if (AQ.t < 3) return;
  const avg = AQ.sum / AQ.n; AQ.t = AQ.sum = AQ.n = 0;
  const i = QORDER.indexOf(G.quality.id);
  if (S.set.q === 'auto' && AQ.steps < 2 && avg > 1 / 26 && i > 0) { G.autoQ = QORDER[i - 1]; applyQuality('auto'); AQ.steps++; toast(`Graphics set to ${G.quality.name} for smoother play.`, '', '⚙'); return; }
  if (G.quality.id === 'low') return;
  const ps = G.prScale || 1;
  let np = ps;
  if (avg > 1 / 30) np = Math.max(.55, ps * .85);
  else if (avg < 1 / 52 && ps < 1) np = Math.min(1, ps + .1);
  if (Math.abs(np - ps) > .01) { G.prScale = np; onResize(); }
}

// test hooks
Object.assign(DD, {
  state: () => ({ ready: !!DD.ready, screen: UI.screen, playing: G.playing, paused: G.paused, mode: G.mode, money: S.m, xp: S.xp, lvl: lvl(), jobs: activeJobs().map(j => ({ id: j.id, type: j.type, dest: j.dest.place, pkg: j.pkg && j.pkg.state, cond: j.pkg && Math.round(j.pkg.cond) })), board: (NET.active ? NET.boardJobs() : G.board).length, player: G.player && { x: +G.player.pos.x.toFixed(2), y: +G.player.pos.y.toFixed(2), z: +G.player.pos.z.toFixed(2), state: G.player.state, held: G.player.held && G.player.held.type }, vehicle: G.myVehicle && { id: G.myVehicle.def.id, x: +G.myVehicle.pos.x.toFixed(2), z: +G.myVehicle.pos.z.toFixed(2), speed: +G.myVehicle.speed.toFixed(2), cargo: G.myVehicle.cargo.length }, quality: G.quality.id, event: G.eventId, run: G.run && { earned: G.run.earned, del: G.run.del, timeLeft: G.run.timeLeft }, net: NET.active ? { code: NET.code, id: NET.id, host: NET.host, players: NET.room ? NET.room.players.length : 0, phase: NET.room && NET.room.phase, mode: NET.room && NET.room.mode, team: NET.room && NET.room.team, scores: NET.room ? NET.room.players.map(p => [p.name, p.score, p.del]) : [], remotes: NET.remoteList().length, jobs: [...NET.jobs.values()].map(j => [j.id, j.state, j.pkg ? (j.pkg.net && j.pkg.net.remote ? 'remote' : 'local') : '-']) } : { avail: NET.avail }, hazards: CHAOS.haz.length, pkgs: PK.list.length, draws: G.renderer.info.render.calls, tris: G.renderer.info.render.triangles }),
  start: m => { closeScreenSilently(); startGame(m || 'career'); },
  open: s => openScreen(s),
  click: act => ACT[act] && ACT[act]({}),
  take: () => { const b = NET.active ? NET.boardJobs().filter(j => !j.owner) : G.board; return b.length ? acceptJob(b[0]) : false; },
  takeType: type => { let j = G.board.find(x => x.type === type); if (!j) { j = makeJob(); j.type = type; G.board.push(j); } return acceptJob(j); },
  tp: (x, z) => { const P = G.player; P.pos.set(x, groundAt(x, z, 60), z); P.vel.set(0, 0, 0); },
  grab: () => { const j = G.track || activeJobs()[0]; if (!j || !j.pkg) return false; const p = j.pkg; if (p.state === 'cargo') { p.veh.unload(p); } else pkgFreeze(p); p.state = 'held'; G.player.held = p; if (!p.pickT) p.pickT = G.clock; if (NET.active) NET.hold(p); return true; },
  park: () => { const j = G.track || activeJobs()[0], v = G.myVehicle; if (!j || !v) return false; const d = j.dest; v.pos.set(d.x + Math.sin(d.yaw) * 5, groundAt(d.x, d.z, 60) + .05, d.z + Math.cos(d.yaw) * 5); v.vel.set(0, 0, 0); return true; },
  arm: id => { if (!GUN[id]) return false; if (!S.own.guns.includes(id)) S.own.guns.push(id); S.gun = id; S.hol = false; return true; },
  weapons: () => ({ hol: S.hol,  gun: S.gun, own: S.own.guns.slice(), mag: WP.mag[S.gun], out: gunOut(), kills: S.st.kills || 0, rag: LIFE.peds.filter(p => p.rag).length }),
  pedAhead: d => { const p = LIFE.peds.find(q => !q.rag); const f = G.camera.getWorldDirection(V3()); f.y = 0; f.normalize(); p.x = CAM.look.x + f.x * d; p.z = CAM.look.z + f.z * d; p.y = groundAt(p.x, p.z, 5); p.wait = 9; p.sp = 0; p.flee = 0; return p.i; },
  pedRag: i => !!LIFE.peds[i].rag,
  aim: pitch => { CAM.pitch = pitch; return true; },
  calm: () => { polReset(); return true; },
  adsState: () => ({ ads: WP.ads, fov: G.camera.fov }),
  pin: (x, z) => { setPin(x, z); return HUD.pin && { x: HUD.pin.x, z: HUD.pin.z, beam: !!(HUD.beam && HUD.beam.visible) }; },
  chaosPool: () => chaosPool().map(e => e.id),
  hitCar: n => { const c = LIFE.cars.find(c => !c.knock && !c.swerve && !c.hwy); if (!c) return null; for (let k = 0; k < n; k++) damageCar(c, 30, V3(0, 0, 1), false); return c.swerve ? 'swerve' : 'driving'; },
  killAnimal: cat => { const d = LIFE.dogs.find(d => !!d.cat === !!cat && !d.dead); if (!d) return false; hurtDog(d, V3(1, 0, 0), 5, true); return !!d.dead; },
  toDest: () => { const j = G.track || activeJobs()[0]; if (!j) return false; const d = j.dest; DD.tp(d.x + Math.sin(d.yaw) * 1.5, d.z + Math.cos(d.yaw) * 1.5); return true; },
  drive: () => { if (G.player.state !== 'drive') enterVehicle(G.myVehicle); return G.player.state; },
  exit: () => { if (G.player.state === 'drive') exitVehicle(); return G.player.state; },
  keys: (codes, on) => { for (const c of codes) on ? IN.press(c) : IN.release(c); },
  pkgs: () => PK.list.map(p => ({ id: p.id, type: p.type, state: p.state, cond: Math.round(p.cond), x: +p.mesh.position.x.toFixed(2), y: +p.mesh.position.y.toFixed(2), z: +p.mesh.position.z.toFixed(2) })),
  drop: (type, x, y, z) => { const p = newPkg(type || 'box', null); p.mesh.position.set(x, y, z); pkgLoose(p, V3(x, y, z), V3()); return p.id; },
  event: id => startEvent(id),
  endEvent: () => endEvent(),
  quality: q => { S.set.q = q; applyQuality(q); return G.quality.id; },
  knock: () => knockPlayer(V3(4, 6, 2), 'test'),
  physCheck: () => physCheck(),
  frames: () => { const f = STATS.frames.slice().sort((a, b) => a - b), j = STATS.js.slice().sort((a, b) => a - b), q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0; return { n: f.length, avg: f.reduce((a, b) => a + b, 0) / (f.length || 1), p50: q(f, .5), p95: q(f, .95), jsAvg: j.reduce((a, b) => a + b, 0) / (j.length || 1), jsP95: q(j, .95) }; },
  resetFrames: () => { STATS.frames.length = 0; STATS.js.length = 0; PROF.t = {}; },
  prof: on => { PROF.on = on !== false; const n = STATS.js.length || 1, o = {}; for (const k in PROF.t) o[k] = +(PROF.t[k] / n).toFixed(2); return o; },
  wipe: () => { localStorage.removeItem(SAVE_KEY); S = freshSave(); },
  setTime: s => { if (G.run) G.run.start = G.clock - (G.run.limit - s); },
  police: () => ({ stars: POL.stars, heat: +POL.heat.toFixed(2), cars: POL.cars.map(c => ({ x: +c.pos.x.toFixed(1), z: +c.pos.z.toFixed(1), sp: +c.sp.toFixed(1) })), busted: S.st.busted || 0 }),
  heat: n => addHeat(n, 'Test', null),
  copNear: () => { const P = G.player, c = copCar(); c.patrol = true; c.pos.set(P.pos.x + 12, groundAt(P.pos.x + 12, P.pos.z, P.pos.y + 3), P.pos.z); c.yaw = 0; c.wp = [[P.pos.x + 12, P.pos.z + 400]]; return true; },
  hitCop: n => { DD.copNear(); const c = POL.cars[POL.cars.length - 1], P = G.player, o = V3(P.pos.x, P.pos.y + 1.4, P.pos.z); for (let k = 0; k < n; k++) { const d = V3(c.pos.x, c.pos.y + .9, c.pos.z).sub(o).normalize(); if (rayBox(o, d, c.pos.x, c.pos.y, c.pos.z, c.yaw, 1.15, 1.9, 2.35) === Infinity) return false; damageCar(c, 30, d, true); } return !!c.wreck; },
  noFoot: () => { for (const j of G.board) if (j.ch === 'foot') j.ch = 'gentle'; return true; },
  bumpParked: () => { const P = G.player, c = LOOK.parked.reduce((b, q) => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < Math.hypot(b.x - P.pos.x, b.z - P.pos.z) ? q : b); const x0 = c.x; DD.tp(c.x + 6, c.z + 6); parkedHit(c, 8, 1, 0); return { moved: +(x0 - c.x).toFixed(2), alarm: c.alarm > 0, rocking: PARK_ACT.has(c) }; },
  helis: () => HELI.cops.map(h => ({ x: +h.pos.x.toFixed(1), y: +h.pos.y.toFixed(1), z: +h.pos.z.toFixed(1), hp: h.hp, down: !!h.down, landed: !!(h.down && h.down.landed) })),
  shootHeli: () => { const h = HELI.cops.find(q => !q.down); if (!h) return false; heliDamage(h, 9999, V3(1, 0, 0)); return true; },
  copsAway: () => { for (const c of POL.cars.slice()) freeCop(c); return true; },
  give: (m, xp) => { S.m += m || 0; if (xp) addXP(xp); },
  useVehicle: id => { if (!S.own.veh.includes(id)) S.own.veh.push(id); S.veh = id; swapVehicle(id); const v = G.myVehicle; v.pos.set(W.vspawn.x, groundAt(W.vspawn.x, W.vspawn.z, 5), W.vspawn.z); v.yaw = Math.PI; v.vel.set(0, 0, 0); return v.def.id; },
  chaosIn: s => { CHAOS.next = G.clock + s; },
  tris: () => { const out = {}; G.scene.traverse(o => { if (!o.isMesh || !o.visible) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); const k = o.userData.kind ? 'chunk-' + o.userData.kind : o.isInstancedMesh ? 'inst-' + (g.attributes.position.count) : o.parent && o.parent !== G.scene ? 'group' : 'mesh'; out[k] = (out[k] || 0) + Math.round(t); }); return out; },
  stepBench: n => { const a = performance.now(); for (let i = 0; i < n; i++) PH.world.step(); return +((performance.now() - a) / n).toFixed(3); },
  setCars: n => { G.quality.cars = n; },
  cam: (yaw, pitch, zoom) => { CAM.yaw = yaw; CAM.pitch = pitch; CAM.zoom = zoom || 1; CAM.idle = 0; },
  hud: on => { $('#hud').hidden = !on; },
  mem: () => ({ geo: G.renderer.info.memory.geometries, tex: G.renderer.info.memory.textures, bodies: PH.world.bodies.len(), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0 }),
  destInfo: () => { const j = G.track || activeJobs()[0]; return j && { x: j.dest.x, z: j.dest.z, yaw: j.dest.yaw }; },
  mouth: () => { const p = G.player.rig.p; return { smile: p.mouth.visible, o: p.mouthO.visible, grounded: G.player.grounded, cheer: G.player.rig.cheer }; },
  special: () => { const before = activeJobs().length, ub = S.up.board; S.up.board = 20; const r = makeRoute(makeJob()); G.board.push(r); acceptJob(r); const w = makeJob(); w.type = 'bouncy'; w.runaway = true; w.from = [-205, -175]; G.board.push(w); acceptJob(w); const q = makeJob(); q.race = true; G.board.push(q); acceptJob(q); S.up.board = ub; return { before, route: !!r.route, runaway: true, race: !!RIVAL.job }; },
  gig: id => { if (id) { GIG.block = null; gigStart(id); } const o = GIG.on; return o ? { id: o.id, t: +o.t.toFixed(1), stage: o.stage, cps: o.cps && o.cps.length, i: o.i, hits: o.hits, thrown: o.thrown, got: o.got, fare: o.fare, discs: GIG.discs.length } : null; },
  gigEnd: () => gigEnd(null),
  rival: () => { RIVAL.start0 = RIVAL.start0 || RIVAL.pos.clone(); return { active: !!RIVAL.job, moved: +RIVAL.pos.distanceTo(V3(-57, RIVAL.pos.y, 40)).toFixed(1) }; },
  goldTest: () => { const g = GOLD.spots.find(x => !goldHave(x.i)); DD.tp(g.x, g.z); G.player.pos.y = g.y - 1; return goldCount(); },
  gold: () => goldCount(),
  photo: () => PHOTO.on,
  combo: () => ({ n: STUNT.n, pts: STUNT.pts, mult: STUNT.mult, last: STUNT.last }),
  flipTest: () => { const v = G.myVehicle; v.pos.y += 14; v.vy = 9; v.grounded = false; v.airT = .5; v.takeoff(); const g = PH.G * G.gravity, t = (9 + Math.sqrt(81 + 2 * g * 14)) / g; v.pv = TAU / ((1 - Math.exp(-.3 * t)) / .3); v.air.flipping = true; return true; },
  pads: () => PADS.map(p => ({ type: p.type, x: p.x, z: p.z, y: p.y })),
  vdbg: () => { const v = G.myVehicle; return { y: +v.pos.y.toFixed(2), g: v.grounded, pitch: +v.pitch.toFixed(2), pv: +(v.pv || 0).toFixed(2), air: v.air && +v.air.pitch.toFixed(2), wipe: v.wipeT }; },
  tod: t => { G.tod = t; return G.tod; },
  saveSize: () => (localStorage.getItem(SAVE_KEY) || '').length
});
boot().catch(e => { console.error(e); progress(0, 'Something went wrong while loading: ' + e.message); $('#ldRetry').hidden = false; $('#ldRetry').onclick = () => location.reload(); });
