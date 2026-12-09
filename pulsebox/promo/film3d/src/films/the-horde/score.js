// THE HORDE: a driving action cue at 144 bpm in D minor (pumping saw bass, four-on-the-floor kick, claps, a spooky
// organ-ish arp and a bold brass-y lead), with graveyard colour: a big braam and a bell for the cold open and the boss, a
// tape-stop and rewind warble, a nervous heartbeat at 0:00, music-box plinks for the five bats, comic pizzicato for the
// panic, knife zings, poof pops and sparkly gem pickups, the game's level-up chimes (and a hush while the cards hang), a
// sting for every new weapon, a treasure fanfare, low alarm and bumps for the close call, a bite and heal chime, a wall of
// bat screeches for the swarm, a slowed, muffled storm that snaps back with a huge hit, the clock bong, rumble and roar
// of the Bone Colossus, and the theme for the finale and end card.
import { mtof, rnd, tone, hiss, pad, kick, snare, clap, hat, impact, whoosh, riser, braam, chime, click, heartbeat, screech, groan } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 144, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (D minor: Dm Bb F C)
  const ROOT = [50, 46, 41, 48], QUAL = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.16, freq: mtof(m), type: "square", gain: 0.016 * g, attack: 0.002, release: 0.13, cutoff: 3000, cutoffTo: 800 });
    tone(ctx, music, { t, dur: 0.22, freq: mtof(m + 12), type: "triangle", gain: 0.012 * g, attack: 0.002, release: 0.18 }); };
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.05; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; pluck(t, ROOT[c] + 12 + q[pat] + (i % 8 === 7 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = 0; t < t1 - 0.05; t += b / 2, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ROOT[c] - 12 + (i % 2 ? 12 : 0)), type: "sawtooth", gain: 0.045 * g, cutoff: 700, attack: 0.004, release: 0.06 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k % 2 === 0) kick(ctx, music, t, 0.3 * g); if (full && (k === 2 || k === 6)) { clap(ctx, music, t, 0.08 * g); snare(ctx, music, t, 0.07 * g); } hat(ctx, music, t + (k % 2 ? 0 : b / 4), (k % 2 ? 0.018 : 0.012) * g, k % 4 === 3); } };
  const LEAD = [[74, 1], [77, 0.5], [76, 0.5], [74, 1], [69, 1], [70, 0.5], [72, 0.5], [74, 1.5], [-1, 0.5], [77, 0.5], [79, 0.5], [81, 1], [79, 0.5], [77, 0.5], [76, 1], [74, 2]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * b, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m), type: "sawtooth", gain: 0.018 * g, cutoff: 2400, attack: 0.02, release: 0.08 });
      tone(ctx, music, { t, dur: len * 0.92, freq: mtof(m - 12), type: "square", gain: 0.01 * g, cutoff: 1600, attack: 0.02, release: 0.08 }); } t += d * b; i++; } };
  const organ = (t0, t1, g = 1) => { if (t1 - t0 > 0.15) pad(ctx, music, t0, t1 - t0, [50, 57, 62, 65], { gain: 0.02 * g, cutoff: 1500, attack: 0.25, release: 0.4 }); };
  const band = (t0, t1, g = 1, tune = true) => { arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const sting = (t, notes = [74, 77, 81], g = 1) => notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.03, dur: 0.55, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2800, attack: 0.01, release: 0.45 }));

  // ---------------------------------------------------------------- sounds
  const zing = (t, g = 1, pan = 0) => { tone(ctx, sfx, { t, dur: 0.18, freq: 2400, glideTo: 900, type: "sine", gain: 0.03 * g, attack: 0.003, release: 0.15, pan }); hiss(ctx, sfx, { t, dur: 0.12, gain: 0.03 * g, type: "highpass", freq: 4000, pan }); };
  const poof = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.14, gain: 0.05 * g, freq: 900, q: 0.8, freqTo: 300, pan: rnd() - 0.5 }); tone(ctx, sfx, { t, dur: 0.08, freq: 320 + rnd() * 200, glideTo: 160, type: "square", gain: 0.02 * g, release: 0.06, cutoff: 1500 }); };
  const gem = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.09, freq: 1300 + rnd() * 600, glideTo: 2200, type: "sine", gain: 0.022 * g, attack: 0.003, release: 0.07, pan: rnd() * 0.6 - 0.3 });
  const lvlChime = (t, notes = [0, 4, 7, 12], root = 72, g = 1) => notes.forEach((n, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.7, freq: mtof(root + n), type: "triangle", gain: 0.05 * g, attack: 0.003, release: 0.6 }));
  const squeak = (t, g = 1) => tone(ctx, sfx, { t, dur: 0.07, freq: 3200 + rnd() * 1200, glideTo: 4200, type: "sine", gain: 0.012 * g, attack: 0.005, release: 0.05, pan: rnd() - 0.5 });
  const flap = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.09 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.02 * g, freq: 700, q: 1, pan: rnd() - 0.5 }); };
  const pizz = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.15, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.12 });
  const box = (t, m, g = 1) => { tone(ctx, music, { t, dur: 1.2, freq: mtof(m), type: "sine", gain: 0.035 * g, attack: 0.002, release: 1.1 }); tone(ctx, music, { t, dur: 0.6, freq: mtof(m + 12), type: "sine", gain: 0.012 * g, attack: 0.002, release: 0.5 }); };
  const bell = (t, g = 1) => { for (const [m, k] of [[38, 1], [50, 0.6], [57, 0.35], [62, 0.25], [65.2, 0.18]]) tone(ctx, sfx, { t, dur: 4, freq: mtof(m), type: "sine", gain: 0.09 * g * k, attack: 0.003, release: 3.8 }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.05 * g, freq: 2500, q: 1 }); };
  const rumble = (t, d, g = 1) => { hiss(ctx, sfx, { t, dur: d, gain: 0.12 * g, type: "lowpass", freq: 180, attack: d * 0.4, release: 0.6 }); tone(ctx, sfx, { t, dur: d, freq: 38, glideTo: 30, type: "sawtooth", gain: 0.05 * g, cutoff: 200, attack: d * 0.4, release: 0.5 }); };
  const roar = (t, d, g = 1) => { for (const [f, k] of [[62, 1], [93, 0.6], [124, 0.4]]) tone(ctx, sfx, { t, dur: d, freq: f, glideTo: f * 0.75, type: "sawtooth", gain: 0.06 * g * k, cutoff: 900, attack: 0.15, release: d * 0.5 }); hiss(ctx, sfx, { t, dur: d, gain: 0.08 * g, freq: 600, q: 0.6, attack: 0.2, release: d * 0.5 }); };
  const crackS = (t) => { for (let i = 0; i < 9; i++) click(ctx, sfx, t + i * 0.035 + rnd() * 0.02, 0.18); hiss(ctx, sfx, { t, dur: 0.6, gain: 0.1, freq: 1200, q: 0.5, freqTo: 300 }); impact(ctx, big, t, 0.35); };
  const bump = (t) => { tone(ctx, sfx, { t, dur: 0.12, freq: 160, glideTo: 70, type: "square", gain: 0.06, cutoff: 900, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.06, gain: 0.05, freq: 1200 }); };
  const alarm = (t0, t1) => { for (let t = t0; t < t1; t += 0.42) { tone(ctx, sfx, { t, dur: 0.18, freq: 880, type: "square", gain: 0.018, cutoff: 2200, release: 0.05 }); tone(ctx, sfx, { t: t + 0.2, dur: 0.18, freq: 660, type: "square", gain: 0.018, cutoff: 2200, release: 0.05 }); } };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(62), glideTo: mtof(36), type: "sawtooth", gain: 0.05, cutoff: 1500, attack: 0.002, release: 0.1 });
  const warble = (t0, d) => { for (let x = t0; x < t0 + d; x += 0.08) tone(ctx, sfx, { t: x, dur: 0.08, freq: 1500 - (x - t0) / d * 1000, glideTo: 1900 - (x - t0) / d * 1000, type: "sine", gain: 0.02, release: 0.04 }); hiss(ctx, sfx, { t: t0, dur: d, gain: 0.04, freq: 3000, q: 0.5 }); };
  const fanfare = (t) => { lvlChime(t, [0, 4, 7, 12, 16, 19], 72, 1.2); sting(t + 0.1, [74, 78, 81, 86], 1.1); };
  const axeS = (t) => { whoosh(ctx, sfx, t - 0.5, 0.5, 0.1, rnd() - 0.5); click(ctx, sfx, t, 0.2); tone(ctx, sfx, { t, dur: 0.1, freq: 220, glideTo: 110, type: "square", gain: 0.03, release: 0.08 }); };
  const zap = (t) => { for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: t + i * 0.018, dur: 0.05, freq: 800 + rnd() * 2400, type: "sawtooth", gain: 0.02, release: 0.03 }); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.07, type: "highpass", freq: 2500 }); };
  const boom = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.5, freq: 90, glideTo: 35, gain: 0.12 * g, release: 0.45 }); hiss(ctx, sfx, { t, dur: 0.45, gain: 0.08 * g, type: "lowpass", freq: 1200, freqTo: 200 }); };
  const ice = (t) => { tone(ctx, sfx, { t, dur: 0.5, freq: 2600, glideTo: 900, type: "triangle", gain: 0.03, release: 0.4 }); for (let i = 0; i < 6; i++) tone(ctx, sfx, { t: t + i * 0.04, dur: 0.2, freq: 3000 + rnd() * 2000, type: "sine", gain: 0.01, release: 0.15 }); };
  const storm = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.11 + rnd() * 0.08) poof(t, 0.6 * g); for (let t = t0; t < t1; t += 0.2 + rnd() * 0.15) zing(t, 0.6 * g, rnd() - 0.5); for (let t = t0 + 0.1; t < t1; t += 0.18 + rnd() * 0.2) gem(t, 0.6 * g); };

  // ===== cold open: the band full, a braam, the swarm roaring; the boss: the bell, rumble, roar
  { const s = S("hook"); band(s.t0, s.t1, 1.05); organ(s.t0, s.t1, 1); braam(ctx, big, s.t0 + 0.05, 38, 0.18); storm(s.t0, s.t1, 1); for (let t = s.t0; t < s.t1; t += 0.6) ice(t + 0.3); }
  { const s = S("hook2"); bell(s.t0 + 0.02, 0.9); rumble(s.t0, s.dur + 0.4, 1.2); roar(s.t0 + s.dur * 0.4, s.dur * 0.6 + 0.4, 1); braam(ctx, big, s.t0 + 0.1, 33, 0.2); drums(s.t0, s.t1, 0.6, false); storm(s.t0, s.t1, 0.5); }
  // ===== rewind: tape-stop and warble; then the nervous quiet at 0:00 (heartbeat, ticking)
  { const s = S("rewind"), fn = wordT("h3", /^finn/i) - 0.15; tapeStop(s.t0, 0.45); warble(s.t0 + 0.2, fn - s.t0 - 0.2); riser(ctx, music, s.t0 + 0.2, fn - s.t0 - 0.2, 0.05);
    for (let t = fn; t < s.t1 + 0.1; t += 0.62) heartbeat(ctx, sfx, t, 0.35); for (let t = fn; t < s.t1; t += 0.5) click(ctx, sfx, t, 0.035); }
  // ===== five bats: a music-box creep, bat squeaks and flaps; the panic: comic pizzicato running
  { const s = S("bats"), five = wordT("s1", /^five/i); const mel = [62, 65, 69, 68, 65, 62, 61, 62]; mel.forEach((m, i) => box(s.t0 + 0.1 + i * 0.36, m + 12, 0.9)); organ(s.t0, s.t1, 0.5); for (let t = five - 0.4; t < s.t1 + 0.4; t += 0.25) squeak(t); flap(five - 0.5, s.t1 + 0.5); sting(five, [62, 65, 69], 0.6); }
  { const s = S("panic"), ru = wordT("s2", /^runs/i); for (let t = s.t0 + 0.05; t < ru - 0.2; t += 0.62) heartbeat(ctx, sfx, t, 0.3); for (let t = ru - 0.3, i = 0; t < s.t1; t += b / 2, i++) pizz(t, [62, 65, 69, 65, 64, 67, 70, 67][i % 8]); whoosh(ctx, sfx, ru - 0.4, 0.4, 0.15); flap(s.t0, s.t1, 0.8); for (let t = s.t0; t < s.t1; t += 0.4) squeak(t + rnd() * 0.2); }
  // ===== knives fly: zings and poofs, the band starts to build
  { const s = S("knives"), al = wordT("s3", /^all/i); for (let i = 0; i < 6; i++) { const t = s.t0 + 0.25 + i * 0.36; zing(t, 1.2, i % 2 ? 0.3 : -0.3); poof(t + 0.22, 1.2); gem(t + 0.6); } arp(s.t0, s.t1, 0.8); drums(s.t0, s.t1, 0.5, false); sting(al, [69, 74, 77], 0.9); }
  // ===== the rule onwards: the band
  { const t0 = S("rule").t0, t1 = S("pick").t0; band(t0, t1, 0.95, false); organ(t0, t1, 0.7); }
  { const s = S("rule"); for (let t = s.t0 + 0.2; t < s.t1; t += 0.42) { zing(t, 0.8, rnd() - 0.5); poof(t + 0.2, 0.8); } }
  { const s = S("gems"); for (let t = s.t0 + 0.1; t < s.t1; t += 0.13 + rnd() * 0.06) gem(t, 1.2); for (let t = s.t0 + 0.2; t < s.t1; t += 0.4) poof(t, 0.7); }
  // ===== level up: the game's chimes, then a hush while the cards hang; the pick
  { const s = S("pick"), pk = wordT("s6", /^three/i); lvlChime(s.t0, [0, 4, 7, 12], 72, 1.3); hiss(ctx, sfx, { t: s.t0, dur: 0.4, gain: 0.05, freq: 5000, q: 0.5 }); pad(ctx, music, s.t0 + 0.1, s.dur, [62, 69, 74, 77], { gain: 0.03, cutoff: 1800, attack: 0.2, release: 0.4, type: "triangle" });
    for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: s.t0 + 0.08 + i * 0.08, dur: 0.3, freq: 600 + i * 200, glideTo: 900 + i * 200, type: "sine", gain: 0.03, release: 0.2 }); lvlChime(pk, [0, 7, 12], 79, 1.2); }
  // ===== Orbit Blades on, fifty zombies: a whoosh that keeps circling; the band back, the tune in
  { const t0 = S("fifty").t0, t1 = S("elite").t0; band(t0, t1, 1.0); organ(t0, t1, 0.8); }
  { const s = S("fifty"); sting(s.t0, [74, 77, 81], 1); for (let t = s.t0 + 0.05; t < S("fifty").t1; t += 0.44) whoosh(ctx, sfx, t, 0.3, 0.05, Math.sin(t * 7) * 0.6); for (let t = s.t0 + 0.3; t < s.t1; t += 0.3) poof(t, 0.8); }
  { const s = S("fifty"); for (let k = 0; k < 10; k++) groan(ctx, sfx, s.t0 + rnd() * s.dur, 0.6, 0.06); for (let t = s.t0 + 0.2; t < s.t1; t += 0.33) poof(t, 0.7); }
  // ===== the build: a sting and its own sound for every new weapon, the storm thickening
  { const s = S("build"), ws = ["Battle", "Lightning", "Fireball", "Frost", "Every"].map((w) => wordT("s9", new RegExp("^" + w, "i")));
    sting(ws[0], [74, 77, 81], 1); axeS(ws[0] + 0.3); axeS(ws[0] + 0.7); sting(ws[1], [76, 79, 83], 1); zap(ws[1] + 0.1); zap(ws[1] + 0.5); sting(ws[2], [77, 81, 84], 1); boom(ws[2] + 0.4); sting(ws[3], [79, 83, 86], 1); ice(ws[3] + 0.05);
    riser(ctx, music, ws[4] - 0.2, s.t1 - ws[4] + 0.2, 0.07); storm(s.t0, s.t1, 0.8); }
  // ===== elite down, the treasure fanfare
  { const s = S("elite"), dn = wordT("s10", /^down/i), tr = wordT("s10", /^treasure/i); band(s.t0, s.t1, 1.0); groan(ctx, sfx, s.t0 + 0.1, 0.8, 0.12); for (let t = s.t0 + 0.2; t < dn; t += 0.25) zap(t); impact(ctx, big, dn, 0.35); boom(dn, 1.4); fanfare(tr - 0.05); for (let i = 0; i < 14; i++) gem(tr + 0.1 + i * 0.05, 1.2); storm(s.t0, s.t1, 0.5); }
  // ===== the close call: the band drops to a heartbeat and a low alarm; bumps
  { const s = S("close"), tu = wordT("s11", /^turn/i); tapeStop(tu, 0.35); for (let t = tu; t < S("chicken").t0 + 0.4; t += 0.5) heartbeat(ctx, sfx, t, 0.45); alarm(tu + 0.4, S("chicken").t0 + 0.3); for (let t = tu + 0.25; t < s.t1 + 0.2; t += 0.21 + rnd() * 0.1) bump(t); pad(ctx, music, tu, s.t1 - tu + 0.3, [38, 45, 50], { gain: 0.04, cutoff: 500, attack: 0.3, release: 0.3 }); }
  // ===== roast chicken: a bite, the heal chime, the band slams back in
  { const s = S("chicken"), th = wordT("s12", /^thirty/i), sv = wordT("s12", /^saved/i); tone(ctx, sfx, { t: s.t0 + 0.05, dur: 0.3, freq: 500, glideTo: 1100, type: "sine", gain: 0.05, release: 0.2 }); whoosh(ctx, sfx, s.t0 + 0.1, 0.4, 0.15);
    for (const d of [0, 0.09]) hiss(ctx, sfx, { t: th - 0.15 + d, dur: 0.07, gain: 0.12, freq: 2000, q: 1.5 }); lvlChime(th, [0, 4, 7, 12, 16], 76, 1.3); band(th, s.t1, 1.0); sting(sv, [74, 78, 81, 86], 1.1); for (let t = th + 0.2; t < s.t1; t += 0.15) poof(t, 0.8); }
  // ===== the swarm: a wall of screeching wings closing in, a riser
  { const s = S("swarm"); band(s.t0, s.t1, 0.9, false); flap(s.t0, s.t1 + 0.2, 3); for (let t = s.t0; t < s.t1; t += 0.06) squeak(t, 1.4); screech(ctx, sfx, s.t0 + 0.1, s.dur, 0.06); riser(ctx, music, s.t0, s.dur, 0.1); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.06, freq: 900, q: 0.6, freqTo: 2400, attack: s.dur * 0.8 }); }
  // ===== the storm in slow motion: a deep slowed pulse, a heartbeat and long swells; then the hit and the band at full
  { const s = S("storm"), br = wordT("s14", /^breaks/i);
    for (let t = s.t0; t < br - 0.15; t += b * 2) { tone(ctx, music, { t, dur: b * 1.8, freq: mtof(38), type: "sawtooth", gain: 0.05, cutoff: 260, attack: 0.05, release: 0.3 }); heartbeat(ctx, sfx, t, 0.3); }
    pad(ctx, music, s.t0, br - s.t0, [50, 57, 62, 65, 69], { gain: 0.03, cutoff: 900, attack: 0.6, release: 0.4 }); for (let t = s.t0 + 0.2; t < br - 0.2; t += 0.45) whoosh(ctx, sfx, t, 0.6, 0.05, rnd() - 0.5);
    riser(ctx, music, br - 1.4, 1.25, 0.09); impact(ctx, big, br - 0.05, 0.6); braam(ctx, big, br - 0.05, 38, 0.16); boom(br, 1.6); for (let i = 0; i < 30; i++) poof(br + rnd() * 0.6, 1); band(br, s.t1, 1.1); sting(br, [74, 77, 81, 86], 1.2); }
  // ===== 2:30: the bell, the crack, the rise and the roar
  { const s = S("boss"), cl = wordT("s15", /^the$/i), sp = wordT("s15", /^splits/i), bo = wordT("s15", /^bone/i);
    tapeStop(s.t0, 0.3); bell(s.t0 + 0.8 * 0 + (150 - 149.2), 1.1); click(ctx, sfx, s.t0 + 0.4, 0.2); rumble(cl - 0.2, s.t1 - cl + 1.2, 1.3); crackS(sp); braam(ctx, big, bo, 33, 0.22); roar(bo + 0.4, 2.2, 1.3);
    for (let t = cl; t < s.t1; t += b) kick(ctx, music, t, 0.26); organ(cl, s.t1, 1.1); }
  // ===== the finale: the theme at full tilt; end card
  { const s = S("finale"); band(s.t0, s.t1, 1.15); organ(s.t0, s.t1, 1); storm(s.t0, s.t1, 0.7); for (let t = s.t0; t < s.t1; t += 0.5) zap(t + 0.2); }
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.95); organ(dur - 1.2, dur - 0.2, 1.2); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
