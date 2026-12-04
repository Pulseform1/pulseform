// THE PIE THIEF sound. A sneaky little detective theme (walking upright-bass plucks, brushed snare, vibraphone, a
// muted clarinet-ish lead) for the case: counting slices, the suspects (a rubber-stamp thunk and a red-pen scratch
// for each X, an "ACHOO"), the trap (sprinkled flour, the door bell). Then the storm night: rain on the windows,
// thunder, a clock ticking, a low drone; the bell that never rings is a held breath; a flashlight click; tension
// strings over the footprints; the wind through the open window. Outside, loud rain and a slow sad piano for the boy.
// Gus behind her is a thunder crack and a stab. From "he'd known the whole time" the music turns warm (piano and
// strings in F), LOSING becomes LEAVING with a swish and a chime, the idea is a "ding", and the last part is the
// detective theme played happy, with the bell ringing as the door opens.
import { mtof, rnd, tone, hiss, pad, piano, impact, whoosh, click, riser, kick, snare, hat, clap, step, chime, ping, heartbeat } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const S = Object.fromEntries(tl.shots.map((s) => [s.id, s]));
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (s, id, re, frac) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : s.t0 + s.dur * frac; };
  const end = (s) => s.t0 + s.dur;
  const span = (a, b) => (S[a] && S[b] ? [S[a].t0, end(S[b])] : null);

  // ------------------------------------------------------------------ instruments
  const bassP = (t, m, g = 0.1, d = 0.32) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.003, release: d * 0.8, cutoff: 650 }); tone(ctx, music, { t, dur: 0.04, freq: mtof(m) * 4, gain: g * 0.06, attack: 0.001, release: 0.03 }); };
  const vibe = (t, m, g = 0.03, d = 1.4) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.003, release: d * 0.9 }); tone(ctx, music, { t, dur: d * 0.4, freq: mtof(m) * 4, gain: g * 0.08, attack: 0.002, release: d * 0.3 }); };
  const clar = (t, m, d, g = 0.024) => { tone(ctx, music, { t, dur: d, freq: mtof(m), type: "square", gain: g * 0.45, attack: 0.03, release: 0.1, cutoff: 1300 }); tone(ctx, music, { t, dur: d, freq: mtof(m), type: "triangle", gain: g, attack: 0.025, release: 0.1 }); };
  const brush = (t, g = 0.012, d = 0.12) => hiss(ctx, music, { t, dur: d, gain: g, type: "bandpass", freq: 5200, q: 0.6, attack: 0.01, release: d * 0.8 });
  const ep = (t, m, g = 0.04, d = 1.2) => { tone(ctx, music, { t, dur: d, freq: mtof(m), gain: g, attack: 0.004, release: d * 0.9 }); tone(ctx, music, { t, dur: d * 0.5, freq: mtof(m) * 2, gain: g * 0.22, attack: 0.003, release: d * 0.4 }); };

  // the detective theme (D minor), from t0 to t1; mood 'sneak' | 'happy'
  const WALK = [50, 53, 55, 56, 57, 55, 53, 52, 50, 48, 46, 45, 50, 53, 57, 55];
  const TUNE = [[0, 62, 0.5], [0.75, 65, 0.25], [1, 64, 0.5], [1.5, 62, 0.5], [2, 69, 1.25], [4, 67, 0.5], [4.5, 65, 0.5], [5, 64, 0.5], [5.5, 61, 0.5], [6, 62, 1.5]];
  const theme = (t0, t1, { g = 1, bpm = 112, mood = "sneak", lead = true } = {}) => {
    const b = 60 / bpm, happy = mood === "happy";
    for (let i = 0, t = t0; t < t1 - 0.05; i++, t += b) {
      const m = happy ? [53, 57, 60, 57, 58, 62, 65, 62, 53, 57, 60, 57, 55, 59, 60, 64][i % 16] : WALK[i % 16];
      bassP(t, m - 12, 0.09 * g);
      brush(t + b * 0.5, 0.008 * g); if (i % 2 === 1) brush(t, 0.013 * g, 0.18);
      if (i % 4 === 0) vibe(t, (happy ? [65, 69, 72, 69] : [62, 65, 69, 65])[Math.floor(i / 4) % 4], 0.02 * g, b * 3);
    }
    if (!lead) return;
    for (let r = t0 + b * 4; r < t1 - b * 8; r += b * 16) TUNE.forEach(([o, m, d]) => { const t = r + o * b; if (t + d * b < t1) (happy ? vibe(t, m + 3, 0.028 * g, d * b * 1.4) : clar(t, m, d * b * 0.92, 0.022 * g)); });
  };
  const rain = (t, d, g = 1, inside = true) => { if (d <= 0) return; hiss(ctx, sfx, { t, dur: d, gain: (inside ? 0.016 : 0.05) * g, type: inside ? "lowpass" : "bandpass", freq: inside ? 1100 : 3000, q: 0.5, attack: 0.2, release: 0.3 });
    if (!inside) hiss(ctx, sfx, { t, dur: d, gain: 0.025 * g, type: "lowpass", freq: 450, attack: 0.2, release: 0.3 });
    for (let x = t; x < t + d; x += 0.05 + rnd() * 0.06) hiss(ctx, sfx, { t: x, dur: 0.01, gain: (inside ? 0.008 : 0.02) * g * rnd(), type: "highpass", freq: inside ? 2600 : 5000, pan: rnd() * 1.6 - 0.8 }); };
  const thunder = (t, g = 1, crack = false) => { if (crack) { hiss(ctx, big, { t, dur: 0.35, gain: 0.18 * g, type: "highpass", freq: 1200, attack: 0.002, release: 0.3 }); impact(ctx, big, t, 0.3 * g); }
    hiss(ctx, big, { t: t + (crack ? 0.05 : 0.2), dur: 3.2, gain: 0.09 * g, type: "lowpass", freq: 260, attack: 0.25, release: 2.4 }); tone(ctx, big, { t: t + 0.1, dur: 2.5, freq: 42, glideTo: 30, gain: 0.08 * g, attack: 0.2, release: 2 }); };
  const tick = (t0, t1, g = 0.03, every = 0.5) => { for (let t = t0, i = 0; t < t1; t += every, i++) { tone(ctx, sfx, { t, dur: 0.03, freq: i % 2 ? 2400 : 2000, gain: g, attack: 0.001, release: 0.025 }); hiss(ctx, sfx, { t, dur: 0.01, gain: g * 0.4, type: "highpass", freq: 4000 }); } };
  const bellRing = (t, g = 0.06, n = 4) => { for (let i = 0; i < n; i++) { const x = t + i * 0.16, k = g * Math.pow(0.72, i); [1, 2.4, 3.9, 5.6].forEach((r, j) => tone(ctx, sfx, { t: x, dur: 1.3 - j * 0.2, freq: 1760 * r, gain: k / (j + 1.5), attack: 0.001, release: 1.1 - j * 0.2, pan: 0.2 })); } };
  const stamp = (t, g = 0.14) => { tone(ctx, sfx, { t, dur: 0.15, freq: 120, glideTo: 60, gain: g, attack: 0.002, release: 0.12 }); hiss(ctx, sfx, { t, dur: 0.06, gain: g * 0.5, type: "lowpass", freq: 900 }); };
  const scratch = (t, d = 0.35, g = 0.03) => { hiss(ctx, sfx, { t, dur: d * 0.45, gain: g, type: "bandpass", freq: 3200, freqTo: 4200, q: 2, attack: 0.01, release: 0.05 }); hiss(ctx, sfx, { t: t + d * 0.5, dur: d * 0.45, gain: g, type: "bandpass", freq: 3600, freqTo: 2800, q: 2, attack: 0.01, release: 0.05 }); };
  const dunDun = (t, g = 0.07) => { [0, 0.42].forEach((d, i) => { piano(ctx, music, t + d, 38 + i * -1, g * 1.4, 1.6); piano(ctx, music, t + d, 50 + i * -1, g, 1.6); tone(ctx, music, { t: t + d, dur: 0.9, freq: mtof(50 - i), type: "sawtooth", gain: g * 0.25, attack: 0.01, release: 0.6, cutoff: 800 }); }); };
  const sneeze = (t, g = 0.06) => { hiss(ctx, sfx, { t, dur: 0.35, gain: g * 0.4, type: "bandpass", freq: 1500, freqTo: 2500, q: 1, attack: 0.2, release: 0.05 }); hiss(ctx, sfx, { t: t + 0.36, dur: 0.22, gain: g * 1.4, type: "bandpass", freq: 3000, freqTo: 1200, q: 0.8, attack: 0.003, release: 0.2 }); tone(ctx, sfx, { t: t + 0.36, dur: 0.2, freq: 420, glideTo: 220, type: "sawtooth", gain: g * 0.3, attack: 0.003, release: 0.15, cutoff: 1400 }); };
  const drone = (t, d, g = 1) => pad(ctx, music, t, d, [38, 45, 50], { gain: 0.016 * g, cutoff: 420, attack: 1.0, release: 0.8 });
  const trem = (t, d, ms, g = 0.012) => { for (let x = t; x < t + d; x += 0.07) ms.forEach((m) => tone(ctx, music, { t: x, dur: 0.07, freq: mtof(m), type: "sawtooth", gain: g * clamp((x - t) / d * 1.5 + 0.3), attack: 0.01, release: 0.05, cutoff: 1800 })); };
  const warm = (t, d, ch, g = 0.022) => { pad(ctx, music, t, d, ch, { gain: g, cutoff: 1300, attack: 0.7, release: 0.8, type: "sawtooth" }); };
  const sadPiano = (t0, t1, g = 0.03) => { const ns = [69, 67, 65, 64, 62, 64, 65, 57], b = 0.62; let i = 0; for (let t = t0 + 0.2; t < t1 - 0.3; t += b, i++) { piano(ctx, music, t, ns[i % ns.length], g, 2); if (i % 4 === 0) piano(ctx, music, t, [50, 46, 43, 45][Math.floor(i / 4) % 4], g * 0.9, 3); } };

  // ------------------------------------------------------------------ the cold open: the pie, the locked door
  if (S.hook) { const s = S.hook, tv = wordT(s, "h1", /^disappear/i, 0.6); rain(s.t0, s.dur + 0.2, 0.9); tick(s.t0 + 0.1, end(s), 0.018);
    drone(s.t0, s.dur + 0.3); vibe(s.t0 + 0.2, 62, 0.028, 2); vibe(s.t0 + 0.9, 65, 0.024, 2);
    whoosh(ctx, sfx, tv - 0.08, 0.2, 0.05); tone(ctx, sfx, { t: tv, dur: 0.12, freq: 900, glideTo: 1800, gain: 0.04, attack: 0.002, release: 0.1 }); piano(ctx, music, tv + 0.05, 38, 0.08, 2.5); piano(ctx, music, tv + 0.05, 49, 0.05, 2.5); }
  if (S.hook2) { const s = S.hook2; rain(s.t0, s.dur + 0.2, 1.1); thunder(s.t0 + 0.3, 0.6); tick(s.t0, end(s), 0.018);
    click(ctx, sfx, s.t0 + 0.25, 0.12); tone(ctx, sfx, { t: s.t0 + 0.27, dur: 0.08, freq: 260, gain: 0.05, release: 0.06 }); bassP(s.t0 + 0.6, 38, 0.12, 1.5); vibe(s.t0 + 0.6, 61, 0.022, 2.4); }

  // ------------------------------------------------------------------ the case (the detective theme)
  { const sp = span("count", "mayor"); if (sp) theme(sp[0] + 0.1, sp[1] + 0.1, { g: 1 }); }
  if (S.count) { const s = S.count, per = Math.min(0.42, (s.dur * 0.62) / 8);
    for (let j = 0; j < 8; j++) tone(ctx, sfx, { t: s.t0 + 0.5 + j * per, dur: 0.12, freq: mtof(72 + [0, 2, 4, 5, 7, 9, 11, 12][j]), type: "triangle", gain: 0.025, attack: 0.002, release: 0.1 });
    chime(ctx, sfx, wordT(s, "s1", /^eight/i, 0.85), 0.04); }
  if (S.morning) { const s = S.morning, ts = wordT(s, "s2", /^seven/i, 0.6); dunDun(ts, 0.07); for (let i = 0; i < 3; i++) tone(ctx, sfx, { t: s.t0 + 0.2 + i * 0.4, dur: 0.15, freq: 2600 + rnd() * 900, glideTo: 3200, gain: 0.008, release: 0.1 }); }
  if (S.rosie) { const s = S.rosie, tc = wordT(s, "s3", /^case/i, 0.7); whoosh(ctx, sfx, tc - 0.2, 0.3, 0.05); [74, 77, 81].forEach((m, i) => vibe(tc + i * 0.08, m, 0.03, 1.4)); }
  if (S.sheriff) { const s = S.sheriff, tx = wordT(s, "s4", /^town/i, 0.7); stamp(s.t0 + 0.1); scratch(tx + 0.05); tone(ctx, sfx, { t: tx + 0.4, dur: 0.3, freq: 420, glideTo: 300, type: "triangle", gain: 0.03, release: 0.2 }); }
  if (S.mayor) { const s = S.mayor, ta = wordT(s, "s5", /^apple/i, 0.7); stamp(s.t0 + 0.1); sneeze(ta - 0.36); scratch(ta + 0.25); }

  // ------------------------------------------------------------------ the trap
  { const sp = span("trap", "flour"); if (sp) theme(sp[0], sp[1] - (S.flour ? S.flour.dur - (wordT(S.flour, "s7", /^bell/i, 0.5) - S.flour.t0) + 0.1 : 0), { g: 0.85, bpm: 120, lead: false }); }
  if (S.trap) { const s = S.trap; [62, 65, 69, 72].forEach((m, i) => vibe(s.t0 + 0.3 + i * 0.2, m, 0.022, 1.2)); }
  if (S.flour) { const s = S.flour, tb = wordT(s, "s7", /^bell/i, 0.5) - 0.15;
    for (let t = s.t0 + 0.1; t < tb - 0.1; t += 0.09) hiss(ctx, sfx, { t, dur: 0.07, gain: 0.006 + rnd() * 0.006, type: "highpass", freq: 3500, pan: -0.2 });
    for (let t = s.t0 + 0.15; t < tb - 0.1; t += 0.4) step(ctx, sfx, t, 0.02); bellRing(tb, 0.06, 4); }

  // ------------------------------------------------------------------ the storm night
  { const sp = span("hide", "who"); if (sp) { rain(sp[0], sp[1] - sp[0] + 0.3, 1.0); drone(sp[0], sp[1] - sp[0], 1); } }
  if (S.hide) { const s = S.hide; thunder(s.t0 + s.dur * 0.62, 0.8, true); tick(s.t0, end(s), 0.02); vibe(s.t0 + 0.3, 62, 0.018, 2.4); vibe(s.t0 + 1.4, 60, 0.018, 2.4); }
  if (S.three) { const s = S.three, tb = wordT(s, "s9", /^bell/i, 0.55) - 0.2; tick(s.t0, tb, 0.04, 0.5); tone(ctx, sfx, { t: tb - 0.2, dur: 0.6, freq: mtof(81), gain: 0.012, attack: 0.3, release: 0.2 }); heartbeat(ctx, sfx, tb + 0.4, 0.12); heartbeat(ctx, sfx, tb + 1.4, 0.1); }
  if (S.gone) { const s = S.gone, tg = wordT(s, "s10", /^gone/i, 0.6); click(ctx, sfx, s.t0 + 0.05, 0.15); trem(s.t0 + 0.1, tg - s.t0, [62, 63], 0.008); dunDun(tg, 0.06); }
  if (S.prints) { const s = S.prints; trem(s.t0, s.dur, [74, 75], 0.007); heartbeat(ctx, sfx, s.t0 + 0.3, 0.1); heartbeat(ctx, sfx, s.t0 + 1.3, 0.1);
    const tt = wordT(s, "s11", /^tiny/i, 0.7); [86, 89].forEach((m, i) => tone(ctx, sfx, { t: tt + i * 0.12, dur: 0.4, freq: mtof(m), gain: 0.012, release: 0.35 })); }
  if (S.window) { const s = S.window, tw = wordT(s, "s12", /^window/i, 0.7) - 0.35; trem(s.t0, s.dur, [57, 58], 0.007); whoosh(ctx, sfx, tw - 0.3, 0.5, 0.06);
    hiss(ctx, sfx, { t: tw - 0.1, dur: end(s) - tw + 0.4, gain: 0.03, type: "bandpass", freq: 700, freqTo: 1100, q: 0.8, attack: 0.3, release: 0.4 }); thunder(s.t0 + s.dur * 0.78, 0.7, true); }
  // outside: loud rain, the slow sad piano
  { const sp = span("boy", "soaked"); if (sp) { rain(sp[0], sp[1] - sp[0] + 0.2, 1.1, false); sadPiano(sp[0], sp[1] + 0.3, 0.03); pad(ctx, music, sp[0], sp[1] - sp[0] + 0.4, [50, 57, 62], { gain: 0.014, cutoff: 700, attack: 0.8, release: 0.6 }); } }
  if (S.boy) thunder(S.boy.t0 + S.boy.dur * 0.2, 0.9, true);
  if (S.turn) { const s = S.turn; for (let t = s.t0 + s.dur * 0.6; t < end(s); t += 0.32) step(ctx, sfx, t, 0.03); trem(s.t0, s.dur, [62, 63], 0.006); }
  if (S.gusthere) { const s = S.gusthere, tb = s.t0 + Math.min(0.55, s.dur * 0.25); thunder(tb, 1.1, true); impact(ctx, big, tb, 0.25);
    [38, 39, 50, 51, 62].forEach((m) => tone(ctx, music, { t: tb, dur: 1.4, freq: mtof(m), type: "sawtooth", gain: 0.03, attack: 0.005, release: 1.2, cutoff: 1600 })); }
  // the warm turn
  if (S.knew) { const s = S.knew; warm(s.t0 + 0.2, s.dur + 0.4, [53, 57, 60], 0.018); [72, 69, 65].forEach((m, i) => piano(ctx, music, s.t0 + 0.4 + i * 0.55, m, 0.026, 2.4)); }
  if (S.who) { const s = S.who; warm(s.t0, s.dur + 0.4, [50, 57, 60, 65], 0.02); [62, 65, 69, 67].forEach((m, i) => piano(ctx, music, s.t0 + 0.2 + i * 0.5, m, 0.026, 2.4)); }
  if (S.leaving) { const s = S.leaving, tl2 = wordT(s, "s19", /^leaving/i, 0.65); rain(s.t0, s.dur, 0.6); warm(s.t0, s.dur + 0.4, [46, 53, 57, 62], 0.022);
    [65, 69, 72, 74].forEach((m, i) => piano(ctx, music, s.t0 + 0.2 + i * 0.45, m, 0.028, 2.4)); scratch(tl2 - 0.1, 0.25, 0.025); whoosh(ctx, sfx, tl2 + 0.05, 0.3, 0.05); chime(ctx, sfx, tl2 + 0.25, 0.05);
    tone(ctx, sfx, { t: s.t0 + 0.9, dur: 0.06, freq: 1300, gain: 0.02, release: 0.05 }); }
  if (S.idea) { const s = S.idea, ti = wordT(s, "s20", /^idea/i, 0.7); rain(s.t0, s.dur, 0.6); ping(ctx, sfx, ti, 0.07); [72, 76, 79, 84].forEach((m, i) => vibe(ti + 0.1 + i * 0.09, m, 0.024, 1.2)); warm(s.t0, s.dur + 0.3, [53, 60, 65, 69], 0.016); }
  // the next night: the happy theme, the bell as the door opens
  { const sp = span("sign", "ask"); if (sp) { theme(sp[0] + 0.1, sp[1] + 0.3, { mood: "happy", bpm: 116, g: 0.95 }); rain(sp[0], sp[1] - sp[0], 0.35); } }
  if (S.sign) { const s = S.sign, td = wordT(s, "s21", /^door/i, 0.7) - 0.4; bellRing(td, 0.05, 3); tone(ctx, sfx, { t: td - 0.1, dur: 0.5, freq: 180, glideTo: 140, type: "triangle", gain: 0.02, release: 0.4 }); }
  if (S.eatsfree) { const s = S.eatsfree; chime(ctx, sfx, s.t0 + 0.2, 0.05); warm(s.t0, s.dur + 0.3, [53, 57, 60, 65], 0.012); }
  if (S.stool) { const s = S.stool; for (let i = 0; i < 4; i++) tone(ctx, sfx, { t: s.t0 + 0.3 + i * 0.7 + rnd() * 0.2, dur: 0.04, freq: 2800 + rnd() * 800, gain: 0.008, release: 0.03 }); }
  if (S.eight) { const s = S.eight, t2 = wordT(s, "s24", /^two/i, 0.7); chime(ctx, sfx, s.t0 + 0.1, 0.035); [0.45, 0.6].forEach((d) => snare(ctx, music, t2 + d, 0.07)); kick(ctx, music, t2 + 0.45, 0.12); hat(ctx, music, t2 + 0.8, 0.05); bellRing(t2 + 0.1, 0.03, 2); }
  if (S.ask) { const s = S.ask; for (let t = s.t0; t < end(s); t += 60 / 116) kick(ctx, music, t, 0.08); }

  // ------------------------------------------------------------------ the ending card
  if (S.cta) { const c = S.cta; impact(ctx, big, c.t0, 0.2); pad(ctx, music, c.t0, dur - c.t0, [53, 57, 60, 65], { gain: 0.022, cutoff: 1200, attack: 0.6, release: 1, type: "triangle" });
    [72, 76, 79, 84, 79].forEach((m, i) => vibe(c.t0 + 0.5 + i * 0.7, m, 0.024, 1.4)); for (let t = c.t0 + 0.5, i = 0; t < dur - 0.5; t += 0.6, i++) brush(t, 0.01);
    bellRing(dur - 1.4, 0.03, 2); }
}
