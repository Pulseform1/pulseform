// Roaming the mall: coins, shopping carts to push, escalators, secrets, practice pads (Free Roam),
// the coin-dash between minigames in Mayhem Mode, and Endless Chaos.
const ROAM = { spotNear: null, padNear: null, cartNear: null, wishT: 0, arcT: {} };
function enterMall(kind) {
  if (!MALL) MALL = buildMall(1);
  G.level = MALL; G.mg = null; G.roam = kind; G.ents = []; G.entId = 0; G.s = { phase: 'play', freeze: false };
  G.events = []; G.dark = 0; G.grav = 1; G.slip = false; G.flood = false; G.doubleT = 0; G.conveyor = null; G.evT = kind === 'free' ? 25 : 8;
  FX.parts.length = 0;
  G.players.forEach((p, i) => { const sp = MALL.spawns[i % 8]; p.x = sp[0]; p.y = sp[1]; p.z = 0; p.vx = p.vy = p.vz = 0; p.out = false; p.frozen = false; p.hold = null; p.speedMul = 1; p.tag = ''; p.rs = 0; });
  if (G.host) {
    const r = rng(77);
    for (let i = 0; i < 46; i++) { const [x, y] = randomFloorSpot(r, 60, (x, y) => x < 73); addEnt({ k: 'coin', x, y, z: .5, sh: .25, v: r() < .12 ? 50 : 10 }); }
    for (const [x, y] of [[24, 30], [50, 25], [6, 46], [10, 50], [18, 46], [40, 31], [62, 31], [34, 44]]) addEnt({ k: 'cart', x, y, z: 0, vx: 0, vy: 0, vz: 0, a: r() * TAU, r: .45, hh: .9, sh: .55, by: 0 });
    if (kind === 'free') MG_LIST.forEach((d, i) => { const st = STORES[d.store] || STORES.food; const pad = padSpot(d, i); addEnt({ k: 'pad', x: pad[0], y: pad[1], z: 0, mg: d.id, col: st.sign, key: -500 }); });
  }
  G.camSnap = true; G.camFixed = null;
  MUSIC.play(kind === 'endless' ? 'play' : 'roam');
}
// where each minigame's practice pad sits in Free Roam: in front of its store
function padSpot(d, i) {
  const st = STORES[d.store] || STORES.food, k = MG_LIST.filter(x => x.store === d.store).indexOf(d);
  const north = st.y < 20, x = st.x + 1.5 + k * 2.4, y = north ? st.y + st.h + 1.6 : st.y - 1.8;
  return [x, y];
}
function roamUpdate(dt) {
  const L = G.level;
  // coins and carts are the host's
  if (G.host) {
    for (const e of G.ents) {
      if (e.k === 'coin') {
        if (e.gone) { e.gone -= dt; if (e.gone <= 0) { e.gone = 0; e.hidden = false; G.netDirty = true; } continue; }
        for (const p of alive()) if (dist(p.x, p.y, e.x, e.y) < .75 && p.z < 1.4) {
          e.gone = 18; e.hidden = true; G.netDirty = true;
          const v = e.v * (G.doubleT > 0 ? 2 : 1);
          if (G.roam === 'mayhem' || G.roam === 'endless') { p.score += v; pop(e.x, e.y, 1.5, '+' + v, '#ffd23f', 14); }
          if (G.endless && p.local) G.endless.coins++;
          p.stats.coins++;
          if (p.local) { sfx(e.v > 10 ? 'gem' : 'coin'); stat('coins'); if (G.roam === 'free') { S.bucks += e.v > 10 ? 5 : 1; } }
          else if (p.remote) netSend({ t: 'stat', to: p.id, k: 'coins', snd: e.v > 10 ? 'gem' : 'coin' });
          sparks(e.x, e.y, .6, 6, '#ffd23f');
          break;
        }
      } else if (e.k === 'cart') cartStep(e, dt);
    }
    eventEntsUpdate(dt);
  }
  // nearby things for the prompt (local player)
  const me = G.me; ROAM.spotNear = ROAM.padNear = ROAM.cartNear = null;
  if (me && !me.out) {
    for (const s of L.spots || []) if (dist(me.x, me.y, s.x, s.y) < s.r && Math.abs(me.z) < 1.5) { ROAM.spotNear = s; break; }
    for (const e of G.ents) { if (e.k === 'pad' && dist(me.x, me.y, e.x, e.y) < 1.2) ROAM.padNear = e; if (e.k === 'cart' && !e.by && dist(me.x, me.y, e.x, e.y) < 1.3) ROAM.cartNear = e; }
    if (me.bounces >= 10) findSecret('mattress');
    if (me.x > 76 && me.y < 31) { if (!S.st.roof) stat('roof'); }
    if (me.x > 76 && me.y > 32) { if (!S.st.under) stat('under'); }
  }
  ROAM.wishT = Math.max(0, ROAM.wishT - dt);
  if (G.roam === 'endless') endlessUpdate(dt);
}
// a cart: pushed by whoever holds it, rolling freely otherwise, knocking people over when it's fast
function cartStep(e, dt) {
  const L = G.level, by = e.by ? G.players.find(p => p.id === e.by) : null;
  if (by && !by.out && by.hold === 'cart') {
    const tx = by.x + Math.cos(by.face) * .95, ty = by.y + Math.sin(by.face) * .95;
    e.vx = (tx - e.x) / Math.max(dt, .016); e.vy = (ty - e.y) / Math.max(dt, .016);
    e.vx = clamp(e.vx, -14, 14); e.vy = clamp(e.vy, -14, 14);
    e.a = by.face; const d = dist(e.x, e.y, tx, ty); e.x = tx; e.y = ty;
    const [g] = groundAt(L, e.x, e.y, e.z + .4, .4); e.z = Math.max(0, g);
    by._cartM = (by._cartM || 0) + d; if (by._cartM > 10) { if (by.local) stat('cartm', 10); else if (by.remote) netSend({ t: 'stat', to: by.id, k: 'cartm', n: 10 }); by.stats.cart += 10; by._cartM = 0; }
  } else {
    if (by) e.by = 0;
    const hit = moveBody(L, e, dt, { bounce: .5 }); const f = e.onGround ? .985 : 1; e.vx *= Math.pow(f, dt * 60); e.vy *= Math.pow(f, dt * 60);
    if (Math.hypot(e.vx, e.vy) > .4) e.a = ang(e.a + ang(Math.atan2(e.vy, e.vx) - e.a) * Math.min(1, dt * 6));
    if (hit && hit.v > 4) { sfxAt('crash', e.x, e.y, { v: .6 }); sparks(e.x, e.y, .5, 6); }
  }
  const sp = Math.hypot(e.vx, e.vy);
  if (sp > 6) for (const p of alive()) if (p.id !== e.by && p.z < 1 && dist(p.x, p.y, e.x, e.y) < .8 && !p.stun) { kbPlayer(p, e.vx * .8, e.vy * .8, .9, 6); sfxAt('crash', e.x, e.y); pop(p.x, p.y, 2, 'CART ATTACK!', '#ff9a2e', 15); }
}
// the act button while roaming
function roamAct(p) {
  if (!p.local) {
    // a remote player's act reaches the host: carts only
    if (p.hold === 'cart') { releaseCart(p); return true; }
    const cart = G.ents.find(e => e.k === 'cart' && !e.by && dist(p.x, p.y, e.x, e.y) < 1.3); if (cart) { grabCart(p, cart); return true; }
    return false;
  }
  if (p.hold === 'cart') { if (G.host) releaseCart(p); else netSend({ t: 'act' }); p.hold = null; return true; }
  if (ROAM.padNear && G.roam === 'free') { if (G.online && !G.host) { if (!ROAM.padT || G.t - ROAM.padT > 2) { ROAM.padT = G.t; toast('Only the host can start a minigame from a pad.'); } return true; } startPractice(ROAM.padNear.mg); return true; }
  const s = ROAM.spotNear;
  if (s) { spotAct(p, s); return true; }
  if (ROAM.cartNear) { if (G.host) grabCart(p, ROAM.cartNear); else { netSend({ t: 'act' }); p.hold = 'cart'; } return true; }
  return false;
}
function grabCart(p, e) { e.by = p.id; p.hold = 'cart'; sfxAt('ui', p.x, p.y); G.netDirty = true; }
function releaseCart(p) { const e = G.ents.find(x => x.k === 'cart' && x.by === p.id); if (e) { e.by = 0; e.vx = p.vx * 1.4 + Math.cos(p.face) * 3; e.vy = p.vy * 1.4 + Math.sin(p.face) * 3; } p.hold = null; G.netDirty = true; }
function spotAct(p, s) {
  const tp = (x, y, msg) => { smoke(p.x, p.y, 0, 12); sfx('whoosh'); p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; G.camSnap = true; smoke(x, y, 0, 12); if (msg) toast(msg); };
  switch (s.act) {
    case 'roof': tp(81, 26, 'The Rooftop! Try the giant trampolines.'); stat('roof'); break;
    case 'down': tp(37, 10); break;
    case 'hatch': tp(80, 50, 'The underground… what is this place?'); stat('under'); break;
    case 'booth': findSecret('booth'); confetti(p.x, p.y, 1, 30); break;
    case 'secret': if (findSecret(s.id)) confetti(p.x, p.y, 1, 40); else toast('You already found this secret.'); break;
    case 'arcade': {
      const k = s.x + ',' + s.y; if (ROAM.arcT[k] && G.t - ROAM.arcT[k] < 8) { toast('This machine needs a moment.'); break; }
      ROAM.arcT[k] = G.t; const n = 1 + R.int(5); S.bucks += n; for (let i = 0; i < 5; i++) setTimeout(() => sfx('note', { f: 440 * Math.pow(2, R.int(12) / 12), gap: 0 }), i * 90); pop(p.x, p.y, 2.2, `HIGH SCORE! +${n} bucks`, '#3fe0b0', 15); saveSoon(); break;
    }
    case 'claw': { if (R() < .3) { S.bucks += 40; toast('The claw grabbed a plush! +40 bucks'); sfx('win'); confetti(p.x, p.y, 1.5, 25); } else { toast('So close… the claw dropped it.'); sfx('miss'); } saveSoon(); break; }
    case 'wish': {
      if (ROAM.wishT > 0) { toast('Make another wish in a few seconds.'); break; }
      ROAM.wishT = 20; sfx('coin'); burst(37, 29, 1.2, 12, { type: 'drop', col: '#9fe0ff', speed: 2, up: 6, life: .8, size: 2.5 });
      const k = R.int(3);
      if (k === 0) { p.speedMul = 1.4; toast('Wish granted: super speed for 10 seconds!'); setTimeout(() => { p.speedMul = 1; }, 10000); }
      else if (k === 1) { S.bucks += 25; toast('Wish granted: +25 bucks!'); }
      else { toast('The fountain gurgles. Maybe next time.'); }
      saveSoon(); break;
    }
    case 'register': sfx('coin'); setTimeout(() => sfx('ding'), 120); pop(p.x, p.y, 2, 'KA-CHING!', '#5ccf4f', 15); break;
  }
}
// ---- Endless Chaos: survive as the chaos ramps up. Three hearts; points for time and coins ----
bus.on('fall', p => { if (G.roam === 'endless' && p.local) { const E = G.endless; if (E) E.hurtT = 0; endlessHurt(p); } });
function startEndlessState() { G.endless = { t: 0, lvl: 0, hearts: 3, coins: 0, score: 0, hurtT: 0, over: false }; }
function endlessUpdate(dt) {
  const E = G.endless; if (!E || E.over) return;
  E.t += dt; E.lvl = Math.floor(E.t / 20); E.hurtT = Math.max(0, E.hurtT - dt);
  E.score = Math.floor(E.t * 8) + E.coins * 15 + E.lvl * 50;
  if (G.me) G.me.score = E.score;
}
function endlessHurt(p) {
  const E = G.endless; if (!E || E.over || !p.local || E.hurtT > 0) return;
  E.hearts--; E.hurtT = 1.5; flash('#ff5fa2', .35); sfx('buzz');
  if (E.hearts <= 0) { E.over = true; bus.emit('endlessOver'); }
}
// ---- drawing roam things ----
ENTDRAW.coin = (c, e) => {
  if (e.hidden) return;
  const x = isoX(e.x, e.y), y = isoY(e.x, e.y, e.z + Math.sin(G.t * 3 + e.id) * .1), w = Math.abs(Math.cos(G.t * 3 + e.id)), big = e.v > 10;
  const r = big ? 9 : 7;
  c.fillStyle = big ? '#7de3ff' : '#ffd23f'; c.beginPath(); c.ellipse(x, y, r * w + 1, r, 0, 0, TAU); c.fill();
  c.strokeStyle = big ? '#2a8fb8' : '#c98a00'; c.lineWidth = 1.5; c.stroke();
  if (w > .4) { c.fillStyle = big ? '#fff' : '#fff2a8'; c.beginPath(); c.ellipse(x - 2 * w, y - 2, 2 * w, 3, 0, 0, TAU); c.fill(); }
};
ENTDRAW.cart = (c, e) => drawCart(c, e.x, e.y, e.z, e.a, e.by ? '#ffd23f' : '#c9d1ea', 2);
ENTDRAW.pad = (c, e) => {
  const d = MGS[e.mg]; const pulse = .5 + Math.sin(G.t * 3 + e.id) * .5;
  c.fillStyle = rgba(e.col, .35 + pulse * .2); ellipse(c, e.x, e.y, .02, .95, .95); c.fill();
  c.strokeStyle = e.col; c.lineWidth = 3; c.stroke();
  floatText(c, d ? d.name : e.mg, e.x, e.y, .9 + pulse * .1, 11, '#fff', shade(e.col, -.5));
};
