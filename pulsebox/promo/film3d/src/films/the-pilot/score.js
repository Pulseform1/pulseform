// THE PILOT sound. A warm, nostalgic theme in D (soft piano, a string pad, plucked bass, a hopeful whistled/flute
// lead) that starts proud (a distant airliner, a brass-ish fanfare for forty-one years), drops out cold for the day
// he's grounded (a clipboard tap, a low drone, the cap coming off), and comes back slowly. The room: a wall clock
// ticking, a distant jet he won't look up at, the laptop's chime. The game: soft wind whooshes, airy chimes, a rising
// arpeggio as the distance climbs. The door: a door swinging open, footsteps. The room watching: a murmur, then
// laughs and claps for each turn. Three o'clock: the grandfather clock strikes three, and a jaunty little march for
// flight school. Sunset: evening birds and crickets, the paper folded, a whoosh as it's thrown, and the full theme
// soaring as it glides into the sun. "I never stopped flying": the lead on its own, then the end card.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, hat, chime, ping, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac, n = 0) => { const l = line(id), w = l && l.words.filter((x) => re.test(x.w))[n]; return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const keys = (t, m, g = 0.05, d = 2.2) => piano(ctx, music, t, m, g, d);
  const bass = (t, m, d, g = 0.03) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.01, release: d * 0.7, cutoff: 500 });
  const flute = (t, m, d, g = 0.012) => { for (const dt of [-4, 4]) tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g * 0.6, attack: 0.06, release: d * 0.5, detune: dt }); hiss(ctx, music, { t, dur: d, gain: g * 0.12, type: "bandpass", freq: mtof(m) * 2, q: 8, attack: 0.05, release: d * 0.4 }); };
  const strings = (t, d, ms, g = 0.012, cutoff = 1500) => pad(ctx, music, t, d, ms, { gain: g, cutoff, attack: Math.min(1.2, d * 0.3), release: Math.min(1.4, d * 0.4), type: "sawtooth" });
  const brass = (t, m, d, g = 0.01) => { for (const dt of [-6, 6]) tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.05, release: d * 0.4, cutoff: 1600, cutoffTo: 1000, detune: dt }); };
  const tick = (t0, t1, g = 0.016) => { for (let t = t0, i = 0; t < t1; t += 0.5, i++) { tone(ctx, sfx, { t, dur: 0.03, freq: i % 2 ? 2500 : 2100, gain: g, release: 0.025 }); hiss(ctx, sfx, { t, dur: 0.02, gain: g * 0.4, type: "highpass", freq: 3000 }); } };
  const jet = (t, d, g = 0.012) => { hiss(ctx, sfx, { t, dur: d, gain: g, type: "lowpass", freq: 500, freqTo: 300, attack: d * 0.4, release: d * 0.5 }); tone(ctx, sfx, { t, dur: d, freq: 70, glideTo: 62, type: "sawtooth", gain: g * 0.3, attack: d * 0.4, release: d * 0.5, cutoff: 260 }); };
  const wind = (t, d, g = 0.01, f = 600) => { if (d > 0) hiss(ctx, sfx, { t, dur: d, gain: g, type: "bandpass", freq: f, freqTo: f * 1.6, q: 1.5, attack: d * 0.35, release: d * 0.45 }); };
  const swoosh = (t, g = 0.016, pan = 0) => whoosh(ctx, sfx, t, 0.55, g, pan);
  const keyClick = (t, g = 0.016) => { click(ctx, sfx, t, g); hiss(ctx, sfx, { t, dur: 0.015, gain: g * 0.5, type: "highpass", freq: 4000 }); };
  const typing = (t0, t1, g = 0.012) => { for (let t = t0; t < t1; t += 0.09 + rnd() * 0.12) keyClick(t, g * (0.6 + rnd() * 0.5)); };
  const startup = (t, g = 0.014) => [62, 69, 74, 78].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.1, dur: 1.1, freq: mtof(m), gain: g, attack: 0.01, release: 0.9, cutoff: 3000 }));
  const arp = (t, ms, step = 0.07, g = 0.01) => ms.forEach((m, i) => tone(ctx, sfx, { t: t + i * step, dur: step * 3, freq: mtof(m), type: "triangle", gain: g, attack: 0.003, release: step * 2.5, cutoff: 4000 }));
  const murmur = (t0, t1, g = 0.01) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "bandpass", freq: 650, q: 1.2, attack: 0.4, release: 0.4 }); for (let t = t0; t < t1; t += 0.18 + rnd() * 0.25) tone(ctx, sfx, { t, dur: 0.12, freq: 150 + rnd() * 140, glideTo: 130 + rnd() * 100, type: "triangle", gain: g * 0.45, attack: 0.02, release: 0.08, cutoff: 1100, pan: rnd() * 1.4 - 0.7 }); };
  const laugh = (t, g = 0.014) => { for (let i = 0; i < 5; i++) tone(ctx, sfx, { t: t + i * 0.13, dur: 0.1, freq: 300 + rnd() * 120 - i * 10, glideTo: 240, type: "triangle", gain: g * (1 - i * 0.12), attack: 0.01, release: 0.08, cutoff: 1800, pan: rnd() * 0.8 - 0.4 }); };
  const clap = (t0, t1, g = 0.012) => { for (let t = t0; t < t1; t += 0.06 + rnd() * 0.06) hiss(ctx, sfx, { t, dur: 0.03, gain: g * (0.6 + rnd() * 0.4), type: "bandpass", freq: 1400 + rnd() * 900, q: 2, pan: rnd() * 1.6 - 0.8 }); };
  const step = (t, g = 0.03) => { hiss(ctx, sfx, { t, dur: 0.08, gain: g, type: "lowpass", freq: 700 }); tone(ctx, sfx, { t, dur: 0.07, freq: 95, glideTo: 55, gain: g * 0.6 }); };
  const bong = (t, g = 0.03) => { for (const [m, k] of [[62, 1], [74, 0.35], [81, 0.15]]) tone(ctx, sfx, { t, dur: 3.2, freq: mtof(m), gain: g * k, attack: 0.004, release: 3 }); tone(ctx, sfx, { t, dur: 2.4, freq: mtof(62) * 2.76, gain: g * 0.12, attack: 0.004, release: 2 }); };
  const crickets = (t0, t1, g = 0.004) => { for (let t = t0; t < t1; t += 0.45 + rnd() * 0.5) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.06, dur: 0.04, freq: 4300 + rnd() * 200, gain: g, attack: 0.005, release: 0.03, pan: rnd() * 1.4 - 0.7 }); };
  const paper = (t, d = 0.8, g = 0.012) => { for (let x = t; x < t + d; x += 0.07 + rnd() * 0.08) hiss(ctx, sfx, { t: x, dur: 0.05 + rnd() * 0.05, gain: g * (0.5 + rnd() * 0.6), type: "bandpass", freq: 2500 + rnd() * 2500, q: 1.2 }); };

  // the theme: D major, 6/8-ish lilt at 84 bpm; the lead is a hopeful rising line
  const CH = { D: [50, 57, 62, 66], G: [55, 59, 62, 67], A: [57, 61, 64, 69], Bm: [59, 62, 66, 71], Em: [52, 59, 64, 67] }, ROOT = { D: 38, G: 43, A: 45, Bm: 47, Em: 40 };
  const MEL = [[0, 66, 1], [1, 69, 1], [2, 74, 2], [4, 73, 1], [5, 71, 1], [6, 69, 2], [8, 71, 1], [9, 74, 1], [10, 78, 1.5], [11.5, 76, 0.5], [12, 74, 3]];
  const theme = (t0, t1, { g = 1, bpm = 84, prog = ["D", "G", "Bm", "A"], lead = true, perc = false, str = true } = {}) => {
    const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = prog[Math.floor(i / 4) % prog.length], beat = i % 4;
      if (beat === 0) { bass(t, ROOT[c], b * 3.6, 0.026 * g); if (str) strings(t, b * 4, CH[c], 0.007 * g); }
      keys(t + (beat % 2) * b * 0.5, CH[c][(beat * 2 + 1) % 4] + 12, 0.022 * g, b * 2.4);
      if (perc) { if (beat === 0 || beat === 2) kick(ctx, music, t, 0.03 * g); hat(ctx, music, t + b / 2, 0.007 * g); } }
    if (lead) for (let r = t0 + b * 4; r < t1 - b * 14; r += b * 16) MEL.forEach(([o, m, d]) => flute(r + o * b, m, d * b * 0.95, 0.011 * g));
  };
  const march = (t0, t1, g = 1) => { const b = 60 / 112;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const c = ["D", "A", "D", "G"][Math.floor(i / 4) % 4], beat = i % 4;
      bass(t, ROOT[c] + (beat % 2 ? 7 : 0), b * 0.8, 0.028 * g); if (beat % 2) CH[c].slice(1).forEach((m) => brass(t, m, b * 0.45, 0.0035 * g));
      if (beat === 0) kick(ctx, music, t, 0.035 * g); hat(ctx, music, t + b / 2, 0.008 * g); }
    for (let r = t0 + b * 2; r < t1 - b * 8; r += b * 8) [[0, 74, 0.5], [0.5, 76, 0.5], [1, 78, 1], [2, 81, 1], [3, 78, 0.5], [3.5, 76, 0.5], [4, 74, 2]].forEach(([o, m, d]) => flute(r + o * b, m, d * b, 0.011 * g)); };

  // ------------------------------------------------------------------ the pilot
  if (S.hook) { const s = S.hook; jet(s.t0, s.dur + 1.2, 0.012); strings(s.t0, s.dur + 0.4, [50, 57, 62, 66], 0.012); [[0.3, 62], [0.6, 66], [0.9, 69], [1.3, 74]].forEach(([o, m]) => brass(s.t0 + o, m, 1.4, 0.007)); keys(s.t0 + 0.1, 38, 0.05, 3); }
  if (S.grounded) { const s = S.grounded, n = wordT(s, "h2", /^never/i, 0.6); hiss(ctx, sfx, { t: s.t0 + 0.2, dur: 0.05, gain: 0.02, type: "bandpass", freq: 1800 }); click(ctx, sfx, s.t0 + 0.5, 0.06);
    tone(ctx, music, { t: s.t0, dur: s.dur + 0.4, freq: mtof(38), type: "sawtooth", gain: 0.012, attack: 0.6, release: 1, cutoff: 260 }); impact(ctx, big, n, 0.08); keys(n + 0.1, 59, 0.05, 3.5); keys(n + 0.6, 54, 0.04, 3.5); }
  { const sp = span("pines", "pines"); if (sp) { tick(sp[0], sp[1], 0.014); strings(sp[0], sp[1] - sp[0] + 0.4, [47, 54, 59, 62], 0.009, 900); for (let t = sp[0] + 0.6; t < sp[1] - 0.5; t += 2.2) keys(t, [71, 69, 66][Math.round((t - sp[0]) / 2.2) % 3], 0.03, 2.4); jet(sp[0] + (sp[1] - sp[0]) * 0.55, (sp[1] - sp[0]) * 0.5, 0.008); } }
  // the laptop
  if (S.laptop) { const s = S.laptop, f = wordT(s, "s2", /^found/i, 0.6); tick(s.t0, f, 0.01); hiss(ctx, sfx, { t: s.t0 + 0.4, dur: 0.6, gain: 0.008, type: "bandpass", freq: 900 }); startup(s.t0 + 1.0, 0.012); typing(f - 0.6, f + 0.6); ping(ctx, music, f + 0.6, 0.02); }
  { const sp = span("laptop", "pick"); if (sp) theme(sp[0] + 0.8, sp[1] + 0.2, { g: 0.55, lead: false, str: false }); }
  if (S.pick) { const s = S.pick, p = wordT(s, "s3", /^paper/i, 0.7); for (let t = s.t0 + 0.3; t < p - 0.2; t += 0.35) keyClick(t, 0.02); chime(ctx, sfx, p, 0.025); arp(p + 0.1, [74, 78, 81, 86], 0.08, 0.012); }
  if (S.toy) { const s = S.toy, t0 = wordT(s, "s4", /^that/i, 0.55); tone(ctx, sfx, { t: t0 + 0.3, dur: 0.35, freq: 220, glideTo: 150, type: "triangle", gain: 0.014, attack: 0.02, release: 0.25, cutoff: 900 }); keys(t0 + 0.5, 57, 0.04, 2); keys(t0 + 0.75, 56, 0.035, 2); }
  // he flies
  { const sp = span("fly", "far"); if (sp) { theme(sp[0], sp[1] + 0.2, { g: 0.8, bpm: 92, perc: true }); wind(sp[0], sp[1] - sp[0], 0.008, 500); riser(ctx, sfx, sp[1] - 2.2, 2.2, 0.012); } }
  if (S.fly) { const s = S.fly; for (let t = s.t0 + 1.2; t < end(s); t += 1.0 + rnd() * 0.5) swoosh(t, 0.014, Math.sin(t) * 0.6); typing(s.t0 + 0.4, end(s), 0.01); }
  if (S.far) { const s = S.far, m = wordT(s, "s6", /^ever/i, 0.55); for (let i = 0; i < 14; i++) tone(ctx, sfx, { t: s.t0 + 0.2 + i * (m - s.t0) / 16, dur: 0.12, freq: mtof(62 + i * 2), type: "triangle", gain: 0.008, release: 0.1 }); chime(ctx, sfx, m, 0.03); impact(ctx, big, m, 0.08); }
  // the next Saturday
  { const sp = span("door", "door"); if (sp) theme(sp[0] + 0.2, sp[1] + 0.2, { g: 0.6, bpm: 88, lead: false }); }
  if (S.door) { const s = S.door, o = wordT(s, "s7", /^waiting/i, 0.35), d = wordT(s, "s7", /^did/i, 0.6); tone(ctx, sfx, { t: o, dur: 0.9, freq: 160, glideTo: 230, type: "sawtooth", gain: 0.006, attack: 0.1, release: 0.5, cutoff: 700 }); hiss(ctx, sfx, { t: o, dur: 0.9, gain: 0.01, type: "lowpass", freq: 900 });
    for (let i = 0; i < 5; i++) step(o + 0.4 + i * 0.36, 0.025); flute(d + 0.2, 78, 0.5, 0.012); flute(d + 0.7, 81, 0.9, 0.012); }
  { const sp = span("watch", "turns"); if (sp) { theme(sp[0], sp[1] + 0.2, { g: 0.85, bpm: 96, perc: true }); murmur(sp[0], sp[1], 0.01); } }
  if (S.watch) { const s = S.watch; for (let i = 0; i < 6; i++) step(s.t0 + 0.25 + i * 0.35, 0.016); for (let t = s.t0 + 1; t < end(s); t += 0.9) swoosh(t, 0.01); }
  if (S.turns) { const s = S.turns, th = (line("s9") ? line("s9").words.filter((w) => /^then/i.test(w.w)).map((w) => w.t) : []); [th[1], th[2], end(s) - 0.6].filter(Boolean).forEach((t, i) => { laugh(t - 0.3, 0.012); clap(t - 0.3, t + 0.5, 0.01 + i * 0.002); }); }
  // flight school at three
  if (S.lessons) { const s = S.lessons, th = wordT(s, "s10", /^three/i, 0.4); tick(s.t0, th, 0.018); [0, 1.1, 2.2].forEach((o) => bong(th + o, 0.026)); march(th + 0.6, end(s) + 0.3, 0.8); murmur(th + 0.6, end(s), 0.006); }
  // the bench at sunset
  { const sp = span("bench", "throw"); if (sp) { crickets(sp[0], sp[1] + 0.5); for (let t = sp[0] + 0.4; t < sp[1]; t += 1.3 + rnd() * 1.2) bird(ctx, sfx, t, 0.008); wind(sp[0], sp[1] - sp[0], 0.006, 400); strings(sp[0], sp[1] - sp[0] + 0.5, [50, 57, 62, 66, 69], 0.01, 1100); } }
  if (S.bench) { const s = S.bench; [[0.3, 74], [1.3, 73], [2.3, 69]].forEach(([o, m]) => keys(s.t0 + o, m, 0.03, 3)); }
  if (S.throw) { const s = S.throw, fo = wordT(s, "s12", /^folded/i, 0.3), th = wordT(s, "s12", /^threw/i, 0.78); paper(fo, Math.max(0.4, th - fo - 0.4), 0.012); whoosh(ctx, sfx, th + 0.05, 0.9, 0.03); riser(ctx, sfx, th - 0.3, end(s) - th + 0.5, 0.012); keys(s.t0 + 0.2, 66, 0.03, 3); }
  // the plane into the sun; "I never stopped flying"
  if (S.sky) { const s = S.sky, n = wordT(s, "s13", /^never/i, 0.5); theme(s.t0, (S.ask ? end(S.ask) : end(s)) + 0.4, { g: 1, bpm: 84, perc: false }); wind(s.t0, s.dur, 0.012, 700); impact(ctx, big, s.t0, 0.1); chime(ctx, sfx, n, 0.02); }
  if (S.ask) { const s = S.ask; crickets(s.t0, end(s), 0.004); }
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.16); theme(c.t0 + 0.3, dur - 0.4, { g: 0.85, bpm: 92, perc: true }); chime(ctx, sfx, c.t0 + 0.2, 0.03); }
}
