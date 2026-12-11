/* ---------- the game around the simulation: cards, the boot, waves, the campaign, rooms ---------- */
const KILLERS = ['pit', 'spikes', 'ball', 'saw', 'bomb', 'crusher', 'flame', 'cannon', 'firebar', 'chomper', 'tesla', 'boulder', 'cloud', 'mace', 'arrows', 'snapper', 'ballista'];
const TP = 48;   // one tile on the 1280 x 720 screen
let scr = 'menu', mode = 'solo', kind = 'camp', inv = [], sel = -1, tool = 'place', spd = 1, acc = 0, offers = [], picks = 0, shopT = 0, panT = 0, note = '', noteT = 0, btns = [];
let bits = [], shouts = [], bolts = [], bootFx = null, combo = 0, comboT = 0, comboBest = 0, freeze = 0, drag = false, lastCell = '', tip = null;
/* the camera: the road can be longer than the screen. cam is the left edge of the view, in tiles. While they run it
   follows the hero closest to the door, unless you scrolled in the last few seconds */
// camFollow: while they run the camera follows the lead hero, until you look somewhere else yourself (FOLLOW turns it back on)
let cam = 0, camT = 0, camHold = 0, camFollow = true;
const VIEW = 428 / 16, camMax = () => Math.max(0, S.cols - VIEW), camPx = () => Math.round(Math.max(0, Math.min(camMax(), cam)) * 16);
const wx = x => (x + camPx() * 3) / TP;
/* the wizard on top of his tower: a mood, and now and then something to say. Both fade back after a moment.
   slow is the slow-motion after a champion falls, banner the big wave sign. All of this is only for show */
let wiz = { m: 'calm', t: 0, s: '', st: 0 }, slow = 0, banner = null;
/* take-downs: knocked-out heroes spin away with stars round their heads, a ring bursts where they were hit, and a
   coin flies up to the gold counter, which bumps when it lands */
let kos = [], rings = [], flyC = [], goldBump = 0, lastKill = null;
/* lite: on a slow computer (an old Chromebook) frames that keep running long switch to fewer pixels and fewer bits flying
   about, so the game itself stays smooth. Remembered for the next visit */
