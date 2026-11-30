// Tiny: a low, huge purr and a deep heartbeat under the hook (everything is giant); a tape rewind; a cheeky arcade
// jingle for Shrink Ray, a click, a shrink zap (pitch diving), wind in a huge room; a sneaky pizzicato as he looks
// across the desk; the cat's growl; a frantic chase beat; giant key clacks (boomy, slow) for U N D O; the pounce
// whoosh; ENTER: a boom and a reverse zap; relief; a squeaky tiny "voice" blip for Maya.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const purr = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.11) tone(ctx, sfx, { t, dur: 0.1, freq: 26 + rnd() * 4, type: "sawtooth", gain: 0.05 * g, cutoff: 220, attack: 0.02, release: 0.06 }); };
  const giantKey = (t) => { impact(ctx, big, t, 0.3); tone(ctx, sfx, { t, dur: 0.4, freq: 70, glideTo: 40, gain: 0.12, release: 0.35 }); click(ctx, sfx, t, 0.3); hiss(ctx, sfx, { t, dur: 0.15, gain: 0.05, type: "lowpass", freq: 900 }); };
  const chase = (t0, t1) => { const b = 60 / 168; for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) { tone(ctx, music, { t, dur: 0.12, freq: mtof([45, 45, 48, 47][Math.floor(i / 4) % 4]), type: "sawtooth", gain: 0.03, cutoff: 900, release: 0.08 }); if (i % 2 === 0) tone(ctx, music, { t, dur: 0.12, freq: 100, glideTo: 45, gain: 0.08, release: 0.1 }); if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.08, gain: 0.03, type: "bandpass", freq: 2000, q: 1 }); } };
  const h = shot("hook"), rw = shot("rewind"), sh = shot("shrink"), gi = shot("giant"), ru = shot("run"), ke = shot("keys"), bk = shot("back"), tw = shot("twist"), c = shot("cta");
  // ===== hook: a giant purr and a heartbeat; the pupils pop
  purr(0, h.t1, 1); for (let t = 0.2; t < h.t1; t += 0.7) { tone(ctx, big, { t, dur: 0.18, freq: 50, gain: 0.12, release: 0.15 }); tone(ctx, big, { t: t + 0.18, dur: 0.15, freq: 45, gain: 0.08, release: 0.12 }); }
  impact(ctx, big, wordT("h01", /^saw/i), 0.25); tone(ctx, sfx, { t: wordT("h01", /^saw/i), dur: 0.3, freq: 300, glideTo: 900, gain: 0.02, release: 0.1 });
  // ===== rewind + the game jingle
  tone(ctx, sfx, { t: rw.t0, dur: rw.lead, freq: 200, glideTo: 2400, type: "sawtooth", gain: 0.02, cutoff: 4000, attack: 0.05, release: 0.1 }); hiss(ctx, sfx, { t: rw.t0, dur: rw.lead, gain: 0.03, freq: 800, freqTo: 5000, q: 1 });
  { const t0 = rw.t0 + rw.lead; [72, 76, 79, 76, 72, 67].forEach((m, i) => tone(ctx, music, { t: t0 + 0.3 + i * 0.16, dur: 0.15, freq: mtof(m), type: "square", gain: 0.012, cutoff: 3000, release: 0.1 })); pad(ctx, music, t0, sh.t0 - t0 + 1, [57, 60, 64], { gain: 0.02, cutoff: 900, attack: 0.3, release: 0.4, type: "triangle" }); }
  // ===== the press: tension, click, the shrink zap
  { const tp = sh.t0 + sh.L("n03") + 0.5; tone(ctx, music, { t: sh.t0, dur: tp - sh.t0, freq: mtof(69), glideTo: mtof(75), gain: 0.008, attack: 0.5, release: 0.05 }); click(ctx, sfx, tp, 0.25); tone(ctx, sfx, { t: tp + 0.12, dur: 0.9, freq: 1800, glideTo: 80, type: "square", gain: 0.02, cutoff: 3000, release: 0.1 }); whoosh(ctx, sfx, tp + 0.12, 0.8, 0.05); impact(ctx, big, tp + 0.15, 0.2); }
  // ===== giant: wind, a sneaky pluck line; the cat wakes (a low growl)
  hiss(ctx, sfx, { t: gi.t0, dur: gi.dur, gain: 0.025, type: "lowpass", freq: 300, attack: 0.5, release: 0.5 }); for (let t = gi.t0 + 0.2, i = 0; t < gi.t1 - 0.2; t += 0.45, i++) tone(ctx, music, { t, dur: 0.2, freq: mtof([57, 60, 59, 64][i % 4]), type: "triangle", gain: 0.03, release: 0.15 });
  { const ta = wordT("n06", /^awake/i); tone(ctx, sfx, { t: ta, dur: 1.4, freq: 70, glideTo: 60, type: "sawtooth", gain: 0.04, cutoff: 300, attack: 0.1, release: 0.4 }); impact(ctx, big, ta, 0.2); }
  // ===== the run: the chase beat; the paw slam
  chase(ru.t0, bk.t0); impact(ctx, big, ru.t0 + 1.1, 0.35); hiss(ctx, sfx, { t: ru.t0 + 0.6, dur: 0.5, gain: 0.04, freq: 600, freqTo: 2500, q: 0.7 });
  // ===== keys: giant clacks; the pounce; ENTER
  { [/^u\b/i, /^n\b/i].forEach((re) => giantKey(wordT("n08", re))); [/^d\b/i, /^o\b/i].forEach((re) => giantKey(wordT("n10", re))); const tc = wordT("n09", /^jumped/i); whoosh(ctx, sfx, tc - 0.2, 0.7, 0.07); tone(ctx, sfx, { t: tc - 0.1, dur: 0.5, freq: 400, glideTo: 180, type: "sawtooth", gain: 0.02, cutoff: 1500, release: 0.1 });
    const te = wordT("n10", /^enter/i); impact(ctx, big, te, 0.5); tone(ctx, big, { t: te, dur: 1.2, freq: 45, glideTo: 30, gain: 0.2, release: 1 }); tone(ctx, sfx, { t: te + 0.05, dur: 0.8, freq: 80, glideTo: 1800, type: "square", gain: 0.02, cutoff: 3000, release: 0.1 }); }
  // ===== back: relief
  [60, 64, 67, 72].forEach((m, i) => piano(ctx, music, bk.t0 + 0.2 + i * 0.12, m, 0.045, 2)); pad(ctx, music, bk.t0, bk.dur, [48, 55, 60, 64], { gain: 0.03, cutoff: 1500, attack: 0.3, release: 0.5, type: "triangle" });
  // ===== twist: a tiny squeaky voice; a sting
  { const tm = wordT("n12", /^maya/i); for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: wordT("n12", /^tiny/i) + 0.1 + i * 0.12, dur: 0.08, freq: 1400 + i * 200, glideTo: 1800 + i * 150, gain: 0.015, release: 0.05 }); impact(ctx, big, tm, 0.25); tone(ctx, music, { t: tm, dur: 3, freq: mtof(52), gain: 0.04, type: "sawtooth", cutoff: 600, attack: 0.05, release: 1 }); chime(ctx, sfx, tm + 0.05, 0.03); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void riser; void tw;
}
