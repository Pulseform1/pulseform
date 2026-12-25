  /* ---------- Dead Highway: vehicle skins ----------
     A skin rebuilds the whole look of the fortress: its cab, its rails and skirts, its wheels, its deck, its lights, a
     tall cosmetic structure and a light particle effect. It never touches a number the game plays with: the deck, the
     equipment, the hull and every stat come from the run's cards exactly as before. Everything a skin adds is built per
     outside edge and on the cab (never on a deck cell), so new platform sections match the skin by themselves and no
     decoration sits where equipment goes. A skin is unlocked with gears, Red Gems or a goal in the game, never with money.

     Adding a skin later is one entry in DH_SKINS: its looks (cos), its parts (cab, edge, deco, stacks), and how it is
     unlocked (how). Saved as d.skin (the one equipped) and d.skOwn (the ones owned). */
  const DHSK_RAR = {
    common: { n: 'Common', c: '#a3a9b2', c2: '#6c727b' }, uncommon: { n: 'Uncommon', c: '#55d468', c2: '#23863a' }, rare: { n: 'Rare', c: '#4a9cff', c2: '#1f56b8' },
    epic: { n: 'Epic', c: '#b066ff', c2: '#6326b0' }, legendary: { n: 'Legendary', c: '#ffc23a', c2: '#c27a10' }, mythical: { n: 'Mythical', c: '#ff4a3a', c2: '#ffc83a' },
  };
  const DHSK_RORD = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'];
  const DHSK = { open: false, prev: null, sel: null, pics: {}, q: [], a: .6, va: 0, drag: null, idle: 9, pop: 0, flt: 'all', rar: '', shoot: false, wg: {}, vis: null };

  /* ----- small builders shared by the skins (b: a geometry builder; positions in the fortress's own space) ----- */
  // a panel with a lit top lip and a shadowed bottom lip, so a box never reads as one flat slab
  function skP(b, x, y, z, w, h, d, c) { dB(b, x, y, z, w, h, d, c); dB(b, x, y + h / 2 + .02, z, w - .08, .05, d - .08, dhMix(c, '#ffffff', .22)); dB(b, x, y - h / 2 + .03, z, w + .04, .07, d + .04, dhMix(c, '#000000', .35)); }
  function skHalf(b, x, y, z, r, len, c, axis, sx, sy) { const g = new THREE.CylinderGeometry(r, r, len, 14, 1, false, 0, Math.PI); b.geo(g, axis === 'z' ? M4(x, y, z, Math.PI / 2, 0, -Math.PI / 2, sx || 1, 1, sy || 1) : M4(x, y, z, 0, 0, Math.PI / 2, 1, sx || 1, sy || 1), c); g.dispose(); }
  function skOct(b, x, y, z, r, c, ry) { const g = new THREE.CylinderGeometry(r, r, .06, 8); b.geo(g, M4(x, y, z, Math.PI / 2, ry || 0, Math.PI / 8), c); g.dispose(); }
  const skRiv = (b, x, y, z, n, dx, dz, c) => { for (let i = 0; i < n; i++) dS(b, x + dx * i, y, z + dz * i, .06, c || '#c8ccd2', 1, 1, 1, 5); };
  function skCrate(b, x, y, z, s, c) { c = c || '#8a6a3e'; dB(b, x, y + s / 2, z, s, s, s, c); const k = dhMix(c, '#000', .35); for (const o of [-1, 1]) { dB(b, x + o * s * .5, y + s / 2, z, .04, s * 1.02, s * .2, k); dB(b, x, y + s / 2, z + o * s * .5, s * .2, s * 1.02, .04, k); } dB(b, x, y + s + .01, z, s * .92, .02, .1, k); }
  function skBarrel(b, x, y, z, r, h, c, band) { dC(b, x, y + h / 2, z, r, h, c, 0, 0, 12); for (const t of [.18, .82]) dC(b, x, y + h * t, z, r + .02, .06, band || dhMix(c, '#000', .4), 0, 0, 12); dC(b, x, y + h + .01, z, r * .9, .03, dhMix(c, '#fff', .15), 0, 0, 12); }
  function skLantern(b, win, x, y, z, c) { dB(b, x, y + .22, z, .2, .06, .2, '#2a2620'); dC(b, x, y + .3, z, .02, .12, '#2a2620'); dS(win, x, y, z, .15, c, 1, 1.25, 1, 8); dB(b, x, y - .2, z, .18, .05, .18, '#2a2620'); }
  function skFlag(b, x, y, z, w, h, c, rag) { const n = rag ? 5 : 1; for (let i = 0; i < n; i++) { const hh = rag ? h * (.62 + ((i * 37) % 10) / 26) : h; dB(b, x + w * (i + .5) / n, y - hh / 2, z, w / n - .01, hh, .04, dhMix(c, '#000', i % 2 ? .08 : 0)); } }
  // walk along one outside edge: t along it (-CS/2..CS/2), out from its face, at height y
  const skAt = (S, t, out, y) => [S.mx + S.ux * t + S.nx * out, y, S.mz + S.uz * t + S.nz * out];
  // the plain rail along an edge (posts at its start, a bar along it), in any colour and thickness
  function skRail(b, S, c, r, h, round) {
    const L = DH_CS, [px, , pz] = skAt(S, -L / 2, -(S.th || .22) * .6, 0), [mx, , mz] = skAt(S, 0, -(S.th || .22) * .6, 0);
    if (round) { dC(b, px, S.y1 + h / 2, pz, r, h, c, 0, 0, 6); dC(b, mx, S.y1 + h, mz, r * .8, L, c, S.uz ? Math.PI / 2 : 0, S.ux ? Math.PI / 2 : 0, 6); }
    else { dB(b, px, S.y1 + h / 2, pz, r * 2, h, r * 2, c); dB(b, mx, S.y1 + h, mz, S.ux ? L : r * 1.6, r * 1.6, S.uz ? L : r * 1.6, c); }
    return [mx, S.y1 + h + .06, mz];
  }
  const skOn = S => !S.cab && !S.fr;   // edges that carry a rail (not the cab's, not the very front)
  const skEach = (C, f) => { let i = 0; for (const S of C.segs) f(S, i++); };

  /* ----- the ten skins ----- */
  const DH_SKINS = [
    { id: 'survivor', n: 'The Survivor', rar: 'common', d: 'The truck you rolled out with. Rusted plate, plain wheels, a few crates and a lot of miles.', how: {},
      cos: { paint: '#8a857a', rust: .55, mark: '', deck: 'plate', head: '#ffd890', flag: '#c8b088', lt: '', emb: '', wheel: '#8a8f96' }, room: '#ffd8a0',
      tire: '#1c1d21', hub: '#8a8f96', cap: '#c8ccd2', spokes: 5, tread: 8,
      cab(b, win, tall, C) {
        const { cy0, cH, paint } = C, body = dhMix(paint, '#ffffff', .06);
        skP(b, 0, cy0 + cH / 2, 2, 4, cH, 4, body); dB(b, 0, cy0 + cH + .1, 2, 4.3, .2, 4.3, '#3a3d44');
        dB(b, 0, cy0 + cH * .62, -.06, 3.4, cH * .3, .1, '#24303c'); dB(win, 0, cy0 + cH * .62, -.08, 3.2, cH * .24, .06, '#ffe8b0');
        for (const s of [-1, 1]) { dB(win, s * 2.02, cy0 + cH * .62, 1.5, .08, cH * .24, 1.3, '#ffd27a'); dB(b, s * 2.03, cy0 + cH * .25, 2.8, .06, cH * .3, .9, dhMix(paint, '#7a3a1a', .55)); skRiv(b, s * 2.05, cy0 + cH * .9, .4, 6, 0, .6); }
        dB(b, 0, cy0 + cH * .2, -.07, 3.8, .12, .06, '#5a5d62');
        skCrate(b, -1.1, cy0 + cH + .2, 2.6, .9); skCrate(b, -.1, cy0 + cH + .2, 3, .7, '#7a5a34'); dC(b, 1.1, cy0 + cH + .45, 1.6, .28, 1.5, '#6a6a4a', Math.PI / 2, 0, 8);
        dT(b, 1.1, cy0 + cH + .35, 3.1, .5, .2, '#1c1d21', Math.PI / 2, 0, 12);
      } },
    { id: 'scrap', n: 'Scrap King', rar: 'uncommon', d: 'Welded together from a junkyard: mismatched panels, old road signs, rusted pipes and chains, lit by orange work lights.', how: { g: 1200 },
      cos: { paint: '#7a6a58', rust: .9, mark: '', deck: 'grate', head: '#ffb040', flag: '#d86a20', lt: '', emb: '', wheel: '#8a5a3a' }, deckTint: '#d8c8b0', room: '#ffb060',
      tire: '#1c1d21', hub: '#7a4a2a', cap: '#c8642a', spokes: 0, tread: 10, tw: 1.1, bolts: 6,
      skirt: (pc, x, z) => ['#6a7a8a', '#8a5a3a', '#5a6a4a', '#9a8a6a', '#7a3a2a', '#5a5d62'][((x * 7 + z * 13) % 6 + 6) % 6],
      cab(b, win, tall, C) {
        const { cy0, cH } = C, P = ['#6a7a8a', '#8a5a3a', '#5a6a4a', '#9a8a6a', '#7a3a2a'];
        dB(b, 0, cy0 + cH / 2, 2, 3.9, cH, 3.9, '#4a4440');
        dR(b, -1, cy0 + cH * .3, -.05, 1.9, cH * .55, .14, P[0], 0, 0, .06); dR(b, 1, cy0 + cH * .35, -.04, 1.8, cH * .6, .14, P[1], 0, 0, -.05);
        dR(b, -2.02, cy0 + cH * .45, 1.2, .14, cH * .8, 2.2, P[2], .05, 0, 0); dR(b, 2.02, cy0 + cH * .5, 2.6, .14, cH * .7, 2.4, P[3], -.04, 0, 0); dR(b, -2.03, cy0 + cH * .3, 3.2, .14, cH * .5, 1.3, P[4], 0, 0, 0);
        dB(b, 0, cy0 + cH * .78, -.1, 3, cH * .2, .1, '#24303c'); dB(win, 0, cy0 + cH * .78, -.12, 2.8, cH * .14, .05, '#ffcf80');
        for (let i = 0; i < 4; i++) dB(b, -1.3 + i * .87, cy0 + cH * .78, -.16, .1, cH * .24, .08, '#3a3530');
        skOct(b, -1.25, cy0 + cH * .32, -.2, .62, '#c8302a'); skOct(b, -1.25, cy0 + cH * .32, -.23, .5, '#e8e4da'); skOct(b, -1.25, cy0 + cH * .32, -.25, .44, '#c8302a');
        dR(b, 2.12, cy0 + cH * .55, 1.1, .05, .9, .9, '#e8c020', Math.PI / 4); dR(b, 2.15, cy0 + cH * .55, 1.1, .05, .7, .7, '#1c1d21', Math.PI / 4); dR(b, 2.17, cy0 + cH * .55, 1.1, .05, .6, .6, '#e8c020', Math.PI / 4);
        for (const s of [-1, 1]) { dC(b, s * 2.2, cy0 + cH / 2, .4, .12, cH, '#7a4a2a', 0, 0, 8); dC(b, s * 2.2, cy0 + cH * .95, 3.6, .1, cH * .9, '#6a4030', 0, 0, 8); }
        dC(b, 0, cy0 + cH + .25, 3.75, .13, 4.2, '#7a4a2a', 0, Math.PI / 2, 8); dT(b, 2.2, cy0 + cH + .05, 3.75, .2, .13, '#7a4a2a', 0, Math.PI / 2, 8, Math.PI / 2);
        for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const t = i / 6, x = s * (1.95 - t * .1), y = cy0 + cH * .95 - Math.sin(t * Math.PI) * .7; dT(b, x - s * .02, y, .02 + t * 3.8, .1, .03, '#8a8f96', i % 2 ? 0 : Math.PI / 2, i % 2 ? Math.PI / 2 : 0, 6); }
        dT(b, -.8, cy0 + cH + .3, 2.6, .55, .22, '#1c1d21', Math.PI / 2, 0, 12); dT(b, -.8, cy0 + cH + .72, 2.6, .55, .22, '#1c1d21', Math.PI / 2, 0, 12);
        for (const s of [-1, 1]) { dC(b, s * 1.5, cy0 + cH + .35, .6, .16, .5, '#2a2626'); dS(win, s * 1.5, cy0 + cH + .7, .6, .2, '#ff8a20', 1, .9, 1, 8); C.F.lights.push([s * 1.5, cy0 + cH + .7, .6, 'beacon']); }
        for (let i = 0; i < 5; i++) dK(b, -1.8 + i * .9, cy0 + cH + .45, .1, .1, .5, '#8a8f96', 4);
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; const [mx, my, mz] = skRail(b, S, '#6a4030', .07, .85, true);
        if (S.k === 'side' && i % 2 === 0) for (let k = 0; k < 6; k++) { const t = -DH_CS / 2 + (k + .5) * DH_CS / 6, [x, , z] = skAt(S, t, -(S.th || .22) * .6, 0); dT(b, x, S.y1 + .6 - Math.sin((k + .5) / 6 * Math.PI) * .25, z, .07, .022, '#8a8f96', 0, k % 2 ? 0 : Math.PI / 2, 5); }
        if (S.k === 'side' && i % 3 === 1) { const [x, y, z] = skAt(S, 0, .06, S.y1 - .35); dB(b, x, y, z, S.ux ? 1.3 : .05, .5, S.uz ? 1.3 : .05, ['#2a5aa8', '#e8c020', '#2a7a3a'][i % 3]); dB(b, x + S.nx * .01, y, z + S.nz * .01, S.ux ? 1.1 : .05, .06, S.uz ? 1.1 : .05, '#e8e4da'); }
      },
      stacks(b, C) { const { cy0, cH } = C; for (const s of [-1, 1]) { const sx = s * 1.5, h = cH + 1.7; dC(b, sx, cy0 + h / 2, 3.7, .2, h, '#6a4a3a', 0, 0, 8); dR(b, sx + s * .15, cy0 + h + .1, 3.7, .3, .12, .3, '#3a2a22', 0, 0, s * .4); C.F.ex.push([sx + s * .2, cy0 + h + .25, 3.7]); } } },
    { id: 'tower', n: 'The Watchtower', rar: 'rare', d: 'A survivor outpost on wheels: a timber watchtower with a lookout cabin, lanterns, flags and supplies strapped everywhere.', how: { best: 10 },
      cos: { paint: '#7a5a3e', rust: .15, mark: '', deck: 'wood', head: '#ffd27a', flag: '#3a7a4a', lt: '#ffc060', emb: '', wheel: '#6a4a2a' }, deckTint: '#f0e0c8', room: '#ffc070',
      tire: '#22201c', hub: '#6a4a2a', cap: '#3a2a1a', spokes: 6, tread: 8, tall: 1,
      skirt: (pc, x, z) => ((x + z) & 1) ? '#6a4a30' : '#7a5a3a',
      cab(b, win, tall, C) {
        const { cy0, cH } = C, wd = '#7a5a3e', dk = '#4a3422';
        dB(b, 0, cy0 + cH / 2, 2, 4, cH, 4, wd); for (let y = .35; y < cH; y += .45) { dB(b, 0, cy0 + y, -.02, 4.02, .05, .04, dk); for (const s of [-1, 1]) dB(b, s * 2.01, cy0 + y, 2, .04, .05, 4.02, dk); }
        for (const [x, z] of [[-2, 0], [2, 0], [-2, 4], [2, 4]]) dB(b, x, cy0 + cH / 2, z, .25, cH + .1, .25, dk);
        dR(b, 0, cy0 + cH + .2, 2, 4.7, .12, 4.7, '#8a9098', .12); dB(b, 0, cy0 + cH * .6, -.05, 2.6, cH * .3, .1, '#2a2a28'); dB(win, 0, cy0 + cH * .6, -.07, 2.4, cH * .24, .05, '#ffcf70');
        for (const s of [-1, 1]) dB(b, s * .65, cy0 + cH * .6, -.1, .1, cH * .3, .08, dk);
        // the watchtower on the cab roof: four timber legs braced with steel, a lookout cabin, a ladder and lanterns
        const y0 = cy0 + cH + .25, H = 5.6, y1 = y0 + H, leg = [[-1.6, .45], [1.6, .45], [-1.6, 3.55], [1.6, 3.55]];
        for (const [x, z] of leg) dB(tall, x, y0 + H / 2, z, .26, H, .26, '#5a3e28');
        for (const lv of [.3, .66]) { const y = y0 + H * lv; for (const z of [.45, 3.55]) dB(tall, 0, y, z, 3.2, .14, .14, '#4a3422'); for (const x of [-1.6, 1.6]) dB(tall, x, y, 2, .14, .14, 3.1, '#4a3422'); }
        for (const z of [.45, 3.55]) for (const s of [-1, 1]) dR(tall, 0, y0 + H * .48, z, 3.6, .08, .08, '#8a8f96', 0, 0, s * .62);
        for (const x of [-1.6, 1.6]) for (const s of [-1, 1]) dR(tall, x, y0 + H * .48, 2, .08, .08, 3.6, '#8a8f96', s * .62, 0, 0);
        dB(tall, 0, y1, 2, 4, .22, 4, '#6a4a30'); for (const [x, z] of [[-1.9, .1], [1.9, .1], [-1.9, 3.9], [1.9, 3.9]]) dB(tall, x, y1 + 1.1, z, .18, 2, .18, '#4a3422');
        for (const s of [-1, 1]) { dB(tall, s * 1.9, y1 + .5, 2, .1, .8, 3.8, '#7a5a3e'); dB(tall, 0, y1 + .5, 2 + s * 1.9, 3.8, .8, .1, '#7a5a3e'); }
        dB(win, 0, y1 + 1.25, .08, 3.4, .5, .04, '#ffd080'); dB(win, 0, y1 + 1.25, 3.92, 3.4, .5, .04, '#ffd080'); for (const s of [-1, 1]) dB(win, s * 1.88, y1 + 1.25, 2, .04, .5, 3.4, '#ffd080');
        dK(tall, 0, y1 + 2.9, 2, 3.2, 1.5, '#4a3020', 4, Math.PI / 4); dC(tall, 0, y1 + 4.2, 2, .05, 1.6, '#3a3d44'); skFlag(tall, .05, y1 + 4.9, 2, 1.2, .7, '#3a7a4a');
        for (let i = 0; i < 9; i++) dB(tall, 0, y0 + .3 + i * (H / 9), 3.75, 1, .07, .07, '#5a3e28'); for (const s of [-1, 1]) dB(tall, s * .5, y0 + H / 2, 3.75, .09, H, .09, '#5a3e28');
        for (const [x, z] of [[-2.05, .1], [2.05, .1], [-2.05, 3.9], [2.05, 3.9]]) skLantern(tall, win, x, y1 - .45, z, '#ffc060');
        skCrate(b, -1.25, y0 - .05, 1.6, .7); dS(b, 1.1, y0 + .25, 2.6, .4, '#b8a070', 1.2, .7, 1, 7); dS(b, .6, y0 + .25, 1.2, .35, '#a89060', 1.1, .7, 1, 7);
        C.tallTop = y1 + 5;
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; const [mx, my, mz] = skRail(b, S, '#5a3e28', .09, .9);
        const [x2, , z2] = skAt(S, 0, -(S.th || .22) * .6, 0); dB(b, x2, S.y1 + .5, z2, S.ux ? DH_CS : .12, .1, S.uz ? DH_CS : .12, '#6a4a30');
        C.F.bulbs.push([mx, my, mz]);
        if (S.k === 'side' && i % 2 === 0) { const [x, y, z] = skAt(S, .4, .12, S.y1 - .3); dS(b, x, y, z, .28, '#a89060', 1, 1.2, 1, 7); dB(b, x, y + .3, z, .06, .2, .06, '#4a3422'); }
        if (S.k === 'side' && i % 4 === 1) { const [x, y, z] = skAt(S, -DH_CS / 2, -(S.th || .22) * .6, S.y1 + 1.2); dC(b, x, y, z, .04, .9, '#4a3422'); dB(b, x + (S.uz ? 0 : .35), y + .25, z + (S.uz ? .35 : 0), S.uz ? .04 : .7, .45, S.uz ? .7 : .04, ['#3a7a4a', '#c8302a', '#e8c020'][i % 3]); }
      },
      stacks(b, C) { const { cy0, cH } = C; dC(b, .8, cy0 + cH + 1.2, 2.4, .14, 2.2, '#3a3530', 0, 0, 8); dK(b, .8, cy0 + cH + 2.45, 2.4, .26, .3, '#2a2620', 6); C.F.ex.push([.8, cy0 + cH + 2.5, 2.4]); } },
    { id: 'ghost', n: 'Ghost Convoy', rar: 'rare', d: 'Matte charcoal armour, pale blue running lights and torn grey banners. It rolls in with the mist.', how: { runs: 25 },
      cos: { paint: '#2e3034', rust: .04, mark: '', deck: 'plate', head: '#bfe0ff', flag: '#8a8e94', lt: '', emb: '', wheel: '#3a3e46' }, deckTint: '#7a7e88', room: '#9ac8ff',
      tire: '#141518', hub: '#33363c', cap: '#6a8aa8', spokes: 4, tread: 8, fx: { k: 'mist', c: '#9ab0c8', n: 34 },
      skirt: pc => dhMix('#2a2c30', pc, .2),
      cab(b, win, tall, C) {
        const { cy0, cH } = C, ch = '#2e3034', dk = '#1c1d21', pl = '#9ad0ff';
        skP(b, 0, cy0 + cH * .42, 2.2, 4.1, cH * .84, 3.6, ch); dR(b, 0, cy0 + cH * .55, .25, 4.1, cH * .9, .5, '#35383d', -.42); dR(b, 0, cy0 + cH * .96, 2.6, 3.9, .18, 2.8, '#26282c', .1);
        for (const s of [-1, 1]) { dR(b, s * 2.15, cy0 + cH * .5, 2.2, .12, cH * .9, 3.4, '#26282c', 0, 0, s * .12); dB(win, s * 2.22, cy0 + cH * .62, 1.6, .04, .08, 2, pl); }
        dB(b, 0, cy0 + cH * .74, -.02, 3.2, .3, .1, '#0e0f12'); dB(win, 0, cy0 + cH * .74, -.05, 3, .1, .05, pl);
        for (const s of [-1, 1]) dS(win, s * .55, cy0 + cH * .4, -.12, .2, '#7fb8e8', 1.2, .8, .3, 8);
        for (let i = 0; i < 5; i++) dB(b, -.5 + i * .25, cy0 + cH * .22, -.1, .14, .2, .06, '#b8c0c8');
        for (const s of [-1, 1]) { dC(b, s * 1.8, cy0 + cH + 1.6, 3.6, .05, 3.2, dk); dB(b, s * 1.8 + s * .35, cy0 + cH + 3.1, 3.6, .7, .05, .05, dk); skFlag(b, s * 1.8 + (s < 0 ? -.75 : .05), cy0 + cH + 3.05, 3.6, .7, 1.6, '#7a7e84', true); dS(win, s * 1.8, cy0 + cH + 3.25, 3.6, .1, pl); }
        for (const [x, z] of [[-1.9, .6], [1.9, .6]]) { dC(b, x, cy0 + cH + .2, z, .14, .4, dk); dS(win, x, cy0 + cH + .5, z, .13, '#a8d8ff'); }
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; skRail(b, S, '#1c1d21', .06, .8);
        if (S.k === 'side') { const [x, y, z] = skAt(S, 0, .03, S.y1 - .3); dB(win, x, y, z, S.ux ? DH_CS * .8 : .03, .05, S.uz ? DH_CS * .8 : .03, '#6f9fc8'); }
        if (S.k === 'side' && i % 3 === 0) { const [x, , z] = skAt(S, -DH_CS / 2, -(S.th || .22) * .6, 0); skFlag(b, x + (S.uz ? 0 : -.3), S.y1 + .8, z + (S.uz ? -.3 : 0), .6, 1.1, '#6a6e74', true); }
      },
      stacks(b, C) { const { cy0, cH } = C; for (const s of [-1, 1]) { const h = cH + 1.2; dC(b, s * 1.4, cy0 + h / 2, 3.75, .18, h, '#1c1d21', 0, 0, 6); C.F.ex.push([s * 1.4, cy0 + h + .15, 3.75]); } } },
    { id: 'nomad', n: 'Desert Nomad', rar: 'rare', d: 'Built for the long dry road: sand-blasted panels, a canvas roof, water cans, a loaded roof rack and big off-road tyres.', how: { g: 5000 },
      cos: { paint: '#c8a878', rust: .22, mark: '', deck: 'conc', head: '#fff0c0', flag: '#c84a2a', lt: '', emb: '', wheel: '#c8a878' }, deckTint: '#f4dcb4', room: '#ffd498',
      tire: '#2a2622', hub: '#b89868', cap: '#6a5a44', spokes: 5, tread: 14, tw: 1.2, fx: { k: 'dust', c: '#d8bc8a', n: 26 },
      skirt: (pc, x, z) => dhMix(pc, ((x + z) & 1) ? '#a88a5a' : '#d8bc8a', .35),
      cab(b, win, tall, C) {
        const { cy0, cH } = C, sand = '#c8a878', cv = '#d8c49a';
        skP(b, 0, cy0 + cH * .45, 2, 4, cH * .9, 4, sand); dB(b, 0, cy0 + cH * .62, -.05, 3.4, cH * .3, .1, '#2a3038'); dB(win, 0, cy0 + cH * .62, -.07, 3.2, cH * .22, .05, '#ffe6b0');
        dR(b, 0, cy0 + cH * .8, -.35, 3.8, .08, .7, '#8a7050', .25);
        skHalf(b, 0, cy0 + cH * .9, 2.6, 1.95, 2.8, cv, 'z', 1, .55); for (const z of [1.4, 2.6, 3.8]) dT(b, 0, cy0 + cH * .9, z, 1.95, .05, '#6a5030', 0, 0, 12, Math.PI);
        dB(b, 0, cy0 + cH * .9 + .02, .65, 3.8, .1, 1.3, '#4a4440'); for (const s of [-1, 1]) dB(b, s * 1.85, cy0 + cH * .9 + .2, .65, .06, .3, 1.3, '#4a4440');
        dC(b, -.9, cy0 + cH * .9 + .35, .65, .25, 1.4, '#3a6a7a', 0, Math.PI / 2, 10); dC(b, .4, cy0 + cH * .9 + .3, .65, .2, 1.1, '#8a3a2a', 0, Math.PI / 2, 10); skCrate(b, 1.3, cy0 + cH * .9 + .05, .65, .55, '#8a7a5a');
        for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const z = 1.4 + k * 1.3; dB(b, s * 2.15, cy0 + cH * .35, z, .3, .9, .55, k ? '#3a6a9a' : '#4a7a3a'); dB(b, s * 2.15, cy0 + cH * .35 + .5, z - .12, .12, .14, .12, '#2a2a2a'); dB(b, s * 2.32, cy0 + cH * .35, z, .03, .9, .08, '#6a5a44'); }
        dC(b, 1.7, cy0 + cH * .9 + 2, 3.4, .03, 4, '#2a2a2e', 0, 0, 4); dS(win, 1.7, cy0 + cH * .9 + 4, 3.4, .07, '#ff4a3a'); dB(b, 1.95, cy0 + cH * .9 + 3.5, 3.4, .45, .28, .02, '#c84a2a');
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; skRail(b, S, '#a8885a', .06, .75, true);
        if (S.k === 'side') { const [x, y, z] = skAt(S, 0, .06, S.y1 - .25); dR(b, x, y, z, S.ux ? DH_CS * .9 : .04, .55, S.uz ? DH_CS * .9 : .04, i % 2 ? '#c8b088' : '#b89a6a', S.uz ? 0 : S.nz * .12, 0, S.ux ? 0 : -S.nx * .12); }
        if (S.k === 'side' && i % 3 === 2) { const [x, y, z] = skAt(S, .5, .15, S.y1 - .2); dC(b, x, y, z, .22, .6, '#3a6a9a', 0, 0, 10); dC(b, x, y + .35, z, .08, .1, '#1c1d21', 0, 0, 6); }
      },
      stacks(b, C) { const { cy0, cH } = C; const h = cH + 1.8; dC(b, 2.2, cy0 + h / 2, 1.8, .16, h, '#3a3530', 0, 0, 8); dC(b, 2.2, cy0 + h + .05, 1.8, .3, .2, '#2a2626', 0, 0, 8); C.F.ex.push([2.2, cy0 + h + .25, 1.8]); } },
    { id: 'bus', n: 'The School Bus', rar: 'epic', d: 'Last day of school, forever. A faded yellow bus turned into a rolling survivor camp, boarded up and loaded to the roof.', how: { gems: 15 },
      cos: { paint: '#e8b020', rust: .3, mark: '', deck: 'plate', head: '#fff2c0', flag: '#2a2a2e', lt: '', emb: '', wheel: '#2a2a2e' }, deckTint: '#fff0c0', room: '#ffe090',
      tire: '#1c1d21', hub: '#2a2a2e', cap: '#d8dce2', spokes: 0, tread: 10, tw: 1.05, bolts: 8,
      skirt: () => '#d8a01a',
      cab(b, win, tall, C) {
        const { cy0, cH, F } = C, ye = '#e8b020', bk = '#1c1d21', h = cH + .5;
        skP(b, 0, cy0 + h / 2, 2, 4.3, h, 4, ye); skHalf(b, 0, cy0 + h, 2, 2.15, 4, '#e0a818', 'z', 1, .28);
        for (const s of [-1, 1]) { for (const y of [.18, .5]) dB(b, s * 2.16, cy0 + h * y, 2, .04, .12, 4, bk);
          for (let k = 0; k < 3; k++) { const z = .7 + k * 1.3, bro = (k + (s > 0 ? 1 : 0)) % 3 === 1; dB(b, s * 2.16, cy0 + h * .76, z, .05, h * .28, 1.05, bro ? '#3a4048' : '#24303c'); if (!bro) dB(win, s * 2.17, cy0 + h * .76, z, .03, h * .22, .95, '#ffe0a0');
            else { dR(b, s * 2.19, cy0 + h * .76, z, .04, .08, 1.2, '#7a5a3a', .5); dR(b, s * 2.19, cy0 + h * .76, z, .04, .08, 1.2, '#6a4a30', -.45); } } }
        for (const s of [-1, 1]) { dB(b, s * .95, cy0 + h * .66, -.05, 1.6, h * .34, .1, '#24303c'); dB(win, s * .95, cy0 + h * .66, -.07, 1.45, h * .28, .05, '#fff0c0'); }
        dB(b, 0, cy0 + h * .66, -.08, .14, h * .36, .08, bk); dB(b, 0, cy0 + h * .93, -.06, 3.6, h * .12, .08, bk);
        const lt = dhSkTex('bus'); if (lt) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .5), basic(0xffffff, { map: lt, transparent: true })); m.position.set(0, cy0 + h * .93, -.12); m.rotation.y = Math.PI; F.g.add(m);
          for (const s of [-1, 1]) { const m2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .5), basic(0xffffff, { map: lt, transparent: true })); m2.position.set(s * 2.2, cy0 + h * .36, 2); m2.rotation.y = s * Math.PI / 2; F.g.add(m2); } }
        for (const [x, z, c] of [[-1.85, -.06, '#ff4a2a'], [1.85, -.06, '#ff4a2a'], [-1.4, -.06, '#ffa020'], [1.4, -.06, '#ffa020']]) { dC(b, x, cy0 + h * .93, z, .12, .1, bk, Math.PI / 2, 0, 8); dS(win, x, cy0 + h * .93, z - .05, .1, c, 1, 1, .5); }
        skOct(b, -2.35, cy0 + h * .55, .6, .4, '#c8302a', Math.PI / 2); dB(b, -2.25, cy0 + h * .55, .95, .05, .06, .5, '#8a8f96');
        if (C.frontFree) { dB(b, 0, cy0 + .55, -.85, 3.2, 1.1, 1.7, ye); dR(b, 0, cy0 + 1.12, -.85, 3.1, .1, 1.7, '#d8a018', .06); dB(b, 0, cy0 + .5, -1.72, 2.2, .7, .06, '#2a2a2e'); for (let k = 0; k < 4; k++) dB(b, 0, cy0 + .25 + k * .17, -1.76, 2, .04, .04, '#c8ccd2');
          dB(b, 0, cy0 + .02, -1.78, 3.4, .25, .2, bk); C.hdz = -1.5; }
        const ry = cy0 + h + .55; for (const s of [-1, 1]) dB(b, s * 1.9, ry + .1, 2, .08, .2, 3.6, '#3a3d44'); dB(b, 0, ry - .05, 2, 3.8, .06, 3.6, '#4a4440');
        skCrate(b, -1.2, ry, 1, .7); dB(b, .6, ry + .15, 1.3, 1.6, .3, 1.2, '#c8c0b0'); dB(b, .6, ry + .32, 1.3, 1.5, .04, 1.1, '#a89a88'); for (let k = 0; k < 3; k++) dR(b, 0, ry + .08 + k * .02, 2.9 + k * .25, 3.4, .06, .22, '#8a6a42', 0, k * .05, 0);
        dC(b, -1.2, ry + .25, 2.8, .25, 1, '#3a6a3a', 0, Math.PI / 2, 10);
      },
      edge(b, win, S, i, C) {
        if (S.k !== 'front') { const [x, y, z] = skAt(S, 0, .02, S.y1 - .3); dB(b, x, y, z, S.ux ? DH_CS : .03, .1, S.uz ? DH_CS : .03, '#1c1d21'); }
        if (!skOn(S)) return; skRail(b, S, '#d8a01a', .07, .85);
        for (const y of [.35, .62]) { const [x, , z] = skAt(S, (i % 2 ? .1 : -.1), -(S.th || .22) * .55, 0); dR(b, x, S.y1 + y, z, S.ux ? DH_CS * .92 : .06, .2, S.uz ? DH_CS * .92 : .06, y > .5 ? '#8a6a42' : '#7a5a38', 0, 0, (i % 3 - 1) * .03); }
      },
      stacks(b, C) { const { cy0 } = C; dC(b, 1.9, cy0 + 1.8, 3.9, .12, 1.6, '#1c1d21', 0, 0, 8); C.F.ex.push([1.9, cy0 + 2.7, 3.9]); } },
    { id: 'frost', n: 'Frostbite', rar: 'epic', d: 'A polar expedition truck: white and ice-blue plating, frosted glass, snow on every ledge and icicles hanging off the rails.', how: { mi: 150 },
      cos: { paint: '#e4ecf4', rust: 0, mark: '', deck: 'snow', head: '#cfe8ff', flag: '#4a8acc', lt: '', emb: '', wheel: '#a8c8e0' }, deckTint: '#ffffff', room: '#b8e0ff',
      tire: '#22262c', hub: '#a8c8e0', cap: '#e8f4ff', spokes: 6, tread: 10, tw: 1.1, chains: 1, fx: { k: 'snow', c: '#ffffff', n: 40 },
      skirt: (pc, x, z) => ((x + z) & 1) ? '#c8dcec' : '#9ac0dc',
      cab(b, win, tall, C) {
        const { cy0, cH } = C, wh = '#eef3f8', ic = '#8ab8dc', sn = '#ffffff';
        skP(b, 0, cy0 + cH / 2, 2, 4, cH, 4, wh); dB(b, 0, cy0 + cH * .18, 2, 4.06, cH * .3, 4.06, ic); dB(b, 0, cy0 + cH * .34, 2, 4.08, .06, 4.08, '#5a8ab8');
        dB(b, 0, cy0 + cH * .64, -.05, 3.4, cH * .3, .1, '#4a6a8a'); dB(win, 0, cy0 + cH * .64, -.07, 3.2, cH * .24, .05, '#cfeeff'); for (const s of [-1, 1]) dB(win, s * 2.02, cy0 + cH * .64, 1.6, .05, cH * .22, 1.4, '#bfe6ff');
        dS(b, 0, cy0 + cH + .08, 2, 2.2, sn, 1, .16, 1, 12); dB(b, 0, cy0 + cH + .05, 2, 4.2, .2, 4.2, sn);
        for (let i = 0; i < 9; i++) { const x = -1.9 + i * .475, L = .25 + ((i * 7) % 5) * .09; dK(b, x, cy0 + cH - L / 2, -.06, .07, L, '#d8f0ff', 5, 0); const g = new THREE.ConeGeometry(.07, L, 5); b.geo(g, M4(x, cy0 + cH - L / 2, -.06, Math.PI, 0, 0), '#d8f0ff'); g.dispose(); }
        for (const s of [-1, 1]) { dB(b, s * .5, cy0 + cH + .45, 2.2, .14, .06, 3.6, '#c8302a'); dB(b, s * .5, cy0 + cH + .45, .45, .14, .2, .1, '#c8302a'); }
        skCrate(b, -1.3, cy0 + cH + .2, 3, .75, '#4a6a8a'); dB(b, -1.3, cy0 + cH + .98, 3, .8, .1, .8, sn); dC(b, 1.3, cy0 + cH + .45, 3, .3, 1, '#e8a020', Math.PI / 2, 0, 10);
        dB(b, 0, cy0 + cH + .3, .5, 2.6, .18, .3, '#2a3038'); for (let i = 0; i < 4; i++) dS(win, -.9 + i * .6, cy0 + cH + .3, .34, .11, '#9ad8ff', 1, 1, .5);
      },
      edge(b, win, S, i, C) {
        if (S.k === 'side' || S.k === 'rear') for (let k = 0; k < 3; k++) { const t = -DH_CS / 2 + (k + .5) * DH_CS / 3 + (i % 2 ? .15 : -.1), L = .22 + ((i + k * 3) % 4) * .08, [x, y, z] = skAt(S, t, .02, S.yb - L / 2); const g = new THREE.ConeGeometry(.07, L, 5); b.geo(g, M4(x, y, z, Math.PI, 0, 0), '#d8f0ff'); g.dispose(); }
        if (!skOn(S)) return; const [mx, my, mz] = skRail(b, S, '#dfe8f0', .07, .8);
        dB(b, mx, my + .02, mz, S.ux ? DH_CS : .22, .12, S.uz ? DH_CS : .22, '#ffffff');
        const [x, y, z] = skAt(S, 0, -.02, S.y1 + .06); dB(b, x, y, z, S.ux ? DH_CS : .3, .1, S.uz ? DH_CS : .3, '#f4f8fc');
      },
      stacks(b, C) { const { cy0, cH } = C; for (const s of [-1, 1]) { const h = cH + 1.4; dC(b, s * 1.5, cy0 + h / 2, 3.75, .18, h, '#c8d4e0', 0, 0, 8); dS(b, s * 1.5, cy0 + h + .05, 3.75, .26, '#ffffff', 1, .5, 1, 8); C.F.ex.push([s * 1.5, cy0 + h + .25, 3.75]); } } },
    { id: 'toxic', n: 'Toxic Wasteland', rar: 'epic', d: 'Salvaged from a made-up chemical plant: green and yellow hazard plating, sealed drums, a tank full of glowing nonsense and leaky pipes.', how: { kills: 10000 },
      cos: { paint: '#3a5a32', rust: .35, mark: 'haz', deck: 'grate', head: '#d8ff80', flag: '#e8c020', lt: '', emb: '', wheel: '#5a6a4a' }, deckTint: '#b0d098', room: '#a8ff7a',
      tire: '#1c1d21', hub: '#4a5a3a', cap: '#e8c020', spokes: 0, tread: 10, tw: 1.1, bolts: 8, fx: { k: 'rise', c: '#8aff5a', n: 30 },
      cab(b, win, tall, C) {
        const { cy0, cH, F } = C, gr = '#3a5a32', ye = '#e8c020', bk = '#1c1d21', gl = '#8aff5a';
        skP(b, 0, cy0 + cH / 2, 2, 4, cH, 4, gr); for (let i = 0; i < 10; i++) { const x = -1.8 + i * .4; dR(b, x, cy0 + cH * .15, -.05, .2, cH * .22, .06, i % 2 ? bk : ye, 0, 0, .5); }
        for (const s of [-1, 1]) for (let i = 0; i < 10; i++) dR(b, s * 2.03, cy0 + cH * .15, .2 + i * .4, .06, cH * .22, .2, i % 2 ? bk : ye, .5, 0, 0);
        dB(b, 0, cy0 + cH * .66, -.05, 3.2, cH * .26, .1, '#1a2a1a'); dB(win, 0, cy0 + cH * .66, -.07, 3, cH * .2, .05, '#b8ff90');
        dC(b, 0, cy0 + cH * .38, -.1, .5, .06, ye, Math.PI / 2, 0, 16); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + Math.PI / 2; dC(b, Math.cos(a) * .22, cy0 + cH * .38 + Math.sin(a) * .22, -.14, .11, .04, bk, Math.PI / 2, 0, 10); } dC(b, 0, cy0 + cH * .38, -.15, .06, .04, bk, Math.PI / 2, 0, 8);
        const ry = cy0 + cH; dC(b, -.3, ry + .75, 2.6, .7, 2.6, '#5a7a4a', 0, Math.PI / 2, 14); for (const x of [-1.4, .8]) dC(b, x, ry + .75, 2.6, .74, .1, bk, 0, Math.PI / 2, 14);
        dB(b, -.3, ry + .2, 2.6, 2.4, .3, 1, bk); dC(b, -.3, ry + 1.5, 2.6, .12, .25, bk); dT(b, -.3, ry + 1.66, 2.6, .22, .04, '#c8302a', Math.PI / 2, 0, 10);
        dB(win, -.3, ry + .75, 1.88, 1.2, .2, .03, gl); skBarrel(b, 1.45, ry, 1, .32, .9, '#e8c020', bk); skBarrel(b, 1.45, ry, 1.75, .32, .9, '#5a7a3a', '#e8c020'); skBarrel(b, -1.5, ry, .7, .3, .8, '#4a6a3a', '#e8c020');
        dC(b, 2.15, cy0 + cH * .7, 2.6, .12, cH * .6, '#6a7a6a', 0, 0, 8); dT(b, 1.95, ry + .4, 2.6, .2, .12, '#6a7a6a', 0, Math.PI / 2, 8, Math.PI / 2); dC(b, 1.5, ry + .6, 2.6, .12, .9, '#6a7a6a', 0, Math.PI / 2, 8);
        for (const s of [-1, 1]) { dC(b, s * 1.7, ry + .2, .4, .14, .4, bk); dS(win, s * 1.7, ry + .5, .4, .17, gl); F.lights.push([s * 1.7, ry + .5, .4, 'beacon']); }
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; skRail(b, S, '#2a3a26', .06, .8);
        if (S.k === 'side') { const [x, y, z] = skAt(S, 0, .03, S.y1 - .6); dB(win, x, y, z, S.ux ? DH_CS * .7 : .03, .05, S.uz ? DH_CS * .7 : .03, '#6ae84a'); }
        if (S.k === 'side' && i % 3 === 1) { const [x, y, z] = skAt(S, 0, .2, S.yb + .1); skBarrel(b, x, y, z, .2, .5, '#5a7a3a', '#e8c020'); }
      },
      stacks(b, C) { const { cy0, cH } = C; for (const s of [-1, 1]) { const h = cH + 1.6; dC(b, s * 1.6, cy0 + h / 2, 3.75, .2, h, '#4a5a3a', 0, 0, 8); for (const t of [.55, .8]) dC(b, s * 1.6, cy0 + h * t, 3.75, .22, .12, '#e8c020', 0, 0, 8); C.F.ex.push([s * 1.6, cy0 + h + .2, 3.75]); } } },
    { id: 'iron', n: 'The Iron Fortress', rar: 'legendary', d: 'A rolling citadel: tall steel walls, a central observation tower with searchlights, heavy plate everywhere and banners on the walls.', how: { bosses: 5, g: 30000 },
      cos: { paint: '#5a5e66', rust: .12, mark: '', deck: 'plate', head: '#fff2d0', flag: '#c8302a', lt: '', emb: '', wheel: '#3a3d44' }, deckTint: '#c0c4cc', room: '#ffa060',
      tire: '#18191c', hub: '#3a3d44', cap: '#ff8a2a', spokes: 0, tread: 12, tw: 1.25, bolts: 10, tall: 1,
      skirt: (pc, x, z) => ((x + z) & 1) ? '#4a4e56' : '#565a62',
      cab(b, win, tall, C) {
        const { cy0, cH, F } = C, gm = '#5a5e66', dk = '#33363c', or = '#ff8a2a';
        skP(b, 0, cy0 + cH / 2, 2, 4.3, cH, 4.1, gm); dR(b, 0, cy0 + cH * .4, -.1, 4.3, cH * .8, .4, '#4a4e56', -.25);
        for (const s of [-1, 1]) { dB(b, s * 2.25, cy0 + cH / 2 + .4, 2, .3, cH + .8, 4.2, dk); for (let k = 0; k < 3; k++) dB(b, s * 2.25, cy0 + cH + 1, .6 + k * 1.4, .32, .4, .6, dk); skRiv(b, s * 2.42, cy0 + cH * .3, .4, 7, 0, .55); }
        dB(b, 0, cy0 + cH * .7, -.06, 3.2, .26, .1, '#0e0f12'); dB(win, 0, cy0 + cH * .7, -.08, 3, .1, .05, or);
        skRiv(b, -1.9, cy0 + cH * .2, -.32, 8, .54, 0);
        // the observation tower
        const y0 = cy0 + cH, H = 4.2; dC(tall, 0, y0 + H / 2, 2.2, 1.05, H, '#4e525a', 0, 0, 12); for (const t of [.25, .6]) dC(tall, 0, y0 + H * t, 2.2, 1.1, .14, dk, 0, 0, 12);
        dC(tall, 0, y0 + H, 2.2, 1.9, .2, dk, 0, 0, 14); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; dB(tall, Math.cos(a) * 1.8, y0 + H + .4, 2.2 + Math.sin(a) * 1.8, .08, .6, .08, '#6a6e76'); } dT(tall, 0, y0 + H + .7, 2.2, 1.8, .05, '#6a6e76', Math.PI / 2, 0, 18);
        dC(tall, 0, y0 + H + .9, 2.2, .85, 1.4, '#52565e', 0, 0, 12); dC(win, 0, y0 + H + 1, 2.2, .87, .3, '#ffb060', 0, 0, 12); dK(tall, 0, y0 + H + 2, 2.2, 1.05, .8, dk, 12); dC(tall, 0, y0 + H + 2.8, 2.2, .03, 1.2, '#2a2a2e'); dS(win, 0, y0 + H + 3.4, 2.2, .08, '#ff3a2a');
        for (const s of [-1, 1]) { dC(tall, s * 1.35, y0 + H + .35, 1.4, .26, .5, '#2a2c30', Math.PI / 2.3, 0, 10); dS(win, s * 1.35, y0 + H + .45, 1.18, .22, '#fff6d0', 1, 1, .4); F.lights.push([s * 1.35, y0 + H + .45, 1.1]); }
        C.tallTop = y0 + H + 3.5;
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; const [x, , z] = skAt(S, 0, -(S.th || .22) * .5, 0);
        if (S.k === 'rear') { skRail(b, S, '#6a6e76', .06, .9, true); return; }
        dB(b, x, S.y1 + .5, z, S.ux ? DH_CS : .22, 1, S.uz ? DH_CS : .22, '#5a5e66'); dB(b, x, S.y1 + 1.03, z, S.ux ? DH_CS : .3, .08, S.uz ? DH_CS : .3, '#3a3d44');
        skRiv(b, x - S.ux * .7 + S.nx * .12, S.y1 + .8, z - S.uz * .7 + S.nz * .12, 3, S.ux * .7, S.uz * .7);
        if (i % 2 === 0) { const [lx, ly, lz] = skAt(S, .6, -(S.th || .22) * .5 + .13, S.y1 + .75); dB(win, lx, ly, lz, S.ux ? .25 : .03, .1, S.uz ? .25 : .03, i % 4 ? '#ff8a2a' : '#ff3a2a'); }
        if (i % 3 === 1) { const [bx, by, bz] = skAt(S, -.3, -(S.th || .22) * .5 + .14, S.y1 + .3); dB(b, bx, by, bz, S.ux ? .8 : .03, 1.3, S.uz ? .8 : .03, '#a8222a'); dB(b, bx, by + .62, bz, S.ux ? .9 : .05, .08, S.uz ? .9 : .05, '#c8a030'); dB(b, bx, by, bz, S.ux ? .3 : .04, .3, S.uz ? .3 : .04, '#e8c050'); }
      },
      stacks(b, C) { const { cy0, cH } = C; for (const s of [-1, 1]) for (const z of [3.2, 3.85]) { const h = cH + 1.1; dC(b, s * 1.7, cy0 + h / 2, z, .17, h, '#2a2c30', 0, 0, 8); dC(b, s * 1.7, cy0 + h, z, .21, .12, '#a8222a', 0, 0, 8); C.F.ex.push([s * 1.7, cy0 + h + .15, z]); } } },
    { id: 'kingdom', n: 'The Last Kingdom', rar: 'mythical', d: 'A castle on wheels, the last crown on the dead highway: a stone keep, a great tower, red banners, gold trim and a crown that never stops shining.', how: { best: 100, gems: 40 },
      cos: { paint: '#4a4650', rust: 0, mark: '', deck: 'stone', head: '#ffe0a0', flag: '#a01a24', lt: '#ffc850', emb: '', wheel: '#d8a830' }, deckTint: '#e0d8d0', room: '#ffcf70',
      tire: '#1c1a1e', hub: '#d8a830', cap: '#a01a24', spokes: 8, tread: 10, tw: 1.15, tall: 1, fx: { k: 'gold', c: '#ffd060', n: 30 },
      skirt: (pc, x, z) => ((x * 3 + z) % 3 === 0) ? '#3e3a44' : '#4a4650',
      cab(b, win, tall, C) {
        const { cy0, cH, F } = C, st = '#5a5660', dk = '#3a3640', gd = '#d8a830', rd = '#a01a24';
        skP(b, 0, cy0 + cH / 2, 2, 4.2, cH, 4.2, st); for (let y = .55; y < cH - .1; y += .55) for (const s of [-1, 1]) { dB(b, s * 2.11, cy0 + y, 2, .03, .04, 4.2, dk); dB(b, 0, cy0 + y, -.11, 4.2, .04, .03, dk); }
        dB(b, 0, cy0 + cH - .05, 2, 4.36, .14, 4.36, gd); for (let k = 0; k < 6; k++) { const t = -1.85 + k * .74; for (const [x, z] of [[t, -.05], [t, 4.05], [-2.05, t + 2], [2.05, t + 2]]) dB(b, x, cy0 + cH + .3, z, .36, .5, .36, st); }
        dB(b, 0, cy0 + cH * .32, -.12, 1.5, cH * .64, .08, '#1a1418'); skHalf(b, 0, cy0 + cH * .64, -.12, .75, .1, '#1a1418', 'z', 1, 1); for (let k = 0; k < 4; k++) dB(b, -.54 + k * .36, cy0 + cH * .42, -.17, .05, cH * .8, .04, gd); for (let k = 0; k < 3; k++) dB(b, 0, cy0 + cH * (.2 + k * .2), -.17, 1.4, .05, .04, gd);
        for (const s of [-1, 1]) { dC(b, s * 1.1, cy0 + cH * .45, -.3, .04, cH * .5, '#2a2620'); skLantern(b, win, s * 1.1, cy0 + cH * .75, -.3, '#ffc850'); }
        const cy = cy0 + cH + .9; dT(b, 0, cy, -.14, .38, .06, gd, 0, 0, 16); for (let k = 0; k < 5; k++) { const x = -.32 + k * .16; dK(b, x, cy + .2 + (k === 2 ? .08 : 0), -.14, .06, .3 + (k === 2 ? .16 : 0), gd, 5); dS(b, x, cy + .38 + (k === 2 ? .16 : 0), -.14, .04, '#ff3a4a', 1, 1, 1, 5); } dB(b, 0, cy - .05, -.14, .72, .14, .06, gd); dS(win, 0, cy - .05, -.18, .06, '#ff5a6a');
        for (const s of [-1, 1]) { dB(b, s * 2.16, cy0 + cH * .5, 1.4, .04, cH * .75, .9, rd); dB(b, s * 2.18, cy0 + cH * .86, 1.4, .05, .08, 1, gd); dB(b, s * 2.18, cy0 + cH * .5, 1.4, .05, .4, .4, gd); dB(b, s * 2.16, cy0 + cH * .5, 2.9, .04, cH * .75, .9, rd); dB(b, s * 2.18, cy0 + cH * .86, 2.9, .05, .08, 1, gd); }
        // the great tower and two small ones
        const y0 = cy0 + cH + .05, H = 4.6; dC(tall, 0, y0 + H / 2, 2.4, 1.1, H, st, 0, 0, 14); for (const t of [.3, .7]) dC(tall, 0, y0 + H * t, 2.4, 1.14, .1, gd, 0, 0, 14);
        for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4; dB(win, Math.cos(a) * 1.11, y0 + H * .5, 2.4 + Math.sin(a) * 1.11, .12, .5, .12, '#ffc860'); }
        dC(tall, 0, y0 + H + .12, 2.4, 1.35, .24, dk, 0, 0, 14); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; dB(tall, Math.cos(a) * 1.25, y0 + H + .45, 2.4 + Math.sin(a) * 1.25, .32, .45, .32, st); }
        dC(tall, 0, y0 + H + .34, 2.4, 1.36, .06, gd, 0, 0, 14); dK(tall, 0, y0 + H + 1.6, 2.4, 1.2, 2.2, '#8a1a24', 14); dS(tall, 0, y0 + H + 2.8, 2.4, .14, gd); dK(tall, 0, y0 + H + 3.05, 2.4, .06, .4, gd, 6);
        dC(tall, 0, y0 + H + 3.4, 2.4, .02, .8, '#2a2620'); dB(tall, .32, y0 + H + 3.6, 2.4, .6, .3, .03, rd);
        for (const s of [-1, 1]) { const x = s * 1.75, z = .35, h = 2.2; dC(tall, x, y0 + h / 2, z, .5, h, st, 0, 0, 10); dC(tall, x, y0 + h, z, .58, .1, gd, 0, 0, 10); dK(tall, x, y0 + h + .6, z, .58, 1.1, '#8a1a24', 10); dS(tall, x, y0 + h + 1.2, z, .08, gd); dB(win, x, y0 + h * .55, z - .5, .1, .3, .03, '#ffc860'); }
        C.tallTop = y0 + H + 4;
      },
      edge(b, win, S, i, C) {
        if (!skOn(S)) return; const th = S.th || .22, [x, , z] = skAt(S, 0, -th * .5, 0);
        dB(b, x, S.y1 + .3, z, S.ux ? DH_CS : .24, .6, S.uz ? DH_CS : .24, '#5a5660'); dB(b, x, S.y1 + .62, z, S.ux ? DH_CS : .3, .06, S.uz ? DH_CS : .3, '#d8a830');
        for (let k = 0; k < 3; k++) { const [mx, , mz] = skAt(S, -DH_CS / 2 + (k + .5) * DH_CS / 3, -th * .5, 0); dB(b, mx, S.y1 + .85, mz, S.ux ? .38 : .26, .4, S.uz ? .38 : .26, '#5a5660'); }
        C.F.bulbs.push([x, S.y1 + 1.15, z]);
        if (S.k === 'side' && i % 3 === 0) { const [bx, by, bz] = skAt(S, 0, -th * .5 + .14, S.y1 - .25); dB(b, bx, by, bz, S.ux ? .7 : .03, 1.1, S.uz ? .7 : .03, '#a01a24'); dB(b, bx, by + .5, bz, S.ux ? .8 : .05, .08, S.uz ? .8 : .05, '#d8a830'); dS(b, bx + S.nx * .03, by + .05, bz + S.nz * .03, .12, '#d8a830', S.ux ? 1 : .3, 1, S.uz ? 1 : .3, 6); }
      },
      stacks(b, C) { const { cy0, cH } = C; for (const s of [-1, 1]) { const h = cH + 1.3; dB(b, s * 1.55, cy0 + h / 2, 3.7, .5, h, .5, '#4a4650'); dB(b, s * 1.55, cy0 + h, 3.7, .6, .12, .6, '#d8a830'); C.F.ex.push([s * 1.55, cy0 + h + .15, 3.7]); } } },
  ];
  const DH_SKBY = {}; for (const s of DH_SKINS) DH_SKBY[s.id] = s;

  /* ----- the skin in use: the one being previewed in the skin garage, else the one equipped ----- */
  function dhSkNow() { const d = dhS(); const id = DHSK.prev || (d && d.skin) || 'survivor'; return DH_SKBY[id] || DH_SKINS[0]; }
  const dhSkOwn = id => { const d = dhS(); return !!(d && d.skOwn && d.skOwn[id]) || id === 'survivor'; };
  // a skin's goals (best level, bosses, levels started, miles, zombies) and price (gears, Red Gems): [label, have, need]
  function dhSkReq(s) {
    const d = dhS(), st = d.st, h = s.how, out = [];
    if (h.best) out.push(['Beat level ' + h.best, d.best, h.best, 'goal']);
    if (h.bosses) out.push(['Defeat ' + h.bosses + ' bosses', st.bosses || 0, h.bosses, 'goal']);
    if (h.runs) out.push(['Start ' + h.runs + ' levels', st.runs || 0, h.runs, 'goal']);
    if (h.mi) out.push(['Drive ' + fmt(h.mi) + ' lifetime miles', Math.floor(typeof dhLifeMi === 'function' ? dhLifeMi() : 0), h.mi, 'goal']);
    if (h.kills) out.push(['Defeat ' + fmt(h.kills) + ' zombies', st.kills || 0, h.kills, 'goal']);
    if (h.g) out.push([fmt(h.g) + ' gears', d.gears, h.g, 'g']);
    if (h.gems) out.push([h.gems + ' Red Gems', dhSkGems(), h.gems, 'gems']);
    return out;
  }
  const dhSkGems = () => typeof hqGems === 'function' ? hqGems() || 0 : 0;
  const dhSkGoalsMet = s => dhSkReq(s).every(r => r[3] !== 'goal' || r[1] >= r[2]);
  const dhSkCanBuy = s => dhSkReq(s).every(r => r[1] >= r[2]);
  const dhSkClaimable = () => DH_SKINS.some(s => !dhSkOwn(s.id) && dhSkCanBuy(s));
  function dhSkUnlock(id) {
    const s = DH_SKBY[id], d = dhS(); if (!s || dhSkOwn(id) || !dhSkCanBuy(s)) return false;
    if (s.how.gems && !(typeof hqGemSpend === 'function' && hqGemSpend(s.how.gems, 'Dead Highway skin: ' + s.n))) return false;
    if (s.how.g && !dhGearSpend(s.how.g)) return false;
    d.skOwn[id] = 1; dhSave(); return true;
  }
  function dhSkEquip(id) { const d = dhS(); if (!dhSkOwn(id)) return false; d.skin = id; d.skOwn[id] = 1; dhSave(); DH.ver++; return true; }

  /* ----- the parts of the fortress a skin builds (called from the fortress builder, 97c) ----- */
  function dhSkBuild(SK, b, win, tall, C) {
    if (SK.edge) skEach(C, (S, i) => SK.edge(b, win, S, i, C));
  }
  // a skin's wheel: tyre, tread, hub, spokes or bolts, a cap, winter chains; built once per skin and shared
  function dhSkWheel(SK) {
    if (DHSK.wg[SK.id]) return DHSK.wg[SK.id];
    const wb = new GB(), W = SK.tw || .9, n = SK.tread || 8;
    dC(wb, 0, 0, 0, 1, W, SK.tire, 0, Math.PI / 2, 16); dC(wb, 0, 0, 0, .8, W + .02, dhMix(SK.tire, '#000', .3), 0, Math.PI / 2, 14);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; dR(wb, 0, Math.cos(a) * .97, Math.sin(a) * .97, W + .04, .14, .2, dhMix(SK.tire, '#fff', .08), a); }
    dC(wb, .03, 0, 0, .58, W + .04, SK.hub, 0, Math.PI / 2, 14); dC(wb, W / 2 + .04, 0, 0, .5, .06, dhMix(SK.hub, '#fff', .12), 0, Math.PI / 2, 14);
    for (let i = 0; i < (SK.spokes || 0); i++) { const a = i / SK.spokes * TAU; dR(wb, W / 2 + .07, Math.sin(a) * .26, Math.cos(a) * .26, .05, .09, .46, dhMix(SK.hub, '#000', .3), a); }
    for (let i = 0; i < (SK.bolts || 0); i++) { const a = i / SK.bolts * TAU; dC(wb, W / 2 + .08, Math.sin(a) * .34, Math.cos(a) * .34, .05, .05, '#c8ccd2', 0, Math.PI / 2, 6); }
    dC(wb, W / 2 + .1, 0, 0, .18, .08, SK.cap, 0, Math.PI / 2, 10);
    if (SK.chains) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; dR(wb, 0, Math.cos(a) * 1.01, Math.sin(a) * 1.01, W + .08, .05, .06, '#c8ccd2', a); }
    return (DHSK.wg[SK.id] = wb.build());
  }
  // the bus's lettering: faded black capitals on yellow
  const DHSK_TEX = {};
  function dhSkTex(k) {
    if (DHSK_TEX[k]) return DHSK_TEX[k];
    return (DHSK_TEX[k] = canvasTex(256, 40, (g, w, h) => { g.fillStyle = 'rgba(28,29,33,.85)'; g.font = '900 30px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SCHOOL BUS', w / 2, h / 2 + 2);
      g.globalCompositeOperation = 'destination-out'; let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${.2 + R() * .5})`; g.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 2); } }));
  }
  // the tall structure's material: solid in the garage, see-through on the road so it never hides the zombies
  function dhSkTallMat() { if (!DHW.M.skTall) { DHW.M.skTall = DHW.M.hull.clone(); DHW.M.skTall.transparent = true; } return DHW.M.skTall; }
  // the particles a skin carries (mist, snow, dust, rising spores, gold sparkles): a few dozen points, moved here each frame
  function dhSkFx(F, SK, C) {
    const fx = SK.fx; if (!fx || !DHW.wx) return; const n = fx.n || 30, g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), v = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const glow = fx.k === 'gold' || fx.k === 'rise', m = new THREE.PointsMaterial({ color: fx.c, map: DHW.wx.material.map, transparent: true, depthWrite: false, size: { mist: 3.2, snow: .32, dust: 1.6, rise: .36, gold: .3 }[fx.k] || .4,
      opacity: { mist: .16, snow: .9, dust: .26, rise: .8, gold: .95 }[fx.k] || .6, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
    const P = new THREE.Points(g, m); P.frustumCulled = false; P.userData.fx = { k: fx.k, n, v, x0: -C.RX - 1.5, x1: C.RX + 1.5, z0: C.minZ - 1, z1: C.maxZ + 1, y0: C.Yd, top: C.tallTop || C.cy0 + C.cH + 3 };
    for (let i = 0; i < n; i++) dhSkFxSpawn(P.userData.fx, a, i, true);
    F.g.add(P); F.skFx = P;
  }
  function dhSkFxSpawn(U, a, i, any) {
    const R = Math.random, o = i * 3; a[o] = U.x0 + R() * (U.x1 - U.x0); a[o + 2] = U.z0 + R() * (U.z1 - U.z0);
    if (U.k === 'snow') a[o + 1] = any ? R() * (U.top + 3) : U.top + 2 + R() * 2;
    else if (U.k === 'mist') { a[o + 1] = R() * U.y0 * 1.1; a[o] = (R() < .5 ? -1 : 1) * (U.x1 - R() * 2.5); }
    else if (U.k === 'dust') { a[o + 1] = .3 + R() * 1.4; a[o] = (R() < .5 ? U.x0 : U.x1) + (R() - .5) * 2; a[o + 2] = U.z1 - R() * (U.z1 - U.z0) * (any ? 1 : .2); }
    else if (U.k === 'rise') a[o + 1] = any ? U.y0 + R() * 5 : U.y0 + .2;
    else a[o + 1] = U.y0 + R() * (U.top - U.y0);
    U.v[i] = R();
  }
  // each frame: the particles drift, the tall structure fades on the road
  function dhSkFrame(F, dt) {
    if (F.tall) { const m = F.tall.material, to = DH.run && !DHSK.open ? .32 : 1; m.opacity += (to - m.opacity) * Math.min(1, dt * 4); const t = m.opacity < .99; if (m.transparent !== t || m.depthWrite === t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; } }
    const P = F.skFx; if (!P) return; const U = P.userData.fx, a = P.geometry.attributes.position.array, t = DHW.t, spd = DH.run ? DH.run.spd || 0 : 0;
    for (let i = 0; i < U.n; i++) { const o = i * 3, v = U.v[i];
      if (U.k === 'snow') { a[o + 1] -= dt * (1.2 + v); a[o] += Math.sin(t * 1.3 + i) * dt * .4; a[o + 2] += dt * spd * .5; if (a[o + 1] < 0 || a[o + 2] > U.z1 + 6) dhSkFxSpawn(U, a, i); }
      else if (U.k === 'mist') { a[o + 2] += dt * (.6 + v * .6 + spd * .6); a[o] += Math.sin(t * .4 + i) * dt * .3; if (a[o + 2] > U.z1 + 4) { dhSkFxSpawn(U, a, i); a[o + 2] = U.z0 - 2; } }
      else if (U.k === 'dust') { a[o + 2] += dt * (1.5 + v + spd * .7); a[o + 1] += dt * .3; if (a[o + 2] > U.z1 + 6 || a[o + 1] > 3) dhSkFxSpawn(U, a, i); }
      else if (U.k === 'rise') { a[o + 1] += dt * (.6 + v * .8); a[o] += Math.sin(t * 2 + i) * dt * .2; a[o + 2] += dt * spd * .4; if (a[o + 1] > U.y0 + 5.5) dhSkFxSpawn(U, a, i); }
      else { a[o + 1] += dt * .25; a[o] += Math.sin(t * 1.7 + i * 2) * dt * .3; a[o + 2] += dt * spd * .3; if (a[o + 1] > U.top || a[o + 2] > U.z1 + 4) dhSkFxSpawn(U, a, i); } }
    P.geometry.attributes.position.needsUpdate = true;
    if (U.k === 'gold') P.material.opacity = .65 + Math.sin(t * 5) * .3;
  }

  /* ---------- the skin garage: an old workshop with a turntable ---------- */
  function dhSkConcTex() {
    if (DHSK_TEX.conc) return DHSK_TEX.conc;
    return (DHSK_TEX.conc = canvasTex(256, 256, (g, w, h) => { let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#6e6c68'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${R() * .07})`; g.fillRect(R() * w, R() * h, 2, 2); }
      for (let i = 0; i < 7; i++) { const x = R() * w, y = R() * h, r = 14 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,18,15,.35)'); gr.addColorStop(1, 'rgba(20,18,15,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.strokeStyle = 'rgba(25,24,22,.5)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 30; y += R() * 20; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = 'rgba(20,20,22,.6)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }, true));
  }
  function dhSkWallTex() {
    if (DHSK_TEX.wall) return DHSK_TEX.wall;
    return (DHSK_TEX.wall = canvasTex(256, 256, (g, w, h) => { let s = 3; const R = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#4a4e54'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(255,255,255,.1)'); gr.addColorStop(.5, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(255,255,255,.06)'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
      for (let i = 0; i < 14; i++) { const x = R() * w, y = R() * h * .6, gr = g.createLinearGradient(0, y, 0, y + 80 + R() * 80); gr.addColorStop(0, 'rgba(130,64,26,.4)'); gr.addColorStop(1, 'rgba(130,64,26,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + R() * 6, 160); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 126, w, 4); }, true));
  }
  // built once: walls, floor, beams, hanging lamps, shelves, toolboxes, tyres, a workbench and the turntable
  function dhSkRoom() {
    if (DHSK.room) return DHSK.room; const g = new THREE.Group(), R = 34, H = 20;
    const fm = lam(0xffffff, { map: dhSkConcTex() }); fm.map.repeat.set(10, 10); const fl = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.4, R * 2.4).rotateX(-Math.PI / 2), fm); fl.position.y = -.42; g.add(fl);
    const wm = lam(0xffffff, { map: dhSkWallTex(), side: THREE.BackSide }); wm.map.repeat.set(8, 2); const wl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 24, 1, true), wm); wl.position.y = H / 2 - .45; g.add(wl);
    const cl = new THREE.Mesh(new THREE.CircleGeometry(R, 24).rotateX(Math.PI / 2), lam(0x1c1d21)); cl.position.y = H - .5; g.add(cl);
    const b = new GB(), win = new GB();
    for (let k = -2; k <= 2; k++) dB(b, k * 12, H - 1.2, 0, .8, 1.2, R * 2, '#2a2c30');
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; dB(b, Math.cos(a) * (R - .5), H / 2 - .45, Math.sin(a) * (R - .5), .9, H, .9, '#33363c'); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, x = Math.cos(a) * 15, z = Math.sin(a) * 15; dC(b, x, H - 4, z, .03, 6, '#1c1d21', 0, 0, 4); dK(b, x, H - 7.3, z, 1.1, .8, '#3a3d44', 12); dS(win, x, H - 7.6, z, .4, '#fff2d0'); }
    const shelf = (a, w) => { const x = Math.cos(a) * (R - 2.2), z = Math.sin(a) * (R - 2.2), ry = -a + Math.PI / 2, M = M4(x, 0, z, 0, ry, 0);
      const sb = new GB(); for (const s of [-1, 1]) dB(sb, s * w / 2, 3, 0, .2, 6.4, 1.6, '#5a5d62'); for (const y of [.4, 2.3, 4.2, 6]) dB(sb, 0, y, 0, w, .14, 1.6, '#6a6e74');
      let sd = Math.round(a * 100); const r2 = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      for (const y of [.47, 2.37, 4.27]) for (let x2 = -w / 2 + .6; x2 < w / 2 - .5; x2 += .9 + r2() * .6) { const k = r2(); if (k < .45) skCrate(sb, x2, y, 0, .6 + r2() * .4, ['#8a6a3e', '#6a5a44', '#7a3a2a'][(k * 9 | 0) % 3]); else if (k < .75) skBarrel(sb, x2, y, 0, .32, .9, ['#3a6a9a', '#a8302a', '#4a6a3a'][(k * 9 | 0) % 3]); else dB(sb, x2, y + .3, 0, .7, .6, .9, ['#c8302a', '#2a5aa8'][(k * 9 | 0) % 2]); }
      const geo = sb.build(); geo.applyMatrix4(M); b.geo(geo, M4(0, 0, 0), '#ffffff'); geo.dispose(); };
    for (const [a, w] of [[-Math.PI / 2 - .5, 6], [-Math.PI / 2 + .5, 6], [-Math.PI / 2 - 1.3, 5], [-Math.PI / 2 + 1.3, 5], [Math.PI / 2 + .9, 5]]) shelf(a, w);
    const prop = (a, r, f) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; f(x, z); };
    prop(-.5, 22, (x, z) => { dB(b, x, .55, z, 1.4, 1, .8, '#b8282a'); dB(b, x, 1.15, z, 1.3, .2, .7, '#c8302a'); dB(b, x, 1.3, z, .5, .08, .08, '#2a2a2e'); });
    prop(.6, 23, (x, z) => { for (let k = 0; k < 4; k++) dT(b, x, -.2 + k * .42, z, .8, .26, '#1c1d21', Math.PI / 2, 0, 12); });
    prop(2.6, 24, (x, z) => { dB(b, x, 1.1, z, 4, .2, 1.6, '#6a4a30'); for (const s of [-1, 1]) dB(b, x + s * 1.8, .35, z, .2, 1.5, 1.4, '#3a3d44'); dB(b, x - .8, 1.5, z, .8, .6, .5, '#c8302a'); dC(b, x + 1, 1.45, z, .2, .5, '#8a8f96'); });
    prop(3.6, 22, (x, z) => { skBarrel(b, x, -.4, z, .7, 1.9, '#3a5a8a'); skBarrel(b, x + 1.6, -.4, z + .6, .7, 1.9, '#8a3a2a'); });
    prop(5.2, 23, (x, z) => { dB(b, x, .25, z, 1.8, 1.3, 1, '#2a5aa8'); dB(b, x, 1, z, 1.6, .2, .8, '#3a6ab8'); });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .2; dB(b, Math.cos(a) * 18, -.41, Math.sin(a) * 18, 3, .01, .4, '#c8a830'); }
    const room = new THREE.Mesh(b.build(), DHW.M.hull); g.add(room); const lm = new THREE.Mesh(win.build(), basic(0xffffff, { vertexColors: true })); g.add(lm);
    // soft cones of light under the lamps (a faint additive glow, recoloured for each skin)
    const cm = new THREE.MeshBasicMaterial({ color: 0xffd8a0, map: dhwBeamTex(), transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, m = new THREE.Mesh(new THREE.CylinderGeometry(.5, 5, 11, 16, 1, true), cm); m.position.set(Math.cos(a) * 15, H - 13.3, Math.sin(a) * 15); g.add(m); }
    // the turntable: a steel disc, a hazard-striped ring and a glowing rim in the skin's colour
    const tb = new GB(); dC(tb, 0, -.22, 0, 1, .4, '#3a3d44', 0, 0, 40); dC(tb, 0, -.01, 0, .96, .04, '#4a4e56', 0, 0, 40);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; dR(tb, Math.cos(a) * .9, .02, Math.sin(a) * .9, .2, .02, .07, k % 2 ? '#1c1d21' : '#e8c020', 0, -a, 0); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; dB(tb, Math.cos(a) * .6, .02, Math.sin(a) * .6, .04, .02, .04, '#8a8f96'); }
    const tt = new THREE.Group(); tt.add(new THREE.Mesh(tb.build(), DHW.M.hull));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .015, 6, 64).rotateX(Math.PI / 2), basic(0xffd060)); rim.position.y = -.02; tt.add(rim);
    g.add(tt); DHSK.room = g; DHSK.tt = tt; DHSK.rim = rim; DHSK.cones = cm; g.visible = false; DHW.sc.add(g); return g;
  }
  // a frame in the skin garage (after the world's own step, before the picture is drawn): the room around the fortress,
  // the fortress on the turntable, the lights in the skin's colour, the camera in front
  function dhSkView(dt) {
    const F = DHW.fort, room = dhSkRoom(); if (!F) return; const SK = dhSkNow(), cam = DHW.cam, W = innerWidth, H = innerHeight, a = W / H;
    if (!DHSK.vis) { DHSK.vis = new Map(); for (const o of DHW.sc.children) DHSK.vis.set(o, o.visible); }
    for (const o of DHW.sc.children) if (o !== F.g && o !== room && !o.isLight) o.visible = false;
    room.visible = true; const S = Math.max(F.len, F.half * 2.2, 14), cz = (F.minZ + F.maxZ) / 2, port = a < 1.15, top = Math.max(F.skTop || 0, F.top || 6);
    const D = (S * (port ? 1.4 : 1.05) + 10 + (top - F.yd) * (port ? 1.1 : .7)) * (DHSK.zoom || 1), k = Math.max(1, S / 24, (D + 12) / 31);   // the room always holds the camera
    room.position.set(0, 0, cz); room.scale.setScalar(k); DHSK.tt.scale.set(S * .62 / k, 1, S * .62 / k); DHSK.tt.position.set(0, 0, 0);
    // the turntable turns on its own until a finger takes it; a drag flings it
    if (DHSK.drag == null) { DHSK.idle += dt; if (DHSK.idle > 2.5) DHSK.a += dt * .22; else { DHSK.a += DHSK.va * dt; DHSK.va *= Math.pow(.05, dt); } }
    const ang = DHSK.a, ca = Math.cos(ang), sa = Math.sin(ang);
    F.g.rotation.set(0, ang, 0); F.g.position.set(-cz * sa, 0, cz - cz * ca); DHSK.tt.rotation.y = ang;
    if (F.hl) F.hl.visible = false;
    // a short pop when a new skin rolls on
    if (DHSK.pop > 0) { DHSK.pop = Math.max(0, DHSK.pop - dt * 2.6); const t = 1 - DHSK.pop, s = 1 + (t < 1 ? Math.sin(t * Math.PI) * .06 : 0) - DHSK.pop * .12; F.g.scale.setScalar(s); } else F.g.scale.setScalar(1);
    const rc = new THREE.Color(SK.room || '#ffd8a0'); DHSK.cones.color.lerp(rc, Math.min(1, dt * 3)); DHSK.rim.material.color.lerp(new THREE.Color(DHSK_RAR[SK.rar].c), Math.min(1, dt * 3));
    DHW.hemi.intensity = .62; DHW.hemi.color.set(0xffffff).lerp(DHSK.cones.color, .25); DHW.hemi.groundColor.set(0x3a3630); DHW.sun.intensity = .55; DHW.sun.color.set(0xfff2dc);
    DHW.sun.position.set(-20, 40, cz + 30); DHW.sun.target.position.set(0, 0, cz);
    // the camera: in front and a little above; the panel covers the lower half on a phone, the right side on a wide screen
    const p = port ? .3 : .26;
    const tx = 0, ty = F.yd * .6 + (top - F.yd) * .3, tz = cz;
    cam.position.set(tx + Math.sin(-.55) * D * Math.cos(p), ty + D * Math.sin(p), tz - Math.cos(-.55) * D * Math.cos(p)); cam.lookAt(tx, ty, tz);
    if (port) { const oy = Math.round(H * .27); if (!cam.view || !cam.view.enabled || cam.view.offsetY !== oy || cam.view.offsetX !== 0 || cam.view.fullHeight !== H) cam.setViewOffset(W, H, 0, oy, W, H); }
    else { const ox = Math.round(W * .2); if (!cam.view || !cam.view.enabled || cam.view.offsetX !== ox || cam.view.fullWidth !== W) cam.setViewOffset(W, H, ox, 0, W, H); }
    DHW.sc.fog.near = 400; DHW.sc.fog.far = 900; cam.far = 600; cam.updateProjectionMatrix();
  }
  function dhSkSceneOff() {
    if (DHSK.vis) { for (const [o, v] of DHSK.vis) o.visible = v; DHSK.vis = null; }
    if (DHSK.room) DHSK.room.visible = false; const F = DHW.fort; if (F) { F.g.scale.setScalar(1); if (F.hl) F.hl.visible = true; }
    DHW.camSnap = true; if (DHW.cam && DHW.cam.view && DHW.cam.view.enabled) DHW.cam.clearViewOffset();
  }

  /* ----- pictures of the real skin models for the cards, made one at a time and kept for the session ----- */
  function dhSkShot(id) {
    if (DHSK.pics[id]) return DHSK.pics[id]; if (typeof g3Ok !== 'function' || !g3Ok() || !DHW.init) return null; if (!G3.scene) g3Setup();
    const was = DHSK.prev; DHSK.prev = id; DHSK.shoot = true; let F = null, url = null;
    try { F = dhwFortBuild(); } catch (e) { F = null; } finally { DHSK.prev = was; DHSK.shoot = false; }
    if (!F) return null;
    for (const o of [F.hl, F.sh, F.dome, F.skFx]) if (o) F.g.remove(o);
    if (F.tall) F.tall.material = DHW.M.hull;
    F.g.rotation.set(.38, Math.PI + .72, 0);
    try { const c = g3Shoot(F.g, [], 300, 200, .9); url = c ? c.toDataURL() : null; } catch (e) { url = null; }
    const keep = new Set(Object.values(DHW.M)); F.g.traverse(o => { if (o.geometry && !o.userData.keep && !Object.values(DHSK.wg).includes(o.geometry)) o.geometry.dispose(); if (o.material && !keep.has(o.material) && o.material.dispose) o.material.dispose(); });
    if (url) DHSK.pics[id] = url; return url;
  }
  function dhSkShotQ() {
    if (DHSK.qT) return; const next = () => { DHSK.qT = 0; if (!DHSK.open) return; const id = DHSK.q.shift(); if (!id) return; const u = dhSkShot(id);
      if (u) for (const im of document.querySelectorAll('#dhSkin img[data-sk="' + id + '"]')) { im.src = u; im.classList.add('in'); }
      if (DHSK.q.length) DHSK.qT = setTimeout(next, 30); };
    DHSK.qT = setTimeout(next, 120);
  }

  /* ----- sounds ----- */
  function dhSkSfx(k, rar) {
    try { const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005, hi = DHSK_RORD.indexOf(rar || 'common');
      if (k === 'pick') { auTone('triangle', 520, 700, .06, .035, out, t); }
      else if (k === 'equip') { auNoise(.12, .1, 'bandpass', 1800, 900, out, t, 1.2); auTone('square', 180, 90, .1, .04, out, t); [0, 4, 7, 12].forEach((s, i) => auTone('triangle', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), .14, .05, out, t + .08 + i * .06)); auRing(1400, [[1, 1], [2.7, .3]], .5, .03, out, t + .32); }
      else if (k === 'unlock') { auNoise(.5, .12, 'lowpass', 3000, 300, out, t, .8, true); const sc = hi >= 4 ? [0, 4, 7, 11, 14, 19] : [0, 4, 7, 12]; sc.forEach((s, i) => auTone('triangle', 392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12) * 1.003, .3, .055, out, t + .1 + i * (hi >= 4 ? .11 : .08)));
        auRing(hi >= 4 ? 980 : 1250, [[1, 1], [2.4, .5], [3.9, .2]], hi >= 4 ? 1.6 : .9, .05, out, t + .1 + sc.length * .09); if (hi >= 4) auTone('sawtooth', 65, 40, 1.2, .05, out, t); }
      else if (k === 'no') dhSfx('no');
    } catch (e) {}
  }

  /* ----- the skin garage screen ----- */
  const DHSK_CSS = `
#dhSkin{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;pointer-events:none;font-family:Nunito,system-ui,sans-serif;color:#eef0f4;animation:skIn .35s ease-out}
@keyframes skIn{from{opacity:0}to{opacity:1}}
#dhUI.sk-on>:not(#dhSkin):not(.dh-toast):not(.dh-dlg):not(.sk-fx){display:none!important}
#dhSkin .sk-top{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 8px;background:linear-gradient(180deg,rgba(10,11,14,.85),rgba(10,11,14,0))}
#dhSkin .sk-top h2{margin:0;font:900 22px/1 'Lilita One',Nunito,sans-serif;letter-spacing:1px;color:#ffd25a;text-shadow:0 2px 0 #6a3a00,0 4px 10px rgba(0,0,0,.6);flex:1}
#dhSkin .sk-top h2 small{display:block;font:800 10px/1.2 Nunito;color:#c8ccd4;letter-spacing:2px;text-shadow:none;margin-bottom:3px}
#dhSkin .sk-col{min-width:0;max-width:52%;text-align:right;font:900 10px/1.2 Nunito;letter-spacing:1px;color:#c8ccd4}
#dhSkin .sk-col b{color:#ffd25a}
#dhSkin .sk-col i{display:block;height:6px;margin-top:4px;border-radius:4px;background:#14161b;border:1px solid #000;overflow:hidden}
#dhSkin .sk-col i u{display:block;height:100%;background:linear-gradient(90deg,#ffb52a,#ffe07a);box-shadow:0 0 8px #ffb52a}
#dhSkin .sk-x{pointer-events:auto;width:44px;height:44px;border-radius:12px;border:2px solid #0e1014;background:linear-gradient(180deg,#56607a,#2a303d);color:#fff;font:900 20px Nunito;box-shadow:inset 0 2px 0 rgba(255,255,255,.2),0 4px 0 #0e1014}
#skView{flex:1;pointer-events:auto;touch-action:none;position:relative;cursor:grab;min-height:120px}
#skView:active{cursor:grabbing}
#skView .sk-name{position:absolute;left:0;right:0;bottom:8px;text-align:center;pointer-events:none}
#skView .sk-name b{display:block;font:900 26px/1 'Lilita One',Nunito;letter-spacing:.5px;text-shadow:0 3px 0 rgba(0,0,0,.6),0 0 18px rgba(0,0,0,.5)}
#skView .sk-name span{display:inline-block;margin-top:6px;padding:3px 10px;border-radius:20px;font:900 10px/1.2 Nunito;letter-spacing:2px;color:#111;background:var(--rc)}
#skView .sk-name span.myth{background:linear-gradient(90deg,#ff4a3a,#ffc83a,#ff4a3a);background-size:200% 100%;animation:skSh 2.4s linear infinite}
#skView .sk-name em{display:block;font:800 11px/1.2 Nunito;font-style:normal;color:#c8ccd4;margin-top:5px;opacity:.85}
#skView .sk-hint{position:absolute;top:6px;left:50%;transform:translateX(-50%);font:800 10px/1 Nunito;letter-spacing:1px;color:rgba(255,255,255,.55);background:rgba(0,0,0,.35);padding:5px 10px;border-radius:12px;transition:opacity .6s}
@keyframes skSh{to{background-position:-200% 0}}
#dhSkin .sk-pan{pointer-events:auto;height:56%;display:flex;flex-direction:column;background:linear-gradient(180deg,#2c3140 0%,#1d2029 60%,#16181f 100%);border-top:3px solid #0a0b0e;box-shadow:0 -10px 30px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.08);border-radius:18px 18px 0 0;padding:10px 0 calc(env(safe-area-inset-bottom,0px) + 8px);position:relative}
#dhSkin .sk-pan:before{content:'';position:absolute;left:0;right:0;top:0;height:5px;border-radius:18px 18px 0 0;background:repeating-linear-gradient(135deg,#e8c020 0 10px,#1c1d21 10px 20px);opacity:.75}
#dhSkin .sk-flt{display:flex;gap:6px;padding:4px 12px 8px;overflow-x:auto;scrollbar-width:none}
#dhSkin .sk-flt button{flex:none;padding:7px 12px;border-radius:20px;border:2px solid #0e1014;background:#2a303d;color:#c8ccd4;font:900 11px/1 Nunito;letter-spacing:.5px}
#dhSkin .sk-flt button.on{background:linear-gradient(180deg,#ffd25a,#e89a1a);color:#2a1a00}
#dhSkin .sk-row{display:flex;gap:10px;overflow-x:auto;padding:4px 12px 10px;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#dhSkin .sk-row::-webkit-scrollbar,#dhSkin .sk-flt::-webkit-scrollbar{display:none}
.uc-card,.sk-card{-webkit-tap-highlight-color:transparent}
#dhSkin .sk-card{flex:none;scroll-snap-align:center;width:124px;border-radius:14px;padding:3px;background:linear-gradient(160deg,var(--rc),var(--rc2));box-shadow:0 6px 0 #0a0b0e,0 10px 16px rgba(0,0,0,.5);position:relative;transition:transform .18s;cursor:pointer}
#dhSkin .sk-card.myth{background:linear-gradient(160deg,#ff4a3a,#ffc83a 50%,#ff4a3a);background-size:200% 200%;animation:skSh 3s linear infinite}
#dhSkin .sk-card.sel{transform:translateY(-6px);box-shadow:0 0 0 3px #fff,0 10px 0 #0a0b0e,0 14px 24px rgba(0,0,0,.6)}
#dhSkin .sk-card .in{border-radius:11px;background:radial-gradient(120% 90% at 50% 30%,#3a4256,#1a1d26 70%);overflow:hidden;position:relative}
#dhSkin .sk-card .pic{height:84px;display:flex;align-items:center;justify-content:center;position:relative}
#dhSkin .sk-card .pic:before{content:'';position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 60%,var(--rc) 0%,transparent 70%);opacity:.35}
#dhSkin .sk-card img{width:100%;height:84px;object-fit:contain;opacity:0;transition:opacity .4s;position:relative;filter:drop-shadow(0 4px 4px rgba(0,0,0,.5))}
#dhSkin .sk-card img.in{opacity:1}
#dhSkin .sk-card.lock img{filter:grayscale(.6) brightness(.6) drop-shadow(0 4px 4px rgba(0,0,0,.5))}
#dhSkin .sk-card .tx{padding:5px 7px 7px;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.45))}
#dhSkin .sk-card h4{margin:0;font:900 12px/1.1 Nunito;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dhSkin .sk-card .r{font:900 8px/1 Nunito;letter-spacing:1.5px;color:var(--rc);margin-top:3px}
#dhSkin .sk-card.myth .r{color:#ffc83a}
#dhSkin .sk-card .st{margin-top:5px;font:800 9px/1.2 Nunito;color:#c8ccd4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dhSkin .sk-card .st.ok{color:#7aff8a}
#dhSkin .sk-card .eq{position:absolute;top:6px;left:6px;padding:3px 6px;border-radius:8px;background:#2ad05a;color:#06240f;font:900 8px/1 Nunito;letter-spacing:1px;box-shadow:0 0 0 2px #0a0b0e;animation:skEq 1.6s ease-in-out infinite}
@keyframes skEq{50%{box-shadow:0 0 0 2px #0a0b0e,0 0 12px #2ad05a}}
#dhSkin .sk-card .lk{position:absolute;top:6px;right:6px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}
#dhSkin .sk-card .lk svg{width:12px;height:12px;fill:#c8ccd4}
#dhSkin .sk-card .new{position:absolute;top:6px;right:6px;padding:3px 6px;border-radius:8px;background:#ffd25a;color:#2a1a00;font:900 8px/1 Nunito;animation:skEq 1s infinite}
#dhSkin .sk-det{flex:1;min-height:0;display:flex;gap:12px;padding:4px 14px 0;align-items:stretch}
#dhSkin .sk-det .d{flex:1;min-width:0;overflow:auto}
#dhSkin .sk-det p{margin:0 0 8px;font:700 12px/1.35 Nunito;color:#c8ccd4}
#dhSkin .sk-req{display:flex;flex-direction:column;gap:5px}
#dhSkin .sk-req div{font:800 11px/1.2 Nunito;display:flex;align-items:center;gap:6px}
#dhSkin .sk-req div i{flex:1;height:6px;border-radius:4px;background:#0e1014;overflow:hidden;min-width:40px;max-width:90px}
#dhSkin .sk-req div i u{display:block;height:100%;background:#4a9cff}
#dhSkin .sk-req div.ok{color:#7aff8a}#dhSkin .sk-req div.ok i u{background:#2ad05a}
#dhSkin .sk-req small{font:800 10px/1 Nunito;color:#8a909a}
#dhSkin .sk-act{width:132px;flex:none;display:flex;flex-direction:column;justify-content:center;gap:6px}
#dhSkin .sk-btn{border:2px solid #0e1014;border-radius:14px;padding:13px 6px;font:900 15px/1 'Lilita One',Nunito;letter-spacing:1px;color:#2a1a00;background:linear-gradient(180deg,#ffe07a,#ffb52a 55%,#e8901a);box-shadow:inset 0 2px 0 rgba(255,255,255,.5),0 5px 0 #6a3a00,0 8px 14px rgba(0,0,0,.4)}
#dhSkin .sk-btn.eqd{background:linear-gradient(180deg,#5ae07a,#2ab04a);color:#06240f;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 5px 0 #0a4a1a}
#dhSkin .sk-btn.off{background:#3a3f4a;color:#8a909a;box-shadow:0 4px 0 #0e1014}
#dhSkin .sk-btn small{display:block;font:800 10px/1.2 Nunito;letter-spacing:0;margin-top:4px}
#dhSkin .sk-btn:active{transform:translateY(3px)}
#dhSkin .sk-prv{font:800 10px/1.2 Nunito;color:#8a909a;text-align:center}
@media (min-aspect-ratio:23/20){#dhSkin{flex-direction:row;flex-wrap:wrap}#dhSkin .sk-top{width:100%}#skView{flex:1;height:calc(100% - 70px)}#dhSkin .sk-pan{height:calc(100% - 70px);width:min(46%,460px);border-radius:18px 0 0 0}#dhSkin .sk-row{flex-wrap:wrap;overflow-y:auto;max-height:46%}#dhSkin .sk-det{flex-direction:column}#dhSkin .sk-act{width:auto}}
.sk-fx{position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle at 50% 45%,rgba(6,7,10,.78),rgba(0,0,0,.94));animation:skIn .25s;overflow:hidden;font-family:Nunito,sans-serif;color:#fff}
.sk-fx .ray{position:absolute;width:200vmax;height:200vmax;left:50%;top:45%;margin:-100vmax 0 0 -100vmax;background:repeating-conic-gradient(from 0deg,var(--rc) 0 6deg,transparent 6deg 18deg);opacity:.22;animation:skRot 8s linear infinite;-webkit-mask:radial-gradient(circle,#000 0,transparent 45%);mask:radial-gradient(circle,#000 0,transparent 45%)}
@keyframes skRot{to{transform:rotate(360deg)}}
.sk-fx .card{position:relative;width:210px;border-radius:18px;padding:4px;background:linear-gradient(160deg,var(--rc),var(--rc2));box-shadow:0 0 40px var(--rc),0 12px 0 #0a0b0e;animation:skCard .8s cubic-bezier(.2,1.6,.4,1) both}
.sk-fx.big .card{animation-duration:1.3s}
.sk-fx .card .in{border-radius:14px;background:radial-gradient(120% 90% at 50% 30%,#3a4256,#14161d 70%);padding:10px 10px 14px;text-align:center}
.sk-fx .card img{width:100%;height:120px;object-fit:contain}
.sk-fx .card b{display:block;font:900 22px/1 'Lilita One',Nunito;margin-top:4px}
.sk-fx .card span{display:block;font:900 10px/1 Nunito;letter-spacing:3px;color:var(--rc);margin-top:6px}
@keyframes skCard{0%{transform:scale(.2) rotateY(180deg);opacity:0}60%{opacity:1}100%{transform:scale(1) rotateY(0)}}
.sk-fx h3{position:relative;margin:0 0 16px;font:900 28px/1 'Lilita One',Nunito;letter-spacing:2px;color:#ffd25a;text-shadow:0 3px 0 #6a3a00,0 0 24px var(--rc);animation:skPop .5s .2s both}
.sk-fx p{position:relative;margin:18px 0 0;font:800 11px/1 Nunito;color:rgba(255,255,255,.6);letter-spacing:1px}
@keyframes skPop{from{transform:scale(2.4);opacity:0}to{transform:scale(1);opacity:1}}
.sk-fx .pt{position:absolute;left:50%;top:45%;width:8px;height:8px;border-radius:50%;background:var(--pc);box-shadow:0 0 8px var(--pc);animation:skPt var(--d) cubic-bezier(.1,.7,.3,1) forwards}
@keyframes skPt{from{transform:translate(0,0) scale(1)}to{transform:translate(var(--x),var(--y)) scale(.2);opacity:0}}
.sk-fx .wave{position:absolute;left:50%;top:45%;width:20px;height:20px;margin:-10px;border-radius:50%;border:4px solid var(--rc);animation:skWave 1s ease-out forwards}
@keyframes skWave{to{transform:scale(40);opacity:0}}
.sk-stamp{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);z-index:40;pointer-events:none;font:900 30px/1 'Lilita One',Nunito;letter-spacing:3px;color:#2ad05a;text-shadow:0 3px 0 #06240f,0 0 20px #2ad05a;animation:skStamp 1.3s ease-out forwards}
@keyframes skStamp{0%{transform:translate(-50%,-50%) scale(2.6);opacity:0}18%{transform:translate(-50%,-50%) scale(1);opacity:1}75%{opacity:1}100%{transform:translate(-50%,-80%) scale(1);opacity:0}}
`;
  const DHSK_LOCK = '<svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3z"/></svg>';
  const skRc = s => `--rc:${DHSK_RAR[s.rar].c};--rc2:${DHSK_RAR[s.rar].c2}`;
  function dhSkStatus(s) {
    const d = dhS(); if (d.skin === s.id) return ['EQUIPPED', 'ok']; if (dhSkOwn(s.id)) return ['Owned', 'ok'];
    const R = dhSkReq(s), goal = R.find(r => r[3] === 'goal' && r[1] < r[2]); if (goal) return [goal[0], ''];
    const pr = R.filter(r => r[3] !== 'goal'); return [pr.length ? pr.map(r => r[0]).join(' + ') : 'Goal reached: claim it!', dhSkCanBuy(s) ? 'ok' : ''];
  }
  function dhSkOpen() {
    const d = dhS(); if (!d || DH.run) return; const sh = dhuE('dhSheet'); if (sh) sh.remove(); DHU.tab = null; DH.cover = false;
    if (!document.getElementById('dhSkCss')) { const st = document.createElement('style'); st.id = 'dhSkCss'; st.textContent = DHSK_CSS; document.head.appendChild(st); }
    DHSK.open = true; DHSK.sel = d.skin || 'survivor'; DHSK.prev = DHSK.sel; DHSK.idle = 9; DHSK.pop = 1; DHW.fortV = -1; DHSK.flt = 'all'; DHSK.rar = '';
    const el = document.createElement('div'); el.id = 'dhSkin';
    el.innerHTML = `<div class="sk-top"><button class="sk-x" id="skX" aria-label="Back">‹</button><h2><small>DEAD HIGHWAY</small>SKINS</h2><div class="sk-col" id="skCol"></div></div>
      <div id="skView"><div class="sk-hint" id="skHint">DRAG TO TURN</div><div class="sk-name" id="skNm"></div></div>
      <div class="sk-pan"><div class="sk-flt" id="skFlt"></div><div class="sk-row" id="skRow"></div><div class="sk-det" id="skDet"></div></div>`;
    DHU.el.appendChild(el); DHU.el.classList.add('sk-on'); dhSfx8('shutter');
    dhuClick(el.querySelector('#skX'), dhSkClose);
    const v = el.querySelector('#skView'); let lx = 0, lt = 0;
    v.addEventListener('pointerdown', e => { DHSK.drag = e.pointerId; lx = e.clientX; lt = performance.now(); DHSK.va = 0; try { v.setPointerCapture(e.pointerId); } catch (_) {} const h = dhuE('skHint'); if (h) h.style.opacity = 0; });
    v.addEventListener('pointermove', e => { if (DHSK.drag !== e.pointerId) return; const dx = e.clientX - lx, now = performance.now(); lx = e.clientX; DHSK.a += dx * .011; DHSK.va = dx * .011 / Math.max(.008, (now - lt) / 1000); lt = now; });
    const up = e => { if (DHSK.drag !== e.pointerId) return; DHSK.drag = null; DHSK.idle = 0; DHSK.va = Math.max(-6, Math.min(6, DHSK.va)); };
    v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    v.addEventListener('wheel', e => { DHSK.zoom = Math.max(.7, Math.min(1.25, (DHSK.zoom || 1) * (e.deltaY > 0 ? 1.06 : .94))); e.preventDefault(); }, { passive: false });
    dhSkDraw(); DHSK.q = DH_SKINS.map(s => s.id).filter(id => !DHSK.pics[id]); dhSkShotQ();
  }
  function dhSkClose() {
    DHSK.open = false; DHSK.prev = null; DHW.fortV = -1; clearTimeout(DHSK.qT); DHSK.qT = 0; dhSkSceneOff();
    const el = dhuE('dhSkin'); if (el) el.remove(); DHU.el.classList.remove('sk-on'); for (const f of DHU.el.querySelectorAll('.sk-fx,.sk-stamp')) f.remove(); dhuGarage();
  }
  function dhSkSel(id) { if (DHSK.sel === id) return; DHSK.sel = id; DHSK.prev = id; DHW.fortV = -1; DHSK.pop = 1; DHSK.idle = Math.min(DHSK.idle, 2.5); dhSkSfx('pick'); dhSkDraw(true); }
  function dhSkDraw(keepScroll) {
    const el = dhuE('dhSkin'); if (!el) return; const d = dhS(), own = DH_SKINS.filter(s => dhSkOwn(s.id)).length, s = DH_SKBY[DHSK.sel] || DH_SKINS[0], rc = DHSK_RAR[s.rar];
    el.querySelector('#skCol').innerHTML = `VEHICLE COLLECTION — <b>${own}/${DH_SKINS.length}</b> UNLOCKED<i><u style="width:${own / DH_SKINS.length * 100}%"></u></i>`;
    el.querySelector('#skNm').innerHTML = `<b style="color:${s.rar === 'mythical' ? '#ffd25a' : '#fff'}">${esc(s.n)}</b><span class="${s.rar === 'mythical' ? 'myth' : ''}" style="--rc:${rc.c}">${rc.n.toUpperCase()}</span><em>Looks only: it changes nothing in a fight</em>`;
    const F = [['all', 'All'], ['own', 'Owned'], ['lock', 'Locked']]; const rn = DHSK.rar ? DHSK_RAR[DHSK.rar].n : 'Any rarity';
    el.querySelector('#skFlt').innerHTML = F.map(([k, n]) => `<button data-f="${k}" class="${DHSK.flt === k ? 'on' : ''}">${n}</button>`).join('') + `<button data-r="1" class="${DHSK.rar ? 'on' : ''}">${esc(rn)} ▾</button>`;
    for (const b of el.querySelectorAll('#skFlt button')) dhuClick(b, () => { if (b.dataset.f) DHSK.flt = b.dataset.f; else { const i = DHSK_RORD.indexOf(DHSK.rar); DHSK.rar = i + 1 >= DHSK_RORD.length ? '' : DHSK_RORD[i + 1]; } dhSkSfx('pick'); dhSkDraw(); });
    const list = DH_SKINS.filter(q => (DHSK.flt === 'all' || (DHSK.flt === 'own') === dhSkOwn(q.id)) && (!DHSK.rar || q.rar === DHSK.rar));
    const row = el.querySelector('#skRow'), sl = row.scrollLeft;
    row.innerHTML = list.length ? list.map(q => { const st = dhSkStatus(q), o = dhSkOwn(q.id), pic = DHSK.pics[q.id], can = !o && dhSkCanBuy(q);
      return `<div class="sk-card${q.rar === 'mythical' ? ' myth' : ''}${q.id === DHSK.sel ? ' sel' : ''}${o ? '' : ' lock'}" data-id="${q.id}" style="${skRc(q)}"><div class="in"><div class="pic"><img data-sk="${q.id}" alt="" ${pic ? `src="${pic}" class="in"` : ''}></div>
        ${d.skin === q.id ? '<div class="eq">EQUIPPED</div>' : can ? '<div class="new">READY</div>' : o ? '' : `<div class="lk">${DHSK_LOCK}</div>`}
        <div class="tx"><h4>${esc(q.n)}</h4><div class="r">${DHSK_RAR[q.rar].n.toUpperCase()}</div><div class="st ${st[1]}">${esc(st[0])}</div></div></div></div>`; }).join('') : '<div class="sk-prv" style="padding:30px 10px;width:100%">No skins here yet.</div>';
    if (keepScroll) row.scrollLeft = sl; else { const c = row.querySelector('.sel'); if (c) setTimeout(() => c.scrollIntoView({ inline: 'center', block: 'nearest' }), 30); }
    for (const c of row.querySelectorAll('.sk-card')) dhuClick(c, () => dhSkSel(c.dataset.id));
    // the chosen skin: what it is, what it takes, and the button
    const R = dhSkReq(s), o = dhSkOwn(s.id), eq = d.skin === s.id, can = !o && dhSkCanBuy(s);
    const req = o ? `<div class="ok">✓ In your collection</div>` : R.length ? R.map(r => { const ok = r[1] >= r[2]; return `<div class="${ok ? 'ok' : ''}">${ok ? '✓' : '•'} ${esc(r[0])} <i><u style="width:${Math.min(100, r[1] / r[2] * 100)}%"></u></i><small>${fmt(Math.min(r[1], r[2]))}/${fmt(r[2])}</small></div>`; }).join('') : '';
    const btn = eq ? `<button class="sk-btn eqd" id="skGo" disabled>✓ EQUIPPED</button>` : o ? `<button class="sk-btn" id="skGo">EQUIP</button>`
      : can ? `<button class="sk-btn" id="skGo">${s.how.g || s.how.gems ? 'UNLOCK' : 'CLAIM'}${s.how.g || s.how.gems ? `<small>${[s.how.g ? fmt(s.how.g) + ' gears' : '', s.how.gems ? s.how.gems + ' Red Gems' : ''].filter(Boolean).join(' + ')}</small>` : '<small>Goal reached!</small>'}</button>`
      : `<button class="sk-btn off" id="skGo">${DHSK_LOCK.replace('<svg', '<svg style="width:14px;height:14px;fill:#8a909a;vertical-align:-2px"')} LOCKED</button>`;
    el.querySelector('#skDet').innerHTML = `<div class="d"><p>${esc(s.d)}</p><div class="sk-req">${req}</div></div><div class="sk-act">${btn}<div class="sk-prv">${o ? (eq ? 'On your fortress now' : 'Tap to put it on') : 'Previewing: turn it round above'}</div></div>`;
    const go = el.querySelector('#skGo'); if (go && !eq) dhuClick(go, () => {
      if (o) { if (dhSkEquip(s.id)) dhSkEquipFx(s); return; }
      if (!can) { dhSkSfx('no'); const r = R.find(q => q[1] < q[2]); dhuToast(r ? (r[3] === 'goal' ? r[0] + ' to unlock' : 'You need ' + r[0]) : 'Locked', 'lock'); return; }
      const price = [s.how.g ? dhuG(s.how.g) : '', s.how.gems ? `<b style="color:#ff5a4a">${s.how.gems} Red Gems</b>` : ''].filter(Boolean).join(' and ');
      const doIt = () => { if (dhSkUnlock(s.id)) { dhuRefreshG(); dhSkUnlockFx(s); } else { dhSkSfx('no'); dhuToast('Could not unlock it', 'lock'); } dhSkDraw(true); };
      if (price) dhuAsk('Unlock ' + s.n + '?', `Add it to your collection for ${price}. Skins are looks only.`, 'Unlock', doIt); else doIt();
    });
  }
  // put it on: a stamp, a burst in the skin's colour, a hop on the turntable, a sound
  function dhSkEquipFx(s) {
    DHSK.prev = s.id; DHW.fortV = -1; DHSK.pop = 1; dhSkSfx('equip', s.rar); dhSkDraw(true);
    const v = dhuE('skView'); if (!v) return; const st = document.createElement('div'); st.className = 'sk-stamp'; st.textContent = 'EQUIPPED'; v.appendChild(st); setTimeout(() => st.remove(), 1400);
    dhSkBurst(v, s, 22, 50);
  }
  function dhSkBurst(host, s, n, top) {
    const rc = DHSK_RAR[s.rar]; for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.className = 'pt'; const a = Math.random() * TAU, r = 80 + Math.random() * 200;
      p.style.cssText = `position:absolute;left:50%;top:${top}%;width:8px;height:8px;border-radius:50%;pointer-events:none;--pc:${i % 3 ? rc.c : rc.c2};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;--d:${.6 + Math.random() * .7}s;background:var(--pc);box-shadow:0 0 8px var(--pc);animation:skPt var(--d) cubic-bezier(.1,.7,.3,1) forwards`;
      host.appendChild(p); setTimeout(() => p.remove(), 1500); }
  }
  // unlocked: a full-screen reveal, bigger for legendary and mythical skins; a tap skips it
  function dhSkUnlockFx(s) {
    const big = s.rar === 'legendary' || s.rar === 'mythical', rc = DHSK_RAR[s.rar], fx = document.createElement('div'); fx.className = 'sk-fx' + (big ? ' big' : ''); fx.style.cssText = skRc(s);
    fx.innerHTML = `<div class="ray"></div>${big ? '<div class="wave"></div><div class="wave" style="animation-delay:.25s"></div>' : '<div class="wave"></div>'}<h3>${big ? rc.n.toUpperCase() + ' SKIN!' : 'SKIN UNLOCKED!'}</h3>
      <div class="card"><div class="in">${DHSK.pics[s.id] ? `<img src="${DHSK.pics[s.id]}" alt="">` : ''}<b>${esc(s.n)}</b><span>${rc.n.toUpperCase()}</span></div></div><p>TAP TO CONTINUE</p>`;
    DHU.el.appendChild(fx); dhSkSfx('unlock', s.rar); dhSkBurst(fx, s, big ? 70 : 34, 45); if (big) setTimeout(() => fx.isConnected && dhSkBurst(fx, s, 50, 45), 500);
    const end = () => { if (!fx.isConnected) return; fx.remove(); DHSK.sel = s.id; if (dhSkEquip(s.id)) dhSkEquipFx(s); };
    setTimeout(() => fx.addEventListener('pointerdown', end), 250); setTimeout(end, big ? 4200 : 2800);
  }

  try { if (GAME.test && GAME.test.dh) GAME.test.dh.sk = { S: DHSK, list: DH_SKINS, unlock: dhSkUnlock, equip: dhSkEquip, open: () => dhSkOpen(), close: () => dhSkClose(), sel: id => dhSkSel(id), shot: id => dhSkShot(id) }; } catch (e) {}
  // the garage button's 3D icon: a little fortress with a castle tower and a paint stripe
  DHICO_M.skins = b => { dB(b, 0, .55, 0, 2.6, .5, 1.6, '#e8b020'); dB(b, -.7, 1.25, 0, 1, .9, 1.4, '#e8b020'); dB(b, -1.21, 1.35, 0, .02, .4, 1.1, '#24303c'); dB(b, 0, .62, .81, 2.6, .12, .02, '#1c1d21');
    dC(b, .55, 1.4, 0, .32, 1.3, '#5a5660', 0, 0, 10); dK(b, .55, 2.35, 0, .4, .6, '#a01a24', 10); dS(b, .55, 2.7, 0, .06, '#d8a830');
    for (const x of [-.85, .85]) for (const z of [-.82, .82]) dC(b, x, .28, z, .3, .2, '#1c1d21', Math.PI / 2, 0, 12); };
