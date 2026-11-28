// 11:11: the bathroom's hum and a dripping tap, the brush, a clock's beep at 11:11; when the reflection stops copying, the
// brushing goes on alone; a thin high tone that rises; a wet, stretching sound for the smile; a low choir-like drone for
// the mask; the turn; then silence while the screen is black... and a scream (FSD50K, CC0).
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, chime, click, screech, buzz } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const has = (n) => tl.sfx.includes(n);
  const room = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 60, gain: 0.01 * g, attack: 0.3, release: 0.3 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.008 * g, type: "lowpass", freq: 700, attack: 0.3, release: 0.3 });
    for (let t = t0 + 0.6; t < t1 - 0.2; t += 1.7 + rnd() * 0.6) tone(ctx, sfx, { t, dur: 0.12, freq: 1400 + rnd() * 300, glideTo: 700, gain: 0.012 * g, release: 0.1 }); };   // the tap dripping
  const brush = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 1 / 11) hiss(ctx, sfx, { t, dur: 0.07, gain: 0.018 * g, freq: 4200, q: 1.5, pan: 0.15 }); };
  const high = (t0, t1, g = 1, m = 96) => { if (t1 - t0 < 0.2) return; tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(m), glideTo: mtof(m + 3), gain: 0.004 * g, attack: (t1 - t0) * 0.8, release: 0.05 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(m) * 1.008, glideTo: mtof(m + 3) * 1.008, gain: 0.004 * g, attack: (t1 - t0) * 0.8, release: 0.05 }); };
  const choir = (t0, t1, g = 1) => { if (t1 - t0 < 0.3) return; [36, 39, 43, 44].forEach((m, i) => { tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(m), type: "sawtooth", gain: 0.012 * g, cutoff: 700, attack: 1.0, release: 0.8 }); hiss(ctx, music, { t: t0, dur: t1 - t0, gain: 0.006 * g, freq: mtof(m + 36), q: 12, attack: 1, release: 0.8 }); void i; }); };
  const stretch = (t, d = 0.9) => { tone(ctx, sfx, { t, dur: d, freq: 180, glideTo: 90, type: "sawtooth", gain: 0.02, cutoff: 900, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t, dur: d, gain: 0.03, freq: 1200, freqTo: 400, q: 4, attack: 0.3, release: 0.3 }); for (let x = t; x < t + d; x += 0.07 + rnd() * 0.06) click(ctx, sfx, x, 0.02); };   // skin stretching
  const scream = (t) => { if (has("scream")) sample("scream", t, { gain: 1.25, bus: big }); braam(ctx, big, t, 28, 0.45); impact(ctx, big, t, 0.95); screech(ctx, sfx, t, 1.0, 0.17); hiss(ctx, big, { t, dur: 0.7, gain: 0.22, type: "bandpass", freq: 2500, q: 0.5 }); glitch(ctx, sfx, t, 0.7, 0.07); };

  // ===== hook: brushing (two of them)... then one stops
  { const s = shot("hook"), st = s.t0 + Math.max(0.9, wordT("h01", /^stopped/i) - s.t0 - 0.1); room(s.t0, s.t1, 1); brush(s.t0, s.t1, 1); tone(ctx, big, { t: st, dur: s.t1 - st + 0.5, freq: 38, gain: 0.14, attack: 0.05, release: 0.5 }); high(st, s.t1 + 0.6, 1.3); impact(ctx, big, st, 0.22); }
  // ===== the game: a music box from his speakers, then a glitch
  { const s = shot("game"), co = wordT("n01", /^come/i) - 0.15; impact(ctx, big, s.t0 + 0.04, 0.3); [76, 79, 83, 79, 76, 72, 74, 76].forEach((m, i) => tone(ctx, music, { t: s.t0 + s.lead + 0.1 + i * 0.32, dur: 0.6, freq: mtof(m), gain: 0.02, attack: 0.004, release: 0.5 }));
    glitch(ctx, sfx, co, 0.3, 0.06); tone(ctx, sfx, { t: co, dur: 1.2, freq: mtof(83), glideTo: mtof(70), gain: 0.02, release: 0.8 }); }
  // ===== the bathroom: hum, drip, brushing; the clock beeps at 11:11
  { const s = shot("bath"), flip = wordT("n03", /^hit/i); room(s.t0, E("blink"), 1); brush(s.t0, E("bath"), 0.9); [0, 0.14].forEach((d) => tone(ctx, sfx, { t: flip + d, dur: 0.07, freq: 2600, type: "square", gain: 0.03, cutoff: 6000, release: 0.02 })); }
  // ===== the blink: the hum drops out; a tone rises; a low note
  { const s = shot("blink"), cut = wordT("n04", /^reflection/i) - 0.15; tone(ctx, big, { t: cut, dur: 2.2, freq: 41, gain: 0.16, release: 1.8 }); high(cut, s.t1, 1.4, 97); for (let t = cut + 0.3; t < s.t1; t += 0.9) heartbeat(ctx, sfx, t, 0.22); }
  // ===== the lag, the smile, the mask
  { const l = shot("lag"); room(l.t0, E("mask"), 0.7); high(l.t0, l.t1, 1.2, 98); for (let t = l.t0 + 0.2; t < l.t1; t += 0.8) heartbeat(ctx, sfx, t, 0.24);
    const sm = shot("smile"), smT = wordT("n06", /^smiled/i) - 0.5; stretch(smT, 1.0); tone(ctx, big, { t: smT + 0.9, dur: 1.5, freq: 36, gain: 0.16, release: 1.3 }); buzz(ctx, sfx, sm.t1 - 1.0, 0.9, 0.03); for (let t = sm.t0 + 0.2; t < sm.t1; t += 0.6) heartbeat(ctx, sfx, t, 0.28);
    const m = shot("mask"), wd = wordT("n07", /^white/i) - 0.3; choir(wd, m.t1 + 0.4, 1.1); impact(ctx, big, wd, 0.3); screech(ctx, sfx, wd, 1.4, 0.05); }
  // ===== the turn: the robe-swish of nothing; an empty doorway; the hum
  { const s = shot("turn"); whoosh(ctx, sfx, s.t0 + s.L("n08"), 0.5, 0.08); room(s.t0, s.t1, 0.8); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(30), gain: 0.04, attack: 0.6, release: 0.3 }); }
  // ===== black: silence. Then the mask, in your screen
  { const a = shot("after"), lunge = a.t0 + 1.7; scream(lunge);
    const m0 = a.t0 + a.lead; room(m0, a.t1, 0.6); for (let t = m0 + 0.5; t < a.t1; t += 1.4) tone(ctx, sfx, { t, dur: 0.12, freq: 3200 + rnd() * 900, glideTo: 4200, gain: 0.006, release: 0.08 });   // birds outside
    pad(ctx, music, m0, a.t1 - m0 + 0.5, [45, 52, 55, 60], { gain: 0.03, cutoff: 700, attack: 1, release: 1, type: "triangle" }); [69, 67, 64, 62, 64].forEach((m, i) => piano(ctx, music, m0 + 0.6 + i * 0.9, m, 0.035, 3)); }
  // ===== Pulsebox, and the mask once more
  { const c = shot("cta"); impact(ctx, big, c.t0, 0.22); pad(ctx, music, c.t0, dur - c.t0, [33, 40, 45], { gain: 0.035, cutoff: 500, attack: 1, release: 1 }); scream(dur - 0.5); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
