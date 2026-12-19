// FOUR KEYS: a sneaky caper cue at 104 bpm in A minor (a plucked walking bass, finger snaps, a muted vibraphone, a
// tiptoe lead), with Heist Crew's own sounds on top (heist-crew.html fxEv, lines 383-404): the vault-unlock buzz, the
// vault-open and grand-prize chimes, the gadget sounds (the Jammer's rising triangle, the Smoke's hiss, the Noisemaker's
// falling square buzz), the guard's spot blip, the catch, the free, the siren that loops while the alarm is on (line
// 730: a sawtooth between 660 and 880 Hz every half second). After the alarm the band doubles up (128 bpm, driving
// drums); the getaway gets a fanfare; the end card a light reprise.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const b0 = 60 / 104, b1 = 60 / 128;
  // Am  F  Dm  E
  const ROOT = [45, 41, 38, 40], QUAL = [[0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t, bb) => Math.floor(Math.max(0, t) / (bb * 4)) % 4;
  const pluck = (t, m, g = 1, d = 0.18) => tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: 0.11 * g, attack: 0.003, release: 0.12, cutoff: 900 });
  const bass = (t0, t1, g = 1, bb = b0) => { const st = Math.ceil(t0 / bb) * bb; for (let t = st, i = Math.round(st / bb); t < t1 - 0.04; t += bb, i++) { const c = chordAt(t, bb), q = QUAL[c]; pluck(t, ROOT[c] - 12 + [0, q[2], 12, q[1] + 12][i % 4], g); } };
  const snaps = (t0, t1, g = 1, bb = b0) => { const st = Math.ceil(t0 / bb) * bb; for (let t = st, i = Math.round(st / bb); t < t1 - 0.03; t += bb, i++) { if (i % 2) clap(ctx, music, t, 0.07 * g); hat(ctx, music, t + bb / 2, 0.018 * g); } };
  const vibes = (t0, t1, g = 1, bb = b0) => { const st = Math.ceil(t0 / (bb * 2)) * (bb * 2); for (let t = st; t < t1 - 0.1; t += bb * 2) { const c = chordAt(t, bb), q = QUAL[c]; q.forEach((d, j) => tone(ctx, music, { t: t + j * 0.02, dur: 0.6, freq: mtof(ROOT[c] + 24 + d), type: "sine", gain: 0.03 * g, attack: 0.004, release: 0.5 })); } };
  const TIP = [[69, 0.5], [72, 0.5], [76, 0.5], [75, 0.5], [76, 1], [-1, 0.5], [72, 0.5], [74, 0.5], [71, 0.5], [68, 1], [-1, 1]];
  const lead = (t0, t1, g = 1, bb = b0) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = TIP[i % TIP.length], len = Math.min(d * bb, t1 - t); if (m > 0) tone(ctx, music, { t, dur: len * 0.6, freq: mtof(m), type: "square", gain: 0.012 * g, attack: 0.005, release: 0.06, cutoff: 2200 }); t += d * bb; i++; } };
  const sneakBand = (t0, t1, g = 1, tune = true) => { if (t1 <= t0) return; bass(t0, t1, g); snaps(t0, t1, g); vibes(t0, t1, g); if (tune) lead(t0, t1, g); };
  const drums = (t0, t1, g = 1, bb = b1) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.02; t += bb / 2, i++) { const k = i % 8; if (k === 0 || k === 3 || k === 4) kick(ctx, music, t, 0.32 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.13 * g); hat(ctx, music, t, (k % 2 ? 0.02 : 0.03) * g); } };
  const chase = (t0, t1, g = 1) => { if (t1 <= t0) return; bass(t0, t1, g * 1.1, b1 / 2); drums(t0, t1, g); const st = Math.ceil(t0 / (b1 * 2)) * (b1 * 2); for (let t = st; t < t1 - 0.1; t += b1 * 2) { const c = chordAt(t, b1); [0, 7, 12].forEach((d) => tone(ctx, music, { t, dur: b1 * 1.6, freq: mtof(ROOT[c] + 12 + d), type: "sawtooth", gain: 0.012 * g, cutoff: 1800, attack: 0.01, release: 0.2 })); } };
  const stab = (t, g = 1, minor = true) => (minor ? [57, 60, 64, 69] : [57, 61, 64, 69]).forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.45, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2600, attack: 0.005, release: 0.3 }));
  const fanfare = (t) => [[0, 0.15], [4, 0.15], [7, 0.15], [12, 0.6]].forEach(([d, l], i) => { const tt = t + i * 0.13; tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(69 + d), type: "square", gain: 0.03, cutoff: 3000, release: 0.2 }); tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(57 + d), type: "sawtooth", gain: 0.018, cutoff: 2000, release: 0.2 }); });

  // ---- the game's sounds (heist-crew.html fxEv)
  const gchime = (t, base, steps, g = 0.07) => steps.forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.5, freq: base * Math.pow(2, d / 12), type: "triangle", gain: g, release: 0.4 }));
  const unlockS = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 880, type: "square", gain: 0.05 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.1, freq: 1320, type: "square", gain: 0.05 }); };
  const vaultU = (t) => { tone(ctx, sfx, { t, dur: 0.3, freq: 220, glideTo: 420, type: "sawtooth", gain: 0.06, cutoff: 1600 }); unlockS(t + 0.25); };
  const gq = (t, n) => { tone(ctx, sfx, { t, dur: 0.2, freq: n === 2 ? 200 : 700, glideTo: n === 2 ? 100 : 1000, type: n === 2 ? "sawtooth" : "triangle", gain: 0.07 }); if (n === 2) hiss(ctx, sfx, { t, dur: 0.6, gain: 0.1, type: "lowpass", freq: 400 }); };
  const buzzS = (t) => tone(ctx, sfx, { t, dur: 0.25, freq: 1200, glideTo: 800, type: "square", gain: 0.05 });
  const spot = (t) => tone(ctx, sfx, { t, dur: 0.12, freq: 940, glideTo: 1240, type: "square", gain: 0.06 });
  const cuff = (t) => { tone(ctx, sfx, { t, dur: 0.25, freq: 160, glideTo: 100, type: "sawtooth", gain: 0.1, cutoff: 1200 }); hiss(ctx, sfx, { t, dur: 0.15, gain: 0.05, freq: 3000 }); };
  const freeS = (t) => { tone(ctx, sfx, { t, dur: 0.1, freq: 660, type: "triangle", gain: 0.08 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.12, freq: 990, type: "triangle", gain: 0.08 }); };
  const siren = (t0, t1, g = 1) => { for (let t = t0, i = 0; t < t1 - 0.05; t += 0.5, i++) tone(ctx, sfx, { t, dur: 0.45, freq: i % 2 ? 880 : 660, type: "sawtooth", gain: 0.022 * g, cutoff: 3000, release: 0.05 }); };
  const zap = (t) => { tone(ctx, sfx, { t, dur: 0.18, freq: 2400, glideTo: 300, type: "sawtooth", gain: 0.04, cutoff: 4000 }); hiss(ctx, sfx, { t, dur: 0.12, gain: 0.04, freq: 5000 }); };
  const steps = (t0, t1, dt, g = 0.06) => { for (let t = t0; t < t1; t += dt) hiss(ctx, sfx, { t, dur: 0.05, gain: g, type: "lowpass", freq: 700 }); };
  const thud = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 140, glideTo: 60, gain: 0.16 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.1, gain: 0.05 * g, type: "lowpass", freq: 1200 }); };
  const clink = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.15, freq: 1760, type: "triangle", gain: 0.06 * g, release: 0.12 }); tone(ctx, sfx, { t: t + 0.01, dur: 0.2, freq: 2637, type: "sine", gain: 0.03 * g, release: 0.18 }); };
  const blip = (t, f = 880) => { tone(ctx, sfx, { t, dur: 0.08, freq: f, type: "square", gain: 0.025, release: 0.05 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.1, freq: f * 1.5, type: "square", gain: 0.025, release: 0.06 }); };

  const alarmT = S("alarm").t0, vanEnd = S("van").t1;
  // ===== hook: a held tense chord, the sneak bass, a stab on "golden", the rule hits
  { const s = S("hook"), wg = wordT("h1", /^golden/i), wr = wordT("h1", /^rule/i); bass(s.t0, s.t1, 0.8); snaps(s.t0, s.t1, 0.7); pad(ctx, music, s.t0, s.dur, [57, 60, 64], { gain: 0.02, cutoff: 1200, attack: 0.3, release: 0.4 });
    chime(ctx, sfx, wg - 0.15, 0.07); stab(wr - 0.05, 1.1); impact(ctx, big, wr - 0.05, 0.25); blip(s.t1 - 0.7, 990); }
  // ===== intro: the theme in full; the title thump
  { const s = S("intro"); sneakBand(s.t0, s.t1, 1); stab(s.t0 + 0.05, 1.2); impact(ctx, big, s.t0 + 0.05, 0.2); }
  // ===== roles: a pop per role
  { const s = S("roles"); sneakBand(s.t0, s.t1, 0.9); [/^safe/i, /^hacker/i, /^muscle/i, /^ghost/i].forEach((re, i) => { const t = wordT("s2", re); tone(ctx, sfx, { t, dur: 0.25, freq: mtof(72 + [0, 3, 7, 12][i]), type: "triangle", gain: 0.06, release: 0.2 }); whoosh(ctx, sfx, t - 0.15, 0.25, 0.06); }); }
  // ===== museum: thinner; a hit per danger, the laser hum
  { const s = S("museum"); bass(s.t0, s.t1, 0.8); vibes(s.t0, s.t1, 0.8); snaps(s.t0, s.t1, 0.6);
    [/^guards/i, /^cameras/i, /^blinking/i].forEach((re) => { const t = wordT("s3", re); whoosh(ctx, sfx, t - 0.2, 0.25, 0.08); thud(t - 0.05, 0.6); }); const tl2 = wordT("s3", /^blinking/i); for (let t = tl2; t < s.t1; t += 0.35) zap(t); }
  // ===== switch: footsteps, two clicks, the hold, the unlock buzz
  { const s = S("switch"), up = wordT("s5", /^up/i), un = wordT("s5", /^unlocks/i); sneakBand(s.t0, s.t1, 0.85, false); steps(s.t0 + 0.1, up - 0.1, 0.28); click(ctx, sfx, up - 0.05, 0.3); click(ctx, sfx, up, 0.3);
    riser(ctx, music, up, un - up, 0.04); vaultU(un - 0.05); stab(un, 1.1, false); }
  // ===== crack: the wheel ticks, the door groans open, the vault-open and prize chimes
  { const s = S("crack"), wg = wordT("s6", /^golden/i), op = wg - 0.45; bass(s.t0, s.t1, 0.7); for (let t = s.t0 + 0.05; t < op; t += 0.11) tone(ctx, sfx, { t, dur: 0.03, freq: 1800 + rnd() * 400, type: "square", gain: 0.02 });
    tone(ctx, sfx, { t: op, dur: 0.6, freq: 90, glideTo: 60, type: "sawtooth", gain: 0.06, cutoff: 600 }); gchime(op + 0.1, 392, [0, 4, 7, 12, 16]); gchime(wg, 523, [0, 4, 7, 12, 16], 0.06); impact(ctx, big, op + 0.1, 0.3); }
  // ===== lap: the theme gets silly (a skip), then drops into a slow, wobbly held note; the laser blinks on
  { const s = S("lap"); sneakBand(s.t0, s.t0 + s.dur * 0.55, 1); for (let t = s.t0; t < s.t0 + s.dur * 0.55; t += 0.18) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.05, type: "lowpass", freq: 800 });
    tone(ctx, music, { t: s.t0 + s.dur * 0.55, dur: s.dur * 0.45, freq: mtof(64), glideTo: mtof(63), type: "sawtooth", gain: 0.03, cutoff: 900, attack: 0.05, release: 0.1 }); zap(s.t1 - 0.35); }
  // ===== alarm: the flash, the siren from here to the van, the chase band
  { const s = S("alarm"); impact(ctx, big, s.t0, 0.7); stab(s.t0, 1.5); spot(s.t0 + 0.3); siren(s.t0 + 0.05, vanEnd, 1); drums(s.t0 + s.dur * 0.5, s.t1, 0.8); blip(s.t0 + s.dur * 0.7, 660); }
  // ===== the escape: the chase band under every shot to the van
  { const t0 = S("jam").t0, t1 = S("van").t1; chase(t0, t1, 0.9); }
  { const q = wordT("s9", /^jams/i); gq(q, 1); for (let i = 0; i < 6; i++) zap(q + 0.1 + i * 0.07); }
  { const th = wordT("s10", /^throws/i); gq(th + 0.1, 2); whoosh(ctx, sfx, th, 0.4, 0.1); }
  { const wc = wordT("s11", /^catches/i), wf = wordT("s11", /^floor/i), wh = wordT("s11", /^mask/i); spot(S("caught").t0 + 0.15); cuff(wc); clink(wc + 0.35); clink(wh + 0.1, 0.8); clink(wh + 0.3, 0.6); blip(wf, 550); }
  { const s = S("ghost"); steps(s.t0, s.t1, 0.3, 0.02); }
  { const q = wordT("s13", /^noise/i) - 0.15; whoosh(ctx, sfx, q, 0.4, 0.08); gq(q, 3); for (let t = q + 0.55; t < S("buzz").t1; t += 0.32) buzzS(t); }
  { const wf = wordT("s14", /^frees/i); freeS(wf + 0.55); clink(wordT("s14", /^grabs/i)); }
  { const s = S("van"), wg = wordT("s15", /^getaway/i); steps(s.t0, wg - 0.3, 0.12, 0.07); thud(wg - 0.25, 1.2); thud(wg - 0.17, 1); tone(ctx, sfx, { t: wg, dur: 1.2, freq: 70, glideTo: 140, type: "sawtooth", gain: 0.06, cutoff: 500 }); fanfare(wg); impact(ctx, big, wg, 0.3); }
  // ===== result: the game's win chime and the theme in a major key
  { const s = S("result"), ws = wordT("s16", /^stars/i); gchime(s.t0 + 0.05, 523, [0, 4, 7, 12], 0.07); for (let i = 0; i < 2; i++) chime(ctx, sfx, ws - 0.45 + i * 0.18, 0.06); sneakBand(s.t0, s.t1, 0.9, false); }
  // ===== end: light; a typing blip for "easy."
  { const s = S("end"), wt = wordT("s17", /^typed/i); vibes(s.t0, s.t1 + 0.85, 0.8); bass(s.t0, s.t1 + 0.85, 0.7); for (let i = 0; i < 5; i++) click(ctx, sfx, wt - 0.15 + i * 0.06, 0.12); blip(wt + 0.05, 1320); }
  // ===== end card
  { const s = S("cta"); sneakBand(s.t0 + 0.85, dur - 0.4, 0.85); stab(s.t0 + 0.85, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
