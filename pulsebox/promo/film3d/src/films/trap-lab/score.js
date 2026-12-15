// TRAP LAB: a bouncy chiptune romp at 124 bpm in C major (square lead, triangle bass, a little drum kit), the same kind of
// tiny procedural band Chaos Climb plays, with the game's own sounds on top (its sfx recipes: the die burst, crack and
// crumble, the pop of the spikes, the laser, the crusher's warn and slam, the vent's two arming beeps and the dart, the
// checkpoint, the chip, the win jingle). The cold open is a sting; the death montage keeps a goofy bounce with a counter
// tick-roll on every death; at 99 the band stops for a sad little pad; the light bulb dings; the perfect run comes back
// faster and fuller, a riser into the EXIT door, a fanfare on Level clear!; Zane's fall gets a sad trombone.
import { mtof, rnd, tone, hiss, kick, snare, hat, impact, whoosh, riser, chime, click, pad } from "../../audio.js";

export function score({ ctx, music: musicOut, sfx: sfxOut, tl, dur }) {
  // a little under the house levels: the chiptune band and the game sounds are dense and bright
  const trim = (out, g) => { const n = ctx.createGain(); n.gain.value = g; n.connect(out); return n; }, music = trim(musicOut, 0.8), sfx = trim(sfxOut, 0.85);
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id) || { t0: 0, t1: 0, dur: 0, L: () => 0, lines: [] };
  const wordT = (id, re, frac = 0.5) => { const l = line(id); if (!l) return 0; const w = l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const BPM = 124, b = 60 / BPM;

  // ---------------------------------------------------------------- the game's own sound recipes (tone(f, d, type, vol, slide, delay))
  const gt = (t, f, d, type, vol, slide = 0, delay = 0, g = 1) => tone(ctx, sfx, { t: t + delay, dur: d + 0.02, freq: f, glideTo: slide ? Math.max(30, f + slide) : 0, type, gain: vol * 2.2 * g, attack: 0.003, release: d * 0.8 });
  const nz = (t, d, vol, freq, type = "lowpass", q = 1, g = 1) => hiss(ctx, sfx, { t, dur: d, gain: vol * 2.4 * g, type, freq, q });
  const X = {
    die: (t, g = 1) => { nz(t, 0.25, 0.16, 1400, "lowpass", 1, g); gt(t, 520, 0.3, "square", 0.05, -440, 0, g); gt(t, 90, 0.25, "sine", 0.12, -50, 0, g); gt(t, 1200, 0.08, "triangle", 0.03, -900, 0.02, g); },
    spawn: (t) => [660, 990, 1320].forEach((f, i) => gt(t, f, 0.07, "square", 0.022, 0, i * 0.035)),
    chip: (t) => [1046, 1318, 1568, 2093].forEach((f, i) => gt(t, f, 0.12, "square", 0.03, 0, i * 0.05)),
    checkpoint: (t) => { gt(t, 784, 0.25, "triangle", 0.06); gt(t, 1175, 0.35, "triangle", 0.06, 0, 0.1); },
    crack: (t) => { nz(t, 0.12, 0.06, 1800, "bandpass", 3); gt(t, 200, 0.05, "square", 0.015, -60); },
    crumble: (t) => nz(t, 0.22, 0.07, 600),
    click: (t) => gt(t, 2400, 0.02, "square", 0.02),
    pop: (t) => { nz(t, 0.06, 0.06, 5000, "highpass"); gt(t, 1800, 0.08, "sawtooth", 0.02, -800); },
    warn: (t) => { nz(t, 0.35, 0.03, 900, "bandpass", 4); gt(t, 110, 0.3, "square", 0.015, 10); },
    slam: (t) => { nz(t, 0.3, 0.14, 380); gt(t, 60, 0.25, "sine", 0.14, -25); },
    shake: (t) => nz(t, 0.3, 0.035, 1200, "bandpass", 6),
    arm: (t) => { gt(t, 1320, 0.05, "square", 0.025); gt(t, 1320, 0.05, "square", 0.025, 0, 0.09); },
    fire: (t) => nz(t, 0.09, 0.07, 3000, "bandpass", 1.5),
    laser: (t) => gt(t, 880, 0.12, "sawtooth", 0.012, -200),
    jump: (t) => { gt(t, 380, 0.11, "square", 0.035, 420); gt(t, 760, 0.06, "triangle", 0.02, 300); },
    land: (t) => { nz(t, 0.07, 0.07, 500); gt(t, 120, 0.06, "sine", 0.05, -40); },
    door: (t) => { nz(t, 0.45, 0.06, 300); gt(t, 70, 0.4, "sawtooth", 0.04, 30); },
    win: (t) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => gt(t, f, i === 6 ? 0.5 : 0.14, "square", 0.04, 0, i * 0.08)),
    step: (t) => nz(t, 0.025, 0.018, 2500, "bandpass", 2),
  };
  const steps = (t0, t1, rate = 0.16, g = 1) => { for (let t = t0; t < t1; t += rate) nz(t, 0.03, 0.03 * g, 2200, "bandpass", 2); };
  // the counter rolling up: quick ticks, then a ding on the final number
  const tick = (t0, n, d = 0.45) => { for (let i = 0; i < n; i++) gt(t0 + (i / Math.max(1, n)) * d, 1500 + i * 25, 0.025, "square", 0.018); gt(t0 + d, 1760, 0.16, "triangle", 0.05); };
  const pop1 = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 900, glideTo: 1500, type: "sine", gain: 0.12, attack: 0.003, release: 0.08 }); click(ctx, sfx, t, 0.1); };
  const bubbleSnd = (t) => { tone(ctx, sfx, { t, dur: 0.07, freq: 1250, type: "sine", gain: 0.07, attack: 0.003, release: 0.05 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.07, freq: 1660, type: "sine", gain: 0.06, attack: 0.003, release: 0.05 }); };
  const zap = (t, d = 0.5) => { tone(ctx, sfx, { t, dur: d, freq: 180, type: "sawtooth", gain: 0.05, cutoff: 2400, attack: 0.005, release: 0.1 }); tone(ctx, sfx, { t, dur: d, freq: 362, type: "square", gain: 0.02, cutoff: 3000, attack: 0.005, release: 0.1 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 1.5, release: 0.1 }); };
  const trombone = (t) => [[392, 0.32], [370, 0.32], [349, 0.32], [330, 0.9]].reduce((tt, [f, d]) => { tone(ctx, sfx, { t: tt, dur: d, freq: f, glideTo: f * (d > 0.5 ? 0.94 : 0.99), type: "sawtooth", gain: 0.05, cutoff: 1300, attack: 0.03, release: 0.12 }); tone(ctx, sfx, { t: tt, dur: d, freq: f / 2, type: "triangle", gain: 0.03, attack: 0.03, release: 0.12 }); return tt + d; }, t);

  // ---------------------------------------------------------------- the band (C major: C Am F G), the game's kind of tiny band
  const ROOT = [48, 45, 41, 43], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t), m = ROOT[c] + (i % 2 ? 12 : 0) + (i % 4 === 3 ? 7 : 0) - 12;
      tone(ctx, music, { t, dur: b * 0.42, freq: mtof(m), type: "triangle", gain: 0.11 * g, attack: 0.004, release: 0.08 }); } };
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], p = [0, 1, 2, 1][i % 4];
      tone(ctx, music, { t, dur: 0.1, freq: mtof(ROOT[c] + 24 + q[p]), type: "square", gain: 0.012 * g, attack: 0.002, release: 0.07, cutoff: 3000 }); } };
  const drums = (t0, t1, g = 1, busy = false) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4 || (busy && k === 6)) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.11 * g); hat(ctx, music, t, (k % 2 ? 0.018 : 0.01) * g); if (busy) hat(ctx, music, t + b / 4, 0.008 * g); } };
  const LEAD = [[72, 0.5], [76, 0.5], [79, 0.5], [76, 0.5], [77, 1], [74, 1], [72, 0.5], [74, 0.5], [76, 0.5], [79, 0.5], [81, 1], [79, 1], [-1, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [74, 1], [67, 1]];
  const lead = (t0, t1, g = 1) => { let t = Math.ceil(t0 / (b / 2)) * (b / 2), i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "square", gain: 0.017 * g, attack: 0.005, release: 0.05, cutoff: 3600, vibrato: 5, vibratoDepth: 4 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { if (t1 <= t0) return; bass(t0, t1, g); arp(t0, t1, g * (o.arp ?? 1)); drums(t0, t1, g, o.busy); if (o.lead !== false) lead(t0, t1, g * (o.leadG ?? 1)); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.008, dur: 0.45, freq: mtof(m), type: "square", gain: 0.022 * g, cutoff: 3000, attack: 0.004, release: 0.3 }));

  // ---------------------------------------------------------------- the cold open: crack, shake, fall, death; DEATHS 99
  const hk = S("hook"), hT = hk.t0;
  X.crack(hT + 0.06); X.shake(hT + 0.1); bubbleSnd(hT + 0.12); X.crumble(hT + 0.5); X.crack(hT + 0.5);
  tone(ctx, sfx, { t: hT + 0.52, dur: 0.5, freq: 1400, glideTo: 380, type: "sine", gain: 0.06, attack: 0.01, release: 0.1 });   // falling whistle
  X.die(hT + 1.02, 1.3); pop1(hT + 1.02); stab(hT + 1.02, 1.2); impact(ctx, sfx, hT + 1.02, 0.3);
  // ---------------------------------------------------------------- the first day: the band, light
  const iT = S("intro").t0, mont = S("sign").t0;
  X.spawn(iT + 0.05); bubbleSnd(iT + 0.45);
  band(iT, mont - 0.05, 0.85, { leadG: 0.85 });
  whoosh(ctx, sfx, S("course").t0 - 0.1, 0.8, 0.12); chime(ctx, sfx, wordT("s1", /^exit/i), 0.06);
  bubbleSnd(wordT("s2", /^laugh/i) - 0.7);
  // each death in the montage: the trap's own warning and action, the die burst, the counter rolling up
  const td = (id, lineId, re, frac, delay) => wordT(lineId, re, frac) + delay;
  { const s = S("crack"), st = wordT("d1", /^stopped/i), gn = wordT("d1", /^gone/i), D = gn + 0.38; steps(s.t0, st - 0.15, 0.2); bubbleSnd(st + 0.1); X.crack(st); X.shake(st + 0.05); X.shake(st + 0.35); X.crumble(gn); X.die(D); tick(D, 1, 0.2); }
  { const s = S("holes"), p = wordT("d2", /^step/i) + 0.05; steps(s.t0, s.t0 + 0.8, 0.18); bubbleSnd(s.t0 + 0.9); X.click(s.t0 + 0.8); X.pop(p); X.die(p + 0.1); tick(p + 0.1, 13); }
  { const s = S("laser"), f = wordT("d3", /^fire/i, 0.9); steps(s.t0, f - 0.4, 0.2); for (let t = s.t0 + 0.1; t < f; t += 0.5) X.laser(t); zap(f, 0.35); X.die(f + 0.06); tick(f + 0.06, 23); }
  { const s = S("crush"), d = wordT("d4", /^drops/i, 0.8); X.warn(s.t0 + 0.05); X.shake(s.t0 + 0.1); X.shake(s.t0 + 0.4); X.slam(d + 0.1); impact(ctx, sfx, d + 0.1, 0.25); X.die(d + 0.12); tick(d + 0.12, 25); }
  { const s = S("eye"), r = wordT("d5", /^red/i, 0.2), sw = wordT("d5", /^saw/i, 0.7); steps(s.t0, r, 0.2); X.arm(r); X.fire(sw); X.die(sw + 0.22); tick(sw + 0.22, 36); }
  // ---------------------------------------------------------------- 99: the band stops; a sad pad; he reads the poster; the bulb
  const sg = S("sign"), wn = S("warns");
  X.spawn(sg.t0 + 0.05); pop1(sg.t0 + 0.3); tone(ctx, sfx, { t: sg.t0 + 0.8, dur: 0.35, freq: 300, glideTo: 140, type: "triangle", gain: 0.08, attack: 0.01, release: 0.2 });   // the plop as he sits
  pad(ctx, music, sg.t0 + 0.4, wn.t0 - sg.t0 - 0.2, [57, 60, 64], { gain: 0.03, cutoff: 900, attack: 0.6, release: 0.8, type: "triangle" });
  pad(ctx, music, sg.L("t2") + sg.t0 - 0.3, wn.t0 - sg.t0 - sg.L("t2") + 0.3, [53, 57, 60, 64], { gain: 0.03, cutoff: 1100, attack: 0.4, release: 0.6, type: "triangle" });
  bubbleSnd(sg.t0 + 0.95); whoosh(ctx, sfx, sg.t0 + sg.L("t2") - 0.5, 0.9, 0.08);
  chime(ctx, sfx, wn.t0 + 0.05, 0.1); tone(ctx, sfx, { t: wn.t0, dur: 0.5, freq: 1568, type: "triangle", gain: 0.08, attack: 0.003, release: 0.4 });
  riser(ctx, sfx, wn.t0 + 0.2, wn.dur - 0.15, 0.08);
  // ---------------------------------------------------------------- the perfect run: faster, fuller
  const r1 = S("run1"), dr = S("door"), cl = S("clear");
  band(r1.t0, dr.t0, 1, { busy: true, leadG: 1.1 }); stab(r1.t0, 1);
  steps(r1.t0, r1.t1, 0.11, 1.4); for (let i = 0; i < 3; i++) { const on = r1.t0 + (2.0 + i - 1.2) / 4.8 * r1.dur * 0.95; X.crack(on); X.crumble(on + 0.42); }
  { const s = S("run2"); steps(s.t0, s.t1, 0.11, 1.4); for (let i = 0; i < 4; i++) { const on = s.t0 + (1 + i) / 5.8 * s.dur * 0.95; X.click(on); X.pop(on + 0.3); } }
  { const s = S("run3"), w = wordT("r3", /^wait/i, 0.45), n = wordT("r3", /^now/i, 0.85); steps(s.t0, w - 0.1, 0.13); X.laser(s.t0 + 0.1); zap(w - 0.05, n - w - 0.07); steps(n, s.t1, 0.11, 1.4); }
  { const s = S("run4"), lf = wordT("r4", /^lifts/i, 0.85), slam = Math.max(s.t0 + 0.35, lf - 1.0); X.warn(s.t0 + 0.02); X.shake(s.t0 + 0.05); X.slam(slam); impact(ctx, sfx, slam, 0.18); tone(ctx, sfx, { t: lf - 0.25, dur: 0.7, freq: 110, glideTo: 160, type: "sawtooth", gain: 0.02, cutoff: 600, attack: 0.05, release: 0.2 }); steps(lf - 0.05, s.t1, 0.11, 1.4); }
  { const s = S("run5"), h = wordT("r5", /^hop/i, 0.55), j0 = h - 0.25; X.arm(s.t0 + 0.02); X.fire(j0 - 0.05); X.jump(j0); whoosh(ctx, sfx, j0, 0.5, 0.12); X.land(j0 + 0.9); X.jump(j0 + 1.0); X.land(j0 + 1.55); }
  { const s = S("flag"), sv = wordT("r6", /^saves/i, 0.3), gr = wordT("r6", /^grabbed/i, 0.85); X.checkpoint(sv); X.jump(gr - 0.35); X.chip(gr - 0.03); X.land(gr + 0.35); }
  // into the EXIT door in slow motion: the band drops out under a riser, the doors open, a big chord
  { const dd = wordT("r7", /^door/i, 0.75); riser(ctx, sfx, dr.t0, dd - dr.t0 + 0.1, 0.12); X.door(dd - 0.6); pad(ctx, music, dr.t0, dr.dur + 0.2, [60, 64, 67, 72], { gain: 0.025, cutoff: 1800, attack: 0.3, release: 0.4 }); X.jump(dd - 0.5); impact(ctx, sfx, dd + 0.15, 0.2); }
  X.win(cl.t0 + 0.02); stab(cl.t0 + 0.02, 1.2); kick(ctx, music, cl.t0 + 0.02, 0.4);
  // ---------------------------------------------------------------- Zane: a sneaky strut, "ez", the crack, the trombone
  const tw = S("twist"), oo = S("oops");
  band(cl.t0 + 0.7, tw.t1, 0.7, { lead: false, arp: 0.6 });
  X.spawn(tw.t0 + 0.05); bubbleSnd(wordT("w1", /^easy/i) - 0.05); steps(tw.t0 + 0.5, wordT("w2", /^stopped/i) - 0.1, 0.2);
  X.crack(wordT("w2", /^stopped/i)); X.shake(wordT("w2", /^stopped/i) + 0.1); X.shake(tw.t1 - 0.3);
  X.crumble(oo.t0 + 0.08); X.die(oo.t0 + 0.5, 1.2); pop1(oo.t0 + 0.5); trombone(oo.t0 + 0.55);
  bubbleSnd(oo.t0 + 1.3);
  // ---------------------------------------------------------------- the end card
  const cta = S("cta"); band(cta.t0, dur, 0.8, { busy: false }); stab(cta.t0, 1);
}
