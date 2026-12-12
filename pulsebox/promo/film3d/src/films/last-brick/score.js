// LAST BRICK: a bright synthwave cue at 120 bpm in A minor (four-on-the-floor kick, a pulsing octave bass, a square arp and a
// saw lead), with the game on top: the brick breaks (a triangle blip up a pentatonic ladder, like the game's combo), the
// steel clank, the explosive booms, the paddle blip, the power-up chime, the ZAPPED buzz, the lost ball, the level-clear
// arpeggio. The cold open slams to silence on the freeze; a tape rewind; the slow motion drops to a drone and a heartbeat;
// the Cyclops blowing apart is the big hit; a kettle whistle for the purple face.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 120, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (A minor: Am F C G)
  const ROOT = [45, 41, 48, 43], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8];
      tone(ctx, music, { t, dur: 0.14, freq: mtof(ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0)), type: "square", gain: 0.014 * g, attack: 0.002, release: 0.1, cutoff: 3600, cutoffTo: 1000 }); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t);
      tone(ctx, music, { t, dur: b * 0.2, freq: mtof(ROOT[c] - 12 + (i % 2 ? 12 : 0)), type: "sawtooth", gain: 0.045 * g, cutoff: 800, cutoffTo: 300, attack: 0.004, release: 0.05 }); } };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 4;
      if (k % 2 === 0) kick(ctx, music, t, 0.32 * g); if (k === 2) clap(ctx, music, t, 0.11 * g); hat(ctx, music, t + b / 4, 0.016 * g, i % 4 === 3); } };
  const LEAD = [[81, 1], [79, 0.5], [76, 1], [72, 0.5], [74, 1], [76, 2], [-1, 0.5], [72, 0.5], [74, 0.5], [76, 1], [79, 1], [77, 0.5], [76, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.016 * g, attack: 0.01, release: 0.08, cutoff: 3200, vibrato: 5, vibratoDepth: 5 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m + 7), type: "square", gain: 0.005 * g, attack: 0.01, release: 0.08, cutoff: 2200 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [57, 64, 69, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 3000, attack: 0.005, release: 0.35 }));

  // ---------------------------------------------------------------- the game's sounds
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const brk = (t, i = 0, g = 1) => tone(ctx, sfx, { t, dur: 0.09, freq: 523 * Math.pow(2, PENT[i % PENT.length] / 12), type: "triangle", gain: 0.06 * g, attack: 0.002, release: 0.07 });
  const blip = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.06, freq: 330, glideTo: 440, type: "square", gain: 0.03 * g, attack: 0.002, release: 0.04 });
  const clank = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 1400, type: "square", gain: 0.03, release: 0.1 }); click(ctx, sfx, t, 0.12); };
  const boom = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.5, freq: 110, glideTo: 40, type: "sine", gain: 0.25 * g, release: 0.4 }); hiss(ctx, sfx, { t, dur: 0.45, gain: 0.12 * g, type: "lowpass", freq: 1800, freqTo: 300, release: 0.3 }); };
  const puChime = (t) => [0, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.06, dur: 0.25, freq: 660 * Math.pow(2, d / 12), type: "square", gain: 0.035, attack: 0.002, release: 0.18 }));
  const zapS = (t) => { for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: t + i * 0.05, dur: 0.06, freq: 900 - i * 90, type: "sawtooth", gain: 0.04, cutoff: 3000, release: 0.04 }); hiss(ctx, sfx, { t, dur: 0.35, gain: 0.06, freq: 4000, q: 1.5 }); };
  const bolt = (t) => tone(ctx, sfx, { t, dur: 0.25, freq: 1200, glideTo: 500, type: "square", gain: 0.025, release: 0.15 });
  const lost = (t) => { tone(ctx, sfx, { t, dur: 0.6, freq: 440, glideTo: 110, type: "triangle", gain: 0.08, release: 0.4 }); };
  const clearArp = (t) => [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.08, dur: 0.3, freq: 523 * Math.pow(2, d / 12), type: "square", gain: 0.035, attack: 0.003, release: 0.25 }));
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const fireCrackle = (t0, t1, g = 1) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.025 * g, type: "lowpass", freq: 900, attack: 0.1, release: 0.2 }); for (let t = t0; t < t1; t += 0.05 + rnd() * 0.07) click(ctx, sfx, t, 0.04 * g); };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(69), glideTo: mtof(45), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const warn = (t, n = 3) => { for (let i = 0; i < n; i++) tone(ctx, sfx, { t: t + i * 0.32, dur: 0.24, freq: 880, glideTo: 660, type: "square", gain: 0.035, cutoff: 2400, release: 0.08 }); };

  // ===== cold open: the band, the fire crackling on the ball; then the freeze: a hit and a low hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.15; band(s.t0, fz, 1); fireCrackle(s.t0, fz, 1.2); heartbeat(ctx, sfx, s.t0 + 0.3, 0.25); riser(ctx, music, s.t0, fz - s.t0, 0.06);
    impact(ctx, big, fz, 0.45); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(33), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [57, 64, 69, 76], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); for (let t = s.t0 + 0.1; t < s.t1; t += 0.11) brk(t, 9 - Math.floor((t - s.t0) / 0.11) % 10, 0.5); }
  // ===== intro: the theme; the bricks breaking as Vance plays
  { const s = S("intro"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); stab(wordT("s1", /^brick/i), 1.1); stab(wordT("s1", /^smash/i), 0.7); whoosh(ctx, sfx, s.t0, 1.2, 0.12); for (let i = 0; i < 4; i++) brk(s.t0 + 1.2 + i * 0.6, i, 0.7); }
  { const t0 = S("vance").t0, t1 = S("chain").t0; arp(t0, t1, 0.7); bass(t0, t1, 0.6); drums(t0, t1, 0.4); }
  { chime(ctx, sfx, wordT("s2", /^royal/i), 0.05); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { tone(ctx, sfx, { t: wordT("s3", /^free/i), dur: 0.25, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.15 }); blip(wordT("s3", /^eight/i)); }
  // ===== the chain: two booms on the words
  { const s = S("chain"); band(s.t0, s.t1, 0.9, false); brk(s.t0 + 0.2, 2); boom(wordT("s4", /^explode/i, 0.35), 1); boom(wordT("s4", /^next/i, 0.85), 1.1); for (let i = 0; i < 4; i++) brk(wordT("s4", /^next/i) + 0.1 + i * 0.07, 4 + i, 0.6); }
  // ===== the boss: the warning siren, a braam for its arrival
  { const s = S("boss"), wb = wordT("s5", /^boss/i); arp(s.t0, wb, 0.6); bass(s.t0, wb, 0.5); warn(wb - 0.5, 3); braam(ctx, big, wb, 33, 0.14); impact(ctx, big, wb, 0.25); pad(ctx, music, wb, s.t1 - wb, [45, 52, 57, 60], { gain: 0.025, cutoff: 900, attack: 0.1, release: 0.4 }); }
  // ===== Vance's 300: the board ticking up, the crowd
  { const s = S("vrun"), w3 = wordT("s6", /^three/i); band(s.t0, s.t1, 0.9); for (let t = w3 - 0.2; t < w3 + 0.4; t += 0.04) click(ctx, sfx, t, 0.05); stab(w3 + 0.4, 1.1); cheer(w3, s.t1 - w3 + 0.4, 1.1); }
  // ===== Nina's chain of five: a boom on each blast, the trophy chime
  { const s = S("nrun"), wf = wordT("s7", /^five/i, 0.3), wo = wordT("s7", /^one/i, 0.7); band(s.t0, s.t1, 1); const step = (wo + 0.15 - wf) / 4; for (let i = 0; i < 5; i++) { boom(wf + i * step, 0.8 + i * 0.08); brk(wf + i * step + 0.03, i * 2, 0.8); }
    chime(ctx, sfx, wo + 0.05, 0.07); clearArp(wo + 0.1); cheer(wo, 1.6, 0.9); }
  // ===== zapped: the bolts, the buzz, the band chokes
  { const s = S("zap"), wz = wordT("s8", /^zapped/i, 0.45); band(s.t0, wz, 1, false); bolt(wz - 1.1); bolt(wz - 1.0); zapS(wz); tapeStop(wz, 0.35); tone(ctx, sfx, { t: wordT("s8", /^shrank/i), dur: 0.4, freq: 600, glideTo: 200, type: "square", gain: 0.035, cutoff: 1800, release: 0.2 }); bass(wz + 0.4, s.t1, 0.5); }
  // ===== two balls lost; LAST BALL
  { const s = S("drop"), wt = wordT("s9", /^then/i, 0.4), wl = wordT("s9", /^last/i, 0.72); bass(s.t0, s.t1, 0.5); const T1 = Math.max(s.t0 + 0.05, wt - 0.75), T2 = Math.max(T1 + 0.8, wl - 0.65); lost(T1 + 0.5); lost(T2 + 0.5); for (let t = s.t0; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.2);
    tone(ctx, sfx, { t: wl - 0.1, dur: 0.8, freq: 880, glideTo: 220, type: "sawtooth", gain: 0.04, cutoff: 2000, release: 0.4 }); impact(ctx, big, wl - 0.15, 0.2); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: wl + 0.1 + i * 0.12, dur: 0.12, freq: 300 - i * 30, type: "square", gain: 0.012, cutoff: 1600, release: 0.08 }); }
  // ===== the power-ups: the band climbs back; a break on each purple brick, the chime on each catch
  { const s = S("power"), wp = wordT("s10", /^purple/i, 0.2), wc = wordT("s10", /^catch/i, 0.6), wf = wordT("s10", /^fireball/i, 0.85); band(s.t0, s.t1, 0.9, false); brk(wp, 5); blip(s.t0 + 0.2); puChime(wc); blip((wp + wc) / 2 + 0.1);
    brk((wp + wc) / 2 + 0.65, 7); puChime(wf); stab(wf, 1); fireCrackle(wf, s.t1, 0.9); }
  { const s = S("catch"), wh = wordT("s11", /^holds/i, 0.3); arp(s.t0, s.t1, 0.7); bass(s.t0, s.t1, 0.6); drums(s.t0, s.t1, 0.4); tone(ctx, sfx, { t: wh - 0.05, dur: 0.15, freq: 220, glideTo: 160, type: "triangle", gain: 0.06, release: 0.1 }); hiss(ctx, sfx, { t: wh - 0.05, dur: 0.1, gain: 0.04, type: "lowpass", freq: 900 });
    [/^edge/i, /^wider/i].forEach((re) => tone(ctx, sfx, { t: wordT("s11", re), dur: 0.2, freq: 660, glideTo: 990, type: "square", gain: 0.025, release: 0.1 })); fireCrackle(s.t0, s.t1, 0.6); }
  { const s = S("fire"), wo = wordT("s12", /^orbs/i, 0.4), w3 = wordT("s12", /^three/i, 0.75); band(s.t0, s.t1, 1); fireCrackle(s.t0, s.t1, 1); whoosh(ctx, sfx, s.t0, 0.8, 0.15); boom(wo, 0.5); stab(w3, 1.1); riser(ctx, music, s.t0, s.dur + 0.3, 0.05); }
  // ===== slow motion: a drone, the heartbeat, the fire slowed; let go = a whoosh
  { const s = S("slowmo"), wg = wordT("s13", /^go/i, 0.9); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur + S("tally").dur * 0.3, freq: mtof(33), type: "sawtooth", gain: 0.045, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < wg; t += 0.62) heartbeat(ctx, sfx, t, 0.35); for (let t = s.t0; t < s.t1; t += 0.14 + rnd() * 0.1) click(ctx, sfx, t, 0.04); whoosh(ctx, sfx, wg - 0.1, 0.9, 0.22); tone(ctx, sfx, { t: wg, dur: 0.12, freq: 330, glideTo: 520, type: "square", gain: 0.04, release: 0.08 }); }
  // ===== the tally: orb crack, the hit, the Cyclops blows apart (the big hit), level clear
  { const s = S("tally"), wo = wordT("s14", /^orb/i, 0.05), wh = wordT("s14", /^hit/i, 0.3), wc = wordT("s14", /^cyclops/i, 0.55), wl = wordT("s14", /^level/i, 0.8);
    pad(ctx, music, s.t0, wc - s.t0, [45, 52, 57, 64], { gain: 0.025, cutoff: 1200, attack: 0.3, release: 0.2 }); fireCrackle(s.t0, wh, 0.8);
    tone(ctx, sfx, { t: wo, dur: 0.2, freq: 1600, glideTo: 800, type: "square", gain: 0.04, release: 0.15 }); click(ctx, sfx, wo, 0.2); boom(wh, 0.9); for (let i = 0; i < 6; i++) boom(wh + i * (wc - wh) / 6, 0.35);
    impact(ctx, big, wc, 0.55); braam(ctx, big, wc, 45, 0.12); stab(wc, 1.4); band(wc, s.t1, 1.15); clearArp(wl); cheer(wc + 0.1, s.t1 - wc + 1.5, 1.3); }
  // ===== the win
  { const s = S("win"), ww = Math.max(wordT("s15", /^wins/i, 0.55), s.t0 + 0.9); band(s.t0, s.t1, 1.1); for (let t = s.t0; t < s.t0 + 0.9; t += 0.04) click(ctx, sfx, t, 0.05); stab(ww, 1.3); chime(ctx, sfx, ww, 0.07); cheer(s.t0, s.dur + 0.5, 1.3); }
  // ===== purple: a rising kettle whistle
  { const s = S("fume"), wp = wordT("s16", /^purple/i, 0.45); band(s.t0, s.t1, 0.8, false); kettle(wp - 0.2, s.t1 - wp + 0.5); tone(ctx, music, { t: wp - 0.3, dur: 1.2, freq: mtof(45), glideTo: mtof(57), type: "sawtooth", gain: 0.03, cutoff: 900, attack: 0.1, release: 0.1 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); brk(s.t0 + 0.05, 5); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
