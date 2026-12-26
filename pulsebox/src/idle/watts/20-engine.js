/* The sums. No drawing in here, so tools/watts-sim.mjs can play the whole game in a few seconds. */
const LN = Math.log, SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
function fmt(x, d = 2) { if (!isFinite(x)) return 'a lot'; if (x < 0) return '-' + fmt(-x, d); if (x < 1000) return x < 10 && x % 1 ? x.toFixed(1) : Math.floor(x + 1e-9).toString(); const e = Math.floor(Math.log10(x) / 3 + 1e-9); if (S && S.set.sci || e >= SUF.length) { const p = Math.floor(Math.log10(x) + 1e-9); return (x / Math.pow(10, p)).toFixed(2) + 'e' + p; } const v = x / Math.pow(1000, e); return String(v < 10 ? +v.toFixed(d) : v < 100 ? +v.toFixed(Math.min(1, d)) : Math.floor(v)) + SUF[e]; }
const many = (n, w) => fmt(n) + ' ' + w + (Math.floor(n) === 1 ? '' : 's'), nice = x => x < 100 ? String(+x.toFixed(x < 10 ? 2 : 1)) : fmt(x);
function fmtT(s) { s = Math.max(0, Math.ceil(s)); if (!isFinite(s)) return 'ages'; if (s < 60) return s + 's'; if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's'; if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm'; if (s < 86400 * 400) return Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h'; return 'years'; }
let S = null;
const fresh = () => ({ v: 1, w: 0, run: 0, life: 0, ever: 0, best: 0, gens: GENS.map(() => 0), inv: {}, lit: AREAS.map(() => []), sparks: 0, sparkT: 0, tree: {}, beams: 0, beamT: 0, dawn: {}, flies: {}, jar: [], ach: {}, nights: {}, night: null, moth: 0, cds: {}, surge: 0, blacks: 0, dawns: 0, caught: 0, turns: 0, played: 0, runT: 0, last: 0, first: 0, woke: 0, seen: {}, on: { gens: 1, inv: 1, lamps: 1, black: 0 }, set: { mute: 0, music: 1, sci: 0, amt: 1, calm: 0 }, story: [], view: 0 });
/* every bonus in one place. Worked out again only when something changes (dirty) */
let M = null; const dirty = () => { M = null; };
function mods() {
  if (M) return M; const m = { all: 1, crank: 1, lamp: 1, cost: 1, off: .5, cap: 8, spark: 1, beam: 1, fly: 1, flyb: 1, cd: 1, surge: 1, mile: 0, glow: 0, slot: 3 }; GENS.forEach((_, i) => m['g' + i] = 1);
  const ADD = { off: 1, cap: 1, mile: 1, glow: 1, slot: 1 }, put = (e, n = 1) => { for (const k in e) if (ADD[k]) m[k] += e[k] * n; else m[k] *= Math.pow(e[k], n); };
  for (const t of TREE) if (S.tree[t.id]) put(t.e, S.tree[t.id]); for (const t of DAWN) if (S.dawn[t.id]) put(t.e, S.dawn[t.id]); for (const n of NIGHTS) if (S.nights[n.id]) put(n.e, S.nights[n.id]);
  for (const t of IDEAS) if (S.inv[t.id]) put(t.e);
  const lampN = S.lit.reduce((a, l) => a + l.length, 0); m.lamps = lampN;
  for (const id of S.jar) { const f = FLIES.find(x => x.id === id), lv = flyLevel(id); if (!f || !lv) continue; const p = (1 + (lv - 1) * .15) * m.flyb; for (const k in f.e) { if (ADD[k]) m[k] += f.e[k] * p; else m[k] *= Math.pow(f.e[k], p); } }
  let glow = 1; AREAS.forEach((a, i) => { const n = S.lit[i].length; glow *= Math.pow(a.x + m.glow, n); if (n >= a.lamps) glow *= 1.5; }); m.glowX = glow;
  m.ach = Math.pow(1.01, Object.keys(S.ach).length); m.sparkX = Math.pow(1 + S.sparkT * .15, .6); m.beamX = Math.pow(1 + S.beamT * .5, .7);
  m.G = m.all * glow * m.ach * m.sparkX * m.beamX; m.off = Math.min(1, m.off);
  m.gx = GENS.map((g, i) => { const n = S.gens[i]; let x = m['g' + i] * Math.pow(2 + m.mile, miles(n)); INV_AT.forEach((_, k) => { if (S.inv['g' + i + '_' + k]) x *= INV_X[k]; }); if (S.night === 'still' && i > 3) x = 0; return x; });
  let P = 0; m.each = GENS.map((g, i) => { const v = S.gens[i] * g.r * m.gx[i] * m.G; P += v; return v; }); if (S.night === 'cold') { const q = P > 0 ? Math.pow(P, .68) / 2 / P : 1; m.each = m.each.map(v => v * q); P *= q; } m.P = P;
  return M = m;
}
const MILES = [25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600, 1800, 2000]; const miles = n => { let k = 0; while (k < MILES.length && n >= MILES[k]) k++; return k; }, nextMile = n => MILES.find(x => x > n) || 0;
const flyLevel = id => { const n = S.flies[id] || 0; return n ? Math.floor(Math.log2(n)) + 1 : 0; };
const power = () => mods().P * (S.surge > 0 ? 1 + 4 * mods().surge : 1);
const GG = 1.145;
const genCost = (i, n = 1) => GENS[i].c * mods().cost * Math.pow(GG, S.gens[i]) * (Math.pow(GG, n) - 1) / (GG - 1);
const genMax = i => { const c = GENS[i].c * mods().cost * Math.pow(GG, S.gens[i]); let n = Math.max(0, Math.floor(LN(S.w * (GG - 1) / c + 1) / LN(GG))); return Math.min(n, genRoom(i)); };
const genRoom = i => S.night === 'solo' ? Math.max(0, 1 + mods().lamps - S.gens[i]) : 1e9;
const genSeen = i => i < 2 || S.gens[i - 1] > 0 || S.gens[i] > 0 || S.seen['g' + i];
function buyGen(i, n = 1) { n = Math.min(n, genRoom(i)); if (n < 1) return 0; const c = genCost(i, n); if (c > S.w * (1 + 1e-12)) return 0; S.w = Math.max(0, S.w - c); S.gens[i] += n; S.seen['g' + i] = 1; dirty(); return n; }
const reach = () => { let k = 0; while (k < AREAS.length - 1 && S.lit[k].length >= AREAS[k].lamps) k++; return k; };
const lampCost = a => AREAS[a].b * Math.pow(AREAS[a].g, S.lit[a].length) * mods().lamp * (S.night === 'dear' ? 1000 : 1);
function light(a, k) { if (a > reach() || S.lit[a].length >= AREAS[a].lamps) return false; const c = lampCost(a); if (c > S.w) return false; if (k == null || S.lit[a].includes(k)) { k = 0; while (S.lit[a].includes(k)) k++; } S.w -= c; S.lit[a].push(k); dirty(); return true; }
// inventions waiting to be bought: machine ones appear at INV_AT, big ideas when you have made a quarter of the price
const invList = () => { if (S.night === 'dull') return []; const o = []; GENS.forEach((g, i) => INV_AT.forEach((at, k) => { const id = 'g' + i + '_' + k; if (!S.inv[id] && S.gens[i] >= at) o.push({ id, n: g.inv[k], c: g.c * Math.pow(GG, at) * 9 * mods().cost, d: g.n + ' ×' + INV_X[k], gen: i }); })); for (const t of IDEAS) if (!S.inv[t.id] && S.run >= t.c * .25) o.push(t); return o.sort((a, b) => a.c - b.c); };
function invent(id) { const t = invList().find(x => x.id === id); if (!t || t.c > S.w) return false; S.w -= t.c; S.inv[id] = 1; dirty(); return true; }
const earn = x => { S.w += x; S.run += x; S.life += x; S.ever += x; };
const crankV = () => (1 + power() * .035) * mods().crank;   // one full turn of the handle
/* blackout and dawn */
const sparkGain = () => reach() < 4 && S.lit[3].length < AREAS[3].lamps ? 0 : Math.floor(6 * Math.pow(Math.max(0, S.run) / 5e12, .115) * mods().spark);
const canBlack = () => S.lit[3].length >= AREAS[3].lamps && !S.night;
const beamGain = () => S.lit[6].length < AREAS[6].lamps ? 0 : Math.floor(3 * Math.pow(Math.max(1, S.life) / 1e32, .05) * mods().beam);
const canDawn = () => S.lit[6].length >= AREAS[6].lamps && !S.night;
function clearRun() { S.w = 0; S.run = 0; S.runT = 0; S.gens = GENS.map(() => 0); S.inv = {}; S.lit = AREAS.map(() => []); S.surge = 0; S.moth = 0; dirty(); if (!S.night) { const n = S.tree.mem || 0; for (let a = 0; a < n; a++) S.lit[a] = Array.from({ length: AREAS[a].lamps }, (_, i) => i); } dirty(); }
function blackout() { if (!canBlack()) return 0; const g = sparkGain(); S.sparks += g; S.sparkT += g; S.blacks++; clearRun(); return g; }
function dawnBreak() { if (!canDawn()) return 0; const g = beamGain(); S.beams += g; S.beamT += g; S.dawns++; const keep = {}, k = S.dawn.d_keep || 0; if (k > 0) keep.auto0 = 1; if (k > 1) keep.auto1 = 1; if (k > 2) keep.auto2 = 1; S.tree = keep; S.sparks = 0; S.sparkT = 0; const st = S.dawn.d_start || 0; if (st) { S.sparks = S.sparkT = 10 * Math.pow(4, st - 1); } S.life = 0; clearRun(); return g; }
const nodeCost = (t, n) => Math.ceil(t.c * Math.pow(t.g, n)); const nodeOpen = t => !t.need || S.tree[t.need];
function buyNode(t, isDawn) { const L = isDawn ? S.dawn : S.tree, n = L[t.id] || 0, c = nodeCost(t, n), k = isDawn ? 'beams' : 'sparks'; if (n >= t.max || S[k] < c || !isDawn && !nodeOpen(t)) return false; S[k] -= c; L[t.id] = n + 1; dirty(); return true; }
/* strange nights */
const nightGoal = n => n.goal[Math.min(2, S.nights[n.id] || 0)], nightsOpen = () => S.blacks >= 3 || S.dawns > 0;
function startNight(id) { if (S.night || !nightsOpen()) return false; const n = NIGHTS.find(x => x.id === id); if ((S.nights[id] || 0) >= 3) return false; S.held = null; S.night = id; clearRun(); return true; }
function leaveNight() { if (!S.night) return; S.night = null; clearRun(); }
function nightWon() { if (!S.night) return null; const n = NIGHTS.find(x => x.id === S.night), a = nightGoal(n); if (S.lit[a].length < AREAS[a].lamps) return null; S.nights[n.id] = (S.nights[n.id] || 0) + 1; S.night = null; dirty(); return n; }
/* fireflies */
function rollFly(rnd = Math.random) { const lim = S.dawns > 0 || reach() >= 6 ? 5 : reach() >= 4 || S.blacks ? 4 : reach() >= 3 ? 3 : 2; let tot = 0; RARITY.forEach((r, i) => { if (i < lim) tot += r.w; }); let x = rnd() * tot, k = 0; while (k < lim - 1 && x > RARITY[k].w) x -= RARITY[k++].w; const L = FLIES.filter(f => f.rar === k); return L[Math.floor(rnd() * L.length)]; }
function catchFly(f) { S.flies[f.id] = (S.flies[f.id] || 0) + 1; S.caught++; if (!S.jar.includes(f.id) && S.jar.length < mods().slot) S.jar.push(f.id); dirty(); const bonus = power() * 45 + 5; earn(bonus); return bonus; }
const flyEvery = () => 95 / mods().fly;
/* skills */
const skillOpen = k => S.dawns > 0 || S.blacks > 0 || S.lit[k.need].length >= AREAS[k.need].lamps || reach() > k.need;
function useSkill(id) { const k = SKILLS.find(x => x.id === id); if (!skillOpen(k) || S.cds[id] > 0) return null; S.cds[id] = k.cd * mods().cd; if (id === 'surge') S.surge = 30; if (id === 'thunder') { const v = mods().P * 360 * mods().surge; earn(v); return v; } return 1; }
/* the buyers that run by themselves */
let autoT = 0;
const hasAuto = k => TREE.concat(DAWN).some(t => t.auto === k && (S.tree[t.id] || S.dawn[t.id]));
function autoBuy() {
  if (hasAuto('inv') && S.on.inv) for (const t of invList()) { if (t.c <= S.w) { invent(t.id); } else break; }
  if (hasAuto('lamps') && S.on.lamps) { const a = reach(); for (let k = 0; k < 6; k++) if (S.lit[a].length < AREAS[a].lamps && lampCost(a) <= S.w * .8) light(a); }
  if (hasAuto('gens') && S.on.gens) for (let i = GENS.length - 1; i >= 0; i--) { if (!genSeen(i)) continue; for (let k = 0; k < 4; k++) { const n = Math.max(1, Math.floor(genMax(i) / 2)); if (genCost(i, n) <= S.w * .5) { if (!buyGen(i, n)) break; } else break; } }
  if (hasAuto('black') && S.on.black && canBlack() && sparkGain() >= Math.max(20, S.sparkT * 1.0)) return blackout();
  return 0;
}
/* one step of the world */
function tick(dt) { S.played += dt; S.runT += dt; const p = power(); earn(p * dt); if (S.surge > 0) S.surge = Math.max(0, S.surge - dt); for (const k in S.cds) S.cds[k] = Math.max(0, S.cds[k] - dt); let out = null; if (S.night === 'moth') { S.moth += dt; if (S.moth > 30) { S.moth = 0; const a = reach(), L = S.lit[a].length ? S.lit[a] : null; if (L) { out = [a, L.pop()]; dirty(); } } } autoT += dt; if (autoT > .5) { autoT = 0; const b = autoBuy(); if (b) return { black: b }; } return out ? { moth: out } : null; }
/* time away: a share of full power, up to a number of hours */
function away(sec) { const m = mods(), t = Math.min(sec, m.cap * 3600), v = m.P * t * m.off; if (v > 0) earn(v); for (const k in S.cds) S.cds[k] = Math.max(0, S.cds[k] - sec); return { v, t, full: sec > m.cap * 3600 }; }
/* achievements: name, what for, test, how far */
const ACH = []; { const A = (n, d, f, p) => ACH.push({ id: 'a' + ACH.length, n, d, f, p });
  const areaN = ['Good Night Light', 'Everyone Downstairs', 'Block Party', 'Clock In', 'Skyscraper, Skylighter', 'Coast to Coast', 'Round and Bright', 'Good Neighbours', 'Rise and Shine']; AREAS.forEach((a, i) => A(areaN[i], (i === 8 ? 'Light ' : 'Light all of ') + a.n.replace(/^(The|All) (Whole )?/, m => m.toLowerCase()), () => S.seen['a' + i]));
  [['Warming Up', 1e3], ['Kilo What?', 1e6], ['Bright Spark', 1e9], ['Highly Charged', 1e13], ['Shocking', 1e18], ['Current Affairs', 1e24], ['Beyond Meter', 1e32], ['Ohm My', 1e42], ['Watt Next', 1e55], ['Let There Be', 1e70]].forEach(([n, v]) => A(n, 'Make ' + fmtA(v) + ' watts in all', () => S.ever >= v, () => Math.log10(S.ever + 1) / Math.log10(v)));
  GENS.forEach((g, i) => { const nm = ['Crank It Up', 'Wheely Fast', 'Hot Potato', 'Spin Class', 'Second Wind', 'Go With the Flow', 'Moonlighting', 'Hot Tip', 'Give a Dam', 'Under the Weather', 'Star Quality', 'Pulling Together', 'Dream Job', 'From the Start'][i]; A(nm, 'Own 50 of ' + g.n, () => S.gens[i] >= 50, () => S.gens[i] / 50); A(nm + ' II', 'Own 200 of ' + g.n, () => S.gens[i] >= 200, () => S.gens[i] / 200); });
  [['Cranky', 50], ['Winding Road', 500], ['Arm Day', 3000], ['Wrists of Steel', 15000]].forEach(([n, v]) => A(n, 'Turn the crank ' + v + ' times', () => S.turns >= v, () => S.turns / v));
  [['Gotcha', 1], ['Jar Head', 15], ['Night Garden', 75], ['Swarm', 300], ['The Whole Meadow', 1000]].forEach(([n, v]) => A(n, 'Catch ' + v + (v > 1 ? ' fireflies' : ' firefly'), () => S.caught >= v, () => S.caught / v));
  [['Half the Meadow', 12], ['Every Last One', 24]].forEach(([n, v]) => A(n, 'Meet ' + v + ' kinds of firefly', () => Object.keys(S.flies).length >= v, () => Object.keys(S.flies).length / v));
  [['Who Turned That Off?', 1], ['Used to It', 5], ['Lights Out Club', 20], ['Old Friend, the Dark', 60]].forEach(([n, v]) => A(n, 'Have ' + v + (v > 1 ? ' blackouts' : ' blackout'), () => S.blacks >= v, () => S.blacks / v));
  [['Five More Minutes', 1], ['Snooze Button', 3], ['Morning Person', 8], ['Every Single Day', 20]].forEach(([n, v]) => A(n, 'See ' + v + (v > 1 ? ' dawns' : ' dawn'), () => S.dawns >= v, () => S.dawns / v));
  [['That Was Strange', 1], ['Stranger Still', 6], ['Strangest', 12], ['Nothing Is Strange', 18]].forEach(([n, v]) => A(n, 'Win ' + v + (v > 1 ? ' strange nights' : ' strange night'), () => nightSum() >= v, () => nightSum() / v));
  [['Pocketful', 100], ['Glowing Pockets', 5000], ['Pockets on Fire', 250000]].forEach(([n, v]) => A(n, 'Hold ' + fmtA(v) + ' sparks earned', () => S.sparkT >= v, () => S.sparkT / v));
  A('Early Night', 'Light Little Dimsby within 10 minutes of a blackout', () => S.seen.fast); A('Good Morning', 'Wake the sun', () => S.woke > 0); }
function fmtA(v) { const e = Math.floor(Math.log10(v) / 3 + 1e-9); return e < SUF.length ? Math.round(v / Math.pow(1000, e)) + SUF[e] : '1e' + Math.round(Math.log10(v)); }
const nightSum = () => Object.values(S.nights).reduce((a, b) => a + b, 0);
function achCheck() { const got = []; AREAS.forEach((a, i) => { if (S.lit[i].length >= a.lamps) S.seen['a' + i] = 1; }); if (S.blacks && S.lit[3].length >= AREAS[3].lamps && S.runT < 600 && !S.night) S.seen.fast = 1; for (const a of ACH) if (!S.ach[a.id] && a.f()) { S.ach[a.id] = 1; got.push(a); } if (got.length) dirty(); return got; }
// one number for the leaderboards: it only ever goes up
const brightness = () => Math.floor(100 * Math.log10(1 + S.ever)) + S.blacks * 5 + S.dawns * 250 + Object.keys(S.ach).length * 10 + (S.woke ? 5000 : 0);
if (typeof module !== 'undefined') module.exports = { get S() { return S; }, set S(v) { S = v; M = null; }, fresh, fmt, fmtT };
