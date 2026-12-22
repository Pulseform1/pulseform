/* ---------- the match: setup, the frame step, the modes, the flight lesson, results ----------
   startMatch(cfg) builds the map, the aircraft and the mode; stepMatch(dt) runs one frame. Each mode is a small object in MD:
   setup(P) · step(P, dt) · botGoal(c, out) → wanted direction or null · onKill(victim, killer) · onTouchdown(c, td) ·
   onTakeoff(c) · spawnFor(c) · score rows · over(P) → reason · won(P) · finish(P).
   Modes put what the HUD should show in P.obj ({ t: title, s: sub line }) and P.target ({ p, label, r }: a marker + arrow),
   and score popups in P.pops ([{ t, pts, x, at }]). */
let PLAY = null;
const MODE_DEF = { free: { time: 0, score: 0 }, drones: { time: 0, score: 0 }, race: { time: 0, score: 0, laps: 3 }, course: { time: 0, score: 0 }, stunt: { time: 180, score: 0 },
  rescue: { time: 480, score: 0 }, landing: { time: 0, score: 0 }, combat: { time: 420, score: 15 }, team: { time: 480, score: 25 }, tutorial: { time: 0, score: 0 } };
const GATE_COL = { next: '#f2b544', after: '#e9edf1', done: '#59616b' };
// cfg.start for Free Flight: 'air' | 'runway' | 'apron'; cfg.variant: Drone Challenge 'waves' | 'time', Landing 'calm' | 'crosswind' | 'night' | 'storm'
function matchCfg(cfg) {
  const d = MODE_DEF[cfg.mode] || MODE_DEF.free, map = MAPBY[cfg.map] ? cfg.map : pick(MAPS).id, m = MAPBY[map];
  const times = m.times && m.times.length ? m.times : ['day'], wx = m.weather && m.weather.length ? m.weather : ['clear'];
  let time = times.includes(cfg.time) ? cfg.time : pick(times), weather = wx.includes(cfg.weather) ? cfg.weather : (R() < .55 ? wx[0] : pick(wx));
  if (cfg.mode === 'landing') {
    const v = cfg.variant || 'calm';
    if (v === 'night') time = times.includes('night') ? 'night' : times.includes('dusk') ? 'dusk' : time;
    if (v === 'storm') weather = wx.find(w => /storm/.test(w)) || wx.find(w => /rain|snow|blizzard|sand/.test(w)) || weather;
    if (v === 'calm' || v === 'crosswind') { if (!cfg.weather || cfg.weather === 'random') weather = wx[0]; if (!cfg.time || cfg.time === 'random') time = times.includes('day') ? 'day' : time; }
  }
  return Object.assign({ diff: 'normal', bots: cfg.mode === 'race' ? 5 : cfg.mode === 'team' ? 7 : 5, teamSize: 4, timeLimit: d.time, scoreLimit: d.score, laps: d.laps || 3, seed: ri(1, 1e6), variant: '', start: '' }, cfg, { map, time, weather });
}
async function startMatch(cfg0) {
  if (PLAY) endCleanup();
  const cfg = matchCfg(cfg0), modeDef = MODEBY[cfg.mode] || { id: cfg.mode, name: 'Flight lesson', team: false };
  PLAY = { cfg, mode: cfg.mode, modeDef, map: cfg.map, state: 'load', t: 0, timeLeft: cfg.timeLimit || 0, crafts: [], me: null, teams: [0, 0], online: !!cfg.online, paused: false,
    md: MD[cfg.mode] || MD.free, stats: { shots: 0, hits: 0, darts: 0, dartHits: 0, destroyed: 0, rings: 0, zones: 0 }, respawnDelay: 3.5, coop: false, tutorial: cfg.mode === 'tutorial',
    noGuns: !modeDef.armed, noDarts: !modeDef.armed, gates: [], zones: [], hitT: -9, dmgFlash: 0, oobT: 0, countT: 3.2, msgs: [], obj: null, target: null, pops: [], resX: {}, objs: [] };
  const P = PLAY; if (typeof TOUCH_IN !== 'undefined') TOUCH_IN.thr = -1;
  if (typeof uiLoading === 'function') uiLoading(true, MAPBY[cfg.map].name, modeDef.name);
  if (typeof hudShow === 'function') hudShow(false);
  // the menu may still be building its fly-by world: let it finish first, so the two builds never overlap
  for (let i = 0; i < 400 && typeof UB !== 'undefined' && UB.building; i++) await new Promise(r => setTimeout(r, 50));
  if (PLAY !== P) return;
  try {
    await buildWorld(cfg.map, { time: cfg.time, weather: cfg.weather, seed: cfg.seed, onProg: k => typeof uiLoading === 'function' && uiLoading(k) });
  } catch (e) { console.error(e); if (typeof toast === 'function') toast('Could not build the map', String(e.message || e)); PLAY = null; if (typeof uiLoading === 'function') uiLoading(false); if (typeof go === 'function') go('home'); return; }
  if (PLAY !== P) return;
  if (!AIV.a) aiInit(); camInit(); initCombat(); combatClear();
  gmPrepWorld(P);
  // the pilots: from the online roster, or the player (plus rival racers offline)
  const roster = cfg.roster || offlineRoster(cfg);
  for (const r of roster) {
    const c = newCraft(r); c.me = r.id === (P.online ? NET.id : 1); c.bot = !!r.bot; c.remote = P.online && c.owner !== NET.id; c.lands = !c.bot;
    if (c.drone) gmDroneSpec(c, r.dk || c.jet.id);
    craftModel(c, c.me ? 1 : 2); P.crafts.push(c); if (c.me) P.me = c;
  }
  if (!P.me) { console.error('no player craft'); }
  P.md.setup && P.md.setup(P);
  // place everyone: teams start on opposite sides, Free Flight can start on the ground
  P.crafts.forEach((c, i) => { if (!c.placed) placeCraft(c, startSpawn(c, i)); c.invT = c.ground ? 0 : 3; });
  camApplyMode(); CAM.off.set(0, 8, 40);
  if (P.me) { P.me.aim.copy(P.me.fwd); P.me.ctl.thr = P.me.thr; }
  if (typeof uiLoading === 'function') uiLoading(false);
  if (typeof hudShow === 'function') hudShow(true);
  P.state = P.md.count ? 'count' : 'play';
  if (P.tutorial) tutStart(P);
  requestAim();
  matchAudio(P);
  if (typeof radio === 'function' && !P.tutorial && P.md.radioStart) setTimeout(() => PLAY === P && radio(P.md.radioWho || 'Tower', pick(P.md.radioStart)), 900);
}
function offlineRoster(cfg) {
  const look = lookOf(S.eq.jet), lv = levelOf(S.xp).lvl, md = MODEBY[cfg.mode];
  let jet = S.eq.jet;
  // armed modes need an armed aircraft: fall back to the first owned armed one (the menus normally stop this before)
  if (md && md.armed && !jetSpec(JETBY[jet] || JETS[0]).armed) { const a = S.owned.jet.find(id => JETBY[id] && jetSpec(JETBY[id]).armed); jet = a || JETS[0].id; }
  const me = { id: 1, owner: 1, name: S.name, jet, look: lookOf(jet), team: md && md.team ? 0 : -1, lvl: lv, title: (COSBY.title[S.eq.title] || TITLES[0]).name, banner: S.eq.banner };
  void look;
  const out = [me];
  /* Dogfight / Team Battle offline: computer pilots in armed fighter jets (teams balanced: the player's side gets one bot fewer) */
  if ((cfg.mode === 'combat' || cfg.mode === 'team') && (cfg.bots | 0) > 0) {
    const nb = cl(cfg.bots | 0, 1, 11), names = rng(cfg.seed).shuffle(BOT_NAMES.slice());
    const pool = JETS.filter(j => jetSpec(j).armed && j.lvl <= Math.max(8, lv + 8));
    for (let i = 0; i < nb; i++) out.push({ id: 100 + i, owner: 1, bot: true, name: names[i % names.length], jet: pick(pool.length ? pool : JETS).id, look: botLook(), team: cfg.mode === 'team' ? (i % 2 === 0 ? 1 : 0) : -1, diff: cfg.diff, persona: pick(PERSONAS), lvl: ri(1, 40) });
    return out;
  }
  if (cfg.mode !== 'race') return out;
  // rival racers fly real aircraft (no weapons in a race)
  const names = rng(cfg.seed).shuffle(BOT_NAMES.slice()), nb = cl(cfg.bots | 0, 0, 11);
  const pool = JETS.filter(j => j.lvl <= Math.max(6, lv + 6) && !gmFlags(j).heavy);
  for (let i = 0; i < nb; i++) out.push({ id: 100 + i, owner: 1, bot: true, name: names[i % names.length], jet: pick(pool.length ? pool : JETS).id, look: botLook(), team: -1, diff: cfg.diff, persona: pick(PERSONAS), lvl: ri(1, 40) });
  return out;
}
function botLook() { return { paint: R() < .5 ? 'p0' : pick(PAINTS.filter(p => !p.ach && !p.season)).id, engine: 'e0', trail: R() < .6 ? 't0' : pick(TRAILS.filter(t => !t.ach)).id, cockpit: 'c0', fx: 'f0' }; }
// where the player starts: Free Flight and the lesson can start on the runway or the apron, everything else in the air
function startSpawn(c, i) {
  const sps = WORLD.spawns, P = PLAY, st = P.cfg.start;
  if (c.me && st === 'runway') return gmRunwayStart(GW.rw[0]);
  if (c.me && st === 'apron') return gmApronStart(0);
  if (P.modeDef.team && c.team >= 0) {
    // two clusters on opposite sides of the map
    const side = c.team === 0 ? 1 : -1, list = sps.slice().sort((a, b) => side * (b.p.x - a.p.x)), mates = P.crafts.filter(o => o.team === c.team), k = mates.indexOf(c);
    const base = list[0];
    return { p: base.p.clone().add(V1.set((k % 3 - 1) * 60, (k % 2) * 30, Math.floor(k / 3) * 70)), yaw: Math.atan2(base.p.x, base.p.z) };
  }
  return sps[i % sps.length];
}
function matchAudio(P) {
  const w = P.cfg.weather || '';
  if (typeof music === 'function') music(P.mode === 'race' || P.mode === 'course' || P.mode === 'canyon' || P.mode === 'stunt' ? 'race' : P.mode === 'drones' || P.mode === 'combat' || P.mode === 'team' ? 'combat' : 'flight');
  if (typeof ambSet === 'function') ambSet(/storm/.test(w) ? 'storm' : /rain/.test(w) ? 'rain' : /snow|blizzard/.test(w) ? 'snow' : /sand/.test(w) ? 'sand' : (MAPBY[P.map] && MAPBY[P.map].amb) || (WORLD && WORLD.water !== null && WORLD.water !== undefined ? 'sea' : 'wind'), /blizzard|sandstorm|storm/.test(w) ? 1 : .6);
}
/* ---------- the frame ---------- */
function stepMatch(dt) {
  const P = PLAY; if (!P || P.state === 'load') return;
  readInput(dt);
  if (IN.camEdge) camToggle();
  if (P.paused && !P.online) { camStep(0); inputEndFrame(); return; }
  P.t += dt;
  if (P.state === 'count') {
    const before = Math.ceil(P.countT); P.countT -= dt; const now = Math.ceil(P.countT);
    if (now !== before && now > 0) { if (typeof bigMsg === 'function') bigMsg(String(now), P.modeDef.name, .8); if (typeof SFX === 'function') SFX('countdown'); }
    if (P.countT <= 0) { P.state = 'play'; if (typeof bigMsg === 'function') bigMsg('GO!', '', .9); if (typeof SFX === 'function') SFX('go'); }
  } else if (P.state === 'play' && P.timeLeft > 0) {
    P.timeLeft = Math.max(0, P.timeLeft - dt);
    if (P.timeLeft <= 0 && (!P.online || NET.isHost)) endMatch('time');
  }
  for (const c of P.crafts) { c.lockedBy = 0; c.incoming = 0; }
  const me = P.me;
  if (me && me.alive && P.state !== 'end') playerControl(me, dt);
  for (const c of P.crafts) {
    if (c.remote) { if (typeof netInterp === 'function') netInterp(c, dt); continue; }
    if (!c.alive) {
      wreckStep(c, dt);
      if (P.state !== 'end' && (c.respawnT -= dt) <= 0 && (!P.md.canRespawn || P.md.canRespawn(c))) respawnCraft(c);
      continue;
    }
    /* races and the obstacle course: everyone waits on the start line until GO */
    if (P.state === 'count' && P.md.hold) { if (c.prevPos) c.prevPos.copy(c.pos); visualStep(c, 0); continue; }
    if (c.bot && P.state !== 'end') aiStep(c, dt);
    if (P.state === 'end') { c.ctl.fire = false; c.ctl.mslEdge = false; }
    flyCraft(c, dt);
    if (!c.alive) continue;
    c.invT = Math.max(0, c.invT - dt); c.dmgT += dt;
    if (craftCollide(c) && P.state !== 'end') { killCraft(c, null, 'crash'); continue; }
    // out of the area for too long
    if (c.out) { c.oobT = (c.oobT || 0) + dt; if (c.oobT > 8 && P.state === 'play') { killCraft(c, null, 'bounds'); c.oobT = 0; continue; } } else c.oobT = 0;
  }
  for (const c of P.crafts) if (c.alive && !c.remote) { lockStep(c, dt); weaponsStep(c, dt); }
  // remote players' cannons are drawn locally from their 'firing' flag
  for (const c of P.crafts) if (c.remote && c.alive && c.netFire && P.state === 'play') { c.gunT -= dt; while (c.gunT <= 0) { fireBolt(c, true); c.gunT += 1 / Math.max(1, c.spec.gunRate); } }
  stepBolts(dt); stepDarts(dt); shrapnelStep(); stepWrecks(dt);
  if (P.md.step) P.md.step(P, dt);
  if (P.tutorial) tutStep(P, dt);
  for (const c of P.crafts) visualStep(c, dt);
  if (me) playerFeedback(me, dt);
  if (P.online && typeof netStep === 'function') netStep(dt);
  if (P.state === 'play' && (!P.online || NET.isHost) && P.md.over) { const why = P.md.over(P); if (why) endMatch(why); }
  if (P.state === 'end') { P.endT -= dt; if (P.endT <= 0 && !P.shown) showEnd(); }
  P.pops = P.pops.filter(p => P.t - p.at < 2.4);
  camStep(dt);
  if (me && me.alive) { stat('flightSec', dt); stat('distKm', me.spd * dt / 1000); statMax('maxSpeed', Math.round(me.spd * 3.6)); statMax('maxAlt', Math.round(me.pos.y)); }
  inputEndFrame();
}
function playerControl(c, dt) {
  const k = c.ctl, P = PLAY;
  const keysSteer = Math.abs(IN.pitch) > .05 || Math.abs(IN.roll) > .05 || Math.abs(IN.yaw) > .05;
  if (IN.aimMode && (IN.mdx || IN.mdy)) {
    // mouse aim: the mouse moves an aim point; the aircraft chases it. Keys still fly it directly.
    const s = .0021 * S.set.mouseSens * (G.cam.fov / 70), inv = S.set.invertMouse ? -1 : 1;
    QQ.setFromAxisAngle(V1.set(0, 1, 0), -IN.mdx * s); c.aim.applyQuaternion(QQ);
    V2.crossVectors(c.aim, V1.set(0, 1, 0)).normalize(); QQ.setFromAxisAngle(V2, -IN.mdy * s * inv); V3.copy(c.aim).applyQuaternion(QQ);
    if (Math.abs(V3.y) < .985) c.aim.copy(V3); c.aim.normalize();
  }
  if (c.ground || c.hoverOn) {
    // on the wheels or in the hover: the stick works directly; the mouse turns toward its aim point
    k.pitch = IN.pitch; k.roll = IN.roll; k.yaw = IN.yaw;
    if (IN.aimMode && !keysSteer) {
      const a1 = Math.atan2(c.aim.x, c.aim.z), a0 = Math.atan2(c.fwd.x, c.fwd.z); let d = a1 - a0; while (d > PI) d -= TAU; while (d < -PI) d += TAU;
      k.yaw = cl(-d * 3, -1, 1); if (c.ground) k.pitch = cl((c.aim.y - .06) * 6, 0, 1);
    } else if (IN.aimMode) c.aim.lerp(c.fwd, 1 - Math.exp(-6 * dt)).normalize();
  } else if (IN.aimMode) {
    if (keysSteer) { k.pitch = IN.pitch; k.roll = IN.roll; k.yaw = IN.yaw; c.aim.lerp(c.fwd, 1 - Math.exp(-6 * dt)).normalize(); }
    else aimSteer(c, c.aim, k, 1);
  } else {
    k.pitch = IN.pitch; k.roll = IN.roll; k.yaw = IN.yaw; c.aim.copy(c.fwd);
    // auto-level: with the stick centred the wings ease back to level
    if (S.set.autoLevel && Math.abs(IN.roll) < .05 && !TOUCH_IN.active || S.set.autoLevel && TOUCH_IN.active && Math.abs(TOUCH_IN.sx) < .08) {
      QQ2.copy(c.q).invert(); V4.set(0, 1, 0).applyQuaternion(QQ2); const bank = Math.atan2(-V4.x, V4.y);
      if ((Math.abs(IN.pitch) < .3 || V4.y < 0) && !(P.mode === 'stunt' && Math.abs(bank) > 1.2)) k.roll = cl(-bank * 1.1, -.6, .6);
    }
  }
  // throttle: keys/pad/wheel nudge it, the touch slider sets it
  if (TOUCH_IN.active && TOUCH_IN.thr >= 0) k.thr = TOUCH_IN.thr;
  else k.thr = cl(k.thr + IN.thrIn * .55 * dt + (IN.thrWheel || 0), 0, 1);
  k.fire = IN.fire; k.boost = IN.boost; k.brake = IN.brake; if (IN.mslEdge) k.mslEdge = true;
  if (IN.gearEdge) k.gearEdge = true; if (IN.hoverEdge) k.hoverEdge = true;
  if (P.state === 'count') { k.fire = false; k.mslEdge = false; }
}
// warnings, callouts, alarms, engine sound and the aircraft's own effects
function playerFeedback(c, dt) {
  const P = PLAY, sp = c.spec;
  let w = '';
  if (c.alive && !c.ground) {
    const agl = c.agl ?? 999, landing = c.gearDown && c.spd < sp.vrot * 2 && gmNearLanding(c);
    const descend = c.vel.y < -25 && agl < -c.vel.y * 4.5;
    if (c.incoming > 0) w = 'missile';
    else if (landing && c.vel.y < -sp.sinkHard * 1.5 && agl < 120) w = 'sink';
    else if (!landing && !c.hoverOn && (descend || agl < 45)) w = c.gear < .5 && c.spd < sp.vrot * 1.6 && agl < 90 ? 'gear' : 'ground';
    else if (c.lockedBy > 0) w = 'lock'; else if (c.stallT > .3 && !c.hoverOn) w = 'stall'; else if (P.modeDef.armed && c.hp < sp.hp * .3) w = 'damage';
  }
  if (w !== c.warn) {
    const old = c.warn; c.warn = w;
    if (typeof alarm === 'function') { if (typeof alarmStop === 'function') alarmStop(); if (w) alarm(w); }
    if (w && w !== old && G.t - (c.annT || -9) > 3) { c.annT = G.t; if (typeof callout === 'function') callout(w); else if (typeof announce === 'function') announce({ missile: 'Missile. Missile.', ground: 'Pull up.', lock: 'Radar lock.', stall: 'Stall.', damage: 'Damage critical.', sink: 'Sink rate.', gear: 'Too low. Gear.' }[w]); }
  }
  if (typeof engineSet === 'function') engineSet({ thr: c.thr, boost: c.boosting, spd: c.spd, cockpit: CAM.mode === 'cockpit', alt: c.pos.y, g: Math.abs(c.pr) / sp.pitch, on: c.alive, kind: sp.eng, hover: c.hover || 0, ground: !!c.ground });
  if (typeof musicIntensity === 'function') { let n = 0; for (const o of P.crafts) if (o.alive && isFoe(c, o) && o.pos.distanceToSquared(c.pos) < 1e6) n++; musicIntensity(cl(n / 3 + (c.incoming ? .4 : 0), 0, 1)); }
  // radio-altitude callouts on the way down to a runway, pad or rescue site
  if (typeof callAlt === 'function' && c.alive && !c.ground && c.gearDown && (c.agl ?? 999) < 400 && gmNearLanding(c)) callAlt(c.agl); else if (typeof callAlt === 'function' && (c.agl ?? 0) > 300) callAlt(c.agl ?? 999);
  P.dmgFlash = Math.max(0, P.dmgFlash - dt * 1.2);
  if (c.boosting && !c.wasBoost && typeof SFX === 'function') { SFX('boost'); shake(.25); }
  if (!c.boosting && c.wasBoost && typeof SFX === 'function') SFX('boostEnd');
  c.wasBoost = c.boosting;
  // low passes: under 30 m at speed
  if (c.alive && !c.ground && (c.agl ?? 999) < 30 && c.spd > 60) { c.lowT = (c.lowT || 0) + dt; if (c.lowT > 2) { c.lowT = -20; stat('lowPasses', 1); } }
  if (c.alive && c.ground && !c.hoverOn) c.lastSafe = c.spd < 2 ? { p: c.pos.clone(), yaw: EU.setFromQuaternion(c.q, 'YXZ').y, ground: true } : c.lastSafe;
}
function visualStep(c, dt) {
  if (!c.obj) return;
  const fp = c.me && CAM.mode === 'cockpit', sp = c.spec;
  if (c.alive) {
    const bank = cl(-c.rr / Math.max(1, sp.roll), -1, 1), vec = sp.tv ? cl(c.pr / Math.max(.1, sp.pitch), -1, 1) : 0;
    if (c.obj.userData.setFx) c.obj.userData.setFx({ thr: c.thr, boost: c.boosting, t: G.t, bank, dmg: 1 - c.hp / sp.hp, inv: c.invT > 0, spd: Math.max(3.01, c.spd), pitch: c.pr / sp.pitch,
      g: c.gl || 1, ground: !!c.ground, vec, gear: c.remote ? (c.netGear ?? 0) : c.bot ? 0 : c.gear, hover: c.remote ? (c.netHover ?? 0) : c.hover || 0, brake: c.brakeK || 0, flaps: c.flaps || 0 });
    // wingtip trails: the plain vapour one only shows in hard pulls (real wingtip vortices); bought trails show when fast too
    const on = !c.ground && (c.look.trail === 't0' ? Math.abs(c.pr) > sp.pitch * .5 && c.spd > sp.vmin + 40 : c.spd > sp.vmax * .8 || c.boosting || Math.abs(c.pr) > sp.pitch * .55 || c.spd > sp.vmin + 35);
    if (c.trails && typeof trailPush === 'function') for (const t of c.trails) { V1.copy(t.local).applyQuaternion(c.q).add(c.pos); trailPush(t.h, V1, on); }
  } else if (c.trails && typeof trailPush === 'function') for (const t of c.trails) trailPush(t.h, c.pos, false);
  // distant aircraft: only the far LOD is ever loaded for bots; hide when very far for speed
  if (!c.me) c.obj.visible = (c.alive || c.wreckT > 0) && c.pos.distanceToSquared(G.cam.position) < G.q.draw * G.q.draw;
  void fp;
}
/* ---------- the end of a match ---------- */
function endMatch(why) {
  const P = PLAY; if (!P || P.state === 'end') return;
  P.state = 'end'; P.endWhy = why; P.endT = 2.6;
  if (P.md.finish) P.md.finish(P);
  const rows = scoreRows(P); P.rows = rows;
  const mine = rows.find(r => r.c === P.me), place = rows.indexOf(mine) + 1;
  let won = P.md.won ? !!P.md.won(P) : P.modeDef.team ? P.teams[P.me.team] > P.teams[1 - P.me.team] : place === 1;
  P.won = won; P.place = place;
  if (typeof bigMsg === 'function') bigMsg(P.md.endTitle ? P.md.endTitle(P) : won ? 'WELL FLOWN' : 'MATCH OVER', P.endText || '', 2.4);
  if (typeof SFX === 'function') SFX(won ? 'win' : 'lose');
  if (typeof music === 'function') music(won ? 'victory' : 'defeat');
  if (typeof alarmStop === 'function') alarmStop();
  if (P.online && NET.isHost && typeof netEnd === 'function') netEnd(P);
  releaseAim();
}
function scoreRows(P) {
  const rows = P.crafts.filter(c => !c.drone || P.online).map(c => ({ c, id: c.id, name: c.name, team: c.team, bot: c.bot, me: c.me, jet: c.jet.name, kills: c.kills, deaths: c.deaths, assists: c.assists, score: Math.round(c.score), lvl: c.lvl, title: c.title, extra: P.md.extra ? P.md.extra(c) : '' }));
  if (P.md.order) rows.sort(P.md.order); else rows.sort((a, b) => b.score - a.score || b.kills - a.kills || a.deaths - b.deaths);
  return rows;
}
function showEnd() {
  const P = PLAY; P.shown = true;
  const me = P.me, rows = P.rows;
  const res = Object.assign({ mode: P.mode, map: P.map, diff: P.cfg.diff, online: P.online, won: P.won, place: P.place, of: rows.length, kills: me.kills, deaths: me.deaths, assists: me.assists, score: Math.round(me.score),
    darts: P.stats.darts, dartHits: P.stats.dartHits, shots: P.stats.shots, hits: P.stats.hits, destroyed: P.stats.destroyed, wave: P.wave || 0, laps: me.lap, bestLap: P.bestLap || 0, time: P.t, rings: P.stats.rings, zones: 0,
    flightSec: me.flightT, courseTime: P.course ? P.course.time : 0, medal: P.medal || (P.course ? P.course.medal : ''), teams: P.modeDef.team ? P.teams.slice() : null, myTeam: me.team, endText: P.endText || '', weather: P.cfg.weather, variant: P.cfg.variant || '',
    jet: me.jet.id, jetName: me.jet.name,
    board: rows.map(r => ({ name: r.name, team: r.team, me: r.me, bot: r.bot, jet: r.jet, kills: r.kills, deaths: r.deaths, assists: r.assists, score: r.score, extra: r.extra, lvl: r.lvl, title: r.title })), tutorial: P.tutorial }, P.resX || {});
  let rewards = null;
  if (typeof metaMatchEnd === 'function' && P.mode !== 'tutorial') rewards = metaMatchEnd(res);
  save();
  if (typeof showResults === 'function') showResults(res, rewards);
}
function endCleanup() {
  const P = PLAY; if (!P) return;
  for (const c of P.crafts) { if (c.obj) { G.scene.remove(c.obj); if (typeof disposeJet === 'function') disposeJet(c.obj); } for (const t of c.trails || []) if (typeof trailKill === 'function') trailKill(t.h); }
  for (const o of P.objs || []) { G.scene.remove(o); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }
  combatClear(); camDispose();
  GW.decks = []; GW.rw = []; GW.pads = []; GW.hangars = []; GW.rescues = [];
  if (typeof alarmStop === 'function') alarmStop();
  if (typeof engineSet === 'function') engineSet({ on: false, thr: 0, spd: 0 });
  if (typeof ambSet === 'function') ambSet('none', 0);
  if (typeof hudShow === 'function') hudShow(false);
  if (typeof tutHide === 'function') tutHide();
  PLAY = null;
}
function quitMatch(toScreen) {
  const wasOnline = PLAY && PLAY.online;
  endCleanup(); releaseAim();
  if (typeof music === 'function') music('menu');
  if (wasOnline && typeof netAfterMatch === 'function') netAfterMatch();
  if (typeof go === 'function') go(toScreen || (wasOnline && NET.status !== 'off' ? 'lobby' : 'home'));
}
function pauseMatch(on) {
  const P = PLAY; if (!P || P.state === 'end' || P.state === 'load') return;
  P.paused = !!on;
  if (on) releaseAim(); else requestAim();
  if (typeof engineSet === 'function' && on && !P.online) engineSet({ on: false, thr: 0, spd: 0 });
  if (typeof alarmStop === 'function' && on) alarmStop();
  if (typeof uiPause === 'function') uiPause(P.paused);
}
function rematch() {
  if (!PLAY) return;
  if (PLAY.online) { if (typeof netRematch === 'function') netRematch(); return; }
  const cfg = Object.assign({}, PLAY.cfg, { seed: ri(1, 1e6) }); delete cfg.roster;
  startMatch(cfg);
}
// a score popup for the HUD (stunts, rescues, landings)
function gmPop(P, t, pts, x) { P.pops.push({ t, pts: Math.round(pts || 0), x: x || '', at: P.t }); if (P.pops.length > 5) P.pops.shift(); }
/* ---------- gates (races, the obstacle course, stunts and the lesson) ---------- */
function gateDir(g) { return new THREE.Vector3(-Math.sin(g.yaw) * Math.cos(g.pitch || 0), Math.sin(g.pitch || 0), -Math.cos(g.yaw) * Math.cos(g.pitch || 0)); }
/* lift gate pairs whose straight run would cut through hills (procedural courses on steep maps) */
function liftGates(list, loop) {
  const out = list.map(g => Object.assign({}, g, { p: g.p.clone() })), q = new THREE.Vector3(), n = out.length;
  /* each ring must clear the ground across its whole footprint (gates on steep slopes) */
  for (const g of out) {
    let need = 0;
    for (let a = 0; a < TAU; a += .4) for (const k of [.5, 1.1]) need = Math.max(need, groundY(g.p.x + Math.cos(a) * g.r * k, g.p.z + Math.sin(a) * g.r * k) + 18 - g.p.y);
    if (need > 0) g.p.y += need;
  }
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 0; i < (loop ? n : n - 1); i++) {
      const a = out[i], b = out[(i + 1) % n], L = a.p.distanceTo(b.p); let need = 0;
      for (let s = 30; s <= L - 30; s += 12) { q.copy(a.p).lerp(b.p, s / L); need = Math.max(need, groundY(q.x, q.z) + 28 - q.y); }
      if (need > 0) { a.p.y += need; b.p.y += need; moved = true; }
    }
    if (!moved) break;
  }
  return out;
}
function makeGates(P, list, loop) {
  P.objs = P.objs || []; list = liftGates(list, loop);
  const geo = new THREE.TorusGeometry(1, .055, 8, 40);
  P.gates = list.map((g, i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: GATE_COL.after, transparent: true, opacity: .9 }));
    // each gate faces along the course: from the gate before it toward the gate after it
    const L = list.length, a = list[loop ? (i - 1 + L) % L : Math.max(0, i - 1)].p, b = list[loop ? (i + 1) % L : Math.min(L - 1, i + 1)].p;
    const n = a === b ? gateDir(g) : V4.copy(b).sub(a).normalize().clone(); m.position.copy(g.p); m.scale.setScalar(g.r); m.lookAt(V1.copy(g.p).add(n));
    const glow = new THREE.Mesh(new THREE.CircleGeometry(.96, 32), new THREE.MeshBasicMaterial({ color: GATE_COL.after, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false }));
    m.add(glow); G.scene.add(m); P.objs.push(m);
    return { p: g.p.clone(), n, r: g.r, m, glow, i };
  });
  P.gateLoop = loop;
}
// true when the craft crossed gate g between its last and current position, inside the ring
function gatePass(c, g, tol = 1.3) {
  const prev = c.prevPos || (c.prevPos = c.pos.clone());
  const a = V1.copy(prev).sub(g.p).dot(g.n), b = V2.copy(c.pos).sub(g.p).dot(g.n);
  if (a * b > 0 && Math.abs(b) > 1) return false;
  const u = Math.abs(a - b) > 1e-6 ? a / (a - b) : 0; V3.copy(prev).lerp(c.pos, cl(u, 0, 1));
  return V3.distanceTo(g.p) < g.r * tol;
}
/* a level start point behind a gate, clear of terrain and scenery, facing the gate */
function gateStart(g, back) {
  const h = V4.set(g.n.x, 0, g.n.z); if (h.lengthSq() < 1e-4) h.set(0, 0, -1); h.normalize(); const hb = h.clone();
  /* how far along the straight run to the gate stays clear (1 = all the way) */
  const clearTo = p => { const L = p.distanceTo(g.p), q = V3; for (let s = 0; s <= L - 40; s += 10) { q.copy(p).lerp(g.p, s / L); if (typeof worldCollide === 'function' ? worldCollide(q, 12) : q.y < groundY(q.x, q.z) + 12) return s / L; } return 1; };
  let p = null, best = -1;
  /* try along the gate's own line first, then level runs at rising heights and shorter distances */
  const dirs = [g.n.clone().multiplyScalar(-1), hb.clone().multiplyScalar(-1)];
  search: for (const b of [back, back * .75, back * .5, 140]) for (const dy of [0, 50, 110, 180, 260, 360]) for (const d of dirs) {
    const c = g.p.clone().addScaledVector(d, b); c.y = Math.max(c.y + dy, groundY(c.x, c.z) + 40);
    const k = clearTo(c); if (k > best) { best = k; p = c; } if (k >= 1) break search;
  }
  return { p, yaw: Math.atan2(-(g.p.x - p.x), -(g.p.z - p.z)) };
}
/* races and the course: a crash puts you back at the last gate you flew through, facing the next one */
function gateRespawn(c) {
  const P = PLAY; if (!P.gates.length) return null;
  const i = c.gate | 0;
  if (i <= 0 && !P.gateLoop) return P.courseStart ? { p: P.courseStart.p.clone(), yaw: P.courseStart.yaw } : gateStart(P.gates[0], 380);
  const prev = P.gates[(i - 1 + P.gates.length) % P.gates.length], next = P.gates[Math.min(i, P.gates.length - 1)];
  if (i <= 0 && c.lap === 0) return gateStart(P.gates[0], 300);
  const p = prev.p.clone(); p.y = Math.max(p.y, groundY(p.x, p.z) + 40);
  return { p, yaw: Math.atan2(-(next.p.x - p.x), -(next.p.z - p.z)) };
}
function gatesPaint(P, next) {
  P.gates.forEach((g, i) => {
    const st = i === next ? 'next' : i === (next + 1) % P.gates.length && (P.gateLoop || i > next) ? 'after' : i < next && !P.gateLoop ? 'done' : 'after';
    g.m.material.color.set(GATE_COL[st]); g.glow.material.color.set(GATE_COL[st]);
    g.m.material.opacity = st === 'done' ? .25 : st === 'next' ? 1 : .6; g.glow.material.opacity = st === 'next' ? .1 : .03;
    g.m.visible = st !== 'done';
  });
}

