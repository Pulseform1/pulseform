// LAST LIGHT: ROOM NINE's tense synth cue (a ticking low pulse, a detuned pad, a music-box line up high), now in E minor,
// with crickets and a night wind over the woods, and the game's own sounds re-made: the wave horn, the build thunk, the
// Spark Spire's zap, the Frost Bell, the pop and the coin of a kill, the hit on the Lantern (the leak), the Night
// Mother's roar, the Flare (a rising whistle and a bright boom), the storm zap, the clear chime. Every scare is set up
// with a drop to near-silence (only the crickets, then not even them), then the sting.
import { mtof, rnd, tone, hiss, pad, kick, impact, whoosh, riser, braam, chime, click, heartbeat, groan, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id), Ln = (id) => line(id), End = (id) => Ln(id).t + Ln(id).edur;
  const BPM = 100, b = 60 / BPM;

  // ---------------------------------------------------------------- the cue (E minor: Em, C, D, Bm)
  const ROOT = [40, 36, 38, 35], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 3, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pulse = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st; t < t1 - 0.04; t += b / 2) { const c = chordAt(t);
      tone(ctx, music, { t, dur: b * 0.35, freq: mtof(ROOT[c]), type: "sawtooth", gain: 0.05 * g, cutoff: 560, cutoffTo: 220, attack: 0.004, release: 0.08 }); } };
  const tick = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = 0; t < t1 - 0.02; t += b / 4, i++) hiss(ctx, music, { t, dur: 0.02, gain: (i % 4 === 2 ? 0.03 : 0.012) * g, type: "highpass", freq: 6000 }); };
  const drone = (t0, t1, g = 1) => { for (let t = Math.floor(t0 / (b * 4)) * b * 4; t < t1; t += b * 4) { const c = chordAt(t + 0.01), a = Math.max(t, t0), e = Math.min(t + b * 4, t1); if (e - a < 0.1) continue;
      pad(ctx, music, a, e - a, QUAL[c].map((q) => ROOT[c] + 24 + q).concat([ROOT[c] + 12]), { gain: 0.016 * g, cutoff: 950, attack: 0.3, release: 0.4 }); } };
  const BOX = [76, 79, 83, 81, 79, 78, 76, 74];
  const musicBox = (t0, t1, g = 1) => { let i = 0; for (let t = Math.ceil(t0 / b) * b; t < t1 - 0.1; t += b, i++) { tone(ctx, music, { t, dur: 1.2, freq: mtof(BOX[i % 8] + 12), type: "sine", gain: 0.02 * g, attack: 0.002, release: 1.1 }); tone(ctx, music, { t, dur: 0.6, freq: mtof(BOX[i % 8] + 24) * 1.003, type: "sine", gain: 0.006 * g, attack: 0.002, release: 0.5 }); } };
  const drums = (t0, t1, g = 1) => { for (let t = Math.ceil(t0 / b) * b, i = 0; t < t1 - 0.05; t += b, i++) { if (i % 2 === 0) kick(ctx, music, t, 0.28 * g); else hiss(ctx, music, { t, dur: 0.12, gain: 0.06 * g, freq: 1800, q: 0.8 }); } };
  const cue = (t0, t1, g = 1, box = false, dr = false) => { if (t1 - t0 < 0.1) return; pulse(t0, t1, g); drone(t0, t1, g); tick(t0, t1, g); if (box) musicBox(t0, t1, g); if (dr) drums(t0, t1, g); };
  const hit = (t, g = 1) => { kick(ctx, music, t, 0.4 * g); [40, 47, 52, 55].forEach((m, i) => tone(ctx, music, { t: t + i * 0.008, dur: 0.6, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 1800, attack: 0.004, release: 0.45 })); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(64), glideTo: mtof(40), type: "sawtooth", gain: 0.05, cutoff: 1500, attack: 0.002, release: 0.1 });
  const tapeRewind = (t, d) => { for (let x = t; x < t + d; x += 0.06) tone(ctx, sfx, { t: x, dur: 0.06, freq: 900 + (x - t) / d * 1400, glideTo: 1400 + (x - t) / d * 1400, type: "sine", gain: 0.018, release: 0.04 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3000, q: 0.5 }); };

  // ---------------------------------------------------------------- the night and the game's sounds
  const crickets = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.42 + rnd() * 0.3) { const f = 4300 + rnd() * 500, p = rnd() * 1.2 - 0.6; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.05, dur: 0.03, freq: f, type: "sine", gain: 0.008 * g, attack: 0.004, release: 0.02, pan: p }); } };
  const wind = (t0, t1, g = 1) => hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.025 * g, type: "bandpass", freq: 500, freqTo: 900, q: 0.6, attack: 0.5, release: 0.5 });
  const sting = (t, g = 1) => { [207, 220, 293, 311].forEach((f, i) => tone(ctx, sfx, { t, dur: 1.1, freq: f * 1.06, glideTo: f * 1.02, type: "sawtooth", gain: 0.05 * g, cutoff: 4200, attack: 0.004, release: 0.9, pan: (i - 1.5) * 0.3 }));
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.2 * g, type: "highpass", freq: 3000, release: 0.4 }); tone(ctx, sfx, { t, dur: 0.9, freq: 2600, glideTo: 520, type: "sawtooth", gain: 0.03 * g, cutoff: 5000, release: 0.6 }); impact(ctx, big, t, 0.45 * g); };
  const horn = (t, g = 1) => { [52, 59, 64].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.02, dur: 0.9, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 1300, attack: 0.06, release: 0.5 })); };
  const build = (t) => { tone(ctx, sfx, { t, dur: 0.25, freq: 110, glideTo: 60, type: "sine", gain: 0.3, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.08, type: "lowpass", freq: 900, release: 0.2 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.3, freq: mtof(76), glideTo: mtof(83), type: "triangle", gain: 0.03, release: 0.2 }); };
  const zap = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.1, freq: 1800, glideTo: 600, type: "square", gain: 0.025 * g, cutoff: 6000, release: 0.06 }); hiss(ctx, sfx, { t, dur: 0.06, gain: 0.05 * g, type: "highpass", freq: 4000 }); };
  const zaps = (t0, t1, rate, g = 1) => { for (let t = t0; t < t1; t += rate) zap(t, g); };
  const storm = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.2, gain: 0.12 * g, type: "highpass", freq: 2200, release: 0.15 }); tone(ctx, sfx, { t, dur: 0.2, freq: 140, glideTo: 60, type: "sawtooth", gain: 0.05 * g, cutoff: 2400, release: 0.15 }); click(ctx, sfx, t, 0.15 * g); };
  const bell = (t, g = 1) => [1047, 2093, 2637, 1568].forEach((f, i) => tone(ctx, sfx, { t, dur: 1.4, freq: f, type: "sine", gain: [0.05, 0.02, 0.012, 0.02][i] * g, attack: 0.002, release: 1.3 }));
  const pop = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 420, glideTo: 120, type: "sine", gain: 0.12 * g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.1, gain: 0.06 * g, freq: 1500, q: 0.8 }); };
  const coin = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.08, freq: mtof(88), type: "square", gain: 0.02 * g, cutoff: 5000, release: 0.05 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.25, freq: mtof(95), type: "square", gain: 0.02 * g, cutoff: 5000, release: 0.2 }); };
  const leak = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.6, freq: 300, glideTo: 70, type: "sawtooth", gain: 0.05 * g, cutoff: 1200, cutoffTo: 200, release: 0.4 }); tone(ctx, big, { t, dur: 0.5, freq: 55, glideTo: 35, gain: 0.3 * g, release: 0.4 }); hiss(ctx, sfx, { t, dur: 0.5, gain: 0.06 * g, freq: 900, freqTo: 200, q: 1 }); };
  const roar = (t, g = 1) => { groan(ctx, big, t, 1.8, 0.35 * g); [98, 131, 147].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.03, dur: 1.4, freq: f, glideTo: f * 0.6, type: "sawtooth", gain: 0.04 * g, cutoff: 900, cutoffTo: 300, attack: 0.08, release: 0.8, vibrato: 6, vibratoDepth: 14 })); hiss(ctx, sfx, { t, dur: 1.2, gain: 0.07 * g, type: "lowpass", freq: 700, attack: 0.1, release: 0.8 }); };
  const flareUp = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 900, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.05, release: 0.05 }); whoosh(ctx, sfx, t, d, 0.12); };
  const flareBoom = (t, g = 1) => { impact(ctx, big, t, 0.5 * g); hiss(ctx, sfx, { t, dur: 0.8, gain: 0.25 * g, freq: 2600, freqTo: 600, q: 0.5, release: 0.6 }); chime(ctx, sfx, t + 0.02, 0.05 * g); kick(ctx, sfx, t, 0.5 * g); };
  const press = (t) => { click(ctx, sfx, t, 0.35); tone(ctx, sfx, { t, dur: 0.06, freq: 330, type: "square", gain: 0.04, release: 0.04 }); };
  const beep = (t, hi = false) => { tone(ctx, sfx, { t, dur: 0.12, freq: hi ? 1320 : 880, type: "square", gain: 0.025, cutoff: 4000, release: 0.08 }); };
  const quake = (t0, d, g = 1) => { tone(ctx, big, { t: t0, dur: d, freq: 34, type: "sawtooth", gain: 0.12 * g, cutoff: 120, attack: d * 0.5, release: 0.3 }); for (let x = t0 + 0.2; x < t0 + d; x += 0.55) tone(ctx, big, { t: x, dur: 0.4, freq: 50, glideTo: 32, gain: 0.25 * g * (x - t0) / d, release: 0.3 }); };
  const flicker = (t, d) => { for (let x = t; x < t + d; x += 0.07 + rnd() * 0.08) hiss(ctx, sfx, { t: x, dur: 0.04, gain: 0.012, freq: 1200 + rnd() * 900, q: 2 }); };

  // the night over everything, but not the stings' silences; morning birds at dawn
  const eyes = S("eyes"), mother = S("mother"), shades = S("shades"), cnt = S("count"), dawn = S("dawn"), tease = S("tease"), cta = S("cta");
  crickets(0, eyes.t0 + 0.4, 1); crickets(S("frost").t0 + S("frost").lead, mother.t0 + 0.6, 1); crickets(shades.t0 + shades.lead, cnt.t0, 0.8); crickets(S("finish").t0, dawn.t0, 0.6);
  wind(0, dawn.t0, 1); wind(wordT("s17", /^tomorrow/i) - 0.1, cta.t0, 1.4);

  // ===== cold open: the pulse, the flame guttering, a heartbeat; the freeze is a hit, then just a low hum
  { const s = S("hook"), fz = wordT("h2", /^trail/i) + 0.15; cue(s.t0, fz - 0.1, 1, false); riser(ctx, music, s.t0 + 0.4, fz - s.t0 - 0.4, 0.05); flicker(s.t0, fz - s.t0);
    for (let t = s.t0 + 0.3; t < fz; t += 0.6) heartbeat(ctx, sfx, t, 0.3); whoosh(ctx, sfx, Ln("h2").t - 0.15, 0.3, 0.12);
    hit(fz, 1.1); impact(ctx, big, fz, 0.35); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(28), type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.05, release: 0.3 }); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); tapeRewind(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.04); }
  // ===== the Lantern: the theme with the music box; a Gloomling's steps; the hit on "dims"
  { const s = S("keep"), di = wordT("s1", /^dims/i) - 0.12; cue(s.t0, S("spark").t1, 0.85, true); hit(s.t0 + 0.05, 0.7); for (let t = s.t0 + 0.6, i = 0; t < di; t += 0.32, i++) step(ctx, sfx, t, 0.05); leak(di, 1); }
  { const s = S("milo"), dk = wordT("s2", /^dark/i); heartbeat(ctx, sfx, s.t0 + 0.2, 0.25); heartbeat(ctx, sfx, s.t0 + 1.0, 0.3); click(ctx, sfx, dk - 0.1, 0.12); tone(ctx, sfx, { t: dk, dur: 0.6, freq: 3100, glideTo: 3200, type: "sine", gain: 0.008, attack: 0.05, release: 0.3 }); }
  { const s = S("spark"), sp = wordT("s3", /^spark/i) - 0.1, za = wordT("s3", /^zaps/i); horn(s.t0 + 0.02, 1); build(sp); zaps(za - 0.05, za + 0.25, 0.2); pop(za + 0.25); coin(za + 0.3); }
  // ===== the eyes: the music drains away under the line, the crickets stop, a low tone; the sting when they all open (scare 1)
  { const s = S("eyes"), E1 = End("s4"), stT = E1 + 0.55; tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0 + 0.2, dur: stT - s.t0 - 0.2, freq: mtof(28), type: "sine", gain: 0.05, attack: 0.6, release: 0.05 });
    for (let t = s.t0 + 0.4, i = 0; t < E1; t += 0.45, i++) tone(ctx, sfx, { t, dur: 0.3, freq: 2400 + i * 90, glideTo: 2500 + i * 90, type: "sine", gain: 0.006, attack: 0.05, release: 0.2, pan: i % 2 ? 0.5 : -0.5 });
    sting(stT, 1.15); groan(ctx, big, stT + 0.1, 1.2, 0.2); }
  // ===== Skitters (the cue back with drums, a rush of little feet), the Frost Bell ringing twice
  { const s = S("frost"), t0 = s.t0 + s.lead, fb = wordT("s5", /^frost/i), ring = fb + 0.2; cue(t0, S("hulk").t1 - 0.3, 0.85, false, true); horn(t0 + 0.02);
    for (let t = t0 + 0.3; t < ring; t += 0.07) step(ctx, sfx, t, 0.025); build(fb - 0.15); bell(ring, 1); bell(ring + 1.3, 0.8); zaps(ring + 0.3, S("frost").t1, 0.5, 0.7); }
  // ===== the Hulk: heavy steps, tinks off its hide, the slam into the Lantern
  { const s = S("hulk"), hu = wordT("s6", /^hulk/i), br = wordT("s6", /^through/i); horn(s.t0 + 0.02); for (let t = s.t0 + 0.1; t < br; t += 0.55) step(ctx, big, t, 0.18); zaps(s.t0 + 0.1, br, 0.45, 0.6);
    leak(br, 1.4); impact(ctx, big, br, 0.4); hit(br, 1); }
  // ===== the Night Mother: everything drains; the ground shakes; the sting when she steps out; her roar (scare 2)
  { const s = S("mother"), s8 = Ln("s8").t, mo = wordT("s8", /^mother/i) - 0.08; tapeStop(s.t0, 0.5); horn(s.t0 + 0.05, 1.2);
    tone(ctx, music, { t: s.t0 + 0.3, dur: mo - s.t0, freq: mtof(28), glideTo: mtof(27), type: "sawtooth", gain: 0.04, cutoff: 260, attack: 0.5, release: 0.05 }); quake(s8 - 0.9, mo - s8 + 1.0, 1);
    sting(mo, 1.3); braam(ctx, big, mo + 0.05, 40, 0.14); roar(mo + 0.5, 1); for (let t = mo + 0.3; t < s.t1 + 0.9; t += 0.6) step(ctx, big, t, 0.25); }
  // ===== Shades: an unsteady pulse, weak zaps; it turns to look (scare 3)
  { const s = S("shades"), t0 = s.t0 + s.lead, E9 = End("s9"), tu = E9 - 0.75; cue(t0, tu - 0.05, 0.7, true); horn(t0 + 0.02, 0.9); zaps(t0 + 0.25, tu, 0.5, 0.5);
    const ba = wordT("s9", /^barely/i); for (let t = ba - 0.2; t < tu; t += 0.6) storm(t, 0.6); tapeStop(tu - 0.1, 0.3); sting(tu + 0.05, 0.9); }
  // ===== the Beacon: bright, the cue in full; zaps and the storm rod; the pop
  { const s = S("beacon"), bc = wordT("s10", /^beacon/i) - 0.15, li = wordT("s10", /^light/i), hi = wordT("s10", /^hide/i); cue(s.t0, S("flare").t1, 0.9, true, true); build(bc); chime(ctx, sfx, li - 0.05, 0.06);
    zaps(li, hi + 0.35, 0.2, 0.8); for (let t = li; t < hi + 0.35; t += 0.4) storm(t, 0.7); pop(hi + 0.35, 1.3); coin(hi + 0.4); }
  // ===== the Flare: a press, the whistle down, the boom
  { const fl = wordT("s11", /^flare/i) - 0.05; press(fl); flareUp(fl + 0.05, 0.65); flareBoom(fl + 0.7, 1); }
  // ===== back to the final wave: the pulse low, the heartbeat, a beep for each second on the button
  { const s = S("back"); tapeStop(s.t0, 0.4); whoosh(ctx, sfx, s.t0, 0.3, 0.15); tone(ctx, music, { t: s.t0, dur: s.dur + 0.1, freq: mtof(28), type: "sawtooth", gain: 0.04, cutoff: 260, attack: 0.2, release: 0.1 }); flicker(s.t0, s.dur);
    for (let t = s.t0 + 0.2; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.35); }
  // ===== three, two, one: slow motion; the beeps; the heartbeat slowed; silence; on "one", the sting (scare 4)
  { const s = S("count"), ws = [/^three/i, /^two/i, /^one/i].map((re) => wordT("s13", re)); riser(ctx, music, s.t0, s.dur, 0.05); ws.forEach((w, i) => beep(w, i === 2)); for (let t = s.t0; t < ws[2]; t += 0.9) heartbeat(ctx, sfx, t, 0.4);
    sting(ws[2] + 0.12, 1.0); }
  // ===== FLARE: the press, the boom, the theme slams back in
  { const s = S("boom"), fl = wordT("s14", /^flare/i); press(fl); flareUp(fl - 0.05, 0.17); flareBoom(fl + 0.12, 1.3); hit(fl + 0.12, 1.2); }
  { const s = S("finish"), hi = wordT("s15", /^hide/i), fire0 = hi - 0.55, die = hi + 0.18; cue(s.t0, dawn.t0, 1, true, true); zaps(fire0, die, 0.16, 0.9); for (let t = fire0; t < die; t += 0.25) storm(t, 0.8); pop(die, 1.6); coin(die + 0.05); chime(ctx, sfx, die + 0.1, 0.08); }
  // ===== dawn: birds, a warm major chord, the music box in E major
  { const s = S("dawn"); pad(ctx, music, s.t0, s.dur + 0.5, [52, 59, 64, 68, 71], { gain: 0.03, cutoff: 2200, attack: 0.3, release: 0.6, type: "triangle" }); chime(ctx, sfx, s.t0 + 0.15, 0.08);
    for (let i = 0; i < 5; i++) bird(ctx, sfx, s.t0 + 0.3 + i * 0.45, 0.025); }
  // ===== the tease: the warm chord, a lullaby; then the cold, the wind, silence, the sting (scare 5)
  { const s = S("tease"), to = wordT("s17", /^tomorrow/i) - 0.1, stT = Math.max(wordT("s17", /^two/i) + 0.3, End("s17") - 0.6); pad(ctx, music, s.t0, to - s.t0, [52, 59, 64, 68], { gain: 0.022, cutoff: 1800, attack: 0.1, release: 0.3, type: "triangle" }); musicBox(s.t0, to, 0.6);
    tone(ctx, music, { t: to, dur: stT - to, freq: mtof(28), glideTo: mtof(27), type: "sine", gain: 0.05, attack: 0.3, release: 0.05 }); tone(ctx, sfx, { t: to + 0.2, dur: stT - to - 0.2, freq: 2900, glideTo: 3050, type: "sine", gain: 0.006, attack: 0.4 });
    sting(stT, 1.25); braam(ctx, big, stT + 0.02, 40, 0.12); }
  // ===== end card: the theme once more, cleaner
  { const s = S("cta"); cue(s.t0, dur - 0.4, 0.8, true); hit(s.t0 + 0.05, 0.9); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
