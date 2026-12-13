// LAST FLOOR: a slow horror cue in D minor (a low ticking pulse, a cold detuned pad, a broken music box for the dolls),
// over the hum of strip lights; and the game's own sounds re-made: the fuse pickup, the elevator hum and its ding, the
// flashlight click, the camera flash, the locker, the Hollow's steps and shriek. Every scare is set up with a drop to
// near-silence (only the hum, then not even that), then the sting.
import { mtof, rnd, tone, hiss, pad, kick, impact, whoosh, riser, braam, chime, click, heartbeat, groan, step, screech, buzz, glitch } from "../../audio.js";

export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S = (id) => shot(id), Ln = (id) => line(id), End = (id) => Ln(id).t + Ln(id).edur;
  const BPM = 84, b = 60 / BPM;

  // ---------------------------------------------------------------- the cue (D minor: Dm, Bb, Gm, A)
  const ROOT = [38, 34, 31, 33], QUAL = [[0, 3, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]];
  const chordAt = (t) => Math.floor(Math.max(0, t) / (b * 4)) % 4;
  const pulse = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 2)) * (b / 2); for (let t = st; t < t1 - 0.04; t += b / 2) { const c = chordAt(t);
      tone(ctx, music, { t, dur: b * 0.3, freq: mtof(ROOT[c]), type: "sawtooth", gain: 0.05 * g, cutoff: 480, cutoffTo: 180, attack: 0.004, release: 0.08 }); } };
  const tick = (t0, t1, g = 1) => { const st = Math.ceil(t0 / (b / 4)) * (b / 4); for (let t = st, i = 0; t < t1 - 0.02; t += b / 4, i++) hiss(ctx, music, { t, dur: 0.02, gain: (i % 4 === 2 ? 0.026 : 0.01) * g, type: "highpass", freq: 6500 }); };
  const drone = (t0, t1, g = 1) => { for (let t = Math.floor(t0 / (b * 4)) * b * 4; t < t1; t += b * 4) { const c = chordAt(t + 0.01), a = Math.max(t, t0), e = Math.min(t + b * 4, t1); if (e - a < 0.1) continue;
      pad(ctx, music, a, e - a, QUAL[c].map((q) => ROOT[c] + 24 + q).concat([ROOT[c] + 12, ROOT[c] + 25]), { gain: 0.014 * g, cutoff: 850, attack: 0.3, release: 0.4 }); } };
  const BOX = [74, 77, 81, 80, 77, 76, 74, 73];
  const musicBox = (t0, t1, g = 1, wob = 0) => { let i = 0; for (let t = Math.ceil(t0 / b) * b; t < t1 - 0.1; t += b, i++) { const f = mtof(BOX[i % 8] + 12) * (1 + wob * (rnd() - 0.5) * 0.03);
      tone(ctx, music, { t, dur: 1.2, freq: f, glideTo: f * (1 - wob * 0.02), type: "sine", gain: 0.02 * g, attack: 0.002, release: 1.1 }); tone(ctx, music, { t, dur: 0.6, freq: f * 2.006, type: "sine", gain: 0.006 * g, attack: 0.002, release: 0.5 }); } };
  const drums = (t0, t1, g = 1) => { for (let t = Math.ceil(t0 / b) * b, i = 0; t < t1 - 0.05; t += b, i++) { if (i % 2 === 0) kick(ctx, music, t, 0.28 * g); else hiss(ctx, music, { t, dur: 0.12, gain: 0.05 * g, freq: 1600, q: 0.8 }); } };
  const cue = (t0, t1, g = 1, box = false, dr = false) => { if (t1 - t0 < 0.1) return; pulse(t0, t1, g); drone(t0, t1, g); tick(t0, t1, g); if (box) musicBox(t0, t1, g); if (dr) drums(t0, t1, g); };
  const low = (t0, t1, g = 1) => { if (t1 - t0 > 0.1) tone(ctx, music, { t: t0, dur: t1 - t0, freq: mtof(26), glideTo: mtof(25), type: "sawtooth", gain: 0.04 * g, cutoff: 240, attack: 0.4, release: 0.1 }); };
  const hit = (t, g = 1) => { kick(ctx, music, t, 0.4 * g); [38, 45, 50, 53].forEach((m, i) => tone(ctx, music, { t: t + i * 0.008, dur: 0.6, freq: mtof(m), type: "sawtooth", gain: 0.022 * g, cutoff: 1700, attack: 0.004, release: 0.45 })); };
  const tapeStop = (t, d = 0.4) => tone(ctx, music, { t, dur: d, freq: mtof(62), glideTo: mtof(38), type: "sawtooth", gain: 0.05, cutoff: 1500, attack: 0.002, release: 0.1 });
  const tapeRewind = (t, d) => { for (let x = t; x < t + d; x += 0.06) tone(ctx, sfx, { t: x, dur: 0.06, freq: 900 + (x - t) / d * 1400, glideTo: 1400 + (x - t) / d * 1400, type: "sine", gain: 0.018, release: 0.04 }); hiss(ctx, sfx, { t, dur: d, gain: 0.05, freq: 3000, q: 0.5 }); };

  // ---------------------------------------------------------------- the building and the game's sounds
  const hum = (t0, t1, g = 1) => { if (t1 - t0 < 0.05) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 120, type: "sawtooth", gain: 0.006 * g, cutoff: 900, attack: 0.15, release: 0.1 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 240.6, type: "sine", gain: 0.004 * g, attack: 0.15, release: 0.1 }); };
  const flicker = (t, d, g = 1) => { for (let x = t; x < t + d; x += 0.06 + rnd() * 0.09) buzz(ctx, sfx, x, 0.03 + rnd() * 0.04, 0.03 * g); };
  const sting = (t, g = 1) => { [196, 207, 277, 294].forEach((f, i) => tone(ctx, sfx, { t, dur: 1.1, freq: f * 1.06, glideTo: f * 1.02, type: "sawtooth", gain: 0.05 * g, cutoff: 4200, attack: 0.004, release: 0.9, pan: (i - 1.5) * 0.3 }));
    hiss(ctx, sfx, { t, dur: 0.5, gain: 0.2 * g, type: "highpass", freq: 3000, release: 0.4 }); tone(ctx, sfx, { t, dur: 0.9, freq: 2600, glideTo: 520, type: "sawtooth", gain: 0.03 * g, cutoff: 5000, release: 0.6 }); impact(ctx, big, t, 0.45 * g); };
  const shriek = (t, d = 0.9, g = 1) => { screech(ctx, sfx, t, d, 0.1 * g); [330, 349, 466].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.02, dur: d, freq: f, glideTo: f * 0.7, type: "sawtooth", gain: 0.03 * g, cutoff: 3200, attack: 0.02, release: d * 0.5 })); hiss(ctx, sfx, { t, dur: d * 0.8, gain: 0.08 * g, freq: 2400, freqTo: 900, q: 0.8, release: 0.3 }); };
  const heavy = (t, g = 1) => { step(ctx, big, t, 0.16 * g); tone(ctx, big, { t, dur: 0.18, freq: 55, glideTo: 36, gain: 0.12 * g, release: 0.15 }); };
  const creak = (t, d, g = 1) => { for (let x = t; x < t + d; x += 0.05 + rnd() * 0.05) tone(ctx, sfx, { t: x, dur: 0.04, freq: 140 + rnd() * 160, type: "square", gain: 0.012 * g, cutoff: 900, release: 0.03 }); };
  const sniff = (t, g = 1) => { for (let i = 0; i < 2; i++) hiss(ctx, sfx, { t: t + i * 0.22, dur: 0.16, gain: 0.05 * g, freq: 1800, freqTo: 2600, q: 1.2, attack: 0.05, release: 0.08 }); };
  const breath = (t, d, g = 1) => { for (let x = t; x < t + d; x += 0.9) { hiss(ctx, sfx, { t: x, dur: 0.4, gain: 0.025 * g, freq: 900, q: 0.8, attack: 0.15, release: 0.2 }); hiss(ctx, sfx, { t: x + 0.45, dur: 0.35, gain: 0.018 * g, freq: 700, q: 0.8, attack: 0.1, release: 0.2 }); } };
  const fuse = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.12, freq: 660, type: "triangle", gain: 0.07 * g, release: 0.1 }); tone(ctx, sfx, { t: t + 0.09, dur: 0.3, freq: 990, type: "triangle", gain: 0.07 * g, release: 0.25 }); click(ctx, sfx, t, 0.15 * g); };
  const torchClick = (t, g = 1) => { click(ctx, sfx, t, 0.3 * g); tone(ctx, sfx, { t, dur: 0.04, freq: 520, type: "square", gain: 0.03 * g, release: 0.03 }); };
  const camFlash = (t, g = 1) => { click(ctx, sfx, t, 0.4 * g); tone(ctx, sfx, { t: t - 0.25, dur: 0.25, freq: 1800, glideTo: 4200, type: "sine", gain: 0.02 * g, attack: 0.2, release: 0.02 }); tone(ctx, sfx, { t, dur: 0.12, freq: 1800, type: "square", gain: 0.04 * g, cutoff: 6000, release: 0.1 });
    hiss(ctx, sfx, { t, dur: 0.7, gain: 0.25 * g, freq: 3000, freqTo: 700, q: 0.5, release: 0.5 }); impact(ctx, big, t, 0.45 * g); };
  const elevHum = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 55, type: "sawtooth", gain: 0.02 * g, cutoff: 260, attack: 0.3, release: 0.3 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: 110.5, type: "sine", gain: 0.012 * g, attack: 0.3, release: 0.3 }); };
  const powerUp = (t, g = 1) => { tone(ctx, sfx, { t, dur: 0.8, freq: 60, glideTo: 220, type: "sawtooth", gain: 0.04 * g, cutoff: 900, attack: 0.05, release: 0.3 }); chime(ctx, sfx, t + 0.4, 0.04 * g); };
  const ding = (t, g = 1) => { [1319, 1047].forEach((f, i) => tone(ctx, sfx, { t: t + i * 0.32, dur: 1.4, freq: f, type: "sine", gain: 0.06 * g, attack: 0.002, release: 1.3 })); };
  const slide = (t, d, g = 1) => { hiss(ctx, sfx, { t, dur: d, gain: 0.05 * g, type: "lowpass", freq: 700, attack: 0.08, release: 0.1 }); tone(ctx, sfx, { t, dur: d, freq: 80, type: "sawtooth", gain: 0.015 * g, cutoff: 300, attack: 0.05, release: 0.1 }); };
  const clunk = (t, g = 1) => { kick(ctx, sfx, t, 0.35 * g); hiss(ctx, sfx, { t, dur: 0.12, gain: 0.08 * g, type: "lowpass", freq: 1200 }); tone(ctx, sfx, { t, dur: 0.25, freq: 180, glideTo: 90, type: "square", gain: 0.03 * g, cutoff: 1500, release: 0.2 }); };
  const slam = (t, g = 1) => { clunk(t, g); tone(ctx, sfx, { t, dur: 0.6, freq: 210, glideTo: 195, type: "triangle", gain: 0.03 * g, release: 0.5 }); };

  const sh = (id) => S(id), c = (id) => S(id).t0 + S(id).lead;

  // ===== cold open: the strip lights, a slow pulse, a heartbeat; the whip; the freeze is a hit, then only a low hum
  { const s = sh("hook"), h2 = Ln("h2").t, fz = h2 + 0.02; hum(s.t0, s.t1); cue(s.t0, h2 - 0.25, 0.8); elevHum(s.t0, s.t1, 0.7); for (let t = s.t0 + 0.4; t < h2 - 0.3; t += 0.75) heartbeat(ctx, sfx, t, 0.25);
    whoosh(ctx, sfx, h2 - 0.3, 0.3, 0.14); sting(fz, 1.1); groan(ctx, big, fz + 0.05, 1.4, 0.18); low(fz + 0.2, s.t1, 0.9); }
  { const s = sh("rewind"); tapeStop(s.t0, 0.3); tapeRewind(s.t0, s.dur); riser(ctx, music, s.t0, s.dur, 0.04); }
  // ===== the title: the theme; the fuses ping on their words; the elevator power-up on "power"
  { const s = sh("title"), fu = wordT("s1", /^fuses/i), pw = wordT("s1", /^power/i), dn = wordT("s1", /^down/i); cue(s.t0, sh("lily").t1, 0.85, true); hit(s.t0 + 0.05, 0.9); hum(s.t0, sh("lily").t1, 0.8);
    [0, 0.12, 0.24].forEach((d) => fuse(fu + d, 0.7)); powerUp(pw, 0.8); tone(ctx, sfx, { t: dn, dur: 0.6, freq: 220, glideTo: 70, type: "sawtooth", gain: 0.03, cutoff: 800, release: 0.4 }); }
  { const s = sh("max"); torchClick(s.t0 + 0.08); hit(wordT("s2", /^nothing/i), 0.5); }
  { const s = sh("lily"); for (let t = s.t0 + 0.1; t < s.t1; t += 0.48) heartbeat(ctx, sfx, t, 0.3); }
  // ===== the wake: everything drains away; a low tone; the eyes open; it unfolds (creaks, a groan) (scare 1, slow)
  { const s = sh("wake"), be = wordT("s4", /^below/i), ge = wordT("s4", /^gets/i); tapeStop(s.t0, 0.5); low(s.t0 + 0.2, s.t1 + 0.4, 1.2);
    tone(ctx, sfx, { t: be, dur: 0.9, freq: 2900, glideTo: 3050, type: "sine", gain: 0.008, attack: 0.05, release: 0.6 }); creak(ge - 0.1, s.t1 - ge, 1); groan(ctx, big, ge, 1.6, 0.3); braam(ctx, big, ge + 0.1, 33, 0.1); }
  // ===== the Hollow: heavy slow steps, the cue back, low
  { const s = sh("hollow"), ho = wordT("s5", /^hollow/i); cue(s.t0, sh("light").t1, 0.75); hum(s.t0, sh("locker").t1, 0.8); for (let t = s.t0 + 0.2; t < s.t1; t += 0.9) heavy(t, 0.9); hit(ho - 0.05, 0.6); }
  // ===== the flashlight: the head snaps round into the light (a small sting)
  { const s = sh("light"), aw = wordT("s6", /^away/i); torchClick(s.t0 + 0.05); tapeStop(aw - 0.55, 0.25); sting(aw - 0.3, 0.7); creak(aw - 0.5, 0.25, 1.2); }
  // ===== the locker: the door shuts; inside, muffled; a heartbeat, held breath; its steps; it stops and sniffs; silence; it goes on
  { const s = sh("locker"), lk = wordT("s7", /^locker/i), cut = lk + 0.45, L = s.t1 - cut, l = (f) => cut + L * f; slam(lk + 0.35, 0.8);
    low(cut, s.t1 + 0.2, 0.8); for (let t = cut + 0.1; t < l(0.42); t += 0.5) heartbeat(ctx, sfx, t, 0.3); for (let t = cut + 0.2; t < l(0.4); t += 0.6) heavy(t, 0.8);
    sniff(l(0.45), 1.2); creak(l(0.5), 0.3, 1); for (let t = l(0.8); t < s.t1; t += 0.6) heavy(t, 0.7); breath(l(0.82), s.t1 - l(0.82), 1); }
  // ===== run: the fuse; the theme with drums; STOMP STOMP STOMP; the shriek as it charges
  { const s = sh("run"), gr = wordT("s8", /^grabbed/i), rn = wordT("s8", /^ran/i), lo = wordT("s8", /^loud/i); fuse(gr + 0.15, 1); cue(rn - 0.3, s.t1, 0.9, false, true);
    for (let t = rn - 0.2; t < s.t1; t += 0.2) step(ctx, sfx, t, 0.07, true); [0, 1, 2].forEach((i) => { const t = lo - 0.5 + i * 0.22; step(ctx, big, t, 0.25, true); kick(ctx, sfx, t, 0.2); }); shriek(lo - 0.25, 1.1, 0.9); hum(rn, s.t1, 0.7); }
  // ===== taken: the chase (steps, heartbeat, the lights dying); a beat of silence; THE FACE (scare 2); then black, a low tone
  { const s = sh("taken"), j = s.t0 + s.lead - 0.55; for (let t = s.t0; t < j - 0.5; t += 0.18) step(ctx, sfx, t, 0.07, true); for (let t = s.t0; t < j - 0.4; t += 0.36) heartbeat(ctx, sfx, t, 0.4);
    for (let t = s.t0 + 0.1; t < j - 0.4; t += 0.4) heavy(t, 1); flicker(j - 0.5, 0.35, 1.2); sting(j, 1.35); shriek(j + 0.02, 0.5, 1.2); glitch(ctx, sfx, j, 0.25, 0.05); low(j + 0.5, s.t1 + 0.1, 1); }
  // ===== the rule: a sad, slow music box over the low hum
  { const s = sh("rule"); pad(ctx, music, s.t0, s.dur + 0.2, [50, 53, 57, 62], { gain: 0.02, cutoff: 1200, attack: 0.4, release: 0.5, type: "triangle" }); musicBox(s.t0 + 0.2, s.t1, 0.7); hum(s.t0, s.t1, 0.6); }
  // ===== dark: the click; the hum gone; a heartbeat; it comes past, listening (sniffs)
  { const s = sh("dark"), of = wordT("s11", /^off/i), li = wordT("s11", /^listen/i); hum(s.t0, of, 0.6); torchClick(of, 1.2); tapeStop(of, 0.3); low(of + 0.1, s.t1, 1);
    for (let t = of + 0.4; t < s.t1; t += 0.62) heartbeat(ctx, sfx, t, 0.3); for (let t = of + 0.3; t < s.t1; t += 1.1) heavy(t, 0.7); sniff(li - 0.3, 1); creak(li, 0.4, 0.8); }
  // ===== fuses: two pickups; the elevator wakes up
  { const s = sh("fuses"), f2 = wordT("s12", /^two/i), f3 = wordT("s12", /^three/i); cue(s.t0, s.t1, 0.7); fuse(f2, 1); fuse(f3, 1); powerUp(f3 + 0.05, 1); elevHum(f3 + 0.1, sh("whisper").t1, 1); }
  // ===== the whisper: everything drops; a breathy whisper texture; the low tone
  { const s = sh("whisper"), bh = wordT("s13", /^behind/i); tapeStop(s.t0, 0.4); low(s.t0 + 0.2, s.t1, 1.1); hiss(ctx, sfx, { t: bh - 0.1, dur: 1.4, gain: 0.05, freq: 3200, freqTo: 2400, q: 2, attack: 0.3, release: 0.6, pan: -0.5 });
    hiss(ctx, sfx, { t: bh, dur: 1.2, gain: 0.03, freq: 5000, q: 3, attack: 0.3, release: 0.5, pan: 0.5 }); for (let t = bh; t < s.t1; t += 0.42) heartbeat(ctx, sfx, t, 0.35); }
  // ===== the flash: the lunge (shriek, riser), then FLASH
  { const s = sh("flash"), nw = wordT("s14", /^now/i), fl = nw + 0.08; riser(ctx, music, s.t0, fl - s.t0, 0.06); shriek(s.t0 + 0.05, fl - s.t0, 0.8); camFlash(fl, 1.1); hit(fl, 1.1); }
  // ===== doors: it reels (screech dying), the doors slide, clunk; it hits the door; ding, the elevator going down
  { const s = sh("doors"), cl = wordT("s15", /^closed/i), cut = Math.max(s.t0 + 0.5, cl - 1.05), shut = cl + 0.08; screech(ctx, sfx, s.t0, 0.7, 0.08); creak(s.t0, cut - s.t0, 1);
    slide(cut + 0.1, shut - cut - 0.1, 1); shriek(shut - 0.35, 0.4, 0.8); clunk(shut, 1.2); kick(ctx, big, shut + 0.15, 0.3); elevHum(shut, sh("floor2").t0 + 0.4, 1.2); hit(shut + 0.05, 0.8); }
  // ===== floor two: the ding, the doors, relief (a warm chord)
  { const s = sh("floor2"); ding(s.t0 + 0.25, 1); slide(s.t0 + 0.35, 0.65, 0.8); pad(ctx, music, s.t0 + 0.4, s.t1 - s.t0 + sh("fume").dur - 0.4, [50, 57, 62, 66, 69], { gain: 0.022, cutoff: 1800, attack: 0.3, release: 0.4, type: "triangle" });
    chime(ctx, sfx, wordT("s16", /^back/i), 0.05); }
  { const s = sh("fume"); tone(ctx, sfx, { t: s.t0 + s.dur * 0.6, dur: 0.18, freq: 392, glideTo: 330, type: "triangle", gain: 0.04, release: 0.15 }); }
  // ===== the tease: the doors open on floor three; the broken music box; it gets closer; the lights blink; IT IS RIGHT THERE (scare 3)
  { const s = sh("tease"), lk = wordT("s18", /^looking/i), bs = Math.min(s.t1 - 0.9, lk + 0.1); ding(s.t0 + 0.02, 0.7); musicBox(s.t0 + 0.3, bs - 0.15, 0.9, 1); low(s.t0 + 0.4, bs, 1); hum(s.t0, bs, 0.7);
    tone(ctx, sfx, { t: s.t0 + 0.8, dur: bs - s.t0 - 0.8, freq: 2900, glideTo: 3100, type: "sine", gain: 0.006, attack: 0.4 }); buzz(ctx, sfx, bs, 0.2, 0.05); sting(bs + 0.22, 1.35); braam(ctx, big, bs + 0.24, 33, 0.12); }
  // ===== end card: the theme once more
  { const s = sh("cta"); cue(s.t0, dur - 0.4, 0.75, true); hit(s.t0 + 0.05, 0.8); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
