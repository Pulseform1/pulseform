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
// positional-ish: quieter with distance from the listener
function sfx(name, o = {}) {
  if (!AU.on || !AU.ctx || AU.ctx.state !== 'running') return;
  const c = AU.ctx, t = c.currentTime;
  let v = o.v === undefined ? 1 : o.v;
  if (o.pos && G.camera) { const d = G.camera.position.distanceTo(o.pos); v *= clamp(1.4 - d / 45, 0, 1); if (v < .03) return; }
  const minGap = { step: .06, impact: .05, bonk: .08, squeak: .05, coin: .03, honk: .25, glass: .1, siren: .8, punch: .1 }[name] || 0;
  if (minGap) { if (t - (AU.last[name] || 0) < minGap) return; AU.last[name] = t; }
  const p = o.p || 1;
  switch (name) {
    case 'step': noiseHit(.06, .12 * v, 'bandpass', (o.surf === 'wood' ? 900 : o.surf === 'sand' ? 500 : o.surf === 'grass' ? 1400 : 2200) * rand(.85, 1.15), 300, null, t, 1.2); break;
    case 'alarm': tone('square', 1250 * p, 980 * p, .3, .1 * v, null, t, .01); tone('sawtooth', 625 * p, 490 * p, .3, .05 * v, null, t, .01); break;
    case 'chop': tone('sine', 85 * p, 45 * p, .07, .32 * v, null, t); noiseHit(.06, .16 * v, 'lowpass', 420 * p, 140, null, t); break;
    case 'jump': tone('sine', 300 * p, 700 * p, .16, .25 * v, null, t); break;
    case 'land': tone('sine', 160, 60, .14, .35 * v, null, t); noiseHit(.08, .12 * v, 'lowpass', 800, 200, null, t); break;
    case 'bonk': tone('sine', 900 * p, 140 * p, .35, .4 * v, null, t); tone('triangle', 1400 * p, 1300 * p, .08, .2 * v, null, t); break;
    case 'boing': { const ob = tone('sine', 220 * p, 520 * p, .45, .35 * v, null, t); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 18; lg.gain.value = 40; l.connect(lg); lg.connect(ob.frequency); l.start(t); l.stop(t + .5); break; }
    case 'impact': tone('sine', 140 * p, 45, .22, .5 * v, null, t); noiseHit(.12, .3 * v, 'lowpass', 1500, 200, null, t); break;
    case 'crash': tone('square', 120, 40, .3, .2 * v, null, t); noiseHit(.35, .45 * v, 'lowpass', 3000, 300, null, t); break;
    case 'glass': noiseHit(.25, .3 * v, 'highpass', 4000, 6000, null, t); for (let i = 0; i < 5; i++) tone('sine', rand(2200, 4200), rand(2000, 4000), .25, .1 * v, null, t + i * .03); break;
    case 'door': noiseHit(.05, .25 * v, 'bandpass', 2500, 1500, null, t, 3); tone('sine', 120, 70, .18, .3 * v, null, t + .05); break;
    case 'pickup': tone('triangle', 440, 880, .1, .25 * v, null, t); break;
    case 'drop': tone('triangle', 600, 250, .12, .25 * v, null, t); break;
    case 'load': tone('triangle', 330, 660, .08, .25 * v, null, t); tone('triangle', 495, 990, .1, .2 * v, null, t + .07); break;
    case 'coin': tone('square', 988, 988, .06, .12 * v, null, t); tone('square', 1319, 1319, .18, .12 * v, null, t + .06); break;
    case 'deliver': [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, .22, .22 * v, null, t + i * .08)); tone('sine', 262, 262, .5, .2 * v, null, t); break;
    case 'level': [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone('square', f, f, .16, .1 * v, null, t + i * .1)); break;
    case 'ach': [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .3, .18 * v, null, t + i * .09)); break;
    case 'siren': { const o2 = tone('sawtooth', 640, 640, .9, .07 * v, null, t, .05); o2.frequency.setValueAtTime(640, t); o2.frequency.linearRampToValueAtTime(1020, t + .45); o2.frequency.linearRampToValueAtTime(640, t + .9); break; }
    case 'shot': noiseHit(o.big ? .22 : .1, (o.big ? .55 : .4) * v, 'lowpass', 5200 * p, 500, null, t, .7); tone('square', 190 * p, 50, o.big ? .16 : .08, (o.big ? .3 : .2) * v, null, t); noiseHit(.04, .25 * v, 'highpass', 3000, 3000, null, t); break;
    case 'boom': noiseHit(1.1, .9 * v, 'lowpass', 1800, 90, null, t, .6); tone('sine', 90, 28, .9, .8 * v, null, t); tone('square', 60, 30, .4, .25 * v, null, t); break;
    case 'whoosh': noiseHit(.5, .3 * v, 'bandpass', 600, 2400, null, t, 1.5); break;
    case 'punch': noiseHit(.07, .45 * v, 'lowpass', 1200, 300, null, t); tone('sine', 160, 60, .12, .5 * v, null, t); break;
    case 'honk': tone('square', 370 * p, 360 * p, .32, .12 * v, null, t, .02); tone('square', 466 * p, 455 * p, .32, .1 * v, null, t, .02); break;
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
// engine: one persistent voice that follows the driven vehicle
function engineSet(def, rpm, load) {
  if (!AU.on) return;
  const c = AU.ctx;
  if (!def || !def.eng[0]) { if (AU.eng) { AU.eng.g.gain.setTargetAtTime(0, c.currentTime, .08); } return; }
  if (!AU.eng || AU.eng.id !== def.id) {
    if (AU.eng) { const old = AU.eng; old.g.gain.setTargetAtTime(0, c.currentTime, .05); setTimeout(() => { try { old.o1.stop(); old.o2.stop(); } catch (e) {} }, 400); }
    const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o1.type = def.eng[1]; o2.type = 'triangle'; f.type = 'lowpass'; f.Q.value = 4; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(AU.fx); o1.start(); o2.start();
    AU.eng = { id: def.id, o1, o2, f, g };
  }
  const e = AU.eng, t = c.currentTime, base = def.eng[0];
  e.o1.frequency.setTargetAtTime(base * (1 + rpm * 2.2), t, .05);
  e.o2.frequency.setTargetAtTime(base * .5 * (1 + rpm * 2.2) * 1.01, t, .05);
  e.f.frequency.setTargetAtTime(300 + rpm * 1400 + load * 600, t, .05);
  e.g.gain.setTargetAtTime(.05 + load * .06 + rpm * .03, t, .06);
}
function engineStop() { if (AU.eng && AU.ctx) { AU.eng.g.gain.setTargetAtTime(0, AU.ctx.currentTime, .08); } }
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