/* ---------- the modes ---------- */
const MD = {};
const gmDiffK = P => ({ easy: 0, normal: 1, hard: 2, expert: 3 }[P.cfg.diff] ?? 1);
// a point on the final approach to a runway: dist metres before the aim point, on a 3 degree glide path, gear down, approach speed
function gmApproach(rw, dist, c) {
  gmRwFrame(rw); const sp = c.spec, p = rw._aim.clone().addScaledVector(rw._d, -dist);
  p.y = rw._aim.y + Math.tan(3 * DEG) * dist + c.gearY + 4;
  for (let s = 0; s <= dist; s += 200) { const q = V1.copy(rw._aim).addScaledVector(rw._d, -s); p.y = Math.max(p.y, gmSurf(q.x, q.z) + 60 + c.gearY); }
  const v = gmVapp(c);
  return { p, yaw: rw.yaw, gear: true, spd: v, thr: gmThrFor(c, v) };
}
const gmVapp = c => c.spec.vmin * .88 * 1.32;
function gmThrFor(c, v) { const sp = c.spec, lo = sp.vmin * .88 * .9, hi = sp.vmax * (1 - .14); return cl((v - lo) / Math.max(1, hi - lo), 0, 1); }

/* Free Flight: start on the runway, at the hangar or in the air; land anywhere flat */
MD.free = {
  setup(P) {
    P.timeLeft = 0; P.endText = 'Free flight';
    const st = P.cfg.start;
    if (typeof bigMsg === 'function') bigMsg('FREE FLIGHT', st === 'runway' || st === 'apron' ? 'Throttle up, pull back at rotation speed. Pause to leave.' : 'Explore, practise, land anywhere flat. Pause to leave.', 3);
  },
  step(P, dt) { stat('freeSec', dt); P.obj = null; },
  spawnFor(c) { const st = PLAY.cfg.start; return c.me && st === 'runway' ? gmRunwayStart(GW.rw[0]) : c.me && st === 'apron' ? gmApronStart(0) : pickSpawn(c); },
  won: () => true, endTitle: () => 'FLIGHT COMPLETE',
  radioStart: ['Tower: you are cleared for the area. Enjoy the flight.', 'Tower: winds calm, sky is yours.'],
};

