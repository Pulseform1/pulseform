  /* ================= DEAD HIGHWAY: THE CONVOY (expansion phase 4) =================
     Platforms hitched behind the fortress, one after another, up to ten. There are ten kinds: each has its own look
     (side structures, towers, moving machinery) and does something for the whole convoy or for the equipment on it.
     Every platform is a deck section of its own in the builder, and can be made wider and longer on its own.
     They replace the old trailer sections: a save that had trailers gets the same number of standard platforms, the same
     size, with every piece still where it was. The camera frames the whole convoy, and the garage can zoom in and out
     and look at one platform at a time. */

  // how many platforms the convoy can pull, by the highest level completed (the plan's 1 / 10 / 25 / 50 / 100 ... 1000,
  // fitted to this game's levels: the world map ends near level 150 and Final Horizon goes on from there)
  const DH_PLATN = [1, 10, 25, 40, 60, 80, 100, 125, 150, 200];
  // the platform kinds. lv: the level that unlocks it; c: price; w/l: starting size and the most it can grow (cells, even widths)
  const DH_PLAT = [
    { id: 'std', n: 'Standard Platform', sn: 'Standard', lv: 1, c: 600, w: [4, 12], l: [6, 14], ac: '#8a929c', d: 'A plain flatbed: the most deck space for the money.', fx: () => 'Deck space: grows the biggest of any platform' },
    { id: 'heavy', n: 'Heavy Industrial Platform', sn: 'Heavy', lv: 10, c: 2500, w: [6, 12], l: [6, 12], ac: '#e8b830', d: 'Girders, rivets and hydraulic outriggers.', fx: u => `+${60 + 10 * u} hull, 2% less damage` },
    { id: 'equip', n: 'Equipment Platform', sn: 'Equipment', lv: 15, c: 3000, w: [4, 10], l: [6, 12], ac: '#c8642a', d: 'Ammo racks and a targeting mast.', fx: u => `Equipment on it fires ${12 + 3 * u}% faster` },
    { id: 'repair', n: 'Repair Platform', sn: 'Repair', lv: 20, c: 3500, w: [4, 8], l: [6, 10], ac: '#5ab84a', d: 'A crane, welders and spare plating.', fx: u => `+${(1.2 + .3 * u).toFixed(1)} hull repaired a second` },
    { id: 'storage', n: 'Resource Storage Platform', sn: 'Storage', lv: 25, c: 4000, w: [4, 10], l: [6, 12], ac: '#3a8ae8', d: 'Shipping containers stacked high.', fx: u => `+${8 + 2 * u}% station gears, +${12 + 3 * u}% parts found` },
    { id: 'crew', n: 'Crew Quarters Platform', sn: 'Crew', lv: 35, c: 5000, w: [4, 8], l: [6, 10], ac: '#c89a5a', d: 'Bunk cabins, a washing line and a stove.', fx: u => `+${5 + u}% gears from zombies (the crew scavenges)` },
    { id: 'shop', n: 'Workshop Platform', sn: 'Workshop', lv: 45, c: 6000, w: [4, 8], l: [6, 10], ac: '#ff8a2a', d: 'A forge, a power hammer and a chimney.', fx: u => `Crafting costs ${12 + 2 * u}% fewer gears, +1 repair kit a level` },
    { id: 'obs', n: 'Observation Platform', sn: 'Observation', lv: 55, c: 8000, w: [4, 8], l: [4, 8], ac: '#5ad0ff', d: 'A lookout tower with a sweeping searchlight.', fx: u => `Equipment on it reaches ${20 + 4 * u}% further` },
    { id: 'util', n: 'Reinforced Utility Platform', sn: 'Utility', lv: 70, c: 10000, w: [4, 10], l: [6, 12], ac: '#9a5ad8', d: 'Armoured walls, a generator and an antenna array.', fx: u => `+${40 + 10 * u} shield, +3 shield a second` },
    { id: 'cmd', n: 'Legendary Command Platform', sn: 'Command', lv: 100, c: 40000, w: [6, 12], l: [8, 14], ac: '#ffb020', one: 1, d: 'LEGENDARY. A command tower, radar and banners. Only one.', fx: () => '+8% hull, +8% gears, every gun fires 5% faster' },
  ];
  const DH_PBY = {}; for (const p of DH_PLAT) DH_PBY[p.id] = p;
  // the old trailer expansion is now the platforms
  { const i = DH_EXP.findIndex(e => e.id === 'sec'); if (i >= 0) DH_EXP.splice(i, 1); delete DH_EBY.sec; }

  /* ---------- the save ---------- */
  // p: { t: kind, w, l: size in cells, uw, ul: upgrades bought, sp: gears spent, c: paint (a paint cosmetic id or '') }
  function dhPlatFix(v, d, o) {
    const out = [];
    if (Array.isArray(v)) { for (const p of v.slice(0, 10)) { if (!dhO(p) || !DH_PBY[p.t]) continue; const T = DH_PBY[p.t], N = (x, a, b, z) => Math.floor(dhN(x, a, b, z));
      const uw = N(p.uw, 0, 10, 0), ul = N(p.ul, 0, 10, 0), w = Math.min(T.w[1], Math.max(T.w[0], N(p.w, 2, 16, T.w[0]) & ~1)), l = Math.min(T.l[1], Math.max(T.l[0], N(p.l, 2, 16, T.l[0])));
      if (T.one && out.some(q => q.t === p.t)) continue; out.push({ t: p.t, w, l, uw, ul, sp: N(p.sp, 0, 1e12, 0), c: typeof p.c === 'string' && DH_CBY[p.c] && DH_CBY[p.c].cat === 'paint' ? p.c : '' }); } return out; }
    // an older save: its trailer sections become standard platforms of exactly the same size
    const n = Math.floor(dhN(d.exp && d.exp.sec, 0, 10, 0)), W = 4 + 2 * (o.exp.wid || 0), Wt = Math.max(4, W - 2);
    for (let i = 0; i < n; i++) out.push({ t: 'std', w: Math.min(12, Wt), l: 6, uw: Math.max(0, (Math.min(12, Wt) - 4) / 2), ul: 0, sp: Math.round(1200 * Math.pow(2.3, i)), c: '' });
    return out;
  }
  const dhPlats = () => (dhS().plat || []);
  const dhPlatMax = () => { const b = dhS().best; return DH_PLATN.filter(L => b >= L).length; };
  const dhPlatNext = () => DH_PLATN.find(L => dhS().best < L) || 0;
  const dhPlatCost = t => Math.round(DH_PBY[t].c * (1 + .5 * dhPlats().length));
  const dhPlatUpCost = (p, ax) => { const T = DH_PBY[p.t], u = ax === 'w' ? p.uw : p.ul; return Math.round(T.c * .35 * Math.pow(1.6, u)); };
  function dhPlatWhy(t) {
    const T = DH_PBY[t], d = dhS();
    if (d.best < T.lv) return 'Complete level ' + T.lv;
    if (T.one && dhPlats().some(p => p.t === t)) return 'Only one';
    if (dhPlats().length >= dhPlatMax()) return dhPlatMax() >= 10 ? 'The convoy is full' : 'Level ' + dhPlatNext() + ' for another platform';
    return '';
  }
  function dhPlatBuy(t) {
    const d = dhS(), T = DH_PBY[t]; if (!T || dhPlatWhy(t)) return null; const c = dhPlatCost(t); if (!dhGearSpend(c)) return null;
    const p = { t, w: T.w[0], l: T.l[0], uw: 0, ul: 0, sp: c, c: '' }; d.plat.push(p); DH.ver++; dhAchCheck(); dhSave(); dhSfx('buy'); return p;
  }
  // a platform grows: +2 columns (wider) or +2 rows (longer). Pieces on it never move
  function dhPlatGrow(i, ax) {
    const d = dhS(), p = d.plat[i]; if (!p) return false; const T = DH_PBY[p.t], v = ax === 'w' ? p.w : p.l, mx = ax === 'w' ? T.w[1] : T.l[1]; if (v >= mx) return false;
    const c = dhPlatUpCost(p, ax); if (!dhGearSpend(c)) return false;
    if (ax === 'w') { p.w = Math.min(mx, p.w + 2); p.uw++; } else { p.l = Math.min(mx, p.l + 2); p.ul++; } p.sp += c; DH.ver++; dhAchCheck(); dhSave(); dhSfx('up'); return true;
  }
  // a platform scrapped: half its gears back; the pieces on it go into storage; the ones behind move up a section
  function dhPlatScrap(i) {
    const d = dhS(), p = d.plat[i]; if (!p) return 0; const g = Math.floor(p.sp * .5), s = i + 1;
    for (const it of d.items) { if (it.s === s) { it.on = false; it.s = 0; } else if (it.s > s) it.s--; }
    d.plat.splice(i, 1); d.gears = Math.min(1e13, d.gears + g); DH.ver++; dhSave(); dhSfx('sell'); return g;
  }
  const dhPlatUps = p => p.uw + p.ul;

  /* ---------- what the platforms do ---------- */
  function dhConvK(k) {
    const d = dhS(); if (!d || !d.plat) return 1; let m = 1;
    for (const p of d.plat) { const u = dhPlatUps(p);
      if (k === 'gear') { if (p.t === 'crew') m *= 1 + (5 + u) / 100; if (p.t === 'cmd') m *= 1.08; }
      else if (k === 'fire') { if (p.t === 'cmd') m *= 1.05; }
      else if (k === 'sup') { if (p.t === 'storage') m *= 1 + (8 + 2 * u) / 100; }
      else if (k === 'mats') { if (p.t === 'storage') m *= 1 + (12 + 3 * u) / 100; }
      else if (k === 'craft') { if (p.t === 'shop') m *= 1 - (12 + 2 * u) / 100; } }
    return k === 'craft' ? Math.max(.6, m) : m;
  }
  const dhRcpG = rc => rc.g ? Math.round(rc.g * dhConvK('craft') * dhCrewK('craft')) : 0;   // a recipe's gear price, less on a workshop platform
  const dhConvKits = () => dhPlats().filter(p => p.t === 'shop').length;
  function dhConvStat(st) {
    const d = dhS(); if (!d || !d.plat) return;
    for (const p of d.plat) { const u = dhPlatUps(p);
      if (p.t === 'heavy') { st.hp += 60 + 10 * u; st.red = Math.min(.6, st.red + .02); }
      else if (p.t === 'repair') st.rep += 1.2 + .3 * u;
      else if (p.t === 'util') { st.sh += 40 + 10 * u; st.sr += 3; }
      else if (p.t === 'cmd') st.hp = Math.round(st.hp * 1.08); }
  }
  // the equipment on an equipment or observation platform (set on each turret head when the fortress is built)
  function dhConvHeads(F) {
    const P = dhPlats(); for (const H of F.heads) { const p = H.it.s ? P[H.it.s - 1] : null; H.pk = 1; H.pr = 1; if (!p) continue; const u = dhPlatUps(p);
      if (p.t === 'equip') H.pk = 1 + (12 + 3 * u) / 100; if (p.t === 'obs') H.pr = 1 + (20 + 4 * u) / 100; }
  }

  /* ---------- how the platforms look (built with the fortress) ---------- */
  // b: the hull's merged geometry; win: the lit parts; F: the fortress (moving parts go into F.pa); sc: the section
  function dhwPlatDeco(b, win, F, deck, Yd, paintOf) {
    F.pa = []; const CS = DH_CS, P = dhPlats(), dark = '#2e3238', steel = '#7a828c', rust = '#8a4a2a', ylw = '#e8b830';
    // a moving part: its own small mesh in the fortress group
    const part = (x, y, z, fn, k, o) => { const g = new GB(); fn(g); const m = new THREE.Mesh(g.build(), DHW.M.hull); m.position.set(x, y, z); F.g.add(m); F.pa.push(Object.assign({ m, k, ph: Math.random() * TAU, y0: y, z0: z, x0: x }, o || {})); return m; };
    const lamp = (x, z, h, c) => { dC(b, x, Yd + h / 2, z, .07, h, dark, 0, 0, 6); dB(b, x, Yd + h, z, .5, .2, .3, dark); dS(win, x, Yd + h - .14, z, .14, c || '#fff2c8'); F.lights.push([x, Yd + h - .14, z]); };
    deck.secs.forEach((sc, i) => {
      const p = P[i], T = DH_PBY[p.t], z0 = sc.z0 * CS, z1 = z0 + sc.L * CS, zm = (z0 + z1) / 2, X = sc.W / 2 * CS, len = z1 - z0, pc = paintOf(sc.s), ac = T.ac;
      // the hitch to the section in front: a drawbar, two hydraulic rams (they work as the convoy moves), chains and a lamp
      { const za = z0 - CS, zb = z0; dB(b, 0, Yd - .9, (za + zb) / 2, .5, .35, CS + .4, dark); dB(b, 0, Yd - .6, zb - .15, 1.2, .5, .3, steel); dB(b, 0, Yd - .6, za + .15, 1.2, .5, .3, steel);
        for (const sx of [-.9, .9]) { dC(b, sx, Yd - .45, za + .55, .12, 1, '#4a4e56', Math.PI / 2, 0, 8); part(sx, Yd - .45, zb - .55, g => dC(g, 0, 0, 0, .07, 1, '#c8ccd2', Math.PI / 2, 0, 8), 'ram'); }
        for (const sx of [-.45, .45]) part(sx, Yd - .5, (za + zb) / 2, g => { for (let j = 0; j < 5; j++) dT(g, 0, -.15 - j * .06, -.6 + j * .3, .1, .025, '#9aa0a8', 0, j & 1 ? Math.PI / 2 : 0, 6); }, 'chain');
        part(0, Yd - .2, (za + zb) / 2, g => dS(g, 0, 0, 0, .12, '#ffa020'), 'blink'); }
      // rust streaks and patched plates on the skirts: weathered metal
      for (let j = 0; j < Math.round(len / 3); j++) { const zz = z0 + 1 + j * 3 + (j * 7 % 3) * .4; for (const s of [-1, 1]) dB(b, s * (X + .24), Yd - .5 - (j % 3) * .1, zz, .04, .5 + (j % 2) * .3, .9 + (j % 3) * .3, j % 2 ? rust : dhMix(pc, '#000', .25)); }
      // a lamp post at the back corners of every platform (industrial lighting)
      lamp(X + .35, z1 - .4, 3.4); lamp(-X - .35, z1 - .4, 3.4);
      switch (p.t) {
        case 'std': for (let zz = z0 + 1; zz < z1 - .5; zz += 2.2) for (const s of [-1, 1]) { dB(b, s * (X + .3), Yd + .6, zz, .18, 1.2, .18, steel); }
          for (const s of [-1, 1]) dC(b, s * (X + .5), Yd + .35, zm, .3, len * .6, '#5a6a4a', Math.PI / 2, 0, 8); break;
        case 'heavy': for (const s of [-1, 1]) { dB(b, s * (X + .4), Yd + .9, zm, .5, 1.8, len - .4, '#5a5f68'); dB(b, s * (X + .4), Yd + 1.85, zm, .7, .12, len - .2, ylw); dB(b, s * (X + .4), Yd - .05, zm, .7, .12, len - .2, ylw);
            for (let zz = z0 + .6; zz < z1; zz += 1.2) dC(b, s * (X + .68), Yd + .9, zz, .06, .08, '#c8ccd2', 0, Math.PI / 2, 6);
            for (const zz of [z0 + 1.2, z1 - 1.2]) { dB(b, s * (X + 1.1), Yd - .3, zz, 1.2, .4, .5, dark); part(s * (X + 1.6), Yd - .9, zz, g => { dC(g, 0, 0, 0, .14, 1.2, '#c8ccd2', 0, 0, 8); dB(g, 0, -.65, 0, .7, .12, .7, dark); }, 'outrig'); } }
          for (let j = 0; j < 6; j++) dB(b, -X + .3 + j * (2 * X - .6) / 5, Yd + .06, z1 + .05, .5, .12, .1, j & 1 ? '#1c1d21' : ylw); break;
        case 'equip': for (const s of [-1, 1]) { for (let zz = z0 + .9; zz < z1 - .5; zz += 1.6) { dB(b, s * (X + .6), Yd + .35, zz, .8, .7, 1.2, '#4a5a3a'); dB(b, s * (X + .6), Yd + .72, zz, .84, .06, 1.24, '#3a4a2e'); dB(b, s * (X + .6), Yd + .4, zz + .61, .3, .14, .02, '#e8e4da'); } }
          dB(b, -X - .6, Yd + 1.8, z0 + .6, .2, 3.6, .2, dark); part(-X - .6, Yd + 3.7, z0 + .6, g => { dB(g, 0, 0, 0, 1.4, .1, .1, steel); dS(g, .7, 0, 0, .18, '#ff4a3a'); dS(g, -.7, 0, 0, .18, '#ff4a3a'); dC(g, 0, .2, 0, .25, .3, '#3a3d44'); }, 'spin', { v: 1.4 }); break;
        case 'repair': for (const s of [-1, 1]) for (let zz = z0 + 1; zz < z1 - .5; zz += 2.4) { dB(b, s * (X + .5), Yd + .5, zz, .7, 1, 1.6, '#6a7078'); dB(b, s * (X + .86), Yd + .55, zz, .02, .5, .5, '#e8e4da'); dB(b, s * (X + .87), Yd + .55, zz, .02, .16, .4, '#5ab84a'); dB(b, s * (X + .87), Yd + .55, zz, .02, .4, .16, '#5ab84a'); }
          dC(b, X + .7, Yd + 1.8, z1 - 1.6, .3, 3.6, '#d8b020', 0, 0, 8);
          part(X + .7, Yd + 3.7, z1 - 1.6, g => { dR(g, -1.6, .1, 0, 3.6, .35, .35, '#d8b020', 0, 0, .1); dC(g, -3.3, -.8, 0, .03, 1.6, '#2a2a2e', 0, 0, 4); dT(g, -3.3, -1.7, 0, .18, .05, '#9aa0a8', 0, 0, 8); }, 'swing', { a: .9, f: .35, base: Math.PI / 2 });
          part(-X - .4, Yd + .4, zm, g => dS(g, 0, 0, 0, .1, '#ffb030'), 'weld'); break;
        case 'storage': { const cc = ['#3a6aa8', '#a8402a', '#3a8a5a', '#c8962a', '#6a6f78']; let j = 0;
          for (const s of [-1, 1]) for (let zz = z0 + .2; zz + 2.8 < z1; zz += 3) { for (let h = 0; h < 2; h++) { const c = cc[(j++ * 3 + h) % cc.length]; dB(b, s * (X + .75), Yd + .55 + h * 1.1, zz + 1.4, 1.3, 1, 2.8, c); for (let r2 = 0; r2 < 6; r2++) dB(b, s * (X + 1.41), Yd + .55 + h * 1.1, zz + .3 + r2 * .45, .02, .9, .08, dhMix(c, '#000', .3)); } }
          for (const s of [-1, 1]) for (let k = 0; k < 3; k++) dC(b, s * (X - .1), Yd + .45, z1 + .3 + k * .1 - 1, .3, .9, k & 1 ? '#3a6a3a' : '#7a3a2a', 0, 0, 8);
          part(0, Yd + 3.4, zm, g => { dB(g, 0, 0, 0, 2 * X + 2.6, .25, .3, ylw); dB(g, 0, -.4, 0, .6, .5, .6, dark); dC(g, 0, -1.1, 0, .03, 1, '#2a2a2e', 0, 0, 4); }, 'gantry', { a: len * .3 });
          for (const s of [-1, 1]) for (const zz of [zm - len * .35, zm + len * .35]) dB(b, s * (X + 1.6), Yd + 1.7, zz, .2, 3.4, .2, ylw); break; }
        case 'crew': for (const s of [-1, 1]) for (let zz = z0 + .3; zz + 2.6 < z1; zz += 3) { dB(b, s * (X + .9), Yd + .8, zz + 1.3, 1.6, 1.6, 2.6, '#8a6a4a'); dR(b, s * (X + .9), Yd + 1.75, zz + 1.3, 1.9, .14, 2.9, '#6a6f78', 0, 0, s * .15);
            dB(win, s * (X + 1.71), Yd + 1, zz + .8, .02, .45, .5, '#ffd27a'); dB(win, s * (X + 1.71), Yd + 1, zz + 1.8, .02, .45, .5, '#ffd27a'); dC(b, s * (X + .6), Yd + 2.1, zz + 2.2, .1, .8, '#3a3a3e', 0, 0, 6); F.ex.push([s * (X + .6), Yd + 2.6, zz + 2.2]); }
          for (const s of [-1, 1]) dC(b, s * (X + .2), Yd + 1.3, z1 - .3, .05, 2.6, dark, 0, 0, 5);
          part(0, Yd + 2.4, z1 - .3, g => { dB(g, 0, 0, 0, 2 * X + .4, .02, .02, '#e8e4da'); const cl = ['#c84a3a', '#3a6aa8', '#e8e4da', '#5a8a3a', '#d8b020']; for (let k = 0; k < 6; k++) dB(g, -X + .5 + k * (2 * X - 1) / 5, -.35, 0, .45, .6, .03, cl[k % 5]); }, 'cloth'); break;
        case 'shop': dB(b, X + .9, Yd + .7, z0 + 1.3, 1.5, 1.4, 1.8, '#5a4a3e'); dC(b, X + 1.1, Yd + 2.6, z0 + 1.6, .3, 3, '#3a3434', 0, 0, 8); F.ex.push([X + 1.1, Yd + 4.2, z0 + 1.6]); dB(win, X + 1.66, Yd + .6, z0 + 1.3, .02, .5, .8, '#ff7a2a');
          dB(b, -X - .9, Yd + 1.2, zm, 1.2, 2.4, 1.4, '#4a4e56'); part(-X - .9, Yd + 2, zm, g => { dB(g, 0, 0, 0, .7, .5, .7, '#3a3d44'); dC(g, 0, .6, 0, .12, 1, '#c8ccd2'); }, 'hammer');
          for (const zz of [z1 - 1.2, z1 - 2.6]) part(-X - .5, Yd + 1.2, zz, g => { for (let k = 0; k < 8; k++) dB(g, 0, Math.cos(k / 8 * TAU) * .5, Math.sin(k / 8 * TAU) * .5, .14, .2, .2, '#c8a030'); dC(g, 0, 0, 0, .42, .14, '#a8862a', 0, Math.PI / 2, 12); }, 'gear', { v: zz === z1 - 1.2 ? 1.5 : -1.9 }); break;
        case 'obs': { const tx = X + .8, tz = z1 - 1.4, h = 7; for (const [ox, oz] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) dC(b, tx + ox, Yd + h / 2, tz + oz, .07, h, steel, 0, 0, 5);
          for (let y = 1; y < h; y += 1.4) { dB(b, tx, Yd + y, tz - .6, 1.2, .06, .06, steel); dB(b, tx, Yd + y, tz + .6, 1.2, .06, .06, steel); dR(b, tx, Yd + y + .7, tz - .6, .06, 1.6, .06, steel, 0, 0, .7); }
          dB(b, tx, Yd + h + .1, tz, 1.8, .2, 1.8, dark); dB(b, tx, Yd + h + .6, tz + .85, 1.8, .8, .06, steel);
          const sl = part(tx, Yd + h + .7, tz, g => { dC(g, 0, 0, -.2, .3, .5, '#3a3d44', Math.PI / 2, 0, 10); dS(g, 0, 0, -.47, .25, '#fff8d0', 1, 1, .3); }, 'sweep', { v: .6 });
          const cone = new THREE.Mesh(new THREE.ConeGeometry(3, 14, 12, 1, true), DHW.M.glow.clone()); cone.material.color.set('#fff2c0'); cone.material.opacity = 0; cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0, -7.4); sl.add(cone); F.beam = cone; break; }
        case 'util': for (const s of [-1, 1]) for (let zz = z0 + .2; zz < z1 - .4; zz += 1.7) { dR(b, s * (X + .35), Yd + .9, zz + .8, .3, 1.8, 1.6, dhMix(pc, '#444', .3), 0, 0, s * .12); dB(b, s * (X + .52), Yd + 1.4, zz + .8, .04, .2, 1.2, '#9a5ad8'); }
          dB(b, -X - .9, Yd + .6, zm, 1.3, 1.2, 1.8, '#3a3d44'); part(-X - .9, Yd + .7, zm + .91, g => { for (let k = 0; k < 4; k++) dB(g, 0, 0, 0, .9, .1, .04, '#9aa0a8', ); dR(g, 0, 0, 0, .1, .9, .04, '#9aa0a8'); }, 'spinz', { v: 9 });
          for (let k = 0; k < 3; k++) { const ax = X + .5, az = z1 - .8 - k * .8, ah = 2.6 + k * .8; dC(b, ax, Yd + ah / 2, az, .04, ah, '#2a2a2e', 0, 0, 4); part(ax, Yd + ah + .05, az, g => dS(g, 0, 0, 0, .09, '#ff3a3a'), 'blink'); } break;
        case 'cmd': { const tz = zm, th = 6; dB(b, X + 1.2, Yd + th / 2, tz, 2, th, 2.6, dhMix(pc, '#333', .2)); dB(b, X + 1.2, Yd + th + .15, tz, 2.4, .3, 3, ylw);
          for (let y = 1.2; y < th; y += 1.3) dB(win, X + 2.21, Yd + y, tz, .02, .5, 1.8, '#ffe8a0');
          for (const s of [-1, 1]) { dB(b, s * (X + .3), Yd + .3, zm, .2, .6, len - .4, ylw); for (const zz of [z0 + .8, z1 - .8]) { dC(b, s * (X + .4), Yd + 2.6, zz, .06, 5.2, dark, 0, 0, 6); dS(b, s * (X + .4), Yd + 5.25, zz, .12, ylw); F.cmdFlags = F.cmdFlags || []; F.cmdFlags.push([s * (X + .4), Yd + 4.6, zz, s]); } }
          part(X + 1.2, Yd + th + .9, tz, g => { dC(g, 0, -.3, 0, .1, .6, dark); dS(g, 0, .2, 0, 1, '#c8ccd2', 1, .3, 1, 12); dC(g, 0, .55, 0, .04, .5, dark); }, 'spin', { v: .8 });
          for (const s of [-1, 1]) part(X + 1.2 + s * .9, Yd + th + .5, tz + 1.2, g => dS(g, 0, 0, 0, .14, '#ffa020'), 'blink'); break; }
      }
    });
    // banners on the command platform, in the fortress's flag colour
    if (F.cmdFlags) { const fc = dhCos('flag').v || '#ffb020'; F.cflags = F.cmdFlags.map(([x, y, z, s]) => { const g = new THREE.PlaneGeometry(1.2, 1.6, 4, 2); g.translate(0, 0, 0); const m = new THREE.Mesh(g, DHW.M.flag.clone()); m.material.color.set(fc); m.position.set(x + s * .65, y, z); m.rotation.y = Math.PI / 2; F.g.add(m); return m; }); }
  }
  // the moving machinery, every frame
  function dhwPlatAnim(F, dt, run) {
    if (!F.pa) return; const t = DHW.t, sp = run ? Math.min(1, run.spd / 10) : .25;
    for (const A of F.pa) { const m = A.m;
      switch (A.k) {
        case 'ram': m.position.z = A.z0 + Math.sin(t * 2.2 + A.ph) * .12 * (.3 + sp); break;
        case 'chain': m.rotation.x = Math.sin(t * 3 + A.ph) * .25 * (.3 + sp); m.rotation.z = Math.sin(t * 2.3 + A.ph) * .12; break;
        case 'blink': m.visible = Math.sin(t * 5 + A.ph) > 0; break;
        case 'outrig': m.position.y = A.y0 + (run ? .35 : 0) * Math.min(1, (A.e = (A.e || 0) + dt) / 2); break;
        case 'spin': m.rotation.y += dt * A.v; break;
        case 'spinz': m.rotation.z += dt * A.v * (.3 + sp); break;
        case 'gear': m.rotation.x += dt * A.v; break;
        case 'swing': m.rotation.y = A.base + Math.sin(t * A.f + A.ph) * A.a; break;
        case 'sweep': m.rotation.y = Math.sin(t * A.v + A.ph) * 1.2; break;
        case 'weld': m.visible = Math.random() < .5; m.scale.setScalar(.6 + Math.random()); if (Math.random() < dt * 8) dhSparks((run ? run.F.x : 0) + m.position.x, m.position.y, m.position.z, 2, '#ffb030'); break;
        case 'gantry': m.position.z = A.z0 + Math.sin(t * .4 + A.ph) * A.a; break;
        case 'cloth': m.rotation.x = Math.sin(t * (run ? 6 : 2) + A.ph) * (run ? .5 : .15) + (run ? .4 : 0); break;
        case 'hammer': { const c = (t * 1.3 + A.ph) % 1; m.position.y = A.y0 + (c < .8 ? c / .8 * .9 : (1 - c) / .2 * .9); if (c > .97 && !A.hit) { A.hit = 1; dhSparks((run ? run.F.x : 0) + m.position.x, A.y0 - .3, m.position.z, 4, '#ffb030'); } if (c < .5) A.hit = 0; break; }
      } }
    if (F.beam) F.beam.material.opacity = .1 * Math.min(1, (DHX.nightK || 0) * 1.6);
    if (F.cflags) F.cflags.forEach((m, i) => { m.rotation.x = Math.sin(t * (run ? 7 : 2.5) + i) * .12; });
  }

  /* ---------- the camera: zoom and a look at one section at a time (the garage and the builder) ---------- */
  DHW.zoom = 1; DHW.focus = -1;
  // what the garage camera looks at: { z, size } of the whole convoy (focus -1), the fortress (0) or one platform
  function dhCamFocus(F, deck) {
    const f = DH.ph === 'build' && DHU.E ? DHU.E.s : DHW.focus; if (f < 0 || !deck) return null;
    if (f === 0) { const z0 = deck.rows0 * DH_CS, z1 = (deck.L + deck.R) * DH_CS; return { z: (z0 + z1) / 2, size: Math.max(z1 - z0, (deck.W / 2 + deck.Sd) * DH_CS * 2.4, 14) }; }
    const sc = deck.secs[f - 1]; if (!sc) return null; const z0 = sc.z0 * DH_CS, z1 = z0 + sc.L * DH_CS;
    return { z: (z0 + z1) / 2, size: Math.max(z1 - z0, sc.W * DH_CS * 1.3, 12) };
  }
  const dhFocusName = f => f < 0 ? 'Whole convoy' : f === 0 ? 'The fortress' : (f + '. ' + DH_PBY[dhPlats()[f - 1].t].n);
  function dhFocusSet(f) { const n = dhPlats().length; DHW.focus = f > n ? -1 : f < -1 ? n : f; dhuZoomUi(); }
  function dhuZoomUi() {
    const el = DHU.el && DHU.el.querySelector('.dh-zoom'); if (!el) return; const n = dhPlats().length, lab = el.querySelector('.fl');
    if (lab) lab.textContent = dhFocusName(DHW.focus); el.classList.toggle('one', !n);
  }
  // the zoom buttons, the section picker and pinch or wheel zoom (garage only)
  function dhuZoomMount() {
    if (!DHU.el) return; const old = DHU.el.querySelector('.dh-zoom'); if (old) old.remove();
    const n = dhPlats().length, z = document.createElement('div'); z.className = 'dh-zoom' + (n ? '' : ' one');
    z.innerHTML = `<button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><div class="fp"><button data-z="prev" aria-label="Previous section">‹</button><span class="fl">${esc(dhFocusName(DHW.focus))}</span><button data-z="next" aria-label="Next section">›</button></div>`;
    DHU.el.appendChild(z);
    z.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); dhSfx('ui'); const k = b.dataset.z;
      if (k === 'in') DHW.zoom = Math.max(.35, DHW.zoom / 1.3); else if (k === 'out') DHW.zoom = Math.min(1.6, DHW.zoom * 1.3); else if (k === 'next') dhFocusSet(DHW.focus + 1); else dhFocusSet(DHW.focus - 1); });
    if (!DHU.zoomOn) { DHU.zoomOn = 1; const P = new Map(); let d0 = 0, z0 = 1;
      const ok = e => DH.ph === 'garage' && !DHU.tab && !e.target.closest('button,.dh-gar,.dh-sheet,.dh-dlg,input');
      DHU.el.addEventListener('wheel', e => { if (!ok(e)) return; e.preventDefault(); DHW.zoom = Math.max(.35, Math.min(1.6, DHW.zoom * Math.exp(e.deltaY * .0015))); }, { passive: false });
      DHU.el.addEventListener('pointerdown', e => { if (!ok(e) || e.pointerType === 'mouse') return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b2] = [...P.values()]; d0 = Math.hypot(a[0] - b2[0], a[1] - b2[1]); z0 = DHW.zoom; } });
      DHU.el.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2 && d0 > 20) { const [a, b2] = [...P.values()]; DHW.zoom = Math.max(.35, Math.min(1.6, z0 * d0 / Math.max(20, Math.hypot(a[0] - b2[0], a[1] - b2[1])))); } });
      const up = e => { P.delete(e.pointerId); if (P.size < 2) d0 = 0; }; DHU.el.addEventListener('pointerup', up); DHU.el.addEventListener('pointercancel', up); }
  }

  /* ---------- the convoy in the expand panel ---------- */
  function dhPlatIco(t, s) {
    const T = DH_PBY[t], c = T.ac, k = '#0e1014'; let g = `<rect x="3" y="18" width="34" height="9" rx="2" fill="#4a4e56" stroke="${k}" stroke-width="2"/><circle cx="10" cy="30" r="4" fill="#1c1d21" stroke="${k}" stroke-width="1.5"/><circle cx="30" cy="30" r="4" fill="#1c1d21" stroke="${k}" stroke-width="1.5"/>`;
    const top = { std: `<rect x="6" y="12" width="2" height="6" fill="${c}"/><rect x="16" y="12" width="2" height="6" fill="${c}"/><rect x="26" y="12" width="2" height="6" fill="${c}"/>`,
      heavy: `<rect x="4" y="11" width="32" height="7" fill="#5a5f68" stroke="${k}" stroke-width="1.5"/><path d="M6 11 v7 M12 11 v7 M18 11 v7 M24 11 v7 M30 11 v7" stroke="${c}" stroke-width="2"/>`,
      equip: `<rect x="6" y="12" width="7" height="6" fill="#4a5a3a" stroke="${k}"/><rect x="15" y="12" width="7" height="6" fill="#4a5a3a" stroke="${k}"/><rect x="28" y="4" width="2" height="14" fill="#3a3d44"/><circle cx="29" cy="4" r="2.5" fill="${c}"/>`,
      repair: `<rect x="8" y="3" width="2.5" height="15" fill="${c}"/><path d="M9 4 L30 6" stroke="${c}" stroke-width="2.5"/><path d="M29 6 v6" stroke="${k}"/><path d="M20 10 h6 M23 7 v6" stroke="#fff" stroke-width="2"/>`,
      storage: `<rect x="4" y="11" width="15" height="7" fill="#3a6aa8" stroke="${k}"/><rect x="20" y="11" width="15" height="7" fill="#a8402a" stroke="${k}"/><rect x="10" y="4" width="15" height="7" fill="#3a8a5a" stroke="${k}"/>`,
      crew: `<path d="M5 18 v-7 l7 -4 l7 4 v7 z" fill="#8a6a4a" stroke="${k}"/><path d="M21 18 v-7 l7 -4 l7 4 v7 z" fill="#8a6a4a" stroke="${k}"/><rect x="10" y="12" width="3" height="3" fill="#ffd27a"/><rect x="26" y="12" width="3" height="3" fill="#ffd27a"/>`,
      shop: `<rect x="5" y="10" width="10" height="8" fill="#5a4a3e" stroke="${k}"/><rect x="9" y="2" width="3" height="8" fill="#3a3434"/><circle cx="27" cy="13" r="5" fill="${c}" stroke="${k}"/><circle cx="27" cy="13" r="2" fill="#1c1d21"/>`,
      obs: `<path d="M26 18 L28 3 L32 3 L34 18" fill="none" stroke="#7a828c" stroke-width="1.8"/><rect x="25" y="1" width="10" height="3" fill="#2e3238"/><path d="M26 2 L4 9 L4 14 Z" fill="#fff2c0" opacity=".5"/>`,
      util: `<path d="M4 18 v-8 h14 v8" fill="#5a5f68" stroke="${k}"/><rect x="6" y="12" width="10" height="1.5" fill="${c}"/><path d="M26 18 v-14 M30 18 v-11 M34 18 v-8" stroke="#2a2a2e" stroke-width="1.5"/><circle cx="26" cy="4" r="1.5" fill="#ff3a3a"/>`,
      cmd: `<rect x="22" y="4" width="10" height="14" fill="#5a4a7a" stroke="${k}"/><rect x="21" y="3" width="12" height="2" fill="${c}"/><ellipse cx="27" cy="1.5" rx="5" ry="1.5" fill="#c8ccd2"/><path d="M8 18 v-12" stroke="#2a2a2e" stroke-width="1.2"/><path d="M8 6 h7 v5 h-7" fill="${c}"/>` }[t];
    return `<svg class="dh-pi" viewBox="0 0 40 36" width="${s || 44}" height="${(s || 44) * .9}" aria-hidden="true">${top}${g}</svg>`;
  }
  function dhuConvoy() {
    const d = dhS(), P = dhPlats(), mx = dhPlatMax(), nx = dhPlatNext(), body = dhuE('dhBody');
    let h = `<div class="dh-cv-hd"><div><h3>Convoy: ${P.length} / ${mx} platform${mx === 1 ? '' : 's'}</h3><p>${mx >= 10 ? 'The biggest convoy on the road.' : 'Complete level ' + nx + ' to pull ' + (mx + 1) + '.'} Each platform is its own deck in the builder.</p></div>
      <div class="dh-cv-strip">${'<i class="cab"></i>' + P.map(p => `<i style="background:${DH_PBY[p.t].ac};width:${8 + p.l * 1.6}px"></i>`).join('') + Array.from({ length: mx - P.length }, () => '<i class="open"></i>').join('')}</div></div>`;
    if (P.length) h += `<div class="dh-sub">Your platforms, front to back</div><div class="dh-cards cv">${P.map((p, i) => { const T = DH_PBY[p.t], cw = dhPlatUpCost(p, 'w'), cl = dhPlatUpCost(p, 'l'), wm = p.w >= T.w[1], lm = p.l >= T.l[1];
      return `<div class="dh-card cvp" style="--rc:${T.ac}" data-i="${i}"><div class="row"><span class="pic">${dhPlatIco(p.t)}</span><div style="flex:1;min-width:0"><h3>${i + 1}. ${esc(T.n)}</h3><span class="dh-tag">${p.w}×${p.l} cells</span> <span class="dh-tag">${d.items.filter(it => it.on && it.s === i + 1).length} pieces</span></div></div>
        <p class="fx">${esc(T.fx(dhPlatUps(p)))}</p>
        <div class="row"><button class="u-btn ${wm ? 'off' : 'pri'}" data-a="w" ${wm ? 'disabled' : ''}>${wm ? 'Widest' : 'Wider ' + dhuG(cw)}</button><button class="u-btn ${lm ? 'off' : 'pri'}" data-a="l" ${lm ? 'disabled' : ''}>${lm ? 'Longest' : 'Longer ' + dhuG(cl)}</button></div>
        <div class="row"><button class="u-btn" data-a="view">View</button><button class="u-btn" data-a="build">Build</button><button class="u-btn" data-a="paint">Paint</button><button class="u-btn red" data-a="scrap">Scrap</button></div></div>`; }).join('')}</div>`;
    h += `<div class="dh-sub" style="margin-top:10px">Hitch a new platform${P.length < mx ? ' (' + dhuG(dhPlatCost('std')) + ' and up)' : ''}</div><div class="dh-cards cv">${DH_PLAT.map(T => { const why = dhPlatWhy(T.id);
      return `<div class="dh-card cvt${why ? ' lock' : ''}" style="--rc:${T.ac}" data-t="${T.id}"><div class="row"><span class="pic">${dhPlatIco(T.id)}</span><div style="flex:1;min-width:0"><h3>${esc(T.n)}</h3><span class="dh-tag">${T.w[0]}×${T.l[0]} → ${T.w[1]}×${T.l[1]}</span></div></div>
        <p>${esc(T.d)}</p><p class="fx">${esc(T.fx(0))}</p>${why ? `<div class="dh-lk">${IC('lock')}<span>${esc(why)}</span></div>` : `<div class="row"><button class="u-btn pri" data-a="buy">${dhuG(dhPlatCost(T.id))}</button></div>`}</div>`; }).join('')}</div>`;
    body.innerHTML = h;
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !b.closest('.dh-cards.cv')) return; e.stopPropagation(); dhSfx('ui'); const card = b.closest('.dh-card'), a = b.dataset.a;
      if (card && card.dataset.t && a === 'buy') { const T = DH_PBY[card.dataset.t], c = dhPlatCost(T.id); if (d.gears < c) return dhuNoGears(c);
        return dhuAsk('Hitch a ' + T.n + '?', `${esc(T.d)} ${esc(T.fx(0))}. It costs ${dhuG(c)} and goes on the back of the convoy.`, 'Hitch it', () => { if (dhPlatBuy(T.id)) { dhuBanner(T.n.toUpperCase(), 'Hitched to the convoy', 'gold'); DHW.camSnap = false; DHW.focus = dhPlats().length; } dhuRefreshG(); dhuConvoy(); }); }
      const i = card ? +card.dataset.i : -1, p = P[i]; if (!p) return; const T = DH_PBY[p.t];
      if (a === 'w' || a === 'l') { const c = dhPlatUpCost(p, a); if (d.gears < c) return dhuNoGears(c);
        return dhuAsk((a === 'w' ? 'Widen' : 'Lengthen') + ' the ' + T.n + '?', `+2 ${a === 'w' ? 'columns' : 'rows'} of deck for ${dhuG(c)}. Nothing on it moves.`, a === 'w' ? 'Widen' : 'Lengthen', () => { dhPlatGrow(i, a); DHW.focus = i + 1; dhuRefreshG(); dhuConvoy(); }); }
      if (a === 'view') { DHW.focus = i + 1; DHW.zoom = 1; dhuClose(); dhuZoomUi(); return; }
      if (a === 'build') { dhuClose(); dhuOpen('build'); if (DHU.E) { DHU.E.s = i + 1; dhuBRefresh(); } return; }
      if (a === 'paint') { DHU.ppI = i; const own = DH_COS.filter(c => c.cat === 'paint' && d.cown[c.id]);
        return dhuAsk('Paint the ' + T.n, `<div class="dh-pp">${['', ...own.map(c => c.id)].map(id => `<button data-p="${id}" class="${p.c === id ? 'on' : ''}" style="background:${id ? DH_CBY[id].v : 'linear-gradient(135deg,#7d7a72 50%,#3a3d44 50%)'}" title="${id ? esc(DH_CBY[id].n) : 'Same as the fortress'}"></button>`).join('')}</div><span class="dh-sub">The first one matches the fortress. Unlock more paints in the paint shop.</span>`, 'Done', () => {}); }
      if (a === 'scrap') return dhuAsk('Scrap the ' + T.n + '?', `You get back ${dhuG(Math.floor(p.sp * .5))} (half of what it cost). The pieces on it go into storage and the platforms behind it move up.`, 'Scrap it', () => { const g = dhPlatScrap(i); dhuToast('+' + fmt(g) + ' gears back', 'gear'); DHW.focus = -1; dhuRefreshG(); dhuConvoy(); }, true);
    };
    // the paint picker lives in the dialog: pick, and it is applied at once
    if (!DHU.ppOn) { DHU.ppOn = 1; DHU.el.addEventListener('click', e => { const b = e.target.closest('.dh-pp button'); if (!b) return; e.stopPropagation(); const dlg = b.closest('.dh-dlg'), all = [...dlg.querySelectorAll('.dh-pp button')];
      const i = DHU.ppI; const p = dhPlats()[i]; if (!p) return; p.c = b.dataset.p; DH.ver++; dhSave(); all.forEach(x => x.classList.toggle('on', x === b)); dhSfx('ui'); }, true); }
  }

  /* ---------- achievements ---------- */
  {
    const A = (stat, key, steps, names, gear, txt) => steps.forEach((n, i) => { const a = { id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], d: txt(n) }; DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('plats', 'plat', [1, 3, 5, 8, 10], ['Hitched Up', 'Convoy Commander', 'Road Train', 'Rolling Town', 'Rolling City'], [100, 600, 2000, 6000, 15000], n => n === 1 ? 'Hitch a platform to the convoy' : `Pull ${n} platforms at once`);
    A('platKinds', 'platk', [4, 10], ['Mixed Convoy', 'Ultimate Convoy'], [800, 10000], n => `Own ${n} different kinds of platform`);
    A('platUps', 'platup', [5, 25], ['Stretched Out', 'Mobile Settlement'], [400, 4000], n => `Make platforms wider or longer ${n} times`);
    A('platCmd', 'platcmd', [1], ['Highway Monarch'], [5000], () => 'Hitch the Legendary Command Platform');
  }
  function dhStatOf5(k) {
    const P = dhS().plat || [];
    switch (k) { case 'plats': return P.length; case 'platKinds': return new Set(P.map(p => p.t)).size; case 'platUps': { let n = 0; for (const p of P) n += dhPlatUps(p); return n; } case 'platCmd': return P.some(p => p.t === 'cmd') ? 1 : 0; }
    return dhStatOf6(k);
  }

  const DH_CVCSS = `.dh-zoom{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(64px + env(safe-area-inset-top));z-index:6;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.dh-zoom>button,.dh-zoom .fp button{pointer-events:auto;width:38px;height:38px;border-radius:12px;border:2px solid #0e1014;background:linear-gradient(#4a5266,#2a303d);color:#fff;font:400 24px/1 var(--u-fh);box-shadow:0 3px 0 #0e1014;cursor:pointer}
.dh-zoom .fp{display:flex;align-items:center;gap:4px;pointer-events:auto;background:rgba(14,16,20,.7);border-radius:14px;padding:3px}.dh-zoom .fp button{width:30px;height:30px;font-size:20px;border-radius:10px}
.dh-zoom .fl{font:800 11px/1.1 var(--u-fb);color:#fff;max-width:120px;text-align:center}.dh-zoom.one .fp{display:none}
.dh-cv-hd{background:linear-gradient(90deg,#3a2a12,#262a34);border:2px solid #0e1014;border-radius:14px;padding:10px;margin-bottom:8px;display:flex;flex-direction:column;gap:8px}.dh-cv-hd h3{margin:0;font:400 18px/1.1 var(--u-fh);color:#ffc24a}.dh-cv-hd p{margin:3px 0 0;font:600 12px/1.3 var(--u-fb);color:#c8d0dc}
.dh-cv-strip{display:flex;gap:3px;align-items:center;flex-wrap:wrap}.dh-cv-strip i{display:block;height:14px;width:20px;border-radius:3px;border:2px solid #0e1014}.dh-cv-strip i.cab{background:#7d848c;width:30px}.dh-cv-strip i.open{background:transparent;border-style:dashed;border-color:#5a6070}
.dh-cards.cv{grid-template-columns:1fr!important}.dh-cards.cv .dh-card{border-left:5px solid var(--rc)}.dh-cards.cv .pic{width:50px;height:46px;display:flex;align-items:center;justify-content:center;background:#1a1d24;border-radius:10px;margin-right:8px;flex:0 0 50px}
.dh-cards.cv .row{display:flex;gap:6px;align-items:center}.dh-cards.cv .row .u-btn{flex:1;font-size:12px;padding-left:4px;padding-right:4px}.dh-cards.cv p.fx{color:#9bff5a;font-weight:800}
.dh-pp{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}.dh-pp button{width:40px;height:40px;border-radius:50%;border:3px solid #0e1014;cursor:pointer}.dh-pp button.on{outline:3px solid #ffd23f;outline-offset:1px}`;
  function dhConvCss() { if (document.getElementById('dhCvCss')) return; const s = document.createElement('style'); s.id = 'dhCvCss'; s.textContent = DH_CVCSS; document.head.appendChild(s); }
  try { dhConvCss(); } catch (e) {}
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.conv = { fix: raw => dhPlatFix(raw.plat, raw, { exp: { wid: (raw.exp && raw.exp.wid) || 0 } }), K: k => dhConvK(k), P: () => dhPlats(), buy: t => dhPlatBuy(t), grow: (i, a) => dhPlatGrow(i, a), scrap: i => dhPlatScrap(i), max: () => dhPlatMax(), focus: f => dhFocusSet(f), zoom: z => { DHW.zoom = z; } }; } catch (e) {}
