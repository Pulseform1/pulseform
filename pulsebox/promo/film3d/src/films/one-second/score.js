// ONE SECOND LEFT: a little action-comedy blockbuster. A driving 150 bpm groove (kick, snare, hats, a sawtooth bass
// ostinato, brassy stabs) that drops out for every slow-motion beat and slams back in. Engines, tyre squeals, a ramp
// launch and a BOOM of a landing, a flock of pigeons (coos and wing flaps), a cheerful GPS chime, Rico's car howling
// past, four POPs as the wheels go and the long scrape of a truck on its belly, running feet, countdown beeps that
// speed up, a metal BONK off the mailbox, a thud... and a fanfare. Back in the room: a deflating trombone for Rico.
import { mtof, rnd, tone, hiss, pad, impact, whoosh, click, riser, kick, snare, hat, clap, braam, heartbeat, step } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const BPM = 150, b = 60 / BPM;

  // ---------------------------------------------------------------- the band
  const BASS = [33, 33, 45, 33, 36, 36, 31, 31];   // A minor-ish, driving
  const groove = (t0, t1, g = 1, full = true) => { if (t1 - t0 < 0.1) return; let i = 0;
    for (let t = t0; t < t1 - 0.02; t += b / 2, i++) {
      if (i % 4 === 0) kick(ctx, music, t, 0.5 * g); if (full && i % 8 === 4) snare(ctx, music, t, 0.2 * g); if (full && i % 8 === 7 && rnd() < 0.5) snare(ctx, music, t, 0.08 * g);
      hat(ctx, music, t, (i % 2 ? 0.025 : 0.04) * g, i % 8 === 6);
      const m = BASS[Math.floor(i / 2) % 8]; tone(ctx, music, { t, dur: b * 0.45, freq: mtof(m), type: "sawtooth", gain: 0.07 * g, cutoff: 700, attack: 0.004, release: b * 0.3 });
    } };
  const stab = (t, notes = [57, 60, 64], g = 1) => notes.forEach((m) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "sawtooth", gain: 0.045 * g, cutoff: 2400, attack: 0.005, release: 0.18 }); tone(ctx, music, { t, dur: 0.22, freq: mtof(m) * 1.004, type: "sawtooth", gain: 0.03 * g, cutoff: 2000, attack: 0.005, release: 0.18 }); });
  const hook = (t0, t1, g = 1) => { const mel = [69, 72, 76, 74, 72, 69, 67, 69]; let i = 0; for (let t = t0; t < t1 - 0.1; t += b, i++) if (i % 8 !== 7) tone(ctx, music, { t, dur: b * 0.7, freq: mtof(mel[i % 8] + 12), type: "triangle", gain: 0.035 * g, attack: 0.004, release: b * 0.5 }); };
  const slowPad = (t0, t1, g = 1) => pad(ctx, music, t0, t1 - t0, [45, 52, 57, 60, 64], { gain: 0.035 * g, cutoff: 1400, attack: 0.3, release: 0.6 });
  const beep = (t, hi = false) => { tone(ctx, sfx, { t, dur: 0.12, freq: hi ? 1760 : 1320, type: "square", gain: 0.03, cutoff: 4000, attack: 0.002, release: 0.05 }); };
  const slam = (t, g = 0.5) => { impact(ctx, big, t, g); hiss(ctx, big, { t, dur: 0.35, gain: 0.1 * g, freq: 2200, q: 0.6, release: 0.3 }); stab(t, [45, 57, 60, 64], 1.2); };

  // ---------------------------------------------------------------- the world
  const engine = (t0, t1, f0 = 70, f1 = 90, g = 0.03, pan = 0) => { if (t1 - t0 < 0.05) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f0, glideTo: f1, type: "sawtooth", gain: g, cutoff: 600, attack: 0.05, release: 0.1, pan }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f0 * 2.01, glideTo: f1 * 2.01, type: "square", gain: g * 0.3, cutoff: 900, attack: 0.05, release: 0.1, pan }); };
  const squeal = (t, d = 0.5, g = 0.04) => { tone(ctx, sfx, { t, dur: d, freq: 1900, glideTo: 1500, type: "sawtooth", gain: g * 0.3, cutoff: 3500, attack: 0.02, release: 0.15 }); hiss(ctx, sfx, { t, dur: d, gain: g, freq: 2600, q: 3, attack: 0.02, release: 0.15 }); };
  const boom = (t, g = 0.7) => { impact(ctx, big, t, g); tone(ctx, big, { t, dur: 0.9, freq: 60, glideTo: 30, gain: 0.25 * g, release: 0.8 }); hiss(ctx, big, { t, dur: 0.6, gain: 0.12 * g, type: "lowpass", freq: 1500, freqTo: 200 }); for (let k = 0; k < 5; k++) click(ctx, sfx, t + 0.05 + k * 0.07 + rnd() * 0.03, 0.15); };
  const pop = (t, g = 1) => { tone(ctx, big, { t, dur: 0.12, freq: 380, glideTo: 120, gain: 0.14 * g, release: 0.1 }); hiss(ctx, big, { t, dur: 0.08, gain: 0.12 * g, freq: 1600, q: 0.8 }); tone(ctx, sfx, { t: t + 0.02, dur: 0.35, freq: 600, glideTo: 1400, type: "triangle", gain: 0.03 * g, release: 0.2 }); };
  const scrape = (t, d, g = 0.08) => { hiss(ctx, sfx, { t, dur: d, gain: g, freq: 3200, freqTo: 1400, q: 1.5, attack: 0.01, release: 0.4 }); tone(ctx, sfx, { t, dur: d, freq: 2300, glideTo: 1100, type: "sawtooth", gain: g * 0.15, cutoff: 5000, attack: 0.01, release: 0.4 });
    for (let x = t; x < t + d; x += 0.04 + rnd() * 0.05) click(ctx, sfx, x, 0.06 * (1 - (x - t) / d)); };
  const coo = (t, pan = 0) => { const f = 330 + rnd() * 80; tone(ctx, sfx, { t, dur: 0.32, freq: f, glideTo: f * 0.8, type: "sine", gain: 0.03, attack: 0.03, release: 0.2, pan }); tone(ctx, sfx, { t: t + 0.18, dur: 0.25, freq: f * 1.06, glideTo: f * 0.75, gain: 0.025, attack: 0.02, release: 0.2, pan }); };
  const flap = (t, pan = 0) => hiss(ctx, sfx, { t, dur: 0.06, gain: 0.05, type: "bandpass", freq: 900 + rnd() * 500, q: 1, attack: 0.005, pan });
  const ding = (t) => [76, 83].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.12, dur: 0.7, freq: mtof(m), gain: 0.05, attack: 0.003, release: 0.6 }));
  const horn = (t, f = 420, d = 0.25) => { tone(ctx, sfx, { t, dur: d, freq: f, type: "square", gain: 0.03, cutoff: 1800, attack: 0.01, release: 0.05 }); tone(ctx, sfx, { t, dur: d, freq: f * 1.26, type: "square", gain: 0.02, cutoff: 1800, attack: 0.01, release: 0.05 }); };
  const bonk = (t) => { tone(ctx, big, { t, dur: 0.6, freq: 820, glideTo: 780, gain: 0.08, attack: 0.001, release: 0.55 }); tone(ctx, big, { t, dur: 0.5, freq: 1310, gain: 0.04, attack: 0.001, release: 0.45 }); tone(ctx, big, { t, dur: 0.2, freq: 180, glideTo: 90, gain: 0.12, release: 0.15 }); hiss(ctx, big, { t, dur: 0.05, gain: 0.08, freq: 2500, q: 1 }); };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.4, freq: 220, glideTo: 700, gain: 0.05, attack: 0.002, release: 0.3 });
  const thud = (t) => { tone(ctx, big, { t, dur: 0.2, freq: 110, glideTo: 60, gain: 0.2, release: 0.18 }); hiss(ctx, big, { t, dur: 0.12, gain: 0.08, type: "lowpass", freq: 700 }); };
  const cheer = (t, d = 2.5, g = 0.08) => { hiss(ctx, sfx, { t, dur: d, gain: g, freq: 1500, q: 0.4, attack: 0.15, release: 1.2 }); for (let k = 0; k < 14; k++) tone(ctx, sfx, { t: t + rnd() * 0.6, dur: 0.6 + rnd() * 0.8, freq: 500 + rnd() * 700, glideTo: 700 + rnd() * 900, type: "sawtooth", gain: 0.006, cutoff: 2200, attack: 0.08, release: 0.4, pan: rnd() - 0.5 }); };
  const fanfare = (t) => { [[60, 0], [64, 0.12], [67, 0.24], [72, 0.36]].forEach(([m, d]) => stab(t + d, [m, m + 4, m + 7], 1.1)); [72, 76, 79, 84].forEach((m) => tone(ctx, music, { t: t + 0.5, dur: 1.6, freq: mtof(m), type: "sawtooth", gain: 0.03, cutoff: 3000, attack: 0.01, release: 1.2 })); impact(ctx, big, t + 0.48, 0.4); };
  const sadTrombone = (t) => [[58, 0], [57, 0.45], [56, 0.9]].forEach(([m, d], i) => tone(ctx, music, { t: t + d, dur: i === 2 ? 1.4 : 0.42, freq: mtof(m), glideTo: i === 2 ? mtof(m - 1) : 0, type: "sawtooth", gain: 0.05, cutoff: 1100, attack: 0.03, release: i === 2 ? 0.8 : 0.1 }));
  const keys = (t0, t1, g = 0.04) => { for (let t = t0; t < t1; t += 0.06 + rnd() * 0.08) click(ctx, sfx, t, g * (0.6 + rnd() * 0.4)); };

  // ===== hook: slow motion in mid-air. A low swell, wind, the engine screaming; "30" slams; the groove kicks in after
  { const s = shot("hook"), n = wordT("h1", /^thirty/i); slowPad(s.t0, s.t1, 1); braam(ctx, big, s.t0 + 0.02, 33, 0.3); impact(ctx, big, s.t0 + 0.02, 0.5);
    hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.05, type: "bandpass", freq: 600, freqTo: 900, q: 0.5, attack: 0.3, release: 0.3 }); engine(s.t0, s.t1, 95, 110, 0.025);
    slam(n - 0.05, 0.55); riser(ctx, music, s.t1 - 1.4, 1.3, 0.08); }
  // ===== the room: typing, a little bass-and-hats pulse; the dive into the screen: whoosh, and the full groove
  { const s = shot("setup"), dive = wordT("s1", /^whoever/i) - 0.2; keys(s.t0 + 0.1, dive, 0.035); groove(s.t0, dive, 0.55, false);
    whoosh(ctx, sfx, dive - 0.35, 0.45, 0.25); impact(ctx, big, dive, 0.3); groove(dive, E("ramp") - 1.0, 1); hook(dive, E("ramp") - 1.0, 1); engine(dive, s.t1, 80, 95, 0.03); }
  // ===== the ramp: engine climbing, launch, slow-motion float, BOOM
  { const r = wordT("s2", /^ramp/i), t0 = r - 0.9; engine(S("ramp"), t0, 90, 150, 0.035); stab(wordT("s2", /^wrong/i), [57, 61, 64]);
    whoosh(ctx, sfx, t0 - 0.1, 0.6, 0.3); boing(t0); slowPad(t0, t0 + 1.9, 1.1); tone(ctx, sfx, { t: t0, dur: 1.8, freq: 150, glideTo: 90, type: "sawtooth", gain: 0.02, cutoff: 500, attack: 0.1, release: 0.3 });
    for (let k = 0; k < 6; k++) tone(ctx, sfx, { t: t0 + 0.15 + k * 0.18, dur: 0.15, freq: 300 + k * 60, glideTo: 200, type: "triangle", gain: 0.02, release: 0.1 });   // packages tumbling
    boom(t0 + 1.9, 0.8); groove(t0 + 1.9, E("pigeons"), 1); hook(t0 + 1.9, E("pigeons"), 0.8); }
  // ===== pigeons: coos, wing flaps everywhere, a horn
  { const s = shot("pigeons"); for (let t = s.t0; t < s.t1; t += 0.07) flap(t + rnd() * 0.05, rnd() * 1.6 - 0.8); for (let t = s.t0 + 0.1; t < s.t1; t += 0.28) coo(t + rnd() * 0.1, rnd() - 0.5);
    horn(s.t0 + 0.5); horn(s.t0 + 0.85, 400, 0.4); engine(s.t0, s.t1, 80, 70, 0.025); }
  // ===== the GPS: a chime, a squeal onto the sand, a record-scratch beat on "ocean"
  { const s = shot("gps"), tl2 = wordT("s4", /^turn/i), oc = wordT("s4", /^ocean/i); groove(s.t0, oc - 0.1, 0.8); ding(tl2 - 0.2); squeal(tl2 + 0.2, 0.8);
    hiss(ctx, sfx, { t: tl2 + 0.5, dur: s.t1 - tl2, gain: 0.04, type: "lowpass", freq: 600, attack: 0.1, release: 0.3 });   // sand
    tone(ctx, sfx, { t: oc - 0.1, dur: 0.25, freq: 900, glideTo: 200, type: "sawtooth", gain: 0.03, cutoff: 3000, release: 0.05 }); hiss(ctx, sfx, { t: oc - 0.1, dur: 0.2, gain: 0.06, freq: 1800, freqTo: 600, q: 2 });
    for (let t = oc + 0.2; t < s.t1; t += 0.9) hiss(ctx, sfx, { t, dur: 0.8, gain: 0.03, type: "lowpass", freq: 900, attack: 0.3, release: 0.4 }); }   // waves
  // ===== Rico: his engine, howling closer, a smug double-honk; the groove tightens
  { const s = shot("rico"); groove(s.t0, s.t1, 1); stab(s.t0 + 0.05, [55, 58, 62]); engine(s.t0, s.t1, 120, 170, 0.04, 0.3); horn(s.t1 - 0.7, 520, 0.12); horn(s.t1 - 0.5, 520, 0.18); }
  // ===== wheels: TEN, beeps; pop pop pop pop; the scrape and sparks
  { const s = shot("wheels"), ten = wordT("s6", /^ten/i), off = wordT("s6", /^fell/i) - 0.25; slam(ten, 0.5); groove(s.t0, off, 1.1); engine(s.t0, off, 110, 130, 0.035);
    for (let t = ten; t < E("land"); ) { beep(t, t > S("slip")); t += t < S("run") ? 0.55 : t < S("slip") ? 0.45 : 0.6; }
    [0, 0.09, 0.2, 0.27].forEach((d, i) => pop(off + d, 1 - i * 0.1)); boom(off + 0.1, 0.5); scrape(off + 0.1, 2.0, 0.09); stab(off, [56, 59, 62], 1.2); }
  // ===== run: feet, heartbeat, Rico's engine closing; FIVE
  { const s = shot("run"), g0 = wordT("s7", /^grabbed/i), five = wordT("s7", /^five/i); groove(s.t0, s.t1, 1.15); hook(s.t0, s.t1, 0.9); for (let t = g0; t < s.t1; t += 0.19) step(ctx, sfx, t, 0.07, true);
    engine(s.t0, s.t1, 140, 180, 0.035, -0.3); squeal(s.t0 + (s.dur * 0.6), 0.6, 0.035); slam(five, 0.5); }
  // ===== slip: THREE; everything drops into slow motion: a held chord, a whoosh, heartbeat
  { const s = shot("slip"), three = wordT("s8", /^three/i), sl = wordT("s8", /^slipped/i) - 0.35; groove(s.t0, sl, 1.1); slam(three, 0.45);
    slowPad(sl, E("bounce"), 1.2); whoosh(ctx, sfx, sl, 0.9, 0.2); heartbeat(ctx, sfx, sl + 0.2, 0.35); heartbeat(ctx, sfx, sl + 0.9, 0.35); tone(ctx, music, { t: sl, dur: E("bounce") - sl, freq: mtof(81), gain: 0.012, attack: 0.4, release: 0.2 }); }
  // ===== bounce: BONK off the mailbox, the flag boings up; a rising whistle as it flies
  { const s = shot("bounce"), hit = s.t0 + 0.35; bonk(hit); boing(hit + 0.05); riser(ctx, music, hit, s.t1 - hit + 0.3, 0.07); tone(ctx, sfx, { t: hit + 0.1, dur: s.t1 - hit, freq: 600, glideTo: 1500, type: "triangle", gain: 0.02, attack: 0.05, release: 0.1 }); heartbeat(ctx, sfx, hit + 0.3, 0.3); }
  // ===== land: and... in. Thud, the zone chime, a big fanfare, cheers
  { const s = shot("land"), inT = wordT("s10", /^in/i) - 0.05, one = wordT("s10", /^one/i); thud(inT); ding(inT + 0.02); fanfare(inT + 0.05); cheer(inT + 0.1, 3.5, 0.07); beep(one, true);
    groove(inT + 0.6, S("react") + 1.1, 1.2); hook(inT + 0.6, S("react") + 1.1, 1); for (let k = 0; k < 6; k++) click(ctx, sfx, inT + 0.1 + k * 0.11, 0.12); }
  // ===== react: the win screen, then the room: a trombone for Rico; then Sam's victory dance
  { const s = shot("react"), v = s.t0 + 1.1, st = wordT("s11", /^there/i); impact(ctx, big, s.t0 + 0.02, 0.3); stab(v - 0.05, [57, 61, 64], 1.2);
    sadTrombone(v + 0.3); groove(st - 0.2, s.t1, 0.75); hook(st - 0.2, s.t1, 0.7); for (let t = st; t < s.t1; t += 0.4) clap(ctx, music, t, 0.08); }
  // ===== Pulsebox: one more hit and the band plays us out
  { const s = shot("cta"); slam(s.t0 + 0.05, 0.5); groove(s.t0 + 0.05, dur - 0.4, 0.9); hook(s.t0 + 0.05, dur - 0.4, 0.8); stab(dur - 0.6, [57, 60, 64, 69], 1.3); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
