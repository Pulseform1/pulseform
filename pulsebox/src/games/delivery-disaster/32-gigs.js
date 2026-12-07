// Side gigs: other ways to earn money between deliveries. Each one starts from a glowing ring in town: stand or stop
// in the ring for a moment and it begins. Taxi Fares and the Street Race need a vehicle, Skeet Shooting needs a gun,
// the Paper Route works on foot or on wheels. Single player only (career and free roam).
const GIGS = {
  taxi: { name: 'Taxi Fares', icon: '🚕', col: 0xffd23f, css: '#ffd23f', x: 6, z: 8, veh: true, desc: 'Pick up people who wave you down and get them there fast' },
  race: { name: 'Street Race', icon: '🏁', col: 0xff6fae, css: '#ff6fae', x: -44, z: 8, veh: true, desc: 'Drive through every checkpoint against the clock' },
  skeet: { name: 'Skeet Shooting', icon: '🎯', col: 0xff8a1f, css: '#ff8a1f', x: 74, z: 30, gun: true, desc: 'Shoot the clay discs out of the sky' },
  paper: { name: 'Paper Route', icon: '🗞', col: 0x3aa0ff, css: '#3aa0ff', x: -74, z: -2.7, desc: 'Press F to toss a newspaper to each marked house' }
};
const GIG = { on: null, starts: [], holdT: 0, holdId: null, block: null, beam: null, discs: [], el: null, targets: [] };
const gigsAllowed = () => !NET.active && (G.mode === 'career' || G.mode === 'free') && G.playing;
const gigPos = () => { const P = G.player; return P.state === 'drive' ? P.vehicle.pos : P.pos; };

function initGigs() {
  const ringGeo = new T.RingGeometry(3.2, 4, 40).rotateX(-Math.PI / 2), colGeo = new T.CylinderGeometry(3.6, 3.6, 2.6, 32, 1, true);
  for (const [id, g] of Object.entries(GIGS)) {
    const y = groundAt(g.x, g.z, 6), grp = new T.Group(), mat = new T.MeshBasicMaterial({ color: g.col, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide, fog: false });
    const ring = new T.Mesh(ringGeo, mat); ring.position.y = .12; grp.add(ring);
    const col = new T.Mesh(colGeo, mat.clone()); col.material.opacity = .18; col.position.y = 1.3; grp.add(col);
    const tex = canvasTex(256, 96, (c, w, h) => { c.fillStyle = 'rgba(29,35,71,.85)'; c.beginPath(); c.roundRect ? c.roundRect(4, 8, w - 8, h - 16, 30) : c.rect(4, 8, w - 8, h - 16); c.fill(); c.fillStyle = g.css; c.font = '700 34px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g.icon + ' ' + g.name, w / 2, h / 2 + 2); });
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false, fog: false })); sp.scale.set(6, 2.25, 1); sp.position.y = 4.4; grp.add(sp);
    grp.position.set(g.x, y, g.z); G.scene.add(grp);
    GIG.starts.push({ id, g, grp, ring, col, y });
  }
  const bm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false, side: T.DoubleSide, fog: false });
  GIG.beam = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 120, 16, 1, true), bm); GIG.beam.visible = false; G.scene.add(GIG.beam);
  GIG.el = document.createElement('div'); GIG.el.id = 'hGig'; GIG.el.hidden = true; $('#hTopC').appendChild(GIG.el);
}
function gigReset() {
  if (GIG.on) gigEnd(null);
  GIG.holdT = 0; GIG.holdId = null; GIG.block = null;
}
function gigBeam(x, z, col) {
  GIG.beam.visible = x !== undefined; if (x === undefined) return;
  GIG.beam.position.set(x, groundAt(x, z, 40) + 60, z); GIG.beam.material.color.set(col);
}
// the HUD card while a gig is running
function gigHud(text) {
  const el = GIG.el; if (!el) return;
  if (!text) { el.hidden = true; el._t = ''; return; }
  el.hidden = false; if (el._t !== text) { el._t = text; el.innerHTML = text; }
}
const secs = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function gigPay(n, why, at) {
  n = Math.round(n); if (n <= 0) return;
  addMoney(n); addXP(Math.round(n / 4)); if (G.run) G.run.earned += n;
  worldPop((at || gigPos()).clone().add(V3(0, 3, 0)), `+$${fmt(n)} <small>${esc(why)}</small>`, 'good');
  S.st.gigCash = (S.st.gigCash || 0) + n; saveSoon();
}

