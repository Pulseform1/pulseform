  /* ---------- 79 kit effects, fifth part: MERIDIAN (49) ----------
     MEND PACK: a small white case with a mint light band, turning slowly over a soft ring on the floor (her side sees the
     ring from further off). REPAIR BEAM: a bright mint beam from her chest to the one she repairs, with a glow where it
     lands. LINK: a thin pulsing tether of the same colour. FAILSAFE: a slow ring of light round her feet while it is armed.
     SECOND WIND / REBOOT: a column of light rising where someone comes back up.
     VITALS (only on the screen of whoever plays her): a ring round each teammate's feet, in 24 segments, that empties as
     they lose health: mint when healthy, amber when hurt, red when low.
     Everything is made once (buildKitFx5, from buildKitFx3) and pooled; nothing is made in a frame. */
  function buildKitFx5() {
    const col = OPS.meridian.col, add = o => { X.scene.add(o); o.visible = false; return o; };
    const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }, o || {}));
    const flat = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; return m; };
    const K5 = X.kf5 = { up: new THREE.Vector3(0, 1, 0), v: new THREE.Vector3(), rise: [] };
    // packs: the case (lit, so it reads as an object), its light band, and the ring on the floor
    K5.packs = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(.34, .2, .24), new THREE.MeshLambertMaterial({ color: LC('#e8eef0') })), band = new THREE.Mesh(new THREE.BoxGeometry(.35, .045, .245), basic(col, { opacity: .95, blending: THREE.NormalBlending })),
      lid = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, .03), new THREE.MeshLambertMaterial({ color: LC('#2a3138') })), ring = flat(new THREE.RingGeometry(.9, 1, 40), basic(col, { opacity: .6 }));
      box.position.y = .2; band.position.y = .2; lid.position.y = .315; ring.position.y = .03; ring.scale.setScalar(1.3); const tumble = new THREE.Group(); tumble.add(box, band, lid); g.add(tumble, ring); g.userData = { tumble, ring, band }; K5.packs.push(add(g)); }
    // beams (repair) and tethers (link): a cylinder stretched from one to the other
    const tube = (r, op) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8, 1, true), basic(col, { opacity: op })); m.geometry.translate(0, .5, 0); return m; };
    K5.beams = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(), core = tube(.035, .95), haze = tube(.09, .3), tip = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.kf2.glowT, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      tip.scale.setScalar(.9); g.add(core, haze); g.userData = { core, haze, tip }; X.scene.add(tip); tip.visible = false; K5.beams.push(add(g)); }
    K5.links = []; for (let i = 0; i < 6; i++) K5.links.push(add(tube(.014, .7)));
    // the Failsafe: a ring at the feet
    K5.safes = []; for (let i = 0; i < 4; i++) K5.safes.push(add(flat(new THREE.RingGeometry(.55, .62, 6), basic(col, { opacity: .8 }))));
    // a column of light where someone comes back up
    K5.cols = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.55, .7, 4, 18, 1, true), basic(col, { opacity: .6 })); m.geometry.translate(0, 2, 0); K5.cols.push(add(m)); }
    // vitals: a faint full ring and 24 segments over it, per teammate
    const SEG = 24; K5.vit = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), bg = flat(new THREE.RingGeometry(.55, .79, 48), basic('#0a0d12', { opacity: .45, blending: THREE.NormalBlending })), segs = [];   // (a dark backing, so it reads on any floor)
      for (let k = 0; k < SEG; k++) { const m = flat(new THREE.RingGeometry(.59, .75, 3, 1, Math.PI / 2 - (k + 1) * TAU / SEG + .02, TAU / SEG - .04), basic(col, { opacity: .9, blending: THREE.NormalBlending })); m.position.y = .045; g.add(m); segs.push(m); }
      const glow = flat(new THREE.CircleGeometry(1.05, 40), basic(col, { opacity: .22 })); glow.position.y = .035;   // a soft glow of the same colour under the ring
      bg.position.y = .04; g.add(glow, bg); g.userData = { segs, glow, bg }; K5.vit.push(add(g)); }
    // LOW: a warning badge over a teammate's head (seen through walls), a pulse line in a red circle
    const lowT = canvasTex(64, 64, gg => { gg.fillStyle = '#ff5a3c'; gg.beginPath(); gg.arc(32, 32, 28, 0, TAU); gg.fill(); gg.strokeStyle = '#ffffff'; gg.lineWidth = 5; gg.lineJoin = 'round'; gg.beginPath(); gg.moveTo(12, 34); gg.lineTo(24, 34); gg.lineTo(29, 20); gg.lineTo(36, 46); gg.lineTo(41, 30); gg.lineTo(52, 30); gg.stroke(); });
    K5.lows = []; for (let i = 0; i < 4; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: lowT, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = 7; m.scale.setScalar(.42); K5.lows.push(add(m)); }
    on('revive', v => { K5.rise.push({ x: v.x, y: v.y, z: v.z, t: 0 }); });
    on('merReboot', v => { K5.rise.push({ x: v.x, y: v.y, z: v.z, t: 0 }); });
    // gem ice: the Gem Wall's chunks (pale cyan crystal, lit from inside, a jagged crown of shards on top) and the Slow Orb's
    // frozen patch (a frosted disc and crystals jutting from it). One material for both
    const gemM = new THREE.MeshStandardMaterial({ color: '#a8f2ff', emissive: '#3aa8c8', emissiveIntensity: .55, roughness: .15, metalness: .1, transparent: true, opacity: .9, flatShading: true });
    const shardG = new THREE.ConeGeometry(.18, .7, 5); shardG.translate(0, .35, 0);
    K5.gems = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), gemM), shards = []; body.position.y = .5; g.add(body);
      for (let k = 0; k < 4; k++) { const sh = new THREE.Mesh(shardG, gemM); g.add(sh); shards.push(sh); } g.userData = { body, shards }; K5.gems.push(add(g)); }
    const frostT = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(220,250,255,.85)'); gr.addColorStop(.7, 'rgba(150,230,255,.5)'); gr.addColorStop(1, 'rgba(150,230,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * (30 + (i % 3) * 10), 64 + Math.sin(a) * (30 + (i % 3) * 10)); g.stroke(); } });
    K5.ices = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), disc = flat(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ map: frostT, transparent: true, depthWrite: false, toneMapped: false })), cr = []; disc.position.y = .03; g.add(disc);
      for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(shardG, gemM); const a = k * 2.399, r = .25 + .7 * Math.sqrt((k + .5) / 14); c.userData.p = [Math.cos(a) * r, Math.sin(a) * r, .5 + (k % 3) * .3, (k % 5 - 2) * .25]; g.add(c); cr.push(c); } g.userData = { disc, cr }; K5.ices.push(add(g)); }
    on('gemWall', (d, f) => { if (!X || !ready) return; for (let i = 0; i < 24; i++) spark([d.x + rnd(-4, 4) * (d.ax ? 0 : 1), hAt(d.x, d.z) + .1, d.z + rnd(-4, 4) * (d.ax ? 1 : 0)], [rnd(-1, 1), rnd(2, 5), rnd(-1, 1)], i % 2 ? '#ffffff' : '#a8f2ff', .6); });
    on('wallBreak', w => { if (!w.gem || !X || !ready) return; const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2; for (let i = 0; i < 30; i++) spark([cx + rnd(-.8, .8), w.y + rnd(.2, w.h), cz + rnd(-.5, .5)], [rnd(-3, 3), rnd(0, 4), rnd(-3, 3)], i % 2 ? '#ffffff' : '#a8f2ff', .7); });
    on('iceField', F => { if (!X || !ready) return; for (let i = 0; i < 20; i++) { const a = Math.random() * TAU, r = Math.random() * F.r; spark([F.x + Math.cos(a) * r, F.y + .1, F.z + Math.sin(a) * r], [0, rnd(1, 3), 0], '#d8f8ff', .5); } });
  }
  function kitFx5(dt) {
    const K5 = X.kf5, K2 = M.kit; if (!K5 || !K2) return; const mine = me();
    // gem walls: each chunk rises out of the floor (its shards last), shivers when hit; the slow patches freeze outward and thaw away
    { const gw = M.walls.filter(w => w.gem); K5.gems.forEach((g, i) => { const w = gw[i]; g.visible = !!w; if (!w) return; const u = g.userData, e = 1 - Math.pow(1 - Math.min(1, w.grow), 3), H = w.h * e, sx = w.x1 - w.x0, sz = w.z1 - w.z0, hit = w.hitT > 0 ? (Math.random() - .5) * .05 : 0;
        g.position.set((w.x0 + w.x1) / 2 + hit, w.y, (w.z0 + w.z1) / 2 + hit); u.body.scale.set(sx, Math.max(.01, H), sz); u.body.position.y = H / 2; const along = sx < sz;
        u.shards.forEach((sh, k) => { const o = (k - 1.5) / 4 * (along ? sz : sx); sh.position.set(along ? (k % 2 - .5) * sx * .4 : o, H - .05, along ? o : (k % 2 - .5) * sz * .4); sh.scale.setScalar(Math.max(.01, (e - .6) / .4) * (.8 + (k % 3) * .2)); sh.rotation.z = (k % 2 ? .25 : -.2); }); if (w.hitT > 0) w.hitT -= dt; }); }
    { const ice = K2.fields.filter(F => F.ice); K5.ices.forEach((g, i) => { const F = ice[i]; g.visible = !!F; if (!F) return; const u = g.userData, grow = 1 - Math.pow(1 - Math.min(1, (F.T - F.t) / .5), 3), thaw = Math.min(1, F.t / 1.2);
        g.position.set(F.x, F.y, F.z); u.disc.scale.setScalar(F.r * grow); u.disc.material.opacity = .85 * thaw; u.cr.forEach(c => { const p = c.userData.p; c.position.set(p[0] * F.r * grow, 0, p[1] * F.r * grow); c.scale.setScalar(Math.max(.01, p[2] * grow * thaw)); c.rotation.set(p[3], p[3] * 2, -p[3]); }); }); }
    // vitals at her teammates' feet (her own screen only)
    let nv = 0; if (mine && mine.op === 'meridian') for (const v of M.fs) { if (v === mine || v.team !== mine.team || !v.alive || v.gone || nv >= K5.vit.length) continue;
      const g = K5.vit[nv++], hp = cl(v.hp / 100, 0, 1), n = Math.ceil(hp * g.userData.segs.length), c = hp > .6 ? OPS.meridian.col : hp > .3 ? '#ffc24a' : '#ffffff';   // (low: what is left shows white on a red ring)
      // bigger than before; low, it pulses wider and brighter, a badge shows over their head, and she is told once
      const low = hp <= .3, beat = .5 + .5 * Math.sin(X.t * 9), u = g.userData, gc = low ? '#ff3c28' : c;
      // out of the way: at full health the ring all but fades (it comes up the moment they are hurt), and close up it fades
      // part way so it never sits over her aim. Eased, so it never pops
      const dist = Math.hypot(v.x - mine.x, v.z - mine.z), near = cl((dist - 1.5) / 3, .35, 1), want = (hp >= .995 ? .12 : 1) * near;
      u.a = u.a == null ? want : u.a + (want - u.a) * Math.min(1, dt * 6); const a = u.a;
      g.visible = true; g.position.set(ipos(v, 'x'), ipos(v, 'y'), ipos(v, 'z')); g.scale.setScalar(low ? 1.3 + .22 * beat : 1.2);
      u.segs.forEach((m, k) => { m.visible = k < n; if (m.userData.c !== c) { m.material.color.set(LC(c)); m.userData.c = c; } m.material.opacity = (low ? .75 + .25 * beat : .95) * a; });
      if (u.glow.userData.c !== gc) { u.glow.material.color.set(LC(gc)); u.glow.userData.c = gc; } u.glow.material.opacity = (low ? .35 + .4 * beat : hp > .6 ? .12 : .2) * a;
      if (u.bg.userData.low !== low) { u.bg.material.color.set(LC(low ? '#ff2a1a' : '#0a0d12')); u.bg.userData.low = low; } u.bg.material.opacity = (low ? .55 + .4 * beat : .45) * a;   // the whole ring lights red
      const B = K5.lows[nv - 1]; B.visible = low; if (low) { B.position.set(ipos(v, 'x'), ipos(v, 'y') + 2.2 + .05 * beat, ipos(v, 'z')); B.scale.setScalar(.42 + .1 * beat); B.material.opacity = Math.max(.5, near); }
      if (low && !v.lowSaid) { v.lowSaid = true; say(v.name.toUpperCase() + ' IS LOW: ' + Math.ceil(v.hp), '#ff6a5a'); } else if (hp > .45) v.lowSaid = false; }
    for (; nv < K5.vit.length; nv++) { K5.vit[nv].visible = false; K5.lows[nv].visible = false; }
    // packs
    const Ps = K2.packs || [];
    for (let i = 0; i < K5.packs.length; i++) { const g = K5.packs[i], P = Ps[i]; g.visible = !!P; if (!P) continue; const u = g.userData, k = Math.min(1, P.t / 1.5);
      g.position.set(P.x, P.y, P.z); u.tumble.rotation.y = X.t * 1.2 + i; u.tumble.position.y = Math.sin(X.t * 2.4 + i) * .04; u.ring.visible = !P.by || P.by.team === mine.team; u.ring.material.opacity = (.35 + .25 * Math.sin(X.t * 3)) * k; u.band.material.opacity = .6 + .35 * Math.sin(X.t * 4 + i); }
    // beams and links: from her chest to theirs
    let nb = 0, nl = 0;
    const stretch = (m, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], L = Math.hypot(vx, vy, vz) || 1; m.position.set(a[0], a[1], a[2]); K5.v.set(vx / L, vy / L, vz / L); m.quaternion.setFromUnitVectors(K5.up, K5.v); m.scale.set(1, L, 1); };
    for (const v of M.fs) {
      if (!v.alive) continue; const vx = ipos(v, 'x'), vy = ipos(v, 'y') + 1.15, vz = ipos(v, 'z');
      if (v.mendT > 0 && v.mendBy && v.mendBy !== v && nb < K5.beams.length) { const B = v.mendBy, g = K5.beams[nb++], u = g.userData; g.visible = true; stretch(g, [ipos(B, 'x'), ipos(B, 'y') + 1.25, ipos(B, 'z')], [vx, vy, vz]);
        u.core.material.opacity = .7 + .25 * Math.sin(X.t * 18); u.haze.material.opacity = .22 + .1 * Math.sin(X.t * 7); u.tip.visible = true; u.tip.position.set(vx, vy, vz); u.tip.material.opacity = .6 + .3 * Math.sin(X.t * 10); }
      if (v.linkT > 0 && v.linkBy && v.linkBy !== v && nl < K5.links.length) { const B = v.linkBy, m = K5.links[nl++]; m.visible = true; stretch(m, [ipos(B, 'x'), ipos(B, 'y') + 1.4, ipos(B, 'z')], [vx, vy + .25, vz]); m.material.opacity = .35 + .35 * Math.sin(X.t * 6); }
    }
    for (; nb < K5.beams.length; nb++) { K5.beams[nb].visible = false; K5.beams[nb].userData.tip.visible = false; }
    for (; nl < K5.links.length; nl++) K5.links[nl].visible = false;
    // the Failsafe ring (and a self-link or self-repair shows as the same ring, fainter)
    let ns = 0; for (const v of M.fs) { if (!v.alive || ns >= K5.safes.length) continue; const self = (v.mendT > 0 && v.mendBy === v) || (v.linkT > 0 && v.linkBy === v); if (!(v.fsafe > 0) && !self) continue;
      const m = K5.safes[ns++]; m.visible = true; m.position.set(ipos(v, 'x'), ipos(v, 'y') + .05, ipos(v, 'z')); m.rotation.z = X.t * (v.fsafe > 0 ? 1.5 : .6); m.material.opacity = v.fsafe > 0 ? .55 + .3 * Math.sin(X.t * 5) : .35; m.scale.setScalar(v.fsafe > 0 ? 1.15 : .9); }
    for (; ns < K5.safes.length; ns++) K5.safes[ns].visible = false;
    // columns of light where someone came back
    for (let i = K5.rise.length - 1; i >= 0; i--) if ((K5.rise[i].t += dt) > 1.2) K5.rise.splice(i, 1);
    for (let i = 0; i < K5.cols.length; i++) { const m = K5.cols[i], R = K5.rise[i]; m.visible = !!R; if (!R) continue; const k = R.t / 1.2; m.position.set(R.x, R.y, R.z); m.scale.set(1 + k * .6, .3 + k * 1.2, 1 + k * .6); m.material.opacity = .7 * (1 - k); }
  }
  function hideKitFx5() { const K5 = X && X.kf5; if (!K5) return; for (const k of ['packs', 'beams', 'links', 'safes', 'cols', 'vit', 'lows', 'gems', 'ices']) for (const m of K5[k]) m.visible = false; for (const b of K5.beams) b.userData.tip.visible = false; K5.rise.length = 0; }
