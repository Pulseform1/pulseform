// Keep It Lit: the night forest (wind, a few crickets), the lantern's flame fluttering; it dies with a puff, silence, and
// flares back with a scream. The game: slow bells, a falling tone each time the light dims, a low brass hit when the
// night wins. Jay's room: the PC's hum and a thunk when the power dies, then silence. The flashlight's click; heartbeat;
// a sting when the beam finds it. The flicker (clicks; closer; at his face). Footsteps on the stairs; the phone's dying
// chirp. Breathing in the dark. A match: the scratch, the flare... its face; the breath that blows it out. The lantern
// lit all night: a low choir. Then the dark again, and something coming out of it.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, click, screech, buzz, step, bird, chime } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);
  const night = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.02 * g, type: "lowpass", freq: 500, attack: 0.5, release: 0.5 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.008 * g, freq: 300, freqTo: 600, q: 0.5, attack: 1, release: 0.5 });
    for (let t = t0 + 0.4; t < t1 - 0.2; t += 0.7 + rnd() * 1.4) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.06, dur: 0.04, freq: 4300 + rnd() * 300, gain: 0.003 * g, release: 0.03, pan: rnd() * 1.4 - 0.7 }); };   // crickets
  const flame = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.012 * g, type: "lowpass", freq: 900, attack: 0.2, release: 0.2 }); for (let t = t0; t < t1; t += 0.08 + rnd() * 0.25) click(ctx, sfx, t, 0.012 * g); };
  const room = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.006 * g, type: "lowpass", freq: 400, attack: 0.3, release: 0.3 }); };
  const drone = (t0, t1, g = 1, root = 26) => { if (t1 - t0 < 0.3) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 7], { gain: 0.04 * g, cutoff: 260, attack: 1.2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62), gain: 0.003 * g, attack: 2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62) * 1.006, gain: 0.003 * g, attack: 2, release: 1 }); };
  const breath = (t, d, g = 1, pan = 0) => hiss(ctx, sfx, { t, dur: d, gain: 0.03 * g, type: "bandpass", freq: 650, freqTo: 420, q: 1.3, attack: d * 0.4, release: d * 0.5, pan });
  const scream = (t, { g = 1.2, rate = 1, sub = 28 } = {}) => { if (has("scream")) sample("scream", t, { gain: g, bus: big, rate }); braam(ctx, big, t, sub, 0.42); impact(ctx, big, t, 0.9); screech(ctx, sfx, t, 0.9, 0.14); hiss(ctx, big, { t, dur: 0.6, gain: 0.2, type: "bandpass", freq: 2500, q: 0.5 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.5 * g); screech(ctx, sfx, t, 0.6, 0.08 * g); tone(ctx, big, { t, dur: 1.6, freq: 41, gain: 0.14 * g, release: 1.4 }); };
  const flick = (t) => { click(ctx, sfx, t, 0.08); tone(ctx, sfx, { t, dur: 0.03, freq: 2200, type: "square", gain: 0.01, cutoff: 5000, release: 0.02 }); };

  // ===== hook: the lantern in the dark; it flutters, dies (puff); silence; flares back, and one is at the lens
  const T_OUT = Math.min(2.4, wordT("h01", /^out/i) - 0.05), T_BACK = Math.min(2.8, T_OUT + 0.38);
  night(0, T_OUT, 1); flame(0, T_OUT, 1.4); tone(ctx, music, { t: 0.2, dur: T_OUT - 0.2, freq: mtof(94), glideTo: mtof(97), gain: 0.005, attack: 1.2, release: 0.04 });
  for (let t = 0.8; t < T_OUT; t += 0.5) breath(t, 0.45, 0.6, rnd() - 0.5);
  hiss(ctx, sfx, { t: T_OUT, dur: 0.25, gain: 0.08, type: "lowpass", freq: 700, freqTo: 200, release: 0.2 });   // the flame goes out
  hiss(ctx, big, { t: T_BACK - 0.02, dur: 0.4, gain: 0.12, type: "lowpass", freq: 1500, freqTo: 400 }); scream(T_BACK, { g: 1.3 });
  // ===== the game: bells, the towers, a falling tone as the light dims; the night wins
  { const g = shot("game"), g0 = g.t0 + g.lead, you = wordT("n01", /^you/i) - 0.1, reach = wordT("n02", /^reaches/i), goes = wordT("n03", /^out/i), wins = wordT("n03", /^wins/i) - 0.35;
    room(g0, you, 1); hiss(ctx, sfx, { t: g0, dur: you - g0, gain: 0.004, type: "highpass", freq: 6000 });
    [72, 75, 79, 74, 72, 70, 67, 70].forEach((m, i) => { const t = you + i * 0.75; if (t < goes) tone(ctx, music, { t, dur: 2.2, freq: mtof(m), type: "triangle", gain: 0.022, attack: 0.004, release: 2 }); });
    night(you, goes, 0.7); for (let t = you + 0.5; t < goes; t += 0.45 + rnd() * 0.5) tone(ctx, sfx, { t, dur: 0.12, freq: 1800 + rnd() * 900, glideTo: 600, type: "square", gain: 0.006, cutoff: 4000, release: 0.1 });   // towers zapping
    for (let i = 0; i < 4; i++) { const t = reach + i * 0.55; if (t < goes) tone(ctx, sfx, { t, dur: 0.6, freq: mtof(64 - i * 3), glideTo: mtof(58 - i * 3), gain: 0.03, release: 0.5 }); }
    hiss(ctx, sfx, { t: goes, dur: 0.3, gain: 0.07, type: "lowpass", freq: 600, freqTo: 180 }); braam(ctx, big, wins, 26, 0.35); impact(ctx, big, wins, 0.4); }
  // ===== the power: the PC humming... thunk. Silence.
  { const p = shot("power"), off = wordT("n04", /^went/i); buzz(ctx, sfx, p.t0, off - p.t0, 0.008); room(p.t0, off, 1.2);
    tone(ctx, big, { t: off, dur: 0.25, freq: 65, glideTo: 40, gain: 0.25, release: 0.2 }); click(ctx, sfx, off, 0.25); tone(ctx, sfx, { t: off, dur: 0.6, freq: 120, glideTo: 30, type: "sawtooth", gain: 0.02, cutoff: 600, release: 0.5 }); }
  // ===== the flashlight: click; the sweep; heartbeat; the corner
  { const f = shot("flash"), some = wordT("n06", /^something/i); click(ctx, sfx, f.t0 + 0.2, 0.2); tone(ctx, sfx, { t: f.t0 + 0.2, dur: 0.04, freq: 1400, type: "square", gain: 0.012, cutoff: 4000, release: 0.03 });
    drone(f.t0, E("flicker") + 0.3, 1, 24); for (let t = f.t0 + 0.8; t < some; t += 0.95) heartbeat(ctx, sfx, t, 0.2); sting(some - 0.05, 1); for (let t = some + 0.6; t < E("flicker"); t += 0.75) heartbeat(ctx, sfx, t, 0.26); }
  // ===== the rule: the beam swings off it (empty), back (there)
  { const r = shot("rule"), off0 = r.t0 + 0.6, off1 = r.t0 + r.L("n08") - 0.9; whoosh(ctx, sfx, off0, 0.5, 0.05, -0.4); whoosh(ctx, sfx, off1 - 0.5, 0.5, 0.05, 0.4); tone(ctx, big, { t: off1, dur: 1.8, freq: 38, gain: 0.13, release: 1.5 });
    for (let t = r.t0 + r.L("n08"); t < E("flicker"); t += 2.6) breath(t, 2.0, 1.1, -0.3); }
  // ===== the flicker: clicks; halfway across the room; at his face
  { const f = shot("flicker"), fl = wordT("n09", /^flickered/i); for (let t = fl; t < f.t1; t += 0.11 + rnd() * 0.1) flick(t); buzz(ctx, sfx, fl, f.t1 - fl, 0.02);
    const r0 = shot("run").t0; flick(r0); flick(r0 + 0.25); sting(r0 + 0.25, 1.1); flick(r0 + 0.6); flick(r0 + 0.95); scream(r0 + 0.95, { g: 1.25, rate: 1.06, sub: 30 }); flick(r0 + 1.5); }
  // ===== the run: footsteps down the stairs, breathing hard; the phone dies (a falling chirp); silence
  { const r = shot("run"), r0 = r.t0 + r.lead, died = wordT("n10", /^died/i); for (let t = r0 + 0.05; t < died; t += 0.21) step(ctx, sfx, t, 0.1, true); for (let t = r0; t < died; t += 0.55) breath(t, 0.4, 1.6);
    [76, 72, 67].forEach((m, i) => tone(ctx, sfx, { t: died + i * 0.12, dur: 0.11, freq: mtof(m), type: "square", gain: 0.02, cutoff: 3000, release: 0.05 })); drone(died + 0.4, E("dark"), 0.7, 23); }
  // ===== the dark: silence... breathing, very close
  { const d = shot("dark"), close = wordT("n11", /^breathing/i); for (let t = d.t0 + 0.8; t < E("dark"); t += 1.1) heartbeat(ctx, sfx, t, 0.28); for (let t = close - 0.6; t < E("match") - 0.5; t += 2.2) breath(t, 1.8, 1.8, 0.7); }
  // ===== the match: scratch, flare... its face beside the flame; then a breath blows it out
  { const st = wordT("n12", /^match/i) + 0.05; hiss(ctx, sfx, { t: st - 0.05, dur: 0.12, gain: 0.12, type: "bandpass", freq: 3000, q: 1.2 }); hiss(ctx, sfx, { t: st + 0.05, dur: 0.5, gain: 0.08, type: "lowpass", freq: 1500, freqTo: 600, attack: 0.02 }); flame(st + 0.1, st + 1.55, 1.2);
    scream(st + 0.55, { g: 1.2, rate: 0.94, sub: 27 }); hiss(ctx, sfx, { t: st + 1.45, dur: 0.35, gain: 0.09, type: "bandpass", freq: 900, freqTo: 500, q: 0.8, attack: 0.06 }); }
  // ===== the lantern, lit all night: the flame; a low choir; and at the edge of the light, them
  { const l = shot("lantern"), l0 = l.t0 + l.lead, v = shot("viewer"); flame(l0, v.t1, 1); night(l0, v.t1, 0.5);
    [36, 39, 43, 44].forEach((m) => { tone(ctx, music, { t: l0, dur: v.t1 - l0, freq: mtof(m), type: "sawtooth", gain: 0.01, cutoff: 700, attack: 2, release: 1 }); hiss(ctx, music, { t: l0, dur: v.t1 - l0, gain: 0.005, freq: mtof(m + 36), q: 12, attack: 2, release: 1 }); });
    for (let t = l0 + (l.t1 - l0) * 0.5; t < v.t1; t += 1.6) breath(t, 1.2, 0.7, rnd() * 1.6 - 0.8); }
  // ===== the viewer: dark; two eyes; it comes out of the dark
  { const m = shot("morning"), m0 = m.t0; tone(ctx, music, { t: m0, dur: 1.5, freq: mtof(96), glideTo: mtof(100), gain: 0.006, attack: 1.2, release: 0.04 }); click(ctx, sfx, m0 + 1.0, 0.05); scream(m0 + 1.5, { g: 1.35, rate: 0.86, sub: 25 }); }
  // ===== morning: birds; the game over; a few piano notes
  { const m = shot("morning"), m1 = m.t0 + m.lead; for (let t = m1 + 0.6; t < m.t1; t += 1.6 + rnd()) bird(ctx, sfx, t, 0.02); pad(ctx, music, m1, m.t1 - m1 + 0.5, [45, 52, 55, 60], { gain: 0.03, cutoff: 700, attack: 1, release: 1, type: "triangle" });
    [64, 62, 60, 59, 57].forEach((n, i) => piano(ctx, music, m1 + 0.8 + i * 1.1, n, 0.032, 3)); tone(ctx, big, { t: wordT("n16", /^wins/i), dur: 2.5, freq: 40, gain: 0.12, release: 2.2 }); }
  // ===== Pulsebox; and one of them, once more
  { const c = shot("cta"); impact(ctx, big, c.t0, 0.22); drone(c.t0, dur, 0.6, 26); [57, 60, 63, 62].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 1.3, m, 0.03, 3)); scream(dur - 0.55, { g: 1.2 }); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