function gigStep(dt) {
  if (!GIG.starts.length) return;
  const P = G.player, ok = P && gigsAllowed(), t = G.clock;
  for (const s of GIG.starts) {
    s.grp.visible = ok && !GIG.on;
    if (!s.grp.visible) continue;
    s.ring.scale.setScalar(1 + Math.sin(t * 3 + s.g.x) * .05); s.col.material.opacity = .14 + Math.sin(t * 2) * .05;
  }
  if (!ok) { if (GIG.on) gigEnd(null); return; }
  if (GIG.on) { GIG.on.step(dt); return; }
  gigHud('');
  // starting: stand or stop inside a ring
  const p = gigPos(), sp = P.state === 'drive' ? Math.abs(P.vehicle.speed) : P.hspeed || 0;
  let inside = null;
  for (const s of GIG.starts) if (Math.hypot(p.x - s.g.x, p.z - s.g.z) < 4 && Math.abs(p.y - s.y) < 3) inside = s;
  if (!inside) { GIG.block = null; GIG.holdT = 0; return; }
  if (GIG.block === inside.id) return;
  const g = inside.g;
  if (g.veh && (P.state !== 'drive' || P.vehicle.def.fly)) { P.prompts.push(['🚗', `${g.icon} ${g.name}: drive in here with a vehicle`]); return; }
  if (g.gun && !(S.gun && GUN[S.gun])) { P.prompts.push(['🔫', `${g.icon} ${g.name}: buy a gun at Ka-Blam Arms first`]); return; }
  if (GIG.holdId !== inside.id) { GIG.holdId = inside.id; GIG.holdT = 0; }
  if (sp < 2.5) GIG.holdT += dt; else GIG.holdT = 0;
  P.prompts.push(['⏹', `${g.icon} ${g.name}: ${g.desc}. ${GIG.holdT > 0 ? 'Starting…' : (P.state === 'drive' ? 'Stop' : 'Stand still') + ' here to start'}`]);
  if (GIG.holdT > 1.2) { GIG.holdT = 0; GIG.block = inside.id; gigStart(inside.id); }
}
function gigStart(id) {
  const P = G.player, g = GIGS[id], fn = { taxi: taxiGig, race: raceGig, skeet: skeetGig, paper: paperGig }[id];
  GIG.on = Object.assign(fn(), { id, g, t: 0 });
  sfx('ach'); toast(`${g.icon} ${g.name} started!`, 'good', g.icon);
  S.st.gigs = (S.st.gigs || 0) + 1; saveSoon();
  if (P.state === 'walk' && id === 'skeet' && S.hol) { S.hol = false; }
}
function gigEnd(msg, cls) {
  const o = GIG.on; if (!o) return;
  if (o.cleanup) o.cleanup();
  GIG.on = null; gigBeam(); gigHud('');
  if (msg) { toast(msg, cls || 'good', o.g.icon); sfx(cls === 'bad' ? 'bonk' : 'ach'); }
}