/* ---------- Drone Challenge: fictional unmanned targets; waves (3 lives) or a time attack ---------- */
const GM_DRONE = {
  d0: { n: 'Target drone', hp: 30, vk: .55, pts: 100, persona: 5 },
  d1: { n: 'Jet drone', hp: 60, vk: .9, pts: 200, persona: 1, gun: true },
  d2: { n: 'Heavy drone', hp: 170, vk: .7, pts: 400, persona: 3, msl: true },
};
// the drone model: DRONES (15-jets) when present, else a stand-in from the hangar
function gmDroneJet(kind) {
  if (typeof DRONES !== 'undefined' && JETBY[kind]) return kind;
  const by = f => (JETS.find(f) || JETS[0]).id;
  return kind === 'd0' ? JETS[0].id : kind === 'd1' ? by(j => j.st && j.st.spd >= 8) : by(j => j.look && j.look.wing === 'stealth');
}
function gmDroneSpec(c, kind) {
  const D = GM_DRONE[kind] || GM_DRONE.d1; c.drone = true; c.dk = GM_DRONE[kind] ? kind : 'd1';
  const sp = c.spec; sp.hp = D.hp; c.hp = D.hp; sp.vmax *= D.vk; sp.boostCap *= .5; c.boost = sp.boostCap; c.lands = false; c.bot = true;
  c.armed = !!(D.gun || D.msl); c.passive = !c.armed;
  sp.gunRate = D.gun ? sp.gunRate * .7 : 0; sp.gunDmg *= .55; sp.darts = D.msl ? 2 : 0; c.darts = sp.darts; sp.dartDmg *= .6; sp.dartReload *= 1.6;
}
function gmSpawnDrone(P, kind, i) {
  const me = P.me, D = GM_DRONE[kind], id = 5000 + (P.droneN = (P.droneN || 0) + 1);
  const c = newCraft({ id, owner: P.online ? NET.id : 1, name: D.n + ' ' + String.fromCharCode(65 + (P.droneN - 1) % 26), jet: gmDroneJet(kind), look: { paint: kind === 'd0' ? 'p5' : 'p4', engine: 'e0', trail: 't0', cockpit: 'c0', fx: 'f0' }, bot: true, drone: true, team: -1,
    diff: ['easy', 'easy', 'normal', 'hard', 'expert'][Math.min(4, (P.wave || 1) - 1 + (gmDiffK(P) > 1 ? 1 : 0))], persona: PERSONAS[D.persona], lvl: P.wave || 1 });
  gmDroneSpec(c, kind); c.lands = false;
  craftModel(c, 2); P.crafts.push(c);
  const a = R() * TAU, d = rr(1600, 2800), base = me && me.alive ? me.pos : V2.set(0, 600, 0);
  const p = new THREE.Vector3(base.x + Math.cos(a) * d, 0, base.z + Math.sin(a) * d);
  const lim = WORLD.size * .8, r = Math.hypot(p.x, p.z); if (r > lim) p.multiplyScalar(lim / r);
  p.y = Math.max(base.y + rr(-80, 220), groundY(p.x, p.z) + 260);
  placeCraft(c, { p, yaw: Math.atan2(-(base.x - p.x), -(base.z - p.z)) + rr(-.8, .8) }); c.invT = 1; c.home = p.clone();
  return c;
}
function gmClearWrecks(P) {
  P.crafts = P.crafts.filter(c => { if (c.drone && !c.alive && c.wreckT <= 0) { if (c.obj) { G.scene.remove(c.obj); if (typeof disposeJet === 'function') disposeJet(c.obj); } for (const t of c.trails || []) if (typeof trailKill === 'function') trailKill(t.h); for (const t of c.fxCt || []) if (t && typeof trailKill === 'function') trailKill(t); return false; } return true; });
}
MD.drones = {
  count: true,
  setup(P) {
    const tm = P.cfg.variant === 'time';
    P.wave = 0; P.cleared = 0; P.waveT = 1; P.killScore = 0; P.respawnDelay = 3; P.lives = 3;
    if (tm) { P.timeLeft = P.cfg.timeLimit || 180; P.endText = 'Time attack'; }
    P.medals = tm ? { gold: 7000, silver: 4500, bronze: 2500 } : null;
    if (typeof bigMsg === 'function') bigMsg('DRONE CHALLENGE', (IS_TOUCH || S.set.control === 'touch' ? 'FIRE for the cannon · hold a drone near the nose, then MSL' : 'Space: cannon · keep a drone near the nose to lock, then X: missile'), 3.4);
  },
  step(P, dt) {
    const tm = P.cfg.variant === 'time', me = P.me;
    gmClearWrecks(P);
    const alive = P.crafts.filter(c => c.drone && c.alive).length;
    if (P.state === 'play') {
      if (tm) {
        const want = 3 + gmDiffK(P); P.wave = 1 + Math.floor(P.t / 45);
        if (alive < want) { P.dropT = (P.dropT || 0) - dt; if (P.dropT <= 0) { P.dropT = 1.2; const r = R(); gmSpawnDrone(P, r < .55 ? 'd0' : r < .88 ? 'd1' : 'd2'); } }
      } else {
        if (!alive && P.waveT <= 0) {
          P.waveT = 4.5;
          if (P.wave > 0) {
            P.cleared = P.wave; stat('waves', 1); statMax('bestWave', P.wave);
            if (me) { me.hp = Math.min(me.spec.hp, me.hp + me.spec.hp * .5); me.darts = me.spec.darts; me.score += 250 * P.wave; gmPop(P, 'WAVE ' + P.wave + ' CLEARED', 250 * P.wave); }
            if (typeof SFX === 'function') SFX('wave');
          }
        }
        if (P.waveT > 0) { P.waveT -= dt; if (P.waveT <= 0) gmDroneWave(P); }
      }
    }
    const n = P.crafts.filter(c => c.drone && c.alive).length;
    P.obj = tm ? { t: 'TIME ATTACK', s: n + ' drone' + (n === 1 ? '' : 's') + ' up · score ' + fmt(me ? me.score : 0) } : { t: 'WAVE ' + Math.max(1, P.wave), s: n ? n + ' drone' + (n === 1 ? '' : 's') + ' left · lives ' + Math.max(0, P.lives) : P.wave ? 'Next wave inbound' : 'Drones inbound' };
    P.target = null;
  },
  botGoal(c, out) {
    if (!c.passive) return null;
    // target drones fly a lazy weave around where they appeared
    const h = c.home || c.pos, t = G.t * .12 + c.id;
    out.set(h.x + Math.cos(t) * 900 - c.pos.x, h.y + Math.sin(t * 2.3) * 120 - c.pos.y, h.z + Math.sin(t) * 900 - c.pos.z).normalize();
    brainOf(c).goalThr = .7; return out;
  },
  onKill(v, by) {
    const P = PLAY;
    if (v.drone) { v.gone = true; if (by && by.me) { const D = GM_DRONE[v.dk] || GM_DRONE.d1, pts = D.pts * (1 + gmDiffK(P) * .25); by.score += pts; gmPop(P, D.n.toUpperCase() + ' DOWN', pts); } }
    else if (v.me && P.cfg.variant !== 'time') { P.lives = 3 - v.deaths; if (P.lives > 0 && typeof bigMsg === 'function') setTimeout(() => PLAY === P && bigMsg('ONE LIFE LOST', P.lives + ' left', 1.4), 1500); }
  },
  canRespawn(c) { if (c.drone) return false; return PLAY.cfg.variant === 'time' || PLAY.lives > 0; },
  over(P) { if (P.cfg.variant !== 'time' && P.me && !P.me.alive && P.lives <= 0 && P.me.respawnT <= 0) return 'dead'; return ''; },
  finish(P) {
    const s = P.me ? P.me.score : 0;
    if (P.medals) P.medal = s >= P.medals.gold ? 'gold' : s >= P.medals.silver ? 'silver' : s >= P.medals.bronze ? 'bronze' : '';
    P.endText = P.cfg.variant === 'time' ? 'Score ' + fmt(s) + (P.medal ? ' · ' + P.medal.toUpperCase() + ' medal' : '') : 'Cleared ' + P.cleared + ' wave' + (P.cleared === 1 ? '' : 's') + ' · score ' + fmt(s);
    P.resX = { wave: P.cfg.variant === 'time' ? 0 : P.cleared, medal: P.medal || '' };
  },
  won: P => P.cfg.variant === 'time' ? !!P.medal : P.cleared >= 5,
  endTitle: P => P.cfg.variant === 'time' ? (P.medal ? P.medal.toUpperCase() + ' MEDAL' : 'TIME UP') : P.cleared + ' WAVE' + (P.cleared === 1 ? '' : 'S') + ' CLEARED',
  spawnFor: c => pickSpawn(c),
  extra: c => c.me && PLAY.cfg.variant !== 'time' ? Math.max(0, PLAY.lives) + ' lives' : '',
  radioWho: 'Range control', radioStart: ['Range control: drones are live. Clear the sky.', 'Range is hot. Targets inbound.'],
};
function gmDroneWave(P) {
  P.wave++; const w = P.wave, k = gmDiffK(P);
  const n0 = Math.min(6, 2 + w), n1 = Math.min(5, Math.floor((w + k) / 2)), n2 = w >= 3 ? Math.min(3, Math.floor((w - 1 + k) / 3)) : 0;
  for (let i = 0; i < n0; i++) gmSpawnDrone(P, 'd0'); for (let i = 0; i < n1; i++) gmSpawnDrone(P, 'd1'); for (let i = 0; i < n2; i++) gmSpawnDrone(P, 'd2');
  if (typeof bigMsg === 'function') bigMsg('WAVE ' + w, (n0 + n1 + n2) + ' drones inbound', 2);
  if (typeof SFX === 'function') SFX('wave');
}

