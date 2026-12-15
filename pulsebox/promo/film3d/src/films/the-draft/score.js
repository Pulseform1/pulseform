// THE DRAFT: a bouncy, warm hip-hop-pop cue at 96 bpm in C major (boom-bap kick and clap, a round bass, a Rhodes-ish
// chord stab, a whistled hook), that drops out for the jokes and swells for the ending. On top: the gym (sneaker squeaks,
// the ball's bounces, the crowd, the buzzer), the BONK, and the game's own sounds where it has them: the SPIN (a square
// blip 300 Hz), the reel ticking past names, the chime as a rating drops into a slot (523 + 3 x the rating, a fifth on
// top), the mash taps (square, 400 + 500 x the bar), a card-flip whoosh and the tier slam. Finals: a heartbeat under the
// sweeping needle, then the big hit. The real final: everything drops to a slow-motion drone; the swish, the buzzer, joy.
import { mtof, rnd, tone, hiss, pad, kick, snare, clap, hat, impact, whoosh, riser, chime, click, heartbeat, step } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const BPM = 96, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (C major: C Am F G)
  const ROOT = [48, 45, 41, 43], Q = [[0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 10]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const keys = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b * 2)) * (b * 2); for (let t = st; t < t1 - 0.05; t += b * 2) { const c = chordAt(t); Q[c].forEach((d, i) => tone(ctx, music, { t: t + i * 0.012, dur: b * 1.6, freq: mtof(ROOT[c] + 12 + d), type: "triangle", gain: 0.022 * g, attack: 0.005, release: b * 1.2, cutoff: 2600 })); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.05; t += b, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.8, freq: mtof(ROOT[c] - 12 + (i % 4 === 3 ? 7 : 0)), type: "sine", gain: 0.11 * g, attack: 0.01, release: 0.2 }); tone(ctx, music, { t, dur: b * 0.5, freq: mtof(ROOT[c]), type: "triangle", gain: 0.02 * g, release: 0.15 }); } };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.03; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 5) kick(ctx, music, t, 0.4 * g); if (k === 2 || k === 6) clap(ctx, music, t, 0.1 * g); hat(ctx, music, t, (k % 2 ? 0.016 : 0.024) * g); } };
  const HOOK = [[76, 0.5], [79, 0.5], [81, 1], [79, 0.5], [76, 0.5], [74, 1], [-1, 0.5], [72, 0.5], [74, 0.5], [76, 1.5], [-1, 1]];
  const whistle = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = HOOK[i % HOOK.length], len = Math.min(d * b, t1 - t); if (m > 0) tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "sine", gain: 0.03 * g, attack: 0.03, release: 0.08, vibrato: 5, vibratoDepth: 8 }); t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = false) => { keys(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) whistle(t0, t1, g); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.018 * g, cutoff: 2600, attack: 0.005, release: 0.35 }));

  // ---------------------------------------------------------------- the world
  const bounce = (t, g = 1, pan = 0) => { tone(ctx, sfx, { t, dur: 0.12, freq: 110, glideTo: 70, type: "sine", gain: 0.12 * g, release: 0.1, pan }); hiss(ctx, sfx, { t, dur: 0.04, gain: 0.05 * g, type: "lowpass", freq: 800, pan }); };
  const squeak = (t, g = 1, pan = 0) => tone(ctx, sfx, { t, dur: 0.08, freq: 2400 + rnd() * 900, glideTo: 3200, type: "sine", gain: 0.015 * g, attack: 0.005, release: 0.04, pan });
  const gymBed = (t0, t1, g = 1) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.018 * g, freq: 900, q: 0.5, attack: 0.2, release: 0.3 }); for (let t = t0 + 0.2; t < t1; t += 0.32 + rnd() * 0.2) bounce(t, 0.5 * g, rnd() - 0.5); for (let t = t0 + 0.4; t < t1; t += 0.5 + rnd() * 0.6) squeak(t, g, rnd() - 0.5); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 22; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.007 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const groan = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 1.0, gain: 0.03 * g, freq: 600, q: 0.6, attack: 0.1, release: 0.6 }); for (let k = 0; k < 10; k++) tone(ctx, sfx, { t: t + rnd() * 0.2, dur: 0.8, freq: 260 + rnd() * 120, glideTo: 170, type: "sawtooth", gain: 0.006 * g, cutoff: 1200, release: 0.4, pan: rnd() - 0.5 }); };
  const buzzer = (t, d = 0.9) => { tone(ctx, sfx, { t, dur: d, freq: 220, type: "sawtooth", gain: 0.05, cutoff: 1800, attack: 0.005, release: 0.1 }); tone(ctx, sfx, { t, dur: d, freq: 223, type: "square", gain: 0.03, cutoff: 1400, attack: 0.005, release: 0.1 }); };
  const bonk = (t) => { tone(ctx, sfx, { t, dur: 0.3, freq: 420, glideTo: 180, type: "sine", gain: 0.16, release: 0.25 }); tone(ctx, sfx, { t, dur: 0.2, freq: 900, glideTo: 500, type: "triangle", gain: 0.05, release: 0.15 }); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: t + 0.25 + i * 0.12, dur: 0.1, freq: 1800 + i * 300, type: "sine", gain: 0.02, release: 0.08 }); };
  const ding = (t) => { tone(ctx, sfx, { t, dur: 1.0, freq: mtof(76), type: "sine", gain: 0.1, release: 0.9 }); tone(ctx, sfx, { t: t + 0.45, dur: 1.2, freq: mtof(72), type: "sine", gain: 0.1, release: 1.1 }); };
  const swish = (t) => { hiss(ctx, sfx, { t, dur: 0.35, gain: 0.12, freq: 3000, freqTo: 1200, q: 0.8, attack: 0.02 }); };
  const keyTap = (t, g = 1) => click(ctx, sfx, t, 0.05 * g);
  // the game's own sounds
  const spinBlip = (t) => tone(ctx, sfx, { t, dur: 0.08, freq: 300, glideTo: 200, type: "square", gain: 0.05, release: 0.05 });
  const reelTicks = (t0, t1) => { for (let t = t0, dt = 0.045; t < t1; t += dt, dt *= 1.07) tone(ctx, sfx, { t, dur: 0.025, freq: 1100, type: "square", gain: 0.018, release: 0.015 }); };
  const slotChime = (t, v) => { const f = 523 + v * 3; tone(ctx, sfx, { t, dur: 0.4, freq: f, type: "sine", gain: 0.06, release: 0.35 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.4, freq: f * 1.5, type: "sine", gain: 0.04, release: 0.35 }); };
  const tap = (t, m) => tone(ctx, sfx, { t, dur: 0.03, freq: 400 + m * 500, type: "square", gain: 0.035, release: 0.02 });
  const slam = (t, g = 1) => { impact(ctx, big, t, 0.22 * g); stab(t, 1.1 * g); };

  // ===== 1-2. the bench: a soft, slightly sad version of the tune over the game; the bonk
  { const s = S("hook"), e = S("bonk").t1; pad(ctx, music, s.t0, e - s.t0, [48, 55, 64, 67], { gain: 0.016, cutoff: 1200, attack: 0.4, release: 0.6 }); bass(s.t0, e, 0.6); keys(s.t0, e, 0.6); gymBed(s.t0, e, 1); cheer(s.t0 + 0.6, 1.2, 0.5);
    tone(ctx, sfx, { t: wordT("h1", /^day/i), dur: 0.35, freq: 520, glideTo: 380, type: "triangle", gain: 0.035, release: 0.2 }); }
  { const s = S("bonk"); for (const f of [0, 0.28, 0.52]) whoosh(ctx, sfx, s.t0 + s.dur * f - 0.15, 0.3, 0.08); const hb = s.t0 + s.dur * 0.78; whoosh(ctx, sfx, hb - 0.5, 0.5, 0.08); bonk(hb); }
  // ===== 3-10. at home: the band comes in with the laptop; the create flow, with every game sound
  { const s = S("couch"), e = S("draft").t1; const op = wordT("s1", /^legend/i) - 0.6; whoosh(ctx, sfx, op, 0.5, 0.07); chime(ctx, sfx, wordT("s1", /^legend/i), 0.05);
    pad(ctx, music, s.t0, op - s.t0 + 0.4, [48, 55, 64], { gain: 0.012, cutoff: 1000, attack: 0.4, release: 0.6 }); band(op + 0.3, e, 0.85, true); }
  { const s = S("look"); stab(wordT("s2", /^hoops/i), 0.6); const n0 = wordT("s2", /^nate/i), n1 = wordT("s2", /^great/i) + 0.25; for (let t = n0; t < n1; t += (n1 - n0) / 14) keyTap(t); const k0 = wordT("s2", /^number/i), k1 = wordT("s2", /^seven/i); for (let t = k0; t < k1; t += (k1 - k0) / 16) click(ctx, sfx, t, 0.04); slotChime(k1, 30); }
  { const s = S("mohawk"); click(ctx, sfx, wordT("s3", /^mohawk/i) + 0.1, 0.15); stab(wordT("s3", /^mohawk/i) + 0.1, 0.7); tone(ctx, sfx, { t: wordT("s3", /^course/i), dur: 0.5, freq: 600, glideTo: 900, type: "triangle", gain: 0.03, release: 0.3 }); }
  { const s = S("spin"), go = wordT("s4", /^spin/i); spinBlip(go); click(ctx, sfx, go, 0.15); reelTicks(go + 0.22, go + 0.22 + 2.6 / 1.32); chime(ctx, sfx, go + 0.22 + 2.7 / 1.32, 0.05); }
  { const s = S("shoot"), w94 = wordT("s6", /^ninety/i); slotChime(w94, 94); slam(w94, 0.6); }
  { const s = S("trait"), wi = wordT("s7", /^iron/i); for (let i = 1; i < 6; i++) slotChime(s.t0 + (i - 1) * 0.1, [82, 79, 71, 76, 88][i - 1]); click(ctx, sfx, wi, 0.15); tone(ctx, sfx, { t: wi, dur: 0.5, freq: 330, glideTo: 660, type: "square", gain: 0.03, release: 0.3, cutoff: 1800 }); click(ctx, sfx, s.t1 - 0.75, 0.12); whoosh(ctx, sfx, s.t1 - 0.5, 0.5, 0.1); }
  { const s = S("card"), fl = s.t0, sl = wordT("s8", /^gold/i); riser(ctx, music, s.t0 - 0.5, 0.5, 0.05); for (let t = s.t0; t < s.t0 + 0.8; t += 0.05) click(ctx, sfx, t, 0.02); whoosh(ctx, sfx, fl - 0.1, 0.3, 0.12); hiss(ctx, sfx, { t: fl, dur: 0.3, gain: 0.08, type: "highpass", freq: 4000 }); slam(sl, 1); chime(ctx, sfx, sl + 0.05, 0.06); }
  { const s = S("draft"); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.02, freq: 1000, q: 0.5, attack: 0.2, release: 0.3 }); for (let t = s.t0 + 0.25; t < s.t0 + 2; t += 0.05) click(ctx, sfx, t, 0.012); const w = wordT("s9", /^his/i); impact(ctx, big, w - 0.1, 0.2); cheer(w - 0.6, 1.4, 0.6); }
  // ===== 12-13. the season mirrors: a deflating version, a sad trombone-ish slide for the three Ls, the flat look
  { const s = S("mirror"), e = S("hurt").t1; pad(ctx, music, s.t0, e - s.t0, [45, 52, 60, 64], { gain: 0.016, cutoff: 900, attack: 0.3, release: 0.5 }); bass(s.t0, e, 0.5); gymBed(s.t0, S("hurt").t0 + 0.6, 0.6); groan(wordT("s10", /^three/i) + 0.6, 1);
    for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: wordT("s10", /^three/i) + i * 0.28, dur: 0.35, freq: mtof(58 - i * 2), glideTo: mtof(56 - i * 2), type: "sawtooth", gain: 0.03, cutoff: 1200, release: 0.2 });
    const hu = wordT("s11", /^hurt/i); tone(ctx, sfx, { t: hu + 0.1, dur: 0.9, freq: mtof(55), glideTo: mtof(48), type: "sawtooth", gain: 0.035, cutoff: 900, attack: 0.05, release: 0.5, vibrato: 5, vibratoDepth: 12 }); }
  // ===== 14-15. rehab: taps (the game's), speeding up; PERFECT, the toast; the real team wins: the band, cheering
  { const s = S("rehab"); drums(s.t0, s.t1, 0.7); bass(s.t0, s.t1, 0.6); let m = 0.45; for (let t = s.t0 + 0.1; t < s.t1; t += 0.085) { tap(t, m); m = Math.min(1, m + 0.02); } riser(ctx, music, s.t0, s.dur, 0.06); }
  { const s = S("rise"), a = wordT("s13", /^and/i) - 0.05; chime(ctx, sfx, s.t0 + 0.05, 0.07); slam(s.t0 + 0.05, 0.6); band(s.t0 + 0.2, s.t1, 1, true); cheer(a, s.t1 - a + 0.5, 1.2); buzzer(a, 0.6); for (let i = 0; i < 5; i++) click(ctx, sfx, a + 0.15 + i * 0.16, 0.12); }
  // ===== 16-17. finals night: the band low; the doorbell; the team piling in, the band back up
  { const s = S("hurt"); tone(ctx, sfx, { t: s.t0 + 0.4, dur: 0.45, freq: 220, glideTo: 140, type: "sawtooth", gain: 0.03, cutoff: 900, release: 0.3 }); }
  { const s = S("door"), d = wordT("s14", /^doorbell/i); keys(s.t0, d, 0.6); bass(s.t0, d, 0.6); ding(d); }
  { const s = S("team"); step(ctx, sfx, s.t0 + 0.1, 0.1); whoosh(ctx, sfx, s.t0, 0.5, 0.1); for (let i = 0; i < 8; i++) step(ctx, sfx, s.t0 + 0.3 + i * 0.18, 0.08); cheer(s.t0 + 0.3, s.dur, 0.7); band(s.t0 + 0.1, s.t1, 0.9, true); }
  // ===== 18-19. Game 7: the needle (a ticking pulse, a heartbeat, a riser), the slow-down; FINALS MVP
  { const s = S("bar"); pad(ctx, music, s.t0, s.dur, [45, 52, 57, 64], { gain: 0.02, cutoff: 1100, attack: 0.3, release: 0.3 }); for (let t = s.t0; t < s.t1; t += b) heartbeat(ctx, sfx, t, 0.4); riser(ctx, music, s.t0, s.dur, 0.07);
    for (let t = s.t0; t < s.t1 - 0.9; t += 0.12) tone(ctx, sfx, { t, dur: 0.03, freq: 1400, type: "square", gain: 0.01, release: 0.02 }); }
  { const s = S("mvp"); impact(ctx, big, s.t0 + 0.02, 0.6); stab(s.t0 + 0.02, 1.4); chime(ctx, sfx, s.t0 + 0.05, 0.08); cheer(s.t0 + 0.2, s.dur + 0.8, 1.3); band(s.t0 + 0.1, S("castoff").t0 + 0.3, 1.05, true); }
  // ===== 20. a week later: light and bouncy
  { const s = S("castoff"); keys(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); hat(ctx, music, s.t0, 0.02); const off = s.t0 + s.dur * 0.45; whoosh(ctx, sfx, off - 0.2, 0.3, 0.12); chime(ctx, sfx, off, 0.06); for (let i = 0; i < 4; i++) bounce(off + 0.2 + i * 0.14, 0.7); }
  // ===== 21-23. the real final: the clock, a tense pulse, Coach's call; then slow motion (everything an octave down, a drone,
  // the heartbeat); the swish, the buzzer, the place explodes
  { const s = S("final"); pad(ctx, music, s.t0, s.dur, [40, 47, 52], { gain: 0.02, cutoff: 900, attack: 0.2, release: 0.3 }); for (let t = s.t0; t < s.t1; t += b / 2) kick(ctx, music, t, 0.18); gymBed(s.t0, s.t1, 0.8); cheer(s.t0, s.dur, 0.5); }
  { const s = S("shot"); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(36), type: "sawtooth", gain: 0.03, cutoff: 350, attack: 0.1, release: 0.3 }); pad(ctx, music, s.t0, s.dur, [36, 43, 48, 55], { gain: 0.02, cutoff: 700, attack: 0.2, release: 0.4 });
    for (let t = s.t0 + 0.1; t < s.t1; t += 0.7) heartbeat(ctx, sfx, t, 0.5); riser(ctx, music, s.t0, s.dur, 0.08); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.02, type: "lowpass", freq: 500, attack: 0.2, release: 0.2 }); }
  { const s = S("swish"), sw = s.t0 + 0.55; swish(sw); impact(ctx, big, sw, 0.7); buzzer(sw + 0.05, 1.0); cheer(sw, 3.5, 1.6); stab(sw, 1.4); }
  // ===== 24 + end card: the whole band, the hook, a final hit on REAL
  { const s = S("reveal"), e = dur; band(s.t0, e - 0.3, 1.05, true); const r = wordT("s22", /^real/i); stab(r, 1.2); tone(ctx, sfx, { t: wordT("s22", /^mohawk/i), dur: 0.4, freq: 500, glideTo: 1100, type: "triangle", gain: 0.04, release: 0.25 }); whoosh(ctx, sfx, wordT("s22", /^mohawk/i) - 0.1, 0.4, 0.1);
    chime(ctx, sfx, S("cta").t0 + 0.1, 0.06); pad(ctx, music, e - 2.2, 2.0, [48, 55, 64, 67, 72], { gain: 0.016, cutoff: 1800, attack: 0.3, release: 1.2 }); }
}
