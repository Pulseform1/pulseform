// Round 2 jobs: VIP parcels (wedding cake, giant trophy, fish tank), 3-stop routes, runaway parcels, a rival courier
// (Turbo Totes) who races you to some jobs, 25 hidden golden packages, daily challenges and a delivery streak.
const CHAINS = {}; let CHAIN_ID = 1;
// board jobs: mostly normal, sometimes special (single player only; online rooms keep plain jobs)
function makeBoardJob() {
  const j = makeJob(), L = lvl(), r = Math.random();
  if (NET.active) return j;
  if (L >= 3 && r < .12) { const t = pick(['cake', 'trophy', 'fishtank']); return bumpStars(retype(j, t, { vip: true, tl: Math.round(j.tl * .85) }), 1); }
  if (L >= 2 && r < .22) return bumpStars(makeRoute(j), j.route ? 1 : 0);
  if (L >= 2 && r < .3) { const from = pick([[-205, -175], [-160, -230], [-235, -120]]); return Object.assign(bumpStars(retype(j, 'bouncy'), 1), { runaway: true, from, chText: 'Catch it! It ran off up Mansion Hill', base: Math.round(j.base * 1.6), tl: j.tl + 40 }); }
  if (r < .4) { j.rush = true; j.tl = Math.round(j.tl * .6); j.cold = j.tl * 1.15; j.chText = 'Rush order: beat the short timer'; return bumpStars(j, 1); }
  if (L >= 2 && r < .5) {
    // long haul: the farthest unlocked address, big pay
    const far = unlockedDests().filter(d => !d.special).sort((a, b) => Math.hypot(b.x - W.dock.x, b.z - W.dock.z) - Math.hypot(a.x - W.dock.x, a.z - W.dock.z))[Math.floor(Math.random() * 3)];
    if (far) { const d0 = j.dist; j.dest = far; j.dist = Math.hypot(far.x - W.dock.x, far.z - W.dock.z); j.base = Math.round(j.base * (30 + j.dist * .34) / (30 + d0 * .34)); j.tl = Math.round(j.tl * (28 + j.dist / 6.5) / (28 + d0 / 6.5)); j.cold = j.tl * 1.15; j.haul = true; j.chText = j.dest.special || CHALLENGES[j.ch].text; return bumpStars(j, 1); }
  }
  if (r < .62) { j.race = true; j.chText = 'Race Turbo Totes there: win +40%'; }
  return j;
}
function retype(j, type, extra) { j.type = type; const t = PKG[type]; j.base = Math.round(j.base * t.pay / (PKG.box.pay)); if (t.upright && j.ch === 'foot') j.ch = 'gentle'; j.chText = j.dest.special || CHALLENGES[j.ch].text; return Object.assign(j, extra || {}); }
function makeRoute(j) {
  // three nearby stops, delivered in any order; finishing all of them pays a route bonus
  const ds = unlockedDests().filter(d => d !== j.dest && !d.special).sort((a, b) => Math.hypot(a.x - j.dest.x, a.z - j.dest.z) - Math.hypot(b.x - j.dest.x, b.z - j.dest.z)).slice(0, 2);
  if (ds.length < 2) return j;
  j.type = 'box'; j.route = ds; j.base = Math.round(j.base * .9); j.tl = Math.round(j.tl * 1.9); j.chText = 'Route x3: deliver all three for +50%';
  return j;
}
function jobAccepted(job) {
  if (job.route) {
    const id = CHAIN_ID++; CHAINS[id] = { left: 3, total: 0, failed: false };
    job.chain = id;
    for (const d of job.route) {
      const k = Object.assign({}, job, { id: JOB_ID++, dest: d, route: null, chain: id, pkg: null, base: Math.round(job.base * .9) });
      k.state = 'active'; k.t0 = G.clock; G.jobs.push(k); spawnJobPkg(k);
    }
    toast('Route x3! Three parcels are on the pad.', 'good', '🗺');
  }
  if (job.race && !RIVAL.job) rivalStart(job);
}
function jobDelivered(job, p, pay) {
  if (PKG[job.type].vip) { S.st.vip = (S.st.vip || 0) + 1; if (S.st.vip >= 3) achieve('vip'); }
  if (job.runaway) achieve('runaway');
  if (job.chain && CHAINS[job.chain]) {
    const c = CHAINS[job.chain]; c.left--; c.total += pay.total;
    if (c.left <= 0 && !c.failed) { const b = Math.round(c.total * .5); addMoney(b); if (G.run) G.run.earned += b; worldPop(G.player.pos.clone().add(V3(0, 3, 0)), `ROUTE COMPLETE +${money(b)}`, 'money', 2, 2); comboAdd('ROUTE COMPLETE', 300); achieve('route'); delete CHAINS[job.chain]; }
  }
  if (RIVAL.job === job) rivalResult(true);
  // streak: clean, on-time deliveries in a row
  const late = MODES[G.mode].jobTimers && job.tl && G.clock - job.t0 > job.tl;
  if (p.cond >= 50 && !late) { S.streak = (S.streak || 0) + 1; if (S.streak >= 10) achieve('streak'); if (S.streak > 1) worldPop(G.player.pos.clone().add(V3(0, 2.6, 0)), `🔥 STREAK x${S.streak}`, 'stunt', 1.4, 1.4); }
  else S.streak = 0;
  dailyProgress('deliver', 1); dailyProgress('earn', pay.total);
  if (job.type === 'fragile' && p.cond >= 90) dailyProgress('fragile', 1);
  if (job.type === 'pizza' && p.heat >= .8) dailyProgress('pizza', 1);
  if (U.night.value > .5) dailyProgress('night', 1);
  if (pay.tossF > 1) dailyProgress('toss', 1);
  customerReact(job, p, pay);
}
function jobFailed(job) { S.streak = 0; if (job.chain && CHAINS[job.chain]) CHAINS[job.chain].failed = true; if (RIVAL.job === job) rivalStop(); }
const extraPay = job => (1 + Math.min(10, S.streak || 0) * .05) * (job.race && RIVAL.job === job && !RIVAL.won ? 1.4 : job.raceLost ? .7 : 1);
// customers react with a speech bubble
function customerReact(job, p, pay) {
  const c = PK.customers.get(job.id), pos = c ? c.rig.root.position.clone().add(V3(0, 2.6, 0)) : V3(job.dest.x, job.dest.y + 2.6, job.dest.z);
  const happy = p.cond >= 75 && pay.speedF >= .9;
  const lines = happy ? (pay.tossF > 1 ? ['Nice throw!!', 'Right on the mat!'] : pay.speedF > 1.15 ? ['Wow, so fast!', 'Already?!'] : ['Thank you!!', 'Perfect!', 'You are the best!']) : p.cond < 50 ? ['Is it... squished?', 'Hmm. Dented.', 'Why is it wet?'] : ['Took your time…', 'Finally!'];
  worldPop(pos, esc(pick(lines)), 'bubble' + (happy ? '' : ' mad'), 2.4, .5);
  if (c) { if (happy) c.rig.cheer = 2.5; else { c.rig.cheer = 0; c.rig.wave = 0; c.sad = 2.5; } }
  if (happy && (pay.tossF > 1 || STUNT.n > 0)) { const tip = Math.round(pay.total * .15); addMoney(tip); worldPop(pos.clone().add(V3(0, .8, 0)), `Style tip +${money(tip)}`, 'money', 2, 1.2); }
}
// runaway parcels flee when you get close, until caught
function jobs2Step(dt) {
  const P = G.player; if (!P || !G.playing) return;
  for (const p of PK.list) {
    if (!p.runaway || p.caught || p.state !== 'loose' || !p.body) continue;
    const t = p.body.translation(), dx = t.x - P.pos.x, dz = t.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 16 && Math.random() < dt * 3) { p.body.applyImpulse({ x: dx / d * 10, y: 7, z: dz / d * 10 }, true); sfx('boing', { pos: p.mesh.position, p: 1.6, v: .5 }); }
  }
  rivalStep(dt); goldStep(dt);
}

