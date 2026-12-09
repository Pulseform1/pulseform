// ROOM NINE: a tense synth cue in D minor (a ticking low pulse, a detuned pad, a music-box line up high), rain on everything,
// thunder on every lightning strike, and the game's own sounds re-made: the desk bell, the key jingle, the phone's double
// ring, the shutter rattling down, the three bangs on the metal, the breaker clack, the howl behind the walls, the lamp
// click, and the sting (a cluster of saws, a high noise burst, a falling squeal, a low boom). Every scare is set up with a
// drop to near-silence: the music pulls out, only the rain is left, then the sting.
import { mtof, rnd, tone, hiss, pad, kick, impact, whoosh, riser, braam, chime, click, heartbeat, glitch, groan, step } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 96, b = 60 / BPM;

  // ---------------------------------------------------------------- the cue
  const ROOT = [38, 34, 36, 33], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 3, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pulse = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st; t < t1 - 0.04; t += b / 2) { const c = chordAt(t);
      tone(ctx, music, { t, dur: b * 0.35, freq: mtof(ROOT[c]), type: "sawtooth", gain: 0.05 * g, cutoff: 520, cutoffTo: 220, attack: 0.004, release: 0.08 }); } };
  const tick = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = 0; t < t1 - 0.02; t += b / 4, i++) hiss(ctx, music, { t, dur: 0.02, gain: (i % 4 === 2 ? 0.03 : 0.012) * g, type: "highpass", freq: 6000 }); };
  const drone = (t0, t1, g = 1) => { for (let t = Math.floor(t0 / (b * 4)) * b * 4; t < t1; t += b * 4) { const c = chordAt(t + 0.01), a = Math.max(t, t0), e = Math.min(t + b * 4, t1); if (e - a < 0.1) continue;
      pad(ctx, music, a, e - a, QUAL[c].map((q) => ROOT[c] + 24 + q).concat([ROOT[c] + 12]), { gain: 0.016 * g, cutoff: 900, attack: 0.3, release: 0.4 }); } };
  const BOX = [74, 77, 81, 79, 77, 76, 74, 73];
  const musicBox = (t0, t1, g = 1) => { let i = 0; for (let t = Math.ceil(t0 / b) * b; t < t1 - 0.1; t += b, i++) { tone(ctx, music, { t, dur: 1.2, freq: mtof(BOX[i % 8] + 12), type: "sine", gain: 0.022 * g, attack: 0.002, release: 1.1 }); tone(ctx, music, { t, dur: 0.6, freq: mtof(BOX[i % 8] + 24) * 1.003, type: "sine", gain: 0.006 * g, attack: 0.002, release: 0.5 }); } };
  const cue = (t0, t1, g = 1, box = false) => { pulse(t0, t1, g); drone(t0, t1, g); tick(t0, t1, g); if (box) musicBox(t0, t1, g); };
  const hit = (t, g = 1) => { kick(ctx, music, t, 0.4 * g); [38, 45, 50, 53].forEach((m, i) => tone(ctx, music, { t: t + i * 0.008, dur: 0.6, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 1800, attack: 0.004, release: 0.45 })); };

  // ---------------------------------------------------------------- the storm and the motel
  const rain = (t0, t1, g = 1) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.05 * g, type: "bandpass", freq: 3800, q: 0.4, attack: 0.2, release: 0.2 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.03 * g, type: "lowpass", freq: 700, attack: 0.2, release: 0.2 });
    for (let t = t0; t < t1; t += 0.05 + rnd() * 0.07) click(ctx, sfx, t, 0.012 * g * (0.4 + rnd())); };
  const thunder = (t, g = 1, near = true) => { if (near) { hiss(ctx, sfx, { t, dur: 0.25, gain: 0.18 * g, type: "highpass", freq: 1800 }); click(ctx, sfx, t, 0.3 * g); }
    hiss(ctx, big, { t: t + (near ? 0.03 : 0.4), dur: 2.4, gain: 0.22 * g, type: "lowpass", freq: 260, freqTo: 70, attack: 0.04, release: 1.8 }); tone(ctx, big, { t: t + 0.05, dur: 1.8, freq: 48, glideTo: 30, gain: 0.25 * g, release: 1.6 }); };
  // the game's sting: a cluster of saws (207, 220, 293, 311), a high noise burst, a falling squeal, a low boom
  const sting = (t, g = 1) => { [207, 220, 293, 311].forEach((f, i) => tone(ctx, sfx, { t, dur: 1.1, freq: f, glideTo: f * 0.97, type: "sawtooth", gain: 0.05 * g, cutoff: 4200, attack: 0.004, release: 0.9, pan: (i - 1.5) * 0.3 }));
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.2 * g, type: "highpass", freq: 3000, release: 0.4 }); tone(ctx, sfx, { t, dur: 0.9, freq: 2400, glideTo: 500, type: "sawtooth", gain: 0.03 * g, cutoff: 5000, release: 0.6 }); impact(ctx, big, t, 0.45 * g); };
  const bang = (t, g = 1) => { tone(ctx, big, { t, dur: 0.5, freq: 48, glideTo: 36, gain: 0.5 * g, release: 0.45 }); hiss(ctx, sfx, { t, dur: 0.35, gain: 0.2 * g, type: "lowpass", freq: 1400, freqTo: 300, release: 0.3 });
    [180, 263, 397].forEach((f) => tone(ctx, sfx, { t, dur: 0.6, freq: f, type: "square", gain: 0.012 * g, cutoff: 1800, release: 0.5 })); };
  const shutterDown = (t, d = 0.22) => { for (let x = t; x < t + d; x += 0.022) click(ctx, sfx, x, 0.14); hiss(ctx, sfx, { t, dur: d, gain: 0.1, freq: 2200, freqTo: 900, q: 0.8 }); bang(t + d, 0.8); };
  const press = (t) => { click(ctx, sfx, t, 0.3); tone(ctx, sfx, { t, dur: 0.06, freq: 220, type: "square", gain: 0.04, release: 0.04 }); };
  const bell = (t, g = 1) => [1568, 3140, 2093].forEach((f, i) => tone(ctx, sfx, { t, dur: 1.2, freq: f, type: "sine", gain: [0.05, 0.015, 0.02][i] * g, attack: 0.002, release: 1.1 }));
  const keys = (t, g = 1) => { for (let i = 0; i < 7; i++) tone(ctx, sfx, { t: t + i * 0.035 + rnd() * 0.02, dur: 0.25, freq: 3000 + rnd() * 2500, type: "sine", gain: 0.012 * g, attack: 0.001, release: 0.22 }); };
  const ring = (t, n = 1) => { for (let k = 0; k < n; k++) { const t0 = t + k * 1.0; for (const d of [0, 0.42]) for (let x = t0 + d; x < t0 + d + 0.36; x += 1 / 22) { tone(ctx, sfx, { t: x, dur: 1 / 44, freq: 440, type: "square", gain: 0.025, release: 0.01 }); tone(ctx, sfx, { t: x, dur: 1 / 44, freq: 483, type: "square", gain: 0.02, release: 0.01 }); } } };
  const breaker = (t) => { click(ctx, sfx, t, 0.5); tone(ctx, sfx, { t, dur: 0.12, freq: 140, glideTo: 70, type: "square", gain: 0.08, cutoff: 900, release: 0.1 }); tone(ctx, sfx, { t: t + 0.02, dur: 0.5, freq: 60, glideTo: 30, type: "sawtooth", gain: 0.05, cutoff: 300, release: 0.4 }); };
  const howl = (t, g = 1) => { tone(ctx, sfx, { t, dur: 1.6, freq: 310, glideTo: 80, type: "sawtooth", gain: 0.045 * g, cutoff: 1400, cutoffTo: 300, attack: 0.08, release: 0.8, vibrato: 7, vibratoDepth: 18 }); tone(ctx, sfx, { t: t + 0.05, dur: 1.5, freq: 460, glideTo: 120, type: "sawtooth", gain: 0.03 * g, cutoff: 1600, cutoffTo: 300, attack: 0.08, release: 0.8, vibrato: 5.5, vibratoDepth: 22 }); groan(ctx, big, t, 1.4, 0.25 * g); };
  const lampClick = (t) => { click(ctx, sfx, t, 0.35); tone(ctx, sfx, { t, dur: 0.05, freq: 1500, type: "square", gain: 0.03, release: 0.03 }); tone(ctx, sfx, { t: t + 0.02, dur: 1.5, freq: 120, type: "sawtooth", gain: 0.006, cutoff: 600, attack: 0.05, release: 0.5 }); };
  const tapeRewind = (t, d) => { for (let x = t; x < t + d; x += 0.06) tone(ctx, sfx, { t: x, dur: 0.06, freq: 900 + (x - t) / d * 1400, glideTo: 1400 + (x - t) / d * 1400, type: "sine", gain: 0.018, release: 0.04 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3000, q: 0.5 }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(62), glideTo: mtof(38), type: "sawtooth", gain: 0.05, cutoff: 1500, attack: 0.002, release: 0.1 });
  const whisper = (t, d, g = 1) => { for (let x = t; x < t + d; x += 0.09 + rnd() * 0.08) hiss(ctx, sfx, { t: x, dur: 0.08 + rnd() * 0.1, gain: 0.03 * g, freq: 2000 + rnd() * 2500, q: 4, attack: 0.02, release: 0.05, pan: rnd() * 1.6 - 0.8 }); };
  const static_ = (t, d, g = 1) => hiss(ctx, sfx, { t, dur: d, gain: 0.05 * g, type: "highpass", freq: 2500, attack: 0.01, release: 0.05 });

  // rain over the whole night (lower inside), gone at sunrise; back for night ten
  const dawn = S("dawn"), mgr = S("manager"), cta = S("cta"), mOn = wordT("s20", /^on$/i);
  rain(0, dawn.t0 + 0.2, 1); rain(mOn - 0.1, cta.t0 + 0.3, 1);

  // ===== cold open: the pulse, the man at the glass; the freeze is a thunderclap, then just a low hum and the rain
  { const s = S("hook"), fz = s.t0 + s.L("h2") + 0.05; cue(s.t0, fz - 0.1, 1); riser(ctx, music, s.t0 + 0.5, fz - s.t0 - 0.5, 0.05); heartbeat(ctx, sfx, s.t0 + 0.4, 0.3); heartbeat(ctx, sfx, s.t0 + 1.1, 0.3);
    thunder(fz - 0.02, 1.2); hit(fz, 1.1); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(26), type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.05, release: 0.3 }); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); tapeRewind(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.04); }
  // ===== the motel: the theme with the music box; the neon buzz; lightning on "human"
  { const s = S("motel"), hu = wordT("s1", /^human/i); cue(s.t0, s.t1, 0.9, true); tone(ctx, sfx, { t: s.t0, dur: s.dur * 0.6, freq: 120, type: "sawtooth", gain: 0.008, cutoff: 1500, attack: 0.1, release: 0.4 }); thunder(hu - 0.15, 0.9); hit(hu - 0.15, 0.8); }
  { const t0 = S("teddy").t0, t1 = S("shut1").t0; cue(t0, t1, 0.75, true); }
  { const s = S("teddy"); heartbeat(ctx, sfx, s.t0 + 0.3, 0.25); }
  { const s = S("book"), na = wordT("s4", /^name/i); bell(s.t0 + 0.1, 1); whoosh(ctx, sfx, na - 0.12, 0.25, 0.15); thunder(s.t0 + 0.5, 0.35, false); }
  // ===== it wasn't: the music cuts out on the stamp; the shutter; the face splitting; three bangs on the metal (scare 1)
  { const s = S("shut1"), pu = wordT("s5", /^pull/i), st = wordT("s5", /^shutter/i) + 0.05; tapeStop(s.t0, 0.3); bang(s.t0 + 0.05, 0.5); press(st - 0.15);
    sting(st - 0.12, 1); shutterDown(st, 0.22); [0.5, 0.85, 1.15].forEach((d) => bang(st + d, 1)); groan(ctx, big, st + 0.3, 1.4, 0.2); }
  // ===== night two: the pulse back, lighter; the ID sliding; the count, a click per finger
  { const t0 = S("id").t0, t1 = S("six").t0; cue(t0, t1, 0.7, true); bell(t0 + 0.12, 0.8); const s = S("id"), idw = wordT("s6", /^ID/i); hiss(ctx, sfx, { t: idw - 0.3, dur: 0.9, gain: 0.03, freq: 1800, q: 1.2, attack: 0.2, release: 0.3 }); }
  { [/^one/i, /^two/i, /^three/i, /^four/i, /^five/i].forEach((re, i) => tone(ctx, sfx, { t: wordT("s7", re), dur: 0.15, freq: 600 + i * 90, type: "triangle", gain: 0.035, release: 0.12 })); }
  // ===== six: silence (only the rain and a faint wet creak of the finger), then the sting (scare 2)
  { const s = S("six"), sx = wordT("s7b", /^six/i); tone(ctx, sfx, { t: s.t0 + 0.1, dur: sx - s.t0 - 0.15, freq: 70, glideTo: 95, type: "sawtooth", gain: 0.01, cutoff: 300, attack: 0.2, release: 0.1 }); for (let t = s.t0 + 0.2; t < sx - 0.1; t += 0.12) click(ctx, sfx, t, 0.02);
    sting(sx - 0.03, 1.1); groan(ctx, big, sx + 0.1, 1.2, 0.2); }
  // ===== night three: the lamp clicks on; the pulse low and slow
  { const s = S("lamp"), la = wordT("s8", /^lamp/i); cue(s.t0, s.t1, 0.6, true); bell(s.t0 + 0.1, 0.7); lampClick(la - 0.05); whoosh(ctx, sfx, la + 0.1, 0.3, 0.15); }
  // ===== she didn't: silence while we push in on the empty bricks; then she's at the glass (scare 3)
  { const s = S("noshadow"), jump = wordT("s9", /^didn/i) + 0.42; tone(ctx, music, { t: s.t0, dur: jump - s.t0, freq: mtof(26), type: "sine", gain: 0.05, attack: 0.5, release: 0.1 }); whisper(s.t0 + 0.3, jump - s.t0 - 0.4, 0.6);
    sting(jump, 1.1); thunder(jump, 0.8); tone(ctx, sfx, { t: jump + 0.1, dur: s.t1 - jump, freq: 1900, glideTo: 1960, type: "sine", gain: 0.008, attack: 0.3, release: 0.3 }); }
  // ===== night four: the question, the answer, the stare; then the key handed over (the jingle)
  { const t0 = S("blink").t0, t1 = S("call").t0; cue(t0, t1, 0.7, true); bell(t0 + 0.1, 0.7); const re = wordT("s10", /^real/i); hit(re - 0.1, 0.6); const gv = wordT("s11", /^gave/i); press(gv - 0.15); keys(gv + 0.05, 1.2); hiss(ctx, sfx, { t: gv, dur: 0.5, gain: 0.03, freq: 1800, q: 1.2 }); }
  // ===== later: the room phones the desk (the game's ring), a wrong voice under the words; cut the power, the howl (scare 4)
  { const s = S("call"); tapeStop(s.t0, 0.3); ring(s.t0 + 0.05, 2); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(27), type: "sawtooth", gain: 0.03, cutoff: 260, attack: 0.1, release: 0.2 }); const ro = wordT("s12", /^room/i); static_(ro + 0.4, s.t1 - ro - 0.4, 0.5);
    tone(ctx, sfx, { t: ro + 0.4, dur: s.t1 - ro - 0.3, freq: 90, glideTo: 70, type: "sawtooth", gain: 0.02, cutoff: 500, vibrato: 4, vibratoDepth: 10, attack: 0.1, release: 0.2 }); }
  { const s = S("cut"), cu = wordT("s13", /^cut/i); riser(ctx, music, s.t0, cu - s.t0, 0.05); breaker(cu); hit(cu, 0.9); const dk = cu + 0.35 + 0.12; tone(ctx, sfx, { t: dk - 0.1, dur: 0.12, freq: 60, type: "sawtooth", gain: 0.03, release: 0.05 }); sting(dk + 0.03, 0.8); howl(dk + 0.1, 1.2); }
  // ===== night five: the checks tick, the cue bigger (each a chime); the smile; the slow reach with the heartbeat
  { const t0 = S("last").t0, t1 = S("smile").t0; cue(t0, t1, 0.9, true); bell(t0 + 0.08, 0.9); [/^book/i, /^ID/i, /^fingers/i, /^shadow/i].forEach((re, i) => tone(ctx, sfx, { t: wordT("s14", re), dur: 0.2, freq: mtof(74 + [0, 3, 7, 12][i]), type: "square", gain: 0.03, cutoff: 3000, release: 0.15 })); }
  { const s = S("smile"); tapeStop(s.t0, 0.4); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(50), glideTo: mtof(51), type: "sine", gain: 0.03, attack: 0.3, release: 0.1 }); musicBox(s.t0, s.t1, 0.7); tone(ctx, sfx, { t: s.t0 + 0.1, dur: s.dur, freq: 3200, glideTo: 3350, type: "sine", gain: 0.005, attack: 0.5 }); }
  { const s = S("reach"), tvw = wordT("s16", /^TV/i); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(26), type: "sawtooth", gain: 0.045, cutoff: 240, attack: 0.2, release: 0.2 }); for (let t = s.t0 + 0.1; t < s.t1; t += 0.72) heartbeat(ctx, sfx, t, 0.4);
    static_(tvw - 0.3, 0.35, 0.5); hit(tvw, 0.7); }
  { const s = S("tv"), ra = wordT("s17", /^raincoat/i); static_(s.t0, 0.15, 0.6); for (let x = s.t0; x < ra; x += 0.5) tone(ctx, sfx, { t: x, dur: 0.25, freq: 880, type: "square", gain: 0.012, release: 0.05 });
    riser(ctx, music, s.t0, s.dur + 0.3, 0.07); whoosh(ctx, sfx, ra - 0.2, 0.25, 0.2); for (let t = s.t0 + 0.1; t < s.t1; t += 0.45) heartbeat(ctx, sfx, t, 0.45); tone(ctx, music, { t: ra, dur: s.t1 - ra, freq: mtof(38), glideTo: mtof(50), type: "sawtooth", gain: 0.03, cutoff: 900, attack: 0.1 }); }
  // ===== SHUTTER: the lunge, the sting, the slam, four bangs (scare 5)
  { const s = S("shutter"), st = wordT("s18", /^shutter/i) + 0.05; press(st - 0.12); sting(st - 0.15, 1.3); shutterDown(st, 0.2); hit(st + 0.2, 1.2); [0.45, 0.7, 0.95, 1.25].forEach((d) => bang(st + d, 1.1)); howl(st + 0.4, 0.7); }
  // ===== sunrise: birds, a warm chord; the music box in a major key
  { const s = S("dawn"); pad(ctx, music, s.t0, s.dur + 0.4, [50, 57, 62, 66, 69], { gain: 0.03, cutoff: 2000, attack: 0.3, release: 0.6, type: "triangle" }); chime(ctx, sfx, s.t0 + 0.5, 0.06);
    for (let i = 0; i < 8; i++) { const t = s.t0 + 0.3 + rnd() * (s.dur - 0.4), f = 2600 + rnd() * 1200; tone(ctx, sfx, { t, dur: 0.12, freq: f, glideTo: f * 1.3, type: "sine", gain: 0.02, release: 0.08 }); tone(ctx, sfx, { t: t + 0.13, dur: 0.1, freq: f * 1.1, glideTo: f * 0.9, type: "sine", gain: 0.015, release: 0.07 }); } }
  // ===== the manager: the warm chord curdles; night ten (thunder, the theme, footsteps); at the window: silence, then the sting (scare 6)
  { const s = S("manager"), wi = wordT("s20", /^window/i); tone(ctx, music, { t: s.t0, dur: mOn - s.t0, freq: mtof(50), glideTo: mtof(49), type: "sine", gain: 0.035, attack: 0.1, release: 0.2 }); ring(s.t0 + 0.2, 1);
    thunder(mOn - 0.05, 1); hit(mOn, 0.9); cue(mOn, wi - 0.35, 0.8, true); for (let t = mOn + 0.1, i = 0; t < wi - 0.3; t += 0.31, i++) step(ctx, sfx, t, 0.1 * (0.5 + 0.5 * i / 6), true);
    sting(wi - 0.05, 1.3); thunder(wi - 0.05, 0.9); braam(ctx, big, wi, 38, 0.14); }
  // ===== end card: the theme once more, cleaner
  { const s = S("cta"); cue(s.t0, dur - 0.4, 0.8, true); hit(s.t0 + 0.05, 0.9); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
