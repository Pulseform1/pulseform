// LAST KICK: a big stadium-anthem rock cue at 140 bpm in D major (D A Bm G: a pounding kick and snare, a driving bass,
// a bright square arp and a saw lead), the crowd under everything (a roar that swells, cheers for each side), and the
// game's own sounds: the strike (penalty-shootout.js shoot(): a 120 Hz square thump and a puff of noise), the dive (a
// 260 Hz triangle blip), the goal (523 Hz square, then the chime up 0, 4, 7, 12 from 659 Hz), a miss (the 140 Hz saw
// dropping), the bar (an 1800 Hz triangle falling 600, and the shake). The cold open slams to silence on the freeze; a
// tape rewind; the chip's slow motion drops the band into a low drone and a heartbeat; the winner is the biggest hit.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";
import { K } from "./kicks.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id), L = (sh, id) => line(id).t;
  const BPM = 140, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D major: D A Bm G)
  const ROOT = [38, 33, 35, 31], QUAL = [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.16, freq: mtof(m), type: "square", gain: 0.015 * g, attack: 0.002, release: 0.12, cutoff: 3400, cutoffTo: 900 });
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8]; pluck(t, ROOT[c] + 36 + q[pat] + (i % 16 >= 12 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ROOT[c] + 12 + (i % 4 === 3 ? 12 : 0)), type: "sawtooth", gain: 0.05 * g, cutoff: 800, cutoffTo: 320, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4 || (full && (k === 3 || k === 7))) kick(ctx, music, t, 0.32 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.15 * g); hat(ctx, music, t, (k % 2 ? 0.02 : 0.012) * g); } };
  const LEAD = [[74, 1], [78, 0.5], [81, 1.5], [79, 0.5], [78, 0.5], [76, 1], [73, 1], [74, 0.5], [76, 0.5], [78, 1], [81, 1], [83, 0.5], [81, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.017 * g, attack: 0.01, release: 0.06, cutoff: 3400, vibrato: 6, vibratoDepth: 6 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "square", gain: 0.008 * g, attack: 0.01, release: 0.06, cutoff: 2000 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [50, 57, 62, 66].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.024 * g, cutoff: 2800, attack: 0.005, release: 0.35 }));

  // ---------------------------------------------------------------- the stadium and the game's sounds
  const crowd = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.03 * g, freq: 900, q: 0.5, attack: 0.3, release: 0.4 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.02 * g, type: "lowpass", freq: 500, attack: 0.3, release: 0.4 }); };
  const cheer = (t0, d, g = 1, pan = 0) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.06 * g, freq: 1300, q: 0.7, attack: 0.08, release: 0.7, pan }); for (let k = 0; k < 28; k++) { const t = t0 + rnd() * d * 0.7, f = 380 + rnd() * 460;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.35, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: pan + rnd() * 1.2 - 0.6 }); } };
  const groan = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 700, freqTo: 400, q: 0.8, attack: 0.08, release: 0.5 }); for (let k = 0; k < 18; k++) { const t = t0 + rnd() * 0.3, f = 240 + rnd() * 160; tone(ctx, sfx, { t, dur: 0.7, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.008 * g, cutoff: 1400, attack: 0.05, release: 0.4 }); } };
  const strike = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 120, glideTo: 80, type: "square", gain: 0.1 * g, cutoff: 1200, release: 0.08 }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.12 * g, freq: 400, q: 0.8 }); kick(ctx, sfx, t, 0.35 * g); };
  const diveS = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 260, glideTo: 180, type: "triangle", gain: 0.06, release: 0.06 }); whoosh(ctx, sfx, t - 0.05, 0.35, 0.12); };
  const goalS = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.1, freq: 523, type: "square", gain: 0.06 * g, release: 0.06 }); [0, 4, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + 0.08 + i * 0.07, dur: 0.4, freq: mtof(76 + d), type: "square", gain: 0.035 * g, attack: 0.003, release: 0.25 }));
    hiss(ctx, sfx, { t, dur: 0.35, gain: 0.1 * g, freq: 2500, freqTo: 900, q: 0.6, release: 0.25 }); };   // the net swish
  const missS = (t) => tone(ctx, sfx, { t, dur: 0.4, freq: 140, glideTo: 80, type: "sawtooth", gain: 0.05, cutoff: 900, release: 0.3 });
  const barS = (t) => { tone(ctx, sfx, { t, dur: 0.6, freq: 1800, glideTo: 1200, type: "triangle", gain: 0.1, release: 0.5 }); tone(ctx, sfx, { t, dur: 0.9, freq: 920, type: "sine", gain: 0.06, release: 0.8 }); tone(ctx, sfx, { t, dur: 0.7, freq: 2460, type: "sine", gain: 0.03, release: 0.6 }); impact(ctx, big, t, 0.25); };
  const saveS = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 180, glideTo: 90, type: "square", gain: 0.08, cutoff: 900, release: 0.08 }); hiss(ctx, sfx, { t, dur: 0.12, gain: 0.14, freq: 900, q: 0.7 }); };
  const whistle = (t, d = 0.5) => tone(ctx, sfx, { t, dur: d, freq: 2900, type: "sine", gain: 0.04, attack: 0.01, release: 0.05, vibrato: 32, vibratoDepth: 60 });
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(62), glideTo: mtof(38), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.025, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.04, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  // the strike time and the line time of a kick in a shot, from a film-time mapping like the shot's
  const tt = (t0, rel, wl) => ({ s: t0 + rel, l: t0 + wl });

  // ===== cold open: crowd and band rising; Lulu's run-up; the strike, and the freeze slams everything to a hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.15, st = s.t0 + (s.L("h2") - 0.15) * (1.25 / 1.3); band(s.t0, st, 0.9); crowd(s.t0, st - s.t0, 1.3); riser(ctx, music, s.t0, st - s.t0, 0.06);
    for (let t = st - 0.85; t < st - 0.05; t += 0.2) hiss(ctx, sfx, { t, dur: 0.06, gain: 0.05, type: "lowpass", freq: 600 });
    strike(st); impact(ctx, big, fz, 0.5); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(38), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 });
    pad(ctx, music, fz, s.t1 - fz, [50, 57, 62, 69], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 }); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the stadium: the anthem kicks in, the crowd roars on the title words
  { const s = S("title"); band(s.t0, s.t1, 0.95); crowd(s.t0, s.dur, 1.4); cheer(s.t0, 2, 0.8); [/^penalty/i, /^swipe/i, /^tap/i].forEach((re, i) => stab(wordT("s1", re), i ? 0.8 : 1.1)); whoosh(ctx, sfx, s.t0, 1.2, 0.14); }
  { const t0 = S("blaze").t0, t1 = S("swipe").t0; arp(t0, t1, 0.75); bass(t0, t1, 0.7); drums(t0, t1, 0.55, false); crowd(t0, t1 - t0, 1); }
  { chime(ctx, sfx, wordT("s2", /^ten/i), 0.05); const sB = S("blaze"); for (let t = sB.t0 + 0.02; t < sB.t1; t += 0.5) tone(ctx, sfx, { t, dur: 0.06, freq: 150, glideTo: 100, type: "square", gain: 0.035, cutoff: 900, release: 0.04 });
    tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const gl = wordT("s3", /^gloves/i); for (let i = 0; i < 4; i++) { hiss(ctx, sfx, { t: gl + 0.17 + i * 0.35, dur: 0.06, gain: 0.08, freq: 800, q: 0.7 }); tone(ctx, sfx, { t: gl + 0.17 + i * 0.35, dur: 0.05, freq: 220, type: "triangle", gain: 0.03 }); } tone(ctx, sfx, { t: wordT("s3", /^seven/i), dur: 0.25, freq: 660, glideTo: 990, type: "triangle", gain: 0.03, release: 0.15 }); }
  { const s = S("rules"); whistle(s.t0 + 0.1, 0.25); whistle(s.t0 + 0.45, 0.6); stab(wordT("s4", /^two/i), 0.9); stab(wordT("s4", /^five/i), 0.9); }
  // ===== the kicks
  const kickShot = (id, strikeT, lineT, kk, o = {}) => { const s = S(id); if (!s) return; band(s.t0, s.t1, o.g ?? 1, o.tune ?? true); crowd(s.t0, s.dur, 1);
    strike(strikeT, kk.chip ? 0.6 : 1); if (kk.dive && kk.dive.at <= 0.01) diveS(strikeT + 0.02); else diveS(strikeT + (lineT - strikeT) * (kk.dive.at / kk.T));
    if (kk.res === "GOAL") { goalS(lineT); cheer(lineT, 2.2, 1.2, o.pan ?? 0); stab(lineT, 1.1); } else if (kk.res === "SAVED") { saveS(lineT); cheer(lineT, 2, 1.2, 0.4); stab(lineT, 1.1); } else if (kk.res === "BAR") { barS(lineT); missS(lineT + 0.1); groan(lineT + 0.05, 1.5, 1); } else { missS(lineT); groan(lineT, 1.6, 1); } };
  { const s = S("swipe"), go = wordT("s5", /^go$/i) + 0.05; whoosh(ctx, sfx, go - 0.5, 0.5, 0.12); kickShot("swipe", go, go + K.k1.T / 0.55, K.k1, { pan: -0.4 }); }
  { const s = S("power"), rel = L(s, "s7") + 0.02, ww = wordT("s7", /^wilder/i); whoosh(ctx, sfx, rel - 0.3, 0.35, 0.25); kickShot("power", rel, ww, K.k2);
    hiss(ctx, sfx, { t: rel, dur: ww - rel, gain: 0.05, freq: 1500, freqTo: 3500, q: 1, attack: 0.05, release: 0.1 }); tone(ctx, sfx, { t: wordT("s7", /^over/i), dur: 0.5, freq: 600, glideTo: 200, type: "triangle", gain: 0.04, release: 0.3 }); }
  { const s = S("curl"), rel = wordT("s8", /^ball/i) - 0.05, wi = wordT("s8", /^in/i); whoosh(ctx, sfx, rel - 0.6, 0.6, 0.12); kickShot("curl", rel, wi, K.k3, { pan: 0.4 });
    for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: rel + 0.1 + i * (wi - rel) / 6, dur: 0.12, freq: 700 + i * 90, type: "sine", gain: 0.015, release: 0.08 }); }
  { const s = S("early"); band(s.t0, s.t1, 0.85, false); crowd(s.t0, s.dur, 1); const half = s.dur * 0.42; for (let sg = 0; sg < 2; sg++) { const t = s.t0 + sg * half + (0.35 / 0.57) * half * 0.75; whoosh(ctx, sfx, s.t0 + sg * half, 0.25, 0.15); strike(t); diveS(t + 0.01);
      tone(ctx, sfx, { t: t + 0.08, dur: 0.18, freq: 300, glideTo: 220, type: "square", gain: 0.03, cutoff: 1200, release: 0.1 }); }
    tone(ctx, sfx, { t: s.t0 + half * 2 + 0.15, dur: 0.5, freq: 880, glideTo: 1760, type: "sine", gain: 0.04, release: 0.3 }); chime(ctx, sfx, s.t0 + half * 2 + 0.2, 0.04); }
  { const s = S("save"), ts = L(s, "s11") + 0.15, sv = wordT("s11", /^saved/i); band(s.t0, ts, 0.9); crowd(s.t0, s.dur, 1.1); for (let t = ts - 0.9; t < ts - 0.05; t += 0.18) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.05, type: "lowpass", freq: 600 });
    // the slow motion: everything drops to a drone and a heartbeat until the glove gets there
    strike(ts); tone(ctx, music, { t: ts, dur: sv - ts, freq: mtof(26), type: "sawtooth", gain: 0.045, cutoff: 260, attack: 0.1, release: 0.2 }); for (let t = ts + 0.15; t < sv - 0.2; t += 0.6) heartbeat(ctx, sfx, t, 0.3);
    diveS(ts + (sv - ts) * (K.k5.dive.at / K.k5.T)); click(ctx, sfx, ts + (sv - ts) * (K.k5.dive.at / K.k5.T), 0.2); riser(ctx, music, ts, sv - ts, 0.05);
    saveS(sv); impact(ctx, big, sv, 0.35); cheer(sv, 2, 1.3, 0.4); stab(sv, 1.2); band(sv, s.t1, 1.05); }
  { const s = S("board"), sd = wordT("s12", /^sudden/i); band(s.t0, s.t1, 1); crowd(s.t0, s.dur, 1.4); cheer(s.t0, 1.4, 0.8); braam(ctx, big, sd, 38, 0.12); stab(sd, 1.3); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: sd + i * 0.25, dur: 0.16, freq: 990, type: "square", gain: 0.03, release: 0.08 }); }
  { const s = S("sd"), rel = L(s, "s14") - 0.35, wb = wordT("s14", /^bar/i); whoosh(ctx, sfx, rel - 0.35, 0.4, 0.25); riser(ctx, music, s.t0, rel - s.t0, 0.06); kickShot("sd", rel, wb, K.k6, { g: 1.05 }); }
  // ===== Lulu to win it: the band thins to a pulse; a heartbeat; the light-bulb idea
  { const s = S("setup"); arp(s.t0, s.t1, 0.6); bass(s.t0, s.t1, 0.5); for (let t = s.t0 + 0.1; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.3); crowd(s.t0, s.dur, 0.8); whoosh(ctx, sfx, s.t0 + s.dur * 0.5 - 0.1, 0.3, 0.15); tone(ctx, sfx, { t: wordT("s15", /^leaning/i), dur: 0.4, freq: 500, glideTo: 380, type: "triangle", gain: 0.03, release: 0.25 }); }
  // ===== the chip: a soft strike, then slow motion: a deep drone, a heartbeat, a rising whistle of air as it floats
  { const s = S("slowmo"), fl = wordT("s16", /^flick/i), rel = fl + 0.12, ch = wordT("s16", /^chip/i); arp(s.t0, rel, 0.45); strike(rel, 0.55); diveS(rel + 0.02); tapeStop(rel + 0.05, 0.5);
    tone(ctx, music, { t: rel, dur: s.t1 - rel + 0.3, freq: mtof(26), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: rel, dur: s.t1 - rel, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = rel + 0.15; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.35); tone(ctx, sfx, { t: rel + 0.1, dur: s.t1 - rel, freq: 500, glideTo: 1100, type: "sine", gain: 0.015, attack: 0.4, release: 0.2 });
    pad(ctx, music, ch, s.t1 - ch + 0.3, [50, 57, 62, 69, 74], { gain: 0.03, cutoff: 2400, attack: 0.1, release: 0.3 }); chime(ctx, sfx, ch, 0.05); }
  // ===== the goal: everything back at once
  { const s = S("goal"), k = K.k7, lt0 = (k.T - k.T * 0.62) / (k.T + 1.1 - k.T * 0.62) * s.dur * 0.9, t = s.t0 + lt0; goalS(t, 1.3); impact(ctx, big, t, 0.5); stab(t, 1.4); cheer(t, 3.2, 1.6, 0.5); band(t, s.t1, 1.2); riser(ctx, music, s.t0, lt0, 0.05);
    for (let i = 0; i < 6; i++) { const x = t + i * 0.12; hiss(ctx, sfx, { t: x, dur: 0.05, gain: 0.08, type: "highpass", freq: 2000 }); kick(ctx, sfx, x, 0.05); } }
  { const s = S("results"), wn = wordT("s18", /^wins/i); band(s.t0, s.t1, 1.15); cheer(s.t0, s.dur + 0.5, 1.3, 0.4); stab(wn, 1.4); whistle(wn + 0.1, 0.3); whistle(wn + 0.5, 0.3); whistle(wn + 0.9, 0.9); }
  // ===== Blaze in the net: a deflating trombone-ish slide, the kettle steam
  { const s = S("fume"), st = wordT("s19", /^still/i); band(s.t0, s.t1, 0.7, false); [62, 61, 60, 59].forEach((m, i) => tone(ctx, sfx, { t: s.t0 + 0.2 + i * 0.32, dur: i === 3 ? 0.8 : 0.3, freq: mtof(m), glideTo: i === 3 ? mtof(54) : 0, type: "sawtooth", gain: 0.03, cutoff: 1100, attack: 0.03, release: 0.2, vibrato: i === 3 ? 5 : 0, vibratoDepth: 14 }));
    kettle(st, s.t1 - st + 0.4); for (let t = s.t0; t < s.t1; t += 0.4) hiss(ctx, sfx, { t, dur: 0.15, gain: 0.03, freq: 1200, q: 0.8 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); crowd(s.t0, 2, 0.5); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
