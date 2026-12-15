// The match simulation: players, ball handling, the rules engine, clocks, fouls, violations and stats.
// It has no rendering or DOM code. Every player (human or AI) acts only through an "intent" object, so the same
// code can later run on an authoritative server with player inputs sent over the network (see ROADMAP.md, Phase 4).
import { clamp, len, wrapAngle, turnToward, segDist } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { COURT, isThree } from '../data/rulesets.js';
import { makeBall, stepBall, HOOPS, solveLaunch, solveTimed, previewShot } from '../physics/ball.js';
import { SHOT_TYPES, chooseShotType, releaseWindow, timingGrade, makeChance, contestLevel, contestLabel } from './shooting.js';
import { aiThink, teamThink } from './ai.js';
import { makeGrade, gradeEvent } from './grade.js';

export const DT = 1 / 120;
const GRAV = 9.81;
const n = v => (v - 25) / 74;
export const DIFFICULTY = {
  rookie:  { id: 'rookie', label: 'Rookie', react: 0.5, help: 0.25, contest: 0.55, smart: 0.25, shotIQ: 0.4 },
  pro:     { id: 'pro', label: 'Pro', react: 0.34, help: 0.55, contest: 0.75, smart: 0.55, shotIQ: 0.65 },
  allstar: { id: 'allstar', label: 'All-Star', react: 0.24, help: 0.8, contest: 0.9, smart: 0.8, shotIQ: 0.85 },
  legend:  { id: 'legend', label: 'Legend', react: 0.16, help: 0.95, contest: 1.0, smart: 1.0, shotIQ: 1.0 },
};

export const blankIntent = () => ({ mx: 0, mz: 0, sprint: false, stance: false, shoot: false, pass: false, lob: false, move: null, steal: false, jump: false, callPass: false, passTo: null });
const blankStats = () => ({ pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, reb: 0, oreb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0, sec: 0 });

function makePlayer(info, team, slot) {
  return {
    id: info.id, info, team, slot, x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0, facing: 0, stamina: 1,
    stance: false, sprinting: false, action: null, dribbleHand: 1, dribbleU: 0, moveChain: 0, lastMoveT: -9,
    stealCd: 0, stealSpam: 0, lastStealT: -9, paintT: 0, defPaintT: 0, catchT: -9, lastStepbackT: -9, lastSqueak: 0,
    intent: blankIntent(), prevShoot: false, ai: { thinkT: Math.random() * 0.3 }, stats: blankStats(), target: null, fouledOut: false,
    moveSpeed: 0, callT: -9,
  };
}

export function createMatch(opts) {
  const rules = { ...opts.rules };
  if (opts.periodMinutes) rules.periodMinutes = opts.periodMinutes;
  const m = {
    mode: opts.mode || 'quick', rules, diff: DIFFICULTY[opts.difficulty] || DIFFICULTY.pro, rng: makeRng(opts.seed || (Date.now() & 0xffffff)),
    teams: opts.teams.map((t, i) => ({ info: t.team, idx: i, score: 0, fouls: 0, bench: (t.bench || []).slice(), periodScores: [], moveSeen: {}, timeouts: 0 })),
    players: [], ball: makeBall(), time: 0, phase: 'jumpball', phaseT: 0, ph: {}, period: 1,
    clock: rules.periodMinutes * 60, shotClock: rules.shotClock, possession: -1, arrow: 0, crossed: false, backcourtT: 0,
    userTeam: opts.userTeam ?? 0, userId: null, autoSwitch: opts.autoSwitch !== false, lockUser: !!opts.lockUser, events: [], log: [], lastScoreT: -9,
    winner: -1, run: { team: -1, pts: 0 }, practice: opts.mode === 'practice' ? { makes: 0, attempts: 0, streak: 0, best: 0, zones: {} } : null,
    beginner: !!rules.simplified,
  };
  opts.teams.forEach((t, ti) => t.lineup.forEach((info, i) => m.players.push(makePlayer(info, ti, i))));
  m.grade = makeGrade();
  if (m.mode === 'practice') setupPractice(m); else setupJumpBall(m);
  const u = m.players.find(p => p.team === m.userTeam);
  m.userId = opts.userPlayerId && m.players.some(p => p.id === opts.userPlayerId) ? opts.userPlayerId : u?.id;
  return m;
}

// ---------- helpers ----------
export const byId = (m, id) => m.players.find(p => p.id === id);
export const holder = m => m.ball.holder ? byId(m, m.ball.holder) : null;
export const teamPlayers = (m, t) => m.players.filter(p => p.team === t);
// which way a team attacks this period: +1 toward +x, -1 toward -x (teams switch baskets at halftime)
export function attackSide(m, team) {
  const half = m.rules.periods === 2 ? 1 : 2;
  const swapped = m.period > half && m.period <= m.rules.periods ? 1 : 0;
  const ot = m.period > m.rules.periods ? 1 : 0; // overtime keeps second-half baskets
  const s = (swapped || ot) ? -1 : 1;
  return team === 0 ? s : -s;
}
export const hoopFor = (m, team) => HOOPS[attackSide(m, team) > 0 ? 1 : 0];
export const hoopIndexFor = (m, team) => (attackSide(m, team) > 0 ? 1 : 0);
export const distToHoop = (p, hoop) => Math.hypot(p.x - hoop.x, p.z - hoop.z);
const inFrontcourt = (m, team, x) => Math.sign(x) === attackSide(m, team) || Math.abs(x) < 0.01;
export function inLane(m, team, p) {
  const s = attackSide(m, team), hw = m.rules.laneWidth / 2;
  return Math.abs(p.z) < hw && s * p.x > COURT.halfL - (COURT.boardFromBaseline + COURT.ftFromBoard) && s * p.x < COURT.halfL;
}
function emit(m, type, data = {}) { m.events.push({ type, t: m.time, ...data }); }
function say(m, text, tone = '') { emit(m, 'commentary', { text, tone }); }

function setPhase(m, phase, ph = {}) { m.phase = phase; m.phaseT = 0; m.ph = ph; }

function placeAt(p, x, z, facing) { p.x = x; p.z = z; p.vx = p.vz = 0; p.y = 0; p.vy = 0; p.action = null; if (facing !== undefined) p.facing = facing; }

function setupJumpBall(m) {
  const t0 = teamPlayers(m, 0), t1 = teamPlayers(m, 1);
  const spots = [[0.75, 0], [3.5, 3.2], [3.5, -3.2], [5.5, 1.5], [5.5, -4.6]];
  for (const [team, list] of [[0, t0], [1, t1]]) {
    const s = -attackSide(m, team); // stand in the half you defend
    const ordered = [...list].sort((a, b) => b.info.height - a.info.height); // tallest jumps
    ordered.forEach((p, i) => { const [u, w] = spots[i] || [6, 0]; placeAt(p, s * u, w * (team ? -1 : 1), Math.atan2(-s, 0)); });
  }
  const b = m.ball; b.holder = null; b.inFlight = false; b.shot = null; b.pass = null;
  b.pos = { x: 0, y: 1.6, z: 0 }; b.vel = { x: 0, y: 0, z: 0 };
  setPhase(m, 'jumpball', { tossed: false, jumpers: [t0, t1].map(l => [...l].sort((a, b) => b.info.height - a.info.height)[0].id) });
  m.possession = -1;
}

function setupPractice(m) {
  const me = teamPlayers(m, m.userTeam)[0], reb = teamPlayers(m, m.userTeam)[1];
  const hoop = hoopFor(m, m.userTeam);
  placeAt(me, hoop.x - Math.sign(hoop.x) * 6, 0, Math.atan2(Math.sign(hoop.x), 0));
  if (reb) { placeAt(reb, hoop.x - Math.sign(hoop.x) * 1.5, 1.2); reb.ai.rebounder = true; }
  giveBall(m, me, { silent: true });
  setPhase(m, 'live');
  m.clock = Infinity; m.shotClock = 0;
}

// ---------- possession ----------
function giveBall(m, p, opts = {}) {
  const b = m.ball, prevTeam = m.possession;
  b.holder = p.id; b.inFlight = false; b.pass = null; b.lastTouchTeam = p.team; b.lastTouchId = p.id;
  p.catchT = m.time; p.dribbleU = 0.05; p.moveChain = 0;
  if (p.action && p.action.type !== 'shoot') p.action = null;
  // rebound credit
  if (b.missed && !opts.silent) {
    const off = b.missed.team === p.team;
    p.stats.reb++; if (off) p.stats.oreb++;
    emit(m, 'rebound', { id: p.id, team: p.team, off });
    gradeEvent(m, p, off ? 'oreb' : 'reb');
    b.missed = null;
  }
  if (b.looseFrom && !opts.silent) {
    // steal credit (ball knocked loose then recovered by the stealing team)
    const lf = b.looseFrom;
    if (lf.team !== p.team && m.time - lf.t < 3) {
      const st = byId(m, lf.by), victim = byId(m, lf.victim);
      if (st && st.team === p.team) { st.stats.stl++; emit(m, 'steal', { id: st.id, victim: lf.victim }); gradeEvent(m, st, 'steal'); }
      if (victim) { victim.stats.tov++; gradeEvent(m, victim, 'turnover'); }
    }
    b.looseFrom = null;
  }
  if (prevTeam !== p.team) {
    m.possession = p.team; m.shotClock = m.rules.shotClock; m.crossed = inFrontcourt(m, p.team, p.x) && m.phase === 'live'; m.backcourtT = 0;
    m.teams[p.team].possStart = m.time;
    if (m.mode !== 'practice' && m.phase === 'live' && prevTeam >= 0) emit(m, 'possession', { team: p.team });
  } else if (b.rimTouched) {
    if (m.rules.shotClock) m.shotClock = Math.max(m.shotClock, m.rules.offReboundReset);
  }
  b.rimTouched = false; b.shot = null;
  if (m.phase === 'inbound' && m.ph.passed) { setPhase(m, 'live'); }
  // control follows the ball for the human team
  if (m.autoSwitch && p.team === m.userTeam && !opts.keepUser) m.userId = p.id;
}

