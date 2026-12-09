/* ---------- playing: walking about, using things, the HUD, sound ---------- */
const $ = id => document.getElementById(id);
const ME = { id: 1, floor: 2, x: 0, z: 0, a: 0, pitch: 0, name: 'Keeper' };
let N = null, isHost = true, roster = [{ id: 1, name: 'Keeper', col: '#ffd23f' }], others = {}, keys = {}, useDown = false, holdK = null, cur = null, shownAng = 0, tNow = 0, paused = false, fade = 0, mode = 'menu', dispS = {}, crD = 135, introT = 0;
const TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
/* sound: all made here, nothing loaded */
let AC = null, seaG = null, mute = false;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const n = AC.sampleRate * 3, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .985 + (Math.random() * 2 - 1) * .09; d[i] = v * (.6 + .4 * Math.sin(i / n * TAU * 2)); }
  const s = AC.createBufferSource(); s.buffer = b; s.loop = true; seaG = AC.createGain(); seaG.gain.value = 0; s.connect(seaG); seaG.connect(AC.destination); s.start();
}
function tone(f, d = .15, type = 'sine', v = .12, slide = 0, delay = 0) { if (!AC || mute) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function hiss(d = .2, v = .12, freq = 900) { if (!AC || mute) return; const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); }
const SND = {
  ship: () => { tone(660, .5, 'triangle', .05); tone(660, .5, 'triangle', .05, 0, .7); }, home: () => { [523, 659, 784].forEach((f, i) => tone(f, .3, 'triangle', .09, 0, i * .12)); }, wreck: () => { hiss(1.2, .2, 400); tone(90, 1, 'sawtooth', .1, -50); },
  horn: () => { tone(98, 2.2, 'sawtooth', .16); tone(147, 2.2, 'sawtooth', .08); }, arrive: () => { tone(48, 2.4, 'sawtooth', .22, 30); hiss(1.5, .12, 200); }, hit: () => { hiss(.6, .3, 300); tone(60, .5, 'square', .2, -30); },
  flee: () => { tone(300, 1.6, 'sawtooth', .1, -240); }, arm: () => { hiss(.5, .25, 500); tone(70, .7, 'sawtooth', .16); }, bash: () => { hiss(.12, .25, 1200); tone(140, .1, 'square', .12); }, ding: () => { tone(1320, .5, 'sine', .1); tone(1760, .6, 'sine', .06, 0, .1); },
  take: () => hiss(.15, .12, 1500), feed: () => { hiss(.5, .2, 700); tone(180, .4, 'sawtooth', .06, 200); }, scoop: () => hiss(.22, .16, 1800), thump: () => { hiss(.15, .2, 500); tone(110, .12, 'sine', .14); }, rope: () => { for (let i = 0; i < 5; i++) tone(500 + i * 30, .06, 'square', .04, 0, i * .12); },
  window: () => { hiss(.8, .22, 2500); tone(200, .2, 'square', .08); }, shut: () => tone(150, .12, 'square', .14), jam: () => { for (let i = 0; i < 4; i++) tone(240, .08, 'square', .1, 0, i * .1); }, unjam: () => tone(520, .2, 'triangle', .1, 200),
  fuse: () => { hiss(.2, .3, 4000); tone(60, .4, 'sawtooth', .1); }, fixed: () => tone(440, .25, 'triangle', .1, 300), brood: () => { tone(900, .1, 'square', .05, 400); tone(1100, .1, 'square', .05, 400, .12); }, whack: () => { hiss(.1, .3, 900); tone(600, .2, 'square', .06, -400); },
  stolen: () => tone(300, .15, 'square', .05, -100), rescued: () => { tone(660, .2, 'triangle', .1); tone(880, .3, 'triangle', .1, 0, .15); }, decoy: () => tone(420, .8, 'sine', .07, -100), snuff: () => hiss(.4, .15, 3000), bolt: () => { hiss(2.2, .35, 220); },
  flooded: () => hiss(1, .3, 500), wet: () => tone(140, .2, 'square', .08), barred: () => tone(120, .2, 'square', .16), sunrise: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 1.2, 'triangle', .08, 0, i * .3)); }, flash: () => { hiss(2, .3, 6000); [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.5, 'triangle', .1, 0, i * .1)); },
};
const SAY = { ship: 'A ship is coming in', home: 'A ship is home!', wreck: 'A ship was lost on the rocks', arrive: 'IT IS AT THE TOWER', flee: 'It fled from the light', arm: e => e.w === 'lamp' ? 'An arm is on the lamp-room glass!' : e.w === 'dw' ? 'It has grabbed the dumbwaiter!' : 'It is at the door: bar it!',
  hit: 'The tower shakes!', jam: 'The gears have jammed', window: 'A window blew open downstairs', fuse: 'A fuse has blown', brood: 'Something small crawled in', decoy: 'Wreckers have lit a false lamp', snuff: 'The false lamp is out', flooded: 'The basement flooded!', wet: 'The chute is under water: pump first',
  rescued: 'A sailor is safe', sunrise: 'SUNRISE: EVERY KEEPER, PULL A LEVER!', ding: 'Coal is at the top' };
