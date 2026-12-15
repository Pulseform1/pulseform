// Basketball AI. Team-level plans (spacing spots, man-to-man matchups, screens, cuts, switches, help defense)
// plus per-player decisions. AI players only fill in an intent, exactly like a human's controls.
// Difficulty changes reaction time, help defense, contest timing and shot selection, never the dice.
import { clamp, segDist } from '../core/math.js';
import { COURT } from '../data/rulesets.js';
import { HOOPS, stepBall } from '../physics/ball.js';
import { makeChance, contestLevel } from './shooting.js';
import { holder, byId, hoopFor, attackSide, distToHoop, inLane, openness, aiJump, reach, teamPlayers } from './match.js';
import { isThree } from '../data/rulesets.js';

const n = v => (v - 25) / 74;

// spots in hoop-local coordinates: u = distance from the rim toward half court, w = across the court
const SPOTS = {
  1: [],
  2: [[6.2, 5.2]],
  3: [[6.6, 4.8], [1.9, -2.0]],
  4: [[6.6, 4.8], [0.6, -6.8], [1.9, 2.1]],
  5: [[6.4, 5.0], [6.4, -5.0], [0.6, 6.85], [1.9, -2.0]],
};
const EXTRA = { top: [7.9, 0], post: [1.9, 2.0], elbowL: [4.3, 1.9], elbowR: [4.3, -1.9], cornerL: [0.6, 6.85], cornerR: [0.6, -6.85] };
const local = (m, team, u, w) => { const h = hoopFor(m, team); const s = h.side; return { x: s * (COURT.rimX - u), z: w }; };

function moveTo(p, x, z, opts = {}) {
  const it = p.intent, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  const arrive = opts.arrive ?? 0.6;
  if (d < 0.12) { it.mx = 0; it.mz = 0; it.sprint = false; return d; }
  const k = d < arrive ? d / arrive : 1;
  const speedK = opts.walk ? 0.55 : 1;
  it.mx = dx / d * k * speedK; it.mz = dz / d * k * speedK;
  it.sprint = !!opts.sprint && d > 2.5 && p.stamina > 0.3;
  return d;
}
const stop = p => { p.intent.mx = 0; p.intent.mz = 0; p.intent.sprint = false; };

// ---------- team planning ----------
function plan(m, team) { m.tai = m.tai || [{}, {}]; return m.tai[team]; }

export function teamThink(m, team, dt) {
  const T = plan(m, team);
  T.t = (T.t || 0) - dt;
  if (T.t > 0) return;
  T.t = 0.35;
  const mine = teamPlayers(m, team), opp = teamPlayers(m, 1 - team);
  // man-to-man matchups: keep existing, fill gaps by position order / proximity
  T.guard = T.guard || {};
  const taken = new Set();
  for (const p of mine) { const g = T.guard[p.id]; if (g && byId(m, g) && byId(m, g).team !== team && !taken.has(g)) taken.add(g); else delete T.guard[p.id]; }
  for (const p of mine) if (!T.guard[p.id]) {
    let best = null, bs = 1e9;
    for (const o of opp) if (!taken.has(o.id)) { const s = Math.abs(o.slot - p.slot) * 3 + Math.hypot(o.x - p.x, o.z - p.z) * 0.1; if (s < bs) { bs = s; best = o; } }
    if (best) { T.guard[p.id] = best.id; taken.add(best.id); }
  }
  // offense: spacing spots for everyone but the handler
  const h = holder(m);
  if (h && h.team === team) {
    const others = mine.filter(p => p !== h);
    const list = SPOTS[Math.min(5, mine.length)] || [];
    T.spots = T.spots || {};
    // the ball side post flips with the ball
    const pref = p => p.info.position === 'C' ? 3 : p.info.position === 'PF' ? 2 : p.info.position === 'SF' ? 1 : 0;
    const order = [...others].sort((a, b) => pref(a) - pref(b));
    const flip = h.z < 0 ? -1 : 1;
    order.forEach((p, i) => { const s = list[i] || EXTRA.top; let [u, w] = s; if (u < 2.5 && mine.length === 5) w = -Math.abs(w) * flip; T.spots[p.id] = [u, w]; });
    // plays: a screen on the ball, or a cut
    T.playT = (T.playT || 0) - 0.35;
    if (T.playT <= 0 && m.crossed && others.length) {
      T.playT = 3.5 + m.rng() * 3;
      const bigs = others.filter(p => p.info.position === 'C' || p.info.position === 'PF');
      if (m.rng() < 0.55 && m.shotClock > 7) {
        const sc = (bigs.length ? bigs : others)[Math.floor(m.rng() * (bigs.length || others.length))];
        T.screen = { id: sc.id, until: m.time + 3.2, set: false };
      } else {
        const c = others[Math.floor(m.rng() * others.length)];
        T.cut = { id: c.id, until: m.time + 2.2 };
      }
    }
  } else { T.screen = null; T.cut = null; }
}

