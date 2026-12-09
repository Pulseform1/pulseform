/* ---------- the simulation: fixed steps from a seed, so every device in a room sees the same run ---------- */
const DT = 1 / 30;
function rng32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let S = null;
const tw = k => S.T.tw === k || (S.T.tw === 'all' && (k === 'wind' || k === 'rush' || k === 'armor'));
const ev = (e, x, o) => { if (S.ev.length < 80) S.ev.push(Object.assign({ e, x }, o)); };
function newTower(ti, seed, o = {}) {
  const r = rng32(seed), h = []; let y = 0;
  for (let c = 0; c < COLS; c++) { if (c > 3 && c < DOOR - 3 && r() < .2) y = Math.max(0, Math.min(2, y + (r() < .5 ? -1 : 1))); if (c >= DOOR - 3) y = Math.max(0, y - 1); h.push(y); }
  S = { ti, T: TOWERS[ti % 10], seed, r, h, traps: [], floor: {}, air: {}, hp: 10, maxHp: 10, wave: 0, heroes: [], queue: [], barrels: [], tick: 0, time: 0, stopped: 0, got: 0,
    perks: {}, ev: [], pend: [], nid: 1, coins: 0, running: false, gust: 0, fury: false, endless: !!o.endless, wstop: 0, wn: 0 };
  return S;
}
const WIDE = { conveyor: 3 };
function canPlace(k, col) { const d = TRAP[k], m = d.s === 'f' ? S.floor : S.air, w = WIDE[k] || 1; for (let i = 0; i < w; i++) if (col + i < 2 || col + i > DOOR - 2 || m[col + i]) return false; return true; }
function fresh(t) { t.cd = 0; t.t = 0; t.off = 0; t.board = false; t.drop = 0; t.uses = t.k === 'spikes' ? 10 : t.k === 'banana' ? 6 : t.k === 'trapdoor' ? 3 : 1; t.hp = 12; }
function placeTrap(k, col) {
  if (!canPlace(k, col)) return null;
  const d = TRAP[k], m = d.s === 'f' ? S.floor : S.air, t = { id: S.nid++, k, col, w: WIDE[k] || 1, s: d.s, an: 0 }; fresh(t);
  for (let i = 0; i < t.w; i++) m[col + i] = t; S.traps.push(t); return t;
}
function removeTrap(t) { const m = t.s === 'f' ? S.floor : S.air; for (let i = 0; i < t.w; i++) delete m[t.col + i]; S.traps.splice(S.traps.indexOf(t), 1); }
function buildQueue() {
  const w = S.wave, d = S.endless ? Math.floor((w - 1) / 8) : S.ti, r = S.r, who = S.T.who, q = [];
  const n = Math.round(4 + Math.min(w, 14) * (3 + Math.min(d, 9) * .45));
  const kinds = who.slice(0, Math.min(who.length, 2 + Math.floor(w / 2)));
  let t = 1.5;
  for (let i = 0; i < n; i++) {
    let k = kinds[Math.floor(r() * kinds.length)]; if (k === 'tank' && r() < .55) k = 'walker';
    q.push({ at: t, k, drop: tw('drop') && r() < .25 });
    t += tw('rush') ? (i % 4 === 3 ? 3.2 : .4) : Math.max(.5, 1.35 - w * .06 - d * .03) * (.7 + r() * .6);
  }
  if (w % 4 === 0) q.push({ at: t + 2, k: who[(w + d) % who.length], boss: true });
  S.hs = 1 + d * .1 + (w - 1) * (.24 + Math.min(d, 9) * .03) + Math.pow(Math.max(0, w - 8), 1.6) * .08;
  return q;
}
function startWave() {
  S.wave++; if (S.endless) S.T = TOWERS[Math.floor((S.wave - 1) / 8) % 10];
  S.traps.forEach(fresh); S.queue = buildQueue(); S.wn = S.queue.length; S.heroes = []; S.barrels = []; S.time = 0; S.tick = 0; S.wstop = 0; S.wgot = 0; S.running = true; S.fury = false; S.gust = 0; S.pend = [];
}
function spawn(q, x) {
  const H = HEROES[q.k], r = S.r;
  const h = { id: S.nid++, k: q.k, x: x != null ? x : q.drop ? 8 + r() * 5 : 0, y: 0, hp: Math.ceil(H.hp * S.hs * (q.boss ? 7 : 1)), v: H.v * 1.5 * (q.boss ? .75 : 1), sh: (q.k === 'shield' ? 3 : 0) + (tw('armor') ? 1 : 0) + (q.boss ? 2 : 0),
    st: 0, fz: 0, nap: 0, cage: 0, air: null, jcd: 0, bal: q.k === 'balloon', seen: {}, grit: q.boss ? .4 : 1, boss: !!q.boss, port: false, dis: q.k === 'disarmer', brd: q.k === 'builder', fall: q.drop ? 1.3 : 0, wob: r() * 6, fl: 0, lc: -1 };
  h.max = h.hp; S.heroes.push(h); return h;
}
function kill(h, how) {
  if (h.dead) return; h.dead = true; S.stopped++; S.wstop++; S.coins += h.boss ? 5 : 1; ev(how || 'pop', h.x, { k: h.k, y: h.y, boss: h.boss });
  if (h.k === 'twins' && how !== 'fall') for (let i = 0; i < 2; i++) { const c = spawn({ k: 'runner' }, Math.max(0, h.x - i * .5)); c.st = .5 + i * .3; }
}
function hurt(h, d, hit) {
  if (h.dead) return;
  if (hit && h.sh > 0) { h.sh--; ev('clang', h.x); return; }
  h.hp -= d * (1 + .25 * (S.perks.dmg || 0)); h.fl = .15; if (h.hp <= 0) kill(h);
}
function popB(h) { if (h.bal) { h.bal = false; h.st = Math.max(h.st, .5); ev('bpop', h.x); } }
function knock(h, n) {
  if (h.dead || h.air) return;
  if (h.k === 'tank' || S.fury || h.grit < .2) return;
  n *= (1 + .3 * (S.perks.knock || 0)) * (tw('ice') ? 2 : 1) * (S.T.tw === 'moon' ? 1.5 : 1) * h.grit; h.grit *= .7;
  h.air = { t: 0, T: .45 + n * .05, x0: h.x, x1: Math.max(0, h.x - n), ht: 1 + n * .22 }; popB(h);
}
const near = (h, a, b) => !h.dead && h.x >= a && h.x < b;
function stepTrap(t) {
  if (t.off > 0) { t.off -= DT; return; }
  t.t += DT; if (t.cd > 0) t.cd -= DT; if (t.an > 0) t.an -= DT;
  const c = t.col, L = S.heroes, every = p => Math.floor(t.t / p) !== Math.floor((t.t - DT) / p);
  const fire = (cd, a, b, max, fn) => { if (t.cd > 0) return; let n = 0; for (const h of L) if (near(h, a, b) && !h.air && !h.fall && n < max) { fn(h); n++; } if (n) { t.cd = cd; t.an = .5; ev(t.k, c + .5); } };
  switch (t.k) {
    case 'swing': if (every(1.2)) for (const h of L) if (near(h, c - .7, c + 1.7) && !h.air) { popB(h); hurt(h, 2, true); knock(h, 2); ev('bonk', h.x); } break;
    case 'piano':
      if (t.drop > 0) { t.drop -= DT; if (t.drop <= 0) { for (const h of L) if (near(h, c - .4, c + 1.4)) { popB(h); hurt(h, 6, true); } t.cd = 5; t.an = 1; ev('piano', c + .5); } }
      else if (t.cd <= 0 && L.some(h => near(h, c - .1, c + 1.1) && !h.air)) t.drop = .35;
      break;
    case 'crusher': if (every(2)) { t.an = .4; let n = 0; for (const h of L) if (near(h, c - .15, c + 1.15)) { popB(h); hurt(h, 4, true); n++; } ev('slam', c + .5, { n }); } break;
    case 'flame': if (t.t % 3 < 1.5) for (const h of L) if (near(h, c - .2, c + 1.2) && !h.air) { popB(h); hurt(h, 3.2 * DT, false); } break;
    case 'barrel': if (every(4)) { S.barrels.push({ x: c, a: 0 }); ev('roll', c); } break;
    case 'freeze': fire(5, c - 2, c + 3, 99, h => { h.fz = h.boss ? .7 : 1.6; }); break;
    case 'cannon': if (t.cd <= 0) { let b = null; for (const h of L) if (near(h, c - 10, c + .5) && !h.air && (!b || h.x > b.x)) b = h; if (b) { popB(b); hurt(b, 3, true); t.cd = 2.2; t.an = .3; ev('shot', c, { to: b.x }); } } break;
    case 'flower': fire(6, c - 1.5, c + 2.5, 99, h => { h.nap = h.boss ? 1.2 : 3; }); break;
    case 'bubbles': fire(6, c - 1.5, c + 2.5, 3, h => { if (h.k !== 'tank' && !h.boss) h.air = { t: 0, T: 2.5, x0: h.x, x1: Math.max(0, h.x - 6), ht: 3, bub: true }; }); break;
    case 'zapper': fire(3, c - 3, c + 4, 3, h => { popB(h); hurt(h, 3, true); ev('zap', c + .5, { to: h.x }); }); break;
    case 'cage': fire(8, c - 1, c + 2, 3, h => { h.cage = h.boss ? 1.5 : 4; }); break;
    case 'tornado': fire(7, c - 1.5, c + 2.5, 99, h => knock(h, 8)); break;
  }
}
function stepHero(h) {
  if (h.fl > 0) h.fl -= DT;
  if (h.air) { const a = h.air; a.t += DT; const f = Math.min(1, a.t / a.T); h.x = a.x0 + (a.x1 - a.x0) * f; h.y = Math.sin(Math.PI * f) * a.ht; if (f >= 1) { h.air = null; h.y = 0; h.st = Math.max(h.st, a.slip ? 1.2 : .25); } return; }
  if (h.fall > 0) { h.fall -= DT; h.y = h.fall * 4; return; } h.y = 0;
  if (h.jcd > 0) h.jcd -= DT;
  if (S.fury) h.fz = h.nap = h.cage = h.st = 0;
  if (h.fz > 0) { h.fz -= DT; return; } if (h.nap > 0) { h.nap -= DT; return; } if (h.cage > 0) { h.cage -= DT; return; } if (h.st > 0) { h.st -= DT; return; }
  let v = h.v * (1 - .08 * (S.perks.slow || 0)) * (S.gust > 0 ? 1.7 : 1) * (S.fury ? 2 : 1);
  const c = Math.floor(h.x), t = S.floor[c], enter = c !== h.lc; h.lc = c; h.bash = false;
  if (t && !h.bal && !(t.off > 0)) {
    if (h.k === 'jumper' && enter && t.k !== 'wall' && h.jcd <= 0) { h.jcd = 4; h.air = { t: 0, T: .55, x0: h.x, x1: h.x + (S.T.tw === 'moon' ? 4 : 2.2), ht: 1.6 }; return; }
    if (h.dis && t.k !== 'wall' && t.k !== 'trapdoor') { t.off = 8; h.dis = false; h.st = .6; ev('off', c + .5); return; }
    switch (t.k) {
      case 'spring': if (t.cd <= 0) { t.cd = 1.2; t.an = .3; knock(h, 5); ev('boing', c + .5); } break;
      case 'spikes': if (t.uses > 0 && !(h.seen[t.id] > S.time)) { h.seen[t.id] = S.time + 1.2; t.uses--; hurt(h, 2, true); ev('stab', c + .5); } break;
      case 'glue': v *= tw('ice') ? .66 : .33; break;
      case 'trapdoor':
        if (t.board || t.uses <= 0 || h.k === 'tank' || h.boss) break;
        if (h.brd) { t.board = true; h.brd = false; h.st = 1.2; ev('board', c + .5); return; }
        if (h.k === 'climber') { if (!h.seen[t.id]) { h.seen[t.id] = 1; h.st = 2; hurt(h, 1, false); } break; }
        t.uses--; t.an = .4; kill(h, 'fall'); return;
      case 'banana': if (t.uses > 0 && t.cd <= 0) { t.uses--; t.cd = .4; knock(h, 3); if (h.air) h.air.slip = true; ev('slip', c + .5); } break;
      case 'glove': if (t.cd <= 0) { t.cd = 2.5; t.an = .4; hurt(h, 1, true); knock(h, 6); ev('punch', c + .5); } break;
      case 'portal': if (t.cd <= 0 && !h.port) { h.port = true; t.cd = 3; t.an = .5; ev('port', h.x); h.x = 0; h.st = .4; return; } break;
      case 'conveyor': v = Math.max(-.4, v - 1.35); break;
      case 'wall': if (t.hp > 0) { if (h.k === 'climber') v *= .4; else { t.hp -= DT * (h.boss ? 4 : h.k === 'tank' ? 2 : 1); v = 0; h.bash = true; if (t.hp <= 0) ev('crumble', c + .5); } } break;
      case 'scarecrow': if (!h.seen[t.id]) { h.seen[t.id] = 1; h.st = h.boss ? .8 : 2; ev('yell', h.x); return; } break;
      case 'statue': if (!h.seen[t.id]) { h.seen[t.id] = 1; h.st = 1.5; S.coins++; ev('coin', h.x); return; } break;
    }
    if (h.air || h.dead) return;
  }
  for (const a of S.traps) {
    if (a.s !== 'a' || a.off > 0) continue;
    if (a.k === 'fan' && h.x >= a.col - 3 && h.x < a.col + 1) v = h.bal ? -1.3 : v * .45;
    else if (a.k === 'bees' && h.x >= a.col - 2 && h.x < a.col + 3) { v *= .7; popB(h); hurt(h, .9 * DT, false); if (h.dead) return; }
    else if (a.k === 'magnet' && h.x >= a.col - 2 && h.x < a.col + 3) { if (h.sh) { h.sh = 0; ev('clang', h.x); } if (h.k === 'tank' || h.boss) v *= .5; }
  }
  h.x = Math.max(0, h.x + v * DT);
  if (h.x >= DOOR) { h.dead = true; h.in = true; const d = h.boss ? 4 : h.k === 'thief' ? 2 : 1; S.hp = Math.max(0, S.hp - d); S.got++; S.wgot++; ev('knock', DOOR, { d }); }
}
// one step. Returns true when the wave is over.
function step() {
  if (!S.running) return true;
  S.tick++; S.time += DT;
  for (let i = S.pend.length - 1; i >= 0; i--) if (S.pend[i].tick <= S.tick) { placeTrap(S.pend[i].k, S.pend[i].col); S.pend.splice(i, 1); }
  while (S.queue.length && S.queue[0].at <= S.time) spawn(S.queue.shift());
  if (tw('wind')) { const p = S.time % 6; if (p >= 4.5 && S.gust <= 0) ev('gust', 0); S.gust = p >= 4.5 ? 1 : 0; }
  if (!S.fury && S.time > 60) { S.fury = true; ev('fury', 14); }
  for (const t of S.traps) stepTrap(t);
  for (const b of S.barrels) { b.x -= 4 * DT; b.a -= .3; for (const h of S.heroes) if (!h.dead && !h.air && !h.bal && Math.abs(h.x - b.x) < .5) { hurt(h, 2, true); knock(h, 2); b.x = -9; ev('bonk', h.x); break; } }
  S.barrels = S.barrels.filter(b => b.x > -1);
  const n = S.heroes.length; for (let i = 0; i < n; i++) if (!S.heroes[i].dead) stepHero(S.heroes[i]);
  for (const m of S.heroes) if (m.k === 'healer' && !m.dead) for (const h of S.heroes) if (h !== m && !h.dead && Math.abs(h.x - m.x) < 2 && h.hp < h.max) h.hp = Math.min(h.max, h.hp + .8 * DT);
  S.heroes = S.heroes.filter(h => !h.dead);
  if (S.hp <= 0 || (!S.queue.length && !S.heroes.length)) { S.running = false; return true; }
  return false;
}
