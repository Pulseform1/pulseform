// One Word: a hushed auditorium (room tone, a cough), a ticking tension pulse under the hook; a pencil scratch and
// buzzers for "Wednesday"; bright bubbly blips for Letter Drop (a pop per catch, a sad slide for START OVER); on
// stage, silence and a soft piano note per letter as she spells (rising, chunk by chunk); the judge's pause; the
// bell, applause and a triumphant swell for CHAMPION.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const room = (t0, d, g = 1) => hiss(ctx, sfx, { t: t0, dur: d, gain: 0.012 * g, type: "lowpass", freq: 600, attack: 0.3, release: 0.4 });
  const pop = (t, m = 84, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: mtof(m), glideTo: mtof(m + 7), gain: 0.02 * g, release: 0.1 }); click(ctx, sfx, t, 0.05 * g); };
  const applause = (t0, d) => { for (let t = t0; t < t0 + d; t += 0.015) hiss(ctx, sfx, { t: t + rnd() * 0.01, dur: 0.02, gain: 0.02 * Math.min(1, (t - t0) / 0.4) * Math.min(1, (t0 + d - t) / 1.2), type: "bandpass", freq: 1500 + rnd() * 2500, q: 1.5 }); };
  const h = shot("hook"), bf = shot("before"), gm = shot("game"), sp = shot("spell"), wn = shot("win"), c = shot("cta");
  // ===== hook: room tone, a heartbeat-ish pulse, a low swell on the word
  room(0, gm.t0); for (let t = 0.1; t < h.t1; t += 0.6) tone(ctx, music, { t, dur: 0.2, freq: 55, gain: 0.06, release: 0.18 });
  pad(ctx, music, 0, h.t1, [50, 57, 62], { gain: 0.018, cutoff: 800, attack: 1.2, release: 0.4, type: "triangle" }); impact(ctx, big, wordT("h01", /^onomatopoeia/i), 0.2); click(ctx, sfx, 2.2, 0.05);
  // ===== before: pencil scratches, a buzzer per wrong try
  { const tw = wordT("n01", /^wednesday/i); for (let i = 0; i < 3; i++) { const t0 = tw - 0.4 + i * 0.45; hiss(ctx, sfx, { t: t0, dur: 0.25, gain: 0.025, freq: 3000, freqTo: 2000, q: 2 }); tone(ctx, sfx, { t: t0 + 0.2, dur: 0.18, freq: 140, type: "square", gain: 0.012, cutoff: 900, release: 0.05 }); } }
  // ===== the game: a bouncy groove; a pop per catch; the miss; chunks chime
  { const beat = 60 / 116; for (let t = gm.t0, i = 0; t < sp.t0 - 0.05; t += beat / 2, i++) { if (i % 2 === 0) tone(ctx, music, { t, dur: 0.18, freq: mtof([45, 45, 52, 50][Math.floor(i / 8) % 4]), type: "triangle", gain: 0.06, release: 0.15 }); if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.07, gain: 0.03, type: "bandpass", freq: 2000, q: 1 }); if (i % 2 === 1) tone(ctx, music, { t, dur: 0.12, freq: mtof([69, 72, 76, 74][i % 4]), type: "square", gain: 0.008, cutoff: 2500, release: 0.1 }); }
    const tm = wordT("n03", /^miss/i); for (let t = gm.t0 + 0.4 + 0.75; t < tm; t += 0.75) pop(t, 79 + Math.round((t - gm.t0) * 2) % 12);
    tone(ctx, sfx, { t: tm + 0.4, dur: 0.7, freq: 600, glideTo: 150, type: "square", gain: 0.014, cutoff: 1800, release: 0.1 });
    const th = wordT("n03", /^hearing/i); [72, 79, 84].forEach((m, i) => chime(ctx, sfx, th + 0.3 + i * 0.12, 0.02));
    const tc = Math.max(gm.t0 + gm.L("n04"), wordT("n04", /^chunks/i) - 0.6); for (let i = 1; i <= 3; i++) pop(tc + i * 0.9, 76 + i * 4, 1.3); }
  // ===== the spell: hush; she closes her eyes
  room(sp.t0, wn.t0 + wn.L("n07") - sp.t0, 1.2); pad(ctx, music, sp.t0, sp.dur, [50, 57, 62, 65], { gain: 0.02, cutoff: 900, attack: 0.8, release: 0.6, type: "triangle" });
  // ===== she spells it: a piano note per letter, rising per chunk; the pause; the nod; CHAMPION
  { const L6 = wn.L("n06"), per = (L6 - 0.6) / 12, notes = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]; notes.forEach((m, i) => piano(ctx, music, wn.t0 + 0.2 + (i + 1) * per - 0.02, m, 0.04, 1.2));
    const tn = wordT("n06", /^nodded/i); tone(ctx, music, { t: wn.t0 + L6, dur: tn - wn.t0 - L6, freq: mtof(79), gain: 0.006, attack: 0.3, release: 0.1 });
    const L7 = wn.t0 + wn.L("n07"); chime(ctx, sfx, tn + 0.3, 0.05); tone(ctx, sfx, { t: tn + 0.3, dur: 1.5, freq: 1760, gain: 0.02, release: 1.4 }); impact(ctx, big, L7, 0.25); applause(L7, c.t0 - L7 + 0.5);
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => piano(ctx, music, L7 + i * 0.09, m, 0.045, 2)); pad(ctx, music, L7, c.t0 - L7, [48, 55, 60, 64, 67], { gain: 0.035, cutoff: 1800, attack: 0.3, release: 0.6, type: "sawtooth" }); riser(ctx, sfx, L7 - 1.2, 1.2, 0.02); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void whoosh; void bf;
}