// ---------- shot value estimates ----------
function shotEV(m, p, atX, atZ, forOpen) {
  const hoop = hoopFor(m, p.team);
  const d = Math.hypot(atX - hoop.x, atZ - hoop.z);
  const three = isThree(m.rules, atX, atZ, hoop.x);
  const type = d < 2.2 ? 'layup' : 'jumper';
  const opp = m.players.filter(o => o.team !== p.team);
  const con = forOpen !== undefined ? forOpen : contestLevel({ ...p, x: atX, z: atZ }, opp, hoop).level;
  const c = makeChance(p, m.rules, { type, dist: d, three, timingMult: 1.05, contest: con, speed: 0, stamina: p.stamina });
  return { ev: c * (three ? 3 : 2), chance: c, three, d };
}

// ---------- predicted rebound spot ----------
function predictBall(m) {
  m.aiCache = m.aiCache || {};
  const c = m.aiCache;
  if (c.t && m.time - c.t < 0.12) return c.p;
  const b = m.ball;
  const sim = { pos: { ...b.pos }, vel: { ...b.vel }, events: [], netKick: [0, 0], spin: 0 };
  let p = { ...b.pos }, best = null, landT = 0;
  const bounds = { x: COURT.halfL + 3, z: COURT.halfW + 3 };
  for (let i = 0; i < 120; i++) {
    stepBall(sim, 1 / 120, bounds); stepBall(sim, 1 / 120, bounds);
    if (sim.vel.y < 0 && sim.pos.y < 2.5 && (!best)) { best = { ...sim.pos }; landT = i / 60; }
    if (best) break;
  }
  c.t = m.time; c.p = best ? { ...best, t: landT } : { ...p, t: 0 };
  return c.p;
}

// ---------- per player ----------
export function aiThink(m, p, dt) {
  const it = p.intent;
  it.shoot = it.shoot && p.action?.type === 'shoot' && !p.action.released ? (p.action.aiRelease === undefined || p.action.t < p.action.aiRelease) : false;
  it.stance = false;
  p.ai.set = false;
  if (p.target && m.phase !== 'live') { const d = moveTo(p, p.target.x, p.target.z, { arrive: 0.8 }); if (d < 0.15) p.facing = p.facing; return; }
  switch (m.phase) {
    case 'jumpball': stop(p); return;
    case 'final': case 'periodBreak': stop(p); return;
    case 'dead': deadThink(m, p); return;
    case 'inbound': inboundThink(m, p); return;
    case 'freethrow': {
      stop(p);
      const ph = m.ph;
      if (ph.shooter === p.id && ph.state === 'ready') {
        if (!p.action && m.phaseT - ph.readyT > 0.9) it.shoot = true;
        else if (p.action?.type === 'shoot' && !p.action.released) it.shoot = p.action.t < p.action.aiRelease;
      }
      return;
    }
  }
  if (p.ai.rebounder) { rebounderThink(m, p); return; }
  const b = m.ball, h = holder(m);
  if (!h) { looseThink(m, p); return; }
  if (h.team === p.team) { if (h === p) handlerThink(m, p, dt); else offBallThink(m, p, h); }
  else defenseThink(m, p, h, dt);
}