/* ---------- Dogfight and Team Battle: computer pilots offline, players (plus computer pilots in empty seats) online ---------- */
MD.combat = {
  count: true,
  setup(P) { P.endText = P.cfg.scoreLimit ? 'First to ' + P.cfg.scoreLimit : ''; },
  over(P) { const top = P.crafts.reduce((a, c) => Math.max(a, c.kills), 0); return P.cfg.scoreLimit && top >= P.cfg.scoreLimit ? 'score' : ''; },
  step(P) { P.obj = null; },
  spawnFor: c => pickSpawn(c),
  endTitle: P => P.won ? 'WINNER' : uiOrdUp(P.place) + ' PLACE',
};
MD.team = {
  count: true,
  setup(P) { P.endText = P.cfg.scoreLimit ? 'First team to ' + P.cfg.scoreLimit : 'Most takedowns wins'; },
  over(P) { return P.cfg.scoreLimit && (P.teams[0] >= P.cfg.scoreLimit || P.teams[1] >= P.cfg.scoreLimit) ? 'score' : ''; },
  order: (a, b) => a.team - b.team || b.score - a.score,
  spawnFor: c => pickSpawn(c),
  endTitle: P => P.won ? 'YOUR TEAM WINS' : 'MATCH OVER',
};
const uiOrdUp = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');