function looseBall(m, vx, vy, vz, from) {
  const b = m.ball, h = from;
  b.holder = null; b.inFlight = false; b.pass = null;
  b.vel = { x: vx, y: vy, z: vz };
  if (h) { b.lastTouchTeam = h.team; b.lastTouchId = h.id; }
}

// ---------- the main step ----------
export function stepMatch(m, dt = DT) {
  m.time += dt; m.phaseT += dt;
  // AI thinking (teams first, then each AI player fills in its intent)
  for (let t = 0; t < 2; t++) teamThink(m, t, dt);
  for (const p of m.players) if (p.id !== m.userId || m.phase !== 'live' && m.phase !== 'freethrow' || isForcedAI(m, p)) aiThink(m, p, dt);
  for (const p of m.players) updatePlayer(m, p, dt);
  collidePlayers(m, dt);
  updateBall(m, dt);
  updateRules(m, dt);
  // clear one-shot inputs
  for (const p of m.players) { const it = p.intent; it.pass = it.lob = it.steal = it.jump = it.callPass = false; it.move = null; it.passTo = null; }
}
function isForcedAI(m, p) { return m.phase === 'freethrow' && m.ph.shooter !== p.id; }

// ---------- players ----------
function maxSpeed(p, sprint) {
  const sp = n(p.info.attrs.speed);
  const tired = clamp(p.stamina / 0.35, 0.55, 1);
  let v = sprint ? (6.0 + 2.2 * sp) * tired : 4.1 + 1.0 * sp;
  if (p.id && p._hasBall) v *= 0.92 - 0.06 * (1 - n(p.info.attrs.handle));
  return v;
}

function updatePlayer(m, p, dt) {
  const it = p.intent, b = m.ball;
  p._hasBall = b.holder === p.id;
  p.stats.sec += m.phase === 'live' ? dt : 0;
  if (p.stealCd > 0) p.stealCd -= dt;
  p.stealSpam = Math.max(0, p.stealSpam - dt * 0.6);

  // start actions from the intent
  const free = !p.action || p.action.type === 'celebrate';
  const live = m.phase === 'live' || (m.phase === 'freethrow' && m.ph.shooter === p.id && m.ph.state === 'ready');
  if (live && free && p.y === 0) {
    if (p._hasBall) {
      if (it.shoot && !p.prevShoot) startShot(m, p);
      else if ((it.pass || it.lob) && m.phase === 'live') startPass(m, p, it.lob, it.passTo);
      else if (it.move && m.phase === 'live') startMove(m, p, it.move);
    } else if (m.phase === 'live') {
      if (it.steal && p.stealCd <= 0) startSteal(m, p);
      else if (it.jump) {
        const sh = holder(m);
        if (sh && sh.team !== p.team && sh.action?.type === 'shoot' && !sh.action.released && Math.hypot(sh.x - p.x, sh.z - p.z) < 2.4) {
          const dx = sh.x - p.x, dz = sh.z - p.z, d = Math.hypot(dx, dz) || 1;
          p.vx += dx / d * 2.2; p.vz += dz / d * 2.2; // lunge at the shooter, hand up
          startJump(m, p, 'contest');
          if (p.id === m.userId) emit(m, 'userContest', { id: p.id });
        } else startJump(m, p, 'jump');
      }
      if (it.callPass && p.team === m.possession) { p.callT = m.time; emit(m, 'callPass', { id: p.id }); }
    }
  }
  p.prevShoot = it.shoot;

  // movement
  let mx = it.mx, mz = it.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  p.stance = !!it.stance && !p._hasBall;
  p.sprinting = !!it.sprint && ml > 0.2 && p.stamina > 0.05 && !p.stance;
  let cap = maxSpeed(p, p.sprinting);
  // defensive stance: a bit slower than running but quick side to side (better perimeter defenders slide faster)
  let accel = 9 + 9 * n(p.info.attrs.accel);
  if (p.stance) { cap *= 0.8 + 0.12 * n(p.info.attrs.perimD); accel *= 1.35; }
  const a = p.action;
  if (a) {
    a.t += dt;
    switch (a.type) {
      case 'shoot': updateShot(m, p, a, dt); if (a.lockMove) { cap = a.drift ?? 0; if (a.driftDir) { mx = a.driftDir.x; mz = a.driftDir.z; } } break;
      case 'pass': if (a.t >= a.release && !a.done) releasePass(m, p, a); cap *= 0.5; if (a.t > a.release + 0.15) p.action = null; break;
      case 'move': updateMove(m, p, a, dt); if (a.burstDir && a.t > a.dur * 0.35) { mx = a.burstDir.x; mz = a.burstDir.z; cap *= a.burst; accel *= 1.6; } else { cap *= a.slow; } if (a.t >= a.dur) p.action = null; break;
      case 'steal': cap *= 0.5; if (!a.done && a.t >= 0.14) resolveSteal(m, p, a); if (a.t >= 0.36) p.action = null; break;
      case 'jump': case 'contest': cap *= 0.3; if (a.t > 0.12 && p.y === 0 && a.t > 0.3) p.action = null; break;
      case 'stumble': cap *= a.slow; if (a.t >= a.dur) p.action = null; break;
      case 'celebrate': if (a.t >= a.dur) p.action = null; break;
      case 'dunkHang': cap = 0; mx = mz = 0; if (a.t >= a.dur) p.action = null; break;
    }
  }
  if (m.phase !== 'live' && m.phase !== 'freethrow' && !p.target) cap = Math.min(cap, 3.5);

  const tvx = mx * cap, tvz = mz * cap;
  const dvx = tvx - p.vx, dvz = tvz - p.vz, dl = Math.hypot(dvx, dvz);
  const step = accel * dt * (p.y > 0 ? 0.15 : 1);
  if (dl <= step) { p.vx = tvx; p.vz = tvz; } else { p.vx += dvx / dl * step; p.vz += dvz / dl * step; }
  // sharp cuts squeak
  const sp = Math.hypot(p.vx, p.vz);
  if (sp > 3.5 && dl > 6 && m.time - p.lastSqueak > 0.45) { p.lastSqueak = m.time; emit(m, 'squeak', { id: p.id }); }
  p.x += p.vx * dt; p.z += p.vz * dt; p.moveSpeed = sp;
  // jumping
  if (p.y > 0 || p.vy > 0) { p.vy -= GRAV * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; emit(m, 'land', { id: p.id, hard: true }); } }
  // keep in the building
  p.x = clamp(p.x, -COURT.halfL - 2.2, COURT.halfL + 2.2); p.z = clamp(p.z, -COURT.halfW - 2.2, COURT.halfW + 2.2);
  // facing
  let face = null;
  if (a && a.face !== undefined) face = a.face;
  else if (p.stance) { const h = holder(m); const tgt = h && h.team !== p.team ? h : null; if (tgt) face = Math.atan2(tgt.x - p.x, tgt.z - p.z); }
  if (face === null && sp > 0.4) face = Math.atan2(p.vx, p.vz);
  if (face === null && !p._hasBall) { const bp = m.ball.pos; face = Math.atan2(bp.x - p.x, bp.z - p.z); }
  if (face !== null) p.facing = turnToward(p.facing, face, (p._hasBall ? 9 : 12) * dt);
  // stamina
  const st = n(p.info.attrs.stamina);
  if (p.sprinting && sp > 4) p.stamina -= dt * 0.055 * (1.35 - 0.6 * st);
  else if (sp > 3) p.stamina += dt * 0.008;
  else p.stamina += dt * (0.03 + 0.02 * st);
  if (m.phase !== 'live') p.stamina += dt * 0.02;
  p.stamina = clamp(p.stamina, 0, 1);
  // dribble cycle
  if (p._hasBall && (!a || a.type === 'move')) {
    const rate = 1.7 + sp * 0.22 + (a?.type === 'move' ? 1.2 : 0);
    const before = p.dribbleU; p.dribbleU = (p.dribbleU + dt * rate) % 1;
    if (before < 0.5 && p.dribbleU >= 0.5) emit(m, 'dribble', { id: p.id });
  }
  // stepping out of bounds with the ball
  if (p._hasBall && m.phase === 'live' && m.mode !== 'practice' && (Math.abs(p.x) > COURT.halfL + 0.02 || Math.abs(p.z) > COURT.halfW + 0.02)) {
    m.oobLog && m.oobLog.push({ stepped: true, x: p.x, z: p.z });
    violation(m, p.team, 'Out of bounds', p, { x: p.x, z: p.z });
  }
}

// ----- shooting -----
function startShot(m, p) {
  const hoop = hoopFor(m, p.team), d = distToHoop(p, hoop);
  const sp = Math.hypot(p.vx, p.vz);
  const toR = { x: (hoop.x - p.x) / (d || 1), z: (hoop.z - p.z) / (d || 1) };
  const towardRim = sp > 0.3 ? (p.vx * toR.x + p.vz * toR.z) / sp : 0;
  const type = chooseShotType(p, { freeThrow: m.phase === 'freethrow', distToRim: d, speed: sp, towardRim, sprinting: p.sprinting,
    recentStepback: m.time - p.lastStepbackT < 0.5, recentCatch: m.time - p.catchT < 0.9 });
  const T = SHOT_TYPES[type];
  const peak = T.peak * (1.04 - 0.08 * n(p.info.attrs.composure));
  const a = { type: 'shoot', shot: type, t: 0, peak, released: false, startSpeed: sp, startX: p.x, startZ: p.z, towardRim, lockMove: true, drift: 0,
    face: Math.atan2(hoop.x - p.x, hoop.z - p.z), win: releaseWindow(p, type) };
  if (type === 'layup' || type === 'dunk') {
    // keep driving at the rim during the gather
    a.drift = Math.max(2.5, Math.min(sp, 6)); a.driftDir = toR; a.jumpAt = Math.max(0.12, peak - 0.32);
    a.jumpH = type === 'dunk' ? 0.55 + 0.45 * n(p.info.attrs.vertical) : 0.4 + 0.3 * n(p.info.attrs.vertical);
  } else if (type === 'freethrow') { a.jumpAt = 99; a.lockMove = true; }
  else {
    a.jumpAt = Math.max(0.1, peak - 0.27); a.jumpH = 0.28 + 0.18 * n(p.info.attrs.vertical);
    if (type === 'fadeaway') { a.drift = 1.4; a.driftDir = { x: -toR.x, z: -toR.z }; }
    if (type === 'floater') { a.drift = 2; a.driftDir = toR; a.jumpH = 0.3; a.jumpAt = 0.14; }
  }
  // AI picks its own release moment (skill-based timing, never perfect every time)
  if (p.id !== m.userId || m.phase === 'freethrow' && p.team !== m.userTeam) {
    const r = type === 'freethrow' ? p.info.attrs.ft : p.info.attrs.mid;
    a.aiRelease = peak + m.rng.normal() * (0.065 - 0.03 * n(r));
  }
  p.action = a;
  m.teams[p.team].lastShotT = m.time;
  emit(m, 'shotStart', { id: p.id, shotType: type });
}

