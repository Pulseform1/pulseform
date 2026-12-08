// ORBIT HOP: a bright space-adventure cue in E minor (pulsing synth bass, arpeggio, light kit) that turns to E major
// once Nova's early let-go starts catching orbits. Pods hum, taps click, launches whoosh, thrusters roar, catches ring
// a rising chime; the class laughs, Brask steams, Rex's empty thruster clicks, and he drifts off into a hush.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, chime, click } from "../../audio.js";
import { planRun } from "../../sets/orbitspace.js";

// the same final hop the hook shows: launch from planet 19 to the catch on 20
const RUN = planRun(0, Math.PI * 0.85, Array.from({ length: 20 }, () => ({ policy: "early" })));
const FLIGHT = RUN.events.filter((e) => e.type === "catch")[19].t - RUN.events.find((e) => e.type === "launch" && e.from === 19).t;

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, n = 0, frac = 0.5) => { const l = line(id); if (!l) return 0; const ws = l.words.filter((w) => re.test(w.w)); return ws.length ? (ws[n] || ws[0]).t : l.t + (l.edur || 1) * frac; };
  const S = (id) => shot(id);
  const BPM = 124, b = 60 / BPM;

  // ---------------------------------------------------------------- the band
  const MIN = [52, 48, 50, 47], MAJ = [52, 57, 49, 59];   // Em C D B  /  E A C#m B
  const bass = (t0, t1, roots, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.03; t += b / 2, i++) { const r = roots[Math.floor(i / 8) % 4] - 12, m = r + (i % 4 === 3 ? 12 : 0);
      tone(ctx, music, { t, dur: b * 0.42, freq: mtof(m), type: "sawtooth", gain: 0.045 * g, cutoff: 1000, cutoffTo: 280, attack: 0.004, release: 0.08 }); } };
  const arp = (t0, t1, roots, g = 1, minor = true) => { let i = 0; for (let t = t0; t < t1 - 0.03; t += b / 4, i++) { const r = roots[Math.floor(i / 16) % 4] + 12, st = [0, minor ? 3 : 4, 7, 12][i % 4];
      tone(ctx, music, { t, dur: b * 0.22, freq: mtof(r + st), type: "square", gain: 0.011 * g, cutoff: 3200, cutoffTo: 1400, attack: 0.003, release: 0.06, pan: (i % 2 ? 0.25 : -0.25) }); } };
  const drums = (t0, t1, g = 1) => { let i = 0; for (let t = t0; t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 3 || k === 4) kick(ctx, music, t, 0.36 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.11 * g); hat(ctx, music, t, 0.016 * g, k === 7); } };
  const chord = (t0, t1, notes, g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, notes, { gain: 0.028 * g, cutoff: 1800, attack: 0.2, release: 0.6 }); };
  const drive = (t0, t1, g = 1, minor = true) => { const R = minor ? MIN : MAJ; drums(t0, t1, g); bass(t0, t1, R, g); arp(t0, t1, R, g, minor); };
  const cruise = (t0, t1, g = 1, minor = true) => { const R = minor ? MIN : MAJ; bass(t0, t1, R, 0.7 * g); arp(t0, t1, R, 0.8 * g, minor); for (let t = t0; t < t1 - 0.02; t += b) hat(ctx, music, t + b / 2, 0.012 * g, false); };
  const sting = (t, notes, g = 1) => { notes.forEach((m, i) => tone(ctx, music, { t: t + i * 0.03, dur: 0.8, freq: mtof(m), type: "sawtooth", gain: 0.026 * g, cutoff: 3200, attack: 0.008, release: 0.7 })); kick(ctx, music, t, 0.45 * g); };

  // ---------------------------------------------------------------- the space kit
  const tap = (t, g = 1) => { click(ctx, sfx, t, 0.3 * g); tone(ctx, sfx, { t, dur: 0.06, freq: 1800, glideTo: 1200, type: "square", gain: 0.02 * g, cutoff: 4000, release: 0.05 }); };
  const launch = (t, g = 1) => { tap(t, g); whoosh(ctx, sfx, t, 0.5, 0.25 * g); tone(ctx, sfx, { t, dur: 0.45, freq: 300, glideTo: 900, type: "triangle", gain: 0.03 * g, release: 0.3 }); };
  const caught = (t, step = 0, g = 1) => { const m = 76 + step; for (const [d, k] of [[0, 1], [0.07, 0.7], [0.14, 0.5]]) tone(ctx, sfx, { t: t + d, dur: 0.8, freq: mtof(m + [0, 4, 7][Math.round(d / 0.07)]), gain: 0.06 * g * k, attack: 0.002, release: 0.7 });
    chime(ctx, sfx, t + 0.02, 0.07 * g); hiss(ctx, sfx, { t, dur: 0.3, gain: 0.05 * g, freq: 5000, q: 1, release: 0.25 }); };
  const burnS = (t, d = 0.6, g = 1) => { hiss(ctx, sfx, { t, dur: d, gain: 0.2 * g, type: "lowpass", freq: 900, freqTo: 400, attack: 0.02, release: 0.25 }); tone(ctx, sfx, { t, dur: d, freq: 70, glideTo: 55, type: "sawtooth", gain: 0.06 * g, cutoff: 500, attack: 0.02, release: 0.2 }); kick(ctx, sfx, t, 0.4 * g); };
  const hum = (t0, t1, g = 1) => { if (t1 - t0 > 0.2) tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 110, glideTo: 116, type: "sawtooth", gain: 0.012 * g, cutoff: 450, attack: 0.2, release: 0.2 }); };
  const laughs = (t0, d, n = 14, g = 1) => { for (let k = 0; k < n; k++) { const t = t0 + rnd() * d, f = 230 + rnd() * 320; for (let j = 0; j < 4; j++)
      tone(ctx, sfx, { t: t + j * 0.11, dur: 0.08, freq: f * (1 - j * 0.04), glideTo: f * 0.85, type: "sawtooth", gain: 0.012 * g, cutoff: 1800, q: 3, attack: 0.01, release: 0.05, pan: rnd() * 1.4 - 0.7 }); } };
  const gasp = (t, g = 1) => { for (let k = 0; k < 12; k++) { const f = 300 + rnd() * 250; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 0.35, freq: f, glideTo: f * 1.4, type: "sawtooth", gain: 0.009 * g, cutoff: 1400, q: 2, attack: 0.03, release: 0.25, pan: rnd() * 1.2 - 0.6 }); }
    hiss(ctx, sfx, { t, dur: 0.4, gain: 0.05 * g, freq: 1600, q: 0.8, attack: 0.03, release: 0.3 }); };
  const roar = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.07 * g, freq: 1300, q: 0.6, attack: 0.1, release: d * 0.5 }); for (let k = 0; k < 22; k++) { const t = t0 + rnd() * d * 0.8, f = 380 + rnd() * 520; tone(ctx, sfx, { t, dur: 0.3, freq: f, glideTo: f * 1.3, type: "sawtooth", gain: 0.009 * g, cutoff: 2200, attack: 0.02, release: 0.18, pan: rnd() * 1.4 - 0.7 }); } };
  const steam = (t, d = 1.2, g = 1) => { for (let k = 0; k < 3; k++) hiss(ctx, sfx, { t: t + k * 0.35, dur: 0.35, gain: 0.09 * g, freq: 4000, q: 1.2, attack: 0.02, release: 0.2 });
    tone(ctx, sfx, { t, dur: d, freq: 1400, glideTo: 2200, type: "sine", gain: 0.02 * g, attack: 0.1, release: 0.2 }); };
  const swish = (t, g = 1) => whoosh(ctx, sfx, t, 0.25, 0.16 * g);
  const space = (t0, t1, g = 1) => { if (t1 - t0 > 0.2) hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.018 * g, type: "lowpass", freq: 400, freqTo: 700, attack: 0.3, release: 0.4 }); };

  // ===== hook: the final hop. Drive, the tap on "early", a whoosh, CAUGHT, then the title sting
  { const s = S("hook"), ea = wordT("h1", /^let$/i), pu = wordT("h1", /^purpose/i), so = Math.max(wordT("h2", /^so$/i), wordT("h2", /^why/i) - 0.05);
    drive(s.t0, so - 0.15, 1.05, false); hum(s.t0, ea); riser(ctx, sfx, s.t0 + 0.2, ea - s.t0 - 0.2, 0.08); launch(ea, 1.3); roar(ea - 0.5, 0.6, 0.4);
    const ct = ea + FLIGHT - 0.05; swish(ct - 0.2); caught(ct, 7, 1.3); impact(ctx, big, ct, 0.25); roar(ct, 1.0, 0.8); swish(so - 0.2);
    sting(so - 0.1, [64, 68, 71, 76], 1.2); chord(so, s.t1, [52, 59, 64, 68, 71], 1); void pu; }
  // ===== the academy: a proud little fanfare under the rule; crash zoom whoosh
  { const s = S("rule"), lg = wordT("s1", /^let$/i), cm = wordT("s2", /^commander/i); cruise(s.t0, s.t1, 0.8, true);
    swish(lg - 0.3, 1.3); impact(ctx, big, lg - 0.15, 0.15); [64, 67, 71, 76].forEach((m, i) => tone(ctx, music, { t: lg - 0.1 + i * 0.12, dur: 0.3, freq: mtof(m), type: "square", gain: 0.02, cutoff: 3000, release: 0.2 }));
    swish(cm - 0.2); chord(cm - 0.1, s.t1, [52, 55, 59, 64], 0.7); }
  // ===== how it works: calm, the pod hums round; tap, whoosh; a buzzer on "outward", a ding on "sideways"
  { const s = S("circle"), d = S("diagram"), tp = wordT("s4", /^tap/i), no = wordT("s4", /^not$/i), sw = wordT("s4", /^sideways/i);
    cruise(s.t0, d.t1, 0.75, true); hum(s.t0, tp + 0.15, 1.2); launch(tp + 0.15, 1); swish(d.t0 - 0.15);
    tone(ctx, sfx, { t: no + 0.15, dur: 0.35, freq: 120, type: "square", gain: 0.035, cutoff: 900, release: 0.1 }); tone(ctx, sfx, { t: no + 0.15, dur: 0.35, freq: 126, type: "square", gain: 0.03, cutoff: 900, release: 0.1 });
    caught(sw, 0, 0.8); }
  // ===== the rookie flung off sideways; the thruster burn; "only three"
  { const s = S("rookie"), lg = wordT("s5", /^go/i), sd = wordT("s5", /^sideways/i); cruise(s.t0, s.t1, 0.7, true); hum(s.t0, lg + 0.05);
    launch(lg + 0.05, 1); whoosh(ctx, sfx, sd - 0.3, 0.7, 0.3); tone(ctx, sfx, { t: sd - 0.2, dur: 0.6, freq: 900, glideTo: 300, type: "triangle", gain: 0.03, release: 0.3 }); gasp(sd, 0.7); }
  { const s = S("burn"), bn = wordT("s6", /^burned/i), th = wordT("s6", /^three/i); drive(s.t0, s.t1, 0.8, true); burnS(bn + 0.05, 0.9, 1.2); impact(ctx, big, bn + 0.05, 0.12);
    tone(ctx, sfx, { t: bn + 0.1, dur: 0.25, freq: 600, glideTo: 300, type: "square", gain: 0.02, cutoff: 1500, release: 0.1 }); [0, 0.15, 0.3].forEach((d) => click(ctx, sfx, th - 0.3 + d, 0.2)); }
  // ===== Nova: everything thins out; a ticking pulse; the line goes green; the tap
  { const s = S("nova"), pl = wordT("s7", /^planet/i); chord(s.t0, s.t1, [52, 59, 64, 66], 0.7); for (let t = s.t0 + 0.05; t < pl; t += b) click(ctx, music, t, 0.08);
    hum(s.t0, pl + 0.1, 1); riser(ctx, sfx, pl - 1.0, 1.0, 0.07); chime(ctx, sfx, pl - 0.1, 0.06); launch(pl + 0.1, 1.1); }
  // ===== the laugh, and Brask's steam
  { const s = S("laugh"), bk = wordT("s8", /^brask/i), pu = wordT("s8", /^purple/i); swish(s.t0 - 0.1); laughs(s.t0, s.t1 - s.t0, 32, 1.4);
    tone(ctx, music, { t: s.t0 + 0.1, dur: 0.5, freq: mtof(59), glideTo: mtof(52), type: "sawtooth", gain: 0.03, cutoff: 1400, release: 0.4 }); swish(bk - 0.15); steam(pu - 0.1, 1.2, 1.2);
    tone(ctx, music, { t: pu - 0.1, dur: 0.9, freq: mtof(40), type: "sawtooth", gain: 0.04, cutoff: 600, release: 0.3 }); }
  // ===== CAUGHT: the music breaks into major
  { const s = S("catch"), ca = wordT("s9", /^caught/i); hum(s.t0, ca, 0.6); whoosh(ctx, sfx, s.t0, ca - s.t0, 0.2); riser(ctx, sfx, s.t0, ca - s.t0, 0.1); cruise(s.t0, ca - 0.05, 0.8, true);
    caught(ca, 0, 1.4); impact(ctx, big, ca, 0.25); sting(ca, [64, 68, 71, 76], 1.2); drive(ca, s.t1, 1, false); }
  // ===== again, again, five clean hops
  { const s = S("streak"), fv = wordT("s10", /^five/i); drive(s.t0, s.t1, 1.05, false); const c = [s.t0 + 0.25, s.t0 + (fv - s.t0) * 0.45 + 0.25, fv - 0.05];
    c.forEach((t, i) => { swish(t - 0.25); caught(t, 2 + i * 2, 1.1); }); roar(fv, 1.0, 0.7); }
  // ===== the final test: the big wide. A swelling chord and a slow tom build
  { const s = S("wide"); chord(s.t0, s.t1 + 0.2, [52, 59, 64, 67, 71], 1.3); whoosh(ctx, big, s.t0 - 0.3, 0.8, 0.35); impact(ctx, big, s.t0, 0.25); riser(ctx, sfx, s.t0, s.dur, 0.08);
    for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.3); space(s.t0, s.t1, 1.4); }
  // ===== Rex: three burns, then the click of nothing
  { const s = S("rex"), bb = wordT("s12", /^did$/i) - 0.2, gn = wordT("s12", /^out$/i); drive(s.t0, gn - 0.25, 0.9, true);
    const seg = (gn - 0.25 - bb - 0.1) / 3; for (let j = 0; j < 3; j++) { const t = bb + 0.1 + j * seg + 0.15 * 1; burnS(t, 0.45, 1); swish(bb + 0.1 + j * seg - 0.05, 0.8); }
    const u0 = gn - 0.25; click(ctx, sfx, u0 + 0.5, 0.4); click(ctx, sfx, u0 + 0.7, 0.3); chord(u0, s.t1, [52, 55, 58], 0.6); gasp(u0 + 0.8, 0.6); }
  // ===== the drift: a hush and a sad slide
  { const s = S("drift"); space(s.t0, s.t1, 2); pad(ctx, music, s.t0, s.dur + 0.3, [40, 47, 52], { gain: 0.03, cutoff: 900, attack: 0.3, release: 0.5 });
    tone(ctx, music, { t: s.t0 + 0.2, dur: s.dur, freq: mtof(71), glideTo: mtof(59), type: "triangle", gain: 0.025, attack: 0.1, release: 0.4 }); }
  // ===== twenty clean: the full major drive, a ladder of catch chimes, the crowd roar, confetti
  { const s = S("win"), tw = wordT("s14", /^twenty/i), cl = wordT("s14", /^clean/i); drive(s.t0, s.t1, 1.15, false);
    for (let k = 0; k < 11; k++) { const t = lerpT(tw, cl, k / 10); chime(ctx, sfx, t, 0.04 + k * 0.004); tone(ctx, sfx, { t, dur: 0.2, freq: mtof(76 + k), gain: 0.03, release: 0.18 }); }
    impact(ctx, big, cl, 0.3); sting(cl, [64, 68, 71, 76, 80], 1.4); roar(cl, s.t1 - cl + 0.8, 1.3); }
  // ===== the morning: warm, gentle, a little chime on "changed"
  { const s = S("morning"), ch = wordT("s15", /^changed/i); cruise(s.t0, s.t1, 0.75, false); chord(s.t0, s.t1 + 0.3, [52, 56, 59, 64], 0.9); chime(ctx, sfx, ch, 0.1); chime(ctx, sfx, ch + 0.35, 0.06); }
  // ===== end card
  { const s = S("cta"); drive(s.t0, dur - 0.5, 0.85, false); sting(s.t0, [64, 68, 71, 76], 1); chord(dur - 1.3, dur - 0.2, [52, 59, 64, 68], 1.3); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
  function lerpT(a, c, k) { return a + (c - a) * k; }
}
