// ONE TEAR sound. A dry, hot little town: wind over dead grass, cicadas, a creaking windmill, and a sleepy front-porch
// folk tune (plucked guitar and a lazy bass in G) that turns comic for the town's attempts: knife chops and sobbing for
// the onions, a fiddle playing a sad tune in E minor (and Walt snoring), a tiny bell and a wheezy organ chord for the
// goldfish, popcorn crunching. Pip's three knocks. The music box plays June's song, a slow waltz; strings swell under
// the wobbling chin; one high note for the tear. Thunder, then the rain (the real sound of it hitting dust and tin),
// and June's song comes back as the whole band: guitar, strings, piano, the town cheering. A year later: birds, the
// windmill turning, the song bright and warm.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, hat, clap, step, chime, ping, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const guitar = (t, m, g = 0.02, d = 1.4, pan = 0) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: d * 0.95, cutoff: 2600, cutoffTo: 700, pan }); tone(ctx, music, { t, dur: d * 0.4, freq: mtof(m) * 2.005, type: "sine", gain: g * 0.3, attack: 0.002, release: d * 0.35, pan }); hiss(ctx, music, { t, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000, pan }); };
  const strum = (t, ch, g = 0.014, dn = true) => ch.forEach((m, i) => guitar(t + (dn ? i : ch.length - 1 - i) * 0.018, m, g, 1.6, (i - 2) * 0.12));
  const bass = (t, m, d, g = 0.03) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.01, release: d * 0.7, cutoff: 500 });
  const box = (t, m, g = 0.026, d = 1.6, pan = 0) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.002, release: d * 0.9, pan }); tone(ctx, music, { t, dur: d * 0.5, freq: mtof(m) * 3.01, gain: g * 0.18, attack: 0.001, release: d * 0.4, pan }); tone(ctx, music, { t, dur: d * 0.3, freq: mtof(m) * 5.4, gain: g * 0.06, attack: 0.001, release: d * 0.25, pan }); };
  const fiddle = (t, m, d, g = 0.016) => { for (const dt of [-7, 7]) tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.12, release: d * 0.4, cutoff: 2400, detune: dt });
    for (let x = t + 0.25; x < t + d; x += 0.18) tone(ctx, music, { t: x, dur: 0.18, freq: mtof(m) * 1.004, type: "sawtooth", gain: g * 0.25, attack: 0.06, release: 0.1, cutoff: 2000 }); };
  const strings = (t, d, ch, g = 0.012) => pad(ctx, music, t, d, ch, { gain: g, cutoff: 1500, attack: Math.min(1.2, d * 0.4), release: 1.2, type: "sawtooth" });
  const warm = (t, d, ch, g = 0.012) => pad(ctx, music, t, d, ch, { gain: g, cutoff: 900, attack: 0.8, release: 1, type: "triangle" });
  const wind = (t, d, g = 1) => { if (d <= 0) return; hiss(ctx, sfx, { t, dur: d, gain: 0.014 * g, type: "bandpass", freq: 500, freqTo: 900, q: 2, attack: d * 0.3, release: d * 0.4 }); hiss(ctx, sfx, { t, dur: d, gain: 0.008 * g, type: "lowpass", freq: 260, attack: 0.5, release: 0.5 }); };
  const cicadas = (t0, t1, g = 0.004) => { for (let t = t0; t < t1; t += 1.6 + rnd() * 1.4) { const d = 0.8 + rnd() * 1.2, f = 5200 + rnd() * 900, p = rnd() * 1.4 - 0.7; for (let x = t; x < Math.min(t + d, t1); x += 0.028) tone(ctx, sfx, { t: x, dur: 0.02, freq: f, gain: g * Math.sin(Math.PI * (x - t) / d), release: 0.012, pan: p }); } };
  const dry = (t0, t1, g = 1) => { wind(t0, t1 - t0, g); cicadas(t0, t1, 0.0035 * g); };
  const chop = (t, g = 0.05) => { tone(ctx, sfx, { t, dur: 0.06, freq: 180, glideTo: 90, gain: g, release: 0.05 }); hiss(ctx, sfx, { t, dur: 0.04, gain: g * 0.6, type: "bandpass", freq: 2200, q: 1.5 }); };
  const sob = (t, g = 0.018, pan = 0) => { for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.16, dur: 0.14, freq: 420 - i * 30, glideTo: 300 - i * 20, type: "triangle", gain: g * (1 - i * 0.2), attack: 0.02, release: 0.1, cutoff: 1800, pan }); };
  const snore = (t, g = 0.03) => { hiss(ctx, sfx, { t, dur: 1.0, gain: g, type: "bandpass", freq: 260, freqTo: 180, q: 4, attack: 0.5, release: 0.4 }); tone(ctx, sfx, { t, dur: 1.0, freq: 60, type: "sawtooth", gain: g * 0.4, attack: 0.5, release: 0.4, cutoff: 300 }); hiss(ctx, sfx, { t: t + 1.2, dur: 0.6, gain: g * 0.5, type: "highpass", freq: 1500, attack: 0.2, release: 0.3 }); };
  const knock = (t, g = 0.08) => { tone(ctx, sfx, { t, dur: 0.1, freq: 140, glideTo: 90, gain: g, release: 0.08 }); hiss(ctx, sfx, { t, dur: 0.05, gain: g * 0.5, type: "lowpass", freq: 1400 }); };
  const crunch = (t, g = 0.02) => { for (let i = 0; i < 5; i++) hiss(ctx, sfx, { t: t + i * 0.035 + rnd() * 0.02, dur: 0.03, gain: g * (0.5 + rnd() * 0.5), type: "highpass", freq: 2500 + rnd() * 2000 }); };
  const thunder = (t, g = 0.2, d = 3.2) => { hiss(ctx, big, { t, dur: 0.25, gain: g * 0.6, type: "highpass", freq: 1800, attack: 0.002, release: 0.2 }); hiss(ctx, big, { t: t + 0.05, dur: d, gain: g, type: "lowpass", freq: 220, freqTo: 70, attack: 0.08, release: d * 0.8 }); tone(ctx, big, { t, dur: d, freq: 48, glideTo: 30, gain: g * 0.7, attack: 0.1, release: d * 0.8 }); for (let i = 0; i < 6; i++) hiss(ctx, big, { t: t + 0.3 + i * 0.35 + rnd() * 0.2, dur: 0.6, gain: g * 0.35 * (1 - i / 7), type: "lowpass", freq: 160 }); };
  const rain = (t, d, g = 1) => { if (d <= 0) return; hiss(ctx, sfx, { t, dur: d, gain: 0.03 * g, type: "bandpass", freq: 2600, q: 0.5, attack: 0.6, release: 0.6 }); hiss(ctx, sfx, { t, dur: d, gain: 0.02 * g, type: "lowpass", freq: 700, attack: 0.6, release: 0.6 });
    for (let x = t; x < t + d; x += 0.03 + rnd() * 0.05) tone(ctx, sfx, { t: x, dur: 0.02, freq: 2000 + rnd() * 3000, gain: 0.004 * g, release: 0.015, pan: rnd() * 2 - 1 }); };
  const cheer = (t0, t1, g = 0.02) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g * 0.8, type: "bandpass", freq: 1100, q: 0.8, attack: 0.3, release: 0.6 });
    for (let t = t0 + 0.1; t < t1; t += 0.25 + rnd() * 0.4) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.1, dur: 0.09, freq: 480 + rnd() * 340, glideTo: 380, type: "triangle", gain: g * (1 - i * 0.25), attack: 0.01, release: 0.07, cutoff: 2200, pan: rnd() - 0.5 }); };
  const creakMill = (t0, t1, g = 0.01) => { for (let t = t0 + 0.3; t < t1; t += 2.2 + rnd()) tone(ctx, sfx, { t, dur: 0.5, freq: 330, glideTo: 410, type: "sawtooth", gain: g, attack: 0.1, release: 0.3, cutoff: 1600, q: 5, pan: 0.4 }); };

  // the porch tune: a lazy folk shuffle in G (G C G D), plucked bass + strums, a little guitar melody on top
  const CH = { G: [55, 59, 62, 67, 71], C: [55, 60, 64, 67, 72], D: [57, 62, 66, 69, 74], Em: [55, 59, 64, 67, 71], Am: [57, 60, 64, 69, 72] }, ROOT = { G: 43, C: 48, D: 50, Em: 40, Am: 45 };
  const folk = (t0, t1, { g = 1, bpm = 92, prog = ["G", "C", "G", "D"], lead = true, perc = false } = {}) => {
    const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = prog[Math.floor(i / 4) % prog.length], beat = i % 4;
      if (beat === 0 || beat === 2) bass(t, ROOT[c] + (beat === 2 ? 7 : 0), b * 1.6, 0.028 * g); else strum(t, CH[c], 0.008 * g, beat === 1);
      if (perc) { if (beat === 0 || beat === 2) kick(ctx, music, t, 0.05 * g); else clap(ctx, music, t, 0.025 * g); hat(ctx, music, t + b / 2, 0.012 * g); } }
    if (!lead) return;
    const MEL = [[0, 71], [1, 74], [2, 71], [3, 69], [4, 67], [6, 69], [7, 71], [8, 72], [9, 71], [10, 69], [12, 67], [13, 64], [14, 67]];
    for (let r = t0 + b * 4; r < t1 - b * 15; r += b * 16) MEL.forEach(([o, m]) => guitar(r + o * b, m, 0.016 * g, b * 2, 0.15));
  };
  // June's song: a slow, tender waltz (3/4) in C
  const JUNE = [[0, 76, 2], [2, 74, 1], [3, 72, 2], [5, 67, 1], [6, 69, 1.5], [7.5, 71, 0.5], [8, 72, 1], [9, 74, 3], [12, 76, 2], [14, 79, 1], [15, 77, 2], [17, 76, 1], [18, 74, 2], [20, 72, 1], [21, 72, 3]];
  const JCH = [[48, [60, 64, 67]], [43, [59, 62, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [48, [60, 64, 67]], [43, [59, 62, 65]], [41, [57, 60, 65]], [48, [55, 60, 64]]];
  const juneSong = (t0, t1, { g = 1, bpm = 84, inst = "box", lead = true } = {}) => {
    const b = 60 / bpm, play = (t, m, d, gg) => (inst === "box" ? box(t, m, 0.028 * gg, d * 1.6) : inst === "piano" ? piano(ctx, music, t, m, 0.03 * gg, d * 2) : (piano(ctx, music, t, m, 0.024 * gg, d * 2), fiddle(t, m, d, 0.009 * gg)));
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const [r, ch] = JCH[Math.floor(i / 3) % JCH.length], beat = i % 3;
      if (inst === "box") { if (beat === 0) box(t, r + 24, 0.01 * g, b * 2); else ch.forEach((m) => box(t, m, 0.0045 * g, b)); }
      else { if (beat === 0) { piano(ctx, music, t, r, 0.026 * g, b * 3); if (inst === "band") bass(t, r - 12, b * 2.5, 0.024 * g); } else ch.forEach((m) => piano(ctx, music, t, m, 0.008 * g, b * 1.2)); if (inst === "band" && beat === 1) strum(t, ch.concat(ch[0] + 12), 0.006 * g); } }
    if (lead) for (let r = t0; r < t1 - b * 2; r += b * 24) JUNE.forEach(([o, m, d]) => { const t = r + o * b; if (t + 0.2 < t1) play(t, m, d * b, g); });
  };

  // ------------------------------------------------------------------ three dry years
  { const sp = span("hook", "walt"); if (sp) { dry(sp[0], sp[1] + 0.2, 1); creakMill(sp[0], sp[1], 0.008); } }
  if (S.hook) { const s = S.hook; folk(s.t0 + 0.2, end(S.hook2 || s) + 0.1, { g: 0.7, lead: false }); whoosh(ctx, sfx, s.t0, 1.4, 0.02); }
  if (S.hook2) { const s = S.hook2, t3 = wordT(s, "h2", /^three/i, 0.6); impact(ctx, big, t3, 0.1); [74, 71, 67].forEach((m, i) => guitar(t3 + 0.05 + i * 0.18, m, 0.02, 1.6)); }
  if (S.dry) { const s = S.dry; [0, 0.33, 0.66].forEach((f, i) => { const t = s.t0 + s.dur * f; whoosh(ctx, sfx, t, 0.4, 0.015); guitar(t + 0.05, [62, 59, 55][i], 0.022, 2); bass(t + 0.05, [38, 35, 31][i] + 12, 1.6, 0.03); });
    hiss(ctx, sfx, { t: s.t0 + s.dur * 0.2, dur: 0.8, gain: 0.02, type: "bandpass", freq: 1800, q: 0.8, attack: 0.1, release: 0.5 }); }
  if (S.walt) { const s = S.walt, th = wordT(s, "s2", /^he$/i, 0.4); folk(s.t0, th, { g: 0.55, lead: false });
    for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.3 + i * 0.9, dur: 0.3, freq: 210, glideTo: 180, type: "sawtooth", gain: 0.006, attack: 0.08, release: 0.2, cutoff: 900 });   // the rocking chair
    strings(th, end(s) - th + 0.3, [48, 55, 60, 64], 0.01); [72, 71, 67, 64].forEach((m, i) => piano(ctx, music, th + 0.1 + i * 0.55, m, 0.024, 2.4)); }

  // ------------------------------------------------------------------ the town tries everything
  { const sp = span("onions", "funeral2"); if (sp) { wind(sp[0], sp[1] - sp[0], 0.6); cicadas(sp[0], sp[1], 0.002); } }
  { const sp = span("onions", "onions2"); if (sp) folk(sp[0] + 0.1, sp[1] + 0.2, { g: 0.85, bpm: 116, prog: ["G", "D", "G", "D"], perc: true }); }
  if (S.onions) { const s = S.onions, tb = wordT(s, "s3", /^baker/i, 0.5); for (let t = tb; t < end(s) + (S.onions2 ? S.onions2.dur : 0); t += 60 / 116 / 2) chop(t + rnd() * 0.02, 0.04); }
  if (S.onions2) { const s = S.onions2, tw = wordT(s, "s4", /^walt/i, 0.5); for (let i = 0; i < 4; i++) sob(s.t0 + 0.15 + i * 0.5, 0.02, -0.2); guitar(tw, 55, 0.03, 1.2); guitar(tw + 0.25, 54, 0.03, 1.4); }
  // the saddest song ever written (E minor, slow fiddle), the crowd sniffling, Walt snoring
  { const sp = span("fiddle", "fiddle2"); if (sp) { const b = 60 / 64, M = [[0, 76, 2], [2, 74, 1], [3, 71, 3], [6, 72, 1.5], [7.5, 71, 0.5], [8, 69, 2], [10, 67, 2], [12, 66, 3], [15, 64, 4]];
    M.forEach(([o, m, d]) => { const t = sp[0] + 0.3 + o * b * 0.5; if (t < sp[1]) fiddle(t, m, d * b * 0.5 + 0.1, 0.014); });
    strings(sp[0], sp[1] - sp[0] + 0.3, [40, 52, 55, 59], 0.008); piano(ctx, music, sp[0] + 0.2, 40, 0.03, 5); } }
  if (S.fiddle2) { const s = S.fiddle2, tw = wordT(s, "s6", /^walt/i, 0.5); for (let i = 0; i < 5; i++) sob(s.t0 + 0.1 + i * 0.4 + rnd() * 0.1, 0.014, rnd() - 0.5); snore(tw + 0.4, 0.03); if (end(s) - tw > 2.4) snore(tw + 2.2, 0.025); }
  if (S.funeral) { const s = S.funeral; for (let i = 0; i < 3; i++) { tone(ctx, sfx, { t: s.t0 + 0.4 + i * 1.3, dur: 2.2, freq: 880, gain: 0.02, attack: 0.002, release: 2 }); tone(ctx, sfx, { t: s.t0 + 0.4 + i * 1.3, dur: 1.4, freq: 2210, gain: 0.006, attack: 0.002, release: 1.2 }); }
    pad(ctx, music, s.t0 + 0.2, s.dur + (S.funeral2 ? S.funeral2.dur : 0), [52, 55, 59, 64], { gain: 0.012, cutoff: 1100, attack: 0.4, release: 0.6, type: "square" }); }
  if (S.funeral2) { const s = S.funeral2, tw = wordT(s, "s8", /^walt/i, 0.5); for (let i = 0; i < 6; i++) sob(s.t0 + 0.05 + i * 0.3 + rnd() * 0.1, 0.016, rnd() - 0.5);
    for (let t = tw + 0.3; t < end(s); t += 0.55) crunch(t, 0.018); guitar(tw, 67, 0.025, 1); guitar(tw + 0.2, 71, 0.025, 1.2); }
  if (S.smiles) { const s = S.smiles; dry(s.t0, end(s) + 0.2, 0.7); folk(s.t0 + 0.3, end(s), { g: 0.45, bpm: 80, lead: false, prog: ["C", "G", "Am", "D"] }); }

  // ------------------------------------------------------------------ Pip, the box, June's song
  { const sp = span("pip", "found"); if (sp) { wind(sp[0], sp[1] - sp[0], 0.5); cicadas(sp[0], sp[1], 0.002); creakMill(sp[0], sp[1], 0.008); } }
  if (S.pip) { const s = S.pip; for (let t = s.t0 + 0.2; t < s.t0 + s.dur * 0.55; t += 0.32) step(ctx, sfx, t, 0.03); [0.42, 0.5, 0.58].forEach((f) => step(ctx, sfx, s.t0 + s.dur * f + 0.4, 0.05, true));
    const tk = s.t0 + s.dur * 0.68; [0, 0.22, 0.44].forEach((d) => knock(tk + d)); piano(ctx, music, s.t0 + 0.3, 67, 0.02, 3); piano(ctx, music, s.t0 + 1.2, 64, 0.018, 3); }
  if (S.box) { const s = S.box; whoosh(ctx, sfx, s.t0 + 0.1, 0.5, 0.015); hiss(ctx, sfx, { t: s.t0 + 0.6, dur: 0.6, gain: 0.01, type: "bandpass", freq: 3000, attack: 0.1, release: 0.4 }); box(s.t0 + 0.5, 76, 0.02, 2.4); box(s.t0 + 1.1, 74, 0.016, 2.4); strings(s.t0, s.dur + 0.3, [48, 55, 60, 64], 0.008); }
  if (S.found) { const s = S.found; hiss(ctx, sfx, { t: s.t0 + s.dur * 0.3, dur: 0.6, gain: 0.02, type: "lowpass", freq: 900 }); tone(ctx, sfx, { t: s.t0 + s.dur * 0.3, dur: 0.4, freq: 150, glideTo: 220, type: "sawtooth", gain: 0.01, cutoff: 900 }); chime(ctx, sfx, s.t0 + s.dur * 0.45, 0.02); strings(s.t0, s.dur + 0.3, [45, 52, 57, 60], 0.008); }
  if (S.song) { const s = S.song, tp = wordT(s, "s13", /^pip/i, 0.4), tw = wordT(s, "s13", /^wound/i, 0.5); click(ctx, sfx, s.t0 + 0.3, 0.06); tone(ctx, sfx, { t: s.t0 + 0.3, dur: 0.6, freq: 300, glideTo: 380, type: "sawtooth", gain: 0.008, cutoff: 1400 });
    for (let i = 0; i < 6; i++) click(ctx, sfx, tw + i * 0.09, 0.03);
    const S2 = [S.song, S.chin, S.tear].filter(Boolean); juneSong(tw + 0.6, end(S2[S2.length - 1]) + 0.3, { inst: "box", g: 1, bpm: 80 }); }
  if (S.chin) { const s = S.chin; strings(s.t0 + 0.2, s.dur + (S.tear ? S.tear.dur : 0), [48, 55, 60, 64, 67], 0.012); riser(ctx, sfx, s.t0 + 0.5, s.dur + 0.5, 0.012); }
  if (S.tear) { const s = S.tear, tt = s.t0 + 0.5; ping(ctx, music, tt + 0.3, 0.04); tone(ctx, music, { t: tt, dur: 3, freq: mtof(84), gain: 0.012, attack: 0.6, release: 2 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.006, type: "lowpass", freq: 400, attack: 1, release: 0.5 }); }

  // ------------------------------------------------------------------ the sky goes dark; the rain
  if (S.thunder) { const s = S.thunder; wind(s.t0, s.dur + 0.4, 2.2); thunder(s.t0 + s.dur * 0.55, 0.22, 3.4); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.012, type: "lowpass", freq: 300, attack: 0.3 }); tone(ctx, music, { t: s.t0, dur: s.dur + 0.3, freq: 49, gain: 0.03, attack: 0.5, release: 0.6 }); }
  { const sp = span("rain", "laugh"); if (sp) { rain(sp[0] - 0.1, sp[1] - sp[0] + 0.6, 1); thunder(sp[0] + 0.1, 0.1, 2.6); } }
  if (S.rain) { const s = S.rain; riser(ctx, sfx, s.t0, s.dur * 0.6, 0.02); impact(ctx, big, s.t0 + s.dur * 0.62, 0.12); strum(s.t0 + s.dur * 0.62, CH.G, 0.02); strings(s.t0 + s.dur * 0.5, s.dur * 0.6, [55, 62, 67, 71], 0.012); }
  { const sp = span("town", "laugh"); if (sp) { juneSong(sp[0], sp[1] + 0.4, { inst: "band", g: 1.05, bpm: 100 }); strings(sp[0], sp[1] - sp[0] + 0.4, [48, 55, 60, 64], 0.01); } }
  if (S.town) { const s = S.town; cheer(s.t0, end(s) + 0.3, 0.022); for (let t = s.t0 + 0.2; t < end(s); t += 0.18) step(ctx, sfx, t + rnd() * 0.05, 0.02); for (let i = 0; i < 6; i++) clap(ctx, sfx, s.t0 + 0.5 + i * 0.3, 0.03); }
  if (S.laugh) { const s = S.laugh; for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.4 + i * 0.3, dur: 0.18, freq: 300 - i * 15, glideTo: 240, type: "triangle", gain: 0.012, attack: 0.02, release: 0.12, cutoff: 1500 }); }

  // ------------------------------------------------------------------ a year later
  { const sp = span("green", "ask"); if (sp) { for (let t = sp[0] + 0.5; t < sp[1]; t += 1.4 + rnd() * 1.6) bird(ctx, sfx, t, 0.012); wind(sp[0], sp[1] - sp[0], 0.35); creakMill(sp[0], sp[1], 0.006); } }
  if (S.green) { const s = S.green; juneSong(s.t0 + 0.1, end(s) + 0.3, { inst: "box", g: 1, bpm: 84 }); warm(s.t0, s.dur + 0.3, [48, 55, 64], 0.01); }
  { const sp = span("corn", "ask"); if (sp) { juneSong(sp[0], sp[1] + 0.4, { inst: "band", g: 0.95, bpm: 96 }); warm(sp[0], sp[1] - sp[0] + 0.4, [48, 55, 60, 64], 0.012); whoosh(ctx, sfx, sp[0], 1.2, 0.02); } }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.16); folk(c.t0 + 0.3, dur - 0.5, { g: 0.85, bpm: 112, perc: true, lead: true });
    pad(ctx, music, c.t0, dur - c.t0, [55, 59, 62, 67], { gain: 0.012, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); chime(ctx, sfx, c.t0 + 0.2, 0.03); }
}
