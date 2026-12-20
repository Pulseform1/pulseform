/* ---------- 50-audio: every sound, synthesized with the Web Audio API (no audio files) ----------
   Graph: buses (sfx, engine, ambience, music, voice) -> master gain -> compressor -> limiter -> soft clip -> speakers,
   with one shared reverb (generated impulse) and one music delay. Noise buffers are made once and reused.
   A 25 ms ticker schedules music, alarms and ambience details ahead on the AudioContext clock (lookahead scheduler).
   Everything is a no-op until auInit() has run on a user gesture; music/ambience/engine requests made before that
   are remembered and start as soon as the context exists. Test hook: window.SB_AU.
   Modern-day aviation: an engine voice per engine kind (afterburning jet, plain jet, airliner turbofans, piston propeller,
   turboprop, rocket) with spool lag, hover downwash and a sonic boom; rotary-cannon rattle, missile launch (rail clunk +
   motor), explosions with a sub-bass boom and a crack that arrive late with distance (speed of sound), landing gear,
   flaps, tyre chirp and brakes, wind that rises with speed and whistles near the sound barrier, G-strain breathing, other
   aircraft heard with distance, panning and Doppler (a pool of 3 voices + flyby whooshes), cockpit warning tones (RWR lock,
   missile launch, pull-up whoop, stall horn, master caution), a fictional cockpit / ground-proximity voice (callout,
   callAlt radio-altitude callouts), tower-style radio chatter and a modern procedural score. No energy weapons, no shields. */
const AU = { ctx: null, ready: false, n: 0, shots: 0, drops: 0, off: false, b: {} };
const AU_DEF = { vol: .8, sfx: 1, music: .55, voice: .9, radio: true };
const auSet = () => (typeof S !== 'undefined' && S && S.set) ? S.set : AU_DEF;
const auMf = m => 440 * Math.pow(2, (m - 69) / 12);
const auR = Math.random, auRr = (a, b) => a + auR() * (b - a), auPick = a => a[Math.floor(auR() * a.length)];
const auCl = (v, a, b) => v < a ? a : v > b ? b : v;
const auNow = () => AU.ctx.currentTime;
const auLive = () => AU.ready && (AU.off || AU.ctx.state === 'running');
let auTimer = 0, auWant = { music: '', amb: ['none', 0], eng: null };

// ---------- init / resume / volumes ----------
function auInit(offCtx) {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
  if (AU.ready) { auResume(); return AU; }
  let c = offCtx || null;
  if (!c) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return AU; try { c = new AC({ latencyHint: 'interactive' }); } catch (e) { try { c = new AC(); } catch (e2) { return AU; } } }
  AU.ctx = c; AU.off = !!offCtx;
  const sr = c.sampleRate, mk = (len, fn) => { const b = c.createBuffer(1, Math.floor(sr * len), sr), d = b.getChannelData(0); fn(d); return b; };
  AU.wn = mk(2, d => { for (let i = 0; i < d.length; i++) d[i] = auR() * 2 - 1; });
  AU.bn = mk(2, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (auR() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
  AU.cr = mk(2, d => { for (let i = 0; i < d.length; i++) d[i] = 0; for (let k = 0; k < 900; k++) { const p = Math.floor(auR() * (d.length - 200)), a = auRr(.2, 1) * (auR() < .5 ? -1 : 1), n = 8 + Math.floor(auR() * 60); for (let j = 0; j < n; j++) d[p + j] += a * Math.exp(-j / (n * .25)) * (auR() * 2 - 1); } });
  const G_ = (p) => { const g = c.createGain(); if (p) g.connect(p); return g; };
  // output chain: master -> compressor -> limiter -> soft clip
  const sh = c.createWaveShaper(), cv = new Float32Array(1024);
  /* soft clip that tops out at 0.89 (about -1 dBFS) so nothing ever reaches full scale */
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1, ax = Math.abs(x); cv[i] = ax < .66 ? x : Math.sign(x) * (.66 + .23 * Math.tanh((ax - .66) / .23)); }
  sh.curve = cv; sh.connect(c.destination);
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12; lim.connect(sh);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = .005; comp.release.value = .2; comp.connect(lim);
  const b = AU.b; b.master = G_(comp);
  b.sfx = G_(b.master); b.eng = G_(b.sfx); b.amb = G_(b.sfx); b.alarm = G_(b.sfx);
  b.eng.gain.value = .45; b.mus = G_(b.master); b.duck = G_(b.mus); b.vox = G_(b.master);
  // shared reverb: a stereo decaying noise impulse
  const ir = c.createBuffer(2, Math.floor(sr * 2.2), sr);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (auR() * 2 - 1) * Math.pow(1 - t / 2.2, 2.2) * (t < .012 ? t / .012 : 1); } }
  const rv = c.createConvolver(); rv.buffer = ir; const rvo = G_(b.master); rvo.gain.value = .5; rv.connect(rvo);
  b.rvSfx = G_(rv); b.rvSfx.gain.value = .3;
  const mrv = G_(rv); mrv.gain.value = .32; b.duck.connect(mrv);
  // music delay (tempo synced when a song starts)
  b.dly = c.createDelay(1.5); const fb = G_(), dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
  b.dlyIn = G_(b.dly); b.dlyIn.gain.value = .32; b.dly.connect(dlp); dlp.connect(fb); fb.gain.value = .33; fb.connect(b.dly); dlp.connect(b.duck); b.dly.delayTime.value = .36;
  AU.ready = true; auVolumes();
  if (!AU.off) { auTimer = setInterval(auTick, 25); auResume(); }
  if (auWant.music) { const m = auWant.music; auWant.music = ''; music(m); }
  if (auWant.amb[0] !== 'none') ambSet(auWant.amb[0], auWant.amb[1]);
  if (auWant.eng) engineSet(auWant.eng);
  return AU;
}
function auResume() {
  if (!AU.ctx || AU.off) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
  if (AU.ctx.state !== 'running') { const p = AU.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  // iOS unlock: a one-sample silent buffer started inside the gesture
  if (!AU.unlocked) { try { const s = AU.ctx.createBufferSource(); s.buffer = AU.ctx.createBuffer(1, 1, 22050); s.connect(AU.ctx.destination); s.start(0); AU.unlocked = true; } catch (e) { /* ignore */ } }
}
function auVolumes() {
  if (!AU.ready) return;
  const s = auSet(), t = auNow(), b = AU.b, v = x => auCl(+x || 0, 0, 1.5);
  b.master.gain.setTargetAtTime(v(s.vol), t, .03); b.sfx.gain.setTargetAtTime(v(s.sfx), t, .03);
  b.mus.gain.setTargetAtTime(v(s.music) * .8, t, .05); b.vox.gain.setTargetAtTime(v(s.voice), t, .03);
}
function auGesture() {
  auInit();
  if (AU.ctx && AU.ctx.state === 'running') ['pointerdown', 'keydown', 'touchend', 'click'].forEach(e => removeEventListener(e, auGesture, true));
}
if (typeof window !== 'undefined' && window.addEventListener) ['pointerdown', 'keydown', 'touchend', 'click'].forEach(e => window.addEventListener(e, auGesture, true));

// ---------- primitives ----------
// sources count themselves (AU.n) and disconnect their little chain when they end
function auSrc(s, t, end, chain) {
  s.start(t); s.stop(end); AU.n++;
  s.onended = () => { AU.n--; try { s.disconnect(); if (chain) for (const x of chain) x.disconnect(); } catch (e) { /* already gone */ } };
  return s;
}
function auEnv(p, t, a, v, dur, h) {
  p.setValueAtTime(1e-4, t); p.linearRampToValueAtTime(v, t + a);
  if (h) p.setValueAtTime(v, t + a + h);
  p.exponentialRampToValueAtTime(1e-4, t + dur);
}
// tone: {w wave, f, f2 end freq, gl glide time, a attack, d total dur, v level, h hold, lp lowpass, det cents}
function auT(dst, t, o) {
  const c = AU.ctx, s = c.createOscillator(), g = c.createGain(), d = o.d || .2, a = o.a || .003;
  s.type = o.w || 'sine'; s.frequency.setValueAtTime(o.f, t);
  if (o.f2 && o.f2 !== o.f) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.gl || d));
  if (o.det) s.detune.value = o.det;
  auEnv(g.gain, t, a, o.v || .2, d, o.h);
  let chain = [g];
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); f.connect(g); chain.push(f); } else s.connect(g);
  g.connect(dst);
  return auSrc(s, t, t + d + .02, chain);
}
// noise: {b buffer, ft filter type, f, f2, gl, q, a, d, v, h, r playback rate}
function auN(dst, t, o) {
  const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = o.d || .2;
  s.buffer = o.b || AU.wn; s.loop = true; if (o.r) s.playbackRate.value = o.r;
  f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || .7;
  if (o.f2 && o.f2 !== o.f) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.gl || d));
  auEnv(g.gain, t, o.a || .003, o.v || .2, d, o.h);
  s.connect(f); f.connect(g); g.connect(dst);
  s.start(t, auR() * 1.8); s.stop(t + d + .02); AU.n++;
  s.onended = () => { AU.n--; try { s.disconnect(); f.disconnect(); g.disconnect(); } catch (e) { /* gone */ } };
  return s;
}
const lp_ = (f, far) => f * (1 - far * .75);
function auBell(dst, t, f, v, d) { auT(dst, t, { f, d, v }); auT(dst, t, { f: f * 2.76, d: d * .45, v: v * .35 }); auT(dst, t, { f: f * 5.4, d: d * .2, v: v * .15 }); }

