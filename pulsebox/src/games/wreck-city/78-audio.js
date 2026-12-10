  /* ================= sound: realistic, synthesised at run time (no samples, no licences) ================= */
  // Game sounds go through the kit's K.master (silent on menus, when paused and when muted), via AU.sfxV (the SFX volume,
  // S.set.vSfx); ambience, music, the menu sound path and the volume settings live in 79-ambience.js. Each sound gets its own
  // little bus: panned left/right by where it is on screen, quieter and duller with distance, with some of it sent into
  // a generated street reverb (a darkening tail, slaps off the facades and the flutter echo of a street canyon).
  // The detailed one-shots (guns, blasts, crashes, glass, zombie voices, gore, footsteps, the horn, the launchers) are
  // "baked": rendered once, in plain JS, into small AudioBuffers the first time they are needed (a few variants each), so
  // they can carry far more detail (pressure waves, sonic cracks, crumpling metal, glottal pulses, wet drops) and still
  // cost a phone only a buffer source and a gain per play, instead of a dozen live oscillators and filters.
  const AU = { ctx: null, fx: null, verb: null, last: {}, live: 0, off: false };
  function auInit() {
    if (AU.ctx) return true;
    const c = K.ac; if (!c || !K.master) return false;
    AU.ctx = AU.rc = c; const sr = AU.bsr = c.sampleRate;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .18;
    AU.sfxV = c.createGain(); AU.sfxV.gain.value = auV('vSfx'); comp.connect(AU.sfxV); AU.sfxV.connect(K.master);   // the SFX volume
    AU.ambV = c.createGain(); AU.ambV.gain.value = auV('vAmb') * AMB_LVL; AU.ambV.connect(K.master);                   // the ambience volume (79-ambience.js)
    AU.fx = c.createGain(); AU.fx.gain.value = .9; AU.fx.connect(comp);
    // white noise, and brown noise (deep rumble) for blasts and engines
    const mk = (len, f) => { const b = c.createBuffer(1, len, sr), d = b.getChannelData(0); f(d); return b; };
    AU.white = mk(sr * 2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    AU.brown = mk(sr * 2, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
    // the street, built once: a diffuse tail that darkens as it dies (air and soft things eat the highs first), the slaps
    // off the facades on either side, and the flutter echo bouncing between them that makes a shot in a street ring
    const IL = Math.floor(sr * 2), ir = c.createBuffer(2, IL, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let y = 0;
      for (let i = 0; i < IL; i++) {
        const t = i / sr, fc = 900 + 8000 * Math.exp(-t / .3), a = Math.exp(-2 * Math.PI * fc / sr);
        y = y * a + (1 - a) * (Math.random() * 2 - 1);
        d[i] = y * Math.sqrt((1 + a) / (1 - a)) * Math.exp(-6.9 * t / 1.5) * Math.min(1, t / .014) * .3;
      }
      const slap = (at, amp, w) => { const i0 = Math.floor(at * sr), n = Math.max(3, Math.floor(w * sr)); for (let i = 0; i < n && i0 + i < IL; i++) d[i0 + i] += amp * Math.sin(Math.PI * i / n) * ((Math.random() * 2 - 1) * .5 + .5); };
      for (const [at, amp] of ch ? [[.033, .5], [.094, .34], [.161, .24], [.31, .14]] : [[.047, .55], [.118, .32], [.192, .22], [.36, .12]]) slap(at, amp, .0012 + at * .012);
      for (let k = 1; k < 12; k++) slap(.026 + k * .061 + (ch ? .03 : 0), .4 * Math.pow(.74, k), .0015 + k * .0009);   // the flutter between the buildings
    }
    AU.verb = c.createConvolver(); AU.verb.buffer = ir; AU.verbIn = c.createGain(); AU.verbIn.gain.value = .6; AU.verbIn.connect(AU.verb); AU.verb.connect(AU.fx);
    const sh = k => { const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); } return cv; };
    AU.soft = sh(2.2); AU.hard = sh(7);
    setTimeout(auWarm, 1200);   // bake the commonest sounds a few at a time, before they are first needed
    return true;
  }
  const auOk = () => AU.off || !K.bot && auInit() && AU.ctx.state === 'running';   // (AU.off: an offline test render)
  // gain envelope: fast attack, exponential decay
  function auEnv(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function auTone(type, f0, f1, dur, vol, out, t, att = .003) {
    const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + dur);
    auEnv(g, t, att, vol, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + att + dur + .05); return o;
  }
  function auNoise(dur, vol, ftype, f0, f1, out, t, q = .8, brown = false, att = .002) {
    const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = brown ? AU.brown : AU.white; s.loop = true; f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    auEnv(g, t, att, vol, dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + att + dur + .05); return f;
  }
  // a metal ring: a few inharmonic partials (car panels, coins, shell casings)
  function auRing(base, parts, dur, vol, out, t) { for (const [m, a] of parts) auTone('sine', base * m, base * m * .995, dur * (1.2 - m * .08), vol * a, out, t, .001); }
  // where the sound is: 0..1 loudness from distance, a pan, and a muffling lowpass; null when too far to hear
  function auBus(x, y, wet = .3, life = 3, reach = 1400) {
    const c = AU.ctx; let v = 1, pan = 0, dist = 0;
    if (x !== undefined && GS) {
      const dx = x - GS.cam.x, dy = y - GS.cam.y; dist = hyp(dx, dy);
      v = Math.pow(Math.max(0, 1 - dist / reach), 1.4); if (v < .02) return null;
      const yaw = X ? X.cam.yaw : -Math.PI / 2; pan = cl((dx * -Math.sin(yaw) + dy * Math.cos(yaw)) / 700, -.75, .75);
    }
    if (AU.live > 60) return null;
    const g = c.createGain(), lp = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : null;
    // the air: the highs fade first with distance (gently near, faster far off)
    g.gain.value = v; lp.type = 'lowpass'; lp.frequency.value = cl(19000 * Math.exp(-dist / 620), 1000, 19000); lp.Q.value = .4;
    g.connect(lp); let last = lp; if (p) { p.pan.value = pan; lp.connect(p); last = p; } last.connect(AU.fx);
    let send = null; if (wet) { send = c.createGain(); send.gain.value = wet * (.7 + Math.min(.9, dist / 900)); last.connect(send); send.connect(AU.verbIn); }
    AU.live++; setTimeout(() => { AU.live--; try { g.disconnect(); lp.disconnect(); if (p) p.disconnect(); if (send) send.disconnect(); } catch (e) {} }, life * 1000);
    return g;
  }
  // the sounds that also play on menus (79-ambience.js routes them past K.master, which the kit keeps silent there)
  const AU_UI = { cash: 1, ach: 1, levelup: 1, unlock: 1, ui: 1, uiback: 1 };
  const auGap = (k, gap) => { const t = AU.ctx.currentTime; if (t - (AU.last[k] ?? -9) < gap) return false; AU.last[k] = t; return true; };

  /* ---------- baking: one-shots rendered once in plain JS (a few variants each), then played as buffers ---------- */
  const mr = (a, b) => a + Math.random() * (b - a), mpk = a => a[Math.floor(Math.random() * a.length)], BK = {};
  // render fn(d, sr) into a new mono buffer: no DC, normalised to a peak of 1 (through a tanh drive when given, which glues
  // the layers together the way a real recording's preamp does), the last 15 ms faded
  function auBake(key, secs, fn, drive = 0, rate = 48000) {
    if (BK[key]) return BK[key];
    const sr = Math.min(AU.bsr, rate), n = Math.ceil(secs * sr), d = new Float32Array(n); fn(d, sr);
    dFilt(d, 'highpass', 24, 24, .7, sr);
    let pk = 1e-9; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    const k = (drive || 1) / pk, m = drive ? Math.tanh(drive) : 1;
    for (let i = 0; i < n; i++) d[i] = drive ? Math.tanh(d[i] * k) / m : d[i] * k;
    const f = Math.min(n, Math.floor(sr * .015)); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
    const b = AU.rc.createBuffer(1, n, sr); b.getChannelData(0).set(d); return BK[key] = b;
  }
  // one of n variants (i picks one; random when not given); rate: the sample rate to bake at (lower for duller sounds: less
  // memory and time)
  const auVar = (key, n, secs, fn, drive, i, rate) => { if (i === undefined) i = Math.floor(Math.random() * n); return auBake(key + '#' + i, secs, (d, sr) => fn(d, sr, i), drive, rate); };
  function auPlay(buf, out, t, vol, rate = 1) { const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); s.start(t); return s; }
  // a biquad (the same responses as WebAudio's) run over x in place, its frequency sweeping exponentially f0 -> f1
  function dFilt(x, type, f0, f1, q, sr) {
    const len = x.length, r = f1 / f0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < len; i++) {
      if ((i & 15) === 0) {
        const f = Math.min(sr * .45, f0 * Math.pow(r, i / len)), w = TAU * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
        if (type === 'lowpass') { b1 = (1 - cs) / a0; b0 = b2 = b1 / 2; } else if (type === 'highpass') { b1 = -(1 + cs) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; }
        a1 = -2 * cs / a0; a2 = (1 - al) / a0;
      }
      const xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y;
    }
  }
  const bLen = (d, sr, at, secs) => Math.max(0, Math.min(d.length - Math.floor(at * sr), Math.ceil(secs * sr)));
  // baked filtered noise (like auNoise, the same envelope: up from -80 dB, then down to it); roll > 0 makes it surge and fade unevenly, like a tail rolling round the streets
  function bN(d, sr, at, dur, vol, type, f0, f1, q = .8, brown = false, att = .002, roll = 0) {
    const i0 = Math.floor(at * sr), n = bLen(d, sr, at, att + dur + .03); if (!n) return;
    const x = new Float32Array(n); let l = 0, r = .5, rt = .5; const rs = Math.floor(sr * .045), rc = 1 / (sr * .03);
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; x[i] = l * 3.5; } else x[i] = w; }
    if (type) dFilt(x, type, f0, f1, q, sr);
    const na = Math.floor(att * sr), ka = Math.exp(9.21 / Math.max(1, na)), kd = Math.exp(-9.21 / (dur * sr)); let e = vol * Math.exp(-9.21);
    for (let i = 0; i < n; i++) {
      let g = e; e *= i < na ? ka : kd;
      if (roll) { if (i % rs === 0) rt = Math.random(); r += (rt - r) * rc; g *= 1 - roll + roll * 2 * r; }
      d[i0 + i] += x[i] * g;
    }
  }
  // a baked tone sweeping f0 -> f1 (h adds a little third harmonic)
  function bT(d, sr, at, dur, vol, f0, f1, att = .003, h = 0) {
    if (f0 > sr * .45) return;
    const i0 = Math.floor(at * sr), n = bLen(d, sr, at, att + dur + .03), sw = Math.floor(dur * sr), r = Math.pow(f1 / f0, 1 / Math.max(1, sw)), na = Math.floor(att * sr), ka = Math.exp(9.21 / Math.max(1, na)), kd = Math.exp(-9.21 / (dur * sr));
    let f = f0 / sr, ph = 0, e = vol * Math.exp(-9.21);
    for (let i = 0; i < n; i++) { ph += f; if (ph > 1) ph -= 1; if (i < sw) f *= r; if (f > .45) break; const s = Math.sin(TAU * ph); d[i0 + i] += (h ? s + h * Math.sin(3 * TAU * ph) : s) * e; e *= i < na ? ka : kd; }
  }
  function bM(d, sr, at, base, parts, dur, vol) { for (const [m, a] of parts) bT(d, sr, at, dur * Math.max(.2, 1.2 - m * .08), vol * a, base * m, base * m * .995, .0008); }   // a ring (baked auRing)
  // a blast wave (Friedlander): a hard push of pressure, then the longer suck-back, a little ragged
  function bF(d, sr, at, T, vol, grit = .3) { const i0 = Math.floor(at * sr), n = bLen(d, sr, at, T * 9); for (let i = 0; i < n; i++) { const u = i / sr / T; d[i0 + i] += vol * (1 - u) * Math.exp(-1.8 * u) * (1 + grit * (Math.random() * 2 - 1) * Math.exp(-u)); } }
  // a supersonic bullet's N-wave: a jump up, a straight fall through zero, a jump back: the rifle's "crack"
  function bNw(d, sr, at, L, vol) { const i0 = Math.floor(at * sr), n = Math.max(3, Math.round(L * sr)); for (let i = 0; i < n && i0 + i < d.length; i++) d[i0 + i] += vol * (1 - 2 * i / (n - 1)); }
  // a wet drop landing: a tiny bubble "plip", its pitch rising as it closes
  function bDrop(d, sr, at, f, vol, tau = .009) { const i0 = Math.floor(at * sr), n = bLen(d, sr, at, tau * 6); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += f * (1 + .8 * t / (tau * 6)) / sr; d[i0 + i] += vol * Math.sin(TAU * ph) * Math.exp(-t / tau) * (1 - Math.exp(-t / .0008)); } }
  // crumpling: a run of tiny random cracks (thinning out over dur), each ringing a set of [freq, gain] modes (sheet metal, wood)
  function bCrunch(d, sr, at, dur, rate, vol, modes, q) {
    const i0 = Math.floor(at * sr), n = bLen(d, sr, at, dur + .35); if (!n) return; const x = new Float32Array(n);
    for (let t = 0; t < dur; t += -Math.log(1 - Math.random() * .999) / (rate * (1 - .7 * t / dur))) { const k = Math.floor(t * sr), a = (Math.random() * 2 - 1) * Math.exp(-2.5 * t / dur); for (let j = 0; j < 5 && k + j < n; j++) x[k + j] += a * (Math.random() * 2 - 1); }
    for (const [f, g] of modes) { if (f > sr * .45) continue; const y = x.slice(); dFilt(y, 'bandpass', f, f * mr(.9, 1), q, sr); for (let i = 0; i < n; i++) d[i0 + i] += y[i] * g * vol; }
  }
  // a voice from a dead throat: an uneven train of glottal pulses (jitter, shimmer and creaky skipped beats), breath puffing
  // with each pulse, three formants gliding from one vowel to another, and a wet rattle wobbling the level
  const VOW = { u: [620, 1100, 2300], a: [760, 1150, 2450], o: [520, 880, 2400], w: [380, 800, 2250], e: [560, 1700, 2450], ae: [850, 1650, 2500] };
  function bVoice(d, sr, at, o) {
    const i0 = Math.floor(at * sr), n = bLen(d, sr, at, o.dur); if (!n) return;
    const fl = new Float32Array(n), x = new Float32Array(n), y = new Float32Array(n), vr = mr(3, 6), vp = mr(0, 6);
    for (let t = 0; t < o.dur;) {
      let per = 1 / (o.f0 * Math.pow(o.f1 / o.f0, t / o.dur) * (1 + .05 * Math.sin(TAU * vr * t + vp)) * (1 + o.jit * (Math.random() * 2 - 1)));
      if (Math.random() < o.fry) per *= mr(1.5, 2.4);
      const np = Math.max(4, Math.floor(per * sr)), s0 = Math.floor(t * sr), op = Math.floor(np * .55), cp = Math.max(2, Math.floor(np * .06)), a = 1 + o.shim * (Math.random() * 2 - 1);
      for (let k = 0; k < op + cp && s0 + k < n; k++) fl[s0 + k] = a * (k < op ? .5 - .5 * Math.cos(Math.PI * k / op) : Math.cos(.5 * Math.PI * (k - op) / cp));
      t += per;
    }
    let pk = 1e-9; for (let i = 1; i < n; i++) { x[i] = fl[i] - fl[i - 1]; if (Math.abs(x[i]) > pk) pk = Math.abs(x[i]); }
    for (let i = 0; i < n; i++) x[i] = x[i] / pk + o.br * (Math.random() * 2 - 1) * (.35 + .65 * Math.max(0, fl[i]));
    const v0 = VOW[o.v0], v1 = VOW[o.v1];
    [[1, 5], [.6, 7], [.3, 9]].forEach(([g, q], j) => { const z = x.slice(); dFilt(z, 'bandpass', v0[j] * o.fs, v1[j] * o.fs, q, sr); for (let i = 0; i < n; i++) y[i] += z[i] * g; });
    dFilt(y, 'lowpass', o.lp || 2000, o.lp || 2000, .6, sr);   // the soft, wet mouth takes the edge off
    let r = .5, rt = .5; const rat = o.rat || 20, rs = Math.max(1, Math.floor(sr / rat)), a = o.att * o.dur;
    for (let i = 0; i < n; i++) {
      if (i % rs === 0) rt = Math.random(); r += (rt - r) * rat * 3 / sr;
      const t = i / sr, e = t < a ? Math.sin(.5 * Math.PI * t / a) : t > o.dur * .6 ? Math.pow(Math.max(0, 1 - (t - o.dur * .6) / (o.dur * .4)), 2) : 1;
      d[i0 + i] += y[i] * e * o.vol * (1 - o.rd + o.rd * 2 * r);
    }
  }

  /* ---------- the baked sounds ---------- */
  // guns: the muzzle blast wave, the bullet's crack (rifles), the bright burst, the gas, the barrel's ring, the thump,
  // and the low roll of the shot going round the street; three variants each
  function auGun(id, p, i) {
    return auVar('g:' + id, 3, .12 + p.len + p.tail * .6, (d, sr) => {
      const j = mr(.94, 1.06), big = !!p.big;
      bF(d, sr, 0, (.0006 + p.len * .012) * j, big ? 1.5 : 1.1, .45);
      if (p.snap) bNw(d, sr, .0003, .00045, .8);
      bN(d, sr, 0, .006 + p.len * .05, p.crack, 'highpass', 1600, 900, .5, false, .0004);
      bN(d, sr, 0, p.len, .8, 'lowpass', p.body * j, 650, .6, false, .0006);
      bN(d, sr, .0008, p.len * .8, .3, 'bandpass', p.body * .45 * j, p.body * .28, 3);
      bT(d, sr, 0, big ? .26 : .12, big ? 1 : .75, p.thump * j, 38, .0008);
      if (big) bN(d, sr, .003, .32, .45, 'lowpass', 650, 90, .7, true, .002);
      bN(d, sr, .018, p.tail * .6, .16, 'lowpass', 700, 110, .6, true, .012, .6);
      if (p.fizz) bN(d, sr, .03, .4, .12, 'highpass', 3000, 6000, .6);
    }, p.big ? 2.6 : 2, i);
  }
  // brass hitting the street: a bright inharmonic tink, sometimes a second bounce
  const auBrass = i => auVar('brass', 3, .4, (d, sr) => { const f = mr(3800, 4600); bM(d, sr, 0, f, [[1, 1], [1.47, .6], [2.09, .35], [2.76, .2]], .09, 1); if (Math.random() < .7) bM(d, sr, mr(.08, .14), f * mr(.98, 1.02), [[1, 1], [1.47, .5], [2.09, .3]], .06, .45); }, 0, i);
  // a blast: the shock front, the crack, the fireball roaring and closing down, the ground thump, and debris raining back
  const auBoom = (big, i) => auVar(big ? 'boomB' : 'boom', 2, big ? 3 : 2.3, (d, sr) => {
    bF(d, sr, 0, big ? .012 : .008, 1.6, .5);
    bN(d, sr, 0, .03, .9, 'lowpass', 9000, 3000, .5, false, .0005);
    bN(d, sr, .002, big ? 2.2 : 1.5, 1.1, 'lowpass', 2400, 45, .7, true, .004, .5);
    bN(d, sr, .004, .6, .45, 'bandpass', 900, 220, 1.2);
    bT(d, sr, 0, big ? 1.8 : 1.2, 1, 70, 20, .002); bT(d, sr, .01, 2, .6, 45, 18, .01);
    for (let k = 0; k < (big ? 28 : 18); k++) { const at = .1 + Math.pow(Math.random(), 1.6) * (big ? 1.9 : 1.3); bN(d, sr, at, mr(.008, .03), mr(.05, .17) * (1 - at / 2.4), 'bandpass', mr(1200, 5000), mr(800, 3000), mr(2, 5), false, .0005); }
    if (big) for (let k = 0; k < 6; k++) bM(d, sr, .2 + Math.random() * 1.2, mr(600, 1400), [[1, 1], [1.6, .5], [2.3, .3], [3.1, .2]], .35, .06);
    for (let k = 0; k < (big ? 8 : 4); k++) bM(d, sr, .15 + Math.random() * .9, mr(3000, 6500), [[1, 1], [2.3, .3]], mr(.05, .15), .03);
  }, 2.2, i, 32000);
  // a car crash: the hit, the weight behind it, the panels folding (a run of tiny cracks ringing the sheet metal), a scrape,
  // trim snapping, a panel ringing out, and for a hard one the bits falling off after
  const auCrash = (heavy, i) => auVar(heavy ? 'crashH' : 'crashL', 2, heavy ? 1.5 : 1, (d, sr) => {
    bF(d, sr, 0, .005, 1.1, .6);
    bT(d, sr, 0, .32, 1, mr(85, 110), 33, .002);
    bN(d, sr, 0, .4, .55, 'lowpass', 4200, 300, .6);
    bCrunch(d, sr, 0, heavy ? .38 : .2, heavy ? 520 : 300, 1.2, [[mr(160, 220), .9], [mr(360, 450), 1], [mr(600, 760), .8], [mr(980, 1200), .6], [mr(1500, 1800), .45], [mr(2300, 2800), .3], [mr(3400, 4200), .2]], 14);
    bN(d, sr, .02, heavy ? .35 : .2, .25, 'bandpass', 1600, 800, 2.5, false, .01, .7);
    for (let k = 0; k < (heavy ? 5 : 2); k++) bN(d, sr, mr(0, .08), .012, mr(.2, .4), 'highpass', 2500, 2500, .7, false, .0005);
    bM(d, sr, .01, mr(420, 640), [[1, 1], [2.29, .6], [3.62, .4], [5.2, .2]], heavy ? 1 : .6, .14);
    if (heavy) for (let k = 0; k < 4; k++) { const at = mr(.25, .9); bM(d, sr, at, mr(700, 1600), [[1, 1], [1.7, .5], [2.6, .3]], .18, .05); bN(d, sr, at, .02, .12, 'bandpass', mr(1500, 3000), 1200, 3); }
  }, 1.8, i, 32000);
  // glass: the burst, then shards (each a tiny inharmonic ring with a tick) tinkling down
  const auGlass = i => auVar('glass', 3, 1, (d, sr) => {
    bN(d, sr, 0, .03, .6, 'highpass', 3000, 3000, .7, false, .0005); bN(d, sr, 0, .15, .3, 'bandpass', 5000, 3500, 1.2); bT(d, sr, 0, .06, .25, 140, 60);
    for (let k = 0; k < 18; k++) { const at = k < 7 ? mr(0, .04) : .05 + Math.pow(Math.random(), 1.5) * .65, s = k < 7 ? 1 : .7; bM(d, sr, at, mr(2500, 7500), [[1, 1], [2.32, .4]], mr(.04, .2), mr(.03, .08) * s); bN(d, sr, at, .006, .06 * s, 'highpass', 4000, 4000, .7, false, .0003); }
  }, 1.4, i);
  // zombie voices
  const auGroan = (boss, i) => auVar(boss ? 'zgB' : 'zg', boss ? 2 : 6, boss ? 2.1 : 1.6, (d, sr) => {
    const f0 = boss ? mr(44, 52) : mr(68, 100), v = Object.keys(VOW);
    bVoice(d, sr, 0, { f0, f1: f0 * mr(.72, .9), dur: boss ? mr(1.7, 2) : mr(.9, 1.5), jit: .07, shim: .35, fry: boss ? .3 : .18, br: .3, v0: mpk(v), v1: mpk(v), fs: boss ? .72 : mr(.82, .95), att: .3, rat: mr(14, 26), rd: .35, vol: 1 });
  }, boss ? 3 : 2, i, 24000);
  const auSnarl = (boss, i) => auVar(boss ? 'zsB' : 'zs', boss ? 2 : 4, .5, (d, sr) => {
    const f0 = boss ? mr(66, 76) : mr(125, 170);
    bVoice(d, sr, 0, { f0, f1: f0 * mr(.78, .9), dur: mr(.34, .45), jit: .12, shim: .45, fry: .1, br: .55, v0: mpk(['a', 'ae']), v1: mpk(['e', 'a', 'u']), fs: boss ? .78 : 1, att: .12, rat: 30, rd: .45, vol: 1, lp: 3200 });
  }, 3.5, i, 24000);
  const auRoar = i => auVar('zr', 2, 2.4, (d, sr) => {
    bVoice(d, sr, 0, { f0: 42, f1: 34, dur: 2.2, jit: .08, shim: .4, fry: .3, br: .35, v0: 'a', v1: 'o', fs: .68, att: .15, rat: 18, rd: .35, vol: 1, lp: 1500 });
    bVoice(d, sr, .05, { f0: 63, f1: 52, dur: 2, jit: .08, shim: .4, fry: .2, br: .3, v0: 'ae', v1: 'a', fs: .8, att: .15, rat: 22, rd: .35, vol: .55, lp: 1800 });
    bN(d, sr, 0, 2, .25, 'lowpass', 600, 120, .6, true, .1, .5);
  }, 3.5, i, 24000);
  const auScream = i => auVar('zx', 2, 1.3, (d, sr) => {
    bVoice(d, sr, 0, { f0: mr(500, 560), f1: mr(720, 820), dur: 1.2, jit: .04, shim: .25, fry: .04, br: .35, v0: 'ae', v1: 'a', fs: 1.15, att: .1, rat: 9, rd: .3, vol: 1, lp: 4500 });
    bN(d, sr, 0, 1.1, .1, 'bandpass', 2800, 3500, 2);
  }, 2.5, i, 32000);
  // gore: a slap and a thud, wet squelches (noise through a resonance closing fast) and drops landing
  const auFlesh = i => auVar('fl', 4, .35, (d, sr) => {
    bF(d, sr, 0, .0015, .35, .3); bN(d, sr, 0, .06, .55, 'lowpass', 1600, 240, .8, false, .0008); bT(d, sr, 0, .09, .55, mr(115, 145), 55, .001);
    bN(d, sr, .006, mr(.06, .1), .35, 'bandpass', mr(900, 1300), mr(220, 320), mr(5, 8), false, .004);
    if (Math.random() < .6) bDrop(d, sr, mr(.03, .09), mr(700, 1200), .12);
  }, 1.6, i, 32000);
  const auSplat = (head, i) => auVar(head ? 'sph' : 'sp', 3, .8, (d, sr) => {
    bF(d, sr, 0, .002, .6, .6); bT(d, sr, 0, .2, .6, mr(100, 120), 40, .002); bN(d, sr, 0, .18, .55, 'lowpass', 1800, 180, .8, false, .001);
    for (let k = 0; k < 5; k++) bN(d, sr, .02 + k * mr(.025, .06), mr(.05, .1), mr(.2, .32), 'bandpass', mr(500, 1400), mr(180, 400), mr(5, 9), false, .003);
    for (let k = 0; k < 6; k++) bDrop(d, sr, .06 + Math.pow(Math.random(), 1.3) * .5, mr(450, 1300), mr(.04, .09));
    if (head) { bN(d, sr, 0, .02, .5, 'bandpass', 2600, 1600, 2, false, .0004); bM(d, sr, 0, mr(1700, 2100), [[1, 1], [1.62, .6], [2.37, .4]], .05, .25); bT(d, sr, 0, .05, .3, 420, 120); }   // the skull giving
  }, 1.7, i, 32000);
  const auRunover = i => auVar('ro', 2, .7, (d, sr) => {
    bF(d, sr, 0, .004, .8, .5); bT(d, sr, 0, .2, .9, 90, 35, .002); bN(d, sr, 0, .18, .45, 'lowpass', 900, 150, .7);
    for (let k = 0; k < 6; k++) { const at = .02 + k * mr(.015, .04); bN(d, sr, at, .012, mr(.25, .45), 'bandpass', mr(1800, 3200), 1500, 3, false, .0004); bM(d, sr, at, mr(1500, 2600), [[1, 1], [1.7, .4]], .03, .08); }   // bones going
    bN(d, sr, .05, .2, .25, 'bandpass', 600, 220, 6, false, .004); for (let k = 0; k < 3; k++) bDrop(d, sr, mr(.1, .4), mr(500, 1000), .07);
  }, 1.8, i, 32000);
  const auChomp = i => auVar('ch', 3, .35, (d, sr) => {
    bN(d, sr, 0, .05, .5, 'lowpass', 1500, 300, .8); bT(d, sr, 0, .12, .6, 120, 50, .001);
    for (let k = 0; k < 3; k++) bN(d, sr, .025 + k * mr(.006, .014), .01, mr(.3, .45), 'bandpass', mr(2300, 3000), 2000, 3, false, .0004);   // teeth through
    bN(d, sr, .04, .1, .3, 'bandpass', mr(800, 1100), 260, 6, false, .004); bDrop(d, sr, mr(.08, .14), mr(600, 1000), .1);
  }, 1.6, i, 32000);
  // footsteps: a heel strike and a softer toe a moment later, in the character of the surface
  const STV = { asph: 1, tile: 1, grass: .6, sand: .55, snow: .75, packed: .8 };
  const auStepB = (s, i) => auVar('st:' + s, 4, .3, (d, sr) => {
    const j = mr(.9, 1.1), toe = mr(.045, .075);
    const hit = (at, k) => {
      if (s === 'asph') { bF(d, sr, at, .0016, .35 * k, .3); bN(d, sr, at, .045, .5 * k, 'bandpass', (at ? 2200 : 1700) * j, 800, 1.2, false, .001); bN(d, sr, at, .018, .12 * k, 'highpass', 4000, 4000, .7, false, .0005); bT(d, sr, at, .05, .35 * k, 90 * j, 55, .002); }
      else if (s === 'tile') { bF(d, sr, at, .0012, .4 * k, .4); bN(d, sr, at, .025, .55 * k, 'bandpass', 2900 * j, 2200, 2.2, false, .0006); bT(d, sr, at, .04, .32 * k, 160 * j, 110, .002); bN(d, sr, at + .035, .02, .15 * k, 'bandpass', 3500, 3000, 3); }
      else if (s === 'grass') { bN(d, sr, at, .09, .35 * k, 'highpass', 2600 * j, 1800, .6, false, .012); bN(d, sr, at + .02, .06, .25 * k, 'bandpass', 900, 600, 1); bT(d, sr, at, .05, .25 * k, 70, 45, .003); }
      else if (s === 'sand') { bN(d, sr, at, .1, .3 * k, 'bandpass', 1100 * j, 700, .8, false, .02); for (let q = 0; q < 5; q++) bN(d, sr, at + .01 + q * mr(.01, .025), .008, .15 * k, 'bandpass', mr(2000, 3000), 2200, 2); bT(d, sr, at, .05, .2 * k, 70, 45, .004); }
      else { const n = s === 'snow' ? 7 : 4; for (let q = 0; q < n; q++) bN(d, sr, at + q * mr(.008, .016), .012, mr(.25, .5) * k, 'bandpass', mr(1400, 3200), 1200, 2.5); bN(d, sr, at, .08, .25 * k, 'lowpass', 900, 300, .7); bT(d, sr, at, .06, .3 * k, 80, 50, .003); }
    };
    hit(0, 1); hit(toe, mr(.4, .6));
    if (s === 'asph' && Math.random() < .5) bN(d, sr, toe, .07, .06, 'bandpass', 2600, 1600, .8, false, .02);   // a scuff of grit
  }, 0, i);
  // a car horn: two tones from a buzzing diaphragm (rich in harmonics, a little sag as it starts) through a small trumpet
  const auHorn = () => auBake('horn', .62, (d, sr) => {
    for (const [at, du] of [[0, .16], [.24, .32]]) for (const f of [415, 520]) {
      const i0 = Math.floor(at * sr), n = Math.floor((du + .04) * sr); let ph = 0;
      for (let i = 0; i < n && i0 + i < d.length; i++) {
        const t = i / sr; ph += f * (1 - .04 * Math.exp(-t / .02)) / sr; let s = 0;
        for (let h = 1; h < 12; h++) { if (f * h > sr * .45) break; s += Math.sin(TAU * h * ph) / Math.pow(h, .85); }
        d[i0 + i] += s * Math.min(1, t / .012) * (t > du ? Math.max(0, 1 - (t - du) / .03) : 1);
      }
    }
    const z = d.slice(); dFilt(z, 'bandpass', 1900, 1900, .7, sr); dFilt(d, 'highpass', 300, 300, .7, sr); for (let i = 0; i < d.length; i++) d[i] = .5 * d[i] + 1.2 * z[i];
    dFilt(d, 'lowpass', 5000, 5000, .7, sr);
  }, 1.6, 32000);
  // the launchers: a rocket popping out of the tube, its motor catching with a crackle and roaring away; and the hollow
  // "thoonk" of a grenade leaving a fat barrel
  const auLaunch = i => auVar('rk', 2, 1.3, (d, sr) => {
    bF(d, sr, 0, .004, 1, .6); bN(d, sr, 0, .02, .8, 'lowpass', 6000, 2000, .5, false, .0005); bT(d, sr, 0, .25, .8, 90, 40, .002);
    bN(d, sr, .015, 1, .5, 'bandpass', 800, 2800, 1.1, false, .04, .5); bN(d, sr, .015, .9, .35, 'lowpass', 500, 180, .6, true, .03, .4);
    for (let k = 0; k < 26; k++) bN(d, sr, .03 + Math.random() * .8, .004, mr(.1, .3) * (1 - k / 30), 'highpass', 2500, 2500, .7, false, .0003);
  }, 2, i, 32000);
  const auThoonk = i => auVar('th', 2, .5, (d, sr) => {
    bF(d, sr, 0, .003, .9, .5); bT(d, sr, 0, .14, .9, mr(130, 150), 55, .001);
    bN(d, sr, 0, .08, .45, 'lowpass', 1400, 300, .7); bN(d, sr, .002, .12, .5, 'bandpass', mr(280, 340), 260, 9);
    bN(d, sr, .25, .03, .2, 'bandpass', 2400, 1800, 3);
  }, 1.8, i, 32000);
  // bake ahead, one buffer every 80 ms (mostly while you are on the menus, where a few ms do not show), so a shot, a
  // groan or a blast never has to wait for its first bake: the street sounds, the police guns and every gun you own;
  // checked again every few seconds, so a gun you have just bought is ready before you fire it
  function auWarm() {
    if (AU.warming || AU.off) return; const q = [], add = (key, f) => { if (!BK[key]) q.push(f); }, rep = (n, key, f) => { for (let i = 0; i < n; i++) add(key + '#' + i, () => f(i)); };
    for (const id of ['pistol', 'smg'].concat(typeof S === 'object' && S && Array.isArray(S.owned) ? S.owned : [])) if (GUNSND[id]) rep(3, 'g:' + id, i => auGun(id, GUNSND[id], i));
    rep(6, 'zg', i => auGroan(false, i)); rep(4, 'fl', auFlesh); rep(4, 'zs', i => auSnarl(false, i)); rep(4, 'st:asph', i => auStepB('asph', i)); rep(4, 'st:tile', i => auStepB('tile', i));
    rep(3, 'sp', i => auSplat(false, i)); rep(3, 'sph', i => auSplat(true, i)); rep(3, 'brass', auBrass); rep(3, 'ch', auChomp); rep(2, 'boom', i => auBoom(false, i)); rep(2, 'crashL', i => auCrash(false, i));
    rep(2, 'crashH', i => auCrash(true, i)); rep(3, 'glass', auGlass); rep(2, 'ro', auRunover); rep(2, 'zgB', i => auGroan(true, i)); rep(2, 'zsB', i => auSnarl(true, i)); rep(2, 'boomB', i => auBoom(true, i));
    rep(2, 'rk', auLaunch); rep(2, 'th', auThoonk); rep(2, 'zr', auRoar); rep(2, 'zx', auScream); add('horn', auHorn);
    for (const sf of ['grass', 'sand', 'snow', 'packed']) rep(4, 'st:' + sf, i => auStepB(sf, i));
    if (!q.length) return; AU.warming = true;
    const go = () => { const f = q.shift(); if (!f || !AU.rc) { AU.warming = false; return; } try { f(); } catch (e) {} setTimeout(go, 80); }; go();
  }

  /* ---------- guns: each family has its own crack, body, low thump, mechanism and tail ---------- */
  const GUNSND = {   // (g: a level trim so each gun sits as loud as it did)
    pistol: { crack: .7, body: 3200, thump: 150, len: .07, tail: .5, mech: 'slide' },
    dualpist: { crack: .6, body: 3400, thump: 160, len: .06, tail: .45, mech: 'slide' },
    smg: { crack: .55, body: 3800, thump: 180, len: .045, tail: .35, g: .78 },
    goldsmg: { crack: .55, body: 4000, thump: 175, len: .045, tail: .35, g: .9 },
    drum: { crack: .6, body: 3500, thump: 165, len: .05, tail: .4 },
    rifle: { crack: .95, body: 5200, thump: 120, len: .08, tail: .7, snap: true },
    lmg: { crack: .95, body: 4600, thump: 110, len: .09, tail: .75, snap: true },
    minigun: { crack: .5, body: 4800, thump: 140, len: .035, tail: .3, g: .72 },
    revolver: { crack: 1, body: 2600, thump: 95, len: .13, tail: 1, big: true, g: .93 },
    boomrifle: { crack: 1, body: 2400, thump: 80, len: .14, tail: 1, big: true, snap: true },
    sniper: { crack: 1, body: 4200, thump: 70, len: .16, tail: 1.3, big: true, snap: true, mech: 'bolt' },
    shotgun: { crack: .9, body: 1900, thump: 70, len: .16, tail: 1, big: true, mech: 'pump' },
    autoshot: { crack: .85, body: 2100, thump: 80, len: .13, tail: .85, big: true },
    dbarrel: { crack: 1, body: 1600, thump: 60, len: .2, tail: 1.2, big: true, mech: 'break' },
    dragon: { crack: .9, body: 1700, thump: 65, len: .18, tail: 1, big: true, mech: 'pump', fizz: true },
    flak: { crack: 1, body: 1500, thump: 55, len: .2, tail: 1.2, big: true, g: .92 },
    uzi: { crack: .5, body: 4300, thump: 190, len: .04, tail: .3 },
    sawnoff: { crack: 1, body: 1750, thump: 62, len: .19, tail: 1.1, big: true, mech: 'break' },
    carbine: { crack: .9, body: 5000, thump: 125, len: .075, tail: .65, snap: true },
    slug: { crack: 1, body: 1800, thump: 58, len: .17, tail: 1.1, big: true, mech: 'pump', g: .9 },
    dmr: { crack: 1, body: 4500, thump: 78, len: .13, tail: 1.15, big: true, snap: true, mech: 'bolt', g: .93 },
    firerifle: { crack: .9, body: 4800, thump: 115, len: .08, tail: .7, snap: true, fizz: true },
    stormsmg: { crack: .45, body: 4200, thump: 170, len: .04, tail: .3 },
  };
  function gunShot(id, x, y, byPlayer) {
    if (byPlayer && GS && GS.pl) GS.pl.shotT = K.t;   // the police nearby hear it (see stepZombie)
    if (!auOk()) return;
    const t = AU.ctx.currentTime, j = rr(.92, 1.08);
    // rapid guns: keep at most ~25 shots a second each so a phone keeps up
    if (!auGap('g' + id + (byPlayer ? 'p' : x | 0), byPlayer ? .03 : .05)) return;
    if (id === 'nailgun') { const o = auBus(x, y, .1, 1); if (!o) return; auNoise(.04, .5, 'bandpass', 2600, 1800, o, t, 2); auTone('sine', 220 * j, 90, .06, .5, o, t); auNoise(.09, .18, 'highpass', 5000, 7000, o, t + .02, .7); return; }
    if (id === 'crossbow') { const o = auBus(x, y, .12, 1.2); if (!o) return; auTone('triangle', 180 * j, 120, .22, .45, o, t, .001); auTone('sine', 95, 70, .12, .5, o, t); auNoise(.05, .4, 'bandpass', 1400, 600, o, t, 1.5); auNoise(.3, .12, 'bandpass', 2500, 5000, o, t + .02, 2); return; }
    if (id === 'harpoon') { const o = auBus(x, y, .16, 1.3); if (!o) return; auTone('triangle', 120 * j, 70, .3, .5, o, t, .001); auTone('sine', 70, 45, .16, .6, o, t); auNoise(.06, .5, 'bandpass', 900, 400, o, t, 1.5); auNoise(.35, .14, 'bandpass', 1800, 3600, o, t + .03, 2); return; }
    if (id === 'stormsmg') { const o = auBus(x, y, .2, 1.2); if (!o) return; auNoise(.02, .5, 'highpass', rr(2600, 4200), 3000, o, t, .6); auTone('square', rr(90, 150), 60, .025, .12, o, t); auNoise(.03, .4, 'lowpass', 3600 * j, 900, o, t, .6); return; }
    if (id === 'laser') { const o = auBus(x, y, .25, 1.5); if (!o) return; auTone('sawtooth', 2400 * j, 380, .16, .16, o, t, .001); auTone('square', 1200 * j, 240, .12, .08, o, t); auNoise(.05, .4, 'highpass', 3000, 3000, o, t); auTone('sine', 110, 50, .1, .5, o, t); return; }
    if (id === 'plasma') { const o = auBus(x, y, .3, 1.5); if (!o) return; auTone('sawtooth', 300 * j, 90, .25, .22, o, t, .002); auTone('sine', 900 * j, 160, .2, .25, o, t); auNoise(.2, .3, 'bandpass', 1500, 400, o, t, 3); auTone('sine', 80, 40, .2, .6, o, t); return; }
    if (id === 'tesla') { const o = auBus(x, y, .25, 1.5); if (!o) return; for (let i = 0; i < 7; i++) { const dt = i * .018 + Math.random() * .01; auNoise(.025, rr(.3, .6), 'highpass', rr(2000, 5000), 3000, o, t + dt, .6); auTone('square', rr(80, 160), 60, .02, .12, o, t + dt); } auTone('sine', 120, 60, .1, .45, o, t); return; }
    if (id === 'gibray') { const o = auBus(x, y, .35, 2); if (!o) return; const s = auTone('sawtooth', 70 * j, 160, .45, .25, o, t, .01), l = AU.ctx.createOscillator(), lg = AU.ctx.createGain(); l.frequency.value = 22; lg.gain.value = 40; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + .5); auNoise(.35, .25, 'bandpass', 600, 2400, o, t, 2); return; }
    if (id === 'railgun') { const o = auBus(x, y, .7, 3, 2200); if (!o) return; auTone('sine', 3200, 6000, .12, .1, o, t, .002); auNoise(.012, .75, 'highpass', 1500, 1500, o, t + .05, .5); auTone('sine', 90, 30, .4, .9, o, t + .05, .001); auNoise(.6, .5, 'lowpass', 4000, 300, o, t + .05, .7); auTone('sawtooth', 1800, 200, .5, .06, o, t + .05); return; }
    const p = GUNSND[id] || GUNSND.pistol, enemy = !byPlayer;
    const o = auBus(x, y, p.big ? .6 : .45, p.tail + 1.4, p.big ? 2000 : 1600); if (!o) return;
    const v = enemy ? .8 : 1;
    // the shot itself: one baked buffer (blast wave, crack, gas, barrel ring, thump, rolling tail), a touch of pitch spread
    auPlay(auGun(GUNSND[id] ? id : 'pistol', p), o, t, (p.big ? .9 : .82) * (p.g || 1) * v, rr(.96, 1.04));
    if (!byPlayer) return;
    // the gun working: brass falling, a slide, a pump, a bolt or a break-action
    if (p.mech === 'pump') { auNoise(.05, .18, 'bandpass', 1500, 1100, o, t + .3, 2); auNoise(.04, .2, 'bandpass', 2300, 1800, o, t + .42, 2.5); auTone('sine', 260, 180, .04, .15, o, t + .42); }
    else if (p.mech === 'bolt') { auNoise(.03, .2, 'bandpass', 3000, 2600, o, t + .35, 3); auNoise(.07, .12, 'bandpass', 1800, 1400, o, t + .4, 2); auNoise(.03, .22, 'bandpass', 3400, 2800, o, t + .52, 3); }
    else if (p.mech === 'break') { auNoise(.03, .2, 'bandpass', 2200, 1800, o, t + .4, 3); auTone('sine', 300, 200, .05, .1, o, t + .42); }
    if (R() < (p.big ? .7 : .35)) { const b = auBus(x, y, 0, 1, 900); if (b) auPlay(auBrass(), b, t + rr(.25, .45), .05, rr(.95, 1.05)); }   // brass tinkles on the street
  }

  /* ---------- the effects ---------- */
  function SFX(name, o = {}) {
    if (AU_UI[name]) { auUi(name, o); return; }   // menu-safe sounds: their own path (79-ambience.js), also on menus
    if (name === 'shot') { const pl = GS && GS.pl, k = pl && pl.shotT; gunShot(o.id || 'pistol', o.x, o.y, o.p !== false); if (pl) pl.shotT = k; return; }   // a gun by its id (offline tests)
    if (!auOk()) return;
    const c = AU.ctx, t = c.currentTime, x = o.x, y = o.y, v = o.v === undefined ? 1 : o.v;
    const gaps = { flesh: .03, ping: .05, rico: .12, step: .1, splat: .05, crash: .12, coin: .04, groan: .15, snarl: .1, dry: .2, hurt: .08, thud: .08, impact: .05, chomp: .08, thunder: .6, crate: .06, can: .1, sign: .1, debris: .05, glass: .04, supply: .2 };
    if (gaps[name] && !auGap(name, gaps[name])) return;
    let b;
    switch (name) {
      case 'boom': b = auBus(x, y, .9, 5, 2600); if (!b) return; auPlay(auBoom(!!o.big), b, t, 1.3 * v, rr(.94, 1.04)); break;
      case 'flesh': b = auBus(x, y, .08, 1, 900); if (!b) return; auPlay(auFlesh(), b, t, .42 * v, rr(.9, 1.1)); break;   // a bullet into a body
      case 'splat': b = auBus(x, y, .12, 1.5, 1000); if (!b) return; auPlay(auSplat(!!o.head), b, t, .45 * v, rr(.92, 1.08)); break;   // a body coming apart
      case 'ping': b = auBus(x, y, .15, 1, 1000); if (!b) return;   // a round off a car
        auNoise(.02, .4 * v, 'bandpass', 3000, 2400, b, t, 1.5); auRing(rr(1400, 2200), [[1, 1], [1.53, .7], [2.38, .4], [3.1, .25]], .25, .07 * v, b, t); break;
      case 'rico': b = auBus(x, y, .2, 1, 1000); if (!b) return;   // a ricochet off the street: the hit, then the bent slug whining away
        auNoise(.015, .3 * v, 'highpass', 2500, 2500, b, t, .5); { const s = auTone('sine', rr(2600, 3600), rr(1200, 1700), .3, .08 * v, b, t + .01, .002), w = c.createOscillator(), wg = c.createGain(); w.frequency.value = rr(25, 45); wg.gain.value = rr(60, 120); w.connect(wg); wg.connect(s.frequency); w.start(t); w.stop(t + .36); }
        auNoise(.25, .03 * v, 'bandpass', 3000, 1600, b, t + .01, 4); break;
      case 'crash': { b = auBus(x, y, .35, 2.5, 1400); if (!b) return; const k = cl(v, .15, 1);
        auPlay(auCrash(k > .5), b, t, .75 * k, rr(.93, 1.06));
        if (k > .45) auPlay(auGlass(), b, t + .03, .3 * k, rr(.95, 1.05));   // the windows going
        break; }
      case 'runover': b = auBus(x, y, .1, 1.5, 900); if (!b) return; auPlay(auRunover(), b, t, .68 * v, rr(.92, 1.08)); break;   // a body under the wheels: thud, bones, wet
      case 'groan': b = auBus(x, y, .2, 2.5, 800); if (!b) return; auPlay(auGroan(!!o.boss), b, t, (o.boss ? .065 : .085) * v, o.boss ? rr(.92, 1.05) : rr(.85, 1.15)); break;
      case 'snarl': b = auBus(x, y, .12, 1.5, 700); if (!b) return; auPlay(auSnarl(!!o.boss), b, t, .075 * v, rr(.9, 1.1)); break;
      case 'roar': b = auBus(x, y, .6, 4, 3000); if (!b) return; auPlay(auRoar(), b, t, .16 * v, rr(.95, 1.04)); break;
      case 'scream': b = auBus(x, y, .5, 2.5, 1600); if (!b) return; auPlay(auScream(), b, t, .14 * v, rr(.95, 1.05)); break;
      case 'horde': b = auBus(undefined, undefined, .6, 4); if (!b) return; for (let i = 0; i < 6; i++) auPlay(auGroan(false), b, t + i * .14, .038 * v, rr(.75, 1.15)); break;
      case 'spit': b = auBus(x, y, .15, 1.5, 900); if (!b) return; auNoise(.25, .35 * v, 'bandpass', 500, 1800, b, t, 2); auNoise(.12, .25 * v, 'lowpass', 900, 200, b, t + .2, .8); auTone('sine', 300, 120, .1, .2 * v, b, t + .18); break;
      case 'sizzle': b = auBus(x, y, .1, 1.2, 800); if (!b) return; auNoise(.6, .2 * v, 'highpass', 3000, 6000, b, t, .7); break;
      case 'chomp': b = auBus(x, y, .08, 1, 700); if (!b) return; auPlay(auChomp(), b, t, .48 * v, rr(.92, 1.08)); break;   // teeth into you
      case 'hurt': b = auBus(undefined, undefined, .05, 1); if (!b) return;   // you take a hit
        auTone('sine', 110, 45, .14, .7 * v, b, t, .001); auNoise(.08, .35 * v, 'lowpass', 1200, 250, b, t, .8); break;
      case 'die': b = auBus(undefined, undefined, .5, 4); if (!b) return;
        auTone('sine', 80, 25, 1.4, .9, b, t, .003); auNoise(1.6, .4, 'lowpass', 900, 60, b, t, .6, true); auTone('sine', 1000, 1000, 2.4, .03, b, t + .5, .3); break;
      case 'step': b = auBus(undefined, undefined, 0, .6); if (!b) return; auStep(b, t, v); break;   // your shoes on whatever is underfoot
      case 'dry': b = auBus(undefined, undefined, 0, .6); if (!b) return; auNoise(.012, .3, 'highpass', 3000, 3000, b, t, .7); auNoise(.02, .15, 'bandpass', 1800, 1500, b, t + .05, 3); break;
      case 'launch': b = auBus(x, y, .5, 3, 1800); if (!b) return; auPlay(auLaunch(), b, t, .85 * v, rr(.95, 1.05)); break;   // a rocket leaving the tube
      case 'thoonk': b = auBus(x, y, .3, 2, 1400); if (!b) return; auPlay(auThoonk(), b, t, .7 * v, rr(.94, 1.06)); break;   // a grenade launcher's pop
      case 'throw': b = auBus(undefined, undefined, 0, 1); if (!b) return; auRing(3100, [[1, 1], [1.7, .5]], .12, .05, b, t); auNoise(.25, .2, 'bandpass', 500, 1500, b, t + .08, 1.2); break;
      case 'vortex': b = auBus(x, y, .6, 3, 2000); if (!b) return; { const s = auTone('sawtooth', 40, 25, 1.6, .4 * v, b, t, .1); auNoise(1.6, .5 * v, 'bandpass', 3000, 200, b, t, 1.5); s.detune.value = 0; } break;
      case 'flameOn': b = auBus(undefined, undefined, .1, 1); if (!b) return;   // the pilot catching: a click, a hiss and the whump of the gas lighting
        auNoise(.06, .4, 'bandpass', 2000, 900, b, t, 1.5); auTone('sine', 160, 80, .08, .2, b, t); auNoise(.22, .22, 'lowpass', 250, 1400, b, t + .02, .8, true, .03); break;
      case 'coin': b = auBus(undefined, undefined, .06, 1.2); if (!b) return;   // coins and notes into your pocket
        auRing(2793 * rr(.97, 1.03), [[1, 1], [1.43, .55], [2.06, .35], [2.92, .2]], .35, .07 * v, b, t); auRing(3520 * rr(.97, 1.03), [[1, .8], [1.51, .4], [2.2, .25]], .3, .05 * v, b, t + .06); auNoise(.04, .06 * v, 'bandpass', 5000, 4000, b, t, 2); break;
      case 'medkit': b = auBus(undefined, undefined, .05, 1.5); if (!b) return;   // a zip, a snap, the hiss of a shot
        for (let i = 0; i < 9; i++) auNoise(.012, .14, 'bandpass', 3400 + i * 80, 3000, b, t + i * .016, 4); auNoise(.015, .3, 'bandpass', 1800, 1500, b, t + .2, 3); auNoise(.35, .12, 'highpass', 4500, 7000, b, t + .28, .7); break;
      case 'armor': b = auBus(undefined, undefined, .05, 1.2); if (!b) return;   // velcro straps and a buckle
        for (let i = 0; i < 14; i++) auNoise(.01, rr(.08, .18), 'highpass', 2500, 2500, b, t + i * .014 + Math.random() * .006, .7); auNoise(.02, .3, 'bandpass', 2200, 1900, b, t + .26, 3); auTone('sine', 900, 700, .03, .08, b, t + .26); break;
      case 'gun': b = auBus(undefined, undefined, .08, 1.2); if (!b) return;   // picking up a gun: a slide racked back and forward
        auNoise(.06, .2, 'bandpass', 1600, 1200, b, t, 2); auNoise(.03, .35, 'bandpass', 3000, 2500, b, t + .07, 3); auNoise(.025, .35, 'bandpass', 2600, 2200, b, t + .2, 3); auTone('sine', 240, 170, .05, .2, b, t + .2); break;
      case 'doorOpen': b = auBus(undefined, undefined, .08, 1.2); if (!b) return; auNoise(.02, .35, 'bandpass', 2600, 2200, b, t, 3); auTone('sine', 700, 600, .03, .08, b, t); auNoise(.25, .06, 'bandpass', 900, 1400, b, t + .05, 8); break;
      case 'doorShut': b = auBus(undefined, undefined, .12, 1.2); if (!b) return; auTone('sine', 110, 55, .16, .7, b, t, .002); auNoise(.1, .4, 'lowpass', 900, 200, b, t, .7); auNoise(.02, .25, 'bandpass', 2400, 2000, b, t + .015, 3); break;
      case 'honk': b = auBus(x, y, .2, 1.5, 1600); if (!b) return; auPlay(auHorn(), b, t, .08 * v, rr(.97, 1.03)); break;
      case 'bell': { b = auBus(undefined, undefined, .5, 4); if (!b) return; const f = o.f || 392;   // a church bell: struck, inharmonic, long
        auRing(f, [[.5, .6], [1, 1], [1.19, .55], [1.5, .45], [2, .4], [2.52, .25], [3, .2], [4.1, .12]], 2.6, .07 * v, b, t);
        if (o.n > 1) auRing(f * 1.335, [[.5, .5], [1, 1], [1.19, .5], [1.5, .4], [2, .35], [3, .2]], 2.2, .06 * v, b, t + .45); break; }
      case 'kaching': b = auBus(undefined, undefined, .2, 2); if (!b) return;   // a cash register
        for (let i = 0; i < 6; i++) auNoise(.02, .12, 'bandpass', rr(1500, 3000), 1500, b, t + i * .02, 3); auRing(2100, [[1, 1], [2.76, .4], [5.4, .2]], 1, .09, b, t + .14); auRing(2640, [[1, .8], [2.76, .35]], .9, .07, b, t + .2); break;
      case 'radio': b = auBus(undefined, undefined, .05, 1.5); if (!b) return;   // a dead cop's radio: squelch, garble, squelch
        auNoise(.08, .25, 'bandpass', 2500, 2500, b, t, 1.5); for (let i = 0; i < 6; i++) auTone('square', rr(220, 420), rr(200, 400), .05, .04, b, t + .1 + i * .06); auNoise(.1, .2, 'bandpass', 2000, 3000, b, t + .5, 1.5);
        { const s = auTone('sine', 700, 1400, .28, .12, b, t + .65, .01); } break;
      case 'spray': b = auBus(undefined, undefined, .1, 2); if (!b) return;   // a spray can: the rattle, then the hiss
        for (let i = 0; i < 6; i++) auRing(rr(2400, 3200), [[1, 1], [1.6, .4]], .05, .06, b, t + i * .07); auNoise(1, .25, 'highpass', 4000, 3500, b, t + .45, .7, false, .05); break;
      case 'jet': b = auBus(undefined, undefined, .5, 4); if (!b) return;   // a jet screaming over
        { const f = auNoise(2.6, .5, 'bandpass', 400, 2600, b, t, .8, false, 1.2); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 1.3); f.frequency.exponentialRampToValueAtTime(500, t + 2.6); auNoise(2.6, .3, 'lowpass', 300, 120, b, t, .6, true, 1.2); } break;
      case 'whoosh': b = auBus(undefined, undefined, .2, 1.5); if (!b) return; auNoise(.6, .3 * v, 'bandpass', 300, 2400, b, t, 1.4, false, .2); auTone('sine', 60, 40, .6, .3 * v, b, t + .3, .02); break;
      case 'click': b = auBus(undefined, undefined, 0, .5); if (!b) return; auNoise(.012, .3, 'bandpass', 3200, 3000, b, t, 2.5); auTone('sine', 1800, 1500, .015, .05, b, t); break;
      case 'clack': b = auBus(undefined, undefined, 0, .6); if (!b) return; auNoise(.02, .3, 'bandpass', 2200, 1800, b, t, 3); auNoise(.02, .25, 'bandpass', 3200, 2800, b, t + .06, 3); break;
      case 'thunder': { const k = cl(o.k === undefined ? .5 : +o.k || 0, 0, 1), t0 = t + (1 - k) * 1.4; b = auBus(undefined, undefined, .6, 9); if (!b) return;   // a crack (when close), then a long rolling rumble
        if (k > .4) { auNoise(.035, .9 * k, 'highpass', 1800, 1100, b, t0, .6); auNoise(.14, .6 * k, 'lowpass', 7000, 900, b, t0 + .01, .6); for (let i = 0; i < 6; i++) auNoise(.015, rr(.15, .45) * k, 'bandpass', rr(2000, 6000), 1500, b, t0 + rr(0, .3), 1.5); }
        const far = .35 + .65 * k; for (let i = 0; i < 4; i++) auNoise(rr(1.6, 3), rr(.4, .65) * far, 'lowpass', 220 + 260 * k - i * 30, 45, b, t0 + .06 + i * rr(.35, .9), .8, true, rr(.06, .45));
        auTone('sine', 52, 24, 2.6, .45 * far, b, t0 + .05, .06); break; }
      case 'crate': { b = auBus(x, y, .25, 2, 1200); if (!b) return; const j = rr(.9, 1.1);   // a wooden crate smashing: a thud, boards cracking, planks clattering down
        auTone('sine', 150 * j, 70, .12, .7 * v, b, t, .002); auNoise(.06, .55 * v, 'bandpass', 900 * j, 500, b, t, 1.5);
        for (let i = 0; i < 5; i++) auNoise(.035, rr(.25, .45) * v, 'bandpass', rr(450, 1400), rr(300, 900), b, t + rr(0, .05), rr(3, 6));
        for (let i = 0; i < 4; i++) auNoise(.012, rr(.2, .35) * v, 'highpass', 2500, 2500, b, t + rr(0, .08), .8);
        for (let i = 0; i < 6; i++) auNoise(.025, rr(.08, .18) * v, 'bandpass', rr(700, 1600), 500, b, t + .12 + i * rr(.05, .1), 5); break; }
      case 'can': { b = auBus(x, y, .25, 3, 1200); if (!b) return;   // a metal trash can knocked over: the clang, the lid, then rolling
        auRing(rr(320, 380), [[1, 1], [1.48, .7], [2.13, .5], [2.9, .35], [4.1, .2]], .6, .11 * v, b, t); auNoise(.04, .5 * v, 'bandpass', 2200, 1400, b, t, 1.5); auTone('sine', 120, 60, .12, .45 * v, b, t);
        auRing(rr(900, 1100), [[1, 1], [1.6, .6], [2.7, .3]], .8, .05 * v, b, t + .18);
        for (let i = 0; i < 8; i++) { const at = t + .3 + i * .13 * (1 + i * .04), k = 1 - i / 9; auNoise(.08, .16 * k * v, 'bandpass', rr(500, 800), 450, b, at, 4); auRing(rr(300, 360), [[1, 1], [2.1, .4]], .15, .03 * k * v, b, at); }
        break; }
      case 'sign': { b = auBus(x, y, .3, 2.5, 1200); if (!b) return;   // a street sign: the pole groans as it bends, then snaps and rings
        auRes('sawtooth', rr(55, 70), 38, .45, .12 * v, 700, 1100, 9, b, t, .05); auRes('square', rr(90, 110), 70, .4, .04 * v, 1500, 1800, 7, b, t + .05, .08);
        auNoise(.02, .6 * v, 'highpass', 2000, 2000, b, t + .36, .7); auRing(rr(600, 800), [[1, 1], [1.7, .6], [2.6, .4], [3.9, .2]], .8, .09 * v, b, t + .36); auTone('sine', 200, 90, .1, .4 * v, b, t + .36); break; }
      case 'debris': { b = auBus(x, y, .2, 2, 1000); if (!b) return;   // bricks and rubble kicked
        auNoise(.15, .4 * v, 'lowpass', 900, 200, b, t, .7, true);
        for (let i = 0; i < 10; i++) auNoise(rr(.01, .03), rr(.12, .3) * v, 'bandpass', rr(600, 2600), rr(400, 1500), b, t + rr(0, .35) * (i / 10 + .2), rr(2, 5));
        for (let i = 0; i < 3; i++) auTone('sine', rr(180, 260), 90, .06, .25 * v, b, t + rr(0, .15)); break; }
      case 'glass': b = auBus(x, y, .3, 2.5, 1200); if (!b) return; auPlay(auGlass(), b, t, .55 * v, rr(.94, 1.06)); break;   // glass breaking: the burst, then shards tinkling down
      case 'supply': { b = auBus(x, y, .4, 3, 1600); if (!b) return;   // a supply drop landing: a thump and a rattle
        auTone('sine', 75, 30, .35, .9 * v, b, t, .002); auNoise(.3, .55 * v, 'lowpass', 1200, 120, b, t, .7, true); auNoise(.05, .4 * v, 'bandpass', 600, 300, b, t, 1.5);
        for (let i = 0; i < 7; i++) auRing(rr(1200, 2400), [[1, 1], [1.5, .5], [2.3, .3]], .12, .04 * v, b, t + .06 + i * rr(.03, .06));
        for (let i = 0; i < 5; i++) auNoise(.02, rr(.1, .2) * v, 'bandpass', rr(1500, 3000), 1200, b, t + .05 + rr(0, .3), 3);
        auNoise(.6, .08 * v, 'bandpass', 1200, 400, b, t + .1, .8); break; }
    }
  }
  // a resonant tone: an oscillator through a sweeping band (bending metal, creaks)
  function auRes(type, f0, f1, dur, vol, b0, b1, q, out, t, att = .01) {
    const c = AU.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + dur);
    f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(b0, t); f.frequency.exponentialRampToValueAtTime(b1, t + dur);
    auEnv(g, t, att, vol, dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + att + dur + .05); return o;
  }
  // footsteps by surface: asphalt (roads, lots, the gas station), concrete or tiles (sidewalks, plazas), grass, snow, sand;
  // each a baked heel-and-toe; hard ground splashes a little in the rain
  function auStep(b, t, v) {
    const pl = GS && GS.pl, ti = pl ? tileAt(pl.x, pl.y) : ROAD, d = city && city.dist;
    const s = d === 'snow' ? (ti === GRASS ? 'snow' : 'packed') : ti === GRASS ? (d === 'beach' || d === 'desert' ? 'sand' : 'grass') : ti === WALK || ti === PLAZA ? 'tile' : 'asph';
    auPlay(auStepB(s), b, t, .17 * STV[s] * v * rr(.85, 1.1), rr(.92, 1.08));
    if (GS && GS.wx === 'rain' && s !== 'grass' && s !== 'snow') auNoise(.07, .05 * v, 'highpass', 3500, 5000, b, t + .01, .7);
  }
  // a dead throat (used by the groans out in the city too, 79-ambience.js): one of the baked groans, pitched to f0
  // (a bigger zombie is lower and darker); returns its buffer source
  function zVoice(out, t, f0, dur, vol, rough, form, trem = 0) {
    const boss = f0 < 56;
    return auPlay(auGroan(boss), out, t, vol * .6, cl(f0 / (boss ? 48 : 84), .7, 1.4));
  }

  /* ---------- the loops: your engine, your tires, a dead cop's siren, a spinning minigun, the flamethrower, your heart ---------- */
  let auL = null;
  const AU_LG = ['eg', 'tg', 'qg', 'sg', 'mg', 'fg', 'hg', 'ig', 'rg', 'wg'];
  function auLoops(dt) {
    if (AU.rc && performance.now() > (AU.warmT || 0)) { AU.warmT = performance.now() + 4000; auWarm(); }   // anything new to bake ahead?
    if (!auOk() || !GS) { if (auL) for (const k of AU_LG) auL[k].gain.value = 0; ambQuiet(); return; }
    ambStep(dt);   // wind, leaves, rain, hum, lamp buzz and the far one-shots (79-ambience.js)
    const c = AU.ctx, now = c.currentTime;
    if (!auL) {
      const src = (buf, f, q, type = 'bandpass') => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(AU.fx); s.start(); return { fl, g }; };
      // the engine, modelled on a real one: the exhaust pulse train (a custom wave whose harmonics follow the crank and the
      // cylinder firing), each firing stroke as a throb (amplitude modulation at the firing rate), two exhaust-pipe resonances,
      // intake roar (noise pulsed by the same strokes), a low block rumble, and road and wind noise that grow with speed
      const N = 32, re = new Float32Array(N), im = new Float32Array(N);
      for (let n = 1; n < N; n++) im[n] = (n % 4 === 0 ? 1 : n % 2 === 0 ? .62 : .34) / Math.pow(n, .78) * (1 + .25 * Math.sin(n * 1.7));   // uneven cylinders: a lumpy, real-engine spectrum
      const e1 = c.createOscillator(), e2 = c.createOscillator(), ws = c.createWaveShaper(), lp = c.createBiquadFilter(), eg = c.createGain(), r = src(AU.brown, 140, .7, 'lowpass');
      e1.setPeriodicWave(c.createPeriodicWave(re, im)); e2.type = 'triangle'; ws.curve = AU.soft; lp.type = 'lowpass'; lp.Q.value = 1.2; eg.gain.value = 0;
      const e2g = c.createGain(), thb = c.createGain(); e2g.gain.value = .5; thb.gain.value = .7;   // e2: the crank's sub thump; thb: the throb (gain swung by the firing)
      const am = c.createOscillator(), amg = c.createGain(); am.type = 'sine'; amg.gain.value = .3; am.connect(amg); amg.connect(thb.gain);
      e1.connect(ws); e2.connect(e2g); e2g.connect(ws); ws.connect(thb); thb.connect(lp);
      const pf1 = c.createBiquadFilter(), pf2 = c.createBiquadFilter(), pg = c.createGain(); pf1.type = pf2.type = 'bandpass'; pf1.Q.value = 2.2; pf2.Q.value = 3; pg.gain.value = .9;   // the exhaust pipe
      thb.connect(pf1); thb.connect(pf2); pf1.connect(pg); pf2.connect(pg); pg.connect(eg); lp.connect(eg); eg.connect(AU.fx); e1.start(); e2.start(); am.start();
      const it = src(AU.white, 1800, 1.4), itg = c.createGain(); itg.gain.value = .6; it.g.disconnect(); it.g.connect(itg); itg.connect(AU.fx); amg.connect(itg.gain);   // intake roar, pulsed
      const rd = src(AU.brown, 380, .8, 'lowpass'), wd = src(AU.white, 2600, .6);   // tyres on the road, wind
      const t = src(AU.white, 1400, 5);   // tires: the hiss of rubber sliding
      // ...and the squeal: rubber sticking and slipping, a rough tone that wavers in pitch, through the tire's own resonance
      const qo = c.createOscillator(), qf = c.createBiquadFilter(), qg = c.createGain(); qo.type = 'sawtooth'; qo.frequency.value = 800; qf.type = 'bandpass'; qf.frequency.value = 1500; qf.Q.value = 2.5; qg.gain.value = 0; qo.connect(qf); qf.connect(qg); qg.connect(AU.fx); qo.start();
      // the siren: a wailing tone with a hard edge through a horn-like band, panned to the car
      const s1 = c.createOscillator(), s2 = c.createOscillator(), sws = c.createWaveShaper(), sbp = c.createBiquadFilter(), sg = c.createGain(), sp = c.createStereoPanner ? c.createStereoPanner() : null;
      s1.type = 'sawtooth'; s2.type = 'square'; sws.curve = AU.soft; sbp.type = 'bandpass'; sbp.frequency.value = 1500; sbp.Q.value = .7; sg.gain.value = 0;
      const s2g = c.createGain(); s2g.gain.value = .3; s1.connect(sws); s2.connect(s2g); s2g.connect(sws); sws.connect(sbp); sbp.connect(sg); if (sp) { sg.connect(sp); sp.connect(AU.fx); } else sg.connect(AU.fx); s1.start(); s2.start();
      const ss = c.createGain(); ss.gain.value = .25; sg.connect(ss); ss.connect(AU.verbIn);
      const mo = c.createOscillator(), mg = c.createGain(); mo.type = 'sawtooth'; mg.gain.value = 0; const mlp = c.createBiquadFilter(); mlp.type = 'bandpass'; mlp.Q.value = 3; mo.connect(mlp); mlp.connect(mg); mg.connect(AU.fx); mo.start();   // minigun motor
      const f = src(AU.white, 900, .5, 'lowpass'), fr = src(AU.brown, 300, .7, 'lowpass');   // flamethrower roar
      const h = c.createOscillator(), hg = c.createGain(); h.type = 'sine'; h.frequency.value = 52; hg.gain.value = 0; h.connect(hg); hg.connect(AU.fx); h.start();   // heartbeat (gated)
      auL = { e1, e2, lp, eg, r, t, tg: t.g, qo, qf, qg, am, pf1, pf2, it, ig: it.g, rd, rg: rd.g, wd, wg: wd.g, shiftT: 0, popT: 0, s1, s2, sg, sp, sbp, mo, mlp, mg, f, fr, fg: f.g, h, hg, rpm: 900, gear: 1, lastV: 0, step: 0, beat: 0 };
    }
    const L = auL, pl = GS.pl, car = pl.car, alive = !pl.dead;
    // the engine and the gears: rpm climbs through each gear and drops when it shifts up
    if (car && alive) {
      const sp = Math.abs(car.v), k = cl(sp / car.d.maxV, 0, 1.2), acc = (sp - L.lastV) / Math.max(dt, .001); L.lastV = sp;
      const gears = [0, .16, .34, .55, .78, 1.25]; let g = 1; while (g < 5 && k > gears[g]) g++;
      const inG = cl((k - gears[g - 1]) / (gears[g] - gears[g - 1]), 0, 1), thr = cl(acc / 250, 0, 1);
      const rpm = 850 + (sp < 8 ? 0 : 1300 + inG * 4200 + (g === 1 ? 0 : 300)) + thr * 500, big = car.d.len > 70 ? .8 : car.type === 'sports' ? 1.25 : 1;
      if (g > (L.gear || 1) && sp > 40) { L.shiftT = .14; L.rpm *= .8; }   // shifting up: the revs fall and the power cuts for a moment
      L.gear = g; L.shiftT = Math.max(0, L.shiftT - dt);
      L.rpm += (rpm - L.rpm) * Math.min(1, dt * (rpm < L.rpm ? 14 : 7));
      const idle = sp < 8 ? 1 : 0, jit = 1 + (Math.random() - .5) * (idle ? .05 : .012);   // a lumpy idle, a steadier run
      const crank = L.rpm / 60 * big * jit, fire = crank * 4;   // a V8: four firings per turn of the crank
      L.e1.frequency.setTargetAtTime(crank, now, .03); L.e2.frequency.setTargetAtTime(crank / 2, now, .03); L.am.frequency.setTargetAtTime(fire / 4, now, .03);
      L.lp.frequency.setTargetAtTime(260 + thr * 1100 + L.rpm * .22, now, .05);
      L.pf1.frequency.setTargetAtTime(110 + L.rpm * .035 * big, now, .06); L.pf2.frequency.setTargetAtTime(420 + L.rpm * .09 * big, now, .06);
      const cut = L.shiftT > 0 ? .45 : 1, load = .45 + thr * .55;
      L.eg.gain.setTargetAtTime((.045 + thr * .05 + k * .03) * cut, now, .05); L.r.g.gain.setTargetAtTime(.12 + k * .22, now, .1); L.r.fl.frequency.setTargetAtTime(90 + k * 180, now, .1);
      L.ig.gain.setTargetAtTime(thr * k * .05 * cut * load, now, .06); L.it.fl.frequency.setTargetAtTime(1200 + L.rpm * .2, now, .08);
      L.rg.gain.setTargetAtTime(Math.min(1, sp / 500) * .1, now, .15); L.wg.gain.setTargetAtTime(Math.pow(Math.min(1, sp / 700), 2) * .045, now, .2);
      // off the throttle at high revs: the exhaust crackles
      L.popT -= dt; if (acc < -150 && L.rpm > 2800 && L.popT <= 0) { L.popT = .05 + Math.random() * .16; auNoise(.03, .05 + Math.random() * .05, 'bandpass', 700 + Math.random() * 900, 300, AU.fx, now + Math.random() * .03, 1.2); }
      // tires: a hiss and a wavering squeal while skidding or braking hard at speed (higher and harder the faster you go)
      const sq = (car.skidT && K.t - car.skidT < .12 ? 1 : 0) * cl(sp / 300, 0, 1);
      L.t.fl.frequency.setTargetAtTime(1100 + Math.sin(K.t * 31) * 180, now, .02); L.tg.gain.setTargetAtTime(sq * .06, now, .04);
      if (sq) { const qf = (620 + Math.min(sp, 600) * .45) * (1 + (Math.random() - .5) * .07 + .03 * Math.sin(K.t * 47)); L.qo.frequency.setTargetAtTime(qf, now, .012); L.qf.frequency.setTargetAtTime(qf * 1.9, now, .03); }
      L.qg.gain.setTargetAtTime(sq * .035, now, sq ? .03 : .05);
    } else { for (const k of ['eg', 'ig', 'rg', 'wg']) L[k].gain.setTargetAtTime(0, now, .1); L.r.g.gain.setTargetAtTime(0, now, .1); L.tg.gain.setTargetAtTime(0, now, .05); L.qg.gain.setTargetAtTime(0, now, .05); L.rpm = 900; L.lastV = 0; L.gear = 1; }
    // the nearest hunting cop car's siren: a slow wail, a fast yelp when it is close
    let cop = null, cd = 1100; const me = car || pl;
    if (GS.stars > 0) for (const q of GS.cars) if (q.ai === 'police' && !q.dead && q.siren !== false) { const d = hyp(q.x - me.x, q.y - me.y); if (d < cd) { cd = d; cop = q; } }
    if (cop && alive) {
      const yelp = cd < 300, ph = yelp ? (K.t * 3.2) % 1 : (K.t / 2.4) % 1, s = yelp ? ph : (ph < .5 ? ph * 2 : 2 - ph * 2);
      const f = 640 + s * 760; L.s1.frequency.setTargetAtTime(f, now, .03); L.s2.frequency.setTargetAtTime(f * 1.004, now, .03);
      L.sg.gain.setTargetAtTime(.05 * Math.pow(1 - cd / 1100, 1.3), now, .15);
      if (L.sp) { const yaw = X ? X.cam.yaw : -Math.PI / 2; L.sp.pan.setTargetAtTime(cl(((cop.x - GS.cam.x) * -Math.sin(yaw) + (cop.y - GS.cam.y) * Math.cos(yaw)) / 700, -.7, .7), now, .1); }
    } else L.sg.gain.setTargetAtTime(0, now, .2);
    // the minigun's motor whine with the barrel spin
    const sp2 = pl.weapon === 'minigun' && !car ? pl.spin || 0 : 0;
    L.mo.frequency.setTargetAtTime(60 + sp2 * 220, now, .05); L.mlp.frequency.setTargetAtTime(400 + sp2 * 1400, now, .05); L.mg.gain.setTargetAtTime(sp2 * .04, now, .05);
    // the flamethrower: a roar while it pours, with the fuel crackling as it burns
    const fl = alive && GS.flameAt && K.t - GS.flameAt < .1 ? 1 : 0;
    L.fg.gain.setTargetAtTime(fl * .22, now, .06); L.fr.g.gain.setTargetAtTime(fl * .35, now, .06); L.f.fl.frequency.setTargetAtTime(700 + Math.random() * 600, now, .03);
    if (fl && Math.random() < dt * 22) auNoise(.005, .03 + Math.random() * .05, 'highpass', 2200 + Math.random() * 2500, 2500, AU.fx, now + Math.random() * .02, .7, false, .0005);
    // your footsteps on the street
    if (!car && alive && pl.moving) { const st = Math.floor((pl.ph || 0) / Math.PI); if (st !== L.step) { L.step = st; SFX('step'); } }
    // your heart pounding when you are close to dying
    const low = alive && pl.hp < pl.max * .3; L.beat -= dt;
    if (low && L.beat <= 0) { const r = .55 + pl.hp / pl.max; L.beat = r; for (const at of [0, .16]) { L.hg.gain.setValueAtTime(.0001, now + at); L.hg.gain.exponentialRampToValueAtTime(at ? .12 : .18, now + at + .015); L.hg.gain.exponentialRampToValueAtTime(.0001, now + at + .14); } }
  }
  function auStop() { ambQuiet(); if (auL) for (const k of AU_LG) { try { auL[k].gain.cancelScheduledValues(0); auL[k].gain.value = 0; } catch (e) {} } if (auL) auL.r.g.gain.value = auL.fr.g.gain.value = 0; }
