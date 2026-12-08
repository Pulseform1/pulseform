// THE CLICK: a sneaky caper at 112 bpm in D minor (a walking plucked bass, brushed hats, finger snaps, a muted vibes
// tune), so quiet in the dial shots that you hear every click of the wheel. The city plaza is a crowd bed that cheers,
// laughs and gasps; the drill whines up and SNAPS; the alarm is a big two-tone BWAAA; the gate dropping is a deep
// THUNK with everything cut out round it; the vault opening is a brass fanfare and a roar; the boss gets a kettle.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, n = 0) => { const l = line(id), ws = l.words.filter((w) => re.test(w.w)); return (ws[n] || ws[0] || l.words[l.words.length - 1]).t; };
  const S = (id) => shot(id);
  const BPM = 112, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (Dm  Dm  Bb  A7)
  const PROG = [[50, [0, 3, 7]], [50, [0, 3, 7]], [46, [0, 4, 7]], [45, [0, 4, 7, 10]]];
  const chordAt = (i) => PROG[Math.floor(i / 4) % 4];
  const WALK = [0, 3, 5, 7];
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.3, freq: mtof(m), type: "triangle", gain: 0.11 * g, cutoff: 900, attack: 0.003, release: 0.22 }); tone(ctx, music, { t, dur: 0.05, freq: mtof(m + 12), type: "square", gain: 0.012 * g, cutoff: 1800, release: 0.04 }); };
  const snap = (t, g = 1) => { hiss(ctx, music, { t, dur: 0.05, gain: 0.06 * g, freq: 2600, q: 2.5, pan: 0.3 }); tone(ctx, music, { t, dur: 0.02, freq: 1900, type: "sine", gain: 0.02 * g, release: 0.02, pan: 0.3 }); };
  const brush = (t, g = 1) => hiss(ctx, music, { t, dur: 0.16, gain: 0.012 * g, type: "highpass", freq: 5000, attack: 0.04, release: 0.1, pan: -0.25 });
  const vib = (t, m, g = 1, d = 0.9) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sine", gain: 0.05 * g, attack: 0.004, release: d * 0.9, pan: -0.2 }); tone(ctx, music, { t, dur: d * 0.5, freq: mtof(m + 24), type: "sine", gain: 0.008 * g, attack: 0.004, release: d * 0.4, pan: -0.2 }); };
  const TUNE = [[74, 0.5], [77, 0.5], [81, 1], [80, 0.5], [81, 0.5], [77, 1], [0, 1], [74, 0.5], [76, 0.5], [77, 0.5], [79, 0.5], [77, 0.5], [76, 0.5], [73, 2]];
  const tune = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = TUNE[i % TUNE.length]; if (m) vib(t, m, g, Math.min(d * b * 1.4, 1.2)); t += d * b; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { let i = Math.round(t0 / b); for (let t = i * b; t < t1 - 0.02; t += b, i++) { if (t < t0 - 0.01) continue; const [r] = chordAt(i);
      pluck(t, r - 12 + WALK[i % 4], g); if (!o.thin) { brush(t, g); hat(ctx, music, t + b * 0.66, 0.012 * g); if (i % 2) snap(t, g); }
      if (o.drums) { if (i % 2 === 0) kick(ctx, music, t, 0.3 * g); else snare(ctx, music, t, 0.07 * g); } }
    if (o.tune) tune(t0, t1, g); };
  const fan = (t, notes = [62, 66, 69, 74], g = 1, d = 1.4) => notes.forEach((m, i) => { for (const dt of [-7, 7]) tone(ctx, music, { t: t + i * 0.03, dur: d, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.02 * g, cutoff: 2600, attack: 0.02, release: d * 0.7 }); });
  const sus = (t, d, notes = [50, 57, 62, 65], g = 1) => pad(ctx, music, t, d, notes, { gain: 0.022 * g, cutoff: 700, attack: 0.3, release: 0.6 });

  // ---------------------------------------------------------------- the plaza and the vault
  const swish = (t, g = 1) => whoosh(ctx, sfx, t - 0.12, 0.22, 0.08 * g);
  const crowdBed = (t0, t1, g = 1) => { if (t1 - t0 > 0.1) hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.02 * g, freq: 1100, q: 0.5, attack: 0.3, release: 0.4 }); };
  const roar = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.07 * g, freq: 1300, q: 0.6, attack: 0.08, release: d * 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.7, f = 380 + rnd() * 520;
      tone(ctx, sfx, { t, dur: 0.3, freq: f, glideTo: f * 1.35, type: "sawtooth", gain: 0.009 * g, cutoff: 2300, attack: 0.02, release: 0.2, pan: rnd() * 1.4 - 0.7 }); }
    for (let t = t0 + 0.1; t < t0 + d * 0.85; t += 0.05 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03 * g, freq: 1500, q: 1.2, pan: rnd() - 0.5 }); };   // claps
  const gasp = (t, g = 1) => { for (let k = 0; k < 12; k++) { const f = 300 + rnd() * 250; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.45, freq: f, glideTo: f * 1.5, type: "sawtooth", gain: 0.009 * g, cutoff: 1500, q: 2, attack: 0.03, release: 0.3, pan: rnd() * 1.2 - 0.6 }); }
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.05 * g, freq: 1800, q: 0.7, attack: 0.03, release: 0.4 }); };
  const laughs = (t0, d, n = 18, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.012 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  // one click of the wheel: a tiny metal tick, louder (and brighter) as k goes 0..1
  const wclick = (t, k = 0.5) => { hiss(ctx, sfx, { t, dur: 0.02, gain: 0.04 + 0.2 * k, type: "highpass", freq: 3000 - k * 1200 }); tone(ctx, sfx, { t, dur: 0.035, freq: 1500 + k * 900, type: "square", gain: 0.008 + 0.04 * k, cutoff: 4000, release: 0.025 });
    tone(ctx, sfx, { t, dur: 0.06, freq: 420, glideTo: 300, type: "sine", gain: 0.03 * k, release: 0.05 }); };
  const ratchet = (t0, t1, k0 = 0.2, k1 = 0.2, gap = 0.11) => { for (let t = t0; t < t1; t += gap * (0.8 + rnd() * 0.4)) wclick(t, k0 + (k1 - k0) * ((t - t0) / Math.max(0.01, t1 - t0))); };
  const thunk = (t, g = 1) => { tone(ctx, big, { t, dur: 0.5, freq: 95, glideTo: 42, type: "sine", gain: 0.6 * g, attack: 0.002, release: 0.4 }); hiss(ctx, big, { t, dur: 0.18, gain: 0.25 * g, type: "lowpass", freq: 1600, freqTo: 200, release: 0.15 });
    tone(ctx, sfx, { t, dur: 0.12, freq: 260, glideTo: 180, type: "square", gain: 0.05 * g, cutoff: 900, release: 0.1 }); impact(ctx, big, t, 0.18 * g); };
  const beep = (t, m, g = 1) => tone(ctx, sfx, { t, dur: 0.12, freq: mtof(m), type: "square", gain: 0.035 * g, cutoff: 3000, release: 0.06 });
  const pinTick = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.05, freq: 1100, glideTo: 1500, type: "triangle", gain: 0.06 * g, release: 0.04 }); hiss(ctx, sfx, { t, dur: 0.02, gain: 0.06 * g, type: "highpass", freq: 4000 }); };
  const drill = (t0, t1, g = 1) => { const d = t1 - t0; if (d < 0.05) return; tone(ctx, sfx, { t: t0, dur: d, freq: 180, glideTo: 520, type: "sawtooth", gain: 0.035 * g, cutoff: 2400, attack: 0.08, release: 0.05 });
    tone(ctx, sfx, { t: t0, dur: d, freq: 362, glideTo: 1040, type: "square", gain: 0.012 * g, cutoff: 3000, attack: 0.08, release: 0.05 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04 * g, freq: 3500, freqTo: 6000, q: 1.5, attack: 0.1, release: 0.05 }); };
  const ping = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.6, freq: 2400, glideTo: 2100, type: "sine", gain: 0.08 * g, release: 0.55 }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.12 * g, type: "highpass", freq: 3000 }); impact(ctx, big, t, 0.1 * g);
    for (let k = 0; k < 3; k++) tone(ctx, sfx, { t: t + 0.35 + k * 0.17, dur: 0.06, freq: 3200 - k * 300, type: "triangle", gain: 0.04 * g, release: 0.05 }); };   // the bit tip bouncing
  const sizzle = (t, d, g = 1) => hiss(ctx, sfx, { t, dur: d, gain: 0.05 * g, freq: 6000, q: 0.8, attack: 0.02, release: d * 0.8 });
  const buzzer = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.5, freq: 110, type: "square", gain: 0.06 * g, cutoff: 900, release: 0.1 }); tone(ctx, sfx, { t, dur: 0.5, freq: 116, type: "sawtooth", gain: 0.04 * g, cutoff: 900, release: 0.1 }); };
  const alarm = (t0, t1, g = 1) => { for (let t = t0, k = 0; t < t1; t += 0.42, k++) { const f = k % 2 ? 660 : 880; tone(ctx, sfx, { t, dur: 0.4, freq: f, type: "square", gain: 0.035 * g, cutoff: 2600, attack: 0.01, release: 0.05 });
      tone(ctx, sfx, { t, dur: 0.4, freq: f / 2, type: "sawtooth", gain: 0.03 * g, cutoff: 1400, attack: 0.01, release: 0.05 }); } };
  const kettle = (t, d, g = 1) => { tone(ctx, sfx, { t, dur: d, freq: 1700, glideTo: 2300, type: "sine", gain: 0.03 * g, attack: d * 0.5, release: 0.2, }); hiss(ctx, sfx, { t, dur: d, gain: 0.08 * g, freq: 4500, q: 1.2, attack: d * 0.4, release: 0.25 }); };
  const rewindFx = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 900, glideTo: 180, type: "sawtooth", gain: 0.03, cutoff: 2200, attack: 0.02, release: 0.08 }); for (let x = t; x < t + d; x += 0.03) hiss(ctx, sfx, { t: x, dur: 0.02, gain: 0.03, freq: 1500 + rnd() * 2000, q: 2 }); };
  const steps = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.32) { hiss(ctx, sfx, { t, dur: 0.06, gain: 0.04 * g, type: "lowpass", freq: 900 }); tone(ctx, sfx, { t, dur: 0.05, freq: 110, glideTo: 60, gain: 0.03 * g }); } };

  // a whoosh on every shot change
  tl.shots.forEach((s, i) => { if (i > 0 && s.id !== "cta" && s.id !== "title") swish(s.t0, 0.8); });

  // ===== hook: night, dead quiet but for a held low note, the clicks of the dial and the crowd holding its breath
  { const s = S("hook"), nine = wordT("h1", /^nine/i), and = wordT("h1", /^and$/i);
    sus(s.t0, s.dur + 0.3, [38, 45, 50, 53], 1.1); crowdBed(s.t0, s.t1, 0.5); ratchet(s.t0 + 0.1, nine - 0.1, 0.25, 0.4, 0.16);
    for (let t = nine - 0.05; t < s.t1; t += 1) { beep(t, 84, 0.7); }   // the clock
    impact(ctx, big, nine - 0.06, 0.1); swish(and - 0.06, 0.6); ratchet(and + 0.2, s.t1, 0.4, 0.55, 0.2); }
  // ===== title: rewind
  { const s = S("title"); rewindFx(s.t0, 0.55); swish(s.t0 + 0.55, 1); chime(ctx, sfx, s.t0 + 0.6, 0.05); band(s.t0 + 0.6, s.t1, 0.8, { tune: true }); crowdBed(s.t0 + 0.5, s.t1, 0.8); }
  // ===== city: the big band swell over the skyline, the drape whips off on "unveiled", a roar
  { const s = S("city"), un = wordT("s1", /^unveil/i); band(s.t0, s.t1, 0.95, { tune: true }); crowdBed(s.t0, s.t1, 1.2); riser(ctx, sfx, s.t0 + 0.3, un - s.t0 - 0.3, 0.05);
    whoosh(ctx, sfx, un - 0.2, 0.4, 0.14); fan(un - 0.05, [62, 66, 69, 74], 1.2); roar(un + 0.2, 1.8, 1.1); }
  // ===== promise: the band struts under the boss; a cash-register ding on "keep"
  { const s = S("promise"), kp = wordT("s2", /^keep/i); band(s.t0, s.t1, 0.9, { drums: true }); crowdBed(s.t0, s.t1, 1);
    tone(ctx, sfx, { t: kp + 0.05, dur: 0.8, freq: 2093, type: "sine", gain: 0.06, release: 0.7 }); tone(ctx, sfx, { t: kp + 0.05, dur: 0.6, freq: 3136, type: "sine", gain: 0.03, release: 0.5 }); roar(kp + 0.2, 1.0, 0.6); }
  // ===== drill: rev, whine up, sizzle, SNAP + the tip bouncing; a sad two notes
  { const s = S("drill"), dr = wordT("s3", /^drill/i), snapT = wordT("s3", /^burn/i) + 0.12; band(s.t0, dr - 0.1, 0.7, { thin: true }); crowdBed(s.t0, s.t1, 0.9);
    drill(dr - 0.1, snapT, 1.2); sizzle(snapT - 0.5, 0.6, 1); ping(snapT, 1.3); gasp(snapT + 0.05, 0.9); sizzle(snapT + 0.1, 1.2, 0.6);
    [[57, 0.3], [56, 0.7]].reduce((t, [m, d]) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.04, cutoff: 900, attack: 0.03, release: 0.1 }); return t + d; }, snapT + 0.3); }
  // ===== guess: a frantic spinning ratchet, the WRONG buzzer, the tumblers falling back
  { const s = S("guess"), wr = wordT("s4", /^wrong/i), tu = wordT("s4", /^tumbl/i); band(s.t0, wr, 0.8, { drums: true }); crowdBed(s.t0, s.t1, 0.9);
    ratchet(s.t0 + 0.1, wr - 0.05, 0.3, 0.3, 0.045); buzzer(wr, 1.2); impact(ctx, big, wr, 0.12); gasp(wr + 0.1, 0.7);
    for (let k = 0; k < 4; k++) wclick(tu + 0.1 + k * 0.09, 0.7 - k * 0.12); tone(ctx, sfx, { t: tu + 0.1, dur: 0.5, freq: 600, glideTo: 150, type: "triangle", gain: 0.05, release: 0.2 }); }
  // ===== alarm: a creeping bass, then the BWAAA and the crowd gasping
  { const s = S("alarm"), fills = wordT("s5", /^fills/i), full = fills + 0.35; band(s.t0, full - 0.1, 0.75, { thin: true }); crowdBed(s.t0, s.t1, 0.8); laughs(s.t0 + 0.1, 0.9, 10, 0.6);
    riser(ctx, sfx, full - 1.0, 1.0, 0.06); alarm(full, s.t1 + 0.2, 1.2); gasp(full + 0.05, 1); steps(full + 0.1, s.t1, 1.2); }
  // ===== Nell: a tiny walk up the steps, the vibes tune alone, a "ting" on the stethoscope; the whole city laughs
  { const s = S("nell"), wi = wordT("s6", /^with/i), wh = wordT("s6", /^whole/i); sus(s.t0, s.dur, [50, 57, 62, 65], 0.8); steps(s.t0 + 0.1, wi, 0.7);
    tune(s.t0 + 0.1, wh - 0.1, 0.9); chime(ctx, sfx, wi + 0.12, 0.06); crowdBed(s.t0, s.t1, 0.7); laughs(wh - 0.05, s.t1 - wh + 0.7, 40, 1.5); }
  // ===== locks: the keypad's colour beeps, copied back; the pins ticking into place
  { const s = S("locks"), cp = wordT("s7", /^copied/i), pn = wordT("s7", /^pins/i), one = wordT("s7", /^one/i); band(s.t0, s.t1, 0.75, { thin: true });
    const notes = [76, 79, 83, 81]; const flashAt = (t0, t1) => notes.forEach((m, k) => beep(t0 + (t1 - t0) * (k / 4), m, 1));
    flashAt(s.t0 + 0.15, cp - 0.25); flashAt(cp - 0.23, pn - 0.13); chime(ctx, sfx, pn - 0.12, 0.04);
    [pn + 0.25 - 0.08, one, one + 0.32, one + 0.62, one + 0.9].forEach((t) => pinTick(Math.max(pn + 0.1, t))); }
  // ===== dial: the band drops away; one low held note, a single slow click
  { const s = S("dial"); sus(s.t0, s.dur + 0.4, [38, 45, 50], 1); crowdBed(s.t0, s.t1, 0.3); ratchet(s.t0 + 0.4, s.t1, 0.12, 0.18, 0.4); }
  // ===== inside: the clicks get louder and closer together, a heartbeat under them
  { const s = S("inside"); sus(s.t0, s.dur + 0.3, [38, 45, 50, 53], 0.9); ratchet(s.t0 + 0.05, s.t1, 0.15, 0.9, 0.2);
    for (let t = s.t0 + 0.2; t < s.t1; t += 0.6) { kick(ctx, music, t, 0.18); kick(ctx, music, t + 0.15, 0.1); } }
  // ===== thunk: the last few clicks, silence, THUNK; a bright sting as her eyes open
  { const s = S("thunk"), th = wordT("s10", /^thunk/i); ratchet(s.t0, th - 0.25, 0.9, 1, 0.16); thunk(th, 1.3); fan(th + 0.55, [62, 65, 69, 74], 0.9, 1.0); }
  // ===== listen: the clock beeps, the tune comes back softly; the crowd holds its breath
  { const s = S("listen"); for (let t = s.t0 + 0.1; t < s.t1; t += 0.5) beep(t, 86, 0.6); crowdBed(s.t0, s.t1, 0.4); sus(s.t0, s.dur, [50, 57, 62, 65], 0.8); tune(s.t0 + 0.2, s.t1, 0.7); }
  // ===== open: the bolts slide, the door groans, a fanfare and a roar; the boss's kettle on "steaming"
  { const s = S("open"), sw = wordT("s12", /^swung/i), st = wordT("s12", /^steam/i), boom = sw - 0.25;
    for (let k = 0; k < 5; k++) wclick(boom - 0.45 + k * 0.08, 0.8); tone(ctx, sfx, { t: boom, dur: 1.4, freq: 70, glideTo: 55, type: "sawtooth", gain: 0.04, cutoff: 300, attack: 0.1, release: 0.4 });
    impact(ctx, big, boom, 0.2); fan(boom + 0.05, [62, 66, 69, 74, 78], 1.4, 1.8); roar(boom + 0.1, s.dur + 1.0, 1.4); band(boom + 0.3, s.t1, 1.0, { drums: true, tune: true });
    kettle(st - 0.25, s.t1 - st + 0.5, 1.2); }
  // ===== coin: gold sparkle; then the next morning, a happy little tune and a shop bell
  { const s = S("coin"), an = wordT("s13", /^and$/i); chime(ctx, sfx, s.t0 + 0.1, 0.07); band(s.t0, s.t1, 0.9, { drums: true, tune: true }); crowdBed(s.t0, an - 0.15, 0.6);
    for (let k = 0; k < 3; k++) tone(ctx, sfx, { t: an - 0.1 + k * 0.12, dur: 0.6, freq: [2637, 3136, 2637][k], type: "sine", gain: 0.04, release: 0.55 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9, { drums: true, tune: true }); for (let t = s.t0 + 0.3; t < dur - 1.6; t += 1.2) wclick(t, 0.4); thunk(dur - 1.4, 0.7); fan(dur - 1.3, [62, 66, 69, 74], 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