function updateShot(m, p, a, dt) {
  if (!a.released && a.t >= a.jumpAt && p.y === 0 && a.jumpH) { p.vy = Math.sqrt(2 * GRAV * a.jumpH); p.y = 0.001; emit(m, 'jumpOff', { id: p.id }); }
  if (!a.released) {
    const isUser = p.id === m.userId && p.team === m.userTeam && a.aiRelease === undefined;
    const rel = isUser ? (!p.intent.shoot && a.t > 0.06) : a.t >= a.aiRelease;
    if (rel || a.t > a.peak + 0.45) releaseShot(m, p, a);
    // shot clock / game clock can expire while gathering: handled by rules
  } else if (a.t > a.relT + 0.45 && p.y === 0) p.action = null;
}

function releaseShot(m, p, a) {
  a.released = true; a.relT = a.t;
  const b = m.ball, hoop = hoopFor(m, p.team), hi = hoopIndexFor(m, p.team);
  const d = distToHoop(p, hoop);
  const opp = m.players.filter(o => o.team !== p.team);
  const timing = timingGrade(a.t - a.peak, a.win);
  const con = a.shot === 'freethrow' ? { level: 0, by: null } : contestLevel(p, opp, hoop);
  const three = a.shot !== 'freethrow' && a.shot !== 'layup' && a.shot !== 'dunk' && isThree(m.rules, a.startX, a.startZ, hoop.x);
  const clutch = m.mode !== 'practice' && m.clock < 60 && Math.abs(m.teams[0].score - m.teams[1].score) <= 5 && m.period >= m.rules.periods;
  const chance = makeChance(p, m.rules, { type: a.shot, dist: d, three, timingMult: timing.mult, contest: con.level, speed: a.startSpeed, stamina: p.stamina, stumble: false, clutch });
  const make = m.rng() < chance;
  const pts = a.shot === 'freethrow' ? 1 : three ? 3 : 2;
  // accuracy -> aim error at the rim. The ball then flies for real; a quick physics preview makes sure the
  // sampled aim actually produces the rolled outcome (a "make" that would rim out is re-aimed, and vice versa).
  const tx = hoop.x - p.x, tz = hoop.z - p.z, tl = Math.hypot(tx, tz) || 1, ux = tx / tl, uz = tz / tl;
  const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
  const from = { x: p.x + fx * 0.25, y: p.info.height + 0.3 + p.y, z: p.z + fz * 0.25 };
  if (a.shot === 'layup') { from.y = p.info.height * 1.15 + p.y + 0.15; from.x = p.x + fx * 0.35; from.z = p.z + fz * 0.35; }
  let theta = SHOT_TYPES[a.shot].arc * Math.PI / 180;
  if (d < 1.6) theta = 1.2;
  const early = timing.key.toLowerCase().includes('early'), late = timing.key.toLowerCase().includes('late');
  let vel;
  if (a.shot === 'dunk') {
    from.x = hoop.x - ux * 0.05; from.z = hoop.z - uz * 0.05; from.y = COURT.rimHeight + 0.3;
    if (make) vel = { x: ux * 0.4, y: -4.5, z: uz * 0.4 };
    else { from.x = hoop.x - ux * 0.3; from.z = hoop.z - uz * 0.3; vel = { x: ux * 0.6, y: -3.5, z: uz * 0.6 }; }
    p.x = hoop.x - ux * 0.55; p.z = hoop.z - uz * 0.55;
    p.action = { type: 'dunkHang', t: 0, dur: make ? 0.55 : 0.25, face: a.face };
  } else {
    for (let tries = 0; tries < 10; tries++) {
      let depth, lat;
      if (make) { depth = 0.05 + (m.rng() - 0.5) * 0.08; lat = (m.rng() - 0.5) * 0.07; }
      else {
        const mag = 0.15 + m.rng() * 0.2 + (1 - chance) * 0.2 * m.rng() + tries * 0.02;
        const sign = early ? -1 : late ? 1 : (m.rng() < 0.5 ? -1 : 1);
        if (m.rng() < 0.6) { depth = sign * mag; lat = (m.rng() - 0.5) * 0.16; } else { depth = (m.rng() - 0.5) * 0.2; lat = (m.rng() < 0.5 ? -1 : 1) * mag; }
      }
      const target = { x: hoop.x + ux * depth - uz * lat, y: COURT.rimHeight, z: hoop.z + uz * depth + ux * lat };
      vel = solveLaunch(from, target, theta) || solveLaunch(from, target, 1.3) || { x: ux * 3, y: 5, z: uz * 3 };
      if (previewShot(from, vel, hi) === make) break;
    }
  }
  b.holder = null; b.inFlight = true; b.pos = { ...from }; b.vel = { x: vel.x, y: vel.y, z: vel.z }; b.spin = -1;
  b.lastTouchTeam = p.team; b.lastTouchId = p.id;
  b.shot = { shooterId: p.id, team: p.team, hoop: hi, pts, type: a.shot, three, made: false, resolved: false, releasedAt: m.time,
    clockAtRelease: m.clock, chance, timing: timing.key, contest: con.level, contestBy: con.by?.id || null, fromX: a.startX, fromZ: a.startZ, assistFrom: null, fouled: null, blocked: false };
  // assist candidate: last pass caught recently
  if (b.lastPass && b.lastPass.to === p.id && m.time - b.lastPass.catchT < 4.5) b.shot.assistFrom = b.lastPass.from;
  b.lastPass = null;
  if (a.shot === 'freethrow') { p.stats.fta++; }
  else { p.stats.fga++; if (three) p.stats.tpa++; }
  // feedback for the human player
  const ctxLabel = a.shot === 'freethrow' ? '' : d > m.rules.threeArc + 2.8 ? 'Out of range' : contestLabel(con.level);
  emit(m, 'shotRelease', { id: p.id, team: p.team, shotType: a.shot, timing: timing.key, timingLabel: timing.label, contest: ctxLabel, chance, pts, user: p.id === m.userId });
  if (m.practice && a.shot !== 'freethrow') { m.practice.attempts++; }
  // shooting foul?
  if (a.shot !== 'freethrow' && m.mode !== 'practice' && con.by) {
    const dd = Math.hypot(con.by.x - p.x, con.by.z - p.z);
    const rim = a.shot === 'layup' || a.shot === 'dunk';
    const intoShooter = (con.by.vx * (p.x - con.by.x) + con.by.vz * (p.z - con.by.z)) / (dd || 1);
    let pf = dd < 1.0 ? 0.015 + 0.12 * (1.0 - dd) + (rim ? 0.05 : 0) + (intoShooter > 2.5 ? 0.08 : 0) + (con.by.y > 0.2 && dd < 0.65 ? 0.05 : 0) : 0;
    pf *= 1.15 - 0.4 * n(Math.max(con.by.info.attrs.perimD, con.by.info.attrs.interiorD));
    if (m.beginner) pf *= 0.6;
    if (m.rng() < pf) { b.shot.fouled = { by: con.by.id }; emit(m, 'whistle', { soft: true }); }
  }
  // goaltending/contest checks happen in updateBall
}

// ----- passing -----
export function choosePassTarget(m, p, dirX, dirZ, lob) {
  const mates = m.players.filter(o => o.team === p.team && o.id !== p.id);
  let best = null, bestS = -1e9; const dl = Math.hypot(dirX, dirZ);
  for (const o of mates) {
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1;
    let s = -d * 0.05;
    if (dl > 0.2) s += ((dx * dirX + dz * dirZ) / (d * dl)) * 3;
    else s += ((dx * Math.sin(p.facing) + dz * Math.cos(p.facing)) / d) * 0.6 + openness(m, o) * 0.8;
    if (o.callT > m.time - 2) s += 0.6;
    if (lob) s += o.y > 0 ? 0.5 : 0;
    if (s > bestS) { bestS = s; best = o; }
  }
  return best;
}
export function openness(m, p) {
  let dmin = 9;
  for (const o of m.players) if (o.team !== p.team) dmin = Math.min(dmin, Math.hypot(o.x - p.x, o.z - p.z));
  return clamp((dmin - 0.8) / 3, 0, 1);
}
function startPass(m, p, lob, toId) {
  const it = p.intent;
  const target = toId ? byId(m, toId) : choosePassTarget(m, p, it.mx, it.mz, lob);
  if (!target) return;
  p.action = { type: 'pass', t: 0, release: 0.13, target: target.id, lob, face: Math.atan2(target.x - p.x, target.z - p.z) };
}
function releasePass(m, p, a) {
  a.done = true;
  const t = byId(m, a.target), b = m.ball; if (!t || b.holder !== p.id) return;
  const d = Math.hypot(t.x - p.x, t.z - p.z);
  const speed = a.lob ? 0 : 11 + 6 * n(p.info.attrs.pass);
  const time = a.lob ? 0.75 + d * 0.045 : Math.max(0.18, d / speed);
  // lead the receiver
  const lx = t.x + t.vx * time * 0.85, lz = t.z + t.vz * time * 0.85;
  const hoop = hoopFor(m, t.team);
  const nearRim = Math.hypot(lx - hoop.x, lz - hoop.z) < 2.2;
  let ty = a.lob ? (nearRim ? COURT.rimHeight + 0.15 : t.info.height * 1.2) : t.info.height * 0.72;
  // pressure / skill error
  const err = (1 - n(p.info.attrs.pass)) * 0.35 * (0.3 + m.rng()) + (m.rng() < 0.015 ? 0.7 : 0);
  const ea = m.rng() * Math.PI * 2;
  const to = { x: lx + Math.cos(ea) * err, y: ty, z: lz + Math.sin(ea) * err };
  const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
  const from = { x: p.x + fx * 0.35, y: p.info.height * 0.72, z: p.z + fz * 0.35 };
  const v = solveTimed(from, to, time);
  b.holder = null; b.inFlight = true; b.pos = from; b.vel = v; b.shot = null;
  b.pass = { from: p.id, to: t.id, team: p.team, t: m.time, lob: a.lob, checked: new Set(), alleyOop: a.lob && nearRim };
  b.lastTouchTeam = p.team; b.lastTouchId = p.id;
  t.ai.receiving = m.time + time;
  emit(m, 'pass', { id: p.id, to: t.id, lob: a.lob });
  if (m.phase === 'inbound') m.ph.passed = true;
}

