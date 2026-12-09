// The Last Rule: the Starlite at night. Fluorescent hum and the cooler's compressor; rain on the glass (muffled indoors);
// Route 9's traffic thinning out to nothing; long fingernails drumming on the counter... the scream. Silence. The clipboard;
// the relays as the lights flicker three times; a sub drone that never resolves; your breathing. "Look down." The hum dies.
// Nothing. Then the scream behind you. The CCTV's hiss; the alarm. Knuckles on the glass door; the lunge. Dawn birds; the
// door chime, wrong (slow, flat, bending down). The deadbolt. Night again: whistling from the back room, closer and closer;
// it stops. Silence. The scream. Pulsebox over pump 4's meter (a click: 8.0)... and, at the very end, the whistling again,
// close, dry, right behind you.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, click, screech, buzz, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1, LE = (id) => line(id).t + line(id).edur;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);
  const rain = (t0, t1, g = 1, muffle = 0) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.05 * g, type: "lowpass", freq: muffle ? 420 : 2600, attack: 0.2, release: 0.2 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.018 * g, type: "bandpass", freq: muffle ? 300 : 6000, q: 0.6, attack: 0.2, release: 0.2 });
    if (!muffle) for (let t = t0 + rnd() * 0.1; t < t1 - 0.05; t += 0.05 + rnd() * 0.12) tone(ctx, sfx, { t, dur: 0.03, freq: 2500 + rnd() * 3000, gain: 0.004 * g, release: 0.02, pan: rnd() * 1.6 - 0.8 }); };
  // the store's room tone: the tubes' 120 Hz buzz with its ballast whine, and the cooler compressor
  const room = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; buzz(ctx, sfx, t0, t1 - t0, 0.006 * g); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 7800, gain: 0.0012 * g, attack: 0.05, release: 0.05, pan: -0.3 });
    tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 49, type: "sawtooth", gain: 0.012 * g, cutoff: 180, attack: 0.1, release: 0.1, pan: -0.5 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 98.6, gain: 0.004 * g, attack: 0.1, release: 0.1, pan: -0.5 }); };
  const drone = (t0, t1, g = 1, root = 26) => { if (t1 - t0 < 0.3) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 6], { gain: 0.045 * g, cutoff: 240, attack: 1.2, release: 0.8 });
    tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 63), gain: 0.0028 * g, attack: 2, release: 0.6 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 63) * 1.007, gain: 0.0028 * g, attack: 2, release: 0.6 }); };
  const breath = (t, d, g = 1, pan = 0) => hiss(ctx, sfx, { t, dur: d, gain: 0.03 * g, type: "bandpass", freq: 750, freqTo: 520, q: 1.3, attack: d * 0.4, release: d * 0.5, pan });
  const nail = (t, g = 1) => { click(ctx, sfx, t, 0.035 * g); tone(ctx, sfx, { t, dur: 0.035, freq: 900 + rnd() * 300, glideTo: 500, gain: 0.02 * g, release: 0.03 }); tone(ctx, sfx, { t, dur: 0.05, freq: 160, glideTo: 110, gain: 0.03 * g, release: 0.04 }); };
  const knock = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 210, glideTo: 150, gain: 0.14 * g, release: 0.1 }); tone(ctx, sfx, { t, dur: 0.5, freq: 1840, gain: 0.008 * g, release: 0.45 }); hiss(ctx, sfx, { t, dur: 0.05, gain: 0.06 * g, type: "bandpass", freq: 2400, q: 2 }); };   // knuckle on glass
  const relay = (t, g = 1) => { click(ctx, sfx, t, 0.16 * g); tone(ctx, sfx, { t, dur: 0.1, freq: 75, glideTo: 45, gain: 0.12 * g, release: 0.08 }); };
  const scream = (t, { g = 1.25, rate = 1, sub = 27 } = {}) => { if (has("scream")) sample("scream", t, { gain: g, bus: big, rate }); braam(ctx, big, t, sub, 0.45); impact(ctx, big, t, 0.95); screech(ctx, sfx, t, 0.9, 0.15); hiss(ctx, big, { t, dur: 0.6, gain: 0.2, type: "bandpass", freq: 2500, q: 0.5 }); tone(ctx, big, { t, dur: 0.3, freq: 95, glideTo: 55, gain: 0.3, release: 0.25 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.55 * g); screech(ctx, sfx, t, 0.6, 0.09 * g); tone(ctx, big, { t, dur: 1.6, freq: 41, gain: 0.14 * g, release: 1.4 }); };
  // a whistled tune (not a song anyone knows): a pure tone with breath on it; `near` 0..1 brings it closer (louder, brighter, centred)
  const TUNE = [[76, 0.5], [79, 0.5], [78, 0.35], [74, 0.65], [76, 0.5], [71, 0.9], [72, 0.4], [74, 0.4], [76, 0.4], [69, 1.0]];
  const whistle = (t0, t1, near0 = 0, near1 = 1, pan0 = -0.6, pan1 = 0) => { let t = t0, i = 0;
    while (t < t1 - 0.05) { const [m, d0] = TUNE[i % TUNE.length], d = Math.min(d0, t1 - t), k = (t - t0) / Math.max(0.1, t1 - t0), near = near0 + (near1 - near0) * k, pan = pan0 + (pan1 - pan0) * k, f = mtof(m + 12) * (1 + (rnd() - 0.5) * 0.006);
      tone(ctx, sfx, { t, dur: d * 0.92, freq: f * 0.985, glideTo: f, gain: 0.006 + 0.034 * near, attack: 0.05, release: Math.min(0.15, d * 0.3), cutoff: 2500 + 4000 * near, pan });
      hiss(ctx, sfx, { t, dur: d * 0.92, gain: 0.002 + 0.01 * near, type: "bandpass", freq: f, q: 9, attack: 0.05, release: 0.1, pan }); t += d; i++; } };

  // ===== hook: the store at 2 AM; long nails drumming on the counter (no reflection)... it bends down into your face
  const h1 = line("h1"), TD = h1.t + h1.edur + 0.32, TS = TD + 0.08, hk = shot("hook"), cl = shot("clip"), CUT = cl.t0 + 0.25;
  room(0, TS); rain(0, TS, 0.6, 1); drone(0, TS, 0.7, 25); tone(ctx, sfx, { t: TS + 0.4, dur: CUT - TS, freq: 3520, gain: 0.003, attack: 0.3, release: 0.5 });   // (ears ringing)
  for (let i = 0; i < 2; i++) for (let d = 0; d < 6; d++) for (let n = 0; n < 8; n++) { const t = (Math.PI / 2 + 2 * Math.PI * n - 1.7 * i + 0.9 * d) / 7 + 0.07; if (t > 0.05 && t < TD - 0.02) nail(t, 0.8 + (d === 0 ? 0.3 : 0)); }
  tone(ctx, music, { t: 0.4, dur: TS - 0.4, freq: mtof(94), glideTo: mtof(97), gain: 0.005, attack: 0.8, release: 0.03 }); tone(ctx, music, { t: 0.4, dur: TS - 0.4, freq: mtof(94) * 1.012, glideTo: mtof(97) * 1.012, gain: 0.005, attack: 0.8, release: 0.03 });
  hiss(ctx, sfx, { t: TD - 0.02, dur: 0.18, gain: 0.05, type: "bandpass", freq: 1200, freqTo: 300, q: 1, release: 0.1 });   // the coat folding
  scream(TS, { g: 1.35 }); glitch(ctx, sfx, TS, 0.3, 0.06);
  // ===== (silence: nothing at all for a second) ...
  // ===== the clipboard: pen on paper; "keeps": three flickers (relays, the hum cutting out)
  { const c = shot("clip"), c0 = c.t0 + c.lead - 0.35, kt = wordT("s2", /^keeps/i); room(c0, kt); rain(c0, E("down"), 0.55, 1); drone(c0, E("glass"), 0.8, 26);
    hiss(ctx, sfx, { t: c0 + 0.3, dur: 0.5, gain: 0.02, type: "bandpass", freq: 2600, q: 2, attack: 0.05, release: 0.2 });
    [0, 0.22, 0.44].forEach((d) => { relay(kt + d); relay(kt + d + 0.09, 0.6); }); room(kt + 0.53, E("down")); impact(ctx, big, kt + 0.44, 0.3); tone(ctx, big, { t: kt + 0.5, dur: 2.2, freq: 38, gain: 0.12, release: 1.8 }); }
  // ===== pump 4 out in the rain (louder: you're at the glass); a truck on Route 9, then one car far off, then no more traffic;
  // the thing at the fence: a thin high whine; it twitches
  const g = shot("glass"), PH = g.t0 + g.lead - 0.9;
  { rain(g.t0, PH, 1.1); hiss(ctx, sfx, { t: g.t0 - 0.3, dur: 2.2, gain: 0.06, type: "lowpass", freq: 600, freqTo: 1600, attack: 1.0, release: 1.0, pan: -0.6 }); tone(ctx, sfx, { t: g.t0 - 0.3, dur: 2.2, freq: 55, glideTo: 48, gain: 0.045, attack: 1.0, release: 1.0 });
    hiss(ctx, sfx, { t: g.t0 + 2.2, dur: 1.6, gain: 0.02, type: "lowpass", freq: 500, freqTo: 1000, attack: 0.8, release: 0.8, pan: 0.6 });
    tone(ctx, music, { t: g.t0 + 0.3, dur: PH - g.t0, freq: mtof(98), gain: 0.004, attack: 1.0, release: 0.3, pan: 0.4 }); hiss(ctx, sfx, { t: PH - 0.7, dur: 0.15, gain: 0.03, type: "bandpass", freq: 1300, q: 4 }); click(ctx, sfx, PH - 0.68, 0.06); }
  // ===== your reflection: your breathing; the reflection's breathing, out of step
  { const g0 = PH; for (let t = g0 + 0.2; t < g.t1; t += 2.2) breath(t, 1.5, 1.2); for (let t = g0 + 1.3; t < g.t1; t += 1.7) breath(t, 1.1, 0.8, 0.2);
    tone(ctx, music, { t: g0, dur: g.t1 - g0 + 0.3, freq: mtof(91), glideTo: mtof(95), gain: 0.005, attack: 1.2, release: 0.2 }); for (let t = g0 + 0.6; t < g.t1 + 1; t += 0.85) heartbeat(ctx, sfx, t, 0.2); }
  // ===== "look down." ... the hum stops. Nothing at all. You look up: SCREAM.
  const UP = S("cctv") + 2.0, TUP = UP + 0.15, hush = LE("s5") + 0.5; room(S("down"), hush); tone(ctx, sfx, { t: hush - 0.05, dur: 0.4, freq: 120, glideTo: 40, type: "sawtooth", gain: 0.01, cutoff: 900, release: 0.35 });
  heartbeat(ctx, sfx, hush + 0.4, 0.12); scream(TUP, { g: 1.4, rate: 0.9, sub: 25 }); hiss(ctx, big, { t: TUP, dur: 0.8, gain: 0.14, type: "highpass", freq: 1800 });
  // ===== the cameras: CCTV hiss and hum; CAM 1: it's standing behind you (a sting); the alarm
  { const c = shot("cctv"), L0 = c.t0 + c.lead, d = c.t1 - L0, a = L0 + d * 0.36, b = L0 + d * 0.58, r = shot("ray"), al1 = r.t0 + r.lead;
    hiss(ctx, sfx, { t: L0, dur: a - L0, gain: 0.014, type: "highpass", freq: 5000 }); buzz(ctx, sfx, L0, a - L0, 0.006); glitch(ctx, sfx, L0, 0.15, 0.05); glitch(ctx, sfx, a, 0.1, 0.04);
    room(a, b); rain(L0, al1, 0.5, 1); for (let t = a + 0.2; t < b + 1.5; t += 0.8) heartbeat(ctx, sfx, t, 0.22); drone(L0, al1, 1, 24);
    glitch(ctx, sfx, b, 0.12, 0.05); hiss(ctx, sfx, { t: b, dur: al1 - b, gain: 0.014, type: "highpass", freq: 5000 }); buzz(ctx, sfx, b, al1 - b, 0.006); sting(b + 0.5, 1); tone(ctx, music, { t: b + 0.5, dur: c.t1 - b, freq: mtof(97), glideTo: mtof(100), gain: 0.005, attack: 0.5, release: 0.05 });
    // ALARM: a two-tone siren through the store's tinny speaker
    for (let t = r.t0, i = 0; t < al1 - 0.05; t += 0.22, i++) tone(ctx, sfx, { t, dur: 0.2, freq: i % 2 ? 740 : 988, type: "square", gain: 0.035, cutoff: 3000, attack: 0.005, release: 0.02 });
    impact(ctx, big, r.t0, 0.35); }
  // ===== "Ray" at the door, in the rain: three knocks on the glass. A grin. The lunge (glass booms).
  { const r = shot("ray"), r0 = r.t0 + r.lead, HIT = S("dawn") + 0.3; rain(r0, HIT + 0.55, 1); room(r0, HIT + 0.55, 0.7); drone(r0, HIT, 1.1, 23);
    [r0 + 0.5, r0 + 0.95, r0 + 1.4].forEach((t) => knock(t)); for (let t = r0 + 2.2; t < HIT; t += 0.8) heartbeat(ctx, sfx, t, 0.26);
    tone(ctx, music, { t: r0 + 1, dur: HIT - r0 - 1, freq: mtof(93), glideTo: mtof(99), gain: 0.005, attack: 2, release: 0.03 });
    sting(HIT, 1.3); scream(HIT, { g: 1.1, rate: 1.12, sub: 29 }); tone(ctx, sfx, { t: HIT, dur: 1.4, freq: 1500, gain: 0.03, release: 1.3 }); tone(ctx, sfx, { t: HIT, dur: 1.1, freq: 2370, gain: 0.015, release: 1.0 }); }   // the glass rings
  // ===== dawn: birds; a cold piano; the rain gone
  { const d = shot("dawn"), d0 = d.t0 + 1.2; for (let t = d0 + 0.4; t < d.t1; t += 1.3 + rnd()) bird(ctx, sfx, t, 0.018); hiss(ctx, sfx, { t: d0, dur: d.t1 - d0, gain: 0.01, type: "lowpass", freq: 400, attack: 0.6 });
    [64, 60, 59, 55].forEach((n, i) => piano(ctx, music, d0 + 0.3 + i * 1.0, n, 0.03, 3)); pad(ctx, music, d0, d.t1 - d0 + 0.5, [40, 47, 52, 55], { gain: 0.025, cutoff: 600, attack: 1, release: 1, type: "triangle" }); }
  // ===== 5:01: the door chime, wrong (slow, flat, bending down); his steps; the jaw (wet, cracking)
  { const f = shot("five01"), b = wordT("s11", /^you're|perfect/i); room(f.t0, E("lock"), 0.6);
    for (const [dd, m] of [[0.05, 76], [0.75, 71]]) { tone(ctx, sfx, { t: f.t0 + dd, dur: 2.0, freq: mtof(m), glideTo: mtof(m - 1.4), gain: 0.06, attack: 0.004, release: 1.9 }); tone(ctx, sfx, { t: f.t0 + dd, dur: 1.4, freq: mtof(m) * 2.71, glideTo: mtof(m - 1.4) * 2.71, gain: 0.01, attack: 0.004, release: 1.3 }); tone(ctx, sfx, { t: f.t0 + dd, dur: 2.0, freq: mtof(m) * 1.013, gain: 0.03, attack: 0.004, release: 1.9 }); }
    for (let t = f.t0 + 0.35, i = 0; i < 6; t += 0.4, i++) step(ctx, sfx, t, 0.07, true);
    drone(f.t0 + 0.5, E("lock") + 0.2, 1.1, 22); for (let i = 0; i < 4; i++) { click(ctx, sfx, b + 0.3 + i * 0.05, 0.12); tone(ctx, sfx, { t: b + 0.3 + i * 0.05, dur: 0.04, freq: 600 + rnd() * 400, type: "square", gain: 0.01, cutoff: 2000, release: 0.03 }); }
    hiss(ctx, sfx, { t: b + 0.5, dur: 0.5, gain: 0.03, type: "bandpass", freq: 1100, q: 3, release: 0.3 }); tone(ctx, music, { t: b, dur: f.t1 - b + 0.2, freq: mtof(95), glideTo: mtof(101), gain: 0.005, attack: 1, release: 0.05 }); }
  // ===== the back door locks itself: the thumb turning; the bolt (CLUNK); the bulb buzzing, dying
  { const l = shot("lock"), kl = l.t0 + l.dur * 0.75; buzz(ctx, sfx, l.t0, l.dur - 0.25, 0.01); tone(ctx, sfx, { t: l.t0 + l.dur * 0.25, dur: l.dur * 0.5, freq: 340, glideTo: 300, type: "sawtooth", gain: 0.006, cutoff: 1600, attack: 0.1, release: 0.05 });
    impact(ctx, big, kl, 0.55); tone(ctx, sfx, { t: kl, dur: 0.15, freq: 160, glideTo: 90, gain: 0.2, release: 0.12 }); click(ctx, sfx, kl, 0.25); hiss(ctx, sfx, { t: kl, dur: 0.12, gain: 0.08, type: "bandpass", freq: 1800, q: 2 });
    braam(ctx, big, kl, 30, 0.22); const pop = l.t1 - 0.25; click(ctx, sfx, pop, 0.2); glitch(ctx, sfx, pop - 0.15, 0.15, 0.04); }
  // ===== one more rule: 11:00 again; the room tone; from the back room, whistling. Closer. Closer. It stops.
  const c = shot("cta"), STOP = c.t0 + 1.7, FIN = c.t0 + 2.5;
  { const r = shot("rule"); room(r.t0, STOP, 0.8); rain(r.t0, STOP, 0.45, 1); drone(r.t0 + 0.3, STOP, 1.2, 23); whistle(r.t0 + 0.6, STOP, 0.35, 2.8, -0.7, -0.05);
    for (let t = r.t0 + 1.0; t < STOP; t += 2.4) breath(t, 1.6, 1.0); for (let t = r.t0 + 2; t < STOP; t += 0.75) heartbeat(ctx, sfx, t, 0.16 + 0.1 * (t - r.t0) / (STOP - r.t0));
    for (let t = r.t0 + 1.2; t < STOP - 0.3; t += 1.05) step(ctx, sfx, t, 0.02 + 0.04 * (t - r.t0) / (STOP - r.t0)); }
  // silence (nothing; not even the room) ... it's beside you
  scream(FIN, { g: 1.45, rate: 0.86, sub: 24 }); glitch(ctx, sfx, FIN, 0.5, 0.1); hiss(ctx, big, { t: FIN, dur: 0.7, gain: 0.16, type: "highpass", freq: 1800 });
  // ===== Pulsebox over pump 4: the drone; the meter clicks over to 8.0; then, at the end, the whistle once more, close and dry
  { const L = c.t0 + c.lead; impact(ctx, big, L, 0.2); drone(L, dur, 0.6, 26); rain(L, dur - 1.1, 0.5); click(ctx, sfx, L + 0.9, 0.18); tone(ctx, sfx, { t: L + 0.9, dur: 0.1, freq: 1200, type: "square", gain: 0.012, cutoff: 3000, release: 0.06 }); tone(ctx, big, { t: L + 0.9, dur: 2, freq: 40, gain: 0.12, release: 1.8 });
    [57, 60, 63, 62].forEach((m, i) => piano(ctx, music, L + 1.2 + i * 1.3, m, 0.028, 3));
    const w0 = dur - 1.15; whistle(w0, dur - 0.08, 2.6, 2.6, 0.05, 0.05); }
  music.gain.setTargetAtTime(0, dur - 1.3, 0.15);
}