let lite = false, slowT = 0; try { lite = localStorage.getItem('ko-lite') === '1'; } catch (e) { }
if (lite) GAME.maxDpr = 1;
const BITS = () => lite ? 140 : 420;
function liteCheck(dt) { if (lite || K.bot) return; if (dt > .031) slowT += dt; else slowT = Math.max(0, slowT - dt * .5); if (slowT > 2.5) { lite = true; GAME.maxDpr = 1; dispatchEvent(new Event('resize')); try { localStorage.setItem('ko-lite', '1'); } catch (e) { } say('SMOOTH MODE ON: THIS COMPUTER WAS STRUGGLING', 2); } }
function wizMood(m, t = 1) { wiz.m = m; wiz.t = t; }
function wizSay(a, m, t = 2.4) { if (K.bot) return; wiz.s = Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a; wiz.st = t; if (m) wizMood(m, t); }
const WIZ = {
  go: ['Come and get it!', 'Wipe your feet. Oh wait, you can\'t get in!', 'Another lovely day for traps.', 'Knock if you dare!', 'Run, little heroes, run!'],
  champ: ['HA! So much for your champion!', 'Was that your best one?', 'Crown and all. Splendid!'],
  knock: ['GET OFF MY DOORSTEP!', 'Stop knocking!', 'Who let you this far?!', 'My door! My lovely door!'],
  combo: ['Ha ha ha!', 'Beautiful!', 'Keep them coming!', 'Music to my ears!'],
  shop: ['Spend it wisely. Or don\'t.', 'Fresh traps! Get your fresh traps!', 'Gold well spent is heroes well stopped.'],
  clean: ['Not one got in. Lovely.', 'Is that all of them?'],
  hurt: ['That door cost me a fortune...', 'Fix the door! More traps!'],
  learnt: ['They are learning?!', 'Stop copying each other!', 'Who taught them THAT?'],
};
function wizNow() {
  if (scr === 'won') return 'dance'; if (wiz.t > 0) return wiz.m;
  if (scr === 'run' && S.heroes.some(h => h.x > S.cols - 9)) return 'gasp';
  return 'calm';
}
function scroll(d) { cam = Math.max(0, Math.min(camMax(), cam + d)); camHold = 3; camFollow = false; }
let roster = [], vs = {}, inbox = 0, sent = 0, paid = 0, waitMsg = '', poolU = 0, buildT = 0, readyUp = false, botT = 0, sfxN = {};
const sv = () => { const s = K.save; if (!s.ko) s.ko = { stars: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], endless: 0, day: '', dayBest: 0 }; return s.ko; };
const cleared = () => sv().stars.filter(x => x > 0).length;
const today = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const say = (s, t = 2.2) => { note = s; noteT = t; };
const online = () => mode !== 'solo' && MP.online();
const coop = () => (mode === 'coop' || mode === 'party') && online();
let party = null, pup = {}, held = {}, pad = { x: 0, jump: 0, dash: 0 }, phT = 0;
const isVil = () => !party || party.vil === MP.id, PKIND = ['runner', 'jumper', 'climber', 'thief', 'healer'];
// a sound, but not the same one twenty times in one frame
const snd = (id, f, d, type, v, slide) => { if ((sfxN[id] || 0) >= 2) return; sfxN[id] = (sfxN[id] || 0) + 1; K.sfx(f, d, type, v, slide); };
function begin(ti, seed, o = {}) {
  kos = []; rings = []; flyC = [];
  lastRun = { ti, seed, o }; lost = null;
  newTower(ti, seed, o); if (o.kind === 'party') S.nogrow = true; kind = o.kind || 'camp'; poolU = o.u != null ? o.u : ti;
  cam = camMax(); camHold = 0; inv = []; sel = -1; tool = 'place'; spd = 1; acc = 0; bits = []; shouts = []; bolts = []; bootFx = null; combo = 0; comboBest = 0; paid = 0; inbox = 0; sent = 0; K.score = 0;
  draft();
}
// THE SHOP between waves: five cards, each a trap (with how many you can build) or a perk, and a price in gold.
// Buy as many as you can afford; one card is free; REROLL deals five new ones for a little gold (dearer each time).
// Cards come from the shared random numbers, so in a room everyone's shop is the same.
function deal() {
  const pool = TRAPS.filter(t => t.u <= poolU), r = S.r, bulk = 1 + .3 * (S.perks.bulk || 0), first = S.wave === 0, out = [];
  while (out.length < 5) { const d = pool[Math.floor(r() * pool.length)]; if (out.some(o => o.k === d.k) && pool.length > out.length) continue; out.push({ k: d.k, b: Math.round(d.b * bulk), price: PRICE[d.k] }); }
  if (!out.some(c => KILLERS.includes(c.k))) { const ks = pool.filter(d => KILLERS.includes(d.k)), d = ks[Math.floor(r() * ks.length)]; out[0] = { k: d.k, b: Math.round(d.b * bulk), price: PRICE[d.k] }; }
  if (!first && r() < .45) { const p = PERKS[Math.floor(r() * PERKS.length)]; out[4] = { perk: p.k, price: PERK_PRICE + 6 * (S.perks[p.k] || 0) }; }
  // one card is free: on the first shop always a killer, after that a random trap
  const fi = first ? out.findIndex(c => KILLERS.includes(c.k)) : Math.floor(r() * 4); if (fi >= 0 && !out[fi].perk) { out[fi].free = true; out[fi].price = 0; }
  return out;
}
function draft() {
  if (S.wave > 0) { const k = nextRoad(); if (k) { cam += k; say(`THE ROAD GREW ${k} TILES!`, 2.4); panT = 2.2; } }
  offers = deal(); S.rr = REROLL0; picks = 0; wizSay(S.wave && S.wgot === 0 ? WIZ.clean : S.wave && S.wgot > 2 ? WIZ.hurt : WIZ.shop, S.wgot > 2 ? 'scowl' : 'grin', 2.6); scr = 'draft'; readyUp = false; waitMsg = ''; botT = .8; shopT = 0;
}
function doBuy(i) {
  const o = offers[i]; if (!o || o.sold || scr !== 'draft') return false;
  if (gold() < o.price) { say('NOT ENOUGH GOLD'); K.sfx(160, .12, 'sawtooth', .06); return false; }
  S.spent += o.price; o.sold = true; K.sfx(660, .1, 'square', .08, 300); K.sfx(990, .08, 'square', .05, 0, .06); wizMood('grin', 1.2);
  if (o.perk) { S.perks[o.perk] = (S.perks[o.perk] || 0) + 1; if (o.perk === 'door') { S.hp += 3; S.maxHp += 3; } }
  else { const it = inv.find(q => q.k === o.k); if (it) it.n += o.b; else inv.push({ k: o.k, n: o.b }); if (sel < 0) sel = 0; }
  return true;
}
// raise every copy of a trap kind one level
function doUp(i) {
  const o = offers[i]; if (!o || o.perk || scr !== 'draft' || !canUp(o.k) || !owns(o.k)) return false; const p = upPrice(o.k);
  if (gold() < p) { say('NOT ENOUGH GOLD'); K.sfx(160, .12, 'sawtooth', .06); return false; }
  S.spent += p; S.lv[o.k] = lvOf(o.k) + 1; o.sold = true; o.upd = true; K.chime(660, [0, 4, 7, 12]); wizSay(`${TRAP[o.k].n} level ${lvOf(o.k) + 1}!`, 'laugh', 1.8); say(`${TRAP[o.k].n.toUpperCase()} UPGRADED TO LEVEL ${lvOf(o.k) + 1}`, 1.6); return true;
}
const owns = k => S.traps.some(t => t.k === k) || inv.some(q => q.k === k && q.n > 0) || (k === 'snapper' && Object.values(S.pit).some(p => p.snap)) || (k === 'pit' && Object.values(S.pit).some(p => !p.nat && !p.snap));
function doReroll() { if (scr !== 'draft') return; if (gold() < S.rr) { say('NOT ENOUGH GOLD'); return; } S.spent += S.rr; S.rr += 4; offers = deal(); shopT = 0; K.sfx(440, .08, 'triangle', .07, 300); }
function shopDone() {
  if (scr !== 'draft') return;
  if (mode === 'vs' && online() && S.wave > 0) { vs.hp[MP.id] = S.hp; vs.pk[MP.id] = S.wave; scr = 'wait'; waitMsg = 'Waiting for the other villains...'; MP.send({ t: 'pkd', w: S.wave, hp: S.hp }); hostNext(); } else toBuild();
}
const shopAsk = m => { if (coop()) ask(m); else applyDo(Object.assign({ tick: 0 }, m)); };
function toBuild() { inv = inv.filter(q => q.n > 0); scr = 'build'; tool = 'place'; sel = inv.findIndex(q => q.n > 0); buildT = mode === 'vs' ? 45 : mode === 'party' ? 35 : 0; readyUp = false; vs.rdy = {}; }
/* everything that changes the tower goes through here, so that in a room the host can put it in order for everyone */
function ask(m) {
  if (coop()) { if (MP.isHost()) hostDo(m); else MP.to(MP.hostId, Object.assign({ t: 'rq' }, m)); }
  else { m.tick = S.tick + 1; applyDo(m); }
}
function hostDo(m) {
  if (m.a === 'place') { const it = inv.find(q => q.k === m.k); if (S.running || scr !== 'build' || !it || it.n <= 0 || (!spot(m.k, m.c, m.r).ok && !mergeAt(m.k, m.c, m.r))) return; }
  if (m.a === 'stomp' && (!S.running || S.boot > 0)) return;
  if ((m.a === 'rm' || m.a === 'go') && scr !== 'build') return; if ((m.a === 'buy' || m.a === 'up' || m.a === 'reroll' || m.a === 'shopdone') && scr !== 'draft') return;
  const o = { t: 'do', a: m.a, k: m.k, c: m.c, r: m.r, x: m.x, i: m.i, tick: S.tick + 6 }; MP.send(o); applyDo(o);
}
function applyDo(m) {
  if (m.a === 'place') {
    const it = inv.find(q => q.k === m.k); if (!it || it.n <= 0) return; const mt = mergeAt(m.k, m.c, m.r); if (mt && !S.running) { mergeTrap(mt); it.n--; if (it.n <= 0 && inv[sel] === it) sel = inv.findIndex(q => q.n > 0); return; } const s = spot(m.k, m.c, m.r); if (!s.ok) return;
    if (S.running) return; if (!placeTrap(m.k, m.c, m.r)) return;
    it.n--; if (it.n <= 0 && inv[sel] === it) { const j = inv.findIndex(q => q.n > 0); sel = j; if (j < 0 && scr === 'run') tool = 'boot'; }
    puff(s.c + .5, s.r + .5, ['#fff', '#ffd23f'], 6, 4); snd('pl', TRAP[m.k].p === 'block' ? 180 : 520, .06, 'square', .07, 120);
  } else if (m.a === 'stomp') { if (S.running) S.pend.push({ a: 'stomp', x: m.x, tick: m.tick }); }
  else if (m.a === 'rm') { if (removeAt(m.c, m.r)) { puff(m.c + .5, m.r + .5, ['#aaa'], 6, 4); K.sfx(200, .1, 'triangle', .08, -100); } }
  else if (m.a === 'buy') doBuy(m.i);
  else if (m.a === 'reroll') doReroll();
  else if (m.a === 'up') doUp(m.i);
  else if (m.a === 'shopdone') shopDone();
  else if (m.a === 'go') go();
}
function tapCell(c, r, x) {
  if (!S || (scr !== 'build' && scr !== 'run')) return;
  if (tool === 'remove' && scr === 'build') return ask({ a: 'rm', c, r });
  if (tool === 'boot' || scr === 'run') { if (scr !== 'run') return say('The boot is for when they are running'); if (S.boot > 0) { snd('no', 140, .08, 'sawtooth', .05); return; } return ask({ a: 'stomp', x: +x.toFixed(2) }); }
  const it = inv[sel]; if (!it || it.n <= 0) return say('Pick a trap first');
  if (mergeAt(it.k, c, r)) return ask({ a: 'place', k: it.k, c, r });   // the same kind on top: merge
  const s = spot(it.k, c, r); if (!s.ok) { if (!drag) { say('It will not fit there'); snd('no', 140, .08, 'sawtooth', .05); } return; }
  ask({ a: 'place', k: it.k, c: s.c, r: s.ceil ? s.r : r });
}
function go() {
  if (scr !== 'build') return;
  startWave(); for (let i = 0; i < inbox; i++) S.queue.push({ at: (S.queue.length ? S.queue[S.queue.length - 1].at : 1) + .3, k: 'runner' }); inbox = 0;
  if (party) { party.lives = 3; party.my = null; party.resp = isVil() ? 0 : .3; pup = {}; }
  const fresh = S.lessons.filter(k => !(S.knew || []).includes(k)); S.knew = S.lessons.slice();
  scr = 'run'; acc = 0; tool = 'boot'; camFollow = true; combo = 0; hornAndBanner(); wizSay(WIZ.go, 'laugh', 2); K.sfx(330, .2, 'sawtooth', .1, 300); say(fresh.length ? `THEY LEARNED TO ${LESSON[fresh[0]].toUpperCase()}!` : S.wave % 4 === 0 ? 'A CHAMPION IS COMING!' : `WAVE ${S.wave}: ${S.wn} HEROES!`, fresh.length ? 3.2 : 2.2); if (fresh.length) K.sfx(220, .35, 'sawtooth', .07, -80);
}
// the wave sign drops in with a horn: which wave, how many are coming, and whether a champion leads them
function hornAndBanner() {
  if (K.bot) return; const boss = S.wave % 4 === 0 && S.wave > 0;
  banner = { t: 0, s: S.endless ? `ENDLESS WAVE ${S.wave}` : `WAVE ${S.wave} OF ${WAVES}`, sub: `${S.wn || S.queue.length} heroes are coming${boss ? ', led by a CHAMPION' : ''}`, boss };
  K.sfx(196, .45, 'sawtooth', .09, 0); K.sfx(247, .45, 'sawtooth', .07, 0, .05); K.sfx(294, .7, 'sawtooth', .08, 0, .42);
}
function askGo() {
  if (mode === 'vs' && online()) { readyUp = true; MP.send({ t: 'rdy' }); vs.rdy[MP.id] = 1; checkReady(); }
  else ask({ a: 'go' });
}
function checkReady() { if (mode === 'vs' && MP.isHost() && scr === 'build' && alive().every(p => vs.rdy[p.id])) { MP.send({ t: 'go' }); go(); } }
const alive = () => roster.filter(p => !vs.out[p.id]);
function packWorld() { return { coins: S.coins, bonus: S.bonus, spent: S.spent, cols: S.cols, g: S.g.map(b => b ? b.t[0] : '.').join(''), pit: Object.keys(S.pit).map(c => S.pit[c].nat ? 'n' + c : S.pit[c].snap ? 's' + c : c), tr: S.traps.map(t => [t.k, t.c, t.r, t.ceil ? 1 : 0, t.mlv || 0]), inv, perks: S.perks, lv: S.lv, maxHp: S.maxHp }; }
function applyWorld(w) {
  if (w.coins != null) { S.coins = w.coins; S.bonus = w.bonus; S.spent = w.spent; }
  const T = { b: 'brick', s: 'stone', p: 'pivot', d: 'dirt' }; S.g = w.g.split('').map(ch => T[ch] ? { t: T[ch], hp: BLOCKHP[T[ch]] } : null); const was = S.cols; S.cols = w.cols; S.c1 = S.cols - 5; S.door = S.cols - 2.7; cam += S.cols - was; S.pit = {}; w.pit.forEach(c => { const p0 = String(c)[0], n = p0 === 'n', sn = p0 === 's'; S.pit[n || sn ? +String(c).slice(1) : +c] = { fill: 0, plank: false, nat: n, snap: sn, cd: 0 }; });
  S.traps = []; S.occ = {}; w.tr.forEach(([k, c, r, ceil, ml]) => { const t = { id: S.nid++, k, c, r, ceil: !!ceil, mlv: ml || 0 }; fresh(t); S.traps.push(t); S.occ[c * ROWS + r] = t; }); inv = w.inv; S.perks = w.perks; S.lv = w.lv || {}; S.maxHp = w.maxHp; if (!inv[sel]) sel = inv.findIndex(q => q.n > 0);
}
function waveDone() {
  { const clean = S.wgot === 0, b = 8 + 2 * S.wave + (clean ? 10 : 0); S.bonus += b; S.lastBonus = { b, clean }; }
  const c = S.coins - paid; paid = S.coins; if (c > 0 && !K.bot) K.coin(Math.round(c / 4) + 1);
  K.score = S.stopped; endCombo();
  if (party) return;
  if (coop()) { if (MP.isHost()) hostRes(); else { scr = 'wait'; waitMsg = 'Counting hats...'; } return; }
  if (mode === 'vs' && online()) { vs.hp[MP.id] = S.hp; vs.w[MP.id] = S.wave; if (S.hp <= 0) vs.out[MP.id] = 1; MP.send({ t: 'dn', hp: S.hp, w: S.wave }); }
  afterWave();
}
function hostRes() { const over = S.hp <= 0 || (!S.endless && S.wave >= WAVES); if (!over) { celebrate(); draft(); } MP.send({ t: 'res', hp: S.hp, w: S.wave, over, offers, rr: S.rr, world: packWorld() }); if (over) afterWave(); }
function celebrate() { if (S.wgot === 0) { say('NOT ONE GOT THROUGH!'); K.chime(523, [0, 4, 7, 12]); } else K.chime(392, [0, 3, 7]); }
function afterWave() {
  if (S.hp <= 0) return lose();
  if (!S.endless && S.wave >= WAVES) return win();
  celebrate(); draft();
}
function hostNext() {
  if (mode !== 'vs' || !MP.isHost()) return;
  const al = alive(); if (!al.length) return;
  const w = Math.max(...al.map(p => vs.w[p.id] || 0));
  if (al.length <= 1 && roster.length > 1) { MP.send({ t: 'end' }); return vsEnd(); }
  if (al.every(p => (vs.pk[p.id] || 0) >= w) && w > (vs.dealt || 0)) { vs.dealt = w; MP.send({ t: 'nw', w }); if (scr === 'wait' && !vs.out[MP.id]) toBuild(); }
}
function vsEnd() {
  const rank = roster.slice().sort((a, b) => ((vs.w[b.id] || 0) - (vs.w[a.id] || 0)) || ((vs.hp[b.id] || 0) - (vs.hp[a.id] || 0)));
  const me = rank[0] && rank[0].id === MP.id; if (me) K.coin(15);
  scr = 'end'; K.over({ title: me ? 'You kept them out!' : `${rank[0] ? rank[0].name : 'Nobody'} wins`, text: rank.map((p, i) => `${i + 1}. ${p.name}: wave ${vs.w[p.id] || 0}, door ${Math.max(0, vs.hp[p.id] || 0)}`).join(' · '), delay: 600 });
}
function win() {
  const st = S.hp >= S.maxHp * .8 ? 3 : S.hp >= S.maxHp * .4 ? 2 : 1, s = sv(); let text = '';
  if (mode === 'vs' && online()) { scr = 'wait'; waitMsg = 'You held all 8 waves! Waiting for the others...'; vs.pk[MP.id] = 99; MP.send({ t: 'pkd', w: 99, hp: S.hp }); if (MP.isHost()) vsFinish(); return; }
  if (kind === 'camp' && mode === 'solo') { const first = !s.stars[S.ti]; s.stars[S.ti] = Math.max(s.stars[S.ti], st); const nt = TRAPS.filter(t => t.u === S.ti + 1).map(t => t.n); text = first && nt.length ? `New traps: ${nt.join(', ')}` : `${'★'.repeat(st)}${'☆'.repeat(3 - st)}  Door health left: ${S.hp}. Best combo x${comboBest}`; }
  else if (kind === 'daily') { const sc = S.hp * 100 + S.stopped; if (s.day !== String(today()) || sc > s.dayBest) { s.day = String(today()); s.dayBest = sc; } text = `Daily score ${sc}. Best today ${s.dayBest}`; }
  else text = `Door health left: ${S.hp}. Best combo x${comboBest}`;
  if (!K.bot) K.coin(10 + st * 5); K.persist(); K.chime(523, [0, 4, 7, 12, 16]); K.flash('#fff', .4);
  // the campaign gets its own victory screen with a button straight on to the next tower; the other modes end as before
  if (kind === 'camp' && mode === 'solo' && !K.bot) { bank(); won = { ti: S.ti, st, text, t: 0, nt: TRAPS.filter(t => t.u === S.ti + 1) }; scr = 'won'; return; }
  scr = 'end'; K.over({ title: `${S.T.n} is safe!`, text, delay: 900 });
}
let won = null, lost = null, lastRun = null;
// keep the coins and best score now, the way the game-over screen would
function bank() { const s = K.save; s.coins += K.runCoins; K.runCoins = 0; if (K.score > s.best) s.best = K.score; s.plays = (s.plays || 0); K.persist(); }
function nextTower() { const ti = won.ti + 1; won = null; begin(ti, 1000 + ti * 77 + (sv().stars[ti] ? Math.floor(Math.random() * 9999) : 0)); }
function againTower() { const ti = won.ti; won = null; begin(ti, 1000 + ti * 77 + Math.floor(Math.random() * 9999)); }
function toMap() { won = null; lost = null; S = null; scr = 'menu'; }
function retry() { const r = lastRun; lost = null; if (!r) return toMap(); begin(r.ti, r.o.kind === 'daily' ? r.seed : r.o.endless ? 1 + Math.floor(Math.random() * 1e9) : 1000 + r.ti * 77 + Math.floor(Math.random() * 9999), r.o); }
function vsFinish() { if (alive().every(p => (vs.pk[p.id] || 0) >= 99 || vs.out[p.id])) { MP.send({ t: 'end' }); vsEnd(); } }
function lose() {
  const s = sv(); K.shake(14); K.noise(.5, .2, 200);
  if (mode === 'vs' && online()) { scr = 'wait'; waitMsg = 'They got in! Watching the others...'; if (MP.isHost()) { hostNext(); vsFinish(); } return; }
  if (S.endless) { s.endless = Math.max(s.endless, S.wave - 1); K.persist(); }
  // solo games lose on their own screen too: what happened, what they learned, and straight back in
  if (mode === 'solo' && !K.bot) { bank(); lost = { t: 0, ti: S.ti, w: S.wave, endless: S.endless, best: s.endless, iq: smarts(S.wave), knew: S.lessons.filter(k => !SKILLS[k]).slice(0, 3), stopped: S.stopped, combo: comboBest, name: S.T.n }; wizMood('gasp', 99); scr = 'lost'; return; }
  scr = 'end'; K.over({ title: 'They got in!', text: S.endless ? `You held for ${S.wave - 1} waves. Best ${s.endless}` : `Wave ${S.wave} of ${WAVES} at ${S.T.n}. The door bell is ringing...`, delay: 900 });
}
/* ---------- the party mode: one villain builds, everyone else plays a hero ---------- */
function hostRound() {
  const r = party.r + 1, n = roster.length; if (r >= (n < 3 ? n * 2 : n)) { const m = { t: 'pfin', pts: party.pts }; MP.send(m); return partyEnd(m); }
  const m = { t: 'rd', r, seed: 1 + Math.floor(Math.random() * 1e9), ti: Math.floor(Math.random() * 10), pts: party.pts }; MP.send(m); startRound(m);
}
function startRound(m) { party.r = m.r; party.pts = m.pts; party.vil = roster[m.r % roster.length].id; party.over = false; party.out = {}; begin(m.ti, m.seed, { kind: 'party', u: 9, nogrow: true }); S.wave = 1 + m.r; const v = roster.find(p => p.id === party.vil); say(isVil() ? 'YOU ARE THE VILLAIN!' : `${v ? v.name : 'Someone'} IS THE VILLAIN. GET TO THE DOOR!`, 3.5); }
function spawnMe() { const seat = Math.max(0, roster.findIndex(p => p.id === MP.id)), h = spawn({ k: PKIND[seat % 5] }, .8, GR); h.ctl = true; h.hp = h.max = 3; h.sh = 0; h.bal = false; h.face = 1; party.my = h; }
function partyTick(dt) {
  S.inp = { x: (held.KeyD || held.ArrowRight ? 1 : 0) - (held.KeyA || held.ArrowLeft ? 1 : 0) + pad.x, jump: held.KeyW || held.ArrowUp || held.Space || pad.jump, dash: held.ShiftLeft || held.ShiftRight || held.KeyK || pad.dash };
  if (!isVil()) {
    const h = party.my;
    if (h && h.dead) { party.my = null; if (h.in) { MP.send({ t: 'pe', e: 'door' }); onPe({ from: MP.id, e: 'door' }); K.chime(523, [0, 4, 7, 12]); party.resp = .8; } else { party.lives--; MP.send({ t: 'pe', e: 'dead', l: party.lives }); onPe({ from: MP.id, e: 'dead', l: party.lives }); party.resp = party.lives > 0 ? 1.6 : 0; } }
    else if (!h && party.resp > 0 && S.running) { party.resp -= dt; if (party.resp <= 0) spawnMe(); }
    phT -= dt; if (phT <= 0) { phT = .08; const q = party.my; MP.send({ t: 'ph', x: q ? +q.x.toFixed(2) : -9, y: q ? +q.y.toFixed(2) : 0, f: q ? q.face : 1, a: q ? (q.tum > 0 || !q.gr ? 3 : q.vx ? 0 : 1) : 1 }); }
  }
  if (MP.isHost() && !party.over && S.time > 6) { const npc = S.queue.length || S.heroes.some(h => !h.ctl), allOut = roster.every(p => p.id === party.vil || party.out[p.id]); if (S.hp <= 0 || S.time > 80 || (!npc && (allOut || S.time > 45))) { party.over = true; if (S.hp > 0) party.pts[party.vil] = (party.pts[party.vil] || 0) + 3; const m = { t: 're', pts: party.pts, hp: S.hp }; MP.send(m); onRe(m); } }
}
function onPe(m) { if (!MP.isHost() || !party) return; if (m.e === 'door') { party.pts[m.from] = (party.pts[m.from] || 0) + 3; S.hp = Math.max(0, S.hp - 2); } else { party.pts[party.vil] = (party.pts[party.vil] || 0) + 1; if (m.l <= 0) party.out[m.from] = 1; } const o = { t: 'ps', pts: party.pts, hp: S.hp, who: m.from, e: m.e }; MP.send(o); onPs(o); }
function onPs(m) { party.pts = m.pts; S.hp = m.hp; const p = roster.find(q => q.id === m.who); if (m.e === 'door') { say(`${p ? p.name : 'A hero'} GOT IN! +3`, 1.6); K.shake(8); K.flash('#ff8a3a', .25); } else if (m.who !== MP.id) shout(13, 3.4, `${p ? p.name : 'A hero'} stopped!`, '#ffd23f', 12); }
function onRe(m) { party.pts = m.pts; party.over = true; S.running = false; scr = 'wait'; waitMsg = m.hp > 0 ? 'The door held! Villain +3' : 'The door is down!'; K.chime(392, [0, 3, 7]); if (MP.isHost()) setTimeout(() => { if (party && mode === 'party' && MP.online()) hostRound(); }, 3800); }
function partyEnd(m) { party.pts = m.pts; const rank = roster.slice().sort((a, b) => (m.pts[b.id] || 0) - (m.pts[a.id] || 0)), me = rank[0] && rank[0].id === MP.id; if (me) K.coin(15); K.score = m.pts[MP.id] || 0; scr = 'end'; K.over({ title: me ? 'You win the party!' : `${rank[0] ? rank[0].name : 'Nobody'} wins`, text: rank.map((p, i) => `${i + 1}. ${p.name}: ${m.pts[p.id] || 0}`).join(' · '), delay: 500 }); }
/* ---------- rooms ---------- */
function mpSetup(m) {
  mode = m;
  Object.assign(MP.opts, { max: m === 'party' ? 5 : 4, min: m === 'party' ? 2 : 1, bots: 0, solo: false, sub: m === 'coop' ? 'CO-OP: one tower, everyone builds and stomps' : m === 'party' ? 'PARTY: one of you is the villain. The rest PLAY the heroes. Take turns' : 'VERSUS: a tower each. Every 5 heroes you stop sends a sprinter to your rivals',
    config: () => ({ seed: 1 + Math.floor(Math.random() * 1e9), ti: Math.floor(Math.random() * Math.min(10, cleared() + 3)), m: mode, u: Math.max(3, cleared()) }),
    onClose: () => { mode = 'solo'; scr = 'menu'; },
    onStart: (cfg, ros) => { roster = ros; mode = cfg.m; vs = { hp: {}, w: {}, out: {}, rdy: {}, pk: {}, dealt: 0 }; ros.forEach(p => { vs.hp[p.id] = 10; }); party = null; if (mode === 'party') { party = { r: -1, pts: {}, vil: 0, out: {}, lives: 3 }; scr = 'wait'; waitMsg = 'Get ready...'; S = S || newTower(0, 1); if (MP.isHost()) hostRound(); return; } begin(cfg.ti, cfg.seed, { kind: 'room', u: cfg.u }); say(mode === 'coop' ? 'BUILD TOGETHER!' : 'OUT-TRAP YOUR RIVALS!', 3); },
    onMsg: onMsg,
    onLeave: id => { if (scr === 'menu' || scr === 'end') return; if (id === -1 || !MP.online()) { scr = 'end'; K.over({ title: 'Room closed', text: 'The connection to the room was lost.' }); return; } vs.out[id] = 1; const p = roster.find(q => q.id === id); if (p) say(`${p.name} left`); delete pup[id]; if (party) { party.out[id] = 1; if (roster.filter(q => !vs.out[q.id]).length < 2) { scr = 'end'; K.over({ title: 'Party over', text: 'Everyone else left.' }); return; } if (MP.isHost() && id === party.vil && !party.over) { party.over = true; setTimeout(() => { if (party && MP.online()) hostRound(); }, 500); } return; } if (MP.isHost()) { if (mode === 'coop' && scr === 'wait') hostRes(); checkReady(); hostNext(); vsFinish(); } },
    onHost: () => { if (scr !== 'menu' && scr !== 'end') { say('You are the host now'); if (mode === 'coop' && scr === 'wait') hostRes(); checkReady(); hostNext(); } } });
  MP.show();
}
function onMsg(m) {
  if (!S) return;
  switch (m.t) {
    case 'rq': if (MP.isHost() && (mode === 'coop' || (party && m.from === party.vil))) hostDo(m); break;
    case 'rd': if (party) startRound(m); break;
    case 'ph': pup[m.from] = m; break;
    case 'pe': onPe(m); break;
    case 'ps': if (party) onPs(m); break;
    case 're': if (party) onRe(m); break;
    case 'pfin': if (party) partyEnd(m); break;
    case 'do': applyDo(m); break;
    case 'res': if (m.w !== S.wave) break; S.hp = m.hp; applyWorld(m.world); S.running = false; if (m.over) afterWave(); else { celebrate(); offers = m.offers; S.rr = m.rr || REROLL0; shopT = 0; scr = 'draft'; } break;
    case 'go': go(); break;
    case 'rdy': vs.rdy[m.from] = 1; checkReady(); break;
    case 'snd': if (!vs.out[MP.id]) { if (scr === 'run' && S.running) S.pend.push({ a: 'send', tick: S.tick + 1 }); else inbox++; const p = roster.find(q => q.id === m.from); say(`${p ? p.name : 'A rival'} sent you a sprinter!`, 1.2); } break;
    case 'dn': vs.hp[m.from] = m.hp; vs.w[m.from] = m.w; if (m.hp <= 0) vs.out[m.from] = 1; if (MP.isHost()) { hostNext(); vsFinish(); } break;
    case 'pkd': vs.pk[m.from] = m.w; vs.hp[m.from] = m.hp; if (MP.isHost()) { hostNext(); vsFinish(); } break;
    case 'nw': if (scr === 'wait' && !vs.out[MP.id]) toBuild(); break;
    case 'end': if (scr !== 'end') vsEnd(); break;
  }
}
/* ---------- what you see and hear when things happen ---------- */
function puff(x, y, cols, n, sp, o = {}) { for (let i = 0; i < n && bits.length < BITS(); i++) { const a = Math.random() * 6.283, s = sp * (.3 + Math.random() * .7); bits.push({ x, y, vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s + (o.vy || 0) - (o.up || 0), g: o.g == null ? 18 : o.g, t: 0, m: (o.life || .5) * (.6 + Math.random() * .7), c: cols[Math.floor(Math.random() * cols.length)], s: o.s || (Math.random() < .5 ? 1 : 2), spr: o.spr }); } }
const shout = (x, y, s, c, n) => pop(x, y, s, c, n);
const pop = (x, y, s, c = '#fff', n = 14) => { if (shouts.length < 24) shouts.push({ x, y, s, c, n, t: 0 }); };
const SHOUT = ['NICE!', 'WHAM!', 'KA-POW!', 'SPLAT-TASTIC!', 'UNSTOPPABLE!', 'LEGENDARY!'];
function endCombo() { if (combo >= 5 && !K.bot) { const b = Math.floor(combo / 5); K.coin(b); pop(13, 4.2, `${SHOUT[Math.min(SHOUT.length - 1, Math.floor(combo / 8))]} +${b}`, '#ffd23f', 22); K.chime(523 + Math.min(combo, 30) * 8, [0, 4, 7]); } combo = 0; }
function events() {
  let kills = 0;
  for (const e of S.ev) {
    const x = e.x, y = e.y;
    if (e.k && HEROES[e.k]) {   // a hero was stopped
      kills++; combo++; if (combo === 8 || combo === 20) wizSay(WIZ.combo, 'laugh', 1.6); comboT = 1.3; comboBest = Math.max(comboBest, combo); const H = HEROES[e.k];
      if (e.e === 'fall') { puff(x, GR + 1.3, ['#5ab8ff', '#fff', '#2a7ad0'], 8, 6, { up: 6 }); snd('fall', 520, .25, 'sine', .07, -380); }
      else if (e.e === 'eat') { puff(x, y, [H.c[0], '#fff'], 5, 4); }
      else { puff(x, y, [H.c[0], H.c[1], '#fff'], e.boss ? 30 : 7, e.boss ? 10 : 6, { up: 3 }); puff(x, y, ['#ffd23f'], e.boss ? 8 : 2, 5, { up: 7, spr: 'star', life: .7 }); if (e.e === 'squash') puff(x, y + .4, ['#e8e0d0'], 6, 5, { g: 0, life: .25 }); snd('pop', 620 + Math.min(combo, 24) * 28, .07, 'square', .06, 300); }
      if (!K.bot) {
        if (e.e !== 'fall' && e.e !== 'eat' && kos.length < (lite ? 12 : 40)) { const d = Math.random() < .5 ? -1 : 1; kos.push({ x, y: y + .5, k: e.k, sc: e.boss ? 2.2 : e.k === 'tank' ? 1.35 : 1, vx: d * (2 + Math.random() * 4), vy: -11 - Math.random() * 5, r: 0, vr: d * (10 + Math.random() * 8), t: 0 }); }
        if (rings.length < (lite ? 8 : 30)) rings.push({ x, y, t: 0, big: e.boss || combo % 10 === 0, c: combo >= 20 ? '#ff7a5a' : '#ffd23f' });
        if (flyC.length < 30) flyC.push({ x0: x * TP - camPx() * 3, y0: y * TP, t: -Math.min(.3, flyC.length * .03), n: e.boss ? 12 : e.k === 'tank' ? 3 : 1 });
        lastKill = { x, y };
      } else puff(x, y, ['#ffd23f'], 1, 2, { up: 9, spr: 'coin', life: .8 });
      if (e.boss) { slow = 1.1; freeze = .12; wizSay(WIZ.champ, 'laugh', 2.2); K.shake(10); pop(x, y - 1.5, 'CHAMPION DOWN!', '#ffd23f', 20); K.chime(392, [0, 4, 7, 12]); }
      if (mode === 'vs' && online() && ++sent % 5 === 0) MP.send({ t: 'snd' });
      if (e.e !== 'burn') continue;
    }
    switch (e.e) {
      case 'knock': wizSay(WIZ.knock, 'scowl', 1.8); K.shake(6 + e.d * 2); K.flash('#ff8a3a', .25); pop(S.door - .8, GR - 3.4, 'KNOCK KNOCK!', '#ff8a3a', 16); K.sfx(140, .18, 'square', .14); K.sfx(140, .18, 'square', .14, 0, .2); break;
      case 'clang': snd('cl', 1400, .06, 'square', .05); puff(x, y, ['#dfe6f0'], 3, 4); break;
      case 'stab': case 'saw': snd('st', 900, .05, 'sawtooth', .05, -400); puff(x, y, ['#fff', '#c8d0dc'], 3, 5); break;
      case 'boing': snd('bo', 300, .16, 'sine', .09, 520); break;
      case 'whoosh': snd('wh', 200, .2, 'sine', .06, 600); puff(x, y, ['#bfe8ff', '#fff'], 4, 3, { up: 9, g: 0 }); break;
      case 'thud': snd('th', 150, .07, 'square', .07, -60); puff(x, y, ['#d8ccb8'], 3, 3, { g: 0, life: .25 }); break;
      case 'jump': if (bits.length < 200) puff(x, y, ['#d8ccb8'], 1, 2, { g: 0, life: .2 }); break;
      case 'burn': puff(x, y, ['#ff7a1a', '#ffc23a', '#5a5a5a'], 4, 3, { up: 4, g: -4 }); snd('bu', 240, .1, 'sawtooth', .04, 200); break;
      case 'slam': K.shake(5); snd('sl', 90, .14, 'square', .12, -40); puff(x, y, ['#d8ccb8', '#aaa'], 8, 6, { g: 4, life: .3 }); break;
      case 'zap': case 'bolt': bolts.push({ x0: x, y0: y, x1: e.tx, y1: e.ty, t: .16 }); snd('za', 950, .1, 'sawtooth', .06, -650); break;
      case 'chomp': snd('ch', 220, .1, 'square', .1, -120); break;
      case 'fire': K.noise(.1, .12, 900); puff(x, y, ['#ccc', '#fff'], 5, 4, { g: -2 }); break;
      case 'boom': K.shake(11); K.flash('#fff', .2); K.noise(.35, .25, 380); puff(x, y, ['#ff7a1a', '#ffc23a', '#fff', '#5a5a5a'], 34, 13, { up: 3, life: .6 }); break;
      case 'fuse': snd('fu', 1200, .3, 'sawtooth', .04, 600); break;
      case 'rumble': K.noise(.5, .14, 200); break;
      case 'crumble': K.noise(.2, .14, 320); puff(x, y, e.bk === 'stone' ? ['#8a90a0', '#5c6272'] : ['#8a56e0', '#6a3cc0', '#2e1860'], 9, 6, { life: .6 }); break;
      case 'break': puff(x, y, ['#aaa'], 5, 4); break;
      case 'boot': wizMood('laugh', .7); bootFx = { x, t: 0 }; K.shake(9 + Math.min(e.n, 8)); K.noise(.18, .22, 260); K.sfx(70, .25, 'square', .18, -30); puff(x - e.w, GR, ['#e8e0d0'], 8, 7, { vx: -5, g: 2, life: .35 }); puff(x + e.w, GR, ['#e8e0d0'], 8, 7, { vx: 5, g: 2, life: .35 }); if (e.n >= 3) pop(x, GR - 2.6, `STOMP x${e.n}!`, '#ffd23f', 16 + Math.min(e.n, 10)); break;
      case 'port': snd('po', 800, .2, 'sine', .07, -500); puff(x, y, ['#c77dff', '#fff'], 8, 5); break;
      case 'freeze': snd('fr', 1500, .2, 'sine', .05, 500); puff(x, y, ['#bff0ff', '#fff'], 14, 9, { g: 0, life: .35 }); break;
      case 'coin': puff(x, y, ['#ffd23f'], 1, 1, { up: 6, spr: 'coin', life: .6 }); snd('co', 1320, .06, 'square', .04); break;
      case 'yank': bolts.push({ x0: x, y0: y, x1: e.tx, y1: e.ty, t: .2, c: '#dfe6f0' }); snd('cl', 1400, .06, 'square', .05); break;
      case 'bpop': snd('bp', 1000, .05, 'square', .08); puff(x, y, ['#ff5a9a', '#ffc0dc'], 6, 6); break;
      case 'puff': puff(x, y, ['#ccc'], 4, 3, { g: 0, life: .25 }); break;
      case 'trick': if (shouts.length < 14) pop(x, y, e.s, e.s === 'WAIT...' ? '#bfe8ff' : '#fff', 9); break;
      case 'merge': { const C = ['', '#8ad8ff', '#ffd23f', '#ff6ad5'][Math.min(3, e.lv - 1)] || '#fff'; puff(x, y, [C, '#fff'], 22, 7, { up: 3, life: .6 }); puff(x, y, ['#ffd23f'], 6, 5, { up: 6, spr: 'star', life: .8 }); rings.push({ x, y, t: 0, big: true, c: C }); pop(x, y - 1.2, `MERGED! LV${e.lv}`, C, 13); K.chime(523 + e.lv * 60, [0, 4, 7, 12]); K.shake(3); break; }
      case 'plank': pop(x, y - 1.2, 'PLANK!', '#e0b060', 11); snd('pk', 200, .08, 'square', .08); break;
      case 'off': pop(x, y - 1, 'OFF!', '#c77dff', 11); break;
      case 'gust': say('A GUST AT THEIR BACKS!', 1.3); K.noise(.8, .08, 1500); break;
      case 'learnt': say(`THEY'RE CATCHING ON: they ${LESSON[e.s]}!`, 2.2); pop(x, y, 'AHA!', '#ffb0a0', 14); wizSay(WIZ.learnt, 'gasp', 2); K.sfx(520, .12, 'square', .07, -200); break;
      case 'fury': say('THEY ARE FED UP: NOTHING SLOWS THEM NOW!', 3); K.flash('#ff8a3a', .3); break;
    }
  }
  S.ev.length = 0;
  if (kills >= 2 && lastKill && !K.bot) { pop(lastKill.x, lastKill.y - 2.2, kills >= 5 ? `MULTI x${kills}!` : ['', '', 'DOUBLE!', 'TRIPLE!', 'QUAD!'][kills], kills >= 4 ? '#ff7a5a' : '#8affb0', 12 + Math.min(kills, 8) * 2); K.sfx(880 + kills * 90, .09, 'square', .05, 400); if (kills >= 3) K.shake(2 + kills); }
  if (kills >= 6) freeze = .07; else if (kills >= 3) freeze = Math.max(freeze, .035);
}
function tick(dt) {
  if (noteT > 0) noteT -= dt; sfxN = {};
  for (const p of bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } if (bits.length) bits = bits.filter(p => p.t < p.m);
  for (const p of shouts) p.t += dt; if (shouts.length) shouts = shouts.filter(p => p.t < 1.1);
  for (const b of bolts) b.t -= dt; if (bolts.length) bolts = bolts.filter(b => b.t > 0);
  if (bootFx) { bootFx.t += dt; if (bootFx.t > .55) bootFx = null; }
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) endCombo(); }
  if (won) won.t += dt; if (lost) lost.t += dt; if (scr === 'run') liteCheck(dt);
  for (const o of kos) { o.t += dt; o.vy += 34 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt; if (o.t > 1 && !o.done) { o.done = 1; puff(o.x, o.y, ['#fff', '#e8e0ff'], 6, 3, { g: 0, life: .3 }); } } if (kos.length) kos = kos.filter(o => o.t < 1);
  for (const r of rings) r.t += dt; if (rings.length) rings = rings.filter(r => r.t < .3);
  if (goldBump > 0) goldBump -= dt; for (const c of flyC) { c.t += dt; if (c.t >= .55 && !c.got) { c.got = 1; goldBump = .18; snd('co', 1320 + Math.min(combo, 20) * 20, .05, 'square', .035); } } if (flyC.length) flyC = flyC.filter(c => c.t < .55);
  if (wiz.t > 0) wiz.t -= dt; if (wiz.st > 0) wiz.st -= dt; if (slow > 0) slow -= dt; if (banner) { banner.t += dt; if (banner.t > 2.4) banner = null; }
  if (scr === 'build' && panT > 0 && S) { panT -= dt; cam += (0 - cam) * Math.min(1, dt * 3); camHold = 1; }
  if (S) {
    if (camHold > 0) camHold -= dt;
    const kx = (held.ArrowRight || (held.KeyD && isVil()) ? 1 : 0) - (held.ArrowLeft || (held.KeyA && isVil()) ? 1 : 0);
    if (kx && (!party || isVil())) scroll(kx * 22 * dt);
    let want = null;
    if (party && !isVil() && party.my) want = party.my.x - VIEW * .4;
    else if (scr === 'run' && camFollow && S.heroes.length) { let lead = 0; for (const h of S.heroes) if (h.x > lead) lead = h.x; want = lead - VIEW * .62; }
    if (want != null) cam += (Math.max(0, Math.min(camMax(), want)) - cam) * Math.min(1, dt * 3);
    cam = Math.max(0, Math.min(camMax(), cam));
  }
  if (scr === 'build' && mode === 'vs' && online() && !readyUp) { buildT -= dt; if (buildT <= 0) askGo(); }
  if (scr === 'build' && party && online()) { buildT -= dt; if (buildT <= 0 && isVil() && !readyUp) { readyUp = true; ask({ a: 'go' }); } }
  if (scr === 'run') {
    if (freeze > 0) freeze -= dt; else {
      acc += Math.min(dt, .1) * spd * (slow > 0 ? .3 : 1); let done = false, n = 0;
      if (party) partyTick(dt);
      while (acc >= DT && !done && n++ < 14) { acc -= DT; done = step(); if (party) { done = false; S.running = !party.over; } }
      events(); if (!party) K.score = S.stopped; if (done) waveDone();
    }
  }
  if (K.bot) botPlay(dt);
}
// the strip along the bottom of the road is a map of the whole road: tap or drag it to look somewhere else
let mapDrag = false; const MAPX = 300, MAPW = 680;
function mapJump(x) { cam = Math.max(0, Math.min(camMax(), (x - MAPX) / MAPW * S.cols - VIEW / 2)); camHold = 4; camFollow = false; }
// touch buttons for a played hero: left and right on the left of the screen, jump and dash on the right
function padSet(x, y, on) { if (x < 640) { pad.x = on ? (x < 190 ? -1 : 1) : 0; } else if (x > 1060) pad.jump = on; else pad.dash = on; }
// the attract mode drafts, builds and stomps by itself
function botPlay(dt) {
  botT -= dt; if (botT > 0) return; botT = .12;
  if (scr === 'draft') { const i = offers.findIndex(o => !o.sold && o.price <= gold() && !o.perk); if (i >= 0) doBuy(i); else shopDone(); }
  else if (scr === 'build') { const it = inv.find(q => q.n > 0); if (!it) return go(); for (let n = 0; n < 14; n++) { const c = C0 + 1 + Math.floor(Math.random() * (S.c1 - C0 - 1)), r = GR - 1 - Math.floor(Math.random() * Math.random() * 5); if (spot(it.k, c, r).ok) { applyDo({ a: 'place', k: it.k, c, r, tick: 0 }); return; } } it.n = 0; }
  else if (scr === 'run' && S.boot <= 0) { let best = null, bn = 2; for (const h of S.heroes) { const n = S.heroes.filter(q => Math.abs(q.x - h.x) < 1.2).length; if (n > bn || (h.x > 19 && !best)) { bn = n; best = h; } } if (best) applyDo({ a: 'stomp', x: best.x + .4, tick: S.tick + 1 }); }
}
Object.assign(GAME, {
  reset() {
    mode = 'solo'; S = null; note = ''; noteT = 0; party = null; pup = {};
    if (K.bot) { begin(Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 1e6), { u: 9, kind: 'demo' }); S.wave = 2 + Math.floor(Math.random() * 4); return; }
    scr = 'menu';
    try { if (/^[A-Za-z0-9]{4}$/.test(new URLSearchParams(location.search).get('room') || '')) mpSetup('coop'); } catch (e) {}
  },
  update(dt) { if (S || scr === 'menu') tick(dt); },
  down(x, y) {
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } }
    if (party && !isVil()) { padSet(x, y, 1); return; }
    if (!S || y < 54 || y > 622) return; if (S.cols > VIEW + .5 && y > 588 && y < 622) { mapDrag = true; mapJump(x); return; } drag = true; lastCell = Math.floor(wx(x)) + ',' + Math.floor(y / TP); tapCell(Math.floor(wx(x)), Math.floor(y / TP), wx(x)); drag = false; drag = scr === 'build' || scr === 'run';
  },
  move(x, y) { tip = { x, y }; if (mapDrag) { mapJump(x); return; } if (!drag || !S || tool !== 'place' || scr !== 'build' || y < 54 || y > 622) return; const k = Math.floor(wx(x)) + ',' + Math.floor(y / TP); if (k !== lastCell) { lastCell = k; const it = inv[sel]; if (it && it.n > 0 && TRAP[it.k].p !== 'air') tapCell(Math.floor(wx(x)), Math.floor(y / TP), wx(x)); } },
  up(x, y) { drag = false; mapDrag = false; if (party && !isVil()) padSet(x, y, 0); },
  key(code, d) {
    held[code] = d; if (!d || !S) return; if (party && !isVil()) return;
    if (scr === 'lost' && lost && lost.t > .8 && (code === 'Space' || code === 'Enter')) { retry(); return; }
    if (scr === 'won' && (code === 'Space' || code === 'Enter')) { if (won.ti < 9) nextTower(); else toMap(); return; }
    if (code === 'Space' || code === 'Enter') { if (scr === 'build') askGo(); else if (scr === 'draft' && isVil()) shopAsk({ a: 'shopdone' }); else if (scr === 'run') spd = spd === 1 ? 2 : 1; }
    if (code === 'KeyF') camFollow = true; if (code === 'KeyR' && scr === 'draft' && isVil()) shopAsk({ a: 'reroll' }); if (code === 'KeyB' && scr === 'build') tool = 'boot'; if (code === 'KeyX' && scr === 'build') tool = 'remove';
    const n = code.startsWith('Digit') ? (+code.slice(5) + 9) % 10 : -1; if (n >= 0) { if (scr === 'draft') { if (n < 5) shopAsk({ a: 'buy', i: n }); } else if (scr === 'build' && inv[n] && inv[n].n > 0) { sel = n; tool = 'place'; } }
  },
  esc() { if (mode === 'solo' && scr === 'draft' && S && S.wave === 0) { scr = 'menu'; S = null; return true; } return false; },
  bot() {},
  wheel(d) { if (S) scroll(d / 40); },
  test: { lite: () => lite, won: () => won, next: () => nextTower(), win: () => win(), cam: v => { if (v != null) { cam = v; camHold = 9; camFollow = false; } return cam; }, follow: () => camFollow, begin, go, give: (k, n) => { const it = inv.find(q => q.k === k); if (it) it.n += n; else inv.push({ k, n }); }, state: () => ({ acc, freeze, spd, scr, inv, offers, picks, hp: S && S.hp, wave: S && S.wave, heroes: S && S.heroes.length, traps: S && S.traps.length, mode, tool, tick: S && S.tick, stopped: S && S.stopped }),
    place: (k, c, r) => ask({ a: 'place', k, c, r }), buy: i => shopAsk({ a: 'buy', i }), up: i => shopAsk({ a: 'up', i }), reroll: () => shopAsk({ a: 'reroll' }), done: () => shopAsk({ a: 'shopdone' }), gold: () => gold(), stomp: x => ask({ a: 'stomp', x }), askGo, waveDone: () => waveDone(), set: o => { if (o.spd) spd = o.spd; if (o.scr) scr = o.scr; if (o.tool) tool = o.tool; }, S: () => S },
});
// the mouse wheel (or a trackpad swipe) scrolls along the road
addEventListener('wheel', e => { if (K.state === 'play' && S && scr !== 'menu') GAME.wheel(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); }, { passive: true });