// ---------- sound effects ----------
// meta: [max simultaneous voices, min gap between starts (s), reverb send]
const AU_FXM = {
  gun: [5, .035, 0], gunEnemy: [6, .03, 0], dart: [3, .1, 1], dartEnemy: [3, .1, 1], lock: [1, .15, 0], locked: [1, .3, 0], lockTone: [1, .09, 0],
  warnMissile: [1, .3, 0], hit: [4, .03, 0], hitShield: [3, .05, 1], shieldBreak: [2, .2, 1], hullHit: [3, .05, 1], explode: [4, .06, 1], bigExplode: [2, .15, 1],
  crumble: [3, .2, 1], boost: [1, .2, 0], boostEnd: [1, .2, 0], ring: [2, .08, 1], gate: [2, .08, 1], capture: [1, .5, 1], countdown: [1, .2, 1], go: [1, .3, 1],
  win: [1, 1, 1], lose: [1, 1, 1], ui: [3, .03, 0], uiBack: [2, .04, 0], select: [3, .04, 0], buy: [2, .1, 1], level: [1, .4, 1], splash: [3, .1, 1],
  thunder: [2, .3, 0], crash: [2, .2, 1], whoosh: [3, .12, 0], overheat: [1, .4, 0], respawn: [1, .5, 1], wave: [1, .5, 1], flak: [4, .07, 1],
  gearUp: [1, .4, 0], gearDown: [1, .4, 0], touchdown: [2, .15, 0], flaps: [1, .3, 0], brake: [1, .3, 0], stunt: [3, .08, 1], pickup: [1, .5, 1], sonicBoom: [1, 1, 1],
};
// sounds that travel: they arrive later with distance (speed of sound, capped so the game stays readable)
const AU_DLY = { explode: 1, bigExplode: 1, crash: 1, crumble: 1, flak: 1 };
const AU_FX = {
  gun(o, t, r) {
    /* a burst from a rotary cannon: a fast rattle of rounds (each a hard thump, a sharp crack and a short bark) over a buzzing motor */
    const k = r * auRr(.95, 1.05), n = 5, gap = .0145;
    for (let i = 0; i < n; i++) {
      const tt = t + i * gap + auRr(0, .002), v = 1 - i * .06;
      auT(o, tt, { f: 150 * k, f2: 52, gl: .04, a: .0008, d: .055, v: .4 * v });
      auN(o, tt, { ft: 'highpass', f: 2800, a: .0006, d: .016, v: .36 * v });
      auN(o, tt, { ft: 'bandpass', f: 1100 * k, f2: 500, q: 1, a: .0008, d: .04, v: .32 * v });
    }
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 380, a: .003, h: n * gap, d: n * gap + .1, v: .4 });
    auT(o, t, { w: 'sawtooth', f: 68 * k, a: .004, h: n * gap, d: n * gap + .03, v: .05, lp: 600 });
    return n * gap + .12;
  },
  gunEnemy(o, t, r) {
    /* someone else's cannon, further away: a duller, drier rattle */
    const k = r * auRr(.9, 1.1), n = 4, gap = .016;
    for (let i = 0; i < n; i++) { const tt = t + i * gap; auT(o, tt, { f: 120 * k, f2: 50, gl: .04, a: .001, d: .05, v: .22 }); auN(o, tt, { ft: 'bandpass', f: 1200 * k, q: 1.1, a: .001, d: .03, v: .14 }); }
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 280, h: n * gap, d: n * gap + .08, v: .16 });
    return n * gap + .1;
  },
  dart(o, t, r, p, lo) {
    /* a guided rocket leaving the rail: ignition pop, a tearing rocket roar that falls away and a rushing whoosh */
    const k = lo ? .75 : 1;
    /* rail release clunk, then the motor lights */
    auT(o, t, { w: 'triangle', f: 210, f2: 120, d: .07, v: .22 * k }); auN(o, t, { ft: 'bandpass', f: 1600, q: 3, d: .03, v: .18 * k });
    t += .05;
    auT(o, t, { f: 110 * k, f2: 38, gl: .2, a: .002, d: .3, v: .55 });
    auN(o, t, { ft: 'highpass', f: 1800, a: .001, d: .05, v: .35 * k });
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 900, f2: 200, gl: 1, a: .01, d: 1.3, v: .55 * k });
    auN(o, t + .02, { ft: 'bandpass', f: 2600 * k, f2: 700 * k, gl: 1.1, q: 1.1, a: .03, d: 1.25, v: .4 * k });
    auN(o, t + .02, { ft: 'bandpass', f: 5200 * k, f2: 1500 * k, gl: 1, q: 2, a: .02, d: .9, v: .12 * k });
    auN(o, t + .04, { b: AU.cr, ft: 'highpass', f: 1500, a: .05, d: .9, v: .25 * k, r: 1.3 });
    return 1.35;
  },
  dartEnemy(o, t, r, p) { return AU_FX.dart(o, t, r * .85, p, 1); },
  lock(o, t, r) { auT(o, t, { w: 'square', f: 880 * r, d: .06, v: .07, lp: 3000 }); auT(o, t + .08, { w: 'square', f: 1175 * r, d: .07, v: .07, lp: 3000 }); return .16; },
  lockTone(o, t, r) {
    /* growl: a buzzy low square with a fast tremolo */
    const c = AU.ctx, s = c.createOscillator(), g = c.createGain(), m = c.createOscillator(), mg = c.createGain(), f = c.createBiquadFilter();
    s.type = 'square'; s.frequency.value = 380 * r; m.type = 'square'; m.frequency.value = 28; mg.gain.value = .5;
    f.type = 'lowpass'; f.frequency.value = 1600; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.setValueAtTime(.05, t + .1); g.gain.linearRampToValueAtTime(0, t + .13);
    const am = c.createGain(); am.gain.value = .5; m.connect(mg); mg.connect(am.gain);
    s.connect(am); am.connect(f); f.connect(g); g.connect(o);
    auSrc(s, t, t + .14, [am, f, g]); auSrc(m, t, t + .14, [mg]);
    return .14;
  },
  locked(o, t, r) { auT(o, t, { w: 'square', f: 1320 * r, a: .005, h: .4, d: .5, v: .06, lp: 4000 }); auT(o, t, { f: 2640 * r, a: .005, h: .4, d: .5, v: .03 }); return .5; },
  warnMissile(o, t, r) { for (let i = 0; i < 4; i++) auT(o, t + i * .075, { w: 'square', f: (i % 2 ? 1700 : 1450) * r, a: .003, h: .03, d: .055, v: .08, lp: 5000 }); return .32; },
  hit(o, t, r) { auT(o, t, { w: 'triangle', f: 2400 * r, f2: 1500, d: .05, v: .14 }); auN(o, t, { ft: 'bandpass', f: 4500, q: 2, d: .04, v: .15 }); return .06; },
  hitShield(o, t, r) {
    /* (no shields any more) a light metallic tick on the airframe */
    auT(o, t, { w: 'triangle', f: 1900 * r, f2: 1500, d: .09, v: .05 }); auN(o, t, { ft: 'bandpass', f: 3600, q: 4, d: .04, v: .08 });
    return .12;
  },
  shieldBreak() { return .05; },
  hullHit(o, t, r) {
    auT(o, t, { f: 95 * r, f2: 55, d: .22, v: .45 });
    for (const m of [3.6, 5.45, 9.2, 13.6]) auT(o, t, { w: 'triangle', f: 95 * m * r * auRr(.97, 1.03), d: auRr(.12, .35), v: .05 });
    auN(o, t, { ft: 'bandpass', f: 1800, q: .9, d: .08, v: .3 });
    return .4;
  },
  explode(o, t, r, p, big) {
    /* close: a sharp crack, a chest-thump sub boom, a rolling body and a debris rattle; far: mostly the low boom and rumble */
    const k = big ? 1.7 : 1, d = big ? 3.6 : 2, far = auCl(((p && p._d) || 0) / 900, 0, 1), near = 1 - far;
    auN(o, t, { ft: 'highpass', f: 1800, a: .0008, d: .06, v: .7 * near });
    auN(o, t, { ft: 'bandpass', f: 1400, f2: 350, q: .6, a: .001, d: .3 * k, v: .4 * near + .1 });
    auT(o, t, { f: 68 * r, f2: 24, gl: .7, a: .004, d: .9 * k, v: .85 });
    auT(o, t + .01, { f: 44 * r, f2: 22, gl: 1, a: .02, d: 1.4 * k, v: .5 });
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: lp_(1500, far) * r, f2: 110, gl: d * .6, a: .006, d, v: .85 });
    auN(o, t + .05, { b: AU.cr, ft: 'highpass', f: 1100, a: .06, d: d * .75, v: .45 * near + .08, r: .7 + auR() * .3 });
    for (let i = 0; i < (big ? 9 : 5) * near; i++) { const tt = t + auRr(.25, d * .7), f = auRr(900, 3800); auN(o, tt, { ft: 'bandpass', f, q: 5, d: auRr(.03, .09), v: auRr(.05, .16) }); }
    if (big) { auN(o, t + .25, { b: AU.bn, ft: 'lowpass', f: 600, f2: 80, a: .05, d: 2.8, v: .6 }); auT(o, t + .15, { f: 40, f2: 22, d: 1.6, v: .5 }); auN(o, t + .5, { b: AU.cr, ft: 'bandpass', f: 2200, q: .7, a: .2, d: 2.2, v: .28 * near + .05, r: .6 }); }
    return d + .4;
  },
  bigExplode(o, t, r, p) { return AU_FX.explode(o, t, r, p, 1); },
  crumble(o, t, r) {
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 260, f2: 90, a: .25, h: .8, d: 3, v: .8 });
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 900, f2: 150, a: .02, d: .7, v: .45 });
    for (let i = 0; i < 14; i++) { const tt = t + .15 + auR() * 2, f = auRr(400, 3000); auN(o, tt, { ft: 'bandpass', f, q: 4, d: auRr(.04, .12), v: auRr(.1, .3) }); if (i % 3 === 0) auT(o, tt, { w: 'triangle', f: f * .7, d: .08, v: .05 }); }
    return 3.1;
  },
  boost(o, t, r) { auT(o, t, { f: 70, f2: 35, d: .4, v: .5 }); auN(o, t, { b: AU.bn, ft: 'lowpass', f: 300, f2: 1800, a: .08, d: .7, v: .5 }); auN(o, t, { ft: 'bandpass', f: 600, f2: 2400, q: .8, a: .1, d: .6, v: .15 }); return .75; },
  boostEnd(o, t, r) { auN(o, t, { b: AU.bn, ft: 'lowpass', f: 1200, f2: 150, a: .01, d: .6, v: .35 }); auN(o, t, { ft: 'highpass', f: 2000, a: .01, d: .3, v: .06 }); return .6; },
  ring(o, t, r) { auBell(o, t, 1568 * r, .16, 1.1); auBell(o, t + .07, 2349 * r, .1, .9); return 1.2; },
  gate(o, t, r) { auBell(o, t, 1175 * r, .14, .9); auBell(o, t + .09, 1760 * r, .14, 1.1); auN(o, t, { ft: 'highpass', f: 5000, f2: 9000, a: .05, d: .4, v: .05 }); return 1.2; },
  capture(o, t, r) { [587, 740, 880, 1175].forEach((f, i) => auBell(o, t + i * .09, f * r, .12, 1.2)); auT(o, t + .3, { w: 'sawtooth', f: 294 * r, a: .1, h: .4, d: 1.3, v: .05, lp: 1600 }); return 1.6; },
  countdown(o, t, r) { auT(o, t, { w: 'square', f: 880 * r, a: .004, h: .12, d: .22, v: .08, lp: 3500 }); auT(o, t, { f: 1760 * r, d: .2, v: .05 }); return .25; },
  go(o, t, r) { for (const f of [1760, 2217, 2637]) auT(o, t, { w: 'square', f: f * r, a: .004, h: .3, d: .7, v: .04, lp: 5000 }); auT(o, t, { f: 110, f2: 55, d: .4, v: .4 }); auN(o, t, { ft: 'highpass', f: 3000, d: .5, v: .08 }); return .75; },
  win(o, t, r) { [[587, 0], [740, .12], [880, .24], [1175, .4]].forEach(([f, d]) => { auT(o, t + d, { w: 'sawtooth', f: f * r, a: .01, h: d > .3 ? .5 : .05, d: d > .3 ? 1.2 : .2, v: .07, lp: 3000 }); auBell(o, t + d, f * 2 * r, .05, .8); }); return 1.7; },
  lose(o, t, r) { [[440, 0], [415, .25], [392, .5], [294, .8]].forEach(([f, d], i) => auT(o, t + d, { w: 'triangle', f: f * r, a: .02, h: i === 3 ? .6 : .1, d: i === 3 ? 1.4 : .3, v: .12, lp: 1800 })); return 2.3; },
  ui(o, t, r) { auT(o, t, { f: 1900 * r, d: .045, v: .09 }); auN(o, t, { ft: 'highpass', f: 6000, d: .015, v: .05 }); return .06; },
  uiBack(o, t, r) { auT(o, t, { f: 1200 * r, d: .05, v: .08 }); auT(o, t + .05, { f: 800 * r, d: .07, v: .08 }); return .13; },
  select(o, t, r) { auT(o, t, { w: 'triangle', f: 1320 * r, d: .07, v: .1 }); auT(o, t + .055, { w: 'triangle', f: 1980 * r, d: .12, v: .1 }); return .19; },
  buy(o, t, r) { auBell(o, t, 1319 * r, .12, .4); auBell(o, t + .08, 1976 * r, .12, .7); for (let i = 0; i < 5; i++) auT(o, t + .12 + i * .04, { f: auRr(3000, 6000), d: .1, v: .03 }); return .8; },
  level(o, t, r) { [587, 740, 880, 1175, 1480].forEach((f, i) => auBell(o, t + i * .07, f * r, .1, 1)); auT(o, t + .35, { w: 'sawtooth', f: 587 * r, a: .05, h: .4, d: 1.2, v: .05, lp: 2400 }); return 1.4; },
  splash(o, t, r) {
    auN(o, t, { ft: 'lowpass', f: 4000, f2: 400, a: .01, d: 1, v: .5 });
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 400, d: .5, v: .5 });
    for (let i = 0; i < 6; i++) auT(o, t + .1 + auR() * .6, { f: auRr(300, 700), f2: auRr(900, 1600), d: .06, v: .04 });
    return 1.1;
  },
  thunder(o, t, r, p) {
    const dist = p.dist === undefined ? 1500 : +p.dist || 0, near = dist < 450, lag = Math.min(2.5, dist / 343), t0 = t + lag;
    const cut = auCl(1100 * Math.exp(-dist / 2200), 120, 1100), lv = 1 / (1 + dist / 1800);
    if (near) { auN(o, t0, { ft: 'highpass', f: 1500, a: .001, d: .25, v: .9 }); auN(o, t0, { ft: 'lowpass', f: 5000, f2: 400, a: .002, d: .9, v: .8 }); auT(o, t0, { f: 60, f2: 30, d: .8, v: .6 }); }
    const s = AU.ctx.createBufferSource(), f = AU.ctx.createBiquadFilter(), g = AU.ctx.createGain(), dur = 3.5 + Math.min(3, dist / 1500);
    s.buffer = AU.bn; s.loop = true; f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(1e-4, t0);
    let tt = t0 + (near ? .15 : 0);
    for (let i = 0; i < 5; i++) { g.gain.setTargetAtTime(lv * auRr(.4, 1) * (1 - i * .12), tt, .06 + i * .04); tt += auRr(.25, .7); g.gain.setTargetAtTime(lv * .12, tt, .3); tt += auRr(.1, .3); }
    g.gain.setTargetAtTime(1e-4, tt, .5);
    s.connect(f); f.connect(g); g.connect(o); auSrc(s, t0, Math.max(tt + 2, t0 + dur), [f, g]);
    return lag + Math.max(tt + 2 - t0, dur) + .1;
  },
  crash(o, t, r) {
    AU_FX.explode(o, t, r * .8, {}, 0);
    for (const m of [1, 1.37, 2.13, 3.07]) auT(o, t, { w: 'sawtooth', f: 210 * m * auRr(.95, 1.05), f2: 140 * m, d: .5, v: .04, lp: 2600 });
    auN(o, t + .05, { ft: 'bandpass', f: 2200, f2: 900, q: 2, a: .02, d: 1.2, v: .25 });
    return 1.9;
  },
  whoosh(o, t, r) {
    /* a jet passing close: a rising roar that peaks, then drops in pitch as it goes (Doppler) */
    auN(o, t, { ft: 'bandpass', f: 3200 * r, f2: 500 * r, gl: 1.1, q: 1, a: .45, d: 1.3, v: .42 });
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: 900 * r, f2: 180, gl: 1.2, a: .4, d: 1.4, v: .45 });
    auT(o, t + .1, { w: 'triangle', f: 2400 * r, f2: 1200 * r, gl: 1, a: .35, d: 1.1, v: .025 });
    return 1.45;
  },
  flak(o, t, r, p) {
    /* an anti-aircraft shell: close it is a hard 'crack-whump' with fragments; far away a dull thud */
    const far = auCl(((p && p._d) || 0) / 1200, 0, 1), near = 1 - far, k = r * auRr(.9, 1.1);
    auN(o, t, { ft: 'highpass', f: 2000, a: .0008, d: .04, v: .55 * near });
    auT(o, t, { f: 95 * k, f2: 35, gl: .25, a: .002, d: .45, v: .7 });
    auN(o, t, { b: AU.bn, ft: 'lowpass', f: lp_(1100, far), f2: 140, gl: .5, a: .004, d: .9, v: .6 });
    for (let i = 0; i < 4 * near; i++) auN(o, t + auRr(.05, .35), { ft: 'bandpass', f: auRr(1500, 4500), q: 4, d: .04, v: .08 });
    return 1;
  },
  overheat(o, t, r) {
    /* cannon too hot: the motor spins down with a mechanical clack and a short hiss of cooling air */
    auT(o, t, { w: 'sawtooth', f: 70 * r, f2: 22, gl: .5, a: .005, d: .55, v: .06, lp: 500 }); auN(o, t, { ft: 'bandpass', f: 1400, q: 5, d: .03, v: .2 }); auN(o, t + .05, { ft: 'highpass', f: 2500, a: .05, d: .7, v: .12 });
    return .8;
  },
  respawn(o, t, r) { auBell(o, t, 784 * r, .08, .7); auBell(o, t + .12, 1175 * r, .08, 1); auN(o, t, { b: AU.bn, ft: 'lowpass', f: 200, f2: 900, gl: .8, a: .3, d: .9, v: .2 }); return 1.1; },
  wave(o, t, r) { auT(o, t, { w: 'sawtooth', f: 294 * r, a: .04, h: .25, d: .5, v: .08, lp: 1500 }); auT(o, t + .32, { w: 'sawtooth', f: 440 * r, a: .04, h: .4, d: .8, v: .08, lp: 1800 }); auT(o, t, { f: 73, f2: 40, d: .6, v: .4 }); return 1.2; },
  gearUp(o, t, r) {
    /* hydraulic pump whine, the doors and a solid clunk as the gear locks up */
    auT(o, t, { w: 'sawtooth', f: 340 * r, f2: 420, gl: 1.6, a: .15, h: 1.3, d: 1.9, v: .025, lp: 1400 });
    auN(o, t, { ft: 'bandpass', f: 700, q: 2, a: .2, h: 1.2, d: 1.8, v: .05 });
    auT(o, t + 1.75, { f: 95, f2: 55, d: .25, v: .4 }); auN(o, t + 1.75, { ft: 'bandpass', f: 900, q: 1.2, d: .07, v: .3 }); auN(o, t + 1.75, { b: AU.bn, ft: 'lowpass', f: 300, d: .3, v: .3 });
    return 2.2;
  },
  gearDown(o, t, r) {
    /* doors open, the gear drops into the airflow (rumble) and thumps into its down-locks */
    auT(o, t, { w: 'sawtooth', f: 380 * r, f2: 330, gl: 1.4, a: .12, h: 1.1, d: 1.6, v: .022, lp: 1300 });
    auN(o, t + .3, { b: AU.bn, ft: 'lowpass', f: 260, a: .6, h: 1.4, d: 2.4, v: .32 });
    auN(o, t + .3, { ft: 'bandpass', f: 520, q: .8, a: .5, h: 1, d: 1.9, v: .06 });
    auT(o, t + 1.45, { f: 85, f2: 50, d: .25, v: .45 }); auN(o, t + 1.45, { ft: 'bandpass', f: 800, q: 1.3, d: .08, v: .3 });
    return 2.5;
  },
  touchdown(o, t, r) {
    /* tyres spinning up: a short squeal for each wheel, a thump through the airframe */
    const v = r;
    auT(o, t, { f: 70, f2: 45, d: .25, v: .5 * v }); auN(o, t, { b: AU.bn, ft: 'lowpass', f: 400, d: .25, v: .45 * v });
    for (let i = 0; i < 2; i++) { const tt = t + i * auRr(.03, .09); auN(o, tt, { ft: 'bandpass', f: auRr(1700, 2400), f2: 1300, q: 6, a: .005, d: .22, v: .2 * v }); auT(o, tt, { w: 'triangle', f: auRr(1800, 2300), f2: 1500, a: .004, d: .16, v: .04 * v }); }
    return .45;
  },
  flaps(o, t, r) {
    /* the flap motor running for a moment, then a soft stop */
    auT(o, t, { w: 'sawtooth', f: 180 * r, f2: 205, gl: .9, a: .08, h: .8, d: 1.1, v: .03, lp: 900 }); auN(o, t, { ft: 'bandpass', f: 1500, q: 3, a: .1, h: .7, d: 1, v: .03 });
    auT(o, t + 1, { f: 140, f2: 90, d: .1, v: .15 });
    return 1.2;
  },
  brake(o, t, r) {
    /* wheel brakes: a hydraulic hiss and a low tyre scrub */
    auN(o, t, { ft: 'highpass', f: 3000, a: .01, d: .35, v: .1 }); auN(o, t, { b: AU.bn, ft: 'lowpass', f: 300, a: .05, h: .3, d: .7, v: .2 * r });
    return .75;
  },
  stunt(o, t, r) {
    /* a stunt scored: a bright, friendly two-note ding (rate raises the pitch for combos) */
    auBell(o, t, 1319 * r, .12, .6); auBell(o, t + .085, 1976 * r, .11, .9);
    return 1;
  },
  pickup(o, t, r) {
    /* rescue pick-up: door clunk and a warm rising chime */
    auT(o, t, { f: 120, f2: 70, d: .15, v: .25 }); auN(o, t, { ft: 'bandpass', f: 900, q: 1.5, d: .05, v: .15 });
    [659, 880, 1109, 1319].forEach((f, i) => auBell(o, t + .15 + i * .1, f * r, .09, 1.1));
    return 1.6;
  },
  sonicBoom(o, t, r) {
    /* the N-wave: two sharp thumps a tenth of a second apart with a rolling tail */
    for (const d of [0, .11]) { auT(o, t + d, { f: 55 * r, f2: 28, gl: .25, a: .002, d: .5, v: .7 }); auN(o, t + d, { b: AU.bn, ft: 'lowpass', f: 900, f2: 120, gl: .3, a: .001, d: .45, v: .6 }); auN(o, t + d, { ft: 'highpass', f: 1500, a: .0008, d: .03, v: .25 }); }
    auN(o, t + .15, { b: AU.bn, ft: 'lowpass', f: 220, a: .1, d: 1.8, v: .3 });
    return 2.1;
  },
};
const auLast = {}, auVoc = {};
// SFX(name, { vol, pos, rate, pan, dist (thunder), at (delay s) })
function SFX(name, o) {
  if (!auLive()) return;
  const fx = AU_FX[name]; if (!fx) return;
  o = o || {};
  const m = AU_FXM[name] || [4, .02, 0], c = AU.ctx, t = auNow() + .005 + (+o.at || 0);
  if (t - (auLast[name] || -9) < m[1]) { AU.drops++; return; }
  const vs = auVoc[name] || (auVoc[name] = []);
  while (vs.length && vs[0] <= t) vs.shift();
  if (vs.length >= m[0] || AU.shots > 32) { AU.drops++; return; }
  let vol = o.vol === undefined ? 1 : +o.vol, pan = o.pan || 0, lp = 0, dly = 0;
  const cam = typeof G !== 'undefined' && G && G.cam;
  if (o.pos && cam && cam.matrixWorld) {
    const e = cam.matrixWorld.elements, dx = o.pos.x - e[12], dy = o.pos.y - e[13], dz = o.pos.z - e[14], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    if (d > 3200) { AU.drops++; return; }
    vol *= d < 35 ? 1 : 35 / (35 + (d - 35) * .9);
    const rl = Math.hypot(e[0], e[1], e[2]) || 1, fl = Math.hypot(e[8], e[9], e[10]) || 1;
    pan = auCl((dx * e[0] + dy * e[1] + dz * e[2]) / (d * rl), -1, 1) * .85;
    const behind = (dx * e[8] + dy * e[9] + dz * e[10]) / (d * fl);
    if (behind > .3) vol *= 1 - (behind - .3) * .25;
    if (d > 120) lp = auCl(16000 * Math.exp(-d / 800), 700, 16000);
    if (vol < .004) { AU.drops++; return; }
    o = Object.assign({}, o, { _d: d });
    if (AU_DLY[name] && d > 80) dly = Math.min(1.4, (d - 80) / 343);
  }
  auLast[name] = t;
  const out = c.createGain(); out.gain.value = auCl(vol, 0, 2);
  let tail = out, nodes = [out];
  if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p; nodes.push(p); }
  if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; tail.connect(f); tail = f; nodes.push(f); }
  tail.connect(AU.b.sfx); if (m[2]) tail.connect(AU.b.rvSfx);
  let dur = .5;
  try { dur = (fx(out, t + dly, o.rate || 1, o) || .5) + dly; } catch (e) { console.error(e); }
  vs.push(t + dur); if (AU.off) return; AU.shots++;
  const done = () => { AU.shots--; for (const x of nodes) try { x.disconnect(); } catch (e) { /* gone */ } };
  setTimeout(done, dur * 1000 + 300);
}

