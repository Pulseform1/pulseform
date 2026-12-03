// CUBE CHAOS sound: a cartoon that keeps getting louder. Every jump in the sim is a boing, every bar hit a BONK, every
// beach ball a big rubbery BOING, a flashing tile beeps, a falling tile cracks and whistles down, the mega ball lands
// with a boom that shakes everything; a cube knocked off gets a slide whistle and a splash. All of it lands exactly when
// the picture shows it (slowed and pitched down in slow motion). Under it: a bouncy marimba-and-pizzicato tune that
// climbs a key with every new round, air horns and sirens for each round, a record scratch into the rewind, a kids'
// crowd that oohs at every OUT, a sad trombone for the champ, and a fanfare.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap } from "../../audio.js";
import { makeClock, SPANS } from "./clock.js";
import sim from "../../../public/films/cube-chaos/sim.json";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const clock = makeClock(tl), S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const MATCH = Object.keys(SPANS).filter((id) => id !== "rewind" && S[id]);
  const A = sim.arena, PF = sim.poseFps, N = sim.names.length, G = sim.g;

  // ---------------------------------------------------------------- what happened (sim time)
  const ev = [];
  sim.jumps.forEach(([t, i, gap]) => ev.push([t, gap ? "gapjump" : "jump", i, 1]));
  for (let i = 0; i < N; i++) for (let k = 2; k < sim.pose.length; k++) { const y0 = sim.pose[k - 2][i * 7 + 1], y1 = sim.pose[k][i * 7 + 1]; if (y0 > 0.66 && y1 <= 0.66 && y0 - y1 > 0.04 && y1 > 0.3) ev.push([k / PF, "land", i, (y0 - y1) * 10]); }
  const last = {};
  for (const [t, i, j, imp, mat] of sim.hits) {
    if (i >= 0 && mat === "bar" && imp > 1.5) { const k = `b${i}`; if (!last[k] || t - last[k] > 0.4) ev.push([t, "bonk", i, imp]); last[k] = t; }
    if (i >= 0 && (mat === "ball" || mat === "mega") && imp > 1.2) { const k = `B${i}`; if (!last[k] || t - last[k] > 0.4) ev.push([t, "ballhit", i, imp]); last[k] = t; }
    if (i >= 0 && mat === "cube" && imp > 2) { const k = `c${Math.min(i, j)}-${Math.max(i, j)}`; if (!last[k] || t - last[k] > 0.4) ev.push([t, "bump", i, imp]); last[k] = t; }
    if (i < 0 && /^ball-(floor|bar|hub)/.test(mat) && imp > 3) { const k = `L${j}`; if (!last[k] || t - last[k] > 0.3) ev.push([t, sim.balls[j].mega && !last[`M${j}`] ? "megabounce" : "ballbounce", j, sim.balls[j].mega ? imp * 2 : imp]); if (sim.balls[j].mega) last[`M${j}`] = t; last[k] = t; }
  }
  sim.splash.forEach((s, i) => { if (s) ev.push([s.t, "splash", i, 1]); });
  sim.balls.forEach((b, k) => { if (b.splash) ev.push([b.splash.t, "bigsplash", k, b.mega ? 2 : 1]); });
  sim.tiles.forEach(([w, f], k) => { if (w !== null) ev.push([w, "warn", k, 1]); if (f !== null) { ev.push([f, "crack", k, 1]); ev.push([f + Math.sqrt((2 * -A.water) / (G * 0.9)), "tilesplash", k, 1]); } });
  const leave = sim.out.map((o, i) => { if (!o) return null; for (let k = Math.floor((o.by ? o.by.t : o.t - 1) * PF); k < sim.pose.length; k++) { const p = sim.pose[k]; if (Math.hypot(p[i * 7], p[i * 7 + 2]) > A.R + 0.1 || p[i * 7 + 1] < 0) return k / PF; } return o.t; });
  leave.forEach((t, i) => { if (t !== null) ev.push([t, "fall", i, 1]); });
  ev.sort((a, b) => a[0] - b[0]);

  // ---------------------------------------------------------------- the sounds (r = playback speed: slow motion is lower)
  const boing = (t, g, r, i, big2 = false) => { const f = (big2 ? 200 : 260 + (i % 4) * 40 + rnd() * 30) * Math.sqrt(r);
    tone(ctx, sfx, { t, dur: (big2 ? 0.35 : 0.22) / r, freq: f, glideTo: f * (big2 ? 3.2 : 2.4), gain: 0.05 * g, attack: 0.002, release: 0.12 / r, pan: rnd() * 0.6 - 0.3 });
    tone(ctx, sfx, { t: t + 0.03 / r, dur: 0.2 / r, freq: f * 1.5, glideTo: f * 3.1, type: "triangle", gain: 0.018 * g, attack: 0.002, release: 0.12 / r }); };
  const plop = (t, g, r) => { tone(ctx, sfx, { t, dur: 0.09 / r, freq: 150 * Math.sqrt(r), glideTo: 90 * Math.sqrt(r), gain: 0.09 * g, attack: 0.002, release: 0.07 / r }); hiss(ctx, sfx, { t, dur: 0.04 / r, gain: 0.03 * g, type: "lowpass", freq: 900 }); };
  const bonk = (t, imp, r) => { const g = clamp(Math.sqrt(imp / 8), 0.4, 1.5), f = 560 * Math.sqrt(r);
    tone(ctx, big, { t, dur: 0.07 / r, freq: f * 1.9, type: "square", gain: 0.05 * g, cutoff: 2500, attack: 0.001, release: 0.05 / r });
    tone(ctx, big, { t, dur: 0.38 / r, freq: f, glideTo: f * 0.32, gain: 0.1 * g, attack: 0.001, release: 0.3 / r });
    hiss(ctx, big, { t, dur: 0.05 / r, gain: 0.07 * g, type: "bandpass", freq: 1800, q: 1.4 });
    if (imp > 9) impact(ctx, big, t, 0.22 * g); };
  const rubber = (t, imp, r, g0 = 1) => { const g = clamp(Math.sqrt(imp / 6), 0.5, 1.4) * g0, f = 110 * Math.sqrt(r);   // a big beach-ball BOING
    tone(ctx, big, { t, dur: 0.5 / r, freq: f, glideTo: f * 2.6, gain: 0.12 * g, attack: 0.002, release: 0.35 / r });
    tone(ctx, big, { t, dur: 0.45 / r, freq: f * 2.02, glideTo: f * 4.9, type: "triangle", gain: 0.04 * g, attack: 0.002, release: 0.3 / r });
    hiss(ctx, big, { t, dur: 0.06 / r, gain: 0.05 * g, type: "lowpass", freq: 700 }); };
  const bump = (t, imp, r) => { const g = clamp(Math.sqrt(imp / 5), 0.4, 1.3); tone(ctx, sfx, { t, dur: 0.14 / r, freq: 200 * Math.sqrt(r), glideTo: 120 * Math.sqrt(r), gain: 0.12 * g, attack: 0.001, release: 0.12 / r }); hiss(ctx, sfx, { t, dur: 0.06 / r, gain: 0.05 * g, type: "lowpass", freq: 1200 }); };
  const whistle = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 1500, glideTo: 330, gain: 0.05, attack: 0.03, release: 0.08 }); tone(ctx, sfx, { t, dur: d, freq: 1500 * 1.006, glideTo: 333, type: "triangle", gain: 0.012, attack: 0.03, release: 0.08 }); };
  const splash = (t, r, g = 1) => { const s = Math.sqrt(r);
    hiss(ctx, big, { t, dur: 0.7 / r, gain: 0.16 * g, type: "bandpass", freq: 1400 * s, freqTo: 500 * s, q: 0.7, attack: 0.005, release: 0.5 / r });
    tone(ctx, big, { t, dur: 0.18 / r, freq: 180 * s, glideTo: 70 * s, gain: 0.16 * g, attack: 0.002, release: 0.14 / r });
    for (let k = 0; k < 7; k++) { const tb = t + (0.15 + k * 0.07 + rnd() * 0.05) / r, f = (500 + rnd() * 700) * s; tone(ctx, sfx, { t: tb, dur: 0.05 / r, freq: f, glideTo: f * 1.8, gain: 0.025 * g, attack: 0.002, release: 0.04 / r, pan: rnd() - 0.5 }); } };
  const beep = (t, r) => { for (let k = 0; k < 2; k++) tone(ctx, sfx, { t: t + (k * 0.16) / r, dur: 0.08 / r, freq: 1250 * Math.sqrt(r), type: "square", gain: 0.012, cutoff: 3000, attack: 0.002, release: 0.03 }); };
  const crack = (t, r) => { hiss(ctx, sfx, { t, dur: 0.18 / r, gain: 0.09, type: "bandpass", freq: 2400, q: 0.9, attack: 0.001, release: 0.12 / r });
    tone(ctx, sfx, { t, dur: 0.12 / r, freq: 140 * Math.sqrt(r), glideTo: 60, gain: 0.08, attack: 0.001, release: 0.1 / r });
    tone(ctx, sfx, { t: t + 0.08 / r, dur: 0.7 / r, freq: 900 * Math.sqrt(r), glideTo: 260, type: "triangle", gain: 0.012, attack: 0.05, release: 0.1 }); };
  const boom = (t, r) => { impact(ctx, big, t, 0.75); tone(ctx, big, { t, dur: 1.2 / r, freq: 70 * Math.sqrt(r), glideTo: 28, gain: 0.3, attack: 0.002, release: 1.0 / r });
    hiss(ctx, big, { t, dur: 1.0 / r, gain: 0.14, type: "lowpass", freq: 1600, freqTo: 200, attack: 0.002, release: 0.8 / r }); rubber(t + 0.02, 30, r, 1.3); };

  // play each event at the film moment its shot shows it
  const STEP = 1 / 240, warnBudget = {};
  for (const id of MATCH) {
    const s = S[id]; let budget = 0, bb = 0;
    for (let t = s.t0; t < s.t1; t += STEP) {
      const a = clock.st(t), b = clock.st(t + STEP); if (b <= a) continue;
      const r = clamp((b - a) / STEP, 0.25, 2.2), rs = clamp(r, 0.3, 1.4); budget = Math.min(budget + STEP * 12, 3); bb = Math.min(bb + STEP * 5, 2);
      let lo = 0, hi = ev.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ev[m][0] <= a) lo = m + 1; else hi = m; }
      for (let k = lo; k < ev.length && ev[k][0] <= b; k++) {
        const [, kind, i, v] = ev[k];
        if (kind === "bonk") bonk(t, v, rs);
        else if (kind === "ballhit") rubber(t, v, rs, 0.8);
        else if (kind === "ballbounce") { if (bb >= 1) { bb -= 1; rubber(t, v, rs, 0.7); } }
        else if (kind === "megabounce") boom(t, rs);
        else if (kind === "bump") bump(t, v, rs);
        else if (kind === "splash") splash(t, rs);
        else if (kind === "bigsplash") splash(t, rs * 0.7, v === 2 ? 1.8 : 1.2);
        else if (kind === "tilesplash") { if (bb >= 1) { bb -= 1; splash(t, rs * 1.2, 0.45); } }
        else if (kind === "crack") crack(t, rs);
        else if (kind === "warn") { const key = Math.floor(t * 4); if (!warnBudget[key]) { warnBudget[key] = 1; beep(t, rs); } }
        else if (kind === "fall") { const tS = sim.splash[i] && clock.tWhen(id, sim.splash[i].t); whistle(t, tS && tS > t ? Math.max(0.3, tS - t) : 0.45 / rs); }
        else if (kind === "gapjump") { boing(t, 1.3, rs, i, true); whoosh(ctx, sfx, t, 0.4, 0.08); }
        else if (budget >= 1) { budget -= 1; if (kind === "jump") boing(t, 1, rs, i); else plop(t, Math.min(1, v), rs); }
      }
    }
    for (let t = s.t0; t < s.t1; t += 0.1) {   // the sweeper's motor whirr
      const st = clock.st(t), r = clamp((clock.st(t + 0.1) - st) / 0.1, 0, 1.6), w = (clock.st(t + 0.1) > st ? 1 : 0) * Math.max(0, (bar(st + 0.05) - bar(st - 0.05)) / 0.1); if (w < 0.05) continue;
      tone(ctx, sfx, { t, dur: 0.12, freq: (45 + w * 22) * Math.sqrt(r), type: "sawtooth", gain: 0.02, cutoff: 260 + w * 120, attack: 0.03, release: 0.04 });
    }
    for (let t = s.t0; t < s.t1; t += STEP) { const a = clock.st(t), b = clock.st(t + STEP); if (b <= a) continue; const n0 = Math.floor((bar(a) - 1.2) / Math.PI), n1 = Math.floor((bar(b) - 1.2) / Math.PI); if (n1 > n0 && (b - a) / STEP < 1.8) whoosh(ctx, sfx, t - 0.15, 0.45, 0.06 + 0.03 * clamp((b - a) / STEP)); }
  }
  function bar(st) { const f = clamp(st * PF, 0, sim.bar.length - 1.001), j = Math.floor(f); return sim.bar[j] + (sim.bar[j + 1] - sim.bar[j]) * (f - j); }

  // ---------------------------------------------------------------- the crowd (kids)
  const crowd = (t0, d, g = 1, cheer = 0) => {
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.025 * g, type: "bandpass", freq: 1200, q: 0.5, attack: 0.2, release: 0.5 });
    for (let k = 0; k < 16; k++) { const f = (cheer ? 380 : 300) + rnd() * 260, a = t0 + rnd() * 0.25;
      tone(ctx, sfx, { t: a, dur: d - (a - t0), freq: f, glideTo: f * (cheer ? 1.15 + rnd() * 0.15 : 0.95 + rnd() * 0.1), type: "sawtooth", gain: 0.003 * g, cutoff: 1800 + rnd() * 700, q: 2, attack: 0.12 + rnd() * 0.15, release: 0.4, pan: rnd() * 1.6 - 0.8, detune: rnd() * 30 }); }
  };
  const ooh = (t, g = 1) => { crowd(t, 1.1, 0.8 * g); for (let k = 0; k < 10; k++) { const f = 330 + rnd() * 160; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 1.0, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.0045 * g, cutoff: 1300, q: 3, attack: 0.06, release: 0.5, pan: rnd() - 0.5 }); } };
  const airhorn = (t, g = 1) => { for (const [dt, d] of [[0, 0.16], [0.2, 0.16], [0.4, 0.55]]) for (const m of [62, 66, 69]) tone(ctx, big, { t: t + dt, dur: d, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 2600, q: 1.5, attack: 0.01, release: 0.08 }); };
  const siren = (t, d, g = 1) => { for (let k = 0; k < d / 0.5; k++) tone(ctx, big, { t: t + k * 0.5, dur: 0.5, freq: k % 2 ? 880 : 660, glideTo: k % 2 ? 660 : 880, type: "triangle", gain: 0.03 * g, attack: 0.02, release: 0.05 }); };
  const scratch = (t) => { for (const [dt, f0, f1] of [[0, 300, 1400], [0.09, 1400, 200], [0.2, 250, 900]]) { hiss(ctx, big, { t: t + dt, dur: 0.1, gain: 0.12, type: "bandpass", freq: f0, freqTo: f1, q: 3, attack: 0.002, release: 0.04 }); } };
  const rewindTape = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 900, glideTo: 2600, type: "sawtooth", gain: 0.02, cutoff: 3200, q: 2, attack: 0.05, release: 0.1 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, type: "highpass", freq: 3000, attack: 0.05, release: 0.1 });
    for (let k = 0; k < d / 0.055; k++) { const f = 1200 + rnd() * 2400; tone(ctx, sfx, { t: t + k * 0.055, dur: 0.03, freq: f, glideTo: f * 1.5, type: "triangle", gain: 0.012, release: 0.02 }); } };

  // ---------------------------------------------------------------- music: 140 bpm, marimba + pizzicato + drums, up a key each round
  const BPM = 140, B = 60 / BPM, PROG = [[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 55, 60, 64]];
  const MEL = [[72, 76, 79, 76], [77, 76, 74, 72], [74, 79, 74, 71], [72, 67, 72, null]];
  const marimba = (t, m, g = 0.05) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), gain: g, attack: 0.002, release: 0.2 }); tone(ctx, music, { t, dur: 0.08, freq: mtof(m) * 4, gain: g * 0.25, attack: 0.001, release: 0.07 }); };
  const pizz = (t, m, g = 0.05) => tone(ctx, music, { t, dur: 0.14, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: 0.12, cutoff: 1800 });
  const barM = (t0, i, { half = false, busy = 0, key = 0, drums = true } = {}) => {
    const ch = PROG[i % 4].map((m) => m + key), mel = MEL[i % 4].map((m) => (m === null ? null : m + key));
    for (let b = 0; b < 4; b++) { const t = t0 + b * B;
      if (!half || b % 2 === 0) { pizz(t, ch[0] - 12, 0.09); if (drums) kick(ctx, music, t, half ? 0.35 : 0.42); }
      if (!half) { pizz(t + B / 2, ch[1 + (b % 3)] - 12, 0.05); if (drums) { hat(ctx, music, t + B / 2, 0.03); if (b % 2) { clap(ctx, music, t, 0.07); snare(ctx, music, t, 0.08); } } }
      if (busy && !half && drums) { hat(ctx, music, t + B / 4, 0.018); hat(ctx, music, t + 3 * B / 4, 0.018); }
      if (busy > 1 && !half && drums) kick(ctx, music, t + B / 2, 0.25);
      if (mel[b] !== null) marimba(t, mel[b] + (half ? -12 : 0), half ? 0.04 : 0.05);
      if (!half && busy) marimba(t + B / 2, ch[1 + ((b + 1) % 3)] + 12, 0.022);
    }
  };
  // cold open: the tune already flat out, a boom on the mega ball, then a record scratch and the tape rewinding
  const cold = S.coldopen, rw = S.rewind, tMega = clock.tWhen("coldopen", sim.balls.find((b) => b.mega).t0 + 1.0) ?? cold.t0 + 0.6;
  for (let t = cold.t0, i = 0; t < rw.t0 - 0.05; t += 4 * B, i++) barM(t, i, { half: clock.rate(t + B) < 0.6, busy: 1, key: 3 });
  crowd(cold.t0, cold.dur, 1.2);
  scratch(rw.t0 - 0.05); rewindTape(rw.t0 + 0.05, rw.dur - 0.1); impact(ctx, big, rw.t1, 0.3);
  // the lineup: tick-tock + the intro tune (no drums), landing on the bar starting
  const tGo = S.bar.t0;
  for (let t = rw.t1 + 0.05; t < tGo - 0.1; t += B) { click(ctx, sfx, t, 0.05); tone(ctx, sfx, { t, dur: 0.05, freq: Math.round((t - rw.t1) / B) % 2 ? 900 : 1300, type: "triangle", gain: 0.03, release: 0.04 }); }
  { const n = Math.floor((tGo - rw.t1 - 0.1) / (4 * B)); for (let i = 0; i < n; i++) barM(tGo - (n - i) * 4 * B, i, { half: true }); }
  riser(ctx, music, S.champ.t0, tGo - S.champ.t0, 0.1);
  // the match: key and busyness go up with every round
  const tEnd = S.win.t0;
  const keyAt = (st) => (st >= sim.phase.sudden ? 5 : st >= sim.phase.mega ? 4 : st >= sim.phase.floor ? 2 : st >= sim.phase.balls ? 1 : 0);
  for (let t = tGo, i = 0; t < tEnd - 0.05; t += 4 * B, i++) { const hs = clock.hudSt(t + 0.1); barM(t, i, { half: clock.rate(t + 2 * B) < 0.6 && clock.rate(t + 2 * B) > 0, busy: hs > 34.9 ? 2 : hs > 18 ? 1 : 0, key: keyAt(hs) }); }
  crowd(tGo, tEnd - tGo, 0.35);
  // the rounds: air horn + siren + crowd
  for (const id of ["bar", "rain", "floor", "megawarn"]) { const t = S[id].t0; airhorn(t + 0.05); siren(t + 0.05, 1.5, 0.8); crowd(t + 0.1, 1.6, 0.9, 1); impact(ctx, big, t, 0.25); }
  { const t = S.sudden.t0; airhorn(t, 1.2); siren(t, S.sudden.dur + S.final.dur * 0.5, 1.1); impact(ctx, big, t, 0.35); crowd(t, S.sudden.dur + S.final.dur, 1.2); }
  // the mega ball, coming down: a long falling whistle in the warning shot
  { const s = S.megawarn, tb = clock.tWhen("megawarn", sim.phase.mega); if (tb) tone(ctx, sfx, { t: tb, dur: s.t1 - tb + 0.1, freq: 1800, glideTo: 500, gain: 0.04, attack: 0.05, release: 0.05 }); riser(ctx, music, s.t0 + s.dur * 0.4, s.dur * 0.6, 0.1); }
  // OUT!: buzzer + "ooh"; the champ gets the sad trombone
  const buzz = (t) => { tone(ctx, big, { t, dur: 0.32, freq: 196, glideTo: 150, type: "sawtooth", gain: 0.06, cutoff: 1600, release: 0.08 }); tone(ctx, big, { t, dur: 0.32, freq: 98, type: "square", gain: 0.03, cutoff: 900, release: 0.08 }); };
  const trombone = (t) => [[67, 0.42], [66, 0.42], [65, 0.42], [64, 1.3]].reduce((tt, [m, d], k) => { const f = mtof(m - 12);
    tone(ctx, big, { t: tt, dur: d, freq: f, glideTo: k === 3 ? f * 0.97 : 0, type: "sawtooth", gain: 0.05, cutoff: 1100, q: 2, attack: 0.04, release: 0.12 });
    if (k === 3) for (let v = 0; v < 8; v++) tone(ctx, big, { t: tt + 0.15 + v * 0.13, dur: 0.12, freq: f * (v % 2 ? 0.985 : 1.0), type: "sawtooth", gain: 0.012, cutoff: 900 });
    return tt + d; }, t);
  sim.out.forEach((o, i) => { if (!o) return; for (const cold2 of [true, false]) { const w = clock.showAt(o.t, cold2); if (!w || w.t === null) continue; buzz(w.t); ooh(w.t + 0.05, 1); if (!cold2 && sim.names[i] === "Cart Rush") trombone(w.t + 0.3); } });
  // the duel: a riser into the final
  riser(ctx, music, S.duel.t0, S.final.t0 + 0.4 - S.duel.t0, 0.12); crowd(S.duel.t0, S.duel.dur, 0.8);
  // the win: a fanfare and the crowd erupts
  { const t = S.win.t0; impact(ctx, big, t, 0.45); crowd(t, S.win.dur + 1.5, 1.5, 1); crowd(t + 0.3, S.win.dur, 1.0, 1); airhorn(t + 0.1, 0.8);
    [[72, 76, 79], [72, 76, 79], [74, 77, 81], [76, 79, 84]].forEach((c, i) => c.forEach((m) => tone(ctx, music, { t: t + [0, 0.18, 0.36, 0.72][i], dur: i === 3 ? 1.8 : 0.16, freq: mtof(m), type: "square", gain: 0.018, cutoff: 3600, attack: 0.005, release: i === 3 ? 1.4 : 0.06 })));
    for (let b = 0; b < Math.floor((S.pick.t1 - t) / B); b++) { const tb = t + b * B; kick(ctx, music, tb, 0.42); pizz(tb, [48, 53, 55, 48][Math.floor(b / 4) % 4] - 12, 0.08); if (b % 2) { snare(ctx, music, tb, 0.09); clap(ctx, music, tb, 0.07); } hat(ctx, music, tb + B / 2, 0.03); marimba(tb + B / 2, [79, 84, 81, 76][b % 4], 0.035); }
    pad(ctx, music, t, S.pick.t1 - t, [60, 64, 67, 72], { gain: 0.016, cutoff: 1800, attack: 0.1, release: 0.6, type: "triangle" }); }
  for (let i = 0; i < 16; i++) click(ctx, sfx, S.pick.t0 + 0.25 + i * 0.05, 0.07);
  // CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.026, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
