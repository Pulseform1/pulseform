// Detours: things that turn up on the road ahead and ask something of you. There is never a menu: a one-line banner
// says what it is, and the outcome is whatever you physically do (wait, honk, help on foot, drive round, drive through,
// or worse). Each outcome has a deadpan verdict, moves your conscience (Town Saint ... Town Menace: both ends have a
// perk) and may pay or bring the police. One detour at a time, made of pooled rigs and a few throwaway meshes.
// (DESIGN_NOTES: "simple verbs, physical consequences", "failure is the best content", "a deadpan world".)
const DET = { cur: null, next: 0, actors: [], last: '', on: true, kKey: '', mats: {}, geo: {} };
const KARMA_AT = 40;
const karma = () => S.kar || 0;
const karmaTier = () => karma() >= KARMA_AT ? 'saint' : karma() <= -KARMA_AT ? 'menace' : '';
const karmaPay = () => karmaTier() === 'saint' ? 1.12 : 1;
const karmaCombo = () => karmaTier() === 'menace' ? 1.25 : 1;
function karmaAdd(n) {
  if (!n) return;
  const was = karmaTier(); S.kar = clamp(karma() + n, -100, 100); const now = karmaTier();
  if (now !== was && now) toast(now === 'saint' ? 'You are a Town Saint: customers pay 12% more.' : 'You are a Town Menace: stunt combos pay 25% more.', now === 'saint' ? 'good' : 'bad', now === 'saint' ? '😇' : '😈');
  saveSoon();
}
function karmaHud() {
  const el = $('#hKar'); if (!el) return;
  const k = Math.round(karma()), t = karmaTier(), key = k + t;
  if (key === DET.kKey) return; DET.kKey = key;
  el.className = 'pill kar ' + t;
  el.innerHTML = `<span>${t === 'saint' ? '😇' : t === 'menace' ? '😈' : k > 8 ? '🙂' : k < -8 ? '😏' : '😐'}</span><i><b style="left:${50 + k / 2}%"></b></i>`;
  el.title = t === 'saint' ? 'Town Saint' : t === 'menace' ? 'Town Menace' : 'Conscience';
}
// ---------- little helpers: materials, meshes, people and loose things ----------
const dmat = c => DET.mats[c] || (DET.mats[c] = M({ color: c, rough: .5 }));
function dmesh(g, geo, c, x, y, z, a = 1, b = a, d = a, rx = 0, ry = 0, rz = 0) { const m = new T.Mesh(geo, typeof c === 'number' ? dmat(c) : c); m.position.set(x, y, z); m.scale.set(a, b, d); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; }
// a person in the detour: a pooled rig we walk about by hand, who can be knocked into a ragdoll
function detActor(D, look, x, z, yaw, sc = 1) {
  const rig = getRig(look), a = { rig, x, z, y: groundAt(x, z, 30), yaw, sp: 0, sc, rag: null, extra: [], st: {} };
  rig.root.scale.setScalar(sc); D.actors.push(a); DET.actors.push(a); return a;
}
function detActorDraw(a, dt, st) {
  if (a.rag) { a.rag.t += dt; ragdollSync(a.rag.rd); return; }
  a.y = groundAt(a.x, a.z, a.y + 1); a.rig.root.position.set(a.x, a.y, a.z); a.rig.root.rotation.set(0, a.yaw, 0);
  animRig(a.rig, Object.assign({ speed: a.sp / a.sc, grounded: true }, st || {}), dt);
}
function detKnock(a, vel, dead) {
  if (a.rag) return;
  a.rig.root.position.set(a.x, a.y, a.z); a.rig.root.rotation.set(0, a.yaw, 0); a.rig.root.updateMatrixWorld(true);
  a.rag = { rd: ragdoll(a.rig, vel, 6), t: 0, dead: !!dead };
  if (dead) { a.rig.p.eyes.scale.y = .15; a.rig.p.mouthO.visible = true; a.rig.p.mouth.visible = false; }
  sfx('bonk', { pos: V3(a.x, a.y + 1, a.z), p: rand(.9, 1.3) }); puff(V3(a.x, a.y + 1, a.z), 5, 0xffffff);
}
function detActorFree(a) {
  if (a.rag) { ragdollEnd(a.rag.rd); a.rig.p.mouthO.visible = false; a.rig.p.mouth.visible = true; a.rig.p.eyes.scale.y = 1; a.rag = null; }
  for (const e of a.extra) if (e.parent) e.parent.remove(e);
  a.rig.root.scale.setScalar(1); freeRig(a.rig);
  const i = DET.actors.indexOf(a); if (i >= 0) DET.actors.splice(i, 1);
}
// the player's vehicle against a person: bowled over at speed, nudged aside when slow. Returns true when they go flying
function detVehHit(a) {
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null; if (!v || a.rag || Math.abs(v.pos.y - a.y) > 2.5) return false;
  const ox = a.x - v.pos.x, oz = a.z - v.pos.z, dd = Math.hypot(ox, oz) || 1, rr = v.def.w / 2 + .7;
  if (dd < rr + .4 && v.speed > 4) { detKnock(a, V3(v.vel.x * .8 + ox / dd * 3, 4 + v.speed * .25, v.vel.z * .8 + oz / dd * 3)); return true; }
  if (dd < rr) { a.x = v.pos.x + ox / dd * rr; a.z = v.pos.z + oz / dd * rr; }
  return false;
}
// a loose thing: it sits where it is put; sent flying, it falls, bounces once or twice and lies there
function detProp(D, mesh, x, z, r = .6, lift = 0) { const p = { m: mesh, x, y: groundAt(x, z, 30) + lift, z, lift, vx: 0, vy: 0, vz: 0, sx: 0, sz: 0, fly: false, r, gone: false, st: {} }; mesh.position.set(x, p.y, z); G.scene.add(mesh); D.props.push(p); return p; }
function detFling(p, vx, vy, vz) { p.fly = true; p.vx = vx; p.vy = vy; p.vz = vz; p.sx = rand(-8, 8); p.sz = rand(-8, 8); }
function detPropStep(p, dt) {
  if (p.gone) return;
  if (p.fly) {
    p.vy -= PH.G * G.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.m.rotation.x += p.sx * dt; p.m.rotation.z += p.sz * dt;
    const g = groundAt(p.x, p.z, p.y + 1) + p.r * .5;
    if (p.y < g) { p.y = g; if (p.vy < -3) { p.vy *= -.4; p.vx *= .6; p.vz *= .6; p.sx *= .5; p.sz *= .5; } else { p.fly = false; p.vy = 0; } }
  }
  p.m.position.set(p.x, p.y, p.z);
}
// the player's vehicle against a loose thing: the speed it was hit at (0: not touched)
function detVehProp(p, pad = 0) {
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null; if (!v || p.gone || p.fly || Math.abs(v.pos.y - p.y) > 3) return 0;
  const d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z); return d < v.def.w / 2 + p.r + pad ? Math.max(.01, v.speed) : 0;
}
const detNear = (x, z) => { const P = G.player, c = P.state === 'drive' && P.vehicle ? P.vehicle.pos : P.pos; return Math.hypot(c.x - x, c.z - z); };
const detSpeed = () => { const P = G.player; return P.state === 'drive' && P.vehicle ? P.vehicle.speed : P.hspeed || 0; };
const detFoot = () => G.player.state === 'walk';
// waited: the player has been stopped close by for `need` seconds
function detWait(D, dt, x, z, dist, need) { if (detNear(x, z) < dist && detSpeed() < 1.3) D.st.wait = (D.st.wait || 0) + dt; return D.st.wait >= need; }
function detSay(a, text) { worldPop(V3(a.x, a.y + 2.4 * (a.sc || 1), a.z), esc(text), 'stunt', 1.8, .8); }
// ---------- the detours ----------
function duckMesh(big) {
  const g = new T.Group(), s = big ? 1.7 : 1, c = big ? 0xf4f1e8 : 0xffd23f;
  dmesh(g, sphereGeo(10), c, 0, .2 * s, 0, .2 * s, .17 * s, .27 * s); dmesh(g, sphereGeo(8), c, 0, .42 * s, .16 * s, .12 * s); dmesh(g, coneGeo(6), 0xff8a1f, 0, .4 * s, .3 * s, .05 * s, .1 * s, .05 * s, Math.PI / 2);
  return g;
}
function gnomeMesh(gold) {
  const g = new T.Group(), body = gold ? 0xffcc33 : pick([0x3aa0ff, 0x4cc95a, 0x7b5cff]);
  dmesh(g, cylGeo(10, .7), body, 0, .28, 0, .24, .56, .24); dmesh(g, sphereGeo(8), gold ? 0xffe27a : 0xf1c9a5, 0, .66, 0, .17); dmesh(g, coneGeo(8), gold ? 0xffb300 : 0xe0464e, 0, 1.02, 0, .2, .6, .2); dmesh(g, sphereGeo(6), 0xffffff, 0, .56, .12, .13, .16, .08);
  return g;
}
function pramMesh() {
  const g = new T.Group();
  dmesh(g, roundedBox(.7, .45, 1, .12, 1), 0xbfe3ff, 0, .75, 0); dmesh(g, sphereGeo(10), 0x8fc7f0, 0, .98, -.2, .38, .34, .36); dmesh(g, BX, 0x555b6e, 0, 1.15, -.62, .6, .05, .05); dmesh(g, BX, 0x555b6e, 0, .95, -.58, .05, .4, .05);
  for (const [x, z] of [[-.36, .32], [.36, .32], [-.36, -.32], [.36, -.32]]) dmesh(g, cylGeo(10), 0x2b2d42, x, .2, z, .2, .08, .2, 0, 0, Math.PI / 2);
  return g;
}
const DETOURS = [
  { id: 'granny', icon: '👵', name: 'Slow crossing', sub: 'Mrs Pemberton is crossing the road. Very. Slowly.',
    setup(D) {
      const side = pick([-1, 1]), [x, z] = D.at(0, -7.2 * side), a = detActor(D, { o: 'o_classic', h: 'h_none', a: 'a_none', sk: randi(0, SKINS.length - 1) }, x, z, D.yawAcross(side), .84);
      const bun = dmesh(a.rig.p.hat, sphereGeo(8), 0xd9dbe4, 0, .02, -.12, .2), hair = dmesh(a.rig.p.hat, sphereGeo(10), 0xd9dbe4, 0, -.12, -.02, .42, .3, .4), cane = dmesh(a.rig.p.armR, cylGeo(6), 0x7a5230, 0, -.85, .12, .03, .8, .03);
      a.extra.push(bun, hair, cane); D.st = { side, honks: 0, panic: 0, p: -7.2 }; D.mark = a;
    },
    honk(D) { const a = D.actors[0], s = D.st; if (a.rag || detNear(a.x, a.z) > 24) return; s.honks++; s.panic = 2.6; detSay(a, pick(['Well I never!', 'In MY day we walked.', 'I am WALKING here.', 'Hold your horses, dear.']));
      if (s.honks === 3) { const P = G.player, v = P.vehicle || P, bag = dmesh(new T.Group(), roundedBox(.4, .34, .16, .05, 1), 0x8a2b3a, 0, 0, 0), pr = detProp(D, bag.parent, a.x, a.z, .3, 1.3), dx = v.pos.x - a.x, dz = v.pos.z - a.z; detFling(pr, dx / .7, 6, dz / .7); s.bagT = .7; } },
    step(D, dt) {
      const a = D.actors[0], s = D.st;
      if (a.rag) { if (!D.ended) detEnd(D, a.rag.dead ? 'shot' : 'hit'); return; }
      if (D.ended) { a.sp = 0; detActorDraw(a, dt); return; }
      if (s.bagT > 0 && (s.bagT -= dt) <= 0) { shake(.45); sfx('bonk'); comboAdd('HANDBAGGED', 120); }
      const escort = detFoot() && detNear(a.x, a.z) < 2.4;
      if (escort && !s.escort) { s.escort = true; detSay(a, 'Oh, thank you, Kevin.'); }
      if (!s.waved && detWait(D, dt, a.x, a.z, 26, 4)) { s.waved = true; a.rig.wave = 1.6; detSay(a, 'Thank you, dear!'); }
      if (s.panic > 0) s.panic -= dt;
      a.sp = escort ? 1.5 : s.panic > 0 ? 1.9 : s.waved ? 1 : .42;
      s.p += a.sp * dt; const [x, z] = D.at(0, s.p * s.side); a.x = x; a.z = z;
      if (detVehHit(a)) return;
      detActorDraw(a, dt, { sad: s.panic > 0 });
      a.rig.p.body.rotation.x = .28;
      if (s.p >= 7.2) detEnd(D, s.escort ? 'escort' : s.honks ? 'honked' : s.waved ? 'patient' : 'crossed');
    },
    out: { patient: { t: 'PATIENCE OF A SAINT', s: 'She gave you a boiled sweet from 1987.', kar: 8, cash: 25 }, escort: { t: 'ESCORT SERVICE', s: 'She pressed some money into your hand and called you Kevin.', kar: 15, cash: 60 },
      honked: { t: 'HONKED AT A PENSIONER', s: 'She is writing a letter to the council. In ink.', kar: -3 }, crossed: { t: 'SHE MADE IT', s: 'No thanks to you.', kar: 0 },
      hit: { t: 'GRANNY BOWLING', s: 'She has survived worse. Her bridge club will hear of this.', kar: -18, combo: ['GRANNY BOWLING', 300], heat: 2, why: 'You ran over a pensioner' },
      shot: { t: 'WHAT IS WRONG WITH YOU', s: 'The whole street saw that.', kar: -30, heat: 3, why: 'You shot a pensioner' } } },
  { id: 'ducks', icon: '🦆', name: 'Duck crossing', sub: 'A family of ducks is crossing. All seven of them.',
    setup(D) { const side = pick([-1, 1]); D.st = { side, lead: -8, honks: 0, hit: 0, scat: 0 }; for (let i = 0; i < 7; i++) { const [x, z] = D.at(0, (-8 - i * .75) * side), p = detProp(D, duckMesh(i === 0), x, z, i ? .25 : .4); p.st = { ox: 0, oz: 0, tx: 0, tz: 0 }; } D.mark = D.props[0]; },
    honk(D) { const s = D.st; if (detNear(D.c.x, D.c.z) > 26 || D.ended) return; s.honks++; s.scat = 3; sfx('squeak', { p: 1.6 }); for (const p of D.props) { p.st.tx = rand(-4, 4); p.st.tz = rand(-4, 4); } },
    step(D, dt) {
      const s = D.st, t = G.clock, P = G.player;
      if (s.scat > 0) { s.scat -= dt; if (s.scat <= 0) for (const p of D.props) p.st.tx = p.st.tz = 0; }
      if (!D.ended && !s.waved && detWait(D, dt, D.c.x, D.c.z, 26, 3.5)) { s.waved = true; sfx('squeak', { p: 1.2 }); worldPop(V3(D.props[0].x, D.props[0].y + 1.4, D.props[0].z), 'Quack.', 'stunt', 1.6, .6); }
      if (!D.ended) s.lead += (s.scat > 0 ? .25 : s.waved ? 1.7 : 1.1) * dt;
      D.props.forEach((p, i) => {
        if (p.gone) return;
        if (!p.fly && !p.st.down) {
          p.st.ox = damp(p.st.ox, p.st.tx, 3, dt); p.st.oz = damp(p.st.oz, p.st.tz, 3, dt);
          const [ax, az] = D.at(p.st.oz, (s.lead - i * .75 + p.st.ox) * s.side); p.x = ax; p.z = az;
          p.y = groundAt(p.x, p.z, p.y + 1) + Math.abs(Math.sin(t * 9 + i)) * .05; p.m.rotation.set(0, D.yawAcross(s.side), Math.sin(t * 10 + i) * .22);
          const hit = detVehProp(p); if (hit > 3) { const v = P.vehicle; detFling(p, v.vel.x * .7 + rand(-2, 2), 5 + hit * .3, v.vel.z * .7 + rand(-2, 2)); p.st.down = true; s.hit++; sfx('squeak', { pos: V3(p.x, p.y, p.z), p: rand(1.3, 1.9) }); puff(V3(p.x, p.y + .3, p.z), 8, i ? 0xffe27a : 0xffffff, { sp: 2.5 }); if (!D.ended) { detEnd(D, 'hit'); s.revenge = D.props[0].st.down ? 0 : 18; } }
        }
        detPropStep(p, dt);
      });
      // their mother has seen your number plate: she rides your roof and pecks
      if (s.revenge > 0) { s.revenge -= dt; D.hold = s.revenge > 0; const m = D.props[0], v = P.vehicle || G.myVehicle, tgt = P.state === 'drive' && v ? v.pos : P.pos, h = P.state === 'drive' && v ? v.def.h + .1 : 2;
        m.x = damp(m.x, tgt.x, 6, dt); m.z = damp(m.z, tgt.z, 6, dt); m.y = damp(m.y, tgt.y + h + Math.abs(Math.sin(t * 12)) * .25, 8, dt); m.m.position.set(m.x, m.y, m.z); m.m.rotation.set(Math.sin(t * 12) * .5, t * 3, 0);
        if ((s.peck = (s.peck || 0) - dt) < 0) { s.peck = rand(.45, .9); sfx('squeak', { p: rand(1.5, 2) }); shake(.07); if (Math.random() < .35) worldPop(V3(m.x, m.y + .6, m.z), pick(['PECK', 'PECK!', 'QUACK!']), 'stunt', .7, .6); } }
      if (!D.ended && s.lead - 6 * .75 > 8.2) detEnd(D, s.honks ? 'scatter' : s.waved ? 'patient' : 'crossed');
    },
    out: { patient: { t: 'DUCK DIPLOMACY', s: 'Seven approving quacks.', kar: 6, cash: 15 }, scatter: { t: 'YOU HONKED AT DUCKLINGS', s: 'They are fine. They are also everywhere now.', kar: -2 },
      hit: { t: 'FOWL PLAY', s: 'Their mother has seen your number plate.', kar: -12, combo: ['FOWL PLAY', 180] }, crossed: null } },
  { id: 'trolley', icon: '🛒', name: 'The trolley problem', sub: 'A runaway trolley. Five gnomes. One lever (bump it or honk at it).',
    setup(D) {
      D.st = { pulled: false, mine: 0, lane: -3, go: false };
      for (let i = 0; i < 5; i++) { const [x, z] = D.at(6 + (i % 2) * 1.1 + i * .5, -3 + (i - 2) * .55); detProp(D, gnomeMesh(false), x, z, .35); }
      { const [x, z] = D.at(7, 3); detProp(D, gnomeMesh(true), x, z, .35); }
      { const [x, z] = D.at(40, -3); const p = detProp(D, hazardMesh('cart'), x, z, 1); p.m.scale.setScalar(.9); D.st.cart = p; D.st.along = 40; }
      { const g = new T.Group(); dmesh(g, cylGeo(8), 0x555b6e, 0, .15, 0, .35, .3, .35); const arm = new T.Group(); arm.position.y = .3; dmesh(arm, cylGeo(6), 0xd9dbe4, 0, .7, 0, .06, 1.4, .06); dmesh(arm, sphereGeo(10), 0xe0464e, 0, 1.45, 0, .22); arm.rotation.z = -.6; g.add(arm); const [x, z] = D.at(20, 7.4); const p = detProp(D, g, x, z, .5); D.st.lever = p; D.st.arm = arm; D.mark = p; }
    },
    pull(D) { const s = D.st; if (s.pulled || D.ended) return; s.pulled = true; s.lane = 3; sfx('door'); sfx('pop', { p: .7 }); worldPop(V3(s.lever.x, s.lever.y + 2.4, s.lever.z), 'CLUNK', 'stunt', 1.2, .8); },
    honk(D) { if (detNear(D.st.lever.x, D.st.lever.z) < 16) this.pull(D); },
    step(D, dt) {
      const s = D.st, c = s.cart, P = G.player;
      s.arm.rotation.z = damp(s.arm.rotation.z, s.pulled ? .6 : -.6, 9, dt);
      if (!s.go && detNear(D.c.x, D.c.z) < 62) s.go = true;
      if (!s.pulled && (detNear(s.lever.x, s.lever.z) < (detFoot() ? 1.8 : 2.6))) this.pull(D);
      if (!D.ended && s.go && !c.fly) {
        s.along -= 3.3 * dt; s.across = damp(s.across === undefined ? -3 : s.across, s.along > 19 ? -3 : s.lane, 3, dt);
        const [x, z] = D.at(s.along, s.across); c.x = x; c.z = z; c.y = groundAt(x, z, c.y + 1); c.m.rotation.y = (D.ax ? Math.PI / 2 : 0) + (D.dir > 0 ? Math.PI : 0); c.st.wob = (c.st.wob || 0) + dt * 14; c.m.rotation.z = Math.sin(c.st.wob) * .05;
        const hit = detVehProp(c, .2);
        if (hit) { const v = P.vehicle; detFling(c, v.vel.x * .5 + rand(-1, 1), 4 + hit * .2, v.vel.z * .5 + rand(-1, 1)); v.crash(7); detEnd(D, s.mine >= 3 ? 'mine' : 'hero'); }
        else if (s.along <= 8.2) { for (let i = 0; i < 6; i++) { const g = D.props[i], on = i < 5 ? s.lane < 0 : s.lane > 0; if (on && !g.st.down) { g.st.down = true; detFling(g, rand(-3, 3), rand(5, 8), rand(-3, 3)); } } sfx('glass', { pos: V3(c.x, c.y, c.z) }); detFling(c, rand(-1, 1), 3, rand(-1, 1)); detEnd(D, s.mine ? 'mine' : s.pulled ? 'one' : 'five'); }
      }
      for (let i = 0; i < 6; i++) { const g = D.props[i]; if (!g.st.down) { const hit = detVehProp(g); if (hit > 3) { const v = P.vehicle; g.st.down = true; s.mine++; detFling(g, v.vel.x * .6 + rand(-2, 2), 5 + hit * .25, v.vel.z * .6 + rand(-2, 2)); sfx('glass', { pos: V3(g.x, g.y, g.z), p: rand(1, 1.4) }); if (s.mine === 6 && !D.ended) detEnd(D, 'mine'); } } }
      for (const p of D.props) detPropStep(p, dt);
    },
    out: { five: { t: 'YOU DID NOTHING', s: 'Five gnomes. Philosophy says that is technically fine.', kar: -4 }, one: { t: 'YOU PULLED THE LEVER', s: 'One golden gnome. His lawyer will be in touch.', kar: 2, cash: 30 },
      hero: { t: 'THE THIRD OPTION', s: 'You stopped it with your own vehicle. Nobody had thought of that.', kar: 14, cash: 90 }, mine: { t: 'YOU HIT THEM YOURSELF', s: 'A bold reading of the problem.', kar: -8, combo: ['GNOME STRIKE', 220] } } },
  { id: 'mime', icon: '🤡', name: 'Street theatre', sub: 'A mime is trapped in an invisible box. In your lane.',
    setup(D) { const [x, z] = D.at(0, 0), a = detActor(D, { o: 'o_pjs', h: 'h_top', a: 'a_none', sk: 0 }, x, z, D.yawAlong(-1)); D.st = { cracked: false, box: 2.3 }; D.mark = a; },
    honk(D) { const a = D.actors[0]; if (!a.rag && detNear(a.x, a.z) < 22) { detSay(a, '…'); a.st.ears = 1.5; } },
    shot(D, a) { const s = D.st; if (s.cracked) return false; s.cracked = true; sfx('glass', { pos: V3(a.x, a.y + 1, a.z) }); puff(V3(a.x, a.y + 1.2, a.z + 0), 10, 0xdff6ff, { sp: 3 }); worldPop(V3(a.x, a.y + 2.6, a.z), 'THE BOX WAS REAL', 'stunt', 1.6, 1); return true; },
    step(D, dt) {
      const a = D.actors[0], s = D.st, P = G.player, t = G.clock;
      if (a.rag) { if (!D.ended || D.ended === 'box') { D.ended = null; detEnd(D, a.rag.dead ? 'shot' : 'hit'); } return; }
      const v = P.state === 'drive' ? P.vehicle : null;
      if (!s.cracked) {
        const c = v ? v.pos : P.pos, dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 1, r = s.box + (v ? v.def.w / 2 : .3);
        if (d < r && Math.abs(c.y - a.y) < 3) {
          if (v && v.speed > 3) { const sp = v.speed; v.vel.x = dx / d * sp * .7; v.vel.z = dz / d * sp * .7; v.pos.x = a.x + dx / d * r; v.pos.z = a.z + dz / d * r; v.crash(9); s.cracked = true; sfx('glass', { pos: c }); puff(V3(a.x + dx / d * s.box, a.y + 1, a.z + dz / d * s.box), 12, 0xdff6ff, { sp: 3 }); comboAdd('INVISIBLE WALL', 250); if (!D.ended) detEnd(D, 'box'); }
          else { c.x = a.x + dx / d * r; c.z = a.z + dz / d * r; if (v) v.vel.multiplyScalar(.5); }
        }
      } else if (detVehHit(a)) return;
      if (!D.ended && detWait(D, dt, a.x, a.z, 22, 5)) { a.rig.wave = 2; detEnd(D, 'patient'); }
      a.sp = 0; detActorDraw(a, dt, { open: a.st.ears > 0 });
      if (a.st.ears > 0) a.st.ears -= dt;
      if (!D.ended && !(a.rig.wave > 0)) { const p = a.rig.p, k = a.st.ears > 0 ? -2.6 : -1.5; p.armL.rotation.x = k + Math.sin(t * 3) * .25; p.armR.rotation.x = k + Math.sin(t * 3 + 1.6) * .25; p.armL.rotation.z = a.st.ears > 0 ? -.5 : .5 + Math.sin(t * 2) * .3; p.armR.rotation.z = a.st.ears > 0 ? .5 : -.5 - Math.sin(t * 2 + 1) * .3; }
    },
    out: { box: { t: 'THE BOX WAS REAL', s: 'Nobody is more surprised than the mime.', kar: 0 }, patient: { t: 'ART APPRECIATED', s: 'He mimed giving you a tip. You mimed being grateful.', kar: 4, cash: 1 },
      hit: { t: 'CURTAIN CALL', s: 'He will be miming this to the police.', kar: -12, combo: ['CURTAIN CALL', 200], heat: 2, why: 'You ran over a street performer' }, shot: { t: 'EVERYONE IS A CRITIC', s: 'The first one hit the box. The second one did not.', kar: -25, heat: 3, why: 'You shot a mime' } } },
  { id: 'lemonade', icon: '🍋', name: 'Small business', sub: 'Lemonade, $5. The stand is in the road.',
    setup(D) {
      const g = new T.Group(); dmesh(g, roundedBox(1.7, .1, .8, .04, 1), 0xf4e3b0, 0, .85, 0); for (const sx of [-.75, .75]) for (const sz of [-.3, .3]) dmesh(g, BX, 0xc9915a, sx, .42, sz, .08, .84, .08);
      dmesh(g, roundedBox(1.7, .5, .06, .04, 1), 0xffd23f, 0, 1.75, -.38); for (const sx of [-.78, .78]) dmesh(g, BX, 0xc9915a, sx, 1.4, -.38, .06, 1.1, .06); dmesh(g, cylGeo(10, .85), 0xdff6ff, .45, 1.08, 0, .14, .34, .14); for (let i = 0; i < 4; i++) dmesh(g, sphereGeo(8), 0xffe45c, -.5 + i * .2, .97, .1 * (i % 2), .09);
      const [x, z] = D.at(0, -2.6), stand = detProp(D, g, x, z, 1); g.rotation.y = D.yawAlong(-1);
      const [kx, kz] = D.at(.9, -2.6), kid = detActor(D, { o: pick(['o_classic', 'o_tropic']), h: 'h_party', a: 'a_none', sk: randi(0, SKINS.length - 1) }, kx, kz, D.yawAlong(-1), .68);
      D.st = { stand, honks: 0, off: -2.6 }; D.mark = stand;
    },
    honk(D) { const k = D.actors[0]; if (D.ended || k.rag || detNear(k.x, k.z) > 22) return; D.st.honks++; detSay(k, pick(['Rude.', 'I have a permit. Sort of.', 'FINE.'])); },
    step(D, dt) {
      const s = D.st, k = D.actors[0], st = s.stand, P = G.player, v = P.state === 'drive' ? P.vehicle : null;
      if (s.rush > 0 && G.myVehicle) { s.rush -= dt; G.myVehicle.nitro = 1; D.hold = s.rush > 0; }
      if (k.rag) { if (!D.ended) detEnd(D, 'kid'); } else {
        if (!D.ended && !st.fly) {
          const hit = detVehProp(st, .1);
          if (hit > 5) { detFling(st, v.vel.x * .6, 5 + hit * .2, v.vel.z * .6); sfx('crash', { pos: V3(st.x, st.y, st.z), v: .7 }); for (let i = 0; i < 6; i++) { const l = detProp(D, dmesh(new T.Group(), sphereGeo(8), 0xffe45c, 0, 0, 0, .1).parent, st.x, st.z, .1, 1); detFling(l, v.vel.x * .5 + rand(-4, 4), rand(5, 9), v.vel.z * .5 + rand(-4, 4)); } k.rig.wave = 3; detSay(k, 'I KNOW YOUR NUMBER PLATE'); detEnd(D, 'smash'); }
          else if (s.honks && s.off > -8.2) { s.off -= dt * 1.1; k.sp = 1.1; const [x, z] = D.at(0, s.off), [kx, kz] = D.at(.9, s.off); st.x = x; st.z = z; k.x = kx; k.z = kz; if (s.off <= -8.2) detEnd(D, 'moved'); }
          else { k.sp = 0; const near = detNear(st.x, st.z); if ((near < (detFoot() ? 3 : 6.5) && detSpeed() < 1.5 ? (s.buy = (s.buy || 0) + dt) : (s.buy = 0)) > 1) { if (S.m >= 5) { addMoney(-5); s.rush = 10; if (G.myVehicle) G.myVehicle.nitro = 1; sfx('coin'); k.rig.cheer = 2; detEnd(D, 'bought'); } else { detSay(k, 'No money, no lemonade.'); s.buy = -4; } } }
        }
        if (!k.rag && detVehHit(k)) return;
        detActorDraw(k, dt, { sad: D.ended === 'smash' });
      }
      for (const p of D.props) detPropStep(p, dt);
    },
    out: { bought: { t: 'SUGAR RUSH', s: 'Five dollars. Unlimited nitro for 10 seconds. It is mostly sugar.', kar: 5 }, moved: { t: 'RIGHT OF WAY', s: 'She moved. She also raised her prices.', kar: -1 },
      smash: { t: 'SMALL BUSINESS DESTROYED', s: 'She is seven. She knows your number plate.', kar: -9, combo: ['LEMON AID', 160] }, kid: { t: 'TOO FAR', s: 'Even for this town.', kar: -22, heat: 3, why: 'You ran over a child entrepreneur' } } },
  { id: 'glass', icon: '🪟', name: 'Careful, now', sub: 'Two movers are carrying a sheet of glass across the road.',
    setup(D) {
      const side = pick([-1, 1]), look = () => ({ o: 'o_classic', h: 'h_hard', a: 'a_none', sk: randi(0, SKINS.length - 1) });
      const pane = new T.Mesh(BX, new T.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: .38, depthWrite: false })); pane.scale.set(D.ax ? .05 : 3, 1.7, D.ax ? 3 : .05);
      D.st = { side, p: -8.5, honks: 0, pane: detProp(D, pane, D.c.x, D.c.z, 1.5, 1.25), broke: false };
      for (const o of [-1.6, 1.6]) { const [x, z] = D.at(0, (-8.5 + o) * side); detActor(D, look(), x, z, D.yawAcross(side)); } D.mark = D.actors[0];
    },
    smash(D, key, vel) { const s = D.st, p = s.pane; if (s.broke) return; s.broke = true; p.gone = true; p.m.visible = false; sfx('glass', { pos: V3(p.x, p.y, p.z), v: 1 }); sfx('crash', { pos: V3(p.x, p.y, p.z), v: .5 });
      for (let i = 0; i < Math.round(26 * G.quality.parts) + 6; i++) spawnFX(FX.puff, { x: p.x + rand(-1.4, 1.4) * (D.ax ? 0 : 1), y: p.y + rand(-.8, .8), z: p.z + rand(-1.4, 1.4) * (D.ax ? 1 : 0), vx: (vel ? vel.x * .5 : 0) + rand(-2, 2), vy: rand(1, 5), vz: (vel ? vel.z * .5 : 0) + rand(-2, 2), life: rand(.7, 1.3), s: rand(.06, .12), g: -16, drag: .4, col: pick([0xdff6ff, 0xffffff, 0xbfe9ff]), grow: 0 });
      for (const a of D.actors) if (!a.rag) detSay(a, pick(['…', 'Eleven blocks.', 'I am not telling him.'])); detEnd(D, key); },
    honk(D) { if (D.ended || detNear(D.st.pane.x, D.st.pane.z) > 22) return; this.smash(D, 'honk'); },
    step(D, dt) {
      const s = D.st, P = G.player, v = P.state === 'drive' ? P.vehicle : null;
      if (!D.ended && !s.waved && detWait(D, dt, D.c.x, D.c.z, 26, 3.5)) { s.waved = true; D.actors[0].rig.wave = 1.4; }
      const sp = D.ended ? 0 : s.waved ? 1.5 : .75; if (!D.ended) s.p += sp * dt;
      D.actors.forEach((a, i) => { if (a.rag) { detActorDraw(a, dt); return; } const [x, z] = D.at(0, (s.p + (i ? 1.6 : -1.6)) * s.side); a.x = x; a.z = z; a.sp = sp; if (detVehHit(a)) { if (!s.broke) this.smash(D, 'smash', v && v.vel); return; } detActorDraw(a, dt, { carry: !s.broke, sad: s.broke }); });
      if (!s.broke) { const [x, z] = D.at(0, s.p * s.side), p = s.pane; p.x = x; p.z = z; p.y = groundAt(x, z, p.y) + 1.25; if (detVehProp(p) > 4) this.smash(D, 'smash', v.vel); }
      for (const p of D.props) detPropStep(p, dt);
      if (!D.ended && s.p > 8.5) detEnd(D, s.waved ? 'patient' : 'crossed');
    },
    out: { smash: { t: 'A CLASSIC', s: 'They had carried it eleven blocks.', kar: -5, combo: ['PANE IN THE GLASS', 250] }, honk: { t: 'THEY DROPPED IT', s: 'Technically not your fault. Technically.', kar: -2, combo: ['SECONDHAND SMASH', 120] },
      patient: { t: 'GLASS HALF FULL', s: 'Delivered intact. One of them saluted.', kar: 6, cash: 20 }, crossed: null } },
  { id: 'pram', icon: '🍼', name: 'Runaway pram', sub: 'A pram is rolling away down the road. Somebody stop it!',
    setup(D) { const [x, z] = D.at(0, -2.5), p = detProp(D, pramMesh(), x, z, .7); const [mx, mz] = D.at(-7, -2.5), m = detActor(D, { o: 'o_classic', h: 'h_none', a: 'a_scarf', sk: randi(0, SKINS.length - 1) }, mx, mz, D.yawAlong(1)); D.st = { pram: p, along: 0, mAlong: -7, sp: 5.5 }; D.mark = p; D.far = 260; },
    step(D, dt) {
      const s = D.st, p = s.pram, m = D.actors[0], P = G.player, v = P.state === 'drive' ? P.vehicle : null;
      if (!D.ended && !p.fly) {
        s.along += s.sp * dt; const [x, z] = D.at(s.along, -2.5 + Math.sin(s.along * .2) * 1.2); p.x = x; p.z = z; p.y = groundAt(x, z, p.y + 1); p.m.rotation.y = D.yawAlong(1) + Math.sin(s.along * .2) * .2;
        const hit = detVehProp(p, .1);
        if (hit) { const f = v.fwd(tmpV), rel = (v.vel.x - (D.ax ? D.dir : 0) * s.sp) * f.x + (v.vel.z - (D.ax ? 0 : D.dir) * s.sp) * f.z, ahead = ((p.x - v.pos.x) * (D.ax ? D.dir : 0) + (p.z - v.pos.z) * (D.ax ? 0 : D.dir)) < 0;
          if (ahead && v.speed < s.sp + 3) { s.sp = 0; detEnd(D, 'saved'); }
          else if (Math.abs(rel) > 6 || v.speed > 9) { detFling(p, v.vel.x * .8, 7 + v.speed * .25, v.vel.z * .8); const ham = detProp(D, dmesh(new T.Group(), sphereGeo(10), 0xf2a0a8, 0, 0, 0, .3, .22, .22).parent, p.x, p.z, .25, 1.2); detFling(ham, v.vel.x * .5 + rand(-2, 2), 10 + v.speed * .3, v.vel.z * .5 + rand(-2, 2)); sfx('crash', { pos: V3(p.x, p.y, p.z), v: .6 }); detEnd(D, 'launch'); }
          else { s.sp = Math.max(s.sp, v.speed + .5); }
        } else if (detFoot() && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 1.9) { s.sp = 0; detEnd(D, 'saved'); }
        else if (s.along > 95) { detFling(p, rand(-1, 1), 4, rand(-1, 1)); confetti(V3(p.x, p.y + 1, p.z), 20); detEnd(D, 'gone'); }
      }
      if (!m.rag) { if (!D.ended || D.ended === 'saved') { const tgt = D.ended ? s.along - 1.2 : s.along - 4; m.sp = s.mAlong < tgt - .3 ? 3.4 : 0; s.mAlong = Math.min(tgt, s.mAlong + m.sp * dt); const [x, z] = D.at(s.mAlong, -2.5); m.x = x; m.z = z; if (m.sp === 0 && D.ended === 'saved' && !(m.rig.cheer > 0) && !s.cheered) { s.cheered = true; m.rig.cheer = 3; } } else m.sp = 0; if (detVehHit(m)) return; detActorDraw(m, dt, { open: !D.ended }); if (!D.ended) { m.rig.p.armL.rotation.x = m.rig.p.armR.rotation.x = -2.8; } } else detActorDraw(m, dt);
      for (const q of D.props) detPropStep(q, dt);
    },
    out: { saved: { t: 'HERO OF THE HOUR', s: 'It contained a ham. The owner is overjoyed.', kar: 12, cash: 70 }, launch: { t: 'HAM LAUNCH', s: 'It was a ham. It is now a ham at altitude.', kar: -6, combo: ['HAM LAUNCH', 260] }, gone: { t: 'THE PRAM GOT AWAY', s: 'It was only a ham. The ham is fine.', kar: -1 } } },
  { id: 'deal', icon: '🕶', name: 'No questions', sub: 'A man in a long coat wants a box delivered. Stop beside him, or do not.',
    setup(D) { const [x, z] = D.at(0, -7.4), a = detActor(D, { o: 'o_hero', h: 'h_top', a: 'a_shades', sk: randi(0, SKINS.length - 1) }, x, z, D.yawAcross(1)); const box = dmesh(new T.Group(), roundedBox(.5, .4, .5, .05, 1), 0x4a3b2a, 0, 0, 0).parent; D.st = { box: detProp(D, box, x, z, .3, 1.3), phase: 'offer' }; D.mark = a; },
    step(D, dt) {
      const s = D.st, a = D.actors[0], P = G.player, b = s.box;
      if (a.rag && s.phase === 'offer') { s.phase = 'off'; confetti(V3(a.x, a.y + 1, a.z), 40); b.gone = true; b.m.visible = false; if (!D.ended) detEnd(D, 'hit'); }
      if (s.phase === 'offer') {
        a.sp = 0; if (Math.random() < dt * .5) a.rig.wave = 1.2; b.x = a.x; b.z = a.z; b.y = a.y + 1.25 * a.sc;
        if (detVehHit(a)) return;
        if ((detNear(a.x, a.z) < (detFoot() ? 2.6 : 8) && detSpeed() < 1.5 ? (s.t = (s.t || 0) + dt) : (s.t = 0)) > 1.1) {
          const far = W.dests.filter(d => { const q = Math.hypot(d.x - a.x, d.z - a.z); return q > 110 && q < 330 && !d.special; }), d = pick(far.length ? far : W.dests);
          s.phase = 'carry'; s.drop = d; s.left = 80; D.hold = true; D.far = 1e9; b.gone = true; b.m.visible = false; sfx('load'); detSay(a, '"No questions."'); toast('The box is in your vehicle. Take it to the purple beam. No questions.', '', '🕶');
          const beam = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 60, 14, 1, true), new T.MeshBasicMaterial({ color: 0xb04cff, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide })); beam.position.set(d.x, d.y + 30, d.z); G.scene.add(beam); s.beam = beam; D.mark = { x: d.x, y: d.y, z: d.z, label: '🕶 Drop-off' };
        }
      } else if (s.phase === 'carry') {
        s.left -= dt; const d = s.drop, P2 = P.state === 'drive' && P.vehicle ? P.vehicle.pos : P.pos;
        if (s.beam) s.beam.material.opacity = .26 + Math.sin(G.clock * 4) * .08;
        if (Math.hypot(P2.x - d.x, P2.z - d.z) < 9 && detSpeed() < 9) { const r = pick(DEAL_REVEALS); D.def.out.drop = Object.assign({ t: 'DELIVERED, NO QUESTIONS' }, r); s.phase = 'off'; D.hold = false; if (r.ducks) for (let i = 0; i < 4; i++) spawnHazard('duck', V3(d.x, d.y, d.z)); else confetti(V3(d.x, d.y + 1.5, d.z), 30); detEnd(D, 'drop'); }
        else if (s.left <= 0) { s.phase = 'off'; D.hold = false; detEnd(D, 'late'); }
      }
      if (!a.rag && s.phase !== 'offer') a.sp = 0;
      detActorDraw(a, dt);
      for (const p of D.props) detPropStep(p, dt);
    },
    clean(D) { if (D.st.beam) { G.scene.remove(D.st.beam); D.st.beam.geometry.dispose(); D.st.beam.material.dispose(); } },
    label(D) { return D.st.phase === 'carry' ? ` ${Math.max(0, Math.ceil(D.st.left))}s` : ''; },
    out: { hit: { t: 'NO DEAL', s: 'The box burst open. It was full of confetti. Suspicious confetti.', kar: -10, combo: ['DEAL BREAKER', 150] }, late: { t: 'TOO SLOW', s: 'The box started ticking, then stopped. Probably fine.', kar: 0 }, drop: null } },
  { id: 'rival', icon: '🚐', name: 'Competitor in distress', sub: 'A Turbo Totes van has broken down. Its parcels are all over the road.',
    setup(D) {
      const mdl = vehicleModel(VEH.van, 'p_flame'), [x, z] = D.at(0, -3.4), van = detProp(D, mdl.group, x, z, 1.9); mdl.group.rotation.y = D.yawAlong(1) + .25;
      const [ax, az] = D.at(-3.2, -5.6), a = detActor(D, { o: 'o_hero', h: 'h_cap', a: 'a_none', sk: 2 }, ax, az, D.yawAlong(-1));
      D.st = { van, boxes: [], stolen: 0 }; for (let i = 0; i < 3; i++) { const [bx, bz] = D.at(-2 + i * 2.6 + rand(-.5, .5), 1 + rand(-2, 3)), b = detProp(D, pkgModel('box'), bx, bz, .45, .3); b.m.rotation.y = rand(0, 3); D.st.boxes.push(b); } D.mark = van;
    },
    honk(D) { const a = D.actors[0]; if (!a.rag && !D.ended && detNear(a.x, a.z) < 20) detSay(a, pick(['Yes, very funny.', 'It is the alternator.', 'Do NOT touch my parcels.'])); },
    step(D, dt) {
      const s = D.st, a = D.actors[0], van = s.van, P = G.player, v = P.state === 'drive' ? P.vehicle : null;
      if (!van.gone && !s.fixed && Math.random() < dt * 6 * G.quality.parts) spawnFX(FX.puff, { x: van.x + rand(-.4, .4), y: van.y + 1.7, z: van.z + rand(-.4, .4), vx: rand(-.3, .3), vy: rand(1, 2), vz: rand(-.3, .3), life: rand(.8, 1.5), s: rand(.14, .24), col: pick([0x555555, 0x777777, 0x999999]), grow: .8 });
      if (!van.gone && !s.fixed) {
        const hit = detVehProp(van);
        if (hit > 8) { van.gone = true; van.m.visible = false; explodeAt(V3(van.x, van.y + 1, van.z), 5, 'det'); if (!D.ended) detEnd(D, 'ram'); }
        else if (hit) { const dx = v.pos.x - van.x, dz = v.pos.z - van.z, d = Math.hypot(dx, dz) || 1, r = v.def.w / 2 + van.r; v.pos.x = van.x + dx / d * r; v.pos.z = van.z + dz / d * r; v.vel.multiplyScalar(.5); }
        if (!D.ended && !a.rag && (detNear(van.x, van.z) < (detFoot() ? 4 : 9) && detSpeed() < 1.5 ? (s.t = (s.t || 0) + dt) : (s.t = 0)) > 1.8 && !s.stolen) { s.fixed = true; sfx('honk', { pos: V3(van.x, van.y, van.z), p: 1.2 }); puff(V3(van.x, van.y + 1, van.z), 10, 0xffffff); a.rig.cheer = 2.5; detEnd(D, 'help'); }
      }
      if (s.fixed && !van.gone) { s.drive = (s.drive || 0) + dt; if (s.drive > 2.2) { const k = Math.min(12, (s.drive - 2.2) * 5), [dx, dz] = [D.ax ? D.dir : 0, D.ax ? 0 : D.dir]; van.x += dx * k * dt; van.z += dz * k * dt; van.y = groundAt(van.x, van.z, van.y + 1); van.m.rotation.y = D.yawAlong(1); for (const b of s.boxes) if (!b.gone) { b.gone = true; b.m.visible = false; } } }
      for (const b of s.boxes) { if (b.gone || b.fly) continue; const c = P.state === 'drive' && v ? v.pos : P.pos, r = (v ? v.def.w / 2 : .4) + .7; if (!s.fixed && Math.hypot(c.x - b.x, c.z - b.z) < r && Math.abs(c.y - b.y) < 2.5) { b.gone = true; b.m.visible = false; s.stolen++; addMoney(35); if (G.run) G.run.earned += 35; karmaAdd(-4); sfx('pickup'); worldPop(V3(b.x, b.y + 1.2, b.z), '+$35 FINDERS KEEPERS', 'money', 1.4, 1.4); if (!a.rag) detSay(a, pick(['HEY!', 'That is NOT yours!', 'I am calling head office!'])); if (s.stolen === 3 && !D.ended) detEnd(D, 'steal'); } }
      if (!a.rag) { a.sp = 0; if (s.fixed && s.drive > 1.6) { a.rig.root.visible = false; } else { if (detVehHit(a)) return; if (!D.ended && Math.random() < dt * .6) a.rig.wave = 1.3; } }
      detActorDraw(a, dt, { sad: s.stolen > 0 });
      for (const p of D.props) detPropStep(p, dt);
    },
    clean(D) { for (const a of D.actors) a.rig.root.visible = true; },
    out: { help: { t: 'PROFESSIONAL COURTESY', s: 'You gave a rival a jump start. He looked suspicious the whole time.', kar: 10, cash: 40 }, steal: { t: 'FINDERS KEEPERS', s: 'His customers will be getting a very apologetic email.', kar: -2 },
      ram: { t: 'HOSTILE TAKEOVER', s: 'Market share acquired.', kar: -12, combo: ['HOSTILE TAKEOVER', 300] } } }
];
const DEAL_REVEALS = [
  { s: 'It was a birthday cake for his mum. You feel bad for assuming.', kar: 5, cash: 90 }, { s: 'It was 400 rubber ducks. Nobody will explain.', kar: 0, cash: 140, ducks: 1 },
  { s: 'It was definitely illegal. You are definitely richer.', kar: -8, cash: 260, heat: 2, why: 'A very suspicious delivery' }, { s: 'It was his tax return. He was just nervous.', kar: 3, cash: 70 }
];
// ---------- running them ----------
// a stretch of road ahead of the player, mid-block and clear of customers
function detSpot() {
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null, c = v ? v.pos : P.pos, yaw = v ? v.yaw : P.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), d = rand(58, 76);
  let best = null;
  for (const rx of W.RX) if (Math.abs(c.x - rx) < 9 && Math.abs(fz) > .7) { const z = c.z + Math.sign(fz) * d; if (z > -252 && z < 277 && !inRiver(z) && !inRiver(z - 12) && !inRiver(z + 12) && W.RZ.every(rz => Math.abs(z - rz) > 20)) best = { c: { x: rx, z }, ax: 0, dir: Math.sign(fz) }; }
  for (const rz of W.RZ) if (Math.abs(c.z - rz) < 9 && Math.abs(fx) > .7) { const x = c.x + Math.sign(fx) * d; if (x > -232 && x < 197 && W.RX.every(rx => Math.abs(x - rx) > 20)) best = { c: { x, z: rz }, ax: 1, dir: Math.sign(fx) }; }
  if (!best) return null;
  if (Math.abs(groundAt(best.c.x, best.c.z, 30) - c.y) > 6) return null;
  for (const j of activeJobs()) if (Math.hypot(j.dest.x - best.c.x, j.dest.z - best.c.z) < 22) return null;
  return best;
}
function detStart(id, spot) {
  if (DET.cur) detClean();
  spot = spot || detSpot(); if (!spot) return false;
  const pool = DETOURS.filter(d => d.id !== DET.last), def = id ? DETOURS.find(d => d.id === id) : pick(pool); if (!def) return false;
  const D = { def, c: spot.c, ax: spot.ax, dir: spot.dir, t: 0, st: {}, actors: [], props: [], ended: null, endT: 0, hold: false, mark: null, far: 130 };
  // along: metres further down the road from where the player is coming; across: metres to the side
  D.at = (along, across) => D.ax ? [D.c.x + along * D.dir, D.c.z + across] : [D.c.x + across, D.c.z + along * D.dir];
  D.yawAlong = s => D.ax ? (s * D.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (s * D.dir > 0 ? 0 : Math.PI);
  D.yawAcross = s => D.ax ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2);
  DET.cur = D; DET.last = def.id; def.setup(D);
  detBanner('DETOUR', def.icon, def.name, def.sub); sfx('event', { v: .6 });
  return true;
}
function detBanner(kick, icon, name, sub) {
  const b = $('#banner'); $('#bnIcon').textContent = icon; $('#bnName').textContent = name; $('#bnSub').textContent = sub; b.querySelector('.bn-kick').textContent = kick;
  b.hidden = false; b.classList.remove('out'); b.classList.add('detour');
  clearTimeout(showBanner.t1); clearTimeout(showBanner.t2);
  showBanner.t1 = setTimeout(() => b.classList.add('out'), 3200); showBanner.t2 = setTimeout(() => { b.hidden = true; }, 3700);
}
function detEnd(D, key) {
  if (D.ended) return; D.ended = key; D.endT = 0;
  const o = D.def.out[key]; DET.next = G.clock + rand(38, 70) * (G.mode === 'chaos' ? .6 : 1);
  if (!o) return;
  S.st.det = (S.st.det || 0) + 1;
  karmaAdd(o.kar || 0);
  if (o.cash) { addMoney(o.cash); if (G.run) G.run.earned += o.cash; }
  if (o.combo) comboAdd(o.combo[0], o.combo[1]);
  if (o.heat) addHeat(o.heat, o.why || 'Reckless driving');
  const kick = 'DETOUR' + (o.kar > 0 ? ` · 😇 +${o.kar}` : o.kar < 0 ? ` · 😈 ${o.kar}` : '') + (o.cash ? ` · +${money(o.cash)}` : '');
  detBanner(kick, D.def.icon, o.t, o.s); sfx(o.kar > 0 ? 'cheer' : o.kar < 0 ? 'lost' : 'pop'); if (o.cash) setTimeout(() => sfx('coin'), 200);
  if (S.st.det >= 10) achieve('detour');
}
function detClean() {
  const D = DET.cur; if (!D) return;
  if (D.def.clean) D.def.clean(D);
  for (const a of D.actors.slice()) detActorFree(a);
  for (const p of D.props) { G.scene.remove(p.m); }
  DET.cur = null; if (!DET.next || DET.next < G.clock) DET.next = G.clock + rand(30, 55);
}
function detReset() { detClean(); DET.next = 0; DET.kKey = ''; }
function detStep(dt) {
  karmaHud();
  if (!G.playing) return;
  const D = DET.cur, P = G.player;
  if (!D) {
    if (!DET.on) return;
    if (!DET.next) DET.next = G.clock + rand(28, 45);
    if (G.clock > DET.next && P.state === 'drive' && P.vehicle && !P.vehicle.def.fly && P.vehicle.speed > 5 && P.vehicle.grounded) { if (!detStart()) DET.next = G.clock + 2; }
    return;
  }
  D.t += dt; D.def.step(D, dt);
  if (D.ended) D.endT += dt;
  const far = detNear(D.c.x, D.c.z) > D.far;
  if ((D.ended && !D.hold && (D.endT > 9 || far)) || (!D.ended && (far && D.t > 4 || D.t > 150))) detClean();
}
// (from the HUD's marker pass) where the detour is, until it is settled
function detMarker(showAt, P) {
  const D = DET.cur; if (!D || !D.mark || (D.ended && !D.hold)) return;
  const m = D.mark, d = Math.hypot(P.pos.x - m.x, P.pos.z - m.z); if (d < 9) return;
  showAt(m.x, m.y + 3.4, m.z, (m.label || D.def.icon + ' ' + D.def.name) + (D.def.label ? D.def.label(D) : '') + ' · ' + Math.round(d) + 'm', '#b04cff', !!m.label);
}
// (from honk) the horn is a verb too
function detHonk() { const D = DET.cur; if (D && D.def.honk) D.def.honk(D); }
// (from the guns) a bullet or a punch that meets someone in a detour
function detShot(a, dir, dead) {
  const D = DET.cur; if (!D || a.rag) return;
  if (D.def.shot && D.def.shot(D, a)) return;
  if (dead) { bleed(V3(a.x, a.y + 1.2 * a.sc, a.z), dir, 12); bloodPool(a.x + dir.x * .6, a.z + dir.z * .6, rand(.7, 1)); }
  detKnock(a, V3(dir.x * (dead ? 7 : 6), dead ? 4 : 3.5, dir.z * (dead ? 7 : 6)), dead);
}
Object.assign(DD, { detour: (id, far) => { const P = G.player, c = P.state === 'drive' && P.vehicle ? P.vehicle.pos : P.pos, yaw = P.state === 'drive' && P.vehicle ? P.vehicle.yaw : P.yaw, ax = Math.abs(Math.sin(yaw)) > .7 ? 1 : 0, dir = Math.sign(ax ? Math.sin(yaw) : Math.cos(yaw)) || 1, d = far || 30; return detStart(id, { c: { x: c.x + (ax ? dir * d : 0), z: c.z + (ax ? 0 : dir * d) }, ax, dir }); },
  detState: () => DET.cur ? { id: DET.cur.def.id, ended: DET.cur.ended, t: +DET.cur.t.toFixed(1), actors: DET.cur.actors.length, props: DET.cur.props.length, st: Object.fromEntries(Object.entries(DET.cur.st).filter(([k, v]) => typeof v !== 'object')) } : null,
  vtp: (x, z, yaw) => { const v = G.myVehicle; v.pos.set(x, groundAt(x, z, 60) + .05, z); v.yaw = yaw || 0; v.vel.set(0, 0, 0); return true; }, vgo: sp => { const v = G.myVehicle, f = v.fwd(V3()); v.vel.set(f.x * sp, 0, f.z * sp); return v.speed; },
  detWho: () => DET.cur ? { a: DET.cur.actors.map(a => [+a.x.toFixed(1), +a.z.toFixed(1), a.rag ? (a.rag.dead ? 2 : 1) : 0]), p: DET.cur.props.map(p => [+p.x.toFixed(1), +p.z.toFixed(1), p.fly ? 1 : 0, p.gone ? 1 : 0]) } : null,
  detFace: (i, d) => { const a = DET.cur.actors[i || 0], P = G.player, D = DET.cur, yaw = D.yawAlong(1), k = gunOut() ? .8 : 0; d = d || 4; DD.tp(a.x - Math.sin(yaw) * d + Math.cos(yaw) * k, a.z - Math.cos(yaw) * d - Math.sin(yaw) * k); CAM.yaw = yaw; P.yaw = yaw; CAM.pitch = .22; return [P.pos.x, P.pos.z]; },
  banner: () => $('#banner').hidden ? null : [$('#banner .bn-kick').textContent, $('#bnName').textContent, $('#bnSub').textContent],
  detMark: () => DET.cur && DET.cur.mark ? [DET.cur.mark.x, DET.cur.mark.z] : null,
  camInfo: () => ({ yaw: +CAM.yaw.toFixed(2), pitch: +CAM.pitch.toFixed(2), look: [CAM.look.x, CAM.look.y, CAM.look.z].map(n => +n.toFixed(1)), dir: G.camera.getWorldDirection(V3()).toArray().map(n => +n.toFixed(2)) }),
  detEnd: key => { if (DET.cur) detEnd(DET.cur, key); return DET.cur && DET.cur.ended; }, detours: on => { DET.on = !!on; if (!on) detClean(); return DET.on; }, detHonk, detIds: () => DETOURS.map(d => d.id), karma: n => { if (n !== undefined) { S.kar = 0; karmaAdd(n); } return karma(); } });
