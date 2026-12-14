// FIRST THING: a bouncy Christmas-morning cue at 132 bpm in D major (sleigh bells, a celesta-ish bell melody, a warm
// bass and a light kit), then the gym: the same tune pumped up with a big kick and claps under the game's own sounds
// (flop-hoops.js: the jump blip 440 / 520 by team, the grab 260 triangle, the throw 330 square, the swish 1200 sine with
// its 523 chime, the READY / GO beeps 880 and 1100, the ball bounce). The cold open stops dead on the freeze; a tape
// rewind; the slow motion drops to a drone and a heartbeat; PLAYER 1 WINS is a big hit and the crowd; the flashback is
// a hush of night bells; Merry Christmas is the whole band with the bells.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 132, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D major: D Bm G A)
  const ROOT = [38, 35, 43, 45], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const bell = (t, m, g = 1, d = 0.5) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "sine", gain: 0.03 * g, attack: 0.002, release: d * 0.9 }); tone(ctx, music, { t, dur: d * 0.6, freq: mtof(m + 24) * 1.002, type: "sine", gain: 0.008 * g, attack: 0.002, release: d * 0.5 }); };
  const sleigh = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.02; t += b / 2, i++) { hiss(ctx, music, { t, dur: 0.12, gain: 0.025 * g * (i % 2 ? 0.6 : 1), type: "highpass", freq: 6500, pan: 0.3 }); for (let k = 0; k < 3; k++) tone(ctx, music, { t: t + k * 0.012, dur: 0.08, freq: 5200 + k * 700 + rnd() * 300, type: "sine", gain: 0.004 * g, release: 0.07, pan: 0.3 }); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = 0; t < t1 - 0.04; t += b, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.7, freq: mtof(ROOT[c] + (i % 2 ? 7 : 0)), type: "triangle", gain: 0.08 * g, attack: 0.005, release: 0.15 }); } };
  const comp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = 0; t < t1 - 0.04; t += b, i++) if (i % 2) { const c = chordAt(t); QUAL[c].forEach((q, j) => tone(ctx, music, { t: t + j * 0.008, dur: b * 0.5, freq: mtof(ROOT[c] + 24 + q), type: "triangle", gain: 0.014 * g, attack: 0.004, release: 0.2 })); } };
  const drums = (t0, t1, g = 1, full = false) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4 || (full && (k === 3 || k === 7))) kick(ctx, music, t, (full ? 0.36 : 0.22) * g); if (k === 2 || k === 6) (full ? clap : snare)(ctx, music, t, (full ? 0.16 : 0.1) * g); hat(ctx, music, t, (k % 2 ? 0.016 : 0.01) * g); } };
  const TUNE = [[74, 1], [76, 0.5], [78, 0.5], [81, 1], [78, 1], [79, 0.5], [78, 0.5], [76, 0.5], [74, 0.5], [76, 2], [71, 1], [74, 0.5], [76, 0.5], [78, 1], [81, 1], [83, 0.5], [81, 0.5], [78, 0.5], [76, 0.5], [74, 2]];
  const tune = (t0, t1, g = 1) => { let t = Math.ceil(t0 / b) * b, i = 0; while (t < t1 - 0.1) { const [m, d] = TUNE[i % TUNE.length]; bell(t, m, g, Math.min(d * b, 0.9)); t += d * b; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { if (t1 <= t0) return; bass(t0, t1, g); comp(t0, t1, g); drums(t0, t1, g, !!o.full); if (o.bells !== false) sleigh(t0, t1, g); if (o.tune !== false) tune(t0, t1, g); };
  const stab = (t, g = 1) => [62, 66, 69, 74].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.6, freq: mtof(m), type: "sawtooth", gain: 0.016 * g, cutoff: 2600, attack: 0.005, release: 0.4 }));

  // ---------------------------------------------------------------- the game's own sounds (flop-hoops.js)
  const jumpB = (t, team = 0) => tone(ctx, sfx, { t, dur: 0.05, freq: team ? 520 : 440, glideTo: (team ? 520 : 440) + 120, type: "square", gain: 0.05, release: 0.04 });
  const grab = (t) => tone(ctx, sfx, { t, dur: 0.06, freq: 260, type: "triangle", gain: 0.1, release: 0.05 });
  const throwS = (t) => tone(ctx, sfx, { t, dur: 0.1, freq: 330, glideTo: 590, type: "square", gain: 0.06, release: 0.08 });
  const swish = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 1200, glideTo: 500, type: "sine", gain: 0.07 * g, release: 0.2 }); [0, 4, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + 0.05 + i * 0.07, dur: 0.4, freq: mtof(72 + d), type: "triangle", gain: 0.05 * g, release: 0.3 })); hiss(ctx, sfx, { t, dur: 0.3, gain: 0.08 * g, freq: 4000, q: 0.8, release: 0.2 }); };
  const bounce = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.07, freq: 170, glideTo: 120, type: "triangle", gain: 0.12 * g, release: 0.06 });
  const beep2 = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 880, type: "square", gain: 0.05, release: 0.05 }); tone(ctx, sfx, { t: t + 0.1, dur: 0.08, freq: 1100, type: "square", gain: 0.05, release: 0.05 }); };
  const knock = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 420, glideTo: 180, type: "square", gain: 0.07, release: 0.1 }); click(ctx, sfx, t, 0.3); whoosh(ctx, sfx, t - 0.2, 0.3, 0.14); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.007 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const key = (t, g = 1) => { click(ctx, sfx, t, 0.18 * g); tone(ctx, sfx, { t, dur: 0.03, freq: 900, type: "square", gain: 0.012 * g, release: 0.02 }); };
  const rip = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.02 + rnd() * 0.03) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.05 * g * (0.5 + rnd()), freq: 2500 + rnd() * 2500, q: 1.5 }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(66), glideTo: mtof(42), type: "sawtooth", gain: 0.035, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.5, freq: 200, glideTo: 520, type: "sine", gain: 0.06, release: 0.3, vibrato: 14, vibratoDepth: 30 });

  // ===== cold open: soft bells, the paper ripping, then the freeze: a hit and a held shimmer
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.12; band(s.t0, fz, 0.7, { full: false }); rip(s.t0 + 0.35, fz - s.t0 - 0.35, 1); riser(ctx, music, s.t0, fz - s.t0, 0.04);
    impact(ctx, big, fz, 0.4); chime(ctx, sfx, fz, 0.06); pad(ctx, music, fz, s.t1 - fz, [62, 69, 74, 78], { gain: 0.018, cutoff: 1800, attack: 0.2, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.08, freq: 5000, freqTo: 1500, q: 0.6 }); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.04); }
  // ===== Christmas morning: the tune comes in with the bells
  { const s = S("tree"); band(s.t0, s.t1, 0.75, { full: false }); chime(ctx, sfx, s.t0 + 0.1, 0.05); whoosh(ctx, sfx, wordT("s1", /^behind/i) - 0.2, 0.5, 0.08); }
  { const s = S("open"), lu = wordT("s2", /^open/i); band(s.t0, s.t1, 0.8); stab(wordT("s2", /^laptop/i), 0.8); tone(ctx, sfx, { t: lu + 0.5, dur: 1.2, freq: mtof(62), type: "sine", gain: 0.05, attack: 0.02, release: 1 }); [0, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: lu + 0.55 + i * 0.12, dur: 0.8, freq: mtof(74 + d), type: "sine", gain: 0.03, release: 0.6 }));
    const bx = wordT("s2", /^box/i) - 0.1; for (let t = bx; t < s.t1 - 0.2; t += 0.07 + rnd() * 0.05) key(t, 0.8); }
  { const s = S("site"); band(s.t0, s.t1, 0.8); chime(ctx, sfx, s.t0 + 0.05, 0.04); }
  { const s = S("shelf"); band(s.t0, s.t1, 0.85); [/^turbo/i, /^tiny/i, /^flop/i].forEach((re, i) => tone(ctx, sfx, { t: wordT("s4", re), dur: 0.12, freq: [660, 780, 990][i], type: "square", gain: 0.03, release: 0.08 })); const ck = wordT("s4", /^flop/i) + 0.35; click(ctx, sfx, ck, 0.3); whoosh(ctx, sfx, ck - 0.2, 0.5, 0.15); }
  // ===== the gym: the band goes big
  { const t0 = S("intro").t0, t1 = S("mom").t0; band(t0, t1, 1.0, { full: true, bells: false }); }
  { const s = S("intro"), fl = wordT("s5", /^floppy/i); impact(ctx, big, s.t0, 0.2); cheer(s.t0, 1.5, 0.7); beep2(fl - 0.05); [0, 0.15, 0.3, 0.45].forEach((d, i) => boing(fl + d)); }
  { const s = S("grab"), pr = wordT("s6", /^press/i), tc = wordT("s6", /^touch/i); jumpB(pr - s.t0 > 0 ? pr + 0.15 : s.t0); jumpB(tc - 0.55); grab(tc + 0.05); bounce(s.t0 + 0.4); }
  { const s = S("shoot"), bk = wordT("s7", /^bucket/i); jumpB(s.t0 + 0.1); throwS(s.t0 + 0.3); swish(bk - 0.05); cheer(bk, 2, 1); stab(bk, 1); }
  // ===== Mom sits down: the band softens back to the bells
  { const s = S("mom"); band(s.t0, s.t1, 0.7, { full: false }); const sd = wordT("s8", /^sat/i); hiss(ctx, sfx, { t: sd + 0.1, dur: 0.3, gain: 0.06, type: "lowpass", freq: 500 }); tone(ctx, sfx, { t: sd + 0.1, dur: 0.15, freq: 90, glideTo: 60, gain: 0.08, release: 0.1 }); }
  { const s = S("keys"), ok = wordT("s9", /^keyboard/i), ea = wordT("s9", /^each/i); band(s.t0, s.t1, 0.8, { full: false }); key(ok - 0.1, 1.5); key(ok + 0.25, 1.5); jumpB(ea - 0.1, 0); jumpB(ea, 1); click(ctx, sfx, ok + 0.4, 0.3); }
  // ===== the rules change: the gym band, a boing per rule
  { const t0 = S("rules").t0, t1 = S("rules").t1; band(t0, t1, 1.0, { full: true, bells: false }); [0.15, wordT("s10", /^beach/i) - t0 - 0.1, wordT("s10", /^ice/i) - t0 - 0.1].forEach((d) => beep2(t0 + d)); const bb = wordT("s10", /^beach/i); bounce(bb + 0.65, 1.3); boing(bb + 0.65); const ic = wordT("s10", /^ice/i); hiss(ctx, sfx, { t: ic, dur: 1.2, gain: 0.05, freq: 5000, q: 2, attack: 0.1, release: 0.5 }); cheer(ic + 0.3, 1.2, 0.6); }
  // ===== suspiciously good: a sly little pizzicato and a record-scratchy sting
  { const s = S("twist"), sg = wordT("s11", /^suspicious/i); [62, 65, 62, 65, 62].forEach((m, i) => tone(ctx, music, { t: s.t0 + i * b / 2, dur: 0.12, freq: mtof(m), type: "triangle", gain: 0.05, release: 0.1 })); bass(s.t0, s.t1, 0.5); swish(s.t0 + 0.05, 0.6);
    tone(ctx, music, { t: sg, dur: 0.6, freq: mtof(70), glideTo: mtof(77), type: "sine", gain: 0.03, release: 0.3, vibrato: 7, vibratoDepth: 12 }); [0, 3, 6].forEach((d, i) => tone(ctx, music, { t: sg + 0.2 + i * 0.12, dur: 0.3, freq: mtof(66 + d), type: "square", gain: 0.015, cutoff: 1500, release: 0.2 })); }
  { const s = S("steal"), kn = wordT("s12", /^knocked/i); band(s.t0, s.t1, 1.0, { full: true, bells: false }); jumpB(kn - 0.55, 0); jumpB(kn - 0.38, 1); knock(kn - 0.04); cheer(kn, 1.5, 0.8); bounce(s.t1 - 0.3); }
  // ===== four all: the band drops to a pulse and a riser; moon gravity = a floaty boing
  { const s = S("last"), mo = wordT("s13", /^moon/i); for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.22); riser(ctx, music, s.t0, s.dur + S("momjump").dur, 0.05); impact(ctx, big, s.t0 + 0.05, 0.2); beep2(mo - 0.1);
    tone(ctx, sfx, { t: mo, dur: 1.6, freq: 300, glideTo: 900, type: "sine", gain: 0.05, attack: 0.05, release: 0.8, vibrato: 4, vibratoDepth: 20 }); pad(ctx, music, mo, s.t1 - mo + S("momjump").dur, [50, 57, 62, 66], { gain: 0.02, cutoff: 1200, attack: 0.3, release: 0.4 }); }
  { const s = S("momjump"); jumpB(s.t0 + 0.05, 1); heartbeat(ctx, sfx, s.t0 + 0.2, 0.3); for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.18); }
  // ===== slow motion: a drone and heartbeats; the steal is a big hit
  { const s = S("slowmo"), st = wordT("s15", /^steals/i) - 0.05; tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(26), type: "sawtooth", gain: 0.045, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.025, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < st - 0.2; t += 0.62) heartbeat(ctx, sfx, t, 0.35); knock(st); impact(ctx, big, st, 0.35); pad(ctx, music, st, s.t1 - st + 0.2, [62, 69, 74, 78, 81], { gain: 0.028, cutoff: 2600, attack: 0.05, release: 0.3 }); }
  // ===== BUCKET: everything back at once, the crowd, PLAYER 1 WINS
  { const s = S("bucket"), sw = s.t0 + 0.42; throwS(s.t0); swish(sw, 1.3); impact(ctx, big, sw, 0.45); stab(sw, 1.4); band(sw, S("rematch").t1, 1.1, { full: true }); cheer(sw, 3.5, 1.4); for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: sw + 0.5 + i * 0.1, dur: 0.3, freq: mtof([74, 78, 81, 86][i]), type: "square", gain: 0.03, release: 0.2 }); }
  { const s = S("rematch"); click(ctx, sfx, wordT("s17", /^rematch/i), 0.25); tone(ctx, sfx, { t: wordT("s17", /^rematch/i), dur: 0.3, freq: 520, glideTo: 780, type: "triangle", gain: 0.04, release: 0.2 }); }
  // ===== the flashback: a hush; night bells and a ticking clock; small game blips under her thumbs
  { const s = S("flash"); tapeStop(s.t0, 0.3); pad(ctx, music, s.t0, s.dur, [50, 57, 62, 69], { gain: 0.025, cutoff: 900, attack: 0.2, release: 0.4, type: "triangle" });
    for (let t = s.t0 + 0.1, i = 0; t < s.t1; t += b, i++) { click(ctx, sfx, t, 0.06); if (i % 2 === 0) bell(t, [74, 78, 81, 78][(i / 2) % 4], 0.6, 0.8); } for (let t = s.t0 + 0.3; t < s.t1 - 0.2; t += 0.3 + rnd() * 0.3) jumpB(t, rnd() > 0.5 ? 1 : 0); }
  // ===== Merry Christmas: the whole band with the bells; the end card keeps it going
  { const s = S("xmas"); chime(ctx, sfx, s.t0 + 0.05, 0.07); stab(s.t0 + 0.05, 1); band(s.t0, dur - 0.4, 0.95); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
