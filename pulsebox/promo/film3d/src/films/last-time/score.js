// THE LAST TIME WE PLAYED: one soft piano, a little theme in D (D, A/C#, Bm, G) that grows with the memories and thins
// out as the friend leaves. Now: rain on the window, single notes left hanging. Then: warm, rolling arpeggios, birds
// outside, keys clacking, the little race's engine whine through the speakers. The news: the hands stop on a held
// chord. The last afternoon: the theme slows, a clock ticks. The truck: rain, a diesel pulling away. Days pass: one
// note repeated, the clock again, nothing resolving. The phone buzzes on the desk. Then the theme comes back, whole,
// with a soft pad under it, and resolves on the end card.
import { mtof, rnd, tone, hiss, pad, piano, chime, click, bird, whoosh } from "../../audio.js";

export function score({ ctx, music, sfx, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };

  // ------------------------------------------------------------------ the piano
  const P = (t, m, g = 0.07, d = 3) => { if (t < dur) piano(ctx, music, t, m, g * (0.9 + rnd() * 0.2), d); };
  // chords as [bass, ...right hand]: D, A/C#, Bm, G
  const PROG = [[38, 62, 66, 69], [37, 61, 64, 69], [35, 59, 62, 66], [31, 59, 62, 67]];
  const PROG_M = [[35, 59, 62, 66], [31, 59, 62, 67], [38, 62, 66, 69], [33, 61, 64, 69]];   // Bm, G, D, A (the sadder turn)
  const MEL = [[78, 76, 74, 69], [73, 74, 76, 69], [74, 73, 71, 66], [67, 69, 71, 74]];      // one note per beat over each chord
  // rolling arpeggios from t0 to t1; beat length b; melody on top if mel; g overall level
  const arp = (t0, t1, { b = 0.75, prog = PROG, mel = null, g = 1, start = 0, pad: padG = 0 } = {}) => {
    let t = t0, i = start;
    while (t < t1 - 0.2) {
      const ch = prog[i % prog.length], bar = b * 4;
      P(t, ch[0], 0.075 * g, bar * 1.3); P(t + b * 0.02, ch[0] + 12, 0.03 * g, bar);
      const pat = [1, 2, 3, 2, 1, 2, 3, 2];
      pat.forEach((n, j) => { const tt = t + j * b / 2 + (rnd() - 0.5) * 0.012; if (tt < t1 - 0.05) P(tt, ch[n] - 12 + (j >= 4 && n === 3 ? 12 : 0), 0.04 * g, b * 2.2); });
      if (mel) mel[i % mel.length].forEach((m, j) => { const tt = t + j * b + (j ? 0 : 0.015); if (tt < t1 - 0.1) P(tt, m, 0.07 * g, b * 2.6); });
      if (padG) pad(ctx, music, t, Math.min(bar, t1 - t) + 0.6, [ch[0] + 12, ch[1], ch[2]], { gain: 0.03 * padG, cutoff: 1100, attack: 0.8, release: 1.0, type: "triangle" });
      t += bar; i++;
    }
  };

  // ------------------------------------------------------------------ the room, the rain, the street
  const rain = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return;
    hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.03 * g, type: "lowpass", freq: 2600, attack: 0.4, release: 0.4 });
    hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.012 * g, type: "bandpass", freq: 5200, q: 0.8, attack: 0.4, release: 0.4 });
    for (let t = t0; t < t1; t += 0.03 + rnd() * 0.09) hiss(ctx, sfx, { t, dur: 0.015, gain: (0.006 + rnd() * 0.012) * g, type: "bandpass", freq: 2500 + rnd() * 3500, q: 3, pan: -0.5 + rnd() * 0.3 }); };
  const roomTone = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.008 * g, type: "lowpass", freq: 600, attack: 0.2, release: 0.2 }); };
  const keys = (t0, t1, g = 0.04, pan = 0) => { for (let t = t0; t < t1; t += 0.07 + rnd() * 0.12) { click(ctx, sfx, t, g * (0.5 + rnd() * 0.5)); if (rnd() < 0.15) t += 0.2; } };
  const birds = (t0, t1, g = 0.02) => { for (let t = t0 + 0.4; t < t1 - 0.4; t += 1.2 + rnd() * 1.6) bird(ctx, sfx, t, g); };
  const raceHum = (t0, t1, g = 0.008) => { if (t1 - t0 < 0.2) return; const n = Math.floor((t1 - t0) / 1.3); for (let i = 0; i < n; i++) { const t = t0 + i * 1.3; tone(ctx, sfx, { t, dur: 1.3, freq: 180 + 40 * Math.sin(i), glideTo: 260 + 30 * Math.cos(i), type: "sawtooth", gain: g, attack: 0.1, release: 0.3, cutoff: 1200, pan: 0.2 }); } };
  const tick = (t0, t1, g = 0.035, step = 1) => { for (let t = t0; t < t1; t += step) { hiss(ctx, sfx, { t, dur: 0.02, gain: g, type: "highpass", freq: 3500 }); tone(ctx, sfx, { t, dur: 0.03, freq: 2600, gain: g * 0.3, release: 0.02 }); } };
  const laugh = (t, g = 0.025, pan = 0) => { for (let i = 0; i < 5; i++) tone(ctx, sfx, { t: t + i * 0.13, dur: 0.1, freq: 330 - i * 12 + rnd() * 20, glideTo: 290 - i * 12, type: "triangle", gain: g * (1 - i * 0.12), attack: 0.01, release: 0.06, cutoff: 1800, pan }); };
  const chips = (t, g = 0.03) => { for (let i = 0; i < 6; i++) hiss(ctx, sfx, { t: t + i * 0.05 + rnd() * 0.02, dur: 0.04, gain: g * (0.5 + rnd() * 0.5), type: "highpass", freq: 3000 + rnd() * 2000 }); };

  const T = { hook: S("hook"), flash: S("flash"), play: S("play"), news: S("news"), last: S("lastday"), clock: S("clock"), yeah: S("yeah"), truck: S("truck"), quiet: S("quiet"), phone: S("phone"), tog: S("together"), cta: S("cta") };

  // NOW: rain, a few piano notes left hanging
  rain(0, T.flash + 0.2, 1); roomTone(0, T.flash);
  P(0.05, 59, 0.05, 4); P(0.08, 66, 0.045, 4); P(1.1, 74, 0.05, 3.5); P(2.0, 73, 0.045, 3.2); P(2.9, 69, 0.05, 4);
  P(T.flash - 0.9, 71, 0.04, 2);
  whoosh(ctx, sfx, T.flash - 0.45, 0.5, 0.05);

  // THEN: warm, rolling, the whole theme; birds, keys, chips, laughs
  chime(ctx, sfx, T.flash, 0.03);
  arp(T.flash, T.news, { b: 0.62, mel: MEL, g: 1, pad: 0.6 });
  birds(T.flash, T.news, 0.018); keys(T.flash + 0.3, T.news, 0.03); raceHum(T.play, T.news, 0.006);
  laugh(T.flash + 0.3, 0.03, -0.3); laugh(T.flash + 0.7, 0.028, 0.3);
  chips(T.play + 0.3, 0.03); chips(T.play + 0.9, 0.025);
  { const bj = wordT("s2", /^bad/i); laugh(bj + 0.5, 0.03, -0.2); laugh(bj + 0.7, 0.025, 0.2); }

  // THE NEWS: the hands stop on a held minor chord
  { const t = T.news; P(t, 35, 0.08, 6); P(t + 0.02, 59, 0.05, 6); P(t + 0.04, 62, 0.05, 6); P(t + 0.06, 66, 0.045, 6);
    const far = wordT("s3", /^far/i); P(far, 71, 0.05, 4); P(far + 0.02, 55, 0.04, 4); roomTone(t, T.last, 1.2); keys(t, t + 0.7, 0.02); }

  // THE LAST AFTERNOON: the theme, slower, in the sadder order; a clock
  arp(T.last, T.truck - 0.3, { b: 0.8, prog: PROG_M, g: 0.8, pad: 0.4 });
  keys(T.last, T.clock, 0.022); raceHum(T.last, T.clock, 0.005); tick(T.clock + 0.1, T.yeah + 0.5, 0.04, 1);
  { const om = wordT("s6", /^one/i); P(om + 0.3, 74, 0.06, 4); P(om + 1.0, 73, 0.05, 4); P(om + 1.7, 69, 0.055, 5); }

  // THE TRUCK: rain again, a diesel pulling away
  rain(T.truck - 0.3, T.phone + 0.5, 1);
  { const t = T.truck, pa = wordT("s7", /^pulled/i);
    tone(ctx, sfx, { t, dur: E("truck") - t, freq: 42, type: "sawtooth", gain: 0.03, attack: 0.5, release: 1.2, cutoff: 260 });
    tone(ctx, sfx, { t: pa - 0.3, dur: 2.6, freq: 46, glideTo: 70, type: "sawtooth", gain: 0.04, attack: 0.3, release: 1.6, cutoff: 380, pan: -0.4 });
    hiss(ctx, sfx, { t: pa - 0.3, dur: 2.8, gain: 0.025, type: "lowpass", freq: 500, freqTo: 250, attack: 0.3, release: 1.5, pan: -0.5 });
    P(t + 0.1, 35, 0.06, 5); P(t + 0.15, 62, 0.045, 5); P(t + 1.2, 66, 0.045, 4); P(pa + 0.2, 64, 0.05, 4); P(pa + 1.0, 61, 0.045, 5); P(pa + 1.03, 33, 0.05, 5); }

  // DAYS PASS: one note repeated, a clock, nothing resolving
  { const t0 = T.quiet, t1 = T.phone; for (let t = t0 + 0.1, i = 0; t < t1 - 0.3; t += 1.05, i++) { P(t, i % 4 === 3 ? 71 : 69, 0.045, 3); if (i % 2 === 0) P(t + 0.02, [35, 31][(i / 2) % 2], 0.045, 3.5); }
    tick(t0 + 0.05, t1, 0.03, 0.5); }

  // THE PHONE: quiet, then a buzz on the desk and the message tone
  { const li = wordT("s9", /^lit/i) - 0.3; roomTone(T.phone, T.tog + 0.5, 1); rain(T.phone, T.tog, 0.5);
    for (const d of [0, 0.42]) { tone(ctx, sfx, { t: li + d, dur: 0.3, freq: 150, type: "sawtooth", gain: 0.05, attack: 0.01, release: 0.03, cutoff: 400 }); hiss(ctx, sfx, { t: li + d, dur: 0.3, gain: 0.03, type: "lowpass", freq: 300 }); }
    [[83, 0], [88, 0.1]].forEach(([m, d]) => tone(ctx, sfx, { t: li + 0.15 + d, dur: 0.5, freq: mtof(m), gain: 0.05, attack: 0.003, release: 0.45 }));
    P(li + 1.0, 66, 0.05, 4); P(li + 1.7, 69, 0.05, 4); P(li + 2.4, 74, 0.06, 5); P(li + 2.42, 38, 0.06, 5); }

  // TOGETHER: the theme back, whole, a pad under it; laughs from two rooms
  { const t0 = T.tog; arp(t0, T.cta + 0.2, { b: 0.62, mel: MEL, g: 1.05, pad: 1 });
    keys(t0, T.cta - 0.5, 0.025); raceHum(t0 + 0.4, T.cta - 0.4, 0.007);
    const s10 = line("s10").t; for (let t = s10 + 0.8; t < T.cta - 1.5; t += 2.3) laugh(t, 0.022, (rnd() - 0.5) * 0.8); }

  // END CARD: resolve on D
  { const t = T.cta + 0.15; [26, 38, 62, 66, 69, 74, 78].forEach((m, i) => P(t + i * 0.04, m, i < 2 ? 0.08 : 0.05, 6));
    pad(ctx, music, t, Math.max(1, dur - t), [50, 57, 62, 66], { gain: 0.04, cutoff: 1400, attack: 0.8, release: 1.5, type: "triangle" }); chime(ctx, sfx, t + 0.4, 0.025); }
}
