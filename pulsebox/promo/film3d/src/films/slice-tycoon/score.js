// SLICE TYCOON: a bouncy tycoon cue at 124 bpm in C major (a plucky marimba-ish arp, a round bass, light drums, a whistly
// lead), with the game on top: the tap pop (the game's: a sine pop at 220-280 Hz sliding up, a short click of noise),
// coin clinks, the build pop when something new appears, the upgrade chime, the golden topping's shimmer, the party
// (everything doubles up, coins pour), the milestone fanfare. The franchise: the band stops dead on the button; every
// building poofs (whooshes and thumps), a sad little slide for "gone", the chat's question-mark blips; four star chimes,
// then the theme comes back faster and brighter for the regrow, a rocket roar and the big finish.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  let BPM = 124, b = 60 / BPM;
  // C  Am  F  G
  const ROOT = [48, 45, 41, 43], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t, bb) => Math.floor(Math.max(0, t) / (bb * 4)) % 4;
  const mar = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.18 }); tone(ctx, music, { t, dur: 0.08, freq: mtof(m + 12), type: "sine", gain: 0.018 * g, attack: 0.001, release: 0.06 }); };
  const arp = (t0, t1, g = 1, bb = b) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.04; t += bb / 2, i++) { const c = chordAt(t, bb), q = QUAL[c], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; mar(t, ROOT[c] + 24 + q[pat], g); } };
  const bass = (t0, t1, g = 1, bb = b) => { const st = Math.ceil(t0 / bb) * bb; for (let t = st, i = 0; t < t1 - 0.04; t += bb, i++) { const c = chordAt(t, bb); tone(ctx, music, { t, dur: bb * 0.7, freq: mtof(ROOT[c] - 12 + (i % 2 ? 7 : 0)), type: "triangle", gain: 0.11 * g, attack: 0.004, release: 0.1, cutoff: 900 }); } };
  const drums = (t0, t1, g = 1, bb = b) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.02; t += bb / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) clap(ctx, music, t, 0.1 * g); hat(ctx, music, t, (k % 2 ? 0.022 : 0.012) * g); } };
  const LEAD = [[72, 1], [76, 0.5], [79, 1], [76, 0.5], [77, 1], [74, 1], [76, 0.5], [72, 0.5], [74, 1.5], [-1, 0.5], [79, 0.5], [81, 0.5], [79, 1], [76, 1], [72, 1.5], [-1, 0.5]];
  const lead = (t0, t1, g = 1, bb = b) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * bb, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "square", gain: 0.014 * g, attack: 0.01, release: 0.08, cutoff: 2600, vibrato: 5, vibratoDepth: 5 });
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m + 12), type: "sine", gain: 0.012 * g, attack: 0.02, release: 0.08 }); } t += d * bb; i++; } };
  const band = (t0, t1, g = 1, tune = true, bb = b) => { if (t1 <= t0) return; arp(t0, t1, g, bb); bass(t0, t1, g, bb); drums(t0, t1, g, bb); if (tune) lead(t0, t1, g, bb); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.45, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 2600, attack: 0.005, release: 0.3 }));

  // ---- the game's sounds
  const tap = (t, g = 1) => { const f = 220 + rnd() * 60; tone(ctx, sfx, { t, dur: 0.12, freq: f, glideTo: f + 260, type: "sine", gain: 0.14 * g, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.05, gain: 0.05 * g, freq: 1600, q: 2 }); };
  const coin = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.08, freq: 1568, type: "square", gain: 0.025 * g, release: 0.06 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.22, freq: 2093, type: "square", gain: 0.025 * g, release: 0.2 }); };
  const pop = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 300, glideTo: 900, type: "sine", gain: 0.1 * g, release: 0.15 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.3, freq: 600, glideTo: 450, type: "triangle", gain: 0.05 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.04 * g, freq: 3000, q: 1 }); };
  const newb = (t, g = 1) => { [0, 4, 7, 12].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.06, dur: 0.3, freq: mtof(76 + d), type: "triangle", gain: 0.05 * g, release: 0.25 })); pop(t, g); };
  const upg = (t) => { [0, 7, 12, 16, 19].forEach((d, i) => tone(ctx, sfx, { t: t + i * 0.05, dur: 0.35, freq: mtof(72 + d), type: "sine", gain: 0.05, release: 0.3 })); };
  const shimmer = (t0, d, g = 1) => { for (let t = t0; t < t0 + d; t += 0.08 + rnd() * 0.06) tone(ctx, sfx, { t, dur: 0.25, freq: mtof(88 + Math.floor(rnd() * 12)), type: "sine", gain: 0.018 * g, release: 0.22 }); };
  const fanfare = (t) => { [[0, 0.15], [4, 0.15], [7, 0.15], [12, 0.5]].forEach(([d, l], i) => { const tt = t + [0, 0.13, 0.26, 0.39][i]; tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(72 + d), type: "square", gain: 0.035, cutoff: 3000, release: 0.2 }); tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(60 + d), type: "sawtooth", gain: 0.02, cutoff: 2000, release: 0.2 }); }); };
  const thump = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.3, freq: 110, glideTo: 45, type: "sine", gain: 0.2 * g, release: 0.25 }); hiss(ctx, sfx, { t, dur: 0.35, gain: 0.06 * g, type: "lowpass", freq: 900, release: 0.3 }); };
  const poofS = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.4, gain: 0.08 * g, freq: 2400, freqTo: 600, q: 0.8, release: 0.3 }); thump(t + 0.02, 0.6 * g); };
  const blip = (t, f = 880) => { tone(ctx, sfx, { t, dur: 0.09, freq: f, type: "square", gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.12, freq: f * 1.5, type: "square", gain: 0.03, release: 0.08 }); };
  const sadSlide = (t) => [67, 66, 65, 64].forEach((m, i) => tone(ctx, music, { t: t + i * 0.28, dur: i === 3 ? 0.9 : 0.26, freq: mtof(m - 12), glideTo: i === 3 ? mtof(m - 13) : 0, type: "sawtooth", gain: 0.04, cutoff: 1200, attack: 0.02, release: 0.15, vibrato: i === 3 ? 5 : 0, vibratoDepth: 12 }));
  const roar = (t, d) => { hiss(ctx, sfx, { t, dur: d, gain: 0.1, type: "lowpass", freq: 500, attack: 0.3, release: 0.5 }); tone(ctx, sfx, { t, dur: d, freq: 50, glideTo: 70, type: "sawtooth", gain: 0.05, cutoff: 300, attack: 0.3, release: 0.4 }); };

  // ===== hook: the theme at full tilt over the empire, coins chinking
  { const s = S("hook"); band(s.t0, s.t1, 1); stab(s.t0 + 0.05, 1.2); for (let t = s.t0 + 0.1; t < s.t1; t += 0.11 + rnd() * 0.12) coin(t, 0.5); }
  // ===== smash cut: silence but for a single plucked note and the wind; a little pop on "one"
  { const s = S("start"); impact(ctx, big, s.t0, 0.25); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.02, type: "lowpass", freq: 600, attack: 0.2 }); const o = wordT("h2", /^one/i); mar(o, 72, 1.4); mar(o + 0.25, 79, 1.2); }
  // ===== tap: the band starts small (arp + bass), the taps on top
  const tapTimes = (s, t1w) => { const out = []; for (let t = t1w; t < s.dur - 0.25; t += 0.4) out.push(t); return out; };
  { const s = S("tap"), t1w = wordT("s1", /^tap/i) - s.t0 ; arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7);
    for (const t of tapTimes(s, t1w)) { tap(s.t0 + t); coin(s.t0 + t + 0.04, 0.6); } }
  // ===== build: drums join; the stand and the cottage pop
  { const s = S("build"); band(s.t0, s.t1, 0.85, false); newb(line("s3").t + 0.25); newb(wordT("s4", /^grandma/i) - 0.15); const ev = wordT("s3", /^even/i);
    for (let t = s.t0 + 0.1; t < ev - 0.2; t += 0.4) tap(t, 0.8); for (let t = ev; t < s.t1; t += 0.8) coin(t, 0.5); }
  // ===== upgrade: the chime and running feet
  { const s = S("upgrade"), bs = wordT("s5", /^better/i); band(s.t0, s.t1, 0.85); click(ctx, sfx, bs - 0.05, 0.3); upg(bs + 0.2); for (let t = bs + 0.3; t < s.t1; t += 0.09) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.03, type: "lowpass", freq: 800 }); }
  // ===== grow: a pop for each new thing, a scooter horn
  { const s = S("grow"); band(s.t0, s.t1, 0.95); [[/^brick/i, 0], [/^brick/i, 0.35], [/^scoot/i, 0], [/^scoot/i, 0.25], [/^pizzeria/i, 0]].forEach(([re, d]) => pop(wordT("s6", re) + d)); newb(wordT("s6", /^pizzeria/i));
    tone(ctx, sfx, { t: wordT("s6", /^scoot/i) + 0.3, dur: 0.12, freq: 700, type: "square", gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: wordT("s6", /^scoot/i) + 0.45, dur: 0.18, freq: 700, type: "square", gain: 0.03, release: 0.08 }); }
  // ===== golden: the band thins to a held chord, the topping shimmers in
  { const s = S("golden"); arp(s.t0, s.t1, 0.5); pad(ctx, music, s.t0, s.dur, [60, 67, 72, 76], { gain: 0.03, cutoff: 2400, attack: 0.3, release: 0.3 }); shimmer(s.t0, s.dur, 1.2); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6, 0.05); }
  // ===== party: grab (the game's golden sound), then everything: the band, a cascade of coins
  { const s = S("party"), g0 = s.t0 + 0.25; [0, 4, 7, 12, 16, 19, 24].forEach((d, i) => tone(ctx, sfx, { t: g0 + i * 0.04, dur: 0.4, freq: mtof(72 + d), type: "sine", gain: 0.05, release: 0.35 })); impact(ctx, big, g0, 0.3); stab(g0, 1.3);
    band(g0, s.t1, 1.1); for (let t = g0 + 0.1; t < s.t1; t += 0.05 + rnd() * 0.06) coin(t, 0.35 + rnd() * 0.3); whoosh(ctx, sfx, s.t0, 0.4, 0.2); }
  // ===== empire: a pop per building, the milestone fanfare on "trillion"
  { const s = S("empire"), wo = wordT("s9", /^trillion/i); band(s.t0, s.t1, 1.05); [[/^factor/i, 0], [/^factor/i, 0.4], [/^tower/i, 0], [/^blimp/i, 0]].forEach(([re, d]) => pop(wordT("s9", re) + d, 1.1)); riser(ctx, music, s.t0 + s.dur * 0.3, wo - s.t0 - s.dur * 0.3, 0.05);
    fanfare(wo); impact(ctx, big, wo, 0.3); for (let t = wo; t < s.t1; t += 0.06 + rnd() * 0.05) coin(t, 0.4); }
  // ===== tab: the band drops to the bass and a ticking hat; the panel whooshes up
  { const s = S("tab"); bass(s.t0, s.t1, 0.7); for (let t = s.t0; t < s.t1; t += b / 2) hat(ctx, music, t, 0.02); whoosh(ctx, sfx, s.t0, 0.35, 0.15); pad(ctx, music, s.t0, s.dur, [57, 60, 64], { gain: 0.025, cutoff: 1400, attack: 0.3, release: 0.2 }); }
  // ===== reset: click; silence; then everything poofs (the camera shakes), the counter crashes, a sad slide on "gone"
  { const s = S("reset"), pr = s.t0 + 0.45, go = s.t0 + 0.75, w2 = wordT("s12", /^coin/i), w3 = wordT("s12", /^gone/i); click(ctx, sfx, pr, 0.4); blip(pr + 0.05, 660);
    impact(ctx, big, go, 0.6); whoosh(ctx, sfx, go - 0.2, 0.5, 0.25); const n = 18; for (let i = 0; i < n; i++) poofS(go + i * (w2 - go) / n + rnd() * 0.03, 0.8);
    for (let i = 0; i < 10; i++) tone(ctx, sfx, { t: w2 + i * 0.05, dur: 0.06, freq: 1600 - i * 120, type: "square", gain: 0.025, release: 0.04 }); sadSlide(w3 - 0.05); }
  // ===== chat: question blips for each bubble, a held minor chord
  { const s = S("chat"); pad(ctx, music, s.t0, s.dur, [57, 60, 64], { gain: 0.02, cutoff: 1000, attack: 0.2, release: 0.3 }); [0.05, 0.4, 0.75].forEach((x, i) => blip(s.t0 + x, [880, 990, 1100][i])); }
  // ===== stars: four star chimes, then the theme starts climbing back in
  { const s = S("stars"), fs = wordT("s14", /^four/i), s15 = line("s15").t, fo = wordT("s15", /^forever/i); for (let i = 0; i < 4; i++) chime(ctx, sfx, fs - 0.4 + i * 0.12, 0.06); impact(ctx, big, fs, 0.25); fanfare(fs + 0.1);
    for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s15 + 0.1 + i * 0.22, dur: 0.3, freq: mtof(79 + i * 2), type: "triangle", gain: 0.05, release: 0.25 }); arp(s.t0, s.t1, 0.7); bass(fs, s.t1, 0.7); stab(fo, 1.2); riser(ctx, music, fo - 0.6, s.t1 - fo + 0.6, 0.06); }
  // ===== regrow: the theme, faster (150 bpm) and bigger; pops ticking by; the rocket on "five"
  { const s = S("regrow"), bb = 60 / 150, w5 = wordT("s17", /^five/i); band(s.t0, s.t1, 1.15, true, bb); for (let t = s.t0 + 0.2; t < s.t1 - 0.3; t += 0.11) pop(t, 0.35);
    [/^one/i, /^two/i, /^five/i].forEach((re) => { const t = wordT("s17", re); stab(t, 1.2); coin(t, 1); }); roar(w5, s.t1 - w5 + 1); impact(ctx, big, w5, 0.5); fanfare(w5 + 0.1); }
  // ===== end: a soft "uh oh" on the question, then the theme, happy and light
  { const s = S("end"), s19 = line("s19").t; pad(ctx, music, s.t0, s19 - s.t0, [57, 62, 65], { gain: 0.025, cutoff: 1400, attack: 0.1, release: 0.2 }); blip(s.t0 + 0.6, 990);
    band(s19 - 0.05, s.t1, 0.9); stab(s19, 1); blip(s19 + 0.55, 1320); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.85); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
