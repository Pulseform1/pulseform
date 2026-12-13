// LAST BITE: a dark synth cue built on the game's own music (neon-serpent.js song(): E minor, the chords Em C D B, a sawtooth
// bass on the eighths, a square arpeggio, kick-snare-hat) at 124 bpm, brighter, with the game's sounds on top: the eat
// blip that climbs a minor-pentatonic ladder with every orb (sEat), the turn tick, the star and power-up chimes, the
// crash (a noise burst and a falling sawtooth, then the little square pops as the body bursts apart), the Ghost's
// whoosh through its own tail. The cold open slams to a hum on the freeze; a tape rewind; the slow motion drops to a drone
// and a heartbeat; the last orb is the big hit; a sad trombone-ish slide for Brock going green.
import { mtof, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 124, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (the game's chords: Em C D B)
  const CH = [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 63, 66]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const ch = CH[chordAt(t)];
      tone(ctx, music, { t, dur: 0.14, freq: mtof(ch[[0, 1, 2, 1, 2, 1][i % 6]] + (i & 8 ? 12 : 0)), type: "square", gain: 0.014 * g, attack: 0.002, release: 0.1, cutoff: 3400, cutoffTo: 1100 }); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const ch = CH[chordAt(t)];
      tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ch[0] - 24 + (i % 8 === 3 || i % 8 === 7 ? 12 : 0)), type: "sawtooth", gain: 0.05 * g, cutoff: 900, cutoffTo: 300, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 4;
      if (k % 2 === 0) kick(ctx, music, t, 0.32 * g); if (k === 2) snare(ctx, music, t, 0.13 * g); hat(ctx, music, t + b / 4, 0.016 * g, i % 4 === 3); } };
  const LEAD = [[76, 1], [74, 0.5], [71, 1], [67, 0.5], [69, 1], [71, 2], [-1, 0.5], [67, 0.5], [69, 0.5], [71, 1], [74, 1], [72, 0.5], [71, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.015 * g, attack: 0.01, release: 0.08, cutoff: 3000, vibrato: 5, vibratoDepth: 5 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m + 12), type: "square", gain: 0.004 * g, attack: 0.01, release: 0.08, cutoff: 2400 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [52, 59, 64, 67].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 3000, attack: 0.005, release: 0.35 }));

  // ---------------------------------------------------------------- the game's sounds
  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  const eat = (t, n = 0, g = 1) => { const f = 330 * Math.pow(2, SCALE[n % SCALE.length] / 12); tone(ctx, sfx, { t, dur: 0.09, freq: f, type: "square", gain: 0.06 * g, release: 0.07 }); tone(ctx, sfx, { t: t + 0.03, dur: 0.12, freq: f * 1.5, type: "triangle", gain: 0.05 * g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.04, gain: 0.05 * g, type: "highpass", freq: 4000 }); };
  const turnT = (t, k = 0) => tone(ctx, sfx, { t, dur: 0.03, freq: 620 + k * 120, type: "triangle", gain: 0.03, release: 0.02 });
  const kchime = (t, f0, steps, g = 1) => steps.forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.3, freq: f0 * Math.pow(2, d / 12), type: "triangle", gain: 0.05 * g, attack: 0.003, release: 0.25 }));
  const crash = (t) => { hiss(ctx, sfx, { t, dur: 0.5, gain: 0.3, type: "lowpass", freq: 500 }); tone(ctx, sfx, { t, dur: 0.6, freq: 220, glideTo: 40, type: "sawtooth", gain: 0.12, release: 0.4 }); for (let k = 0; k < 60; k += 4) tone(ctx, sfx, { t: t + k / 50, dur: 0.05, freq: 600 - k * 6, type: "square", gain: 0.03, release: 0.04 }); };
  const ghostWhoosh = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.5, freq: 900, glideTo: 600, type: "sine", gain: 0.05 * g, release: 0.3 }); hiss(ctx, sfx, { t, dur: 0.5, gain: 0.05 * g, freq: 2500, freqTo: 900, q: 2, attack: 0.1 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(64), glideTo: mtof(40), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const slide = (t, d) => tone(ctx, sfx, { t, dur: d, freq: mtof(58), glideTo: mtof(46), type: "sawtooth", gain: 0.05, cutoff: 1400, attack: 0.04, release: 0.3, vibrato: 6, vibratoDepth: 12 });

  // ===== cold open: the band; the freeze: a hit and a low hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") + 0.15; band(s.t0, fz, 1); riser(ctx, music, s.t0, fz - s.t0, 0.05); for (let t = s.t0 + 0.4; t < fz; t += 0.8) heartbeat(ctx, sfx, t, 0.2);
    impact(ctx, big, fz, 0.45); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(28), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [52, 59, 64, 71], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); for (let t = s.t0 + 0.1; t < s.t1; t += 0.11) eat(t, 10 - Math.floor((t - s.t0) / 0.11) % 11, 0.4); }
  // ===== intro: the theme
  { const s = S("intro"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); drums(s.t0 + 1.2, s.t1, 0.5); stab(wordT("s1", /^neon/i), 1.1); whoosh(ctx, sfx, s.t0, 1.2, 0.12);
    [/^eat/i, /^grow/i, /^faster/i].forEach((re, i) => eat(wordT("s1", re), i * 2, 0.8)); stab(wordT("s1", /^don/i), 0.8); }
  { const t0 = S("brock").t0, t1 = S("grow").t0; arp(t0, t1, 0.7); bass(t0, t1, 0.6); drums(t0, t1, 0.4);
    chime(ctx, sfx, wordT("s2", /^rainbow/i), 0.05); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 });
    tone(ctx, sfx, { t: wordT("s3", /^free/i), dur: 0.25, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.15 }); turnT(wordT("s3", /^seven/i)); }
  // ===== Brock's run: the eats, the star, the crash
  { const s = S("grow"); band(s.t0, s.t1, 0.9); eat(wordT("s4", /^eat/i, 0.35), 3); eat(wordT("s4", /^faster/i, 0.85), 4); whoosh(ctx, sfx, wordT("s4", /^faster/i, 0.85), 0.6, 0.12); }
  { const s = S("star"), sh = s, wv = wordT("s5", /^vanish/i, 0.92), w3 = wordT("s5", /^three/i, 0.35), tg = Math.max(w3 + 0.6, wv - 0.05); band(s.t0, s.t1, 0.9);
    for (let t = w3 + 0.3; t < tg; t += 0.25) click(ctx, sfx, t, 0.04); chime(ctx, sfx, tg, 0.07); kchime(tg, 784, [0, 4, 7]); void sh; }
  { const s = S("crash"), w1 = wordT("s6", /^one/i, 0.35), tc = wordT("s6", /^wall/i, 0.92) - 0.05; band(s.t0, tc, 1); for (let t = s.t0 + 0.2; t < w1; t += 0.05) click(ctx, sfx, t, 0.04); stab(w1, 1);
    for (let k = 0; k < 4; k++) turnT(s.t0 + 0.5 + k * 0.5, k % 2); crash(tc); impact(ctx, big, tc, 0.35); tapeStop(tc, 0.35); bass(tc + 0.6, s.t1, 0.4); }
  // ===== Tess: combo, tied
  { const s = S("combo"), wq = wordT("s7", /^quick/i, 0.45), wc = wordT("s7", /^combo/i, 0.85), t1 = Math.max(s.t0 + 0.5, wq - 0.35), t2 = Math.max(t1 + 0.6, (wq + wc) / 2 - 0.1), t3 = Math.max(t2 + 0.5, wc);
    band(s.t0, s.t1, 1); eat(t1, 1); eat(t2, 2); eat(t3, 3); kchime(t3, 523, [0, 4, 7, 12]); }
  { const s = S("tied"), w1 = wordT("s8", /^one/i, 0.45), wt = wordT("s8", /^tied/i, 0.85); band(s.t0, s.t1, 1.05); eat(w1, 6); for (let t = s.t0 + 0.1; t < w1; t += 0.06) click(ctx, sfx, t, 0.03); stab(wt, 1.2); chime(ctx, sfx, wt, 0.06); cheer(wt, 1.4, 0.8); }
  // ===== boxed in: the band chokes to a pulse; the ghost appears; eaten
  { const s = S("coil"), wb = wordT("s9", /^boxed/i, 0.8); band(s.t0, wb, 1.05, false); for (let k = 0; k < 8; k++) turnT(s.t0 + 0.2 + k * (wb - s.t0 - 0.2) / 8, k % 3); tapeStop(wb, 0.4); impact(ctx, big, wb, 0.3);
    bass(wb + 0.3, s.t1, 0.5); for (let t = wb + 0.2; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.3); }
  { const s = S("spot"), ws = wordT("s10", /^spotted/i, 0.3), wg = wordT("s10", /^ghost/i, 0.6); bass(s.t0, s.t1, 0.5); for (let t = s.t0; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.25);
    tone(ctx, sfx, { t: ws - 0.2, dur: 0.4, freq: 600, glideTo: 1200, type: "sine", gain: 0.04, release: 0.2 }); kchime(wg, 523, [0, 7, 12, 19], 0.8); riser(ctx, music, s.t0, s.dur + 0.4, 0.04); }
  { const s = S("ghost"), te = s.t0 + 0.35; band(s.t0, s.t1, 0.9, false); kchime(te, 523, [0, 7, 12, 19]); stab(te, 1); ghostWhoosh(te + 0.1, 0.8); pad(ctx, music, s.t0, s.dur, [64, 71, 76], { gain: 0.012, cutoff: 2400, attack: 0.3, release: 0.4 }); }
  // ===== slow motion: a drone and a heartbeat; a ghost whoosh through each wall
  { const s = S("slowmo"), wt = wordT("s12", /^through/i, 0.45), wa = wordT("s12", /^again/i, 0.92); tapeStop(s.t0, 0.5);
    tone(ctx, music, { t: s.t0, dur: s.dur + 0.3, freq: mtof(28), type: "sawtooth", gain: 0.045, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.35); ghostWhoosh(wt - 0.15, 1.2); ghostWhoosh(wa - 0.15, 1.3); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6 + 0.1, 0.06); }
  // ===== the last orb: the big hit, the band back in full
  { const s = S("gotit"), wg = Math.max(s.t0 + 0.05, wordT("s13", /^got/i, 0.1) - 0.05); eat(wg, 7, 1.4); impact(ctx, big, wg, 0.5); braam(ctx, big, wg, 40, 0.1); stab(wg, 1.4); band(wg, s.t1, 1.15); kchime(wg + 0.15, 523, [0, 4, 7, 12, 16]); cheer(wg + 0.1, s.t1 - wg + 1.5, 1.3); }
  { const s = S("win"); band(s.t0, s.t1, 1.1); stab(s.t0 + 0.25, 1.3); chime(ctx, sfx, s.t0 + 0.25, 0.07); cheer(s.t0, s.dur + 0.5, 1.2); }
  { const s = S("fume"), wg = wordT("s15", /^green/i, 0.45); band(s.t0, s.t1, 0.8, false); slide(wg - 0.2, 1.1); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); eat(s.t0 + 0.05, 5); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
