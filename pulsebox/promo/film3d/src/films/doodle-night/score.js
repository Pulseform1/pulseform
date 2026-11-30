// Doodle Night: a cheerful marimba loop; marker squeaks while drawings draw themselves; a pop for every guess bubble,
// a ding for right and a bonk for wrong; three ticks while you guess; a party horn and confetti pops when Maya wins.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const mar = (t, m, g = 0.03) => { tone(ctx, music, { t, dur: 0.3, freq: mtof(m), gain: g, attack: 0.002, release: 0.26 }); tone(ctx, music, { t, dur: 0.12, freq: mtof(m) * 4, gain: g * 0.15, attack: 0.001, release: 0.1 }); };
  const loop = (t0, t1, g = 1) => { const beat = 60 / 118, prog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], mel = [0, 2, 1, 2, 0, 1, 2, 1];
    for (let t = t0, i = 0; t < t1 - 0.05; t += beat / 2, i++) { const ch = prog[Math.floor(i / 8) % 4]; mar(t, ch[mel[i % 8]] + 12, 0.02 * g); if (i % 4 === 0) tone(ctx, music, { t, dur: beat * 1.8, freq: mtof(ch[0] - 12), type: "triangle", gain: 0.035 * g, attack: 0.01, release: 0.4 }); if (i % 2) hiss(ctx, music, { t, dur: 0.03, gain: 0.008 * g, type: "highpass", freq: 8000 }); } };
  const squeak = (t0, t1) => { for (let t = t0; t < t1; t += 0.09 + rnd() * 0.08) hiss(ctx, sfx, { t, dur: 0.07 + rnd() * 0.06, gain: 0.025, freq: 2500 + rnd() * 1500, freqTo: 3500 + rnd() * 1500, q: 6 }); };
  const pop = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 500, glideTo: 1200, gain: 0.04, release: 0.06 }); click(ctx, sfx, t, 0.05); };
  const ding = (t) => { [79, 84, 91].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.6, freq: mtof(m), gain: 0.035, attack: 0.002, release: 0.5 })); };
  const bonk = (t) => { tone(ctx, sfx, { t, dur: 0.25, freq: 220, glideTo: 140, type: "square", gain: 0.03, cutoff: 1200, release: 0.2 }); };

  const h = shot("hook"), rv = shot("reveal"), ni = shot("night"), vo = shot("volcano"), la = shot("last"), c = shot("cta");
  squeak(0.0, 1.0); const toast = wordT("h01", /^toaster/i); pop(toast - 0.1);
  for (let i = 0; i < 3; i++) { const t = rv.t0 + i * (rv.lead / 3); click(ctx, sfx, t, 0.12); tone(ctx, sfx, { t, dur: 0.15, freq: mtof(76 + i * 2), gain: 0.03, release: 0.12 }); }
  const gir = wordT("n01", /^giraffe/i); bonk(gir); impact(ctx, big, gir, 0.15); ding(gir + 0.25);
  loop(gir + 0.3, c.t0, 1);
  whoosh(ctx, sfx, ni.t0, 0.4, 0.05); impact(ctx, big, wordT("n02", /^doodle/i), 0.15);
  { const d0 = vo.t0 + vo.L("n04") - 2.0; squeak(d0, d0 + 3.6); [/^ice/i, /^mountain/i, /^angry/i].forEach((re, i) => { const t = wordT("n04", re) - 0.1; pop(t); if (i < 2) bonk(t + 0.35); }); ding(vo.t0 + vo.L("n05")); chime(ctx, sfx, vo.t0 + vo.L("n05") + 0.1, 0.04); }
  { const d0 = la.t0 + la.L("n07") - 2.3; impact(ctx, big, wordT("n06", /^tie/i), 0.15); squeak(d0, d0 + 3.0); pop(wordT("n07", /^potato/i) - 0.1);
    const won = la.t0 + la.L("n08"); bonk(won - 0.05); tone(ctx, sfx, { t: won + 0.1, dur: 0.6, freq: 300, glideTo: 900, type: "sawtooth", gain: 0.03, cutoff: 3000, release: 0.2 }); for (let i = 0; i < 8; i++) click(ctx, sfx, won + 0.15 + i * 0.05, 0.08); [72, 76, 79, 84].forEach((m, i) => piano(ctx, music, won + 0.3 + i * 0.12, m, 0.05, 1.5)); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