/* ---------- Racing ---------- */
MD.race = {
  count: true, hold: true,
  setup(P) {
    makeGates(P, WORLD.raceGates, true);
    P.respawnDelay = 1.5; P.laps = P.cfg.laps || 3; P.endText = P.laps + ' laps';
    // everyone lines up behind the first gate, facing it
    const g0 = P.gates[0], st = gateStart(g0, 300), yaw = st.yaw;
    const fwd = V1.set(-Math.sin(yaw), 0, -Math.cos(yaw)).clone(), side = V2.crossVectors(fwd, V3.set(0, 1, 0)).normalize().clone();
    P.crafts.forEach((c, i) => { const row = Math.floor(i / 4), col = i % 4 - 1.5; placeCraft(c, { p: st.p.clone().addScaledVector(fwd, -row * 70).addScaledVector(side, col * 45).add(V4.set(0, (i % 2) * 12, 0)), yaw }); c.placed = true; c.gate = 0; c.lap = 0; c.lapT = 0; c.prevPos = c.pos.clone(); });
    gatesPaint(P, 0);
  },
  step(P, dt) {
    for (const c of P.crafts) {
      if (c.finished || !c.alive) { c.prevPos = c.alive ? c.pos.clone() : c.prevPos; continue; }
      c.lapT = (c.lapT || 0) + (P.state === 'play' ? dt : 0);
      const g = P.gates[c.gate];
      if (P.state === 'play' && !c.remote) { c.gateT = (c.gateT || 0) + dt; if (gatePass(c, g, c.bot ? 1.9 : 1.3) || c.bot && c.gateT > 22) { c.gateT = 0; raceGate(P, c); } }
      if (c.prevPos) c.prevPos.copy(c.pos); else c.prevPos = c.pos.clone();
      c.raceDist = c.lap * 1000 + c.gate * 10 - Math.min(9.9, c.pos.distanceTo(P.gates[c.gate].p) / 400);
    }
    if (P.me) gatesPaint(P, P.me.gate);
    P.obj = null;
  },
  botGoal(c, out) {
    const P = PLAY; if (c.finished) return null;
    const g = P.gates[c.gate], d = c.pos.distanceTo(g.p);
    // aim through the middle of the gate and, when close, start turning toward the next one
    out.copy(g.p).addScaledVector(g.n, -Math.min(160, d * .3)); if (d < 120) out.copy(g.p).addScaledVector(g.n, 60);
    out.sub(c.pos).normalize();
    // brake for sharp turns into a gate, boost on the straights
    const off = out.angleTo(c.fwd), B = brainOf(c);
    B.goalThr = d < 700 && off > .45 ? .25 : off > .25 ? .7 : 1; B.goalBoost = off < .12 && d > 350;
    return out;
  },
  canRespawn(c) { return true; },
  spawnFor: gateRespawn,
  extra: c => c.finished ? fmtTime(c.finishT) : 'Lap ' + Math.min(PLAY.laps, c.lap + 1),
  order: (a, b) => (b.c.finished - a.c.finished) || (a.c.finished ? a.c.finishT - b.c.finishT : b.c.raceDist - a.c.raceDist),
  over(P) { const humans = P.crafts.filter(c => !c.bot || c.me); if (humans.length && humans.every(c => c.finished)) return 'finish'; const done = P.crafts.filter(c => c.finished).length; if (done && P.t - P.firstFinish > 45) return 'time'; return ''; },
  endTitle: P => P.place === 1 ? 'RACE WON' : uiOrdUp(P.place) + ' PLACE',
  radioWho: 'Race control', radioStart: ['Race control: gates are hot. Good luck.', 'Race control: three laps, keep it clean.'],
};
function raceGate(P, c) {
  c.boost = Math.min(c.spec.boostCap, c.boost + c.spec.boostCap * .3);
  if (c.me) { stat('rings', 1); P.stats.rings++; if (typeof SFX === 'function') SFX('gate'); }
  c.gate++;
  if (c.gate >= P.gates.length) {
    c.gate = 0; c.lap++;
    if (c.me) { const lt = c.lapT; P.bestLap = P.bestLap ? Math.min(P.bestLap, lt) : lt; if (typeof rec === 'function' && rec('lap-' + P.map, Math.round(lt * 100) / 100, true) && typeof toast === 'function') toast('New best lap!', fmtTime(lt) + ' on ' + MAPBY[P.map].name); }
    c.lapT = 0;
    if (c.lap >= P.laps) {
      c.finished = true; c.finishT = P.t; if (!P.firstFinish) P.firstFinish = P.t;
      const pos = P.crafts.filter(o => o.finished).length;
      if (c.me) { if (typeof bigMsg === 'function') bigMsg(pos === 1 ? '1ST PLACE!' : uiOrdUp(pos) + ' PLACE', 'Time ' + fmtTime(P.t), 2); }
    } else if (c.me && typeof bigMsg === 'function') bigMsg(c.lap === P.laps - 1 ? 'FINAL LAP' : 'LAP ' + (c.lap + 1), '', 1.2);
  }
}

/* ---------- Obstacle Course ---------- */
MD.course = {
  count: true, hold: true,
  setup(P) {
    makeGates(P, WORLD.courseGates, false);
    const g0 = P.gates[0], st = gateStart(g0, 380);
    placeCraft(P.me, st); P.me.placed = true; P.me.gate = 0; P.me.prevPos = P.me.pos.clone(); P.courseStart = st;
    let len = 380; for (let i = 1; i < P.gates.length; i++) len += P.gates[i].p.distanceTo(P.gates[i - 1].p);
    const par = len / 175;
    P.course = { time: 0, pen: 0, done: false, par, medals: { gold: par * 1.05, silver: par * 1.3, bronze: par * 1.6 }, medal: '' };
    P.respawnDelay = 1.5; P.endText = P.gates.length + ' gates';
    gatesPaint(P, 0);
  },
  step(P, dt) {
    const c = P.me, C = P.course; P.obj = null; if (C.done) return;
    if (P.state === 'play') C.time += dt;
    if (!c.alive) return;
    const g = P.gates[c.gate];
    if (gatePass(c, g)) courseGate(P, c, 0);
    else for (let j = 1; j <= 2; j++) { const g2 = P.gates[c.gate + j]; if (g2 && gatePass(c, g2)) { C.pen += 5 * j; if (typeof bigMsg === 'function') bigMsg('MISSED GATE', '+' + 5 * j + ' s', 1); c.gate += j; courseGate(P, c, 0); break; } }
    c.prevPos.copy(c.pos);
    gatesPaint(P, c.gate);
  },
  spawnFor: gateRespawn,
  canRespawn(c) { return true; },
  extra: c => PLAY.course ? fmtTime(PLAY.course.time + PLAY.course.pen) : '',
  over(P) { return P.course.done ? 'finish' : ''; },
  won: P => !!P.course.done,
  endTitle: P => P.course.medal ? P.course.medal.toUpperCase() + ' MEDAL' : P.course.done ? 'COURSE COMPLETE' : 'COURSE OVER',
};
function courseGate(P, c) {
  if (typeof SFX === 'function') SFX('gate'); stat('rings', 1); P.stats.rings++;
  c.boost = Math.min(c.spec.boostCap, c.boost + c.spec.boostCap * .2);
  c.gate++;
  if (c.gate >= P.gates.length) {
    const C = P.course, t = C.time + C.pen; C.done = true; C.final = t;
    C.medal = t <= C.medals.gold ? 'gold' : t <= C.medals.silver ? 'silver' : t <= C.medals.bronze ? 'bronze' : '';
    c.score = Math.max(0, Math.round(10000 - t * 40)); C.time = t; C.pen = 0;
    const best = typeof rec === 'function' && rec(P.mode === 'canyon' ? 'canyon-' + P.map + '-' + (P.cfg.variant || 'narrow') : 'course-' + P.map, Math.round(t * 100) / 100, true);
    stat(P.mode === 'canyon' ? 'canyons' : 'courses', 1);
    P.endText = 'Time ' + fmtTime(t) + (C.medal ? ' · ' + C.medal.toUpperCase() + ' medal' : '') + (best ? ' · new record!' : '');
  }
}

