// LAST PUTT: a bouncy, sunny mini-golf cue at 128 bpm in C major (a marimba-ish pluck arp, a round bass, kick and clap, a
// whistled lead), with the course on top, using the game's own sounds where it has them (tiny-tee.js): the putt is a
// square blip at 260 + power * 300, a wall knock a square at 180+, the cup lip-out a triangle at 900, a bumper a square at
// 620 sliding up, a portal a sine at 300 sliding up, a splash a sine at 200 sliding down with a burst of noise, the sink a
// triangle 330 then 220, and the good-score chime (523 with the big arpeggio for a hole in one, 587 otherwise). The cold
// open slams to a frozen hum; a tape rewind; the climax drops to a deep drone with a heartbeat; BIRDIE is the big hit.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";
import { putt, HOLES } from "./golf.js";

const AT = (hi, x, y, da = 0) => Math.atan2(HOLES[hi].cup[1] - y, HOLES[hi].cup[0] - x) + da;

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && (l.words || []).find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 128, b = 60 / BPM;
  // the same putts the pictures use (for the moments of each hit, lip, bump, splash and sink)
  const PU = { ace: putt(0, 290, 370, 0, 0.76, 0), lip: putt(0, 800, 400, AT(0, 800, 400, 0.06), 1, 0), bump: putt(2, 260, 370, 0, 0.7, 0), portal: putt(9, 250, 370, 0, 0.55, 0),
    rexLip: putt(11, 850, 420, AT(11, 850, 420, -0.06), 1, 0), fin: putt(11, 720, 450, AT(11, 720, 450, 0.06), 0.36, 0.74) };
  const ev = (r, k) => r.ev.find((e) => e.k === k);

  // ---------------------------------------------------------------- the band (C major: C Am F G)
  const ROOT = [36, 33, 29, 31], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const mallet = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "triangle", gain: 0.03 * g, attack: 0.002, release: 0.18 }); tone(ctx, music, { t, dur: 0.08, freq: mtof(m + 24), type: "sine", gain: 0.008 * g, attack: 0.001, release: 0.06 }); };
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; mallet(t, ROOT[c] + 36 + q[pat] + (i % 8 === 7 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.04; t += b, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.7, freq: mtof(ROOT[c] + 12 + (i % 4 === 2 ? 7 : 0)), type: "triangle", gain: 0.08 * g, cutoff: 900, attack: 0.004, release: 0.1 }); } };
  const clap = (t, g = 1) => { for (const d of [0, 0.012, 0.026]) hiss(ctx, music, { t: t + d, dur: 0.05, gain: 0.05 * g, freq: 1400, q: 1.2 }); };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || (full && (k === 3 || k === 4))) kick(ctx, music, t, 0.28 * g); if (k === 2 || k === 6) clap(t, g); if (full && k === 7) snare(ctx, music, t, 0.05 * g); hat(ctx, music, t, (k % 2 ? 0.016 : 0.01) * g); } };
  const LEAD = [[72, 1], [76, 0.5], [79, 1], [77, 0.5], [76, 0.5], [74, 0.5], [72, 1.5], [-1, 0.5], [69, 0.5], [72, 0.5], [77, 1], [76, 1], [74, 0.5], [79, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m + 12), type: "sine", gain: 0.022 * g, attack: 0.02, release: 0.06, vibrato: 5.5, vibratoDepth: 9 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.45, freq: mtof(m), type: "square", gain: 0.016 * g, cutoff: 3000, attack: 0.004, release: 0.3 }));

  // ---------------------------------------------------------------- the course (the game's own sounds)
  const hit = (t, p, g = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: 260 + p * 300, type: "square", gain: 0.09 * g, attack: 0.002, release: 0.05 }); hiss(ctx, sfx, { t, dur: 0.05, gain: 0.1 * g, freq: 1200 }); click(ctx, sfx, t, 0.12 * g); };
  const knock = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.05, freq: 300, type: "square", gain: 0.07 * g, release: 0.04 });
  const lip = (t) => { tone(ctx, sfx, { t, dur: 0.05, freq: 900, type: "triangle", gain: 0.08, release: 0.04 }); tone(ctx, sfx, { t: t + 0.03, dur: 0.12, freq: 1300, glideTo: 700, type: "triangle", gain: 0.04, release: 0.1 }); };
  const bumper = (t) => tone(ctx, sfx, { t, dur: 0.12, freq: 620, glideTo: 920, type: "square", gain: 0.08, attack: 0.002, release: 0.08 });
  const portal = (t) => { tone(ctx, sfx, { t, dur: 0.3, freq: 300, glideTo: 1000, type: "sine", gain: 0.1, release: 0.15 }); whoosh(ctx, sfx, t - 0.1, 0.4, 0.12); };
  const splash = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.35, freq: 200, glideTo: 80, type: "sine", gain: 0.12 * g, release: 0.25 }); hiss(ctx, sfx, { t, dur: 0.35, gain: 0.14 * g, type: "lowpass", freq: 1600, freqTo: 400, release: 0.25 }); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: t + 0.05 + rnd() * 0.3, dur: 0.05, freq: 900 + rnd() * 900, glideTo: 1800 + rnd() * 600, type: "sine", gain: 0.02 * g, release: 0.04 }); };
  const sink = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 330, type: "triangle", gain: 0.1, release: 0.06 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.12, freq: 220, type: "triangle", gain: 0.1, release: 0.1 }); };
  const kchime = (t, base, iv) => iv.forEach((d, i) => tone(ctx, sfx, { t: t + 0.12 + i * 0.07, dur: 0.4, freq: base * Math.pow(2, d / 12), type: "triangle", gain: 0.06, attack: 0.003, release: 0.3 }));
  const roll = (t0, t1, g = 1) => { if (t1 > t0) hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.025 * g, type: "lowpass", freq: 500, attack: 0.05, release: 0.15 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const ooh = (t, d = 1.2, g = 1) => { for (let k = 0; k < 10; k++) { const f = 220 + rnd() * 160; tone(ctx, sfx, { t: t + rnd() * 0.15, dur: d, freq: f, glideTo: f * 0.8, type: "sawtooth", gain: 0.007 * g, cutoff: 1200, attack: 0.1, release: 0.4, pan: rnd() - 0.5 }); } };
  const sadTrom = (t) => [[55, 0.28], [54, 0.28], [53, 0.28], [52, 0.9]].reduce((x, [m, d]) => { tone(ctx, music, { t: x, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.04, cutoff: 1100, attack: 0.02, release: 0.1, vibrato: d > 0.5 ? 6 : 0, vibratoDepth: 12 }); return x + d; }, t);
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(64), glideTo: mtof(40), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  const pull = (t0, t1, f0 = 300, f1 = 700) => { for (let t = t0; t < t1; t += 0.07) { const k = (t - t0) / Math.max(0.01, t1 - t0); tone(ctx, sfx, { t, dur: 0.04, freq: f0 + (f1 - f0) * k, type: "square", gain: 0.018, release: 0.03 }); } };

  // ===== cold open: the band, her putt, the ball rolling at the spinner, then the freeze on a hit and a held hum
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.15, ht = s.t0 + Math.min(1.0, (fz - s.t0) * 0.35); band(s.t0, fz, 1); hit(ht, 0.36); roll(ht, fz, 1.2); riser(ctx, music, s.t0, fz - s.t0, 0.05);
    for (let t = s.t0 + 0.2; t < fz; t += 0.55) whoosh(ctx, sfx, t, 0.3, 0.05, 0.3); impact(ctx, big, fz, 0.45); hiss(ctx, sfx, { t: fz, dur: 0.5, gain: 0.08, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz + 0.1, [48, 55, 60, 67], { gain: 0.02, cutoff: 1500, attack: 0.2, release: 0.3 }); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(36), type: "sawtooth", gain: 0.03, cutoff: 380, attack: 0.05, release: 0.3 }); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the park: the theme in, a stab on each card
  { const s = S("park"); arp(s.t0, s.t1, 0.9); bass(s.t0, s.t1, 0.7); [/^tiny/i, /^twelve/i, /^fewest/i].forEach((re, i) => stab(wordT("s1", re), i ? 0.7 : 1)); whoosh(ctx, sfx, s.t0, 1.2, 0.1); }
  { const t0 = S("rex").t0, t1 = S("lip").t0; band(t0, t1, 0.8, false); }
  { chime(ctx, sfx, wordT("s2", /^gold/i), 0.05); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { tone(ctx, sfx, { t: wordT("s3", /^eight/i), dur: 0.15, freq: 990, type: "triangle", gain: 0.03, release: 0.1 }); tone(ctx, sfx, { t: wordT("s3", /^free/i), dur: 0.25, freq: 520, glideTo: 380, type: "triangle", gain: 0.04, release: 0.15 }); }
  // ===== drag back: the pull ticks up as the power bar grows
  { const s = S("drag"), fu = wordT("s4", /^further/i), hd = wordT("s4", /^hit/i); pull(s.t0 + 0.3, wordT("s4", /^go/i), 300, 420); pull(fu, hd + 0.3, 420, 760); }
  // ===== Rex's hole in one: the putt, the roll, the sink and the game's big chime
  { const s = S("ace"), D = s.dur, r = PU.ace, sk = s.t0 + D * 0.85 * r.t1 / (r.t1 + 0.1); hit(s.t0 + 0.02, r.p); roll(s.t0, sk); sink(sk); kchime(sk, 523, [0, 4, 7, 12, 16]); stab(sk + 0.1, 1); cheer(sk, 1.6, 0.8); }
  // ===== Poppy pulls too hard: full power, then the lip-out and the band stumbles
  { const s = S("lip"), ht = s.t0 + s.dur - 0.25; pull(s.t0 + 0.2, ht - 0.05, 300, 900); hit(ht, 1, 1.1); }
  { const s = S("spit"), r = PU.lip, lp = s.t0 + s.dur * 0.55 * 0.12 / 0.17; roll(s.t0, lp); lip(lp); tapeStop(lp + 0.05, 0.35); knock(lp + 0.4); ooh(lp + 0.1, 1, 0.8); }
  { const t0 = S("bump").t0, t1 = S("board").t0; band(t0, t1, 0.85, false); }
  { const s = S("bump"), bt = s.t0 + s.dur * 0.35; hit(s.t0 + 0.02, 0.7); roll(s.t0, s.t1); bumper(bt); whoosh(ctx, sfx, bt, 0.35, 0.12); }
  // ===== sand (a soft shush as it digs in) and ice (a bright glide)
  { const s = S("sandice"), ic = wordT("s9", /^ice/i) - 0.15; hit(s.t0 + 0.02, 0.6); hiss(ctx, sfx, { t: s.t0 + 0.2, dur: Math.max(0.3, ic - s.t0 - 0.5), gain: 0.05, freq: 900, freqTo: 400, q: 0.7, release: 0.3 });
    hit(ic, 0.25, 0.8); hiss(ctx, sfx, { t: ic + 0.05, dur: s.t1 - ic, gain: 0.03, freq: 4000, q: 1.5, attack: 0.1, release: 0.2 }); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: ic + 0.2 + i * 0.12, dur: 0.12, freq: mtof(84 + [0, 4, 7, 12, 7, 12][i]), type: "sine", gain: 0.02, release: 0.1 }); }
  { const s = S("water"), sp = wordT("s10", /^splash/i); hit(s.t0 + 0.02, 0.4); roll(s.t0, sp); splash(sp); tone(ctx, sfx, { t: wordT("s10", /^plus/i), dur: 0.25, freq: 400, glideTo: 300, type: "square", gain: 0.03, release: 0.15 }); }
  // ===== the leaderboard: the band bigger, a stab on "leads"
  { const s = S("board"); band(s.t0, s.t1, 1); for (let i = 0; i < 6; i++) click(ctx, sfx, s.t0 + 0.1 + i * 0.09, 0.08); stab(wordT("s11", /^leads/i), 1); }
  // ===== Portal Jump: a shimmer; then her putt, through the portal, the sink and the hole-in-one chime
  { const s = S("portal"); band(s.t0, s.t1, 0.9, false); pad(ctx, music, s.t0, s.dur, [72, 76, 79], { gain: 0.012, cutoff: 3000, attack: 0.4, release: 0.4 }); }
  { const s = S("warp"), r = PU.portal, ho = wordT("s13", /^hole/i) - 0.15, pe = s.t0 + ev(r, "portal").t / (r.t1 - 0.02) * (ho - 0.25 - s.t0); band(s.t0, s.t1, 1);
    hit(s.t0 + 0.02, r.p); roll(s.t0, ho); portal(pe); sink(ho); kchime(ho, 523, [0, 4, 7, 12, 16]); stab(ho + 0.1, 1.2); cheer(ho, 2, 1); }
  { const s = S("square"); band(s.t0, s.t1, 1); stab(wordT("s14", /^square/i), 1.2); for (let t = s.t1 - 0.6; t < s.t1; t += 0.06) snare(ctx, music, t, 0.04); }
  // ===== Rex goes full power: the pull winds right up; the putt; the lip-out; a sad trombone
  { const s = S("glory"), fp = wordT("s15", /^full/i); band(s.t0, s.t1, 1); pull(s.t0 + 0.2, fp + 0.3, 300, 900); riser(ctx, music, s.t0, s.dur, 0.05); }
  { const s = S("rexlip"), lp = s.t0 + s.dur * 0.433; hit(s.t0 + 0.02, 1, 1.2); roll(s.t0, lp); lip(lp); knock(s.t0 + s.dur * 0.75, 1.2); ooh(lp + 0.05, 1.4, 1.1); sadTrom(lp + 0.25); }
  // ===== the climax: everything drops to a hum; a heartbeat; she waits; the putt on "now"
  { const s = S("setup"); pad(ctx, music, s.t0, s.dur + 0.2, [48, 55, 60, 64], { gain: 0.02, cutoff: 1200, attack: 0.3, release: 0.3 }); heartbeat(ctx, sfx, s.t0 + 0.3, 0.3); heartbeat(ctx, sfx, s.t0 + 1.1, 0.3); }
  { const s = S("slowmo"), nw = wordT("s18", /^now/i); tone(ctx, music, { t: s.t0, dur: s.dur + 0.1, freq: mtof(24), type: "sawtooth", gain: 0.05, cutoff: 240, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.025, type: "lowpass", freq: 380, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < nw - 0.2; t += 0.66) heartbeat(ctx, sfx, t, 0.35); riser(ctx, music, s.t0, nw - s.t0, 0.05); hit(nw + 0.1, 0.36, 1.2); tone(ctx, sfx, { t: nw + 0.1, dur: 0.6, freq: 130, glideTo: 90, type: "square", gain: 0.03, cutoff: 600, release: 0.4 }); }
  { const s = S("drop"), D = s.dur, bt = s.t0 + D * 0.4, sk = s.t0 + D * (0.85 + 0.15 * 0.05 / 0.3); tone(ctx, music, { t: s.t0, dur: sk - s.t0, freq: mtof(24), type: "sawtooth", gain: 0.05, cutoff: 240, attack: 0.05, release: 0.1 });
    roll(s.t0, sk, 1.4); whoosh(ctx, sfx, bt - 0.35, 0.5, 0.2, 0.4); knock(bt - 0.05, 0.5); for (let t = bt + 0.3; t < sk - 0.2; t += 0.62) heartbeat(ctx, sfx, t, 0.4);
    tone(ctx, sfx, { t: sk - 0.35, dur: 0.3, freq: 900, type: "triangle", gain: 0.025, release: 0.2 }); sink(sk); kchime(sk, 587, [0, 4, 7, 12]); }
  // ===== BIRDIE! everything back at once, the crowd
  { const s = S("birdie"); impact(ctx, big, s.t0, 0.4); braam(ctx, big, s.t0, 36, 0.08); stab(s.t0, 1.4); band(s.t0, s.t1, 1.2); cheer(s.t0, s.dur + 1.5, 1.4); }
  { const s = S("results"), on = wordT("s21", /^one$/i), lo = wordT("s21", /^lipped/i); band(s.t0, s.t1, 1); stab(on, 1.2); for (let i = 0; i < 5; i++) tone(ctx, sfx, { t: lo + i * 0.14, dur: 0.07, freq: 660, type: "square", gain: 0.03, release: 0.05 }); }
  // ===== the gold ball into the pond: a whistle up through the throw, the splash, a kettle for the purple face
  { const s = S("fume"), th = wordT("s22", /^threw/i), sp = wordT("s22", /^splash/i); band(s.t0, s.t1, 0.8, false); tone(ctx, sfx, { t: th, dur: sp - th, freq: 700, glideTo: 1400, type: "sine", gain: 0.03, release: 0.1 });
    splash(sp, 1.3); kettle(sp + 0.2, s.t1 - sp + 0.3); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
