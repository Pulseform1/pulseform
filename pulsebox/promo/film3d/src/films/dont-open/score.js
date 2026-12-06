// DON'T OPEN THE GAME: the hum of a bedroom at 3 a.m. (computer fan, mains hum), a low drone that never resolves, the
// game's own tinny music box leaking from the speakers, whispers that are almost words (the narrator's voice, reversed
// and stripped of pitch), the ceiling light's buzz as it stutters, a chair's casters. When the game types BEHIND YOU the
// music stops dead. A floorboard creaks. He turns. Black: two seconds of nothing at all. The light switch, a hit, and a
// warm little tune for the punchline. Then, on the last frame before the logo, one more whisper.
import { mtof, rnd, tone, hiss, pad, piano, braam, impact, riser, whoosh, heartbeat, glitch, click, step, buzz } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur, sample }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const lineEnd = (id) => line(id).t + line(id).edur;
  const has = (n) => (tl.sfx || []).includes(n);
  const whisper = (n, t, g = 0.5, pan = 0, rate = 1) => { if (has(n)) sample(n, t, { gain: g, pan, rate }); };

  // the room: computer fan, mains hum
  const roomTone = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.014 * g, type: "lowpass", freq: 700, attack: 0.05, release: 0.05 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 60, gain: 0.01 * g, attack: 0.05, release: 0.05 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 180, gain: 0.003 * g, attack: 0.05, release: 0.05 }); };
  // a drone: a low fifth that rubs against a semitone, and two high tones beating
  const drone = (t0, t1, g = 1, root = 26, rel = 1) => { if (t1 - t0 < 0.2) return; pad(ctx, music, t0, t1 - t0, [root, root + 1, root + 7], { gain: 0.05 * g, cutoff: 300, attack: 1.0, release: rel });
    tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62), gain: 0.004 * g, attack: 1.5, release: rel }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(root + 62) * 1.007, gain: 0.004 * g, attack: 1.5, release: rel }); };
  // the game's music box, small and far away through the monitor speakers
  const musicBox = (t0, t1, g = 0.02) => { const notes = [81, 76, 79, 74, 77, 72, 76, 71]; let i = 0; for (let t = t0; t < t1 - 0.3; t += 0.42, i++) tone(ctx, sfx, { t, dur: 0.9, freq: mtof(notes[i % notes.length]) * (1 + (rnd() - 0.5) * 0.006), type: "triangle", gain: g, attack: 0.003, release: 0.8, cutoff: 3200, pan: 0.15 }); };
  // a floorboard: wood sticking and slipping, a train of tiny clicks through a resonance
  const creak = (t, d = 0.9, g = 0.11, pan = 0) => { let x = t, rate = 38 + rnd() * 10; while (x < t + d) { const k = (x - t) / d; hiss(ctx, sfx, { t: x, dur: 0.012, gain: g * Math.sin(Math.PI * k) * (0.6 + rnd() * 0.4), freq: 520 + 260 * Math.sin(k * 3), q: 9, pan }); x += 1 / (rate + 30 * Math.sin(k * Math.PI)); }
    tone(ctx, sfx, { t, dur: d, freq: 140, glideTo: 110, type: "sawtooth", gain: g * 0.1, cutoff: 500, attack: 0.1, release: 0.3, pan }); };
  const casters = (t, d, g = 0.05, pan = 0, cut = 900) => { hiss(ctx, sfx, { t, dur: d, gain: g, type: "lowpass", freq: cut, attack: 0.05, release: 0, pan }); for (let x = t; x < t + d; x += 0.07 + rnd() * 0.05) click(ctx, sfx, x, g * 0.25); };
  const lightBuzz = (t0, pattern, g = 0.05, cut = 0) => { for (const [a, b, v] of pattern) if (v < 0.5) { buzz(ctx, sfx, t0 + a, Math.min(0.05, b - a), g); click(ctx, sfx, t0 + a, g * 1.4); } else buzz(ctx, sfx, t0 + a, b - a, g * 0.4); };
  const sting = (t, g = 0.3) => { impact(ctx, big, t, g); tone(ctx, big, { t, dur: 1.4, freq: 41, glideTo: 31, gain: g * 0.5, release: 1.3 }); };
  const key = (t, g = 0.09) => { click(ctx, sfx, t, g); tone(ctx, sfx, { t, dur: 0.03, freq: 900 + rnd() * 300, type: "square", gain: g * 0.05, release: 0.02 }); };
  const FLICK = [[0, 0.06, 0.1], [0.12, 0.16, 0.25], [0.2, 0.42, 0.05], [0.5, 0.55, 0.4], [0.62, 0.78, 0.0], [0.86, 0.9, 0.3]];

  // the key times (the same as shots.js)
  const tType = wordT("s7", /^two/i) + 0.45, tFull = tType + 11 * 0.11;
  const L8 = line("s8").t, tOn = L8 - 0.8, tOff = tOn - 2.05;
  const tCut = tFull + 0.05;   // the music stops dead

  // ===== the whole film until the words: room tone; the drone builds shot by shot
  roomTone(0, tOff, 1);
  drone(S("mirror"), S("hall"), 0.6, 26); drone(S("hall"), tCut, 1.0, 25, 0.03);
  musicBox(S("mirror") + 0.4, S("hall") + 0.3, 0.018);

  // ===== hook: his face; a hit and a heartbeat
  { const s = shot("hook"); sting(s.t0 + 0.02, 0.32); hiss(ctx, big, { t: s.t0, dur: 0.6, gain: 0.08, freq: 3000, q: 0.6, release: 0.5 }); heartbeat(ctx, sfx, s.t0 + 0.7, 0.32); heartbeat(ctx, sfx, s.t0 + 1.55, 0.3); }
  // ===== the title card, then his bedroom on the screen
  { const s = shot("mirror"); glitch(ctx, sfx, s.t0, 0.25, 0.05); tone(ctx, sfx, { t: s.t0 + 0.05, dur: 0.9, freq: 220, glideTo: 55, type: "square", gain: 0.012, cutoff: 1200, release: 0.5 });
    const sh = wordT("h2", /^bedroom/i); impact(ctx, big, sh, 0.16); whisper("whisper-b", sh + 0.3, 0.22, -0.7); }
  // ===== same desk, same posters, same bed: each one a jolt in the game
  { for (const re of [/^desk/i, /^posters/i, /^bed/i]) { const t = wordT("s1", re) - 0.15; glitch(ctx, sfx, t, 0.12, 0.045); tone(ctx, sfx, { t, dur: 0.5, freq: 48, gain: 0.07, release: 0.4 }); } }
  // ===== his chair rolls; a beat later, the one in the game rolls too (smaller, through the speakers)
  { const mv = wordT("s2", /^moved/i), gm = wordT("s2", /^the$/i); casters(mv - 0.1, 0.8, 0.06, -0.1); creak(mv + 0.55, 0.35, 0.04);
    casters(gm + 0.15, 0.8, 0.03, 0.2, 2400); heartbeat(ctx, sfx, gm + 0.2, 0.22); }
  // ===== the light stutters. Then the game's does
  { const f0 = wordT("s3", /^flickered/i) - 0.25, g0 = wordT("s3", /^so$/i) + 0.15; lightBuzz(f0, FLICK, 0.06); lightBuzz(g0, FLICK, 0.03); tone(ctx, sfx, { t: g0, dur: 1.2, freq: 3100, gain: 0.004, attack: 0.3, release: 0.6 }); }
  // ===== something tall in the game's hallway: the drone swells, a whisper, heartbeat
  { const tall = wordT("s4", /^something/i); sting(tall - 0.1, 0.26); riser(ctx, music, tall - 1.2, 1.1, 0.06); whisper("whisper-a", tall + 0.2, 0.32, 0.5);
    for (let t = tall + 0.5; t < E("hall"); t += 0.72) heartbeat(ctx, sfx, t, 0.26); }
  // ===== he turns: his chair creaks; the real hallway; quiet. Something far off: two footsteps
  { const s = shot("turn"); creak(s.t0 + 0.1, 0.7, 0.05); hiss(ctx, sfx, { t: s.t0 + 0.2, dur: 0.6, gain: 0.02, freq: 900, q: 1, attack: 0.3 });
    const n = wordT("s5", /^nothing/i); step(ctx, sfx, n + 0.5, 0.025); step(ctx, sfx, n + 1.05, 0.02); }
  // ===== back to the screen: gone
  { const s = shot("gone"); glitch(ctx, sfx, s.t0, 0.14, 0.05); const g = wordT("s6", /^gone/i); sting(g - 0.05, 0.2); whisper("whisper-c", g + 0.35, 0.2, -0.4, 0.9); }
  // ===== the game types two words. Each letter a key; the drone climbs; on the last letter, everything stops
  { for (let i = 0; i < 11; i++) if ("BEHIND YOU."[i] !== " ") key(tType + i * 0.11, 0.1);
    riser(ctx, music, tType - 0.4, tFull - tType + 0.4, 0.08); tone(ctx, music, { t: tType, dur: tFull - tType, freq: mtof(74), glideTo: mtof(79), gain: 0.012, attack: 0.3, release: 0.02 });
    // silence (only the room, quieter); a floorboard right behind him; the camera creeps in
    roomTone(tCut + 0.4, tOff, 0.6); creak(tCut + 0.9, 1.1, 0.14, 0.15); heartbeat(ctx, sfx, tCut + 2.2, 0.3);
    whoosh(ctx, sfx, tOff - 0.6, 0.55, 0.08); }
  // ===== black: two seconds of nothing. The switch; a hit; a stab of brass-ish chord; then something warm and silly
  { click(ctx, sfx, tOn - 0.03, 0.5); hiss(ctx, sfx, { t: tOn - 0.03, dur: 0.05, gain: 0.12, type: "highpass", freq: 2500 });
    impact(ctx, big, tOn, 0.55); braam(ctx, big, tOn, 33, 0.22); hiss(ctx, big, { t: tOn, dur: 0.5, gain: 0.12, freq: 2200, q: 0.5 });
    roomTone(tOn, S("cta"), 0.8);
    // the punchline tune: a bouncy little bass-and-pluck figure under Leo and "Bro"
    const t0 = tOn + 1.1, t1 = S("never") + 0.2, bpm = 104, b = 60 / bpm; let i = 0;
    const bass = [38, 38, 45, 43], mel = [74, 0, 76, 74, 0, 71, 69, 0];
    for (let t = t0; t < t1; t += b, i++) { tone(ctx, music, { t, dur: b * 0.8, freq: mtof(bass[(i >> 1) % 4]), type: "triangle", gain: 0.06, release: b * 0.6, cutoff: 900 }); const m = mel[i % 8]; if (m) tone(ctx, music, { t: t + b * 0.5, dur: 0.25, freq: mtof(m), type: "triangle", gain: 0.03, release: 0.2, cutoff: 3000 }); }
    // "I'm never playing horror games alone again": the tune slows to a hush; then the screen
    const nv = S("never"); [62, 66, 69].forEach((m, k) => piano(ctx, music, nv + 0.15 + k * 0.5, m, 0.04, 2.2));
    const pk = E("never") - 1.25; glitch(ctx, sfx, pk, 0.16, 0.06); sting(pk, 0.3); whisper("whisper-a", pk + 0.1, 0.5, 0.2, 0.85); tone(ctx, music, { t: pk, dur: 1.3, freq: mtof(25), gain: 0.05, attack: 0.05, release: 0.3 }); }
  // ===== Pulsebox: the screen flickers on (buzz), a hit, the drone under the question
  { const s = shot("cta"); for (const [a, b] of [[0.35, 0.45], [0.55, 0.62], [0.7, 0.8]]) { buzz(ctx, sfx, s.t0 + a, b - a, 0.05); click(ctx, sfx, s.t0 + a, 0.08); }
    impact(ctx, big, s.t0 + 0.72, 0.4); drone(s.t0 + 0.5, dur, 0.6, 26); [57, 60, 63, 62].forEach((m, i) => piano(ctx, music, s.t0 + 0.9 + i * 0.9, m, 0.035, 2.5));
    heartbeat(ctx, sfx, dur - 1.4, 0.25); }
  music.gain.setTargetAtTime(0, dur - 0.5, 0.1);
}
