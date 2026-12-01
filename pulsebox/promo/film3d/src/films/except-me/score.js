// Except Me: a lazy lo-fi loop under the town (soft keys, vinyl hiss, a slow kick), game-over buzzers for the fails,
// a record scratch and a hard boom-bap beat at 92 BPM that drops on "Pulsebox" (808 kick, snare, hats, a bass line),
// a scratch into each bar and the game's own sound on it (a drift skid, a triple-clear chime, a swish, typing), then
// the beat cuts out for "prove it" (one 808 hit) and comes back under the CTA.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const BEAT = 60 / 92;
  const lofi = (t0, t1) => { const ch = [[57, 60, 64, 67], [53, 57, 60, 64]]; for (let t = t0, i = 0; t < t1 - 0.1; t += BEAT * 2, i++) { pad(ctx, music, t, Math.min(BEAT * 2, t1 - t), ch[i % 2], { gain: 0.02, cutoff: 900, attack: 0.05, release: 0.4, type: "triangle" }); tone(ctx, music, { t, dur: 0.3, freq: 80, glideTo: 45, gain: 0.07, release: 0.25 }); }
    hiss(ctx, music, { t: t0, dur: t1 - t0, gain: 0.008, type: "highpass", freq: 3000 }); };
  const boomBap = (t0, t1, g = 1) => { const bass = [33, 33, 36, 31]; for (let t = t0, i = 0; t < t1 - 0.05; t += BEAT / 2, i++) { const b = i % 8;
      if (b === 0 || b === 5) { tone(ctx, music, { t, dur: 0.5, freq: 62, glideTo: 38, gain: 0.2 * g, release: 0.45 }); tone(ctx, music, { t, dur: 0.6, freq: mtof(bass[Math.floor(i / 8) % 4]), type: "sawtooth", gain: 0.03 * g, cutoff: 300, release: 0.5 }); }
      if (b === 2 || b === 6) { hiss(ctx, music, { t, dur: 0.16, gain: 0.07 * g, type: "bandpass", freq: 1900, q: 0.9 }); tone(ctx, music, { t, dur: 0.1, freq: 200, gain: 0.04 * g, release: 0.08 }); }
      hiss(ctx, music, { t, dur: 0.04, gain: (b % 2 ? 0.012 : 0.02) * g, type: "highpass", freq: 8000 }); if (b % 4 === 3) hiss(ctx, music, { t: t + BEAT / 4, dur: 0.03, gain: 0.01 * g, type: "highpass", freq: 8000 }); } };
  const scratch = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 900, glideTo: 300, type: "sawtooth", gain: 0.025, cutoff: 3000, release: 0.03 }); tone(ctx, sfx, { t: t + 0.12, dur: 0.1, freq: 300, glideTo: 1100, type: "sawtooth", gain: 0.025, cutoff: 3000, release: 0.03 }); hiss(ctx, sfx, { t, dur: 0.22, gain: 0.04, freq: 1500, freqTo: 4000, q: 2 }); };
  const buzzer = (t) => { tone(ctx, sfx, { t, dur: 0.45, freq: 110, type: "sawtooth", gain: 0.03, cutoff: 900, release: 0.1 }); tone(ctx, sfx, { t, dur: 0.45, freq: 117, type: "sawtooth", gain: 0.025, cutoff: 900, release: 0.1 }); };
  const town = shot("town"), me = shot("me"), fa = shot("fails"), gr = shot("grind"), ba = shot("bars"), pr = shot("prove"), c = shot("cta");
  // ===== the town, the fails: lo-fi; buzzers
  const drop = wordT("j06", /^pulsebox/i); lofi(0, drop - 0.3); impact(ctx, big, wordT("j01", /^sucks/i), 0.15); chime(ctx, sfx, me.t0 + me.lead + 0.1, 0.03);
  { const L4 = fa.t0 + fa.L("j04"), half = (L4 - fa.t0) / 2; buzzer(fa.t0 + half * 0.55); buzzer(fa.t0 + half * 1.55); impact(ctx, big, fa.t0 + half * 0.6, 0.12); impact(ctx, big, fa.t0 + half * 1.6, 0.12);
    for (let t = L4 + 0.2; t < fa.t0 + fa.L("j05"); t += 0.6) click(ctx, sfx, t, 0.15); const L5 = fa.t0 + fa.L("j05"); whoosh(ctx, sfx, L5 + 0.6, 0.6, 0.04); tone(ctx, sfx, { t: L5 + 1.2, dur: 0.15, freq: 90, glideTo: 50, gain: 0.1, release: 0.12 }); }
  // ===== the drop
  scratch(drop - 0.3); impact(ctx, big, drop, 0.35); boomBap(drop, pr.t0 + 0.1, 1);
  // ===== the bars: a scratch and the game's sound per bar
  { const b = ["j07", "j08", "j09", "j10"].map((id) => ba.t0 + ba.L(id)); b.slice(1).forEach((t) => scratch(t - 0.2));
    hiss(ctx, sfx, { t: b[0], dur: 1.2, gain: 0.04, type: "bandpass", freq: 2500, q: 2, attack: 0.1, release: 0.5 }); whoosh(ctx, sfx, b[0] + 0.3, 0.8, 0.04);
    [72, 76, 79, 84].forEach((m, i) => tone(ctx, sfx, { t: b[1] + 1.2 + i * 0.06, dur: 0.3, freq: mtof(m), type: "square", gain: 0.014, cutoff: 4000, release: 0.25 }));
    hiss(ctx, sfx, { t: b[2] + 1.9, dur: 0.45, gain: 0.07, freq: 3500, freqTo: 1800, q: 0.8, attack: 0.02, release: 0.3 });
    for (let t = b[3]; t < pr.t0; t += 0.07 + rnd() * 0.04) click(ctx, sfx, t, 0.06); }
  // ===== prove it: the beat stops; one 808; then back for the CTA
  { const tp = wordT("j11", /^prove/i); tone(ctx, big, { t: tp, dur: 1.2, freq: 55, glideTo: 30, gain: 0.25, release: 1 }); impact(ctx, big, tp, 0.3); scratch(c.t0 - 0.25); }
  boomBap(c.t0, dur - 0.4, 0.7); impact(ctx, big, c.t0, 0.2);
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void piano; void riser; void town; void gr;
}
