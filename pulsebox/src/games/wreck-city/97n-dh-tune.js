  /* ================= DEAD HIGHWAY: PERFORMANCE, ECONOMY AND THE SAVE (expansion phase 9) ================= */
  // timing hooks for the tests (nothing runs unless a test asks)
  const DHP = { on: false, step: 0, rend: 0, n: 0 };
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.perf = {
    boss: id => { const t0 = performance.now(), B = dhwBossModel(DH_BBY[id]), ms = performance.now() - t0; let tri = 0; for (const g of B.geos) tri += (g.index ? g.index.count : g.attributes.position.count) / 3; dhwBossFree(B); return { ms: Math.round(ms), tri: Math.round(tri) }; },
    start: () => { DHP.on = true; DHP.step = DHP.rend = DHP.n = 0; }, read: () => ({ step: DHP.step / Math.max(1, DHP.n), rend: DHP.rend / Math.max(1, DHP.n), n: DHP.n }),
    save: () => JSON.stringify(S.dh).length, pre: () => DHP.pre || 0, bossId: () => DHW.boss ? DHW.boss.id : null,
    lo: on => { X.saver = !!on; return X.saver; },
    horde: n => { const r = DH.run; if (!r) return 0; const ks = Object.keys(DH_ZK).filter(k => !DH_ZK[k].boss && k !== 'gold' && k !== 'red' && k !== 'gem'); for (let i = 0; i < n; i++) dhZMake(ks[i % Math.min(3, ks.length)], r.F.x + rr(-12, 12), DHW.fort.minZ - rr(8, 70)); return r.zs.length; },
    big: () => { const d = dhS(); d.best = Math.max(d.best, 200); d.tier = DH_TIERS.length - 1; for (const e of DH_EXP) d.exp[e.id] = 20; d.plat = []; for (let i = 0; i < 10; i++) d.plat.push({ t: DH_PLAT[i % DH_PLAT.length].id, w: 12, l: 12, uw: 4, ul: 4, sp: 0, c: '' }); d.v = 0; dhS(); DH.ver++; return dhPlats().length; },
  }; } catch (e) {}

  // a boss level: the boss is built while the level starts (behind the intro), not in the middle of the fight
  function dhBossPre(r) {
    const w = r && r.lv && r.lv.waves.find(q => q.boss); if (!w) return;
    setTimeout(() => { try { if (DH.run !== r || !DHW.on) return; const bd = w.boss; let B = DHW.boss; if (B && B.id === bd.id) return; dhwBossFree(B); B = DHW.boss = dhwBossModel(bd); B.g.visible = false; B.fresh = 1; DHW.sc.add(B.g); DHP.pre = (DHP.pre || 0) + 1; try { X.renderer.compile(DHW.sc, DHW.cam); } catch (e) {} } catch (e) {} }, 350);
  }
  // the economy in numbers, for the tests: what everything costs, and what the rewards add up to by a level
  function dhEcon(toL) {
    const T = DH_TIERS[DH_TIERS.length - 1], sum = a => a.reduce((s, v) => s + v, 0), cost = {};
    cost.tiers = sum(DH_TIERS.map(t => t.cost));
    cost.expand = sum(DH_EXP.map(e => { let s = 0; const cap = e.cap(T); for (let l = 0; l < cap; l++) s += e.c(l); return s; }));
    cost.equipOne = sum(DH_EQ.map(q => { let s = q.c; for (let l = 1; l < DH_QMAX; l++) s += dhQUp(q, l); return s; }));
    cost.hull = sum(DH_HULL.map(h => { let s = h.c; for (let l = 1; l < DH_HMAX; l++) s += dhHUp(h, l); return s; }));
    cost.plats = (() => { let s = 0; for (let n = 0; n < DH_PLATN.length; n++) { const P = DH_PLAT[Math.min(DH_PLAT.length - 1, n)]; s += Math.round(P.c * (1 + .5 * n)); for (let u = 0; u < 4; u++) s += 2 * Math.round(P.c * .35 * Math.pow(1.6, u)); } return s; })();
    cost.crew = sum(DH_CREW.map(c => { let s = 0; for (let l = 1; l < DH_CRMAX; l++) s += dhCrPromoCost(c, l).g; return s; }));
    const earn = { levels: 0, miles: 0, kills: 0, ach: sum(DH_ACH.map(a => a.g)), odo: sum(DH_ODO.map(q => q.g || 0)), coll: sum(DH_COLL.map(q => q.g || 0)) };
    let zs = 0, secs = 0;
    for (let L = 1; L <= toL; L++) { earn.levels += dhLevelReward(L); const m = DH_MILE.find(q => q.L === L); if (m) earn.miles += m.g; const lv = dhLevel(L);
      for (const w of lv.waves) { zs += w.n; earn.kills += w.n * 1.15 * lv.gearMul * 1.6; secs += w.n / w.rate + 18; } secs += 25; }
    return { cost, earn, zs, hours: secs / 3600 };
  }
  try { GAME.test.dh.perf.econ = L => dhEcon(L); } catch (e) {}
  try { GAME.test.dh.perf.run = f => f({ DH_ACH, DH_ODO, DH_COLL, DH_TIERS, dhLevelReward, dhLevel, DH_ZK, DH_MILE }); } catch (e) {}

  // the one-off rewards (achievements, level milestones, mileage and collection) scaled by DH_GK, once at load: the
  // screens read the same numbers, so what they promise is what is paid
  for (const L of [DH_ACH, DH_MILE, DH_ODO, DH_COLL]) for (const q of L) if (q.g > 0) q.g = Math.max(10, Math.round(q.g * DH_GK / 10) * 10);
