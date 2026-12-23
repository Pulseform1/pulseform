  /* ---------- you, the vehicles, the weapons and everything that flies. Nothing in here draws: it calls FX, which 30-gfx fills in ---------- */
  const FX = { boom() {}, tracer() {}, beam() {}, edit() {}, hit() {}, vehBoom() {}, air() {}, spark() {}, splash() {}, mark() {}, kick() {}, snd() {} };
  const q2 = v => Math.round(v * 100) / 100, rnd = () => Math.random();
  let G = null, myId = 1;
  const ME = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, gnd: false, veh: null, fuel: 2.2, wi: 0, cd: 0, heat: 0, chg: 0, dead: 0, gcd: 0 };
  const IN = { f: 0, s: 0, jump: 0, sprint: 0, down: 0, fire: 0, alt: 0, bomb: 0 };
  const SV = { cash: 0, own: { rifle: 1 }, up: {}, stars: {}, lite: -1, sens: 1, inv: 0, best: 0, daily: null, tut: 0, music: 1 };
  const lvl = k => (SV.up && SV.up[k]) | 0, upCost = k => Math.round(Math.max(300, WPN[k].price) * .5 * (lvl(k) + 1) / 50) * 50;
  const WPN = {
    rifle: { n: 'Auto Rifle', price: 0, rate: .1, pow: 10, spr: .012, shape: 0, tk: 3 },
    shotgun: { n: 'Scatter Gun', price: 300, rate: .7, pel: 10, pow: 9, spr: .07, shape: 0, tk: 4 },
    sticky: { n: 'Sticky Bombs', price: 600, rate: .4, proj: 'sticky', shape: 1 },
    rocket: { n: 'Rocket Tube', price: 800, rate: 1, proj: 'rocket', shape: 1 },
    sniper: { n: 'Long Shot', price: 900, rate: 1.1, pow: 80, pierce: 8, shape: 0, tk: 5 },
    glaunch: { n: 'Thumper', price: 1200, rate: .55, proj: 'nade', shape: 1 },
    minigun: { n: 'Buzzsaw', price: 1500, rate: .04, pow: 9, spr: .03, shape: 0, tk: 6 },
    charge: { n: 'Breaker Charge', price: 2000, rate: 3, proj: 'charge', shape: 1 },
    cutter: { n: 'Cutter Beam', price: 2500, beam: 1, shape: 2 },
    mortar: { n: 'Mortar Call', price: 4000, rate: 8, call: 'mortar', shape: 2 },
    lance: { n: 'Nova Lance', price: 5000, rate: 2.5, lance: 1, shape: 2 },
    orbital: { n: 'Orbital Strike', price: 9000, rate: 30, call: 'orbital', shape: 2 },
  };
  const WORDER = Object.keys(WPN);
  const PROJ = {
    rocket: { sp: 48, g: 0, r: 1.7, dh: 3.2, life: 5 }, nade: { sp: 24, g: 14, r: 2.6, fuse: 2, bounce: 1 }, hand: { sp: 17, g: 14, r: 2.9, fuse: 2.2, bounce: 1 },
    sticky: { sp: 20, g: 12, r: 2.6, stick: 1 }, charge: { sp: 9, g: 14, r: 6.5, fuse: 4, stick: 1 }, shell: { sp: 75, g: 4, r: 2.3, dh: 3.8, life: 5 },
    hrocket: { sp: 58, g: 0, r: 1.7, dh: 2.8, life: 4 }, bomb: { sp: 0, g: 16, r: 5.5, life: 14 }, hbomb: { sp: 0, g: 18, r: 7.5, life: 14 }, torp: { sp: 22, g: 0, r: 4.2, life: 9, water: 1 }, mshell: { sp: 0, g: 22, r: 3.6, life: 9 },
    ashell: { sp: 72, g: 12, r: 4.6, life: 14 }, flak: { sp: 120, g: 2, r: 1.9, life: 2.4, burst: 1, prox: 9 }, mega: { sp: 0, g: 15, r: 19, life: 22 },
  };
  // every vehicle type: b is the family it drives like; sc sizes the model, spd its speed, dm its weapons, ms its weight
  const VEH = { tank: { n: 'Battle Tank', b: 'tank', hp: 480, cam: 9, ch: 3.4 }, ltank: { n: 'Light Tank', b: 'tank', hp: 340, ar: .45, cam: 8, ch: 3, sc: .8, spd: 1.5, dm: .7, cd: 1.1, ms: .7 },
    htank: { rb: [2.9, .4, 3.4, 4.3], n: 'Heavy Tank', b: 'tank', hp: 800, ar: 1.7, cam: 11, ch: 4, sc: 1.25, spd: .65, dm: 1.5, cd: 2.8, ms: 1.6 },
    heli: { n: 'Attack Helicopter', b: 'heli', hp: 340, cam: 12, ch: 3.2, eng: [[0, 2.55, .2]] }, sheli: { n: 'Scout Helicopter', b: 'heli', hp: 210, cam: 10, ch: 2.8, sc: .78, spd: 1.4, dm: .7, ms: .6, eng: [[0, 2.15, .5]] },
    hheli: { n: 'Heavy Lifter', b: 'heli', hp: 700, ar: 1.5, cam: 16, ch: 4.2, sc: 1.35, spd: .75, dm: 1.3, ms: 2, twin: 1, eng: [[0, 2.7, -2.5], [0, 2.8, 3.9]] },
    swing: { n: 'Stealth Bomber', b: 'jet', hp: 420, ar: 1.2, cam: 24, ch: 4.6, sc: 1.2, spd: .82, dm: 1, ms: 2.2, agi: .8, stealth: 1, rb: [12, .3, 2.2, 6.5], eng: [[-2.2, 1.3, .6], [2.2, 1.3, .6]] },
    jet: { n: 'Fighter Jet', b: 'jet', hp: 210, cam: 13, ch: 3, eng: [[0, 1.05, 4.2]] }, ijet: { n: 'Interceptor', b: 'jet', hp: 165, cam: 12, ch: 2.8, sc: .9, spd: 1.3, dm: .85, ms: .8, eng: [[0, 1.05, 4.2]] },
    bjet: { n: 'Bomber', b: 'jet', hp: 600, ar: 1.5, cam: 19, ch: 4.2, sc: 1.45, spd: .78, dm: 1.4, ms: 2, agi: .8, eng: [[-3.9, .85, 0], [3.9, .85, 0], [-2.1, .85, 0], [2.1, .85, 0]] },
    ajet: { n: 'Ground Attack Jet', b: 'jet', hp: 390, ar: 1.3, cam: 15, ch: 3.4, sc: 1.1, spd: .82, dm: 1.2, ms: 1.6, agi: .9, eng: [[-1.05, 1.95, 3.0], [1.05, 1.95, 3.0]] },
    prop: { n: 'Prop Fighter', b: 'jet', hp: 140, cam: 11, ch: 2.6, spd: .72, dm: .8, ms: .6, agi: 1.15, eng: [[0, 1.2, -3.2]] },
    airliner: { n: 'Airliner', b: 'jet', hp: 1100, ar: .5, cam: 36, ch: 7, spd: .68, ms: 7, agi: .42, rb: [13, .6, 6, 15.5], civ: 1, td: 62, th: 3, eng: [[-5.2, .75, -2.4], [5.2, .75, -2.4]] },
    atank: { n: 'Artillery Tank', b: 'tank', hp: 420, ar: .8, cam: 10, ch: 3.6, spd: .8, dm: 1.25, cd: 3.4, ms: 1.2, gun: 'art', el: 1.15, bl: 5.4 },
    ftank: { n: 'Flak Tank', b: 'tank', hp: 380, ar: .7, cam: 9, ch: 3.3, spd: 1.1, ms: .9, gun: 'flak', el: 1.35, bl: 2.7 },
    rtank: { n: 'Rocket Tank', b: 'tank', hp: 400, ar: .7, cam: 10, ch: 3.4, spd: .95, ms: 1, gun: 'mlrs', el: .95, bl: 1.4 },
    car: { n: 'Hatchback', b: 'car', hp: 200, rb: [.95, .56, 1.55, 2.0], cam: 7, ch: 2.2, spd: 1.2, ms: .5 }, truck: { n: 'Pickup Truck', b: 'car', hp: 320, rb: [1.05, .56, 1.95, 2.55], ar: 1.5, cam: 8, ch: 2.6, ms: .8 },
    armor: { n: 'Armoured Truck', b: 'car', hp: 650, rb: [1.2, .56, 2.45, 2.65], ar: 9, cam: 9, ch: 3.3, spd: .8, ms: 1.7, gun: 1 }, boat: { n: 'Attack Boat', b: 'boat', hp: 360, cam: 10, ch: 3.2 }, sub: { n: 'Leviathan', b: 'boat', hp: 1400, cam: 120, ch: 46, rb: [17, -6, 9.5, 150], ms: 60, td: 420, th: 12, big: 1 }, carrier: { n: 'Aircraft Carrier', b: 'boat', hp: 1900, ar: 3, sc: .55, cam: 46, ch: 18, spd: .6, ms: 16, rb: [9.4, -1.6, 5.75, 42], bow: 43, td: 105, th: 6, big: 1, gun: 'cv' }, battleship: { n: 'Battleship', b: 'boat', hp: 1600, ar: 4, sc: .55, cam: 42, ch: 20, spd: .7, ms: 14, rb: [6, -1.6, 4.45, 35], bow: 36, td: 90, th: 5, big: 1, gun: 'bb' },
    gship: { n: 'Twin-Boom Gunship', b: 'jet', hp: 720, ar: 1.3, cam: 24, ch: 5, sc: 1.25, spd: .6, dm: 1.2, ms: 2.4, agi: .7, rb: [10, .4, 4.2, 8], eng: [[-3.75, 2.6, -2.2], [3.75, 2.6, -2.2]] },
    sstrike: { n: 'Swing-Wing Striker', b: 'jet', hp: 260, ar: 1.1, cam: 14, ch: 3.1, spd: 1.05, dm: 1.05, ms: 1.1, agi: 1, eng: [[-.5, 1.1, 4.4], [.5, 1.1, 4.4]] },
    tilt: { n: 'Tiltrotor', b: 'heli', hp: 520, ar: 1.2, cam: 16, ch: 4, spd: 1, dm: 1, ms: 1.8, rb: [6, .4, 3.6, 4.4], eng: [[-4.6, 2.9, 0], [4.6, 2.9, 0]] },
    drone: { n: 'Flying Wing Drone', b: 'jet', hp: 60, cam: 8, ch: 1.8, sc: .55, spd: 1.15, dm: 1, ms: .25, agi: 1.5, drone: 1, eng: [[0, .9, 2.4]] },
    glider: { n: 'Glider', b: 'jet', hp: 150, cam: 15, ch: 3, spd: 1, ms: .5, agi: 1.15, stealth: 1, glide: 1, rb: [7.2, .3, 1.9, 4.4], eng: [[0, 1, 0]] },
    yacht: { n: 'Motor Yacht', b: 'boat', hp: 320, cam: 15, ch: 4.2, spd: 1.15, ms: 1.8, rb: [2.2, .3, 4.2, 7.3], civ: 1, bow: 6.6, td: 26, th: 2 } };
  const vc = v => VEH[v.vt] || VEH[v.k], vq = (v, f, d) => { const c = vc(v); return c[f] !== undefined ? c[f] : d; };
  const owned = () => G && G.load ? G.load : G && G.mode === 'sandbox' ? WORDER : WORDER.filter(k => SV.own[k]);
  const curW = () => { const o = owned(); return o[ME.wi % o.length]; };
  function mkVeh(i, p) { const vt = VEH[p.vt] ? p.vt : p.k; return { id: i + 1, k: VEH[vt].b, vt, pad: p, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, sp: 0, hp: VEH[vt].hp, drv: 0, dead: 0, cd: 0, cd2: 0, cd3: 0, tur: p.yaw, tp: 0, air: false, ramT: 0, rot: 0, side: 1 }; }
  function newMatch(cfg) {
    G = { mode: cfg.mode, seed: cfg.seed, t: 0, left: cfg.time || 0, mission: cfg.mission != null ? cfg.mission : null, vehs: cfg.mode === 'hide' ? [] : LM.pads.concat(cfg.mode === 'sub' ? [{ k: 'boat', vt: 'sub', x: 440, y: SEA, z: 280, yaw: 0 }] : []).map((p, i) => mkVeh(i, p)), roles: cfg.mode === 'hide' || cfg.mode === 'sub' ? Object.assign({}, cfg.roles || {}) : null, projs: [], chain: [], calls: [], blocks: {}, combo: 0, comboT: 0, score: 0,
      stat: { n: 0, cash: 0, big: 0, fall: 0, veh: 0 }, over: false, prog: 0, cfg, fires: [], log: [], sp: cfg.mode === 'team' ? LM.fort[(cfg.seat || 0) % 2 ? 'B' : 'A'] : null };
    ME.veh = null; ME.wi = 0; spawnMe(cfg.seat || 0);
  }
  /* ----- hide and seek: hiders get a head start while the seekers wait blind; every 30 s after that every hider shows up
     for a moment on the seekers' screens; a hider who is killed joins the seekers. HS_WAIT: the head start, HS_PING: how often ----- */
  const HS_WAIT = 30, HS_PING = 30, myRole = () => G && G.roles ? G.roles[myId] || (G.mode === 'sub' ? 'a' : 'h') : null, hsBlind = () => G && G.mode === 'hide' && myRole() === 's' && G.t < HS_WAIT, hsPing = () => G && G.mode === 'hide' && G.t >= HS_WAIT + HS_PING && (G.t - HS_WAIT) % HS_PING < 1.3;
  function spawnMe(seat) { ME.crash = null; ME.wr = null; const s = G && G.sp ? G.sp : LM.spawn; ME.x = s[0] + (seat % 2 ? 2 : 0) * (seat > 1 ? -1 : 1) + (seat > 1 ? -2 : 0); ME.z = s[2] + (seat || 0) * .01; ME.y = topAt(ME.x, ME.z, 40) + .05; ME.vx = ME.vy = ME.vz = 0; ME.yaw = s[3]; ME.pitch = 0; ME.hp = 100; if (G && G.mode === 'hide' && myRole() === 'h' && G.t < 1) { const a = (seat || 0) * 2.4 + 1, r = 24 + ((seat || 0) % 3) * 14; for (let k = 0; k < 12; k++) { const x = s[0] + Math.cos(a + k * .5) * r, z = s[2] + Math.sin(a + k * .5) * r, y = topAt(x, z, 60); if (y > SEA + .3) { ME.x = x; ME.z = z; ME.y = y + .05; break; } } } ME.dead = 0; ME.fuel = 2.2; ME.heat = 0; ME.chg = 0; }
  /* ----- edits go through the host. submit() queues one of mine; runEdit() is what every screen does when the host says so ----- */
  let outE = [];
  const submit = e => { for (let i = 1; i < e.length; i++) if (typeof e[i] === 'number') e[i] = q2(e[i]); outE.push(e); };
  const BOOMK = 1.7, myBoom = (x, y, z, r) => { r = r * BOOMK; if (r > 7) r = Math.min(10, 7 + (r - 7) * .4); FX.boom(x, y, z, r, true); submit(['s', x, y, z, r]); };
  function runEdit(e, pid) {
    if (G) G.eseq = (G.eseq || 0) + 1; const t0 = G && G.prof ? performance.now() : 0, out = applyEdit(e); if (!G) return out; if (online && G.log.length < 9000) G.log.push([pid, e]);
    const t1 = G.prof ? performance.now() : 0; FX.edit(e, out, pid); if (G.prof) { const t2 = performance.now(), P = G.prof; P.n++; P.ap = Math.max(P.ap, t1 - t0); P.fx = Math.max(P.fx, t2 - t1); P.apT += t1 - t0; P.fxT += t2 - t1; }
    if (out.n) { G.blocks[pid] = (G.blocks[pid] || 0) + out.n;
      if (pid === myId) { const S = G.stat; S.n += out.n; S.cash += out.val / 10; if (out.n > S.big) S.big = out.n; if (out.fall > S.fall) S.fall = out.fall; G.combo = G.comboT > 0 ? Math.min(40, G.combo + 1) : 1; G.comboT = 3; G.score += Math.round(out.n * (1 + (G.combo - 1) * .1)); } }
    if (e[0] === 's') hitAt(e[1], e[2], e[3]);
    if (e[0] === 's' && FX.vehCarve) for (const u of G.vehs) if (vDist(u, e[1], e[2], e[3]) < e[4] + 3) { FX.vehCarve(u, e[1], e[2], e[3], e[4] * .55 * (u.dead ? 1.6 : u.k === 'tank' ? 1 : u.vt === 'armor' ? .85 : 1)); if (e[5] !== 1) partHit(u, e[1], e[2], e[3], e[4] * .14 * blastK(u, e[4])); }
    if (e[0] === 's' && !e[5]) { const R = e[4] * 1.5, v = ME.veh, tx = v ? v.x : ME.x, ty = (v ? v.y : ME.y) + 1, tz = v ? v.z : ME.z, d = v ? vDist(v, e[1], e[2], e[3]) : Math.hypot(tx - e[1], ty - e[2], tz - e[3]);
      if (d < R && !ME.dead && !ME.wr && !(G.mode === 'hide' && pid !== myId && myRole() === 's')) { const k = (1 - d / R) * (pid === myId ? .5 : 1); if (v) hurtVeh(v, k * e[4] * 40 * blastK(v, e[4])); else hurtMe(k * 85, e[1], e[3]); }
      if (isAuth()) for (const u of G.vehs) if (!u.drv && !u.dead) { const Ru = u.ai ? R * 1.35 : R, dd = vDist(u, e[1], e[2], e[3]); if (dd < Ru) { hurtVeh(u, (1 - dd / Ru) * e[4] * 40 * blastK(u, e[4]) * (u.ai ? 1.5 : 1)); if (u.ai && pid === myId) G.hm = .2; } } }
    if (e[0] === 's' && (!e[5] || e[5] === 2)) blastPush(e);
    if (e[0] === 's' && !e[5] && out.n && isAuth()) { for (let i = 0; i < 80 && G.fires.length < 14; i++) { const a = rnd() * TAU, b = (rnd() - .3) * 1.6, d = e[4] * (1 + rnd() * .9), x = Math.floor((e[1] + Math.cos(a) * Math.cos(b) * d) / BS), y = Math.floor((e[2] + Math.sin(b) * d) / BS), z = Math.floor((e[3] + Math.sin(a) * Math.cos(b) * d) / BS), m = getB(x, y, z); if (m === 5 || m === 14 || m === 24 || m === 28 || m === 29 || m === 30) { G.fires.push({ x, y, z, t: .5 + rnd(), n: 7 }); i += 30; } } }
    if (out.fuel.length && isAuth()) { const f = out.fuel, n = f.length / 3; for (const k of n > 2 ? [0, n >> 1, n - 1] : [0]) G.chain.push({ t: .14 + G.chain.length * .09, x: (f[k * 3] + .5) * BS, y: (f[k * 3 + 1] + .5) * BS, z: (f[k * 3 + 2] + .5) * BS, r: 4.2 }); }
    return out;
  }
  function hurtMe(d, fx, fz) { if (ME.dead || !G || G.over) return; ME.hp -= d; ME.safe = 0; if (ME.hp <= 0 && G.mode === 'hide' && myRole() === 'h') { G.roles[myId] = 's'; netSend({ t: 'caught' }); toast('You were found! Now you are a seeker'); } FX.kick(d / 40); if (fx !== undefined) { const a = Math.atan2(ME.x - fx, ME.z - fz); ME.vx += Math.sin(a) * d * .12; ME.vz += Math.cos(a) * d * .12; ME.vy += d * .06; } if (ME.hp <= 0) { ME.hp = 0; ME.dead = 2.2; FX.snd('ko'); } }
  // a hit on a rotor, tail or wing (or a tank or boat's engine) wears that part down: 0 fine, 1 gone
  const PARTN = { pR: 'Main rotor', pT: 'Tail', pWL: 'Left wing', pWR: 'Right wing', pE: 'Engine', pG: 'Main gun', pTu: 'Turret ring', pTL: 'Left track', pTR: 'Right track', pWh: 'Wheels', pF: 'Fuel tank' }, PARTK = Object.keys(PARTN);
  // part damage travels with the driver's position, two bits a part, so everyone sees a shot-off barrel or a jammed turret
  const packParts = v => PARTK.reduce((a, k, i) => a + Math.min(3, Math.round((v[k] || 0) * 3)) * Math.pow(4, i), 0);
  const setParts = (v, n) => { n = Math.floor(+n) || 0; for (const k of PARTK) { const q = n % 4; n = Math.floor(n / 4); v[k] = Math.max(v[k] || 0, q / 3); } };
  function partHit(v, x, y, z, amt, cr) { if (!v || v.dead || !(amt > 0)) return; const d = fwd(v.yaw), q = 1 / vq(v, 'sc', 1), f = ((x - v.x) * d[0] + (z - v.z) * d[2]) * q, s = ((x - v.x) * -d[2] + (z - v.z) * d[0]) * q, h = (y - v.y) * q; let p = null;
    // where the hit lands decides what it breaks: the barrel, turret ring, a track, the engine, the cockpit (that hurts
    // whoever sits in it), a rotor, a wing, a wheel or the fuel tank
    let pilot = 0;
    if (v.k === 'tank') { const bd = fwd(v.tur), rx = (x - v.x) * q, rz = (z - v.z) * q, al = rx * bd[0] + rz * bd[2], pp = Math.abs(rx * -bd[2] + rz * bd[0]);
      p = al > 1.9 && pp < .6 && h > 1.6 ? 'pG' : h > 1.9 ? 'pTu' : Math.abs(s) > 1.3 && h < 1.25 ? (s > 0 ? 'pTR' : 'pTL') : f < -1.3 ? 'pE' : 'pTu'; if (p === 'pTu' && Math.random() < .12) pilot = 1; }
    else if (v.k === 'heli') { p = h > 2.7 ? 'pR' : f < -2.4 ? 'pT' : h > 1.9 ? 'pE' : f > 1.0 ? (pilot = 1, null) : 'pE'; }
    else if (v.k === 'jet') { const fw = Math.max(1.3, (FUSW[v.vt] || 1) * 1.05), wh = (WINGY[v.vt] || 1.05) + .9; p = Math.abs(s) > fw && h < wh ? (s > 0 ? 'pWR' : 'pWL') : f < -3 ? (h > 1.7 ? 'pT' : 'pE') : f > 1.6 && h > 1.2 ? (pilot = 1, null) : 'pE'; }
    else if (v.k === 'car') { p = h < .85 && Math.abs(s) > .55 ? 'pWh' : f > 1.2 ? 'pE' : f < -1.4 ? 'pF' : h > 1.0 ? (pilot = 1, null) : 'pE'; }
    else p = f > 0 && h > 1.4 ? (pilot = 1, null) : 'pE';
    if (pilot && v.drv === myId && !(cr && v.k === 'tank')) { hurtMe(Math.min(40, amt * 320)); G.hurtT = .5; if (!(v.ckT > 0)) { v.ckT = 1.2; toast(v.k === 'jet' || v.k === 'heli' ? 'Cockpit hit!' : 'Driver hit!'); } }
    if (p === 'pWh' && v.pWh >= .6) { loseWheel(v, (f > 0 ? 0 : 2) + (s > 0 ? 1 : 0)); v.pWh = .35; }
    if (p === 'pF' && amt > .05 && !v.leak) { v.leak = 1; if (v.drv === myId) toast('Fuel leaking!'); }
    // which side's engines are hurt (a plane pulls toward the dead side)
    if (p === 'pE' && v.k === 'jet') v.pES = cl((v.pES || 0) + amt * cl(s / 3, -1, 1), -1, 1);
    if (!p) return; const b = v[p] || 0; v[p] = Math.min(1, b + amt); v.lastP = PARTN[p]; if (v.drv === myId && b < .5 && v[p] >= .5) { toast(PARTN[p] + ' badly hit!'); FX.snd('ko'); } if (v.drv === myId && b < 1 && v[p] >= 1) toast(PARTN[p] + (p === 'pG' ? ' shot off - cannon dead!' : p === 'pTu' ? ' jammed!' : ' destroyed!')); }
  /* ----- armour: every vehicle is made of materials of a thickness (in mm of steel). A shot's penetration against the
     thickness where it lands, at the angle it lands, decides how much gets through: a tank's front shrugs off bullets
     and rockets but not a cannon shell; its sides, back and roof are thinner; aircraft and cars are thin all over ----- */
  const ARM = { tank: { front: 160, side: 70, rear: 40, top: 30, tfront: 190, tside: 90, gun: 60, track: 60 }, car: { front: 5, side: 4, rear: 4, top: 3 },
    heli: { front: 12, side: 10, rear: 8, top: 8 }, jet: { front: 9, side: 8, rear: 8, top: 7 }, boat: { front: 14, side: 12, rear: 10, top: 8 } };
  const PEN = { shell: 150, hrocket: 55, rocket: 80, torp: 120, bomb: 45, hbomb: 70, mshell: 60, nade: 25, hand: 25, sticky: 90, charge: 200 };
  // VS AI: armour never shrugs a hit off completely, so every gun, shell and bomb does real damage to the AI
  function aiArm(v, am) { if (v.ai && am.k < .7) { am.k = .7; am.kp = Math.max(am.kp || 0, .7); am.bounce = 0; } return am; }
  function armHit(v, x, y, z, dx, dy, dz, pen) {
    const A = ARM[v.k] || ARM.car, ar = vq(v, 'ar', 1), q = 1 / vq(v, 'sc', 1), d = fwd(v.yaw), rx = (x - v.x) * q, rz = (z - v.z) * q, h = (y - v.y) * q, f = rx * d[0] + rz * d[2], sd = rx * -d[2] + rz * d[0];
    let zone, nx, nz, ny = 0;
    if (v.k === 'tank' && h > 1.75) { const t = fwd(v.tur), tf = rx * t[0] + rz * t[2], ts = rx * -t[2] + rz * t[0];
      if (tf > 1.9 && Math.abs(ts) < .6) { zone = 'gun'; nx = -t[2]; nz = t[0]; } else if (dy < -.55) { zone = 'top'; ny = 1; nx = nz = 0; } else if (Math.abs(tf) / 1.4 > Math.abs(ts) / 1.2) { zone = tf > 0 ? 'tfront' : 'rear'; nx = t[0]; nz = t[2]; } else { zone = 'tside'; nx = -t[2]; nz = t[0]; } }
    else if (v.k === 'tank' && h < 1.2 && Math.abs(sd) > 1.3) { zone = 'track'; nx = -d[2]; nz = d[0]; }
    else if (dy < -.6) { zone = 'top'; ny = 1; nx = nz = 0; }
    else if (Math.abs(f) / 2.8 > Math.abs(sd) / 1.8) { zone = f > 0 ? 'front' : 'rear'; nx = d[0]; nz = d[2]; } else { zone = 'side'; nx = -d[2]; nz = d[0]; }
    // weak spots: a tank's lower front plate is thinner, and a shot into its engine bay at the back does more harm
    const low = v.k === 'tank' && zone === 'front' && h < .95, cs = Math.max(.35, Math.abs(dx * nx + dy * ny + dz * nz)), th = A[zone] * ar * (low ? .6 : 1) / cs, k0 = pen >= th ? 1 : Math.max(.03, Math.pow(pen / th, 2));
    const k = k0 * (v.k === 'tank' && zone === 'rear' && k0 > .5 ? 1.4 : 1), kp = zone === 'track' ? Math.min(1, Math.pow(pen / 25, 2)) : k;
    return { k, kp, zone, th, bounce: k0 < .2 && v.k === 'tank' };
  }
  // feedback for the shooter when a shot bounces off armour
  // a blast presses on the thinnest armour it can reach (the sides and roof); a big one still wrecks a tank
  const blastK = (v, r) => { const A = ARM[v.k] || ARM.car, th = (A.side + A.top) / 2 * vq(v, 'ar', 1); return Math.min(1, Math.max(.05, Math.pow(r * 4.5 / th, 1.5))); };
  function armNote(a) { if (a.bounce) { G.bnc = .6; FX.snd('click'); } }
  function hurtVeh(v, d, cr) { if (v.dead) return; if (v.vt === 'sub') { d = subHurt(v, d); if (!(d > 0)) return; } v.hp -= d; if (v.hp > 0 && v.hp < vc(v).hp * .3 && isAir(v)) v.onFire = 1; if ((v.k === 'jet' || v.k === 'heli') && !v.smk && v.hp < vc(v).hp * .45) { v.smk = 1; if (v.k === 'heli') v.pT = Math.max(v.pT || 0, .45); else v[Math.random() < .5 ? 'pWL' : 'pWR'] = Math.max(.45, v.pWL || 0, v.pWR || 0); if (v.drv === myId) toast('Engine smoking!'); } if (v.hp <= 0) killVeh(v, cr); }
  const VMASS0 = { tank: 3, boat: 1.6, heli: 1, jet: 1.2, car: 1.4 }, vmass = v => VMASS0[v.k] * vq(v, 'ms', 1);
  const isAir = v => v.k === 'jet' || v.k === 'heli', engP = v => vc(v).eng || [[0, 1, 0]];
  // half the width of a plane's body (what rams), and how high its wings sit (model units)
  const FUSW = { swing: 2.6, jet: .95, ijet: 1, bjet: 1.2, ajet: 1.6, prop: .8, airliner: 2.1, gship: 1.1, sstrike: .95, drone: .5, glider: .55 }, WINGY = { swing: .62, airliner: 2.0, prop: 1.0, bjet: 1.38, gship: 2.45, glider: 1.65, drone: .7 };
  /* a wing tip clipping a chimney, a wall or the ground, the way it goes in Teardown: the wing cuts a notch out of it and
     snaps off, and the plane, its lift gone on that side, rolls and yaws away and goes down */
  // a plane flying into a building cuts a hole its own shape: a wide slab where the wings go (tilted by its roll) and the tail fin
  function planeHole(v, d, sp) { const R = ramDims(v), sc = vq(v, 'sc', 1), hl = Math.hypot(d[0], d[2]) || 1, ux = d[0] / hl, uz = d[2] / hl, wy = v.y + (WINGY[v.vt] || 1.05) * sc, rl = Math.abs(Math.sin(v.roll || 0)), hh = .7 + rl * R[0] * .85, hw = Math.max(FUSW[v.vt] || 1, R[0] * Math.max(.35, Math.abs(Math.cos(v.roll || 0))));
    const E = Math.min(60000, .5 * vmass(v) * 5 * sp * sp * .3), look = R[3] * 1.2 + 3 + sp * .05;
    submit(['v', v.x + ux * R[3] * .2, wy - hh, v.z + uz * R[3] * .2, ux, uz, hw, wy + hh, look, E, 0]);
    submit(['v', v.x - ux * R[3] * .55, v.y + R[1] + .3, v.z - uz * R[3] * .55, ux, uz, .9 * sc, v.y + R[2], look + R[3] * .7, E * .5, 0]); if (isAuth()) flushEdits(); }
  function wingStrike(v, d, SC) { const R = ramDims(v), FW = (FUSW[v.vt] || 1) * SC, SPN = R[0], sx = -d[2], sz = d[0], wy = (WINGY[v.vt] || 1.05) * SC, cr = Math.cos(v.roll), sr = Math.sin(v.roll), ahd = v.sp / 60;
    for (const [pk, sg] of [['pWL', -1], ['pWR', 1]]) { if ((v[pk] || 0) >= 1) continue;
      for (const f of [.45, .72, 1]) { const dist = FW + (SPN - FW) * f, px = v.x + sx * sg * dist * cr + d[0] * ahd, py = v.y + wy + sg * sr * dist + d[1] * ahd, pz = v.z + sz * sg * dist * cr + d[2] * ahd;
        if (!solidAt(px, py, pz)) continue;
        // a wingtip brushing a wall at a shallow angle: the tip is chipped (less lift that side), the plane is knocked away, and it flies on
        { const hb = wallAhead(v.x, py, v.z, [sx * sg * .55 + d[0] * .84, d[1], sz * sg * .55 + d[2] * .84], dist + 3), into = hb ? -(d[0] * hb.nx + d[1] * hb.ny + d[2] * hb.nz) : 1, hm = hb && MAT[hb.m];
          if (hb && hm && !hm.glass && !hm.weak && into < .42 && f > .6) { v[pk] = Math.min(.9, (v[pk] || 0) + .3); FX.vehCarve(v, px, py, pz, .9 * SC); v.x += hb.nx * 1.2; v.z += hb.nz * 1.2; { const tx = d[0] + hb.nx * (Math.max(0, into) + .2), tz = d[2] + hb.nz * (Math.max(0, into) + .2); v.yaw = Math.atan2(-tx, -tz); ME.yaw = v.yaw; } v.sp *= .92; hurtVeh(v, vc(v).hp * .04, 1); FX.spark(px, py, pz, 10); FX.snd('ram'); v.scr = (v.scr || 0) + 1; if (v.drv === myId) { FX.kick(.6); toast('Wingtip scraped!'); } return false; } }
        const hl = Math.hypot(d[0], d[2]) || 1, E = Math.min(5000, .5 * vmass(v) * v.sp * v.sp * .3);
        submit(['v', px - d[0] / hl * .6, py - .45, pz - d[2] / hl * .6, d[0] / hl, d[2] / hl, Math.min(1.2, .5 + (1 - f) * 1.2), py + .45, 1.8, E, 0]); if (isAuth()) flushEdits();
        v[pk] = 1; hurtVeh(v, vc(v).hp * .12, 1); if (v.dead) return true; v.rr = (v.rr || 0) - sg * 2.6; v.yr = (v.yr || 0) - sg * 1.1; v.sp *= .86; FX.spark(px, py, pz, 10); FX.snd('ram'); if (v.drv === myId) { FX.kick(.9); toast((sg < 0 ? 'Left' : 'Right') + ' wing clipped off!'); } return true; } }
    return false; }
  // a point on a vehicle (model units) in the world, as it is turned now
  const vPt = (v, p) => { const sc = vq(v, 'sc', 1), o = qRot(eulQ(v.pitch, v.yaw, v.roll), p[0] * sc, p[1] * sc, p[2] * sc); return [v.x + o[0], v.y + o[1], v.z + o[2]]; };
  /* a vehicle is destroyed. A tank, car or boat goes up in one blast. An aircraft does not: it breaks where it hits and
     keeps going, rolling and shedding parts, then its engines go one after another and last the fuel in the middle.
     cr: it died crashing into something (else it was shot down, and falls first) */
  /* ----- Leviathan: a 300 m submarine one player drives, everyone else trying to sink it. A heavy shield takes the hits
     first and comes back once it is left alone; behind it thick armour shrugs off almost everything, except near the
     core, which is hidden somewhere different in the hull every match. Eight turrets shoot back on their own ----- */
  const SUBT = [[6, 9.4, -112], [-6, 9.4, -78], [6, 9.4, -44], [0, 25.2, -18], [0, 25.2, 8], [-6, 9.4, 46], [6, 9.4, 84], [-6, 9.4, 118]], SUBSH = 2000;
  function subInit(v) { v.sh = SUBSH; v.shT = 9; v.core = [Math.round((Math.random() - .5) * 10), Math.round(Math.random() * 6 - 1), Math.round((Math.random() - .5) * 240)]; v.turs = SUBT.map(p => ({ p, hp: 200, cd: Math.random() * 2, ay: 0 })); v.subT = 0; }
  // how far a point is from a vehicle's body: for the submarine, from the line down its middle less its girth
  const vDist = (u, x, y, z) => { const c = VEH[u.vt]; if (!c || !c.big) return Math.hypot(u.x - x, u.y + 1 - y, u.z - z); const L = c.rb[3] - 10, f = fwd(u.yaw), rx = x - u.x, rz = z - u.z, a = cl(rx * f[0] + rz * f[2], -L, L), px = rx - f[0] * a, pz = rz - f[2] * a; return Math.max(0, Math.hypot(px, y - u.y - 3, pz) - c.rb[0] * .8); };
  const hitAt = (x, y, z) => { if (G) { G.lh = [x, y, z]; G.lhT = G.t; } };
  // damage to the submarine: shield first; then armour lets through a sliver, except close to the core or a turret
  function subHurt(v, d) { v.shT = 0; v.shF = .35; if (v.sh > 0) { v.sh -= d; if (v.sh >= 0) return 0; d = -v.sh * .5; v.sh = 0; }
    const lh = G.lh && G.t - G.lhT < .15 ? G.lh : null; let k = .15; if (lh && v.core) { const c = vPt(v, v.core); if (Math.hypot(lh[0] - c[0], lh[1] - c[1], lh[2] - c[2]) < 12) k = 2.5; for (const t of v.turs || []) if (t.hp > 0) { const q = vPt(v, t.p); if (Math.hypot(lh[0] - q[0], lh[1] - q[1], lh[2] - q[2]) < 9) { t.hp -= d * 2.5; if (t.hp <= 0) { FX.boom(q[0], q[1], q[2], 2.4, true); if (v.drv === myId) toast('A turret is down'); } } } }
    return d * k; }
  // the turrets: each finds the nearest attacker in range, leads it, and fires; flak at aircraft, shells at the rest
  function subStep(v, dt) { v.shT += dt; if (v.shT > 6 && v.sh < SUBSH) v.sh = Math.min(SUBSH, v.sh + 80 * dt); if (v.shF > 0) v.shF -= dt;
    for (const t of v.turs || []) { if (t.hp <= 0) continue; t.cd -= dt; const P = vPt(v, t.p); let best = null, bd = 1e9;
      for (const u of G.vehs) if (u !== v && !u.dead && u.drv && u.drv !== myId) { const dd = Math.hypot(u.x - P[0], u.y - P[1], u.z - P[2]); if (dd < 240 && dd < bd) { bd = dd; best = { x: u.x, y: u.y + 1.2, z: u.z, e: u.ev || [0, 0, 0], air: isAir(u) && u.air }; } }
      for (const id in OTH) { const o = OTH[id]; if (!Number.isFinite(o.x) || o.v || o.dead) continue; const dd = Math.hypot(o.x - P[0], o.y - P[1], o.z - P[2]); if (dd < 160 && dd < bd) { bd = dd; best = { x: o.x, y: o.y + 1, z: o.z, e: [0, 0, 0], air: false }; } }
      if (!best) continue; const sp = best.air ? 120 : 75, tt = bd / sp, tx = best.x + best.e[0] * tt, ty = best.y + best.e[1] * tt + (best.air ? 0 : tt * tt * 2), tz = best.z + best.e[2] * tt, dir = dirTo(P, [tx, ty, tz]); t.ay = Math.atan2(-dir[0], -dir[2]);
      if (t.cd <= 0) { t.cd = best.air ? .9 : 3.5; const o = [P[0] + dir[0] * 3, P[1] + dir[1] * 3 + .6, P[2] + dir[2] * 3]; launch(best.air ? 'flak' : 'shell', o, [dir[0] + rs(.045), dir[1] + rs(.045), dir[2] + rs(.045)], true).rm = .5; if (Math.random() < .3) FX.snd('cannon'); } }
    v.subT -= dt; if (v.subT <= 0) { v.subT = .25; netSend({ t: 'sub', id: v.id, sh: Math.round(v.sh), tm: (v.turs || []).reduce((a, t, i) => a | (t.hp <= 0 ? 1 << i : 0), 0), core: v.core }); } }
  // the captain's controls: slow to speed up, slow to turn; a deck gun on the bow and a spread of torpedoes
  /* ----- the big ships: a carrier and a battleship. Slow to turn, they stay off the land, and fire exactly where the
     crosshair is. BBT: the battleship's three main turrets (two forward, one aft) ----- */
  const BBT = [[0, 9, -40], [0, 12, -27], [0, 9, 38]];
  // the turning mounts on the decks (model units): BBC the battleship's twin secondaries, BBF its flak; CVC the carrier's deck cannons, CVF its flak
  const BBC = [[-8, 8, -6], [8, 8, -6], [-8, 8, 10], [8, 8, 10]], BBF = [[-8.5, 8, -14], [8.5, 8, -14], [-8.5, 8, 2], [8.5, 8, 2], [-8.5, 8, 18], [8.5, 8, 18], [-3, 11, 21], [3, 11, 21]];
  const CVC = [[-17, 11, 16], [17, 11, 44]], CVF = [[-17, 11, -44], [17, 11, -44], [-17, 11, 62], [17, 11, 62]];
  // fire from the mount nearest the aim point (taking turns between the nearest two); hgt: barrel height above the mount, len: barrel length
  function mountFire(v, ps, ca, hgt, len, k, spr, rm) { let a = null, b = null, da = 1e9, db = 1e9; for (const p of ps) { const w = vPt(v, [p[0], p[1] + hgt, p[2]]), d = Math.hypot(w[0] - ca[0], w[1] - ca[1], w[2] - ca[2]); if (d < da) { b = a; db = da; a = w; da = d; } else if (d < db) { b = w; db = d; } }
    v.mt = -(v.mt || 1); const m = v.mt > 0 || !b ? a : b, dd = dirTo(m, ca), L = len * vq(v, 'sc', 1); const pr = launch(k, [m[0] + dd[0] * L, m[1] + dd[1] * L, m[2] + dd[2] * L], [dd[0] + rs(spr), dd[1] + rs(spr), dd[2] + rs(spr)], true); if (rm) pr.rm = rm; return pr; }
  function bigShip(v, dt, SPD) { const c = vc(v), L = c.rb[3], W = c.rb[0];
    v.sp = lp(v.sp, IN.f * (IN.f < 0 ? 4 : 16) * SPD * (1 - .5 * (v.pE || 0)), Math.min(1, .45 * dt)); v.yaw -= IN.s * .16 * dt * cl(Math.abs(v.sp) / 4, .25, 1); const d = fwd(v.yaw), nx = v.x + d[0] * v.sp * dt, nz = v.z + d[2] * v.sp * dt;
    let ok = nx > 20 && nz > 20 && nx < NX * BS - 20 && nz < NZ * BS - 20; for (const a of [-L, -L / 2, 0, L / 2, L]) for (const o of [-W, W]) if (ok && topAt(nx + d[0] * a - d[2] * o, nz + d[2] * a + d[0] * o, SEA + 3) > SEA - .4) ok = false;
    if (ok) { v.x = nx; v.z = nz; } else { if (Math.abs(v.sp) > 5) hurtVeh(v, Math.abs(v.sp) * 1.5); v.sp *= -.2; }
    v.y = SEA - .55 + Math.sin(G.t * .7 + v.id) * .1; v.pitch = Math.sin(G.t * .5 + v.id) * .008; v.roll = lp(v.roll, -IN.s * .03 * cl(v.sp / 10, 0, 1), dt); v.vx = d[0] * v.sp; v.vz = d[2] * v.sp;
    const ca = farAim(v, 700), t0 = vPt(v, BBT[0]), w0 = dirTo(t0, ca); v.tur = Math.atan2(-w0[0], -w0[2]); v.tp = cl(Math.asin(cl(w0[1], -1, 1)), -.1, .8);
    if (c.gun === 'bb') {
      // a broadside: every main gun fires at the crosshair
      if (IN.fire && v.cd <= 0) { v.cd = 3.2; for (const p of BBT) { const m = vPt(v, [p[0], p[1] + 1.4, p[2]]), dd = dirTo(m, ca), mz = [m[0] + dd[0] * 9, m[1] + dd[1] * 9, m[2] + dd[2] * 9]; for (const k of [-1, 0, 1]) launch('shell', [mz[0] - dd[2] * k * 1.1, mz[1], mz[2] + dd[0] * k * 1.1], [dd[0] + rs(.005), dd[1] + rs(.005), dd[2] + rs(.005)], true).rm = 2.2; } FX.kick(1); FX.snd('cannon'); FX.snd('cannon'); }
      // right button: the flak mounts nearest the target, with the twin secondaries joining in
      if (IN.alt && v.cd2 <= 0) { v.cd2 = .13; mountFire(v, BBF, ca, 1.4, 4.8, 'flak', .012); FX.kick(.15); FX.snd('cannon'); }
      if (IN.alt && v.cd4 <= 0) { v.cd4 = .7; mountFire(v, BBC, ca, 1.3, 7.4, 'shell', .006, .9); FX.snd('cannon'); }
      if (IN.bomb && v.cd3 <= 0) { v.cd3 = 7; for (const s2 of [-.12, 0, .12]) { const td = fwd(v.yaw + s2), o = vPt(v, [0, 0, -L + 6]); launch('torp', [o[0], SEA, o[2]], [td[0], 0, td[2]], true).rm = 1.3; } FX.snd('drop'); }
    } else {
      // the carrier: flak from the deck-edge mounts, the lead spitter, and Space launches you in a fighter
      if (IN.fire && v.cd <= 0) { v.cd = .12; mountFire(v, CVF, ca, 1.4, 4.8, 'flak', .012); FX.kick(.12); FX.snd('cannon'); }
      // right button: the lead spitter, a rotary gun for shooting down aircraft. It spins up, fires explosive rounds from the deck mount nearest the target, and overheats if held too long
      v.oh = Math.max(0, (v.oh || 0) - dt); v.heat = Math.max(0, (v.heat || 0) + (IN.alt && !v.oh ? dt : -dt * .8)); if (v.heat > 5 && !v.oh) { v.oh = 2.2; v.heat = 0; if (v.drv === myId) toast('Lead spitter overheated'); FX.snd('no'); }
      const sf = IN.alt && !v.oh; v.spin = Math.min(1, Math.max(0, (v.spin || 0) + (sf ? 2.5 : -1.5) * dt));
      if (sf && v.spin > .25 && v.cd2 <= 0) { v.cd2 = .055 / v.spin; let mz = null, md = 1e9; for (const p of CVF.concat(CVC)) { const w = vPt(v, [p[0], p[1] + 1.4, p[2]]), dd = Math.hypot(w[0] - ca[0], w[1] - ca[1], w[2] - ca[2]); if (dd < md) { md = dd; mz = w; } }
        const sd = dirTo(mz, ca); v.side = -(v.side || 1); shoot([mz[0] + sd[0] * 2.6 - sd[2] * .3 * v.side, mz[1] + sd[1] * 2.6, mz[2] + sd[2] * 2.6 + sd[0] * .3 * v.side], sd, 9, 1, .006, undefined, 720); if ((v.sn = (v.sn || 0) + 1) % 2) FX.snd('shot'); FX.kick(.1); }
      if (IN.bomb && v.cd3 <= 0 && canSpawn()) { v.cd3 = 3; leaveVeh(false); reqSpawn('jet'); toast('Launched! A fighter off the deck'); } }
  }
  function subDrive(v, dt, aim) { v.sp = lp(v.sp, IN.f * (IN.f < 0 ? 2.5 : 7.5), Math.min(1, .3 * dt)); v.yaw -= IN.s * .07 * dt * cl(Math.abs(v.sp) / 3, .3, 1); const d = fwd(v.yaw), nx = v.x + d[0] * v.sp * dt, nz = v.z + d[2] * v.sp * dt;
    let ok = nx > 20 && nz > 20 && nx < NX * BS - 20 && nz < NZ * BS - 20; for (const a of [-148, -75, 0, 75, 148]) for (const o of [-14, 14]) if (ok && topAt(nx + d[0] * a - d[2] * o, nz + d[2] * a + d[0] * o, SEA + 3) > SEA - .4) ok = false;
    if (ok) { v.x = nx; v.z = nz; } else { if (Math.abs(v.sp) > 3) hurtVeh(v, 5); v.sp *= -.2; }
    v.y = SEA + Math.sin(G.t * .6) * .25; v.pitch = Math.sin(G.t * .4) * .006; v.roll = lp(v.roll, -IN.s * .02, dt); v.vx = d[0] * v.sp; v.vz = d[2] * v.sp;
    // everything the captain fires goes exactly where the crosshair is
    const ca = farAim(v, 700), g = vPt(v, [0, 10.5, -128]), want = dirTo(g, ca); v.tur = Math.atan2(-want[0], -want[2]); v.tp = cl(Math.asin(cl(want[1], -1, 1)), -.3, 1.2); const bd = fwd(v.tur, v.tp);
    // the lead spitter: a heavy rotary gun on top of the sail, explosive rounds as fast as it can spin
    v.oh = Math.max(0, (v.oh || 0) - dt); v.heat = Math.max(0, (v.heat || 0) + (IN.fire && !v.oh ? dt : -dt * .8)); if (v.heat > 4 && !v.oh) { v.oh = 2.5; v.heat = 0; if (v.drv === myId) toast('Lead spitter overheated'); FX.snd('no'); } const sf = IN.fire && !v.oh; v.spin = Math.min(1, Math.max(0, (v.spin || 0) + (sf ? 2.5 : -1.5) * dt)); v.cd3 = (v.cd3 || 0) - dt;
    if (sf && v.spin > .25 && v.cd3 <= 0) { v.cd3 = .06 / v.spin; const mzl = vPt(v, [0, 26.5, -14]), sd = dirTo(mzl, ca); v.side = -(v.side || 1); shoot([mzl[0] + sd[0] * 3 - sd[2] * .4 * v.side, mzl[1] + sd[1] * 3, mzl[2] + sd[2] * 3 + sd[0] * .4 * v.side], sd, 9, 1, .006, undefined, 720); if ((v.sn = (v.sn || 0) + 1) % 2) FX.snd('shot'); FX.kick(.12); }
    if (IN.alt && v.cd <= 0) { v.cd = 1.1; launch('shell', [g[0] + bd[0] * 5, g[1] + bd[1] * 5, g[2] + bd[2] * 5], bd, true).rm = 1.6; FX.kick(.6); FX.snd('cannon'); }
    if (IN.bomb && v.cd2 <= 0) { v.cd2 = 6; for (const s of [-.15, 0, .15]) { const td = fwd(v.yaw + s), o = vPt(v, [0, 0, -140]); launch('torp', [o[0], SEA, o[2]], [td[0], 0, td[2]], true).rm = 1.5; } FX.snd('drop'); }
    subStep(v, dt); }
  function droneBoom(v) { const mine = v.drv === myId; v.dead = 22; v.hp = 0; FX.boom(v.x, v.y + .5, v.z, 6.5); submit(['s', v.x, v.y + .5, v.z, 6.5]); netSend({ t: 'vx', id: v.id, s: [q2(v.x), q2(v.y), q2(v.z), 0, 0, 0, q2(v.yaw)], c: 0 });
    v.drv = 0; v.wk = null; v.x = -3000; v.z = -3000; v.y = -400; if (mine) { ME.veh = null; const h = ME.home || [ME.x, ME.y, ME.z, ME.yaw]; ME.x = h[0]; ME.y = h[1]; ME.z = h[2]; ME.yaw = h[3]; ME.vx = ME.vy = ME.vz = 0; ME.home = null; FX.snd('ko'); toast('Drone detonated'); } }
  function killVeh(v, cr) { if (v.dead) return; if (vc(v).drone) return droneBoom(v); const mine = v.drv === myId, air = isAir(v); v.dead = 22; v.hp = 0; const sp = v.tb ? v.tb.v.slice() : v.k === 'tank' || v.k === 'boat' || v.k === 'car' ? fwd(v.yaw).map(c => c * (v.sp || 0)) : [v.vx || 0, v.vy || 0, v.vz || 0]; v.tb = null; if (v.k === 'jet' && v.air) { if (v.fv) { sp[0] = v.fv[0]; sp[1] = v.fv[1]; sp[2] = v.fv[2]; } else { const d = fwd(v.yaw, v.pitch); sp[0] = d[0] * v.sp; sp[1] = d[1] * v.sp; sp[2] = d[2] * v.sp; } }
    const spd = Math.hypot(sp[0], sp[1], sp[2]), sc = vq(v, 'sc', 1), R = Math.min(6.5, 3.6 + spd * .03 + (v.vt === 'htank' ? 1 : 0)) * Math.sqrt(sc), ac = air ? (cr || !v.air ? 1 : 2) : 0;
    if (ac) FX.air(v, ac === 1 ? 'hit' : 'shot', 0, [v.x, v.y, v.z]); else FX.vehBoom(v);
    startWreck(v, sp, true, ac); if (mine && ac) { const fire = v.onFire || (v.pE || 0) >= .66; G.stat.veh++; leaveVeh(false); ME.wr = { id: v.id, fire, burn: 0 }; ME.hp = Math.min(ME.hp, Math.round(25 + Math.random() * 45)); FX.kick(1); FX.snd('ko'); toast('Crashed! Press E to climb out'); }
    else if (mine) { const live = false; G.stat.veh++; leaveVeh(false); ME.crash = { id: v.id, rt: 0, a: ME.yaw + Math.PI, live, hpL: Math.round(18 + Math.random() * 40), why: spd > 12 ? 'Crashed at ' + Math.round(spd * 3.6) + ' km/h' : v.lastP ? 'Destroyed - last hit: ' + v.lastP : 'Destroyed', n: vc(v).n };
      ME.hp = 0; ME.dead = ac ? 6.5 : 4.5; FX.snd('ko'); if (!online) G.slow = 1.3; }
    v.drv = 0; netSend({ t: 'vx', id: v.id, s: [q2(v.x), q2(v.y), q2(v.z), q2(sp[0]), q2(sp[1]), q2(sp[2]), q2(v.yaw)], c: ac });
    if (vc(v).big) { v.wk.sink = 1; v.wk.vx = v.wk.vz = v.wk.vy = 0; return; }
    if (!ac) { if (R > 6.5) FX.boom(v.x, v.y + 1, v.z, R); submit(['s', v.x, v.y + .8, v.z, R]); return; }
    // the first blast is small: where the nose struck, or the engine that was hit
    if (ac === 2) return; const L = ramDims(v)[3], P = vPt(v, [0, 1.1, -L / sc * .75]), r = Math.min(6.5, 2.1 + spd * .035) * Math.sqrt(sc); FX.boom(P[0], P[1], P[2], r, true); submit(['s', P[0], P[1], P[2], r]); }
  function startWreck(v, sp, own, ac) { const air = isAir(v); ac = ac || 0; v.wk = { vx: sp[0], vy: sp[1] + (air ? 0 : 3), vz: sp[2], sp: air ? (ac === 1 ? .5 : 1.1) : .8, sr: air ? (ac === 1 ? 1.2 : 2.6) : .5, own, hitT: 0, ac, t: 0, gT: ac === 1 ? 0 : -1, nb: 0, q: [], sp0: Math.hypot(sp[0], sp[1], sp[2]) }; v.burn = 1;
    // the booms to come, timed from when it is on the ground: each engine in turn, then the middle
    if (ac) { const E = engP(v), ord = E.map((e, i) => i).slice(ac === 2 ? 1 : 0); for (let i = ord.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ord[i], ord[j]] = [ord[j], ord[i]]; }
      const hl = v.k === 'heli'; let t = hl ? 2.4 + Math.random() * .8 : ac === 1 ? .9 : .5; for (const i of ord) { v.wk.q.push({ t, i, k: 'eng' }); t += (hl ? 1.1 : .5) + Math.random() * .35; } v.wk.q.push({ t: t + (hl ? 1.2 : .6), k: 'mid' }); } }
  // a plane sliding on the ground is ground up by it: its belly is torn away bit by bit, metal and dirt spray out behind, and it digs a furrow
  function shred(v, w, hs, P, dt) { w.shT = (w.shT || 0) - dt; if (w.shT > 0) return; w.shT = .07; FX.air(v, 'shred', hs, P);
    if (w.own && ((w.gw = (w.gw || 0) + 1) & 1) === 0) submit(['s', P[0], P[1] + .1, P[2], Math.min(1.4, .6 + hs * .02), 2]); }
  function wreckBoom(v, b) { const w = v.wk, sc = vq(v, 'sc', 1), p = b.k === 'mid' ? [0, 1.1, 0] : engP(v)[b.i] || [0, 1, 0], P = vPt(v, p); P[1] = Math.max(P[1], topAt(P[0], P[2], P[1] + 1) + .3, SEA - .3);
    const r = b.k === 'mid' ? Math.min(6.2, 3.3 + w.sp0 * .015 + (vc(v).hp >= 600 ? 1.2 : 0)) * Math.sqrt(sc) : 2.7 * Math.sqrt(sc);
    FX.air(v, b.k, b.i, P); if (w.own) { FX.boom(P[0], P[1], P[2], r, true); submit(['s', P[0], P[1], P[2], r]); }
    // still inside when the fuel goes: that is rarely survived, unless it was burning already (then almost never)
    if (b.k === 'mid' && ME.wr && ME.wr.id === v.id) { if (Math.random() < (ME.wr.fire ? .75 : .07)) { ME.wr = null; ME.hp = 0; ME.dead = 4.5; ME.crash = { id: v.id, rt: 0, a: ME.yaw + Math.PI, why: 'The fuel went up with you inside', n: vc(v).n }; FX.snd('ko'); } else { ME.wr.burn = 1; toast('It is burning - get out! (E)'); } } if (b.k === 'mid') { w.vy += 3; w.sr += rs(1.5); } }
  // a wreck keeps going: gravity pulls it down, it smashes through what it hits and loses speed each time; on the ground
  // it bounces and slides, and an aircraft cartwheels, shedding parts, until it comes to rest
  function stepWreck(v, dt) { const w = v.wk; if (!w) return; const air = isAir(v); w.t += dt; if (w.gT >= 0) w.gT += dt;
    if (w.sink) { v.y -= (w.t < 6 ? .6 : 2) * dt; v.roll = lp(v.roll, .35, .15 * dt); v.pitch = lp(v.pitch, -.06, .1 * dt); w.sb = (w.sb || 0) - dt; if (w.sb <= 0 && w.t < 8) { w.sb = .35 + Math.random() * .4; const p = vPt(v, [rs(10), 2 + Math.random() * 8, rs(140)]); FX.boom(p[0], p[1], p[2], 4.5, true); if (w.own) submit(['s', p[0], p[1], p[2], 4]); } if (v.y < SEA - 40) v.wk = null; return; }
    if (w.q.length) { const tt = w.gT >= 0 ? w.gT : w.t > 7 ? 99 : -1; while (w.q.length && tt >= w.q[0].t) wreckBoom(v, w.q.shift()); if (!v.wk) return; }
    // while it waits to blow it keeps coming apart, piece by piece
    if (air && w.gT >= 0 && w.q.length) { w.cT = (w.cT || 0) - dt; if (w.cT <= 0) { w.cT = .3 + Math.random() * .45; FX.air(v, 'crumble'); } }
    // nothing floats: if what it rests on is blown away, it falls again
    if (w.still) { if (topAt(v.x, v.z, v.y + .5) < v.y - .4 && v.y > SEA - 1) { w.still = 0; w.vy = 0; } else { if (!w.q.length) v.wk = null; return; } }
    // from here it is one rigid body: it falls, hits, bounces, cartwheels and slides by the same rule as everything else
    if (!w.B) { const q0 = eulQ(v.pitch, v.yaw, v.roll), spin = air ? qRot(q0, w.sp * .6, rs(.4), -w.sr * .7) : [rs(.6), rs(.4), rs(.6)]; w.B = rbVehBody(v, [w.vx, w.vy, w.vz], spin); w.cvT = 0; }
    const B = w.B, sc = vq(v, 'sc', 1); w.hitT -= dt; w.cvT -= dt; if (w.phT > 0) w.phT -= dt;
    // a wall in the way: it smashes through what its energy pays for, the same as driving into it
    { const hs = Math.hypot(B.v[0], B.v[2]); if (hs > 3 && solidAt(B.p[0] + B.v[0] * dt * 2, B.p[1], B.p[2] + B.v[2] * dt * 2)) { if (w.own) { if (air && v.k === 'jet' && hs > 8 && !(w.phT > 0)) { w.phT = .12; planeHole(v, [B.v[0] / hs, 0, B.v[2] / hs], hs); } const r = ramStep(v, B.v[0] / hs, B.v[2] / hs, hs, dt, 0); if (!r.stop && r.n) { const k = Math.max(.5, Math.abs(r.sp) / hs); B.v[0] *= k; B.v[2] *= k; } } if (air && w.nb < 6 && hs > 8) { w.nb++; FX.air(v, 'bounce', w.nb, B.p.slice()); } } }
    const onHit = (P, n, sn, st, k) => {
      if (w.gT < 0) { w.gT = 0; if (air) { FX.air(v, 'hit', 0, P); if (w.own) { const r = 2.2 * Math.sqrt(sc); FX.boom(P[0], P[1] + .5, P[2], r, true); submit(['s', P[0], P[1] + .5, P[2], r]); } } }
      // a hard touch breaks the ground or wall there, and dents the vehicle where it struck
      if (sn > 4.5 && w.own && w.hitT <= 0) { w.hitT = .13; submit(['s', P[0] - n[0] * .25, P[1] - n[1] * .25, P[2] - n[2] * .25, Math.min(2.6, (air ? .7 : .45) + sn * .055) * Math.sqrt(sc), 2]); }
      if (sn > 3 && w.cvT <= 0) { w.cvT = .09; FX.vehCarve(v, P[0], P[1], P[2], Math.min(1.3, .3 + sn * .05) * sc); if (sn > 7) FX.snd('ram'); }
      // an aircraft loses the part that took the blow
      if (air && sn > 5.5) { const lp = B.pts; const part = rbPart(v, lp[k], lp[k + 1] + B.hc, lp[k + 2]); if (part && FX.tear && FX.tear(v, part, B.v)) B.pts = rbVehPts(v, B.hc); }
      // dragged along the ground it is ground up, a furrow behind it
      if (air && st > 3 && n[1] > .5) shred(v, w, st, P, dt); };
    rbStep(B, B.pts, dt, onHit); rbToVeh(v, B); w.vx = B.v[0]; w.vy = B.v[1]; w.vz = B.v[2];
    if (B.rest > .5 || w.t > 30) { w.still = 1; w.vx = w.vy = w.vz = 0; B.v = [0, 0, 0]; B.w = [0, 0, 0]; if (!w.q.length) v.wk = null; } }

  function resetVeh(v) { const p = v.pad; for (const k of PARTK.concat(['burn', 'smk', 'leak', 'dis', 'wk', 'lastP', 'bombs', 'vy', 'tb', 'flip', 'svy', 'ppv', 'rpv', 'lw', 'ly', 'lsp', 'rollT', 'netT', 'onFire', 'rr', 'yr', 'sl', 'sd', 'rBoom', 'rk', 'rkT', 'mb', 'mbT', 'fv', 'stall', 'stT'])) delete v[k]; Object.assign(v, mkVeh(v.id - 1, p)); }
  function enterVeh(v) { v.fv = null; if (v.drv || v.dead) return; if (vc(v).drone) ME.home = [ME.x, ME.y, ME.z, ME.yaw]; v.drv = myId; ME.veh = v; v.tur = ME.yaw; if (v.k !== 'heli') ME.yaw = v.yaw; ME.pitch = v.k === 'jet' ? 0 : -.15; FX.snd('enter'); }
  // out of a wreck: you crawl out beside it
  function climbOut() { const w = ME.wr && G.vehs[ME.wr.id - 1]; ME.wr = null; if (!w) return; const a = Math.random() * TAU; let px = w.x + Math.cos(a) * 4, pz = w.z + Math.sin(a) * 4; if (solidAt(px, w.y + 1, pz)) { px = w.x; pz = w.z; } ME.x = px; ME.z = pz; ME.y = Math.max(topAt(px, pz, w.y + 3), SEA) + .05; ME.vx = ME.vy = ME.vz = 0; ME.fuel = 2.2; FX.snd('enter'); }
  function leaveVeh(thrown) { const v = ME.veh; if (!v) return; if (vc(v).drone && !v.dead) return droneBoom(v); ME.veh = null; v.drv = 0; const side = fwd(v.yaw + Math.PI / 2); ME.x = v.x + side[0] * 2.6; ME.z = v.z + side[2] * 2.6; ME.y = Math.max(v.y + (thrown ? 2 : .3), topAt(ME.x, ME.z, v.y + 2.5) + .05);
    // off a big ship: onto its deck, not into the sea
    if (VEH[v.vt] && VEH[v.vt].big) { const c = VEH[v.vt], f = fwd(v.yaw); ME.x = v.x + side[0] * c.rb[0] * .45 + f[0] * 4; ME.z = v.z + side[2] * c.rb[0] * .45 + f[2] * 4; ME.y = v.y + c.rb[2] + .05; }
    ME.vx = v.vx * .5; ME.vz = v.vz * .5; ME.vy = thrown ? 7 : 0; ME.fuel = 2.2; netSend({ t: 'vl', id: v.id, s: vehState(v) }); }
  const vehState = v => [q2(v.x), q2(v.y), q2(v.z), q2(v.yaw), q2(v.pitch), q2(v.roll), q2(v.tur), q2(v.tp), Math.round(v.hp), v.air ? 1 : 0, q2(v.sp), packParts(v), v.lw || 0];
  /* ----- shooting ----- */
  // shots against other players on foot: a body (a column from the feet to the shoulders) and a head; head hits count double
  function hitPlayer(ox, oy, oz, dx, dy, dz, max) { let best = null; const myT = G.mode === 'team' ? roster.findIndex(r => r.id == myId) % 2 : -1;
    for (const id in OTH) { const o = OTH[id]; if (!Number.isFinite(o.x) || o.v || o.dead) continue; if (myT >= 0 && roster.findIndex(r => r.id == id) % 2 === myT) continue;
      const tx = o.x - ox, tz = o.z - oz, tt = tx * dx + tz * dz, hd = Math.hypot(dx, dz) || 1e-6, t = tt / (hd * hd); if (t < 0 || t > max) continue; const px = ox + dx * t, pz = oz + dz * t, py = oy + dy * t, side = Math.hypot(px - o.x, pz - o.z);
      const head = Math.hypot(side, py - (o.y + 1.72)) < .3, body = side < .42 && py > o.y && py < o.y + 1.55; if ((head || body) && (!best || t < best.t)) best = { id: +id || id, t, head, x: px, y: py, z: pz }; }
    return best; }
  function shoot(o, d, pow, pierce, spr, tk, rng) { const RG = rng || 260;
    let dx = d[0], dy = d[1], dz = d[2]; if (spr) { dx += (rnd() - .5) * 2 * spr; dy += (rnd() - .5) * 2 * spr; dz += (rnd() - .5) * 2 * spr; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; }
    let ox = o[0], oy = o[1], oz = o[2], end = null;
    for (let n = 0; n < (pierce || 1); n++) { const h = ray(ox, oy, oz, dx, dy, dz, RG), hv = FX.shotVeh ? FX.shotVeh(ox, oy, oz, dx, dy, dz, h ? Math.hypot(h.px - ox, h.py - oy, h.pz - oz) : RG, ME.veh) : null;
      { const bd = Math.min(h ? Math.hypot(h.px - ox, h.py - oy, h.pz - oz) : RG, hv ? Math.hypot(hv.x - ox, hv.y - oy, hv.z - oz) : RG), hp = online && n === 0 ? hitPlayer(ox, oy, oz, dx, dy, dz, bd) : null;
        if (hp) { const dmg = Math.min(150, pow * 1.5 * (hp.head ? 2 : 1)); netSend({ t: 'ph', to: hp.id, d: q2(dmg), h: hp.head ? 1 : 0, fx: q2(ox), fz: q2(oz) }); G.hm = .25; G.hmH = hp.head; FX.hit({ px: hp.x, py: hp.y, pz: hp.z, nx: -dx, ny: -dy, nz: -dz, y: 0 }, 1); FX.snd('click'); end = [hp.x, hp.y, hp.z]; break; } }
      if (hv) { const am = aiArm(hv.v, armHit(hv.v, hv.x, hv.y, hv.z, dx, dy, dz, Math.min(60, pow * 3))), r2 = Math.min(.95, (.16 + pow * .012) * (hv.v.k === 'jet' || hv.v.k === 'heli' ? 1.7 : 1) * (ME.veh ? 1.35 : 1) * Math.sqrt(am.k)) * (hv.v.dead ? 2.6 : 1), dmg = pow * .7 * am.k * (hv.v.ai ? 2.2 : 1); armNote(am); if (hv.v.ai && !hv.v.dead) G.hm = .2; FX.vehCarve(hv.v, hv.x, hv.y, hv.z, r2); partHit(hv.v, hv.x, hv.y, hv.z, pow * .012 * am.kp); FX.hit({ px: hv.x, py: hv.y, pz: hv.z, nx: -dx, ny: -dy, nz: -dz, y: 0 }, 0); if (isAuth()) hitAt(hv.x, hv.y, hv.z); hurtVeh(hv.v, dmg); netSend({ t: 'vh', id: hv.v.id, x: q2(hv.x), y: q2(hv.y), z: q2(hv.z), r: r2, d: q2(dmg) }); if (am.bounce) { end = [hv.x, hv.y, hv.z]; break; } end = [hv.x, hv.y, hv.z]; if (n + 1 >= (pierce || 1)) break; ox = hv.x + dx * .8; oy = hv.y + dy * .8; oz = hv.z + dz * .8; continue; } if (!h) { if (!end) end = [ox + dx * 140, oy + dy * 140, oz + dz * 140]; break; } end = [h.px, h.py, h.pz]; if (h.py < SEA && h.m < 5) { FX.splash(h.px, SEA, h.pz, .5); break; } submit(['b', h.x, h.y, h.z, pow, h.sub | 0]); if (pow >= 9 && ME.veh && (ME.veh.vt === 'ajet' || vc(ME.veh).big)) { const er = vc(ME.veh).big ? .95 : .8; submit(['s', h.px, h.py, h.pz, er, 2]); FX.boom(h.px, h.py, h.pz, er * .9, false); } FX.hit(h); ox = h.px + dx * .56; oy = h.py + dy * .56; oz = h.pz + dz * .56; }
    FX.tracer(o, end, tk); if (online && end) { trQ.push([q2(o[0]), q2(o[1]), q2(o[2]), q2(end[0]), q2(end[1]), q2(end[2]), tk || 3]); if (trQ.length > 8) flushTr(); }
  }
  let trQ = []; function flushTr() { if (trQ.length) { netSend({ t: 'tr', L: trQ }); trQ = []; } }
  let LTG = 0;
  function launch(k, o, d, own, add) { const P = PROJ[k], p = { tg: LTG, k, x: o[0], y: o[1], z: o[2], vx: d[0] * P.sp + (add ? add[0] : 0), vy: d[1] * P.sp + (add ? add[1] : 0), vz: d[2] * P.sp + (add ? add[2] : 0), t: 0, own, fuse: P.fuse || 0, stuck: 0 };
    p.src = own && ME.veh ? ME.veh.id : 0; G.projs.push(p); if (own) netSend({ t: 'f', k, src: p.src, tg: p.tg || 0, o: [q2(p.x), q2(p.y), q2(p.z)], v: [q2(p.vx), q2(p.vy), q2(p.vz)] }); return p; }
  function popProj(p) { p.gone = 1; if (!p.own) return; const r = PROJ[p.k].r * (p.rm || 1);
    // the stealth bomber's one bomb: a huge blast in the middle and a ring of blasts round it
    if (p.k === 'mega') { const y = Math.max(p.y, .6); FX.boom(p.x, y, p.z, 22, true); submit(['s', p.x, y, p.z, 15]); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = p.x + Math.cos(a) * 13, z = p.z + Math.sin(a) * 13; MEGAQ.push(['s', x, Math.max(topAt(x, z, y + 6), y - 2) + .5, z, 8]); } FX.kick(1); return; } if (p.y < SEA + .2 && !solidAt(p.x, p.y - .3, p.z)) FX.splash(p.x, SEA, p.z, r * .5); myBoom(p.x, Math.max(p.y, .6), p.z, r); }
  // the giant bomb's ring of blasts goes off over the next few frames (two a frame), not all in one, so it never hitches
  const MEGAQ = [];
  function stepProj(p, dt) {
    const P = PROJ[p.k]; p.t += dt;
    if (p.fuse) { p.fuse -= dt; if (p.fuse <= 0) return popProj(p); }
    if (p.stuck) return;
    if (p.t > (P.life || 20) * (p.tg ? 2.5 : 1)) { if (P.burst) return popProj(p); p.gone = 1; return; }
    if (P.prox && p.own && p.t > .12) for (const u of G.vehs) if (!u.dead && isAir(u) && u.id !== p.src && Math.hypot(u.x - p.x, u.y + 1.2 - p.y, u.z - p.z) < P.prox * Math.sqrt(vq(u, 'sc', 1))) return popProj(p);
    // a locked missile steers for its target (never a stealth bomber), turning at most 2.6 rad a second, and goes off close by
    if (p.tg) { const u = G.vehs[p.tg - 1]; if (!u || u.dead || vc(u).stealth) p.tg = 0; else { const sp = Math.min(120, (Math.hypot(p.vx, p.vy, p.vz) || 1) + 45 * dt), ev = u.ev || [u.vx || 0, u.vy || 0, u.vz || 0], dl = Math.hypot(u.x - p.x, u.y + 1.2 - p.y, u.z - p.z), tl = Math.min(1.2, dl / sp), tx = u.x + ev[0] * tl - p.x, ty = u.y + 1.2 + (ev[1] || 0) * tl - p.y, tz = u.z + ev[2] * tl - p.z, tn = Math.hypot(tx, ty, tz) || 1, k = Math.min(1, 2.6 * dt);
      let nx = p.vx / sp + (tx / tn - p.vx / sp) * k, ny = p.vy / sp + (ty / tn - p.vy / sp) * k, nz = p.vz / sp + (tz / tn - p.vz / sp) * k; const nl = Math.hypot(nx, ny, nz) || 1; p.vx = nx / nl * sp; p.vy = ny / nl * sp; p.vz = nz / nl * sp; if (dl < 4.5 && p.own) { const dm = 95 * (p.rm || 1), hx = u.x, hy = u.y + 1.2, hz = u.z; FX.vehCarve(u, hx, hy, hz, .9); partHit(u, hx, hy, hz, dm * .017); if (u.drv === myId || (!u.drv && isAuth())) hurtVeh(u, dm); netSend({ t: 'vh', id: u.id, x: q2(hx), y: q2(hy), z: q2(hz), r: .9, d: dm }); return popProj(p); } } }
    p.vy -= P.g * dt; if (P.water) { p.y = SEA - .15; p.vy = 0; }
    const sp = Math.hypot(p.vx, p.vy, p.vz); if (sp < .01) return;
    const dx = p.vx / sp, dy = p.vy / sp, dz = p.vz / sp, h = ray(p.x, p.y, p.z, dx, dy, dz, sp * dt + .05);
    // VS AI: a shell, rocket or bomb that passes right by an AI vehicle counts as a hit (a proximity fuse), so near misses still land
    if (p.own && G.ai && !P.water && p.t > .04) for (const u of G.ai.list) { if (u.dead) continue; const rr = (u.k === 'jet' || u.k === 'heli' ? 4.2 : 3.4) * vq(u, 'sc', 1), cx = u.x, cy = u.y + 1.2, cz = u.z, sx = p.vx * dt, sy = p.vy * dt, sz = p.vz * dt;
      const tt = Math.max(0, Math.min(1, ((cx - p.x) * sx + (cy - p.y) * sy + (cz - p.z) * sz) / (sx * sx + sy * sy + sz * sz || 1))), qx = p.x + sx * tt, qy = p.y + sy * tt, qz = p.z + sz * tt;
      if (Math.hypot(qx - cx, qy - cy, qz - cz) < rr) { p.x = qx; p.y = qy; p.z = qz; const am = aiArm(u, armHit(u, qx, qy, qz, dx, dy, dz, (PEN[p.k] || 40) * Math.sqrt(p.rm || 1))), dd = (P.dh || P.r) * 30 * (p.rm || 1) * am.k * 1.6;
        FX.vehCarve(u, qx, qy, qz, Math.min(1.6, (P.dh || P.r) * .38)); hurtVeh(u, dd); partHit(u, qx, qy, qz, (P.dh || P.r) * .2 * am.kp); if (!u.dead) G.hm = .2; return popProj(p); } }
    if (!P.water && FX.shotVeh && p.t > .04) { const skip = p.src ? G.vehs[p.src - 1] : null, hv = FX.shotVeh(p.x, p.y, p.z, dx, dy, dz, h ? Math.hypot(h.px - p.x, h.py - p.y, h.pz - p.z) : sp * dt + .3, skip);
      if (hv) { p.x = hv.x - dx * .2; p.y = hv.y - dy * .2; p.z = hv.z - dz * .2; const am = aiArm(hv.v, armHit(hv.v, hv.x, hv.y, hv.z, dx, dy, dz, (PEN[p.k] || 40) * Math.sqrt(p.rm || 1))); FX.vehCarve(hv.v, hv.x, hv.y, hv.z, Math.min(1.6, (P.dh || P.r) * .38 * Math.sqrt(hv.v.k === 'tank' ? Math.max(.45, am.k) : am.k) * (hv.v.k === 'tank' ? 1.3 : 1))); if (p.own) { armNote(am); const dd = (P.dh || P.r) * 30 * (p.rm || 1) * am.k * (hv.v.ai ? 1.6 : 1); if (hv.v.ai && !hv.v.dead) G.hm = .2; if (!hv.v.drv && isAuth()) hitAt(hv.x, hv.y, hv.z); hurtVeh(hv.v, dd); partHit(hv.v, hv.x, hv.y, hv.z, (P.dh || P.r) * .2 * am.kp); netSend({ t: 'vd', id: hv.v.id, d: q2(Math.min(299, dd)), x: q2(hv.x), y: q2(hv.y), z: q2(hv.z), px: q2(dx * (P.dh || P.r) * 1.5), pz: q2(dz * (P.dh || P.r) * 1.5) }); } return popProj(p); } }
    if (!h) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!P.water && !P.bounce && !P.stick && p.y < SEA && p.vy < 0 && !solidAt(p.x, p.y, p.z)) { p.y = SEA; popProj(p); } return; }
    p.x = h.px + h.nx * .06; p.y = h.py + h.ny * .06; p.z = h.pz + h.nz * .06;
    if (P.stick) { p.stuck = 1; p.vx = p.vy = p.vz = 0; FX.snd('stick'); }
    else if (P.bounce) { const dn = p.vx * h.nx + p.vy * h.ny + p.vz * h.nz; p.vx = (p.vx - 2 * dn * h.nx) * .45; p.vy = (p.vy - 2 * dn * h.ny) * .45; p.vz = (p.vz - 2 * dn * h.nz) * .45; if (Math.hypot(p.vx, p.vy, p.vz) < 1.2 && h.ny > 0) { p.vx = p.vy = p.vz = 0; p.stuck = 1; } }
    else popProj(p);
  }
  const eye = () => [ME.x, ME.y + 1.6, ME.z];
  // where the crosshair really points: from the camera, to the first block (or far away)
  /* the camera behind a vehicle. On the ground (tanks, cars, boats) it never drops below the top of the vehicle: looking up
     it pans up and comes in closer, so the hull never fills the view; looking down it rises for a view over the top */
  function vehCam(v) { const c = vc(v), gv = v.k === 'tank' || v.k === 'car' || v.k === 'boat', up = gv ? Math.max(0, ME.pitch) : 0, d = fwd(ME.yaw, ME.pitch), dist = c.cam * (1 - .4 * Math.min(1, up / 1.1)), pvy = v.y + c.ch + up * 1.6;
    const px = v.x - d[0] * dist, pz = v.z - d[2] * dist; let py = pvy - d[1] * dist; if (gv) py = Math.max(py, v.y + c.ch * .85 + up * .8); py = Math.max(py, topAt(px, pz, py + 2) + .6, SEA + .5); return [px, py, pz, dist]; }
  // where the crosshair is, far out: the first block or vehicle under it, up to max metres (the big ships shoot exactly there)
  function farAim(v, max) { const q = vehCam(v), d = fwd(ME.yaw, ME.pitch), st = q[3] * .8, ox = q[0] + d[0] * st, oy = q[1] + d[1] * st, oz = q[2] + d[2] * st, h = ray(ox, oy, oz, d[0], d[1], d[2], max); let best = h ? Math.hypot(h.px - ox, h.py - oy, h.pz - oz) : max;
    const hv = FX.shotVeh ? FX.shotVeh(ox, oy, oz, d[0], d[1], d[2], best, v) : null; if (hv && hv.d < best) best = hv.d; if (!h && !hv && d[1] < -.002) best = Math.min(best, (oy - SEA) / -d[1]); return [ox + d[0] * best, oy + d[1] * best, oz + d[2] * best]; }
  function aimPoint() { const v = ME.veh, d = fwd(ME.yaw, ME.pitch); let o = eye(), st = 0; if (v) { const q = vehCam(v); o = q; st = q[3] * .8; } const h = ray(o[0] + d[0] * st, o[1] + d[1] * st, o[2] + d[2] * st, d[0], d[1], d[2], 300); return h ? [h.px, h.py, h.pz] : [o[0] + d[0] * 300, o[1] + d[1] * 300, o[2] + d[2] * 300]; }
  const dirTo = (o, t) => { const dx = t[0] - o[0], dy = t[1] - o[1], dz = t[2] - o[2], l = Math.hypot(dx, dy, dz) || 1; return [dx / l, dy / l, dz / l]; };
  function footWeapons(dt) {
    const k = curW(), w = WPN[k], o = eye(), d = fwd(ME.yaw, ME.pitch); ME.cd -= dt; ME.gcd -= dt;
    if (w.beam) { if (IN.fire && ME.heat < 1 && !ME.over) { ME.heat += dt * .3; ME.bt = (ME.bt || 0) - dt; const h = ray(o[0], o[1], o[2], d[0], d[1], d[2], 45), e = h ? [h.px, h.py, h.pz] : [o[0] + d[0] * 45, o[1] + d[1] * 45, o[2] + d[2] * 45];
        FX.beam(FX.muzzle() || [o[0] + d[0] * .7, o[1] - .25, o[2] + d[2] * .7], e, 0, .06); if (h && ME.bt <= 0) { ME.bt = .05; submit(['c', h.px - d[0] * .2, h.py - d[1] * .2, h.pz - d[2] * .2, h.px + d[0] * 1.6, h.py + d[1] * 1.6, h.pz + d[2] * 1.6, .62 * (1 + .1 * lvl(k))]); FX.hit(h, 1); FX.hit(h, 1); }
        if (ME.heat >= 1) ME.over = 1; } else { ME.heat = Math.max(0, ME.heat - dt * .45); if (ME.heat < .3) ME.over = 0; } return; }
    ME.heat = Math.max(0, ME.heat - dt * .45);
    if (w.lance) { if (IN.fire && ME.cd <= 0) { ME.chg += dt / 1.4; FX.snd('chg', ME.chg); if (FX.glowAt) FX.glowAt('#b07cff', .6 + ME.chg * 2.4); if (ME.chg >= 1) { ME.chg = 0; ME.cd = w.rate; const a = [o[0] + d[0] * 1.6, o[1] + d[1] * 1.6, o[2] + d[2] * 1.6], b = [o[0] + d[0] * 75, o[1] + d[1] * 75, o[2] + d[2] * 75]; FX.beam(a, b, 1, .55); FX.kick(1.2); FX.snd('lance'); submit(['c', a[0], a[1], a[2], b[0], b[1], b[2], 1.5 * (1 + .12 * lvl(k))]); } } else ME.chg = Math.max(0, ME.chg - dt * 2); return; }
    if (!IN.fire || ME.cd > 0) return; ME.cd = w.rate;
    if (w.call) { const t = aimPoint(); G.calls.push({ k: w.call, x: t[0], y: t[1], z: t[2], t: w.call === 'orbital' ? 3 : 1.4, n: 5 + lvl(k), rm: 1 + .12 * lvl(k) }); FX.mark(t[0], t[1], t[2], w.call === 'orbital' ? 3 : 1.4, w.call === 'orbital' ? 7 : 5); FX.snd('call'); return; }
    if (w.proj) { const mz = FX.muzzle(); if (mz) FX.mflash(mz, { sticky: '#9cff5a', rocket: '#ffb060', glaunch: '#ff8a2e', charge: '#ffe14a' }[w.proj] || '#ffc66a', w.proj === 'rocket' ? 2.2 : 1.5); launch(w.proj, mz || [o[0] + d[0] * .8, o[1] - .15 + d[1] * .8, o[2] + d[2] * .8], d, true, [ME.vx * .5, ME.vy * .3 + (w.proj === 'rocket' ? 0 : 2), ME.vz * .5]).rm = 1 + .12 * lvl(k); FX.kick(.5); FX.snd('launch'); return; }
    for (let n = 0; n < (w.pel || 1); n++) shoot(o, d, w.pow * (1 + .3 * lvl(k)), w.pierce, w.spr, w.tk); FX.kick(w.pel || w.pierce ? .7 : .16); FX.snd(k === 'shotgun' || k === 'sniper' ? 'bang' : 'shot');
  }
  function throwNade() { if (ME.gcd > 0 || ME.veh || ME.dead) return; ME.gcd = 1.1; const d = fwd(ME.yaw, ME.pitch + .12), o = eye(); launch('hand', [o[0] + d[0] * .6, o[1], o[2] + d[2] * .6], d, true, [ME.vx, ME.vy * .5, ME.vz]); FX.snd('throw'); }
  function popStickies() { let n = 0; for (const p of G.projs) if (p.own && p.k === 'sticky' && p.stuck && !p.fuse) p.fuse = .05 + .09 * n++; if (n) FX.snd('click'); }
  function stepCalls(dt) { for (const c of G.calls) { c.t -= dt; if (c.t > 0) continue;
      if (c.k === 'orbital') { c.n = 0; FX.beam([c.x, 96, c.z], [c.x, c.y - 2, c.z], 2, 1.1); FX.snd('orbital'); submit(['c', c.x, Math.min(47, c.y + 30), c.z, c.x, c.y - 3, c.z, 2.4 * c.rm]); myBoom(c.x, c.y, c.z, 7 * c.rm); }
      else { c.n--; c.t = .3; const a = rnd() * TAU, r = rnd() * 4.5; launch('mshell', [c.x + Math.cos(a) * r, 90, c.z + Math.sin(a) * r], [0, 0, 0], true, [0, -30, 0]); } }
    G.calls = G.calls.filter(c => c.n > 0); }
  /* ----- on foot ----- */
  const hitBox = (x, y, z) => { for (let k = 0; k < 4; k++) { const yy = y + (k === 0 ? .05 : k === 1 ? .6 : k === 2 ? 1.15 : 1.7); if (solidAt(x - .3, yy, z - .3) || solidAt(x + .3, yy, z - .3) || solidAt(x - .3, yy, z + .3) || solidAt(x + .3, yy, z + .3)) return true; } return false; };
  function stepMe(dt) { if (PLC) { if (ME.veh || ME.dead) PLC = null; else { plcStep(); IN.fire = IN.alt = IN.jump = 0; } }
    const f = fwd(ME.yaw), sp = IN.sprint ? 7.6 : 5.2, swim = ME.y < SEA - 1.05, tvx = (f[0] * IN.f - f[2] * IN.s) * sp * (swim ? .6 : 1), tvz = (f[2] * IN.f + f[0] * IN.s) * sp * (swim ? .6 : 1), k = Math.min(1, (ME.gnd ? 12 : 2.5) * dt);
    ME.vx += (tvx - ME.vx) * k; ME.vz += (tvz - ME.vz) * k;
    if (IN.jump && ME.gnd) { ME.vy = 6.4; ME.gnd = false; ME.jt = .25; } else if (IN.jump && !ME.gnd && ME.fuel > 0 && !(ME.jt > 0)) { ME.vy = Math.min(7.5, ME.vy + 30 * dt); ME.fuel -= dt; ME.jet = 1; } else ME.jet = 0;
    if (ME.jt > 0 && !IN.jump) ME.jt = 0; else if (ME.jt > 0) ME.jt -= dt;
    if (ME.gnd) ME.fuel = Math.min(2.2, ME.fuel + dt * 1.3);
    ME.vy -= 18 * dt; if (ME.vy < -40) ME.vy = -40;
    if (hitBox(ME.x, ME.y, ME.z)) { ME.y += .5; ME.vy = 0; return; }
    let nx = ME.x + ME.vx * dt, nz = ME.z + ME.vz * dt;
    if (hitBox(nx, ME.y, ME.z)) { if (ME.gnd && !hitBox(nx, ME.y + .55, ME.z)) ME.y += .55; else { nx = ME.x; ME.vx = 0; } }
    if (hitBox(nx, ME.y, nz)) { if (ME.gnd && !hitBox(nx, ME.y + .55, nz)) ME.y += .55; else { nz = ME.z; ME.vz = 0; } }
    ME.x = cl(nx, 1, NX * BS - 1); ME.z = cl(nz, 1, NZ * BS - 1);
    const ny = ME.y + ME.vy * dt, feet = y => solidAt(ME.x - .3, y, ME.z - .3) || solidAt(ME.x + .3, y, ME.z - .3) || solidAt(ME.x - .3, y, ME.z + .3) || solidAt(ME.x + .3, y, ME.z + .3);
    if (ME.vy <= 0 && feet(ny - .001)) { ME.y = Math.max(ny, (Math.floor((ny - .001) / BS) + 1) * BS); ME.vy = 0; ME.gnd = true; }
    else if (ME.vy > 0 && hitBox(ME.x, ny, ME.z)) { ME.vy = 0; ME.gnd = false; }
    else { ME.y = ny; ME.gnd = false; }
    if (ME.y < SEA - 1.1) { ME.y = SEA - 1.1; if (ME.vy < 0) ME.vy = 0; ME.gnd = true; }
    vehMe(dt);
  }
  /* vehicles are solid to people: you stand on them (and ride along when they move), bump off their sides, and shove the
     light ones when they are empty. Someone else's shove goes through the host, who moves the vehicle for everyone */
  function vehMe(dt) { let on = null;
    for (const v of G.vehs) { const big = vc(v).big, reach = big ? vc(v).rb[3] + 9 : 9; if (v.dead || v === ME.veh || Math.abs(v.x - ME.x) > reach || Math.abs(v.z - ME.z) > reach) continue;
      const R = ramDims(v), BX = vBoxes(v), fit = BX.length > 1 || !!VSHAPE[v.vt], d = fwd(v.yaw); for (const B of BX) {
      const hw = B.hw + .3, L = B.hl + .3, top = big || fit ? B.h : R[2] * (v.k === 'heli' ? .75 : v.k === 'jet' ? .6 : .85), rx = ME.x - B.x, rz = ME.z - B.z, lf = rx * d[0] + rz * d[2], ls = rx * -d[2] + rz * d[0];
      if (Math.abs(lf) > L || Math.abs(ls) > hw || ME.y > v.y + top + .05 || ME.y + 1.75 < v.y + .15 || v.flip || Math.abs(v.roll) > .9) continue;
      if (ME.vy <= .5 && ME.y > v.y + top - .6) { ME.y = v.y + top; if (ME.vy < 0) ME.vy = 0; ME.gnd = true; on = v; continue; }
      const ox = hw - Math.abs(ls), oz = L - Math.abs(lf); let nx, nz; if (ox < oz) { const sg = Math.sign(ls) || 1; nx = -d[2] * sg; nz = d[0] * sg; ME.x += nx * ox; ME.z += nz * ox; } else { const sg = Math.sign(lf) || 1; nx = d[0] * sg; nz = d[2] * sg; ME.x += nx * oz; ME.z += nz * oz; }
      const into = -(ME.vx * nx + ME.vz * nz); if (into > 0) { ME.vx += nx * into; ME.vz += nz * into; }
      if (!v.drv && (v.k === 'car' || v.k === 'boat') && !big && into > .8) { const k = 2.5 / vmass(v) * dt, mx = -nx * k * into / 4, mz = -nz * k * into / 4; if (isAuth()) shoveVeh(v, mx, mz); else { v.pushA = v.pushA || [0, 0]; v.pushA[0] += mx; v.pushA[1] += mz; } } } }
    // riding: carried along by what you stand on
    if (on && ME.onV === on && ME.onP) { ME.x += on.x - ME.onP[0]; ME.z += on.z - ME.onP[1]; ME.yaw += angd(on.yaw, ME.onP[2]); } ME.onV = on; ME.onP = on ? [on.x, on.z, on.yaw] : null;
    // shoves from this screen go to the host a few times a second
    if (online && !isAuth()) { ME.pushT = (ME.pushT || 0) - dt; if (ME.pushT <= 0) { ME.pushT = .1; for (const v of G.vehs) if (v.pushA && (v.pushA[0] || v.pushA[1])) { netSend({ t: 'vp', id: v.id, dx: q2(v.pushA[0] * 100) / 100, dz: q2(v.pushA[1] * 100) / 100 }); v.pushA = null; } } }
  }
  function shoveVeh(v, mx, mz) { if (v.dead || v.drv) return; const nx = v.x + mx, nz = v.z + mz; if (solidAt(nx, v.y + .8, nz) || solidAt(nx, v.y + 1.4, nz)) return; v.x = nx; v.z = nz; v.y = Math.max(topAt(v.x, v.z, v.y + .7), SEA - 1.2); v.netT = 0; v.shoved = .3; }
  /* ----- vehicles: the one you drive is worked out here; others come over the net ----- */
  function driveVeh(v, dt) {
    if (v.hp < vc(v).hp * .25 && !v.dead) {
      if (!v.dis) { v.dis = 1; v.smk = 1; FX.snd('ko'); FX.kick(1); toast(vc(v).n + (v.k === 'jet' || v.k === 'heli' ? ' is going down - bail out (E)!' : ' is knocked out - it will not run')); }
      if (v.leak) { hurtVeh(v, vc(v).hp * .02 * dt); if (v.dead) return; }
      const keep = [IN.f, IN.s, IN.fire, IN.alt, IN.bomb, IN.jump, IN.down]; IN.f = IN.s = IN.fire = IN.alt = IN.bomb = IN.jump = 0; IN.down = v.k === 'heli' ? 1 : 0;
      if (v.k === 'heli') { v.vy = Math.min(v.vy, -6); v.yaw += 2.2 * dt; }
      if (v.k === 'jet' && v.air) v.pitch = Math.max(-.9, v.pitch - .5 * dt);
      driveVeh2(v, dt); [IN.f, IN.s, IN.fire, IN.alt, IN.bomb, IN.jump, IN.down] = keep; return;
    }
    driveVeh2(v, dt);
  }
  function driveVeh2(v, dt) {
    v.cd -= dt; v.cd2 -= dt; v.cd3 -= dt; v.cd4 = (v.cd4 || 0) - dt; v.ramT -= dt; v.ckT = (v.ckT || 0) - dt; const aim = aimPoint(), px = v.x, pz = v.z, py = v.y;
    const SC = vq(v, 'sc', 1), SPD = vq(v, 'spd', 1), DM = vq(v, 'dm', 1);
    if (v.tb) { tumbleStep(v, dt); return; }
    if (v.k === 'car') { driveCar(v, dt, aim, SC, SPD); }
    else if (v.k === 'tank') {
      const trk = Math.max(v.pTL || 0, v.pTR || 0), pw = (1 - .65 * (v.pE || 0)) * (1 - .55 * trk) * Math.min(1, .45 + .55 * v.hp / vc(v).hp); v.yaw -= IN.s * 1.25 * Math.min(1.4, SPD) * dt * (1 - .5 * trk); v.sp = lp(v.sp, IN.f * (IN.f < 0 ? 5 : 9.5) * pw * SPD, Math.min(1, 2.2 * dt)); v.yaw += ((v.pTR || 0) - (v.pTL || 0)) * .9 * dt * cl(v.sp / 4, -1, 1); const d = fwd(v.yaw), sd = fwd(v.yaw + Math.PI / 2), r = ramStep(v, d[0], d[2], v.sp, dt, RAMPUSH.tank * vq(v, 'ms', 1) * (IN.f ? 1 : 0)); ramHurt(v, r); if (v.dead) return;
      if (r.stop) v.sp = 0; else { v.sp = r.sp; v.x = cl(v.x + d[0] * v.sp * dt, 3, NX * BS - 3); v.z = cl(v.z + d[2] * v.sp * dt, 3, NZ * BS - 3); }
      if (solidAt(v.x, v.y + 1.6, v.z) && !solidAt(px, v.y + 1.6, pz)) { v.x = px; v.z = pz; v.sp = 0; }
      const gy = Math.max(topAt(v.x, v.z, v.y + 1.45), SEA - 1.2), yv = Math.min(8, (v.y - (v.ly === undefined ? v.y : v.ly)) / dt); v.ly = v.y;
      if (gy < v.y - .7 && Math.abs(v.sp) > 4) { tumble(v, d[0] * v.sp - (v.vx || 0), Math.max(0, yv), d[2] * v.sp - (v.vz || 0), 0, 0, 0); return; }
      v.svy = Math.min(3.5, (v.svy || 0) + ((gy - v.y) * 220 - (v.svy || 0) * 22 - (gy < v.y - .02 ? 12 : 0)) * dt); v.y += v.svy * dt; if (v.y < gy - .06) { v.y = gy - .06; v.svy = Math.max(0, v.svy); }
      const hf = topAt(v.x + d[0] * 2.4, v.z + d[2] * 2.4, v.y + 1.6), hb = topAt(v.x - d[0] * 2.4, v.z - d[2] * 2.4, v.y + 1.6), hl = topAt(v.x + sd[0] * 1.5, v.z + sd[2] * 1.5, v.y + 1.6), hr = topAt(v.x - sd[0] * 1.5, v.z - sd[2] * 1.5, v.y + 1.6);
      const tP = cl(Math.atan2(hf - hb, 4.8), -.4, .4) - cl((v.sp - (v.lsp === undefined ? v.sp : v.lsp)) / dt, -10, 10) * .006, tR = cl(Math.atan2(hr - hl, 3), -.3, .3); v.lsp = v.sp;
      v.ppv = (v.ppv || 0) + ((tP - v.pitch) * 90 - (v.ppv || 0) * 14) * dt; v.pitch += v.ppv * dt; v.rpv = (v.rpv || 0) + ((tR - v.roll) * 90 - (v.rpv || 0) * 14) * dt; v.roll += v.rpv * dt; v.vx = d[0] * v.sp; v.vz = d[2] * v.sp;
      const ty = [v.x, v.y + 2.25 * SC, v.z], want = dirTo(ty, aim), wy = Math.atan2(-want[0], -want[2]); const EL = vq(v, 'el', .7), tr = 2.4 * (1 - .92 * (v.pTu || 0)), wantP = Math.asin(cl(want[1], -1, 1)), tp = cl(wantP, -.14, EL); v.tur += cl(angd(wy, v.tur), -tr * dt, tr * dt);
      // the gun rises and falls at its own pace, from 8 degrees down to 40 up; aim past that and the HUD says so
      if ((v.pTu || 0) < 1) v.tp += cl(tp - v.tp, -1.3 * dt * (1 - .8 * (v.pTu || 0)), 1.3 * dt * (1 - .8 * (v.pTu || 0))); v.lim = wantP > EL + .02 ? 1 : wantP < -.16 ? -1 : 0;
      const bd = fwd(v.tur + rs((v.pG || 0) * .05), v.tp + rs((v.pG || 0) * .04)), BL = vq(v, 'bl', 3.9), GT = vc(v).gun, mz = [ty[0] + bd[0] * BL * SC * (1 - .55 * Math.min(1, v.pG || 0)), ty[1] + bd[1] * BL * SC, ty[2] + bd[2] * BL * SC];
      if (IN.fire && v.cd <= 0 && (v.pG || 0) >= 1) { v.cd = 1; FX.snd('no'); toast('Main gun is shot off - use the machine gun'); } else if (IN.fire && v.cd <= 0 && GT === 'flak') { v.cd = .13 * (1 + 1.5 * (v.pG || 0)); v.side = -v.side; const sx = -bd[2] * .32 * v.side, sz = bd[0] * .32 * v.side; launch('flak', [mz[0] + sx, mz[1], mz[2] + sz], [bd[0] + rs(.012), bd[1] + rs(.012), bd[2] + rs(.012)], true); FX.kick(.25); FX.snd('cannon'); v.rec = .5; }
      else if (IN.fire && v.cd <= 0 && GT === 'mlrs') { v.cd = 6.5 * (1 + 1.5 * (v.pG || 0)); v.salvo = 8; v.sT = 0; }
      else if (IN.fire && v.cd <= 0) { v.cd = vq(v, 'cd', 1.9) * (1 + 1.5 * (v.pG || 0)); launch(GT === 'art' ? 'ashell' : 'shell', mz, bd, true).rm = DM; FX.kick(DM * (GT === 'art' ? 1.3 : 1)); FX.snd('cannon'); v.rec = 1; }
      // a rocket tank ripples its eight rockets off one after another
      if (v.salvo > 0) { v.sT -= dt; if (v.sT <= 0) { v.sT = .12; v.salvo--; const k = v.salvo, ox = ((k % 4) - 1.5) * .28, oy = (k < 4 ? .2 : -.1); launch('rocket', [mz[0] - bd[2] * ox, mz[1] + oy, mz[2] + bd[0] * ox], [bd[0] + rs(.025), bd[1] + rs(.02), bd[2] + rs(.025)], true).rm = DM; FX.snd('launch'); FX.kick(.2); } }
      if (IN.alt && v.cd2 <= 0 && GT === 'flak' && ME.lk && ME.lk.on && ME.lk.n > 0) { v.cd2 = .7; LTG = seek(); launch('hrocket', [ty[0] + bd[0] * 2, ty[1] + 1, ty[2] + bd[2] * 2], [bd[0], Math.max(bd[1], .15), bd[2]], true).rm = 1.3; LTG = 0; FX.snd('launch'); }
      else if (IN.alt && v.cd2 <= 0) { v.cd2 = .09; shoot(mz, bd, 6, 1, .012); FX.snd('shot'); }
    } else if (v.k === 'heli') {
      if (v.vt === 'tilt') v.tm = lp(v.tm || 0, IN.f > 0 && v.air ? 1 : 0, Math.min(1, .6 * dt));
      const tq = 1 + 1.7 * (v.tm || 0), d = fwd(v.yaw), tvx = (d[0] * IN.f - d[2] * IN.s * (1 - .6 * (v.tm || 0))) * 17 * SPD * tq, tvz = (d[2] * IN.f + d[0] * IN.s * (1 - .6 * (v.tm || 0))) * 17 * SPD * tq, k = Math.min(1, 1.8 * dt / (1 + (v.tm || 0)));
      v.vx += (tvx - v.vx) * k; v.vz += (tvz - v.vz) * k; const lift = (1 - Math.min(1, v.pR || 0)) * (1 - .45 * (v.pE || 0)), tl = v.pT || 0; const cs = Math.sqrt(SPD); v.vy = lp(v.vy, ((IN.jump ? 15 * cs : 0) - (IN.down ? 12 * cs : 0)) * lift - 12 * (1 - lift) * (1 - lift * .5), Math.min(1, 4.5 * dt)); v.yaw += cl(angd(ME.yaw, v.yaw), -2.4 * dt, 2.4 * dt) * (1 - tl * .85) + tl * tl * 3.4 * dt; v.roll += Math.sin(G.t * 5) * tl * .3 * dt;
      v.pitch = lp(v.pitch, -IN.f * .22 * (1 - (v.tm || 0) * .8), Math.min(1, 3 * dt)); v.roll = lp(v.roll, -IN.s * .25 + (v.tm || 0) * cl(angd(ME.yaw, v.yaw) * 1.2, -.6, .6), Math.min(1, 3 * dt));
      let nx = v.x + v.vx * dt, ny = Math.min(120, v.y + v.vy * dt), nz = v.z + v.vz * dt; const gy = topAt(nx, nz, ny + .6);
      if (ny < gy || ny < SEA) { ny = Math.max(gy, SEA); const hs0 = Math.hypot(v.vx, v.vz); if (v.vy < -11.5 || (v.vy < -6 && (hs0 > 14 || lift < .3))) { v.y = ny; return killVeh(v, 1); } if (v.vy < -5) hurtVeh(v, -v.vy * 8, 1); v.vy = 0; v.vx *= .9; v.vz *= .9; }
      if ((v.pR || 0) < 1 && rotorStrike(v, nx, ny, nz, SC)) { v.pR = 1; v.smk = 1; FX.snd('ram'); FX.kick(.8); toast('Rotor strike!'); }
      // the whole body (cabin and tail boom, sampled all over) against the world, not a few points: a helicopter
      // used to slip into walls sideways, backwards and at its corners. It slides along what it cannot go through.
      if (v.hitCd > 0) v.hitCd -= dt;
      if (heliHits(v, nx, ny, nz)) {
        // try each way out: keep the move along x, along z, only up or down, or not at all
        const opts = [[nx, ny, v.z, 0, 1, 0], [v.x, ny, nz, 1, 0, 0], [v.x, ny, v.z, 1, 1, 0], [nx, v.y, nz, 0, 0, 1], [v.x, v.y, v.z, 1, 1, 1]];
        const o = opts.find(q => !heliHits(v, q[0], q[1], q[2])) || opts[4], into = Math.hypot(o[3] ? v.vx : 0, o[4] ? v.vz : 0, o[5] ? v.vy : 0);
        let through = false;
        // a real knock (not just leaning on the wall): smash what it can (glass, wood), get hurt by what it cannot
        if (into > 5 && (!(v.hitCd > 0) || into > 9)) {
          v.hitCd = .4; const hs = Math.hypot(v.vx, v.vz);
          // flown into a building, a helicopter is a crash: its nose and rotor smash a hole its own shape, harder the faster it was going
          if (hs > 3 && into > 6) { const ux = v.vx / hs, uz = v.vz / hs, R = ramDims(v), E = Math.min(30000, .5 * vmass(v) * 4 * into * into); submit(['v', v.x + ux * R[3] * .3, v.y + R[1], v.z + uz * R[3] * .3, ux, uz, R[0] * .8, v.y + R[2], R[3] * .9 + 1.5, E, 0]); if (isAuth()) flushEdits(); }
          const r = hs > 1.5 ? ramStep(v, v.vx / hs, v.vz / hs, hs, dt, 0) : { stop: true, lost: 0 }; if (r.lost) ramHurt(v, r); if (v.dead) return;
          if (!r.stop && !heliHits(v, nx, ny, nz)) { const k = Math.abs(r.sp) / hs; v.vx *= k; v.vz *= k; through = true; }
          // what it could not break: a fast hit is the end, a slower one wrecks the rotor and hurts badly
          else { if (into > 11) return killVeh(v, 1); hurtVeh(v, into * into * 1.2, 1); if (into > 7.5 && (v.pR || 0) < 1) { v.pR = 1; v.smk = 1; if (v.drv === myId) toast('Rotor strike!'); } FX.snd('ram'); if (v.drv === myId) FX.kick(.7); if (v.dead) return; }
        }
        if (!through) { nx = o[0]; ny = o[1]; nz = o[2]; if (o[3]) v.vx *= -.2; if (o[4]) v.vz *= -.2; if (o[5]) v.vy = 0; }
      }
      v.x = cl(nx, -150, NX * BS + 150); v.y = ny; v.z = cl(nz, -150, NZ * BS + 150); v.air = ny > gy + .2;
      const mz = [v.x + d[0] * 2.8, v.y + .9, v.z + d[2] * 2.8], bd = dirTo(mz, aim);
      if (IN.fire && v.cd <= 0) { v.cd = .07; shoot(mz, bd, 4, 1, .02); FX.snd('shot'); }
      if (IN.alt && v.cd2 <= 0) { v.cd2 = .3; v.side = -v.side; LTG = seek(); launch('hrocket', [v.x + d[2] * 1.5 * SC * v.side, v.y + .8 * SC, v.z - d[0] * 1.5 * SC * v.side], bd, true).rm = DM; LTG = 0; FX.snd('launch'); }
    } else if (v.k === 'jet') {
      if (!v.air) {
        // on the ground: W throttles up, S brakes and then backs up slowly (to reverse out toward a runway); steering flips when backing like a car
        v.sp = v.sp > 0 || IN.f > 0 ? Math.max(IN.f < 0 ? 0 : -1e9, v.sp + (IN.f > 0 ? (v.sp < 0 ? 18 : 16) : IN.f < 0 ? -18 : -3) * dt) : Math.max(-5, Math.min(0, v.sp + (IN.f < 0 ? -4 : 6) * dt)); if (IN.f >= 0 && v.sp < 0 && v.sp > -.2) v.sp = 0;
        v.yaw -= IN.s * .7 * dt * Math.min(1, Math.abs(v.sp) / 4) * Math.sign(v.sp || 1); const d = fwd(v.yaw); v.x += d[0] * v.sp * dt; v.z += d[2] * v.sp * dt; const gy = topAt(v.x, v.z, v.y + 1.2); v.y = lp(v.y, gy, Math.min(1, 14 * dt)); v.pitch = lp(v.pitch, 0, 5 * dt); v.roll = 0; ME.yaw += angd(v.yaw, ME.yaw) * Math.min(1, 3 * dt) * (v.sp > 3 ? 1 : 0);
        if (solidAt(v.x + d[0] * 4.2, v.y + 1, v.z + d[2] * 4.2) && v.sp > 0) { if (v.sp > 9) return killVeh(v, 1); v.sp = 0; } if (v.sp < 0 && solidAt(v.x - d[0] * 4.6 * vq(v, 'sc', 1), v.y + 1, v.z - d[2] * 4.6 * vq(v, 'sc', 1))) { v.x -= d[0] * v.sp * dt; v.z -= d[2] * v.sp * dt; v.sp = 0; } if (v.sp > (v.vt === 'airliner' ? 31 : v.vt === 'bjet' || v.vt === 'swing' ? 27 : 24) * Math.min(1, SPD)) { v.air = true; v.pitch = .14; ME.pitch = Math.max(ME.pitch, .16); if (vq(v, 'glide', 0)) { v.sp = 50; v.pitch = .3; ME.pitch = .3; if (v.drv === myId) toast('Winch launch! Now glide'); } } if (v.y < SEA) return killVeh(v, 1); }
      else { let wy = ME.yaw, wp = ME.pitch; const gs = v.vt === 'gship', gl = vq(v, 'glide', 0); if (Math.hypot(v.x - 128, v.z - 128) > 430) { wy = Math.atan2(v.x - 128, v.z - 128); FX.warn = 1; } else FX.warn = 0;
        // the gunship flies itself in a slow left-hand circle (A/D widen or tighten it, W/S climb and dive) so the gunner can aim anywhere
        if (gs) wp = IN.f * .24;
        // the striker's wings sweep back while you hold W (faster, wider turns) and spread out when you let go (slower, tighter)
        if (v.vt === 'sstrike') v.sw = lp(v.sw || 0, IN.f > 0 ? 1 : 0, Math.min(1, 1.4 * dt));
        const WL = Math.max(v.pWL || 0, 1 - (v.lfL === undefined ? 1 : v.lfL)), WR = Math.max(v.pWR || 0, 1 - (v.lfR === undefined ? 1 : v.lfR)), ctl = (1 - .85 * Math.min(1, WL + WR + (v.pT || 0) * .5)) * Math.min(1.25, Math.sqrt(SPD)) * vq(v, 'agi', 1) * (v.vt === 'sstrike' ? 1.3 - .55 * (v.sw || 0) : 1) * (gl && v.sp < 16 ? .5 : 1), dy = gs && !FX.warn ? (.24 - IN.s * .2) * dt * ctl : cl(angd(wy, v.yaw), -1.25 * dt, 1.25 * dt) * ctl; v.yaw += dy; v.pitch += cl(wp - v.pitch, -1.1 * dt, 1.1 * dt) * ctl;
        // A and D: bank hard into a tight turn (the view turns with it)
        const bk = gs ? 0 : IN.s * ctl * Math.min(1, v.sp / 35), by = bk * 1.05 * dt; v.yaw -= by; ME.yaw -= by; v.roll = lp(v.roll, gs ? .4 - IN.s * .32 : cl(angd(wy, v.yaw) * 1.6 - bk * 1.35, -1.5, 1.5), Math.min(1, (IN.s ? 5 : 4) * dt * ctl));
        if (v.rr) { v.roll += v.rr * dt; v.rr *= Math.max(0, 1 - 1.5 * dt); if (Math.abs(v.rr) < .05) v.rr = 0; }
        // like a real airframe: each wing lifts by what is left of it, so a shot-up wing drops and rolls the plane toward it, and less wing means sinking;
        // a broken tail can no longer hold the nose up; a dead engine on one side pulls the plane round toward it
        const wl = WL, wr = WR; v.roll += (wl - wr) * 3 * dt; v.yaw += (wl - wr) * 1.6 * dt - cl(v.pES || 0, -1, 1) * Math.min(1, v.pE || 0) * .7 * dt; v.y -= Math.min(1.4, wl + wr) * 3.5 * dt;
        v.pitch -= Math.min(1, wl + wr) * .45 * dt + (v.pT || 0) * (.3 + Math.sin(G.t * 4) * .3) * dt;
        // the glider: no engine, so diving buys speed and climbing spends it; too slow and the nose drops (a stall)
        if (gl) { v.sp = cl(v.sp + (-Math.sin(v.pitch) * 13 - .00045 * v.sp * v.sp - .25) * dt, 0, 95); if (v.sp < 16) { v.pitch -= (16 - v.sp) * .05 * dt; if (v.drv === myId && !(v.stT > 0)) { v.stT = 2; toast('Stalling: dive to pick up speed'); } } v.stT = (v.stT || 0) - dt; }
        else v.sp = lp(v.sp, (46 + (gs ? 0 : IN.f * (IN.f > 0 ? 24 : 14))) * SPD * (1 + .32 * (v.sw || 0)) * (1 - .3 * Math.min(1, wl + wr)) * (1 - .45 * (v.pE || 0)), Math.min(1, dt)); if ((v.pE || 0) >= 1) v.pitch -= .25 * dt; const d = fwd(v.yaw, v.pitch); v.x += d[0] * v.sp * dt; v.y = Math.min(160, v.y + d[1] * v.sp * dt); v.z += d[2] * v.sp * dt;
        const gy = topAt(v.x, v.z, v.y + .8);
        // look for walls at the nose itself (an airliner's is 15 m ahead of its middle), at the height of its body, so it
        // hits a tower nose first instead of sinking into it before anything happens
        const RJ = ramDims(v), nd = RJ[3] + Math.min(2, v.sp * dt), my = (RJ[1] + RJ[2]) * .42, ax = v.x + d[0] * nd, ay = v.y + my + d[1] * nd, az = v.z + d[2] * nd, ag = topAt(ax, az, ay + .5), aG = TER[getB(Math.floor(ax / BS), Math.floor(ay / BS), Math.floor(az / BS))];
        const mid = solidAt(v.x + d[0] * nd * .55, v.y + my + d[1] * nd * .55, v.z + d[2] * nd * .55) && !TER[getB(Math.floor((v.x + d[0] * nd * .55) / BS), Math.floor((v.y + my + d[1] * nd * .55) / BS), Math.floor((v.z + d[2] * nd * .55) / BS))];
        // the nose reaching the ground just ahead, coming in shallow, is the ground coming up, not a wall
        const ahead = (solidAt(ax, ay, az) && !(aG && ag - v.y < 1.6 && d[1] > -.3)) || mid, down = v.y <= Math.max(gy, SEA) + .05 || (aG && ag - v.y < 1.6 && d[1] > -.3 && solidAt(ax, ay, az));
        if (!down && wingStrike(v, d, SC) && v.dead) return;
        // flying into a building: it smashes through what its energy pays for; what it cannot break ends it
        if (ahead && !down) { const hl = Math.hypot(d[0], d[2]) || 1, hb = wallAhead(v.x, v.y + my, v.z, d, nd + 6), into = hb ? -(d[0] * hb.nx + d[1] * hb.ny + d[2] * hb.nz) : 1, hm = hb && MAT[hb.m];
          // a glancing blow on anything solid (not glass or wood, which it just smashes through) scrapes along it: the nose crumples and it costs speed and health, but you fly on
          const graze = hb && hm && !hm.glass && !hm.weak && into < .42 && v.sp < 80, r = graze ? { stop: true, lost: 0 } : ramStep(v, d[0] / hl, d[2] / hl, v.sp * hl, dt, 0); if (!graze) { ramHurt(v, r); if (v.dead) return; }
          // head on into what it could not break: that is the end
          if (r.stop) { if (!graze) { planeHole(v, d, v.sp); return killVeh(v, 1); }
            const tx = d[0] + hb.nx * (into + .18), ty = d[1] + hb.ny * (into + .18), tz = d[2] + hb.nz * (into + .18), tl = Math.hypot(tx, ty, tz) || 1; v.yaw = Math.atan2(-tx / tl, -tz / tl); v.pitch = Math.asin(cl(ty / tl, -.9, .9)); ME.yaw = v.yaw; ME.pitch = v.pitch;
            v.x += hb.nx * 1.4; v.y += hb.ny * 1.4; v.z += hb.nz * 1.4; v.sp *= .72 - into * .4; hurtVeh(v, vc(v).hp * (.1 + into * .5), 1); if (v.dead) return;
            FX.vehCarve(v, v.x + d[0] * nd * .9, v.y + my, v.z + d[2] * nd * .9, 1.1 * Math.sqrt(SC)); FX.spark(hb.px, hb.py, hb.pz, 16); FX.snd('ram'); v.scr = (v.scr || 0) + 1; if (v.drv === myId) { FX.kick(1); toast('Scraped it! Nose crumpled'); } }
          else { if (r.n && !graze) planeHole(v, d, v.sp); v.sp = Math.abs(r.sp) / hl; } }
        else if (down || ahead) { const gm = getB(Math.floor(v.x / BS), Math.round(gy / BS) - 1, Math.floor(v.z / BS)); const flat = gy > SEA && TER[gm] && !solidAt(v.x + d[0] * 4, gy + 1, v.z + d[2] * 4), vy = d[1] * v.sp;
          if (flat && v.pitch > -.22 && v.sp < 62 * SPD) { v.air = false; v.y = gy; v.pitch = 0; }
          // a soft hit: a belly landing hurts and grinds but you live; anything harder is a crash
          else if (flat && vy > -9 && Math.abs(v.roll) < .7 && v.pitch > -.4 && v.sp < 80 * SPD) { v.air = false; v.y = gy; v.pitch = 0; v.roll = 0; v.sp *= .6; hurtVeh(v, vc(v).hp * (.12 + v.sp * .004 - vy * .02), 1); FX.air(v, 'shred', v.sp, [v.x, gy, v.z]); FX.snd('ram'); if (v.drv === myId) { FX.kick(.8); toast('Belly landing!'); } if (v.dead) return; }
          else return killVeh(v, 1); } }
      v.vx = fwd(v.yaw, v.pitch)[0] * v.sp; v.vz = fwd(v.yaw, v.pitch)[2] * v.sp; const d = fwd(v.yaw, v.pitch), mz = [v.x + d[0] * 5, v.y + 1 + d[1] * 5, v.z + d[2] * 5];
      const civ = vc(v).civ || vc(v).stealth, aj = v.vt === 'ajet', pf = v.vt === 'prop', spc = v.vt === 'gship' || v.vt === 'drone' || vq(v, 'glide', 0);
      // the gunship: a side gatling and a heavy cannon that aim wherever you look, from the side facing the target
      if (v.vt === 'gship') { const sx = -d[2], sz = d[0], sgn = ((aim[0] - v.x) * sx + (aim[2] - v.z) * sz) >= 0 ? 1 : -1, gm = [v.x + sx * 1.7 * SC * sgn, v.y + 1.3 * SC, v.z + sz * 1.7 * SC * sgn], gd = dirTo(gm, aim);
        if (IN.fire && v.cd <= 0) { v.cd = .05; shoot(gm, gd, 7 * DM, 1, .018); FX.snd('shot'); }
        if (IN.alt && v.cd2 <= 0) { v.cd2 = 1.2; launch('shell', [gm[0] + gd[0] * 2, gm[1] + gd[1] * 2, gm[2] + gd[2] * 2], gd, true, [v.vx * .5, 0, v.vz * .5]).rm = 1.5 * DM; FX.kick(.5); FX.snd('cannon'); } }
      // the drone: click sets it off where it is (and it goes off by itself when it hits anything)
      if (v.vt === 'drone' && IN.fire && v.air) return killVeh(v, 1);
      // the glider: one heavy bomb, dropped with Space or right click
      if (vq(v, 'glide', 0) && !v.gb && (IN.bomb || IN.alt) && v.air) { v.gb = 1; launch('hbomb', [v.x, v.y - .3, v.z], [0, 0, 0], true, [d[0] * v.sp * .9, d[1] * v.sp - 2, d[2] * v.sp * .9]).rm = 1.6; FX.snd('drop'); if (v.drv === myId) toast('Bomb away! (only one)'); } if (v.rkT > 0) { v.rkT -= dt; if (v.rkT <= 0) v.rk = 8; }
      // the stealth bomber: one enormous bomb on Space, then 14 s to load the next
      if (v.vt === 'swing') { v.mb = Math.max(0, (v.mb || 0) - dt); if (IN.bomb && !v.mb && v.air) { v.mb = 14; launch('mega', [v.x, v.y - .5, v.z], [0, 0, 0], true, [d[0] * v.sp * .85, d[1] * v.sp - 2, d[2] * v.sp * .85]); FX.snd('drop'); if (v.drv === myId) toast('Bomb away!'); } else if (IN.bomb && v.mb > 0 && v.drv === myId && !(v.mbT > 0)) { v.mbT = 1.5; toast('Next bomb in ' + Math.ceil(v.mb) + ' s'); } v.mbT = (v.mbT || 0) - dt; }
      if (IN.fire && v.cd <= 0 && !civ && !spc) { v.cd = aj ? .045 : pf ? .075 : .06; shoot(mz, d, aj ? 9 : pf ? 4 : 6, 1, aj ? .02 : .012); FX.snd('shot'); }
      if (IN.alt && v.cd2 <= 0 && pf) { v.cd2 = 1.1; if (v.air) { launch('bomb', [v.x, v.y + .1, v.z], [0, 0, 0], true, [d[0] * v.sp, d[1] * v.sp - 2, d[2] * v.sp]).rm = DM; FX.snd('drop'); } }
      else if (IN.alt && v.cd2 <= 0 && !civ && !spc && (v.rk === undefined || v.rk > 0)) { v.cd2 = .28; v.rk = (v.rk === undefined ? 8 : v.rk) - 1; if (v.rk <= 0) { v.rkT = 7; if (v.drv === myId) toast('Rockets empty: reloading'); } v.side = -v.side; LTG = seek(); launch('hrocket', [v.x + d[2] * 2 * SC * v.side, v.y + .7 * SC, v.z - d[0] * 2 * SC * v.side], d, true, [d[0] * v.sp * .6, d[1] * v.sp * .6, d[2] * v.sp * .6]).rm = DM; LTG = 0; FX.snd('launch'); }
      if (civ || spc) { } else if (v.vt === 'bjet') { if (v.bombs === undefined) v.bombs = 30; if (IN.bomb && v.cd3 <= 0 && v.air && v.bombs >= 1) { v.cd3 = .11; v.bombs--; v.side = -v.side; for (const sg of [-1, 1]) launch('hbomb', [v.x + d[2] * (sg * 1.2 + v.side * .5), v.y + .1, v.z - d[0] * (sg * 1.2 + v.side * .5)], [0, 0, 0], true, [d[0] * v.sp * .9 + rs(1.5), d[1] * v.sp - 3, d[2] * v.sp * .9 + rs(1.5)]); FX.snd('drop'); } else if (!IN.bomb) v.bombs = Math.min(30, v.bombs + dt * 1.2); }
      else if (IN.bomb && v.cd3 <= 0 && v.air) { v.cd3 = .32; launch('bomb', [v.x, v.y + .2, v.z], [0, 0, 0], true, [d[0] * v.sp, d[1] * v.sp - 2, d[2] * v.sp]).rm = DM; FX.snd('drop'); }
    } else if (v.vt === 'sub') { subDrive(v, dt, aim); } else if (vc(v).big) { bigShip(v, dt, SPD); } else {
      v.sp = lp(v.sp, IN.f * (IN.f < 0 ? 6 : 18) * (1 - .65 * (v.pE || 0)) * Math.min(1, .45 + .55 * v.hp / vc(v).hp), Math.min(1, 1.3 * dt)); v.yaw -= IN.s * 1.5 * dt * cl(v.sp / 7, -1, 1); const d = fwd(v.yaw), nx = v.x + d[0] * v.sp * dt, nz = v.z + d[2] * v.sp * dt, sg = v.sp < 0 ? -1 : 1;
      const BW = vq(v, 'bow', 3); if (topAt(nx + d[0] * sg * BW, nz + d[2] * sg * BW, SEA + 1.6) > SEA + .2 || nx < -160 || nz < -160 || nx > 416 || nz > 416) { if (Math.abs(v.sp) > 8) hurtVeh(v, Math.abs(v.sp) * 2); v.sp *= -.35; } else { v.x = nx; v.z = nz; }
      v.y = SEA + Math.sin(G.t * 2.2 + v.id) * .07; v.pitch = lp(v.pitch, cl(v.sp / 60, -.05, .28), 3 * dt); v.roll = lp(v.roll, -IN.s * .2 * cl(v.sp / 14, 0, 1), 3 * dt); v.vx = d[0] * v.sp; v.vz = d[2] * v.sp;
      const ty = [v.x + d[0] * 1.2, v.y + 2, v.z + d[2] * 1.2], want = dirTo(ty, aim); v.tur = Math.atan2(-want[0], -want[2]); v.tp = cl(Math.asin(cl(want[1], -1, 1)), -.2, .7); const bd = fwd(v.tur, v.tp);
      if (IN.fire && v.cd <= 0 && !vc(v).civ) { v.cd = .11; shoot([ty[0] + bd[0] * 1.4, ty[1] + bd[1] * 1.4, ty[2] + bd[2] * 1.4], bd, 5, 1, .015); FX.snd('shot'); }
      if (IN.alt && v.cd2 <= 0 && !vc(v).civ) { v.cd2 = 2.2; launch('torp', [v.x + d[0] * 3.6, SEA, v.z + d[2] * 3.6], [d[0], 0, d[2]], true); FX.snd('drop'); FX.splash(v.x + d[0] * 3.6, SEA, v.z + d[2] * 3.6, .8); }
    }
    v.mv = Math.hypot(v.x - px, v.y - py, v.z - pz) / dt;
  }
  /* ----- crashing through, the way Teardown does it: the moment a vehicle touches something, it breaks the blocks in front
     of it, a box the shape of its front, nearest first, for as long as its energy (weight x speed squared, plus a push
     from the engine when driving) lasts, and loses only the speed that took. What it cannot break stops it. ----- */
  const RAMB = { tank: [2.1, .35, 2.7, 3.05], car: [1, .56, 1.6, 2.1], heli: [1.3, .5, 2.6, 2.6], jet: [4.4, .5, 2.1, 5.5], boat: [1.4, .3, 2, 4.2] };
  const RAMDK = { tank: .14, car: .68, heli: .8, jet: .6, boat: .5 }, RAMPUSH = { tank: 340, car: 14, heli: 0, jet: 0, boat: 0 };
  const ramDims = v => { const c = vc(v), r = c.rb || RAMB[v.k] || RAMB.car, k = c.rb ? 1 : vq(v, 'sc', 1); return [r[0] * k, r[1] * k, r[2] * k, r[3] * k]; };
  // the wall a plane is about to hit, and which way it faces: rays from its middle, straight ahead and fanned out to the sides (one ray along the heading misses a wall it meets at a shallow angle)
  function wallAhead(x, y, z, d, len) { let best = null; for (const a of [0, .3, -.3, .65, -.65]) { const c = Math.cos(a), s = Math.sin(a), dx = d[0] * c - d[2] * s, dz = d[0] * s + d[2] * c, h = ray(x, y, z, dx, d[1], dz, len); if (h && (!best || h.t < best.t)) best = h; } return best; }
  // (a plane in flight hits with five times its weight: all its speed goes into what it flies into)
  function ramStep(v, dx, dz, sp, dt, push) {
    if (v.passT > 0) v.passT -= dt; const a = Math.abs(sp); if (a < .1) return { sp, stop: false, lost: 0, n: 0 };
    const sg = sp < 0 ? -1 : 1, R = ramDims(v), ux = dx * sg, uz = dz * sg, ox = v.x + ux * R[3], oz = v.z + uz * R[3], y1 = v.y + R[2]; let y0 = v.y + R[1]; const look = a * dt + .35, m = vmass(v) * (v.k === 'jet' && v.air ? 5 : 1), Ek = .5 * m * a * a;
    // the engine's push builds up while it leans on something, and is spent on what breaks
    v.pushE = Math.min(v.k === 'tank' ? 600 : 400, (v.pushE || 0) + push * dt); const E = Ek + v.pushE, hv = v.k === 'tank' ? 1 : 0;
    // the ground itself is never broken: a rise too high to climb (a tank 1 m, a car 65 cm) stops it like a wall
    const step = v.k === 'tank' ? 1.05 : v.k === 'car' ? .65 : 0; if (step) for (const o of [0, -.8, .8]) { const fx = ox + ux * Math.min(look, .4) - uz * R[0] * o, fz = oz + uz * Math.min(look, .4) + ux * R[0] * o, th = topAt(fx, fz, v.y + step + .6); if (th - v.y > step && TER[getB(Math.floor(fx / BS), Math.floor((th - .01) / BS), Math.floor(fz / BS))] && th - v.y < step + .6) return { sp: 0, stop: true, lost: a > 4 ? Ek * .5 : 0, n: 0, ox, oz, y0 }; }
    // on a ramp or stairs the nose is already higher than the middle: measure from the ground under the front
    const slope = v.k === 'tank' ? 1 : v.k === 'car' ? .7 : 0;
    if (step) { const lim = step + slope * R[3] * .85, gf = topAt(v.x + ux * R[3] * .85, v.z + uz * R[3] * .85, v.y + lim + .3), gm = topAt(v.x + ux * R[3] * .42, v.z + uz * R[3] * .42, v.y + step + .3);
      // only a real ramp or stairs (rising already halfway to the nose, never by more than a step at a time) lifts the box; a wall with a sill or a low roof is a wall
      if (gf > v.y && gf - v.y <= lim && (gf - v.y <= step * .6 || (gm - v.y >= (gf - v.y) * .3 && gf - gm <= step))) { y0 += gf - v.y; } }
    const HW = v.k === 'jet' ? (FUSW[v.vt] || 1) * vq(v, 'sc', 1) : R[0], d = ramBox(ox, y0, oz, ux, uz, HW, y1, look, E, null, slope, hv);
    if (!d.n && d.block < 0) { v.noHit = (v.noHit || 0) + dt; if (v.noHit > .4) v.pushE = 0; return { sp, stop: false, lost: 0, n: 0 }; } v.noHit = 0;
    if (v.passT > 0 && d.block < 0) return { sp, stop: false, lost: 0, n: 0 };
    // slow pushing (a tank leaning on concrete) breaks a little every tenth of a second instead of every frame
    if (d.n && a < 4 && v.ramT > 0) return d.first > a * dt + .1 ? { sp, stop: false, lost: 0, n: 0 } : { sp: sp * .5, stop: true, lost: 0, n: 0 };
    if (d.n) { v.ramT = .1; submit(['v', ox, y0, oz, ux, uz, HW, y1, look, E, slope, hv]); if (isAuth()) flushEdits(); else v.passT = .3; }
    const fromPush = Math.min(v.pushE, d.spent); v.pushE -= fromPush; const left = Math.max(0, Ek - (d.spent - fromPush));
    if (d.block >= 0 && d.block < a * dt + .12) return { sp: 0, stop: true, lost: Ek, n: d.n, ox, oz, y0 };
    return { sp: sg * Math.sqrt(2 * left / m), stop: false, lost: Ek - left, n: d.n, ox, oz, y0 };
  }
  /* a blast throws what is near it, harder the closer and the lighter: a car is flipped and flung, a tank rocked or lifted, a
     helicopter or jet knocked about. Each screen moves its own vehicle; the host moves the empty ones */
  function blastPush(e) { const x = e[1], y = e[2], z = e[3], r = e[4], RR = r * 2.2;
    for (const v of G.vehs) { if (v.dead || !(v.drv === myId || (!v.drv && isAuth()))) continue; const R = ramDims(v), cy = v.y + R[2] * .4, dx = v.x - x, dy = cy - y, dz = v.z - z, d = Math.hypot(dx, dy, dz); if (d > RR) continue;
      const dv = r * 1.25 * Math.pow(1 - d / RR, 1.5) / vmass(v); if (dv < .4) continue; const l = d || 1, hx = dx / l, hz = dz / l, hl = Math.hypot(hx, hz) || 1, up = dv * (Math.max(.35, dy / l) + .35);
      if (tumbles(v)) { if (dv > 2.6 || v.tb) tumble(v, hx * dv * .8, up, hz * dv * .8, hz / hl * dv * .45, rs(.2) * dv, -hx / hl * dv * .45); else { v.x += hx * dv * .12; v.z += hz * dv * .12; } }
      else if (v.k === 'heli') { v.vx += hx * dv; v.vy += up * .6; v.vz += hz * dv; v.roll += cl(rs(.5) * dv * .06, -.6, .6); v.yaw += rs(.3) * dv * .03; }
      else if (v.k === 'jet') { if (v.air) { v.pitch += cl(rs(1) * dv * .03, -.4, .4); v.roll += cl(rs(1) * dv * .05, -.8, .8); } v.x += hx * dv * .1; v.z += hz * dv * .1; }
      else { v.sp *= .8; v.x += hx * dv * .1; v.z += hz * dv * .1; } }
  }
  // the host tells everyone where a thrown, empty vehicle is while it moves
  function vuSend(v, dt, force) { if (!online) return; if (v.tb && v.tb.still) { if (v.tb.sent) return; v.tb.sent = 1; force = 1; } v.vuT = (v.vuT || 0) - dt; if (v.vuT > 0 && !force) return; v.vuT = .1; netSend({ t: 'vu', id: v.id, s: vehState(v) }); }
  // what a crash does to the vehicle: damage from the energy it lost, a dent where it hit, a jolt
  function ramHurt(v, r) { if (!r || r.lost < 6) return; const dmg = r.lost * (RAMDK[v.k] || .7) / (v.k === 'jet' && v.air ? 5 : 1); hurtVeh(v, dmg, 1); if (v.dead) return; if (v.k === 'car' && r.lost > 90 && Math.random() < .5) loseWheel(v, Math.random() < .5 ? 0 : 1);
    if (r.ox !== undefined) { FX.vehCarve(v, r.ox, r.y0 + .5, r.oz, Math.min(1.2, .3 + r.lost * .004)); partHit(v, r.ox, r.y0 + .5, r.oz, Math.min(.5, r.lost * .0015), 1); }
    if (r.lost > 25) { FX.snd('ram'); if (v.drv === myId) FX.kick(Math.min(1, r.lost / 200)); } }
  /* ----- tumbling: a ground vehicle thrown by a blast, launched off a ramp or rolled in a hard turn becomes a free body with
     its own speed and spin; gravity pulls it and its corners hitting the ground turn it, the same rule as falling pieces.
     When it stops it drives on if it landed on its wheels, or lies flipped until its driver rights it (hold Space) ----- */
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qRot = (q, x, y, z) => { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); return [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]; };
  // pitch, yaw, roll in the order the models use (yaw, then pitch, then roll) to a quaternion and back
  const eulQ = (p, y, r) => { const c1 = Math.cos(p / 2), c2 = Math.cos(y / 2), c3 = Math.cos(r / 2), s1 = Math.sin(p / 2), s2 = Math.sin(y / 2), s3 = Math.sin(r / 2); return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3]; };
  const qEul = q => { const [x, y, z, w] = q, m13 = 2 * (x * z + y * w), m23 = 2 * (y * z - x * w), m33 = 1 - 2 * (x * x + y * y), m21 = 2 * (x * y + z * w), m22 = 1 - 2 * (x * x + z * z), m31 = 2 * (x * z - y * w), m11 = 1 - 2 * (y * y + z * z);
    const p = Math.asin(-cl(m23, -1, 1)); return Math.abs(m23) < .9999999 ? [p, Math.atan2(m13, m33), Math.atan2(m21, m22)] : [p, Math.atan2(-m31, m11), 0]; };
  const tumbles = v => v.k === 'tank' || v.k === 'car';
  function tumble(v, vx, vy, vz, wx, wy, wz) { if (!tumbles(v) || v.dead) return;
    if (!v.tb) { v.tb = Object.assign(rbVehBody(v, [v.vx || 0, 0, v.vz || 0]), { t: 0, rest: 0, still: 0 }); v.flip = 0; }
    const T = v.tb; T.still = 0; T.rest = 0; T.v[0] += vx; T.v[1] += vy; T.v[2] += vz; T.w[0] += wx; T.w[1] += wy; T.w[2] += wz; }
  function tumbleStep(v, dt) {
    const T = v.tb, R = ramDims(v), hw = R[0] * .95, top = R[2] * .9, L = R[3] * .95, hc = T.hc; T.t += dt;
    if (T.still) { if (v.drv === myId) { if (IN.jump) { T.lift = (T.lift || 0) + dt; if (T.lift > 1) { T.lift = 0; T.still = 0; T.rest = 0; T.rt = .8; T.q0 = T.q.slice(); T.q1 = eulQ(0, qEul(T.q)[1], 0); T.g0 = topAt(v.x, v.z, v.y + 3); v.flip = 0; FX.snd('ram'); } } else T.lift = 0; } return; }
    // being righted: lifted and turned onto its wheels, then dropped
    if (T.rt > 0) { T.rt -= dt; const k = 1 - Math.max(0, T.rt) / .8, e = k * k * (3 - 2 * k), dot = T.q0[0] * T.q1[0] + T.q0[1] * T.q1[1] + T.q0[2] * T.q1[2] + T.q0[3] * T.q1[3], sg = dot < 0 ? -1 : 1; let q = T.q0.map((c, i) => c * (1 - e) + T.q1[i] * sg * e); const n = Math.hypot(...q); T.q = q.map(c => c / n);
      v.y = T.g0 + Math.sin(k * Math.PI) * 1.6 + .3 * k; const E = qEul(T.q); v.pitch = E[0]; v.yaw = E[1]; v.roll = E[2]; if (T.rt <= 0) { T.v = [0, 0, 0]; T.w = [0, 0, 0]; T.t = 0; } return; }
    // move the centre of mass, turn about it
    // thrown sideways or rolling into a wall: it smashes what it can and stops at what it cannot, the same as driving
    { const hs = Math.hypot(T.v[0], T.v[2]); if (hs > 1.5) { const r = ramStep(v, T.v[0] / hs, T.v[2] / hs, hs, dt, 0); if (r.stop) { T.v[0] *= -.15; T.v[2] *= -.15; } else if (r.n) { const k = Math.abs(r.sp) / hs; T.v[0] *= k; T.v[2] *= k; } } }
    const c0 = qRot(T.q, 0, hc, 0); T.p = [v.x + c0[0], v.y + c0[1], v.z + c0[2]]; let cb = 0, imp = 0, hitP = null;
    const onHit = (P, n, sn, st, k) => { if (T.pts[k + 1] + hc < .5) cb++; if (sn > imp) { imp = sn; hitP = P; } };
    rbStep(T, T.pts, dt, onHit); const wl = Math.hypot(T.w[0], T.w[1], T.w[2]);
    // landing square on its wheels: it simply drives on, rolling with the speed it had
    const fq = fwd(qEul(T.q)[1]), fvq = T.v[0] * fq[0] + T.v[2] * fq[2], latq = Math.hypot(T.v[0] - fq[0] * fvq, T.v[2] - fq[2] * fvq);
    if (cb >= 3 && T.t > .15 && qRot(T.q, 0, 1, 0)[1] > .85 && T.v[1] < 1 && latq < 1.6 && Math.abs(T.w[1]) < .8 && wl < 1.5) { if (imp > 9) hurtVeh(v, (imp - 9) * (imp - 9) * (v.k === 'tank' ? .6 : 1.6), 1); rbToVeh(v, T); const f = fwd(v.yaw); v.sp = T.v[0] * f[0] + T.v[2] * f[2]; v.svy = -Math.min(6, imp) * .6; v.tb = null; v.flip = 0; if (imp > 4) FX.snd('ram'); return; }
    // a hard landing hurts it, dents it where it struck and breaks the ground there
    if (imp > 7 && !(T.hitT > 0)) { T.hitT = .25; hurtVeh(v, (imp - 7) * (imp - 7) * (v.k === 'tank' ? 1 : 2.4), 1); partHit(v, hitP[0], hitP[1], hitP[2], (imp - 7) * .05, 1); FX.vehCarve(v, hitP[0], hitP[1], hitP[2], Math.min(1.1, .3 + imp * .04)); if (imp > 9 && vOwn(v)) submit(['s', hitP[0], hitP[1] - .2, hitP[2], Math.min(1.8, .4 + imp * .05), 2]); if (v.k === 'car' && imp > 10 && Math.random() < .35) loseWheel(v, (Math.random() * 4) | 0); FX.snd('ram'); if (v.drv === myId) FX.kick(Math.min(1, imp / 18)); if (v.dead) return; }
    T.hitT = (T.hitT || 0) - dt; rbToVeh(v, T); v.x = cl(v.x, 3, NX * BS - 3); v.z = cl(v.z, 3, NZ * BS - 3); v.vx = T.v[0]; v.vz = T.v[2];
    // at rest: on its wheels it drives on; on its side or roof it waits to be righted
    if (T.rest > .35 || T.t > 9) { const up = qRot(T.q, 0, 1, 0); if (up[1] > .72) { const f = fwd(v.yaw); v.sp = T.v[0] * f[0] + T.v[2] * f[2]; v.tb = null; v.flip = 0; v.svy = 0; } else { T.still = 1; T.v = [0, 0, 0]; T.w = [0, 0, 0]; v.flip = 1; if (v.drv === myId) toast('Flipped! Hold Space to right it'); } }
  }
  // a wheel coming off: it flies away, and the car leans and drags on that corner (0 front left, 1 front right, 2 back left, 3 back right)
  function loseWheel(v, w) { if (v.k !== 'car' || ((v.lw || 0) >> w) & 1) return; v.lw = (v.lw || 0) | (1 << w); if (v.drv === myId) toast(['Front left', 'Front right', 'Back left', 'Back right'][w] + ' wheel came off!'); }
  const lwN = v => { let n = 0, b = v.lw || 0; while (b) { n += b & 1; b >>= 1; } return n; };
  /* a car: fast, light, slides a little; at speed it ploughs through weak walls and keeps going, losing speed and
     health for each one; strong walls stop it */
  function driveCar(v, dt, aim, SC, SPD) {
    const nw = lwN(v), top = 24 * SPD * (1 - .65 * (v.pE || 0)) * (1 - .4 * (v.pWh || 0)) * (1 - .28 * nw) * Math.min(1, .45 + .55 * v.hp / vc(v).hp), a0 = Math.abs(v.sp);
    const tgt = IN.f > 0 ? top : IN.f < 0 ? -top * .35 : 0, acc = IN.f && Math.sign(IN.f) !== Math.sign(v.sp) && a0 > .5 ? 26 : IN.f ? 8 + 4 * SPD : 3;
    v.sp += cl(tgt - v.sp, -acc * dt, acc * dt); const grip = cl(v.sp / 5, -1, 1) * (1 - .6 * (v.pWh || 0)) * (1 - .25 * nw), y0 = v.yaw; v.yaw -= IN.s * 2 * dt * grip / (1 + a0 / 28) - (v.pWh || 0) * Math.sin(G.t * 1.7 + v.id) * .6 * dt * cl(v.sp / 8, -1, 1);
    // a missing front wheel drags the car toward that side
    const lw = v.lw || 0; v.yaw += (((lw & 2) ? 1 : 0) - ((lw & 1) ? 1 : 0)) * .55 * dt * cl(v.sp / 8, -1, 1);
    // too hard a turn too fast rolls it over
    const lat = Math.abs(v.sp * (v.yaw - y0) / dt), LIM = v.vt === 'armor' ? 17 : v.vt === 'truck' ? 20 : 23; v.rollT = lat > LIM ? (v.rollT || 0) + (lat - LIM) * dt : Math.max(0, (v.rollT || 0) - dt);
    if (v.rollT > .3) { v.rollT = 0; const f = fwd(v.yaw), sg = Math.sign(v.yaw - y0) || 1, sd = fwd(v.yaw + Math.PI / 2); tumble(v, -sd[0] * sg * a0 * .25, 2.5, -sd[2] * sg * a0 * .25, f[0] * sg * 3.2, 0, f[2] * sg * 3.2); return; }
    const d = fwd(v.yaw), sd = fwd(v.yaw + Math.PI / 2), a = Math.abs(v.sp), r = ramStep(v, d[0], d[2], v.sp, dt, RAMPUSH.car * vq(v, 'ms', 1) * (IN.f ? 1 : 0)); ramHurt(v, r); if (v.dead) return;
    if (r.stop) v.sp = a > 4 ? -v.sp * .15 : 0; else { v.sp = r.sp; v.x = cl(v.x + d[0] * v.sp * dt, 3, NX * BS - 3); v.z = cl(v.z + d[2] * v.sp * dt, 3, NZ * BS - 3); }
    // suspension: the body rides on springs, so it dips, bounces and leans; over an edge at speed it flies
    if (v.ox !== undefined && solidAt(v.x, v.y + 1.3, v.z) && !solidAt(v.ox, v.y + 1.3, v.oz)) { v.x = v.ox; v.z = v.oz; v.sp *= -.2; }
    const gy = Math.max(topAt(v.x, v.z, v.y + 1.2), SEA - 1.2); v.yvs = lp(v.yvs || 0, cl((v.y - (v.ly === undefined ? v.y : v.ly)) / dt, -20, a * .7), Math.min(1, 10 * dt)); v.ly = v.y;
    if (gy < v.y - .35 && a > 6) { const f = fwd(v.yaw); tumble(v, f[0] * v.sp - (v.vx || 0), Math.max(0, v.yvs), f[2] * v.sp - (v.vz || 0), 0, 0, 0); return; }
    v.svy = (v.svy || 0) + ((gy - v.y) * 150 - (v.svy || 0) * 13 - (gy < v.y - .02 ? 8 : 0)) * dt; v.y += v.svy * dt; if (v.y < gy - .1) { if (v.svy < -9) hurtVeh(v, (-v.svy - 9) * 4); v.y = gy - .1; v.svy = Math.max(0, v.svy); }
    if (v.y < SEA - .9) { v.sp *= Math.max(0, 1 - 3 * dt); if (v.y < SEA - 1.1) hurtVeh(v, 30 * dt); }
    const hf = topAt(v.x + d[0] * 1.8 * SC, v.z + d[2] * 1.8 * SC, v.y + 1.2), hb = topAt(v.x - d[0] * 1.8 * SC, v.z - d[2] * 1.8 * SC, v.y + 1.2), hl = topAt(v.x + sd[0] * .9 * SC, v.z + sd[2] * .9 * SC, v.y + 1.2), hr = topAt(v.x - sd[0] * .9 * SC, v.z - sd[2] * .9 * SC, v.y + 1.2);
    // body lean on its springs: into the ground's slope, out of a turn, down at the nose braking, down where a wheel is gone
    const tP = cl(Math.atan2(hf - hb, 3.6 * SC), -.45, .45) - cl((v.sp - (v.lsp === undefined ? v.sp : v.lsp)) / dt, -20, 20) * .006 + (((lw & 3) ? .07 : 0) - ((lw & 12) ? .07 : 0)), tR = cl(Math.atan2(hr - hl, 1.8 * SC), -.35, .35) + cl(lat, 0, 30) * Math.sign(v.yaw - y0) * .006 + (((lw & 5) ? .09 : 0) - ((lw & 10) ? .09 : 0));
    v.lsp = v.sp; v.ppv = (v.ppv || 0) + ((tP - v.pitch) * 110 - (v.ppv || 0) * 12) * dt; v.pitch += v.ppv * dt; v.rpv = (v.rpv || 0) + ((tR - v.roll) * 110 - (v.rpv || 0) * 12) * dt; v.roll += v.rpv * dt;
    v.vx = d[0] * v.sp; v.vz = d[2] * v.sp;
    if (vc(v).gun) { const ty = [v.x, v.y + 2.75 * SC, v.z + 0], want = dirTo(ty, aim); v.tur = Math.atan2(-want[0], -want[2]); v.tp = cl(Math.asin(cl(want[1], -1, 1)), -.25, .7); const bd = fwd(v.tur, v.tp), mz = [ty[0] + bd[0] * 1.6, ty[1] + bd[1] * 1.6, ty[2] + bd[2] * 1.6];
      if (IN.fire && v.cd <= 0) { v.cd = .1; shoot(mz, bd, 5, 1, .015); FX.snd('shot'); }
      if (IN.alt && v.cd2 <= 0) { v.cd2 = 1.4; launch('hrocket', mz, bd, true); FX.snd('launch'); } }
    else if (IN.fire && v.cd <= 0) { v.cd = .6; FX.snd('horn'); }
  }
  // an empty helicopter falls with the speed it had (a hard landing wrecks it); an empty jet glides on its momentum until it hits
  function idleVeh(v, dt) { if (v.k === 'heli' && !v.dead) { const gy = Math.max(topAt(v.x, v.z, v.y + .6), SEA); if (v.y > gy + .02) { v.vy = Math.max(-40, v.vy - 14 * dt); const ny = v.y + v.vy * dt; if (ny <= gy && v.vy < -10 && isAuth()) { v.y = gy; return killVeh(v, 1); } v.y = Math.max(gy, ny); v.x += v.vx * dt; v.z += v.vz * dt; v.vx *= .995; v.vz *= .995; v.roll += .25 * dt; } else { v.vy = 0; v.pitch = lp(v.pitch, 0, 4 * dt); v.roll = lp(v.roll, 0, 4 * dt); } }
    if (v.k === 'jet' && v.air && !v.dead && v.grace > 0) { v.grace -= dt; const d = fwd(v.yaw, 0); v.x += d[0] * v.sp * dt; v.z += d[2] * v.sp * dt; return; }
    if (v.k === 'jet' && v.air && !v.dead && isAuth()) { if (!v.fv) { const d = fwd(v.yaw, v.pitch); v.fv = [d[0] * v.sp, d[1] * v.sp, d[2] * v.sp]; } const F = v.fv; F[1] -= 7 * dt; const k = Math.max(0, 1 - .05 * dt); F[0] *= k; F[2] *= k; v.pitch = Math.atan2(F[1], Math.hypot(F[0], F[2])); v.roll += .3 * dt; v.sp = Math.hypot(F[0], F[1], F[2]); v.x += F[0] * dt; v.y += F[1] * dt; v.z += F[2] * dt; if (v.y <= Math.max(topAt(v.x, v.z, v.y + 1), SEA) || solidAt(v.x, v.y + .5, v.z)) killVeh(v, 1); }
    if ((v.k === 'tank' || v.k === 'car' || (v.k === 'jet' && !v.air)) && !v.dead) { const gy = Math.max(topAt(v.x, v.z, v.y + 1.45), SEA - 1.2); if (gy < v.y - .05) v.y = Math.max(gy, v.y - 14 * dt); }
    if (v.k === 'heli' && !v.dead && isAuth() && !v.air && Math.abs(v.vx || 0) + Math.abs(v.vz || 0) > .05) { const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt; if (!solidAt(nx, v.y + 1, nz)) { v.x = nx; v.z = nz; } const k = Math.max(0, 1 - 4 * dt); v.vx *= k; v.vz *= k; }
    if ((v.k === 'car' || v.k === 'tank') && !v.dead && Math.abs(v.sp) > .2 && isAuth()) { v.sp *= Math.max(0, 1 - (v.k === 'tank' ? 3 : 1.2) * dt); const d = fwd(v.yaw), nx = v.x + d[0] * v.sp * dt, nz = v.z + d[2] * v.sp * dt; if (topAt(nx, nz, v.y + 1.2) - v.y > .65 || solidAt(nx, v.y + 1, nz)) v.sp = 0; else { v.x = nx; v.z = nz; } } }
  /* ----- the spawn menu: a vehicle in front of you (a jet already flying, with you in it). The host numbers every
     new vehicle so all screens agree; wrecked ones that were spawned do not come back ----- */
  const canSpawn = () => !!G && (G.mode === 'sandbox' || G.mode === 'free' || (G.mode === 'sub' && myRole() === 'a')) && !G.over;
  function spawnSpot(k, vt) { const big = vt === 'airliner', yt = vt === 'yacht';
    const f = fwd(ME.yaw), gy = Math.max(topAt(ME.x, ME.z, ME.y + 1), SEA);
    if (k === 'jet') return { x: ME.x - f[0] * (big ? 40 : 4), y: Math.max(ME.y, gy) + (big ? 70 : 38), z: ME.z - f[2] * (big ? 40 : 4), yaw: ME.yaw, air: 1 };
    if (k === 'boat' && VEH[vt].big) { const c = VEH[vt], L = c.rb[3], W = c.rb[0], f2 = fwd(ME.yaw); for (let r = L * .5 + 30; r <= 420; r += 12) for (let a = 0; a < 16; a++) { const an = ME.yaw + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * TAU / 16, dd = fwd(an), x = ME.x + dd[0] * r, z = ME.z + dd[2] * r; let ok = x > L + 20 && z > L + 20 && x < NX * BS - L - 20 && z < NZ * BS - L - 20; for (let q = -L; q <= L && ok; q += L / 4) for (const o of [-W - 2, 0, W + 2]) if (topAt(x + f2[0] * q - f2[2] * o, z + f2[2] * q + f2[0] * o, SEA + 3) > SEA - .4) { ok = false; break; } if (ok) return { x, y: SEA - .55, z, yaw: ME.yaw }; } return null; }
    if (k === 'boat') { for (let r = 6; r <= 70; r += 4) for (let a = 0; a < 16; a++) { const an = ME.yaw + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * TAU / 16, d = fwd(an), x = ME.x + d[0] * r, z = ME.z + d[2] * r; let ok = true; for (const o of yt ? [[0, 0], [3, 0], [-3, 0], [0, 8], [0, -8], [5, 5], [-5, -5], [5, -5], [-5, 5]] : [[0, 0], [3, 0], [-3, 0], [0, 4], [0, -4]]) if (topAt(x + o[0], z + o[1], SEA + 1.5) > SEA - .3) { ok = false; break; } if (ok) return { x, y: SEA, z, yaw: ME.yaw }; } return null; }
    // a helicopter also needs open sky over its whole body (rotor and tail included): one spawned under a tree or a ledge
    // used to hit it on the way up hard enough to be wrecked at once. It looks ahead first, then to the sides and behind.
    // It faces the way you look, as it turns to once you are in: spawned side-on, it swung its tail into whatever was near.
    const hl = k === 'heli', dirs = hl ? [0, .6, -.6, 1.2, -1.2, Math.PI] : [0];
    for (const da of dirs) { const f2 = fwd(ME.yaw + da);
      for (let r = 7; r <= (hl ? 24 : 16); r += 1.5) { const x = ME.x + f2[0] * r, z = ME.z + f2[2] * r, y = topAt(x, z, ME.y + 4), yaw = hl ? ME.yaw : ME.yaw + Math.PI / 2; let ok = y > SEA - .2 && Math.abs(y - ME.y) < 3.2 && !G.vehs.some(u => !u.dead && Math.hypot(u.x - x, u.z - z) < 4 + (VEH[u.vt] && VEH[u.vt].rb ? VEH[u.vt].rb[3] * .6 : 2)); if (ok) for (const o of [[2, 0], [-2, 0], [0, 3], [0, -3]]) if (Math.abs(topAt(x + o[0], z + o[1], ME.y + 4) - y) > 1.6 || solidAt(x + o[0], y + 1.5, z + o[1])) { ok = false; break; }
        if (ok && hl && !skyClear(vt, x, y, z, yaw)) ok = false; if (ok) return { x, y, z, yaw }; } }
    if (!hl) return null;
    // no clear ground near: start it hovering, somewhere with open sky
    for (const da of dirs) { const f2 = fwd(ME.yaw + da), x = ME.x + f2[0] * 9, z = ME.z + f2[2] * 9, y = Math.max(topAt(x, z, ME.y + 30), gy) + 12; if (skyClear(vt, x, y, z, ME.yaw)) return { x, y, z, yaw: ME.yaw }; }
    return null;
  }
  /* ----- placing a plane, the Teardown way: an outline of it appears where you look, green where it fits and red where it
     does not; click puts it there and you climb in. It needs only a short strip of flat ground to take off ----- */
  let PLC = null;
  function startPlace(vt) { PLC = { vt, ok: false, f0: 1, j0: 1, a0: 1 }; toast('Click: place it here. Right click: cancel'); }
  function plcStep() { const P = PLC, c = VEH[P.vt], d = fwd(ME.yaw, ME.pitch), o = eye(), h = ray(o[0], o[1], o[2], d[0], d[1], d[2], 90);
    P.ok = false; if (h) { const x = h.px, z = h.pz, y = topAt(x, z, h.py + .6), sc = c.sc || 1, R = c.rb || [4.4 * sc, .5, 2.1 * sc, 5.5 * sc], f = fwd(ME.yaw);
      P.x = x; P.y = y; P.z = z; P.yaw = ME.yaw; P.vis = 1; let ok = y > SEA + .3 && Math.hypot(x - ME.x, z - ME.z) > 4;
      for (let a = -R[3]; a <= R[3] && ok; a += R[3] / 2) for (const s2 of [-R[0] * .6, 0, R[0] * .6]) { const px = x + f[0] * a - f[2] * s2, pz = z + f[2] * a + f[0] * s2; if (Math.abs(topAt(px, pz, y + 2) - y) > .8 || solidAt(px, y + 1.3, pz) || solidAt(px, y + 2.6, pz)) { ok = false; break; } }
      if (ok && G.vehs.some(u => !u.dead && Math.hypot(u.x - x, u.z - z) < R[3] + 3)) ok = false; P.ok = ok; } else P.vis = 0;
    const fe = IN.fire && !P.f0, ae = IN.alt && !P.a0; P.f0 = IN.fire; P.j0 = IN.jump; P.a0 = IN.alt;
    if (ae) { PLC = null; toast('Cancelled'); return; }
    if (fe) { if (P.ok) { PLC = null; reqSpawn(P.vt, { x: P.x, y: P.y, z: P.z, yaw: P.yaw }); } else { toast('Not here: it needs flat, open ground'); FX.snd('no'); } } }
  function reqSpawn(vt, at) {
    if (!canSpawn() || ME.dead || !VEH[vt]) return; const k = VEH[vt].b; if (G.vehs.filter(v => v.pad.temp && !v.dead).length >= 12) { toast('Twelve is the limit: wreck some first'); FX.snd('no'); return; }
    const s = at || spawnSpot(k, vt); if (!s) { toast(k === 'boat' ? 'No water near enough for a boat' : 'No room here: find open ground'); FX.snd('no'); return; }
    const m = { k, vt, x: q2(s.x), y: q2(s.y), z: q2(s.z), yaw: q2(s.yaw), air: s.air ? 1 : 0, by: myId, enter: at ? 1 : 0 };
    if (!online || MP.isHost()) addSpawned(Object.assign(m, { id: G.vehs.length + 1 }), true); else MP.to(MP.hostId, Object.assign({ t: 'vq' }, m));
  }
  function addSpawned(m, bcast) {
    if (!G || m.id !== G.vehs.length + 1 || !VEH[m.vt || m.k]) return; const v = mkVeh(m.id - 1, { k: VEH[m.vt || m.k].b, vt: m.vt || m.k, x: m.x, y: m.y, z: m.z, yaw: m.yaw, temp: 1 }); if (m.air) { v.air = true; v.sp = 52 * vq(v, 'spd', 1); v.grace = 2; } if (m.dead) v.dead = 1e9;
    G.vehs.push(v); if (bcast && online) MP.send(Object.assign({}, m, { t: 'vs' })); if (!m.dead) { FX.snd("spawn"); if (X) puffRing(v); } if (m.by === myId && (m.air || m.enter || (VEH[v.vt] && VEH[v.vt].big)) && !ME.veh && !ME.dead) { enterVeh(v); if (VEH[v.vt].big && v.drv === myId) toast('Aboard the ' + vc(v).n + ' - it sits out in open water'); }
  }
  // what E gets you into: the nearest free vehicle whose shape is within reach (measured to its sides, not its centre,
  // so a 150 m ship works from anywhere on deck or alongside, and a boat below a dock or beach is in reach)
  function nearVeh() { let best = null, bd = 1e9; for (const v of G.vehs) { if (v.dead || v.drv || Math.abs(v.x - ME.x) > 200 || Math.abs(v.z - ME.z) > 200) continue; const d0 = fwd(v.yaw), reach = v.k === 'boat' ? 4 : 2.6;
      for (const B of vBoxes(v)) { const rx = ME.x - B.x, rz = ME.z - B.z, lf = Math.abs(rx * d0[0] + rz * d0[2]) - B.hl, ls = Math.abs(rx * -d0[2] + rz * d0[0]) - B.hw, dy = Math.max(0, B.y0 - (ME.y + 1.7), ME.y - B.y1 - (v.k === 'boat' ? 1 : 0)), d = Math.hypot(Math.max(0, lf), Math.max(0, ls), dy);
        if (d < reach && d < bd) { bd = d; best = v; } } } return best; }
  // the tips of the main rotor (or rotors) in something hard: the rotor is gone and the helicopter drops
  const ROTP = { heli: [[0, 3.15, 0]], sheli: [[0, 2.7, .2]], hheli: [[0, 3.05, -2.5], [0, 3.7, 4.1]], tilt: [[-4.6, 3.9, 0], [4.6, 3.9, 0]] };
  function rotorStrike(v, x, y, z, SC) { const d = fwd(v.yaw);
    for (const r of ROTP[v.vt] || ROTP.heli) { const cx = x - d[0] * r[2] * SC, cy = y + r[1] * SC, cz = z - d[2] * r[2] * SC;
      for (let a = 0; a < 8; a++) { const px = cx + Math.cos(a * .785 + G.t * 3) * 4.3 * SC, pz = cz + Math.sin(a * .785 + G.t * 3) * 4.3 * SC, m = getB(Math.floor(px / BS), Math.floor(cy / BS), Math.floor(pz / BS));
        if (m && MAT[m & 63] && MAT[m & 63].hp >= 3) { FX.spark(px, cy, pz, 8); return true; } } }
    return false; }
  /* ----- vehicle against vehicle: two solid bodies meet, the way pieces hit each other. Each is a box with a weight.
     Where they touch, an impulse through the contact point stops them closing: the lighter one is thrown, the heavier
     barely slowed; a hit off the middle spins it, a hit high on its side rolls it. The energy the crumple takes is
     damage, most of it to the lighter one. Each screen works out the hits of the vehicles it moves; one moved by
     another screen with nobody in it is told what hit it ----- */
  const vOwn = v => v.drv === myId || (!v.drv && isAuth()), SDK = 1.45;
  function vBox(v) { const R = ramDims(v), d = fwd(v.yaw); let y0 = v.y + .15, y1 = v.y + R[2]; if (v.tb) { const u = qRot(v.tb.q, 0, R[2], 0)[1]; y0 = v.y + Math.min(0, u) - .1; y1 = v.y + Math.max(.5, u); }
    return { x: v.x, z: v.z, fx: d[0], fz: d[2], sx: -d[2], sz: d[0], hl: R[3], hw: R[0], y0, y1, h: R[2], cy: v.y + R[2] * .4 }; }
  /* the shapes vehicles bump each other with. One box fits a tank or a car, but a plane's box spanned its wings and
     filled the air around its nose and tail, and a helicopter's only covered the cabin. Planes: a narrow body box plus
     a thin wing box; helicopters: the cabin plus the tail boom. Each [half width, bottom, top, half length, how far back] */
  const VSHAPE = { swing: [[4, .3, 2.2, 6.2, 0], [12.6, .3, 1.5, 2.4, 2.2]], sheli: [[1, .4, 2, 2, 0], [.35, .9, 1.7, 2, 3.4]], heli: [[1.3, .5, 2.6, 2.6, 0], [.45, 1.2, 2.5, 2.4, 4.6]], hheli: [[1.8, .7, 3.5, 7.6, 0]],
    // the big ships follow the hull: a wide middle, the bow narrowing in steps, the stern (minus is toward the bow)
    carrier: [[9.4, -1.6, 5.75, 36.3, 5.7], [7.3, -1.6, 5.75, 3, -33.5], [3.6, -1.6, 5.75, 3, -39.5]],
    battleship: [[6, -1.6, 4.45, 23.7, 2.7], [5, -1.6, 4.45, 3.5, -24.5], [3.6, -1.6, 4.45, 3, -31], [1.6, -1.6, 4.45, 2, -35.5], [4.2, -1.6, 4.45, 4.6, 31]] };
  // a helicopter's body boxes (VSHAPE) at a position it is about to move to: any solid block inside them?
  // nothing in the way of a helicopter's body from where it sits to 14 m above
  function skyClear(vt, x, y, z, yaw) { const v = { vt, yaw }, d = fwd(yaw), SC = vq(v, 'sc', 1);
    for (let dy = .1; dy <= 14; dy += .25) if (heliHits(v, x, y + dy, z)) return false;
    // and the spinning blades, which reach further out than the body: every block cell under each rotor disc, all the way up
    const R = 4.3 * SC + 1, Rc = Math.ceil(R / BS);
    for (const r of ROTP[vt] || ROTP.heli) { const cx = x - d[0] * r[2] * SC, cz = z - d[2] * r[2] * SC, bx = Math.floor(cx / BS), bz = Math.floor(cz / BS);
      for (let ly = Math.floor((y + r[1] * SC) / BS); ly <= Math.floor((y + 14 + r[1] * SC) / BS); ly++)
        for (let i = -Rc; i <= Rc; i++) for (let j = -Rc; j <= Rc; j++) { if ((i * i + j * j) * BS * BS > R * R) continue; const m = getB(bx + i, ly, bz + j); if (m && MAT[m & 63] && MAT[m & 63].hp >= 3) return false; } }
    return true; }
  function heliHits(v, x, y, z) {
    const S = VSHAPE[v.vt] || VSHAPE.heli, d = fwd(v.yaw), fx = d[0], fz = d[2], sx = -d[2], sz = d[0];
    for (const b of S) {
      const cx = x - fx * b[4], cz = z - fz * b[4], ys = [y + b[1] + .35, y + (b[1] + b[2]) * .5, y + b[2] - .15];
      for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const l = b[3] * i / 2, w = b[0] * j * .92, px = cx + fx * l + sx * w, pz = cz + fz * l + sz * w; for (const py of ys) if (solidAt(px, py, pz)) return true; }
    }
    return false;
  }
  function vBoxes(v) { const b = vBox(v), c = vc(v); let S = VSHAPE[v.vt];
    if (!S && v.k === 'jet') { const R = ramDims(v), sc = vq(v, 'sc', 1), fw = (FUSW[v.vt] || 1) * sc, wy = (WINGY[v.vt] || 1.05) * sc; S = [[fw, R[1], R[2], R[3], 0], [R[0], Math.max(R[1], wy - .45), wy + .5, R[3] * .3, R[3] * ({ jet: .28, ijet: .2 }[v.vt] || .03)]]; }
    if (!S || v.tb) return [b];
    return S.map(s => { const y0 = v.y + s[1], y1 = v.y + s[2]; return Object.assign({}, b, { x: v.x - b.fx * s[4], z: v.z - b.fz * s[4], hw: s[0], hl: s[3], y0: Math.max(b.y0, y0 - .15), y1, h: s[2], cy: (y0 + y1) / 2 }); }); }
  // how a vehicle is moving: its centre's velocity and its spin about the vertical
  function vVel(v) { if (!vOwn(v)) return [v.ev ? v.ev[0] : 0, v.ev ? v.ev[1] : 0, v.ev ? v.ev[2] : 0, 0]; if (v.tb) return [v.tb.v[0], v.tb.v[1], v.tb.v[2], v.tb.w[1]];
    if (v.k === 'heli') return [v.vx || 0, v.vy || 0, v.vz || 0, v.yr || 0];
    if (v.k === 'jet' && v.air && v.fv) return [v.fv[0], v.fv[1], v.fv[2], v.yr || 0];
    const d = fwd(v.yaw, v.k === 'jet' && v.air ? v.pitch : 0), s = v.sp || 0, sl = v.sl || [0, 0]; return [d[0] * s + sl[0], d[1] * s, d[2] * s + sl[1], v.yr || 0]; }
  const obbC = B => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [B.x + B.fx * B.hl * a + B.sx * B.hw * b, B.z + B.fz * B.hl * a + B.sz * B.hw * b]);
  const obbIn = (B, p) => { const rx = p[0] - B.x, rz = p[1] - B.z; return Math.abs(rx * B.fx + rz * B.fz) <= B.hl && Math.abs(rx * B.sx + rz * B.sz) <= B.hw; };
  // two boxes seen from above: how far they overlap along the axis where it is least (the normal points from A to B), and where
  function obbHit(A, B) { const dx = B.x - A.x, dz = B.z - A.z; let best = 1e9, nx = 0, nz = 0;
    for (const [ax, az] of [[A.fx, A.fz], [A.sx, A.sz], [B.fx, B.fz], [B.sx, B.sz]]) { const ra = A.hl * Math.abs(A.fx * ax + A.fz * az) + A.hw * Math.abs(A.sx * ax + A.sz * az), rb = B.hl * Math.abs(B.fx * ax + B.fz * az) + B.hw * Math.abs(B.sx * ax + B.sz * az), c = dx * ax + dz * az, o = ra + rb - Math.abs(c);
      if (o <= 0) return null; if (o < best) { best = o; const sg = c < 0 ? -1 : 1; nx = ax * sg; nz = az * sg; } }
    let px = 0, pz = 0, n = 0; for (const p of obbC(B)) if (obbIn(A, p)) { px += p[0]; pz += p[1]; n++; } for (const p of obbC(A)) if (obbIn(B, p)) { px += p[0]; pz += p[1]; n++; }
    if (n) { px /= n; pz /= n; } else { px = (A.x + B.x) / 2; pz = (A.z + B.z) / 2; } return { pen: best, nx, nz, px, pz }; }
  // a change of speed and spin from a hit. A car or tank that is knocked sideways or spun becomes a free body (it slides and
  // spins on its wheels, or rolls) until it settles; along its length it just speeds up or slows down
  function vKick(v, dvx, dvy, dvz, wx, wy, wz) { if (v.dead) return;
    if (v.tb) { const T = v.tb; T.v[0] += dvx; T.v[1] += dvy; T.v[2] += dvz; T.w[0] += wx; T.w[1] += wy; T.w[2] += wz; T.still = 0; T.rest = 0; v.flip = 0; T.free = .25; return; }
    if (tumbles(v)) { const f = fwd(v.yaw), s = v.sp || 0, lat = dvx * -f[2] + dvz * f[0], along = dvx * f[0] + dvz * f[2];
      if (Math.abs(lat) > .9 || Math.abs(wy) > .35 || Math.hypot(wx, wz) > .5 || dvy > 1.2) { v.vx = f[0] * s; v.vz = f[2] * s; tumble(v, dvx, Math.max(0, dvy), dvz, wx, wy, wz); if (v.tb) v.tb.free = .25; } else v.sp = s + along; if (!v.drv) v.shoved = .6; return; }
    if (v.k === 'heli') { v.vx = (v.vx || 0) + dvx; v.vy = (v.vy || 0) + dvy; v.vz = (v.vz || 0) + dvz; v.yr = (v.yr || 0) + wy; v.roll += cl(wx + wz, -.5, .5) * .4; if (!v.drv) v.shoved = .6; return; }
    const f = fwd(v.yaw), along = dvx * f[0] + dvz * f[2]; v.sp = Math.max(v.k === 'jet' && v.air ? 8 : -30, (v.sp || 0) + along); v.sl = [(v.sl ? v.sl[0] : 0) + dvx - f[0] * along, (v.sl ? v.sl[1] : 0) + dvz - f[2] * along]; v.yr = (v.yr || 0) + wy;
    if (v.k === 'jet' && v.air) { v.roll += cl(wx + wz, -.8, .8) * .5; v.pitch += cl(dvy * .02, -.3, .3); if (v.fv) { v.fv[0] += dvx; v.fv[1] += dvy; v.fv[2] += dvz; v.sl = [0, 0]; } } if (!v.drv) v.shoved = .6; }
  function vehHits(dt) { const L = G.vehs;
    // what a hit left behind: a slide and a spin that friction takes away; and every vehicle's speed as seen on this screen
    for (const v of L) { if (v.dead) { v.ox = undefined; continue; } if (v.ox !== undefined) { const k = Math.min(1, 12 * dt), e = v.ev || (v.ev = [0, 0, 0]); e[0] += (cl((v.x - v.ox) / dt, -90, 90) - e[0]) * k; e[1] += (cl((v.y - v.oy) / dt, -40, 40) - e[1]) * k; e[2] += (cl((v.z - v.oz) / dt, -90, 90) - e[2]) * k; } v.ox = v.x; v.oy = v.y; v.oz = v.z;
      if (v.k === 'heli' && (v.pR || 0) >= 1 && !v.rBoom && vOwn(v)) { v.rBoom = 1; const sc = vq(v, 'sc', 1); for (const r of ROTP[v.vt] || ROTP.heli) { const d = fwd(v.yaw), hx = v.x - d[0] * r[2] * sc, hy = v.y + r[1] * sc, hz = v.z - d[2] * r[2] * sc; FX.boom(hx, hy, hz, 1.8, true); submit(['s', hx, hy, hz, 1.5, 2]); } hurtVeh(v, vc(v).hp * .12, 1); if (v.drv === myId) { FX.kick(1); toast('Rotor gone - you are going down'); } }
      if (v.colT > 0) v.colT -= dt; if (vOwn(v) && v.sd > 0) { const cap = vc(v).hp * (1 - v.sd * (v.k === 'tank' ? SDK * .5 : SDK)); if (v.hp > cap) hurtVeh(v, v.hp - Math.max(0, cap), 1); if (v.dead) continue; } if (!vOwn(v) || v.tb) continue;
      if (v.yr) { v.yaw += v.yr * dt; v.yr *= Math.max(0, 1 - (v.k === 'heli' ? 2 : 3.5) * dt); if (Math.abs(v.yr) < .02) v.yr = 0; }
      if (v.sl) { const nx = v.x + v.sl[0] * dt, nz = v.z + v.sl[1] * dt; if (!solidAt(nx, v.y + 1, nz)) { v.x = nx; v.z = nz; } else v.sl[0] = v.sl[1] = 0; const sp = Math.hypot(v.sl[0], v.sl[1]), dec = (v.k === 'boat' ? 2.5 : 7) * dt; if (sp <= dec) v.sl = null; else { v.sl[0] *= (sp - dec) / sp; v.sl[1] *= (sp - dec) / sp; } } }
    for (let i = 0; i < L.length; i++) { const A = L[i]; if (A.dead) continue; for (let j = i + 1; j < L.length; j++) { const B = L[j]; if (B.dead) continue;
      const oA = vOwn(A), oB = vOwn(B); if (!oA && !oB) continue;
      // an empty vehicle the host moves, hit by someone else's: their screen works that hit out
      if ((oA && !oB && !A.drv && B.drv) || (oB && !oA && !B.drv && A.drv)) continue;
      const rA = Math.max(A.k === 'jet' ? 6 : 4, ramDims(A)[3] + ramDims(A)[0]), rB = Math.max(B.k === 'jet' ? 6 : 4, ramDims(B)[3] + ramDims(B)[0]); if (Math.abs(A.x - B.x) > rA + rB || Math.abs(A.z - B.z) > rA + rB) continue;
      let bA = null, bB = null, h = null, oy = 0; for (const a of vBoxes(A)) for (const b of vBoxes(B)) { const o = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if (o <= 0) continue; const k = obbHit(a, b); if (k && (!h || k.pen > h.pen)) { h = k; bA = a; bB = b; oy = o; } } if (!h) continue;
      const VA = vVel(A), VB = vVel(B), mA = vmass(A), mB = vmass(B), IA = mA * (bA.hw * bA.hw + bA.hl * bA.hl) / 3, IB = mB * (bB.hw * bB.hw + bB.hl * bB.hl) / 3;
      // one sitting on the other: the upper one rests on it
      if (oy < h.pen && oy < .7) { const up = bA.y0 > bB.y0 ? A : B, lo = up === A ? B : A, ub = up === A ? bA : bB; if (vOwn(up)) { up.y += oy; if (up.tb) up.tb.v[1] = Math.max(up.tb.v[1], 0); else if (up.k === 'heli') up.vy = Math.max(up.vy || 0, 0); } continue; }
      let nx = h.nx, nz = h.nz; const cy = (Math.max(bA.y0, bB.y0) + Math.min(bA.y1, bB.y1)) / 2, ax = h.px - A.x, az = h.pz - A.z, bx = h.px - B.x, bz = h.pz - B.z;
      // pushed apart only as far as they overlap, the lighter one more
      const iA = oA ? 1 / mA : 0, iB = oB ? 1 / mB : 0, sep = Math.max(0, h.pen - .02); if (iA + iB > 0) { const kA = sep * iA / (iA + iB), kB = sep * iB / (iA + iB);
        if (kA && !solidAt(A.x - nx * kA, A.y + 1, A.z - nz * kA)) { A.x -= nx * kA; A.z -= nz * kA; } if (kB && !solidAt(B.x + nx * kB, B.y + 1, B.z + nz * kB)) { B.x += nx * kB; B.z += nz * kB; } }
      const ux = VB[0] + VB[3] * bz - (VA[0] + VA[3] * az), uz = VB[2] - VB[3] * bx - (VA[2] - VA[3] * ax), vn = ux * nx + uz * nz; if (vn > -.25) continue;
      // the impulse: it stops the closing (a little bounce: crumpling eats the rest), and friction along the contact
      const cA = az * nx - ax * nz, cB = bz * nx - bx * nz, den = 1 / mA + 1 / mB + cA * cA / IA + cB * cB / IB, e = .12, jn = -(1 + e) * vn / den;
      let tx = ux - vn * nx, tz = uz - vn * nz; const vt = Math.hypot(tx, tz); let jt = 0; if (vt > 1e-3) { tx /= vt; tz /= vt; const tA = az * tx - ax * tz, tB = bz * tx - bx * tz; jt = -Math.min(vt / (1 / mA + 1 / mB + tA * tA / IA + tB * tB / IB), .45 * jn); }
      const Jx = jn * nx + jt * tx, Jz = jn * nz + jt * tz, El = .5 * vn * vn * (1 - e * e) / den;
      // the spin each gets, and (for a car or tank) the roll and pitch from where on its side the hit lands
      const kick = (v, b, sg, rx, rz, m, I) => { const jx = Jx * sg, jz = Jz * sg, wy = (rz * jx - rx * jz) / I; let wx = 0, wz = 0;
        if (tumbles(v)) { const ry = cy - b.cy, tX = ry * jz, tZ = -ry * jx, tf = tX * b.fx + tZ * b.fz, ts = tX * b.sx + tZ * b.sz, hh = b.h * .5, Ir = m * (b.hw * b.hw + hh * hh) / 3, Ip = m * (b.hl * b.hl + hh * hh) / 3, kr = tf / Ir * .7, kp = ts / Ip * .7; wx = b.fx * kr + b.sx * kp; wz = b.fz * kr + b.sz * kp; }
        return [jx / m, 0, jz / m, wx, wy, wz]; };
      const dA = kick(A, bA, -1, ax, az, mA, IA), dB = kick(B, bB, 1, bx, bz, mB, IB), P = [h.px, cy, h.pz];
      const hA = El * mB / (mA + mB) * (RAMDK[A.k] || .7) * 1.6, hB = El * mA / (mA + mB) * (RAMDK[B.k] || .7) * 1.6, big = El > 18 && !(A.colT > 0 && B.colT > 0);
      if (oA) { vKick(A, ...dA); if (hA > 3) { hurtVeh(A, hA, 1); partHit(A, P[0], P[1], P[2], Math.min(.5, hA * .004), 1); } }
      if (oB) { vKick(B, ...dB); if (hB > 3) { hurtVeh(B, hB, 1); partHit(B, P[0], P[1], P[2], Math.min(.5, hB * .004), 1); } }
      else if (!B.drv) netSend({ t: 'vd', id: B.id, d: q2(hB), x: q2(P[0]), y: q2(P[1]), z: q2(P[2]), i: dB.map(q2) });
      if (!oA && !A.drv) netSend({ t: 'vd', id: A.id, d: q2(hA), x: q2(P[0]), y: q2(P[1]), z: q2(P[2]), i: dA.map(q2) });
      if (big) { A.colT = B.colT = .3; const cr = Math.min(1.3, .35 + Math.sqrt(El) * .04); for (const [v, o] of [[A, oA], [B, oB]]) { FX.vehCarve(v, P[0], P[1], P[2], cr); if (o || !v.drv) netSend({ t: 'vd', id: v.id, d: 0, x: q2(P[0]), y: q2(P[1]), z: q2(P[2]), r: q2(cr) }); }
        FX.spark(P[0], P[1], P[2], 6); if (El > 90) FX.boom(P[0], P[1], P[2], Math.min(1.8, .6 + El * .003), false); FX.snd('ram'); if (A.drv === myId || B.drv === myId) FX.kick(Math.min(1, El / 300)); } } }
  }
  /* ----- one step of the match (60 a second) ----- */
  /* ----- missile lock: hold the crosshair on an aircraft and the lock builds; one flying straight locks fast, one that keeps
     turning takes much longer. Once locked it stays locked, and the next two missiles you fire chase it. A stealth bomber
     can never be locked. Who can lock: fighters (not the stealth bomber or the airliner), helicopters and the flak tank ----- */
  const canLock = v => v && !v.dead && ((v.k === 'jet' && !vc(v).civ && !vc(v).stealth) || v.k === 'heli' || v.vt === 'ftank');
  const lockable = (u, v) => u !== v && !u.dead && isAir(u) && !vc(u).stealth && (u.air || (u.k === 'heli' && u.y > topAt(u.x, u.z, u.y + 1) + 3));
  function lockStep(dt) { const v = ME.veh; if (!canLock(v)) { ME.lk = null; return; } const L = ME.lk || (ME.lk = { id: 0, t: 0, on: 0, n: 0, str: 0 });
    if (L.on) { const u = G.vehs[L.id - 1]; if (!u || !lockable(u, v) || Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z) > 900 || L.n <= 0) { L.on = 0; L.id = 0; L.t = 0; } return; }
    const q = vehCam(v), d = fwd(ME.yaw, ME.pitch); let best = null, bc = .988;
    for (const u of G.vehs) { if (!lockable(u, v)) continue; const dx = u.x - q[0], dy = u.y + 1 - q[1], dz = u.z - q[2], dl = Math.hypot(dx, dy, dz); if (dl > 650 || dl < 12) continue; const c = (dx * d[0] + dy * d[1] + dz * d[2]) / dl; if (c > bc) { bc = c; best = u; } }
    for (const u of G.vehs) { const t = Math.abs(angd(u.yaw, u.lkY === undefined ? u.yaw : u.lkY)) / Math.max(dt, 1e-3); u.lkS = lp(u.lkS || 0, t, Math.min(1, 4 * dt)); u.lkY = u.yaw; }
    if (!best) { L.t = Math.max(0, L.t - dt * .7); if (!L.t) L.id = 0; return; }
    if (best.id !== L.id) { L.id = best.id; L.t = 0; L.k = 0; }
    L.str = best.lkS < .2 ? 1 : 0; L.t = Math.min(1, L.t + dt * (L.str ? 1.1 : .32));
    const k4 = Math.floor(L.t * 4); if (k4 > (L.k || 0) && k4 < 4 && v.drv === myId) FX.snd('click'); L.k = k4;
    if (L.t >= 1) { L.on = 1; L.n = 2; FX.snd('click'); FX.snd('click'); toast('LOCKED: your next 2 missiles will chase ' + vc(best).n); } }
  // the lock a missile fired now should carry (and use one up)
  const seek = () => { const L = ME.lk; if (!L || !L.on || L.n <= 0) return 0; L.n--; return L.id; };
  function simTick(dt) {
    G.t += dt; if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
    if (G.slow > 0) { G.slow -= dt; dt *= .4; }
    if (ME.dead) { ME.dead -= dt; const cw = ME.crash && G.vehs[ME.crash.id - 1]; if (cw) { ME.x = cw.x; ME.y = cw.y + 1; ME.z = cw.z; ME.vx = ME.vy = ME.vz = 0; } const C = ME.crash; if (C && C.live && cw && cw.wk && cw.wk.q.length && ME.dead < .2 && (C.wt = (C.wt || 0) + dt) < 8) ME.dead = .2;
      if (ME.dead <= 0) { ME.crash = null; if (C && C.live && cw) { const a = Math.random() * TAU; let px = cw.x + Math.cos(a) * 4, pz = cw.z + Math.sin(a) * 4; if (solidAt(px, cw.y + 1, pz)) { px = cw.x; pz = cw.z; } ME.x = px; ME.z = pz; ME.y = Math.max(topAt(px, pz, cw.y + 3), SEA) + .05; ME.hp = C.hpL; ME.dead = 0; ME.vx = ME.vy = ME.vz = 0; ME.fuel = 2.2; toast('You crawled out of the wreck'); FX.snd('spawn'); } else { spawnMe(G.cfg.seat || 0); FX.snd('spawn'); } } }
    if (!ME.dead && ME.hp < 100 && !(ME.wr && ME.wr.burn)) { ME.safe = (ME.safe || 0) + dt; if (ME.safe > 3) ME.hp = Math.min(100, ME.hp + Math.min(30, 1.2 * Math.pow(1.9, ME.safe - 3)) * dt); } else if (ME.wr && ME.wr.burn) ME.safe = 0;
    if (ME.dead) { } else if (ME.wr) { const w = G.vehs[ME.wr.id - 1]; if (!w || !w.dead) ME.wr = null; else { ME.x = w.x; ME.y = w.y + 1; ME.z = w.z; ME.vx = ME.vy = ME.vz = 0; if (ME.wr.burn) { ME.hp -= 7 * dt; if (ME.hp <= 0) { ME.wr = null; ME.hp = 0; ME.dead = 4.5; ME.crash = { id: w.id, rt: 0, a: ME.yaw + Math.PI, why: 'Burned in the wreck', n: vc(w).n }; FX.snd('ko'); } } } }
    else if (ME.veh) { const t0 = G.prof ? performance.now() : 0; lockStep(dt); driveVeh(ME.veh, dt); if (G.prof) G.prof.drv = Math.max(G.prof.drv || 0, performance.now() - t0); if (ME.veh) { ME.x = ME.veh.x; ME.y = ME.veh.y; ME.z = ME.veh.z; } }
    else { if (hsBlind()) { IN.f = IN.s = IN.fire = IN.alt = IN.jump = 0; } stepMe(dt); if (!G.over && !(G.mode === 'hide' && (myRole() === 'h' || hsBlind()))) footWeapons(dt); }
    for (const v of G.vehs) { if (v.dead && !v.wk && v.dead < 1e8 && ((G.t * 4 + v.id) | 0) % 8 === 0 && topAt(v.x, v.z, v.y + .5) < v.y - .5 && v.y > SEA - 1) v.wk = { vx: 0, vy: 0, vz: 0, sp: 0, sr: 0, own: false, hitT: 1, ac: 0, t: 0, gT: 0, nb: 9, q: [], sp0: 0 };
      if (v.dead && v.wk) stepWreck(v, dt); if (v.dead) { if (isAuth()) { v.dead -= dt; if (v.dead <= 0) { if (v.pad.temp) v.dead = 1e9; else { resetVeh(v); netSend({ t: 'vr', id: v.id }); } } } } else if (v.drv !== myId) { if (v.ai) aiStep(v, dt); else if (v.drv) netVeh(v, dt); else if (v.tb && isAuth()) { tumbleStep(v, dt); vuSend(v, dt, !v.tb); } else if (v.shoved > 0 && isAuth()) { v.shoved -= dt; vuSend(v, dt); idleVeh(v, dt); } else if (v.netT > 0) { v.netT -= dt; netVeh(v, dt); } else { idleVeh(v, dt); if (v.leak && v.dis && isAuth()) hurtVeh(v, vc(v).hp * .02 * dt); } } v.rot += dt * (v.drv || v.air ? 26 : 0); if (v.rec > 0) v.rec -= dt * 3; }
    vehHits(dt);
    const tq = G.prof ? performance.now() : 0; for (let k = 0; k < 2 && MEGAQ.length; k++) submit(MEGAQ.shift()); for (const p of G.projs) stepProj(p, dt); if (G.projs.some(p => p.gone)) G.projs = G.projs.filter(p => !p.gone); if (G.prof) G.prof.prj = Math.max(G.prof.prj || 0, performance.now() - tq);
    stepCalls(dt);
    if (isAuth()) { for (const c of G.chain) { c.t -= dt; if (c.t <= 0) { c.done = 1; hostEdit(['s', q2(c.x), q2(c.y), q2(c.z), c.r], 0); } } if (G.chain.length) G.chain = G.chain.filter(c => !c.done); if (G.chain.length > 40) G.chain.length = 40; }
    if (isAuth() && G.fires.length) { for (const f of G.fires) { f.t -= dt; if (f.t > 0) continue; hostEdit(['s', (f.x + .5) * BS, (f.y + .5) * BS, (f.z + .5) * BS, .9, 3], 0); let moved = false; for (let i = 0; i < 16 && !moved; i++) { const x = f.x + ((rnd() * 5) | 0) - 2, y = f.y + ((rnd() * 5) | 0) - 2, z = f.z + ((rnd() * 5) | 0) - 2, m = getB(x, y, z); if (m === 5 || m === 14 || m === 24 || m === 28 || m === 29 || m === 30) { f.x = x; f.y = y; f.z = z; moved = true; } } if (!moved || --f.n <= 0) f.dead = 1; else f.t = .45 + rnd() * .5; } G.fires = G.fires.filter(f => !f.dead); }
    const tf = G.prof ? performance.now() : 0; flushEdits(); if (G.prof) G.prof.fl = Math.max(G.prof.fl || 0, performance.now() - tf);
  }
