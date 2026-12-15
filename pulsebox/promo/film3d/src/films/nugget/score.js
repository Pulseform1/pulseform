// NUGGET: a hushed nature-documentary score (soft string pads, a harp, pizzicato plucks and a little flute tune in
// C major) under the game's own sounds, rebuilt from cluck-launch.html's sfx table (lines 1842-1862): the bawk (a
// sawtooth that squawks 520 -> 880 -> 420 Hz), the crash (a thud, a 120 Hz drop and two bawks), the launch whoosh, the
// coin blip (1568 / 1760 / 2093 Hz squares), the boing (160 Hz sliding up), the buy chime, the layer chime (660 + 990),
// the results count ticks, and the space jingle (C-E-G-C-E-G climbing, a low C under it). The tragic beats drop to
// silence and wind; the climb builds to a roar; space opens into the game's slow space chords.
import { mtof, rnd, tone, hiss, pad, kick, impact, whoosh, riser, chime, click, heartbeat, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id);
  const wordT = (id, re, sh, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : sh.t0 + sh.dur * frac; };

  // ---------------------------------------------------------------- the game's own sounds
  const bawk = (t, p = 1, g = 1) => { tone(ctx, sfx, { t, dur: 0.06, freq: 520 * p, glideTo: 880 * p, type: "sawtooth", gain: 0.05 * g, cutoff: 2400, attack: 0.005, release: 0.02 });
    tone(ctx, sfx, { t: t + 0.05, dur: 0.17, freq: 880 * p, glideTo: 420 * p, type: "sawtooth", gain: 0.05 * g, cutoff: 2400, attack: 0.005, release: 0.08 }); };
  const crash = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.35, gain: 0.3 * g, type: "lowpass", freq: 500, release: 0.25 }); tone(ctx, sfx, { t, dur: 0.25, freq: 120, glideTo: 60, type: "triangle", gain: 0.14 * g, release: 0.2 }); bawk(t + 0.05, 1.3, g); bawk(t + 0.25, 1.5, g);
    hiss(ctx, sfx, { t: t + 0.05, dur: 0.5, gain: 0.12 * g, freq: 2500, q: 1, release: 0.3 }); kick(ctx, sfx, t, 0.3 * g); };
  const launch = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.6, gain: 0.16 * g, freq: 1200, q: 0.8, release: 0.4 }); tone(ctx, sfx, { t, dur: 0.5, freq: 200, glideTo: 700, type: "triangle", gain: 0.07 * g, release: 0.3 }); bawk(t + 0.1, 1.2, g); };
  const go = (t) => { bawk(t, 1.1); hiss(ctx, sfx, { t: t + 0.06, dur: 0.4, gain: 0.06, freq: 3000, q: 1 }); };
  const coin = (t, v = 0) => { const b = v >= 5 ? 2093 : v >= 2 ? 1760 : 1568; tone(ctx, sfx, { t, dur: 0.06, freq: b + rnd() * 40, type: "square", gain: 0.022, release: 0.04 }); tone(ctx, sfx, { t: t + 0.05, dur: 0.1, freq: b * 1.5, type: "square", gain: 0.02, release: 0.08 }); };
  const boing = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: 160, glideTo: 580, type: "sine", gain: 0.13, release: 0.3 }); tone(ctx, sfx, { t, dur: 0.35, freq: 80, glideTo: 280, type: "triangle", gain: 0.07, release: 0.2 }); };
  const buy = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 1568, type: "square", gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.18, freq: 2093, type: "square", gain: 0.03, release: 0.12 }); hiss(ctx, sfx, { t: t + 0.02, dur: 0.1, gain: 0.05, type: "highpass", freq: 5000 }); bawk(t + 0.12, 1.25, 0.8); };
  const layer = (t) => { tone(ctx, sfx, { t, dur: 0.4, freq: 660, gain: 0.06, release: 0.3 }); tone(ctx, sfx, { t: t + 0.12, dur: 0.6, freq: 990, gain: 0.05, release: 0.5 }); };
  const count = (t) => tone(ctx, sfx, { t, dur: 0.04, freq: 1200 + rnd() * 300, type: "square", gain: 0.016, release: 0.03 });
  const mission = (t) => [784, 988, 1175, 1568].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.08, dur: 0.18, freq: f, type: "square", gain: 0.035, release: 0.12 }));
  const birdHit = (t) => { bawk(t, 0.8, 1.2); hiss(ctx, sfx, { t, dur: 0.15, gain: 0.2, freq: 1200, q: 2 }); kick(ctx, sfx, t, 0.25); };
  const spaceJingle = (t) => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.1, dur: 0.5, freq: f, type: "triangle", gain: 0.07, release: 0.35 })); tone(ctx, sfx, { t: t + 0.1, dur: 1.6, freq: 262, gain: 0.09, release: 1 }); };
  const flap = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.09) hiss(ctx, sfx, { t, dur: 0.06, gain: 0.05 * g, type: "lowpass", freq: 900 }); };
  const wind = (t, d, g = 1) => hiss(ctx, sfx, { t, dur: d, gain: 0.05 * g, freq: 600, freqTo: 900, q: 0.6, attack: 0.4, release: 0.6 });
  const fizz = (t, d) => { hiss(ctx, sfx, { t, dur: d, gain: 0.12, type: "highpass", freq: 3500, release: 0.15 }); for (let x = t; x < t + d; x += 0.025 + rnd() * 0.03) tone(ctx, sfx, { t: x, dur: 0.03, freq: 1800 + rnd() * 2400, gain: 0.012, release: 0.02 }); };
  const roar = (t, d, g = 1) => { hiss(ctx, sfx, { t, dur: d, gain: 0.12 * g, type: "lowpass", freq: 400, freqTo: 900, attack: 0.05, release: 0.3 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05 * g, freq: 1500, q: 0.6, attack: 0.05, release: 0.3 }); tone(ctx, sfx, { t, dur: d, freq: 55, type: "sawtooth", gain: 0.03 * g, cutoff: 300, attack: 0.05, release: 0.3 }); };

  // ---------------------------------------------------------------- the documentary orchestra (C major, hushed)
  const strings = (t, d, notes, g = 1, a = 0.8) => pad(ctx, music, t, d, notes, { gain: 0.045 * g, cutoff: 1300, attack: a, release: 0.9 });
  const harp = (t, notes, step = 0.09, g = 1) => notes.forEach((m, i) => tone(ctx, music, { t: t + i * step, dur: 1.6, freq: mtof(m), type: "triangle", gain: 0.035 * g, attack: 0.003, release: 1.4, pan: (i / notes.length - 0.5) * 0.6 }));
  const pizz = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "triangle", gain: 0.06 * g, attack: 0.002, release: 0.18 }); tone(ctx, music, { t, dur: 0.12, freq: mtof(m + 12), type: "sine", gain: 0.015 * g, attack: 0.002, release: 0.1 }); };
  const flute = (t, m, d, g = 1) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sine", gain: 0.04 * g, attack: 0.06, release: 0.2 }); hiss(ctx, music, { t, dur: d * 0.6, gain: 0.006 * g, freq: mtof(m) * 2, q: 6, attack: 0.04, release: 0.1 }); };
  const cello = (t, m, d, g = 1) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.035 * g, cutoff: 700, attack: 0.25, release: 0.8 }); tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sine", gain: 0.04 * g, attack: 0.25, release: 0.8 }); };
  // a plucky walking tune: C major, 100 bpm, the bass plucking and the flute answering
  const B = 60 / 100, PROG = [[48, [60, 64, 67]], [53, [60, 65, 69]], [55, [59, 62, 67]], [48, [60, 64, 67]]];
  const plucky = (t0, t1, g = 1, tune = true) => { const st = Math.ceil(t0 / (B / 2)) * (B / 2); for (let t = st, i = Math.round(st / (B / 2)); t < t1 - 0.05; t += B / 2, i++) { const [r, ch] = PROG[Math.floor(i / 8) % 4];
      if (i % 2 === 0) pizz(t, r, 0.9 * g); else pizz(t, ch[(i >> 1) % 3], 0.6 * g); if (tune && i % 8 === 0) flute(t, ch[2] + 12, B * 1.5, g); if (tune && i % 8 === 3) flute(t, ch[1] + 12, B, g * 0.8); } };
  // the game's flying song, small (132 bpm, D major), for the climbing montage
  const FB = 60 / 132, FCH = [[62, [0, 4, 7]], [62, [9, 12, 16]], [62, [5, 9, 12]], [62, [7, 11, 14]]], FLEAD = [12, 14, 16, -1, 19, -1, 16, 14, 12, -1, 14, -1, 16, 19, 21, -1];
  const flySong = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (FB / 2)) * (FB / 2); for (let t = st, i = Math.round(st / (FB / 2)); t < t1 - 0.05; t += FB / 2, i++) { const [r, ch] = FCH[Math.floor(i / 8) % 4];
      tone(ctx, music, { t, dur: FB * 0.4, freq: mtof(r - 12 + ch[0]), type: "triangle", gain: 0.05 * g, release: 0.08 }); if (i % 2 === 0) kick(ctx, music, t, 0.12 * g);
      const n = FLEAD[i % 16]; if (n >= 0) tone(ctx, music, { t, dur: FB * 0.45, freq: mtof(r + n), type: "square", gain: 0.016 * g, cutoff: 2600, release: 0.08 });
      if (i % 4 === 0) strings(t, FB * 2, ch.map((d) => r + d), 0.5 * g, 0.1); } };

  // ===== cold open: a falling whistle, the crash (BONK!), then the hushed documentary
  { const s = S("hook"), hit = s.t0 + 0.62, h2 = line("h2").t;
    tone(ctx, sfx, { t: s.t0, dur: 0.62, freq: 1500, glideTo: 500, type: "sine", gain: 0.05, release: 0.05 }); bawk(s.t0 + 0.2, 1.4); crash(hit, 1.2); impact(ctx, big, hit, 0.2);
    wind(hit + 0.3, s.t1 - hit, 0.8); strings(hit + 0.6, h2 - hit - 0.4, [48, 55, 64, 67], 0.9, 1.2); harp(line("h1").t + 0.3, [60, 64, 67, 72, 76, 79], 0.12, 0.7);
    // "Space.": a high, shimmering chord
    strings(h2 - 0.2, s.t1 - h2 + 0.6, [53, 60, 69, 72, 76], 1, 0.4); chime(ctx, sfx, h2 + 0.05, 0.05); harp(h2 + 0.1, [72, 76, 79, 84, 88], 0.08, 0.6); }
  // ===== title, gear, slide: the plucky walking tune
  { const s = S("title"); plucky(s.t0, S("slide").t1, 1); go(S("slide").t0 + 0.05);
    const t = S("gear"), wf = wordT("s2", /^wings/i, t, 0.6); flap(wf, wf + 0.7, 0.8); bawk(wordT("s2", /^fly/i, t, 0.9) + 0.25, 0.9, 0.6); }
  { const s = S("slide"), lp = s.t0 + Math.max(1.1, wordT("s3", /^leaps/i, s, 0.6) - s.t0 - 0.15);
    hiss(ctx, sfx, { t: s.t0, dur: lp - s.t0, gain: 0.05, freq: 2500, q: 1, attack: 0.2, release: 0.1 }); launch(lp); for (let i = 0; i < 4; i++) coin(lp + 0.35 + i * 0.32, 0); flap(lp + 0.2, s.t1, 0.7); }
  // ===== Nature... is cruel: the crash, then nothing but the wind and one low note
  { const s = S("cruel"), ph = s.t0 + 0.55; crash(ph, 1.1); wind(ph + 0.2, s.t1 - ph + 0.4, 1.2); cello(wordT("s4", /^cruel/i, s, 0.7) - 0.1, 36, 1.6, 0.8); }
  // ===== coins: the results card counting up
  { const s = S("coins"); harp(s.t0 + 0.1, [60, 64, 67, 72], 0.07, 0.6); for (let i = 0; i < 5; i++) { const t = s.t0 + 0.15 + 0.25 + i * 0.15; click(ctx, sfx, t, 0.08); for (let k = 0; k < 4; k++) count(t + k * 0.1); } mission(s.t0 + 1.55);
    plucky(wordT("s5", /^coins/i, s, 0.6) - 0.1, s.t1, 0.7, false); }
  // ===== the shop: a buy chime for every piece of gear
  { const s = S("shop"), w1 = wordT("s6", /^lunch/i, s, 0.3) - 0.15, w2 = wordT("s6", /^cardboard/i, s, 0.6) - 0.15; plucky(s.t0, s.t1, 0.85); buy(s.t0 + 0.35); tone(ctx, sfx, { t: s.t0 + 0.35, dur: 0.4, freq: 300, glideTo: 600, type: "triangle", gain: 0.05, release: 0.2 }); buy(w1); buy(w2); }
  { const s = S("soda"), sb = wordT("s7", /^soda/i, s, 0.6) - 0.1, g = s.t0 + Math.max(sb - s.t0 + 0.5, s.dur - 1.25); plucky(s.t0, g, 0.8); buy(sb);
    for (let t = sb + 0.1; t < g; t += 0.11) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.04, type: "highpass", freq: 3000 }); launch(g); fizz(g, 1.2); riser(ctx, music, g - 0.6, 0.6, 0.04); }
  // ===== day after day: the game's flying song, a launch and a new piece of gear each day
  { const s = S("higher"), d = s.dur / 3; flySong(s.t0, wordT("s10", /^then/i, S("sunset"), 0.55), 0.9); for (let i = 0; i < 3; i++) { const t = s.t0 + i * d; buy(t + 0.02); whoosh(ctx, sfx, t, 0.5, 0.15, i % 2 ? 0.4 : -0.4); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 1400, q: 0.7, release: 0.2 }); for (let k = 0; k < 3; k++) coin(t + 0.35 + k * 0.14, 2); } }
  { const s = S("clouds"), bo = s.t0 + Math.min(s.dur * 0.55, 0.9); layer(s.t0 + 0.05); boing(bo); for (let i = 0; i < 4; i++) coin(s.t0 + 0.2 + i * 0.13, 5); }
  // ===== the Sunset Sky, then a bird: everything stops on "bird."
  { const s = S("sunset"), th = wordT("s10", /^then/i, s, 0.55), bw = wordT("s10", /^bird/i, s, 0.85); layer(s.t0 + 0.05); strings(s.t0, th - s.t0, [57, 64, 69, 72, 76], 0.9, 0.3);
    flap(th, s.t1, 0.9); bawk(bw + 0.05, 0.7, 0.8); tone(ctx, music, { t: th, dur: s.t1 - th + 0.2, freq: mtof(47), type: "sawtooth", gain: 0.03, cutoff: 500, attack: 0.3, release: 0.2 }); heartbeat(ctx, sfx, bw, 0.3); }
  { const s = S("cruel2"); birdHit(s.t0 + 0.02); crash(s.t0 + 0.6, 0.9); wind(s.t0 + 0.8, s.dur, 1.2); cello(wordT("s11", /^cruel/i, s, 0.7) - 0.1, 34, 1.6, 0.8);
    for (let i = 0; i < 3; i++) bird(ctx, sfx, s.t0 + 1.6 + i * 0.5, 0.02); }
  // ===== the Mega Rocket: a big low swell, a timpani roll; "Almost." deflates
  { const s = S("mega"), bg = wordT("s12", /^big/i, s, 0.45), al = wordT("s12", /^almost/i, s, 0.85); strings(s.t0, al - s.t0, [36, 43, 48, 55, 64], 1.3, 0.6); impact(ctx, big, s.t0 + 0.05, 0.2);
    for (let t = s.t0 + 0.2; t < al - 0.2; t += 0.09) tone(ctx, music, { t, dur: 0.1, freq: 65, glideTo: 55, gain: 0.03 + 0.04 * (t - s.t0) / (al - s.t0), release: 0.08 }); buy(bg);
    tone(ctx, music, { t: al + 0.1, dur: 0.7, freq: mtof(55), glideTo: mtof(49), type: "sawtooth", gain: 0.04, cutoff: 1100, attack: 0.02, release: 0.3 }); }
  // ===== the kid: a quiet room, the game tinny on the speakers, the space bar goes down
  { const s = S("kid"), cut = wordT("s13", /^holds/i, s, 0.5) - 0.15; hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.015, type: "lowpass", freq: 300 });
    for (let t = s.t0; t < s.t1; t += 0.23) tone(ctx, sfx, { t, dur: 0.1, freq: mtof([74, 78, 81, 78][Math.round((t - s.t0) / 0.23) % 4]), type: "square", gain: 0.006, cutoff: 1800, release: 0.05 });
    click(ctx, sfx, cut + 0.25, 0.3); tone(ctx, sfx, { t: cut + 0.25, dur: 0.05, freq: 160, gain: 0.06, release: 0.04 }); strings(s.t0, s.dur + 0.3, [52, 59, 64, 67], 0.8, 0.5); riser(ctx, music, cut, s.t1 - cut, 0.05); }
  // ===== the climb: the roar, the build, the edge of space
  { const s = S("ascent"), lch = s.t0 + 0.55; launch(s.t0 + 0.05, 1.3); roar(s.t0 + 0.05, s.dur + 0.1, 1); impact(ctx, big, lch, 0.25); riser(ctx, music, lch, s.t1 - lch, 0.08);
    layer(lch + 0.1); strings(s.t0, s.dur, [48, 55, 60, 64, 67], 1.1, 0.2); for (let t = lch; t < s.t1 - 0.05; t += 0.3) kick(ctx, music, t, 0.18 + 0.2 * (t - lch) / (s.t1 - lch)); }
  // ===== SPACE: silence for a breath, the game's space jingle, then its slow space chords
  { const s = S("space"); spaceJingle(s.t0 + 0.02); impact(ctx, big, s.t0, 0.3); harp(s.t0 + 0.6, [69, 72, 76, 81, 84, 88], 0.1, 0.7);
    const sp = 60 / 76 * 4, SC = [[57, [0, 7, 16]], [57, [5, 12, 16]], [57, [3, 10, 15]], [57, [7, 14, 17]]];
    for (let i = 0, t = s.t0 + 0.1; t < S("moon").t1; t += sp / 2, i++) { const [r, ch] = SC[i % 4]; strings(t, sp / 2 + 0.6, ch.map((d) => r + d), 1, 0.4); tone(ctx, music, { t, dur: sp / 2, freq: mtof(r - 12), gain: 0.04, attack: 0.1, release: 0.6 }); } }
  // ===== the Moon: her little cheer; then "nervous": a timid tremolo
  { const s = S("moon"), nv = line("s17").t; bawk(s.t0 + 0.05, 1.3, 0.9); bawk(s.t0 + 0.35, 1.45, 0.8); flap(s.t0, s.t0 + 0.7, 0.8);
    chime(ctx, sfx, wordT("s16", /^moon/i, s, 0.4), 0.05); for (let t = nv + 0.35; t < s.t1 + 0.2; t += 0.07) tone(ctx, music, { t, dur: 0.06, freq: mtof(Math.floor((t - nv) / 0.42) % 2 ? 76 : 75), type: "triangle", gain: 0.02, release: 0.04 }); }
  // ===== end card: the walking tune, bright
  { const s = S("cta"); plucky(s.t0, dur - 0.4, 1); harp(s.t0 + 0.05, [60, 64, 67, 72, 76, 79, 84], 0.07, 0.7); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
