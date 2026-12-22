  /* ---------- richer sounds, built from layered tones and filtered noise ---------- */
  // everything goes through K.master, so the mute button and pausing still silence it
  let NB = null;
  function sNoise(t, dur, type, f, q, vol, f2) {
    const ac = K.ac; if (!ac || !K.master) return;
    if (!NB) { NB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain(), t0 = ac.currentTime + t;
    s.buffer = NB; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur); fl.Q.value = q;
    gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(vol, t0 + .004); gn.gain.exponentialRampToValueAtTime(.0005, t0 + dur);
    s.connect(fl); fl.connect(gn); gn.connect(K.master); s.start(t0); s.stop(t0 + dur + .05);
  }
  function sTone(t, f, f2, dur, type, vol, att) {
    const ac = K.ac; if (!ac || !K.master) return;
    const o = ac.createOscillator(), gn = ac.createGain(), t0 = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(vol, t0 + (att || .005)); gn.gain.exponentialRampToValueAtTime(.0005, t0 + dur);
    o.connect(gn); gn.connect(K.master); o.start(t0); o.stop(t0 + dur + .05);
  }
  // a wooden piece landing on the board
  function sClack(w = 1) { sNoise(0, .05, 'bandpass', 2300, 3, .22 * w); sTone(0, 230, 110, .08, 'sine', .16 * w); sTone(0, 1250, 900, .03, 'triangle', .04 * w); }
  // a take: the clack, a crack and a low thud
  function sCapture(v) { sClack(1.2); sNoise(0, .12, 'highpass', 2800, .7, .16); sTone(0, 130, 45, .2, 'sine', .18 + v * .01); sNoise(.01, .2, 'bandpass', 900, 1.5, .1, 300); }
  function sWhoosh(d = .2, vol = .05) { sNoise(0, d + .08, 'bandpass', 500, 1.2, vol, 2600); }
  function sBoom(big) { sTone(0, 85, 30, big ? .8 : .5, 'sine', .3); sNoise(0, big ? .7 : .4, 'lowpass', 900, .7, .25, 120); }
  // a bell: three partials that ring out
  function sBell(base, steps, gap = .07, vol = .07) { steps.forEach((st, i) => { const f = base * Math.pow(2, st / 12); for (const [m, a, d] of [[1, 1, .9], [2.76, .35, .5], [5.4, .15, .3]]) sTone(i * gap, f * m, 0, d, 'sine', vol * a, .004); }); }
  function sAlarm() { sTone(0, 880, 0, .12, 'square', .045); sTone(.11, 660, 0, .16, 'square', .045); sNoise(0, .18, 'highpass', 4000, .5, .05); }
  function sClick() { sNoise(0, .015, 'bandpass', 4200, 6, .18); sTone(0, 2400, 1800, .02, 'square', .02); }
  function sGun() { sNoise(0, .09, 'highpass', 900, .6, .55); sTone(0, 170, 40, .16, 'sine', .4); sNoise(.03, .35, 'bandpass', 2400, .8, .09, 700); }
  function sShatter() { sNoise(0, .45, 'highpass', 4500, .6, .2); for (let i = 0; i < 9; i++) sTone(i * .025, 2200 + R() * 3000, 0, .12, 'triangle', .035); }
  function sThump(v = .35) { sTone(0, 62, 38, .28, 'sine', v); sNoise(0, .06, 'lowpass', 300, .7, .12); }
  function sRise(d = .6) { sTone(0, 180, 900, d, 'sawtooth', .025, d * .8); sNoise(0, d, 'bandpass', 400, 2, .04, 3000); }
