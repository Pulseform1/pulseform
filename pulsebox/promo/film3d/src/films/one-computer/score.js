// ONE COMPUTER sound. A sunny small-town folk shuffle (plucked guitar, bass, a little whistle-y lead) that keeps
// getting interrupted by the computer: a disk-drive whirr and a startup chime, mouse clicks, chiptune bleeps for each
// game (engines and tyres for Turbo Laps, pops for Combo Cubes, wind and a propeller for Sky Derby), a smoke alarm
// and a fire bell for the bread, a ticking clock at 2 AM, a gavel and a crowd murmuring for the meeting, a
// lightbulb "ding". The fair: a brass-band oompah, drum rolls, a crash for each tower that falls, then a fanfare and
// the whole town cheering. Ten startup chimes in a row. The ending is the folk tune with the band.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, hat, clap, step, chime, ping, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac, n = 0) => { const l = line(id), w = l && l.words.filter((x) => re.test(x.w))[n]; return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const guitar = (t, m, g = 0.02, d = 1.4, pan = 0) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: d * 0.95, cutoff: 2600, cutoffTo: 700, pan }); tone(ctx, music, { t, dur: d * 0.4, freq: mtof(m) * 2.005, type: "sine", gain: g * 0.3, attack: 0.002, release: d * 0.35, pan }); hiss(ctx, music, { t, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000, pan }); };
  const strum = (t, ch, g = 0.014, dn = true) => ch.forEach((m, i) => guitar(t + (dn ? i : ch.length - 1 - i) * 0.018, m, g, 1.6, (i - 2) * 0.12));
  const bass = (t, m, d, g = 0.03) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.01, release: d * 0.7, cutoff: 500 });
  const whistle = (t, m, d, g = 0.012) => { for (const dt of [-5, 5]) tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g * 0.6, attack: 0.04, release: d * 0.5, detune: dt }); hiss(ctx, music, { t, dur: d, gain: g * 0.15, type: "bandpass", freq: mtof(m) * 2, q: 6, attack: 0.04, release: d * 0.5 }); };
  const brass = (t, m, d, g = 0.012) => { for (const dt of [-6, 6]) tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.04, release: d * 0.4, cutoff: 1800, cutoffTo: 1100, detune: dt }); };
  const tuba = (t, m, d, g = 0.03) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.02, release: d * 0.6, cutoff: 420 });
  const bleep = (t, m, d = 0.08, g = 0.012, type = "square") => tone(ctx, sfx, { t, dur: d, freq: mtof(m), type, gain: g, attack: 0.002, release: d * 0.6, cutoff: 3200 });
  const arp = (t, ms, step = 0.07, g = 0.01) => ms.forEach((m, i) => bleep(t + i * step, m, step * 1.2, g));
  const chip = (t0, t1, g = 1, root = 60) => { const b = 0.14, P = [0, 7, 12, 7, 3, 10, 15, 10]; for (let i = 0, t = t0; t < t1; i++, t += b) { bleep(t, root + P[i % 8] + (Math.floor(i / 16) % 2 ? 5 : 0), b * 0.8, 0.0065 * g); if (i % 2 === 0) bleep(t, root - 24 + (Math.floor(i / 16) % 2 ? 5 : 0), b * 1.6, 0.006 * g, "triangle"); } };
  const keyClick = (t, g = 0.02) => { click(ctx, sfx, t, g); hiss(ctx, sfx, { t, dur: 0.015, gain: g * 0.5, type: "highpass", freq: 4000 }); };
  const typing = (t0, t1, g = 0.016) => { for (let t = t0; t < t1; t += 0.07 + rnd() * 0.09) keyClick(t, g * (0.6 + rnd() * 0.5)); };
  const mouseClick = (t, g = 0.03) => { tone(ctx, sfx, { t, dur: 0.02, freq: 2400, gain: g, release: 0.015 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.02, freq: 2000, gain: g * 0.6, release: 0.015 }); };
  const startup = (t, g = 0.016) => { [60, 67, 72, 76].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.12, dur: 1.2, freq: mtof(m), gain: g, attack: 0.01, release: 1, cutoff: 3000 })); hiss(ctx, sfx, { t: t - 0.3, dur: 0.6, gain: g * 0.6, type: "bandpass", freq: 600, freqTo: 1800, q: 3 }); };
  const drive = (t, d = 0.8, g = 0.01) => { for (let x = t; x < t + d; x += 0.05) tone(ctx, sfx, { t: x, dur: 0.04, freq: 140 + rnd() * 60, type: "square", gain: g, release: 0.03, cutoff: 900 }); };
  const engine = (t, d, g = 0.012) => { tone(ctx, sfx, { t, dur: d, freq: 90, glideTo: 170, type: "sawtooth", gain: g, attack: 0.1, release: 0.3, cutoff: 900 }); tone(ctx, sfx, { t, dur: d, freq: 180, glideTo: 330, type: "square", gain: g * 0.4, attack: 0.1, release: 0.3, cutoff: 1200 }); };
  const screech = (t, g = 0.012) => hiss(ctx, sfx, { t, dur: 0.4, gain: g, type: "bandpass", freq: 3200, freqTo: 2600, q: 6, attack: 0.02, release: 0.3 });
  const pop = (t, g = 0.02) => tone(ctx, sfx, { t, dur: 0.06, freq: 900 + rnd() * 400, glideTo: 1800, type: "sine", gain: g, release: 0.05 });
  const alarm = (t0, t1, g = 0.012) => { for (let t = t0; t < t1; t += 0.42) { tone(ctx, sfx, { t, dur: 0.18, freq: 3150, type: "square", gain: g, release: 0.04, cutoff: 5000 }); } };
  const tick = (t0, t1, g = 0.02) => { for (let t = t0, i = 0; t < t1; t += 0.5, i++) { tone(ctx, sfx, { t, dur: 0.03, freq: i % 2 ? 2600 : 2200, gain: g, release: 0.025 }); hiss(ctx, sfx, { t, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000 }); } };
  const gavel = (t, g = 0.09) => { tone(ctx, sfx, { t, dur: 0.12, freq: 180, glideTo: 110, gain: g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.05, gain: g * 0.6, type: "lowpass", freq: 1800 }); };
  const murmur = (t0, t1, g = 0.012) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "bandpass", freq: 700, q: 1.2, attack: 0.4, release: 0.4 }); for (let t = t0; t < t1; t += 0.15 + rnd() * 0.25) tone(ctx, sfx, { t, dur: 0.12, freq: 180 + rnd() * 160, glideTo: 150 + rnd() * 100, type: "triangle", gain: g * 0.5, attack: 0.02, release: 0.08, cutoff: 900, pan: rnd() - 0.5 }); };
  const cheer = (t0, t1, g = 0.02) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g * 0.8, type: "bandpass", freq: 1100, q: 0.8, attack: 0.3, release: 0.6 });
    for (let t = t0 + 0.1; t < t1; t += 0.25 + rnd() * 0.4) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.1, dur: 0.09, freq: 480 + rnd() * 340, glideTo: 380, type: "triangle", gain: g * (1 - i * 0.25), attack: 0.01, release: 0.07, cutoff: 2200, pan: rnd() - 0.5 }); };
  const gasp = (t, g = 0.02) => hiss(ctx, sfx, { t, dur: 0.5, gain: g, type: "bandpass", freq: 1400, freqTo: 900, q: 1, attack: 0.05, release: 0.35 });
  const crash = (t, g = 0.06) => { impact(ctx, big, t, g); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: t + i * 0.07 + rnd() * 0.04, dur: 0.12, freq: 220 - i * 20, glideTo: 120, type: "square", gain: g * 0.18, release: 0.1, cutoff: 1400 }); hiss(ctx, sfx, { t, dur: 0.5, gain: g * 0.3, type: "lowpass", freq: 900 }); };
  const roll = (t, d, g = 0.02) => { for (let x = t; x < t + d; x += 0.045) hiss(ctx, sfx, { t: x, dur: 0.04, gain: g * (0.4 + 0.6 * (x - t) / d), type: "bandpass", freq: 1800, q: 0.8 }); };
  const wind = (t, d, g = 1) => { if (d <= 0) return; hiss(ctx, sfx, { t, dur: d, gain: 0.008 * g, type: "bandpass", freq: 500, freqTo: 900, q: 2, attack: d * 0.3, release: d * 0.4 }); };
  // the town tune: a bouncy folk shuffle in G with a whistled lead
  const CH = { G: [55, 59, 62, 67, 71], C: [55, 60, 64, 67, 72], D: [57, 62, 66, 69, 74], Em: [55, 59, 64, 67, 71], Am: [57, 60, 64, 69, 72] }, ROOT = { G: 43, C: 48, D: 50, Em: 40, Am: 45 };
  const MEL = [[0, 74, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 71, 1], [3, 67, 1], [4, 69, 1], [5, 71, 0.5], [5.5, 72, 0.5], [6, 74, 2], [8, 72, 1], [9, 71, 1], [10, 69, 1], [11, 67, 1], [12, 69, 1.5], [13.5, 71, 0.5], [14, 67, 2]];
  const folk = (t0, t1, { g = 1, bpm = 112, prog = ["G", "C", "G", "D"], lead = true, perc = true } = {}) => {
    const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = prog[Math.floor(i / 4) % prog.length], beat = i % 4;
      if (beat === 0 || beat === 2) bass(t, ROOT[c] + (beat === 2 ? 7 : 0), b * 1.4, 0.026 * g); else strum(t, CH[c], 0.0075 * g, beat === 1);
      if (perc) { if (beat === 0 || beat === 2) kick(ctx, music, t, 0.04 * g); else clap(ctx, music, t, 0.018 * g); hat(ctx, music, t + b / 2, 0.01 * g); } }
    if (lead) for (let r = t0 + b * 4; r < t1 - b * 15; r += b * 16) MEL.forEach(([o, m, d]) => whistle(r + o * b, m, d * b * 0.95, 0.011 * g));
  };
  const oompah = (t0, t1, { g = 1, bpm = 120 } = {}) => { const b = 60 / bpm, prog = ["G", "D", "G", "C", "G", "D", "G", "G"];
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = prog[Math.floor(i / 4) % prog.length], beat = i % 4;
      if (beat % 2 === 0) tuba(t, ROOT[c] + (beat === 2 ? 7 : 0), b * 0.8, 0.026 * g); else CH[c].slice(1, 4).forEach((m) => brass(t, m, b * 0.5, 0.004 * g));
      if (beat === 0) kick(ctx, music, t, 0.04 * g); if (beat === 2) clap(ctx, music, t, 0.016 * g); } };
  const fanfare = (t, g = 1) => { [[0, 67, 0.2], [0.2, 67, 0.2], [0.4, 67, 0.2], [0.6, 72, 1.4]].forEach(([o, m, d]) => { brass(t + o, m, d, 0.016 * g); brass(t + o, m - 5, d, 0.01 * g); brass(t + o, m + 4, d, 0.008 * g); }); impact(ctx, big, t + 0.6, 0.12 * g); };

  // ------------------------------------------------------------------ the one computer
  if (S.hook) { const s = S.hook; startup(s.t0 + 0.15, 0.014); drive(s.t0 + 0.1, 0.7, 0.006); pad(ctx, music, s.t0, s.dur + 0.2, [55, 62, 67, 71], { gain: 0.01, cutoff: 1400, attack: 0.5, release: 0.6, type: "triangle" }); for (const f of [0.45, 0.75]) mouseClick(s.t0 + s.dur * f, 0.02); }
  if (S.line) { const s = S.line; folk(s.t0, end(s) + 0.1, { g: 0.8, lead: false, perc: false }); murmur(s.t0, end(s), 0.008); for (let t = s.t0 + 0.4; t < end(s); t += 1.3 + rnd()) bird(ctx, sfx, t, 0.01); whoosh(ctx, sfx, s.t0, 1.2, 0.015); }
  { const sp = span("arrive", "mayor"); if (sp) folk(sp[0] + 0.1, (S.mayor ? wordT(S.mayor, "s5", /^then/i, 0.48) : sp[1]) - 0.1, { g: 0.75, bpm: 112 }); }
  if (S.arrive) { const s = S.arrive, c = wordT(s, "s1", /^nobody/i, 0.5); hiss(ctx, sfx, { t: s.t0 + 0.3, dur: 0.6, gain: 0.012, type: "bandpass", freq: 1500, q: 0.6 }); startup(c - 0.1, 0.012); drive(c, 0.6, 0.006); for (let i = 0; i < 3; i++) keyClick(c + 0.8 + i * 0.5, 0.025); tone(ctx, sfx, { t: c + 1.6, dur: 0.25, freq: 200, type: "square", gain: 0.008, release: 0.2, cutoff: 800 }); }
  if (S.found) { const s = S.found, c = wordT(s, "s2", /^tons/i, 0.45); mouseClick(s.t0 + 0.6); ping(ctx, music, c - 0.15, 0.03); arp(c - 0.1, [72, 76, 79, 84], 0.06, 0.01); for (let t = c + 0.3; t < end(s); t += 0.45) mouseClick(t, 0.016); }
  if (S.sheriff) { const s = S.sheriff, c = wordT(s, "s3", /^instead/i, 0.55); chip(s.t0, end(s), 0.8, 64); engine(s.t0 + 0.1, s.dur * 0.5, 0.01); screech(s.t0 + s.dur * 0.45); engine(s.t0 + s.dur * 0.55, s.dur * 0.45, 0.008); for (let t = c; t < c + 1.4; t += 0.16) step(ctx, sfx, t, 0.03); }
  if (S.baker) { const s = S.baker, c = wordT(s, "s4", /^bread/i, 0.55); for (let t = s.t0 + 0.2; t < c; t += 0.22) pop(t, 0.012); arp(c - 0.6, [72, 76, 79, 84, 88], 0.05, 0.008); alarm(c, end(s) + 0.2, 0.01); hiss(ctx, sfx, { t: c, dur: s.dur, gain: 0.014, type: "lowpass", freq: 600, attack: 0.3 }); }
  if (S.mayor) { const s = S.mayor, c = wordT(s, "s5", /^then/i, 0.48); for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: s.t0 + 0.3 + i * 0.4, dur: 0.18, freq: 160 - i * 10, type: "triangle", gain: 0.012, attack: 0.02, release: 0.12, cutoff: 1200 });
    tick(c, end(s) + 0.1, 0.018); [0, 1].forEach((i) => { tone(ctx, sfx, { t: c + 0.15 + i * 1.1, dur: 2.2, freq: mtof(72), gain: 0.02, attack: 0.002, release: 2 }); tone(ctx, sfx, { t: c + 0.15 + i * 1.1, dur: 1.4, freq: mtof(72) * 2.76, gain: 0.006, attack: 0.002, release: 1.2 }); });
    chip(c + 0.2, end(s), 0.45, 57); pad(ctx, music, c, end(s) - c + 0.3, [45, 52, 57, 60], { gain: 0.01, cutoff: 900, attack: 0.4, release: 0.5, type: "triangle" }); typing(c + 0.3, end(s) - 0.2, 0.012); }
  if (S.line2) { const s = S.line2; folk(s.t0, end(s) + 0.2, { g: 0.85, bpm: 120 }); murmur(s.t0, end(s), 0.01); whoosh(ctx, sfx, s.t0 + 0.1, 1.4, 0.02); for (let t = s.t0 + 0.3; t < end(s); t += 0.6) tone(ctx, sfx, { t, dur: 0.05, freq: 1200, gain: 0.004, release: 0.04 }); }
  // the meeting
  { const sp = span("meeting", "vote"); if (sp) { murmur(sp[0], sp[1], 0.012); pad(ctx, music, sp[0], sp[1] - sp[0] + 0.3, [43, 50, 55, 59], { gain: 0.012, cutoff: 1000, attack: 0.5, release: 0.6, type: "sawtooth" }); bass(sp[0] + 0.1, 31, 2, 0.03); } }
  if (S.meeting) { const s = S.meeting, c = wordT(s, "s7", /^unplug/i, 0.55); [0, 0.25, 0.5].forEach((d) => gavel(s.t0 + 0.2 + d)); gavel(c - 0.1, 0.11); impact(ctx, big, c, 0.08); murmur(c, end(s), 0.016); }
  if (S.vote) { const s = S.vote, c = wordT(s, "s8", /^even/i, 0.45); for (let i = 0; i < 12; i++) hiss(ctx, sfx, { t: s.t0 + 0.15 + i * 0.07, dur: 0.1, gain: 0.01, type: "bandpass", freq: 900, q: 1 }); gavel(s.t0 + 1.2); mouseClick(c + 0.4, 0.04); mouseClick(c + 0.9, 0.035); guitar(c + 0.2, 67, 0.02, 1); guitar(c + 0.45, 66, 0.02, 1.4); }
  if (S.idea) { const s = S.idea; chime(ctx, sfx, s.t0 + s.dur * 0.38, 0.04); ping(ctx, music, s.t0 + s.dur * 0.38, 0.03); riser(ctx, sfx, s.t0 + s.dur * 0.4, s.dur * 0.6 + 0.2, 0.014); }
  // the fair
  { const sp = span("screen", "rules"); if (sp) { oompah(sp[0] + 0.1, sp[1], { g: 0.8 }); murmur(sp[0], sp[1], 0.008); } }
  if (S.screen) { const s = S.screen, c = wordT(s, "s10", /^giant/i, 0.55); tone(ctx, sfx, { t: c - 0.1, dur: 0.6, freq: 60, glideTo: 15000, type: "sine", gain: 0.006, attack: 0.01, release: 0.2 }); hiss(ctx, sfx, { t: c, dur: 0.3, gain: 0.02, type: "highpass", freq: 6000 }); startup(c + 0.15, 0.02); gasp(c + 0.3, 0.02); cheer(c + 0.5, end(s), 0.014); }
  if (S.rules) { const s = S.rules, c1 = wordT(s, "s11", /^everybody/i, 0.3), c2 = wordT(s, "s11", /^winner/i, 0.62); fanfare(s.t0 + 0.15, 0.7); for (let t = c1 + 0.1; t < c2 - 0.2; t += 0.12) hiss(ctx, sfx, { t, dur: 0.08, gain: 0.006, type: "bandpass", freq: 3000, q: 3 }); roll(c2, end(s) - c2, 0.016); }
  if (S.out) { const s = S.out, l = line("s12"), th = l ? l.words.filter((w) => /^then/i.test(w.w)).map((w) => w.t) : []; const b = [s.t0, th[0] ?? s.t0 + s.dur * 0.36, th[1] ?? s.t0 + s.dur * 0.68, end(s)];
    for (let i = 0; i < 3; i++) { const u0 = b[i], u1 = b[i + 1], f = u0 + (u1 - u0) * 0.45; chip(u0, f, 0.6, 60 + i * 2); for (let t = u0 + 0.1; t < f; t += 0.3) bleep(t, 79 + (i % 2) * 2, 0.06, 0.008); crash(f, 0.05); [67, 63, 60, 55].forEach((m, j) => bleep(f + 0.15 + j * 0.13, m, 0.12, 0.009, "square")); gasp(f + 0.05, 0.018); } }
  if (S.final) { const s = S.final; roll(s.t0, s.dur * 0.6, 0.012); pad(ctx, music, s.t0, s.dur + 0.3, [50, 57, 62, 66], { gain: 0.013, cutoff: 1400, attack: 0.3, release: 0.6, type: "sawtooth" }); tone(ctx, music, { t: s.t0, dur: s.dur + 0.3, freq: mtof(38), gain: 0.03, attack: 0.3, release: 0.5 }); }
  if (S.never) { const s = S.never; murmur(s.t0, end(s), 0.012); for (let i = 0; i < 4; i++) bleep(s.t0 + 0.4 + i * 0.5, 64 - i * 2, 0.15, 0.007, "triangle"); tone(ctx, sfx, { t: s.t0 + s.dur * 0.55, dur: 0.6, freq: 400, glideTo: 250, type: "triangle", gain: 0.012, attack: 0.02, release: 0.4, cutoff: 1500 }); riser(ctx, sfx, s.t0 + 0.2, s.dur + 0.4, 0.016); }
  if (S.won) { const s = S.won, c = line("s15") ? line("s15").t : s.t0 + s.dur * 0.3; chip(s.t0, c, 1.0, 64); for (let t = s.t0; t < c; t += 0.09) bleep(t, 72 + Math.floor((t - s.t0) / 0.09) % 12, 0.06, 0.006); fanfare(c - 0.6, 1); cheer(c, end(s) + 0.3, 0.03); for (let i = 0; i < 10; i++) clap(ctx, sfx, c + 0.3 + i * 0.17, 0.02); }
  { const sp = span("stays", "stays"); if (sp) { oompah(sp[0], sp[1] + 0.2, { g: 0.9, bpm: 132 }); cheer(sp[0], sp[1], 0.018); } }
  if (S.stays) { const s = S.stays, c = wordT(s, "s16", /^stays/i, 0.7); impact(ctx, big, c, 0.1); brass(c, 79, 1.2, 0.012); brass(c, 74, 1.2, 0.01); }
  // ten more, still a line
  if (S.ten) { const s = S.ten; for (let i = 0; i < 11; i++) { const t = s.t0 + 0.15 + i * 0.12; tone(ctx, sfx, { t, dur: 0.6, freq: mtof(72 + (i % 4) * 2), gain: 0.008, attack: 0.01, release: 0.5, pan: (i / 10 - 0.5) }); } typing(s.t0 + 1.0, end(s), 0.02); folk(s.t0 + 0.3, end(s) + 0.2, { g: 0.85, bpm: 120 }); }
  { const sp = span("still", "ask"); if (sp) { folk(sp[0], sp[1] + 0.3, { g: 0.95, bpm: 120 }); murmur(sp[0], sp[1], 0.008); for (let t = sp[0] + 0.5; t < sp[1]; t += 1.4 + rnd()) bird(ctx, sfx, t, 0.01); wind(sp[0], sp[1] - sp[0], 0.5); } }
  if (S.still) { const s = S.still, c = wordT(s, "s18", /^still/i, 0.75); guitar(c, 67, 0.03, 1); guitar(c + 0.25, 71, 0.03, 1); guitar(c + 0.5, 74, 0.03, 1.6); }
  if (S.ask) { const s = S.ask; for (let t = s.t0 + 0.6; t < end(s); t += 0.9) tone(ctx, sfx, { t, dur: 0.06, freq: 900 + rnd() * 200, gain: 0.006, release: 0.05 }); }
  // the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.16); folk(c.t0 + 0.3, dur - 0.5, { g: 0.85, bpm: 120, perc: true, lead: true });
    pad(ctx, music, c.t0, dur - c.t0, [55, 59, 62, 67], { gain: 0.012, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); chime(ctx, sfx, c.t0 + 0.2, 0.03); }
}
