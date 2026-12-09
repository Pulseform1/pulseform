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
  //   music      MU.menu (title / game over) and MU.game (the run; ducked when paused) crossfade -> MU.out (vMus, mute,
  //              visibility) -> destination, plus a ping-pong echo. Built on the first user gesture; notes are scheduled
  //              a beat ahead by auTick (every 200 ms), so nothing is created per frame.
  //   page       hidden: everything fades and the context is suspended; back: resumed (on the next gesture if the browser
  //              insists, e.g. iOS, or after a phone call left it 'interrupted').
  const AUV_DEF = { vMus: .55, vSfx: 1, vAmb: .8 }, AMB_LVL = 1, MUS_LVL = .7, UI_LVL = .6;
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

  /* ---------- music: an eerie menu theme and a low, tense bed for the run ---------- */
  // chords are MIDI notes; motif: [beat, note] per chord (8 beats a chord)
  const MTH = {
    menu: { bpm: 64, bpc: 8, chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], roots: [45, 41, 38, 40],
      motif: [[[0, 76], [1, 72], [2, 69], [3, 71], [4.5, 72], [6, 64]], [[0, 72], [1, 69], [2, 65], [3.5, 69], [5, 72], [6, 76]], [[0, 74], [1, 77], [2, 74], [3, 69], [5, 65]], [[0, 71], [1.5, 68], [3, 64], [4, 71], [6, 68]]] },
    game: { bpm: 84, bpc: 8, chords: [[50, 53, 57], [46, 50, 53], [48, 51, 55], [45, 49, 52]], roots: [38, 34, 36, 33] },
  };
  const MU = { out: null, menu: null, game: null, send: null, want: '', sw: -9, gl: -1, I: .2, boss: false, waves: false, s: { menu: { nb: 0, bi: 0 }, game: { nb: 0, bi: 0 } } };
  function muInit(c) {
    const gn = v => { const g = c.createGain(); g.gain.value = v; return g; };
    MU.out = gn(0); MU.out.connect(c.destination);
    MU.send = gn(.32); const dl = c.createDelay(1.5), dr = c.createDelay(1.5), f1 = gn(.38), f2 = gn(.38), lp = c.createBiquadFilter();
    dl.delayTime.value = .47; dr.delayTime.value = .71; lp.type = 'lowpass'; lp.frequency.value = 1800;
    const pl = c.createStereoPanner ? c.createStereoPanner() : gn(1), pr = c.createStereoPanner ? c.createStereoPanner() : gn(1); if (pl.pan) { pl.pan.value = -.5; pr.pan.value = .5; }
    MU.send.connect(lp); lp.connect(dl); dl.connect(pl); pl.connect(MU.out); dl.connect(f1); f1.connect(dr); dr.connect(pr); pr.connect(MU.out); dr.connect(f2); f2.connect(lp);
    MU.menu = gn(0); MU.game = gn(0);
    for (const b of [MU.menu, MU.game]) { b.connect(MU.out); b.connect(MU.send); }
  }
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
  // one beat of a theme. st: { bi } (beat count); o: { I intensity 0..1, boss, waves, noise buffer }
  function muBeat(c, th, st, t, out, o) {
    const T0 = MTH[th], bpc = T0.bpc, b = st.bi % bpc, ci = Math.floor(st.bi / bpc) % T0.chords.length, cyc = Math.floor(st.bi / (bpc * T0.chords.length));
    const ch = T0.chords[ci], root = T0.roots[ci], spb = 60 / muBpm(th, o);
    if (th === 'menu') {
      if (b === 0) { muPad(c, out, ch, t, bpc * spb, .02, 1100); muBass(c, out, mtof(root), t, bpc * spb, .05); }
      if (cyc % 3 !== 2) for (const [bt, m] of T0.motif[ci]) if (Math.floor(bt) === b) muBell(c, out, mtof(m + (cyc % 3 === 1 ? 12 : 0)), t + (bt - b) * spb, 2.4, .05);
      if (b === 4 && Math.random() < .25) muBell(c, out, mtof(ch[Math.floor(Math.random() * ch.length)] + 24), t, 3, .018);
      return;
    }
    const I = o.I;
    if (b === 0) { muPad(c, out, ch.map(m => m - 12).concat([ch[0]]), t, bpc * spb, .016 + I * .008, 320 + I * 700); muBass(c, out, mtof(root), t, bpc * spb, .06); }
    const acc = b % 4 === 0 ? 1.35 : 1, pv = (.022 + I * .022) * acc, lp = 380 + I * 900;
    muPluck(c, out, mtof(root + 12), t, pv, lp);
    if (o.waves || I > .55) muPluck(c, out, mtof(root + 12), t + spb / 2, pv * .6, lp);
    if (o.waves || o.boss) muTick(c, out, t + spb / 2, .006 + I * .008, o.buf);
    if (o.boss && b % 4 === 0) muTrem(c, out, [root + 37, root + 38], t, spb * 4, .012, 9);
    if ((b === 3 || b === 7) && Math.random() < .22) muBell(c, out, mtof(ch[Math.floor(Math.random() * ch.length)] + 24), t, 3.2, .016);
  }
  const muBpm = (th, o) => th === 'menu' ? MTH.menu.bpm : (o.waves ? 96 : MTH.game.bpm) + (o.boss ? 8 : 0);
  // called by auTick: crossfades, the ducking when paused, intensity, and scheduling half a second ahead
  function muStep(c) {
    const now = c.currentTime, st = K.state, inRun = !K.bot && (st === 'play' || st === 'paused');
    const want = inRun ? 'game' : 'menu', g = GS;
    MU.waves = !!(g && g.mode === 'zombie');
    MU.boss = !!(inRun && g && (g.z && g.z.boss && !g.z.boss.dead || g.mis && g.mis.boss && !g.mis.boss.dead));
    const tI = !inRun || !g ? .2 : (MU.waves ? .45 : .22) + Math.min(.25, (g.stars || 0) * .05) + (MU.boss ? .35 : 0);
    MU.I += (cl(tI, 0, 1) - MU.I) * .08;
    const gl = want !== 'game' ? 0 : st === 'paused' ? .35 : g && g.pl && g.pl.dead ? .4 : 1;
    if (want !== MU.want) { MU.want = want; MU.sw = now; const m = MU.menu.gain; hold(m, now); m.setTargetAtTime(want === 'menu' ? 1 : 0, now, 1.1); }
    if (gl !== MU.gl) { MU.gl = gl; const q = MU.game.gain; hold(q, now); q.setTargetAtTime(gl, now, gl > 0 && gl < 1 ? .3 : 1.1); }
    if (AX.hidden || (K.save && K.save.mute) || auV('vMus') <= 0) { MU.s.menu.nb = MU.s.game.nb = 0; return; }
    const o = { I: MU.I, boss: MU.boss, waves: MU.waves, buf: AU.white };
    for (const th of ['menu', 'game']) {
      const s = MU.s[th]; if (MU.want !== th && now - MU.sw > 5) { s.nb = 0; continue; }
      if (s.nb < now) { s.nb = now + .12; s.bi = Math.ceil(s.bi / MTH[th].bpc) * MTH[th].bpc; }   // (re)start on a chord
      while (s.nb < now + .6) { muBeat(c, th, s, s.nb, th === 'menu' ? MU.menu : MU.game, o); s.nb += 60 / muBpm(th, o); s.bi++; }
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
      AX.gest = performance.now();
      if (!AX.kit) auKitWrap();
      const c = K.audio ? K.audio() : K.ac; if (!c) return;   // the kit makes the context on a gesture too (on the canvas)
      auWatch(c);
      if (c.state !== 'running' && !document.hidden) { AX.hidden = false; try { c.resume().catch(() => {}); } catch (e) {} }
      if (!MU.out && auInit()) { muInit(c); AX.key = ''; auApply(.3); }
    } catch (e) {}
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, auGesture, true);
  document.addEventListener('visibilitychange', () => {
    try {
      const c = typeof K === 'object' && K.ac; if (!c) return;
      if (document.hidden) {
        AX.hidden = true; auApply(.04);
        setTimeout(() => { try { if (document.hidden && c.state === 'running') c.suspend().catch(() => {}); } catch (e) {} }, 250);
      } else {
        AX.hidden = false; AX.key = '';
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
      GAME.test.amb = { vol: auVol,
        state: () => ({ ctx: K.ac ? K.ac.state : 'none', music: !!MU.out, want: MU.want, I: +MU.I.toFixed(2), boss: MU.boss, amb: !!AMB.n, s: Object.assign({}, AMB.s), live: AU.live, uiLive: AX.uiLive,
          vol: { vMus: auV('vMus'), vSfx: auV('vSfx'), vAmb: auV('vAmb') },
          gains: { sfx: AU.sfxV && AU.sfxV.gain.value, amb: AU.ambV && AU.ambV.gain.value, ui: AU.uiG && AU.uiG.gain.value, mus: MU.out && MU.out.gain.value, menu: MU.menu && MU.menu.gain.value, game: MU.game && MU.game.gain.value,
            loops: AMB.n ? AMB.n.gains.map(g => g.gain.value) : null } }),
        // render a theme or an SFX offline and measure it: { peak, rms } (the music at the current volume setting)
        render: async (what, secs = 6, o = {}) => {
          const sr = 22050, oc = new OfflineAudioContext(2, Math.floor(sr * secs), sr), out = oc.createGain();
          out.connect(oc.destination);
          if (what === 'menu' || what === 'game') {
            out.gain.value = auV('vMus') * MUS_LVL; const st = { bi: 0 }, opt = Object.assign({ I: .3, boss: false, waves: false, buf: AU.white }, o);
            for (let t = .05; t < secs; t += 60 / muBpm(what, opt)) { muBeat(oc, what, st, t, out, opt); st.bi++; }
          } else {
            if (!auInit()) return null; const keep = { ctx: AU.ctx, fx: AU.fx, verbIn: AU.verbIn, uiG: AU.uiG, last: AU.last, bot: K.bot, gest: AX.gest };
            const sink = oc.createGain(); sink.gain.value = 0; sink.connect(oc.destination);
            AU.ctx = oc; AU.fx = out; AU.verbIn = sink; AU.uiG = out; AU.last = {}; AU.off = true; AX.gest = performance.now();
            out.gain.value = AU_UI[what] ? UI_LVL * auV('vSfx') : auV('vSfx');
            try { SFX(what, o); } finally { Object.assign(AU, { ctx: keep.ctx, fx: keep.fx, verbIn: keep.verbIn, uiG: keep.uiG, last: keep.last }); AU.off = false; AX.gest = keep.gest; }
          }
          const buf = await oc.startRendering(); let peak = 0, sum = 0, n = 0;
          for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; } }
          return { peak: +peak.toFixed(4), rms: +Math.sqrt(sum / n).toFixed(5), finite: isFinite(peak) && isFinite(sum) };
        },
      };
    } catch (e) {}
  }, 0);
