// Glitch: a bright suburban morning (birds, a soft guitar-ish pluck) torn apart by digital noise as the house is
// deleted (bit-crush stutters, a sine dropping out, a low digital hum that stays); the mailman's loop (the same
// footsteps and a cheerful whistle, rewinding with a stutter each time); a LOADING beep; a save-point chime and a
// hard freeze (all sound cuts to a held tone); the sky text in typewriter blips; then a dark, low synth swell as the
// camera finds the kid, and a single heartbeat when he turns.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const glitchBurst = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.045) { tone(ctx, sfx, { t, dur: 0.04, freq: 200 + rnd() * 3000, type: "square", gain: 0.012 * g, cutoff: 5000, release: 0.02 }); if (rnd() < 0.4) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03 * g, type: "highpass", freq: 3000 }); } };
  const bird = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 3200, glideTo: 4200, gain: 0.006, release: 0.05 }); tone(ctx, sfx, { t: t + 0.1, dur: 0.1, freq: 3600, glideTo: 3000, gain: 0.006, release: 0.06 }); };
  const step = (t) => hiss(ctx, sfx, { t, dur: 0.05, gain: 0.015, type: "lowpass", freq: 800 });
  const h = shot("hook"), lp = shot("loop"), wa = shot("wall"), sv = shot("save"), sk = shot("sky"), ou = shot("outside"), c = shot("cta");
  // ===== hook: birds, a pluck... then the deletion; a hum stays
  for (let t = 0.05; t < 0.4; t += 0.15) bird(t); [64, 67, 71].forEach((m, i) => tone(ctx, music, { t: 0.05 + i * 0.08, dur: 0.5, freq: mtof(m), type: "triangle", gain: 0.03, release: 0.4 }));
  glitchBurst(0.3, 1.2, 1.4); impact(ctx, big, 0.35, 0.3); tone(ctx, sfx, { t: 0.3, dur: 1.2, freq: 800, glideTo: 40, type: "sawtooth", gain: 0.02, cutoff: 3000, release: 0.1 });
  tone(ctx, music, { t: 1.4, dur: lp.t1 - 1.4, freq: 55, type: "sawtooth", gain: 0.02, cutoff: 200, attack: 0.3, release: 0.4 }); impact(ctx, big, wordT("n01", /^gone/i), 0.2); glitchBurst(wordT("n01", /^deleted/i), 0.3, 1);
  // ===== the loop: footsteps, a whistle, a stutter at each reset
  { const LOOP = 2.6; for (let t = lp.t0; t < lp.t1; t += 0.42) step(t); for (let k = lp.t0 - 0.4 + LOOP; k < lp.t1; k += LOOP) { glitchBurst(k, 0.12, 1); [72, 76, 79, 76].forEach((m, i) => tone(ctx, sfx, { t: k + 1.1 + i * 0.16, dur: 0.15, freq: mtof(m + 12), gain: 0.008, release: 0.1 })); }
    pad(ctx, music, lp.t0, lp.dur, [52, 59, 64], { gain: 0.018, cutoff: 900, attack: 0.5, release: 0.4, type: "triangle" }); }
  // ===== loading: beeps
  { const tl2 = wordT("n04", /^loading/i); glitchBurst(tl2 - 0.4, 0.3, 1); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: tl2 + i * 0.3, dur: 0.06, freq: 1760, type: "square", gain: 0.01, cutoff: 4000, release: 0.03 }); }
  // ===== the save point: a shimmering chime; the freeze
  { const t6 = sv.t0 + sv.L("n06"); for (let i = 0; i < 4; i++) chime(ctx, sfx, t6 + i * 0.4, 0.02); pad(ctx, music, t6, sv.t1 - t6, [64, 71, 76], { gain: 0.02, cutoff: 2500, attack: 0.5, release: 0.3, type: "triangle" });
    const tt = wordT("n07", /^touched/i) + 0.2; impact(ctx, big, tt, 0.3); hiss(ctx, sfx, { t: tt, dur: 0.6, gain: 0.05, freq: 5000, freqTo: 300, q: 0.5, release: 0.3 }); tone(ctx, music, { t: tt, dur: ou.t0 - tt, freq: mtof(76), gain: 0.008, attack: 0.05, release: 0.3 }); }
  // ===== the sky words: blips
  { const L = sk.t0 + sk.L("n08"); for (let i = 0; i < 6; i++) { tone(ctx, sfx, { t: L + i * 0.28, dur: 0.08, freq: mtof(60 - i), type: "square", gain: 0.016, cutoff: 2000, release: 0.05 }); impact(ctx, big, L + i * 0.28, 0.06); } }
  // ===== outside: the dark swell; the kid; the heartbeat
  { glitchBurst(ou.t0, 0.35, 1.3); pad(ctx, music, ou.t0, c.t0 - ou.t0, [38, 45, 50, 53], { gain: 0.035, cutoff: 700, attack: 1.5, release: 0.6, type: "sawtooth" }); riser(ctx, sfx, ou.t0 + ou.L("n10") - 1.5, 1.5, 0.03);
    const L10 = ou.t0 + ou.L("n10"); impact(ctx, big, L10, 0.35); tone(ctx, big, { t: L10, dur: 1.5, freq: 40, gain: 0.18, release: 1.3 });
    const L11 = ou.t0 + ou.L("n11") + 0.3; for (let i = 0; i < 2; i++) { tone(ctx, big, { t: L11 + 1.0 + i * 0.8, dur: 0.18, freq: 50, gain: 0.14, release: 0.15 }); tone(ctx, big, { t: L11 + 1.18 + i * 0.8, dur: 0.15, freq: 45, gain: 0.1, release: 0.12 }); } }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void whoosh; void click; void h; void wa;
}
