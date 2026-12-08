// LAST PARCEL: a breakneck chase cue at 160 bpm in D minor (driving kick on every beat, snare backbeats, a galloping
// bass, brass stabs on the cuts, a fast string ostinato, the clock tower's tick in the hats) that never lets up until
// the awning rips: then the music cuts dead, wind and a heartbeat through the slow-motion fall, the tether CLANKs onto
// the weathervane and the whole band slams back in for the giant swing, rising to the dunk... BONG (the bell, alone).
// A comic plucked bit for the cake; the theme again for the end card.
// Sounds: rope twangs and thwips, whooshes on every swing and whip pan, the washing's fwump, a flock of pigeons, the zip
// line's zing, a bike bell, a splash, a boing, the rip, the clank, the crowd (gasps, ducks, cheers) and the big bell.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, step, bird, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 160, b = 60 / BPM;
  // everything locks to one grid from the first frame
  const grid = (t) => Math.ceil((t - 0.02) / (b / 2)) * (b / 2);

  // ---------------------------------------------------------------- the band (D minor: Dm Bb C Am / Dm Bb F C)
  const ROOT = [38, 46, 48, 45, 38, 46, 41, 48], MIN = [1, 0, 0, 1, 1, 0, 0, 0];
  const chordAt = (t) => Math.floor(t / (b * 4)) % 8;
  const bass = (t0, t1, g = 1) => { for (let t = grid(t0), i = Math.round(grid(t0) / (b / 2)); t < t1 - 0.03; t += b / 2, i++) { const c = chordAt(t), r = ROOT[c], pat = [0, 0, 12, 0, 7, 0, 12, 7][i % 8];
      tone(ctx, music, { t, dur: b * 0.45, freq: mtof(r + pat), type: "sawtooth", gain: 0.05 * g, attack: 0.004, release: 0.06, cutoff: 900, cutoffTo: 300 }); } };
  const drums = (t0, t1, g = 1, fill = true) => { for (let t = grid(t0), i = Math.round(grid(t0) / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k % 2 === 0) kick(ctx, music, t, 0.32 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.13 * g); hat(ctx, music, t, (k % 2 ? 0.022 : 0.012) * g);
      if (fill && i % 32 >= 28) snare(ctx, music, t + b / 4, 0.06 * g); } };
  const strings = (t0, t1, g = 1) => { for (let t = grid(t0), i = Math.round(grid(t0) / (b / 4)); t < t1 - 0.02; t += b / 4, i++) { const c = chordAt(t), r = ROOT[c] + 24, q = MIN[c] ? [0, 3, 7, 12] : [0, 4, 7, 12];
      tone(ctx, music, { t, dur: b * 0.22, freq: mtof(r + q[i % 4]), type: "sawtooth", gain: 0.012 * g, attack: 0.004, release: 0.05, cutoff: 2600 }); } };
  const stab = (t, g = 1, up = 0) => { const c = chordAt(t), r = ROOT[c] + 24 + up, q = MIN[c] ? [0, 3, 7] : [0, 4, 7];
    q.forEach((m) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(r + m), type: "sawtooth", gain: 0.03 * g, attack: 0.004, release: 0.16, cutoff: 2400, cutoffTo: 900 }); tone(ctx, music, { t, dur: 0.22, freq: mtof(r + m - 12), type: "square", gain: 0.012 * g, attack: 0.004, release: 0.16, cutoff: 1400 }); }); };
  // the theme: a heroic horn line, two bars, loops
  const THEME = [[62, 1], [62, 0.5], [65, 0.5], [69, 1], [67, 0.5], [65, 0.5], [64, 1], [65, 0.5], [67, 0.5], [69, 2], [70, 1], [69, 0.5], [67, 0.5], [65, 1], [64, 1], [62, 2]];
  const horn = (t0, t1, g = 1) => { let t = grid(t0), i = 0; while (t < t1 - 0.1) { const [m, d] = THEME[i % THEME.length], len = Math.min(d * b, t1 - t);
      tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, attack: 0.03, release: 0.08, cutoff: 1800 }); tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m - 12), type: "triangle", gain: 0.02 * g, attack: 0.03, release: 0.08 }); t += d * b; i++; } };
  const chase = (t0, t1, g = 1, o = {}) => { if (t1 - t0 < 0.05) return; drums(t0, t1, g); bass(t0, t1, g); strings(t0, t1, (o.str ?? 1) * g); if (o.horn !== false) horn(t0, t1, g); };
  const tick = (t0, t1, g = 1) => { for (let t = grid(t0); t < t1; t += b * 2) { click(ctx, music, t, 0.05 * g); tone(ctx, music, { t, dur: 0.05, freq: 2200, type: "square", gain: 0.008 * g, release: 0.04 }); } };

  // ---------------------------------------------------------------- sounds
  const thwip = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.14, gain: 0.09 * g, freq: 2400, freqTo: 5200, q: 2 }); tone(ctx, sfx, { t, dur: 0.12, freq: 900, glideTo: 2400, type: "triangle", gain: 0.03 * g, release: 0.05 }); };
  const twang = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.5, freq: 190, glideTo: 120, type: "sawtooth", gain: 0.05 * g, cutoff: 1400, q: 6, attack: 0.002, release: 0.4 }); tone(ctx, sfx, { t, dur: 0.35, freq: 380, glideTo: 240, type: "triangle", gain: 0.03 * g, release: 0.3 }); click(ctx, sfx, t, 0.12 * g); };
  const grab = (t, g = 1) => { thwip(t - 0.12, g); twang(t, g); kick(ctx, sfx, t, 0.18 * g); };
  const swoosh = (t, d = 0.5, g = 1, pan = 0) => whoosh(ctx, sfx, t, d, 0.16 * g, pan);
  const wind = (t0, t1, g = 0.03, f = 700) => { if (t1 > t0) hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "lowpass", freq: f, attack: 0.2, release: 0.3 }); };
  const slam = (t, g = 1) => { impact(ctx, big, t, 0.3 * g); kick(ctx, sfx, t, 0.45 * g); hiss(ctx, big, { t, dur: 0.5, gain: 0.12 * g, type: "lowpass", freq: 2400, freqTo: 300, attack: 0.003, release: 0.4 }); };
  const fwump = (t) => { hiss(ctx, sfx, { t, dur: 0.35, gain: 0.16, type: "lowpass", freq: 900, freqTo: 300, attack: 0.005, release: 0.3 }); kick(ctx, sfx, t, 0.2); for (let k = 0; k < 8; k++) hiss(ctx, sfx, { t: t + 0.04 + k * 0.05, dur: 0.07, gain: 0.04, freq: 1200 + rnd() * 1500, q: 1.5, pan: rnd() - 0.5 }); };
  const coo = (t, g = 1) => { const f = 330 + rnd() * 80; tone(ctx, sfx, { t, dur: 0.35, freq: f, glideTo: f * 0.8, type: "sine", gain: 0.03 * g, attack: 0.04, release: 0.2, vibrato: 0, pan: rnd() - 0.5 }); tone(ctx, sfx, { t: t + 0.18, dur: 0.3, freq: f * 0.9, glideTo: f * 0.75, type: "sine", gain: 0.025 * g, attack: 0.04, release: 0.2 }); };
  const flock = (t0, d = 1.2, g = 1) => { for (let k = 0; k < 70; k++) { const t = t0 + Math.pow(rnd(), 1.6) * d; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.04 * g, freq: 700 + rnd() * 900, q: 1.3, pan: rnd() * 1.6 - 0.8 }); } for (let k = 0; k < 6; k++) coo(t0 + rnd() * d * 0.6, 1.2 * g); };
  const zing = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1400, glideTo: 900, type: "sawtooth", gain: 0.025, cutoff: 4000, q: 4, attack: 0.03, release: 0.2 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3200, q: 3, attack: 0.05, release: 0.2 }); for (let x = t; x < t + d; x += 0.045) click(ctx, sfx, x, 0.03); };
  const bikeBell = (t) => { for (const d of [0, 0.16]) { tone(ctx, sfx, { t: t + d, dur: 0.35, freq: 2350, type: "sine", gain: 0.05, attack: 0.002, release: 0.3 }); tone(ctx, sfx, { t: t + d, dur: 0.3, freq: 3520, type: "sine", gain: 0.02, attack: 0.002, release: 0.25 }); } };
  const pedal = (t0, t1) => { for (let t = t0; t < t1; t += 0.12) click(ctx, sfx, t, 0.03); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.02, type: "lowpass", freq: 400, attack: 0.1, release: 0.2 }); };
  const splash = (t) => { hiss(ctx, big, { t, dur: 1.2, gain: 0.25, type: "lowpass", freq: 2200, freqTo: 400, attack: 0.004, release: 1.0 }); kick(ctx, sfx, t, 0.35); for (let k = 0; k < 20; k++) { const x = t + 0.1 + rnd() * 1.0, f = 800 + rnd() * 1800; tone(ctx, sfx, { t: x, dur: 0.05, freq: f, glideTo: f * 1.6, type: "sine", gain: 0.02, release: 0.04, pan: rnd() - 0.5 }); } };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.6, freq: 160, glideTo: 420, type: "triangle", gain: 0.08, attack: 0.01, release: 0.4, vibrato: 16, vibratoDepth: 40 });
  const rip = (t, d = 0.6) => { hiss(ctx, big, { t, dur: d, gain: 0.2, freq: 1800, freqTo: 4200, q: 1.2, attack: 0.005, release: 0.1 }); for (let x = t; x < t + d; x += 0.018 + rnd() * 0.02) click(ctx, sfx, x, 0.07); };
  const clank = (t) => { [523, 761, 1187, 1640, 2210].forEach((f, i) => tone(ctx, big, { t, dur: 1.4 - i * 0.2, freq: f, type: "sine", gain: 0.05 / (1 + i * 0.4), attack: 0.001, release: 1.2 - i * 0.2 })); slam(t, 1.1); };
  const bell = (t, g = 1) => { const f0 = 146.8; [[0.5, 0.5, 6], [1, 0.9, 4.5], [1.19, 0.6, 3.5], [1.5, 0.45, 3], [2, 0.5, 2.5], [2.52, 0.3, 2], [3.01, 0.22, 1.6], [4.07, 0.12, 1.2]].forEach(([r, a, d]) =>
      tone(ctx, big, { t, dur: d, freq: f0 * r, type: "sine", gain: 0.14 * a * g, attack: 0.002, release: d * 0.95 })); hiss(ctx, big, { t, dur: 0.12, gain: 0.1 * g, type: "lowpass", freq: 3000, attack: 0.001 }); impact(ctx, big, t, 0.35 * g); };
  const gasp = (t, g = 1) => { for (let k = 0; k < 10; k++) { const f = 300 + rnd() * 300; tone(ctx, sfx, { t: t + rnd() * 0.12, dur: 0.4, freq: f, glideTo: f * 1.3, type: "sawtooth", gain: 0.01 * g, cutoff: 1500, q: 2, attack: 0.05, release: 0.2, pan: rnd() - 0.5 }); } hiss(ctx, sfx, { t, dur: 0.5, gain: 0.04 * g, freq: 1100, q: 0.8, attack: 0.08, release: 0.3 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.06 * g, freq: 1300, q: 0.7, attack: 0.1, release: 0.6 }); for (let k = 0; k < 30; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const laughs = (t0, d, n = 10, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.011 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const pops = (t0, n = 6) => { for (let k = 0; k < n; k++) { const t = t0 + k * 0.12 + rnd() * 0.05; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.12, type: "highpass", freq: 2000 }); kick(ctx, sfx, t, 0.08); } };
  const grumble = (t, d = 0.8) => { for (let k = 0; k < 6; k++) tone(ctx, sfx, { t: t + k * d / 6, dur: d / 7, freq: 180 + rnd() * 60, glideTo: 150, type: "sawtooth", gain: 0.03, cutoff: 1100, q: 3, attack: 0.01, release: 0.05 }); };
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.25, freq: mtof(m), type: "triangle", gain: 0.06 * g, attack: 0.002, release: 0.22, cutoff: 2400 });

  // ===== 1. hook: slammed in mid-chase (no intro), a grab, a clunk, a whip out over the town
  { const s = S("hook"), c1 = wordT("h1", /^noon/i, 0.22) - 0.05, c2 = wordT("h1", /^one/i, 0.42) - 0.05, c3 = wordT("h1", /^and/i, 0.66) - 0.05;
    chase(0, s.t1, 1); stab(0.02, 1.3); slam(0.02, 0.7); swoosh(0.0, 0.7, 1.2); wind(0, s.t1, 0.03, 900);
    stab(c1, 1.2); slam(c1 + 0.18, 0.8); click(ctx, sfx, c1 + 0.18, 0.5); tone(ctx, sfx, { t: c1 + 0.18, dur: 0.4, freq: 220, glideTo: 160, type: "square", gain: 0.04, cutoff: 900, release: 0.3 });
    stab(c2, 1); swoosh(c2 - 0.1, 0.5, 1); twang(c2 + 0.2, 0.7);
    stab(c3, 1.2); swoosh(c3 - 0.15, 0.4, 1.3, -0.4); flock(c3 + 0.1, 1.0, 0.7); grab(c3 + 0.5, 0.6); }
  // ===== 2. the tower: the band drops to drums and tick; the bell's shimmer; the watch tap
  { const s = S("tower"), c1 = wordT("s1", /^bell/i, 0.45) - 0.1, c2 = wordT("s1", /^it$/i, 0.72) - 0.08;
    drums(s.t0, s.t1, 0.75, false); bass(s.t0, s.t1, 0.8); tick(s.t0, s.t1, 1.6); stab(s.t0, 0.9);
    swoosh(c1 - 0.2, 0.4, 1.1); bell(c1 + 0.05, 0.18); riser(ctx, music, c1, c2 - c1 + 0.2, 0.05); stab(c2, 1.1, 0); click(ctx, sfx, c2 + 0.3, 0.3); click(ctx, sfx, c2 + 0.6, 0.3); }
  // ===== 3. the rival: his bike, the bell, a smug brass swagger; whoosh up into the sky
  { const s = S("rival"), c1 = wordT("s2", /^already/i, 0.55) - 0.1;
    chase(s.t0, s.t1, 0.9, { horn: false }); pedal(s.t0, c1 + 0.4); bikeBell(s.t0 + 0.15); laughs(s.t0 + 0.6, 0.5, 2, 1.2);
    [[50, 0], [53, 0.5], [57, 1], [56, 1.5]].forEach(([m, d]) => tone(ctx, music, { t: grid(s.t0) + d * b, dur: b * 0.45, freq: mtof(m), type: "sawtooth", gain: 0.03, cutoff: 1300, release: 0.08 }));
    swoosh(c1 - 0.2, 0.6, 1.2); stab(c1, 1); }
  // ===== 4. the roofs: tether, swing, let go (a breath), next one: grabs land on the beat
  { const s = S("roofs"), w1 = wordT("s3", /^tether/i, 0.3) - 0.08, w2 = wordT("s3", /^swing/i, 0.55) - 0.05, w3 = wordT("s3", /^let/i, 0.7) - 0.05, w4 = wordT("s3", /^next/i, 0.85) - 0.05;
    chase(s.t0, w3, 1); wind(s.t0, s.t1, 0.03, 1000);
    for (let t = s.t0 + 0.1; t < w1; t += 0.3) step(ctx, sfx, t, 0.05, true);
    grab(w1 + 0.2, 1.2); stab(w1 + 0.2, 1.3); swoosh(w2 - 0.1, 0.8, 1.3);
    // let go: the music hangs on one held chord, a breath
    pad(ctx, music, w3, w4 - w3 + 0.1, [62, 65, 69, 74], { gain: 0.04, cutoff: 2400, attack: 0.05, release: 0.2 }); swoosh(w3, 0.6, 0.7); tone(ctx, music, { t: w3, dur: w4 - w3, freq: mtof(86), type: "sine", gain: 0.015, attack: 0.05, release: 0.2 });
    chase(w4, s.t1, 1.05); swoosh(w4 - 0.05, 0.25, 1.4, 0.4); grab(w4 + 0.12, 1); stab(w4, 1.3); }
  // ===== 5. the laundry: fwump, flapping cloth, granny's grumble
  { const s = S("laundry"), c1 = wordT("s4", /^sorry/i, 0.55) - 0.08, c2 = c1 + (s.t1 - c1) * 0.5;
    chase(s.t0, s.t1, 1); swoosh(s.t0, 0.5, 1.2); fwump(s.t0 + 0.25); fwump(s.t0 + 0.45); stab(s.t0 + 0.25, 1.1);
    for (let k = 0; k < 10; k++) hiss(ctx, sfx, { t: c1 + rnd() * (c2 - c1), dur: 0.08, gain: 0.04, freq: 900 + rnd() * 800, q: 1.2, pan: rnd() - 0.5 });
    grumble(c2 + 0.05, 0.7); stab(c2, 0.9); }
  // ===== 6. the pigeons: three coos in a held hush... then the flock explodes
  { const s = S("pigeons"), c1 = s.t0 + Math.min(0.55, s.dur * 0.35);
    drums(s.t0, c1, 0.5, false); coo(s.t0 + 0.05, 1.3); coo(s.t0 + 0.3, 1.1); swoosh(c1 - 0.35, 0.4, 1.2);
    slam(c1 + 0.08, 0.9); stab(c1 + 0.08, 1.4); flock(c1 + 0.08, 1.4, 1.5); chase(c1 + 0.08, s.t1, 1.1, { horn: false }); }
  // ===== 7. the zip line: zing, river, bloomers, bike bell, splash
  { const s = S("zip"), c1 = wordT("s6", /^over/i, 0.3) - 0.05, c2 = wordT("s6", /^right/i, 0.65) - 0.1;
    chase(s.t0, s.t1, 1.05); thwip(s.t0 + 0.2); twang(s.t0 + 0.32, 1.1); stab(s.t0 + 0.32, 1.2); zing(s.t0 + 0.32, c2 - s.t0 + 0.4); wind(s.t0, s.t1, 0.04, 1300);
    hiss(ctx, sfx, { t: c1, dur: c2 - c1, gain: 0.03, type: "lowpass", freq: 600, attack: 0.2, release: 0.2 });
    bikeBell(c2 + 0.1); tone(ctx, sfx, { t: c2 + 0.4, dur: 0.3, freq: 200, glideTo: 520, type: "sawtooth", gain: 0.03, cutoff: 1400, release: 0.1 }); swoosh(c2 + 0.5, 0.5, 1);
    splash(c2 + 1.05); stab(c2 + 1.05, 1.2); }
  // ===== 8. the awning: boing... RIIIP (the music cuts dead on the tear)
  { const s = S("awning"), ripT = s.t0 + Math.max(0.6, wordT("s7", /^gave/i, 0.6) - s.t0 - 0.1);
    chase(s.t0, ripT, 1); swoosh(s.t0, 0.4); boing(s.t0 + 0.4); stab(s.t0 + 0.4, 1);
    rip(ripT + 0.02, 0.5); slam(ripT + 0.05, 0.8); gasp(ripT + 0.15, 1.2); }
  // ===== 9. the fall: no music. Wind, a slow heartbeat, a long falling tone
  { const s = S("fall"); wind(s.t0, s.t1, 0.06, 500); heartbeat(ctx, sfx, s.t0 + 0.2, 0.5); heartbeat(ctx, sfx, s.t0 + 1.2, 0.5); heartbeat(ctx, sfx, s.t0 + 2.2, 0.5);
    tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(74), glideTo: mtof(62), type: "sine", gain: 0.02, attack: 0.3, release: 0.4, vibrato: 4, vibratoDepth: 6 });
    pad(ctx, music, s.t0, s.dur, [50, 57, 62], { gain: 0.03, cutoff: 700, attack: 0.6, release: 0.5 }); }
  // ===== 10. the catch: a breath in... THWIP... CLANK, and the band slams back
  { const s = S("catch"), c1 = s.t0 + Math.min(0.55, s.dur * 0.35); wind(s.t0, s.t1, 0.04, 600);
    tone(ctx, sfx, { t: s.t0 + 0.05, dur: 0.15, freq: 3000, type: "sine", gain: 0.03, release: 0.12 }); riser(ctx, music, s.t0, c1 - s.t0 + 0.2, 0.08);
    thwip(c1, 1.3); swoosh(c1, 0.25, 1.2); clank(c1 + 0.22); stab(c1 + 0.22, 1.5); chase(c1 + 0.22, s.t1, 1.1); }
  // ===== 11. the giant swing: full band, crowd gasps and ducks, a swell to the release, slow motion, the dunk
  { const s = S("sling"), rel = wordT("s10", /^straight/i, 0.6) - 0.15, w1 = s.t0 + (rel - s.t0) * 0.45;
    chase(s.t0, rel, 1.15); swoosh(s.t0 + 0.1, 1.0, 1.6); gasp(s.t0 + (w1 - s.t0) * 0.5, 1.5); swoosh(w1 - 0.1, 0.3, 1.4); stab(w1, 1.2);
    riser(ctx, music, w1, rel - w1 + 0.1, 0.12);
    // the release: everything hangs (slow motion), one long chord, then a quick drum run into the dunk
    pad(ctx, music, rel, 0.75, [62, 65, 69, 74, 77], { gain: 0.05, cutoff: 3000, attack: 0.02, release: 0.3 }); tone(ctx, sfx, { t: rel, dur: 0.75, freq: 260, glideTo: 200, type: "sine", gain: 0.03, release: 0.2 });
    for (let k = 0; k < 6; k++) snare(ctx, music, rel + 0.7 + k * b / 4, 0.06 + k * 0.02); swoosh(rel + 0.65, 0.4, 1.4); }
  // ===== 12. BONG: the parcel slides in, silence for a hair, then the bell alone; cheers
  { const s = S("bell"), bong = wordT("s11", /^bong/i, 0.4) - 0.04;
    hiss(ctx, sfx, { t: s.t0 + 0.05, dur: 0.3, gain: 0.05, freq: 1600, freqTo: 600, q: 1 }); click(ctx, sfx, bong - 0.1, 0.2);
    bell(bong, 1.3); bell(bong + 1.9, 0.6); cheer(bong + 0.75, s.t1 - bong + 1.4, 1.4); pops(bong + 0.8, 6);
    chime(ctx, music, bong + 0.75, 0.06); }
  // ===== 13. the cake: plucky comic beats; a deadpan "well"; laughter
  { const s = S("cake"), c1 = wordT("s12", /^birthday/i, 0.35) - 0.12, c2 = wordT("s12", /^well/i, 0.6) - 0.1, c3 = wordT("s12", /^was$/i, 0.8) - 0.05;
    [62, 66, 69, 74].forEach((m, i) => pluck(s.t0 + 0.1 + i * 0.12, m, 0.9)); chime(ctx, music, c1, 0.06);
    [74, 73, 72, 71].forEach((m, i) => pluck(c1 + 0.4 + i * 0.16, m, 0.7));
    tone(ctx, music, { t: c2 + 0.1, dur: 0.5, freq: mtof(55), glideTo: mtof(50), type: "triangle", gain: 0.05, release: 0.3 });
    laughs(c3 + 0.1, s.t1 - c3 + 0.3, 16, 1.4); cheer(c3 + 0.2, s.t1 - c3, 0.6);
    chase(c3, s.t1 + 0.1, 0.8, { str: 0.6 }); }
  // ===== end card: the theme to the end
  { const s = S("cta"); chase(s.t0, dur - 0.25, 0.9); stab(s.t0, 1.3); slam(s.t0, 0.4); music.gain.setTargetAtTime(0, dur - 0.4, 0.1); }
}