// ---------- taxi fares: five fares in a row ----------
function taxiGig() {
  const o = { fare: 0, stage: 'find', hail: null, drop: null, limit: 0, left: 0, total: 0, outT: 0 };
  const next = () => {
    o.fare++; o.stage = 'find';
    const p = gigPos(); let c = null;
    for (let k = 0; k < 40; k++) { c = randomCorner(); const d = Math.hypot(c[0] - p.x, c[1] - p.z); if (d > 50 && d < 200 && !inRiver(c[1])) break; }
    o.hail = { x: c[0], z: c[1], who: customerName() }; o.limit = 90; o.left = 90;
    gigBeam(o.hail.x, o.hail.z, 0xffd23f);
  };
  next();
  o.step = dt => {
    const P = G.player;
    if (P.state !== 'drive') { o.outT += dt; if (o.outT > 15) { gigEnd(`Taxi shift over: ${o.fare - 1} fare${o.fare === 2 ? '' : 's'}, $${fmt(o.total)} earned`); return; } }
    else o.outT = 0;
    o.left -= dt;
    const v = P.vehicle, p = gigPos(), sp = v ? Math.abs(v.speed) : 9;
    if (o.stage === 'find') {
      const d = Math.hypot(p.x - o.hail.x, p.z - o.hail.z);
      if (Math.random() < dt * 1.5 && d < 120) worldPop(V3(o.hail.x, groundAt(o.hail.x, o.hail.z, 5) + 2.2, o.hail.z), '🙋 TAXI!', '', .9, 1);
      gigHud(`🚕 Fare ${o.fare}/5 · pick up ${esc(o.hail.who)} · ${Math.round(d)} m${P.state !== 'drive' ? ' · get back in!' : ''}`);
      if (o.left <= 0) { gigEnd(`${o.hail.who} gave up waiting. Taxi shift over, $${fmt(o.total)} earned`, 'bad'); return; }
      if (d < 8 && sp < 3 && P.state === 'drive') {
        sfx('door'); toast(`${o.hail.who} hopped in!`, '', '🚕');
        const ds = unlockedDests().filter(x => { const dd = Math.hypot(x.x - p.x, x.z - p.z); return dd > 120 && dd < 380 && x.kind === 'door'; });
        const dst = ds.length ? pick(ds) : pick(W.dests);
        o.drop = { x: dst.x, z: dst.z, place: dst.place, dist: Math.hypot(dst.x - p.x, dst.z - p.z) };
        o.limit = o.left = 20 + o.drop.dist / 8; o.stage = 'ride';
        gigBeam(o.drop.x, o.drop.z, 0x22c3b4);
      }
    } else {
      const d = Math.hypot(p.x - o.drop.x, p.z - o.drop.z);
      gigHud(`🚕 Fare ${o.fare}/5 · to ${esc(o.drop.place)} · ${Math.round(d)} m · <b class="${o.left < 10 ? 'bad' : ''}">${secs(o.left)}</b>`);
      if (d < 12 && sp < 3 && P.state === 'drive') {
        const fast = clamp(o.left / o.limit, 0, 1), pay = 60 + o.drop.dist * .45 + fast * 90;
        o.total += Math.round(pay); gigPay(pay, fast > .4 ? 'fare + speedy tip' : 'fare');
        sfx('coin');
        if (o.fare >= 5) { const b = 200; o.total += b; gigPay(b, 'full shift bonus'); gigEnd(`Taxi shift done! 5 fares, $${fmt(o.total)} earned`); return; }
        next(); return;
      }
      if (o.left <= 0) {
        const pay = 25 + o.drop.dist * .1; o.total += Math.round(pay); gigPay(pay, 'late fare, no tip');
        if (o.fare >= 5) { gigEnd(`Taxi shift done, $${fmt(o.total)} earned`); return; }
        toast('Too slow! Your passenger paid a little and walked off.', 'bad', '🚕'); next();
      }
    }
  };
  return o;
}