// ---------- engine ----------
// One voice for the player's aircraft, rebuilt when the engine kind changes. Kinds (= the aircraft's `eng`):
//   'ab'  afterburning jet: compressor whine, turbine hum, tearing roar, afterburner rumble with flutter and crackle
//   'jet' jet without afterburner: a howlier whine and roar, no burner
//   'fan' high-bypass turbofans (airliners, freighters): buzz-saw fan drone with twin-engine beating, soft whine, smooth rumble
//   'prop' piston engine + propeller: firing pulses with exhaust bark, putter at idle, blade-pass buzz rising with RPM
//   'turboprop': constant-speed propeller drone (beating twins), gearbox tone and a turbine whine
//   'rocket': broadband hiss, deep roar and crackle
// Shared layers: wind rush rising with speed (whistle near the sound barrier), hover thrust (downwash roar, rotor slap for
// propeller kinds), G-strain breathing, and a sonic boom thump when the aircraft goes through the barrier.
let auE = null;
const AU_EKINDS = { ab: 1, jet: 1, fan: 1, prop: 1, turboprop: 1, rocket: 1 };
function auEngBuild(kind) {
  const c = AU.ctx, t = auNow(), E = { kind, src: [] }, g = (p, v) => { const x = c.createGain(); x.gain.value = v || 0; if (p) x.connect(p); return x; };
  const flt = (type, f, q, p) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; if (p) x.connect(p); return x; };
  const osc = (type, p, f) => { const o = c.createOscillator(); o.type = type; if (f) o.frequency.value = f; if (p) o.connect(p); E.src.push(o); return o; };
  const buf = (b) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; E.src.push(s); return s; };
  E.out = g(AU.b.eng, 0); E.lp = flt('lowpass', 18000, .5, E.out);
  E.white = buf(AU.wn); E.brown = buf(AU.bn);
  // wind and the transonic whistle (not muffled by the engine low-pass: they have their own)
  E.windG = g(AU.b.eng); E.windLp = flt('lowpass', 9000, .5, E.windG); E.windF = flt('bandpass', 600, .5, E.windLp); E.white.connect(E.windF);
  E.whG = g(E.windLp); E.whF = flt('bandpass', 2600, 7, E.whG); E.white.connect(E.whF);
  // hover thrust: low downwash roar, amplitude-modulated into a rotor 'wop' for propeller kinds
  E.hvG = g(E.lp); E.hvAm = g(E.hvG, 1); E.hvF = flt('lowpass', 480, .8, E.hvAm); E.brown.connect(E.hvF); E.hvB = flt('bandpass', 1100, .7, E.hvAm); E.white.connect(E.hvB);
  E.hvLfo = osc('sine', null, 16); E.hvD = g(E.hvAm.gain, 0); E.hvLfo.connect(E.hvD);
  if (kind === 'prop') {
    // firing pulses (sawtooth, low-passed) + an exhaust noise band gated at the firing rate + the propeller buzz
    E.fG = g(E.lp); E.fF = flt('lowpass', 700, .9, E.fG); E.fo = osc('sawtooth', E.fF, 60);
    E.exG = g(E.lp); E.exAm = g(E.exG, .5); E.exF = flt('bandpass', 420, .9, E.exAm); E.white.connect(E.exF); E.exSq = osc('square', null, 60); E.exD = g(E.exAm.gain, .5); E.exSq.connect(E.exD);
    E.pbG = g(E.lp); E.pbF = flt('lowpass', 900, .7, E.pbG); E.pb = osc('sawtooth', E.pbF, 90);
    E.put = osc('sine', null, 6); E.putD = g(E.fG.gain, 0); E.put.connect(E.putD);
    E.rG = g(E.lp); E.rF = flt('lowpass', 260, .7, E.rG); E.brown.connect(E.rF);
  } else if (kind === 'turboprop') {
    E.pbG = g(E.lp); E.pbF = flt('lowpass', 800, .8, E.pbG); E.pb = osc('sawtooth', E.pbF, 100); E.pb2 = osc('sawtooth', E.pbF, 101.4);
    E.gbG = g(E.lp); E.gb = osc('sine', E.gbG, 800);
    E.wG = g(E.lp); E.wF = flt('bandpass', 3500, 4, E.wG); E.o1 = osc('sine', E.wF, 3500);
    E.rG = g(E.lp); E.rF = flt('lowpass', 350, .7, E.rG); E.brown.connect(E.rF);
    E.tG = g(E.lp); E.tF = flt('bandpass', 900, .7, E.tG); E.white.connect(E.tF);
  } else if (kind === 'fan') {
    // two engines' fan shafts, slightly apart so they beat; a soft whine; smooth low roar
    E.fzG = g(E.lp); E.fzF = flt('bandpass', 700, 1.1, E.fzG); E.fz = osc('sawtooth', E.fzF, 80); E.fz2 = osc('sawtooth', E.fzF, 80.7);
    E.wG = g(E.lp); E.wF = flt('bandpass', 2600, 5, E.wG); E.o1 = osc('sine', E.wF, 2600); E.o1b = osc('sine', E.wF, 2610);
    E.rG = g(E.lp); E.rF = flt('lowpass', 420, .6, E.rG); E.brown.connect(E.rF);
    E.tG = g(E.lp); E.tF = flt('bandpass', 1200, .6, E.tG); E.white.connect(E.tF);
  } else if (kind === 'rocket') {
    E.tG = g(E.lp); E.tF = flt('bandpass', 2600, .45, E.tG); E.white.connect(E.tF);
    E.rG = g(E.lp); E.rF = flt('lowpass', 520, .6, E.rG); E.brown.connect(E.rF);
    E.bG = g(E.lp); E.bF = flt('lowpass', 110, .9, E.bG); E.brown.connect(E.bF);
    E.crk = buf(AU.cr); E.cG = g(E.lp); E.cF = flt('highpass', 1400, .7, E.cG); E.crk.connect(E.cF);
  } else {
    // turbine jets ('ab' and 'jet'): compressor whine (blade-pass), turbine hum, roar, afterburner rumble + crackle
    E.wG = g(E.lp); E.wF = flt('bandpass', 3000, 3, E.wG); E.o1 = osc('sine', E.wF); E.o1b = osc('sine', E.wF); E.o1b.detune.value = 14;
    E.hG = g(E.lp); E.hF = flt('lowpass', 700, .7, E.hG); E.o2 = osc('triangle', E.hF);
    E.lfo = osc('sine', null, .37); const lg = g(null, 9); E.lfo.connect(lg); lg.connect(E.o1.frequency); lg.connect(E.o1b.frequency); lg.connect(E.o2.frequency);
    E.rG = g(E.lp); E.rF = flt('lowpass', 500, .6, E.rG); E.brown.connect(E.rF);
    E.bG = g(E.lp); E.bF = flt('lowpass', 120, .9, E.bG); E.brown.connect(E.bF);
    E.flut = osc('sawtooth', null, 13); E.flutG = g(null, 0); E.flut.connect(E.flutG); E.flutG.connect(E.bG.gain);
    E.tG = g(E.lp); E.tF = flt('bandpass', 900, .7, E.tG); E.white.connect(E.tF);
    E.crk = buf(AU.cr); E.cG = g(E.lp); E.cF = flt('highpass', 1300, .7, E.cG); E.crk.connect(E.cF);
  }
  E.src.forEach(s => { s.start(t, s.buffer ? auR() * 1.8 : 0); AU.n++; });
  E.offT = 0; E.lastUp = -1; E.brNext = 0; E.gs = 0; E.n1 = .3; E.rpm = 0; E.prevSpd = 0; E.boomT = -99;
  return E;
}
function auEngKill(E0) { const E = E0 || auE; if (!E) return; if (E === auE) auE = null; E.src.forEach(s => { try { s.stop(); s.disconnect(); } catch (e) { /* gone */ } AU.n--; }); try { E.out.disconnect(); E.windG.disconnect(); } catch (e) { /* gone */ } }
// G-strain: the anti-G 'hook' breath, a strained grunt held against the load and a quick sharp inhale
function auBreath(t, k, ck) {
  const o = AU.b.sfx, v = (ck ? .16 : .06) * k;
  auN(o, t, { ft: 'bandpass', f: auRr(560, 700), q: 3, a: .04, h: .32, d: .5, v });
  auN(o, t, { ft: 'bandpass', f: 1500, q: 2.5, a: .03, h: .25, d: .45, v: v * .5 });
  auT(o, t, { w: 'sawtooth', f: auRr(95, 115), f2: 125, a: .05, h: .25, d: .45, v: v * .18, lp: 700 });
  auN(o, t + .62, { ft: 'highpass', f: 1900, f2: 2600, a: .02, h: .06, d: .2, v: v * .7 });
}
// engineSet({ thr, boost, spd, cockpit, alt, g, on, kind, hover }) — every frame
function engineSet(o) {
  if (!o) return;
  if (!auLive()) { auWant.eng = Object.assign({}, o); return; }
  const on = o.on !== false, t = auNow();
  auJetsStep(o, t);
  if (!on) { if (auE && !auE.offT) { auE.offT = t; auE.out.gain.setTargetAtTime(0, t, .25); auE.windG.gain.setTargetAtTime(0, t, .25); } auWant.eng = null; return; }
  auWant.eng = null;
  const me = typeof PLAY !== 'undefined' && PLAY && PLAY.me, mk = me && me.jet && me.jet.eng, kind = AU_EKINDS[o.kind] ? o.kind : AU_EKINDS[mk] ? mk : 'ab';
  if (auE && auE.kind !== kind) { const old = auE; old.out.gain.setTargetAtTime(0, t, .08); old.windG.gain.setTargetAtTime(0, t, .08); auE = null; setTimeout(() => auEngKill(old), 600); }
  if (!auE) auE = auEngBuild(kind);
  const E = auE, wasOff = E.offT; E.offT = 0;
  if (!wasOff && t - E.lastUp < .03) return;
  const dt = Math.min(.2, t - (E.lastUp < 0 ? t : E.lastUp)); E.lastUp = t;
  const thr = auCl(+o.thr || 0, 0, 1), bst = o.boost ? (o.boost === true ? 1 : auCl(+o.boost, 0, 1)) : 0, spd = Math.max(0, +o.spd || 0), ck = !!o.cockpit, gl = auCl(Math.abs(+o.g || 0), 0, 1.5), hv = auCl(+o.hover || 0, 0, 1);
  const tc = .08, set = (p, v, k) => p.setTargetAtTime(v, t, k || tc);
  // spool: N1 follows the throttle with a lag (big fans are slow, pistons quick)
  const lag = kind === 'fan' ? .9 : kind === 'prop' ? 3.5 : kind === 'turboprop' ? 1.6 : 2.2;
  E.n1 = lp(E.n1, .3 + thr * .62 + bst * .08, 1 - Math.exp(-dt * lag)); const n1 = E.n1;
  if (kind === 'prop') {
    // piston: RPM from the throttle (and the propeller windmilling with speed); 6 cylinders → 3 firings per revolution
    const rpm = 650 + (n1 - .3) / .7 * 2100 + Math.min(250, spd * .8), ff = rpm / 60 * 3, bpf = rpm / 60 * 3;
    set(E.fo.frequency, ff, .05); set(E.exSq.frequency, ff, .05); set(E.pb.frequency, bpf, .06);
    set(E.fF.frequency, 380 + thr * 1100, .1); set(E.fG.gain, (.1 + thr * .16) * (ck ? 1.15 : 1), .1);
    set(E.exF.frequency, 300 + thr * 700, .1); set(E.exG.gain, (.1 + thr * .22) * (ck ? .8 : 1), .1);
    set(E.pbF.frequency, 500 + thr * 1400 + spd * 2, .1); set(E.pbG.gain, (.03 + thr * .07) * (ck ? .8 : 1.3), .1);
    // the uneven putter of an idling piston engine fades as it revs up
    set(E.put.frequency, 4 + auR() * 5, .2); set(E.putD.gain, (1 - thr) * .07, .2);
    set(E.rG.gain, .12 + thr * .16, .2);
    set(E.hvLfo.frequency, bpf * .25, .1); set(E.hvD.gain, hv * .7, .2);
  } else if (kind === 'turboprop') {
    // constant-speed propellers: the drone barely changes pitch, the blades bite harder with power
    const pr = 1000 + thr * 250 + bst * 60, bpf = pr / 60 * 4;
    set(E.pb.frequency, bpf, .5); set(E.pb2.frequency, bpf * 1.012, .5); set(E.pbF.frequency, 500 + thr * 1200, .2); set(E.pbG.gain, (.07 + thr * .16) * (ck ? 1.1 : 1), .2);
    set(E.gb.frequency, bpf * 7.5, .5); set(E.gbG.gain, .006 + thr * .01, .3);
    set(E.o1.frequency, 3400 + n1 * 2600, .6); set(E.wF.frequency, 3400 + n1 * 2600, .6); set(E.wG.gain, (.01 + n1 * .018) * (ck ? .6 : 1), .3);
    set(E.rG.gain, .16 + thr * .26, .2); set(E.tF.frequency, 700 + thr * 700); set(E.tG.gain, .02 + thr * .05, .2);
    set(E.hvLfo.frequency, bpf * .25, .2); set(E.hvD.gain, hv * .75, .2);
  } else if (kind === 'fan') {
    const sh = 38 + n1 * 70;
    set(E.fz.frequency, sh, .4); set(E.fz2.frequency, sh * 1.009, .4); set(E.fzF.frequency, 260 + n1 * 900, .4); set(E.fzG.gain, (.03 + n1 * n1 * .09) * (ck ? 1.1 : 1), .3);
    const wf = 1800 + n1 * 2400; set(E.o1.frequency, wf, .6); set(E.o1b.frequency, wf * 1.004, .6); set(E.wF.frequency, wf, .6); set(E.wG.gain, (.008 + n1 * .02) * (ck ? .45 : 1), .3);
    set(E.rF.frequency, 260 + thr * 520, .3); set(E.rG.gain, (.14 + thr * .38) * (ck ? .9 : 1), .3);
    set(E.tF.frequency, 900 + thr * 800); set(E.tG.gain, (.01 + thr * .04) * (ck ? .4 : 1), .3);
    set(E.hvD.gain, 0);
  } else if (kind === 'rocket') {
    set(E.tF.frequency, 1800 + thr * 1800 + bst * 900, .1); set(E.tG.gain, (.06 + thr * .34 + bst * .16) * (ck ? .6 : 1), .08);
    set(E.rF.frequency, 300 + thr * 700, .1); set(E.rG.gain, .14 + thr * .5 + bst * .2, .08);
    set(E.bG.gain, thr * .35 + bst * .4, .08); set(E.cG.gain, (thr * .12 + bst * .22) * (ck ? .5 : 1), .08);
    set(E.hvD.gain, 0);
  } else {
    // turbine jets: the whine sits in the 2.5-5 kHz band ('jet' howls lower and louder, no burner)
    const nj = kind === 'jet', wf = nj ? 1500 + n1 * 2300 : 2200 + n1 * 2900;
    set(E.o1.frequency, wf, .35); set(E.o1b.frequency, wf * .5, .35); set(E.wF.frequency, nj ? 1700 + n1 * 2000 : 2600 + n1 * 2600, .35);
    set(E.wG.gain, (.016 + thr * (nj ? .045 : .028)) * (ck ? .7 : 1), .2);
    set(E.o2.frequency, 70 + n1 * 160, .4); set(E.hG.gain, (.05 + thr * .07) * (ck ? 1.2 : 1), .2);
    set(E.rF.frequency, 300 + thr * 900 + bst * 600, .2); set(E.rG.gain, (.22 + thr * .42 + gl * .08 + (nj ? bst * .2 : 0)) * (ck ? .75 : 1), .2);
    set(E.tF.frequency, 700 + thr * 900); set(E.tG.gain, (.02 + thr * .05 + bst * (nj ? .05 : .1)) * (ck ? .5 : 1), .15);
    const ab = nj ? 0 : bst;
    set(E.bG.gain, ab * .62 + gl * .05, .12); set(E.flutG.gain, ab * .16, .12); set(E.flut.frequency, 9 + auR() * 7, .1);
    set(E.cG.gain, ab * (ck ? .1 : .26), .12);
    set(E.hvD.gain, 0);
  }
  // hover thrust: downwash roar that grows with lift (and the throttle)
  set(E.hvG.gain, hv * (.2 + thr * .45) * (ck ? .8 : 1), .2); set(E.hvF.frequency, 300 + thr * 400, .2);
  // wind: rises with speed (and G), louder outside; a narrow whistle builds near the sound barrier
  const ws = auCl(spd / 300, 0, 1.4), quiet = kind === 'fan' ? .75 : 1;
  set(E.windF.frequency, 260 + spd * 5 + gl * 300); set(E.windG.gain, (ws * ws * (ck ? .26 : .7) + gl * .06) * quiet, .15); set(E.windLp.frequency, ck ? 1400 : 9000, .1);
  const sup = auCl((spd - 270) / 70, 0, 1); set(E.whF.frequency, 2200 + spd * 3); set(E.whG.gain, sup * .08, .2);
  set(E.lp.frequency, ck ? (kind === 'fan' ? 1500 : 2600) : 16000, .1); set(E.out.gain, ck ? .78 : 1, .15);
  // through the sound barrier: one boom (not again until it has slowed down well below)
  if (E.prevSpd < 335 && spd >= 335 && t - E.boomT > 6) { E.boomT = t; SFX('sonicBoom', { vol: ck ? .7 : 1 }); }
  E.prevSpd = spd;
  // G-strain breathing in hard sustained pulls
  E.gs = gl > .6 && spd > 90 ? Math.min(3, E.gs + dt) : Math.max(0, E.gs - dt * 2);
  if (E.gs > .6 && t >= E.brNext) { auBreath(t + .02, auCl((gl - .5) * 1.6, .4, 1), ck); E.brNext = t + auRr(1.9, 2.5); }
}
// ---------- other jets: 3 pooled voices with distance, panning, air absorption and Doppler ----------
const auJ = { v: [], lastT: -1, on: false };
function auJetVoice() {
  const c = AU.ctx, t = auNow(), v = { c: null, vr: 0 };
  v.out = c.createGain(); v.out.gain.value = 0; v.lp = c.createBiquadFilter(); v.lp.type = 'lowpass'; v.lp.frequency.value = 8000;
  v.pan = c.createStereoPanner ? c.createStereoPanner() : null;
  v.out.connect(v.lp); if (v.pan) { v.lp.connect(v.pan); v.pan.connect(AU.b.sfx); } else v.lp.connect(AU.b.sfx);
  v.br = c.createBufferSource(); v.br.buffer = AU.bn; v.br.loop = true; v.rf = c.createBiquadFilter(); v.rf.type = 'lowpass'; v.rf.frequency.value = 900; v.rg = c.createGain(); v.rg.gain.value = .9;
  v.br.connect(v.rf); v.rf.connect(v.rg); v.rg.connect(v.out);
  v.wn = c.createBufferSource(); v.wn.buffer = AU.wn; v.wn.loop = true; v.hf = c.createBiquadFilter(); v.hf.type = 'bandpass'; v.hf.frequency.value = 1800; v.hf.Q.value = .8; v.hg = c.createGain(); v.hg.gain.value = .25;
  v.wn.connect(v.hf); v.hf.connect(v.hg); v.hg.connect(v.out);
  v.os = c.createOscillator(); v.os.type = 'sine'; v.os.frequency.value = 3000; v.og = c.createGain(); v.og.gain.value = .03; v.os.connect(v.og); v.og.connect(v.out);
  [v.br, v.wn, v.os].forEach(s => { s.start(t, s.buffer ? auR() * 1.8 : 0); AU.n++; });
  return v;
}
function auJetsStep(o, t) {
  if (t - auJ.lastT < .033) return; auJ.lastT = t;
  const P = typeof PLAY !== 'undefined' ? PLAY : null, cam = typeof G !== 'undefined' && G && G.cam;
  if (!P || !P.crafts || !cam || !cam.matrixWorld) { auJetsMute(t); return; }
  const e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], me = P.me, ck = !!o.cockpit;
  const near = [];
  for (const c of P.crafts) {
    if (!c.alive || c.me || !c.pos) continue;
    const dx = c.pos.x - cx, dy = c.pos.y - cy, dz = c.pos.z - cz, d = dx * dx + dy * dy + dz * dz;
    if (d < 2.6e6) near.push([d, c]);
  }
  near.sort((a, b) => a[0] - b[0]);
  const want = near.slice(0, 3).map(n => n[1]);
  if (!want.length && !auJ.on) return;
  while (auJ.v.length < want.length) auJ.v.push(auJetVoice());
  auJ.on = want.length > 0;
  // keep each jet on the voice it already has, so nothing jumps
  for (const v of auJ.v) if (v.c && !want.includes(v.c)) v.c = null;
  for (const c of want) if (!auJ.v.some(v => v.c === c)) { const f = auJ.v.find(v => !v.c); if (f) { f.c = c; f.vr = 0; } }
  const rl = Math.hypot(e[0], e[1], e[2]) || 1;
  for (const v of auJ.v) {
    const c = v.c;
    if (!c) { v.out.gain.setTargetAtTime(0, t, .15); continue; }
    const dx = c.pos.x - cx, dy = c.pos.y - cy, dz = c.pos.z - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, ux = dx / d, uy = dy / d, uz = dz / d;
    // closing speed along the line of sight → Doppler shift (listener moves with the player's jet)
    const vs = -(c.vel.x * ux + c.vel.y * uy + c.vel.z * uz), vl = me && me.alive ? me.vel.x * ux + me.vel.y * uy + me.vel.z * uz : 0;
    const dop = auCl((343 + vl) / Math.max(60, 343 - vs), .55, 1.8), clos = vs + vl;
    if (v.vr > 25 && clos <= 0 && d < 160) SFX('whoosh', { pos: c.pos, vol: auCl(1.2 - d / 160, .2, 1), rate: auCl(dop, .8, 1.25) });
    v.vr = clos;
    const thr = auCl(c.thr === undefined ? .7 : c.thr, 0, 1), bst = c.boosting ? 1 : 0;
    const g = (.5 + thr * .35 + bst * .3) * 70 / (70 + d * 1.15) * (ck ? .55 : 1);
    v.out.gain.setTargetAtTime(g * .55, t, .06);
    v.lp.frequency.setTargetAtTime(auCl(15000 * Math.exp(-d / 650), 350, 15000) * (ck ? .35 : 1), t, .06);
    v.br.playbackRate.setTargetAtTime(dop, t, .06); v.wn.playbackRate.setTargetAtTime(dop, t, .06);
    v.rf.frequency.setTargetAtTime((500 + thr * 700 + bst * 400) * dop, t, .06); v.hf.frequency.setTargetAtTime((1400 + thr * 900) * dop, t, .06);
    const ek = c.jet && c.jet.eng, pk = ek === 'prop' || ek === 'turboprop';
    if (v.pk !== pk) { v.pk = pk; v.os.type = pk ? 'sawtooth' : 'sine'; }
    if (pk) { v.os.frequency.setTargetAtTime((ek === 'prop' ? 70 + thr * 70 : 105) * dop, t, .06); v.og.gain.setTargetAtTime(.025 + .03 * thr, t, .1); }
    else { v.os.frequency.setTargetAtTime((2400 + thr * 2200) * dop, t, .06); v.og.gain.setTargetAtTime(.02 + .03 * thr, t, .1); }
    if (v.pan) v.pan.pan.setTargetAtTime(auCl((dx * e[0] + dy * e[1] + dz * e[2]) / (d * rl), -1, 1) * .85, t, .05);
  }
}
function auJetsMute(t) { if (!auJ.on) return; auJ.on = false; for (const v of auJ.v) { v.c = null; v.out.gain.setTargetAtTime(0, t, .2); } }

