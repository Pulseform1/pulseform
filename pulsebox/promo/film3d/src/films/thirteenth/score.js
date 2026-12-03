// The Thirteenth Camper: a music box plays the camp song (a little out of tune, more each time). The bunkhouse: the
// lantern's flame, crickets through the walls, a soft tick per count, and a sting on thirteen. Day: birds, wind in the
// pines, three hits for "never". The photo: three hits for "same", each lower. 3 a.m.: crickets, a slow heartbeat,
// the curtain in a gust. The woods: footsteps in dry leaves, an owl, the flashlight's click. Around him: a rising
// whine; paper rustles; the paper bending creaks, a riser, and the scream. The run, the door banging open. The count:
// a tick per number, a low note on twelve. His hands: paper crinkling, louder. Next summer: the song, the count, thirteen.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, click, screech, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const lEnd = (id) => { const l = line(id); return l.t + l.edur; };
  const wordT = (id, re, k = 0) => { const l = line(id), ws = l.words.filter((w) => re.test(w.w)); return (ws[Math.min(k, ws.length - 1)] || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);

  const night = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.016 * g, type: "lowpass", freq: 450, attack: 0.5, release: 0.5 });
    for (let t = t0 + 0.3; t < t1 - 0.2; t += 0.6 + rnd() * 1.2) for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.06, dur: 0.04, freq: 4300 + rnd() * 300, gain: 0.003 * g, release: 0.03, pan: rnd() * 1.4 - 0.7 }); };
  const dayAmb = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.012 * g, freq: 500, freqTo: 900, q: 0.4, attack: 0.4, release: 0.4 }); for (let t = t0 + 0.3; t < t1 - 0.3; t += 0.9 + rnd() * 1.3) bird(ctx, sfx, t, 0.016 * g); };
  const flame = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.008 * g, type: "lowpass", freq: 800, attack: 0.2, release: 0.2 }); for (let t = t0; t < t1; t += 0.12 + rnd() * 0.3) click(ctx, sfx, t, 0.006 * g); };
  const drone = (t0, t1, g = 1, root = 26) => { if (t1 - t0 < 0.3) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 7], { gain: 0.035 * g, cutoff: 260, attack: 1.2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62), gain: 0.0025 * g, attack: 2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62) * 1.007, gain: 0.0025 * g, attack: 2, release: 1 }); };
  // the music box: sine + a bright partial, a quick pluck; `off` detunes it (more each time it comes back)
  const mbox = (t, m, g = 1, off = 0) => { const f = mtof(m) * (1 + off * (rnd() - 0.3)); tone(ctx, music, { t, dur: 1.5, freq: f, gain: 0.02 * g, attack: 0.002, release: 1.4 }); tone(ctx, music, { t, dur: 0.6, freq: f * 3.01, gain: 0.006 * g, attack: 0.002, release: 0.5 }); tone(ctx, music, { t, dur: 0.3, freq: f * 5.4, gain: 0.002 * g, attack: 0.001, release: 0.25 }); };
  const SONG = [72, 76, 79, 76, 74, 72, 71, 72, 67, 71, 74, 72];
  const song = (t0, t1, g = 1, off = 0, beat = 0.36, slow = 0) => { let t = t0; for (let i = 0; t < t1 - 0.2; i++) { mbox(t, SONG[i % SONG.length], g, off); t += beat * (1 + slow * i); } };
  const leaves = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.13, gain: 0.05 * g, type: "bandpass", freq: 2200 + rnd() * 800, q: 0.7, attack: 0.01 }); step(ctx, sfx, t + 0.02, 0.05 * g, false); };
  const rustle = (t, d = 0.3, g = 1) => { for (let x = t; x < t + d; x += 0.025 + rnd() * 0.03) hiss(ctx, sfx, { t: x, dur: 0.03, gain: 0.03 * g * (0.5 + rnd()), type: "bandpass", freq: 2600 + rnd() * 2500, q: 1.5 }); };
  const breath = (t, d, g = 1, pan = 0) => hiss(ctx, sfx, { t, dur: d, gain: 0.03 * g, type: "bandpass", freq: 650, freqTo: 420, q: 1.3, attack: d * 0.4, release: d * 0.5, pan });
  const tick = (t, g = 1) => { click(ctx, sfx, t, 0.05 * g); tone(ctx, music, { t, dur: 0.5, freq: mtof(45), gain: 0.05 * g, release: 0.45 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.45 * g); screech(ctx, sfx, t, 0.5, 0.06 * g); tone(ctx, big, { t, dur: 1.6, freq: 41, gain: 0.13 * g, release: 1.4 }); };
  const hit = (t, m, g = 1) => { tone(ctx, big, { t, dur: 1.2, freq: mtof(m), glideTo: mtof(m) * 0.7, gain: 0.16 * g, release: 1.1 }); hiss(ctx, big, { t, dur: 0.5, gain: 0.05 * g, type: "lowpass", freq: 900, freqTo: 200 }); };
  const scream = (t, { g = 1.25, rate = 1, sub = 28 } = {}) => { if (has("scream")) sample("scream", t, { gain: g, bus: big, rate }); braam(ctx, big, t, sub, 0.42); impact(ctx, big, t, 0.9); screech(ctx, sfx, t, 0.9, 0.14); hiss(ctx, big, { t, dur: 0.6, gain: 0.2, type: "bandpass", freq: 2500, q: 0.5 }); };
  const owl = (t, g = 1) => [0, 0.32, 0.5].forEach((d, i) => tone(ctx, sfx, { t: t + d, dur: i ? 0.16 : 0.28, freq: 390 - i * 12, gain: 0.02 * g, attack: 0.04, release: 0.1, pan: -0.5 }));
  const flashClick = (t) => { click(ctx, sfx, t, 0.15); tone(ctx, sfx, { t, dur: 0.03, freq: 1400, type: "square", gain: 0.01, cutoff: 4000, release: 0.03 }); };

  // ===== the hook: the bunkhouse at lights out; the count ticks down the room ... thirteen
  { const h = shot("hook"), l1 = line("h1"), c0 = l1.t + 0.35, step_ = Math.min(0.26, (lEnd("h1") - c0 - 0.2) / 12), t13 = wordT("h2", /^thirteen/i);
    night(0, h.t1, 0.7); flame(0, t13, 1); song(0.05, t13 - 0.1, 0.8, 0.004);
    flashClick(0.1); for (let k = 0; k < 12; k++) tick(c0 + k * step_, 0.7);
    sting(t13, 1.1); hit(t13, 37, 1); for (let x = t13; x < t13 + 0.3; x += 0.06) click(ctx, sfx, x, 0.04);   // the lantern stutters
    drone(t13 + 0.2, h.t1 + 0.4, 0.8, 26); }
  // ===== the first day: birds, the pines; the song in daylight, slightly wrong
  { const a = shot("arrive"), half = a.t0 + a.dur * 0.5; dayAmb(a.t0, E("name"), 1); song(a.t0 + 0.2, half, 0.7, 0.008);
    tone(ctx, music, { t: half, dur: a.t1 - half + 0.3, freq: mtof(38), gain: 0.06, attack: 0.6, release: 0.4 }); tone(ctx, music, { t: half, dur: a.t1 - half + 0.3, freq: mtof(87), glideTo: mtof(88), gain: 0.004, attack: 0.8, release: 0.3 });
    hit(wordT("s2", /^ate/i) - 0.05, 40, 0.7); hit(wordT("s2", /^talked/i) - 0.05, 39, 0.8); sting(wordT("s2", /^blinked/i) - 0.1, 0.9);
    const n = shot("name"); song(n.t0 + 0.1, n.t1, 0.6, 0.015, 0.42); drone(n.t0, n.t1 + 0.3, 0.5, 27); }
  // ===== the photo: the room by day; three hits for "same", each one lower
  { const p = shot("photo"); hiss(ctx, sfx, { t: p.t0, dur: E("same") - p.t0, gain: 0.006, type: "lowpass", freq: 400, attack: 0.3, release: 0.3 }); dayAmb(p.t0, E("same"), 0.35);
    const yr = wordT("s4", /^(1987|nineteen)/i); tone(ctx, music, { t: yr, dur: S("same") - yr + 0.2, freq: mtof(86), glideTo: mtof(85), gain: 0.005, attack: 0.5, release: 0.3 }); hit(yr, 41, 0.6);
    [0, 1, 2].forEach((k) => { const t = wordT("s5", /^same/i, k) - 0.08; hit(t, 40 - k * 3, 0.8 + k * 0.25); if (k === 2) { braam(ctx, big, t, 27, 0.3); screech(ctx, sfx, t, 0.6, 0.05); } }); }
  // ===== 3 a.m.: crickets through the walls, a slow heart; the window bunk is empty, the curtain lifting
  { const w = shot("wake"); night(w.t0, E("empty"), 1); tone(ctx, sfx, { t: w.t0 + 0.45, dur: 0.08, freq: 2400, type: "square", gain: 0.008, cutoff: 5000, release: 0.05 }); tone(ctx, sfx, { t: w.t0 + 0.6, dur: 0.08, freq: 2400, type: "square", gain: 0.008, cutoff: 5000, release: 0.05 });
    drone(w.t0, E("empty") + 0.3, 0.8, 25); for (let t = w.t0 + 0.8; t < E("empty"); t += 1.1) heartbeat(ctx, sfx, t, 0.16);
    const e = shot("empty"); hiss(ctx, sfx, { t: e.t0 + 0.2, dur: 2.2, gain: 0.05, freq: 300, freqTo: 900, q: 0.5, attack: 0.9, release: 1.0, pan: -0.4 }); tone(ctx, music, { t: e.t0 + 0.3, dur: e.dur, freq: mtof(91), glideTo: mtof(90), gain: 0.004, attack: 1, release: 0.4 }); }
  // ===== the woods: the flashlight, footsteps in the leaves, an owl
  { const f = shot("follow"), f0 = f.t0; flashClick(f0 + 0.15); night(f0, E("front"), 0.8); drone(f0, E("bend"), 0.9, 24);
    for (let t = f0 + 0.3; t < f.t1; t += 0.5) leaves(t, 0.9); owl(f0 + f.dur * 0.55);
    const ed = shot("edge"); for (let t = ed.t0; t < ed.t1 - 0.6; t += 0.62) leaves(t, 0.7); for (let t = ed.t0 + 0.5; t < ed.t1; t += 0.95) heartbeat(ctx, sfx, t, 0.2);
    tone(ctx, music, { t: wordT("s9", /^facing/i), dur: 3, freq: mtof(93), glideTo: mtof(94), gain: 0.005, attack: 1, release: 0.6 }); }
  // ===== around him: slow steps circling, a rising whine; he doesn't turn; side-on, a sheet of paper
  { const a = shot("around"), n = shot("noturn"); for (let t = a.t0 + 0.2; t < n.t1 - 0.2; t += 0.7) leaves(t, 0.6); for (let t = a.t0; t < E("front"); t += 0.8) heartbeat(ctx, sfx, t, 0.24);
    tone(ctx, music, { t: a.t0, dur: n.t1 - a.t0 + 0.4, freq: mtof(84), glideTo: mtof(90), gain: 0.005, attack: 1.5, release: 0.3 }); hit(wordT("s11", /^turn/i) - 0.05, 39, 0.6);
    const th = shot("thin"); rustle(th.t0 + 0.1, 0.35, 0.8); hit(wordT("s12", /^paper/i) - 0.05, 36, 0.9); tone(ctx, music, { t: th.t0, dur: th.dur + 0.4, freq: mtof(98), gain: 0.003, attack: 0.3, release: 0.3 });
    const fr = shot("front"); song(fr.t0 + 0.3, fr.t1, 0.45, 0.03, 0.55); sting(wordT("s13", /^smiling/i) - 0.1, 0.7); }
  // ===== the paper bends toward him: creaks, a riser ... the scream
  { const b = shot("bend"), tS = b.t0 + b.E("s14") + 0.35; for (let t = b.t0 + 0.2; t < tS - 0.1; t += 0.35 + rnd() * 0.2) rustle(t, 0.15, 0.8);
    tone(ctx, sfx, { t: b.t0 + 0.2, dur: tS - b.t0 - 0.2, freq: 70, glideTo: 55, type: "sawtooth", gain: 0.012, cutoff: 400, attack: 0.6, release: 0.05 });
    riser(ctx, music, b.t0 + 0.1, tS - b.t0 - 0.12, 0.09); scream(tS, { g: 1.3, rate: 1.04, sub: 27 }); rustle(tS, 0.4, 1.6); }
  // ===== run: feet pounding, breathing, the heart
  { const r = shot("ran"), r0 = r.t0 + r.lead - 0.12; for (let t = r0 + 0.1; t < r.t1; t += 0.24) leaves(t, 1.3); for (let t = r0; t < r.t1; t += 0.5) breath(t, 0.35, 1.6); for (let t = r0; t < r.t1; t += 0.42) heartbeat(ctx, sfx, t, 0.24); }
  // ===== the door bangs open; the counselor; the count, a tick per number; twelve is a low note
  { const b = shot("burst"); impact(ctx, big, b.t0 + 0.05, 0.5); tone(ctx, big, { t: b.t0 + 0.05, dur: 0.4, freq: 90, glideTo: 50, gain: 0.25, release: 0.3 }); click(ctx, sfx, b.t0 + 0.05, 0.3); hiss(ctx, sfx, { t: b.t0 + 0.25, dur: 0.15, gain: 0.04, type: "lowpass", freq: 1200 });
    for (let t = b.t0 + 0.3; t < b.t1 * 0.5 + b.t0 * 0.5; t += 0.5) breath(t, 0.35, 1.3); night(b.t0, E("hands"), 0.5); drone(b.t0 + 0.5, E("hands") + 0.4, 0.7, 26);
    flashClick(S("count") + 0.05);
    ["one", "two", "three"].forEach((w) => tick(wordT("s17", new RegExp("^" + w, "i")) - 0.05, 1));
    tick(wordT("s18", /^eleven/i) - 0.05, 1); const tw = wordT("s18", /^twelve/i) - 0.05; tick(tw, 1); hit(tw, 34, 0.9); tone(ctx, music, { t: tw, dur: 2.5, freq: mtof(87), glideTo: mtof(86), gain: 0.005, attack: 0.3, release: 0.8 });
    const h = shot("here"); flashClick(h.t0 + h.dur * 0.55); song(h.t0 + 0.2, h.t1, 0.4, 0.02, 0.5);
    const d = shot("door"); for (let t = d.t0; t < d.t1; t += 1.0) heartbeat(ctx, sfx, t, 0.2); tone(ctx, music, { t: d.t0, dur: d.dur, freq: mtof(91), glideTo: mtof(92), gain: 0.004, attack: 1, release: 0.3 }); }
  // ===== his hands: paper. crinkling, louder; side-on, a sliver
  { const h = shot("hands"), tp = wordT("s21", /^paper/i), turn = h.t1 - 0.9; for (let t = tp - 0.6; t < h.t1; t += 0.22 - (t - tp) * 0.02) rustle(t, 0.12, 0.5 + clampK((t - tp) / 1.5));
    hit(tp - 0.05, 36, 0.9); riser(ctx, music, tp, turn - tp, 0.06); whoosh(ctx, sfx, turn, 0.4, 0.06, 0.3); sting(turn + 0.3, 0.9); }
  // ===== next summer: birds, the camp song, the count goes fast ... thirteen
  { const n = shot("next"), t13 = wordT("s22", /^thirteen/i) - 0.1, step_ = Math.min(0.15, (t13 - n.t0 - 0.4) / 12); dayAmb(n.t0, n.t1, 1); song(n.t0 + 0.1, t13, 0.75, 0.012, 0.3);
    for (let k = 0; k < 12; k++) tick(n.t0 + 0.25 + k * step_, 0.5); sting(t13, 1.1); hit(t13, 36, 1.1); braam(ctx, big, t13, 26, 0.25); }
  // ===== would you follow him? dusk, the song very slow and out of tune
  { const a = shot("ask"); night(a.t0, a.t1, 0.6); drone(a.t0, a.t1 + 0.3, 0.7, 25); song(a.t0 + 0.2, a.t1, 0.5, 0.05, 0.6, 0.04); }
  // ===== Pulsebox
  { const c = shot("cta"); impact(ctx, big, c.t0, 0.22); drone(c.t0, dur, 0.5, 26); song(c.t0 + 0.4, dur - 1.2, 0.5, 0.004, 0.36); mbox(dur - 1.0, 61, 0.7, 0.06); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
const clampK = (x) => Math.max(0, Math.min(1, x));
