// PET LAB: a bouncy backyard cue at 118 bpm in F major (a plucky toy-piano arp, a round bass, light drums, a whistly
// lead), with the game's own sounds on top (merge-monsters.html sfx, lines 1316-1328): the merge (a low sine thump and a
// rising triangle arp that climbs a step with every merge in a row, so a chain goes up and up), the hatch (a crack of
// noise, a square blip, a triangle ping), the buy blip, the "nope" buzz, the NEW MONSTER fanfare (a square arp over a
// triangle bass). The panic: the band stops dead on "full", a low pulse and the buzz. The idea: a ding. The chain: the
// band comes back doubled, every merge a step higher, then a big impact, the fanfare and the theme at full tilt.
import { mtof, rnd, tone, hiss, pad, kick, clap, hat, impact, whoosh, riser, chime, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const b = 60 / 118;
  // F  Dm  Bb  C
  const ROOT = [53, 50, 46, 48], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t, bb) => Math.floor(Math.max(0, t) / (bb * 4)) % 4;
  const pluck = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.2, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.16 }); tone(ctx, music, { t, dur: 0.07, freq: mtof(m + 12), type: "sine", gain: 0.02 * g, attack: 0.001, release: 0.05 }); };
  const arp = (t0, t1, g = 1, bb = b) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.04; t += bb / 2, i++) { const c = chordAt(t, bb), q = QUAL[c], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; pluck(t, ROOT[c] + 24 + q[pat], g); } };
  const bass = (t0, t1, g = 1, bb = b) => { const st = Math.ceil(t0 / bb) * bb; for (let t = st, i = 0; t < t1 - 0.04; t += bb, i++) { const c = chordAt(t, bb); tone(ctx, music, { t, dur: bb * 0.7, freq: mtof(ROOT[c] - 12 + (i % 2 ? 7 : 0)), type: "triangle", gain: 0.11 * g, attack: 0.004, release: 0.1, cutoff: 900 }); } };
  const drums = (t0, t1, g = 1, bb = b) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.02; t += bb / 2, i++) { const k = i % 8;
      if (k === 0 || k === 4) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) clap(ctx, music, t, 0.1 * g); hat(ctx, music, t, (k % 2 ? 0.022 : 0.012) * g); } };
  const LEAD = [[77, 1], [81, 0.5], [84, 1], [81, 0.5], [82, 1], [79, 1], [81, 0.5], [77, 0.5], [79, 1.5], [-1, 0.5], [84, 0.5], [86, 0.5], [84, 1], [81, 1], [77, 1.5], [-1, 0.5]];
  const lead = (t0, t1, g = 1, bb = b) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = LEAD[i % LEAD.length], len = Math.min(d * bb, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m - 12), type: "square", gain: 0.013 * g, attack: 0.01, release: 0.08, cutoff: 2600 });
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "sine", gain: 0.012 * g, attack: 0.02, release: 0.08 }); } t += d * bb; i++; } };
  const band = (t0, t1, g = 1, tune = true, bb = b) => { if (t1 <= t0) return; arp(t0, t1, g, bb); bass(t0, t1, g, bb); drums(t0, t1, g, bb); if (tune) lead(t0, t1, g, bb); };
  const stab = (t, g = 1) => [65, 69, 72, 77].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.45, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 2600, attack: 0.005, release: 0.3 }));

  // ---- the game's sounds
  let mN = 0, mT = -9;
  const merge = (t, lvl = 1, g = 1) => { mN = t - mT < 2 ? Math.min(mN + 1, 8) : 0; mT = t; const f = 392 * Math.pow(2, (mN + lvl * 2) / 12);
    tone(ctx, sfx, { t, dur: 0.14, freq: f * 0.5, type: "sine", gain: 0.2 * g, release: 0.1 }); [1, 1.25, 1.5, 2].forEach((k, i) => tone(ctx, sfx, { t: t + i * 0.045, dur: 0.22, freq: f * k, type: "triangle", gain: 0.07 * g, release: 0.18 }));
    hiss(ctx, sfx, { t, dur: 0.25, gain: 0.05 * g, type: "highpass", freq: 5000 }); };
  const hatchS = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.08, gain: 0.12 * g, freq: 2500, q: 3 }); tone(ctx, sfx, { t, dur: 0.1, freq: 660, glideTo: 400, type: "square", gain: 0.035 * g, release: 0.06 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.16, freq: 990, type: "triangle", gain: 0.05 * g, release: 0.12 }); };
  const buy = (t) => { tone(ctx, sfx, { t, dur: 0.07, freq: 880, type: "square", gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.16, freq: 1320, type: "square", gain: 0.03, release: 0.12 }); };
  const nope = (t) => tone(ctx, sfx, { t, dur: 0.16, freq: 170, glideTo: 120, type: "square", gain: 0.05, release: 0.1 });
  const newmon = (t) => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.09, dur: 0.35, freq: f, type: "square", gain: 0.028, release: 0.3, cutoff: 4000 })); tone(ctx, sfx, { t, dur: 0.9, freq: 131, type: "triangle", gain: 0.12, release: 0.5 }); hiss(ctx, sfx, { t, dur: 1.0, gain: 0.04, freq: 400, freqTo: 6000, q: 2 }); };
  const coin = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: 1568, type: "square", gain: 0.022 * g, release: 0.05 }); tone(ctx, sfx, { t: t + 0.06, dur: 0.18, freq: 2093, type: "square", gain: 0.022 * g, release: 0.15 }); };
  const fall = (t) => { tone(ctx, sfx, { t, dur: 0.3, freq: 1400, glideTo: 500, type: "sine", gain: 0.03, release: 0.1 }); tone(ctx, sfx, { t: t + 0.32, dur: 0.12, freq: 140, glideTo: 70, type: "sine", gain: 0.12, release: 0.1 }); };
  const blip = (t, f = 880) => { tone(ctx, sfx, { t, dur: 0.09, freq: f, type: "square", gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.12, freq: f * 1.5, type: "square", gain: 0.03, release: 0.08 }); };
  const fanfare = (t) => { [[0, 0.15], [4, 0.15], [7, 0.15], [12, 0.5]].forEach(([d, l], i) => { const tt = t + [0, 0.13, 0.26, 0.39][i]; tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(77 + d), type: "square", gain: 0.032, cutoff: 3000, release: 0.2 }); tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(65 + d), type: "sawtooth", gain: 0.02, cutoff: 2000, release: 0.2 }); }); };
  const wb = (id, re, f) => wordT(id, re, f);

  // ===== hook: the theme at full tilt, flames crackling, a stab; the friends' blips
  { const s = S("hook"); band(s.t0, s.t1, 1); stab(s.t0 + 0.05, 1.2); for (let t = s.t0; t < s.t1; t += 0.05 + rnd() * 0.06) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.015, freq: 3000 + rnd() * 3000, q: 2 }); blip(s.t0 + 0.4, 990); blip(s.t0 + 0.95, 1100); }
  // ===== smash cut: quiet; two little pops on "tiny"
  { const s = S("start"), tp = wb("h2", /^tiny/i, 0.7); impact(ctx, big, s.t0, 0.25); pad(ctx, music, s.t0, s.dur, [65, 69, 72], { gain: 0.02, cutoff: 1600, attack: 0.2, release: 0.3 }); pluck(tp, 77, 1.4); pluck(tp + 0.22, 81, 1.4); }
  // ===== the first merge: the band starts small; the drag whoosh, the merge, the NEW MONSTER fanfare
  { const s = S("merge1"), on = wb("s1", /^onto/i, 0.7), mg = wb("s2", /^merge/i, 0.4); arp(s.t0, s.t1, 0.8); bass(s.t0, s.t1, 0.7); whoosh(ctx, sfx, on - 0.1, mg - on + 0.1, 0.12); merge(mg, 1); newmon(mg + 0.05); }
  // ===== eggs: drums join; buy, fall, hatch for each; coin tinks
  { const s = S("eggs"), ce = wb("s3", /^eggs/i, 0.8), ba = wb("s4", /^baby/i, 0.6); band(s.t0, s.t1, 0.85, false);
    [ce - 0.15, ce + 0.7, ba - 0.55].forEach((t) => { click(ctx, sfx, t, 0.25); buy(t); fall(t + 0.08); hatchS(t + 0.83); }); for (let j = 0; j < 8; j++) coin(s.t0 + 0.2 + j * 0.62, 0.5); }
  // ===== climb: the theme; merges stepping up
  { const s = S("climb"), wc = wb("s5", /^cinderhound/i, 0.35), wz = wb("s5", /^blazewolf/i, 0.85); band(s.t0, s.t1, 0.95); merge(wc - 0.05, 2); merge(wc + 0.07, 2); merge(wz, 3); stab(wz, 1.1); fanfare(wz + 0.05); }
  // ===== drips: the band, eggs dropping fast; each hatch a little higher (silly)
  { const s = S("drips"); band(s.t0, s.t1, 0.8, false); const n = 11; for (let j = 0; j < n; j++) { const t = s.t0 + 0.05 + j * (s.dur - 1.2) / n; fall(t); hatchS(t + 0.6, 0.8); tone(ctx, sfx, { t: t + 0.62, dur: 0.12, freq: mtof(72 + (j % 5) * 2), glideTo: mtof(84 + (j % 5) * 2), type: "sine", gain: 0.04, release: 0.08 }); } }
  // ===== full: the band stops dead on "full": nope, a low pulse; nope again on the button
  { const s = S("full"), fw = wb("s7", /^full/i, 0.8), eg = wb("s8", /^egg/i, 0.85); band(s.t0, fw - 0.05, 0.8, false); impact(ctx, big, fw, 0.4); nope(fw); nope(fw + 0.18);
    for (let t = fw + 0.3; t < s.t1; t += b) tone(ctx, music, { t, dur: 0.3, freq: mtof(41), type: "sine", gain: 0.12, release: 0.25 }); pad(ctx, music, fw, s.t1 - fw, [53, 56, 60], { gain: 0.025, cutoff: 900, attack: 0.2, release: 0.2 }); click(ctx, sfx, eg - 0.25, 0.3); nope(eg); }
  // ===== chat: the pulse goes on; chat blips
  { const s = S("chat"); for (let t = s.t0; t < s.t1; t += b) tone(ctx, music, { t, dur: 0.3, freq: mtof(41), type: "sine", gain: 0.1, release: 0.25 }); pad(ctx, music, s.t0, s.dur, [53, 56, 60], { gain: 0.022, cutoff: 900, attack: 0.1, release: 0.2 }); blip(s.t0 + 0.15, 880); blip(s.t0 + 0.6, 990); }
  // ===== idea: a ding, a riser
  { const s = S("idea"), bi = wb("s10", /^better/i, 0.4); chime(ctx, sfx, bi, 0.08); riser(ctx, music, s.t0, s.dur + 0.1, 0.05); pad(ctx, music, s.t0, s.dur, [53, 57, 60], { gain: 0.02, cutoff: 1400, attack: 0.2, release: 0.1 }); }
  // ===== drip merges: the band is back; merge after merge climbing; each freed pad a coin-ish blip
  { const s = S("dripmerge"), ev = wb("s11", /^every/i, 0.45), fr = wb("s11", /^frees/i, 0.7); band(s.t0, s.t1, 0.95); mT = -9;
    [0.1, 0.24, 0.38, 0.52, 0.66].forEach((d) => merge(s.t0 + d + 0.38, 1, 0.8)); merge(ev - 0.02, 2, 0.9); merge(ev + 0.13, 2, 0.9); merge(fr, 3); }
  // ===== the last egg: the band drops to a held chord and a tick-tock; the egg falls; the wobble rattles
  { const s = S("lastegg"), oe = wb("s12", /^egg/i, 0.25); pad(ctx, music, s.t0, s.dur, [53, 58, 62], { gain: 0.03, cutoff: 1400, attack: 0.1, release: 0.1 }); fall(oe - 0.3);
    for (let t = s.t0; t < s.t1; t += b / 2) tone(ctx, sfx, { t, dur: 0.04, freq: Math.round((t - s.t0) / (b / 2)) % 2 ? 1800 : 1400, type: "sine", gain: 0.03, release: 0.03 });
    riser(ctx, music, s.t0 + s.dur * 0.3, s.dur * 0.7, 0.06); for (let t = oe + 0.5; t < s.t1; t += 0.11) hiss(ctx, sfx, { t, dur: 0.03, gain: 0.03, freq: 1800, q: 2 }); }
  // ===== the chain: hatch, then four merges each a step higher; the band doubled
  { const s = S("cascade"); mT = -9; const w1 = wb("s13", /^emby/i, 0.1), ws = [wb("s13", /^emberpup/i, 0.35), wb("s13", /^cinderhound/i, 0.6), wb("s13", /^blazewolf/i, 0.85)];
    hatchS(w1 - 0.05, 1.2); impact(ctx, big, w1, 0.2); band(w1, s.t1, 1.05); ws.forEach((t, i) => { merge(t, 2 + i, 1.1); stab(t, 0.8); }); }
  // ===== SOLARFANG: a riser into the leap, the big impact, the NEW MONSTER fanfare, the theme
  { const s = S("solar"), wsf = wb("s14", /^solarfang/i, 0.15); riser(ctx, music, s.t0, wsf - s.t0, 0.08); whoosh(ctx, sfx, wsf - 0.6, 0.6, 0.2); merge(wsf, 5, 1.3); impact(ctx, big, wsf, 0.6); newmon(wsf + 0.05); fanfare(wsf + 0.1); band(wsf, s.t1, 1.15); }
  // ===== friends: the theme; two blips
  { const s = S("friends"); band(s.t0, s.t1, 1); blip(s.t0 + 0.1, 990); blip(s.t0 + 0.5, 1100); }
  // ===== stars: the band thins; a star ping for each empty star, an "uh oh" slide on "five"
  { const s = S("stars"), s17 = line("s17").t, gs = wb("s17", /^star\.?$/i, 0.5), fv = wb("s17", /^five/i, 0.85); arp(s.t0, s.t1, 0.7); bass(s.t0, s.t1, 0.6); blip(s.t0 + 0.3, 990); chime(ctx, sfx, s17, 0.05);
    for (let i = 0; i < 5; i++) tone(ctx, sfx, { t: gs - 0.1 + i * 0.12, dur: 0.3, freq: mtof(84 + i * 2), type: "triangle", gain: 0.05, release: 0.25 });
    [67, 66, 65, 64].forEach((m, i) => tone(ctx, music, { t: fv + 0.1 + i * 0.16, dur: 0.18, freq: mtof(m - 12), type: "sawtooth", gain: 0.04, cutoff: 1300, release: 0.1 })); }
  // ===== end: pops for the new rows, the theme light; the chat laughs (blips)
  { const s = S("end"), bg = wb("s18", /^bigger/i, 0.6); band(s.t0, s.t1 + 0.45, 0.9); for (let r = 0; r < 3; r++) { const t = bg - 0.2 + r * 0.3; tone(ctx, sfx, { t, dur: 0.25, freq: 300, glideTo: 900, type: "sine", gain: 0.08, release: 0.15 }); } blip(s.t0 + 0.1, 1100); blip(s.t0 + 0.9, 760); }
  // ===== end card
  { const s = S("cta"); band(s.t0 + 0.45, dur - 0.4, 0.85); stab(s.t0 + 0.5, 1); }   // (the story shot holds 0.45 s into this slot)
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