// ---------- alarms ----------
const AU_APRI = { missile: 5, ground: 4, lock: 3, stall: 2, gear: 2, sink: 1, damage: 1, fuel: 1 };
const auAl = { want: {}, cur: '', next: 0, i: 0 };
// alarm(kind) turns a looping alarm on (safe to call every frame); the highest priority one wins.
// kinds: 'lock' (radar lock: RWR 'deedle'), 'missile' (launch warning: fast warble), 'ground' (pull-up whoop),
// 'stall' (stall horn), 'gear' (landing gear warning horn), 'sink' / 'damage' / 'fuel' (master caution chime)
function alarm(kind) { if (!AU_APRI[kind]) return; auAl.want[kind] = 1; }
// alarmStop() stops all, alarmStop(kind) only that one
function alarmStop(kind) { if (kind) delete auAl.want[kind]; else auAl.want = {}; }
function auAlarmSched(until) {
  let best = '', bp = 0; for (const k in auAl.want) if (AU_APRI[k] > bp) { bp = AU_APRI[k]; best = k; }
  if (best !== auAl.cur) { auAl.cur = best; auAl.next = auNow() + .02; auAl.i = 0; }
  if (!best) return;
  const o = AU.b.alarm;
  while (auAl.next < until) {
    const t = Math.max(auAl.next, auNow()), i = auAl.i++;
    if (best === 'lock') {
      // radar warning: a pair of short 'deedle' tone bursts, repeating
      for (let k = 0; k < 4; k++) auT(o, t + k * .05, { w: 'square', f: k % 2 ? 1180 : 940, a: .002, h: .03, d: .045, v: .045, lp: 3200 });
      auAl.next = t + .6;
    } else if (best === 'missile') {
      // launch warning: urgent high warble, no gaps
      auT(o, t, { w: 'square', f: i % 2 ? 1900 : 1450, a: .002, h: .045, d: .06, v: .06, lp: 5200 }); auAl.next = t + .065;
    } else if (best === 'ground') {
      // pull up: a rising 'whoop' twice, then a gap for the voice
      for (const d of [0, .42]) { auT(o, t + d, { w: 'triangle', f: 380, f2: 900, gl: .32, a: .01, h: .26, d: .34, v: .1 }); auT(o, t + d, { w: 'square', f: 380, f2: 900, gl: .32, a: .01, h: .26, d: .34, v: .02, lp: 2200 }); }
      auAl.next = t + 1.3;
    } else if (best === 'stall') {
      // stall horn: a buzzy low tone with a hard tremolo
      const c = AU.ctx, s = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), am = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
      s.type = 'sawtooth'; s.frequency.value = 410; m.type = 'square'; m.frequency.value = 11; mg.gain.value = .5; am.gain.value = .5; f.type = 'lowpass'; f.frequency.value = 1400;
      g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(.06, t + .02); g.gain.setValueAtTime(.06, t + .5); g.gain.linearRampToValueAtTime(1e-4, t + .54);
      m.connect(mg); mg.connect(am.gain); s.connect(am); am.connect(f); f.connect(g); g.connect(o);
      auSrc(s, t, t + .56, [am, f, g]); auSrc(m, t, t + .56, [mg]);
      auAl.next = t + .75;
    } else if (best === 'gear') {
      // gear horn: an intermittent buzzy horn
      auT(o, t, { w: 'sawtooth', f: 280, a: .01, h: .32, d: .36, v: .05, lp: 1100 }); auT(o, t, { w: 'square', f: 420, a: .01, h: .32, d: .36, v: .015, lp: 1500 });
      auAl.next = t + .6;
    } else {
      // master caution: a soft two-tone chime
      auBell(o, t, 1046, .06, .5); auBell(o, t + .28, 784, .06, .7); auAl.next = t + 1.6;
    }
  }
}

