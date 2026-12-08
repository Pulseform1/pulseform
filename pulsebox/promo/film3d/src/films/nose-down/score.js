// NOSE DOWN: a bright spring-fair folk tune in G (a plucked lute, a whistle melody, a tabor, a soft accordion-ish
// pad), wind in the sky shots, the crowd's laughter and cheers. The climb rises with the pull-up; at the stall the
// music and the wind cut out (one creak, a held breath), then a long falling whistle and a big hay "floomp". She sails
// on with the tune back and swelling; cheers and confetti pops at the finish. The why-shots: light plucks and an airy
// rush for the flow, a tearing hiss and wobbling rumble for the stall, a bright chime when the flow comes back.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const S = (id) => shot(id);
  const BPM = 116, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (G major: G D Em C / G C D G)
  const ROOT = [55, 50, 52, 48, 55, 48, 50, 55], QUAL = [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const lute = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.55, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.5, cutoff: 3200 });
    tone(ctx, music, { t, dur: 0.22, freq: mtof(m) * 2, type: "sawtooth", gain: 0.011 * g, attack: 0.002, release: 0.2, cutoff: 2800, cutoffTo: 600 }); };
  const strum = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.05; t += b / 2, i++) { const c = Math.floor(i / 8) % 8, r = ROOT[c], q = QUAL[c], pat = [0, 1, 2, 1, 0, 2, 1, 2][i % 8];
      lute(t, r + q[pat] + (pat === 0 && i % 8 === 0 ? -12 : 0), g); } };
  // the whistle tune: a skipping spring melody that loops
  const TUNE = [[67, 0.5], [71, 0.5], [74, 1], [72, 0.5], [71, 0.5], [69, 1], [71, 0.5], [72, 0.5], [74, 1.5], [-1, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 1], [67, 0.5], [69, 0.5], [71, 1], [67, 2]];
  const whistle = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = TUNE[i % TUNE.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m + 12), type: "sine", gain: 0.032 * g, attack: 0.02, release: 0.07, vibrato: 5, vibratoDepth: 4 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m + 24), type: "sine", gain: 0.005 * g, attack: 0.02, release: 0.07 });
      hiss(ctx, music, { t, dur: len * 0.85, gain: 0.004 * g, freq: mtof(m + 12) * 2, q: 5, attack: 0.02 }); } t += d * b; i++; } };
  const tabor = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4) kick(ctx, music, t, 0.28 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.08 * g); if (k % 2) hat(ctx, music, t, 0.012 * g); } };
  const squeeze = (t0, t1, notes = [55, 59, 62, 67], g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, notes, { gain: 0.028 * g, cutoff: 1500, attack: 0.25, release: 0.5 }); };
  const folk = (t0, t1, g = 1, tune = true) => { strum(t0, t1, g); tabor(t0, t1, 0.8 * g); if (tune) whistle(t0, t1, g); };
  const sting = (t, notes = [67, 71, 74], g = 1) => notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.03, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.024 * g, cutoff: 2400, attack: 0.01, release: 0.4 }));

  // ---------------------------------------------------------------- sounds
  const wind = (t0, t1, g = 0.03, f = 700) => hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "lowpass", freq: f, attack: 0.4, release: 0.4 });
  const flap = (t, g = 1) => { for (let k = 0; k < 3; k++) hiss(ctx, sfx, { t: t + k * 0.07, dur: 0.06, gain: 0.05 * g, freq: 900 + rnd() * 400, q: 1.2 }); };
  const run = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.16) step(ctx, sfx, t, 0.12 * g); };
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.011 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const pops = (t0, n = 6) => { for (let k = 0; k < n; k++) { const t = t0 + k * 0.12 + rnd() * 0.05; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.12, type: "highpass", freq: 2000 }); kick(ctx, sfx, t, 0.08); } };
  const creak = (t, d = 0.5, g = 1) => { const f = 170 + rnd() * 80; tone(ctx, sfx, { t, dur: d, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.03 * g, cutoff: 900, q: 6, attack: 0.05, release: d * 0.4 });
    for (let x = t; x < t + d; x += 0.03 + rnd() * 0.02) click(ctx, sfx, x, 0.012 * g); };
  const fallWhistle = (t, d) => tone(ctx, sfx, { t, dur: d, freq: 1500, glideTo: 380, type: "sine", gain: 0.05, attack: 0.05, release: 0.1, vibrato: 7, vibratoDepth: 10 });
  const floomp = (t) => { impact(ctx, big, t, 0.35); kick(ctx, sfx, t, 0.5); hiss(ctx, big, { t, dur: 1.2, gain: 0.18, type: "lowpass", freq: 1600, freqTo: 300, attack: 0.005, release: 1.0 });
    for (let k = 0; k < 12; k++) hiss(ctx, sfx, { t: t + 0.05 + rnd() * 0.6, dur: 0.06, gain: 0.03, freq: 2500 + rnd() * 2500, q: 2 }); };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.5, freq: 220, glideTo: 520, type: "triangle", gain: 0.06, attack: 0.01, release: 0.3, vibrato: 18, vibratoDepth: 30 });
  const birds = (t0, t1) => { for (let t = t0 + 0.3; t < t1 - 0.3; t += 0.9 + rnd() * 1.2) bird(ctx, sfx, t, 0.016); };

  // ===== hook: the tune from the first frame, her run and the launch into the wind
  { const s = S("hook"), off = s.t0 + s.dur * 0.55; folk(s.t0, s.t1, 1); birds(s.t0, s.t1); run(s.t0 + s.dur * 0.28, off, 1); flap(off - 0.05); whoosh(ctx, sfx, off, 1.2, 0.2); wind(off, s.t1 + 0.4, 0.035); }
  // ===== the village race: the tune, wind, then cheers for the miller's son
  { const s = S("village"), ms = wordT("s1", /^miller/i); folk(s.t0, s.t1, 1); wind(s.t0, ms, 0.03); cheer(ms - 0.05, s.t1 - ms + 0.3, 1.1); pops(ms + 0.05, 5); sting(ms, [67, 71, 74, 79], 1); }
  // ===== his trick: a rising slide on "pull", the tune bouncing on
  { const s = S("trick"), pu = wordT("s2", /^pull/i), fl = wordT("s2", /^float/i); folk(s.t0, s.t1, 0.9); wind(s.t0, s.t1, 0.035, 900); tone(ctx, music, { t: pu, dur: fl - pu, freq: mtof(67), glideTo: mtof(79), type: "sine", gain: 0.02, attack: 0.1, release: 0.2 }); whoosh(ctx, sfx, fl, 1.0, 0.15); }
  // ===== the girl: the court-style laughter
  { const s = S("girl"), la = wordT("s3", /^laughed/i); strum(s.t0, s.t1, 0.7); tabor(s.t0, la, 0.5); laughs(la - 0.4, s.t1 - la + 0.6, 26, 1.3); }
  // ===== the mock: two stings, up then down
  { const s = S("mock"), dn = wordT("s4", /^down/i), cr = wordT("s4", /^crash/i); strum(s.t0, s.t1, 0.6); tone(ctx, music, { t: s.t0 + 0.2, dur: 0.4, freq: mtof(67), glideTo: mtof(79), type: "triangle", gain: 0.04, release: 0.2 });
    tone(ctx, music, { t: dn, dur: 0.45, freq: mtof(79), glideTo: mtof(55), type: "triangle", gain: 0.04, release: 0.2 }); impact(ctx, big, cr + 0.15, 0.12); laughs(cr, 0.8, 8, 0.7); }
  // ===== the jump: a held breath, a run, the launch and a big swell
  { const s = S("jump"), jp = wordT("s5", /^jumped/i); squeeze(s.t0, s.t1 + 0.4, [55, 62, 67, 71], 1.2); run(s.t0, jp - 0.3, 1.3); flap(jp - 0.2, 1.4); whoosh(ctx, sfx, jp - 0.1, 1.2, 0.3); riser(ctx, music, s.t0, s.dur, 0.08); braam(ctx, big, jp, 43, 0.12); wind(jp, s.t1 + 0.3, 0.05); }
  // ===== climbing: the wind thins out, a rising tremolo
  { const s = S("climb"); wind(s.t0, s.t1, 0.03, 1000); for (let i = 0, t = s.t0; t < s.t1 - 0.05; t += b / 4, i++) tone(ctx, music, { t, dur: b / 4, freq: mtof(62 + Math.floor((t - s.t0) / s.dur * 12)), type: "triangle", gain: 0.022, release: 0.08 });
    for (const re of [/^higher/i]) { const l = line("s6"); l.words.filter((w) => re.test(w.w)).forEach((w, i) => sting(w.t, [67 + i * 4, 71 + i * 4, 74 + i * 4], 0.8)); } creak(s.t1 - 0.6, 0.5, 1); }
  // ===== the stall: everything stops. A creak. Then the long whistle down, and the hay
  { const s = S("stall"), st = wordT("s7", /^stopped/i), dr = wordT("s7", /^dropped/i), land = s.t0 + (dr - s.t0) + Math.max(0.6, s.t1 - dr - 0.45);
    wind(s.t0, st, 0.02, 1000); creak(st + 0.1, 0.6, 1.2); tone(ctx, music, { t: st, dur: dr - st, freq: mtof(74), type: "sine", gain: 0.012, attack: 0.05, release: 0.1, vibrato: 4, vibratoDepth: 5 });
    fallWhistle(dr, land - dr); whoosh(ctx, sfx, dr + 0.1, land - dr, 0.18); floomp(land); boing(land + 0.25); }
  // ===== she sails on: the tune comes back and swells, cheers and confetti at the finish
  { const s = S("sail"), fn = wordT("s8", /^finish/i); folk(s.t0, s.t1, 1.1); squeeze(s.t0, s.t1, [55, 59, 62, 67], 1); wind(s.t0, s.t1, 0.03); cheer(fn - 0.4, s.t1 - fn + 0.8, 1.3); pops(fn, 7); sting(fn, [67, 71, 74, 79], 1.2); }
  // ===== why: light plucks under the flow; a tearing rush and wobble at the stall; a bright chime when it reattaches
  { const s = S("why1"); strum(s.t0, s.t1, 0.55); tabor(s.t0, s.t1, 0.3); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.02, freq: 1200, q: 0.5, attack: 0.4, release: 0.3 }); chime(ctx, sfx, wordT("s9", /^smoothly/i), 0.05); }
  { const s = S("why2"), te = wordT("s10", /^tears/i), gn = wordT("s10", /^gone/i), sl = wordT("s10", /^stall/i); strum(s.t0, te, 0.55); tabor(s.t0, te, 0.3);
    hiss(ctx, sfx, { t: s.t0, dur: te - s.t0, gain: 0.02, freq: 1200, q: 0.5, attack: 0.3, release: 0.1 }); hiss(ctx, sfx, { t: te - 0.1, dur: s.t1 - te, gain: 0.06, type: "lowpass", freq: 900, attack: 0.05, release: 0.3 });
    for (let t = te; t < s.t1 - 0.1; t += 0.11) tone(ctx, sfx, { t, dur: 0.1, freq: 70 + rnd() * 40, type: "sawtooth", gain: 0.02, cutoff: 300, release: 0.08 });
    tone(ctx, music, { t: gn, dur: 0.7, freq: mtof(71), glideTo: mtof(59), type: "triangle", gain: 0.04, release: 0.3 }); impact(ctx, big, sl, 0.14); squeeze(sl, s.t1, [50, 57, 60, 63], 0.8); }
  { const s = S("why3"), dn = wordT("s11", /^down/i); hiss(ctx, sfx, { t: s.t0, dur: dn - s.t0 + 0.2, gain: 0.04, type: "lowpass", freq: 900, release: 0.3 }); chime(ctx, sfx, dn + 0.25, 0.08); sting(dn + 0.25, [67, 71, 74, 79], 1); strum(dn, s.t1, 0.6); }
  // ===== the loop: back to the opening tune
  { const s = S("loop"); folk(s.t0, s.t1, 1); birds(s.t0, s.t1); wind(s.t0, s.t1, 0.015); }
  // ===== end card
  { const s = S("cta"); folk(s.t0, dur - 0.4, 0.9); squeeze(dur - 1.2, dur - 0.2, [55, 62, 67, 71], 1.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
