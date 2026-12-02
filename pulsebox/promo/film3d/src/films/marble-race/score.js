// MARBLE RACE sound. The marbles are heard exactly as the physics recorded them: every real impact in the sim (glass on
// glass, glass on maple, the brass plinko pegs, the clear acrylic) becomes a click, knock or ping at the moment it is
// on screen, and the rolling rumble follows how many marbles are rolling and how fast. In slow motion they slow down
// and drop in pitch with the picture. Over it: a ticking hook, a riser to the gate, a driving race beat (half-time in
// slow motion), a crowd that roars at every OUT and at the line, silence on the photo-finish freeze, then the win.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap } from "../../audio.js";
import { makeClock, FREEZE } from "./clock.js";
import sim from "../../../public/films/marble-race/sim.json";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const clock = makeClock(tl), S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };

  // ---------------------------------------------------------------- the marbles
  const glass = (t, g, r) => {   // glass on glass: a bright, short double click with a ring
    const f = (3200 + rnd() * 1800) * Math.sqrt(r);
    tone(ctx, sfx, { t, dur: 0.06 / r, freq: f, gain: 0.05 * g, attack: 0.001, release: 0.05 / r, pan: rnd() * 0.6 - 0.3 });
    tone(ctx, sfx, { t, dur: 0.09 / r, freq: f * 1.53, gain: 0.025 * g, attack: 0.001, release: 0.08 / r });
    hiss(ctx, sfx, { t, dur: 0.012 / r, gain: 0.08 * g, type: "highpass", freq: 5000 * Math.sqrt(r) });
  };
  const knock = (t, g, r) => {   // glass on hard maple: a woody tock
    const f = (700 + rnd() * 500) * Math.sqrt(r);
    tone(ctx, sfx, { t, dur: 0.05 / r, freq: f, glideTo: f * 0.8, gain: 0.07 * g, attack: 0.001, release: 0.04 / r, pan: rnd() * 0.5 - 0.25 });
    hiss(ctx, sfx, { t, dur: 0.02 / r, gain: 0.05 * g, type: "bandpass", freq: 2200 * Math.sqrt(r), q: 1.2 });
  };
  const peg = (t, g, r) => {     // brass peg: a little bell
    const f = (2100 + rnd() * 300) * Math.sqrt(r);
    tone(ctx, sfx, { t, dur: 0.35 / r, freq: f, gain: 0.035 * g, attack: 0.001, release: 0.33 / r, pan: rnd() * 0.6 - 0.3 });
    tone(ctx, sfx, { t, dur: 0.2 / r, freq: f * 2.76, gain: 0.012 * g, attack: 0.001, release: 0.18 / r });
  };
  const plastic = (t, g, r) => { const f = (1500 + rnd() * 600) * Math.sqrt(r); tone(ctx, sfx, { t, dur: 0.035 / r, freq: f, gain: 0.05 * g, attack: 0.001, release: 0.03 / r }); hiss(ctx, sfx, { t, dur: 0.015 / r, gain: 0.04 * g, type: "highpass", freq: 3500 }); };
  const H = sim.hits.filter((h) => (h[4] === "marble" ? h[3] > 12 : h[4] === "brass" ? h[3] > 20 : h[4] === "wood" || h[4] === "plywood" ? h[3] > 140 : h[3] > 70));
  const STEP = 1 / 240, RACE = ["go", "zig", "last", "vortex", "spin", "plinko", "out1", "out2", "wall", "helix", "jump", "final", "photo", "win"];
  for (const id of RACE) {
    const s = S[id]; if (!s) continue;
    let budget = 0;
    for (let t = s.t0; t < s.t1; t += STEP) {
      const a = clock.st(t), b = clock.st(t + STEP); if (b <= a) continue;
      const r = clamp((b - a) / STEP, 0.25, 1.4); budget = Math.min(budget + STEP * 90, 4);
      let lo = 0, hi = H.length; while (lo < hi) { const m = (lo + hi) >> 1; if (H[m][0] <= a) lo = m + 1; else hi = m; }
      const here = []; for (let k = lo; k < H.length && H[k][0] <= b; k++) here.push(H[k]);
      here.sort((x, y) => y[3] - x[3]).slice(0, 3).forEach((h) => {
        if (budget < 1) return; budget -= 1;
        const g = Math.min(1.4, Math.sqrt(h[3] / (h[4] === "marble" ? 60 : 300))) * (r < 0.6 ? 1.15 : 1);
        if (h[4] === "marble") glass(t, g, r); else if (h[4] === "brass") peg(t, g, r); else if (h[4] === "acrylic" || h[4] === "red") plastic(t, g, r); else knock(t, g * 0.8, r);
      });
    }
    // rolling: a low rumble that follows how many marbles are rolling, and how fast
    for (let t = s.t0; t < s.t1; t += 0.06) {
      const st = clock.st(t), r = clamp((clock.st(t + 0.06) - st) / 0.06, 0, 1.4); if (r <= 0.01) continue;
      const fr = sim.frames[clamp(Math.round(st * sim.fps), 0, sim.frames.length - 1)]; let e = 0; fr.forEach((m) => { if (m[8]) e += Math.min(m[7], 90) / 90; });
      if (e > 0.05) hiss(ctx, sfx, { t, dur: 0.1, gain: 0.03 * Math.min(1.6, Math.sqrt(e)), type: "lowpass", freq: (260 + 260 * Math.min(1, e / 4)) * Math.sqrt(r), attack: 0.03, release: 0.04 });
    }
  }

  // ---------------------------------------------------------------- the crowd (a few hundred people in a small room)
  const crowd = (t0, d, g = 1, cheer = 0) => {
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.03 * g, type: "bandpass", freq: 900, q: 0.5, attack: 0.25, release: 0.6 });
    hiss(ctx, sfx, { t: t0, dur: d, gain: 0.015 * g, type: "bandpass", freq: 2400, q: 0.8, attack: 0.3, release: 0.5 });
    for (let k = 0; k < 18; k++) { const f = (cheer ? 260 : 170) + rnd() * (cheer ? 280 : 160), a = t0 + rnd() * 0.25;
      tone(ctx, sfx, { t: a, dur: d - (a - t0), freq: f, glideTo: f * (cheer ? 1.1 + rnd() * 0.15 : 0.95 + rnd() * 0.1), type: "sawtooth", gain: 0.0035 * g, cutoff: 1300 + rnd() * 700, q: 2, attack: 0.15 + rnd() * 0.2, release: 0.5, pan: rnd() * 1.6 - 0.8, detune: rnd() * 30 }); }
  };
  const ooh = (t, g = 1) => { crowd(t, 1.3, 0.9 * g, 0); for (let k = 0; k < 10; k++) { const f = 220 + rnd() * 140; tone(ctx, sfx, { t: t + rnd() * 0.1, dur: 1.1, freq: f, glideTo: f * 0.72, type: "sawtooth", gain: 0.004 * g, cutoff: 900, q: 3, attack: 0.08, release: 0.6, pan: rnd() - 0.5 }); } };

  // ---------------------------------------------------------------- music: A minor, 128 bpm
  const BPM = 128, B = 60 / BPM, PROG = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62]];
  const tOff = wordT("r1", /off/i) + 0.08, tStop = S.photo.t0;
  const bar = (t0, i, half) => {   // one bar of the race beat
    const ch = PROG[i % 4];
    for (let b = 0; b < 4; b++) { const t = t0 + b * B;
      if (!half || b % 2 === 0) kick(ctx, music, t, half ? 0.5 : 0.62);
      if (!half && b % 2 === 1) { snare(ctx, music, t, 0.18); clap(ctx, music, t, 0.08); }
      if (half && b === 2) snare(ctx, music, t, 0.16);
      if (!half) { hat(ctx, music, t + B / 2, 0.04); hat(ctx, music, t, 0.025); }
      tone(ctx, music, { t, dur: B * 0.9, freq: mtof(ch[0] - 12), type: "sawtooth", gain: 0.05, cutoff: half ? 260 : 520, release: 0.15 });
      if (!half) tone(ctx, music, { t: t + B / 2, dur: B * 0.4, freq: mtof(ch[0]), type: "sawtooth", gain: 0.025, cutoff: 700, release: 0.08 }); }
    pad(ctx, music, t0, 4 * B, ch.slice(1), { gain: half ? 0.03 : 0.022, cutoff: half ? 700 : 1500, attack: 0.05, release: 0.3, type: "sawtooth" });
    if (!half) [0, 0.75, 1.5, 2.5, 3].forEach((d, k) => tone(ctx, music, { t: t0 + d * B, dur: B * 0.5, freq: mtof(ch[1 + (k % 4)] + 12), type: "square", gain: 0.008, cutoff: 3000, release: 0.1 }));
  };
  // hook: a ticking clock under "pick a marble"; a riser through the tower reveal into the gate
  for (let t = 0.1; t < S.go.t0; t += B) { click(ctx, sfx, t, 0.06); tone(ctx, sfx, { t, dur: 0.04, freq: Math.round((t - 0.1) / B) % 2 ? 1500 : 1900, gain: 0.02, release: 0.03 }); }
  pad(ctx, music, 0, tOff, [45, 52, 57, 60], { gain: 0.02, cutoff: 600, attack: 1.2, release: 0.2, type: "sawtooth" });
  riser(ctx, music, S.tower.t0, tOff - S.tower.t0, 0.14); crowd(S.tower.t0, tOff - S.tower.t0 + 0.2, 0.5);
  impact(ctx, big, tOff, 0.45); clap(ctx, sfx, tOff, 0.12); whoosh(ctx, sfx, tOff - 0.05, 0.5, 0.2); crowd(tOff, 2.4, 1.2, 1);
  // the gate itself: a wooden clack as it snaps up
  knock(tOff - 0.02, 1.6, 1); knock(tOff + 0.03, 1, 0.8);
  // the race: bars from the gate to the photo finish; half-time wherever the picture is in slow motion
  for (let t = tOff, i = 0; t < tStop - 0.05; t += 4 * B, i++) { const half = clock.rate(t + 2 * B) < 0.6; bar(t, i, half); }
  // a steady room murmur and crowd under the race
  crowd(tOff + 2.2, tStop - tOff - 2.2, 0.45);
  // section moments
  whoosh(ctx, sfx, S.vortex.t0, 0.8, 0.15); whoosh(ctx, sfx, S.plinko.t0, 0.6, 0.12); whoosh(ctx, sfx, S.jump.t0 + 0.2, 0.6, 0.2);
  // OUT!: a buzzer, the crowd groans
  const buzzer = (t) => { tone(ctx, big, { t, dur: 0.55, freq: 110, type: "sawtooth", gain: 0.09, cutoff: 1800, release: 0.08 }); tone(ctx, big, { t, dur: 0.55, freq: 116, type: "square", gain: 0.05, cutoff: 1500, release: 0.08 }); };
  ["Hyperlane", "Block Blast", "Sky Ace"].forEach((n, k) => { const t = clock.tWhen(k ? "out2" : "out1", sim.out[sim.names.indexOf(n)].t); if (t != null) { buzzer(t); ooh(t + 0.08, k ? 0.9 : 1.3); if (!k) impact(ctx, big, t, 0.35); } });
  // The Hollow comes through: the crowd lifts
  crowd(S.wall.t0 + 0.3, S.wall.dur, 0.8, 1); crowd(S.helix.t0 + 0.6, 1.8, 0.7, 1);
  // the run-in: a riser, the crowd building
  riser(ctx, music, S.final.t0, S.photo.t0 + 0.4 - S.final.t0, 0.16); crowd(S.final.t0, S.final.dur + 0.4, 1.3, 1);
  // the photo finish: everything drops out but the marbles; a shutter and a boom on the freeze
  const tF = clock.tWhen("photo", FREEZE - 1e-4) ?? S.photo.t0 + 0.6;
  music.gain.setTargetAtTime(0.0, S.photo.t0, 0.06); music.gain.setTargetAtTime(0.55, S.replay.t0 + 0.1, 0.2);
  click(ctx, sfx, tF, 0.4); hiss(ctx, sfx, { t: tF, dur: 0.18, gain: 0.12, type: "highpass", freq: 3000, release: 0.15 }); impact(ctx, big, tF + 0.01, 0.6);
  tone(ctx, big, { t: tF, dur: 2.2, freq: mtof(81), gain: 0.03, attack: 0.002, release: 2 });
  // the replay: a held, tense chord; the margin lands
  pad(ctx, music, S.replay.t0, S.replay.dur + 0.2, [45, 52, 56, 59, 64], { gain: 0.035, cutoff: 1600, attack: 0.4, release: 0.4, type: "sawtooth" });
  whoosh(ctx, sfx, S.replay.t0, 0.5, 0.15); click(ctx, sfx, S.replay.t0 + 0.2, 0.2);
  // the win: a fanfare, the crowd erupts
  { const t = S.win.t0; impact(ctx, big, t, 0.5); crowd(t, S.win.dur + 1.5, 1.6, 1); crowd(t + 0.3, S.win.dur, 1.0, 1);
    [[57, 61, 64], [59, 62, 66], [61, 64, 69]].forEach((c, i) => c.forEach((m) => tone(ctx, music, { t: t + i * B * 1.5, dur: i === 2 ? 2.2 : B * 1.4, freq: mtof(m + 12), type: "sawtooth", gain: 0.03, cutoff: 3200, attack: 0.01, release: i === 2 ? 1.6 : 0.15, detune: rnd() * 12 })));
    for (let b = 0; b < Math.floor((S.pick.t1 - t) / B); b++) { const tb = t + b * B; kick(ctx, music, tb, 0.55); if (b % 2) { snare(ctx, music, tb, 0.15); clap(ctx, music, tb, 0.08); } hat(ctx, music, tb + B / 2, 0.035); }
    pad(ctx, music, t, S.pick.t1 - t, [57, 61, 64, 69], { gain: 0.022, cutoff: 1800, attack: 0.1, release: 0.6, type: "sawtooth" }); }
  // the results card: a tick per row
  for (let i = 0; i < 8; i++) click(ctx, sfx, S.pick.t0 + 0.25 + i * 0.07, 0.08);
  // CTA
  { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [45, 52, 57, 60], { gain: 0.03, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" }); [69, 72, 76, 81, 76].forEach((m, i) => piano(ctx, music, c.t0 + 0.6 + i * 0.9, m, 0.035, 2)); }
  music.gain.setTargetAtTime(0, dur - 0.6, 0.1);
}
function clamp(x, a = 0, b = 1) { return Math.max(a, Math.min(b, x)); }
