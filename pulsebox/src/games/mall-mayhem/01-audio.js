// Sound: every effect and every note of music is synthesised with Web Audio, so there are no sound files to download.
const AU = {
  ctx: null, sfxGain: null, musGain: null, master: null, noiseBuf: null, vol: { sfx: .8, mus: .5 }, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.master = c.createGain(); this.master.gain.value = .9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.master.connect(comp); comp.connect(c.destination);
    this.sfxGain = c.createGain(); this.sfxGain.connect(this.master);
    this.musGain = c.createGain(); this.musGain.connect(this.master);
    this.setVol();
    const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
  },
  setVol() { if (!this.ctx) return; this.sfxGain.gain.value = this.vol.sfx * .7; this.musGain.gain.value = this.vol.mus * .32; },
  // one oscillator note with an envelope and an optional pitch slide
  tone(f, d, { type = 'square', v = .3, at = 0, slide = 0, out = null, a = .005, curve = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(out || this.sfxGain); o.start(t); o.stop(t + d + .05);
  },
  noise(d, { v = .3, at = 0, f = 2000, q = 1, type = 'bandpass', slide = 0, out = null } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (slide) fl.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(fl); fl.connect(g); g.connect(out || this.sfxGain); s.start(t, Math.random()); s.stop(t + d + .05);
  }
};
// the effect recipes; sfx(name, {pitch, v}) plays one, with a short cooldown so a pile-up doesn't get loud
const SFX = {
  step: o => AU.noise(.05, { v: .07 * o.v, f: 900 + Math.random() * 500, q: 2 }),
  jump: o => AU.tone(300 * o.p, .18, { type: 'square', v: .12, slide: 700 * o.p }),
  land: o => { AU.noise(.08, { v: .16, f: 400, q: 1 }); AU.tone(110, .08, { type: 'sine', v: .2, slide: 60 }); },
  boing: o => AU.tone(180 * o.p, .35, { type: 'sine', v: .3, slide: 620 * o.p, curve: 1 }),
  coin: o => { AU.tone(988 * o.p, .08, { type: 'square', v: .12 }); AU.tone(1319 * o.p, .22, { type: 'square', v: .12, at: .07 }); },
  gem: o => [0, 4, 7, 12].forEach((s, i) => AU.tone(784 * Math.pow(2, s / 12) * o.p, .2, { type: 'triangle', v: .16, at: i * .06 })),
  bonk: o => { AU.tone(220 * o.p, .14, { type: 'triangle', v: .35, slide: 90 }); AU.noise(.07, { v: .2, f: 1500 }); },
  pop: o => { AU.noise(.06, { v: .35, f: 3000, q: .7 }); AU.tone(600 * o.p, .06, { type: 'sine', v: .2, slide: 1400 }); },
  whoosh: o => AU.noise(.3, { v: .2, f: 400, slide: 2400, q: 2 }),
  splash: o => { AU.noise(.4, { v: .3, f: 1200, slide: 300, q: .8 }); AU.tone(300, .15, { type: 'sine', v: .1, slide: 90 }); },
  tick: o => AU.tone(1400 * o.p, .04, { type: 'square', v: .09 }),
  beep: o => AU.tone(660 * o.p, .14, { type: 'square', v: .16 }),
  go: o => { AU.tone(880, .35, { type: 'square', v: .18 }); AU.tone(1320, .35, { type: 'square', v: .1 }); },
  ding: o => { AU.tone(1568 * o.p, .5, { type: 'sine', v: .22 }); AU.tone(2093 * o.p, .4, { type: 'sine', v: .1, at: .02 }); },
  buzz: o => AU.tone(130, .35, { type: 'sawtooth', v: .18, slide: 90 }),
  score: o => { AU.tone(660 * o.p, .1, { type: 'square', v: .12 }); AU.tone(990 * o.p, .16, { type: 'square', v: .12, at: .08 }); },
  win: o => [0, 4, 7, 12, 7, 12].forEach((s, i) => AU.tone(523 * Math.pow(2, s / 12), i === 5 ? .6 : .14, { type: 'square', v: .14, at: i * .11 })),
  lose: o => [7, 4, 0, -5].forEach((s, i) => AU.tone(392 * Math.pow(2, s / 12), .25, { type: 'triangle', v: .18, at: i * .16 })),
  cheer: o => { for (let i = 0; i < 4; i++) AU.noise(.9, { v: .09, f: 1200 + i * 500, q: 3, at: i * .05 }); [0, 4, 7].forEach((s, i) => AU.tone(523 * Math.pow(2, s / 12), .3, { type: 'triangle', v: .08, at: .1 + i * .07 })); },
  crash: o => { AU.noise(.5, { v: .4, f: 700, q: .5, slide: 200 }); AU.tone(90, .3, { type: 'sine', v: .35, slide: 40 }); },
  tag: o => { AU.tone(500, .07, { type: 'square', v: .16 }); AU.tone(250, .12, { type: 'square', v: .16, at: .06 }); },
  freeze: o => [0, 3, 7, 10].forEach((s, i) => AU.tone(1200 * Math.pow(2, s / 12), .25, { type: 'sine', v: .1, at: i * .04 })),
  thaw: o => AU.tone(400, .25, { type: 'triangle', v: .18, slide: 900 }),
  sizzle: o => AU.noise(.5, { v: .12, f: 5000, q: .4, type: 'highpass' }),
  chop: o => { AU.noise(.04, { v: .25, f: 2500, q: 2 }); AU.tone(180, .05, { type: 'square', v: .08 }); },
  alarm: o => { for (let i = 0; i < 4; i++) AU.tone(i % 2 ? 660 : 880, .18, { type: 'square', v: .12, at: i * .2 }); },
  power: o => AU.tone(440, .9, { type: 'sawtooth', v: .2, slide: 40 }),
  wobble: o => { for (let i = 0; i < 6; i++) AU.tone(300 + (i % 2) * 120, .12, { type: 'sine', v: .12, at: i * .1 }); },
  fanfare: o => [0, 0, 7, 12].forEach((s, i) => AU.tone(392 * Math.pow(2, s / 12), i === 3 ? .5 : .12, { type: 'square', v: .14, at: i * .12 })),
  horn: o => { AU.tone(233, .4, { type: 'sawtooth', v: .14 }); AU.tone(294, .4, { type: 'sawtooth', v: .1 }); },
  ui: o => AU.tone(880 * o.p, .05, { type: 'triangle', v: .14 }),
  uiback: o => AU.tone(520, .06, { type: 'triangle', v: .14 }),
  swish: o => AU.noise(.15, { v: .18, f: 2000, slide: 600, q: 3 }),
  rumble: o => AU.noise(1.2, { v: .25, f: 120, q: .7, type: 'lowpass' }),
  note: o => AU.tone(o.f || 440, .22, { type: 'square', v: .14 }),
  miss: o => AU.tone(150, .18, { type: 'square', v: .12, slide: 100 }),
  rare: o => [0, 7, 12, 16, 19, 24].forEach((s, i) => AU.tone(659 * Math.pow(2, s / 12), .35, { type: 'triangle', v: .14, at: i * .07 }))
};
function sfx(name, o = {}) {
  if (!AU.ctx || !SFX[name]) return;
  const t = AU.ctx.currentTime, gap = o.gap == null ? .035 : o.gap;
  if (AU.last[name] && t - AU.last[name] < gap) return;
  AU.last[name] = t;
  try { SFX[name]({ p: o.p || 1, v: o.v == null ? 1 : o.v, f: o.f }); } catch (e) {}
}
// positional volume: quieter the further from the camera's player
function sfxAt(name, x, y, o = {}) {
  const me = G.me; if (!me) return sfx(name, o);
  const d = dist(x, y, me.x, me.y); if (d > 22) return;
  sfx(name, Object.assign({}, o, { v: (o.v == null ? 1 : o.v) * clamp(1.3 - d / 18, .15, 1) }));
}

