// One Percent: a bouncy puzzle-game loop (plucks over a soft kick and hats); a clock ticking for ten seconds (louder for
// the last three) and a buzzer; clacks as pieces land; an error buzz when you're stuck; a sparkling chime and a little
// fanfare for the three-row combo; the Pulsebox outro.
import { mtof, tone, hiss, pad, piano, impact, whoosh, click, chime } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const pluck = (t, m, g = 0.03) => { tone(ctx, music, { t, dur: 0.35, freq: mtof(m), type: "triangle", gain: g, attack: 0.004, release: 0.3 }); tone(ctx, music, { t, dur: 0.2, freq: mtof(m + 12), gain: g * 0.3, attack: 0.002, release: 0.15 }); };
  const kick = (t, g = 0.12) => tone(ctx, music, { t, dur: 0.18, freq: 110, glideTo: 45, gain: g, release: 0.15 });
  const hat = (t, g = 0.012) => hiss(ctx, music, { t, dur: 0.04, gain: g, type: "highpass", freq: 7000 });
  const loop = (t0, t1, g = 1) => { const prog = [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], beat = 60 / 112;
    for (let t = t0, i = 0; t < t1 - 0.05; t += beat / 2, i++) { const ch = prog[Math.floor(i / 8) % 4]; pluck(t, ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]], 0.022 * g); if (i % 2 === 0) kick(t, 0.09 * g); else hat(t, 0.012 * g); if (i % 8 === 0) tone(ctx, music, { t, dur: beat * 4, freq: mtof(ch[0] - 24), type: "triangle", gain: 0.03 * g, attack: 0.02, release: 0.3 }); } };
  const clack = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.08, freq: 420, glideTo: 260, type: "square", gain: 0.03 * g, cutoff: 2000, release: 0.06 }); click(ctx, sfx, t, 0.1 * g); };
  const tick = (t, g = 1) => { click(ctx, sfx, t, 0.08 * g); tone(ctx, sfx, { t, dur: 0.05, freq: 1800, type: "square", gain: 0.012 * g, cutoff: 5000, release: 0.03 }); };

  // ===== hook and the rules: the loop, a pop as the board lands
  const w = shot("wrong"), tr = shot("trick");
  loop(0.05, w.t0, 1); whoosh(ctx, sfx, 0.0, 0.3, 0.05); impact(ctx, big, 0.15, 0.12);
  { const b = shot("board"); [0.2, 0.65, 1.1].forEach((d) => tone(ctx, sfx, { t: b.t0 + d, dur: 0.12, freq: 1320, gain: 0.02, release: 0.1 })); }
  // ===== ten seconds: ticks (louder at the end), a heartbeat-ish kick, the buzzer
  for (let i = 0; i < 10; i++) { const t = w.t0 + i; tick(t, i >= 7 ? 2 : 1); tone(ctx, music, { t, dur: 0.9, freq: mtof(i >= 7 ? 74 : 69), type: "triangle", gain: 0.008, attack: 0.01, release: 0.6 }); }
  tone(ctx, sfx, { t: w.t0 + 10, dur: 0.6, freq: 180, type: "square", gain: 0.05, cutoff: 1200, release: 0.2 }); tone(ctx, sfx, { t: w.t0 + 10, dur: 0.6, freq: 186, type: "square", gain: 0.05, cutoff: 1200, release: 0.2 });
  // ===== the wrong way: the bar lands; the L tries four spots; stuck (error buzz)
  { const L0 = w.t0 + w.lead; loop(L0 + 0.2, tr.t0, 0.6); clack(L0 + 1.1); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: L0 + 1.6 + i * 0.35, dur: 0.1, freq: 300, type: "square", gain: 0.015, cutoff: 1200, release: 0.08 });
    tone(ctx, sfx, { t: L0 + 3.2, dur: 0.5, freq: 140, glideTo: 90, type: "sawtooth", gain: 0.05, cutoff: 900, release: 0.3 }); impact(ctx, big, L0 + 3.2, 0.2); }
  // ===== the trick: three clacks, then the clear (a rising chime), COMBO fanfare
  { const tc = wordT("n03", /^corner/i), tL = wordT("n03", /^l\b/i), tB = wordT("n03", /^slides/i) - 0.5, clr = tB + 0.75; loop(tr.t0 + 0.1, shot("cta").t0, 0.9);
    clack(tc + 0.4); clack(tL + 0.5); clack(tB + 0.7, 1.3); whoosh(ctx, sfx, clr - 0.1, 0.3, 0.06);
    [72, 76, 79, 84, 88, 91].forEach((m, i) => tone(ctx, sfx, { t: clr + i * 0.06, dur: 0.6, freq: mtof(m), gain: 0.03, attack: 0.003, release: 0.5 })); chime(ctx, sfx, clr + 0.3, 0.05);
    [72, 76, 79, 84].forEach((m, i) => piano(ctx, music, clr + 0.4 + i * 0.12, m, 0.05, 1.5)); }
  // ===== outro
  { const c = shot("cta"); impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
