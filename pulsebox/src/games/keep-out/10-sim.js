/* ---------- the simulation: fixed steps from a seed, so every device in a room sees the same run ----------
   Everything is measured in tiles. A hero stands at (x, y): x is the middle of its feet, y the ground under them,
   and y grows downwards. Row GR is the road; rows above it are open air you can build in. */
const DT = 1 / 60;
function rng32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let S = null;
const tw = k => S.T.tw === k || (S.T.tw === 'all' && (k === 'wind' || k === 'rush' || k === 'armor'));
const ev = (e, x, y, o) => { if (S.ev.length < 160) S.ev.push(Object.assign({ e, x, y }, o)); };
const BLOCKHP = { brick: 5, stone: 15, pivot: 15, dirt: 1e9 };
// gold to spend: everything earned (heroes stopped, gold piles, wave bonuses) less what the shop has taken
const gold = () => S.coins + S.bonus - S.spent;
// what the next wave holds, worked out without touching the random numbers (so it can be shown before the shop)
function nextWaveInfo() {
  const w = S.wave + 1, d = S.endless ? Math.floor((w - 1) / 8) : S.ti, T = S.endless ? TOWERS[Math.floor((w - 1) / 8) % 10] : S.T;
  return { n: Math.round((10 + Math.min(w, 16) * (4.4 + Math.min(d, 9) * .7)) * (1 + (S.cols - COLS) / 70)), kinds: T.who.slice(0, Math.min(T.who.length, 2 + Math.floor(w / 2))), boss: w % 4 === 0 };
}
function newTower(ti, seed, o = {}) {
  const r = rng32(seed), cols = o.cols || startCols(ti);
  S = { ti, T: TOWERS[ti % 10], seed, r, cols, c1: cols - 5, door: cols - 2.7, g: new Array(MAXC * ROWS).fill(null), pit: {}, traps: [], occ: {}, hp: 10, maxHp: 10, wave: 0, heroes: [], queue: [], shots: [], tick: 0, time: 0, stopped: 0, got: 0,
    perks: {}, lv: {}, learn: {}, lessons: [], coins: 0, bonus: 32, spent: 0, ev: [], pend: [], nid: 1, running: false, gust: 0, fury: false, endless: !!o.endless, nogrow: !!o.nogrow, wstop: 0, wn: 0, wgot: 0, boot: 0, hs: 1, grew: 0 };
  terrain(3, S.c1 - 2, r, ti + (o.endless ? 0 : 0));
  return S;
}
/* the land itself: steps, hills, natural pits, rock ledges over the road, pillars to hop, tunnels and floating rocks.
   lv (0 and up) says how much of it there is and which kinds. Only columns c0 to c1 are touched, and they end low so
   they join whatever is next to them. Dirt cannot be dug away, and natural pits cannot be filled in by the DIG tool. */
function terrain(c0, c1, r, lv) {
  const H = (c, h) => { for (let i = 0; i < h; i++) S.g[c * ROWS + GR - 1 - i] = { t: 'dirt', hp: 1e9 }; };
  const rock = (c, row) => { if (row > 0 && row < GR && !S.g[c * ROWS + row]) S.g[c * ROWS + row] = { t: 'dirt', hp: 1e9 }; };
  const maxH = Math.min(4, 2 + (lv >= 4 ? 1 : 0) + (lv >= 8 ? 1 : 0)), heights = [];
  let y = 0, c = c0;
  const kinds = ['flat', 'flat', 'step', 'step', 'hill'].concat(lv >= 1 ? ['float', 'float'] : [], lv >= 2 ? ['ledge', 'ledge'] : [], lv >= 3 ? ['pit', 'pit'] : [], lv >= 5 ? ['pillar'] : [], lv >= 6 ? ['tunnel'] : [], lv >= 7 ? ['cliff'] : []);
  const put = h => { if (c > c1) return; y = Math.max(0, Math.min(maxH, h)); heights[c] = y; H(c, y); c++; };
  while (c <= c1) {
    const left = c1 - c + 1, f = left <= 3 ? 'down' : kinds[Math.floor(r() * kinds.length)];
    if (f === 'down') { put(y - 1); continue; }
    if (f === 'flat') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) put(y); }
    else if (f === 'step') { put(y + (y === 0 || (r() < .55 && y < maxH) ? 1 : -1)); put(y); }
    else if (f === 'hill' && left > 7) { const top = Math.min(maxH, y + 1 + Math.floor(r() * 2)); while (y < top) put(y + 1); put(y); put(y); while (y > 0 && r() < .8) put(y - 1); }
    else if (f === 'cliff' && left > 6 && y + 2 <= maxH) { put(y); put(y + 2); put(y); put(y); }
    else if (f === 'pillar' && left > 5) { put(y); put(y + 2); put(y - 2); put(y); }
    else if (f === 'pit' && left > 6 && y === 0) { put(0); S.pit[c] = { fill: 0, plank: false, nat: true }; heights[c] = 0; c++; if (r() < .35 + lv * .03) { S.pit[c] = { fill: 0, plank: false, nat: true }; heights[c] = 0; c++; } put(0); }
    else if ((f === 'ledge' || f === 'tunnel') && left > 7) { const n = f === 'tunnel' ? 4 + Math.floor(r() * 3) : 2 + Math.floor(r() * 2), row = GR - 1 - y - (f === 'tunnel' ? 3 : 4); put(y); for (let i = 0; i < n; i++) { rock(c, row); put(y); } put(y); }
    else if (f === 'float') { const n = 2 + Math.floor(r() * 2), row = GR - 1 - y - 5 - Math.floor(r() * 2); for (let i = 0; i < n; i++) { rock(c, row); put(y); } }
    else put(y);
  }
}
/* the road grows at the gate end: everything built so far slides k columns towards the tower's side of the world
   (the tower stays at the far end), and new land is made for the columns at the gate */
