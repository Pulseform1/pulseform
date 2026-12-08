// THE FINAL POINT: a stadium funk groove in E minor at 128 (four-on-the-floor kick, claps, sixteenth hats, a slap bass,
// brass stabs on the cuts, a ballpark organ riff), and a wall of sound effects on top: every crash, bounce, splash and
// flop gets its own hit, the crowd roars, gasps and laughs. The music drops out for the 4-4 tension (heartbeat, tick),
// goes huge for GIANT PLAYERS, slows to a dreamy choir for the fall, then the slam, a moment of silence, and the win.
import { mtof, rnd, tone, hiss, pad, kick, snare, clap, hat, impact, whoosh, riser, chime, braam, heartbeat, click, step } from "../../audio.js";

export function score({ ctx, music: musicBus, sfx, big, tl, dur }) {
  // the band runs 3 dB under the shared music bus, so the narration sits clearly on top of all this
  const music = ctx.createGain(); music.gain.value = 0.708; music.connect(musicBus);
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5, n = 0) => { const l = line(id), ws = l.words.filter((w) => re.test(w.w)); const w = ws[n] || ws[0]; if (w) return w.t; const s = tl.shots.find((x) => x.t0 <= l.t && l.t < x.t1 + 0.01); return s.t0 + s.dur * frac; };
  const S = (id) => shot(id);
  const BPM = 128, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (Em C G D)
  const ROOT = [40, 36, 43, 38], CH = [[64, 67, 71], [64, 67, 72], [62, 67, 71], [62, 66, 69]];
  const bass = (t0, t1, g = 1) => { const pat = [0, -1, 12, 0, -1, 0, 10, 12]; let i = 0; for (let t = t0; t < t1 - 0.05; t += b / 2, i++) { const c = Math.floor(i / 8) % 4, n = pat[i % 8]; if (n < 0) continue;
      tone(ctx, music, { t, dur: b * 0.45, freq: mtof(ROOT[c] + n), type: "sawtooth", gain: 0.07 * g, cutoff: 900, cutoffTo: 300, attack: 0.004, release: 0.08 }); } };
  const beat = (t0, t1, g = 1, full = true) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 4, i++) { const k = i % 16;
      if (k % 4 === 0) kick(ctx, music, t, 0.42 * g); if (full && (k === 4 || k === 12)) clap(ctx, music, t, 0.11 * g); if (full) hat(ctx, music, t, k % 2 ? 0.012 * g : 0.022 * g, k % 8 === 6); } };
  const brass = (t, c = 0, g = 1, len = 0.22) => CH[c % 4].forEach((m, i) => { for (const dt of [-8, 8]) tone(ctx, music, { t: t + i * 0.006, dur: len, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.022 * g, cutoff: 3200, cutoffTo: 1400, attack: 0.01, release: 0.12 }); });
  const organ = (t0, t1, g = 1) => { const R = [76, 79, 83, 79, 81, 79, 76, 74]; let i = 0; for (let t = t0; t < t1 - 0.1; t += b / 2, i++) { const m = R[i % 8];
      tone(ctx, music, { t, dur: b * 0.4, freq: mtof(m), type: "square", gain: 0.012 * g, cutoff: 2600, attack: 0.005, release: 0.05 }); tone(ctx, music, { t, dur: b * 0.4, freq: mtof(m - 12), type: "sine", gain: 0.02 * g, attack: 0.005, release: 0.05 }); } };
  const groove = (t0, t1, g = 1, o = {}) => { if (t1 - t0 < 0.05) return; beat(t0, t1, g, o.full !== false); bass(t0, t1, g); if (o.organ) organ(t0, t1, 0.9 * g); };
  const chord = (t0, t1, notes, g = 1, cut = 1400) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, notes, { gain: 0.03 * g, cutoff: cut, attack: 0.15, release: 0.5 }); };

  // ---------------------------------------------------------------- the effects
  const boing = (t, f = 220, g = 1) => { for (let k = 0; k < 5; k++) tone(ctx, sfx, { t: t + k * 0.06, dur: 0.09, freq: f * (k % 2 ? 1.9 : 1.2) * (1 - k * 0.05), glideTo: f * (k % 2 ? 1.2 : 1.9), type: "sine", gain: 0.13 * g * (1 - k * 0.15), attack: 0.004, release: 0.05 });
    tone(ctx, sfx, { t, dur: 0.12, freq: f * 0.5, glideTo: f, type: "triangle", gain: 0.1 * g, release: 0.1 }); };
  const bonk = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.18, freq: 520, glideTo: 260, type: "square", gain: 0.06 * g, cutoff: 2400, release: 0.15 }); tone(ctx, sfx, { t, dur: 0.25, freq: 180, glideTo: 90, gain: 0.25 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.05, gain: 0.12 * g, freq: 2500 }); };
  const thud = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.35, freq: 90, glideTo: 40, gain: 0.45 * g, release: 0.3 }); hiss(ctx, sfx, { t, dur: 0.25, gain: 0.12 * g, type: "lowpass", freq: 700 }); };
  const crash = (t, g = 1) => { for (let k = 0; k < 6; k++) { const d = rnd() * 0.25; hiss(ctx, sfx, { t: t + d, dur: 0.12 + rnd() * 0.15, gain: 0.12 * g, freq: 600 + rnd() * 2400, q: 1.5, pan: rnd() - 0.5 }); tone(ctx, sfx, { t: t + d, dur: 0.15, freq: 160 + rnd() * 200, glideTo: 70, type: "triangle", gain: 0.12 * g, release: 0.12, pan: rnd() - 0.5 }); } impact(ctx, big, t, 0.3 * g); };
  const crack = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.06, gain: 0.18 * g, type: "highpass", freq: 1800 }); tone(ctx, sfx, { t, dur: 0.1, freq: 300 + rnd() * 200, glideTo: 120, type: "triangle", gain: 0.1 * g, release: 0.08, pan: rnd() - 0.5 }); };
  const splash = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 1.3, gain: 0.3 * g, type: "lowpass", freq: 2400, freqTo: 500, attack: 0.01, release: 1.1 }); hiss(ctx, sfx, { t, dur: 0.5, gain: 0.15 * g, freq: 3500, q: 0.6 });
    for (let k = 0; k < 24; k++) { const f = 900 + rnd() * 1800; tone(ctx, sfx, { t: t + 0.2 + rnd() * 1.0, dur: 0.06, freq: f, glideTo: f * 1.6, gain: 0.025 * g, release: 0.05, pan: rnd() - 0.5 }); } thud(t, 0.6 * g); };
  const scrape = (t, d, g = 1) => { hiss(ctx, sfx, { t, dur: d, gain: 0.07 * g, freq: 5200, q: 2, attack: 0.05, release: 0.2 }); for (let x = t; x < t + d; x += 0.18) hiss(ctx, sfx, { t: x, dur: 0.12, gain: 0.04 * g, freq: 3000 + rnd() * 3000, q: 4 }); };
  const rumble = (t, d, g = 1) => { tone(ctx, sfx, { t, dur: d, freq: 48, type: "sawtooth", gain: 0.08 * g, cutoff: 200, attack: 0.05, release: 0.2 }); hiss(ctx, sfx, { t, dur: d, gain: 0.08 * g, type: "lowpass", freq: 300, attack: 0.05, release: 0.3 }); };
  const zip = (t, up = true, g = 1) => { tone(ctx, sfx, { t, dur: 0.22, freq: up ? 400 : 1600, glideTo: up ? 1600 : 300, type: "sawtooth", gain: 0.03 * g, cutoff: 3000, release: 0.1 }); whoosh(ctx, sfx, t - 0.05, 0.22, 0.12 * g); };
  const whip = (t, g = 1) => hiss(ctx, sfx, { t: t - 0.12, dur: 0.24, gain: 0.25 * g, freq: 600, freqTo: 4000, q: 0.8, attack: 0.16, release: 0.06 });
  const sadTrombone = (t, g = 1) => [[58, 0.32], [57, 0.32], [56, 0.32], [55, 0.9]].reduce((x, [m, d]) => { tone(ctx, sfx, { t: x, dur: d, freq: mtof(m), glideTo: d > 0.5 ? mtof(m - 0.6) : 0, type: "sawtooth", gain: 0.05 * g, cutoff: 1100, attack: 0.04, release: 0.1 }); return x + d; }, t);
  const ooh = (t, d = 1.0, g = 1) => { for (let k = 0; k < 12; k++) { const f = 180 + rnd() * 160; tone(ctx, sfx, { t: t + rnd() * 0.1, dur: d, freq: f, glideTo: f * 1.12, type: "sawtooth", gain: 0.009 * g, cutoff: 900, q: 2, attack: 0.08, release: d * 0.5, pan: rnd() * 1.2 - 0.6 }); } };
  const gasp = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.45, gain: 0.08 * g, freq: 1200, q: 0.8, attack: 0.05, release: 0.3 }); for (let k = 0; k < 10; k++) { const f = 300 + rnd() * 300; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.35, freq: f, glideTo: f * 1.5, type: "sawtooth", gain: 0.008 * g, cutoff: 1800, attack: 0.02, release: 0.2, pan: rnd() - 0.5 }); } };
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.011 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.06 * g, freq: 1400, q: 0.6, attack: 0.12, release: d * 0.5 }); for (let k = 0; k < 22; k++) { const t = t0 + rnd() * d * 0.8, f = 400 + rnd() * 500; tone(ctx, sfx, { t, dur: 0.25, freq: f, glideTo: f * 1.3, type: "sawtooth", gain: 0.009 * g, cutoff: 2200, attack: 0.02, release: 0.15, pan: rnd() * 1.4 - 0.7 }); }
    for (let t = t0 + 0.1; t < t0 + d * 0.9; t += 0.06 + rnd() * 0.05) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03 * g, freq: 1500, q: 1.2, pan: rnd() - 0.5 }); };
  const scream = (t, g = 1) => { for (let k = 0; k < 6; k++) { const f = 500 + rnd() * 400; tone(ctx, sfx, { t: t + rnd() * 0.15, dur: 0.5, freq: f, glideTo: f * 1.4, type: "sawtooth", gain: 0.012 * g, cutoff: 2600, attack: 0.03, release: 0.2, pan: rnd() - 0.5 }); } };
  const ratchet = (t0, t1, g = 1) => { let x = t0, gap = 0.16; while (x < t1) { click(ctx, sfx, x, 0.08 * g); x += gap; gap = Math.max(0.025, gap * 0.9); } };
  const dong = (t, g = 1) => { for (const [f, k] of [[220, 1], [330, 0.5], [554, 0.3], [110, 0.6]]) tone(ctx, sfx, { t, dur: 2.4, freq: f, gain: 0.12 * g * k, attack: 0.002, release: 2.2 }); };
  const stomp = (t, g = 1) => { thud(t, 1.2 * g); impact(ctx, big, t, 0.25 * g); };

  // ===== hook: the crash out of the stand, the ball at the lens, whip to the floating square
  { const s = S("hook"), c = Math.min(1.25, s.dur * 0.4); groove(s.t0, s.t1, 1, { organ: true }); crash(s.t0 + 0.12, 1.4); scream(s.t0 + 0.15, 1.3); brass(s.t0 + 0.12, 0, 1.4, 0.4);
    whoosh(ctx, sfx, s.t0 + 0.3, c - 0.3, 0.25); rumble(s.t0 + 0.15, c - 0.15, 1); whip(s.t0 + c, 1.2); impact(ctx, big, s.t0 + c, 0.25);
    chord(s.t0 + c, s.t1, [64, 71, 76, 83], 1, 2600); ooh(s.t0 + c + 0.1, 1.4, 1.2); boing(s.t0 + c + 0.4, 300, 0.6); boing(s.t0 + c + 1.0, 380, 0.5); }
  // ===== champs: a slow-motion fanfare, the crowd on its feet, the stamp
  { const s = S("champs"), nv = wordT("s1", /^never/i, 0.6); beat(s.t0, s.t1, 0.7, false); bass(s.t0, s.t1, 0.8);
    [0, 1, 2, 3].forEach((q) => brass(s.t0 + q * b * 2, q, 1.1, b * 1.6)); cheer(s.t0, s.dur, 1.1); for (let t = s.t0 + 0.1; t < s.t1; t += 0.62) step(ctx, sfx, t, 0.2, true);
    thud(nv + 0.05, 1.2); impact(ctx, big, nv + 0.05, 0.18); brass(nv + 0.05, 0, 1.4, 0.5); }
  // ===== kids: a dribble, BONK, the flop, a sad trombone and the whole square laughing
  { const s = S("kids"), st = wordT("s2", /^stand/i, 0.7), bk = Math.max(s.t0 + 0.6, wordT("s2", /^two/i, 0.35)); beat(s.t0, bk, 0.5, false);
    for (let t = s.t0 + 0.05; t < bk; t += Math.PI / 9) step(ctx, sfx, t, 0.18, true); bonk(bk, 1.4); boing(bk + 0.05, 200, 0.7); thud(bk + 0.38, 0.9); thud(st + 0.15, 1); boing(st + 0.15, 160, 0.6);
    sadTrombone(bk + 0.45, 1); laughs(bk + 0.2, s.t1 - bk, 34, 1.4); }
  // ===== rules: the sign ratchets faster and faster, a riser, crash zoom
  { const s = S("rules"), ev = wordT("s3", /^every/i, 0.45), ru = wordT("s3", /^rules/i, 0.85); beat(s.t0, s.t1, 0.6); bass(s.t0, s.t1, 0.8); ratchet(ev - 0.3, ru + 0.15, 1); riser(ctx, sfx, s.t0, ru - s.t0, 0.14);
    whip(ru, 1.2); impact(ctx, big, ru, 0.3); brass(ru, 3, 1.5, 0.45); gasp(ru + 0.05, 1); }
  // ===== beach ball: drop, BOING, it lifts the twin away over the roofs
  { const s = S("beach"), fl = wordT("s4", /^floated/i, 0.55), c = Math.max(s.t0 + 0.9, fl - 0.35); groove(s.t0, s.t1, 1, { organ: true }); brass(s.t0, 0, 1.3); zip(s.t0 + 0.02, false);
    boing(s.t0 + 0.36, 140, 1.4); thud(s.t0 + 0.36, 0.8); boing(s.t0 + 0.85, 180, 0.8); whoosh(ctx, sfx, c - 0.2, 1.2, 0.15); whip(c); ooh(c + 0.1, 1.6, 1.1); chord(c, s.t1, [64, 71, 76], 0.8, 2400); }
  // ===== bowling ball: the heave, the rumble, the stand going up like popcorn
  { const s = S("bowling"), sg = wordT("s5", /^straight/i, 0.55), c = Math.max(s.t0 + 0.8, sg - 0.3); groove(s.t0, s.t1, 1); brass(s.t0, 1, 1.3); zip(s.t0 + 0.02, false);
    tone(ctx, sfx, { t: s.t0 + 0.1, dur: 0.5, freq: 200, glideTo: 300, type: "sawtooth", gain: 0.02, cutoff: 900 }); thud(s.t0 + (c - s.t0) * 0.72 + 0.25, 1.2); whip(c);
    rumble(c, s.t1 - c, 1.3); crash(c + 0.15, 1.5); for (let t = c + 0.2; t < s.t1; t += 0.07 + rnd() * 0.06) crack(t, 0.9); scream(c + 0.2, 1.4); scream(c + 0.8, 1); }
  // ===== moon gravity: everything goes floaty, a dreamy chord and a theremin glide
  { const s = S("moon"); beat(s.t0, s.t1, 0.4, false); bass(s.t0, s.t1, 0.5); zip(s.t0 + 0.02, true); chord(s.t0, s.t1, [64, 71, 76, 79, 83], 1.3, 2200);
    for (let q = 0; q < 3; q++) tone(ctx, music, { t: s.t0 + 0.3 + q * s.dur / 3, dur: s.dur / 3, freq: mtof(76 + q * 3), glideTo: mtof(81 + q * 2), type: "sine", gain: 0.03, attack: 0.2, release: 0.3 });
    ooh(s.t0 + 0.2, 1.6, 1); laughs(s.t0 + 0.8, s.dur - 1, 10, 0.8); }
  // ===== ice floor: the freeze, the scrape and spin, SPLASH
  { const s = S("ice"), fo = wordT("s7", /^fountain/i, 0.8), c = Math.max(s.t0 + 0.9, fo - 0.75); groove(s.t0, s.t1, 1, { organ: true }); chime(ctx, sfx, s.t0, 0.08); zip(s.t0 + 0.02, false);
    scrape(s.t0 + 0.1, c - s.t0 + 0.2, 1.2); for (let q = 0; q < 4; q++) tone(ctx, sfx, { t: s.t0 + 0.3 + q * 0.18, dur: 0.4, freq: 500 + q * 80, glideTo: 900 + q * 100, type: "sawtooth", gain: 0.01, cutoff: 2000, attack: 0.03, release: 0.2 });
    whip(c); splash(c + 0.35, 1.5); cheer(c + 0.5, s.t1 - c, 0.9); laughs(c + 0.6, s.t1 - c - 0.4, 14, 1); }
  // ===== super bouncy: a boing on every wall, each a little higher, the bell tower DONGs
  { const s = S("bouncy"), seg = s.dur / 9; groove(s.t0, s.t1, 1); brass(s.t0, 2, 1.2); zip(s.t0 + 0.02, true);
    for (let q = 1; q <= 9; q++) { const t = s.t0 + q * seg; if (q < 9) { whip(t - seg * 0.05, 0.6); if (q === 7) dong(t, 1.3); else boing(t, 200 + q * 35, 1.1); } else { bonk(t - 0.05, 1); } } gasp(s.t0 + 0.4, 0.8); }
  // ===== tiny players: a squeaky little version of the tune, a tiny "hup"
  { const s = S("tiny"); for (let t = s.t0, i = 0; t < s.t1 - 0.05; t += b / 2, i++) tone(ctx, music, { t, dur: b * 0.3, freq: mtof([88, 91, 95, 91][i % 4]), type: "square", gain: 0.012, cutoff: 5000, release: 0.05 });
    zip(s.t0 + 0.02, true); boing(s.t0 + 0.4, 700, 0.6); laughs(s.t0 + 0.8, s.dur - 0.6, 8, 0.7); }
  // ===== tense: the band stops. 4-4 thud, heartbeat, a ticking clock, the sign creaking round
  { const s = S("tense"), lp = wordT("s10", /^last/i, 0.3); thud(s.t0 + 0.25, 1.3); impact(ctx, big, s.t0 + 0.25, 0.2); braam(ctx, big, s.t0 + 0.25, 40, 0.1);
    for (let t = s.t0 + 0.5; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.4); for (let t = s.t0 + 0.2; t < s.t1; t += 0.5) click(ctx, sfx, t, 0.05);
    tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(28), type: "sawtooth", gain: 0.03, cutoff: 260, attack: 0.3, release: 0.3 }); riser(ctx, sfx, lp + 0.5, s.t1 - lp - 0.5, 0.16);
    for (let t = s.t1 - 1.2; t < s.t1; t += 0.3) tone(ctx, sfx, { t, dur: 0.25, freq: 90, glideTo: 70, type: "triangle", gain: 0.04, release: 0.2 }); }
  // ===== giant players: the drop, a stomp, a huge braam
  { const s = S("giant"); braam(ctx, big, s.t0, 28, 0.25); stomp(s.t0 + 0.05, 1.3); stomp(s.t0 + 0.4, 0.8); brass(s.t0, 0, 1.6, 0.6); gasp(s.t0 + 0.1, 1.3); groove(s.t0, s.t1, 1.1); }
  // ===== wobble: the twins sway (a wah wobble), THOOM; the kids jelly about; two record-scratch flashbacks
  { const s = S("wobble"), bu = wordT("s12", /^but/i, 0.45), al = wordT("s12", /^falling/i, 0.75), top = bu - 0.05 - 0.55;
    groove(s.t0, bu, 0.8); for (let t = s.t0 + 0.1; t < top; t += 0.3) tone(ctx, sfx, { t, dur: 0.28, freq: 120, glideTo: 190, type: "sawtooth", gain: 0.04, cutoff: 700, cutoffTo: 1600, release: 0.1 });
    whoosh(ctx, sfx, top, 0.4, 0.2); stomp(top + 0.4, 1.6); crash(top + 0.45, 0.8); gasp(top + 0.45, 1); groove(bu, s.t1, 1, { organ: true }); laughs(bu, al - bu, 18, 1);
    for (const t of [al - 0.2, al + 0.35]) { hiss(ctx, sfx, { t, dur: 0.14, gain: 0.2, freq: 1800, freqTo: 600, q: 1.5 }); thud(t + 0.1, 0.6); } boing(al - 0.05, 160, 0.6); }
  // ===== the fall: everything slows; a choir, a deep whoosh, heartbeat, the riser to the slam
  { const s = S("fall"), fe = wordT("s13", /^fell/i, 0.5); beat(s.t0, fe - 0.1, 0.8); bass(s.t0, fe - 0.1, 0.8); step(ctx, sfx, fe - 0.6, 0.3, true); thud(fe - 0.2, 0.8);
    tone(ctx, sfx, { t: fe - 0.1, dur: 0.6, freq: 300, glideTo: 70, type: "sawtooth", gain: 0.04, cutoff: 900, release: 0.3 });
    for (const m of [52, 59, 64, 67, 71]) { for (const dt of [-6, 6]) tone(ctx, music, { t: fe - 0.1, dur: s.t1 - fe + 0.2, freq: mtof(m), detune: dt, type: "sawtooth", gain: 0.012, cutoff: 1500, attack: 0.5, release: 0.3 }); }
    whoosh(ctx, sfx, fe, s.t1 - fe, 0.25); for (let t = fe; t < s.t1; t += 0.8) heartbeat(ctx, sfx, t, 0.45); riser(ctx, sfx, fe, s.t1 - fe, 0.2); ooh(fe + 0.3, s.t1 - fe, 1.3); }
  // ===== the slam: everything at once. Then "Gone.": silence, one little swish of the net
  { const s = S("slam"), gn = wordT("s14", /^gone/i, 0.85), hb = wordT("s14", /^backboard/i, 0.3), hs = wordT("s14", /^half/i, 0.55);
    impact(ctx, big, s.t0, 0.8); braam(ctx, big, s.t0, 28, 0.3); crash(s.t0, 2); crash(s.t0 + 0.2, 1.4); brass(s.t0, 0, 1.8, 0.7); scream(s.t0 + 0.1, 1.5); cheer(s.t0 + 0.2, gn - s.t0, 1.8);
    whip(hb - 0.1, 1); crash(hs - 0.05, 1.6); for (let t = s.t0 + 0.1; t < gn - 0.2; t += 0.06 + rnd() * 0.05) crack(t, 0.8); groove(s.t0, gn - 0.15, 1.2, { organ: true });
    for (let k = 0; k < 10; k++) hiss(ctx, sfx, { t: s.t0 + 0.05 + k * 0.03, dur: 0.05, gain: 0.08, type: "highpass", freq: 5000, pan: rnd() - 0.5 });
    hiss(ctx, sfx, { t: gn + 0.25, dur: 0.5, gain: 0.05, freq: 3500, q: 1.5, attack: 0.2, release: 0.25 }); chime(ctx, sfx, gn + 0.6, 0.04); }
  // ===== the win: the fanfare, the crowd roar; the last flop
  { const s = S("win"), fo = wordT("s15", /^falling/i, 0.7); groove(s.t0, s.t1, 1.1, { organ: true }); [0, 1, 2, 3].forEach((q) => brass(s.t0 + q * b * 2, q, 1.3, b)); cheer(s.t0, s.dur + 0.6, 1.6);
    thud(fo + 0.3, 1); boing(fo + 0.3, 150, 0.8); laughs(fo + 0.3, s.t1 - fo, 18, 1.2); }
  // ===== end card
  { const s = S("cta"); groove(s.t0, dur - 0.5, 0.9, { organ: true }); brass(s.t0, 0, 1.2, 0.4); chord(dur - 1.3, dur - 0.2, [52, 59, 64, 67, 71], 1.3, 2000); brass(dur - 1.3, 0, 1.3, 0.9); }
  musicBus.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