// ----- dribble moves -----
const MOVE_INFO = {
  cross: { label: 'Crossover', dur: 0.42 }, spin: { label: 'Spin move', dur: 0.55 }, hesi: { label: 'Hesitation', dur: 0.5 },
  stepback: { label: 'Step-back', dur: 0.45 }, btb: { label: 'Behind the back', dur: 0.45 }, btl: { label: 'Between the legs', dur: 0.4 },
  sizeup: { label: 'Size-up', dur: 0.6 },
};
function startMove(m, p, kind) {
  const hoop = hoopFor(m, p.team);
  const it = p.intent;
  // F is contextual: pick a move from the stick direction relative to the rim
  if (kind === 'auto') {
    const ml = Math.hypot(it.mx, it.mz);
    const tx = hoop.x - p.x, tz = hoop.z - p.z, tl = Math.hypot(tx, tz) || 1;
    const fwd = ml > 0.2 ? (it.mx * tx + it.mz * tz) / (ml * tl) : 0;
    kind = ml < 0.2 ? 'hesi' : fwd < -0.5 ? 'stepback' : Math.abs(fwd) < 0.5 ? 'btb' : (m.rng() < 0.5 ? 'btl' : 'sizeup');
  }
  const info = MOVE_INFO[kind]; if (!info) return;
  const h = n(p.info.attrs.handle);
  const chain = m.time - p.lastMoveT < 1.4 ? p.moveChain + 1 : 0;
  p.moveChain = chain; p.lastMoveT = m.time;
  const dur = info.dur * (1.15 - 0.3 * h);
  const tx = hoop.x - p.x, tz = hoop.z - p.z, tl = Math.hypot(tx, tz) || 1;
  const ux = tx / tl, uz = tz / tl;
  let burstDir = null, burst = 1.25 + 0.25 * h, slow = 0.55;
  const ml = Math.hypot(it.mx, it.mz);
  const dirX = ml > 0.2 ? it.mx / ml : ux, dirZ = ml > 0.2 ? it.mz / ml : uz;
  switch (kind) {
    case 'cross': case 'btb': case 'btl': {
      p.dribbleHand *= -1;
      // burst to the new hand side, mixed with forward
      const side = p.dribbleHand; const px = -dirZ * side, pz = dirX * side;
      burstDir = { x: dirX * 0.6 + px * 0.8, z: dirZ * 0.6 + pz * 0.8 }; break;
    }
    case 'spin': { p.dribbleHand *= -1; burstDir = { x: dirX, z: dirZ }; burst += 0.1; slow = 0.75; break; }
    case 'hesi': { burstDir = { x: ux, z: uz }; slow = 0.15; burst += 0.15; break; }
    case 'sizeup': { burstDir = { x: dirX, z: dirZ }; slow = 0.1; break; }
    case 'stepback': { burstDir = { x: -ux * 1.4, z: -uz * 1.4 }; burst = 1.05; p.lastStepbackT = m.time + dur; break; }
  }
  if (burstDir) { const l = Math.hypot(burstDir.x, burstDir.z) || 1; burstDir.x /= l; burstDir.z /= l; }
  p.action = { type: 'move', kind, t: 0, dur, burstDir, burst, slow, resolved: false, label: info.label, face: kind === 'spin' ? undefined : undefined };
  p.stamina = Math.max(0, p.stamina - 0.025 - 0.015 * chain);
  // the defense remembers what you keep doing
  const memo = m.teams[1 - p.team].moveSeen; memo[kind] = (memo[kind] || 0) + 1; memo.t = m.time;
  emit(m, 'dribbleMove', { id: p.id, kind, label: info.label });
}
function updateMove(m, p, a, dt) {
  if (a.resolved || a.t < a.dur * 0.4) return;
  a.resolved = true;
  // effect on the closest defender in front
  let def = null, best = 2.2;
  for (const o of m.players) if (o.team !== p.team) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < best) { best = d; def = o; } }
  if (!def || def.action?.type === 'stumble') return;
  const h = n(p.info.attrs.handle), dskill = n(def.info.attrs.perimD), iq = n(def.info.attrs.iq);
  const memo = m.teams[def.team].moveSeen, seen = m.time - (memo.t || 0) < 40 ? (memo[a.kind] || 0) : 0;
  const adapt = clamp(seen * 0.07 * (0.5 + m.diff.smart), 0, 0.5);
  const chainPen = Math.pow(0.72, p.moveChain);
  const tired = 0.6 + 0.4 * p.stamina;
  const beat = clamp((0.2 + 0.5 * (h - dskill) + 0.25 - iq * 0.12) * chainPen * tired * (1 - adapt), 0.02, 0.85);
  const r = m.rng();
  if (r < beat) {
    const big = r < beat * 0.25 && h > dskill + 0.15;
    def.action = { type: 'stumble', t: 0, dur: big ? 1.0 : 0.55, slow: big ? 0.1 : 0.4, fall: big };
    emit(m, 'beatDefender', { id: p.id, def: def.id, big, label: a.label });
    if (big) say(m, `${p.info.name} sends ${def.info.name} to the floor!`, 'hype');
  } else if (r > 0.99 - (1 - h) * 0.05 * (1 + p.moveChain * 0.6)) {
    // lost the handle
    const ang = p.facing + (m.rng() - 0.5) * 2;
    looseBall(m, Math.sin(ang) * 3, 1.5, Math.cos(ang) * 3, p);
    m.ball.pos = { x: p.x, y: 0.6, z: p.z };
    m.ball.looseFrom = { team: p.team, by: def.id, victim: p.id, t: m.time };
    emit(m, 'fumble', { id: p.id });
  }
}

// ----- defense: steals, jumps -----
function startSteal(m, p) {
  p.stealCd = 0.75; p.stealSpam += 1; p.lastStealT = m.time;
  const h = holder(m);
  p.action = { type: 'steal', t: 0, target: h && h.team !== p.team ? h.id : null, face: h ? Math.atan2(h.x - p.x, h.z - p.z) : p.facing };
}
function resolveSteal(m, p, a) {
  a.done = true;
  const h = a.target ? byId(m, a.target) : null;
  if (!h || m.ball.holder !== h.id) return;
  const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz);
  if (d > 1.45) { if (p.id === m.userId) emit(m, 'stealTry', { id: p.id, result: 'whiff' }); return; } // swiped at air
  // is the ball on the near side? (the dribble hand)
  const hand = { x: h.x + Math.cos(h.facing) * 0.3 * h.dribbleHand, z: h.z - Math.sin(h.facing) * 0.3 * h.dribbleHand };
  const near = Math.hypot(hand.x - p.x, hand.z - p.z) < d;
  const behind = (Math.sin(h.facing) * -dx + Math.cos(h.facing) * -dz) / (d || 1) < -0.3; // defender behind the handler
  let c = 0.05 + 0.24 * n(p.info.attrs.steal) - 0.2 * n(h.info.attrs.handle) + (near ? 0.06 : -0.04) + (h.action?.type === 'move' ? 0.05 : 0);
  c *= clamp(1.4 - p.stealSpam * 0.25, 0.4, 1.2);
  if (m.rng() < clamp(c, 0.02, 0.5)) {
    const ang = Math.atan2(p.x - h.x, p.z - h.z) + (m.rng() - 0.5) * 0.8;
    looseBall(m, Math.sin(ang) * 2.5, 1.2, Math.cos(ang) * 2.5, h);
    m.ball.pos = { x: hand.x, y: 0.5, z: hand.z };
    m.ball.looseFrom = { team: h.team, by: p.id, victim: h.id, t: m.time };
    emit(m, 'pokeAway', { id: p.id });
    return;
  }
  if (m.mode === 'practice' || m.beginner) return;
  let foulP = 0.1 + (behind ? 0.28 : 0) + p.stealSpam * 0.05 - 0.08 * n(p.info.attrs.steal) + (d < 0.6 ? 0.1 : 0);
  if (m.rng() < clamp(foulP, 0.03, 0.6)) callFoul(m, p, h, 'Reach-in foul');
  else if (p.id === m.userId) emit(m, 'stealTry', { id: p.id, result: near ? 'miss' : 'far' });
}
function startJump(m, p, kind) {
  const h = 0.32 + 0.5 * n(p.info.attrs.vertical) * (0.6 + 0.4 * p.stamina);
  p.vy = Math.sqrt(2 * GRAV * h); p.y = 0.001;
  p.action = { type: kind, t: 0 };
  p.stamina = Math.max(0, p.stamina - 0.012);
  emit(m, 'jumpOff', { id: p.id });
}
export function aiJump(m, p, kind = 'jump') { if (p.y === 0 && !p.action) startJump(m, p, kind); }
export function reach(p) { return p.info.height * 1.33 + p.y; }

