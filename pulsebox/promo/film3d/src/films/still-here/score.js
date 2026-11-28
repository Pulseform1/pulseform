// Still Here: almost no music. The hum of his room, a clock, the fluorescent buzz and far-off bangs of the hospital, its
// breathing from the corner, his name whispered (processed from the narrator's voice), and the phone's flash: the whine
// of it charging, the shutter, the pop. Dead silence before the scare, then a scream (FSD50K, CC0), a braam and a hit.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, chime, click, step, screech, groan, buzz } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);
  const roomTone = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.012 * g, type: "lowpass", freq: 900, attack: 0.3, release: 0.3 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 60, gain: 0.012 * g, attack: 0.3, release: 0.3 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 120, gain: 0.004 * g, attack: 0.3, release: 0.3 }); };
  const clock = (t0, t1, g = 0.03) => { for (let t = t0 + 0.2; t < t1; t += 1.0) { click(ctx, sfx, t, g); click(ctx, sfx, t + 0.5, g * 0.6); } };
  const creak = (t, g = 0.05) => { const f = 160 + rnd() * 120; tone(ctx, sfx, { t, dur: 0.9, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: g * 0.4, cutoff: 700, attack: 0.1, release: 0.3 }); hiss(ctx, sfx, { t, dur: 0.8, gain: g * 0.5, freq: 600, q: 8, attack: 0.1 }); };
  const breath = (t0, t1, g = 0.05) => { for (let t = t0; t < t1 - 0.6; t += 2.6) { hiss(ctx, sfx, { t, dur: 1.1, gain: g, freq: 700, freqTo: 1000, q: 2, attack: 0.5, pan: -0.3 }); hiss(ctx, sfx, { t: t + 1.25, dur: 1.2, gain: g * 1.2, freq: 900, freqTo: 500, q: 2.5, attack: 0.15, pan: -0.3 }); tone(ctx, sfx, { t: t + 1.25, dur: 1.0, freq: 95, glideTo: 70, type: "sawtooth", gain: g * 0.15, cutoff: 400, attack: 0.1, release: 0.4 }); } };   // wet, slow, too close
  const hospital = (t0, t1) => { if (t1 - t0 < 0.1) return; buzz(ctx, sfx, t0, t1 - t0, 0.012); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.014, type: "lowpass", freq: 500, attack: 0.3, release: 0.3 });
    for (let t = t0 + 1.2 + rnd(); t < t1 - 0.5; t += 2.5 + rnd() * 2) { impact(ctx, sfx, t, 0.07); hiss(ctx, sfx, { t, dur: 0.4, gain: 0.03, freq: 300, q: 4 }); } };   // something far away, banging
  const drone = (t0, t1, g = 1, root = 25) => { if (t1 - t0 < 0.2) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 7], { gain: 0.05 * g, cutoff: 260, attack: 1.2, release: 1 });
    tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 63), gain: 0.004 * g, attack: 2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 63) * 1.006, gain: 0.004 * g, attack: 2, release: 1 }); };   // two high tones beating against each other
  const charge = (t, d = 0.45) => tone(ctx, sfx, { t: t - d, dur: d, freq: 1800, glideTo: 6200, gain: 0.012, attack: d * 0.8, release: 0.02 });   // the flash charging
  const flash = (t, g = 1) => { click(ctx, sfx, t, 0.3 * g); hiss(ctx, sfx, { t, dur: 0.09, gain: 0.12 * g, type: "highpass", freq: 3000 }); tone(ctx, sfx, { t, dur: 0.12, freq: 5200, glideTo: 2000, gain: 0.02 * g, release: 0.08 }); };
  const sting = (t, g = 0.3) => { impact(ctx, big, t, g); tone(ctx, big, { t, dur: 1.6, freq: 41, glideTo: 30, gain: g * 0.5, release: 1.4 }); screech(ctx, sfx, t, 0.9, g * 0.18); };
  const scare = (t) => { if (has("scream")) sample("scream", t, { gain: 1.2, bus: big }); braam(ctx, big, t, 29, 0.45); impact(ctx, big, t, 0.95); screech(ctx, sfx, t, 1.0, 0.16); hiss(ctx, big, { t, dur: 0.7, gain: 0.22, type: "bandpass", freq: 2500, q: 0.5 }); glitch(ctx, sfx, t, 0.7, 0.07); };

  // ===== hook: three flashes in a dark room; the last one is its face
  { const s = shot("hook"), f = [0.12, Math.max(0.7, wordT("h01", /^flashed/i) - s.t0 + 0.05), Math.max(1.4, wordT("h01", /^closer/i) - s.t0 - 0.12)].map((x) => s.t0 + x);
    roomTone(s.t0, f[2], 0.6); f.forEach((x, i) => { if (i) charge(x, 0.4); flash(x, 1); if (i < 2) sting(x, 0.12 + i * 0.08); }); heartbeat(ctx, sfx, f[0] + 0.3, 0.3); heartbeat(ctx, sfx, f[1] + 0.25, 0.35);
    scare(f[2]); }
  // ===== his room: the title in silence; its breathing while it watches him; the clock; the game's hum from his headphones
  { const s = shot("room"); impact(ctx, big, s.t0 + 0.05, 0.25); tone(ctx, sfx, { t: s.t0 + 0.05, dur: 0.8, freq: 1300, glideTo: 200, type: "square", gain: 0.012, cutoff: 2500, release: 0.4 });
    const mid = wordT("n01", /^horror/i) - 0.2; roomTone(s.t0 + s.lead, E("off"), 1); clock(s.t0 + s.lead, E("off"), 0.025); breath(s.t0 + s.lead, mid, 0.045); drone(s.t0 + s.lead, E("game"), 0.6, 25); creak(mid + 1.2, 0.04); }
  // ===== the game (through his headphones, so: the hospital) and the note
  { const g0 = S("game"), n1 = E("note"); hospital(g0, n1); for (let t = g0 + 0.3; t < n1 - 0.6; t += 0.62) step(ctx, sfx, t, 0.035, true);
    const wp = wordT("n02", /^power/i) - 0.1, wg = wordT("n02", /^go/i) - 0.1; chime(ctx, sfx, wp - 0.5, 0.025); [0, 0.12, 0.24].forEach((d) => click(ctx, sfx, wp + 0.4 + d, 0.08)); tone(ctx, sfx, { t: wg, dur: 1.4, freq: 55, glideTo: 70, type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.3, release: 0.4 });   // fuse in, the elevator powers up
    const wt = wordT("n02", /^that/i); tone(ctx, sfx, { t: wt, dur: 2.2, freq: mtof(85), glideTo: mtof(84), gain: 0.008, attack: 1.2, release: 0.6 });   // the doll
    drone(S("note"), n1, 0.8, 24); hiss(ctx, sfx, { t: S("note") + 0.2, dur: 0.5, gain: 0.03, freq: 2000, q: 1.5 });   // paper
    for (let t = n1 - 0.55; t < n1; t += 0.06) click(ctx, sfx, t, 0.04 + rnd() * 0.04); }   // the flashlight dies
  // ===== the whisper (in his headphones), the headphones off (and then nothing, just the room), the whisper from the corner
  { const e5 = line("n05").t + line("n05").edur; drone(S("whisper"), e5 + 0.2, 0.9, 25); heartbeat(ctx, sfx, line("n05").t + 1.0, 0.25); heartbeat(ctx, sfx, line("n05").t + 1.9, 0.28);
    if (has("whisper-near")) sample("whisper-near", e5 + 0.35, { gain: 1.0, pan: -0.55 }); tone(ctx, sfx, { t: e5 + 0.35, dur: 1.2, freq: 40, gain: 0.08, attack: 0.05, release: 1 });
    const o = S("off"); hiss(ctx, sfx, { t: o + line("n06").t - o + 1.2, dur: 0.6, gain: 0.03, freq: 1500, q: 2, attack: 0.2 });   // the headphones, sliding off
    const e7 = line("n07").t + line("n07").edur; creak(line("n07").t + 0.6, 0.05); drone(line("n07").t, E("corner"), 1.1, 24); for (let t = line("n07").t + 0.3; t < E("camera"); t += 0.8 - Math.min(0.35, (t - line("n07").t) * 0.03)) heartbeat(ctx, sfx, t, 0.26);
    if (has("whisper-room")) sample("whisper-room", e7 + 0.3, { gain: 1.1, pan: -0.85 }); sting(e7 + 0.3, 0.14);
    const e1 = line("e01").t - 0.3; buzz(ctx, sfx, e1 + 0.9, 0.6, 0.05); glitch(ctx, sfx, e1 + 0.9, 0.6, 0.05); tone(ctx, big, { t: e1 + 0.95, dur: 1.2, freq: 36, gain: 0.18, release: 1.1 }); }   // the monitor flickers
  // ===== the phone goes up: his breath, the drone thins to a single high tone; then silence
  { const s = shot("camera"); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(95), gain: 0.005, attack: 1.5, release: 0.2 }); hiss(ctx, sfx, { t: line("n08").t + 1.0, dur: 0.5, gain: 0.02, freq: 800, q: 1, attack: 0.1 }); hiss(ctx, sfx, { t: line("n08").t + 2.0, dur: 0.7, gain: 0.025, freq: 700, q: 1, attack: 0.3 }); }
  // ===== flash: nothing. flash: it's halfway. flash: its face. Then nothing at all.
  { const s = shot("after"), f = [0.35, 1.55, 2.75].map((x) => s.t0 + x); roomTone(s.t0, f[2], 0.5);
    f.forEach((x, i) => { charge(x, i === 2 ? 0.9 : 0.45); flash(x, 1); }); sting(f[1], 0.3); heartbeat(ctx, sfx, f[0] + 0.4, 0.3); for (let t = f[1] + 0.4; t < f[2] - 0.1; t += 0.3) heartbeat(ctx, sfx, t, 0.35);
    hiss(ctx, sfx, { t: f[1] + 0.5, dur: 0.6, gain: 0.04, freq: 400, q: 1, attack: 0.3, pan: -0.2 }); for (let t = f[1] + 0.55; t < f[2] - 0.05; t += 0.3) step(ctx, sfx, t, 0.05, false);   // it's coming
    scare(f[2]);
    // the morning: birds outside, the game's hum, the elevator on floor nine
    const m0 = s.t0 + s.lead + 0.3, n10 = line("n10").t - 0.3, nm = wordT("n10", /^jay/i) - 0.12; roomTone(m0, n10, 0.7); for (let t = m0 + 0.5; t < n10; t += 1.3) tone(ctx, sfx, { t, dur: 0.12, freq: 3200 + rnd() * 900, glideTo: 4200, gain: 0.006, release: 0.08 });
    hospital(n10, dur - 0.2); [76, 72].forEach((m, i) => tone(ctx, sfx, { t: n10 + 0.1 + i * 0.35, dur: 1.6, freq: mtof(m) * 0.94, gain: 0.03, release: 1.4 }));   // ding (flat)
    hiss(ctx, sfx, { t: n10 + 0.3, dur: 1.4, gain: 0.03, type: "lowpass", freq: 600, attack: 0.2 }); drone(n10, E("after"), 1.1, 23);
    sting(nm, 0.45); if (has("whisper-near")) sample("whisper-near", nm + 0.05, { gain: 0.7, pan: 0.4 }); }
  // ===== Pulsebox, and one last look
  { const s = shot("cta"); impact(ctx, big, s.t0, 0.25); drone(s.t0, dur, 0.7, 25); [57, 60, 64, 63].forEach((m, i) => piano(ctx, music, s.t0 + 0.5 + i * 1.3, m, 0.035, 3));
    const last = dur - 0.5; if (has("whisper-near")) sample("whisper-near", last - 0.75, { gain: 1.0, pan: -0.6 }); if (has("scream")) sample("scream", last, { gain: 0.9, bus: big }); impact(ctx, big, last, 0.7); screech(ctx, sfx, last, 0.4, 0.12); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
