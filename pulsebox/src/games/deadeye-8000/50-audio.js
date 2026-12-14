/* ---------- sound: everything synthesized with WebAudio (no files to download) ---------- */
const AU = { ctx: null, master: null, sfx: null, mus: null, noise: null, verb: null, musKind: null, musT: 0, step: 0, timer: null };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { AU.ctx = new AC(); } catch (e) { return; }
  const c = AU.ctx; AU.master = c.createGain(); AU.master.connect(c.destination);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(AU.master);
  AU.sfx = c.createGain(); AU.sfx.connect(comp); AU.mus = c.createGain(); AU.mus.connect(comp);
  // a short synthetic reverb for space
  const len = c.sampleRate * 1.6, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  AU.verb = c.createConvolver(); AU.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .22; AU.verb.connect(vg); vg.connect(comp);
  const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; AU.noise = nb;
  audioVol();
  if (AU.musKind) { const k = AU.musKind; AU.musKind = null; music(k); }
}
function audioVol() { if (!AU.ctx) return; AU.sfx.gain.value = S.set.vol; AU.mus.gain.value = S.set.music * .55; }
// building blocks
function tone(type, f0, f1, dur, vol, at = 0, dest, verb) {
  const c = AU.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g); g.connect(dest || AU.sfx); if (verb) g.connect(AU.verb); o.start(t); o.stop(t + dur + .02);
}
function noiseHit(dur, vol, fType, f0, f1, at = 0, q = 1, dest, verb) {
  const c = AU.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; s.loop = true; f.type = fType; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AU.sfx); if (verb) g.connect(AU.verb); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
