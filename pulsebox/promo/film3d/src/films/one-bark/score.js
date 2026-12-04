// ONE BARK sound. A bouncy, sneaky comedy tune (pizzicato bass, clarinet-ish triangle lead, glockenspiel, woodblock)
// that STOPS DEAD on every bark: a real recorded dog (CC0, FSD50K/Freesound), a beat of silence, a little "dun" or a
// sad trombone, then the music picks back up. Each place has its air: the street (birds, people), the classroom
// (chatter), the diner (cutlery, a coffee machine). The meeting: a dusk crowd murmur, a drum roll before "YES!", the
// crowd's shout, three barks and a guilty hush, then the happy reveal (a warm major swell). The porch at night:
// crickets and a quiet piano; the soft bark at Sam is barely a bark; the hug gets strings. The morning door: birds,
// the last bark, a rimshot, and the tune comes back full for the walk down the street.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, step, chime, ping } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const has = (n) => (tl.sfx || []).includes(n);

  // ------------------------------------------------------------------ instruments
  const pluck = (t, m, g = 0.05, pan = 0, cut = 2600) => tone(ctx, music, { t, dur: 0.2, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: 0.18, cutoff: cut, pan });
  const clar = (t, m, d, g = 0.03) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "square", gain: g * 0.5, attack: 0.02, release: 0.08, cutoff: 1500 }); tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.015, release: 0.08 }); };
  const glock = (t, m, g = 0.03) => { tone(ctx, music, { t, dur: 1.0, freq: mtof(m), gain: g, attack: 0.002, release: 0.9 }); tone(ctx, music, { t, dur: 0.3, freq: mtof(m) * 2.76, gain: g * 0.25, attack: 0.002, release: 0.25 }); };
  const wood = (t, hi, g = 0.02) => { tone(ctx, music, { t, dur: 0.05, freq: hi ? 1250 : 930, gain: g, attack: 0.001, release: 0.04 }); hiss(ctx, music, { t, dur: 0.012, gain: g * 0.4, type: "bandpass", freq: hi ? 2600 : 1900, q: 4 }); };
  const bassT = (t, m, g = 0.09, d = 0.25) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.004, release: d * 0.8, cutoff: 700 });
  // the bark: the real dog (or a synth stand-in until the recording is listed); soft = the quiet one at Sam
  const bark = (t, { g = 1, rate = 1, soft = false, which = 0 } = {}) => {
    const n = which % 2 ? "bark2" : "bark";
    if (has(n)) sample(n, t, { gain: (soft ? 0.32 : 0.85) * g, rate: soft ? 0.94 : rate, bus: soft ? sfx : big });
    else [0].forEach(() => { tone(ctx, sfx, { t, dur: 0.16, freq: 380 * rate, glideTo: 200, type: "sawtooth", gain: 0.09 * g, attack: 0.005, release: 0.09, cutoff: 1500 }); hiss(ctx, sfx, { t, dur: 0.12, gain: 0.04 * g, type: "bandpass", freq: 900, q: 1.5 }); });
    if (!soft) { hiss(ctx, big, { t: t - 0.02, dur: 0.05, gain: 0.05 * g, type: "highpass", freq: 3000 }); }
  };
  // after a bark: the music has stopped; a little "dun!" (or a sad trombone, wah-wah-wah-waaah)
  const dun = (t, g = 1) => { [41, 53, 60].forEach((m) => tone(ctx, music, { t, dur: 0.35, freq: mtof(m), type: "sawtooth", gain: 0.03 * g, attack: 0.005, release: 0.3, cutoff: 1200 })); kick(ctx, music, t, 0.18 * g); };
  const trombone = (t, g = 1) => [[58, 0, 0.3], [57, 0.32, 0.3], [56, 0.64, 0.3], [55, 0.96, 0.9]].forEach(([m, d, l], i) => tone(ctx, music, { t: t + d, dur: l, freq: mtof(m), glideTo: i === 3 ? mtof(m) * 0.94 : 0, type: "sawtooth", gain: 0.03 * g, attack: 0.03, release: 0.15, cutoff: 900, detune: i === 3 ? 0 : 0 }));
  const gasp = (t, g = 1) => { for (let i = 0; i < 9; i++) hiss(ctx, sfx, { t: t + rnd() * 0.12, dur: 0.35, gain: 0.02 * g, type: "bandpass", freq: 900 + rnd() * 1500, q: 2, attack: 0.03, release: 0.25, pan: rnd() * 1.4 - 0.7 }); };
  const crowdYes = (t, g = 1) => { for (let i = 0; i < 14; i++) { const f = 160 + rnd() * 220; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.45, freq: f, glideTo: f * 1.12, type: "sawtooth", gain: 0.012 * g, attack: 0.02, release: 0.2, cutoff: 1400, pan: rnd() * 1.4 - 0.7 }); }
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.05 * g, type: "bandpass", freq: 1200, q: 0.8, attack: 0.02, release: 0.3 }); };
  const murmur = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 0.1; t += 0.1) hiss(ctx, sfx, { t, dur: 0.25, gain: 0.009 * g * (0.5 + rnd() * 0.6), type: "bandpass", freq: 300 + rnd() * 600, q: 3, pan: rnd() * 1.2 - 0.6 }); };
  const street = (t0, t1, g = 1) => { const d = t1 - t0; if (d <= 0.05) return;
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.009 * g, type: "lowpass", freq: 420, attack: 0.08, release: 0.1 });
    for (let t = t0 + 0.1; t < t1 - 0.2; t += 0.6 + rnd() * 0.8) { const f = 2600 + rnd() * 1800; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.1, dur: 0.07, freq: f, glideTo: f * 1.3, gain: 0.012 * g, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); }
    murmur(t0, t1, 0.6 * g); };
  const classroom = (t0, t1, g = 1) => { const d = t1 - t0; if (d <= 0.05) return; hiss(ctx, sfx, { t: t0, dur: d, gain: 0.006 * g, type: "lowpass", freq: 300 }); murmur(t0, t1, 0.9 * g); };
  const dinerAir = (t0, t1, g = 1) => { const d = t1 - t0; if (d <= 0.05) return; hiss(ctx, sfx, { t: t0, dur: d, gain: 0.007 * g, type: "lowpass", freq: 380 }); murmur(t0, t1, 0.5 * g);
    for (let t = t0 + 0.3; t < t1 - 0.2; t += 0.7 + rnd() * 0.9) tone(ctx, sfx, { t, dur: 0.25, freq: 3200 + rnd() * 1800, gain: 0.006 * g, attack: 0.001, release: 0.22, pan: rnd() - 0.5 }); };
  const crickets = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 0.1; t += 0.55 + rnd() * 0.3) { const pan = rnd() * 1.4 - 0.7; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.05, dur: 0.035, freq: 4400, gain: 0.006 * g, attack: 0.004, release: 0.02, pan }); }
    hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.004 * g, type: "lowpass", freq: 300, attack: 0.5, release: 0.5 }); };

  // the tune (F major, bouncy, a little sneaky): bass on the beat, offbeat chords, clarinet melody, glock on top
  const PROG = [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]], ROOT = [41, 38, 34, 36];
  const MEL = [72, 74, 76, null, 72, null, 69, null, 70, 72, 74, null, 70, null, 67, null, 69, 70, 72, null, 74, 72, 70, 69, 67, null, 69, 70, 72, null, null, null];
  const tune = (t0, t1, g = 1, bpm = 126, lead = true) => { const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b / 2) { const k = Math.floor(i / 8) % 4, fade = clamp((t1 - t) / 0.12) * clamp((t - t0) / b + 0.3);
      if (i % 2 === 0) bassT(t, ROOT[k] + ((i / 2) % 2 ? 7 : 0), 0.085 * g * fade);
      if (i % 2 === 1) PROG[k].forEach((m, j) => pluck(t + j * 0.008, m + 12, 0.014 * g * fade, (j - 1) * 0.3));
      if (i % 4 === 0) wood(t, (i / 4) % 2, 0.014 * g * fade);
      const m = MEL[i % 32]; if (lead && m) clar(t, m, b * 0.45, 0.022 * g * fade);
      if (i % 8 === 4 && lead) glock(t, (m || 72) + 12, 0.012 * g * fade); } };
  // tune in pieces: plays between the barks, stops dead 0.04 s before each, picks up again after a pause
  const tuneAround = (t0, t1, barks, g = 1, gapAfter = 0.55) => { let a = t0; barks.forEach((tb) => { tune(a, tb - 0.04, g); a = tb + gapAfter; }); tune(a, t1, g); };
  const drumroll = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.045) snare(ctx, music, t, 0.03 * g * (0.4 + 0.6 * (t - t0) / (t1 - t0))); };
  const swell = (t0, d, notes, g = 0.03) => pad(ctx, music, t0, d, notes, { gain: g, cutoff: 1600, attack: Math.min(1.2, d * 0.5), release: 0.8, type: "sawtooth" });

  // ------------------------------------------------------------------ the film
  const barkAt = (s, i = 0) => s.t0 + 0.08 + i * 0.47;
  // 1-2. the hook: the hat, "I LOVE it!", BARK; then the street of liars
  if (S.hook) { const s = S.hook, tb = s.t0 + Math.max(1.6, (wordT(s, "h1", /^lie/i, 0.8) - s.t0) - 0.05); street(s.t0, end(S.hook2 || s)); tune(s.t0 + 0.05, tb - 0.04, 0.9);
    bark(tb); dun(tb + 0.42); gasp(tb + 0.05, 0.6); }
  if (S.hook2) { const s = S.hook2; tune(s.t0 + 0.15, end(s), 0.9); [0.15, 0.55, 0.95, 1.3].forEach((d) => click(ctx, sfx, s.t0 + d, 0.04)); }
  // 3-4. the shelter: a happy walk; "Cute dog!" BARK; then Sam squints (the tune turns sneaky)
  if (S.adopt) { const s = S.adopt, tb = s.t0 + s.L("s2") + 0.9; street(s.t0, end(s)); tune(s.t0, tb - 0.04, 0.85); bark(tb, { which: 1 }); trombone(tb + 0.5, 0.8);
    for (let t = s.t0 + 0.1; t < s.t0 + s.L("s2"); t += 0.4) step(ctx, sfx, t, 0.03, true); }
  if (S.why) { const s = S.why; street(s.t0, end(s), 0.6); for (let i = 0, t = s.t0 + 0.2; t < end(s) - 0.1; i++, t += 0.24) pluck(t, [41, null, 44, null, 46, 47, null, 46][i % 8] || 0, i % 8 === 1 || i % 8 === 3 || i % 8 === 6 ? 0 : 0.06, 0, 1500); }
  // 5-12. the liars: each gets the tune, then BARK, a beat of nothing, a gag sting
  const gag = (say, bk, air, opts = {}) => { if (!S[say] || !S[bk]) return; const a = S[say], b = S[bk]; air(a.t0, end(b) + 0.2);
    tune(a.t0 + 0.05, b.t0 + 0.04, 0.85, 126); const n = opts.n || 1; for (let i = 0; i < n; i++) bark(barkAt(b, i) + 0.0, { which: i, rate: 1 + i * 0.04 });
    const after = barkAt(b, n - 1) + 0.45; if (opts.sting === "trombone") trombone(after, 0.9); else if (opts.sting === "gasp") { gasp(after - 0.2); dun(after); } else dun(after); };
  gag("mayor", "mayorbark", street, { sting: "gasp" });
  gag("teacher", "teacherbark", classroom, { sting: "trombone" });
  gag("bully", "bullybark", classroom, {});
  if (S.bullybark) { const s = S.bullybark; tone(ctx, sfx, { t: s.t0 + 0.5, dur: 0.12, freq: 160, glideTo: 70, gain: 0.12, release: 0.1 }); click(ctx, sfx, s.t0 + 0.52, 0.12); }
  gag("gus", "gusbark", dinerAir, { n: 3, sting: "trombone" });
  // 13. the town is scared: the tune, slower, in a minor key, with tiptoes
  if (S.scared) { const s = S.scared; street(s.t0, end(s), 0.7); const b = 60 / 110, walk = [41, null, 44, null, 46, null, 47, 48, 41, null, 44, null, 49, 48, 47, 46];
    for (let i = 0, t = s.t0; t < end(s) - 0.05; i++, t += b / 2) { const m = walk[i % 16]; if (m) pluck(t, m, 0.065, 0, 1600); if (i % 4 === 2) pluck(t, 65 + (i % 8 === 2 ? 0 : 3), 0.02, 0.4, 2400); }
    whoosh(ctx, sfx, s.t0 + 0.4, 0.4, 0.04, -0.4); }
  // 14. the poster: a hammer, a villain sting
  if (S.poster) { const s = S.poster; street(s.t0, end(s), 0.5); [0.1, 0.35].forEach((d) => { click(ctx, sfx, s.t0 + d, 0.18); tone(ctx, sfx, { t: s.t0 + d, dur: 0.1, freq: 220, glideTo: 90, gain: 0.08, release: 0.08 }); });
    [[38, 0.6], [41, 0.6], [44, 1.2]].reduce((t, [m, d]) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.03, attack: 0.02, release: 0.3, cutoff: 900 }); return t + d * 0.6; }, s.t0 + 0.5); }
  // 15-18. the meeting
  if (S.meeting) { const s = S.meeting; murmur(s.t0, end(s), 1.1); crickets(s.t0, end(s), 0.5); pad(ctx, music, s.t0, s.dur, [38, 45, 48], { gain: 0.02, cutoff: 600, attack: 0.5, release: 0.3 });
    drumroll(s.t0 + s.dur * 0.55, end(s), 1); }
  if (S.yes) { const s = S.yes; crowdYes(s.t0 + 0.15); crowdYes(s.t0 + 0.45, 0.7); clap(ctx, sfx, s.t0 + 0.2, 0.05); impact(ctx, big, s.t0 + 0.12, 0.12); murmur(s.t0, end(s), 0.6); }
  if (S.barkbark) { const s = S.barkbark, l = line("s16"), tbs = l.words.filter((w) => /^barked/i.test(w.w)).map((w) => w.t - 0.1);
    tbs.forEach((t, i) => { bark(t, { which: i, rate: 1 + i * 0.05 }); if (i < 2) tone(ctx, music, { t: t + 0.35, dur: 0.3, freq: mtof(50 + i * 3), type: "sawtooth", gain: 0.02, attack: 0.01, release: 0.25, cutoff: 900 }); });
    gasp(tbs[0] + 0.15, 0.7); }
  if (S.liars) { const s = S.liars, rev = s.t0 + s.dur * 0.45; crickets(s.t0, end(s), 0.4); hiss(ctx, sfx, { t: s.t0, dur: rev - s.t0, gain: 0.004, type: "lowpass", freq: 300 });
    whoosh(ctx, sfx, rev - 0.2, 0.3, 0.05); chime(ctx, sfx, rev, 0.05); swell(rev, end(s) - rev + 0.5, [53, 57, 60, 65], 0.022);
    for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: rev + 0.2 + i * 0.12, dur: 0.18, freq: 700 + rnd() * 400, glideTo: 900, type: "triangle", gain: 0.012, release: 0.12, pan: rnd() - 0.5 }); }
  if (S.stayed) { const s = S.stayed; tune(s.t0, end(s) + 0.2, 1.0, 132); murmur(s.t0, end(s), 0.7); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.2 + i * 0.3, dur: 0.12, freq: 900, glideTo: 1400, gain: 0.012, release: 0.1 }); }
  // 19-22. the porch at night
  if (S.porch) { const t0 = S.porch.t0, t1 = end(S.hug || S.porch); crickets(t0, t1 + 0.4);
    const b = 60 / 72; let i = 0; const stopAt = S.sambark ? S.sambark.t0 + Math.max(0.9, wordT(S.sambark, "s21", /^barked/i, 0.6) - S.sambark.t0 + 0.1) : t1;
    for (let t = t0 + 0.2; t < stopAt - 0.3; i++, t += b) { const k = Math.floor(i / 4) % 4; if (i % 4 === 0) PROG[k].forEach((m, j) => piano(ctx, music, t + j * 0.06, m, 0.018, b * 4)); const m = [72, 74, 76, 72, 69, 70, 72, null][i % 8]; if (m) piano(ctx, music, t + b * 0.5, m, 0.022, 1.6); }
    bark(stopAt, { soft: true });
    if (S.hug) { const h = S.hug; pad(ctx, music, h.t0, h.dur + 0.6, [46, 53, 57, 62], { gain: 0.02, cutoff: 1300, attack: 0.9, release: 0.8, type: "sawtooth" }); [[58, 62, 65], [55, 60, 64]].forEach((ch, i) => ch.forEach((m, j) => piano(ctx, music, h.t0 + 0.3 + i * h.dur * 0.5 + j * 0.07, m, 0.026, 2.4))); } }
  // 23-25. the morning door: birds; the bully; BARK; a rimshot; everybody laughs
  if (S.door) { const t0 = S.door.t0, t1 = end(S.lastbark || S.door); street(t0, t1, 0.8);
    for (let i = 0, t = t0 + 0.3; t < (S.lastbark ? S.lastbark.t0 : t1) - 0.1; i++, t += 0.5) pluck(t, [65, 69, 72, 69][i % 4], 0.03, 0, 1800); }
  if (S.lastbark) { const s = S.lastbark, tb = s.t0 + 0.1; bark(tb); [0.4, 0.55].forEach((d) => snare(ctx, music, tb + d, 0.08)); kick(ctx, music, tb + 0.4, 0.15); hat(ctx, music, tb + 0.72, 0.06);
    for (let x = 0; x < 1.0; x += 0.1) tone(ctx, sfx, { t: tb + 0.7 + x, dur: 0.08, freq: 520 + rnd() * 300, glideTo: 450, type: "triangle", gain: 0.02 * (1 - x), release: 0.06 }); }
  if (S.ask) { const s = S.ask; street(s.t0, end(s), 0.7); tune(s.t0, end(s) + 0.3, 1.1, 132); for (let t = s.t0; t < end(s); t += 60 / 132) kick(ctx, music, t, 0.12);
    for (let t = s.t0 + 0.1; t < end(s) - 0.1; t += 0.34) step(ctx, sfx, t, 0.03, true); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [53, 57, 60, 65], { gain: 0.022, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" });
    [72, 76, 79, 84, 79].forEach((m, i) => glock(c.t0 + 0.5 + i * 0.7, m, 0.024)); for (let t = c.t0 + 0.5, i = 0; t < dur - 0.5; t += 0.6, i++) wood(t, i % 2, 0.012);
    if (has("bark")) bark(dur - 1.2, { g: 0.6 }); }
}