// called once between waves, before the next one's cards: the same seed gives the same new land on every device
function nextRoad() { const w = S.wave + 1; return S.nogrow ? 0 : grow(GROW, rng32(S.seed * 31 + w), (S.endless ? Math.floor(w / 4) : S.ti) + Math.floor(w / 3)); }
function grow(k, r, lv) {
  k = Math.min(k, MAXC - S.cols); if (k <= 0) return 0;
  const g = new Array(MAXC * ROWS).fill(null); for (let c = 0; c < S.cols; c++) for (let rr = 0; rr < ROWS; rr++) g[(c + k) * ROWS + rr] = S.g[c * ROWS + rr]; S.g = g;
  const pit = {}; for (const c in S.pit) pit[+c + k] = S.pit[c]; S.pit = pit;
  S.occ = {}; for (const t of S.traps) { t.c += k; S.occ[t.c * ROWS + t.r] = t; }
  S.cols += k; S.c1 = S.cols - 5; S.door = S.cols - 2.7; S.grew = k;
  terrain(3, k + 1, r, lv); return k;
}
const capOf = p => p.snap ? 12 : PITCAP;   // a snapper pool holds far more
const blk = (c, r) => (c < 0 || c >= S.cols || r < 0 || r >= GR) ? null : S.g[c * ROWS + r];
function solid(c, r) {
  if (c < 0 || r < 0) return false; if (c >= S.cols - 2) return true;
  if (r >= GR) { const p = S.pit[c]; return !p || (r === GR && (p.plank || p.fill >= capOf(p))); }
  return !!S.g[c * ROWS + r];
}
const occ = (c, r) => S.occ[c * ROWS + r];
/* building */
// where a card would really go if you tapped tile (c, r): floor things drop down to the floor. Returns { c, r, ok }
function spot(k, c, r) {
  const d = TRAP[k]; c = Math.max(C0, Math.min(S.c1, c)); r = Math.max(1, Math.min(GR - 1, r));
  if (d.p === 'block' && blockCount() >= blockCap()) return { c, r, ok: false, full: 4 };
  if (d.p !== 'block' && (trapCount() >= trapCap() || kindCount(k) >= kindCap(k) || crowded(k, c))) return { c, r: d.p === 'pit' ? GR : r, ok: false, full: trapCount() >= trapCap() ? 1 : kindCount(k) >= kindCap(k) ? 2 : 3 };
  if (d.p === 'pit') { const ok = c >= 3 && c <= S.c1 - 1 && !S.pit[c] && !S.g[c * ROWS + GR - 1] && !(S.pit[c - 1] && S.pit[c - 2]) && !(S.pit[c + 1] && S.pit[c + 2]) && !(S.pit[c - 1] && S.pit[c + 1]); return { c, r: GR, ok }; }
  const free = (cc, rr) => rr >= 1 && rr < GR && !solid(cc, rr) && !occ(cc, rr);
  if (d.p === 'floor') { if (k === 'spikes' && free(c, r) && !solid(c, r + 1) && solid(c, r - 1) && blk(c, r - 1)) return { c, r, ok: true, ceil: true }; while (r < GR - 1 && free(c, r) && !solid(c, r + 1)) r++; return { c, r, ok: free(c, r) && solid(c, r + 1) }; }
  if (k === 'crusher') return { c, r, ok: free(c, r) && free(c, r + 1) };
  return { c, r, ok: free(c, r) };
}
/* wear: how many hits (or shots) a trap has in it each wave before it jams until the next wave. Stops a road
   stuffed with copies of one trap from holding for ever. Traps not listed have their own limits (uses, once a wave) */
const WEAR = { saw: 18, crusher: 12, mace: 14, firebar: 20, flame: 24, chomper: 8, tesla: 16, cloud: 12, cannon: 12, arrows: 24, ballista: 8, spring: 30, geyser: 30 };
// how many traps the road can hold: grows each wave, so you can't pile up an endless wall of them
const trapCap = () => Math.min(36, 12 + 3 * S.wave);
// and no more than a few of any one kind, so a winning road needs a mix the horde can learn to beat bit by bit
const kindCap = k => ({ saw: 4, crusher: 4, mace: 4, ballista: 4, snapper: 4 })[k] || 6;
const kindCount = k => TRAP[k].p === 'pit' ? Object.keys(S.pit).filter(c => !S.pit[c].nat && !!S.pit[c].snap === (k === 'snapper')).length : S.traps.filter(t => t.k === k).length;
// no kill boxes: only so many damaging traps can cover the same stretch of road
const HARM = { spikes: 1, ball: 1, saw: 1, bomb: 1, crusher: 1, flame: 1, cannon: 1, firebar: 1, chomper: 1, tesla: 1, boulder: 1, cloud: 1, mace: 1, arrows: 1, ballista: 1, bumper: 1 };
// every 5-column stretch the new trap would sit in may hold at most CROWD damaging traps, counting the new one
const CROWD = 3, crowded = (k, c) => { if (!HARM[k]) return false; const cols = S.traps.filter(t => HARM[t.k]).map(t => t.c); for (let s0 = c - 4; s0 <= c; s0++) if (cols.filter(x => x >= s0 && x <= s0 + 4).length + 1 > CROWD) return true; return false; };
// walls too: bricks and stone are cheap, so a maze of them is capped as well
const blockCap = () => Math.min(40, 16 + 3 * S.wave), blockCount = () => { let n = 0; for (const b of S.g) if (b && (b.t === 'brick' || b.t === 'stone')) n++; return n; };
// upgrades: each kind of trap can be raised to level 3 in the shop. Every copy of it gets harder hits, faster reloads
// and more hits in it before it jams
/* merging: a trap placed on top of one of its own kind merges into it, one level up (up to 2 merges). It uses up the piece
   but takes no extra room on the road. A trap's power is its own merges plus its kind's shop upgrades (3 levels at most) */