// ---------- collisions between players ----------
function collidePlayers(m, dt) {
  const P = m.players;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j];
    const ra = 0.3 + (a.info.height - 1.8) * 0.2, rb = 0.3 + (b.info.height - 1.8) * 0.2, min = ra + rb;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d >= min || d < 1e-6) continue;
    const nx = dx / d, nz = dz / d, over = min - d;
    const sa = 0.5 + 0.5 * n(a.info.attrs.strength), sb = 0.5 + 0.5 * n(b.info.attrs.strength);
    const wa = sb / (sa + sb), wb = sa / (sa + sb);
    a.x -= nx * over * wa; a.z -= nz * over * wa; b.x += nx * over * wb; b.z += nz * over * wb;
    // remove approaching velocity
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv < 0) { a.vx += nx * rv * wa; a.vz += nz * rv * wa; b.vx -= nx * rv * wb; b.vz -= nz * rv * wb; }
    if (a.team !== b.team && m.phase === 'live') contact(m, a, b, -rv);
    // screens: a defender blocked by an offensive player
    if (a.team !== b.team) { a.ai.blockedT = m.time; b.ai.blockedT = m.time; a.ai.blockedBy = b.id; b.ai.blockedBy = a.id; }
  }
  for (const p of P) { p.x = clamp(p.x, -COURT.halfL - 2.2, COURT.halfL + 2.2); p.z = clamp(p.z, -COURT.halfW - 2.2, COURT.halfW + 2.2); }
}
function contact(m, a, b, closing) {
  if (m.mode === 'practice' || m.beginner) return;
  const h = holder(m); if (!h || (h !== a && h !== b)) return;
  const def = h === a ? b : a;
  if (closing < 3.2 || h.y > 0.05) return;
  const key = h.id + def.id; m._contact = m._contact || {};
  if (m.time - (m._contact[key] || -9) < 1.5) return; m._contact[key] = m.time;
  const hoop = hoopFor(m, h.team);
  const restricted = distToHoop(def, hoop) < 1.22;
  const defSpeed = Math.hypot(def.vx, def.vz);
  if (!restricted && defSpeed < 1.0 && (def.stance || def.ai.set) && def.y === 0) {
    if (m.rng() < 0.55) { offensiveFoul(m, h, def, 'Charging'); return; }
  } else if (defSpeed > 2.6 && closing > 4 && m.rng() < 0.15) { callFoul(m, def, h, 'Blocking foul'); return; }
}

// ---------- the ball ----------
function handPos(p) {
  const fx = Math.sin(p.facing), fz = Math.cos(p.facing), rx = Math.cos(p.facing), rz = -Math.sin(p.facing);
  return { x: p.x + fx * 0.28 + rx * 0.3 * p.dribbleHand, z: p.z + fz * 0.28 + rz * 0.3 * p.dribbleHand, rx, rz, fx, fz };
}
function updateBall(m, dt) {
  const b = m.ball;
  b.netKick[0] *= Math.exp(-3 * dt); b.netKick[1] *= Math.exp(-3 * dt);
  const h = holder(m);
  if (h) {
    const a = h.action;
    const hp = handPos(h);
    if (a && (a.type === 'shoot' || a.type === 'pass')) {
      // ball in both hands, rising with the shot
      const k = a.type === 'shoot' ? clamp(a.t / Math.max(0.1, a.peak), 0, 1) : 0.3;
      b.pos.x = h.x + hp.fx * 0.3; b.pos.z = h.z + hp.fz * 0.3; b.pos.y = h.info.height * (0.65 + 0.55 * k) + h.y;
    } else if (a && a.type === 'move' && a.kind === 'spin') {
      const ang = h.facing + a.t / a.dur * Math.PI * 2;
      b.pos.x = h.x + Math.sin(ang) * 0.4; b.pos.z = h.z + Math.cos(ang) * 0.4; b.pos.y = 0.8;
    } else {
      // dribbling: hand at the top, floor in the middle
      const u = h.dribbleU, s = u < 0.5 ? 1 - u * 2 : u * 2 - 1;
      const handY = h.info.height * 0.5;
      let x = hp.x, z = hp.z;
      if (a && a.type === 'move' && (a.kind === 'cross' || a.kind === 'btl' || a.kind === 'btb')) {
        const k = clamp(a.t / (a.dur * 0.5), 0, 1); // ball travels across the body
        x = h.x + hp.fx * (a.kind === 'btb' ? -0.2 : 0.25) - hp.rx * 0.3 * h.dribbleHand * (1 - 2 * k);
        z = h.z + hp.fz * (a.kind === 'btb' ? -0.2 : 0.25) - hp.rz * 0.3 * h.dribbleHand * (1 - 2 * k);
      }
      b.pos.x = x; b.pos.z = z; b.pos.y = COURT.ballRadius + (handY - COURT.ballRadius) * Math.pow(s, 0.8);
    }
    b.vel.x = h.vx; b.vel.z = h.vz; b.vel.y = 0;
    return;
  }
  // free ball physics in substeps
  b.events.length = 0;
  const bounds = { x: COURT.halfL + 3, z: COURT.halfW + 3 };
  for (let i = 0; i < 2; i++) stepBall(b, dt / 2, bounds);
  for (const e of b.events) {
    if (e.type === 'score') onScore(m, e.hoop);
    else if (e.type === 'rim') { b.rimTouched = true; emit(m, 'rim', { speed: e.speed }); if (b.shot) b.shot.touchedRim = true; }
    else if (e.type === 'board') emit(m, 'board', { speed: e.speed });
    else if (e.type === 'floor') { emit(m, 'bounce', { speed: e.speed }); onFloor(m); }
  }
  // shot resolution / blocks / goaltending
  const s = b.shot;
  if (s && !s.resolved) {
    const age = m.time - s.releasedAt;
    if (b.pos.y < COURT.rimHeight - 0.6 && b.vel.y < 0 && age > 0.25) resolveMiss(m);
    else if (age > 4) resolveMiss(m);
    else if (s.type !== 'freethrow' && s.type !== 'dunk') checkBlock(m, s, age);
  }
  // passes: catches and interceptions
  if (b.pass) checkPass(m);
  else if (!s || s.resolved) checkLoose(m);
}

function checkBlock(m, s, age) {
  const b = m.ball, hoop = HOOPS[s.hoop];
  const hd = Math.hypot(b.pos.x - hoop.x, b.pos.z - hoop.z);
  for (const p of m.players) {
    if (p.team === s.team || p.y < 0.08) continue;
    const r = reach(p);
    const dx = b.pos.x - p.x, dz = b.pos.z - p.z, hdist = Math.hypot(dx, dz);
    const handR = p.id === m.userId ? 0.82 : 0.6;
    if (hdist > handR || b.pos.y > r + 0.12 || b.pos.y < r - 0.85) continue;
    // goaltending: ball coming down above the rim near the basket
    if (b.vel.y < 0 && b.pos.y > COURT.rimHeight && hd < 1.4 && m.mode !== 'practice') {
      if (p.ai.gtCheck === s.releasedAt) continue; p.ai.gtCheck = s.releasedAt;
      if (m.rng() < 0.6) { goaltend(m, p, s); return; }
      continue;
    }
    if (age > 0.6 && b.vel.y < 0) continue;
    if (p.ai.blockTry === s.releasedAt) continue; p.ai.blockTry = s.releasedAt;
    const shooter = byId(m, s.shooterId);
    const jumpShot = !['layup', 'dunk', 'floater', 'hook', 'tip'].includes(s.type);
    const chance = clamp(0.1 + 0.38 * n(p.info.attrs.block) + (p.info.height - (shooter?.info.height || 2)) * 0.6 - (jumpShot ? 0.12 : 0), 0.03, 0.7);
    if (m.rng() < chance) {
      s.blocked = true; s.resolved = true;
      const ang = Math.atan2(dx, dz) + (m.rng() - 0.5) * 1.2;
      b.vel = { x: Math.sin(ang) * 5 + p.vx * 0.3, y: m.rng() * 2 - 0.5, z: Math.cos(ang) * 5 + p.vz * 0.3 };
      b.inFlight = false; b.shot = null; b.missed = { team: s.team, t: m.time }; b.lastTouchTeam = p.team; b.lastTouchId = p.id;
      p.stats.blk++; gradeEvent(m, p, 'block');
      emit(m, 'block', { id: p.id, shooter: s.shooterId });
      if (shooter) { shooter.stats.fga += 0; }
      if (s.fouled) { s.resolved = false; b.shot = s; resolveMiss(m); }
      return;
    }
  }
}
function goaltend(m, p, s) {
  emit(m, 'whistle', {}); emit(m, 'violation', { label: 'Goaltending', team: p.team });
  say(m, `Goaltending on ${p.info.name}. The basket counts.`);
  s.resolved = true; s.made = true;
  creditBasket(m, s, true);
}
function checkPass(m) {
  const b = m.ball, ps = b.pass;
  for (const p of m.players) {
    const dx = b.pos.x - p.x, dz = b.pos.z - p.z, d = Math.hypot(dx, dz);
    const r = reach(p);
    if (d > 0.75 || b.pos.y > r + 0.1 || b.pos.y < 0.25) continue;
    if (p.team === ps.team) {
      if (p.id === ps.from && m.time - ps.t < 0.35) continue;
      // alley-oop: a lob caught in the air near the rim finishes as a dunk/layup
      giveBall(m, p);
      b.lastPass = { from: ps.from, to: p.id, catchT: m.time };
      if (ps.alleyOop && p.y > 0.2 && distToHoop(p, hoopFor(m, p.team)) < 2.2) alleyOopFinish(m, p);
      return;
    }
    if (ps.checked.has(p.id)) continue; ps.checked.add(p.id);
    const c = 0.03 + 0.2 * n(p.info.attrs.steal) - (ps.lob ? 0.05 : 0) - d * 0.12;
    if (m.rng() < c) {
      const passer = byId(m, ps.from);
      giveBall(m, p);
      p.stats.stl++; gradeEvent(m, p, 'steal');
      if (passer) { passer.stats.tov++; gradeEvent(m, passer, 'turnover'); }
      emit(m, 'steal', { id: p.id, victim: ps.from, intercept: true });
      return;
    } else if (m.rng() < 0.1) {
      // deflection
      b.vel.x *= -0.3; b.vel.z *= -0.3; b.vel.y = 1.5; b.pass = null; b.inFlight = false;
      b.lastTouchTeam = p.team; b.lastTouchId = p.id; emit(m, 'deflect', { id: p.id });
      return;
    }
  }
  if (m.time - ps.t > 2.5 || (b.pos.y <= COURT.ballRadius + 0.01 && m.time - ps.t > 0.3)) { b.pass = null; b.inFlight = false; }
}
function alleyOopFinish(m, p) {
  const hoop = hoopFor(m, p.team);
  const a = { type: 'shoot', shot: canDunkNow(p) ? 'dunk' : 'layup', t: 0.4, peak: 0.4, released: false, startSpeed: 4, startX: p.x, startZ: p.z, lockMove: true, win: 0.08, face: Math.atan2(hoop.x - p.x, hoop.z - p.z) };
  a.aiRelease = 0.4; p.action = a;
  releaseShot(m, p, a);
  emit(m, 'alleyOop', { id: p.id });
}
function canDunkNow(p) { return p.info.attrs.dunk >= 55 && reach(p) + 0.2 >= COURT.rimHeight; }

