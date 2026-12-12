// LAST SWIPE: the game's own dojo tune (fruit-frenzy.js song(): the pentatonic MEL over the BASS line, Frenzy mode at 120
// bpm, kick / snare / hats), dressed up for the film with a bright synth pad and claps, plus the game's sounds on top:
// a slice (a noise swish, a triangle blip that rises with each fruit in the swipe, a low thud), the golden fruit's chime
// (880), the bananas' chimes (freeze 1046 [0 7 12 19], frenzy 392 [0 5 7 12], double 660 [0 4 7 12 16]), the combo chime
// (523 + 40 per fruit), the bomb (sBoom: a long low rumble and a crack), the clock's tick under ten seconds (880 square) and
// the Time's up! chime (392 [12 7 4 0]). The cold open stops dead on the freeze; a tape rewind; the freeze and the slow
// motion drop the band under a drone and a heartbeat; the combo is the big hit; a sad trombone for Hugo in Zen mode.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, braam, chime, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const BPM = 120, st = 60 / BPM / 4;   // one step of song() (a sixteenth)
  const MEL = [74, 0, 77, 79, 81, 0, 79, 0, 77, 0, 74, 0, 72, 74, 0, 0, 74, 0, 77, 79, 81, 0, 84, 0, 86, 0, 84, 81, 79, 0, 0, 0], BASS = [50, 46, 48, 45];

  // ---------------------------------------------------------------- the band: song() step by step, at film time
  const song = (t0, t1, g = 1, o = {}) => { if (t1 <= t0) return; const s0 = Math.ceil(t0 / st); for (let s = s0; s * st < t1 - 0.02; s++) { const t = s * st, k = s & 15, bar = (s >> 4) % 4, zen = o.zen;
      if (!zen && o.drums !== false) { if (k === 0 || k === 6 || k === 8 || (o.hot && k === 14)) kick(ctx, music, t, (k === 0 ? 0.42 : 0.3) * g); if (k === 4 || k === 12) { snare(ctx, music, t, 0.09 * g); clap(ctx, music, t, 0.07 * g); } if (k % 2 === 0) hat(ctx, music, t, (k % 4 ? 0.02 : 0.012) * g); }
      if (k % 4 === 0) tone(ctx, music, { t, dur: zen ? 0.9 : 0.4, freq: mtof(BASS[bar] - 12), type: "sine", gain: 0.12 * g, attack: 0.005, release: 0.2 });
      if (k % 4 === 0 && o.bass !== false) tone(ctx, music, { t, dur: 0.22, freq: mtof(BASS[bar]), type: "triangle", gain: 0.05 * g, attack: 0.004, release: 0.1 });
      const m = MEL[s % 32]; if (o.mel !== false && m && ((s >> 5) % 2 === 0 || k % 2 === 0)) { tone(ctx, music, { t, dur: zen ? 0.9 : 0.35, freq: mtof(m), type: "triangle", gain: 0.05 * g, cutoff: 3000, attack: 0.004, release: 0.25 }); tone(ctx, music, { t, dur: 0.12, freq: mtof(m + 12), type: "sine", gain: 0.015 * g, release: 0.1 }); }
      if (k % 8 === 4) tone(ctx, music, { t, dur: 0.5, freq: mtof(BASS[bar] + 24), type: "triangle", gain: 0.02 * g, cutoff: 1800, release: 0.3 });
      if (k === 0 && o.pad !== false) pad(ctx, music, t, st * 16, [BASS[bar] + 12, BASS[bar] + 19, BASS[bar] + 24].map((x) => x), { gain: 0.009 * g, cutoff: 1600, attack: 0.08, release: 0.3 }); } };
  const stab = (t, g = 1) => [62, 69, 74, 77].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 2800, attack: 0.005, release: 0.35 }));
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(74), glideTo: mtof(50), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const drone = (t, d, g = 1) => { tone(ctx, music, { t, dur: d, freq: mtof(38), type: "sawtooth", gain: 0.05 * g, cutoff: 280, attack: 0.25, release: 0.3 }); pad(ctx, music, t, d, [62, 69, 74], { gain: 0.016 * g, cutoff: 1200, attack: 0.4, release: 0.4 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const gchime = (t, base, iv = [0, 4, 7, 12], g = 1) => iv.forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.35, freq: base * Math.pow(2, d / 12), type: "triangle", gain: 0.045 * g, attack: 0.003, release: 0.3 }));

  // ---------------------------------------------------------------- the game's sounds (slow = how fast game time runs here)
  const sSlice = (t, n = 1, sl = 1) => { const s = Math.max(0.4, Math.min(1, sl)); hiss(ctx, sfx, { t, dur: 0.16 / s, gain: 0.18, type: "lowpass", freq: 1400 }); hiss(ctx, sfx, { t, dur: 0.06 / s, gain: 0.09, type: "highpass", freq: 5200 });
    tone(ctx, sfx, { t, dur: 0.07 / s, freq: (760 + n * 70) * s, glideTo: (380 + n * 70) * s, type: "triangle", gain: 0.06, release: 0.05 }); tone(ctx, sfx, { t, dur: 0.1 / s, freq: 160, glideTo: 90, type: "sine", gain: 0.12, release: 0.08 }); };
  const sBoom = (t) => { hiss(ctx, sfx, { t, dur: 1.4, gain: 0.4, type: "lowpass", freq: 300 }); hiss(ctx, sfx, { t, dur: 0.6, gain: 0.18, freq: 2000 }); tone(ctx, sfx, { t, dur: 1, freq: 110, glideTo: 30, type: "sine", gain: 0.25, release: 0.9 }); tone(ctx, sfx, { t, dur: 1.2, freq: 60, glideTo: 40, type: "sawtooth", gain: 0.06, cutoff: 400, release: 1 }); impact(ctx, big, t, 0.35); };
  const sSwish = (t, sl = 1) => whoosh(ctx, sfx, t - 0.02, 0.16 / Math.max(0.4, Math.min(1, sl)), 0.06, rnd() - 0.5);
  const BANCH = { freeze: [1046, [0, 7, 12, 19]], frenzy: [392, [0, 5, 7, 12]], double: [660, [0, 4, 7, 12, 16]] };
  for (const e of tl.swipeEvents || []) {
    if (e.k === "swish") sSwish(e.t, e.slow);
    if (e.k === "slice" || e.k === "ban") sSlice(e.t, e.hits || 1, e.slow);
    if (e.k === "slice" && e.gold) gchime(e.t + 0.01, 880, [0, 4, 7, 12], 1.1);
    if (e.k === "ban") gchime(e.t + 0.01, ...BANCH[e.n], 1.1);
    if (e.k === "combo") gchime(e.t, 523 + e.n * 40, [0, 4, 7, 12, 16].slice(0, Math.min(5, e.n)), 1.2);
    if (e.k === "bomb") sBoom(e.t);
    if (e.k === "tick") tone(ctx, sfx, { t: e.t, dur: 0.06, freq: 880, type: "square", gain: 0.04, release: 0.04 });
    if (e.k === "timeup") gchime(e.t, 392, [12, 7, 4, 0], 1.2);
  }

  // ===== cold open: the tune, then the freeze: a hit, silence but a low hum and a heartbeat
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.08; song(s.t0, fz, 0.9, { hot: true }); riser(ctx, music, s.t0, fz - s.t0, 0.05); heartbeat(ctx, sfx, s.t0 + 0.4, 0.3); heartbeat(ctx, sfx, s.t0 + 1.3, 0.3);
    impact(ctx, big, fz, 0.5); tapeStop(fz, 0.25); drone(fz, s.t1 - fz); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 }); heartbeat(ctx, sfx, fz + 0.5, 0.4); heartbeat(ctx, sfx, fz + 1.4, 0.4); }
  { const s = S("rewind"); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the cove: the tune kicks in
  { const s = S("intro"); song(s.t0, s.t1, 1); stab(wordT("s1", /^fruit/i), 1.2); cheer(s.t0 + 0.4, 2, 0.5); }
  { const s = S("hugo"); song(s.t0, s.t1, 0.8); chime(ctx, sfx, wordT("s2", /^frenzy/i), 0.05); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const s = S("zara"); song(s.t0, s.t1, 0.7, { drums: false }); whoosh(ctx, sfx, wordT("s3", /^free/i) - 0.05, 0.3, 0.12, 0.4); }
  { const s = S("mode"); song(s.t0, s.t1, 0.9); [/^frenzy/i, /^sixty/i, /^most/i].forEach((re) => tone(ctx, sfx, { t: wordT("s4", re), dur: 0.08, freq: 680, type: "triangle", gain: 0.06, release: 0.06 })); }
  { const s = S("combo"), s2 = S("gold"); song(s.t0, s2.t1, 1, { hot: true }); }
  { const s = S("board1"), fi = wordT("s7", /^(216|two)/i); song(s.t0, s.t1, 1); cheer(fi - 0.2, s.t1 - fi + 0.6, 1); stab(fi, 1.1); }
  // ===== Zara's turn; the bomb stops the band; Hugo laughs
  { const s = S("bomb"), b = (tl.swipeEvents || []).find((e) => e.k === "bomb"); const tb = b ? b.t : s.t1 - 0.3; song(s.t0, tb, 1); tapeStop(tb, 0.4); }
  { const s = S("minus"), hl = wordT("s9", /^hugo/i); song(hl - 0.1, s.t1, 0.7, { mel: false }); [0, 0.22, 0.44].forEach((d) => tone(ctx, sfx, { t: hl + 0.35 + d, dur: 0.16, freq: mtof(67 - d * 4), type: "square", gain: 0.02, cutoff: 1800, release: 0.1 })); }
  // ===== the bananas: back up, frenzy runs hot
  { const s = S("bananas"); song(s.t0, s.t1, 1.05, { hot: true }); }
  // ===== the last three seconds: low and tense; then the freeze and the slow motion under a drone and a heartbeat
  { const s = S("need"); impact(ctx, big, s.t0 + 0.02, 0.3); drone(s.t0, s.dur + S("blue").dur, 1); for (let t = s.t0 + 0.3; t < S("blue").t1 - 0.2; t += 0.8) heartbeat(ctx, sfx, t, 0.35); song(s.t0, S("blue").t1, 0.45, { mel: false, pad: false }); }
  { const s = S("freeze"), wf = wordT("s13", /^freeze/i); hiss(ctx, sfx, { t: wf, dur: 1.2, gain: 0.08, freq: 6000, freqTo: 2500, q: 0.5 }); drone(s.t0, s.dur, 1.1); for (let t = s.t0 + 0.4; t < s.t1; t += 0.8) heartbeat(ctx, sfx, t, 0.35);
    for (let t = s.t0 + 0.3; t < s.t1; t += 1) tone(ctx, sfx, { t, dur: 0.05, freq: 1760, type: "square", gain: 0.015, release: 0.04 }); }
  { const s = S("slowmo"); drone(s.t0, s.dur, 1.2); for (let t = s.t0 + 0.3; t < s.t1 - 0.2; t += 0.75) heartbeat(ctx, sfx, t, 0.4); riser(ctx, music, s.t0, s.dur, 0.07); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.025, type: "lowpass", freq: 400, attack: 0.4 }); }
  // ===== the combo: everything back at once
  { const s = S("combo4"), c = (tl.swipeEvents || []).find((e) => e.k === "combo" && e.shot === "combo4"), tc = c ? c.t : wordT("s16", /^combo/i); impact(ctx, big, tc, 0.6); stab(tc, 1.4); braam(ctx, big, tc, 38, 0.08); song(tc, s.t1, 1.2, { hot: true }); cheer(tc + 0.05, s.t1 - tc + 1.2, 1.2); }
  { const s = S("tally"); song(s.t0, s.t1, 1.1, { hot: true }); stab(wordT("s17", /^twelve/i), 1.3); }
  { const s = S("win"), wi = wordT("s18", /^wins/i); song(s.t0, s.t1, 1.2, { hot: true }); stab(wi, 1.4); cheer(s.t0, s.dur + 0.5, 1.3); [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: wi + i * 0.07, dur: 0.5, freq: mtof(74 + d), type: "square", gain: 0.03, attack: 0.003, release: 0.3 })); }
  // ===== Zen mode: a slow, sparse take of the tune (no drums, long notes); a sad trombone for Hugo
  { const s = S("fume"), nz = wordT("s19", /^zara/i); song(s.t0, s.t1, 0.7, { zen: true, pad: false });
    [[62, 0], [61, 0.3], [60, 0.6], [59, 0.9]].forEach(([m, d], i) => tone(ctx, sfx, { t: nz + 0.25 + d, dur: i === 3 ? 0.9 : 0.3, freq: mtof(m - 12), glideTo: i === 3 ? mtof(m - 13) : 0, type: "sawtooth", gain: 0.035, cutoff: 900, attack: 0.03, release: 0.15 })); }
  // ===== end card
  { const s = S("cta"); song(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
