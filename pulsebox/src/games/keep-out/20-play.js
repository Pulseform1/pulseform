/* ---------- the game around the simulation: cards, waves, perks, the campaign, rooms ---------- */
const KILLERS = ['spikes', 'swing', 'trapdoor', 'piano', 'flame', 'barrel', 'crusher', 'bees', 'cannon', 'zapper', 'glove'];
const GY = 500, STEP = 30;
let scr = 'menu', mode = 'solo', kind = 'camp', hand = [], sel = -1, spd = 1, acc = 0, shovel = false, perkPick = [], note = '', noteT = 0, hats = [], fxl = [], btns = [];
let roster = [], vs = {}, inbox = 0, sent = 0, paid = 0, waitMsg = '', poolU = 0, resIn = null, buildT = 0, readyUp = false, botT = 0, daySeed = 0, tip = null, qr = null, bgKey = '';
const sv = () => { const s = K.save; if (!s.ko) s.ko = { stars: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], endless: 0, day: '', dayBest: 0 }; return s.ko; };
const cleared = () => sv().stars.filter(x => x > 0).length;
const today = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const say = (s, t = 2.2) => { note = s; noteT = t; };
const hgt = x => { const c = Math.max(0, Math.min(COLS - 1, Math.floor(x))), f = x - c, a = S.h[c], b = S.h[Math.min(COLS - 1, c + 1)]; return f > .7 ? a + (b - a) * (f - .7) / .3 : a; };
const gy = x => GY - hgt(x) * STEP;
const online = () => mode !== 'solo' && MP.online();
function begin(ti, seed, o = {}) {
  newTower(ti, seed, o); kind = o.kind || 'camp'; poolU = o.u != null ? o.u : ti; qr = rng32(seed + 99);
  hand = []; sel = -1; spd = 1; acc = 0; shovel = false; hats = []; fxl = []; paid = 0; inbox = 0; sent = 0; resIn = null; K.score = 0; bgKey = '';
  deal();
}
function deal() {
  const pool = TRAPS.filter(t => t.u <= poolU), n = (S.wave === 0 ? 5 : 3) + (S.perks.card || 0), r = S.r;
  hand = []; for (let i = 0; i < n; i++) { const d = pool[Math.floor(r() * pool.length)]; hand.push({ k: d.k, b: d.b + (S.perks.builds || 0) }); }
  if (!hand.some(c => KILLERS.includes(c.k))) { const ks = pool.filter(d => KILLERS.includes(d.k)), d = ks[Math.floor(r() * ks.length)]; hand[0] = { k: d.k, b: d.b + (S.perks.builds || 0) }; }
  scr = 'build'; sel = 0; shovel = false; buildT = mode === 'vs' ? 50 : 0; readyUp = false; waitMsg = '';
}
// a placement that has been agreed (by you alone, or by the host of a co-op room)
function doPlace(ci, col, tick) {
  const c = hand[ci]; if (!c || c.b <= 0) return false;
  if (tick && S.running) { if (!canPlace(c.k, col)) return false; S.pend.push({ k: c.k, col, tick }); }
  else if (!placeTrap(c.k, col)) return false;
  c.b--; if (c.b <= 0 && sel === ci) { sel = hand.findIndex(q => q.b > 0); }
  const x = (col + .5) * CELL; K.burst(x, TRAP[c.k].s === 'f' ? gy(col + .5) : TOP + 30, ['#fff', GAME.accent2], 8, 180, { life: .35, size: 5 }); K.sfx(520, .07, 'square', .08, 200); bgKey = '';
  return true;
}
function askPlace(ci, col) {
  const c = hand[ci]; if (!c || c.b <= 0) return;
  if (!canPlace(c.k, col)) { say('No room there'); K.sfx(160, .1, 'sawtooth', .06); return; }
  if (mode === 'coop' && online()) { if (MP.isHost()) hostPlace(ci, col); else MP.to(MP.hostId, { t: 'rq', ci, col }); }
  else doPlace(ci, col, 0);
}
function hostPlace(ci, col) { const c = hand[ci]; if (!c || c.b <= 0 || !canPlace(c.k, col)) return; const tick = S.running ? S.tick + 8 : 0; MP.send({ t: 'pl', ci, col, tick }); doPlace(ci, col, tick); }
function doRemove(col, s) { const t = (s === 'f' ? S.floor : S.air)[col]; if (t) { removeTrap(t); K.sfx(220, .1, 'triangle', .08, -100); bgKey = ''; } }
function askRemove(col, s) {
  if (scr !== 'build') return;
  if (mode === 'coop' && online()) { if (MP.isHost()) { MP.send({ t: 'rm', col, s }); doRemove(col, s); } else MP.to(MP.hostId, { t: 'rr', col, s }); } else doRemove(col, s);
}
function go() {
  if (scr !== 'build') return;
  startWave(); for (let i = 0; i < inbox; i++) S.queue.push({ at: S.queue.length ? S.queue[S.queue.length - 1].at + .5 : 2, k: 'runner' }); inbox = 0;
  scr = 'run'; acc = 0; hand = hand.filter(c => c.b > 0 && c.q); resIn = null; shovel = false; K.sfx(330, .2, 'sawtooth', .1, 300); say(S.wave % 4 === 0 ? 'A CHAMPION is coming!' : 'Here they come!');
}
function askGo() {
  if (mode === 'coop' && online()) { if (MP.isHost()) { MP.send({ t: 'go' }); go(); } else MP.to(MP.hostId, { t: 'rg' }); }
  else if (mode === 'vs' && online()) { readyUp = true; MP.send({ t: 'rdy' }); vs.rdy[MP.id] = 1; checkReady(); }
  else go();
}
function checkReady() { if (mode === 'vs' && MP.isHost() && scr === 'build' && alive().every(p => vs.rdy[p.id])) { MP.send({ t: 'go' }); go(); } }
const alive = () => roster.filter(p => !vs.out[p.id]);
function waveDone() {
  const c = S.coins - paid; paid = S.coins; if (c > 0 && !K.bot) K.coin(Math.round(c * (1 + .5 * (S.perks.coin || 0)) / 2 + 1));
  K.score = S.stopped;
  if (mode === 'coop' && online()) { if (MP.isHost()) MP.send({ t: 'res', hp: S.hp, w: S.wave }); else if (resIn && resIn.w === S.wave) S.hp = resIn.hp; }
  if (mode === 'vs' && online()) { vs.hp[MP.id] = S.hp; vs.w[MP.id] = S.wave; if (S.hp <= 0) vs.out[MP.id] = 1; MP.send({ t: 'dn', hp: S.hp, w: S.wave }); }
  if (S.hp <= 0) return lose();
  if (!S.endless && S.wave >= WAVES) return win();
  if (S.wgot === 0) { say('Not one got through!'); K.chime(523, [0, 4, 7, 12]); } else K.chime(392, [0, 3, 7]);
  const r = rng32(S.seed + S.wave * 131 + (mode === 'vs' ? MP.id | 0 : 0)), a = PERKS.slice(); perkPick = [];
  while (perkPick.length < 3) perkPick.push(a.splice(Math.floor(r() * a.length), 1)[0]);
  scr = 'perk'; botT = 1.2;
}
function doPerk(k) {
  S.perks[k] = (S.perks[k] || 0) + 1; if (k === 'hp') { S.hp += 3; S.maxHp += 3; } K.sfx(660, .12, 'triangle', .1, 300);
  if (mode === 'vs' && online()) { vs.hp[MP.id] = S.hp; scr = 'wait'; waitMsg = 'Waiting for the other villains...'; vs.pk[MP.id] = S.wave; hostNext(); MP.send({ t: 'pkd', w: S.wave, hp: S.hp }); }
  else deal();
}
function askPerk(k) {
  if (mode === 'coop' && online()) { if (MP.isHost()) { MP.send({ t: 'pk', k }); doPerk(k); } else say('The host picks the perk'); }
  else doPerk(k);
}
function hostNext() {
  if (mode !== 'vs' || !MP.isHost()) return;
  const al = alive(); if (!al.length) return;
  const w = Math.max(...al.map(p => vs.w[p.id] || 0));
  if (al.length <= 1 && roster.length > 1) { MP.send({ t: 'end' }); return vsEnd(); }
  if (al.every(p => (vs.pk[p.id] || 0) >= w) && w > (vs.dealt || 0)) { vs.dealt = w; MP.send({ t: 'nw', w }); if (scr === 'wait' && !vs.out[MP.id]) { vs.rdy = {}; deal(); } }
}
function vsEnd() {
  const rank = roster.slice().sort((a, b) => ((vs.w[b.id] || 0) - (vs.w[a.id] || 0)) || ((vs.hp[b.id] || 0) - (vs.hp[a.id] || 0)));
  const me = rank[0] && rank[0].id === MP.id; if (me) K.coin(15);
  scr = 'end'; K.over({ title: me ? 'You kept them out!' : `${rank[0] ? rank[0].name : 'Nobody'} wins`, text: rank.map((p, i) => `${i + 1}. ${p.name}: wave ${vs.w[p.id] || 0}, door ${Math.max(0, vs.hp[p.id] || 0)}`).join(' · '), delay: 600 });
}
function win() {
  const st = S.hp >= S.maxHp * .8 ? 3 : S.hp >= S.maxHp * .4 ? 2 : 1, s = sv(); let text = '';
  if (mode === 'vs' && online()) { scr = 'wait'; waitMsg = 'You held all 8 waves! Waiting for the others...'; vs.pk[MP.id] = 99; MP.send({ t: 'pkd', w: 99, hp: S.hp }); if (MP.isHost()) vsFinish(); return; }
  if (kind === 'camp' && mode === 'solo') { const first = !s.stars[S.ti]; s.stars[S.ti] = Math.max(s.stars[S.ti], st); const nt = TRAPS.filter(t => t.u === S.ti + 1).map(t => t.n); text = first && nt.length ? `New traps: ${nt.join(', ')}` : `${'★'.repeat(st)}${'☆'.repeat(3 - st)}  Door health left: ${S.hp}`; }
  else if (kind === 'daily') { const sc = S.hp * 100 + S.stopped; if (s.day !== String(today()) || sc > s.dayBest) { s.day = String(today()); s.dayBest = sc; } text = `Daily score ${sc}. Best today ${s.dayBest}`; }
  else text = `Door health left: ${S.hp}`;
  if (!K.bot) K.coin(10 + st * 5); K.persist(); K.chime(523, [0, 4, 7, 12, 16]); K.flash('#fff', .4);
  scr = 'end'; K.over({ title: `${S.T.n} is safe!`, text, delay: 900 });
}
function vsFinish() { if (alive().every(p => (vs.pk[p.id] || 0) >= 99 || vs.out[p.id])) { MP.send({ t: 'end' }); vsEnd(); } }
function lose() {
  const s = sv(); K.shake(14); K.noise(.5, .2, 200);
  if (mode === 'vs' && online()) { scr = 'wait'; waitMsg = 'They got in! Watching the others...'; if (MP.isHost()) { hostNext(); vsFinish(); } return; }
  if (S.endless) { s.endless = Math.max(s.endless, S.wave - 1); K.persist(); }
  scr = 'end'; K.over({ title: 'They got in!', text: S.endless ? `You held for ${S.wave - 1} waves. Best ${s.endless}` : `Wave ${S.wave} of ${WAVES} at ${S.T.n}. The door bell is ringing...`, delay: 900 });
}
/* ---------- rooms ---------- */
function mpSetup(m) {
  mode = m;
  Object.assign(MP.opts, { max: 4, min: 1, bots: 0, solo: false, sub: m === 'coop' ? 'CO-OP: one tower, everyone builds' : 'VERSUS: a tower each. Fast stops send extra heroes to your rivals',
    config: () => ({ seed: 1 + Math.floor(Math.random() * 1e9), ti: Math.floor(Math.random() * Math.min(10, cleared() + 3)), m: mode, u: Math.max(3, cleared()) }),
    onClose: () => { mode = 'solo'; scr = 'menu'; },
    onStart: (cfg, ros) => { roster = ros; mode = cfg.m; vs = { hp: {}, w: {}, out: {}, rdy: {}, pk: {}, dealt: 0 }; ros.forEach(p => { vs.hp[p.id] = 10; }); begin(cfg.ti, cfg.seed, { kind: 'room', u: cfg.u }); say(mode === 'coop' ? 'Build together!' : 'Out-trap your rivals!', 3); },
    onMsg: onMsg,
    onLeave: id => { if (scr === 'menu' || scr === 'end') return; if (id === -1 || !MP.online()) { scr = 'end'; K.over({ title: 'Room closed', text: 'The connection to the room was lost.' }); return; } vs.out[id] = 1; const p = roster.find(q => q.id === id); if (p) say(`${p.name} left`); if (MP.isHost()) { checkReady(); hostNext(); vsFinish(); } },
    onHost: () => { if (scr !== 'menu' && scr !== 'end') { say('You are the host now'); checkReady(); hostNext(); } } });
  MP.show();
}
function onMsg(m) {
  if (!S) return;
  switch (m.t) {
    case 'rq': if (MP.isHost() && mode === 'coop') hostPlace(m.ci, m.col); break;
    case 'pl': doPlace(m.ci, m.col, m.tick); break;
    case 'rr': if (MP.isHost() && scr === 'build') { MP.send({ t: 'rm', col: m.col, s: m.s }); doRemove(m.col, m.s); } break;
    case 'rm': doRemove(m.col, m.s); break;
    case 'rg': if (MP.isHost() && mode === 'coop' && scr === 'build') { MP.send({ t: 'go' }); go(); } break;
    case 'go': go(); break;
    case 'res': resIn = m; if (scr !== 'run' && m.w === S.wave) { S.hp = m.hp; if (S.hp <= 0 && scr !== 'end') lose(); } break;
    case 'pk': if (scr === 'perk') doPerk(m.k); else setTimeout(() => { if (scr === 'perk') doPerk(m.k); }, 1500); break;
    case 'rdy': vs.rdy[m.from] = 1; checkReady(); break;
    case 'snd': if (!vs.out[MP.id]) { if (scr === 'run' && S.running) S.queue.unshift({ at: 0, k: 'runner' }); else inbox++; const p = roster.find(q => q.id === m.from); say(`${p ? p.name : 'A rival'} sent you a sprinter!`, 1.4); } break;
    case 'dn': vs.hp[m.from] = m.hp; vs.w[m.from] = m.w; if (m.hp <= 0) vs.out[m.from] = 1; if (MP.isHost()) { hostNext(); vsFinish(); } break;
    case 'pkd': vs.pk[m.from] = m.w; vs.hp[m.from] = m.hp; if (MP.isHost()) { hostNext(); vsFinish(); } break;
    case 'nw': if (scr === 'wait' && !vs.out[MP.id]) { vs.rdy = {}; deal(); } break;
    case 'end': if (scr !== 'end') vsEnd(); break;
  }
}
/* ---------- each frame ---------- */
function events() {
  for (const e of S.ev) {
    const x = e.x * CELL, y = gy(e.x) - 20;
    switch (e.e) {
      case 'pop': K.burst(x, y - (e.y || 0) * CELL, ['#ffd23f', '#fff', HEROES[e.k].c], e.boss ? 26 : 10, 260, { life: .5, size: 6 }); hats.push({ x, y: y - 20, c: HEROES[e.k].c, t: 0, s: e.boss ? 1.7 : 1 }); K.sfx(700, .08, 'triangle', .07, 500);
        if (e.boss) { K.shake(8); K.pop(x, y - 60, 'CHAMPION DOWN!', '#ffd23f', 30); }
        if (mode === 'vs' && online() && ++sent % 4 === 0) MP.send({ t: 'snd' }); break;
      case 'fall': K.pop(x, y, 'Aaah!', '#fff', 20); K.sfx(500, .3, 'sine', .08, -400); hats.push({ x, y: y - 20, c: HEROES[e.k].c, t: 0, s: 1 }); if (mode === 'vs' && online() && ++sent % 4 === 0) MP.send({ t: 'snd' }); break;
      case 'knock': K.shake(6 + e.d * 2); K.flash('#ff8a3a', .25); K.pop(DOOR * CELL, gy(DOOR) - 90, 'KNOCK KNOCK!', '#ff8a3a', 26); K.sfx(140, .18, 'square', .14); K.sfx(140, .18, 'square', .14, 0, .2); break;
      case 'clang': K.sfx(1400, .06, 'square', .05); K.burst(x, y, ['#cfe8ff'], 4, 160, { life: .25, size: 4 }); break;
      case 'boing': K.sfx(300, .18, 'sine', .1, 500); break;
      case 'punch': case 'bonk': K.sfx(180, .1, 'square', .1, -80); K.burst(x, y, ['#fff'], 5, 200, { life: .25, size: 5 }); break;
      case 'piano': K.noise(.3, .2, 300); K.sfx(262, .4, 'triangle', .1); K.sfx(311, .4, 'triangle', .1); K.shake(7); break;
      case 'slam': if (e.n) { K.shake(4); K.noise(.12, .14, 400); } break;
      case 'shot': K.noise(.1, .12, 900); fxl.push({ k: 'shot', x0: x, x1: e.to * CELL, y: y, t: .15 }); break;
      case 'zap': K.sfx(900, .1, 'sawtooth', .06, -600); fxl.push({ k: 'zap', x0: x, x1: e.to * CELL, y: y, t: .2 }); break;
      case 'port': K.sfx(800, .25, 'sine', .08, -500); K.burst(x, y, ['#c77dff', '#fff'], 10, 200, { life: .4, size: 5 }); break;
      case 'slip': K.sfx(600, .15, 'sine', .08, 400); break;
      case 'bpop': K.sfx(1000, .05, 'square', .08); K.burst(x, y - 50, ['#ff9ac8'], 6, 200, { life: .3, size: 5 }); break;
      case 'gust': say('A gust at their backs!', 1.4); K.noise(.8, .08, 1500); break;
      case 'fury': say('The heroes are FED UP: nothing slows them now!', 3); K.flash('#ff8a3a', .3); break;
      case 'coin': if (!K.bot) K.pop(x, y - 30, '+1', '#ffd23f', 20); break;
      case 'yell': K.pop(x, y - 40, K.pick(['Hey!', 'You there!', 'Open up!', 'Rude!']), '#fff', 18); break;
      case 'board': K.pop(x, y - 30, 'Boarded up!', '#ffd23f', 18); K.sfx(200, .1, 'square', .08); break;
      case 'off': K.pop(x, y - 30, 'Switched off!', '#c77dff', 18); break;
      case 'crumble': K.noise(.3, .15, 300); K.burst(x, y, ['#c87a5a', '#8a4a3a'], 12, 220, { life: .5, size: 7, gravity: 500 }); break;
      case 'freeze': K.sfx(1500, .2, 'sine', .05, 500); break;
      case 'tornado': K.noise(.5, .1, 700); break;
    }
  }
  S.ev.length = 0;
}
function tick(dt) {
  if (noteT > 0) noteT -= dt;
  for (const h of hats) { h.t += dt; h.y -= 70 * dt; h.x += Math.sin(h.t * 5) * 30 * dt; } hats = hats.filter(h => h.t < 1.6);
  for (const f of fxl) f.t -= dt; fxl = fxl.filter(f => f.t > 0);
  if (scr === 'build' && mode === 'vs' && online() && !readyUp) { buildT -= dt; if (buildT <= 0) askGo(); }
  if (scr === 'run') {
    acc += Math.min(dt, .1) * spd; let done = false, n = 0;
    while (acc >= DT && !done && n++ < 12) {
      acc -= DT; done = step();
      const every = Math.round((S.perks.quick ? 4.5 : 9) / DT);
      if (S.tick % every === 0 && !done) { const pool = TRAPS.filter(t => t.u <= poolU), d = pool[Math.floor(qr() * pool.length)]; if (hand.length < 3) { hand.push({ k: d.k, b: 1, q: 1 }); if (sel < 0 || !hand[sel]) sel = hand.length - 1; if (!K.bot) K.sfx(880, .08, 'triangle', .06); } }
    }
    events(); K.score = S.stopped; if (done) waveDone();
  }
  if (K.bot) botPlay(dt);
}
// the attract mode builds and plays by itself
function botPlay(dt) {
  botT -= dt; if (botT > 0) return; botT = .22;
  if (scr === 'build') { const i = hand.findIndex(c => c.b > 0); if (i < 0) return go(); for (let n = 0; n < 12; n++) { const col = 3 + Math.floor(Math.random() * 24); if (canPlace(hand[i].k, col)) { doPlace(i, col, 0); return; } } hand[i].b = 0; }
  else if (scr === 'run') { const i = hand.findIndex(c => c.b > 0); if (i >= 0) { const col = 3 + Math.floor(Math.random() * 24); if (canPlace(hand[i].k, col)) doPlace(i, col, 0); } }
  else if (scr === 'perk') doPerk(perkPick[0].k);
}
Object.assign(GAME, {
  reset() {
    mode = 'solo'; S = null; note = ''; noteT = 0;
    if (K.bot) { begin(Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 1e6), { u: 9, kind: 'demo' }); spd = 2; return; }
    scr = 'menu';
    try { if (/^[A-Za-z0-9]{4}$/.test(new URLSearchParams(location.search).get('room') || '')) mpSetup('coop'); } catch (e) {}
  },
  update(dt) { if (S || scr === 'menu') tick(dt); },
  down(x, y) {
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } }
    if (!S || (scr !== 'build' && scr !== 'run') || y < 70 || y > 560) return;
    const col = Math.floor(x / CELL);
    if (shovel && scr === 'build') { const s = y < GY - 150 ? 'a' : 'f'; if ((s === 'f' ? S.floor : S.air)[col]) askRemove(col, s); else if ((s === 'f' ? S.air : S.floor)[col]) askRemove(col, s === 'f' ? 'a' : 'f'); return; }
    if (sel >= 0 && hand[sel] && hand[sel].b > 0) { const w = WIDE[hand[sel].k] || 1; askPlace(sel, Math.max(2, Math.min(DOOR - 1 - w, col - (w > 1 ? 1 : 0)))); }
    else say('Pick a card first');
  },
  move(x, y) { tip = { x, y }; },
  key(code, d) {
    if (!d || !S) return;
    if (code === 'Space' || code === 'Enter') { if (scr === 'build') askGo(); else if (scr === 'run') spd = spd === 1 ? 2 : spd === 2 ? 3 : 1; }
    const n = code.startsWith('Digit') ? +code.slice(5) - 1 : -1; if (n >= 0 && hand[n] && hand[n].b > 0) { sel = n; shovel = false; }
  },
  esc() { if (mode === 'solo' && (scr === 'build' || scr === 'perk') && S && S.wave === 0) { scr = 'menu'; S = null; return true; } return false; },
  bot() {},
  test: { begin, go, state: () => ({ scr, hand, hp: S && S.hp, wave: S && S.wave, heroes: S && S.heroes.length, traps: S && S.traps.length, mode }), place: askPlace, perk: askPerk, set: o => { if (o.spd) spd = o.spd; if (o.scr) scr = o.scr; }, S: () => S },
});