// ---------- the rival courier ----------
const RIVAL = { job: null, mdl: null, rig: null, pos: V3(), yaw: 0, wp: [], sp: 0, won: false, name: 'Turbo Totes' };
function roadPath(fx, fz, tx, tz) {
  const near = (x, z) => { let b = null, bd = 1e9; W.RX.forEach((rx, i) => W.RZ.forEach((rz, j) => { const d = Math.hypot(rx - x, rz - z); if (d < bd) { bd = d; b = [i, j]; } })); return b; };
  const a = near(fx, fz), b = near(tx, tz), key = n => n[0] + ',' + n[1], prev = { [key(a)]: null }, q = [a];
  while (q.length) { const n = q.shift(); if (n[0] === b[0] && n[1] === b[1]) break; for (const m of nodeNeighbours(n[0], n[1])) if (!(key(m) in prev)) { prev[key(m)] = n; q.push(m); } }
  const nodes = []; for (let n = b; n; n = prev[key(n)]) nodes.unshift(n);
  const wp = [];
  for (let i = 0; i < nodes.length - 1; i++) wp.push(...laneWaypoints(nodes[i], nodes[i + 1]).map(w => [w[0], w[1]]));
  wp.push([tx, tz]);
  return wp;
}
function rivalStart(job) {
  if (!RIVAL.mdl) { RIVAL.mdl = vehicleModel(VEH.van, 'p_flame'); RIVAL.rig = makeRig({ o: 'o_hero', h: 'h_top', a: 'a_shades', sk: 2 }); RIVAL.mdl.body.add(RIVAL.rig.root); RIVAL.rig.root.position.copy(RIVAL.mdl.seat); RIVAL.rig.root.scale.setScalar(.85); }
  G.scene.add(RIVAL.mdl.group);
  RIVAL.job = job; RIVAL.won = false; RIVAL.pos.set(-60 + 3, 0, 40); RIVAL.yaw = Math.PI; RIVAL.sp = 0;
  const d = job.dest; RIVAL.wp = roadPath(RIVAL.pos.x, RIVAL.pos.z, d.x, d.z);
  RIVAL.speed = 11 + Math.min(6, lvl() * .5);
  toast(`${RIVAL.name} is racing you to ${d.place}!`, '', '🏁');
}
function rivalStop() { if (RIVAL.mdl && RIVAL.mdl.group.parent) G.scene.remove(RIVAL.mdl.group); RIVAL.job = null; }
function rivalResult(playerWon) {
  const job = RIVAL.job;
  if (playerWon) { S.st.rival = (S.st.rival || 0) + 1; RIVAL.won = false; toast(`You beat ${RIVAL.name}! Race bonus +40%`, 'good', '🏆'); dailyProgress('rival', 1); if (S.st.rival >= 5) achieve('rival'); comboAdd('BEAT THE RIVAL', 250); }
  else { job.raceLost = true; RIVAL.won = true; toast(`${RIVAL.name} got there first! Pay drops 30%.`, 'bad', '😤'); sfx('honk', { p: .8 }); }
  setTimeout(rivalStop, playerWon ? 0 : 2500);
}
function rivalStep(dt) {
  if (!RIVAL.job) return;
  if (RIVAL.job.state !== 'active') { rivalStop(); return; }
  if (RIVAL.won) return;
  const w = RIVAL.wp[0];
  if (!w) { rivalResult(false); return; }
  const dx = w[0] - RIVAL.pos.x, dz = w[1] - RIVAL.pos.z, d = Math.hypot(dx, dz);
  if (d < 3) { RIVAL.wp.shift(); return; }
  RIVAL.yaw = dampAng(RIVAL.yaw, Math.atan2(dx, dz), 5, dt);
  const v = G.myVehicle, pv = v && G.player.state === 'drive' ? v : null;
  let tgt = RIVAL.speed * (G.eventId === 'boost' ? 1.3 : G.eventId === 'slip' ? .7 : 1);
  if (pv && Math.hypot(pv.pos.x - RIVAL.pos.x, pv.pos.z - RIVAL.pos.z) < 5) { tgt *= .4; if (Math.random() < dt) sfx('honk', { pos: RIVAL.pos, p: .9 }); }
  RIVAL.sp = damp(RIVAL.sp, tgt, 2, dt);
  RIVAL.pos.x += Math.sin(RIVAL.yaw) * RIVAL.sp * dt; RIVAL.pos.z += Math.cos(RIVAL.yaw) * RIVAL.sp * dt;
  RIVAL.pos.y = damp(RIVAL.pos.y, groundAt(RIVAL.pos.x, RIVAL.pos.z, RIVAL.pos.y + 1.2), 10, dt);
  const g = RIVAL.mdl.group; g.position.copy(RIVAL.pos); g.rotation.set(0, RIVAL.yaw, 0);
  for (const wl of RIVAL.mdl.wheels) wl.spin.rotation.x += RIVAL.sp * dt / wl.r;
  animRig(RIVAL.rig, { speed: 0, grounded: true, drive: true }, dt);
}
const rivalLeft = () => { if (!RIVAL.job) return 0; let d = 0, x = RIVAL.pos.x, z = RIVAL.pos.z; for (const w of RIVAL.wp) { d += Math.hypot(w[0] - x, w[1] - z); x = w[0]; z = w[1]; } return d; };

