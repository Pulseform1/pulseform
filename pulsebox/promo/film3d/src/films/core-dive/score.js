// CORE DIVE: a bouncy blocky-game groove at 112 bpm in C (square-wave plucks, a round bass, light drums), with Dig Deep's
// own sounds on top where it has them (dig-deep.html sfx, lines 2102-2131): the dig crunch (noise + a falling square at
// 120 Hz), the ore pickup (triangle 700-1600 Hz and its fifth), the "cargo full" two-note buzz (300 then 220), the low-fuel
// alarm (880-660-880), coins (1320 + 1760 square), the cash run on selling, the buy blip (880 then 1320), the new-layer
// arpeggio (262-330-392-523), the win run. The drill is a buzzing saw; the thrusters a roaring filtered hiss. The core
// chamber drops into a hush with a slow heartbeat; the flash is a big hit; the wake is a bright chord; the thaw a warm pad.
import { mtof, rnd, tone, hiss, pad, kick, snare, hat, impact, whoosh, riser, braam, chime, click, heartbeat } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id);
  const BPM = 112, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (C major: C Am F G)
  const ROOT = [48, 45, 41, 43], QUAL = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pluck = (t, m, g = 1) => tone(ctx, music, { t, dur: 0.2, freq: mtof(m), type: "square", gain: 0.014 * g, attack: 0.002, release: 0.15, cutoff: 3000, cutoffTo: 900 });
  const arp = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.04; t += b / 2, i++) { const c = chordAt(t), q = QUAL[c], pat = [0, 1, 2, 1, 2, 1, 0, 2][i % 8]; pluck(t, ROOT[c] + 24 + q[pat] + (i % 8 === 6 ? 12 : 0), g); } };
  const bass = (t0, t1, g = 1) => { const st = Math.ceil(t0 / b) * b; for (let t = st, i = 0; t < t1 - 0.04; t += b, i++) { const c = chordAt(t); tone(ctx, music, { t, dur: b * 0.7, freq: mtof(ROOT[c] - 12 + (i % 2 ? 7 : 0)), type: "triangle", gain: 0.07 * g, attack: 0.004, release: 0.1 }); } };
  const drums = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st, i = Math.round(st / (b / 2)); t < t1 - 0.02; t += b / 2, i++) { const k = i % 8;
      if (k === 0 || k === 5) kick(ctx, music, t, 0.28 * g); if (k === 2 || k === 6) snare(ctx, music, t, 0.1 * g); hat(ctx, music, t, (k % 2 ? 0.014 : 0.009) * g); } };
  const MEL = [[72, 1], [76, 0.5], [79, 1], [76, 0.5], [77, 1], [76, 0.5], [74, 1.5], [72, 0.5], [74, 0.5], [76, 1], [79, 1], [81, 0.5], [79, 1.5]];
  const lead = (t0, t1, g = 1) => { let t = t0, i = 0; while (t < t1 - 0.1) { const [m, d] = MEL[i % MEL.length], len = Math.min(d * b, t1 - t);
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "triangle", gain: 0.03 * g, attack: 0.01, release: 0.08, vibrato: 5, vibratoDepth: 5 });
      tone(ctx, music, { t, dur: len * 0.85, freq: mtof(m), type: "square", gain: 0.007 * g, attack: 0.01, release: 0.06, cutoff: 2200 }); t += d * b; i++; } };
  const band = (t0, t1, g = 1, tune = false) => { if (t1 <= t0) return; arp(t0, t1, g); bass(t0, t1, g); drums(t0, t1, g); if (tune) lead(t0, t1, g); };
  const stab = (t, g = 1) => [60, 64, 67, 72].forEach((m, i) => tone(ctx, music, { t: t + i * 0.01, dur: 0.45, freq: mtof(m), type: "square", gain: 0.016 * g, cutoff: 2600, attack: 0.004, release: 0.3 }));

  // ---------------------------------------------------------------- the pod (the game's own sounds where it has them)
  const sq = (t, f, d, g, slide = 0, type = "square", pan = 0) => tone(ctx, sfx, { t, dur: d, freq: f, glideTo: slide ? Math.max(20, f + slide) : 0, type, gain: g, attack: 0.006, release: d * 0.8, pan });
  const dug = (t, g = 1) => { hiss(ctx, sfx, { t, dur: 0.12, gain: 0.12 * g, type: "lowpass", freq: 500 }); sq(t, 120, 0.08, 0.05 * g, -60); };
  const ore = (t, v) => { const f = 700 + Math.min(1, v / 1000) * 900; sq(t, f, 0.08, 0.07, 0, "triangle"); sq(t + 0.06, f * 1.5, 0.14, 0.06, 0, "triangle"); };
  const full = (t) => { sq(t, 300, 0.12, 0.06); sq(t + 0.12, 220, 0.2, 0.06); };
  const alarm = (t) => { sq(t, 880, 0.12, 0.05); sq(t + 0.15, 660, 0.12, 0.05); sq(t + 0.3, 880, 0.12, 0.05); };
  const coin = (t, i = 0) => { sq(t, 1320 + i * 40, 0.05, 0.03); sq(t + 0.04, 1760 + i * 40, 0.09, 0.028); };
  const cash = (t) => { hiss(ctx, sfx, { t, dur: 0.08, gain: 0.15, type: "highpass", freq: 5000 }); [1047, 1319, 1568, 2093].forEach((f, i) => sq(t + 0.05 + i * 0.05, f, 0.12, 0.04)); };
  const buy = (t) => { sq(t, 880, 0.08, 0.05); sq(t + 0.07, 1320, 0.18, 0.05); };
  const layer = (t) => [262, 330, 392, 523].forEach((f, i) => sq(t + i * 0.12, f, 0.5, 0.06, 0, "triangle"));
  const win = (t) => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => sq(t + i * 0.12, f, 0.4, 0.07, 0, "triangle"));
  const land = (t) => { sq(t, 90, 0.12, 0.12, -40, "sine"); hiss(ctx, sfx, { t, dur: 0.08, gain: 0.06, type: "lowpass", freq: 600 }); };
  const drill = (t0, t1, f = 60, g = 1) => { if (t1 - t0 < 0.05) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f, type: "sawtooth", gain: 0.03 * g, cutoff: 900, attack: 0.03, release: 0.05, vibrato: 22, vibratoDepth: 8 });
    hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.03 * g, freq: 900, q: 1.2, attack: 0.03, release: 0.05 }); };
  const thrust = (t0, t1, g = 1) => { hiss(ctx, sfx, { t: t0, dur: t1 - t0, gain: 0.12 * g, type: "lowpass", freq: 500, freqTo: 1600, attack: 0.08, release: 0.15 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 70, glideTo: 110, type: "sawtooth", gain: 0.02 * g, cutoff: 400, attack: 0.08, release: 0.1 }); };
  const cheer = (t0, d, g = 1) => { hiss(ctx, sfx, { t: t0, dur: d, gain: 0.05 * g, freq: 1300, q: 0.7, attack: 0.15, release: 0.6 }); for (let k = 0; k < 22; k++) { const t = t0 + rnd() * d * 0.8, f = 420 + rnd() * 420;
      tone(ctx, sfx, { t, dur: 0.3 + rnd() * 0.3, freq: f, glideTo: f * 1.25, type: "triangle", gain: 0.012 * g, attack: 0.03, release: 0.2, pan: rnd() * 1.4 - 0.7 }); } };
  const brr = (t, g = 1) => { for (let x = 0; x < 0.5; x += 0.035) sq(t + x, 300 + rnd() * 60, 0.03, 0.012 * g, 0, "square", 0.4); };

  // ===== hook: the cold planet in space: a hollow pad, a low hum; the dive is a whoosh into the giant depth counter
  { const s = S("hook"), h2 = line("h2").t; pad(ctx, music, s.t0, h2 - s.t0 + 0.4, [48, 55, 62, 67], { gain: 0.03, cutoff: 1400, attack: 0.4, release: 0.6, type: "triangle" }); hiss(ctx, sfx, { t: s.t0, dur: h2 - s.t0, gain: 0.02, freq: 3500, q: 0.4, attack: 0.5 });
    brr(wordT("h1", /^cold/i, 0.3)); for (let t = wordT("h1", /^sleep/i, 0.7); t < h2; t += 0.8) tone(ctx, sfx, { t, dur: 0.6, freq: 220, glideTo: 180, type: "sine", gain: 0.02, release: 0.5 });
    riser(ctx, music, h2 - 0.4, s.t1 - h2 + 0.4, 0.06); whoosh(ctx, sfx, h2 - 0.2, 1.0, 0.2); for (let i = 0; i < 10; i++) click(ctx, sfx, h2 + 0.2 + i * (s.t1 - h2 - 0.4) / 10, 0.08); impact(ctx, big, s.t1 - 0.25, 0.3); }
  // ===== the town and the slab: the groove comes in; Gus's helmet lamp blip; each layer name a pluck
  { const t0 = S("town").t0, t1 = S("full").t0; band(t0, t1, 0.85, true); }
  { const s = S("town"); stab(s.t0 + 0.05, 0.8); buy(wordT("s1", /^gus/i)); dug(wordT("s1", /^rusty/i), 0.6); brr(s.t0 + 0.6, 0.7); }
  { const s = S("slab"), tn = wordT("s2", /^ten/i); stab(wordT("s2", /^dig/i, 0.3), 1); whoosh(ctx, sfx, tn - 0.5, 1.2, 0.15); for (let L = 0; L < 10; L++) tone(ctx, sfx, { t: tn + 0.25 + L * 0.13, dur: 0.16, freq: mtof(72 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][L]), type: "triangle", gain: 0.035, release: 0.1 }); }
  // ===== digging: drill buzz, the dig crunch per block, the ore pickups (Coal 4, Copper 9, Tin 15, Iron 24 coins: lines 353-356)
  { const s = S("dig"); drill(s.t0 + 0.2, s.t1, 58); for (let t = s.t0 + 0.45; t < s.t1 - 0.1; t += 0.55) dug(t); sq(wordT("s3", /^never/i), 160, 0.18, 0.05, -50); }
  { const s = S("ores"); drill(s.t0, s.t1, 62); [[/^coal/i, 4], [/^copper/i, 9], [/^red/i, 0], [/^tin/i, 15], [/^iron/i, 24]].forEach(([re, v]) => { const t = wordT("s4", re); dug(t - 0.15); if (v) ore(t, v); else layer(t); }); }
  // ===== trouble: the band drops; the full buzz, then the low-fuel alarm, a tense low pulse
  { const s = S("full"), cf = wordT("s5", /^cargo/i), fu = wordT("s5", /^fuel/i); full(cf); tone(ctx, music, { t: s.t0, dur: s.dur, freq: mtof(36), type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.1, release: 0.2 }); for (let t = fu; t < s.t1 + 0.2; t += 0.7) alarm(t); for (let t = s.t0; t < s.t1; t += b) kick(ctx, music, t, 0.14); }
  // ===== thrusters: a roar up the tunnel, the countdown beeps on each number, riser
  { const s = S("fly"), th = wordT("s6", /^thrusters/i), w3 = wordT("s7", /^three/i), w2 = wordT("s7", /^two/i), w1 = wordT("s7", /^one/i); thrust(th - 0.25, s.t1 + 0.1, 1); riser(ctx, music, th, s.t1 - th, 0.06); impact(ctx, big, th - 0.2, 0.18);
    bass(th, s.t1, 0.7); for (let t = Math.ceil(th / (b / 2)) * (b / 2); t < s.t1; t += b / 2) kick(ctx, music, t, 0.16); [w3, w2, w1].forEach((t, i) => { sq(t, 660 - i * 110, 0.14, 0.05); alarm(t + 0.02); }); }
  // ===== the pad: the landing thud, the green-light chime, a sigh of relief; selling: cash + coins; buying: buy blips
  { const s = S("pad"); land(s.t0 + 0.15); stab(s.t0 + 0.2, 1.1); tone(ctx, sfx, { t: wordT("s8", /^drop/i), dur: 0.25, freq: 900, glideTo: 600, type: "sine", gain: 0.04, release: 0.2 }); hiss(ctx, sfx, { t: s.t0 + 0.2, dur: 0.6, gain: 0.05, type: "lowpass", freq: 900, freqTo: 200 }); }
  { const t0 = S("pad").t0 + 0.25, t1 = S("corelayer").t0; band(t0, t1, 0.9, true); }
  { const s = S("shop"); cash(wordT("s9", /^sell/i)); for (let i = 0; i < 8; i++) coin(wordT("s9", /^sell/i) + 0.3 + i * 0.09, i); buy(wordT("s9", /^drill/i)); buy(wordT("s9", /^hull/i)); }
  // ===== the montage: the drill a little higher each trip; the new-layer arp at each layer banner; riser to the core
  { const s = S("deeper"); drill(s.t0, s.t1, 70, 0.9); layer(s.t0 + 0.2); layer(wordT("s10", /^deeper/i, 0.2)); riser(ctx, music, s.t0, s.dur, 0.06); for (let t = s.t0 + 0.3; t < s.t1; t += 0.45) dug(t, 0.7); }
  // ===== the core layer: the band falls away into a hush; a slow heartbeat from the sleeping heart (the core's own banner arp)
  { const t0 = S("corelayer").t0, t1 = S("touch").t1; layer(t0 + 0.1); tone(ctx, music, { t: t0, dur: t1 - t0 + 0.3, freq: mtof(33), type: "sawtooth", gain: 0.035, cutoff: 260, attack: 0.3, release: 0.3 });
    pad(ctx, music, t0, t1 - t0, [57, 64, 69, 72], { gain: 0.018, cutoff: 1200, attack: 0.6, release: 0.4, type: "triangle" }); for (let t = t0 + 0.6; t < t1; t += 1.1) heartbeat(ctx, sfx, t, 0.3); }
  { const s = S("stardrill"), sd = wordT("s12", /^star/i); chime(ctx, sfx, sd, 0.05); drill(sd, s.t1, 90, 0.8); sq(sd + 0.1, 1000, 0.12, 0.06, 400, "triangle"); }
  { const s = S("touch"); tone(ctx, sfx, { t: wordT("s13", /^touched/i), dur: 0.8, freq: 1200, glideTo: 1500, type: "sine", gain: 0.03, release: 0.6 }); riser(ctx, music, s.t0 + 0.3, s.t1 - s.t0 - 0.2, 0.05); }
  // ===== flash, hum, wake
  { const s = S("hum"), fl = wordT("s14", /^flashed/i), hm = wordT("s14", /^hummed/i); impact(ctx, big, fl, 0.35); hiss(ctx, sfx, { t: fl, dur: 0.4, gain: 0.08, type: "highpass", freq: 3000 });
    tone(ctx, music, { t: hm, dur: s.t1 - hm + 0.3, freq: mtof(45), type: "sawtooth", gain: 0.04, cutoff: 700, attack: 0.2, release: 0.2, vibrato: 4, vibratoDepth: 12 }); riser(ctx, music, hm, s.t1 - hm + 0.1, 0.07); }
  { const s = S("wake"), wk = wordT("s15", /^woke/i); braam(ctx, big, wk, 36, 0.12); impact(ctx, big, wk, 0.3); win(wk + 0.1); pad(ctx, music, wk, s.t1 - wk + 0.3, [48, 55, 60, 64, 67, 72], { gain: 0.03, cutoff: 3000, attack: 0.05, release: 0.3 }); }
  // ===== warm light rising: a warm pad and the groove again with the tune; the thaw; the cheer
  { const s = S("rise"); whoosh(ctx, sfx, s.t0, 1.6, 0.2); riser(ctx, music, s.t0, s.dur, 0.05); pad(ctx, music, s.t0, s.dur + S("thaw").dur, [48, 55, 60, 64, 67], { gain: 0.025, cutoff: 2000, attack: 0.5, release: 0.6 }); arp(s.t0, s.t1, 0.8); }
  { const t0 = S("thaw").t0, t1 = S("cheer").t1; band(t0, t1, 1, true); chime(ctx, sfx, t0 + 0.2, 0.05); }
  { const s = S("cheer"); cheer(s.t0, s.dur + 0.8, 1.3); stab(s.t0 + 0.05, 1.2); }
  // ===== the twist: the band stops dead; one sad "nope" blip, a fuel gauge tick
  { const s = S("twist"), st = wordT("s19", /^still/i); tone(ctx, music, { t: s.t0, dur: 0.35, freq: mtof(60), glideTo: mtof(36), type: "sawtooth", gain: 0.04, cutoff: 1500, release: 0.1 });
    sq(st, 160, 0.18, 0.05, -50); sq(wordT("s19", /^down/i, 0.6), 200, 0.3, 0.04, -60, "triangle"); for (let i = 0; i < 3; i++) click(ctx, sfx, s.t0 + 0.6 + i * 0.35, 0.06);
    tone(ctx, sfx, { t: s.t1 - 0.5, dur: 0.5, freq: 523, glideTo: 392, type: "triangle", gain: 0.035, release: 0.3 }); }
  // ===== end card
  { const s = S("cta"); band(s.t0, dur - 0.4, 0.85, true); stab(s.t0 + 0.05, 1); coin(s.t0 + 0.1); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