// Music: a small step sequencer. Each song is a chord loop with a bass line, an arpeggio and drums.
const MUSIC = {
  on: null, step: 0, next: 0, timer: null, tempo: 1,
  songs: {
    menu: { bpm: 112, key: 60, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], drums: 'x.h.s.h.x.h.s.hh', arp: 1 },
    play: { bpm: 132, key: 57, prog: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], drums: 'x.hxs.h.x.hxs.hs', arp: 2 },
    tense: { bpm: 156, key: 55, prog: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 2, 5]], drums: 'xhsxxhsxxhsxxhss', arp: 2 },
    roam: { bpm: 100, key: 62, prog: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]], drums: 'x...s...x.x.s...', arp: 1 },
    win: { bpm: 140, key: 60, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], drums: 'x.h.s.h.x.h.s.hs', arp: 2 }
  },
  play(name) {
    if (this.on === name) return; this.on = name; this.step = 0;
    if (!AU.ctx) return;
    this.next = AU.ctx.currentTime + .05;
    if (!this.timer) this.timer = setInterval(() => this.pump(), 60);
  },
  stop() { this.on = null; },
  pump() {
    const c = AU.ctx; if (!c || !this.on) return;
    const S = this.songs[this.on], sp = 60 / (S.bpm * this.tempo) / 4;
    while (this.next < c.currentTime + .25) {
      const st = this.step, bar = (st >> 4) % S.prog.length, ch = S.prog[bar], b = st & 15, at = this.next - c.currentTime;
      const hz = n => 440 * Math.pow(2, (S.key + n - 69) / 12), out = AU.musGain;
      const dr = S.drums[b];
      if (dr === 'x') { AU.tone(140, .18, { type: 'sine', v: .55, slide: 45, at, out }); }
      if (dr === 's') AU.noise(.12, { v: .28, f: 1800, q: .6, at, out });
      if (dr === 'h' || b % 2 === 1) AU.noise(.03, { v: .07, f: 8000, q: 1, type: 'highpass', at, out });
      if (b % 4 === 0) AU.tone(hz(ch[0] - 24), sp * 3.5, { type: 'triangle', v: .38, at, out });
      if (b === 6 || b === 14) AU.tone(hz(ch[0] - 12), sp * 1.5, { type: 'triangle', v: .25, at, out });
      if (b % S.arp === 0) AU.tone(hz(ch[(b / S.arp) % 3 | 0] + 12), sp * 1.8, { type: 'square', v: .06, at, out });
      if (b === 0) ch.forEach(n => AU.tone(hz(n), sp * 14, { type: 'sawtooth', v: .022, at, out, a: .05 }));
      this.next += sp; this.step++;
    }
  }
};