function deadThink(m, p) {
  const nx = m.ph.next; if (!nx) { stop(p); return; }
  const offense = nx.team === p.team;
  const team = nx.team;
  // drift toward where the next possession will happen, walking
  const s = attackSide(m, team);
  const x = offense ? -s * 2 + s * (p.slot * 1.2) : s * 2 - s * p.slot;
  moveTo(p, x * 0.5 + p.x * 0.5, p.z * 0.8, { walk: true });
}

function inboundThink(m, p) {
  const ph = m.ph, team = ph.team, s = attackSide(m, team);
  if (p.id === ph.inbounder) { moveTo(p, ph.spot.x, ph.spot.z, { arrive: 0.4, sprint: true }); return; }
  if (p.team === team) {
    const mates = teamPlayers(m, team).filter(o => o.id !== ph.inbounder);
    const primary = mates.sort((a, b) => b.info.attrs.handle - a.info.attrs.handle)[0];
    if (p === primary || p.id === m.userId && p.team === m.userTeam && false) {
      // get open near the inbounder
      const ix = ph.spot.x - Math.sign(ph.spot.x) * (Math.abs(ph.spot.x) > COURT.halfL ? 3.5 : 0) + s * 1.5;
      const iz = Math.abs(ph.spot.x) > COURT.halfL ? -ph.spot.z * 0.6 : ph.spot.z - Math.sign(ph.spot.z) * 3.5;
      moveTo(p, ix + Math.sin(m.time * 1.7 + p.slot) * 0.8, iz, { sprint: true });
    } else {
      const T = plan(m, team), sp = T.spots?.[p.id] || SPOTS[5][p.slot % 4] || [6, 0];
      const pt = local(m, team, sp[0], sp[1]);
      // after a made basket the others run up the floor
      moveTo(p, pt.x, pt.z, { sprint: true });
    }
  } else {
    const T = plan(m, p.team); const man = byId(m, T.guard?.[p.id]);
    const hoop = hoopFor(m, team);
    if (man) { const dx = hoop.x - man.x, dz = hoop.z - man.z, d = Math.hypot(dx, dz) || 1; moveTo(p, man.x + dx / d * 1.4, man.z + dz / d * 1.4, { sprint: d > 6 }); }
    else stop(p);
  }
}

function rebounderThink(m, p) {
  const b = m.ball, user = byId(m, m.userId);
  if (b.holder === p.id) {
    stop(p);
    p.ai.holdT = (p.ai.holdT || 0) + 1 / 120;
    if (p.ai.holdT > 0.45 && user) { p.ai.why = 'reb'; p.intent.pass = true; p.intent.passTo = user.id; p.ai.holdT = 0; }
    return;
  }
  p.ai.holdT = 0;
  if (!b.holder && !(b.shot && !b.shot.resolved && m.time - b.shot.releasedAt < 0.5)) {
    const t = predictBall(m);
    const tx = b.pos.y < 1.5 ? b.pos.x : t.x, tz = b.pos.y < 1.5 ? b.pos.z : t.z;
    moveTo(p, tx, tz, { sprint: true, arrive: 0.3 });
    maybeJumpForBall(m, p);
    return;
  }
  const hoop = hoopFor(m, p.team);
  moveTo(p, hoop.x - hoop.side * 1.2, 1.4, { walk: true });
}

function maybeJumpForBall(m, p) {
  const b = m.ball; if (p.y > 0 || p.action) return;
  const d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z);
  const r = reach(p), jumpH = 0.35 + 0.5 * n(p.info.attrs.vertical);
  if (d < 1.1 && b.vel.y < 0.5 && b.pos.y > r - 0.1 && b.pos.y < r + jumpH + 0.6) aiJump(m, p);
}

