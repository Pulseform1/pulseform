// MATCH POINT: a bouncy funk-pop cue at 128 bpm in G major (four-on-the-floor kick, clap backbeat, a slap bass, a
// plucked square arp and a bright whistle-ish lead), with the table tennis on top, using the game's own sounds: a hit is
// a short square blip (760 + a little random, 520 for a smash), a bounce a higher square tick (1100), the net a low
// triangle thud (160), a point won a two-note triangle (660 then 990), a point lost a falling 220. The cold open slams to
// silence on the freeze; a tape rewind; the slow motion drops into a deep drone with a heartbeat and bounces an octave
// down; "Nope" is a record scratch; the dropped paddle clatters twice.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

// ball events per shot (shot-local seconds): measured from the film's own rallies, so the sounds land on the picture.
// "R:kind" / "K:kind" = a hit (smash = the smash sound), "b" = a bounce on the table, "net" = into the net.
const EV = {"hook":[[0.117,"b"],[1.312,"R:back"]],"rewind":[[0.238,"b"],[0.675,"K:drive"]],"mouse":[[1.229,"K:block"],[1.679,"b"],[2.429,"R:drive"],[2.908,"b"]],"bracket":[[0.25,"R:drive"],[1.1,"R:top"],[1.658,"b"],[2.1,"R:back"],[2.729,"R:smash"],[3.092,"b"]],"smash":[[0.054,"R:top"],[0.921,"b"],[1.854,"K:smash"],[2.317,"b"]],"topspin":[[0.729,"R:top"],[1.958,"b"]],"backspin":[[0.804,"R:back"],[2.258,"b"],[3.463,"b"]],"net":[[0.167,"R:top"],[0.833,"b"],[1.242,"K:drive"],[1.662,"net"],[1.854,"b"],[2.087,"b"]],"waiting":[[0.3,"R:block"],[0.817,"b"],[1.242,"K:block"],[1.654,"b"],[2.112,"R:block"],[2.625,"b"],[3.05,"K:block"],[3.467,"b"]],"chop":[[0.075,"b"],[0.45,"R:back"],[1.775,"b"]],"slowmo":[[1.125,"b"],[2.004,"b"],[2.4,"b"]],"double":[[0.133,"b"]]};

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 128, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (G major: G D Em C)
  const ROOT = [43, 38, 40, 36], QUAL = [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.14, freq: mtof(m), type: "square", gain: 0.015 * g, attack: 0.002, release: 0.1, cutoff: 3600, cutoffTo: 1000 });
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = Math.round(st / (b / 4)); t < t1 - 0.04; t += b / 4, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 2, 1, 2, 0, 2, 1, 2][i % 8]; if (i % 8 !== 3) pluck(t, ROOT[c] + 24 + q[pat] + (i % 16 >= 12 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t), k = i % 8, oct = k === 3 || k === 7 ? 12 : 0; if (k === 5) continue;
      tone(ctx, music, { t, dur: b * 0.38, freq: mtof(ROOT[c] + oct), type: "sawtooth", gain: 0.05 * g, cutoff: 900, cutoffTo: 260, attack: 0.003, release: 0.05 }); } };
  const clap = (t, g = 1) => { for (const d of [0, 0.012, 0.024]) hiss(ctx, music, { t: t + d, dur: 0.05, gain: 0.07 * g, freq: 1400, q: 0.9 }); };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k % 2 === 0 && (full || k === 0 || k === 4)) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) { snare(ctx, music, t, 0.08 * g); clap(t, g); } hat(ctx, music, t + b / 4, 0.016 * g); if (k % 2) hat(ctx, music, t, 0.008 * g); } };
  const LEAD = [[79, 0.5], [83, 0.5], [86, 1], [83, 0.5], [81, 0.5], [79, 1], [-1, 0.5], [78, 0.5], [79, 0.5], [81, 0.5], [83, 1.5], [-1, 0.5], [76, 0.5], [79, 0.5], [81, 1], [79, 1.5], [-1, 0.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "triangle", gain: 0.03 * g, attack: 0.01, release: 0.06, vibrato: 5.5, vibratoDepth: 8 });
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "square", gain: 0.006 * g, attack: 0.01, release: 0.06, cutoff: 2600 }); } t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = true) => { if (t1 <= t0) return; arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [55, 59, 62, 67].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.45, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 3000, attack: 0.005, release: 0.3 }));

  // ---------------------------------------------------------------- the table (the game's own sounds)
  const hit = (t, g = 1, smash = false) => { tone(ctx, sfx, { t, dur: 0.05, freq: smash ? 520 : 760 + rnd() * 80, type: "square", gain: (smash ? 0.12 : 0.09) * g, attack: 0.001, release: 0.04 }); hiss(ctx, sfx, { t, dur: 0.03, gain: 0.08 * g, freq: 2500, q: 1 }); };
  const bounce = (t, g = 1, low = false) => tone(ctx, sfx, { t, dur: low ? 0.12 : 0.03, freq: (1100 + rnd() * 100) / (low ? 2 : 1), type: "square", gain: 0.06 * g, attack: 0.001, release: low ? 0.25 : 0.03 });
  const netThud = (t) => tone(ctx, sfx, { t, dur: 0.08, freq: 160, type: "triangle", gain: 0.12, attack: 0.002, release: 0.08 });
  const won = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.1, freq: 660, type: "triangle", gain: 0.08 * g, release: 0.08 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.12, freq: 990, type: "triangle", gain: 0.08 * g, release: 0.1 }); };
  const lost = (t) => tone(ctx, sfx, { t, dur: 0.2, freq: 220, glideTo: 160, type: "triangle", gain: 0.08, release: 0.15 });
  const play = (id, o = {}) => { const s = S(id); if (!s || !EV[id]) return; for (const [lt, k] of EV[id]) { const t = s.t0 + lt; if (t >= s.t1 || (o.until && t > o.until)) continue;
      if (k === "b") bounce(t, o.g || 1, o.low); else if (k === "net") netThud(t); else hit(t, o.g || 1, /smash/.test(k)); } };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const clapping = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.04 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03 * g * (0.5 + rnd()), freq: 1600 + rnd() * 800, q: 1.2, pan: rnd() * 1.6 - 0.8 }); };
  const winChime = (t) => [0, 4, 7, 12, 16].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.5, freq: mtof(72 + d), type: "triangle", gain: 0.05, attack: 0.003, release: 0.3 }));
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(67), glideTo: mtof(43), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.07) tone(ctx, sfx, { t: x, dur: 0.07, freq: 1500 - (x - t0) / d * 900, glideTo: 1900 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const scratch = (t) => { for (const [d, f0, f1] of [[0, 900, 300], [0.12, 300, 1100]]) { tone(ctx, sfx, { t: t + d, dur: 0.12, freq: f0, glideTo: f1, type: "sawtooth", gain: 0.05, cutoff: 2500, q: 3, release: 0.04 }); hiss(ctx, sfx, { t: t + d, dur: 0.12, gain: 0.08, freq: f0 * 2, freqTo: f1 * 2, q: 2 }); } };
  const clack = (t, g = 1) => { click(ctx, sfx, t, 0.3 * g); tone(ctx, sfx, { t, dur: 0.08, freq: 340 + rnd() * 40, type: "triangle", gain: 0.08 * g, release: 0.07 }); tone(ctx, sfx, { t: t + 0.01, dur: 0.05, freq: 900, type: "square", gain: 0.02 * g, release: 0.04 }); };

  // ===== cold open: a hot rally into match point, then the freeze: everything stops on a hit, a low hum under it
  { const s = S("hook"), fz = s.t0 + s.L("h2") - 0.1; band(s.t0, fz, 1.05); play("hook", { until: fz }); cheer(s.t0, fz - s.t0, 0.6); riser(ctx, music, s.t0, fz - s.t0, 0.06);
    impact(ctx, big, fz, 0.5); tone(ctx, music, { t: fz, dur: s.t1 - fz, freq: mtof(43), type: "sawtooth", gain: 0.03, cutoff: 400, attack: 0.05, release: 0.4 }); hiss(ctx, sfx, { t: fz, dur: 0.6, gain: 0.1, freq: 5000, freqTo: 1500, q: 0.6 });
    pad(ctx, music, fz, s.t1 - fz, [55, 62, 67, 74], { gain: 0.02, cutoff: 1600, attack: 0.3, release: 0.4 }); heartbeat(ctx, sfx, fz + 0.5, 0.3); }
  // ===== rewind
  { const s = S("rewind"); tapeStop(s.t0, 0.3); warble(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.05); play("rewind", { g: 0.6 }); }
  // ===== the hall: the theme kicks in under the aerial
  { const s = S("arena"); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); drums(s.t0, s.t1, 0.5, false); [/^spin/i, /^five/i, /^cup/i].forEach((re, i) => stab(wordT("s1", re), i === 2 ? 1.1 : 0.8)); chime(ctx, sfx, wordT("s1", /^cup/i), 0.05); whoosh(ctx, sfx, s.t0, 1.4, 0.12); cheer(s.t0 + 0.5, s.dur, 0.5); }
  // ===== Kenji (a ball tock-tocking on his paddle, a chime on "Legend") and Ruby
  { const s = S("kenji"); band(s.t0, s.t1, 0.7, false); for (let k = 1; k * Math.PI / 5.2 < s.dur; k++) hit(s.t0 + k * Math.PI / 5.2, 0.45); chime(ctx, sfx, wordT("s2", /^legend/i), 0.06); tone(ctx, sfx, { t: wordT("s2", /^never/i), dur: 0.3, freq: 880, glideTo: 1320, type: "triangle", gain: 0.03, release: 0.2 }); }
  { const s = S("ruby"); band(s.t0, s.t1, 0.7, false); tone(ctx, sfx, { t: wordT("s3", /^eight/i), dur: 0.2, freq: 1320, type: "triangle", gain: 0.03, release: 0.15 }); tone(ctx, sfx, { t: wordT("s3", /^free/i), dur: 0.25, freq: 520, glideTo: 780, type: "triangle", gain: 0.04, release: 0.15 }); }
  // ===== the mouse: the first match; the forward swing is a whoosh and a stab, the point is hers
  { const s = S("mouse"), hd = wordT("s4", /^harder/i); band(s.t0, s.t1, 0.9); play("mouse"); const sw = EV.mouse[2][0] + s.t0; whoosh(ctx, sfx, sw - 0.2, 0.4, 0.18); stab(sw, 0.9); won(Math.min(s.t1 - 0.2, sw + 0.8)); tone(ctx, sfx, { t: hd, dur: 0.3, freq: 600, glideTo: 1200, type: "sawtooth", gain: 0.03, cutoff: 2400, release: 0.15 }); }
  // ===== the ladder: a whip and a tick on each rival, the point sound, BEATEN! is a stab and the crowd
  { const s = S("bracket"), wb = wordT("s5", /^beaten/i); band(s.t0, s.t1, 1); play("bracket"); [/^rookie/i, /^club/i, /^wall/i, /^spin/i].forEach((re, i) => { const t = wordT("s5", re) - 0.25; if (i) whoosh(ctx, sfx, t - 0.15, 0.3, 0.2, i % 2 ? 0.5 : -0.5); won(t + 0.5, 0.8); }); stab(wb, 1.2); cheer(wb - 0.1, s.t1 - wb + 1, 0.9); }
  // ===== the final: the crowd up, stabs on the rule
  { const s = S("final"); band(s.t0, s.t1, 1); cheer(s.t0, s.dur, 0.8); clapping(s.t0, s.dur * 0.7, 0.8); stab(wordT("s6", /^seven/i), 1); stab(wordT("s6", /^two/i), 1.1); }
  // ===== the smash: Ruby's high ball, Kenji's smash (the game's 520), a hit and a whoosh past her, the point lost
  { const s = S("smash"), sm = s.t0 + EV.smash[2][0]; band(s.t0, sm - 0.05, 1); play("smash"); impact(ctx, big, sm, 0.3); whoosh(ctx, sfx, sm - 0.05, 0.5, 0.25, -0.4); stab(sm, 1.2); lost(sm + 0.6); band(sm + 0.3, s.t1, 0.8, false);
    tone(ctx, music, { t: wordT("s7", /^five/i), dur: 0.8, freq: mtof(43), glideTo: mtof(31), type: "sawtooth", gain: 0.035, cutoff: 800, release: 0.3 }); }
  // ===== the idea: the band drops to a pad, a bulb ping
  { const s = S("think"), sp = wordT("s8", /^spin/i); pad(ctx, music, s.t0, s.dur, [55, 59, 62, 66], { gain: 0.025, cutoff: 1400, attack: 0.2, release: 0.3 }); bass(s.t0, s.t1, 0.5); tone(ctx, sfx, { t: sp - 0.25, dur: 0.6, freq: 1568, type: "sine", gain: 0.05, release: 0.5 }); tone(ctx, sfx, { t: sp - 0.18, dur: 0.6, freq: 2093, type: "sine", gain: 0.035, release: 0.5 }); riser(ctx, music, s.t0 + 0.2, s.dur - 0.2, 0.04); }
  // ===== the spins: topspin (a falling swoop into the dip), backspin (a floating wobble, a slow-down on the bounce)
  { const s = S("topspin"), wd = wordT("s9", /^dips/i); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.8); drums(s.t0, s.t1, 0.6, false); play("topspin"); whoosh(ctx, sfx, s.t0 + EV.topspin[0][0] - 0.1, 0.4, 0.16);
    tone(ctx, sfx, { t: wd - 0.4, dur: 0.45, freq: 1400, glideTo: 500, type: "sine", gain: 0.035, release: 0.1 }); }
  { const s = S("backspin"), wf = wordT("s10", /^floats/i), wsl = wordT("s10", /^slows/i); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.8); drums(s.t0, s.t1, 0.6, false); play("backspin"); whoosh(ctx, sfx, s.t0 + EV.backspin[0][0] - 0.1, 0.4, 0.16);
    tone(ctx, sfx, { t: wf - 0.1, dur: 0.9, freq: 700, glideTo: 820, type: "sine", gain: 0.03, attack: 0.1, release: 0.3, vibrato: 4, vibratoDepth: 30 }); tone(ctx, sfx, { t: wsl, dur: 0.5, freq: 600, glideTo: 300, type: "triangle", gain: 0.03, release: 0.2 }); }
  // ===== into the net: the game's thud, Ruby's point
  { const s = S("net"); band(s.t0, s.t1, 0.9, false); play("net"); won(s.t0 + EV.net[3][0] + 0.25); }
  // ===== the comeback: the band at full tilt, a point sound and a stab on each score, the crowd rising
  { const s = S("comeback"); band(s.t0, s.t1, 1.15); cheer(s.t0, s.dur + 0.5, 1); [/^three/i, /^five/i, /^six/i].forEach((re, i) => { const t = wordT("s12", re) - 0.2; won(t, 0.9); stab(t, 1 + i * 0.15); if (i) whoosh(ctx, sfx, t - 0.15, 0.3, 0.2, i % 2 ? 0.5 : -0.5); }); }
  // ===== seven-six: the point, the crowd erupts, confetti pops; "Cup winner?" hangs on a held chord
  { const s = S("seven"), cw = wordT("s13", /^cup/i); won(s.t0 + 0.05); stab(s.t0 + 0.05, 1.2); band(s.t0, cw, 1.1); cheer(s.t0, s.dur, 1.3); for (let i = 0; i < 5; i++) click(ctx, sfx, s.t0 + 0.15 + i * 0.07, 0.15);
    pad(ctx, music, cw, s.t1 - cw + 0.1, [55, 62, 67, 71, 74], { gain: 0.03, cutoff: 2400, attack: 0.05, release: 0.2 }); riser(ctx, music, cw - 0.3, s.t1 - cw + 0.3, 0.05); }
  // ===== Nope: the record scratch, silence, then a low "win by two"
  { const s = S("nope"), w2 = wordT("s14", /^two/i); scratch(s.t0); tone(ctx, music, { t: w2 - 0.1, dur: 0.9, freq: mtof(31), type: "sawtooth", gain: 0.05, cutoff: 500, attack: 0.01, release: 0.5 }); impact(ctx, big, w2 - 0.1, 0.2); }
  // ===== match point again: tense, quiet, a heartbeat kick and the slow pushes
  { const s = S("waiting"); bass(s.t0, s.t1, 0.55); for (let t = s.t0 + 0.1; t < s.t1; t += b) kick(ctx, music, t, 0.16); hat(ctx, music, s.t0, 0.01); pad(ctx, music, s.t0, s.dur, [43, 50, 55, 58], { gain: 0.025, cutoff: 900, attack: 0.4, release: 0.4 }); play("waiting", { g: 0.85 }); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6, 0.04); }
  // ===== the chop: a down-swoosh, the blue spin, the riser into slow motion
  { const s = S("chop"), ch = s.t0 + EV.chop[1][0]; bass(s.t0, s.t1, 0.6); for (let t = s.t0 + 0.05; t < s.t1; t += b) kick(ctx, music, t, 0.18); play("chop"); whoosh(ctx, sfx, ch - 0.25, 0.35, 0.22); tone(ctx, sfx, { t: ch, dur: 0.5, freq: 900, glideTo: 450, type: "sine", gain: 0.03, release: 0.2 }); riser(ctx, music, s.t0, s.dur, 0.07); }
  // ===== slow motion: everything drops away; a deep drone, a heartbeat, the bounces an octave down, "two!" is a big chord
  { const s = S("slowmo"), w2 = wordT("s17", /^two/i); tapeStop(s.t0, 0.5); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(31), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.2, release: 0.3 }); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "lowpass", freq: 400, attack: 0.3 });
    for (let t = s.t0 + 0.2; t < w2 - 0.3; t += 0.62) heartbeat(ctx, sfx, t, 0.35); play("slowmo", { low: true, g: 1.3 }); pad(ctx, music, w2, s.t1 - w2 + 0.2, [55, 62, 67, 71, 79], { gain: 0.035, cutoff: 2600, attack: 0.05, release: 0.3 }); braam(ctx, big, w2, 43, 0.12); }
  // ===== DOUBLE BOUNCE!: everything back at once, the point, the hall erupts
  { const s = S("double"); impact(ctx, big, s.t0, 0.5); stab(s.t0, 1.4); won(s.t0 + 0.05, 1.2); play("double"); band(s.t0, s.t1, 1.25); cheer(s.t0, s.dur + 1, 1.5); clapping(s.t0, s.dur, 1.2); }
  // ===== the cup: the fanfare, the band, the crowd
  { const s = S("results"), wc = wordT("s19", /^wins/i); band(s.t0, s.t1, 1.15); winChime(wc - 0.1); stab(wc, 1.3); cheer(s.t0, s.dur + 0.8, 1.2); clapping(s.t0, s.dur, 1); for (let i = 0; i < 6; i++) click(ctx, sfx, wc + i * 0.09, 0.12); }
  // ===== the dropped paddle: the band thins out; two clacks on the floor (on the same beats as the picture)
  { const s = S("gag"), l2 = s.L("s21"), dr = wordT("s20", /^dropped/i) - s.t0, b1 = Math.max(dr + 0.35, l2 + 0.05 - 0.45), b2 = Math.max(b1 + 0.3, wordT("s21", /^bounce/i) - s.t0);
    arp(s.t0, s.t1, 0.5); bass(s.t0, s.t0 + dr, 0.6); clack(s.t0 + b1, 1); clack(s.t0 + b2, 0.6); clack(s.t0 + b2 + 0.25, 0.25); tone(ctx, sfx, { t: s.t0 + dr, dur: 0.4, freq: 700, glideTo: 300, type: "triangle", gain: 0.03, release: 0.2 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
