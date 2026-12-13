// LAST HOP: a bright bubblegum-pop cue at 124 bpm in C major (C G Am F: a plucky arp, a bouncing octave bass, claps and a
// bell lead), with the game's own sounds on top, timed from the same runs the pictures show (clock.js): the hop (a sine
// blip that slides up, a little higher for each colour), the orb (a triangle swoop), the star (two triangle pings) and
// the crash (a falling square and a burst of noise), the new-zone chime (C E G C). The cold open freezes to a hum; a tape rewind; the slow motion drops
// to a drone and a heartbeat; star 31 is the big hit; a kettle whistle for Bruno's purple face.
import { mtof, rnd, tone, hiss, pad, kick, clap, hat, impact, whoosh, riser, chime, click, heartbeat } from "../../audio.js";
import { clocks } from "./clock.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = shot, BPM = 124, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (C major: C G Am F)
  const ROOT = [48, 43, 45, 41], QUAL = [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 0, 2, 1][i % 8];
      tone(ctx, music, { t, dur: 0.12, freq: mtof(ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0)), type: "triangle", gain: 0.03 * g, attack: 0.002, release: 0.1 });
      tone(ctx, music, { t, dur: 0.08, freq: mtof(ROOT[c] + 36 + q[pat]), type: "square", gain: 0.006 * g, attack: 0.002, release: 0.06, cutoff: 3000 }); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t);
      tone(ctx, music, { t, dur: b * 0.38, freq: mtof(ROOT[c] - 12 + (i % 2 ? 12 : 0)), type: "sawtooth", gain: 0.045 * g, cutoff: 900, cutoffTo: 300, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1, busy = false) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 4;
      if (k % 2 === 0) kick(ctx, music, t, 0.3 * g); if (k === 2) clap(ctx, music, t, 0.1 * g); hat(ctx, music, t + b / 4, 0.016 * g, i % 4 === 3); if (busy) hat(ctx, music, t, 0.01 * g); } };
  const LEAD = [[76, 1], [79, 0.5], [76, 0.5], [74, 1], [72, 1], [74, 0.5], [76, 0.5], [79, 1], [81, 1.5], [79, 0.5], [76, 1], [74, 1], [72, 2]];
  const lead = (t0, t1, g = 1) => { let t = Math.ceil(t0 / b) * b, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t);
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "sine", gain: 0.03 * g, attack: 0.004, release: 0.25 }); tone(ctx, music, { t, dur: len * 0.5, freq: mtof(m + 12), type: "triangle", gain: 0.008 * g, attack: 0.002, release: 0.2 }); t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { if (t1 <= t0) return; arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.008, dur: 0.45, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 3200, attack: 0.004, release: 0.3 }));

  // ---------------------------------------------------------------- the game's sounds (hue-hop.js: K.sfx(freq, dur, type, vol, slide))
  const hopS = (t, c = 0, slow = 1) => tone(ctx, sfx, { t, dur: 0.07 * slow, freq: (560 + c * 60) / slow, glideTo: (780 + c * 60) / slow, type: "sine", gain: 0.09, attack: 0.003, release: 0.06 * slow });
  const orbS = (t) => tone(ctx, sfx, { t, dur: 0.1, freq: 520, glideTo: 1020, type: "triangle", gain: 0.09, attack: 0.003, release: 0.08 });
  const starS = (t) => { tone(ctx, sfx, { t, dur: 0.08, freq: 880, type: "triangle", gain: 0.09, attack: 0.002, release: 0.07 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.1, freq: 1320, type: "triangle", gain: 0.07, attack: 0.002, release: 0.09 }); };
  const dieS = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: 260, glideTo: 60, type: "square", gain: 0.06, cutoff: 2400, release: 0.3 }); hiss(ctx, sfx, { t, dur: 0.35, gain: 0.14, type: "lowpass", freq: 1400, freqTo: 400, release: 0.2 }); };
  // the film's extras
  const zoneS = (t) => { [0, 4, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.35, freq: 523 * Math.pow(2, d / 12), type: "sine", gain: 0.06, attack: 0.003, release: 0.3 })); whoosh(ctx, sfx, t - 0.2, 0.7, 0.1); };   // K.chime(523, [0, 4, 7, 12])
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const coins = (t, n = 5) => { for (let i = 0; i < n; i++) { tone(ctx, sfx, { t: t + i * 0.07, dur: 0.12, freq: 1976, type: "square", gain: 0.018, cutoff: 5000, release: 0.1 }); tone(ctx, sfx, { t: t + i * 0.07 + 0.04, dur: 0.18, freq: 2637, type: "square", gain: 0.014, cutoff: 5000, release: 0.15 }); } };
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(72), glideTo: mtof(48), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const warn = (t, n = 3) => { for (let i = 0; i < n; i++) tone(ctx, sfx, { t: t + i * 0.3, dur: 0.22, freq: 880, glideTo: 660, type: "square", gain: 0.03, cutoff: 2400, release: 0.08 }); };
  const clearArp = (t) => [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.08, dur: 0.3, freq: 523 * Math.pow(2, d / 12), type: "square", gain: 0.03, attack: 0.003, release: 0.25, cutoff: 4000 }));

  // ---------------------------------------------------------------- every game event the pictures show, at the moment it's seen
  const CK = clocks(tl);
  const events = (id, { slow = 1, skip = [] } = {}) => { const s = S(id); if (!s || !CK[id]) return; const dt = 1 / 240; let prev = CK[id](0);
    for (let lt = dt; lt <= s.dur + 1e-6; lt += dt) { const cur = CK[id](lt);
      if (cur.R === prev.R && cur.g > prev.g) for (const e of cur.R.ev) if (e.t > prev.g && e.t <= cur.g && !skip.includes(e.k)) { const t = s.t0 + lt;
        if (e.k === "hop") hopS(t, e.c, slow); else if (e.k === "orb") orbS(t); else if (e.k === "star") starS(t); else if (e.k === "die" || e.k === "fall") dieS(t); else if (e.k === "zone") zoneS(t); }
      prev = cur; } };
  ["intro", "bruno", "spin", "orb", "zone", "brun", "mrun", "fast", "slip", "tied", "clever", "star", "crash"].forEach((id) => events(id));
  events("hook", { slow: 1.6 }); events("slowmo", { slow: 1.8 });

  // ===== cold open: the band and a heartbeat; the freeze: a hit and a hum
  { const s = S("hook"), fz = s.t0 + CK.hook.fz; band(s.t0, fz, 0.8, false); heartbeat(ctx, sfx, s.t0 + 0.3, 0.25); heartbeat(ctx, sfx, s.t0 + 1.0, 0.25); riser(ctx, music, s.t0, fz - s.t0, 0.06);
    impact(ctx, big, fz, 0.4); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 }); pad(ctx, music, fz, s.t1 - fz, [48, 55, 60, 64], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); }
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); }
  // ===== the title; Bruno; Mila
  { const s = S("intro"); band(s.t0, s.t1, 0.9, false); stab(wordT("s1", /^hue/i), 1.1); whoosh(ctx, sfx, s.t0, 1.0, 0.12); stab(wordT("s1", /^own/i), 0.8); }
  { const s = S("bruno"); band(s.t0, s.t1, 0.9); coins(wordT("s2", /^seven/i)); }
  { const s = S("mila"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.6); tone(ctx, sfx, { t: wordT("s3", /^free/i), dur: 0.25, freq: 660, glideTo: 990, type: "triangle", gain: 0.04, release: 0.15 }); }
  // ===== how to play
  { const s = S("spin"), ww = wordT("s4", /^wait/i); band(s.t0, s.t1, 0.8, false); for (let t = ww; t < wordT("s4", /^hop/i) - 0.1; t += b / 2) click(ctx, sfx, t, 0.05); }
  { const s = S("orb"); band(s.t0, s.t1, 0.85, false); }
  { const s = S("zone"); band(s.t0, s.t1, 0.9); stab(wordT("s6", /^zone/i), 1); }
  // ===== Bruno's thirty, then red: the band chokes
  { const s = S("brun"), d = s.t0 + (CK.brun ? (() => { for (let lt = 0; lt < s.dur; lt += 1 / 120) if (CK.brun(lt).g >= CK.brun(lt).R.dead.t) return lt; return s.dur; })() : 0); band(s.t0, d, 1); stab(wordT("s7", /^thirty/i), 0.9); tapeStop(d, 0.35); impact(ctx, big, d, 0.2);
    pad(ctx, music, d + 0.2, s.t1 - d, [45, 52, 57, 60], { gain: 0.02, cutoff: 900, attack: 0.1, release: 0.3 }); }
  // ===== Mila's climb: the full band; up here, faster
  { const s = S("mrun"); band(s.t0, s.t1, 1.05); }
  { const s = S("fast"); arp(s.t0, s.t1, 0.9); bass(s.t0, s.t1, 0.8); drums(s.t0, s.t1, 0.9, true); riser(ctx, music, s.t0, s.dur, 0.05); }
  { const s = S("slip"); bass(s.t0, s.t1, 0.6); drums(s.t0, s.t1, 0.5); warn(wordT("s10", /^nearly/i) - 0.1, 3); for (let t = s.t0 + 0.2; t < s.t1; t += 0.55) heartbeat(ctx, sfx, t, 0.22); }
  // ===== tied; the plan; slow motion
  { const s = S("tied"); pad(ctx, music, s.t0, s.dur + 0.2, [45, 52, 57, 64], { gain: 0.028, cutoff: 1200, attack: 0.2, release: 0.3 }); bass(s.t0, s.t1, 0.5); for (let t = s.t0 + 0.2; t < s.t1; t += 0.6) heartbeat(ctx, sfx, t, 0.3); stab(wordT("s11", /^tied/i), 0.8); }
  { const s = S("clever"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); pad(ctx, music, s.t0, s.dur, [41, 48, 53, 57], { gain: 0.02, cutoff: 1400, attack: 0.3, release: 0.3 }); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6 + 0.2, 0.06); chime(ctx, sfx, wordT("s12", /^middle/i), 0.04); }
  { const s = S("slowmo"), wh = wordT("s13", /^hop/i, 0.85); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur + 0.3, freq: mtof(36), type: "sawtooth", gain: 0.045, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < wh - 0.1; t += 0.62) heartbeat(ctx, sfx, t, 0.35); whoosh(ctx, sfx, wh - 0.1, 0.9, 0.2); }
  // ===== thirty-one: the big hit
  { const s = S("star"), es = (() => { for (let lt = 0; lt < s.dur; lt += 1 / 240) if (CK.star(lt).g >= CK.star(lt).R.evAt("star", 1).t) return s.t0 + lt; return s.t0; })();
    impact(ctx, big, es, 0.4); stab(es, 1.4); band(es, s.t1, 1.1); chime(ctx, sfx, es + 0.05, 0.06); cheer(es, s.t1 - es + 1.2, 1.2); }
  // ===== then wrong colour: game over
  { const s = S("crash"), d = (() => { for (let lt = 0; lt < s.dur; lt += 1 / 240) if (CK.crash(lt).g >= CK.crash(lt).R.dead.t) return s.t0 + lt; return s.t1; })(); band(s.t0, d, 0.9, false); tapeStop(d, 0.4);
    tone(ctx, music, { t: wordT("s15", /^game/i), dur: 0.9, freq: mtof(52), glideTo: mtof(40), type: "square", gain: 0.025, cutoff: 1200, release: 0.4 }); }
  // ===== the board; purple
  { const s = S("results"); band(s.t0, s.t1, 1.05); clearArp(wordT("s16", /^mila/i)); stab(wordT("s16", /^thirty/i), 1.1); cheer(s.t0, s.dur + 0.5, 1.2); }
  { const s = S("fume"), wp = wordT("s17", /^purple/i, 0.45); band(s.t0, s.t1, 0.8, false); kettle(wp - 0.2, s.t1 - wp + 0.4); tone(ctx, music, { t: wp - 0.3, dur: 1.2, freq: mtof(45), glideTo: mtof(57), type: "sawtooth", gain: 0.03, cutoff: 900, attack: 0.1, release: 0.1 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); hopS(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