function looseThink(m, p) {
  const b = m.ball;
  if (b.pass) {
    if (b.pass.to === p.id) { const t = b.pos; moveTo(p, p.x + (t.x - p.x) * 0.3, p.z + (t.z - p.z) * 0.3, { arrive: 0.5 }); return; }
    // keep running the offense / defense positions
    const pt = byId(m, b.pass.to);
    if (pt && pt.team === p.team) { offBallThink(m, p, pt); return; }
    if (pt) { defenseThink(m, p, pt, 0); // jump the passing lane when close
      const d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z); if (d < 2 && m.rng() < 0.02 * m.diff.smart) moveTo(p, b.pos.x, b.pos.z, { sprint: true });
      return; }
  }
  const shotUp = b.shot && !b.shot.resolved;
  const hoopX = b.shot ? HOOPS[b.shot.hoop] : null;
  // a shot is in the air: box out, crash or get back
  if (shotUp) {
    const shootingTeam = b.shot.team;
    const hoop = HOOPS[b.shot.hoop];
    if (p.team === shootingTeam) {
      const crash = p.info.position === 'C' || p.info.position === 'PF' || n(p.info.attrs.oreb) > 0.6 || p.id === b.shot.shooterId && b.shot.type === 'layup';
      if (crash) moveTo(p, hoop.x - hoop.side * 1.3, p.z > 0 ? 1.2 : -1.2, { sprint: true });
      else { const sp = local(m, p.team, 8.5, p.z * 0.5); moveTo(p, sp.x, sp.z); }
    } else {
      const T = plan(m, p.team), man = byId(m, T.guard?.[p.id]);
      if (man) { const dx = hoop.x - man.x, dz = hoop.z - man.z, d = Math.hypot(dx, dz) || 1; moveTo(p, man.x + dx / d * 0.75, man.z + dz / d * 0.75, { sprint: true, arrive: 0.3 }); p.intent.stance = true; }
    }
    return;
  }
  // loose ball / rebound: the closest two of each team go for it
  const t = predictBall(m);
  const target = b.pos.y < 1.6 ? b.pos : t;
  const mine = teamPlayers(m, p.team).map(o => ({ o, d: Math.hypot(o.x - target.x, o.z - target.z) })).sort((a, c) => a.d - c.d);
  const rank = mine.findIndex(e => e.o === p);
  if (rank <= 1) { moveTo(p, target.x, target.z, { sprint: true, arrive: 0.25 }); maybeJumpForBall(m, p); return; }
  // others: the team that last shot gets back, the other gets ready to run
  const s = attackSide(m, p.team);
  const sp = local(m, p.team, 9 + p.slot, (p.slot - 2) * 2.5);
  moveTo(p, b.missed && b.missed.team === p.team ? sp.x : p.x * 0.7, sp.z);
}