const mergeAt = (k, c, r) => { const t = occ(c, r); return t && t.k === k && (t.mlv || 0) < 2 ? t : null; };
const tlv = t => Math.min(3, (t.mlv || 0) + ((S.lv && S.lv[t.k]) || 0));
function mergeTrap(t) { t.mlv = (t.mlv || 0) + 1; t.wear = Math.round((WEAR[t.k] || 0) * (S.endless ? 1 : 1 + .14 * S.ti) * (1 + .5 * tlv(t))); ev('merge', t.c + .5, t.r + .5, { lv: tlv(t) + 1 }); }
const lvOf = k => (S.lv && S.lv[k]) || 0, upPrice = k => Math.round(PRICE[k] * (1.2 + .6 * lvOf(k))), canUp = k => TRAP[k].p !== 'block' && k !== 'gold' && lvOf(k) < 2;
const trapCount = () => S.traps.length + Object.keys(S.pit).filter(c => !S.pit[c].nat).length;
function fresh(t) { t.cd = 0; t.t = 0; t.off = 0; t.an = 0; t.used = false; t.uses = t.k === 'spikes' ? 10 : t.k === 'ball' ? 14 : t.k === 'bumper' ? 24 : 1; t.y = t.r; t.st = 0; t.wear = Math.round((WEAR[t.k] || 0) * (S.endless ? 1 : 1 + .14 * S.ti) * (1 + .5 * tlv(t))); if (tlv(t)) t.uses = Math.round(t.uses * (1 + .5 * tlv(t))); }
function placeTrap(k, c, r) {
  const s = spot(k, c, r); if (!s.ok) return null; c = s.c; r = s.r; const d = TRAP[k];
  if (d.p === 'pit') { S.pit[c] = { fill: 0, plank: false, snap: k === 'snapper', cd: 0 }; for (let i = 0; i < GR; i++) { const o = occ(c, i); if (o) removeTrap(o); S.g[c * ROWS + i] = S.g[c * ROWS + i] && S.g[c * ROWS + i].t !== 'dirt' ? S.g[c * ROWS + i] : null; } return S.pit[c]; }
  if (d.p === 'block') { if (blockCount() >= blockCap()) return null; S.g[c * ROWS + r] = { t: k, hp: BLOCKHP[k] }; return S.g[c * ROWS + r]; }
  const t = { id: S.nid++, k, c, r, ceil: !!s.ceil }; fresh(t); S.traps.push(t); S.occ[c * ROWS + r] = t;
  if (k === 'firebar') S.g[c * ROWS + r] = { t: 'pivot', hp: BLOCKHP.pivot };
  return t;
}
function removeTrap(t) { delete S.occ[t.c * ROWS + t.r]; if (t.k === 'firebar') S.g[t.c * ROWS + t.r] = null; const i = S.traps.indexOf(t); if (i >= 0) S.traps.splice(i, 1); }
// take away whatever is on a tile (a trap, a block, or a pit). Returns true if something went
function removeAt(c, r) {
  const t = occ(c, r); if (t) { removeTrap(t); return true; }
  const b = blk(c, r); if (b && b.t !== 'dirt') { S.g[c * ROWS + r] = null; unsupported(); return true; }
  if (r >= GR - 1 && S.pit[c] && !S.pit[c].nat) { delete S.pit[c]; return true; }
  return false;
}
// floor traps whose floor has gone, and ceiling spikes whose block has gone, fall away
function unsupported() { for (const t of S.traps.slice()) if ((TRAP[t.k].p === 'floor' && !t.ceil && !solid(t.c, t.r + 1)) || (t.ceil && !solid(t.c, t.r - 1))) { removeTrap(t); ev('break', t.c + .5, t.r + .5); } }
/* the horde */
function buildQueue() {
  const w = S.wave, d = S.endless ? Math.floor((w - 1) / 8) : S.ti, r = S.r, who = S.T.who, q = [];
  const n = Math.round((10 + Math.min(w, 16) * (4.4 + Math.min(d, 9) * .7)) * (1 + (S.cols - COLS) / 70) * (1 + Math.max(0, w - 16) * .07));
  const kinds = who.slice(0, Math.min(who.length, 2 + Math.floor(w / 2)));
  let t = 1.2;
  for (let i = 0; i < n; i++) {
    let k = kinds[Math.floor(r() * kinds.length)]; if (k !== 'walker' && k !== 'runner' && r() < .45) k = 'walker'; if (k === 'tank' && r() < .5) k = 'walker';
    q.push({ at: t, k, drop: tw('drop') && r() < .22 });
    t += tw('rush') ? (i % 6 === 5 ? 2.6 : .16) : (i % 5 === 4 ? 1.1 : .32) * (.7 + r() * .6) * Math.max(.55, 1 - w * .03);
  }
  if (w % 4 === 0) q.push({ at: t + 1.5, k: 'walker', boss: true });
  S.hs = 1 + d * .05 + Math.max(0, w - 8) * .12;
  return q;
}
function startWave() {
  S.wave++; if (S.endless) S.T = TOWERS[Math.floor((S.wave - 1) / 8) % 10];
  S.traps.forEach(fresh); for (const c in S.pit) { S.pit[c].fill = 0; S.pit[c].plank = false; S.pit[c].bites = 0; } for (const b of S.g) if (b && b.t !== 'dirt') b.hp = BLOCKHP[b.t];
  S.lessons = lessonsFor(S.wave); S.queue = buildQueue(); S.wn = S.queue.length; S.heroes = []; S.shots = []; S.time = 0; S.tick = 0; S.wstop = 0; S.wgot = 0; S.wk = {}; S.bashT = 0; S.running = true; S.fury = false; S.gust = 0; S.pend = []; S.boot = 0;
}
function spawn(q, x, y) {
  const H = HEROES[q.k], r = S.r, sc = q.boss ? 2.2 : q.k === 'tank' ? 1.35 : 1;
  const h = { id: S.nid++, k: q.k, x: x != null ? x : q.drop ? 7 + r() * Math.max(6, S.cols * .45 - 7) : .6 + r() * .5, y: y != null ? y : q.drop ? 1 : GR, vx: 0, vy: 0, w: .5 * sc, h: .95 * sc, sc, hp: Math.ceil(H.hp * S.hs * (q.boss ? 14 + S.wave * 1.5 : 1)), spd: H.v * (.9 + r() * .2) * (q.boss ? .7 : 1),
    sh: (q.k === 'shield' ? 3 : 0) + (tw('armor') ? 1 : 0) + (q.boss ? 3 : 0), gr: !q.drop, tum: 0, st: 0, fz: 0, bal: q.k === 'balloon', chute: !!q.drop, boss: !!q.boss, port: false, dis: q.k === 'disarmer', planks: q.k === 'builder' ? 2 : 0, fuse: 0,
    dec: {}, seen: {}, hit: {}, bash: 0, fl: 0, face: 1, stuck: 0, lx: 0, an: r() * 9, glue: false };
  h.max = h.hp; S.heroes.push(h); return h;
}
/* ---------- the horde learns ----------
   Every hero stopped is remembered by what stopped it (S.learn). Before each wave the horde picks lessons from its worst
   losses: the longer the tower goes on, the more lessons it can hold. A lesson is a trick heroes then use: hopping a
   kind of floor trap, jumping every pit, waiting for a flame or saw to pass, sprinting under a crusher, spreading out
   so the boot gets fewer, jumping cannonballs, and (once they are clever enough) climbing on each other over tall walls.
   It all comes from the shared simulation, so every device in a room has the same horde with the same lessons. */
const LESSON = { pit: 'jump every pit', spikes: 'hop over Spikes', bomb: 'hop over Bombs', glue: 'hop over Glue', spring: 'hop over Springs', chomper: 'hop over Chompers',
  flame: 'wait for Flame Jets to go out', crusher: 'dive out from under Crushers', geyser: 'wait out Geysers', saw: 'time the Saw', firebar: 'time the Fire Bar', boot: 'dodge the Boot',
  cannon: 'jump the cannonballs', mace: 'time the Chain Mace', arrows: 'raise shields against arrows', ballista: 'brace for Ballista bolts', ball: 'wear helmets against Spike Balls', bumper: 'brace against Bumpers', tesla: 'ground themselves against Zap Coils', cloud: 'carry umbrellas', boulder: 'brace for Boulders',
  stack: 'climb on each other over tall walls',
  // the skills a very clever horde picks up on its own, whatever stopped it
  acro: 'double jump over danger and land on their feet', dash: 'sprint through trap zones', ninja: 'dodge almost everything',
  // the top of the ladder: a horde that reads the whole road, adapts mid-wave, sabotages your chains and moves like lightning
  scout: 'read every trap on the road', live: 'learn from what kills them DURING the wave', sabo: 'sabotage traps as they pass', insane: 'move and dodge like lightning' };
// lessons that make a trap only half as bad and stop it flinging them
const TOUGH = { ball: 1, bumper: 1, tesla: 1, cloud: 1, cannon: 1, boulder: 1, arrows: 1, ballista: 1 };
// short names for the HUD
const SHORT = { pit: 'Pits', spikes: 'Spikes', bomb: 'Bombs', glue: 'Glue', spring: 'Springs', chomper: 'Chompers', flame: 'Flames', crusher: 'Crushers', geyser: 'Geysers', saw: 'Saws', firebar: 'Fire Bars', boot: 'Boot',
  cannon: 'Cannons', ball: 'Spike Balls', bumper: 'Bumpers', tesla: 'Zap Coils', cloud: 'Clouds', boulder: 'Boulders', mace: 'Maces', arrows: 'Arrows', ballista: 'Ballistas', stack: 'CLIMBING', acro: 'ACROBATICS', dash: 'DASHING', ninja: 'NINJA DODGES', scout: 'SCOUTING', live: 'ADAPTING', sabo: 'SABOTAGE', insane: 'INSANE' };