function checkLoose(m) {
  const b = m.ball;
  if (m.phase !== 'live' && m.phase !== 'jumpball') return;
  let best = null, bestS = -1e9;
  for (const p of m.players) {
    if (p.action?.type === 'stumble' && p.action.fall) continue;
    const d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z);
    const r = reach(p);
    if (d > 0.62 || b.pos.y > r + 0.05) continue;
    if (b.lastShooterGrace && b.lastShooterGrace.id === p.id && m.time < b.lastShooterGrace.until) continue;
    const reb = b.missed ? n(b.missed.team === p.team ? p.info.attrs.oreb : p.info.attrs.dreb) : 0.5;
    const s = -d + reb * 0.5 + p.y * 0.5 + m.rng() * 0.2;
    if (s > bestS) { bestS = s; best = p; }
  }
  if (best) giveBall(m, best);
}

function onFloor(m) {
  const b = m.ball;
  if (m.phase !== 'live' || m.mode === 'practice') return;
  if (Math.abs(b.pos.x) > COURT.halfL || Math.abs(b.pos.z) > COURT.halfW) {
    const team = b.lastTouchTeam >= 0 ? b.lastTouchTeam : m.possession;
    const who = b.lastTouchId ? byId(m, b.lastTouchId) : null;
    m.oobLog && m.oobLog.push({ pass: !!b.pass, shot: !!b.shot, missed: !!b.missed, last: who?.id, t: m.time });
    violation(m, team, 'Out of bounds', who, { x: b.pos.x, z: b.pos.z }, true);
  }
}

function resolveMiss(m) {
  const b = m.ball, s = b.shot; if (!s || s.resolved && !s.fouled) { if (s) s.resolved = true; return; }
  s.resolved = true; b.inFlight = false;
  const shooter = byId(m, s.shooterId);
  if (s.type === 'freethrow') { onFreeThrowResult(m, false); return; }
  emit(m, 'miss', { id: s.shooterId, airball: !s.touchedRim && !s.touchedBoard && !s.blocked, shotType: s.type });
  if (!s.touchedRim && !s.touchedBoard && !s.blocked && m.mode !== 'practice') say(m, m.rng() < 0.5 ? 'Airball!' : `${shooter?.info.name} comes up way short.`);
  if (shooter) gradeShot(m, shooter, s, false);
  if (s.contestBy && s.contestBy === m.userId && s.contest > 0.3 && s.type !== 'freethrow') { const u = byId(m, m.userId); if (u) { gradeEvent(m, u, 'stop'); emit(m, 'defStop', { id: u.id }); } }
  b.missed = { team: s.team, t: m.time };
  b.lastShooterGrace = { id: s.shooterId, until: m.time + 0.3 };
  b.shot = null;
  if (s.fouled) { const fouler = byId(m, s.fouled.by); callFoul(m, fouler, shooter, 'Shooting foul', { shots: s.pts, shooting: true }); return; }
  if (s.buzzerAfter) endPeriod(m);
}

function onScore(m, hi) {
  const b = m.ball, s = b.shot;
  if (s && !s.made && s.hoop === hi) {
    s.made = true; s.resolved = true;
    if (s.type === 'freethrow') { onFreeThrowResult(m, true); return; }
    creditBasket(m, s, false);
  } else if (!s && m.phase === 'live' && m.mode !== 'practice') {
    // a loose ball/tip that drops in: counts for the team attacking that basket
    const team = attackSide(m, 0) === HOOPS[hi].side ? 0 : 1;
    const tipper = b.lastTouchId ? byId(m, b.lastTouchId) : null;
    const fake = { shooterId: tipper && tipper.team === team ? tipper.id : null, team, pts: 2, type: 'tip', three: false, hoop: hi };
    if (tipper && tipper.team === team) { tipper.stats.fga++; }
    creditBasket(m, fake, false);
  } else if (m.mode === 'practice' && !s) { /* ignore */ }
}

function creditBasket(m, s, goaltend) {
  const b = m.ball, team = m.teams[s.team], shooter = s.shooterId ? byId(m, s.shooterId) : null;
  team.score += s.pts; m.lastScoreT = m.time;
  if (s.team !== m.userTeam && s.shooterId && s.type !== 'freethrow') {
    const T = m.tai?.[m.userTeam], guard = T && Object.keys(T.guard || {}).find(k => T.guard[k] === s.shooterId);
    const u = byId(m, m.userId);
    if (u && guard === m.userId && (s.contest ?? 1) < 0.15) { gradeEvent(m, u, 'allowed'); emit(m, 'leftOpen', { id: u.id }); }
  }
  if (shooter) {
    shooter.stats.pts += s.pts; shooter.stats.fgm++; if (s.three) shooter.stats.tpm++;
    if (goaltend && !s.counted) {}
    gradeShot(m, shooter, s, true);
  }
  let assist = null;
  if (s.assistFrom) { assist = byId(m, s.assistFrom); if (assist && assist.team === s.team) { assist.stats.ast++; gradeEvent(m, assist, 'assist'); } else assist = null; }
  // scoring runs
  if (m.run.team === s.team) m.run.pts += s.pts; else m.run = { team: s.team, pts: s.pts, oppAt: m.teams[1 - s.team].score };
  const buzzer = s.clockAtRelease !== undefined && m.clock <= 0 && s.clockAtRelease > 0;
  emit(m, 'score', { team: s.team, pts: s.pts, id: s.shooterId, shotType: s.type, assist: assist?.id, three: s.three, andOne: !!s.fouled, buzzer, swish: !s.touchedRim && !s.touchedBoard, goaltend });
  if (m.practice) { m.practice.makes++; m.practice.streak++; m.practice.best = Math.max(m.practice.best, m.practice.streak); }
  if (shooter && m.mode !== 'practice') shooter.action = shooter.action?.type === 'dunkHang' ? shooter.action : (s.three || m.rng() < 0.3 ? { type: 'celebrate', t: 0, dur: 0.9 } : shooter.action);
  b.shot = null; b.missed = null;
  if (m.mode === 'practice') return;
  if (s.fouled) { const fouler = byId(m, s.fouled.by); callFoul(m, fouler, shooter, 'Shooting foul', { shots: 1, shooting: true, andOne: true }); return; }
  if (m.clock <= 0) { endPeriod(m); return; }
  // the other team inbounds from the baseline under this basket
  const hoop = HOOPS[s.hoop];
  const lateGame = m.clock < 60;
  deadBall(m, 1.1, { type: 'inbound', team: 1 - s.team, spot: { x: hoop.side * (COURT.halfL + 0.45), z: 1.7 * (m.rng() < 0.5 ? -1 : 1) }, clockRuns: !lateGame });
}

function gradeShot(m, p, s, made) {
  if (s.type === 'freethrow') return;
  const bad = s.contest > 0.55 || (s.chance < 0.22 && m.shotClock > 6);
  gradeEvent(m, p, made ? (bad ? 'makeBad' : 'makeGood') : (bad ? 'missBad' : 'missGood'));
}

