// FULL CART: a bright, bouncy chase cue (148 bpm in D major: a slap bass, a four-on-the-floor kit with off-beat hats,
// muted guitar-ish stabs and a whistly square lead, a little "supermarket jingle" on top), with Cart Rush's own sounds
// (cart-rush.html line 3894 Qr): the collect chime (620 then 930 Hz), the alert two-tone (triangles 550 and 710 Hz,
// gliding into each other) when a guard spots her, the win arpeggio (523, 659, 784 Hz) at the checkout; plus cart
// rattle, footsteps, a register beep. The hook is a held, frozen chord; the hide drops to a tiptoe; the zip and the
// climax drive; the slow motion stretches into a riser; the end card gets a light reprise.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, clap, impact, whoosh, riser, chime, click } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const b = 60 / 148;
  // D  B-  G  A
  const ROOT = [38, 35, 31, 33], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c], n = [0, 12, q[2], 12, 0, q[1] + 12, q[2], 12][i % 8];
      tone(ctx, music, { t, dur: b * 0.42, freq: mtof(ROOT[c] + n), type: "sawtooth", gain: 0.05 * g, attack: 0.004, release: 0.06, cutoff: 700 }); } };
  const drums = (t0, t1, g = 1, full = true) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k % 2 === 0) kick(ctx, music, t, 0.3 * g); if (full && (k === 2 || k === 6)) snare(ctx, music, t, 0.12 * g); hat(ctx, music, t, (k % 2 ? 0.032 : 0.014) * g); } };
  const stabs = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = Math.round(st / b); t < t1 - 0.05; t += b, i++) { if (i % 2 === 0) continue; const c = chordAt(t);
      QUAL[c].forEach((d, j) => tone(ctx, music, { t: t + j * 0.006, dur: 0.12, freq: mtof(ROOT[c] + 24 + d), type: "square", gain: 0.012 * g, attack: 0.003, release: 0.05, cutoff: 2400 })); } };
  const JINGLE = [[74, 0.5], [78, 0.5], [81, 1], [78, 0.5], [76, 0.5], [74, 1], [-1, 0.5], [71, 0.5], [73, 0.5], [74, 0.5], [76, 1.5], [-1, 0.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = JINGLE[i % JINGLE.length], len = Math.min(d * b, t1 - t); if (m > 0) tone(ctx, music, { t, dur: len * 0.7, freq: mtof(m), type: "square", gain: 0.013 * g, attack: 0.006, release: 0.06, cutoff: 3000 }); t += d * b; i++; } };
  const band = (t0, t1, g = 1, o = {}) => { if (t1 <= t0) return; bass(t0, t1, g); drums(t0, t1, g, o.full ?? true); stabs(t0, t1, g); if (o.lead) lead(t0, t1, g); };
  const fanfare = (t) => [[0, 0.15], [4, 0.15], [7, 0.15], [12, 0.6]].forEach(([d, l], i) => { const tt = t + i * 0.12; tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(74 + d), type: "square", gain: 0.028, cutoff: 3200, release: 0.2 }); tone(ctx, music, { t: tt, dur: l + 0.2, freq: mtof(62 + d), type: "sawtooth", gain: 0.016, cutoff: 2000, release: 0.2 }); });
  const stab = (t, g = 1) => [62, 66, 69, 74].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.4, freq: mtof(m), type: "sawtooth", gain: 0.02 * g, cutoff: 2600, attack: 0.005, release: 0.25 }));

  // ---- the game's sounds (cart-rush.html line 3894: Qr("collect"), Qr("alert"), Qr("win"))
  const collect = (t) => { tone(ctx, sfx, { t, dur: 0.13, freq: 620, type: "sine", gain: 0.08, release: 0.1 }); tone(ctx, sfx, { t: t + 0.08, dur: 0.2, freq: 930, type: "sine", gain: 0.06, release: 0.15 }); };
  const alert = (t) => { tone(ctx, sfx, { t, dur: 0.15, freq: 550, glideTo: 710, type: "triangle", gain: 0.09 }); tone(ctx, sfx, { t: t + 0.17, dur: 0.17, freq: 710, glideTo: 550, type: "triangle", gain: 0.07 }); };
  const win = (t) => { tone(ctx, sfx, { t, dur: 0.3, freq: 523, type: "triangle", gain: 0.09, release: 0.2 }); tone(ctx, sfx, { t: t + 0.13, dur: 0.35, freq: 659, type: "triangle", gain: 0.07, release: 0.25 }); tone(ctx, sfx, { t: t + 0.26, dur: 0.5, freq: 784, type: "triangle", gain: 0.06, release: 0.35 }); };
  const beep = (t) => tone(ctx, sfx, { t, dur: 0.12, freq: 1760, type: "square", gain: 0.035, release: 0.05 });
  const rattle = (t0, t1, g = 1) => { for (let t = t0; t < t1; t += 0.07) hiss(ctx, sfx, { t, dur: 0.04, gain: 0.025 * g * (0.6 + 0.4 * rnd()), type: "bandpass", freq: 2400 + rnd() * 1600 }); };
  const steps = (t0, t1, dt, g = 0.05) => { for (let t = t0; t < t1; t += dt) hiss(ctx, sfx, { t, dur: 0.05, gain: g, type: "lowpass", freq: 700 }); };
  const thud = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.25, freq: 140, glideTo: 60, gain: 0.16 * g, release: 0.2 }); hiss(ctx, sfx, { t, dur: 0.1, gain: 0.05 * g, type: "lowpass", freq: 1200 }); };
  const boing = (t) => tone(ctx, sfx, { t, dur: 0.35, freq: 220, glideTo: 520, type: "sine", gain: 0.07, release: 0.15 });
  const pop = (t, f = 880) => tone(ctx, sfx, { t, dur: 0.08, freq: f, glideTo: f * 1.4, type: "triangle", gain: 0.05, release: 0.05 });
  const tape = (t0, t1) => { tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 900, glideTo: 180, type: "sawtooth", gain: 0.03, cutoff: 2200 }); hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.05, freq: 3000 }); };

  // ===== hook: frozen; a held chord, a heartbeat kick, a hit on each count
  { const s = S("hook"); pad(ctx, music, s.t0, s.dur, [62, 66, 69, 73], { gain: 0.022, cutoff: 1400, attack: 0.05, release: 0.3 }); for (let t = s.t0 + 0.1; t < s.t1 - 0.1; t += b * 2) kick(ctx, music, t, 0.28);
    impact(ctx, big, s.t0 + 0.02, 0.3); alert(s.t0 + 0.05); [/^three/i, /^one/i].forEach((re) => { const t = wordT("h1", re); stab(t - 0.03, 1); whoosh(ctx, sfx, t - 0.2, 0.25, 0.07); }); }
  // ===== intro: the rewind squeal, then the theme with the jingle; the title thump
  { const s = S("intro"), tt = wordT("s1", /^this/i) - 0.15; tape(s.t0, tt); band(tt, s.t1, 1, { lead: true }); stab(tt, 1.2); impact(ctx, big, tt, 0.25); }
  // ===== store: the theme; a hit per cut
  { const s = S("store"); band(s.t0, s.t1, 0.95, { lead: true }); [/^find/i, /^dodge/i, /^race/i].forEach((re) => { const t = wordT("s2", re) - 0.08; whoosh(ctx, sfx, t - 0.12, 0.2, 0.06); pop(t, 660); }); alert(wordT("s2", /^dodge/i)); }
  // ===== hard: the cards; a click and a sting on HARD; a pop per chip
  { const s = S("hard"), th = wordT("s3", /^hard/i); band(s.t0, s.t1, 0.85, { full: false }); click(ctx, sfx, th - 0.05, 0.3); stab(th, 1.2); impact(ctx, big, th, 0.2); [/^thirteen/i, /^three/i, /^both/i].forEach((re, i) => pop(wordT("s3", re) - 0.05, 700 + i * 160)); }
  // ===== collect / montage: the groove; the game's collect chime per item
  { const s = S("collect"), wd = wordT("s4", /^drops/i); band(s.t0, s.t1, 0.9, { full: false }); click(ctx, sfx, wordT("s4", /^press/i), 0.3); whoosh(ctx, sfx, wd - 0.1, 0.3, 0.05); collect(wd + 0.42); rattle(s.t0 + 0.1, s.t0 + 0.9, 0.7); }
  { const s = S("montage"); band(s.t0, s.t1, 1, { lead: true }); [/^headphones/i, /^rocket/i, /^yellow/i].forEach((re) => { const t = wordT("s5", re) - 0.18; whoosh(ctx, sfx, t, 0.2, 0.05); collect(t + 0.42); }); const tn = wordT("s5", /^nine/i); stab(tn - 0.1, 1.1); rattle(tn - 0.1, s.t1, 0.8); }
  // ===== spot: the band cuts out; the game's alert; a sting
  { const s = S("spot"); pad(ctx, music, s.t0, s.dur, [62, 65, 69], { gain: 0.02, cutoff: 1200, attack: 0.02, release: 0.2 }); alert(s.t0 + 0.32); impact(ctx, big, s.t0 + 0.32, 0.3); stab(s.t0 + s.dur * 0.52, 1.3); }
  // ===== the chase: driving band from the sprint to the floor 2 toast; rattle and steps
  { const t0 = S("sprint").t0, t1 = S("miss2").t1; band(t0, t1, 1.05, { lead: true }); rattle(t0, t1, 1); steps(t0, t1, 0.16, 0.035); riser(ctx, music, t0, 0.5, 0.03); }
  { const s = S("miss1"), k = s.t0 + s.dur * 0.25; boing(k); thud(s.t0 + s.dur * 0.62, 1.2); for (let i = 0; i < 6; i++) pop(s.t0 + s.dur * 0.64 + i * 0.05, 900 + i * 90); }
  { const s = S("miss2"), wf = wordT("s9", /^floor/i) - 0.1; whoosh(ctx, sfx, s.t0 + 0.3, 0.3, 0.08); chime(ctx, sfx, wf, 0.06); }
  // ===== dry: the band falls apart; a wheeze
  { const s = S("dry"); bass(s.t0, s.t0 + 0.5, 0.8); tone(ctx, music, { t: s.t0 + 0.45, dur: s.dur - 0.45, freq: mtof(62), glideTo: mtof(55), type: "sawtooth", gain: 0.025, cutoff: 900, attack: 0.05, release: 0.1 }); for (let i = 0; i < 3; i++) hiss(ctx, sfx, { t: s.t0 + 0.6 + i * 0.45, dur: 0.3, gain: 0.03, type: "bandpass", freq: 1600 }); }
  // ===== hide: a tiptoe (pizzicato bass, a tick), then a sting on "breaks"
  { const s = S("hide"), wb = wordT("s11", /^breaks/i); for (let t = s.t0, i = 0; t < s.t1 - 0.1; t += b, i++) tone(ctx, music, { t, dur: 0.1, freq: mtof([38, 45, 41, 45][i % 4]), type: "triangle", gain: 0.07, release: 0.08, cutoff: 900 }); steps(s.t0 + 0.2, s.t1, 0.42, 0.04); chime(ctx, sfx, wb, 0.05); }
  // ===== hat: back up to speed; the collect chime; a fanfare on "complete"
  { const s = S("hat"), wc = wordT("s12", /^complete/i); band(s.t0, s.t1, 0.95, { lead: false }); riser(ctx, music, s.t0, 0.5, 0.03); collect(wordT("s12", /^sun/i) + 0.3); fanfare(wc - 0.05); }
  // ===== bait: a held tension groove, the guards' footsteps building
  { const s = S("bait"); bass(s.t0, s.t1, 0.8); drums(s.t0, s.t1, 0.7, false); pad(ctx, music, s.t0, s.dur, [62, 67, 69], { gain: 0.015, cutoff: 1500, attack: 0.2, release: 0.2 }); steps(s.t0 + 0.3, s.t1, 0.13, 0.05); alert(s.t0 + 0.1); riser(ctx, music, s.t1 - 1.2, 1.2, 0.04); }
  // ===== zip: the full band, the cart rattle, a whoosh past them
  { const s = S("zip"); band(s.t0, s.t1, 1.1, { lead: true }); rattle(s.t0 + 0.3, s.t1, 1.3); whoosh(ctx, sfx, s.t0 + s.dur * 0.35, 0.5, 0.1); thud(s.t0 + s.dur * 0.6, 0.7); }
  // ===== checkout: the run, slow motion (a riser), the beep, the game's win sound
  { const s = S("checkout"), wc = wordT("s15", /^checkout/i); band(s.t0, s.t0 + 0.5, 1); riser(ctx, music, s.t0 + 0.4, wc - s.t0 - 0.5, 0.05); pad(ctx, music, s.t0 + 0.4, wc - s.t0 - 0.4, [62, 66, 69, 74], { gain: 0.02, cutoff: 1800, attack: 0.3, release: 0.1 });
    thud(wc - 0.25, 1.2); beep(wc - 0.05); win(wc); impact(ctx, big, wc, 0.35); fanfare(wc + 0.05); band(wc + 0.4, s.t1, 1, { lead: true }); }
  // ===== result / end: the theme, major and light; chimes on the best
  { const s = S("result"), wn = wordT("s16", /^new/i); band(s.t0, s.t1, 0.9, { lead: true }); chime(ctx, sfx, wn, 0.06); }
  { const s = S("end"), wr = wordT("s17", /^rematch/i); band(s.t0, s.t1 + 0.85, 0.85, { full: false }); rattle(s.t0 + 0.6, s.t0 + 1.8, 0.7); stab(wr - 0.05, 1.1); alert(wr + 0.25); }
  // ===== end card
  { const s = S("cta"); band(s.t0 + 0.85, dur - 0.4, 0.8, { lead: true }); stab(s.t0 + 0.85, 1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