// ---------- street race: checkpoints along the roads ----------
const RACE_ENDS = [[205, -260], [-240, 285], [205, 285], [-240, -260], [120, -180], [-150, 220]];
function raceGig() {
  const s = GIGS.race, p = gigPos();
  let end = pick(RACE_ENDS.filter(e => Math.hypot(e[0] - p.x, e[1] - p.z) > 200));
  const wp = roadPath(s.x, s.z, end[0], end[1]), cps = [];
  let lx = s.x, lz = s.z, acc = 0, len = 0;
  for (const w of wp) { const d = Math.hypot(w[0] - lx, w[1] - lz); acc += d; len += d; lx = w[0]; lz = w[1]; if (acc > 55) { cps.push({ x: w[0], z: w[1] }); acc = 0; } }
  const last = wp[wp.length - 1]; if (!cps.length || Math.hypot(cps[cps.length - 1].x - last[0], cps[cps.length - 1].z - last[1]) > 15) cps.push({ x: last[0], z: last[1] });
  const par = len / 15;
  const mat = new T.MeshBasicMaterial({ color: 0xff6fae, transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide, fog: false });
  const geo = new T.TorusGeometry(5, .35, 8, 32);
  for (const c of cps) { c.m = new T.Mesh(geo, mat); c.m.position.set(c.x, groundAt(c.x, c.z, 20) + 4, c.z); G.scene.add(c.m); }
  const o = { cps, i: 0, par, outT: 0, cd: 3 };
  const aim = () => { const c = cps[o.i]; for (const [k, q] of cps.entries()) q.m.visible = k >= o.i && k < o.i + 3; const n = cps[o.i + 1] || c; c.m.lookAt(n.x === c.x && n.z === c.z ? c.m.position.clone().add(V3(0, 0, 1)) : V3(n.x, c.m.position.y, n.z)); c.m.rotateY(Math.PI / 2); gigBeam(c.x, c.z, 0xff6fae); };
  aim();
  o.cleanup = () => { for (const c of cps) G.scene.remove(c.m); geo.dispose(); mat.dispose(); };
  o.step = dt => {
    const P = G.player;
    if (o.cd > 0) { const before = Math.ceil(o.cd); o.cd -= dt; if (Math.ceil(o.cd) !== before && o.cd > 0) sfx('ui', { p: 1.2 }); if (o.cd <= 0) { sfx('ach'); worldPop(gigPos().clone().add(V3(0, 4, 0)), 'GO!', 'good'); } gigHud(`🏁 Street Race · get ready… <b>${Math.ceil(o.cd)}</b>`); return; }
    if (P.state !== 'drive') { o.outT += dt; if (o.outT > 4) { gigEnd('You left your car: race abandoned.', 'bad'); return; } } else o.outT = 0;
    o.t += dt;
    const c = cps[o.i], p = gigPos();
    c.m.rotation.z += dt;
    const medal = o.t <= par ? '🥇' : o.t <= par * 1.25 ? '🥈' : o.t <= par * 1.5 ? '🥉' : '';
    gigHud(`🏁 Checkpoint ${o.i + 1}/${cps.length} · <b>${secs(o.t)}</b> ${medal} · gold ${secs(par)}`);
    if (Math.hypot(p.x - c.x, p.z - c.z) < 8) {
      c.m.visible = false; o.i++; sfx('coin', { p: 1 + o.i * .03 });
      if (o.i >= cps.length) {
        const [pay, name] = o.t <= par ? [500, 'gold'] : o.t <= par * 1.25 ? [300, 'silver'] : o.t <= par * 1.5 ? [150, 'bronze'] : [50, 'finished'];
        gigPay(pay, `${name} · ${secs(o.t)}`); confetti(V3(p.x, p.y + 2, p.z), 40);
        if (name === 'gold') S.st.raceGold = (S.st.raceGold || 0) + 1;
        gigEnd(`Race finished in ${secs(o.t)}! ${name === 'finished' ? 'No medal this time.' : name[0].toUpperCase() + name.slice(1) + ' medal!'}`);
        return;
      }
      aim();
    }
    if (o.t > par * 3) gigEnd('Out of time: race over.', 'bad');
  };
  return o;
}

