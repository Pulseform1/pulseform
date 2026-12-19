// LAST WAVE: a heroic little fantasy march in D minor (a plucked lute arp, a round bass, a horn lead, drums that grow),
// with the game's own sounds on top (tower-siege.html sfx: the bow's twang, the magic bolt's rising zing, the wave horn,
// the boss's entrance drone, the stomp, the elite upgrade arpeggio, the freeze sparkle, the beam hum, the big boom, the
// win and lose jingles). The hook: the boss tune at full tilt, cut dead on the freeze. The rewind: a tape squeal back.
// The build-up: the march, a pop for each tower. The boss: the game's boss tempo (138 bpm), darker. The countdown: only a
// heartbeat and a held chord. The save: the elite arpeggio, the freeze, the beam swelling into the big boom and a fanfare.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const B0 = 60 / 120;
  // Dm  Bb  C  Am  (the march) ; boss: Dm  Eb  Dm  Ab (the game's boss prog shape)
  const PROG = { march: [[50, [0, 3, 7]], [46, [0, 4, 7]], [48, [0, 4, 7]], [45, [0, 3, 7]]], boss: [[45, [0, 3, 7]], [46, [0, 3, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]]] };
  const chordAt = (t, bb) => Math.floor(Math.max(0, t) / (bb * 4)) % 4;
  const lute = (t, m, g = 1) => { tone(ctx, music, { t, dur: 0.3, freq: mtof(m), type: "triangle", gain: 0.05 * g, attack: 0.002, release: 0.26 }); tone(ctx, music, { t, dur: 0.1, freq: mtof(m + 12), type: "sine", gain: 0.015 * g, attack: 0.001, release: 0.08 }); };
  const arp = (t0, t1, g = 1, bb = B0, P = PROG.march) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.04; t += bb / 2, i++) { const [r, q] = P[chordAt(t, bb)], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; lute(t, r + 12 + q[pat], g); } };
  const bass = (t0, t1, g = 1, bb = B0, P = PROG.march) => { const st = Math.ceil(t0 / bb) * bb; for (let t = st, i = 0; t < t1 - 0.04; t += bb, i++) { const [r] = P[chordAt(t, bb)]; tone(ctx, music, { t, dur: bb * 0.7, freq: mtof(r - 12 + (i % 2 ? 7 : 0)), type: "triangle", gain: 0.12 * g, attack: 0.004, release: 0.1, cutoff: 900 }); } };
  const drums = (t0, t1, g = 1, bb = B0, roll = false) => { const st = Math.ceil(t0 / (bb / 2)) * (bb / 2); for (let t = st, i = Math.round(st / (bb / 2)); t < t1 - 0.02; t += bb / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || k === 4) kick(ctx, music, t, 0.3 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.11 * g); if (roll && k === 7) { snare(ctx, music, t + bb / 8, 0.06 * g); snare(ctx, music, t + bb / 4, 0.08 * g); } hat(ctx, music, t, (k % 2 ? 0.02 : 0.012) * g); } };
  const strings = (t0, t1, g = 1, bb = B0, P = PROG.march) => { for (let t = Math.floor(t0 / (bb * 4)) * bb * 4; t < t1; t += bb * 4) { const a = Math.max(t, t0), e = Math.min(t + bb * 4, t1); if (e - a < 0.1) continue; const [r, q] = P[chordAt(t + 0.01, bb)]; pad(ctx, music, a, e - a, q.map((x) => r + 12 + x), { gain: 0.022 * g, cutoff: 1400, attack: 0.15, release: 0.25 }); } };
  const HORN = [[62, 1], [65, 0.5], [69, 1.5], [67, 0.5], [65, 0.5], [64, 1], [62, 1], [-1, 0.5], [60, 0.5], [62, 0.5], [65, 1], [64, 0.5], [62, 1.5], [-1, 1]];
  const horn = (t0, t1, g = 1, bb = B0, tr = 0) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = HORN[i % HORN.length], len = Math.min(d * bb, t1 - t); if (m > 0) {
      tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m + tr), type: "sawtooth", gain: 0.018 * g, attack: 0.03, release: 0.1, cutoff: 1800 }); tone(ctx, music, { t, dur: len * 0.9, freq: mtof(m + tr - 12), type: "square", gain: 0.01 * g, attack: 0.03, release: 0.1, cutoff: 1200 }); } t += d * bb; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { if (t1 <= t0) return; const bb = o.bb || B0, P = o.P || PROG.march; arp(t0, t1, g, bb, P); bass(t0, t1, g, bb, P); if (o.drums !== false) drums(t0, t1, g, bb, o.roll); if (o.str) strings(t0, t1, g, bb, P); if (o.horn) horn(t0, t1, g, bb, o.tr || 0); };
  const stab = (t, g = 1, root = 50) => [0, 3, 7, 12].forEach((d, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.5, freq: mtof(root + d), type: "sawtooth", gain: 0.022 * g, cutoff: 2400, attack: 0.005, release: 0.35 }));

  // ---- the game's sounds (tower-siege.html sfx)
  const bow = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.08, gain: 0.08 * g, freq: 2500, q: 3 }); tone(ctx, sfx, { t, dur: 0.06, freq: 420, glideTo: 220, type: "triangle", gain: 0.04 * g, release: 0.05 }); };
  const thunk = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.07, freq: 260, glideTo: 120, type: "triangle", gain: 0.05 * g, release: 0.05 }); hiss(ctx, sfx, { t, dur: 0.04, gain: 0.04 * g, type: "lowpass", freq: 1200 }); };
  const magic = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.18, freq: 880, glideTo: 1580, type: "sine", gain: 0.05 * g, release: 0.15 }); tone(ctx, sfx, { t: t + 0.03, dur: 0.14, freq: 1320, glideTo: 1720, type: "triangle", gain: 0.03 * g, release: 0.1 }); };
  const pop = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.09, freq: 300 + rnd() * 200, glideTo: 180, type: "triangle", gain: 0.06 * g, release: 0.07 }); hiss(ctx, sfx, { t, dur: 0.12, gain: 0.04 * g, freq: 2000, freqTo: 500, q: 0.8 }); };
  const coin = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.08, freq: 1320, type: "square", gain: 0.022 * g, release: 0.06 }); tone(ctx, sfx, { t: t + 0.07, dur: 0.15, freq: 1760, type: "square", gain: 0.022 * g, release: 0.12 }); };
  const build = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 200, glideTo: 520, type: "sine", gain: 0.1 * g, release: 0.15 }); hiss(ctx, sfx, { t, dur: 0.2, gain: 0.05 * g, type: "lowpass", freq: 900 }); [392, 523, 659].forEach((f, i) => tone(ctx, sfx, { t: t + 0.08 + i * 0.06, dur: 0.14, freq: f, type: "triangle", gain: 0.05 * g, release: 0.12 })); };
  const wavehorn = (t, g = 1) => [196, 262, 330].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.02, dur: 0.7, freq: f, type: "sawtooth", gain: 0.04 * g, attack: 0.03, release: 0.25, cutoff: 1800 }));
  const stomp = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.5, gain: 0.2 * g, type: "lowpass", freq: 250 }); tone(ctx, sfx, { t, dur: 0.5, freq: 60, glideTo: 35, type: "sine", gain: 0.3 * g, release: 0.4 }); };
  const step = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 70, glideTo: 40, type: "sine", gain: 0.16 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.2, gain: 0.06 * g, type: "lowpass", freq: 300 }); };
  const bossIn = (t) => { tone(ctx, sfx, { t, dur: 2, freq: 55, type: "sawtooth", gain: 0.07, attack: 0.05, release: 0.8, cutoff: 600 }); tone(ctx, sfx, { t, dur: 2, freq: 82, type: "sawtooth", gain: 0.05, attack: 0.05, release: 0.8, cutoff: 600 }); hiss(ctx, sfx, { t, dur: 1.5, gain: 0.1, type: "lowpass", freq: 300, release: 0.8 }); };
  const elite = (t) => [392, 523, 659, 784, 1047].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.07, dur: 0.25, freq: f, type: "square", gain: 0.035, release: 0.2, cutoff: 3000 }));
  const freeze = (t) => { hiss(ctx, sfx, { t, dur: 0.6, gain: 0.08, type: "highpass", freq: 7000, release: 0.4 }); [1568, 2093, 2637].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.05, dur: 0.5, freq: f, type: "sine", gain: 0.04, release: 0.45 })); tone(ctx, sfx, { t, dur: 0.9, freq: 900, glideTo: 300, type: "triangle", gain: 0.03, release: 0.6 }); };
  const hum = (t, d, g = 1) => { tone(ctx, sfx, { t, dur: d, freq: 220, glideTo: 330, type: "sawtooth", gain: 0.03 * g, attack: 0.3, release: 0.2, cutoff: 900, cutoffTo: 2400 }); tone(ctx, sfx, { t, dur: d, freq: 520, glideTo: 780, type: "sine", gain: 0.025 * g, attack: 0.2, release: 0.2 }); };
  const bigBoom = (t) => { hiss(ctx, sfx, { t, dur: 1.2, gain: 0.25, type: "lowpass", freq: 400, release: 1 }); tone(ctx, sfx, { t, dur: 1, freq: 55, glideTo: 30, type: "sine", gain: 0.3, release: 0.9 }); };
  const win = (t) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.12, dur: 0.3, freq: f, type: "triangle", gain: 0.06, release: 0.25 }));
  const lose = (t) => [392, 311, 262, 196].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.2, dur: 0.45, freq: f, type: "sawtooth", gain: 0.05, release: 0.35, cutoff: 1800 }));
  const leak = (t) => { tone(ctx, sfx, { t, dur: 0.2, freq: 330, glideTo: 260, type: "square", gain: 0.05, release: 0.15 }); tone(ctx, sfx, { t: t + 0.12, dur: 0.3, freq: 220, glideTo: 180, type: "square", gain: 0.05, release: 0.25 }); };
  const blip = (t, f = 880) => { tone(ctx, sfx, { t, dur: 0.09, freq: f, type: "square", gain: 0.03, release: 0.05 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.12, freq: f * 1.5, type: "square", gain: 0.03, release: 0.08 }); };
  const fanfare = (t, g = 1) => [[0, 0.15], [4, 0.15], [7, 0.15], [12, 0.6]].forEach(([d, l], i) => { const tt = t + [0, 0.13, 0.26, 0.39][i]; tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(74 + d), type: "square", gain: 0.035 * g, cutoff: 3000, release: 0.2 }); tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(62 + d), type: "sawtooth", gain: 0.022 * g, cutoff: 2000, release: 0.2 }); });
  const BB = 60 / 138;

  // ===== hook: the boss tune, steps, bows; everything cuts on the freeze (a held low chord and an impact)
  { const s = S("hook"), fz = wordT("h1", /^gate/i, 0.85) - 0.1; band(s.t0, fz, 1, { bb: BB, P: PROG.boss, str: true }); stab(s.t0 + 0.03, 1.2, 45);
    for (let t = s.t0 + 0.3; t < fz; t += 1.2) step(t, 0.9); for (let t = s.t0 + 0.15; t < fz; t += 0.28 + rnd() * 0.2) bow(t, 0.7);
    impact(ctx, big, fz, 0.5); pad(ctx, music, fz, s.t1 - fz, [38, 45, 50, 53], { gain: 0.035, cutoff: 800, attack: 0.05, release: 0.3 }); }
  // ===== rewind: a tape squeal running backwards
  { const s = S("rewind"); for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: s.t0 + i * 0.12, dur: s.dur - i * 0.12, freq: 1200 - i * 200, glideTo: 180, type: "sawtooth", gain: 0.02, cutoff: 3000, release: 0.1 }); whoosh(ctx, sfx, s.t0, s.dur, 0.2); for (let t = s.t0; t < s.t1 - 0.1; t += 0.09) pop(t, 0.3); }
  // ===== intro: the march starts (lute + bass), the logo stab, goblin feet
  { const s = S("intro"); arp(s.t0, s.t1, 0.9); bass(s.t0, s.t1, 0.8); strings(s.t0, s.t1, 0.8); stab(s.t0 + 0.15, 1.2); wavehorn(s.t0 + 0.2, 0.7); }
  // ===== heroic: the band (no drums yet) and a low heart thump on "one heart"
  { const s = S("heroic"); arp(s.t0, s.t1, 0.9); bass(s.t0, s.t1, 0.8); strings(s.t0, s.t1, 0.9); const w1 = wordT("s2", /^heroic/i); whoosh(ctx, sfx, w1 - 0.3, 0.35, 0.12); impact(ctx, big, w1, 0.2); heartbeat(ctx, sfx, wordT("s2", /^one/i) + 0.05, 0.45); }
  // ===== chat: the band thins, three chat blips
  { const s = S("chat"); arp(s.t0, s.t1, 0.6); bass(s.t0, s.t1, 0.5); [0.05, 0.4, 0.75].forEach((x, i) => blip(s.t0 + x, [880, 990, 1100][i])); }
  // ===== build: drums in, the wave horn; a build pop for each tower; bows and coins
  { const s = S("build"), wa = wordT("s4", /^archer/i), wb = wordT("s4", /^barrack/i); band(s.t0, s.t1, 0.9, { str: true }); wavehorn(s.t0 + 0.05);
    build(wa - 0.05); build(wb - 0.05); [0.8, 1.5, 2.2].forEach((d) => { bow(wa + d - 0.42); thunk(wa + d); coin(wa + d + 0.05, 0.6); });
    for (let t = wb + 0.7; t < s.t1; t += 0.35) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.04, type: "highpass", freq: 4000 }); }
  // ===== bats: flapping, then a run of bows and pops
  { const s = S("bats"), wh = wordT("s5", /^archer/i); band(s.t0, s.t1, 0.95, { horn: true }); for (let t = s.t0; t < wh; t += 0.09) hiss(ctx, sfx, { t, dur: 0.05, gain: 0.03, type: "lowpass", freq: 700 });
    [-0.3, 0.15, 0.55, 0.95, 1.3].forEach((d) => { bow(wh + d - 0.42); pop(wh + d); coin(wh + d + 0.05, 0.5); }); }
  // ===== mage: the brutes' heavy steps, the mage tower builds, zings
  { const s = S("mage"), wm = wordT("s6", /^mage/i), wi = wordT("s6", /^magic/i); band(s.t0, s.t1, 1, { horn: true, str: true }); for (let t = s.t0 + 0.2; t < wi + 1; t += 0.55) step(t, 0.5); build(wm - 0.05);
    for (let k = 0; k < 8; k++) magic(wm + 0.55 + Math.floor(k / 2) * 0.45 + (k % 2) * 0.2); [0.3, 1.0].forEach((d) => { pop(wi + d, 1.3); coin(wi + d + 0.05); }); }
  // ===== early: the march, faster and fuller; a click + coin for every skull tap, a pop per new tower; then it holds
  { const s = S("early"), wsv = wordT("s7", /^saving/i); band(s.t0, wsv, 1, { horn: true, str: true, roll: true }); const n = 7, step0 = (wsv - s.t0 - 0.45) / 6;
    for (let i = 0; i < n; i++) { const t = s.t0 + 0.25 + i * step0; if (t > wsv - 0.2) break; click(ctx, sfx, t, 0.3); coin(t + 0.06); if (i) build(t + 0.12, 0.6); }
    pad(ctx, music, wsv, s.t1 - wsv, [50, 57, 62, 65], { gain: 0.03, cutoff: 1600, attack: 0.1, release: 0.3 }); chime(ctx, sfx, wsv + 0.05, 0.05); }
  // ===== boss: the entrance drone, ground thuds, the boss tune
  { const s = S("boss"), wo = wordT("s8", /^ogre/i); bossIn(s.t0 + 0.05); for (let t = s.t0 + 0.4; t < s.t1; t += 1.0) step(t, 1.2); impact(ctx, big, wo, 0.5); band(wo, s.t1, 1, { bb: BB, P: PROG.boss, str: true }); stab(wo, 1.3, 45); }
  // ===== stomp: the boss tune; THE stomp (impact, ring), dizzy little warbles; arrows clinking off
  { const s = S("stomp"), st = wordT("s9", /^stomp/i); band(s.t0, s.t1, 1, { bb: BB, P: PROG.boss, str: true, horn: true, tr: -5 }); stomp(st); impact(ctx, big, st, 0.5);
    for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: st + 0.3 + i * 0.12, dur: 0.6, freq: 900 + i * 150, glideTo: 700, type: "sine", gain: 0.025, release: 0.3 }); for (let t = s.t0 + 0.1; t < s.t1; t += 0.25) bow(t, 0.4); }
  // ===== gate: everything drops out: a heartbeat, a held minor chord, each count a deep thud
  { const s = S("gate"); pad(ctx, music, s.t0, s.dur, [38, 45, 50, 53, 57], { gain: 0.03, cutoff: 900, attack: 0.2, release: 0.3 }); for (let t = s.t0 + 0.1; t < s.t1; t += 0.75) heartbeat(ctx, sfx, t, 0.5);
    [/^three/i, /^two/i, /^one/i].forEach((re) => step(wordT("s10", re), 1.6)); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6, 0.05); }
  // ===== save: a click, the elite arpeggio, a whoosh into the drums coming back
  { const s = S("save"), tp = wordT("s11", /^saved/i), wa = wordT("s11", /^arcane/i), up = Math.min(tp + 0.35, wa - 0.35); pad(ctx, music, s.t0, s.dur, [38, 45, 50, 53], { gain: 0.025, cutoff: 1100, attack: 0.1, release: 0.2 });
    for (let t = s.t0; t < s.t1; t += BB / 2) hat(ctx, music, t, 0.02); click(ctx, sfx, tp - 0.1, 0.4); coin(up); elite(up + 0.05); impact(ctx, big, wa, 0.3); stab(wa, 1.2); riser(ctx, music, wa, s.t1 - wa, 0.06); }
  // ===== freeze: the freeze burst, then the beam humming louder and louder over a building drum roll
  { const s = S("freeze"), fn = wordT("s12", /^nova/i) - 0.1, bm = wordT("s12", /^beam/i) - 0.2; freeze(fn); impact(ctx, big, fn, 0.3); pad(ctx, music, s.t0, s.dur, [38, 45, 50, 53], { gain: 0.03, cutoff: 1200, attack: 0.05, release: 0.2 });
    hum(bm, s.t1 - bm, 1.2); riser(ctx, music, bm, s.t1 - bm, 0.09); for (let t = bm; t < s.t1; t += Math.max(0.06, 0.25 - (t - bm) * 0.06)) snare(ctx, music, t, 0.05 + (t - bm) * 0.02); }
  // ===== win: the big boom, coins, the win jingle, the march in major-ish glory
  { const s = S("win"); bigBoom(s.t0); impact(ctx, big, s.t0, 0.7); win(s.t0 + 0.15); fanfare(s.t0 + 0.2, 1.2); for (let t = s.t0 + 0.2; t < s.t0 + 1.4; t += 0.07 + rnd() * 0.06) coin(t, 0.5); band(s.t0 + 0.6, s.t1, 1.05, { horn: true, str: true }); }
  // ===== mango: the march, light; the goblin's feet; the leak, the lose jingle, a blip for the reply
  { const s = S("mango"), s15 = line("s15").t, wg = wordT("s15", /^goblin/i), inT = wg + 0.15; arp(s.t0, s15, 0.7); bass(s.t0, s15, 0.6);
    for (let t = s15 + 0.1; t < inT; t += 0.2) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.04, type: "lowpass", freq: 900 }); leak(inT); lose(inT + 0.25); blip(inT + 0.7 + (s.t0 - s.t0), 1100); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.85, { horn: true }); stab(s.t0 + 0.05, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
