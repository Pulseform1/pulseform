  /* ================= theme music choices: three more original songs for the menus (Settings > Theme music) ================= */
  // Each song is written from scratch for this game and played by the synth in 79-ambience.js (no samples, nothing licensed).
  // They loop like 'Dead End Rising': a 4-bar intro on a fresh start (st.bi -16..-1), then four 8-bar sections forever.
  //   neon  'Neon Wreckage'  A minor, 108 bpm: a night-drive synth song. Pumping octave bass, four on the floor, a bright
  //                          arpeggio, a singing lead; the B section lifts, the C section drops out and builds back.
  //   dust  'Dust Devil'     D minor, 90 bpm: a desert western. A twangy galloping guitar, war drums, a lonely whistle,
  //                          a trumpet in the B section, low strings.
  //   last  'Last Light'     C minor, 76 bpm: quiet and uneasy. A music box over a heartbeat and a dark drone, a choir and
  //                          trembling strings when it swells, timpani at the peak.
  // Lines are [beat in the bar, MIDI note, length in beats] per bar; ch is [root pitch class (C = 0), minor] per bar.
  const SONG_LIST = [['dust', 'Dust Devil', 'Desert western (the theme)'], ['rising', 'Dead End Rising', 'Heroic orchestra'], ['neon', 'Neon Wreckage', 'Night-drive synths'], ['last', 'Last Light', 'Quiet and uneasy']];
  const SONGS = {
    neon: { bpm: 108, order: 'AABC',
      ch: { I: [[9, 1], [5, 0], [0, 0], [4, 0]], A: [[9, 1], [5, 0], [0, 0], [7, 0], [9, 1], [5, 0], [7, 0], [4, 0]],
        B: [[5, 0], [7, 0], [9, 1], [9, 1], [5, 0], [7, 0], [4, 0], [4, 0]], C: [[9, 1], [9, 1], [5, 0], [5, 0], [0, 0], [0, 0], [7, 0], [4, 0]] },
      m: { A: [[[0, 76, 1.5], [1.5, 74, .5], [2, 72, 1], [3, 71, .5], [3.5, 72, .5]], [[0, 69, 2], [2, 72, 1], [3, 77, 1]], [[0, 76, 1.5], [1.5, 72, .5], [2, 67, 1], [3, 72, 1]], [[0, 74, 3], [3, 71, 1]],
          [[0, 76, 1.5], [1.5, 74, .5], [2, 72, 1], [3, 76, .5], [3.5, 79, .5]], [[0, 81, 2], [2, 77, 1], [3, 72, 1]], [[0, 79, 1.5], [1.5, 77, .5], [2, 74, 1], [3, 71, 1]], [[0, 68, 2], [2, 71, 1], [3, 76, 1]]],
        B: [[[0, 81, 1], [1, 79, 1], [2, 77, 2]], [[0, 79, 1], [1, 77, 1], [2, 74, 2]], [[0, 76, 1], [1, 77, 1], [2, 79, 1], [3, 81, 1]], [[0, 84, 4]],
          [[0, 81, 1], [1, 84, 1], [2, 81, 1], [3, 77, 1]], [[0, 79, 1], [1, 83, 1], [2, 86, 2]], [[0, 83, 2], [2, 80, 2]], [[0, 76, 2], [2, 80, 1], [3, 83, 1]]] } },
    dust: { bpm: 90, order: 'ABAC',
      ch: { I: [[2, 1], [0, 0], [10, 0], [9, 0]], A: [[2, 1], [0, 0], [10, 0], [9, 0], [2, 1], [0, 0], [10, 0], [9, 0]],
        B: [[5, 0], [0, 0], [2, 1], [9, 0], [10, 0], [5, 0], [7, 1], [9, 0]], C: [[2, 1], [2, 1], [10, 0], [10, 0], [7, 1], [7, 1], [9, 0], [9, 0]] },
      m: { A: [[[0, 74, 1.5], [1.5, 77, .5], [2, 76, 1], [3, 74, 1]], [[0, 72, 2.5], [2.5, 69, .5], [3, 67, 1]], [[0, 70, 1], [1, 74, 1], [2, 77, 1.5], [3.5, 76, .5]], [[0, 73, 3], [3, 69, 1]],
          [[0, 74, 1.5], [1.5, 77, .5], [2, 81, 1], [3, 79, .5], [3.5, 77, .5]], [[0, 76, 1.5], [1.5, 72, .5], [2, 79, 2]], [[0, 77, 1], [1, 74, 1], [2, 70, 1], [3, 74, 1]], [[0, 73, 2], [2, 76, 1], [3, 69, 1]]],
        B: [[[0, 77, 2], [2, 81, 1], [3, 79, 1]], [[0, 76, 2], [2, 72, 2]], [[0, 74, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 79, .5]], [[0, 76, 4]],
          [[0, 74, 1], [1, 77, 1], [2, 82, 2]], [[0, 81, 1], [1, 77, 1], [2, 72, 2]], [[0, 70, 1], [1, 74, 1], [2, 79, 1], [3, 77, 1]], [[0, 76, 2], [2, 73, 2]]],
        C: [[[0, 62, 4]], [[0, 65, 4]], [[0, 70, 4]], [[0, 69, 4]], [[0, 67, 4]], [[0, 70, 4]], [[0, 69, 2], [2, 73, 2]], [[0, 76, 4]]] } },
    last: { bpm: 76, order: 'AABC',
      ch: { I: [[0, 1], [8, 0], [5, 1], [7, 0]], A: [[0, 1], [8, 0], [5, 1], [7, 0], [0, 1], [8, 0], [3, 0], [7, 0]],
        B: [[8, 0], [3, 0], [10, 0], [0, 1], [8, 0], [3, 0], [5, 1], [7, 0]], C: [[0, 1], [0, 1], [8, 0], [8, 0], [5, 1], [5, 1], [7, 0], [7, 0]] },
      m: { A: [[[0, 79, 1], [1, 75, 1], [2, 72, 1], [3, 75, 1]], [[0, 80, 1.5], [1.5, 79, .5], [2, 75, 2]], [[0, 77, 1], [1, 80, 1], [2, 84, 1], [3, 80, 1]], [[0, 79, 3], [3, 74, 1]],
          [[0, 79, 1], [1, 75, 1], [2, 72, 1], [3, 79, 1]], [[0, 84, 1.5], [1.5, 82, .5], [2, 80, 2]], [[0, 79, 1], [1, 82, 1], [2, 75, 1], [3, 79, 1]], [[0, 74, 2], [2, 71, 2]]],
        B: [[[0, 72, 2], [2, 75, 2]], [[0, 79, 3], [3, 75, 1]], [[0, 77, 2], [2, 74, 2]], [[0, 75, 4]], [[0, 72, 1], [1, 75, 1], [2, 80, 2]], [[0, 79, 2], [2, 82, 2]], [[0, 80, 2], [2, 77, 2]], [[0, 79, 2], [2, 74, 2]]] } },
  };
  // the chosen theme (Settings; Dust Devil unless another is picked), or null for 'Dead End Rising'
  const songNow = () => { const k = S && S.set ? S.set.song || 'dust' : 'dust'; return SONGS[k] ? SONGS[k] : null; };
  const songKey = () => { const k = S && S.set ? S.set.song || 'dust' : 'dust'; return SONGS[k] ? k : 'rising'; };

  /* ---------- three more instruments ---------- */
  function muTwang(c, out, m, t, len, vol, lp) {   // a twangy electric guitar: a bright saw that bends into the note and dulls fast
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), e = t + len, fr = mtof(m);
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(fr * .985, t); o.frequency.exponentialRampToValueAtTime(fr, t + .04); o2.frequency.value = fr * 1.003;
    f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(lp, t); f.frequency.exponentialRampToValueAtTime(lp * .28, t + Math.min(.35, len));
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(vol * .35, t + Math.min(.2, len)); g.gain.exponentialRampToValueAtTime(.0001, e + .15);
    const g2 = c.createGain(); g2.gain.value = .35; o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(e + .2); o2.stop(e + .2);
  }
  function muWhistle(c, out, m, t, dur, vol, from) {   // a lonely whistle: a sine with breath, sliding up from the last note, vibrato on long notes
    const o = c.createOscillator(), g = c.createGain(), e = t + dur, fr = mtof(m);
    o.type = 'sine'; o.frequency.setValueAtTime(from ? mtof(from) : fr * .97, t); o.frequency.exponentialRampToValueAtTime(fr, t + .07);
    if (dur > .45) { const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(fr * .014, t + dur * .7); v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(e + .1); }
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol * .85, e - .06); g.gain.exponentialRampToValueAtTime(.0001, e + .1);
    o.connect(g); g.connect(out); o.start(t); o.stop(e + .15);
    if (AU.white) { const s = c.createBufferSource(), f = c.createBiquadFilter(), bg = c.createGain(); s.buffer = AU.white; s.loop = true; f.type = 'bandpass'; f.frequency.value = fr * 2; f.Q.value = 6;
      bg.gain.setValueAtTime(.0001, t); bg.gain.exponentialRampToValueAtTime(vol * .25, t + .04); bg.gain.exponentialRampToValueAtTime(.0001, e + .08); s.connect(f); f.connect(bg); bg.connect(out); s.start(t, Math.random()); s.stop(e + .1); }
  }
  function muArp(c, out, m, t, vol, lp) {   // a short, bright synth blip for arpeggios
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'square'; o.frequency.value = mtof(m);
    f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(lp, t); f.frequency.exponentialRampToValueAtTime(lp * .3, t + .14);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .17);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + .2);
  }

  /* ---------- one beat of a chosen song ---------- */
  function songBeat(c, Sg, st, t, out, o) {
    const spb = 60 / Sg.bpm, at = k => t + k * spb, buf = o.buf, b = ((st.bi % 4) + 4) % 4, intro = st.bi < 0;
    const bar = intro ? 4 + Math.floor(st.bi / 4) : Math.floor(st.bi / 4) % (Sg.order.length * 8), si = bar >> 3;
    const sec = intro ? 'I' : Sg.order[si], k = intro ? bar : bar & 7, again = !intro && Sg.order.indexOf(sec) < si;
    const [pc, mi] = Sg.ch[sec][k], bass = thPc(pc, 33), tri = [0, mi ? 3 : 4, 7].map(i => thPc(pc, 57) + i);
    const line = Sg.m[sec] && Sg.m[sec][k], notes = f => { if (line) for (let i = 0; i < line.length; i++) { const [bt, m, d] = line[i]; if (Math.floor(bt) === b) f(m, at(bt - b), d * spb, i ? line[i - 1][1] : 0); } };
    const X = { c, out, t, spb, at, buf, b, sec, k, again, pc, mi, bass, tri, notes };
    (Sg === SONGS.neon ? songNeon : Sg === SONGS.dust ? songDust : songLast)(X);
  }
  // 'Neon Wreckage'
  function songNeon(X) {
    const { c, out, t, spb, at, buf, b, sec, k, again, bass, tri, notes } = X, I = sec === 'I', C = sec === 'C', build = C && k >= 4;
    if (b === 0) muPad(c, out, tri.map(m => m - 12).concat([tri[0]]), t, 4 * spb, I ? .01 : C && k < 4 ? .02 : .014, I ? 600 + k * 150 : sec === 'B' ? 1500 : C ? 700 + k * 120 : 1000);
    // the bass: pumping 8ths with an octave on the off-beat (halved in the drop)
    if (!I || k >= 2) { const lp = sec === 'B' ? 1100 : C ? 500 + k * 70 : 800; if (C && k < 4) { if (b % 2 === 0) muSynBass(c, out, mtof(bass + 12), t, spb * 1.8, .06, 420); }
      else for (let q = 0; q < 2; q++) muSynBass(c, out, mtof(bass + 12 + (q ? 12 : 0)), at(q / 2), spb * .42, q ? .055 : .075, lp); }
    // the arpeggio: 16ths up and down the chord
    const arp = [0, 1, 2, 1], arpOn = !I || k >= 1; if (arpOn && !(sec === 'A' && again && b % 2)) for (let q = 0; q < 4; q++) muArp(c, out, tri[arp[(b + q) % 4]] + 12 + (q === 3 ? 12 : 0), at(q / 4), (I ? .008 + k * .003 : C && k < 4 ? .014 : .012) * (q ? .8 : 1), I ? 1400 + k * 400 : C ? 1200 + k * 250 : 2600);
    // drums: four on the floor, a clap on 2 and 4, open hats on the off-beat; the drop keeps only the hats, then builds
    if (I) { if (k === 3) { muKick(c, out, t, .14); if (b >= 2) for (let q = 0; q < 4; q++) muSnare(c, out, at(q / 4), .012 + b * .008 + q * .003, buf); } if (k === 3 && b === 0) muSwell(c, out, t, 4 * spb, .05, buf); }
    else if (C && k < 4) { muHat(c, out, at(.5), .012, buf, false); if (k === 3 && b === 0) muSwell(c, out, t, 4 * spb, .03, buf); }
    else if (build) { muKick(c, out, t, .14 + (k - 4) * .02); const n = k < 6 ? 1 : k < 7 ? 2 : 4; for (let q = 0; q < n; q++) muSnare(c, out, at(q / n), .02 + (k - 4) * .012 + b * .004, buf); if (k === 6 && b === 0) muSwell(c, out, t, 8 * spb, .07, buf); }
    else { muKick(c, out, t, .2); if (b === 1 || b === 3) muSnare(c, out, t, .065, buf); muHat(c, out, at(.5), .022, buf, true); muHat(c, out, t, .01, buf, false);
      if (sec === 'B') muHat(c, out, at(.75), .012, buf, false); if (k === 7 && b === 3) for (let q = 1; q < 4; q++) muSnare(c, out, at(q / 4), .03 + q * .012, buf); if (k === 7 && b === 0 && !(sec === 'A' && !again)) muSwell(c, out, t, 4 * spb, .05, buf); }
    // the lead: rests the first time through A, sings the second, up high in B
    if (sec === 'A' && again || sec === 'B') notes((m, tt, d) => muLead(c, out, mtof(m), tt, d * .92, sec === 'B' ? .036 : .034, sec === 'B' ? 2400 : 1900));
    if (sec === 'B' && b === 0) muChoir(c, out, tri.map(m => m + 12), t, 4 * spb, .01);
  }
  // 'Dust Devil'
  function songDust(X) {
    const { c, out, t, spb, at, buf, b, sec, k, again, bass, tri, notes } = X, I = sec === 'I', C = sec === 'C';
    // the guitar: a galloping figure (the root, then two chord tones), tremolo-picked in the last section
    const g = (m, bt, len, v) => muTwang(c, out, m, at(bt), len * spb, v, 2600);
    if (I) { if (b === 0) g(tri[0] - 12, 0, 3, .03 + k * .006); if (k >= 2 && b === 2) { g(tri[1] - 12, 0, .5, .024); g(tri[2] - 12, .5, .5, .024); } }
    else if (C) { const v = .012 + (k >> 1) * .003; for (let q = 0; q < 4; q++) g(tri[(b + (q > 1 ? 1 : 0)) % 3], q / 4, .22, v * (q ? .8 : 1)); if (b === 0) g(tri[0] - 12, 0, 3.5, .03); }
    else { g(b % 2 ? tri[0] : tri[0] - 12, 0, .45, .03); g(tri[1] - 12 + (b === 3 ? 12 : 0), .5, .2, .02); g(tri[2] - 12, .75, .2, .02); }
    // the low strings hold the root; a choir under the trumpet
    if (b === 0) { muPad(c, out, [bass + 12, bass + 19], t, 4 * spb, I ? .008 : .013, 700); if (sec === 'B') muChoir(c, out, tri, t, 4 * spb, .014); if (C && k >= 4) muChoir(c, out, tri, t, 4 * spb, .01 + (k - 4) * .004); }
    if (!I && (b === 0 || b === 2)) muSynBass(c, out, mtof(bass + 12), t, spb * .9, .05, 380);
    // drums: a war drum on 1 and the and of 2, a rim click on 2 and 4, a shaker; the last section builds with them
    if (I) { if (k === 3) { muTaiko(c, out, t, .1 + b * .04, buf); if (b === 3) muTaiko(c, out, at(.5), .2, buf); } }
    else if (C && k < 4) { if (b === 0) muTaiko(c, out, t, .12, buf); muTick(c, out, at(.5), .01, buf); }
    else { muTaiko(c, out, t, b === 0 ? .22 : b === 2 ? .16 : .08, buf); if (b === 1) muTaiko(c, out, at(.5), .12, buf); if (b === 1 || b === 3) muSnare(c, out, t, sec === 'B' ? .04 : .028, buf);
      for (let q = 0; q < 2; q++) muTick(c, out, at(q / 2 + .25), .008, buf);
      if (k === 7 && b === 3) for (let q = 0; q < 4; q++) muTaiko(c, out, at(q / 4), .12 + q * .04, buf); if (k === 7 && b === 2) muSwell(c, out, t, 2 * spb, .04, buf); if (C && k === 4 && b === 0) muSwell(c, out, t, 16 * spb, .06, buf); }
    // the melody: the whistle in A (lower and softer the second time round) and the long notes in C; a trumpet in B
    if (sec === 'A' || C) notes((m, tt, d, prev) => muWhistle(c, out, m, tt, d * .95, C ? .03 : again ? .036 : .04, prev && Math.abs(prev - m) < 5 ? prev : 0));
    if (sec === 'B') notes((m, tt, d) => muBrass(c, out, [m], tt, d * .93, .042, 3200));
  }
  // 'Last Light'
  function songLast(X) {
    const { c, out, t, spb, at, buf, b, sec, k, again, bass, tri, notes } = X, I = sec === 'I', C = sec === 'C', peak = C && k >= 4;
    // the drone: low strings and a dark pad, opening up when it swells
    if (b === 0) { muPad(c, out, [bass + 12, bass + 19, bass + 24], t, 4 * spb, I ? .008 + k * .002 : .012, sec === 'B' ? 900 : peak ? 700 + (k - 4) * 200 : 500); muBass(c, out, mtof(bass), t, 4 * spb, I ? .03 : .05); }
    // the heartbeat
    if (!I || k >= 2) { if (b === 0 || b === 2 && (sec === 'B' || peak)) { muKick(c, out, t, sec === 'B' || peak ? .16 : .12); muKick(c, out, at(.28), sec === 'B' || peak ? .1 : .07); } }
    // a ticking clock in the second A and in B
    if (sec === 'A' && again || sec === 'B') muTick(c, out, t, .01, buf);
    // the music box (an octave down and softer when the choir sings); the trembling strings and choir in B and at the peak
    const box = (m, tt, d, v) => { muBell(c, out, mtof(m), tt, Math.max(1.2, d * 1.6), v); };
    if (I) { if (b === 0 || b === 2) box(tri[(k + b / 2) % 3] + 12, t, 2 * spb, .03 + k * .006); }
    else if (sec === 'A') { notes((m, tt, d) => box(m, tt, d, again ? .05 : .055)); if (again && b % 2) box(tri[b === 1 ? 1 : 2] + 12, at(.5), .5 * spb, .02); }
    else if (sec === 'B') { notes((m, tt, d) => { muLead(c, out, mtof(m), tt, d * .95, .022, 900); box(m + 12, tt, d, .03); }); if (b === 0) { muChoir(c, out, tri, t, 4 * spb, .02); muTrem(c, out, [tri[1] + 12, tri[2] + 12], t, 4 * spb, .008, 7); } }
    else { const A = SONGS.last.m.A[k & 3]; for (const [bt, m, d] of A) if (Math.floor(bt) === b) box(m + (peak ? 0 : 12), at(bt - b), d * spb, peak ? .045 : .025);
      if (peak && b === 0) { muChoir(c, out, tri.map(m => m + 12), t, 4 * spb, .016 + (k - 4) * .004); muTrem(c, out, [tri[0] + 24, tri[2] + 12], t, 4 * spb, .01 + (k - 4) * .003, 8 + k); muTimp(c, out, bass + 12, t, .14 + (k - 4) * .04); }
      if (k === 7 && b >= 2) for (let q = 0; q < 4; q++) muTimp(c, out, bass + 12, at(q / 4), .06 + (b - 2) * .04 + q * .015);
      if (k === 6 && b === 0) muSwell(c, out, t, 8 * spb, .05, buf); }
    if (sec === 'A' && !again && k === 7 && b === 0) muSwell(c, out, t, 4 * spb, .03, buf);
  }