/* ---------- Stunt Competition: tricks are read from the aircraft's own rotation; chain them for a combo ----------
   loop / outside loop (a full pitch turn with the wings fairly level), aileron roll (a quick 360 around the nose), barrel roll
   (a roll with the nose drawing a circle), knife-edge (wings vertical, flying straight), inverted flight, vertical climb,
   low pass (under 30 m, fast), under a bridge (scenery overhead), stunt gates. Each trick within 5 s of the last raises the
   multiplier (x1 → x5); a crash or a quiet spell resets it. */
const ST_MEDAL = { gold: 14000, silver: 8000, bronze: 3500 };
MD.stunt = {
  count: true,
  setup(P) {
    P.timeLeft = P.cfg.timeLimit || 180; P.respawnDelay = 2;
    const list = (WORLD.courseGates || []).filter((g, i) => i % 2 === 0).slice(0, 10);
    if (list.length) { makeGates(P, list, false); P.gates.forEach(g => { g.cool = 0; }); gatesPaint(P, -1); }
    P.st = { mult: 1, lastT: -99, n: 0, p: 0, pRoll: 0, pT: 0, r: 0, rPitch: 0, rT: 0, rolls: 0, inv: 0, knife: 0, low: 0, lowMin: 99, lowRw: false, climb: 0, under: 0, underT: -99, chk: 0, best: '' };
    P.endText = Math.round(P.timeLeft / 60) + ' minute' + (Math.round(P.timeLeft / 60) === 1 ? '' : 's') + ' · chain tricks for a combo';
    const me = P.me, sp = WORLD.spawns[0]; placeCraft(me, { p: sp.p.clone(), yaw: sp.yaw, spd: Math.min(me.spec.vmax * .8, me.spec.vmin * 2.6), thr: .75 }); me.placed = true; me.prevPos = me.pos.clone();
    if (typeof bigMsg === 'function') bigMsg('STUNT COMPETITION', 'Loops · rolls · knife-edge · inverted · low passes · under bridges · gates', 3.2);
  },
  step(P, dt) {
    const c = P.me, T = P.st; if (!c) return;
    if (T.mult > 1 && P.t - T.lastT > 5) { T.mult = 1; }
    if (P.state === 'play' && c.alive && !c.ground) stuntDetect(P, c, dt);
    if (P.gates.length) { for (const g of P.gates) { g.cool = Math.max(0, (g.cool || 0) - dt); const on = g.cool <= 0; g.m.material.opacity = on ? .95 : .2; g.m.material.color.set(on ? GATE_COL.next : GATE_COL.done); } if (c.prevPos) c.prevPos.copy(c.pos); }
    P.obj = { t: 'SCORE ' + fmt(c.score), s: (T.mult > 1 ? 'COMBO x' + T.mult.toFixed(1) + ' · ' : '') + (T.best ? 'best: ' + T.best : 'Fly a loop or a roll to start') };
  },
  onKill(v) { if (v.me) { const T = PLAY.st; T.mult = 1; T.p = 0; T.r = 0; T.low = 0; T.lowMin = 99; T.lowRw = false; T.inv = 0; T.knife = 0; T.climb = 0; T.under = 0; } },
  spawnFor: c => { const sp = pickSpawn(c); return { p: sp.p, yaw: sp.yaw, spd: c.spec.vmin * 2.6, thr: .75 }; },
  finish(P) {
    const s = P.me.score; P.medal = s >= ST_MEDAL.gold ? 'gold' : s >= ST_MEDAL.silver ? 'silver' : s >= ST_MEDAL.bronze ? 'bronze' : '';
    statMax('bestStunt', s); const best = typeof rec === 'function' && rec('stunt-' + P.map, s);
    P.endText = 'Score ' + fmt(s) + ' · ' + P.st.n + ' tricks' + (P.medal ? ' · ' + P.medal.toUpperCase() + ' medal' : '') + (best ? ' · new record!' : '');
    P.resX = { tricks: P.st.n, stuntScore: s, medal: P.medal };
  },
  won: P => !!P.medal,
  endTitle: P => P.medal ? P.medal.toUpperCase() + ' MEDAL' : 'TIME UP',
};
function stuntTrick(P, name, pts) {
  const T = P.st, c = P.me;
  if (P.t - T.lastT < 5 && T.n) T.mult = Math.min(5, T.mult + .5); else T.mult = 1;
  const got = Math.round(pts * T.mult); c.score += got; T.lastT = P.t; T.n++;
  if (!T.bestPts || got > T.bestPts) { T.bestPts = got; T.best = name.toLowerCase(); }
  gmPop(P, name, got, T.mult > 1 ? 'x' + T.mult.toFixed(1) : '');
  stat('tricks', 1); if (typeof SFX === 'function') SFX('stunt', { vol: .7 });
}
function stuntDetect(P, c, dt) {
  const T = P.st, up = c.up.y, agl = c.agl ?? 999;
  // loops: a full turn in pitch with little rolling
  T.p += c.pr * dt; T.pRoll += Math.abs(c.rr) * dt;
  if (Math.abs(c.pr) < .25) T.pT += dt; else T.pT = 0;
  if (T.pT > 1.4 || T.pRoll > 1.8) { T.p = 0; T.pRoll = 0; T.pT = 0; }
  if (Math.abs(T.p) >= TAU * .92) { stuntTrick(P, T.p > 0 ? 'LOOP' : 'OUTSIDE LOOP', T.p > 0 ? 1000 : 1500); T.p = 0; T.pRoll = 0; T.r = 0; }
  // rolls: a full turn around the nose; the nose drawing a circle makes it a barrel roll
  T.r += c.rr * dt; T.rPitch += Math.abs(c.pr) * dt;
  if (Math.abs(c.rr) < .5) T.rT += dt; else T.rT = 0;
  if (T.rT > .8) { T.r = 0; T.rPitch = 0; T.rT = 0; T.rolls = 0; }
  if (Math.abs(T.r) >= TAU * .93) {
    T.rolls++; const barrel = T.rPitch > 1.1;
    stuntTrick(P, (T.rolls === 2 ? 'DOUBLE ' : T.rolls >= 3 ? 'TRIPLE ' : '') + (barrel ? 'BARREL ROLL' : 'AILERON ROLL'), (barrel ? 600 : 400) * (T.rolls >= 2 ? 1.5 : 1));
    T.r = 0; T.rPitch = 0; T.p = 0;
  }
  // inverted flight (held)
  const level = Math.abs(c.pr) < .55 && c.fwd.y > -.35 && c.fwd.y < .5;
  if (up < -.75 && level) T.inv += dt; else { if (T.inv >= 2) stuntTrick(P, 'INVERTED FLIGHT', 300 + (T.inv - 2) * 150); T.inv = 0; }
  // knife-edge: wings vertical, holding a line
  if (Math.abs(up) < .3 && level && Math.abs(c.fwd.y) < .3) T.knife += dt; else { if (T.knife >= 1.5) stuntTrick(P, 'KNIFE-EDGE', 450 + (T.knife - 1.5) * 200); if (T.knife > 0) stat('knifeSec', T.knife); T.knife = 0; }
  // straight up
  if (c.fwd.y > .9) T.climb += dt; else { if (T.climb >= 3) stuntTrick(P, 'VERTICAL CLIMB', 300 + (T.climb - 3) * 100); T.climb = 0; }
  // low pass: under 30 m and fast; over a runway is worth more
  if (agl < 30 && c.spd > 55) { T.low += dt; T.lowMin = Math.min(T.lowMin, agl); if (gmRwAt(c.pos)) T.lowRw = true; }
  else { if (T.low >= 1.2) stuntTrick(P, T.lowRw ? 'RUNWAY LOW PASS' : 'LOW PASS', 250 + (30 - T.lowMin) * 15 + T.low * 80 + (T.lowRw ? 250 : 0)); T.low = 0; T.lowMin = 99; T.lowRw = false; }
  // under a bridge (or anything else overhead): probe above the aircraft a few times a second
  T.chk -= dt;
  if (T.chk <= 0 && agl < 140 && typeof worldCollide === 'function') {
    T.chk = .1; const h = worldCollide(V1.set(c.pos.x, c.pos.y + 16, c.pos.z), 10);
    if (h && !h.ground && h.n && h.n.y < -.5) T.under = .5;
  }
  if (T.under > 0) { T.under -= dt; if (T.under <= 0 && P.t - T.underT > 6) { T.underT = P.t; stuntTrick(P, 'UNDER THE BRIDGE', 1500); stat('underBridge', 1); } }
  // stunt gates: any gate, any order, each once every 20 s
  for (const g of P.gates) if (g.cool <= 0 && gatePass(c, g, 1.15)) { g.cool = 20; stuntTrick(P, 'GATE', 350); stat('rings', 1); P.stats.rings++; }
}