const HOP = { spikes: 1, bomb: 1, glue: 1, spring: 1, chomper: 1 }, WAIT = { flame: 1, geyser: 1, saw: 1, firebar: 1, mace: 1 };
let curTrap = null;
const SMAX = 10, smarts = w => Math.min(SMAX, Math.max(0, Math.floor(w * (!S.endless && S.ti < 2 ? .6 : .8)) + (S.endless ? Math.floor(w / 6) : Math.floor(S.ti * .6))));
function lessonsFor(w) {
  const iq = smarts(w), L = Object.entries(S.learn).filter(([k, n]) => LESSON[k] && !SKILLS[k] && n >= 2).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(a => a[0]).slice(0, iq);
  if (iq >= 3) L.push('stack'); if (iq >= 4) L.push('acro'); if (iq >= 5) L.push('dash'); if (iq >= 6) L.push('scout'); if (iq >= 7) L.push('ninja'); if (iq >= 8) L.push('live'); if (iq >= 9) L.push('sabo'); if (iq >= 10) L.push('insane'); return L;
}
const SKILLS = { stack: 1, acro: 1, dash: 1, scout: 1, ninja: 1, live: 1, sabo: 1, insane: 1 };
// a scouting horde knows every hop, wait and brace trick without having to lose heroes to each trap first
const knows = k => S.lessons.indexOf(k) >= 0 || (!SKILLS[k] && k !== 'boot' && S.lessons.indexOf('scout') >= 0 && !!(HOP[k] || WAIT[k] || TOUGH[k] || k === 'pit' || k === 'cannon' || k === 'crusher'));
function kill(h, how) {
  if (h.dead) return;
  const by = curTrap ? curTrap.k : how === 'fall' ? 'pit' : null; if (by && !h.ctl) { S.learn[by] = (S.learn[by] || 0) + 1; S.wk[by] = (S.wk[by] || 0) + 1; if (S.wk[by] === 4 && LESSON[by] && !SKILLS[by] && knows('live') && S.lessons.indexOf(by) < 0) { S.lessons.push(by); ev('learnt', h.x, h.y - 1.5, { s: by }); } } h.dead = true; S.stopped++; S.wstop++; S.coins += h.boss ? 12 : h.k === 'tank' ? 3 : 1; ev(how || 'pop', h.x, h.y - h.h / 2, { k: h.k, boss: h.boss });
  if (h.k === 'twins' && how !== 'fall' && how !== 'eat') for (let i = 0; i < 2; i++) { const c = spawn({ k: 'runner' }, h.x - i * .4, h.y - .1); c.vy = -8; c.vx = -2 + i * 4; c.tum = .4; c.gr = false; }
}
function hurt(h, d, hit, how) {
  if (h.dead) return false;
  if (curTrap && curTrap.k !== 'boot' && !h.ctl && !h.boss && knows('ninja') && S.r() < (knows('insane') ? .42 : .25)) { if (S.r() < .2) ev('trick', h.x, h.y - 1.4, { s: 'NOPE!' }); h.vy = Math.min(h.vy, -6); h.gr = false; return false; } if (h.bal) { h.bal = false; ev('bpop', h.x, h.y - 2.2); }
  if (curTrap && curTrap.k !== 'boot' && h.ivT > S.time && h.ivK !== curTrap) return false;
  if (hit && h.sh > 0) { h.sh--; ev('clang', h.x, h.y - h.h); return false; }
  if (curTrap && TOUGH[curTrap.k] && knows(curTrap.k) && !h.ctl) { d *= .5; h.brace = S.tick; }
  if (curTrap && curTrap.wear > 0) curTrap.wear--; if (curTrap && curTrap.k !== 'boot') { h.ivT = S.time + (h.boss ? .5 : .25); h.ivK = curTrap; }
  if (curTrap && curTrap.id && tlv(curTrap)) d *= 1 + .35 * tlv(curTrap);
  if (h.boss && curTrap && curTrap.k !== 'boot') d *= .7;   // champions shrug off part of every trap: stomp them!
  h.hp -= d * (1 + .3 * (S.perks.sharp || 0)); h.fl = .12; if (h.hp <= 0) { kill(h, how); return true; } return false;
}
// send a hero flying: it tumbles until it lands, and whatever it lands on gets a go at it
function fling(h, vx, vy, t) {
  if (h.dead || h.k === 'tank' || h.boss || S.fury || h.brace === S.tick) return;
  const m = (tw('ice') ? 1.5 : 1) * (S.T.tw === 'moon' ? 1.25 : 1); h.vx = vx * m; h.vy = vy; h.tum = t || .8; h.gr = false; h.bal = false; h.chute = false;
}
const hits = (h, x, y, w, hh) => !(h.x + h.w / 2 <= x || h.x - h.w / 2 >= x + w || h.y <= y || h.y - h.h >= y + hh);
function boxHit(x, y, w, hh) { const c0 = Math.floor(x - w / 2), c1 = Math.floor(x + w / 2 - .001), r0 = Math.floor(y - hh), r1 = Math.floor(y - .001); for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (solid(c, r)) return true; return false; }
const cool = (h, t, s) => { if (h.hit[t.id] > S.time) return false; h.hit[t.id] = S.time + s; return true; };
function stepTrap(t) {
  if (t.off > 0) { t.off -= DT; return; } t.t += DT; if (t.cd > 0) t.cd -= DT * (1 + .3 * tlv(t)); if (t.an > 0) t.an -= DT;
  const L = S.heroes, cx = t.c + .5, cy = t.r + .5;
  const each = (R, fn) => { for (const h of L) if (!h.dead) { const dx = h.x - cx, dy = h.y - h.h / 2 - cy; if (dx * dx + dy * dy < R * R) fn(h, dx, dy); } };
  switch (t.k) {
    case 'spikes': if (t.uses > 0) for (const h of L) if (!h.dead && !h.bal && hits(h, t.c + .1, t.ceil ? t.r : t.r + .45, .8, .55) && cool(h, t, .6)) { t.uses--; t.an = .2; ev('stab', h.x, h.y); if (!hurt(h, 2, true, 'pop')) fling(h, -2, t.ceil ? 5 : -8, .35); if (t.uses <= 0) break; } break;
    case 'ball': if (t.uses > 0) each(.78 , (h, dx, dy) => { if (t.uses > 0 && cool(h, t, .5)) { t.uses--; t.an = .2; ev('stab', h.x, h.y - h.h / 2); if (!hurt(h, 2, true, 'pop')) { const l = Math.hypot(dx, dy) || 1; fling(h, dx / l * 7, dy / l * 7 - 3, .5); } } }); break;
    case 'bumper': if (t.uses > 0) each(.85, (h, dx, dy) => { if (cool(h, t, .25)) { t.uses--; t.an = .25; ev('boing', cx, cy); if (!hurt(h, 1, true, 'pop')) { const l = Math.hypot(dx, dy) || 1; fling(h, dx / l * 12 - 2, dy / l * 12 - 4, .7); } } }); break;
    case 'saw': { const p = (t.t * .9) % 4, o = p < 2 ? p - 1 : 3 - p; t.x = cx + o * 2; for (const h of L) if (!h.dead) { const dx = h.x - t.x, dy = h.y - h.h / 2 - cy; if (dx * dx + dy * dy < .72 && cool(h, t, .4)) { ev('saw', h.x, h.y - h.h / 2); if (!hurt(h, 3, true, 'pop')) fling(h, -4, -9, .5); } } break; }
    case 'firebar': { const a = t.t * 2.1; for (let i = 1; i <= 4; i++) { const fx = cx + Math.cos(a) * i * .8, fy = cy + Math.sin(a) * i * .8; for (const h of L) if (!h.dead) { const dx = h.x - fx, dy = h.y - h.h / 2 - fy; if (dx * dx + dy * dy < .36 && cool(h, t, .6)) { ev('burn', h.x, h.y - h.h / 2); hurt(h, 2, false, 'burn'); } } } break; }
    case 'spring': for (const h of L) if (!h.dead && !h.bal && h.gr && h.tum <= 0 && Math.abs(h.x - cx) < .5 && Math.abs(h.y - (t.r + 1)) < .2) { t.an = .25; ev('boing', cx, cy); if (h.k === 'tank' || h.boss) { if (cool(h, t, 1)) hurt(h, 1, false); } else fling(h, -5.5 - S.r() * 3, -15.5, 1.1); } break;
    case 'geyser': t.on = t.t % 2.4 < 1.5; if (t.on) for (const h of L) if (!h.dead && Math.abs(h.x - cx) < .55 && h.y > t.r - 4 && h.y <= t.r + 1.05 && h.k !== 'tank' && !h.boss && cool(h, t, .5)) { ev('whoosh', cx, cy); fling(h, h.vx * .3, -17, .9); } break;
    case 'crusher': {
      if (t.st === 0) { if (t.cd <= 0) for (const h of L) if (!h.dead && Math.abs(h.x - cx) < .65 + h.w / 2 && h.y > t.r + 1) { t.st = 1; t.vy = 0; break; } }
      else if (t.st === 1) { t.vy += 70 * DT; t.y += t.vy * DT; for (const h of L) if (!h.dead && Math.abs(h.x - cx) < .5 + h.w / 2 && h.y - h.h < t.y + 1 && h.y > t.y && cool(h, t, .5)) hurt(h, 9, false, 'squash'); if (solid(t.c, Math.floor(t.y + 1))) { t.y = Math.floor(t.y + 1) - 1; t.st = 2; t.cd = .45; ev('slam', cx, t.y + 1); } }
      else if (t.st === 2) { if (t.cd <= 0) t.st = 3; } else { t.y -= 2.6 * DT; if (t.y <= t.r) { t.y = t.r; t.st = 0; t.cd = .25; } }
      break; }
    case 'tesla': if (t.cd <= 0) { let n = 0; each(3.2, h => { if (n < 3) { n++; ev('zap', cx, t.r - .4, { tx: h.x, ty: h.y - h.h / 2 }); if (!hurt(h, 2, true, 'burn')) h.st = Math.max(h.st, .35); } }); if (n) { t.cd = 1.5; t.an = .3; } } break;
    case 'chomper': if (t.cd <= 0) for (const h of L) if (!h.dead && !h.bal && Math.abs(h.x - cx) < .75 && Math.abs(h.y - h.h / 2 - cy) < .9) { t.cd = 1.3; t.an = .45; ev('chomp', cx, cy); if (h.k === 'tank' || h.boss) hurt(h, 4, true); else kill(h, 'eat'); break; } break;
    case 'cannon': if (t.cd <= 0 && L.some(h => !h.dead && h.x < cx && h.x > cx - 13 && Math.abs(h.y - (t.r + 1)) < 2)) { t.cd = 2.3; t.an = .25; S.shots.push({ k: 'ball', x: cx - .6, y: cy, vx: -11, vy: 0, n: 3, hit: {} }); ev('fire', cx - .6, cy); } break;
    case 'bomb': if (!t.used) { if (t.fz > 0) { t.fz -= DT; if (t.fz <= 0) { t.used = true; ev('boom', cx, cy); each(2.7, (h, dx, dy) => { const l = Math.hypot(dx, dy) || 1; if (!hurt(h, l < 1.5 ? 4 : 2, false, 'pop')) fling(h, dx / l * 9, -13 - (2.7 - l) * 2, 1); }); for (const o of S.traps) if (o.k === 'bomb' && !o.used && !(o.fz > 0) && Math.hypot(o.c - t.c, o.r - t.r) < 2.5) o.fz = .2; } } else each(.75, () => { if (!(t.fz > 0)) { t.fz = .4; ev('fuse', cx, cy); } }); } break;
    case 'boulder': if (!t.used && L.some(h => !h.dead && h.x < cx + .5 && h.x > cx - 4 && h.y > t.r)) { t.used = true; S.shots.push({ k: 'rock', x: cx, y: cy, vx: -2, vy: 0, n: 10, hit: {} }); ev('rumble', cx, cy); } break;
    case 'flame': t.on = t.t % 3 < 1.5; if (t.on) for (const h of L) if (!h.dead && Math.abs(h.x - cx) < .5 + h.w / 4 && h.y > t.r - 2.2 && h.y - h.h < t.r + 1 && cool(h, t, .55)) { ev('burn', h.x, h.y - h.h / 2); hurt(h, 2, false, 'burn'); } break;
    case 'mace': { const a = Math.sin(t.t * Math.PI * 2 / 2.4) * 1.25, L = 2.6; t.mx = cx + Math.sin(a) * L; t.my = cy + Math.cos(a) * L; const sw = Math.cos(t.t * Math.PI * 2 / 2.4);
      for (const h of S.heroes) if (!h.dead) { const dx = h.x - t.mx, dy = h.y - h.h / 2 - t.my; if (dx * dx + dy * dy < .62 && cool(h, t, .5)) { ev('bonk', h.x, h.y - h.h / 2); if (!hurt(h, 3, true, 'pop')) fling(h, (sw > 0 ? 1 : -1) * 9, -8, .8); } } break; }
    case 'arrows': if (t.cd <= 0) { let tg = null, bd = 8.5; for (const h of S.heroes) if (!h.dead) { const d = Math.hypot(h.x - cx, h.y - h.h / 2 - (t.r - .4)); if (d < bd) { bd = d; tg = h; } }
      if (tg) { const fl = .32 + bd * .045, tx = tg.x + (tg.vx || 0) * fl, ty = tg.y - tg.h / 2, sx = cx, sy = t.r - .6; S.shots.push({ k: 'arrow', x: sx, y: sy, vx: (tx - sx) / fl, vy: (ty - sy) / fl - 15 * fl, n: 1, hit: {} }); t.cd = 1.1; t.an = .2; ev('twang', cx, sy); } } break;
    case 'ballista': if (t.cd <= 0 && S.heroes.some(h => !h.dead && h.x < cx && cx - h.x < 16 && Math.abs(h.y - (t.r + 1)) < 1.3)) { S.shots.push({ k: 'bolt', x: cx - .7, y: cy + .1, vx: -20, vy: 0, n: 99, hit: {} }); t.cd = 3.4; t.an = .35; ev('thunk', cx, cy); } break;
    case 'portal': each(.8, h => { if (!h.port && t.cd <= 0 && !h.boss) { h.port = true; t.cd = .5; t.an = .4; ev('port', h.x, h.y - h.h / 2); h.x = .8; h.y = GR; h.vx = h.vy = 0; h.tum = 0; h.st = .3; } }); break;
    case 'freeze': if (t.cd <= 0) { let n = 0; each(2.7, h => { h.fz = h.boss ? .5 : 1.6; n++; }); if (n) { t.cd = 5; t.an = .6; ev('freeze', cx, cy); } } break;
    case 'gold': for (const h of L) if (!h.dead && h.gr && !h.seen[t.id] && Math.abs(h.x - cx) < .5 && Math.abs(h.y - (t.r + 1)) < .3) { h.seen[t.id] = 1; h.st = h.boss ? .6 : 1.3; S.coins++; ev('coin', h.x, h.y - h.h); } break;
    case 'magnet': each(3, h => { if (h.sh > 0) { h.sh = 0; ev('yank', h.x, h.y - h.h, { tx: cx, ty: cy }); } }); break;
    case 'cloud': if (t.cd <= 0) for (const h of L) if (!h.dead && Math.abs(h.x - cx) < .8 && h.y > t.r + .5) { t.cd = 1.25; t.an = .25; ev('bolt', cx, t.r + .8, { tx: h.x, ty: h.y - h.h / 2 }); hurt(h, 3, true, 'burn'); break; } break;
  }
}
// a hero who has learned something looks ahead and acts on it. Returns the speed to walk at this step
function danger(c) {
  if (S.pit[c] && !S.pit[c].plank && S.pit[c].fill < capOf(S.pit[c])) return true;
  for (let r = 1; r < GR; r++) { const q = occ(c, r); if (q && !(q.off > 0) && (HOP[q.k] || q.k === 'flame' || q.k === 'crusher')) return true; if (solid(c, r)) break; }
  return false;
}
function trick(h, v, c, fr, g) {
  const ahead = h.x + h.w / 2;
  // hop the floor traps they have learned to fear (from just before them, so they clear the whole tile)
  for (let dc = 0; dc <= 1; dc++) { const q = occ(c + dc, fr); if (q && HOP[q.k] && knows(q.k) && !q.ceil && !h.dec['t' + q.id] && !(q.off > 0) && q.c + .05 - ahead < .45 && q.c + 1 > h.x) { h.dec['t' + q.id] = 1; h.vy = -Math.sqrt(2 * g * 1.7); h.gr = false; h.vx = v; ev('trick', h.x, h.y - 1.4, { s: S.r() < .5 ? 'HUP!' : '!' }); return v * 1.2; } }
  for (const t of S.traps) {
    if (t.off > 0 || !knows(t.k)) continue; const d = t.c + .5 - h.x;
    // saws: a horde that knows them reads which way the blade is going. Follow it while it runs ahead, wait while it
    // comes back, jump it if it is already on top of them, and sprint out from under it once it has passed
    if (t.k === 'saw' && Math.abs(t.r + .5 - (h.y - .5)) < 1.3) {
      const sx = t.x == null ? t.c + .5 : t.x, rt = (t.t * .9) % 4 < 2, lo = t.c + .5 - 2.9, hi = t.c + .5 + 2.9;
      if (h.x + 1 > lo && h.x < hi) {
        const ahead = sx - h.x;
        if (ahead > 0) { if (rt) { if (ahead < 1) return 0; } else if (ahead < 1.6 && h.x > lo + .6 && h.gr) { h.vy = -Math.sqrt(2 * g * 2.1); h.gr = false; h.vx = v * 1.3; ev('trick', h.x, h.y - 1.4, { s: 'HUP!' }); return v * 1.3; } else if (ahead < 3.4) { if (!h.seen['w' + t.id]) { h.seen['w' + t.id] = 1; if (S.r() < .4) ev('trick', h.x, h.y - 1.4, { s: 'WAIT...' }); } return 0; } }
        else if (rt) return v * 1.4;
      }
      continue;
    }
    if (WAIT[t.k] && d > 0 && d < 2.2) {
      let bad = false;
      if (t.k === 'flame' || t.k === 'geyser') bad = t.on && Math.abs(t.r + 1 - h.y) < 2.5;
      else if (t.k === 'saw') bad = Math.abs((t.x || t.c + .5) - (h.x + 1)) < 1.4 && Math.abs(t.r + .5 - (h.y - .5)) < 1.2;
      else if (t.k === 'mace') bad = t.mx != null && Math.abs(t.mx - (h.x + .9)) < 1.3 && t.my > h.y - 2.2;
      else if (t.k === 'firebar') bad = Math.abs(t.r + .5 - (h.y - .5)) < 3.4 && Math.sin(t.t * 2.1) > -.2 && Math.abs(Math.cos(t.t * 2.1)) < .8;
      if (bad) { if (!h.seen['w' + t.id]) { h.seen['w' + t.id] = 1; if (S.r() < .4) ev('trick', h.x, h.y - 1.4, { s: 'WAIT...' }); } return 0; }
    }
    if (t.k === 'crusher' && t.st === 1 && t.y - t.r < .3 && Math.abs(d) < .9 && h.y > t.r && !h.dec['c' + t.id]) { h.dec['c' + t.id] = 1; if (S.r() < .6) { h.x -= .9; h.st = .2; ev('trick', h.x, h.y - 1.4, { s: 'WHOA!' }); return 0; } }
    if (t.k === 'crusher' && d > -.6 && d < 1.6 && Math.abs(t.r - h.y) < 6 && t.st === 2) return 0;
  }
  if (knows('cannon')) for (const s of S.shots) if (s.k === 'ball' && s.x > h.x && s.x - h.x < 2.2 && Math.abs(s.y - (h.y - .5)) < .8) { h.vy = -Math.sqrt(2 * g * 1.6); h.gr = false; return v; }
  if (knows('dash') && S.traps.some(t => !(t.off > 0) && t.c + .5 - h.x > -.5 && t.c + .5 - h.x < 2.5 && Math.abs(t.r + 1 - h.y) < 3)) return v * 1.8;
  return v;
}
function stepHero(h) {
  if (h.fl > 0) h.fl -= DT; h.an += DT;
  if (h.fz > 0) { h.fz -= DT; if (S.fury) h.fz = 0; return; }
  const T = S.T, g = 40 * (T.tw === 'moon' ? .55 : 1), H = HEROES[h.k];
  // stuck inside something that was just built: pop up out of it
  if (boxHit(h.x, h.y, h.w * .6, h.h * .6)) { h.y -= .25; h.vy = Math.min(h.vy, 0); if (h.y < 1) h.y = 1; return; }
  let ax = 0;
  if (h.bal) { const ty = GR - 3.6; h.vy = (ty - h.y) * 3; ax = h.spd * .8; }
  else if (h.chute) { h.vy = Math.min(h.vy + g * DT, 2.2); ax = .6; }
  else h.vy = Math.min(26, h.vy + g * DT);
  if (h.st > 0) { h.st -= DT; if (S.fury) h.st = 0; }
  if (h.tum > 0) { if (h.gr) { h.tum -= DT * 3; h.vx *= .86; } else h.tum = Math.max(h.tum - DT, .05); }
  else if (h.ctl) {   // a hero a friend is playing (the party mode): run, jump, dash, bash
    const I = S.inp || {}, c = Math.floor(h.x), fr = Math.floor(h.y - .01), o = h.gr ? occ(c, fr) : null, glue = o && !(o.off > 0) && o.k === 'glue'; let sp = glue ? 1.6 : 5.2;
    if (o && o.k === 'belt' && !(o.off > 0)) h.x -= 2.6 * DT; if (h.dcd > 0) h.dcd -= DT; h.coy = h.gr ? .1 : Math.max(0, (h.coy || 0) - DT); h.bash = 0;
    if (h.st > 0) h.vx = 0; else if (h.dashT > 0) { h.dashT -= DT; h.vx = h.face * 14; h.vy = 0; }
    else { h.vx = (I.x || 0) * sp; if (I.x) h.face = I.x > 0 ? 1 : -1; if (I.dash && !(h.dcd > 0)) { h.dashT = .15; h.dcd = 1.1; ev('whoosh', h.x, h.y - .5); } if (I.jump && h.coy > 0 && !glue) { h.vy = -14.5 * (T.tw === 'moon' ? .8 : 1); h.gr = false; h.coy = 0; ev('jump', h.x, h.y); }
      const c1 = Math.floor(h.x + h.face * (h.w / 2 + .15)), b = I.x && h.gr ? blk(c1, fr) : null; if (b && b.t !== 'dirt') { h.bash = 1; b.hp -= 1.5 * DT; if (b.hp <= 0) breakBlock(c1, fr); } }
  }
  else if (!h.bal && !h.chute) {
    h.glue = false; h.bash = 0;
    if (h.gr && h.st <= 0) {
      let v = h.spd * (knows('insane') && !h.boss ? 1.18 : 1) * (S.gust > 0 ? 1.6 : 1) * (S.fury ? 1.6 : 1); const c = Math.floor(h.x), fr = Math.floor(h.y - .01), o = occ(c, fr);
      if (h.gr && !h.ctl && (S.tick + h.id) % 6 === 0 && knows('sabo')) for (const t of S.traps) if (!(t.off > 0) && !h.dec['s' + t.id] && Math.abs(t.c + .5 - h.x) < 1.3 && t.r + 1 > h.y - 3.5 && t.r < h.y + .5) { h.dec['s' + t.id] = 1; if (S.r() < .1) { t.off = 4; ev('off', t.c + .5, t.r + .5); ev('trick', h.x, h.y - 1.4, { s: 'SNIP!' }); break; } }
      if (o && !(o.off > 0)) { if (o.k === 'glue') { v *= tw('ice') ? .6 : .3; h.glue = true; } else if (o.k === 'belt') v -= 2.6; if (h.dis && o.k !== 'gold' && o.k !== 'glue') { o.off = 8; h.dis = false; h.st = .5; ev('off', o.c + .5, o.r + .5); } }
      if (S.lessons.length && !h.boss) v = trick(h, v, c, fr, g);
      ax = v; const c1 = Math.floor(h.x + h.w / 2 + .18), jv = n => -Math.sqrt(2 * g * (n + .55));
      if (c1 !== c || solid(c1, fr)) {
        if (solid(c1, fr)) {
          let n = 1; while (n < 7 && solid(c1, fr - n)) n++;
          let room = true; for (let i = 1; i <= n && room; i++) if (solid(c, fr - i - (h.sc > 1 ? 1 : 0))) room = false;
          if (h.k === 'climber' && room) { h.vy = -6; h.gr = false; ax = .8; }
          else if (n <= H.jh && room && !h.glue) { h.vy = jv(n); h.gr = false; ev('jump', h.x, h.y); }
          else if (knows('stack') && n <= H.jh + 2 && room && !h.glue && S.heroes.some(o => o !== h && !o.dead && o.gr && o.x > h.x - .1 && o.x - h.x < 1 && Math.abs(o.y - h.y) < .3)) { h.vy = jv(n); h.gr = false; ev('trick', h.x, h.y - 1.4, { s: 'HUP!' }); }
          else { // bash the wall, lowest breakable block first; a Blaster blows it up instead
            ax = 0; let b = null, bc = c1, br = fr; for (let i = 0; i < n && !b; i++) { const q = blk(c1, fr - i); if (q && q.t !== 'dirt') { b = q; br = fr - i; } } if (!b) for (let i = 1; i <= n + 1 && !b; i++) { const q = blk(c, fr - i); if (q && q.t !== 'dirt') { b = q; bc = c; br = fr - i; } }
            if (b) { h.bash = 1; if (h.k === 'bomber' && !h.fuse) { h.fuse = .9; ev('fuse', h.x, h.y - h.h); } S.bashT += DT / Math.max(1, S.heroes.length * .25);
              // a wall is a team job: everyone pressed up behind joins in, they hit harder as the tower goes on, and a fed-up horde smashes through
              let team = 1; if ((S.tick + h.id) % 4 === 0 || h.team == null) { team = 0; for (const o of S.heroes) if (!o.dead && Math.abs(o.x - h.x) < 1.6 && Math.abs(o.y - h.y) < 1.2) team++; h.team = Math.min(4, 1 + (team - 1) * .5); }
              b.hp -= (h.boss ? 9 : h.k === 'tank' ? 3 : 1) * h.team * (1 + .08 * S.wave + .06 * (S.endless ? 9 : S.ti)) * (S.fury ? 3 : 1) * DT; if (b.hp <= 0) breakBlock(bc, br); }
          }
        } else if (!solid(c1, fr + 1) && !h.glue) {
          // an edge: a step down, or a pit?
          let deep = true; for (let i = 2; i <= 3; i++) if (solid(c1, fr + i)) deep = false;
          if (deep) { if (h.dec[c1] == null) { h.dec[c1] = S.r() < (knows('pit') ? .93 : H.pit) || h.boss; if (h.dec[c1] && knows('pit') && S.r() < .25) ev('trick', h.x, h.y - 1.4, { s: '!' }); } if (h.planks > 0 && S.pit[c1] && !S.pit[c1].plank) { S.pit[c1].plank = true; h.planks--; h.st = .45; ax = 0; ev('plank', c1 + .5, GR); } else if (h.dec[c1]) { h.vy = h.boss ? -9 : -11.5; h.gr = false; ev('jump', h.x, h.y); } }
        } else if (h.k === 'jumper') { const q = occ(c1, fr); if (q && TRAP[q.k].p === 'floor' && q.k !== 'gold' && !h.dec['t' + q.id]) { h.dec['t' + q.id] = 1; h.vy = -11; h.gr = false; } }
      }
    } else if (!h.gr) { ax = h.vx > 0 ? h.vx : h.spd * .9; if (h.vy > 3 && !h.dj && knows('acro') && danger(Math.floor(h.x + ax * .3))) { h.dj = 1; h.vy = -Math.sqrt(2 * g * 2.2); ax = Math.max(ax, h.spd * 1.3); ev('trick', h.x, h.y - 1.4, { s: 'FLIP!' }); } }
    if (h.st > 0) ax = 0; h.vx = ax;
  }
  if (h.bal || h.chute) h.vx = ax;
  if (h.fuse > 0) { h.fuse -= DT; if (h.fuse <= 0) { const c = Math.floor(h.x) + 1, r = Math.floor(h.y - .5); ev('boom', h.x + .5, h.y - .5); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = blk(c + i, r + j); if (q && q.t !== 'dirt') breakBlock(c + i, r + j); } kill(h, 'pop'); return; } }
  // move, one axis at a time
  let nx = h.x + h.vx * DT; if (nx < .3) { nx = .3; if (h.tum > 0) h.vx = Math.abs(h.vx) * .5; }
  if (boxHit(nx, h.y - .02, h.w, h.h - .04)) { if (h.tum > 0) h.vx = -h.vx * .45; else h.vx = 0; } else h.x = nx;
  let ny = h.y + h.vy * DT; const was = h.gr; h.gr = false;
  if (h.vy >= 0) { if (boxHit(h.x, ny, h.w, h.h)) { ny = Math.floor(ny); if (h.tum > 0 && h.vy > 13 && knows('acro') && !h.ctl && !h.boss) { h.vy = 0; h.gr = true; h.tum = 0; ev('trick', h.x, ny - 1.4, { s: 'TA-DA!' }); } else if (h.tum > 0 && h.vy > 13) { ev('thud', h.x, ny); if (hurt(h, 1, false, 'pop')) return; h.vy = -h.vy * .3; } else { h.vy = 0; h.gr = true; h.dj = 0; if (h.chute) h.chute = false; } } }
  else if (boxHit(h.x, ny, h.w, h.h)) { ny = h.y; h.vy = 0; }
  h.y = ny;
  if (h.y > GR + 1.7) { const c = Math.floor(h.x), p = S.pit[c]; if (p) p.fill++; kill(h, 'fall'); return; }
  // nobody stays stuck: three seconds without getting anywhere and they smash what is in the way, or scramble over it
  if (h.x > h.lx + .4) { h.lx = h.x; h.stuck = 0; } else if (h.tum <= 0 && !h.ctl && (!h.bash || S.time > 95)) { h.stuck += DT; if (h.stuck > (S.fury ? 1 : 3)) { h.stuck = 0; const c = Math.floor(h.x), fr = Math.floor(h.y - .01); let done = false;
    for (let i = 0; i < 4 && !done; i++) for (let j = 0; j <= 1 && !done; j++) { const q = blk(c + j, fr - i); if (q && q.t !== 'dirt') { breakBlock(c + j, fr - i); done = true; } }
    if (!done) { let r = fr; while (r > 1 && solid(c + 1, r)) r--; h.x = c + 1.5; h.y = r + 1; h.vy = 0; h.lx = h.x; ev('jump', h.x, h.y); } } }
  if (h.x >= S.door) { h.dead = true; h.in = true; if (h.ctl) { ev('pdoor', S.door, GR - 1); return; } const d = h.boss ? 3 : h.k === 'thief' ? 2 : 1; S.hp = Math.max(0, S.hp - d); S.got++; S.wgot++; ev('knock', S.door, GR - 1, { d }); }
}
function breakBlock(c, r) { const b = blk(c, r); if (!b || b.t === 'dirt') return; const t = occ(c, r); if (t) removeTrap(t); S.g[c * ROWS + r] = null; ev('crumble', c + .5, r + .5, { bk: b.t }); unsupported(); }
function stepShot(s) {
  if (s.k === 'rock') { s.vy += 40 * DT; s.vx = Math.max(-6.5, s.vx - 8 * DT); s.y += s.vy * DT; if (boxHit(s.x, s.y + .45, .8, .9)) { s.y = Math.floor(s.y + .45) - .45; s.vy = 0; } s.x += s.vx * DT; if (boxHit(s.x - .1, s.y + .3, .7, .6)) { s.vx = 0; s.n -= DT * 6; } }
  else if (s.k === 'arrow') { s.vy += 30 * DT; s.x += s.vx * DT; s.y += s.vy * DT; }
  else s.x += s.vx * DT;
  for (const h of S.heroes) if (!h.dead && !s.hit[h.id] && Math.abs(h.x - s.x) < .55 + h.w / 2 && Math.abs(h.y - h.h / 2 - s.y) < .6 + h.h / 2) { s.hit[h.id] = 1; s.n--; ev('thud', h.x, h.y - h.h / 2); if (!hurt(h, s.k === 'rock' ? 3 : s.k === 'bolt' ? 4 : 2, true, s.k === 'rock' ? 'squash' : 'pop') && s.k !== 'arrow') fling(h, s.k === 'bolt' ? -10 : -7, -7, .6); if (s.n <= 0) break; }
  if (s.n <= 0 || s.x < 0 || s.x > S.cols || s.y > GR + 2 || ((s.k === 'ball' || s.k === 'bolt' || s.k === 'arrow') && solid(Math.floor(s.x), Math.floor(s.y)))) { s.dead = true; ev('puff', s.x, s.y); }
}
// the wizard's boot comes down on column x
function stomp(x) { curTrap = { k: 'boot' }; const w = 1.25 + .35 * (S.perks.boot || 0); let n = 0; for (const h of S.heroes) if (!h.dead && Math.abs(h.x - x) < w + h.w / 2) { if (knows('boot') && !h.boss && !h.ctl && S.r() < (knows('insane') ? .82 : knows('ninja') ? .7 : knows('dash') ? .58 : .45)) { h.x += h.x < x ? -w * .9 : w * .9; h.x = Math.max(.3, h.x); h.vy = -7; h.gr = false; ev('trick', h.x, h.y - 1.4, { s: 'MISSED!' }); continue; } n++; if (!hurt(h, 6, false, 'squash')) h.st = .5; } S.boot = 7 * Math.pow(.67, S.perks.boot || 0); ev('boot', x, GR, { n, w });  curTrap = null; }
function doPend(p) { if (p.a === 'place') placeTrap(p.k, p.c, p.r); else if (p.a === 'stomp') { if (S.boot <= 0) stomp(p.x); } else if (p.a === 'send') spawn({ k: 'runner' }); }
// one step. Returns true when the wave is over.
function step() {
  if (!S.running) return true;
  S.tick++; S.time += DT; if (S.boot > 0) S.boot -= DT;
  for (let i = 0; i < S.pend.length; i++) if (S.pend[i].tick <= S.tick) { doPend(S.pend[i]); S.pend.splice(i--, 1); }
  while (S.queue.length && S.queue[0].at <= S.time) spawn(S.queue.shift());
  if (tw('wind')) { const p = S.time % 6; if (p >= 4.5 && S.gust <= 0) ev('gust', 0, 0); S.gust = p >= 4.5 ? 1 : 0; }
  if (!S.fury && (S.time > 35 + S.cols * .55 || S.bashT > 12)) { S.fury = true; ev('fury', S.cols / 2, 5); }
  for (const t of S.traps) { if (WEAR[t.k] && t.wear <= 0) { t.off = Math.max(t.off, DT * 2); continue; } curTrap = t; const ns = S.shots.length, fl = t.an; stepTrap(t); if (S.shots.length > ns) t.wear -= S.shots.length - ns; else if ((t.k === 'spring' || t.k === 'geyser') && t.an > fl) t.wear--; } curTrap = null;
  for (const s of S.shots) { curTrap = { k: s.k === 'rock' ? 'boulder' : s.k === 'arrow' ? 'arrows' : s.k === 'bolt' ? 'ballista' : 'cannon' }; stepShot(s); } curTrap = null;
  // snapper pools bite heroes jumping over them
  for (const c in S.pit) { const p = S.pit[c]; if (!p.snap) continue; if (p.bite > 0) p.bite -= DT; if (p.cd > 0) { p.cd -= DT; continue; } if (p.plank || p.fill >= capOf(p)) continue;
    for (const h of S.heroes) if (!h.dead && !h.gr && !h.bal && Math.abs(h.x - (+c + .5)) < .8 && h.y > GR - 2.4) { curTrap = { k: 'snapper' }; if (h.k === 'tank' || h.boss) hurt(h, 5, false, 'eat'); else kill(h, 'eat'); curTrap = null; p.cd = 1.4; p.bite = .45; p.bites = (p.bites || 0) + 1; if (p.bites >= 8) p.fill = capOf(p); ev('snap', +c + .5, GR - .5); break; } } if (S.shots.length) S.shots = S.shots.filter(s => !s.dead);
  const n = S.heroes.length; for (let i = 0; i < n; i++) if (!S.heroes[i].dead) stepHero(S.heroes[i]);
  if (S.tick % 30 === 0) for (const m of S.heroes) if (m.k === 'healer' && !m.dead) for (const h of S.heroes) if (h !== m && !h.dead && Math.abs(h.x - m.x) < 2.2 && h.hp < h.max) { h.hp = Math.min(h.max, h.hp + .5); }
  S.heroes = S.heroes.filter(h => !h.dead);
  if (S.hp <= 0 || (!S.queue.length && !S.heroes.length)) { S.running = false; return true; }
  return false;
}
