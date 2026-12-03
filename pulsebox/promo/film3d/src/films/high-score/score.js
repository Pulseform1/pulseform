// THE SCORE NOBODY COULD BEAT sound: a warm diner tune (electric piano, upright-bass plucks, brushed hats) with
// arcade bleeps; each failed challenger gets a "wah-wah" GAME OVER (plus a boing, a clang, a whine). The montage
// bounces; then a storm: rain (bright outside, muffled inside), rolling thunder, a crack, the power dying with a
// falling whine and a CRT pop, then only rain. Footsteps and a flashlight click in the dark; a truck idling in the
// rain, a coin, the machine booting. The last run is a pulsing synth over a heartbeat and a riser; ONE MILLION is a
// hit, the lights clunking back on, a cheering crowd, an air horn and a brass fanfare. A drum roll for the old
// champion, a piano for Gus, a tiny "ding" when he speaks; the next morning gets a record scratch and a whistle.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, heartbeat, step, chime, ping } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };

  // ------------------------------------------------------------------ instruments
  const ep = (bus, t, m, g = 0.05, d = 1.2) => { tone(ctx, bus, { t, dur: d, freq: mtof(m), gain: g, attack: 0.004, release: d * 0.9 }); tone(ctx, bus, { t, dur: d * 0.5, freq: mtof(m) * 2, gain: g * 0.25, attack: 0.003, release: d * 0.4 }); tone(ctx, bus, { t, dur: 0.15, freq: mtof(m) * 7, gain: g * 0.05, attack: 0.001, release: 0.12 }); };
  const bass = (bus, t, m, g = 0.08, d = 0.35) => tone(ctx, bus, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.004, release: d * 0.8, cutoff: 600 });
  const pluck = (bus, t, m, g = 0.05, pan = 0) => tone(ctx, bus, { t, dur: 0.2, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: 0.18, cutoff: 2600, pan });
  const glock = (bus, t, m, g = 0.035) => { tone(ctx, bus, { t, dur: 1.2, freq: mtof(m), gain: g, attack: 0.002, release: 1.1 }); tone(ctx, bus, { t, dur: 0.4, freq: mtof(m) * 2.76, gain: g * 0.3, attack: 0.002, release: 0.35 }); };
  const blip = (t, m, g = 0.03, d = 0.05, pan = 0.2) => tone(ctx, sfx, { t, dur: d, freq: mtof(m), type: "square", gain: g, attack: 0.001, release: d * 0.6, cutoff: 3500, pan });
  const bleeps = (t0, t1, g = 0.022, rate = 0.09) => { for (let t = t0, i = 0; t < t1; t += rate, i++) blip(t, 72 + ((i * 5) % 12), g * (i % 4 === 0 ? 1.4 : 0.8), 0.035); };
  const eat = (t, g = 0.04) => { blip(t, 84, g, 0.04); blip(t + 0.04, 91, g, 0.06); };
  const wahwah = (t, g = 0.06) => [[67, 0.22], [66, 0.22], [65, 0.22], [64, 0.7]].reduce((x, [m, d]) => { tone(ctx, sfx, { t: x, dur: d, freq: mtof(m), glideTo: d > 0.5 ? mtof(m - 0.6) : 0, type: "square", gain: g, attack: 0.01, release: 0.08, cutoff: 1800 }); return x + d + 0.02; }, t);
  const boing = (t, g = 0.07) => tone(ctx, sfx, { t, dur: 0.45, freq: 180, glideTo: 720, gain: g, attack: 0.005, release: 0.3 });
  const clang = (t, g = 0.2) => { impact(ctx, sfx, t, g * 0.5); [1, 2.76, 5.4, 8.9].forEach((r, i) => tone(ctx, sfx, { t, dur: 0.8 - i * 0.15, freq: 220 * r, gain: g * 0.15 / (i + 1), attack: 0.001, release: 0.7 - i * 0.15 })); };
  const whine = (t, g = 0.04) => { tone(ctx, sfx, { t, dur: 0.5, freq: 900, glideTo: 600, gain: g, attack: 0.05, release: 0.2 }); tone(ctx, sfx, { t: t + 0.55, dur: 0.7, freq: 820, glideTo: 480, gain: g * 0.9, attack: 0.05, release: 0.4 }); };
  const squeak = (t, g = 0.012) => tone(ctx, sfx, { t, dur: 0.09, freq: 2400 + rnd() * 600, glideTo: 2900, gain: g, attack: 0.01, release: 0.05 });
  const rain = (t, d, g, inside) => { if (d <= 0) return; hiss(ctx, sfx, { t, dur: d, gain: g, type: inside ? "lowpass" : "bandpass", freq: inside ? 900 : 3200, q: 0.5, attack: 0.15, release: 0.2 }); if (!inside) hiss(ctx, sfx, { t, dur: d, gain: g * 0.5, type: "lowpass", freq: 500, attack: 0.15, release: 0.2 });
    for (let x = t; x < t + d; x += 0.04 + rnd() * 0.05) hiss(ctx, sfx, { t: x, dur: 0.012, gain: g * (inside ? 0.35 : 0.5) * rnd(), type: "highpass", freq: inside ? 2500 : 5000, pan: rnd() * 1.6 - 0.8 }); };
  const thunder = (t, g = 0.3, crack = false) => {
    if (crack) { for (let k = 0; k < 5; k++) hiss(ctx, big, { t: t + k * 0.03 + rnd() * 0.02, dur: 0.08, gain: g * (0.9 - k * 0.12), type: "highpass", freq: 1500 }); impact(ctx, big, t, g * 0.9); }
    hiss(ctx, big, { t: t + (crack ? 0.05 : 0.3), dur: 3.2, gain: g * 0.7, type: "lowpass", freq: 260, freqTo: 90, attack: crack ? 0.02 : 0.4 });
    tone(ctx, big, { t: t + 0.1, dur: 2.6, freq: 48, glideTo: 30, type: "sawtooth", gain: g * 0.15, attack: 0.2, release: 1.6, cutoff: 200 }); };
  const flashT = (lt0, times) => times.map((k) => lt0 + k);
  const brass = (t, notes, d = 0.8, g = 0.12) => notes.forEach((m, i) => tone(ctx, big, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g / notes.length, attack: 0.03, release: d * 0.5, cutoff: 900, cutoffTo: 2600, detune: (i - 1) * 6 }));
  const cheer = (t, d = 2.6, g = 0.12) => { for (let x = 0; x < d; x += 0.03) { const env = Math.min(1, x / 0.25) * Math.min(1, (d - x) / 1.2); hiss(ctx, big, { t: t + x, dur: 0.07, gain: g * env * (0.6 + rnd() * 0.5), type: "bandpass", freq: 700 + rnd() * 1800, q: 1.2, pan: rnd() * 1.4 - 0.7 }); }
    for (let k = 0; k < 10; k++) { const s = t + rnd() * d * 0.7, f = 500 + rnd() * 500; tone(ctx, big, { t: s, dur: 0.5, freq: f, glideTo: f * 1.5, type: "triangle", gain: g * 0.12, attack: 0.05, release: 0.25, pan: rnd() * 1.6 - 0.8 }); clap(ctx, big, s + 0.4, g * 0.25); } };
  const murmur = (t, d, g = 0.03) => { for (let x = 0; x < d; x += 0.12) hiss(ctx, sfx, { t: t + x, dur: 0.25, gain: g * (0.5 + rnd() * 0.6), type: "bandpass", freq: 300 + rnd() * 500, q: 3, pan: rnd() * 1.2 - 0.6 }); };
  const airhorn = (t, g = 0.08) => { for (const [d, len] of [[0, 0.22], [0.28, 0.22], [0.56, 0.6]]) [0, 4, 7].forEach((m) => tone(ctx, big, { t: t + d, dur: len, freq: mtof(65 + m), type: "sawtooth", gain: g / 3, attack: 0.01, release: 0.06, cutoff: 3000 })); };
  const roll = (t, d, g = 0.12) => { for (let x = 0; x < d; x += 0.045) hiss(ctx, big, { t: t + x, dur: 0.05, gain: g * (0.3 + 0.7 * (x / d)), freq: 1900, q: 0.8 }); };
  const scratch = (t, g = 0.2) => { hiss(ctx, big, { t, dur: 0.12, gain: g, freq: 1200, freqTo: 3200, q: 2 }); hiss(ctx, big, { t: t + 0.12, dur: 0.16, gain: g * 0.8, freq: 3000, freqTo: 600, q: 2 }); };
  const clunk = (t, g = 0.25) => { hiss(ctx, sfx, { t, dur: 0.03, gain: g * 0.6, type: "bandpass", freq: 1600, q: 1.5 }); tone(ctx, sfx, { t, dur: 0.09, freq: 140, glideTo: 70, gain: g * 0.5, attack: 0.001, release: 0.08 }); };
  const bird = (t, g = 0.025) => { const f = 2600 + rnd() * 1600; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.11, dur: 0.08, freq: f, glideTo: f * 1.35, gain: g, attack: 0.01, release: 0.05, pan: 0.5 }); };
  const whistle = (t, notes, b = 0.28, g = 0.035) => notes.forEach((m, i) => m && tone(ctx, sfx, { t: t + i * b, dur: b * 0.9, freq: mtof(m), glideTo: mtof(m) * 1.01, gain: g, attack: 0.04, release: 0.08 }));

  // the diner tune: Rhodes chords on 2 and 4, a walking bass, brushes. [from, to, gain]
  const tune = (t0, t1, g = 1, bpm = 92) => { const b = 60 / bpm, prog = [[50, 57, 60, 65], [43, 55, 59, 62], [48, 55, 64, 67], [45, 55, 60, 64]], walk = [[38, 41, 45, 43], [31, 35, 38, 40], [36, 40, 43, 45], [33, 36, 40, 43]];
    const mel = [74, null, 76, 77, 79, null, 77, 76, 74, null, 72, null, 71, 72, 74, null];
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const k = Math.floor(i / 4) % 4, fade = clamp((t1 - t) / (2 * b)) * clamp((t - t0) / b + 0.3);
      bass(music, t, walk[k][i % 4], 0.09 * g * fade); if (i % 2) prog[k].slice(1).forEach((m, j) => ep(music, t + j * 0.008, m, 0.022 * g * fade, 0.5));
      hat(ctx, music, t, 0.008 * g * fade); if (i % 2) hat(ctx, music, t + b * 0.66, 0.006 * g * fade);
      const m = mel[i % 16]; if (m && i >= 8) ep(music, t, m + 12, 0.02 * g * fade, 0.6); } };

  // ------------------------------------------------------------------ 1. the hook: the machine, after hours
  if (S.hook) { const s = S.hook; hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.006, type: "lowpass", freq: 300 }); tone(ctx, sfx, { t: s.t0, dur: s.dur, freq: 60, gain: 0.008, attack: 0.5, release: 0.5 });
    for (let t = s.t0 + 0.2, i = 0; t < s.t1; t += 0.6, i++) blip(t, [72, 76, 79, 84][i % 4], 0.018, 0.08);
    pad(ctx, music, s.t0, s.dur + 0.3, [50, 57, 62, 65], { gain: 0.022, cutoff: 800, attack: 0.8, release: 0.5, type: "triangle" });
    const t2 = s.t0 + s.L("h2"); [62, 65, 69, 72].forEach((m, i) => ep(music, t2 + i * 0.28, m, 0.04, 1.5)); }
  // 2-4. the challengers
  if (S.mayor) { const s = S.mayor, tO = s.t0 + s.dur * 0.42; tune(s.t0, (S.arrive || s).t0, 0.7, 104); bleeps(s.t0, tO, 0.02); wahwah(tO, 0.05); boing(tO + 0.05, 0.06); }
  if (S.sheriff) { const s = S.sheriff, tK = s.t0 + s.dur * 0.3 + 0.15; bleeps(s.t0, tK, 0.015); clang(tK, 0.25); tone(ctx, sfx, { t: tK + 0.05, dur: 0.3, freq: 300, glideTo: 520, type: "square", gain: 0.02, cutoff: 1500 });
    for (let t = tK + 0.25; t < s.t1; t += 0.35) step(ctx, sfx, t, 0.07, true); }
  if (S.dog) { const s = S.dog, tO = s.t0 + s.dur * 0.55; bleeps(s.t0, tO, 0.018, 0.13); wahwah(tO, 0.045); whine(tO + 0.4, 0.035); }
  // 5. moving in: a sunny street
  if (S.arrive) { const s = S.arrive; for (let k = 0; k < 4; k++) bird(s.t0 + 0.3 + k * 0.7, 0.02); for (let k = 0; k < 5; k++) step(ctx, sfx, s.t0 + 0.15 + k * 0.38, 0.04, true);
    [79, 83, 86].forEach((m, i) => glock(music, s.t0 + i * 0.1, m, 0.035)); }
  // 6-7. all summer; Gus watches
  if (S.summer) { const s = S.summer, b = s.dur / 6; tune(S.arrive ? S.arrive.t0 + 0.2 : s.t0, (S.gus || s).t1, 1, 112);
    for (let i = 0; i < 6; i++) { whoosh(ctx, sfx, s.t0 + i * b - 0.15, 0.25, 0.05); bleeps(s.t0 + i * b, s.t0 + (i + 1) * b - 0.1, 0.012, 0.11); if (i === 1) eat(s.t0 + i * b + 0.3, 0.04); if (i === 3) wahwah(s.t0 + i * b + 0.05, 0.03); } }
  if (S.gus) { const s = S.gus; for (let t = s.t0 + 0.2; t < s.t1; t += 0.3 + rnd() * 0.2) squeak(t, 0.01); bleeps(s.t0, s.t1, 0.006, 0.15); }

  // ------------------------------------------------------------------ 8-11. the storm; the power goes out
  const outside = [];   // [t0, t1] stretches of the film we hear from the street
  if (S.storm) { const s = S.storm; outside.push([s.t0, s.t1]); thunder(s.t0 + 0.35, 0.28, true); thunder(s.t0 + s.dur * 0.72, 0.2, false);
    pad(ctx, music, s.t0, (S.outage || s).t0 - s.t0 + 0.2, [38, 45, 50, 53], { gain: 0.03, cutoff: 600, attack: 1.0, release: 0.4 }); }
  if (S.close) { const s = S.close; thunder(s.t0 + s.dur * 0.8, 0.12, false); bleeps(s.t0, s.t1, 0.022, 0.07); for (let t = s.t0 + 0.1; t < s.t1; t += 0.5) heartbeat(ctx, sfx, t, 0.2);
    tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(50), type: "sawtooth", gain: 0.02, attack: 0.5, release: 0.2, cutoff: 500, cutoffTo: 1400 }); }
  if (S.outage) { const s = S.outage, tS = s.t0 + 0.12; thunder(tS, 0.45, true); bleeps(s.t0, tS + 0.3, 0.02, 0.07);
    tone(ctx, sfx, { t: tS + 0.15, dur: 0.9, freq: 260, glideTo: 30, type: "sawtooth", gain: 0.05, attack: 0.01, release: 0.3, cutoff: 1200 }); clunk(tS + 0.55, 0.3);
    hiss(ctx, sfx, { t: tS + 0.42, dur: 0.06, gain: 0.08, type: "highpass", freq: 3000 }); tone(ctx, sfx, { t: tS + 0.42, dur: 0.3, freq: 15600, gain: 0.006, release: 0.25 }); }
  if (S.gone) { const s = S.gone; thunder(s.t0 + s.dur * 0.6, 0.12, false); [69, 65, 62, 64, 60].forEach((m, i) => piano(ctx, music, s.t0 + 0.3 + i * 0.55, m, 0.04, 2.2)); }
  if (S.sitdown) { const s = S.sitdown; for (let k = 0, t = s.t0 + 0.15; t < s.t0 + s.dur * 0.55; k++, t += 0.42) step(ctx, sfx, t, 0.09, true); click(ctx, sfx, s.t0 + 0.05, 0.12);
    tone(ctx, sfx, { t: s.t0 + s.dur * 0.6, dur: 0.25, freq: 110, glideTo: 90, type: "sawtooth", gain: 0.02, cutoff: 600 }); [62, 65, 69].forEach((m, i) => piano(ctx, music, s.t0 + s.dur * 0.65 + i * 0.4, m, 0.035, 2.5)); }
  // 12. the truck, the cable, the coin
  if (S.truck) { const s = S.truck, tH = wordT(s, "s12", /^handed/i, 0.62) - 0.15; outside.push([s.t0, tH]);
    thunder(s.t0 + (tH - s.t0) * 0.5, 0.18, true); tone(ctx, sfx, { t: s.t0, dur: tH - s.t0, freq: 42, type: "sawtooth", gain: 0.03, attack: 0.2, release: 0.1, cutoff: 180 });
    for (let t = s.t0 + 0.3; t < tH; t += 0.36) { step(ctx, sfx, t, 0.06); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.03, type: "bandpass", freq: 1200 }); }
    for (let t = s.t0; t < tH; t += 0.11) hiss(ctx, sfx, { t, dur: 0.1, gain: 0.012, type: "lowpass", freq: 400 });
    tune(s.t0, tH + 0.3, 0.55, 76);
    ping(ctx, sfx, tH + 0.42, 0.05); clunk(tH + 0.58, 0.2); blip(tH + 0.62, 60, 0.03, 0.1);
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => blip(tH + 0.7 + i * 0.07, m, 0.03, 0.08)); for (let k = 0; k < 6; k++) blip(tH + 1.3 + k * 0.11, 96, 0.012, 0.02); }
  // 13. the town comes to watch
  if (S.crowd) { const s = S.crowd, tW = wordT(s, "s13", /^whole/i, 0.35) - 0.12; outside.push([s.t0, tW + 0.9]); thunder(s.t0 + 0.25, 0.15, false);
    for (let t = s.t0 + 0.2; t < tW + 0.9; t += 0.23) step(ctx, sfx, t, 0.04, rnd() > 0.5);
    [88, 93, 88, 93].forEach((m, i) => tone(ctx, sfx, { t: tW + 0.9 + i * 0.07, dur: 0.9, freq: mtof(m), gain: 0.04 * (1 - i * 0.15), attack: 0.002, release: 0.85 }));
    murmur(tW + 0.9, s.t1 - tW - 0.9, 0.035); bleeps(tW + 0.9, s.t1, 0.015, 0.09);
    brass(s.t0 + 0.1, [50, 57, 62], 0.4, 0.07); tune(s.t0, s.t1, 0.6, 96); }
  // 14-15. the last run
  const tM = S.million ? S.million.t0 : dur;
  if (S.run) { const s = S.run, b = 60 / 128; riser(ctx, big, s.t0, tM - s.t0, 0.12);
    for (let t = s.t0, i = 0; t < tM - 0.02; t += b / 2, i++) { tone(ctx, music, { t, dur: b / 2, freq: mtof([50, 62, 57, 62][i % 4]), type: "sawtooth", gain: 0.03, attack: 0.005, release: 0.1, cutoff: 1200 + i * 30 }); if (i % 2 === 0) kick(ctx, music, t, 0.12); }
    bleeps(s.t0, tM, 0.018, 0.06); for (let t = s.t0; t < tM; t += 0.45) heartbeat(ctx, sfx, t, 0.22); }
  if (S.closer) { const s = S.closer; tone(ctx, sfx, { t: s.t0, dur: s.dur, freq: 1200, glideTo: 2400, gain: 0.01, attack: 0.1, release: 0.05 }); }
  // 16. ONE MILLION
  if (S.million) { const s = S.million, t = s.t0; impact(ctx, big, t, 0.55); kick(ctx, big, t, 0.6); hiss(ctx, big, { t, dur: 0.5, gain: 0.1, type: "highpass", freq: 4000 });
    [0.08, 0.14, 0.2].forEach((d) => clunk(t + d, 0.22));
    [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => blip(t + 0.05 + i * 0.06, m, 0.035, 0.09));
    cheer(t + 0.12, (S.table ? S.table.t0 + 1.2 : t + 2.6) - t, 0.15); airhorn(t + 0.2, 0.07);
    [[60, 64, 67], [62, 65, 69], [64, 67, 72]].forEach((ch, i) => brass(t + 0.2 + i * 0.22, ch.map((m) => m + 12), i === 2 ? 1.4 : 0.2, 0.16)); }
  if (S.table) { const s = S.table, kR = s.t0 + s.dur * 0.55; murmur(s.t0, s.dur, 0.02); roll(s.t0 + 0.4, kR - s.t0 - 0.2, 0.12);
    impact(ctx, big, kR + 0.15, 0.3); brass(kR + 0.15, [50, 57, 62, 65], 1.4, 0.16); tone(ctx, big, { t: kR + 0.15, dur: 1.6, freq: mtof(38), type: "sawtooth", gain: 0.05, cutoff: 400, release: 1.2 }); }
  if (S.gusrec) { const s = S.gusrec; [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 64], [43, 50, 59, 65]].forEach((ch, i) => ch.forEach((m, j) => piano(ctx, music, s.t0 + 0.2 + i * (s.dur / 4) + j * 0.03, m, 0.03, 3))); }
  if (S.word) { const s = S.word, tB = s.t0 + s.E("s19") - 0.15; [72, 76, 79].forEach((m, i) => piano(ctx, music, s.t0 + 0.3 + i * 0.6, m, 0.03, 2.5)); chime(ctx, sfx, tB, 0.05); pad(ctx, music, tB, 1.6, [60, 64, 67, 72], { gain: 0.025, cutoff: 1400, attack: 0.3, release: 0.8, type: "triangle" }); }

  // ------------------------------------------------------------------ 17-19. the next morning
  if (S.morning) { const s = S.morning, tP = s.t0 + s.dur * 0.62; for (let k = 0; k < 5; k++) bird(s.t0 + 0.2 + k * 0.6, 0.022); tune(s.t0, tP, 0.8, 100);
    [88, 93].forEach((m, i) => tone(ctx, sfx, { t: s.t0 + 0.1 + i * 0.08, dur: 0.8, freq: mtof(m), gain: 0.03, release: 0.75 }));
    scratch(tP, 0.16); brass(tP + 0.2, [45, 52], 0.25, 0.12); brass(tP + 0.5, [44, 51], 0.25, 0.12); brass(tP + 0.8, [43, 50], 0.8, 0.12); }
  if (S.denial) { const s = S.denial, tG = wordT(s, "s21", /^and$/i, 0.4) - 0.1, tE = s.t0 + s.E("s21");
    whistle(tG + 0.1, [79, 76, 79, 81, 79, null, 76, 74, 76], 0.24, 0.03);
    for (let i = 0, t = tE + 0.35; t < s.t1; i++, t += 0.25) pluck(music, t, [45, 48, 45, 44][i % 4], 0.06, i % 2 ? 0.3 : -0.3); }
  if (S.lineup) { const s = S.lineup; for (let i = 0, t = s.t0; t < s.t1 - 0.1; i++, t += 0.25) { pluck(music, t, [45, 48, 52, 51, 50, 48, 47, 44][i % 8], 0.055, i % 2 ? 0.3 : -0.3); if (i % 4 === 3) glock(music, t, [81, 84, 83, 80][Math.floor(i / 4) % 4], 0.02); } }

  // rain from the storm to the morning: bright outside, muffled inside
  if (S.storm) { const t0 = S.storm.t0, t1 = S.morning ? S.morning.t0 : dur; let t = t0;
    outside.sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { rain(t, a - t, 0.03, true); rain(a, b - a, 0.07, false); t = b; }); rain(t, t1 - t, 0.03, true); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.026, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
}
