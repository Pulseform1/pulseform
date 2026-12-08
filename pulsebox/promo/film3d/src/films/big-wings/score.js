// BIG WINGS: a bright, bouncy race cue at 124 bpm in D major (plucky synth arps, punchy kick and claps, a whistly lead,
// a warm pad), wind on every flying shot. Cold open on the big theme; a tape-stop and a rewind warble for the title; light
// pit-lane plucks with hammer taps and a ratchet for the builds; the crowd's laughter; a countdown of beeps and an air-horn
// GO; the band kicks in for the race. The cutaway drops to a ticking pad with pops for each arrow; the gauge's whine climbs
// and sticks. Golden hour swells; ring zings; a sad trombone for "eighth"; a kettle whistle for the steam. Theme for the card.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, step, bird } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 124, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D major: D A Bm G)
  const ROOT = [50, 45, 47, 43], QUAL = [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "square", gain: 0.018 * g, attack: 0.002, release: 0.18, cutoff: 2600, cutoffTo: 700 });
    tone(ctx, music, { t, dur: 0.3, freq: mtof(m), type: "triangle", gain: 0.03 * g, attack: 0.002, release: 0.25 }); };
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; pluck(t, ROOT[c] + 12 + q[pat] + (i % 8 === 7 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st; t < t1 - 0.05; t += b) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.8, freq: mtof(ROOT[c] - 12), type: "sawtooth", gain: 0.05 * g, cutoff: 500, attack: 0.005, release: 0.1 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4 || (full && k === 6)) kick(ctx, music, t, 0.32 * g); if (k === 2 || k === 6) { snare(ctx, music, t, 0.1 * g); hiss(ctx, music, { t, dur: 0.06, gain: 0.03 * g, freq: 1800, q: 1 }); } hat(ctx, music, t, (k % 2 ? 0.016 : 0.01) * g); } };
  const LEAD = [[74, 1], [76, 0.5], [78, 1.5], [81, 1], [78, 0.5], [76, 0.5], [74, 1], [-1, 0.5], [71, 0.5], [74, 0.5], [76, 1], [78, 1], [76, 0.5], [74, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m), type: "sine", gain: 0.03 * g, attack: 0.02, release: 0.08, vibrato: 5.5, vibratoDepth: 5 });
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m - 12), type: "triangle", gain: 0.012 * g, attack: 0.02, release: 0.08 }); } t += d * b; i++; } };
  const warm = (t0, t1, g = 1) => { if (t1 - t0 > 0.15) pad(ctx, music, t0, t1 - t0, [50, 57, 62, 66], { gain: 0.022 * g, cutoff: 1400, attack: 0.3, release: 0.5 }); };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const sting = (t, notes = [74, 78, 81], g = 1) => notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.03, dur: 0.5, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2600, attack: 0.01, release: 0.4 }));

  // ---------------------------------------------------------------- sounds
  const wind = (t0, t1, g = 0.03, f = 800) => hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: g, type: "lowpass", freq: f, attack: 0.3, release: 0.3 });
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.011 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 24; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "sawtooth", gain: 0.008 * g, cutoff: 2200, q: 2, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const pops = (t0, n = 6) => { for (let k = 0; k < n; k++) { const t = t0 + k * 0.12 + rnd() * 0.05; hiss(ctx, sfx, { t, dur: 0.05, gain: 0.12, type: "highpass", freq: 2000 }); kick(ctx, sfx, t, 0.08); } };
  const tap = (t, g = 1) => { click(ctx, sfx, t, 0.12 * g); tone(ctx, sfx, { t, dur: 0.06, freq: 900 + rnd() * 300, type: "triangle", gain: 0.03 * g, release: 0.05 }); };
  const ratchet = (t, n = 6) => { for (let k = 0; k < n; k++) click(ctx, sfx, t + k * 0.035, 0.08); };
  const pop = (t, f = 700, g = 1) => tone(ctx, sfx, { t, dur: 0.12, freq: f, glideTo: f * 1.8, type: "sine", gain: 0.06 * g, attack: 0.003, release: 0.1 });
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.5, freq: 220, glideTo: 520, type: "triangle", gain: 0.06, attack: 0.01, release: 0.3, vibrato: 18, vibratoDepth: 30 });
  const beep = (t, f = 880, d = 0.18) => { tone(ctx, sfx, { t, dur: d, freq: f, type: "square", gain: 0.035, cutoff: 3000, attack: 0.003, release: 0.04 }); };
  const horn = (t) => { for (const m of [62, 66, 69]) tone(ctx, sfx, { t, dur: 0.8, freq: mtof(m), type: "sawtooth", gain: 0.03, cutoff: 1800, attack: 0.02, release: 0.2 }); };
  const zing = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: 900, glideTo: 2400, type: "sine", gain: 0.05, attack: 0.005, release: 0.3 }); chime(ctx, sfx, t + 0.05, 0.06); };
  const trombone = (t) => [[58, 0.35], [57, 0.35], [56, 0.35], [55, 1.0]].reduce((x, [m, d]) => { tone(ctx, sfx, { t: x, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.04, cutoff: 1100, attack: 0.03, release: 0.12, vibrato: m === 55 ? 6 : 0, vibratoDepth: 14 }); return x + d; }, t);
  const kettle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1800, glideTo: 2600, type: "sine", gain: 0.03, attack: 0.3, release: 0.2, vibrato: 9, vibratoDepth: 20 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3500, q: 2, attack: 0.2, release: 0.2 }); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(62), glideTo: mtof(38), type: "sawtooth", gain: 0.04, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.08) tone(ctx, sfx, { t: x, dur: 0.08, freq: 1400 - (x - t0) / d * 900, glideTo: 1800 - (x - t0) / d * 900, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };

  // ===== cold open: the theme, big; wind under Rex's huge glider
  { const s = S("hook"); band(s.t0, s.t1, 1.05); warm(s.t0, s.t1, 1); wind(s.t0, s.t1, 0.04, 900); whoosh(ctx, sfx, s.t0 + 0.2, 1.4, 0.18); sting(wordT("h1", /^biggest/i), [74, 78, 81, 86], 1); }
  // ===== dead last: the band drops out to a lonely creaky glide, a groaning low note
  { const s = S("hook2"), la = wordT("h2", /^last/i); tapeStop(s.t0, 0.35); wind(s.t0, s.t1, 0.035, 700); tone(ctx, music, { t: la - 0.1, dur: 1.0, freq: mtof(62), glideTo: mtof(50), type: "triangle", gain: 0.05, release: 0.3 }); impact(ctx, big, la, 0.1); }
  // ===== the question, then the rewind warble
  { const s = S("title"), rw = s.t0 + Math.max(s.dur * 0.5, s.dur - 1.0); warm(s.t0, rw, 0.8); sting(s.t0 + 0.15, [74, 78, 81], 0.8); warble(rw, s.t1 - rw); riser(ctx, music, rw, s.t1 - rw, 0.06); }
  // ===== the pit lane: plucks and claps, hammer taps, the clock ticking
  { const s0 = S("pits").t0, s1 = S("laugh").t0; arp(s0, s1, 0.8); bass(s0, s1, 0.7); drums(s0, s1, 0.5, false); for (let t = s0 + 0.2; t < s1; t += 0.5) click(ctx, sfx, t, 0.03); birds();
    function birds() { for (let t = s0 + 0.3; t < s1 - 0.3; t += 1.2 + rnd() * 1.5) bird(ctx, sfx, t, 0.014); } }
  { const s = S("pits"), th = wordT("s1", /^then/i); for (let t = s.t0 + 0.4; t < th; t += 0.23 + rnd() * 0.2) tap(t, 0.6); whoosh(ctx, sfx, th - 0.2, 0.9, 0.16); wind(th, s.t1, 0.035); }
  { const s = S("rexbuild"); line("s2").words.filter((w) => /^(wings|more)/i.test(w.w)).forEach((w, i) => { ratchet(w.t - 0.1); if (i) pop(w.t + 0.05, 600 + i * 120); }); for (let t = s.t0 + 0.2; t < s.t1; t += 0.3) tap(t, 0.4); }
  { const s = S("mega"), pb = wordT("s3", /^balloon/i); for (let i = 0; i < 8; i++) pop(s.t0 + 0.1 + i * 0.11, 500 + i * 90, 0.8); hiss(ctx, sfx, { t: pb - 0.4, dur: 0.5, gain: 0.05, freq: 2500, q: 1, freqTo: 4500 }); boing(pb); }
  { const s = S("junebuild"), no = wordT("s4", /^nose/i), fi = wordT("s4", /^fins/i); for (let t = s.t0 + 0.2; t < s.t1; t += 0.26 + rnd() * 0.15) tap(t, 0.5); chime(ctx, sfx, no, 0.06); chime(ctx, sfx, fi, 0.06); ratchet(fi - 0.15, 4); }
  // ===== the laugh
  { const s = S("laugh"), la = wordT("s5", /^laughed/i), of = wordT("s5", /^off/i); arp(s.t0, la, 0.6); laughs(la - 0.3, s.t1 - la + 0.5, 30, 1.4); tone(ctx, sfx, { t: of - 0.1, dur: 0.5, freq: 1200, glideTo: 300, type: "sine", gain: 0.04, release: 0.1 }); click(ctx, sfx, of + 0.4, 0.2); }
  // ===== the countdown and GO: the band kicks in for the race
  { const s = S("launch"), ts = [/^three/i, /^two/i, /^one/i].map((re) => wordT("s6", re)), go = wordT("s6", /^go/i); ts.forEach((t) => beep(t)); beep(go, 1760, 0.5); horn(go); riser(ctx, music, s.t0, go - s.t0, 0.07); whoosh(ctx, sfx, go + 0.05, 1.0, 0.25); cheer(go, s.t1 - go + 1.2, 1.2); }
  { const t0 = S("updraft").t0, t1 = S("drag").t0; band(t0, t1, 1); wind(t0, t1, 0.04, 900); }
  { const s = S("updraft"), hi = wordT("s7", /^higher/i); riser(ctx, music, s.t0, hi - s.t0, 0.05); hiss(ctx, sfx, { t: s.t0 + 0.3, dur: hi - s.t0, gain: 0.03, freq: 600, freqTo: 1800, q: 0.7, attack: 0.5 }); sting(hi, [74, 78, 81, 86], 1); }
  { const s = S("split"), fa = wordT("s9", /^fast/i); tone(ctx, music, { t: fa, dur: 0.6, freq: mtof(81), glideTo: mtof(69), type: "triangle", gain: 0.04, release: 0.2 }); whoosh(ctx, sfx, fa - 0.3, 0.9, 0.2, -0.4); }
  // ===== the cutaway: a ticking pad, a pop for every arrow
  { const s = S("drag"), dr = wordT("s10", /^drags/i), l1 = line("s11").t, six = wordT("s11", /^six/i); warm(s.t0, s.t1, 0.9); for (let t = s.t0; t < s.t1; t += b / 2) click(ctx, sfx, t, 0.02);
    for (let i = 0; i < 8; i++) pop(s.t0 + 0.15 + i * 0.08, 900 + i * 60, 0.5); for (let i = 0; i < 8; i++) pop(dr + i * 0.06, 420 - i * 20, 0.5);
    for (let j = 0; j < 6; j++) pop(l1 + 0.3 + j * Math.max(0.05, (six - l1 - 0.3) / 6), 300, 0.8); tone(ctx, music, { t: six, dur: 0.7, freq: mtof(62), glideTo: mtof(55), type: "sawtooth", gain: 0.03, cutoff: 900, release: 0.3 }); }
  // ===== top speed: the band back, the gauge's whine climbing and sticking
  { const s = S("speed"), so = wordT("s12", /^so$/i), st = wordT("s12", /^stuck/i); band(s.t0, s.t1, 0.85, false); wind(s.t0, s.t1, 0.045, 1000);
    tone(ctx, sfx, { t: s.t0 + 0.2, dur: st - s.t0, freq: 300, glideTo: 820, type: "sawtooth", gain: 0.012, cutoff: 1500, attack: 0.2, release: 0.05 }); tone(ctx, sfx, { t: st, dur: s.t1 - st, freq: 820, type: "sawtooth", gain: 0.012, cutoff: 1500, vibrato: 14, vibratoDepth: 12, release: 0.2 });
    impact(ctx, big, st, 0.08); }
  // ===== golden hour: the theme swells
  { const t0 = S("june").t0, t1 = S("finish").t0; band(t0, t1, 1.1); warm(t0, t1, 1.1); wind(t0, t1, 0.035); }
  { const s = S("june"), ke = wordT("s13", /^speeding/i); hiss(ctx, sfx, { t: s.t0 + 0.2, dur: 1.2, gain: 0.03, freq: 2500, q: 1, freqTo: 5000 }); tone(ctx, sfx, { t: ke - 0.3, dur: s.t1 - ke + 0.3, freq: 300, glideTo: 1100, type: "sawtooth", gain: 0.01, cutoff: 1600, attack: 0.2, release: 0.1 }); }
  { const s = S("rings"), wh = wordT("s14", /^while/i), pass = s.t0 + (51.2 - 49.6) / (2.2 / (wh - 0.1 - s.t0)); zing(pass); whoosh(ctx, sfx, pass - 0.3, 0.8, 0.25); for (let t = wh; t < s.t1; t += 0.32) tone(ctx, sfx, { t, dur: 0.3, freq: 160 + rnd() * 60, glideTo: 120, type: "triangle", gain: 0.03, release: 0.1, pan: rnd() - 0.5 }); }
  { const s = S("wide"); whoosh(ctx, sfx, s.t0 + 0.2, 2.0, 0.12); sting(wordT("s16", /^front/i), [74, 78, 81, 86], 1.1); }
  // ===== the win: cheers, pops, the theme
  { const s = S("finish"), wo = wordT("s17", /^won/i); band(s.t0, s.t1, 1.1); cheer(wo - 0.3, s.t1 - wo + 0.8, 1.3); pops(wo, 7); sting(wo, [74, 78, 81, 86], 1.2); }
  // ===== eighth: the band stops, a sad trombone
  { const s = S("board"), e8 = wordT("s18", /^eighth/i); tapeStop(s.t0, 0.3); for (let i = 0; i < 8; i++) click(ctx, sfx, s.t0 + 0.1 + i * 0.08, 0.06); trombone(e8 + 0.1); }
  // ===== purple and steaming: a rising kettle whistle
  { const s = S("fume"), pu = wordT("s19", /^purple/i), st = wordT("s19", /^steaming/i); tone(ctx, music, { t: pu - 0.2, dur: st - pu + 0.4, freq: mtof(50), glideTo: mtof(62), type: "sawtooth", gain: 0.03, cutoff: 900, attack: 0.1, release: 0.1 }); kettle(st - 0.1, s.t1 - st + 0.6); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.9); warm(dur - 1.2, dur - 0.2, 1.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