// ---------- fouls, violations and dead balls ----------
function deadBall(m, wait, next) {
  setPhase(m, 'dead', { wait, next });
}
function callFoul(m, fouler, victim, label, opts = {}) {
  if (!fouler || !victim) return;
  fouler.stats.pf++; gradeEvent(m, fouler, 'foul');
  const team = m.teams[fouler.team]; team.fouls++;
  emit(m, 'whistle', {}); emit(m, 'foul', { id: fouler.id, victim: victim.id, label, team: fouler.team, pf: fouler.stats.pf });
  say(m, `${label} on ${fouler.info.name} (${fouler.stats.pf} PF).`);
  m.ball.shot && (m.ball.shot.resolved = true);
  if (fouler.stats.pf >= m.rules.foulOut) foulOut(m, fouler);
  const bonus = team.fouls >= m.rules.bonusAt;
  if (opts.shooting) { startFreeThrows(m, victim, opts.shots); return; }
  if (bonus) { say(m, `${m.teams[fouler.team].info.name} are in the penalty.`); startFreeThrows(m, victim, 2); return; }
  // side out for the fouled team
  const b = m.ball; b.holder = null; b.inFlight = false; b.pass = null;
  if (m.rules.shotClock) m.shotClock = Math.max(m.shotClock, Math.min(m.rules.shotClock, m.rules.offReboundReset));
  m.possession = victim.team; m._keepShotClock = true;
  deadBall(m, 1.2, { type: 'inbound', team: victim.team, spot: sideSpot(victim.x), keepClock: true });
}
function offensiveFoul(m, offender, def, label) {
  offender.stats.pf++; offender.stats.tov++; gradeEvent(m, offender, 'foul'); gradeEvent(m, offender, 'turnover');
  gradeEvent(m, def, 'charge');
  emit(m, 'whistle', {}); emit(m, 'foul', { id: offender.id, victim: def.id, label: label + ' (offensive foul)', team: offender.team, pf: offender.stats.pf });
  say(m, `${def.info.name} takes the charge!`, 'hype');
  if (offender.stats.pf >= m.rules.foulOut) foulOut(m, offender);
  const b = m.ball; b.holder = null; b.inFlight = false;
  deadBall(m, 1.2, { type: 'inbound', team: def.team, spot: sideSpot(offender.x) });
}
const sideSpot = x => ({ x: clamp(x, -COURT.halfL + 2, COURT.halfL - 2), z: (COURT.halfW + 0.45) });
function violation(m, team, label, who, at, ballOut) {
  if (m.phase !== 'live') return;
  emit(m, 'whistle', {}); emit(m, 'violation', { label, team, id: who?.id });
  if (who && who.team === team) { who.stats.tov++; gradeEvent(m, who, 'turnover'); }
  say(m, `${label}${who ? ` on ${who.info.name}` : ''}. ${m.teams[1 - team].info.name} ball.`);
  const b = m.ball; b.holder = null; b.inFlight = false; b.pass = null; b.shot = null; b.missed = null;
  if (ballOut) { b.vel.x *= 0.3; b.vel.z *= 0.3; }
  let spot;
  if (at && Math.abs(at.x) > COURT.halfL - 0.3) spot = { x: Math.sign(at.x) * (COURT.halfL + 0.45), z: clamp(at.z, -4, 4) || 2 };
  else spot = { x: clamp(at?.x ?? 0, -COURT.halfL + 1, COURT.halfL - 1), z: Math.sign(at?.z || 1) * (COURT.halfW + 0.45) };
  if (Math.abs(spot.z) < 1.5 && Math.abs(spot.x) > COURT.halfL) spot.z = 1.8;
  deadBall(m, 1.2, { type: 'inbound', team: 1 - team, spot });
}
function foulOut(m, p) {
  p.fouledOut = true;
  emit(m, 'foulOut', { id: p.id });
  say(m, `${p.info.name} has fouled out.`, 'alert');
  const bench = m.teams[p.team].bench;
  if (!bench.length) return; // no one left: keep playing (only possible in small-sided games)
  // simple substitution with the best bench player of a similar position
  bench.sort((a, b) => (b.position === p.info.position) - (a.position === p.info.position) || b.ovr - a.ovr);
  const sub = bench.shift();
  const np = makePlayer(sub, p.team, p.slot);
  np.x = p.team === 0 ? 0 : 0; np.z = COURT.halfW + 1.5; np.x = p.x;
  const i = m.players.indexOf(p); m.players[i] = np;
  if (m.userId === p.id) m.userId = np.id;
  m.subs = (m.subs || []).concat([{ out: p, in: np }]);
  emit(m, 'substitution', { out: p.id, in: np.id });
  say(m, `${sub.name} checks in.`);
}

// ---------- free throws ----------
function startFreeThrows(m, shooter, total, keep = false) {
  const b = m.ball; b.holder = null; b.inFlight = false; b.pass = null; b.shot = null; b.missed = null;
  m.possession = shooter.team;
  emit(m, 'freeThrows', { id: shooter.id, total });
  deadBall(m, 1.0, { type: 'freethrow', shooter: shooter.id, total, keep });
}
function beginFreeThrowPhase(m, nx) {
  const shooter = byId(m, nx.shooter);
  if (!shooter) { setPhase(m, 'live'); return; }
  setPhase(m, 'freethrow', { shooter: shooter.id, total: nx.total, idx: 0, made: 0, state: 'setup', keep: nx.keep });
  const hoop = hoopFor(m, shooter.team), s = hoop.side;
  const ftX = s * (COURT.boardX - COURT.ftFromBoard);
  const lane = m.rules.laneWidth / 2 + 0.45;
  const spots = [[1.3, lane], [1.3, -lane], [2.3, lane], [2.3, -lane], [3.2, lane], [3.2, -lane]];
  const others = m.players.filter(p => p !== shooter);
  // defense takes the spots nearest the basket
  others.sort((a, b) => (a.team === shooter.team) - (b.team === shooter.team));
  let si = 0, k = 0;
  for (const p of others) {
    let tx, tz;
    if (si < spots.length && (p.team !== shooter.team ? si < 4 : true)) { const [u, w] = spots[si++]; tx = s * (COURT.rimX - u); tz = w; }
    else { tx = ftX - s * (2.8 + (k % 3) * 0.5); tz = (k % 2 ? 1 : -1) * (2.4 + Math.floor(k / 2) * 1.3); k++; }
    p.target = { x: tx, z: tz };
  }
  shooter.target = { x: ftX - s * 0.25, z: 0 };
}
function updateFreeThrows(m) {
  const ph = m.ph, shooter = byId(m, ph.shooter);
  if (!shooter) { setPhase(m, 'live'); return; }
  if (ph.state === 'setup') {
    const ready = m.players.every(p => !p.target || Math.hypot(p.x - p.target.x, p.z - p.target.z) < 0.3);
    if (ready && m.phaseT > 0.8 || m.phaseT > 3.5) {
      for (const p of m.players) if (p.target) { placeAt(p, p.target.x, p.target.z); }
      const hoop = hoopFor(m, shooter.team); shooter.facing = Math.atan2(hoop.x - shooter.x, hoop.z - shooter.z);
      for (const p of m.players) p.facing = Math.atan2(hoop.x - p.x, hoop.z - p.z);
      giveBall(m, shooter, { silent: true, keepUser: true });
      for (const p of m.players) p.target = null;
      if (shooter.team === m.userTeam && !m.spectate && !m.lockUser) m.userId = shooter.id;
      ph.state = 'ready'; ph.readyT = m.phaseT;
      emit(m, 'ftReady', { id: shooter.id, n: ph.idx + 1, total: ph.total, user: shooter.team === m.userTeam });
    }
  } else if (ph.state === 'ready') {
    // AI shooters go on their own (ai.js); the human shoots with the meter
    if (shooter.action?.type === 'shoot' && shooter.action.released) ph.state = 'flight';
  }
}
function onFreeThrowResult(m, made) {
  const ph = m.ph, shooter = byId(m, ph.shooter);
  if (made) { m.teams[shooter.team].score += 1; shooter.stats.pts++; shooter.stats.ftm++; m.lastScoreT = m.time; emit(m, 'score', { team: shooter.team, pts: 1, id: shooter.id, shotType: 'freethrow' }); }
  else emit(m, 'miss', { id: shooter.id, shotType: 'freethrow' });
  ph.idx++; if (made) ph.made++;
  m.ball.shot = null;
  if (ph.idx < ph.total) { ph.state = 'setup'; m.phaseT = 0; return; }
  for (const p of m.players) p.target = null;
  if (m.clock <= 0) { endPeriod(m); return; }
  if (ph.keep) {
    // technical free throw: the shooting team keeps the ball
    deadBall(m, 0.8, { type: 'inbound', team: shooter.team, spot: { x: 0, z: COURT.halfW + 0.45 } });
  } else if (made) {
    const hoop = hoopFor(m, shooter.team);
    deadBall(m, 1.0, { type: 'inbound', team: 1 - shooter.team, spot: { x: hoop.side * (COURT.halfL + 0.45), z: 1.7 } });
  } else {
    // live rebound
    m.ball.missed = { team: shooter.team, t: m.time };
    setPhase(m, 'live');
    if (m.rules.shotClock) m.shotClock = m.rules.shotClock;
  }
}

// ---------- inbounds ----------
function beginInbound(m, nx) {
  const team = nx.team;
  const cands = teamPlayers(m, team);
  let inb = cands[0], best = 1e9;
  for (const p of cands) { const d = Math.hypot(p.x - nx.spot.x, p.z - nx.spot.z) + (p.info.position === 'C' ? -1 : 0); if (d < best) { best = d; inb = p; } }
  setPhase(m, 'inbound', { team, spot: nx.spot, inbounder: inb.id, clockRuns: nx.clockRuns, passed: false, given: false });
  m.possession = team;
  if (!nx.keepClock && m.rules.shotClock) m.shotClock = m.rules.shotClock;
  m.crossed = false; m.backcourtT = 0;
  inb.target = { ...nx.spot };
  if (team === m.userTeam && m.autoSwitch) m.userId = inb.id;
}
function updateInbound(m) {
  const ph = m.ph, inb = byId(m, ph.inbounder), b = m.ball;
  if (!inb) { setPhase(m, 'live'); return; }
  if (!ph.given) {
    const d = Math.hypot(inb.x - ph.spot.x, inb.z - ph.spot.z);
    if ((d < 0.35 && m.phaseT > 0.6) || m.phaseT > 3.2) {
      placeAt(inb, ph.spot.x, ph.spot.z);
      inb.facing = Math.atan2(-ph.spot.x, -ph.spot.z * 0.3);
      b.holder = inb.id; b.inFlight = false; b.shot = null; b.pass = null; b.lastTouchTeam = inb.team; b.lastTouchId = inb.id;
      ph.given = true; ph.givenT = m.phaseT;
    }
  } else if (!ph.passed && !inb.action && m.phaseT - ph.givenT > 0.7) {
    // pass to the best option (a human on the inbounding team can steer with E toward a teammate)
    const mates = teamPlayers(m, ph.team).filter(p => p !== inb);
    if (!mates.length) {
      // 1-on-1: no one to inbound to, so the ball is checked in just inside the line
      inb.target = null;
      placeAt(inb, clamp(ph.spot.x, -COURT.halfL + 0.6, COURT.halfL - 0.6), clamp(ph.spot.z, -COURT.halfW + 0.6, COURT.halfW - 0.6), inb.facing);
      setPhase(m, 'live'); giveBall(m, inb, { silent: true }); m.crossed = inFrontcourt(m, inb.team, inb.x) && Math.abs(inb.x) > 0.15; return;
    }
    let best = mates[0], bs = -1e9;
    for (const p of mates) { const s = openness(m, p) * 2 - Math.hypot(p.x - inb.x, p.z - inb.z) * 0.12 + (p.info.position === 'PG' ? 0.8 : 0) + (p.id === m.userId ? 0.3 : 0); if (s > bs) { bs = s; best = p; } }
    inb.target = null;
    inb.action = { type: 'pass', t: 0, release: 0.12, target: best.id, lob: false, face: Math.atan2(best.x - inb.x, best.z - inb.z) };
  }
  if (ph.passed && b.pass == null && !b.holder && m.phaseT > 3 + (ph.givenT || 0)) setPhase(m, 'live'); // ball loose after a deflection
}