// ----- offense -----
function handlerThink(m, p, dt) {
  const it = p.intent, T = plan(m, p.team), hoop = hoopFor(m, p.team), s = hoop.side, b = m.ball;
  const d = distToHoop(p, hoop);
  // keep the shot going once started
  if (p.action?.type === 'shoot') { it.shoot = p.action.aiRelease === undefined ? false : p.action.t < p.action.aiRelease; stop(p); return; }
  if (p.action) { return; }
  p.ai.decT = (p.ai.decT || 0) - dt;
  const opp = m.players.filter(o => o.team !== p.team);
  // avoid 3 seconds
  if (p.paintT > 2.1 && d > 1.5) { const sp = local(m, p.team, 5.5, p.z > 0 ? 3 : -3); moveTo(p, sp.x, sp.z); return; }
  // bring it up
  if (!m.crossed) {
    const myDef = byId(m, Object.keys(plan(m, 1 - p.team).guard || {}).find(k => plan(m, 1 - p.team).guard[k] === p.id));
    const ahead = opp.filter(o => s * o.x > s * p.x - 0.5).length, mates = teamPlayers(m, p.team).filter(o => s * o.x > s * p.x).length;
    const fastBreak = ahead <= mates && ahead < 2;
    const tgt = fastBreak ? { x: hoop.x - s * 1.5, z: 0 } : local(m, p.team, 8, p.z * 0.4);
    moveTo(p, tgt.x, tgt.z, { sprint: fastBreak || m.backcourtT > m.rules.backcourtSeconds * 0.5 });
    p.ai.drive = fastBreak ? m.time + 2 : 0;
    return;
  }
  // driving
  if (p.ai.drive > m.time) {
    if (d < (p.info.attrs.dunk > 60 ? 2.3 : 2.0)) { it.shoot = true; stop(p); return; }
    // help came: kick it out
    const blocker = opp.find(o => segDist(o.x, o.z, p.x, p.z, hoop.x, hoop.z).d < 0.8 && distToHoop(o, hoop) < d - 0.4 && Math.hypot(o.x - p.x, o.z - p.z) < 2);
    if (blocker && p.ai.decT <= 0) {
      p.ai.decT = m.diff.react;
      const kick = bestPass(m, p);
      if (kick && kick.ev > 1.05 && m.rng() < 0.55) { p.ai.why = 'kick'; it.pass = true; it.passTo = kick.p.id; p.ai.drive = 0; return; }
      if (d < 4.5) { it.shoot = true; return; } // floater
    }
    moveTo(p, hoop.x - s * 0.6, hoop.z * 0, { sprint: true });
    return;
  }
  if (p.ai.decT > 0) { holdBall(m, p, T, hoop); return; }
  p.ai.decT = m.diff.react * (1.1 - 0.4 * n(p.info.attrs.iq)) + m.rng() * 0.15;
  const held = m.time - p.catchT;
  const me = shotEV(m, p, p.x, p.z);
  const sc = m.rules.shotClock ? m.shotClock : 24;
  const urgency = sc < 4 || (m.clock < 4 && m.clock < sc);
  let tend = p.info.tend || { shoot3: 0.5, drive: 0.5, pass: 0.5 };
  const want = me.ev * (me.three ? 0.62 + 0.42 * tend.shoot3 : 1);
  const threshold = (0.92 + 0.22 * m.diff.shotIQ) * clamp(sc / 12, 0.45, 1) * (held < 0.5 ? 1.15 : 1);
  if (urgency) { it.shoot = true; return; }
  if (want > threshold && (held > 0.25 || me.chance > 0.45)) { it.shoot = true; return; }
  // pass?
  const bp = bestPass(m, p);
  const userCalling = bp && bp.p.id === m.userId && bp.p.callT > m.time - 1.5;
  if (bp && (bp.ev > want + 0.4 + (0.5 - tend.pass) * 0.25 && held > 0.9 || userCalling && bp.open > 0.35 && held > 0.3)) { p.ai.why = 'better'; it.pass = true; it.passTo = bp.p.id; return; }
  // drive?
  const laneOpen = !opp.some(o => segDist(o.x, o.z, p.x, p.z, hoop.x, hoop.z).d < 1.1 && distToHoop(o, hoop) < d);
  if (laneOpen && d < 10 && m.rng() < 0.35 + 0.6 * tend.drive) { p.ai.drive = m.time + 2.5; return; }
  // dribble move to create space
  const def = opp.reduce((a, o) => { const dd = Math.hypot(o.x - p.x, o.z - p.z); return dd < a.d ? { o, d: dd } : a; }, { o: null, d: 9 });
  if (def.o && def.d < 1.5 && m.rng() < 0.25 + 0.35 * n(p.info.attrs.handle)) {
    const r = m.rng();
    it.move = r < 0.35 ? 'cross' : r < 0.55 ? 'spin' : 'auto';
    if (it.move === 'auto') { const away = local(m, p.team, d + 2, p.z); it.mx = (away.x - p.x); it.mz = 0; }
    p.ai.drive = m.time + 1.2 + (def.o.action?.type === 'stumble' ? 1 : 0);
    return;
  }
  // swing it to keep the defense moving
  if (bp && held > 3.5 && bp.ev > 0.7 && m.rng() < 0.3) { p.ai.why = 'swing'; it.pass = true; it.passTo = bp.p.id; return; }
  holdBall(m, p, T, hoop);
}
function holdBall(m, p, T, hoop) {
  // use a screen if one is set, otherwise work toward the top / wing
  const sc = T.screen && byId(m, T.screen.id);
  if (sc && T.screen.set && m.time < T.screen.until) {
    const side = Math.sign(sc.z - p.z) || 1;
    moveTo(p, sc.x - hoop.side * 0.8, sc.z + side * 1.0, { sprint: true });
    if (Math.hypot(sc.x - p.x, sc.z - p.z) < 1.3) { p.ai.drive = m.time + 1.6; T.screen.used = true; }
    return;
  }
  p.ai.wander = (p.ai.wander || 0) + 1 / 120;
  const base = p.ai.homeU ?? 7.6, w = Math.sin(p.ai.wander * 0.6 + p.slot) * 3;
  const pt = local(m, p.team, base, w);
  moveTo(p, pt.x, pt.z, { arrive: 1.2 });
  p.intent.mx *= 0.7; p.intent.mz *= 0.7;
}
function bestPass(m, p) {
  let best = null;
  const opp = m.players.filter(o => o.team !== p.team);
  for (const o of m.players) {
    if (o.team !== p.team || o === p) continue;
    // passing lane risk: defenders close to the line
    let risk = 0;
    for (const d of opp) { const sd = segDist(d.x, d.z, p.x, p.z, o.x, o.z); if (sd.t > 0.1 && sd.t < 0.95) risk += clamp(1 - sd.d / 1.2, 0, 1) * (0.5 + n(d.info.attrs.steal)); }
    const e = shotEV(m, o, o.x, o.z);
    const open = openness(m, o);
    const ev = e.ev * (0.9 + 0.1 * n(o.info.attrs.iq)) - risk * 0.8 + (o.ai.open ? 0.1 : 0);
    if (!best || ev > best.ev) best = { p: o, ev, open };
  }
  return best;
}

