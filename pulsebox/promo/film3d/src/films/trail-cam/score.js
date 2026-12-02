// TRAIL CAM: cold wind through pines (no insects: it's late November), a branch creaking, an owl far off; the click
// of a trail camera's shutter and the tiny whine of its flash charging, every photo; the hook scrubbing through 400 of
// them in a rattle of clicks; birds and a ratchet strap by day; a cabin's quiet (lantern hiss, the laptop's fan,
// keys); a low drone that tightens photo by photo; heavy, slow steps on dead leaves when it walks off with the camera;
// the laptop's two-note chime; a chair creak as he turns; then 402, and the loudest sting in the film.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, braam, heartbeat, glitch, screech, bird, groan } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  // ---------------------------------------------------------------- sounds
  const wind = (t0, d, g = 1) => { if (d <= 0.05) return; hiss(ctx, sfx, { t: t0, dur: d, gain: 0.035 * g, type: "lowpass", freq: 380, attack: 0.4, release: 0.4 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.012 * g, type: "bandpass", freq: 900, freqTo: 1500, q: 0.4, attack: 1, release: 0.6 }); };
  const creak = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.9, freq: 210 + rnd() * 60, glideTo: 170, type: "sawtooth", gain: 0.006 * g, cutoff: 900, q: 6, attack: 0.15, release: 0.4 }); };
  const owl = (t, g = 1) => { for (const [d, f] of [[0, 380], [0.45, 360], [0.62, 360]]) tone(ctx, sfx, { t: t + d, dur: 0.28, freq: f, glideTo: f * 0.94, gain: 0.012 * g, attack: 0.05, release: 0.2, pan: -0.6 }); };
  const shutter = (t, g = 1) => { click(ctx, sfx, t, 0.16 * g); tone(ctx, sfx, { t: t + 0.012, dur: 0.03, freq: 2600, type: "square", gain: 0.01 * g, release: 0.02 }); tone(ctx, sfx, { t: t + 0.05, dur: 0.5, freq: 6800, glideTo: 9500, gain: 0.0025 * g, attack: 0.05, release: 0.3 }); };
  const leafStep = (t, g = 1, heavy = false) => { hiss(ctx, sfx, { t, dur: 0.16, gain: 0.05 * g, type: "bandpass", freq: 2400, q: 0.6, release: 0.1 }); hiss(ctx, sfx, { t: t + 0.03, dur: 0.12, gain: 0.03 * g, type: "highpass", freq: 4500 }); tone(ctx, sfx, { t, dur: heavy ? 0.22 : 0.08, freq: heavy ? 70 : 110, glideTo: 45, gain: (heavy ? 0.1 : 0.04) * g }); };
  const drone = (t0, d, root = 31, g = 1, open = 0) => { if (d <= 0.1) return; for (const [m, k] of [[root, 1], [root + 7, 0.5], [root + 12 + open, 0.35]]) tone(ctx, music, { t: t0, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.02 * g * k, cutoff: 240, cutoffTo: 420, attack: Math.min(2.5, d * 0.4), release: Math.min(1.5, d * 0.3), detune: rnd() * 10 }); };
  const keys = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.09 + rnd() * 0.16) click(ctx, sfx, t, 0.035 * g * (0.6 + rnd() * 0.4)); };
  const chime = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: mtof(83), gain: 0.05, release: 0.45 }); tone(ctx, sfx, { t: t + 0.16, dur: 0.8, freq: mtof(88), gain: 0.05, release: 0.75 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.5 * g); braam(ctx, big, t, 31, 0.25 * g); screech(ctx, sfx, t, 1.3, 0.24 * g); hiss(ctx, sfx, { t, dur: 1.0, gain: 0.14 * g, type: "bandpass", freq: 2000, freqTo: 500, q: 0.8, release: 0.7 }); for (const m of [61, 62, 66, 67]) tone(ctx, sfx, { t, dur: 1.4, freq: mtof(m), type: "sawtooth", gain: 0.03 * g, cutoff: 3200, release: 1.2, detune: rnd() * 40 }); };
  const note = (t, m, d = 2.5, g = 1) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: 0.012 * g, attack: 0.08, release: d * 0.8 }); tone(ctx, music, { t, dur: d, freq: mtof(m) * 1.007, gain: 0.008 * g, attack: 0.08, release: d * 0.8 }); };

  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const photoShots = ["p1", "p40", "p90", "p150", "p200", "p201", "pwalk", "pwindow", "p400"];
  // ===== under everything: wind (the forest) or the cabin's quiet
  for (const s of tl.shots) {
    if (s.id === "cta") continue;
    const inside = ["laptop", "laptop2"].includes(s.id);
    if (inside) { hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.008, type: "lowpass", freq: 260 }); tone(ctx, sfx, { t: s.t0, dur: s.dur, freq: 118, gain: 0.0025, attack: 0.2, release: 0.2 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.004, type: "highpass", freq: 7000 }); }   // the room, the lantern's hiss, the fan
    else wind(s.t0, s.dur + 0.05, s.id === "strap" || s.id === "tree" ? 0.8 : 1);
  }
  // ===== the hook: 400 photos rattling past; photo 1 a deer; photo 400... inside his house
  { const s = S.hook, tF = wordT("h02", /^first/i), tL = wordT("h02", /^last/i);
    for (let t = s.t0 + 0.05, k = 0; t < tF - 0.1; k++) { shutter(t, 0.7); t += Math.max(0.045, 0.32 * Math.pow(0.86, k)); }
    drone(0, S.strap.t0, 31, 0.9); shutter(tF - 0.05, 1.2); note(tF, 76, 2); shutter(tL - 0.05, 1.3); impact(ctx, big, tL, 0.4); braam(ctx, big, tL + 0.05, 31, 0.16); note(tL, 75, 3, 1.2); }
  // ===== day: birds, a ratchet strap; his footsteps off down the trail
  { const s = S.strap; for (let t = s.t0 + 0.4; t < s.t1; t += 1.1 + rnd() * 1.6) bird(ctx, sfx, t, 0.02);
    const half = s.t0 + s.dur * 0.55; for (let k = 0; k < 6; k++) { click(ctx, sfx, s.t0 + 0.6 + k * 0.17, 0.06); hiss(ctx, sfx, { t: s.t0 + 0.6 + k * 0.17, dur: 0.08, gain: 0.02, type: "bandpass", freq: 3000, q: 2 }); }   // the strap, ratcheted tight
    for (let t = half, k = 0; t < s.t1; t += 0.55, k++) leafStep(t, 0.7 * Math.pow(0.9, k));
    pad(ctx, music, s.t0, s.dur + 0.4, [43, 50, 55, 59], { gain: 0.018, cutoff: 900, attack: 1.2, release: 1, type: "triangle" }); }
  // ===== the cabin: the card clicks in; 400 items
  { const s = S.laptop; click(ctx, sfx, s.t0 + 0.35, 0.12); tone(ctx, sfx, { t: s.t0 + 0.4, dur: 0.12, freq: mtof(79), gain: 0.02, release: 0.1 }); keys(s.t0 + 0.8, s.t1 - 0.2, 0.8); drone(s.t0, s.dur + 0.5, 30, 0.6); }
  // ===== the photos: a click each, the drone tightening; 150 (looking right at the camera) and 201 (taken from somewhere else) hit
  photoShots.forEach((id, i) => { const s = S[id]; if (!s) return; shutter(s.t0, 1); drone(s.t0, s.dur + 0.2, 31 + (i > 3 ? 1 : 0), 0.7 + i * 0.07, i > 5 ? 1 : 0); });
  { const s = S.p40; note(wordT("n04", /^tall/i), 79, 2, 0.8); }
  { const s = S.p90; for (let t = s.t0 + 0.3; t < s.t1; t += 0.85) heartbeat(ctx, sfx, t, 0.35); }
  { const s = S.p150, tR = wordT("n06", /^right/i); impact(ctx, big, s.t0 + 0.02, 0.3); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(84), glideTo: mtof(85), gain: 0.008, attack: 0.3, release: 0.6 }); for (let t = s.t0 + 0.2; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.45); braam(ctx, big, tR, 31, 0.12); }
  { const s = S.p200; tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(43), gain: 0.012, release: 1 }); }   // nothing: just the wind
  { const s = S.p201, tT = wordT("n09", /^taken/i); braam(ctx, big, s.t0 + 0.05, 30, 0.18); shutter(tT - 0.15, 1); impact(ctx, big, tT - 0.1, 0.25); tone(ctx, music, { t: tT, dur: 3, freq: mtof(80), glideTo: mtof(79), gain: 0.012, release: 2.5 }); }
  // ===== it walks off with the camera, still shooting: slow, heavy steps in the leaves
  { const s = S.pwalk; for (let t = s.t0 + 0.2, k = 0; t < S.pwindow.t1; t += 0.95, k++) leafStep(t, 0.9, true);
    for (const re of [/^road/i, /^cabin/i]) shutter(wordT("n11", re) - 0.1, 1); creak(s.t0 + 1.2, 1); owl(s.t0 + 2.4, 0.7); }
  { const s = S.pwindow; tone(ctx, sfx, { t: s.t0 + 0.4, dur: 0.12, freq: 1900, gain: 0.004 }); groan(ctx, big, s.t0 + 0.2, 2, 0.12); }
  { const s = S.p400, tB = wordT("n13", /^bed/i); impact(ctx, big, s.t0 + 0.02, 0.35); for (let t = s.t0; t < s.t1; t += 1.7) { hiss(ctx, sfx, { t, dur: 0.9, gain: 0.012, type: "lowpass", freq: 600, attack: 0.4, release: 0.4 }); }   // he breathes, asleep
    tone(ctx, music, { t: s.t0, dur: s.dur + 0.6, freq: mtof(87), glideTo: mtof(88), gain: 0.008, attack: 0.5, release: 0.8 }); braam(ctx, big, tB, 30, 0.15); }
  // ===== morning: birds again; the camera, strapped back on its tree
  { const s = S.tree; for (let t = s.t0 + 0.3; t < s.t1; t += 0.9 + rnd() * 1.4) bird(ctx, sfx, t, 0.018); pad(ctx, music, s.t0, s.dur + 0.4, [40, 47, 52, 55], { gain: 0.02, cutoff: 700, attack: 1.5, release: 1, type: "sawtooth" }); note(wordT("n15", /^left/i), 71, 3, 0.8); }
  // ===== that night: the chime. A new photo.
  { const s = S.laptop2, tB = wordT("n16", /^beeped/i); keys(s.t0 + 0.2, tB - 0.3, 0.7); chime(tB); drone(tB + 0.3, S.p401.t1 - tB, 30, 0.9);
    tone(ctx, music, { t: wordT("n17", /^new/i), dur: 4, freq: mtof(81), glideTo: mtof(82), gain: 0.01, attack: 0.3, release: 0.2 }); }
  // ===== 401: right now; from inside the room. He turns. 402.
  { const s = S.p401, l19 = line("n19"), scare = l19.t + l19.edur + 1.35; shutter(s.t0, 1.2); impact(ctx, big, s.t0 + 0.02, 0.3);
    for (let t = s.t0 + 0.3, k = 0; t < scare - 0.1; t += Math.max(0.42, 0.8 - k * 0.04), k++) heartbeat(ctx, sfx, t, 0.4 + k * 0.02);
    tone(ctx, sfx, { t: l19.t + l19.edur + 0.35, dur: 0.9, freq: 160, glideTo: 120, type: "sawtooth", gain: 0.012, cutoff: 700, q: 8, attack: 0.2, release: 0.3 });   // the chair creaks as he turns
    tone(ctx, music, { t: l19.t + l19.edur, dur: 1.35, freq: mtof(28), type: "sawtooth", gain: 0.035, cutoff: 200, cutoffTo: 1100, attack: 1.2, release: 0.02 });
    music.gain.setTargetAtTime(0.0, scare - 0.25, 0.04); music.gain.setTargetAtTime(0.55, scare + 0.05, 0.02);   // a breath of silence
    shutter(scare - 0.02, 2); sting(scare, 2.8); impact(ctx, big, scare + 0.02, 0.7); for (let k = 0; k < 3; k++) hiss(ctx, sfx, { t: scare + k * 0.05, dur: 0.5, gain: 0.2, type: "bandpass", freq: 900 + k * 700, q: 0.7, release: 0.4 }); }
  // ===== after: the forest at night; the camera, still shooting
  { const s = S.after; for (let t = s.t0 + 1.6; t < s.t1 - 0.2; t += 1 / 0.7) shutter(t, 0.8); drone(s.t0 + 1, s.dur, 30, 0.7); creak(s.t0 + 2.5, 1.2); owl(s.t0 + 4.2, 0.6); }
  // ===== CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.03, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
