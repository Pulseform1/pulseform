// All sounds are made on the fly with the Web Audio API (no audio files).
// Three volume channels: music, sfx (equipment and world) and voice (Bolt's beeps), plus optional vibration.
export class Audio {
  constructor(settings) {
    this.settings = settings; this.ctx = null; this.loops = new Map(); this.last = {};
  }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.bus = {};
      for (const k of ['music', 'sfx', 'voice']) { const g = this.ctx.createGain(); g.connect(this.ctx.destination); this.bus[k] = g; }
      this.applyVolumes();
      this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.startMusic();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  applyVolumes() {
    if (!this.bus) return;
    const s = this.settings;
    this.bus.music.gain.value = 0.22 * s.music; this.bus.sfx.gain.value = 0.5 * s.sfx; this.bus.voice.gain.value = 0.45 * s.voice;
  }
  buzz(ms) { if (this.settings.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not supported */ } }
  ok() { return this.ctx && this.ctx.state === 'running'; }
  // a tone with a pitch sweep
  tone(bus, type, f0, f1, dur, vol, delay = 0, attack = 0.005) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus[bus]); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(bus, dur, vol, freq, q = 1, type = 'lowpass', delay = 0, sweep) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.bus[bus]); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // rate limiting so a pile of objects doesn't make a wall of noise
  gate(name, ms) { const n = performance.now(); if (this.last[name] && n - this.last[name] < ms) return false; this.last[name] = n; return true; }
  play(name, opt = {}) {
    if (!this.ok()) return;
    const v = opt.vol ?? 1, p = opt.pitch ?? 1, r = () => 0.9 + Math.random() * 0.2;
    switch (name) {
      case 'boing': if (!this.gate(name, 40)) return; this.tone('sfx', 'sine', 180 * p * r(), 520 * p, 0.22, 0.25 * v); this.tone('sfx', 'triangle', 360 * p, 900 * p, 0.12, 0.08 * v, 0.03); break;
      case 'pop': if (!this.gate(name, 30)) return; this.noise('sfx', 0.08, 0.4 * v, 1800 * p, 2, 'bandpass'); this.tone('sfx', 'sine', 600 * p * r(), 120, 0.08, 0.2 * v); break;
      case 'clank': if (!this.gate(name, 60)) return; this.tone('sfx', 'square', 220 * p * r(), 160, 0.12, 0.08 * v); this.tone('sfx', 'triangle', 1180 * p, 900, 0.25, 0.06 * v); this.noise('sfx', 0.06, 0.2 * v, 3000, 3, 'bandpass'); break;
      case 'bloop': if (!this.gate(name, 50)) return; this.tone('sfx', 'sine', 240 * p * r(), 760 * p, 0.14, 0.22 * v); this.tone('sfx', 'sine', 500 * p, 1200 * p, 0.08, 0.1 * v, 0.07); break;
      case 'chill': this.noise('sfx', 0.6, 0.18 * v, 6000, 1, 'highpass'); [1568, 2093, 2637].forEach((f, i) => this.tone('sfx', 'sine', f, f, 0.4, 0.05 * v, i * 0.07)); break;
      case 'warp': this.tone('sfx', 'sine', 900 * p, 120, 0.6, 0.2 * v); this.tone('sfx', 'triangle', 120, 900 * p, 0.6, 0.12 * v, 0.1); break;
      case 'whoosh': this.noise('sfx', 0.5, 0.3 * v, 400, 0.8, 'bandpass', 0, 2400); break;
      case 'zap': this.tone('sfx', 'sawtooth', 1800 * p, 200, 0.25, 0.1 * v); this.tone('sfx', 'square', 2400, 600, 0.15, 0.05 * v, 0.05); break;
      case 'chirp': if (!this.gate(name, 80)) return; this.tone('voice', 'sine', 1400 * p * r(), 2600 * p, 0.07, 0.12 * v); this.tone('voice', 'sine', 1800 * p, 2900, 0.06, 0.1 * v, 0.08); break;
      case 'squeak': if (!this.gate(name, 70)) return; this.tone('sfx', 'square', 900 * p * r(), 1500 * p, 0.12, 0.08 * v); this.tone('sfx', 'square', 1500 * p, 700, 0.15, 0.07 * v, 0.1); break;
      case 'fanfare': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone('sfx', 'triangle', f, f, 0.3, 0.12 * v, i * 0.08)); break;
      case 'sparkle': [1568, 2093, 2637, 3136, 2637, 3520].forEach((f, i) => this.tone('sfx', 'sine', f, f * 1.01, 0.25, 0.07 * v, i * 0.05)); break;
      case 'impact': { if (!this.gate(name, 50)) return; const s = Math.min(1, opt.strength ?? 0.5);
        this.tone('sfx', 'triangle', 140 + 200 * s * r(), 60, 0.18, 0.25 * s * v); this.noise('sfx', 0.12, 0.35 * s * v, 1400 + 2000 * s, 1.5, 'bandpass');
        if (s > 0.5) this.tone('sfx', 'square', 1600 * r(), 1200, 0.1, 0.04 * v, 0.02); break; }
      case 'thud': if (!this.gate(name, 40)) return; this.tone('sfx', 'sine', 110 * r(), 50, 0.16, 0.2 * v); this.noise('sfx', 0.08, 0.15 * v, 600, 1); break;
      case 'splash': if (!this.gate(name, 120)) return; this.noise('sfx', 0.5, 0.35 * v, 900, 0.7, 'lowpass', 0, 3000); this.tone('sfx', 'sine', 300, 900, 0.2, 0.12 * v, 0.05); break;
      case 'spring': this.tone('sfx', 'triangle', 120, 900, 0.3, 0.25 * v); this.tone('sfx', 'sine', 900, 300, 0.25, 0.1 * v, 0.15); break;
      case 'thunder': this.noise('sfx', 1.6, 0.6 * v, 300, 0.5, 'lowpass', 0, 80); this.noise('sfx', 0.15, 0.4 * v, 3000, 0.7, 'highpass'); break;
      case 'coin': if (!this.gate(name, 45)) return; this.tone('sfx', 'square', 988 * p, 988 * p, 0.06, 0.06 * v); this.tone('sfx', 'square', 1319 * p, 1319 * p, 0.12, 0.06 * v, 0.06); break;
      case 'discover': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone('sfx', 'triangle', f, f, 0.35, 0.12 * v, i * 0.07)); this.play('sparkle', { vol: 0.6 }); break;
      case 'levelup': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone('sfx', 'square', f, f, 0.25, 0.06 * v, i * 0.09)); this.tone('sfx', 'triangle', 1047, 1047, 0.8, 0.1 * v, 0.45); break;
      case 'buy': this.tone('sfx', 'square', 784, 784, 0.07, 0.07 * v); this.tone('sfx', 'square', 1175, 1175, 0.15, 0.07 * v, 0.07); this.play('coin'); break;
      case 'ui': this.tone('sfx', 'sine', 700, 900, 0.05, 0.08 * v); break;
      case 'error': this.tone('sfx', 'square', 220, 160, 0.18, 0.06 * v); break;
      case 'beep': { // Bolt's voice: a few random robot syllables
        if (!this.gate(name, 400)) return; const n = 2 + (Math.random() * 3 | 0), mood = opt.mood || 'happy';
        for (let i = 0; i < n; i++) { const f = (mood === 'hurt' ? 500 : mood === 'excited' ? 900 : 700) * (0.7 + Math.random() * 0.8); this.tone('voice', mood === 'hurt' ? 'sawtooth' : 'square', f, f * (mood === 'hurt' ? 0.6 : 1.3), 0.07, 0.05 * v, i * 0.08); }
        break; }
      case 'yelp': if (!this.gate(name, 300)) return; this.tone('voice', 'square', 900, 1600, 0.12, 0.06 * v); this.tone('voice', 'square', 1600, 500, 0.25, 0.05 * v, 0.12); break;
    }
  }
  // looping beds (weather, ambience): returns nothing; stop with stopLoop(name)
  loop(name, opt = {}) {
    if (!this.ok() || this.loops.has(name)) return;
    const c = this.ctx, out = c.createGain(); out.gain.value = 0; out.gain.linearRampToValueAtTime(opt.vol ?? 0.15, c.currentTime + 1); out.connect(this.bus[opt.bus || 'sfx']);
    const nodes = [];
    const noiseBed = (freq, q, type) => { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(out); s.start(); nodes.push(s); return f; };
    const drone = (f, type = 'sine', vol = 0.3) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.value = vol; o.connect(g); g.connect(out); o.start(); nodes.push(o); return o; };
    switch (name) {
      case 'rain': noiseBed(2500, 0.6, 'highpass'); break;
      case 'wind': { const f = noiseBed(500, 2, 'bandpass'); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.15; lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); nodes.push(lfo); break; }
      case 'hum': drone(60, 'sine', 0.5); drone(120, 'triangle', 0.15); break;
      case 'machines': drone(48, 'sawtooth', 0.12); noiseBed(200, 1, 'lowpass'); break;
      case 'bubbles': noiseBed(700, 4, 'bandpass'); drone(90, 'sine', 0.3); break;
      case 'fire': noiseBed(900, 0.5, 'lowpass'); break;
      case 'sizzle': noiseBed(5000, 0.5, 'highpass'); break;
      case 'crowd': noiseBed(1100, 0.4, 'bandpass'); break;
      case 'drip': case 'beeps': case 'arcade': case 'music': drone(55, 'sine', 0.35); break;
      default: drone(70, 'sine', 0.3);
    }
    this.loops.set(name, { out, nodes });
  }
  stopLoop(name) {
    const l = this.loops.get(name); if (!l) return; this.loops.delete(name);
    const t = this.ctx.currentTime; l.out.gain.cancelScheduledValues(t); l.out.gain.setValueAtTime(l.out.gain.value, t); l.out.gain.linearRampToValueAtTime(0, t + 0.6);
    setTimeout(() => { for (const n of l.nodes) try { n.stop(); } catch (e) { /* stopped */ } l.out.disconnect(); }, 700);
  }
  // gentle generative music: a 4-chord loop with a plucky arpeggio, scheduled a bar ahead
  startMusic() {
    const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
    let bar = 0, next = this.ctx.currentTime + 0.2; const len = 2.4;
    const tick = () => {
      if (!this.ctx) return;
      while (next < this.ctx.currentTime + 1.5) {
        const ch = chords[bar % 4], t0 = next - this.ctx.currentTime;
        ch.forEach(f => this.tone('music', 'triangle', f / 2, f / 2, len * 0.95, 0.05, t0, 0.3));
        for (let i = 0; i < 8; i++) { const f = ch[(i + bar) % 3] * (i % 4 === 3 ? 2 : 1); this.tone('music', 'sine', f, f, 0.25, 0.04, t0 + i * len / 8); }
        bar++; next += len;
      }
    };
    setInterval(tick, 400); tick();
  }
}
