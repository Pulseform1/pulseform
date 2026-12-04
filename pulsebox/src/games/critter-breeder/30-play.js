  /* ===== the game: the save, economy, hatching, breeding, appraising, the tower, battles, input ===== */
  const today = () => Math.floor(Date.now() / 864e5);
  function NEW() { return { v: 1, coins: 200, shards: 0, crits: [], team: [0, 0, 0], best: 0, floor: 1, pity: 0, pulls: 0, pot: null, free: 3, freeDay: 0, daily: 0, seen: {}, dexDone: {}, nid: 1, apFree: 3 }; }
  const SV = () => { const s = K.save; if (!s.cb) s.cb = NEW(); return s.cb; };
  let S = null, mode = 'town', btns = [], t = 0, msgs = [], botT = 0, nestPg = 0, slotSel = 0, detail = 0, picker = null;
  const save = () => { if (!K.bot) K.persist(); };
  const say = (s, c = '#ffffff') => { msgs.push({ s, c, t: 0 }); if (msgs.length > 3) msgs.shift(); };
  function report() { K.score = S.best; try { if (!K.bot && S.best > 0 && window.parent !== window) window.parent.postMessage({ pbx: 'score', score: S.best }, location.origin); } catch (e) {} }

  /* ---------- critters in the save: a record regenerates the same critter every time ---------- */
  const CACHE = new Map();
  function crit(r) { if (!r) return null; let c = CACHE.get(r.id); if (!c) { c = gen(r.seed, r.f || {}, r.lk || 0); c.id = r.id; CACHE.set(r.id, c); } c.lv = r.lv; return c; }
  const rec = id => S.crits.find(r => r.id === id);
  const PARTS = ['body', 'eyes', 'mouth', 'horn', 'tail', 'back', 'pat', 'el', 'pal', 'mut'];
  function addCrit(seed, f, lk) {
    const r = { id: S.nid++, seed, f, lk, lv: 1, xp: 0 }; S.crits.push(r); const c = crit(r);
    const key = c.body + '-' + c.el; if (!S.seen[key]) { S.seen[key] = 1; dexCheck(c.body); }
    // the team fills itself from the first hatches
    const e = S.team.indexOf(0); if (e >= 0 && !K.bot) S.team[e] = r.id;
    if (S.crits.length > 240) { const worst = S.crits.filter(q => !S.team.includes(q.id)).sort((a, b) => crit(a).odds - crit(b).odds)[0]; if (worst) { sellRec(worst, true); say('Nest full: sold your most common critter', '#c8c0e0'); } }
    return r;
  }
  const PRICE = [15, 40, 120, 400, 1500, 6000, 25000, 100000, 500000];
  const price = c => Math.round(PRICE[c.tier] * (1 + (c.lv - 1) * .1));
  function sellRec(r, quiet) { const c = crit(r); S.coins += price(c); S.crits = S.crits.filter(q => q !== r); S.team = S.team.map(id => id === r.id ? 0 : id); CACHE.delete(r.id); if (!quiet) { K.sfx(880, .06, 'square', .05); K.sfx(1320, .08, 'square', .05, 0, .06); say('+' + fmtOdds(price(c)) + ' coins', GOLD); } save(); }
  // the Critterdex: a body found in all eight elements pays shards
  function dexCheck(b) { if (S.dexDone[b]) return; for (let e = 0; e < 8; e++) if (!S.seen[b + '-' + e]) return; S.dexDone[b] = 1; S.shards += 5; say('Critterdex: every ' + BODY[b].n + '! +5 shards', '#ff9ae8'); }

  /* ---------- luck ---------- */
  const potM = () => S.pot && S.pot.n > 0 ? S.pot.m : 1;
  const POTS = [{ k: 'brew', n: 'LUCKY BREW', m: 2, hatches: 10, coins: 300 }, { k: 'mega', n: 'MEGA BREW', m: 5, hatches: 5, shards: 3 }, { k: 'cosmic', n: 'COSMIC BREW', m: 25, hatches: 3, shards: 12 }];
  function buyPot(p) { if (p.coins && S.coins < p.coins) return say('Not enough coins', '#ff8a8a'); if (p.shards && S.shards < p.shards) return say('Not enough shards', '#ff8a8a'); if (p.coins) S.coins -= p.coins; if (p.shards) S.shards -= p.shards; givePot(p.m, p.hatches); K.chime(660); save(); }
  function givePot(m, n) { if (S.pot && S.pot.n > 0 && S.pot.m > m) S.pot.n += Math.ceil(n * m / S.pot.m); else if (S.pot && S.pot.n > 0 && S.pot.m === m) S.pot.n += n; else S.pot = { m, n }; say('LUCK x' + S.pot.m + ' for ' + S.pot.n + ' hatches!', '#7affea'); }

  /* ---------- the hatch machine: three reels, then an egg ---------- */
  const SYM = [{ k: 'egg', n: 'EGG', w: 40 }, { k: 'coin', n: 'COINS', w: 22 }, { k: 'clover', n: 'LUCK', w: 18 }, { k: 'shard', n: 'SHARD', w: 10 }, { k: 'star', n: 'STAR', w: 10 }];
  const PULL = 100;
  let PICKNEXT = null;
  let HS = { reels: [0, 0, 0], stop: [0, 0, 0], spin: false, t: 0, res: null, near: false, msg: '' };
  const freeLeft = () => { if (S.freeDay !== today()) { S.freeDay = today(); S.free = Math.max(S.free, 1); } return S.free; };
  function pull(force) {
    if (HS.spin || REVQ.length) return;
    const free = freeLeft() > 0; if (!free && S.coins < PULL) { say('Not enough coins: climb the tower for more!', '#ff8a8a'); K.sfx(150, .1, 'square', .05); return; }
    if (free) S.free--; else S.coins -= PULL;
    const res = force || [0, 1, 2].map(() => wpick(R, SYM)); HS = { reels: HS.reels, stop: [0, 0, 0], spin: true, t: 0, res, near: res[0] === res[1] && res[0] !== 0, msg: '' };
    HS.stopAt = [.75, 1.15, HS.near ? 2.4 : 1.55]; HS.pick = PICKNEXT; PICKNEXT = null; K.sfx(220, .12, 'sawtooth', .06, 300); save();
  }
  function tickHatch(dt) {
    if (!HS.spin) return; HS.t += dt;
    for (let i = 0; i < 3; i++) { if (HS.stop[i]) continue; HS.reels[i] += dt * (i === 2 && HS.near && HS.t > 1.4 ? 5 : 14); if (Math.floor(HS.reels[i] * 2) !== Math.floor((HS.reels[i] - dt * 14) * 2)) K.sfx(700 + i * 120, .02, 'square', .02);
      if (HS.t >= HS.stopAt[i]) { HS.stop[i] = 1; HS.reels[i] = HS.res[i]; K.sfx(330 + i * 110, .08, 'square', .06); K.shake(2); } }
    if (HS.stop.every(Boolean) && HS.spin) { HS.spin = false; payReels(); }
  }
  function payReels() {
    const r = HS.res.map(i => SYM[i].k), n = k => r.filter(q => q === k).length; let mult = 1, twins = false, msg = [];
    const cl2 = n('clover'); if (cl2 === 3) { mult = 25; msg.push('JACKPOT! LUCK x25'); } else if (cl2) { mult = cl2 === 2 ? 4 : 2; msg.push('LUCK x' + mult); }
    if (n('star') === 3) { mult = 100; msg = ['SUPER JACKPOT! LUCK x100']; }
    const co = n('coin'); if (co) { const g2 = co === 3 ? 600 : co * 40; S.coins += g2; msg.push('+' + g2 + ' COINS'); }
    const sh = n('shard'); if (sh) { const g2 = sh === 3 ? 6 : sh; S.shards += g2; msg.push('+' + g2 + ' SHARD' + (g2 > 1 ? 'S' : '')); }
    if (n('egg') === 3) { twins = true; msg.push('TWIN EGGS!'); }
    if (msg.length) { HS.msg = msg.join('  '); K.chime(mult >= 25 ? 784 : 523); if (mult >= 25) K.shake(8); } else HS.msg = '';
    hatch(mult, twins ? 2 : 1, 0, HS.pick);
  }
  // hatch n critters at a luck multiplier; potions and the pity counter join in
  function hatch(mult, n = 1, minTier = 0, pick) {
    const pm = potM(); if (S.pot && S.pot.n > 0) { S.pot.n--; if (!S.pot.n) S.pot = null; }
    for (let k = 0; k < n; k++) {
      S.pulls++; S.pity++; const m = mult * pm; let seed = R() * 2 ** 31 | 0, lk = LUCKP(m), c = gen(seed, {}, lk);
      if (pick) { seed = pick[0]; lk = pick[1]; c = gen(seed, pick[2] || {}, lk); }   // (the trailer chooses its egg)
      const need = Math.max(minTier, S.pity >= 30 ? 3 : 0);
      if (c.tier < need) { for (let i = 0; i < 4000 && c.tier < need; i++) { seed = R() * 2 ** 31 | 0; lk = LUCKP(m) + .3 + i * .0005; c = gen(seed, {}, lk); } }
      if (c.tier >= 3) S.pity = 0;
      const r = addCrit(seed, pick && pick[2] || {}, lk); REVQ.push({ id: r.id, from: 'hatch', mult: m });
    }
    save(); startReveal();
  }

  /* ---------- the reveal: an egg cracks; the rare ones get a cutscene first ---------- */
  let REVQ = [], REV = null;
  const BUILD = [.8, .9, 1, 1.3, 2, 2.6, 3.3, 3.9, 4.8];
  function startReveal() { if (REV || !REVQ.length) return; const q = REVQ.shift(), c = crit(rec(q.id)); REV = { id: q.id, from: q.from, t: 0, d: BUILD[c.tier], cracks: 0, shown: false, mult: q.mult || 1 }; mode = 'reveal'; }
  function tickReveal(dt) {
    if (!REV) return; const c = crit(rec(REV.id)); if (!c) { REV = null; return; } REV.t += dt;
    const k = Math.floor(REV.t / (REV.d / 5)); if (!REV.shown && k > REV.cracks) { REV.cracks = k; K.sfx(200 + k * 90 + c.tier * 30, .06, 'square', .05); K.shake(1 + c.tier * .6); }
    if (!REV.shown && REV.t >= REV.d) { REV.shown = true; REV.st = REV.t; K.shake(4 + c.tier * 2); K.noise && K.noise(.3, .12, 900); K.chime(392 * Math.pow(2, Math.min(8, c.tier) / 6), c.tier >= 4 ? [0, 4, 7, 12, 16, 19] : [0, 4, 7, 12]); }
  }
  function revealDone(to) { REV = null; if (REVQ.length) return startReveal(); mode = to || 'hatch'; }

  /* ---------- breeding: two parents, a roulette wheel per part ---------- */
  const WHEELS = [['body', 'BODY'], ['eyes', 'EYES'], ['horn', 'HEAD'], ['tail', 'TAIL'], ['back', 'BACK'], ['pat', 'PATTERN'], ['pal', 'COLOURS'], ['el', 'ELEMENT']];
  const BREED = 250;
  let BR = { a: 0, b: 0, lock: {}, wh: null, t: 0, phase: 'pick' };
  function breedCost() { return BREED + Object.keys(BR.lock).length * 0; }
  function cycleLock(k) { if (BR.phase !== 'pick') return; const cur = BR.lock[k]; BR.lock[k] = cur === undefined ? 'MOM' : cur === 'MOM' ? 'DAD' : undefined; if (BR.lock[k] === undefined) delete BR.lock[k]; K.sfx(500, .05, 'square', .04); }
  function breed() {
    const A = crit(rec(BR.a)), Bc = crit(rec(BR.b)); if (!A || !Bc) return say('Pick a mom and a dad first', '#ff8a8a'); if (BR.a === BR.b) return say('Pick two different critters', '#ff8a8a');
    const locks = Object.keys(BR.lock).length; if (S.coins < BREED) return say('Breeding costs ' + BREED + ' coins', '#ff8a8a'); if (S.shards < locks) return say('Each locked wheel costs a shard', '#ff8a8a');
    S.coins -= BREED; S.shards -= locks;
    const f = {}, wh = [];
    for (const [k] of WHEELS) { const L = SLOTS.find(q => q[0] === k)[1], lock = BR.lock[k]; let res = lock || (R() < .45 ? 'MOM' : R() < .82 ? 'DAD' : 'MUTATE'); if (!lock && res === 'MUTATE' && R() < .2) res = 'MOM';
      f[k] = res === 'MOM' ? A[k] : res === 'DAD' ? Bc[k] : wpick(R, k === 'pal' ? PAL.map((q, i) => ({ w: palW(i, f.el != null ? f.el : A.el) })) : L, LUCKP(6));
      wh.push({ k, res, ang: R() * TAU, v: 16 + R() * 6 }); }
    f.mouth = f.eyes === A.eyes ? A.mouth : Bc.mouth;
    f.mut = A.mut && A.mut === Bc.mut ? A.mut : (A.mut || Bc.mut) && R() < .25 ? (A.mut || Bc.mut) : wpick(R, MUT, LUCKP(3));
    BR.child = addCrit(R() * 2 ** 31 | 0, f, 0).id; BR.wh = wh; BR.t = 0; BR.phase = 'spin'; K.sfx(260, .15, 'sawtooth', .06, 200); save();
  }
  const RES_A = { MOM: .5, DAD: 2.1, MUTATE: 3.0 };   // where each result sits on the wheel (radians from the top), roughly
  function tickBreed(dt) {
    if (BR.phase !== 'spin') return; BR.t += dt; let all = true;
    BR.wh.forEach((w, i) => { const stopAt = .9 + i * .28; if (BR.t < stopAt) { w.ang += w.v * dt; all = false; } else if (!w.done) { w.done = true; K.sfx(300 + i * 60, .06, 'square', .05); if (w.res === 'MUTATE') { K.chime(700, [0, 7, 12]); K.shake(3); } } });
    if (all && BR.t > .9 + WHEELS.length * .28 + .5) { BR.phase = 'pick'; REVQ.push({ id: BR.child, from: 'breed' }); startReveal(); }
  }

  /* ---------- the appraiser ---------- */
  let AP = null;
  const FIERCE = ['burn', 'flare', 'cyclops', 'eclipse', 'void', 'rage'];
  function appraise(c) {
    const notes = [], add = (s, v) => notes.push([s, v]);
    add(TIERS[c.tier].n[0] + TIERS[c.tier].n.slice(1).toLowerCase() + ' rarity', Math.round(c.tier * .8 * 10) / 10);
    const tot = c.stats.reduce((a, b) => a + b, 0); add(tot >= 300 ? 'Mighty stats' : tot >= 240 ? 'Strong stats' : tot >= 190 ? 'Decent stats' : 'Weak stats', Math.round((tot - 210) / 40 * 10) / 10);
    const P = PAL[c.pal]; if (P.e === c.el) add('Colours match its element', .5); else add('Rare off-element colours!', 1.2);
    const E = ELEM[c.el].k, hk = HORN[c.horn].k, tk = TAIL[c.tail].k;
    if ((hk === 'flame' || tk === 'flame') && E === 'fire') add('Flames on a fire critter', 1); else if ((hk === 'crystal' || BACK[c.back].k === 'crystal') && (E === 'frost' || E === 'light')) add('Crystals on a ' + E + ' critter', 1); else if (tk === 'bolt' && E === 'storm') add('A bolt tail on a storm critter', 1); else if (hk === 'halo' && (E === 'light' || E === 'shadow')) add('A halo that suits it', 1);
    if (c.mut) add(MUT[c.mut].n + ' finish!', 1.5);
    if (FIERCE.includes(EYES[c.eyes].k)) add(EYES[c.eyes].n + ': terrifying', .5);
    if (BACK[c.back].k !== 'none') add(BACK[c.back].n, .3);
    const lo = Math.min(...c.stats), li = c.stats.indexOf(lo); if (lo < 38) add('Low ' + ['health', 'attack', 'defence', 'speed'][li], -.6);
    if (c.lv > 1) add('Level ' + c.lv, Math.round(c.lv * .05 * 10) / 10);
    const sum = notes.reduce((a, n) => a + n[1], 0), stars = cl(Math.round(2.6 + sum), 1, 10);
    const best = notes.filter(n => n[1] > 0 && !/rarity|stats/.test(n[0])).sort((a, b) => b[1] - a[1])[0];
    const Q = { 1: '"Hoo... it is doing its very best."', 2: '"Hmm. A humble little critter."', 3: '"A sturdy scrapper, this one."', 4: '"Not bad at all. It has spirit!"', 5: '"Respectable! A fine battler."',
      6: '"Oho! Now THIS is a critter."', 7: '"Splendid! ' + (best ? best[0] : 'What a find') + '!"', 8: '"Magnificent! I am impressed!"', 9: '"HOO! I have rarely seen better!"', 10: '"PERFECT! Legends will speak of ' + c.name + '!"' };
    return { stars, notes: notes.slice(0, 7), quote: Q[stars] };
  }
  function openAppraise(id) { const r = rec(id); if (!r) return; if (S.apFree > 0) S.apFree--; else { if (S.coins < 25) return say('An appraisal costs 25 coins', '#ff8a8a'); S.coins -= 25; } AP = { id, t: 0, res: appraise(crit(r)) }; mode = 'appraise'; K.sfx(440, .1, 'triangle', .06); save(); }

  /* ---------- the tower and battles ---------- */
  // fire beats leaf and frost; tide beats fire and stone; and so on round the wheel
  const BEATS = { fire: ['leaf', 'frost'], tide: ['fire', 'stone'], leaf: ['tide', 'stone'], storm: ['tide', 'frost'], stone: ['storm', 'fire'], frost: ['leaf', 'storm'], shadow: ['light', 'leaf'], light: ['shadow', 'stone'] };
  const ADV = (a, d) => BEATS[a].includes(d) ? 1.6 : BEATS[d].includes(a) ? .7 : 1;
  const SPEC = { fire: { all: 0, x: 3 }, tide: { all: 1, x: 1.4 }, leaf: { all: 0, x: 2.6, heal: .25 }, storm: { all: 1, x: 1.5 }, stone: { all: 0, x: 3.2 }, frost: { all: 1, x: 1.3, slow: 1 }, shadow: { all: 0, x: 2.8, pierce: 1 }, light: { all: 1, x: 1.2, heal: .15 } };
  const lvMul = lv => 1 + (lv - 1) * .12;
  const XPN = lv => 25 * lv + lv * lv;
  const POS = [[[420, 560], [210, 470], [230, 665]], [[860, 560], [1070, 470], [1050, 665]]];
  // rarer critters hit harder: each tier adds 8% on top of their better rolls
  function unit(c, side, i, pw = 1, o = {}) { const m = lvMul(c.lv || 1) * pw * (1 + c.tier * .08), st = c.stats, hp = Math.round((st[0] * 2.2 + 40) * m * (o.hpx || 1)), [x, y] = o.pos || POS[side][i];
    return { c, side, i, x, y, hp, max: hp, show: hp, atk: st[1] * m, def: st[2] * m, spd: st[3], g: R() * .5, sp: side ? R() * .3 : 0, alive: true, act: null, flash: 0, s: o.s || 3, boss: o.boss, ko: 0 }; }
  const floorPow = f => .6 + f * .055 + Math.max(0, f - 40) * .02;
  function foesFor(f) {
    const boss = f % 10 === 0, pw = floorPow(f), lk = LUCKP(1 + f * .6), out = [];
    for (let i = 0; i < 3; i++) { const c = gen(f * 7919 + i * 131 + 7, {}, lk + (boss && !i ? .25 : 0)); c.lv = 1; out.push(c); }
    return { list: out, boss, pw };
  }
  let B = null;
  function startBattle(f, daily) {
    const team = S.team.map(id => crit(rec(id))).filter(Boolean); if (!team.length) { say('Put a critter on your team first (the Nest)', '#ff8a8a'); mode = 'nest'; return; }
    let F;
    if (daily) { const d = today(), pw = floorPow(Math.max(8, S.best + 3)) * 1.1; F = { list: [gen(d * 31 + 5, {}, LUCKP(2000)), gen(d * 31 + 6, {}, LUCKP(20)), gen(d * 31 + 7, {}, LUCKP(20))], boss: true, pw }; F.list.forEach(c => { c.lv = 1; }); }
    else F = foesFor(f);
    B = { f, daily, t: 0, spd: B ? B.spd : 1, auto: B ? B.auto : false, team: team.map((c, i) => unit(c, 0, i)), foes: F.list.map((c, i) => unit(c, 1, i, F.pw * (F.boss && !i ? 1.1 : 1), F.boss && !i ? { boss: 1, hpx: 2.2, s: 4.4, pos: [1010, 600] } : {})), fx: [], bits: [], pops: [], cut: null, over: null, hs: 0, tm: [], combo: 0, intro: 1.2 };
    if (F.boss) { B.foes[1].x = 870; B.foes[1].y = 470; B.foes[2].x = 880; B.foes[2].y = 670; }
    mode = 'battle'; K.sfx(180, .2, 'sawtooth', .06, -60);
  }
  const later = (d, fn) => B.tm.push({ t: d, fn });
  const alive = side => (side ? B.foes : B.team).filter(u => u.alive);
  function pickTarget(u) { const en = alive(1 - u.side); if (!en.length) return null; const adv = en.filter(e => ADV(ELEM[u.c.el].k, ELEM[e.c.el].k) > 1); return (adv.length ? adv : en).sort((a, b) => a.hp - b.hp)[0]; }
  function hitFx(k, x, y, o = {}) { B.fx.push(Object.assign({ k, x, y, t: 0, d: .45, seed: R() * 1e6 | 0 }, o)); }
  function damage(u, d, raw, o = {}) {
    if (!d.alive) return; const ek = ELEM[u.c.el].k, m = ADV(ek, ELEM[d.c.el].k), crit2 = R() < .1;
    let v = raw * m * (o.pierce ? 1 : 60 / (60 + d.def)) * (.9 + R() * .2) * (crit2 ? 1.5 : 1); v = Math.max(1, Math.round(v));
    d.hp = Math.max(0, d.hp - v); d.flash = .12; d.sp = Math.min(1, d.sp + .08); B.hs = Math.max(B.hs, o.big ? .09 : .04); K.shake(o.big ? 7 : crit2 ? 4 : 2);
    B.pops.push({ s: '-' + v, x: d.x + (R() - .5) * 40, y: d.y - 150 * d.s / 3, t: 0, c: m > 1 ? '#ffe066' : m < 1 ? '#9aa0b8' : '#ffffff', sz: o.big || crit2 ? 30 : 22 });
    if (m > 1) B.pops.push({ s: 'SUPER!', x: d.x, y: d.y - 190 * d.s / 3, t: 0, c: '#ff9ae8', sz: 14 }); if (crit2) B.pops.push({ s: 'CRITICAL!', x: d.x, y: d.y - 215 * d.s / 3, t: 0, c: '#ff7a5a', sz: 14 });
    K.sfx(m > 1 ? 160 : 120, .08, 'square', .06, -40); K.noise && K.noise(.06, .05, 1800);
    if (u.side === 0) { B.combo++; B.comboT = 1.4; }
    if (!d.hp) ko(d);
  }
  function ko(d) {
    d.alive = false; d.ko = 1; K.sfx(90, .3, 'sawtooth', .07, -50); K.shake(6); B.hs = .12;
    const sp = critterSprite(d.c), px = sp.getContext('2d').getImageData(0, 0, 48, 48).data, fl = d.side ? -1 : 1;
    for (let by = 0; by < 48; by += 3) for (let bx = 0; bx < 48; bx += 3) { const j = ((by + 1) * 48 + bx + 1) * 4; if (px[j + 3] < 100) continue; const fx2 = (bx - 24) / 24, fy = (by - 30) / 24;
      B.bits.push({ x: d.x + fl * (bx - 24) * d.s, y: d.y + (by - 46) * d.s, vx: fl * fx2 * (160 + R() * 260) + (R() - .5) * 120, vy: fy * 200 - 200 - R() * 260, c: `rgb(${px[j]},${px[j + 1]},${px[j + 2]})`, s: 3 * d.s * (.6 + R() * .5), l: 0, m: .9 + R() * .5 }); }
    B.pops.push({ s: 'K.O.!', x: d.x, y: d.y - 120, t: 0, c: '#ffffff', sz: 30, stamp: 1 });
  }
  function attack(u) {
    const d = pickTarget(u); if (!d) return; u.act = { t: 0, d: .42, tgt: d }; const ek = ELEM[u.c.el].k;
    later(.16, () => { hitFx('orb', u.x + (u.side ? -60 : 60), u.y - 70 * u.s / 3, { x1: d.x, y1: d.y - 70 * d.s / 3, d: .18, el: ek }); });
    later(.32, () => { hitFx('hit', d.x, d.y - 70 * d.s / 3, { el: ek, d: .35 }); damage(u, d, u.atk * .9); u.sp = Math.min(1, u.sp + .14); });
  }
  // a special move: the cut-in, then the element's signature hit
  function special(u) {
    if (!u.alive || u.sp < 1 || B.cut || B.over) return; u.sp = 0; const ek = ELEM[u.c.el].k, S2 = SPEC[ek];
    B.cut = { u, t: 0, d: u.side ? .55 : 1.05, name: (u.c.abil[0] || 'Special').toUpperCase() }; K.sfx(u.side ? 200 : 520, .3, 'sawtooth', .07, u.side ? -80 : 400); K.shake(4);
    B.cut.then = () => {
      const tg = S2.all ? alive(1 - u.side) : [pickTarget(u)].filter(Boolean); u.act = { t: 0, d: .5, tgt: tg[0] };
      tg.forEach((d, i) => { hitFx('sig', d.x, d.y, { el: ek, d: .9, s: d.s, x0: u.x, y0: u.y - 70 * u.s / 3, delay: i * .08 }); later(.35 + i * .08, () => damage(u, d, u.atk * S2.x, { big: 1, pierce: S2.pierce })); if (S2.slow) later(.4, () => { d.g = 0; }); });
      if (S2.heal) later(.45, () => (S2.all ? alive(u.side) : [u]).forEach(a => { const h = Math.round(a.max * S2.heal); a.hp = Math.min(a.max, a.hp + h); B.pops.push({ s: '+' + h, x: a.x, y: a.y - 150 * a.s / 3, t: 0, c: '#5ae07a', sz: 22 }); }));
    };
  }
  function tickBattle(dt) {
    if (!B) return; dt *= B.spd;
    for (const f of B.fx) f.t += dt; B.fx = B.fx.filter(f => f.t < f.d + (f.delay || 0));
    for (const b of B.bits) { b.l += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } B.bits = B.bits.filter(b => b.l < b.m);
    for (const p of B.pops) p.t += dt; B.pops = B.pops.filter(p => p.t < 1.1);
    for (const u of [...B.team, ...B.foes]) { u.flash = Math.max(0, u.flash - dt); u.show += (u.hp - u.show) * Math.min(1, dt * 4); if (u.ko) u.ko = Math.max(0, u.ko - dt); }
    if (B.comboT) { B.comboT -= dt; if (B.comboT <= 0) B.combo = 0; }
    if (B.over) { B.over.t += dt; return; }
    if (B.intro > 0) { B.intro -= dt; return; }
    if (B.cut) { B.cut.t += dt; if (B.cut.t >= B.cut.d) { const f = B.cut.then; B.cut = null; f(); } return; }
    if (B.hs > 0) { B.hs -= dt; return; }
    B.t += dt;
    for (const q of B.tm) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; q.fn(); } } B.tm = B.tm.filter(q => !q.done);
    for (const u of [...B.team, ...B.foes]) { if (!u.alive) continue; if (u.act) { u.act.t += dt; if (u.act.t >= u.act.d) u.act = null; continue; }
      if (u.sp >= 1 && (u.side || B.auto || K.bot)) { special(u); return; }
      u.g += dt * (.42 + u.spd / 150); if (u.g >= 1) { u.g = 0; attack(u); } }
    if (!alive(1).length && !B.tm.length) endBattle(true); else if (!alive(0).length && !B.tm.length) endBattle(false);
  }
  function endBattle(win) {
    const f = B.f, o = { win, t: 0, coins: 0, shards: 0, xp: 0, ups: [], pot: null };
    if (win) {
      const first = !B.daily && f >= S.floor; o.coins = Math.round((60 + f * 15) * (first ? 1 : .5)); o.xp = 25 + f * 6;
      if (B.daily) { o.coins = 400 + S.best * 20; o.shards = 3; S.daily = today(); o.egg = 1; }
      else if (f % 10 === 0 && first) { o.shards = 2 + f / 10; o.pot = f >= 50 ? [5, 5] : [2, 10]; }
      S.coins += o.coins; S.shards += o.shards; if (o.pot) givePot(o.pot[0], o.pot[1]);
      if (first) { S.floor = f + 1; S.best = Math.max(S.best, f); report(); }
      K.chime(523, [0, 4, 7, 12, 16]);
    } else { o.xp = Math.round((25 + f * 6) * .4); K.sfx(110, .5, 'sawtooth', .07, -60); }
    // a loss still teaches something: XP either way
    for (const u of B.team) { const r = rec(u.c.id); if (!r) continue; r.xp += o.xp; while (r.lv < 50 && r.xp >= XPN(r.lv)) { r.xp -= XPN(r.lv); r.lv++; o.ups.push(u.c.name); } }
    B.over = o; save();
  }

  /* ---------- input ---------- */
  GAME.down = (x, y) => { K.audio && K.audio(); for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } } };
  GAME.esc = () => { if (picker) { picker = null; return true; } if (detail) { detail = 0; return true; } if (mode !== 'town' && mode !== 'battle' && mode !== 'reveal') { go('town'); return true; } return false; };
  GAME.key = (c, d) => { if (!d) return; if (mode === 'hatch' && (c === 'Space' || c === 'Enter')) pull(); if (mode === 'battle' && B && /Digit[123]/.test(c)) { const u = B.team[+c.slice(5) - 1]; if (u) special(u); } };
  function go(m) { mode = m; detail = 0; picker = null; K.sfx(520, .05, 'square', .04); if (m === 'breed') BR = { a: BR.a, b: BR.b, lock: {}, wh: null, t: 0, phase: 'pick' }; }

  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    S = SV(); CACHE.clear(); mode = 'town'; msgs = []; REVQ = []; REV = null; B = null; AP = null; detail = 0; picker = null; HS = { reels: [0, 1, 2], stop: [1, 1, 1], spin: false, t: 0, res: null, near: false, msg: '' };
    S.crits = S.crits.filter(r => r && r.seed != null); S.team = S.team.map(id => rec(id) ? id : 0);
    if (!S.crits.length && !K.bot) mode = 'hatch';   // the first hatch is one tap away
    if (K.bot) { S = NEW(); S.coins = 1e6; S.free = 0; S.freeDay = today(); for (let i = 0; i < 3; i++) { const r = addCrit(900 + i, {}, LUCKP(40)); r.lv = 8; S.team[i] = r.id; } S.floor = 6; mode = 'hatch'; botStep = 0; }
    report();
  };
  let botStep = 0;
  GAME.update = dt => {
    t += dt; for (const m of msgs) m.t += dt; msgs = msgs.filter(m => m.t < 3.4);
    tickHatch(dt); tickReveal(dt); tickBreed(dt); tickBattle(dt); if (AP) AP.t += dt;
  };
  // the attract demo: pulls the machine, shows off the hatch, then fights a floor
  GAME.bot = dt => {
    if ((botT -= dt) > 0) return; botT = .8;
    if (mode === 'hatch' && !HS.spin) { if (botStep++ % 4 === 3) { startBattle(S.floor); B.auto = true; B.spd = 1; } else pull(); return; }
    if (mode === 'reveal' && REV && REV.shown && REV.t - REV.st > 1.6) return revealDone('hatch');
    if (mode === 'battle' && B && B.over && B.over.t > 2) { B = null; mode = 'hatch'; }
  };
