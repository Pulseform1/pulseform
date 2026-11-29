// Check In: rain on everything (muffled indoors), thunder; six fingertips on wood; the face on the glass (scream, thunder);
// the shutter crashing down and two blows on it; a doorbell; an infrared camera's hiss; static and a scream at the lens; a
// fist on the door; the mail slot's hinge, knuckles cracking; relays clunking as the lights die one by one; a phone buzzing
// in a closet; a wet click when he finally blinks... sideways. Each scare is treated differently so they don't repeat.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, click, screech, buzz, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);
  const rain = (t0, t1, g = 1, muffle = 0) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.05 * g, type: "lowpass", freq: muffle ? 420 : 2600, attack: 0.25, release: 0.25 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.02 * g, type: "bandpass", freq: muffle ? 300 : 6000, q: 0.6, attack: 0.25, release: 0.25 });
    if (!muffle) for (let t = t0 + rnd() * 0.1; t < t1 - 0.05; t += 0.05 + rnd() * 0.12) tone(ctx, sfx, { t, dur: 0.03, freq: 2500 + rnd() * 3000, gain: 0.004 * g, release: 0.02, pan: rnd() * 1.6 - 0.8 }); };   // drops on glass
  const thunder = (t, g = 1) => { hiss(ctx, big, { t, dur: 0.25, gain: 0.25 * g, type: "highpass", freq: 1500 }); hiss(ctx, big, { t: t + 0.05, dur: 3.2, gain: 0.3 * g, type: "lowpass", freq: 240, freqTo: 90, attack: 0.08, release: 2.6 }); tone(ctx, big, { t, dur: 2.5, freq: 42, glideTo: 30, gain: 0.18 * g, release: 2.2 }); };
  const drone = (t0, t1, g = 1, root = 26) => { if (t1 - t0 < 0.3) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 7], { gain: 0.04 * g, cutoff: 260, attack: 1.2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62), gain: 0.003 * g, attack: 2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62) * 1.006, gain: 0.003 * g, attack: 2, release: 1 }); };
  const tap = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: 190, glideTo: 120, gain: 0.12 * g, release: 0.06 }); hiss(ctx, sfx, { t, dur: 0.03, gain: 0.07 * g, type: "bandpass", freq: 1800, q: 2 }); click(ctx, sfx, t + 0.004, 0.05 * g); };   // a fingernail on wood
  const crack = (t, g = 1) => { click(ctx, sfx, t, 0.12 * g); tone(ctx, sfx, { t, dur: 0.03, freq: 700 + rnd() * 500, type: "square", gain: 0.012 * g, cutoff: 2500, release: 0.02 }); };   // a knuckle
  const breath = (t, d, g = 1) => hiss(ctx, sfx, { t, dur: d, gain: 0.03 * g, type: "bandpass", freq: 700, freqTo: 500, q: 1.2, attack: d * 0.4, release: d * 0.5 });
  const scream = (t, { g = 1.2, rate = 1, sub = 28 } = {}) => { if (has("scream")) sample("scream", t, { gain: g, bus: big, rate }); braam(ctx, big, t, sub, 0.42); impact(ctx, big, t, 0.9); screech(ctx, sfx, t, 0.9, 0.14); hiss(ctx, big, { t, dur: 0.6, gain: 0.2, type: "bandpass", freq: 2500, q: 0.5 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.5 * g); screech(ctx, sfx, t, 0.6, 0.08 * g); tone(ctx, big, { t, dur: 1.6, freq: 41, gain: 0.14 * g, release: 1.4 }); };
  const T_TAP = [1.06, 1.28, 1.5, 1.72, 1.94, 2.2], T_SLAM = 2.46;

  // ===== hook: rain, the ID sliding under the glass, six taps... the face hits the glass
  rain(0, T_SLAM + 0.7, 1.1); hiss(ctx, sfx, { t: 0.05, dur: 0.7, gain: 0.04, type: "bandpass", freq: 1400, q: 1.2, attack: 0.05, release: 0.3 });   // the card on the counter
  T_TAP.forEach((t, i) => tap(t, i === 5 ? 1.6 : 1)); tone(ctx, big, { t: T_TAP[5], dur: 0.5, freq: 46, gain: 0.12, release: 0.45 });
  tone(ctx, music, { t: 0.9, dur: T_SLAM - 0.9, freq: mtof(95), glideTo: mtof(98), gain: 0.005, attack: 1.2, release: 0.05 });
  scream(T_SLAM, { g: 1.3 }); thunder(T_SLAM + 0.05, 1.1); tone(ctx, big, { t: T_SLAM, dur: 0.3, freq: 95, glideTo: 60, gain: 0.3, release: 0.25 }); hiss(ctx, sfx, { t: T_SLAM, dur: 0.12, gain: 0.2, type: "highpass", freq: 3000 });   // flesh and glass
  // ===== the game: Jay's room, rain on his window; LIGHTS OUT MOTEL
  { const g = shot("game"), g0 = g.t0 + g.lead; rain(g0, E("night"), 0.7, 1); drone(g0, E("shutter"), 0.8); impact(ctx, big, wordT("n01", /^lights/i), 0.35); tone(ctx, sfx, { t: wordT("n01", /^human/i), dur: 1.5, freq: mtof(83), glideTo: mtof(71), gain: 0.012, release: 1.2 }); }
  // ===== the rules (in the game, rain outside the booth): a red mark for each one he breaks
  { const r = shot("rules"); rain(r.t0, E("shutter"), 0.8); const marks = [r.t0 + 0.9, wordT("n02", /^five/i) + 0.5, wordT("n02", /^under/i) + 1.3]; marks.forEach((t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 220, type: "square", gain: 0.02, cutoff: 1200, release: 0.08 }); tone(ctx, sfx, { t: t + 0.09, dur: 0.18, freq: 165, type: "square", gain: 0.02, cutoff: 1200, release: 0.1 }); });
    impact(ctx, big, marks[1], 0.3); tone(ctx, big, { t: marks[2], dur: 2, freq: 38, gain: 0.12, release: 1.6 }); }
  // ===== the shutter: down with a crash. Silence. BANG. BANG.
  { const s = shot("shutter"), sh = wordT("n03", /^shutter/i) - 0.05, bang = s.t0 + s.E("n03") + 0.55;
    for (let i = 0; i < 9; i++) click(ctx, sfx, sh + i * 0.014, 0.12); impact(ctx, big, sh + 0.14, 0.45); hiss(ctx, sfx, { t: sh + 0.14, dur: 0.5, gain: 0.08, type: "bandpass", freq: 3200, q: 3, release: 0.45 });
    for (const [b, g] of [[bang, 1], [bang + 0.42, 0.85]]) { impact(ctx, big, b, 0.85 * g); tone(ctx, sfx, { t: b, dur: 0.9, freq: 330, glideTo: 300, type: "triangle", gain: 0.06 * g, release: 0.85 }); tone(ctx, sfx, { t: b, dur: 0.7, freq: 517, gain: 0.04 * g, release: 0.6 }); hiss(ctx, sfx, { t: b, dur: 0.4, gain: 0.12 * g, type: "bandpass", freq: 2400, q: 2, release: 0.35 }); }
    braam(ctx, big, bang, 31, 0.3); buzz(ctx, sfx, bang, 1.2, 0.025); for (let t = bang + 1.4; t < s.t1; t += 0.9) heartbeat(ctx, sfx, t, 0.22); }
  // ===== night ten: the room, the game pauses (a blip), the doorbell
  { const n = shot("night"), pz = wordT("n04", /^paused/i), db = wordT("n04", /^doorbell/i) + 0.25; drone(n.t0 + 0.3, E("cam"), 0.7, 25);
    tone(ctx, sfx, { t: pz, dur: 0.15, freq: 660, gain: 0.03, release: 0.12 }); tone(ctx, sfx, { t: pz + 0.12, dur: 0.25, freq: 440, gain: 0.03, release: 0.2 });
    for (const [d, m] of [[0, 76], [0.55, 72]]) { tone(ctx, sfx, { t: db + d, dur: 1.6, freq: mtof(m), gain: 0.07, attack: 0.004, release: 1.5 }); tone(ctx, sfx, { t: db + d, dur: 1.0, freq: mtof(m) * 2.76, gain: 0.012, attack: 0.004, release: 0.9 }); }
    tone(ctx, big, { t: db + 0.6, dur: 2.2, freq: 41, gain: 0.12, release: 1.9 }); }
  // ===== the doorbell camera: rain, the camera's hiss; he's at the end of the driveway; looked away... static; nothing; HIM
  { const c = shot("cam"), p = shot("peep"), ga = c.t0 + c.E("n06") - 0.25, lens = p.t0 + 0.9;
    rain(c.t0, p.t0 + 1.6, 0.9); hiss(ctx, sfx, { t: c.t0, dur: p.t0 + 1.6 - c.t0, gain: 0.012, type: "highpass", freq: 5000 }); buzz(ctx, sfx, c.t0, p.t0 - c.t0 + 1.6, 0.008);
    for (let t = c.t0 + 1.2; t < ga; t += 0.95) heartbeat(ctx, sfx, t, 0.2); glitch(ctx, sfx, ga, 0.35, 0.08); glitch(ctx, sfx, p.t0, 0.12, 0.06);
    tone(ctx, music, { t: p.t0 + 0.1, dur: 0.8, freq: mtof(96), glideTo: mtof(99), gain: 0.006, attack: 0.7, release: 0.02 });
    scream(lens, { g: 1.25, rate: 0.92, sub: 26 }); glitch(ctx, sfx, lens, 0.7, 0.12); hiss(ctx, big, { t: lens, dur: 0.7, gain: 0.16, type: "highpass", freq: 1800 }); glitch(ctx, sfx, p.t0 + 1.6, 0.2, 0.1); }
  // ===== the peephole: steps to the door; the porch; his breathing on the other side; no shadow
  { const p = shot("peep"), w0 = p.t0 + p.lead, cut = p.t0 + p.L("n07") + 1.0, n9 = wordT("n09", /^under/i) - 0.2;
    for (let t = w0 + 0.1; t < cut - 0.2; t += 0.55) step(ctx, sfx, t, 0.05); rain(w0, cut, 0.6, 1); rain(cut, E("peep"), 0.8);
    for (let t = cut + 0.4; t < E("peep"); t += 2.6) breath(t, 1.9, 1.1); for (let t = cut + 0.6; t < E("peep"); t += 0.85) heartbeat(ctx, sfx, t, 0.24);
    drone(cut, E("slot") + 0.3, 1, 24); tone(ctx, big, { t: n9 + 0.9, dur: 2.4, freq: 37, gain: 0.13, release: 2 }); }
  // ===== his eye at the peephole: a fist on the door; then the mail slot's hinge, knuckles
  { const s = shot("slot"), op = wordT("n10", /^opened/i); impact(ctx, big, s.t0, 0.8); tone(ctx, big, { t: s.t0, dur: 0.4, freq: 85, glideTo: 50, gain: 0.3, release: 0.35 }); hiss(ctx, sfx, { t: s.t0, dur: 0.25, gain: 0.15, type: "lowpass", freq: 900 }); screech(ctx, sfx, s.t0, 0.7, 0.1); braam(ctx, big, s.t0, 30, 0.25);
    rain(s.t0 + 0.6, E("slot") + 0.3, 0.5, 1); tone(ctx, sfx, { t: op - 0.2, dur: 0.8, freq: 900, glideTo: 620, type: "sawtooth", gain: 0.012, cutoff: 2200, attack: 0.1, release: 0.3 });   // the hinge
    hiss(ctx, sfx, { t: op - 0.15, dur: 0.6, gain: 0.03, type: "bandpass", freq: 3500, q: 4 }); for (let t = op + 0.3; t < E("slot") + 0.25; t += 0.16 + rnd() * 0.22) crack(t, 1); }
  // ===== the hand lunges; Jay runs upstairs; the lights die one at a time (relays); dark; the light under him; dark; HIM
  { const l = shot("lights"), lunge = l.t0 + 0.25; sting(lunge, 1.1); hiss(ctx, big, { t: lunge, dur: 0.5, gain: 0.14, type: "bandpass", freq: 1800, q: 0.7 }); tone(ctx, big, { t: lunge, dur: 0.6, freq: 120, glideTo: 50, type: "sawtooth", gain: 0.06, cutoff: 600, release: 0.5 });
    const l0 = l.t0 + l.lead; for (let t = l0 + 0.05; t < l0 + 1.4; t += 0.19) step(ctx, sfx, t, 0.08, true); rain(l0, E("stare"), 0.5, 1);
    const outs = [wordT("n11", /^lights/i) + 0.25, wordT("n11", /^one/i), wordT("n11", /^room/i), wordT("n11", /^time/i) + 0.4];
    buzz(ctx, sfx, l0, outs[3] - l0, 0.012); outs.forEach((t, i) => { tone(ctx, sfx, { t, dur: 0.12, freq: 70, glideTo: 45, gain: 0.16, release: 0.1 }); click(ctx, sfx, t, 0.2); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.04 + i * 0.01, type: "lowpass", freq: 1200 }); });
    const c = shot("closet"); buzz(ctx, sfx, c.t0 + 0.7, 0.28, 0.06); for (let t = c.t0 + 0.7; t < c.t0 + 0.98; t += 0.045) click(ctx, sfx, t, 0.06);
    scream(c.t0 + 1.26, { g: 1.25, rate: 1.08, sub: 30 }); buzz(ctx, sfx, c.t0 + 1.26, 0.46, 0.05); }
  // ===== the closet: held breath; heartbeat; the phone buzzes and lights up; he's beside him (a sting, not a scream)
  { const c = shot("closet"), c0 = c.t0 + c.lead, lit = wordT("n13", /^lit/i) + 0.05, st = shot("stare");
    for (let t = c0 + 0.3; t < st.t0 + 0.6; t += 0.9) heartbeat(ctx, sfx, t, 0.3); breath(c0 + 0.2, 1.0, 1.4); hiss(ctx, sfx, { t: c0 + 1.3, dur: 0.15, gain: 0.03, type: "bandpass", freq: 900 });
    for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: lit + i * 0.33, dur: 0.22, freq: 150, type: "square", gain: 0.04, cutoff: 320, attack: 0.01, release: 0.03 });
    drone(c0, E("stare") + 0.2, 1.1, 23); sting(st.t0 + 0.85, 0.9); for (let t = st.t0 + 1.2; t < st.t1; t += 2.4) breath(t, 1.8, 1.5); }
  // ===== the stare: a thin tone climbing. Then: the blink (wet, sideways). The jaw. HIM.
  { const st = shot("stare"), m = shot("morning"), s0 = st.t0 + st.lead, post = m.t0;
    tone(ctx, music, { t: s0, dur: post + 1.75 - s0, freq: mtof(94), glideTo: mtof(100), gain: 0.005, attack: 2.5, release: 0.04 }); tone(ctx, music, { t: s0, dur: post + 1.75 - s0, freq: mtof(94) * 1.01, glideTo: mtof(100) * 1.01, gain: 0.005, attack: 2.5, release: 0.04 });
    hiss(ctx, sfx, { t: post + 1.0, dur: 0.14, gain: 0.06, type: "bandpass", freq: 1500, q: 3 }); click(ctx, sfx, post + 1.0, 0.1); tone(ctx, sfx, { t: post + 1.02, dur: 0.1, freq: 300, glideTo: 180, gain: 0.03, release: 0.08 });   // the membrane
    for (let i = 0; i < 4; i++) crack(post + 1.6 + i * 0.035, 1.4); scream(post + 1.75, { g: 1.35, rate: 0.85, sub: 25 }); }
  // ===== morning: birds, a few piano notes; the game saved itself
  { const m = shot("morning"), m0 = m.t0 + m.lead; for (let t = m0 + 0.6; t < m.t1; t += 1.6 + rnd()) bird(ctx, sfx, t, 0.02); pad(ctx, music, m0, m.t1 - m0 + 0.5, [45, 52, 55, 60], { gain: 0.03, cutoff: 700, attack: 1, release: 1, type: "triangle" });
    [64, 62, 60, 59, 57].forEach((n, i) => piano(ctx, music, m0 + 0.8 + i * 1.1, n, 0.032, 3)); tone(ctx, big, { t: wordT("n15", /^bedroom/i), dur: 2.5, freq: 40, gain: 0.12, release: 2.2 }); }
  // ===== Pulsebox; and him, once more
  { const c = shot("cta"); impact(ctx, big, c.t0, 0.22); drone(c.t0, dur, 0.6, 26); [57, 60, 63, 62].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 1.3, m, 0.03, 3)); scream(dur - 0.55, { g: 1.2, rate: 1.0 }); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