// ---------- golden packages ----------
const GOLD = { spots: [], mesh: null };
function initGold() {
  // 25 hiding places: rooftops, the pier, playground, towers, hill, highway, beach, construction top and more
  const S2 = [[322, 0], [85, 99], [246, 60], [246, 160], [-112, 186], [-14, 110], [-225, -190], [-280, 280], [-150, 250], [100, 250], [232, -130], [110, 53], [140, 53], [70, 53], [-46.5, 19.5], [-40, 236], [240, -40], [-200, 186], [-290, -280], [180, -290], [30, -50], [-150, -50], [205, -250], [60, 205], [-60, -20]];
  GOLD.spots = S2.map(([x, z], i) => { const y = groundAt(x, z, 120, 200); return { i, x, z, y: y + 1.1 }; });
  GOLD.mesh = new T.InstancedMesh(mergeParts([[roundedBox(.7, .7, .7, .1, 1), new T.Matrix4(), 0xffcc33], [BX, mtx(0, 0, 0, 0, .74, .14, .74), 0xfff2a0], [BX, mtx(0, 0, 0, 0, .14, .74, .74), 0xfff2a0]]), M({ vc: true, emissive: 0x7a5400, rough: .25, metal: .6 }), 25);
  GOLD.mesh.frustumCulled = false; G.scene.add(GOLD.mesh);
}
const goldHave = i => ((S.gold || 0) >>> i) & 1;
function goldStep(dt) {
  if (!GOLD.mesh) return;
  const P = G.player, t = G.clock; let n = 0;
  for (const g of GOLD.spots) {
    if (goldHave(g.i)) continue;
    tmpM.compose(tmpV.set(g.x, g.y + Math.sin(t * 2 + g.i) * .2, g.z), tmpQ.setFromAxisAngle(UP, t * 1.5 + g.i), tmpV2.setScalar(1)); GOLD.mesh.setMatrixAt(n++, tmpM);
    const d = Math.hypot(P.pos.x - g.x, P.pos.y + 1 - g.y, P.pos.z - g.z);
    if (d < 40 && Math.random() < dt * 2) spawnFX(FX.puff, { x: g.x + rand(-.4, .4), y: g.y + rand(-.3, .5), z: g.z + rand(-.4, .4), vy: .8, life: .8, s: .08, col: 0xfff2a0, grow: 0 });
    if (d < 1.7 && P.state !== 'drive' || (P.state === 'drive' && Math.hypot(P.vehicle.pos.x - g.x, P.vehicle.pos.z - g.z) < 2.2 && Math.abs(P.vehicle.pos.y + 1 - g.y) < 2)) collectGold(g);
  }
  GOLD.mesh.count = n; GOLD.mesh.instanceMatrix.needsUpdate = true;
}
function collectGold(g) {
  S.gold = (S.gold || 0) | (1 << g.i); const c = goldCount();
  addMoney(100); addXP(50); sfx('ach'); confetti(V3(g.x, g.y, g.z), 30); coinBurst(V3(g.x, g.y, g.z), 8);
  toast(`Golden package ${c}/25!${c === 25 ? ' You found them all! +$2,500' : ''}`, 'ach', '📦');
  if (c === 25) { addMoney(2500); achieve('gold'); }
  dailyProgress('gold', 1); saveSoon();
}
const goldCount = () => { let c = 0; for (let i = 0; i < 25; i++) c += goldHave(i); return c; };

