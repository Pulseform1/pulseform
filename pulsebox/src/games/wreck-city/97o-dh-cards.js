  /* ================= DEAD HIGHWAY: the upgrade cards =================
     Each level starts as a small truck with one gun and is built up on the road. Kills earn upgrade XP; at each
     milestone the game pauses and deals three cards (equipment, the vehicle, the platform) and the one picked is
     put on at once: new equipment goes onto the first free spot by itself, platforms grow the deck you can see.
     The run's build is its own: while a level runs it stands in for the garage's (the save keeps the garage's,
     see dhUcJson), and it is thrown away when the level ends. The garage decides what the cards can be: equipment
     and hull add-ons you own are in the deck at the level you raised them to, and the fortress tier sets how far
     the truck can grow. */
  // how much stronger the run's truck is on a later level (so a small truck can hold a hard road), and the head start
  const DHUC_K = { d: .1, h: .07, hs: 3, hsMax: 10 };
  const dhUcLk = (k, L) => 1 + DHUC_K[k] * Math.max(0, (L || 1) - 1);
  const DHUC = { on: false, g: null, rb: null, ui: null, last: '', t0: 0, ocT: 0, inBoom: false };
  const DH_UCF = ['exp', 'items', 'hull', 'plat', 'uid'];   // the garage fields a run swaps out
  const DH_RAR5 = [
    { n: 'COMMON', c: '#aab3bf', d: '#4a525e', w: 50 },
    { n: 'UNCOMMON', c: '#5ad35c', d: '#1d6a2a', w: 30 },
    { n: 'RARE', c: '#3fa2ff', d: '#173f8a', w: 14 },
    { n: 'EPIC', c: '#b862ff', d: '#4a1a8a', w: 5 },
    { n: 'LEGENDARY', c: '#ffc531', d: '#8a560a', w: 1.6 },
  ];
  const DH_UCCAT = { eq: 'EQUIPMENT', veh: 'VEHICLE', plat: 'PLATFORM' };

  /* ---------- the run's build ---------- */
  function dhUcJson() { const o = Object.assign({}, this); if (DHUC.on && DHUC.g) Object.assign(o, DHUC.g); return o; }
  const dhUcOwnLv = items => { const o = {}; for (const it of items || []) o[it.id] = Math.max(o[it.id] || 0, it.lv || 1); return o; };
  const dhUcEqRar = q => q.cat === 'legendary' ? 4 : q.c <= 260 ? 0 : q.c <= 800 ? 1 : q.c <= 2000 ? 2 : q.c <= 5000 ? 3 : 4;
  const dhUcWeapon = q => ['bolt', 'flame', 'pulse', 'rocket', 'drone', 'mortar', 'arc', 'beam', 'storm'].includes(q.k);
  // what the cards can deal: the cheap salvage everyone starts with, and whatever the garage owns (no gear makers: cards never pay currency)
  // equipment and hull add-ons join the deck as the road goes on (and anything an older save already owns stays in it);
  // they arrive at a level that rises with the level being played. Nothing is bought: the cards are the only way to build.
  const dhUcArr = L => Math.min(5, 1 + Math.floor((L || 1) / 10));
  function dhUcPool() {
    const G = DHUC.g || dhS(), own = dhUcOwnLv(G.items), L = DHUC.rb ? DHUC.rb.L : (DH.run ? DH.run.L : 1), a = dhUcArr(L), eq = [], hu = [];
    for (const q of DH_EQ) if (q.cat !== 'gear' && q.cat !== 'craft' && (own[q.id] || (q.lv || 0) <= L - 1)) eq.push([q, Math.max(own[q.id] || 1, a)]);
    for (const h of DH_HULL) { const o = (G.hull || {})[h.id]; if (o || (h.lv || 0) <= L - 1 && (h.c <= 350 || h.c < 120 * L)) hu.push([h, Math.max(o || 1, a)]); }
    return { eq, hu };
  }
  const dhUcTierL = L => { let t = 0; DH_TIERS.forEach((T, i) => { if (T.lvl <= L - 1) t = i; }); return t; };
  function dhUcMake(d, L) {
    // the truck a level starts with grows with the level itself (a steady road-hardened chassis), never less than an older save built
    const bT = Math.max(d.tier || 0, dhUcTierL(L)), TB = DH_TIERS[bT], capT = Math.min(DH_TIERS.length - 1, bT + 2), exp = {}, std = k => Math.floor(DH_EBY[k].cap(TB) * .6);
    for (const e of DH_EXP) exp[e.id] = 0;
    for (const k of ['armor', 'wheel', 'cabin', 'deco']) exp[k] = Math.max(d.exp[k] || 0, std(k));
    exp.wid = Math.floor(Math.max(d.exp.wid || 0, std('wid')) / 2); exp.len = Math.floor(Math.max(d.exp.len || 0, std('len')) / 2);
    const nG = 1 + Math.floor((L - 1) / 6);
    const rb = { exp, items: [], hull: {}, plat: [], uid: 1, capT, nG, slots: Math.min(DH_TIERS[capT].slots, Math.max(3 + Math.floor(L / 10), nG + 2)), L, m: { dmg: 0, rate: 0, rng: 0, hp: 0, red: 0, spd: 0, rep: 0, sh: 0, xp: 0, ram: 0, boom: 0, rev: 0, oc: 0 }, ct: {} };
    for (const k of ['wid', 'len']) exp[k] = Math.min(exp[k], dhUcCapOf(rb, k));
    // the starting gun: the best small long-range one on the cards (the rest of the starting guns go on in dhUcLoadout)
    const own = dhUcOwnLv(d.items), a = dhUcArr(L); let best = 'plink', bv = 0;
    for (const q of DH_EQ) { if (!dhUcWeapon(q) || q.k === 'flame' || q.k === 'pulse' || q.w * q.l > 4 || q.cat === 'gear' || q.cat === 'craft' || !(own[q.id] || (q.lv || 0) <= L - 1)) continue; const lv = Math.max(own[q.id] || 1, a), v = q.c * (1 + q.g * (lv - 1)); if (v > bv) { bv = v; best = q.id; } }
    const it = { u: rb.uid++, id: best, lv: Math.max(own[best] || 1, a), on: false, s: 0, x: 0, z: 0, r: 0, spent: 0 }, sp = dhFreeSpot(rb, dhDeck(rb), it, 0);
    if (sp) Object.assign(it, sp, { on: true }); rb.items.push(it);
    return rb;
  }
  // later levels start with more guns already bolted on (spread over the deck), so the cards stay a few, well-spaced picks
  function dhUcLoadout(rb) {
    const P = dhUcPool(), W = P.eq.filter(([q]) => dhUcWeapon(q) && q.w * q.l <= 4).sort((x, y) => y[0].c * (1 + y[0].g * (y[1] - 1)) - x[0].c * (1 + x[0].g * (x[1] - 1)));
    for (let i = 1, j = 0; i < rb.nG && W.length && j < 30; j++) { const [q, lv] = W[j % Math.min(W.length, 4)]; const sp = dhUcSpotSpread(q.id); if (!sp) break; rb.items.push(Object.assign({ u: rb.uid++, id: q.id, lv, on: true, spent: 0 }, sp)); i++; }
  }
  const dhUcCapOf = (rb, id) => Math.max(0, Math.round(DH_EBY[id].cap(DH_TIERS[rb.capT])));
  const dhUcSlotMax = rb => DH_TIERS[rb.capT].slots;
  function dhUcOn(L) {
    if (DHUC.on) dhUcOff(); const d = dhS(); if (!d || DHUC.skip) return; const rb = dhUcMake(d, L);
    DHUC.g = {}; for (const k of DH_UCF) { DHUC.g[k] = d[k]; d[k] = rb[k]; }
    Object.defineProperty(d, 'toJSON', { value: dhUcJson, configurable: true, enumerable: false, writable: true });
    DHUC.rb = rb; DHUC.on = true; DHUC.ocT = 0; DHUC.last = ''; try { dhUcLoadout(rb); } catch (e) { console.error('[DH] loadout', e); } DH.ver++; DHK.statV = -1; DHK.deckV = -1;
  }
  function dhUcOff() {
    dhUcClose(true); if (!DHUC.on) return; DHUC.on = false; const d = S && S.dh;
    if (d && DHUC.g) { for (const k of DH_UCF) d[k] = DHUC.g[k]; delete d.toJSON; }
    DHUC.g = null; DHUC.rb = null; DH.ver++; DHK.statV = -1; DHK.deckV = -1;
  }
  // the run's numbers on top of the fortress's (called from dhStat)
  function dhUcStat(st) {
    if (!DHUC.on || !DHUC.rb) return; const m = DHUC.rb.m;
    st.hp = Math.round(st.hp * (1 + m.hp) * dhUcLk('h', DHUC.rb.L)); st.red = Math.min(.7, st.red + m.red); st.spd *= 1 + m.spd; st.ram *= 1 + m.ram;
    st.rep += m.rep * st.hp; if (m.sh) { st.sh += Math.round(m.sh * st.hp); st.sr += m.sh * st.hp * .06; }
  }
  const dhUcDmg = () => DHUC.on && DHUC.rb ? (1 + DHUC.rb.m.dmg) * dhUcLk('d', DHUC.rb.L) * (DHUC.rb.L <= 5 ? 1.3 : 1) : 1;   // the first few levels forgive a slow start
  const dhUcRate = () => DHUC.on && DHUC.rb ? (1 + DHUC.rb.m.rate) * (DHUC.rb.m.oc && DHUC.ocT % 20 > 14 ? 2 : 1) : 1;
  const dhUcRng = () => DHUC.on && DHUC.rb ? 1 + DHUC.rb.m.rng : 1;

  /* ---------- upgrade XP ---------- */
  function dhUcRun(r) {
    if (!DHUC.on) return; let T = 0; for (const w of r.lv.waves) T += w.n * 1.35;
    r.xp = 0; r.ck = 0; r.xpT = T; r.xpC = 4 + Math.min(4, Math.floor(r.L / 10)); r.xpN = dhUcNeed(r);
    r.cq = 1;   // one pick as the level opens; the rest are earned, and dealt between waves
  }
  function dhUcNeed(r) {
    const N = r.xpC, k = r.ck, T = r.xpT;
    if (k >= N) return Math.max(3, T / N * 1.4 * Math.pow(1.12, k - N));
    return Math.max(2, T * (Math.pow((k + 1) / N, 1.25) - Math.pow(k / N, 1.25)));
  }
  function dhUcXp(n) {
    const r = DH.run; if (!DHUC.on || !r || r.ph === 'done' || r.ph === 'dead' || !(n > 0)) return;
    r.xp += n * (1 + DHUC.rb.m.xp); let g = 0; while (r.xp >= r.xpN && g++ < 20) { r.xp -= r.xpN; r.cq++; r.ck++; r.xpN = dhUcNeed(r); }
  }
  function dhUcKill(z) {
    if (!DHUC.on) return; const r = DH.run; dhUcXp(z.boss ? r.xpT * .06 : Math.min(6, z.gear || 1));
    // Chain Reaction: a zombie that goes down bursts and hurts the ones round it (not a chain of chains)
    if (DHUC.rb.m.boom && !z.boss && !DHUC.inBoom) { DHUC.inBoom = true; const dm = (z.max || 20) * .3;
      try { for (const z2 of r.zs) if (z2 !== z && !z2.die && Math.hypot(z2.x - z.x, z2.z - z.z) < 4.5) dhHurt(z2, dm, 'boom'); } finally { DHUC.inBoom = false; }
      dhRing(z.x, z.z, 4.5, '#ff9a3a', .3); for (let i = 0; i < 4; i++) dhFire(z.x, .6, z.z, rr(-4, 4), rr(2, 5), rr(-4, 4), .6); }
  }
  // the frame's part (runs only while the level runs, not while paused)
  function dhUcSim(dt) {
    if (!DHUC.on) return; const r = DH.run, F = r.F, m = DHUC.rb.m;
    if (F.tsh > 0) { F.tshT -= dt; if (F.tshT <= 0) F.tsh = 0; }
    if (m.oc && (r.ph === 'wave')) { const was = DHUC.ocT % 20 > 14; DHUC.ocT += dt; const on = DHUC.ocT % 20 > 14; if (on && !was) { dhuToast('OVERCHARGE! Double fire rate', 'zap'); dhSfx('zap'); } }
  }
  // the bubble shield takes a hit before anything else
  function dhUcHit(dmg) { const F = DH.run.F; if (!(F.tsh > 0)) return dmg; const a = Math.min(F.tsh, dmg); F.tsh -= a; F.shHit = 1; return dmg - a; }
  // Second Wind: the fortress gets back up once a level
  function dhUcRevive(r) {
    if (!DHUC.on || !DHUC.rb.m.rev || r.revived) return false; r.revived = 1; r.F.hp = r.F.max * .5; r.F.tsh = r.F.max * .3; r.F.tshT = 6;
    const F = DHW.fort; for (let i = 0; i < 4; i++) dhRing(r.F.x, (F.minZ + F.maxZ) / 2, 8 + i * 5, '#ffd040', .5 + i * .12); DHW.shake = 1; dhSfx('tier'); dhuToast('SECOND WIND! The fortress is back up', 'heart'); return true;
  }

  /* ---------- the cards ---------- */
  // vehicle cards: i = the icon, rar = rarity, max = how many times in a level, ok = when it can be dealt
  const DH_UCV = [
    { id: 'hp', n: 'Reinforced Frame', i: 'frame', rar: 0, max: 6, st: '+20% max hull', d: 'Cross-bracing welded through the whole chassis.', go: m => { m.hp += .2; } },
    { id: 'hp2', n: 'Titan Frame', i: 'frame2', rar: 3, max: 2, st: '+45% max hull', d: 'Ship girders where the frame used to be.', go: m => { m.hp += .45; } },
    { id: 'heal', n: 'Field Repairs', i: 'medkit', rar: 0, max: 99, ok: r => r.F.hp < r.F.max * .85, st: r => `Restore 40% hull (+${fmt(Math.round(r.F.max * .4))})`, d: 'Patch the worst of it with whatever is lying around.', heal: .4 },
    { id: 'heal2', n: 'Full Overhaul', i: 'medkit2', rar: 2, max: 99, ok: r => r.F.hp < r.F.max * .6, st: 'Restore all hull', d: 'Every plate, every bolt, every weld redone.', heal: 1 },
    { id: 'spd', n: 'Turbo Engine', i: 'turbo', rar: 1, max: 3, st: '+10% speed', d: 'A blower on the engine. More speed, harder rams.', go: m => { m.spd += .1; } },
    { id: 'red', n: 'Riveted Plating', i: 'plate', rar: 1, max: 5, st: '-5% damage taken', d: 'Overlapping steel plates riveted on everywhere.', go: m => { m.red += .05; } },
    { id: 'sh', n: 'Barrier Generator', i: 'shield', rar: 2, max: 3, st: 'Shield: +25% of hull, recharges', d: 'A humming coil that throws up a wall of static.', go: m => { m.sh += .25; } },
    { id: 'bub', n: 'Emergency Bubble', i: 'bubble', rar: 0, max: 99, st: r => `Shield ${fmt(Math.round(r.F.max * .5))} for 25 s`, d: 'A one-shot force bubble around the whole fortress.', bub: 1 },
    { id: 'rep', n: 'Auto-Welders', i: 'wrench', rar: 1, max: 4, st: 'Repair 0.6% hull a second', d: 'Little robot welders that never stop working.', go: m => { m.rep += .006; } },
    { id: 'xp', n: "Scavenger's Eye", i: 'star', rar: 1, max: 3, st: '+25% upgrade XP', d: 'You learn to spot the useful scrap faster.', go: m => { m.xp += .25; } },
    { id: 'dmg', n: 'Hot Loads', i: 'bullet', rar: 1, max: 5, st: '+15% damage, all equipment', d: 'Hotter powder in every shell and bolt.', go: m => { m.dmg += .15; } },
    { id: 'dmg2', n: 'Depleted Rounds', i: 'shell', rar: 3, max: 2, st: '+35% damage, all equipment', d: 'Heavy rounds that punch straight through.', go: m => { m.dmg += .35; } },
    { id: 'rate', n: 'Greased Bearings', i: 'cogs', rar: 1, max: 5, st: '+12% fire rate', d: 'Every swivel and feed greased up.', go: m => { m.rate += .12; } },
    { id: 'rate2', n: 'Overclocked Motors', i: 'motor', rar: 3, max: 2, st: '+30% fire rate', d: 'Motors run well past what is safe.', go: m => { m.rate += .3; } },
    { id: 'rng', n: 'Long Barrels', i: 'scope', rar: 2, max: 3, st: '+15% range', d: 'Longer barrels and scopes for every gun.', go: m => { m.rng += .15; } },
    { id: 'ram', n: 'Battering Plow', i: 'plow', rar: 0, max: 3, st: '+50% ram damage', d: 'A heavier nose for driving straight through them.', go: m => { m.ram += .5; } },
    { id: 'boom', n: 'Chain Reaction', i: 'bomb', rar: 3, max: 1, st: 'Kills burst for 30% of their health', d: 'Every zombie that drops goes off like a firecracker.', go: m => { m.boom = 1; } },
    { id: 'oc', n: 'Overcharge Core', i: 'core', rar: 4, max: 1, st: 'Every 20 s: double fire rate for 6 s', d: 'A glowing core that floods every gun with power.', go: m => { m.oc = 1; } },
    { id: 'rev', n: 'Second Wind', i: 'heart', rar: 4, max: 1, st: 'Once a level: back up at 50% hull', d: 'When the fortress goes down, it gets back up.', go: m => { m.rev = 1; } },
  ];
  const DH_UCP = [
    { id: 'len', n: 'Longer Deck', rar: 0, st: '+2 rows of deck', d: 'Two more rows welded onto the back.' },
    { id: 'rear', n: 'Rear Platform', rar: 0, st: '+1 row off the back', d: 'A grated platform hanging off the tail.' },
    { id: 'wid', n: 'Wider Deck', rar: 1, st: '+2 columns across', d: 'The whole deck widened on both sides.' },
    { id: 'front', n: 'Front Platform', rar: 1, st: 'A prow ahead of the cab, +60% ram', d: 'A platform out front and a heavier plow.' },
    { id: 'side', n: 'Side Sponsons', rar: 2, st: 'Platforms down both flanks', d: 'Equipment decks bolted along both sides.' },
    { id: 'slot', n: 'Extra Mount', rar: 1, st: '', d: 'Power and a mounting ring for one more piece.' },
    { id: 'hitch', n: 'Hitch a Trailer', rar: 3, st: '', d: 'A whole platform towed on behind.' },
  ];
  const DH_UCVBY = {}; for (const v of DH_UCV) DH_UCVBY[v.id] = v; const DH_UCPBY = {}; for (const p of DH_UCP) DH_UCPBY[p.id] = p;
  const dhUcNewOf = id => DH_QBY[id] ? { id, u: -1 } : null;
  function dhUcSpot(id) { const d = dhS(), deck = dhDeck(d), it = { id, u: -1 }; for (const r of [0, 1]) { const s = dhFreeSpot(d, deck, it, r); if (s) return s; } return null; }
  // where a new piece is bolted on: spread over the deck (as far from the other pieces as it can get, a little toward the
  // middle), so a growing truck fills out evenly instead of stacking everything down its centre line
  function dhUcSpotSpread(id) {
    const d = dhS(), deck = dhDeck(d), it = { id, u: -1 }, q = DH_QBY[id]; if (!q) return null; const ctr = [];
    for (const o of d.items) { if (!o.on || !DH_QBY[o.id]) continue; const [w, l] = dhFoot(DH_QBY[o.id], o.r); ctr.push([o.x + w / 2, dhRow(deck, o.s, o.z) + l / 2]); }
    let z0 = 1e9, z1 = -1e9; for (const key of deck.cells.keys()) { const [s2, , z] = key.split(':').map(Number), rz = dhRow(deck, s2, z); z0 = Math.min(z0, rz); z1 = Math.max(z1, rz + 1); }
    const zm = (z0 + z1) / 2; let best = null, bs = -1e9;
    for (const r of [0, 1]) { const [w, l] = dhFoot(q, r);
      for (let s2 = 0; s2 <= deck.secs.length; s2++) for (let z = s2 ? 0 : deck.rows0; z < (s2 ? deck.secs[s2 - 1].L : deck.L + deck.R); z++) for (let x = -deck.half - 1; x <= deck.half; x++) {
        if (!dhFits(d, deck, it, s2, x, z, r)) continue; const cx = x + w / 2, cz = dhRow(deck, s2, z) + l / 2;
        let md = 2.6; for (const c of ctr) md = Math.min(md, Math.hypot(c[0] - cx, c[1] - cz));
        const sc = md - .1 * Math.abs(cx) - .06 * Math.abs(cz - zm) - r * .01; if (sc > bs) { bs = sc; best = { s: s2, x, z, r }; } } }
    return best || dhUcSpot(id);
  }
  const dhUcHitchT = () => { const G = DHUC.g ? DHUC.g.plat : [], n = dhS().plat.length; return (G[n] && DH_PBY[G[n].t]) ? G[n] : null; };
  // every card that could be dealt right now
  function dhUcCands() {
    const r = DH.run, d = dhS(), rb = DHUC.rb, P = dhUcPool(), out = [], on = d.items.filter(q => q.on), full = on.length >= rb.slots;
    const add = (k, cat, rar, w, o) => out.push(Object.assign({ k, cat, rar, w: w || 1 }, o));
    // equipment
    const have = {}; for (const it of on) have[it.id] = Math.max(have[it.id] || 0, it.lv);
    const cnt = {}; for (const it of on) cnt[it.id] = (cnt[it.id] || 0) + 1;
    const guns = on.filter(it => dhUcWeapon(DH_QBY[it.id])).length;
    if (!full) for (const [q, lv] of P.eq) { if (!dhUcSpot(q.id)) continue; add('n:' + q.id, 'eq', dhUcEqRar(q), (cnt[q.id] ? .5 / cnt[q.id] : 1.6) * (dhUcWeapon(q) ? (guns < 3 ? 3 : 1.3) : .8), { t: 'new', id: q.id, lv: Math.max(have[q.id] || 0, lv) }); }
    for (const id in have) if (have[id] < DH_QMAX) add('u:' + id, 'eq', Math.min(3, have[id] - 1), 1.4, { t: 'up', id, lv: have[id] });
    for (const [h, lv] of P.hu) { const cur = d.hull[h.id] || 0; if (!cur) add('h:' + h.id, 'eq', h.c <= 350 ? 0 : h.c <= 800 ? 1 : 2, .7, { t: 'hull', id: h.id, lv }); else if (cur < DH_HMAX) add('hu:' + h.id, 'eq', Math.min(3, cur - 1), .6, { t: 'hullup', id: h.id, lv: cur }); }
    // the vehicle
    for (const v of DH_UCV) { if ((rb.ct[v.id] || 0) >= v.max || (v.ok && !v.ok(r))) continue; add('v:' + v.id, 'veh', v.rar, v.heal ? (r.F.hp < r.F.max * .4 ? 3 : 1) : 1, { t: 'veh', id: v.id }); }
    // the platform: more weight when the deck or the mounts are full
    const room = !full && P.eq.some(([q]) => dhUcSpot(q.id)), pk = full || !room ? 3 : 1;
    for (const p of DH_UCP) {
      if (p.id === 'slot') { if (rb.slots < dhUcSlotMax(rb)) add('p:slot', 'plat', p.rar, full ? 4 : .8, { t: 'plat', id: 'slot' }); continue; }
      if (p.id === 'hitch') { const G = DHUC.g ? DHUC.g.plat.length : 0; if (d.plat.length < Math.max(1, G, Math.floor(r.L / 25)) && d.plat.length < 10) add('p:hitch', 'plat', p.rar, pk, { t: 'plat', id: 'hitch' }); continue; }
      if (d.exp[p.id] < dhUcCapOf(rb, p.id)) add('p:' + p.id, 'plat', p.rar, pk, { t: 'plat', id: p.id });
    }
    return out;
  }
  function dhUcRoll() {
    const all = dhUcCands(), luck = Math.min(1, (DH.run ? DH.run.L : 1) / 50), G = { eq: [], veh: [], plat: [] };
    for (const c of all) { c.w *= DH_RAR5[c.rar].w * (1 + luck * c.rar * .6); G[c.cat].push(c); }
    const pickW = list => { let t = 0; for (const c of list) t += c.w; let x = Math.random() * t; for (const c of list) { x -= c.w; if (x <= 0) return c; } return list[list.length - 1]; };
    let picks = []; const d = dhS(), guns = d.items.filter(it => it.on && dhUcWeapon(DH_QBY[it.id])).length, gunC = G.eq.filter(c => c.t === 'new' && dhUcWeapon(DH_QBY[c.id]));
    for (let a = 0; a < 8; a++) {
      picks = []; if (guns < 2 && gunC.length) picks.push(pickW(gunC));   // a truck with one gun is always offered another
      const cats = Object.keys(G).filter(k => G[k].length).sort(() => Math.random() - .5);
      for (let i = picks.length; i < 3; i++) {
        let cat = cats[i % Math.max(1, cats.length)], list = cat ? G[cat].filter(c => !picks.includes(c)) : [];
        if (!list.length) list = all.filter(c => !picks.includes(c)); if (!list.length) break; picks.push(pickW(list));
      }
      const sig = picks.map(c => c.k).sort().join('|'); if (sig !== DHUC.last || a === 7) { DHUC.last = sig; break; }
    }
    // never fewer than three: an Emergency Bubble can always be dealt
    while (picks.length < 3) picks.push({ k: 'v:bub' + picks.length, cat: 'veh', rar: 0, t: 'veh', id: 'bub' });
    return picks.sort(() => Math.random() - .5);
  }
  // a card, in words and numbers
  function dhUcInfo(c) {
    const r = DH.run, d = dhS(), rb = DHUC.rb;
    if (c.t === 'new') { const q = DH_QBY[c.id], st = dhuStats(q, c.lv).slice(0, 2).map(s => `${s[0]} ${s[1]}`).join(' · '); return { n: q.n, d: q.d, st, tag: c.lv > 1 ? 'NEW · LV ' + c.lv : 'NEW' }; }
    if (c.t === 'up') { const q = DH_QBY[c.id], a = dhuStats(q, c.lv), b = dhuStats(q, c.lv + 1), k = a.findIndex(s => /Damage/.test(s[0])); const i = k >= 0 ? k : 0;
      const pct = a[i] ? Math.round((parseFloat(b[i][1]) / parseFloat(a[i][1]) - 1) * 100) : 0; return { n: q.n, d: `Level ${c.lv} → ${c.lv + 1}${(d.items.filter(x => x.id === c.id && x.on).length > 1) ? ', every one you have' : ''}.`, st: a[i] ? `${a[i][0]} ${a[i][1]} → ${b[i][1]}${pct > 0 ? ` (+${pct}%)` : ''}` : 'Stronger', tag: `LV ${c.lv} → ${c.lv + 1}` }; }
    if (c.t === 'hull') { const h = DH_HBY[c.id], s = dhuHStats(h, c.lv).slice(0, 2).map(x => x[0] + ' ' + x[1]).join(' · '); return { n: h.n, d: h.d, st: s, tag: 'HULL ADD-ON' }; }
    if (c.t === 'hullup') { const h = DH_HBY[c.id], a = dhuHStats(h, c.lv)[0], b = dhuHStats(h, c.lv + 1)[0]; return { n: h.n, d: `Level ${c.lv} → ${c.lv + 1}.`, st: a ? `${a[0]} ${a[1]} → ${b[1]}` : 'Stronger', tag: `LV ${c.lv} → ${c.lv + 1}` }; }
    if (c.t === 'veh') { const v = DH_UCVBY[c.id]; return { n: v.n, d: v.d, st: typeof v.st === 'function' ? v.st(r) : v.st, tag: (rb.ct[v.id] || 0) ? '×' + (rb.ct[v.id] + 1) : '' }; }
    const p = DH_UCPBY[c.id]; if (c.id === 'slot') return { n: p.n, d: p.d, st: `Equipment slots ${rb.slots} → ${rb.slots + 1}`, tag: '+1 SLOT' };
    if (c.id === 'hitch') { const g = dhUcHitchT(), T = DH_PBY[g ? g.t : 'std']; return { n: p.n, d: T.d, st: `${T.sn} platform, ${g ? g.w : T.w[0]}×${g ? g.l : T.l[0]} deck`, tag: 'TRAILER' }; }
    return { n: p.n, d: p.d, st: p.st, tag: `LV ${d.exp[c.id]} → ${d.exp[c.id] + 1}` };
  }
  // put the picked card on the fortress
  function dhUcApply(c) {
    const r = DH.run, d = dhS(), rb = DHUC.rb; let fx = null;
    if (c.t === 'new') { const sp = dhUcSpotSpread(c.id); if (sp) { const it = Object.assign({ u: d.uid++, id: c.id, lv: c.lv, on: true, spent: 0 }, sp); d.items.push(it); fx = it; } }
    else if (c.t === 'up') { for (const it of d.items) if (it.id === c.id && it.on && it.lv < DH_QMAX) it.lv++; fx = d.items.find(it => it.id === c.id && it.on); }
    else if (c.t === 'hull') d.hull[c.id] = c.lv;
    else if (c.t === 'hullup') d.hull[c.id] = Math.min(DH_HMAX, (d.hull[c.id] || 1) + 1);
    else if (c.t === 'veh') { const v = DH_UCVBY[c.id]; rb.ct[v.id] = (rb.ct[v.id] || 0) + 1; if (v.go) v.go(rb.m); }
    else if (c.id === 'slot') rb.slots++;
    else if (c.id === 'hitch') { const g = dhUcHitchT(), T = DH_PBY[g ? g.t : 'std']; d.plat.push({ t: T.id, w: g ? g.w : T.w[0], l: g ? g.l : T.l[0], uw: g ? g.uw : 0, ul: g ? g.ul : 0, sp: 0, c: g ? g.c : '' }); }
    else d.exp[c.id]++;
    DH.ver++; DHK.deckV = -1; dhRunRefit();
    if (c.t === 'veh') { const v = DH_UCVBY[c.id]; if (v.heal) r.F.hp = Math.min(r.F.max, r.F.hp + r.F.max * v.heal); if (v.bub) { r.F.tsh = r.F.max * .5; r.F.tshT = 25; } if (v.go && c.id === 'sh') r.F.sh = r.F.shMax; }
    // something to see: sparks where the new piece went on, a ring round the fortress for the rest
    setTimeout(() => { try { if (DH.run !== r || !DHW.fort) return; const F = DHW.fort, deck = dhDeckNow();
      if (fx) { const q = DH_QBY[fx.id], [w, l] = dhFoot(q, fx.r), x = r.F.x + (fx.x + w / 2) * DH_CS, z = (dhRow(deck, fx.s, fx.z) + l / 2) * DH_CS; dhSparks(x, F.yd + 1, z, 16, '#ffd040'); dhRing(x, z, 4, DH_RAR5[c.rar].c, .5); dhPuff(x, F.yd + .5, z, 6, '#c8ccd2', .7); }
      else { const zc = (F.minZ + F.maxZ) / 2; dhRing(r.F.x, zc, F.half + 4, DH_RAR5[c.rar].c, .6); dhRing(r.F.x, zc, F.half + 8, '#ffffff', .45); if (c.cat === 'plat') { for (let i = 0; i < 8; i++) dhSparks(r.F.x + rr(-F.half, F.half), F.yd + .5, rr(F.minZ, F.maxZ), 3, '#ffb030'); dhSfx('expand'); } }
    } catch (e) {} }, 60);
  }

  /* ---------- the card pictures (made once and kept) ---------- */
  const DHUCPIC = new Map();
  function dhUcPic(c) {
    if (c.t === 'new' || c.t === 'up') return dhEqPic(c.id, Math.min(DH_QMAX, c.lv + (c.t === 'up' ? 1 : 0)));
    if (c.t === 'hull' || c.t === 'hullup') return dhHullPic(c.id, Math.min(DH_HMAX, c.lv + (c.t === 'hullup' ? 1 : 0)));
    if (c.t === 'veh') return dhIco3('uc_' + DH_UCVBY[c.id].i);
    return dhUcPlatPic(c.id);
  }
  // a little 3-D plan of the fortress with the new deck lit up (drawn on a canvas, cached by the build it shows)
  function dhUcPlatPic(id) {
    const d = dhS(), A = { exp: Object.assign({}, d.exp), items: d.items, plat: d.plat.slice() }, B = { exp: Object.assign({}, d.exp), items: d.items, plat: d.plat.slice() };
    if (id === 'hitch') { const g = dhUcHitchT(), T = DH_PBY[g ? g.t : 'std']; B.plat.push({ t: T.id, w: g ? g.w : T.w[0], l: g ? g.l : T.l[0] }); }
    else if (id !== 'slot') B.exp[id]++;
    const key = id + '|' + JSON.stringify(A.exp) + A.plat.map(p => p.t + p.w + 'x' + p.l).join() + '|' + d.items.filter(q => q.on).map(q => q.id + q.s + ',' + q.x + ',' + q.z + q.r).join(';');
    if (DHUCPIC.has(key)) return DHUCPIC.get(key);
    const da = dhDeck(A), db = dhDeck(B), cells = [], CW = 400, CH = 300, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d');
    const occ = new Map(); for (const it of d.items) { if (!it.on) continue; const q = DH_QBY[it.id], [w, l] = dhFoot(q, it.r); for (let i = 0; i < w; i++) for (let j = 0; j < l; j++) occ.set(da.key(it.s, it.x + i, it.z + j), q.cat); }
    let slotK = null; if (id === 'slot') { const sp = dhFreeSpot(d, da, { id: 'plink', u: -1 }, 0); if (sp) slotK = da.key(sp.s, sp.x, sp.z); }
    // the new deck: cells B has that A does not, by where they sit (a row added moves the rear platform back)
    const posA = new Set(); for (const [k] of da.cells) { const [s, x, z] = k.split(':').map(Number); posA.add(x + ':' + dhRow(da, s, z)); }
    for (const [k, t] of db.cells) { const [s, x, z] = k.split(':').map(Number), row = dhRow(db, s, z), nw = !posA.has(x + ':' + row); cells.push({ x, row, t, nw: nw || k === slotK, cat: !nw && da.cells.has(k) ? occ.get(k) : null, slot: k === slotK }); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const P = (x, z) => [(x - z) * .866, (x + z) * .5];
    for (const c of cells) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const [px, py] = P(c.x + dx, c.row + dz); x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    const s = Math.min((CW - 40) / (x1 - x0), (CH - 60) / (y1 - y0 + 1.2)), ox = CW / 2 - (x0 + x1) / 2 * s, oy = CH / 2 - (y0 + y1) / 2 * s + 10;
    const Q = (x, z, h) => { const [px, py] = P(x, z); return [ox + px * s, oy + py * s - h * s]; };
    cells.sort((a, b) => (a.x + a.row) - (b.x + b.row) || a.x - b.x);
    const poly = (pts, f, st) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = Math.max(1, s * .04); g.stroke(); } };
    const CC = typeof DHU_CATC === 'object' ? DHU_CATC : {};
    for (const c of cells) {
      const top = c.t === 'cab' ? '#3c4250' : c.nw ? '#ffd23f' : c.cat ? (CC[c.cat] || '#c8642a') : c.t === 'trailer' ? '#8c96a3' : c.t === 'deck' ? '#9aa4b1' : '#7c8693';
      const h = c.t === 'cab' ? 1.1 : c.cat && !c.nw ? .55 : .3, hb = 0, x = c.x, z = c.row;
      const t1 = Q(x, z, h), t2 = Q(x + 1, z, h), t3 = Q(x + 1, z + 1, h), t4 = Q(x, z + 1, h), b2 = Q(x + 1, z, hb), b3 = Q(x + 1, z + 1, hb), b4 = Q(x, z + 1, hb);
      poly([t4, t3, b3, b4], dhMix(top, '#000000', .42), '#14161c'); poly([t2, t3, b3, b2], dhMix(top, '#000000', .25), '#14161c');
      poly([t1, t2, t3, t4], top, c.nw ? '#fff3b0' : '#20242c');
      if (c.t === 'cab') { const w1 = Q(x + .15, z + .05, h + .01), w2 = Q(x + .85, z + .05, h + .01), w3 = Q(x + .85, z + .35, h + .01), w4 = Q(x + .15, z + .35, h + .01); poly([w1, w2, w3, w4], '#8fd8ff'); }
      if (c.slot) { const [cx, cy] = Q(x + .5, z + .5, h); g.fillStyle = '#1c1e24'; g.font = `900 ${Math.round(s * .8)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', cx, cy); }
    }
    // the new deck glows
    g.globalCompositeOperation = 'lighter'; for (const c of cells) if (c.nw) { const [cx, cy] = Q(c.x + .5, c.row + .5, .3), gr = g.createRadialGradient(cx, cy, 0, cx, cy, s * 1.3); gr.addColorStop(0, 'rgba(255,220,80,.45)'); gr.addColorStop(1, 'rgba(255,220,80,0)'); g.fillStyle = gr; g.fillRect(cx - s * 1.3, cy - s * 1.3, s * 2.6, s * 2.6); }
    g.globalCompositeOperation = 'source-over';
    const url = cv.toDataURL(); DHUCPIC.set(key, url); if (DHUCPIC.size > 40) DHUCPIC.delete(DHUCPIC.keys().next().value); return url;
  }
  // the vehicle cards' little 3-D pictures (rendered through the menu icon maker, kept once made)
  Object.assign(DHICO_M, {
    uc_frame(b) { const S = '#8e99a8', Y = '#e8b830'; for (const z of [-.7, .7]) { dB(b, 0, .25, z, 2.4, .3, .3, S); dB(b, 0, .25, z, 2.4, .06, .34, dhMix(S, '#fff', .3)); } for (const x of [-1, 0, 1]) dB(b, x, .25, 0, .3, .3, 1.7, S); for (const s of [-1, 1]) dR(b, s * .5, .25, 0, .16, .16, 1.75, Y, 0, s * .62, 0); for (const x of [-1, 0, 1]) for (const z of [-.7, .7]) dC(b, x, .42, z, .09, .06, '#5a6270', 0, 0, 8); },
    uc_frame2(b) { DHICO_M.uc_frame(b); dB(b, 0, .75, 0, 1.4, .7, .9, '#5a6270'); dB(b, 0, 1.12, 0, 1.45, .06, .95, '#ffc531'); for (const x of [-.5, 0, .5]) dC(b, x, 1.18, .3, .08, .06, '#fff3a6', 0, 0, 8); },
    uc_medkit(b) { const R = '#e8453a'; dB(b, 0, .55, 0, 1.8, 1.1, 1.1, '#f4f0e6'); dB(b, 0, 1.12, 0, 1.85, .06, 1.15, dhMix('#f4f0e6', '#000', .1)); dB(b, 0, .62, .56, .9, .26, .04, R); dB(b, 0, .62, .56, .26, .9, .04, R); dB(b, 0, 1.3, 0, .7, .14, .2, '#5a6270'); dB(b, 0, .02, 0, 1.9, .06, 1.2, '#c8ccd2'); },
    uc_medkit2(b) { const R = '#e8453a', G = '#ffc531'; dB(b, 0, .55, 0, 1.8, 1.1, 1.1, '#f4f0e6'); dB(b, 0, 1.12, 0, 1.85, .06, 1.15, G); dB(b, 0, .62, .56, .9, .26, .04, R); dB(b, 0, .62, .56, .26, .9, .04, R); dB(b, 0, 1.3, 0, .7, .14, .2, G); for (const x of [-.85, .85]) dB(b, x, .55, 0, .08, 1.12, 1.16, G); },
    uc_turbo(b) { const S = '#c8ccd2'; dC(b, 0, .6, 0, .75, .6, '#3a3d44', Math.PI / 2, 0, 18); dT(b, 0, .6, .3, .6, .12, S, 0, 0, 16); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dR(b, Math.cos(a) * .35, .6 + Math.sin(a) * .35, .32, .08, .34, .06, '#e8b830', 0, 0, a); } dC(b, 0, .6, .36, .14, .08, '#e8453a', Math.PI / 2, 0, 10); for (let i = 0; i < 3; i++) dK(b, -1.0 - i * .1, .3 + i * .3, -.2, .16, .8, i === 1 ? '#ffb030' : '#ff5a2a', 8, 0); },
    uc_plate(b) { const S = '#8e99a8'; for (let i = 0; i < 3; i++) { dR(b, 0, .2 + i * .32, -.2 + i * .2, 1.9, .26, 1.0, dhMix(S, '#fff', i * .1), -.3, 0, 0); for (const x of [-.75, 0, .75]) dS(b, x, .36 + i * .32, .25 + i * .2, .07, '#e8b830'); } },
    uc_shield(b) { const B = '#3fa2ff'; dC(b, 0, .9, 0, .9, .2, B, Math.PI / 2, 0, 6, .9, Math.PI / 6); dC(b, 0, .9, .1, .7, .1, dhMix(B, '#fff', .45), Math.PI / 2, 0, 6, .7, Math.PI / 6); dB(b, 0, .9, .18, .16, .9, .04, '#ffffff'); dB(b, 0, .9, .18, .9, .16, .04, '#ffffff'); dC(b, 0, .1, 0, .5, .2, '#3a3d44', 0, 0, 12); dC(b, 0, .35, 0, .08, .4, '#c8ccd2', 0, 0, 8); },
    uc_bubble(b) { dS(b, 0, .9, 0, .95, '#7fd8ff', 1, .9, 1, 16); dS(b, -.35, 1.25, .55, .22, '#ffffff', 1, .7, .4); dB(b, 0, .1, 0, 1.0, .2, .7, '#5a6270'); dB(b, 0, .3, 0, .5, .2, .4, '#3a3d44'); },
    uc_star(b) { const G = '#ffc531'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.PI / 2; dR(b, Math.cos(a) * .45, .9 + Math.sin(a) * .45, 0, .42, .85, .3, G, 0, 0, a - Math.PI / 2); } dC(b, 0, .9, 0, .48, .4, dhMix(G, '#fff', .2), Math.PI / 2, 0, 10); dS(b, -.12, 1.0, .2, .1, '#fffbe0'); },
    uc_bullet(b) { for (const [x, c] of [[-.55, '#d8a020'], [0, '#e8b830'], [.55, '#d8a020']]) { dC(b, x, .5, 0, .2, .8, c, 0, 0, 12); dC(b, x, .95, 0, .2, .12, '#b87a1a', 0, 0, 12); dK(b, x, 1.2, 0, .2, .45, '#c8ccd2', 12); dC(b, x, .08, 0, .22, .08, '#8a5a14', 0, 0, 12); } },
    uc_shell(b) { dC(b, 0, .6, 0, .34, 1.1, '#3a3d44', 0, 0, 14); dC(b, 0, 1.18, 0, .34, .1, '#59d35a', 0, 0, 14); dK(b, 0, 1.52, 0, .34, .6, '#7a828c', 14); dC(b, 0, .02, 0, .38, .08, '#b87a1a', 0, 0, 14); dT(b, 0, .75, 0, .35, .05, '#ffc531', Math.PI / 2, 0, 16); },
    uc_cogs(b) { const G = (x, y, R, c, n) => { dC(b, x, y, 0, R, .3, c, Math.PI / 2, 0, 18); for (let i = 0; i < n; i++) { const a = i / n * TAU; dB(b, x + Math.cos(a) * R, y + Math.sin(a) * R, 0, .2, .2, .3, c); } dC(b, x, y, .16, R * .35, .06, '#2a2d33', Math.PI / 2, 0, 10); }; G(-.35, .55, .5, '#c8ccd2', 9); G(.5, 1.05, .34, '#e8b830', 7); dS(b, .6, .3, .2, .12, '#6a4a2a', 1, .6, 1); },
    uc_motor(b) { dC(b, 0, .6, 0, .55, 1.4, '#e8453a', 0, Math.PI / 2, 16); dC(b, .95, .6, 0, .12, .6, '#3a3d44', 0, Math.PI / 2, 10); for (let i = 0; i < 5; i++) dT(b, -.5 + i * .25, .6, 0, .56, .04, '#8a2a22', 0, Math.PI / 2, 16); dB(b, 0, .02, 0, 1.4, .1, .8, '#5a6270'); dK(b, 0, 1.45, 0, .2, .4, '#ffe05a', 4); },
    uc_scope(b) { dC(b, 0, .7, 0, .26, 1.8, '#3a3d44', 0, Math.PI / 2, 14); dC(b, .95, .7, 0, .34, .2, '#2a2d33', 0, Math.PI / 2, 14); dC(b, 1.06, .7, 0, .28, .02, '#7fd8ff', 0, Math.PI / 2, 14); dC(b, -.9, .7, 0, .3, .15, '#2a2d33', 0, Math.PI / 2, 14); dB(b, 0, .35, 0, .3, .3, .2, '#5a6270'); dT(b, 0, .7, 0, .27, .04, '#e8b830', 0, Math.PI / 2, 14); },
    uc_plow(b) { for (const s of [-1, 1]) { const gm = new THREE.BoxGeometry(1.3, 1.0, .2); b.geo(gm, M4(s * .62, .55, 0, -.25, s * .42, 0), '#d8b020'); gm.dispose(); } for (let i = 0; i < 4; i++) dK(b, -.75 + i * .5, .3, .45, .1, .4, '#c8ccd2', 6); dB(b, 0, .55, -.5, 1.4, .5, .5, '#5a6270'); for (let i = 0; i < 5; i++) dR(b, -.8 + i * .4, .55, .12, .12, 1.0, .05, '#1c1e24', -.25, 0, 0); },
    uc_bomb(b) { dS(b, 0, .75, 0, .7, '#2a2d33', 1, 1, 1, 16); dS(b, -.25, 1.0, .5, .16, '#6a7080', 1, .7, .5); dC(b, 0, 1.45, 0, .2, .2, '#5a6270', 0, 0, 10); dC(b, .1, 1.7, 0, .04, .4, '#c8a060', 0, -.4, 6); dS(b, .22, 1.9, 0, .14, '#ffd040'); dS(b, .22, 1.9, 0, .22, '#ff7a2a', 1, 1, 1, 8); },
    uc_core(b) { dS(b, 0, .9, 0, .5, '#ffe27a', 1, 1, 1, 14); for (let i = 0; i < 3; i++) dT(b, 0, .9, 0, .75, .06, '#ffc531', i * 1.05, i * .7, 20); dC(b, 0, .1, 0, .55, .2, '#3a3d44', 0, 0, 14); dC(b, 0, .3, 0, .2, .3, '#5a6270', 0, 0, 10); for (const s of [-1, 1]) dK(b, s * 1.0, 1.3, 0, .1, .4, '#fff3a6', 4); },
    uc_heart(b) { const R = '#e8453a'; dS(b, -.32, 1.0, 0, .45, R, 1, 1, .7, 14); dS(b, .32, 1.0, 0, .45, R, 1, 1, .7, 14); dK(b, 0, .45, 0, .66, .9, R, 14); dS(b, -.4, 1.18, .28, .12, '#ffb0a8', 1, .8, .5); dR(b, 0, .95, .34, .7, .08, .04, '#ffffff', 0, 0, 0); dR(b, -.2, .95, .34, .08, .3, .04, '#ffffff', 0, 0, 0); },
    uc_wrench(b) { DHICO_M.wrench(b); },
  });
  Object.assign(DHICO_ROT, { uc_frame: [.55, -.6], uc_frame2: [.45, -.6], uc_medkit: [.35, -.55], uc_medkit2: [.35, -.55], uc_turbo: [.2, -.5], uc_plate: [.4, -.5], uc_shield: [.15, -.4], uc_bubble: [.25, -.4], uc_star: [.1, -.3], uc_bullet: [.25, -.5], uc_shell: [.25, -.4, -.4], uc_cogs: [.2, -.4], uc_motor: [.35, -.6], uc_scope: [.3, -.55], uc_plow: [.35, -.6], uc_bomb: [.2, -.4], uc_core: [.25, -.4], uc_heart: [.15, -.35], uc_wrench: [.4, -.5, -.6] });

  /* ---------- the selection screen ---------- */
  function dhUcTick() {
    const r = DH.run; if (!DHUC.on || DHUC.sim || !r || DHUC.ui || !(r.cq > 0) || DH.pause || DHU.tab || !DHU.el) return;
    if (!['break', 'intro'].includes(r.ph) || DHU.el.querySelector('.dh-dlg, .dh-end')) return;   // between waves only: a fight is never interrupted
    if (performance.now() - DHUC.t0 < 450 || DHW.bcam > 0) return; dhUcOpen();   // never over a boss's entrance
  }
  function dhUcSfx(k, v) {
    try { const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005; v = v || 1;
      if (k === 'open') { auNoise(.35, .08, 'bandpass', 600, 2400, out, t, .9); [0, 4, 7, 12].forEach((s, i) => auRing(784 * Math.pow(2, s / 12), [[1, 1], [2.01, .3]], .45, .06, out, t + .08 + i * .06)); }
      else if (k === 'card') auTone('triangle', 520 + v * 90, 760 + v * 120, .08, .05, out, t);
      else if (k === 'rare') [0, 7, 12, 16, 19, 24].forEach((s, i) => auRing(660 * Math.pow(2, s / 12), [[1, 1], [2.4, .3]], .6, .045 * v, out, t + i * .045));
      else if (k === 'pick') { auNoise(.12, .1, 'lowpass', 1800, 400, out, t, .9, true); [0, 4, 7, 12].forEach((s, i) => auTone('square', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), .12, .045, out, t + i * .05)); auRing(2093, [[1, 1], [2.01, .4]], .5, .07, out, t + .22); }
    } catch (e) {}
  }
  function dhUcOpen() {
    const r = DH.run; let cards; try { cards = dhUcRoll(); } catch (e) { console.error('[DH cards]', e); r.cq = 0; return; }
    dhUcCss(); DH.pause = true; const el = document.createElement('div'); el.className = 'uc-wrap'; DHUC.ui = { el, cards, r, done: false, t: performance.now() };
    const top = Math.max(...cards.map(c => c.rar)), left = r.cq - 1;
    el.innerHTML = `<div class="uc-dim"></div><div class="uc-ban"><div class="uc-ban-p"><i class="uc-bolt l"></i><span>SELECT</span><b>UPGRADE</b><i class="uc-bolt r"></i></div><small>${left > 0 ? `${left + 1} upgrades waiting` : 'Pick one for your fortress'}</small></div>
      <div class="uc-row">${cards.map((c, i) => { const R = DH_RAR5[c.rar], o = dhUcInfo(c), u = dhUcPic(c);
        return `<button class="uc-card rr${c.rar}" style="--rc:${R.c};--rd:${R.d};--i:${i}" data-i="${i}" aria-label="${esc(o.n)}: ${esc(o.st || o.d)}"><div class="uc-in">
          <div class="uc-rar">${R.n}</div><div class="uc-cat">${DH_UCCAT[c.cat]}</div>
          <div class="uc-pic">${c.rar >= 3 ? '<i class="uc-rays"></i>' : ''}${u ? `<img src="${u}" alt="" draggable="false">` : ''}${o.tag ? `<em class="uc-tag${c.t === 'up' || c.t === 'hullup' ? ' up' : ''}">${c.t === 'up' || c.t === 'hullup' ? '<i class="uc-arw"></i>' : ''}${esc(o.tag)}</em>` : ''}</div>
          <div class="uc-name"><span>${esc(o.n)}</span></div><p class="uc-desc">${esc(o.d)}</p>${o.st ? `<div class="uc-st">${esc(o.st)}</div>` : ''}</div>
          ${c.rar >= 3 ? '<i class="uc-sp"></i><i class="uc-sp"></i><i class="uc-sp"></i><i class="uc-sp"></i><i class="uc-sp"></i>' : ''}</button>`; }).join('')}</div>`;
    DHU.el.appendChild(el); dhUcSfx('open'); dhBuzz(15);
    cards.forEach((c, i) => setTimeout(() => { if (DHUC.ui && DHUC.ui.el === el) { dhUcSfx('card', i); if (c.rar >= 3) dhUcSfx('rare', c.rar === 4 ? 1.3 : .9); } }, 260 + i * 110));
    el.addEventListener('click', e => { const b = e.target.closest('.uc-card'); if (!b) return; e.stopPropagation(); dhUcPick(+b.dataset.i); });
    DHUC.key = e => { if (DHUC.ui && DHUC.ui.el === el && /^[123]$/.test(e.key)) dhUcPick(+e.key - 1); }; addEventListener('keydown', DHUC.key);
  }
  function dhUcPick(i) {
    const U = DHUC.ui; if (!U || U.done || performance.now() - U.t < 520) return; const c = U.cards[i]; if (!c) return; U.done = true;
    const bs = U.el.querySelectorAll('.uc-card'); bs.forEach((b, j) => b.classList.add(j === i ? 'pick' : 'gone')); U.el.classList.add('out'); dhUcSfx('pick'); dhBuzz(25);
    try { dhUcApply(c); } catch (e) { console.error('[DH cards]', e); }
    if (U.r) U.r.cq = Math.max(0, (U.r.cq || 0) - 1); setTimeout(() => dhUcClose(), 560);
  }
  function dhUcClose(now) {
    const U = DHUC.ui; if (!U) return; DHUC.ui = null; DHUC.t0 = performance.now(); if (DHUC.key) removeEventListener('keydown', DHUC.key);
    if (U.el) U.el.remove(); if (!now || DH.run) { if (!DHU.el || !DHU.el.querySelector('.dh-dlg')) DH.pause = false; } if (DH.run) dhuHudTick(true);
  }
  // the HUD's upgrade bar
  function dhUcHud() {
    const e = dhuE('dhXp'), r = DH.run; if (!e || !r) return; if (!DHUC.on) { e.hidden = true; return; } e.hidden = false;
    e.querySelector('b').style.width = Math.min(100, r.xp / r.xpN * 100).toFixed(1) + '%';
    e.querySelector('span').textContent = r.cq > 0 ? `UPGRADE READY${r.cq > 1 ? ' ×' + r.cq : ''}` : `NEXT UPGRADE`; e.classList.toggle('rdy', r.cq > 0);
    const sh = e.querySelector('em'); if (sh) sh.textContent = r.F.tsh > 0 ? 'BUBBLE ' + Math.ceil(r.F.tsh) : '';
  }

  /* ---------- the garage's view of the cards: what can be dealt ---------- */
  function dhuDeck(tab) {
    tab = tab || DHU.deckTab || 'eq'; DHU.deckTab = tab; dhuTabs([['eq', 'Equipment'], ['veh', 'Vehicle'], ['plat', 'Platform']], tab, dhuDeck);
    const body = dhuE('dhBody'), d = dhS(), P = dhUcPool(), T = DH_TIERS[Math.min(DH_TIERS.length - 1, d.tier + 2)];
    const card = (rar, pic, n, st, sub) => { const R = DH_RAR5[rar]; return `<div class="uc-mini" style="--rc:${R.c};--rd:${R.d}"><div class="uc-mp">${pic ? `<img src="${pic}" alt="">` : ''}</div><div class="uc-mt"><small>${R.n}</small><b>${esc(n)}</b><span>${esc(st)}</span>${sub ? `<i>${esc(sub)}</i>` : ''}</div></div>`; };
    let h = `<div class="dh-sub" style="margin-bottom:8px">Every level starts as a small truck with one gun. Kill zombies to fill the upgrade bar, then pick one of three cards. These are the cards your fortress can be dealt.</div>`;
    if (tab === 'eq') {
      h += `<div class="dh-sub">Equipment arrives at the level you raised it to in the Shop. Buy new equipment in the Shop to add it to your cards.</div><div class="uc-minis">` + P.eq.map(([q, lv]) => card(dhUcEqRar(q), dhEqPic(q.id, lv), q.n, `Arrives at level ${lv}`, `${q.w}×${q.l} deck`)).join('') + P.hu.map(([h2, lv]) => card(h2.c <= 350 ? 0 : h2.c <= 800 ? 1 : 2, dhHullPic(h2.id, lv), h2.n, `Hull add-on, level ${lv}`, '')).join('') + '</div>';
    } else if (tab === 'veh') h += '<div class="uc-minis">' + DH_UCV.map(v => card(v.rar, dhIco3('uc_' + v.i), v.n, typeof v.st === 'function' ? v.d : v.st, v.max < 99 ? `Up to ${v.max}× a level` : '')).join('') + '</div>';
    else h += `<div class="dh-sub">Your ${esc(DH_TIERS[d.tier].n)} tier lets the truck grow to a ${T.mw}-wide, ${T.ml}-long deck with ${T.slots} equipment slots. A higher tier (Expand) lets it grow bigger.</div><div class="uc-minis">` + DH_UCP.map(p => card(p.rar, null, p.n, p.id === 'slot' ? `Start with 3 slots, up to ${T.slots}` : p.id === 'hitch' ? `Up to ${Math.max(1, d.plat.length)} trailer${Math.max(1, d.plat.length) > 1 ? 's' : ''} (buy more in Expand)` : p.st, '')).join('') + '</div>';
    body.innerHTML = h;
  }

  /* ---------- the look ---------- */
  function dhUcCss() {
    if (document.getElementById('ucCss')) return; const s = document.createElement('style'); s.id = 'ucCss'; s.textContent = `
.uc-wrap{position:absolute;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4vh,22px);padding:calc(10px + env(safe-area-inset-top)) 8px calc(10px + env(safe-area-inset-bottom));pointer-events:auto;touch-action:manipulation}
#dhUI:has(.uc-wrap) .dh-toasts,#dhUI:has(.uc-wrap) .dh-ban{visibility:hidden}
.uc-dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(20,16,10,.55),rgba(3,4,7,.88));animation:ucDim .25s ease-out both}
.uc-wrap.out .uc-dim{animation:ucDimO .45s .1s ease-in both}
.uc-ban{position:relative;text-align:center;animation:ucBan .42s cubic-bezier(.2,1.6,.4,1) both}
.uc-ban-p{position:relative;display:inline-flex;align-items:baseline;gap:.35em;padding:.32em 1.25em .38em;font:400 clamp(26px,7.2vw,46px)/1 var(--u-fh);letter-spacing:.04em;color:#fff;
 background:linear-gradient(180deg,#6b7482 0%,#4a525e 45%,#323843 55%,#262b33 100%);border:3px solid #0e1014;border-radius:10px;
 box-shadow:inset 0 2px 0 rgba(255,255,255,.35),inset 0 -3px 0 rgba(0,0,0,.4),0 5px 0 #0e1014,0 10px 22px rgba(0,0,0,.55);clip-path:polygon(4% 0,96% 0,100% 50%,96% 100%,4% 100%,0 50%)}
.uc-ban-p::before{content:"";position:absolute;left:0;right:0;bottom:0;height:7px;background:repeating-linear-gradient(-45deg,#ffc531 0 8px,#1c1e24 8px 16px);opacity:.9}
.uc-ban-p span{color:#e8edf4;text-shadow:0 3px 0 #0e1014,0 0 1px #0e1014}
.uc-ban-p b{font-weight:400;color:#ffd23f;text-shadow:0 3px 0 #7a4a08,0 5px 0 #0e1014;-webkit-text-stroke:1.5px #3a2404}
.uc-bolt{position:absolute;top:50%;width:9px;height:9px;margin-top:-6px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#e8edf4,#6b7482 60%,#2a2e36);box-shadow:0 1px 0 #0e1014}
.uc-bolt.l{left:7%}.uc-bolt.r{right:7%}
.uc-ban small{display:block;margin-top:7px;font:900 clamp(11px,3vw,14px)/1 var(--u-fb);color:#ffe9a8;letter-spacing:.08em;text-transform:uppercase;text-shadow:0 2px 0 #000}
.uc-row{position:relative;display:flex;gap:clamp(6px,2vw,18px);justify-content:center;align-items:stretch;width:100%;max-width:720px;perspective:900px}
.uc-card{all:unset;box-sizing:border-box;position:relative;flex:1 1 0;min-width:0;max-width:220px;cursor:pointer;border-radius:16px;padding:5px;
 background:linear-gradient(170deg,color-mix(in srgb,var(--rc) 55%,#fff) 0%,var(--rc) 22%,var(--rd) 100%);
 box-shadow:inset 0 2px 0 rgba(255,255,255,.65),inset 0 -3px 0 rgba(0,0,0,.35),0 5px 0 color-mix(in srgb,var(--rd) 70%,#000),0 12px 22px rgba(0,0,0,.55);
 animation:ucIn .44s calc(.16s + var(--i) * .11s) cubic-bezier(.2,1.5,.45,1) both;transition:transform .15s,filter .15s;-webkit-tap-highlight-color:transparent}
.uc-card:hover,.uc-card:focus-visible{transform:translateY(-6px) scale(1.03);filter:brightness(1.08)}
.uc-card:active{transform:translateY(-2px) scale(.98)}
.uc-in{position:relative;height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch;border-radius:11px;overflow:hidden;
 background:linear-gradient(180deg,#2b3140 0%,#1d212b 60%,#171a22 100%);box-shadow:inset 0 0 0 2px rgba(0,0,0,.55),inset 0 3px 8px rgba(0,0,0,.5);padding-bottom:7px}
.uc-in::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.07;background:repeating-linear-gradient(115deg,#fff 0 1px,transparent 1px 5px)}
.uc-rar{align-self:center;margin-top:6px;padding:3px 10px 4px;border-radius:99px;font:400 clamp(10px,2.7vw,13px)/1 var(--u-fh);letter-spacing:.08em;color:#fff;background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 70%,#fff),var(--rc) 55%,var(--rd));border:2px solid #0e1014;text-shadow:0 2px 0 rgba(0,0,0,.55);box-shadow:0 2px 0 #0e1014;z-index:2}
.uc-cat{text-align:center;margin-top:3px;font:900 clamp(7px,2vw,9px)/1 var(--u-fb);letter-spacing:.14em;color:#8e99a8;z-index:2}
.uc-pic{position:relative;margin:4px 6px 0;aspect-ratio:4/3;border-radius:9px;overflow:hidden;display:grid;place-items:center;
 background:radial-gradient(circle at 50% 62%,color-mix(in srgb,var(--rc) 75%,#fff) 0%,var(--rc) 30%,var(--rd) 78%,#0e1014 120%);box-shadow:inset 0 0 0 2px rgba(0,0,0,.5),inset 0 -10px 18px rgba(0,0,0,.35)}
.uc-pic::before{content:"";position:absolute;left:18%;right:18%;bottom:12%;height:12%;border-radius:50%;background:rgba(0,0,0,.35);filter:blur(3px)}
.uc-pic img{position:relative;width:96%;height:96%;object-fit:contain;filter:drop-shadow(0 3px 0 rgba(0,0,0,.35));animation:ucBob 2.6s ease-in-out infinite}
.uc-rays{position:absolute;inset:-60%;background:repeating-conic-gradient(rgba(255,255,255,.22) 0 8deg,transparent 8deg 22deg);animation:ucSpin 9s linear infinite}
.uc-tag{position:absolute;right:4px;top:4px;display:flex;align-items:center;gap:3px;padding:3px 6px;border-radius:7px;font:900 clamp(8px,2.2vw,11px)/1 var(--u-fb);font-style:normal;color:#fff;background:rgba(14,16,20,.82);border:1.5px solid rgba(255,255,255,.25)}
.uc-tag.up{background:linear-gradient(180deg,#3fbf4a,#1d7a2a);border-color:#0e1014}
.uc-arw{width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:7px solid #fff}
.uc-name{position:relative;margin:7px -2px 0;padding:6px 6px 7px;text-align:center;background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 60%,#fff) 0%,var(--rc) 35%,var(--rd) 100%);box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 3px 0 rgba(0,0,0,.45);clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)}
.uc-name span{display:block;font:400 clamp(12px,3.4vw,17px)/1.05 var(--u-fh);color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.6),0 0 2px rgba(0,0,0,.6);overflow-wrap:anywhere}
.uc-desc{margin:6px 7px 0;font:700 clamp(9px,2.5vw,12px)/1.25 var(--u-fb);color:#c3cad6;text-align:center;flex:1;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.uc-st{margin:6px 6px 0;padding:5px 4px;border-radius:7px;text-align:center;font:900 clamp(9px,2.6vw,12.5px)/1.2 var(--u-fb);color:#9bff7a;background:rgba(0,0,0,.35);box-shadow:inset 0 0 0 1px rgba(155,255,122,.25)}
.uc-card.rr3,.uc-card.rr4{animation:ucIn .44s calc(.16s + var(--i) * .11s) cubic-bezier(.2,1.5,.45,1) both,ucGlow 1.6s 1s ease-in-out infinite}
.uc-sp{position:absolute;width:8px;height:8px;background:#fff;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);filter:drop-shadow(0 0 4px var(--rc));pointer-events:none;animation:ucSp 1.8s ease-in-out infinite}
.uc-sp:nth-of-type(1){left:6%;top:20%;animation-delay:.1s}.uc-sp:nth-of-type(2){right:5%;top:12%;animation-delay:.7s}.uc-sp:nth-of-type(3){left:12%;bottom:14%;animation-delay:1.1s}.uc-sp:nth-of-type(4){right:9%;bottom:30%;animation-delay:.4s}.uc-sp:nth-of-type(5){left:48%;top:-2%;animation-delay:1.4s}
.uc-card.pick{animation:ucPick .5s ease-out both!important;z-index:2}
.uc-card.gone{animation:ucGone .32s ease-in both!important;pointer-events:none}
.uc-wrap.out .uc-ban{animation:ucBanO .35s .15s ease-in both}
@keyframes ucDim{from{opacity:0}}@keyframes ucDimO{to{opacity:0}}
@keyframes ucBan{from{transform:translateY(-140%) scale(.8);opacity:0}}
@keyframes ucBanO{to{transform:translateY(-120%);opacity:0}}
@keyframes ucIn{0%{transform:translateY(40px) rotateY(80deg) scale(.7);opacity:0}100%{transform:none;opacity:1}}
@keyframes ucBob{50%{transform:translateY(-4%)}}
@keyframes ucSpin{to{transform:rotate(360deg)}}
@keyframes ucGlow{50%{box-shadow:inset 0 2px 0 rgba(255,255,255,.65),inset 0 -3px 0 rgba(0,0,0,.35),0 5px 0 color-mix(in srgb,var(--rd) 70%,#000),0 0 26px 4px var(--rc)}}
@keyframes ucSp{0%,100%{transform:scale(0) rotate(0);opacity:0}50%{transform:scale(1.2) rotate(90deg);opacity:1}}
@keyframes ucPick{0%{transform:scale(1)}30%{transform:scale(1.12);filter:brightness(1.5)}100%{transform:scale(1.04) translateY(-14px);opacity:0}}
@keyframes ucGone{to{transform:translateY(30px) scale(.85);opacity:0}}
@media (prefers-reduced-motion:reduce){.uc-card,.uc-ban,.uc-pic img,.uc-rays,.uc-sp{animation-duration:.01s!important;animation-iteration-count:1!important}}
@media (max-height:520px){.uc-desc{-webkit-line-clamp:2}.uc-pic{aspect-ratio:16/9}.uc-ban-p{font-size:26px}}
.dh-xp{position:relative;display:flex;align-items:center;height:16px;margin:0 4px 0 34px;border:2px solid #0e1014;border-radius:99px;background:rgba(14,16,20,.82);overflow:hidden;box-shadow:0 2px 0 rgba(0,0,0,.45)}
.dh-xp b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#9be8ff,#3fa2ff 55%,#1f64c8);transition:width .25s}
.dh-xp span{position:relative;flex:1;text-align:center;font:900 9.5px/1 var(--u-fb);letter-spacing:.12em;color:#fff;text-shadow:0 1px 0 #000}
.dh-xp em{position:relative;font:900 9px/1 var(--u-fb);font-style:normal;color:#7fd8ff;padding-right:8px;text-shadow:0 1px 0 #000}
.dh-xp.rdy b{width:100%!important;background:linear-gradient(180deg,#ffe98a,#ffc531 55%,#d88a10);animation:ucRdy .6s ease-in-out infinite alternate}
@keyframes ucRdy{to{filter:brightness(1.3)}}
.uc-minis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:8px}
.uc-mini{display:flex;gap:8px;align-items:center;padding:6px;border-radius:12px;background:linear-gradient(180deg,#2b3140,#1d212b);box-shadow:inset 0 0 0 2px var(--rc),0 3px 0 rgba(0,0,0,.4)}
.uc-mp{flex:0 0 56px;height:44px;border-radius:8px;display:grid;place-items:center;background:radial-gradient(circle at 50% 60%,var(--rc),var(--rd) 80%)}
.uc-mp img{max-width:100%;max-height:100%}
.uc-mt{min-width:0;display:flex;flex-direction:column;gap:1px}.uc-mt small{font:900 8px/1 var(--u-fb);letter-spacing:.12em;color:var(--rc)}.uc-mt b{font:400 13px/1.1 var(--u-fh);color:#fff}.uc-mt span,.uc-mt i{font:700 10px/1.2 var(--u-fb);color:#aab3bf;font-style:normal}`;
    document.head.appendChild(s);
  }
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.uc = { K: o => Object.assign(DHUC_K, o || {}), U: () => DHUC, xp: n => dhUcXp(n), roll: () => dhUcRoll().map(c => Object.assign({}, c, { info: dhUcInfo(c) })), cands: () => dhUcCands().map(c => c.k), pick: i => dhUcPick(i), open: () => dhUcOpen(), apply: c => dhUcApply(c), json: () => JSON.parse(JSON.stringify(S.dh)), stat: () => { const s = dhStat(); return { hp: s.hp, red: s.red, spd: s.spd, sh: s.sh, n: s.deck.n }; }, d: () => dhS() }; } catch (e) {}
  // the tests' level simulator: a whole level stepped as fast as it goes, cards picked by a simple rule
  try { if (GAME.test && GAME.test.dh) {
    // a garage like a steady player's by level L (the old way's yardstick)
    GAME.test.dh.uc.garage = (L, bare) => { const d = dhS(); d.best = Math.max(d.best, L - 1); if (bare) { d.tier = 0; for (const e of DH_EXP) d.exp[e.id] = 0; d.plat = []; d.hull = {}; d.items = [{ u: 1, id: 'plink', lv: 1, on: true, s: 0, x: -2, z: 3, r: 0, spent: 0 }]; d.uid = 2; d.hpK = 1; DH.ver++; DHK.statV = -1; return { bare: 1 }; } let t = 0; DH_TIERS.forEach((T, i) => { if (T.lvl <= L - 1) t = i; }); d.tier = t; const T = DH_TIERS[t];
      for (const e of DH_EXP) d.exp[e.id] = e.id === 'sec' ? 0 : Math.floor(e.cap(T) * .6); d.plat = []; d.hull = {}; d.items = []; d.uid = 1; const lv = Math.min(5, 1 + Math.floor(L / 10));
      const W = DH_EQ.filter(q => q.lv <= L - 1 && q.cat !== 'gear' && q.cat !== 'craft').sort((a, b) => b.c - a.c); const deck = () => dhDeck(d); let n = 0;
      for (const q of W) { if (n >= T.slots) break; const k = dhUcWeapon(q) ? 3 : 1; for (let c = 0; c < k && n < T.slots; c++) { const it = { u: d.uid++, id: q.id, lv, on: false, s: 0, x: 0, z: 0, r: 0, spent: 0 }, sp = dhFreeSpot(d, deck(), it, 0); if (!sp) break; Object.assign(it, sp, { on: true }); d.items.push(it); n++; } }
      for (const h of DH_HULL) if (h.lv <= L - 1 && h.c < 120 * L) d.hull[h.id] = Math.min(5, lv); d.hpK = 1; DH.ver++; DHK.statV = -1; return { tier: t, items: d.items.length, lv }; };
    GAME.test.dh.uc.sim = (L, o) => { o = o || {}; DHUC.skip = !!o.old; DHUC.sim = true; const d = dhS(); d.hpK = 1; let r;
      try { dhuStart(L); r = DH.run; DH.pause = false; dhUcClose(true); const smart = c => (c.t === 'new' && dhUcWeapon(DH_QBY[c.id]) ? 9 : c.t === 'up' && dhUcWeapon(DH_QBY[c.id]) ? 7 : c.id === 'slot' ? 8 : c.t === 'new' ? 4 : c.cat === 'plat' ? 5 : c.id === 'heal' || c.id === 'heal2' ? (r.F.hp < r.F.max * .5 ? 10 : 1) : c.t === 'veh' ? 5 : 3) + c.rar;
        let steps = 0; const maxS = (o.secs || 900) * 20;
        while (steps++ < maxS && r === DH.run && r.ph !== 'done' && r.ph !== 'dead') {
          while (DHUC.on && r.cq > 0 && (r.ph === 'break' || r.ph === 'intro')) { const cs = dhUcRoll(); const c = o.rand ? cs[Math.floor(Math.random() * 3)] : cs.slice().sort((a, b) => smart(b) - smart(a))[0]; dhUcApply(c); r.cq--; }
          if (r.ph === 'break') dhWaveGo();
          if (DHW.fortV !== DH.ver) dhwFortBuild(); dhStep(.05); }
        const res = { L, ph: r.ph, t: Math.round(r.t), hp: +(r.F.hp / r.F.max).toFixed(2), max: Math.round(r.F.max), kills: r.kills, cleared: r.cleared + '/' + r.lv.nW, cards: r.ck || 0, items: dhS().items.filter(q => q.on).map(q => q.id + q.lv).join(' '), deck: dhStat().deck.n, dmg: Math.round(r.dmgTaken) };
        return res; } finally { DHUC.skip = false; DHUC.sim = false; try { dhRunAbandon(); dhuGarage(); } catch (e) {} } };
  } } catch (e) {}
