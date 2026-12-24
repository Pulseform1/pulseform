  /* ---------- how rivals play. The same code runs stewards, scouts on their own and the hints for the player ----------
     Everything is a score: what would this give, for what it costs, for a realm with this temper? */
  const TMP = r => FACS[S.realms[r].fac].t;
  // how much a realm wants each yield. A steward's focus pulls one of them up
  function wants(r, c) {
    const R = S.realms[r], t = TMP(r), g = R.plan.goal, w = [1.15, 1.2 + (S.age < 1 ? .1 : 0), 1, 1 + t.lore * .45 + (g === 'lens' ? .35 : 0), .8 + t.song * .5 + (g === 'song' ? .6 : 0)];
    if (R.inc[EM] < 3 + S.age * 2 || R.ember < nightNeed(r) * .6) w[EM] += .5; if (c) { const q = c.last || (c.last = cityCalc(c)); if (q.y[FO] < 4 + c.pop * .7) w[FO] += .55; if (q.y[CR] < 3 + c.pop * .5) w[CR] += .4; if (c.focus !== null && c.focus !== undefined) w[c.focus] += 1.6; } return w;
  }
  const dot = (y, w) => y[0] * w[0] + y[1] * w[1] + y[2] * w[2] + y[3] * w[3] + y[4] * w[4];
  // Ember a realm should hold when the Night begins
  function nightNeed(r) { let b = 0; for (const c of citiesOf(r)) b += nightBurn(c); const inc = S.realms[r].inc[EM] + (S.night ? b : 0), left = S.night ? toDawn() : SPD().night, net = b - inc; return Math.max(0, net * left * 1.1 + 6); }
  // Ember that can be spent today without going dark later
  function spareEmber(r) { const R = S.realms[r], n = nightNeed(r); if (S.night) return R.ember - n; const left = SPD().day - S.tin, gain = Math.max(0, R.inc[EM]) * left * .7; return R.ember - Math.max(0, n - gain); }

  /* ---------- where a new family goes and what it does ---------- */
  function bestWork(c, all) {
    const r = c.r, w = wants(r, c), L = resOf(r), out = []; for (const t of growTiles(c)) {
      const mineT = S.own[t] === c.i, rs = resKnown(r, t), d = hexDist(t, c.t); let near = 0; for (let e = 0; e < 6; e++) { const j = NB[t * 6 + e]; if (j >= 0 && S.own[j] === c.i && isTown(j)) near++; }
      for (const i of workOpts(t, r)) { let v = dot(tileY(t, r, i, c), w); if (rs && IMPI[rs.imp] === i) v += rs.k === 'l' ? (L[rs.id] > 0 ? 1.2 : 5) : rs.k === 's' ? (L[rs.id] > 0 ? 1 : 3.2) : .6; if (!mineT) v += .5 + (S.map.nat[t] ? 0 : .3); v -= near * .55 + (d > 2 ? .35 : 0); if (TMP(r).song > .8 && S.map.cov[t] === C_WOODS && !KEEPS[IMPS[i].id]) v -= 1.2; out.push({ t, i, v }); }
    }
    if (all) return out; let b = null; for (const q of out) if (!b || q.v > b.v) b = q; return b;
  }
  function grow(c) { while (c.grow > 0) { const b = bestWork(c); if (!b) break; if (!settleFamily(c.i, b.t, b.i)) break; } }

  /* ---------- what a city should build ---------- */
  function wardWorth(c, w, t, W) {
    const [a] = wardAdj(c, w, t), y = WARDS[w].base.map((v, k) => v + a[k] + WARDS[w].b[0].y[k] * .55); let v = dot(y, W) + (WARDS[w].warm ? 3 : 0); const p0 = c.plz === S.turn ? c.pl0 : (c.plz = S.turn, c.pl0 = plazasOf(c).length), p = plazasOf(c, t); if (p.length > p0) for (const q of p) if (q.includes(t)) v += dot(plazaY(c, q, w, t), W) * .95;
    if (S.imp[t]) v -= dot(tileY(t, c.r, S.imp[t], c), W) * .9; const rs = resKnown(c.r, t); if (rs) v -= rs.k === 'l' ? 5 : rs.k === 's' ? 2.5 : 1.2; if (WARDS[w].id === 'bastion') v += 1.5 + (wars(c.r).length ? 5 : 0); if (WARDS[w].id === 'beacon') v += 2.2; return v;
  }
  function bestSpot(c, w, W = wants(c.r, c)) { let b = -1, bv = -1e9; for (const t of wardSpots(c, w)) { const v = wardWorth(c, w, t, W); if (v > bv) { bv = v; b = t; } } return [b, bv]; }
  function wonderSpot(c, wi) { const W = wants(c.r, c); let b = -1, bv = -1e9; for (const t of wonderSpots(c, wi)) { let v = -dot(S.imp[t] ? tileY(t, c.r, S.imp[t], c) : [0, 0, 0, 0, 0], W) - (S.map.res[t] ? 2 : 0) + (plazasOf(c, t).length - plazasOf(c).length) * 2.4; if (v > bv) { bv = v; b = t; } } return [b, bv]; }
  function armyWant(r) {
    const R = S.realms[r], n = citiesOf(r).length, t = TMP(r), w = wars(r).length; let v = .8 + n * (.62 + t.war * .5) + (w ? 2 + n * .4 : 0) + S.age * .35; if (S.tin > SPD().day * .5 || S.night) v += 1 + n * .35; if (R.plan.goal === 'flame') v *= 1.35; if (R.plan.foe >= 0) v += 2; if (R.inc[EM] < 0 && R.ember < 50) v *= .7; return v;
  }
  /* scores for everything a city could start: [{ it, v, cost, turns }] best first */
  function itemScores(c, o = {}) {
    const r = c.r, R = S.realms[r], W = wants(r, c), out = [], q = c.last || (c.last = cityCalc(c)), craft = Math.max(1, q.y[CR]), us = unitsOf(r), army = us.filter(u => !isHelper(u.k) && UNITS[u.k].cl !== 'scout').length + S.cities.reduce((a, z) => a + (z.r === r && z !== c ? z.q.filter(i => i[0] === 'u' && i !== 'u:settler').length : 0), 0), scouts = us.filter(u => UNITS[u.k].cl === 'scout').length, set = us.filter(u => u.k === 'settler').length + S.cities.reduce((a, z) => a + (z.r === r && z !== c && z.q[0] === 'u:settler' ? 1 : 0), 0), want = armyWant(r), nc = citiesOf(r).length, danger = R.plan.danger && R.plan.danger[c.i] || 0;
    for (const p of buildOpts(c)) {
      const [k, a] = p.it.split(':'); let v = 0, it = p.it; const left = Math.max(4, p.cost - (c.prog[p.it] || 0));
      if (k === 'w') { const [t, s] = bestSpot(c, +a, W); if (t < 0) continue; it = `w:${a}:${t}`; v = s / left * 100; }
      else if (k === 't') { const t = wardTile(c, +a), B = WARDS[a].b[S.tier[t]]; v = (dot(B.y, W) + (B.warm || 0) * (moodOf(q.warm) < 3 ? 2 : .8) + (B.def && wars(r).length ? 3 : 0)) / left * 100; }
      else if (k === 'b') { const B = BLDI[a]; v = (dot(B.y || [0, 0, 0, 0, 0], W) + (B.slot ? 4 : 0) + (B.wall ? (danger * 3 + (wars(r).length ? 2 : .35) + (c.cap ? .4 : 0)) : 0) + (a === 'grid' ? nightBurn(c) * .3 : 0) + (a === 'granary' ? 2 : 0)) / left * 100; }
      else if (k === 'x') { const tn = left / craft; if (tn > (S.o.speed === 2 ? 30 : 20) || S.cities.some(z => z.r === r && z !== c && z.q.some(i => i.startsWith('x:')))) continue; const [t, s] = wonderSpot(c, WONI[a]); if (t < 0) continue; it = `x:${a}:${t}`; v = (dot(WONS[WONI[a]].y, W) + 6 + S.age * 5 + s + (WONS[WONI[a]].gives ? 5 : 0) + TMP(r).song * 5) / left * 100 * (tn < 10 ? 1.25 : .9); }
      else if (k === 'l') { if (S.cities.some(z => z.r === r && z !== c && z.q.some(i => i[0] === 'l'))) continue; v = (left / craft < 16 ? 60 : 12); }
      else if (a === 'settler') { if (set >= (nc >= 4 ? 2 : 1) || S.night || nc >= cityCap(r) + 1 || danger > 1 || (c.pop < 2 && S.turn < 6) || !S.o.speed && S.age > 2) continue; const s = siteFor(r, c.t); if (!s) continue; v = (9 + Math.min(12, s.v * .42) + TMP(r).grow * 6 - Math.max(0, nc - cityCap(r) + 1) * 9) / left * 62; }
      else { const U = UNITS[a]; if (U.cl === 'scout') v = scouts < 1 && S.turn < 60 ? 11 : 0; else if (U.cl === 'siege') v = (R.plan.foe >= 0 || (R.plan.goal === 'flame' && S.age > 0)) && us.filter(u => UNITS[u.k].cl === 'siege').length < (R.plan.goal === 'flame' ? 3 : 2) ? 10 : 0; else if (U.cl === 'ship') v = R.plan.sea && us.filter(u => UNITS[u.k].cl === 'ship').length < 1 + S.age ? 5 : 0; else { const need = want - army; v = need > 0 ? Math.min(24, 5 + need * 4.2) * (.75 + Math.max(U.str, U.rs || 0) / (24 + S.age * 17) * .4) * (U.cl === 'bow' ? .9 : 1) : -1; if (danger) v += danger * 6; if (R.inc[EM] < -2 && R.ember < 30) v *= .5; } }
      if (c.prog[it]) v *= 1 + Math.min(1, c.prog[it] / p.cost); if (o.noise) v *= .92 + rnd() * .16; if (v > 0) out.push({ it, v, cost: p.cost, turns: Math.max(1, Math.ceil(left / craft)) });
    }
    return out.sort((a, b) => b.v - a.v);
  }
  function steward(c) { grow(c); c.q = c.q.filter(it => itemOk(c, it)); const danger = S.realms[c.r].plan.danger && S.realms[c.r].plan.danger[c.i]; if (c.q.length && !(danger > 1 && c.q[0][0] !== 'u' && c.q[0][0] !== 'l')) return; const L = itemScores(c, { noise: 1 }); if (L.length) { c.q = c.q.filter(i => i !== L[0].it); c.q.unshift(L[0].it); if (c.q.length > 2) c.q.length = 2; } }

  /* ---------- where a new city would do well ---------- */
  function siteWorth(t, r) {
    const M = S.map, R = S.realms[r], L = resOf(r); let v = 0; for (const j of within(t, 3)) { if (!R.seen[j]) continue; const d = hexDist(t, j), k = d === 1 ? 1 : d === 2 ? .75 : .4; if (S.own[j] >= 0) { v -= .3 * k; continue; } if (M.nat[j]) { v += 4 * k; continue; } if (M.rel[j] === R_MOUNT) { v += (md(r, 'mount') ? 1.6 : .1) * k; continue; } const y = TERR[M.terr[j]].y, z = COVR[M.cov[j]].y; v += (y[0] * .5 + y[1] * .5 + y[2] * .4 + z[0] * .4 + z[1] * .4 + (M.rel[j] ? .35 : .15)) * k; const q = resKnown(r, j); if (q) v += (q.k === 'l' ? (L[q.id] > 0 ? 1.4 : 4.2) : q.k === 's' ? 2.2 : 1.6) * k; if (M.riv[j]) v += .3 * k * (md(r, 'riverE') ? 2.2 : 1); if (M.terr[j] === T_DUNE) v += md(r, 'duneE') * 1.3 * k; if (M.terr[j] === T_STEPPE) v += md(r, 'steppeF') * .5 * k; if (isWater(M.terr[j])) v += md(r, 'coastF') * .35 * k; }
    if (M.fresh[t]) v += 3.5; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && M.terr[j] === T_COAST) { v += 2.2; break; } } return v;
  }
  // the best known place within reach of `from`: { t, v }
  function siteFor(r, from, far = 11) {
    const R = S.realms[r], k = 'site' + r; if (R.plan[k] && R.plan[k].turn === S.turn && R.plan[k].from === from) return R.plan[k].s; const cs = citiesOf(r), taken = unitsOf(r).filter(u => u.k === 'settler' && u.goal >= 0).map(u => u.goal); let b = null;
    for (const t of within(from, far)) { if (!R.seen[t] || !canFound(t, r) || taken.some(g => hexDist(g, t) < 4)) continue; let dm = 99; for (const c of cs) dm = Math.min(dm, hexDist(c.t, t)); if (cs.length && dm > 9) continue; let foe = 0; for (const c of S.cities) if (c.r !== r && hexDist(c.t, t) < 6) foe++; if (S.hollows.some(h => !h.gone && hexDist(h.t, t) < 3)) foe += 1.5; const v = siteWorth(t, r) - hexDist(from, t) * .75 - foe * 4 - Math.max(0, dm - 6) * 1.2; if (!b || v > b.v) b = { t, v }; }
    if (b && b.v < 6) b = null; R.plan[k] = { turn: S.turn, from, s: b }; return b;
  }

  /* ---------- research, traditions, creeds, gifts ---------- */
  const AIV = { sow: 10, star: 10, dig: 8, smelt: 10, bow: 6, raft: 5, chant: 9, herd: 6, barter: 11, ride: 5, water: 9, oil: 9, paper: 10, iron: 9, ledger: 11, crop: 8, mason: 7, ship: 6, herald: 6, fest: 9, clean: 10, glass: 11, press: 10, steam: 11, bank: 11, powder: 9, nav: 5, rails: 6, steel: 9, opera: 9, glassh: 11, sunglass: 12, spark: 13, heal: 8, charter: 7, auto: 8, sky: 9, voice: 11, prism: 12, lens: 30 };
  function discWorth(r, id) {
    const R = S.realms[r], t = TMP(r), D = DISC[id], w = wars(r).length; let v = AIV[id] || 5; for (const u of D.u || []) { if (u[0] === 'u') v += t.war * 4 + w * 4; if (u.startsWith('x:')) v += t.song * 2; } if (D.k === 'star') v += t.lore * 3; if (D.k === 'wave') v += t.trade * 2.5; if (D.k === 'hearth') v += t.grow * 2; if (D.k === 'blade') v += t.war * 3 + w * 3;
    if (id === 'raft' || id === 'ship' || id === 'nav') { const co = citiesOf(r).filter(c => c.coast).length; v += co * 1.6 + (md(r, 'coastF') ? 5 : 0) + (R.plan.stuck ? 9 : 0); } if (id === 'smelt' && R.plan.hills) v += 2; if (id === 'mason' && md(r, 'mount')) v += 2; if (R.plan.goal === 'lens' && S.age >= 2 && ['glass', 'press', 'sunglass', 'prism', 'spark', 'steam'].includes(id)) v += 14; if (id === 'oil' && S.tin > SPD().day * .3) v += 4; return v;
  }
  function pickResearch(r) { const L = discList(r); let b = null, bv = -1; for (const id of L) { const v = discWorth(r, id) / Math.pow(discCost(r, id), .8) * (.9 + S.realms[r].bias * .1 + ((id.charCodeAt(0) + r * 5) % 7) * .025); if (v > bv) { bv = v; b = id; } } return b; }
  function modsWorth(r, m) {
    const cs = citiesOf(r), n = cs.length, t = TMP(r), W = wants(r), y = S.realms[r].inc, cnt = {}; let v = 0; for (const c of cs) for (const q of within(c.t, 3)) if (S.own[q] === c.i && S.imp[q]) { const id = IMPS[S.imp[q]].id; cnt[id] = (cnt[id] || 0) + 1; }
    for (const k in m) { const x = m[k], z = k.match(/^([a-z]+)([0-4])$/); if (z && IMPI[z[1]]) v += ((cnt[z[1]] || 0) + n * .3) * x * W[+z[2]]; else if (z && z[1] === 'cen') v += n * x * W[+z[2]]; else if (z && z[1] === 'plaza') v += ((S.realms[r].plz || 0) + n * .6) * x * W[+z[2]]; else if (/^p[FCELS]$/.test(k)) { const i = 'FCELS'.indexOf(k[1]); v += Math.max(3, y[i]) * x / 100 * W[i] * 1.1; }
      else v += ({ grow: n * .14, warm: n * 1.5, settle: n < cityCap(r) ? -.05 * (3 + t.grow * 3) : -.01, newpop: n < cityCap(r) ? 3 : .5, cap: 1.6, wardC: -.11 * (2 + n * .7), bldC: -.1 * (2 + n * .7), wonC: -.07 * (1 + t.song * 2), str: .5 + t.war * 1.4, strHome: .5, unitC: -.05 * (2 + t.war * 5), strBeast: .35, hollow: .02, spoils: 1 + t.war * 4, mpFoot: 1.5 + t.war * 3, routes: 4 + S.age, routeE: S.realms[r].routes.length + .5, nightBurn: -.09 * n, gift: .04, fame: .13 * (1 + t.song * 1.2), draw: S.realms[r].nT < 6 ? 4 : 1, bld1: n * 1.3, insight: .16, heal: .12, sight: 1.4, harbC: -.02 }[k] || 0) * x; }
    return v;
  }
  function bestTrad(r) { const p = S.realms[r].pendT[0]; let b = p[0], bv = -1e9; for (const id of p) { const v = modsWorth(r, TRADS[TRADI[id]].m) * (S.realms[r].human ? 1 : .85 + rnd() * .3); if (v > bv) { bv = v; b = id; } } return b; }
  function bestCreed(r) { let b = null, bv = -1e9; for (const c of creedsOpen(r)) { const v = modsWorth(r, c.m); if (v > bv) { bv = v; b = c.id; } } return [b, bv]; }
  function bestGift(r) { const R = S.realms[r], n = citiesOf(r).length, V = { family: 10, cache: R.ember < nightNeed(r) ? 12 : 7, wise: 8.5, songs: 8, squad: 5 + TMP(r).war * 4 + (wars(r).length ? 4 : 0), wagons: n < cityCap(r) ? 9 + TMP(r).grow * 2 : 1, hands: 3 + n * 1.3, charts: 3, mend: 2 }; return R.pendG.g.slice().sort((a, b) => V[b] - V[a])[0]; }
  function setGoal(r) { const R = S.realms[r], t = TMP(r), y = R.inc, m = (f) => sum(S.realms.filter(q => q.alive).map(f)) / Math.max(1, S.realms.filter(q => q.alive).length) || 1, L = [['lens', t.lore + y[LO] / m(q => Math.max(1, q.inc[LO])) * .5], ['song', t.song * .9 + R.fame / Math.max(1, m(q => q.fame)) * .5], ['flame', t.war * 1.05 + might(r) / Math.max(1, m(q => might(q.i))) * .45]]; L.sort((a, b) => b[1] - a[1]); R.plan.goal = L[0][0]; }

  /* ---------- looking for things ---------- */
  function scout(u) {
    const r = u.r, R = S.realms[r], C = []; const beast = t => { for (const j of within(t, 1)) { const a = armyAt(j); if (a && a.r === MURK && R.vis[j]) return true; } return false; };
    for (let t = 0; t < MN; t++) { if (!R.seen[t] || (isWater(S.map.terr[t]) && UNITS[u.k].cl !== 'ship' && !md(r, 'afloat')) || (S.map.rel[t] === R_MOUNT && !md(r, 'mount'))) continue; const d = hexDist(u.t, t); if (d > 22 || !d) continue; let k = 0; if (S.map.ruin[t] === 1 && !isWater(S.map.terr[t])) k += 9; for (let e = 0; e < 6; e++) { const j = NB[t * 6 + e]; if (j < 0) continue; if (!R.seen[j] && !deepMurk(j)) k += 1; if (S.vil[j] >= 0 && S.villages[S.vil[j]].f[r] === undefined) k += 7; } if (k) C.push([Math.min(k, 10) * 1.3 - d * 1.05 + ((t * 13 + u.id * 7) % 10) * .06, t]); }
    C.sort((a, b) => b[0] - a[0]); for (const [, t] of C.slice(0, 5)) { if (beast(t) && u.hp < 80) continue; const p = pathTo(u, t, 0, 900); if (p && p.length) { walk(u, p); return true; } } R.plan.doneScout = (R.plan.doneScout || 0) + 1; return false;
  }

  /* ---------- soldiers ---------- */
  // the best fight a unit could pick from where it can walk to: { from, at, v }
  function bestStrike(u, brave = 0) {
    const U = UNITS[u.k], r = u.r, R = S.realms[r], rng = U.rng || 1, far = Math.ceil(u.mp / .75) + rng; if (U.cl === 'civil' || u.mp <= 0) return null; const T = []; for (const id in S.units) { const q = S.units[id]; if (foes(r, q.r) && R.vis[q.t] && hexDist(q.t, u.t) <= far && !(S.uh[q.t] === q.id && S.ua[q.t])) T.push(q.t); } for (const c of S.cities) if (c.r !== r && foes(r, c.r) && R.seen[c.t] && hexDist(c.t, u.t) <= far) T.push(c.t); if (!T.length) return null;
    const m = reach(u); let b = null; const t0 = u.t, mp0 = u.mp, mv0 = u.moved; for (const t of new Set(T)) for (const j of within(t, rng)) {
      const q = m.get(j); if (!q || q.pass || (j !== t0 && q.mp <= 0) || j === t || (U.cl === 'siege' && j !== t0)) continue; u.t = j; u.mp = j === t0 ? mp0 : q.mp; const f = canAttack(u, t); if (f) { const o = odds(u, t, f), hp = f.k === 'city' ? f.c.hp : f.u.hp, kill = o.out >= hp * 1.02 && !(f.k === 'city' && o.shot); let v = f.k === 'help' ? 45 : kill ? 48 + (f.k === 'city' ? 120 : UNITS[f.u.k].cl === 'siege' ? 20 : 8) : o.out * (f.k === 'city' ? 1.15 : .85); v -= o.back >= u.hp ? 90 : o.back * (1.05 - brave * .5) * (u.hp < 45 ? 1.4 : 1); if (o.shot) v += 5; if (!litAt(j, r) && S.night) v -= 5; v += S.map.rel[j] === R_HILL ? 1.5 : 0; if (hexDist(j, t) > 1) v += 2; if (f.u && f.u.r === MURK && S.own[t] >= 0 && S.cities[S.own[t]].r === r) v += 9; if (!b || v > b.v) b = { from: j, at: t, v, kill }; } u.t = t0; u.mp = mp0; u.moved = mv0;
    }
    if (b) b.map = m; return b;
  }
  function doStrike(u, s) { if (s.from !== u.t) walk(u, pathIn(s.map, s.from)); if (S.units[u.id] && u.t === s.from && canAttack(u, s.at)) { attack(u, s.at); return true; } return false; }
  function restAt(u) { const cs = citiesOf(u.r); let b = null, bd = 99; for (const c of cs) { const d = hexDist(c.t, u.t); if (d < bd) { bd = d; b = c; } } if (!b) return false; if (bd <= 1 || (realmAt(u.t) === u.r && !threatNear(u.t, u.r, 2))) { u.camp = Math.max(1, u.camp); return true; } const p = pathTo(u, b.t, 1, 900); if (p && p.length) { walk(u, p); return true; } return false; }
  const threatNear = (t, r, d) => { let n = 0; for (const j of within(t, d)) { const a = armyAt(j); if (a && foes(r, a.r) && S.realms[r].vis[j]) n++; } return n; };
  function moveUnits(r) {
    const R = S.realms[r], P = R.plan, cs = citiesOf(r), all = unitsOf(r), army = all.filter(u => !isHelper(u.k) && UNITS[u.k].cl !== 'scout' && UNITS[u.k].cl !== 'ship'), brave = TMP(r).war * .5 + (P.foe >= 0 ? .2 : 0);
    // Wayfarers first: found, or walk to the best place
    for (const u of all.filter(q => q.k === 'settler')) {
      if (!cs.length && S.turn < 4) { if (canFound(u.t, r)) { found(u.id); continue; } } let g = u.goal; if (g === undefined || g < 0 || !canFound(g, r)) { u.goal = -1; const s = siteFor(r, u.t, 12); g = u.goal = s ? s.t : -1; } if (g < 0) { if (canFound(u.t, r) && (S.turn - (u.born || (u.born = S.turn)) > 6)) found(u.id); else if (!canFound(u.t, r)) restAt(u); continue; }
      if (u.t === g) { found(u.id); continue; } const p = pathTo(u, g, 0, 1400); if (!p) { u.goal = -1; u.bad = (u.bad || 0) + 1; if (canFound(u.t, r) && u.bad > 2) found(u.id); continue; } if (p.length > 1 && threatNear(p[Math.min(p.length, 2) - 1], r, 2) && !armyAt(u.t)) { continue; } walk(u, p); if (S.units[u.id] && u.t === g && canFound(g, r)) found(u.id);
    }
    for (const u of all.filter(q => UNITS[q.k].cl === 'scout')) { if (!S.units[u.id]) continue; if (u.hp < 45 && restAt(u)) continue; if (S.night && !litAt(u.t, r)) { restAt(u); continue; } if (!scout(u)) { const s = bestStrike(u); if (s && s.v > 25) doStrike(u, s); else restAt(u); } }
    // anyone who can win a fight right now does. Shooters go first
    const order = army.slice().sort((a, b) => (UNITS[b.k].rs ? 1 : 0) - (UNITS[a.k].rs ? 1 : 0)); for (let pass = 0; pass < 2; pass++) for (const u of order) { if (!S.units[u.id] || u.acted || u.mp <= 0) continue; const s = bestStrike(u, brave); if (s && s.v > (pass ? 4 : 14)) doStrike(u, s); }
    for (const u of all.filter(q => UNITS[q.k].cl === 'siege')) if (S.units[u.id]) { const s = bestStrike(u, 1); if (s && s.v > 3) doStrike(u, s); }
    // who does what: guard the threatened, relight the dark, clear hollows, go to war, or stand at home
    const free = army.filter(u => S.units[u.id] && !u.acted && u.mp > 0), used = new Set(), send = (u, t, near) => { used.add(u.id); if (hexDist(u.t, t) <= near && canStop(u, u.t)) { u.camp = Math.max(1, u.camp); return true; } const p = pathTo(u, t, near, 1100); if (!p) return false; if (p.length) walk(u, p); return true; };
    for (const u of free) if (u.hp < 38 + (S.night ? 8 : 0)) { used.add(u.id); restAt(u); } const pick = (t, f) => { let b = null, bd = 99; for (const u of free) { if (used.has(u.id) || !S.units[u.id] || (f && !f(u))) continue; const d = hexDist(u.t, t); if (d < bd) { bd = d; b = u; } } return b; };
    for (const c of cs) { const n = P.danger[c.i] || 0; for (let k = 0; k < Math.min(3, Math.ceil(n)); k++) { const u = pick(c.t); if (u && hexDist(u.t, c.t) < 12) send(u, c.t, k ? 2 : 1); } }
    for (const c of cs) for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.dark[t] && !isWater(S.map.terr[t]) && !S.ua[t]) { const u = pick(t, q => hexDist(q.t, t) < 5); if (u) send(u, t, 0); }
    // stay near the lamps at Night unless there is a war to win
    if (!S.night || P.foe >= 0) {
      if (!S.night && SPD().day - S.tin > 2) for (const h of S.hollows) { if (h.gone || deepMurk(h.t) || !R.seen[h.t]) continue; let d = 99; for (const c of cs) d = Math.min(d, hexDist(c.t, h.t)); if (d > 8 + S.age) continue; const g = armyAt(h.t), need = g ? 2 : 1; const team = []; for (let k = 0; k < need + (TMP(r).war > .4 ? 1 : 0); k++) { const u = pick(h.t, q => q.hp > 62 && hexDist(q.t, h.t) < 12); if (u) { team.push(u); used.add(u.id); } } if (!team.length || (team.length < need && UNITS[team[0].k].str < UNITS[BEASTS[S.age]].str + 6)) { team.forEach(u => used.delete(u.id)); continue; } for (const u of team) { if (!g && !S.ua[h.t]) { const p = pathTo(u, h.t, 0, 1100); if (p) walk(u, p); } else send(u, h.t, UNITS[u.k].rng > 1 ? 2 : 1); } }
      if (P.foe >= 0 && P.target >= 0) { const tc = S.cities[P.target]; if (tc && tc.r === P.foe) { const G = free.filter(u => S.units[u.id] && !used.has(u.id) && u.hp > 55), close = G.filter(u => hexDist(u.t, tc.t) <= 4).length, enough = close >= Math.min(3 + S.age * .5, Math.max(2, G.length * .6)); const keep = Math.min(cs.length, Math.ceil(G.length * (TMP(r).war > .6 ? .18 : .34))); G.sort((a, b) => hexDist(a.t, tc.t) - hexDist(b.t, tc.t)); G.forEach((u, i) => { if (i >= G.length - keep) return; send(u, tc.t, enough ? (UNITS[u.k].rng || 1) : 4); }); for (const u of all.filter(q => UNITS[q.k].cl === 'siege' && S.units[q.id] && !q.acted)) { const p = pathTo(u, tc.t, 2, 1100); if (p && p.length && (enough || hexDist(u.t, tc.t) > 5)) walk(u, p); } } }
    }
    // the rest stand by the edge of the land, one to a city, on good ground
    for (const c of cs.slice().sort((a, b) => threatNear(b.t, r, 5) - threatNear(a.t, r, 5))) { const u = pick(c.t); if (!u) break; if (hexDist(u.t, c.t) <= 2 && realmAt(u.t) === r) { used.add(u.id); u.camp = Math.max(1, u.camp); } else send(u, c.t, 2); } for (const u of free) if (S.units[u.id] && !used.has(u.id)) { if (realmAt(u.t) === r) u.camp = Math.max(1, u.camp); else restAt(u); }
    for (const u of all.filter(q => UNITS[q.k].cl === 'ship')) { if (!S.units[u.id]) continue; const s = bestStrike(u, brave); if (s && s.v > 8) doStrike(u, s); else if (u.hp > 60 && !S.night) scout(u); }
    for (const u of all.filter(q => UNITS[q.k].cl === 'siege')) if (S.units[u.id] && P.foe < 0 && realmAt(u.t) !== r) restAt(u);
  }

  /* ---------- rivals between themselves, and toward the player ---------- */
  function talk(r) {
    const R = S.realms[r], t = TMP(r), P = R.plan, met = S.realms.filter(q => q.i !== r && q.alive && R.met[q.i]); if (!met.length) { P.foe = -1; return; } const mine = might(r), W = wars(r), me = S.o.human;
    const offer = (o, kind, off) => { if (o === me) { if ((R.lastAsk || -99) + (kind === 'trade' ? 7 : 4) > S.turn) return false; R.lastAsk = S.turn; ask(r, o, kind, off); return true; } if (judge(o, r, off).ok && judge(r, o, { give: off.get, get: off.give }).v > -30 * SPD().k * (1 + S.age)) { strike(r, o, off); return true; } return false; };
    for (const q of met) {
      const o = q.i, z = S.rel[r][o], op = z.op; if (z.st === 'war') { const w = peaceWish(r, o); if (!S.night && SPD().day - S.tin <= 2 && SPD().day - S.tin > 0 && z.truce < S.turn && w > -.9 && rnd() < .6) { if (o === me) { offer(o, 'truce', { give: [{ k: 'truce' }], get: [{ k: 'truce' }] }); continue; } if (peaceWish(o, r) > -.9) { nightTruce(r, o); continue; } } if (w > .1 && rnd() < .4) offer(o, 'peace', { give: [{ k: 'peace' }], get: [{ k: 'peace' }] }); continue; }
      if (rnd() < .16) { const a = resOf(r), b = resOf(o), g = Object.keys(a).filter(k => a[k] > 1 && RES[RESI[k]].k === 'l' && !(b[k] > 0)), h = Object.keys(b).filter(k => b[k] > 1 && RES[RESI[k]].k === 'l' && !(a[k] > 0)); if (g.length && h.length && op > -12) offer(o, 'trade', { give: [{ k: 'lux', id: g[0] }], get: [{ k: 'lux', id: h[0] }] }); else if (h.length && op > -10 && spareEmber(r) > 40) { const n = Math.round(worth(r, o, { k: 'lux' , id: h[0] }, true) * .7 / 5) * 5; if (n < spareEmber(r)) offer(o, 'trade', { give: [{ k: 'ember', n }], get: [{ k: 'lux', id: h[0] }] }); } }
      if (!z.roads && op >= 5 && rnd() < .12) offer(o, 'roads', { give: [{ k: 'roads' }], get: [{ k: 'roads' }] }); if (!z.pact && op >= 20 && rnd() < .2 && !W.some(x => S.rel[r][x].st === 'war' && S.rel[o][x].pact)) offer(o, 'pact', { give: [{ k: 'pact' }], get: [{ k: 'pact' }] });
      if (z.pact && op < -4 && rnd() < .3) endPact(r, o); if (o === me && op < -8 && mine > might(o) * 1.7 && rnd() < .06 && S.turn > 25) { const n = Math.round(Math.min(q.ember * .4, 30 * (1 + S.age) * SPD().k) / 5) * 5; if (n >= 15) offer(o, 'demand', { give: [], get: [{ k: 'ember', n }] }); }
    }
    /* choosing a war: somebody weak enough, near enough and disliked enough, with days left before the Night */
    P.foe = -1; const live = W.filter(o => S.rel[r][o].truce < S.turn); if (live.length) { live.sort((a, b) => might(a) - might(b)); P.foe = live[0]; }
    else if (!W.length && !S.night && S.turn > 14 && SPD().day - S.tin > (P.goal === 'flame' ? 4 : 6) && R.ember > 15 && R.weary < (P.goal === 'flame' ? 13 : 8)) {
      let b = -1, bv = 1; for (const q of met) { const z = S.rel[r][q.i]; if (z.pact || S.turn < z.calm) continue; const near = nearest(r, q.i); if (near.d > 15) continue; const ratio = mine / Math.max(1, might(q.i)), spite = z.spurned && S.turn - z.spurned < 12 ? .35 : 0; const v = (ratio - 1) * .8 + t.war * .75 - z.op * .028 - near.d * .035 + (P.goal === 'flame' ? .5 : 0) + (S.age >= 2 ? nearWin(q.i) * .9 : 0) + spite + (q.human ? [-.45, 0, .12, .25][S.o.level] : 0); if (v > bv) { bv = v; b = q.i; } }
      if (b >= 0 && rnd() < (P.goal === 'flame' ? .5 : .28)) { declare(r, b); P.foe = b; }
    }
    P.target = -1; if (P.foe >= 0) { let bv = -1e9; for (const c of citiesOf(P.foe)) { if (!R.seen[c.t]) continue; let d = 99; for (const m of citiesOf(r)) d = Math.min(d, hexDist(m.t, c.t)); const v = -d * 1.6 - cityPower(c).v * .35 - (c.hp - 60) * .06 + (c.cap ? 9 + (P.goal === 'flame' ? 12 : 0) : 0) + (c.orig === r ? 9 : 0); if (v > bv) { bv = v; P.target = c.i; } } }
  }
  function nearest(a, b) { let d = 99, t = -1; for (const c of citiesOf(b)) for (const q of citiesOf(a)) { const k = hexDist(c.t, q.t); if (k < d) { d = k; t = c.i; } } return { d, t }; }

  /* ---------- a rival's whole turn ---------- */
  function decide(r) {
    // everything that waits for an answer
    const R = S.realms[r]; while (R.pendT.length) takeTrad(r, bestTrad(r)); if (R.pendG) { takeGift(r, bestGift(r)); while (R.pendT.length) takeTrad(r, bestTrad(r)); const [c, v] = bestCreed(r); if (c && c !== R.creed && v > modsWorth(r, CREEDS[R.creed].m) * 1.05) setCreed(r, c, true); setGoal(r); }
    for (const u of unitsOf(r)) while (u.pp.length) { const p = u.pp[0], V = { drill: 5 + TMP(r).war * 2, wallp: 5, woodp: 4, cityp: R.plan.foe >= 0 ? 7 : 3, aimp: 7, farp: 5, medp: 4, lampp: 4 + (S.tin > SPD().day * .6 ? 3 : 0), eyep: 3, chasep: 5 }; takePromo(u, p.slice().sort((a, b) => V[b] - V[a])[0]); }
    if (!R.cur) { const id = pickResearch(r); if (id) research(r, id); } if (R.cur) { const k = DISC[R.cur].k; if (R.ins[k] > 0 && !R.used[R.cur] && (R.prog[R.cur] || 0) < discCost(r, R.cur) * .45) { useInsight(r, R.cur); if (!R.cur) { const id = pickResearch(r); if (id) research(r, id); } } }
  }
  function sense(r) {
    const R = S.realms[r], P = R.plan; P.danger = {}; for (const c of citiesOf(r)) { let n = 0; for (const j of within(c.t, 4)) { const a = armyAt(j); if (a && foes(r, a.r) && R.vis[j]) n += a.r === MURK ? .45 : 1; } if (c.hit) n += 1; P.danger[c.i] = n; }
    if (P.goal === undefined) setGoal(r); if (S.turn % 5 === r % 5) { const cs = citiesOf(r); P.stuck = cs.length > 0 && cs.length < cityCap(r) && !siteFor(r, cs[0].t, 14); P.sea = cs.some(c => c.coast) && (P.stuck || S.o.type === 'isles' || md(r, 'afloat')); }
  }
  function spend(r) {
    const R = S.realms[r]; let free = spareEmber(r); const danger = Object.values(R.plan.danger).some(v => v >= 2); if (free < 15) return;
    if (danger) { const c = citiesOf(r).sort((a, b) => R.plan.danger[b.i] - R.plan.danger[a.i])[0], k = unitOpts(r).filter(q => ['foot', 'bow'].includes(UNITS[q].cl)).sort((a, b) => UNITS[b].str - UNITS[a].str)[0]; if (k && buyCost(c, 'u:' + k) <= R.ember * .9 && armyAt(c.t) === undefined) { if (buy(c.i, 'u:' + k)) free = spareEmber(r); } }
    for (const u of unitsOf(r)) { const k = upTo(u); if (k && realmAt(u.t) === r && UNITS[u.k].cl !== 'scout') { const v = upCost(u, k); if (v < free * .6) { if (upgrade(u)) free -= v; } } }
    const vs = S.villages.filter(v => !v.gone && v.f[r] !== undefined && v.f[r] < 10); if (vs.length && rnd() < .3 + TMP(r).trade * .3) { const v = vs.sort((a, b) => b.f[r] - a.f[r])[0], k = vilGiftCost(r, v); if (k < free * .4) { if (giftVillage(r, v.i)) free -= k; } }
    const L = []; for (const c of citiesOf(r)) if (c.q.length && !['x', 'l'].includes(c.q[0][0]) && c.bought !== S.turn) { const k = buyCost(c, c.q[0]); if (k < free * .8) L.push([turnsFor(c, c.q[0]) * 2 - k / 20 + (c.q[0] === 'u:settler' ? 6 : 0) + (c.q[0][0] === 'w' ? 3 : 0), c, k]); } L.sort((a, b) => b[0] - a[0]); for (const [, c, k] of L) if (k < free * .8 && c.q.length && turnsFor(c, c.q[0]) > 1) { if (buy(c.i, c.q[0])) { free -= k; if (!c.q.length) steward(c); } }
    const k = kindleCost(r); if (free > k * 2.4) { let b = null, bv = 3.5; for (const c of citiesOf(r)) for (const t of growLand(c)) { const q = resKnown(r, t); let v = q ? (q.k === 'l' ? 5 : 3) : 0; if (S.map.nat[t]) v += 5; if (hexDist(t, c.t) < 3) v += 1; if (v > bv) { bv = v; b = [c, t]; } } if (b) kindle(b[0].i, b[1]); }
  }
  function think(r) {
    const R = S.realms[r]; if (!R.alive || S.over) return; sense(r); decide(r); talk(r); if (S.over || !R.alive) return; for (const c of citiesOf(r)) steward(c); moveUnits(r); decide(r); for (const c of citiesOf(r)) if (!c.q.length || c.grow > 0) steward(c); spend(r);
  }
