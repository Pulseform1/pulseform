// All sound is synthesized with the Web Audio API (original, nothing licensed, nothing to download):
// ball bounces, rim and backboard hits, net swishes, sneaker squeaks, whistles, buzzers, a crowd bed with cheers,
// and a small procedural menu groove. Separate volume buses: effects, crowd, music.
export class GameAudio {
  constructor(vol) { this.vol = { master: 0.8, sfx: 0.9, crowd: 0.7, music: 0.5, ...vol }; this.ctx = null; this.crowdLevel = 0.2; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.crowdBus = c.createGain(); this.crowdBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.connect(this.master);
    // shared noise buffer
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let b0 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = w * 0.6 + b0 * 2; }
    this.noise = buf;
    // crowd bed: filtered noise with slow murmur modulation
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    this.crowdGain = c.createGain(); this.crowdGain.gain.value = 0;
    src.connect(bp); bp.connect(lp); lp.connect(this.crowdGain); this.crowdGain.connect(this.crowdBus); src.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.31; lg.gain.value = 180; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    this.applyVolumes();
  }
  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
    this.crowdBus.gain.setTargetAtTime(this.vol.crowd, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.5, t, 0.05);
  }
  setCrowd(level, on = true) {
    if (!this.ctx) return;
    this.crowdLevel = level;
    this.crowdGain.gain.setTargetAtTime(on ? 0.05 + level * 0.22 : 0, this.ctx.currentTime, 0.4);
  }
  _env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  _noise(t, dur, type, freq, q, peak, dest = this.sfx, a = 0.004) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); this._env(g, t, a, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
    return f;
  }
  _tone(t, type, f0, f1, dur, peak, dest = this.sfx, a = 0.003) {
    const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); this._env(g, t, a, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + 0.05); return o;
  }
  play(name, opt = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime, k = opt.gain ?? 1;
    switch (name) {
      case 'bounce': case 'dribble': {
        const v = Math.min(1, (opt.speed || 4) / 6) * k * (name === 'dribble' ? 0.7 : 1);
        this._tone(t, 'sine', 150, 70, 0.09, 0.5 * v); this._noise(t, 0.04, 'lowpass', 900, 0.8, 0.35 * v); break;
      }
      case 'rim': {
        const v = Math.min(1, (opt.speed || 3) / 5) * k;
        for (const f of [520, 1310, 2140, 3020]) this._tone(t, 'sine', f * (0.98 + Math.random() * 0.04), f, 0.35 + Math.random() * 0.2, 0.09 * v);
        this._noise(t, 0.05, 'bandpass', 2500, 2, 0.25 * v); break;
      }
      case 'board': { const v = Math.min(1, (opt.speed || 3) / 5) * k; this._tone(t, 'triangle', 190, 120, 0.12, 0.35 * v); this._noise(t, 0.18, 'bandpass', 1400, 4, 0.15 * v); break; }
      case 'swish': { const f = this._noise(t, 0.28, 'bandpass', 3500, 1.4, 0.4 * k, this.sfx, 0.03); f.frequency.exponentialRampToValueAtTime(1800, t + 0.3); break; }
      case 'net': this._noise(t, 0.16, 'bandpass', 2600, 1.5, 0.18 * k, this.sfx, 0.02); break;
      case 'squeak': { const f0 = 1800 + Math.random() * 1400; this._tone(t, 'sine', f0, f0 * (1.2 + Math.random() * 0.4), 0.07 + Math.random() * 0.05, 0.05 * k); this._tone(t, 'sawtooth', f0 / 2, f0 / 1.7, 0.06, 0.012 * k); break; }
      case 'whistle': {
        const dur = opt.soft ? 0.2 : 0.42;
        const o = this._tone(t, 'sine', 2950, 2950, dur, 0.22 * k, this.sfx, 0.01);
        const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 38; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1);
        this._noise(t, dur, 'bandpass', 3000, 3, 0.08 * k); break;
      }
      case 'buzzer': { this._tone(t, 'sawtooth', 196, 196, 1.1, 0.16 * k, this.sfx, 0.01); this._tone(t, 'square', 247, 247, 1.1, 0.08 * k, this.sfx, 0.01); break; }
      case 'cheer': { const v = (opt.level ?? 0.7) * k; const f = this._noise(t, 1.6 + v, 'bandpass', 900, 0.5, 0.5 * v, this.crowdBus, 0.12); f.frequency.linearRampToValueAtTime(1300, t + 0.4); break; }
      case 'groan': { const f = this._noise(t, 1.0, 'lowpass', 600, 0.7, 0.3 * k, this.crowdBus, 0.08); f.frequency.linearRampToValueAtTime(300, t + 0.9); break; }
      case 'oohs': { const f = this._noise(t, 0.8, 'bandpass', 500, 3, 0.25 * k, this.crowdBus, 0.1); f.frequency.linearRampToValueAtTime(380, t + 0.7); break; }
      case 'click': this._tone(t, 'triangle', 900, 700, 0.05, 0.12 * k); break;
      case 'hover': this._tone(t, 'sine', 1300, 1300, 0.03, 0.04 * k); break;
      case 'meterPerfect': this._tone(t, 'sine', 1320, 1760, 0.12, 0.12 * k); break;
      case 'land': this._noise(t, 0.05, 'lowpass', 400, 0.7, 0.15 * k); break;
    }
  }
  // tiny procedural menu groove
  music(on) {
    if (!this.ctx) return;
    if (!on) { if (this.musicTimer) clearInterval(this.musicTimer); this.musicTimer = null; return; }
    if (this.musicTimer) return;
    let step = 0; const bpm = 92, sixteenth = 60 / bpm / 4;
    const bass = [55, 0, 0, 55, 0, 0, 65.4, 0, 73.4, 0, 0, 65.4, 0, 0, 49, 0];
    const chords = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    let next = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => {
      while (next < this.ctx.currentTime + 0.25) {
        const s = step % 16, bar = Math.floor(step / 16) % 4, t = next, M = this.musicBus;
        if (s % 4 === 0) { this._tone(t, 'sine', 120, 45, 0.18, 0.5, M); }
        if (s === 4 || s === 12) this._noise(t, 0.12, 'bandpass', 1800, 0.8, 0.25, M);
        if (s % 2 === 1) this._noise(t, 0.03, 'highpass', 7000, 0.7, 0.08, M);
        if (bass[s]) this._tone(t, 'triangle', bass[s] * [1, 0.89, 0.79, 0.89][bar], bass[s] * [1, 0.89, 0.79, 0.89][bar], sixteenth * 1.8, 0.25, M);
        if (s === 0 || s === 10) for (const f of chords[bar]) this._tone(t, 'sine', f, f, sixteenth * 5, 0.035, M, 0.02);
        next += sixteenth; step++;
      }
    }, 60);
  }
}
