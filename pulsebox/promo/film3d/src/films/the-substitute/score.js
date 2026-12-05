// THE SUBSTITUTE sound. A sneaky, bouncy classroom tune (marimba, plucked bass, a finger-snap groove, a little
// glockenspiel lead) under a sunny room: chalk taps on the board, the pull-down screen rattling down, a projector
// hum, keyboard clicks. Each kid's game gets its own bleeps: a ball thump and a net for Penalty Shootout, engines for
// Turbo Laps, a bouncing ball for Flop Hoops, pops for Combo Cubes, and a sad trombone each time the class loses.
// Theo's hand: a ticking wall clock and the music drops out. The duel is chiptune on top of a rising drum line,
// then the whole class cheering. Night: crickets, a quiet hum, the same tune slow on a lonely glockenspiel.
// "Rematch. Monday." gets a sly sting. The ending card is the full tune.
import { mtof, rnd, tone, hiss, pad, impact, whoosh, click, riser, kick, hat, clap, chime, ping } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac, n = 0) => { const l = line(id), w = l && l.words.filter((x) => re.test(x.w))[n]; return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const mallet = (t, m, g = 0.02, d = 0.7, pan = 0) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.002, release: d * 0.9, pan }); tone(ctx, music, { t, dur: d * 0.25, freq: mtof(m) * 4, gain: g * 0.22, attack: 0.001, release: d * 0.22, pan }); tone(ctx, music, { t, dur: d * 0.5, freq: mtof(m) * 10, gain: g * 0.05, attack: 0.001, release: d * 0.1, pan }); };
  const glock = (t, m, g = 0.012, d = 1.2, pan = 0) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.001, release: d * 0.95, pan }); tone(ctx, music, { t, dur: d * 0.6, freq: mtof(m) * 2.76, gain: g * 0.3, attack: 0.001, release: d * 0.5, pan }); };
  const pluck = (t, m, d, g = 0.03) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.004, release: d * 0.8, cutoff: 700, cutoffTo: 300 });
  const snap = (t, g = 0.014) => { hiss(ctx, music, { t, dur: 0.03, gain: g, type: "bandpass", freq: 2600, q: 2 }); tone(ctx, music, { t, dur: 0.02, freq: 1900, gain: g * 0.3, release: 0.015 }); };
  const bleep = (t, m, d = 0.08, g = 0.012, type = "square") => tone(ctx, sfx, { t, dur: d, freq: mtof(m), type, gain: g, attack: 0.002, release: d * 0.6, cutoff: 3200 });
  const arp = (t, ms, step = 0.07, g = 0.01) => ms.forEach((m, i) => bleep(t + i * step, m, step * 1.2, g));
  const chip = (t0, t1, g = 1, root = 60) => { const b = 0.14, P = [0, 7, 12, 7, 4, 11, 16, 11]; for (let i = 0, t = t0; t < t1; i++, t += b) { bleep(t, root + P[i % 8] + (Math.floor(i / 16) % 2 ? 5 : 0), b * 0.8, 0.006 * g); if (i % 2 === 0) bleep(t, root - 24 + (Math.floor(i / 16) % 2 ? 5 : 0), b * 1.6, 0.007 * g, "triangle"); } };
  const keyClick = (t, g = 0.02) => { click(ctx, sfx, t, g); hiss(ctx, sfx, { t, dur: 0.015, gain: g * 0.5, type: "highpass", freq: 4000 }); };
  const typing = (t0, t1, g = 0.016) => { for (let t = t0; t < t1; t += 0.07 + rnd() * 0.09) keyClick(t, g * (0.6 + rnd() * 0.5)); };
  const chalk = (t0, t1, g = 0.012) => { for (let t = t0; t < t1; t += 0.09 + rnd() * 0.14) { hiss(ctx, sfx, { t, dur: 0.06 + rnd() * 0.08, gain: g * (0.6 + rnd() * 0.5), type: "bandpass", freq: 3200 + rnd() * 1800, q: 3, attack: 0.005 }); if (rnd() < 0.3) tone(ctx, sfx, { t, dur: 0.02, freq: 900, gain: g * 0.6, release: 0.015 }); } };
  const tap = (t, g = 0.03) => { tone(ctx, sfx, { t, dur: 0.04, freq: 1100, gain: g, release: 0.03 }); hiss(ctx, sfx, { t, dur: 0.03, gain: g * 0.5, type: "bandpass", freq: 2500 }); };
  const bell = (t, d = 2.2, g = 0.012) => { for (let x = t; x < t + d; x += 0.05) tone(ctx, sfx, { t: x, dur: 0.05, freq: 1180 + rnd() * 30, type: "square", gain: g, release: 0.03, cutoff: 4000 }); tone(ctx, sfx, { t, dur: d, freq: 590, type: "triangle", gain: g * 0.5, attack: 0.01, release: 0.2 }); };
  const hum = (t, d, g = 0.006) => { if (d <= 0) return; tone(ctx, sfx, { t, dur: d, freq: 120, type: "sawtooth", gain: g, attack: 0.3, release: 0.4, cutoff: 500 }); hiss(ctx, sfx, { t, dur: d, gain: g * 0.5, type: "bandpass", freq: 1800, q: 0.5, attack: 0.3, release: 0.4 }); };
  const rattle = (t, d = 1.1, g = 0.014) => { for (let x = t; x < t + d; x += 0.035) tone(ctx, sfx, { t: x, dur: 0.03, freq: 300 + rnd() * 200, type: "square", gain: g * (1 - 0.6 * (x - t) / d), release: 0.02, cutoff: 1800 }); tone(ctx, sfx, { t: t + d, dur: 0.12, freq: 220, glideTo: 140, gain: g * 2, release: 0.1 }); };
  const kids = (t0, t1, g = 0.01) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "bandpass", freq: 900, q: 1.2, attack: 0.4, release: 0.4 }); for (let t = t0; t < t1; t += 0.12 + rnd() * 0.2) tone(ctx, sfx, { t, dur: 0.1, freq: 260 + rnd() * 260, glideTo: 220 + rnd() * 200, type: "triangle", gain: g * 0.5, attack: 0.02, release: 0.07, cutoff: 1600, pan: rnd() * 1.4 - 0.7 }); };
  const ooh = (t, g = 0.016) => { for (let i = 0; i < 5; i++) tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.7, freq: 300 + i * 55 + rnd() * 20, glideTo: 380 + i * 60, type: "triangle", gain: g * 0.4, attack: 0.08, release: 0.45, cutoff: 1300, pan: (i - 2) * 0.3 }); };
  const cheer = (t0, t1, g = 0.02) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g * 0.8, type: "bandpass", freq: 1100, q: 0.8, attack: 0.2, release: 0.6 });
    for (let t = t0 + 0.05; t < t1; t += 0.2 + rnd() * 0.3) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.09, dur: 0.09, freq: 520 + rnd() * 380, glideTo: 420, type: "triangle", gain: g * (1 - i * 0.25), attack: 0.01, release: 0.07, cutoff: 2400, pan: rnd() * 1.6 - 0.8 });
    for (let t = t0 + 0.1; t < t1; t += 0.06 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.03, gain: g * 0.5, type: "bandpass", freq: 1500 + rnd() * 900, q: 2, pan: rnd() * 1.6 - 0.8 }); };
  const trombone = (t, g = 0.014) => [[0, 58, 0.4], [0.42, 57, 0.4], [0.84, 56, 0.4], [1.26, 55, 1.1]].forEach(([o, m, d], i) => tone(ctx, sfx, { t: t + o, dur: d, freq: mtof(m), glideTo: i === 3 ? mtof(54.5) : 0, type: "sawtooth", gain: g, attack: 0.04, release: d * 0.4, cutoff: 1100 }));
  const thump = (t, g = 0.05) => { tone(ctx, sfx, { t, dur: 0.12, freq: 140, glideTo: 60, gain: g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.05, gain: g * 0.4, type: "lowpass", freq: 1500 }); };
  const net = (t, g = 0.016) => hiss(ctx, sfx, { t, dur: 0.35, gain: g, type: "bandpass", freq: 2400, freqTo: 1600, q: 1.5, attack: 0.01, release: 0.3 });
  const engine = (t, d, g = 0.01) => { tone(ctx, sfx, { t, dur: d, freq: 90, glideTo: 170, type: "sawtooth", gain: g, attack: 0.1, release: 0.3, cutoff: 900 }); tone(ctx, sfx, { t, dur: d, freq: 180, glideTo: 330, type: "square", gain: g * 0.4, attack: 0.1, release: 0.3, cutoff: 1200 }); };
  const bounce = (t, g = 0.03) => tone(ctx, sfx, { t, dur: 0.1, freq: 180, glideTo: 90, gain: g, release: 0.08 });
  const pop = (t, g = 0.018) => tone(ctx, sfx, { t, dur: 0.06, freq: 900 + rnd() * 400, glideTo: 1800, type: "sine", gain: g, release: 0.05 });
  const tick = (t0, t1, g = 0.02) => { for (let t = t0, i = 0; t < t1; t += 0.5, i++) { tone(ctx, sfx, { t, dur: 0.03, freq: i % 2 ? 2600 : 2200, gain: g, release: 0.025 }); hiss(ctx, sfx, { t, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000 }); } };
  const crickets = (t0, t1, g = 0.006) => { for (let t = t0; t < t1; t += 0.5 + rnd() * 0.5) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.06, dur: 0.04, freq: 4300 + rnd() * 200, gain: g, attack: 0.005, release: 0.03, pan: rnd() * 1.4 - 0.7 }); };
  const roll = (t, d, g = 0.02) => { for (let x = t; x < t + d; x += 0.05) hiss(ctx, sfx, { t: x, dur: 0.04, gain: g * (0.3 + 0.7 * (x - t) / d), type: "bandpass", freq: 1800, q: 0.8 }); };

  // the class tune: a sneaky bouncy groove in F, marimba chords, plucked bass, glock melody
  const CH = { F: [53, 57, 60, 65], Bb: [53, 58, 62, 65], C: [55, 60, 64, 67], Dm: [53, 57, 62, 65], Gm: [55, 58, 62, 67] }, ROOT = { F: 41, Bb: 46, C: 48, Dm: 38, Gm: 43 };
  const MEL = [[0, 72, 0.5], [0.5, 74, 0.5], [1, 72, 0.5], [1.5, 69, 0.5], [2, 65, 1], [3.5, 67, 0.5], [4, 69, 0.5], [4.5, 70, 0.5], [5, 69, 0.5], [5.5, 67, 0.5], [6, 64, 1.5],
    [8, 72, 0.5], [8.5, 74, 0.5], [9, 76, 0.5], [9.5, 77, 0.5], [10, 76, 0.75], [10.75, 74, 0.25], [11, 72, 1], [12, 70, 0.5], [12.5, 69, 0.5], [13, 67, 0.5], [13.5, 64, 0.5], [14, 65, 1.5]];
  const groove = (t0, t1, { g = 1, bpm = 116, prog = ["F", "Dm", "Bb", "C"], lead = true, perc = true } = {}) => {
    const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = prog[Math.floor(i / 4) % prog.length], beat = i % 4;
      pluck(t, ROOT[c] + (beat === 2 ? 7 : beat === 3 ? 12 : 0), b * 0.8, 0.028 * g);
      if (beat % 2 === 1) CH[c].forEach((m, k) => mallet(t + k * 0.01, m + 12, 0.0065 * g, 0.4, (k - 1.5) * 0.15));
      mallet(t + b / 2, CH[c][3] + 12, 0.004 * g, 0.25, 0.3);
      if (perc) { if (beat === 0) kick(ctx, music, t, 0.03 * g); if (beat === 1 || beat === 3) snap(t, 0.012 * g); hat(ctx, music, t + b / 2, 0.006 * g); } }
    if (lead) for (let r = t0 + b * 4; r < t1 - b * 15; r += b * 16) MEL.forEach(([o, m, d]) => glock(r + o * b, m, 0.011 * g, d * b * 1.6));
  };
  const lose = (s) => { const t = end(s) - 1.9; if (t > s.t0 + 1) { trombone(t, 0.012); ooh(t - 0.2, 0.01); } };

  // ------------------------------------------------------------------ the deal
  if (S.hook) { const s = S.hook; chalk(s.t0 + 0.2, s.t0 + 1.6, 0.012); tap(s.t0 + 1.65, 0.03); kids(s.t0, end(s), 0.004); pad(ctx, music, s.t0, s.dur + 0.3, [53, 60, 65, 69], { gain: 0.009, cutoff: 1200, attack: 0.4, release: 0.6, type: "triangle" }); }
  if (S.deal) { const s = S.deal, c = wordT(s, "h2", /^homework/i, 0.6); chalk(s.t0 + 0.3, c - 0.3, 0.01); tap(c - 0.2, 0.035); ooh(c + 0.3, 0.018); impact(ctx, big, c, 0.06); }
  { const sp = span("deal", "rules"); if (sp) groove(sp[0] + 0.2, sp[1], { g: 0.75, lead: false }); }
  if (S.screen) { const s = S.screen, c = wordT(s, "s1", /^typed/i, 0.55); rattle(s.t0 + 0.3, 1.2, 0.012); hum(s.t0 + 1.4, end(s) - s.t0 - 1.4, 0.005); typing(c, c + 1.6, 0.016); }
  if (S.rules) { const s = S.rules, c = wordT(s, "s2", /^tons/i, 0.2); ping(ctx, music, c - 0.1, 0.025); arp(c, [65, 69, 72, 77], 0.06, 0.01); hum(s.t0, s.dur, 0.004); kids(wordT(s, "s2", /^best/i, 0.7), end(s), 0.008); }
  // the kids lose, one by one
  { const sp = span("jake", "lunch"); if (sp) groove(sp[0], sp[1], { g: 0.7, bpm: 120 }); }
  if (S.jake) { const s = S.jake, c = wordT(s, "s3", /^she/i, 0.55); for (let i = 0; i < 4; i++) { const t = c + i * 0.55; thump(t, 0.04); net(t + 0.22, 0.012); } bleep(c - 0.5, 72, 0.1, 0.01); lose(s); }
  if (S.twins) { const s = S.twins, c = wordT(s, "s4", /^she/i, 0.5); engine(s.t0 + 0.4, c - s.t0 - 0.2, 0.009); engine(c, end(s) - c - 1.9, 0.007); arp(c - 0.2, [76, 79, 84], 0.05, 0.008); lose(s); }
  if (S.lily) { const s = S.lily, c = wordT(s, "s5", /^she/i, 0.45); for (let i = 0; i < 5; i++) bounce(s.t0 + 0.4 + i * 0.32, 0.025); net(c - 0.4, 0.014); bleep(c, 60, 0.3, 0.01, "triangle"); lose(s); }
  if (S.lunch) { const s = S.lunch; bell(s.t0 + 0.15, 1.8, 0.01); kids(s.t0 + 0.5, end(s), 0.012); }
  // Theo
  if (S.theo) { const s = S.theo; pad(ctx, music, s.t0, s.dur + 0.2, [50, 57, 62, 65], { gain: 0.012, cutoff: 900, attack: 0.5, release: 0.6, type: "triangle" }); pluck(s.t0 + 0.1, 38, 2, 0.03); for (let t = s.t0 + 0.6; t < end(s) - 0.4; t += 1.2) glock(t, [62, 65, 69, 65][Math.round((t - s.t0) / 1.2) % 4], 0.008, 1.4); }
  if (S.hand) { const s = S.hand, c = wordT(s, "s8", /^hand/i, 0.7); tick(s.t0, c, 0.02); hiss(ctx, sfx, { t: c - 0.05, dur: 0.25, gain: 0.02, type: "bandpass", freq: 900, freqTo: 1800, q: 1 }); impact(ctx, big, c, 0.08); chime(ctx, sfx, c + 0.05, 0.02); }
  if (S.pick) { const s = S.pick, c = wordT(s, "s9", /^combo/i, 0.7); for (let i = 0; i < 9; i++) hiss(ctx, sfx, { t: s.t0 + 0.2 + i * 0.06 + rnd() * 0.04, dur: 0.12, gain: 0.008, type: "bandpass", freq: 700 + rnd() * 400, q: 1, pan: rnd() * 1.6 - 0.8 }); ooh(s.t0 + 0.7, 0.012); keyClick(c - 0.3, 0.03); arp(c, [69, 72, 76, 81], 0.06, 0.01); riser(ctx, sfx, c, end(s) - c + 0.2, 0.012); }
  // the duel
  { const sp = span("duel", "combo"); if (sp) { chip(sp[0], sp[1], 0.9, 65); roll(sp[1] - 2.5, 2.5, 0.014); for (let t = sp[0]; t < sp[1] - 2.5; t += 0.43) kick(ctx, music, t, 0.035); } }
  if (S.duel) { const s = S.duel, l = line("s10"), th = l ? l.words.filter((w) => /^then/i.test(w.w)).map((w) => w.t) : []; for (let t = s.t0 + 0.3; t < (th[0] ?? end(s)); t += 0.35) pop(t, 0.01);
    th.forEach((t0, i) => { for (let k = 0; k < 4 + i * 4; k++) pop(t0 + 0.4 + k * 0.06, 0.014); arp(t0 + 0.5 + (4 + i * 4) * 0.06, [72 + i * 2, 76 + i * 2, 79 + i * 2], 0.05, 0.01); ooh(t0 + 0.7, 0.01 + i * 0.004); }); }
  if (S.combo) { const s = S.combo, c = wordT(s, "s11", /^biggest/i, 0.55); tick(s.t0 + 0.2, c - 0.3, 0.012); for (let k = 0; k < 22; k++) pop(c + k * 0.045, 0.016); arp(c + 1, [72, 76, 79, 84, 88, 91], 0.05, 0.012); impact(ctx, big, c + 1, 0.1); ooh(c + 0.9, 0.02); }
  if (S.won) { const s = S.won, c = wordT(s, "s12", /^won/i, 0.4); arp(c - 0.1, [77, 81, 84, 89], 0.07, 0.012); chime(ctx, sfx, c, 0.03); impact(ctx, big, c, 0.12); cheer(c + 0.05, end(s) + 0.4, 0.03); }
  { const sp = span("won", "shake"); if (sp) groove(S.won ? wordT(S.won, "s12", /^won/i, 0.4) + 0.1 : sp[0], sp[1] + 0.1, { g: 0.9, bpm: 128 }); }
  if (S.shake) { const s = S.shake, c = wordT(s, "s13", /^deal/i, 0.55, 1); hiss(ctx, sfx, { t: s.t0 + 0.5, dur: 0.15, gain: 0.012, type: "bandpass", freq: 1200 }); cheer(c, end(s) + 0.3, 0.026); bell(end(s) - 1.6, 1.4, 0.008); }
  // that night
  { const sp = span("night", "practice"); if (sp) { crickets(sp[0], sp[1] + 0.4, 0.006); pad(ctx, music, sp[0], sp[1] - sp[0] + 0.4, [41, 53, 57, 60], { gain: 0.012, cutoff: 700, attack: 1, release: 0.8, type: "triangle" }); const b = 60 / 80; MEL.slice(0, 11).forEach(([o, m, d]) => glock(sp[0] + 1 + o * b, m, 0.009, d * b * 1.8, -0.2)); } }
  if (S.practice) { const s = S.practice, c = wordT(s, "s15", /^playing/i, 0.5); hum(s.t0, s.dur, 0.004); for (let t = c; t < end(s); t += 0.3 + rnd() * 0.2) pop(t, 0.006); for (let t = c + 0.5; t < end(s); t += 0.8 + rnd() * 0.4) keyClick(t, 0.012); }
  if (S.rematch) { const s = S.rematch, c1 = wordT(s, "s16", /^rematch/i, 0.6), c2 = wordT(s, "s16", /^monday/i, 0.8); chalk(s.t0 + 0.4, c1 - 0.2, 0.011); tap(c1 - 0.05, 0.04); tap(c2 - 0.05, 0.04);
    [[0, 65], [0.18, 68], [0.36, 72]].forEach(([o, m]) => mallet(c2 + 0.2 + o, m, 0.02, 0.6)); pluck(c2 + 0.2, 41, 1.4, 0.04); impact(ctx, big, c2 + 0.2, 0.1); crickets(s.t0, c2, 0.004); }
  if (S.ask) { const s = S.ask; groove(s.t0 + 0.1, end(s) + 0.2, { g: 0.7, lead: false }); }
  // the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.16); groove(c.t0 + 0.3, dur - 0.5, { g: 0.85, bpm: 120 });
    pad(ctx, music, c.t0, dur - c.t0, [53, 57, 60, 65], { gain: 0.011, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); chime(ctx, sfx, c.t0 + 0.2, 0.03); }
}