// ---------- voice ----------
let auVo = null, auVoG = null, auSay = { last: 0, txt: '', txtT: 0, pend: null };
function auPickVoice(male) {
  const ss = window.speechSynthesis; if (!ss) return null;
  const vs = ss.getVoices() || [], en = vs.filter(v => /^en([-_]|$)/i.test(v.lang || ''));
  const pref = male ? [/Google UK English Male/i, /Daniel/i, /Alex\b/i, /Guy|Ryan|Christopher|Eric/i, /David|Mark|Fred|George/i] : [/Google UK English Female/i, /Samantha/i, /Aria|Jenny|Libby|Sonia/i, /Google US English/i, /Zira|Hazel|Karen|Moira|Serena/i];
  for (const p of pref) { const v = en.find(x => p.test(x.name)); if (v) return v; }
  return en.find(v => v.localService) || en[0] || null;
}
function auRadioBeep(t) { const o = AU.b.vox; auT(o, t, { w: 'square', f: 1250, a: .003, h: .04, d: .06, v: .04, lp: 2800 }); auT(o, t + .07, { w: 'square', f: 1650, a: .003, h: .04, d: .06, v: .04, lp: 2800 }); }
function auDuck(k, dur) { if (!AU.ready) return; const t = auNow(), p = AU.b.duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(k, t, .08); p.setTargetAtTime(1, t + dur, .4); }
// announce(text, o): short cockpit voice line. Rate-limited; at most one waiting line.
// o.now: urgent (cuts off what is being said, no queue); o.gpws: the flat ground-proximity voice (male, no attention beep)
function announce(text, o) {
  if (!text) return;
  o = o || {};
  const s = auSet(); if (!(+s.voice > 0) || !(+s.vol > 0)) return;
  const now = performance.now();
  if (text === auSay.txt && now - auSay.txtT < (o.now ? 1200 : 3500)) return;
  const ss = window.speechSynthesis;
  if (ss && !o.now && (ss.speaking || ss.pending || now - auSay.last < 900)) { auSay.pend = { text, o, at: now }; return; }
  if (ss && o.now && (ss.speaking || ss.pending)) { try { ss.cancel(); } catch (e) { /* ignore */ } }
  auSay.txt = text; auSay.txtT = now; auSay.last = now;
  if (auLive()) { if (!o.gpws) auRadioBeep(auNow() + .01); auDuck(.55, 1.5); }
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { if (auLive()) { const t = auNow() + .16; auT(AU.b.vox, t, { f: o.gpws ? 620 : 880, d: .25, v: .06 }); auT(AU.b.vox, t + .18, { f: o.gpws ? 520 : 660, d: .3, v: .06 }); } return; }
  setTimeout(() => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      let v; if (o.gpws) { if (!auVoG) auVoG = auPickVoice(true); v = auVoG; } else { if (!auVo) auVo = auPickVoice(false); v = auVo; }
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
      u.rate = o.gpws ? 1.05 : 1.12; u.pitch = o.gpws ? .8 : 1; u.volume = auCl(+s.voice * +s.vol, 0, 1);
      u.onend = u.onerror = () => { auSay.last = performance.now() - 600; };
      ss.speak(u);
    } catch (e) { /* speech unavailable: stay silent */ }
  }, o.now ? 20 : 140);
}
if (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', () => { auVo = null; auVoG = null; });
function auSayTick() {
  const p = auSay.pend, ss = window.speechSynthesis; if (!p || !ss) return;
  if (performance.now() - p.at > 3000) { auSay.pend = null; return; }
  if (!ss.speaking && !ss.pending && performance.now() - auSay.last > 900) { auSay.pend = null; announce(p.text, p.o); }
}
// fictional cockpit / ground-proximity callouts: callout(kind)
const AU_CALLS = {
  ground: ['Pull up.', 1], pullup: ['Pull up.', 1], terrain: ['Too low, terrain.', 1], gear: ['Too low, gear.', 1], gearDown: ['Gear down.', 0], gearUp: ['Gear up.', 0], sink: ['Sink rate.', 1],
  stall: ['Stall. Stall.', 1], minimums: ['Minimums.', 1], approaching: ['Approaching minimums.', 1], retard: ['Retard.', 1], bank: ['Bank angle.', 1], overspeed: ['Overspeed.', 1],
  missile: ['Missile. Missile.', 0], lock: ['Radar lock.', 0], damage: ['Engine fire.', 0], fuel: ['Fuel low.', 0], glideslope: ['Glide slope.', 1], hover: ['Hover mode.', 0], flaps: ['Flaps.', 0],
};
function callout(kind) {
  const c = AU_CALLS[kind]; if (!c) { if (kind) announce(String(kind)); return; }
  announce(c[0], { now: c[1] === 1 && kind !== 'approaching', gpws: c[1] === 1 });
}
// callAlt(metres above the ground): radio-altitude callouts on the way down — five hundred, one hundred, fifty, forty,
// thirty, twenty, ten (feet). Call it every frame on an approach; it re-arms once the aircraft climbs above 700 ft.
const AU_ALTC = [[500, 'Five hundred.'], [100, 'One hundred.'], [50, 'Fifty.'], [40, 'Forty.'], [30, 'Thirty.'], [20, 'Twenty.'], [10, 'Ten.']];
const auCa = { armed: false, prev: 1e9 };
function callAlt(m) {
  const ft = (+m) * 3.28084; if (!isFinite(ft)) return;
  if (ft > 700) { auCa.armed = true; auCa.prev = ft; return; }
  if (auCa.armed) for (const [h, txt] of AU_ALTC) if (auCa.prev > h && ft <= h) { announce(txt, { now: true, gpws: true }); if (h === 10) auCa.armed = false; break; }
  auCa.prev = ft;
}

// ---------- radio chatter ----------
// fictional call signs and a fictional airfield; tower / approach style phrasing
const RADIO_LINES = {
  start: ['Skybreak Tower: wind two-seven-zero at eight, cleared for takeoff. Have a good flight.', 'Range control: airspace is clear, you are cleared in.', 'Skybreak Approach: radar contact. Proceed as requested.', 'Lead, Two is on your wing. Looking good.', 'Tower: altimeter two-niner-niner-two, the sky is yours.'],
  kill: ['Target drone down. Good hit!', 'Splash one drone.', 'Nice shooting, lead!', 'That drone is out of the sky.', 'Range control: hit confirmed.', 'Good hit, good hit!', 'Another target down. Keep it up.'],
  hit: ['Check six, drone on your tail!', 'You\'re taking hits, lead!', 'Break left, break left!', 'Shake him off!', 'Watch that one behind you.'],
  lowHp: ['Lead, you\'re trailing smoke!', 'Check your engine, you\'re streaming smoke.', 'Hang in there, almost through!', 'Pull back and regroup!'],
  win: ['Range control: all targets down. Great flying!', 'Mission complete. Nice work today.', 'That\'s how it\'s done!', 'Tower: outstanding. Return to base at your leisure.', 'Textbook. Absolutely textbook.'],
  lose: ['We\'ll get them next time.', 'Regroup at base and shake it off.', 'Range control: exercise over. Debrief in five.', 'Rough one. Back to the hangar.'],
  wave: ['Range control: next set of target drones launching.', 'More drones on radar.', 'Heads up, fresh targets inbound from the north.', 'Big group of drones coming in fast.'],
  race: ['Gate\'s clear, push it!', 'Stay tight on the line!', 'Full power, you\'ve got this!', 'Last lap, give it everything!', 'Smooth through the turn. Nice!', 'Thread the needle!'],
  zone: ['Zone secured!', 'Hold the zone, hold it!', 'They\'re taking the zone, get back there!', 'Contested! Clear them out!', 'Zone\'s neutral, grab it!'],
  ally: ['Two, on your wing!', 'Covering you, lead!', 'I\'ve got the one on the left!', 'Rolling in, cover me!', 'Coming around for another pass!', 'Copy, moving to engage.'],
  land: ['Skybreak Tower: wind calm, runway two-seven, cleared to land.', 'Approach: on glide path, on centreline. Continue.', 'Tower: gear check, cleared to land.', 'Nice and stable. Keep it coming.', 'Tower: welcome back. Taxi to the apron when able.'],
  goaround: ['Tower: go around, go around.', 'Too high, too fast. Go around and try again.'],
  rescue: ['Rescue coordination: hiker reported near the ridge, marked on your map.', 'Boat in distress, two people aboard. Find a spot to set down.', 'Pick-up confirmed. Bring them home.', 'Good job. Medical team is waiting at the field.'],
  stunt: ['Nice roll!', 'Beautiful loop!', 'The crowd loves it!', 'Knife edge! Hold it, hold it!', 'Low pass, very nice.', 'That was smooth.'],
};

const auRq = { busy: 0, q: [] };
const AU_VOW = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [660, 1720], [440, 1020], [490, 1350], [390, 1990]];
// radio(who, text): squelch + band-limited noise + chirpy synthetic burble timed to the text; subtitle via radioSub
function radio(who, text) {
  const s = auSet(); if (s.radio === false || !text) return;
  if (!auLive()) { if (typeof radioSub === 'function') radioSub(who, text); return; }
  const now = auNow();
  if (auRq.busy > now) { if (auRq.q.length >= 2) auRq.q.shift(); auRq.q.push([who, text]); return; }
  if (typeof radioSub === 'function') { try { radioSub(who, text); } catch (e) { console.error(e); } }
  const c = AU.ctx, t = now + .02, dur = auCl(.5 + text.length * .052, .8, 3.6), end = t + .1 + dur;
  const out = c.createGain(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper();
  hp.type = 'highpass'; hp.frequency.value = 380; lp.type = 'lowpass'; lp.frequency.value = 2700;
  if (!AU.rCurve) { const k = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; k[i] = Math.tanh(x * 2.5) / Math.tanh(2.5); } AU.rCurve = k; }
  sh.curve = AU.rCurve; out.gain.value = .55;
  out.connect(hp); hp.connect(sh); sh.connect(lp); lp.connect(AU.b.vox);
  // squelch open, noise bed
  auN(out, t, { ft: 'highpass', f: 1200, a: .002, d: .06, v: .5 });
  auT(out, t, { w: 'square', f: 2300, d: .03, v: .08 });
  auN(out, t + .04, { ft: 'bandpass', f: 1700, q: .6, a: .03, h: dur, d: dur + .1, v: .1 });
  auN(out, t + .04, { b: AU.cr, ft: 'highpass', f: 2000, a: .05, h: dur, d: dur + .1, v: .12, r: 1.4 });
  // the burble: a buzzy source through two moving formant filters, gated per syllable
  const h = (typeof hash32 === 'function' ? hash32(who || 'x') : 7) % 1000 / 1000, f0 = 120 + h * 80;
  const src = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), gate = c.createGain(), mix = c.createGain();
  src.type = 'sawtooth'; f1.type = f2.type = 'bandpass'; f1.Q.value = 7; f2.Q.value = 9; mix.gain.value = 1;
  src.connect(f1); src.connect(f2); f1.connect(gate); f2.connect(mix); mix.connect(gate); gate.connect(out);
  gate.gain.setValueAtTime(0, t);
  const words = String(text).split(/\s+/).filter(Boolean), syl = words.map(w => Math.max(1, Math.round(w.replace(/[^a-z]/gi, '').length / 2.8)));
  const tot = syl.reduce((a, b) => a + b, 0) + words.length * .5, unit = dur / Math.max(1, tot);
  let tt = t + .08;
  words.forEach((w, wi) => {
    for (let k = 0; k < syl[wi]; k++) {
      const sd = unit * auRr(.7, 1.2), v = AU_VOW[Math.floor(auR() * AU_VOW.length)], pf = f0 * auRr(.88, 1.18) * (k === 0 ? 1.08 : 1);
      src.frequency.setValueAtTime(pf, tt); src.frequency.linearRampToValueAtTime(pf * auRr(.85, 1.05), tt + sd);
      f1.frequency.setValueAtTime(v[0] * 1.2, tt); f2.frequency.setValueAtTime(v[1] * 1.1, tt);
      gate.gain.setValueAtTime(0, tt); gate.gain.linearRampToValueAtTime(auRr(.5, .8), tt + sd * .2); gate.gain.linearRampToValueAtTime(.3, tt + sd * .75); gate.gain.linearRampToValueAtTime(0, tt + sd * .95);
      tt += sd;
    }
    tt += unit * .5;
    if (/[.!?,]$/.test(w)) tt += unit * .4;
  });
  const e2 = Math.max(end, tt + .05);
  auSrc(src, t, e2, [f1, f2, gate, mix]);
  // squelch close
  auT(out, e2, { w: 'sine', f: 1250, a: .004, h: .07, d: .1, v: .09 });
  auN(out, e2 + .1, { ft: 'highpass', f: 900, a: .004, d: .16, v: .35 });
  auDuck(.6, e2 - now + .2);
  auRq.busy = e2 + .35;
  setTimeout(() => { try { out.disconnect(); hp.disconnect(); sh.disconnect(); lp.disconnect(); } catch (e) { /* gone */ } }, (e2 - now + .5) * 1000);
  setTimeout(() => { const n = auRq.q.shift(); if (n) radio(n[0], n[1]); }, (e2 - now + .4) * 1000);
}

