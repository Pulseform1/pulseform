// LIVE CALL: a big sports-broadcast theme (brassy saw stabs, a marching snare, timpani-style hits) at 132 bpm in C major,
// with a crowd that roars on every big moment, and the game underneath: the countdown beeps, the boost whoosh, the FIZZ
// pickup, the power-slide scrape and sparks, the close-call whooshes, the finish fanfare. The replay rewinds on a tape
// swoosh; the slow motion drops to a heartbeat and a drone; the twist lands on a tiny "ting" (the spoon), then a tap
// running and a squeaky dry, and the whole stadium for one clean spoon.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat, screech } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const BPM = 132, b = 60 / BPM;
  // C  F  G  C / Am F G G
  const ROOT = [48, 53, 55, 48, 45, 53, 55, 55], QUAL = [[0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 5, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 2)) % 8;
  const brass = (t, m, d, g = 1) => { for (const dt of [-6, 6]) tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.012 * g, attack: 0.02, release: 0.12, cutoff: 2600, cutoffTo: 1400, detune: dt }); };
  const stab = (t, g = 1, c = chordAt(t)) => QUAL[c].concat([12]).forEach((q, i) => brass(t + i * 0.004, ROOT[c] + 12 + q, 0.32, g));
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.4, freq: mtof(ROOT[c] - 12 + (i % 2 ? 7 : 0)), type: "triangle", gain: 0.07 * g, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.02; t += b / 4, i++) { const k = i % 16;
      if (k === 0 || k === 8 || k === 10) kick(ctx, music, t, 0.3 * g); if (k === 4 || k === 12) snare(ctx, music, t, 0.14 * g); if (k % 2 === 1 && (k === 13 || k === 15 || k === 7)) snare(ctx, music, t, 0.05 * g); hat(ctx, music, t, (k % 2 ? 0.008 : 0.016) * g); } };
  const MEL = [[72, 1], [76, 0.5], [79, 1.5], [77, 0.5], [76, 0.5], [74, 1], [72, 1], [76, 1], [79, 1], [84, 2], [-1, 1], [81, 1], [79, 1], [77, 0.5], [76, 0.5], [74, 2]];
  const melody = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = MEL[i % MEL.length], len = Math.min(d * b, t1 - t); if (m > 0) brass(t, m, len * 0.92, 1.3 * g); t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { bass(t0, t1, g); drums(t0, t1, g); if (tune) melody(t0, t1, g); for (let t = Math.ceil(t0 / (b * 2)) * b * 2; t < t1 - 0.1; t += b * 2) stab(t, 0.45 * g); };
  const crowd = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1200, q: 0.6, attack: 0.12, release: Math.min(1.2, d * 0.5) }); for (let k = 0; k < 18 * Math.max(1, d); k++) { const t = t0 + rnd() * d * 0.85, f = 360 + rnd() * 460;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.007 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const groan = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 1.0, gain: 0.04 * g, freq: 600, freqTo: 350, q: 0.8, attack: 0.1, release: 0.6 }); for (let k = 0; k < 10; k++) { const f = 200 + rnd() * 140; tone(ctx, sfx, { t: t + rnd() * 0.15, dur: 0.9, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.007 * g, cutoff: 900, attack: 0.05, release: 0.5 }); } };
  // the game's sounds
  const beep = (t, hi = false) => tone(ctx, sfx, { t, dur: hi ? 0.35 : 0.14, freq: hi ? 880 : 440, type: "square", gain: 0.05, attack: 0.002, release: 0.05 });
  const boost = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.6, freq: 300, glideTo: 700, type: "sawtooth", gain: 0.05 * g, cutoff: 2600, attack: 0.005, release: 0.4 }); whoosh(ctx, sfx, t - 0.05, 0.8, 0.22 * g); hiss(ctx, sfx, { t, dur: 0.9, gain: 0.05 * g, freq: 1600, freqTo: 500, q: 0.7, release: 0.4 }); };
  const rattle = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.05 + rnd() * 0.03) { click(ctx, sfx, t, 0.04 * g); tone(ctx, sfx, { t, dur: 0.04, freq: 1800 + rnd() * 1500, type: "square", gain: 0.006 * g, release: 0.02 }); } hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.02 * g, type: "lowpass", freq: 900 }); };
  const pickup = (t) => [0, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.06, dur: 0.18, freq: mtof(79 + d), type: "square", gain: 0.04, release: 0.12 }));
  const fizzle = (t) => hiss(ctx, sfx, { t, dur: 0.6, gain: 0.06, type: "highpass", freq: 4000, attack: 0.01, release: 0.4 });
  const sparksS = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.03 + rnd() * 0.04) click(ctx, sfx, t, 0.03 * g * (0.5 + rnd())); screech(ctx, sfx, t0, t1 - t0, 0.03 * g); };
  const spin = (t0, t1) => { screech(ctx, sfx, t0, t1 - t0, 0.05); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.05, freq: 2800, q: 2, attack: 0.05 }); };
  const winJingle = (t) => [0, 4, 7, 12, 16, 19, 24].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.45, freq: mtof(72 + d), type: "square", gain: 0.032, attack: 0.003, release: 0.3 }));
  const loseJingle = (t) => [7, 4, 0].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.16, dur: 0.3, freq: mtof(67 + d), type: "triangle", gain: 0.04, release: 0.2 }));
  const ding = (t, g = 1) => { tone(ctx, sfx, { t, dur: 1.6, freq: 2637, type: "sine", gain: 0.05 * g, attack: 0.002, release: 1.5 }); tone(ctx, sfx, { t, dur: 1.2, freq: 3951, type: "sine", gain: 0.02 * g, attack: 0.002, release: 1.1 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.25 * g); stab(t, 1.4 * g); kick(ctx, music, t, 0.4 * g); };
  const tapeRw = (t, d) => { for (let x = t; x < t + d; x += 0.06) tone(ctx, sfx, { t: x, dur: 0.06, freq: 2400 - (x - t) / d * 1200, glideTo: 2800 - (x - t) / d * 1200, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3000, q: 0.5 }); };

  // ===== hook: the theme in from the first frame, the crowd, the title hit
  { const s = S("hook"), h2 = s.t0 + s.L("h2"); band(0, s.t1, 1); crowd(0.05, 2.2, 1.2); sting(0.08, 1); sting(h2, 1.2); crowd(h2, 1.6, 0.8); stab(wordT("h2", /^loser/i), 1); }
  { const s = S("event"); band(s.t0, s.t1, 0.85); whoosh(ctx, sfx, s.t0, 1.0, 0.2); [/^shopping/i, /^time/i, /^cereal/i].forEach((re) => stab(wordT("s1", re), 0.9)); }
  { const s = S("wes"); bass(s.t0, s.t1, 0.7); drums(s.t0, s.t1, 0.6); crowd(s.t0 + 0.3, 1.2, 0.6); for (let i = 0; i < 5; i++) click(ctx, sfx, wordT("s2", /^extremely/i) + i * 0.09, 0.15); }
  // ===== Dad's run: 1, GO on green, the rocket start
  { const s = S("dadrun"), go = wordT("s3", /^green/i) - 0.05; beep(go - 1); beep(go, true); boost(go + 0.05, 1.2); sting(go + 0.05, 1); band(go, s.t1, 1.05); rattle(go, s.t1, 0.8); crowd(go, 1.8, 1); riser(ctx, music, s.t0, go - s.t0, 0.05); }
  { const s = S("dadtime"), d = wordT("s4", /^dad/i) - 0.15; loseJingle(s.t0 + 0.1); band(s.t0, s.t1, 1); crowd(d, s.t1 - d + 0.3, 1.1); }
  // ===== Nora: the theme softens
  { const s = S("nora"); bass(s.t0, s.t1, 0.6); drums(s.t0, s.t1, 0.4); pad(ctx, music, s.t0, s.dur, [60, 64, 67, 72], { gain: 0.02, cutoff: 1500, attack: 0.3, release: 0.5 }); tone(ctx, sfx, { t: wordT("s5", /^never/i), dur: 0.5, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.3 }); }
  { const s = S("tape"); bass(s.t0, s.t1, 0.7); drums(s.t0, s.t1, 0.6); whoosh(ctx, sfx, s.t0, 0.4, 0.2); sting(wordT("s6", /^zero/i), 0.6); riser(ctx, music, wordT("s6", /^confidence/i), 0.8, 0.06); sting(wordT("s6", /^enormous/i), 1); for (let i = 0; i < 5; i++) click(ctx, sfx, wordT("s6", /^enormous/i) - 0.2 + i * 0.09, 0.15); }
  { const s = S("ghost"); pad(ctx, music, s.t0, s.dur, [60, 63, 67, 70], { gain: 0.03, cutoff: 1800, attack: 0.2, release: 0.4 }); bass(s.t0, s.t1, 0.5); tone(ctx, sfx, { t: wordT("s7", /^ghost/i), dur: 1.0, freq: 900, glideTo: 600, type: "sine", gain: 0.03, attack: 0.1, release: 0.6, vibrato: 6, vibratoDepth: 30 }); }
  // ===== too early: beep, the nope, wheels screaming, GO and the ghost goes
  { const s = S("early"), eb = wordT("s8", /^early/i), wh = wordT("s8", /^wheels/i); beep(s.t0 + 0.05); tone(ctx, sfx, { t: eb - 0.25, dur: 0.4, freq: 300, glideTo: 160, type: "square", gain: 0.05, release: 0.2 }); groan(eb - 0.1, 1.1);
    spin(eb - 0.25, wh + 0.9); beep(wh, true); whoosh(ctx, sfx, wh + 0.1, 0.6, 0.2, 0.4); bass(s.t0, s.t1, 0.6); drums(wh, s.t1, 0.5); }
  { const s = S("couch"); band(s.t0, s.t1, 0.8); crowd(s.t0, s.dur, 0.5); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.2 + i * 0.22, dur: 0.15, freq: 300 + i * 40, type: "triangle", gain: 0.02, release: 0.1 }); }
  // ===== the comeback: FIZZ, the slide
  { const s = S("fizz"), w = wordT("s10", /^wait/i), f = wordT("s10", /^fizz/i), sl = wordT("s10", /^slide/i); tone(ctx, music, { t: s.t0, dur: 0.4, freq: mtof(60), glideTo: mtof(72), type: "sawtooth", gain: 0.03, cutoff: 1800, release: 0.2 }); sting(w, 0.7); band(w, s.t1, 1.1); rattle(s.t0, s.t1, 0.7);
    pickup(f); fizzle(f + 0.05); sparksS(sl - 0.45, s.t1, 1.2); crowd(f, s.t1 - f + 0.5, 0.9); }
  { const s = S("final"); band(s.t0, s.t1, 1.15); rattle(s.t0, s.t1, 0.7); [0, 4, 7, 12, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: s.t0 + 0.15 + i * 0.08, dur: 0.18, freq: mtof(76 + d), type: "square", gain: 0.032, release: 0.1 })); crowd(s.t0, s.dur + 0.4, 1.1); }
  { const s = S("close"), c1 = wordT("s11", /^close/i); band(s.t0, s.t1, 1.15); rattle(s.t0, s.t1, 0.8); whoosh(ctx, sfx, c1 - 0.2, 0.35, 0.25, -0.5); whoosh(ctx, sfx, c1 + 0.05, 0.35, 0.25, 0.5); for (const t of [c1 + 0.05, c1 + 0.3]) tone(ctx, sfx, { t, dur: 0.15, freq: 700, glideTo: 1100, type: "square", gain: 0.035, release: 0.1 }); crowd(c1, s.t1 - c1 + 0.3, 1.2); }
  // ===== replay: the tape winds back, slow and low
  { const s = S("replay"), i = wordT("s12", /^inches/i); tapeRw(s.t0, 0.5); pad(ctx, music, s.t0 + 0.3, s.dur, [57, 60, 64, 69], { gain: 0.025, cutoff: 1400, attack: 0.3, release: 0.4 }); for (let t = s.t0 + 0.4; t < s.t1; t += b) kick(ctx, music, t, 0.12);
    tone(ctx, sfx, { t: i - 0.3, dur: 0.5, freq: 400, glideTo: 900, type: "triangle", gain: 0.03, release: 0.2 }); click(ctx, sfx, i, 0.3); }
  // ===== slow motion: drone, heartbeat, the press
  { const s = S("slowmo"), go = wordT("s14", /^going/i); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(36), type: "sawtooth", gain: 0.045, cutoff: 280, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.025, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.15; t < go - 0.1; t += 0.6) heartbeat(ctx, sfx, t, 0.35); riser(ctx, music, s.t0 + 0.3, go - s.t0 - 0.3, 0.06); click(ctx, sfx, go, 0.4); boost(go + 0.05, 1.3); braam(ctx, big, go + 0.05, 36, 0.1); }
  // ===== finish: everything at once
  { const s = S("finish"), fn = wordT("s15", /^fifty/i) - 0.35; band(s.t0, s.t1, 1.25); rattle(s.t0, fn + 0.3, 0.9); whoosh(ctx, sfx, fn - 0.4, 0.5, 0.25); sting(fn, 1.4); winJingle(fn + 0.1); crowd(fn, s.t1 - fn + 1, 1.6); stab(wordT("s15", /^beats/i), 1.2); }
  if (S("medal")) { const s = S("medal"); band(s.t0, s.t1, 1.2); crowd(s.t0, s.dur + 0.5, 1.5); sting(s.t0 + 0.05, 1); for (let i = 0; i < 8; i++) { const t = s.t0 + 0.6 + i * 0.12; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.08, type: "highpass", freq: 2000 }); } }
  // ===== the long walk: a slow march on a lone snare, the crowd hushed
  { const s = S("walk"); for (let t = s.t0 + 0.1, i = 0; t < s.t1; t += b, i++) { snare(ctx, music, t, i % 2 ? 0.06 : 0.1); tone(ctx, music, { t, dur: b * 0.9, freq: mtof([48, 48, 47, 46][i % 4] - 12), type: "triangle", gain: 0.06, release: 0.2 }); }
    for (let t = s.t0 + 0.2; t < s.t1; t += 0.55) hiss(ctx, sfx, { t, dur: 0.08, gain: 0.05, type: "lowpass", freq: 600 }); }
  // ===== the spoon: silence and a tiny ting
  { const s = S("spoon"), o = wordT("s17", /^one/i); tone(ctx, music, { t: s.t0, dur: o - s.t0, freq: mtof(43), type: "triangle", gain: 0.04, attack: 0.1, release: 0.2 }); ding(o - 0.05, 1.2); crowd(o + 0.6, s.t1 - o, 0.7); }
  // ===== washing it, drying it, what a night
  { const s = S("wash"), dr = wordT("s18", /^drying/i), wn = wordT("s18", /^what/i); hiss(ctx, sfx, { t: s.t0, dur: dr - s.t0, gain: 0.05, type: "lowpass", freq: 2200, attack: 0.05, release: 0.15 });
    for (let t = dr; t < wn - 0.1; t += 0.16) tone(ctx, sfx, { t, dur: 0.1, freq: 1800 + rnd() * 600, glideTo: 2400, type: "sine", gain: 0.02, release: 0.06 });
    band(s.t0, s.t1, 1.1); sting(wn, 1.4); crowd(s.t0, s.dur + 0.6, 1.4); ding(wn + 0.1, 0.6); }
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
