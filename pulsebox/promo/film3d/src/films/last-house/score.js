// THE LAST HOUSE sound. Halloween night on Main Street: wind, crickets, a far dog, kids laughing down the block, and a
// little music box (celesta) playing a spooky waltz in A minor over low strings. The porch light buzzing on is an
// electric flicker; the dare is a chant of claps; every step is a long wooden creak; the door opening is a groaning
// hinge and warm air. When the old man speaks the waltz turns warm (piano, soft strings, A major). "Who were you
// talking to?" stops everything: a cold sting. The light clicking off, the boards (a low hit and a held breath), the
// wrapper's date (a reversed swell and a music-box note gone flat). Then a quiet piano for the secret, and the last part
// is the waltz played warm and bright for every kid in town, with the light flickering on and the door opening again.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, step, chime, ping, heartbeat, braam } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const box = (t, m, g = 0.028, d = 1.6, pan = 0) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.002, release: d * 0.9, pan }); tone(ctx, music, { t, dur: d * 0.5, freq: mtof(m) * 3.01, gain: g * 0.18, attack: 0.001, release: d * 0.4, pan }); tone(ctx, music, { t, dur: d * 0.3, freq: mtof(m) * 5.4, gain: g * 0.06, attack: 0.001, release: d * 0.25, pan }); };
  const cello = (t, m, d, g = 0.02) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: g, attack: 0.25, release: d * 0.5, cutoff: 700 }); tone(ctx, music, { t, dur: d, freq: mtof(m) * 1.003, type: "sawtooth", gain: g * 0.6, attack: 0.3, release: d * 0.5, cutoff: 600 }); };
  const wind = (t, d, g = 1) => { if (d <= 0) return; hiss(ctx, sfx, { t, dur: d, gain: 0.018 * g, type: "bandpass", freq: 420, freqTo: 700, q: 2.5, attack: d * 0.4, release: d * 0.5 }); hiss(ctx, sfx, { t, dur: d, gain: 0.01 * g, type: "lowpass", freq: 300, attack: 0.6, release: 0.6 }); };
  const crickets = (t0, t1, g = 0.006) => { for (let t = t0; t < t1; t += 0.55 + rnd() * 0.4) { const f = 4300 + rnd() * 500, p = rnd() * 1.4 - 0.7; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.045, dur: 0.03, freq: f, gain: g, attack: 0.004, release: 0.02, pan: p }); } };
  const night = (t0, t1, g = 1) => { wind(t0, t1 - t0, g); crickets(t0, t1, 0.006 * g); };
  const laughs = (t0, t1, g = 0.012) => { for (let t = t0 + 0.3; t < t1; t += 0.9 + rnd() * 1.2) for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: t + i * 0.11, dur: 0.08, freq: 520 + rnd() * 260, glideTo: 420, type: "triangle", gain: g * (1 - i * 0.2), attack: 0.01, release: 0.06, cutoff: 2200, pan: rnd() - 0.5 }); };
  const creak = (t, g = 0.05, d = 0.55) => { const f = 160 + rnd() * 120; for (let x = t; x < t + d; x += 0.012 + rnd() * 0.01) tone(ctx, sfx, { t: x, dur: 0.012, freq: f * (1 + (x - t) * 0.6), type: "sawtooth", gain: g * (0.5 + rnd() * 0.5) * Math.sin(Math.PI * (x - t) / d), release: 0.01, cutoff: 1800 }); hiss(ctx, sfx, { t, dur: d, gain: g * 0.15, type: "bandpass", freq: 900, q: 3 }); };
  const hinge = (t, d = 1.1, g = 0.05) => { tone(ctx, sfx, { t, dur: d, freq: 340, glideTo: 520, type: "sawtooth", gain: g * 0.5, attack: 0.1, release: 0.3, cutoff: 2400, q: 6 }); creak(t + 0.05, g, d * 0.9); };
  const flicker = (t, d = 0.5, g = 0.04) => { for (let x = t; x < t + d; x += 0.04 + rnd() * 0.05) { click(ctx, sfx, x, g * 0.4); tone(ctx, sfx, { t: x, dur: 0.03, freq: 120, type: "sawtooth", gain: g * 0.4, release: 0.02, cutoff: 1500 }); } tone(ctx, sfx, { t: t + d, dur: 1.6, freq: 120, type: "sawtooth", gain: g * 0.12, attack: 0.05, release: 0.6, cutoff: 900 }); };
  const sting = (t, g = 0.06) => { [69, 70, 75, 76].forEach((m, i) => tone(ctx, music, { t, dur: 1.8, freq: mtof(m + 12), type: "sawtooth", gain: g * 0.25, attack: 0.005, release: 1.6, cutoff: 3500, pan: (i - 1.5) * 0.3 })); tone(ctx, music, { t, dur: 2.4, freq: mtof(33), gain: g * 1.2, attack: 0.005, release: 2 }); hiss(ctx, big, { t, dur: 0.5, gain: g * 0.6, type: "highpass", freq: 3000, attack: 0.002, release: 0.4 }); };
  const warmPad = (t, d, ch, g = 0.018) => pad(ctx, music, t, d, ch, { gain: g, cutoff: 1200, attack: 0.8, release: 0.9, type: "sawtooth" });
  const coldPad = (t, d, ch = [45, 52, 57, 60], g = 0.012) => pad(ctx, music, t, d, ch, { gain: g, cutoff: 520, attack: 1.2, release: 1, type: "sawtooth" });

  // the waltz: 3/4, a music-box tune over a low oom-pah; mood 'spooky' (A minor) | 'warm' (A major) | 'bright'
  const TUNE = [[0, 76, 1], [1, 72, 0.5], [1.5, 71, 0.5], [2, 69, 1], [3, 72, 1], [4, 76, 1], [5, 81, 1], [6, 80, 2], [8, 76, 1], [9, 74, 1], [10, 72, 1], [11, 71, 1], [12, 69, 3]];
  const waltz = (t0, t1, { g = 1, bpm = 108, mood = "spooky", lead = true, low = true } = {}) => {
    const b = 60 / bpm, maj = mood !== "spooky", shift = (m) => (maj && [72, 60, 84].includes(m) ? m + 1 : maj && [77, 65].includes(m) ? m + 1 : m);
    const ROOTS = maj ? [45, 50, 52, 45] : [45, 41, 40, 45], CH = maj ? [[61, 64, 69], [62, 66, 69], [64, 68, 71], [61, 64, 69]] : [[60, 64, 69], [60, 65, 69], [59, 64, 68], [60, 64, 69]];
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const bar = Math.floor(i / 3) % 4, beat = i % 3;
      if (low) { if (beat === 0) { (mood === "spooky" ? cello : (x, m, d, gg) => piano(ctx, music, x, m, gg * 1.6, d * 1.5))(t, ROOTS[bar] - (mood === "spooky" ? 12 : 0), b * 2.6, 0.022 * g); }
        else CH[bar].forEach((m, j) => (mood === "spooky" ? box(t, m - 12, 0.006 * g, b * 0.8, (j - 1) * 0.3) : piano(ctx, music, t, m - 12, 0.011 * g, b * 1.2))); }
      if (mood === "bright" && beat === 0) { kick(ctx, music, t, 0.06 * g); } if (mood === "bright" && beat) hat(ctx, music, t, 0.02 * g);
    }
    if (!lead) return;
    for (let r = t0 + b * 3; r < t1 - b * 6; r += b * 15) TUNE.forEach(([o, m, d]) => { const t = r + o * b; if (t + d * b < t1) (mood === "spooky" ? box(t, m, 0.026 * g, d * b * 1.6, 0.15) : mood === "warm" ? piano(ctx, music, t, shift(m), 0.026 * g, d * b * 2) : box(t, shift(m), 0.03 * g, d * b * 1.5, 0.1)); });
  };

  // ------------------------------------------------------------------ the street, the dark house
  { const sp = span("hook", "dare"); if (sp) night(sp[0], sp[1] + 0.2, 1); }
  if (S.hook) { const s = S.hook; laughs(s.t0, end(s), 0.012); for (let t = s.t0 + 0.1; t < end(s); t += 0.36) step(ctx, sfx, t + rnd() * 0.08, 0.012);
    waltz(s.t0 + 0.15, end(S.hook2 || s) + 0.2, { g: 0.85, bpm: 104 }); coldPad(s.t0, s.dur + (S.hook2 ? S.hook2.dur : 0) + 0.3); }
  if (S.hook2) { const s = S.hook2, tf = wordT(s, "h2", /^forty/i, 0.7); impact(ctx, big, tf, 0.16); braam(ctx, big, tf, 33, 0.07); box(tf + 0.05, 81, 0.03, 2.4); box(tf + 0.08, 82, 0.012, 2.4); }
  if (S.light) { const s = S.light, tl0 = wordT(s, "s1", /^light/i, 0.6) - 0.3; coldPad(s.t0, s.dur + 0.2, [45, 51, 57], 0.012); box(s.t0 + 0.2, 69, 0.022, 1.6); box(s.t0 + 0.8, 72, 0.02, 1.6);
    flicker(tl0, 0.5, 0.05); riser(ctx, sfx, tl0 + 0.1, 0.6, 0.03); chime(ctx, sfx, tl0 + 0.55, 0.025); }
  if (S.dare) { const s = S.dare; for (let i = 0; i < 6; i++) { clap(ctx, sfx, s.t0 + 0.3 + i * 0.35, 0.05); if (i % 2 === 0) kick(ctx, music, s.t0 + 0.3 + i * 0.35, 0.05); } laughs(s.t0, end(s), 0.016);
    waltz(s.t0, end(s) + 0.2, { g: 0.7, bpm: 128, lead: false }); }

  // ------------------------------------------------------------------ the steps and the door
  { const sp = span("steps", "oldman"); if (sp) { wind(sp[0], sp[1] - sp[0] + 0.2, 0.8); coldPad(sp[0], sp[1] - sp[0], [45, 48, 52], 0.013); } }
  if (S.steps) { const s = S.steps; [0.12, 0.3, 0.48, 0.66].forEach((f, i) => { const t = s.t0 + f * s.dur; creak(t, 0.05 + i * 0.008, 0.6); step(ctx, sfx, t, 0.05); }); heartbeat(ctx, sfx, s.t0 + s.dur * 0.75, 0.08);
    [69, 72, 75].forEach((m, i) => box(s.t0 + 0.2 + i * s.dur * 0.25, m, 0.016, 2)); }
  if (S.door) { const s = S.door, to = wordT(s, "s4", /^opened/i, 0.7) - 0.3; heartbeat(ctx, sfx, s.t0 + 0.2, 0.1); heartbeat(ctx, sfx, s.t0 + 1.0, 0.1);
    hinge(to, 1.0, 0.06); whoosh(ctx, sfx, to + 0.1, 0.6, 0.04); hiss(ctx, sfx, { t: to + 0.3, dur: end(s) - to + 0.3, gain: 0.008, type: "lowpass", freq: 600, attack: 0.4, release: 0.3 }); box(to + 0.2, 76, 0.026, 2.2); box(to + 0.2, 69, 0.018, 2.2); }

  // ------------------------------------------------------------------ the old man (the waltz turns warm)
  { const sp = span("oldman", "smile"); if (sp) { waltz(sp[0] + 0.25, sp[1] + 0.3, { mood: "warm", bpm: 96, g: 0.9 }); warmPad(sp[0], sp[1] - sp[0] + 0.4, [57, 61, 64], 0.012); crickets(sp[0], sp[1], 0.004);
    for (let t = sp[0] + 0.5; t < sp[1]; t += 1) tone(ctx, sfx, { t, dur: 0.03, freq: 1900, gain: 0.006, release: 0.02, pan: 0.4 }); } }
  if (S.bar) { const s = S.bar; chime(ctx, sfx, s.t0 + 0.9, 0.035); hiss(ctx, sfx, { t: s.t0 + 0.4, dur: 0.5, gain: 0.015, type: "bandpass", freq: 3500, q: 1.5 }); [81, 85, 88].forEach((m, i) => box(s.t0 + 1.0 + i * 0.1, m, 0.016, 1.4)); }
  if (S.shop) { const s = S.shop; box(s.t0 + s.dur * 0.6, 85, 0.014, 2); }
  if (S.closed) { const s = S.closed; tone(ctx, music, { t: s.t0 + s.dur * 0.5, dur: 1.6, freq: mtof(80), glideTo: mtof(79), gain: 0.01, attack: 0.3, release: 1 }); }
  if (S.smile) { const s = S.smile, th = wordT(s, "s10", /^happy/i, 0.6); [69, 73, 76, 81].forEach((m, i) => box(th + i * 0.12, m, 0.02, 2)); }
  if (S.shut) { const s = S.shut; hinge(s.t0 + 0.2, 0.6, 0.04); const tc = s.t0 + s.dur * 0.7 * 0.9; impact(ctx, big, s.t0 + 0.75, 0.12); step(ctx, sfx, s.t0 + 0.75, 0.1, true); wind(s.t0, s.dur + 0.2, 0.9); coldPad(s.t0 + 0.6, s.dur, [45, 48, 52], 0.01); }

  // ------------------------------------------------------------------ "who were you talking to?"
  if (S.back) { const s = S.back; night(s.t0, end(s) + 0.1, 0.9); for (let t = s.t0 + 0.1; t < s.t0 + s.dur * 0.55; t += 0.22) step(ctx, sfx, t, 0.04, true);
    [76, 77].forEach((m, i) => box(s.t0 + s.dur * 0.6 + i * 0.5, m, 0.016, 1.8)); coldPad(s.t0 + s.dur * 0.5, s.dur * 0.6, [45, 46, 52], 0.012); }
  if (S.who) { const s = S.who, tw = wordT(s, "s13", /^who/i, 0.3); wind(s.t0, s.dur + 0.2, 0.8); sting(tw, 0.06); heartbeat(ctx, sfx, tw + 0.9, 0.11); heartbeat(ctx, sfx, tw + 1.8, 0.1); }
  if (S.dark) { const s = S.dark, tu = s.t0 + s.dur * 0.35 + 0.35; wind(s.t0, s.dur + 0.2, 1.1); click(ctx, sfx, tu, 0.2); tone(ctx, sfx, { t: tu, dur: 0.25, freq: 120, glideTo: 60, type: "sawtooth", gain: 0.02, release: 0.2, cutoff: 900 });
    braam(ctx, big, tu + 0.05, 33, 0.08); coldPad(s.t0, s.dur + 0.3, [45, 46, 51], 0.014); }
  if (S.boards) { const s = S.boards; wind(s.t0, s.dur + 0.2, 1.2); impact(ctx, big, s.t0 + 0.1, 0.18); [0.1, 0.45].forEach((d) => step(ctx, sfx, s.t0 + d, 0.08, true));
    const tf = wordT(s, "s15", /^forty/i, 0.75); coldPad(s.t0, s.dur + 0.3, [33, 40, 45], 0.016); box(tf, 81, 0.02, 2.6); tone(ctx, music, { t: tf + 0.02, dur: 2.6, freq: mtof(81), glideTo: mtof(80), gain: 0.008, attack: 0.2, release: 2 }); }
  if (S.wrapper) { const s = S.wrapper; wind(s.t0, s.dur + 0.2, 0.7); hiss(ctx, sfx, { t: s.t0 + 0.4, dur: 0.35, gain: 0.012, type: "bandpass", freq: 4200, q: 1.2 }); riser(ctx, sfx, s.t0 + 0.3, s.dur + 0.2, 0.03); coldPad(s.t0, s.dur + 0.3, [45, 48, 52], 0.012); }
  if (S.date) { const s = S.date, td = wordT(s, "s17", /^october/i, 0.6); wind(s.t0, s.dur + 0.2, 0.6); heartbeat(ctx, sfx, s.t0 + 0.2, 0.08);
    [84, 83, 82].forEach((m, i) => box(td + i * 0.32, m, 0.022, 2.4)); impact(ctx, big, td + 0.9, 0.12); tone(ctx, music, { t: td + 0.9, dur: 3, freq: mtof(81), glideTo: mtof(79.4), gain: 0.012, attack: 0.05, release: 2.6 }); }

  // ------------------------------------------------------------------ the secret, and next Halloween
  if (S.year) { const s = S.year; night(s.t0, end(s) + 0.2, 0.7); const ns = [69, 72, 76, 74, 72, 71]; ns.forEach((m, i) => piano(ctx, music, s.t0 + 0.2 + i * 0.6, m, 0.024, 2.4)); piano(ctx, music, s.t0 + 0.2, 45, 0.03, 4); warmPad(s.t0, s.dur + 0.3, [45, 52, 60], 0.01); }
  { const sp = span("next", "ask"); if (sp) { waltz(sp[0] + 0.1, sp[1] + 0.4, { mood: "bright", bpm: 112, g: 0.95 }); laughs(sp[0], sp[1], 0.014); crickets(sp[0], sp[1], 0.004); } }
  if (S.next) { const s = S.next; for (let t = s.t0 + 0.05; t < s.t0 + s.dur * 0.7; t += 0.15) step(ctx, sfx, t + rnd() * 0.05, 0.014); warmPad(s.t0, s.dur + 0.3, [57, 61, 64, 69], 0.012); }
  if (S.again) { const s = S.again, on = wordT(s, "s20", /^on/i, 0.5) - 0.2; flicker(on, 0.4, 0.04); chime(ctx, sfx, on + 0.4, 0.04); hinge(on + 0.6, 0.6, 0.03);
    [69, 73, 76, 81, 85].forEach((m, i) => box(on + 0.5 + i * 0.1, m, 0.022, 1.8)); for (let i = 0; i < 3; i++) clap(ctx, sfx, on + 0.6 + i * 0.13 + rnd() * 0.05, 0.04); laughs(on + 0.3, end(s), 0.02); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.18); pad(ctx, music, c.t0, dur - c.t0, [57, 61, 64, 69], { gain: 0.02, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" });
    waltz(c.t0 + 0.4, dur - 0.6, { mood: "bright", bpm: 112, g: 0.7, lead: false }); [81, 85, 88, 93, 88].forEach((m, i) => box(c.t0 + 0.5 + i * 0.7, m, 0.022, 1.6)); crickets(c.t0, dur - 0.5, 0.003); }
}