// ---------- daily challenges ----------
const DAILY_POOL = [
  { k: 'deliver', n: 5, text: 'Deliver 5 packages' }, { k: 'deliver', n: 10, text: 'Deliver 10 packages' }, { k: 'earn', n: 800, text: 'Earn $800 from deliveries' },
  { k: 'stunt', n: 12, text: 'Pull off 12 stunts' }, { k: 'flip', n: 2, text: 'Land 2 flips or rolls' }, { k: 'stuntcash', n: 200, text: 'Bank $200 of stunt bonus' },
  { k: 'pizza', n: 1, text: 'Deliver a pizza that is still 80% hot' }, { k: 'night', n: 2, text: 'Make 2 deliveries at night' }, { k: 'toss', n: 1, text: 'Land a doorstep toss' },
  { k: 'rival', n: 1, text: 'Beat Turbo Totes in a race' }, { k: 'gold', n: 1, text: 'Find a golden package' }, { k: 'fragile', n: 1, text: 'Deliver Fragile Glass in 90%+ condition' }
];
const today = () => Math.floor(Date.now() / 86400000);
const DAILY = {
  list() {
    const d = today();
    if (!S.dl || S.dl.d !== d) S.dl = { d, p: [0, 0, 0], c: 0 };
    const r = rng(d * 7 + 3), idx = [];
    while (idx.length < 3) { const i = Math.floor(r() * DAILY_POOL.length); if (!idx.includes(i) && !idx.some(j => DAILY_POOL[j].k === DAILY_POOL[i].k)) idx.push(i); }
    return idx.map((i, n) => Object.assign({ p: S.dl.p[n] || 0, done: (S.dl.p[n] || 0) >= DAILY_POOL[i].n }, DAILY_POOL[i]));
  },
  prog(k, n) {
    if (!G.playing) return;
    const L = this.list();
    L.forEach((q, i) => {
      if (q.k !== k || q.done) return;
      S.dl.p[i] = Math.min(q.n, (S.dl.p[i] || 0) + n);
      if (S.dl.p[i] >= q.n) { addMoney(300); addXP(150); toast(`Daily done: ${q.text}! +$300`, 'ach', '📅'); sfx('ach'); if (this.list().every(x => x.done)) { addMoney(500); toast('All three dailies done! +$500 bonus', 'ach', '🌟'); achieve('daily'); } }
    });
    saveSoon();
  },
  html() { return `<div class="dailies"><b>Daily challenges</b>${this.list().map(q => `<div class="${q.done ? 'done' : ''}"><span>${q.done ? '✅' : '⬜'} ${esc(q.text)}</span><em>${fmt(q.p)}/${fmt(q.n)}</em></div>`).join('')}<small>Golden packages found: ${goldCount()}/25 · Streak: ${S.streak || 0}</small></div>`; }
};
