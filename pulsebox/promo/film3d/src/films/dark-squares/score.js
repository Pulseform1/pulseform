// THE DARK SQUARES: a bright little sea shanty in G (a squeezebox melody over plucked chords, a bodhran-ish drum and a
// stamping kick), with the harbour under it: waves lapping, gulls, the rigging creaking. Every peg has its sound: a
// wooden "tock" into the hole for a miss, a ship's bell and a big "ooh" for a hit. The crowd laughs at the chalk,
// cheers at sunset; the explanation goes quiet and plucky, with a chime for each dark square that lights.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime, click, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, n = 0) => { const l = line(id), ws = l.words.filter((w) => re.test(w.w)); return (ws[n] || ws[0] || l.words[l.words.length - 1]).t; };
  const S = (id) => shot(id);
  const BPM = 116, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (G major: G C G D / G C D G)
  const ROOT = [55, 48, 55, 50, 55, 48, 50, 55], QUAL = [[0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.5, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.45, cutoff: 3200 });
    tone(ctx, music, { t, dur: 0.2, freq: mtof(m) * 2, type: "sawtooth", gain: 0.01 * g, attack: 0.002, release: 0.18, cutoff: 2400, cutoffTo: 600 }); };
  const strum = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.05; t += b / 2, i++) { const c = Math.floor(i / 8) % 8, r = ROOT[c], q = QUAL[c], pat = [0, 2, 1, 2, 0, 2, 1, 2][i % 8];
      pluck(t, r + q[pat] + (pat === 0 && i % 4 === 0 ? -12 : 0), g); } };
  // the squeezebox tune: a rolling shanty phrase
  const TUNE = [[67, 1], [71, 0.5], [74, 0.5], [74, 1], [72, 0.5], [71, 0.5], [69, 1], [67, 0.5], [69, 0.5], [71, 2], [72, 1], [71, 0.5], [69, 0.5], [67, 1], [66, 0.5], [64, 0.5], [62, 1], [66, 1], [67, 2], [-1, 1]];
  const box = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = TUNE[i % TUNE.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      for (const dt of [-7, 7]) tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.014 * g, cutoff: 2200, attack: 0.03, release: 0.07 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "square", gain: 0.006 * g, cutoff: 1400, attack: 0.03, release: 0.07 }); } t += d * b; i++; } };
  const drum = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4) kick(ctx, music, t, 0.32 * g); if (k === 2 || k === 6) { snare(ctx, music, t, 0.07 * g); tone(ctx, music, { t, dur: 0.18, freq: 110, glideTo: 80, gain: 0.08 * g, release: 0.15 }); } if (k % 2) hat(ctx, music, t, 0.01 * g); } };
  const chord = (t0, t1, notes = [55, 62, 67, 71], g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, notes, { gain: 0.026 * g, cutoff: 1200, attack: 0.3, release: 0.6 }); };
  const shanty = (t0, t1, g = 1, tune = true) => { strum(t0, t1, g); drum(t0, t1, 0.8 * g); if (tune) box(t0, t1, g); };
  const sting = (t, notes = [67, 71, 74], g = 1) => notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.03, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.024 * g, cutoff: 2400, attack: 0.01, release: 0.4 }));

  // ---------------------------------------------------------------- the harbour and the game
  const waves = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 0.5; t += 1.6 + rnd() * 1.2) hiss(ctx, sfx, { t, dur: 1.8, gain: 0.03 * g, type: "lowpass", freq: 700, freqTo: 300, attack: 0.7, release: 1.0, pan: rnd() * 0.8 - 0.4 }); };
  const gulls = (t0, t1, n = 2) => { for (let k = 0; k < n; k++) { const t = t0 + 0.3 + rnd() * Math.max(0.1, t1 - t0 - 1); for (let j = 0; j < 3; j++) tone(ctx, sfx, { t: t + j * 0.16, dur: 0.14, freq: 1500 + rnd() * 200, glideTo: 1050, type: "sawtooth", gain: 0.008, cutoff: 2600, attack: 0.02, release: 0.08, pan: 0.5 }); } };
  const tock = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: 760, glideTo: 520, type: "triangle", gain: 0.16 * g, release: 0.06 }); hiss(ctx, sfx, { t, dur: 0.03, gain: 0.08 * g, freq: 3000, q: 2 }); tone(ctx, sfx, { t, dur: 0.12, freq: 240, gain: 0.05 * g, release: 0.1 }); };
  const bell = (t, g = 1) => { for (const [f, k] of [[880, 1], [1320, 0.5], [2215, 0.25], [440, 0.4]]) tone(ctx, sfx, { t, dur: 2.2, freq: f, gain: 0.07 * g * k, attack: 0.002, release: 2.0 }); };
  const ooh = (t, d = 1.0, g = 1) => { for (let k = 0; k < 10; k++) { const f = 180 + rnd() * 160; tone(ctx, sfx, { t: t + rnd() * 0.1, dur: d, freq: f, glideTo: f * 1.12, type: "sawtooth", gain: 0.008 * g, cutoff: 900, q: 2, attack: 0.08, release: d * 0.5, pan: rnd() * 1.2 - 0.6 }); } };
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.011 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1400, q: 0.6, attack: 0.15, release: d * 0.5 }); for (let k = 0; k < 18; k++) { const t = t0 + rnd() * d * 0.8, f = 400 + rnd() * 500; tone(ctx, sfx, { t, dur: 0.25, freq: f, glideTo: f * 1.3, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, attack: 0.02, release: 0.15, pan: rnd() * 1.4 - 0.7 }); }
    for (let t = t0 + 0.1; t < t0 + d * 0.9; t += 0.06 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03 * g, freq: 1500, q: 1.2, pan: rnd() - 0.5 }); };
  const scratch = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 0.05; t += 0.075 + rnd() * 0.03) hiss(ctx, sfx, { t, dur: 0.06, gain: 0.035 * g, freq: 3500 + rnd() * 1500, q: 3, attack: 0.01, pan: 0.3 }); };
  const thunk = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 300, glideTo: 160, type: "triangle", gain: 0.12 * g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.04, gain: 0.05 * g, freq: 1600 }); };

  // ===== hook: the tune from the first frame, one peg goes in
  { const s = S("hook"); shanty(s.t0, s.t1, 1); tock(s.t0 + 0.55); waves(s.t0, S("rules").t1); gulls(s.t0, s.t1, 1); }
  // ===== the harbour: the champion's fanfare
  { const s = S("harbour"), nv = wordT("s1", /^never/i); shanty(s.t0, s.t1, 1); cheer(nv - 0.1, 1.6, 0.9); sting(nv, [67, 71, 74, 79], 1.1); gulls(s.t0, s.t1, 2); }
  // ===== the rules: five ships tock down, then hers
  { const s = S("rules"), fd = wordT("s2", /^find/i); strum(s.t0, s.t1, 0.7); drum(s.t0, s.t1, 0.4); for (let q = 0; q < 5; q++) thunk(s.t0 + 0.1 + q * Math.min(0.32, (fd - s.t0 - 0.4) / 5) + 0.28);
    for (let q = 0; q < 5; q++) thunk(fd + q * 0.14 + 0.25, 0.7); }
  // ===== the chalk: scratching, then the whole pier laughs
  { const s = S("chalk"), ck = wordT("s3", /^chalked/i), lg = wordT("s3", /^laughed/i); strum(s.t0, lg - 0.1, 0.6); scratch(ck - 0.3, lg - 0.25, 1); laughs(lg - 0.1, s.t1 - lg + 0.8, 26, 1.3); drum(lg - 0.1, s.t1, 0.6); waves(s.t0, S("hit").t1, 0.8); }
  // ===== the admiral scoffs: laughter, a smug chord
  { const s = S("scoff"); laughs(s.t0, s.dur * 0.6, 14, 1.0); chord(s.t0, s.t1, [55, 62, 67, 71], 0.9); }
  // ===== dark square, miss: a pluck on each "dark", a tock on each "miss"
  { const s = S("miss"); for (let n = 0; n < 2; n++) { pluck(wordT("s5", /^dark/i, n), 74, 1.2); tock(wordT("s5", /^miss/i, n), 1.1); } chord(s.t0, s.t1, [50, 57, 62, 66], 0.7);
    tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(43), type: "sine", gain: 0.04, attack: 0.2, release: 0.3 }); }
  // ===== the hit: a bell, a big "ooh"
  { const s = S("hit"), h = wordT("s6", /^hit/i); riser(ctx, sfx, s.t0, h - s.t0, 0.08); tock(h, 1.3); bell(h, 1.2); impact(ctx, big, h, 0.22); ooh(h + 0.05, 1.2, 1.2); sting(h, [67, 71, 74, 79], 1.2); }
  // ===== by sunset: the game rattles on (a flurry of pegs), then she wins: cheers
  { const s = S("sunset"), ev = wordT("s7", /^every/i); shanty(s.t0, s.t1, 1); for (let t = s.t0 + 0.1; t < ev + 0.6; t += 0.12 + rnd() * 0.08) tock(t, 0.45);
    bell(ev + 0.6, 0.9); cheer(ev + 0.6, s.t1 - ev + 0.6, 1.2); gulls(s.t0, s.t1, 1); waves(s.t0, s.t1, 0.7); }
  // ===== why: light plucks, a chime as squares light up
  { const s = S("why1"), sm = wordT("s8", /^smallest/i), tw = wordT("s8", /^two/i); strum(s.t0, s.t1, 0.55); whoosh(ctx, sfx, sm - 0.2, 0.3, 0.1); thunk(sm + 0.2, 1); chime(ctx, sfx, tw, 0.05); }
  { const s = S("why2"), hop = s.dur / 7; strum(s.t0, s.t1, 0.55); drum(s.t0, s.t1, 0.3); for (let q = 1; q < 7; q++) { const t = s.t0 + q * hop; whoosh(ctx, sfx, t, 0.22, 0.05); thunk(t + 0.24, 0.7); pluck(t + 0.32, [74, 76, 79, 81, 79, 83][q - 1] + 12, 0.8); } }
  { const s = S("why3"), hf = wordT("s10", /^half/i); strum(s.t0, s.t1, 0.6); for (let t = s.t0 + 0.05; t < s.t0 + s.dur * 0.85; t += s.dur * 0.8 / 50) tock(t, 0.25); chime(ctx, sfx, hf, 0.07); chord(hf, s.t1 + 0.4, [55, 62, 67, 71, 74], 1.1); }
  // ===== next summer: the tune returns slowly, the chalk squeaks
  { const s = S("next"), ck = wordT("s11", /^chalk/i); strum(s.t0, s.t1, 0.7); drum(s.t0, s.t1, 0.4); for (let t = s.t0 + 0.2; t < wordT("s11", /^sat/i) + 0.2; t += b) step(ctx, sfx, t, 0.08, true); chime(ctx, sfx, ck, 0.05); scratch(ck + 0.2, s.t1, 0.8); gulls(s.t0, s.t1, 1); }
  // ===== the loop: back to the opening, so the end runs into the start
  { const s = S("loop"); shanty(s.t0, s.t1, 1); tock(s.t0 + 0.55); waves(s.t0, s.t1); }
  // ===== end card
  { const s = S("cta"); shanty(s.t0, dur - 0.4, 0.9); chord(dur - 1.2, dur - 0.2, [55, 62, 67, 71], 1.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
