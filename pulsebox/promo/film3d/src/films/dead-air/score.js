// Dead Air: no music, like the game. The house: hum, creaks, the bulbs' electric buzz and crackle when they flicker; the EMF
// beeping faster; the spirit box sweeping through static; "UNDER" (the narrator's word, crushed through a radio); her joints
// cracking as she crawls; bare feet on wood; a phone buzzing; silence; then a scream (FSD50K, CC0) and a braam.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, chime, click, step, screech, buzz } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);
  const lit = (t, i = 0) => (Math.sin(t * 43 + i * 7) + Math.sin(t * 17.3 + i * 3) * 0.9 + Math.sin(t * 5.1)) > 0.6;
  const house = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.014 * g, type: "lowpass", freq: 500, attack: 0.3, release: 0.3 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 50, gain: 0.012 * g, attack: 0.4, release: 0.3 });
    for (let t = t0 + 0.8 + rnd(); t < t1 - 0.6; t += 2.2 + rnd() * 2.5) { const f = 140 + rnd() * 140; tone(ctx, sfx, { t, dur: 0.7, freq: f, glideTo: f * 0.75, type: "sawtooth", gain: 0.012 * g, cutoff: 600, attack: 0.1, release: 0.3, pan: rnd() * 1.4 - 0.7 }); } };   // the house settling
  const flick = (t0, t1, g = 1) => { for (let t = t0, last = null; t < t1; t += 1 / 60) { const on = lit(t, 0); if (on !== last) { hiss(ctx, sfx, { t, dur: 0.03, gain: 0.05 * g, type: "highpass", freq: 3000 }); tone(ctx, sfx, { t, dur: 0.04, freq: 120, type: "square", gain: 0.02 * g, cutoff: 900, release: 0.03 }); last = on; } }
    buzz(ctx, sfx, t0, t1 - t0, 0.02 * g); };   // the bulbs: buzz and crackle on every flicker
  const cracks = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.12 + rnd() * 0.2) { click(ctx, sfx, t, 0.07 * g); tone(ctx, sfx, { t, dur: 0.03, freq: 900 + rnd() * 900, type: "square", gain: 0.01 * g, cutoff: 3000, release: 0.02 }); } };   // her joints
  const bare = (t, g = 0.06) => { hiss(ctx, sfx, { t, dur: 0.06, gain: g, type: "bandpass", freq: 1100, q: 1.2 }); tone(ctx, sfx, { t, dur: 0.07, freq: 110, glideTo: 70, gain: g * 0.6, release: 0.05 }); };
  const radio = (t0, t1, g = 1) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.03 * g, freq: 2000, q: 0.6, attack: 0.05, release: 0.05 }); for (let t = t0; t < t1; t += 0.09) tone(ctx, sfx, { t, dur: 0.06, freq: 500 + rnd() * 2500, type: "square", gain: 0.006 * g, cutoff: 3500, release: 0.03 }); };   // the box sweeping
  const scream = (t) => { if (has("scream")) sample("scream", t, { gain: 1.25, bus: big }); braam(ctx, big, t, 28, 0.45); impact(ctx, big, t, 0.95); screech(ctx, sfx, t, 1.0, 0.17); hiss(ctx, big, { t, dur: 0.7, gain: 0.22, type: "bandpass", freq: 2500, q: 0.5 }); glitch(ctx, sfx, t, 0.7, 0.07); };
  const drone = (t0, t1, g = 1, root = 24) => { if (t1 - t0 < 0.3) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 6], { gain: 0.045 * g, cutoff: 240, attack: 1.2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 64), gain: 0.0035 * g, attack: 2, release: 1 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 64) * 1.007, gain: 0.0035 * g, attack: 2, release: 1 }); };

  // ===== hook: flicker, cracking joints coming closer, the drop
  { const s = shot("hook"), h = s.t0 + Math.max(1.3, wordT("h01", /^hunting/i) - s.t0 - 0.05); flick(s.t0, h, 1.2); cracks(s.t0 + 0.1, h, 1.2); riser(ctx, sfx, s.t0, h - s.t0, 0.07); heartbeat(ctx, sfx, s.t0 + 0.3, 0.3); heartbeat(ctx, sfx, s.t0 + 0.9, 0.34); scream(h); }
  // ===== the van: wind, the house
  { const s = shot("van"); impact(ctx, big, s.t0 + 0.05, 0.25); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, freq: 400, freqTo: 900, q: 0.5, attack: 0.8, release: 0.5 }); drone(s.t0 + s.lead, E("box"), 0.7); }
  // ===== the tools: EMF beeping faster, the cold, the box
  { const s = shot("tools"), w5 = wordT("n02", /^five/i), wf = wordT("n02", /^freezing/i) - 0.3, wb = wordT("n02", /^spirit/i) - 0.3; house(s.t0, E("box"), 0.8);
    for (let t = s.t0 + 0.2, i = 0; t < wf; i++) { tone(ctx, sfx, { t, dur: 0.05, freq: 1800, type: "square", gain: 0.02, cutoff: 4000, release: 0.03 }); t += Math.max(0.08, 0.5 - (t - s.t0) / (w5 - s.t0) * 0.42); }
    hiss(ctx, sfx, { t: wf, dur: 1.2, gain: 0.03, freq: 5000, q: 1, attack: 0.5 }); tone(ctx, sfx, { t: wf + 0.2, dur: 1.0, freq: mtof(96), gain: 0.005, attack: 0.5, release: 0.4 }); radio(wb, s.t1, 0.8); }
  // ===== the box: static, the question, the scan... UNDER
  { const s = shot("box"), u = wordT("n04", /^under/i) - 0.25; radio(s.t0, u - 0.05, 1); hiss(ctx, sfx, { t: u - 0.05, dur: 0.06, gain: 0.1, type: "highpass", freq: 2000 });
    if (has("under-radio")) sample("under-radio", u, { gain: 1.0 }); radio(u + 0.9, s.t1, 0.5); tone(ctx, big, { t: u, dur: 2.0, freq: 38, gain: 0.15, release: 1.8 }); }
  // ===== the stairs: her steps going up, the mic dying, her voice from up there
  { const s = shot("stairs"), n6 = line("n06").t - 0.2; house(s.t0, E("stairs"), 1); drone(s.t0, E("phone"), 0.9, 23);
    for (let t = s.t0 + 0.2; t < n6 - 1.2; t += 0.42) { step(ctx, sfx, t, 0.05, true); tone(ctx, sfx, { t: t + 0.05, dur: 0.3, freq: 180 + rnd() * 60, glideTo: 150, type: "sawtooth", gain: 0.006, cutoff: 500, release: 0.2 }); }
    hiss(ctx, sfx, { t: n6 - 1.2, dur: 0.15, gain: 0.05, type: "highpass", freq: 2500 }); click(ctx, sfx, n6 - 1.05, 0.15);   // her mic cuts out
    hiss(ctx, sfx, { t: n6, dur: line("n06").edur + 0.3, gain: 0.012, freq: 2500, q: 0.8, attack: 0.05 }); }   // the voice comes through... as a stream
  // ===== the phone: a buzz in the dark; then a single low note
  { const s = shot("phone"); for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: s.t0 + 0.3 + i * 0.32, dur: 0.22, freq: 150, type: "square", gain: 0.04, cutoff: 300, attack: 0.01, release: 0.03 }); chime(ctx, sfx, s.t0 + 0.4, 0.02);
    const n8 = line("n08").t; tone(ctx, big, { t: n8, dur: 2.6, freq: 41, gain: 0.16, attack: 0.1, release: 2.2 }); for (let t = n8 + 0.4; t < s.t1; t += 0.75) heartbeat(ctx, sfx, t, 0.24); }
  // ===== it's hunting: flicker, running, heart
  { const s = shot("hunt"); flick(s.t0, s.t1, 1.3); for (let t = s.t0 + 0.05; t < s.t1; t += 0.2) step(ctx, sfx, t, 0.09, true); for (let t = s.t0; t < s.t1; t += 0.42) heartbeat(ctx, sfx, t, 0.4); riser(ctx, sfx, s.t0, s.dur, 0.06); impact(ctx, big, s.t0, 0.3); }
  // ===== under the bed: his breath held; her bare feet; gone; silence... the turn... her
  { const s = shot("bed"), n11 = s.t0 + s.L("n11"), turn0 = S("end") + 0.5, sc = turn0 + 1.7; impact(ctx, big, s.t0, 0.2);
    for (let t = s.t0 + 0.4; t < n11 - 0.2; t += 0.62) { const k = (t - s.t0 - 0.4) / (n11 - s.t0 - 0.6); if (k < 0.35 || k > 0.65) bare(t, 0.05 + (k < 0.5 ? k : 1 - k) * 0.08); }
    hiss(ctx, sfx, { t: s.t0 + 0.3, dur: 1.2, gain: 0.012, freq: 900, q: 1, attack: 0.4 }); for (let t = s.t0 + 0.5; t < n11; t += 0.9) heartbeat(ctx, sfx, t, 0.3);
    hiss(ctx, sfx, { t: n11 + 0.2, dur: 1.4, gain: 0.02, freq: 700, freqTo: 400, q: 1, attack: 0.1, release: 0.8 });   // he breathes out
    tone(ctx, music, { t: turn0, dur: sc - turn0, freq: mtof(98), gain: 0.004, attack: 1.4, release: 0.05 }); hiss(ctx, sfx, { t: turn0 + 0.6, dur: 1.0, gain: 0.025, freq: 800, q: 2, attack: 0.8, pan: -0.5 });   // something breathing next to him
    scream(sc); }
  // ===== the end: the box hissing on the floor; then Pulsebox; then her
  { const s = shot("end"); radio(s.t0 + s.lead - 0.4, s.t1, 0.4); drone(s.t0 + s.lead - 0.4, s.t1, 0.7, 24);
    const c = shot("cta"); impact(ctx, big, c.t0, 0.22); drone(c.t0, dur, 0.6, 25); [57, 60, 63, 62].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 1.3, m, 0.03, 3));
    scream(dur - 0.5); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