// ---------- skeet shooting: clay discs thrown into the air in front of the gun shop ----------
function skeetGig() {
  const s = GIGS.skeet, mat = new T.MeshLambertMaterial({ color: 0xff8a1f }), geo = new T.CylinderGeometry(.62, .72, .2, 16);
  const o = { thrown: 0, hits: 0, streak: 0, nextT: 1.5, total: 20, cd: 2 };
  o.cleanup = () => { for (const d of GIG.discs) G.scene.remove(d.m); GIG.discs.length = 0; geo.dispose(); mat.dispose(); };
  o.step = dt => {
    const P = G.player, p = P.pos;
    if (Math.hypot(p.x - s.x, p.z - s.z) > 30) { gigEnd(`You left the range. ${o.hits}/${o.thrown} hit.`, 'bad'); return; }
    if (o.cd > 0) { o.cd -= dt; gigHud(`🎯 Skeet Shooting · get your gun out and look up… <b>${Math.ceil(o.cd)}</b>`); return; }
    o.nextT -= dt;
    if (o.nextT <= 0 && o.thrown < o.total) {
      o.thrown++; o.nextT = rand(1.4, 2.4) - o.thrown * .03;
      // thrown up in front of wherever you are looking, crossing from one side to the other
      // (turned toward open ground when a building is in the way, so you can always see and hit them)
      G.camera.getWorldDirection(tmpV); let a0 = Math.atan2(tmpV.x, tmpV.z), aBest = a0;
      for (let k = 0; k < 8; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .5, sx = Math.sin(a), sz = Math.cos(a); if (rayFrac(p.x, p.y + 1.5, p.z, p.x + sx * 28, p.y + 1.5, p.z + sz * 28) > .99) { aBest = a; break; } }
      const fx = Math.sin(aBest), fz = Math.cos(aBest), fl = 1, ux = fx / fl, uz = fz / fl, side = Math.random() < .5 ? -1 : 1, dist = rand(16, 24), off = rand(4, 9) * side;
      const lx = p.x + ux * dist - uz * off, lz = p.z + uz * dist + ux * off, m = new T.Mesh(geo, mat), cross = -side * rand(2, 4.5);
      const d = { x: lx, y: Math.max(groundAt(lx, lz, 30), p.y) + .5, z: lz, vx: -uz * cross + ux * rand(-1, 1), vy: rand(8, 10.5), vz: ux * cross + uz * rand(-1, 1), m, spin: rand(8, 14) };
      m.position.set(d.x, d.y, d.z); G.scene.add(m); GIG.discs.push(d); sfx('whoosh', { pos: m.position, p: 1.4, v: .6 });
    }
    for (const d of GIG.discs.slice()) {
      d.vy -= 9.8 * .55 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      d.m.position.set(d.x, d.y, d.z); d.m.rotation.set(.35, d.m.rotation.y + d.spin * dt, .2);
      if (d.y < groundAt(d.x, d.z, d.y + 2) + .1) { G.scene.remove(d.m); GIG.discs.splice(GIG.discs.indexOf(d), 1); o.streak = 0; }
    }
    gigHud(`🎯 Skeet · hits <b>${o.hits}</b>/${o.thrown} of ${o.total}${o.streak > 1 ? ` · streak ×${o.streak}` : ''}`);
    if (o.thrown >= o.total && !GIG.discs.length) {
      let bonus = o.hits >= 18 ? 300 : o.hits >= 14 ? 150 : 0;
      if (bonus) gigPay(bonus, o.hits >= 18 ? 'sharpshooter bonus' : 'marksman bonus');
      gigEnd(`Skeet done: ${o.hits}/${o.total} hit${o.hits >= 18 ? '. Sharpshooter!' : '.'}`);
    }
  };
  return o;
}
// called by fireGun for each pellet: returns the distance to the nearest clay disc on this ray, or Infinity
function skeetRay(o, d) {
  let best = Infinity, hit = null;
  // a sphere around each disc (d is a unit vector), so steep and shallow shots count the same
  for (const c of GIG.discs) { const wx = c.x - o.x, wy = c.y - o.y, wz = c.z - o.z, b = wx * d.x + wy * d.y + wz * d.z, q = wx * wx + wy * wy + wz * wz - b * b; if (b > 0 && q < 1.15 * 1.15) { const t = b - Math.sqrt(1.15 * 1.15 - q); if (t < best) { best = t; hit = c; } } }
  GIG.rayHit = hit; return best;
}
function skeetHit(c) {
  const o = GIG.on; if (!o || o.id !== 'skeet' || !GIG.discs.includes(c)) return;
  G.scene.remove(c.m); GIG.discs.splice(GIG.discs.indexOf(c), 1);
  o.hits++; o.streak++;
  puff(V3(c.x, c.y, c.z), 10, 0xff8a1f, { sp: 4, up: 1, life: .7 }); sfx('pop', { pos: c.m.position, p: 1.2 });
  gigPay(15 + Math.min(5, o.streak - 1) * 5, o.streak > 1 ? `hit ×${o.streak}` : 'hit', V3(c.x, c.y - 2, c.z));
}
// explosive shots break discs near the blast
function skeetBlast(at, r) { for (const c of GIG.discs.slice()) if (Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z) < r + 1) skeetHit(c); }

