  let S = null;
  const SV = () => { const s = K.save; if (!s.dd) s.dd = NEW(); return s.dd; }, save = () => { if (!K.bot) K.persist(); };
  const report = () => { K.score = S.deep; try { if (!K.bot && S.deep > 0 && window.parent !== window) window.parent.postMessage({ pbx: 'score', score: S.deep }, location.origin); } catch (e) {} };
  /* ---------- relics: they last until you go home (or fall) ---------- */
  const RELICS = {
    whet: { n: 'Whetstone', d: 'Slash faces +1', ic: 'atk' }, ember: { n: 'Ember Heart', d: 'Fire splash hits the others in full', ic: 'fire' },
    rime: { n: 'Rime Lens', d: 'Frost faces also give 2 block', ic: 'frost' }, rod: { n: 'Storm Rod', d: 'Shock faces +2', ic: 'prc' },
    gland: { n: 'Venom Gland', d: 'Poison you deal +50%', ic: 'psn' }, fang: { n: 'Vampire Fang', d: 'Heal 2 on every weak hit', ic: 'drain' },
    glass: { n: 'Hourglass', d: '+1 reroll every turn', ic: 'up' }, clover: { n: 'Lucky Clover', d: 'A 19 counts as a natural 20', ic: 'crit' },
    keg: { n: 'Powder Keg', d: 'ALL-IN RUSH deals +50%', ic: 'explode' }, shell: { n: 'Turtle Shell', d: '+3 block every turn', ic: 'blk' },
    purse: { n: 'Fat Purse', d: '+25% gold this trip', ic: 'coin' }, bell: { n: 'Echo Bell', d: 'Every ONE MORE heals 3', ic: 'hp' },
  };
  const has = k => !!(run && run.relics && run.relics.includes(k)), natAt = () => has('clover') ? 19 : 20;
  /* ---------- the hero's numbers ---------- */
  function hero() { const H = { max: 30 + (S.lv - 1) * 4, blk: 0, rr: 2, regen: 0, thorns: 0, gold: 0, steal: 0 };
    for (const sl of SLOTS) { const A = S.armor[sl]; if (A) for (const [k, v] of Object.entries(A.s)) H[k === 'hp' ? 'max' : k] += v; }
    if (run) { H.max += run.bl.hp; H.blk += run.bl.blk; H.rr += run.bl.rr; H.gold += run.bl.gold; if (has('glass')) H.rr++; if (has('shell')) H.blk += 3; if (has('purse')) H.gold += 25; } return H; }
  const xpNeed = lv => 15 + lv * lv * 7;
  /* ---------- state ---------- */
  let mode = 'town', panel = null, run = null, C = null, doors = [], loot = null, event = null, sel = null, t = 0, Q = [], qi = -1, msgs = [], rolled = null, botT = 0, stop = 0;
  // the hero on the stage: where it stands, what it is doing, and how far it has dashed
  const HX = 250, HY = 470; let hpShow = 0, lootT = 0, hA = { k: 'idle', t: 0, d: 1 }, heroHit = 0, hxOff = 0, hxGoal = 0, hxV = 0;
  const heroAct = (k, d = .5) => { hA = { k, t: 0, d }; };
  const say = (s, c = '#fff') => { msgs.push({ s, c, t: 0 }); if (msgs.length > 3) msgs.shift(); };
  // the action queue: each step waits its delay after the one before it; a step that queues more puts them right after itself
  const after = (d, fn) => { if (qi >= 0) Q.splice(qi++, 0, { t: d, fn }); else Q.push({ t: d, fn }); };
  /* ---------- town ---------- */
  function restock() { const q = Math.min(S.bosses, 5); S.stock = [0, 1, 2, 3].map(i => genArmor(Math.max(0, q - (i === 0 ? 1 : 0)) + (i === 3 && R() < .5 ? 1 : 0), null, i === 3 ? 1 : 0)); }
  function newBounty() { const reach = Math.min(4, S.bosses), b = BIO[Math.floor(R() * (reach + 1))], tp = pick(['kill', 'kill', 'floor', 'elite', 'gold']), sc = 1 + S.bosses;
    if (tp === 'kill') { const k = pick(b.mobs), n = 4 + Math.floor(R() * 5); return { tp, k, n, at: 0, rw: Math.round((25 + n * 6) * sc), txt: `Slay ${n} ${MON[k].n}${MON[k].n.endsWith('m') ? '' : 's'}` }; }
    if (tp === 'floor') { const n = Math.max(3, S.deep + 1 + Math.floor(R() * 2)); return { tp, n, at: S.deep, rw: Math.round(30 + n * 14), txt: `Reach floor ${n}` }; }
    if (tp === 'elite') { const n = 2 + Math.floor(R() * 2); return { tp, n, at: 0, rw: Math.round(60 * sc + n * 20), txt: `Defeat ${n} elites` }; }
    const n = Math.round(120 * sc / 10) * 10; return { tp: 'gold', n, at: 0, rw: Math.round(n * .4), txt: `Bring home ${n} gold in one trip` }; }
  function fillBounties() { S.bounties = S.bounties.filter(b => !b.claimed); while (S.bounties.length < 3) S.bounties.push(newBounty()); }
  const bounty = (tp, k, n = 1) => { for (const b of S.bounties) { if (b.claimed || b.tp !== tp) continue; if (tp === 'kill' && b.k !== k) continue; if (tp === 'floor') b.at = Math.max(b.at, n); else b.at = Math.min(b.n, b.at + n); } };
  function sleep() { const H = hero(); S.hp = H.max; S.day++; restock(); fillBounties(); save(); cut('sleep', 1.5); say('You sleep like a rock. HP full, the shops have new stock.', '#5cf28a'); K.chime(392, [0, 4, 7, 12]); }
  /* ---------- the run ---------- */
  function enter(f) { run = { f, room: 0, gold: 0, bl: { hp: 0, blk: 0, rr: 0, gold: 0 }, earned: 0, relics: [] }; if (f > S.deep) { S.deep = f; bounty('floor', null, f); report(); } panel = null; mode = 'map'; newDoors(); if (S.hp < 1) S.hp = 1; K.sfx(180, .4, 'sawtooth', .06, -60); wipe(); }
  function newDoors() {
    const f = run.f;
    if (isBoss(f)) { doors = ['boss']; return; }
    const W = [['fight', 46], ['elite', f >= 2 ? 13 : 0], ['treasure', 12], ['camp', run.room === 2 ? 22 : 10], ['shrine', 8], ['mystery', 8]], tot = W.reduce((a, w) => a + w[1], 0), one = () => { let x = R() * tot; for (const [k, w] of W) { if ((x -= w) < 0) return k; } return 'fight'; };
    const n = R() < .35 ? 3 : 2; doors = []; let guard = 0; while (doors.length < n && guard++ < 40) { const k = one(); if (!doors.includes(k) || k === 'fight') doors.push(k); } if (!doors.includes('fight') && !doors.includes('elite')) doors[0] = 'fight';
  }
  function openDoor(k) {
    K.sfx(240, .15, 'triangle', .06, 80);
    if (k === 'mystery') k = pick(['fight', 'treasure', 'idol', 'fountain', 'camp']);
    if (k === 'fight' || k === 'elite' || k === 'boss') return fight(k);
    wipe();
    if (k === 'treasure') { const g = gain(Math.round((14 + run.f * 5) * (.8 + R() * .5))); event = { k: 'treasure', txt: `A chest! +${g} gold.` }; if (R() < .2) relicOffer(() => { event = null; nextRoom(); }); else if (R() < .55) lootOffer(1, 0); else mode = 'event'; K.chime(659, [0, 4, 7]); return; }
    if (k === 'camp') { event = { k: 'camp' }; mode = 'event'; return; }
    if (k === 'shrine') { const B = [['rr', 1, '+1 reroll every turn'], ['hp', 8, '+8 max HP (and heal 8)'], ['blk', 2, '+2 block every turn'], ['gold', 30, '+30% gold'], ['heal', 0, 'heal to full']]; const a = pick(B); let b = pick(B); while (b === a) b = pick(B); event = { k: 'shrine', opts: [a, b] }; mode = 'event'; return; }
    if (k === 'idol') { event = { k: 'idol' }; mode = 'event'; return; }
    if (k === 'fountain') { const H = hero(), h = Math.round(H.max * .25); S.hp = Math.min(H.max, S.hp + h); event = { k: 'fountain', txt: `A clear fountain. You drink: +${h} HP.` }; mode = 'event'; return; }
  }
  function gain(g) { g = Math.round(g * (1 + hero().gold / 100)); run.gold += g; run.earned += g; return g; }
  function nextRoom() { loot = null; event = null; C = null; run.room++; wipe(); if (run.room >= 3 || isBoss(run.f)) { mode = 'stairs'; return; } mode = 'map'; newDoors(); }
  function deeper() { run.f++; run.room = 0; if (run.f > S.deep) { S.deep = run.f; bounty('floor', null, run.f); report(); } mode = 'map'; newDoors(); save(); wipe(); K.sfx(140, .5, 'sawtooth', .05, -40); }
  function goHome() { S.gold += run.gold; bounty('gold', null, run.gold); say(`Home safe: +${run.gold} gold banked. Sleep at the inn to heal.`, '#ffd23f'); run = null; mode = 'town'; panel = null; save(); wipe(); K.chime(523, [0, 4, 7]); }
  /* ---------- combat ---------- */
  // where monsters stand (their feet): the boss takes the middle when it has company
  const SPOTS = { 1: [[910, 470]], 2: [[800, 470], [1075, 470]], 3: [[705, 476], [905, 452], [1105, 476]] };
  // (mercy: a boss that keeps beating you starts weaker each time, down to 60% of its HP)
  function mkEnemy(k, f, elite) { const M = MON[k], lf = (f - 1) % 5, lo = loopOf(f), bi = Math.floor((f - 1) / 5), hs = M.boss ? 1 + lo * 1.1 : (1 + lf * .12) * (1 + bi * .27), ds = M.boss ? 1 + lo * .55 : (1 + lf * .07) * (1 + bi * .2);
    const mercy = M.boss ? Math.max(.6, 1 - .08 * ((S.tries || {})[k] || 0)) : 1, hp = Math.round(M.hp * hs * (elite ? 1.7 : 1) * mercy * (M.boss ? HPB : HPX));
    return { k, n: (elite ? 'Elite ' : '') + M.n, sh: M.sh, c: M.c, hp, max: hp, blk: 0, str: 0, psn: 0, ds: ds * (elite ? 1.3 : 1), mv: null, mi: Math.floor(R() * M.mv.length), boss: !!M.boss, elite, hit: 0, lunge: 0, dead: false, x: 0, y: 0, die: 0,
      down: false, crack: 0, chill: 0, keep: false, omT: -1, wk: M.shift ? pick(EL) : null, sz: M.boss ? 2.4 : elite ? 1.18 : 1, seed: R() * 9 }; }
  // monsters hit harder than they used to, because a weak spot now gives you a whole extra roll
  const HPX = 1.35, HPB = 1.45;
  // a boss stands at the back right, filling the room; anything it brings stands in front of it
  function place() { if (C.en.some(e => e.boss && !e.dead)) { let j = 0; const F = [[700, 490], [830, 500]]; for (const e of C.en.filter(e => !e.dead)) { const p = e.boss ? [990, 478] : F[j++] || [640, 490]; e.tx = p[0]; e.ty = p[1]; if (!e.x) { e.x = p[0] + 320; e.y = p[1]; } } return; }
    const L = C.en.filter(e => !e.dead).sort((a, b) => b.boss - a.boss), P = SPOTS[Math.min(3, L.length)] || SPOTS[3], order = L.length === 3 ? [1, 0, 2] : L.length === 2 ? [1, 0] : [0];
    L.forEach((e, i) => { const p = P[order[i]] || [700 + i * 120, 470]; e.tx = p[0]; e.ty = p[1]; if (!e.x) { e.x = p[0] + 320; e.y = p[1]; } }); }
  function fight(kind) {
    const f = run.f, B = bioOf(f), en = [];
    if (kind === 'boss') en.push(mkEnemy(B.boss, f));
    else { en.push(mkEnemy(pick(B.mobs), f, kind === 'elite')); const n2 = kind === 'elite' ? (f % 5 >= 3 && R() < .4 ? 1 : 0) : (R() < .25 + (f % 5) * .12 ? 1 : 0) + (f % 5 >= 3 && R() < .3 ? 1 : 0); for (let i = 0; i < n2; i++) en.push(mkEnemy(pick(B.mobs), f)); }
    C = { en, kind, dice: S.dice.map(d => ({ d, fi: 0, lock: false, spin: 0, cursed: false })), rr: 0, phase: 'busy', tgt: 0, pblk: 0, ppsn: 0, curse: 0, frozen: 0, turn: 0, om: false, chain: 0 };
    if (kind === 'boss') { C.bossK = en[0].k; C.bossN = en[0].n; }
    en.forEach(intent); place(); en.forEach((e, i) => { if (!e.boss) { e.x = e.tx; e.dy = -340 - i * 170; e.vy = 0; } }); WARM = []; en.forEach(warmMon); MON[en[0].k].mv.forEach(m => { if (m[0] === 'summon') warmMon(mkEnemy(m[1], f)); }); mode = 'combat'; heroAct('idle'); hxOff = -330; hxGoal = 0; wipe();
    if (kind === 'boss') { const tr = (S.tries || {})[en[0].k] || 0; cut('boss', 2.2, { n: en[0].n, f, tr }); bossEnter(en[0]); if (tr) say(`${en[0].n} is still hurt from your last fight (-${Math.round(Math.min(.4, tr * .08) * 100)}% HP)`, '#ffb36a'); K.shake(8); K.sfx(70, .9, 'sawtooth', .1, -30); after(2.2, pTurn); }
    else { if (kind === 'elite') say('An elite blocks the way!', '#ff5a8a'); after(.75, pTurn); }
  }
  const DMG = ['atk', 'multi', 'drain', 'explode'];
  const mvVal = (e, m) => { const v = m[1] || 0; if (DMG.includes(m[0])) { const x = Math.round(v * e.ds) + e.str; return e.chill ? Math.max(1, Math.round(x * .6)) : x; } return ['blk', 'heal'].includes(m[0]) ? Math.round(v * (.7 + e.ds * .3)) : ['psn', 'burn'].includes(m[0]) ? Math.round(v * (.8 + e.ds * .2)) : v; };
  const baseAtk = e => { const a = MON[e.k].mv.find(m => m[0] === 'atk'); return a ? a[1] : 6; };
  function intent(e) {
    const M = MON[e.k];
    if (M.shift) { let w = e.wk; while (w === e.wk) w = pick(EL); e.wk = w; }
    if (e.charged) { const big = Math.max(...M.mv.filter(m => m[0] === 'atk').map(m => m[1]), 6); e.mv = ['atk', Math.round(big * 2.4)]; e.charged = false; e.big = true; return; }
    e.big = false; e.mi = (e.mi + 1 + (R() < .25 ? 1 : 0)) % M.mv.length; e.mv = M.mv[e.mi];
    if (e.mv[0] === 'summon' && C && C.en.filter(q => !q.dead).length >= 3) e.mv = ['atk', baseAtk(e)];
  }
  /* ---------- weak spots ---------- */
  // what an element does to a monster: 'w' weak, 'r' resists, 'n' nothing, '' normal
  const affOf = (e, el) => { const M = MON[e.k]; return M.shift ? (el === e.wk ? 'w' : '') : (M.af && M.af[el]) || ''; };
  // what the player has found out (undefined: not tried yet); the Hollow Crown shows its own on its brow
  const known = (e, el) => MON[e.k].shift ? affOf(e, el) || '-' : ((S.know || {})[e.k] || {})[el];
  let kFlash = {};
  function learn(e, el) { if (MON[e.k].shift) return; const kn = S.know[e.k] = S.know[e.k] || {}; if (!kn[el]) { kn[el] = affOf(e, el) || '-'; kFlash[e.k + el] = t; } }
  /* ---------- the player's turn ---------- */
  function rollOne(c, thr, del = 0) { c.side = 1 + Math.floor(R() * 20); c.fi = (c.side - 1) % 6; c.nat = c.side >= natAt(); c.dur = (thr ? .72 : .55) + R() * .2; c.del = del; c.spin = c.dur + del; c.thr = thr; c.turns = (thr ? 4 : 2) + Math.floor(R() * 3); c.sd = Math.floor(R() * 5); c.bi = 0; c.done = false; }
  // where a rolling die is: how far it still has to travel, how high it bounces, how far it has tumbled
  const BOUNCES = 3;
  function dieMotion(c) { if (!(c.spin > 0) || !c.dur) return null; const el = Math.max(0, c.dur + c.del - c.spin), f = Math.min(1, el / c.dur), e = 1 - Math.pow(1 - f, 2.2);
    return { pre: el <= 0, f, dx: c.thr ? -560 * (1 - e) : 0, h: (c.thr ? 150 : 90) * Math.abs(Math.sin(Math.PI * Math.pow(f, .8) * BOUNCES)) * Math.pow(1 - f, 1.4), a: c.turns * (1 - Math.pow(1 - f, 2)) }; }
  const faceSeq = (c, j) => j >= c.turns ? c.fi : (c.fi + 1 + ((c.turns - j) * 7 + c.sd) % 5) % 6;
  function pTurn() {
    if (!C) return; C.turn++; C.chain = 0; const H = hero();
    if (C.ppsn > 0) { hurtHero(C.ppsn, true, 'psn'); C.ppsn--; if (S.hp <= 0) return lose(); }
    if (H.regen) healHero(H.regen);
    C.pblk = H.blk; C.rr = Math.max(0, H.rr - C.frozen); if (C.frozen) say('Frozen! One fewer reroll this turn.', '#9ad8ff'); C.frozen = 0;
    rollAll();
    if (C.curse) { const free = C.dice.slice().sort(() => R() - .5).slice(0, Math.min(C.curse, C.dice.length - 1)); free.forEach(c => { c.cursed = true; c.lock = true; }); say(`Cursed! ${free.length} die can't be used this turn.`, '#c07aff'); C.curse = 0; }
    retarget(); banner('YOUR ROLL', '#ffd23f');
    if (C.turn > 14) { for (const e of alive()) { e.str += 2; pop(e.x, e.y - 120, 'FURIOUS +2', '#ff5a6a', 12); } if (C.turn === 15) say('The monsters grow furious: finish this, or RUN.', '#ff8a8a'); }
  }
  function rollAll() { C.dice.forEach((c, i) => { c.lock = false; c.cursed = false; rollOne(c, true, i * .07); }); K.noise(.12, .06, 900); C.phase = 'roll'; C.rollN = (C.rollN || 0) + 1; C.told = 0; }
  function reroll() { if (!C || C.phase !== 'roll' || C.rr <= 0) return; const free = C.dice.filter(c => !c.lock); if (!free.length) { say('Unlock a die to reroll it', '#ffb36a'); return; } C.rr--; free.forEach((c, i) => rollOne(c, false, i * .05)); K.noise(.08, .05, 1400); C.rollN = (C.rollN || 0) + 1; C.told = 0; }
  function totals() {
    const T = { atk: 0, fire: 0, frost: 0, prc: 0, psn: 0, blk: 0, hp: 0, coin: 0, crit: 0 }, N = { atk: 0, fire: 0, frost: 0, prc: 0, psn: 0, blk: 0, hp: 0, coin: 0 }, combo = [];
    for (const c of C.dice) { if (c.cursed) continue; const F = c.d.f[c.fi]; if (F.t === 'x' || !(F.t in T)) continue; const m2 = c.nat ? 2 : 1; if (F.t === 'crit') { T.crit += m2; continue; } T[F.t] += (F.v + (F.t === 'atk' && has('whet') ? 1 : 0) + (F.t === 'prc' && has('rod') ? 2 : 0)) * m2; N[F.t]++; if (F.t === 'frost' && has('rime')) T.blk += 2 * m2; }
    for (const k in N) if (N[k] >= 3) { const m = 1 + (N[k] - 2) * .5; T[k] = Math.round(T[k] * m); combo.push(`${N[k] >= 5 ? 'JACKPOT' : N[k] + ' of a kind'} ${FT[k].n} ×${m}`); }
    if (T.crit) { const m = 1 + T.crit; for (const k of ['atk', 'fire', 'frost', 'prc']) T[k] *= m; combo.push(`Crit ×${m}`); }
    return { T, combo };
  }
  // a roll worth shouting about: three or more of a kind, or faces that hit the target's weak spot
  function callRoll() { const nats = C.dice.filter(c => c.nat && !c.cursed); if (nats.length) { pop(640, 470, nats.length > 1 ? `NAT 20 x${nats.length}!` : 'NAT 20!', '#ffd23f', 26, { burst: 2 }); K.chime(784, [0, 4, 7, 12, 19]); K.shake(5); nats.forEach(c => { c.glow = t; }); }
    const N = {}; for (const c of C.dice) { if (c.cursed) continue; const F = c.d.f[c.fi]; if (F.t !== 'x' && F.t !== 'crit') N[F.t] = (N[F.t] || 0) + 1; }
    let best = null; for (const k in N) if (N[k] >= 3 && (!best || N[k] > N[best])) best = k;
    if (best) { pop(640, 520, N[best] >= 5 ? 'JACKPOT!' : N[best] >= 4 ? '4 OF A KIND!' : '3 OF A KIND!', FT[best].c, 22, { burst: 1 }); K.chime(523, [0, 4, 7, 12]); K.shake(N[best] >= 4 ? 6 : 3); C.dice.forEach(c => { if (c.d.f[c.fi].t === best) c.glow = t; }); return; }
    const e = target(); if (e && C.dice.some(c => !c.cursed && EL.includes(c.d.f[c.fi].t) && known(e, c.d.f[c.fi].t) === 'w')) K.sfx(1046, .08, 'square', .05); }
  function incoming() { if (!C || !['roll', 'busy', 'enemy'].includes(C.phase)) return 0; let d = 0; for (const e of alive()) { if (e.down || !e.mv) continue; const k = e.mv[0], v = mvVal(e, e.mv); if (k === 'multi') d += v * (e.mv[2] || 2); else if (k === 'atk' || k === 'drain' || k === 'explode') d += v; }
    const bl = C.pblk + (C.phase === 'roll' && C.dice.every(c => !(c.spin > 0)) ? totals().T.blk : 0); return Math.max(0, Math.min(S.hp, d - bl)); }
  const alive = () => C.en.filter(e => !e.dead), target = () => { const L = alive(); return L.find(e => e === C.en[C.tgt]) || L[0]; };
  // keep the player's pick, unless it is down and another monster is still standing
  function retarget() { const L = alive(), cur = target(); if (!cur || !cur.down) return; const up = L.find(e => !e.down); if (up) C.tgt = C.en.indexOf(up); }
  function cycleTarget(dir) { const L = alive().sort((a, b) => a.x - b.x); if (L.length < 2) return; const i = L.indexOf(target()); C.tgt = C.en.indexOf(L[(i + dir + L.length) % L.length]); K.sfx(500, .04, 'square', .04); }
  // how long each element takes to reach its target
  const FLY = { atk: .17, fire: .34, frost: .3, prc: .12, psn: .32 };
  function attack() {
    if (!C || C.phase !== 'roll') return; C.phase = 'busy'; C.om = false; C.dice.forEach(c => { c.spin = 0; });
    const { T, combo } = totals(), H = hero(); let dealt = 0, d = .08;
    if (combo.length) { say(combo.join(' · '), '#ffd23f'); K.chime(523, [0, 7, 12]); }
    if (T.blk) { after(d, () => { C.pblk += T.blk; pop(HX + 30, HY - 200, '+' + T.blk + ' BLOCK', FT.blk.c, 16); fxShield(); K.sfx(380, .08, 'triangle', .07); }); d = .22; }
    if (T.hp) { after(d, () => { healHero(T.hp); K.chime(784, [0, 4]); }); d = .22; }
    if (T.coin) { after(d, () => { const g = gain(T.coin); pop(HX - 20, HY - 230, '+' + g + ' GOLD', FT.coin.c, 14); fxCoins(Math.min(9, 3 + Math.floor(g / 4))); K.sfx(990, .08, 'triangle', .06); }); d = .22; }
    for (const k of EL) { if (!(T[k] > 0)) continue; let aim = null; after(d, () => { aim = target(); launch(k, aim); }); after(FLY[k], () => { dealt += impact(k, T[k], aim); }); d = .3; }
    after(.5, () => { if (H.steal && dealt) healHero(Math.max(1, Math.round(dealt * H.steal / 100))); resolve(); });
  }
  function impact(k, amt, aim) {
    const e = aim && !aim.dead ? aim : target(); if (!e) return 0;
    let dealt = strike(e, k, amt, false);
    if (k === 'fire') for (const o of alive()) if (o !== e) dealt += strike(o, k, has('ember') ? amt : Math.max(1, Math.floor(amt / 2)), true);
    return dealt;
  }
  function strike(e, k, amt, splash) {
    if (e.dead) return 0; const a = affOf(e, k); learn(e, k); fxHit(e, k, splash);
    if (a === 'n') { pop(e.x, e.y - 90, 'NULL', '#b8b0c8', 18); fxNull(e); K.sfx(220, .1, 'triangle', .05, -60); return 0; }
    let v = Math.max(1, Math.round(amt * (a === 'w' ? 1.5 : a === 'r' ? .5 : 1))); let got = 0;
    if (k === 'psn') { const v0 = v; v = has('gland') ? Math.round(v0 * 1.5) : v0; e.psn += v; pop(e.x + 34, e.y - 120, '+' + v + ' VENOM', FT.psn.c, 14); e.hit = .15; }
    else { got = hurtEnemy(e, v, k === 'prc', k); if (k === 'frost' && !e.dead) e.chill = 1; }
    if (a === 'r') pop(e.x - 46, e.y - 64, 'RESIST', '#9ab4d0', 12);
    if (a === 'w') weak(e);
    return got;
  }
  function weak(e) {
    { const c = mc(e); rays(c.x, c.y, '#ffe23a', e.boss ? 70 : 44, 12, .5); punch(e); }
    const hy = Math.max(150, e.y - mh(e) - 8); pop(e.x, hy, 'WEAK!', '#ffe23a', 30, { burst: 1 }); stop = Math.max(stop, .06); K.shake(7); K.sfx(880, .12, 'square', .07, 400); K.sfx(1320, .1, 'square', .05, 0, .06);
    if (has('fang')) healHero(2);
    if (!S.tipW && !e.boss) { S.tipW = 1; say('A weak spot! It is knocked DOWN, and you get ONE MORE roll.', '#ffe23a'); }
    if (!S.tipB && e.boss) { S.tipB = 1; say('Bosses crack on weak spots: three cracks and it is DOWN.', '#ffb43a'); }
    if (e.dead) { C.om = true; return; }
    if (e.boss) { if (!e.down) { e.crack++; if (e.crack >= 3) { knock(e); C.om = true; } else pop(e.x + 70, hy + 34, 'CRACK ' + e.crack + '/3', '#ffb43a', 14); } return; }
    if (!e.down) { knock(e); C.om = true; }
  }
  // knocked down: it spends its next turn getting up, and a big charged hit is lost
  function knock(e) { e.down = true; e.crack = 0; if (e.charged || e.big) { e.charged = false; if (e.big) { e.big = false; e.mv = ['atk', baseAtk(e)]; } pop(e.x, e.y - 64, 'CHARGE BROKEN', '#7ad8ff', 14); } pop(e.x - 10, Math.max(184, e.y - mh(e) + 34), 'DOWN!', '#ff9a3a', 20); K.sfx(160, .25, 'sawtooth', .07, -80); fxDust(e); }
  function resolve() {
    place();
    if (!alive().length) return win();
    if (C.om) { C.om = false; C.chain++; if (alive().every(e => e.down)) { C.phase = 'rush'; K.sfx(660, .3, 'square', .06, 300); K.shake(5); return; } return oneMore(); }
    enemyTurn();
  }
  function oneMore() { C.phase = 'busy'; retarget(); if (C.chain >= 2) { const g = gain(3 * C.chain); pop(640, 200, `CHAIN x${C.chain}  +${g}G`, '#ffd23f', 20); } cut('more', .85, { chain: C.chain }); if (has('bell')) healHero(3); K.sfx(523, .1, 'square', .07); K.sfx(784, .16, 'square', .07, 0, .1); after(.8, () => { if (!C) return; C.rr = hero().rr; rollAll(); }); }
  const more = () => { if (C && C.phase === 'rush') oneMore(); };
  function flee() { if (!C || C.phase !== 'roll') return; if (!C.runAsk || t - C.runAsk > 3) { C.runAsk = t; say(`Tap RUN again to escape (you drop ${Math.ceil(run.gold / 4)} gold).`, '#ffb36a'); return; }
    run.gold -= Math.ceil(run.gold / 4); const boss = C.kind === 'boss'; C = null; Q = []; K.sfx(300, .3, 'triangle', .06, -200); if (boss) { say('You run all the way home.', '#ffb36a'); goHome(); } else { say('You escape to the next room.', '#ffb36a'); nextRoom(); } }
  // ALL-IN RUSH: every die you carry crashes down on the fallen, each with the best it can hit for
  const rushDmg = () => Math.round(C.dice.reduce((a, c) => a + Math.max(1, ...c.d.f.filter(f => EL.includes(f.t)).map(f => f.v)), 0) * 1.25 * (has('keg') ? 1.5 : 1));
  function rush() {
    if (!C || C.phase !== 'rush') return; C.phase = 'busy'; const dm = rushDmg();
    cut('rush', 1.0); heroAct('rush', 2.1); K.sfx(220, .5, 'sawtooth', .07, 600);
    after(1.0, () => fxRush());
    after(.95, () => { for (const e of alive()) hurtEnemy(e, dm, true, 'rush'); K.flash('#fff', .5); K.shake(14); punch(null, .1); for (const e of alive()) { rays(mc(e).x, mc(e).y, '#ffd23f', 60, 12, .7); quake(e.x, e.y - 4, '#ffd23f', 90); } stop = .08; K.noise(.5, .12, 300); K.sfx(70, .7, 'sawtooth', .1, -40); pop(640, 250, 'ALL-IN RUSH  ' + dm, '#ffd23f', 28, { burst: 2 }); });
    after(.7, () => { place(); if (!alive().length) return win(); enemyTurn(); });
  }
  /* ---------- hits ---------- */
  function hurtEnemy(e, d, pierce, k) {
    if (e.dead || d <= 0) return 0; let left = d;
    if (!pierce && e.blk > 0) { const b = Math.min(e.blk, left); e.blk -= b; left -= b; if (b) { pop(e.x - 54, e.y - 76, 'BLOCKED ' + b, FT.blk.c, 12); K.sfx(320, .06, 'triangle', .06); } }
    e.hp -= left; e.hit = .22; e.jolt = .3;
    if (left > 0) { pop(e.x + (R() - .5) * 40, e.y - 128, String(left), k && FT[k] ? FT[k].c : '#ffd23f', left >= 20 ? 34 : 26, { dmg: 1 }); K.sfx(140, .1, 'square', .08, -60); }
    if (e.hp <= 0) kill(e); return left;
  }
  function kill(e) { e.dead = true; e.hp = 0; e.die = 1; if (e.boss) { e.die = 2.4; bossDeath(e); } else if (e.elite) { punch(e); rays(mc(e).x, mc(e).y, '#ffffff', 50, 10, .6); } S.kills[e.k] = (S.kills[e.k] || 0) + 1; bounty('kill', e.k); if (e.elite) bounty('elite'); fxDeath(e); K.sfx(90, .3, 'sawtooth', .07, -50); 
    if (!S.seen[e.k]) { S.seen[e.k] = 1; const g = gain(10); say(`New in your bestiary: ${MON[e.k].n} (+${g} gold)`, '#7ad8ff'); } }
  function hurtHero(d, nob, kind) { let left = d;
    if (!nob && C.pblk > 0) { const b = Math.min(C.pblk, left); C.pblk -= b; left -= b; if (b) { K.sfx(420, .06, 'triangle', .07); pop(HX + 50, HY - 190, 'BLOCKED ' + b, FT.blk.c, 14); fxShield(); } }
    if (left > 0) { S.hp -= left; heroHit = .25; if (hA.k !== 'dead') heroAct('hurt', .35); K.shake(Math.min(10, 3 + left * .5)); K.flash('#ff2a2a', .12); pop(HX - 10, HY - 150, '-' + left, kind === 'psn' ? FT.psn.c : '#ff5a4a', 28, { dmg: 1 }); K.sfx(110, .15, 'square', .1, -50); }
    return left; }
  function healHero(h) { const H = hero(), b = S.hp; S.hp = Math.min(H.max, S.hp + h); if (S.hp > b) { pop(HX + 20, HY - 170, '+' + (S.hp - b), FT.hp.c, 22); fxHeal(); } }
  /* ---------- the monsters' turn ---------- */
  function enemyTurn() {
    C.phase = 'enemy'; banner('ENEMY TURN', '#ff5a6a'); const H = hero(); let d = .5;
    for (const e of alive()) { after(d, () => act(e, H)); d = e.down ? .25 : .45; }
    after(.45, endRound);
  }
  function endRound() { if (!C) return; if (S.hp <= 0) return lose(); if (!alive().length) return win(); C.en.forEach(e => { if (!e.dead) { if (e.keep) e.keep = false; else intent(e); } }); C.en = C.en.filter(e => !e.dead || e.die > 0); place(); pTurn(); }
  function act(e, H) {
    if (e.dead || S.hp <= 0) return; e.blk = 0;
    if (e.psn > 0) { e.hp -= e.psn; pop(e.x, e.y - 120, '-' + e.psn, FT.psn.c, 20); e.psn--; e.hit = .2; fxBubbles(e); if (e.hp <= 0) { kill(e); return; } }
    if (e.down) { e.down = false; e.keep = true; pop(e.x, e.y - 104, 'GETS UP', '#c8c0d8', 12); K.sfx(260, .12, 'triangle', .05, 140); return; }
    const m = e.mv, k = m[0], v = mvVal(e, m); if (DMG.includes(k)) e.chill = 0;
    if (e.boss && !e.rage && e.hp < e.max / 2) { e.rage = true; e.str += 3; say(`${e.n} is enraged!`, '#ff5a8a'); K.shake(6); }
    if (e.boss && (DMG.includes(k) || k === 'psn' || k === 'burn')) bossAttackFx(e);
    const hit = (dd, then) => { e.lunge = .32; after(.11, () => { if (e.dead && k !== 'explode') return; fxClaw(e); if (e.big || dd >= 14) punch(e, .07); const got = hurtHero(dd); if (got > 0 && H.thorns) hurtEnemy(e, H.thorns, true); if (then) then(got); }); };
    if (k === 'atk') hit(v);
    else if (k === 'multi') { for (let i = 0; i < (m[2] || 2); i++) after(i ? .17 : 0, () => { if (!e.dead && S.hp > 0) hit(v); }); }
    else if (k === 'blk') { e.blk += v; pop(e.x, e.y - 120, '+' + v + ' BLOCK', FT.blk.c, 14); fxGuard(e); }
    else if (k === 'psn' || k === 'burn') { C.ppsn += v; e.lunge = .2; fxSpit(e, k); pop(HX, HY - 160, `+${v} ${k === 'burn' ? 'BURN' : 'POISON'}`, k === 'burn' ? '#ff8a3a' : FT.psn.c, 14); }
    else if (k === 'buff') { e.str += v; fxBuff(e); pop(e.x, e.y - 120, 'STRONGER +' + v, '#ff9a3a', 14); }
    else if (k === 'curse') { C.curse += v; fxCurse(e); pop(HX, HY - 160, 'CURSED!', FT.psn.c, 16); }
    else if (k === 'freeze') { C.frozen += v; fxFreeze(); pop(HX, HY - 160, 'FROZEN!', '#9ad8ff', 16); }
    else if (k === 'charge') { e.charged = true; fxCharge(e); if (e.boss) { for (let i = 0; i < 3; i++) later(i * .15, () => part({ x: mc(e).x, y: mc(e).y, k: 'ring', r0: 60, r1: 6, c: '#ff5a6a', max: .4, th: 2 })); K.shake(6); } pop(e.x, e.y - 120, 'CHARGING!', '#ff5a6a', 18); K.sfx(200, .5, 'sawtooth', .06, 200); }
    else if (k === 'heal') { e.hp = Math.min(e.max, e.hp + v); fxHealE(e); pop(e.x, e.y - 120, '+' + v, FT.hp.c, 20); }
    else if (k === 'drain') hit(v, got => { e.hp = Math.min(e.max, e.hp + Math.max(2, got)); fxDrain(e); });
    else if (k === 'explode') hit(v, () => { kill(e); fxBoom(e.x, e.y - 40, ['#fff6c8', '#ffd23f', '#ff6a2a', '#8a2a1a'], 1.6); K.shake(12); });
    else if (k === 'summon' && alive().length >= 3) { e.blk += Math.round(6 * e.ds); pop(e.x, e.y - 120, 'GUARDS', FT.blk.c, 14); fxGuard(e); }
    else if (k === 'summon') { const n = mkEnemy(m[1], run.f); n.hp = n.max = Math.round(n.max * .6); n.ds *= .8; n.x = e.x; n.y = e.y; intent(n); C.en.push(n); place(); fxSmoke(e.x, e.y); pop(e.x, e.y - 120, 'SUMMONS!', '#ff9a3a', 16); }
  }
  function win() {
    if (!C || C.phase === 'won') return; if (C.kind === 'boss' && !C.bossWait) { C.bossWait = 1; C.phase = 'busy'; after(1.75, win); return; } C.phase = 'won'; heroAct('win', 1.6);
    let g = 0, xp = 0; for (const e of C.en) { const M = MON[e.k]; g += M.g * (e.elite ? 2 : 1) * e.ds; xp += M.xp * (e.elite ? 2 : 1) * e.ds; }
    g = gain(Math.round(g * (.85 + R() * .3))); xp = Math.round(xp); S.xp += xp; let up = false; while (S.xp >= xpNeed(S.lv)) { S.xp -= xpNeed(S.lv); S.lv++; up = true; }
    if (up) { S.hp += 4; say(`Level up! You are level ${S.lv}: +4 max HP.`, '#5cf28a'); K.chime(523, [0, 4, 7, 12, 16]); }
    K.chime(659, [0, 4, 7]); cut('win', up ? 1.8 : 1.2, { g, xp, up: up ? S.lv : 0 }); for (const e of C.en) for (let i = 0; i < 5; i++) { const sx = e.x + (R() - .5) * 60, sy = e.y - 60 - R() * 60, d = .55 + R() * .35; PU.push({ x: sx, y: sy, vx: (1030 - sx) / d, vy: (44 - sy) / d, c: pick(['#ffd23f', '#ffc23a', '#fff6a8']), life: 0, max: d, s: 2, g: 0, drag: 0 }); }
    if (C.kind === 'boss') { if (S.tries) delete S.tries[C.bossK]; S.bosses = Math.max(S.bosses, Math.floor(run.f / 5)); bounty('boss'); K.shake(10); say(`${C.bossN} is defeated! A checkpoint opens on floor ${run.f + 1}, and the forge learns a new metal.`, '#ffd23f'); }
    save(); after(up ? 1.6 : 1.0, () => { if (!C) return; const k = C.kind; if (k === 'boss' || k === 'elite') relicOffer(() => lootOffer(3, k === 'boss' ? 2 : 1)); else if (R() < .32) lootOffer(2, 0); else if (R() < .06) relicOffer(nextRoom); else nextRoom(); });
  }
  function lose() { if (!C || C.phase === 'lost') return; C.phase = 'lost'; if (C.kind === 'boss') { S.tries = S.tries || {}; S.tries[C.bossK] = (S.tries[C.bossK] || 0) + 1; }
    Q = [{ t: 1.5, fn: () => { mode = 'dead'; wipe(); } }]; qi = -1; heroAct('dead', 99); stop = .1; K.shake(12); K.sfx(60, 1.2, 'sawtooth', .1, -30); }
  function wake() { const kept = Math.floor(run.gold / 2); S.gold += kept; S.hp = hero().max; S.day++; restock(); fillBounties(); say(`You wake at the inn. You kept ${kept} gold. Your gear is safe.`, '#ffd23f'); run = null; C = null; mode = 'town'; panel = null; heroAct('idle'); save(); wipe(); }
  let relics = null, relicNext = null, relicT = 0;
  function relicOffer(next) { const free = Object.keys(RELICS).filter(k => !has(k)); if (!free.length) return next(); relics = free.sort(() => R() - .5).slice(0, 3); relicNext = next; relicT = t; mode = 'relic'; wipe(); K.chime(392, [0, 7, 12, 19]); }
  function takeRelic(k) { if (!relics) return; run.relics.push(k); say(`${RELICS[k].n}: ${RELICS[k].d} (until you go home)`, '#ffd23f'); K.chime(659, [0, 4, 7, 12]); uiBurst(640, 360, ['#ffd23f', '#ffffff'], 30); relics = null; const n = relicNext; relicNext = null; n(); }
  function lootOffer(n, bump) { const q = Math.min(5, Math.floor((run.f - 1) / 5) + (bump > 1 ? 1 : 0)); loot = []; for (let i = 0; i < n; i++) loot.push(R() < .55 ? { die: genDie(q, bump) } : { arm: genArmor(q, null, bump) }); mode = 'loot'; lootT = t; for (let i = 0; i < n; i++) later(.15 + i * .14, () => K.sfx(660 + i * 120, .06, 'square', .05)); wipe(); }
  function takeLoot(L) {
    if (L.die) { const free = S.dice.length < S.slots; if (free) S.dice.push(L.die); else if (S.bag.length < 8) S.bag.push(L.die); else { const g = gain(15); say(`Your bag is full: sold for ${g} gold`, '#ffb36a'); } if (free || S.bag.length <= 8) say(`${L.die.n} ${free ? 'equipped' : 'is in your bag (swap it in at the forge)'}`, '#7ad8ff'); }
    if (L.arm) { const old = S.armor[L.arm.slot]; S.armor[L.arm.slot] = L.arm; if (old) { const g = gain(Math.round(old.price * .3)); say(`Wearing ${L.arm.n}. Old one sold: +${g} gold`, '#7ad8ff'); } else say(`Wearing ${L.arm.n}`, '#7ad8ff'); }
    K.chime(784, [0, 4, 7]); save(); if (event && event.k === 'treasure') { event = null; } nextRoom();
  }
  /* ---------- the forge ---------- */
  const honeCost = d => Math.round(20 * Math.pow(1 + dieAvg(d), 1.35) * (1 + d.h * .35));
  function hone(d) { const c = honeCost(d); if (S.gold < c) return say('Not enough gold', '#ff8a8a'); if (d.h >= 6) return say('That die is fully honed', '#ffb36a'); S.gold -= c; d.h++; let lo = -1; d.f.forEach((f, i) => { if (f.t !== 'x' && f.t !== 'crit' && (lo < 0 || f.v < d.f[lo].v)) lo = i; }); if (lo >= 0) d.f[lo].v++; K.sfx(880, .08, 'square', .06); K.sfx(1320, .08, 'square', .05, 0, .08); uiBurst(640, 360, ['#ffd23f', '#fff'], 14); say(`Honed: ${d.n} is stronger (+1 on a face)`, '#ffd23f'); save(); }
  const ELK = { atk: 'blade', fire: 'ember', frost: 'frost', prc: 'storm', psn: 'venom' }, fcost = T => Math.round(T.cost * (S.fel && S.fel !== 'any' ? 1.5 : 1));
  function forgeRoll(T) { const cost = fcost(T); if (S.bosses < T.q) return; if (S.gold < cost) return say('Not enough gold', '#ff8a8a'); if (S.dice.length >= S.slots && S.bag.length >= 8) return say('Your bag is full: scrap a die first', '#ffb36a');
    S.gold -= cost; const d = genDie(T.q, 0, S.fel && S.fel !== 'any' ? ELK[S.fel] : undefined); rolled = { d, t: 0 }; if (S.dice.length < S.slots) S.dice.push(d); else S.bag.push(d); K.chime(392 + d.r * 120, [0, 4, 7, 12]); uiBurst(640, 340, [RARC[d.r], '#fff', '#ffd23f'], 24 + d.r * 16); if (d.r >= 2) K.shake(4); save(); }
  function swap(a, b) { const A = a.where === 'dice' ? S.dice : S.bag, B = b.where === 'dice' ? S.dice : S.bag; if (a.where === b.where) return; const x = A[a.i], y = B[b.i]; if (y) { A[a.i] = y; B[b.i] = x; } else { B.push(x); A.splice(a.i, 1); } if (!S.dice.length) { S.dice.push(S.bag.shift()); } K.sfx(500, .06, 'triangle', .06); save(); }
  /* ---------- input ---------- */
  let btns = [];
  GAME.down = (x, y) => { K.audio && K.audio(); for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } } };
  GAME.key = (c, d) => {
    if (!d || mode !== 'combat' || !C) return;
    if (C.phase === 'rush') { if (c === 'Space' || c === 'Enter') rush(); if (c === 'KeyR' || c === 'KeyM') more(); return; }
    if (C.phase !== 'roll') return;
    if (c === 'Space' || c === 'Enter') attack(); if (c === 'KeyR') reroll();
    if (c === 'ArrowLeft' || c === 'ArrowRight') cycleTarget(c === 'ArrowLeft' ? -1 : 1);
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 }[c]; if (n != null && C.dice[n] && !C.dice[n].cursed) { C.dice[n].lock = !C.dice[n].lock; K.sfx(600, .04, 'square', .04); }
  };
  GAME.esc = () => { if (mode === 'town' && panel) { panel = null; sel = null; return true; } return false; };
  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    S = SV(); if (!S.know) S.know = {};
    // players from before weak spots get an Ember die, so they have fire to try
    if (!S.v2) { S.v2 = 1; S.gift2 = 1; const d = mkDie('ember', 2, 0, 0); if (S.dice.length < S.slots) S.dice.push(d); else S.bag.push(d); }
    if (!S.stock.length) restock(); if (!S.bounties.length) fillBounties(); mode = 'town'; panel = null; run = null; C = null; Q = []; qi = -1; msgs = []; loot = null; event = null; sel = null; stop = 0; heroAct('idle'); hxOff = hxGoal = 0; resetFx(); report(); if (!K.bot) warmHero();
    if (S.gift2 && !K.bot) { S.gift2 = 0; save(); say('New: monsters have weak spots! A free Ember die is waiting at the forge.', '#ffd23f'); }
    if (K.bot) { S = NEW(); S.lv = 4; S.dice = [genDie(1, 1, 'blade'), genDie(1, 1, 'ember'), genDie(1, 0, 'frost'), genDie(1, 0, 'storm')]; S.slots = 4; S.hp = 50; S.armor.body = genArmor(1, 'body'); enter(3); run.room = 1; fight(R() < .5 ? 'elite' : 'fight'); }
  };
  GAME.update = dt => {
    if (stop > 0) { stop -= dt; return; }
    t += dt; for (const m of msgs) m.t += dt; msgs = msgs.filter(m => m.t < 3.6);
    hA.t += dt; if (hA.t > hA.d && hA.k !== 'dead') hA = { k: 'idle', t: 0, d: 1 }; heroHit = Math.max(0, heroHit - dt); if (S) hpShow = S.hp > hpShow ? S.hp : hpShow + (S.hp - hpShow) * Math.min(1, dt * (heroHit > 0 ? 0 : 3));
    const ox = hxOff; hxOff += (hxGoal - hxOff) * Math.min(1, dt * 16); hxV = (hxOff - ox) / Math.max(dt, .001);
    if (rolled) { rolled.t += dt; if (rolled.t > 3) rolled = null; }
    if (Q.length) { Q[0].t -= dt; while (Q.length && Q[0].t <= 0) { const s = Q.shift(); qi = 0; try { s.fn(); } finally { qi = -1; } if (Q.length && Q[0].t > 0) break; } }
    if (C) { for (const c of C.dice) { if (!(c.spin > 0)) continue; c.spin = Math.max(0, c.spin - dt); const m = dieMotion(c), b = m ? Math.floor(Math.pow(m.f, .8) * BOUNCES) : BOUNCES;
        if (b > c.bi) { c.bi = b; K.sfx(900 + R() * 500, .03, 'square', .035); K.noise(.025, .04, 2600); if (c.px) uiBurst(c.px, c.py + 40, ['#6a5e88', '#4e3c72'], 3); }
        if (c.spin <= 0 && !c.done) { c.done = true; K.sfx(520 + c.fi * 40, .05, 'square', .05); } }
      if (C.phase === 'roll' && C.told !== C.rollN && C.dice.every(c => !(c.spin > 0))) { C.told = C.rollN; callRoll(); } for (const e of C.en) { if (e.dy < 0) { e.vy += 2600 * dt; e.dy = Math.min(0, e.dy + e.vy * dt); if (!e.dy) { e.land = .16; K.sfx(90, .1, 'square', .05, -30); K.shake(3); for (let i = 0; i < 10; i++) { const s = R() < .5 ? -1 : 1; part({ x: e.x + s * R() * 40, y: e.y - 4, vx: s * (60 + R() * 140), vy: -30 - R() * 60, k: 'sq', s: 2, c: pick(['#8a8098', '#5a5068']), max: .45, g: 300, drag: 2 }); } } } e.land = Math.max(0, (e.land || 0) - dt); e.hs = e.hs == null || e.hp > e.hs ? e.hp : e.hs + (e.hp - e.hs) * Math.min(1, dt * (e.hit > 0 ? 0 : 3)); e.hit = Math.max(0, e.hit - dt); e.jolt = Math.max(0, (e.jolt || 0) - dt); e.lunge = Math.max(0, e.lunge - dt); if (e.dead) e.die = Math.max(0, e.die - dt * (e.boss ? 1 : 1.4)); e.x += ((e.tx || e.x) - e.x) * Math.min(1, dt * 6); e.y += ((e.ty || e.y) - e.y) * Math.min(1, dt * 6); } }
    if (C && mode === 'combat') for (const e of C.en) if (e.boss) bossShed(e, dt);
    tickFx(dt); warmTick();
  };
  // the attract demo: locks what helps against its target, rerolls the rest, takes every rush
  function lockSmart() { const e = target(), danger = e && e.mv && DMG.includes(e.mv[0]) && mvVal(e, e.mv) > 6;
    C.dice.forEach(c => { const F = c.d.f[c.fi], w = e && EL.includes(F.t) && known(e, F.t) === 'w'; c.lock = c.cursed || (F.t !== 'x' && (F.v >= 3 || w || (danger && F.t === 'blk'))); }); }
  GAME.bot = dt => {
    if ((botT -= dt) > 0) return; botT = .7;
    if (mode === 'combat' && C && C.phase === 'rush') return rush();
    if (mode === 'combat' && C && C.phase === 'roll') { lockSmart(); if (C.rr > 0 && C.dice.some(c => !c.lock)) reroll(); else attack(); return; }
    if (mode === 'loot' && loot) return takeLoot(loot[0]);
    if (mode === 'relic' && relics) return takeRelic(relics[0]);
    if (mode === 'map') return openDoor(doors.includes('fight') ? 'fight' : doors[0]);
    if (mode === 'event') { if (event.k === 'camp') { healHero(Math.round(hero().max * .35)); } event = null; return nextRoom(); }
    if (mode === 'stairs') return run.f % 5 === 4 ? goHome() : deeper();
    if (mode === 'dead' || mode === 'town') { GAME.reset(); }
  };
