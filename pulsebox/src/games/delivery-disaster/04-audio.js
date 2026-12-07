// Sound: everything is synthesised with WebAudio at run time (no samples, no licences): sound effects, engines, wind and music.
const AU = { ctx: null, on: false, master: null, mus: null, fx: null, noise: null, eng: null, wind: null, musicOn: false, beat: 0, nextT: 0, track: 'menu', intensity: 0, last: {} };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ctx = AU.ctx = new C();
  AU.master = ctx.createGain(); AU.master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(AU.master);
  AU.mus = ctx.createGain(); AU.mus.connect(comp);
  AU.fx = ctx.createGain(); AU.fx.connect(comp);
  const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = buf; AU.on = true;
  // a generated outdoor reverb with a few slap-back echoes off the buildings, for shots, explosions and crashes
  const sr = ctx.sampleRate, ir = ctx.createBuffer(2, Math.floor(sr * 2.2), sr);
  for (let ch = 0; ch < 2; ch++) {
    const d2 = ir.getChannelData(ch);
    for (let i = 0; i < d2.length; i++) { const tt = i / sr; d2[i] = (Math.random() * 2 - 1) * Math.pow(1 - tt / 2.2, 4) * .5 * Math.min(1, tt / .01); }
    for (const [at, a] of [[.09 + ch * .02, .7], [.21 + ch * .03, .45], [.38, .25]]) { const i0 = Math.floor(at * sr); for (let i = 0; i < 600; i++) d2[i0 + i] += (Math.random() * 2 - 1) * a * (1 - i / 600); }
  }
  AU.verb = ctx.createConvolver(); AU.verb.buffer = ir; AU.verbIn = ctx.createGain(); AU.verbIn.gain.value = .5;
  AU.verbIn.connect(AU.verb); AU.verb.connect(AU.fx);
  AU.shape = shaperCurve(2.5); AU.shapeHard = shaperCurve(6);
  audioVolumes();
  if (AU.musicOn) AU.nextT = ctx.currentTime + .1;
}
function audioVolumes() {
  if (!AU.ctx) return;
  AU.master.gain.value = S.set.mv; AU.mus.gain.value = S.set.mu * .5; AU.fx.gain.value = S.set.sx;
}
function env(g, t, a, peak, d, end = .0001) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d); }
function tone(type, f0, f1, dur, vol, dest, t, attack = .005) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, attack, vol, dur); o.connect(g); g.connect(dest || AU.fx); o.start(t); o.stop(t + attack + dur + .05);
  return o;
}
function noiseHit(dur, vol, ftype, f0, f1, dest, t, q = 1) {
  const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; s.loop = true; f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  env(g, t, .004, vol, dur); s.connect(f); f.connect(g); g.connect(dest || AU.fx); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
function shaperCurve(k) { const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); } return cv; }
// a per-sound output: dry to the effects bus, some of it into the reverb, and muffled with distance like real sound
function outBus(wet, dist, life = 3) {
  const c = AU.ctx, g = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = clamp(20000 - dist * 260, 1400, 20000); lp.Q.value = .5;
  g.connect(lp); lp.connect(AU.fx);
  let snd = null; if (wet && AU.verbIn) { snd = c.createGain(); snd.gain.value = wet * clamp(.6 + dist / 60, .6, 1.6); lp.connect(snd); snd.connect(AU.verbIn); }
  setTimeout(() => { try { g.disconnect(); lp.disconnect(); if (snd) snd.disconnect(); } catch (e) {} }, life * 1000);
  return g;
}
// a held voice with a flat body (horns, sirens, alarms): oscillators through a drive and a brassy filter
function heldVoice(freqs, type, dur, vol, out, t, fc = 1600, q = .8, drive = true) {
  const c = AU.ctx, g = c.createGain(), f = c.createBiquadFilter(), hp = c.createBiquadFilter(), ws = c.createWaveShaper(), os = [];
  f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q; hp.type = 'highpass'; hp.frequency.value = 250;
  ws.curve = drive ? AU.shape : shaperCurve(1); ws.oversample = '2x';
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .05);
  for (const fr of freqs) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); o.f0 = fr; o.connect(ws); o.start(t); o.stop(t + dur + .1); os.push(o); }
  ws.connect(f); f.connect(hp); hp.connect(g); g.connect(out);
  return os;
}
// positional-ish: quieter with distance from the listener
function sfx(name, o = {}) {
  if (!AU.on || !AU.ctx || AU.ctx.state !== 'running') return;
  const c = AU.ctx, t = c.currentTime;
  let v = o.v === undefined ? 1 : o.v;
  let dist = 0;
  const loud = { shot: 1, boom: 1, siren: 1, alarm: 1 }[name], far = name === 'boom' ? 140 : loud ? 90 : 45;
  if (o.pos && G.camera) { dist = G.camera.position.distanceTo(o.pos); v *= clamp(1.4 - dist / far, 0, 1); if (v < .03) return; }
  const minGap = { step: .06, impact: .05, bonk: .08, squeak: .05, coin: .03, honk: .25, glass: .1, siren: .8, punch: .1 }[name] || 0;
  if (minGap) { if (t - (AU.last[name] || 0) < minGap) return; AU.last[name] = t; }
  const p = o.p || 1;
  switch (name) {
    case 'step': noiseHit(.06, .12 * v, 'bandpass', (o.surf === 'wood' ? 900 : o.surf === 'sand' ? 500 : o.surf === 'grass' ? 1400 : 2200) * rand(.85, 1.15), 300, null, t, 1.2); break;
    case 'alarm': { const ob = outBus(.15, dist, 1); const os = heldVoice([900 * p, 903 * p], 'sawtooth', .27, .09 * v, ob, t, 1900, .7); for (const o2 of os) o2.frequency.linearRampToValueAtTime(o2.f0 * 2.1, t + .27); break; }
    case 'chop': tone('sine', 85 * p, 45 * p, .07, .32 * v, null, t); noiseHit(.06, .16 * v, 'lowpass', 420 * p, 140, null, t); break;
    case 'jump': tone('sine', 300 * p, 700 * p, .16, .25 * v, null, t); break;
    case 'land': tone('sine', 160, 60, .14, .35 * v, null, t); noiseHit(.08, .12 * v, 'lowpass', 800, 200, null, t); break;
    case 'bonk': tone('sine', 900 * p, 140 * p, .35, .4 * v, null, t); tone('triangle', 1400 * p, 1300 * p, .08, .2 * v, null, t); break;
    case 'boing': { const ob = tone('sine', 220 * p, 520 * p, .45, .35 * v, null, t); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 18; lg.gain.value = 40; l.connect(lg); lg.connect(ob.frequency); l.start(t); l.stop(t + .5); break; }
    case 'impact': { const ob = outBus(.12, dist, 1.5); tone('sine', 120 * p, 42, .2, .55 * v, ob, t, .002); noiseHit(.14, .32 * v, 'lowpass', 1200, 180, ob, t, .7); noiseHit(.03, .12 * v, 'bandpass', 2400, 1800, ob, t, 2); break; }
    case 'crash': { const ob = outBus(.35, dist, 2.5);
      tone('sine', 105, 36, .32, .75 * v, ob, t, .002); noiseHit(.5, .5 * v, 'lowpass', 4200, 420, ob, t, .6);
      for (let i = 0; i < 7; i++) noiseHit(rand(.05, .22), rand(.14, .28) * v, 'bandpass', rand(800, 3600), rand(500, 2400), ob, t + rand(0, .22), 5);
      for (const fr of [517, 1183, 1871, 2707]) tone('triangle', fr * rand(.9, 1.1), fr * rand(.8, .92), rand(.4, .9), .035 * v, ob, t + .01);
      for (let i = 0; i < 7; i++) tone('sine', rand(2800, 5600), rand(2600, 5200), .1, .045 * v, ob, t + .04 + Math.random() * .45);
      break; }
    case 'glass': { const ob = outBus(.2, dist, 1.5); noiseHit(.05, .35 * v, 'highpass', 3000, 3000, ob, t); noiseHit(.3, .18 * v, 'highpass', 5000, 7000, ob, t + .02); for (let i = 0; i < 9; i++) tone('sine', rand(2400, 6000), rand(2200, 5800), rand(.06, .2), .07 * v, ob, t + Math.random() * .35); break; }
    case 'door': noiseHit(.05, .25 * v, 'bandpass', 2500, 1500, null, t, 3); tone('sine', 120, 70, .18, .3 * v, null, t + .05); break;
    case 'pickup': tone('triangle', 440, 880, .1, .25 * v, null, t); break;
    case 'drop': tone('triangle', 600, 250, .12, .25 * v, null, t); break;
    case 'load': tone('triangle', 330, 660, .08, .25 * v, null, t); tone('triangle', 495, 990, .1, .2 * v, null, t + .07); break;
    case 'coin': tone('square', 988, 988, .06, .12 * v, null, t); tone('square', 1319, 1319, .18, .12 * v, null, t + .06); break;
    case 'deliver': [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, .22, .22 * v, null, t + i * .08)); tone('sine', 262, 262, .5, .2 * v, null, t); break;
    case 'level': [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone('square', f, f, .16, .1 * v, null, t + i * .1)); break;
    case 'ach': [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .3, .18 * v, null, t + i * .09)); break;
    case 'siren': { const ob = outBus(.25, dist, 1.5); const os = heldVoice([620, 623], 'sawtooth', .92, .075 * v, ob, t, 1300, .6); for (const o2 of os) { o2.frequency.linearRampToValueAtTime(o2.f0 * 2.25, t + .46); o2.frequency.linearRampToValueAtTime(o2.f0, t + .92); } break; }
    case 'shot': { const ob = outBus(o.big ? .7 : .55, dist, 2.5), big = o.big;
      noiseHit(.012, .95 * v, 'highpass', 800, 800, ob, t, .5);
      noiseHit(big ? .1 : .055, .75 * v, 'lowpass', 7500 * p, 1200, ob, t, .7);
      tone('sine', 155 * p, 42, big ? .24 : .13, .75 * v, ob, t, .001);
      noiseHit(big ? .4 : .22, .38 * v, 'lowpass', 900 * p, 150, ob, t + .004, .8);
      if (dist > 35) noiseHit(.6, .2 * v, 'lowpass', 600, 120, ob, t + .03, .6);
      noiseHit(.02, .07 * v, 'bandpass', 3600, 3000, ob, t + .07, 6);
      break; }
    case 'boom': { const ob = outBus(.9, dist, 4);
      noiseHit(.035, 1 * v, 'lowpass', 9000, 2500, ob, t, .5);
      noiseHit(2, .95 * v, 'lowpass', 2600, 60, ob, t, .7);
      tone('sine', 72, 22, 1.5, 1 * v, ob, t, .002); tone('sine', 46, 18, 2, .7 * v, ob, t, .01);
      for (let i = 0; i < 16; i++) noiseHit(.03, rand(.08, .25) * v, 'bandpass', rand(1500, 5000), rand(800, 3000), ob, t + .15 + Math.random() * 1.4, 3);
      break; }
    case 'whoosh': noiseHit(.5, .3 * v, 'bandpass', 600, 2400, null, t, 1.5); break;
    case 'punch': { const ob = outBus(.08, dist, 1); noiseHit(.06, .5 * v, 'lowpass', 1400, 260, ob, t); tone('sine', 150, 55, .11, .55 * v, ob, t, .001); break; }
    case 'honk': { const ob = outBus(.18, dist, 1.5); heldVoice([405 * p, 508 * p], 'sawtooth', .42, .11 * v, ob, t, 1500, .7); break; }
    case 'splash': noiseHit(.6, .5 * v, 'lowpass', 2500, 250, null, t); tone('sine', 300, 80, .3, .2 * v, null, t); break;
    case 'squeak': { const o2 = tone('sine', 1100, 1500, .18, .25 * v, null, t); o2.frequency.setValueAtTime(1500, t + .09); o2.frequency.exponentialRampToValueAtTime(900, t + .18); break; }
    case 'whoosh': noiseHit(.45, .35 * v, 'bandpass', 300, 2500, null, t, 2); break;
    case 'event': [0, 4, 7, 12].forEach((s, i) => tone('sawtooth', 220 * Math.pow(2, s / 12), 220 * Math.pow(2, s / 12), .25, .08 * v, null, t + i * .06)); noiseHit(.4, .2 * v, 'highpass', 3000, 8000, null, t); break;
    case 'ui': tone('sine', 660, 880, .06, .15 * v, null, t); break;
    case 'error': tone('square', 150, 110, .2, .12 * v, null, t); break;
    case 'lost': tone('sawtooth', 500, 150, .4, .12 * v, null, t); break;
    case 'cheer': for (let i = 0; i < 6; i++) noiseHit(.3, .08 * v, 'bandpass', rand(800, 1800), rand(900, 2000), null, t + i * .04, 4); break;
    case 'pop': tone('sine', 500, 1200, .07, .25 * v, null, t); break;
    case 'cluck': tone('square', 700, 500, .08, .12 * v, null, t); tone('square', 800, 600, .06, .1 * v, null, t + .1); break;
  }
}
// engine: one persistent voice that follows the driven vehicle. Firing pulses (a sawtooth and its half-order), a little
// intake noise, an amplitude chug at the firing rate and a soft drive give it a real motor's growl instead of a buzz.
function engineSet(def, rpm, load) {
  if (!AU.on) return;
  const c = AU.ctx;
  if (!def || !def.eng[0]) { if (AU.eng) { AU.eng.g.gain.setTargetAtTime(0, c.currentTime, .08); } return; }
  if (!AU.eng || AU.eng.id !== def.id) {
    if (AU.eng) { const old = AU.eng; old.g.gain.setTargetAtTime(0, c.currentTime, .05); setTimeout(() => { try { for (const n of old.src) n.stop(); old.g.disconnect(); } catch (e) {} }, 400); }
    const o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(), ns = c.createBufferSource(), bp = c.createBiquadFilter();
    const mix = c.createGain(), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), ws = c.createWaveShaper(), f = c.createBiquadFilter(), g = c.createGain();
    const g1 = c.createGain(), g2 = c.createGain(), g3 = c.createGain(), gn = c.createGain();
    o1.type = def.eng[1] === 'triangle' ? 'triangle' : 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'square';
    g1.gain.value = .45; g2.gain.value = .55; g3.gain.value = def.eng[1] === 'square' ? .2 : .08; gn.gain.value = .5;
    ns.buffer = AU.noise; ns.loop = true; bp.type = 'bandpass'; bp.Q.value = 1.2;
    o1.connect(g1); o2.connect(g2); o3.connect(g3); ns.connect(bp); bp.connect(gn);
    for (const n of [g1, g2, g3, gn]) n.connect(mix);
    am.gain.value = .7; lg.gain.value = .3; lfo.connect(lg); lg.connect(am.gain);
    ws.curve = AU.shape; ws.oversample = '2x'; f.type = 'lowpass'; f.Q.value = 1.5; g.gain.value = 0;
    mix.connect(am); am.connect(ws); ws.connect(f); f.connect(g); g.connect(AU.fx);
    const src = [o1, o2, o3, ns, lfo]; for (const n of src) n.start();
    AU.eng = { id: def.id, o1, o2, o3, lfo, bp, f, g, src };
  }
  const e = AU.eng, t = c.currentTime, fr = def.eng[0] * (1 + rpm * 2.2);
  e.o1.frequency.setTargetAtTime(fr, t, .05);
  e.o2.frequency.setTargetAtTime(fr * .5 * 1.004, t, .05);
  e.o3.frequency.setTargetAtTime(fr * 2, t, .05);
  e.lfo.frequency.setTargetAtTime(fr * .5, t, .05);
  e.bp.frequency.setTargetAtTime(fr * 4 + 300, t, .05);
  e.f.frequency.setTargetAtTime(320 + rpm * 1700 + load * 900, t, .05);
  e.g.gain.setTargetAtTime(.055 + load * .065 + rpm * .035, t, .06);
}
function engineStop() { if (AU.eng && AU.ctx) { AU.eng.g.gain.setTargetAtTime(0, AU.ctx.currentTime, .08); } skidSet(0); }
// tyre squeal under hard braking or a slide: a narrow band of noise plus a wavering whine
function skidSet(v) {
  if (!AU.on || !AU.ctx) return;
  const c = AU.ctx;
  if (!AU.skid) {
    if (!v) return;
    const s2 = c.createBufferSource(), f = c.createBiquadFilter(), o = c.createOscillator(), og = c.createGain(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
    s2.buffer = AU.noise; s2.loop = true; f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 9;
    o.type = 'triangle'; o.frequency.value = 1180; og.gain.value = .25; l.frequency.value = 11; lg.gain.value = 70; l.connect(lg); lg.connect(o.frequency);
    s2.connect(f); f.connect(g); o.connect(og); og.connect(g); g.gain.value = 0; g.connect(AU.fx);
    s2.start(); o.start(); l.start(); AU.skid = { g };
  }
  AU.skid.g.gain.setTargetAtTime(clamp(v, 0, 1) * .22, c.currentTime, .05);
}
function windSet(v) {
  if (!AU.on) return;
  const c = AU.ctx;
  if (!AU.wind) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    s.buffer = AU.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .8; g.gain.value = 0;
    l.frequency.value = .25; lg.gain.value = 250; l.connect(lg); lg.connect(f.frequency); l.start();
    s.connect(f); f.connect(g); g.connect(AU.fx); s.start(); AU.wind = { g };
  }
  AU.wind.g.gain.setTargetAtTime(v * .35, c.currentTime, .5);
}
// music: a cheerful generated loop, scheduled a little ahead. Chords I-vi-IV-V with a seeded pentatonic tune.
const MUSIC = { bpm: 116, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], root: 60, pent: [0, 2, 4, 7, 9, 12, 14, 16] };
function musicStart(track) { AU.musicOn = true; AU.track = track || 'game'; if (AU.ctx) AU.nextT = Math.max(AU.nextT, AU.ctx.currentTime + .1); }
function musicStop() { AU.musicOn = false; }
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
function musicTick() {
  if (!AU.on || !AU.musicOn || !AU.ctx || AU.ctx.state !== 'running') return;
  const c = AU.ctx, step = 60 / MUSIC.bpm / 2;
  if (AU.nextT < c.currentTime) AU.nextT = c.currentTime + .05;
  while (AU.nextT < c.currentTime + .25) {
    const b = AU.beat, t = AU.nextT, bar = Math.floor(b / 8) % 4, s = b % 8, chord = MUSIC.prog[bar], menu = AU.track === 'menu';
    const root = MUSIC.root + (AU.intensity > .5 ? 2 : 0);
    if (s % 2 === 0) tone('triangle', midi(root - 24 + chord[0] + (s === 4 ? 7 : 0)), midi(root - 24 + chord[0] + (s === 4 ? 7 : 0)), step * 1.6, .22, AU.mus, t, .01);
    if (s === 0 || s === 3 || s === 6) for (const n of chord) tone('square', midi(root + n), midi(root + n), step * .9, .025, AU.mus, t, .01);
    if (!menu) {
      if (s === 0 || s === 4 || (AU.intensity > .5 && s === 6)) { tone('sine', 150, 45, .16, .5, AU.mus, t); }
      if (s === 2 || s === 6) noiseHit(.12, .12, 'highpass', 1800, 1200, AU.mus, t);
      noiseHit(.03, s % 2 ? .05 : .03, 'highpass', 7000, 7000, AU.mus, t);
    }
    const r = rng(1000 + bar * 7 + (Math.floor(b / 32) % 2) * 3 + s), play = menu ? r() < .38 : r() < .6;
    if (play) { const n = MUSIC.pent[Math.floor(r() * MUSIC.pent.length)] + 12; tone(menu ? 'sine' : 'triangle', midi(root + n), midi(root + n), step * (r() < .3 ? 1.8 : .8), menu ? .08 : .07, AU.mus, t, .01); }
    AU.beat++; AU.nextT += step;
  }
}
