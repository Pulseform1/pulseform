// Snack Machine: a fluorescent hum and a mysterious, music-box lullaby around the machine; keypad beeps; a slot-machine
// jackpot jingle for the cash, a ding for the pizza; a warning tone for INFINITE SNACKS, then a rumbling avalanche,
// crinkles and cans, a goofy oompah as the hallway floods and kids swim; STOP: a dead stop; OUT OF SNACKS: a sad
// two-note boop; then heavy mechanical footsteps as the machine walks off.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, chime, riser } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const beep = (t, m = 84) => tone(ctx, sfx, { t, dur: 0.05, freq: mtof(m), type: "square", gain: 0.012, cutoff: 4000, release: 0.03 });
  const typeOut = (t0, n, step = 0.09) => { for (let i = 0; i < n; i++) beep(t0 + i * step, 84 + (i % 3) * 2); };
  const musicBox = (t0, t1) => { const mel = [76, 79, 83, 81, 79, 76, 74, 76]; for (let t = t0, i = 0; t < t1 - 0.1; t += 0.32, i++) tone(ctx, music, { t, dur: 0.5, freq: mtof(mel[i % 8]), gain: 0.014, release: 0.45 }); };
  const crinkle = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.03) hiss(ctx, sfx, { t: t + rnd() * 0.02, dur: 0.03, gain: 0.02 * g * rnd(), type: "bandpass", freq: 2000 + rnd() * 4000, q: 2 }); };
  const oompah = (t0, t1) => { const b = 60 / 132; for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) { if (i % 2 === 0) tone(ctx, music, { t, dur: 0.2, freq: mtof([43, 38][Math.floor(i / 2) % 2]), type: "sawtooth", gain: 0.035, cutoff: 600, release: 0.15 }); else [67, 71, 74].forEach((m) => tone(ctx, music, { t, dur: 0.12, freq: mtof(m), type: "square", gain: 0.006, cutoff: 2000, release: 0.08 })); } };
  const stomp = (t, g = 1) => { impact(ctx, big, t, 0.2 * g); tone(ctx, sfx, { t, dur: 0.2, freq: 70, glideTo: 40, gain: 0.1 * g, release: 0.15 }); click(ctx, sfx, t + 0.02, 0.15 * g); };
  const h = shot("hook"), fi = shot("find"), wi = shot("wish"), fl = shot("flood"), st = shot("stop"), tw = shot("twist"), c = shot("cta");
  // ===== hook + find: hum, the music box
  hiss(ctx, sfx, { t: 0, dur: fl.t0, gain: 0.008, type: "bandpass", freq: 120, q: 4 }); tone(ctx, sfx, { t: 0, dur: fl.t0, freq: 120, gain: 0.004, release: 0.2 }); musicBox(0.1, wi.t0 + wi.L("n04")); chime(ctx, sfx, wordT("h01", /^anything/i), 0.03);
  // ===== wishes
  { typeOut(wi.t0 + 0.1, 10); const tH = wordT("n02", /^hundred/i); [72, 76, 79, 84, 88, 91].forEach((m, i) => tone(ctx, sfx, { t: tH - 0.35 + i * 0.06, dur: 0.2, freq: mtof(m), type: "square", gain: 0.014, cutoff: 4000, release: 0.15 })); for (let i = 0; i < 20; i++) click(ctx, sfx, tH - 0.3 + i * 0.05, 0.05);
    const L3 = wi.t0 + wi.L("n03"); typeOut(L3 + 0.1, 5); const tP = wordT("n03", /^fell/i); tone(ctx, sfx, { t: tP - 0.3, dur: 0.15, freq: 200, glideTo: 80, gain: 0.06, release: 0.1 }); chime(ctx, sfx, tP, 0.035);
    const L4 = wi.t0 + wi.L("n04"); typeOut(L4 + 0.1, 15, 0.07); tone(ctx, sfx, { t: L4 + 1.2, dur: 0.8, freq: 440, type: "square", gain: 0.012, cutoff: 2000, release: 0.1 }); tone(ctx, sfx, { t: L4 + 1.2, dur: 0.8, freq: 466, type: "square", gain: 0.01, cutoff: 2000, release: 0.1 }); }
  // ===== the flood
  impact(ctx, big, fl.t0 + 0.3, 0.45); tone(ctx, big, { t: fl.t0 + 0.3, dur: 3, freq: 45, gain: 0.12, attack: 0.2, release: 1.5 }); hiss(ctx, sfx, { t: fl.t0 + 0.3, dur: fl.dur, gain: 0.05, type: "lowpass", freq: 900, attack: 0.3, release: 0.6 }); crinkle(fl.t0 + 0.3, fl.dur, 1.2); oompah(fl.t0 + fl.L("n06"), st.t0 + 0.2);
  for (let i = 0; i < 18; i++) tone(ctx, sfx, { t: fl.t0 + 0.5 + rnd() * fl.dur, dur: 0.08, freq: 900 + rnd() * 600, gain: 0.01, release: 0.06 });
  // ===== stop
  { crinkle(st.t0, st.dur * 0.7, 0.6); const tS = wordT("n08", /^stop/i); typeOut(tS - 0.5, 4, 0.12); impact(ctx, big, tS + 0.05, 0.3); }
  // ===== the twist: sad boop; the machine stands; footsteps away
  { const tu = wordT("n09", /^stood/i), tw2 = wordT("n09", /^walked/i); tone(ctx, sfx, { t: tw.t0 + 0.1, dur: 0.25, freq: mtof(72), type: "square", gain: 0.014, cutoff: 3000, release: 0.1 }); tone(ctx, sfx, { t: tw.t0 + 0.4, dur: 0.5, freq: mtof(65), type: "square", gain: 0.014, cutoff: 3000, release: 0.2 });
    tone(ctx, sfx, { t: tu, dur: 0.8, freq: 90, glideTo: 180, type: "sawtooth", gain: 0.03, cutoff: 800, release: 0.1 }); hiss(ctx, sfx, { t: tu, dur: 0.5, gain: 0.03, type: "bandpass", freq: 3000, q: 4 }); for (let i = 0; i < 8; i++) stomp(tw2 + i * 0.52, 1 - i * 0.1);
    [60, 64, 67].forEach((m, i) => piano(ctx, music, tw2 + 1.6 + i * 0.3, m, 0.035, 1.5)); }
  impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.035, cutoff: 1300, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.04, 2));
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1); void whoosh; void riser; void h; void fi;
}