// ---------- ambience ----------
// layer: [source ('w' white, 'b' brown, 'c' crackle, '~' sine), filter, freq, Q, gain, lfo rate, lfo gain depth, lfo freq depth]
const AU_AMB = {
  sea: [['b', 'lowpass', 380, .6, .5, .09, .3, 0], ['w', 'bandpass', 2200, .4, .05, .09, .035, 0]],
  wind: [['w', 'bandpass', 500, .8, .22, .06, .1, 250], ['b', 'lowpass', 220, .7, .22, .04, .1, 0]],
  rain: [['w', 'highpass', 1800, .4, .1, 0, 0, 0], ['c', 'highpass', 2500, .5, .22, .2, .05, 0], ['b', 'lowpass', 500, .7, .15, 0, 0, 0]],
  storm: [['w', 'highpass', 1500, .4, .15, 0, 0, 0], ['c', 'highpass', 2200, .5, .3, .2, .06, 0], ['w', 'bandpass', 420, .8, .32, .08, .16, 300], ['b', 'lowpass', 130, .7, .35, .05, .15, 0]],
  snow: [['w', 'bandpass', 380, 1.2, .12, .05, .07, 120], ['b', 'lowpass', 300, .7, .1, .03, .04, 0]],
  sand: [['w', 'bandpass', 900, .6, .17, .07, .08, 400], ['c', 'bandpass', 4200, .8, .2, .07, .1, 0], ['b', 'lowpass', 260, .7, .16, 0, 0, 0]],
  lava: [['b', 'lowpass', 90, .9, .8, .07, .3, 0], ['b', 'lowpass', 320, .7, .14, .13, .08, 0]],
  airport: [['b', 'lowpass', 160, .7, .3, .03, .08, 0], ['~', 118, 0, 0, .012, .05, .006, 0], ['w', 'bandpass', 900, .7, .05, .02, .03, 200]],
  hangar: [['b', 'lowpass', 120, .7, .25, 0, 0, 0], ['~', 60, 0, 0, .02, .02, .008, 0], ['w', 'bandpass', 2500, 2, .015, .1, .01, 0]],
  city: [['~', 55, 0, 0, .05, .05, .025, 0], ['~', 82.6, 0, 0, .03, .07, .015, 0], ['~', 110.7, 0, 0, .012, .03, .01, 0], ['w', 'bandpass', 350, 1, .07, .04, .04, 150]],
};
const auAm = { cur: null, kind: 'none', k: 0, xt: 0 };
// ambSet(kind, k): background bed for the map/weather, crossfaded
const AU_AMBA = { desert: 'sand', mountain: 'wind', ocean: 'sea', island: 'sea', thunderstorm: 'storm', blizzard: 'snow' };
function ambSet(kind, k) {
  kind = AU_AMBA[kind] || kind; kind = AU_AMB[kind] ? kind : 'none'; k = k === undefined ? 1 : auCl(+k || 0, 0, 1.5);
  auWant.amb = [kind, k];
  if (!AU.ready) return;
  const t = auNow();
  if (kind === auAm.kind && auAm.cur) { auAm.k = k; auAm.cur.g.gain.setTargetAtTime(k * .35, t, .5); return; }
  if (auAm.cur) { const old = auAm.cur; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .6); setTimeout(() => auAmKill(old), 3500); }
  auAm.cur = null; auAm.kind = kind; auAm.k = k;
  if (kind === 'none') return;
  const c = AU.ctx, L = { g: c.createGain(), src: [], nodes: [] };
  L.g.gain.value = 0; L.g.connect(AU.b.amb); L.g.gain.setTargetAtTime(k * .35, t, .7);
  for (const s of AU_AMB[kind]) {
    const lg = c.createGain(); lg.gain.value = s[4]; lg.connect(L.g); L.nodes.push(lg);
    let src, f = null;
    if (s[0] === '~') { src = c.createOscillator(); src.frequency.value = s[1]; src.connect(lg); }
    else { src = c.createBufferSource(); src.buffer = s[0] === 'w' ? AU.wn : s[0] === 'b' ? AU.bn : AU.cr; src.loop = true; f = c.createBiquadFilter(); f.type = s[1]; f.frequency.value = s[2]; f.Q.value = s[3]; src.connect(f); f.connect(lg); L.nodes.push(f); }
    src.start(t, src.buffer ? auR() * 1.8 : 0); L.src.push(src); AU.n++;
    if (s[5]) { const lfo = c.createOscillator(), d1 = c.createGain(); lfo.frequency.value = s[5] * auRr(.8, 1.2); d1.gain.value = s[6]; lfo.connect(d1); d1.connect(lg.gain); L.nodes.push(d1);
      if (s[7] && f) { const d2 = c.createGain(); d2.gain.value = s[7]; lfo.connect(d2); d2.connect(f.frequency); L.nodes.push(d2); }
      lfo.start(t, 0); L.src.push(lfo); AU.n++; }
  }
  auAm.cur = L;
}
function auAmKill(L) { for (const s of L.src) { try { s.stop(); s.disconnect(); } catch (e) { /* gone */ } AU.n--; } for (const n of L.nodes) try { n.disconnect(); } catch (e) { /* gone */ } try { L.g.disconnect(); } catch (e) { /* gone */ } L.src = []; }
function auAmbTick(until) {
  if (!auAm.cur || auR() > .25) return;
  const k = auAm.k, t = until - .05, o = auAm.cur.g;
  if (auAm.kind === 'lava' && auR() < .35 * k) { const f = auRr(120, 320); auT(o, t, { f, f2: f * auRr(1.8, 3), gl: .08, a: .01, d: .12, v: .25 }); if (auR() < .3) auN(o, t, { b: AU.bn, ft: 'lowpass', f: 400, d: .25, v: .4 }); }
  else if (auAm.kind === 'city' && auR() < .02 * k) { const f = auRr(140, 260); auT(o, t, { w: 'triangle', f, f2: f * auRr(.7, 1.3), gl: 2, a: .8, d: 2.6, v: .03, lp: 900 }); }
  else if (auAm.kind === 'sea' && auR() < .015 * k) auN(o, t, { ft: 'bandpass', f: 900, f2: 300, q: .5, a: 1, d: 3, v: .18 });
  else if (auAm.kind === 'airport' && auR() < .006 * k) { auN(o, t, { b: AU.bn, ft: 'lowpass', f: 500, f2: 200, gl: 5, a: 2, d: 6, v: .25 }); auN(o, t, { ft: 'bandpass', f: 2600, f2: 1400, gl: 5, q: 2, a: 2, d: 6, v: .03 }); }
  else if (auAm.kind === 'hangar' && auR() < .01 * k) { auT(o, t, { w: 'triangle', f: auRr(300, 900), d: .3, v: .02 }); auN(o, t, { ft: 'bandpass', f: auRr(1500, 4000), q: 6, d: .08, v: .05 }); }
}

