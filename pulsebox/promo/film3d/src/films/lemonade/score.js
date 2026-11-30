// Lemonade: a sunny ukulele-ish pluck groove (bright chords, claps, a shaker); a cash-register ding as the counter
// rolls up; game bleeps and coin blips in Lemonade Empire, a rain hush for the rainy day; a referee's whistle as the
// soccer game ends, footsteps and chatter as the line forms; a warm swell into sunset and the $437 "ka-ching".
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const beat = 60 / 104;
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.35, freq: mtof(m), type: "triangle", gain: 0.03 * g, cutoff: 2600, attack: 0.004, release: 0.3 }); tone(ctx, music, { t, dur: 0.2, freq: mtof(m + 12), gain: 0.008 * g, release: 0.18 }); };
  const groove = (t0, t1, g = 1) => { const prog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
    for (let t = t0, i = 0; t < t1 - 0.05; t += beat / 2, i++) { const ch = prog[Math.floor(i / 8) % 4]; if (i % 2 === 0 || i % 8 === 3) ch.forEach((m, k) => pluck(t + k * 0.012, m, g * (i % 4 === 0 ? 1 : 0.6)));
      if (i % 4 === 0) { tone(ctx, music, { t, dur: 0.3, freq: mtof(ch[0] - 24), type: "triangle", gain: 0.05 * g, release: 0.25 }); tone(ctx, music, { t, dur: 0.18, freq: 95, glideTo: 45, gain: 0.08 * g, release: 0.15 }); }
      if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.09, gain: 0.04 * g, type: "bandpass", freq: 1500, q: 1.2 });
      hiss(ctx, music, { t: t + 0.01, dur: 0.05, gain: 0.01 * g, type: "highpass", freq: 6000 }); } };
  const ding = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.9, freq: 2093, gain: 0.025 * g, release: 0.8 }); tone(ctx, sfx, { t, dur: 0.6, freq: 2637, gain: 0.015 * g, release: 0.5 }); click(ctx, sfx, t - 0.08, 0.15 * g); hiss(ctx, sfx, { t: t - 0.1, dur: 0.12, gain: 0.03 * g, type: "bandpass", freq: 3000, q: 2 }); };
  const coin = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: mtof(83), type: "square", gain: 0.012 * g, cutoff: 4000, release: 0.05 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.18, freq: mtof(88), type: "square", gain: 0.012 * g, cutoff: 4000, release: 0.15 }); };
  const whistle = (t) => { tone(ctx, sfx, { t, dur: 0.25, freq: 2900, gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: t + 0.3, dur: 0.7, freq: 2950, gain: 0.035, attack: 0.02, release: 0.15 }); hiss(ctx, sfx, { t: t + 0.3, dur: 0.7, gain: 0.02, type: "bandpass", freq: 2900, q: 6 }); };
  const chatter = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.03 * g, type: "bandpass", freq: 900, q: 0.6, attack: 0.6, release: 0.8 }); for (let t = t0; t < t0 + d; t += 0.22 + rnd() * 0.2) tone(ctx, sfx, { t, dur: 0.18, freq: 180 + rnd() * 160, glideTo: 160 + rnd() * 200, type: "sawtooth", gain: 0.004 * g, cutoff: 1200, attack: 0.03, release: 0.12 }); };
  const steps = (t0, t1, rate = 0.11, g = 1) => { for (let t = t0; t < t1; t += rate + rnd() * 0.06) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.012 * g, type: "lowpass", freq: 700 }); };
  const h = shot("hook"), ly = shot("lily"), gm = shot("game"), st = shot("stand"), ru = shot("rush"), c = shot("cta");
  // ===== hook: the groove kicks in, the counter rolls (coins), ka-ching on IN ONE DAY
  groove(0.02, gm.t0, 1); for (let t = 0.1; t < 2.2; t += 0.12) coin(t, 0.6 + t * 0.2); ding(2.25); impact(ctx, big, wordT("h01", /^one$/i), 0.15);
  // ===== Lily: a little chime on her name
  chime(ctx, sfx, ly.t0 + ly.L("n01") + 0.2, 0.03);
  // ===== the game: bleeps; the price tag pops; ice; rain
  { const tw = wordT("n02", /^weather/i), th = wordT("n03", /^hot$/i), tL = wordT("n03", /^long/i), tR = wordT("n03", /^rainy/i);
    groove(gm.t0, tR, 0.7); whoosh(ctx, sfx, gm.t0, 0.4, 0.03); [72, 76, 79, 84].forEach((m, i) => tone(ctx, sfx, { t: gm.t0 + 0.05 + i * 0.07, dur: 0.25, freq: mtof(m), type: "square", gain: 0.014, cutoff: 3500, release: 0.2 }));
    tone(ctx, sfx, { t: tw - 0.3, dur: 0.3, freq: mtof(79), type: "square", gain: 0.012, cutoff: 3000, release: 0.25 });
    click(ctx, sfx, th + 0.5, 0.2); [76, 81].forEach((m, i) => tone(ctx, sfx, { t: th + 0.5 + i * 0.08, dur: 0.2, freq: mtof(m), type: "square", gain: 0.014, cutoff: 3500, release: 0.15 })); for (let t = th + 0.7; t < tL; t += 0.25) coin(t, 0.6);
    click(ctx, sfx, tL + 0.6, 0.2); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: tL + 0.6 + i * 0.05, dur: 0.08, freq: 2400 + i * 300, gain: 0.008, release: 0.06 });
    hiss(ctx, sfx, { t: tR, dur: st.t0 - tR + 0.3, gain: 0.04, type: "lowpass", freq: 3000, attack: 0.15, release: 0.3 }); pad(ctx, music, tR, st.t0 - tR, [57, 60, 64], { gain: 0.02, cutoff: 900, attack: 0.1, release: 0.4, type: "triangle" }); chime(ctx, sfx, tR + 0.6, 0.025); }
  // ===== the stand: the hottest day; the field (distant kids, a kicked ball); "$3"
  groove(st.t0, ru.t0, 0.85); chatter(st.t0, st.dur, 0.5); for (let t = st.t0 + 0.6; t < ru.t0; t += 1.7) tone(ctx, sfx, { t, dur: 0.08, freq: 160, glideTo: 90, gain: 0.03, release: 0.06 });
  ding(wordT("n05", /^three/i), 0.8);
  // ===== the rush: the whistle, the crowd walking over, coins; sunset swell; ka-ching for $437
  { const n7 = ru.t0 + ru.L("n07"), t437 = wordT("n07", /^dollars/i); whistle(ru.t0 + 0.05); chatter(ru.t0 + 0.4, n7 - ru.t0, 1.3); steps(ru.t0 + 0.4, n7, 0.08, 1.2);
    groove(ru.t0 + 0.4, n7 - 0.3, 1); for (let t = ru.t0 + 0.8; t < n7; t += 0.35) coin(t, 0.5);
    pad(ctx, music, n7 - 0.3, t437 - n7 + 0.6, [53, 57, 60, 64], { gain: 0.03, cutoff: 1500, attack: 0.8, release: 0.4, type: "triangle" }); riser(ctx, sfx, t437 - 1.6, 1.6, 0.03);
    for (let t = n7; t < t437; t += 0.1) coin(t, 0.4 + (t - n7) * 0.15); ding(t437 + 0.05, 1.2); impact(ctx, big, t437 + 0.05, 0.2);
    groove(t437 + 0.1, c.t0, 0.9); [72, 76, 79, 84].forEach((m, i) => piano(ctx, music, t437 + 0.15 + i * 0.12, m, 0.04, 1.5)); }
  // ===== CTA
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
