// CUBE CLASH sound: a cartoon. Every jump in the sim is a boing, every landing a soft plop, every bar hit a BONK (the
// harder the hit, the bigger the bonk), cubes bumping each other a rubbery thud; a cube knocked off gets a slide
// whistle all the way down and a splash. All of it lands exactly when the picture shows it and, in slow motion, slows
// and drops in pitch with it. Under it: a bouncy marimba-and-pizzicato tune (half-time in slow motion) that gets busier
// as the cubes drop out, a kids' crowd that oohs at every OUT, a sad trombone for the last one, and a fanfare.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap } from "../../audio.js";
import { makeClock } from "./clock.js";
import sim from "../../../public/films/cube-clash/sim.json";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const clock = makeClock(tl), S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const MATCH = ["go", "jumps", "orbit", "pocket", "smash", "twofer", "neon", "double", "three", "edge", "hollow", "duel", "final", "win"];
  const A = sim.arena, PF = sim.poseFps, N = sim.names.length;

  // ---------------------------------------------------------------- what happened (sim time)
  const ev = [];
  sim.jumps.forEach(([t, i]) => ev.push([t, "jump", i, 1]));
  for (let i = 0; i < N; i++) for (let k = 2; k < sim.pose.length; k++) { const y0 = sim.pose[k - 2][i * 7 + 1], y1 = sim.pose[k][i * 7 + 1]; if (y0 > 0.66 && y1 <= 0.66 && y0 - y1 > 0.04 && y1 > 0.3) ev.push([k / PF, "land", i, (y0 - y1) * 10]); }
  const last = {};
  for (const [t, i, j, imp, mat] of sim.hits) {
    if (mat === "bar" && imp > 1.5) { const k = `b${i}`; if (!last[k] || t - last[k] > 0.4) ev.push([t, "bonk", i, imp]); last[k] = t; }
    if (mat === "cube" && imp > 2) { const k = `c${Math.min(i, j)}-${Math.max(i, j)}`; if (!last[k] || t - last[k] > 0.4) ev.push([t, "bump", i, imp]); last[k] = t; }
  }
  sim.splash.forEach((s, i) => { if (s) ev.push([s.t, "splash", i, 1]); });
  // when each knocked-off cube leaves the platform (for the slide whistle)
  const leave = sim.out.map((o, i) => { if (!o) return null; for (let k = Math.floor((o.by ? o.by.t : o.t - 1) * PF); k < sim.pose.length; k++) { const p = sim.pose[k]; if (Math.hypot(p[i * 7], p[i * 7 + 2]) > A.R + 0.1 || p[i * 7 + 1] < 0) return k / PF; } return o.t; });
  leave.forEach((t, i) => { if (t !== null) ev.push([t, "fall", i, 1]); });
  ev.sort((a, b) => a[0] - b[0]);

  // ---------------------------------------------------------------- the sounds (r = playback speed: slow motion is lower)
  const boing = (t, g, r, i) => { const f = (260 + (i % 4) * 40 + rnd() * 30) * Math.sqrt(r);
    tone(ctx, sfx, { t, dur: 0.22 / r, freq: f, glideTo: f * 2.4, gain: 0.05 * g, attack: 0.002, release: 0.12 / r, pan: rnd() * 0.6 - 0.3 });
    tone(ctx, sfx, { t: t + 0.03 / r, dur: 0.2 / r, freq: f * 1.5, glideTo: f * 3.1, type: "triangle", gain: 0.018 * g, attack: 0.002, release: 0.12 / r }); };
  const plop = (t, g, r) => { tone(ctx, sfx, { t, dur: 0.09 / r, freq: 150 * Math.sqrt(r), glideTo: 90 * Math.sqrt(r), gain: 0.09 * g, attack: 0.002, release: 0.07 / r }); hiss(ctx, sfx, { t, dur: 0.04 / r, gain: 0.03 * g, type: "lowpass", freq: 900 }); };
  const bonk = (t, imp, r) => { const g = clamp(Math.sqrt(imp / 8), 0.4, 1.5), f = 560 * Math.sqrt(r);
    tone(ctx, big, { t, dur: 0.07 / r, freq: f * 1.9, type: "square", gain: 0.05 * g, cutoff: 2500, attack: 0.001, release: 0.05 / r });   // the wood-block knock
    tone(ctx, big, { t, dur: 0.38 / r, freq: f, glideTo: f * 0.32, gain: 0.1 * g, attack: 0.001, release: 0.3 / r });                    // the boing down
    hiss(ctx, big, { t, dur: 0.05 / r, gain: 0.07 * g, type: "bandpass", freq: 1800, q: 1.4 });
    if (imp > 9) { impact(ctx, big, t, 0.22 * g); tone(ctx, big, { t: t + 0.05 / r, dur: 0.5 / r, freq: 2400 * Math.sqrt(r), type: "triangle", gain: 0.02, release: 0.45 / r }); } };
  const bump = (t, imp, r) => { const g = clamp(Math.sqrt(imp / 5), 0.4, 1.3); tone(ctx, sfx, { t, dur: 0.14 / r, freq: 200 * Math.sqrt(r), glideTo: 120 * Math.sqrt(r), gain: 0.12 * g, attack: 0.001, release: 0.12 / r }); hiss(ctx, sfx, { t, dur: 0.06 / r, gain: 0.05 * g, type: "lowpass", freq: 1200 }); };
  const whistle = (t, d) => {   // slide whistle, falling
    tone(ctx, sfx, { t, dur: d, freq: 1500, glideTo: 330, gain: 0.05, attack: 0.03, release: 0.08 });
    tone(ctx, sfx, { t, dur: d, freq: 1500 * 1.006, glideTo: 333, type: "triangle", gain: 0.012, attack: 0.03, release: 0.08 }); };
  const splash = (t, r) => { const s = Math.sqrt(r);
    hiss(ctx, big, { t, dur: 0.7 / r, gain: 0.16, type: "bandpass", freq: 1400 * s, freqTo: 500 * s, q: 0.7, attack: 0.005, release: 0.5 / r });
    tone(ctx, big, { t, dur: 0.18 / r, freq: 180 * s, glideTo: 70 * s, gain: 0.16, attack: 0.002, release: 0.14 / r });
    for (let k = 0; k < 7; k++) { const tb = t + (0.15 + k * 0.07 + rnd() * 0.05) / r, f = (500 + rnd() * 700) * s; tone(ctx, sfx, { t: tb, dur: 0.05 / r, freq: f, glideTo: f * 1.8, gain: 0.025, attack: 0.002, release: 0.04 / r, pan: rnd() - 0.5 }); } };

  // play each event at the film moment its shot shows it
  const STEP = 1 / 240;
  for (const id of MATCH) {
    const s = S[id]; if (!s) continue; let budget = 0;
    for (let t = s.t0; t < s.t1; t += STEP) {
      const a = clock.st(t), b = clock.st(t + STEP); if (b <= a) continue;
      const r = clamp((b - a) / STEP, 0.3, 1.6); budget = Math.min(budget + STEP * 14, 3);
      let lo = 0, hi = ev.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ev[m][0] <= a) lo = m + 1; else hi = m; }
      for (let k = lo; k < ev.length && ev[k][0] <= b; k++) {
        const [, kind, i, v] = ev[k];
        if (kind === "bonk") bonk(t, v, r);
        else if (kind === "bump") bump(t, v, r);
        else if (kind === "splash") splash(t, r);
        else if (kind === "fall") { const tS = sim.splash[i] && clock.tWhen(id, sim.splash[i].t); whistle(t, tS ? Math.max(0.3, tS - t) : 0.45 / r); }
        else if (budget >= 1) { budget -= 1; if (kind === "jump") boing(t, 1, r, i); else plop(t, Math.min(1, v), r); }
      }
    }
    // the sweeper: a motor whirr that rises with its speed, and a whoom each time an arm comes round
    for (let t = s.t0; t < s.t1; t += 0.1) {
      const st = clock.st(t), r = clamp((clock.st(t + 0.1) - st) / 0.1, 0, 1.6), w = (clock.st(t + 0.1) > st ? 1 : 0) * Math.max(0, (bar(st + 0.05) - bar(st - 0.05)) / 0.1); if (w < 0.05) continue;
      tone(ctx, sfx, { t, dur: 0.12, freq: (45 + w * 22) * Math.sqrt(r), type: "sawtooth", gain: 0.022, cutoff: 260 + w * 120, attack: 0.03, release: 0.04 });
    }
    for (let t = s.t0; t < s.t1; t += STEP) { const a = clock.st(t), b = clock.st(t + STEP); if (b <= a) continue; const n0 = Math.floor((bar(a) - 1.2) / Math.PI), n1 = Math.floor((bar(b) - 1.2) / Math.PI); if (n1 > n0) whoosh(ctx, sfx, t - 0.15, 0.45, 0.06 + 0.03 * clamp((b - a) / STEP)); }
  }
  function bar(st) { const f = clamp(st * PF, 0, sim.bar.length - 1.001), j = Math.floor(f); return sim.bar[j] + (sim.bar[j + 1] - sim.bar[j]) * (f - j); }

  // ---------------------------------------------------------------- the crowd (kids)
  const crowd = (t0, d, g = 1, cheer = 0) => {
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.025 * g, type: "bandpass", freq: 1200, q: 0.5, attack: 0.2, release: 0.5 });
    for (let k = 0; k < 16; k++) { const f = (cheer ? 380 : 300) + rnd() * 260, a = t0 + rnd() * 0.25;
      tone(ctx, sfx, { t: a, dur: d - (a - t0), freq: f, glideTo: f * (cheer ? 1.15 + rnd() * 0.15 : 0.95 + rnd() * 0.1), type: "sawtooth", gain: 0.003 * g, cutoff: 1800 + rnd() * 700, q: 2, attack: 0.12 + rnd() * 0.15, release: 0.4, pan: rnd() * 1.6 - 0.8, detune: rnd() * 30 }); }
  };
  const ooh = (t, g = 1) => { crowd(t, 1.1, 0.8 * g); for (let k = 0; k < 10; k++) { const f = 330 + rnd() * 160; tone(ctx, sfx, { t: t + rnd() * 0.08, dur: 1.0, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.0045 * g, cutoff: 1300, q: 3, attack: 0.06, release: 0.5, pan: rnd() - 0.5 }); } };

  // ---------------------------------------------------------------- music: C major, 132 bpm, marimba + pizzicato + oom-pah
  const BPM = 132, B = 60 / BPM, PROG = [[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 55, 60, 64]];
  const MEL = [[72, 76, 79, 76], [77, 76, 74, 72], [74, 79, 74, 71], [72, 67, 72, null]];
  const marimba = (t, m, g = 0.05) => { tone(ctx, music, { t, dur: 0.22, freq: mtof(m), gain: g, attack: 0.002, release: 0.2 }); tone(ctx, music, { t, dur: 0.08, freq: mtof(m) * 4, gain: g * 0.25, attack: 0.001, release: 0.07 }); };
  const pizz = (t, m, g = 0.05) => tone(ctx, music, { t, dur: 0.14, freq: mtof(m), type: "triangle", gain: g, attack: 0.002, release: 0.12, cutoff: 1800 });
  const tGo = S.go.t0 + 0.3, tEnd = S.win.t0;
  const barM = (t0, i, half, busy, intro = false) => {
    if (intro) { const ch = PROG[i % 4], mel = MEL[i % 4]; for (let b = 0; b < 4; b++) { const t = t0 + b * B; pizz(t, ch[0] - 12, 0.08); pizz(t + B / 2, ch[1 + (b % 3)], 0.035); if (mel[b] !== null) marimba(t, mel[b], 0.045); } return; }
    const ch = PROG[i % 4], mel = MEL[i % 4];
    for (let b = 0; b < 4; b++) { const t = t0 + b * B;
      if (!half || b % 2 === 0) { pizz(t, ch[0] - 12, 0.09); kick(ctx, music, t, half ? 0.35 : 0.42); }
      if (!half) { pizz(t + B / 2, ch[1 + (b % 3)] - 12, 0.05); hat(ctx, music, t + B / 2, 0.03); if (b % 2) { clap(ctx, music, t, 0.07); snare(ctx, music, t, 0.08); } }
      if (busy && !half) { hat(ctx, music, t + B / 4, 0.018); hat(ctx, music, t + 3 * B / 4, 0.018); }
      if (mel[b] !== null) marimba(t, mel[b] + (half ? -12 : 0), half ? 0.04 : 0.05);
      if (!half && busy) marimba(t + B / 2, ch[1 + ((b + 1) % 3)] + 12, 0.022);
    }
  };
  // hook: a tick-tock under "pick a cube", a riser through the arena reveal
  for (let t = 0.1; t < tGo - 0.1; t += B) { click(ctx, sfx, t, 0.05); tone(ctx, sfx, { t, dur: 0.05, freq: Math.round((t - 0.1) / B) % 2 ? 900 : 1300, type: "triangle", gain: 0.03, release: 0.04 }); }
  { const n = Math.floor((tGo - 0.15) / (4 * B)); for (let i = 0; i < n; i++) barM(tGo - (n - i) * 4 * B, i, false, false, true); }   // the tune, no drums yet, landing on the go
  riser(ctx, music, S.arena.t0, tGo - S.arena.t0, 0.12); crowd(S.arena.t0 + 0.5, tGo - S.arena.t0, 0.5);
  impact(ctx, big, tGo, 0.35); whoosh(ctx, sfx, tGo - 0.2, 0.5, 0.2); crowd(tGo, 2.2, 1.1, 1);
  for (let t = tGo, i = 0; t < tEnd - 0.05; t += 4 * B, i++) { const half = clock.rate(t + 2 * B) < 0.6, busy = clock.hudSt(t) > 18; barM(t, i, half, busy); }
  crowd(tGo + 2, tEnd - tGo - 2, 0.35);

  // OUT!: a cartoon buzzer and an "ooh"; the very last one (Orbit Hop) gets the sad trombone
  const buzz = (t) => { tone(ctx, big, { t, dur: 0.32, freq: 196, glideTo: 150, type: "sawtooth", gain: 0.06, cutoff: 1600, release: 0.08 }); tone(ctx, big, { t, dur: 0.32, freq: 98, type: "square", gain: 0.03, cutoff: 900, release: 0.08 }); };
  const trombone = (t) => [[67, 0.42], [66, 0.42], [65, 0.42], [64, 1.3]].reduce((tt, [m, d], k) => { const f = mtof(m - 12);
    tone(ctx, big, { t: tt, dur: d, freq: f, glideTo: k === 3 ? f * 0.97 : 0, type: "sawtooth", gain: 0.05, cutoff: 1100, q: 2, attack: 0.04, release: 0.12 });
    if (k === 3) for (let v = 0; v < 8; v++) tone(ctx, big, { t: tt + 0.15 + v * 0.13, dur: 0.12, freq: f * (v % 2 ? 0.985 : 1.0), type: "sawtooth", gain: 0.012, cutoff: 900 });
    return tt + d; }, t);
  sim.out.forEach((o, i) => { if (!o) return; for (const id of MATCH) { const s = S[id]; if (!s) continue; const f = clock.M[id]; if (f(0, s) <= o.t && f(s.dur, s) >= o.t) { const t = clock.tWhen(id, o.t); buzz(t); ooh(t + 0.05, 1); if (sim.names[i] === "Orbit Hop") trombone(t + 0.25); break; } } });
  // the duel: a riser into the final
  riser(ctx, music, S.duel.t0 + S.duel.dur * 0.4, S.final.t0 + 0.5 - (S.duel.t0 + S.duel.dur * 0.4), 0.12); crowd(S.duel.t0, S.duel.dur + S.final.dur, 0.7);

  // the win: music out on the last hit's slow motion, then a fanfare and the crowd erupts
  { const t = S.win.t0; impact(ctx, big, t, 0.45); crowd(t, S.win.dur + 1.5, 1.5, 1); crowd(t + 0.3, S.win.dur, 1.0, 1);
    [[72, 76, 79], [72, 76, 79], [74, 77, 81], [76, 79, 84]].forEach((c, i) => c.forEach((m) => tone(ctx, music, { t: t + [0, 0.18, 0.36, 0.72][i], dur: i === 3 ? 1.8 : 0.16, freq: mtof(m), type: "square", gain: 0.018, cutoff: 3600, attack: 0.005, release: i === 3 ? 1.4 : 0.06 })));
    for (let b = 0; b < Math.floor((S.pick.t1 - t) / B); b++) { const tb = t + b * B; kick(ctx, music, tb, 0.42); pizz(tb, [48, 53, 55, 48][Math.floor(b / 4) % 4] - 12, 0.08); if (b % 2) { snare(ctx, music, tb, 0.09); clap(ctx, music, tb, 0.07); } hat(ctx, music, tb + B / 2, 0.03); marimba(tb + B / 2, [79, 84, 81, 76][b % 4], 0.035); }
    pad(ctx, music, t, S.pick.t1 - t, [60, 64, 67, 72], { gain: 0.016, cutoff: 1800, attack: 0.1, release: 0.6, type: "triangle" }); }
  for (let i = 0; i < 8; i++) click(ctx, sfx, S.pick.t0 + 0.25 + i * 0.07, 0.08);
  // CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [48, 55, 60, 64], { gain: 0.026, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [72, 76, 79, 84, 79].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