// ---------- music ----------
// procedural modern score in D minor: a small band (drum kit, electric bass, piano, clean guitar plucks, power chords)
// with a string pad and horns for the cinematic moments; victory / defeat stingers stay orchestral. One shared reverb.
// chords: [bass root, voicing]
const AU_CH = { Dm: [38, [62, 65, 69, 74]], Bb: [46, [62, 65, 70, 74]], F: [41, [60, 65, 69, 72]], C: [48, [60, 64, 67, 72]], Gm: [43, [62, 67, 70, 74]], A: [45, [61, 64, 69, 73]], Am: [45, [60, 64, 69, 72]], Dsus: [38, [62, 67, 69, 74]] };
// the SKYBREAK theme: [step in an 8-bar cycle (16 steps a bar), midi note, length in steps]
const AU_MOTIF = [[0, 69, 2], [2, 74, 2], [4, 76, 2], [6, 77, 6], [12, 76, 2], [14, 74, 2], [16, 77, 4], [20, 79, 2], [22, 77, 2], [24, 74, 8],
  [32, 72, 2], [34, 77, 2], [36, 79, 2], [38, 81, 6], [44, 79, 2], [46, 77, 2], [48, 76, 4], [52, 77, 2], [54, 76, 2], [56, 72, 8],
  [64, 74, 2], [66, 79, 2], [68, 81, 2], [70, 82, 6], [76, 81, 2], [78, 79, 2], [80, 77, 4], [84, 79, 2], [86, 77, 2], [88, 74, 8],
  [96, 76, 4], [100, 81, 4], [104, 79, 2], [106, 76, 2], [108, 73, 4], [112, 74, 14]];
