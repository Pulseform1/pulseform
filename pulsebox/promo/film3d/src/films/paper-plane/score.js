// Paper Plane: a bouncy pizzicato-and-clap groove in the classroom; a whoosh for the throw, a sad trombone for the
// flop (into his shoe); game blips and a soaring synth for Paper Plane Glide; a drumroll for double or nothing; the
// flight: a long airy whoosh down the hall with a rising string, then a plop and splash in the coffee, a gasp; a
// detention stamp; then the CTA.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const beat = 60 / 112;
  const pizz = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "triangle", gain: 0.035 * g, cutoff: 2200, attack: 0.003, release: 0.2 });
  const groove = (t0, t1, g = 1) => { const bass = [48, 48, 55, 53, 52, 52, 55, 43], top = [[64, 67], [65, 69], [62, 67], [64, 67]];
    for (let t = t0, i = 0; t < t1 - 0.05; t += beat / 2, i++) { if (i % 2 === 0) pizz(t, bass[(i / 2) % 8], g * 1.2); if (i % 4 === 1 || i % 8 === 6) top[Math.floor(i / 8) % 4].forEach((m) => pizz(t, m, g * 0.6));
      if (i % 4 === 2) { hiss(ctx, music, { t, dur: 0.08, gain: 0.035 * g, type: "bandpass", freq: 1700, q: 1.2 }); hiss(ctx, music, { t: t + 0.012, dur: 0.06, gain: 0.025 * g, type: "bandpass", freq: 1300, q: 1.2 }); }
      if (i % 4 === 0) tone(ctx, music, { t, dur: 0.15, freq: 90, glideTo: 45, gain: 0.07 * g, release: 0.12 }); } };
  const sadTrombone = (t) => [[58, 0.35], [57, 0.35], [56, 0.35], [55, 1.1]].reduce((tt, [m, d]) => { tone(ctx, sfx, { t: tt, dur: d, freq: mtof(m), glideTo: d > 1 ? mtof(m) * 0.94 : undefined, type: "sawtooth", gain: 0.02, cutoff: 1100, attack: 0.03, release: 0.12 }); return tt + d; }, t);
  const h = shot("hook"), fl = shot("flop"), gm = shot("game"), mo = shot("monday"), fy = shot("flight"), en = shot("end"), c = shot("cta");
  // ===== hook: the groove; a coin "ting" for $5
  groove(0.02, fl.t0 + 0.2, 1); chime(ctx, sfx, wordT("h01", /^five/i), 0.03);
  // ===== the flop: whoosh up, a stall, a sad dive, a soft "pap" into the shoe, the sad trombone; Maya laughs
  { const t0 = fl.t0; whoosh(ctx, sfx, t0 + 0.05, 0.5, 0.04); tone(ctx, sfx, { t: t0 + 0.4, dur: 0.8, freq: 900, glideTo: 220, type: "sine", gain: 0.02, release: 0.1 }); click(ctx, sfx, t0 + 1.25, 0.25); hiss(ctx, sfx, { t: t0 + 1.25, dur: 0.08, gain: 0.04, type: "lowpass", freq: 1200 });
    sadTrombone(wordT("n01", /^shoe/i) + 0.1); }
  // ===== the game: blips; each rule a ding; the glide soars
  { const T1 = wordT("n03", /^one/i), T2 = wordT("n04", /^two/i), T3 = wordT("n05", /^three/i); groove(gm.t0, T3, 0.7); [72, 76, 79].forEach((m, i) => tone(ctx, sfx, { t: gm.t0 + 0.05 + i * 0.08, dur: 0.25, freq: mtof(m), type: "square", gain: 0.013, cutoff: 3500, release: 0.2 }));
    [T1, T2, T3].forEach((t, i) => { [76 + i * 2, 83 + i * 2].forEach((m, k) => tone(ctx, sfx, { t: t + k * 0.08, dur: 0.25, freq: mtof(m), type: "square", gain: 0.014, cutoff: 3500, release: 0.2 })); });
    const tl2 = wordT("n03", /^level/i); tone(ctx, sfx, { t: T1 + 0.2, dur: 0.9, freq: 300, glideTo: 900, type: "square", gain: 0.008, cutoff: 2000, release: 0.1 }); tone(ctx, sfx, { t: tl2 - 0.35, dur: 0.3, freq: 180, glideTo: 90, type: "square", gain: 0.012, cutoff: 1500, release: 0.1 });
    pad(ctx, music, T3, mo.t0 - T3, [60, 64, 67, 72], { gain: 0.03, cutoff: 2200, attack: 0.4, release: 0.5, type: "sawtooth" }); hiss(ctx, sfx, { t: T3, dur: mo.t0 - T3, gain: 0.025, freq: 1500, freqTo: 3500, q: 0.6, attack: 0.3, release: 0.4 }); }
  // ===== Monday: a drumroll, a hit on "double or nothing"
  { const td = wordT("n06", /^double/i); for (let t = mo.t0 + 0.1; t < td; t += 0.05) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.012 + (t - mo.t0) * 0.006, type: "bandpass", freq: 1800, q: 1 }); impact(ctx, big, td, 0.18); chime(ctx, sfx, td, 0.025); }
  // ===== the flight: whoosh, rising strings, the hall echo; plop and splash; a gasp from the class
  { const tCof = wordT("n08", /^coffee/i); whoosh(ctx, sfx, fy.t0 + 0.05, 0.6, 0.045); hiss(ctx, sfx, { t: fy.t0 + 0.2, dur: tCof - fy.t0 - 0.2, gain: 0.03, freq: 900, freqTo: 2600, q: 0.7, attack: 0.4, release: 0.15 });
    pad(ctx, music, fy.t0, tCof - fy.t0, [57, 64, 69, 72], { gain: 0.03, cutoff: 1800, attack: 1.2, release: 0.1, type: "sawtooth" }); riser(ctx, sfx, tCof - 2.2, 2.2, 0.035);
    tone(ctx, sfx, { t: tCof, dur: 0.18, freq: 500, glideTo: 180, gain: 0.06, release: 0.12 }); hiss(ctx, sfx, { t: tCof, dur: 0.5, gain: 0.08, type: "bandpass", freq: 2200, q: 0.6, release: 0.4 }); for (let i = 0; i < 8; i++) tone(ctx, sfx, { t: tCof + 0.05 + rnd() * 0.35, dur: 0.06, freq: 900 + rnd() * 1400, gain: 0.01, release: 0.05 });
    hiss(ctx, sfx, { t: tCof + 0.3, dur: 0.8, gain: 0.03, type: "bandpass", freq: 900, q: 0.8, attack: 0.05, release: 0.6 }); }
  // ===== the end: $10 (ka-ching), DETENTION (a stamp); the groove back for the question
  { const tT = wordT("n09", /^ten/i), tD = wordT("n09", /^detention/i); chime(ctx, sfx, tT, 0.035); tone(ctx, sfx, { t: tT, dur: 0.7, freq: 2093, gain: 0.02, release: 0.6 });
    impact(ctx, big, tD + 0.1, 0.3); click(ctx, sfx, tD + 0.1, 0.35); hiss(ctx, sfx, { t: tD + 0.1, dur: 0.12, gain: 0.06, type: "lowpass", freq: 800 }); sadTrombone(tD + 0.5); groove(tD + 2.4, c.t0, 0.8); }
  // ===== CTA
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void h; void en;
}
