  /* ================= sound: realistic, synthesised at run time (no samples, no licences) ================= */
  // Game sounds go through the kit's K.master (silent on menus, when paused and when muted), via AU.sfxV (the SFX volume,
  // S.set.vSfx); ambience, music, the menu sound path and the volume settings live in 79-ambience.js. Each sound gets its own
  // little bus: panned left/right by where it is on screen, quieter and duller with distance, with some of it sent into
  // a generated street reverb (a short room plus slap-back echoes off the buildings), so shots and blasts ring out.
  const AU = { ctx: null, fx: null, verb: null, last: {}, live: 0, off: false };
  function auInit() {
    if (AU.ctx) return true;
    const c = K.ac; if (!c || !K.master) return false;
    AU.ctx = c; const sr = c.sampleRate;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .18;
    AU.sfxV = c.createGain(); AU.sfxV.gain.value = auV('vSfx'); comp.connect(AU.sfxV); AU.sfxV.connect(K.master);   // the SFX volume
    AU.ambV = c.createGain(); AU.ambV.gain.value = auV('vAmb') * AMB_LVL; AU.ambV.connect(K.master);                   // the ambience volume (79-ambience.js)
    AU.fx = c.createGain(); AU.fx.gain.value = .9; AU.fx.connect(comp);
    // white noise, and brown noise (deep rumble) for blasts and engines
    const mk = (len, f) => { const b = c.createBuffer(1, len, sr), d = b.getChannelData(0); f(d); return b; };
    AU.white = mk(sr * 2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    AU.brown = mk(sr * 2, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
    // the street: a short diffuse tail and three echoes off the buildings
    const ir = c.createBuffer(2, Math.floor(sr * 2.4), sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t / 2.4, 5) * .45 * Math.min(1, t / .008); }
      for (const [at, a] of [[.07 + ch * .018, .55], [.19 + ch * .025, .35], [.41 - ch * .03, .2]]) { const i0 = Math.floor(at * sr); for (let i = 0; i < 900; i++) d[i0 + i] += (Math.random() * 2 - 1) * a * Math.pow(1 - i / 900, 2); }
    }
    AU.verb = c.createConvolver(); AU.verb.buffer = ir; AU.verbIn = c.createGain(); AU.verbIn.gain.value = .55; AU.verbIn.connect(AU.verb); AU.verb.connect(AU.fx);
    const sh = k => { const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); } return cv; };
    AU.soft = sh(2.2); AU.hard = sh(7);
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
    g.gain.value = v; lp.type = 'lowpass'; lp.frequency.value = cl(19000 - dist * 13, 1100, 19000); lp.Q.value = .4;
    g.connect(lp); let last = lp; if (p) { p.pan.value = pan; lp.connect(p); last = p; } last.connect(AU.fx);
    let send = null; if (wet) { send = c.createGain(); send.gain.value = wet * (.7 + Math.min(.9, dist / 900)); last.connect(send); send.connect(AU.verbIn); }
    AU.live++; setTimeout(() => { AU.live--; try { g.disconnect(); lp.disconnect(); if (p) p.disconnect(); if (send) send.disconnect(); } catch (e) {} }, life * 1000);
    return g;
  }
  // the sounds that also play on menus (79-ambience.js routes them past K.master, which the kit keeps silent there)
  const AU_UI = { cash: 1, ach: 1, levelup: 1, unlock: 1, ui: 1, uiback: 1 };
  const auGap = (k, gap) => { const t = AU.ctx.currentTime; if (t - (AU.last[k] ?? -9) < gap) return false; AU.last[k] = t; return true; };

  /* ---------- guns: each family has its own crack, body, low thump, mechanism and tail ---------- */
  const GUNSND = {
    pistol: { crack: .7, body: 3200, thump: 150, len: .07, tail: .5, mech: 'slide' },
    dualpist: { crack: .6, body: 3400, thump: 160, len: .06, tail: .45, mech: 'slide' },
    smg: { crack: .55, body: 3800, thump: 180, len: .045, tail: .35 },
    goldsmg: { crack: .55, body: 4000, thump: 175, len: .045, tail: .35 },
    drum: { crack: .6, body: 3500, thump: 165, len: .05, tail: .4 },
    rifle: { crack: .95, body: 5200, thump: 120, len: .08, tail: .7, snap: true },
    lmg: { crack: .95, body: 4600, thump: 110, len: .09, tail: .75, snap: true },
    minigun: { crack: .5, body: 4800, thump: 140, len: .035, tail: .3 },
    revolver: { crack: 1, body: 2600, thump: 95, len: .13, tail: 1, big: true },
    boomrifle: { crack: 1, body: 2400, thump: 80, len: .14, tail: 1, big: true, snap: true },
    sniper: { crack: 1, body: 4200, thump: 70, len: .16, tail: 1.3, big: true, snap: true, mech: 'bolt' },
    shotgun: { crack: .9, body: 1900, thump: 70, len: .16, tail: 1, big: true, mech: 'pump' },
    autoshot: { crack: .85, body: 2100, thump: 80, len: .13, tail: .85, big: true },
    dbarrel: { crack: 1, body: 1600, thump: 60, len: .2, tail: 1.2, big: true, mech: 'break' },
    dragon: { crack: .9, body: 1700, thump: 65, len: .18, tail: 1, big: true, mech: 'pump', fizz: true },
    flak: { crack: 1, body: 1500, thump: 55, len: .2, tail: 1.2, big: true },
    uzi: { crack: .5, body: 4300, thump: 190, len: .04, tail: .3 },
    sawnoff: { crack: 1, body: 1750, thump: 62, len: .19, tail: 1.1, big: true, mech: 'break' },
    carbine: { crack: .9, body: 5000, thump: 125, len: .075, tail: .65, snap: true },
    slug: { crack: 1, body: 1800, thump: 58, len: .17, tail: 1.1, big: true, mech: 'pump' },
    dmr: { crack: 1, body: 4500, thump: 78, len: .13, tail: 1.15, big: true, snap: true, mech: 'bolt' },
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
    if (id === 'railgun') { const o = auBus(x, y, .7, 3, 2200); if (!o) return; auTone('sine', 3200, 6000, .12, .1, o, t, .002); auNoise(.012, 1, 'highpass', 1500, 1500, o, t + .05, .5); auTone('sine', 90, 30, .4, .9, o, t + .05, .001); auNoise(.6, .5, 'lowpass', 4000, 300, o, t + .05, .7); auTone('sawtooth', 1800, 200, .5, .06, o, t + .05); return; }
    const p = GUNSND[id] || GUNSND.pistol, enemy = !byPlayer;
    const o = auBus(x, y, p.big ? .6 : .45, p.tail + 1.4, p.big ? 2000 : 1600); if (!o) return;
    const v = enemy ? .8 : 1;
    // the crack: a very short, bright burst of pressure
    auNoise(.01, p.crack * v, 'highpass', 900, 900, o, t, .5);
    // the body: the blast of gas, bright then closing down fast
    auNoise(p.len, .75 * v, 'lowpass', p.body * j, 900, o, t, .6);
    // a short ring through the pipe (the barrel) that sets each gun apart
    auNoise(p.len * .8, .22 * v, 'bandpass', p.body * .45 * j, p.body * .3, o, t + .002, 3);
    // the thump you feel in your chest
    auTone('sine', p.thump * j, 38, p.big ? .26 : .12, (p.big ? .95 : .7) * v, o, t, .001);
    if (p.big) auNoise(.3, .35 * v, 'lowpass', 600, 90, o, t + .004, .7, true);
    // a supersonic snap that follows the rifle round down range
    if (p.snap) auNoise(.006, .35 * v, 'highpass', 4000, 4000, o, t + .012, .7);
    // the tail rolling off the buildings (the reverb send adds the room; this adds the low rumble)
    auNoise(p.tail * .6, .12 * v, 'lowpass', 500, 120, o, t + .02, .6, true);
    if (p.fizz) auNoise(.4, .1, 'highpass', 3000, 6000, o, t + .03, .6);
    if (!byPlayer) return;
    // the gun working: brass falling, a slide, a pump, a bolt or a break-action
    if (p.mech === 'pump') { auNoise(.05, .18, 'bandpass', 1500, 1100, o, t + .3, 2); auNoise(.04, .2, 'bandpass', 2300, 1800, o, t + .42, 2.5); auTone('sine', 260, 180, .04, .15, o, t + .42); }
    else if (p.mech === 'bolt') { auNoise(.03, .2, 'bandpass', 3000, 2600, o, t + .35, 3); auNoise(.07, .12, 'bandpass', 1800, 1400, o, t + .4, 2); auNoise(.03, .22, 'bandpass', 3400, 2800, o, t + .52, 3); }
    else if (p.mech === 'break') { auNoise(.03, .2, 'bandpass', 2200, 1800, o, t + .4, 3); auTone('sine', 300, 200, .05, .1, o, t + .42); }
    if (R() < (p.big ? .7 : .35)) { const b = auBus(x, y, 0, 1, 900); if (b) auRing(rr(3800, 4600), [[1, 1], [1.47, .6], [2.09, .35]], .09, .05, b, t + rr(.25, .45)); }   // brass tinkles on the street
  }

  /* ---------- the effects ---------- */
  function SFX(name, o = {}) {
    if (AU_UI[name]) { auUi(name, o); return; }   // menu-safe sounds: their own path (79-ambience.js), also on menus
    if (!auOk()) return;
    const c = AU.ctx, t = c.currentTime, x = o.x, y = o.y, v = o.v === undefined ? 1 : o.v;
    const gaps = { flesh: .03, ping: .05, rico: .12, step: .1, splat: .05, crash: .12, coin: .04, groan: .15, snarl: .1, dry: .2, hurt: .08, thud: .08, impact: .05, chomp: .08, thunder: .6, crate: .06, can: .1, sign: .1, debris: .05, glass: .04, supply: .2 };
    if (gaps[name] && !auGap(name, gaps[name])) return;
    let b;
    switch (name) {
      case 'boom': { const big = o.big; b = auBus(x, y, .9, 5, 2600); if (!b) return;
        auNoise(.03, 1 * v, 'lowpass', 9000, 3000, b, t, .5);                                // the crack of the blast
        auNoise(big ? 2.4 : 1.6, .95 * v, 'lowpass', 2400, 50, b, t, .7, true);               // the roar, closing down
        auTone('sine', 70, 20, big ? 1.8 : 1.2, 1 * v, b, t, .002); auTone('sine', 45, 18, 2, .7 * v, b, t, .01);
        auNoise(.5, .4 * v, 'bandpass', 900, 250, b, t + .01, 1.2);
        for (let i = 0; i < (big ? 20 : 12); i++) auNoise(.03, rr(.06, .2) * v, 'bandpass', rr(1500, 5000), rr(800, 3000), b, t + .12 + Math.random() * 1.3, 3);   // debris raining down
        if (big) for (let i = 0; i < 5; i++) auRing(rr(600, 1400), [[1, 1], [1.6, .5], [2.3, .3]], .3, .05 * v, b, t + .2 + Math.random() * 1);   // bits of car landing
        break; }
      case 'flesh': b = auBus(x, y, .08, 1, 900); if (!b) return;   // a bullet into a body
        auNoise(.07, .45 * v, 'lowpass', 1100, 220, b, t, .8); auTone('sine', 130, 55, .09, .45 * v, b, t, .001); auNoise(.09, .18 * v, 'bandpass', 600, 260, b, t + .01, 4); break;
      case 'splat': b = auBus(x, y, .12, 1.5, 1000); if (!b) return;   // a body coming apart
        auNoise(.2, .5 * v, 'lowpass', 1600, 180, b, t, .8); auTone('sine', 110, 40, .2, .5 * v, b, t, .002);
        for (let i = 0; i < 4; i++) auNoise(.06, .2 * v, 'bandpass', rr(300, 900), rr(150, 400), b, t + .03 + i * rr(.03, .07), 4);
        if (o.head) { auNoise(.02, .4 * v, 'bandpass', 2500, 1500, b, t, 2); auTone('sine', 400, 120, .05, .25 * v, b, t); }
        break;
      case 'ping': b = auBus(x, y, .15, 1, 1000); if (!b) return;   // a round off a car
        auNoise(.02, .4 * v, 'bandpass', 3000, 2400, b, t, 1.5); auRing(rr(1400, 2200), [[1, 1], [1.53, .7], [2.38, .4], [3.1, .25]], .25, .07 * v, b, t); break;
      case 'rico': b = auBus(x, y, .2, 1, 1000); if (!b) return;   // a ricochet off the street
        auNoise(.015, .3 * v, 'highpass', 2500, 2500, b, t, .5); auTone('sine', rr(2600, 3600), rr(1200, 1700), .3, .08 * v, b, t + .01, .002); break;
      case 'crash': { b = auBus(x, y, .35, 2.5, 1400); if (!b) return; const k = cl(v, .15, 1);
        auTone('sine', 100, 35, .3, .8 * k, b, t, .002); auNoise(.45, .55 * k, 'lowpass', 4200, 380, b, t, .6);
        for (let i = 0; i < 6; i++) auNoise(rr(.05, .2), rr(.12, .26) * k, 'bandpass', rr(800, 3600), rr(500, 2400), b, t + rr(0, .2), 5);
        auRing(rr(420, 640), [[1, 1], [2.29, .6], [3.62, .4], [5.2, .2]], .7, .07 * k, b, t + .01);
        if (k > .45) for (let i = 0; i < 8; i++) auTone('sine', rr(2800, 5600), rr(2600, 5200), .09, .05 * k, b, t + .04 + Math.random() * .4);   // glass
        break; }
      case 'runover': b = auBus(x, y, .1, 1.5, 900); if (!b) return;   // a body under the wheels: thud, bones, wet
        auTone('sine', 90, 35, .2, .9 * v, b, t, .002); auNoise(.18, .45 * v, 'lowpass', 900, 150, b, t, .7);
        for (let i = 0; i < 5; i++) auNoise(.012, rr(.25, .45) * v, 'bandpass', rr(1800, 3200), 1500, b, t + .02 + i * rr(.015, .04), 3);
        auNoise(.2, .2 * v, 'bandpass', 500, 220, b, t + .05, 3); break;
      case 'groan': { b = auBus(x, y, .2, 2.5, 800); if (!b) return; zVoice(b, t, o.boss ? 48 : rr(70, 115), o.boss ? 1.8 : rr(.7, 1.3), .22 * v, o.boss ? 1 : .5, rr(420, 620)); break; }
      case 'snarl': { b = auBus(x, y, .12, 1.5, 700); if (!b) return; zVoice(b, t, o.boss ? 70 : rr(130, 175), .35, .3 * v, .9, rr(650, 850), 28); break; }
      case 'roar': { b = auBus(x, y, .6, 4, 3000); if (!b) return; zVoice(b, t, 42, 2.2, .55 * v, 1, 380, 12); zVoice(b, t + .05, 63, 2, .3 * v, 1, 560, 16); auNoise(2, .2 * v, 'lowpass', 600, 120, b, t, .6, true); break; }
      case 'scream': { b = auBus(x, y, .5, 2.5, 1600); if (!b) return; const s = zVoice(b, t, 520, 1.2, .25 * v, .8, 1500, 9); s.frequency.linearRampToValueAtTime(880, t + .5); auNoise(1.1, .15 * v, 'bandpass', 2800, 3500, b, t, 2); break; }
      case 'horde': { b = auBus(undefined, undefined, .6, 4); if (!b) return; for (let i = 0; i < 6; i++) zVoice(b, t + i * .14, rr(60, 110), rr(1.2, 2), .1 * v, .6, rr(380, 640)); break; }
      case 'spit': b = auBus(x, y, .15, 1.5, 900); if (!b) return; auNoise(.25, .35 * v, 'bandpass', 500, 1800, b, t, 2); auNoise(.12, .25 * v, 'lowpass', 900, 200, b, t + .2, .8); auTone('sine', 300, 120, .1, .2 * v, b, t + .18); break;
      case 'sizzle': b = auBus(x, y, .1, 1.2, 800); if (!b) return; auNoise(.6, .2 * v, 'highpass', 3000, 6000, b, t, .7); break;
      case 'chomp': b = auBus(x, y, .08, 1, 700); if (!b) return;   // teeth into you
        auNoise(.05, .5 * v, 'lowpass', 1500, 300, b, t, .8); auNoise(.015, .4 * v, 'bandpass', 2600, 2000, b, t + .03, 3); auTone('sine', 120, 50, .12, .6 * v, b, t, .001); break;
      case 'hurt': b = auBus(undefined, undefined, .05, 1); if (!b) return;   // you take a hit
        auTone('sine', 110, 45, .14, .7 * v, b, t, .001); auNoise(.08, .35 * v, 'lowpass', 1200, 250, b, t, .8); break;
      case 'die': b = auBus(undefined, undefined, .5, 4); if (!b) return;
        auTone('sine', 80, 25, 1.4, .9, b, t, .003); auNoise(1.6, .4, 'lowpass', 900, 60, b, t, .6, true); auTone('sine', 1000, 1000, 2.4, .03, b, t + .5, .3); break;
      case 'step': b = auBus(undefined, undefined, 0, .6); if (!b) return; auStep(b, t, v); break;   // your shoes on whatever is underfoot
      case 'dry': b = auBus(undefined, undefined, 0, .6); if (!b) return; auNoise(.012, .3, 'highpass', 3000, 3000, b, t, .7); auNoise(.02, .15, 'bandpass', 1800, 1500, b, t + .05, 3); break;
      case 'launch': b = auBus(x, y, .5, 3, 1800); if (!b) return;   // a rocket leaving the tube
        auNoise(.02, .8 * v, 'lowpass', 6000, 2000, b, t, .5); auTone('sine', 90, 40, .25, .8 * v, b, t, .002); auNoise(.9, .45 * v, 'bandpass', 900, 2600, b, t + .02, 1.2); auNoise(.9, .3 * v, 'lowpass', 500, 200, b, t + .02, .6, true); break;
      case 'thoonk': b = auBus(x, y, .3, 2, 1400); if (!b) return;   // a grenade launcher's pop
        auTone('sine', 140, 55, .14, .85 * v, b, t, .001); auNoise(.08, .45 * v, 'lowpass', 1400, 300, b, t, .7); auNoise(.03, .2 * v, 'bandpass', 2400, 1800, b, t + .25, 3); break;
      case 'throw': b = auBus(undefined, undefined, 0, 1); if (!b) return; auRing(3100, [[1, 1], [1.7, .5]], .12, .05, b, t); auNoise(.25, .2, 'bandpass', 500, 1500, b, t + .08, 1.2); break;
      case 'vortex': b = auBus(x, y, .6, 3, 2000); if (!b) return; { const s = auTone('sawtooth', 40, 25, 1.6, .4 * v, b, t, .1); auNoise(1.6, .5 * v, 'bandpass', 3000, 200, b, t, 1.5); s.detune.value = 0; } break;
      case 'flameOn': b = auBus(undefined, undefined, .1, 1); if (!b) return; auNoise(.06, .4, 'bandpass', 2000, 900, b, t, 1.5); auTone('sine', 160, 80, .08, .2, b, t); break;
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
      case 'honk': { b = auBus(x, y, .2, 1.5, 1600); if (!b) return; for (const [at, d] of [[0, .16], [.24, .32]]) for (const f of [415, 520]) { const s = auTone('sawtooth', f, f, d, .05 * v, b, t + at, .01); } auNoise(.5, .02, 'bandpass', 1200, 1200, b, t, 1); break; }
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
      case 'glass': { b = auBus(x, y, .3, 2.5, 1200); if (!b) return;   // glass breaking: the burst, then shards tinkling down
        auNoise(.03, .6 * v, 'highpass', 3000, 3000, b, t, .7); auNoise(.15, .25 * v, 'bandpass', 5000, 3500, b, t, 1.2); auTone('sine', 140, 60, .06, .25 * v, b, t);
        for (let i = 0; i < 14; i++) { const f = rr(2500, 7500); auTone('sine', f, f * .98, rr(.05, .25), rr(.02, .06) * v, b, t + (i < 6 ? rr(0, .04) : .05 + rr(0, .6)), .001); } break; }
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
  // hard ground splashes a little in the rain
  function auStep(b, t, v) {
    const pl = GS && GS.pl, ti = pl ? tileAt(pl.x, pl.y) : ROAD, d = city && city.dist, j = rr(.9, 1.1);
    const s = d === 'snow' ? (ti === GRASS ? 'snow' : 'packed') : ti === GRASS ? (d === 'beach' || d === 'desert' ? 'sand' : 'grass') : ti === WALK || ti === PLAZA ? 'tile' : 'asph';
    if (s === 'asph') { auNoise(.045, .11 * v, 'bandpass', 1700 * j, 800, b, t, 1.2); auNoise(.018, .04 * v, 'highpass', 4000, 4000, b, t, .7); auTone('sine', 90 * j, 55, .05, .08 * v, b, t, .002); }
    else if (s === 'tile') { auNoise(.025, .12 * v, 'bandpass', 2900 * j, 2200, b, t, 2.2); auTone('sine', 160 * j, 110, .04, .07 * v, b, t, .002); auNoise(.02, .035 * v, 'bandpass', 3500, 3000, b, t + .035, 3); }
    else if (s === 'grass') { auNoise(.09, .07 * v, 'highpass', 2600 * j, 1800, b, t, .6, false, .012); auNoise(.06, .05 * v, 'bandpass', 900, 600, b, t + .02, 1); auTone('sine', 70, 45, .05, .05 * v, b, t, .003); }
    else if (s === 'sand') { auNoise(.1, .06 * v, 'bandpass', 1100 * j, 700, b, t, .8, false, .02); for (let i = 0; i < 3; i++) auNoise(.008, .03 * v, 'bandpass', 2500, 2200, b, t + .01 + i * .02, 2); auTone('sine', 70, 45, .05, .04 * v, b, t, .004); }
    else { const n = s === 'snow' ? 6 : 3;   // snow: a crunch of tiny grains, fewer on the packed streets
      for (let i = 0; i < n; i++) auNoise(.012, rr(.05, .1) * v, 'bandpass', rr(1400, 3200), 1200, b, t + i * rr(.008, .016), 2.5);
      auNoise(.08, .05 * v, 'lowpass', 900, 300, b, t, .7); auTone('sine', 80, 50, .06, (s === 'snow' ? .05 : .07) * v, b, t, .003); }
    if (GS && GS.wx === 'rain' && s !== 'grass' && s !== 'snow') auNoise(.07, .05 * v, 'highpass', 3500, 5000, b, t + .01, .7);
  }
  // a dead throat: a rough, wavering buzz through two vowel resonances, with breath; returns the voice's oscillator
  function zVoice(out, t, f0, dur, vol, rough, form, trem = 0) {
    const c = AU.ctx, o = c.createOscillator(), ws = c.createWaveShaper(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * rr(.75, .95), t + dur);
    lfo.frequency.value = rr(4, 7); lg.gain.value = f0 * .06; lfo.connect(lg); lg.connect(o.frequency);
    ws.curve = rough > .7 ? AU.hard : AU.soft;
    f1.type = 'bandpass'; f1.frequency.value = form; f1.Q.value = 4; f2.type = 'bandpass'; f2.frequency.value = form * rr(1.7, 2.1); f2.Q.value = 6;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .3); g.gain.setValueAtTime(vol, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(ws); ws.connect(f1); ws.connect(f2); f1.connect(g); f2.connect(g);
    if (trem) { const am = c.createGain(), tl = c.createOscillator(), tg = c.createGain(); am.gain.value = .6; tl.frequency.value = trem; tg.gain.value = .4; tl.connect(tg); tg.connect(am.gain); g.connect(am); am.connect(out); tl.start(t); tl.stop(t + dur + .05); }
    else g.connect(out);
    auNoise(dur * .9, vol * .35, 'bandpass', form * 1.4, form, out, t + dur * .05, 1.5, false, dur * .3);   // breath
    o.start(t); o.stop(t + dur + .05); lfo.start(t); lfo.stop(t + dur + .05);
    return o;
  }

  /* ---------- the loops: your engine, your tires, a dead cop's siren, a spinning minigun, the flamethrower, your heart ---------- */
  let auL = null;
  function auLoops(dt) {
    if (!auOk() || !GS) { if (auL) for (const k of ['eg', 'tg', 'sg', 'mg', 'fg', 'hg', 'ig', 'rg', 'wg']) auL[k].gain.value = 0; ambQuiet(); return; }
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
      const t = src(AU.white, 1400, 5);   // tires
      // the siren: a wailing tone with a hard edge through a horn-like band, panned to the car
      const s1 = c.createOscillator(), s2 = c.createOscillator(), sws = c.createWaveShaper(), sbp = c.createBiquadFilter(), sg = c.createGain(), sp = c.createStereoPanner ? c.createStereoPanner() : null;
      s1.type = 'sawtooth'; s2.type = 'square'; sws.curve = AU.soft; sbp.type = 'bandpass'; sbp.frequency.value = 1500; sbp.Q.value = .7; sg.gain.value = 0;
      const s2g = c.createGain(); s2g.gain.value = .3; s1.connect(sws); s2.connect(s2g); s2g.connect(sws); sws.connect(sbp); sbp.connect(sg); if (sp) { sg.connect(sp); sp.connect(AU.fx); } else sg.connect(AU.fx); s1.start(); s2.start();
      const ss = c.createGain(); ss.gain.value = .25; sg.connect(ss); ss.connect(AU.verbIn);
      const mo = c.createOscillator(), mg = c.createGain(); mo.type = 'sawtooth'; mg.gain.value = 0; const mlp = c.createBiquadFilter(); mlp.type = 'bandpass'; mlp.Q.value = 3; mo.connect(mlp); mlp.connect(mg); mg.connect(AU.fx); mo.start();   // minigun motor
      const f = src(AU.white, 900, .5, 'lowpass'), fr = src(AU.brown, 300, .7, 'lowpass');   // flamethrower roar
      const h = c.createOscillator(), hg = c.createGain(); h.type = 'sine'; h.frequency.value = 52; hg.gain.value = 0; h.connect(hg); hg.connect(AU.fx); h.start();   // heartbeat (gated)
      auL = { e1, e2, lp, eg, r, t, tg: t.g, am, pf1, pf2, it, ig: it.g, rd, rg: rd.g, wd, wg: wd.g, shiftT: 0, popT: 0, s1, s2, sg, sp, sbp, mo, mlp, mg, f, fr, fg: f.g, h, hg, rpm: 900, gear: 1, lastV: 0, step: 0, beat: 0 };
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
      // tires: a squeal while skidding or braking hard at speed
      const sq = (car.skidT && K.t - car.skidT < .12 ? 1 : 0) * cl(sp / 300, 0, 1);
      L.t.fl.frequency.setTargetAtTime(1100 + Math.sin(K.t * 31) * 180, now, .02); L.tg.gain.setTargetAtTime(sq * .09, now, .04);
    } else { for (const k of ['eg', 'ig', 'rg', 'wg']) L[k].gain.setTargetAtTime(0, now, .1); L.r.g.gain.setTargetAtTime(0, now, .1); L.tg.gain.setTargetAtTime(0, now, .05); L.rpm = 900; L.lastV = 0; L.gear = 1; }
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
    // the flamethrower: a roar while it pours
    const fl = alive && GS.flameAt && K.t - GS.flameAt < .1 ? 1 : 0;
    L.fg.gain.setTargetAtTime(fl * .22, now, .06); L.fr.g.gain.setTargetAtTime(fl * .35, now, .06); L.f.fl.frequency.setTargetAtTime(700 + Math.random() * 600, now, .03);
    // your footsteps on the street
    if (!car && alive && pl.moving) { const st = Math.floor((pl.ph || 0) / Math.PI); if (st !== L.step) { L.step = st; SFX('step'); } }
    // your heart pounding when you are close to dying
    const low = alive && pl.hp < pl.max * .3; L.beat -= dt;
    if (low && L.beat <= 0) { const r = .55 + pl.hp / pl.max; L.beat = r; for (const at of [0, .16]) { L.hg.gain.setValueAtTime(.0001, now + at); L.hg.gain.exponentialRampToValueAtTime(at ? .12 : .18, now + at + .015); L.hg.gain.exponentialRampToValueAtTime(.0001, now + at + .14); } }
  }
  function auStop() { ambQuiet(); if (auL) for (const k of ['eg', 'tg', 'sg', 'mg', 'fg', 'hg', 'ig', 'rg', 'wg']) { try { auL[k].gain.cancelScheduledValues(0); auL[k].gain.value = 0; } catch (e) {} } if (auL) auL.r.g.gain.value = auL.fr.g.gain.value = 0; }
