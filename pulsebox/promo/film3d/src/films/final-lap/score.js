// FINAL LAP: a driving synth-rock race cue at 150 bpm in E minor (punchy kick and snare, a gated bass, a square-wave arp and
// a bright saw lead), with the karts on top: engines that buzz up with speed (the game's own engine sound is a sawtooth
// at 60 + speed / 4), its drift beeps as the sparks change colour (600 + 300 per level), the turbo whoosh on release, the
// boost-pad zap, the countdown beeps (440, then 880 for GO), the slipstream swish, the finishing chime. The cold open
// slams to silence on the freeze; a tape rewind; the slow motion drops everything an octave into a deep drone with a
// heartbeat; ULTRA TURBO is the big hit; the photo flash is a camera shutter; a kettle whistle for the purple face.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat, screech } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 150, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (E minor: Em C G D)
  const ROOT = [40, 36, 43, 38], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.16, freq: mtof(m), type: "square", gain: 0.016 * g, attack: 0.002, release: 0.12, cutoff: 3200, cutoffTo: 900 }); };
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8]; pluck(t, ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ROOT[c] + (i % 4 === 3 ? 12 : 0)), type: "sawtooth", gain: 0.055 * g, cutoff: 700, cutoffTo: 300, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || (full && (k === 4 || k === 6))) kick(ctx, music, t, 0.34 * g); if (k === 2 || k === 6) { snare(ctx, music, t, 0.14 * g); } hat(ctx, music, t, (k % 2 ? 0.02 : 0.012) * g); hat(ctx, music, t + b / 4, 0.008 * g); } };
  const LEAD = [[76, 1], [79, 0.5], [83, 1], [81, 0.5], [79, 0.5], [78, 0.5], [76, 1.5], [-1, 0.5], [74, 0.5], [76, 0.5], [79, 1], [78, 1], [74, 0.5], [76, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.018 * g, attack: 0.01, release: 0.06, cutoff: 3400, vibrato: 6, vibratoDepth: 6 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "square", gain: 0.008 * g, attack: 0.01, release: 0.06, cutoff: 2000 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [52, 59, 64, 67].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.024 * g, cutoff: 2800, attack: 0.005, release: 0.35 }));

  // ---------------------------------------------------------------- the karts (the game's own sounds where it has them)
  const engine = (t0, t1, f0, f1, g = 1, pan = 0) => { for (let t = t0; t < t1 - 0.02; t += 0.12) { const k = (t - t0) / Math.max(0.01, t1 - t0), f = f0 + (f1 - f0) * k;
      tone(ctx, sfx, { t, dur: 0.14, freq: f, type: "sawtooth", gain: 0.022 * g, cutoff: 900 + f * 3, attack: 0.01, release: 0.04, pan }); tone(ctx, sfx, { t, dur: 0.14, freq: f / 2, type: "square", gain: 0.01 * g, cutoff: 500, attack: 0.01, release: 0.04, pan }); } };
  const pass = (t, g = 1, pan = 0) => { tone(ctx, sfx, { t, dur: 0.6, freq: 260, glideTo: 150, type: "sawtooth", gain: 0.03 * g, cutoff: 1400, attack: 0.08, release: 0.3, pan }); whoosh(ctx, sfx, t - 0.15, 0.55, 0.12 * g, pan); };
  const lvBeep = (t, lv) => tone(ctx, sfx, { t, dur: 0.1, freq: 600 + lv * 300, type: "square", gain: 0.05, attack: 0.002, release: 0.05 });
  const turbo = (t, lv, g = 1) => { tone(ctx, sfx, { t, dur: 0.45, freq: 420 + lv * 120, glideTo: (420 + lv * 120) * 1.7, type: "sawtooth", gain: 0.06 * g, cutoff: 3000, attack: 0.005, release: 0.3 }); whoosh(ctx, sfx, t - 0.05, 0.6 + lv * 0.15, 0.2 * g); hiss(ctx, sfx, { t, dur: 0.5 + lv * 0.3, gain: 0.05 * g, freq: 1500, freqTo: 600, q: 0.8, release: 0.3 }); };
  const zap = (t) => { tone(ctx, sfx, { t, dur: 0.25, freq: 700, glideTo: 1200, type: "square", gain: 0.05, attack: 0.002, release: 0.15 }); click(ctx, sfx, t, 0.15); whoosh(ctx, sfx, t, 0.5, 0.14); };
  const skid = (t0, t1, g = 1) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.03 * g, freq: 2400, q: 2.5, attack: 0.08, release: 0.1 }); screech(ctx, sfx, t0, t1 - t0, 0.03 * g); };
  const sparks = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.035 + rnd() * 0.04) click(ctx, sfx, t, 0.03 * g * (0.5 + rnd())); };
  const beep = (t, f = 440, d = 0.15) => tone(ctx, sfx, { t, dur: d, freq: f, type: "square", gain: 0.05, attack: 0.002, release: 0.04 });
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const finChime = (t) => [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.5, freq: mtof(72 + d), type: "square", gain: 0.035, attack: 0.003, release: 0.3 }));
  const shutter = (t) => { click(ctx, sfx, t, 0.4); hiss(ctx, sfx, { t: t + 0.02, dur: 0.08, gain: 0.12, type: "highpass", freq: 3000 }); click(ctx, sfx, t + 0.09, 0.3); tone(ctx, sfx, { t, dur: 0.4, freq: 2400, glideTo: 900, type: "sine", gain: 0.03, release: 0.3 }); };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(64), glideTo: mtof(40), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };

  // ===== cold open: engines screaming into the hairpin, sparks, then the freeze: everything stops on a hit, a low hum under it
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.15; band(s.t0, fz, 1.05); engine(s.t0, fz, 150, 190, 1.2, -0.3); engine(s.t0, fz, 140, 175, 1, 0.3); skid(s.t0 + 0.1, fz); sparks(s.t0 + 0.3, fz, 1.2); riser(ctx, music, s.t0, fz - s.t0, 0.06);
    impact(ctx, big, fz, 0.5); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(40), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [52, 59, 64, 71], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the grid: the theme kicks in under the aerial; birds of engines idling
  { const s = S("grid"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); stab(wordT("s1", /^turbo/i)); [/^six/i, /^three/i, /^sunset/i].forEach((re) => stab(wordT("s1", re), 0.7)); whoosh(ctx, sfx, s.t0, 1.4, 0.12); }
  { const t0 = S("duke").t0, t1 = S("count").t0; arp(t0, t1, 0.7); bass(t0, t1, 0.6); drums(t0, t1, 0.45, false); engine(t0, t1, 70, 76, 0.6); }
  { const s = S("duke"), g = wordT("s2", /^gold/i); chime(ctx, sfx, g, 0.05); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const s = S("kiki"); tone(ctx, sfx, { t: wordT("s3", /^free/i), dur: 0.25, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.15 }); }
  // ===== the countdown: the game's beeps (440, 440, 440, then 880 for GO), engines revving
  { const s = S("count"); const D = s.dur; for (let i = 0; i < 3; i++) beep(s.t0 + i * D / 3 + 0.05); engine(s.t0, s.t1, 75, 110, 0.9); riser(ctx, music, s.t0, D, 0.06); bass(s.t0, s.t1, 0.5); hat(ctx, music, s.t0, 0.01); for (let t = s.t0; t < s.t1; t += b / 2) kick(ctx, music, t, 0.14); }
  { const s = S("go"), go = s.t0 + 0.25 / 0.8; beep(go, 880, 0.4); turbo(go, 1, 0.9); impact(ctx, big, go, 0.25); stab(go, 1.2); band(go, s.t1, 1.1); engine(go, s.t1, 110, 190, 1.1); cheer(go, 2.5, 1); }
  // ===== bogged down: the band chokes, sputtering engine, smoke
  { const s = S("stall"), go = s.t0 + 0.1 / 0.75; tapeStop(go, 0.35); for (let t = go; t < go + 1.2; t += 0.09 + rnd() * 0.05) { tone(ctx, sfx, { t, dur: 0.06, freq: 55 + rnd() * 20, type: "square", gain: 0.05, cutoff: 600, release: 0.03 }); hiss(ctx, sfx, { t, dur: 0.06, gain: 0.03, freq: 400, q: 0.6 }); }
    hiss(ctx, sfx, { t: go + 0.1, dur: 1.6, gain: 0.04, type: "lowpass", freq: 700, attack: 0.3, release: 0.8 }); for (const p of [0.4, 1.0, 1.5]) pass(go + p, 0.8, rnd() - 0.5); tone(ctx, music, { t: wordT("s6", /^dead/i), dur: 1.0, freq: mtof(52), glideTo: mtof(40), type: "triangle", gain: 0.05, release: 0.4 }); }
  // ===== the drift: the band rebuilds; a beep as the sparks reach each colour (the game's), skid and sparks
  { const s = S("drift"), wb = wordT("s7", /^blue/i), wo = wordT("s7", /^orange/i), wp = wordT("s7", /^purple/i); band(s.t0, s.t1, 0.9, false); engine(s.t0, s.t1, 120, 150, 0.9); skid(s.t0 + 0.6, s.t1); sparks(wb - 0.1, s.t1, 1.2);
    lvBeep(wb, 0.8); lvBeep(wo, 1.6); lvBeep(wp, 2.6); riser(ctx, music, s.t0 + 0.5, wp - s.t0 - 0.5, 0.05); stab(wp, 1); whoosh(ctx, sfx, s.t0, 0.3, 0.2, -0.5); }
  { const s = S("turbo"), rel = s.t0 + 0.25 / 0.85, lg = wordT("s8", /^longer/i) - 0.25; turbo(rel, 3, 1.2); impact(ctx, big, rel, 0.3); band(s.t0, lg, 1.1); engine(rel, lg, 170, 230, 1.1); pass(rel + 0.5, 1, 0.4);
    for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: lg + 0.1 + i * 0.25, dur: 0.25, freq: [500, 640, 820][i], glideTo: [700, 900, 1200][i], type: "sawtooth", gain: 0.04, cutoff: 2400, release: 0.15 }); arp(lg, s.t1, 0.8); bass(lg, s.t1, 0.7); }
  // ===== the pads (zap on each), the overtakes (a pass and a whoosh on each word)
  if (S("pad")) { const s = S("pad"), D = s.dur, ev = wordT("s9", /^every/i) - 0.1 - s.t0; band(s.t0, s.t1, 1); engine(s.t0, s.t1, 160, 200, 0.9); zap(s.t0 + 0.78); zap(s.t0 + ev + 0.39); zap(s.t0 + ev + (D - ev) / 2 + 0.39); whoosh(ctx, sfx, s.t0 + ev - 0.05, 0.3, 0.2, 0.5); whoosh(ctx, sfx, s.t0 + ev + (D - ev) / 2 - 0.05, 0.3, 0.2, -0.5); }
  { const s = S("pass"); band(s.t0, s.t1, 1.1); engine(s.t0, s.t1, 170, 200, 0.9); [/^fifth/i, /^fourth/i, /^third/i].forEach((re, i) => { const t = wordT("s10", re); pass(t - 0.05, 1, [0.5, -0.5, 0.5][i]); whoosh(ctx, sfx, t - 0.25, 0.3, 0.2, i % 2 ? 0.5 : -0.5); tone(ctx, sfx, { t, dur: 0.12, freq: 880, glideTo: 1180, type: "square", gain: 0.04, release: 0.08 }); }); }
  // ===== Rocco: the band keeps going; his skid off onto the grass, the engine bogging in the dirt
  { const t0 = S("rocco").t0, t1 = S("board").t0; band(t0, t1, 1); engine(t0, t1, 160, 180, 0.8, -0.2); }
  { const s = S("rocco"), wd = wordT("s11", /^wide/i); skid(wd - 0.4, s.t1 + 0.6, 1.3); tone(ctx, sfx, { t: wordT("s11", /^block/i), dur: 0.3, freq: 300, glideTo: 220, type: "sawtooth", gain: 0.03, cutoff: 1200, release: 0.2 }); }
  { const s = S("grass"); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.06, type: "lowpass", freq: 600, attack: 0.05, release: 0.3 }); engine(s.t0, s.t1, 140, 80, 0.9, -0.4); for (let t = s.t0; t < s.t1; t += 0.07 + rnd() * 0.05) click(ctx, sfx, t, 0.05); pass(s.t0 + 0.3, 1.1, 0.5);
    tone(ctx, sfx, { t: wordT("s12", /^bye/i), dur: 0.5, freq: 700, glideTo: 350, type: "triangle", gain: 0.04, release: 0.3 }); }
  // ===== final lap: the lap chime (the game's, with the extra run for the last lap), the crowd, the band bigger
  { const s = S("board"); [0, 4, 7, 12, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: s.t0 + 0.2 + i * 0.08, dur: 0.18, freq: mtof(76 + d), type: "square", gain: 0.035, release: 0.1 })); cheer(s.t0, s.dur + 0.5, 1.2); pass(s.t0 + 0.4, 1, 0.3); pass(s.t0 + 1.0, 1, -0.3); }
  { const t0 = S("slip").t0, t1 = S("corner").t0; band(t0, t1, 1.15); engine(t0, t1, 190, 215, 1); }
  { const s = S("slip"), sb = s.t0 + s.dur / 1.35; hiss(ctx, sfx, { t: s.t0 + 0.2, dur: sb - s.t0, gain: 0.04, freq: 1200, freqTo: 3500, q: 1, attack: 0.3 }); tone(ctx, sfx, { t: sb, dur: 0.25, freq: 650, glideTo: 1100, type: "sawtooth", gain: 0.05, cutoff: 2600, release: 0.15 }); whoosh(ctx, sfx, sb - 0.1, 0.7, 0.2); }
  if (S("sweat")) { const s = S("sweat"); heartbeat(ctx, sfx, s.t0 + 0.2, 0.25); heartbeat(ctx, sfx, s.t0 + 0.9, 0.25); }
  // ===== the last corner: skids and sparks; Duke's SUPER TURBO
  { const s = S("corner"); skid(s.t0, s.t1 + 0.3, 1.2); sparks(s.t0, s.t1, 1.4); riser(ctx, music, s.t0, s.dur + S("orange").dur, 0.07); whoosh(ctx, sfx, s.t0, 0.3, 0.2, 0.5); }
  { const s = S("orange"), rel = s.t0 + 0.45 * s.dur / 1.2; turbo(rel, 2, 1.1); skid(s.t0, rel); sparks(s.t0, rel, 1.2); engine(rel, s.t1, 200, 240, 1, -0.3); }
  // ===== slow motion: the band drops away; a deep drone, a heartbeat, the sparks in slow crackles, purple = a big chord
  { const s = S("slowmo"), pu = wordT("s18", /^purple/i); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(28), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < pu; t += 0.62) heartbeat(ctx, sfx, t, 0.35); for (let t = s.t0; t < s.t1; t += 0.12 + rnd() * 0.1) click(ctx, sfx, t, 0.05); lvBeep(pu, 2.6); pad(ctx, music, pu, s.t1 - pu + 0.2, [52, 59, 64, 71, 76], { gain: 0.035, cutoff: 2600, attack: 0.05, release: 0.3 }); braam(ctx, big, pu, 40, 0.12); }
  // ===== ULTRA TURBO: everything back at once
  { const s = S("ultra"), rel = s.t0 + 0.12 / 0.55; turbo(rel, 3, 1.5); impact(ctx, big, rel, 0.5); stab(rel, 1.4); band(rel, s.t1, 1.25); engine(rel, s.t1, 230, 280, 1.3); }
  // ===== photo finish: the shutter, then the finish chime and the crowd
  { const s = S("photo"), ph = s.t0 + Math.min(s.dur * 0.55, 0.6); band(s.t0, ph, 1.25); engine(s.t0, ph, 260, 280, 1.2); pass(ph - 0.25, 1.3, 0); shutter(ph); impact(ctx, big, ph, 0.25); finChime(ph + 0.25); }
  { const s = S("results"), ct = wordT("s21", /^crossed/i), fi = wordT("s21", /^first/i); arp(s.t0, s.t1, 0.7); bass(s.t0, s.t1, 0.6); [/^same/i, /^tenth/i].forEach((re) => click(ctx, sfx, wordT("s21", re), 0.2)); stab(fi, 1.2); cheer(fi - 0.2, s.t1 - fi + 1.5, 1.4); for (let i = 0; i < 6; i++) { const t = fi + i * 0.12; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.1, type: "highpass", freq: 2000 }); kick(ctx, sfx, t, 0.06); } band(fi, s.t1, 1.1); }
  // ===== purple: a rising kettle whistle; Kiki's victory donut squealing behind him
  { const s = S("fume"), sa = wordT("s22", /^same/i); band(s.t0, s.t1, 0.8, false); kettle(sa, s.t1 - sa + 0.5); skid(s.t0, s.t1, 0.7); sparks(s.t0, s.t1, 0.8); tone(ctx, music, { t: sa - 0.2, dur: 1.2, freq: mtof(40), glideTo: mtof(52), type: "sawtooth", gain: 0.03, cutoff: 900, attack: 0.1, release: 0.1 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
