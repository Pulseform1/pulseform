// Player Two: a rising roar and a huge boom for the meteor; an electric buzz; the controller's chirp; a wave of
// screen-on clicks; a deep sub-bass drone and a choir-like pad as the ship comes down; a driving synthwave race with
// engine whines; silence on the gap, a slow-motion whoosh, the photo-finish hit; a crowd roar and a big major chord;
// then the buzz again and a second meteor's roar.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const buzz = (t0, d, g = 1) => { tone(ctx, sfx, { t: t0, dur: d, freq: 110, type: "sawtooth", gain: 0.02 * g, cutoff: 700, attack: 0.02, release: 0.05 }); tone(ctx, sfx, { t: t0, dur: d, freq: 112.5, type: "square", gain: 0.01 * g, cutoff: 900, attack: 0.02, release: 0.05 }); };
  const synth = (t0, t1, bpm, g = 1) => { const b = 60 / bpm, bass = [38, 38, 41, 36]; for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) { tone(ctx, music, { t, dur: b / 2 * 0.9, freq: mtof(bass[Math.floor(i / 8) % 4]), type: "sawtooth", gain: 0.03 * g, cutoff: 800, release: 0.05 });
    if (i % 2 === 0) tone(ctx, music, { t, dur: 0.15, freq: 100, glideTo: 45, gain: 0.09 * g, release: 0.12 }); if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.1, gain: 0.035 * g, type: "bandpass", freq: 1800, q: 1 }); hiss(ctx, music, { t, dur: 0.03, gain: 0.012 * g, type: "highpass", freq: 8000 });
    if (i % 8 === 4) [62, 65, 69].forEach((m) => tone(ctx, music, { t, dur: b * 1.8, freq: mtof(m), type: "sawtooth", gain: 0.008 * g, cutoff: 2200, attack: 0.02, release: 0.3 })); } };
  const roar = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.06 * g, freq: 400, freqTo: 1600, q: 0.6, attack: d * 0.8, release: 0.05 }); tone(ctx, sfx, { t: t0, dur: d, freq: 60, glideTo: 140, type: "sawtooth", gain: 0.03 * g, cutoff: 500, attack: d * 0.7, release: 0.05 }); };
  const crowdRoar = (t0, d) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.06, type: "bandpass", freq: 1100, q: 0.5, attack: 0.15, release: 1.2 }); for (let i = 0; i < 18; i++) tone(ctx, sfx, { t: t0 + rnd() * 0.8, dur: 0.6, freq: 400 + rnd() * 500, glideTo: 700 + rnd() * 600, type: "sawtooth", gain: 0.005, cutoff: 2500, attack: 0.05, release: 0.3 }); };
  const h = shot("hook"), cr = shot("crater"), sc = shot("screens"), sh = shot("ship"), ra = shot("race"), wi = shot("win"), tw = shot("twist"), c = shot("cta");
  // ===== hook: the roar, the boom, debris, the buzz
  roar(0, 0.95, 1.2); impact(ctx, big, 0.95, 0.6); tone(ctx, big, { t: 0.95, dur: 1.6, freq: 45, glideTo: 28, gain: 0.25, release: 1.4 }); hiss(ctx, sfx, { t: 0.95, dur: 1.4, gain: 0.08, type: "lowpass", freq: 1800, release: 1.2 }); for (let i = 0; i < 14; i++) click(ctx, sfx, 1.3 + rnd() * 1.2, 0.08);
  buzz(wordT("h01", /^buzzing/i) - 0.3, cr.t0 + cr.L("n02") - wordT("h01", /^buzzing/i) + 0.3, 1);
  pad(ctx, music, 1.8, cr.t1 - 1.8, [38, 45, 50], { gain: 0.02, cutoff: 600, attack: 1.5, release: 0.6, type: "sawtooth" });
  // ===== the press: a chirp and an electric pulse
  { const tp = wordT("n02", /^pressed/i); [84, 91].forEach((m, i) => tone(ctx, sfx, { t: tp + i * 0.07, dur: 0.15, freq: mtof(m), type: "square", gain: 0.018, cutoff: 4000, release: 0.1 })); whoosh(ctx, sfx, tp + 0.1, 0.8, 0.05); impact(ctx, big, tp + 0.1, 0.2); }
  // ===== screens: a cascade of power-on clicks and CRT whines
  for (let i = 0; i < 26; i++) { const t = sc.t0 + 0.1 + i * 0.08 + rnd() * 0.04; click(ctx, sfx, t, 0.06); tone(ctx, sfx, { t, dur: 0.25, freq: 6000 + rnd() * 3000, gain: 0.003, release: 0.2 }); }
  // ===== the ship: sub-bass, a choir pad, the voice moment
  tone(ctx, big, { t: sh.t0, dur: sh.dur, freq: 36, gain: 0.14, attack: 2, release: 0.5 }); pad(ctx, music, sh.t0, sh.dur, [50, 57, 62, 65], { gain: 0.03, cutoff: 1100, attack: 2.0, release: 0.6, type: "triangle" });
  hiss(ctx, sfx, { t: sh.t0, dur: sh.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 1.5, release: 0.6 }); impact(ctx, big, wordT("n05", /^race/i), 0.25); impact(ctx, big, wordT("n05", /^planet/i), 0.2);
  // ===== the race
  { const tg = wordT("n09", /^gap/i); synth(ra.t0, tg, 150, 1); riser(ctx, sfx, tg - 1.5, 1.5, 0.04); whoosh(ctx, sfx, tg, 1.2, 0.07); tone(ctx, sfx, { t: ra.t0, dur: tg - ra.t0, freq: 220, glideTo: 260, type: "sawtooth", gain: 0.006, cutoff: 1200, attack: 0.5, release: 0.1 }); }
  // ===== the win: slow-mo, the hit, the roar, the chord
  { const L10 = wi.t0 + wi.L("n10"); tone(ctx, music, { t: wi.t0, dur: L10 - wi.t0, freq: mtof(74), glideTo: mtof(79), gain: 0.01, attack: 0.3, release: 0.05 }); impact(ctx, big, L10 + 0.05, 0.35); chime(ctx, sfx, L10 + 0.1, 0.04); crowdRoar(wi.t0 + wi.L("n10") + 1.2, 4);
    [60, 64, 67, 72, 76].forEach((m, i) => piano(ctx, music, L10 + 1.2 + i * 0.08, m, 0.045, 2.5)); pad(ctx, music, L10 + 1.2, tw.t0 - L10 - 1.2, [48, 55, 60, 64, 67], { gain: 0.035, cutoff: 1800, attack: 0.4, release: 0.6, type: "sawtooth" }); }
  // ===== the twist: the buzz, PLAYER THREE, a second meteor
  { const tb = wordT("n12", /^buzzed/i), tf = wordT("n12", /^three/i); buzz(tb, tf - tb + 0.6, 1.3); impact(ctx, big, tf, 0.25); tone(ctx, music, { t: tf, dur: 3, freq: mtof(50), gain: 0.05, type: "sawtooth", cutoff: 500, attack: 0.1, release: 1 }); roar(tf + 0.6, 2.2, 0.8); impact(ctx, big, tf + 2.8, 0.3); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void h;
}