/* ---------- Rescue Missions: fly to each site, land beside it, wait while people board, then bring them home ---------- */
MD.rescue = {
  setup(P) {
    const me = P.me, k = gmDiffK(P), n = Math.min(GW.rescues.length, 2 + Math.min(2, k));
    const st = me.spec.hover && GW.pads.length && !GW.pads[0].onRw ? { p: GW.pads[0].p.clone().setY(gmSurf(GW.pads[0].p.x, GW.pads[0].p.z)), yaw: GW.rw[0].yaw, ground: true } : gmRunwayStart(GW.rw[0]);
    placeCraft(me, st); me.placed = true; P.base = st.p.clone();
    // pick sites spread out, nearest-first from the base so the route makes sense
    const pool = rng(P.cfg.seed).shuffle(GW.rescues.filter(s => s.p.distanceTo(P.base) > 700).slice()); if (pool.length < n) pool.push(...GW.rescues.filter(s => !pool.includes(s)));
    const sites = []; let from = P.base;
    for (let i = 0; i < n && pool.length; i++) { pool.sort((a, b) => a.p.distanceTo(from) - b.p.distanceTo(from)); const s = pool.splice(Math.min(pool.length - 1, i === 0 ? 1 : 0), 1)[0]; sites.push(s); from = s.p; }
    P.rs = { sites: sites.map((s, i) => ({ p: s.p.clone(), r: s.r || 60, kind: s.kind || 'hiker', people: 2 + ((P.cfg.seed + i) % 4), done: false })), i: 0, phase: 'fly', loadT: 0, aboard: 0, saved: 0, landings: 0, soft: 0 };
    P.timeLeft = P.cfg.timeLimit || (300 + n * 90);
    P.respawnDelay = 3;
    for (const s of P.rs.sites) s.mk = gmMarker(P, s.p, s.r, '#f28c28');
    P.rs.homeMk = gmMarker(P, P.base, 50, '#5fd38a'); P.rs.homeMk.visible = false;
    gmMarkShow(P);
    P.endText = sites.length + ' rescues';
    if (typeof bigMsg === 'function') bigMsg('RESCUE MISSION', sites.length + ' sites · land within the orange ring and stop', 3);
  },
  step(P, dt) {
    const c = P.me, R0 = P.rs; if (!c || !R0) return;
    const site = R0.sites[R0.i], home = R0.phase === 'home';
    const tgt = home ? P.base : site ? site.p : P.base;
    P.landHint = tgt;
    const dist = Math.hypot(c.pos.x - tgt.x, c.pos.z - tgt.z);
    for (const s of R0.sites) if (s.mk) s.mk.rotation.y += dt * .3;
    if (site && !site.done && !home && R0.i < R0.sites.length) {
      const inR = dist < site.r + 10;
      if (c.alive && c.ground && c.spd < 2.5 && inR) {
        if (R0.phase !== 'load') { R0.phase = 'load'; R0.loadT = 0; if (typeof bigMsg === 'function') bigMsg('HOLD POSITION', 'People are boarding…', 1.4); }
        R0.loadT += dt;
        if (R0.loadT >= 4) {
          site.done = true; R0.aboard += site.people; R0.saved++; R0.i++; c.score += 1000 + site.people * 50; gmPop(P, 'PICKED UP ' + site.people, 1000 + site.people * 50);
          if (typeof SFX === 'function') SFX('pickup'); if (typeof radio === 'function') radio('Rescue', pick(['All aboard. Good work, pilot.', 'They are on board and safe.', 'Pickup complete. Thank you!']));
          R0.phase = R0.i >= R0.sites.length ? 'home' : 'fly'; gmMarkShow(P);
          if (typeof bigMsg === 'function') bigMsg(R0.phase === 'home' ? 'RETURN TO BASE' : 'NEXT SITE', R0.phase === 'home' ? 'Land on the runway or a pad and stop' : (R0.sites.length - R0.i) + ' to go', 2);
        }
      } else if (R0.phase === 'load') { R0.phase = 'fly'; R0.loadT = 0; }
    }
    if (home && c.alive && c.ground && c.spd < 2.5 && (gmRwAt(c.pos) || GW.pads.some(d => !d.rescue && Math.hypot(c.pos.x - d.p.x, c.pos.z - d.p.z) <= d.r + 15) || dist < 60) && P.state === 'play') {
      R0.phase = 'done'; const bonus = 1500, tb = Math.round(P.timeLeft * 5); c.score += bonus + tb; gmPop(P, 'DELIVERED ' + R0.aboard, bonus + tb, 'time bonus ' + fmt(tb));
      stat('rescues', R0.saved); stat('missions', 1); endMatch('done');
    }
    const label = home ? 'BASE' : site ? (site.kind === 'boat' || site.kind === 'ship' ? 'BOAT' : site.kind === 'village' ? 'VILLAGE' : 'HIKERS') : '';
    P.target = R0.phase === 'done' ? null : { p: tgt, label, r: home ? 50 : site ? site.r : 50 };
    P.obj = { t: R0.phase === 'load' ? 'BOARDING ' + Math.min(100, Math.round(R0.loadT / 4 * 100)) + '%' : home ? 'RETURN TO BASE' : 'RESCUE ' + (R0.i + 1) + ' / ' + R0.sites.length,
      s: R0.phase === 'load' ? 'Stay stopped' : (dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km') + ' · ' + (home ? R0.aboard + ' aboard' : 'land inside the ring and stop'), k: R0.phase === 'load' ? R0.loadT / 4 : -1 };
  },
  onTouchdown(c, td) {
    const P = PLAY; if (!c.me) return;
    if (td.vs > -1.5) { c.score += 150; gmPop(P, 'GENTLE TOUCHDOWN', 150); P.rs.soft++; } else if (td.hard) gmPop(P, 'HARD LANDING', 0);
    P.rs.landings++;
  },
  onKill(v) { if (v.me) { v.score = Math.max(0, v.score - 300); gmPop(PLAY, 'CRASH', -300); } },
  spawnFor(c) { return c.lastSafe ? Object.assign({}, c.lastSafe, { p: c.lastSafe.p.clone() }) : gmRunwayStart(GW.rw[0]); },
  canRespawn: () => true,
  finish(P) { const R0 = P.rs; P.endText = R0.saved + ' of ' + R0.sites.length + ' sites · ' + R0.aboard + ' people' + (R0.phase === 'done' ? ' home safe' : ' aboard'); P.resX = { rescues: R0.saved, sites: R0.sites.length, delivered: R0.phase === 'done' }; },
  won: P => P.rs.phase === 'done',
  endTitle: P => P.rs.phase === 'done' ? 'MISSION COMPLETE' : 'OUT OF TIME',
  radioWho: 'Rescue', radioStart: ['Rescue coordination: people need a lift. Sites are marked.', 'Rescue here: smoke marks each site. Land close and hold.'],
};
// a landing marker: a flat ring on the ground and a tall soft beacon
function gmMarker(P, p, r, col) {
  const g = new THREE.Group(); g.position.set(p.x, gmSurf(p.x, p.z) + .6, p.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, Math.max(.8, r * .025), 6, 48), new THREE.MeshBasicMaterial({ color: col })); ring.rotation.x = PI / 2; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 500, 8, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .32, depthWrite: false })); beam.position.y = 250; g.add(beam);
  const flag = new THREE.Mesh(new THREE.ConeGeometry(4, 9, 6), new THREE.MeshLambertMaterial({ color: col })); flag.position.y = 4.5; g.add(flag);
  G.scene.add(g); P.objs.push(g); return g;
}
function gmMarkShow(P) { const R0 = P.rs; R0.sites.forEach((s, i) => { s.mk.visible = !s.done && i === R0.i && R0.phase !== 'home'; }); R0.homeMk.visible = R0.phase === 'home'; }

/* ---------- Landing Challenge: three approaches; each touchdown is scored, then you must stop on the runway ---------- */
MD.landing = {
  setup(P) {
    P.ld = { round: 0, rounds: 3, total: 0, list: [], phase: 'approach', t: 0, rw: null, cur: null };
    const v = P.cfg.variant || 'calm';
    P.endText = { calm: 'Calm winds', crosswind: 'Crosswind', night: 'Night approach', storm: 'Thunderstorm' }[v] || '';
    ldRound(P, true);
  },
  step(P, dt) {
    const L = P.ld, c = P.me; if (!L || !c) return;
    L.t += dt;
    if (L.phase === 'approach' || L.phase === 'rollout') {
      const rw = L.rw, l = gmRwLocal(rw, c.pos);
      if (L.phase === 'rollout' && c.alive) {
        if (!c.ground) { L.cur.roll = 0; L.cur.note = 'Bounced back into the air'; ldDone(P); }
        else if (!gmRwAt(c.pos)) { L.cur.roll = 0; L.cur.note = 'Ran off the runway'; ldDone(P); }
        else if (c.spd < 1) { L.cur.roll = 300; L.cur.stopAt = l.along; ldDone(P); }
      }
      if (L.phase === 'approach' && L.t > 160) { L.cur = { sink: 0, spd: 0, ctr: 0, zone: 0, roll: 0, note: 'Took too long' }; ldDone(P); }
    } else if (L.phase === 'result') { if ((L.wait -= dt) <= 0) { if (L.round >= L.rounds) endMatch('done'); else ldRound(P, false); } }
    const rw = L.rw; P.landHint = rw ? rw._aim : null;
    P.target = L.phase === 'approach' && rw ? { p: rw._aim, label: (rw.name || 'RUNWAY').toUpperCase(), r: 0, rw } : null;
    P.obj = { t: 'APPROACH ' + Math.min(L.rounds, L.round) + ' / ' + L.rounds, s: L.phase === 'rollout' ? 'Brake to a stop on the runway' : L.phase === 'result' ? 'Score ' + fmt(L.total) : 'Gear down · follow the glide path · touch down gently' };
  },
  onTouchdown(c, td) {
    const P = PLAY, L = P.ld; if (!c.me || L.phase !== 'approach') return;
    const sp = c.spec, rw = L.rw;
    if (td.rw !== rw) { L.cur = { sink: 0, spd: 0, ctr: 0, zone: 0, roll: 0, note: td.rw ? 'Wrong runway' : 'Missed the runway' }; ldDone(P); return; }
    const l = gmRwLocal(rw, td.p), aimA = gmRwLocal(rw, rw._aim).along, vs = -td.vs, va = gmVapp(c);
    const sink = vs <= 1 ? 400 : Math.round(400 * cl(1 - (vs - 1) / (sp.sinkMax * .85 - 1), 0, 1));
    const dv = Math.abs(td.spd - va) / va, spd = Math.round(300 * cl(1 - (dv - .08) / .25, 0, 1));
    const ctr = Math.round(300 * cl(1 - (Math.abs(l.lat) - 2) / (rw.w / 2 - 2), 0, 1));
    const za = l.along - aimA, zone = l.along < -rw.len / 2 ? 0 : Math.round(300 * cl(1 - (Math.abs(za) - 60) / 440, 0, 1));
    L.cur = { sink, spd, ctr, zone, roll: 0, vs, kmh: td.spd * 3.6, lat: l.lat, za, note: '' };
    L.phase = 'rollout';
    if (typeof bigMsg === 'function') bigMsg(vs < 1.2 ? 'BUTTER!' : td.hard ? 'FIRM TOUCHDOWN' : 'TOUCHDOWN', vs.toFixed(1) + ' m/s · ' + Math.round(td.spd * 3.6) + ' km/h · ' + Math.abs(l.lat).toFixed(1) + ' m ' + (l.lat > 0 ? 'right' : 'left') + ' · now brake (' + (S.set.control === 'touch' ? 'BRAKE' : 'B') + ')', 2.4);
  },
  onKill(v) { const P = PLAY, L = P.ld; if (v.me && L && (L.phase === 'approach' || L.phase === 'rollout')) { L.cur = { sink: 0, spd: 0, ctr: 0, zone: 0, roll: 0, note: 'Crashed' }; ldDone(P); } },
  canRespawn: c => !c.me || PLAY.ld.phase !== 'result',
  spawnFor(c) { const L = PLAY.ld; return gmApproach(L.rw, 4200, c); },
  finish(P) {
    const L = P.ld, avg = L.total / Math.max(1, L.rounds), g = avg >= 1350 ? 'A' : avg >= 1050 ? 'B' : avg >= 700 ? 'C' : 'D';
    P.medal = g === 'A' ? 'gold' : g === 'B' ? 'silver' : g === 'C' ? 'bronze' : ''; P.me.score = L.total;
    statMax('bestLanding', L.total); const best = typeof rec === 'function' && rec('landing-' + P.map, L.total);
    P.endText = 'Grade ' + g + ' · ' + fmt(L.total) + ' points' + (best ? ' · new record!' : '');
    P.resX = { grade: g, landings: L.list.slice(), medal: P.medal, landingScore: L.total };
  },
  won: P => !!P.medal,
  endTitle: P => 'GRADE ' + (P.resX.grade || 'D'),
  extra: () => '',
  radioWho: 'Tower', radioStart: ['Tower: you are cleared to land. Wind as reported.', 'Approach: on the localizer, follow the glide path.'],
};
function ldRound(P, first) {
  const L = P.ld, c = P.me; L.round++; L.t = 0; L.phase = 'approach'; L.cur = null;
  L.rw = GW.rw[(L.round - 1) % GW.rw.length]; gmRwFrame(L.rw);
  const v = P.cfg.variant;
  P.xwind = v === 'crosswind' ? L.rw._r.clone().multiplyScalar((L.round % 2 ? 1 : -1) * (5 + gmDiffK(P) * 1.5)) : v === 'storm' ? L.rw._r.clone().multiplyScalar(R() < .5 ? -3.5 : 3.5) : null;
  const sp = gmApproach(L.rw, 4200, c);
  if (!c.alive) { c.alive = true; c.hp = c.spec.hp; c.wreckT = 0; c.respawnT = 0; c.hitBy = []; c.flightT = 0; if (c.obj) c.obj.visible = CAM.mode !== 'cockpit'; if (typeof camApplyMode === 'function') camApplyMode(); }
  placeCraft(c, sp); c.placed = true; c.ctl.thr = sp.thr; c.thr = sp.thr; c.gearDown = true; c.gear = 1; c.flaps = 1; c.invT = 1.2; c.aim.copy(c.fwd);
  if (TOUCH_IN.active) TOUCH_IN.thr = Math.round(sp.thr * 20) / 20;
  if (typeof bigMsg === 'function') bigMsg('APPROACH ' + L.round, (L.rw.name || 'Runway') + ' · ' + Math.round(gmVapp(c) * 3.6) + ' km/h' + (P.xwind ? ' · crosswind ' + Math.round(P.xwind.length() * 1.94) + ' kt from the ' + (L.round % 2 ? 'left' : 'right') : ''), 2.6);
  void first;
}
function ldDone(P) {
  const L = P.ld, x = L.cur, sum = x.sink + x.spd + x.ctr + x.zone + x.roll;
  x.total = sum; L.total += sum; L.list.push(x); L.phase = 'result'; L.wait = 4;
  P.me.score = L.total;
  gmPop(P, x.note ? x.note.toUpperCase() : 'LANDING ' + L.round, sum, x.note ? '' : 'sink ' + x.sink + ' · speed ' + x.spd + ' · centre ' + x.ctr + ' · zone ' + x.zone + ' · stop ' + x.roll);
}

