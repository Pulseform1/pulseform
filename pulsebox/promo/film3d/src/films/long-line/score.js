// WHY THE LONGEST LINE LOST: a warm night-market groove at 96 bpm in F major (soft kick, rimshot backbeat, shaker,
// a round bass, Rhodes-ish chords and a pentatonic pluck hook) that starts at 2 AM sleepy and sparse, rewinds (tape
// stop backwards), blooms at 6 PM, gets busier and tighter through the rush, drops out for the critic's look... and
// comes back bright when he loves it. The lonely 2 AM coda, a comic plink for Gus in line, the hook to the end card.
// Sounds: market murmur, sizzle, the wok's whoosh and toss, steamer puffs, coins and tip chimes for every streak, a
// patience "hmph", Gus's laugh, the critic's sting, the clonk of the sign, a slurp.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime, click, step } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 96, b = 60 / BPM, grid = (t) => Math.ceil((t - 0.02) / (b / 2)) * (b / 2);

  // ---------------------------------------------------------------- the band (F Dm Bb C: warm, a little lofi)
  const ROOT = [41, 38, 46, 48], CH = [[0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 10]];
  const chordAt = (t) => Math.floor(t / (b * 4)) % 4;
  const keys = (t0, t1, g = 1) => { for (let t = Math.ceil(t0 / (b * 2)) * b * 2; t < t1 - 0.1; t += b * 2) { const c = chordAt(t), len = Math.min(b * 1.9, t1 - t);
      CH[c].forEach((m, i) => { tone(ctx, music, { t: t + i * 0.012, dur: len, freq: mtof(ROOT[c] + 24 + m), type: "triangle", gain: 0.022 * g, attack: 0.01, release: 0.5, cutoff: 1800 }); tone(ctx, music, { t: t + i * 0.012, dur: len * 0.4, freq: mtof(ROOT[c] + 36 + m), type: "sine", gain: 0.006 * g, attack: 0.004, release: 0.4 }); }); } };
  const bass = (t0, t1, g = 1) => { for (let t = grid(t0), i = Math.round(grid(t0) / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { const k = i % 8, c = chordAt(t); if (![0, 3, 4, 6].includes(k)) continue;
      tone(ctx, music, { t, dur: b * (k === 0 ? 0.9 : 0.4), freq: mtof(ROOT[c] + (k === 6 ? 7 : 0)), type: "sine", gain: 0.11 * g, attack: 0.006, release: 0.12 }); tone(ctx, music, { t, dur: b * 0.3, freq: mtof(ROOT[c] + 12), type: "triangle", gain: 0.02 * g, release: 0.1 }); } };
  const drums = (t0, t1, g = 1, o = {}) => { for (let t = grid(t0), i = Math.round(grid(t0) / (b / 2)); t < t1 - 0.03; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 5) kick(ctx, music, t, 0.26 * g); if (k === 2 || k === 6) { snare(ctx, music, t, 0.07 * g); click(ctx, music, t, 0.08 * g); }
      hat(ctx, music, t, (k % 2 ? 0.016 : 0.009) * g); if (o.shaker) hiss(ctx, music, { t: t + b / 4, dur: 0.05, gain: 0.012 * g, type: "highpass", freq: 6000 }); } };
  // the hook: a pentatonic pluck (F major pentatonic), two bars
  const HOOK = [[72, 0.5], [74, 0.5], [77, 1], [74, 0.5], [72, 0.5], [69, 1], [72, 0.5], [77, 0.5], [79, 0.5], [81, 1.5], [79, 0.5], [77, 0.5], [74, 1]];
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.3, freq: mtof(m), type: "triangle", gain: 0.04 * g, attack: 0.002, release: 0.28, cutoff: 3200 }); tone(ctx, music, { t, dur: 0.12, freq: mtof(m + 12), type: "sine", gain: 0.012 * g, attack: 0.002, release: 0.1 }); };
  const hook = (t0, t1, g = 1) => { let t = grid(t0), i = 0; while (t < t1 - 0.15) { const [m, d] = HOOK[i % HOOK.length]; pluck(t, m, g); t += d * b; i++; } };
  const groove = (t0, t1, g = 1, o = {}) => { if (t1 - t0 < 0.05) return; if (o.drums !== false) drums(t0, t1, g, o); bass(t0, t1, g); keys(t0, t1, (o.keys ?? 1) * g); if (o.hook) hook(t0, t1, g * o.hook); };

  // ---------------------------------------------------------------- the market
  const murmur = (t0, t1, g = 1) => { if (t1 <= t0) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.03 * g, freq: 600, q: 0.6, attack: 0.3, release: 0.4 });
    for (let t = t0; t < t1; t += 0.12 + rnd() * 0.2) { const f = 180 + rnd() * 260; tone(ctx, sfx, { t, dur: 0.12 + rnd() * 0.2, freq: f, glideTo: f * (0.85 + rnd() * 0.3), type: "sawtooth", gain: 0.004 * g, cutoff: 900, q: 2, attack: 0.03, release: 0.08, pan: rnd() * 1.6 - 0.8 }); } };
  const sizzle = (t, d, g = 1) => { hiss(ctx, sfx, { t, dur: d, gain: 0.05 * g, type: "highpass", freq: 3500, attack: 0.05, release: 0.2 }); for (let x = t; x < t + d; x += 0.02 + rnd() * 0.05) click(ctx, sfx, x, 0.02 * g); };
  const puff = (t, g = 1) => hiss(ctx, sfx, { t, dur: 0.45, gain: 0.07 * g, freq: 1800, freqTo: 900, q: 0.8, attack: 0.02, release: 0.35 });
  const coin = (t, g = 1) => { [2637, 3520].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.4, freq: f, type: "sine", gain: 0.04 * g, attack: 0.002, release: 0.35 })); click(ctx, sfx, t, 0.08 * g); };
  const tip = (t, up = 0, g = 1) => { [76, 79, 84].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.06, dur: 0.35, freq: mtof(m + up), type: "triangle", gain: 0.04 * g, attack: 0.002, release: 0.3 })); coin(t + 0.18, 0.7 * g); };
  const swoosh = (t, d = 0.5, g = 1, pan = 0) => whoosh(ctx, sfx, t, d, 0.14 * g, pan);
  const toss = (t) => { swoosh(t - 0.1, 0.35, 1.2); hiss(ctx, sfx, { t, dur: 0.6, gain: 0.08, type: "highpass", freq: 2500, attack: 0.01, release: 0.4 }); tone(ctx, sfx, { t, dur: 0.12, freq: 160, glideTo: 90, gain: 0.08, release: 0.1 }); click(ctx, sfx, t, 0.15); };
  const perfect = (t) => { [72, 76, 79, 84, 88].forEach((m, i) => tone(ctx, music, { t: t + i * 0.05, dur: 0.9, freq: mtof(m), type: "triangle", gain: 0.035, attack: 0.002, release: 0.8 })); chime(ctx, music, t + 0.2, 0.05); };
  const hmph = (t) => { tone(ctx, sfx, { t, dur: 0.25, freq: 240, glideTo: 170, type: "sawtooth", gain: 0.035, cutoff: 1100, q: 3, attack: 0.01, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.2, gain: 0.04, freq: 900, q: 1, release: 0.1 }); };
  const starDrop = (t) => { [88, 84, 79, 72].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.09, dur: 0.2, freq: mtof(m), type: "square", gain: 0.014, cutoff: 3000, release: 0.15 })); tone(ctx, sfx, { t: t + 0.4, dur: 0.15, freq: 300, glideTo: 120, gain: 0.05, release: 0.1 }); };
  const haha = (t0, n = 6, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + k * 0.16, f = 200 - k * 5; tone(ctx, sfx, { t, dur: 0.11, freq: f, glideTo: f * 0.82, type: "sawtooth", gain: 0.03 * g, cutoff: 1400, q: 3, attack: 0.01, release: 0.06 }); } };
  const grumbles = (t0, d, g = 1) => { for (let k = 0; k < 18; k++) { const t = t0 + rnd() * d, f = 140 + rnd() * 90; tone(ctx, sfx, { t, dur: 0.2 + rnd() * 0.2, freq: f, glideTo: f * 0.85, type: "sawtooth", gain: 0.012 * g, cutoff: 900, q: 3, attack: 0.02, release: 0.08, pan: rnd() * 1.4 - 0.7 }); } };
  const tapFeet = (t0, t1) => { for (let t = t0; t < t1; t += b / 2) step(ctx, sfx, t + rnd() * 0.02, 0.04, true); };
  const sting = (t) => { [[53, 0], [56, 0], [60, 0], [59, 0.35], [55, 0.35]].forEach(([m, d]) => tone(ctx, music, { t: t + d, dur: d ? 0.9 : 0.3, freq: mtof(m), type: "sawtooth", gain: 0.022, cutoff: 1600, attack: 0.01, release: d ? 0.6 : 0.15 })); };
  const gulp = (t) => tone(ctx, sfx, { t, dur: 0.2, freq: 420, glideTo: 180, type: "sine", gain: 0.06, release: 0.12 });
  const clonk = (t) => { impact(ctx, big, t, 0.22); kick(ctx, sfx, t, 0.35); [180, 410, 660].forEach((f, i) => tone(ctx, sfx, { t, dur: 0.5 - i * 0.1, freq: f, type: "square", gain: 0.03 / (1 + i), cutoff: 1500, release: 0.4 - i * 0.1 })); };
  const slurp = (t) => { hiss(ctx, sfx, { t, dur: 0.5, gain: 0.08, freq: 900, freqTo: 2600, q: 3, attack: 0.02, release: 0.1 }); tone(ctx, sfx, { t, dur: 0.45, freq: 500, glideTo: 1100, type: "sine", gain: 0.02, release: 0.1 }); };
  const tapeStop = (t, d) => { const c = chordAt(t); CH[c].forEach((m) => tone(ctx, music, { t, dur: d, freq: mtof(ROOT[c] + 24 + m), glideTo: mtof(ROOT[c] + 12 + m), type: "triangle", gain: 0.03, release: 0.1 })); tone(ctx, music, { t, dur: d, freq: mtof(ROOT[c]), glideTo: mtof(ROOT[c] - 12), gain: 0.08, release: 0.1 }); };
  const rewind = (t, d) => { for (let x = t; x < t + d; x += 0.05) tone(ctx, sfx, { t: x, dur: 0.05, freq: 600 + rnd() * 1800, glideTo: 300, type: "sawtooth", gain: 0.012, cutoff: 3000, release: 0.03 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 2500, freqTo: 800, q: 1.5, attack: 0.05, release: 0.1 }); };
  const lonely = (t0, t1, g = 1) => { pad(ctx, music, t0, t1 - t0, [53, 60, 65, 69], { gain: 0.035 * g, cutoff: 900, attack: 0.5, release: 0.6, type: "triangle" }); };

  // ===== 1. cold open, 2 AM: sleepy keys and a lonely pluck; the whip to Mei: coins
  { const s = S("cold"), c1 = wordT("h1", /^the$/i, 0.18) - 0.05, c2 = wordT("h1", /^to$/i, 0.6) - 0.12;
    lonely(s.t0, s.t1); murmur(s.t0, s.t1, 0.35); click(ctx, sfx, s.t0 + 0.2, 0.15); click(ctx, sfx, s.t0 + 0.8, 0.12);
    [77, 74, 72, 69].forEach((m, i) => pluck(c1 + 0.1 + i * b, m, 0.6)); tone(ctx, sfx, { t: c1 + 0.3, dur: 1.4, freq: 120, glideTo: 90, type: "sawtooth", gain: 0.01, cutoff: 500, attack: 0.3, release: 0.6 });
    swoosh(c2 - 0.12, 0.3, 1.3); for (let k = 0; k < 6; k++) coin(c2 + 0.15 + k * 0.13, 0.8); hook(c2 + 0.1, s.t1, 0.7); }
  // ===== 2. title + rewind
  { const s = S("title"), rw = s.t0 + Math.max(s.dur * 0.55, s.dur - 1.1);
    pad(ctx, music, s.t0, rw - s.t0, [53, 57, 60, 65, 69], { gain: 0.04, cutoff: 1400, attack: 0.05, release: 0.3, type: "triangle" }); impact(ctx, big, s.t0 + 0.05, 0.18); chime(ctx, music, s.t0 + 0.1, 0.05);
    tapeStop(rw - 0.05, 0.4); rewind(rw, s.t1 - rw); }
  // ===== 3. 6 PM, the market opens: the groove blooms; lanterns ping on along the street
  { const s = S("aerial"); groove(s.t0, s.t1, 0.85, { hook: 1 }); murmur(s.t0, s.t1, 0.8); riser(ctx, music, s.t0, 0.8, 0.05);
    for (let k = 0; k < 10; k++) tone(ctx, sfx, { t: s.t0 + 0.3 + k * (s.dur - 0.6) / 10, dur: 0.4, freq: mtof(84 + [0, 2, 4, 7, 9][k % 5]), type: "sine", gain: 0.015, release: 0.35, pan: -0.8 + k * 0.16 }); }
  // ===== 4. Gus: a swaggering bass, his slow stir; the sign gets a ta-da
  { const s = S("gus"), c1 = wordT("s2", /^he$/i, 0.55) - 0.1; groove(s.t0, s.t1, 0.9, { hook: 0.6 }); murmur(s.t0, s.t1, 0.7); sizzle(s.t0, c1 - s.t0, 0.5);
    [65, 69, 72, 77].forEach((m, i) => pluck(c1 + 0.05 + i * 0.09, m, 1.1)); chime(ctx, music, c1 + 0.4, 0.05); }
  // ===== 5. Mei waves (a little plink); Gus laughs, the hat pops off
  { const s = S("mei"), c1 = wordT("s3", /^gus$/i, 0.5) - 0.1; groove(s.t0, s.t1, 0.85, { hook: 0.7 }); murmur(s.t0, s.t1, 0.6);
    pluck(s.t0 + 0.4, 84, 0.8); pluck(s.t0 + 0.55, 81, 0.8); haha(c1 + 0.05, 9, 1.2); tone(ctx, sfx, { t: c1 + 0.6, dur: 0.3, freq: 300, glideTo: 900, type: "triangle", gain: 0.05, release: 0.15 }); }
  // ===== 6. the diagram: the band thins (bass + keys), a tick per person joining the line, a falling tone for the meter
  { const s = S("diagram"), c1 = wordT("s4", /^the$/i, 0.35) - 0.05; groove(s.t0, s.t1, 0.7, { drums: false, keys: 1.2 }); impact(ctx, big, s.t0, 0.1);
    for (let k = 0; k < 14; k++) { const t = c1 + (s.t1 - 0.4 - c1) * k / 14; click(ctx, sfx, t, 0.12); tone(ctx, sfx, { t, dur: 0.08, freq: mtof(84 - k), type: "square", gain: 0.01, cutoff: 3000, release: 0.06 }); }
    tone(ctx, music, { t: c1, dur: s.t1 - c1, freq: mtof(72), glideTo: mtof(60), type: "sine", gain: 0.015, attack: 0.2, release: 0.3 }); }
  // ===== 7. leaving: tapping, hmph, a star falls
  { const s = S("leave"), c1 = s.t0 + s.dur * 0.5; groove(s.t0, s.t1, 0.85); murmur(s.t0, s.t1, 0.6); tapFeet(s.t0 + 0.2, c1);
    hmph(c1 + 0.05); for (let t = c1 + 0.2; t < s.t1; t += 0.22) step(ctx, sfx, t, 0.08, true); starDrop(c1 + 0.3); }
  // ===== 8. the wok: sizzle, steam, a held breath as it glows... TOSS... PERFECT
  { const s = S("wok"), c1 = wordT("s6", /^toss$/i, 0.3) - 0.08, c2 = wordT("s6", /^glows/i, 0.6) + 0.1, c3 = wordT("s6", /^perfect$/i, 0.8) - 0.15;
    groove(s.t0, c1, 1, { shaker: true, hook: 0.8 }); sizzle(s.t0, s.t1 - s.t0, 1); puff(s.t0 + 0.4); click(ctx, sfx, s.t0 + 0.2, 0.2); click(ctx, sfx, s.t0 + 0.5, 0.2);
    pad(ctx, music, c1, c3 - c1 + 0.2, [65, 69, 72, 76], { gain: 0.035, cutoff: 2400, attack: 0.1, release: 0.2, type: "triangle" }); riser(ctx, music, c1, c2 - c1, 0.05);
    toss(c2); perfect(c3 - 0.15); groove(c3, s.t1, 1, { shaker: true }); }
  // ===== 9. the streak: one serve per bar, tips climbing in pitch
  { const s = S("streak"), step4 = s.dur / 4; groove(s.t0, s.t1, 1, { shaker: true, hook: 1 }); murmur(s.t0, s.t1, 0.6);
    for (let i = 0; i < 4; i++) { const t = s.t0 + i * step4 + step4 * 0.42; tip(t, i * 2, 1); if (i >= 2) { chime(ctx, music, t + 0.1, 0.04); } swoosh(s.t0 + i * step4 + 0.05, 0.25, 0.6); } }
  // ===== 10. the rush: the crowd swells; the groove doubles up; grumbles and tapping in the line
  { const s = S("rush"), c1 = wordT("s8", /^gus/i, 0.4) - 0.1, c2 = wordT("s8", /^and$/i, 0.75) - 0.1;
    groove(s.t0, s.t1, 1.05, { shaker: true, hook: 0.8 }); murmur(s.t0, s.t1, 1.6); riser(ctx, music, s.t0, 0.6, 0.06); chime(ctx, music, s.t0 + 0.1, 0.04);
    swoosh(c1 - 0.1, 0.5); tapFeet(c1, s.t1); grumbles(c2, s.t1 - c2, 1.4); sizzle(c2, s.t1 - c2, 0.6); }
  // ===== 11. the critic: a sly sting; a gulp; the music drops out on the look; his footsteps crossing
  { const s = S("critic"), c1 = wordT("s9", /^one$/i, 0.35) - 0.1, c2 = wordT("s9", /^and$/i, 0.7) - 0.15;
    groove(s.t0, c1, 0.8, { hook: 0 }); sting(s.t0 + 0.1); gulp(s.t0 + 0.9); murmur(s.t0, s.t1, 0.7); grumbles(s.t0, s.t1 - s.t0, 0.8);
    tapeStop(c1 - 0.1, 0.35); pad(ctx, music, c1, c2 - c1, [56, 60, 63], { gain: 0.025, cutoff: 900, attack: 0.1, release: 0.2, type: "triangle" });
    for (let t = c2; t < s.t1; t += 0.3) step(ctx, sfx, t, 0.07, true); pluck(c2 + 0.2, 72, 0.8); pluck(c2 + 0.5, 76, 0.8); pluck(c2 + 0.8, 79, 0.9); }
  // ===== 12. served in seconds: SWOOSH, then the band comes back bright; confetti pops; stars ding up
  { const s = S("served"), c1 = wordT("s10", /^the$/i, 0.45) - 0.1; swoosh(s.t0, 0.3, 1.3); click(ctx, sfx, s.t0 + 0.3, 0.3); puff(s.t0 + 0.35, 0.7);
    groove(c1, s.t1, 1.1, { shaker: true, hook: 1.1 }); impact(ctx, big, c1 + 0.35, 0.15); perfect(c1 + 0.35); for (let k = 0; k < 5; k++) tip(c1 + 0.6 + k * 0.14, k * 2, 0.5); }
  // ===== 13. 2 AM again: the lonely pad, a slow plink... CLONK
  { const s = S("twoam"), fall = wordT("s11", /^slow/i, 0.9) - 0.05; lonely(s.t0, s.t1, 1.1); murmur(s.t0, s.t1, 0.25);
    [81, 77, 74, 72, 69, 65].forEach((m, i) => { const t = s.t0 + 0.3 + i * b * 1.5; if (t < fall) pluck(t, m, 0.55); });
    tone(ctx, sfx, { t: fall, dur: 0.33, freq: 900, glideTo: 300, type: "sine", gain: 0.02, release: 0.1 }); clonk(fall + 0.33); }
  // ===== 14. Gus in line: a sheepish two-note plink; at Mei's: the groove, a slurp
  { const s = S("kicker"), c1 = wordT("s12", /^he$/i, 0.3) - 0.05, c2 = wordT("s12", /^at$/i, 0.75) - 0.1;
    pluck(s.t0 + 0.2, 69, 0.8); pluck(s.t0 + 0.55, 68, 0.8); for (let t = c1; t < c2; t += 0.25) step(ctx, sfx, t, 0.05);
    groove(c2, s.t1, 0.9, { hook: 1 }); slurp(c2 + 0.5); slurp(c2 + 1.3); coin(c2 + 0.2, 0.8); }
  // ===== end card: the hook to the end
  { const s = S("cta"); groove(s.t0, dur - 0.25, 0.95, { shaker: true, hook: 1.1 }); chime(ctx, music, s.t0, 0.05); impact(ctx, big, s.t0, 0.15); music.gain.setTargetAtTime(0, dur - 0.4, 0.1); }
}
