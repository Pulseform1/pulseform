// LAST AXE: a stomping lumberjack-fair hoedown at 132 bpm in G (a foot-stomp kick and handclaps, a shaker, a plucked
// banjo roll, an oom-pah bass and a sawtooth fiddle tune), with the game's own sounds on top (axe-spin.js): the throw
// (a triangle blip, 500 Hz), the thunk when an axe sticks (140 Hz square and a woody knock), the CLOSE CALL ping (1400 Hz
// square), the stage-clear chime (C major arpeggio from 523 Hz) with the crack of the log breaking, and the low blip of
// an empty FOCUS meter (220 Hz sine). The cold open slams to silence on the freeze; a tape rewind; FOCUS and the slow
// motion drop the band away under a low drone and a heartbeat; the last axe is the big hit.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 132, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (G major: G C G D; the boss: Em C D Em)
  let MINOR = [];   // [t0, t1] spans in the minor
  const minorAt = (t) => MINOR.some(([a, c]) => t >= a && t < c);
  const chordAt = (t) => { const i = Math.floor(Math.max(0, t) / (b * 4)) % 4; return minorAt(t) ? [[40, 0, 3, 7], [36, 0, 4, 7], [38, 0, 4, 7], [40, 0, 3, 7]][i] : [[43, 0, 4, 7], [36, 0, 4, 7], [43, 0, 4, 7], [38, 0, 4, 7]][i]; };
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.18, freq: mtof(m), type: "triangle", gain: 0.03 * g, attack: 0.002, release: 0.14 }); tone(ctx, music, { t, dur: 0.08, freq: mtof(m + 12), type: "square", gain: 0.006 * g, attack: 0.001, release: 0.06, cutoff: 3000 }); };
  const banjo = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const [r, ...q] = chordAt(t), pat = [0, 1, 2, 0, 1, 2, 0, 1][i % 8]; pluck(t, r + 24 + q[pat] + (i % 8 === 7 ? 12 : 0), g * (i % 4 === 0 ? 1.2 : 0.85)); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.04; t += b, i++) { const [r, , , f5] = chordAt(t); tone(ctx, music, { t, dur: b * 0.6, freq: mtof(r + (i % 2 ? f5 : 0)), type: "triangle", gain: 0.09 * g, attack: 0.004, release: 0.12 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 4;
      if (k === 0) kick(ctx, music, t, 0.4 * g); if (k === 2 && full) { clap(ctx, music, t, 0.1 * g); snare(ctx, music, t, 0.06 * g); } hat(ctx, music, t, (i % 2 ? 0.012 : 0.02) * g); } };
  const TUNE = [[67, 0.5], [71, 0.5], [74, 1], [72, 0.5], [71, 0.5], [69, 1], [67, 0.5], [69, 0.5], [71, 0.5], [72, 0.5], [74, 1.5], [-1, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 1], [66, 1], [67, 2]];
  const fiddle = (t0, t1, g = 1) => { let t = Math.ceil(t0 / (b * 4)) * b * 4, i = 0; if (t - t0 > b * 2) t -= b * 4; while (t < t1 - 0.1) { const [m0, d] = TUNE[i % TUNE.length], m = minorAt(t) && (m0 % 12 === 11) ? m0 - 1 : m0, len = Math.min(d * b, t1 - t); if (m > 0 && t >= t0) {
      tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m), type: "sawtooth", gain: 0.016 * g, attack: 0.03, release: 0.08, cutoff: 3000, vibrato: 6, vibratoDepth: 9 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { if (t1 <= t0) return; banjo(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) fiddle(t0, t1, g); };
  const stab = (t, g = 1) => [55, 62, 67, 71].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2600, attack: 0.005, release: 0.35 }));
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(67), glideTo: mtof(43), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const drone = (t, d, g = 1) => { tone(ctx, music, { t, dur: d, freq: mtof(31), type: "sawtooth", gain: 0.05 * g, cutoff: 280, attack: 0.25, release: 0.3 }); pad(ctx, music, t, d, [55, 62, 67], { gain: 0.016 * g, cutoff: 1200, attack: 0.4, release: 0.4 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const ding = (t, m = 84, g = 1) => { tone(ctx, sfx, { t, dur: 0.4, freq: mtof(m), type: "square", gain: 0.03 * g, attack: 0.002, release: 0.3, cutoff: 4000 }); tone(ctx, sfx, { t, dur: 0.6, freq: mtof(m + 12), type: "sine", gain: 0.03 * g, release: 0.5 }); };

  // ---------------------------------------------------------------- the game's sounds (slow = how fast the game time runs here)
  const sThrow = (t, sl = 1) => { const s = Math.max(0.35, Math.min(1, sl)); tone(ctx, sfx, { t, dur: 0.08 / s, freq: 500 * s, glideTo: 800 * s, type: "triangle", gain: 0.06, release: 0.05 }); whoosh(ctx, sfx, t - 0.03, 0.22 / s, 0.14); };
  const sStick = (t, sl = 1) => { const s = Math.max(0.35, Math.min(1, sl)); tone(ctx, sfx, { t, dur: 0.12 / s, freq: 140 * s, glideTo: 90 * s, type: "square", gain: 0.1, cutoff: 900, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.08 / s, gain: 0.16, type: "lowpass", freq: 400 }); click(ctx, sfx, t, 0.25); tone(ctx, sfx, { t, dur: 0.1, freq: 320 * s, glideTo: 200 * s, type: "triangle", gain: 0.08, release: 0.08 }); };
  const sClose = (t, n = 1) => { tone(ctx, sfx, { t, dur: 0.06, freq: 1400, type: "square", gain: 0.05, release: 0.04 }); for (let i = 0; i < Math.min(5, n); i++) tone(ctx, sfx, { t: t + 0.06 + i * 0.05, dur: 0.12, freq: mtof(84 + [0, 4, 7, 12, 16][i]), type: "square", gain: 0.03, release: 0.08, cutoff: 5000 }); };
  const sApple = (t) => { hiss(ctx, sfx, { t, dur: 0.15, gain: 0.12, freq: 2200, freqTo: 900, q: 0.8 }); tone(ctx, sfx, { t, dur: 0.2, freq: 900, glideTo: 1500, type: "sine", gain: 0.04, release: 0.15 }); [76, 79, 84].forEach((m, i) => tone(ctx, sfx, { t: t + 0.08 + i * 0.06, dur: 0.18, freq: mtof(m), type: "sine", gain: 0.035, release: 0.14 })); };
  const sClear = (t, boss) => { [0, 4, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.5, freq: 523.25 * Math.pow(2, d / 12), type: "square", gain: 0.035, attack: 0.003, release: 0.3, cutoff: 5000 })); hiss(ctx, sfx, { t, dur: 0.4, gain: 0.18, type: "lowpass", freq: 300 }); impact(ctx, big, t, boss ? 0.5 : 0.25); for (let i = 0; i < 10; i++) click(ctx, sfx, t + rnd() * 0.25, 0.15); };
  const sEmpty = (t) => tone(ctx, sfx, { t, dur: 0.1, freq: 220, type: "sine", gain: 0.06, release: 0.06 });
  for (const e of tl.axeEvents || []) { if (e.k === "throw") sThrow(e.t, e.slow); if (e.k === "stick") { sStick(e.t, e.slow); if (e.close) sClose(e.t + 0.02, e.closeN); if (e.apple) sApple(e.t + 0.01); } if (e.k === "clear") sClear(e.t, e.boss); }

  // ===== cold open: the band, then the freeze: a hit, silence but a low hum and a heartbeat
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.12; MINOR.push([s.t0, fz]); band(s.t0, fz, 0.9); riser(ctx, music, s.t0, fz - s.t0, 0.05); heartbeat(ctx, sfx, s.t0 + 0.5, 0.3); heartbeat(ctx, sfx, s.t0 + 1.4, 0.3);
    impact(ctx, big, fz, 0.5); drone(fz, s.t1 - fz); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 }); heartbeat(ctx, sfx, fz + 0.5, 0.4); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the fair: the hoedown kicks in
  { const s = S("fair"); band(s.t0, s.t1, 1); stab(wordT("s1", /^axe/i), 1.2); stab(wordT("s1", /^spinning/i), 0.8); cheer(s.t0 + 0.5, 2, 0.6); }
  { const s = S("magnus"); band(s.t0, s.t1, 0.8); chime(ctx, sfx, wordT("s3", /^royal/i), 0.06); tone(ctx, sfx, { t: wordT("s3", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const s = S("tilly"); banjo(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.6); drums(s.t0, s.t1, 0.4, false); tone(ctx, sfx, { t: wordT("s4", /^free/i), dur: 0.25, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.15 }); }
  { const s = S("clear"); band(s.t0, s.t1, 1); }
  { const s = S("board1"); band(s.t0, s.t1, 1); cheer(wordT("s6", /^forty/i) - 0.2, s.t1 - wordT("s6", /^forty/i) + 0.6, 1.1); stab(wordT("s6", /^forty/i), 1); }
  // ===== stage three: the band; on "backwards" it grinds to a stop and spins back up
  { const s = S("spin"), wb = wordT("s7", /^backwards/i) - 0.15; band(s.t0, wb, 1); tapeStop(wb, 0.35); tone(ctx, sfx, { t: wb, dur: 0.6, freq: 300, glideTo: 90, type: "sawtooth", gain: 0.04, cutoff: 1200, release: 0.2 }); whoosh(ctx, sfx, wb + 0.3, 0.6, 0.15); band(wb + 0.45, s.t1, 1, false); }
  // ===== FOCUS: the band drops low and far; a soft pad, a heartbeat; back on the throw
  { const s = S("focus"), he = wordT("s8", /^held/i); band(s.t0, he, 0.8, false); drone(he, s.t1 - he, 0.8); for (let t = he + 0.2; t < s.t1 - 0.3; t += 0.7) heartbeat(ctx, sfx, t, 0.25); bass(he, s.t1, 0.35); }
  // ===== close calls
  { const s = S("close"); band(s.t0, s.t1, 0.9); }
  { const s = S("combo"); band(s.t0, s.t1, 1.1); [/^close/i, /^three/i].forEach((re, i) => whoosh(ctx, sfx, wordT("s10", re) - (i ? 0.6 : 0.35), 0.3, 0.16, i % 2 ? 0.5 : -0.5)); }
  // ===== the boss log: the band goes minor, a braam
  { const s0 = S("boss").t0, s1 = S("need").t1; MINOR.push([s0, s1]); }
  { const s = S("boss"); band(s.t0, s.t1, 1.05); braam(ctx, big, wordT("s11", /^boss/i), 40, 0.12); }
  if (S("apple")) { const s = S("apple"), dr = wordT("s12", /^dry/i), sl = wordT("s12", /^sliced/i); drums(s.t0, dr, 0.6, false); bass(s.t0, s.t1, 0.7); sEmpty(dr - 0.25); sEmpty(dr + 0.05); banjo(sl, s.t1, 1); drums(sl, s.t1, 1); }
  { const s = S("need"); bass(s.t0, s.t1, 0.7); for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.2); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the aim and the slow motion: everything drops into a deep drone and a slow heartbeat
  { const s = S("aim"), s2 = S("slowmo"), go = wordT("s15", /^let/i); tapeStop(s.t0, 0.5); drone(s.t0, go - s.t0 + 0.4, 1.1); for (let t = s.t0 + 0.3; t < go - 0.2; t += 0.75) heartbeat(ctx, sfx, t, 0.35);
    hiss(ctx, sfx, { t: s.t0, dur: go - s.t0, gain: 0.025, type: "lowpass", freq: 400, attack: 0.4 }); riser(ctx, music, s2.t0, go - s2.t0, 0.06); whoosh(ctx, sfx, go - 0.05, 0.7, 0.22); }
  // ===== the hit: everything back at once
  { const s = S("tally"), t1 = s.t0 + s.lead; impact(ctx, big, s.t0 + 0.05, 0.6); stab(s.t0 + 0.05, 1.4); band(s.t0 + 0.1, t1, 1.2); cheer(s.t0 + 0.2, s.lead + 1.5, 1.3); }
  { const s = S("tally"); band(s.t0 + s.lead, s.t1, 1.15); [/^stick/i, /^close/i, /^boss/i].forEach((re, i) => ding(wordT("s17", re), [79, 83, 86][i], i === 2 ? 1.5 : 1)); stab(wordT("s17", /^five/i), 1.3); }
  { const s = S("win"), wi = wordT("s18", /^wins/i); band(s.t0, s.t1, 1.2); stab(wi, 1.4); cheer(s.t0, s.dur + 0.5, 1.3); [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: wi + i * 0.07, dur: 0.5, freq: mtof(72 + d), type: "square", gain: 0.03, attack: 0.003, release: 0.3 })); }
  // ===== lessons: the band lighter; a sad little trombone slide for Magnus
  { const s = S("lessons"); banjo(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); drums(s.t0, s.t1, 0.5, false); const tn = wordT("s19", /^ten/i);
    [[62, 0], [61, 0.3], [60, 0.6], [59, 0.9]].forEach(([m, d], i) => tone(ctx, sfx, { t: tn + 0.3 + d, dur: i === 3 ? 0.9 : 0.3, freq: mtof(m - 12), glideTo: i === 3 ? mtof(m - 13) : 0, type: "sawtooth", gain: 0.035, cutoff: 900, attack: 0.03, release: 0.15, vibrato: i === 3 ? 7 : 0, vibratoDepth: i === 3 ? 12 : 0 })); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
