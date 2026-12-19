  /* ================= SANDBOX HEADQUARTERS: the fortress in action (FORT) =================
     Runs every HQ frame from hqLifeStep (96b), after the residents and the stray zombies. Everything here is pooled: no
     allocations per frame (only when something spawns or the placed list changes).
       defences   every placed item with `def` (towers, helicopters) aims its `head` part at the nearest HQ zombie in range
                  (head.userData.aim = local yaw while tracking, null when idle so the model's own idle sweep runs), fires at its
                  `rate` with arcade tracers, muzzle flashes and sounds; cannons lob a shell with a splash; minigun `barrel`
                  parts spin up. Zombies hit hard enough poof into dust (nothing graphic). They protect against the stray
                  zombies of 96b (hqtZKill) and the defence event's waves.
       helicopters every hl_* lifts its `heli` part off its pad, flies a banked circle round the compound (radius heli.r of the
                  land's half size, altitude heli.alt cells, speed heli.spd rad/s, spread by phase), rotors fast
                  (heli.userData.fly = true while airborne); between loops it sometimes lands for a while. In an event it
                  circles the zombie pack and shoots. Blob shadow and takeoff dust.
       events     hqDefStart / hqDefStop / hqDefState: 5 waves (a boss on wave 5) walk from the land edge to the compound centre
                  (the campfire nearest the middle, else the middle), bash walls and gates in their way (temporary HP from
                  `whp`; at 0 a piece is breached: sparks, a gate hangs open and wobbles, and it lets zombies through until the
                  end). Nothing is ever destroyed or removed; all resets at the end. Lost when 12 reach the centre. Barbed wire
                  and spikes slow them (spikes chip them). At most 24 at once. The end calls hqDefReward(res) (CORE).
                  Fires hqEvent('defence', { k: 'start' | 'wave' | 'breach' | 'end', ... }).
       ambience   drifting dust haze over the lot and a few crows circling high.
     World hooks used by 94: hqFortGate(u) (-1 no event, 0 shut, 1 breached), hqFortShadows(blob). */
  const HQF = { init: false, t: 0, dv: -1, defs: [], helis: [], walls: [], wmap: new Map(), slow: [], sol: [], cx: 0, cz: 0, H: 120, grp: null,
    zs: [], zp: null, nz: 0, P: [], TR: [], SH: [], snd: {}, shots: 0, kills: 0, hz: null, crow: null, ax: 0, az: 0, an: 0, sp: 0,
    ev: { on: false, wave: 0, waves: 5, left: 0, kills: 0, t: 0, breach: 0, reached: 0, lose: 12, phase: 'idle', done: null, toSpawn: 0, spT: 0, boss: false, bossOn: false, bossDown: false, pt: 0 } };
  const HQF_MAXZ = 24, HQF_WAVE = [6, 9, 12, 16, 20], HQF_NP = 260, HQF_NT = 64, HQF_NS = 16;
  const HQF_TC = { rifle: '#ffe27a', auto: '#ffd04a', mg: '#ffb43a', heli: '#fff0a0', cannon: '#ff8a3a' };
  let HQF_V, HQF_M, HQF_Q, HQF_C, HQF_S;   // scratch (made in hqfInit: three.js loads late)

  /* ---------- setup: effect pools (instanced), zombie slots ---------- */
  function hqfInit() {
    if (HQF.init) return true; if (typeof THREE !== 'object') return false; HQF.init = true;
    HQF_V = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()); HQF_M = new THREE.Matrix4(); HQF_Q = new THREE.Quaternion(); HQF_C = new THREE.Color(); HQF_S = new THREE.Vector3();
    const g = HQF.grp = new THREE.Group(); g.name = 'hqFort';
    const ico = new THREE.IcosahedronGeometry(1, 0), add = basic(0xffffff, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const mk = (geo, mat, n, ro) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.renderOrder = ro || 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, HQF_C.set(0xffffff)); g.add(m); return m; };
    HQF.addIM = mk(ico, add, 140, 7); HQF.dustIM = mk(ico, lam(0xffffff), 180, 1); HQF.trIM = mk(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5), add, HQF_NT, 7);
    for (let i = 0; i < HQF_NP; i++) HQF.P.push({ on: false, add: true, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, gr: 0, t: 0, life: 1, s0: 1, s1: 1, r: 1, g: 1, b: 1 });
    for (let i = 0; i < HQF_NT; i++) HQF.TR.push({ on: false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, t: 0, life: .1, w: 1.4, r: 1, g: 1, b: 1 });
    for (let i = 0; i < HQF_NS; i++) HQF.SH.push({ on: false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, t: 0, T: 1, d: null });
    for (let i = 0; i < HQF_MAXZ; i++) HQF.zs.push({ on: false, p: null, kind: 'zombie', big: 1, hp: 1, max: 1, sp: 24, dmg: 1, st: 'walk', w: null, t: 0, bt: 0, boss: false, ev: false, ox: 0, oz: 0, side: 0, sideT: 0, best: 1e9, stuck: 0, ghost: false, sink: 0, alpha: 1 });
    // ambience: low dust haze drifting over the lot, crows circling high
    const hz = HQF.hz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), basic('#cfc4ae', { transparent: true, opacity: .13, depthWrite: false }), 7);
    hz.frustumCulled = false; hz.renderOrder = 3; HQF.haze = []; for (let i = 0; i < 7; i++) HQF.haze.push({ x: (Math.random() - .5) * 2, z: (Math.random() - .5) * 2, y: 18 + Math.random() * 30, s: 110 + Math.random() * 120, k: .5 + Math.random() * .7 }); g.add(hz);
    // a crow: two thin wings in a V (flapping = the V's depth), nose +Z; high enough to stay out of the walk camera's way
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute([-1, .3, -.1, 0, 0, .45, 0, 0, -.35, 1, .3, -.1, 0, 0, -.35, 0, 0, .45], 3)); cg.computeVertexNormals();
    const cr = HQF.crow = new THREE.InstancedMesh(cg, basic('#1d1c20', { side: THREE.DoubleSide }), 6); cr.frustumCulled = false; HQF.crows = [];
    for (let i = 0; i < 6; i++) HQF.crows.push({ a: Math.random() * 6.28, r: 140 + Math.random() * 260, y: 420 + Math.random() * 120, w: (.25 + Math.random() * .2) * (Math.random() < .5 ? -1 : 1), ph: Math.random() * 6, cx: 0, cz: 0 }); g.add(cr);
    return true;
  }
  function hqfScene() { const sc = typeof hqWorldScene === 'function' ? hqWorldScene() : null; if (sc && HQF.grp && HQF.grp.parent !== sc) sc.add(HQF.grp); return sc; }

  /* ---------- the placed fortress, re-read when the placed list changes ---------- */
  function hqfScan() {
    HQF.dv = HQW.dver; const old = new Map(); for (const d of HQF.defs) old.set(d.u, d); const wold = HQF.wmap;
    HQF.defs = []; HQF.helis = []; HQF.walls = []; HQF.wmap = new Map(); HQF.slow = []; HQF.sol = []; HQF.H = hqwLandS() / 2 * HQC;
    let best = 1e9; HQF.cx = 0; HQF.cz = 0;
    for (const o of hqwPlaced()) {
      const it = hqwItem(o.id); if (!it) continue; const f = hqwFoot(o), x = f.cx * HQC, z = f.cz * HQC, y0 = o.y | 0;
      const box = { x, z, c: f.c, s: f.s, hw: f.hw * HQC, hd: Math.max(f.hd, .3) * HQC, ex: f.ex * HQC + 2, ez: Math.max(f.ez, .3) * HQC + 2 };
      if (it.def) {
        let d = old.get(o.u); const D = it.def;
        if (!d || d.id !== o.id) d = { u: o.u, id: o.id, cd: Math.random() * .5, rt: Math.random() * .2, tg: null, tgA: false, aim: 0, spin: 0, g: null, head: null, barrel: null, muzzle: null, heliP: null, hs: null, shots: 0, fire: 0 };
        Object.assign(d, { o, it, x, z, y: hqwBaseY(o), h: Math.max(1, it.h || 2) * HQC, R: Math.max(2, +D.range || 6) * HQC, dmg: +D.dmg || 1, rate: Math.max(.1, +D.rate || 1), kind: D.kind || 'rifle', splash: (+D.splash || 0) * HQC, ry: (o.r | 0) * Math.PI / 4 });
        HQF.defs.push(d); if (it.heli) HQF.helis.push(d);
      }
      if (y0) continue;
      if (it.fort === 'wall' || it.fort === 'gate') {
        const p = wold.get(o.u), max = Math.max(5, +it.whp || (it.fort === 'gate' ? 48 : 40)), w = Object.assign(box, { u: o.u, o, it, gate: it.fort === 'gate', max, hp: p && p.max === max ? p.hp : max, br: !!(p && p.br), ft: 0 });
        HQF.walls.push(w); HQF.wmap.set(o.u, w); continue;
      }
      if (o.id === 'gb_wire' || o.id === 'gb_spike') { box.spike = o.id === 'gb_spike'; box.hw += 6; box.hd += 6; HQF.slow.push(box); continue; }
      if ((it.cls === 'solid' || it.bp || it.cls === undefined) && !it.open && (it.h || 1) > .2) HQF.sol.push(box);
      if (o.id === 'st_fire') { const dd = Math.hypot(x, z); if (dd < best) { best = dd; HQF.cx = x; HQF.cz = z; } }
    }
    for (let i = 0; i < HQF.helis.length; i++) HQF.helis[i].hph = i / HQF.helis.length * Math.PI * 2;
  }
  // a point (units) with radius r inside a box
  const hqfIn = (b, x, z, r) => { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > b.ex + r || Math.abs(dz) > b.ez + r) return false; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; return Math.abs(lx) < b.hw + r && Math.abs(lz) < b.hd + r; };
  function hqfWallAt(x, z, r) { for (const w of HQF.walls) if (!w.br && hqfIn(w, x, z, r)) return w; return null; }
  function hqfSolidAt(x, z, r) { for (const b of HQF.sol) if (hqfIn(b, x, z, r)) return true; return false; }

  /* ---------- effects: particles (additive sparks/flashes, opaque dust), tracers, cannon shells ---------- */
  function hqfPart(add, x, y, z, vx, vy, vz, gr, life, s0, s1, col) {
    let p = null; for (let i = 0; i < HQF_NP; i++) { const q = HQF.P[(HQF.pi = ((HQF.pi | 0) + 1) % HQF_NP)]; if (!q.on) { p = q; break; } } if (!p) return null;
    HQF_C.set(col); p.on = true; p.add = add; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.gr = gr; p.t = 0; p.life = life; p.s0 = s0; p.s1 = s1; p.r = HQF_C.r; p.g = HQF_C.g; p.b = HQF_C.b; return p;
  }
  function hqfDust(x, y, z, n, s, life, col) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 18 + Math.random() * 30; hqfPart(false, x + Math.cos(a) * s * .4, y + Math.random() * s * .5, z + Math.sin(a) * s * .4, Math.cos(a) * v, 10 + Math.random() * 22, Math.sin(a) * v, -8, life * (.7 + Math.random() * .5), s * .45, s * (1 + Math.random() * .5), col || '#a89c86'); } }
  function hqfSparks(x, y, z, n, col, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = (v || 70) * (.5 + Math.random()); hqfPart(true, x, y, z, Math.cos(a) * u, 30 + Math.random() * 60, Math.sin(a) * u, -260, .18 + Math.random() * .15, 1.6, .6, col || '#ffd27a'); } }
  function hqfFlash(x, y, z, s, col) { hqfPart(true, x, y, z, 0, 8, 0, 0, .07, s, s * 1.5, col || '#fff2b0'); }
  function hqfTracer(x0, y0, z0, x1, y1, z1, col, w) {
    let q = null; for (let i = 0; i < HQF_NT; i++) { const c = HQF.TR[(HQF.ti = ((HQF.ti | 0) + 1) % HQF_NT)]; if (!c.on) { q = c; break; } } if (!q) return;
    HQF_C.set(col); q.on = true; q.x0 = x0; q.y0 = y0; q.z0 = z0; q.x1 = x1; q.y1 = y1; q.z1 = z1; q.t = 0; q.life = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2200 + .05; q.w = w || 1.4; q.r = HQF_C.r; q.g = HQF_C.g; q.b = HQF_C.b;
  }
  function hqfFx(dt) {
    const A = HQF.addIM, D = HQF.dustIM, T = HQF.trIM, M = HQF_M, V = HQF_V, I0 = HQF_Q.identity(); let na = 0, nd = 0, nt = 0;
    for (const s of HQF.SH) { if (!s.on) continue; s.t += dt; const k = Math.min(1, s.t / s.T);
      const x = lp(s.x0, s.x1, k), z = lp(s.z0, s.z1, k), y = lp(s.y0, s.y1, k) + Math.sin(k * Math.PI) * s.arc;
      if (na < 140) { M.compose(V[0].set(x, y, z), I0, V[1].set(3.2, 3.2, 3.2)); A.setMatrixAt(na, M); A.setColorAt(na, HQF_C.set('#ff9a3a')); na++; }
      if (Math.random() < .5) hqfPart(false, x, y, z, 0, 6, 0, 0, .35, 2, 4, '#77706a');
      if (k >= 1) { s.on = false; hqfBoom(s); } }
    for (const p of HQF.P) {
      if (!p.on) continue; p.t += dt; if (p.t >= p.life) { p.on = false; continue; } const k = p.t / p.life;
      p.vy += p.gr * dt; p.x += p.vx * dt; p.y = Math.max(.5, p.y + p.vy * dt); p.z += p.vz * dt; p.vx *= 1 - dt * 1.5; p.vz *= 1 - dt * 1.5;
      if (p.add) { if (na >= 140) continue; const s = lp(p.s0, p.s1, k); M.compose(V[0].set(p.x, p.y, p.z), I0, V[1].set(s, s, s)); A.setMatrixAt(na, M); const f = 1 - k * .7; A.setColorAt(na, HQF_C.setRGB(p.r * f, p.g * f, p.b * f)); na++; }
      else { if (nd >= 180) continue; const s = (p.s0 + (p.s1 - p.s0) * Math.sqrt(k)) * (1 - k * k * k); M.compose(V[0].set(p.x, p.y, p.z), I0, V[1].set(s, s * .8, s)); D.setMatrixAt(nd, M); const f = 1 - k * .25; D.setColorAt(nd, HQF_C.setRGB(p.r * f, p.g * f, p.b * f)); nd++; }
    }
    for (const q of HQF.TR) {
      if (!q.on) continue; q.t += dt; if (q.t >= q.life) { q.on = false; continue; }
      const k = q.t / q.life, dx = q.x1 - q.x0, dy = q.y1 - q.y0, dz = q.z1 - q.z0, L = Math.hypot(dx, dy, dz) || 1, hd = k * L, tl = Math.max(0, hd - 70);
      V[0].set(q.x0 + dx * tl / L, q.y0 + dy * tl / L, q.z0 + dz * tl / L); V[1].set(q.x0 + dx * hd / L, q.y0 + dy * hd / L + .01, q.z0 + dz * hd / L + .01);
      M.lookAt(V[1], V[0], V[2].set(0, 1, 0)); M.scale(V[3].set(q.w, q.w, Math.max(1, hd - tl))); M.setPosition(V[0]); T.setMatrixAt(nt, M); T.setColorAt(nt, HQF_C.setRGB(q.r, q.g, q.b)); nt++;
    }
    hqfIMDone(A, na); hqfIMDone(D, nd); hqfIMDone(T, nt);
  }
  function hqfIMDone(m, n) { m.count = n; if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  // sounds, at most one of a kind every gap seconds (eight towers firing at once stay a rattle, not a roar)
  function hqfSnd(k, v, gap) { const t = HQF.t; if (t - (HQF.snd[k] || -9) < (gap || .06)) return; HQF.snd[k] = t; try { if (typeof hqlSnd === 'function' && !(hqwSave().set && hqwSave().set.sfx === false)) hqlSnd(k, v); } catch (e) {} }

  /* ---------- HQ zombies for the event: the city's cartoon zombie look (makePerson + bodyParts via 96b's pools) ---------- */
  function hqfSpawn(kind, boss, ev) {
    if (typeof makePerson !== 'function' || typeof bodyParts !== 'function' || typeof I === 'undefined' || !I) return null;
    let z = null; for (const q of HQF.zs) if (!q.on) { z = q; break; } if (!z) return null;
    const H = HQF.H, s = Math.random() * 4 | 0, t = (Math.random() - .5) * 1.8 * H, d = H + 50 + Math.random() * 60, x = s < 2 ? t : s === 2 ? d : -d, y = s < 2 ? (s ? d : -d) : t;
    const w = HQF.ev.wave || 1, br = kind === 'brute';
    z.p = makePerson(kind, x, y); z.p.moving = true; z.p.flash = 0; z.p.lunge = 0;
    Object.assign(z, { on: true, kind, boss: !!boss, ev: !!ev, big: boss ? 2.3 : br ? 1.45 : 1, st: 'walk', w: null, t: 0, bt: 0, side: 0, sideT: 0, best: 1e9, stuck: 0, ghost: false, sink: 0, alpha: 1,
      ox: (Math.random() - .5) * HQC * 1.6, oz: (Math.random() - .5) * HQC * 1.6 });
    z.max = z.hp = boss ? 70 + w * 6 : br ? (2 + w) * 3 : 2 + w; z.sp = boss ? 13 : br ? 18 : 22 + Math.random() * 7; z.dmg = boss ? 10 : br ? 3 : 1;
    HQF.nz++; return z;
  }
  function hqfFree(z, poof) {
    if (!z.on) return; z.on = false; HQF.nz--; if (z.tg) z.tg = null;
    if (poof) { hqfDust(z.p.x, 10 * z.big, z.p.y, z.boss ? 18 : 8, 9 * z.big, .7, '#a89c86'); hqfSnd('poof', .7, .05); }
  }
  // damage a target (an event zombie slot, or a stray of 96b): true when it went down
  function hqfHurt(z, dmg, amb) {
    if (amb) { if (typeof hqtZKill === 'function') { hqtZKill(z); hqfSnd('poof', .6, .05); } HQF.kills++; return true; }
    if (!z.on) return false; z.hp -= dmg; z.p.flash = .12;
    if (z.hp > 0) return false;
    if (z.boss) { HQF.ev.bossDown = true; hqfDust(z.p.x, 30, z.p.y, 14, 22, 1.1, '#8f8574'); hqfSnd('boom', 1, .1); }
    hqfFree(z, true); HQF.kills++; if (z.ev && HQF.ev.on) HQF.ev.kills++; return true;
  }
  function hqfZStep(dt) {
    const E = HQF.ev, cx = HQF.cx, cz = HQF.cz;
    for (const z of HQF.zs) {
      if (!z.on) continue; const p = z.p; z.t += dt; p.flash = Math.max(0, (p.flash || 0) - dt); p.lunge = Math.max(0, (p.lunge || 0) - dt);
      const tx = cx + z.ox, tz = cz + z.oz, dx = tx - p.x, dz = tz - p.y, d = Math.hypot(dx, dz) || 1;
      if (d < HQC * 1.1) { hqfFree(z, true); if (z.ev && E.on) { E.reached++; hqfSnd('breach', .5, .2); } continue; }
      if (z.st === 'bash') {
        const w = z.w; p.moving = false;
        if (!w || w.br) { z.st = 'walk'; z.w = null; continue; }
        p.a = Math.atan2(w.z - p.y, w.x - p.x) * .2 + Math.atan2(dz, dx) * .8;
        if ((z.bt -= dt) <= 0) { z.bt = z.boss ? 1.4 : 1; p.lunge = .3; w.hp -= z.dmg; w.ft = .25;
          hqfSparks(lp(p.x, w.x, .3), 16 * z.big, lp(p.y, w.z, .3), 3, '#ffcf6a', 60); hqfSnd('clang', .5, .15);
          if (w.hp <= 0 && !w.br) { w.hp = 0; w.br = true; E.breach++; hqfSparks(w.x, 20, w.z, 14, '#ffd27a', 120); hqfDust(w.x, 8, w.z, 10, 14, .9, '#8a8070'); hqfSnd('breach', .8, .1);
            if (typeof hqEvent === 'function') hqEvent('defence', { k: 'breach', u: w.u, gate: w.gate }); } }
        continue;
      }
      // walk straight at the centre; walls and gates in the way get bashed, other solids are walked round
      let sp = z.sp; for (const b of HQF.slow) if (hqfIn(b, p.x, p.y, 4)) { sp *= .45; if (b.spike) { z.hp -= dt * .6; if (z.hp <= 0) { hqfHurt(z, 0); break; } } }
      if (!z.on) continue;
      let ux = dx / d, uz = dz / d; if (z.sideT > 0) { z.sideT -= dt; const c = Math.cos(z.side), s = Math.sin(z.side), rx = ux * c - uz * s; uz = ux * s + uz * c; ux = rx; }
      const r = 6 * z.big, nx = p.x + ux * sp * dt, nz = p.y + uz * sp * dt, w = hqfWallAt(nx, nz, r);
      if (w) { z.st = 'bash'; z.w = w; z.bt = .4; p.moving = false; continue; }
      if (!z.ghost && hqfSolidAt(nx, nz, r)) {
        let ok = false; const pref = z.side >= 0 ? 1 : -1;
        for (let k = 1; k <= 6 && !ok; k++) { const ang = Math.ceil(k / 2) * .65 * (k % 2 ? pref : -pref), c = Math.cos(ang), s = Math.sin(ang), vx = (dx / d) * c - (dz / d) * s, vz = (dx / d) * s + (dz / d) * c;
          const qx = p.x + vx * sp * dt, qz = p.y + vz * sp * dt; if (!hqfSolidAt(qx, qz, r) && !hqfWallAt(qx, qz, r)) { ok = true; z.side = ang; z.sideT = .8; ux = vx; uz = vz; } }
        if (!ok) { p.moving = false; z.stuck += dt; if (z.stuck > 4) z.ghost = true; continue; }
      }
      p.x += ux * sp * dt; p.y += uz * sp * dt; p.a = Math.atan2(uz, ux); p.ph += sp * dt * .09 / Math.sqrt(z.big); p.moving = true;
      if (d < z.best - 2) { z.best = d; z.stuck = 0; } else if ((z.stuck += dt) > 7) z.ghost = true;   // never stuck for good: it squeezes through
    }
    // breached pieces keep sparking; bashed ones flash
    for (const w of HQF.walls) { if (w.ft > 0) w.ft -= dt; if (w.br && E.on && Math.random() < dt * 5) { hqfSparks(w.x + (Math.random() - .5) * w.hw, 10 + Math.random() * 20, w.z + (Math.random() - .5) * w.hw * Math.abs(w.s) * 2, 2, '#ffc04a', 50); if (Math.random() < .3) hqfDust(w.x, 6, w.z, 1, 10, 1.2, '#6a645c'); } }
  }
  function hqfZDraw() {
    if (!HQF.zp) { if (typeof hqtZPools !== 'function' || typeof I === 'undefined' || !I) return; HQF.zp = hqtZPools(false, HQF_MAXZ * 2 + 4); if (!HQF.zp) return; }
    const P = HQF.zp; for (const k of P._real) { if (P[k].m.parent !== HQF.grp) { HQF.grp.add(P[k].m); if (P[k].ol) HQF.grp.add(P[k].ol); } P[k].n = 0; }
    if (HQF.nz > 0) { const sv = I; try { I = P; for (const z of HQF.zs) if (z.on) hqtZDraw(z); } catch (e) { console.error('[HQ fort] zombies', e); } finally { I = sv; } }
    for (const k of P._real) flush(P[k]);
  }

  /* ---------- defences: pick a target, turn the head, fire ---------- */
  function hqfParts(d) {
    const L = HQW.live.get(d.u), g = L ? L.g : null; if (g === d.g) return L; d.g = g; d.L = L;
    const ud = g ? g.userData || {} : {}, P = ud.parts || {}, get = n => P[n] || (g && g.getObjectByName(n)) || null;
    d.head = ud.head || get('head'); d.barrel = get('barrel'); d.muzzle = ud.muzzle && ud.muzzle.isVector3 ? ud.muzzle : null;
    d.heliP = get('heli'); d.rotor = get('rotor'); d.tail = get('tail');
    if (d.heliP) { d.heliP.rotation.order = 'YXZ'; d.hp0 = d.heliP.position.clone(); d.hr0 = d.heliP.rotation.y; d.hs = null; }
    return L;
  }
  // the nearest live target within r of (x, z): an event zombie slot, or a 96b stray (sets d.tgA)
  function hqfPick(d, x, z, r) {
    let best = null, bd = r * r, amb = false;
    for (const q of HQF.zs) { if (!q.on) continue; const dx = q.p.x - x, dz = q.p.y - z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = q; } }
    if (typeof hqtZTargets === 'function') for (const q of hqtZTargets()) { if (!hqtZAlive(q)) continue; const dx = q.p.x - x, dz = q.p.y - z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = q; amb = true; } }
    d.tg = best; d.tgA = amb; return best;
  }
  const hqfAlive = d => d.tg && (d.tgA ? hqtZAlive(d.tg) : d.tg.on);
  function hqfMuzzle(d, out) {
    if (d.head && d.muzzle && d.g && d.g.visible) { d.head.updateWorldMatrix(true, false); return d.head.localToWorld(out.copy(d.muzzle)); }
    if (d.hs && d.hs.st !== 'pad') return out.set(d.hs.x, d.hs.y - 8, d.hs.z);
    return out.set(d.x, d.y + d.h * .85, d.z);
  }
  function hqfFire(d) {
    const z = d.tg, big = z.big || 1, tx = z.p.x, tz = z.p.y, ty = 18 * big, m = hqfMuzzle(d, HQF_V[4]); d.shots++; HQF.shots++; d.fire = .25;
    if (d.kind === 'cannon') {
      let s = null; for (const q of HQF.SH) if (!q.on) { s = q; break; }
      hqfFlash(m.x, m.y, m.z, 9, '#ffd08a'); hqfDust(m.x, m.y, m.z, 2, 6, .5, '#8a847c'); hqfSnd('cannon', .8, .12);
      if (s) { const L = Math.hypot(tx - m.x, tz - m.z); Object.assign(s, { on: true, x0: m.x, y0: m.y, z0: m.z, x1: tx, y1: 4, z1: tz, t: 0, T: .35 + L / 700, arc: 20 + L * .12, d }); }
      return;
    }
    const sp = d.kind === 'mg' ? 7 : 3, ex = tx + (Math.random() - .5) * sp, ez = tz + (Math.random() - .5) * sp;
    hqfTracer(m.x, m.y, m.z, ex, ty, ez, HQF_TC[d.kind] || '#ffe27a', d.kind === 'mg' ? 1.1 : d.kind === 'heli' ? 1.3 : 1.6);
    hqfFlash(m.x, m.y, m.z, d.kind === 'mg' ? 4 : 5.5); hqfSparks(ex, ty, ez, 2, '#ffe9a0', 50);
    hqfSnd(d.kind === 'mg' ? 'mg' : d.kind === 'auto' || d.kind === 'heli' ? 'auto' : 'shot', d.kind === 'rifle' ? .8 : .55, d.kind === 'mg' ? .07 : .05);
    hqfHurt(z, d.dmg, d.tgA);
  }
  function hqfBoom(s) {
    const d = s.d, r = Math.max(14, d ? d.splash : 20), dmg = d ? d.dmg : 2;
    hqfFlash(s.x1, 10, s.z1, r * .5, '#ffb050'); hqfDust(s.x1, 6, s.z1, 9, r * .45, .8, '#8f8574'); hqfSparks(s.x1, 8, s.z1, 6, '#ffb04a', 110); hqfSnd('boom', .7, .1);
    for (const q of HQF.zs) if (q.on && Math.hypot(q.p.x - s.x1, q.p.y - s.z1) < r + 6 * q.big) hqfHurt(q, dmg, false);
    if (typeof hqtZTargets === 'function') for (const q of hqtZTargets()) if (hqtZAlive(q) && Math.hypot(q.p.x - s.x1, q.p.y - s.z1) < r) hqfHurt(q, dmg, true);
  }
  function hqfDefs(dt) {
    for (const d of HQF.defs) {
      hqfParts(d); if (d.hs && d.hs.st !== 'pad') { hqfHeliGun(d, dt); continue; }
      if ((d.rt -= dt) <= 0 || (d.tg && !hqfAlive(d))) { d.rt = .2; hqfPick(d, d.x, d.z, d.R); }
      const tg = d.tg && hqfAlive(d) ? d.tg : null; if (d.fire > 0) d.fire -= dt;
      if (tg) {
        const want = Math.atan2(tg.p.x - d.x, tg.p.y - d.z) - d.ry; let da = Math.atan2(Math.sin(want - d.aim), Math.cos(want - d.aim));
        d.aim += cl(da, -dt * 7, dt * 7); da = Math.atan2(Math.sin(want - d.aim), Math.cos(want - d.aim));
        if (d.head) { d.head.rotation.y = d.aim; d.head.userData.aim = d.aim; }
        d.cd -= dt; if (d.cd <= 0 && (Math.abs(da) < .3 || !d.head)) { d.cd += 1 / d.rate; if (d.cd < 0) d.cd = 0; hqfFire(d); }
      } else { if (d.head) { if (d.head.userData.aim != null) d.aim = d.head.rotation.y; d.head.userData.aim = null; } d.cd = Math.max(0, d.cd - dt); d.tg = null; }
      if (d.barrel) { d.spin = lp(d.spin, d.fire > 0 ? 34 : 0, Math.min(1, dt * 3)); d.barrel.rotation.z += d.spin * dt; }
    }
  }

  /* ---------- helicopters: patrol circles, landings, hunting the pack in an event ---------- */
  function hqfHeli(d, dt) {
    const L = d.L, hp = d.heliP; if (!L || !hp) return;
    const H = HQF.H, hi = d.it.heli || {}, R = Math.max(5 * HQC, (+hi.r || .75) * H), alt = Math.max(4, +hi.alt || 7) * HQC, w = Math.max(.08, +hi.spd || .3), E = HQF.ev, hunt = E.on && HQF.nz > 0;
    const g = L.g, ry = d.ry, px = g.position.x + d.hp0.x * Math.cos(ry) + d.hp0.z * Math.sin(ry), pz = g.position.z - d.hp0.x * Math.sin(ry) + d.hp0.z * Math.cos(ry), py = g.position.y + d.hp0.y;
    let h = d.hs; if (!h) h = d.hs = { st: 'pad', t: 3 + Math.random() * 10, x: px, y: py, z: pz, yaw: ry + d.hr0, bank: 0, pitch: 0, rot: 0, ang: d.hph || 0, run: 0, dustT: 0, vx: 0, vz: 0 };
    const v = Math.max(70, w * R);
    let gx = h.x, gy = h.y, gz = h.z, seek = false;
    switch (h.st) {
      case 'pad': h.x = px; h.y = py; h.z = pz; h.rot = lp(h.rot, 0, Math.min(1, dt * .8)); if ((h.t -= dt) <= 0 || E.on) { h.st = 'up'; hqfSnd('heli', .6, .5); } break;
      case 'up': h.rot = lp(h.rot, 32, Math.min(1, dt * 1.5)); if (h.rot > 14) h.y += dt * HQC * 2.2; if (h.y >= py + alt * .55) { h.st = 'go'; } break;
      case 'go': case 'fly': {
        const ccx = hunt ? HQF.ax : 0, ccz = hunt ? HQF.az : 0, rr = hunt ? Math.min(R, 6 * HQC) : R;
        h.ang += w * dt * (hunt ? 1.6 : 1); h.run += w * dt; gx = ccx + Math.cos(h.ang) * rr; gz = ccz + Math.sin(h.ang) * rr; gy = alt * (hunt ? .8 : 1);
        if (h.st === 'go') { seek = true; if (Math.hypot(gx - h.x, gz - h.z) < 30) h.st = 'fly'; }
        else { const k = Math.min(1, dt * 2.2); h.x += (gx - h.x) * k; h.z += (gz - h.z) * k; h.y += (gy - h.y) * Math.min(1, dt * 1.2);
          if (!E.on && h.run > Math.PI * 2 * (1.2 + (d.u % 3) * .4)) { h.run = 0; if (Math.random() < .45) { h.st = 'back'; } } }
        break; }
      case 'back': gx = px; gz = pz; gy = py + alt * .5; seek = true; if (E.on) { h.st = 'go'; break; } if (Math.hypot(gx - h.x, gz - h.z) < 6) { h.st = 'down'; } break;
      case 'down': h.x = lp(h.x, px, Math.min(1, dt * 3)); h.z = lp(h.z, pz, Math.min(1, dt * 3)); h.y -= dt * HQC * 1.6; h.yaw += Math.atan2(Math.sin(ry + d.hr0 - h.yaw), Math.cos(ry + d.hr0 - h.yaw)) * Math.min(1, dt * 2);
        if (h.y <= py) { h.y = py; h.st = 'pad'; h.t = 12 + Math.random() * 22; hqfSnd('heli', .4, .5); } break;
    }
    if (seek) { const dx = gx - h.x, dz = gz - h.z, dd = Math.hypot(dx, dz) || 1, s = Math.min(dd, v * dt); h.x += dx / dd * s; h.z += dz / dd * s; h.y += (gy - h.y) * Math.min(1, dt * 1.5); }
    // heading from the motion, banking into the turn, nose down with speed
    const mx = h.x - (h.lx === undefined ? h.x : h.lx), mz = h.z - (h.lz === undefined ? h.z : h.lz), spd = Math.hypot(mx, mz) / Math.max(1e-4, dt); h.lx = h.x; h.lz = h.z;
    if (h.st !== 'pad' && h.st !== 'down' && spd > 8) { const want = Math.atan2(mx, mz), da = Math.atan2(Math.sin(want - h.yaw), Math.cos(want - h.yaw)), yr = cl(da * 3, -1.5, 1.5); h.yaw += yr * dt; h.bank = lp(h.bank, cl(-yr * .45, -.45, .45), Math.min(1, dt * 3)); }
    else h.bank = lp(h.bank, 0, Math.min(1, dt * 3));
    h.pitch = lp(h.pitch, h.st === 'pad' ? 0 : cl(spd / 900, 0, .18), Math.min(1, dt * 2));
    // into the root's space (the pad stays where it is; the body flies)
    if (h.st === 'pad') { hp.position.copy(d.hp0); hp.rotation.set(0, d.hr0, 0); L.fly = false; hp.userData.fly = false; }
    else { const dx = h.x - g.position.x, dz = h.z - g.position.z, c = Math.cos(ry), s = Math.sin(ry); hp.position.set(dx * c - dz * s, h.y - g.position.y, dx * s + dz * c); hp.rotation.set(h.pitch, h.yaw - ry, h.bank); L.fly = true; hp.userData.fly = true; }
    if (d.rotor) d.rotor.rotation.y += h.rot * dt; if (d.tail) d.tail.rotation.x += h.rot * 1.4 * dt;
    // rotor wash: dust round the pad while low
    if ((h.st === 'up' || h.st === 'down') && h.y - py < 3 * HQC && h.rot > 8 && (h.dustT -= dt) <= 0) { h.dustT = .06; const a = Math.random() * 6.28; hqfPart(false, px + Math.cos(a) * 30, 4, pz + Math.sin(a) * 30, Math.cos(a) * 90, 8, Math.sin(a) * 90, 0, .8, 6, 16, '#b0a48c'); }
    if (E.on && h.st === 'fly') hqfSnd('heli', .25, 1.3);
  }
  function hqfHeliGun(d, dt) {
    const h = d.hs; if ((d.rt -= dt) <= 0 || (d.tg && !hqfAlive(d))) { d.rt = .2; hqfPick(d, h.x, h.z, d.R); } if (d.fire > 0) d.fire -= dt;
    if (d.head) d.head.userData.aim = null;
    if (d.tg && hqfAlive(d)) { d.cd -= dt; if (d.cd <= 0) { d.cd += 1 / d.rate; if (d.cd < 0) d.cd = 0; hqfFire(d); } } else d.cd = Math.max(0, d.cd - dt);
    if (d.barrel) { d.spin = lp(d.spin, d.fire > 0 ? 34 : 0, Math.min(1, dt * 3)); d.barrel.rotation.z += d.spin * dt; }
  }
  function hqFortShadows(blob) {
    if (!HQF.init) return;
    for (const d of HQF.helis) { const h = d.hs; if (!h || h.st === 'pad') continue; const k = cl(1 - h.y / 500, .35, 1); blob(h.x, 0, h.z, 70 * k); }
  }

  /* ---------- the defence event ---------- */
  function hqfEvStep(dt) {
    const E = HQF.ev; if (!E.on) return; E.t += dt;
    if (E.phase === 'pre' || E.phase === 'gap') {
      if ((E.pt -= dt) <= 0) { E.wave++; E.phase = 'wave'; E.toSpawn = HQF_WAVE[E.wave - 1] || 20; E.bossOn = E.wave === E.waves; E.spT = .5; hqfSnd('siren', .7, 1);
        if (typeof hqEvent === 'function') hqEvent('defence', { k: 'wave', wave: E.wave, waves: E.waves, boss: E.bossOn }); }
    } else if (E.phase === 'wave') {
      if (E.toSpawn > 0 && (E.spT -= dt) <= 0 && HQF.nz < HQF_MAXZ) {
        E.spT = Math.max(.35, 1.2 - E.wave * .15) * (.6 + Math.random() * .8);
        const boss = E.bossOn && E.toSpawn === Math.ceil((HQF_WAVE[E.wave - 1] || 20) / 2);
        if (hqfSpawn(boss || Math.random() < .07 * E.wave ? 'brute' : 'zombie', boss, true)) { E.toSpawn--; if (boss) { E.boss = true; hqfSnd('boom', .6, .5); } } else E.toSpawn--;
      }
      let alive = 0; for (const z of HQF.zs) if (z.on && z.ev) alive++;
      if (!E.toSpawn && !alive) { if (E.wave >= E.waves) { hqfEnd(true, false); return; } E.phase = 'gap'; E.pt = 5; }
    }
    if (E.reached >= E.lose) { hqfEnd(false, false); return; }
    let alive = 0; for (const z of HQF.zs) if (z.on && z.ev) alive++; E.left = E.toSpawn + alive;
  }
  function hqfEnd(win, aborted) {
    const E = HQF.ev; if (!E.on) return; E.on = false; E.phase = 'idle';
    for (const z of HQF.zs) if (z.on) hqfFree(z, true);
    for (const w of HQF.walls) { w.hp = w.max; w.br = false; w.ft = 0; }
    for (const s of HQF.SH) s.on = false;
    const res = { win: !!win, waves: win ? E.waves : Math.max(0, E.wave - 1), kills: E.kills, boss: !!E.bossDown };
    let gems = 0; if (!aborted && typeof hqDefReward === 'function') { try { gems = hqDefReward(res) | 0; } catch (e) { console.error('[HQ fort] reward', e); } }
    E.done = Object.assign(res, { gems, aborted: !!aborted, reached: E.reached, breach: E.breach, t: Math.round(E.t) }); E.left = 0;
    if (!aborted) hqfSnd(win ? 'win' : 'lose', 1, .5);
    if (typeof hqEvent === 'function') hqEvent('defence', Object.assign({ k: 'end' }, E.done));
  }
  function hqDefStart() {
    if (HQF.ev.on || !HQW.on || !hqfInit() || !hqfScene()) return false;
    hqfScan(); for (const w of HQF.walls) { w.hp = w.max; w.br = false; }
    if (typeof hqtZClear === 'function') hqtZClear();
    Object.assign(HQF.ev, { on: true, wave: 0, left: 0, kills: 0, t: 0, breach: 0, reached: 0, phase: 'pre', pt: 3, done: null, toSpawn: 0, boss: false, bossOn: false, bossDown: false });
    hqfSnd('siren', .8, .5); if (typeof hqEvent === 'function') hqEvent('defence', { k: 'start', waves: HQF.ev.waves });
    return true;
  }
  function hqDefStop() { if (!HQF.ev.on) return false; hqfEnd(false, true); return true; }
  const HQF_ST = { on: false, wave: 0, waves: 5, left: 0, kills: 0, t: 0, breach: 0, reached: 0, lose: 12, phase: 'idle', boss: false, done: null };
  function hqDefState() {
    const E = HQF.ev, S2 = HQF_ST; S2.on = E.on; S2.wave = E.wave; S2.waves = E.waves; S2.left = E.left; S2.kills = E.kills; S2.t = Math.round(E.t * 10) / 10; S2.breach = E.breach; S2.reached = E.reached; S2.lose = E.lose;
    S2.phase = E.phase; S2.boss = E.bossOn; S2.done = E.done; return S2;
  }
  const hqFortBusy = () => HQF.ev.on;
  // 94's gates ask: -1 no event (normal life), 0 held shut, 1 breached (hangs open and wobbles)
  function hqFortGate(u) { if (!HQF.ev.on) return -1; const w = HQF.wmap.get(u); return w && w.br ? 1 : 0; }

  /* ---------- ambience: haze drifting with the wind, crows ---------- */
  function hqfAmb(dt) {
    const hz = HQF.hz, H = HQF.H + 260, M = HQF_M, V = HQF_V, I0 = HQF_Q.identity(), t = HQF.t;
    for (let i = 0; i < HQF.haze.length; i++) { const q = HQF.haze[i]; q.x += dt * 9 * q.k / H; if (q.x > 1) { q.x = -1; q.z = (Math.random() - .5) * 2; }
      M.compose(V[0].set(q.x * H, q.y, q.z * H), I0, V[1].set(q.s, q.s * .14, q.s * .7)); hz.setMatrixAt(i, M); }
    hz.instanceMatrix.needsUpdate = true;
    const cr = HQF.crow;
    for (let i = 0; i < HQF.crows.length; i++) { const c = HQF.crows[i]; c.a += c.w * dt; const x = c.cx + Math.cos(c.a) * c.r, z = c.cz + Math.sin(c.a) * c.r, fl = Math.sin(t * 9 + c.ph);
      HQF_Q.setFromAxisAngle(V[2].set(0, 1, 0), Math.atan2(-Math.sin(c.a) * c.w, Math.cos(c.a) * c.w)); M.compose(V[0].set(x, c.y + fl * 2, z), HQF_Q, V[1].set(4.5, fl * 3.5, 4.5)); cr.setMatrixAt(i, M); }
    cr.instanceMatrix.needsUpdate = true; HQF_Q.identity();
  }

  /* ---------- the frame (from hqLifeStep, 96b) and leaving ---------- */
  function hqFortStep(dt) {
    if (!HQW.on || !(dt > 0) || !hqfInit() || !hqfScene()) return; dt = Math.min(dt, .1); HQF.t += dt;
    if (HQF.dv !== HQW.dver) hqfScan();
    hqfEvStep(dt); hqfZStep(dt);
    // the pack's middle (helicopters circle it in an event)
    if (HQF.nz > 0) { let sx = 0, sz = 0, n = 0; for (const z of HQF.zs) if (z.on) { sx += z.p.x; sz += z.p.y; n++; } if (n) { HQF.ax = lp(HQF.ax, sx / n, Math.min(1, dt * 1.5)); HQF.az = lp(HQF.az, sz / n, Math.min(1, dt * 1.5)); } }
    for (const d of HQF.helis) { hqfParts(d); try { hqfHeli(d, dt); } catch (e) { console.error('[HQ fort] heli', e); d.heliP = null; } }
    hqfDefs(dt); hqfZDraw(); hqfFx(dt); hqfAmb(dt);
  }
  function hqFortExit() {
    if (!HQF.init) return; if (HQF.ev.on) hqfEnd(false, true);
    for (const z of HQF.zs) if (z.on) { z.on = false; } HQF.nz = 0; for (const p of HQF.P) p.on = false; for (const q of HQF.TR) q.on = false; for (const s of HQF.SH) s.on = false;
    for (const d of HQF.defs) { d.hs = null; d.g = null; d.tg = null; } HQF.dv = -1;
    if (HQF.zp) for (const k of HQF.zp._real) { HQF.zp[k].n = 0; flush(HQF.zp[k]); }
    for (const m of [HQF.addIM, HQF.dustIM, HQF.trIM]) m.count = 0;
  }
  if (typeof hqOn === 'function') hqOn('store', o => { const w = o && HQF.wmap.get(o.u); if (w) HQF.wmap.delete(o.u); });
  // info for tests and the UI: what each defence is doing
  const hqFortDefs = () => HQF.defs.map(d => ({ u: d.u, id: d.id, kind: d.kind, head: !!d.head, aim: d.head ? d.head.userData.aim : null, tgt: !!d.tg, shots: d.shots, heli: d.hs ? { st: d.hs.st, x: Math.round(d.hs.x), y: Math.round(d.hs.y), z: Math.round(d.hs.z) } : null }));
  const hqDefWalls = () => HQF.walls.map(w => ({ u: w.u, id: w.o.id, gate: w.gate, hp: Math.max(0, Math.round(w.hp)), max: w.max, br: w.br }));

  /* ---------- test helpers (only with ?hqtest in the address) ---------- */
  if (/hqtest/.test(location.search)) window.HQFORT = {
    HQF, start: hqDefStart, stop: hqDefStop, state: () => JSON.parse(JSON.stringify(hqDefState())), defs: hqFortDefs, walls: hqDefWalls,
    step: (sec, h) => { h = h || 1 / 30; for (let t = 0; t < sec; t += h) hqFortStep(h); return JSON.parse(JSON.stringify(hqDefState())); },
    spawn: (n, kind) => { let k = 0; for (let i = 0; i < (n || 1); i++) if (hqfSpawn(kind === 'boss' || kind === 'brute' ? 'brute' : 'zombie', kind === 'boss', HQF.ev.on)) k++; return k; },
    zombies: () => HQF.zs.filter(z => z.on).map(z => ({ x: Math.round(z.p.x), z: Math.round(z.p.y), st: z.st, hp: z.hp, boss: z.boss })),
    info: () => ({ shots: HQF.shots, kills: HQF.kills, nz: HQF.nz, defs: HQF.defs.length, helis: HQF.helis.length, walls: HQF.walls.length, centre: [HQF.cx, HQF.cz] })
  };
