// LAST DOWN: a stadium rock cue at 140 bpm in D minor (stomping kick and clap, a gated saw bass, a square arp, a brassy
// saw lead), the crowd under it all (the game's crowd is band-passed noise at 900 Hz, its roar a looped band at 650),
// and the game's own sounds where it has them: the whistle (2400 Hz, then 2600), HUT! HUT! (two 140 Hz square pops),
// the thud of a tackle (90 Hz triangle), the plant's warning blip (200 Hz), the juke (700 Hz square swooping down), the
// ankle breaker's ding (1040), the dive (300 Hz rising), the touchdown chime (523 Hz, up 0 4 7 12 16). The cold open
// slams to silence on the freeze; a tape rewind; the slow motion drops to a drone and a heartbeat; the touchdown is the
// big hit; a sad trombone-ish slide for Tank.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 140, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D minor: Dm Bb F C)
  const ROOT = [38, 34, 41, 36], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.16, freq: mtof(m), type: "square", gain: 0.014 * g, attack: 0.002, release: 0.12, cutoff: 3000, cutoffTo: 900 });
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8]; pluck(t, ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ROOT[c] + (i % 4 === 3 ? 12 : 0)), type: "sawtooth", gain: 0.055 * g, cutoff: 700, cutoffTo: 300, attack: 0.004, release: 0.06 }); } };
  const clap = (t, g = 1) => { hiss(ctx, music, { t, dur: 0.12, gain: 0.12 * g, freq: 1400, q: 0.8, release: 0.08 }); hiss(ctx, music, { t: t + 0.012, dur: 0.1, gain: 0.08 * g, freq: 1800, q: 0.9, release: 0.06 }); };
  // the stomp: kick, kick, clap (the stadium rhythm), hats over it
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 2 || (full && k === 5)) kick(ctx, music, t, 0.36 * g); if (k === 4) { clap(t, g); snare(ctx, music, t, 0.1 * g); } if (full && k === 6) snare(ctx, music, t, 0.08 * g); hat(ctx, music, t, (k % 2 ? 0.02 : 0.012) * g); } };
  const LEAD = [[74, 1], [77, 0.5], [81, 1], [79, 0.5], [77, 0.5], [76, 0.5], [74, 1.5], [-1, 0.5], [72, 0.5], [74, 0.5], [77, 1], [76, 1], [72, 0.5], [74, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sawtooth", gain: 0.017 * g, attack: 0.01, release: 0.06, cutoff: 3200, vibrato: 6, vibratoDepth: 6 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "square", gain: 0.008 * g, attack: 0.01, release: 0.06, cutoff: 1800 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [50, 57, 62, 65].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.024 * g, cutoff: 2800, attack: 0.005, release: 0.35 }));
  const brass = (t, g = 1) => [62, 65, 69, 74].forEach((m, i) => tone(ctx, music, { t: t + i * 0.02, dur: 0.9, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 2400, attack: 0.03, release: 0.5, vibrato: 5, vibratoDepth: 5 }));

  // ---------------------------------------------------------------- the stadium and the game's sounds
  const crowd = (t0, d, g = 1) => { if (d <= 0) return; hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04 * g, freq: 650, q: 0.45, attack: 0.3, release: 0.5 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.025 * g, freq: 900, q: 0.6, attack: 0.3, release: 0.5 }); };
  const roar = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.08 * g, freq: 900, q: 0.6, attack: 0.08, release: d * 0.6 }); for (let k = 0; k < 26; k++) { const t = t0 + rnd() * d * 0.7, f = 340 + rnd() * 460;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.4, freq: f, glideTo: f * 1.3, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.25, pan: rnd() * 1.4 - 0.7 }); } };
  const groan = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 500, freqTo: 300, q: 0.6, attack: 0.1, release: d * 0.5 }); for (let k = 0; k < 14; k++) { const t = t0 + rnd() * 0.3, f = 220 + rnd() * 160; tone(ctx, sfx, { t, dur: d * 0.8, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.006 * g, cutoff: 1200, attack: 0.05, release: 0.3 }); } };
  const whistle = (t) => { tone(ctx, sfx, { t, dur: 0.18, freq: 2400, glideTo: 2520, type: "sine", gain: 0.06 }); tone(ctx, sfx, { t: t + 0.2, dur: 0.12, freq: 2600, type: "sine", gain: 0.045 }); hiss(ctx, sfx, { t, dur: 0.3, gain: 0.02, freq: 2500, q: 3 }); };
  const hut = (t) => { for (const d of [0, 0.16]) tone(ctx, sfx, { t: t + d, dur: 0.05, freq: 140, type: "square", gain: 0.06, release: 0.04 }); };
  const thud = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.18, freq: 90, glideTo: 50, type: "triangle", gain: 0.2 * g, release: 0.15 }); tone(ctx, sfx, { t, dur: 0.06, freq: 160, type: "square", gain: 0.05 * g }); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.08 * g, type: "lowpass", freq: 600 }); };
  const blip = (t) => tone(ctx, sfx, { t, dur: 0.07, freq: 200, glideTo: 120, type: "triangle", gain: 0.06 });
  const jukeS = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 700, glideTo: 400, type: "square", gain: 0.05, release: 0.06 }); whoosh(ctx, sfx, t - 0.05, 0.35, 0.16, 0.3); };
  const ding = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 1040, type: "square", gain: 0.05, release: 0.08 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.16, freq: 1040 * 1.5, type: "square", gain: 0.04, release: 0.1 }); };
  const diveS = (t) => { tone(ctx, sfx, { t, dur: 0.3, freq: 300, glideTo: 600, type: "triangle", gain: 0.08, release: 0.15 }); whoosh(ctx, sfx, t - 0.1, 0.5, 0.2); };
  const tdChime = (t) => [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.08, dur: 0.5, freq: mtof(72 + d), type: "square", gain: 0.035, attack: 0.003, release: 0.3 }));
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(62), glideTo: mtof(38), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const steps = (t0, t1, rate = 0.16, g = 1) => { for (let t = t0; t < t1; t += rate) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.05 * g, type: "lowpass", freq: 900 }); };
  const btnClick = (t) => { click(ctx, sfx, t, 0.2); tone(ctx, sfx, { t, dur: 0.06, freq: 600, type: "square", gain: 0.04 }); };
  // the play's time on the film clock: a shot's map from film to play seconds, inverted (for syncing the game's sounds)
  const inv = (s, ks, tp) => { for (let i = 1; i < ks.length; i++) { const [a0, v0] = ks[i - 1], [a1, v1] = ks[i]; if (tp >= Math.min(v0, v1) && tp <= Math.max(v0, v1) && v1 !== v0) return s.t0 + a0 + (tp - v0) / (v1 - v0) * (a1 - a0); } return null; };

  // ===== cold open: the crowd and the band, the snap, feet; the freeze slams everything to a hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.1, ks = [[0, -0.35], [fz - s.t0, 1.7]]; band(s.t0, fz, 1); crowd(s.t0, fz - s.t0 + 0.2, 1.3); riser(ctx, music, s.t0, fz - s.t0, 0.06);
    const sn = inv(s, ks, 0); if (sn) { whistle(sn - 0.25); hut(sn - 0.15); } steps(s.t0 + 0.6, fz, 0.13, 0.8); const pl = inv(s, ks, 1.62); if (pl) blip(pl);
    impact(ctx, big, fz, 0.5); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(38), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [50, 57, 62, 69], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the title: the theme in, a stab on each card
  { const s = S("title"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); crowd(s.t0, s.dur, 0.9); [/^pocket/i, /^ten/i, /^four/i, /^bowl/i].forEach((re, i) => stab(wordT("s1", re), i ? 0.7 : 1)); whoosh(ctx, sfx, s.t0, 1.4, 0.12); }
  { const t0 = S("tank").t0, t1 = S("call").t0; arp(t0, t1, 0.7); bass(t0, t1, 0.6); drums(t0, t1, 0.45, false); crowd(t0, t1 - t0, 0.7); }
  { tone(ctx, music, { t: wordT("s2", /^never/i), dur: 0.8, freq: mtof(38), glideTo: mtof(36), type: "sawtooth", gain: 0.04, cutoff: 600, release: 0.4 }); braam(ctx, big, wordT("s2", /^tank/i), 38, 0.06); }
  { tone(ctx, sfx, { t: wordT("s3", /^one/i), dur: 0.25, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.15 }); chime(ctx, sfx, wordT("s3", /^ten/i), 0.04); }
  // ===== the call: a button click, the snap, the band back
  { const s = S("call"), wr = wordT("s4", /^run/i), sn = wordT("s4", /^follows/i) - 0.05; btnClick(wr); arp(s.t0, s.t1, 0.75); bass(s.t0, s.t1, 0.65); whistle(sn - 0.3); hut(sn); drums(sn, s.t1, 0.6, false); steps(sn + 0.3, s.t1, 0.14); crowd(s.t0, s.dur, 1); }
  // ===== the red alert: everything thins, a warning tone and the blip
  { const s = S("red"), wr = wordT("s5", /^red/i); bass(s.t0, s.t1, 0.5); crowd(s.t0, s.dur, 0.8); blip(wr - 0.1); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: wr + i * 0.28, dur: 0.12, freq: 880, type: "square", gain: 0.02, release: 0.05 }); heartbeat(ctx, sfx, s.t0 + 0.2, 0.25); }
  { const s = S("early"); jukeS(s.t0 + 0.05); tone(ctx, sfx, { t: wordT("s6", /^adjusted/i) - 0.2, dur: 0.3, freq: 300, glideTo: 220, type: "sawtooth", gain: 0.03, cutoff: 1200, release: 0.2 }); bass(s.t0, s.t1, 0.6); crowd(s.t0, s.dur, 1); steps(s.t0, s.t1, 0.13); }
  { const s = S("flat"), hit = s.t0 + 0.33; tapeStop(hit - 0.02, 0.3); thud(hit, 1.4); impact(ctx, big, hit, 0.35); groan(hit + 0.1, 1.4, 1); tone(ctx, sfx, { t: hit + 0.3, dur: 0.6, freq: 700, glideTo: 300, type: "triangle", gain: 0.03, release: 0.3 }); }
  // ===== the lesson: the band rebuilds; the blip, the juke, the ding, the roar
  { const s = S("ankle"), wj = wordT("s8", /^juked/i), wa = wordT("s8", /^ankle/i); band(s.t0, s.t1, 0.85, false); crowd(s.t0, s.dur, 1); steps(s.t0, wj, 0.14); blip(wordT("s8", /^waited/i));
    jukeS(wj); thud(wj + 0.35, 0.7); ding(wa); stab(wa, 1.1); roar(wa - 0.1, s.t1 - wa + 1.2, 1); }
  // ===== the last play: the crowd swells; the buttons; GO FOR IT
  { const s = S("fourth"); crowd(s.t0, s.dur, 1.3); pad(ctx, music, s.t0, s.dur, [50, 57, 62, 65], { gain: 0.02, cutoff: 1200, attack: 0.4, release: 0.3 }); for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.18); tone(ctx, sfx, { t: wordT("s9", /^field/i) + 0.2, dur: 0.3, freq: 180, glideTo: 120, type: "square", gain: 0.04, release: 0.1 }); }
  { const s = S("snap"), cut = wordT("s10", /^ball/i) - 0.45; btnClick(s.t0 + 0.15); stab(s.t0 + 0.2, 1.2); band(s.t0 + 0.2, s.t1, 1.05); crowd(s.t0, s.dur, 1.4); whistle(cut + 0.02); hut(cut + 0.1); steps(cut + 0.4, s.t1, 0.13); }
  { const s = S("zero"), wz = wordT("s11", /^zero/i), wa = wordT("s11", /^alive/i); band(s.t0, wz, 1.1); crowd(s.t0, s.dur, 1.5); steps(s.t0, s.t1, 0.12); riser(ctx, music, s.t0, s.dur, 0.06);
    // the clock running out: a buzzer, the band cuts, then slams back in on "alive"
    tone(ctx, sfx, { t: wz - 0.05, dur: 0.5, freq: 180, type: "sawtooth", gain: 0.045, cutoff: 900, release: 0.1 }); tone(ctx, sfx, { t: wz - 0.05, dur: 0.5, freq: 186, type: "square", gain: 0.025, cutoff: 900, release: 0.1 });
    tone(ctx, music, { t: wz + 0.1, dur: wa - wz, freq: mtof(38), type: "sawtooth", gain: 0.035, cutoff: 500, attack: 0.05, release: 0.1 }); stab(wa, 1.3); band(wa, s.t1, 1.15); }
  // ===== slow motion: the band drops away; a deep drone, a heartbeat, the blip slowed down, the crowd far off
  { const s = S("slowmo"); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(26), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.04, type: "lowpass", freq: 380, attack: 0.3 });
    for (let t = s.t0 + 0.15; t < s.t1 - 0.2; t += 0.62) heartbeat(ctx, sfx, t, 0.38); tone(ctx, sfx, { t: s.t0 + 0.1, dur: 0.5, freq: 100, glideTo: 60, type: "triangle", gain: 0.06, release: 0.3 }); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6, 0.05); }
  // ===== NOW: the juke, the ding, Tank into the turf, the roar
  { const s = S("ankle2"), j = s.t0 + 0.08; jukeS(j); ding(j + 0.12); impact(ctx, big, j, 0.4); stab(j, 1.3); thud(j + 0.75, 1.3); band(j, s.t1, 1.15); roar(j, s.dur + 0.8, 1.2); }
  { const s = S("dive"), wd = wordT("s14", /^dive/i); band(s.t0, s.t1, 1.15); crowd(s.t0, s.dur, 1.5); steps(s.t0, wd, 0.11); riser(ctx, music, s.t0, wd - s.t0, 0.07); diveS(wd); }
  // ===== TOUCHDOWN: the big hit, the chime, the crowd going up, brass
  { const s = S("td"), h = s.t0 + 0.12; impact(ctx, big, h, 0.6); thud(h, 1); whistle(h + 0.35); tdChime(h + 0.1); brass(h, 1.2); roar(h, s.dur + 2.5, 1.6); braam(ctx, big, h, 38, 0.1); band(h, s.t1, 1.2); }
  { const s = S("results"), wc = wordT("s16", /^pocket/i); band(s.t0, s.t1, 1.1); brass(wc, 1); stab(wc, 1.2); roar(s.t0, s.dur + 0.5, 1); for (let i = 0; i < 6; i++) { const t = wc + i * 0.12; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.08, type: "highpass", freq: 2000 }); kick(ctx, sfx, t, 0.05); } }
  // ===== Tank: the band softens; a sad slide down
  { const s = S("fume"), lk = wordT("s17", /^looking/i); arp(s.t0, s.t1, 0.7); bass(s.t0, s.t1, 0.6); crowd(s.t0, s.dur, 1);
    [[62, 61], [61, 60], [60, 57]].forEach(([a, z], i) => tone(ctx, sfx, { t: lk - 0.2 + i * 0.32, dur: i === 2 ? 0.7 : 0.28, freq: mtof(a - 12), glideTo: mtof(z - 12), type: "sawtooth", gain: 0.035, cutoff: 1100, attack: 0.02, release: 0.15, vibrato: i === 2 ? 6 : 0, vibratoDepth: i === 2 ? 14 : 0 })); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
