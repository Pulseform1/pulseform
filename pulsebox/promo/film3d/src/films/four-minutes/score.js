// Four Minutes: a ticking clock and a tense synth pulse under the hook, slow single key-clacks (two fingers); a tape
// rewind; a lone clack per keystroke at 12 WPM; Key Rush: a driving synthwave beat, laser zaps and explosions, the
// beat speeding up at 30, 60, 100; knuckle cracks; then a blizzard of keystrokes with the clock racing; a bell at 500;
// the class: murmurs, then a gasp and applause.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const clack = (t, g = 1) => { click(ctx, sfx, t, 0.09 * g); hiss(ctx, sfx, { t, dur: 0.03, gain: 0.02 * g, type: "bandpass", freq: 3200 + rnd() * 800, q: 2 }); };
  const tick = (t0, t1, step = 1) => { for (let t = t0; t < t1; t += step) tone(ctx, sfx, { t, dur: 0.04, freq: 2400, gain: 0.012, release: 0.03 }); };
  const synth = (t0, t1, bpm, g = 1) => { const b = 60 / bpm, bass = [40, 40, 43, 38]; for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) { tone(ctx, music, { t, dur: b / 2 * 0.9, freq: mtof(bass[Math.floor(i / 8) % 4]), type: "sawtooth", gain: 0.03 * g, cutoff: 700, release: 0.05 });
    if (i % 2 === 0) tone(ctx, music, { t, dur: 0.15, freq: 100, glideTo: 45, gain: 0.08 * g, release: 0.12 }); if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.1, gain: 0.035 * g, type: "bandpass", freq: 1800, q: 1 }); hiss(ctx, music, { t, dur: 0.03, gain: 0.012 * g, type: "highpass", freq: 8000 }); } };
  const zap = (t) => tone(ctx, sfx, { t, dur: 0.12, freq: 1800, glideTo: 300, type: "square", gain: 0.01, cutoff: 3000, release: 0.05 });
  const boom = (t) => { hiss(ctx, sfx, { t, dur: 0.3, gain: 0.04, type: "lowpass", freq: 900, release: 0.25 }); tone(ctx, sfx, { t, dur: 0.25, freq: 120, glideTo: 50, gain: 0.05, release: 0.2 }); };
  const h = shot("hook"), rw = shot("rewind"), gm = shot("game"), bk = shot("back"), ty = shot("type"), cl = shot("class"), c = shot("cta");
  // ===== hook: tick tock, a tense pulse, slow two-finger clacks
  tick(0.05, rw.t0 + rw.lead); for (let t = 0.1; t < rw.t0; t += 0.5) tone(ctx, music, { t, dur: 0.25, freq: 55, gain: 0.05, release: 0.2 }); pad(ctx, music, 0, rw.t0, [45, 52, 55], { gain: 0.016, cutoff: 700, attack: 0.8, release: 0.4, type: "sawtooth" });
  for (let t = 0.3; t < rw.t0 + rw.lead; t += 0.62 + rnd() * 0.3) clack(t);
  // ===== rewind: a tape zip; one clack per hop
  tone(ctx, sfx, { t: rw.t0, dur: rw.lead, freq: 200, glideTo: 2400, type: "sawtooth", gain: 0.02, cutoff: 4000, attack: 0.05, release: 0.1 }); hiss(ctx, sfx, { t: rw.t0, dur: rw.lead, gain: 0.03, freq: 800, freqTo: 5000, q: 1 });
  for (let t = rw.t0 + rw.lead + 0.1; t < gm.t0; t += 0.9) clack(t, 1.2); tone(ctx, sfx, { t: wordT("n01", /^twelve|^12/i), dur: 0.5, freq: 180, glideTo: 120, type: "square", gain: 0.014, cutoff: 900, release: 0.1 });
  // ===== Key Rush: the beat speeds up with the WPM
  { const T4 = gm.t0 + gm.L("n04"), t30 = wordT("n04", /^thirty|^30/i), t60 = wordT("n04", /^sixty|^60/i), t100 = wordT("n04", /^hundred|^100/i);
    synth(gm.t0, t60, 112, 0.85); synth(t60, t100, 132, 0.95); synth(t100, bk.t0, 160, 1); [t30, t60, t100].forEach((t, i) => { impact(ctx, big, t, 0.12 + i * 0.04); chime(ctx, sfx, t, 0.02); });
    for (let t = gm.t0 + 0.3; t < bk.t0; t += t < t60 ? 0.22 : t < t100 ? 0.14 : 0.08) clack(t, 0.4); for (let t = gm.t0 + 6 / 1.6; t < bk.t0; t += t < T4 ? 6 / 1.6 : t < t60 ? 3 : t < t100 ? 6 / 3.2 : 1.2) { zap(t - 0.12); boom(t); } }
  // ===== back: the clock again, knuckle cracks
  tick(bk.t0, ty.t0 + ty.lead, 0.5); { const tc = wordT("n05", /^cracked/i); for (let i = 0; i < 4; i++) { click(ctx, sfx, tc + 0.3 + i * 0.13, 0.25); hiss(ctx, sfx, { t: tc + 0.3 + i * 0.13, dur: 0.04, gain: 0.03, type: "bandpass", freq: 2000, q: 3 }); } }
  riser(ctx, sfx, ty.t0 - 0.8, 0.8, 0.03);
  // ===== the blizzard of keys: 500 in 2:40; a bell
  { const T = ty.t0 + ty.L("n06"); synth(ty.t0, T, 170, 1); for (let t = ty.t0 + 0.05; t < T - 0.1; t += 0.035 + rnd() * 0.03) clack(t, 0.6); tick(ty.t0, T, 0.125);
    chime(ctx, sfx, T, 0.05); tone(ctx, sfx, { t: T, dur: 1.4, freq: 1568, gain: 0.025, release: 1.3 }); impact(ctx, big, T, 0.2); [72, 76, 79, 84].forEach((m, i) => piano(ctx, music, T + 0.1 + i * 0.1, m, 0.045, 1.5)); }
  // ===== the class: murmur, the live retype, a gasp and applause
  { const tag = wordT("n07", /^again/i); hiss(ctx, sfx, { t: cl.t0, dur: tag - cl.t0, gain: 0.02, type: "bandpass", freq: 700, q: 0.6, attack: 0.4, release: 0.4 }); for (let t = tag; t < tag + 3; t += 0.04 + rnd() * 0.03) clack(t, 0.5); synth(tag, c.t0, 150, 0.7);
    hiss(ctx, sfx, { t: tag + 3, dur: 0.5, gain: 0.04, type: "bandpass", freq: 1200, q: 0.7, attack: 0.05, release: 0.3 }); for (let t = tag + 3.1; t < c.t0; t += 0.015) hiss(ctx, sfx, { t: t + rnd() * 0.01, dur: 0.02, gain: 0.016 * Math.min(1, (c.t0 - t) / 1), type: "bandpass", freq: 1500 + rnd() * 2500, q: 1.5 }); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void whoosh;
}
