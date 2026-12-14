// STAY AWAKE: a cozy tiptoe Christmas cue at 112 bpm in C major (pizzicato bass, a celesta tune, sleigh-bell shakers,
// a soft pad), with the laptop on top: every Penalty Shootout sound is the game's own (the kick, the dive, the goal chime,
// the low buzz when it goes the other player's way, the clang off the woodwork), placed where it happens on the screen (kicks.js).
// The THUMPs are a deep roof thud and the music stops dead; a tape rewind; the nod is a music box and a little snore;
// the CRASH is a glass smash; the climax is a tiptoe and a heartbeat, the chip a slow floaty rise; the jaw drop a
// sad trombone; midnight a music box and far-off sleigh bells; the morning a warm chord and birds.
import { mtof, rnd, tone, hiss, pad, kick, hat, impact, whoosh, riser, chime, click, heartbeat, bird } from "../../audio.js";
import { RUN, gameMaps, keyInv } from "./kicks.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 112, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (C major: C Am F G)
  const ROOT = [36, 33, 41, 43], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pizz = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "triangle", gain: 0.07 * g, attack: 0.002, release: 0.18, cutoff: 1400, cutoffTo: 500 });
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.04; t += b, i++) { const c = chordAt(t); pizz(t, ROOT[c] + 12 + (i % 2 ? QUAL[c][2] : 0), g); } };
  const cel = (t, m, g = 1, d = 0.5) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sine", gain: 0.035 * g, attack: 0.002, release: d * 0.9 }); tone(ctx, music, { t, dur: d * 0.6, freq: mtof(m + 12), type: "sine", gain: 0.012 * g, attack: 0.002, release: d * 0.5 }); };
  const TUNE = [[72, 0.5], [74, 0.5], [76, 1], [79, 0.5], [76, 0.5], [74, 1], [72, 0.5], [69, 0.5], [72, 1], [74, 0.5], [76, 0.5], [74, 0.5], [71, 0.5], [67, 1], [-1, 1],
    [72, 0.5], [74, 0.5], [76, 1], [79, 0.5], [81, 0.5], [79, 1], [77, 0.5], [76, 0.5], [74, 1], [76, 0.5], [74, 0.5], [71, 0.5], [74, 0.5], [72, 1.5], [-1, 0.5]];
  const tune = (t0, t1, g = 1, off = 0) => { let t = Math.ceil(t0 / b) * b, i = off; while (t < t1 - 0.1) { const [m, d] = TUNE[i % TUNE.length]; if (m > 0) cel(t, m, g, Math.min(d * b * 1.4, 0.8)); t += d * b; i++; } };
  const shaker = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) hiss(ctx, music, { t, dur: 0.07, gain: (i % 2 ? 0.012 : 0.02) * g, type: "highpass", freq: 6500, release: 0.05 }); };
  const warm = (t0, t1, g = 1) => { for (let t = Math.floor(t0 / (b * 4)) * b * 4; t < t1; t += b * 4) { const c = chordAt(t + 0.01), a = Math.max(t, t0), e = Math.min(t + b * 4, t1); if (e - a > 0.1) pad(ctx, music, a, e - a, QUAL[c].map((q) => ROOT[c] + 24 + q), { gain: 0.012 * g, cutoff: 1300, attack: 0.15, release: 0.3, type: "triangle" }); } };
  const band = (t0, t1, g = 1, mel = true) => { bass(t0, t1, g); shaker(t0, t1, g); warm(t0, t1, g); if (mel) tune(t0, t1, g); };
  const tiptoe = (t0, t1, g = 1) => { for (let t = t0, i = 0; t < t1 - 0.05; t += b / 2, i++) pizz(t, [48, 55, 51, 55][i % 4] - (i % 8 >= 4 ? 2 : 0), 0.8 * g); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => cel(t + i * 0.012, m, 1.2 * g, 0.7));

  // ---------------------------------------------------------------- the house and the gags
  const jingle = (t, g = 1, pan = 0, n = 3) => { for (let k = 0; k < n; k++) { const tt = t + k * 0.11 + rnd() * 0.02; hiss(ctx, sfx, { t: tt, dur: 0.09, gain: 0.05 * g, type: "highpass", freq: 6000, release: 0.07, pan });
      for (let j = 0; j < 4; j++) tone(ctx, sfx, { t: tt + rnd() * 0.02, dur: 0.18, freq: 2600 + rnd() * 3000, type: "sine", gain: 0.012 * g, release: 0.16, pan }); } };
  const thump = (t, g = 1) => { impact(ctx, big, t, 0.45 * g); tone(ctx, sfx, { t, dur: 0.35, freq: 90, glideTo: 45, type: "sine", gain: 0.3 * g, release: 0.3 }); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.12 * g, type: "lowpass", freq: 500, release: 0.2 });
    hiss(ctx, sfx, { t: t + 0.25, dur: 0.6, gain: 0.04 * g, type: "lowpass", freq: 1800, attack: 0.1, release: 0.4 }); };
  const smash = (t) => { for (let k = 0; k < 16; k++) { const tt = t + rnd() * 0.25; tone(ctx, sfx, { t: tt, dur: 0.12 + rnd() * 0.2, freq: 2500 + rnd() * 4000, type: "triangle", gain: 0.02, release: 0.15, pan: rnd() - 0.5 }); }
    hiss(ctx, sfx, { t, dur: 0.4, gain: 0.14, type: "highpass", freq: 3500, release: 0.35 }); click(ctx, sfx, t, 0.4); tone(ctx, sfx, { t, dur: 0.2, freq: 160, glideTo: 70, type: "sine", gain: 0.12, release: 0.15 }); };
  const tick = (t, g = 1, hi = true) => click(ctx, sfx, t, (hi ? 0.1 : 0.07) * g);
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(72), glideTo: mtof(48), type: "triangle", gain: 0.05, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const yawn = (t) => tone(ctx, sfx, { t, dur: 0.9, freq: 330, glideTo: 200, type: "triangle", gain: 0.025, attack: 0.2, release: 0.5, vibrato: 5, vibratoDepth: 8 });
  const snore = (t) => { hiss(ctx, sfx, { t, dur: 0.7, gain: 0.04, type: "lowpass", freq: 380, attack: 0.3, release: 0.3 }); tone(ctx, sfx, { t: t + 0.9, dur: 0.5, freq: 700, glideTo: 1000, type: "sine", gain: 0.012, attack: 0.1, release: 0.3 }); };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.35, freq: 220, glideTo: 660, type: "triangle", gain: 0.06, release: 0.25, vibrato: 18, vibratoDepth: 30 });
  const trombone = (t) => [[55, 0.32], [54, 0.32], [53, 0.32], [52, 0.9]].reduce((tt, [m, d]) => { tone(ctx, sfx, { t: tt, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.035, cutoff: 1100, attack: 0.03, release: 0.12, vibrato: d > 0.5 ? 6 : 0, vibratoDepth: 14 }); return tt + d; }, t);
  const musicBox = (t0, t1, g = 1) => { const N = [84, 79, 76, 79, 81, 79, 76, 72, 74, 76, 79, 76]; for (let t = t0, i = 0; t < t1 - 0.2; t += b * 0.75, i++) cel(t, N[i % N.length], 0.8 * g, 0.9); };
  const pop = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 500, glideTo: 900, type: "sine", gain: 0.04 * g, release: 0.08 }); };

  // ---------------------------------------------------------------- the laptop: Penalty Shootout's own sounds (K.sfx / K.noise / K.chime in penalty-shootout.js)
  const K = (t, f, d, type, v, slide = 0, g = 1) => tone(ctx, sfx, { t, dur: d, freq: f, glideTo: slide ? Math.max(30, f + slide) : 0, type, gain: v * 0.55 * g, attack: 0.002, release: d * 0.8 });
  const gameSound = (t, e, g = 1) => {
    if (e.kind === "kick") { K(t, 120, 0.12, "square", 0.1, -40, g); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.12 * 0.55 * g, type: "highpass", freq: 400, release: 0.07 }); }
    else if (e.kind === "dive") K(t, 260, 0.08, "triangle", 0.05, -80, g);
    else if (e.kind === "settle") { if (e.kick === "them" ? e.r === "GOAL!" : e.r === "SAVED!") g *= 0.35;   // good for Finn: the film's cheer leads there (below)
      if (e.ours) { K(t, 523, 0.1, "square", 0.07, 0, g); [0, 4, 7, 12].forEach((s, i) => K(t + i * 0.07, 659 * Math.pow(2, s / 12), 0.16, "triangle", 0.1, 0, g)); } else K(t, 140, 0.4, "sawtooth", 0.06, -60, g); }
    else if (e.kind === "woodwork") K(t, 1800, 0.25, "triangle", 0.1, -600, g);
  };
  const M = gameMaps(tl);
  for (const [id, segs] of Object.entries(M)) { const s = S(id); if (!s) continue;
    for (const sg of segs) { if (sg.mute) continue; const R = RUN[sg.run], ka = sg.keys;
      for (const e of R.events) { const lt = keyInv(ka, e.t); if (lt === null || lt < sg.a || lt >= sg.b) continue; if (sg.hold !== undefined && lt >= sg.hold) continue;
        const g = sg.quiet !== undefined && lt < sg.quiet ? 0.5 : 1; gameSound(s.t0 + lt, e, g); } } }

  // the film's cheer for Finn's save and goals (the game buzzes low for Player 2's good news): a bright stab, bells, a run up
  const evT = (id, kind, n) => { for (const sg of M[id] || []) { const e = RUN[sg.run].events.filter((x) => x.kind === kind)[n]; if (!e) continue; const lt = keyInv(sg.keys, e.t); if (lt !== null && lt >= sg.a && lt < sg.b) return S(id).t0 + lt; } return null; };
  const hooray = (t, g = 1) => { if (t === null) return; stab(t, 1.3 * g); jingle(t, 0.9 * g, 0, 4); [72, 76, 79, 84, 88].forEach((m, i) => cel(t + 0.05 + i * 0.06, m, 1.4 * g, 0.5)); hiss(ctx, sfx, { t, dur: 0.9, gain: 0.03 * g, type: "bandpass", freq: 2500, attack: 0.05, release: 0.6 }); };
  hooray(evT("tie", "settle", 0)); hooray(evT("tie", "settle", 1)); hooray(evT("win", "settle", 1), 1.2); hooray(evT("win", "post", 0), 1.2);

  // ===== cold open: tiptoe over the game's blips; THUMP: everything stops, one held high note and a tiny jingle of nerves
  { const s = S("hook"), th = wordT("h2", /^landed/i) - 0.05; tiptoe(s.t0, th); warm(s.t0, th, 0.6); tick(s.t0 + 0.1); for (let t = s.t0 + 0.1; t < th; t += 0.5) tick(t, 0.8, (t - s.t0) % 1 < 0.5);
    thump(th); tone(ctx, music, { t: th + 0.2, dur: s.t1 - th, freq: mtof(83), type: "sine", gain: 0.012, attack: 0.3, release: 0.4, vibrato: 5, vibratoDepth: 4 }); }
  // ===== rewind: the clock spinning back
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); for (let t = s.t0; t < s.t1; t += 0.06) tick(t, 0.5); riser(ctx, music, s.t0, s.dur, 0.04); }
  // ===== eleven o'clock: the cue (through to the nod)
  { const t0 = S("mission").t0, t1 = S("nod").t0; band(t0, t1, 0.9); jingle(t0 + 0.05, 0.6); stab(wordT("s1", /^santa/i), 1); }
  { stab(wordT("s2", /^undefeated/i), 0.8); chime(ctx, sfx, wordT("s2", /^undefeated/i) + 0.1, 0.03); yawn(wordT("s3", /^yawning/i) - 0.15); }
  { const t = wordT("s4", /^two/i) - 0.1; click(ctx, sfx, t, 0.2); }   // the menu: the pointer on 2 PLAYERS
  { pop(wordT("s5", /^arrows/i) + 0.05); pop(wordT("s5", /^hold/i), 1.2); }
  // ===== the sleigh bells (the cat's collar)
  { const sb = wordT("s7", /^sleigh/i); jingle(sb - 0.25, 1.1, 0.4, 4); jingle(sb + 0.35, 0.8, 0.2, 3); jingle(wordT("s7", /^finn/i) + 0.1, 0.6, -0.1, 2); }
  // ===== eleven forty: the music winds down into a music box, a yawn, a snore
  { const s = S("nod"), t1 = S("cat").t0; tapeStop(s.t0, 0.5); musicBox(s.t0 + 0.2, t1 - 0.3, 0.9); warm(s.t0, t1, 0.5); const cl = wordT("s9", /^closing/i); yawn(cl - 0.6); snore(cl + 0.3); }
  // ===== CRASH: the swat, the fall, the smash; Finn jolts awake
  { const s = S("cat"), cr = Math.max(wordT("s10", /^crash/i) + 0.05, s.t0 + 0.45); tone(ctx, sfx, { t: cr - 0.4, dur: 0.4, freq: 1200, glideTo: 500, type: "sine", gain: 0.02, release: 0.1 }); jingle(cr - 0.5, 0.4, -0.5, 1); smash(cr); boing(cr + 0.12); hiss(ctx, sfx, { t: cr + 0.7, dur: 0.3, gain: 0.02, freq: 2500, q: 3 });
    tone(ctx, sfx, { t: wordT("s10", /^tree/i) + 0.2, dur: 0.4, freq: 700, glideTo: 520, type: "triangle", gain: 0.03, vibrato: 7, vibratoDepth: 30, release: 0.2 }); }
  // ===== wide awake: the cue back, bigger, a stab on four-four
  { const s = S("tie"); band(s.t0, s.t1, 1.05); stab(wordT("s11", /^four/i), 1.1); jingle(wordT("s11", /^four/i), 0.5, 0, 2); }
  // ===== eleven fifty-nine: the clock, a tiptoe and a low drone; THUMP: stop, a heartbeat, the clock
  { const s = S("match"), t1 = S("thump").t0; tick(s.t0 + 0.05, 1.2); tick(s.t0 + 0.55, 1.2, false); tiptoe(s.t0 + 0.6, t1, 1); tone(ctx, music, { t: s.t0, dur: t1 - s.t0, freq: mtof(36), type: "triangle", gain: 0.04, attack: 0.3, release: 0.1 }); riser(ctx, music, s.t0 + 1, t1 - s.t0 - 1, 0.035); }
  { const th = wordT("s13", /^thump/i); thump(th, 1.1); for (let t = th + 0.5; t < S("over").t1 - 0.3; t += 0.8) heartbeat(ctx, sfx, t, 0.3); }
  // ===== still holding: a held note climbing with the charge bar; she lets go (the game's kick and its low buzz), a deflating slide
  { const s = S("over"), wy = wordT("s14", /^way/i); riser(ctx, music, s.t0, wy - s.t0, 0.04); tone(ctx, music, { t: s.t0, dur: wy - s.t0, freq: mtof(67), glideTo: mtof(79), type: "triangle", gain: 0.02, attack: 0.2, release: 0.05 });
    tone(ctx, sfx, { t: wordT("s14", /^over/i) + 0.1, dur: 0.6, freq: 700, glideTo: 250, type: "triangle", gain: 0.03, vibrato: 6, vibratoDepth: 20, release: 0.3 }); }
  { const s = S("steal"); for (let t = s.t0 + 0.2; t < s.t1; t += 0.5) tick(t, 0.7, ((t - s.t0) / 0.5 | 0) % 2 === 0); snore(s.t0 + 0.3); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(31), type: "sine", gain: 0.05, attack: 0.3, release: 0.2 }); }
  // ===== the chip: slow and floaty (a soft rising pad, heartbeats); GOAL: the cue comes back triumphant
  { const s = S("win"), go = wordT("s16", /^goal/i); tone(ctx, music, { t: s.t0, dur: go - s.t0, freq: mtof(31), type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.2, release: 0.1 }); heartbeat(ctx, sfx, s.t0 + 0.3, 0.3);
    pad(ctx, music, s.t0, go - s.t0 + 0.1, [60, 67, 72, 79], { gain: 0.015, cutoff: 2400, attack: 0.6, release: 0.1, type: "triangle" }); riser(ctx, music, s.t0, go - s.t0, 0.04);
    stab(go + 0.02, 1.3); band(go + 0.1, S("asleep").t0, 1.1); jingle(go + 0.1, 0.8, 0, 4); }
  { const ja = wordT("s17", /^jaw/i); trombone(ja + 0.15); }
  // ===== midnight: twelve chimes' worth of music box, the far-off sleigh bells crossing the moon
  { const s = S("asleep"); tapeStop(s.t0, 0.4); musicBox(s.t0 + 0.3, s.t1, 1); warm(s.t0, s.t1, 0.7); snore(s.t0 + 0.6); for (let k = 0; k < 6; k++) jingle(s.t0 + s.dur * 0.35 + k * 0.32, 0.35, -0.6 + k * 0.25, 2); }
  // ===== the morning: a warm chord, birds; the note: a sparkle
  { const s = S("morning"); pad(ctx, music, s.t0, S("merry").t0 - s.t0 + 0.2, [48, 55, 60, 64, 67], { gain: 0.022, cutoff: 1800, attack: 0.4, release: 0.5, type: "triangle" }); for (let k = 0; k < 4; k++) bird(ctx, sfx, s.t0 + 0.3 + k * 0.7, 0.02); tune(s.t0 + 0.3, S("merry").t0, 0.7, 15); }
  { const s = S("note"); chime(ctx, sfx, s.t0 + 0.1, 0.035); }
  // ===== merry Christmas, and the end card: the whole cue with the bells
  { const s = S("merry"); stab(s.t0 + 0.05, 1.3); jingle(s.t0, 1, 0, 5); band(s.t0, dur - 0.4, 1.05); }
  { const s = S("cta"); jingle(s.t0, 0.7, 0.3, 3); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