const SFX_LIB = {
  fire: o => { const b = o && o.b, sp = b && b.sp; const pitch = sp === 'blast' ? .7 : sp === 'rapid' ? 1.3 : sp === 'chain' ? 1.15 : 1;
    /* a real rifle report: a sharp supersonic crack, the muzzle boom and a rolling echo; the suppressed rifle is a muffled thump */
    const F = b && b.frame, big = F === 'rail' ? 1.35 : F === 'pulse' || F === 'nova' ? .85 : 1;
    if (F === 'arc') { noiseHit(.12, .55, 'lowpass', 1400, 300, 0, 1); tone('sine', 140, 50, .16, .4); noiseHit(.05, .25, 'highpass', 3000, 2000, 0, 1); }
    else { noiseHit(.045, .95, 'highpass', 3200 * pitch, 1400, 0, .7); noiseHit(.55 * big, .85, 'lowpass', 2400 * pitch, 110, 0, .8, null, true); tone('sine', 120 / big, 34, .4 * big, .7);
      noiseHit(1.2 * big, .22, 'lowpass', 700, 90, .12, .6, null, true); }
    if (sp === 'chain') tone('square', 2400, 600, .2, .08, .02); },
  bolt: () => { noiseHit(.05, .3, 'bandpass', 2600, 2200, 0, 5); tone('square', 900, 650, .04, .07); noiseHit(.06, .32, 'bandpass', 1900, 1500, .2, 5); tone('square', 700, 520, .04, .07, .2); noiseHit(.05, .28, 'bandpass', 3000, 2600, .38, 6); },
  shell: () => { tone('triangle', 4200, 3600, .05, .05); tone('triangle', 3800, 3300, .04, .04, .09); },
  zoomIn: () => { tone('sine', 300, 600, .14, .08); noiseHit(.12, .06, 'bandpass', 2400, 4800, 0, 3); },
  zoomOut: () => tone('sine', 600, 280, .12, .07),
  empty: () => { tone('square', 180, 160, .05, .12); tone('square', 140, 120, .05, .1, .07); },
  ping: () => { tone('triangle', 2600, 2200, .3, .16, 0, null, true); tone('sine', 5200, 4800, .2, .05); },
  clank: () => { tone('square', 320, 260, .25, .2, 0, null, true); noiseHit(.2, .3, 'bandpass', 1800, 900, 0, 4); },
  collect: () => [0, .07, .14, .21].forEach((t, i) => tone('triangle', [880, 1108, 1318, 1760][i], [880, 1108, 1318, 1760][i], .22, .15, t, null, true)),
  bossHit: () => { tone('sawtooth', 220, 40, .6, .4); noiseHit(.8, .6, 'lowpass', 2400, 120, 0, 1, null, true); tone('square', 880, 220, .4, .12, .05); },
  wrong: () => { tone('square', 300, 300, .1, .14); tone('square', 220, 220, .18, .14, .11); },
  shield: () => { tone('sine', 1800, 600, .3, .18, 0, null, true); noiseHit(.25, .2, 'highpass', 3000, 6000, 0, 1); },
  pop: () => { noiseHit(.09, .6, 'highpass', 900, 3000, 0, 1); tone('sine', 700, 180, .08, .3); },
  holo: () => { tone('sine', 1600, 3200, .25, .14, 0, null, true); tone('triangle', 800, 200, .3, .12); noiseHit(.2, .15, 'bandpass', 4000, 1500, 0, 6); },
  droneDie: () => { tone('sawtooth', 900, 120, .45, .2); noiseHit(.5, .5, 'lowpass', 3000, 200, 0, 1, null, true); },
  roar: () => { tone('sawtooth', 110, 60, .9, .16); tone('square', 85, 50, .8, .08, .05); noiseHit(.8, .25, 'lowpass', 600, 120, 0, 1); },
  throw: () => { noiseHit(.35, .3, 'bandpass', 900, 300, 0, 2); tone('sine', 300, 120, .3, .12); },
  zombieDie: () => { tone('square', 240, 70, .32, .1); tone('sawtooth', 170, 90, .45, .08, .02); noiseHit(.18, .35, 'lowpass', 1800, 300, 0, 1); tone('sine', 520, 160, .12, .18, .3); },
  robotDie: () => { noiseHit(.7, .7, 'lowpass', 2200, 90, 0, 1, null, true); tone('sine', 120, 35, .5, .6); tone('square', 600, 80, .3, .1); [0.08, .16, .25].forEach(t => tone('triangle', 1800 + Math.random() * 1200, 900, .12, .07, t)); },
  zap: () => { for (let i = 0; i < 5; i++) tone('square', 1200 + Math.random() * 2400, 300, .05, .08, i * .025); },
  switch: () => { tone('triangle', 660, 660, .1, .18); tone('triangle', 990, 990, .18, .18, .09, null, true); },
  genHit: () => { tone('sawtooth', 160, 60, .6, .35); noiseHit(.6, .5, 'lowpass', 1200, 100, 0, 1, null, true); tone('square', 440, 430, .3, .1, .1); },
  crash: () => { noiseHit(1, .9, 'lowpass', 1800, 60, 0, 1, null, true); tone('sine', 70, 28, .8, .8); },
  orb: () => { tone('sine', 300, 900, .5, .12, 0, null, true); tone('sine', 305, 910, .5, .1); },
  hurt: () => { tone('sawtooth', 200, 60, .4, .3); noiseHit(.3, .4, 'lowpass', 800, 100); },
  boom: () => { noiseHit(1.1, .9, 'lowpass', 1400, 50, 0, 1, null, true); tone('sine', 80, 25, .9, .8); },
  round: () => [0, .12].forEach((t, i) => tone('square', i ? 1320 : 880, i ? 1320 : 880, .14, .12, t)),
  fail: () => [0, .18, .36].forEach((t, i) => tone('sawtooth', [392, 330, 262][i], [392, 330, 220][i], .3, .14, t)),
  win: () => [0, .1, .2, .3, .45].forEach((t, i) => tone('triangle', [523, 659, 784, 1046, 1318][i], [523, 659, 784, 1046, 1318][i], .35, .16, t, null, true)),
  start: () => { tone('sine', 220, 440, .4, .12, 0, null, true); noiseHit(.4, .1, 'bandpass', 600, 3000, 0, 2); },
  click: () => tone('triangle', 1400, 1100, .05, .08),
  buy: () => { [0, .06, .12].forEach((t, i) => tone('triangle', [1046, 1318, 1568][i], [1046, 1318, 1568][i], .2, .12, t)); noiseHit(.15, .1, 'highpass', 5000, 8000, .12); },
  coin: () => tone('square', 1568, 2093, .09, .07),
  star: () => { tone('triangle', 1318, 2637, .35, .16, 0, null, true); tone('sine', 2637, 2637, .3, .06, .05); },
  unlock: () => [0, .08, .16, .24, .32].forEach((t, i) => tone('square', 523 * Math.pow(1.26, i), 523 * Math.pow(1.26, i), .14, .08, t, null, true)),
};
function SFX(name, o) { if (!AU.ctx || !S || S.set.vol <= 0) return; const f = SFX_LIB[name]; if (f) try { f(o); } catch (e) {} }
/* music: a small step sequencer. menu = slow synth pads; play = tense pulse; boss = driving bass and drums */
const MUSIC = {
  menu: { bpm: 84, root: 45, prog: [0, -4, 3, -2], bass: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], hat: 0, kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], pad: true, arp: [0, 7, 12, 7] },
  play: { bpm: 100, root: 40, prog: [0, 0, 3, -2], bass: [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1], hat: .5, kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], pad: true, arp: null },
  boss: { bpm: 132, root: 38, prog: [0, 1, 0, -2], bass: [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1], hat: 1, kick: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0], pad: false, arp: [0, 12, 3, 15] },
};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function music(kind) {
  if (AU.musKind === kind) return; AU.musKind = kind; if (!AU.ctx) return;
  if (AU.timer) clearInterval(AU.timer); AU.step = 0; AU.musT = AU.ctx.currentTime + .1;
  const m = MUSIC[kind]; if (!m) return;
  AU.timer = setInterval(() => {
    if (!AU.ctx || S.set.music <= 0) return; const c = AU.ctx, sp = 60 / m.bpm / 4;
    // fallen behind (music was muted, or the timer was slowed in a background tab): skip ahead instead of playing every missed note at once
    if (AU.musT < c.currentTime) AU.musT = c.currentTime + .05;
    while (AU.musT < c.currentTime + .25) {
      const st = AU.step % 16, bar = Math.floor(AU.step / 16) % 4, root = m.root + m.prog[bar], at = AU.musT - c.currentTime;
      if (m.bass[st]) tone(kind === 'boss' ? 'sawtooth' : 'triangle', mtof(root), mtof(root), sp * 1.8, kind === 'boss' ? .16 : .2, at, AU.mus);
      if (m.kick[st]) tone('sine', 120, 40, .25, .45, at, AU.mus);
      if (m.hat && st % 2 === 1 && Math.random() < m.hat + .3) noiseHit(.04, .08, 'highpass', 7000, 7000, at, 1, AU.mus);
      if (kind === 'boss' && (st === 4 || st === 12)) noiseHit(.15, .25, 'bandpass', 1800, 900, at, 1, AU.mus);
      if (m.pad && st === 0) [0, 3, 7, 10].forEach(iv => tone('sine', mtof(root + 24 + iv), mtof(root + 24 + iv), sp * 15, .035, at, AU.mus, true));
      if (m.arp && st % 2 === 0) tone('triangle', mtof(root + 36 + m.arp[(st / 2) % m.arp.length]), mtof(root + 36 + m.arp[(st / 2) % m.arp.length]), sp * 1.5, .03, at, AU.mus, true);
      AU.musT += sp; AU.step++;
    }
  }, 90);
}