function events(list) { for (const e of list) { if (SND[e.e]) SND[e.e](); const s = SAY[e.e]; if (s) toast(typeof s === 'function' ? s(e) : s, /arrive|hit|arm|sunrise|flooded/.test(e.e)); if (e.e === 'hit' || e.e === 'arrive') shakeT = .6; if (e.e === 'flash') whiteT = 2.5; } }
let shakeT = 0, whiteT = 0, toasts = [];
function toast(s, bad) { toasts.push({ s, bad, t: 3.2 }); if (toasts.length > 4) toasts.shift(); drawToasts(); }
function drawToasts() { $('toast').innerHTML = toasts.map(t => `<div class="${t.bad ? 'bad' : ''}">${t.s}</div>`).join(''); }
/* what can I use right now, and what does it say */
function label(k) {
  const p = N.pl[ME.id] || {}, dw = N.dw, P = N.P;
  switch (k) {
    case 'wheel': return N.holder === ME.id ? 'Let go of the rail' : N.holder ? null : 'Take the turning rail: aim the beam';
    case 'fire': return p.carry === 'bucket' ? 'Load the lamp' : null;
    case 'hatch': return dw.st === 'top' && !p.carry ? 'Take the coal bucket' : null;
    case 'horn': return N.horn <= 0 ? 'Sound the foghorn' : null;
    case 'crank': return N.jam ? 'HOLD: crank the gears free' : null;
    case 'lens': return N.salt > .15 ? 'HOLD: wipe the lens' : null;
    case 'lever': return N.fin ? 'HOLD: PULL THE LEVER' : null;
    case 'down': return ME.floor === 2 ? (P >= 2 ? 'Go down the stairs' : null) : P >= 3 ? 'Go down to the basement' : null;
    case 'up': return 'Go up the stairs';
    case 'armlamp': return N.arms.some(a => a.w === 'lamp') ? 'Beat the arm off the glass!' : null;
    case 'armdw': return N.arms.some(a => a.w === 'dw') ? 'Beat the arm off the dumbwaiter!' : null;
    case 'win0': case 'win1': return N.wins[+k[3]] ? 'Shut the window' : null;
    case 'winch': return N.f.wreck && N.crew > N.crewUp && N.t > N.len * .25 ? 'HOLD: winch the crew up' : null;
    case 'rope': return dw.st === 'down' && dw.load > 0 ? 'Pull the rope: send coal up' : null;
    case 'dw': return p.carry === 'coal' && dw.st === 'down' && dw.load < 3 ? `Tip coal in (${dw.load}/3)` : null;
    case 'bin': return !p.carry && N.bin > 0 ? 'Shovel coal' : null;
    case 'door': return N.arms.some(a => a.w === 'door') ? 'HOLD: bar the door' : null;
    case 'brood': return N.brood > 0 && ME.floor === (P >= 3 ? 0 : 1) ? 'Whack it!' : null;
    case 'pile': return !p.carry ? 'HOLD: dig coal' : null;
    case 'chute': return p.carry === 'coal' ? 'Send coal up the chute' : null;
    case 'pump': return N.f.flood && N.flood > .05 ? 'HOLD: pump the water out' : null;
    case 'fuse': return !N.fuse && P >= 3 ? 'Swap the fuse' : null;
  }
  return null;
}
function findStation() {
  let best = null, bd = 9;
  for (const s of ST) {
    if (s.f !== ME.floor) continue; const a = s.k === 'armlamp' ? N.cr.a : s.k === 'wheel' ? Math.atan2(ME.z, ME.x) : s.a, x = Math.cos(a) * s.r, z = Math.sin(a) * s.r, d = Math.hypot(x - ME.x, z - ME.z); if (d > 2.1) continue;
    const l = label(s.k); if (!l) continue; const da = Math.abs(angd(Math.atan2(z - ME.z, x - ME.x), ME.a)); if (d > .9 && da > 1.05) continue;
    const sc = d + da * .8 + (s.k === 'wheel' ? 1.2 : 0); if (sc < bd) { bd = sc; best = { s, l }; }
  }
  if (N.holder === ME.id) best = { s: ST[0], l: 'Let go of the rail' };
  return best;
}
function doAct(k) { if (isHost) act(N, ME.id, k); else MP.to(MP.hostId, { t: 'u', k }); }
function setHold(k) { if (holdK === k) return; holdK = k; if (isHost) { if (N.pl[ME.id]) { N.pl[ME.id].hold = k; if (k && N.holder === ME.id) N.holder = 0; } } else MP.to(MP.hostId, { t: 'h', k }); }
function goFloor(f) { ME.floor = f; const a = ME.a; ME.x = Math.cos(a) * 1.9; ME.z = Math.sin(a) * 1.9; fade = 1; tone(160, .25, 'sine', .08, -60); if (isHost) { if (N.pl[ME.id]) N.pl[ME.id].floor = f; } else MP.to(MP.hostId, { t: 'f', f }); }
function useStart() {
  if (!N || N.done || paused) return; useDown = true; if (!cur) return; const k = cur.s.k;
  if (k === 'down') return goFloor(ME.floor - 1); if (k === 'up') return goFloor(ME.floor + 1);
  if (cur.s.hold) setHold(k); else doAct(k);
}
function useEnd() { useDown = false; setHold(null); }
/* each frame */
function frame(dt) {
  tNow += dt; if (!N) return;
  const mine = N.pl[ME.id] || {}, onWheel = N.holder === ME.id;
  // looking and walking
  const turn = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0) + (TS.lx || 0); ME.a += turn * 1.9 * dt; ME.pitch = cl(ME.pitch + ((keys.ArrowDown ? -1 : 0) + (keys.ArrowUp ? 1 : 0)) * dt, -1.2, 1.2);
  if (!N.done && !paused) {
    if (onWheel) { ME.x = Math.cos(ME.a) * 2; ME.z = Math.sin(ME.a) * 2; if (isHost) N.want = ME.a; }
    else if (!holdK) { let f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + (TS.my || 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (TS.mx || 0); const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
      ME.x += (Math.cos(ME.a) * f - Math.sin(ME.a) * s) * 3.3 * dt; ME.z += (Math.sin(ME.a) * f + Math.cos(ME.a) * s) * 3.3 * dt;
      const r = Math.hypot(ME.x, ME.z), lo = ME.floor === 2 ? 1.45 : .2, hi = RR[ME.floor] - .5, rr = cl(r, lo, hi); if (r > .001 && rr !== r) { ME.x *= rr / r; ME.z *= rr / r; } else if (r <= .001) ME.x = lo; }
    if (isHost) { stepNight(N, Math.min(dt, .1) * (LH.speed || 1)); if (N.ev.length) { events(N.ev); outEv.push(...N.ev); N.ev.length = 0; } }
    cur = findStation(); if (holdK && (!cur || cur.s.k !== holdK)) setHold(null);
  } else cur = null;
  if (N.done && mode === 'play') { mode = 'done'; setTimeout(showResult, N.done.win ? 2600 : 1800); if (document.pointerLockElement) document.exitPointerLock(); }
  render(dt, mine, onWheel);
}
let outEv = [];
function render(dt, mine, onWheel) {
  const cam = G.cam, fy = FY[ME.floor], f = N.f, D = G.dyn; if (shakeT > 0) shakeT -= dt; if (whiteT > 0) whiteT -= dt; if (fade > 0) fade -= dt * 2.5;
  cam.position.set(ME.x + (shakeT > 0 ? (Math.random() - .5) * .12 : 0), fy + EYE + (onWheel ? .45 : 0) + (shakeT > 0 ? (Math.random() - .5) * .08 : 0), ME.z); cam.rotation.order = 'YXZ'; cam.rotation.y = -ME.a - Math.PI / 2; cam.rotation.x = ME.pitch;
  G.floors.forEach((g, i) => { g.visible = i === ME.floor; }); G.out.visible = ME.floor > 0;
  const ang = onWheel ? ME.a : N.ang; shownAng += angd(ang, shownAng) * Math.min(1, dt * 14);
  const on = N.on, flick = .85 + Math.sin(tNow * 13) * .08 + Math.sin(tNow * 31) * .05, bolt = Math.max(0, N.bolt || 0) * 2.5;
  G.beam.rotation.y = -shownAng; G.beam.visible = on; const len = N.R * .95, tilt = -Math.atan2(FY[2] + 2.3, len);
  G.beamM.forEach(m => { const w = Math.tan(N.W * m.userData.w) * len; m.scale.set(len, w, w); m.rotation.z = tilt; });
  const U = G.seaU; U.t.value = tNow; U.ang.value = shownAng; U.bw.value = N.W; U.on.value = on ? 1 : 0; U.range.value = N.R; U.bolt.value = bolt; U.cam.value.copy(cam.position);
  const fd = f.fog ? .021 : .011; if (G.stars) G.stars.visible = !f.fog && !f.storm; G.sc.fog.density += (fd - G.sc.fog.density) * dt; U.fd.value = G.sc.fog.density;
  G.amb.intensity = .4 + bolt * 2 + (whiteT > 0 ? whiteT * 3 : 0);
  D.lens.visible = on; D.lens.material.color.setHex(N.salt > .5 ? 0xd8d4c0 : 0xffe9b0); G.lamp.intensity = ME.floor === 2 ? (on ? 1.25 * flick : .05) : 0;
  D.fire.scale.y = .08 + .3 * N.fuel / 100; D.fire.material.color.setHex(N.fuel > 20 ? 0xff5a1c : 0x7a1c0a);
  const rl = ME.floor === 2 ? pol(3.14, 1.5, .9) : pol(ME.floor ? 1.6 : 0, RR[ME.floor] - .3, 2.3); G.room.position.set(rl.x, fy + rl.y, rl.z); G.room.intensity = (ME.floor === 2 ? .25 + .5 * N.fuel / 100 : .95) * flick; G.room.color.setHex(ME.floor === 2 ? 0xff5a20 : 0xff9448);
  G.lantern.intensity = .8 * (.92 + Math.sin(tNow * 9) * .05);
  // ships
  G.ships.forEach((m, i) => {
    const s = N.ships[i]; if (!s) { m.visible = false; return; }
    let d = dispS[s.id]; if (d == null || Math.abs(d - s.d) > 12) d = s.d; d += (s.d - d) * Math.min(1, dt * 6); dispS[s.id] = d; if (s.st > 0) d -= s.st * 3;
    m.visible = s.st < 4; m.position.set(Math.cos(s.a) * d, Math.sin(tNow * 1.1 + s.id) * .35 + (s.st < 0 ? s.st * 1.3 : 0), Math.sin(s.a) * d); m.rotation.set(Math.sin(tNow * .9 + s.id) * .06, -(s.a + Math.PI), s.st < 0 ? s.st * .28 : Math.sin(tNow * .7 + s.id) * .04);
    m.material.emissive.setHex(s.lit ? 0x54452c : 0x000000); const l = m.userData.l; l.visible = s.st >= 0 && (!f.fog || N.reveal > 0 || s.lit || d < 55); l.material.color.setHex(s.kind === 'supply' ? 0x7dffb0 : s.lost > .6 ? 0xff5a3a : 0xffc860); l.scale.setScalar(.45 + d * .006);
  });
  // the Undertow
  const c = N.cr; G.cr.visible = !!f.cr; if (f.cr) {
    crD += (c.d - crD) * Math.min(1, dt * 5); const rise = cl((75 - crD) / 40, 0, 1);
    G.cr.position.set(Math.cos(c.a) * (crD + 9), -4.5 + rise * 8 + Math.sin(tNow * .8) * .4, Math.sin(c.a) * (crD + 9)); G.cr.rotation.y = Math.atan2(-Math.cos(c.a), -Math.sin(c.a)); G.crMat.emissive.setHex(c.lit ? 0x2c3a34 : bolt > .2 ? 0x1a2226 : 0);
    G.tent.forEach((segs, i) => segs.forEach((s, j) => { s.rotation.z = Math.sin(tNow * 1.2 + i * 1.7 + j * .8) * (.16 + rise * .12) + (j ? .1 : 0); s.rotation.x = Math.cos(tNow * .9 + i + j * .6) * .14 + (j ? rise * .13 : -.3 + rise * .5); }));
    G.eyes.forEach(e => { e.visible = !f.fog || crD < 95 || c.lit; e.scale.y = Math.sin(tNow * .35 + 1) > .97 ? .05 : .55; });
  }
  const la = N.arms.some(a => a.w === 'lamp'); D.armLamp.visible = la; if (la) { D.armLamp.position.copy(pol(c.a, RR[2] + .25, .6)); D.armLamp.rotation.set(Math.sin(tNow * 3) * .08, -c.a, .12 + Math.sin(tNow * 2.2) * .06); }
  G.decoy.visible = !!(N.decoy && N.decoy.on); if (G.decoy.visible) { G.decoy.position.copy(pol(N.decoy.a, 62, 4)); G.decoy.scale.setScalar(.8 + Math.sin(tNow * 17) * .15); }
  // inside
  const dw = N.dw; D.bucketTop.visible = dw.st === 'top';
  if (ME.floor === 1) { D.car.visible = dw.pos < .85; D.car.position.copy(pol(2.4, RR[1] - .6, .45 + dw.pos * 3.4)); D.car.rotation.y = -2.4; D.coalIn.visible = dw.load > 0; D.coalIn.scale.y = .12 + dw.load * .09;
    D.binCoal.scale.set(.4, .05 + N.bin * .035, .55); D.binCoal.visible = N.bin > 0;
    D.shut.forEach((m, i) => { const a = m.userData.a, o = N.wins[i]; m.position.copy(pol(a + (o ? .22 : 0), RR[1] - (o ? .35 : .02), 1.7)); m.rotation.y = -a + (o ? 1.2 + Math.sin(tNow * 9) * .1 : 0); });
    const da = N.arms.some(a => a.w === 'door'); D.bar.position.copy(pol(5.65, RR[1] - .16 + (da ? Math.sin(tNow * 40) * .02 : 0), da ? 2.3 - N.door * .9 : 1.4)); D.bar.rotation.y = -5.65; D.armDw.visible = N.arms.some(a => a.w === 'dw'); D.armDw.rotation.x = Math.sin(tNow * 3) * .1; }
  if (ME.floor === 0) { D.water.visible = N.flood > .02; D.water.position.y = .02 + N.flood * .8; D.spark.visible = !N.fuse && Math.sin(tNow * 20) > 0; D.pump.rotation.z = holdK === 'pump' ? Math.sin(tNow * 9) * .5 : 0; }
  const bf = N.P >= 3 ? 0 : 1; D.brood.forEach((arr, fi) => arr.forEach((g, i) => { g.visible = !!N.f.brood && (fi === 0 ? 1 : 0) === bf && i < N.brood; if (g.visible) { g.position.y = .13 + Math.abs(Math.sin(tNow * 6 + i)) * .08; g.rotation.y = Math.sin(tNow * 2 + i * 2) * 1.5; } }));
  D.hCoal.visible = mine.carry === 'coal'; D.hBucket.visible = mine.carry === 'bucket'; D.hand.position.y = -.42 + Math.sin(tNow * 2) * .01 - (holdK ? Math.abs(Math.sin(tNow * 8)) * .06 : 0);
  // the other keepers
  for (const id in G.keepers) G.keepers[id].visible = false;
  for (const r of roster) { if (r.id === ME.id || !N.pl[r.id]) continue; const o = others[r.id]; if (!o || o.f !== ME.floor) continue; let m = G.keepers[r.id]; if (!m) { m = G.keepers[r.id] = keeperMesh(r.col); G.sc.add(m); }
    m.visible = true; o.sx = lp(o.sx == null ? o.x : o.sx, o.x, Math.min(1, dt * 10)); o.sz = lp(o.sz == null ? o.z : o.sz, o.z, Math.min(1, dt * 10)); m.position.set(o.sx, FY[o.f], o.sz); m.rotation.y = -o.a + Math.PI / 2; }
  if (seaG) seaG.gain.value = mute || mode !== 'play' ? 0 : ME.floor === 2 ? .5 : ME.floor === 1 ? .22 : .08;
  $('fade').style.opacity = Math.max(0, fade) + (whiteT > 0 ? 0 : 0); $('white').style.opacity = Math.max(0, Math.min(1, whiteT));
  if (!G.skip) G.ren.render(G.sc, cam);
}
/* the HUD: plain page elements over the picture, redrawn a few times a second */
let hudT = 0;
function hud(dt) {
  hudT -= dt; for (const t of toasts) t.t -= dt; if (toasts.length && toasts[0].t <= 0) { toasts = toasts.filter(t => t.t > 0); drawToasts(); }
  if (introT > 0) { introT -= dt; if (introT <= 0) $('intro').hidden = true; }
  if (!N) return;
  $('prompt').hidden = !cur || N.done; if (cur) $('prompt').innerHTML = `<b>${TOUCH ? 'USE' : 'E'}</b> ${cur.l}`;
  if (TOUCH) $('use').classList.toggle('on', !!cur);
  if (hudT > 0) return; hudT = .2;
  const p = N.pl[ME.id] || {}, left = Math.max(0, N.len - N.t);
  $('hNight').textContent = (N.n > 10 ? 'Endless · night ' + N.n : 'Night ' + N.n + ' · ' + NIGHTS[N.n - 1].n) + (MP.online() ? ' · room ' + MP.code : '');
  $('hDawn').style.width = cl(N.t / N.len, 0, 1) * 100 + '%'; $('hClock').textContent = N.fin ? 'SUNRISE' : left > 60 ? Math.ceil(left / 60) + ' min to dawn' : Math.ceil(left) + ' s to dawn';
  $('hShips').textContent = `Ships home ${N.saved} / ${N.need} needed` + (N.lost ? ` · lost ${N.lost}` : ''); $('hShips').className = N.saved >= N.need ? 'ok' : '';
  $('hHp').innerHTML = Array.from({ length: N.maxHp }, (_, i) => `<i class="${i < N.hp ? 'on' : ''}"></i>`).join('');
  $('hFuel').style.width = N.fuel + '%'; $('hFuel').className = N.fuel < 25 ? 'low' : '';
  $('carry').textContent = p.carry === 'coal' ? 'Carrying: a shovel of coal' : p.carry === 'bucket' ? 'Carrying: the coal bucket' : ''; $('floor').textContent = ['Basement', 'Ground floor', 'Lamp room'][ME.floor];
  // what needs doing, anywhere in the tower
  const al = [], add = (s, f, bad) => al.push(`<div class="${bad ? 'bad' : ''}${f === ME.floor ? ' here' : ''}"><u>${['BASEMENT', 'GROUND', 'TOP'][f]}</u> ${s}</div>`);
  if (N.fuel < 30) add(N.dw.st === 'top' ? 'Lamp is low: load the bucket' : 'Lamp is low on coal', 2, N.fuel < 12); else if (N.dw.st === 'top') add('Coal bucket has arrived', 2);
  if (!N.holder) add('Nobody is aiming the beam', 2); if (N.jam) add('Gears jammed: crank', 2, 1); if (N.salt > .5) add('Lens is salty: wipe', 2); if (N.arms.some(a => a.w === 'lamp')) add('Arm on the glass!', 2, 1);
  if (N.P >= 2) { if (N.dw.st === 'down' && N.fuel < 70) add(`Fill the dumbwaiter (${N.dw.load}/3)` + (N.dw.load ? ' and pull the rope' : ''), 1); if (N.wins[0] || N.wins[1]) add('Window open', 1); if (N.arms.some(a => a.w === 'door')) add('BAR THE DOOR', 1, 1); if (N.arms.some(a => a.w === 'dw')) add('Arm on the dumbwaiter!', 1, 1);
    if (N.f.wreck && N.crew > N.crewUp && N.t > N.len * .25) add(`Winch the crew up (${N.crewUp}/${N.crew})`, 1); if (N.brood && N.P === 2) add(`${N.brood} coal thieves!`, 1, 1); if (N.bin <= 1) add('Coal bin nearly empty', N.P >= 3 ? 0 : 1, N.P >= 3); }
  if (N.P >= 3) { if (N.flood > .45) add('Water rising: pump', 0, N.flood > .7); if (!N.fuse) add('Fuse blown: swap it', 0, 1); if (N.brood) add(`${N.brood} coal thieves!`, 0, 1); }
  if (N.fin) add('PULL YOUR LEVER, ALL TOGETHER', ME.floor, 1);
  $('alerts').innerHTML = al.join('');
  compass();
}
function compass() {
  const c = $('comp'); c.hidden = ME.floor !== 2; if (c.hidden) return; const g = c.getContext('2d'), W = c.width, H = c.height, span = 2.2; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(4,8,12,.55)'; g.fillRect(0, 0, W, H);
  const X = a => W / 2 + angd(a, ME.a) / span * W, mark = (a, col, s, h) => { const x = X(a); if (x < -20 || x > W + 20) { g.fillStyle = col; g.font = '700 16px system-ui'; g.textAlign = x < 0 ? 'left' : 'right'; g.fillText(x < 0 ? '◀ ' + s : s + ' ▶', x < 0 ? 4 : W - 4, h); return; } g.fillStyle = col; g.fillRect(x - 2, 4, 4, H - 8); g.font = '700 12px system-ui'; g.textAlign = 'center'; g.fillText(s, x, H - 3); };
  g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 24; i++) { const x = X(i * TAU / 24); if (x > 0 && x < W) g.fillRect(x, H / 2 - 3, 1, 6); }
  g.fillStyle = 'rgba(255,226,160,.5)'; g.fillRect(X(N.ang) - N.W / span * W, 0, N.W / span * W * 2, 3);
  for (const s of N.ships) if (!s.st && (!N.f.fog || N.reveal > 0 || s.lit || s.d < 55)) mark(s.a, s.lost > .6 ? '#ff6a4a' : s.kind === 'supply' ? '#7dffb0' : '#ffd88a', s.kind === 'supply' ? 'SUPPLY' : s.lost > .6 ? 'SHIP!' : 'ship', 14);
  if (N.f.cr && (N.up.bell || N.cr.d < 70 || N.cr.lit)) mark(N.cr.a, '#b8ff5a', N.cr.d < 36 ? 'IT IS HERE' : 'IT', 28);
  if (N.decoy && N.decoy.on) mark(N.decoy.a, '#ff8a3a', 'false lamp', 28);
}
/* input */
const TS = { mx: 0, my: 0, lx: 0 };
function bindInput(cv) {
  addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (mode !== 'play') return; audio(); if (e.code === 'KeyE' || e.code === 'Space') { useStart(); e.preventDefault(); } const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0) ping(n); if (e.code === 'KeyM') mute = !mute; });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyE' || e.code === 'Space') useEnd(); });
  cv.addEventListener('click', () => { audio(); if (mode === 'play' && !TOUCH && !document.pointerLockElement) cv.requestPointerLock(); });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv && mode === 'play') { ME.a += e.movementX * .0026; ME.pitch = cl(ME.pitch - e.movementY * .0022, -1.2, 1.2); } });
  addEventListener('mousedown', e => { if (document.pointerLockElement === cv && e.button === 0) useStart(); }); addEventListener('mouseup', () => { if (!TOUCH) useEnd(); });
  document.addEventListener('pointerlockchange', () => { paused = false; $('pause').hidden = !!document.pointerLockElement || mode !== 'play' || TOUCH; });
  if (TOUCH) {
    document.body.classList.add('touch'); let mv = null, lk = null;
    cv.addEventListener('touchstart', e => { audio(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .4 && !mv) mv = { id: t.identifier, x: t.clientX, y: t.clientY }; else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY }; } e.preventDefault(); }, { passive: false });
    cv.addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (mv && t.identifier === mv.id) { TS.mx = cl((t.clientX - mv.x) / 50, -1, 1); TS.my = cl(-(t.clientY - mv.y) / 50, -1, 1); } else if (lk && t.identifier === lk.id) { ME.a += (t.clientX - lk.x) * .006; ME.pitch = cl(ME.pitch - (t.clientY - lk.y) * .004, -1.2, 1.2); lk.x = t.clientX; lk.y = t.clientY; } } e.preventDefault(); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (mv && t.identifier === mv.id) { mv = null; TS.mx = TS.my = 0; } if (lk && t.identifier === lk.id) lk = null; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
    $('use').addEventListener('touchstart', e => { audio(); useStart(); e.preventDefault(); }, { passive: false }); $('use').addEventListener('touchend', e => { useEnd(); e.preventDefault(); });
  }
  document.querySelectorAll('#pings button').forEach((b, i) => b.addEventListener('click', () => ping(i)));
}
const PINGS = ['COAL!', 'HELP UP TOP!', 'HELP DOWN HERE!', "IT'S HERE!"];
function ping(i, from) { if (from == null && MP.online()) MP.send({ t: 'ping', i }); const who = from == null ? 'You' : (roster.find(r => r.id === from) || {}).name || 'Keeper'; toast(`${who}: ${PINGS[i]}`, i === 3); tone(700 + i * 120, .12, 'square', .08); tone(900 + i * 120, .16, 'square', .08, 0, .12); }