// ---------- paper route: ten houses, toss a paper to each ----------
function paperGig() {
  const s = GIGS.paper, homes = W.dests.filter(d => d.dist === 'homes' && d.kind === 'door' && Math.hypot(d.x - s.x, d.z - s.z) < 220);
  const list = []; let cx = s.x, cz = s.z;
  while (list.length < 10 && homes.length) { let bi = 0, bd = 1e9; homes.forEach((h, i) => { const d = Math.hypot(h.x - cx, h.z - cz); if (d < bd) { bd = d; bi = i; } }); const h = homes.splice(bi, 1)[0]; list.push(h); cx = h.x; cz = h.z; }
  const mat = new T.MeshBasicMaterial({ color: 0x3aa0ff, transparent: true, opacity: .7, depthWrite: false, side: T.DoubleSide, fog: false }), geo = new T.RingGeometry(1.4, 2, 28).rotateX(-Math.PI / 2);
  const marks = list.map(h => { const m = new T.Mesh(geo, mat); m.position.set(h.x, groundAt(h.x, h.z, 6) + .15, h.z); G.scene.add(m); return { h, m, done: false }; });
  const o = { marks, left: 120, got: 0, combo: 0, papers: [] };
  o.cleanup = () => { for (const k of marks) G.scene.remove(k.m); for (const p of o.papers) G.scene.remove(p.m); geo.dispose(); mat.dispose(); };
  const nearest = () => { const p = gigPos(); let b = null, bd = 14; for (const k of marks) if (!k.done) { const d = Math.hypot(k.h.x - p.x, k.h.z - p.z); if (d < bd) { bd = d; b = k; } } return b; };
  o.near = nearest;
  o.toss = () => {
    const k = nearest(); if (!k) return false;
    const p = gigPos(), m = new T.Mesh(new T.CylinderGeometry(.12, .12, .55, 8).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: 0xf3efe2 }));
    m.position.set(p.x, p.y + 1.6, p.z); G.scene.add(m);
    o.papers.push({ m, from: m.position.clone(), to: V3(k.h.x, groundAt(k.h.x, k.h.z, 6) + .2, k.h.z), t: 0 });
    k.done = true; k.m.visible = false; o.got++; o.combo++;
    const sp = G.player.state === 'drive' ? Math.abs(G.player.vehicle.speed) : 0;
    gigPay(25 + (sp > 8 ? 10 : 0), sp > 8 ? 'drive-by toss' : 'paper delivered', k.h.x !== undefined ? V3(k.h.x, k.m.position.y, k.h.z) : null);
    sfx('whoosh', { p: 1.6, v: .5 });
    if (o.got >= marks.length) { gigPay(150, 'whole route done'); gigEnd(`Paper route done with ${secs(o.left)} to spare!`); }
    return true;
  };
  o.step = dt => {
    o.left -= dt;
    for (const pp of o.papers.slice()) { pp.t += dt * 1.6; const t = Math.min(1, pp.t); pp.m.position.lerpVectors(pp.from, pp.to, t); pp.m.position.y += Math.sin(t * Math.PI) * 2.5; pp.m.rotation.y += dt * 14; if (pp.t >= 1.6) { G.scene.remove(pp.m); o.papers.splice(o.papers.indexOf(pp), 1); } }
    const todo = marks.filter(k => !k.done), p = gigPos();
    let next = null, nd = 1e9; for (const k of todo) { const d = Math.hypot(k.h.x - p.x, k.h.z - p.z); if (d < nd) { nd = d; next = k; } }
    for (const k of todo) k.m.scale.setScalar(1 + Math.sin(G.clock * 4) * .12);
    if (next) gigBeam(next.h.x, next.h.z, 0x3aa0ff);
    gigHud(`🗞 Paper Route · ${o.got}/${marks.length} houses · <b class="${o.left < 20 ? 'bad' : ''}">${secs(o.left)}</b>`);
    if (o.left <= 0) gigEnd(`Time's up: ${o.got}/${marks.length} papers delivered.`, o.got ? 'good' : 'bad');
  };
  return o;
}
// F tosses a newspaper when a marked house is close (returns the prompt text, or '' when there is nothing to toss at)
function gigF() { const o = GIG.on; return o && o.id === 'paper' && o.near() ? 'Toss the newspaper' : ''; }
function gigToss() { const o = GIG.on; return !!(o && o.id === 'paper' && o.toss()); }

// map markers: the gig rings when idle, the current target while a gig runs
function gigMarkers(dot, big) {
  if (!GIG.starts.length || !G.player || !gigsAllowed()) return;
  if (!GIG.on) { for (const s of GIG.starts) dot(s.g.x, s.g.z, big ? 7 : 5, s.g.css, '#1d2347', 2); return; }
  const o = GIG.on;
  if (o.id === 'taxi') { const q = o.stage === 'find' ? o.hail : o.drop; dot(q.x, q.z, big ? 9 : 7, o.stage === 'find' ? '#ffd23f' : '#22c3b4', '#1d2347', 3); }
  else if (o.id === 'race') { const c = o.cps[o.i]; if (c) dot(c.x, c.z, big ? 9 : 7, '#ff6fae', '#1d2347', 3); }
  else if (o.id === 'paper') for (const k of o.marks) if (!k.done) dot(k.h.x, k.h.z, big ? 6 : 4, '#3aa0ff', '#fff', 2);
}
