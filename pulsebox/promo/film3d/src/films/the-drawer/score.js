// OPERATION DRAWER sound. A spy-heist groove (staccato bass ostinato, rimshots and bongos, muted brass stabs, a
// surf-guitar-ish twang) that gets going when Ben puts the crew together; each name card is a whoosh and a brass hit.
// The drawer is a deep thunk and a creepy little music-box motif; "Click." is a real-sounding lock click in silence.
// The heist runs on a ticking clock and a pushing groove (Max's wail, Theo's heartbeat, Lily's shuffles, the lock's
// tumblers clicking into place); the drawer opens on a choir-ish shimmer. The door: a creak and a record scratch,
// then silence. "Took you long enough" gets a sly piano; the thirty years a warm pad; the old game is chiptune
// (square waves, the whole room playing). Detention: a sad trombone and a rimshot, then the groove plays them out.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, step, chime, ping, heartbeat } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const bass = (t, m, g = 0.1, d = 0.16) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.003, release: d * 0.7, cutoff: 700 });
  const brass = (t, ms, g = 0.03, d = 0.22) => ms.forEach((m) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.02, release: 0.1, cutoff: 1500, cutoffTo: 700 }); tone(ctx, music, { t, dur: d, freq: mtof(m) * 1.004, type: "sawtooth", gain: g * 0.6, attack: 0.02, release: 0.1, cutoff: 1200 }); });
  const twang = (t, m, g = 0.035, d = 0.5) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.003, release: d * 0.8, cutoff: 2400, cutoffTo: 900 }); tone(ctx, music, { t: t + 0.11, dur: d * 0.7, freq: mtof(m), type: "triangle", gain: g * 0.35, attack: 0.003, release: d * 0.6 }); };
  const rim = (t, g = 0.03) => { tone(ctx, music, { t, dur: 0.03, freq: 1700, gain: g, attack: 0.001, release: 0.025 }); hiss(ctx, music, { t, dur: 0.02, gain: g * 0.6, type: "bandpass", freq: 3200, q: 3 }); };
  const bongo = (t, hi, g = 0.04) => tone(ctx, music, { t, dur: 0.12, freq: hi ? 340 : 240, glideTo: hi ? 300 : 210, gain: g, attack: 0.002, release: 0.1 });
  const box = (t, m, g = 0.025) => { tone(ctx, music, { t, dur: 0.9, freq: mtof(m), gain: g, attack: 0.002, release: 0.85 }); tone(ctx, music, { t, dur: 0.3, freq: mtof(m) * 3.01, gain: g * 0.3, attack: 0.002, release: 0.28 }); };
  const sq = (t, m, d, g = 0.018) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "square", gain: g, attack: 0.002, release: 0.03, cutoff: 4000 });

  // the heist groove (E minor): t0..t1, intensity 0..1, bpm
  const OST = [40, 40, 52, 40, 50, 40, 47, 49];
  const groove = (t0, t1, { k = 1, bpm = 128, brassy = true } = {}) => {
    const e = 60 / bpm / 2;
    for (let i = 0, t = t0; t < t1 - 0.03; i++, t += e) {
      bass(t, OST[i % 8] + (Math.floor(i / 16) % 4 === 3 ? 3 : 0), 0.09 * (i % 2 ? 0.7 : 1));
      if (i % 4 === 2) rim(t, 0.03 * k); if (i % 2 === 1) hat(ctx, music, t, 0.012 * k); bongo(t, i % 3 === 0, 0.022 * k * (i % 2 ? 0.6 : 1));
      if (i % 8 === 0 && k > 0.5) kick(ctx, music, t, 0.08 * k);
      if (brassy && i % 32 === 14) brass(t, [64, 67, 71], 0.022 * k); if (brassy && i % 32 === 15) brass(t + e * 0.5, [63, 66, 70], 0.022 * k, 0.35);
      if (i % 32 === 24) twang(t, [64, 67, 71, 74][Math.floor(i / 32) % 4], 0.03 * k);
    }
  };
  const tick = (t0, t1, g = 0.025) => { for (let t = t0, i = 0; t < t1; t += 0.5, i++) { tone(ctx, sfx, { t, dur: 0.03, freq: i % 2 ? 2300 : 1900, gain: g, attack: 0.001, release: 0.025 }); } };
  const lockClick = (t, g = 0.22) => { click(ctx, sfx, t, g); tone(ctx, sfx, { t, dur: 0.05, freq: 900, gain: g * 0.3, attack: 0.001, release: 0.04 }); hiss(ctx, sfx, { t: t + 0.06, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.06, freq: 160, gain: g * 0.4, release: 0.05 }); };
  const tumbler = (t, g = 0.05) => { tone(ctx, sfx, { t, dur: 0.02, freq: 3200 + rnd() * 600, gain: g, attack: 0.001, release: 0.015 }); };
  const spin = (t0, t1, g = 0.02) => { for (let t = t0; t < t1; t += 0.05 + rnd() * 0.02) tumbler(t, g); };
  const thunk = (t, g = 0.25) => { tone(ctx, sfx, { t, dur: 0.25, freq: 110, glideTo: 60, gain: g, attack: 0.002, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.08, gain: g * 0.3, type: "lowpass", freq: 700 }); };
  const slide = (t, d = 0.6, g = 0.03) => hiss(ctx, sfx, { t, dur: d, gain: g, type: "bandpass", freq: 600, freqTo: 900, q: 1.2, attack: 0.05, release: 0.15 });
  const wail = (t, d, g = 0.03) => { for (let x = t; x < t + d; x += 0.9) tone(ctx, sfx, { t: x, dur: 0.8, freq: 600, glideTo: 820, type: "sawtooth", gain: g, attack: 0.05, release: 0.25, cutoff: 1800 }); };
  const creak = (t, d = 0.8, g = 0.03) => { for (let x = 0; x < d; x += 0.045) tone(ctx, sfx, { t: t + x, dur: 0.05, freq: 180 + Math.sin(x * 9) * 60 + rnd() * 30, type: "sawtooth", gain: g * (1 - x / d * 0.5), attack: 0.005, release: 0.03, cutoff: 1400 }); };
  const scratch = (t, g = 0.06) => { tone(ctx, sfx, { t, dur: 0.18, freq: 700, glideTo: 180, type: "sawtooth", gain: g, attack: 0.002, release: 0.1, cutoff: 3000 }); hiss(ctx, sfx, { t, dur: 0.2, gain: g * 0.6, type: "bandpass", freq: 2500, freqTo: 900, q: 2 }); };
  const trombone = (t, g = 0.05) => [[58, 0.3], [57, 0.3], [56, 0.3], [55, 0.9]].reduce((x, [m, d]) => { tone(ctx, music, { t: x, dur: d, freq: mtof(m), glideTo: d > 0.5 ? mtof(m - 0.7) : 0, type: "sawtooth", gain: g, attack: 0.03, release: 0.1, cutoff: 1100 }); return x + d + 0.03; }, t);
  const chip = (t0, t1, g = 1) => { const b = 0.13, mel = [76, 79, 83, 79, 81, 79, 76, 74, 76, 79, 83, 86, 84, 83, 81, 79]; for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { sq(t, mel[i % 16], b * 0.8, 0.016 * g); if (i % 2 === 0) sq(t, [52, 52, 55, 50][Math.floor(i / 8) % 4] , b * 1.6, 0.014 * g); if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.04, gain: 0.012 * g, type: "highpass", freq: 6000 }); if (i % 16 === 7) tone(ctx, sfx, { t, dur: 0.12, freq: 900, glideTo: 1800, type: "square", gain: 0.012 * g, release: 0.08 }); } };

  // ------------------------------------------------------------------ the drawer (cold open)
  if (S.hook) { const s = S.hook, tn = wordT(s, "h1", /^never/i, 0.7) - 0.15; pad(ctx, music, s.t0, s.dur + 0.3, [40, 47, 52], { gain: 0.016, cutoff: 500, attack: 0.6, release: 0.5 });
    [76, 79, 75, 72, 71].forEach((m, i) => box(s.t0 + 0.2 + i * 0.42, m)); tone(ctx, sfx, { t: s.t0 + 1.1, dur: 0.06, freq: 2200, gain: 0.03, release: 0.05 }); thunk(tn + 0.02, 0.3); impact(ctx, big, tn + 0.02, 0.12); spin(tn + 0.15, end(s) - 0.1); }
  if (S.hook2) { const s = S.hook2; groove(s.t0, end(s) + 0.05, { k: 0.8 }); whoosh(ctx, sfx, s.t0 + 0.25, 0.4, 0.06); brass(s.t0 + 0.45, [52, 59, 64], 0.04, 0.6); impact(ctx, big, s.t0 + 0.45, 0.12); }
  if (S.phone) { const s = S.phone, td = wordT(s, "s1", /^drawer/i, 0.7) - 0.35; hiss(ctx, sfx, { t: s.t0, dur: td - s.t0, gain: 0.006, type: "bandpass", freq: 1500 });
    for (let t = s.t0 + 0.2; t < td - 1.1; t += 0.13) tone(ctx, sfx, { t, dur: 0.02, freq: 2600 + rnd() * 400, gain: 0.012, release: 0.015 });
    tone(ctx, sfx, { t: td - 0.75, dur: 0.18, freq: 500, glideTo: 900, gain: 0.02, release: 0.1 }); [64, 63].forEach((m, i) => box(td + i * 0.3, m, 0.02)); thunk(td + 0.3, 0.15); }
  if (S.lock) { const s = S.lock; thunk(s.t0 + 0.05, 0.2); lockClick(s.t0 + 0.14, 0.3); spin(s.t0 + 0.2, end(s), 0.025); }

  // ------------------------------------------------------------------ the crew
  { const sp = span("crew", "theo"); if (sp) groove(sp[0] + 0.1, sp[1] + 0.05, { k: 0.9, bpm: 124 }); }
  for (const id of ["ivy", "max", "lily", "theo"]) if (S[id]) { const s = S[id], t = s.t0 + 0.2; whoosh(ctx, sfx, t - 0.1, 0.3, 0.05); brass(t + 0.12, [64, 68, 71], 0.03, 0.3); impact(ctx, big, t + 0.12, 0.06); }
  if (S.ivy) { tone(ctx, sfx, { t: S.ivy.t0 + 0.65, dur: 0.15, freq: 3000, glideTo: 3600, gain: 0.02, release: 0.1 }); }
  if (S.max) { const s = S.max, tc = wordT(s, "s5", /^cry/i, 0.75) - 0.1; wail(tc, 1.0, 0.03); tone(ctx, sfx, { t: tc + 1.15, dur: 0.12, freq: 900, glideTo: 1400, gain: 0.02, release: 0.08 }); }
  if (S.lily) { const s = S.lily; tone(ctx, sfx, { t: s.t0 + 0.45, dur: 0.25, freq: 300, glideTo: 900, gain: 0.04, release: 0.15 }); }
  if (S.theo) { const s = S.theo, tn = wordT(s, "s7", /^mostly/i, 0.55); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: tn + 0.2 + i * 0.45, dur: 0.06, freq: 2600, gain: 0.006, release: 0.05 }); brass(tn + 0.75, [55], 0.02, 0.5); }
  if (S.crew) { const s = S.crew; for (let i = 0; i < 6; i++) hiss(ctx, sfx, { t: s.t0 + 0.2 + i * 0.12, dur: 0.1, gain: 0.012, type: "bandpass", freq: 2400 + rnd() * 600, q: 3 }); }

  // ------------------------------------------------------------------ the plan; four minutes; GO
  if (S.plan) { const s = S.plan, tcf = wordT(s, "s8", /^coffee/i, 0.8); groove(s.t0, end(s), { k: 0.6, bpm: 124, brassy: false }); for (let i = 0; i < 5; i++) hiss(ctx, sfx, { t: s.t0 + 0.3 + i * 0.32, dur: 0.12, gain: 0.012, type: "bandpass", freq: 2200 + rnd() * 500, q: 3 }); tone(ctx, sfx, { t: tcf, dur: 0.6, freq: 520, glideTo: 640, gain: 0.015, release: 0.4 }); }
  if (S.four) { const s = S.four; tick(s.t0, end(s), 0.04); brass(s.t0 + 0.45, [52, 55, 59], 0.035, 0.5); impact(ctx, big, s.t0 + 0.45, 0.1); }
  if (S.go) { const s = S.go, tg = wordT(s, "s10", /^go/i, 0.8) - 0.05; tick(s.t0, tg, 0.02); for (let t = s.t0 + 0.3; t < tg - 0.6; t += 0.4) step(ctx, sfx, t, 0.025, true); creak(s.t0 + 0.8, 0.5, 0.015); thunk(tg - 0.45, 0.08);
    hiss(ctx, sfx, { t: tg - 0.4, dur: 0.35, gain: 0.004, type: "lowpass", freq: 300 }); brass(tg, [52, 59, 64, 67], 0.045, 0.35); impact(ctx, big, tg, 0.2); kick(ctx, music, tg, 0.2); }
  // the heist: the groove at full tilt with a ticking clock, under each job
  { const sp = span("maxcry", "bottom"); if (sp) { const g0 = S.go ? wordT(S.go, "s10", /^go/i, 0.8) + 0.15 : sp[0]; groove(g0, sp[1] - (S.bottom ? S.bottom.dur * 0.55 : 0), { k: 1, bpm: 136 }); tick(g0, sp[1], 0.018); } }
  if (S.maxcry) { const s = S.maxcry; wail(s.t0 + 0.1, s.dur - 0.2, 0.035); }
  if (S.theodoor) { const s = S.theodoor; heartbeat(ctx, sfx, s.t0 + 0.2, 0.18); heartbeat(ctx, sfx, s.t0 + 1.0, 0.18); heartbeat(ctx, sfx, s.t0 + 1.8, 0.18); for (let i = 0; i < 3; i++) step(ctx, sfx, s.t0 + 0.5 + i * 0.6, 0.008); }
  if (S.lilycrawl) { const s = S.lilycrawl; for (let t = s.t0 + 0.1; t < end(s); t += 0.22) hiss(ctx, sfx, { t, dur: 0.1, gain: 0.01, type: "bandpass", freq: 1500, q: 1 }); }
  if (S.code) { const s = S.code, tb = wordT(s, "s14", /^birthday/i, 0.55); spin(s.t0 + 0.1, tb - 0.6 + 0.66, 0.025); for (let i = 0; i < 4; i++) lockClick(tb - 0.6 + i * 0.22, 0.1); lockClick(tb + 0.1, 0.25); chime(ctx, sfx, tb + 0.35, 0.05); [72, 76, 79].forEach((m, i) => sq(tb + 0.45 + i * 0.1, m, 0.1, 0.02)); }
  if (S.open) { const s = S.open; slide(s.t0 + 0.05, 1.1, 0.04); pad(ctx, music, s.t0 + 0.4, s.dur + 0.3, [64, 68, 71, 76], { gain: 0.026, cutoff: 3000, attack: 0.6, release: 0.6, type: "triangle" }); for (let i = 0; i < 8; i++) tone(ctx, sfx, { t: s.t0 + 0.6 + i * 0.12, dur: 0.8, freq: mtof(88 + [0, 4, 7, 12, 7, 4, 12, 16][i]), gain: 0.01, release: 0.7 }); }
  if (S.inside) { const s = S.inside; pad(ctx, music, s.t0, s.dur + 0.2, [64, 68, 71], { gain: 0.02, cutoff: 2500, attack: 0.3, release: 0.4, type: "triangle" }); for (let i = 0; i < 10; i++) tone(ctx, sfx, { t: s.t0 + 0.2 + i * 0.3 + rnd() * 0.1, dur: 0.04, freq: 1800 + rnd() * 1500, gain: 0.008, release: 0.03 }); }
  if (S.yoyo) { const s = S.yoyo, tn = wordT(s, "s17", /^note/i, 0.5); tone(ctx, sfx, { t: s.t0 + 0.4, dur: 0.4, freq: 400, glideTo: 200, gain: 0.025, release: 0.3 }); tone(ctx, sfx, { t: s.t0 + 0.8, dur: 0.4, freq: 200, glideTo: 400, gain: 0.025, release: 0.3 }); hiss(ctx, sfx, { t: tn - 0.1, dur: 0.25, gain: 0.02, type: "bandpass", freq: 3000, q: 1 }); [72, 79].forEach((m, i) => sq(tn + 0.6 + i * 0.12, m, 0.1, 0.015)); }
  if (S.bottom) { const s = S.bottom, tj = wordT(s, "s18", /^jenny/i, 0.7); pad(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6 + 0.2, [52, 59, 64], { gain: 0.02, cutoff: 900, attack: 0.4, release: 0.3 }); tone(ctx, sfx, { t: s.t0 + 0.35, dur: 0.6, freq: 300, glideTo: 450, gain: 0.015, release: 0.3 }); piano(ctx, music, tj - 0.1, 40, 0.07, 2.5); piano(ctx, music, tj - 0.1, 52, 0.05, 2.5); piano(ctx, music, tj - 0.1, 55, 0.04, 2.5); }
  // the door
  if (S.door) { const s = S.door; creak(s.t0 + 0.15, 0.7, 0.04); scratch(s.t0 + 0.12, 0.07); hiss(ctx, sfx, { t: s.t0 + 0.4, dur: s.dur, gain: 0.003, type: "lowpass", freq: 300 }); }
  if (S.caught) { const s = S.caught; for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.4 + i * 0.5, dur: 0.06, freq: 2000, gain: 0.006, release: 0.05 }); tone(ctx, sfx, { t: wordT(s, "s20", /^coffee/i, 0.4), dur: 0.3, freq: 700, glideTo: 520, gain: 0.012, release: 0.2 }); }
  if (S.took) { const s = S.took; [[64, 0], [67, 0.22], [71, 0.44], [74, 0.66], [72, 1.0]].forEach(([m, d]) => piano(ctx, music, s.t0 + 0.4 + d, m, 0.035, 1.6)); bass(s.t0 + 0.4, 40, 0.08, 0.6); brass(s.t0 + 1.4, [64, 67, 71], 0.02, 0.3); }
  if (S.thirty) { const s = S.thirty; pad(ctx, music, s.t0, s.dur + 0.4, [52, 59, 64, 67], { gain: 0.022, cutoff: 1300, attack: 0.6, release: 0.6, type: "sawtooth" }); [71, 69, 67, 64, 66, 67].forEach((m, i) => piano(ctx, music, s.t0 + 0.3 + i * 0.55, m, 0.03, 2)); }
  if (S.play) { const s = S.play, tp = wordT(s, "s23", /^plugged/i, 0.5) - 0.1; tone(ctx, sfx, { t: tp, dur: 0.06, freq: 300, gain: 0.04, release: 0.05 }); click(ctx, sfx, tp + 0.05, 0.12); [60, 64, 67, 72].forEach((m, i) => sq(tp + 0.3 + i * 0.07, m, 0.08, 0.02)); chip(tp + 0.6, end(s) + 0.1, 1); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: tp + 0.8 + i * 0.4 + rnd() * 0.2, dur: 0.15, freq: 500 + rnd() * 300, glideTo: 700, type: "triangle", gain: 0.012, release: 0.1 }); }
  if (S.detention) { const s = S.detention, td = wordT(s, "s24", /^detention/i, 0.6); chip(s.t0, td - 0.1, 0.6); trombone(td, 0.05); [0.0, 0.15].forEach((d) => snare(ctx, music, td + 1.5 + d, 0.07)); kick(ctx, music, td + 1.5, 0.12); hat(ctx, music, td + 1.8, 0.05); }
  if (S.ask) { const s = S.ask; groove(s.t0, end(s) + 0.2, { k: 0.9, bpm: 128 }); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [52, 59, 64, 67], { gain: 0.02, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" });
    [76, 79, 83, 88, 83].forEach((m, i) => box(c.t0 + 0.5 + i * 0.7, m, 0.022)); for (let t = c.t0 + 0.5, i = 0; t < dur - 0.5; t += 0.3, i++) bongo(t, i % 2, 0.012); lockClick(dur - 1.2, 0.1); }
}