function offBallThink(m, p, h) {
  const T = plan(m, p.team), hoop = hoopFor(m, p.team);
  const b = m.ball;
  if (b.pass && b.pass.to === p.id) { moveTo(p, b.pos.x, b.pos.z, { arrive: 0.6 }); return; }
  // contextual indicator: am I open?
  p.ai.open = openness(m, p) > 0.55 && distToHoop(p, hoop) < 8.5;
  if (p.paintT > 1.9) { const sp = local(m, p.team, 5.2, p.z > 0 ? 4 : -4); moveTo(p, sp.x, sp.z); return; }
  if (!m.crossed) {
    const sp = T.spots?.[p.id] || [6, 0]; const pt = local(m, p.team, sp[0], sp[1]);
    moveTo(p, pt.x, pt.z, { sprint: true }); return;
  }
  // screen on the ball
  if (T.screen && T.screen.id === p.id && m.time < T.screen.until) {
    const defT = plan(m, 1 - p.team), dId = Object.keys(defT.guard || {}).find(k => defT.guard[k] === h.id), dd = dId && byId(m, dId);
    if (dd && !T.screen.used) {
      const tx = hoop.x - dd.x, tz = hoop.z - dd.z, tl = Math.hypot(tx, tz) || 1;
      const side = h.z > 0 ? -1 : 1;
      const sx = dd.x - tz / tl * 0.7 * side + tx / tl * 0.2, sz = dd.z + tx / tl * 0.7 * side + tz / tl * 0.2;
      const dist = moveTo(p, sx, sz, { sprint: true, arrive: 0.4 });
      if (dist < 0.5) { T.screen.set = true; p.ai.set = true; stop(p); p.facing = Math.atan2(dd.x - p.x, dd.z - p.z); }
      return;
    }
    // roll to the rim
    moveTo(p, hoop.x - hoop.side * 1.4, p.z > 0 ? 0.8 : -0.8, { sprint: true });
    return;
  }
  // cut
  if (T.cut && T.cut.id === p.id && m.time < T.cut.until) { moveTo(p, hoop.x - hoop.side * 1.1, p.z > 0 ? 0.6 : -0.6, { sprint: true }); return; }
  const sp = T.spots?.[p.id] || [6.5, (p.slot - 2) * 3];
  const pt = local(m, p.team, sp[0], sp[1]);
  // small jab movements to stay alive, and relocate away from the ball if crowded
  const t = m.time * 0.7 + p.slot * 2;
  moveTo(p, pt.x + Math.sin(t) * 0.5, pt.z + Math.cos(t * 1.3) * 0.5, { arrive: 1 });
}

