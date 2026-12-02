// NO BOTTOM: an empty natatorium at midnight (the hum of the pool pump, water lapping at the gutters, a drip that
// echoes); the reel whirring, running out, then the rope snapping taut and the reel smashing into the water; the
// splash in; underwater: everything muffled, a low pressure drone that sinks with her, her bubbles, her heartbeat
// slowing; the lamps below clunking on one by one; a shimmering high tone from the surface below; through it: a
// rush and a gasp in open air. Thirty years later: birds in the broken roof, wind through it, the drip. Then the
// black water moves.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, braam, heartbeat, glitch, bird, groan, ping } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  // ---------------------------------------------------------------- sounds
  const hall = (t0, d, g = 1) => { if (d <= 0.05) return; tone(ctx, sfx, { t: t0, dur: d, freq: 58, gain: 0.006 * g, attack: 0.3, release: 0.3 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.006 * g, type: "lowpass", freq: 500, attack: 0.3, release: 0.3 });
    for (let t = t0 + 0.2; t < t0 + d; t += 0.35 + rnd() * 0.6) hiss(ctx, sfx, { t, dur: 0.25, gain: 0.006 * g, type: "bandpass", freq: 500 + rnd() * 600, q: 1.5, attack: 0.08, release: 0.15, pan: rnd() * 1.6 - 0.8 }); };   // water lapping
  const drip = (t, g = 1) => { tone(ctx, big, { t, dur: 0.12, freq: 1400, glideTo: 2200, gain: 0.03 * g, release: 0.1 }); };
  const under = (t0, d, depth = 0, g = 1) => { if (d <= 0.05) return; hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04 * g, type: "lowpass", freq: 260 - depth * 120, attack: 0.15, release: 0.3 }); tone(ctx, music, { t: t0, dur: d, freq: 41 - depth * 6, type: "sawtooth", gain: 0.018 * g, cutoff: 140, attack: 0.4, release: 0.4 }); };
  const bubbles = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.06 + rnd() * 0.25) tone(ctx, sfx, { t, dur: 0.05, freq: 500 + rnd() * 900, glideTo: 1400 + rnd() * 1200, gain: 0.012 * g, release: 0.04, pan: rnd() - 0.5 }); };
  const splash = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.7, gain: 0.2 * g, type: "bandpass", freq: 1800, freqTo: 600, q: 0.6, release: 0.5 }); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.12 * g, type: "lowpass", freq: 900 }); tone(ctx, sfx, { t, dur: 0.3, freq: 120, glideTo: 50, gain: 0.12 * g }); for (let k = 0; k < 14; k++) hiss(ctx, sfx, { t: t + 0.15 + rnd() * 0.8, dur: 0.05, gain: 0.03 * g, type: "bandpass", freq: 2000 + rnd() * 3000, q: 3, pan: rnd() * 2 - 1 }); };
  const clunk = (t, g = 1) => { tone(ctx, big, { t, dur: 0.5, freq: 70, glideTo: 45, gain: 0.07 * g, release: 0.4 }); click(ctx, sfx, t, 0.05 * g); tone(ctx, music, { t: t + 0.03, dur: 1.8, freq: 52, gain: 0.01 * g, release: 1.5 }); };
  const note = (t, m, d = 2.5, g = 1) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: 0.012 * g, attack: 0.1, release: d * 0.8 }); tone(ctx, music, { t, dur: d, freq: mtof(m) * 1.006, gain: 0.008 * g, attack: 0.1, release: d * 0.8 }); };

  // ===== tonight, above the water: the hall
  hall(0.0, 0.05); for (const id of ["rope", "maya"]) { const s = S[id]; hall(s.t0, s.dur, 1); }
  // ===== the hook: already under, falling down the shaft
  { const s = S.hook; under(0, s.dur + 0.1, 0.2, 1.1); bubbles(0.05, s.dur * 0.7, 0.8); impact(ctx, big, 0.05, 0.3); tone(ctx, music, { t: 0.3, dur: s.dur, freq: mtof(26), type: "sawtooth", gain: 0.03, cutoff: 160, attack: 0.5, release: 0.3 }); braam(ctx, big, wordT("h01", /^bottom/i), 26, 0.18); }
  // ===== the rope: the reel whirring out, running out... then yanked: it smashes into the water
  { const s = S.rope, tP = wordT("h03", /^pulled/i), tN = wordT("h02", /^never/i);
    for (let t = s.t0, k = 0; t < tP; k++) { click(ctx, sfx, t, 0.03); t += Math.max(0.025, 0.12 - k * 0.004); }
    tone(ctx, sfx, { t: s.t0, dur: tP - s.t0, freq: 90, glideTo: 220, type: "sawtooth", gain: 0.012, cutoff: 900, attack: 0.3, release: 0.05 });
    note(tN + 0.5, 71, 2.5, 0.8); music.gain.setTargetAtTime(0.05, tP - 0.4, 0.05); music.gain.setTargetAtTime(0.55, tP + 0.1, 0.05);
    tone(ctx, sfx, { t: tP, dur: 0.25, freq: 340, glideTo: 90, type: "sawtooth", gain: 0.06, cutoff: 2000 }); impact(ctx, big, tP, 0.55); braam(ctx, big, tP + 0.02, 28, 0.25); hiss(ctx, sfx, { t: tP, dur: 0.15, gain: 0.15, type: "highpass", freq: 2500 });
    splash(tP + 0.32, 1.2); }
  // ===== Maya at the edge; in
  { const s = S.maya, tD = wordT("n02", /^down/i); pad(ctx, music, s.t0, s.dur, [38, 45, 50, 53], { gain: 0.02, cutoff: 700, attack: 1.2, release: 0.6, type: "triangle" }); for (let t = s.t0 + 0.5; t < tD; t += 1.9) drip(t, 0.6);
    splash(tD - 0.15, 1); under(tD, s.t1 - tD, 0.1); bubbles(tD, 1.2, 1.3); }
  // ===== down: the shaft
  const deep = ["descend", "ladder", "halfway", "lights", "hands", "knot", "lookdown", "surface"];
  deep.forEach((id, i) => { const s = S[id]; if (!s) return; under(s.t0, s.dur + 0.05, Math.min(1, 0.2 + i * 0.12)); bubbles(s.t0, s.dur, 0.5); });
  { let t = S.descend.t0; for (let k = 0; t < S.surface.t1; k++) { heartbeat(ctx, sfx, t, 0.22 + k * 0.006); t += Math.min(1.25, 0.8 + k * 0.012); } }   // her heart, slowing to save air
  { for (const re of [/^ten/i, /^twenty/i]) note(wordT("n03", re), 76, 1.2, 0.6); note(wordT("n03", /^going/i), 71, 2.5, 0.7); }
  { tone(ctx, music, { t: wordT("n04", /^down/i), dur: 3, freq: mtof(47), glideTo: mtof(46), gain: 0.012, attack: 0.2, release: 2 }); }
  { const t6 = line("n06").t; impact(ctx, big, t6, 0.3); braam(ctx, big, t6 + 0.02, 26, 0.16); note(t6, 75, 3, 1); }
  { const s = S.lights; for (let k = 0; k < 10; k++) clunk(s.t0 + 0.6 + k * (s.dur - 0.8) / 10, 1 - k * 0.07); pad(ctx, music, s.t0, S.hands.t1 - s.t0, [33, 40, 44, 51], { gain: 0.022, cutoff: 600, attack: 1, release: 0.6, type: "sawtooth" }); }
  { const tA = wordT("n08", /^all/i); groan(ctx, big, tA, 2.2, 0.12); note(tA, 80, 2.5, 0.8); }
  { const tP = wordT("n09", /^perfect/i); impact(ctx, big, tP, 0.25); tone(ctx, music, { t: tP, dur: 3, freq: mtof(81), glideTo: mtof(80), gain: 0.012, release: 2.5 }); }
  { const s = S.lookdown; bubbles(s.t0, 1.2, 1.6); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(28), type: "sawtooth", gain: 0.025, cutoff: 200, cutoffTo: 500, attack: 1, release: 0.3 }); }
  { const s = S.surface; for (const m of [88, 92, 95]) tone(ctx, music, { t: s.t0 + 0.3, dur: S.through.t1 - s.t0, freq: mtof(m), gain: 0.004, attack: 1.5, release: 0.2, detune: rnd() * 8 }); }
  // ===== through: a rush, the world turns over; up into air: a gasp
  { const s = S.through; riser(ctx, sfx, s.t0, s.dur, 0.12); whoosh(ctx, sfx, s.t1 - 0.6, 0.6, 0.2); music.gain.setTargetAtTime(0.0, s.t1 - 0.05, 0.02); music.gain.setTargetAtTime(0.55, S.up.t0 + 0.6, 0.4);
    const u = S.up.t0; splash(u + 0.1, 0.8); hiss(ctx, sfx, { t: u + 0.15, dur: 0.5, gain: 0.08, type: "bandpass", freq: 1200, freqTo: 2400, q: 0.8, attack: 0.05, release: 0.3 }); tone(ctx, sfx, { t: u + 0.18, dur: 0.35, freq: 420, glideTo: 520, type: "sawtooth", gain: 0.006, cutoff: 2000, attack: 0.03 }); }   // the gasp
  // ===== thirty years on: wind in the broken roof, birds, the drip; strings
  const ruin = ["up", "ruin", "poster", "maya2", "ripple", "prints"];
  ruin.forEach((id) => { const s = S[id]; if (!s) return; hiss(ctx, sfx, { t: s.t0, dur: s.dur + 0.05, gain: 0.02, type: "lowpass", freq: 420, attack: 0.3, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.006, type: "bandpass", freq: 1400, freqTo: 2000, q: 0.5, attack: 0.6, release: 0.5 }); });
  for (let t = S.up.t0 + 1; t < S.poster.t1; t += 1.2 + rnd() * 1.8) bird(ctx, sfx, t, 0.016);
  for (let t = S.up.t0 + 0.8; t < S.prints.t1; t += 2.3) drip(t, 0.5);
  { const s = S.ruin; pad(ctx, music, s.t0, S.poster.t1 - s.t0, [40, 47, 52, 56], { gain: 0.025, cutoff: 900, attack: 1.5, release: 1, type: "triangle" }); note(wordT("n15", /^square/i), 79, 3, 0.9); }
  { const s = S.poster, t17 = line("n17").t; impact(ctx, big, t17 + 0.3, 0.35); braam(ctx, big, t17 + 0.35, 28, 0.2); piano(ctx, music, t17 + 0.4, 64, 0.06, 3); piano(ctx, music, t17 + 0.9, 63, 0.05, 3); }
  { const s = S.maya2; for (let t = s.t0; t < S.ripple.t1; t += 0.9) heartbeat(ctx, sfx, t, 0.3); piano(ctx, music, s.t0 + 0.3, 57, 0.045, 3); }
  // ===== behind her, the water moves... something came up with her
  { const tM = wordT("n19", /^moved/i); music.gain.setTargetAtTime(0.0, tM - 0.6, 0.06); music.gain.setTargetAtTime(0.55, tM + 0.15, 0.04);
    hiss(ctx, sfx, { t: tM - 0.3, dur: 1.4, gain: 0.05, type: "lowpass", freq: 300, attack: 0.3, release: 0.8 }); tone(ctx, sfx, { t: tM - 0.2, dur: 1.4, freq: 70, glideTo: 46, gain: 0.08, release: 1 }); braam(ctx, big, tM, 26, 0.24); impact(ctx, big, tM + 0.02, 0.4);
    const s = S.prints; for (let i = 0; i < 14; i++) { const t = s.t0 + 0.35 + i * 0.36; hiss(ctx, sfx, { t, dur: 0.12, gain: 0.05, type: "bandpass", freq: 900, q: 1.2 }); tone(ctx, sfx, { t, dur: 0.1, freq: 85, glideTo: 50, gain: 0.05 }); }   // wet, bare steps on tile
    tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(85), glideTo: mtof(86), gain: 0.007, attack: 0.6, release: 0.5 }); }
  // ===== CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.03, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
