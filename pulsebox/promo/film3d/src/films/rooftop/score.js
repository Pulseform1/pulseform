// DON'T LOOK DOWN: a storm-chase drum & bass track at 172 bpm in D minor (a rolling breakbeat, a growling reese bass, a
// driving string ostinato) under constant rain. Every move gets its own hit: the jump's whoosh and landing thud, the
// vault's hand slap, the slide's long scrape, the wall run's quick footsteps, the zip-line's metal whine. Thunder for
// the storm; the drone's angry electric buzz, its charge-up and zap; heartbeats and a held chord for the slow-motion
// leap; a dead stop for "too short"; a hand catching the ledge; then the track comes back huge for 1,001 metres.
import { mtof, rnd, tone, hiss, pad, impact, whoosh, click, riser, kick, snare, hat, braam, heartbeat, step } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const BPM = 172, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D minor: Dm Bb F C)
  const ROOT = [38, 34, 41, 36];
  // a two-step break: kick on 1 and the "and" of 2, snare on 2 and 4, ghost snares, sixteenth hats
  const KP = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], SP = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], GP = [0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1];
  const drums = (t0, t1, g = 1, full = true) => { if (t1 - t0 < 0.1) return; let i = 0;
    for (let t = t0; t < t1 - 0.02; t += b / 4, i++) { const k = i % 16;
      if (KP[k]) kick(ctx, music, t, 0.55 * g); if (SP[k]) snare(ctx, music, t, 0.22 * g); if (full && GP[k]) snare(ctx, music, t, 0.05 * g);
      if (full || k % 2 === 0) hat(ctx, music, t, (k % 4 === 2 ? 0.04 : 0.022) * g, k === 14); } };
  const bass = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; let i = 0;
    for (let t = t0; t < t1 - 0.05; t += b * 2, i++) { const m = ROOT[Math.floor(i / 2) % 4], d = Math.min(b * 2, t1 - t);
      for (const dt of [-9, 9]) tone(ctx, music, { t, dur: d * 0.95, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.07 * g, cutoff: 420, cutoffTo: 900, q: 2, attack: 0.01, release: 0.08 });
      tone(ctx, music, { t, dur: d * 0.95, freq: mtof(m - 12), type: "sine", gain: 0.12 * g, attack: 0.01, release: 0.08 }); } };
  // the strings: a nervous sixteenth-note ostinato
  const strings = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; let i = 0; for (let t = t0; t < t1 - 0.05; t += b / 2, i++) { const r = ROOT[Math.floor(i / 8) % 4] + 26, m = r + [0, 3, 7, 3, 10, 7, 3, 7][i % 8];
      tone(ctx, music, { t, dur: b * 0.45, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 2400, attack: 0.01, release: b * 0.3 }); } };
  const hit = (t, notes = [50, 53, 57], g = 1) => notes.forEach((m) => { tone(ctx, music, { t, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.045 * g, cutoff: 2200, attack: 0.004, release: 0.4 }); tone(ctx, music, { t, dur: 0.5, freq: mtof(m) * 1.006, type: "sawtooth", gain: 0.03 * g, cutoff: 1800, attack: 0.004, release: 0.4 }); });
  const slam = (t, g = 0.5) => { impact(ctx, big, t, g); kick(ctx, music, t, 0.7); hit(t, [38, 50, 53, 57], 1.2); };
  const held = (t0, t1, g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, [38, 45, 50, 53, 57], { gain: 0.045 * g, cutoff: 1200, attack: 0.2, release: 0.6 }); };
  const band = (t0, t1, g = 1) => { drums(t0, t1, g); bass(t0, t1, g); strings(t0, t1, 0.8 * g); };

  // ---------------------------------------------------------------- the storm, the moves, the drone
  const rain = (t0, t1, g = 0.05) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "highpass", freq: 3500, attack: 0.3, release: 0.4 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g * 0.6, type: "bandpass", freq: 900, q: 0.3, attack: 0.3, release: 0.4 }); };
  const thunder = (t, g = 1) => { hiss(ctx, big, { t, dur: 0.12, gain: 0.25 * g, type: "highpass", freq: 1500 }); hiss(ctx, big, { t: t + 0.05, dur: 2.6, gain: 0.22 * g, type: "lowpass", freq: 400, freqTo: 120, attack: 0.05, release: 2.2 });
    tone(ctx, big, { t: t + 0.05, dur: 2.4, freq: 45, glideTo: 30, gain: 0.2 * g, attack: 0.05, release: 2.2 }); for (let k = 0; k < 6; k++) hiss(ctx, big, { t: t + 0.2 + k * 0.25 + rnd() * 0.15, dur: 0.5, gain: 0.06 * g, type: "lowpass", freq: 300 }); };
  const drone = (t0, t1, g = 0.02) => { if (t1 - t0 < 0.05) return; for (const [f, w] of [[180, 1], [183.5, 0.8], [360, 0.4]]) tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f, type: "sawtooth", gain: g * w, cutoff: 1800, attack: 0.2, release: 0.2 });
    hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g * 1.4, freq: 1200, q: 2, attack: 0.2, release: 0.2 }); };
  const zap = (t, g = 1) => { tone(ctx, sfx, { t: t - 0.35, dur: 0.35, freq: 300, glideTo: 2400, type: "sawtooth", gain: 0.02 * g, cutoff: 5000, attack: 0.05, release: 0.02 });
    for (let x = t; x < t + 0.45; x += 0.025) tone(ctx, sfx, { t: x, dur: 0.025, freq: 900 + rnd() * 2600, type: "square", gain: 0.05 * g * (1 - (x - t) / 0.45), cutoff: 7000, attack: 0.001, release: 0.02 });
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.12 * g, freq: 4000, q: 0.8, release: 0.35 }); impact(ctx, big, t, 0.25 * g); };
  const feet = (t0, t1, g = 0.1, rate = b) => { for (let t = t0; t < t1 - 0.02; t += rate) step(ctx, sfx, t + rnd() * 0.01, g * (0.8 + rnd() * 0.3), true); };
  const land = (t, g = 1) => { kick(ctx, sfx, t, 0.35 * g); step(ctx, sfx, t, 0.25 * g, true); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.06 * g, type: "lowpass", freq: 1200, release: 0.2 }); };
  const slap = (t) => { hiss(ctx, sfx, { t, dur: 0.05, gain: 0.25, type: "highpass", freq: 1800 }); tone(ctx, sfx, { t, dur: 0.06, freq: 260, glideTo: 150, gain: 0.12, release: 0.05 }); tone(ctx, sfx, { t, dur: 0.4, freq: 210, gain: 0.03, type: "triangle", release: 0.35 }); };
  const scrape = (t, d) => { hiss(ctx, sfx, { t, dur: d, gain: 0.1, freq: 1800, freqTo: 700, q: 1.2, attack: 0.02, release: 0.2 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, type: "lowpass", freq: 600, attack: 0.02, release: 0.2 }); };
  const whine = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 700, glideTo: 1500, type: "sawtooth", gain: 0.018, cutoff: 4000, attack: 0.08, release: 0.2 }); hiss(ctx, sfx, { t, dur: d, gain: 0.06, freq: 2500, freqTo: 5000, q: 2, attack: 0.08, release: 0.2 }); };
  const ding = (t, hi = false) => [0, 7, 12].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.045, dur: 0.25, freq: mtof((hi ? 84 : 79) + m), type: "square", gain: 0.02, cutoff: 5000, release: 0.18 }));
  const S = (id) => shot(id);

  rain(0, dur - 0.2, 0.045);
  // ===== hook: straight in with the track and the drone right behind him; the edge reveal stops everything
  { const s = S("hook"), re = wordT("h1", /^roof/i) - 0.1; slam(s.t0 + 0.02, 0.5); thunder(wordT("h1", /^behind/i) - 0.1, 0.8); band(s.t0, re, 1); feet(s.t0, re, 0.1, b);
    drone(s.t0, re, 0.025); braam(ctx, big, re, 26, 0.35); held(re, s.t1, 1); whoosh(ctx, sfx, re, 1.0, 0.2); riser(ctx, music, s.t1 - 0.9, 0.9, 0.07); }
  // ===== the room: rain on the window, keys, a low pulse; the dive into the game
  { const s = S("setup"), dive = s.t1 - 0.5; thunder(s.t0 + s.dur * 0.35, 0.6); drums(s.t0, dive, 0.35, false); bass(s.t0, dive, 0.5);
    for (let t = s.t0 + 0.1; t < dive; t += 0.07 + rnd() * 0.07) click(ctx, sfx, t, 0.03); hit(wordT("s1", /^best/i), [50, 53, 57], 0.7); hit(wordT("s1", /^ghost/i), [46, 50, 53], 0.8);
    whoosh(ctx, sfx, dive - 0.4, 0.5, 0.25); slam(dive, 0.35); band(dive, s.t1, 0.9); }
  // ===== the run: every move on its word
  { const s = S("jump"), j = wordT("s2", /^jump/i); band(s.t0, S("zip").t1, 1); feet(s.t0, j, 0.1, b); whoosh(ctx, sfx, j, 0.5, 0.25); land(j + 0.5); ding(j + 0.5); feet(j + 0.6, s.t1, 0.09, b); }
  { const s = S("vault"), v = wordT("s3", /^over/i); feet(s.t0, v - 0.1, 0.1, b); slap(v - 0.05); whoosh(ctx, sfx, v, 0.35, 0.2); land(v + 0.25, 0.8); ding(v + 0.1); feet(v + 0.4, s.t1, 0.09, b); }
  { const s = S("slide"), sl = wordT("s4", /^under/i) + 0.05; feet(s.t0, sl - 0.05, 0.1, b); scrape(sl, 0.5); ding(sl + 0.1); feet(sl + 0.55, s.t1, 0.09, b); }
  { const s = S("wallrun"), w = wordT("s5", /^wall/i); feet(s.t0, w, 0.1, b); feet(w, w + 1.1, 0.12, b / 2); whoosh(ctx, sfx, w, 1.1, 0.15); ding(w + 0.1); land(w + 1.15, 0.8); feet(w + 1.2, s.t1, 0.09, b); }
  { const s = S("zip"), z = wordT("s6", /^zip/i); feet(s.t0, z - 0.25, 0.1, b); click(ctx, sfx, z - 0.2, 0.3); whine(z - 0.2, s.t1 - z + 0.6); ding(z, true); thunder(z + 0.35, 0.7); }
  // ===== the storm: the track drops to a heavy half-time; a huge bolt; the drone rising out of the rain
  { const s = S("storm"); thunder(s.t0 + 0.12, 1.3); thunder(s.t0 + s.dur * 0.7, 0.8); braam(ctx, big, s.t0 + 0.12, 26, 0.35); drone(s.t0 + 0.3, S("leap").t1, 0.022);
    for (let t = s.t0; t < s.t1 - 0.05; t += b * 2) kick(ctx, music, t, 0.5); bass(s.t0, s.t1, 1.1); held(s.t0, s.t1, 0.8); }
  // ===== the slip: a stumble, a gasp of silence, the drone's charge and the zap that just misses
  { const s = S("slip"), sl = wordT("s8", /^slip/i), on = wordT("s8", /^drone/i) - 0.3; feet(s.t0, sl - 0.1, 0.1, b); scrape(sl - 0.1, 0.25); step(ctx, sfx, sl + 0.1, 0.2, true); step(ctx, sfx, sl + 0.25, 0.15, true);
    heartbeat(ctx, sfx, sl + 0.3, 0.5); drone(on - 0.4, s.t1, 0.03); zap(on + 0.15, 1); ding(on + 0.3); band(on + 0.2, s.t1, 0.9); feet(on + 0.4, s.t1, 0.1, b); }
  // ===== 990 m: everything at full tilt; the ghost's jump; the gap from above (the track pulls back, wind)
  { const s = S("gap"), g2 = wordT("s9", /^one/i); band(s.t0, s.t1 - 0.3, 1.1); feet(s.t0, s.t1, 0.1, b); hit(wordT("s9", /^ninety/i), [50, 53, 57], 0.8); hit(g2, [46, 50, 53, 58], 1);
    hiss(ctx, sfx, { t: g2, dur: s.t1 - g2, gain: 0.06, type: "bandpass", freq: 500, q: 0.4, attack: 0.3, release: 0.2 }); riser(ctx, music, s.t1 - 1.2, 1.2, 0.09); }
  // ===== the leap: slow motion (held chord, heartbeats, wind), thunder behind him
  { const s = S("leap"); slam(s.t0, 0.4); held(s.t0, S("short").t1, 1.3); heartbeat(ctx, sfx, s.t0 + 0.2, 0.5); heartbeat(ctx, sfx, s.t0 + 0.9, 0.5); thunder(s.t0 + s.dur * 0.35, 0.7);
    whoosh(ctx, sfx, s.t0, s.dur + 0.5, 0.2); tone(ctx, sfx, { t: s.t0, dur: s.dur, freq: 60, glideTo: 45, type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.1, release: 0.2 }); }
  // ===== too short: a falling sting
  { const s = S("short"); hit(s.t0, [38, 44, 50], 1.2); tone(ctx, music, { t: s.t0, dur: s.dur + 0.2, freq: mtof(62), glideTo: mtof(50), type: "sawtooth", gain: 0.03, cutoff: 1800, attack: 0.02, release: 0.3 }); heartbeat(ctx, sfx, s.t0 + 0.3, 0.55); }
  // ===== fingertips: the slap of the catch, a tiny scrape; silence and rain
  { const s = S("grab"); slap(s.t0); impact(ctx, big, s.t0, 0.45); scrape(s.t0 + 0.05, 0.3); heartbeat(ctx, sfx, s.t0 + 0.6, 0.5); }
  // ===== up and past the ghost: the track comes back bigger than ever; a chime for "You passed your best!"
  { const s = S("up"), pg = wordT("s13", /^past/i) - 0.2, n = wordT("s13", /^one/i); step(ctx, sfx, s.t0 + 0.35, 0.2, true); land(s.t0 + 0.7, 0.8); riser(ctx, music, s.t0, 0.7, 0.08);
    slam(s.t0 + 0.7, 0.55); band(s.t0 + 0.7, s.t1, 1.2); feet(s.t0 + 0.75, s.t1, 0.09, b); ding(pg, true); ding(pg + 0.2, true); hit(n, [50, 53, 57, 62], 1.3); impact(ctx, big, n, 0.4); }
  // ===== the room: the two of them yelling (a crowd-ish cheer), the beat under it
  { const s = S("room"); hiss(ctx, sfx, { t: s.t0, dur: 1.8, gain: 0.07, freq: 1500, q: 0.4, attack: 0.05, release: 1.0 }); for (let k = 0; k < 8; k++) tone(ctx, sfx, { t: s.t0 + rnd() * 0.4, dur: 0.5 + rnd() * 0.6, freq: 500 + rnd() * 600, glideTo: 700 + rnd() * 800, type: "sawtooth", gain: 0.008, cutoff: 2200, attack: 0.03, release: 0.4 });
    band(s.t0, s.t1, 0.8); }
  // ===== Pulsebox: one more hit and out
  { const s = S("cta"); slam(s.t0 + 0.05, 0.5); band(s.t0 + 0.05, dur - 0.4, 0.9); hit(dur - 0.6, [38, 50, 53, 57, 62], 1.3); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