/* ---------- the flight lesson: take off, climb, turn, fly the rings, come back down the approach and land ---------- */
const keyName = code => !code ? '' : code.replace(/^Key/, '').replace(/^Digit/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ShiftLeft', 'Shift').replace('ControlLeft', 'Ctrl').replace('Space', 'Space').replace('Period', '.');
const keyOf = a => keyName((S.set.keys[a] || [])[0]);
MD.tutorial = {
  setup(P) { P.cfg.start = 'runway'; },
  spawnFor(c) { const T = PLAY.tut; if (T && T.i >= 6) return gmApproach(GW.rw[0], 3600, c); if (T && T.i >= 1) { const sp = pickSpawn(c); return { p: sp.p, yaw: sp.yaw }; } return gmRunwayStart(GW.rw[0]); },
  canRespawn: () => true,
  onTouchdown(c, td) { const P = PLAY; if (c.me && P.tut) P.tut.td = td; if (typeof bigMsg === 'function') bigMsg(td.rw ? 'ON THE RUNWAY' : 'TOUCHDOWN', (-td.vs).toFixed(1) + ' m/s sink', 1.4); },
  extra: () => '',
};
function tutSteps() {
  const t = S.set.control === 'touch' || IS_TOUCH && S.set.control !== 'kb' && S.set.control !== 'kbm', m = S.set.control === 'kbm';
  const vr = P => Math.round(P.me.spec.vrot * 3.6);
  return [
    { txt: () => t ? 'Slide the <b>throttle</b> up. The aircraft rolls down the runway; steer with the stick.' : 'Throttle up with <b>' + keyOf('throttleUp') + '</b> (hold it). Steer on the ground with <b>' + keyOf('yawLeft') + '</b>/<b>' + keyOf('yawRight') + '</b> or <b>' + keyOf('rollLeft') + '</b>/<b>' + keyOf('rollRight') + '</b>.', ok: P => P.me.spd > 22 || !P.me.ground },
    { txt: P => 'At <b>' + vr(P) + ' km/h</b> ' + (t ? 'pull the stick <b>down</b>' : m ? 'pull back: <b>' + keyOf('pitchUp') + '</b> or move the mouse up' : 'pull back with <b>' + keyOf('pitchUp') + '</b>') + ' to lift off.', ok: P => !P.me.ground && (P.me.agl ?? 0) > 25 },
    { txt: () => 'Raise the landing gear: <b>' + (t ? 'GEAR' : keyOf('gear')) + '</b>. (With automatic gear it comes up by itself.)', ok: P => !P.me.gearDown && P.me.gear < .15 },
    { txt: () => 'Climb to <b>300 m</b> above the ground. Keep the nose about 10° up.', ok: P => (P.me.agl ?? 0) > 280 },
    { txt: () => (t ? 'Drag the stick <b>left</b> or <b>right</b> to bank' : 'Bank with <b>' + keyOf('rollLeft') + '</b>/<b>' + keyOf('rollRight') + '</b>') + ', then pull gently to turn. Turn through <b>90°</b>.', setup: P => { P.tut.h0 = tutHdg(P.me); }, ok: P => Math.abs(tutAng(tutHdg(P.me) - P.tut.h0)) > 80 * DEG },
    { txt: () => 'Fly through the <b>three rings</b>. ' + (t ? 'The arrow at the edge points the way.' : 'Throttle and boost (<b>' + keyOf('boost') + '</b>) help.'), setup: tutRings, ok: P => P.tut.rings >= 3 },
    { txt: () => 'Head back to the runway: follow the <b>approach rings</b> down. Lower the gear (<b>' + (t ? 'GEAR' : keyOf('gear')) + '</b>) and throttle back.', setup: tutApproach, ok: P => P.tut.app >= P.tut.appN || !!P.tut.td },
    { txt: () => 'Line up on the centreline, keep the speed low and <b>touch down gently</b> on the runway. Raise the nose a little just before the wheels touch.', ok: P => !!(P.tut.td && P.tut.td.rw && P.me.ground) },
    { txt: () => 'Hold the brakes (<b>' + (t ? 'BRAKE' : keyOf('brake')) + '</b>) to stop.', ok: P => P.me.ground && P.me.spd < 1.5 },
    { txt: () => 'You are a pilot! Take off, turn and land: that is the whole job. Lesson complete.', ok: P => P.tut.endT > 2.5, last: true },
  ];
}
const tutHdg = c => Math.atan2(c.fwd.x, c.fwd.z);
const tutAng = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
function tutStart(P) {
  P.tut = { i: -1, rings: 0, app: 0, appN: 0, td: null, endT: 0, steps: tutSteps() };
  P.noGuns = true; P.noDarts = true; P.respawnDelay = 1.5;
  tutNext(P);
}
function tutNext(P) {
  const T = P.tut; T.i++; const st = T.steps[T.i];
  if (!st) { endMatch('tutorial'); return; }
  if (st.setup) st.setup(P);
  if (typeof tutShow === 'function') tutShow(st.txt(P), (T.i + 1) / T.steps.length, T.i + 1, T.steps.length);
  if (typeof SFX === 'function' && T.i > 0) SFX('ring');
}
function tutStep(P, dt) {
  const T = P.tut; if (!T || T.i < 0) return; const c = P.me;
  if (P.gates.length && T.gk === 'rings' && T.rings < 3) { const g = P.gates[T.rings]; if (c.alive && gatePass(c, g)) { T.rings++; if (typeof SFX === 'function') SFX('gate'); gatesPaint(P, T.rings); } c.prevPos.copy(c.pos); }
  if (P.gates.length && T.gk === 'app' && T.app < T.appN) { for (let j = T.app; j < T.appN; j++) if (c.alive && gatePass(c, P.gates[j], 1.6)) { T.app = j + 1; if (typeof SFX === 'function') SFX('gate'); gatesPaint(P, T.app); break; } c.prevPos.copy(c.pos); }
  const st = T.steps[T.i]; if (!st || P.state === 'end') return; if (st.last) T.endT += dt;
  P.target = T.gk === 'app' && T.i >= 6 && T.i <= 7 ? { p: GW.rw[0]._aim, label: 'RUNWAY', r: 0, rw: GW.rw[0] } : null;
  P.landHint = T.i >= 6 ? GW.rw[0]._aim : null;
  if (c.alive && st.ok(P)) tutNext(P);
}
function tutClearGates(P) { for (const g of P.gates) { G.scene.remove(g.m); const i = P.objs.indexOf(g.m); if (i >= 0) P.objs.splice(i, 1); } P.gates = []; }
function tutRings(P) {
  const c = P.me, f = V1.copy(c.fwd).setY(0).normalize(), list = [];
  for (let i = 0; i < 3; i++) { const p = c.pos.clone().addScaledVector(f, 700 + i * 550); p.y = Math.max(c.pos.y, groundY(p.x, p.z) + 250) + (i - 1) * 50; list.push({ p, yaw: Math.atan2(-f.x, -f.z), pitch: 0, r: 60 }); }
  tutClearGates(P); makeGates(P, list, false); gatesPaint(P, 0); c.prevPos = c.pos.clone(); P.tut.gk = 'rings';
}
// approach rings on the 3 degree glide path to the lesson runway
function tutApproach(P) {
  const rw = GW.rw[0], c = P.me; gmRwFrame(rw); const list = [];
  for (const d of [3800, 2600, 1500]) { const p = rw._aim.clone().addScaledVector(rw._d, -d); p.y = Math.max(rw._aim.y + Math.tan(3 * DEG) * d + 12, gmSurf(p.x, p.z) + 45); list.push({ p, yaw: rw.yaw, pitch: -3 * DEG, r: 70 }); }
  tutClearGates(P); makeGates(P, list, false); gatesPaint(P, 0); c.prevPos = c.pos.clone(); P.tut.gk = 'app'; P.tut.appN = list.length; P.tut.app = 0; P.tut.td = null;
}
