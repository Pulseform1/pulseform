// THE PING: no music to speak of, only pressure. A sub-bass drone that never quite stops, the muffled hiss of deep water,
// the hull creaking and groaning, the sonar ping (Deep Signal's own: a long 1180 Hz sine with a bright harmonic and a
// click, ringing out in a huge space), the return when a ping finds something, typing ticks on the black-box readout, a
// heartbeat that speeds up, held breaths. Then the real things: a slow scrape along the hull, back to front; flesh
// sliding over the glass; a flare's hiss; a red alarm; and a ping that isn't ours (detuned, flat, wrong). Three hard
// stings (the cold open, the flare, the glass), the last one after a full second and a half of total silence.
import { mtof, rnd, tone, hiss, pad, impact, whoosh, braam, heartbeat, screech, groan, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s])), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const L = (id) => line(id).t, E = (id) => line(id).t + line(id).edur;

  // ---------------------------------------------------------------- sounds
  const ping = (t, g = 1, pan = 0) => { tone(ctx, big, { t, dur: 2.6, freq: 1180, glideTo: 1150, gain: 0.11 * g, attack: 0.004, release: 2.4, pan }); tone(ctx, big, { t, dur: 0.35, freq: 2360, gain: 0.05 * g, attack: 0.003, release: 0.3, pan });
    hiss(ctx, sfx, { t, dur: 0.06, gain: 0.09 * g, type: "highpass", freq: 3000, pan }); tone(ctx, sfx, { t, dur: 1.8, freq: 1180, glideTo: 1160, gain: 0.035 * g, attack: 0.004, release: 1.7, pan }); };
  // its ping: the same sound, a little flat, two voices beating against each other, muffled, with something low under it
  const itPing = (t, g = 1, pan = 0, near = 0) => { for (const [f, k] of [[1108, 1], [1116, 0.8], [554, 0.25 + near * 0.4]]) tone(ctx, big, { t, dur: 3, freq: f, glideTo: f * 0.94, gain: 0.16 * g * k, attack: 0.02, release: 2.8, cutoff: 1800 + near * 3000, pan });
    tone(ctx, big, { t, dur: 2.2, freq: 70, glideTo: 52, type: "sawtooth", gain: 0.06 * g * (0.4 + near), cutoff: 260, attack: 0.05, release: 2, pan }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.04 * g * (0.3 + near), type: "bandpass", freq: 1400, pan }); };
  const ret = (t, g = 1, pan = 0) => { tone(ctx, sfx, { t, dur: 0.9, freq: 520, glideTo: 350, type: "triangle", gain: 0.07 * g, release: 0.8, pan }); tone(ctx, sfx, { t: t + 0.02, dur: 1.1, freq: 250, glideTo: 160, gain: 0.08 * g, release: 1, pan }); };   // the game's return off its body
  const water = (t0, d, g = 1) => { if (d <= 0.05) return; hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, type: "lowpass", freq: 220, attack: Math.min(1, d / 3), release: Math.min(0.8, d / 3) }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.008 * g, type: "bandpass", freq: 700, q: 0.4, attack: 1, release: 0.6 }); };
  const drone = (t0, d, g = 1, up = 0) => { if (d <= 0.1) return; const a = Math.min(2.5, d * 0.4), r = Math.min(1.5, d * 0.3);
    tone(ctx, music, { t: t0, dur: d, freq: 32.7, gain: 0.2 * g, attack: a, release: r }); tone(ctx, music, { t: t0, dur: d, freq: 33.4, gain: 0.14 * g, attack: a, release: r });
    tone(ctx, music, { t: t0, dur: d, freq: 49 + up * 3, type: "triangle", gain: 0.05 * g, attack: a, release: r, cutoff: 200 }); tone(ctx, music, { t: t0, dur: d, freq: 65.4 * (1 + up * 0.03), type: "sawtooth", gain: 0.02 * g, cutoff: 160 + up * 300, cutoffTo: 220 + up * 500, attack: a, release: r }); };
  const creak = (t, g = 1, pan = rnd() * 1.2 - 0.6) => { const f = 70 + rnd() * 70, d = 0.7 + rnd() * 0.9; tone(ctx, sfx, { t, dur: d, freq: f, glideTo: f * (0.7 + rnd() * 0.7), type: "sawtooth", gain: 0.06 * g, cutoff: 500 + rnd() * 300, q: 7, attack: d * 0.3, release: d * 0.6, pan }); };
  const hullGroan = (t, d = 2.4, g = 1) => { groan(ctx, sfx, t, d, 0.28 * g); creak(t + d * 0.3, 0.8 * g); };
  const breath = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 1.1, gain: 0.03 * g, freq: 700, freqTo: 1300, q: 0.8, attack: 0.7, release: 0.35 }); hiss(ctx, sfx, { t: t + 1.25, dur: 1.4, gain: 0.025 * g, freq: 1100, freqTo: 500, q: 0.8, attack: 0.15, release: 1.1 }); };
  const beats = (t0, t1, per0, per1, g0, g1) => { for (let t = t0; t < t1;) { const k = (t - t0) / Math.max(0.01, t1 - t0); heartbeat(ctx, sfx, t, g0 + (g1 - g0) * k); t += per0 + (per1 - per0) * k; } };
  const moan = (t, g = 1, pan = 0) => { const f = 62 + rnd() * 20, d = 3.4; for (const [m, w] of [[1, 1], [1.06, 0.6], [2.01, 0.25]]) tone(ctx, big, { t, dur: d, freq: f * m * 1.2, glideTo: f * m * 0.7, type: "sawtooth", gain: 0.06 * g * w, cutoff: 420, cutoffTo: 180, attack: 0.8, release: 2.2, pan }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.75 * g); braam(ctx, big, t, 26, 0.4 * g); screech(ctx, sfx, t, 1.4, 0.34 * g); hiss(ctx, sfx, { t, dur: 1.3, gain: 0.3 * g, freq: 1100, freqTo: 400, q: 0.6, release: 0.9 });
    tone(ctx, sfx, { t, dur: 1.3, freq: 170, glideTo: 930, type: "sawtooth", gain: 0.12 * g, release: 0.8 }); tone(ctx, sfx, { t, dur: 1.3, freq: 181, glideTo: 871, type: "sawtooth", gain: 0.11 * g, release: 0.8 }); tone(ctx, sfx, { t, dur: 1.8, freq: 88, glideTo: 43, type: "square", gain: 0.14 * g, cutoff: 900, release: 1.4 });
    for (const m of [73, 74, 78, 79]) tone(ctx, sfx, { t, dur: 1.6, freq: mtof(m), type: "sawtooth", gain: 0.035 * g, cutoff: 4200, release: 1.3, detune: rnd() * 40 }); };
  // the creature, close: a wet roar with a shriek riding it (no words, nothing human)
  const roar = (t, d = 1.6, g = 1) => { for (const [f, k] of [[55, 1], [58.3, 0.8], [110, 0.5], [164, 0.3]]) tone(ctx, sfx, { t, dur: d, freq: f * 1.3, glideTo: f * 0.8, type: "sawtooth", gain: 0.09 * g * k, cutoff: 700, cutoffTo: 220, q: 3, attack: 0.04, release: d * 0.7 });
    hiss(ctx, sfx, { t, dur: d, gain: 0.12 * g, freq: 500, freqTo: 180, q: 1.4, attack: 0.05, release: d * 0.7 }); screech(ctx, sfx, t + 0.05, d * 0.8, 0.12 * g); };
  const crackGlass = (t, g = 1) => { for (let k = 0; k < 14; k++) { const x = t + rnd() * 0.12; hiss(ctx, sfx, { t: x, dur: 0.05 + rnd() * 0.08, gain: 0.25 * g, type: "highpass", freq: 2500 + rnd() * 4000 }); click(ctx, sfx, x, 0.3 * g); }
    for (const f of [2950, 4410, 6120]) tone(ctx, sfx, { t, dur: 1.6, freq: f, gain: 0.02 * g, release: 1.5 }); tone(ctx, big, { t, dur: 0.6, freq: 140, glideTo: 50, gain: 0.6 * g, release: 0.5 }); };
  const thud = (t, g = 1) => { tone(ctx, big, { t, dur: 0.9, freq: 62, glideTo: 30, gain: 0.7 * g, attack: 0.003, release: 0.8 }); hiss(ctx, sfx, { t, dur: 0.4, gain: 0.25 * g, type: "lowpass", freq: 700, freqTo: 120, release: 0.3 }); };
  const ticks = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.035 + rnd() * 0.05) { tone(ctx, sfx, { t, dur: 0.018, freq: 2400 + rnd() * 600, type: "square", gain: 0.008 * g, release: 0.012 }); } };
  const logBeeps = (t) => { for (let j = 0; j < 3; j++) tone(ctx, sfx, { t: t + j * 0.13, dur: 0.08, freq: 880, type: "square", gain: 0.03, cutoff: 3000, release: 0.05 }); hiss(ctx, sfx, { t, dur: 0.6, gain: 0.04, freq: 1800, q: 2 }); };
  const alarm = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.6) { tone(ctx, sfx, { t, dur: 0.28, freq: 980, type: "square", gain: 0.05 * g, cutoff: 3500, release: 0.05 }); tone(ctx, sfx, { t: t + 0.3, dur: 0.28, freq: 740, type: "square", gain: 0.045 * g, cutoff: 3000, release: 0.05 }); } };
  const engine = (t0, d, g = 1) => { if (d <= 0.05) return; tone(ctx, sfx, { t: t0, dur: d, freq: 41, type: "sawtooth", gain: 0.05 * g, cutoff: 190, attack: 0.5, release: 0.4 }); tone(ctx, sfx, { t: t0, dur: d, freq: 330, type: "triangle", gain: 0.004 * g, attack: 0.5, release: 0.4 }); };
  const lampHum = (t0, d, g = 1) => { if (d <= 0.05) return; tone(ctx, sfx, { t: t0, dur: d, freq: 120, type: "sawtooth", gain: 0.006 * g, cutoff: 900, attack: 0.2, release: 0.2 }); };
  const scrape = (t0, d, g = 1, p0 = 0.8, p1 = -0.8) => {   // something hard dragged along the hull, moving from p0 to p1
    for (let k = 0; k < 10; k++) { const t = t0 + (k / 10) * d, dd = d / 10 + 0.15, p = p0 + (p1 - p0) * (k / 10), gg = g * (0.6 + 0.4 * Math.sin((k / 9) * Math.PI));
      hiss(ctx, sfx, { t, dur: dd, gain: 0.12 * gg, freq: 600 + rnd() * 900, freqTo: 400 + rnd() * 1200, q: 4, attack: 0.05, release: 0.1, pan: p });
      tone(ctx, sfx, { t, dur: dd, freq: 210 + rnd() * 120, glideTo: 180 + rnd() * 200, type: "sawtooth", gain: 0.04 * gg, cutoff: 1300, q: 9, attack: 0.06, release: 0.1, pan: p });
      if (rnd() < 0.6) tone(ctx, sfx, { t: t + rnd() * 0.1, dur: 0.4, freq: 1500 + rnd() * 1800, glideTo: 1300 + rnd() * 1500, gain: 0.012 * gg, attack: 0.02, release: 0.3, pan: p }); }
    groan(ctx, sfx, t0, d + 0.6, 0.3 * g); };
  const slide = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.06 * g, type: "lowpass", freq: 300, attack: 0.6, release: 0.8 }); for (let t = t0; t < t0 + d; t += 0.5 + rnd() * 0.6) hiss(ctx, sfx, { t, dur: 0.5, gain: 0.03 * g, freq: 400 + rnd() * 300, q: 2, attack: 0.15, release: 0.3, pan: rnd() - 0.5 }); };
  const zapOff = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: 2400, glideTo: 60, type: "sawtooth", gain: 0.035, cutoff: 3000, release: 0.4 }); click(ctx, sfx, t + 0.02, 0.2); hiss(ctx, sfx, { t, dur: 0.3, gain: 0.05, type: "highpass", freq: 5000 }); };
  const swClick = (t, g = 1) => { click(ctx, sfx, t, 0.25 * g); tone(ctx, sfx, { t, dur: 0.05, freq: 300, glideTo: 120, gain: 0.1 * g, release: 0.04 }); };
  const flareFx = (tL, tI, d) => { whoosh(ctx, sfx, tL, tI - tL + 0.1, 0.18); hiss(ctx, sfx, { t: tI, dur: d, gain: 0.07, freq: 2600, q: 0.5, attack: 0.05, release: 0.6 }); for (let t = tI; t < tI + d; t += 0.04 + rnd() * 0.06) hiss(ctx, sfx, { t, dur: 0.02, gain: 0.04 * rnd(), type: "highpass", freq: 3500 }); };
  const swarm = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.02 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.025, gain: 0.05 * g * rnd(), type: "highpass", freq: 3600, pan: 0.5 + rnd() * 0.4 }); };
  const silenceBed = (t0, d) => { if (d > 0.05) hiss(ctx, sfx, { t: t0, dur: d, gain: 0.006, type: "lowpass", freq: 140, attack: 0.3, release: 0.3 }); };

  // ===== cold open: black, a hum, one ping... the ring finds it coiled round us (sting); the eye at the glass (shriek); nothing
  { const s = S.hook, tp = s.t0 + 0.45, tHit = tp + 80 / 860, tEye = s.t0 + 1.3, L1 = L("h01"), L2 = L("h02"), tTo = wordT("h02", /^to$/i), t2 = Math.max(L2 + 0.2, tTo - 0.4);
    silenceBed(s.t0, 0.5); ping(tp, 1.1); sting(tHit, 1.05); ret(tHit + 0.02, 1.4, -0.3);
    for (let t = tHit + 0.1; t < tEye - 0.05; t += 0.03) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.05 * rnd(), type: "bandpass", freq: 800 + rnd() * 3000 });   // the scope tearing
    roar(tEye, 1.0, 1.2); thud(tEye, 0.9); screech(ctx, sfx, tEye, 0.9, 0.25);
    // h01/h02: wide, outside: the ping running out down the cave... and the second one finds it coiled round the sub
    drone(L1 - 0.1, s.t1 - L1 + 1.5, 0.9); water(L1 - 0.1, s.t1 - L1 + 0.4, 0.8); ping(L1 - 0.05, 1.1); ping(t2, 1.1); ret(t2 + 0.25, 1.1, 0.2); braam(ctx, big, t2 + 0.3, 26, 0.2); moan(t2 + 0.6, 1.2, -0.3); }
  // ===== the cave mouth: the first Halcyon going in, its engine, its lamps
  { const s = S.mouth; water(s.t0, s.dur + 0.2); drone(s.t0, s.dur + 0.5, 0.7); engine(s.t0, s.dur, 1); creak(s.t0 + 1.6, 0.6); }
  // ===== the black box, its light blinking (a tiny chirp each blink)
  if (S.box) { const s = S.box; water(s.t0, s.dur + 0.2); drone(s.t0, s.dur + 0.4, 0.7); for (let k = 0; k < 6; k++) { const t = 0.193 + 1.4286 * k; if (t < s.dur) tone(ctx, sfx, { t: s.t0 + t, dur: 0.06, freq: 3100, type: "square", gain: 0.006, cutoff: 5000, release: 0.04 }); } hullGroan(s.t0 + s.dur * 0.5, 2.0, 0.5); }
  // ===== the logs: the readout's beeps, typing ticks; on "learning", something far off sings back
  for (const id of ["log4", "log6"].filter((i) => S[i])) { const s = S[id]; water(s.t0, s.dur + 0.1, 0.6); drone(s.t0, s.dur + 0.4, 0.8, id === "log6" ? 0.5 : 0); lampHum(s.t0, s.dur, 1); logBeeps(s.t0 + 0.05); ticks(s.t0 + 0.15, s.t0 + Math.min(s.dur - 0.2, 0.15 + (id === "log4" ? 117 : 88) / 42), 1); creak(s.t0 + s.dur * 0.6, 0.6); }
  { const tL = S.log6.t0 + 0.15 + 70 / 42; moan(Math.min(tL, S.log6.t1 - 0.6) + 0.1, 1.1, 0.6); }   // ~ when the readout types "learning"
  // ===== you: the cabin, the hum of the lamp, the engine, a creak; "heard" gets a ping
  { const s = S.you, tH = wordT("n06", /^heard/i); water(s.t0, s.dur + 0.1, 0.7); drone(s.t0, s.dur + 0.3, 0.8); engine(s.t0, s.dur, 0.7); lampHum(s.t0, s.dur, 1.2); creak(s.t0 + 0.8, 0.8); ping(tH + 0.35, 0.8); }
  // ===== ping one: something at the edge (its return, faint); ping two: closer (louder), it hunts, the small things skitter
  { const s = S.ping1; water(s.t0, s.dur, 0.7); drone(s.t0, s.dur + 0.2, 0.9, 0.3); engine(s.t0, s.dur, 0.7); ping(s.t0 + 0.35, 1); ret(s.t0 + 0.35 + 389 / 860, 0.7, -0.6); hullGroan(s.t0 + 1.8, 2, 0.4); }
  { const s = S.ping2; water(s.t0, s.dur, 0.7); drone(s.t0, s.dur + 0.2, 1.1, 0.7); engine(s.t0, s.dur, 0.7); ping(s.t0 + 0.35, 1.05); const th = s.t0 + 0.35 + 183 / 860; ret(th, 1.4, -0.4); impact(ctx, big, th, 0.25);
    beats(th + 0.2, s.t1 + 0.3, 0.62, 0.48, 0.32, 0.42); swarm(s.t0 + 0.6, 1.4, 0.8); }
  // ===== dark: the scope collapses (zap), the engine spins down, the drone drops out; then near silence
  { const s = S.dark, tS = wordT("n09", /^stop/i), tO = wordT("n09", /^off/i), tB = wordT("n09", /^black/i);
    water(s.t0, tB - s.t0 + 0.5, 0.7); drone(s.t0, tB - s.t0 + 0.8, 1.0, 0.5); engine(s.t0, tO - s.t0 + 0.1, 0.7); tone(ctx, sfx, { t: tO, dur: 1.6, freq: 41, glideTo: 22, type: "sawtooth", gain: 0.05, cutoff: 190, release: 1.4 });
    zapOff(tS + 0.05); click(ctx, sfx, tO, 0.25); beats(s.t0, s.t1, 0.5, 0.56, 0.4, 0.3); silenceBed(tB, s.t1 - tB + 0.2); }
  // ===== scrape: held silence (a creak, breath, the heart); then it drags along the hull, back to front
  { const s = S.scrape, Ln = L("n10"), t0 = Ln - 2.2;
    silenceBed(s.t0, s.dur + 0.2); creak(s.t0 + 0.7, 0.5, 0.7); breath(s.t0 + 0.3, 1); beats(s.t0 + 0.2, t0, 0.62, 0.6, 0.26, 0.26); scrape(t0, 2.6, 1.15, 1, -1); beats(t0 + 0.4, s.t1 + 0.2, 0.5, 0.4, 0.36, 0.48); slide(Ln, s.t1 - Ln + 0.3, 0.8); drone(Ln, s.t1 - Ln + 0.6, 0.6, 0.6); }
  // ===== pass: its flank sliding past the glass; a spine squeals across the viewport; the flare switch's cover clicks up
  { const s = S.pass, L12 = s.t0 + Math.max(1.6, s.dur - 1.1); slide(s.t0, s.dur, 1.1); drone(s.t0, s.dur + 0.3, 0.9, 0.8); beats(s.t0, s.t1, 0.42, 0.4, 0.45, 0.5); hullGroan(s.t0 + 0.4, 2.6, 0.8);
    for (const k of [0.25, 0.6]) { const t = s.t0 + s.dur * k; tone(ctx, sfx, { t, dur: 0.9, freq: 1900, glideTo: 1300, type: "sawtooth", gain: 0.012, cutoff: 3000, q: 6, attack: 0.1, release: 0.5, pan: 0.4 - k }); hiss(ctx, sfx, { t, dur: 0.9, gain: 0.04, freq: 2200, q: 3, attack: 0.1, release: 0.5, pan: 0.4 - k }); }
    swClick(L12 + 0.5, 0.8); }
  // ===== the flare: switch, launch, IGNITION (sting): it is right there, it roars, it recoils into the dark
  { const s = S.flare, tL = s.t0 + 0.45, tI = s.t0 + 0.7; silenceBed(s.t0, 0.7); swClick(s.t0 + 0.3, 1); flareFx(tL, tI, s.dur - 0.7);
    sting(tI, 1.0); roar(tI + 0.08, 1.8, 1.1); whoosh(ctx, sfx, tI + 0.6, 1.2, 0.2, -0.5); slide(tI + 0.8, 2.2, 0.8); drone(tI, s.t1 - tI + 0.5, 0.9, 0.8); water(tI, s.t1 - tI, 0.6); }
  // ===== the last log: typing... "red": the alarm and the red hit
  { const s = S.lastlog, tR = wordT("n14", /^red/i); water(s.t0, s.dur + 0.1, 0.6); drone(s.t0, tR - s.t0, 0.8, 0.4); lampHum(s.t0, tR - s.t0, 1); logBeeps(s.t0 + 0.05); ticks(s.t0 + 0.15, tR, 1);
    impact(ctx, big, tR, 0.55); braam(ctx, big, tR, 27, 0.25); alarm(tR + 0.05, S.answer.t0 + 0.5, 1); drone(tR, S.answer.t0 + 0.5 - tR, 1.2, 1); beats(tR + 0.1, S.answer.t0 + 0.5, 0.34, 0.32, 0.5, 0.5); }
  // ===== the answer: cut to silence... then a ping we didn't send, from out there. Then another, closer.
  { const s = S.answer, L16 = L("n16"); silenceBed(s.t0 + 0.5, s.dur); itPing(s.t0 + 0.9, 0.6, -0.6, 0); itPing(L16 - 0.3, 0.9, -0.35, 0.4); beats(s.t0 + 1.6, s.t1, 0.7, 0.55, 0.25, 0.35); creak(s.t0 + 2.6, 0.5, -0.5); }
  // ===== the eye: its ping right on top of us; the scope dies into the eye (static, a swell)
  { const s = S.eye, tE = wordT("n17", /^eye/i); itPing(s.t0 + 0.15, 1.3, 0.1, 1); silenceBed(s.t0, s.dur); beats(s.t0 + 0.5, s.t1 - 0.1, 0.45, 0.3, 0.4, 0.55);
    for (let t = L("n17") + 0.4; t < s.t1 - 0.05; t += 0.03) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.025 * rnd(), type: "bandpass", freq: 900 + rnd() * 3000 });
    tone(ctx, sfx, { t: tE - 0.2, dur: s.t1 - tE + 0.2, freq: 46, glideTo: 49, type: "sawtooth", gain: 0.07, cutoff: 200, cutoffTo: 600, attack: 0.3, release: 0.05 }); impact(ctx, sfx, tE, 0.25); }
  // ===== the glass: a second and a half of NOTHING. Then it hits the viewport. Then nothing again.
  { const s = S.comment, tS = s.t0 + 1.2; sting(tS, 1.25); thud(tS, 1.2); crackGlass(tS + 0.02, 1.2); roar(tS + 0.05, 1.5, 1.3); hullGroan(tS + 0.4, 2.2, 1);
    silenceBed(tS + 1.6, s.t1 - tS - 1.4); creak(tS + 2.4, 0.5); }
  // ===== the end card: the scope pinging quietly; at the very end, it pings back
  { const s = S.cta; water(s.t0, s.dur, 0.6); drone(s.t0, s.dur + 0.5, 0.75); ping(s.t0 + 0.6, 0.55); ping(s.t0 + 3.8, 0.5); itPing(s.t1 - 1.6, 0.45, -0.3, 0.2); }
}
