// ONE SUITCASE: a bouncy, hurried travel cue at 128 bpm in F major (a plucked bass, a ticking clock hi-hat that gets
// busier as boarding gets closer, a bright marimba-ish lead, an airport three-note chime), with Baggage Panic's own
// sounds on top (baggage-panic.html): the place beep (line 364: beep(640), a triangle with its octave, line 230-236),
// the rotate beep (line 356: beep(330)), the refusal buzz (line 368: beep(150), a sawtooth, with a shake), the metric's
// two-note chord when the packed count goes up (line 251: chord([660, 880])), and the win chord (line 224:
// chord([523, 659, 784, 1047])). The teddy beat drops to a soft music-box; the plane gets a warm, slow reprise.
import { mtof, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const b = 60 / 128;
  // F  Dm  Bb  C
  const ROOT = [41, 38, 46, 48], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t, bb = b) => Math.floor(Math.max(0, t) / (bb * 4)) % 4;
  // the game's tone: a waveform plus a sine an octave up at a quarter (line 232-235)
  const gtone = (t, f, d = 0.1, type = "triangle", v = 0.05) => { tone(ctx, sfx, { t, dur: d + 0.05, freq: f, type, gain: v * 1.6, attack: 0.012, release: 0.06 }); tone(ctx, sfx, { t, dur: d + 0.05, freq: f * 2, type: "sine", gain: v * 0.4, attack: 0.012, release: 0.06 }); };
  const beep = (t, f) => { gtone(t, f, 0.08, f < 260 ? "sawtooth" : "triangle", f < 260 ? 0.035 : 0.05); if (f >= 780) gtone(t + 0.06, f * 1.5, 0.1, "triangle", 0.03); };
  const placeS = (t) => { beep(t, 640); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.08, type: "lowpass", freq: 900 }); tone(ctx, sfx, { t, dur: 0.12, freq: 120, glideTo: 70, gain: 0.12, release: 0.1 }); };
  const metricS = (t) => [660, 880].forEach((f, i) => gtone(t + 0.05 + i * 0.06, f, 0.18, "triangle", 0.045));
  const winS = (t) => [523, 659, 784, 1047].forEach((f, i) => gtone(t + i * 0.07, f, 0.18, "triangle", 0.05));
  const rotS = (t) => { beep(t, 330); whoosh(ctx, sfx, t - 0.05, 0.3, 0.06); };
  const noS = (t) => { beep(t, 150); tone(ctx, sfx, { t, dur: 0.25, freq: 110, type: "square", gain: 0.03, cutoff: 900 }); };
  const flyS = (t) => whoosh(ctx, sfx, t, 0.35, 0.07);
  const ding = (t, g = 1) => [[76, 0], [72, 0.32], [67, 0.64]].forEach(([m, d]) => tone(ctx, sfx, { t: t + d, dur: 0.9, freq: mtof(m), type: "sine", gain: 0.07 * g, attack: 0.004, release: 0.8 }));
  const tick = (t0, t1, step = 0.5, g = 1) => { for (let t = Math.ceil(t0 / step) * step; t < t1; t += step) tone(ctx, sfx, { t, dur: 0.03, freq: 2400, type: "square", gain: 0.012 * g, release: 0.02, cutoff: 5000 }); };

  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c]; if (i % 2 === 0 || i % 8 === 3) tone(ctx, music, { t, dur: 0.18, freq: mtof(ROOT[c] - 12 + [0, 12, q[2], 12][Math.floor(i / 2) % 4]), type: "triangle", gain: 0.12 * g, attack: 0.003, release: 0.12, cutoff: 1000 }); } };
  const drums = (t0, t1, g = 1, busy = false) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8; if (k === 0 || k === 4 || (busy && k === 6)) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) clap(ctx, music, t, 0.09 * g); hat(ctx, music, t, (k % 2 ? 0.018 : 0.028) * g); if (busy) hat(ctx, music, t + b / 4, 0.014 * g); } };
  const comp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.05; t += b, i++) if (i % 2) { const c = chordAt(t), q = QUAL[c]; q.forEach((d, j) => tone(ctx, music, { t: t + j * 0.01, dur: 0.14, freq: mtof(ROOT[c] + 24 + d), type: "square", gain: 0.012 * g, attack: 0.003, release: 0.08, cutoff: 2600 })); } };
  const MEL = [[77, 0.5], [79, 0.5], [81, 1], [77, 0.5], [84, 0.5], [81, 1], [79, 0.5], [77, 0.5], [74, 1], [-1, 0.5], [76, 0.5], [77, 1], [72, 1], [-1, 1]];
  const lead = (t0, t1, g = 1) => { let t = Math.ceil(t0 / (b / 2)) * (b / 2), i = 0; while (t < t1 - 0.1) { const [m, d] = MEL[i % MEL.length], len = Math.min(d * b, t1 - t); if (m > 0) { tone(ctx, music, { t, dur: len * 0.5, freq: mtof(m), type: "triangle", gain: 0.035 * g, attack: 0.003, release: 0.15 }); tone(ctx, music, { t, dur: len * 0.3, freq: mtof(m + 12), type: "sine", gain: 0.012 * g, attack: 0.003, release: 0.1 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { if (t1 <= t0) return; bass(t0, t1, g); drums(t0, t1, g, o.busy); comp(t0, t1, g); if (o.tune !== false) lead(t0, t1, g); };
  const musicBox = (t0, t1, g = 1) => { const N = [77, 81, 84, 81, 79, 76, 74, 77]; for (let t = t0, i = 0; t < t1 - 0.1; t += b, i++) tone(ctx, music, { t, dur: 0.8, freq: mtof(N[i % N.length] + 12), type: "sine", gain: 0.03 * g, attack: 0.003, release: 0.7 }); pad(ctx, music, t0, t1 - t0, [65, 69, 72], { gain: 0.016 * g, cutoff: 900, attack: 0.4, release: 0.6 }); };

  // ===== hook: the gate chime, the clock ticks, a hit on "all"
  { const s = S("hook"), wa = wordT("h1", /^all/i); ding(s.t0 + 0.02, 0.9); tick(s.t0 + 0.4, s.t1, 0.5, 1.2); bass(s.t0 + 0.9, s.t1, 0.7); pad(ctx, music, s.t0, s.dur, [53, 57, 60], { gain: 0.016, cutoff: 1100, attack: 0.3, release: 0.4 }); impact(ctx, big, wa - 0.05, 0.25); whoosh(ctx, sfx, wa - 0.3, 0.4, 0.08); }
  // ===== intro: the theme; the title thump
  { const s = S("intro"); band(s.t0, s.t1, 1); impact(ctx, big, s.t0 + 0.05, 0.22); chime(ctx, sfx, s.t0 + 0.1, 0.05); }
  // ===== rules: thinner; a click per rule
  { const s = S("rules"); band(s.t0, s.t1, 0.85, { tune: false }); tick(s.t0, s.t1, 0.5); [/^no/i, /^crossed/i].forEach((re) => beep(wordT("s2", re), 420)); }
  // ===== snap: each landing: whoosh, the place beep, the metric chord
  { const s = S("snap"); band(s.t0, s.t1, 1); [/^camera/i, /^boots/i, /^book/i].forEach((re) => { const t = wordT("s3", re) + 0.1; flyS(t - 0.42); placeS(t); metricS(t); }); }
  // ===== umbrella: the theme stops on a held note; the refusal buzz
  { const s = S("umbrella"), wl = wordT("s4", /^way/i) - 0.05; band(s.t0, wl, 0.9, { tune: false }); flyS(s.t0); tone(ctx, music, { t: wl, dur: s.t1 - wl, freq: mtof(60), glideTo: mtof(59), type: "sawtooth", gain: 0.02, cutoff: 900, attack: 0.02, release: 0.1 }); noS(wl); tick(wl, s.t1, 0.25, 1.4); }
  // ===== rotate: the rotate beep, the drop, the chord
  { const s = S("rotate"), wr = wordT("s5", /^rotates/i) - 0.1, wf = wordT("s5", /^fits/i) - 0.15; band(s.t0, s.t1, 0.9, { tune: false }); rotS(wr); placeS(wf); metricS(wf); winS(wf + 0.25); }
  // ===== rush: double-time hats, the tick faster, a stab on twenty
  { const s = S("rush"), wt = wordT("s6", /^twenty/i) - 0.1; band(s.t0, s.t1, 1.05, { busy: true }); tick(s.t0, s.t1, 0.25, 1.5); [/^skates/i, /^laptop/i].forEach((re) => { const t = wordT("s6", re) + 0.15; flyS(t - 0.42); placeS(t); metricS(t); }); impact(ctx, big, wt, 0.3); }
  // ===== teddy: a music box; then a sad two-note fall on "no"
  { const s = S("teddy"), s8 = line("s8").t, wn = wordT("s8", /^no/i); musicBox(s.t0 + 0.1, s8 - 0.05, 1); tick(s8, s.t1, 0.5, 0.8); pad(ctx, music, s8, s.t1 - s8, [62, 65, 69], { gain: 0.018, cutoff: 800, attack: 0.2, release: 0.4 }); tone(ctx, sfx, { t: wn, dur: 0.3, freq: mtof(67), type: "triangle", gain: 0.04 }); tone(ctx, sfx, { t: wn + 0.3, dur: 0.6, freq: mtof(62), type: "triangle", gain: 0.04 }); }
  // ===== unpack: the clock hit, the tap, the lift
  { const s = S("unpack"), wt = wordT("s9", /^ten/i), wk = wordT("s9", /^takes/i) - 0.1; impact(ctx, big, wt - 0.05, 0.35); bass(s.t0, s.t1, 1); drums(s.t0, s.t1, 0.9, true); tick(s.t0, s.t1, 0.25, 1.6); click(ctx, sfx, wk, 0.25); beep(wk + 0.02, 420); whoosh(ctx, sfx, wk, 0.3, 0.06); }
  // ===== slide: the rotate beep, the slide, the drop; a riser into the hole's shimmer
  { const s = S("slide"), wt = wordT("s10", /^turns/i) - 0.05, ws = wordT("s10", /^slides/i) - 0.05, wh = wordT("s10", /^hole/i) - 0.1; bass(s.t0, s.t1, 1); drums(s.t0, s.t1, 0.9, true); tick(s.t0, s.t1, 0.25, 1.4);
    rotS(wt); hiss(ctx, sfx, { t: ws, dur: 0.45, gain: 0.05, type: "bandpass", freq: 700, freqTo: 1400 }); placeS(ws + 0.5); riser(ctx, music, ws + 0.4, wh - ws - 0.4, 0.05); chime(ctx, sfx, wh, 0.08); }
  // ===== fits: the place beep, the metric chord, the win chord, a fanfare of the theme
  { const s = S("fits"), wf = wordT("s11", /^fits/i) - 0.1, wa = wordT("s11", /^all/i) - 0.1; placeS(wf); metricS(wf); winS(wa); impact(ctx, big, wa, 0.3); band(wa, s.t1, 1.05); hiss(ctx, sfx, { t: wa, dur: 1.2, gain: 0.03, type: "highpass", freq: 6000 }); }
  // ===== stars: two star dings, a soft "aww" fall for the third
  { const s = S("stars"), wt = wordT("s12", /^two/i); band(s.t0, s.t1, 0.85, { tune: true }); [0, 0.2].forEach((d, i) => tone(ctx, sfx, { t: wt - 0.1 + d, dur: 0.5, freq: mtof(84 + i * 4), type: "triangle", gain: 0.06, release: 0.4 })); tone(ctx, sfx, { t: wt + 0.42, dur: 0.5, freq: mtof(79), glideTo: mtof(74), type: "triangle", gain: 0.035, release: 0.3 }); }
  // ===== board: the run (busy band), the doors, the gate chime on "made"
  { const s = S("board"), wm = wordT("s13", /^made/i); band(s.t0, s.t1, 1.05, { busy: true }); for (let t = s.t0 + 0.05; t < wm; t += 0.11) tone(ctx, sfx, { t, dur: 0.04, freq: 300, type: "square", gain: 0.012, cutoff: 900 }); ding(wm - 0.05, 1); winS(wm + 0.05); impact(ctx, big, wm, 0.3); }
  // ===== plane: a cabin hum, the theme slow and warm (music box), a sparkle when the teddy comes out
  { const s = S("plane"), wt = wordT("s15", /^took/i); hiss(ctx, sfx, { t: s.t0, dur: s.dur + 0.85, gain: 0.025, type: "lowpass", freq: 300 }); tone(ctx, sfx, { t: s.t0 + 0.1, dur: 0.4, freq: mtof(81), type: "sine", gain: 0.03 });
    musicBox(s.t0, s.t1 + 0.85, 1.1); bass(s.t0, s.t1 + 0.85, 0.5); click(ctx, sfx, wt - 0.05, 0.2); chime(ctx, sfx, wt + 0.3, 0.07); }
  // ===== end card
  { const s = S("cta"); band(s.t0 + 0.85, dur - 0.4, 0.85); impact(ctx, big, s.t0 + 0.85, 0.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
