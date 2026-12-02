// LAST PLAYER: rain under everything (wide and close; thin and hissy through the security cameras), a low drone,
// the CCTV hum; the machine arriving in a burst of static and a sub boom; wet footsteps; lamps dying with a fizz and
// a clunk; the camera's servo; an 8-bit attract tune in a minor key; bleeps that spell her name; the chiptune that
// detunes when something walks into the game; a rat; heartbeats; the frantic last level; a sour fanfare; then dead
// silence on the black glass, and the sting.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, braam, heartbeat, glitch, screech, buzz } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), shots = (id) => tl.shots.filter((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  // ---------------------------------------------------------------- sounds
  const rain = (t0, d, g = 1, lofi = false) => { if (d <= 0.05) return;
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.045 * g, type: lofi ? "bandpass" : "highpass", freq: lofi ? 2600 : 1800, q: lofi ? 0.6 : 0.5, attack: 0.3, release: 0.3 });
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.03 * g, type: "lowpass", freq: lofi ? 900 : 600, attack: 0.3, release: 0.3 });
    if (!lofi) for (let t = t0; t < t0 + d; t += 0.07 + rnd() * 0.25) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.012 * g * rnd(), type: "bandpass", freq: 2500 + rnd() * 4000, q: 3, pan: rnd() * 2 - 1 }); };   // drips
  const hum = (t0, d, g = 1) => { tone(ctx, sfx, { t: t0, dur: d, freq: 60, type: "sawtooth", gain: 0.006 * g, cutoff: 300, attack: 0.05, release: 0.05 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.008 * g, type: "highpass", freq: 6000, attack: 0.05 }); };
  const drone = (t0, d, root = 33, g = 1) => { if (d <= 0.1) return; for (const [m, k] of [[root, 1], [root + 7, 0.5], [root + 13, 0.3]]) tone(ctx, music, { t: t0, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.02 * g * k, cutoff: 260, attack: Math.min(2, d * 0.4), release: Math.min(1.5, d * 0.3), detune: rnd() * 12 }); };
  const wetStep = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.09, gain: 0.06 * g, type: "lowpass", freq: 700 }); hiss(ctx, sfx, { t: t + 0.01, dur: 0.12, gain: 0.025 * g, type: "bandpass", freq: 3200, q: 1.2 }); tone(ctx, sfx, { t, dur: 0.06, freq: 95, glideTo: 55, gain: 0.05 * g }); };
  const heavyStep = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 70, glideTo: 35, gain: 0.12 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.15, gain: 0.05 * g, type: "lowpass", freq: 500 }); };
  const fizz = (t) => { for (let k = 0; k < 6; k++) { buzz(ctx, sfx, t + k * 0.045, 0.03, 0.05); click(ctx, sfx, t + k * 0.045 + rnd() * 0.02, 0.08); } tone(ctx, sfx, { t: t + 0.28, dur: 0.15, freq: 110, glideTo: 50, gain: 0.08 }); hiss(ctx, sfx, { t: t + 0.28, dur: 0.1, gain: 0.04, type: "lowpass", freq: 400 }); };
  const servo = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 520, glideTo: 610, type: "square", gain: 0.006, cutoff: 1800, attack: 0.05, release: 0.05 }); hiss(ctx, sfx, { t, dur: d, gain: 0.01, freq: 3000, q: 2 }); click(ctx, sfx, t + d, 0.1); };
  const chip = (t, m, d = 0.12, g = 1, type = "square", det = 0) => tone(ctx, music, { t, dur: d, freq: mtof(m), type, gain: 0.014 * g, cutoff: 5000, release: 0.03, detune: det });
  const ATTRACT = [69, 72, 76, 75, 72, 69, 68, 71];   // A minor with a sour note
  const attract = (t0, t1, g = 1, step = 0.16) => { for (let t = t0, i = 0; t < t1 - 0.05; t += step, i++) { chip(t, ATTRACT[i % 8], step * 0.8, g * 0.6); if (i % 2 === 0) chip(t, ATTRACT[i % 8] - 24, step * 1.6, g * 0.5, "triangle"); } };
  const chiptune = (t0, t1, g = 1, detuneTo = 0, step = 0.14) => { const bass = [45, 45, 48, 44], lead = [69, 72, 74, 72, 76, 74, 72, 71];
    for (let t = t0, i = 0; t < t1 - 0.05; t += step, i++) { const k = (t - t0) / Math.max(0.1, t1 - t0), det = detuneTo * k * (i % 2 ? 1 : -1);
      chip(t, lead[i % 8], step * 0.7, g * 0.7, "square", det); if (i % 2 === 0) chip(t, bass[Math.floor(i / 8) % 4], step * 1.6, g * 0.9, "triangle", det); if (i % 4 === 2) hiss(ctx, music, { t, dur: 0.04, gain: 0.02 * g, type: "highpass", freq: 6000 }); } };
  const blips = (t0, n, step = 0.09, g = 1) => { for (let i = 0; i < n; i++) chip(t0 + i * step, 84 + (i % 3) * 3, 0.05, g); };
  const arrive = (t) => { glitch(ctx, sfx, t, 0.55, 0.06); buzz(ctx, sfx, t, 0.55, 0.05); impact(ctx, big, t + 0.5, 0.35); tone(ctx, big, { t: t + 0.5, dur: 2.5, freq: 31, gain: 0.2, release: 2.3 }); };
  const rat = (t) => { for (let k = 0; k < 14; k++) hiss(ctx, sfx, { t: t + k * 0.035, dur: 0.02, gain: 0.05, type: "bandpass", freq: 3500 + rnd() * 2000, q: 2, pan: -0.8 + k * 0.12 }); tone(ctx, sfx, { t: t + 0.05, dur: 0.12, freq: 3800, glideTo: 4600, gain: 0.02, release: 0.08 }); tone(ctx, sfx, { t: t + 0.22, dur: 0.08, freq: 4200, glideTo: 3900, gain: 0.015 }); };
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.45 * g); braam(ctx, big, t, 33, 0.22 * g); screech(ctx, sfx, t, 1.1, 0.2 * g); hiss(ctx, sfx, { t, dur: 0.9, gain: 0.12 * g, type: "bandpass", freq: 1800, freqTo: 600, q: 0.8, release: 0.6 }); for (const m of [61, 62, 67, 68]) tone(ctx, sfx, { t, dur: 1.2, freq: mtof(m), type: "sawtooth", gain: 0.025 * g, cutoff: 3000, release: 1, detune: rnd() * 40 }); };
  const ding = (t, m = 88, g = 1) => { tone(ctx, music, { t, dur: 1.6, freq: mtof(m), gain: 0.02 * g, release: 1.5 }); tone(ctx, music, { t, dur: 1.6, freq: mtof(m) * 1.012, gain: 0.012 * g, release: 1.5 }); };

  const S = Object.fromEntries(["cctv", "cord", "walk", "cam", "arcade", "look", "posters", "play", "reflect", "after", "next", "cta"].map((id) => [id, shot(id)]));
  const games = shots("game"), scores = shots("score");
  const alleyEnd = S.next.t0;
  // ===== under everything: rain (thin through the cameras), the drone
  for (const s of tl.shots) { if (s.id === "cta") continue; const cc = ["cctv", "after"].includes(s.id) || (s.id === "next" && true); rain(s.t0, s.dur + 0.05, cc ? 0.7 : 1, cc); if (cc) hum(s.t0, s.dur, 1); }
  drone(0, S.reflect.t0, 33, 1); drone(S.after.t0, alleyEnd - S.after.t0 + 6, 32, 0.8);
  // ===== the hook: 02:59:58... the machine arrives; it isn't plugged in
  { arrive(1.25); attract(1.9, S.cord.t1, 0.5); const tP = wordT("h02", /^plugged/i); braam(ctx, big, tP, 33, 0.14); tone(ctx, music, { t: tP, dur: 2.4, freq: mtof(80), glideTo: mtof(79), gain: 0.01, attack: 0.05, release: 2 }); }
  // ===== the walk: footsteps; the lights die; the camera turns
  { const s = S.walk, L2 = s.t0 + s.L("n02"); attract(s.t0, L2, 0.25);
    for (let t = L2; t < S.arcade.t0 + 1.2; t += 0.52) wetStep(t, 0.9);
    fizz(wordT("n03", /^out/i)); fizz(wordT("n03", /^next/i));
    const tT = wordT("n04", /^turned/i); servo(tT, 0.9); tone(ctx, music, { t: tT + 0.9, dur: 2, freq: mtof(45), gain: 0.03, type: "sawtooth", cutoff: 400, release: 1.5 }); }
  // ===== the arcade: insert coin; FREE PLAY... MAYA
  { const s = S.arcade; attract(s.t0, wordT("n06", /^changed/i), 0.6); chip(wordT("n05", /^insert/i), 84, 0.08); chip(wordT("n05", /^insert/i) + 0.1, 79, 0.12);
    const tCh = wordT("n06", /^changed/i), tM = wordT("n06", /^maya/i); glitch(ctx, sfx, tCh, 0.25, 0.05); blips(tCh + 0.2, 9, 0.07, 0.8); for (let i = 0; i < 4; i++) chip(tM + i * 0.15, [64, 67, 63, 60][i], 0.14, 1.1); impact(ctx, big, tM, 0.25); }
  // ===== the game: this alley; it walks in; it's closer
  { const g1 = games[0], g2 = games[1]; const t9 = wordT("n09", /^someone/i), tB = wordT("n09", /^behind/i);
    chiptune(g1.t0, t9, 1); chiptune(t9, g1.t1, 0.8, 70); for (let t = t9 + 0.3, i = 0; t < g1.t1; t += 0.42, i++) chip(t, 40, 0.1, 1.2, "square", -30);   // its footsteps, in 8-bit
    tone(ctx, music, { t: tB, dur: 2, freq: mtof(81), glideTo: mtof(80), gain: 0.012, attack: 0.02, release: 1.6 });
    if (g2) { chiptune(g2.t0, g2.t1, 0.7, 120, 0.12); for (let t = g2.t0; t < g2.t1; t += 0.8) heartbeat(ctx, sfx, t, 0.4); glitch(ctx, sfx, wordT("n11", /^closer/i), 0.3, 0.05); impact(ctx, big, wordT("n11", /^closer/i), 0.2); } }
  // ===== she turns: nobody; the rat
  { const s = S.look; whoosh(ctx, sfx, wordT("n10", /^turned/i), 0.45, 0.06); rat(wordT("n10", /^nobody/i) + 0.2); impact(ctx, big, wordT("n10", /^nobody/i) + 0.2, 0.18); void s; }
  // ===== the high scores (names and years); the posters; the rule
  { const s1 = scores[0]; const tN = wordT("n12", /^names/i); for (let i = 0; i < 5; i++) ding(tN + i * 0.42, 88 - i, 0.9); pad(ctx, music, s1.t0, S.posters.t1 - s1.t0, [33, 40, 44, 48], { gain: 0.03, cutoff: 700, attack: 1.2, release: 0.6, type: "sawtooth" });
    const tMp = wordT("n13", /^missing/i); braam(ctx, big, tMp, 33, 0.12);
    const s2 = scores[1]; if (s2) { blips(s2.t0 + 0.4, 16, 0.06, 0.8); impact(ctx, big, wordT("n14", /^leave/i), 0.2); } }
  // ===== the last level: faster; it gets closer; NEW HIGH SCORE
  { const s = S.play, L16 = s.t0 + s.L("n16"); chiptune(s.t0, L16, 1.2, 40, 0.085); for (let t = s.t0, i = 0; t < L16; t += Math.max(0.32, 0.75 - i * 0.05), i++) heartbeat(ctx, sfx, t, 0.5);
    for (let t = s.t0 + 0.3, i = 0; t < L16; t += Math.max(0.35, 0.9 - i * 0.07), i++) heavyStep(t, 0.6 + i * 0.05);   // footsteps behind her, closer
    riser(ctx, sfx, L16 - 1.6, 1.6, 0.06);
    [72, 76, 79, 84, 83].forEach((m, i) => chip(L16 + i * 0.11, m, 0.18, 1.3)); chip(L16 + 0.6, 82, 0.6, 1.3, "square", -40); }
  // ===== the black glass: everything stops; the reflection; the sting
  { const s = S.reflect, l17 = line("n17"), scare = l17.t + l17.edur + 0.08;
    tone(ctx, sfx, { t: s.t0, dur: 0.15, freq: 90, glideTo: 40, gain: 0.08 }); tone(ctx, sfx, { t: s.t0, dur: 2.2, freq: 15600, glideTo: 9000, gain: 0.004, release: 2 }); click(ctx, sfx, s.t0, 0.3);   // the CRT dying
    tone(ctx, music, { t: s.t0 + 0.5, dur: scare - s.t0 - 0.5, freq: mtof(28), type: "sawtooth", gain: 0.03, cutoff: 200, cutoffTo: 900, attack: 1.5, release: 0.05 });
    tone(ctx, music, { t: wordT("n17", /^saw/i), dur: scare - wordT("n17", /^saw/i), freq: mtof(80), glideTo: mtof(86), gain: 0.008, attack: 0.5, release: 0.02 });
    sting(scare, 2.6); impact(ctx, big, scare + 0.02, 0.6); for (let k = 0; k < 3; k++) hiss(ctx, sfx, { t: scare + k * 0.05, dur: 0.5, gain: 0.18, type: "bandpass", freq: 900 + k * 700, q: 0.7, release: 0.4 }); }
  // ===== 03:01: the empty alley; the phone
  { const tPh = wordT("n18", /^phone/i); tone(ctx, sfx, { t: tPh + 0.2, dur: 0.35, freq: 160, type: "square", gain: 0.012, cutoff: 600 }); tone(ctx, sfx, { t: tPh + 0.75, dur: 0.35, freq: 160, type: "square", gain: 0.012, cutoff: 600 }); }   // it buzzes, face down
  // ===== tonight: a different alley; her name at the top
  { const s = S.next; arrive(s.t0 + 1.0); attract(s.t0 + 1.6, s.t1, 0.35); const tNew = wordT("n20", /^new/i); ding(tNew, 76, 1.2); tone(ctx, music, { t: tNew, dur: 3, freq: mtof(77), glideTo: mtof(76), gain: 0.012, release: 2.5 }); braam(ctx, big, tNew + 0.4, 33, 0.1); }
  // ===== CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.03, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
