// Minigames: each one is a definition registered with defMG(). The engine runs the round around it:
// intro card -> 3-2-1 -> play -> results. Only the host runs update(); everyone else gets G.s and G.ents in snapshots.
const MGS = {}, MG_LIST = [];
function defMG(d) {
  d = Object.assign({ dur: 45, teams: false, shove: true, events: [], size: [24, 24], bg: ['#2a1e5c', '#4b2f8f'], actLabel: 'GRAB', solo: true }, d);
  MGS[d.id] = d; MG_LIST.push(d); return d;
}
// ---- helpers for minigame code ----
function addEnt(o) { o.id = G.entId = (G.entId || 0) + 1; G.ents.push(o); return o; }
function delEnt(e) { const i = G.ents.indexOf(e); if (i >= 0) G.ents.splice(i, 1); }
function entById(id) { return G.ents.find(e => e.id === id); }
// seconds since this round's play phase began; the same on every machine (clients follow the host's clock)
function mgTime() { return G.mgT || 0; }
function alive() { return G.players.filter(p => !p.out); }
// add round points (host). Shows a pop over the player; team games add to the team too.
function addScore(p, n, why, col) {
  if (!p || !n) return;
  if (G.doubleT > 0 && n > 0) n *= 2;
  p.rs += n;
  if (n > 0 && why !== false) pop(p.x, p.y, p.z + 2, (n > 0 ? '+' : '') + Math.round(n) + (why ? ' ' + why : ''), col || '#ffd23f', 15);
  if (p.local && n > 0) sfx('score', { gap: .06 });
  G.netDirty = true;
}
// move a player (works for remote players too: their own game is told to jump there)
function setPos(p, x, y, z = 0) {
  p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0;
  if (p.remote && G.online && G.host) netSend({ t: 'tp', to: p.id, x, y, z });
}
// players sorted by their round score, ties broken by match score
function rankRound(list = G.players) { return list.slice().sort((a, b) => (b.rs - a.rs) || (b.score - a.score)); }
function nearestPlayer(x, y, filter) { let best = null, bd = 1e9; for (const p of G.players) { if (p.out || (filter && !filter(p))) continue; const d = dist(x, y, p.x, p.y); if (d < bd) { bd = d; best = p; } } return best; }
// a walled arena: tall walls on the two far sides, low walls on the near sides so nothing hides the action
function arena(L, x, y, w, h, floor, wallCol = '#d6c9f0', o = {}) {
  L.fill(x, y, w, h, floor);
  if (o.walls === false) return;
  const th = o.wallH || 1.8;
  L.box({ x, y: y - .4, w, d: .4, h: th, col: wallCol, kind: 'wall', stripe: o.stripe });
  L.box({ x: x - .4, y: y - .4, w: .4, d: h + .4, h: th, col: wallCol, kind: 'wall', stripe: o.stripe });
  L.box({ x, y: y + h, w: w + .4, d: .4, h: o.lowH || .5, col: wallCol, kind: 'wall' });
  L.box({ x: x + w, y: y - .4, w: .4, d: h + .4, h: o.lowH || .5, col: wallCol, kind: 'wall' });
}
// spawn points in a ring or a line
function ringSpawns(L, cx_, cy_, r, n = 8) { for (let i = 0; i < n; i++) { const a = i / n * TAU + .3; L.spawns.push([cx_ + Math.cos(a) * r, cy_ + Math.sin(a) * r]); } }
function lineSpawns(L, x0, y0, dx, dy, n = 8) { for (let i = 0; i < n; i++) L.spawns.push([x0 + dx * i, y0 + dy * i]); }

// ---- the round itself ----
const ROUND = { intro: 3.2, count: 3, results: 4.2 };
function loadRound(id, seed) {
  const d = MGS[id];
  G.mg = d; G.mgT = 0; G.roam = false; G.ents = []; G.entId = 0; G.s = {}; G.events = []; G.dark = 0; G.grav = 1; G.slip = false; G.flood = false; G.doubleT = 0;
  FX.parts.length = 0; FX.pops.length = 0;
  const r = rng(seed);
  const L = newLevel(d.size[0], d.size[1], { bg: d.bg, name: d.id });
  d.build(L, r, G);
  finishLevel(L); G.level = L;
  G.players.forEach((p, i) => {
    p.rs = 0; p.out = false; p.frozen = false; p.stun = 0; p.hold = null; p.tag = ''; p.speedMul = 1; p.ctrlMul = 1; p.noJump = false; p.carried = false;
    const sp = L.spawns[i % L.spawns.length]; p.x = sp[0]; p.y = sp[1]; p.z = 0; p.vx = p.vy = p.vz = 0;
    p.face = Math.atan2(L.h / 2 - p.y, L.w / 2 - p.x);
  });
  if (d.init) d.init(G, rng(seed + 7));
  G.s.phase = 'intro'; G.s.t = ROUND.intro; G.s.time = d.dur; G.s.freeze = true;
  G.camSnap = true; G.camFixed = null; G.camFocus = null;
  S.mgp[id] = (S.mgp[id] || 0) + 1; saveSoon();
  MUSIC.play('play');
  showIntro(d);
}
// engine side of a running round, called every frame on the host
function roundUpdate(dt) {
  const s = G.s, d = G.mg; if (!d) return;
  s.t -= dt;
  if (s.phase === 'intro' && s.t <= 0) { s.phase = 'count'; s.t = ROUND.count; hideIntro(); }
  else if (s.phase === 'count') { if (s.t <= 0) { s.phase = 'play'; s.freeze = false; s.t = 0; bus.emit('go'); } }
  else if (s.phase === 'play') {
    s.time -= dt;
    if (d.update) d.update(G, dt);
    eventsTick(dt, d.events);
    if (s.time <= 10 && MUSIC.on !== 'tense' && d.music !== false) MUSIC.play('tense');
    if (s.time <= 0 || s.done) { s.phase = 'done'; s.freeze = true; s.t = ROUND.results; finishRound(); }
  } else if (s.phase === 'done' && s.t <= 0) { s.phase = 'over'; bus.emit('roundOver'); }
}
// placements -> Mayhem Points
const PLACE_PTS = [500, 360, 260, 190, 140, 110, 90, 70];
function finishRound() {
  const d = G.mg; let order = d.end ? d.end(G) : rankRound();
  const res = [];
  if (G.match && G.match.teams) {
    const tsum = [0, 0]; G.players.forEach(p => { if (p.team >= 0) tsum[p.team] += p.rs; });
    const win = tsum[0] === tsum[1] ? -1 : tsum[0] > tsum[1] ? 0 : 1;
    G.match.teamScore = G.match.teamScore || [0, 0];
    if (win >= 0) G.match.teamScore[win] += 1;
    G.players.forEach(p => { const pts = (win === -1 ? 250 : p.team === win ? 450 : 150) + Math.min(150, Math.round(p.rs)); p.score += pts; res.push({ id: p.id, pts, place: win === -1 ? 1 : p.team === win ? 1 : 2 }); });
    G.s.teamWin = win; G.s.tsum = tsum;
  } else {
    let place = 0, prev = null;
    order.forEach((p, i) => {
      if (prev === null || p.rs !== prev) place = i; prev = p.rs;
      const pts = (PLACE_PTS[place] || 60) + (G.doubleT > 0 ? 0 : 0);
      p.score += pts; res.push({ id: p.id, pts, place: place + 1 });
      if (place === 0) p.stats.mgwins++;
    });
  }
  G.s.res = res;
  G.netDirty = true;
  bus.emit('roundDone', res);
}
