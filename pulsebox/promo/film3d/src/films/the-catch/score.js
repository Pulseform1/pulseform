// THE CATCH: a bouncy sea-shanty adventure cue at 126 bpm in D major (plucked "guitar" strums, a bass on the ones and threes,
// a whistle-like lead, a stomp-and-clap beat) that turns to D minor for the trench and the storm, and comes home in a big
// major key for the reveal. The game's own sounds where it has them: the cast whoosh and splash, the bite blip, the
// PERFECT HOOK arpeggio, reel ticks while you hold, the line creaking under strain, the SNAP, the catch jingle. Under
// the legend: wind, rain and thunder; round the campfire, a crackle. The slow motion drops to a drone and a heartbeat.
import { mtof, rnd, tone, hiss, pad, kick, snare, clap, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 126, b = 60 / BPM;

  // ---------------------------------------------------------------- the band
  const MAJ = { root: [38, 43, 45, 38], q: [[0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]] };   // D G A D
  const MIN = { root: [38, 34, 36, 33], q: [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]] };   // Dm Bb C A
  const chord = (K, t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const strum = (K, t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { if ([0, 3, 4, 6, 7].indexOf(i % 8) < 0) continue; const c = chord(K, t), r = K.root[c] + 24, up = i % 2;
      K.q[c].concat([12]).forEach((d, j) => tone(ctx, music, { t: t + (up ? (3 - j) : j) * 0.012, dur: 0.3, freq: mtof(r + d), type: "triangle", gain: 0.02 * g * (up ? 0.7 : 1), attack: 0.002, release: 0.25, cutoff: 3000 })); } };
  const bass = (K, t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.05; t += b, i++) { if (i % 2) continue; const c = chord(K, t); tone(ctx, music, { t, dur: b * 0.8, freq: mtof(K.root[c] + (i % 4 === 2 ? 7 : 0)), type: "triangle", gain: 0.09 * g, attack: 0.005, release: 0.2 }); } };
  const beat = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.05; t += b, i++) { kick(ctx, music, t, (i % 2 ? 0.16 : 0.26) * g); if (i % 2) clap(ctx, music, t, 0.07 * g); hat(ctx, music, t + b / 2, 0.012 * g); } };
  const TUNE = [[74, 1], [78, 0.5], [81, 1], [78, 0.5], [76, 1], [74, 1], [73, 0.5], [74, 0.5], [76, 1], [78, 1], [76, 0.5], [74, 1.5]];
  const TUNEm = [[74, 1], [77, 0.5], [81, 1], [77, 0.5], [76, 1], [74, 1], [72, 0.5], [74, 0.5], [70, 1], [69, 1.5], [-1, 0.5], [69, 1]];
  const whistle = (T, t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = T[i % T.length], len = Math.min(d * b, t1 - t); if (m > 0) tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sine", gain: 0.03 * g, attack: 0.02, release: 0.08, vibrato: 5.5, vibratoDepth: 8 }); t += d * b; i++; } };
  const band = (K, t0, t1, g = 1, tune = true) => { strum(K, t0, t1, g); bass(K, t0, t1, g); beat(t0, t1, g); if (tune) whistle(K === MAJ ? TUNE : TUNEm, t0, t1, g); };
  const stab = (t, g = 1, minor = false) => (minor ? [50, 57, 62, 65] : [50, 57, 62, 66]).forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.6, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2600, attack: 0.005, release: 0.4 }));

  // ---------------------------------------------------------------- the water and the game
  const splash = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.5, gain: 0.12 * g, type: "lowpass", freq: 2600, freqTo: 500, attack: 0.005, release: 0.3 }); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: t + 0.03 + rnd() * 0.2, dur: 0.06, freq: 600 + rnd() * 900, glideTo: 1400 + rnd() * 600, type: "sine", gain: 0.02 * g, release: 0.04 }); };
  const castW = (t, g = 1) => { whoosh(ctx, sfx, t, 0.5, 0.16 * g); tone(ctx, sfx, { t, dur: 0.5, freq: 500, glideTo: 1200, type: "triangle", gain: 0.025 * g, release: 0.3 }); for (let x = t; x < t + 0.6; x += 0.035) click(ctx, sfx, x, 0.03 * g); };
  const plip = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.1, freq: 700, glideTo: 950, type: "sine", gain: 0.05 * g, release: 0.08 });
  const biteB = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 880, type: "square", gain: 0.04, release: 0.06 }); tone(ctx, sfx, { t: t + 0.1, dur: 0.16, freq: 1320, type: "square", gain: 0.04, release: 0.1 }); };
  const perfect = (t) => [1047, 1319, 1568, 2093].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.06, dur: 0.3, freq: f, type: "triangle", gain: 0.06, attack: 0.003, release: 0.2 }));
  const reelTicks = (t0, t1, g = 1, rate = 0.05) => { for (let t = t0; t < t1; t += rate) click(ctx, sfx, t, 0.04 * g); };
  const creak = (t0, d, g = 1) => { tone(ctx, sfx, { t: t0, dur: d, freq: 180, glideTo: 260, type: "sawtooth", gain: 0.02 * g, cutoff: 900, q: 6, attack: 0.1, release: 0.15, vibrato: 14, vibratoDepth: 12 }); };
  const snapS = (t) => { tone(ctx, sfx, { t, dur: 0.35, freq: 1800, glideTo: 200, type: "sawtooth", gain: 0.06, cutoff: 4000, release: 0.25 }); click(ctx, sfx, t, 0.5); hiss(ctx, sfx, { t, dur: 0.15, gain: 0.15, type: "highpass", freq: 3000 }); };
  const thunder = (t, g = 1) => { hiss(ctx, big, { t, dur: 2.4, gain: 0.25 * g, type: "lowpass", freq: 300, freqTo: 80, attack: 0.02, release: 1.8 }); tone(ctx, big, { t, dur: 2, freq: 50, glideTo: 30, gain: 0.25 * g, release: 1.8 }); click(ctx, sfx, t, 0.3 * g); };
  const rain = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, type: "highpass", freq: 3500, attack: 0.15, release: 0.15 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04 * g, type: "lowpass", freq: 500, attack: 0.2, release: 0.2 }); };
  const crackle = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.02 * g, type: "lowpass", freq: 700, attack: 0.2, release: 0.2 }); for (let t = t0; t < t0 + d; t += 0.05 + rnd() * 0.15) click(ctx, sfx, t, 0.04 * g * (0.4 + rnd())); };
  const jingle = (t, g = 1) => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.5, freq: f, type: "triangle", gain: 0.05 * g, attack: 0.003, release: 0.35 }));
  const laughS = (t0, d) => { for (let k = 0; k < 3; k++) for (let t = t0 + k * 0.08; t < t0 + d; t += 0.16 + rnd() * 0.05) { const f = [300, 420, 520][k] * (0.9 + rnd() * 0.2); tone(ctx, sfx, { t, dur: 0.1, freq: f, glideTo: f * 0.8, type: "sawtooth", gain: 0.012, cutoff: 1600, q: 3, release: 0.06, pan: k - 1 }); } };

  // ===== cold open: the storm on the trench; thunder; down into the deep, a low drone; the eye opens on a braam
  { const s = S("hook"), bt = wordT("h1", /^bottom/i) - 0.05, sl = wordT("h1", /^sleeps/i); rain(s.t0, bt - s.t0, 1.2); hiss(ctx, sfx, { t: s.t0, dur: bt - s.t0, gain: 0.04, freq: 400, freqTo: 900, q: 0.8, attack: 0.1 });
    thunder(s.t0 + (bt - s.t0) * 0.45, 1); pad(ctx, music, s.t0, s.dur, [38, 45, 50, 53], { gain: 0.03, cutoff: 700, attack: 0.3, release: 0.6 });
    whoosh(ctx, sfx, bt - 0.2, 0.5, 0.18); tone(ctx, music, { t: bt, dur: s.t1 - bt, freq: mtof(26), type: "sawtooth", gain: 0.05, cutoff: 200, attack: 0.1, release: 0.4 });
    for (let t = bt; t < s.t1; t += 0.3) tone(ctx, sfx, { t: t + rnd() * 0.2, dur: 0.08, freq: 300 + rnd() * 300, glideTo: 700, type: "sine", gain: 0.015, release: 0.05 });
    braam(ctx, big, sl + 0.1, 38, 0.16); }
  // ===== the campfire: a crackle; the band kicks in on her brag; the laugh
  { const t0 = S("brag").t0, t1 = S("title").t0; crackle(t0, t1 - t0 + 0.3, 1.2); }
  { const s = S("brag"), sw = wordT("h2", /^swears/i); stab(s.t0 + 0.02, 1); strum(MAJ, s.t0, s.t1, 0.8); bass(MAJ, s.t0, s.t1, 0.7); tone(ctx, sfx, { t: sw + 0.1, dur: 0.3, freq: 600, glideTo: 1200, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const s = S("laugh"); laughS(s.t0 + 0.05, s.dur - 0.1); tone(ctx, music, { t: s.t0, dur: 0.6, freq: mtof(62), glideTo: mtof(50), type: "triangle", gain: 0.04, release: 0.3 }); }
  // ===== the game: the theme, a stab on each spot
  { const s = S("title"), e8 = wordT("s1", /^eight/i); band(MAJ, s.t0, s.t1, 0.9); chime(ctx, sfx, s.t0 + 0.1, 0.04); const wS = wordT("s1", /^sunny/i), wA = wordT("s1", /^abyss/i);
    plip(e8 - 0.08); plip(wS - 0.08); for (let i = 1; i < 7; i++) plip(wS - 0.08 + i * (wA - wS) / 6, 0.8); stab(wA - 0.05, 0.9, true); }
  { const t0 = S("pond").t0, t1 = S("gear").t0; band(MAJ, t0, t1, 0.85); }
  { const s = S("pond"); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.3 + i * 0.5 + rnd() * 0.2, dur: 0.12, freq: 2600 + rnd() * 800, glideTo: 3200, type: "sine", gain: 0.012, release: 0.06 }); tone(ctx, sfx, { t: s.t0 + 0.8, dur: 0.2, freq: 140, glideTo: 110, type: "square", gain: 0.02, cutoff: 600, release: 0.1 }); }
  { const s = S("cast"), lg = wordT("s3", /^let/i) - 0.05; riser(ctx, sfx, s.t0, lg - s.t0, 0.04); castW(lg); splash(lg + 0.75, 0.7); }
  { const s = S("nib"); for (let t = s.t0 + 0.2; t < s.t1; t += 0.9) plip(t, 0.7); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400 }); }
  { const s = S("bite"), pf = wordT("s5", /^perfect/i) - 0.12; biteB(s.t0 + 0.02); splash(s.t0 + 0.02, 0.6); perfect(pf); stab(pf, 1); }
  { const s = S("reel"); reelTicks(s.t0 + 0.1, s.t1); }
  { const s = S("moves"); [/^run/i, /^jump/i, /^dive/i].forEach((re, i) => { const t = wordT("s7", re) - 0.22; whoosh(ctx, sfx, t - 0.05, 0.3, 0.2, i - 1); tone(ctx, sfx, { t, dur: 0.18, freq: [500, 700, 400][i], glideTo: [800, 1100, 200][i], type: "square", gain: 0.03, release: 0.1 }); if (i === 1) { splash(t, 1); splash(t + 0.9, 0.8); } }); }
  { const s = S("letgo"), lg = wordT("s8", /^let/i), sn = wordT("s8", /^snaps/i); splash(s.t0 + 0.2, 0.9); creak(s.t0 + 0.2, lg - s.t0 - 0.2, 1.2); splash(s.t0 + 1.3, 0.7); tone(ctx, sfx, { t: lg, dur: 0.3, freq: 900, glideTo: 500, type: "triangle", gain: 0.03, release: 0.2 }); tone(ctx, sfx, { t: sn, dur: 0.2, freq: 1500, glideTo: 400, type: "sawtooth", gain: 0.015, cutoff: 3000, release: 0.1 }); }
  // ===== the gear: a sparkle on each rod and line, the lure a big chime
  { const s = S("gear"), tl_ = wordT("s9", /^tougher/i) - 0.1, an = wordT("s9", /^and/i) - 0.1; band(MAJ, s.t0, an, 0.85);
    for (let i = 0; i < 5; i++) { tone(ctx, sfx, { t: s.t0 + i * (tl_ - s.t0) / 5, dur: 0.18, freq: mtof(74 + [0, 2, 4, 7, 12][i]), type: "triangle", gain: 0.035, release: 0.12 }); tone(ctx, sfx, { t: tl_ + i * (an - tl_) / 5, dur: 0.15, freq: mtof(81 + [0, 2, 4, 7, 12][i]), type: "square", gain: 0.02, release: 0.1 }); }
    chime(ctx, sfx, an, 0.08); pad(ctx, music, an, s.t1 - an + 0.2, [50, 57, 62, 66, 69], { gain: 0.03, cutoff: 1800, attack: 0.1, release: 0.4 }); }
  // ===== the trench: minor key; the bite; the dart; SNAP
  { const s = S("first"), hg = wordT("s10", /^huge/i); band(MIN, s.t0, hg, 0.7, true); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, freq: 500, q: 0.7, attack: 0.3 }); biteB(hg - 0.2); splash(hg - 0.1, 1.1); braam(ctx, big, hg, 38, 0.14); }
  { const s = S("snap"), dt = wordT("s11", /^darted/i) - 0.1, sp = wordT("s11", /^snap/i) - 0.05; tone(ctx, music, { t: s.t0, dur: sp - s.t0, freq: mtof(38), type: "sawtooth", gain: 0.04, cutoff: 500, release: 0.2 }); whoosh(ctx, sfx, dt, 0.3, 0.2); reelTicks(s.t0, sp, 1.2, 0.04); creak(dt, sp - dt, 1.6); riser(ctx, music, dt, sp - dt, 0.05); snapS(sp); impact(ctx, big, sp, 0.3); tone(ctx, music, { t: sp + 0.2, dur: 0.9, freq: mtof(50), glideTo: mtof(38), type: "triangle", gain: 0.05, release: 0.5 }); }
  // ===== the storm: rain, thunder, the minor theme underneath growing
  { const s = S("storm"); rain(s.t0, s.dur + 0.2, 0.7); thunder(s.t0 + s.dur * 0.42, 0.8); pad(ctx, music, s.t0, s.dur, [38, 45, 50, 53], { gain: 0.035, cutoff: 900, attack: 0.3, release: 0.3 }); }
  { const t0 = S("far").t0, t1 = S("slowmo").t0; rain(t0, t1 - t0, 1); band(MIN, t0, t1, 0.95); }
  { const s = S("far"), rl = s.t0 + Math.min(s.dur * 0.35, 0.6); riser(ctx, sfx, s.t0, rl - s.t0, 0.05); castW(rl, 1.4); thunder(s.t0 + s.dur * 0.75, 0.8); }
  { const s = S("bite2"), nw = wordT("s14", /^now/i) - 0.05, pf = wordT("s14", /^perfect/i) - 0.1; line("s14").words.filter((w) => /^nibble/i.test(w.w)).forEach((w) => plip(w.t, 1)); biteB(nw); splash(nw, 1); perfect(pf); stab(pf, 1.2, true); thunder(s.t0 + 0.3, 0.7); }
  { const s = S("fight"), dt = wordT("s15", /^darted/i) - 0.1, tn = wordT("s15", /^tension/i) - 0.1; reelTicks(s.t0, s.t1, 1.3, 0.04); creak(s.t0, s.dur, 1.4); for (let t = s.t0; t < dt; t += 0.12) splash(t, 0.3); whoosh(ctx, sfx, dt - 0.05, 0.35, 0.25); riser(ctx, music, s.t0, s.dur, 0.06);
    for (let t = tn; t < s.t1; t += 0.12) tone(ctx, sfx, { t, dur: 0.06, freq: 1400, type: "square", gain: 0.02, release: 0.03 }); thunder(s.t0 + s.dur * 0.85, 0.9); }
  // ===== slow motion: the band falls away; a drone, a heartbeat, the rain slowed to a low wash; ticks on "reeled"
  { const s = S("slowmo"), w2 = wordT("s16", /^reeled/i); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.05, type: "lowpass", freq: 400, attack: 0.1, release: 0.2 }); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(26), type: "sawtooth", gain: 0.06, cutoff: 220, attack: 0.1, release: 0.3 });
    pad(ctx, music, s.t0, s.dur + 0.2, [50, 57, 62, 65], { gain: 0.03, cutoff: 600, attack: 0.5, release: 0.3 }); for (let t = s.t0 + 0.15; t < s.t1 - 0.2; t += 0.62) heartbeat(ctx, sfx, t, 0.4); reelTicks(w2, w2 + 0.6, 0.8, 0.12); riser(ctx, music, s.t1 - 1.2, 1.2, 0.07); }
  // ===== UP: everything at once, a huge splash, thunder; the reveal in the major key with the catch jingle
  { const s = S("up"); impact(ctx, big, s.t0 + 0.05, 0.55); thunder(s.t0 + 0.3, 1.1); splash(s.t0 + 0.02, 2.2); whoosh(ctx, sfx, s.t0, 1.2, 0.25); stab(s.t0 + 0.05, 1.4, true); band(MIN, s.t0 + 0.05, s.t1, 1.1); rain(s.t0, s.dur, 0.6); }
  { const s = S("reveal"), tw = wordT("s18", /^twelve/i); jingle(s.t0 + 0.05, 1.1); stab(s.t0 + 0.05, 1.4); band(MAJ, s.t0, s.t1 + 0.1, 1.15); chime(ctx, sfx, tw, 0.08); rain(s.t0, s.dur, 0.4); }
  // ===== the twist: the campfire again; the bubbling tank; a jaw-drop "boing"; the marshmallow whoomph
  { const s = S("twist"), fb = wordT("s19", /^fish/i); crackle(s.t0, s.dur + 0.3, 1); strum(MAJ, s.t0, s.t1, 0.7); bass(MAJ, s.t0, s.t1, 0.6); for (let t = s.t0; t < s.t1; t += 0.18) tone(ctx, sfx, { t: t + rnd() * 0.1, dur: 0.05, freq: 500 + rnd() * 400, glideTo: 1100, type: "sine", gain: 0.01, release: 0.03 });
    tone(ctx, sfx, { t: fb + 0.35, dur: 0.45, freq: 220, glideTo: 90, type: "triangle", gain: 0.06, release: 0.3, vibrato: 18, vibratoDepth: 30 }); hiss(ctx, sfx, { t: fb + 0.4, dur: 0.6, gain: 0.06, type: "lowpass", freq: 900, freqTo: 300, attack: 0.02, release: 0.4 }); }
  // ===== end card
  { const s = S("cta"); band(MAJ, s.t0, dur - 0.4, 0.95); stab(s.t0 + 0.05, 1.1); perfect(s.t0 + 0.1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
