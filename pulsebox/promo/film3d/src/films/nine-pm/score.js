// LIGHTS OUT AT NINE sound: a storybook. By day a bouncy pizzicato-and-glockenspiel tune; the questions each get a
// little sound (the shop bell and the sign flapping round, the blinds zipping down, a low "bwomp" for "bedtime");
// the sneak-out is tiptoe pizzicato over a ticking clock; nine o'clock is a big town bell and every light in town
// clunking off one after another, then crickets and an owl. The town hall door creaks onto keyboard clatter and a
// synthwave race tune; a drum roll and a brass hit for the champion's chair; a record scratch into dead silence when
// every head turns; the race builds to a crowd that erupts with an air horn and a fanfare. The twist gets a music-box
// lullaby and a tiny "ding".
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, heartbeat, step } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const at = (id, lineId, k = 0) => { const s = S[id]; if (!s) return null; const L = s.L(lineId); return s.t0 + L + (s.E(lineId) - L) * k; };

  // ------------------------------------------------------------------ instruments
  const pluck = (bus, t, m, g = 0.05, pan = 0) => { tone(ctx, bus, { t, dur: 0.18, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: 0.16, cutoff: 2400, pan }); tone(ctx, bus, { t, dur: 0.12, freq: mtof(m + 12), gain: g * 0.25, attack: 0.002, release: 0.1, pan }); };
  const glock = (bus, t, m, g = 0.035) => { tone(ctx, bus, { t, dur: 1.2, freq: mtof(m), gain: g, attack: 0.002, release: 1.1 }); tone(ctx, bus, { t, dur: 0.4, freq: mtof(m) * 2.76, gain: g * 0.3, attack: 0.002, release: 0.35 }); };
  const bell = (t, g = 0.3) => { const f = mtof(40); [[0.5, 1, 6], [1, 0.8, 5], [1.19, 0.5, 4], [1.5, 0.35, 3.5], [2, 0.4, 3], [2.52, 0.2, 2.2], [3.01, 0.15, 1.8], [4.07, 0.08, 1.2]].forEach(([r, a, d]) => tone(ctx, big, { t, dur: d, freq: f * r, gain: g * a * 0.5, attack: 0.003, release: d * 0.95, detune: rnd() * 6 })); hiss(ctx, big, { t, dur: 0.05, gain: g * 0.2, type: "bandpass", freq: 2200, q: 2 }); };
  const clunk = (t, g = 0.3, pan = 0) => { hiss(ctx, sfx, { t, dur: 0.03, gain: g * 0.6, type: "bandpass", freq: 1600, q: 1.5, pan }); tone(ctx, sfx, { t, dur: 0.09, freq: 140, glideTo: 70, gain: g * 0.5, attack: 0.001, release: 0.08, pan }); tone(ctx, sfx, { t: t + 0.005, dur: 0.25, freq: 60, glideTo: 40, gain: g * 0.25, release: 0.2, pan }); };
  const tick = (t, g = 0.05, hi = true) => { hiss(ctx, sfx, { t, dur: 0.012, gain: g, type: "bandpass", freq: hi ? 4200 : 2600, q: 4 }); tone(ctx, sfx, { t, dur: 0.02, freq: hi ? 2100 : 1500, gain: g * 0.4, release: 0.015 }); };
  const creak = (t, d = 0.9, g = 0.06, f0 = 140) => { for (let x = 0; x < d; x += 0.045 + rnd() * 0.03) tone(ctx, sfx, { t: t + x, dur: 0.05, freq: f0 + Math.sin(x * 9) * 30 + rnd() * 15, type: "sawtooth", gain: g * (0.5 + 0.5 * Math.sin((x / d) * Math.PI)), attack: 0.005, release: 0.03, cutoff: 1800, q: 6 }); };
  const crickets = (t0, t1, g = 0.008) => { for (let t = t0 + rnd() * 0.3; t < t1; t += 0.5 + rnd() * 0.6) { const f = 4300 + rnd() * 400, p = rnd() * 1.2 - 0.6; for (let k = 0; k < 3; k++) tone(ctx, sfx, { t: t + k * 0.055, dur: 0.035, freq: f, gain: g, attack: 0.004, release: 0.02, pan: p }); } };
  const owl = (t, g = 0.04) => { tone(ctx, sfx, { t, dur: 0.3, freq: 410, glideTo: 380, gain: g, attack: 0.06, release: 0.18, pan: -0.5 }); tone(ctx, sfx, { t: t + 0.42, dur: 0.55, freq: 400, glideTo: 360, gain: g, attack: 0.08, release: 0.3, pan: -0.5 }); };
  const keys = (t0, t1, g = 0.03, muffle = 0) => { for (let t = t0; t < t1; t += 0.025 + rnd() * 0.06) hiss(ctx, sfx, { t, dur: 0.014, gain: g * (0.5 + rnd() * 0.6), type: muffle ? "lowpass" : "bandpass", freq: muffle ? 700 : 2500 + rnd() * 2500, q: 2, pan: rnd() * 1.4 - 0.7 }); };
  const flap = (t, g = 0.12) => { for (let k = 0; k < 3; k++) hiss(ctx, sfx, { t: t + k * 0.06, dur: 0.05, gain: g * (1 - k * 0.25), type: "bandpass", freq: 900 + k * 300, q: 1 }); tone(ctx, sfx, { t: t + 0.18, dur: 0.06, freq: 220, glideTo: 120, gain: g * 0.6, release: 0.05 }); };
  const shopBell = (t, g = 0.06) => { [88, 93, 88, 93].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.9, freq: mtof(m), gain: g * (1 - i * 0.15), attack: 0.002, release: 0.85 })); };
  const zip = (t, d = 0.5, g = 0.1) => { for (let x = 0; x < d; x += 0.018) hiss(ctx, sfx, { t: t + x, dur: 0.012, gain: g * (0.6 + rnd() * 0.4), type: "bandpass", freq: 2400 - x * 1800, q: 3 }); tone(ctx, sfx, { t: t + d, dur: 0.08, freq: 180, glideTo: 90, gain: g * 0.6, release: 0.07 }); };
  const bwomp = (t, g = 0.14) => { for (const m of [40, 47, 52]) tone(ctx, big, { t, dur: 0.9, freq: mtof(m), glideTo: mtof(m) * 0.94, type: "sawtooth", gain: g / 3, attack: 0.01, release: 0.7, cutoff: 700 }); };
  const slide = (t, up, d = 0.45, g = 0.05) => tone(ctx, sfx, { t, dur: d, freq: up ? 500 : 1400, glideTo: up ? 1500 : 380, gain: g, attack: 0.02, release: 0.1 });
  const scratch = (t, g = 0.2) => { hiss(ctx, big, { t, dur: 0.12, gain: g, freq: 1200, freqTo: 3200, q: 2 }); hiss(ctx, big, { t: t + 0.12, dur: 0.16, gain: g * 0.8, freq: 3000, freqTo: 600, q: 2 }); };
  const brass = (t, notes, d = 0.8, g = 0.12) => notes.forEach((m, i) => { tone(ctx, big, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g / notes.length, attack: 0.03, release: d * 0.5, cutoff: 900, cutoffTo: 2600, detune: (i - 1) * 6 }); });
  const cheer = (t, d = 2.6, g = 0.12) => { for (let x = 0; x < d; x += 0.03) { const env = Math.min(1, x / 0.25) * Math.min(1, (d - x) / 1.2); hiss(ctx, big, { t: t + x, dur: 0.07, gain: g * env * (0.6 + rnd() * 0.5), type: "bandpass", freq: 700 + rnd() * 1800, q: 1.3, pan: rnd() * 1.6 - 0.8 }); }
    for (let k = 0; k < 9; k++) { const s = t + rnd() * d * 0.7, f = 500 + rnd() * 500; tone(ctx, big, { t: s, dur: 0.5, freq: f, glideTo: f * 1.5, type: "triangle", gain: g * 0.12, attack: 0.05, release: 0.25, pan: rnd() * 1.6 - 0.8 }); clap(ctx, big, s + 0.4, g * 0.3); } };
  const airhorn = (t, g = 0.08) => { for (const [d, len] of [[0, 0.22], [0.28, 0.22], [0.56, 0.6]]) [0, 4, 7].forEach((m) => tone(ctx, big, { t: t + d, dur: len, freq: mtof(65 + m), type: "sawtooth", gain: g / 3, attack: 0.01, release: 0.06, cutoff: 3000 })); };
  const roll = (t, d, g = 0.12) => { for (let x = 0; x < d; x += 0.045) hiss(ctx, big, { t: t + x, dur: 0.05, gain: g * (0.3 + 0.7 * (x / d)), freq: 1900, q: 0.8 }); };

  // ------------------------------------------------------------------ 1. the hook: tick... DONG, and the town goes dark
  if (S.nine) { const s = S.nine, t9 = s.t0 + Math.min(s.dur * 0.32, 1.25);
    for (let t = s.t0 + 0.1; t < t9 - 0.1; t += 0.5) tick(t, 0.06, Math.round((t - s.t0) / 0.5) % 2 === 0);
    pad(ctx, music, s.t0, t9 - s.t0 + 0.3, [57, 60, 64], { gain: 0.03, cutoff: 900, attack: 0.3, release: 0.4, type: "triangle" });
    bell(t9, 0.35); bell(t9 + 2.4, 0.22);
    const xs = [-24, -15.5, -7, 1.5, 10, 18.5, -24, -14, -3.5, 5, 13, 21];
    xs.forEach((x, i) => clunk(t9 + 0.15 + clamp((24 - x) / 50) * 1.3 + i * 0.012, 0.22 - i * 0.008, clamp(-x / 30, -0.7, 0.7)));
    tone(ctx, sfx, { t: t9 + 0.2, dur: 1.5, freq: 120, glideTo: 30, type: "sawtooth", gain: 0.03, attack: 0.05, release: 0.5, cutoff: 500 });
    crickets(t9 + 1.6, s.t1, 0.007); }

  // ------------------------------------------------------------------ 2-5. daytime: the storybook tune
  if (S.arrive && S.window) { const t0 = S.arrive.t0, t1 = S.window.t0, bpm = 104, b = 60 / bpm;
    impact(ctx, big, t0, 0.08); glock(music, t0, 84, 0.05); glock(music, t0 + 0.12, 88, 0.04); glock(music, t0 + 0.24, 91, 0.04);
    const prog = [[48, 55, 64], [53, 57, 65], [55, 59, 67], [48, 55, 64], [45, 52, 60], [53, 57, 65], [55, 62, 67], [48, 55, 64]];
    const mel = [76, 79, 81, 79, 77, 76, 74, 72, 74, 76, 77, 79, 76, 74, 72, null];
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) {
      const k = Math.floor(i / 4) % prog.length, ch = prog[k], lastBars = t > t1 - 4 * b;
      const g = lastBars ? clamp((t1 - t) / (4 * b)) : 1;
      pluck(music, t, ch[0] - 12, 0.07 * g, -0.2); if (i % 2) { pluck(music, t, ch[1], 0.035 * g, 0.2); pluck(music, t, ch[2], 0.03 * g, 0.25); }
      if (i % 2 === 0) pluck(music, t + b / 2, ch[0], 0.03 * g, -0.1);
      const m = mel[i % mel.length]; if (m && i % 2 === 0) glock(music, t, m + 12, 0.022 * g);
      if (i % 4 === 3) hat(ctx, music, t + b / 2, 0.015 * g);
    } }
  { const s = S.arrive; if (s) for (let k = 0; k < 4; k++) step(ctx, sfx, s.t0 + 0.2 + k * 0.42, 0.05, true); }
  { const s = S.baker; if (s) { shopBell(s.t0 + 0.2, 0.05); const flipT = s.t0 + s.L("s2") + (s.E("s2") - s.L("s2")) * 0.48; flap(flipT, 0.13); slide(flipT + 0.05, false, 0.35, 0.03); } }
  { const s = S.sheriff; if (s) { const pullT = s.t0 + (s.E("s3")) * 0.55 + 0.2; zip(pullT, 0.5, 0.11); click(ctx, sfx, pullT + 0.52, 0.15); } }
  { const s = S.grandma; if (s) { const bedT = at("grandma", "s4", 0.45); bwomp(bedT, 0.13); glock(sfx, bedT + 0.15 + (s.E("s4") - s.L("s4")) * 0.3, 79, 0.03); for (let k = 0; k < 6; k++) tick(s.t0 + s.dur * 0.55 + k * 0.5, 0.04, k % 2 === 0); } }

  // ------------------------------------------------------------------ 6. 8:59: tiptoe pizzicato over a ticking clock
  if (S.window) { const s = S.window, b = 0.36; creak(s.t0 + 0.1, 0.7, 0.05, 160);
    const walk = [45, 48, 52, 48, 45, 48, 53, 52];
    for (let i = 0, t = s.t0 + 0.05; t < s.t1; i++, t += b) { pluck(music, t, walk[i % walk.length], 0.07, -0.3); tick(t + b / 2, 0.045, i % 2 === 0); }
    slide(s.t0 + s.dur * 0.7, false, s.dur * 0.3, 0.035);
    tone(ctx, sfx, { t: s.t0 + s.dur * 0.72, dur: s.dur * 0.25, freq: 900, glideTo: 700, type: "sawtooth", gain: 0.012, cutoff: 2000, q: 6, attack: 0.05, release: 0.1 }); }

  // ------------------------------------------------------------------ 7-8. nine o'clock, then: except one
  if (S.dark) { const s = S.dark, t9 = s.t0 + s.L("s6") + 0.2;
    tick(s.t0 + 0.05, 0.05); tick(s.t0 + 0.55, 0.05, false); bell(t9 - 0.05, 0.38); bell(t9 + 2.0, 0.2);
    const xs = [-24, -15.5, -7, 1.5, 10, 18.5, -24, -14, -3.5, 5, 13, 21];
    xs.forEach((x, i) => clunk(t9 + 0.3 + clamp((x + 30) / 55) * 1.1 + i * 0.01, 0.25 - i * 0.008, clamp(x / 30, -0.7, 0.7)));
    tone(ctx, sfx, { t: t9 + 0.4, dur: 1.4, freq: 110, glideTo: 30, type: "sawtooth", gain: 0.03, attack: 0.05, release: 0.5, cutoff: 500 });
    crickets(t9 + 1.4, (S.door || s).t1, 0.008); owl(t9 + 1.8, 0.035); }
  if (S.glow) { const s = S.glow; for (const [m, d] of [[60, 0], [64, 0.05], [67, 0.1], [72, 0.15]]) tone(ctx, music, { t: s.t0 + d, dur: s.dur + 0.8, freq: mtof(m), gain: 0.022, attack: 0.5, release: 0.6, type: "triangle" }); glock(music, s.t0 + 0.3, 91, 0.03); }

  // ------------------------------------------------------------------ 9-14. the door, the hall, the champion
  if (S.door) { const s = S.door; for (let k = 0; k < 4; k++) step(ctx, sfx, s.t0 + 0.2 + k * 0.38, 0.03); creak(s.t0 + s.dur * 0.6, 1.1, 0.07, 120);
    keys(s.t0 + s.dur * 0.5, s.t1, 0.03, 1); for (let t = s.t0 + s.dur * 0.5; t < s.t1; t += 0.47) kick(ctx, sfx, t, 0.08); }
  // the race tune: from the reveal until the finish line, muffled in the stare, silent in the sit
  const raceOn = S.reveal ? S.reveal.t0 : 0, tF = S.finish ? S.finish.t0 + S.finish.dur * 0.32 : dur;
  const synth = (t0, t1, g0 = 1, build = 0) => { const b = 60 / 128, bass = [33, 33, 45, 33, 36, 36, 48, 36, 31, 31, 43, 31, 38, 38, 50, 38], lead = [69, 72, 76, 72, 67, 71, 74, 71];
    for (let i = 0, t = t0; t < t1 - 0.02; i++, t += b / 2) { const k = clamp((t - t0) / Math.max(0.1, t1 - t0)), g = g0 * (1 + build * k);
      if (i % 2 === 0) kick(ctx, music, t, 0.22 * g); else hat(ctx, music, t, 0.03 * g);
      if (i % 4 === 2) clap(ctx, music, t, 0.06 * g);
      const bm = bass[Math.floor(i / 2) % bass.length]; tone(ctx, music, { t, dur: b / 2, freq: mtof(bm), type: "sawtooth", gain: 0.05 * g, cutoff: 700 + 1400 * k * build, attack: 0.004, release: 0.08 });
      if (i % 2 === 0) tone(ctx, music, { t, dur: b / 2.2, freq: mtof(lead[(i / 2) % lead.length] + (build && k > 0.5 ? 12 : 0)), type: "square", gain: 0.014 * g, cutoff: 2600, attack: 0.004, release: 0.1, pan: (i % 4 ? 0.3 : -0.3) }); } };
  if (S.reveal) { whoosh(ctx, big, S.reveal.t0 - 0.2, 0.5, 0.18); impact(ctx, big, S.reveal.t0, 0.14); glock(music, S.reveal.t0, 84, 0.04); }
  if (S.reveal && S.champ) { synth(raceOn, S.champ.t0); keys(raceOn, S.spin ? S.spin.t1 : S.champ.t1, 0.03); }
  { const s = S.screens; if (s) { const hyT = at("screens", "s11", 0.55); glock(sfx, hyT, 88, 0.05); glock(sfx, hyT + 0.1, 91, 0.04); glock(sfx, hyT + 0.2, 96, 0.035); } }
  if (S.champ) { const s = S.champ; pad(ctx, music, s.t0, s.dur, [38, 45, 50], { gain: 0.05, cutoff: 500, attack: 0.4, release: 0.3 }); roll(s.t0 + s.dur * 0.35, s.dur * 0.65, 0.12); heartbeat(ctx, sfx, s.t0 + 0.3, 0.25); heartbeat(ctx, sfx, s.t0 + 1.3, 0.3); }
  if (S.spin) { const s = S.spin, k0 = s.t0 + s.dur * 0.05, k1 = s.t0 + s.dur * 0.55;
    for (let t = k0; t < k1; t += 0.07) tone(ctx, sfx, { t, dur: 0.06, freq: 700 + (t - k0) * 200, type: "sawtooth", gain: 0.012, cutoff: 3000, q: 5, release: 0.04 });
    impact(ctx, big, k1, 0.3); brass(k1, [50, 57, 62, 66], 1.4, 0.18); hiss(ctx, big, { t: k1, dur: 0.6, gain: 0.05, type: "highpass", freq: 5000 }); }

  // ------------------------------------------------------------------ 15-16. silence: every head turns
  if (S.stare) { const s = S.stare; scratch(s.t0, 0.2);
    crickets(s.t0 + 0.6, s.t1, 0.009); for (let k = 0; k < 12; k++) creak(s.t0 + 0.15 + k * 0.08 + rnd() * 0.1, 0.2, 0.02, 200 + rnd() * 120); }
  if (S.sit) { const s = S.sit; for (let k = 0; k < 7; k++) step(ctx, sfx, s.t0 + 0.2 + k * 0.32, 0.07, true); creak(s.t0 + s.dur * 0.8, 0.35, 0.06, 110);
    pad(ctx, music, s.t0, s.dur, [45, 52, 57], { gain: 0.03, cutoff: 600, attack: 1.2, release: 0.3 }); }

  // ------------------------------------------------------------------ 17-19. the race, the finish
  if (S.race) { const s = S.race; brass(s.t0 + 0.05, [45, 52, 57], 0.5, 0.12); synth(s.t0, tF - 0.05, 1.1, 1.2); keys(s.t0, tF, 0.04); riser(ctx, big, Math.max(s.t0, tF - 4), Math.min(4, tF - s.t0), 0.14);
    for (let t = S.lap ? S.lap.t0 : s.t0; t < tF - 0.2; t += 0.55) heartbeat(ctx, sfx, t, 0.22); }
  if (S.finish) { const s = S.finish; kick(ctx, big, tF, 0.6); impact(ctx, big, tF, 0.5); hiss(ctx, big, { t: tF, dur: 0.5, gain: 0.1, type: "highpass", freq: 4000 });
    cheer(tF + 0.15, s.t1 - tF + 0.6, 0.14); airhorn(tF + 0.25, 0.07);
    [[60, 64, 67], [62, 65, 69], [64, 67, 72]].forEach((ch, i) => brass(tF + 0.2 + i * 0.22, ch.map((m) => m + 12), i === 2 ? 1.4 : 0.2, 0.16));
    const g2 = s.t0 + 0.55 + s.dur * 0.32 + (s.dur - s.dur * 0.32 - 0.55) * 0.62; slide(g2, false, 0.6, 0.04); }

  // ------------------------------------------------------------------ 20-21. the twist, the rematch
  if (S.twist) { const s = S.twist; crickets(s.t0, s.t1, 0.006); keys(s.t0 + 0.4, s.t1, 0.022, 1);
    [84, 88, 91, 88, 86, 89, 93, 89, 84, 88, 91, 96].forEach((m, i) => glock(music, s.t0 + 0.2 + i * 0.32, m, 0.03));
    const end = s.t0 + s.E("s19") - 0.1; glock(sfx, end, 96, 0.05); slide(end, true, 0.3, 0.03); }
  if (S.pick) { const s = S.pick; brass(s.t0, [45, 52], 0.25, 0.1); brass(s.t0 + 0.3, [47, 54], 0.25, 0.1);
    for (let i = 0, t = s.t0 + 0.6; t < s.t1 - 0.2; i++, t += 0.3) pluck(music, t, [57, 60, 64, 60][i % 4], 0.05, i % 2 ? 0.3 : -0.3); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.026, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
}
