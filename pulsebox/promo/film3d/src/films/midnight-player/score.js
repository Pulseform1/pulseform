// THE MIDNIGHT PLAYER sound. A sneaky tiptoe tune at night (music box, plucked bass, a soft clock tick) with
// crickets and an owl outside, and the computer's chiptunes leaking out of the library window. Mornings get birds
// and a puzzled little sting; each beaten game gets its win jingle. The trap: tin cans clinking, twelve deep bongs,
// silence, a long window creak, soft steps, a chair creak, the startup chime and three knuckle cracks. The reveal is
// a sting and a gasp. Then it turns warm: a slow guitar for "he wanted to be good enough to play with her", a chair
// scraping, the lamp clicking on, a two-player chiptune duet until sunrise, and the folk tune for "Bring snacks."
import { mtof, rnd, tone, hiss, pad, impact, whoosh, click, riser, kick, hat, clap, step, chime, ping, bird } from "../../audio.js";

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
  const pizz = (t, m, g = 0.03) => { tone(ctx, music, { t, dur: 0.25, freq: mtof(m), type: "triangle", gain: g, attack: 0.003, release: 0.22, cutoff: 900, cutoffTo: 300 }); };
  const mbox = (t, m, g = 0.012, d = 1.2) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.002, release: d * 0.9 }); tone(ctx, music, { t, dur: d * 0.5, freq: mtof(m) * 3.01, gain: g * 0.25, attack: 0.002, release: d * 0.45 }); tone(ctx, music, { t, dur: d * 0.3, freq: mtof(m) * 5.4, gain: g * 0.08, attack: 0.001, release: d * 0.25 }); };
  const whistle = (t, m, d, g = 0.012) => { for (const dt of [-5, 5]) tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g * 0.6, attack: 0.04, release: d * 0.5, detune: dt }); hiss(ctx, music, { t, dur: d, gain: g * 0.15, type: "bandpass", freq: mtof(m) * 2, q: 6, attack: 0.04, release: d * 0.5 }); };
  const bleep = (t, m, d = 0.08, g = 0.012, type = "square", bus = sfx, cut = 3200) => tone(ctx, bus, { t, dur: d, freq: mtof(m), type, gain: g, attack: 0.002, release: d * 0.6, cutoff: cut });
  const arp = (t, ms, st = 0.07, g = 0.01) => ms.forEach((m, i) => bleep(t + i * st, m, st * 1.2, g));
  const chip = (t0, t1, g = 1, root = 60, cut = 3200, P = [0, 7, 12, 7, 3, 10, 15, 10]) => { const b = 0.14; for (let i = 0, t = t0; t < t1; i++, t += b) { bleep(t, root + P[i % 8] + (Math.floor(i / 16) % 2 ? 5 : 0), b * 0.8, 0.0065 * g, "square", sfx, cut); if (i % 2 === 0) bleep(t, root - 24 + (Math.floor(i / 16) % 2 ? 5 : 0), b * 1.6, 0.006 * g, "triangle", sfx, cut); } };
  const winJingle = (t, g = 1) => { arp(t, [72, 76, 79, 84], 0.07, 0.011 * g); bleep(t + 0.3, 88, 0.4, 0.01 * g); };
  const keyClick = (t, g = 0.02) => { click(ctx, sfx, t, g); hiss(ctx, sfx, { t, dur: 0.015, gain: g * 0.5, type: "highpass", freq: 4000 }); };
  const typing = (t0, t1, g = 0.016) => { for (let t = t0; t < t1; t += 0.07 + rnd() * 0.09) keyClick(t, g * (0.6 + rnd() * 0.5)); };
  const startup = (t, g = 0.016) => { [60, 67, 72, 76].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.12, dur: 1.2, freq: mtof(m), gain: g, attack: 0.01, release: 1, cutoff: 3000 })); hiss(ctx, sfx, { t: t - 0.3, dur: 0.6, gain: g * 0.6, type: "bandpass", freq: 600, freqTo: 1800, q: 3 }); };
  const tick = (t0, t1, g = 0.02, every = 0.5) => { for (let t = t0, i = 0; t < t1; t += every, i++) { tone(ctx, sfx, { t, dur: 0.03, freq: i % 2 ? 2600 : 2200, gain: g, release: 0.025 }); hiss(ctx, sfx, { t, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000 }); } };
  const crickets = (t0, t1, g = 0.006) => { for (let t = t0; t < t1; t += 0.5 + rnd() * 0.5) { const f = 4200 + rnd() * 600, p = rnd() - 0.5; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.045, dur: 0.03, freq: f, gain: g, attack: 0.004, release: 0.02, pan: p }); } };
  const owl = (t, g = 0.016) => [[0, 0.32], [0.45, 0.18], [0.7, 0.5]].forEach(([o, d]) => tone(ctx, sfx, { t: t + o, dur: d, freq: 392, glideTo: 370, gain: g, attack: 0.06, release: d * 0.6, cutoff: 900, pan: -0.4 }));
  const clink = (t, g = 0.014) => { const f = 1900 + rnd() * 900; tone(ctx, sfx, { t, dur: 0.4, freq: f, gain: g, attack: 0.001, release: 0.35 }); tone(ctx, sfx, { t, dur: 0.25, freq: f * 2.7, gain: g * 0.4, attack: 0.001, release: 0.2 }); };
  const bong = (t, g = 0.05) => { tone(ctx, music, { t, dur: 3, freq: 110, gain: g, attack: 0.004, release: 2.8 }); tone(ctx, music, { t, dur: 2.2, freq: 220 * 1.003, gain: g * 0.45, attack: 0.004, release: 2 }); tone(ctx, music, { t, dur: 1.4, freq: 110 * 2.76, gain: g * 0.2, attack: 0.003, release: 1.2 }); hiss(ctx, sfx, { t, dur: 0.05, gain: g * 0.3, type: "lowpass", freq: 1500 }); };
  const creak = (t, d = 1.6, g = 0.02) => { for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * d * 0.28, dur: d * 0.35, freq: 220 + rnd() * 80, glideTo: 380 + rnd() * 120, type: "sawtooth", gain: g * (1 - i * 0.2), attack: 0.05, release: d * 0.15, cutoff: 1400, q: 6 }); hiss(ctx, sfx, { t, dur: d, gain: g * 0.3, type: "bandpass", freq: 900, freqTo: 1300, q: 8, attack: 0.1, release: 0.3 }); };
  const crack = (t, g = 0.04) => { for (let i = 0; i < 4; i++) { hiss(ctx, sfx, { t: t + i * 0.035 + rnd() * 0.02, dur: 0.015, gain: g * (1 - i * 0.15), type: "highpass", freq: 2200 }); tone(ctx, sfx, { t: t + i * 0.035, dur: 0.02, freq: 900 + rnd() * 500, gain: g * 0.3, release: 0.015 }); } };
  const murmur = (t0, t1, g = 0.012) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "bandpass", freq: 700, q: 1.2, attack: 0.4, release: 0.4 }); for (let t = t0; t < t1; t += 0.15 + rnd() * 0.25) tone(ctx, sfx, { t, dur: 0.12, freq: 180 + rnd() * 160, glideTo: 150 + rnd() * 100, type: "triangle", gain: g * 0.5, attack: 0.02, release: 0.08, cutoff: 900, pan: rnd() - 0.5 }); };
  const gasp = (t, g = 0.02) => hiss(ctx, sfx, { t, dur: 0.5, gain: g, type: "bandpass", freq: 1400, freqTo: 900, q: 1, attack: 0.05, release: 0.35 });
  const scrape = (t, d = 0.8, g = 0.02) => { hiss(ctx, sfx, { t, dur: d, gain: g, type: "bandpass", freq: 300, freqTo: 520, q: 3, attack: 0.05, release: 0.2 }); for (let x = t; x < t + d; x += 0.04) tone(ctx, sfx, { t: x, dur: 0.03, freq: 160 + rnd() * 50, type: "sawtooth", gain: g * 0.25, release: 0.02, cutoff: 700 }); };
  const crunch = (t, g = 0.02) => { for (let i = 0; i < 6; i++) hiss(ctx, sfx, { t: t + i * 0.03 + rnd() * 0.02, dur: 0.03, gain: g * (0.5 + rnd() * 0.5), type: "bandpass", freq: 2500 + rnd() * 2500, q: 1.5 }); };
  // the sneaky night tune: A minor, music box over plucked bass, half-speed tiptoe
  const SNEAK = [[0, 69], [0.5, 72], [1, 76], [1.5, 75], [2, 76], [3, 72], [3.5, 74], [4, 71], [5, 67], [5.5, 69], [6, 72], [7, 71]];
  const sneak = (t0, t1, { g = 1, bpm = 104, tickOn = true } = {}) => { const b = 60 / bpm, BAS = [45, 52, 45, 52, 43, 50, 44, 52];
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { pizz(t, BAS[i % 8], 0.028 * g); if (tickOn) tone(ctx, music, { t: t + b / 2, dur: 0.03, freq: 2400, gain: 0.004 * g, release: 0.02 }); }
    for (let r = t0; r < t1 - b * 2; r += b * 8) SNEAK.forEach(([o, m]) => { if (r + o * b < t1 - 0.2) mbox(r + o * b, m + 12, 0.01 * g); }); };
  // the warm town tune (from ONE COMPUTER): a folk shuffle in G
  const CH = { G: [55, 59, 62, 67, 71], C: [55, 60, 64, 67, 72], D: [57, 62, 66, 69, 74], Em: [55, 59, 64, 67, 71], Am: [57, 60, 64, 69, 72] }, ROOT = { G: 43, C: 48, D: 50, Em: 40, Am: 45 };
  const MEL = [[0, 74, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 71, 1], [3, 67, 1], [4, 69, 1], [5, 71, 0.5], [5.5, 72, 0.5], [6, 74, 2], [8, 72, 1], [9, 71, 1], [10, 69, 1], [11, 67, 1], [12, 69, 1.5], [13.5, 71, 0.5], [14, 67, 2]];
  const folk = (t0, t1, { g = 1, bpm = 112, prog = ["G", "C", "G", "D"], lead = true, perc = true } = {}) => { const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = prog[Math.floor(i / 4) % prog.length], beat = i % 4;
      if (beat === 0 || beat === 2) bass(t, ROOT[c] + (beat === 2 ? 7 : 0), b * 1.4, 0.026 * g); else strum(t, CH[c], 0.0075 * g, beat === 1);
      if (perc) { if (beat === 0 || beat === 2) kick(ctx, music, t, 0.04 * g); else clap(ctx, music, t, 0.018 * g); hat(ctx, music, t + b / 2, 0.01 * g); } }
    if (lead) for (let r = t0 + b * 4; r < t1 - b * 15; r += b * 16) MEL.forEach(([o, m, d]) => whistle(r + o * b, m, d * b * 0.95, 0.011 * g)); };
  const slowGuitar = (t0, t1, g = 1) => { const prog = [["Em", 0], ["C", 1], ["G", 2], ["D", 3]], b = 0.62; for (let i = 0, t = t0; t < t1 - 0.2; i++, t += b * 2) { const c = prog[i % 4][0]; bass(t, ROOT[c], b * 2, 0.022 * g); CH[c].forEach((m, j) => guitar(t + j * 0.12, m, 0.011 * g, 2.2, (j - 2) * 0.12)); } };

  // ------------------------------------------------------------------ night: someone is playing
  { const sp = span("hook", "locked"); if (sp) { crickets(sp[0], sp[1] + 0.3); sneak(sp[0] + 0.1, sp[1] + 0.2, { g: 0.85 }); chip(sp[0] + 0.2, sp[1], 0.5, 60, 900); owl(sp[0] + 0.6); } }
  if (S.locked) { const s = S.locked; for (let i = 0; i < 4; i++) clink(s.t0 + 0.25 + i * 0.09 + rnd() * 0.03, 0.01); tone(ctx, sfx, { t: s.t0 + 0.7, dur: 0.06, freq: 180, gain: 0.03, release: 0.05 }); impact(ctx, big, s.t0 + s.dur * 0.55, 0.06); }
  // morning: still warm, another game beaten
  { const sp = span("warm", "list"); if (sp) { for (let t = sp[0] + 0.3; t < sp[1]; t += 1.2 + rnd()) bird(ctx, sfx, t, 0.01); sneak(sp[0], sp[1] + 0.1, { g: 0.55, bpm: 112, tickOn: false }); } }
  if (S.warm) { const s = S.warm, c = wordT(s, "s1", /^warm/i, 0.75); hiss(ctx, sfx, { t: c - 0.2, dur: 1.2, gain: 0.008, type: "bandpass", freq: 300, q: 1, attack: 0.3, release: 0.5 }); tone(ctx, sfx, { t: c, dur: 0.5, freq: mtof(72), glideTo: mtof(77), gain: 0.012, attack: 0.02, release: 0.3, type: "triangle", cutoff: 1800 }); }
  if (S.win) { const s = S.win; chip(s.t0, s.t0 + 0.4, 0.8, 64); winJingle(s.t0 + 0.4); }
  if (S.list) { const s = S.list, tu = wordT(s, "s3", /^tuesday/i, 0.33), we = wordT(s, "s3", /^wednesday/i, 0.6);
    chip(s.t0, tu, 0.7, 62); winJingle(tu - 0.5, 0.8); chip(tu, we, 0.7, 57, 3200, [0, 3, 7, 10, 12, 10, 7, 3]); winJingle(we - 0.5, 0.8);
    const n = Math.max(0.6, (end(s) - we) / 3); for (let i = 0; i < 3; i++) { chip(we + i * n, we + (i + 0.6) * n, 0.8, 60 + i * 3); winJingle(we + (i + 0.6) * n, 0.8); } }
  // the kids get blamed; the trap
  if (S.blame) { const s = S.blame; murmur(s.t0, end(s), 0.016); for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: s.t0 + 0.3 + i * 0.35, dur: 0.2, freq: 180 - i * 15, type: "triangle", gain: 0.012, attack: 0.02, release: 0.15, cutoff: 1200 }); pizz(s.t0 + 0.1, 45, 0.04); pizz(s.t0 + 0.55, 44, 0.04); pizz(s.t0 + 1.0, 43, 0.04); }
  if (S.trap) { const s = S.trap, c = wordT(s, "s5", /^so$/i, 0.5); sneak(s.t0, end(s), { g: 0.7, tickOn: false }); chime(ctx, sfx, c + 0.2, 0.04); ping(ctx, music, c + 0.2, 0.02); }
  if (S.cans) { const s = S.cans, c = wordT(s, "s6", /^and$/i, 0.5); sneak(s.t0, end(s) + 0.2, { g: 0.8, bpm: 96 }); for (let i = 0; i < 6; i++) clink(s.t0 + 0.3 + i * 0.22 + rnd() * 0.06, 0.012); for (let t = c; t < c + 0.7; t += 0.23) step(ctx, sfx, t, 0.02); crickets(s.t0, end(s), 0.004); }
  // midnight
  if (S.midnight) { const s = S.midnight, c = wordT(s, "s7", /^twelve/i, 0.7); tick(s.t0, c, 0.026); pad(ctx, music, s.t0, s.dur + 0.4, [45, 52, 57], { gain: 0.01, cutoff: 700, attack: 0.5, release: 0.8, type: "sawtooth" }); for (let i = 0; i < 4; i++) bong(c + i * 0.55, 0.05 - i * 0.008); }
  if (S.window) { const s = S.window, c = wordT(s, "s8", /^then/i, 0.3), o = wordT(s, "s8", /^creaked/i, 0.7); tick(s.t0, c, 0.012); crickets(s.t0, end(s), 0.004); creak(o - 0.15, 1.9, 0.022); whoosh(ctx, sfx, o + 0.3, 1.4, 0.02); hiss(ctx, sfx, { t: o, dur: end(s) - o + 1, gain: 0.008, type: "bandpass", freq: 500, freqTo: 800, q: 2, attack: 0.5, release: 0.5 }); riser(ctx, sfx, c, end(s) - c + 0.2, 0.01); }
  if (S.climb) { const s = S.climb, a = wordT(s, "s9", /^sat/i, 0.4), b = wordT(s, "s9", /^cracked/i, 0.65); for (let t = s.t0 + 0.1; t < a; t += 0.4) step(ctx, sfx, t, 0.03); creak(a - 0.05, 0.5, 0.016); startup(a + 0.35, 0.014); crack(b + 0.1); crack(b + 0.45); crack(b + 0.75, 0.05);
    pad(ctx, music, s.t0, s.dur, [45, 48, 52], { gain: 0.01, cutoff: 600, attack: 0.3, release: 0.4, type: "sawtooth" }); }
  if (S.walt) { const s = S.walt, c = wordT(s, "s10", /^it$/i, 0.45); impact(ctx, big, s.t0 + 0.05, 0.12); tone(ctx, sfx, { t: s.t0 + 0.05, dur: 0.06, freq: 1200, gain: 0.03, release: 0.05 }); gasp(s.t0 + 0.1, 0.03);
    clink(s.t0 + 0.15, 0.02); clink(s.t0 + 0.22, 0.016); [57, 60, 64, 69].forEach((m, i) => mbox(c + 0.1 + i * 0.09, m + 12, 0.013)); tone(ctx, music, { t: c, dur: s.dur, freq: mtof(45), gain: 0.025, attack: 0.1, release: 0.5 }); }
  if (S.month) { const s = S.month, c = wordT(s, "s11", /^whole/i, 0.68); chip(s.t0, c, 0.6, 57); typing(s.t0 + 0.1, c, 0.012); winJingle(c - 0.5, 0.7); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: c + 0.15 + i * 0.08, dur: 0.05, freq: 900 + i * 60, gain: 0.006, release: 0.04 }); }
  // turning warm
  if (S.why) { const s = S.why, c = wordT(s, "s12", /^and$/i, 0.5); slowGuitar(s.t0, end(s) + 0.4, 0.9); for (let t = s.t0 + 0.4; t < c; t += 1.3 + rnd()) bird(ctx, sfx, t, 0.008); chip(s.t0, c, 0.3, 57, 1400); }
  if (S.chair) { const s = S.chair, c = wordT(s, "s13", /^she$/i, 0.42); slowGuitar(s.t0, end(s) + 0.2, 1); scrape(c + 0.2, 0.9); tone(ctx, sfx, { t: c + (end(s) - c) * 0.72, dur: 0.03, freq: 1800, gain: 0.03, release: 0.02 }); }
  { const sp = span("sunrise", "sunrise"); if (sp) { const s = S.sunrise, c = wordT(s, "s14", /^sun/i, 0.55); chip(sp[0], c + 0.6, 0.8, 60); chip(sp[0] + 0.07, c + 0.6, 0.5, 67, 2400, [12, 7, 3, 7, 0, 3, 7, 10]); typing(sp[0], c, 0.016);
    folk(c + 0.4, end(s) + 0.2, { g: 0.7, bpm: 104, lead: false, perc: false }); for (let t = c + 0.6; t < end(s); t += 0.6 + rnd() * 0.5) bird(ctx, sfx, t, 0.012); whistle(c + 0.6, 79, 0.8, 0.012); whistle(c + 1.4, 83, 1.2, 0.012); } }
  // the note
  if (S.note) { const s = S.note, c = wordT(s, "s15", /^note/i, 0.85); for (let t = s.t0 + 0.3; t < end(s); t += 1.1 + rnd()) bird(ctx, sfx, t, 0.01); sneak(s.t0, end(s), { g: 0.5, bpm: 112, tickOn: false }); hiss(ctx, sfx, { t: c, dur: 0.3, gain: 0.012, type: "bandpass", freq: 3000, q: 1 }); ping(ctx, music, c + 0.1, 0.02); }
  if (S.note2) { const s = S.note2, c = wordT(s, "s16", /^bring/i, 0.45); mbox(s.t0 + 0.1, 79, 0.016); mbox(s.t0 + 0.4, 83, 0.016); folk(c - 0.1, end(s) + 0.5, { g: 0.9, bpm: 116 }); for (let i = 0; i < 3; i++) crunch(c + 0.4 + i * 0.35, 0.02); chip(c, end(s), 0.5, 64); }
  if (S.ask) { const s = S.ask; crickets(s.t0, end(s) + 0.3); sneak(s.t0, end(s) + 0.2, { g: 0.7 }); chip(s.t0, end(s), 0.45, 60, 900); chip(s.t0 + 0.07, end(s), 0.3, 67, 900, [12, 7, 3, 7, 0, 3, 7, 10]); owl(s.t0 + s.dur * 0.6, 0.012); }
  // the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.16); folk(c.t0 + 0.3, dur - 0.5, { g: 0.85, bpm: 116, perc: true, lead: true });
    pad(ctx, music, c.t0, dur - c.t0, [55, 59, 62, 67], { gain: 0.012, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); chime(ctx, sfx, c.t0 + 0.2, 0.03); }
}