// ---------- rules: clocks and violations ----------
function updateRules(m, dt) {
  // time ran out while the ball was dead: end the period
  if (m.clock <= 0 && m.clock !== Infinity && (m.phase === 'inbound' || (m.phase === 'dead' && m.ph.next?.type === 'inbound'))) { endPeriod(m); return; }
  if (m.phase === 'dead') {
    if (m.phaseT >= m.ph.wait) {
      const nx = m.ph.next;
      if (nx.type === 'inbound') beginInbound(m, nx);
      else if (nx.type === 'freethrow') beginFreeThrowPhase(m, nx);
      else if (nx.type === 'periodBreak') setPhase(m, 'periodBreak', {});
    }
    if (m.ph.next?.clockRuns && m.clock > 0) tickClock(m, dt);
    return;
  }
  if (m.phase === 'jumpball') { updateJumpBall(m); return; }
  if (m.phase === 'inbound') { updateInbound(m); if (m.ph.clockRuns) tickClock(m, dt); return; }
  if (m.phase === 'freethrow') { updateFreeThrows(m); return; }
  if (m.phase === 'periodBreak') { if (m.phaseT > 4) nextPeriod(m); return; }
  if (m.phase !== 'live' || m.mode === 'practice') { if (m.mode === 'practice') practiceRules(m); return; }

  const h = holder(m), b = m.ball;
  tickClock(m, dt);
  if (m.phase !== 'live') return;
  // shot clock
  if (m.rules.shotClock && m.possession >= 0 && !(b.shot && !b.shot.resolved)) {
    m.shotClock -= dt;
    if (m.shotClock <= 0) {
      m.shotClock = 0;
      if (!(b.missed && b.rimTouched)) { emit(m, 'buzzer', { shotClock: true }); violation(m, m.possession, 'Shot clock violation', h, h ? { x: h.x, z: h.z } : { x: b.pos.x, z: b.pos.z }); return; }
    }
  }
  if (m.shotClock > m.clock && m.rules.shotClock) m.shotClockOff = true; else m.shotClockOff = false;
  if (!h) return;
  // backcourt: time to cross, and going back once over
  if (h.team === m.possession) {
    const front = inFrontcourt(m, h.team, h.x) && Math.abs(h.x) > 0.15;
    if (m.rules.simplified) { if (front) m.crossed = true; }
    else if (!m.crossed) {
      if (front) m.crossed = true;
      else { m.backcourtT += dt; if (m.rules.backcourtSeconds && m.backcourtT > m.rules.backcourtSeconds) { violation(m, h.team, `${m.rules.backcourtSeconds}-second violation`, h, { x: h.x, z: h.z }); return; } }
    } else if (!inFrontcourt(m, h.team, h.x) && Math.abs(h.x) > 0.25 && m.time - h.catchT > 0.4) {
      violation(m, h.team, 'Backcourt violation', h, { x: h.x, z: h.z }); return;
    }
  }
  // three seconds in the lane
  if (m.rules.threeSeconds && m.crossed) {
    for (const p of m.players) {
      if (p.team === m.possession) {
        if (inLane(m, p.team, p) && !(p.action?.type === 'shoot')) { p.paintT += dt; if (p.paintT > 3) { p.paintT = 0; violation(m, p.team, '3-second violation', p, { x: p.x, z: p.z }); return; } }
        else p.paintT = 0;
      } else if (m.rules.defThreeSeconds) {
        const off = 1 - p.team;
        if (inLane(m, off, p)) {
          const guarding = m.players.some(o => o.team === off && Math.hypot(o.x - p.x, o.z - p.z) < 1.6);
          if (!guarding) { p.defPaintT += dt; if (p.defPaintT > 3) { p.defPaintT = 0; defensiveThree(m, p); return; } } else p.defPaintT = 0;
        } else p.defPaintT = 0;
      }
    }
  } else for (const p of m.players) p.paintT = p.defPaintT = 0;
}
function defensiveThree(m, p) {
  emit(m, 'whistle', {}); emit(m, 'violation', { label: 'Defensive 3 seconds', team: p.team, id: p.id });
  say(m, `Defensive three seconds on ${p.info.name}. Technical free throw.`);
  // best free-throw shooter on the other team takes it, then they keep the ball
  const shooter = teamPlayers(m, 1 - p.team).sort((a, b) => b.info.attrs.ft - a.info.attrs.ft)[0];
  startFreeThrows(m, shooter, 1, true);
}
function tickClock(m, dt) {
  if (m.clock === Infinity) return;
  const before = m.clock;
  m.clock = Math.max(0, m.clock - dt);
  if (before > 0 && m.clock <= 0) {
    emit(m, 'buzzer', {});
    const b = m.ball;
    if (b.shot && !b.shot.resolved && b.shot.clockAtRelease > 0) { b.shot.buzzerAfter = true; return; } // the shot still counts
    if (m.phase === 'live' || m.phase === 'inbound') endPeriod(m);
  }
}
function endPeriod(m) {
  const tied = m.teams[0].score === m.teams[1].score;
  m.teams.forEach(t => t.periodScores.push(t.score - t.periodScores.reduce((a, b) => a + b, 0)));
  const b = m.ball; b.holder = null; b.inFlight = false; b.pass = null; b.shot = null;
  if (m.period >= m.rules.periods && !tied) {
    m.winner = m.teams[0].score > m.teams[1].score ? 0 : 1;
    setPhase(m, 'final', {});
    emit(m, 'final', { winner: m.winner });
    gradeEvent(m, null, m.winner === m.userTeam ? 'win' : 'loss');
    return;
  }
  emit(m, 'periodEnd', { period: m.period, ot: m.period >= m.rules.periods });
  setPhase(m, 'periodBreak', {});
}
function nextPeriod(m) {
  m.period++;
  const ot = m.period > m.rules.periods;
  m.clock = (ot ? Math.min(m.rules.otMinutes, Math.max(1, m.rules.periodMinutes * 0.5)) : m.rules.periodMinutes) * 60;
  const half = m.rules.periods === 2 ? 1 : 2;
  if (!m.rules.bonusPerHalf || m.period === half + 1 || ot) m.teams.forEach(t => t.fouls = 0);
  for (const p of m.players) { p.stamina = Math.min(1, p.stamina + 0.4); p.target = null; }
  emit(m, 'periodStart', { period: m.period, ot });
  if (ot) { setupJumpBall(m); return; }
  const team = m.arrow; m.arrow = 1 - m.arrow;
  m.possession = -1;
  beginInbound(m, { type: 'inbound', team, spot: { x: -attackSide(m, team) * 0.5, z: COURT.halfW + 0.45 } });
}

// ---------- jump ball ----------
function updateJumpBall(m) {
  const ph = m.ph, b = m.ball;
  const [j0, j1] = ph.jumpers.map(id => byId(m, id));
  if (!ph.tossed && m.phaseT > 1.2) { ph.tossed = true; b.pos = { x: 0, y: 2.1, z: 0 }; b.vel = { x: 0, y: 6.6, z: 0 }; emit(m, 'whistle', { soft: true }); }
  if (ph.tossed && !ph.tapped) {
    if (b.vel.y < 1.6 && !ph.jumped) { ph.jumped = true; for (const j of [j0, j1]) if (j) startJump(m, j, 'jump'); }
    if (ph.jumped && b.vel.y < -0.3) {
      ph.tapped = true;
      const score = j => reach(j) + n(j.info.attrs.vertical) * 0.2 + m.rng() * 0.25;
      const win = score(j0) >= score(j1) ? j0 : j1;
      const mates = teamPlayers(m, win.team).filter(p => p !== win);
      const to = mates.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0] || win;
      const v = solveTimed(b.pos, { x: to.x, y: 1.4, z: to.z }, 0.55);
      b.vel = v; b.lastTouchTeam = win.team; b.lastTouchId = win.id;
      m.arrow = 1 - win.team;
      emit(m, 'tip', { id: win.id, team: win.team });
    }
  }
  if (ph.tapped && m.phaseT > 1.4) { m.phase = 'live'; }
  if (ph.tapped && b.holder) setPhase(m, 'live');
}

// ---------- practice ----------
function practiceRules(m) {
  const b = m.ball, me = byId(m, m.userId);
  if (b.shot && b.shot.resolved && !b.shot.made) { /* nothing */ }
  if (!b.holder && !b.inFlight && b.missed && m.practice && m.time - b.missed.t > 0.1) { m.practice.streak = 0; }
  // keep the ball in play
  if (!b.holder && (Math.abs(b.pos.x) > COURT.halfL + 2.5 || m.time - (b.freeSince || m.time) > 7)) { giveBall(m, me, { silent: true }); }
  if (!b.holder) b.freeSince = b.freeSince || m.time; else b.freeSince = 0;
  if (b.missed && b.holder) b.missed = null;
}

// Allows menus to show a box score
export function boxScore(m, team) {
  return teamPlayers(m, team).concat((m.subs || []).filter(s => s.out.team === team).map(s => s.out)).map(p => ({ name: p.info.name, number: p.info.number, pos: p.info.position, ...p.stats, user: p.id === m.userId }));
}
