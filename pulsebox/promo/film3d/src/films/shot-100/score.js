// Shot 100: a laid-back beat (kick, snare, hats, a warm chord) under the driveway at sunset; ball bounces, a rim clank
// on miss 99; everything stops on the freeze; a tape-rewind zip; video-game bleeps for Flop Hoops; the clock ticking
// through the night; then the shot comes down: silence, the swish of the net, Maya cheering (a crowd swell), the beat
// back in, and a little fanfare for the roster.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const beat = 60 / 90;
  const drums = (t0, t1, g = 1) => { for (let t = t0, i = 0; t < t1 - 0.05; t += beat / 2, i++) { if (i % 4 === 0) tone(ctx, music, { t, dur: 0.25, freq: 100, glideTo: 42, gain: 0.13 * g, release: 0.2 }); if (i % 4 === 2) { hiss(ctx, music, { t, dur: 0.14, gain: 0.05 * g, type: "bandpass", freq: 1800, q: 0.8 }); tone(ctx, music, { t, dur: 0.1, freq: 190, gain: 0.03 * g, release: 0.08 }); } hiss(ctx, music, { t, dur: 0.035, gain: 0.012 * g, type: "highpass", freq: 8000 }); } };
  const chords = (t0, t1, g = 1) => { const prog = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]]; for (let t = t0, i = 0; t < t1 - 0.2; t += beat * 4, i++) pad(ctx, music, t, Math.min(beat * 4, t1 - t), prog[i % 4], { gain: 0.022 * g, cutoff: 1400, attack: 0.08, release: 0.5, type: "triangle" }); };
  const bounce = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 120, glideTo: 70, gain: 0.12 * g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.05, gain: 0.03 * g, type: "lowpass", freq: 900 }); };
  const clank = (t) => { tone(ctx, sfx, { t, dur: 0.7, freq: 620, glideTo: 600, type: "triangle", gain: 0.05, release: 0.6 }); tone(ctx, sfx, { t, dur: 0.5, freq: 1310, gain: 0.025, release: 0.45 }); click(ctx, sfx, t, 0.2); };
  const swish = (t) => hiss(ctx, sfx, { t, dur: 0.45, gain: 0.08, freq: 3500, freqTo: 1800, q: 0.8, attack: 0.02, release: 0.3 });
  const cheer = (t, d = 2.5) => { hiss(ctx, sfx, { t, dur: d, gain: 0.05, type: "bandpass", freq: 1200, q: 0.5, attack: 0.15, release: 1.2 }); for (let i = 0; i < 10; i++) tone(ctx, sfx, { t: t + rnd() * 0.6, dur: 0.5, freq: 500 + rnd() * 500, glideTo: 800 + rnd() * 600, type: "sawtooth", gain: 0.006, cutoff: 2500, attack: 0.05, release: 0.3 }); };
  const h = shot("hook"), rw = shot("rewind"), gm = shot("game"), mo = shot("montage"), bk = shot("back"), sw = shot("swish"), tm = shot("team"), c = shot("cta");
  const s100 = h.t0 + Math.max(1.6, h.dur - 1.3), fz = s100 + 0.25 + 0.5 * 1.05;
  // ===== hook: dribbles, the shot, the clank (miss 99); dribble, shot 100... freeze
  drums(0.05, fz, 1); chords(0.05, fz, 1); [0.0, 0.3].forEach((d) => bounce(d)); clank(1.0); impact(ctx, big, 1.05, 0.15); bounce(1.6); bounce(1.95); bounce(2.3); whoosh(ctx, sfx, s100 + 0.2, 0.5, 0.04);
  tone(ctx, big, { t: fz, dur: 0.6, freq: 60, gain: 0.15, release: 0.5 }); hiss(ctx, sfx, { t: fz, dur: 0.3, gain: 0.05, type: "highpass", freq: 3000 });
  // ===== rewind: a tape zip; tryouts; a run of misses
  tone(ctx, sfx, { t: rw.t0, dur: rw.lead, freq: 200, glideTo: 2400, type: "sawtooth", gain: 0.02, cutoff: 4000, attack: 0.05, release: 0.1 }); hiss(ctx, sfx, { t: rw.t0, dur: rw.lead, gain: 0.03, freq: 800, freqTo: 5000, q: 1 });
  { const r0 = rw.t0 + rw.lead; drums(r0, gm.t0, 0.8); chords(r0, gm.t0, 0.8); for (let k = r0; k < gm.t0; k += 1.3) { bounce(k + 0.05); const n = Math.round((k - r0) / 1.3) % 3; if (n === 0) bounce(k + 1.1, 0.6); else clank(k + 1.1); } }
  // ===== the game: bleeps, the jump, "perfect"
  { const top = wordT("n03", /^top/i); drums(gm.t0, mo.t1, 0.7); for (let t = gm.t0 + 0.4; t < top - 0.9; t += 0.3) tone(ctx, sfx, { t, dur: 0.06, freq: mtof(72 + (Math.floor(t * 3) % 3) * 4), type: "square", gain: 0.012, cutoff: 3000, release: 0.04 });
    tone(ctx, sfx, { t: top - 0.9, dur: 0.8, freq: 300, glideTo: 900, type: "square", gain: 0.015, cutoff: 3000, release: 0.1 }); swish(top + 0.9); [76, 79, 84, 88].forEach((m, i) => tone(ctx, sfx, { t: top + 1.0 + i * 0.07, dur: 0.4, freq: mtof(m), type: "square", gain: 0.015, cutoff: 4000, release: 0.3 })); }
  // ===== all night: a clock ticking, swishes
  for (let t = mo.t0 + 0.2; t < mo.t1; t += 0.5) click(ctx, sfx, t, 0.04); for (let t = mo.t0 + 0.4; t < mo.t1; t += 1.25) swish(t);
  // ===== shot 100: the freeze holds... it comes down. Swish. Cheer.
  tone(ctx, music, { t: bk.t0, dur: sw.t0 - bk.t0 + 1.3, freq: mtof(81), glideTo: mtof(86), gain: 0.008, attack: 1, release: 0.1 }); riser(ctx, sfx, sw.t0 - 0.6, 1.9, 0.04);
  swish(sw.t0 + 1.3); impact(ctx, big, sw.t0 + 1.3, 0.25); cheer(sw.t0 + 1.35, 3); drums(sw.t0 + 1.4, c.t0, 1); chords(sw.t0 + 1.4, c.t0, 1);
  { const r = tm.t0 + tm.L("n07") + 1.2; [72, 76, 79, 84].forEach((m, i) => piano(ctx, music, r + i * 0.12, m, 0.05, 1.5)); chime(ctx, sfx, r + 0.4, 0.04); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.035, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
