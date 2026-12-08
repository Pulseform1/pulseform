// TO SPACE: a big, driving action cue in D minor that breaks into D major when she starts landing perfects (kick on
// every beat, a pumping octave bass, brass-ish stabs, a hit on every cut) with a dense cartoon-disaster mix on top:
// bomb-whistle falls, slams, crumbles, splintering wood, fruit splats, a wheel rolling off, chickens, a whole town
// laughing, gasping and roaring. The climb is wind and whoosh and a riser that never stops; space is a hush, then a
// huge chord.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime, click, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, n = 0, frac = 0.5) => { const l = line(id); if (!l) return 0; const ws = l.words.filter((w) => re.test(w.w)); return ws.length ? (ws[n] || ws[0]).t : l.t + (l.edur || 1) * frac; };
  const S = (id) => shot(id);
  const BPM = 132, b = 60 / BPM;

  // ---------------------------------------------------------------- the band
  const MIN = [50, 46, 48, 45], MAJ = [50, 55, 47, 57];   // Dm Bb C A  /  D G Bm A
  const bass = (t0, t1, roots, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.03; t += b / 2, i++) { const r = roots[Math.floor(i / 8) % 4] - 12, m = r + (i % 2 ? 12 : 0);
      tone(ctx, music, { t, dur: b * 0.45, freq: mtof(m), type: "sawtooth", gain: 0.05 * g, cutoff: 900, cutoffTo: 300, attack: 0.004, release: 0.08 }); } };
  const drums = (t0, t1, g = 1, fill = true) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k % 2 === 0) kick(ctx, music, t, 0.42 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.13 * g); hat(ctx, music, t, 0.018 * g, k === 7);
      if (fill && i % 32 >= 28) snare(ctx, music, t + b / 4, 0.07 * g); } };
  const stab = (t, notes, g = 1) => notes.forEach((m, i) => { for (const dt of [-9, 9]) tone(ctx, music, { t: t + i * 0.008, dur: 0.22, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.022 * g, cutoff: 2800, cutoffTo: 900, attack: 0.004, release: 0.18 }); });
  const stabs = (t0, t1, roots, g = 1, minor = true) => { let i = 0; for (let t = t0; t < t1 - 0.05; t += b, i++) { if (i % 4 === 1 || i % 4 === 3) continue; const r = roots[Math.floor(i / 4) % 4] + 12; stab(t, [r, r + (minor ? 3 : 4), r + 7], g); } };
  const chord = (t0, t1, notes, g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, notes, { gain: 0.03 * g, cutoff: 1600, attack: 0.15, release: 0.6 }); };
  const drive = (t0, t1, g = 1, minor = true) => { const R = minor ? MIN : MAJ; drums(t0, t1, g); bass(t0, t1, R, g); stabs(t0, t1, R, 0.8 * g, minor); };
  const sting = (t, notes, g = 1) => { notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.025, dur: 0.7, freq: mtof(m), type: "sawtooth", gain: 0.03 * g, cutoff: 3000, attack: 0.008, release: 0.6 })); kick(ctx, music, t, 0.5 * g); };

  // ---------------------------------------------------------------- the disaster kit
  const whistle = (t, d = 1.0, g = 1) => tone(ctx, sfx, { t, dur: d, freq: 2200, glideTo: 500, type: "sine", gain: 0.05 * g, attack: 0.05, release: 0.05 });
  const slam = (t, g = 1) => { impact(ctx, big, t, 0.5 * g); kick(ctx, sfx, t, 0.9 * g); hiss(ctx, sfx, { t, dur: 0.5, gain: 0.25 * g, type: "lowpass", freq: 1800, freqTo: 200 }); tone(ctx, sfx, { t, dur: 0.3, freq: 90, glideTo: 35, type: "square", gain: 0.08 * g, cutoff: 400, release: 0.25 }); };
  const crumble = (t, d = 1.0, g = 1) => { for (let x = t; x < t + d; x += 0.02 + rnd() * 0.05) { hiss(ctx, sfx, { t: x, dur: 0.06 + rnd() * 0.1, gain: (0.03 + rnd() * 0.05) * g * (1 - (x - t) / d), type: "lowpass", freq: 600 + rnd() * 1800, pan: rnd() * 1.2 - 0.6 });
      if (rnd() < 0.3) tone(ctx, sfx, { t: x, dur: 0.05, freq: 120 + rnd() * 200, glideTo: 60, gain: 0.04 * g, release: 0.04 }); } };
  const splinter = (t, g = 1) => { for (let k = 0; k < 14; k++) { const x = t + rnd() * 0.35; click(ctx, sfx, x, 0.12 * g); tone(ctx, sfx, { t: x, dur: 0.06, freq: 300 + rnd() * 500, glideTo: 180, type: "triangle", gain: 0.06 * g, release: 0.05, pan: rnd() - 0.5 }); } };
  const splats = (t, d = 0.9, g = 1) => { for (let k = 0; k < 16; k++) { const x = t + rnd() * d; tone(ctx, sfx, { t: x, dur: 0.09, freq: 420 + rnd() * 300, glideTo: 120, type: "sine", gain: 0.07 * g, release: 0.07, pan: rnd() * 1.4 - 0.7 }); hiss(ctx, sfx, { t: x, dur: 0.05, gain: 0.04 * g, freq: 1200, q: 2 }); } };
  const thud = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.22, freq: 110, glideTo: 50, gain: 0.3 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.1 * g, type: "lowpass", freq: 900 }); };
  const ding = (t, m = 84, g = 1) => { for (const [f, k] of [[mtof(m), 1], [mtof(m + 7), 0.5], [mtof(m + 12), 0.3]]) tone(ctx, sfx, { t, dur: 1.2, freq: f, gain: 0.08 * g * k, attack: 0.002, release: 1.1 }); };
  const slash = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.18, gain: 0.25 * g, freq: 6000, freqTo: 1500, q: 1.5 }); tone(ctx, sfx, { t, dur: 0.16, freq: 2400, glideTo: 600, type: "sawtooth", gain: 0.04 * g, cutoff: 5000, release: 0.1 }); };
  const swish = (t, g = 1) => whoosh(ctx, sfx, t, 0.25, 0.18 * g);
  const wind = (t0, t1, g = 1) => { if (t1 - t0 > 0.2) hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.07 * g, type: "lowpass", freq: 500, freqTo: 1400, attack: 0.3, release: 0.4 }); };
  const clucks = (t0, d, n = 8) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 700 + rnd() * 300; for (let j = 0; j < 2; j++) tone(ctx, sfx, { t: t + j * 0.09, dur: 0.07, freq: f, glideTo: f * 1.5, type: "square", gain: 0.02, cutoff: 2400, release: 0.04, pan: rnd() - 0.5 }); } };
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.012 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const gasp = (t, g = 1) => { for (let k = 0; k < 12; k++) { const f = 300 + rnd() * 250; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.35, freq: f, glideTo: f * 1.4, type: "sawtooth", gain: 0.009 * g, cutoff: 1400, q: 2, attack: 0.03, release: 0.25, pan: rnd() * 1.2 - 0.6 }); }
    hiss(ctx, sfx, { t, dur: 0.4, gain: 0.05 * g, freq: 1600, q: 0.8, attack: 0.03, release: 0.3 }); };
  const ooh = (t, d = 1.0, g = 1) => { for (let k = 0; k < 10; k++) { const f = 180 + rnd() * 160; tone(ctx, sfx, { t: t + rnd() * 0.1, dur: d, freq: f, glideTo: f * 1.12, type: "sawtooth", gain: 0.009 * g, cutoff: 900, q: 2, attack: 0.08, release: d * 0.5, pan: rnd() * 1.2 - 0.6 }); } };
  const roar = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.07 * g, freq: 1300, q: 0.6, attack: 0.1, release: d * 0.5 }); for (let k = 0; k < 22; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 520; tone(ctx, sfx, { t, dur: 0.3, freq: f, glideTo: f * 1.3, type: "sawtooth", gain: 0.009 * g, cutoff: 2200, attack: 0.02, release: 0.18, pan: rnd() * 1.4 - 0.7 }); } };
  const screams = (t0, d, n = 6, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 700 + rnd() * 500; tone(ctx, sfx, { t, dur: 0.5, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.012 * g, cutoff: 2600, q: 3, attack: 0.03, release: 0.3, pan: rnd() * 1.4 - 0.7 }); } };
  // one chunk coming down: the whistle, then BANG and everything that breaks
  const smashSnd = (ti, what, g = 1) => { whistle(ti - 0.95, 0.95, g); slam(ti, 1.1 * g); crumble(ti + 0.02, 1.1, g); if (what === "fruit") splats(ti + 0.05, 1.0, g); if (what === "cart") { splinter(ti, g); tone(ctx, sfx, { t: ti + 0.2, dur: 1.2, freq: 80, type: "triangle", gain: 0.04, release: 0.4 }); } gasp(ti + 0.05, 1.1 * g); clucks(ti, 1.2, 6); };

  // ===== hook: straight into it, mid-disaster
  { const s = S("hook"), c1 = s.t0 + 1.25, c2 = s.t0 + 2.35; drive(s.t0, s.t1, 1);
    smashSnd(s.t0 + 0.62, "cart", 1.2); screams(s.t0 + 0.5, 1.6, 8); swish(c1 - 0.1); whistle(c1, 1.3, 0.8); roar(c1, 1.2, 0.6); swish(c2 - 0.12); hat(ctx, sfx, c2, 0.05, true); wind(s.t0, s.t1, 0.3); }
  // ===== the vow and the laugh
  { const s = S("vow"), sp = wordT("s1", /^space/i), lg = wordT("s2", /^laughed/i), tw = wordT("s2", /^whole/i);
    drums(s.t0, sp - 0.35, 0.55, false); bass(s.t0, sp - 0.35, MIN, 0.7); riser(ctx, sfx, s.t0 + 0.4, sp - s.t0 - 0.6, 0.1); whoosh(ctx, sfx, sp - 0.45, 0.6, 0.3); sting(sp - 0.3, [62, 65, 69, 74], 1.1);
    chord(sp, tw - 0.15, [50, 57, 62, 65], 0.9); swish(tw - 0.2); laughs(tw - 0.1, s.t1 - tw + 0.6, 30, 1.4); stab(tw - 0.15, [62, 65, 69], 1.2); drums(tw - 0.15, s.t1, 0.7);
    tone(ctx, music, { t: lg + 0.25, dur: 0.6, freq: mtof(58), glideTo: mtof(52), type: "sawtooth", gain: 0.03, cutoff: 1400, release: 0.4 }); }
  // ===== the rule: the slab slides (a hum), tap, thud, the red line, SLICE
  { const s = S("rule"), an = wordT("s3", /^anything/i), ch = wordT("s3", /^chopped/i), ov = wordT("s3", /^over/i);
    drive(s.t0, s.t1, 0.75); tone(ctx, sfx, { t: s.t0, dur: an + 0.1 - s.t0, freq: 90, glideTo: 140, type: "sawtooth", gain: 0.03, cutoff: 500, attack: 0.1, release: 0.05 });
    click(ctx, sfx, an + 0.1, 0.4); thud(an + 0.28, 1.2); swish(an - 0.05); for (let k = 0; k < 3; k++) click(ctx, sfx, ov - 0.05 + k * 0.1, 0.12); slash(ch, 1.4); impact(ctx, big, ch, 0.2); ooh(ch + 0.1, 0.9, 0.8); }
  // ===== CHOP: the fruit stall
  { const s = S("fruit"), ti = wordT("s4", /^stall/i) - 0.1; drive(s.t0, s.t1, 1); smashSnd(ti, "fruit", 1.2); screams(ti - 0.4, 0.8, 4); stab(s.t0, [62, 65, 69], 1.4); }
  // ===== CHOP: the mayor's cart
  { const s = S("cart"), ti = wordT("s5", /^cart/i) - 0.05; drive(s.t0, s.t1, 1); thud(s.t0 + 0.2, 1); smashSnd(ti, "cart", 1.2); screams(ti - 0.5, 0.8, 3); stab(s.t0, [60, 63, 67], 1.4); }
  // ===== CHOP: nearly the kid. The vertigo shot gets a rising scream of strings; the slam; a tiny sob
  { const s = S("bully"), fl = wordT("s6", /^flattened/i) + 0.15; drive(s.t0, fl - 0.9, 1); thud(s.t0 + 0.2, 1); laughs(s.t0, 0.7, 6, 0.8);
    for (const m of [74, 75, 81, 82]) tone(ctx, music, { t: fl - 0.9, dur: 0.95, freq: mtof(m), glideTo: mtof(m + 5), type: "sawtooth", gain: 0.012, cutoff: 4000, attack: 0.05, release: 0.1 });
    whistle(fl - 0.95, 0.95, 1.2); slam(fl, 1.4); crumble(fl, 1.0, 1); gasp(fl + 0.05, 1.5); drums(fl + 0.5, s.t1, 0.6); chord(fl + 0.4, s.t1, [50, 53, 57, 62], 0.7);
    tone(ctx, sfx, { t: fl + 0.9, dur: 0.5, freq: 520, glideTo: 380, type: "sawtooth", gain: 0.012, cutoff: 1500, q: 3, attack: 0.05, release: 0.3 }); }
  // ===== focus: everything drops out; a heartbeat-slow pulse, the slide hum, TAP... THUD + a gold ding
  { const s = S("focus"), dd = wordT("s7", /^dead/i); chord(s.t0, dd, [50, 57, 62, 65, 69], 0.8); for (let t = s.t0 + 0.1; t < dd - 0.1; t += b * 2) kick(ctx, music, t, 0.2);
    hiss(ctx, sfx, { t: s.t0, dur: dd - s.t0, gain: 0.025, type: "lowpass", freq: 300, freqTo: 600, attack: 0.4 }); tone(ctx, sfx, { t: s.t0 + 0.3, dur: dd - s.t0 - 0.3, freq: 70, glideTo: 95, type: "sawtooth", gain: 0.02, cutoff: 400, attack: 0.3, release: 0.05 });
    riser(ctx, sfx, dd - 1.2, 1.2, 0.12); click(ctx, sfx, dd, 0.5); thud(dd + 0.2, 1.4); impact(ctx, big, dd + 0.2, 0.25); ding(dd + 0.2, 86, 1.3); sting(dd + 0.2, [62, 66, 69, 74], 1.1); }
  // ===== perfect x3 (each a higher ding and a crowd "OH!"), the block grows: the music breaks into major
  { const s = S("perfect"), L = line("s8"), ps = L.words.filter((w) => /^perfect/i.test(w.w)).map((w) => w.t), gr = wordT("s8", /^grew/i);
    const p = [ps[0] ?? s.t0 + 0.1, ps[1] ?? s.t0 + s.dur * 0.18, ps[2] ?? s.t0 + s.dur * 0.34];
    p.forEach((t, i) => { thud(t, 1.1); ding(t, [86, 89, 93][i], 1.2); stab(t, [[62, 66, 69], [64, 67, 71], [66, 69, 74]][i].map((m) => m + 12), 1.4); ooh(t + 0.05, 0.6, 0.8 + i * 0.3); kick(ctx, music, t, 0.6); swish(t - 0.25); });
    drive(p[2] + 0.1, s.t1, 1, false); thud(gr - 0.1, 1.3); chime(ctx, sfx, gr - 0.05, 0.12); tone(ctx, sfx, { t: gr - 0.1, dur: 0.5, freq: 300, glideTo: 900, type: "square", gain: 0.03, cutoff: 3000, release: 0.2 }); roar(gr, s.t1 - gr + 0.6, 1.1); }
  // ===== the climb: the major drive at full tilt, wind rising, swishes on every cut, birds, a balloon, cloud puff
  { const s = S("rocket"), s2 = S("strato"), sh1 = wordT("s9", /^shot/i), bd = wordT("s9", /^birds/i), th = wordT("s9", /^through/i);
    drive(s.t0, s2.t1, 1.1, false); riser(ctx, sfx, s.t0, s2.t1 - s.t0, 0.14); wind(s.t0, S("wobble").t0, 1.2); whoosh(ctx, big, sh1 - 0.2, 0.9, 0.4); impact(ctx, big, sh1, 0.3); roar(sh1, 1.4, 1.0);
    for (let t = sh1; t < s2.t1; t += b) tone(ctx, sfx, { t, dur: 0.06, freq: 150, glideTo: 70, gain: 0.08, release: 0.05 });
    swish(sh1 + 0.45); for (let k = 0; k < 6; k++) bird(ctx, sfx, sh1 + 0.6 + k * 0.12, 0.05); swish(bd + 0.2); screams(bd + 0.3, 0.6, 3, 0.8); whoosh(ctx, sfx, th - 0.2, 0.8, 0.35); hiss(ctx, sfx, { t: th, dur: 0.9, gain: 0.12, type: "lowpass", freq: 800, freqTo: 3000, release: 0.5 });
    swish(s2.t0 + s2.dur * 0.48); }
  // ===== the wobble: the music drops out, creaking, a held breath; then the drums tiptoe back in
  { const s = S("wobble"), wb = wordT("s11", /^wobbled/i), br = wordT("s11", /^breath/i);
    for (let k = 0; k < 5; k++) tone(ctx, sfx, { t: wb - 0.2 + k * 0.4, dur: 0.45, freq: 160 + rnd() * 40, glideTo: 110, type: "sawtooth", gain: 0.035, cutoff: 600, q: 6, attack: 0.08, release: 0.2 });
    hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.05, type: "lowpass", freq: 700, freqTo: 300, attack: 0.1 }); chord(s.t0, s.t1, [50, 55, 57, 62], 0.6); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(38), type: "sine", gain: 0.05, attack: 0.1, release: 0.2 });
    gasp(wb + 0.65, 0.8); swish(wb + 0.6); swish(br - 0.45); }
  // ===== space: a hush, then a huge major chord with sparkle, and the drive comes back for the leftovers
  { const s = S("space"), sp = wordT("s12", /^space/i); hiss(ctx, sfx, { t: s.t0, dur: sp - s.t0, gain: 0.015, type: "highpass", freq: 5000 });
    whoosh(ctx, big, sp - 0.5, 0.55, 0.45); impact(ctx, big, sp, 0.45); sting(sp, [62, 66, 69, 74, 78], 1.4); chord(sp, s.t1 + 0.5, [50, 57, 62, 66, 69, 74], 1.5); chime(ctx, sfx, sp + 0.05, 0.14); chime(ctx, sfx, sp + 0.5, 0.08);
    pad(ctx, music, sp, s.t1 - sp + 0.5, [74, 78, 81], { gain: 0.02, cutoff: 3000, attack: 0.3, release: 0.8, type: "triangle" }); }
  { const s = S("leftovers"); drive(s.t0, s.t1, 0.85, false);
    for (let k = 0; k < 14; k++) { const r = rnd(), t = s.t0 + r * s.dur * 0.9 + Math.sqrt(44 / 9.8); if (t < s.t1) { tone(ctx, sfx, { t: t - 0.5, dur: 0.5, freq: 1800, glideTo: 700, gain: 0.015, release: 0.04 }); thud(t, 0.6); crumble(t, 0.3, 0.4); } }
    tone(ctx, sfx, { t: s.t0 + 1.2, dur: 0.15, freq: 900, glideTo: 700, type: "triangle", gain: 0.06, release: 0.1 }); clucks(s.t0, s.dur, 8); }
  // ===== end card
  { const s = S("cta"); drive(s.t0, dur - 0.5, 0.85, false); sting(s.t0, [62, 66, 69, 74], 1); chord(dur - 1.3, dur - 0.2, [50, 57, 62, 66], 1.3); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
