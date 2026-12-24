  /* ---------- the turn of the world: hollows and beasts, ruins, villages, Night and Dawn, stories, winning ---------- */

  /* ---------- hollows: they breed beasts until somebody walks in with a lamp ---------- */
  function addHollow(t) { const h = { t, i: S.hollows.length, cd: 5 + S.hollows.length % 5, gone: 0 }; S.hol[t] = h.i; S.hollows.push(h); if (!deepMurk(t)) wakeHollow(h); return h; }
  function wakeHollow(h) { h.up = 1; if (!S.ua[h.t]) spawn(MURK, BEASTS[Math.min(3, S.age)], h.t, { home: h.i, guard: 1 }); }
  function clearHollow(i, u) {
    const h = S.hollows[i], r = u.r, R = S.realms[r]; if (h.gone) return; h.gone = 1; S.hol[h.t] = -1; R.holes++; const k = 1 + md(r, 'hollow') / 100, g = Math.round((26 + 24 * S.age) * SPD().k * k); R.ember += g; R.fame += 6 * k;
    ev('cleared', { r, t: h.t, g }); deed(r, 'hollow'); gainXp(u, 8); news(r, `Hollow cleared: +${g} Ember`, { t: h.t, ic: 'sword', big: 1 }); wantDone(r, 'hollow', i);
    for (const id in S.units) { const b = S.units[id]; if (b.r === MURK && b.home === i) { b.home = -1; b.guard = 0; } }
  }
  function hollowsTurn() {
    for (const h of S.hollows) {
      if (h.gone || deepMurk(h.t)) continue; if (!h.up) wakeHollow(h); if (S.night) continue; if (--h.cd > 0) continue; h.cd = Math.round((7 + rnd() * 4) * (SPD().k * .5 + .5));
      let n = 0; for (const id in S.units) if (S.units[id].home === h.i && S.units[id].r === MURK) n++; if (n >= 2 + (S.age > 1 ? 1 : 0)) continue;
      if (!S.ua[h.t]) spawn(MURK, BEASTS[S.age], h.t, { home: h.i, guard: 1 }); else { const t = beastSpot(h.t, 1); if (t >= 0) spawn(MURK, BEASTS[S.age > 0 && rnd() < .5 ? S.age - 1 : S.age], t, { home: h.i }); }
    }
  }
  function beastSpot(t, rad) { const C = within(t, rad).filter(j => !S.ua[j] && !S.uh[j] && !isWater(S.map.terr[j]) && S.map.rel[j] !== R_MOUNT && !deepMurk(j) && S.vil[j] < 0 && !isTown(j) && !S.won[j]); return C.length ? rpick(C) : -1; }

  /* ---------- what beasts do ---------- */
  // land a beast could put out: worked, lit, and not under a Beacon (a Colossus does not care about Beacons)
  const canSnuff = (t, big) => S.own[t] >= 0 && S.imp[t] > 0 && !S.dark[t] && (big || !beaconNear(t));
  function snuff(t, u) { S.dark[t] = 3; const r = S.cities[S.own[t]].r, R = S.realms[r]; R.res = null; if (S.night) R.nightLost = (R.nightLost || 0) + 1; ev('snuff', { t, r, u: u ? u.id : 0 }); news(r, `The Murk put out the ${(S.imp[t] ? IMPS[S.imp[t]].n : WARDS[S.ward[t]].n).toLowerCase()} by ${S.cities[S.own[t]].n}`, { t, ic: 'murk' }); }
  function beastAct(u) {
    const big = u.k === 'colos'; if (S.own[u.t] >= 0 && canSnuff(u.t, big)) { snuff(u.t, u); u.acted = 1; return; }
    const home = u.home >= 0 && S.hollows[u.home] && !S.hollows[u.home].gone ? S.hollows[u.home].t : -1;
    // bite what is next to it when it looks worth it
    const bite = () => { let b = -1, bv = S.night ? .55 : .8; for (let d = 0; d < 6; d++) { const j = NB[u.t * 6 + d]; if (j < 0) continue; const f = canAttack(u, j); if (!f) continue; const o = odds(u, j, f); if (!o) continue; const hp = f.u.hp, v = f.k === 'help' ? 3 : (o.out >= hp ? 2 : o.out / 30) / (o.back >= u.hp ? 3 : .6 + o.back / 45); if (v > bv) { bv = v; b = j; } } if (b >= 0) { attack(u, b); return true; } return false; };
    if (bite()) return; if (u.guard) return;
    // pick somewhere to go: at Night the nearest worked land; by Day around home, with a raid now and then
    let goal = -1; if (S.night) { if (u.goal >= 0 && canSnuff(u.goal, big) && !S.ua[u.goal]) goal = u.goal; else { let bd = 13; for (const c of S.cities) { if (hexDist(c.t, u.t) > 14) continue; for (const t of within(c.t, 3)) if (S.own[t] === c.i && canSnuff(t, big) && !S.ua[t] && !isWater(S.map.terr[t]) && S.map.rel[t] !== R_MOUNT) { const d = hexDist(t, u.t) + (S.uh[t] ? -2 : 0) + ((t * 7 + u.id * 13) % 5) * .4; if (d < bd) { bd = d; goal = t; } } } u.goal = goal; } }
    else if (home >= 0) { if (hexDist(home, u.t) > 4) goal = home; else if (rnd() < .16) { const C = within(home, 6).filter(t => canSnuff(t) && !S.ua[t] && !isWater(S.map.terr[t]) && S.map.rel[t] !== R_MOUNT); if (C.length) { u.goal = rpick(C); } } if (u.goal >= 0 && canSnuff(u.goal) && !S.ua[u.goal]) goal = u.goal; else u.goal = -1; }
    const m = reach(u); let bt = u.t, bs = 1e9; for (const [t, q] of m) { if (q.pass) continue; if (S.hol[t] >= 0 && t !== home) continue; let s = goal >= 0 ? hexDist(t, goal) * 2 + (beaconNear(t) && !big ? 6 : 0) : home >= 0 ? Math.abs(hexDist(t, home) - 2) + rnd() * 3 : rnd() * 6; if (t === goal) s -= 1; if (goal >= 0 && !S.night && S.own[t] >= 0 && t !== goal) s += .5; if (s < bs) { bs = s; bt = t; } }
    if (bt !== u.t) walk(u, pathIn(m, bt)); if (S.units[u.id] && !u.acted && u.mp > 0) bite();
  }
  function murkTurn() { hollowsTurn(); if (S.night) wave(); for (const u of unitsOf(MURK)) { if (!S.units[u.id]) continue; u.mp = UNITS[u.k].mp; u.acted = 0; u.moved = 0; if (!S.night) u.hp = Math.min(UNITS[u.k].hp, u.hp + 8); beastAct(u); } }

  /* ---------- the Long Night ---------- */
  function wave() {
    const k = S.tin - SPD().day, m = [1, .75, .5, .3, 0, 0][k] || 0; if (!m) return;
    for (const R of S.realms) {
      if (!R.alive) continue; const cs = citiesOf(R.i); if (!cs.length) continue; const lv = R.human ? LVL().night : 1, n = Math.round(([.5, 2.4, 6.5, 13][S.age] + cs.length * [.22, .36, .6, 1][S.age]) * m * lv + rnd() - .5); const edge = []; for (const c of cs) for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.imp[t]) edge.push(t); if (!edge.length) continue;
      for (let i = 0; i < n; i++) for (let q = 0; q < 14; q++) {
        const e = rpick(edge), t = rpick(within(e, 5)); if (S.own[t] >= 0 || hexDist(t, e) < 2 || S.ua[t] || S.uh[t] || isWater(S.map.terr[t]) || S.map.rel[t] === R_MOUNT || deepMurk(t) || S.vil[t] >= 0 || (R.vis[t] && q < 9) || litAt(t, MURK)) continue;
        const big = S.age === 3 && k === 1 && i === 0; spawn(MURK, big ? 'colos' : BEASTS[Math.max(0, Math.min(2, S.age) - (rnd() < .4 ? 1 : 0))], t, { home: -1, goal: -1 }); break;
      }
    }
  }
  function startNight() {
    S.night = true; for (const R of S.realms) { if (!R.alive) continue; R.nightLost = 0; let n = 0; for (const c of citiesOf(R.i)) for (const t of within(c.t, 3)) if (S.own[t] === c.i && (S.imp[t] || (S.age > 1 && S.ward[t] > 0 && S.ward[t] < 9))) n++; R.nightAll = n; }
    ev('night', { age: S.age }); for (const R of S.realms) { news(R.i, `The ${['First', 'Second', 'Third', 'Last'][S.age]} Night has begun`, { ic: 'moon', big: 1 }); look(R.i); }
  }
  // out of Ember in the dark: the edge of the biggest city goes out
  function dimEdge(r) { const c = citiesOf(r).sort((a, b) => b.pop - a.pop)[0]; if (!c) return; let k = 0; for (const t of within(c.t, 3).slice().reverse()) if (S.own[t] === c.i && canSnuff(t)) { snuff(t); if (++k >= 2) break; } }
  function dawn() {
    const last = S.age >= 3; S.night = false; S.tin = 0;
    for (const R of S.realms) {
      if (!R.alive) continue; const all = Math.max(1, R.nightAll || 1), lost = Math.min(all, R.nightLost || 0), q = lost / all, st = lost === 0 ? 3 : q <= .12 ? 2 : q <= .3 ? 1 : 0; R.nights = (R.nights || 0) + st; R.fame += st * 5 * (S.age + 1); if (lost === 0 && all >= 4) deed(R.i, 'night'); R.lastNight = { st, lost, all }; for (const v of S.villages) if (!v.gone && v.want && v.want.k === 'guard') for (let d = 0; d < 6; d++) { const a = armyAt(NB[v.t * 6 + d]); if (a && a.r === R.i) { wantDone(R.i, 'guard', v.i); break; } }
    }
    for (const u of unitsOf(MURK)) if (!u.guard) removeUnit(u); for (let t = 0; t < MN; t++) if (S.dark[t] > 2) S.dark[t] = 2;
    if (last) { ev('dawn', { age: 4 }); finish(); return; }
    S.age++; ev('dawn', { age: S.age }); { const C = []; for (let t = 0; t < MN; t++) if (S.map.ring[t] === S.age && !isWater(S.map.terr[t]) && S.map.rel[t] !== R_MOUNT && S.map.terr[t] !== T_ICE && !S.map.nat[t] && S.own[t] < 0 && S.vil[t] < 0 && S.hol[t] < 0 && !S.map.ruin[t] && !S.map.res[t] && !S.ua[t] && !S.uh[t]) C.push(t); const got = []; for (let q = 0; q < 200 && got.length < S.realms.length + 1 && C.length; q++) { const t = rpick(C); if (S.cities.some(c => hexDist(c.t, t) < 5) || got.some(g => hexDist(g, t) < 7)) continue; got.push(t); addHollow(t); } }
    for (const R of S.realms) { if (!R.alive) continue; look(R.i); calcMods(R.i); const pool = GIFTS.filter(g => giftOk(R.i, g.id)).map(g => g.id), g = []; while (g.length < (R.lastNight.st === 3 ? 4 : 3) && pool.length) g.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); R.pendG = { g, st: R.lastNight.st, lost: R.lastNight.lost, all: R.lastNight.all, age: S.age }; news(R.i, `Dawn. The ${AGES[S.age]} Age begins and new land is open`, { ic: 'sun', big: 1 }); }
    for (const v of S.villages) { if (v.gone) continue; let b = -1, bv = 9.99; for (const k in v.f) if (v.f[k] > bv && S.realms[k].alive) { bv = v.f[k]; b = +k; } if (b >= 0 && joinOk(v)) { if (S.realms[b].human) S.realms[b].pendV = (S.realms[b].pendV || []).concat(v.i); else if (citiesOf(b).length < cityCap(b) + 1) joinVillage(b, v.i); } }
  }
  const giftOk = (r, id) => { const cs = citiesOf(r); return id === 'hands' ? cs.some(c => c.q.length) : id === 'charts' ? true : cs.length > 0; };
  function takeGift(r, id) {
    const R = S.realms[r], G = R.pendG; if (!G || !G.g.includes(id)) return false; R.pendG = null; const cs = citiesOf(r), cap = cs.find(c => c.i === R.cap) || cs[0], k = SPD().k;
    if (id === 'family') for (const c of cs.slice().sort((a, b) => a.pop - b.pop).slice(0, 2)) { c.grow++; ev('ready', { c: c.i }); } else if (id === 'cache') R.ember += Math.round((55 + 65 * S.age) * k); else if (id === 'wise') for (let i = 0; i < 2; i++) { const q = CONK.slice().sort((a, b) => R.ins[a] - R.ins[b] || rnd() - .5)[0]; R.ins[q]++; }
    else if (id === 'songs') drawTrad(r); else if (id === 'squad') { const f = unitOpts(r).filter(q => UNITS[q].cl === 'foot').sort((a, b) => UNITS[b].str - UNITS[a].str)[0], t = freeNear(cap.t, r, false); if (f && t >= 0) { const u = spawn(r, f, t); gainXp(u, 13); } } else if (id === 'wagons') { const t = freeNear(cap.t, r, true); if (t >= 0) spawn(r, 'settler', t); }
    else if (id === 'hands') { for (const c of cs) if (c.q.length) { const it = c.q[0]; c.prog[it] = (c.prog[it] || 0) + Math.round(itemCost(c, it) * .5); } } else if (id === 'charts') { const nu = []; for (let t = 0; t < MN; t++) if (S.map.ring[t] === S.age && cs.some(c => hexDist(c.t, t) < 14)) mark(R, t, nu); notice(r, nu); look(r); } else if (id === 'mend') for (const u of unitsOf(r)) { u.hp = 100; if (!isHelper(u.k)) gainXp(u, 8); }
    ev('gift', { r, id }); return true;
  }

  /* ---------- ruins: whoever steps in first finds something ---------- */
  function searchRuin(u) {
    const r = u.r, R = S.realms[r], t = u.t, k = SPD().k, cs = citiesOf(r); S.map.ruin[t] = 2; R.ruins++; const pool = ['ember', 'lore', 'song', 'ins', 'map']; if (cs.length) pool.push('family'); if (R.ruins > 1) pool.push('unit'); const g = rpick(pool); let x = '';
    if (g === 'ember') { const v = Math.round((28 + 26 * S.age) * k); R.ember += v; x = `a jar of lamp oil, still good: +${v} Ember`; } else if (g === 'lore') { const v = Math.round((16 + 46 * S.age) * k); if (R.cur) R.prog[R.cur] = (R.prog[R.cur] || 0) + v; else R.bank += v; x = `half a library: +${v} Lore`; } else if (g === 'song') { const v = Math.round((12 + 20 * S.age) * k); R.song += v; x = `words scratched into the wall, with a tune: +${v} Song`; }
    else if (g === 'ins') { const c = rpick(CONK); R.ins[c]++; x = `a working machine. An Insight in ${CONS[c].n}`; } else if (g === 'map') { const nu = []; for (const j of within(t, 6)) mark(R, j, nu); notice(r, nu); x = 'a map of the country around here'; } else if (g === 'family') { const c = cs.sort((a, b) => hexDist(a.t, t) - hexDist(b.t, t))[0]; c.grow++; x = `people! They want to live in ${c.n}`; ev('ready', { c: c.i }); }
    else { const a = freeNear(t, r, false, 2); if (a >= 0) { const f = unitOpts(r).filter(q => UNITS[q].cl === 'foot')[0] || 'torch'; spawn(r, f, a); x = `an old watch, still on duty. ${UNITS[f].n} join you`; } else { R.ember += 30; x = 'some Ember'; } }
    gainXp(u, 6); ev('ruin', { r, t, g }); news(r, `The ruin held ${x}`, { t, ic: 'ruin', big: 1 }); if (R.ruins >= 3) deed(r, 'ruins');
  }

  /* ---------- villages ---------- */
  const friendTier = f => f >= 10 ? 3 : f >= 6 ? 2 : f >= 3 ? 1 : 0, FRIENDN = ['Curious', 'Friendly', 'Friends', 'Family'];
  function greetVillage(r, vi) {
    const v = S.villages[vi], R = S.realms[r]; if (v.gone || v.f[r] !== undefined) return; const first = !Object.keys(v.f).length, m = first ? 1 : .5, k = SPD().k, cs = citiesOf(r), c = cs[0]; v.f[r] = first ? 2 : 1; const kd = VILK[v.k]; let x = '';
    if (kd.y === FO && c) { c.food += 16 * m * k; x = 'bread for your capital'; } else if (kd.y === CR && c) { c.over += 18 * m * k; x = 'tools for your capital'; } else if (kd.y === LO) { const g = Math.round(16 * m * k * (1 + S.age)); if (R.cur) R.prog[R.cur] = (R.prog[R.cur] || 0) + g; else R.bank += g; x = `+${g} Lore`; } else if (kd.y === SO) { const g = Math.round(12 * m * k * (1 + S.age)); R.song += g; x = `+${g} Song`; } else { const g = Math.round(26 * m * k * (1 + S.age * .6)); R.ember += g; x = `+${g} Ember`; }
    ev('village', { r, v: vi, first }); news(r, `Met the ${kd.n.toLowerCase()} of ${v.n}. They gave you ${x}`, { t: v.t, ic: 'village', big: 1, v: vi }); if (!v.want) newWant(v);
  }
  const vilGiftCost = (r, v) => Math.round((18 + 9 * ((v.gv || {})[r] || 0)) * (1 + S.age * .5) * SPD().k);
  function befriend(r, v, n) { const was = friendTier(v.f[r] || 0); v.f[r] = Math.min(12, (v.f[r] || 0) + n * (1 + md(r, 'gift') / 100)); const now = friendTier(v.f[r]); if (now > was) { ev('friend', { r, v: v.i, now }); news(r, `${v.n}: you are now ${FRIENDN[now]}`, { t: v.t, ic: 'village', big: 1, v: v.i }); if (now >= 2) deed(r, 'friend'); if (now >= 1) look(r); } }
  function giftVillage(r, vi) { const v = S.villages[vi], R = S.realms[r], k = vilGiftCost(r, v); if (v.gone || v.f[r] === undefined || R.ember < k || (v.last || {})[r] === S.turn) return false; R.ember -= k; v.gv = v.gv || {}; v.gv[r] = (v.gv[r] || 0) + 1; v.last = v.last || {}; v.last[r] = S.turn; befriend(r, v, 1.5); return true; }
  const joinOk = v => !S.cities.some(c => hexDist(c.t, v.t) < 3);
  function joinVillage(r, vi) { const v = S.villages[vi]; if (v.gone || !joinOk(v)) return -1; v.gone = 1; S.vil[v.t] = -1; const c = S.cities[makeCity(r, v.t, { n: v.n })]; c.grow = 2; c.pop = 1; ev('joined', { r, v: vi, c: c.i }); news(r, `${v.n} joined your realm`, { t: v.t, ic: 'village', big: 1 }); return c.i; }
  const WANTS = {
    hollow: { t: v => 'Clear the hollow near us', ok: () => false, mk: v => { let b = null, bd = 12; for (const h of S.hollows) if (!h.gone && !deepMurk(h.t)) { const d = hexDist(h.t, v.t); if (d < bd) { bd = d; b = h; } } return b ? { x: b.i } : null; } },
    lux: { t: v => `Show us ${v.want.x} different luxuries`, ok: (r, v) => luxOf(r) >= v.want.x, mk: () => ({ x: Math.min(5, 2 + S.age) }) },
    ward: { t: v => `Build a ${WARDS[v.want.x].n} we can visit`, ok: (r, v) => citiesOf(r).some(c => wardTile(c, v.want.x) >= 0), mk: () => ({ x: rpick(S.age ? [1, 2, 3, 4, 5, 8] : [1, 2, 3, 4]) }) },
    guard: { t: () => 'Stand beside us when the Night ends', ok: () => false, mk: v => S.tin > SPD().day * .45 ? { x: v.i } : null },
    route: { t: v => `Run ${v.want.x} trade routes`, ok: (r, v) => S.realms[r].routes.length >= v.want.x, mk: () => ({ x: 1 + S.age }) },
    big: { t: v => `Let one of your cities reach ${v.want.x} families`, ok: (r, v) => citiesOf(r).some(c => c.pop >= v.want.x), mk: () => ({ x: 5 + S.age * 3 }) },
    wild: { t: v => `Have ${v.want.x} songgroves`, ok: (r, v) => { let n = 0; for (const c of citiesOf(r)) for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.imp[t] === IMPI.grove) n++; return n >= v.want.x; }, mk: () => ({ x: 2 + S.age }) },
    know: { t: v => `Teach us ${DISC[v.want.x].n}`, ok: (r, v) => has(r, v.want.x), mk: () => ({ x: rpick(DISK.filter(d => DISC[d].age === S.age && d !== 'fire')) }) },
  };
  function newWant(v) { for (let q = 0; q < 12; q++) { const k = rpick(Object.keys(WANTS)), m = WANTS[k].mk(v); if (!m) continue; v.want = Object.assign({ k, s: S.turn }, m); let done = false; for (const R of S.realms) if (R.alive && v.f[R.i] !== undefined && WANTS[k].ok(R.i, v)) done = true; if (!done) return; v.want = null; } }
  function wantDone(r, k, x) { for (const v of S.villages) if (!v.gone && v.want && v.want.k === k && v.want.x === x && v.f[r] !== undefined) fulfil(r, v); }
  function fulfil(r, v) { const t = WANTS[v.want.k].t(v); v.want = null; v.cd = 4; befriend(r, v, 3); ev('want', { r, v: v.i }); news(r, `${v.n} is delighted: “${t}”, and you did`, { t: v.t, ic: 'village', big: 1, v: v.i }); }
  function villagesTurn() { S.villages.forEach(v => { if (v.gone || !Object.keys(v.f).length) return; if (v.want) { if (v.want.k === 'hollow' && S.hollows[v.want.x].gone) { v.want = null; return; } for (const R of S.realms) if (R.alive && v.f[R.i] !== undefined && v.want && WANTS[v.want.k].ok(R.i, v)) { fulfil(R.i, v); break; } if (v.want && S.turn - v.want.s > 26) v.want = null; } else if (v.cd > 0) v.cd--; else newWant(v); }); }

  /* ---------- the Stir: when it has been quiet for the player too long, a small story with a real choice ----------
     c is a city of theirs. Each choice: what it says, what it does in plain words, and the doing. */
  const boon = (r, k, v, n) => { const R = S.realms[r]; R.boons = (R.boons || []).filter(b => b.u > S.turn); R.boons.push({ k, v, u: S.turn + Math.round(n * (SPD().k * .5 + .5)) }); calcMods(r); };
  const give = { ember: (r, v) => { S.realms[r].ember += tv(v); }, song: (r, v) => { S.realms[r].song += tv(v); }, lore: (r, v) => { const R = S.realms[r]; if (R.cur) R.prog[R.cur] = (R.prog[R.cur] || 0) + tv(v); else R.bank += tv(v); }, ins: (r, k) => { S.realms[r].ins[k]++; ev('insight', { r }); }, fame: (r, v) => { S.realms[r].fame += v * (1 + S.age); } };
  // amounts in stories grow with the Ages and the speed of the game
  const tv = v => Math.round(v * (1 + S.age * .8) * SPD().k);
  const TALES = [
    { id: 'lost', n: 'A bell in the fog', x: c => `Somebody is ringing a bell out in the Murk near ${c.n}. Three rings, a pause, three rings. Travellers do that when they are lost.`, ic: 'flag', o: [{ t: 'Light every lamp we have', d: () => `−${tv(24)} Ember, a new family for the city`, c: 24, f: (r, c) => { c.grow++; } }, { t: 'Ring back', d: () => `+${tv(12)} Song. They will find the way, slowly`, f: r => give.song(r, 12) }] },
    { id: 'clock', n: 'The clock in pieces', x: c => `A child in ${c.n} has taken the town clock apart and put it back together. It now also plays a tune and boils an egg.`, ic: 'craft', o: [{ t: 'Give the child a workshop', d: () => 'A Hammer Insight', f: r => give.ins(r, 'craft') }, { t: 'Send the child to the scholars', d: () => `+${tv(20)} Lore`, f: r => give.lore(r, 20) }] },
    { id: 'loaf', n: 'The round loaf war', x: c => `Two bakers in ${c.n} both say they invented the round loaf. Their queues have started throwing crusts at each other.`, ic: 'food', o: [{ t: 'Hold a great tasting', d: () => `−${tv(14)} Ember, +3 Warmth in ${'the city'} for a while`, c: 14, f: (r, c) => { c.glad = 12; } }, { t: 'Tell them both to bake more', d: () => 'The city gets a pile of Food', f: (r, c) => { c.food += tv(16); } }] },
    { id: 'steps', n: 'Steps in the barley', x: c => `Every morning there are new footprints in the fields at ${c.n}. Too many toes.`, ic: 'sword', o: [{ t: 'Post a watch and keep the lamps high', d: () => `−${tv(16)} Ember. Nothing happens, which is the idea`, c: 16, f: r => boon(r, 'strBeast', 3, 12) }, { t: 'Follow them', d: () => 'A Blade Insight. Beasts come out near the city', f: (r, c) => { give.ins(r, 'blade'); for (let i = 0; i < 2; i++) { const t = beastSpot(rpick(within(c.t, 5).filter(j => hexDist(j, c.t) > 3)), 1); if (t >= 0 && S.own[t] < 0) spawn(MURK, BEASTS[S.age], t, { home: -1, goal: -1 }); } } }] },
    { id: 'verse', n: 'The missing verse', x: c => `The oldest person in ${c.n} has remembered a verse of a song nobody has sung since before the Murk.`, ic: 'song', o: [{ t: 'Sing it in the square', d: () => `+${tv(18)} Song`, f: r => give.song(r, 18) }, { t: 'Write it down, and what it means', d: () => 'A Star Insight', f: r => give.ins(r, 'star') }] },
    { id: 'flood', n: 'The river is over the step', ok: (r, c) => S.map.riv[c.t] > 0, x: c => `It has rained in the hills for nine days and the river is in the kitchens at ${c.n}.`, ic: 'wave', o: [{ t: 'Dig channels to the fields', d: () => `−${tv(20)} Ember, farms make 1 more Food for a while`, c: 20, f: r => { boon(r, 'farm0', 1, 14); } }, { t: 'Move upstairs and fish from the window', d: () => 'A pile of Food, and 1 less Warmth for a while', f: (r, c) => { c.food += tv(22); boon(r, 'warm', -1, 6); } }] },
    { id: 'knock', n: 'Knocking', ok: (r, c) => within(c.t, 3).some(t => S.own[t] === c.i && S.imp[t] === IMPI.mine), x: c => `Miners at ${c.n} hear knocking from the other side of the rock. It is polite knocking.`, ic: 'craft', o: [{ t: 'Knock back, and dig', d: () => '12% more Craft for a while', f: r => boon(r, 'pC', 12, 12) }, { t: 'Leave a cup of tea and close the tunnel', d: () => '+3 Warmth in the city for a while', f: (r, c) => { c.glad = 14; } }] },
    { id: 'fell', n: 'Something fell', x: c => `A light crossed the sky and landed in a turnip field by ${c.n}. It is warm, and it hums when people are nice to it.`, ic: 'star', o: [{ t: 'Be nice to it', d: () => 'A Star Insight', f: r => give.ins(r, 'star') }, { t: 'Sell tickets', d: () => `+${tv(30)} Ember`, f: r => give.ember(r, 30) }] },
    { id: 'rooms', n: 'No room at the hearth', ok: (r, c) => c.pop >= 5, x: c => `Families in ${c.n} are sleeping in the bathhouse, the bell tower and, in one case, the bell.`, ic: 'food', o: [{ t: 'Build up', d: () => `−${tv(22)} Ember, a new family for the city`, c: 22, f: (r, c) => { c.grow++; } }, { t: 'Talk about how nice the hills are', d: () => 'Wayfarers cost 35% less for a while', f: r => boon(r, 'settle', -35, 14) }] },
    { id: 'lamps', n: 'The lamp fair', x: c => `${c.n} wants to float a thousand paper lamps on the water, for no reason except that it would be lovely.`, ic: 'ember', o: [{ t: 'Then it will be lovely', d: () => `−${tv(30)} Ember, +2 Warmth in every city for a while, and people talk about it`, c: 30, f: r => { boon(r, 'warm', 2, 10); give.fame(r, 8); } }, { t: 'Float ten', d: () => `+${tv(8)} Song`, f: r => give.song(r, 8) }] },
    { id: 'moths', n: 'Grey moths', ok: () => S.tin > SPD().day * .5, x: c => `Grey moths have come to ${c.n}. They do not go round the lamps. They eat the wicks.`, ic: 'murk', o: [{ t: 'New wicks for everyone', d: () => `−${tv(18)} Ember`, c: 18, f: () => {} }, { t: 'Let them', d: () => 'Cities burn 30% more Ember for a while', f: r => boon(r, 'nightBurn', 30, 14) }] },
    { id: 'lens', n: 'The travelling glass-seller', x: () => 'A glass-seller has crossed half the world with one good telescope and a great many bad ones.', ic: 'eye', o: [{ t: 'Buy the good one', d: () => `−${tv(26)} Ember. Everyone sees one tile further for a while`, c: 26, f: r => boon(r, 'sight', 1, 20) }, { t: 'Swap it for a story', d: () => `+${tv(10)} Song, and no telescope`, f: r => give.song(r, 10) }] },
    { id: 'letter', n: 'A letter with a seal', ok: r => S.realms.some(q => q.i !== r && q.alive && S.realms[r].met[q.i] && S.rel[r][q.i].st !== 'war'), who: r => rpick(S.realms.filter(q => q.i !== r && q.alive && S.realms[r].met[q.i] && S.rel[r][q.i].st !== 'war')).i, x: (c, w) => `${FACS[S.realms[w].fac].leader} has written to you. It is a long letter about weather, with one real question in the middle: how are you, really?`, ic: 'talk', o: [{ t: 'Write back, honestly', d: () => 'They think better of you', f: (r, c, w) => opin(w, r, 'letter', 9, .15) }, { t: 'Answer the weather and ask for a loan', d: () => `+${tv(26)} Ember. They notice`, f: (r, c, w) => { give.ember(r, 26); opin(w, r, 'letter', -5, .2); } }] },
    { id: 'ladder', n: 'The borrowed ladder', ok: r => S.villages.some(v => !v.gone && v.f[r] !== undefined && v.f[r] < 10), who: r => rpick(S.villages.filter(v => !v.gone && v.f[r] !== undefined && v.f[r] < 10)).i, x: (c, w) => `The people of ${S.villages[w].n} have found a ladder with your family's mark on it. They would like to return it. It is ninety years late.`, ic: 'village', o: [{ t: 'Tell them to keep it', d: () => 'Two more friendship with the village', f: (r, c, w) => befriend(r, S.villages[w], 2) }, { t: 'Ask about the late fee', d: () => `+${tv(20)} Ember`, f: r => give.ember(r, 20) }] },
    { id: 'recruit', n: 'Too young, too old', x: c => `Forty people outside ${c.n} want to join the watch. Some are too old for it and some are too young. All of them brought their own pots to wear.`, ic: 'sword', o: [{ t: 'Train them', d: () => 'Units cost 25% less for a while', f: r => boon(r, 'unitC', -25, 12) }, { t: 'Give them the bridges to mend instead', d: () => 'A pile of Craft for the city', f: (r, c) => { c.over += tv(20); } }] },
    { id: 'map', n: 'The map under the floor', x: c => `Someone in ${c.n} lifted a floorboard and found a map. It shows roads that are not there any more, going to places that might be.`, ic: 'eye', o: [{ t: 'Follow the longest road', d: () => 'Reveals land around you', f: (r, c) => { const nu = [], R = S.realms[r]; for (const j of within(c.t, 11)) if (hexDist(j, c.t) > 4 && (j * 31) % 3) mark(R, j, nu); notice(r, nu); } }, { t: 'Hang it in the hall', d: () => `+${tv(14)} Song`, f: r => give.song(r, 14) }] },
    { id: 'debt', n: 'A very fair question', x: c => `The lamplighters of ${c.n} ask why they, of all people, go home in the dark.`, ic: 'warm', o: [{ t: 'Pay them more', d: () => `−${tv(20)} Ember, +3 Warmth in the city for a while`, c: 20, f: (r, c) => { c.glad = 16; } }, { t: 'Give them the first hour of the night off', d: () => 'A Hearth Insight', f: r => give.ins(r, 'hearth') }] },
    { id: 'boat', n: 'The upside-down boat', ok: (r, c) => c.coast, x: c => `A boat has washed up at ${c.n}, upside down, with dry sand inside and a cat.`, ic: 'wave', o: [{ t: 'Study how it stayed dry', d: () => 'A Wave Insight', f: r => give.ins(r, 'wave') }, { t: 'Study the cat', d: () => '+3 Warmth in the city for a while', f: (r, c) => { c.glad = 14; } }] },
  ];
  function stir(r) {
    const R = S.realms[r]; S.stir++; if (S.news.some(n => n.big && n.turn >= S.turn - 1)) S.stir = Math.max(0, S.stir - 2); if (S.stir < 4 || S.tale || S.night || S.turn < 9 || !citiesOf(r).length || R.pendG) return; const c = rpick(citiesOf(r)), told = R.told || (R.told = []);
    const C = TALES.filter(q => !told.includes(q.id) && (!q.ok || q.ok(r, c))); if (!C.length) { R.told = []; return; } const T = rpick(C); told.push(T.id); S.stir = 0; S.tale = { id: T.id, c: c.i, w: T.who ? T.who(r) : -1 }; ev('tale', {});
  }
  function answerTale(r, i) { const q = S.tale, T = q && TALES.find(z => z.id === q.id); if (!T) return false; const o = T.o[i]; if (o.c && S.realms[r].ember < tv(o.c)) return false; S.tale = null; if (o.c) S.realms[r].ember -= tv(o.c); o.f(r, S.cities[q.c], q.w); return true; }

  /* ---------- winning ---------- */
  const FAME_WIN = () => Math.round(9000 * SPD().k), flamesNeed = () => Math.max(2, Math.floor(S.realms.length / 2));
  const flamesOf = r => S.cities.filter(c => c.cap && c.r === r && c.orig !== r).length;
  const songLead = r => { const F = S.realms.filter(q => q.alive).map(q => ({ i: q.i, f: q.fame })).sort((a, b) => b.f - a.f); return F.length < 2 ? 9 : F[0].i === r ? F[0].f / Math.max(1, F[1].f) : S.realms[r].fame / Math.max(1, F[0].f); };
  function end(r, how) { if (S.over) return; S.over = { r, how, turn: S.turn }; ev('over', S.over); }
  function finish() { let b = -1, bv = -1; for (const R of S.realms) if (R.alive) { const v = legacy(R.i); if (v > bv) { bv = v; b = R.i; } } end(b, 'dawn'); }
  function checkWin() {
    if (S.over) return; const live = S.realms.filter(q => q.alive); if (live.length === 1 && S.realms.length > 1) return end(live[0].i, 'flame'); if (S.o.human >= 0 && !S.realms[S.o.human].alive) { let b = live[0].i; for (const q of live) if (legacy(q.i) > legacy(b)) b = q.i; return end(b, 'fallen'); }
    if (S.lens) { if (S.cities[S.lens.c].r !== S.lens.r) S.lens = null; else if (--S.lens.left <= 0) return end(S.lens.r, 'lens'); else for (const q of S.realms) news(q.i, q.i === S.lens.r ? `The Great Lens turns. ${S.lens.left} turns to go` : `The ${FACS[S.realms[S.lens.r].fac].n} hold the Great Lens. ${S.lens.left} turns left to stop them`, { ic: 'star', big: 1, t: q.seen[S.cities[S.lens.c].t] ? S.cities[S.lens.c].t : -1 }); }
    for (const R of live) { if (flamesOf(R.i) >= flamesNeed()) return end(R.i, 'flame'); if (S.age >= 3 && R.fame >= FAME_WIN() && songLead(R.i) >= 1.5) return end(R.i, 'song'); }
  }

  /* ---------- one turn of the world ---------- */
  function worldTick() {
    checkWin(); if (S.over) return; S.hist.push(S.realms.map(R => R.alive ? legacy(R.i) : 0)); S.turn++; S.tin++;
    for (const q of S.roads) { S.road[q.p[q.i]] = 1; ev('road', { t: q.p[q.i] }); q.i++; } S.roads = S.roads.filter(q => q.i < q.p.length);
    if (S.deals.some(d => d.until <= S.turn)) { for (const d of S.deals) if (d.until <= S.turn) for (const r of [d.a, d.b]) { S.realms[r].res = null; news(r, `Your deal with the ${FACS[S.realms[r === d.a ? d.b : d.a].fac].n} has run out`, { ic: 'talk' }); } S.deals = S.deals.filter(d => d.until > S.turn); }
    for (const c of S.cities) if (c.glad > 0) c.glad--; talkTick(); villagesTurn(); if (!S.night && S.tin >= SPD().day) startNight(); else if (S.night && S.tin >= SPD().day + SPD().night) dawn();
  }
  function endRealm(r) { if (!S.realms[r].alive) return; for (const u of unitsOf(r)) if (u.ord && u.ord.k === 'go' && u.mp > 0 && !u.acted) goTo(u, u.ord.t, u.ord.near); endUnits(r); cityShots(r); }
  /* Everyone after the player: rivals one by one, then the Murk, then the world. A generator, so the page can draw between them */
  function* passTurn() {
    const me = S.o.human; if (me >= 0) endRealm(me);
    for (const R of S.realms) { if (R.i === me || !R.alive || S.over) continue; startTurn(R.i); think(R.i); endRealm(R.i); yield R.i; }
    murkTurn(); worldTick(); yield -1; if (S.over || me < 0 || !S.realms[me].alive) return; startTurn(me); for (const u of unitsOf(me)) if (u.ord && u.ord.k === 'go') goTo(u, u.ord.t, u.ord.near); for (const u of unitsOf(me)) if (u.ord && u.ord.k === 'auto') scout(u); for (const c of citiesOf(me)) if (c.auto) steward(c); stir(me);
  }
