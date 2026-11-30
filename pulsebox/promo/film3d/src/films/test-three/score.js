// Test Three: a light, funky clavinet groove; reverse-gear beeps; a crunch and a car alarm (fail 1), a curb thump and a
// tyre squeal (fail 2); buzzer stamps; a pen squeak crossing off days; game blips for Park It; a held breath for
// Friday; the perfect park (a soft click into place, a chime, the groove back); a horn toot as she reverses in.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const beat = 60 / 100;
  const clav = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.14, freq: mtof(m), type: "square", gain: 0.014 * g, cutoff: 1800, attack: 0.003, release: 0.1 });
  const groove = (t0, t1, g = 1) => { const riff = [48, 0, 51, 48, 0, 55, 53, 51], chords = [[60, 63, 67], [58, 62, 65]];
    for (let t = t0, i = 0; t < t1 - 0.05; t += beat / 2, i++) { const m = riff[i % 8]; if (m) tone(ctx, music, { t, dur: 0.2, freq: mtof(m - 12), type: "triangle", gain: 0.06 * g, release: 0.15 });
      if (i % 2 === 1) chords[Math.floor(i / 8) % 2].forEach((c) => clav(t, c, g)); if (i % 4 === 0) tone(ctx, music, { t, dur: 0.16, freq: 95, glideTo: 45, gain: 0.08 * g, release: 0.13 });
      if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.1, gain: 0.035 * g, type: "bandpass", freq: 1800, q: 1 }); hiss(ctx, music, { t, dur: 0.03, gain: 0.01 * g, type: "highpass", freq: 7000 }); } };
  const beeps = (t0, t1) => { for (let t = t0; t < t1; t += 0.5) tone(ctx, sfx, { t, dur: 0.2, freq: 1250, gain: 0.012, release: 0.05 }); };
  const buzzer = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: 110, type: "sawtooth", gain: 0.03, cutoff: 900, release: 0.1 }); tone(ctx, sfx, { t, dur: 0.5, freq: 116, type: "sawtooth", gain: 0.025, cutoff: 900, release: 0.1 }); };
  const h = shot("hook"), dy = shot("days"), gm = shot("game"), fr = shot("friday"), pk = shot("park"), en = shot("end"), c = shot("cta");
  // ===== hook: fail 1 (crunch + alarm), fail 2 (curb thump + squeal)
  { const half = h.dur * 0.5; groove(0.02, h.t1, 0.8); beeps(0.1, half - 0.35); impact(ctx, big, half - 0.35, 0.3); hiss(ctx, sfx, { t: half - 0.35, dur: 0.3, gain: 0.07, type: "bandpass", freq: 2500, q: 0.7 }); for (let i = 0; i < 5; i++) tone(ctx, sfx, { t: half - 0.2 + i * 0.12, dur: 0.1, freq: i % 2 ? 900 : 1300, type: "square", gain: 0.01, cutoff: 3000, release: 0.03 });
    buzzer(half - 0.3); beeps(half + 0.1, h.dur - 0.6); tone(ctx, sfx, { t: h.dur - 0.75, dur: 0.18, freq: 80, glideTo: 50, gain: 0.12, release: 0.15 }); hiss(ctx, sfx, { t: h.dur - 1.1, dur: 0.4, gain: 0.04, type: "bandpass", freq: 3000, q: 3 }); buzzer(h.dur - 0.45); }
  // ===== the days: a marker squeak per day
  { const t4 = wordT("n01", /^four/i); for (let i = 0; i < 4; i++) hiss(ctx, sfx, { t: t4 + i * 0.25, dur: 0.18, gain: 0.03, freq: 2600, freqTo: 3600, q: 4 }); click(ctx, sfx, wordT("n01", /^friday/i), 0.12); pad(ctx, music, dy.t0, dy.dur, [55, 58, 62], { gain: 0.02, cutoff: 1100, attack: 0.3, release: 0.4, type: "triangle" }); }
  // ===== the game: blips, a click per park, the level-99 fanfare
  { groove(gm.t0, fr.t0, 0.75); const T3 = gm.t0 + gm.L("n03"); for (let t = gm.t0 + 1.0; t < T3; t += 1.2) [76, 81].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.2, freq: mtof(m), type: "square", gain: 0.012, cutoff: 3500, release: 0.15 }));
    [/^turn/i, /^back/i, /^straighten/i].forEach((re, i) => tone(ctx, sfx, { t: wordT("n03", re), dur: 0.15, freq: mtof(72 + i * 4), type: "square", gain: 0.012, cutoff: 3000, release: 0.1 }));
    const t99 = wordT("n04", /^level/i); [72, 76, 79, 84].forEach((m, i) => tone(ctx, sfx, { t: t99 + 2.2 + i * 0.08, dur: 0.3, freq: mtof(m), type: "square", gain: 0.014, cutoff: 3500, release: 0.25 })); }
  // ===== Friday: everything drops to a held note; the maneuver; click; PERFECT
  { tone(ctx, music, { t: fr.t0, dur: pk.t0 - fr.t0 + pk.lead, freq: mtof(67), glideTo: mtof(69), gain: 0.008, attack: 0.8, release: 0.2 }); hiss(ctx, sfx, { t: fr.t0, dur: 2.2, gain: 0.02, type: "lowpass", freq: 500, attack: 0.3, release: 0.8 });
    beeps(pk.t0 + 0.1, pk.t0 + pk.lead - 0.2); riser(ctx, sfx, pk.t0 + pk.lead - 1.4, 1.3, 0.03); click(ctx, sfx, pk.t0 + pk.lead - 0.1, 0.3); impact(ctx, big, pk.t0 + pk.lead - 0.1, 0.18);
    const tp = wordT("n06", /^perfect/i); chime(ctx, sfx, tp, 0.04); [72, 76, 79, 84].forEach((m, i) => piano(ctx, music, tp + i * 0.1, m, 0.045, 1.5)); groove(tp + 0.4, c.t0, 1); }
  // ===== the end: reverse beeps, a horn toot
  { beeps(en.t0 + 0.6, en.t0 + 3.0); tone(ctx, sfx, { t: en.t0 + 3.2, dur: 0.25, freq: 420, type: "sawtooth", gain: 0.02, cutoff: 1500, release: 0.05 }); tone(ctx, sfx, { t: en.t0 + 3.2, dur: 0.25, freq: 530, type: "sawtooth", gain: 0.016, cutoff: 1500, release: 0.05 }); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 63], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [72, 75, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void whoosh; void rnd;
}
