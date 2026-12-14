/* ---------- the match: setup, the frame step, the nine modes, the tutorial, results ----------
   startMatch(cfg) builds the map, the jets and the mode; stepMatch(dt) runs one frame. Each mode is a small object in MD:
   setup(P) · step(P, dt) · botGoal(c, out) → wanted direction or null · onKill(victim, killer) · score rows · end check. */
let PLAY = null;
const MODE_DEF = { free: { time: 0, score: 0 }, duel: { time: 300, score: 5 }, team: { time: 480, score: 25 }, ffa: { time: 420, score: 15 }, survival: { time: 0, score: 0 },
  race: { time: 0, score: 0, laps: 3 }, zone: { time: 480, score: 400 }, course: { time: 0, score: 0 }, tourney: { time: 240, score: 3 }, tutorial: { time: 0, score: 0 } };
const GATE_COL = { next: '#ffd23f', after: '#39d0ff', done: '#3a4a5c' };
function matchCfg(cfg) {
  const d = MODE_DEF[cfg.mode] || MODE_DEF.ffa, map = MAPBY[cfg.map] ? cfg.map : pick(MAPS).id, m = MAPBY[map];
  return Object.assign({ diff: 'normal', bots: cfg.mode === 'duel' || cfg.mode === 'tourney' ? 1 : cfg.mode === 'team' ? 7 : cfg.mode === 'race' ? 5 : cfg.mode === 'zone' ? 7 : 7, teamSize: 4, timeLimit: d.time, scoreLimit: d.score, laps: d.laps || 3, seed: ri(1, 1e6) }, cfg,
    { map, time: m.times.includes(cfg.time) ? cfg.time : pick(m.times), weather: m.weather.includes(cfg.weather) ? cfg.weather : (R() < .55 ? m.weather[0] : pick(m.weather)) });
}
async function startMatch(cfg0) {
  if (PLAY) endCleanup();
  const cfg = matchCfg(cfg0), modeDef = MODEBY[cfg.mode] || { id: cfg.mode, name: 'Tutorial', team: false };
  PLAY = { cfg, mode: cfg.mode, modeDef, map: cfg.map, state: 'load', t: 0, timeLeft: cfg.timeLimit || 0, crafts: [], me: null, teams: [0, 0], online: !!cfg.online, paused: false,
    md: MD[cfg.mode] || MD.ffa, stats: { shots: 0, hits: 0, darts: 0, dartHits: 0, destroyed: 0, rings: 0, zones: 0 }, respawnDelay: 3.5, coop: cfg.mode === 'survival', tutorial: cfg.mode === 'tutorial',
    noGuns: cfg.mode === 'race' || cfg.mode === 'course', noDarts: cfg.mode === 'race' || cfg.mode === 'course', gates: [], zones: [], hitT: -9, dmgFlash: 0, oobT: 0, countT: 3.2, msgs: [], tourney: cfg.tourney || null };
  const P = PLAY;
  if (typeof uiLoading === 'function') uiLoading(true, MAPBY[cfg.map].name, modeDef.name);
  if (typeof hudShow === 'function') hudShow(false);
  try {
    await buildWorld(cfg.map, { time: cfg.time, weather: cfg.weather, seed: cfg.seed, onProg: k => typeof uiLoading === 'function' && uiLoading(k) });
  } catch (e) { console.error(e); if (typeof toast === 'function') toast('Could not build the map', String(e.message || e)); PLAY = null; if (typeof uiLoading === 'function') uiLoading(false); if (typeof go === 'function') go('home'); return; }
  if (PLAY !== P) return;
  if (!AIV.a) aiInit(); camInit(); initCombat(); combatClear();
  // the pilots: from the online roster, or the player plus bots
  const roster = cfg.roster || offlineRoster(cfg);
  for (const r of roster) {
    const c = newCraft(r); c.me = r.id === (P.online ? NET.id : 1); c.bot = !!r.bot; c.remote = P.online && c.owner !== NET.id;
    craftModel(c, c.me ? 1 : 2); P.crafts.push(c); if (c.me) P.me = c;
  }
  if (!P.me) { console.error('no player craft'); }
  P.md.setup && P.md.setup(P);
  // place everyone: teams start on opposite sides
  P.crafts.forEach((c, i) => { if (!c.placed) placeCraft(c, startSpawn(c, i)); c.invT = 3; });
  camApplyMode(); CAM.off.set(0, 8, 40);
  if (typeof uiLoading === 'function') uiLoading(false);
  if (typeof hudShow === 'function') hudShow(true);
  P.state = P.tutorial || cfg.mode === 'free' ? 'play' : 'count';
  if (P.state === 'play' && P.tutorial) tutStart(P);
  requestAim();
  matchAudio(P);
  if (typeof radio === 'function' && typeof RADIO_LINES !== 'undefined' && !P.tutorial) setTimeout(() => PLAY === P && radio('Control', pick(RADIO_LINES.start || ['All pilots, you are cleared hot.'])), 900);
}
function offlineRoster(cfg) {
  const look = lookOf(S.eq.jet), lv = levelOf(S.xp).lvl;
  const me = { id: 1, owner: 1, name: S.name, jet: S.eq.jet, look, team: MODEBY[cfg.mode] && MODEBY[cfg.mode].team ? 0 : -1, lvl: lv, title: (COSBY.title[S.eq.title] || TITLES[0]).name, banner: S.eq.banner };
  const out = [me];
  if (cfg.mode === 'free' || cfg.mode === 'course' || cfg.mode === 'survival' || cfg.mode === 'tutorial') return out;
  const names = rng(cfg.seed).shuffle(BOT_NAMES.slice());
  let nb = cfg.mode === 'duel' || cfg.mode === 'tourney' ? 1 : cl(cfg.bots | 0, 1, 15);
  if (MODEBY[cfg.mode].team) nb = Math.max(1, cl(cfg.teamSize | 0, 1, 8) * 2 - 1);
  const pool = JETS.filter(j => j.lvl <= Math.max(6, lv + 6));
  for (let i = 0; i < nb; i++) {
    const j = cfg.tourney ? JETBY[cfg.tourney.opp.jet] : pick(pool), team = MODEBY[cfg.mode].team ? (i % 2 === 0 ? 1 : 0) : -1;
    out.push({ id: 100 + i, owner: 1, bot: true, name: cfg.tourney ? cfg.tourney.opp.name : names[i % names.length], jet: j.id, look: botLook(), team, diff: cfg.tourney ? cfg.tourney.opp.diff : cfg.diff, persona: pick(PERSONAS), lvl: ri(1, 40) });
  }
  return out;
}
function botLook() { return { paint: R() < .5 ? 'p0' : pick(PAINTS.filter(p => !p.ach && !p.season)).id, engine: pick(ENGINES).id, trail: R() < .6 ? 't0' : pick(TRAILS.filter(t => !t.ach)).id, cockpit: 'c0', fx: 'f0' }; }
function startSpawn(c, i) {
  const sps = WORLD.spawns, P = PLAY;
  if (P.modeDef.team && c.team >= 0) {
    // two clusters on opposite sides of the map
    const side = c.team === 0 ? 1 : -1, list = sps.slice().sort((a, b) => side * (b.p.x - a.p.x)), mates = P.crafts.filter(o => o.team === c.team), k = mates.indexOf(c);
    const base = list[0];
    return { p: base.p.clone().add(V1.set((k % 3 - 1) * 60, (k % 2) * 30, Math.floor(k / 3) * 70)), yaw: Math.atan2(base.p.x, base.p.z) };
  }
  return sps[i % sps.length];
}
function matchAudio(P) {
  const w = P.cfg.weather, m = P.map;
  if (typeof music === 'function') music(P.mode === 'race' || P.mode === 'course' ? 'race' : P.mode === 'free' || P.tutorial ? 'flight' : 'combat');
  if (typeof ambSet === 'function') ambSet(w === 'storm' ? 'storm' : w === 'rain' ? 'rain' : w === 'snow' || w === 'blizzard' ? 'snow' : w === 'sandstorm' ? 'sand' : m === 'volcano' ? 'lava' : m === 'metro' ? 'city' : m === 'pacific' ? 'sea' : 'wind', w === 'blizzard' || w === 'sandstorm' || w === 'storm' ? 1 : .6);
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
  } else if (P.state === 'play' && P.timeLeft > 0 && !(P.online && !NET.isHost && false)) {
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
    if (P.state === 'count' && P.noGuns) { if (c.prevPos) c.prevPos.copy(c.pos); continue; }
    if (c.bot && P.state !== 'end') aiStep(c, dt);
    if (P.state === 'end') { c.ctl.fire = false; c.ctl.mslEdge = false; }
    flyCraft(c, dt);
    c.invT = Math.max(0, c.invT - dt); c.dmgT += dt;
    if (c.dmgT > 4 && c.sh < c.spec.sh) c.sh = Math.min(c.spec.sh, c.sh + c.spec.shRegen * dt);
    c.shHit = Math.max(0, (c.shHit || 0) - dt * 3);
    if (craftCollide(c) && P.state !== 'end') { killCraft(c, null, 'crash'); continue; }
    // out of the area for too long
    if (c.out) { c.oobT = (c.oobT || 0) + dt; if (c.oobT > 8 && P.state === 'play') { killCraft(c, null, 'bounds'); c.oobT = 0; continue; } } else c.oobT = 0;
  }
  for (const c of P.crafts) if (c.alive && !c.remote) { lockStep(c, dt); weaponsStep(c, dt); }
  // remote players' blasters are drawn locally from their 'firing' flag
  for (const c of P.crafts) if (c.remote && c.alive && c.netFire && P.state === 'play') { c.gunT -= dt; while (c.gunT <= 0) { fireBolt(c, true); c.gunT += 1 / c.spec.gunRate; } }
  stepBolts(dt); stepDarts(dt);
  if (P.md.step) P.md.step(P, dt);
  if (P.tutorial) tutStep(P, dt);
  for (const c of P.crafts) visualStep(c, dt);
  if (me) playerFeedback(me, dt);
  if (P.online && typeof netStep === 'function') netStep(dt);
  if (P.state === 'play' && (!P.online || NET.isHost) && P.md.over) { const why = P.md.over(P); if (why) endMatch(why); }
  if (P.state === 'end') { P.endT -= dt; if (P.endT <= 0 && !P.shown) showEnd(); }
  camStep(dt);
  if (me && me.alive) { stat('flightSec', dt); stat('distKm', me.spd * dt / 1000); statMax('maxSpeed', Math.round(me.spd * 3.6)); statMax('maxAlt', Math.round(me.pos.y)); }
  inputEndFrame();
}
function playerControl(c, dt) {
  const k = c.ctl, P = PLAY;
  const keysSteer = Math.abs(IN.pitch) > .05 || Math.abs(IN.roll) > .05 || Math.abs(IN.yaw) > .05;
  if (IN.aimMode) {
    // mouse aim: the mouse moves an aim point; the jet chases it. Keys still fly the jet directly.
    const s = .0021 * S.set.mouseSens * (G.cam.fov / 70), inv = S.set.invertMouse ? -1 : 1;
    if (IN.mdx || IN.mdy) {
      QQ.setFromAxisAngle(V1.set(0, 1, 0), -IN.mdx * s); c.aim.applyQuaternion(QQ);
      V2.crossVectors(c.aim, V1.set(0, 1, 0)).normalize(); QQ.setFromAxisAngle(V2, -IN.mdy * s * inv); V3.copy(c.aim).applyQuaternion(QQ);
      if (Math.abs(V3.y) < .985) c.aim.copy(V3); c.aim.normalize();
    }
    if (keysSteer) { k.pitch = IN.pitch; k.roll = IN.roll; k.yaw = IN.yaw; c.aim.lerp(c.fwd, 1 - Math.exp(-6 * dt)).normalize(); }
    else aimSteer(c, c.aim, k, 1);
  } else {
    k.pitch = IN.pitch; k.roll = IN.roll; k.yaw = IN.yaw; c.aim.copy(c.fwd);
    // auto-level: with the stick centred the wings ease back to level
    if (S.set.autoLevel && Math.abs(IN.roll) < .05 && !TOUCH_IN.active || S.set.autoLevel && TOUCH_IN.active && Math.abs(TOUCH_IN.sx) < .08) {
      QQ2.copy(c.q).invert(); V4.set(0, 1, 0).applyQuaternion(QQ2); const bank = Math.atan2(-V4.x, V4.y);
      if (Math.abs(IN.pitch) < .3 || V4.y < 0) k.roll = cl(-bank * 1.1, -.6, .6);
    }
  }
  // throttle: keys/pad/wheel nudge it, the touch slider sets it
  if (TOUCH_IN.active && TOUCH_IN.thr >= 0) k.thr = TOUCH_IN.thr;
  else k.thr = cl(k.thr + IN.thrIn * .55 * dt + (IN.thrWheel || 0), 0, 1);
  k.fire = IN.fire; k.boost = IN.boost; if (IN.mslEdge) k.mslEdge = true;
  if (P.state === 'count') { k.fire = false; k.mslEdge = false; }
}
// warnings, alarms, engine sound and the jet's own effects
function playerFeedback(c, dt) {
  const P = PLAY;
  let w = '';
  if (c.alive) {
    const descend = c.vel.y < -25 && (c.agl ?? 999) < -c.vel.y * 4.5;
    if (c.incoming > 0) w = 'missile'; else if (descend || (c.agl ?? 999) < 45) w = 'ground'; else if (c.lockedBy > 0) w = 'lock'; else if (c.stallT > .3) w = 'stall'; else if (c.hp < c.spec.hp * .3) w = 'damage';
  }
  if (w !== c.warn) {
    const old = c.warn; c.warn = w;
    if (typeof alarm === 'function') { if (typeof alarmStop === 'function') alarmStop(); if (w) alarm(w); }
    if (typeof announce === 'function' && w && w !== old && G.t - (c.annT || -9) > 3) { c.annT = G.t; announce({ missile: 'Incoming dart!', ground: 'Pull up!', lock: 'Warning. Lock detected.', stall: 'Stall.', damage: 'Hull critical.' }[w]); }
  }
  if (typeof engineSet === 'function') engineSet({ thr: c.thr, boost: c.boosting, spd: c.spd, cockpit: CAM.mode === 'cockpit', alt: c.pos.y, g: Math.abs(c.pr) / c.spec.pitch, on: c.alive && P.state !== 'end' || P.state === 'end' && c.alive });
  if (typeof musicIntensity === 'function') { let n = 0; for (const o of P.crafts) if (o.alive && isFoe(c, o) && o.pos.distanceToSquared(c.pos) < 1e6) n++; musicIntensity(cl(n / 3 + (c.incoming ? .4 : 0), 0, 1)); }
  P.dmgFlash = Math.max(0, P.dmgFlash - dt * 1.2);
  if (c.boosting && !c.wasBoost && typeof SFX === 'function') { SFX('boost'); shake(.25); }
  if (!c.boosting && c.wasBoost && typeof SFX === 'function') SFX('boostEnd');
  c.wasBoost = c.boosting;
  // low passes: under 60 m at speed
  if (c.alive && (c.agl ?? 999) < 60 && c.spd > 120) { c.lowT = (c.lowT || 0) + dt; if (c.lowT > 2) { c.lowT = -20; stat('lowPasses', 1); } }
}
function visualStep(c, dt) {
  if (!c.obj) return;
  const fp = c.me && CAM.mode === 'cockpit';
  if (c.alive) {
    const bank = cl(-c.rr / Math.max(1, c.spec.roll), -1, 1);
    if (c.obj.userData.setFx) c.obj.userData.setFx({ thr: c.thr, boost: c.boosting, t: G.t, bank, dmg: 1 - c.hp / c.spec.hp, shield: c.sh / c.spec.sh, shieldHit: c.shHit || 0, inv: c.invT > 0, spd: c.spd / c.spec.vmax, pitch: c.pr / c.spec.pitch });
    // wingtip trails: the plain vapour one only shows in hard pulls (real wingtip vortices); bought trails show when fast too
    const on = c.look.trail === 't0' ? Math.abs(c.pr) > c.spec.pitch * .5 && c.spd > c.spec.vmin + 40 : c.spd > c.spec.vmax * .8 || c.boosting || Math.abs(c.pr) > c.spec.pitch * .55 || c.spd > c.spec.vmin + 35;
    if (c.trails && typeof trailPush === 'function' && !(fp && false)) for (const t of c.trails) { V1.copy(t.local).applyQuaternion(c.q).add(c.pos); trailPush(t.h, V1, on); }
  } else if (c.trails && typeof trailPush === 'function') for (const t of c.trails) trailPush(t.h, c.pos, false);
  // distant jets: only the far LOD is ever loaded for bots; hide when very far for speed
  if (!c.me) c.obj.visible = (c.alive || c.wreckT > 0) && c.pos.distanceToSquared(G.cam.position) < G.q.draw * G.q.draw;
}
/* ---------- the end of a match ---------- */
function endMatch(why) {
  const P = PLAY; if (!P || P.state === 'end') return;
  P.state = 'end'; P.endWhy = why; P.endT = 2.6;
  if (P.md.finish) P.md.finish(P);
  const rows = scoreRows(P); P.rows = rows;
  const mine = rows.find(r => r.c === P.me), place = rows.indexOf(mine) + 1;
  let won = P.modeDef.team ? P.teams[P.me.team] > P.teams[1 - P.me.team] : P.coop ? (P.wave || 0) >= 5 : P.mode === 'course' ? !!P.course && P.course.done : place === 1;
  if (P.mode === 'free') won = true;
  P.won = won; P.place = place;
  if (typeof bigMsg === 'function') bigMsg(P.mode === 'free' ? 'FLIGHT OVER' : won ? 'VICTORY' : P.coop ? 'SQUADRON DOWN' : 'DEFEAT', P.endText || '', 2.4);
  if (typeof SFX === 'function') SFX(won ? 'win' : 'lose');
  if (typeof music === 'function') music(won ? 'victory' : 'defeat');
  if (typeof alarmStop === 'function') alarmStop();
  if (typeof radio === 'function' && typeof RADIO_LINES !== 'undefined') radio('Control', pick((won ? RADIO_LINES.win : RADIO_LINES.lose) || ['Return to base.']));
  if (P.online && NET.isHost && typeof netEnd === 'function') netEnd(P);
  releaseAim();
}
function scoreRows(P) {
  const rows = P.crafts.map(c => ({ c, id: c.id, name: c.name, team: c.team, bot: c.bot, me: c.me, jet: c.jet.name, kills: c.kills, deaths: c.deaths, assists: c.assists, score: Math.round(c.score), lvl: c.lvl, title: c.title, extra: P.md.extra ? P.md.extra(c) : '' }));
  if (P.md.order) rows.sort(P.md.order); else rows.sort((a, b) => b.score - a.score || b.kills - a.kills || a.deaths - b.deaths);
  return rows;
}
function showEnd() {
  const P = PLAY; P.shown = true;
  const me = P.me, rows = P.rows;
  const res = { mode: P.mode, map: P.map, diff: P.cfg.diff, online: P.online, won: P.won, place: P.place, of: rows.length, kills: me.kills, deaths: me.deaths, assists: me.assists, score: Math.round(me.score),
    darts: P.stats.darts, dartHits: P.stats.dartHits, shots: P.stats.shots, hits: P.stats.hits, destroyed: P.stats.destroyed, wave: P.wave || 0, laps: me.lap, bestLap: P.bestLap || 0, time: P.t, rings: P.stats.rings, zones: P.stats.zones,
    flightSec: me.flightT, courseTime: P.course ? P.course.time : 0, medal: P.course ? P.course.medal : '', teams: P.modeDef.team ? P.teams.slice() : null, myTeam: me.team, endText: P.endText || '',
    board: rows.map(r => ({ name: r.name, team: r.team, me: r.me, bot: r.bot, jet: r.jet, kills: r.kills, deaths: r.deaths, assists: r.assists, score: r.score, extra: r.extra, lvl: r.lvl, title: r.title })), tourney: P.tourney ? tourneyAfter(P) : null, tutorial: P.tutorial };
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
  if (cfg.tourney) { const t = cfg.tourney; if (t.over) { delete cfg.tourney; return startTourney(cfg); } }
  startMatch(cfg);
}
/* ---------- gates (races, the obstacle course and the tutorial) ---------- */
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
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: GATE_COL.after, transparent: true, opacity: .85, toneMapped: false }));
    // each gate faces along the course: from the gate before it toward the gate after it
    const L = list.length, a = list[loop ? (i - 1 + L) % L : Math.max(0, i - 1)].p, b = list[loop ? (i + 1) % L : Math.min(L - 1, i + 1)].p;
    const n = a === b ? gateDir(g) : V4.copy(b).sub(a).normalize().clone(); m.position.copy(g.p); m.scale.setScalar(g.r); m.lookAt(V1.copy(g.p).add(n));
    const glow = new THREE.Mesh(new THREE.CircleGeometry(.96, 32), new THREE.MeshBasicMaterial({ color: GATE_COL.after, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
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
    g.m.material.opacity = st === 'done' ? .25 : st === 'next' ? 1 : .55; g.glow.material.opacity = st === 'next' ? .14 : .05;
    g.m.visible = st !== 'done';
  });
}
/* ---------- the modes ---------- */
const MD = {};
MD.free = {
  setup(P) { P.timeLeft = 0; P.endText = 'Free flight'; if (typeof bigMsg === 'function') bigMsg('FREE FLIGHT', 'Explore, practise, break things. Pause to leave.', 3); },
  step(P, dt) { stat('freeSec', dt); },
};
MD.ffa = {
  over(P) { const top = P.crafts.reduce((a, c) => Math.max(a, c.kills), 0); return P.cfg.scoreLimit && top >= P.cfg.scoreLimit ? 'score' : ''; },
  extra: c => '',
};
MD.duel = Object.assign({}, MD.ffa, { setup(P) { P.respawnDelay = 2.5; P.endText = 'First to ' + P.cfg.scoreLimit; } });
MD.team = {
  setup(P) { P.endText = 'First team to ' + P.cfg.scoreLimit; },
  over(P) { return P.cfg.scoreLimit && (P.teams[0] >= P.cfg.scoreLimit || P.teams[1] >= P.cfg.scoreLimit) ? 'score' : ''; },
  order: (a, b) => a.team - b.team || b.score - a.score,
};
MD.zone = {
  setup(P) {
    P.objs = P.objs || []; const r = rng(P.cfg.seed), list = r.shuffle(WORLD.zones.slice()).slice(0, 3);
    const names = ['ALPHA', 'BRAVO', 'CHARLIE'];
    P.zones = list.map((p, i) => {
      const g = new THREE.Group(); g.position.copy(p);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(260, 3, 8, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, toneMapped: false })); ring.rotation.x = PI / 2; g.add(ring);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); g.add(dome);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 2400, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .25, depthWrite: false, toneMapped: false })); g.add(beam);
      G.scene.add(g); P.objs.push(g);
      return { p: p.clone(), r: 260, owner: -1, prog: 0, g, ring, dome, beam, name: names[i], in: [0, 0] };
    });
    P.endText = 'Hold the zones: first to ' + P.cfg.scoreLimit;
    P.zoneT = 0;
  },
  step(P, dt) {
    for (const z of P.zones) {
      z.in[0] = 0; z.in[1] = 0;
      for (const c of P.crafts) if (c.alive && c.team >= 0 && Math.hypot(c.pos.x - z.p.x, c.pos.z - z.p.z) < z.r && Math.abs(c.pos.y - z.p.y) < z.r * 1.2) z.in[c.team]++;
      if (!P.online || NET.isHost) {
        const d = z.in[0] - z.in[1];
        if (d) { const old = z.owner; z.prog = cl(z.prog + Math.sign(d) * Math.min(3, Math.abs(d)) * .16 * dt, -1, 1); if (z.prog >= 1) z.owner = 0; else if (z.prog <= -1) z.owner = 1; else if (Math.abs(z.prog) < .02 && z.owner >= 0) z.owner = -1;
          if (z.owner !== old && z.owner >= 0) zoneCaptured(P, z); }
        if (z.owner >= 0 && P.state === 'play') P.teams[z.owner] += dt * 2;
      }
      const col = z.owner === 0 ? '#3d8bff' : z.owner === 1 ? '#ff4b5c' : z.prog > 0 ? '#9cc4ff' : z.prog < 0 ? '#ffa3ab' : '#ffffff';
      z.ring.material.color.set(col); z.dome.material.color.set(col); z.beam.material.color.set(col);
      z.dome.material.opacity = .05 + (z.in[0] + z.in[1] ? .05 + .03 * Math.sin(G.t * 6) : 0); z.ring.rotation.z += dt * .2;
    }
    if (P.me && P.me.alive) for (const z of P.zones) if (Math.hypot(P.me.pos.x - z.p.x, P.me.pos.z - z.p.z) < z.r && Math.abs(P.me.pos.y - z.p.y) < z.r * 1.2) { P.zoneT += dt; if (P.zoneT > 5) { P.zoneT = 0; P.me.score += 10; } }
  },
  botGoal(c, out) {
    const P = PLAY, B = brainOf(c);
    for (const o of P.crafts) if (o.alive && isFoe(c, o) && o.pos.distanceToSquared(c.pos) < 450 * 450) return null;
    if (B.zone === undefined || R() < .002) B.zone = (c.id + (c.persona && c.persona.team > .5 ? 0 : 1)) % P.zones.length;
    let z = P.zones[B.zone];
    const mine = P.zones.filter(x => x.owner !== c.team);
    if (z.owner === c.team && mine.length) { z = mine.reduce((a, x) => x.p.distanceTo(c.pos) < a.p.distanceTo(c.pos) ? x : a); B.zone = P.zones.indexOf(z); }
    const d = Math.hypot(c.pos.x - z.p.x, c.pos.z - z.p.z);
    if (d < z.r * .8) { out.set(-(c.pos.z - z.p.z), 0, c.pos.x - z.p.x).normalize(); out.y = cl((z.p.y - c.pos.y) / 300, -.4, .4); return out.normalize(); }
    return out.copy(z.p).sub(c.pos).normalize();
  },
  over(P) { return P.teams[0] >= P.cfg.scoreLimit || P.teams[1] >= P.cfg.scoreLimit ? 'score' : ''; },
  onKill(v, k) {},
  order: (a, b) => a.team - b.team || b.score - a.score,
};
function zoneCaptured(P, z) {
  for (const c of P.crafts) if (c.alive && c.team === z.owner && Math.hypot(c.pos.x - z.p.x, c.pos.z - z.p.z) < z.r) { c.score += 50; if (c.me) { stat('zonesCap', 1); P.stats.zones++; } }
  const ours = P.me && z.owner === P.me.team;
  if (typeof bigMsg === 'function') bigMsg('ZONE ' + z.name, ours ? 'captured by your team' : 'lost to the enemy', 1.6);
  if (typeof SFX === 'function') SFX('capture');
  if (typeof radio === 'function' && typeof RADIO_LINES !== 'undefined' && R() < .6) radio(ours ? 'Wingmate' : 'Control', pick(RADIO_LINES.zone || ['Zone status changed.']));
  if (P.online && NET.isHost && typeof netZones === 'function') netZones(P);
}
MD.race = {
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
      c.prevPos.copy(c.pos);
      c.raceDist = c.lap * 1000 + c.gate * 10 - Math.min(9.9, c.pos.distanceTo(P.gates[c.gate].p) / 400);
    }
    if (P.me) gatesPaint(P, P.me.gate);
  },
  botGoal(c, out) {
    const P = PLAY; if (c.finished) return null;
    const g = P.gates[c.gate], g2 = P.gates[(c.gate + 1) % P.gates.length], d = c.pos.distanceTo(g.p);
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
  over(P) { const me = P.me; const humans = P.crafts.filter(c => !c.bot || c.me); if (humans.length && humans.every(c => c.finished)) return 'finish'; const done = P.crafts.filter(c => c.finished).length; if (done && P.t - P.firstFinish > 45) return 'time'; return ''; },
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
      if (c.me) { if (typeof bigMsg === 'function') bigMsg(pos === 1 ? '1ST PLACE!' : ordinal(pos) + ' PLACE', 'Time ' + fmtTime(P.t), 2); }
    } else if (c.me && typeof bigMsg === 'function') bigMsg(c.lap === P.laps - 1 ? 'FINAL LAP' : 'LAP ' + (c.lap + 1), '', 1.2);
  }
  if (c.me && typeof radio === 'function' && typeof RADIO_LINES !== 'undefined' && R() < .12) radio('Race control', pick(RADIO_LINES.race || ['Gate clear!']));
}
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');
MD.course = {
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
    const c = P.me, C = P.course; if (C.done) return;
    if (P.state === 'play') C.time += dt;
    if (!c.alive) return;
    const g = P.gates[c.gate];
    if (gatePass(c, g)) courseGate(P, c, 0);
    else for (let j = 1; j <= 2; j++) { const g2 = P.gates[c.gate + j]; if (g2 && gatePass(c, g2)) { C.pen += 5 * j; if (typeof bigMsg === 'function') bigMsg('MISSED GATE', '+' + 5 * j + ' s', 1); c.gate += j; courseGate(P, c, 0); break; } }
    c.prevPos.copy(c.pos);
    gatesPaint(P, c.gate);
  },
  botGoal(c, out) { return c.gate < PLAY.gates.length ? MD.race.botGoal(c, out) : null; },
  spawnFor: gateRespawn,
  canRespawn(c) { return true; },
  extra: c => PLAY.course ? fmtTime(PLAY.course.time + PLAY.course.pen) : '',
  over(P) { return P.course.done ? 'finish' : ''; },
};
function courseGate(P, c) {
  if (typeof SFX === 'function') SFX('gate'); stat('rings', 1); P.stats.rings++;
  c.boost = Math.min(c.spec.boostCap, c.boost + c.spec.boostCap * .2);
  c.gate++;
  if (c.gate >= P.gates.length) {
    const C = P.course, t = C.time + C.pen; C.done = true; C.final = t;
    C.medal = t <= C.medals.gold ? 'gold' : t <= C.medals.silver ? 'silver' : t <= C.medals.bronze ? 'bronze' : '';
    c.score = Math.max(0, Math.round(10000 - t * 40)); C.time = t; C.pen = 0;
    const best = typeof rec === 'function' && rec('course-' + P.map, Math.round(t * 100) / 100, true);
    stat('courses', 1);
    P.endText = 'Time ' + fmtTime(t) + (C.medal ? ' · ' + C.medal.toUpperCase() + ' medal' : '') + (best ? ' · new record!' : '');
  }
}
/* survival: waves of drone squadrons; every player has three lives */
MD.survival = {
  setup(P) { P.wave = 0; P.waveT = 3; P.lives = 3; P.respawnDelay = 3; P.endText = ''; P.drones = 0; for (const c of P.crafts) c.lives = 3; },
  step(P, dt) {
    if (P.online && !NET.isHost) return;
    const foes = P.crafts.filter(c => c.drone && c.alive).length;
    if (P.state !== 'play') return;
    if (!foes && P.waveT <= 0) { P.waveT = 5; if (P.wave > 0) { stat('waves', 1); statMax('bestWave', P.wave); for (const c of P.crafts) if (!c.drone && c.alive) { c.hp = Math.min(c.spec.hp, c.hp + c.spec.hp * .4); c.darts = c.spec.darts; c.score += 200; } if (typeof bigMsg === 'function') bigMsg('WAVE ' + P.wave + ' CLEARED', 'Next wave in 5 s · hull repaired', 2.5); if (typeof SFX === 'function') SFX('wave'); } }
    if (P.waveT > 0) { P.waveT -= dt; if (P.waveT <= 0) survivalWave(P); }
  },
  canRespawn(c) { if (c.drone) return false; if ((c.lives ?? 1) <= 1) { c.lives = 0; c.out = true; return false; } c.lives--; return true; },
  onKill(v, k) { if (v.drone) { v.gone = true; } },
  over(P) { const pilots = P.crafts.filter(c => !c.drone); if (pilots.every(c => !c.alive && (c.lives ?? 0) <= 0 && c.respawnT <= 0)) { P.endText = 'Reached wave ' + P.wave; return 'dead'; } return ''; },
  extra: c => c.drone ? '' : (c.lives ?? 0) + ' lives',
};
function survivalWave(P) {
  P.wave++; const n = Math.min(3 + P.wave + (P.crafts.filter(c => !c.drone).length - 1) * 2, 14);
  const diff = P.wave < 3 ? 'easy' : P.wave < 6 ? 'normal' : P.wave < 10 ? 'hard' : 'expert';
  // remove the last wave's wrecks
  P.crafts = P.crafts.filter(c => { if (c.drone && !c.alive && c.wreckT <= 0) { if (c.obj) { G.scene.remove(c.obj); if (typeof disposeJet === 'function') disposeJet(c.obj); } for (const t of c.trails || []) if (typeof trailKill === 'function') trailKill(t.h); return false; } return true; });
  const pool = JETS.filter(j => j.lvl <= 4 + P.wave * 2);
  for (let i = 0; i < n; i++) {
    const j = pick(pool), c = newCraft({ id: 5000 + P.wave * 20 + i, owner: P.online ? NET.id : 1, name: 'Drone ' + String.fromCharCode(65 + i), jet: j.id, look: { paint: 'p13', engine: 'e4', trail: 't2', cockpit: 'c0', fx: 'f0' }, bot: true, drone: true, team: -1, diff, persona: PERSONAS[1], lvl: P.wave });
    c.spec.hp *= .55 + P.wave * .06; c.hp = c.spec.hp; c.spec.sh *= .5; c.sh = c.spec.sh; c.spec.gunDmg *= .7 + P.wave * .03; c.spec.dartDmg *= .7;
    craftModel(c, 2); P.crafts.push(c);
    const sp = WORLD.spawns[(i * 3 + P.wave) % WORLD.spawns.length]; placeCraft(c, sp); c.invT = 1.5;
  }
  if (typeof bigMsg === 'function') bigMsg('WAVE ' + P.wave, n + ' drones inbound', 2);
  if (typeof SFX === 'function') SFX('wave');
  if (typeof radio === 'function' && typeof RADIO_LINES !== 'undefined') radio('Control', pick(RADIO_LINES.wave || ['New contacts on radar.']));
  if (P.online && typeof netRoster === 'function') netRoster(P);
}
/* tournament: an eight-pilot bracket; three rounds of dogfights (first to 3). The other matches are settled by skill. */
function startTourney(cfg) {
  const names = rng(ri(1, 1e6)).shuffle(BOT_NAMES.slice()).slice(0, 7), diffs = ['easy', 'normal', 'normal', 'hard', 'hard', 'expert', 'expert'];
  const field = [{ name: S.name, me: true, skill: 0 }].concat(names.map((n, i) => ({ name: n, jet: pick(JETS.filter(j => j.lvl <= 8 + i * 4)).id, diff: diffs[i], skill: i + R() })));
  rng(ri(1, 1e6)).shuffle(field);
  const t = { round: 0, field, alive: field.slice(), log: [], over: false, won: false, map: cfg.map };
  return tourneyRound(Object.assign({}, cfg, { mode: 'tourney' }), t);
}
function tourneyRound(cfg, t) {
  // pair up who is left; the player's opponent is the one beside them
  const i = t.alive.findIndex(p => p.me), opp = t.alive[i % 2 === 0 ? i + 1 : i - 1];
  t.opp = opp; t.pairs = []; for (let k = 0; k < t.alive.length; k += 2) t.pairs.push([t.alive[k], t.alive[k + 1]]);
  const maps = MAPS.map(m => m.id), map = cfg.map && t.round === 0 ? cfg.map : maps[(maps.indexOf(cfg.map || maps[0]) + t.round) % maps.length];
  return startMatch(Object.assign({}, cfg, { mode: 'tourney', map, tourney: t, scoreLimit: 3, timeLimit: 240, diff: opp.diff }));
}
MD.tourney = Object.assign({}, MD.ffa, { setup(P) { P.respawnDelay = 2.5; const t = P.tourney; P.endText = ['Quarter-final', 'Semi-final', 'Final'][t.round] + ' vs ' + t.opp.name; if (typeof bigMsg === 'function') bigMsg(['QUARTER-FINAL', 'SEMI-FINAL', 'FINAL'][t.round], 'vs ' + t.opp.name + ' · first to 3', 2.5); } });
function tourneyAfter(P) {
  const t = P.tourney; if (t.settled) return t;
  t.settled = true;
  const won = P.won; const roundName = ['Quarter-final', 'Semi-final', 'Final'][t.round];
  const next = [];
  for (const [a, b] of t.pairs) {
    let w;
    if (a.me || b.me) w = won ? (a.me ? a : b) : (a.me ? b : a);
    else w = (a.skill + R() * 2.5 > b.skill + R() * 2.5) ? a : b;
    next.push(w); t.log.push(roundName + ': ' + w.name + ' beat ' + (w === a ? b.name : a.name));
  }
  t.alive = next;
  if (!won) { t.over = true; t.won = false; t.result = 'Knocked out in the ' + roundName.toLowerCase(); }
  else if (next.length === 1) { t.over = true; t.won = true; t.result = 'Tournament champion!'; stat('tourneyWins', 1); }
  else t.result = 'Through to the ' + (next.length === 4 ? 'semi-final' : 'final');
  if (t.over) stat('tourneys', 1);
  return t;
}
function tourneyNext() {
  if (!PLAY || !PLAY.tourney) return; const t = PLAY.tourney, cfg = Object.assign({}, PLAY.cfg); delete cfg.roster;
  if (t.over) { delete cfg.tourney; return startTourney(cfg); }
  t.round++; t.settled = false; tourneyRound(cfg, t);
}
/* ---------- the tutorial ---------- */
const keyName = code => !code ? '' : code.replace(/^Key/, '').replace(/^Digit/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ShiftLeft', 'Shift').replace('ControlLeft', 'Ctrl').replace('Space', 'Space');
const keyOf = a => keyName((S.set.keys[a] || [])[0]);
function tutSteps() {
  const t = S.set.control === 'touch', m = S.set.control === 'kbm';
  return [
    { txt: t ? 'Drag the stick <b>down</b> to climb and <b>up</b> to dive.' : m ? 'Move the <b>mouse</b> up and down: the jet follows your aim. (Keys work too: <b>' + keyOf('pitchUp') + '</b>/<b>' + keyOf('pitchDown') + '</b>.)' : 'Press <b>' + keyOf('pitchUp') + '</b> to climb and <b>' + keyOf('pitchDown') + '</b> to dive.', ok: P => P.tut.pu > .6 && P.tut.pd > .6 },
    { txt: t ? 'Drag the stick <b>left</b> and <b>right</b> to roll and turn.' : m ? 'Move the mouse <b>left</b> and <b>right</b> to turn. Roll with <b>' + keyOf('rollLeft') + '</b>/<b>' + keyOf('rollRight') + '</b>.' : 'Roll with <b>' + keyOf('rollLeft') + '</b> and <b>' + keyOf('rollRight') + '</b>, then pull up to turn.', ok: P => P.tut.rl > .6 && P.tut.rr > .6 },
    { txt: t ? 'Slide the <b>throttle</b> to speed up and slow down.' : 'Throttle up with <b>' + keyOf('throttleUp') + '</b> and down with <b>' + keyOf('throttleDown') + '</b>' + (m ? ' (or the mouse wheel)' : '') + '.', ok: P => P.tut.tu > .5 && P.tut.td > .5 },
    { txt: t ? 'Hold <b>BOOST</b> for a burst of speed.' : 'Hold <b>' + keyOf('boost') + '</b> to boost.', ok: P => P.tut.bo > 1.5 },
    { txt: 'Fly through the <b>three gold rings</b>.', setup: tutRings, ok: P => P.tut.rings >= 3 },
    { txt: t ? 'Hold <b>FIRE</b> to shoot the practice drone.' : 'Shoot the practice drone: hold <b>' + (m ? 'left mouse' : keyOf('fire')) + '</b>.', setup: P => tutDrone(P, 'bolt'), ok: P => P.tut.boltKill },
    { txt: 'Keep the next drone near your nose until the bracket turns <b>red</b>, then fire a <b>dart</b> (' + (t ? 'DART' : m ? 'right mouse or ' + keyOf('missile') : keyOf('missile')) + ').', setup: P => tutDrone(P, 'dart'), ok: P => P.tut.dartKill },
    { txt: 'Switch to the cockpit view and back (' + (t ? 'CAM' : keyOf('camera')) + ').', ok: P => P.tut.cams >= 2 },
    { txt: 'You are ready, pilot! Training complete.', ok: P => P.tut.endT > 2.5, last: true },
  ];
}
function tutStart(P) {
  P.tut = { i: -1, pu: 0, pd: 0, rl: 0, rr: 0, tu: 0, td: 0, bo: 0, rings: 0, cams: 0, boltKill: false, dartKill: false, endT: 0, steps: tutSteps() };
  P.noGuns = true; P.noDarts = true; P.respawnDelay = 1.5;
  tutNext(P);
}
function tutNext(P) {
  const T = P.tut; T.i++; const st = T.steps[T.i];
  if (!st) { endMatch('tutorial'); return; }
  if (st.setup) st.setup(P);
  if (typeof tutShow === 'function') tutShow(st.txt, (T.i + 1) / T.steps.length, T.i + 1, T.steps.length);
  if (typeof SFX === 'function' && T.i > 0) SFX('ring');
}
function tutStep(P, dt) {
  const T = P.tut; if (!T || T.i < 0) return; const c = P.me, k = c.ctl;
  if (c.pr > .3) T.pu += dt; if (c.pr < -.3) T.pd += dt; if (c.rr > 1) T.rr += dt; if (c.rr < -1) T.rl += dt;
  if (k.thr > .9) T.tu += dt; if (k.thr < .35) T.td += dt; if (c.boosting) T.bo += dt; if (IN.camEdge) T.cams++;
  if (P.gates.length && T.rings < 3) { const g = P.gates[T.rings]; if (gatePass(c, g)) { T.rings++; if (typeof SFX === 'function') SFX('gate'); gatesPaint(P, T.rings); } c.prevPos.copy(c.pos); }
  const st = T.steps[T.i]; if (st.last) T.endT += dt;
  if (st.ok(P)) tutNext(P);
}
function tutRings(P) {
  const c = P.me, f = V1.copy(c.fwd).setY(0).normalize(), list = [];
  for (let i = 0; i < 3; i++) { const p = c.pos.clone().addScaledVector(f, 700 + i * 550); p.y = Math.max(c.pos.y, groundY(p.x, p.z) + 250) + (i - 1) * 60; list.push({ p, yaw: Math.atan2(-f.x, -f.z), pitch: 0, r: 55 }); }
  makeGates(P, list, false); gatesPaint(P, 0); c.prevPos = c.pos.clone();
}
function tutDrone(P, kind) {
  P.noGuns = false; P.noDarts = kind !== 'dart';
  const me = P.me, f = V1.copy(me.fwd).setY(0).normalize();
  const c = newCraft({ id: 900 + (kind === 'dart' ? 1 : 0), owner: 1, name: 'Practice drone', jet: 'j0', look: { paint: 'p5', engine: 'e1', trail: 't2', cockpit: 'c0', fx: 'f0' }, bot: true, drone: true, team: -1, diff: 'easy', persona: PERSONAS[5] });
  c.tutKind = kind; c.spec.gunRate = 0; c.spec.hp = kind === 'dart' ? 40 : 30; c.hp = c.spec.hp; c.spec.sh = 0; c.sh = 0; c.spec.vmax = 95;
  craftModel(c, 2); P.crafts.push(c);
  const p = me.pos.clone().addScaledVector(f, 650); p.y = Math.max(me.pos.y, groundY(p.x, p.z) + 300);
  placeCraft(c, { p, yaw: Math.atan2(-f.x, -f.z) }); c.spd = 90;
  c.ctl.fire = false; c.passive = true;
  P.md = Object.assign({}, P.md, { onKill(v, k) { if (v.tutKind === 'bolt') P.tut.boltKill = true; if (v.tutKind === 'dart' && P.tut.i === 6) P.tut.dartKill = true; if (v.tutKind) setTimeout(() => { if (PLAY === P) { const j = P.crafts.indexOf(v); if (j >= 0) { G.scene.remove(v.obj); P.crafts.splice(j, 1); } } }, 2500); } , canRespawn(c) { return !c.tutKind; } });
}
MD.tutorial = { botGoal(c, out) { if (!c.passive) return null; out.set(Math.sin(G.t * .2 + c.id), 0, Math.cos(G.t * .2 + c.id)); return out; } };
