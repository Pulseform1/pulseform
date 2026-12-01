// Upside Down: a ticking school clock and a quiet classroom hum; the bell at 3:00 warps (a pitch-dive), a huge
// rushing whoosh as everything falls up, clatter on the ceiling, screams; a weird, wobbly "floating" waltz as Jay
// stands up; footsteps echoing in the hall; chiptune bleeps and a flip "boing" for Flip Run deaths; a triumphant
// level-clear jingle; a crash of everyone landing in their seats; "level two" sting and a groaning tilt.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const clatter = (t0, n = 14, g = 1) => { for (let i = 0; i < n; i++) { const t = t0 + rnd() * 0.6; click(ctx, sfx, t, 0.15 * g); tone(ctx, sfx, { t, dur: 0.12, freq: 120 + rnd() * 200, glideTo: 60, gain: 0.04 * g, release: 0.1 }); } hiss(ctx, sfx, { t: t0, dur: 0.6, gain: 0.04 * g, type: "lowpass", freq: 1200, release: 0.4 }); };
  const screams = (t0, d) => { for (let i = 0; i < 8; i++) tone(ctx, sfx, { t: t0 + rnd() * 0.5, dur: d * (0.5 + rnd() * 0.5), freq: 600 + rnd() * 500, glideTo: 900 + rnd() * 500, type: "sawtooth", gain: 0.005, cutoff: 3000, attack: 0.05, release: 0.3 }); };
  const waltz = (t0, t1, g = 1) => { const b = 60 / 120; for (let t = t0, i = 0; t < t1 - 0.05; t += b, i++) { const ch = [[57, 61, 64], [55, 59, 62]][Math.floor(i / 3) % 2]; if (i % 3 === 0) tone(ctx, music, { t, dur: b * 0.9, freq: mtof(ch[0] - 12), type: "triangle", gain: 0.05 * g, release: 0.3 }); else ch.forEach((m) => tone(ctx, music, { t, dur: b * 0.6, freq: mtof(m) * (1 + Math.sin(t * 3) * 0.01), type: "triangle", gain: 0.012 * g, release: 0.2 })); } };
  const h = shot("hook"), cl = shot("class"), ha = shot("hall"), of = shot("office"), be = shot("beat"), tw = shot("twist"), c = shot("cta");
  // ===== hook: tick, tick, the bell warps, the rush up
  for (let t = 0.05; t < 0.7; t += 0.33) click(ctx, sfx, t, 0.08); tone(ctx, sfx, { t: 0.7, dur: 1.2, freq: 1300, glideTo: 300, gain: 0.03, release: 0.3 }); tone(ctx, sfx, { t: 0.7, dur: 1.2, freq: 1950, glideTo: 450, gain: 0.015, release: 0.3 });
  whoosh(ctx, sfx, 0.75, 1.4, 0.08); impact(ctx, big, 0.75, 0.35); tone(ctx, big, { t: 0.75, dur: 1.4, freq: 40, glideTo: 90, gain: 0.15, release: 0.5 }); clatter(1.9, 22, 1.3); screams(1.0, 1.2);
  waltz(cl.t0 + cl.L("n03") - 0.2, ha.t1, 0.9); screams(cl.t0 + 0.2, 1.5); hiss(ctx, sfx, { t: cl.t0, dur: cl.L("n03"), gain: 0.02, type: "bandpass", freq: 1000, q: 0.5, attack: 0.2, release: 0.4 });
  // ===== hall: echoing steps
  for (let t = ha.t0 + 0.2; t < ha.t1; t += 0.45) { hiss(ctx, sfx, { t, dur: 0.06, gain: 0.03, type: "lowpass", freq: 900 }); hiss(ctx, sfx, { t: t + 0.12, dur: 0.06, gain: 0.012, type: "lowpass", freq: 900 }); }
  // ===== office: chiptune + death boings
  { for (let t = of.t0, i = 0; t < be.t0 + be.L("n08") - 0.6; t += 0.18, i++) tone(ctx, music, { t, dur: 0.12, freq: mtof([72, 76, 79, 76, 71, 74, 79, 74][i % 8]), type: "square", gain: 0.01, cutoff: 3000, release: 0.08 });
    for (let t = of.t0 + 0.95; t < of.t1; t += 1.1) { tone(ctx, sfx, { t, dur: 0.3, freq: 600, glideTo: 120, type: "square", gain: 0.014, cutoff: 2000, release: 0.1 }); whoosh(ctx, sfx, t + 0.05, 0.3, 0.025); } }
  // ===== beat: one try, CLEAR, everyone lands
  { const L8 = be.t0 + be.L("n08"); [72, 76, 79, 84, 88].forEach((m, i) => tone(ctx, sfx, { t: L8 - 0.6 + i * 0.07, dur: 0.3, freq: mtof(m), type: "square", gain: 0.016, cutoff: 4000, release: 0.25 })); const tf = wordT("n08", /^everybody/i); whoosh(ctx, sfx, tf - 0.2, 0.6, 0.06); impact(ctx, big, tf + 0.5, 0.4); clatter(tf + 0.5, 20, 1.2);
    [60, 64, 67, 72].forEach((m, i) => piano(ctx, music, tf + 0.9 + i * 0.1, m, 0.045, 1.5)); }
  // ===== twist: level two; the tilt groans
  { const t2 = wordT("n09", /^two/i); impact(ctx, big, t2, 0.3); tone(ctx, big, { t: t2 + 0.2, dur: 1.5, freq: 60, glideTo: 35, type: "sawtooth", gain: 0.06, cutoff: 300, release: 0.5 }); hiss(ctx, sfx, { t: t2 + 0.2, dur: 1.3, gain: 0.04, freq: 400, freqTo: 1500, q: 0.6, release: 0.4 }); clatter(t2 + 1.2, 12, 1); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 61], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [69, 73, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void chime; void riser; void h; void tw;
}