const AU_MOT = {}; AU_MOTIF.forEach(n => { AU_MOT[n[0]] = n; });
const AU_PROG8 = ['Dm', 'Bb', 'F', 'C', 'Gm', 'Bb', 'A', 'Dm'];
const AU_SONG = {
  menu: { bpm: 84, prog: AU_PROG8 }, hangar: { bpm: 70, prog: ['Dm', 'Bb', 'F', 'C'] }, flight: { bpm: 104, prog: ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C'] },
  combat: { bpm: 126, prog: ['Dm', 'Dm', 'Bb', 'C', 'Gm', 'Bb', 'A', 'Dm'] }, intense: { bpm: 134, prog: ['Dm', 'Dm', 'Bb', 'C', 'Gm', 'Bb', 'A', 'Dm'] },
  race: { bpm: 138, prog: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'] },
};
const auMu = { cur: null, state: 'off', k: 0 };
// per-song level trim (the orchestra is quieter in calm pieces)
const AU_MGAIN = { menu: 2, hangar: 2.1, flight: 1.5, combat: 1.1, intense: 1.15, race: 1.2 };
// string section: two detuned bowed saws per note with a shared vibrato, slow bow attack, dark lowpass
function auStr(L, t, ns, dur, v, cut, att) {
  const c = AU.ctx, f = c.createBiquadFilter(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), a = att || .4;
  f.type = 'lowpass'; f.Q.value = .4; f.frequency.setValueAtTime(cut * .55, t); f.frequency.linearRampToValueAtTime(cut, t + Math.min(1.2, dur * .5)); f.frequency.linearRampToValueAtTime(cut * .7, t + dur);
  g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(v, t + Math.min(a, dur * .5)); g.gain.setValueAtTime(v, t + dur * .85); g.gain.linearRampToValueAtTime(1e-4, t + dur + .6);
  vib.frequency.value = auRr(4.8, 5.6); vg.gain.value = 8; vib.connect(vg);
  f.connect(g); g.connect(L);
  ns.forEach((m, i) => { for (const dt of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = auMf(m); o.detune.value = dt + auRr(-3, 3); vg.connect(o.detune); o.connect(f); auSrc(o, t, t + dur + .65, null); } });
  auSrc(vib, t, t + dur + .65, [vg, f, g]);
}
// horn / brass section: a bright 'blat' as the filter opens, a lip scoop into the pitch, slight octave body
function auBrass(L, t, m, d, v, br) {
  const c = AU.ctx, f = c.createBiquadFilter(), g = c.createGain(), hi = 700 + (br || .5) * 2000, fr = auMf(m);
  f.type = 'lowpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(hi, t + .07); f.frequency.linearRampToValueAtTime(hi * .65, t + Math.max(.12, d * .6));
  g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v * .82, t + Math.max(.08, d - .04)); g.gain.exponentialRampToValueAtTime(1e-4, t + d + .28);
  f.connect(g); g.connect(L);
  [[0, 'sawtooth', 1], [5, 'sawtooth', 1], [0, 'square', .5]].forEach(([dt, w, mul], i) => {
    const o = c.createOscillator(); o.type = w; o.detune.value = dt; o.frequency.setValueAtTime(fr * mul * .97, t); o.frequency.linearRampToValueAtTime(fr * mul, t + .06);
    o.connect(f); auSrc(o, t, t + d + .3, i === 2 ? [f, g] : null);
  });
}
function auBrassStab(L, t, ns, v) { ns.forEach(m => auBrass(L, t, m, .16, v, .8)); }
// spiccato low strings: short bowed notes for ostinatos
function auSpic(L, t, m, v, cut) { auT(L, t, { w: 'sawtooth', f: auMf(m), a: .006, d: .16, v, lp: cut }); auT(L, t, { w: 'sawtooth', f: auMf(m), det: 9, a: .006, d: .14, v: v * .7, lp: cut * .8 }); }
// harp: plucked, a quick bright decay with a soft echo
function auHarp(L, t, m, v) { auT(L, t, { w: 'triangle', f: auMf(m), a: .002, d: 1.1, v }); auT(L, t, { f: auMf(m) * 2, a: .002, d: .4, v: v * .3 }); if (AU.b.dlyIn) auT(AU.b.dlyIn, t, { w: 'triangle', f: auMf(m), d: .6, v: v * .4 }); }
const auTimp = (L, t, m, v) => { auT(L, t, { f: auMf(m) * 1.05, f2: auMf(m), gl: .12, a: .004, d: 1.5, v }); auT(L, t, { f: auMf(m) * 1.5, a: .004, d: .5, v: v * .2 }); auN(L, t, { b: AU.bn, ft: 'lowpass', f: 320, d: .35, v: v * .6 }); };
const auSnareM = (L, t, v) => { auN(L, t, { ft: 'bandpass', f: 2800, q: .7, d: .15, v }); auN(L, t, { ft: 'highpass', f: 5500, d: .11, v: v * .5 }); auT(L, t, { w: 'triangle', f: 190, f2: 160, d: .06, v: v * .5 }); };
function auRoll(L, t, dur, v0, v1) { const n = Math.max(2, Math.round(dur * 26)); for (let i = 0; i < n; i++) { const k = i / (n - 1); auN(L, t + i * dur / n, { ft: 'bandpass', f: 2900, q: .8, d: .07, v: lp(v0, v1, k) * auRr(.8, 1) }); } }
const auBD = (L, t, v) => { auT(L, t, { f: 64, f2: 40, gl: .3, a: .004, d: 1, v }); auN(L, t, { b: AU.bn, ft: 'lowpass', f: 160, d: .45, v: v * .7 }); };
const auTom = (L, t, v, f) => { auT(L, t, { f: f || 120, f2: (f || 120) * .62, gl: .25, a: .003, d: .45, v }); auN(L, t, { ft: 'lowpass', f: 700, d: .07, v: v * .4 }); };
const auCrash = (L, t, v) => auN(L, t, { ft: 'highpass', f: 4200, f2: 2600, a: .003, d: 2.4, v });
const auSwell = (L, t, d, v) => auN(L, t, { ft: 'highpass', f: 2500, f2: 6500, a: d * .95, d: d + .05, v });
// modern band: drum kit, electric bass, piano, clean guitar plucks, crunchy power chords
const auKick = (L, t, v) => { v *= .7; auT(L, t, { f: 130, f2: 48, gl: .07, a: .002, d: .28, v }); auN(L, t, { ft: 'bandpass', f: 3200, q: .8, d: .014, v: v * .35 }); };
const auSnr = (L, t, v) => { auT(L, t, { w: 'triangle', f: 210, f2: 165, gl: .05, a: .001, d: .12, v: v * .55 }); auN(L, t, { ft: 'bandpass', f: 1800, q: .55, a: .001, d: .2, v }); auN(L, t, { ft: 'highpass', f: 5500, d: .12, v: v * .4 }); };
const auHat = (L, t, v, open) => auN(L, t, { ft: 'highpass', f: 7000, a: .001, d: open ? .24 : .05, v: v * 3.5 });
function auPiano(L, t, m, v, d) { const f = auMf(m), dd = d || 1.8; auT(L, t, { w: 'triangle', f, a: .003, d: dd, v }); auT(L, t, { f: f * 2, a: .002, d: dd * .45, v: v * .35 }); auT(L, t, { f: f * 3.01, a: .002, d: .22, v: v * .12 }); }
function auPluck(L, t, m, v) { const f = auMf(m); auT(L, t, { w: 'sawtooth', f, f2: f * .998, a: .002, d: .45, v, lp: 1700 }); auT(L, t, { w: 'triangle', f: f * 2, a: .002, d: .18, v: v * .4 }); if (AU.b.dlyIn) auT(AU.b.dlyIn, t, { w: 'triangle', f, d: .3, v: v * .5 }); }
function auBass(L, t, m, d, v) { const f = auMf(m); v *= .75; auT(L, t, { w: 'triangle', f, a: .004, h: d * .55, d, v }); auT(L, t, { w: 'sawtooth', f, a: .004, h: d * .35, d: d * .8, v: v * .3, lp: 520 }); }
function auPow(L, t, m, d, v) { for (const [k, dt] of [[0, -6], [7, 5], [12, 0]]) auT(L, t, { w: 'sawtooth', f: auMf(m + k), det: dt, a: .004, h: d * .7, d, v, lp: 1300 }); }
// one 16th step of a song
function auStep(M, s, t) {
  const st = s % 16, bar = Math.floor(s / 16), sg = AU_SONG[M.st], pl = sg.prog.length, ch = AU_CH[sg.prog[bar % pl]], nx = AU_CH[sg.prog[(bar + 1) % pl]];
  const cyc = Math.floor(bar / pl), lastBar = bar % pl === pl - 1, L = M.g, sd = M.sd, k = M.st === 'intense' ? Math.max(.85, auMu.k) : auMu.k;
  const ms = s % 128, mot = AU_MOT[ms], arp = [0, 1, 2, 3, 2, 1, 2, 3];
  if (M.st === 'menu') {
    // calm and wide: piano chords and arpeggios over a string pad, a soft pulse joins on the second pass
    if (st === 0) { auStr(L, t, ch[1], sd * 16, .011, 1300, 1); ch[1].slice(0, 3).forEach((m, i) => auPiano(L, t + i * .012, m - 12, .035, 3)); auPiano(L, t, ch[0], .04, 3); }
    if (st % 2 === 0 && st) auPiano(L, t, ch[1][arp[(st / 2 + bar) % 8]] + (st > 8 ? 12 : 0), .022, 1.2);
    if (cyc > 0) { if (st === 0 || st === 8) auKick(L, t, .14); if (st % 4 === 2) auHat(L, t, .012); if (st === 8 && bar % 2) auSnr(L, t, .03); }
    if (cyc % 2 === 1 && mot && ms < 64) auPiano(L, t, mot[1], .04, mot[2] * sd * 1.4);
    if (st === 0) auBass(L, t, ch[0], sd * 14, .08);
  } else if (M.st === 'hangar') {
    if (st === 0) { auStr(L, t, ch[1], sd * 16, .01, 900, 1.2); auPiano(L, t, ch[0], .04, 3); }
    if (st === 0 || st === 6 || st === 10) auPiano(L, t, ch[1][(st + bar) % 4] + 12, .028, 1.6);
    if (cyc % 2 === 1 && st === 14 && bar % 2) auPluck(L, t, ch[1][3] + 12, .02);
  } else if (M.st === 'flight') {
    // an easy, driving pop-rock groove: kick + snare backbeat, eighth hats, bass eighths, guitar plucks, piano and the theme
    if (st === 0 || st === 6 || st === 10) auKick(L, t, .3);
    if (st === 4 || st === 12) auSnr(L, t, .09);
    if (st % 2 === 0) auHat(L, t, st % 4 === 2 ? .022 : .014, st === 14 && lastBar);
    if (st % 2 === 0) auBass(L, t, ch[0] + (st === 14 ? 7 : 0), sd * 1.8, .1);
    if (st === 0) { auStr(L, t, ch[1], sd * 16, .008, 1500, .5); if (bar % pl === 0) auCrash(L, t, .05); }
    if (st % 4 === 2) auPluck(L, t, ch[1][arp[(st >> 2) + bar % 4]] + 12, .03);
    if (st === 0 || st === 10) ch[1].slice(1, 4).forEach(m => auPiano(L, t, m, .018, .6));
    if (cyc % 2 === 1 && mot && ms < 64) auPluck(L, t, mot[1], .05);
    if (cyc % 2 === 0 && cyc > 0 && mot && ms >= 64) auStr(L, t, [mot[1]], mot[2] * sd, .02, 2600, .1);
    if (lastBar && st >= 12) auSnr(L, t, .04 + (st - 12) * .015);
  } else if (M.st === 'combat' || M.st === 'intense') {
    // tense and cinematic: pulsing eighth-note bass, power chords, a tight kit, brass stabs, the theme on horns when it heats up
    const fill = lastBar && st >= 12 && k > .5;
    if ((st === 0 || st === 3 || st === 8 || st === 11) && !fill) auKick(L, t, .34);
    if (st === 4 || st === 12) auSnr(L, t, .1 + k * .03);
    if (fill) auTom(L, t, .22, 150 - (st - 12) * 18);
    auHat(L, t, (st % 2 ? .008 : .016) * (k > .5 || st % 2 === 0 ? 1 : 0));
    if (st % 2 === 0) auBass(L, t, ch[0] + (st % 8 === 6 ? 12 : 0), sd * 1.7, .11);
    if (st === 0 || st === 6 || st === 10) auPow(L, t, ch[0] + 12, sd * (st === 10 ? 6 : 5), .014 + k * .01);
    if (st === 0 && bar % pl === 0) auCrash(L, t, .07);
    if (st === 0 && k > .4) auStr(L, t, ch[1].map(m => m + 12), sd * 16, .006 + k * .005, 2600, .3);
    if (st === 14) auBrassStab(L, t, nx[1].slice(0, 3).map(m => m - 12), .018 + k * .012);
    if (k > .55 && mot) auBrass(L, t, mot[1] - 12, mot[2] * sd, .045, .7);
  } else if (M.st === 'race') {
    // fast rock: straight eighths on bass and guitar, open hats, crash on the downbeat
    if (st % 4 === 0 || st === 10) auKick(L, t, .32);
    if (st === 4 || st === 12) auSnr(L, t, .1);
    if (st % 2 === 0) auHat(L, t, .018, st % 8 === 6);
    if (st % 2 === 0) auBass(L, t, ch[0] + (st % 4 === 2 ? 12 : 0), sd * 1.6, .1);
    if (st % 2 === 0) auPow(L, t, ch[0] + 12, sd * 1.6, .012);
    if (st === 0) { if (bar % pl === 0) auCrash(L, t, .07); auStr(L, t, ch[1].map(m => m + 12), sd * 16, .007, 3000, .25); }
    if (cyc % 2 === 1 && mot && ms < 64) auPluck(L, t, mot[1] + 12, .045);
  }
}
function auSetDelay(bpm) { if (AU.b.dly) AU.b.dly.delayTime.setTargetAtTime(Math.min(1.4, 60 / bpm * .75), auNow(), .05); }
// music(state): crossfade to a state; 'victory'/'defeat' play a stinger then stay silent; 'off' fades out
function music(state) {
  state = state || 'off';
  if (!AU.ready) { auWant.music = state === 'off' ? '' : state; return; }
  if (state === auMu.state && auMu.cur) return;
  const t = auNow(), old = auMu.cur;
  if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, state === 'victory' || state === 'defeat' ? .15 : .5); old.dead = true; setTimeout(() => { try { old.g.disconnect(); } catch (e) { /* gone */ } }, 4000); }
  auMu.state = state; auMu.cur = null;
  if (state === 'victory' || state === 'defeat') { auSting(state === 'victory'); return; }
  const sg = AU_SONG[state]; if (!sg) { auMu.state = 'off'; return; }
  const g = AU.ctx.createGain(); g.gain.value = 1e-4; g.connect(AU.b.duck); g.gain.setTargetAtTime(AU_MGAIN[state] || 1, t, old ? .6 : .15);
  const sd = 60 / sg.bpm / 4;
  // start on the same musical step as the old one when crossfading between combat-like states, so the groove continues
  auMu.cur = { st: state, g, sd, step: old && /combat|intense/.test(old.st) && /combat|intense/.test(state) ? old.step : 0, next: t + .08 };
  auSetDelay(sg.bpm);
}
function musicIntensity(k) { auMu.k = auCl(+k || 0, 0, 1); }
function auSting(win) {
  const c = AU.ctx, t = auNow() + .1, L = c.createGain(); L.gain.value = 1; L.connect(AU.b.duck);
  const q = .3;
  if (win) {
    // brass fanfare over a D major chord, timpani and a cymbal
    auTimp(L, t, 38, .5); auCrash(L, t, .08); auBD(L, t, .35); auRoll(L, t + .1, 1.1, .02, .1);
    [[69, 0, 1], [74, 1, 1], [76, 2, 1], [78, 3, 3], [76, 6, 1], [78, 7, 1], [81, 8, 6]].forEach(([m, s, l]) => auBrass(L, t + s * q / 2, m - 12, l * q / 2, .07, .8));
    auStr(L, t, [62, 66, 69, 74], 2.4, .02, 2200, .3); auStr(L, t + 2.4, [62, 66, 69, 74, 78], 2.4, .02, 2600, .4); auStr(L, t, [38, 50], 4.6, .03, 500, .3);
    auTimp(L, t + 1.2, 45, .35); auTimp(L, t + 2.4, 38, .5); auCrash(L, t + 2.4, .08); auBrassStab(L, t + 2.4, [50, 54, 57], .05);
    [74, 78, 81, 86].forEach((m, i) => auHarp(L, t + 2.4 + i * .08, m, .035));
  } else {
    // a lament: low strings in minor and a lone horn falling
    [['Dm', 0], ['Bb', 1.3], ['Gm', 2.6], ['A', 3.9]].forEach(([n, d]) => { const ch = AU_CH[n]; auStr(L, t + d, ch[1].map(m => m - 12), 1.4, .018, 900, .4); auStr(L, t + d, [ch[0]], 1.4, .028, 400, .3); });
    [[69, 0, 1.2], [67, 1.3, 1.2], [65, 2.6, 1.2], [64, 3.9, 2.3]].forEach(([m, d, l]) => auBrass(L, t + d, m - 12, l, .045, .2));
    auTimp(L, t, 38, .35); auTimp(L, t + 3.9, 33, .4);
  }
  setTimeout(() => { try { L.disconnect(); } catch (e) { /* gone */ } }, 9000);
}
function auMusicSched(until) {
  const M = auMu.cur; if (!M) return;
  const now = auNow();
  if (M.next < now - .3) M.next = now + .02;
  let guard = 0;
  while (M.next < until && guard++ < 64) { try { auStep(M, M.step, Math.max(M.next, now)); } catch (e) { console.error(e); } M.step++; M.next += M.sd; }
}

// ---------- the ticker ----------
function auTick() {
  if (!AU.ready || AU.ctx.state !== 'running') return;
  const until = auNow() + .2;
  auMusicSched(until); auAlarmSched(until); auAmbTick(until); auSayTick();
  if (auE && auE.offT && auNow() - auE.offT > 1.5) auEngKill();
  if (auJ.on && !(typeof PLAY !== 'undefined' && PLAY)) auJetsMute(auNow());
}
// test hook: schedule music/alarms up to time T on an offline context
function auSchedUntil(T) { const step = .1; for (let x = AU.ctx.currentTime; x < T; x += step) { auMusicSched(x + step); auAlarmSched(x + step); } }
if (typeof window !== 'undefined') window.SB_AU = { AU, auInit, auResume, auVolumes, SFX, engineSet, alarm, alarmStop, announce, radio, RADIO_LINES, ambSet, music, musicIntensity, auSchedUntil, callout, callAlt, auE: () => auE, names: () => Object.keys(AU_FX), mu: auMu, al: auAl };
