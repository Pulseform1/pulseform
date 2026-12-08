// PAINT WAR: a fast, brassy march-gone-mad at 150 bpm (stabs on every beat, a pumping bass, a snare that never stops),
// a dense mix over it: rollers rumbling on stone, paint flecks, a whoosh on every cut, wet splats and huge booms on
// every bomb (a low drop, a crack, a splatter tail), the crowd roaring, gasping and laughing, the clock tower bell.
// Pip's corner gets a sad little trombone; ten seconds left is a heartbeat under the band; the win is a fanfare.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, n = 0) => { const l = line(id), ws = l.words.filter((w) => re.test(w.w)); return (ws[n] || ws[0] || l.words[l.words.length - 1]).t; };
  const S = (id) => shot(id);
  const BPM = 150, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (C major romp: C F G C / Am F G G)
  const PROG = [[48, [0, 4, 7]], [53, [0, 4, 7]], [55, [0, 4, 7]], [48, [0, 4, 7]], [45, [0, 3, 7]], [53, [0, 4, 7]], [55, [0, 4, 7]], [55, [0, 4, 10]]];
  const chordAt = (i) => PROG[Math.floor(i / 4) % 8];
  const stab = (t, i, g = 1) => { const [r, q] = chordAt(i); for (const iv of q) for (const dt of [-6, 6]) tone(ctx, music, { t, dur: 0.16, freq: mtof(r + 12 + iv), detune: dt, type: "sawtooth", gain: 0.016 * g, cutoff: 2600, cutoffTo: 900, attack: 0.004, release: 0.1 }); };
  const bass = (t, i, g = 1) => { const [r] = chordAt(i); tone(ctx, music, { t, dur: b * 0.45, freq: mtof(r - 12 + (i % 2 ? 7 : 0)), type: "square", gain: 0.05 * g, cutoff: 700, attack: 0.004, release: 0.06 }); };
  const TUNE = [[72, 1], [76, 0.5], [79, 0.5], [84, 1], [79, 1], [81, 0.5], [79, 0.5], [77, 0.5], [76, 0.5], [74, 2], [71, 1], [74, 0.5], [77, 0.5], [79, 1], [76, 1], [72, 1.5], [74, 0.5], [72, 2]];
  const horn = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.08) { const [m, d] = TUNE[i % TUNE.length], len = Math.min(d * b, t1 - t);
      for (const dt of [-8, 0, 8]) tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.011 * g, cutoff: 2800, attack: 0.02, release: 0.06 }); t += d * b; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { let i = Math.round(t0 / b); for (let t = i * b; t < t1 - 0.02; t += b, i++) { if (t < t0 - 0.01) continue;
      kick(ctx, music, t, (o.half && i % 2 ? 0 : 0.34) * g); if (i % 2) snare(ctx, music, t, 0.09 * g); hat(ctx, music, t + b / 2, 0.014 * g); hat(ctx, music, t, 0.008 * g);
      if (!o.noStab) stab(t, i, g); bass(t, i, g); bass(t + b / 2, i, 0.6 * g); } if (o.tune !== false) horn(t0, t1, g); };
  const sting = (t, notes = [72, 76, 79, 84], g = 1) => notes.forEach((m, i) => { for (const dt of [-7, 7]) tone(ctx, music, { t: t + i * 0.025, dur: 0.6, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.02 * g, cutoff: 3000, attack: 0.01, release: 0.5 }); });
  const hitB = (t, g = 1) => { kick(ctx, music, t, 0.5 * g); stab(t, 0, 1.3 * g); };   // a band hit

  // ---------------------------------------------------------------- the square
  const roll = (t0, t1, g = 1) => { if (t1 - t0 < 0.05) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.05 * g, type: "lowpass", freq: 260, attack: 0.08, release: 0.15 });
    tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 46, type: "sawtooth", gain: 0.02 * g, cutoff: 180, attack: 0.08, release: 0.15 });
    for (let t = t0 + 0.03; t < t1 - 0.03; t += 0.07 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.02 * g, freq: 1800 + rnd() * 1800, q: 2, pan: rnd() - 0.5 }); };   // paint flecks
  const splat = (t, g = 1, pan = 0) => { hiss(ctx, sfx, { t, dur: 0.22, gain: 0.16 * g, type: "lowpass", freq: 1400, freqTo: 300, attack: 0.003, release: 0.18, pan });
    tone(ctx, sfx, { t, dur: 0.14, freq: 180, glideTo: 70, type: "sine", gain: 0.2 * g, release: 0.12 });
    for (let k = 0; k < 6; k++) hiss(ctx, sfx, { t: t + 0.06 + rnd() * 0.35, dur: 0.05, gain: 0.05 * g, freq: 900 + rnd() * 900, q: 3, pan: rnd() * 1.4 - 0.7 }); };
  const boom = (t, g = 1) => { impact(ctx, big, t, 0.3 * g); tone(ctx, big, { t, dur: 1.2, freq: 70, glideTo: 28, type: "sine", gain: 0.5 * g, attack: 0.002, release: 1.0 });
    hiss(ctx, big, { t, dur: 0.5, gain: 0.25 * g, type: "lowpass", freq: 3000, freqTo: 200, attack: 0.002, release: 0.45 }); splat(t + 0.05, 1.2 * g);
    for (let k = 0; k < 12; k++) splat(t + 0.35 + rnd() * 0.9, 0.25 * g, rnd() * 1.6 - 0.8); };   // the blobs landing
  const swish = (t, g = 1) => whoosh(ctx, sfx, t - 0.12, 0.22, 0.09 * g);
  const crash = (t, g = 1) => { impact(ctx, big, t, 0.22 * g); for (let k = 0; k < 14; k++) { const tt = t + rnd() * 0.5; tone(ctx, sfx, { t: tt, dur: 0.08, freq: 220 + rnd() * 380, glideTo: 120, type: "triangle", gain: 0.08 * g, release: 0.07, pan: rnd() - 0.5 });
      hiss(ctx, sfx, { t: tt, dur: 0.05, gain: 0.05 * g, freq: 2400, q: 1.5 }); } for (let k = 0; k < 10; k++) tone(ctx, sfx, { t: t + 0.4 + rnd() * 1.2, dur: 0.1, freq: 160 + rnd() * 60, glideTo: 90, type: "sine", gain: 0.12 * g, release: 0.08, pan: rnd() - 0.5 }); };   // cabbages thudding down
  const bell = (t, g = 1) => { for (const [f, k] of [[523, 1], [785, 0.5], [1318, 0.25], [262, 0.5]]) tone(ctx, sfx, { t, dur: 2.6, freq: f, gain: 0.09 * g * k, attack: 0.002, release: 2.4 }); };
  const crowdBed = (t0, t1, g = 1) => { if (t1 - t0 > 0.1) hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.022 * g, freq: 1100, q: 0.5, attack: 0.3, release: 0.4 }); };
  const roar = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.07 * g, freq: 1300, q: 0.6, attack: 0.08, release: d * 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.7, f = 380 + rnd() * 520;
      tone(ctx, sfx, { t, dur: 0.3, freq: f, glideTo: f * 1.35, type: "sawtooth", gain: 0.009 * g, cutoff: 2300, attack: 0.02, release: 0.2, pan: rnd() * 1.4 - 0.7 }); }
    for (let t = t0 + 0.1; t < t0 + d * 0.85; t += 0.05 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03 * g, freq: 1500, q: 1.2, pan: rnd() - 0.5 }); };
  const gasp = (t, g = 1) => { for (let k = 0; k < 12; k++) { const f = 300 + rnd() * 250; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.45, freq: f, glideTo: f * 1.5, type: "sawtooth", gain: 0.009 * g, cutoff: 1500, q: 2, attack: 0.03, release: 0.3, pan: rnd() * 1.2 - 0.6 }); }
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.05 * g, freq: 1800, q: 0.7, attack: 0.03, release: 0.4 }); };
  const laughs = (t0, d, n = 18, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.012 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const zap = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.35, freq: 400, glideTo: 1800, type: "square", gain: 0.05 * g, cutoff: 3000, release: 0.2 }); chime(ctx, sfx, t + 0.05, 0.05 * g); };
  const trombone = (t, g = 1) => [[58, 0.35], [57, 0.35], [56, 0.35], [55, 0.9]].reduce((tt, [m, d]) => { tone(ctx, music, { t: tt, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.05 * g, cutoff: 900, attack: 0.04, release: 0.1, vibrato: d > 0.5 ? 6 : 0 }); return tt + d; }, t);
  const heart = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.62) { kick(ctx, music, t, 0.4 * g); kick(ctx, music, t + 0.16, 0.25 * g); } };
  const tick = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.5) tone(ctx, sfx, { t, dur: 0.03, freq: 2200, type: "square", gain: 0.03 * g, cutoff: 4000, release: 0.02 }); };

  // whoosh on every shot change (and the internal cuts are covered per shot below)
  tl.shots.forEach((s, i) => { if (i > 0 && s.id !== "cta") swish(s.t0, 0.9); });

  // ===== hook: slam in on the BOOM, then the band kicks in for the mayor; a hit on each glare
  { const s = S("hook"), said = wordT("h1", /^said/i), he = wordT("h1", /^he$/i), what = wordT("h1", /^what/i), col = wordT("h1", /^colou?r/i);
    boom(s.t0 + 0.16, 1.2); gasp(s.t0 + 0.3, 1.2); roll(s.t0, s.t0 + 1.1, 1);
    const c0 = Math.max(s.t0 + 1.15, said + 0.15); swish(c0); band(c0, s.t1, 0.9, { tune: true }); crowdBed(c0, s.t1, 1); swish(he); hitB(he, 0.8);
    const q = (s.t1 - (what - 0.05)) / 4; for (let k = 0; k < 4; k++) { hitB(what - 0.05 + k * q, 1); swish(what - 0.05 + k * q, 0.6); } }
  // ===== the families: a hit and a revving drum on each colour, a roar at "four families"
  { const s = S("families"); band(s.t0, s.t1, 1); crowdBed(s.t0, s.t1, 1.2);
    ["red", "blue", "yellow", "green"].forEach((c) => { const t = wordT("s1", new RegExp("^" + c, "i")); hitB(t, 1); roll(t, t + 0.5, 0.8); });
    roar(wordT("s1", /^four/i), 1.2, 0.9); const gi = wordT("s1", /^giant/i); roll(gi - 0.1, s.t1, 1.4); impact(ctx, big, gi, 0.12); }
  // ===== the clock: a swell of colour, then the tower; the bell on "wins"
  { const s = S("clock"), sv = wordT("s2", /^seventy/i), wn = wordT("s2", /^wins/i); band(s.t0, s.t1, 0.85, { half: true }); riser(ctx, sfx, s.t0, sv - s.t0, 0.06); swish(sv - 0.08, 1.2); impact(ctx, big, sv, 0.12); bell(wn, 1); crowdBed(s.t0, s.t1, 0.9); }
  // ===== the countdown: everything stops but a tick and a drum hit on each number; GO is a huge hit and the band at full tilt
  { const s = S("go"), go = wordT("s3", /^go/i); for (const re of [/^three/i, /^two/i, /^one/i]) { const t = wordT("s3", re); kick(ctx, music, t, 0.5); tone(ctx, music, { t, dur: 0.3, freq: mtof(60), type: "square", gain: 0.05, cutoff: 1500, release: 0.25 }); roll(t, t + 0.35, 0.6); }
    riser(ctx, sfx, s.t0, go - s.t0, 0.07); impact(ctx, big, go, 0.25); sting(go, [72, 76, 79, 84], 1.3); roar(go, 1.5, 1.2); roll(go, s.t1 + 0.3, 1.5); band(go, s.t1, 1.1); }
  // ===== the match: the band never stops from here to the buzzer; rollers rumble, flecks fly
  const m0 = S("split").t0, m1 = S("time").t0;
  { band(m0, S("pip").t0, 1); band(S("brush").t0, m1, 1.1); crowdBed(m0, m1, 1.3); }
  { const s = S("split"); roll(s.t0, s.t1, 1.2); for (const re of [/^blue/i, /^yellow/i]) { swish(wordT("s4", re) - 0.05, 1); hitB(wordT("s4", re) - 0.05, 0.7); } }
  // ===== Granny: the zoom zap, a whine as she speeds up, then the stall: crunch, cabbages, gasps
  { const s = S("granny"), bo = wordT("s5", /^boost/i), cab = wordT("s5", /^cabbage/i); roll(s.t0, s.t1, 1.3); zap(bo, 1.2);
    tone(ctx, sfx, { t: bo, dur: cab - bo, freq: 220, glideTo: 520, type: "sawtooth", gain: 0.02, cutoff: 1400, attack: 0.1, release: 0.1 }); swish(bo + 0.25, 1);
    const hit = Math.max(bo + 0.7, cab - 0.15); crash(hit, 1.3); gasp(hit + 0.05, 1.2); laughs(hit + 0.6, 1.0, 10, 0.8); }
  // ===== Bruno's bomb: a fizzing fuse, then BOOM, and the crowd goes up
  { const s = S("bomb"), bm = wordT("s6", /^boom/i), hf = wordT("s6", /^half/i); roll(s.t0, bm - 0.1, 1); hiss(ctx, sfx, { t: s.t0 + 0.4, dur: bm - s.t0 - 0.45, gain: 0.03, freq: 5000, q: 3 });
    riser(ctx, sfx, bm - 0.8, 0.8, 0.07); boom(bm, 1.5); roar(bm + 0.25, 1.6, 1.2); swish(hf - 0.06, 1); sting(hf, [69, 72, 76, 81], 1); }
  // ===== the dash: a rising engine whine, SPLAT, laughter
  { const s = S("dash"), sp = wordT("s7", /^splat/i), nw = wordT("s7", /^now/i); roll(s.t0, sp, 1.3); tone(ctx, sfx, { t: sp - 0.7, dur: 0.7, freq: 300, glideTo: 900, type: "sawtooth", gain: 0.03, cutoff: 1800, attack: 0.1, release: 0.05 });
    impact(ctx, big, sp, 0.3); splat(sp, 1.6); gasp(sp + 0.05, 1); swish(nw - 0.06, 0.8); laughs(nw, s.t1 - nw + 0.5, 26, 1.3); tone(ctx, sfx, { t: nw + 0.1, dur: 0.6, freq: 700, glideTo: 240, type: "triangle", gain: 0.04, release: 0.2, vibrato: 9 }); }
  // ===== the flips: a slam and a different crowd roar on each colour, then the time-lapse whirr
  { const s = S("flip"), L = line("s8"), ev = wordT("s8", /^every/i); L.words.slice(0, 4).forEach((w, k) => { impact(ctx, big, w.t, 0.14); splat(w.t, 0.7, k % 2 ? 0.4 : -0.4); roar(w.t, 0.5, 0.7); });
    roll(ev, s.t1, 1.6); for (let t = ev; t < s.t1; t += 0.18) splat(t, 0.25, rnd() - 0.5); riser(ctx, sfx, ev, s.t1 - ev, 0.05); }
  // ===== Pip's corner: the band drops out, a little toot of a theme, the sad trombone and the laugh
  { const s = S("pip"), co = wordT("s9", /^corner/i); pad(ctx, music, s.t0, s.dur, [60, 64, 67], { gain: 0.02, cutoff: 1000, attack: 0.1, release: 0.3 }); roll(s.t0, s.t1, 0.3);
    for (let k = 0; k < 6; k++) tone(ctx, music, { t: s.t0 + 0.1 + k * 0.22, dur: 0.18, freq: mtof([79, 81, 79, 76, 79, 84][k]), type: "triangle", gain: 0.04, release: 0.15 });
    trombone(co - 0.1, 1); laughs(co + 0.1, s.t1 - co + 0.6, 30, 1.4); }
  // ===== ten seconds: a heartbeat and a ticking clock under a held note
  { const s = S("ten"); impact(ctx, big, s.t0, 0.2); heart(s.t0, S("time").t0, 1); tick(s.t0, S("time").t0, 1); tone(ctx, music, { t: s.t0, dur: S("brush").t0 - s.t0 + 0.2, freq: mtof(43), type: "sawtooth", gain: 0.03, cutoff: 500, attack: 0.05, release: 0.2 }); gasp(s.t0 + 0.1, 0.7); }
  // ===== the brush: a shing and a power-up arpeggio
  { const s = S("brush"), gi = wordT("s11", /^giant/i); roll(s.t0, s.t1, 0.8); zap(gi, 1.3); for (let k = 0; k < 6; k++) tone(ctx, music, { t: gi + k * 0.06, dur: 0.2, freq: mtof(72 + [0, 4, 7, 12, 16, 19][k]), type: "square", gain: 0.03, cutoff: 3200, release: 0.15 }); gasp(gi + 0.15, 0.9); }
  // ===== the chain: three booms on the beat, each bigger, the crowd rising with every one
  { const s = S("chain"), hits = [wordT("s12", /^three/i), wordT("s12", /^bombs/i), wordT("s12", /^row/i)]; roll(s.t0, s.t1, 1.6);
    hits.forEach((t, k) => { boom(t, 1.1 + k * 0.25); roar(t + 0.15, 0.9, 0.8 + k * 0.3); }); riser(ctx, sfx, s.t0, s.t1 - s.t0, 0.06); }
  // ===== TIME: the buzzer is the bell, everything cuts out
  { const s = S("time"), tm = wordT("s13", /^time/i); bell(tm, 1.4); impact(ctx, big, tm, 0.3); tone(ctx, sfx, { t: tm, dur: 0.8, freq: 220, type: "square", gain: 0.05, cutoff: 1200, release: 0.3 }); gasp(tm + 0.15, 1.3); }
  // ===== green wins: a hush, then the fanfare and the roar
  { const s = S("win"), by = wordT("s14", /^by/i), one = wordT("s14", /^tile/i); sting(s.t0 + 0.05, [72, 76, 79, 84], 1.4); roar(s.t0 + 0.05, s.dur + 1.5, 1.5); band(s.t0, s.t1 + 0.4, 1.1); impact(ctx, big, by, 0.15); chime(ctx, sfx, one, 0.07); }
  // ===== the mayor: the band stops dead; a drip, a drip; one deadpan trombone note and a big laugh
  { const s = S("mayor"), hg = wordT("s15", /^he$/i), fr = wordT("s15", /^four/i); for (let t = s.t0 + 0.2; t < s.t1; t += 0.55) tone(ctx, sfx, { t, dur: 0.08, freq: 1400, glideTo: 600, type: "sine", gain: 0.05, release: 0.06 });
    swish(hg - 0.1, 0.7); tone(ctx, music, { t: hg, dur: 0.9, freq: mtof(43), type: "sawtooth", gain: 0.05, cutoff: 700, attack: 0.04, release: 0.2, vibrato: 5 }); laughs(fr + 0.3, s.t1 - fr + 1.0, 34, 1.5); hitB(fr + 0.3, 1); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.95); sting(dur - 1.2, [72, 76, 79, 84], 1.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
