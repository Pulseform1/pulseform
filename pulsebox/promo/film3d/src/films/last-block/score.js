// LAST BLOCK: the score is Sky Stack's own music loop (sky-stack.js OT.setup song: 112 bpm, C - G - Am - F, a square-wave
// arpeggio over a triangle pad, the bass and hats from level 1, kick and snare from level 2, a sine top line from level 3),
// built up as the towers climb, with the game's sounds on top: the drop thud and noise, the rising triangle note of each
// perfect in a streak (C major scale up from C5), the chop crunch, the power-block whoop, the zone chime, the miss
// (a falling sawtooth and a rumble), coins. The cold open slams to a hum on the freeze; a tape rewind; the slow motion is
// the music through a low-pass (as the game does during SLOW-MO) with a heartbeat; OUTER SPACE is the big chord.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const wordsT = (id, re) => line(id).words.filter((x) => re.test(x.w)).map((x) => x.t);
  const S = (id) => shot(id);
  const BPM = 112, spb = 60 / BPM / 4, KEY = 48, PROG = [[0, "M"], [7, "M"], [9, "m"], [5, "M"]];
  const ARP = "0.2.1.4.2.1.3.2.0.2.1.4.5.4.2.1.", BASS = "x.....x.x...o...", HAT = "..x...x...x...x.", KICK = "x.......x.......", SNARE = "....x.......x...", TOP = "4...3...2.....1.";

  // ---------------------------------------------------------------- the game's song, step by step (lv 0..3), g = gain
  const band = (t0, t1, lv = 3, g = 1, cut = 0) => { const st = Math.ceil(t0 / spb); for (let i = st; i * spb < t1 - 0.02; i++) { const t = i * spb, j = i % 16, bar = Math.floor(i / 16), ch = PROG[bar % 4], r = KEY + ch[0];
      const tn = ch[1] === "m" ? [0, 3, 7, 10, 12, 15, 19] : [0, 4, 7, 11, 12, 16, 19];
      if (j === 0) [0, 1, 2].forEach((k) => tone(ctx, music, { t, dur: Math.min(spb * 16, t1 - t), freq: mtof(r + 12 + tn[k]), type: "triangle", gain: 0.03 * g, attack: 0.25, release: 0.3, cutoff: cut }));
      const a = ARP[i % ARP.length]; if (a !== ".") tone(ctx, music, { t, dur: spb * 1.8, freq: mtof(r + 24 + tn[+a]), type: "square", gain: 0.022 * g, attack: 0.006, release: 0.1, cutoff: cut || 3800 });
      if (lv >= 1) { const b = BASS[j]; if (b !== ".") tone(ctx, music, { t, dur: spb * 2.2, freq: mtof(r + (b === "o" ? 12 : 0)), type: "triangle", gain: 0.12 * g, release: 0.1, cutoff: cut }); if (HAT[j] === "x") hat(ctx, music, t, 0.03 * g); }
      if (lv >= 2) { if (KICK[j] === "x") kick(ctx, music, t, 0.32 * g); if (SNARE[j] === "x") snare(ctx, music, t, 0.12 * g); if (j % 2 === 0) hat(ctx, music, t, 0.012 * g); }
      if (lv >= 3) { const c = TOP[i % TOP.length]; if (c !== ".") tone(ctx, music, { t, dur: spb * 3, freq: mtof(r + 36 + tn[+c]), type: "sine", gain: 0.03 * g, release: 0.2, cutoff: cut }); } } };
  // ---------------------------------------------------------------- the game's sounds (K.sfx / K.noise / K.chime)
  const ksfx = (t, f, d, type = "square", v = 0.12, slide = 0) => tone(ctx, sfx, { t, dur: d, freq: f, glideTo: slide ? Math.max(30, f + slide) : 0, type, gain: v * 0.7, attack: 0.003, release: d * 0.8 });
  const knoise = (t, d, v, hp) => hiss(ctx, sfx, { t, dur: d, gain: v * 0.8, type: "highpass", freq: hp, release: d * 0.8 });
  const kchime = (t, base = 523, steps = [0, 4, 7, 12]) => steps.forEach((s, i) => ksfx(t + i * 0.07, base * Math.pow(2, s / 12), 0.16, "triangle", 0.1));
  const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
  const land = (t, g = 1) => { knoise(t, 0.07, 0.1 * g, 900); tone(ctx, sfx, { t, dur: 0.18, freq: 120, glideTo: 60, type: "sine", gain: 0.18 * g, release: 0.15 }); };
  const perfect = (t, c) => { const f = 523.25 * Math.pow(2, SCALE[Math.min(c - 1, 14)] / 12); land(t); ksfx(t, f, 0.32, "triangle", 0.13); ksfx(t + 0.02, f * 2, 0.26, "sine", 0.06); ksfx(t + 0.06, f * 1.5, 0.22, "sine", 0.04); };
  const wider = (t, c) => { const f = 523.25 * Math.pow(2, SCALE[Math.min(c - 1, 14)] / 12); ksfx(t + 0.1, f * 1.5, 0.18, "square", 0.04, 300); };
  const chop = (t, g = 1) => { land(t, g); knoise(t, 0.1, 0.13 * g, 2800); ksfx(t, 150, 0.14, "square", 0.07 * g, -60); whoosh(ctx, sfx, t + 0.05, 0.5, 0.06 * g); };
  const power = (t) => { ksfx(t, 330, 0.35, "sine", 0.1, 990); ksfx(t + 0.08, 660, 0.3, "triangle", 0.06, 660); };
  const miss = (t) => { ksfx(t, 240, 0.7, "sawtooth", 0.1, -190); knoise(t, 0.6, 0.22, 140); tone(ctx, sfx, { t, dur: 1.0, freq: 70, glideTo: 35, type: "sine", gain: 0.25, release: 0.8 }); };
  const zone = (t) => kchime(t, 392, [0, 4, 7, 12, 16, 19]);
  const coin = (t) => { ksfx(t, 988, 0.08, "square", 0.05); ksfx(t + 0.06, 1319, 0.14, "square", 0.05); };
  const slideHum = (t0, t1, f = 180, g = 1, pan = 0) => { if (t1 - t0 < 0.05) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f, type: "triangle", gain: 0.012 * g, attack: 0.15, release: 0.15, pan }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.012 * g, freq: 900, q: 0.8, attack: 0.2, release: 0.2, pan }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(64), glideTo: mtof(40), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const wind = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.07 * g, freq: 500, freqTo: 1400, q: 0.6, attack: 0.3, release: 0.5 }); hiss(ctx, sfx, { t: t0 + d * 0.3, dur: d * 0.7, gain: 0.05 * g, freq: 1600, freqTo: 700, q: 0.8, attack: 0.2, release: 0.4, pan: 0.4 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 18; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.007 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.025, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.045, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };

  // ===== cold open: the music up high (level 3), the slow block humming over the sliver; the freeze: a hit, then a hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.12; band(s.t0, fz, 3, 0.9, 1400); slideHum(s.t0, fz, 160, 1.2); riser(ctx, music, s.t0, fz - s.t0, 0.05); heartbeat(ctx, sfx, s.t0 + 0.4, 0.25); heartbeat(ctx, sfx, s.t0 + 1.4, 0.28);
    impact(ctx, big, fz, 0.45); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.09, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [48, 55, 64, 71], { gain: 0.022, cutoff: 1600, attack: 0.3, release: 0.4 }); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(36), type: "sawtooth", gain: 0.03, cutoff: 380, attack: 0.05, release: 0.4 });
    chime(ctx, sfx, s.t0 + s.L("h2") + 1.2, 0.05); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.04); for (let t = s.t0 + 0.1; t < s.t1 - 0.1; t += 0.09) click(ctx, sfx, t, 0.05); }
  // ===== the plaza: the loop from the start (level 0 -> 1), birds
  { const t0 = S("intro").t0, t1 = S("drop").t0; band(t0, t1, 1, 0.9); kchime(wordT("s1", /^sky/i)); ksfx(wordT("s1", /^tap/i), 660, 0.08, "triangle"); kchime(wordT("s1", /^space/i), 659, [0, 4, 7, 12]);
    for (let t = t0 + 0.4; t < t1; t += 1.7 + rnd()) tone(ctx, sfx, { t, dur: 0.08, freq: 2800 + rnd() * 900, glideTo: 3600, gain: 0.012, release: 0.05, pan: 0.5 }); }
  { const s = S("lance"); chime(ctx, sfx, wordT("s2", /^gold/i), 0.05); coin(wordT("s2", /^coins/i)); coin(wordT("s2", /^coins/i) + 0.12); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); slideHum(s.t0, s.t1, 150, 0.8, -0.3); }
  { const s = S("juno"); ksfx(wordT("s3", /^candy/i), 520, 0.25, "triangle", 0.05, -140); slideHum(s.t0, s.t1, 150, 0.8, 0.3); }
  // ===== the mechanics: the loop at level 1-2, every drop with the game's own sounds
  { const t0 = S("drop").t0, t1 = S("streak").t0; band(t0, t1, 2, 0.85); }
  { const s = S("drop"), tD = wordT("s4", /^drops/i, 0.75) + 0.05; slideHum(s.t0, tD, 170, 1); click(ctx, sfx, tD - 0.02, 0.15); perfect(tD, 1); }
  { const s = S("chop"), tD = wordT("s5", /^chopped/i, 0.65) - 0.08; slideHum(s.t0, tD, 170, 1); click(ctx, sfx, tD - 0.02, 0.15); chop(tD, 1.2); }
  { const s = S("perfect"), wr = wordT("s6", /^row/i) - s.t0, ts = [0.55, Math.max(1.15, wr - 0.45), Math.max(1.75, wr + 0.2)]; ts.forEach((t, i) => { perfect(s.t0 + t, i + 1); if (i === 2) wider(s.t0 + t, 3); }); }
  // ===== Lance's streak: the full loop, the perfect notes running up the scale, the zone chime at the clouds
  { const s = S("streak"), ws = wordsT("s7", /^perfect/i), wi = wordT("s7", /^into/i) - s.t0, p0 = (ws[2] ?? s.t0 + 1.4) - s.t0;
    const ts = [ws[0] ?? s.t0 + 0.4, ws[1] ?? s.t0 + 0.9, ws[2] ?? s.t0 + 1.4, ...[0, 1, 2, 3, 4, 5, 6].map((i) => s.t0 + p0 + 0.3 + i * Math.max(0.12, (wi - p0 - 0.2) / 7))];
    band(s.t0, s.t1, 3, 1); ts.forEach((t, i) => perfect(t, 5 + i)); zone(s.t0 + wi - 0.05); whoosh(ctx, sfx, s.t0 + wi - 0.4, 0.9, 0.12); }
  // ===== faster: the loop pushes on, the slide hum rising, whooshes
  { const s = S("faster"), wf = wordT("s8", /^faster/i, 0.7); band(s.t0, s.t1, 3, 1); slideHum(s.t0, s.t1, 220, 1.4); [s.t0 + 0.75, wf - 0.1].forEach((t) => perfect(t, 1)); whoosh(ctx, sfx, wf - 0.5, 0.6, 0.12); riser(ctx, music, s.t0, s.dur, 0.04); }
  // ===== the wind: gusts, three chops
  { const s = S("wind"); band(s.t0, s.t1, 2, 0.8); wind(s.t0, s.dur + 0.4, 1.2); const cw = wordsT("s9", /^chop/i); cw.forEach((t) => chop(t - 0.06, 1.3)); }
  // ===== the sliver: the band thins to a pad, a worried two-note figure
  { const s = S("sliver"); band(s.t0, s.t1, 0, 0.7, 1600); [[64, 0.2], [63, 0.8]].forEach(([m, d]) => tone(ctx, sfx, { t: s.t0 + d, dur: 0.5, freq: mtof(m), type: "triangle", gain: 0.04, release: 0.3 })); }
  // ===== SLOW-MO: the power block's whoop; then the loop under the game's low-pass (900 Hz while SLOW-MO runs)
  { const s = S("power"), tD = wordT("s11", /^slow/i, 0.75) - 0.12; band(s.t0, tD, 2, 0.85); slideHum(s.t0, tD, 200, 1.2); hiss(ctx, sfx, { t: s.t0, dur: tD - s.t0, gain: 0.02, freq: 4000, q: 3 }); chop(tD, 0.7); power(tD); band(tD, s.t1, 2, 0.9, 900); }
  { const s = S("six"); band(s.t0, s.t1, 2, 0.9, 900); [0.35, 0.8, 1.25, 1.7, Math.min(s.dur - 0.45, 2.2)].forEach((t, i) => { const n = 45 + i; ([45, 46, 48].includes(n) ? perfect(s.t0 + t, [1, 2, 0, 1][n - 45] || 1) : chop(s.t0 + t, 0.9)); }); }
  // ===== forty-nine each: a held chord, the riser
  { const s = S("tie"); band(s.t0, s.t1, 1, 0.7, 1200); riser(ctx, music, s.t0, s.dur + S("lmiss").dur, 0.06); slideHum(s.t0 + 0.6, s.t1, 260, 1.2, -0.3); heartbeat(ctx, sfx, s.t0 + 0.3, 0.3); }
  // ===== Lance's miss: the fast hum, the tap, the game's miss sound
  { const s = S("lmiss"), tM = wordT("s14", /^missed/i, 0.7) - 0.12; slideHum(s.t0, tM, 300, 1.6, -0.3); click(ctx, sfx, tM - 0.02, 0.2); miss(tM); impact(ctx, big, tM, 0.25); }
  // ===== slow motion: everything drops away; a deep drone, a heartbeat; "now": the tap
  { const s = S("slowmo"), tN = wordT("s15", /^now/i, 0.85); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(24), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.025, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < tN - 0.2; t += 0.62) heartbeat(ctx, sfx, t, 0.38); slideHum(s.t0, tN, 110, 1.3); click(ctx, sfx, tN, 0.3); }
  // ===== OUTER SPACE: perfect, the zone chime, the big chord, coins, the full loop at level 3
  { const s = S("space"), wo = wordT("s16", /^outer/i, 0.55); perfect(s.t0, 1); impact(ctx, big, s.t0, 0.3); zone(wo - 0.05); braam(ctx, big, wo - 0.05, 36, 0.08);
    pad(ctx, music, wo - 0.05, s.t1 - wo + 0.6, [48, 55, 60, 64, 67, 72], { gain: 0.03, cutoff: 3000, attack: 0.05, release: 0.6 }); band(wo - 0.05, s.t1, 3, 1.1); coin(wo + 0.6); coin(wo + 0.75); cheer(wo, s.t1 - wo + 1, 1); }
  { const s = S("results"); band(s.t0, s.t1, 3, 1); kchime(wordT("s17", /^fifty/i), 784, [0, 4, 7, 12, 16]); ksfx(wordT("s17", /^forty/i, 0.75), 392, 0.3, "triangle", 0.06, -120); cheer(s.t0, s.dur, 0.8); }
  // ===== the second chance: the game's two prompt notes, the coins, the steel beam clank, the miss again; a kettle
  { const s = S("fume"), wc = wordT("s18", /^second/i), tM = wordT("s18", /^missed/i, 0.7) - 0.1; band(s.t0, s.t1, 1, 0.7);
    ksfx(s.t0 + 0.05, 392, 0.18, "triangle", 0.1); ksfx(s.t0 + 0.21, 294, 0.3, "triangle", 0.1); kchime(wc + 0.2, 523, [0, 7, 12, 19]); for (let i = 0; i < 4; i++) coin(wc + 0.25 + i * 0.07);
    tone(ctx, sfx, { t: wc + 0.75, dur: 0.4, freq: 220, type: "square", gain: 0.05, cutoff: 1800, release: 0.3 }); click(ctx, sfx, wc + 0.75, 0.3); slideHum(wc + 0.9, tM, 280, 1.2); miss(tM); kettle(tM + 0.3, s.t1 - tM + 0.4); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 3, 0.85); kchime(s.t0 + 0.05, 523, [0, 4, 7, 12]); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
