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

  /* ---------- the models: sculpted, smooth bodies, each boss with a build of its own ----------
     Every body part is a lathed shape (a smooth profile turned round its bone) with muscle swells, closed rounded ends that
     overlap at the joints (so nothing opens up when a joint bends), smoothed normals, and colour painted per vertex: a soft
     darkening underneath, mottled skin, darker eye sockets. Belts, straps, plates and cloaks are shaped from the torso's own
     surface so they sit on it. The material adds a soft rim light so the shapes read in 3D. */
  // builds: hip height, torso height and its radii from the pelvis up (pelvis, waist, chest, shoulders), how wide (sx) and deep
  // (sz) it is, gut, pecs, hunch, trapezius; arm reach and girth, leg girth, head size, neck length; cl: clothing (shirt from hem
  // to top as a fraction of the torso, sleeves as a fraction of the upper arm, shorts as a fraction of the thigh)
  const DH_BDEF = { hip: 2.7, tor: 4.6, pel: 1.3, wai: 1.3, che: 1.8, sho: 1.7, sx: 1.1, sz: .9, gut: 0, pec: .2, hunch: .2, traps: .3, arm: 4.4, armR: .6, legR: .7, head: 1, neck: .5, cl: {}, face: {}, hand: 'fist', foot: 'bare', mott: 1 };
  const DH_BUILD = {
    king: { hip: 2.6, tor: 4.4, pel: 1.5, wai: 1.8, che: 1.95, sho: 1.75, sx: 1.12, sz: .95, gut: .95, pec: .1, hunch: .15, traps: .3, arm: 4.1, armR: .6, legR: .78, head: 1.05, neck: .4, cl: { hem: .1, top: .97, sleeve: .5 }, face: { brow: .12, nose: .16, cheek: .06, hh: .95, hd: .95, ears: 'round', jaw: 1.05 }, foot: 'boot', chest: 'pot', gut: 1.25, wai: 2.05, pec: 0 },
    scrap: { hip: 3.5, tor: 4.1, pel: 1.05, wai: .9, che: 1.4, sho: 1.3, sx: 1.15, sz: .78, gut: 0, pec: .18, hunch: .55, traps: .15, arm: 5, armR: .42, legR: .48, head: .95, neck: .75, loose: .8, stride: 1.2, cl: { hem: .12, top: .5 }, face: { brow: .18, nose: .1, cheek: .1, hw: .92, hh: 1.05, hd: 1.05, ears: 'point', jawC: '#7a7f88', teeth: 7, tooth: 1.3 }, hand: 'claw', chest: 'ribs', che: 1.25, wai: .78, pel: .98, sho: 1.25 },
    dust: { hip: 2.6, tor: 4.8, pel: .95, wai: .95, che: 2, sho: 2, sx: 1.2, sz: .8, pec: .35, hunch: .2, traps: .45, arm: 4.7, armR: .62, head: 1, neck: .5, cl: { pants: false }, face: { brow: .2, ears: 0 }, chest: 'barrel' },
    over: { hip: 2.5, tor: 5, pel: 1.55, wai: 1.55, che: 2.15, sho: 2.15, sx: 1.1, sz: .95, gut: .3, pec: .25, hunch: .35, traps: .6, arm: 4.6, armR: .78, legR: .85, head: 1.1, neck: .6, cl: { pants: false }, face: { brow: .22, nose: .2, hw: 1.05, hh: .95, hd: 1.1, snout: .25, ears: 0 }, hand: 'claw', foot: 'claw', mott: 1.6, chest: 'hump', hunch: .6 },
    frost: { hip: 4, tor: 5.2, pel: 1.45, wai: 1.35, che: 2.2, sho: 2.1, sx: 1.18, sz: .85, gut: .05, pec: .35, hunch: .15, traps: .5, arm: 5.4, armR: .72, legR: .8, head: .92, neck: .5, cl: { shorts: .45 }, face: { brow: .2, nose: .12, ears: 'point' }, chest: 'slab' },
    behe: { hip: 2.2, tor: 5, pel: 2, wai: 2.45, che: 2.35, sho: 2, sx: 1.12, sz: 1, gut: 1.3, pec: .1, hunch: .35, traps: .75, arm: 4.3, armR: .85, legR: 1, head: 1, neck: .4, stride: .7, cl: { hem: .3, top: .97, sleeve: .45 }, face: { brow: .15, nose: .12, hw: 1.1, hh: .9, jaw: 1.2, ears: 'round' }, foot: 'boot', chest: 'pot', gut: 1.65, wai: 2.75, pel: 2.2 },
    hollow: { hip: 3, tor: 4.6, pel: .9, wai: .75, che: 1.15, sho: 1.2, sx: 1.15, sz: .72, pec: 0, hunch: .5, traps: .1, arm: 5.8, armR: .3, head: .95, neck: .9, loose: .55, cl: { hem: -1, top: 2, sleeve: 1 }, face: { brow: .05, nose: 0, hw: .85, hh: 1.15, hd: .95, ears: 0, eye: '#f0ecff' }, hand: 'thin', mott: .4, chest: 'ribs', che: 1.0, wai: .62, pel: .8, sho: 1.1, sx: 1.05 },
    red: { hip: 2.9, tor: 5, pel: 1.4, wai: 1.35, che: 2.3, sho: 2.4, sx: 1.2, sz: .9, gut: .1, pec: .45, hunch: .45, traps: .85, arm: 5.4, armR: .92, legR: .84, head: .95, neck: .3, cl: {}, face: { brow: .26, nose: .1, hw: 1.05, hh: .9, jaw: 1.15, ears: 0, eye: '#ff2a1a' }, mott: 1.4, chest: 'pecs', pec: .6, che: 2.5, wai: 1.18, sho: 2.55 },
    burrow: { hip: 2, tor: 4.2, pel: 1.7, wai: 1.85, che: 1.85, sho: 1.65, sx: 1.05, sz: 1, gut: .4, pec: .1, hunch: .35, traps: .3, arm: 3.7, armR: .62, legR: .64, head: 1.05, neck: .5, handK: 1.35, cl: { hem: .1, top: .92, sleeve: .5 }, face: { snout: .35, nose: .3, brow: .08, hd: 1.15, ears: 'round' }, hand: 'claw', foot: 'claw', chest: 'barrel', gut: .55 },
    tide: { hip: 2.9, tor: 4.6, pel: 1.35, wai: 1.35, che: 1.85, sho: 1.8, sx: 1.1, sz: .9, gut: .3, pec: .2, hunch: .6, traps: .55, arm: 4.8, armR: .66, legR: .7, head: 1.05, neck: .45, cl: { hem: .02, top: .98, sleeve: .6 }, face: { brow: .14, nose: .16, cheek: .08, ears: 'point' }, foot: 'boot', chest: 'pot', gut: .75, wai: 1.7, pec: 0, hunch: .45 },
    cinder: { hip: 3.3, tor: 4.6, pel: 1.12, wai: 1.02, che: 1.75, sho: 1.7, sx: 1.15, sz: .8, pec: .32, hunch: .1, traps: .35, arm: 4.8, armR: .55, legR: .58, head: 1, neck: .55, cl: { shorts: .5 }, face: { brow: .2, ears: 'point', eye: '#ffd040' }, hand: 'claw', foot: 'claw', mott: .6, chest: 'keel', che: 1.55, wai: .88, pel: 1.0 },
    wander: { tor: 4.4, pel: 1.25, wai: 1.35, che: 1.6, sho: 1.6, sx: 1.05, sz: .95, gut: .2, pec: 0, hunch: .35, traps: .2, arm: 7.6, armR: .52, head: 1.05, neck: .9, cl: { hem: -1, top: 2, sleeve: .3 }, face: { snout: .2, brow: .1, hd: 1.1, ears: 'point' }, foot: 'claw', chest: 'ribs', che: 1.35, wai: 1.0, pel: 1.1, gut: 0 },
    bog: { hip: 2, tor: 4.5, pel: 2.1, wai: 2.5, che: 2.3, sho: 1.85, sx: 1.22, sz: 1.05, gut: 1, pec: 0, hunch: .2, traps: .3, arm: 3.9, armR: .72, legR: .9, head: 1.25, neck: .1, cl: { pants: false }, face: { hw: 1.35, hh: .75, hd: 1, brow: .05, nose: .02, jaw: 1.5, ears: 0, teeth: 0 }, hand: 'claw', foot: 'claw', mott: 1.5, chest: 'pot' },
    jugg: { hip: 2.6, tor: 4.6, pel: 1.7, wai: 1.75, che: 2.25, sho: 2.3, sx: 1.2, sz: .95, gut: .35, pec: .2, hunch: .2, traps: .7, arm: 4.4, armR: .8, legR: .9, head: .95, neck: .25, cl: { hem: .1, top: .97, sleeve: .4 }, face: { brow: .18, jaw: 1.1, ears: 'round' }, foot: 'boot', chest: 'slab' },
    mon: { hip: 3.4, tor: 5, pel: 1.4, wai: 1.3, che: 2.05, sho: 2, sx: 1.15, sz: .85, gut: .05, pec: .35, hunch: 0, traps: .45, arm: 5, armR: .66, legR: .74, head: 1, neck: .5, cl: { hem: .08, top: .98, sleeve: .55 }, face: { brow: .14, nose: .14, cheek: .08, ears: 'point' }, foot: 'boot', chest: 'barrel', wai: 1.12, che: 2.2 },
  };
  const dhG = (x, m, s) => Math.exp(-(x - m) * (x - m) / (2 * s * s));
  const dhP = (x, e) => Math.pow(Math.max(0, x), e);
  const dhH3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const dhN3 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf); let r = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += dhH3(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return r; };
  let DHB_I = null, DHB_Q0 = null, DHB_DN = null; const dhbK = () => { if (!DHB_I) { DHB_I = new THREE.Matrix4(); DHB_Q0 = new THREE.Quaternion(); DHB_DN = new THREE.Vector3(0, -1, 0); } };
  // a skin: the colour darkened underneath (soft shadow), mottled in patches, with a fine grain
  function dhbSkin(hex, o) {
    o = o || {}; const base = new THREE.Color(hex), dark = base.clone().multiplyScalar(.7), out = new THREE.Color(), mo = o.mott == null ? 1 : o.mott;
    return (v, n) => { const ao = .7 + .3 * (n.y * .5 + .5), m = dhN3(v.x * 1.2 + 7, v.y * 1.2, v.z * 1.2), h = 1 + (dhH3(v.x * 9.1, v.y * 9.1, v.z * 9.1) - .5) * .06;
      return out.copy(base).lerp(dark, Math.min(1, dhP(m - .42, 1) * 1.7 * mo)).multiplyScalar(ao * h); };
  }
  const dhbFlat = hex => { const c = new THREE.Color(hex); return () => c; };
  // any geometry: reshaped (def changes each local vertex in place), normals smoothed across seams (or flat faces), pushed out
  // along its normals (inf), coloured per vertex (cf), then moved by m into the builder
  function dhbOrg(b, geo, m, cf, def, inf, flat) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); if (def) def(v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
    // a vertex's welded position as one exact number (each axis to 1/400 within +-40 units), else as text
    const acc = flat ? null : new Map(), key = i => { const x = Math.round(pos[i * 3] * 400) + 16384, y = Math.round(pos[i * 3 + 1] * 400) + 16384, z = Math.round(pos[i * 3 + 2] * 400) + 16384; return (x | y | z) >>> 15 ? x + ',' + y + ',' + z : (x * 32768 + y) * 32768 + z; };
    for (let i = 0; i < n; i += 3) {
      const ax = pos[i * 3], ay = pos[i * 3 + 1], az = pos[i * 3 + 2], ux = pos[i * 3 + 3] - ax, uy = pos[i * 3 + 4] - ay, uz = pos[i * 3 + 5] - az, wx = pos[i * 3 + 6] - ax, wy = pos[i * 3 + 7] - ay, wz = pos[i * 3 + 8] - az;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (let j = 0; j < 3; j++) { if (flat) { nor[(i + j) * 3] = nx; nor[(i + j) * 3 + 1] = ny; nor[(i + j) * 3 + 2] = nz; continue; } const k = key(i + j); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]); a[0] += nx; a[1] += ny; a[2] += nz; }
    }
    for (let i = 0; i < n; i++) { let x, y, z; if (flat) { x = nor[i * 3]; y = nor[i * 3 + 1]; z = nor[i * 3 + 2]; } else { const a = acc.get(key(i)); x = a[0]; y = a[1]; z = a[2]; } const l = Math.hypot(x, y, z) || 1; nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l; }
    if (inf) for (let i = 0; i < n * 3; i++) pos[i] += nor[i] * inf;
    const nm = new THREE.Matrix3().getNormalMatrix(m), w = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      w.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); q.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); const c = cf(w, q);
      w.applyMatrix4(m); q.applyMatrix3(nm).normalize(); b.p.push(w.x, w.y, w.z); b.n.push(q.x, q.y, q.z); b.c.push(c.r, c.g, c.b); b.u.push(.01, .01);
    }
    if (g !== geo) g.dispose(); geo.dispose();
  }
  // a limb: a lathed capsule from its joint (top, radius r0) down -y to the next (radius r1), a muscle swell (bul at at),
  // front and back swells (fb, bb) and an oval section (sx, sz); both ends are round caps, so joints stay closed when they bend
  function dhbLimbGeo(len, r0, r1, o) {
    const pts = [], N = Math.max(4, Math.round((o.n || 12) * DHBQ.k)), V2 = THREE.Vector2, cs = DHBQ.k < 1 ? 4 : 5;
    for (let i = 0; i <= cs; i++) { const a = -Math.PI / 2 + i / cs * Math.PI / 2; pts.push(new V2(Math.max(.001, Math.cos(a) * r1), -len + Math.sin(a) * r1)); }
    for (let i = 1; i < N; i++) { const t = 1 - i / N; pts.push(new V2(r0 + (r1 - r0) * t + (o.bul || 0) * dhG(t, o.at == null ? .35 : o.at, o.bw || .22), -t * len)); }
    for (let i = 0; i <= cs; i++) { const a = i / cs * Math.PI / 2; pts.push(new V2(Math.max(.001, Math.cos(a) * r0), Math.sin(a) * r0)); }
    return new THREE.LatheGeometry(pts, Math.max(6, Math.round((o.seg || 16) * DHBQ.k)));
  }
  function dhbCap(b, A, Bp, r0, r1, cf, o) {
    o = o || {}; const d = new THREE.Vector3(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]), len = d.length() || .01; d.divideScalar(len);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(A[0], A[1], A[2]), new THREE.Quaternion().setFromUnitVectors(DHB_DN, d), new THREE.Vector3(1, 1, 1));
    const def = (o.fb || o.bb || o.sx || o.sz) ? v => { const t = -v.y / len, r = Math.hypot(v.x, v.z) || 1, u = v.z / r;
      if (o.fb) v.z += o.fb * dhG(t, o.fa == null ? .4 : o.fa, .18) * dhP(u, 1.5); if (o.bb) v.z -= o.bb * dhG(t, o.ba == null ? .3 : o.ba, .18) * dhP(-u, 1.5); if (o.sx) v.x *= o.sx; if (o.sz) v.z *= o.sz; } : null;
    dhbOrg(b, dhbLimbGeo(len, r0, r1, o), m, cf, def, o.inf);
  }
  function dhbSph(b, c, r, cf, s, def, seg) { seg = Math.max(6, Math.round((seg || 20) * DHBQ.k)); dhbOrg(b, new THREE.SphereGeometry(r, seg, Math.round(seg * .7)), new THREE.Matrix4().compose(new THREE.Vector3(c[0], c[1], c[2]), DHB_Q0, new THREE.Vector3(...(s || [1, 1, 1]))), cf, def); }
  // a smooth curve through knots [[f, r], ...] (the torso's profile)
  function dhbCR(K, f) {
    let i = 0; while (i < K.length - 2 && f > K[i + 1][0]) i++;
    const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)], dx = p2[0] - p1[0] || 1, t = Math.min(1, Math.max(0, (f - p1[0]) / dx));
    const m1 = (p2[1] - p0[1]) / ((p2[0] - p0[0]) || 1) * dx, m2 = (p3[1] - p1[1]) / ((p3[0] - p1[0]) || 1) * dx, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  }
  // the torso: its profile, the swells (gut, pecs, a hunched back, the spine's groove, trapezius), and its surface for fitting things
  function dhbTorso(Bd) {
    const T = Bd.tor, nr = Bd.neckR, K = [[-.17, 0], [-.14, Bd.pel * .55], [-.06, Bd.pel * .9], [.05, Bd.pel], [.22, (Bd.pel + Bd.wai) / 2], [.4, Bd.wai], [.6, Bd.che * .96], [.76, Bd.che], [.88, Bd.sho * .88], [.96, nr * 1.9], [1.01, nr * 1.25], [1.05, 0]];
    const R = f => Math.max(0, dhbCR(K, f));
    const bz = (f, u, s) => Bd.gut * dhG(f, .2, .12) * dhP(u, 1.3) + Bd.pec * dhG(f, .7, .07) * dhP(u, 2) * (dhG(s, .42, .2) + dhG(s, -.42, .2)) - Bd.hunch * .9 * dhG(f, .78, .15) * dhP(-u, 1.5) + .1 * dhP(-u, 4) * dhG(s, 0, .12) * dhG(f, .5, .22);
    const by = (f, u, s) => -Bd.gut * .3 * dhG(f, .2, .12) * dhP(u, 2) + Bd.traps * Math.min(1, dhP((f - .84) / .16, 1)) * Math.max(0, 1 - s * s) * .9;
    // each build's own chest: a gaunt ribcage, sculpted muscle, a pot belly, a barrel, a pigeon breast, a hump or a slab
    const C = Bd.chest || 'lean', rib = f => Math.pow(Math.max(0, Math.sin((f - .5) * 58)), 2);
    const ex = (f, u, s) => {
      switch (C) {
        case 'ribs': return -.3 * dhG(f, .36, .1) * dhP(u, 1.2) + .16 * rib(f) * dhG(f, .66, .1) * dhP(u, .5) - .07 * dhG(s, 0, .07) * dhG(f, .64, .14) * dhP(u, 2) + .06 * dhG(f, .9, .025) * dhP(u, 2) * (1 - dhG(s, 0, .14));
        case 'pecs': return .12 * Math.pow(Math.max(0, Math.sin((f - .26) * 36)), 2) * dhG(f, .4, .1) * dhP(u, 3) * (dhG(s, .17, .09) + dhG(s, -.17, .09)) - .1 * dhG(s, 0, .05) * dhG(f, .55, .22) * dhP(u, 3) + .26 * dhG(f, .7, .065) * dhP(u, 2) * (dhG(s, .4, .18) + dhG(s, -.4, .18));
        case 'pot': return .3 * dhG(f, .13, .1) * dhP(u, 1) + .2 * dhG(f, .58, .06) * dhP(u, 2) * (dhG(s, .46, .17) + dhG(s, -.46, .17)) - .08 * dhG(f, .7, .07) * dhP(u, 2);
        case 'keel': return .65 * dhG(s, 0, .15) * dhG(f, .66, .1) * dhP(u, 3) - .22 * dhG(f, .4, .1) * dhP(u, 1) + .13 * rib(f) * dhG(f, .6, .08) * dhP(Math.abs(s), 1);
        case 'hump': return -.85 * dhG(f, .8, .13) * dhP(-u, 1.1) * dhG(s, 0, .5) - .14 * dhG(f, .68, .12) * dhP(u, 2);
        case 'barrel': return .2 * dhG(f, .64, .17) * (dhP(u, 1) + dhP(-u, 1) * .7);
      } return 0; };
    const sq = (f, u, s) => C === 'slab' ? 1 + .5 * Math.abs(u * s) * dhG(f, .6, .26) : C === 'barrel' ? 1 + .1 * dhG(f, .64, .17) : 1;
    const def = v => { const f = v.y / T, r = R(f) || .001, u = cl(v.z / r, -1, 1), s = cl(v.x / r, -1, 1), q = sq(f, u, s); v.z += bz(f, u, s) + ex(f, u, s); v.y += by(f, u, s); v.x *= Bd.sx * q; v.z *= Bd.sz * q; };
    const surf = (phi, f) => { const r = R(f), u = Math.cos(phi), s = Math.sin(phi), q = sq(f, u, s); return new THREE.Vector3(r * s * Bd.sx * q, f * T + by(f, u, s), (r * u + bz(f, u, s) + ex(f, u, s)) * Bd.sz * q); };
    const sn = (phi, f) => { const p = surf(phi, f), a = surf(phi + .02, f).sub(p), c = surf(phi, f + .01).sub(p), n = new THREE.Vector3().crossVectors(a, c).normalize(); if (n.x * p.x + n.z * p.z < 0) n.negate(); return { p, n }; };
    const geo = () => { const pts = [], NN = Math.round(44 * DHBQ.k); for (let i = 0; i <= NN; i++) { const f = -.17 + i / NN * 1.22; pts.push(new THREE.Vector2(Math.max(.001, R(f)), f * T)); } return new THREE.LatheGeometry(pts, Math.round(30 * DHBQ.k)); };
    return { R, def, surf, sn, geo, T };
  }
  // the material: lit, coloured per vertex, with a soft rim light in the boss's own colour
  // the boss's skin: a rim of light round its outline, and a surface worked out on the GPU from the part's own space (so
  // it stays put as the joints move): wrinkles and pores bumped into the light, blotchy colour, darker creases, wet and
  // matte patches. Cloth (k = 1) gets a finer, flatter weave. No textures to download.
  const DHB_NOISE = `
  varying vec3 vObjP;
  float dhH(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float dhV(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(dhH(i), dhH(i + vec3(1,0,0)), f.x), mix(dhH(i + vec3(0,1,0)), dhH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(dhH(i + vec3(0,0,1)), dhH(i + vec3(1,0,1)), f.x), mix(dhH(i + vec3(0,1,1)), dhH(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float dhF(vec3 p) { return dhV(p) * .55 + dhV(p * 2.13 + 7.1) * .28 + dhV(p * 4.37 + 3.3) * .17; }
  `;
  function dhbRim(m, hex, cloth) {
    const rc = new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), .55).multiplyScalar(.5), k = cloth ? 1 : 0;
    m.extensions = { derivatives: true };
    m.onBeforeCompile = sh => {
      sh.uniforms.uRim = { value: rc };
      sh.vertexShader = 'varying vec3 vObjP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vObjP = position;');
      sh.fragmentShader = 'uniform vec3 uRim;\n' + DHB_NOISE + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
  float dhBl = dhF(vObjP * ${cloth ? '3.0' : '2.2'});
  float dhCr = dhF(vObjP * ${cloth ? '7.0' : '4.5'});
  diffuseColor.rgb *= mix(.84, 1.1, dhBl) * mix(.88, 1.03, smoothstep(.25, .6, dhCr));
  ${cloth ? 'diffuseColor.rgb *= 1.0 - .05 * smoothstep(.55, .7, dhV(vObjP * vec3(3.0, 14.0, 3.0)));' : 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, .9, .88), smoothstep(.62, .8, dhBl) * .5);'}`)
        .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
  specularStrength = ${cloth ? '.2' : 'mix(.35, 1.15, smoothstep(.45, .75, dhF(vObjP * 2.5 + 11.0)))'};`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float fw = length(fwidth(vObjP)); float fade = 1.0 - smoothstep(.008, .03, fw);
    float h = (dhF(vObjP * ${cloth ? '4.0' : '3.2'}) * ${cloth ? '.05' : '.07'} + dhV(vObjP * vec3(${cloth ? '3.0, 11.0, 3.0' : '10.0, 10.0, 10.0'})) * ${cloth ? '.012' : '.01'} * fade);
    vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(h), hy = dFdy(h);
    vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
    normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 1.3); }`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.indirectDiffuse += diffuseColor.rgb * uRim * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2) * 1.8;');
    };
    m.customProgramCacheKey = () => 'dhbSkin' + k;
  }
  // a soft glow for the eyes, drawn once and shared
  let DHB_GLOW = null;
  function dhbGlowTex() {
    if (DHB_GLOW) return DHB_GLOW; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (DHB_GLOW = new THREE.CanvasTexture(c));
  }
  // a part of a boss: a group at its joint with a lit mesh (and an outline), optionally a glowing mesh; dbl: cloth seen from both sides
  function dhbPart(B, parent, x, y, z, fn, glow, dbl) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    if (fn) { const b = new GB(); fn(b); if (b.p.length) { const geo = b.build(); g.add(new THREE.Mesh(geo, dbl ? B.matD : B.mat)); if (!dbl) g.add(new THREE.Mesh(geo, B.ol)); B.geos.push(geo); } }
    if (glow) { const b = new GB(); glow(b); if (b.p.length) { const geo = b.build(); g.add(new THREE.Mesh(geo, B.gmat)); B.geos.push(geo); } }
    return g;
  }
  function dhbJ(B, n, g, ax, k, d, rest) { const j = { g, ax, k, d, v: 0, t: rest || 0 }; g.rotation[ax] = rest || 0; B.J[n] = j; B.Js.push(j); return j; }
  // the head: a sculpted skull (brow, sockets, cheekbones, nose or snout), glowing eyes, teeth, ears, and a jaw on a hinge
  function dhbHead(B, parent, x, y, z) {
    const Bd = B.Bd, bd = B.bd, F = Object.assign({ brow: .14, nose: .12, cheek: .05, hw: 1, hh: 1, hd: 1, snout: 0, ears: 'round', jaw: 1, teeth: 6, tooth: 1 }, Bd.face), hs = Bd.head;
    const H = (a, b, c) => [a * F.hw * hs, .72 * hs + b * F.hh * hs, .12 * hs + c * F.hd * hs]; B.H = H; B.hs = hs; B.F = F;
    const sk = dhbSkin(bd.skin, { mott: Bd.mott }), ivory = dhbSkin('#efe6cc', { mott: .2 }), sock = (a, b) => dhG(a, 0, .13) * dhG(b, 0, .11);
    const def = v => { const nx = v.x, ny = v.y, nz = v.z;
      if (ny < -.35) v.y = -.35 + (ny + .35) * .45; if (ny > 0) v.y *= .93;
      v.z += F.brow * dhG(ny, .3, .09) * dhP(nz, 3) * (1 - .25 * Math.abs(nx));
      v.z -= .15 * (sock(nx - .36, ny - .12) + sock(nx + .36, ny - .12)) * dhP(nz, 1);
      v.z += F.nose * dhG(nx, 0, .1) * dhG(ny, -.06, .12) * dhP(nz, 4) + F.snout * dhP(.1 - ny, 1) * dhP(nz, 2);
      v.x += Math.sign(nx) * F.cheek * dhG(ny, -.1, .12) * dhP(nz, 1); if (ny < -.05) v.x *= 1 - .12 * (-.05 - ny); };
    const cf = (v, n) => sk(v, n).multiplyScalar(1 - .55 * Math.min(1, sock(v.x - .36, v.y - .12) + sock(v.x + .36, v.y - .12)) * dhP(v.z, .5));
    const head = dhbPart(B, parent, x, y, z, b => {
      dhbOrg(b, new THREE.SphereGeometry(1, Math.round(30 * DHBQ.k), Math.round(22 * DHBQ.k)), new THREE.Matrix4().compose(new THREE.Vector3(0, .72 * hs, .12 * hs), DHB_Q0, new THREE.Vector3(F.hw * hs, F.hh * hs, F.hd * hs)), cf, def);
      dhbSph(b, H(0, -.4, .45), .36 * hs, dhbFlat('#2a0c0c'));
      for (let i = 0; i < F.teeth; i++) { const a = (-.5 + i / (F.teeth - 1)) * 1.3, p = H(Math.sin(a) * .6, -.36, Math.cos(a) * .72); dhbCap(b, p, [p[0], p[1] - .28 * hs * F.tooth, p[2] + .02], .075 * hs * F.tooth, .012, ivory, { seg: 8, n: 4 }); }
      for (const s of [-1, 1]) {
        if (F.ears === 'point') dhbCap(b, H(s * .9, .12, -.05), H(s * 1.42, .62, -.3), .2 * hs, .02, sk, { sz: .45, seg: 10 });
        else if (F.ears === 'round') dhbSph(b, H(s * .95, .08, -.05), .24 * hs, sk, [.45, 1, .8]);
        dhbSph(b, H(s * .36, .12, .86), .045 * hs, dhbFlat('#0c0a08'), [.55, 1.7, .5], null, 8);
      }
    }, b => { for (const s of [-1, 1]) dhbSph(b, H(s * .36, .12, .8), .13 * hs, dhbFlat(F.eye || bd.c), null, null, 12); });
    // glowing eyes that read from across the road
    { const em = new THREE.SpriteMaterial({ map: dhbGlowTex(), color: new THREE.Color(F.eye || bd.c).lerp(new THREE.Color('#ffffff'), .15), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .85 }); B.eyeM = em;
      for (const s of [-1, 1]) { const sp = new THREE.Sprite(em), p = H(s * .36, .12, .95); sp.position.set(p[0], p[1], p[2]); sp.scale.setScalar(.62 * hs); head.add(sp); } }
    // the lower jaw hangs from a hinge under the ears
    const jc = F.jawC ? dhbSkin(F.jawC, { mott: .4 }) : sk, piv = H(0, -.3, -.2);
    const jaw = dhbPart(B, head, piv[0], piv[1], piv[2], b => {
      const c = [0, -.22 * F.hh * hs, .55 * F.hd * hs]; dhbSph(b, c, hs, jc, [.62 * F.hw * F.jaw, .26 * F.hh, .62 * F.hd], v => { if (v.y > .35) v.y = .35 + (v.y - .35) * .3; });
      for (let i = 0; i < F.teeth; i++) { const a = (-.5 + i / (F.teeth - 1)) * 1.2, p = [Math.sin(a) * .5 * F.hw * F.jaw * hs, c[1] + .12 * hs, c[2] + (Math.cos(a) * .5 - .1) * F.hd * hs]; dhbCap(b, p, [p[0], p[1] + .22 * hs * F.tooth, p[2]], .065 * hs * F.tooth, .012, ivory, { seg: 8, n: 4 }); }
    });
    B.head = head; B.jaw = jaw; return head;
  }
  // hands (from the wrist down -y): a fist, a clawed hand, long thin fingers; and feet (from the ankle)
  function dhbHand(b, h, cf, style, clawC) {
    dhbSph(b, [0, -h * .75, h * .05], h, cf, [1, .82, 1.12]);
    const cc = dhbSkin(clawC || '#e8dcc0', { mott: .2 });
    if (style === 'fist') { for (let i = 0; i < 4; i++) { const x = (-1.5 + i) * h * .43, K = [x, -h * 1.22, h * .42], M = [x, -h * 1.4, h * .9], T = [x * .95, -h * 1.85, h * .66]; dhbCap(b, K, M, h * .29, h * .27, cf, { seg: 10, n: 4 }); dhbCap(b, M, T, h * .27, h * .23, cf, { seg: 10, n: 4 }); }
      dhbCap(b, [h * .78, -h * .65, h * .35], [h * .6, -h * 1.1, h * .9], h * .29, h * .23, cf, { seg: 10, n: 4 }); return; }
    const thin = style === 'thin', L = thin ? 1.9 : 1, rr2 = thin ? .55 : 1;
    for (let i = 0; i < 4; i++) { const x = (-1.5 + i) * h * .42, K = [x, -h * 1.3, h * .3], M = [x * 1.15, -h * (1.3 + .7 * L), h * .5], T = [x * 1.25, -h * (1.3 + 1.25 * L), h * .55], E = [x * 1.25, -h * (1.3 + 1.25 * L) - h * .55, h * 1];
      dhbCap(b, K, M, h * .27 * rr2, h * .24 * rr2, cf, { seg: 10, n: 4 }); dhbCap(b, M, T, h * .24 * rr2, h * .2 * rr2, cf, { seg: 10, n: 4 }); dhbCap(b, T, E, h * .19 * rr2, h * .015, cc, { seg: 8, n: 4 }); }
    dhbCap(b, [h * .8, -h * .7, h * .3], [h * 1.05, -h * 1.4, h * .7], h * .27 * rr2, h * .2 * rr2, cf, { seg: 10, n: 4 });
  }
  function dhbFoot(b, r, ank, cf, style, clawC) {
    dhbSph(b, [0, -ank * .4, 0], r * .74, cf);
    dhbSph(b, [0, -ank * .75, r * .7], r * .9, cf, [1, .55, 1.65], v => { if (v.y < -.6) v.y = -.6 - (v.y + .6) * .2; });
    if (style === 'boot') { dhbSph(b, [0, -ank * .75 - r * .38, r * .7], r * .95, dhbSkin('#1c1814', { mott: .2 }), [1.03, .14, 1.7]); return; }
    const cc = dhbSkin(clawC || '#e8dcc0', { mott: .2 });
    for (let i = 0; i < 4; i++) { const x = (-1.5 + i) * r * .4, p = [x, -ank * .78 - r * .12, r * 2.05 - Math.abs(-1.5 + i) * r * .15]; dhbSph(b, p, r * .3, cf, [1, .8, 1.25], null, 12); if (style === 'claw') dhbCap(b, [p[0], p[1], p[2] + r * .2], [p[0], p[1] - r * .25, p[2] + r * .75], r * .17, r * .015, cc, { seg: 8, n: 4 }); }
  }
  // a cape or cloak sheet, hanging from its pivot and bent round the back
  function dhbCapeGeo(b, w, L, rad, cf) {
    const g = new THREE.PlaneGeometry(w, L, 12, 16); g.translate(0, -L / 2, 0);
    dhbOrg(b, g, DHB_I, cf, v => { const a = v.x / (w / 2) * 1.2, r = rad + (-v.y) * .16; v.z = -(Math.cos(a) * r - rad) - .05 + .14 * Math.sin(v.x * 3 + v.y * .6) * (-v.y / L); v.x = Math.sin(a) * r * 1.05; });
  }

  // detail: lighter bodies on the low graphics setting and in battery saver
  const DHBQ = { k: 1 };
  function dhwBossModel(bd) {
    dhbK(); DHBQ.k = typeof X === 'object' && X && (X.saver || (X.q && X.q.dust === 0)) ? .66 : 1;
    const Bd = Object.assign({}, DH_BDEF, DH_BUILD[bd.id] || {}); Bd.cl = Object.assign({}, Bd.cl); Bd.neckR = Bd.neckR || Bd.head * .5;
    const B = { id: bd.id, bd, Bd, g: new THREE.Group(), geos: [], fx: [], spin: [], extra: {}, J: {}, Js: [], tails: [] };
    B.mat = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, shininess: 38, specular: 0x3a3a3a, emissive: 0x000000 }); dhbRim(B.mat, bd.c);
    B.matD = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, shininess: 10, specular: 0x1a1a1a, emissive: 0x000000, side: THREE.DoubleSide }); dhbRim(B.matD, bd.c, true);
    B.gmat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }); B.ol = outlineMat(.035);
    if (bd.id === 'hollow') for (const m of [B.mat, B.matD, B.gmat, B.ol]) { m.transparent = true; m.opacity = .92; }
    const bp = B.bp = DH_BPLAN[bd.id] || 'bi', Tz = B.Tz = dhbTorso(Bd), T = Bd.tor, clo = Bd.cl, sl = bp === 'strider';
    const C = (hex, mo) => dhbSkin(hex, { mott: mo == null ? .35 : mo }), FL = dhbFlat;
    const skin = dhbSkin(bd.skin, { mott: Bd.mott }), cloth = C(bd.shirt, .45), pants = C(bd.pants, .4);
    const hem = v => (clo.hem == null ? 9 : clo.hem) + .03 * Math.sin(Math.atan2(v.x, v.z) * 7) + .018 * Math.sin(Math.atan2(v.x, v.z) * 17 + 1);
    const torCf = (v, n) => { const f = v.y / T; if (f < .1 && clo.pants !== false && bp !== 'fly' && !sl && clo.hem !== -1) return pants(v, n); if (f > hem(v) && f < (clo.top == null ? 1 : clo.top)) return cloth(v, n); return skin(v, n); };
    const root = B.root = new THREE.Group(); B.g.add(root); B.pelvis = new THREE.Group(); root.add(B.pelvis);
    B.torso = B.body = dhbPart(B, B.pelvis, 0, 0, 0, b => dhbOrg(b, Tz.geo(), DHB_I, torCf, Tz.def));
    // fitting helpers on the torso's surface (phi: 0 front, +pi/2 its right; f: 0 the hips, 1 the neck)
    const V = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);
    const cap = dhbCap, sph = dhbSph;
    const bandPts = (f0, f1) => { const p = [V2(Tz.R(f0) * .9, f0 * T)]; for (let i = 0; i <= 8; i++) { const f = f0 + (f1 - f0) * i / 8; p.push(V2(Tz.R(f), f * T)); } p.push(V2(Tz.R(f1) * .9, f1 * T)); return p; };
    const band = (b, f0, f1, puff, cf) => dhbOrg(b, new THREE.LatheGeometry(bandPts(f0, f1), 30), DHB_I, cf, Tz.def, puff);
    const shell = (b, f0, f1, a0, a1, puff, cf) => dhbOrg(b, new THREE.LatheGeometry(bandPts(f0, f1), 14, a0, a1 - a0), DHB_I, cf, Tz.def, puff);
    const onS = (ph, f, lift) => { const s = Tz.sn(ph, f), up = V(0, 1, 0).addScaledVector(s.n, -s.n.y).normalize(), side = new THREE.Vector3().crossVectors(up, s.n).normalize(); return new THREE.Matrix4().makeBasis(side, up, s.n).setPosition(s.p.addScaledVector(s.n, lift || 0)); };
    const plate = (b, ph, f, w, h, t, cf, rz) => { const m = onS(ph, f, t * .25); if (rz) m.multiply(new THREE.Matrix4().makeRotationZ(rz)); dhbOrg(b, roundedBox(w, h, t, Math.min(w, h, t) * .35, 2), m, cf); };
    const stud = (b, ph, f, r, cf, sq) => { const m = onS(ph, f, r * .15); m.multiply(new THREE.Matrix4().makeScale(1, 1, sq || 1)); dhbOrg(b, new THREE.SphereGeometry(r, 14, 10), m, cf); };
    const spike = (b, ph, f, r, h, cf, up) => { const s = Tz.sn(ph, f), d = s.n.clone().add(V(0, up == null ? .3 : up, 0)).normalize(), A = s.p.clone().addScaledVector(s.n, -r * .3); cap(b, A.toArray(), A.clone().addScaledVector(d, h).toArray(), r, r * .05, cf, { seg: 10, n: 6 }); };
    const strap = (b, path, w, t, cf) => { const N = 18, pts = [];
      for (let i = 0; i <= N; i++) { const u = i / N * (path.length - 1), k = Math.min(path.length - 2, Math.floor(u)), q = u - k; pts.push(Tz.sn(path[k][0] + (path[k + 1][0] - path[k][0]) * q, path[k][1] + (path[k + 1][1] - path[k][1]) * q)); }
      for (let i = 0; i < N; i++) { const a = pts[i], c = pts[i + 1], nn = a.n.clone().add(c.n).normalize(), dir = c.p.clone().sub(a.p), L = dir.length(); dir.normalize(); const side = new THREE.Vector3().crossVectors(dir, nn).normalize(), n2 = new THREE.Vector3().crossVectors(side, dir);
        dhbOrg(b, roundedBox(w, L * 1.15, t, t * .45, 1), new THREE.Matrix4().makeBasis(side, dir, n2).setPosition(a.p.clone().add(c.p).multiplyScalar(.5).addScaledVector(n2, t * .4)), cf); } };
    const ring = (b, y, r, tube, cf) => dhbOrg(b, new THREE.TorusGeometry(r, tube, 10, 28), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y, 0), cf);
    const P = (parent, x, y, z, fn, glow, dbl) => dhbPart(B, parent, x, y, z, fn, glow, dbl);
    // ---- shoulders and arms (the strider's are its legs), hands ----
    // the shoulders follow the chest: bony and sloped, big and round, soft and low, square, or rolled forward
    const SHB = { ribs: [.88, -.3, .86, 0], pecs: [1.5, .08, 1.04, 0], pot: [1.05, -.22, 1.1, .06], slab: [1.32, .14, 1.06, 0], barrel: [1.26, .1, 1.02, 0], keel: [.9, -.12, .9, .05], hump: [1.12, -.32, .94, .32], lean: [1.2, 0, 1, 0] }[Bd.chest || 'lean'] || [1.2, 0, 1, 0];
    const shF = .84, shX = Tz.R(shF) * Bd.sx * .86 * SHB[2], shY = shF * T + Bd.traps * .25 + SHB[1], shZ = -.08 - Bd.hunch * .25 + SHB[3];
    const ua = Bd.arm * (sl ? .5 : .47), fa = Bd.arm * (sl ? .44 : .41), ar = Bd.armR, h = ar * (Bd.handK || 1.05), ank = sl ? Bd.arm * .06 : Bd.hip * .08;
    const sleeve = clo.sleeve || 0, armCf = len => (v, n) => (-v.y / len < sleeve ? cloth : skin)(v, n);
    for (const sd of [-1, 1]) {
      const L = sd < 0 ? 'L' : 'R', stump = bp === 'arm1' && sd < 0;
      const A = P(B.torso, sd * shX, shY, shZ, b => {
        if (sl) cap(b, [0, ar * .3, 0], [0, -ua, 0], ar * 1.35, ar * .72, armCf(ua), { fb: ar * .35, fa: .3, bb: ar * .2, ba: .45 });
        else if (stump) cap(b, [0, 0, 0], [0, -ua * .36, 0], ar * 1.2, ar * .95, armCf(ua * .36), { fb: ar * .2 });
        else cap(b, [0, 0, 0], [0, -ua, 0], ar * SHB[0], ar * (SHB[0] < 1 ? .66 : .8), armCf(ua), { fb: ar * (Bd.chest === 'pecs' ? .55 : SHB[0] < 1 ? .18 : .38), fa: .42, bb: ar * .2, ba: .45, bul: ar * (Bd.chest === 'pecs' ? .16 : .08) });
      });
      const Fo = P(A, 0, -ua, 0, stump ? null : b => {
        if (sl) { cap(b, [0, 0, 0], [0, -fa, 0], ar * .78, ar * .46, skin, { bb: ar * .3, ba: .28 }); sph(b, [0, -ar * .1, ar * .55], ar * .34, skin, [1, .8, .6]); }
        else cap(b, [0, 0, 0], [0, -fa, 0], ar * .84, ar * .6, skin, { bul: ar * .22, at: .22, bw: .2, fb: ar * .1 });
      });
      const Hd = P(Fo, 0, -fa, 0, stump ? null : b => sl ? dhbFoot(b, ar * 1.05, ank, skin, Bd.foot) : dhbHand(b, h, skin, Bd.hand));
      B['arm' + L] = A; B['fore' + L] = Fo; B['hand' + L] = Hd;
    }
    // ---- legs ----
    const lr = Bd.legR, tl = Bd.hip * .47, shn = Bd.hip * .45, la = Bd.hip * .08, hx = Bd.pel * Bd.sx * .5;
    const legCf = (v, n) => (clo.shorts ? (-v.y / tl < clo.shorts ? pants : skin) : clo.pants === false ? skin : pants)(v, n), shinCf = clo.shorts || clo.pants === false ? skin : pants;
    for (const sd of [-1, 1]) {
      const L = sd < 0 ? 'L' : 'R', has = bp !== 'fly' && !sl;
      const Lg = P(B.pelvis, sd * hx, 0, 0, has ? b => cap(b, [0, lr * .2, 0], [0, -tl, 0], lr * 1.15, lr * .8, legCf, { fb: lr * .3, fa: .35, bb: lr * .15, ba: .5 }) : null);
      const Sh = P(Lg, 0, -tl, 0, has ? b => { cap(b, [0, 0, 0], [0, -shn, 0], lr * .82, lr * .5, shinCf, { bb: lr * .32, ba: .28 }); sph(b, [0, -lr * .08, lr * .62], lr * .34, shinCf, [1, .85, .6]); } : null);
      const Ft = P(Sh, 0, -shn, 0, has ? b => dhbFoot(b, lr, la, Bd.foot === 'boot' ? C('#3a2e24', .3) : skin, Bd.foot) : null);
      B['leg' + L] = Lg; B['shin' + L] = Sh; B['foot' + L] = Ft;
    }
    // ---- neck and head ----
    const nk = Bd.neck, nr = Bd.neckR;
    B.neck = P(B.torso, 0, T * .96, Bd.hunch * .5, b => cap(b, [0, nk + .35, 0], [0, -.5, -Bd.hunch * .3], nr, nr * 1.3, skin, { fb: nr * .1 }));
    dhbHead(B, B.neck, 0, nk + .05, .08);
    const H = B.H, hs = B.hs;
    // ---- how it stands ----
    const reach = ua + fa + (sl ? ank * 1.2 : h * 1.9);
    B.lean = bp === 'quad' ? Math.acos(cl((reach * .9 - Bd.hip) / shY, .15, .95)) : sl ? .28 : 0;
    B.hipY = sl ? reach * .97 - shY * Math.cos(B.lean) : Bd.hip; B.pelvis.position.y = B.hipY;
    B.h = B.hipY + (T + nk + 2 * hs) * Math.cos(B.lean * .8);
    B.cad = 4.2 * Math.sqrt(2.7 / Math.max(1.8, sl ? reach * .55 : Bd.hip)); B.stride = Bd.stride || 1;
    const rz9 = Tz.R(.9) * Bd.sz;

    // ---- what makes each one itself ----
    switch (bd.id) {
      case 'king': { const gold = C('#e8b830', .3), blk = C('#1c1d21', .2), yel = C('#ffd23f', .2), erm = C('#f2eee4', .25);
        P(B.torso, 0, 0, 0, b => { band(b, .085, .15, .07, C('#5a3a22')); plate(b, 0, .118, .6, .45, .16, gold); band(b, .93, .99, .14, erm);
          strap(b, [[-1.05, .9], [-.3, .62], [.45, .36], [1.15, .16]], .5, .09, blk); for (const [ph, f] of [[-.62, .76], [-.02, .55], [.52, .34]]) plate(b, ph, f, .1, .36, .06, yel, .95);
          for (let i = 0; i < 4; i++) stud(b, 0, .3 + i * .12, .09, gold); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stud(b, s * (.25 + i * .12), .96, .07, C('#1c1d21', .1)); });
        for (const A of [B.armL, B.armR]) P(A, 0, 0, 0, b => ring(b, -ua * .5, ar * 1, .1, gold));
        B.extra.cape = P(B.torso, 0, shY + .1, -rz9 * .78, b => { dhbCapeGeo(b, Tz.R(.88) * Bd.sx * 2.3, B.hipY + T * .72, rz9 * .8, (v, n) => (v.y < -(B.hipY + T * .72) + .35 ? gold : C('#5a1a7a', .4))(v, n)); }, null, true);
        P(B.head, 0, 0, 0, b => { const c = H(0, .5, 0), r = .84 * B.F.hw * hs; dhbOrg(b, new THREE.LatheGeometry([V2(r * .95, -.16), V2(r * 1.04, -.12), V2(r * 1.04, .16), V2(r * .95, .2)], 28), new THREE.Matrix4().compose(V(...c), DHB_Q0, V(1, 1, B.F.hd / B.F.hw)), gold);
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = [c[0] + Math.sin(a) * r * .92, c[1] + .1, c[2] + Math.cos(a) * r * .92 * B.F.hd / B.F.hw]; cap(b, p, [p[0] * 1.08, p[1] + .9, p[2] * 1.08], .27, .03, (v, n) => (-v.y > .33 && -v.y < .5 ? C('#ffffff', .1) : C('#ff6a12', .2))(v, n), { seg: 14, n: 6 }); }
          for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; sph(b, [c[0] + Math.sin(a) * r * 1.04, c[1], c[2] + Math.cos(a) * r * 1.04 * B.F.hd / B.F.hw], .09, C(i & 1 ? '#3a8aff' : '#ff3a5a', .1), null, null, 10); } });
        P(B.handR, 0, -h * .95, h * .5, b => { const m = C('#4a4e56', .3); cap(b, [0, 3.4, 0], [0, -1.6, 0], .13, .15, m, { seg: 10 }); cap(b, [0, 3.35, 0], [.9, 3.75, 0], .1, .09, m, { seg: 8 }); sph(b, [1, 3.6, 0], .34, C('#2a2c30', .2), [1, .55, 1]); }, b => sph(b, [1, 3.42, 0], .24, FL('#fff2c0'), [1, .45, 1]));
        break; }
      case 'scrap': { const rust = C('#8a4a2a', .9), iron = C('#6a6f78', .5), bolt = C('#c8ccd2', .2);
        P(B.torso, 0, 0, 0, b => { band(b, .08, .14, .06, C('#3a2a1e')); plate(b, .55, .1, .5, .5, .3, C('#5a4030', .4)); shell(b, .42, .7, -.75, .55, .1, rust); for (const [ph, f] of [[-.6, .67], [.42, .67], [-.6, .45], [.42, .45]]) stud(b, ph, f, .08, bolt);
          for (const s of [-1, 1]) { const st = Tz.sn(Math.PI + s * .35, .72); cap(b, st.p.toArray(), [st.p.x * 1.1, st.p.y + 2.6, st.p.z - 1.1], .22, .2, C('#3a3434', .4), { seg: 12 }); } });
        B.fx.push(['smoke', B.torso, -Tz.sn(Math.PI - .35, .72).p.x * 1.1, .72 * T + 2.7, Tz.sn(Math.PI, .72).p.z - 1.1], ['smoke', B.torso, Tz.sn(Math.PI + .35, .72).p.x * 1.1, .72 * T + 2.7, Tz.sn(Math.PI, .72).p.z - 1.1]);
        P(B.armR, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(ar * 1.75, 18, 12, 0, TAU, 0, 1.35), new THREE.Matrix4().compose(V(0, .1, 0), DHB_Q0, V(1, .8, 1)), rust); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; sph(b, [Math.cos(a) * ar * 1.2, .55, Math.sin(a) * ar * 1.2], .08, bolt, null, null, 8); } });
        P(B.armL, 0, 0, 0, b => { cap(b, [0, -ua * .3, 0], [0, -ua * .42, 0], ar * 1.08, ar * 1.08, iron); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; sph(b, [Math.cos(a) * ar * .9, -ua * .4, Math.sin(a) * ar * .9], .08, bolt, null, null, 8); } cap(b, [.12, -ua * .45, 0], [.3, -ua * .45 - .7, .25], .06, .05, C('#c83a2a', .1), { seg: 6 }); cap(b, [-.12, -ua * .45, .1], [-.32, -ua * .45 - .6, -.2], .06, .05, C('#2a6ac8', .1), { seg: 6 }); });
        B.fx.push(['zap', B.armL, 0, -ua * .5, 0]);
        B.extra.saw = P(B.handR, 0, -h * 1.1, h * 1.3, b => { dhbOrg(b, new THREE.CylinderGeometry(1.5, 1.5, .1, 32), new THREE.Matrix4().makeRotationX(Math.PI / 2), C('#c8ccd2', .2)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; cap(b, [Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0], [Math.cos(a + .2) * 1.8, Math.sin(a + .2) * 1.8, 0], .11, .01, C('#e8ecf0', .1), { seg: 6, n: 3 }); } sph(b, [0, 0, 0], .32, iron, [1, 1, .6]); });
        B.spin.push([B.extra.saw, 'z', 14]); break; }
      case 'dust': { const bone = C('#efe6cc', .3), cloth2 = C('#a8784a', .6);
        P(B.head, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(1, 26, 18, Math.PI * .1, Math.PI * .8, .15, 1.9), new THREE.Matrix4().compose(V(0, .72 * hs, .12 * hs), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)), V(B.F.hw * hs * 1.08, B.F.hh * hs * 1.06, B.F.hd * hs * 1.08)), (v, n) => bone(v, n).multiplyScalar(1 - .7 * Math.min(1, dhG(v.x - .36, 0, .14) * dhG(v.y - .12, 0, .12) + dhG(v.x + .36, 0, .14) * dhG(v.y - .12, 0, .12))));
          for (const s of [-1, 1]) { let p = H(s * .75, .55, 0); for (let i = 0; i < 4; i++) { const q = [p[0] + s * .45, p[1] + .35 - i * .05, p[2] - .2 + i * .18]; cap(b, p, q, .26 - i * .05, .21 - i * .05, bone, { seg: 12, n: 4 }); p = q; } } }, b => { for (const s of [-1, 1]) sph(b, H(s * .36, .12, 1.02), .12 * hs, FL('#ffb030'), null, null, 10); });
        P(B.torso, 0, 0, 0, b => { const pts = []; for (let i = 0; i <= 14; i++) { const f = .98 - i / 14 * .62; pts.push(V2(Tz.R(Math.max(f, .6)) * 1.06 + dhP((.9 - f) / .55, 1.4) * 1.4, f * T)); } pts.push(V2(Tz.R(.36) * .9, .36 * T)); dhbOrg(b, new THREE.LatheGeometry(pts, 30), DHB_I, (v, n) => ((Math.floor(v.y * 1.4) & 1) ? cloth2 : C('#8a5a3a', .6))(v, n), v => { const f = v.y / T; v.x *= Bd.sx; v.z *= Bd.sz; if (f < .45) v.y += .25 * Math.sin(Math.atan2(v.x, v.z) * 9); });
          band(b, .95, 1.02, .2, C('#c84a2a', .4)); }, null, true);
        for (const F2 of [B.foreL, B.foreR]) P(F2, 0, 0, 0, b => { for (let i = 0; i < 3; i++) ring(b, -fa * (.25 + i * .22), ar * .78, .1, C('#d8c8a0', .4)); });
        B.tor = P(B.pelvis, 0, 0, 0, b => { const H0 = B.hipY + 1, pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(V2(.35 + (Bd.pel * 1.1 - .35) * dhP(t, 1.6), -H0 + t * (H0 - .3))); } dhbOrg(b, new THREE.LatheGeometry(pts, 26), DHB_I, (v, n) => ((Math.sin(Math.atan2(v.x, v.z) * 3 + v.y * 2.2) > 0) ? C('#c8a878', .5) : C('#a8885a', .5))(v, n)); });
        B.spin.push([B.tor, 'y', 7]); B.float = 1; B.fx.push(['dust']); break; }
      case 'over': { const moss = C('#4a7a32', .8), moss2 = C('#5f8f3a', .8), bark = C('#5a3e2a', 1.2);
        P(B.torso, 0, 0, 0, b => { for (let i = 0; i < 22; i++) { const ph = (dhH3(i, 1, 2) - .5) * 5.8, f = .25 + dhH3(i, 3, 4) * .68; stud(b, ph, f, .22 + dhH3(i, 5, 6) * .25, i & 1 ? moss : moss2, .35); }
          for (const s of [-1, 1]) { const st = Tz.sn(s * 1.45, .9); cap(b, st.p.toArray(), [st.p.x, st.p.y + .7, st.p.z], .16, .2, C('#e8dcc0', .2)); sph(b, [st.p.x, st.p.y + .85, st.p.z], .55, (v, n) => (dhH3(Math.round(v.x * 6), Math.round(v.z * 6), 1) > .8 ? C('#f8f0e0', .1) : C('#c83a2a', .3))(v, n), [1, .55, 1]); }
          for (const [ph, f, dx, ln] of [[Math.PI - .5, .86, -1, 3.2], [Math.PI + .5, .88, 1, 3.4], [Math.PI, .8, 0, 2.6]]) { const st = Tz.sn(ph, f); let p = st.p.toArray(); const dir = [dx * .45, 1, -.55]; for (let k = 0; k < 3; k++) { const q = [p[0] + dir[0] * ln / 3 + dhH3(k, ph, 1) * .3 - .15, p[1] + dir[1] * ln / 3, p[2] + dir[2] * ln / 3]; cap(b, p, q, .22 - k * .05, .17 - k * .05, bark, { seg: 10, n: 4 }); if (k) { const r = [q[0] + (dx || (k & 1 ? 1 : -1)) * .8, q[1] + .5, q[2] - .2]; cap(b, q, r, .1, .06, bark, { seg: 8, n: 3 }); sph(b, r, .6, moss2, [1, .8, 1], null, 12); } p = q; } sph(b, p, .9, moss, [1, .75, 1], null, 14); } });
        for (const A of [B.armL, B.armR]) P(A, 0, 0, 0, b => { for (let i = 0; i < 7; i++) { const a = i * 1.1, y = -ua * (.1 + i * .12); sph(b, [Math.cos(a) * ar * .95, y, Math.sin(a) * ar * .95], .14, moss2, [1, .6, 1], null, 8); } });
        B.fx.push(['leaf']); break; }
      case 'frost': { const ice = C('#c8f0ff', .2), ice2 = C('#e0f8ff', .2), fur = C('#e8ecf0', .4);
        P(B.torso, 0, 0, 0, b => { band(b, .06, .15, .1, fur); for (const [ph, f, r, hh2] of [[-1.35, .88, .4, 2], [-1.6, .78, .3, 1.4], [1.35, .88, .4, 2], [1.6, .78, .3, 1.4], [Math.PI, .82, .4, 2.4], [Math.PI - .45, .72, .32, 1.7], [Math.PI + .45, .72, .32, 1.7], [Math.PI, .58, .3, 1.4]]) spike(b, ph, f, r, hh2, ice, .5);
          for (let i = 0; i < 10; i++) stud(b, (dhH3(i, 7, 1) - .5) * 5, .2 + dhH3(i, 2, 9) * .6, .18, ice2, .3); });
        for (const F2 of [B.foreL, B.foreR]) P(F2, 0, 0, 0, b => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; cap(b, [Math.cos(a) * ar * .6, -fa * .55, Math.sin(a) * ar * .6], [Math.cos(a) * ar * 1.4, -fa * .4, Math.sin(a) * ar * 1.4], .15, .01, ice, { seg: 6, n: 3 }); } });
        P(B.jaw, 0, 0, 0, b => { for (let i = 0; i < 6; i++) { const x = (-.5 + i / 5) * .9 * hs, y = -.4 * hs, z = .62 * hs - Math.abs(x) * .3; cap(b, [x, y, z], [x * 1.05, y - (.5 + (i % 2) * .35) * hs, z + .05], .09 * hs, .01, ice2, { seg: 6, n: 3 }); } });
        B.fx.push(['frost']); break; }
      case 'behe': { const steel = C('#4a4e56', .4), haz = (v, n) => ((Math.floor((v.x + v.y) * 2.2) & 1) ? C('#1c1d21', .1) : C('#e8b830', .2))(v, n);
        P(B.torso, 0, 0, 0, b => { band(b, .06, .13, .08, haz); shell(b, .14, .56, -.85, .85, .07, C('#3a4a5a', .5)); for (const s of [-1, 1]) strap(b, [[s * .45, .5], [s * .5, .8], [s * .6, .97], [Math.PI - s * .5, .85], [Math.PI - s * .45, .3]], .38, .08, C('#3a4a5a', .5)); for (const s of [-1, 1]) stud(b, s * .45, .52, .12, C('#c8ccd2', .2));
          for (const s of [-1, 1]) { const st = Tz.sn(Math.PI + s * .4, .78); cap(b, st.p.toArray(), [st.p.x, st.p.y + 3.4, st.p.z - .4], .42, .38, C('#3a3434', .4), { seg: 16 }); }
          plate(b, 0, .38, 1.6, 1.3, .3, steel); }, b => { const m = onS(0, .38, .32); dhbOrg(b, roundedBox(1.2, .9, .08, .03, 1), m, FL('#ff7a1a')); });
        for (const s of [-1, 1]) { const st = Tz.sn(Math.PI + s * .4, .78); B.fx.push(['smoke', B.torso, st.p.x, st.p.y + 3.5, st.p.z - .4]); }
        for (const A of [B.armL, B.armR]) P(A, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(ar * 1.6, 18, 12, 0, TAU, 0, 1.3), new THREE.Matrix4().compose(V(0, .15, 0), DHB_Q0, V(1, .75, 1)), steel); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sph(b, [Math.cos(a) * ar * 1.25, .5, Math.sin(a) * ar * 1.25], .08, C('#c8ccd2', .2), null, null, 8); } });
        B.extra.ball = P(B.handL, 0, -h * 1.2, 0, b => { for (let i = 0; i < 6; i++) dhbOrg(b, new THREE.TorusGeometry(.2, .07, 8, 16), new THREE.Matrix4().makeRotationY(i & 1 ? Math.PI / 2 : 0).setPosition(0, -i * .42, 0), C('#9aa0a8', .2)); sph(b, [0, -3.2, 0], 1.2, C('#3a3d44', .4), null, null, 24); for (let i = 0; i < 8; i++) { const a = i * 2.4, e = Math.acos(1 - 2 * (i + .5) / 8); const d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]; cap(b, [d[0] * 1.1, -3.2 + d[1] * 1.1, d[2] * 1.1], [d[0] * 1.6, -3.2 + d[1] * 1.6, d[2] * 1.6], .18, .02, C('#6a6f78', .2), { seg: 8, n: 3 }); } });
        break; }
      case 'hollow': { const cloak = C('#2e2840', .5), dark = C('#211b2e', .4);
        P(B.torso, 0, 0, 0, b => { const H0 = B.hipY + .4, pts = [V2(Tz.R(.96) * 1.1, .96 * T)]; for (let i = 1; i <= 18; i++) { const t = i / 18, y = .96 * T - t * (.96 * T + H0); pts.push(V2(Tz.R(Math.max(.05, y / T)) * 1.12 + dhP(t, 1.6) * 1.8, y)); } pts.push(V2(.4, -H0 + .1));
          dhbOrg(b, new THREE.LatheGeometry(pts, 30), DHB_I, cloak, v => { v.x *= Bd.sx; v.z *= Bd.sz; if (v.y < -H0 * .3) { const a = Math.atan2(v.x, v.z); v.y += .45 * (Math.sin(a * 7) * .6 + Math.sin(a * 13 + 1) * .4) * dhP((-v.y - H0 * .3) / H0, 1); } }); });
        P(B.head, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(1, 26, 18, Math.PI / 2 + .75, TAU - 1.5, 0, Math.PI * .82), new THREE.Matrix4().compose(V(0, .82 * hs, .02), DHB_Q0, V(1.28 * B.F.hw * hs, 1.32 * B.F.hh * hs, 1.3 * B.F.hd * hs)), dark); cap(b, [0, 1.9 * hs, -.3 * hs], [0, 2.9 * hs, -1 * hs], .45 * hs, .02, dark, { seg: 12 }); }, null, true);
        B.float = 1; B.fx.push(['wisp']); break; }
      case 'red': { const glowL = FL('#ff3a1a'), stone = C('#4a4440', .8);
        P(B.torso, 0, 0, 0, b => { band(b, .05, .13, .06, C('#2a2420', .3)); for (let i = 0; i < 14; i++) stud(b, (dhH3(i, 4, 4) - .5) * 5.6, .2 + dhH3(i, 8, 1) * .72, .25 + dhH3(i, 1, 1) * .2, stone, .3); }, b => { strap(b, [[-.5, .82], [-.2, .62], [-.45, .44], [-.1, .28]], .1, .06, glowL); strap(b, [[.6, .78], [.3, .56], [.55, .36]], .1, .06, glowL); strap(b, [[Math.PI - .4, .8], [Math.PI, .55], [Math.PI + .4, .35]], .1, .06, glowL); });
        P(B.head, 0, 0, 0, b => { for (const s of [-1, 1]) { let p = H(s * .7, .55, .2); for (let i = 0; i < 4; i++) { const q = [p[0] + s * .25, p[1] + .38, p[2] + .28 - i * .05]; cap(b, p, q, .24 - i * .05, .19 - i * .05, C('#2a2422', .2), { seg: 12, n: 4 }); p = q; } } });
        for (const A of [B.armL, B.armR]) P(A, 0, 0, 0, null, b => { dhbCap(b, [0, -ua * .2, ar * 1], [ar * .2, -ua * .7, ar * .82], .06, .05, glowL, { seg: 6 }); });
        B.fx.push(['ember']); break; }
      case 'burrow': { const yel = C('#e8b830', .3), dirt = C('#6a5a44', .9);
        P(B.torso, 0, 0, 0, b => { band(b, .08, .14, .06, C('#3a2a1e')); for (const s of [-1, 1]) strap(b, [[s * .45, .14], [s * .45, .7], [s * .5, .97], [Math.PI - s * .45, .7], [Math.PI - s * .45, .14]], .28, .07, C('#8a2a1e', .4)); for (let i = 0; i < 12; i++) stud(b, (dhH3(i, 2, 3) - .5) * 6, .15 + dhH3(i, 6, 1) * .7, .22, dirt, .25); });
        P(B.head, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(1, 26, 14, 0, TAU, 0, 1.45), new THREE.Matrix4().compose(V(0, .9 * hs, .1 * hs), DHB_Q0, V(1.1 * B.F.hw * hs, .9 * hs, 1.1 * B.F.hd * hs)), yel); dhbOrg(b, new THREE.TorusGeometry(1.12 * hs, .08 * hs, 8, 30), new THREE.Matrix4().compose(V(0, .95 * hs, .12 * hs), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(B.F.hw, B.F.hd, 1)), yel); cap(b, H(0, .75, .95), H(0, .75, 1.25), .24 * hs, .24 * hs, C('#3a3d44', .2)); }, b => sph(b, H(0, .75, 1.27), .2 * hs, FL('#fff6c0'), [1, 1, .35]));
        { const lp = H(0, .75, 1.3); B.extra.lamp = new THREE.Mesh(new THREE.ConeGeometry(2.4, 10, 14, 1, true), DHW.M.glow.clone()); B.extra.lamp.material.color.set('#fff2c0'); B.extra.lamp.material.opacity = .25; B.extra.lamp.rotation.x = -Math.PI / 2 + .25; B.extra.lamp.position.set(lp[0], lp[1] - 1.2, lp[2] + 5); B.head.add(B.extra.lamp); }
        break; }
      case 'tide': { const gold = C('#d8b040', .2), weed = C('#3a7a4a', .6), barn = C('#c8c0a8', .6);
        P(B.torso, 0, 0, 0, b => { band(b, .1, .16, .07, C('#2a1e14')); for (let i = 0; i < 5; i++) stud(b, .12, .25 + i * .13, .1, gold); strap(b, [[-.15, .95], [-.35, .7], [-.2, .5]], .3, .06, C('#1c3040', .4)); strap(b, [[.15, .95], [.35, .7], [.2, .5]], .3, .06, C('#1c3040', .4));
          for (let i = 0; i < 16; i++) stud(b, (dhH3(i, 9, 2) - .5) * 6, .2 + dhH3(i, 3, 3) * .7, .14 + dhH3(i, 1, 7) * .12, barn, .8);
          for (let i = 0; i < 7; i++) { const st = Tz.sn(-1.2 + i * .4, .14); cap(b, st.p.toArray(), [st.p.x * 1.05, st.p.y - 1.4 - (i % 3) * .4, st.p.z * 1.05], .08, .04, weed, { seg: 6, n: 4 }); } });
        P(B.head, 0, 0, 0, b => { const c = H(0, .55, 0); dhbOrg(b, new THREE.CylinderGeometry(1.75 * hs, 1.75 * hs, .1, 30), new THREE.Matrix4().compose(V(...c), DHB_Q0, V(1, 1, .75)), C('#1c2a3a', .3)); dhbOrg(b, new THREE.LatheGeometry([V2(1.02 * hs, 0), V2(1 * hs, .5 * hs), V2(.85 * hs, .75 * hs), V2(.001, .8 * hs)], 26), new THREE.Matrix4().setPosition(c[0], c[1], c[2]), C('#1c2a3a', .3)); sph(b, [c[0], c[1] + .3 * hs, c[2] + 1.0 * hs], .18 * hs, gold, [1, 1, .4]); });
        P(B.armL, 0, 0, 0, b => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cap(b, [Math.cos(a) * ar * .8, -ua * .38, Math.sin(a) * ar * .8], [Math.cos(a) * ar * 1, -ua * .38 - 1.1, Math.sin(a) * ar * 1], .07, .03, weed, { seg: 6, n: 4 }); } sph(b, [ar * .5, -ua * .25, ar * .7], .18, barn); });
        B.fx.push(['dripA', B.armL, 0, -ua * .45, 0]);
        B.armR.scale.setScalar(1.3);
        P(B.handR, 0, -h * .95, h * .4, b => { const m = C('#4a4e56', .3); cap(b, [0, 1.3, 0], [0, -3, 0], .17, .17, m, { seg: 10 }); dhbOrg(b, new THREE.TorusGeometry(1, .16, 10, 24, Math.PI), new THREE.Matrix4().compose(V(0, -2.7, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI)), V(1, 1, 1)), m); cap(b, [0, .9, -.7], [0, .9, .7], .14, .14, m); dhbOrg(b, new THREE.TorusGeometry(.32, .08, 8, 18), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, 1.55, 0), m); for (const s of [-1, 1]) cap(b, [0, -2.7, s * 1], [0, -2.2, s * 1.35], .17, .02, m, { seg: 8 }); });
        B.fx.push(['drip']); break; }
      case 'cinder': { const lava = FL('#ff7a1a'), lava2 = FL('#ffb02a');
        P(B.torso, 0, 0, 0, b => band(b, .05, .12, .05, C('#2a1e18', .3)), b => { strap(b, [[-.4, .85], [-.15, .66], [-.4, .5], [-.1, .3]], .1, .05, lava); strap(b, [[.5, .8], [.2, .6], [.45, .42], [.15, .25]], .1, .05, lava2); strap(b, [[0, .62], [0, .45]], .14, .05, lava2); });
        for (const A of [B.armL, B.armR]) P(A, 0, 0, 0, null, b => dhbCap(b, [0, -ua * .15, ar * .95], [ar * .25, -ua * .8, ar * .75], .05, .04, lava, { seg: 6 }));
        P(B.head, 0, 0, 0, b => { for (const s of [-1, 1]) cap(b, H(s * .55, .62, .1), H(s * .75, 1.1, -.2), .16 * hs, .02, C('#1c1612', .2), { seg: 10 }); }, b => dhbSph(b, H(0, -.4, .45), .3 * hs, FL('#ff6a1a')));
        const wing = sd => b => { const R0 = [0, 0, 0], W = [sd * 2.8, 1.6, -.5], T1 = [sd * 5.6, 1.1, -.9], T2 = [sd * 5, -1.5, -.8], T3 = [sd * 3, -2.6, -.6], Lw = [sd * .4, -2.4, -.2], bn = C('#2a2420', .3), mem = new THREE.Color('#4a1a14');
          for (const [a, c] of [[R0, W], [W, T1], [W, T2], [W, T3]]) cap(b, a, c, .18, .07, bn, { seg: 10, n: 5 }); cap(b, T1, [T1[0] + sd * .2, T1[1] + .7, T1[2]], .1, .01, C('#e8dcc0', .2), { seg: 6 });
          const mix = (a, c, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k], S1 = mix(mix(T1, T2, .5), W, .25), S2 = mix(mix(T2, T3, .5), W, .25), S3 = mix(mix(T3, Lw, .5), W, .2);
          const z0 = [0, 0], tri = (a, c, d) => { if (sd > 0) b.tri(a, c, d, mem, z0, z0, z0); else b.tri(a, d, c, mem, z0, z0, z0); }; tri(W, T1, S1); tri(W, S1, T2); tri(W, T2, S2); tri(W, S2, T3); tri(W, T3, S3); tri(W, S3, Lw); tri(W, Lw, R0); };
        const vein = sd => b => { for (const [a, c] of [[[sd * 2.8, 1.6, -.45], [sd * 4.4, -.2, -.65]], [[sd * 2.6, 1.2, -.45], [sd * 2.6, -1.4, -.4]]]) dhbCap(b, a, c, .05, .03, FL('#ff7a1a'), { seg: 6 }); };
        B.wL = P(B.torso, -.9, .8 * T, -rz9 * .7, wing(-1), vein(-1), true); B.wR = P(B.torso, .9, .8 * T, -rz9 * .7, wing(1), vein(1), true); B.float = 2;
        B.fx.push(['fire', B.head, 0, 1.6 * hs, .1], ['ember']); break; }
      case 'wander': { const straw = C('#c8a860', .5), fur1 = C('#8a7a5a', .7), fur2 = C('#6a5a3a', .7);
        P(B.head, 0, 0, 0, b => { const c = H(0, .5, 0); dhbOrg(b, new THREE.LatheGeometry([V2(.001, -.02), V2(2.3 * hs, -.06), V2(2.4 * hs, .02), V2(1.05 * hs, .12), V2(.6 * hs, .8 * hs), V2(.001, 1.05 * hs)], 30), new THREE.Matrix4().setPosition(c[0], c[1], c[2]), straw); dhbOrg(b, new THREE.CylinderGeometry(1.06 * hs, 1.08 * hs, .22, 26), new THREE.Matrix4().setPosition(c[0], c[1] + .2, c[2]), C('#8a3a2a', .3)); });
        P(B.torso, 0, 0, 0, b => { for (let i = 0; i < 26; i++) { const ph = i / 26 * TAU + dhH3(i, 1, 1) * .2, f0 = .8 + dhH3(i, 2, 2) * .12, st = Tz.sn(ph, f0), e = Tz.sn(ph, .05 - dhH3(i, 3, 3) * .2); cap(b, st.p.toArray(), [e.p.x * 1.18, e.p.y, e.p.z * 1.18], .3, .1, i & 1 ? fur1 : fur2, { seg: 8, n: 5, sz: .45 }); } for (let i = 0; i < 5; i++) spike(b, Math.PI, .4 + i * .12, .3, 1.1, C('#4a3a2a', .3), .6); });
        let par = P(B.torso, 0, .08 * T, -Tz.R(.08) * Bd.sz * .85, null); const segL = 1.25;
        for (let i = 0; i < 6; i++) { const r0 = .62 - i * .09, r1 = r0 - .09, g = P(par, 0, i ? -segL : 0, 0, b => { cap(b, [0, .05, 0], [0, -segL, 0], r0, r1, skin, { seg: 14, n: 6 }); cap(b, [0, -segL * .4, -r0 * .8], [0, -segL * .3, -r0 * 1.7], r0 * .3, .02, C('#4a3a2a', .3), { seg: 8 }); }); B.tails.push(g); par = g; }
        B.lantern = P(par, 0, -segL - .1, 0, b => { cap(b, [0, 0, 0], [0, -.9, 0], .03, .03, C('#2a2a2e', .1), { seg: 6 }); cap(b, [0, -.9, 0], [0, -1.8, 0], .4, .34, C('#3a3d44', .3), { seg: 10 }); }, b => sph(b, [0, -1.35, 0], .3, FL('#ffc860')));
        break; }
      case 'bog': { const wart = C('#3a5a22', .6), pad = C('#3a8a3a', .5), reed = C('#7a8a3a', .4);
        P(B.torso, 0, 0, 0, b => { for (let i = 0; i < 30; i++) stud(b, (dhH3(i, 5, 5) - .5) * 6.2, .1 + dhH3(i, 6, 6) * .8, .1 + dhH3(i, 7, 7) * .12, wart, .6);
          for (let i = 0; i < 5; i++) { const m = onS(Math.PI + (i - 2) * .45, .55 + (i % 2) * .18, .05); dhbOrg(b, new THREE.CylinderGeometry(.6, .6, .06, 20, 1, false, .3, TAU - .6), m.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), pad); }
          for (let i = 0; i < 8; i++) { const st = Tz.sn(Math.PI + (i - 3.5) * .16, .86); const top = [st.p.x * 1.1, st.p.y + 2.2 + (i % 3) * .6, st.p.z - .5]; cap(b, st.p.toArray(), top, .05, .04, reed, { seg: 6, n: 4 }); if (i % 2) cap(b, top, [top[0], top[1] + .6, top[2]], .13, .12, C('#5a3a22', .3), { seg: 8 }); } });
        P(B.head, 0, 0, 0, b => sph(b, H(0, -.62, .4), .55 * hs, C('#c8d890', .3), [1.1, .7, .9]));
        B.fx.push(['bubble']); break; }
      case 'jugg': { const pl = C('#8a9099', .3), pl2 = C('#7a8088', .3), bolt = C('#c8ccd2', .2);
        B.extra.plates = [];
        B.extra.plates.push(P(B.torso, 0, 0, 0, b => { shell(b, .3, .8, -.95, .95, .18, pl); band(b, .52, .56, .2, C('#e8b830', .2)); for (const [ph, f] of [[-.7, .74], [.7, .74], [-.7, .36], [.7, .36]]) stud(b, ph, f, .12, bolt); }));
        B.extra.plates.push(P(B.torso, 0, 0, 0, b => { for (const s of [-1, 1]) { const m = new THREE.Matrix4().compose(V(s * shX, shY + .2, shZ), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -s * .35)), V(1, .7, 1)); dhbOrg(b, new THREE.SphereGeometry(ar * 1.9, 20, 12, 0, TAU, 0, 1.3), m, pl2); } }));
        B.extra.plates.push(P(B.head, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(1, 26, 16, 0, TAU, 0, 1.7), new THREE.Matrix4().compose(V(0, .76 * hs, .1 * hs), DHB_Q0, V(1.1 * B.F.hw * hs, 1.05 * B.F.hh * hs, 1.12 * B.F.hd * hs)), (v, n) => (Math.abs(v.y - .15) < .07 && v.z > .4 ? C('#14161a', .1) : pl)(v, n)); }));
        P(B.torso, 0, 0, 0, b => { band(b, .08, .15, .08, C('#3a3d44', .3)); for (let i = 0; i < 10; i++) { const st = Tz.sn(i / 10 * TAU, .115); dhbOrg(b, new THREE.TorusGeometry(.14, .05, 6, 12), onS(i / 10 * TAU, .115, .12), C('#9aa0a8', .2)); } });
        P(B.handL, 0, -h * .9, h * 1.1, b => { dhbOrg(b, roundedBox(2.7, 2.3, .22, .1, 2), DHB_I, C('#a83a2a', .4)); dhbOrg(b, roundedBox(2, .9, .06, .04, 1), new THREE.Matrix4().setPosition(0, .55, .12), C('#24303c', .2)); dhbOrg(b, roundedBox(.45, .12, .1, .04, 1), new THREE.Matrix4().setPosition(.75, -.1, .14), bolt); });
        break; }
      case 'mon': { const gold = C('#e8b830', .3), gold2 = C('#ffd04a', .2), purp = C('#5a2a8a', .4);
        P(B.torso, 0, 0, 0, b => { shell(b, .42, .88, -1, 1, .14, gold); band(b, .38, .44, .16, gold2); for (let i = 0; i < 3; i++) shell(b, .18 + i * .07, .23 + i * .07, -.7, .7, .1, gold); band(b, .08, .15, .08, purp); }, b => { const m = onS(0, .66, .3); dhbOrg(b, new THREE.SphereGeometry(.34, 16, 12), m, FL('#ff4ad8')); });
        for (const A of [B.armL, B.armR]) P(A, 0, 0, 0, b => { dhbOrg(b, new THREE.SphereGeometry(ar * 1.75, 20, 12, 0, TAU, 0, 1.3), new THREE.Matrix4().compose(V(0, .15, 0), DHB_Q0, V(1, .7, 1)), gold); for (let i = 0; i < 3; i++) cap(b, [(i - 1) * .4, ar * .9, -.1], [(i - 1) * .55, ar * .9 + .9, -.2], .15, .02, gold2, { seg: 8 }); ring(b, -ua * .95, ar * .85, .12, gold); });
        for (const F2 of [B.foreL, B.foreR]) P(F2, 0, 0, 0, b => { cap(b, [0, -fa * .35, 0], [0, -fa * .95, 0], ar * .82, ar * .7, gold); });
        B.extra.cape = P(B.torso, 0, shY + .1, -rz9 * .78, b => dhbCapeGeo(b, Tz.R(.88) * Bd.sx * 2.4, B.hipY + T * .75, rz9 * .8, (v, n) => (v.y < -(B.hipY + T * .75) + .35 ? gold : purp)(v, n)), null, true);
        P(B.head, 0, 0, 0, b => { const c = H(0, .5, 0), r = .84 * B.F.hw * hs; dhbOrg(b, new THREE.LatheGeometry([V2(r * .95, -.18), V2(r * 1.05, -.14), V2(r * 1.05, .2), V2(r * .95, .24)], 28), new THREE.Matrix4().compose(V(...c), DHB_Q0, V(1, 1, B.F.hd / B.F.hw)), gold); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = [Math.sin(a) * r * .95, c[1] + .15, c[2] + Math.cos(a) * r * .95]; cap(b, p, [p[0] * 1.1, p[1] + .7 + (i % 2) * .45, p[2] * 1.1], .15, .02, gold2, { seg: 8 }); } }, b => sph(b, [0, H(0, .5, 0)[1] + .05, H(0, 0, 1)[2] + .1], .17, FL('#ff4ad8')));
        B.extra.ring = new THREE.Group(); root.add(B.extra.ring); B.extra.ring.position.y = 99;
        for (let i = 0; i < 6; i++) P(B.extra.ring, Math.cos(i / 6 * TAU) * 4.4, 0, Math.sin(i / 6 * TAU) * 4.4, null, b => { dhbCap(b, [0, .7, 0], [0, 0, 0], .02, .32, FL('#ffd04a'), { seg: 6, n: 2 }); dhbCap(b, [0, 0, 0], [0, -.8, 0], .32, .02, FL('#ffe8a0'), { seg: 6, n: 2 }); });
        P(B.handR, 0, -h * .95, h * .5, b => { cap(b, [0, 3, 0], [0, -2.4, 0], .14, .14, gold, { seg: 10 }); sph(b, [0, 3.2, 0], .42, gold); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; cap(b, [Math.cos(a) * .3, 3.4, Math.sin(a) * .3], [Math.cos(a) * .5, 4.1, Math.sin(a) * .5], .08, .02, gold2, { seg: 6 }); } }, b => sph(b, [0, 3.75, 0], .34, FL('#ff4ad8')));
        B.fx.push(['shard']); break; }
    }
    // ---- the joints, sprung (each follows its target with a little overshoot: legs firm, arms and tails loose) ----
    const J = (n, g, ax, k, d, r) => dhbJ(B, n, g, ax, k, d, r), lo = Bd.loose || 1, aK = bp === 'quad' || sl ? 170 : 55 * lo, aD = bp === 'quad' || sl ? 20 : 7.5 * Math.sqrt(lo);
    J('pelZ', B.pelvis, 'z', 150, 20); J('pelY', B.pelvis, 'y', 150, 20); J('torX', B.torso, 'x', 95, 15, B.lean); J('torY', B.torso, 'y', 95, 15); J('torZ', B.torso, 'z', 95, 15);
    J('nekX', B.neck, 'x', 80, 12); J('hedX', B.head, 'x', 90, 12); J('hedY', B.head, 'y', 70, 11); J('jaw', B.jaw, 'x', 220, 22);
    for (const L of ['L', 'R']) { J('a' + L + 'x', B['arm' + L], 'x', aK, aD); J('a' + L + 'z', B['arm' + L], 'z', aK, aD, L === 'L' ? -.15 : .15); J('f' + L + 'x', B['fore' + L], 'x', aK * 1.2, aD * 1.1); J('f' + L + 'z', B['fore' + L], 'z', aK * 1.2, aD * 1.1); J('h' + L + 'x', B['hand' + L], 'x', 90, 11);
      J('l' + L + 'x', B['leg' + L], 'x', 240, 26); J('l' + L + 'z', B['leg' + L], 'z', 240, 26); J('k' + L, B['shin' + L], 'x', 260, 26); J('t' + L, B['foot' + L], 'x', 200, 22); }
    B.tails.forEach((g, i) => { J('tl' + i + 'x', g, 'x', 38, 5, i ? .12 : .95); J('tl' + i + 'z', g, 'z', 38, 5); });
    if (B.extra.cape) J('cape', B.extra.cape, 'x', 26, 3.6, .15);
    if (B.wL) { J('wL', B.wL, 'z', 150, 12, -.6); J('wR', B.wR, 'z', 150, 12, .6); }
    if (B.extra.ring) B.extra.ring.position.y = B.h + .5;
    // a soft shadow under it
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0x000000, { map: X.shadowTex, transparent: true, depthWrite: false, opacity: .5 })); sh.scale.set(Bd.sho * 4, 1, Bd.sho * 3.4); sh.position.y = .05; B.g.add(sh); B.sh = sh;
    B.g.traverse(o => { o.frustumCulled = false; });
    return B;
  }
  function dhwBossFree(B) { if (!B) return; if (B.g.parent) B.g.parent.remove(B.g); for (const g of B.geos) g.dispose(); for (const m of [B.mat, B.matD, B.gmat, B.ol, B.eyeM]) if (m) m.dispose(); }

  /* ---------- how they move: a gait for each body plan, poses for roaring, grabbing, throwing and slamming, all sprung ---------- */
  function dhbPose(B, z, dt) {
    const Bd = B.Bd, t = DHW.t || 0, J = B.J, o = {}, set = (n, v) => { o[n] = v; };
    const atk = z.bst === 'strike' ? Math.max(.001, z.atkT) : 0, hop = z.hopT > 0 ? z.hopT : 0, wu = atk > (z.hp < z.max * .5 ? .38 : .45);
    const roar = z.roarT > 0 && !atk, cling = !!z.cling, wind = z.windT > 0, slam = z.slamT > 0, dash = z.dash > 0, still = (z.stunT > 0 && !roar) || z.under;
    const A = z.die ? 0 : still ? 0 : atk ? .12 : cling ? .25 : (z.mv == null ? 1 : cl(.3 + z.mv * .75, .3, 1.25)), p = z.wph || 0, s = Math.sin(p), c = Math.cos(p), fat = Math.min(1, Bd.gut / 1.2), st = B.stride, cur = n => J[n] ? J[n].g.rotation[J[n].ax] : 0;
    const breathe = Math.sin(t * 1.7) * .035;
    let lean = B.lean + (dash ? .3 : 0), bob = 0;
    // arms swinging loosely against the legs, a waddle for the heavy ones
    const walkArms = () => { set('aLx', A * .5 * s * st); set('aRx', -A * .5 * s * st); set('aLz', -(.14 + fat * .3)); set('aRz', .14 + fat * .3); set('fLx', -(.3 + A * .4 * dhP(s, 1))); set('fRx', -(.3 + A * .4 * dhP(-s, 1))); set('fLz', 0); set('fRz', 0); set('hLx', -.15); set('hRx', -.15); };
    const walkLegs = (k) => { k = k == null ? 1 : k; set('lLx', -A * .5 * s * st * k); set('lRx', A * .5 * s * st * k); set('kL', .1 + A * 1.05 * dhP(c, 1.5) * k); set('kR', .1 + A * 1.05 * dhP(-c, 1.5) * k); set('lLz', -.03 - fat * .08); set('lRz', .03 + fat * .08);
      set('tL', -(cur('lLx') + cur('kL')) * .9); set('tR', -(cur('lRx') + cur('kR')) * .9); bob = -A * .14 * Math.cos(2 * p) * k * (1 + fat * .4); };
    const arms = () => {
      if (atk) { if (wu) { set('aLx', -2.75); set('aRx', -2.75); set('fLx', -1.1); set('fRx', -1.1); set('aLz', -.35); set('aRz', .35); } else { set('aLx', -.35); set('aRx', -.35); set('fLx', -.08); set('fRx', -.08); set('aLz', -.12); set('aRz', .12); } set('fLz', 0); set('fRz', 0); set('hLx', wu ? -.4 : .5); set('hRx', wu ? -.4 : .5); }
      else if (hop) { set('aLx', -.9); set('aRx', -.9); set('aLz', -1.15); set('aRz', 1.15); set('fLx', -.6); set('fRx', -.6); set('fLz', 0); set('fRz', 0); }
      else if (roar) { set('aLx', -.45); set('aLz', -1.6); set('fLx', -.1); set('fLz', -1.25); set('aRx', -.45); set('aRz', 1.6); set('fRx', -.1); set('fRz', 1.25); set('hLx', 0); set('hRx', 0); }
      else if (cling) { const q = Math.sin(t * 7); set('aLx', -1.5 - .6 * q); set('aRx', -1.5 + .6 * q); set('fLx', -.4 - .6 * dhP(q, 1)); set('fRx', -.4 - .6 * dhP(-q, 1)); set('aLz', -.2); set('aRz', .2); set('fLz', 0); set('fRz', 0); }
      else if (wind) { set('aRx', -2.9); set('aRz', .35); set('fRx', -1.5); set('fRz', 0); }
      else if (slam) { const q = z.slamT > .25 ? 1 : z.slamT / .25; set('aLx', -3 * q - .2); set('aRx', -3 * q - .2); set('fLx', -.25 * q); set('fRx', -.25 * q); set('aLz', -.2); set('aRz', .2); set('fLz', 0); set('fRz', 0); }
    };
    const torsoMood = () => { if (atk) { set('torX', lean + (wu ? -.32 : .55)); set('hedX', wu ? -.35 : .25); set('nekX', wu ? -.15 : .1); set('jaw', wu ? .35 : .8); } else if (hop) { set('torX', lean - .2); set('jaw', .45); set('kL', 1.3); set('kR', 1.3); set('lLx', -.9); set('lRx', -.9); set('tL', .5); set('tR', .5); } else if (roar) { set('torX', lean - .18); set('hedX', -.5); set('nekX', -.1); set('jaw', .75 + .06 * Math.sin(t * 28)); } else if (cling) { set('torX', lean + .3); set('jaw', .35 + .25 * Math.abs(Math.sin(t * 7))); set('hedX', -.2); } else if (wind) { set('torY', .45); set('torX', lean - .1); set('jaw', .3); } else if (slam) { const q = z.slamT > .25 ? 1 : z.slamT / .25; set('torX', lean - .3 * q + .5 * (1 - q)); set('jaw', .5); } };
    if (B.bp === 'quad') {
      const up = roar || cling || wind || slam || atk || hop, lq = atk ? (wu ? -.15 : .35) : up ? .25 : B.lean;
      set('torX', lq + breathe * .3); walkLegs(up ? .3 : 1);
      if (!up) { set('lLx', -A * .5 * s); set('lRx', A * .5 * s); set('aLx', -lq + A * .5 * s); set('aRx', -lq - A * .5 * s); set('aLz', -.12); set('aRz', .12); set('fLx', .05 + A * .7 * dhP(-c, 1.5)); set('fRx', .05 + A * .7 * dhP(c, 1.5)); set('fLz', 0); set('fRz', 0);
        set('hLx', -(cur('torX') + cur('aLx') + cur('fLx')) * .9); set('hRx', -(cur('torX') + cur('aRx') + cur('fRx')) * .9); }
      set('nekX', -lq * .5); set('hedX', -lq * .45 + .05 * Math.sin(2 * p)); set('hedY', .3 * Math.sin(t * .6)); set('jaw', .12 + .06 * Math.sin(t * 1.9));
      set('pelZ', A * .06 * s); set('pelY', A * .1 * s); set('torY', -A * .12 * s); set('torZ', -A * .05 * s); arms(); if (up) { lean = lq; torsoMood(); } }
    else if (B.bp === 'strider') {
      const ls = B.lean + (roar ? -.25 : 0) + (dash ? .2 : 0), q = Math.sin(t * 8), sg = cling ? q : s;
      set('torX', ls + breathe * .3); set('aLx', -ls - A * .6 * sg); set('aRx', -ls + A * .6 * sg); set('aLz', -.06); set('aRz', .06); set('fLx', .15 + A * 1 * dhP(cling ? -q : c, 1.5)); set('fRx', .15 + A * 1 * dhP(cling ? q : -c, 1.5)); set('fLz', 0); set('fRz', 0);
      set('hLx', -(cur('torX') + cur('aLx') + cur('fLx')) * .92); set('hRx', -(cur('torX') + cur('aRx') + cur('fRx')) * .92); bob = -A * .3 * Math.cos(2 * p);
      set('pelZ', A * .07 * s); set('torY', A * .1 * s); set('nekX', -ls * .5); set('hedX', -ls * .5 - (roar ? .4 : 0) + .06 * Math.sin(2 * p)); set('hedY', .35 * Math.sin(t * .5)); set('jaw', roar ? .75 + .06 * Math.sin(t * 28) : .12 + .06 * Math.sin(t * 1.9));
      B.tails.forEach((g, i) => { set('tl' + i + 'x', (i ? .12 : .95) + (roar ? (i ? -.25 : -.5) : .05 * Math.sin(t * 2 - i * .8))); set('tl' + i + 'z', .28 * Math.sin(p * .5 - i * .6) * (A + .3)); }); }
    else {
      const fly = B.bp === 'fly' || B.bp === 'wing';
      if (fly) { set('lLx', .3 + .15 * Math.sin(t * 2)); set('lRx', .15 + .15 * Math.sin(t * 2 + 1.3)); set('kL', .6 + .2 * Math.sin(t * 2 + .5)); set('kR', .5 + .2 * Math.sin(t * 2 + 1.8)); set('tL', .4); set('tR', .4);
        set('aLx', (B.id === 'hollow' ? -.55 : .1) + .18 * Math.sin(t * 1.3)); set('aRx', (B.id === 'hollow' ? -.55 : .1) + .18 * Math.sin(t * 1.3 + 1)); set('aLz', -.35 - .1 * Math.sin(t * 1.1)); set('aRz', .35 + .1 * Math.sin(t * 1.1 + .7)); set('fLx', -.5 - .15 * Math.sin(t * 1.5)); set('fRx', -.5 - .15 * Math.sin(t * 1.5 + 1)); set('fLz', 0); set('fRz', 0); set('hLx', -.2); set('hRx', -.2);
        set('torZ', .06 * Math.sin(t * 1.2)); set('torX', .08 + Bd.hunch * .3 + breathe); }
      else { walkLegs(); walkArms(); set('pelZ', A * (.05 + fat * .09) * s); set('pelY', A * .12 * s); set('torY', -A * .16 * s); set('torZ', -A * (.04 + fat * .05) * s); set('torX', lean + .04 + breathe); }
      set('nekX', -lean * .4 + .05); set('hedX', -lean * .5 + .05 * Math.sin(2 * p)); set('hedY', .3 * Math.sin(t * .6) * (1 - A * .5)); set('jaw', .1 + .06 * Math.sin(t * 1.9));
      arms(); torsoMood();
      if (B.wL) { const f = Math.sin(t * (dash ? 14 : 7)); set('wL', -.5 - .6 * f); set('wR', .5 + .6 * f); } }
    if (z.lat && !z.die) o.torZ = (o.torZ || 0) - cl(z.lat, -1.5, 1.5) * .14;
    if (B.extra.cape) set('cape', .12 + .3 * Math.abs(s) * A + (dash ? .6 : 0) + (roar ? .25 : 0));
    // gone slack as it falls
    if (z.die) { for (const L of ['L', 'R']) { const sd = L === 'L' ? -1 : 1; set('a' + L + 'x', .3); set('a' + L + 'z', sd * .7); set('f' + L + 'x', -.2); set('k' + L, .5); } set('jaw', .6); set('hedX', .3); }
    for (const n in o) if (J[n]) J[n].t = o[n];
    B.pelvis.position.y = B.hipY + bob + (B.bp === 'quad' ? 0 : 0);
  }
  function dhbDrive(B, dt) { const n = dt > .025 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) for (const j of B.Js) { const c = j.g.rotation[j.ax]; j.v += (j.k * .85 * (j.t - c) - j.d * .72 * j.v) * h; j.g.rotation[j.ax] = c + j.v * h; } }
  function dhbSnap(B) { for (const j of B.Js) { j.g.rotation[j.ax] = j.t; j.v = 0; } }

  /* ---------- drawing a boss every frame (from the zombie pass) ---------- */
  function dhwBossDraw(z, dt) {
    const bd = z.boss; let B = DHW.boss; if (!B || B.id !== bd.id) { dhwBossFree(B); B = DHW.boss = dhwBossModel(bd); DHW.sc.add(B.g); B.fresh = 1; }
    B.g.visible = true; B.used = true; const t = DHW.t, sc = z.bsc || 1; z.wph = (z.wph || 0) + dt * (z.stunT > 0 || z.cling || z.bst === 'strike' ? 0 : (z.dash > 0 ? 2.1 : 1) * B.cad * (z.mv == null ? 1 : cl(.25 + z.mv * .8, .25, 1.6)));
    let y = 0, tilt = 0; const E = z.emerge != null ? Math.min(1, z.emerge) : 1;
    if (z.die) { const k2 = Math.min(1, z.die / 1.6); tilt = k2 * k2 * 1.35; y = -k2 * 2.5; }
    if (z.under) y = -B.h * sc * .9; else if (E < 1) y = -B.h * sc * (1 - E * E * (3 - 2 * E)) * .95;
    if (z.hopT > 0) { const k3 = 1 - z.hopT / .62; y += Math.sin(Math.min(1, k3) * Math.PI) * 2.6; tilt -= Math.sin(Math.min(1, k3) * Math.PI) * .25; }
    if (z.bst === 'strike' && z.atkT < .45) tilt += Math.sin(Math.max(0, z.atkT) / .45 * Math.PI) * .18;
    if (B.float) y += (B.float === 2 ? 3.2 : 1) + Math.sin(t * (B.float === 2 ? 3 : 2)) * (B.float === 2 ? .7 : .35);
    B.g.position.set(z.x, y, z.z); B.g.rotation.set(0, Math.PI / 2 - z.a, 0); B.root.rotation.x = -tilt; B.g.scale.setScalar(sc);
    dhbPose(B, z, dt); if (B.fresh) { dhbSnap(B); B.fresh = 0; } else dhbDrive(B, Math.min(dt, .05));
    // a hard hit snaps the body back and the head after it, then the springs settle it
    if (z.flinchI) { const f = z.flinchI; z.flinchI = 0; if (B.J.torX) B.J.torX.v -= f * 2.2; if (B.J.hedX) B.J.hedX.v -= f * 3; if (B.J.torZ) B.J.torZ.v += (Math.random() - .5) * f * 3; if (B.J.jaw) B.J.jaw.v += f * 4; }
    for (const [g, ax, v] of B.spin) g.rotation[ax] += v * dt;
    if (B.extra.ring) { B.extra.ring.rotation.y += dt * .8; B.extra.ring.position.y = B.h + .5 + Math.sin(t * 1.5) * .3; }
    if (B.extra.ball) B.extra.ball.rotation.x = Math.sin(t * 2.4) * .5;
    if (B.lantern && B.tails.length) { let a = B.torso.rotation.x; for (const g of B.tails) a += g.rotation.x; B.lantern.rotation.x = -a; }
    if (B.extra.plates) B.extra.plates.forEach((p, i) => { p.visible = i < (z.plates || 0); });
    if (B.extra.lamp) B.extra.lamp.material.opacity = .14 + .2 * Math.min(1, (DHX.nightK || 0) + (DHW.env && DHW.env.tunnel ? 1 : 0));
    // hit flash, vanishing
    const fl = Math.min(1, (z.fl || 0) * 8); B.mat.emissive.setRGB(fl, fl * .9, fl * .7); B.matD.emissive.setRGB(fl, fl * .9, fl * .7);
    if (bd.id === 'hollow') { const o = z.hideT > 0 ? .06 : .92; B.mat.opacity += (o - B.mat.opacity) * Math.min(1, dt * 6); B.matD.opacity = B.ol.opacity = B.mat.opacity; B.gmat.opacity = Math.min(1, B.mat.opacity + .3); B.sh.visible = z.hideT <= 0; }
    // its glow on the road and its own effects
    if (!z.under) { const gk = B.Bd.sho * 3.6 * (1 + Math.sin(t * 5) * .1), o = dhFx('glow', z.x, .08, z.z, 0, 0, 0, 1, gk, gk, bd.c); if (o) o.once = 1; }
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

  /* ---------- how a boss fights: it never just hangs on. It stalks the convoy from a spot ahead or alongside (a new one
     every few seconds), lunges in, lands one heavy blow, springs back off and comes round again; angrier below half health */
  function dhBossSpot(z) {
    const F = DHW.fort, k = Math.random(), sd = Math.random() < .5 ? -1 : 1;
    if (k < .4) { z.spX = rr(-F.half, F.half); z.spZ = F.minZ - rr(10, 17); }
    else if (k < .65) { z.spX = sd * (F.half + rr(4, 8)); z.spZ = F.minZ - rr(6, 11); }
    else if (k < .92) { z.spX = sd * (F.half + rr(8, 13)); z.spZ = rr(F.minZ + 1, Math.max(F.minZ + 2, F.maxZ - 2)); }
    else { z.spX = rr(-F.half * .6, F.half * .6); z.spZ = F.maxZ + rr(9, 13); }
    z.spT = rr(1.6, 2.8);
  }
  function dhBossMove(z, dt) {
    const r = DH.run, F = DHW.fort, fx = r.F.x, rage = z.hp < z.max * .5;
    if (!z.bst) { z.bst = 'stalk'; z.stT = rr(2.4, 3.6); z.vx = z.vz = 0; dhBossSpot(z); }
    z.x += z.pushX * dt; z.z += z.pushZ * dt; z.pushX *= Math.pow(.02, dt); z.pushZ *= Math.pow(.02, dt);
    if (z.under > 0 || z.hideT > 0 || z.emerge < .6) { z.vx = z.vz = 0; z.mv = 0; return; }
    let spd = z.spd; if (z.slowT > 0) { z.slowT -= dt; spd *= 1 - z.slowK; }
    const stun = z.stunT > 0; if (stun) z.stunT -= dt;
    const [hx, hz] = dhHullPt(z.x, z.z), ex0 = hx - z.x, ez0 = hz - z.z, dd = Math.hypot(ex0, ez0) || 1;
    let tx = z.x, tz = z.z, mv = 0;
    if (z.bst === 'stalk') {
      if ((z.spT -= dt) <= 0) dhBossSpot(z);
      tx = fx + z.spX; tz = z.spZ; const far = Math.hypot(tx - z.x, tz - z.z); mv = far > 18 ? 2.6 : far > 6 ? 1.7 : .9;
      if ((z.stT -= dt) <= 0 && !stun && dd < 24) { z.bst = 'lunge'; z.lgT = 2.6; z.roarT = Math.max(z.roarT || 0, .35); }
    } else if (z.bst === 'lunge') {
      tx = hx; tz = hz; mv = (rage ? 3.4 : 2.9) * (z.dash > 0 ? 1.3 : 1);
      if (dd < z.r + .7) { z.bst = 'strike'; z.atkT = rage ? .8 : .95; z.hitDone = false; dhBossSfx('whoosh'); }
      else if ((z.lgT -= dt) <= 0) { z.bst = 'stalk'; z.stT = rr(1, 2); }
    } else if (z.bst === 'strike') {
      z.atkT -= dt; z.vx *= Math.pow(.001, dt); z.vz *= Math.pow(.001, dt);
      if (!z.hitDone && z.atkT < (rage ? .38 : .45)) {
        z.hitDone = true; const hu = r.st.hu, onSide = Math.abs(hx - fx) >= F.half - .6, onRear = hz >= F.maxZ - .6;
        dhHullHit(z.dps * (rage ? 3 : 3.4), z); DHW.shake = Math.max(DHW.shake, 1); dhBuzz(45); dhSfx('crash', .8); dhBossSfx('slam');
        dhSparks(hx, 1.6, hz, 14, '#ffd27a'); dhPuff(hx, .5, hz, 6, '#8a7a5a', 1.1); dhRing(hx, hz, 4, z.boss.c, .35);
        if (onSide && hu.sDps > 0) dhHurt(z, hu.sDps * 1.5, 'wire'); if (onRear && hu.rDps > 0) dhHurt(z, hu.rDps * 1.5, 'wire');
      }
      if (z.atkT <= 0) { z.bst = 'recoil'; z.hopT = .62; const ax = -ex0 / dd, az = -ez0 / dd; z.vx = ax * 17 + rr(-3, 3); z.vz = az * 17 - 4; }
    } else if (z.bst === 'recoil') {
      z.vx *= Math.pow(.12, dt); z.vz *= Math.pow(.12, dt);
      if ((z.hopT -= dt) <= 0) { z.hopT = 0; z.bst = 'stalk'; z.stT = rage ? rr(1.4, 2.4) : rr(2.4, 4); dhBossSpot(z); }
    }
    // steering: ease towards the wanted velocity (an animal's weight, not a robot's), slow to arrive at its spot
    if (z.bst === 'stalk' || z.bst === 'lunge') {
      const ex = tx - z.x, ez = tz - z.z, e = Math.hypot(ex, ez) || 1, want = stun ? 0 : Math.min(spd * mv, e * (z.bst === 'lunge' ? 9 : 1.4)), k = Math.min(1, dt * (z.bst === 'lunge' ? 4 : 2.2));
      z.vx += (ex / e * want - z.vx) * k; z.vz += (ez / e * want - z.vz) * k;
    }
    z.x += z.vx * dt; z.z += z.vz * dt; z.x = cl(z.x, -DH_RW + 1, DH_RW - 1);
    // never inside the hull: slide round it
    { const [px, pz] = dhHullPt(z.x, z.z), qx = z.x - px, qz = z.z - pz, q = Math.hypot(qx, qz), m = z.r * .85;
      if (q < m) { if (q > .01) { z.x = px + qx / q * m; z.z = pz + qz / q * m; } else z.z = F.minZ - m; } }
    // facing: towards where it is going while it travels, at the convoy while it waits or strikes; turned smoothly
    const sp2 = Math.hypot(z.vx, z.vz), faceTo = z.bst === 'stalk' && sp2 > spd * 1.2 ? Math.atan2(z.vz, z.vx) : Math.atan2(hz - z.z, hx - z.x);
    let da = faceTo - z.a; da = Math.atan2(Math.sin(da), Math.cos(da)); z.a += da * Math.min(1, dt * (z.bst === 'lunge' ? 7 : 4));
    z.mv = sp2 / Math.max(1, z.spd); z.lat = (Math.cos(z.a) * z.vz - Math.sin(z.a) * z.vx) / Math.max(1, z.spd);
    z.ph += z.spd * dt * .9 / Math.sqrt(z.sc);
  }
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
      case 'charge': if (z.bst === 'strike' || z.bst === 'recoil') { z.abT = 1.5; z.abI--; return; } z.dash = 1.6; z.roarT = .5; z.bst = 'lunge'; z.lgT = 3; dhBossSfx('roar', b); break;
      case 'hide': z.hideT = 2.6; dhBossSfx('vanish'); dhPuff(z.x, 2, z.z, 12, '#2a2238', 1.4); setTimeout(() => { if (DH.run !== r || z.die) return; z.cling = null; z.bst = 'stalk'; z.stT = rr(1.5, 2.5); z.vx = z.vz = 0; z.x = rr(-DH_RW + 4, DH_RW - 4); z.z = Math.min(z.z, F.minZ - 18); dhPuff(z.x, 2, z.z, 12, '#2a2238', 1.4); dhBossSfx('vanish'); }, 1300); break;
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
    if (z.dash > 0) { z.dash -= dt; if (!z.cling && !z.bst) { z.z += 14 * dt; if (Math.random() < dt * 20) dhPuff(z.x + rr(-1.5, 1.5), .3, z.z + 2, 1, '#8a7a5a', 1); } }
    if (z.under > 0) { z.under -= dt; z.stunT = .1; const F = DHW.fort; z.x += (r.F.x - z.x) * Math.min(1, dt * 1.5); z.z += (F.minZ - 6 - z.z) * Math.min(1, dt * 1.2);
      if (z.under <= 0) { z.under = 0; z.bst = 'recoil'; z.hopT = .5; z.vx = 0; z.vz = -10; z.emerge = .2; z.stunT = .6; z.roarT = .8; dhBossSfx('slam'); DHW.shake = 1.2; dhPuff(z.x, .3, z.z, 18, '#6a5a4a', 1.8); dhRing(z.x, z.z, 8, z.boss.c, .5); if (Math.abs(z.x - r.F.x) < F.half + 4) dhHullHit(24 * r.lv.dmgMul, null); } }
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
  function dhStatOf7(k) { const X = dhBx(); if (!X) return 0; switch (k) { case 'golds': return X.golds; case 'bossKinds': return Object.keys(X.k).length; case 'monarch': return X.k.mon ? 1 : 0; } return dhStatOf8(k); }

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
    let url = null; try { const B = dhwBossModel(DH_BBY[id]); B.sh.visible = false;
      // a portrait pose: the walkers mid-roar, the crawlers and the strider mid-stride, then settled at once (no springs)
      const flex = B.bp === 'bi' || B.bp === 'arm1'; dhbPose(B, { wph: .9, roarT: flex ? 1 : 0, stunT: 0 }, 0); if (flex) { B.J.jaw.t = .55; B.J.hedX.t = -.2; } dhbSnap(B);
      if (B.lantern && B.tails.length) { let a = B.torso.rotation.x; for (const g of B.tails) a += g.rotation.x; B.lantern.rotation.x = -a; }
      B.g.rotation.y = B.bp === 'quad' || B.bp === 'strider' ? -.75 : -.35; B.g.position.y = B.float === 2 ? 2 : 0;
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
