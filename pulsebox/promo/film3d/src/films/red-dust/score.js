// RED DUST: a kid-friendly sci-fi epic built on Space Colony's own music (space-colony.js line 233-247: slow sawtooth pads
// over the chords CH = [0,7,10,14] [-4,3,7,10] [-2,5,9,12] [-7,0,5,8] on A 110 Hz, a sparse triangle arpeggio, a long
// echo). Here the pads and the arp carry the calm build-up; timpani-like drums and a brass-ish lead make it an epic; the
// storm drops to a low drone with the game's alarm (line 194: 880 then 660 Hz squares every 4 s) and its wind noise
// (line 214); the fix brings the research chime (line 118: 587 Hz, 0-4-7-12) and the theme back in a major lift; the
// reveal gets the full band and the terraform chime (line 202: 523 Hz, 0-4-7-12-16). The game's build sound (line 114:
// 440 then 660 Hz squares), the rocket's rumble (line 182: a 90 Hz sawtooth), the mission chime (line 209: 659 Hz).
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const A = 45, CH = [[0, 7, 10, 14], [-4, 3, 7, 10], [-2, 5, 9, 12], [-7, 0, 5, 8]];   // the game's chords (A2 = midi 45)
  const UP = [[0, 7, 12, 16], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 11]];          // the same walk in a bright major lift
  const BAR = 60 / 92 * 4, bb = BAR / 4;
  const chAt = (t, P = CH) => P[Math.floor(Math.max(0, t) / (BAR * 2)) % 4];
  const pads = (t0, t1, g = 1, P = CH) => { for (let t = Math.floor(t0 / (BAR * 2)) * BAR * 2; t < t1; t += BAR * 2) { const a = Math.max(t, t0), e = Math.min(t + BAR * 2, t1); if (e - a < 0.15) continue; const c = chAt(t + 0.01, P);
      pad(ctx, music, a, e - a, c.map((d) => A + 12 + d), { gain: 0.02 * g, cutoff: 1100, attack: 0.4, release: 0.5 }); pad(ctx, music, a, e - a, [A + c[0] - 12], { gain: 0.035 * g, cutoff: 500, attack: 0.3, release: 0.4 }); } };
  const arp = (t0, t1, g = 1, P = CH, step = bb / 2) => { const st = Math.ceil(t0 / step) * step; for (let t = st, i = Math.round(st / step); t < t1 - 0.05; t += step, i++) { const c = chAt(t, P), m = A + 24 + c[[0, 1, 2, 3, 2, 1][i % 6]];
      tone(ctx, music, { t, dur: 0.45, freq: mtof(m), type: "triangle", gain: 0.03 * g, attack: 0.003, release: 0.4 }); tone(ctx, music, { t: t + 0.55, dur: 0.3, freq: mtof(m), type: "triangle", gain: 0.01 * g, attack: 0.003, release: 0.25 }); } };
  const toms = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.03; t += bb / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || k === 6) tone(ctx, music, { t, dur: 0.4, freq: 90, glideTo: 50, gain: 0.22 * g, release: 0.35 }); if (k === 4) snare(ctx, music, t, 0.1 * g); hat(ctx, music, t, 0.012 * g); } };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.03; t += bb / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || k === 4) kick(ctx, music, t, 0.28 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.12 * g); hat(ctx, music, t, (k % 2 ? 0.02 : 0.012) * g); } };
  const THEME = [[0, 1], [7, 0.5], [12, 1.5], [10, 0.5], [7, 0.5], [5, 1], [7, 2], [-1, 1], [0, 0.5], [3, 0.5], [7, 1], [5, 0.5], [3, 0.5], [2, 2], [-1, 1]];
  const brass = (t0, t1, g = 1, tr = 0) => { let t = t0, i = 0; while (t < t1 - 0.12) { const [d, l] = THEME[i % THEME.length], len = Math.min(l * bb, t1 - t); if (d >= 0) { const m = A + 24 + d + tr;
        tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, attack: 0.04, release: 0.12, cutoff: 1900 }); tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m - 12), type: "square", gain: 0.01 * g, attack: 0.04, release: 0.12, cutoff: 1100 }); } t += l * bb; i++; } };
  const drone = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(A - 12), type: "sawtooth", gain: 0.05 * g, attack: 0.4, release: 0.3, cutoff: 260 }); tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(A - 11), type: "sawtooth", gain: 0.025 * g, attack: 0.6, release: 0.3, cutoff: 300 }); };
  const stab = (t, g = 1, minor = true) => (minor ? [57, 60, 64, 69] : [57, 61, 64, 69]).forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2600, attack: 0.005, release: 0.35 }));

  // ---- the game's sounds
  const gchime = (t, base, steps, g = 0.06) => steps.forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.55, freq: base * Math.pow(2, d / 12), type: "triangle", gain: g, release: 0.45 }));
  const buildS = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 440, type: "square", gain: 0.045, release: 0.05 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.08, freq: 660, type: "square", gain: 0.04, release: 0.05 }); hiss(ctx, sfx, { t, dur: 0.35, gain: 0.05, type: "lowpass", freq: 700 }); };
  const alarm = (t0, t1, g = 1) => { for (let t = t0; t < t1 - 0.2; t += 1.6) { tone(ctx, sfx, { t, dur: 0.12, freq: 880, type: "square", gain: 0.03 * g, release: 0.04 }); tone(ctx, sfx, { t: t + 0.14, dur: 0.14, freq: 660, type: "square", gain: 0.03 * g, release: 0.04 }); } };
  const wind = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.09 * g, type: "bandpass", freq: 380, q: 0.6, attack: 0.5, release: 0.5 }); for (let t = t0; t < t1 - 0.6; t += 0.9 + rnd() * 0.7) hiss(ctx, sfx, { t, dur: 0.9, gain: 0.05 * g, freq: 700 + rnd() * 600, freqTo: 300, q: 1.2, attack: 0.4 }); };
  const rumble = (t, d, g = 1) => { tone(ctx, sfx, { t, dur: d, freq: 90, glideTo: 120, type: "sawtooth", gain: 0.06 * g, attack: 0.2, release: 0.4, cutoff: 400 }); hiss(ctx, sfx, { t, dur: d, gain: 0.08 * g, type: "lowpass", freq: 500, attack: 0.3, release: 0.4 }); };
  const swish = (t) => hiss(ctx, sfx, { t, dur: 0.3, gain: 0.06, freq: 1400, freqTo: 3000, q: 1.4 });

  const T = (id) => S(id).t0, E = (id) => S(id).t1;
  // ===== hook: the storm: a low drone, the wind, the alarm, a hit on "dying", a stab on "twelve"
  { const s = S("hook"), wp = wordT("h1", /^dying/i), w12 = wordT("h1", /^twelve/i); drone(s.t0, s.t1, 1); wind(s.t0, s.t1, 1.1); alarm(s.t0 + 0.3, s.t1, 1); impact(ctx, big, s.t0 + 0.02, 0.35);
    tone(ctx, sfx, { t: wp - 0.05, dur: 0.9, freq: 220, glideTo: 70, type: "sawtooth", gain: 0.05, cutoff: 900 }); stab(w12 - 0.04, 1.2); impact(ctx, big, w12 - 0.04, 0.25); }
  // ===== intro: a tape-whoosh back in time, then the game's own pads and arp; the title hit
  { const s = S("intro"), wt = wordT("s1", /^this/i); whoosh(ctx, sfx, s.t0 - 0.2, 0.5, 0.14); chime(ctx, sfx, s.t0 + 0.05, 0.05); pads(s.t0, s.t1, 1); arp(s.t0 + 0.2, s.t1, 0.9); stab(wt - 0.05, 1, false); impact(ctx, big, wt - 0.05, 0.2); }
  // ===== the build-up: pads + arp; toms come in with the building; the theme on the rocket
  { pads(T("start"), E("lab"), 1); arp(T("start"), E("lab"), 1); toms(T("build"), E("lab"), 0.8); brass(T("rocket"), E("rocket"), 0.9); }
  { const s = S("start"); [/^one/i, /^two/i, /^three/i].forEach((re) => tone(ctx, sfx, { t: wordT("s2", re) - 0.05, dur: 0.25, freq: 880, type: "triangle", gain: 0.035, release: 0.2 })); chime(ctx, sfx, wordT("s2", /^nova/i) - 0.05, 0.05); }
  { [/^oxygen/i, /^food/i, /^water/i].forEach((re, i) => tone(ctx, sfx, { t: wordT("s3", re) - 0.05, dur: 0.3, freq: mtof(76 + i * 3), type: "triangle", gain: 0.035, release: 0.25 })); swish(wordT("s3", /^power/i) - 0.1); }
  { buildS(wordT("s4", /^greenhouses/i) - 0.1); buildS(wordT("s4", /^habitats/i) - 0.1); }
  { const s = S("rocket"), wt = wordT("s5", /^ten/i); rumble(s.t0, Math.min(2.6, wt - s.t0 - 0.4), 1.1); impact(ctx, big, s.t0 + Math.min(2.4, wt - s.t0 - 0.72), 0.25); gchime(wt - 0.05, 523, [0, 4, 7, 12]); }
  { buildS(wordT("s6", /^builds/i) - 0.15); const q = wordT("s6", /^quietly/i); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: q + 0.2 + i * 0.22, dur: 0.06, freq: 1320 + i * 60, type: "square", gain: 0.015, release: 0.04 }); }
  // ===== the storm and the crisis: drone, wind, the alarm, a heartbeat-like low pulse
  { const s = S("storm"), ws = wordT("s7", /^dust/i); riser(ctx, music, s.t0, ws - s.t0, 0.05); impact(ctx, big, ws - 0.05, 0.6); stab(ws - 0.05, 1.4); drone(ws, E("fix"), 1); wind(ws - 0.3, E("recover"), 1.2);
    tone(ctx, sfx, { t: wordT("s7", /^drop/i), dur: 1.0, freq: 440, glideTo: 110, type: "sawtooth", gain: 0.04, cutoff: 1200 }); alarm(wordT("s7", /^drop/i) + 0.4, E("fix") - 0.5, 1); }
  { const s = S("crisis"); for (let t = s.t0; t < s.t1; t += bb) tone(ctx, music, { t, dur: 0.3, freq: 55, glideTo: 40, gain: 0.14, release: 0.25 }); }
  // ===== the fix: the research chimes, then the wipers' swish; the theme lifts into the major
  { const wb = wordT("s9", /^better/i), wd = wordT("s9", /^dust/i); tone(ctx, sfx, { t: S("fix").t0 + 0.1, dur: 0.1, freq: 600, type: "triangle", gain: 0.04 }); gchime(wb + 0.15, 587, [0, 4, 7, 12]); gchime(wd, 587, [0, 4, 7, 12, 16]);
    riser(ctx, music, wb, wd - wb, 0.05); for (let i = 0; i < 4; i++) swish(wd + 0.15 + i * 0.25); impact(ctx, big, wd, 0.3); }
  { const s = S("recover"); pads(s.t0, E("passed"), 1, UP); arp(s.t0, E("passed"), 1, UP); drums(s.t0, E("passed"), 0.9); brass(s.t0 + 0.1, E("passed"), 1, 0); stab(s.t0, 1.2, false); }
  { const s = S("passed"), wn = wordT("s11", /^nobody/i); gchime(s.t0 + 0.1, 523, [0, 4, 7]); gchime(wn - 0.05, 659, [0, 4, 7, 12, 16]); }
  // ===== the growth and the reveal: the full band in the major, build pops, the rocket, the terraform chime, the hit
  { const s = S("grow"); pads(s.t0, E("end"), 1.1, UP); arp(s.t0, E("end"), 1, UP); drums(s.t0, E("terra"), 1); brass(s.t0, E("terra"), 1.1, 0);
    for (let t = s.t0 + 0.3; t < s.t1 - 0.6; t += 0.24) tone(ctx, sfx, { t, dur: 0.06, freq: 440 + ((t * 37) % 1) * 300, type: "square", gain: 0.012, release: 0.04 });
    [/^twenty/i, /^sixty/i].forEach((re) => tone(ctx, sfx, { t: wordT("s12", re) - 0.05, dur: 0.3, freq: 1046, type: "triangle", gain: 0.04, release: 0.25 })); gchime(wordT("s12", /^hundred/i) - 0.3, 523, [0, 4, 7, 12]); }
  { const s = S("terra"), wb = wordT("s13", /^terraformers/i); for (let j = 0; j < 3; j++) buildS(wb - 0.2 + j * 0.25); riser(ctx, music, wordT("s13", /^red/i), s.t1 - wordT("s13", /^red/i), 0.05); }
  { const s = S("reveal"); impact(ctx, big, s.t0, 0.5); stab(s.t0, 1.5, false); gchime(s.t0 + 0.1, 523, [0, 4, 7, 12, 16], 0.07); chime(ctx, sfx, wordT("s14", /^breathable/i), 0.07); toms(s.t0, s.t1, 1); brass(s.t0, s.t1 + 0.5, 1.2, 0); }
  { const s = S("end"), wn = wordT("s15", /^nova/i); gchime(s.t0 + 0.15, 784, [0, 4, 7, 12], 0.05); chime(ctx, sfx, wn + 0.2, 0.06); }
  // ===== end card: a light reprise of the game's pads
  { const s = S("cta"); pads(s.t0 + 0.85, dur - 0.3, 0.9, UP); arp(s.t0 + 0.85, dur - 0.3, 0.8, UP); stab(s.t0 + 0.85, 1, false); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
