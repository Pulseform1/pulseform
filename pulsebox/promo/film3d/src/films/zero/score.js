// ZERO: an arena anthem (128 bpm, D minor: Dm Bb F C) under a roaring crowd; the controller dies and everything
// cuts to a power-down and a gasp, then a ticking clock and a heartbeat; a lo-fi bedroom groove for the grind; dark
// stingers for ZERO; the walk-out in near silence with hard footsteps; the mask: one held note, then a piano theme
// (F C Dm Bb) that carries the story overseas; "now race me for real" brings the drums back; the win: impact, pyro,
// the crowd exploding and the anthem in major; the last question over the piano.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser, braam, heartbeat, glitch, step } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const B = 60 / 128;
  // ---------------------------------------------------------------- instruments
  const kick = (t, g = 1) => { tone(ctx, music, { t, dur: 0.3, freq: 120, glideTo: 42, gain: 0.15 * g, release: 0.26 }); hiss(ctx, music, { t, dur: 0.015, gain: 0.03 * g, type: "highpass", freq: 3000 }); };
  const snareH = (t, g = 1) => { hiss(ctx, music, { t, dur: 0.2, gain: 0.07 * g, freq: 1900, q: 0.7, release: 0.16 }); tone(ctx, music, { t, dur: 0.12, freq: 210, glideTo: 160, gain: 0.04 * g }); for (const d of [0, 0.011, 0.024]) hiss(ctx, music, { t: t + d, dur: 0.1, gain: 0.025 * g, freq: 1300, q: 1.2 }); };
  const hatH = (t, g = 1, open = false) => hiss(ctx, music, { t, dur: open ? 0.2 : 0.04, gain: 0.016 * g, type: "highpass", freq: 8000, pan: 0.25 });
  const PROG_MIN = [[38, [50, 53, 57, 62]], [34, [50, 53, 58, 62]], [41, [48, 53, 57, 60]], [36, [48, 52, 55, 60]]];   // Dm Bb F C
  const PROG_MAJ = [[41, [53, 57, 60, 65]], [36, [52, 55, 60, 64]], [38, [50, 53, 57, 62]], [34, [50, 53, 58, 62]]];   // F C Dm Bb
  // the anthem: drums, an eighth-note saw bass, stacked saw chords, a sixteenth arp; level 0..1, flags to thin it out
  function anthem(t0, t1, { g = 1, prog = PROG_MIN, drums = true, arp = true, chords = true, fill = true } = {}) {
    if (t1 - t0 < 0.1) return;
    for (let t = t0, i = 0; t < t1 - 0.02; t += B / 2, i++) {
      const bar = Math.floor(i / 8), [root, ch] = prog[bar % prog.length], s = i % 8;
      if (drums) { if (s % 2 === 0) kick(t, g); if (s === 2 || s === 6) snareH(t, g); hatH(t + B / 4, g, s === 7); if (fill && (bar % 4 === 3) && s >= 6) snareH(t + B / 4, g * 0.7); }
      tone(ctx, music, { t, dur: B / 2 * 0.85, freq: mtof(root), type: "sawtooth", gain: 0.034 * g, cutoff: 700, release: 0.05 }); tone(ctx, music, { t, dur: B / 2 * 0.85, freq: mtof(root - 12), gain: 0.04 * g, release: 0.05 });
      if (chords && s === 0) ch.forEach((m) => [-8, 8].forEach((d) => tone(ctx, music, { t, dur: B * 4, freq: mtof(m), type: "sawtooth", gain: 0.006 * g, cutoff: 2400, attack: 0.03, release: 0.4, detune: d, pan: d > 0 ? 0.35 : -0.35 })));
      if (arp) for (let k = 0; k < 2; k++) tone(ctx, music, { t: t + k * B / 4, dur: B / 4 * 0.8, freq: mtof(ch[(i * 2 + k) % ch.length] + 12), type: "square", gain: 0.0045 * g, cutoff: 3200, release: 0.04, pan: k ? 0.4 : -0.4 });
    }
  }
  // the piano theme: broken chords, a melody on top
  const MEL = [77, 76, 74, 72, 74, 76, 72, 69];
  function pianoTheme(t0, t1, g = 1, prog = PROG_MAJ) {
    const beat = 60 / 76;
    for (let t = t0, i = 0; t < t1 - 0.1; t += beat, i++) { const [root, ch] = prog[Math.floor(i / 4) % prog.length]; if (i % 4 === 0) piano(ctx, music, t, root, 0.05 * g, 4); piano(ctx, music, t + beat * 0.5, ch[(i % 3) + 1] - 12, 0.022 * g, 2); if (i % 2 === 0) piano(ctx, music, t, MEL[(i / 2) % MEL.length], 0.03 * g, 2.5); }
  }
  // the crowd: a bed of noise bands; a cheer has voices rising in it; a gasp is a sharp intake
  const crowd = (t0, d, g = 1, att = 0.4, rel = 0.8) => { if (d <= 0.05) return; for (const [f, q, k] of [[320, 0.6, 1], [850, 0.8, 0.8], [2100, 0.9, 0.35]]) hiss(ctx, sfx, { t: t0, dur: d, gain: 0.03 * g * k, freq: f, q, attack: att, release: rel }); };
  const cheer = (t0, d, g = 1) => { crowd(t0, d, g * 1.7, 0.12, 1.3); for (let i = 0; i < 40 * g; i++) tone(ctx, sfx, { t: t0 + rnd() * Math.min(d, 3), dur: 0.5 + rnd() * 0.7, freq: 480 + rnd() * 600, glideTo: 800 + rnd() * 700, type: "sawtooth", gain: 0.0032, cutoff: 2600, attack: 0.05, release: 0.3, pan: rnd() * 2 - 1 }); };
  const gasp = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.8, gain: 0.08 * g, freq: 1500, freqTo: 700, q: 0.6, attack: 0.05, release: 0.6 }); hiss(ctx, sfx, { t, dur: 0.6, gain: 0.04 * g, freq: 500, q: 0.7, attack: 0.05, release: 0.45 }); };
  const powerDown = (t) => { tone(ctx, sfx, { t, dur: 0.55, freq: 900, glideTo: 55, type: "sawtooth", gain: 0.035, cutoff: 3000, cutoffTo: 200, release: 0.2 }); click(ctx, sfx, t, 0.2); tone(ctx, sfx, { t, dur: 0.18, freq: 120, type: "square", gain: 0.02, cutoff: 900, release: 0.05 }); };
  const engine = (t0, d, g = 1) => { if (d <= 0.05) return; tone(ctx, sfx, { t: t0, dur: d, freq: 200, glideTo: 250, type: "sawtooth", gain: 0.007 * g, cutoff: 1300, attack: 0.3, release: 0.2 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.02 * g, type: "lowpass", freq: 900, attack: 0.3, release: 0.3 }); };
  const tick = (t, hi) => { click(ctx, sfx, t, 0.12); tone(ctx, sfx, { t, dur: 0.05, freq: hi ? 2400 : 1800, type: "square", gain: 0.012, cutoff: 5000, release: 0.03 }); };
  const connect = (t) => [72, 79, 84].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.08, dur: 0.18, freq: mtof(m), type: "square", gain: 0.014, cutoff: 4000, release: 0.12 }));
  const pyroBoom = (t) => { impact(ctx, big, t, 0.28); hiss(ctx, sfx, { t, dur: 1.2, gain: 0.09, type: "lowpass", freq: 1400, freqTo: 300, attack: 0.02, release: 1 }); };
  const ding = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.9, freq: mtof(88), gain: 0.03 * g, release: 0.8 }); tone(ctx, sfx, { t: t + 0.09, dur: 0.9, freq: mtof(93), gain: 0.025 * g, release: 0.8 }); };
  const stinger = (t, g = 1) => { braam(ctx, big, t, 38, 0.14 * g); impact(ctx, big, t, 0.22 * g); };

  const S = Object.fromEntries(["hook", "room", "ghost", "grind", "email", "arena", "race", "dead", "walk", "mask", "story", "win", "cta"].map((id) => [id, shot(id)]));
  // ================================================================= HOOK: the roar... dead. Ten seconds.
  { const s = S.hook, tD = wordT("h01", /^died/i), tTen = wordT("h02", /^ten/i), tNever = wordT("h02", /^never/i);
    impact(ctx, big, 0.02, 0.3); anthem(0.02, tD - 0.05, { g: 1.1 }); cheer(0, tD + 0.1, 1.1); engine(0, tD, 1.4); whoosh(ctx, sfx, 0.4, 0.8, 0.05);
    powerDown(tD - 0.02); gasp(tD + 0.05, 1.3); crowd(tD + 0.4, s.t1 - tD, 0.35, 0.3, 0.6);
    tone(ctx, music, { t: tD + 0.2, dur: s.t1 - tD + 0.5, freq: mtof(38), type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.4, release: 0.4 });
    for (let t = tTen - 0.05, i = 0; t < s.t1 + 0.3; t += 0.5, i++) tick(t, i % 2 === 0); for (let t = tTen + 0.2; t < s.t1; t += 0.85) heartbeat(ctx, sfx, t, 0.35);
    stinger(tNever, 0.9); riser(ctx, sfx, s.t1 - 0.9, 0.9, 0.05); }
  // ================================================================= ROOM: the rewind; a quiet bedroom groove
  { const s = S.room; tone(ctx, sfx, { t: s.t0, dur: 0.7, freq: 3000, glideTo: 200, type: "sawtooth", gain: 0.012, cutoff: 5000, release: 0.1 }); hiss(ctx, sfx, { t: s.t0, dur: 0.7, gain: 0.05, freq: 6000, freqTo: 400, q: 0.8 }); glitch(ctx, sfx, s.t0, 0.35, 0.03);
    const lofi = (t0, t1, g = 1) => { const b = 60 / 84; for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) { const s8 = i % 8; if (s8 === 0 || s8 === 5) tone(ctx, music, { t, dur: 0.25, freq: 95, glideTo: 45, gain: 0.08 * g, release: 0.2 }); if (s8 === 2 || s8 === 6) hiss(ctx, music, { t, dur: 0.12, gain: 0.03 * g, freq: 2400, q: 0.8 }); hiss(ctx, music, { t, dur: 0.03, gain: 0.008 * g, type: "highpass", freq: 7000 }); if (i % 8 === 0) [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]][Math.floor(i / 8) % 4].forEach((m) => piano(ctx, music, t, m, 0.022 * g, b * 4)); } };
    lofi(s.t0 + 0.6, S.ghost.t0 + 0.3, 1); ding(wordT("n01", /^ranked/i), 0.8); engine(s.t0, s.dur, 0.4); }
  // ================================================================= GHOST: ZERO; no picture, no voice; -1.000, every time
  { const s = S.ghost, tZ = wordT("n02", /^zero/i), L3 = s.t0 + s.L("n03"), tEx = wordT("n03", /^exactly/i), tSec = wordT("n03", /^second/i);
    tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(38), type: "sawtooth", gain: 0.025, cutoff: 400, attack: 0.5, release: 0.5 }); for (let t = s.t0; t < s.t1; t += B) tone(ctx, music, { t, dur: 0.12, freq: mtof(50), type: "triangle", gain: 0.02, release: 0.1 });
    engine(s.t0, L3 - s.t0, 1); whoosh(ctx, sfx, s.t0 + 0.3, 1.2, 0.06, 0.5); stinger(tZ, 0.8); glitch(ctx, sfx, wordT("n02", /^picture/i) - 0.2, 0.18, 0.04); glitch(ctx, sfx, wordT("n02", /^voice/i) - 0.2, 0.18, 0.04);
    const seg = (tEx - L3) / 3; for (let k = 0; k < 3; k++) { const t = L3 + k * seg; whoosh(ctx, sfx, t, 0.35, 0.07); impact(ctx, big, t + 0.35, 0.18); tone(ctx, sfx, { t: t + 0.35, dur: 0.25, freq: mtof(58), type: "square", gain: 0.012, cutoff: 1500, release: 0.2 }); }
    tone(ctx, music, { t: tEx - 0.1, dur: s.t1 - tEx + 0.3, freq: mtof(74), glideTo: mtof(73), gain: 0.012, attack: 0.2, release: 0.3 }); stinger(tSec, 1); }
  // ================================================================= GRIND: the montage; the rank falls; #1 is ZERO
  { const s = S.grind, L5 = s.t0 + s.L("n05"), L6 = s.t0 + s.L("n06"), tZ = wordT("n06", /zero/i);
    anthem(s.t0, L6 - 0.1, { g: 0.75, chords: false }); for (let t = s.t0; t < L5; t += 0.31) tick(t, false);
    [wordT("n05", /^5,?000|^five/i), wordT("n05", /^500|hundred/i)].forEach((t) => { impact(ctx, big, t, 0.15); whoosh(ctx, sfx, t - 0.3, 0.3, 0.05); });
    const t2 = wordT("n05", /^two|^2/i); riser(ctx, sfx, t2 - 0.8, 0.8, 0.05); impact(ctx, big, t2, 0.3); chime(ctx, sfx, t2 + 0.05, 0.03);
    tone(ctx, music, { t: L6, dur: s.t1 - L6 + 0.4, freq: mtof(38), type: "sawtooth", gain: 0.035, cutoff: 350, attack: 0.3, release: 0.4 }); stinger(tZ, 1.1); }
  // ================================================================= EMAIL: the notification; the invitation; JAY VS ZERO
  { const s = S.email, tVs = wordT("n07", /^versus/i);
    [76, 81].forEach((m, i) => tone(ctx, sfx, { t: s.t0 + s.lead + 0.15 + i * 0.12, dur: 0.6, freq: mtof(m), gain: 0.03, release: 0.5 }));
    pad(ctx, music, s.t0, s.dur, [50, 57, 62, 65], { gain: 0.03, cutoff: 900, attack: 1.2, release: 0.5, type: "sawtooth" }); riser(ctx, sfx, tVs - 1.6, 1.6, 0.06); impact(ctx, big, tVs, 0.3); tone(ctx, big, { t: tVs, dur: 1.5, freq: mtof(26), gain: 0.18, release: 1.3 }); }
  // ================================================================= ARENA: the roar, pyro, the anthem; ZERO walks out
  { const s = S.arena, L9 = s.t0 + s.L("n09"), tMask = wordT("n09", /^mask/i);
    pyroBoom(s.t0 + 0.1); cheer(s.t0, L9 - s.t0 + 0.3, 1.3); anthem(s.t0, L9 - 0.05, { g: 1.15 }); for (let i = 0; i < 6; i++) hiss(ctx, sfx, { t: s.t0 + i * 0.12, dur: 1.4, gain: 0.02, type: "highpass", freq: 5000, release: 1.2 });
    // the walk-out: the music drops to a pulse, the crowd hushes, his footsteps, the follow spot
    impact(ctx, big, L9, 0.2); click(ctx, sfx, L9 + 0.02, 0.3); crowd(L9, s.t1 - L9, 0.6, 0.2, 0.6);
    for (let t = L9; t < s.t1; t += B * 2) heartbeat(ctx, sfx, t, 0.3); tone(ctx, music, { t: L9, dur: s.t1 - L9 + 0.3, freq: mtof(38), type: "sawtooth", gain: 0.03, cutoff: 280, attack: 0.3, release: 0.3 });
    for (let t = L9 + 0.1; t < tMask + 0.9; t += 0.42) step(ctx, sfx, t, 0.08, true); stinger(tMask, 0.7); }
  // ================================================================= RACE: lap one, lap two, dead even
  { const s = S.race, tF = wordT("n10", /^final/i); anthem(s.t0, s.t1 + 0.05, { g: 1.15 }); engine(s.t0, s.dur, 1.5); cheer(tF - 0.3, s.t1 - tF + 0.5, 1);
    line("n10").words.filter((w) => /^lap/i.test(w.w)).forEach((w) => { whoosh(ctx, sfx, w.t - 0.2, 0.3, 0.06); impact(ctx, big, w.t, 0.12); }); riser(ctx, sfx, s.t1 - 1.2, 1.2, 0.05); }
  // ================================================================= DEAD: the controller dies; ten... seven, six, five
  { const s = S.dead, tD = wordT("n11", /^died/i);
    anthem(s.t0, tD - 0.05, { g: 1.1 }); cheer(s.t0, tD - s.t0, 0.9); engine(s.t0, tD - s.t0, 1.4);
    powerDown(tD - 0.02); gasp(tD + 0.05, 1.4); crowd(tD + 0.5, s.t1 - tD, 0.3, 0.4, 0.5);
    tone(ctx, music, { t: tD + 0.2, dur: s.t1 - tD + 0.4, freq: mtof(38), type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.3, release: 0.4 });
    for (let t = tD + 0.4, i = 0; t < s.t1 + 0.2; t += 0.5, i++) tick(t, i % 2 === 0); for (let t = tD + 0.5; t < s.t1; t += 0.7) heartbeat(ctx, sfx, t, 0.4);
    [/^seven|^7/i, /^six|^6/i, /^five|^5/i].forEach((re, i) => { const t = wordT("n12", re); impact(ctx, big, t, 0.18 + i * 0.04); tone(ctx, sfx, { t, dur: 0.4, freq: mtof(62 - i), type: "square", gain: 0.012, cutoff: 1500, release: 0.3 }); }); }
  // ================================================================= WALK: he stands; hard steps across the stage; the spare connects
  { const s = S.walk, tS = wordT("n13", /^stood/i), tW = wordT("n13", /^walked/i), tSp = wordT("n13", /^spare/i);
    crowd(s.t0, s.dur, 0.45, 0.3, 0.4); for (let t = s.t0; t < s.t1; t += 0.75) heartbeat(ctx, sfx, t, 0.3); for (let t = s.t0, i = 0; t < tS; t += 0.5, i++) tick(t, i % 2 === 0);
    hiss(ctx, sfx, { t: tS - 0.1, dur: 0.4, gain: 0.03, type: "lowpass", freq: 700 }); gasp(tS + 0.1, 0.6); click(ctx, sfx, tS + 0.05, 0.3);
    for (let t = tW; t < tSp; t += 0.45) step(ctx, sfx, t, 0.1, true); tone(ctx, music, { t: tS, dur: s.t1 - tS + 0.5, freq: mtof(62), gain: 0.008, attack: 1.2, release: 0.5 }); connect(tSp + 0.3); }
  // ================================================================= MASK: one held note... his dad. The piano theme begins.
  { const s = S.mask, tDad = wordT("n15", /^dad/i);
    tone(ctx, music, { t: s.t0, dur: tDad - s.t0 + 0.2, freq: mtof(81), gain: 0.012, attack: 0.8, release: 0.3 }); tone(ctx, music, { t: s.t0, dur: tDad - s.t0, freq: mtof(45), gain: 0.025, attack: 1, release: 0.3 });
    hiss(ctx, sfx, { t: wordT("n14", /^off/i) - 0.2, dur: 0.5, gain: 0.02, freq: 3000, q: 1, attack: 0.3 });
    impact(ctx, big, tDad, 0.25); [53, 57, 60, 65].forEach((m, i) => piano(ctx, music, tDad + i * 0.06, m, 0.05, 4)); pad(ctx, music, tDad, s.t1 - tDad + 1, [53, 60, 65, 69], { gain: 0.035, cutoff: 1500, attack: 0.8, release: 1, type: "triangle" });
    gasp(tDad + 0.15, 1.2); cheer(tDad + 1.0, s.t1 - tDad + 1, 0.6); }
  // ================================================================= STORY: the piano theme overseas; "now race me for real"
  { const s = S.story, L18 = s.t0 + s.L("n18"), tNow = wordT("n18", /^now/i);
    pianoTheme(s.t0, L18 + 0.4, 1); pad(ctx, music, s.t0, L18 - s.t0, [41, 48, 53, 57], { gain: 0.028, cutoff: 1100, attack: 1.2, release: 0.8, type: "triangle" });
    hiss(ctx, sfx, { t: s.t0, dur: L18 - s.t0, gain: 0.012, type: "lowpass", freq: 600, attack: 0.8, release: 0.6 });   // wind outside
    ding(wordT("n16", /^landed/i) - 0.2, 0.7); whoosh(ctx, sfx, wordT("n17", /^other/i) - 0.3, 1.0, 0.04);
    crowd(L18 - 0.2, s.t1 - L18 + 0.4, 0.4, 0.3, 0.3); riser(ctx, sfx, tNow - 0.4, s.t1 - tNow + 0.4, 0.07); tone(ctx, music, { t: tNow, dur: s.t1 - tNow, freq: mtof(38), glideTo: mtof(50), type: "sawtooth", gain: 0.02, cutoff: 400, cutoffTo: 2000, attack: 0.5 }); }
  // ================================================================= WIN: the final lap; won; the eruption; the question
  { const s = S.win, tWon = wordT("n19", /^won/i), tSec = wordT("n19", /^second/i), Le = s.t0 + s.L("e01");
    impact(ctx, big, s.t0, 0.25); anthem(s.t0, tWon - 0.08, { g: 1.2 }); engine(s.t0, tWon - s.t0, 1.6); cheer(s.t0, tWon - s.t0, 1.2);
    // the line in slow motion: everything drops to a hum, then the hit
    tone(ctx, music, { t: tWon - 0.08, dur: tSec - tWon + 0.4, freq: mtof(74), glideTo: mtof(79), gain: 0.012, attack: 0.1, release: 0.1 }); hiss(ctx, sfx, { t: tWon - 0.08, dur: tSec - tWon + 0.3, gain: 0.03, type: "lowpass", freq: 500, attack: 0.1 });
    impact(ctx, big, tSec + 0.05, 0.4); tone(ctx, big, { t: tSec + 0.05, dur: 2, freq: mtof(29), gain: 0.2, release: 1.8 }); chime(ctx, sfx, tSec + 0.1, 0.04);
    const tE = tSec + 1.0; pyroBoom(tE); pyroBoom(tE + 0.4); cheer(tE, Le - tE + 0.6, 7); anthem(tE, Le - 0.1, { g: 4, prog: PROG_MAJ }); crowd(Le - 0.1, s.t1 - Le, 1.2, 0.3, 0.8);
    for (let i = 0; i < 10; i++) hiss(ctx, sfx, { t: tE + i * 0.15, dur: 1.4, gain: 0.018, type: "highpass", freq: 5000, release: 1.2 });
    // the question: the crowd far away, the piano
    pianoTheme(Le - 0.1, s.t1 + 0.6, 0.9); crowd(Le, s.t1 - Le, 0.5, 0.5, 0.5); }
  // ================================================================= CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [41, 48, 53, 57], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [65, 69, 72, 77, 72].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
