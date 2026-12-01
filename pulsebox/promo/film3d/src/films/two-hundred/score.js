// 200 MPH: the ice cream truck jingle, but at full speed and pitched up, over a pounding drum-and-bass chase with
// wind roar and sirens; a calm version of the jingle (music-box tinny) for "ten minutes ago"; a tyre squeal and an
// engine roar on "hit the gas"; horns; a whoosh through the light; brakes screeching to a stop; the window sliding;
// a little ding and the sweet jingle; then the engine and the jingle racing off.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const TUNE = [67, 67, 72, 72, 74, 72, 69, 67, 69, 71, 72, 67, 64, 65, 67];   // an original little ice-cream-truck melody
  const jingle = (t0, t1, step = 0.22, shift = 0, g = 1, type = "triangle") => { for (let t = t0, i = 0; t < t1 - 0.05; t += step, i++) tone(ctx, sfx, { t, dur: step * 0.9, freq: mtof(TUNE[i % TUNE.length] + shift), type, gain: 0.018 * g, cutoff: 4000, release: step * 0.5 }); };
  const dnb = (t0, t1, g = 1) => { const b = 60 / 172; for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) { const s = i % 8; if (s === 0 || s === 5) tone(ctx, music, { t, dur: 0.22, freq: 95, glideTo: 40, gain: 0.12 * g, release: 0.18 }); if (s === 2 || s === 6) { hiss(ctx, music, { t, dur: 0.12, gain: 0.06 * g, type: "bandpass", freq: 2000, q: 0.9 }); tone(ctx, music, { t, dur: 0.08, freq: 220, gain: 0.03 * g, release: 0.06 }); }
      hiss(ctx, music, { t, dur: 0.03, gain: 0.013 * g, type: "highpass", freq: 8000 }); if (i % 4 === 0) tone(ctx, music, { t, dur: b * 2, freq: mtof([38, 38, 41, 36][Math.floor(i / 16) % 4]), type: "sawtooth", gain: 0.03 * g, cutoff: 500, release: 0.1 }); } };
  const engine = (t0, d, g = 1) => { tone(ctx, sfx, { t: t0, dur: d, freq: 70, glideTo: 140, type: "sawtooth", gain: 0.03 * g, cutoff: 600, attack: 0.1, release: 0.2 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, type: "lowpass", freq: 700, attack: 0.2, release: 0.3 }); };
  const wind = (t0, d) => hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05, type: "bandpass", freq: 700, q: 0.5, attack: 0.3, release: 0.4 });
  const siren = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.8) { tone(ctx, sfx, { t, dur: 0.4, freq: 760, type: "sawtooth", gain: 0.008 * g, cutoff: 2000, release: 0.05 }); tone(ctx, sfx, { t: t + 0.4, dur: 0.4, freq: 580, type: "sawtooth", gain: 0.008 * g, cutoff: 2000, release: 0.05 }); } };
  const squeal = (t, d = 0.8) => { tone(ctx, sfx, { t, dur: d, freq: 1900, glideTo: 1500, gain: 0.02, attack: 0.02, release: 0.2 }); hiss(ctx, sfx, { t, dur: d, gain: 0.04, type: "bandpass", freq: 3000, q: 3 }); };
  const h = shot("hook"), stt = shot("street"), ch = shot("chase"), sp = shot("stop"), tw = shot("twist"), c = shot("cta");
  // ===== hook: the chase at full tilt; the jingle sped up
  dnb(0.02, stt.t0, 1); wind(0, stt.t0); engine(0, stt.t0, 1.2); jingle(0.1, stt.t0, 0.11, 5, 1.1, "square"); siren(0.2, stt.t0, 0.8); impact(ctx, big, 0.02, 0.3);
  // ===== ten minutes ago: the calm jingle; the run; it takes off; the gas
  { jingle(stt.t0 + 0.3, wordT("n03", /^gas/i), 0.24, 0, 0.9); tone(ctx, sfx, { t: stt.t0, dur: stt.lead, freq: 2400, glideTo: 200, type: "sawtooth", gain: 0.015, cutoff: 4000, release: 0.1 }); for (let t = stt.t0 + stt.L("n02"); t < wordT("n03", /^grabbed/i); t += 0.22) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.02, type: "lowpass", freq: 800 });
    const tOff = wordT("n02", /^took/i); engine(tOff, 2.5, 0.6); const tGas = wordT("n03", /^gas/i); squeal(tGas, 1.0); impact(ctx, big, tGas, 0.35); engine(tGas, ch.t0 - tGas, 1.3); riser(ctx, sfx, tGas - 1.0, 1.0, 0.03); }
  // ===== the chase
  { dnb(ch.t0, sp.t0 + 0.4, 1); wind(ch.t0, sp.t0 - ch.t0); engine(ch.t0, sp.t0 - ch.t0, 1.2); jingle(ch.t0, sp.t0, 0.11, 5, 0.8, "square"); siren(ch.t0, wordT("n04", /^red/i) - ch.t0, 1.2);
    for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: ch.t0 + 1 + i * 0.7, dur: 0.3, freq: 330 + i * 30, type: "sawtooth", gain: 0.012, cutoff: 1500, release: 0.05 }); const tG = wordT("n04", /^green/i); whoosh(ctx, sfx, tG, 0.8, 0.07); impact(ctx, big, tG, 0.25); }
  // ===== the stop: screech; window; grandma; ding
  { squeal(sp.t0, 0.9); impact(ctx, big, sp.t0 + 0.8, 0.3); const tW = wordT("n06", /^window/i); hiss(ctx, sfx, { t: tW, dur: 0.6, gain: 0.03, freq: 800, freqTo: 2000, q: 2 }); const tG = wordT("n06", /^grandma/i); impact(ctx, big, tG, 0.2); chime(ctx, sfx, tG + 0.05, 0.035);
    jingle(tG + 0.6, tw.t0 + tw.lead, 0.26, 0, 0.6); pad(ctx, music, tG, tw.t0 - tG, [55, 60, 64, 67], { gain: 0.025, cutoff: 1400, attack: 0.4, release: 0.5, type: "triangle" }); }
  // ===== twist: FASTER: the engine roars, flames, the jingle races off
  { const tF = wordT("n08", /^faster/i); impact(ctx, big, tF + 0.3, 0.35); engine(tF + 0.3, 2.5, 1.5); squeal(tF + 0.3, 0.7); jingle(tF + 0.3, tF + 3.2, 0.09, 7, 1, "square"); dnb(tF + 0.3, c.t0, 0.8); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [43, 50, 55, 59], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [67, 71, 74, 79, 74].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void click; void h;
}