// ----- defense -----
function defenseThink(m, p, h, dt) {
  const it = p.intent, T = plan(m, p.team), hoop = hoopFor(m, 1 - p.team);
  let man = byId(m, T.guard?.[p.id]);
  if (!man) { stop(p); return; }
  // switch on a screen: if the screener is holding me off the ball handler, swap with the screener's defender
  if (man === h && p.ai.blockedT > m.time - 0.2) {
    const blocker = byId(m, p.ai.blockedBy);
    if (blocker && blocker.team !== p.team && blocker !== h && m.time > (p.ai.switchCd || 0)) {
      p.ai.switchCd = m.time + 2.5;
      if (m.rng() < 0.35 + 0.4 * m.diff.smart) {
      const other = Object.keys(T.guard).find(k => T.guard[k] === blocker.id);
      if (other) { T.guard[other] = h.id; T.guard[p.id] = blocker.id; man = blocker; m.events.push({ type: 'switch', t: m.time, id: p.id }); }
      }
    }
  }
  // close out and contest shots
  const ha = h.action;
  if (ha && ha.type === 'shoot' && !ha.released) {
    const dh = Math.hypot(h.x - p.x, h.z - p.z);
    const closest = m.players.filter(o => o.team === p.team).every(o => o === p || Math.hypot(h.x - o.x, h.z - o.z) >= dh - 0.01);
    if ((man === h || closest) && dh < 3.2) {
      if (p.ai.cFor !== ha) { p.ai.cFor = ha; p.ai.cDelay = m.rng() * 0.14 + (1 - m.diff.contest) * 0.18 - n(p.info.attrs.iq) * 0.05; }
      moveTo(p, h.x, h.z, { sprint: true, arrive: 0.9 });
      it.stance = false;
      const jumpLead = 0.28;
      if (dh < 1.8 && ha.t >= Math.max(0.05, (ha.aiRelease ?? ha.peak) - jumpLead + p.ai.cDelay)) aiJump(m, p, 'contest');
      return;
    }
  }
  const b = m.ball;
  const ballX = b.pos.x, ballZ = b.pos.z;
  const mx = hoop.x - man.x, mz = hoop.z - man.z, ml = Math.hypot(mx, mz) || 1;
  let tx, tz;
  if (man === h) {
    const quick = n(man.info.attrs.speed) - n(p.info.attrs.speed);
    let gap = 1.1 + clamp(quick, 0, 0.3) + (ml > 9.5 ? 0.9 : 0) - (n(man.info.attrs.three) > 0.65 && ml < 9 ? 0.25 : 0);
    // a dangerous scorer gets pressured a bit more on harder levels
    tx = man.x + mx / ml * gap; tz = man.z + mz / ml * gap;
    it.stance = Math.hypot(man.x - p.x, man.z - p.z) < 2.6;
    // steal attempts
    p.ai.stealT = (p.ai.stealT || 0) - dt;
    const dm = Math.hypot(man.x - p.x, man.z - p.z);
    if (dm < 1.25 && p.ai.stealT <= 0 && !p.action) {
      p.ai.stealT = 0.5 + m.rng() * 0.8;
      const exposed = (man.action?.type === 'move' ? 0.25 : 0) + (1 - n(man.info.attrs.handle)) * 0.25;
      const want = 0.03 + 0.12 * n(p.info.attrs.steal) * (exposed * m.diff.smart * 2 + 0.3) + (1 - m.diff.smart) * 0.04;
      if (m.rng() < want) it.steal = true;
    }
  } else {
    const bx = ballX - man.x, bz = ballZ - man.z, bl = Math.hypot(bx, bz) || 1;
    const help = clamp((bl - 5) / 6, 0, 1) * m.diff.help;
    // deny one pass away, sag toward the lane on the help side
    const deny = { x: man.x + mx / ml * 1.2 + bx / bl * 0.6, z: man.z + mz / ml * 1.2 + bz / bl * 0.6 };
    const lane = { x: hoop.x - hoop.side * 2.5, z: clamp(ballZ * 0.3, -2, 2) };
    tx = deny.x + (lane.x - deny.x) * help * 0.55; tz = deny.z + (lane.z - deny.z) * help * 0.55;
    // help on a drive: the handler beat his man and is heading to the rim
    const hd = distToHoop(h, hoop);
    const hisDef = Object.keys(T.guard).find(k => T.guard[k] === h.id), hdObj = hisDef && byId(m, hisDef);
    const beaten = hdObj && (distToHoop(hdObj, hoop) > hd + 0.4 || hdObj.action?.type === 'stumble');
    if (beaten && hd < 6.5 && !T.helper || T.helper === p.id && beaten) {
      const myD = Math.hypot(h.x - p.x, h.z - p.z);
      const iAmClosest = m.players.filter(o => o.team === p.team && o !== hdObj).every(o => o === p || Math.hypot(h.x - o.x, h.z - o.z) >= myD);
      if (iAmClosest && m.rng() < m.diff.help + 0.1) {
        T.helper = p.id; T.helperUntil = m.time + 1.5;
        const hx = hoop.x - h.x, hz = hoop.z - h.z, hl = Math.hypot(hx, hz) || 1;
        tx = h.x + hx / hl * 1.2; tz = h.z + hz / hl * 1.2; it.stance = true;
        moveTo(p, tx, tz, { sprint: true, arrive: 0.4 }); p.ai.set = true; return;
      }
    }
    if (T.helper && m.time > (T.helperUntil || 0)) T.helper = null;
    // double team a hot human scorer on harder levels
    if (h.team === m.userTeam && h.id === m.userId && m.diff.smart >= 0.8 && h.stats.pts >= 12 && hd < 8) {
      const second = m.players.filter(o => o.team === p.team && T.guard[o.id] !== h.id).sort((a, c) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(c.x - h.x, c.z - h.z))[0];
      if (second === p && bl > 3) {
        const hx = hoop.x - h.x, hz = hoop.z - h.z, hl = Math.hypot(hx, hz) || 1;
        tx = h.x + hx / hl * 0.9 - hz / hl * 0.9; tz = h.z + hz / hl * 0.9 + hx / hl * 0.9;
        if (!p.ai.doubling) { p.ai.doubling = true; m.events.push({ type: 'doubleTeam', t: m.time, id: h.id }); }
        moveTo(p, tx, tz, { sprint: true }); it.stance = true; return;
      }
    }
    p.ai.doubling = false;
  }
  // don't camp in the lane (defensive three seconds)
  if (p.defPaintT > 2.2) { tx = man.x; tz = man.z; }
  const far = Math.hypot(tx - p.x, tz - p.z);
  moveTo(p, tx, tz, { sprint: far > 3, arrive: 0.5 });
  if (far < 0.8) p.ai.set = true;
}
