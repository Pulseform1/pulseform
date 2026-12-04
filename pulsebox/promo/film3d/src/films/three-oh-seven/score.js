// 3:07 sound. Normal time is a light, plucky clock tune (pizzicato bass, glockenspiel, a woodblock tick-tock) over a
// living town or a buzzing class. When the world stops, a deep "whoomp" sucks the sound away and leaves a thin high
// hum, a slow clock tick and whatever Nico does (his steps, a muffled sneaky tune while he plays pranks). When the
// world starts again, a reverse rush and a slam bring everything back. The notes get a dark sting; the crosswalk is a
// pulsing race against the stopwatch with a heartbeat; the old man brings a quiet piano; the truck roars and blasts
// its horn when time restarts; the reveal swells; the porch at dusk has crickets and the theme on a warm piano.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, heartbeat, step, chime, ping } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;

  // ------------------------------------------------------------------ instruments
  const pluck = (t, m, g = 0.05, pan = 0, cut = 2600) => tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: 0.2, cutoff: cut, pan });
  const glock = (t, m, g = 0.03, cut = 0) => { tone(ctx, music, { t, dur: 1.1, freq: mtof(m), gain: g, attack: 0.002, release: 1.0, cutoff: cut }); tone(ctx, music, { t, dur: 0.35, freq: mtof(m) * 2.76, gain: g * 0.25, attack: 0.002, release: 0.3, cutoff: cut }); };
  const wood = (t, hi, g = 0.02, bus = music) => { tone(ctx, bus, { t, dur: 0.05, freq: hi ? 1250 : 930, gain: g, attack: 0.001, release: 0.04 }); hiss(ctx, bus, { t, dur: 0.012, gain: g * 0.4, type: "bandpass", freq: hi ? 2600 : 1900, q: 4 }); };
  const tick = (t, hi, g = 0.03) => { click(ctx, sfx, t, g * 0.5); tone(ctx, sfx, { t, dur: 0.04, freq: hi ? 3200 : 2600, gain: g * 0.3, attack: 0.001, release: 0.03 }); };
  const bassT = (t, m, g = 0.08, d = 0.3, cut = 700) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.004, release: d * 0.8, cutoff: cut });

  // the stop: a deep whoomp that sucks everything out
  const freeze = (t, g = 1) => {
    tone(ctx, big, { t, dur: 0.7, freq: 700, glideTo: 45, gain: 0.09 * g, attack: 0.005, release: 0.5 });
    hiss(ctx, big, { t, dur: 0.55, gain: 0.12 * g, type: "lowpass", freq: 5000, freqTo: 120, attack: 0.005 });
    impact(ctx, big, t + 0.04, 0.22 * g); kick(ctx, big, t + 0.02, 0.35 * g);
    tone(ctx, sfx, { t: t + 0.25, dur: 1.4, freq: 2637, gain: 0.006 * g, attack: 0.3, release: 0.9 });
  };
  // the restart: a reverse rush up into a slam
  const unfreeze = (t, g = 1) => {
    hiss(ctx, big, { t: t - 0.4, dur: 0.42, gain: 0.12 * g, type: "bandpass", freq: 300, freqTo: 5000, q: 0.8, attack: 0.38 });
    tone(ctx, big, { t: t - 0.4, dur: 0.42, freq: 60, glideTo: 600, gain: 0.06 * g, attack: 0.38, release: 0.03 });
    impact(ctx, big, t, 0.28 * g); kick(ctx, big, t, 0.45 * g); snare(ctx, big, t, 0.12 * g);
  };
  // stopped time: a thin high hum, a low air, and the clock ticking once a second
  const frozenBed = (t0, t1, g = 1, ticks = true) => { const d = t1 - t0; if (d <= 0.05) return;
    tone(ctx, sfx, { t: t0, dur: d, freq: 1760, gain: 0.0035 * g, attack: 0.4, release: 0.3 }); tone(ctx, sfx, { t: t0, dur: d, freq: 1767, gain: 0.0025 * g, attack: 0.4, release: 0.3 });
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.008 * g, type: "lowpass", freq: 260, attack: 0.3, release: 0.3 });
    if (ticks) for (let t = t0 + 0.5, i = 0; t < t1 - 0.05; t += 1, i++) tick(t, i % 2, 0.03 * g); };
  // normal time: the street (birds, people, cars far off) or the class (chatter, pencils, chairs)
  const street = (t0, t1, g = 1) => { const d = t1 - t0; if (d <= 0.05) return;
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.01 * g, type: "lowpass", freq: 420, attack: 0.08, release: 0.1 });
    for (let t = t0 + 0.1; t < t1 - 0.2; t += 0.5 + rnd() * 0.7) { const f = 2600 + rnd() * 1800; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.1, dur: 0.07, freq: f, glideTo: f * 1.3, gain: 0.014 * g, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); }
    for (let t = t0; t < t1 - 0.1; t += 0.14) hiss(ctx, sfx, { t, dur: 0.25, gain: 0.007 * g * (0.5 + rnd() * 0.6), type: "bandpass", freq: 300 + rnd() * 500, q: 3, pan: rnd() * 1.2 - 0.6 });
    for (let t = t0 + 0.2; t < t1 - 0.2; t += 0.33) hiss(ctx, sfx, { t, dur: 0.06, gain: 0.006 * g, type: "lowpass", freq: 1300, pan: 0.4 }); };
  const classroom = (t0, t1, g = 1) => { const d = t1 - t0; if (d <= 0.05) return;
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.006 * g, type: "lowpass", freq: 300, attack: 0.08, release: 0.1 });
    for (let t = t0; t < t1 - 0.1; t += 0.12) hiss(ctx, sfx, { t, dur: 0.22, gain: 0.009 * g * (0.5 + rnd() * 0.6), type: "bandpass", freq: 350 + rnd() * 700, q: 3, pan: rnd() * 1.2 - 0.6 });
    for (let t = t0 + 0.3; t < t1 - 0.3; t += 0.4 + rnd() * 0.8) hiss(ctx, sfx, { t, dur: 0.15 + rnd() * 0.2, gain: 0.006 * g, type: "bandpass", freq: 3500, q: 2, pan: rnd() - 0.5 }); };
  const crickets = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 0.1; t += 0.55 + rnd() * 0.3) { const pan = rnd() * 1.4 - 0.7; for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: t + i * 0.05, dur: 0.035, freq: 4400, gain: 0.006 * g, attack: 0.004, release: 0.02, pan }); }
    hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.005 * g, type: "lowpass", freq: 300, attack: 0.5, release: 0.5 }); };

  // the 3:07 theme (D major, plucky, with a tick-tock woodblock). cut < 3000 = heard as if through glass
  const PROG = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]], ROOT = [38, 35, 31, 33];
  const MEL = [78, null, 81, 78, 76, null, 74, 76, 78, null, 74, 71, 73, null, 69, null];
  const theme = (t0, t1, g = 1, bpm = 104, cut = 6000) => { const b = 60 / bpm;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) { const k = Math.floor(i / 4) % 4, fade = clamp((t1 - t) / (2 * b)) * clamp((t - t0) / b + 0.3);
      bassT(t, ROOT[k] + (i % 2 ? 7 : 0), 0.09 * g * fade, 0.28, Math.min(cut, 700));
      if (i % 2) PROG[k].slice(1).forEach((m, j) => pluck(t + j * 0.01, m + 12, 0.018 * g * fade, (j - 1) * 0.3, cut));
      wood(t, i % 2 === 0, 0.016 * g * fade); wood(t + b / 2, false, 0.006 * g * fade);
      const m = MEL[i % 16]; if (m && i >= 4) glock(t, m + 12, 0.024 * g * fade, cut < 3000 ? cut : 0); } };
  // the prank tune: tiptoe pizzicato in D minor, as if heard through glass
  const sneaky = (t0, t1, g = 1, cut = 1600) => { const b = 60 / 120, walk = [50, null, 53, null, 55, null, 56, 57, 50, null, 53, null, 58, 57, 56, 55];
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b / 2) { const fade = clamp((t1 - t) / b) * clamp((t - t0) / b + 0.3), m = walk[i % 16];
      if (m) pluck(t, m - 12, 0.07 * g * fade, 0, cut); if (i % 4 === 2) pluck(t, 74 + (i % 8 === 2 ? 0 : 3), 0.02 * g * fade, 0.4, cut * 1.6); } };
  // the race: a pulsing low D, ticking every beat, a heartbeat underneath
  const race = (t0, t1, g = 1, bpm = 132, cutA = 500, cutB = 1800) => { const b = 60 / bpm, d = t1 - t0;
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b / 2) { const u = (t - t0) / d;
      tone(ctx, music, { t, dur: b * 0.45, freq: mtof(i % 8 === 7 ? 41 : 38), type: "sawtooth", gain: 0.03 * g, attack: 0.005, release: b * 0.3, cutoff: cutA + (cutB - cutA) * u });
      if (i % 2 === 0) tick(t, (i / 2) % 2, 0.022 * g); if (i % 4 === 0) heartbeat(ctx, sfx, t, 0.12 * g * (0.6 + 0.4 * u)); }
    pad(ctx, music, t0, d, [50, 57, 62], { gain: 0.012 * g, cutoff: 900, attack: 0.6, release: 0.3 }); };
  // the sting for each note
  const sting = (t, g = 1) => { impact(ctx, big, t, 0.18 * g); [38, 45, 51, 56].forEach((m, i) => tone(ctx, music, { t, dur: 2.2, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, attack: 0.01, release: 1.6, cutoff: 900, detune: (i - 1.5) * 5 }));
    ping(ctx, sfx, t + 0.05, 0.03 * g); };
  const chords = (t0, t1, list, g = 0.03, arp = 0.05) => { const n = list.length, b = (t1 - t0) / n; list.forEach((ch, i) => ch.forEach((m, j) => piano(ctx, music, t0 + i * b + j * arp, m, g, b * 1.6))); };
  const woof = (t, g = 0.08) => { [0, 0.22].forEach((d) => { tone(ctx, sfx, { t: t + d, dur: 0.13, freq: 330, glideTo: 180, type: "sawtooth", gain: g, attack: 0.005, release: 0.08, cutoff: 1400 }); hiss(ctx, sfx, { t: t + d, dur: 0.1, gain: g * 0.4, type: "bandpass", freq: 900, q: 1.5 }); }); };
  const boing = (t, g = 0.05) => tone(ctx, sfx, { t, dur: 0.42, freq: 190, glideTo: 700, gain: g, attack: 0.005, release: 0.3 });
  const laugh = (t, d = 1.6, g = 0.05) => { for (let x = 0; x < d; x += 0.11) { const f = 500 + rnd() * 500, env = clamp((d - x) / 0.8); tone(ctx, sfx, { t: t + x, dur: 0.09, freq: f, glideTo: f * 0.85, type: "triangle", gain: g * env * (0.5 + rnd() * 0.5), attack: 0.01, release: 0.06, pan: rnd() * 1.2 - 0.6 }); } };
  const thud = (t, g = 0.25) => { tone(ctx, sfx, { t, dur: 0.3, freq: 110, glideTo: 45, gain: g, attack: 0.002, release: 0.25 }); hiss(ctx, sfx, { t, dur: 0.15, gain: g * 0.4, type: "lowpass", freq: 700 }); };
  const crack = (t, g = 0.1) => { for (let k = 0; k < 6; k++) hiss(ctx, sfx, { t: t + k * 0.018 + rnd() * 0.01, dur: 0.03, gain: g * (1 - k * 0.12), type: "highpass", freq: 3500 + rnd() * 3000 }); tone(ctx, sfx, { t, dur: 0.6, freq: 5200, gain: g * 0.08, attack: 0.001, release: 0.55 }); };
  const truckRoar = (t, d, g = 0.2) => { tone(ctx, big, { t, dur: d, freq: 55, glideTo: 70, type: "sawtooth", gain: g * 0.4, attack: 0.05, release: d * 0.6, cutoff: 380 }); hiss(ctx, big, { t, dur: d, gain: g * 0.5, type: "lowpass", freq: 900, freqTo: 300, attack: 0.03, release: d * 0.6 });
    whoosh(ctx, big, t - 0.05, 0.4, g * 0.7, -0.3); };
  const horn = (t, d = 0.9, g = 0.07) => [0, 4].forEach((m) => tone(ctx, big, { t, dur: d, freq: mtof(58 + m), type: "sawtooth", gain: g, attack: 0.01, release: 0.12, cutoff: 2200 }));
  const steps = (t0, t1, rate = 0.38, g = 0.05, hard = true) => { for (let t = t0; t < t1 - 0.05; t += rate) step(ctx, sfx, t, g, hard); };

  // ------------------------------------------------------------------ 1. the hook: a busy street stops dead
  let tFreeze = 0;
  if (S.hook) { const s = S.hook; tFreeze = wordT(s, "h1", /^stops/i, 0.4) - 0.05;
    street(s.t0, tFreeze); theme(s.t0, tFreeze + 0.05, 1, 104); freeze(tFreeze);
    frozenBed(tFreeze + 0.3, end(s)); steps(tFreeze + 0.6, end(s), 0.42, 0.04);
    const t2 = s.t0 + s.L("h2"); [74, 78, 81, 86].forEach((m, i) => glock(t2 + 0.3 + i * 0.18, m, 0.03)); }
  // 2. the watch cracks: class chatter, a crack, the stop
  if (S.crack) { const s = S.crack, tc = wordT(s, "s1", /^cracked/i, 0.35) - 0.1;
    classroom(s.t0, tc); theme(s.t0, tc, 0.6, 104, 1800); crack(tc, 0.12); freeze(tc + 0.02, 0.8); frozenBed(tc + 0.3, end(s));
    pad(ctx, music, tc + 0.4, end(s) - tc - 0.2, [50, 57, 62, 69], { gain: 0.014, cutoff: 1200, attack: 0.8, release: 0.4, type: "triangle" }); }
  // 3-4. birds in the sky, rain in the air; sixty seconds all his own
  for (const id of ["still", "alone"]) if (S[id]) frozenBed(S[id].t0, end(S[id]));
  if (S.still) { const s = S.still; [86, 90, 93, 98].forEach((m, i) => glock(s.t0 + 0.4 + i * 0.5, m, 0.016)); hiss(ctx, sfx, { t: s.t0 + s.dur * 0.5, dur: s.dur * 0.5, gain: 0.004, type: "highpass", freq: 6000, attack: 0.4, release: 0.3 }); }
  if (S.alone) { const s = S.alone; chords(s.t0 + 0.1, end(s), [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66]], 0.024, 0.07); [78, 81, 83, 86].forEach((m, i) => glock(s.t0 + 0.3 + i * (s.dur / 4.5), m, 0.025)); }
  // 5-6. the pranks: a tiptoe tune through the glass
  if (S.laces) { const s = S.laces; frozenBed(s.t0, end(s), 0.8); sneaky(s.t0, end(s), 1, 1600); }
  if (S.hat) { const s = S.hat; frozenBed(s.t0, end(s), 0.8); sneaky(s.t0, end(s), 1, 1900);
    steps(s.t0 + s.dur * 0.32, s.t0 + s.dur * 0.68, 0.3, 0.04); boing(s.t0 + s.dur * 0.75, 0.05); }
  // 7. nobody ever noticed: time starts, the dog barks, the mayor gasps; the bully trips and the class laughs
  if (S.never) { const s = S.never, half = s.dur * 0.5, tU = s.t0 + 0.15;
    unfreeze(tU, 0.8); street(tU + 0.05, s.t0 + half); woof(tU + 0.3, 0.07); theme(tU, end(s), 0.8, 112);
    const tc = s.t0 + half; classroom(tc, end(s)); thud(tc + 0.55, 0.25); laugh(tc + 0.7, 1.4, 0.04); tone(ctx, sfx, { t: tc + 0.3, dur: 0.3, freq: 600, glideTo: 220, type: "triangle", gain: 0.03, release: 0.2 }); }
  // 8-10. 3:07 again; a note. "I see you, Nico." who wrote it?
  if (S.note) { const s = S.note, tf = wordT(s, "s7", /^3:07|^three/i, 0.35) - 0.05;
    classroom(s.t0, tf); theme(s.t0, tf, 0.7, 104, 2200); freeze(tf); frozenBed(tf + 0.3, end(s)); }
  if (S.noteclose) { const s = S.noteclose; sting(s.t0 + 0.08); frozenBed(s.t0, end(s), 0.6); }
  if (S.who) { const s = S.who; frozenBed(s.t0, end(s), 0.7, false);
    for (let t = s.t0, i = 0; t < end(s) - 0.1; t += 0.5, i++) { tone(ctx, music, { t, dur: 0.4, freq: mtof(i % 4 === 3 ? 39 : 38), type: "sawtooth", gain: 0.022, attack: 0.01, release: 0.3, cutoff: 420 }); tick(t + 0.25, i % 2, 0.025); }
    pad(ctx, music, s.t0, s.dur, [62, 63], { gain: 0.008, cutoff: 1400, attack: 0.6, release: 0.4, type: "triangle" }); }
  // 11-12. the next day; another one. TOMORROW. 3:07. THE CROSSWALK.
  if (S.note2) { const s = S.note2, tf = s.t0 + Math.min(0.5, s.dur * 0.2); classroom(s.t0, tf); freeze(tf, 0.8); frozenBed(tf + 0.3, end(s)); }
  if (S.note2close) { const s = S.note2close; sting(s.t0 + 0.08, 1.1); frozenBed(s.t0, end(s), 0.6); riser(ctx, big, end(s) - 1.0, 1.0, 0.08); }
  // 13-17. the race: he runs; the girl, the truck, forty seconds, dragging her back
  if (S.run) { const s = S.run, tf = s.t0 + 0.25; street(s.t0, tf); freeze(tf); frozenBed(tf + 0.2, end(s), 0.6, false); steps(tf + 0.1, end(s), 0.26, 0.06); }
  const raceA = S.run ? S.run.t0 + 0.4 : 0, raceB = S.moved ? S.moved.t0 : 0;
  if (S.run && S.moved) race(raceA, raceB, 1, 132, 400, 2200);
  if (S.girl) { const s = S.girl; frozenBed(s.t0, end(s), 0.5, false); steps(s.t0, s.t0 + s.dur * 0.5, 0.26, 0.05); }
  if (S.truck) { const s = S.truck; impact(ctx, big, s.t0 + 0.05, 0.2); tone(ctx, music, { t: s.t0 + 0.05, dur: s.dur, freq: mtof(26), type: "sawtooth", gain: 0.03, attack: 0.02, release: s.dur * 0.6, cutoff: 260 }); frozenBed(s.t0, end(s), 0.5, false); }
  if (S.timer) { const s = S.timer; chime(ctx, sfx, s.t0 + 0.1, 0.02); frozenBed(s.t0, end(s), 0.4, false); }
  if (S.pull) { const s = S.pull; frozenBed(s.t0, end(s), 0.4, false); for (let t = s.t0 + 0.2, i = 0; t < end(s) - 0.1; t += s.dur / 9, i++) { step(ctx, sfx, t, 0.06, true); hiss(ctx, sfx, { t: t + 0.05, dur: 0.18, gain: 0.012, type: "bandpass", freq: 1200, q: 1 }); }
    riser(ctx, big, end(s) - 1.4, 1.4, 0.07); }
  // 18-21. something else moved: the music drops away; an old man; the wave; the watch
  if (S.moved) { const s = S.moved; frozenBed(s.t0, end(s), 0.9); hiss(ctx, big, { t: s.t0, dur: 0.6, gain: 0.05, type: "lowpass", freq: 3000, freqTo: 200 });
    tone(ctx, music, { t: s.t0 + 0.2, dur: s.dur, freq: mtof(62), gain: 0.02, attack: 0.6, release: 0.6 }); tone(ctx, music, { t: s.t0 + 0.2, dur: s.dur, freq: mtof(69), gain: 0.012, attack: 1.0, release: 0.6 }); }
  if (S.oldman) { const s = S.oldman; frozenBed(s.t0, end(s), 0.6); [74, 73, 71, 69].forEach((m, i) => piano(ctx, music, s.t0 + 0.2 + i * (s.dur / 4.2), m, 0.03, 2.5));
    pad(ctx, music, s.t0, s.dur + 0.2, [50, 57, 62], { gain: 0.012, cutoff: 900, attack: 1.0, release: 0.5, type: "triangle" }); }
  if (S.wave) { const s = S.wave; frozenBed(s.t0, end(s), 0.6); chords(s.t0 + 0.05, end(s), [[43, 50, 59, 62, 66], [45, 52, 57, 61, 64]], 0.028, 0.06); }
  if (S.watch2) { const s = S.watch2; chime(ctx, sfx, s.t0 + 0.1, 0.03); crack(s.t0 + 0.12, 0.05); frozenBed(s.t0, end(s), 0.5, false);
    for (let k = 0; k < 3; k++) tick(s.t0 + 0.6 + k * 0.6, k % 2, 0.04); riser(ctx, big, end(s) - 1.2, 1.2, 0.1); }
  // 22-23. the minute ends: the rush, the slam, the truck roaring through, its horn; then the street again
  if (S.restart) { const s = S.restart, t0 = s.t0 + Math.max(0.1, s.lead + 0.15);
    frozenBed(s.t0, t0 - 0.35, 0.5, false); unfreeze(t0, 1.2); truckRoar(t0 + 0.05, 1.8, 0.24); horn(t0 + 0.12, 1.0, 0.06); street(t0 + 0.1, end(s), 0.9); }
  if (S.safe) { const s = S.safe, tA = wordT(s, "s22", /^and$/i, 0.45);
    street(s.t0, end(s), 0.9); theme(s.t0, tA, 0.55, 96);
    piano(ctx, music, tA + 0.1, 62, 0.035, 3); piano(ctx, music, tA + 0.1, 69, 0.02, 3); }
  // 24-25. he knew. it was him, sixty years from now (a swell, and a shimmer on the swap)
  if (S.knew) { const s = S.knew; street(s.t0, end(s), 0.5); chords(s.t0 + 0.05, end(s), [[50, 57, 62, 66], [49, 57, 61, 64]], 0.03, 0.08);
    pad(ctx, music, s.t0, s.dur + 0.3, [50, 57, 62, 66], { gain: 0.012, cutoff: 1200, attack: 0.8, release: 0.5 }); }
  if (S.himself) { const s = S.himself, tS = s.t0 + s.dur * 0.42; street(s.t0, end(s), 0.4);
    chords(s.t0 + 0.05, end(s), [[47, 54, 59, 62, 66], [43, 50, 59, 62, 67]], 0.034, 0.08); chime(ctx, sfx, tS - 0.03, 0.04); whoosh(ctx, sfx, tS - 0.3, 0.32, 0.04);
    pad(ctx, music, s.t0, s.dur + 0.3, [55, 62, 66, 71], { gain: 0.016, cutoff: 1500, attack: 0.5, release: 0.6 }); }
  // 26-27. that night, the porch: crickets, the theme on a warm piano
  if (S.pocket && S.lastnote) { const t0 = S.pocket.t0, t1 = end(S.lastnote); crickets(t0, t1 + 0.3);
    const b = 60 / 80, mel = [78, 81, 78, 76, 74, 76, 78, null, 74, 71, 73, 69];
    for (let i = 0, t = t0 + 0.2; t < t1 - 0.2; i++, t += b) { const k = Math.floor(i / 4) % 4; if (i % 4 === 0) PROG[k].forEach((m, j) => piano(ctx, music, t + j * 0.05, m, 0.022, b * 4)); const m = mel[i % 12]; if (m) piano(ctx, music, t + b * 0.5, m, 0.026, 1.8); }
    hiss(ctx, sfx, { t: S.pocket.t0 + S.pocket.dur * 0.35, dur: 0.4, gain: 0.02, type: "bandpass", freq: 2400, q: 0.8 }); }
  // 28. the next day, 3:07: it stops again, and he runs off grinning; the theme takes off
  if (S.ask) { const s = S.ask, tf = s.t0 + 0.35; street(s.t0, tf); freeze(tf); frozenBed(tf + 0.3, end(s), 0.6, false);
    theme(tf + 0.5, end(s) + 0.4, 1.1, 120); for (let t = tf + 0.5; t < end(s); t += 60 / 120) kick(ctx, music, t, 0.18);
    steps(s.t0 + s.dur * 0.4, end(s), 0.24, 0.05); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [50, 57, 62, 66], { gain: 0.024, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" });
    [78, 81, 86, 81, 78].forEach((m, i) => glock(c.t0 + 0.5 + i * 0.7, m, 0.025)); for (let t = c.t0 + 0.5, i = 0; t < dur - 0.5; t += 0.6, i++) wood(t, i % 2, 0.012); }
}
