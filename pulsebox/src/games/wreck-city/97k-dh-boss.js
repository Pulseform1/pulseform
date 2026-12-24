  /* ================= DEAD HIGHWAY: BOSSES AND GOLDEN ZOMBIES (expansion phase 6) =================
     Fifteen bosses, one guarding the end of each region (every tenth level). Each is built from its own parts and moves
     on its own: legs, arms, head and jaw, plus the things that make it what it is (a crown of traffic cones, a spinning
     saw, ice spikes, a furnace chest, a lantern). Each has an entrance (it bursts up out of the road while the camera
     swings round to it), its own roar, a health bar and its own trick: calling minions, throwing things, slamming the
     ground, charging, vanishing, burrowing, freezing your guns, slowing you down, pushing you sideways, healing, armour.
     The first win against each pays far more and gives a look of its own; the Journal keeps the collection.
     Golden zombies: very rare, gold all over with a shimmer and a gear turning over the head. They pay a pile of gears in a
     golden shower. They never replace the glowing red ones, which still give exactly one Red Gem. */

  // each boss's region is the one whose tenth level it guards; after level 150 they come round again, tougher each lap
  const DH_BOSS15 = [
    { id: 'king', n: 'THE HIGHWAY KING', tag: 'Ruler of the broken interstate', c: '#ffb020', skin: '#9bd06a', shirt: '#6a2a8a', pants: '#3a2a5a', ab: ['summon'], pitch: 1, cos: ['b_king', 'flag', 'Royal Cone Banner', '#ff8a2a'] },
    { id: 'scrap', n: 'SCRAPJAW', tag: 'Rust, bolts and a bad temper', c: '#c8642a', skin: '#7a9a5a', shirt: '#7a4a2a', pants: '#4a3a2a', ab: ['throw'], proj: 'scrap', pitch: .85, cos: ['b_scrap', 'paint', 'Scrapjaw Rust', '#8a4a2a'] },
    { id: 'dust', n: 'THE DUST GIANT', tag: 'Wrapped in a storm of sand', c: '#e8c080', skin: '#b8a070', shirt: '#c8a868', pants: '#8a6a4a', ab: ['summon', 'charge'], minion: 'run', pitch: .9, cos: ['b_dust', 'ex', 'Dust Devil Plume', '#d8b88a'] },
    { id: 'over', n: 'THE OVERGROWN', tag: 'The forest walks', c: '#7ad85a', skin: '#5a4a32', shirt: '#3f6a32', pants: '#4a3a2a', ab: ['slow', 'heal'], pitch: .7, cos: ['b_over', 'lt', 'Mossglow Bulbs', '#7aff7a'] },
    { id: 'frost', n: 'FROST TITAN', tag: 'Its breath stops engines', c: '#8ae0ff', skin: '#a8d0e8', shirt: '#5a8ab0', pants: '#3a5a7a', ab: ['freeze', 'throw'], proj: 'ice', pitch: 1.1, cos: ['b_frost', 'head', 'Glacier Beams', '#aef0ff'] },
    { id: 'behe', n: 'THE BEHEMOTH', tag: 'A walking steel mill', c: '#ff8a2a', skin: '#8a9a6a', shirt: '#5a5f68', pants: '#3a3d44', ab: ['slam'], big: 1, pitch: .6, cos: ['b_behe', 'wheel', 'Furnace Rims', '#ff7a2a'] },
    { id: 'hollow', n: 'THE HOLLOW', tag: 'Now you see it', c: '#b89aff', skin: '#2a2438', shirt: '#1c1828', pants: '#14101c', ab: ['hide'], pitch: 1.3, cos: ['b_hollow', 'paint', 'Hollow Shade', '#3a3448'] },
    { id: 'red', n: 'RED COLOSSUS', tag: 'Cracked stone and red fire', c: '#ff3a2a', skin: '#5a5450', shirt: '#4a4440', pants: '#3a3430', ab: ['charge', 'slam'], big: 1, pitch: .55, cos: ['b_red', 'lt', 'Colossus Embers', '#ff3a2a'] },
    { id: 'burrow', n: 'THE BURROWER', tag: 'Up from under the road', c: '#ffe08a', skin: '#a89a8a', shirt: '#5a4a3a', pants: '#3a3028', ab: ['burrow'], pitch: .95, cos: ['b_burrow', 'head', "Miner's Lamp", '#ffe8a0'] },
    { id: 'tide', n: 'TIDEBREAKER', tag: 'The flood came with it', c: '#4ac8d8', skin: '#5a8a7a', shirt: '#2a4a5a', pants: '#1c3040', ab: ['push', 'throw'], proj: 'anchor', pitch: .75, cos: ['b_tide', 'flag', 'Tidebreaker Ensign', '#2a8aa8'] },
    { id: 'cinder', n: 'CINDER BRUTE', tag: 'It never stops burning', c: '#ff6a1a', skin: '#2a2420', shirt: '#3a2a22', pants: '#2a201a', ab: ['throw', 'charge'], proj: 'fire', pitch: .8, cos: ['b_cinder', 'ex', 'Cinder Trail', '#ff5a1a'] },
    { id: 'wander', n: 'THE WANDERER', tag: 'Taller than the grain silos', c: '#e8d08a', skin: '#8aa070', shirt: '#8a7a5a', pants: '#5a4a3a', ab: ['summon', 'charge'], minion: 'run', tall: 1, pitch: 1.2, cos: ['b_wander', 'flag', "Wanderer's Rag", '#a8946a'] },
    { id: 'bog', n: 'BOG MOTHER', tag: 'The swamp looks after its own', c: '#9aff5a', skin: '#5a7a3a', shirt: '#4a5a2a', pants: '#3a4a22', ab: ['summon', 'slow', 'heal'], minion: 'walk', big: 1, pitch: .65, cos: ['b_bog', 'paint', 'Bog Green', '#4a6a2a'] },
    { id: 'jugg', n: 'IRON JUGGERNAUT', tag: 'Break the armour, then the giant', c: '#c8ccd2', skin: '#7a9a6a', shirt: '#6a6f78', pants: '#4a4e56', ab: ['slam', 'charge'], plates: 3, big: 1, pitch: .7, cos: ['b_jugg', 'wheel', 'Juggernaut Hubs', '#7a8088'] },
    { id: 'mon', n: 'THE WASTELAND MONARCH', tag: 'The crown at the end of the road', c: '#c89aff', skin: '#8ac07a', shirt: '#5a2a8a', pants: '#2a1a4a', ab: ['summon', 'slam', 'charge', 'throw'], proj: 'star', pitch: .9, big: 1, cos: ['b_mon', 'paint', "Monarch's Regalia", '#5a2a8a'] },
  ];
  // not every one walks upright: some have lost an arm, some crawl on all fours, some float or fly, one is all legs and tail
  const DH_BPLAN = { scrap: 'arm1', tide: 'arm1', dust: 'fly', hollow: 'fly', cinder: 'wing', over: 'quad', burrow: 'quad', bog: 'quad', wander: 'strider' };
  // they take the old four's place (their levels stay milestone boss levels)
  DH_BOSS.length = 0; for (const b of DH_BOSS15) DH_BOSS.push(b);
  const DH_BBY = {}; for (const b of DH_BOSS15) DH_BBY[b.id] = b;
  for (const b of DH_BOSS15) { const [id, cat, n, v] = b.cos; const q = { id, cat, n, v, how: { boss: b.id } }; DH_COS.push(q); DH_CBY[id] = q; }
  // the golden zombie's kind (never in a level's normal mix)
  DH_ZK.gold = { n: 'Golden Zombie', hp: 45, spd: 8.5, r: 1.05, gear: 0, dps: 3, lv: 1, skin: '#ffd04a', shirt: '#c89020', pants: '#8a6010' };

  /* ---------- the save ---------- */
  // k: boss id -> times beaten; golds: golden zombies downed; gg: gears they paid; seenG: one has been seen
  function dhBossFix(v) {
    v = dhO(v) ? v : {}; const o = { k: {}, golds: Math.floor(dhN(v.golds, 0, 1e9, 0)), gg: Math.floor(dhN(v.gg, 0, 1e13, 0)) };
    if (dhO(v.k)) for (const id in v.k) if (DH_BBY[id]) o.k[id] = Math.floor(dhN(v.k[id], 0, 1e6, 0));
    return o;
  }
  const dhBx = () => { const d = dhS(); return d && d.bx; };

  /* ---------- sound: each boss's roar, the ground shaking, the golden chime ---------- */
  function dhBossSfx(k, b) {
    try {
      const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .01, p = b ? b.pitch : 1;
      if (k === 'roar') { auTone('sawtooth', 95 * p, 48 * p, 1.4, .3, out, t, .08); auTone('square', 140 * p, 62 * p, 1.2, .12, out, t + .05, .1); auNoise(1.3, .3, 'lowpass', 900 * p, 180, out, t, 1.4, true, .1); auTone('sine', 46 * p, 30 * p, 1.6, .35, out, t); }
      else if (k === 'slam') { auNoise(.7, .55, 'lowpass', 600, 60, out, t, 1, true); auTone('sine', 70, 28, .8, .5, out, t); }
      else if (k === 'whoosh') auNoise(.5, .25, 'bandpass', 400, 1800, out, t, 1.6);
      else if (k === 'boom') { auNoise(.9, .5, 'lowpass', 1200, 80, out, t, .8, true); auTone('sine', 90, 30, .9, .4, out, t); }
      else if (k === 'ice') { auRing(1400, [[1, .3], [1.5, .2], [2.4, .15]], .7, .25, out, t); auNoise(.6, .2, 'highpass', 3000, 6000, out, t); }
      else if (k === 'vanish') { auTone('sine', 880, 220, .6, .15, out, t); auTone('triangle', 660, 160, .7, .1, out, t + .05); }
      else if (k === 'down') { auTone('sawtooth', 120 * p, 30 * p, 2, .3, out, t, .05); auNoise(1.8, .35, 'lowpass', 700, 60, out, t + .2, 1, true); }
      else if (k === 'gold') { [0, .07, .14, .21, .3].forEach((dt, i) => auRing(988 * [1, 1.26, 1.5, 2, 2.52][i], [[1, .5], [2.01, .2], [3.1, .1]], .9, .22, out, t + dt)); }
      else if (k === 'goldSeen') { auRing(1320, [[1, .3], [1.5, .2]], .6, .14, out, t); auRing(1760, [[1, .3]], .6, .1, out, t + .12); }
    } catch (e) {}
  }

  /* ---------- the models ---------- */
  // a part of a boss: a group at its pivot holding a lit mesh, an outline and (optional) a glowing mesh that ignores light
  function dhbPart(B, parent, x, y, z, fn, glow) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    if (fn) { const b = new GB(); fn(b); const geo = b.build(); const m = new THREE.Mesh(geo, B.mat); g.add(m); const ol = new THREE.Mesh(geo, DHW.M.ol); g.add(ol); B.geos.push(geo); }
    if (glow) { const b = new GB(); glow(b); const geo = b.build(); g.add(new THREE.Mesh(geo, B.gmat)); B.geos.push(geo); }
    return g;
  }
  // the standard giant, then what makes each one itself
  // the bosses are built smooth: round parts get many more segments (thin wires, teeth and crystals keep their sharp low counts)
  const dSo = dS, dCo = dC, dKo = dK, dTo = dT;
  function dhwBossModel(bd) {
    const dS = (b, x, y, z, r, c, sx, sy, sz, seg) => dSo(b, x, y, z, r, c, sx, sy, sz, !seg || seg >= 8 ? Math.max(20, seg || 0) : seg);
    const dC = (b, x, y, z, r, h, c, rx, rz, seg, r2, ry) => dCo(b, x, y, z, r, h, c, rx, rz, !seg || seg >= 8 ? Math.max(22, seg || 0) : seg, r2, ry);
    const dK = (b, x, y, z, r, h, c, seg, ry) => dKo(b, x, y, z, r, h, c, !seg || seg >= 8 ? Math.max(16, seg || 0) : seg, ry);
    const dT = (b, x, y, z, R, t, c, rx, ry, seg, arc) => dTo(b, x, y, z, R, t, c, rx, ry, Math.max(24, seg || 0), arc);
    const B = { id: bd.id, g: new THREE.Group(), geos: [], fx: [], spin: [], extra: {} }, S = bd.skin, C = bd.shirt, Pn = bd.pants, k = '#1c1d21';
    B.mat = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, shininess: 18, specular: 0x222222, emissive: 0x000000 });
    B.gmat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
    if (bd.id === 'hollow') { B.mat.transparent = true; B.mat.opacity = .9; B.gmat.transparent = true; }
    const bp = B.bp = DH_BPLAN[bd.id] || 'bi', W = bd.big ? 1.25 : 1, T = bd.tall ? 1.35 : 1, hip = B.hip = bp === 'strider' ? 3.9 : bp === 'quad' ? 2.4 : 2.6 * T, root = new THREE.Group(); B.g.add(root); B.root = root;
    const legs = bp !== 'fly' && bp !== 'strider';   // the strider has nothing below the hips: it walks on the long legs where arms would be
    // legs
    B.legL = dhbPart(B, root, -1.05 * W, hip, 0, legs ? b => { dS(b, 0, 0, 0, .76 * W, Pn); dC(b, 0, -hip * .32, 0, .62 * W, hip * .66, Pn, 0, 0, 10, .74 * W); dS(b, 0, -hip * .6, .04, .62 * W, Pn); dC(b, 0, -hip * .78, 0, .5 * W, hip * .42, S, 0, 0, 10, .6 * W); dS(b, 0, -hip + .3, .25, .62 * W, dhMix(Pn, '#000', .3), 1, .55, 1.45); } : null);
    B.legR = dhbPart(B, root, 1.05 * W, hip, 0, legs ? b => { dS(b, 0, 0, 0, .76 * W, Pn); dC(b, 0, -hip * .32, 0, .62 * W, hip * .66, Pn, 0, 0, 10, .74 * W); dS(b, 0, -hip * .6, .04, .62 * W, Pn); dC(b, 0, -hip * .78, 0, .5 * W, hip * .42, S, 0, 0, 10, .6 * W); dS(b, 0, -hip + .3, .25, .62 * W, dhMix(Pn, '#000', .3), 1, .55, 1.45); } : null);
    // the body: a belly, a big chest, a belt
    B.body = dhbPart(B, root, 0, hip, 0, b => {
      dS(b, 0, 1.3, 0, 1.75 * W, C, 1.05, .85, .9, 14); dS(b, 0, 2.9, -.1, 2.05 * W, C, 1.18, .9, .95, 14); dC(b, 0, .55, 0, 1.75 * W, .5, dhMix(Pn, '#000', .2), 0, 0, 14);
      dB(b, 0, .55, 1.45 * W, .7, .6, .2, '#8a7a5a');
      dS(b, -2.1 * W, 3.7, 0, .95 * W, dhMix(C, '#000', .1)); dS(b, 2.1 * W, 3.7, 0, .95 * W, dhMix(C, '#000', .1));   // shoulders
      dC(b, 0, 4.4, .2, .7 * W, .8, S, 0, 0, 10);   // neck
    });
    // the head (a child of the body) with a jaw that opens
    B.head = dhbPart(B, B.body, 0, 4.8, .55, b => { dS(b, 0, .6, 0, 1.05, S, 1, .92, 1, 14); dS(b, 0, .95, .78, .3, dhMix(S, '#000', .15), 1.6, .5, .6, 8); dS(b, -.92, .55, 0, .26, S); dS(b, .92, .55, 0, .26, S); },
      b => { dS(b, -.38, .78, .9, .16, bd.c); dS(b, .38, .78, .9, .16, bd.c); });
    B.jaw = dhbPart(B, B.head, 0, .2, .35, b => { dS(b, 0, -.15, .35, .7, dhMix(S, '#000', .1), 1, .34, .66); for (let i = 0; i < 4; i++) dK(b, -.45 + i * .3, .14, .72, .08, .25, '#efe8d0', 4); });
    // the arms: long, hanging to the knees, with big fists
    // two-part arms: a heavy upper arm and, at the elbow, a forearm that thickens into a big fist with knuckles
    const UA = bp === 'strider' ? 3.7 : 2.2 * T, FA = bp === 'strider' ? 3.3 : 2.1 * T, Sk = dhMix(S, '#000', .1);
    const upper = b => { dS(b, 0, -.2, 0, .9 * W, C); dC(b, 0, -UA * .5, 0, .64 * W, UA, S, 0, 0, 10, .76 * W); dS(b, 0, -UA * .42, .2 * W, .56 * W, S, 1, 1.3, 1); dS(b, 0, -UA, 0, .7 * W, S); };
    const fore = b => { dS(b, 0, 0, 0, .66 * W, S); dC(b, 0, -FA * .45, 0, .7 * W, FA * .9, S, 0, 0, 10, .62 * W); dS(b, 0, -FA * .82, 0, .7 * W, S); dS(b, 0, -FA, .08, .95 * W, Sk, 1, .92, 1.08, 12); for (let i = 0; i < 4; i++) dS(b, -.48 * W + i * .32 * W, -FA - .55 * W, .55 * W, .24 * W, dhMix(S, '#fff', .08)); dC(b, 0, -FA * .62, 0, .7 * W, .18, dhMix(C, '#000', .25), 0, 0, 10); };
    // a lost arm leaves a stump: bolted metal on Scrapjaw, seaweed and barnacles on Tidebreaker
    const stump = b => { dS(b, 0, -.2, 0, .85 * W, C, 1, 1, 1, 12); dC(b, 0, -.7, 0, .6 * W, .9, S, 0, 0, 10, .66 * W); if (bd.id === 'scrap') { dC(b, 0, -1.2, 0, .68 * W, .25, '#6a6f78', 0, 0, 10); for (let i = 0; i < 4; i++) dS(b, Math.cos(i * 1.57) * .5, -1.2, Math.sin(i * 1.57) * .5, .1, '#c8ccd2'); dC(b, .15, -1.5, 0, .06, .5, '#c83a2a', .3, .2, 4); dC(b, -.15, -1.5, .1, .06, .45, '#2a6ac8', -.2, -.3, 4); } else { for (let i = 0; i < 5; i++) dC(b, Math.cos(i * 1.26) * .4, -1.5, Math.sin(i * 1.26) * .4, .06, 1, '#3a7a4a', rr(-.3, .3), rr(-.3, .3), 4); dS(b, .3, -1, .4, .18, '#c8c0a8'); } };
    // the strider's shoulder legs: a thick haunch, a knee, a long shin and a three-toed clawed foot
    const legUp = b => { dS(b, 0, -.1, 0, 1 * W, C); dC(b, 0, -UA * .5, 0, .58 * W, UA, Pn, 0, 0, 10, .82 * W); dS(b, 0, -UA * .3, .1, .7 * W, Pn, 1, 1.4, 1); dS(b, 0, -UA, 0, .6 * W, S); };
    const legLo = b => { dS(b, 0, 0, 0, .58 * W, S); dC(b, 0, -FA * .5, 0, .4 * W, FA, S, 0, 0, 10, .56 * W); dS(b, 0, -FA, 0, .5 * W, Sk); dS(b, 0, -FA - .15, .35, .55 * W, Sk, 1, .5, 1.5); for (let i = -1; i <= 1; i++) { const g = new THREE.ConeGeometry(.16, .9, 6); b.geo(g, M4(i * .32, -FA - .25, 1.15, Math.PI / 2 + .25, 0, 0), '#e8dcc0'); g.dispose(); } };
    const sl = bp === 'strider';
    B.armL = dhbPart(B, B.body, -2.3 * W, 3.7, 0, sl ? legUp : bp === 'arm1' ? stump : upper); B.armR = dhbPart(B, B.body, 2.3 * W, 3.7, 0, sl ? legUp : upper);
    B.foreL = dhbPart(B, B.armL, 0, -UA, 0, sl ? legLo : bp === 'arm1' ? null : fore); B.foreR = dhbPart(B, B.armR, 0, -UA, 0, sl ? legLo : fore);
    if (bp === 'arm1') { B.armR.scale.setScalar(1.3); B.fx.push(bd.id === 'scrap' ? ['zap', B.armL, 0, -1.6, 0] : ['dripA', B.armL, 0, -1.8, 0]); }
    const hand = A => { const g = new THREE.Group(); g.position.set(0, -FA, .1); A.add(g); return g; };
    B.handL = hand(B.foreL); B.handR = hand(B.foreR); B.head.scale.setScalar(1.15);
    B.h = bp === 'quad' ? hip + 4.5 : hip + 6.2; B.W = W;
    // ---- what makes each one itself ----
    const P = (parent, x, y, z, fn, glow) => dhbPart(B, parent, x, y, z, fn, glow);
    switch (bd.id) {
      case 'king': // a crown of traffic cones, a road-striped sash, a cape, a street-lamp sceptre
        P(B.head, 0, 1.45, 0, b => { dC(b, 0, 0, 0, .95, .35, '#e8b830', 0, 0, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; dK(b, Math.cos(a) * .72, .55, Math.sin(a) * .72, .22, .8, '#ff7a1a', 8); dC(b, Math.cos(a) * .72, .5, Math.sin(a) * .72, .17, .12, '#ffffff', 0, 0, 8); } });
        P(B.body, 0, 0, 0, b => { dR(b, 0, 2.4, 1.55, .9, 4.6, .15, '#1c1d21', 0, 0, .6); for (let i = 0; i < 4; i++) dR(b, -1 + i * .62, 1.3 + i * .78, 1.64, .25, .45, .05, '#ffd23f', 0, 0, .6); dR(b, 0, 2.2, -1.9, 4.4, 4.4, .2, '#5a1a7a', -.12, 0, 0); dB(b, 0, 4.2, -1.85, 4.6, .5, .5, '#e8e4da'); });
        P(B.handR, 0, 0, 0, b => { dC(b, 0, 2, 0, .14, 6, '#4a4e56', 0, 0, 8); dB(b, 0, 5.1, .4, .4, .3, 1, '#4a4e56'); }, b => dB(b, 0, 4.9, .8, .5, .2, .4, '#fff2c0'));
        break;
      case 'scrap': // an iron jaw, rusty plates, a buzzsaw arm, exhaust pipes
        P(B.jaw, 0, 0, 0, b => { dB(b, 0, -.3, .45, 1.9, .55, 1.2, '#7a7f88'); for (let i = 0; i < 6; i++) dK(b, -.75 + i * .3, .12, 1, .1, .4, '#c8ccd2', 4); dC(b, -.9, -.2, .5, .1, .15, '#3a3d44', Math.PI / 2, 0, 6); dC(b, .9, -.2, .5, .1, .15, '#3a3d44', Math.PI / 2, 0, 6); });
        P(B.body, 0, 0, 0, b => { dR(b, -2.2, 4, 0, 1.8, .3, 1.8, '#8a4a2a', 0, 0, .3); dR(b, 2.2, 4, 0, 1.8, .3, 1.8, '#7a4a2a', 0, 0, -.3); dR(b, 0, 2.8, 1.7, 2.2, 1.6, .2, '#8a5a3a', .1, 0, 0); for (const [x, y] of [[-.8, 3.4], [.8, 3.4], [-.8, 2.2], [.8, 2.2]]) dS(b, x, y, 1.85, .12, '#c8ccd2'); for (const x of [-.7, .7]) { dC(b, x, 4.6, -1.6, .25, 2.4, '#4a4040', -.3, 0, 8); } });
        B.extra.saw = P(B.handR, 0, -.2, .9, b => { dC(b, 0, 0, 0, 1.4, .12, '#c8ccd2', Math.PI / 2, 0, 18); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dK(b, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0, .12, .3, '#e8ecf0', 4); } dC(b, 0, 0, 0, .3, .2, '#3a3d44', Math.PI / 2, 0, 8); });
        B.spin.push([B.extra.saw, 'z', 14]); B.fx.push(['smoke', B.body, -.7, 6, -2], ['smoke', B.body, .7, 6, -2]);
        break;
      case 'dust': // a skull mask with horns, a poncho, cloth wraps; dust swirling round
        P(B.head, 0, 0, 0, b => { dS(b, 0, .7, .3, 1.02, '#efe6cc', 1, .9, .9, 12); for (const s of [-1, 1]) { dC(b, s * 1.1, 1.2, .1, .14, 1.2, '#efe6cc', 0, s * 1.1, 6, .04); } dB(b, 0, .1, .9, .7, .3, .2, '#c8b890'); }, b => { dS(b, -.38, .78, 1.05, .15, '#ffb030'); dS(b, .38, .78, 1.05, .15, '#ffb030'); });
        P(B.body, 0, 0, 0, b => { dK(b, 0, 3.2, 0, 3.4, 3.8, '#a8784a', 10); for (let i = 0; i < 10; i++) dB(b, Math.cos(i / 10 * TAU) * 3.1, 1.4, Math.sin(i / 10 * TAU) * 3.1, .5, .5, .1, '#8a5a3a'); dC(b, 0, 2.9, 0, 2, .25, '#c84a2a', 0, 0, 14); });
        B.fx.push(['dust']);
        break;
      case 'over': // bark, moss, mushrooms on the shoulders, branches with leaves out of the back
        P(B.body, 0, 0, 0, b => { for (const s of [-1, 1]) { dC(b, s * 2.1, 4.4, 0, .45, .35, '#e8dcc0', 0, 0, 10); dS(b, s * 2.1, 4.7, 0, .7, '#c83a2a', 1, .5, 1, 10); dS(b, s * 2.4, 4.5, .4, .3, '#e8e0c8', 1, .5, 1); }
          for (const [x, y, rz] of [[-.8, 5, .5], [.9, 5.3, -.6], [0, 5.6, 0]]) { dC(b, x, y + 1, -1.2, .2, 2.6, '#5a3e2a', -.4, rz, 6); dS(b, x * 1.8, y + 2.4, -1.8, 1.1, '#3f7a34', 1, .8, 1, 8); dS(b, x * 1.8 + .5, y + 2.1, -1.4, .7, '#4f8a3a'); }
          for (let i = 0; i < 9; i++) dS(b, rr(-1.6, 1.6), rr(1, 4), 1.55, .32, i & 1 ? '#4a7a3a' : '#5a8a42', 1, .6, .4, 6); });
        P(B.armL, 0, 0, 0, b => { for (let i = 0; i < 3; i++) dC(b, .4, -.5 - i * .6, .5, .06, .8, '#3f6a32', .6, 0, 4); }); P(B.foreL, 0, 0, 0, b => { for (let i = 0; i < 3; i++) dC(b, -.3, -.4 - i * .5, .55, .06, .7, '#4f8a3a', .5, 0, 4); });
        B.fx.push(['leaf']);
        break;
      case 'frost': // ice spikes on shoulders and back, an icicle beard, frosty breath
        P(B.body, 0, 0, 0, b => { for (const [x, y, z, rx, rz, h] of [[-2.2, 4.4, 0, 0, .5, 1.8], [-2.5, 4, .4, .3, .9, 1.3], [2.2, 4.4, 0, 0, -.5, 1.8], [2.5, 4, .4, .3, -.9, 1.3], [0, 4.8, -1.6, -.7, 0, 2.2], [-.8, 4.2, -1.8, -.8, .3, 1.6], [.8, 4.2, -1.8, -.8, -.3, 1.6]]) { const g = new THREE.ConeGeometry(.35, h, 6); b.geo(g, M4(x, y + h / 2, z, rx, 0, rz), '#c8f0ff'); g.dispose(); } });
        P(B.jaw, 0, 0, 0, b => { for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(.12, .7 + (i % 2) * .3, 5); b.geo(g, M4(-.5 + i * .25, -.7, .55, Math.PI, 0, 0), '#e0f8ff'); g.dispose(); } });
        B.fx.push(['frost']);
        break;
      case 'behe': // welded plates, hazard stripes, a furnace chest, smokestacks, a wrecking ball
        P(B.body, 0, 0, 0, b => { dB(b, 0, 3, 1.95, 2.6, 2.6, .3, '#4a4e56'); for (let i = 0; i < 4; i++) dB(b, 0, 2.4 + i * .4, 2.3, 2, .1, .12, '#2a2626'); for (let i = 0; i < 6; i++) dB(b, -1.3 + i * .52, 4.45, 1.98, .26, .3, .3, i & 1 ? '#1c1d21' : '#e8b830'); for (const s of [-1, 1]) { dC(b, s * 1.1, 6, -1.7, .38, 3.2, '#3a3434', 0, 0, 10); dC(b, s * 1.1, 7.6, -1.7, .48, .3, '#2a2626', 0, 0, 10); dR(b, s * 2.6, 4, 0, 1.6, .3, 2.2, '#5a5f68', 0, 0, s * -.4); } },
          b => { dB(b, 0, 3, 2.24, 1.8, 1.6, .06, '#ff8a2a'); dB(b, 0, 2.7, 2.27, 1.4, .6, .04, '#ffd040'); });
        B.extra.ball = P(B.handL, 0, -.6, 0, b => { for (let i = 0; i < 5; i++) dT(b, 0, -i * .45, 0, .2, .07, '#9aa0a8', 0, i & 1 ? Math.PI / 2 : 0, 8); dS(b, 0, -3, 0, 1.2, '#3a3d44', 1, 1, 1, 12); for (let i = 0; i < 6; i++) dK(b, Math.cos(i) * 1.1, -3 + Math.sin(i * 2) * .9, Math.sin(i) * 1.1, .15, .5, '#6a6f78', 4); });
        B.fx.push(['smoke', B.body, -1.1, 7.8, -1.7], ['smoke', B.body, 1.1, 7.8, -1.7]);
        break;
      case 'hollow': // a tall ragged cloak, white eyes, wisps; it floats
        P(B.root, 0, 0, 0, b => { dC(b, 0, 2.2, 0, 2.6, 4.6, '#1c1828', 0, 0, 14, 1.4); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; dK(b, Math.cos(a) * 2.4, .4, Math.sin(a) * 2.4, .4, 1.2, '#14101c', 4); } });
        P(B.head, 0, 0, 0, b => { dK(b, 0, 1.4, -.1, 1.3, 2.4, '#14101c', 10); }, b => { dS(b, -.36, .75, .95, .2, '#f0ecff'); dS(b, .36, .75, .95, .2, '#f0ecff'); });
        B.fx.push(['wisp']); B.float = 1;
        break;
      case 'red': // grey stone with glowing red cracks, horns
        P(B.head, 0, 0, 0, b => { for (const s of [-1, 1]) { const g = new THREE.ConeGeometry(.25, 1.5, 6); b.geo(g, M4(s * .75, 1.5, -.1, -.3, 0, s * -.5), '#2a2422'); g.dispose(); } }, b => { dS(b, -.38, .78, .92, .2, '#ff2a1a'); dS(b, .38, .78, .92, .2, '#ff2a1a'); });
        P(B.body, 0, 0, 0, null, b => { for (const [x, y, rz, l] of [[-.6, 3, .4, 1.6], [.7, 2.6, -.5, 1.4], [0, 1.5, .1, 1.2], [-1, 1.8, -.8, 1], [.9, 3.8, .7, 1.1]]) dR(b, x, y, 1.98, .12, l, .06, '#ff3a1a', 0, 0, rz); for (const s of [-1, 1]) dR(b, s * 2.2, 3.7, .9, .1, .9, .05, '#ff5a2a', 0, 0, s * .5); });
        P(B.armL, 0, 0, 0, null, b => { dR(b, 0, -1.1, .7, .08, 1.2, .04, '#ff3a1a', 0, 0, .3); }); P(B.foreR, 0, 0, 0, null, b => { dR(b, 0, -.9, .62, .08, 1.1, .04, '#ff3a1a', 0, 0, -.3); });
        B.fx.push(['ember']);
        break;
      case 'burrow': // a miner's helmet and lamp, huge digging claws
        P(B.head, 0, 0, 0, b => { dS(b, 0, 1, 0, 1.12, '#e8b830', 1, .7, 1, 12); dC(b, 0, .85, 0, 1.3, .12, '#c89820', 0, 0, 14); dC(b, 0, 1.2, 1.05, .25, .3, '#3a3d44', Math.PI / 2, 0, 10); }, b => dC(b, 0, 1.2, 1.22, .19, .05, '#fff6c0', Math.PI / 2, 0, 10));
        for (const H of [B.handL, B.handR]) P(H, 0, 0, 0, b => { for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry(.22, 1.4, 5); b.geo(g, M4(-.45 + i * .45, -.9, .4, .5, 0, 0), '#c8ccd2'); g.dispose(); } });
        B.extra.lamp = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 12, 1, true), DHW.M.glow.clone()); B.extra.lamp.material.color.set('#fff2c0'); B.extra.lamp.material.opacity = .25; B.extra.lamp.rotation.x = Math.PI / 2 + .25; B.extra.lamp.position.set(0, 1.2 - 1.1, 5.6); B.head.add(B.extra.lamp);
        break;
      case 'tide': // barnacles, seaweed, a torn captain's hat, an anchor
        P(B.head, 0, 0, 0, b => { dC(b, 0, 1.45, 0, 1.15, .5, '#1c2a3a', 0, 0, 12, .9); dC(b, 0, 1.2, 0, 1.5, .1, '#1c2a3a', 0, 0, 14); dS(b, 0, 1.5, .9, .18, '#d8b040'); });
        P(B.body, 0, 0, 0, b => { for (let i = 0; i < 12; i++) dS(b, rr(-1.8, 1.8), rr(1, 4.2), rr(.8, 1.9), .2, '#c8c0a8', 1, .7, 1, 6); for (let i = 0; i < 6; i++) dC(b, -1.5 + i * .6, 1 + (i % 2) * .5, 1.6, .06, 1.6, '#3a7a4a', .2, 0, 4); });
        P(B.handR, 0, 0, 0, b => { dC(b, 0, -1.2, .3, .16, 3, '#4a4e56', 0, 0, 8); dT(b, 0, -2.7, .3, .9, .14, '#4a4e56', 0, Math.PI / 2, 12, Math.PI); dB(b, 0, .2, .3, 1.2, .2, .2, '#4a4e56'); dT(b, 0, .5, .3, .3, .08, '#4a4e56', 0, Math.PI / 2, 10); });
        B.fx.push(['drip']);
        break;
      case 'cinder': // charcoal skin with glowing lava cracks, a burning head
        P(B.body, 0, 0, 0, null, b => { for (let i = 0; i < 9; i++) dR(b, rr(-1.5, 1.5), rr(1, 4), 1.9 + rr(-.2, .1), .1, rr(.6, 1.3), .05, i & 1 ? '#ff7a1a' : '#ffb02a', 0, 0, rr(-.8, .8)); dB(b, 0, 2.6, 1.98, 1, .8, .05, '#ff9a2a'); });
        P(B.head, 0, 0, 0, null, b => { dS(b, -.38, .78, .92, .18, '#ffd040'); dS(b, .38, .78, .92, .18, '#ffd040'); dR(b, 0, .2, .95, .9, .1, .05, '#ff7a1a'); });
        B.fx.push(['fire', B.head, 0, 1.6, 0], ['ember']);
        break;
      case 'wander': // very tall, a wide straw hat, a tattered poncho, a lantern on a pole
        P(B.head, 0, 0, 0, b => { dC(b, 0, 1.3, 0, 2.1, .12, '#c8a860', 0, 0, 16); dK(b, 0, 1.8, 0, 1.1, 1.1, '#b8984a', 14); dC(b, 0, 1.45, 0, 1.05, .2, '#8a3a2a', 0, 0, 14); });
        P(B.body, 0, 0, 0, b => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; dR(b, Math.cos(a) * 1.9, 2.6 + Math.sin(i * 2.3) * 1.2, Math.sin(a) * 1.7, .7, 2.4, .12, i & 1 ? '#8a7a5a' : '#6a5a3a', 0, -a, 0); } for (let i = 0; i < 5; i++) dK(b, 0, 1.6 + i * .8, -2, .35, 1.2, '#4a3a2a', 5); });
        break;
      case 'bog': // bloated, moss, lily pads, reeds growing on its back, a wide frog mouth
        P(B.body, 0, 0, 0, b => { for (let i = 0; i < 6; i++) dC(b, rr(-1.6, 1.6), rr(1.4, 4), rr(1.5, 1.95), .5, .06, '#3a8a3a', Math.PI / 2 - .3, 0, 10); for (let i = 0; i < 8; i++) dC(b, -1.4 + i * .4, 5.4, -1.4, .05, 2 + (i % 3) * .6, '#7a8a3a', -.3, (i - 3.5) * .08, 4); for (let i = 0; i < 4; i++) dC(b, -1.2 + i * .8, 6.6 + (i % 2) * .5, -1.8, .14, .6, '#5a3a22', -.3, 0, 6); });
        P(B.jaw, 0, 0, 0, b => dB(b, 0, -.25, .4, 2, .5, 1, dhMix(bd.skin, '#000', .2)));
        B.fx.push(['bubble']);
        break;
      case 'jugg': // armour plates (they come off as it weakens), a car-door shield
        B.extra.plates = [];
        B.extra.plates.push(P(B.body, 0, 0, 0, b => { dB(b, 0, 3, 2, 3, 2.8, .4, '#8a9099'); dB(b, 0, 3, 2.22, 2.2, .4, .05, '#e8b830'); for (const [x, y] of [[-1.2, 4.1], [1.2, 4.1], [-1.2, 1.9], [1.2, 1.9]]) dS(b, x, y, 2.22, .14, '#c8ccd2'); }));
        B.extra.plates.push(P(B.body, 0, 0, 0, b => { for (const s of [-1, 1]) dR(b, s * 2.4, 4.3, 0, 2, .4, 2.4, '#7a8088', 0, 0, s * -.35); }));
        B.extra.plates.push(P(B.head, 0, 0, 0, b => { dS(b, 0, .85, 0, 1.15, '#6a6f78', 1, .85, 1.05, 12); dB(b, 0, .78, 1.02, 1.4, .18, .1, '#1c1d21'); }));
        P(B.handL, 0, 0, 0, b => { dB(b, 0, .4, 1, 2.6, 2.2, .25, '#a83a2a'); dB(b, 0, .9, 1.14, 2, .9, .05, '#24303c'); dB(b, .8, .2, 1.14, .4, .12, .05, '#c8ccd2'); });
        break;
      case 'mon': // golden armour, a purple cape, a spiked crown with a gem, golden shards circling
        P(B.head, 0, 0, 0, b => { dC(b, 0, 1.45, 0, 1, .4, '#e8b830', 0, 0, 14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dK(b, Math.cos(a) * .85, 1.95, Math.sin(a) * .85, .14, .7 + (i % 2) * .4, '#ffd04a', 5); } }, b => dS(b, 0, 1.55, 1, .2, '#ff4ad8'));
        P(B.body, 0, 0, 0, b => { dS(b, 0, 2.9, .3, 2, '#d8a82a', 1.15, .85, .9, 14); for (const s of [-1, 1]) { dS(b, s * 2.2, 3.9, 0, 1.15, '#e8b830', 1, .7, 1, 12); for (let i = 0; i < 3; i++) dK(b, s * (2.2 + i * .3), 4.5, -.3 + i * .3, .14, .7, '#ffd04a', 5); } dB(b, 0, 2.9, 2.05, .9, .9, .1, '#5a2a8a'); }, b => dS(b, 0, 2.9, 2.15, .3, '#ff4ad8'));
        B.extra.cape = P(B.body, 0, 4.5, -1.6, b => { dR(b, 0, -2.6, 0, 4.4, 5.4, .18, '#5a2a8a', .1, 0, 0); dB(b, 0, -.1, 0, 4.6, .4, .4, '#e8b830'); });
        B.extra.ring = new THREE.Group(); B.extra.ring.position.y = hip + 4; root.add(B.extra.ring);
        for (let i = 0; i < 6; i++) { const g = P(B.extra.ring, Math.cos(i / 6 * TAU) * 4.2, 0, Math.sin(i / 6 * TAU) * 4.2, null, b => { dK(b, 0, 0, 0, .3, .9, '#ffd04a', 4); dK(b, 0, -.8, 0, .3, .7, '#ffe8a0', 4); }); g.rotation.x = Math.PI; }
        P(B.handR, 0, 0, 0, b => { dC(b, 0, 2, 0, .14, 7, '#e8b830', 0, 0, 8); dS(b, 0, 5.6, 0, .4, '#e8b830'); }, b => dS(b, 0, 6.1, 0, .35, '#ff4ad8'));
        B.fx.push(['shard']);
        break;
    }
    // ---- the body plan ----
    B.lean = bp === 'quad' ? (bd.id === 'bog' ? 1 : 1.2) : bp === 'strider' ? .3 : 0;
    if (bp === 'strider') {   // a long whip of a tail (it hangs off the back of the leaning body) with the lantern on its tip
      B.tail = P(B.body, 0, .6, -1.2, b => { for (let i = 0; i < 6; i++) { dC(b, 0, -.6 - i * 1.05, -i * .12, .75 - i * .1, 1.15, i & 1 ? S : dhMix(S, '#000', .12), -.1, 0, 8, .68 - i * .1); dK(b, 0, -.6 - i * 1.05, -.6 - i * .12 + (.75 - i * .1) * -.4, .16, .6, '#4a3a2a', 4); } });
      B.tail.rotation.x = .8; B.lantern = P(B.tail, 0, -6.6, -.7, b => { dC(b, 0, -.5, 0, .03, 1, '#2a2a2e', 0, 0, 4); dC(b, 0, -1.3, 0, .38, .8, '#3a3d44', 0, 0, 8, .3); dK(b, 0, -.75, 0, .42, .35, '#3a3d44', 8); }, b => dS(b, 0, -1.3, 0, .3, '#ffc860'));
    }
    if (bp === 'fly' && bd.id === 'dust') { B.tor = P(root, 0, 0, 0, b => { for (let i = 0; i < 6; i++) dT(b, 0, .4 + i * .5, 0, .5 + i * .3, .22, i & 1 ? '#c8a878' : '#a8885a', Math.PI / 2, 0, 12); dC(b, 0, 1.6, 0, 2, 3.2, '#b89868', 0, 0, 12, .3); }); B.spin.push([B.tor, 'y', 7]); B.float = 1; }
    if (bp === 'fly' && bd.id === 'hollow') B.float = 1;
    if (bp === 'wing') {   // bat wings of cooling lava: bony struts, a dark skin with glowing veins
      const wing = sd => b => { dC(b, sd * 2.6, .6, 0, .2, 5.2, '#2a2420', 0, sd * -1.35, 8, .12); for (let i = 0; i < 3; i++) dC(b, sd * (2.2 + i * 1.3), -1, 0, .12, 3.4 - i * .4, '#2a2420', 0, sd * (.15 - i * .3), 6, .05);
        dR(b, sd * 2.4, -.9, 0, 3.4, 3.2, .08, '#4a1a14', 0, 0, sd * .1); dR(b, sd * 4.6, -.6, 0, 1.8, 2.8, .08, '#3a1410', 0, 0, sd * -.25); dK(b, sd * 5.3, 1.3, 0, .14, .7, '#e8dcc0', 4); };
      const vein = sd => b => { for (let i = 0; i < 4; i++) dR(b, sd * (1.6 + i * .9), -.8 + (i % 2) * .4, .06, .06, 2.2, .03, '#ff7a1a', 0, 0, sd * (.3 - i * .2)); };
      B.wL = P(B.body, -1, 3.8, -1.5, wing(-1), vein(-1)); B.wR = P(B.body, 1, 3.8, -1.5, wing(1), vein(1)); B.float = 2;
    }
    // a shadow under it
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0x000000, { map: X.shadowTex, transparent: true, depthWrite: false, opacity: .5 })); sh.scale.set(7 * W, 1, 6 * W); sh.position.y = .05; B.g.add(sh); B.sh = sh;
    B.g.traverse(o => { o.frustumCulled = false; });
    return B;
  }
  function dhwBossFree(B) { if (!B) return; if (B.g.parent) B.g.parent.remove(B.g); for (const g of B.geos) g.dispose(); B.mat.dispose(); B.gmat.dispose(); }

  /* ---------- drawing a boss every frame (from the zombie pass) ---------- */
  function dhwBossDraw(z, dt) {
    const bd = z.boss; let B = DHW.boss; if (!B || B.id !== bd.id) { dhwBossFree(B); B = DHW.boss = dhwBossModel(bd); DHW.sc.add(B.g); }
    B.g.visible = true; B.used = true; const t = DHW.t, run = DH.run; z.wph = (z.wph || 0) + dt * (z.stunT > 0 ? 0 : (z.dash > 0 ? 9 : 4.2));
    const s = Math.sin(z.wph), sc = z.bsc || 1;
    let y = 0, tilt = 0; const E = z.emerge != null ? Math.min(1, z.emerge) : 1;
    if (z.die) { const k2 = Math.min(1, z.die / 1.6); tilt = k2 * 1.3; y = -k2 * 3; }
    if (z.under) y = -B.h * sc * .9; else if (E < 1) y = -B.h * sc * (1 - E * E * (3 - 2 * E)) * .95;
    if (B.float) y += (B.float === 2 ? 3.2 : 1) + Math.sin(t * (B.float === 2 ? 3 : 2)) * (B.float === 2 ? .7 : .35);
    B.g.position.set(z.x, y, z.z); B.g.rotation.set(0, Math.PI / 2 - z.a, 0); B.root.rotation.x = -tilt; B.g.scale.setScalar(sc);
    // poses: roaring (its entrance), clawing at the hull, winding up a throw, walking
    const roar = z.roarT > 0, cling = !!z.cling, wind = z.windT > 0;
    let aL = -s * .55, aR = s * .55, zL = -.14, zR = .14, jaw = .05, hx = 0, lean = .08, eL = -.35 - Math.max(0, s) * .3, eR = -.35 - Math.max(0, -s) * .3, ezL = 0, ezR = 0;
    if (roar) { const k = Math.min(1, z.roarT * 2); aL = -.5 * k; aR = -.5 * k; zL = -1.9 * k + Math.sin(t * 9) * .12; zR = 1.9 * k - Math.sin(t * 9) * .12; eL = eR = 0; ezL = -1.1 * k; ezR = 1.1 * k; jaw = .55 + Math.sin(t * 30) * .08; hx = -.35 * k; lean = -.15 * k; }
    else if (cling) { const c = Math.sin(t * 7); aL = -1.4 - c * .9; aR = -1.4 + c * .9; eL = -.5 - Math.max(0, c) * .6; eR = -.5 - Math.max(0, -c) * .6; jaw = .35 + Math.abs(c) * .2; lean = .3; }
    else if (wind) { aR = -2.9; zR = .4; eR = -1.4; jaw = .3; }
    else if (z.slamT > 0) { const q = z.slamT > .25 ? 1 : z.slamT / .25; aL = aR = -2.9 * q - .3; eL = eR = -.3 * q; jaw = .4; }
    const still = z.stunT > 0 || cling; let lg = still ? 0 : s * .55, bob = Math.abs(Math.cos(z.wph)) * .18;
    // crawlers lean onto their fists and walk on all fours (diagonal pairs together), and rear up to roar or claw
    if (B.bp === 'quad') { const up = roar || cling || wind || z.slamT > 0, tl = up ? .25 : B.lean; B.cl = B.cl == null ? tl : B.cl + (tl - B.cl) * Math.min(1, dt * 5);
      if (!up) { aL = -B.cl + lg * .9; aR = -B.cl - lg * .9; zL = -.18; zR = .18; eL = eR = -.15; ezL = ezR = 0; } lean = B.cl; hx -= B.cl * .85; bob *= 1.6; }
    else if (B.bp === 'strider') {   // it strides on its shoulder legs (knees bending back), its tail swinging behind with the lantern
      lean = B.lean + (roar ? -.25 : cling ? .25 : 0); hx -= lean * .85; const st = still && !cling ? 0 : s * .75;
      aL = -lean - st; aR = -lean + st; zL = -.08; zR = .08; eL = .25 + Math.max(0, s) * .55; eR = .25 + Math.max(0, -s) * .55; ezL = ezR = 0; bob *= 2.4;
      if (cling) { const c = Math.sin(t * 8); aL = -lean - .9 - c * .5; aR = -lean - .9 + c * .5; eL = eR = .9; }
      if (B.tail) { B.tail.rotation.z = Math.sin(z.wph * .5) * .3; B.tail.rotation.x = .8 + (roar ? -.7 : Math.sin(t * 2) * .08); if (B.lantern) B.lantern.rotation.set(-(B.tail.rotation.x + lean), 0, -B.tail.rotation.z); } }
    else if (B.bp === 'fly' || B.bp === 'wing') { lg = Math.sin(t * 2 + .5) * .2; bob = 0; if (B.wL) { const f = Math.sin(t * (z.dash > 0 ? 14 : 7)); B.wL.rotation.set(0, .25, -.55 - f * .55); B.wR.rotation.set(0, -.25, .55 + f * .55); } }
    B.legL.rotation.x = lg; B.legR.rotation.x = B.bp === 'fly' || B.bp === 'wing' ? Math.sin(t * 2) * .2 : -lg;
    B.armL.rotation.set(aL, 0, zL); B.armR.rotation.set(aR, 0, zR); B.foreL.rotation.set(eL, 0, ezL); B.foreR.rotation.set(eR, 0, ezR); B.jaw.rotation.x = jaw; B.head.rotation.x = hx + Math.sin(t * 1.3) * .05; B.body.rotation.x = lean; B.body.position.y = B.hip + bob;
    for (const [g, ax, v] of B.spin) g.rotation[ax] += v * dt;
    if (B.extra.ring) { B.extra.ring.rotation.y += dt * .8; B.extra.ring.position.y = B.h - 1 + Math.sin(t * 1.5) * .3; }
    if (B.extra.cape) B.extra.cape.rotation.x = -.15 - Math.abs(Math.sin(z.wph)) * .15 - (z.dash > 0 ? .5 : 0);
    if (B.extra.ball) B.extra.ball.rotation.x = Math.sin(t * 2.4) * .5;
    if (B.extra.plates) B.extra.plates.forEach((p, i) => { p.visible = i < (z.plates || 0); });
    if (B.extra.lamp) B.extra.lamp.material.opacity = .14 + .2 * Math.min(1, (DHX.nightK || 0) + (DHW.env && DHW.env.tunnel ? 1 : 0));
    // hit flash, vanishing
    const fl = Math.min(1, (z.fl || 0) * 8); B.mat.emissive.setRGB(fl, fl * .9, fl * .7);
    if (bd.id === 'hollow') { const o = z.hideT > 0 ? .08 : .9; B.mat.opacity += (o - B.mat.opacity) * Math.min(1, dt * 6); B.gmat.opacity = Math.min(1, B.mat.opacity + .3); B.sh.visible = z.hideT <= 0; }
    // its glow on the road and its own effects
    if (!z.under) { const gk = 7 * (bd.big ? 1.3 : 1) * (1 + Math.sin(t * 5) * .1), o = dhFx('glow', z.x, .08, z.z, 0, 0, 0, 1, gk, gk, bd.c); if (o) o.once = 1; }
    if (!z.die && !z.under && (z.hideT || 0) <= 0) for (const f of B.fx) dhbFx(f, B, z, dt);
    if (z.under && Math.random() < dt * 14) dhPuff(z.x + rr(-1, 1), .2, z.z + rr(-1, 1), 1, '#8a7a5a', 1);
  }
  const DHBV = { v: null };
  function dhbWorld(g, x, y, z) { if (!DHBV.v) DHBV.v = new THREE.Vector3(); g.updateMatrixWorld(true); return DHBV.v.set(x, y, z).applyMatrix4(g.matrixWorld); }
  function dhbFx(f, B, z, dt) {
    const k = f[0], R = () => Math.random();
    if (k === 'smoke' && R() < dt * 8) { const p = dhbWorld(f[1], f[2], f[3], f[4]); dhPuff(p.x, p.y, p.z, 1, '#3a3838', .9); }
    else if (k === 'fire' && R() < dt * 22) { const p = dhbWorld(f[1], f[2], f[3], f[4]); dhFire(p.x + rr(-.4, .4), p.y, p.z + rr(-.4, .4), 0, 3, 0, 1.1); }
    else if (k === 'dust' && R() < dt * 16) { const a = R() * TAU, r = rr(3, 6); dhFx('puff', z.x + Math.cos(a) * r, rr(.5, 5), z.z + Math.sin(a) * r, -Math.sin(a) * 6, rr(0, 1), Math.cos(a) * 6, rr(.6, 1.1), 1, 2.2, '#d8b888'); }
    else if (k === 'leaf' && R() < dt * 5) dhFx('spark', z.x + rr(-2, 2), rr(4, 8), z.z + rr(-2, 2), rr(-1, 1), -1, rr(-1, 1), 1.4, .3, .25, R() < .5 ? '#5a9a3a' : '#9ac85a');
    else if (k === 'frost' && R() < dt * 14) dhFx('spark', z.x + rr(-3, 3), rr(1, 8), z.z + rr(-3, 3), 0, rr(-.5, .5), 0, rr(.6, 1.2), .2, .05, '#e8faff');
    else if (k === 'ember' && R() < dt * 12) dhFx('spark', z.x + rr(-2.5, 2.5), rr(1, 7), z.z + rr(-2.5, 2.5), 0, rr(1.5, 3), 0, rr(.6, 1), .18, .04, R() < .5 ? '#ff3a1a' : '#ffb02a');
    else if (k === 'wisp' && R() < dt * 10) dhFx('puff', z.x + rr(-2, 2), rr(.3, 3), z.z + rr(-2, 2), 0, rr(.5, 1.5), 0, rr(.8, 1.3), .8, 1.6, '#2a2238');
    else if (k === 'drip' && R() < dt * 12) dhFx('spark', z.x + rr(-2, 2), rr(2, 6), z.z + rr(-2, 2), 0, -6, 0, .5, .14, .1, '#8ad8ff');
    else if (k === 'bubble' && R() < dt * 8) dhFx('spark', z.x + rr(-3, 3), .3, z.z + rr(-3, 3), 0, rr(1, 2), 0, 1, .35, .1, '#9aff5a');
    else if (k === 'zap' && R() < dt * 6) { const p = dhbWorld(f[1], f[2], f[3], f[4]); dhSparks(p.x, p.y, p.z, 3, R() < .5 ? '#9ad8ff' : '#ffd27a'); }
    else if (k === 'dripA' && R() < dt * 8) { const p = dhbWorld(f[1], f[2], f[3], f[4]); dhFx('spark', p.x, p.y, p.z, 0, -5, 0, .5, .14, .1, '#8ad8ff'); }
    else if (k === 'shard' && R() < dt * 10) dhFx('spark', z.x + rr(-4, 4), rr(2, 9), z.z + rr(-4, 4), 0, rr(.5, 1.5), 0, rr(.6, 1), .16, .02, R() < .5 ? '#ffd04a' : '#ff8ae8');
  }
  // the model stays only while there is a boss on the road
  function dhwBossTidy() { const B = DHW.boss; if (!B) return; if (!B.used) B.g.visible = false; B.used = false; }

  /* ---------- the fight ---------- */
  DH.bfx = { fire: 1, spd: 1 };
  function dhBossSpawn2() {
    const r = DH.run, F = DHW.fort, b = r.wave.boss, lap = Math.floor((r.L / 10 - 1) / DH_BOSS.length);
    const z = dhZMake('big', 0, F.minZ - 60), hp = 420 * r.lv.hpMul * (1 + r.L / 40) * (1 + lap * .5) * (b.big ? 1.15 : 1);
    Object.assign(z, { boss: b, hp, max: hp, sc: 4.6, bsc: 1.45, r: 3.6 * (b.big ? 1.15 : 1), spd: (b.tall ? 5 : 4.2) * r.lv.spdMul, dps: 22 * r.lv.dmgMul, gear: 0, arm: 2 * r.lv.hpMul, stunT: 3.4, roarT: 2.2, emerge: 0, abT: 7, abI: 0, plates: b.plates || 0, plateHp: hp * .12, lap });
    r.boss = z; DH.bfx = { fire: 1, spd: 1 }; DHW.bcam = 3.4; DHW.shake = 1.6;
    dhBossSfx('roar', b); setTimeout(() => dhBossSfx('roar', b), 1500); dhSfx('boss');
    for (let i = 0; i < 4; i++) setTimeout(() => { if (DH.run === r && !z.die) { dhRing(z.x, z.z, 6 + i * 5, b.c, .7); dhPuff(z.x + rr(-3, 3), .3, z.z + rr(-3, 3), 6, '#8a7a5a', 1.6); } }, i * 220);
    dhuBossIntro(z);
  }
  // armour, vanishing, burrowing: what reaches it
  function dhBossDmg(z, dmg) {
    if (z.under || z.hideT > 0 || z.emerge < .6) return 0;
    if (z.plates > 0) { dmg *= .3; z.plateHp -= dmg * 3; if (z.plateHp <= 0) { z.plates--; z.plateHp = z.max * .12; dhBossSfx('boom', z.boss); dhSparks(z.x, 6, z.z, 24, '#c8ccd2'); dhPuff(z.x, 5, z.z, 10, '#9aa0a8', 1.2); DHW.shake = .8; if (typeof dhuRoamToast === 'function') dhuRoamToast(z.plates ? 'Armour plate broken! ' + z.plates + ' left' : 'All armour broken: it is open!', 'bolt'); } }
    return dmg;
  }
  // a projectile from its hand to the fortress
  function dhBossThrow(z, kind) {
    const r = DH.run, F = DHW.fort, tx = r.F.x + rr(-F.half * .6, F.half * .6), tz = rr(F.minZ + 1, Math.min(F.maxZ, F.minZ + 14)), B = DHW.boss;
    const hp = B ? dhbWorld(B.handR, 0, 0, 0) : { x: z.x, y: 6, z: z.z };
    r.bp = r.bp || []; r.bp.push({ k: kind, x: hp.x, y: hp.y, z: hp.z, x0: hp.x, y0: hp.y, z0: hp.z, tx, tz, t: 0, T: 1.25, dmg: 26 * r.lv.dmgMul });
    dhBossSfx('whoosh');
  }
  function dhBossProjStep(dt) {
    const r = DH.run; if (!r.bp || !r.bp.length) return; const F = DHW.fort, sp = r.spd;
    for (let i = r.bp.length - 1; i >= 0; i--) {
      const p = r.bp[i]; p.t += dt; const k = Math.min(1, p.t / p.T); p.tz += 0; p.z0 += sp * dt;   // it keeps up with the road
      p.x = p.x0 + (p.tx - p.x0) * k; p.z = p.z0 + (p.tz - p.z0) * k; p.y = p.y0 * (1 - k) + Math.sin(k * Math.PI) * 9 + .5;
      const c = { scrap: '#9aa0a8', ice: '#c8f0ff', fire: '#ff7a1a', anchor: '#4a4e56', star: '#ffd04a' }[p.k] || '#ffffff';
      const o = dhFx(p.k === 'ice' || p.k === 'star' ? 'gem' : p.k === 'fire' ? 'fire' : 'gem', p.x, p.y, p.z, 0, 0, 0, 1, p.k === 'anchor' ? 1.1 : .8, p.k === 'anchor' ? 1.1 : .8, c); if (o) { o.once = 1; o.e = [p.t * 8, p.t * 6, 0]; }
      if (Math.random() < dt * 30) dhFx(p.k === 'fire' ? 'fire' : 'spark', p.x, p.y, p.z, 0, 0, 0, .4, .3, .1, c);
      if (k >= 1) {
        r.bp.splice(i, 1); dhRing(p.x, p.z, 4, c, .45); dhPuff(p.x, .4, p.z, 5, p.k === 'fire' ? '#3a2a22' : '#8a8a8a', 1);
        const inside = Math.abs(p.x - r.F.x) < F.half + 1.5 && p.z > F.minZ - 2 && p.z < F.maxZ + 2;
        if (inside) { dhHullHit(p.dmg, null); DHW.shake = Math.max(DHW.shake, .5); dhSfx('crash', .5); if (p.k === 'ice') { DH.bfx.fire = .55; DH.bfx.fireT = 3; dhBossSfx('ice'); } if (p.k === 'fire') for (let j = 0; j < 8; j++) dhFire(p.x + rr(-1, 1), 1, p.z + rr(-1, 1), 0, 3, 0, 1.2); }
      }
    }
  }
  // its trick, on a timer (faster and nastier below half health; the Monarch cycles through all of its)
  function dhBossAct(z) {
    const r = DH.run, b = z.boss, F = DHW.fort, ab = b.ab[z.abI++ % b.ab.length], near = z.z > F.minZ - 30;
    switch (ab) {
      case 'summon': { const n = 3 + Math.min(5, Math.floor(r.L / 30)), kind = b.minion || 'walk'; z.roarT = 1; dhBossSfx('roar', b); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cl(z.x + Math.cos(a) * 6, -DH_RW + 2, DH_RW - 2), zz = z.z + Math.sin(a) * 5; const m = dhZMake(kind, x, zz); dhPuff(x, .3, zz, 4, '#8a7a5a', 1); } dhRing(z.x, z.z, 9, b.c, .6); break; }
      case 'throw': z.windT = .7; setTimeout(() => { if (DH.run === r && !z.die && !z.under) dhBossThrow(z, b.proj || 'scrap'); }, 650); if (b.proj === 'ice' || b.id === 'mon') setTimeout(() => { if (DH.run === r && !z.die) dhBossThrow(z, b.proj); }, 1000); break;
      case 'slam': if (!near && !z.cling) { z.abT = 2; z.abI--; return; } z.slamT = .8; setTimeout(() => { if (DH.run !== r || z.die) return; dhBossSfx('slam'); DHW.shake = 1.4; dhBuzz(60); for (let i = 0; i < 3; i++) dhRing(z.x, z.z, 6 + i * 6, b.c, .5 + i * .15); dhPuff(z.x, .3, z.z, 14, '#8a7a5a', 1.6); const dd = Math.abs(z.z - (z.cling ? z.z : F.minZ)); if (dd < 16) dhHullHit(34 * r.lv.dmgMul, null); for (const q of r.zs) if (!q.boss && Math.hypot(q.x - z.x, q.z - z.z) < 8) { q.pushX += (q.x - z.x) * 2; } }, 700); break;
      case 'charge': if (z.cling) { z.abT = 3; return; } z.dash = 1.6; z.roarT = .5; dhBossSfx('roar', b); break;
      case 'hide': z.hideT = 2.6; dhBossSfx('vanish'); dhPuff(z.x, 2, z.z, 12, '#2a2238', 1.4); setTimeout(() => { if (DH.run !== r || z.die) return; z.cling = null; z.x = rr(-DH_RW + 4, DH_RW - 4); z.z = Math.min(z.z, F.minZ - 18); dhPuff(z.x, 2, z.z, 12, '#2a2238', 1.4); dhBossSfx('vanish'); }, 1300); break;
      case 'burrow': z.cling = null; z.under = 3; dhBossSfx('slam'); dhPuff(z.x, .3, z.z, 16, '#6a5a4a', 1.6); DHW.shake = .8; break;
      case 'freeze': z.roarT = 1; DH.bfx.fire = .5; DH.bfx.fireT = 4.5; dhBossSfx('ice'); for (let i = 0; i < 30; i++) dhFx('spark', z.x, 6, z.z, rr(-10, 10), rr(-2, 4), rr(4, 18), rr(.6, 1.2), .3, .1, '#e8faff'); if (typeof dhuRoamToast === 'function') dhuRoamToast('Frozen! Your equipment fires slower for a few seconds', 'bolt'); break;
      case 'slow': z.roarT = .8; DH.bfx.spd = .6; DH.bfx.spdT = 4; for (let i = 0; i < 10; i++) dhFx('spark', r.F.x + rr(-F.half, F.half), .5, rr(F.minZ, F.maxZ), 0, 2, 0, 1, .4, .2, b.id === 'bog' ? '#9aff5a' : '#5a9a3a'); if (typeof dhuRoamToast === 'function') dhuRoamToast((b.id === 'bog' ? 'Swamp mud' : 'Roots') + ' grab the wheels: slowed down', 'bolt'); break;
      case 'push': { z.roarT = .8; const side = r.F.x > 0 ? -1 : 1; dhSteer(cl(r.F.x + side * 7, -DH_RW + F.half + 1, DH_RW - F.half - 1)); dhBossSfx('whoosh'); for (let i = 0; i < 24; i++) dhFx('spark', r.F.x - side * 6, rr(.3, 3), rr(F.minZ, F.maxZ), side * rr(8, 14), rr(1, 4), 0, .8, .4, .1, '#8ad8ff'); dhHullHit(10 * r.lv.dmgMul, null); break; }
      case 'heal': z.hp = Math.min(z.max, z.hp + z.max * .06); for (let i = 0; i < 16; i++) dhFx('spark', z.x + rr(-3, 3), rr(1, 7), z.z + rr(-3, 3), 0, 2, 0, 1, .3, .1, '#7aff7a'); break;
    }
    const rage = z.hp < z.max * .5 ? .65 : 1; z.abT = (b.id === 'mon' ? 5 : 6.5) * rage + rr(0, 1.5);
  }
  function dhBossStep(dt) {
    const r = DH.run, z = r.boss; DHW.bcam = Math.max(0, (DHW.bcam || 0) - dt);
    if (DH.bfx.fireT > 0 && (DH.bfx.fireT -= dt) <= 0) DH.bfx.fire = 1; if (DH.bfx.spdT > 0 && (DH.bfx.spdT -= dt) <= 0) DH.bfx.spd = 1;
    dhBossProjStep(dt);
    if (!z || z.die) return;
    if (z.emerge < 1) { z.emerge += dt * .9; if (Math.random() < dt * 20) dhPuff(z.x + rr(-3, 3), .3, z.z + rr(-3, 3), 1, '#8a7a5a', 1.4); }
    z.roarT = Math.max(0, (z.roarT || 0) - dt); z.windT = Math.max(0, (z.windT || 0) - dt); z.slamT = Math.max(0, (z.slamT || 0) - dt); z.hideT = Math.max(0, (z.hideT || 0) - dt);
    if (z.dash > 0) { z.dash -= dt; if (!z.cling) { z.z += 14 * dt; if (Math.random() < dt * 20) dhPuff(z.x + rr(-1.5, 1.5), .3, z.z + 2, 1, '#8a7a5a', 1); } }
    if (z.under > 0) { z.under -= dt; z.stunT = .1; const F = DHW.fort; z.x += (r.F.x - z.x) * Math.min(1, dt * 1.5); z.z += (F.minZ - 6 - z.z) * Math.min(1, dt * 1.2);
      if (z.under <= 0) { z.under = 0; z.emerge = .2; z.stunT = .6; z.roarT = .8; dhBossSfx('slam'); DHW.shake = 1.2; dhPuff(z.x, .3, z.z, 18, '#6a5a4a', 1.8); dhRing(z.x, z.z, 8, z.boss.c, .5); if (Math.abs(z.x - r.F.x) < F.half + 4) dhHullHit(24 * r.lv.dmgMul, null); } }
    if (z.stunT <= 0 && !z.under && (z.abT -= dt) <= 0) dhBossAct(z);
  }
  // a boss goes down: a big gear fountain, its look the first time, the collection
  function dhBossDown(z) {
    const r = DH.run, d = dhS(), b = z.boss, X = d.bx; if (!X) return 0; const first = !X.k[b.id]; X.k[b.id] = (X.k[b.id] || 0) + 1;
    dhBossSfx('down', b); r.bossWin = { b, first };
    for (let i = 0; i < 40; i++) dhFx('gear', z.x + rr(-2, 2), rr(3, 8), z.z + rr(-2, 2), rr(-8, 8), rr(6, 14), rr(-8, 8), rr(1, 1.6), 1.2, 1, i % 3 ? '#ffd040' : '#ffffff', 18);
    for (let i = 0; i < 5; i++) setTimeout(() => { if (DH.run === r) dhRing(z.x, z.z, 6 + i * 5, b.c, .7); }, i * 140);
    if (first) { const c = DH_CBY[b.cos[0]]; if (c && !d.cown[c.id]) { d.cown[c.id] = 1; r.bossCos = c; } dhMatAdd(r.L >= 50 ? { alloy: 3, core: 1, circ: 2 } : { panel: 4, elec: 3, bear: 2 }); }
    else dhMatAdd({ scrap: 6, bolts: 4 });
    dhAchCheck(); dhSave(); DH.bfx = { fire: 1, spd: 1 };
    return first ? 2.5 : .5;   // how much of the usual boss gear bonus it pays
  }

  /* ---------- golden zombies ---------- */
  // chance per spawn: rare enough to feel special (about one every few levels)
  const DH_GOLD_P = 1 / 260;
  function dhGoldWant(r, w) { return !(w.chal && w.chal.mix) && !r.boss && (r.golds || 0) < 2 && Math.random() < DH_GOLD_P * (1 + .3 * Math.min(3, dhCrewV().scav || 0)) && !r.zs.some(z => z.gold && !z.die); }
  function dhGoldLook(z) { Object.assign(z.p.look, { skin: '#ffd04a', shirt: '#e0a020', pants: '#a87010', helmet: '#fff0a0' }); z.gold = 1; z.sc = 1.3; z.r *= 1.3; DH.run.golds = (DH.run.golds || 0) + 1; dhBossSfx('goldSeen'); if (typeof dhuRoamToast === 'function') dhuRoamToast('A golden zombie! Take it down for a pile of gears', 'star'); }
  function dhGoldPay(z) {
    const r = DH.run, L = r.L, X = dhBx(); const [a, b] = L <= 20 ? [25, 75] : L <= 60 ? [75, 200] : L <= 120 ? [200, 500] : [500, 1000];
    const g = Math.round(rr(a, b) * dhRoamK('gear')); dhGearAdd(g); r.gears += g; r.goldK = (r.goldK || 0) + 1; if (X) { X.golds++; X.gg += g; }
    dhBossSfx('gold'); dhBuzz(40); DHW.shake = Math.max(DHW.shake, .4);
    // the golden shower: big gold gears spiral up, then stream to the cab
    const F = DHW.fort; for (let i = 0; i < 18; i++) { const o = dhFx('gear', z.x, 1.5, z.z, 0, 0, 0, 3, 1.5, 1.2, '#ffd040', 0, 8); if (!o) break; const a0 = i / 18 * TAU; o.n = i === 17 ? g : 0;
      o.fol = (p, dt) => { p.t2 = (p.t2 || 0) + dt; if (p.t2 < .7) { const rr2 = 1 + p.t2 * 5, a = a0 + p.t2 * 9; p.x = z.x + Math.cos(a) * rr2; p.z = z.z + Math.sin(a) * rr2 + (DH.run ? DH.run.spd * p.t2 * .3 : 0); p.y = 1.5 + p.t2 * 9; return true; }
        const tx = DH.run ? DH.run.F.x : 0, ty = F.top + 1, tz = 2, dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, dd = Math.hypot(dx, dy, dz), v = 20 + p.t2 * 40; if (dd < 1 || p.t2 > 2.6) { if (p.n && typeof dhuGearPop === 'function') dhuGearPop(p.n); dhSfx('gear'); return false; } p.x += dx / dd * v * dt; p.y += dy / dd * v * dt; p.z += dz / dd * v * dt; return true; }; }
    for (let i = 0; i < 30; i++) dhFx('spark', z.x, 1.5, z.z, rr(-7, 7), rr(4, 12), rr(-7, 7), rr(.5, 1), .22, .04, i & 1 ? '#fff0a0' : '#ffc020', 14);
    dhRing(z.x, z.z, 6, '#ffd040', .6); dhRing(z.x, z.z, 11, '#fff0a0', .8);
    if (typeof dhuGoldPop === 'function') dhuGoldPop(z, g); dhAchCheck();
  }
  // its shimmer, a gold glow under it and a gold gear turning over its head
  function dhwGoldDraw(z, dt) {
    const t = DHW.t, gk = 5 * (1 + Math.sin(t * 6 + z.ph) * .15), o = dhFx('glow', z.x, .08, z.z, 0, 0, 0, 1, gk, gk, '#ffc020'); if (o) o.once = 1;
    const g = dhFx('gear', z.x, 3.6 + Math.sin(t * 3) * .2, z.z, 0, 0, 0, 1, 1.5, 1.5, '#ffd040'); if (g) { g.once = 1; g.r = t * 3; }
    if (Math.random() < dt * 16) dhFx('spark', z.x + rr(-.7, .7), rr(.3, 2.6), z.z + rr(-.7, .7), 0, rr(.8, 2), 0, rr(.4, .8), .14, .02, Math.random() < .5 ? '#fff6c0' : '#ffc020');
  }

  /* ---------- achievements ---------- */
  {
    const A = (stat, key, steps, names, gear, txt) => steps.forEach((n, i) => { const a = { id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], d: txt(n) }; DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('golds', 'gold', [1, 10, 50, 200], ['Golden Discovery', 'Gold Rush', 'Midas Touch', 'Golden Age'], [300, 2000, 8000, 25000], n => n === 1 ? 'Take down a golden zombie' : `Take down ${n} golden zombies`);
    A('bossKinds', 'bossk', [3, 8, 15], ['Giant Hunter', 'Boss Collector', 'Hall of Giants'], [1500, 6000, 20000], n => `Defeat ${n} different bosses`);
    A('monarch', 'mon', [1], ['Crown of the Wasteland'], [10000], () => 'Defeat the Wasteland Monarch');
  }
  function dhStatOf7(k) { const X = dhBx(); if (!X) return 0; switch (k) { case 'golds': return X.golds; case 'bossKinds': return Object.keys(X.k).length; case 'monarch': return X.k.mon ? 1 : 0; } return 0; }

  /* ---------- the entrance: black bars, a title card, the camera swings round ---------- */
  function dhuBossIntro(z) {
    if (!DHU.el) return; const b = z.boss, old = DHU.el.querySelector('.dh-bint'); if (old) old.remove();
    const reg = DH_REG.find(g => g.L0 + 9 === DH.run.L) || dhRegOf(DH.run.L);
    const e = document.createElement('div'); e.className = 'dh-bint'; e.style.setProperty('--bc', b.c);
    e.innerHTML = `<i class="t"></i><i class="b"></i><div class="card"><small>BOSS${z.lap ? ' · LAP ' + (z.lap + 1) : ''}</small><h2>${esc(b.n)}</h2><p>${esc(b.tag)}</p><em>${esc(reg ? reg.n : '')}${dhBx() && dhBx().k[b.id] ? ' · beaten ' + dhBx().k[b.id] + '×' : ' · first meeting'}</em></div>`;
    DHU.el.appendChild(e); dhBuzz(80); setTimeout(() => e.classList.add('out'), 3000); setTimeout(() => e.remove(), 3600);
  }
  function dhuBossBar() {
    const r = DH.run, bb = dhuE('dhBoss'); if (!bb || !r) return; const z = r.boss;
    if (!z || z.die) return; const b = z.boss; if (bb.dataset.b !== b.id) { bb.dataset.b = b.id; bb.style.setProperty('--bc', b.c); bb.classList.add('dhb2'); if (!bb.querySelector('.st')) { const s = document.createElement('span'); s.className = 'st'; bb.appendChild(s); } }
    const st = z.under ? 'UNDERGROUND' : z.hideT > 0 ? 'VANISHED' : z.plates ? 'ARMOUR ×' + z.plates : z.dash > 0 ? 'CHARGING!' : z.hp < z.max * .5 ? 'ENRAGED' : '';
    const s = bb.querySelector('.st'); if (s && s.textContent !== st) s.textContent = st;
  }
  function dhuGoldPop(z, g) {
    if (!DHU.el) return; const [x, y] = dhScreen(z.x, 2.5, z.z), p = document.createElement('div'); p.className = 'dh-pop dh-goldp'; p.innerHTML = '+' + fmt(g) + '<small>GOLDEN GEARS</small>'; p.style.left = x + 'px'; p.style.top = y + 'px'; DHU.el.appendChild(p); setTimeout(() => p.remove(), 1600);
    const f = document.createElement('div'); f.className = 'dh-goldf'; DHU.el.appendChild(f); setTimeout(() => f.remove(), 700);
  }

  /* ---------- the boss collection (a Journal tab): each one drawn in 3D, dark until beaten ---------- */
  const DHBPIC = new Map();
  function dhBossPic(id, sz) {
    if (!sz && DHBPIC.has(id)) return DHBPIC.get(id);
    if (typeof g3Ok !== 'function' || !g3Ok() || !DHW.M) return null; if (!G3.scene) g3Setup();
    let url = null; try { const B = dhwBossModel(DH_BBY[id]); B.sh.visible = false; B.armL.rotation.set(-.5, 0, -1.9); B.armR.rotation.set(-.5, 0, 1.9); B.foreL.rotation.z = -1.1; B.foreR.rotation.z = 1.1; B.legL.rotation.z = -.12; B.legR.rotation.z = .12; B.jaw.rotation.x = .5; B.head.rotation.x = -.15; B.g.rotation.y = -.3; B.g.position.y = B.float === 2 ? 2 : 0; B.body.position.y = B.hip;
      if (B.bp === 'quad') { B.body.rotation.x = B.lean * .75; B.head.rotation.x = -B.lean * .7; B.armL.rotation.set(-B.lean * .75 - .1, 0, -.25); B.armR.rotation.set(-B.lean * .75 + .1, 0, .25); B.foreL.rotation.set(-.15, 0, 0); B.foreR.rotation.set(-.15, 0, 0); B.g.rotation.y = -.7; }
      if (B.bp === 'strider') { B.body.rotation.x = B.lean; B.head.rotation.x = -B.lean - .3; B.armL.rotation.set(-B.lean - .4, 0, -.08); B.armR.rotation.set(-B.lean + .35, 0, .08); B.foreL.rotation.set(.5, 0, 0); B.foreR.rotation.set(.3, 0, 0); if (B.lantern) B.lantern.rotation.set(-(.8 + B.lean), 0, 0); B.g.rotation.y = -.75; }
      if (B.wL) { B.wL.rotation.set(0, .25, -.7); B.wR.rotation.set(0, -.25, .7); }
      if (B.extra.lamp) B.extra.lamp.visible = false; const c = g3Shoot(B.g, B.geos, sz || 160, sz || 160, .9); url = c ? c.toDataURL() : null; dhwBossFree(B); } catch (e) { url = null; }
    if (!sz) DHBPIC.set(id, url); return url;
  }
  function dhuBossBook() {
    const X = dhBx(), body = dhuE('dhBody'), n = Object.keys(X.k).length;
    body.innerHTML = `<div class="dh-cv-hd"><div><h3>Bosses: ${n} / ${DH_BOSS15.length} beaten</h3><p>One guards the end of every region. The first win against each gives its own look. Golden zombies downed: <b>${fmt(X.golds)}</b> (${fmt(X.gg)} gears).</p></div><div class="dh-jbar"><b style="width:${n / DH_BOSS15.length * 100}%"></b></div></div>
      <div class="dh-bk">${DH_BOSS15.map((b, i) => { const k = X.k[b.id] || 0, L = (i + 1) * 10, reg = DH_REG[i], c = DH_CBY[b.cos[0]]; return `<div class="dh-bkc${k ? '' : ' un'}" style="--bc:${b.c}" data-id="${b.id}"><div class="pic" data-pic="${b.id}"></div><div class="tx"><h4>${k ? esc(b.n) : '???'}</h4><p>${k ? esc(b.tag) : 'Waiting at the end of ' + esc(reg.n)}</p><p class="m">Level ${L} · ${esc(reg.n)}${k ? ' · beaten ' + k + '×' : ''}</p><p class="m">Reward: <span style="color:${k ? '#9bff5a' : '#ffd040'}">${esc(c.n)}</span> (${DH_CCATS.find(x => x[0] === c.cat)[1]})${k ? ' ✔' : ''}</p></div></div>`; }).join('')}</div>`;
    // the pictures come in one at a time so the list opens straight away
    const els = [...body.querySelectorAll('[data-pic]')]; let i = 0; const next = () => { if (i >= els.length || !els[i].isConnected) return; const el = els[i++], u = dhBossPic(el.dataset.pic); if (u) el.innerHTML = `<img src="${u}" alt="">`; setTimeout(next, 30); }; setTimeout(next, 60);
  }

  const DH_BCSS = `.dh-bint{position:absolute;inset:0;pointer-events:none;z-index:25}.dh-bint i{position:absolute;left:0;right:0;height:11vh;background:#05060a;transition:transform .5s}.dh-bint i.t{top:0;animation:dhBarT .5s ease-out}.dh-bint i.b{bottom:0;animation:dhBarB .5s ease-out}
.dh-bint.out i.t{transform:translateY(-100%)}.dh-bint.out i.b{transform:translateY(100%)}.dh-bint.out .card{opacity:0;transform:translateY(-20px) scale(.95)}
.dh-bint .card{position:absolute;left:50%;top:58%;transform:translateX(-50%);width:min(92vw,440px);text-align:center;transition:all .5s;animation:dhBCard .7s cubic-bezier(.2,1.4,.4,1)}
.dh-bint small{display:inline-block;font:400 14px/1 var(--u-fh);letter-spacing:3px;color:#1c1d21;background:var(--bc);padding:5px 12px;border-radius:6px;border:2px solid #0e1014}
.dh-bint h2{margin:8px 0 2px;font:400 clamp(30px,10vw,52px)/1 var(--u-fh);color:#fff;-webkit-text-stroke:5px #0e1014;paint-order:stroke fill;text-shadow:0 0 24px var(--bc),0 5px 0 #0e1014;letter-spacing:1px}
.dh-bint p{margin:0;font:800 15px/1.3 var(--u-fb);color:var(--bc);-webkit-text-stroke:3px #0e1014;paint-order:stroke fill}.dh-bint em{display:block;margin-top:4px;font:700 12px/1 var(--u-fb);color:#c8d0dc;font-style:normal;-webkit-text-stroke:3px #0e1014;paint-order:stroke fill}
@keyframes dhBarT{from{transform:translateY(-100%)}}@keyframes dhBarB{from{transform:translateY(100%)}}@keyframes dhBCard{from{opacity:0;transform:translateX(-50%) scale(1.8)}}
.dh-boss.dhb2 p{color:var(--bc)!important;font-size:18px!important}.dh-boss.dhb2 .dh-bar{height:16px;border:2px solid #0e1014;box-shadow:0 0 12px var(--bc)}.dh-boss.dhb2 .dh-bar b{background:linear-gradient(#fff,var(--bc) 40%,#000 220%)!important}
.dh-boss .st{display:block;font:800 11px/1.3 var(--u-fb);color:#fff;letter-spacing:1px;-webkit-text-stroke:2px #0e1014;paint-order:stroke fill;min-height:14px}
.dh-goldp{color:#ffe070!important;font-size:30px!important;text-shadow:0 0 14px #ffb020;-webkit-text-stroke:4px #5a3a00;paint-order:stroke fill;animation:dhGoldUp 1.6s ease-out forwards!important;text-align:center}.dh-goldp small{display:block;font-size:12px;letter-spacing:2px}
@keyframes dhGoldUp{0%{transform:translate(-50%,-50%) scale(.4)}20%{transform:translate(-50%,-80%) scale(1.25)}100%{transform:translate(-50%,-260%) scale(1);opacity:0}}
.dh-goldf{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,transparent 40%,rgba(255,200,40,.45));animation:dhGoldF .7s ease-out forwards;z-index:24}@keyframes dhGoldF{to{opacity:0}}
.dh-bk{display:flex;flex-direction:column;gap:8px}.dh-bkc{display:flex;gap:10px;align-items:center;background:linear-gradient(90deg,color-mix(in srgb,var(--bc) 22%,#22262f),#22262f 60%);border:2px solid #0e1014;border-left:5px solid var(--bc);border-radius:14px;padding:8px}
.dh-bkc .pic{flex:0 0 84px;height:84px;border-radius:12px;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--bc) 45%,#14161b),#14161b)}.dh-bkc .pic img{width:100%;height:100%;object-fit:contain}.dh-bkc.un .pic img{filter:brightness(0) opacity(.6)}
.dh-bkc h4{margin:0;font:400 17px/1.1 var(--u-fh);color:var(--bc)}.dh-bkc.un h4{color:#9aa3ad}.dh-bkc p{margin:2px 0;font:600 12px/1.3 var(--u-fb);color:#c8d0dc}.dh-bkc p.m{font-size:11px;color:#9aa3ad}`;
  function dhBossCss() { if (document.getElementById('dhBossCss')) return; const s = document.createElement('style'); s.id = 'dhBossCss'; s.textContent = DH_BCSS; document.head.appendChild(s); }
  try { dhBossCss(); } catch (e) {}
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.boss = { X: () => dhBx(), list: () => DH_BOSS15, act: () => { const r = DH.run; if (r && r.boss) dhBossAct(r.boss); }, spawn: i => { const r = DH.run; if (!r) return 0; if (r.boss) { r.boss.die = 5; r.boss = null; } r.wave = Object.assign({}, r.wave, { boss: DH_BOSS15[i] }); dhBossSpawn2(); return 1; }, kill: () => { const r = DH.run; if (r && r.boss) dhKill(r.boss, 'test'); }, gold: () => { const r = DH.run; if (!r) return null; const F = DHW.fort; const z = dhZMake('gold', 0, F.minZ - 30); dhGoldLook(z); return 1; }, pic: (id, sz) => dhBossPic(id, sz), B: () => DHW.boss, goldKill: () => { const z = DH.run && DH.run.zs.find(q => q.gold && !q.die); if (z) dhKill(z, 'test'); return !!z; } }; } catch (e) {}
