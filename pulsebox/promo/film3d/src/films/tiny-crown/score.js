// TINY CROWN: a bouncy village-fair cue in D major (in the spirit of Tiny Kingdom's own cozy loop, tiny-kingdom.html line
// 1627-1662: plucked guitar chords, a soft flute, a brush), but our own tune, at 112 bpm with a skipping bass and a
// glockenspiel. On top, the game's own sounds (sfx, line 1597-1625): plant, harvest, the deliver arpeggio, coins, the
// level-up fanfare, the place thump, the cluck, the "nope", the unlock sweep. The rain shot drops to a minor, hushed
// version under real rain hiss, then "Nope!" kicks the band back in. The party doubles the drums; the hen gets a cluck.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const b = 60 / 112;
  // D  G  A  D  Bm  G  Em  A
  const ROOT = [50, 55, 57, 50, 47, 55, 52, 57], QUAL = [[0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 8;
  const pluck = (t, m, g = 1, d = 0.22, type = "triangle") => tone(ctx, music, { t, dur: d, freq: mtof(m), type, gain: 0.1 * g, attack: 0.003, release: 0.15, cutoff: 1400 });
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.04; t += b, i++) { const c = chordAt(t), q = QUAL[c]; pluck(t, ROOT[c] - 12 + (i % 2 ? q[2] : 0), g * 1.1, 0.2); if (i % 2) pluck(t + b / 2, ROOT[c] - 12 + q[1], g * 0.6, 0.12); } };
  const strum = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { if (i % 4 === 0 || i % 4 === 3) continue; const c = chordAt(t), q = QUAL[c]; q.forEach((d, j) => tone(ctx, music, { t: t + j * 0.012, dur: 0.18, freq: mtof(ROOT[c] + 12 + d), type: "triangle", gain: 0.03 * g, attack: 0.002, release: 0.12, cutoff: 2600 })); } };
  const brush = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.03; t += b / 2, i++) { hat(ctx, music, t, (i % 2 ? 0.018 : 0.03) * g); if (i % 4 === 2) clap(ctx, music, t, 0.05 * g); } };
  const MEL = [[74, 1], [78, 0.5], [81, 0.5], [83, 1], [81, 1], [78, 0.5], [76, 0.5], [74, 1], [-1, 1], [76, 0.5], [78, 0.5], [79, 1], [78, 0.5], [76, 0.5], [74, 1.5], [-1, 0.5]];
  const glock = (t0, t1, g = 1) => { let t = Math.ceil(t0 / b) * b, i = 0; while (t < t1 - 0.1) { const [m, d] = MEL[i % MEL.length]; if (m > 0) { tone(ctx, music, { t, dur: 0.5, freq: mtof(m), type: "sine", gain: 0.035 * g, attack: 0.002, release: 0.45 }); tone(ctx, music, { t, dur: 0.25, freq: mtof(m + 12), type: "sine", gain: 0.01 * g, attack: 0.002, release: 0.2 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { if (t1 <= t0) return; bass(t0, t1, g); strum(t0, t1, g); brush(t0, t1, g); if (tune) glock(t0, t1, g); };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 4; if (k === 0) kick(ctx, music, t, 0.3 * g); if (k === 2) snare(ctx, music, t, 0.1 * g); hat(ctx, music, t, 0.022 * g); } };
  const stab = (t, g = 1) => [62, 66, 69, 74].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.4, freq: mtof(m), type: "square", gain: 0.014 * g, cutoff: 3000, attack: 0.004, release: 0.3 }));
  const fanfare = (t) => [[0, 0.14], [4, 0.14], [7, 0.14], [12, 0.6]].forEach(([d, l], i) => { const tt = t + i * 0.12; tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(74 + d), type: "square", gain: 0.022, cutoff: 3200, release: 0.2 }); tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(62 + d), type: "triangle", gain: 0.04, release: 0.2 }); });

  // ---- the game's sounds (tiny-kingdom.html sfx, line 1597-1625)
  const arp = (t, fs, step, type, g, d) => fs.forEach((f, i) => tone(ctx, sfx, { t: t + i * step, dur: d, freq: f, type, gain: g, release: d * 0.8 }));
  const plantS = (t, p = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: 300 * p, glideTo: 180 * p, type: "sine", gain: 0.09 }); hiss(ctx, sfx, { t, dur: 0.05, gain: 0.04, type: "lowpass", freq: 900 }); };
  const harvestS = (t, p = 1) => { tone(ctx, sfx, { t, dur: 0.09, freq: 520 * p, glideTo: 820 * p, type: "triangle", gain: 0.08 }); hiss(ctx, sfx, { t, dur: 0.07, gain: 0.05, freq: 3000, q: 3 }); };
  const coinS = (t) => { tone(ctx, sfx, { t, dur: 0.05, freq: 1976, type: "square", gain: 0.02 }); tone(ctx, sfx, { t: t + 0.05, dur: 0.14, freq: 2637, type: "square", gain: 0.02 }); };
  const deliverS = (t) => { arp(t, [523, 659, 784, 1047], 0.07, "triangle", 0.06, 0.25); hiss(ctx, sfx, { t: t + 0.1, dur: 0.3, gain: 0.03, type: "highpass", freq: 6000 }); };
  const levelS = (t) => { arp(t, [392, 523, 659, 784, 1047, 1319], 0.09, "square", 0.035, 0.35); tone(ctx, sfx, { t: t + 0.1, dur: 0.8, freq: 131, type: "triangle", gain: 0.1 }); hiss(ctx, sfx, { t: t + 0.3, dur: 1.2, gain: 0.04, type: "highpass", freq: 7000 }); arp(t + 0.5, [1047, 1319, 1568, 2093], 0.12, "triangle", 0.04, 0.5); };
  const placeS = (t) => { hiss(ctx, sfx, { t, dur: 0.15, gain: 0.12, type: "lowpass", freq: 400 }); tone(ctx, sfx, { t, dur: 0.15, freq: 220, glideTo: 140, type: "triangle", gain: 0.08 }); arp(t + 0.02, [784, 1047], 0.06, "triangle", 0.04, 0.2); };
  const cluck = (t, p = 1) => { tone(ctx, sfx, { t, dur: 0.05, freq: 900 * p, glideTo: 1300 * p, type: "square", gain: 0.03 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.06, freq: 1100 * p, glideTo: 1400 * p, type: "square", gain: 0.025 }); };
  const nope = (t) => tone(ctx, sfx, { t, dur: 0.18, freq: 180, glideTo: 120, type: "square", gain: 0.04 });
  const talk = (t, n = 4) => { for (let i = 0; i < n; i++) tone(ctx, sfx, { t: t + i * 0.06, dur: 0.05, freq: 400 + rnd() * 300, type: "square", gain: 0.02 }); };
  const unlockS = (t) => { hiss(ctx, sfx, { t, dur: 1.2, gain: 0.08, freq: 900, q: 1 }); arp(t, [262, 330, 392, 523, 659, 784, 1047], 0.1, "triangle", 0.05, 0.5); };
  const gemS = (t) => arp(t, [1568, 2093, 2637], 0.05, "sine", 0.05, 0.3);
  const yum = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 700 + rnd() * 200, glideTo: 1000, type: "sine", gain: 0.07 }); };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.25, freq: 300, glideTo: 800, type: "sine", gain: 0.07 });
  const steps = (t0, t1, dt, g = 0.05) => { for (let t = t0; t < t1; t += dt) hiss(ctx, sfx, { t, dur: 0.05, gain: g, type: "lowpass", freq: 700 }); };
  const grind = (t0, t1) => { for (let t = t0; t < t1; t += 0.09) hiss(ctx, sfx, { t, dur: 0.08, gain: 0.04, type: "bandpass", freq: 300 + rnd() * 200, q: 2 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 70, type: "sawtooth", gain: 0.03, cutoff: 300 }); };

  // ===== hook: a sparkly fanfare on the crown, the band starts on the pull-back, a tick per counted thing
  { const s = S("hook"), wt = wordT("h1", /^tiniest/i) - 0.25; chime(ctx, sfx, s.t0 + 0.05, 0.08); stab(s.t0 + 0.05, 1.2); pad(ctx, music, s.t0, wt - s.t0, [62, 66, 69], { gain: 0.02, cutoff: 1600, attack: 0.2, release: 0.4 });
    whoosh(ctx, sfx, wt - 0.1, 0.9, 0.12); band(wt, s.t1, 0.85); boing(wt + 0.1);
    [/^hut/i, /^fields/i, /^villagers/i].forEach((re, i) => { const t = wordT("h2", re); click(ctx, sfx, t, 0.2); tone(ctx, sfx, { t, dur: 0.2, freq: mtof(74 + [0, 4, 7][i]), type: "triangle", gain: 0.06, release: 0.18 }); }); }
  // ===== intro: the title thump, the band in full
  { const s = S("intro"); band(s.t0, s.t1, 1); impact(ctx, big, s.t0 + 0.05, 0.2); fanfare(s.t0 + 0.05); }
  // ===== plant: steps, a plant pop per field (rising like the game's pop pitch), a tick-tock time-lapse, the harvest sparkle
  { const s = S("plant"), wp = wordT("s2", /^plant/i), w20 = wordT("s2", /^twenty/i) - 0.05; band(s.t0, s.t1, 0.9); steps(wp - 0.2, wp + 1.0, 0.16);
    for (let j = 0; j < 6; j++) plantS(wp + 0.05 + j * 0.16, Math.pow(2, j / 12)); for (let t = w20 + 0.1; t < s.t1 - 0.55; t += 0.12) click(ctx, sfx, t, 0.05); chime(ctx, sfx, s.t1 - 0.5, 0.07); for (let j = 0; j < 3; j++) harvestS(s.t1 - 0.45 + j * 0.08, Math.pow(2, j / 12)); }
  // ===== board: running steps, deliver arps and coins
  { const s = S("board"), wf = wordT("s3", /^fill/i), wc = wordT("s3", /^coins/i) - 0.1; band(s.t0, s.t1, 0.9); steps(s.t0 + 0.2, wf, 0.13, 0.06);
    deliverS(wf + 0.35); for (let i = 0; i < 6; i++) coinS(wf + 0.85 + i * 0.07); deliverS(wc + 0.25); for (let i = 0; i < 6; i++) coinS(wc + 0.75 + i * 0.07); }
  // ===== level: the level-up fanfare; a place thump + unlock per building
  { const s = S("level"), wm = wordT("s4", /^feed/i) - 0.1, wcp = wordT("s4", /^chicken/i) - 0.1; band(s.t0, s.t1, 0.85); levelS(s.t0 + 0.05); gemS(s.t0 + 0.6); placeS(wm); placeS(wcp); unlockS(wm); for (let i = 0; i < 3; i++) cluck(wcp + 0.25 + i * 0.13, 1 + i * 0.08); }
  // ===== fern: lighter; the game's talk blips while her words type out
  { const s = S("fern"); bass(s.t0, s.t1, 0.8); strum(s.t0, s.t1, 0.7); brush(s.t0, s.t1, 0.6); talk(s.t0 + 0.3, 6); talk(s.t0 + 1.0, 5); cluck(s.t0 + 1.4, 0.95); }
  // ===== hungry: the band drops to a sad minor pad; nope; sad clucks; the empty-sack shake
  { const s = S("hungry"), wg = wordT("s6", /^gone/i) - 0.35; pad(ctx, music, s.t0, s.dur, [59, 62, 66], { gain: 0.025, cutoff: 900, attack: 0.15, release: 0.4 }); bass(s.t0, s.t1, 0.5);
    nope(s.t0 + 0.08); for (let i = 0; i < 3; i++) cluck(s.t0 + 0.6 + i * 0.5, 0.8); for (let t = wg; t < wg + 0.5; t += 0.07) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.04, type: "bandpass", freq: 1200 }); tone(ctx, music, { t: wg + 0.1, dur: 0.7, freq: mtof(62), glideTo: mtof(57), type: "triangle", gain: 0.05 }); }
  // ===== rain: thunder-ish rumble, rain hiss, minor pad; "Nope!" brings the band back with a stab; a growth riser
  { const s = S("rain"), wn = wordT("s7", /^nope/i) - 0.1, wm = wordT("s7", /^makes/i) - 0.15; impact(ctx, big, s.t0 + 0.1, 0.18); hiss(ctx, sfx, { t: s.t0, dur: s.dur + 0.2, gain: 0.07, type: "bandpass", freq: 4500, q: 0.5, attack: 0.5, release: 0.3 });
    pad(ctx, music, s.t0, wn - s.t0, [59, 62, 66], { gain: 0.025, cutoff: 900, attack: 0.3, release: 0.2 }); stab(wn, 1.4); boing(wn); band(wn, s.t1, 0.95); riser(ctx, music, wm, s.t1 - wm, 0.04); for (let j = 0; j < 6; j++) plantS(wm + 0.1 + j * 0.12, Math.pow(2, j / 12)); }
  // ===== mill: toss whoosh, the grinding, three sacks pop, happy clucks + yums, egg pops
  { const s = S("mill"), wcf = wordT("s8", /^chicken/i) - 0.1, wh = wordT("s8", /^happy/i) - 0.1, we = wordT("s8", /^eggs/i) - 0.1; band(s.t0, s.t1, 0.95);
    whoosh(ctx, sfx, s.t0 + 0.35, 0.5, 0.1); grind(s.t0 + 0.9, wcf + 0.2); for (let i = 0; i < 3; i++) { placeS(wcf + i * 0.12); } tone(ctx, sfx, { t: wcf, dur: 0.1, freq: 440, type: "triangle", gain: 0.06 });
    for (let i = 0; i < 4; i++) { cluck(wh + i * 0.22, 1.1); yum(wh + 0.1 + i * 0.25); } for (let i = 0; i < 3; i++) { tone(ctx, sfx, { t: we + i * 0.1, dur: 0.12, freq: mtof(79 + i * 4), type: "triangle", gain: 0.07 }); } chime(ctx, sfx, we + 0.05, 0.06); }
  // ===== treat: the deliver arp, coins, gems, a cheer (claps) and the band bigger
  { const s = S("treat"), wc = wordT("s9", /^cheered/i) - 0.15; band(s.t0, s.t1, 1); talk(s.t0 + 0.15, 5); deliverS(s.t0 + 0.45); for (let i = 0; i < 6; i++) coinS(s.t0 + 0.95 + i * 0.07); gemS(s.t0 + 1.2);
    for (let i = 0; i < 10; i++) clap(ctx, sfx, wc + i * 0.08 + rnd() * 0.03, 0.08); fanfare(wc); }
  // ===== grow: drums join; a level fanfare per level, the unlock sweep for the land, a place thump for the bakery, a whoosh for the clouds
  { const s = S("grow"), wl = wordT("s10", /^land/i) - 0.25, wb = wordT("s10", /^bakery/i) - 0.15, wf = wordT("s10", /^forest/i) - 0.3; band(s.t0, s.t1, 1); drums(s.t0, s.t1, 0.8);
    arp(s.t0 + 0.2, [523, 659, 784], 0.07, "triangle", 0.05, 0.25); unlockS(wl); arp(wl - 0.3, [587, 740, 880], 0.07, "triangle", 0.05, 0.25); placeS(wb); arp(wb - 0.1, [659, 831, 988], 0.07, "triangle", 0.05, 0.25); whoosh(ctx, sfx, wf - 0.1, 0.9, 0.12); chime(ctx, sfx, wf + 0.3, 0.07); }
  // ===== party: double drums, the full band, cheers, a fanfare on "just for her"
  { const s = S("party"), wj = wordT("s11", /^just/i) - 0.1; band(s.t0, s.t1, 1.05); drums(s.t0, s.t1, 1); fanfare(s.t0 + 0.05); for (let i = 0; i < 8; i++) clap(ctx, sfx, s.t0 + 0.5 + i * 0.25, 0.05); stab(wj, 1.3); chime(ctx, sfx, wj + 0.1, 0.07); for (let i = 0; i < 3; i++) cluck(s.t0 + 1.0 + i * 0.7, 1.1); }
  // ===== hen: cheering, then the band stops dead ("?!"), a big cluck, a cheeky glock riff
  { const s = S("hen"), wa = wordT("s12", /^and/i) - 0.1, wh = wordT("s12", /^hen/i) - 0.15; band(s.t0, wa, 1); drums(s.t0, wa, 0.9); for (let i = 0; i < 6; i++) clap(ctx, sfx, s.t0 + 0.1 + i * 0.12, 0.06);
    tone(ctx, sfx, { t: wa, dur: 0.35, freq: 700, glideTo: 300, type: "sine", gain: 0.06 }); cluck(wh, 1); cluck(wh + 0.2, 1.15); cluck(wh + 0.45, 0.95);
    [81, 78, 74, 78, 81, 86].forEach((m, i) => tone(ctx, music, { t: wh + 0.3 + i * 0.13, dur: 0.3, freq: mtof(m), type: "sine", gain: 0.04, release: 0.25 })); bass(wh + 0.3, s.t1 + 0.85, 0.8); strum(wh + 0.3, s.t1 + 0.85, 0.8); }
  // ===== end card
  { const s = S("cta"); band(s.t0 + 0.85, dur - 0.4, 0.85); stab(s.t0 + 0.85, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
