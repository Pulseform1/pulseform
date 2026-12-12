// LAST BALL: a bright synthwave arcade cue at 128 bpm in A minor (four-on-the-floor kick, claps, a pulsing octave bass,
// a square-wave arp and a saw lead), with the table on top, in the game's own sounds (flip-frenzy.js K.sfx / K.chime):
// the flippers (square 220 / 240), the pop bumpers (square 520-600, gliding up), the slingshots (square 420, gliding
// down), a lane (triangle 880), a drop target (square 300), the saucer (sawtooth 200, gliding up), the plunger (sawtooth
// 180 + pull * 300, up), the drain (sawtooth 140, down) and the chimes: the skill shot (659: 0 4 7 12), lanes complete
// (523), the target bank (392), a lock (440: 0 7 12), the jackpot (523: 0 4 7 12 16). The cold open slams to silence on
// the freeze; a tape rewind; the slow motion drops into a deep drone and a heartbeat; JACKPOT is the big hit.
import { mtof, rnd, tone, hiss, pad, kick, snare, clap, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 128, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (A minor: Am F C G)
  const ROOT = [45, 41, 48, 43], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.14, freq: mtof(m), type: "square", gain: 0.014 * g, attack: 0.002, release: 0.1, cutoff: 3600, cutoffTo: 1000 });
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8]; pluck(t, ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.4, freq: mtof(ROOT[c] - 12 + (i % 2 ? 12 : 0)), type: "sawtooth", gain: 0.05 * g, cutoff: 800, cutoffTo: 300, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k % 2 === 0) kick(ctx, music, t, 0.3 * g); if (full && (k === 2 || k === 6)) clap(ctx, music, t, 0.1 * g); hat(ctx, music, t + b / 4, (k % 2 ? 0.014 : 0.01) * g); } };
  const LEAD = [[81, 1], [84, 0.5], [83, 1], [79, 0.5], [76, 1], [-1, 0.5], [77, 0.5], [79, 1], [76, 0.5], [74, 1.5], [-1, 0.5], [72, 0.5], [74, 0.5], [76, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.016 * g, attack: 0.01, release: 0.08, cutoff: 3200 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "square", gain: 0.007 * g, attack: 0.01, release: 0.08, cutoff: 1800 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [57, 64, 69, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 3000, attack: 0.005, release: 0.35 }));

  // ---------------------------------------------------------------- the table (the game's own sounds)
  const kchime = (t, base, steps, g = 1) => steps.forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.35, freq: base * Math.pow(2, d / 12), type: "triangle", gain: 0.06 * g, attack: 0.003, release: 0.25 }));
  const flip = (t, i = 0) => tone(ctx, sfx, { t, dur: 0.04, freq: i ? 240 : 220, type: "square", gain: 0.05, attack: 0.001, release: 0.03 });
  const bumper = (t, g = 1) => { const f = 520 + rnd() * 80; tone(ctx, sfx, { t, dur: 0.07, freq: f, glideTo: f + 200, type: "square", gain: 0.06 * g, attack: 0.001, release: 0.05 }); click(ctx, sfx, t, 0.08 * g); };
  const sling = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.06, freq: 420, glideTo: 220, type: "square", gain: 0.06 * g, attack: 0.001, release: 0.05 });
  const laneS = (t) => tone(ctx, sfx, { t, dur: 0.08, freq: 880, type: "triangle", gain: 0.07, attack: 0.001, release: 0.06 });
  const dropS = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 300, type: "square", gain: 0.06, attack: 0.001, release: 0.06 }); click(ctx, sfx, t, 0.1); };
  const saucer = (t) => tone(ctx, sfx, { t, dur: 0.2, freq: 200, glideTo: 500, type: "sawtooth", gain: 0.06, attack: 0.002, release: 0.15, cutoff: 2400 });
  const plunge = (t, p) => tone(ctx, sfx, { t, dur: 0.12, freq: 180 + p * 300, glideTo: 580 + p * 300, type: "sawtooth", gain: 0.06, attack: 0.002, release: 0.1, cutoff: 2600 });
  const drainS = (t) => tone(ctx, sfx, { t, dur: 0.4, freq: 140, glideTo: 60, type: "sawtooth", gain: 0.07, attack: 0.002, release: 0.3, cutoff: 1200 });
  const roll = (t0, t1, g = 1) => hiss(ctx, sfx, { t: t0, dur: Math.max(0.05, t1 - t0), gain: 0.02 * g, type: "lowpass", freq: 500, attack: 0.05, release: 0.1 });
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(69), glideTo: mtof(45), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 20; k++) { const t = t0 + rnd() * d * 0.8, f = 420 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const laughs = (t0, d) => { for (let t = t0; t < t0 + d; t += 0.16 + rnd() * 0.05) tone(ctx, sfx, { t, dur: 0.11, freq: 220 + rnd() * 40, glideTo: 170, type: "sawtooth", gain: 0.03, cutoff: 1400, q: 2, attack: 0.01, release: 0.06 }); };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.3, release: 0.2 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  const ST = { bump: bumper, sling, lane: laneS, drop: dropS, saucer };
  // the table's sounds at given times
  const hits = (list) => list.forEach(([t, k, g]) => ST[k] && ST[k](t, g));

  // ===== cold open: multiball under the band, then the freeze: a hit and a hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.2; band(s.t0, fz, 1.05); riser(ctx, music, s.t0, fz - s.t0, 0.05); flip(s.t0 + 0.05); for (let t = s.t0 + 0.2; t < fz; t += 0.28 + rnd() * 0.2) bumper(t, 0.7); roll(s.t0, fz);
    impact(ctx, big, fz, 0.5); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(33), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [57, 64, 69, 76], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the arcade: the theme comes in
  { const s = S("intro"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); drums(s.t0, s.t1, 0.5, false); stab(wordT("s1", /^flip/i)); [/^neon/i, /^three/i].forEach((re) => stab(wordT("s1", re), 0.7)); whoosh(ctx, sfx, s.t0, 1.2, 0.1); }
  { const t0 = S("lance").t0, t1 = S("plunge").t0; arp(t0, t1, 0.7); bass(t0, t1, 0.6); drums(t0, t1, 0.45, false); }
  { chime(ctx, sfx, wordT("s2", /^best/i), 0.05); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const t = wordT("s3", /^stool/i); tone(ctx, sfx, { t: t - 0.45, dur: 0.12, freq: 300, glideTo: 500, type: "triangle", gain: 0.04, release: 0.08 }); tone(ctx, sfx, { t: t - 0.15, dur: 0.12, freq: 400, glideTo: 650, type: "triangle", gain: 0.04, release: 0.08 }); }
  // ===== the plunger: a soft pull (a rising creak), the launch, the ball up the lane and round the dome
  { const s = S("plunge"), rel = s.t0 + Math.min(1.25, s.dur * 0.4); band(s.t0, s.t1, 0.75, false); tone(ctx, sfx, { t: s.t0 + 0.15, dur: rel - s.t0 - 0.15, freq: 90, glideTo: 140, type: "sawtooth", gain: 0.015, cutoff: 600, attack: 0.1, release: 0.05 }); plunge(rel, 0.3); roll(rel, s.t1, 1.3); whoosh(ctx, sfx, rel + 0.2, 0.6, 0.1, 0.4); }
  { const s = S("skill"); laneS(s.t0 + 0.1); kchime(s.t0 + 0.12, 659, [0, 4, 7, 12], 1.2); stab(s.t0 + 0.12, 1.1); band(s.t0 + 0.12, s.t1, 1); }
  // ===== lanes: the bumpers, the orbit, lanes complete, the lock lit
  { const s = S("lanes"), t0 = s.t0; band(t0, s.t1, 1); hits([[t0 + 0.18, "bump"], [t0 + 0.42, "bump"], [t0 + 1.0, "lane"]]); tone(ctx, sfx, { t: t0 + 1.25, dur: 0.08, freq: 990, type: "triangle", gain: 0.07, release: 0.06 });
    kchime(t0 + 1.3, 523, [0, 4, 7, 12]); laneS(t0 + 1.28); const wl = wordT("s6", /^lock/i); tone(ctx, sfx, { t: wl, dur: 0.3, freq: 440, glideTo: 880, type: "square", gain: 0.04, release: 0.2 }); roll(t0, s.t1); }
  { const s = S("lock"); band(s.t0, s.t1, 1); flip(s.t0); saucer(s.t0 + 0.38); kchime(s.t0 + 0.42, 440, [0, 7, 12]); stab(s.t0 + 0.4, 1); }
  // ===== the drain: the band chokes, the late flippers, the drain sound
  { const s = S("drain"), dr = s.t0 + s.dur * 0.62; band(s.t0, dr - 0.2, 0.8, false); roll(s.t0, dr); flip(dr + 0.05); flip(dr + 0.1, 1); drainS(dr); tapeStop(dr - 0.1, 0.4); tone(ctx, music, { t: dr + 0.1, dur: 1.0, freq: mtof(57), glideTo: mtof(45), type: "triangle", gain: 0.05, release: 0.4 }); }
  { const s = S("laugh"); laughs(s.t0 + 0.1, s.dur - 0.2); bass(s.t0, s.t1, 0.4); }
  // ===== last ball: a low pulse; the lock light: a hopeful chime
  { const s = S("board"); for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.16); pad(ctx, music, s.t0, s.dur, [45, 52, 57, 60], { gain: 0.025, cutoff: 900, attack: 0.3, release: 0.4 }); tone(ctx, sfx, { t: wordT("s10", /^locked/i), dur: 0.5, freq: 880, glideTo: 1320, type: "triangle", gain: 0.04, release: 0.4 }); riser(ctx, music, wordT("s10", /^but/i), S("board").t1 - wordT("s10", /^but/i), 0.05); }
  // ===== the targets, the lock, the saucer, MULTIBALL
  { const s = S("relock"), wl = wordT("s11", /^lock/i), ws = wordT("s11", /^saucer/i), sc = Math.min(1, (wl - s.t0 - 0.2) / 1.0); band(s.t0, s.t1, 1.05); [0.15, 0.55, 0.95].forEach((x) => dropS(s.t0 + x * sc)); kchime(s.t0 + 0.97 * sc, 392, [0, 4, 7, 12]); tone(ctx, sfx, { t: wl, dur: 0.3, freq: 440, glideTo: 880, type: "square", gain: 0.04, release: 0.2 }); flip(ws - 0.3); roll(s.t0, s.t1); riser(ctx, music, ws - 0.5, s.t1 - ws + 0.6, 0.07); }
  { const s = S("multi"), cap = s.t0 + 0.12; saucer(cap); kchime(cap + 0.05, 440, [0, 7, 12], 1.2); impact(ctx, big, cap, 0.4); stab(cap, 1.4); whoosh(ctx, sfx, cap + 0.4, 0.5, 0.15); }
  { const t0 = S("multi").t0 + 0.12, t1 = S("slowmo").t0; band(t0, t1, 1.2); for (let t = t0 + 0.5; t < t1; t += 0.22 + rnd() * 0.18) bumper(t, 0.75); roll(t0, t1, 1.4); }
  // ===== slow motion: a deep drone, a heartbeat, the ball rolling
  { const s = S("slowmo"); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(33), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 300, attack: 0.3 });
    for (let t = s.t0 + 0.15; t < s.t1 - 0.1; t += 0.6) heartbeat(ctx, sfx, t, 0.35); riser(ctx, music, s.t0, s.dur, 0.06); }
  // ===== JACKPOT
  { const s = S("jackpot"), cap = s.t0 + 0.08; saucer(cap); kchime(cap + 0.05, 523, [0, 4, 7, 12, 16], 1.4); impact(ctx, big, cap, 0.6); braam(ctx, big, cap, 45, 0.1); stab(cap, 1.5); band(cap, S("over").t0, 1.25); cheer(cap + 0.1, 2.0, 1.2); }
  { const s = S("tie"); [0, 0.12].forEach((d) => tone(ctx, sfx, { t: s.t0 + 0.15 + d, dur: 0.25, freq: 1046, type: "square", gain: 0.04, release: 0.15 })); }
  // ===== multiball over: the band thins; two drains; the last ball rolling
  { const s = S("over"), wl = wordT("s17", /^last/i); band(s.t0, wl, 0.8, false); drainS(s.t0 + 0.7); drainS(wl - 0.1); roll(s.t0, s.t1); for (let t = wl; t < s.t1; t += b) kick(ctx, music, t, 0.18); pad(ctx, music, wl, s.t1 - wl + 0.3, [45, 52, 57], { gain: 0.03, cutoff: 700, attack: 0.2, release: 0.3 }); }
  // ===== the slingshot: slow; the kick; +10
  { const s = S("sling"), hit = wordT("s18", /^clipped/i) + 0.25; tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(33), type: "sawtooth", gain: 0.04, cutoff: 260, attack: 0.1, release: 0.3 }); heartbeat(ctx, sfx, s.t0 + 0.1, 0.35);
    sling(hit, 1.4); impact(ctx, big, hit, 0.3); stab(hit, 1.2); roll(s.t0, s.t1); tone(ctx, sfx, { t: wordT("s18", /^ten/i), dur: 0.3, freq: 1046, glideTo: 1568, type: "square", gain: 0.04, release: 0.2 }); drainS(s.t1 - 0.2); }
  // ===== results, Lance
  { const s = S("results"); kchime(s.t0 + 0.05, 523, [0, 4, 7, 12, 16, 19, 24], 1.2); stab(s.t0 + 0.05, 1.4); cheer(s.t0, s.dur + 1.5, 1.4); band(s.t0, s.t1, 1.15); for (let i = 0; i < 6; i++) hiss(ctx, sfx, { t: s.t0 + 0.1 + i * 0.12, dur: 0.05, gain: 0.08, type: "highpass", freq: 2000 }); }
  { const s = S("fume"); band(s.t0, s.t1, 0.85); kettle(s.t0 + 0.4, s.dur - 0.2); const wf = wordT("s20", /^flipping/i); for (let t = wf - 0.2; t < s.t1; t += 1 / 8) flip(t, Math.round((t - wf) * 8) % 2); }
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
