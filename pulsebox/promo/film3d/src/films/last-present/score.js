// THE LAST COOKIE: a driving synth cue at 150 bpm in E minor with sleigh bells on top (it is Christmas Eve), cut against a
// warm music-box version of the same chords whenever we are back in the living room. The buggies carry the game's own
// kind of sounds: a sawtooth engine hum, the cell pick-up blips, the hit, the drift crackle and the boost whoosh, the
// rising Overcharge arpeggio (the game plays 440-554-659-880-1108 on saws), the magnet's low swell. The cold open
// slams to a freeze; a tape rewind; slow motion drops everything into a drone and a heartbeat; TIME! is the big hit.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 150, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (E minor: Em C G D)
  const ROOT = [40, 36, 43, 38], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.16, freq: mtof(m), type: "square", gain: 0.016 * g, attack: 0.002, release: 0.12, cutoff: 3200, cutoffTo: 900 });
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8]; pluck(t, ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ROOT[c] + (i % 4 === 3 ? 12 : 0)), type: "sawtooth", gain: 0.055 * g, cutoff: 700, cutoffTo: 300, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || (full && (k === 4 || k === 6))) kick(ctx, music, t, 0.34 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.14 * g); hat(ctx, music, t, (k % 2 ? 0.02 : 0.012) * g); } };
  // sleigh bells: a jingle on every eighth, louder on the off-beats
  const bells = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.02; t += b / 2, i++) { for (let j = 0; j < 3; j++) hiss(ctx, music, { t: t + j * 0.012, dur: 0.07, gain: (i % 2 ? 0.035 : 0.02) * g, type: "highpass", freq: 6500 + j * 900, release: 0.06 });
      tone(ctx, music, { t, dur: 0.08, freq: 3100 + (i % 3) * 230, type: "triangle", gain: 0.006 * g, release: 0.07 }); } };
  const LEAD = [[76, 1], [79, 0.5], [83, 1], [81, 0.5], [79, 0.5], [78, 0.5], [76, 1.5], [-1, 0.5], [74, 0.5], [76, 0.5], [79, 1], [78, 1], [74, 0.5], [76, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.017 * g, attack: 0.01, release: 0.06, cutoff: 3400, vibrato: 6, vibratoDepth: 6 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "square", gain: 0.008 * g, attack: 0.01, release: 0.06, cutoff: 2000 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); bells(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [52, 59, 64, 67].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.024 * g, cutoff: 2800, attack: 0.005, release: 0.35 }));
  // the living room: a music box on the same chords (bell-like sines, an octave up), a soft pad under it
  const musicBox = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c], m = ROOT[c] + 36 + q[[0, 2, 1, 2][i % 4]] + (i % 8 === 7 ? 12 : 0);
      tone(ctx, music, { t, dur: 0.9, freq: mtof(m), type: "sine", gain: 0.03 * g, attack: 0.003, release: 0.8 }); tone(ctx, music, { t, dur: 0.4, freq: mtof(m) * 3, type: "sine", gain: 0.006 * g, attack: 0.003, release: 0.35 }); }
    pad(ctx, music, t0, t1 - t0, [52, 59, 64, 67], { gain: 0.012 * g, cutoff: 1200, attack: 0.3, release: 0.4 }); };

  // ---------------------------------------------------------------- the arena
  const engine = (t0, t1, f0, f1, g = 1, pan = 0) => { for (let t = t0; t < t1 - 0.02; t += 0.12) { const k = (t - t0) / Math.max(0.01, t1 - t0), f = f0 + (f1 - f0) * k;
      tone(ctx, sfx, { t, dur: 0.14, freq: f, type: "sawtooth", gain: 0.016 * g, cutoff: 800 + f * 3, attack: 0.01, release: 0.04, pan }); tone(ctx, sfx, { t, dur: 0.14, freq: f * 1.5, type: "sine", gain: 0.008 * g, attack: 0.01, release: 0.04, pan }); } };
  const cell = (t, gold = false, g = 1) => { const f = gold ? 880 : 1320; tone(ctx, sfx, { t, dur: 0.12, freq: f, glideTo: f * 1.5, type: "square", gain: 0.03 * g, attack: 0.002, release: 0.08 }); tone(ctx, sfx, { t: t + 0.05, dur: 0.15, freq: f * 1.5, type: "sine", gain: 0.03 * g, release: 0.1 });
    if (gold) [0, 4, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + 0.08 + i * 0.06, dur: 0.3, freq: mtof(79 + d), type: "square", gain: 0.025, release: 0.2 })); };
  const hit = (t, g = 1) => { impact(ctx, big, t, 0.25 * g); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.12 * g, type: "lowpass", freq: 1800, freqTo: 300 }); tone(ctx, sfx, { t, dur: 0.2, freq: 180, glideTo: 70, type: "square", gain: 0.06 * g, cutoff: 1200, release: 0.15 }); click(ctx, sfx, t, 0.3); };
  const boost = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.5, freq: 380, glideTo: 760, type: "sawtooth", gain: 0.05 * g, cutoff: 2600, attack: 0.005, release: 0.3 }); whoosh(ctx, sfx, t - 0.05, 0.6, 0.18 * g); hiss(ctx, sfx, { t, dur: 0.6, gain: 0.05 * g, freq: 1500, freqTo: 600, q: 0.8, release: 0.3 }); };
  const crackle = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.035 + rnd() * 0.04) click(ctx, sfx, t, 0.03 * g * (0.5 + rnd())); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.02 * g, freq: 2600, q: 2.5, attack: 0.08, release: 0.1 }); };
  const beep = (t, f = 440, d = 0.15, g = 1) => tone(ctx, sfx, { t, dur: d, freq: f, type: "square", gain: 0.045 * g, attack: 0.002, release: 0.04 });
  const overcharge = (t) => [440, 554, 659, 880, 1108].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.06, dur: 0.16, freq: f, type: "sawtooth", gain: 0.04, cutoff: 3000, release: 0.1 }));
  const magnet = (t, d = 0.7) => tone(ctx, sfx, { t, dur: d, freq: 200, glideTo: 700, type: "sine", gain: 0.07, attack: 0.05, release: 0.3 });
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 16; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.007 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(64), glideTo: mtof(40), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };

  // ===== cold open: the band flat out, engines, the magnet humming; the freeze slams in on "cookie"
  { const s = S("hook"), fz = Math.max(s.t0 + 1.4, wordT("h1", /^cookie/i) - 0.1); band(s.t0, fz, 1.05); engine(s.t0, fz, 150, 190, 1.1, -0.3); engine(s.t0, fz, 140, 175, 0.9, 0.3); magnet(s.t0 + 0.3, fz - s.t0 - 0.3); riser(ctx, music, s.t0, fz - s.t0, 0.06);
    impact(ctx, big, fz, 0.5); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 }); pad(ctx, music, fz, s.t1 - fz, [52, 59, 64, 71], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  { const s = S("hookroom"); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(40), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); pad(ctx, music, s.t0, s.dur, [52, 59, 64, 71], { gain: 0.02, cutoff: 1600, attack: 0.1, release: 0.3 }); click(ctx, sfx, s.t0, 0.3); chime(ctx, sfx, s.t0 + 0.05, 0.04); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the living room: music box and bells, a crackling fire
  { const t0 = S("room").t0, t1 = S("rules").t0; musicBox(t0, t1, 1); bells(t0, t1, 0.4); for (let t = t0; t < t1; t += 0.05 + rnd() * 0.12) click(ctx, sfx, t, 0.012 * (0.5 + rnd())); }
  { const s = S("room"); stab(wordT("s1", /^arena/i), 0.8); chime(ctx, sfx, wordT("s1", /^christmas/i), 0.05); }
  { const s = S("cookie"); chime(ctx, sfx, wordT("s2", /^last/i), 0.06); }
  { const s = S("hank"); [0, 0.12, 0.24].forEach((d) => tone(ctx, sfx, { t: wordT("s3", /^three/i) + d, dur: 0.3, freq: 1046 + d * 800, type: "triangle", gain: 0.035, release: 0.25 })); }
  { const s = S("daisy"); for (let i = 0; i < 4; i++) click(ctx, sfx, s.t0 + 0.2 + i * 0.09, 0.08); tone(ctx, sfx, { t: wordT("s4", /^first/i), dur: 0.3, freq: 660, glideTo: 990, type: "triangle", gain: 0.04, release: 0.2 }); }
  { const s = S("keys"), ok = wordT("s5", /^one/i); for (let i = 0; i < 4; i++) beep(ok + i * 0.07, 880 + i * 110, 0.06, 0.6); for (let t = s.t0 + 0.1; t < s.t1; t += 0.11) click(ctx, sfx, t, 0.04); }
  // ===== the match: the band
  { const t0 = S("rules").t0, t1 = S("drift").t0; stab(t0, 1.1); band(t0, t1, 1); engine(t0, t1, 150, 190, 0.9); }
  { const s = S("rules"); [0, 1, 2, 3].forEach((i) => cell(s.t0 + (60 + i * 60) / 150, false, 0.8)); hit(s.t0 + (wordT("s6", /^hit/i) - s.t0) + 0.05, 0.6); }
  { const s = S("ram"), h = wordT("s8", /^rams/i) + 0.15; boost(h - 0.8, 1); hit(h, 1.2); for (const d of [0.38, 0.82, 1.32]) cell(h + d, false, 1); tone(ctx, sfx, { t: h + 0.1, dur: 0.6, freq: 600, glideTo: 300, type: "triangle", gain: 0.03, release: 0.3 }); }
  // ===== the drift: the band thins to arp and bass; crackle through the drift, the colour beeps, the boost on letting go
  { const s = S("drift"), ho = wordT("s10", /^hold/i), lg = wordT("s10", /^go/i); arp(s.t0, s.t1, 0.9); bass(s.t0, s.t1, 0.8); bells(s.t0, s.t1, 0.6); drums(s.t0, ho, 0.6, false); engine(s.t0, s.t1, 150, 180, 0.9);
    crackle(ho, lg, 1.2); riser(ctx, music, ho, lg - ho, 0.05); beep(ho + (lg - ho) * 0.43, 900, 0.1); beep(ho + (lg - ho) * 0.92, 1200, 0.1); boost(lg, 1.2); stab(lg, 1.1); drums(lg, s.t1, 1); lead(lg, s.t1, 1); }
  // ===== overcharge: the game's rising saw arpeggio; everything up a notch
  { const s = S("overcharge"), oc = wordT("s11", /^overcharge/i); band(s.t0, s.t1, 1.1); overcharge(oc - 0.05); impact(ctx, big, oc, 0.3); engine(s.t0, s.t1, 170, 200, 0.9); }
  { const s = S("gold"), dr = wordT("s12", /^drops/i), gr = wordT("s12", /^grandpa/i); band(s.t0, s.t1, 1.1); tone(ctx, sfx, { t: dr - 0.2, dur: 0.45, freq: 1800, glideTo: 500, type: "sine", gain: 0.04, release: 0.1 }); cell(dr + 0.3, true, 0.6); boost(gr + 0.1, 1); engine(gr, s.t1, 190, 240, 1.1, 0.3); }
  { const s = S("pod"), gp = wordT("s14", /^pod/i), cm = wordT("s14", /^cell/i); band(s.t0, s.t1, 1); click(ctx, sfx, gp, 0.3); for (let t = gp + 0.05; t < cm; t += 0.07) beep(t, 700 + rnd() * 500, 0.04, 0.5); magnet(cm, 0.7); stab(cm, 1); }
  // ===== slow motion: the band drops away; a deep drone, a heartbeat; boost; the magnet; the gold blip and a big chord
  { const s = S("slowmo"), wb = wordT("s15", /^boost/i), wn = wordT("s15", /^nose/i); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(28), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 });
    hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 }); for (let t = s.t0 + 0.2; t < wn; t += 0.62) heartbeat(ctx, sfx, t, 0.35); crackle(s.t0, wb, 0.6);
    boost(wb, 0.8); tone(ctx, sfx, { t: wb + 0.3, dur: wn - wb, freq: 120, glideTo: 380, type: "sine", gain: 0.08, attack: 0.2, release: 0.3 }); cell(wn + 0.25, true, 1.3); braam(ctx, big, wn + 0.25, 40, 0.12);
    pad(ctx, music, wn + 0.25, s.t1 - wn, [52, 59, 64, 71, 76], { gain: 0.035, cutoff: 2600, attack: 0.05, release: 0.3 }); }
  // ===== TIME!: the buzzer and the hit, then the win: the band, the cheer, confetti pops
  { const s = S("time"); beep(s.t0, 220, 0.6, 1.4); beep(s.t0, 330, 0.6, 1); impact(ctx, big, s.t0, 0.5); }
  { const s = S("results"), wi = wordT("s20", /^wins/i); stab(s.t0, 1.2); band(s.t0, s.t1, 1.05); cheer(wi - 0.2, s.t1 - wi + 1.2, 1.2); for (let i = 0; i < 6; i++) { const t = wi + i * 0.12; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.1, type: "highpass", freq: 2000 }); kick(ctx, sfx, t, 0.05); } }
  // ===== the recount: a grumpy trombone slide, the family laughing; then the music box comes back for the cookie
  { const s = S("recount"), rc = wordT("s21", /^recount/i); musicBox(s.t0, s.t1, 0.7); tone(ctx, sfx, { t: rc, dur: 0.9, freq: mtof(50), glideTo: mtof(43), type: "sawtooth", gain: 0.05, cutoff: 900, attack: 0.03, release: 0.3, vibrato: 5, vibratoDepth: 12 }); cheer(s.t0, s.dur, 0.6); }
  { const s = S("share"), mc = wordT("s22", /^merry/i); musicBox(s.t0, s.t1, 1); bells(s.t0, s.t1, 0.8); click(ctx, sfx, wordT("s22", /^shares/i) + 0.1, 0.15); chime(ctx, sfx, mc, 0.08); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
