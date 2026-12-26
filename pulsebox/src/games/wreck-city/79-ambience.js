  /* ================= ambience, music, volumes and the menu sound path (all synthesised, no samples) ================= */
  // Layout of the sound graph (78-audio.js builds the SFX side, this file the rest):
  //   volumes    S.set.vMus / vSfx / vAmb (defaults .55 / 1 / .8, read with auV()); auVol() applies them at once.
  //   game SFX   SFX() buses -> AU.fx -> compressor -> AU.sfxV (vSfx) -> K.master (the kit keeps it silent on menus, paused, muted)
  //   kit sounds K.sfx / K.noise (and so K.chime) are replaced: in a run -> AU.kitG (vSfx) -> K.master; on menus -> the UI path
  //   UI path    AU.uiG (vSfx, mute, page visibility) -> destination: 'ui', 'uiback', 'cash', 'ach', 'levelup', 'unlock' on any
  //              screen, plus a document click listener that taps 'ui' on menu buttons
  //   ambience   AMB loops (one white and one brown noise source, two oscillators: wind, leaves, rain, building hum, lamp buzz)
  //              and far one-shots (moans, sirens, birds, crows, lamp crackle) -> AMB.n.dry / an echo -> AU.ambV (vAmb) -> K.master.
  //              Stepped from auLoops (play only, never for the demo bot); torn down a few seconds after a run stops.
  //   music      MU.menu (the main theme: loading screen, menus, HQ) and MU.game (unused now) -> MU.bus (muChain: reverb,
  //              compressor, soft clip) -> MU.out (vMus, mute, visibility) -> destination. Built on the first user gesture;
  //              notes are scheduled up to 0.6 s ahead by auTick (every 200 ms), so nothing is created per frame.
  //   page       hidden: everything fades and the context is suspended; back: resumed (on the next gesture if the browser
  //              insists, e.g. iOS, or after a phone call left it 'interrupted').
  const AUV_DEF = { vMus: .55, vSfx: 1, vAmb: .8 }, AMB_LVL = 1, MUS_LVL = .85, UI_LVL = .6;
  function auV(k) { const s = S && S.set, v = s ? +s[k] : NaN; return isFinite(v) && s[k] !== null && s[k] !== '' ? cl(v, 0, 1) : AUV_DEF[k]; }
  const AX = { hidden: false, gest: 0, uiLive: 0, uiT: 0, kit: false, watched: null, key: '', offT: 0, clickE: null };
  const hold = (p, t) => { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); };
  // set every volume node to where it should be now (tau: how fast, in seconds)
  function auApply(tau = .06) {
    const c = K.ac; if (!c) return;
    const t = c.currentTime, on = AX.hidden ? 0 : 1, live = on && !(K.save && K.save.mute) ? 1 : 0;
    const set = (n, v) => { if (n && isFinite(v)) { hold(n.gain, t); n.gain.setTargetAtTime(cl(v, 0, 1), t, tau); } };
    set(AU.sfxV, auV('vSfx') * on); set(AU.kitG, auV('vSfx') * on); set(AU.ambV, auV('vAmb') * AMB_LVL * on);
    set(AU.uiG, auV('vSfx') * UI_LVL * live); set(MU.out, auV('vMus') * MUS_LVL * live);
  }
  // called by the settings sliders after each change
  function auVol() { try { AX.key = ''; auApply(.04); } catch (e) {} }

  /* ---------- the menu path: one gain straight to the speakers, for sounds that must work on menus ---------- */
  function auUiOut() {
    const c = K.ac; if (!c || AX.hidden || (K.save && K.save.mute) || !auInit()) return null;
    if (K.bot && performance.now() - AX.gest > 10000) return null;   // on the title screen only right after a tap (never for the demo bot)
    if (AX.uiLive > 24) return null;
    if (!AU.uiG) { AU.uiG = c.createGain(); AU.uiG.gain.value = auV('vSfx') * UI_LVL; AU.uiG.connect(c.destination); }
    return AU.uiG;
  }
  const uiVoice = s => { AX.uiLive++; AX.uiT = performance.now(); setTimeout(() => AX.uiLive--, s * 1000); };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // a brassy swell: a sawtooth through a lowpass that opens and closes
  function auSwell(f, t, att, dur, vol, out, lp0, lp1) {
    const c = AU.ctx, o = c.createOscillator(), o2 = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f; o2.detune.value = 9; fl.type = 'lowpass'; fl.Q.value = .8;
    fl.frequency.setValueAtTime(lp0, t); fl.frequency.exponentialRampToValueAtTime(lp1, t + att); fl.frequency.exponentialRampToValueAtTime(lp0, t + att + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + att + dur);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + att + dur + .05); o2.stop(t + att + dur + .05);
  }
  function auUi(name, o = {}) {
    try {
      const out = auUiOut(); if (!out) return;
      const t = AU.ctx.currentTime + .005, v = o.v === undefined ? 1 : +o.v || 0;
      if (t - (AU.last['ui_' + name] ?? -9) < (name === 'ui' || name === 'uiback' ? .045 : .08)) return; AU.last['ui_' + name] = t;
      let life = 1;
      switch (name) {
        case 'ui': auTone('sine', 1250, 820, .045, .16 * v, out, t, .002); auNoise(.008, .05 * v, 'bandpass', 4200, 4200, out, t, 2); life = .3; break;
        case 'uiback': auTone('sine', 700, 430, .06, .11 * v, out, t, .003); auNoise(.008, .03 * v, 'bandpass', 2600, 2600, out, t, 2); life = .3; break;
        case 'cash': { const j = rr(.98, 1.02);   // two bright coins
          auRing(1975 * j, [[1, 1], [2.01, .35], [3.03, .15]], .28, .08 * v, out, t); auRing(2637 * j, [[1, 1], [2.02, .3], [3.1, .12]], .45, .09 * v, out, t + .075);
          auNoise(.05, .025 * v, 'highpass', 6000, 8000, out, t + .075, .7); break; }
        case 'ach': {   // a short triumphant sting: up the major triad, then the octave rings
          [72, 76, 79].forEach((m, i) => { auTone('triangle', mtof(m), mtof(m), .22, .09 * v, out, t + i * .075, .004); auTone('sine', mtof(m + 12), mtof(m + 12), .15, .03 * v, out, t + i * .075, .004); });
          auSwell(mtof(72), t + .2, .04, .7, .035 * v, out, 500, 2600); auSwell(mtof(79), t + .2, .04, .7, .025 * v, out, 500, 2600);
          auRing(mtof(84), [[1, 1], [2, .3], [3, .12]], .9, .07 * v, out, t + .225); life = 1.5; break; }
        case 'levelup': {   // a bigger rising fanfare: a two-octave run, a brass chord and a drum
          [67, 72, 76, 79, 84, 88].forEach((m, i) => auTone('triangle', mtof(m), mtof(m), .16, .08 * v, out, t + i * .065, .004));
          const t2 = t + .4; for (const m of [60, 64, 67, 72]) auSwell(mtof(m), t2, .06, 1.1, .03 * v, out, 400, 3000);
          auTone('sine', 98, 55, .35, .35 * v, out, t2, .003); auNoise(.25, .08 * v, 'lowpass', 1200, 200, out, t2, .7, true);
          for (let i = 0; i < 8; i++) { const f = rr(3000, 6000); auTone('sine', f, f, .2, .02 * v, out, t2 + .05 + i * .06, .002); }
          auRing(mtof(84), [[1, 1], [2, .35], [3, .15]], 1.3, .06 * v, out, t2); life = 2.2; break; }
        case 'unlock': {   // an item reveal: a rising shimmer over a soft swell
          for (let i = 0; i < 10; i++) { const f = 1500 * Math.pow(1.13, i); auTone('sine', f, f * 1.01, .18, .035 * v, out, t + i * .035, .003); }
          auNoise(.5, .05 * v, 'bandpass', 2000, 6500, out, t, 1.5, false, .3);
          auSwell(mtof(76), t + .25, .25, .9, .02 * v, out, 600, 2200); auSwell(mtof(83), t + .25, .25, .9, .016 * v, out, 600, 2200);
          auRing(mtof(88), [[1, 1], [2.01, .3]], .8, .05 * v, out, t + .38); life = 1.8; break; }
      }
      uiVoice(life);
    } catch (e) {}
  }
  // the kit's own beeps (many menu clicks use K.sfx and K.chime): same sound, but on our SFX volume and audible on menus
  function auKitOut() {
    if (!K.ac || (K.save && K.save.mute)) return null;
    if (!K.bot && (K.state === 'play' || K.state === 'over')) {
      if (!auInit()) return null;
      if (!AU.kitG) { AU.kitG = K.ac.createGain(); AU.kitG.gain.value = auV('vSfx'); AU.kitG.connect(K.master); }
      AX.uiT = performance.now(); return AU.kitG;
    }
    const o = auUiOut(); if (o) uiVoice(.5); return o;
  }
  function auKitWrap() {
    if (AX.kit) return; AX.kit = true;
    K.sfx = (f = 440, d = .1, type = 'square', v = .12, slide = 0, delay = 0) => {
      try {
        const out = auKitOut(); if (!out) return;
        const c = K.ac, t = c.currentTime + delay, o = c.createOscillator(), a = c.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
        a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .02);
      } catch (e) {}
    };
    K.noise = (d = .15, v = .15, hp = 800) => {
      try {
        const out = auKitOut(); if (!out) return;
        const c = K.ac, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
        s.buffer = AU.white; f.type = 'highpass'; f.frequency.value = hp; a.gain.setValueAtTime(v, t); a.gain.linearRampToValueAtTime(0, t + d);
        s.connect(f); f.connect(a); a.connect(out); s.start(t, Math.random()); s.stop(t + d + .02);
      } catch (e) {}
    };
  }

  /* ---------- ambience: a few loops shaped by where you are, plus far one-shots ---------- */
  const AMB = { n: null, acc: 0, sT: 0, gT: 0, gTar: .5, gust: .5, moanT: 6, sirenT: 35, birdT: 5, crT: 1,
    s: { grass: 0, bld: 0, open: 1, tree: 0, lamp: 0, fl: false, lpan: 0 } };
  const ambPan = (x, y) => { const yaw = X ? X.cam.yaw : -Math.PI / 2; return cl(((x - GS.cam.x) * -Math.sin(yaw) + (y - GS.cam.y) * Math.cos(yaw)) / 500, -.85, .85); };
  function ambBuild() {
    const c = AU.ctx, n = {}, out = AU.ambV;
    const src = buf => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 1.5); return s; };
    const fil = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const gn = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const pan = () => c.createStereoPanner ? c.createStereoPanner() : gn(1);
    n.white = src(AU.white); n.brown = src(AU.brown);
    // wind: brown noise through a moving band, and a thin whistle when it blows hard
    n.wf = fil('bandpass', 400, .5); n.wg = gn(0); n.wp = pan(); n.brown.connect(n.wf); n.wf.connect(n.wg); n.wg.connect(n.wp); n.wp.connect(out);
    n.whf = fil('bandpass', 900, 8); n.whg = gn(0); n.white.connect(n.whf); n.whf.connect(n.whg); n.whg.connect(n.wp);
    // leaves: a high, fluttering hiss
    n.lf = fil('bandpass', 4200, .6); n.lg = gn(0); n.white.connect(n.lf); n.lf.connect(n.lg); n.lg.connect(out);
    // rain: a broad hiss
    n.rh = fil('highpass', 500, .5); n.rf = fil('lowpass', 7000, .3); n.rg = gn(0); n.white.connect(n.rh); n.rh.connect(n.rf); n.rf.connect(n.rg); n.rg.connect(out);
    // between buildings: a low rumble of the dead city and a faint mains hum
    n.hf = fil('lowpass', 150, .7); n.hg = gn(0); n.brown.connect(n.hf); n.hf.connect(n.hg); n.hg.connect(out);
    n.ho = c.createOscillator(); n.ho.type = 'triangle'; n.ho.frequency.value = 60; n.hog = gn(0); n.ho.connect(n.hog); n.hog.connect(out); n.ho.start();
    // a streetlight's buzz
    n.bo = c.createOscillator(); n.bo.type = 'sawtooth'; n.bo.frequency.value = 120; n.bf = fil('bandpass', 1600, 1.6); n.bg = gn(0); n.bp = pan();
    n.bo.connect(n.bf); n.bf.connect(n.bg); n.bg.connect(n.bp); n.bp.connect(out); n.bo.start();
    // far one-shots: a dry bus, and a ping-pong echo that grows between tall buildings
    n.dry = gn(1); n.dry.connect(out);
    n.eIn = gn(.3); const dl = c.createDelay(1), dr = c.createDelay(1), fb1 = gn(.42), fb2 = gn(.42), elp = fil('lowpass', 2200, .5), pl = pan(), pr = pan();
    dl.delayTime.value = .23; dr.delayTime.value = .37; if (pl.pan) { pl.pan.value = -.6; pr.pan.value = .6; }
    n.eIn.connect(elp); elp.connect(dl); dl.connect(pl); pl.connect(out); dl.connect(fb1); fb1.connect(dr); dr.connect(pr); pr.connect(out); dr.connect(fb2); fb2.connect(elp);
    n.all = [n.white, n.brown, n.wf, n.wg, n.wp, n.whf, n.whg, n.lf, n.lg, n.rh, n.rf, n.rg, n.hf, n.hg, n.ho, n.hog, n.bo, n.bf, n.bg, n.bp, n.dry, n.eIn, dl, dr, fb1, fb2, elp, pl, pr];
    n.gains = [n.wg, n.whg, n.lg, n.rg, n.hg, n.hog, n.bg];
    AMB.n = n; AMB.acc = 1; AMB.sT = 0;
  }
  // silence the loops at once (paused, dead, the bot); they are torn down by auTick if the run does not come back
  function ambQuiet() { const n = AMB.n; if (!n) return; try { const t = AU.ctx.currentTime; for (const g of n.gains) { hold(g.gain, t); g.gain.setTargetAtTime(0, t, .08); } } catch (e) {} }
  function ambKill() {
    const n = AMB.n; if (!n) return; AMB.n = null;
    for (const x of n.all) { try { if (x.stop) x.stop(); } catch (e) {} try { x.disconnect(); } catch (e) {} }
  }
  // what is around you (twice a second): grass, buildings, open ground, trees, the nearest streetlight
  function ambSample() {
    const s = AMB.s, me = GS.pl.car || GS.pl; let g = 0, b = 0, o = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const t = tileAt(me.x + i * T * 1.5, me.y + j * T * 1.5);
      if (t === GRASS) g++; else if (t === BLD) b++;
      if (t !== BLD && t !== WALK) o++;
    }
    s.grass = g / 25; s.bld = b / 25; s.open = o / 25;
    let tc = 0; const tr = city && city.trees;
    if (tr) for (let i = 0; i < tr.length; i++) { const dx = tr[i].x - me.x, dy = tr[i].y - me.y; if (dx * dx + dy * dy < 62500) tc++; }
    s.tree = Math.min(1, tc / 6);
    s.lamp = 0; s.fl = false; const lm = city && Array.isArray(city.lamps) ? city.lamps : null;
    if (lm) { let best = null, bd = 48400; for (let i = 0; i < lm.length; i++) { const l = lm[i]; if (!l || !isFinite(l.x)) continue; const dx = l.x - me.x, dy = l.y - me.y, d = dx * dx + dy * dy; if (d < bd && (l.fl || d < 14400)) { bd = d; best = l; } }
      if (best) { s.lamp = Math.pow(1 - Math.sqrt(bd) / 220, 1.5); s.fl = !!best.fl; s.lpan = ambPan(best.x, best.y); } }
  }
  function ambBus(pan, lp, life, wet) {
    if (AU.live > 60 || !AMB.n) return null;
    const c = AU.ctx, g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : null, s = c.createGain();
    f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .5; g.connect(f); let last = f; if (p) { p.pan.value = pan; f.connect(p); last = p; }
    last.connect(AMB.n.dry); s.gain.value = wet; last.connect(s); s.connect(AMB.n.eIn);
    AU.live++; setTimeout(() => { AU.live--; try { g.disconnect(); f.disconnect(); if (p) p.disconnect(); s.disconnect(); } catch (e) {} }, life * 1000);
    return g;
  }
  // a far moan or groan somewhere in the city, sometimes answered
  function ambMoan(t) {
    const b = ambBus(rr(-.9, .9), rr(450, 850), 6, .75); if (!b) return;
    zVoice(b, t, rr(58, 100), rr(1.4, 2.6), rr(.05, .09), .5, rr(360, 560));
    if (R() < .35) { const b2 = ambBus(rr(-.9, .9), rr(400, 700), 6, .8); if (b2) zVoice(b2, t + rr(.8, 1.8), rr(55, 90), rr(1.2, 2.2), rr(.03, .06), .6, rr(340, 500)); }
  }
  // a siren wailing far away, panned, heavily filtered
  function ambSiren(t) {
    const dur = rr(7, 11), b = ambBus(rr(-.85, .85), rr(1000, 1500), dur + 3, .9); if (!b) return;
    const c = AU.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), lo = rr(560, 640), hi = lo * rr(1.55, 1.75), per = rr(1.8, 2.6);
    o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.2;
    for (const q of [o, o2]) { q.frequency.setValueAtTime(lo, t); for (let k = 0; k * per < dur; k++) { q.frequency.linearRampToValueAtTime(hi, t + k * per + per * .45); q.frequency.linearRampToValueAtTime(lo, t + (k + 1) * per); } }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018, t + dur * .35); g.gain.linearRampToValueAtTime(.012, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(b); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
  }
  // songbirds near trees and parks; crows over the streets
  function ambBird(t, songbird) {
    if (songbird) { const b = ambBus(rr(-.8, .8), 9000, 3, .2); if (!b) return; const n = ri(2, 5), f0 = rr(2800, 4200);
      for (let i = 0; i < n; i++) { const at = t + i * rr(.09, .16), f = f0 * rr(.9, 1.15); auTone('sine', f, f * rr(1.15, 1.4), rr(.04, .08), rr(.012, .025), b, at, .004); } return; }
    const b = ambBus(rr(-.8, .8), 2600, 4, .5); if (!b) return; const c = AU.ctx, n = ri(2, 3), f0 = rr(480, 620);
    for (let i = 0; i < n; i++) {
      const at = t + i * rr(.32, .45), o = c.createOscillator(), ws = c.createWaveShaper(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f0 * .78, at + .22); ws.curve = AU.soft;
      f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3; auEnv(g, at, .02, .03, .22);
      o.connect(ws); ws.connect(f); f.connect(g); g.connect(b); o.start(at); o.stop(at + .3);
    }
  }
  function ambCrackle(t, k) {
    const b = ambBus(AMB.s.lpan, 9000, 1, .1); if (!b) return;
    for (let i = 0, n = ri(2, 5); i < n; i++) auNoise(.006, rr(.03, .08) * k, 'highpass', 3000, 3000, b, t + i * rr(.01, .05), .7);
    const g = AMB.n.bg.gain; g.setValueAtTime(.012 * k, t); g.setTargetAtTime(.002 * k, t + .05, .05);
  }
  // every frame of a real run (from auLoops); the loops are only touched ten times a second
  function ambStep(dt) {
    if (!AMB.n) ambBuild();
    AX.offT = 0; AMB.sT -= dt; AMB.acc += dt;
    if (AMB.sT <= 0) { AMB.sT = .5; ambSample(); }
    if (AMB.acc < .1) return;
    const st = AMB.acc; AMB.acc = 0;
    const c = AU.ctx, now = c.currentTime, n = AMB.n, s = AMB.s, wx = GS.wx || 'clear', night = X && X.night || 0, snowy = city && city.dist === 'snow';
    AMB.gT -= st; if (AMB.gT <= 0) { AMB.gT = rr(1.5, 5); AMB.gTar = Math.pow(R(), 1.4); }
    AMB.gust += (AMB.gTar - AMB.gust) * Math.min(1, st * .8);
    const gu = AMB.gust, wxW = wx === 'fog' ? 1.5 : wx === 'snow' ? 1.7 : wx === 'sand' ? 2 : wx === 'rain' ? 1.2 : 1;
    const wind = (.3 + .7 * s.open) * wxW * (.35 + .65 * gu);
    n.wg.gain.setTargetAtTime(.045 * wind, now, .35); n.wf.frequency.setTargetAtTime((250 + 520 * gu) * (wx === 'sand' ? 1.4 : 1), now, .35);
    n.whg.gain.setTargetAtTime((wx === 'fog' || wx === 'snow' || wx === 'sand' ? .01 : .003 + .006 * s.bld) * wind * gu, now, .4); n.whf.frequency.setTargetAtTime(700 + gu * 900, now, .4);
    if (n.wp.pan) n.wp.pan.setTargetAtTime(Math.sin(K.t * .07) * .5, now, .5);
    const leaf = cl(s.tree * .75 + s.grass * .5, 0, 1) * (snowy ? .35 : 1) * (.25 + .75 * gu) * (.75 + .25 * Math.sin(K.t * 7.3) * Math.sin(K.t * 3.1));
    n.lg.gain.setTargetAtTime(.03 * leaf, now, .15);
    n.rg.gain.setTargetAtTime(wx === 'rain' ? .06 : 0, now, .8); n.rf.frequency.setTargetAtTime(7000 - s.bld * 2600, now, .5);
    n.hg.gain.setTargetAtTime(.06 * s.bld, now, .6); n.hog.gain.setTargetAtTime(.004 * s.bld * (1 + night * .5), now, .6);
    const buzz = s.lamp * (s.fl && R() < .3 ? .15 : 1) * (.4 + .6 * night);
    n.bg.gain.setTargetAtTime(.005 * buzz, now, s.fl ? .02 : .2); if (n.bp.pan) n.bp.pan.setTargetAtTime(s.lamp ? s.lpan : 0, now, .2);
    n.eIn.gain.setTargetAtTime(.15 + .55 * s.bld, now, .5);
    if (GS.pl.dead) return;
    AMB.moanT -= st; if (AMB.moanT <= 0) { AMB.moanT = rr(9, 22) * (1 - .5 * night) * (GS.mode === 'zombie' ? .7 : 1); ambMoan(now + .05); }
    AMB.sirenT -= st; if (AMB.sirenT <= 0) { AMB.sirenT = rr(45, 110); ambSiren(now + .05); }
    if (night < .35 && wx !== 'rain' && wx !== 'snow' && wx !== 'sand') { AMB.birdT -= st; if (AMB.birdT <= 0) { const song = s.tree + s.grass > .35; AMB.birdT = song ? rr(4, 11) : rr(12, 26); ambBird(now + .05, song); } }
    if (s.fl && s.lamp > .15) { AMB.crT -= st; if (AMB.crT <= 0) { AMB.crT = rr(.25, 1.8); ambCrackle(now + .02, s.lamp); } }
  }

  /* ---------- music: original songs, written for this game and played by the synth below (no samples, nothing licensed) ---------- */
  // menu  'Dead End Rising' (E minor, 120 bpm, 4/4), the game's main theme, written from scratch for this game: the loading
  //       screen, the menus and the headquarters (the HQ jukebox's 'radio'), never in a match. One loop is 32 bars = 64 s,
  //       four 8-bar sections (DER below):
  //         A   the theme on one horn over galloping strings, war drums, timpani      Em  C  Am B  | Em C  D  B
  //         A2  the theme again in horns + trombones (octaves), a choir, a snare      (the same)
  //         B   the lift to the relative major: the answer phrase up high, tutti       G   D  Em C  | G  Bm C  D
  //         R   the build: drums drop to a heartbeat, the motif climbs a step a bar,  C   D  Em Em | C  D  B  B
  //             then war drums, a snare roll and a cymbal swell crash back into A (B major -> E minor)
  //       A fresh start (first play, back from a run) opens with four bars of horn calls (Em Em C B). The scheduler simply
  //       keeps counting beats, so the loop point is just the next bar: no seam, no gap.
  //       The motif: a long note, a quick dip and back up, then a leap (B4 . G4 A4 B4 . D5).
  //   game  'Ghost Town Drive' (D minor, 100 bpm; 118 in the zombie waves, faster again for a boss): groove, lead,
  //         the answer melody, a breakdown. Intensity (wanted stars, waves, bosses) adds kick, 16th hats and grit.
  //         (Kept for a future in-run option: the owner wants no music in a match, so it is not scheduled now.)
  // mel: [beat in the bar, MIDI note, length in beats] per chord; arp: chord tones in 8ths
  const MTH = {
    menu: { bpm: 120, bpc: 4 },
    game: { bpm: 100, bpc: 4, chords: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 48, 52]], roots: [38, 34, 36, 33],
      mel: [[[0, 69, .5], [.5, 72, .5], [1, 74, 1], [2.5, 72, .5], [3, 69, 1]], [[0, 70, 1], [1, 69, .5], [1.5, 67, .5], [2, 65, 1.5], [3.5, 67, .5]],
        [[0, 64, .5], [.5, 67, .5], [1, 72, 1], [2, 70, .5], [2.5, 69, .5], [3, 67, 1]], [[0, 69, 2], [2, 64, 1], [3, 65, .5], [3.5, 67, .5]]],
      mel2: [[[0, 74, 1], [1, 77, 1], [2, 76, .5], [2.5, 74, .5], [3, 72, 1]], [[0, 74, 1.5], [1.5, 70, .5], [2, 65, 1], [3, 70, 1]],
        [[0, 72, 1], [1, 76, .5], [1.5, 79, .5], [2, 76, 1], [3, 72, 1]], [[0, 76, 1.5], [1.5, 72, .5], [2, 69, 2]]] },
  };
  // 'Dead End Rising': ch = [root pitch class (C = 0), minor] per bar; m = the horn line per bar ([beat, MIDI, beats])
  const DER = { bars: 32,
    ch: { I: [[4, 1], [4, 1], [0, 0], [11, 0]],
      A: [[4, 1], [0, 0], [9, 1], [11, 0], [4, 1], [0, 0], [2, 0], [11, 0]],
      B: [[7, 0], [2, 0], [4, 1], [0, 0], [7, 0], [11, 1], [0, 0], [2, 0]],
      R: [[0, 0], [2, 0], [4, 1], [4, 1], [0, 0], [2, 0], [11, 0], [11, 0]] },
    m: { I: [[[0, 64, 2], [2, 71, 2]], [[0, 67, 1.5], [1.5, 66, .5], [2, 64, 2]], [[0, 67, 2], [2, 72, 2]], [[0, 71, 2], [2, 75, 2]]],
      A: [[[0, 71, 1], [1, 67, .5], [1.5, 69, .5], [2, 71, 1.5], [3.5, 74, .5]], [[0, 72, 2], [2, 71, .5], [2.5, 69, .5], [3, 67, 1]],
        [[0, 69, 1], [1, 72, 1], [2, 76, 1.5], [3.5, 74, .5]], [[0, 75, 3], [3, 71, 1]],
        [[0, 71, 1], [1, 67, .5], [1.5, 69, .5], [2, 71, 1], [3, 76, 1]], [[0, 79, 1.5], [1.5, 78, .5], [2, 76, 1], [3, 72, 1]],
        [[0, 74, 1], [1, 78, 1], [2, 81, 1.5], [3.5, 78, .5]], [[0, 78, 2], [2, 75, 1], [3, 71, 1]]],
      B: [[[0, 74, 2], [2, 79, 1.5], [3.5, 78, .5]], [[0, 78, 2], [2, 74, 1], [3, 69, 1]], [[0, 71, 1.5], [1.5, 74, .5], [2, 79, 1], [3, 78, 1]],
        [[0, 76, 3], [3, 74, 1]], [[0, 74, 1], [1, 79, 1], [2, 83, 2]], [[0, 81, 1], [1, 78, 1], [2, 74, 2]],
        [[0, 76, 1.5], [1.5, 79, .5], [2, 84, 2]], [[0, 81, 3], [3, 78, 1]]],
      R: [[[0, 67, 1], [1, 64, .5], [1.5, 66, .5], [2, 67, 2]], [[0, 69, 1], [1, 66, .5], [1.5, 67, .5], [2, 69, 2]],
        [[0, 71, 1], [1, 67, .5], [1.5, 69, .5], [2, 71, 2]], [[0, 74, 1], [1, 71, .5], [1.5, 72, .5], [2, 74, 2]],
        [[0, 76, 1], [1, 72, .5], [1.5, 74, .5], [2, 76, 2]], [[0, 78, 1], [1, 74, .5], [1.5, 76, .5], [2, 78, 2]],
        [[0, 78, 4]], [[0, 75, 4]]] } };
  const MU = { out: null, menu: null, game: null, bus: null, want: '', lvl: -1, sw: -9, gl: -1, I: .2, boss: false, waves: false, s: { menu: { nb: 0, bi: 0, lt: -99 }, game: { nb: 0, bi: 0 } } };
  // the music's mix bus: a concert-hall reverb send, a rumble cut, a glue compressor and a soft clipper that never lets the
  // peak past 0.85 (-1.4 dBFS) before the volume. Takes any context, so a test renders exactly what is heard.
  function muChain(c, dest) {
    const gn = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const inp = gn(1), send = gn(.34), cv = c.createConvolver(), lp = c.createBiquadFilter(), hp = c.createBiquadFilter(), cmp = c.createDynamicsCompressor(), sh = c.createWaveShaper();
    // the reverb: a generated impulse, 2.4 s of darkening, decaying stereo noise
    const sr = c.sampleRate, len = Math.floor(sr * 2.4), ir = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lo = 0; for (let i = 0; i < len; i++) { const k = i / len; lo += (Math.random() * 2 - 1 - lo) * (.5 - .42 * k); d[i] = lo * Math.pow(1 - k, 2.6) * (i < sr * .012 ? i / (sr * .012) : 1); } }
    cv.buffer = ir; cv.normalize = true; lp.type = 'lowpass'; lp.frequency.value = 5200; hp.type = 'highpass'; hp.frequency.value = 40; hp.Q.value = .6;
    cmp.threshold.value = -18; cmp.knee.value = 12; cmp.ratio.value = 3; cmp.attack.value = .008; cmp.release.value = .25;
    const n = 2048, cu = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .6 ? a : .6 + .25 * Math.tanh((a - .6) / .25)); }
    sh.curve = cu; sh.oversample = '2x';
    inp.connect(hp); inp.connect(send); send.connect(lp); lp.connect(cv); cv.connect(hp); hp.connect(cmp); cmp.connect(sh); sh.connect(dest);
    return inp;
  }
  function muInit(c) {
    const gn = v => { const g = c.createGain(); g.gain.value = v; return g; };
    MU.out = gn(0); MU.out.connect(c.destination); MU.bus = muChain(c, MU.out);
    MU.menu = gn(0); MU.game = gn(0); MU.menu.connect(MU.bus); MU.game.connect(MU.bus);
  }
  // the phone's ringer / silent switch: ask for the 'playback' audio session so the game is heard with the ringer off
  // (iPhone Safari 17+ and the app; the app also sets it natively). Older iPhones: a silent looping media element does it.
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let unmuteEl = null;
  function auSession() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    if (!IOS || navigator.audioSession || AX.hidden) return;
    try {
      if (!unmuteEl) { unmuteEl = document.createElement('audio'); unmuteEl.setAttribute('playsinline', ''); unmuteEl.setAttribute('x-webkit-airplay', 'deny'); unmuteEl.loop = true; unmuteEl.preload = 'auto';
        unmuteEl.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA'; }
      if (unmuteEl.paused) { const p = unmuteEl.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  auSession();
  // the instruments: they take any context and output, so a test can render them offline
  function muPad(c, out, notes, t, dur, vol, lp) {
    const f = c.createBiquadFilter(), g = c.createGain(), end = t + dur + 1.8;
    f.type = 'lowpass'; f.Q.value = .7; f.frequency.setValueAtTime(lp * .55, t); f.frequency.linearRampToValueAtTime(lp, t + dur * .5); f.frequency.linearRampToValueAtTime(lp * .55, end);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(2.5, dur * .35)); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, end);
    for (const m of notes) for (const d of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d + (Math.random() * 4 - 2); o.connect(f); o.start(t); o.stop(end + .05); }
    f.connect(g); g.connect(out);
  }
  function muBell(c, out, f, t, dur, vol) {   // a music box / far bell: a sine and an inharmonic overtone
    const g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.76; g2.gain.value = .18;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur * .5);
  }
  function muBass(c, out, f, t, dur, vol) {
    const g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; g2.gain.value = .25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 1.2); g.gain.setValueAtTime(vol, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur + .8);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + dur + .9); o2.stop(t + dur + .9);
  }
  function muPluck(c, out, f, t, vol, lp) {   // the pulse: a muted, low pluck
    const g = c.createGain(), o = c.createOscillator(), fl = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); fl.type = 'lowpass'; fl.frequency.value = lp; fl.Q.value = 2;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + .26);
  }
  function muTick(c, out, t, vol, buf) {   // a faint ticking hat
    if (!buf) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .04);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + .05);
  }
  function muTrem(c, out, notes, t, dur, vol, rate) {   // the boss: a trembling high cluster, like nervous strings
    const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); const st = 1 / rate; for (let k = 0; k * st < dur; k++) { const a = vol * Math.min(1, (k + 1) * st / .6) * Math.min(1, (dur - k * st) / .6); g.gain.setValueAtTime(a, t + k * st); g.gain.setValueAtTime(a * .25, t + k * st + st * .5); }
    g.gain.setValueAtTime(0, t + dur);
    for (const m of notes) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.connect(f); o.start(t); o.stop(t + dur + .05); }
    f.connect(g); g.connect(out);
  }
  // the band: drums, a synth bass and a lead
  function muKick(c, out, t, vol) {
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .12);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .34);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + .36);
  }
  function muSnare(c, out, t, vol, buf) {
    if (buf) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = .6;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .2); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + .22); }
    const o = c.createOscillator(), g2 = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + .08);
    g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(vol * .7, t + .003); g2.gain.exponentialRampToValueAtTime(.0001, t + .11); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + .13);
  }
  function muHat(c, out, t, vol, buf, open) {
    if (!buf) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = open ? .22 : .045;
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = 7200; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .02);
  }
  function muSynBass(c, out, f, t, dur, vol, lp) {   // a short, round saw bass with a filter pluck
    const o = c.createOscillator(), o2 = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(), e = t + dur;
    o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f / 2;
    fl.type = 'lowpass'; fl.Q.value = 4; fl.frequency.setValueAtTime(lp, t); fl.frequency.exponentialRampToValueAtTime(lp * .35, t + Math.min(.25, dur));
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.setValueAtTime(vol, e - .04); g.gain.exponentialRampToValueAtTime(.0001, e + .05);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(e + .08); o2.stop(e + .08);
  }
  function muLead(c, out, f, t, dur, vol, lp) {   // two detuned squares through a filter, with a little vibrato on long notes
    const g = c.createGain(), fl = c.createBiquadFilter(), e = t + dur, os = [];
    fl.type = 'lowpass'; fl.Q.value = 1.5; fl.frequency.setValueAtTime(lp * 1.6, t); fl.frequency.exponentialRampToValueAtTime(lp, t + .15);
    for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.detune.value = d; o.connect(fl); os.push(o); }
    if (dur > .5) { const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .012, t + dur * .6); v.connect(vg); for (const o of os) vg.connect(o.frequency); v.start(t); v.stop(e + .1); }
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.setValueAtTime(vol * .8, e - .05); g.gain.exponentialRampToValueAtTime(.0001, e + .12);
    fl.connect(g); g.connect(out); for (const o of os) { o.start(t); o.stop(e + .15); }
  }
  // the orchestra (the heroic menu theme)
  function muBrass(c, out, notes, t, dur, vol, bright) {   // horns / trombones: stacked saws that bloom open, a slow swell, a touch of vibrato
    const f = c.createBiquadFilter(), g = c.createGain(), e = t + dur, at = Math.min(.12, dur * .3);
    f.type = 'lowpass'; f.Q.value = 1.7; f.frequency.setValueAtTime(bright * .3, t); f.frequency.exponentialRampToValueAtTime(bright, t + at + .06); f.frequency.exponentialRampToValueAtTime(bright * .6, e + .1);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.setValueAtTime(vol * .85, e - .04); g.gain.exponentialRampToValueAtTime(.0001, e + .28);
    const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 4.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(dur > .8 ? 5 : 0, t + dur * .7); v.connect(vg); v.start(t); v.stop(e + .3);
    for (const m of notes) for (const d of [-5, 4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; vg.connect(o.detune); o.connect(f); o.start(t); o.stop(e + .3); }
    f.connect(g); g.connect(out);
  }
  function muStr(c, out, m, t, len, vol, lp) {   // a short bowed string stroke (the gallop under everything)
    const f = c.createBiquadFilter(), g = c.createGain(), e = t + len;
    f.type = 'lowpass'; f.Q.value = .8; f.frequency.value = lp;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .018); g.gain.exponentialRampToValueAtTime(vol * .5, e); g.gain.exponentialRampToValueAtTime(.0001, e + .07);
    for (const d of [-8, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(e + .1); }
    f.connect(g); g.connect(out);
  }
  function muChoir(c, out, notes, t, dur, vol) {   // a wordless 'aah': saws through two vowel formants, slow in and out
    const g = c.createGain(), mix = c.createGain(), end = t + dur + 1.2; mix.gain.value = 1;
    for (const [fq, q, a] of [[730, 6, 1], [1090, 7, .55], [2440, 8, .18]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fq; b.Q.value = q; const bg = c.createGain(); bg.gain.value = a; mix.connect(b); b.connect(bg); bg.connect(g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(1.4, dur * .4)); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, end);
    for (const m of notes) for (const d of [-11, 12]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(mix); o.start(t); o.stop(end + .05); }
    g.connect(out);
  }
  function muTaiko(c, out, t, vol, buf) {   // a big war drum: a low skin thump and a slap
    // (the shell's 190 Hz knock and the slap are what a phone speaker plays; the 60 Hz body is for headphones)
    const o = c.createOscillator(), g = c.createGain(), o2 = c.createOscillator(), g3 = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(60, t + .16);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * .8, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(g); g.connect(out); o.start(t); o.stop(t + .62);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(230, t); o2.frequency.exponentialRampToValueAtTime(175, t + .1); g3.gain.setValueAtTime(.0001, t); g3.gain.exponentialRampToValueAtTime(vol * .5, t + .004); g3.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o2.connect(g3); g3.connect(out); o2.start(t); o2.stop(t + .24);
    if (buf) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(); s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 680; f.Q.value = 1.2;
      g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(vol * .75, t + .003); g2.gain.exponentialRampToValueAtTime(.0001, t + .12); s.connect(f); f.connect(g2); g2.connect(out); s.start(t, Math.random()); s.stop(t + .14); }
  }
  function muTimp(c, out, m, t, vol) {   // timpani: a tuned, booming drum that rings
    const f = mtof(m), g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
    for (const [k, a] of [[1, 1], [1.5, .45], [1.98, .25]]) { const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * k * 1.03, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .08); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.65); }
    g.connect(out);
  }
  function muSwell(c, out, t, dur, vol, buf) {   // a cymbal rising into the next downbeat, then the crash
    if (!buf) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), e = t + dur;
    s.buffer = buf; s.loop = true; f.type = 'highpass'; f.frequency.value = 5200;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * .6, e - .02); g.gain.setValueAtTime(vol, e); g.gain.exponentialRampToValueAtTime(.0001, e + 1.8);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(e + 1.9);
  }
  // one beat of 'Dead End Rising' (DER). st.bi < 0 is the intro (-16..-1), then the 128-beat loop forever
  const thPc = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12;   // the pitch class's note in [lo, lo + 11]
  function muTheme(c, st, t, out, o, spb, at) {
    const buf = o.buf, b = ((st.bi % 4) + 4) % 4, intro = st.bi < 0;
    const bar = intro ? 4 + Math.floor(st.bi / 4) : Math.floor(st.bi / 4) % DER.bars, sec = intro ? 'I' : 'AABR'[bar >> 3], k = intro ? bar : bar & 7;
    const A2 = !intro && bar >= 8 && bar < 16, [pc, mi] = DER.ch[sec][k], lo = thPc(pc, 50), hi = lo + 7, bass = thPc(pc, 36), tri = [0, mi ? 3 : 4, 7].map(i => thPc(pc, 55) + i);
    const brass = (notes, bt, d, v, br) => muBrass(c, out, notes, at(bt - b), d * spb * .94, v, br);
    const str = (m, bt, len, v, lp) => muStr(c, out, m, at(bt), len * spb, v, lp || 3400);
    // the strings' ostinato
    if (sec === 'I') { const v = .014 + k * .006; str(lo, 0, .45, v); if (k >= 2) { str(lo, .5, .2, v * .8); str(hi, .75, .2, v * .8); } }
    else if (sec === 'A') { const v = A2 ? .034 : .03; str(b === 3 ? lo + 12 : lo, 0, .42, v); str(lo, .5, .2, v * .8); str(hi, .75, .2, v * .8); }
    else if (sec === 'B') { const v = .032; str(lo, 0, .22, v); str(lo + 12, .5, .22, v * .85, 3200); if (b % 2) str(hi, .75, .18, v * .7);
      str(tri[(b + (k & 1)) % 3] + 12, 0, .9, .013, 4200); }   // violins above, a stroke a beat
    else if (k < 4) { str(lo, 0, .4, .016 + k * .003, 1300); str(lo, .5, .4, .012 + k * .003, 1300); }
    else { const v = .02 + (k - 4) * .006 + b * .0015; for (let q = 0; q < 4; q++) str(q === 2 ? hi : q === 3 ? lo + 12 : lo, q / 4, .2, v * (q ? .8 : 1), 1800 + (k - 4) * 300); }
    // on each downbeat: the low strings (cellos and basses) hold the root, the choir and the trombones join when it builds
    if (b === 0) {
      muPad(c, out, [bass + 12, bass + 19], t, 4 * spb, sec === 'I' ? .009 : sec === 'R' && k < 4 ? .011 : .014, sec === 'B' ? 1000 : 750);
      if (A2) muChoir(c, out, tri, t, 4 * spb, .018);
      if (sec === 'B') { muChoir(c, out, tri.map(m => m + 12), t, 4 * spb, .022); muBrass(c, out, [bass + 12, bass + 19], t, 4 * spb * .95, .014, 900); }
      if (sec === 'R' && k >= 4) muChoir(c, out, tri, t, 4 * spb, .012 + (k - 4) * .004);
    }
    // the drums: timpani on the bar, war drums (taiko), a frame-drum snare when it is full, cymbal swells into each new section
    if (sec === 'I') { if (b === 0) muTimp(c, out, bass + 12, t, .1 + k * .03); if (k === 3) { muTaiko(c, out, t, .1 + b * .04, buf); muTaiko(c, out, at(.5), .12 + b * .04, buf); }
      if (k === 3 && b === 0) muSwell(c, out, t, 4 * spb, .05, buf); }
    else if (sec === 'A') {
      if (b === 0) muTimp(c, out, bass + 12, t, .16);
      if (b === 0) muTaiko(c, out, t, .22, buf); if (b === 2) muTaiko(c, out, t, .18, buf); if (b === 1) muTaiko(c, out, at(.5), .1, buf);
      if (A2) { if (b === 3) muTaiko(c, out, at(.5), .12, buf); if (b === 1 || b === 3) muSnare(c, out, t, .03, buf); muTick(c, out, at(.5), .012, buf); }
      if (k === 7 && b === 3) { muTaiko(c, out, t, .18, buf); muTaiko(c, out, at(.25), .14, buf); muTaiko(c, out, at(.5), .2, buf); muTaiko(c, out, at(.75), .24, buf); }
      if (k === 7 && b === 2 && !A2) muSwell(c, out, t, 2 * spb, .045, buf);
      if (k === 6 && b === 0 && A2) muSwell(c, out, t, 8 * spb, .06, buf);
    } else if (sec === 'B') {
      if (b === 0 || b === 2) muTimp(c, out, bass + 12, t, b ? .12 : .17);
      muTaiko(c, out, t, b === 0 ? .24 : b === 2 ? .21 : .13, buf); if (b === 0 || b === 2) muTaiko(c, out, at(.75), .12, buf);
      if (b === 1 || b === 3) muSnare(c, out, t, .04, buf); for (let q = 0; q < 2; q++) muTick(c, out, at(q / 2), q ? .01 : .014, buf);
      if (k === 3 && b === 2) muSwell(c, out, t, 2 * spb, .045, buf);
    } else {
      if (k < 4) { if (b === 0 || b === 2) muTimp(c, out, bass + 12, t, .07 + k * .02); }
      else if (k < 6) { muTaiko(c, out, t, .14 + (k - 4) * .04 + b * .01, buf); if (b === 0) muTimp(c, out, bass + 12, t, .14); }
      else { for (let q = 0; q < (k === 6 ? 2 : 4); q++) muTaiko(c, out, at(q / (k === 6 ? 2 : 4)), .12 + (k - 6) * .05 + b * .015, buf);
        for (let q = 0; q < 4; q++) muSnare(c, out, at(q / 4), .008 + ((k - 6) * 4 + b + q / 4) * .0045, buf);
        if (b === 0) muTimp(c, out, bass + 12, t, .14 + (k - 6) * .05); }
      if (k === 6 && b === 0) muSwell(c, out, t, 8 * spb, .07, buf);
    }
    // the horn line
    for (const [bt, m, d] of DER.m[sec][k]) if (Math.floor(bt) === b) {
      if (sec === 'I') brass([m, m - 12], bt, d, .022 + k * .004, 1700 + k * 200);
      else if (sec === 'A') brass(A2 ? [m, m - 12] : [m], bt, d, A2 ? .044 : .05, A2 ? 3000 : 2500);
      else if (sec === 'B') brass([m, m - 12], bt, d, .046, 3400);
      else brass(k >= 6 ? [m, m - 12] : [m], bt, d, .034 + k * .003, 1800 + k * 200);
    }
  }
  // one beat of a song. st: { bi } (beat count); o: { I intensity 0..1, boss, waves, noise buffer }
  function muBeat(c, th, st, t, out, o) {
    if (th === 'menu') { const Sg = songNow(); if (Sg) { songBeat(c, Sg, st, t, out, o); return; } const spb = 60 / muBpm(th, o); muTheme(c, st, t, out, o, spb, k => t + k * spb); return; }
    const T0 = MTH[th], bpc = T0.bpc, b = st.bi % bpc, ci = Math.floor(st.bi / bpc) % T0.chords.length, cyc = Math.floor(st.bi / (bpc * T0.chords.length));
    const ch = T0.chords[ci], root = T0.roots[ci], spb = 60 / muBpm(th, o), buf = o.buf, at = k => t + k * spb;
    const mel = (M, up, vol, lp) => { for (const [bt, m, d] of M[ci]) if (Math.floor(bt) === b) muLead(c, out, mtof(m + up), at(bt - b), d * spb * .92, vol, lp); };
    // the run
    const I = o.I, hard = o.waves || o.boss, sec = cyc % 4;   // 0 groove, 1 lead, 2 answer, 3 breakdown
    const brk = sec === 3 && !o.boss;
    if (b === 0) muPad(c, out, ch.map(m => m - 12).concat([ch[0]]), t, bpc * spb, brk ? .03 : .018, brk ? 900 : 500 + I * 600);
    // drums
    if (!brk) {
      if (b === 0 || b === 2 || hard) muKick(c, out, t, .2 + I * .05);
      if (I > .4 && (b === 1 || b === 3)) muKick(c, out, at(.5), .12);
      if (b === 1 || b === 3) muSnare(c, out, t, .075 + I * .03, buf);
      const n = I > .5 || hard ? 4 : 2; for (let k = 0; k < n; k++) muHat(c, out, at(k / n), (k % 2 ? .022 : .016) + I * .01, buf, b === 3 && k === n - 1 && sec === 1);
      if (o.boss && b === 3) for (let k = 1; k < 4; k++) muSnare(c, out, at(k / 4), .03 * k, buf);   // a roll into each bar
    } else if (b === 0) muKick(c, out, t, .1);
    // bass: 8ths with an octave jump, halved in the breakdown
    const bl = hard ? 900 + I * 600 : 420 + I * 500;
    if (brk) { if (b % 2 === 0) muSynBass(c, out, mtof(root), t, spb * 1.8, .07, 380); }
    else { muSynBass(c, out, mtof(root), t, spb * .45, .08, bl); muSynBass(c, out, mtof(root + (b === 3 ? 12 : b === 1 ? 7 : 0)), at(.5), spb * .45, .07, bl); }
    // arp in the groove and the breakdown, the melodies on top
    if (sec === 0 || brk) for (let k = 0; k < 2; k++) muPluck(c, out, mtof(ch[(b * 2 + k) % 3] + 12 + (brk ? 12 : 0)), at(k / 2), .03 + I * .01, 1400 + I * 800);
    if (sec === 1) mel(T0.mel, 0, .04 + I * .008, 1500 + I * 900);
    if (sec === 2) mel(T0.mel2, 0, .042 + I * .008, 1700 + I * 900);
    if (o.boss && b % 2 === 0) muTrem(c, out, [root + 37, root + 38], t, spb * 2, .014, 9);
  }
  const muBpm = (th, o) => th === 'menu' ? (songNow() ? songNow().bpm : MTH.menu.bpm) : (o.waves ? 118 : MTH.game.bpm) + (o.boss ? 10 : 0);
  // called by auTick: crossfades, the ducking when paused, intensity, and scheduling half a second ahead
  function muStep(c) {
    const now = c.currentTime, st = K.state, inRun = !K.bot && (st === 'play' || st === 'paused') || DH.on && !!DH.run;   // a Dead Highway level is a match too
    // music is for the loading screen and the menus only: a match is played to the town's own sounds
    const want = inRun ? '' : 'menu', g = GS;   // owner's call: the song plays on the loading screen, the menus and the headquarters only, never in a match
    MU.waves = !!(g && g.mode === 'zombie');
    MU.boss = !!(inRun && g && (g.z && g.z.boss && !g.z.boss.dead || g.mis && g.mis.boss && !g.mis.boss.dead));
    const tI = !inRun || !g ? .2 : (MU.waves ? .45 : .22) + Math.min(.25, (g.stars || 0) * .05) + (MU.boss ? .35 : 0);
    MU.I += (cl(tI, 0, 1) - MU.I) * .08;
    const gl = 0;
    const sk = songKey(); if (sk !== MU.sk) { if (MU.sk) { MU.s.menu.nb = 0; MU.s.menu.lt = -99; } MU.sk = sk; }   // a new theme picked in Settings: it starts from its intro
    if (want !== MU.want) { MU.want = want; MU.sw = now; if (want === 'menu' && !MU.s.menu.nb) MU.s.menu.lt = -99; }   // back from a run: the theme starts over, intro and all
    const lvl = want !== 'menu' ? 0 : inRun ? (st === 'paused' ? .75 : .55) : 1;   // under a match it sits back so the action is heard
    if (lvl !== MU.lvl) { MU.lvl = lvl; const m = MU.menu.gain; hold(m, now); m.setTargetAtTime(lvl, now, lvl ? .5 : 1.1); }
    if (gl !== MU.gl) { MU.gl = gl; const q = MU.game.gain; hold(q, now); q.setTargetAtTime(gl, now, gl > 0 && gl < 1 ? .3 : 1.1); }
    if (AX.hidden || (K.save && K.save.mute) || auV('vMus') <= 0) { MU.s.menu.nb = MU.s.game.nb = 0; return; }
    const o = { I: MU.I, boss: MU.boss, waves: MU.waves, buf: AU.white };
    for (const th of ['menu', 'game']) {
      const s = MU.s[th]; if ((MU.want !== th && (th === 'game' || now - MU.sw > 5)) ) { s.nb = 0; continue; }
      // (re)start on a bar; the theme starts again from its intro after a few seconds of silence (first play, back from a run)
      if (s.nb < now) { s.nb = now + .12; s.bi = th === 'menu' && now - s.lt > 3 ? -16 : Math.ceil(s.bi / MTH[th].bpc) * MTH[th].bpc; }
      while (s.nb < now + .6) { muBeat(c, th, s, s.nb, th === 'menu' ? MU.menu : MU.game, o); s.lt = s.nb; s.nb += 60 / muBpm(th, o); s.bi++; }
    }
  }

  /* ---------- the ticker, gestures, the page going away and coming back ---------- */
  function auWatch(c) {
    if (AX.watched === c) return; AX.watched = c;
    try { c.addEventListener('statechange', () => { if (c.state !== 'running' && !document.hidden && !AX.hidden) { try { c.resume().catch(() => {}); } catch (e) {} } }); } catch (e) {}
  }
  function auTick() {
    try {
      if (!AX.kit && typeof K === 'object' && K.sfx) auKitWrap();
      const c = K.ac; if (!c) return; auWatch(c);
      if (AX.hidden || c.state !== 'running') return;
      const key = (K.save && K.save.mute ? 1 : 0) + ',' + auV('vMus') + ',' + auV('vSfx') + ',' + auV('vAmb');
      if (key !== AX.key) { AX.key = key; auApply(.08); }
      if (MU.out) muStep(c);
      // ambience only lives in a real run: quiet when the run stops, torn down if it does not come back soon
      if (AMB.n && (K.state !== 'play' || K.bot)) { const n = performance.now(); if (!AX.offT) { AX.offT = n; ambQuiet(); } else if (n - AX.offT > 2500) { ambKill(); AX.offT = 0; } }
    } catch (e) {}
  }
  function auGesture() {
    try {
      AX.gest = performance.now(); auSession(); tapPill(false);
      if (!AX.kit) auKitWrap();
      const c = K.audio ? K.audio() : K.ac; if (!c) return;   // the kit makes the context on a gesture too (on the canvas)
      auWatch(c);
      if (c.state !== 'running' && !document.hidden) { AX.hidden = false; try { c.resume().catch(() => {}); } catch (e) {} }
      if (!MU.out && auInit()) { muInit(c); AX.key = ''; auApply(.3); }
    } catch (e) {}
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, auGesture, true);
  // the menu theme on the loading screen: the phone app may play sound straight away, so the music starts with the
  // loading screen there; a browser keeps the audio asleep until the first tap (auGesture then wakes it)
  function muBoot() {
    try {
      if (MU.out || typeof K !== 'object' || !K.audio || (K.save && K.save.mute)) return;
      const c = K.audio(); if (!c) return; auWatch(c);
      if (c.state !== 'running') { try { c.resume().catch(() => {}); } catch (e) {} }
      if (auInit()) { muInit(c); AX.key = ''; auApply(.6); }
      setTimeout(() => { try { if (c.state !== 'running' && !AX.gest) tapPill(true); } catch (e) {} }, 600);
    } catch (e) {}
  }
  // a browser will not play sound before the first touch: say so on the loading screen, gone on the first tap
  let pillEl = null;
  function tapPill(on) {
    try {
      if (on && !pillEl) { pillEl = document.createElement('div'); pillEl.id = 'wcTapPill'; /* HQ: hidden over the headquarters */ pillEl.textContent = '\u{1F50A} Tap anywhere for music';
        pillEl.style.cssText = 'position:fixed;left:50%;top:31%;transform:translateX(-50%);z-index:2147483000;white-space:nowrap;padding:10px 18px;border-radius:99px;background:rgba(8,10,14,.92);border:2px solid rgba(255,210,63,.85);animation:debPill 1.6s ease-in-out infinite;color:#fff;font:800 14px Nunito,system-ui,sans-serif;letter-spacing:.3px;pointer-events:none;box-shadow:0 4px 18px rgba(0,0,0,.4)';
        const ks = document.createElement('style'); ks.textContent = '@keyframes debPill{0%,100%{opacity:1}50%{opacity:.6}}'; pillEl.appendChild(ks); document.body.appendChild(pillEl); }
      if (!on && pillEl) { pillEl.remove(); pillEl = null; }
    } catch (e) {}
  }
  setTimeout(muBoot, 0);
  document.addEventListener('visibilitychange', () => {
    try {
      const c = typeof K === 'object' && K.ac; if (!c) return;
      if (document.hidden) {
        AX.hidden = true; auApply(.04); try { if (unmuteEl) unmuteEl.pause(); } catch (e) {}
        setTimeout(() => { try { if (document.hidden && c.state === 'running') c.suspend().catch(() => {}); } catch (e) {} }, 250);
      } else {
        AX.hidden = false; AX.key = ''; auSession();
        try { c.resume().then(() => { AX.key = ''; auApply(.3); }).catch(() => {}); } catch (e) {}   // iOS may refuse until the next tap: auGesture resumes then
        auApply(.3);
      }
    } catch (e) {}
  });
  // a soft tap for menu buttons (once per tap; skipped when the button already made its own sound)
  const UI_SEL = 'button, .wt-tile, [data-a], [data-v], [data-o]';
  document.addEventListener('click', e => {
    try {
      if (K.state === 'play' || AX.clickE === e) return; AX.clickE = e;
      const el = e.target && e.target.closest ? e.target.closest(UI_SEL) : null; if (!el || el.disabled) return;
      if (performance.now() - AX.uiT < 80) return;
      const lab = ((el.getAttribute('aria-label') || '') + ' ' + (el.textContent || '')).trim().toUpperCase();
      SFX(/^(BACK|CLOSE|X|CANCEL)\b/.test(lab) ? 'uiback' : 'ui');
    } catch (err) {}
  });
  setInterval(auTick, 200);
  // test hooks (GAME.test is made in 90-end.js, after this file)
  setTimeout(() => {
    try {
      auKitWrap();
      if (!GAME.test) return;
      GAME.test.amb = { vol: auVol, song: k => { if (k !== undefined) S.set.song = k; return songKey(); },
        state: () => ({ ctx: K.ac ? K.ac.state : 'none', music: !!MU.out, song: MU.want === 'menu' && MU.s.menu.nb > 0, bar: MU.s.menu.bi >> 2, want: MU.want, I: +MU.I.toFixed(2), boss: MU.boss, amb: !!AMB.n, s: Object.assign({}, AMB.s), live: AU.live, uiLive: AX.uiLive,
          vol: { vMus: auV('vMus'), vSfx: auV('vSfx'), vAmb: auV('vAmb') },
          gains: { sfx: AU.sfxV && AU.sfxV.gain.value, amb: AU.ambV && AU.ambV.gain.value, ui: AU.uiG && AU.uiG.gain.value, mus: MU.out && MU.out.gain.value, menu: MU.menu && MU.menu.gain.value, game: MU.game && MU.game.gain.value,
            loops: AMB.n ? AMB.n.gains.map(g => g.gain.value) : null } }),
        // render a theme or an SFX offline and measure it: { peak, rms } (the music at the current volume setting)
        render: async (what, secs = 6, o = {}) => {
          // o: { sr, bi (start beat: -16 = the theme's intro), full (true: at full scale, without the volume setting), pcm }
          const sr = o.sr || 22050, oc = new OfflineAudioContext(2, Math.floor(sr * secs), sr), out = oc.createGain();
          out.connect(oc.destination);
          if (what === 'menu' || what === 'game') {
            out.gain.value = o.full ? 1 : auV('vMus') * MUS_LVL; const st = { bi: o.bi || 0 }, opt = Object.assign({ I: .3, boss: false, waves: false, buf: AU.white }, o), bus = muChain(oc, out);
            let t = .05; const fill = u => { while (t < Math.min(u, secs)) { muBeat(oc, what, st, t, bus, opt); st.bi++; t += 60 / muBpm(what, opt); } };
            fill(.6); for (let q = .25; q < secs - .3; q += .25) { const u = q + .6; oc.suspend(q).then(() => { fill(u); oc.resume(); }); }   // a look-ahead, as live
          } else {
            if (!auInit()) return null; const keep = { ctx: AU.ctx, fx: AU.fx, verbIn: AU.verbIn, uiG: AU.uiG, last: AU.last, bot: K.bot, gest: AX.gest };
            const sink = oc.createGain(); sink.gain.value = 0; sink.connect(oc.destination);
            AU.ctx = oc; AU.fx = out; AU.verbIn = sink; AU.uiG = out; AU.last = {}; AU.off = true; AX.gest = performance.now();
            out.gain.value = AU_UI[what] ? UI_LVL * auV('vSfx') : auV('vSfx');
            try { SFX(what, o); } finally { Object.assign(AU, { ctx: keep.ctx, fx: keep.fx, verbIn: keep.verbIn, uiG: keep.uiG, last: keep.last }); AU.off = false; AX.gest = keep.gest; }
          }
          const buf = await oc.startRendering(); let peak = 0, sum = 0, n = 0;
          if (o.pcm) { const L = buf.getChannelData(0), R = buf.getChannelData(1), q = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { q[2 * i] = cl(L[i], -1, 1) * 32767; q[2 * i + 1] = cl(R[i], -1, 1) * 32767; } let bin = ''; const u = new Uint8Array(q.buffer); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { sr, b64: btoa(bin) }; }   // for previews
          for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; } }
          return { peak: +peak.toFixed(4), rms: +Math.sqrt(sum / n).toFixed(5), finite: isFinite(peak) && isFinite(sum) };
        },
      };
    } catch (e) {}
  }, 0);
