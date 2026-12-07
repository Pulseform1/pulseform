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
  function crit(r) { if (!r) return null; let c = CACHE.get(r.id); if (!c) { c = gen(r.seed, r.f || {}, r.lk || 0); c.id = r.id; CACHE.set(r.id, c); } c.lv = r.lv; c.gen = r.gen || 0; return c; }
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
  const POTS = [{ k: 'brew', n: 'LUCKY BREW', m: 2, hatches: 10, coins: 300 }, { k: 'mega', n: 'MEGA BREW', m: 5, hatches: 5, shards: 3 }, { k: 'cosmic', n: 'COSMIC BREW', m: 25, hatches: 3, shards: 12 },
    { k: 'galaxy', n: 'GALAXY BREW', m: 100, hatches: 3, shards: 35 }, { k: 'prime', n: 'PRIMAL ELIXIR', m: 1000, hatches: 1, shards: 90 }];
  function buyPot(p) { if (p.coins && S.coins < p.coins) return say('Not enough coins', '#ff8a8a'); if (p.shards && S.shards < p.shards) return say('Not enough shards', '#ff8a8a'); if (p.coins) S.coins -= p.coins; if (p.shards) S.shards -= p.shards; givePot(p.m, p.hatches); K.chime(660); save(); }
  function givePot(m, n) { if (S.pot && S.pot.n > 0 && S.pot.m > m) S.pot.n += Math.ceil(n * m / S.pot.m); else if (S.pot && S.pot.n > 0 && S.pot.m === m) S.pot.n += n; else S.pot = { m, n }; say('LUCK x' + S.pot.m + ' for ' + S.pot.n + ' hatches!', '#7affea'); }

  /* ---------- the hatch machine: three reels, a bet, a hot streak, golden spins, lucky hours ----------
     A WILD stands in for any symbol. Three of a kind pays big (three WILDS: luck x500); single clovers, crowns,
     coins and shards pay on their own. Luck multiplies: the bet, the hot streak, a brew, a golden spin, a lucky hour. */
  const SYM = [{ k: 'egg', n: 'EGG', w: 32, c: '#ffe8d0' }, { k: 'coin', n: 'COINS', w: 22, c: '#ffe8a0' }, { k: 'clover', n: 'LUCK', w: 18, c: '#c8ffd0' }, { k: 'shard', n: 'SHARD', w: 10, c: '#ffd0f0' },
    { k: 'star', n: 'STAR', w: 7, c: '#fff4a8' }, { k: 'crown', n: 'CROWN', w: 5, c: '#ffd8a0' }, { k: 'wild', n: 'WILD', w: 5, c: '#ffffff' }];
  const PULL = 100, BETS = [1, 3, 10];
  let PICKNEXT = null, bet = 0, UP = [], MS = null;
  const mkReel = i => ({ pos: i * 2 + 1, v: 0, stop: 1, land: 1, from: 0, to: 0, t0: 0 });
  let HS = { reels: [mkReel(0), mkReel(1), mkReel(2)], spin: false, t: 0, res: null, near: false, msg: '', win: null, n: 1, bet: 1 };
  const freeLeft = () => { if (S.freeDay !== today()) { S.freeDay = today(); S.free = Math.max(S.free, 1); } return S.free; };
  // the hot streak: every hatch below Epic heats it up; Epic or better cools it; at 30 an Epic is guaranteed
  const streakM = () => S.pity >= 20 ? 3 : S.pity >= 10 ? 2 : S.pity >= 5 ? 1.5 : 1;
  const goldenNext = () => S.pulls % 10 === 9;
  const towerM = () => Math.max(1, Math.round(1 + (S.best || 0)));
  const luckyLeft = () => Math.max(0, ((S.lucky || 0) - Date.now()) / 1000);
  function luckParts() { const gold = HS.spin || HS.hatchIn > 0 ? HS.gold : goldenNext(); return [['BET', HS.spin || HS.hatchIn > 0 ? HS.bet : BETS[bet]], ['HOT STREAK', streakM()], ['BREW', potM()], ['GOLDEN SPIN', gold ? 2 : 1], ['LUCKY HOUR', luckyLeft() > 0 ? 2 : 1], ['TOWER BONUS', towerM()]]; }
  const luckNow = () => luckParts().reduce((a, q) => a * q[1], 1);
  function coinShower(n, x = 640, y = 560) { for (let i = 0; i < n; i++) UP.push({ k: 'coin', x: x + (R() - .5) * 200, y, vx: (R() - .5) * 500, vy: -300 - R() * 600, g: 1300, l: 0, m: 1.4 + R() * .8, floor: 604 + R() * 10 }); K.sfx(1320, .05, 'square', .04); K.sfx(1760, .06, 'square', .04, 0, .07); }
  function sparks(x, y, cols, n, sp = 500) { for (let i = 0; i < n; i++) { const a = R() * TAU, v = sp * (.3 + R() * .7); UP.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, g: 700, l: 0, m: .5 + R() * .6, c: pick(cols) }); } }
  function pull(force, n = 1) {
    if (HS.spin || HS.hatchIn > 0 || REVQ.length || MS) return;
    const free = n === 1 && freeLeft() > 0, b = free ? 1 : BETS[bet], cost = PULL * b * n;
    if (!free && S.coins < cost) { say(n > 1 || b > 1 ? 'Not enough coins for that bet' : 'Not enough coins: climb the tower for more!', '#ff8a8a'); K.sfx(150, .1, 'square', .05); return; }
    if (free) S.free--; else S.coins -= cost;
    const res = force || [0, 1, 2].map(() => wpick(R, SYM)), k0 = SYM[res[0]].k, k1 = SYM[res[1]].k;
    const near = (k0 === k1 || k0 === 'wild' || k1 === 'wild') && !['egg', 'coin'].includes(k0 === 'wild' ? k1 : k0);
    HS = { reels: HS.reels, spin: true, t: 0, res, near, msg: '', win: null, n, gold: goldenNext(), bet: b, pick: PICKNEXT, lever: 0 };
    HS.stopAt = [.8, 1.3, near ? 3.1 : 1.8]; PICKNEXT = null;
    HS.reels.forEach((r, i) => { r.stop = 0; r.land = 0; r.v = 16 + i * 1.5 + R() * 2; });
    if (!K.bot && !S.lucky || (S.lucky && luckyLeft() <= 0)) { if (!K.bot && R() < .04) { S.lucky = Date.now() + 120000; HS.luckyNew = 1; } }
    K.sfx(180, .18, 'sawtooth', .06, 260); K.noise && K.noise(.08, .05, 600); save();
  }
  function tickHatch(dt) {
    for (const p of UP) { p.l += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -.35; p.vx *= .5; } } UP = UP.filter(p => p.l < p.m);
    if (HS.win) HS.win.t += dt; HS.lever = (HS.lever || 0) + dt;
    if (HS.hatchIn > 0) { HS.hatchIn -= dt; if (HS.hatchIn <= 0) { const a = HS.hatchArgs; HS.hatchArgs = null; hatch(a[0], a[1], a[2], a[3]); } }
    if (!HS.spin) return; HS.t += dt; const n = SYM.length;
    HS.reels.forEach((r, i) => {
      if (!r.stop) {
        const slow = i === 2 && HS.near && HS.t > HS.stopAt[1] + .15;   // the near miss: the last reel crawls, heart pounding
        if (slow) r.v = Math.max(3.2, r.v - dt * 16); const before = Math.floor(r.pos); r.pos += r.v * dt;
        if (Math.floor(r.pos) !== before) K.sfx(slow ? 520 : 760 + i * 90, .02, 'square', slow ? .05 : .02);
        if (slow && Math.floor(HS.t * 2.6) !== Math.floor((HS.t - dt) * 2.6)) { K.sfx(70, .1, 'sine', .1); K.shake(1.5); }
        if (HS.t >= HS.stopAt[i]) { r.stop = 1; r.from = r.pos; let to = Math.ceil(r.pos) + 1; while (((to % n) + n) % n !== HS.res[i]) to++; r.to = to; r.t0 = HS.t; }
      } else if (!r.land) { const k = Math.min(1, (HS.t - r.t0) / .34), c1 = 1.9, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); r.pos = r.from + (r.to - r.from) * e;
        if (k >= 1) { r.land = 1; r.pos = r.to; K.sfx(260 + i * 120, .1, 'square', .07); K.noise && K.noise(.04, .06, 1500); K.shake(3); sparks(460 + i * 180, 345, ['#ffffff', SYM[HS.res[i]].c], 6, 260); } }
    });
    if (HS.reels.every(r => r.land)) { HS.spin = false; payReels(); }
  }
  function payReels() {
    const r = HS.res.map(i => SYM[i].k), nw = r.filter(k => k === 'wild').length, base = r.filter(k => k !== 'wild'), cnt = k => r.filter(q => q === k).length;
    const triple = nw === 3 ? 'wild' : base.every(k => k === base[0]) ? base[0] : null, gm = HS.gold ? 2 : 1, bm = HS.bet;
    let mult = 1, eggs = 1, minT = 0, lines = [], big = 0;
    if (triple === 'wild') { mult = 500; minT = 4; lines.push('MEGA WILD!  LEGENDARY+  LUCK x500'); big = 3; }
    else if (triple === 'star') { mult = 100; minT = 3; lines.push('SUPER JACKPOT!  EPIC+  LUCK x100'); big = 3; }
    else if (triple === 'crown') { mult = 10; minT = 4; lines.push('ROYAL FLUSH!  LEGENDARY+ EGG'); big = 3; }
    else if (triple === 'clover') { mult = 25; minT = 2; lines.push('JACKPOT!  RARE+  LUCK x25'); big = 2; }
    else if (triple === 'coin') { const g2 = 600 * bm * gm; S.coins += g2; lines.push('COIN JACKPOT!  +' + fmtOdds(g2)); big = 2; coinShower(46); }
    else if (triple === 'shard') { const g2 = 6 * gm; S.shards += g2; lines.push('SHARD JACKPOT!  +' + g2); big = 2; }
    else if (triple === 'egg') { eggs = 2; lines.push('TWIN EGGS!'); big = 1; }
    if (!triple || triple === 'egg') {
      const c = cnt('clover'); if (c) { mult *= c === 2 ? 4 : 2; lines.push('LUCK x' + (c === 2 ? 4 : 2)); }
      const cr = cnt('crown'); if (cr) { minT = Math.max(minT, cr + 1); lines.push((cr === 2 ? 'EPIC' : 'RARE') + '+ EGG'); }
      const co = cnt('coin'); if (co) { const g2 = co * 40 * bm * gm; S.coins += g2; lines.push('+' + fmtOdds(g2) + ' COINS'); coinShower(co * 9); }
      const sh = cnt('shard'); if (sh) { S.shards += sh * gm; lines.push('+' + sh * gm + ' SHARD' + (sh * gm > 1 ? 'S' : '')); }
      if (nw) { mult *= 2; lines.push('WILD  LUCK x2'); }
    }
    if (gm > 1 && lines.length) lines.push('(GOLDEN x2)');
    HS.win = { t: 0, big, triple, lines }; HS.msg = lines.join('   ');
    if (big >= 2) { K.chime(784, [0, 4, 7, 12, 16, 19, 24]); K.shake(big >= 3 ? 14 : 9); sparks(640, 300, ['#ffd23f', '#ffffff', '#ff5aa8', '#7affea'], big >= 3 ? 90 : 50, 900); }
    else if (big === 1 || lines.length) { K.chime(523, [0, 4, 7]); sparks(640, 345, ['#ffffff', '#ffd23f'], 16, 400); } else K.sfx(140, .12, 'triangle', .05);
    if (HS.luckyNew) { HS.luckyNew = 0; say('LUCKY HOUR!  LUCK x2 for 2 minutes!', '#7affea'); K.chime(988, [0, 7, 12]); }
    const tot = mult * bm * streakM() * gm * (luckyLeft() > 0 ? 2 : 1) * towerM();
    HS.hatchIn = big >= 3 ? 2.2 : big >= 2 ? 1.7 : lines.length ? 1 : .55; HS.hatchArgs = [tot, eggs * HS.n, minT, HS.pick];
  }
  // hatch n critters at a luck multiplier; brews and the hot streak join in
  function hatch(mult, n = 1, minTier = 0, pick) {
    const pm = potM(); if (S.pot && S.pot.n > 0) { S.pot.n--; if (!S.pot.n) S.pot = null; }
    const ids = [];
    for (let k = 0; k < n; k++) hatchOne(mult * pm, minTier, ids, pick);
    if (n >= 5 && !ids.some(q => crit(rec(q.id)).tier >= 2)) { const last = ids.pop(), r0 = rec(last.id); S.crits = S.crits.filter(q => q !== r0); CACHE.delete(last.id); S.pity--; S.pulls--; const keep = S.pot; hatchOne(last.mult, 2, ids); S.pot = keep; }
    save();
    if (n > 1) { const list = ids.map(q => q.id).sort((a, b) => crit(rec(a)).odds - crit(rec(b)).odds); MS = { ids: list, t: 0, opened: 0 }; mode = 'multi'; return; }   // a multi-hatch: the rarest opens last
    for (const q of ids) REVQ.push({ id: q.id, from: 'hatch', mult: q.mult }); startReveal();
  }
  function hatchOne(m, minTier, ids, pick) {
    S.pulls++; S.pity++; let seed = R() * 2 ** 31 | 0, lk = LUCKP(m), c = gen(seed, {}, lk);
    if (pick) { seed = pick[0]; lk = pick[1]; c = gen(seed, pick[2] || {}, lk); }   // (the trailer chooses its egg)
    const need = Math.max(minTier, S.pity >= 30 ? 3 : 0);
    if (c.tier < need) { for (let i = 0; i < 4000 && c.tier < need; i++) { seed = R() * 2 ** 31 | 0; lk = LUCKP(m) + .3 + i * .0005; c = gen(seed, {}, lk); } }
    if (c.tier >= 3) S.pity = 0;
    const r = addCrit(seed, pick && pick[2] || {}, lk); ids.push({ id: r.id, mult: m });
  }
  function tickMulti(dt) {
    if (!MS) return; MS.t += dt; const k = Math.floor((MS.t - .5) / .42) + 1;
    if (k > MS.opened && MS.opened < MS.ids.length) { const c = crit(rec(MS.ids[MS.opened])); MS.opened++; K.sfx(300 + c.tier * 120, .08, 'square', .06); if (c.tier >= 3) { K.chime(523 * Math.pow(2, c.tier / 8), [0, 4, 7, 12]); K.shake(3 + c.tier); } }
  }
  function multiDone(to) { MS = null; mode = to || 'hatch'; }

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

  /* ---------- breeding: two parents, a roulette wheel per part; the baby assembles as the wheels stop ---------- */
  const WHEELS = [['body', 'BODY'], ['eyes', 'EYES'], ['horn', 'HEAD'], ['tail', 'TAIL'], ['back', 'BACK'], ['pat', 'PATTERN'], ['pal', 'COLOURS'], ['el', 'ELEMENT']];
  const BREED = 250, SUPER = 2, TWIN = 3;
  /* recipes: two parents of these elements may pass on a special mutation (40%, 60% on a Super Breed). Found ones go in
     the recipe book. A line bred for generations grows stronger: +3% health and attack a generation, up to +30%. */
  const RECIPES = [['fire', 'frost', 'crystal', 'FROSTFIRE'], ['shadow', 'light', 'rainbow', 'TWILIGHT'], ['tide', 'storm', 'glow', 'THUNDERWAVE'], ['leaf', 'stone', 'gold', 'ANCIENT GROVE'], ['fire', 'shadow', 'shadow', 'HELLSHADE'], ['frost', 'light', 'glow', 'AURORA']];
  const ELI = k => ELEM.findIndex(e => e.k === k), MUI = k => MUT.findIndex(m => m.k === k);
  function recipeOf(A, Bc) { if (!A || !Bc) return null; const a = ELEM[A.el].k, b = ELEM[Bc.el].k; const r = RECIPES.find(q => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a)); if (r) return { k: r[3], mut: MUI(r[2]), chance: BR.sup ? .6 : .4 };
    if ((A.gen || 0) >= 5 && (Bc.gen || 0) >= 5) return { k: 'ANCIENT BLOOD', mut: MUI('void'), chance: BR.sup ? .25 : .15 }; return null; }
  let BR = { a: 0, b: 0, lock: {}, wh: null, t: 0, phase: 'pick', sup: false, twin: false, book: false };
  function cycleLock(k) { if (BR.phase !== 'pick') return; const cur = BR.lock[k]; BR.lock[k] = cur === undefined ? 'MOM' : cur === 'MOM' ? 'DAD' : undefined; if (BR.lock[k] === undefined) delete BR.lock[k]; K.sfx(500, .05, 'square', .04); }
  // one child's parts and how each wheel landed (rnd: the random source, so the forecast can sample)
  function childParts(A, Bc, rnd, sup, lock = {}) {
    const f = {}, res = {}, mp = sup ? .3 : .1;
    for (const [k] of WHEELS) { const L = SLOTS.find(q => q[0] === k)[1]; const v = lock[k] || (rnd() < mp ? 'MUTATE' : rnd() < .5 ? 'MOM' : 'DAD'); res[k] = v;
      f[k] = v === 'MOM' ? A[k] : v === 'DAD' ? Bc[k] : wpick(rnd, k === 'pal' ? PAL.map((q, i) => ({ w: palW(i, A.el) })) : L, LUCKP(sup ? 60 : 6)); }
    f.mouth = f.eyes === A.eyes ? A.mouth : Bc.mouth;
    f.mut = A.mut && A.mut === Bc.mut ? A.mut : (A.mut || Bc.mut) && rnd() < .25 ? (A.mut || Bc.mut) : wpick(rnd, MUT, LUCKP(sup ? 30 : 3));
    return { f, res };
  }
  // the forecast: 300 imagined children; how often one beats both parents, and the rarest one seen
  function forecast() {
    const A = crit(rec(BR.a)), Bc = crit(rec(BR.b)); if (!A || !Bc || BR.a === BR.b) return null; const key = [BR.a, BR.b, BR.sup, JSON.stringify(BR.lock)].join('|'); if (BR.fcKey === key) return BR.fc;
    const rnd = mulberry(BR.a * 31 + BR.b * 7 + (BR.sup ? 99 : 0)), top = Math.max(A.odds, Bc.odds); let beat = 0, dream = 1;
    for (let i = 0; i < 300; i++) { const { f } = childParts(A, Bc, rnd, BR.sup, BR.lock); const o = oddsOf(f); if (o > top) beat++; if (o > dream) dream = o; }
    BR.fcKey = key; BR.fc = { beat: beat / 300, dream }; return BR.fc;
  }
  function breed() {
    const A = crit(rec(BR.a)), Bc = crit(rec(BR.b)); if (!A || !Bc) return say('Pick a mom and a dad first', '#ff8a8a'); if (BR.a === BR.b) return say('Pick two different critters', '#ff8a8a');
    const sh = Object.keys(BR.lock).length + (BR.sup ? SUPER : 0) + (BR.twin ? TWIN : 0); if (S.coins < BREED) return say('Breeding costs ' + BREED + ' coins', '#ff8a8a'); if (S.shards < sh) return say('Not enough shards for that', '#ff8a8a');
    S.coins -= BREED; S.shards -= sh;
    const { f, res } = childParts(A, Bc, R, BR.sup, BR.lock), gen0 = Math.max(rec(BR.a).gen || 0, rec(BR.b).gen || 0) + 1, rcp = recipeOf(A, Bc);
    BR.rcpHit = null; if (rcp && R() < rcp.chance) { f.mut = rcp.mut; BR.rcpHit = rcp.k; S.recipes = S.recipes || {}; if (!S.recipes[rcp.k]) { S.recipes[rcp.k] = 1; } }
    const r0 = addCrit(R() * 2 ** 31 | 0, f, 0); r0.gen = gen0; CACHE.delete(r0.id); BR.child = r0.id; BR.twinId = 0;
    if (BR.twin) { const { f: f2 } = childParts(A, Bc, R, BR.sup, BR.lock); if (rcp && R() < rcp.chance) f2.mut = rcp.mut; const r2 = addCrit(R() * 2 ** 31 | 0, f2, 0); r2.gen = gen0; CACHE.delete(r2.id); BR.twinId = r2.id; } BR.f = f; BR.wh = WHEELS.map(([k], i) => ({ k, res: res[k], ang: R() * TAU, v: 14 + R() * 4, at: 1 + i * .62 })); BR.t = 0; BR.phase = 'spin'; BR.mutT = 0; BR.known = 0;
    K.sfx(260, .2, 'sawtooth', .06, 200); save();
  }
  function tickBreed(dt) {
    if (BR.phase !== 'spin') return; BR.t += dt; BR.mutT = Math.max(0, BR.mutT - dt);
    BR.wh.forEach((w, i) => { if (w.done) return; const left = w.at - BR.t; w.ang += w.v * dt * (left < .35 ? Math.max(.15, left / .35) : 1);
      if (left <= 0) { w.done = true; BR.known = i + 1; K.sfx(320 + i * 70, .08, 'square', .06); K.shake(2); sparks(106 + i * 152, 540, [w.res === 'MOM' ? '#7ab8ff' : w.res === 'DAD' ? '#ffb06a' : '#d0a0ff', '#ffffff'], 10, 300);
        if (w.res === 'MUTATE') { BR.mutT = .7; BR.mutK = w.k; K.chime(700, [0, 6, 12, 18]); K.shake(6); sparks(640, 260, ['#b05aff', '#ff7ae0', '#ffffff'], 40, 700); } } });
    if (BR.wh.every(w => w.done) && BR.t > BR.wh[BR.wh.length - 1].at + 1.1) { BR.phase = 'pick'; BR.wh = null; if (BR.rcpHit) say('RECIPE: ' + BR.rcpHit + '!', '#ffe066'); REVQ.push({ id: BR.child, from: 'breed' }); if (BR.twinId) REVQ.push({ id: BR.twinId, from: 'breed' }); startReveal(); }
  }
  // the baby so far: parts whose wheel has landed, plain parts for the rest (a mutation flickers through options first)
  function babyNow() {
    if (!BR.f || !BR.known) return null; const f = { body: BR.f.body, eyes: 0, mouth: 0, horn: 0, tail: 0, back: 0, pat: 0, el: BR.f.el, pal: BR.f.pal, mut: 0 };
    WHEELS.slice(0, BR.known).forEach(([k]) => { f[k] = BR.f[k]; }); if (BR.known >= 2) f.mouth = BR.f.mouth;
    if (BR.mutT > 0 && BR.mutK) { const L = SLOTS.find(q => q[0] === BR.mutK)[1]; f[BR.mutK] = Math.floor(t * 14) % L.length; }
    return { c: gen(1, f), colours: BR.known >= 7 };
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
    const own = side === 0, hp2 = Math.round(hp * (own ? 1 + perk('hp') * .1 : 1)) * (own && c.gen ? 1 + Math.min(.3, c.gen * .03) : 1) | 0;   // (perks, and a bred line's generations, make your side tougher)
    return { c, side, i, x, y, hp: hp2, max: hp2, show: hp2, atk: st[1] * m * (o.atkx || 1) * (own ? (1 + perk('atk') * .1) * (c.gen ? 1 + Math.min(.3, c.gen * .03) : 1) : 1), def: st[2] * m, spd: st[3], g: R() * .5, sp: own ? Math.min(.75, perk('charge') * .25) : R() * .3, alive: true, act: null, flash: 0, s: o.s || 3, boss: o.boss, ko: 0 }; }
  const floorPow = f => .6 + f * .055 + Math.max(0, f - 40) * .02;
  /* ---------- the tower's twists, perks and chests ----------
     Most floors from 3 up carry a TWIST that changes the fight (always the same twist on the same floor, so you can plan
     for it). Every 5th floor cleared for the first time lets you pick a PERK that stays for good. A first clear may drop a
     CHEST (every 5th floor always does). */
  const TWISTS = [
    { k: 'gold', n: 'GOLD RUSH', d: 'Coins x2 on this floor', col: '#ffe066', ic: 'coin' }, { k: 'swarm', n: 'SWARM', d: 'Five small foes', col: '#9affb0', ic: 'egg' },
    { k: 'giant', n: 'GIANT', d: 'One huge foe', col: '#ff9a5a', ic: 'up' }, { k: 'surge', n: 'SURGE', d: 'Specials charge twice as fast', col: '#ffe23a', ic: 'storm' },
    { k: 'haste', n: 'HASTE', d: 'Everyone acts 50% faster', col: '#7affea', ic: 'wild' }, { k: 'glass', n: 'GLASS CANNON', d: 'Every hit does 60% more', col: '#ff7a8a', ic: 'star' },
    { k: 'spring', n: 'HEALING SPRING', d: 'Everyone heals 5% every 3 s', col: '#5ae07a', ic: 'heart' }, { k: 'elem', n: 'ELEMENT FLOOR', d: 'Every foe is one element', col: '#c8a0ff', ic: 'dna' }];
  function twistOf(f) {
    if (f < 3 || f % 10 === 0) return null; const i = (f * 37 + 11) % (TWISTS.length + 3); if (i >= TWISTS.length) return null;
    const T = TWISTS[i]; if (T.k !== 'elem') return T; const e = (f * 5) % ELEM.length; return Object.assign({}, T, { n: ELEM[e].k.toUpperCase() + ' FLOOR', d: 'Every foe is ' + ELEM[e].k + ': bring what beats it', col: ELEM[e].c, ic: ELEM[e].k, el: e });
  }
  const PERKS = [
    { k: 'hp', n: 'TOUGH HIDES', d: '+10% team health', ic: 'heart' }, { k: 'atk', n: 'SHARP CLAWS', d: '+10% team attack', ic: 'fire' },
    { k: 'charge', n: 'QUICK START', d: 'Specials start 25% charged', ic: 'storm' }, { k: 'coin', n: 'TREASURE NOSE', d: '+15% tower coins', ic: 'coin' },
    { k: 'crit', n: 'KEEN EYES', d: '+6% critical hits', ic: 'stare' }, { k: 'heal', n: 'SECOND WIND', d: 'Heal 20% when one falls', ic: 'plus' },
    { k: 'spd', n: 'FLEET FEET', d: '+8% action speed', ic: 'wild' }];
  const perk = k => (S.perks && S.perks[k]) | 0;
  function perkOffer(f) { const R2 = mulberry(f * 131 + 7), L = PERKS.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R2() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, 3).map(p => p.k); }
  function takePerk(k) { if (!B || !B.over || !B.over.perks) return; S.perks = S.perks || {}; S.perks[k] = perk(k) + 1; B.over.perks = null; B.over.took = k; K.chime(660, [0, 4, 7, 12]); save(); }
  // a chest: what is inside depends on the floor
  function chestFor(f) { const R2 = mulberry(f * 977 + 3), r = R2(); if (f % 5 === 0 && r < .3) return { k: 'egg', tier: 2, n: 'RARE+ EGG', ic: 'egg', c: '#3ab8ff' };
    if (r < .45) return { k: 'coins', v: 150 + f * 40, n: (150 + f * 40) + ' COINS', ic: 'coin', c: '#ffe066' }; if (r < .75) return { k: 'shards', v: 1 + Math.floor(f / 12), n: (1 + Math.floor(f / 12)) + ' SHARDS', ic: 'shard', c: '#ffb4f0' };
    if (r < .92) return { k: 'pot', v: [f >= 40 ? 25 : 5, 3], n: 'LUCK x' + (f >= 40 ? 25 : 5) + ' BREW', ic: 'clover', c: '#7affea' }; return { k: 'egg', tier: 2, n: 'RARE+ EGG', ic: 'egg', c: '#3ab8ff' }; }
  function openChest() { const o = B && B.over; if (!o || !o.chest || o.chest.open) return; const C = o.chest; C.open = true; C.t = 0;
    if (C.k === 'coins') S.coins += C.v; else if (C.k === 'shards') S.shards += C.v; else if (C.k === 'pot') givePot(C.v[0], C.v[1]); else if (C.k === 'egg') o.eggT = C.tier;
    K.chime(784, [0, 4, 7, 12, 16]); K.shake(5); sparks(640, 420, [C.c, '#ffffff', GOLD], 50, 700); save(); }
  function foesFor(f) {
    const boss = f % 10 === 0, pw = floorPow(f), lk = LUCKP(1 + f * .6), out = [], tw = twistOf(f), n = tw && tw.k === 'swarm' ? 5 : tw && tw.k === 'giant' ? 1 : 3, force = tw && tw.k === 'elem' ? { el: tw.el } : {};
    for (let i = 0; i < n; i++) { const c = gen(f * 7919 + i * 131 + 7, force, lk + (boss && !i ? .25 : 0) + (n === 1 ? .2 : 0)); c.lv = 1; out.push(c); }
    return { list: out, boss, pw, tw };
  }
  const SWARM_POS = [[880, 560], [1060, 450], [1060, 670], [1200, 540], [900, 400]];
  let B = null;
  function startBattle(f, daily) {
    const team = S.team.map(id => crit(rec(id))).filter(Boolean); if (!team.length) { say('Put a critter on your team first (the Nest)', '#ff8a8a'); mode = 'nest'; return; }
    let F;
    if (daily) { const d = today(), pw = floorPow(Math.max(8, S.best + 3)) * 1.1; F = { list: [gen(d * 31 + 5, {}, LUCKP(2000)), gen(d * 31 + 6, {}, LUCKP(20)), gen(d * 31 + 7, {}, LUCKP(20))], boss: true, pw }; F.list.forEach(c => { c.lv = 1; }); }
    else F = foesFor(f);
    const tw = daily ? null : F.tw, fo = (c, i) => tw && tw.k === 'swarm' ? { hpx: .45, s: 2.3, pos: SWARM_POS[i] } : tw && tw.k === 'giant' ? { hpx: 3.4, s: 4.8, pos: [1010, 610], atkx: 1.35 } : F.boss && !i ? { boss: 1, hpx: 2.2, s: 4.4, pos: [1010, 600] } : {};
    B = { f, daily, tw, t: 0, spT: 0, spd: B ? B.spd : 1, auto: B ? B.auto : false, team: team.map((c, i) => unit(c, 0, i)), foes: F.list.map((c, i) => unit(c, 1, i, F.pw * (F.boss && !i ? 1.1 : 1), fo(c, i))), fx: [], bits: [], pops: [], cut: null, over: null, hs: 0, tm: [], combo: 0, intro: 1.2 };
    if (F.boss) { B.foes[1].x = 870; B.foes[1].y = 470; B.foes[2].x = 880; B.foes[2].y = 670; }
    mode = 'battle'; K.sfx(180, .2, 'sawtooth', .06, -60);
  }
  const later = (d, fn) => B.tm.push({ t: d, fn });
  const alive = side => (side ? B.foes : B.team).filter(u => u.alive);
  function pickTarget(u) { const en = alive(1 - u.side); if (!en.length) return null; const adv = en.filter(e => ADV(ELEM[u.c.el].k, ELEM[e.c.el].k) > 1); return (adv.length ? adv : en).sort((a, b) => a.hp - b.hp)[0]; }
  function hitFx(k, x, y, o = {}) { B.fx.push(Object.assign({ k, x, y, t: 0, d: .45, seed: R() * 1e6 | 0 }, o)); }
  function damage(u, d, raw, o = {}) {
    if (!d.alive) return; const ek = ELEM[u.c.el].k, m = ADV(ek, ELEM[d.c.el].k), crit2 = R() < .1 + (u.side === 0 ? perk('crit') * .06 : 0), surge = B.tw && B.tw.k === 'surge' ? 2 : 1;
    let v = raw * m * (o.pierce ? 1 : 60 / (60 + d.def)) * (.9 + R() * .2) * (crit2 ? 1.5 : 1); if (B.tw && B.tw.k === 'glass') v *= 1.6; v = Math.max(1, Math.round(v));
    d.hp = Math.max(0, d.hp - v); d.flash = .12; d.sp = Math.min(1, d.sp + .08 * surge); B.hs = Math.max(B.hs, o.big ? .09 : .04); K.shake(o.big ? 7 : crit2 ? 4 : 2);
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
    if (d.side === 0 && perk('heal')) for (const a of alive(0)) { const h = Math.round(a.max * .2 * perk('heal')); a.hp = Math.min(a.max, a.hp + h); B.pops.push({ s: '+' + h, x: a.x, y: a.y - 150 * a.s / 3, t: 0, c: '#5ae07a', sz: 22 }); }
  }
  function attack(u) {
    const d = pickTarget(u); if (!d) return; u.act = { t: 0, d: .42, tgt: d }; const ek = ELEM[u.c.el].k;
    later(.16, () => { hitFx('orb', u.x + (u.side ? -60 : 60), u.y - 70 * u.s / 3, { x1: d.x, y1: d.y - 70 * d.s / 3, d: .18, el: ek }); });
    later(.32, () => { hitFx('hit', d.x, d.y - 70 * d.s / 3, { el: ek, d: .35 }); damage(u, d, u.atk * .9); u.sp = Math.min(1, u.sp + .14 * (B.tw && B.tw.k === 'surge' ? 2 : 1)); });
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
      u.g += dt * (.42 + u.spd / 150) * (B.tw && B.tw.k === 'haste' ? 1.5 : 1) * (u.side === 0 ? 1 + perk('spd') * .08 : 1); if (u.g >= 1) { u.g = 0; attack(u); } }
    if (B.tw && B.tw.k === 'spring' && (B.spT += dt) >= 3) { B.spT = 0; for (const a of [...alive(0), ...alive(1)]) { const h = Math.round(a.max * .05); a.hp = Math.min(a.max, a.hp + h); B.pops.push({ s: '+' + h, x: a.x, y: a.y - 150 * a.s / 3, t: 0, c: '#5ae07a', sz: 16 }); } }
    if (!alive(1).length && !B.tm.length) endBattle(true); else if (!alive(0).length && !B.tm.length) endBattle(false);
  }
  function endBattle(win) {
    const f = B.f, o = { win, t: 0, coins: 0, shards: 0, xp: 0, ups: [], pot: null };
    if (win) {
      const first = !B.daily && f >= S.floor; o.coins = Math.round((60 + f * 15) * (first ? 1 : .5) * (B.tw && B.tw.k === 'gold' ? 2 : 1) * (1 + perk('coin') * .15)); o.xp = 25 + f * 6;
      if (B.daily) { o.coins = 400 + S.best * 20; o.shards = 3; S.daily = today(); o.egg = 1; }
      else if (f % 10 === 0 && first) { o.shards = 2 + f / 10; o.pot = f >= 100 ? [100, 2] : f >= 80 ? [25, 3] : f >= 50 ? [5, 5] : [2, 10]; }
      S.coins += o.coins; S.shards += o.shards; if (o.pot) givePot(o.pot[0], o.pot[1]);
      if (first) { S.floor = f + 1; S.best = Math.max(S.best, f); report();
        if (f % 5 === 0) o.perks = perkOffer(f);
        if (f % 5 === 0 || mulberry(f * 53 + 1)() < .25) o.chest = chestFor(f); }
      if (K.bot && o.perks) { S.perks = S.perks || {}; S.perks[o.perks[0]] = perk(o.perks[0]) + 1; o.perks = null; }
      K.chime(523, [0, 4, 7, 12, 16]);
    } else { o.xp = Math.round((25 + f * 6) * .4); K.sfx(110, .5, 'sawtooth', .07, -60); }
    // a loss still teaches something: XP either way
    for (const u of B.team) { const r = rec(u.c.id); if (!r) continue; r.xp += o.xp; while (r.lv < 50 && r.xp >= XPN(r.lv)) { r.xp -= XPN(r.lv); r.lv++; o.ups.push(u.c.name); } }
    B.over = o; save();
  }

  /* ---------- input ---------- */
  GAME.down = (x, y) => { K.audio && K.audio(); for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } } };
  GAME.esc = () => { if (BR.book) { BR.book = false; return true; } if (picker) { picker = null; return true; } if (detail) { detail = 0; return true; } if (mode !== 'town' && mode !== 'battle' && mode !== 'reveal') { go('town'); return true; } return false; };
  GAME.key = (c, d) => { if (!d) return; if (mode === 'hatch' && (c === 'Space' || c === 'Enter')) pull(); if (mode === 'battle' && B && /Digit[123]/.test(c)) { const u = B.team[+c.slice(5) - 1]; if (u) special(u); } };
  function go(m) { mode = m; detail = 0; picker = null; K.sfx(520, .05, 'square', .04); if (m === 'breed') BR = { a: BR.a, b: BR.b, lock: {}, wh: null, t: 0, phase: 'pick' }; }

  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    S = SV(); CACHE.clear(); mode = 'town'; msgs = []; REVQ = []; REV = null; B = null; AP = null; detail = 0; picker = null; HS = { reels: [mkReel(0), mkReel(1), mkReel(2)], spin: false, t: 0, res: null, near: false, msg: '', win: null, n: 1, bet: 1 }; MS = null; UP = [];
    S.crits = S.crits.filter(r => r && r.seed != null); S.team = S.team.map(id => rec(id) ? id : 0);
    if (!S.crits.length && !K.bot) mode = 'hatch';   // the first hatch is one tap away
    if (K.bot) { S = NEW(); S.coins = 1e6; S.free = 0; S.freeDay = today(); for (let i = 0; i < 3; i++) { const r = addCrit(900 + i, {}, LUCKP(40)); r.lv = 8; S.team[i] = r.id; } S.floor = 6; mode = 'hatch'; botStep = 0; }
    report();
  };
  let botStep = 0;
  GAME.update = dt => {
    t += dt; for (const m of msgs) m.t += dt; msgs = msgs.filter(m => m.t < 3.4);
    tickHatch(dt); tickMulti(dt); tickReveal(dt); tickBreed(dt); tickBattle(dt); if (AP) AP.t += dt;
  };
  // the attract demo: pulls the machine, shows off the hatch, then fights a floor
  GAME.bot = dt => {
    if ((botT -= dt) > 0) return; botT = .8;
    if (mode === 'hatch' && !HS.spin && !(HS.hatchIn > 0)) { const st = botStep++ % 6; if (st === 5) { startBattle(S.floor); B.auto = true; B.spd = 1; } else if (st === 3) { bet = 1; pull(null, 5); bet = 0; } else pull(); return; }
    if (mode === 'multi' && MS && MS.opened >= MS.ids.length && MS.t > MS.ids.length * .42 + 2.5) return multiDone('hatch');
    if (mode === 'reveal' && REV && REV.shown && REV.t - REV.st > 1.6) return revealDone('hatch');
    if (mode === 'battle' && B && B.over && B.over.t > 2) { B = null; mode = 'hatch'; }
  };
