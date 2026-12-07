// THE CROOKED PLANK: a light medieval folk tune in D dorian (a plucked lute, a recorder melody, a tabor and a frame
// drum, a soft horn chord) that turns dark and heavy for the siege, then comes back warm. Every action has its sound:
// hammer knocks on the planks, the court's laughter stings, the builder's thump on landing, the planks clattering, the
// catapult's creak, thunk and whoosh, each boulder's crash and the long wooden groan of a wall folding over; the tower
// falling; a boulder bouncing off the little fort with a "tonk"; strain and a snap for the triangle; crickets at night.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, groan, chime, click, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const S = (id) => shot(id);
  const BPM = 112, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D dorian: Dm C Dm G / Dm C F C)
  const ROOT = [50, 48, 50, 55, 50, 48, 53, 48], QUAL = [[0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const lute = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.6, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.55, cutoff: 3000 });
    tone(ctx, music, { t, dur: 0.25, freq: mtof(m) * 2, type: "sawtooth", gain: 0.012 * g, attack: 0.002, release: 0.22, cutoff: 2600, cutoffTo: 600 }); };
  // an arpeggiated lute: chord tones in eighths
  const strum = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.05; t += b / 2, i++) { const c = Math.floor(i / 8) % 8, r = ROOT[c], q = QUAL[c], pat = [0, 1, 2, 1, 0, 2, 1, 2][i % 8];
      lute(t, r + q[pat] + (pat === 0 && i % 8 === 0 ? -12 : 0), g); } };
  // the recorder tune: a jaunty phrase that loops
  const TUNE = [[62, 1], [64, 0.5], [65, 0.5], [67, 1], [65, 0.5], [64, 0.5], [62, 1.5], [60, 0.5], [62, 2], [69, 1], [67, 0.5], [65, 0.5], [64, 1], [62, 0.5], [60, 0.5], [62, 3], [-1, 1]];
  const recorder = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = TUNE[i % TUNE.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m + 12), type: "sine", gain: 0.035 * g, attack: 0.03, release: 0.08 });
      tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m + 24), type: "sine", gain: 0.006 * g, attack: 0.03, release: 0.08 });
      hiss(ctx, music, { t, dur: len * 0.9, gain: 0.004 * g, freq: mtof(m + 12) * 2, q: 4, attack: 0.03 }); } t += d * b; i++; } };
  const tabor = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 5) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.09 * g); if (k % 2) hat(ctx, music, t, 0.012 * g); } };
  const horn = (t0, t1, notes = [50, 57, 62, 65], g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, notes, { gain: 0.03 * g, cutoff: 1100, attack: 0.3, release: 0.6 }); };
  const folk = (t0, t1, g = 1, tune = true) => { strum(t0, t1, g); tabor(t0, t1, 0.8 * g); if (tune) recorder(t0, t1, g); };
  // the siege: low war drums and a dark horn drone
  const war = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || k === 6) { kick(ctx, music, t, 0.5 * g); tone(ctx, music, { t, dur: 0.5, freq: 55, glideTo: 40, gain: 0.15 * g, release: 0.45 }); } if (k === 4) snare(ctx, music, t, 0.14 * g); }
    horn(t0, t1, [38, 45, 50, 53], 1.2 * g); };
  const sting = (t, notes = [62, 66, 69], g = 1) => notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.03, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.025 * g, cutoff: 2200, attack: 0.01, release: 0.4 }));

  // ---------------------------------------------------------------- sounds
  const knock = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.09, freq: 420, glideTo: 260, type: "triangle", gain: 0.16 * g, release: 0.08 }); hiss(ctx, sfx, { t, dur: 0.04, gain: 0.14 * g, freq: 2200, q: 1.5 });
    tone(ctx, sfx, { t, dur: 0.18, freq: 180, gain: 0.06 * g, release: 0.15 }); };
  const hammering = (t0, t1, rate = 2.4, g = 1) => { for (let t = t0; t < t1 - 0.05; t += 1 / rate) knock(t + rnd() * 0.01, g * (0.8 + rnd() * 0.3)); };
  const creak = (t, d = 0.5, g = 1) => { const f = 160 + rnd() * 80; tone(ctx, sfx, { t, dur: d, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.03 * g, cutoff: 900, q: 6, attack: 0.05, release: d * 0.4 });
    for (let x = t; x < t + d; x += 0.03 + rnd() * 0.02) click(ctx, sfx, x, 0.012 * g); };
  const crack = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.08, gain: 0.3 * g, type: "highpass", freq: 1500 }); tone(ctx, sfx, { t, dur: 0.12, freq: 300, glideTo: 90, gain: 0.15 * g, release: 0.1 });
    for (let k = 0; k < 5; k++) click(ctx, sfx, t + 0.02 + k * 0.025 + rnd() * 0.01, 0.06 * g); };
  const clatter = (t, n = 5, g = 1) => { for (let k = 0; k < n; k++) { const x = t + k * 0.09 + rnd() * 0.05; tone(ctx, sfx, { t: x, dur: 0.12, freq: 300 + rnd() * 250, glideTo: 180, type: "triangle", gain: 0.07 * g, release: 0.1 }); hiss(ctx, sfx, { t: x, dur: 0.05, gain: 0.05 * g, freq: 1800 }); } };
  const thud = (t, g = 1) => { kick(ctx, sfx, t, 0.45 * g); step(ctx, sfx, t, 0.3 * g); hiss(ctx, sfx, { t, dur: 0.4, gain: 0.08 * g, type: "lowpass", freq: 900, release: 0.35 }); };
  const crash = (t, g = 1) => { impact(ctx, big, t, 0.5 * g); crack(t, g); hiss(ctx, big, { t, dur: 1.6, gain: 0.12 * g, type: "lowpass", freq: 1400, freqTo: 200, release: 1.4 }); clatter(t + 0.15, 7, 0.8 * g); };
  const fold = (t, d, g = 1) => { groan(ctx, sfx, t, d, 0.25 * g); for (let k = 0; k < 4; k++) creak(t + k * d / 4, 0.4, 0.8 * g); };
  const flop = (t, g = 1) => { impact(ctx, big, t, 0.45 * g); hiss(ctx, big, { t, dur: 2.2, gain: 0.14 * g, type: "lowpass", freq: 700, freqTo: 150, attack: 0.02, release: 2.0 }); clatter(t + 0.05, 9, g); };
  const launch = (t, g = 1) => { creak(t - 0.5, 0.45, g); tone(ctx, sfx, { t, dur: 0.18, freq: 120, glideTo: 50, gain: 0.3 * g, release: 0.15 }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.15 * g, freq: 900 }); whoosh(ctx, sfx, t + 0.05, 0.8, 0.22 * g); };
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.011 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const tonk = (t) => { tone(ctx, sfx, { t, dur: 0.4, freq: 210, glideTo: 180, type: "triangle", gain: 0.18, release: 0.35 }); tone(ctx, sfx, { t, dur: 0.3, freq: 630, type: "sine", gain: 0.05, release: 0.25 }); kick(ctx, sfx, t, 0.2); };
  const crickets = (t0, t1, g = 0.012) => { for (let t = t0; t < t1 - 0.1; t += 0.32 + rnd() * 0.25) for (let j = 0; j < 3; j++) tone(ctx, sfx, { t: t + j * 0.04, dur: 0.025, freq: 4400 + rnd() * 300, gain: g, attack: 0.003, release: 0.015, pan: 0.5 }); };
  const birds = (t0, t1) => { for (let t = t0 + 0.3; t < t1 - 0.3; t += 0.9 + rnd() * 1.2) bird(ctx, sfx, t, 0.016); };
  const wind = (t0, t1, g = 0.03) => hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "lowpass", freq: 600, attack: 0.5, release: 0.5 });

  // ===== hook: hammer and tune from the first frame
  { const s = S("hook"); folk(s.t0, s.t1, 1); hammering(s.t0 + 0.05, s.t1 * 0.45, 2.4); birds(s.t0, s.t1); wind(s.t0, S("hillfort").t1, 0.02); }
  // ===== the throne room: the king's big laugh, then the tune stops for his speech
  { const s = S("throne"), sq = wordT("s1", /^square/i), st = wordT("s1", /^strongest/i); laughs(s.t0, sq - s.t0, 18, 1.2); strum(s.t0, sq - 0.1, 0.7); tabor(s.t0, sq - 0.1, 0.5);
    horn(sq - 0.1, s.t1, [50, 57, 62, 66], 1.1); sting(st, [62, 66, 69, 74], 1.2); }
  // ===== thrown out: whoosh, thud, planks clatter, the door booms shut
  { const s = S("thrown"), thr = wordT("s2", /^threw/i) + 0.05, pl = wordT("s2", /^crooked/i); whoosh(ctx, sfx, thr, 0.8, 0.3); thud(thr + 0.9); sting(thr + 0.9, [57, 60, 64], 0.8);
    for (let i = 0; i < 5; i++) clatter(pl - 0.3 + i * 0.16 + 0.8, 2, 0.8); impact(ctx, big, s.t1 - 0.25, 0.3); thud(s.t1 - 0.25, 0.7); }
  // ===== the hill fort: the tune comes back as he builds
  { const s = S("hillfort"); folk(s.t0, s.t1, 0.9); hammering(s.t0 + 0.1, s.t1 - 0.6, 2.6, 0.8); chime(ctx, sfx, wordT("s3", /^triangles/i), 0.06); }
  // ===== the court laughs harder
  { const s = S("laugh"); laughs(s.t0, s.dur, 30, 1.4); strum(s.t0, s.t1, 0.6); tabor(s.t0, s.t1, 0.7); }
  // ===== dawn: the catapults
  { const s = S("catapults"); braam(ctx, big, s.t0 + 0.1, 38, 0.3); war(s.t0, s.t1, 0.7); for (let t = s.t0 + 0.2; t < s.t1; t += b) step(ctx, sfx, t, 0.05); for (let k = 0; k < 4; k++) creak(s.t0 + 0.3 + k * 0.5, 0.4, 0.6); }
  // ===== the first wall folds
  { const s = S("fold"), hit = wordT("s6", /^hit/i), fl = wordT("s6", /^flat/i); launch(Math.max(s.t0 + 0.05, hit - 1.1)); war(s.t0, s.t1, 0.8); crash(hit, 1); fold(hit + 0.1, Math.max(0.6, fl - hit), 1); flop(fl, 1); braam(ctx, big, fl, 38, 0.25); }
  // ===== and the next... and the next
  { const s = S("fold2"), n2 = wordT("s7", /^and/i); war(s.t0, s.t1, 0.8); const h1 = s.t0 + Math.min(0.45, (n2 - s.t0) * 0.4); crash(h1, 0.9); fold(h1 + 0.1, 0.8, 0.8); flop(h1 + 0.9, 0.8);
    crash(n2 + 0.3, 0.9); fold(n2 + 0.4, 1.2, 1); flop(n2 + 1.5, 1.1); }
  // ===== the little fort doesn't even wobble: a "tonk" and the tune returns, smug
  { const s = S("hold"), hit = s.t0 + Math.min(0.75, s.dur * 0.3); whoosh(ctx, sfx, s.t0, hit - s.t0, 0.2); tonk(hit); strum(hit + 0.1, s.t1, 0.8); recorder(hit + 0.1, s.t1, 0.9); sting(wordT("s8", /^wobble/i), [62, 65, 69], 0.7); }
  // ===== why: lighter plucks under the explanation
  { const s = S("why1"), dm = wordT("s9", /^diamond/i); strum(s.t0, s.t1, 0.6); tabor(s.t0, s.t1, 0.35); creak(wordT("s9", /^push/i) + 0.3, Math.max(0.5, dm - wordT("s9", /^push/i)), 1); chime(ctx, sfx, dm, 0.05); }
  { const s = S("why2"), br = wordT("s10", /^breaks/i), un = wordT("s10", /^unless/i); strum(s.t0, un, 0.6); tabor(s.t0, un, 0.35);
    for (let t = s.t0 + 0.3; t < br; t += 0.25) creak(t, 0.2, 0.4); tone(ctx, sfx, { t: un - 0.2, dur: br - un + 0.2, freq: 120, glideTo: 260, type: "sawtooth", gain: 0.025, cutoff: 1200, attack: 0.2, release: 0.05 }); crack(br, 1.4); thud(br + 0.4, 0.6); horn(br + 0.1, s.t1, [50, 57, 62, 65], 0.8); }
  // ===== night: crickets, a soft lute
  { const s = S("moved"); crickets(s.t0, s.t1); for (let i = 0, t = s.t0 + 0.2; t < s.t1 - 0.3; t += b, i++) lute(t, [62, 65, 69, 65][i % 4] - 12, 0.6); horn(s.t0, s.t1, [50, 57, 62, 65], 0.7); }
  // ===== the loop: back to the opening tune and hammer, so the end runs straight into the start
  { const s = S("loop"); folk(s.t0, s.t1, 1); hammering(s.t0 + 0.2, s.t1 - 0.1, 2.4); birds(s.t0, s.t1); }
  // ===== end card
  { const s = S("cta"); folk(s.t0, dur - 0.4, 0.9); horn(dur - 1.2, dur - 0.2, [50, 57, 62, 66], 1.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
