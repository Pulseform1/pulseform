// LAST CAR STANDING: an electro arena anthem at 140 bpm (four-on-the-floor kick, claps, sidechained saw bass, a bright
// arpeggio lead) that drops out for every slow-motion beat and slams back in. Electric bumper-car hums, rubbery crashes
// with a metal clank, a SHOCK blast (zap, boom, crackle), Kai's fading yell into space, MEGA inflating with a bass
// growl, the ring cracking and dropping into the void, a charge-up whine for Dev's dash, the ZOOM zip, a slow-motion
// near miss (heartbeat, held chord), a long falling whistle for Dev, a fanfare and cheers. Back home: a dramatic sting.
import { mtof, rnd, tone, hiss, pad, impact, whoosh, click, riser, kick, snare, hat, clap, braam, heartbeat } from "../../audio.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function score({ ctx, music, sfx, big, tl, dur }) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const S = (id) => shot(id).t0, E = (id) => shot(id).t1;
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const BPM = 140, b = 60 / BPM;

  // ---------------------------------------------------------------- the band (E minor: Em C G D)
  const ROOT = [40, 36, 43, 38];
  const groove = (t0, t1, g = 1, full = true) => { if (t1 - t0 < 0.1) return; let i = 0;
    for (let t = t0; t < t1 - 0.02; t += b / 2, i++) {
      if (i % 2 === 0) kick(ctx, music, t, 0.5 * g); if (full && i % 4 === 2) clap(ctx, music, t, 0.12 * g); hat(ctx, music, t + b / 4, 0.035 * g, i % 4 === 3);
      const m = ROOT[Math.floor(i / 8) % 4]; if (i % 2 === 1) tone(ctx, music, { t, dur: b * 0.42, freq: mtof(m), type: "sawtooth", gain: 0.085 * g, cutoff: 900, attack: 0.004, release: b * 0.25 });
    } };
  const arp = (t0, t1, g = 1) => { if (t1 - t0 < 0.1) return; let i = 0; for (let t = t0; t < t1 - 0.05; t += b / 4, i++) { const r = ROOT[Math.floor(i / 16) % 4] + 24, m = r + [0, 7, 12, 15, 12, 7, 3, 7][i % 8];
      tone(ctx, music, { t, dur: b * 0.22, freq: mtof(m), type: "square", gain: 0.018 * g, cutoff: 3200, attack: 0.002, release: b * 0.15 }); } };
  const lead = (t0, t1, g = 1) => { const mel = [64, 67, 71, 69, 67, 64, 62, 64]; let i = 0; for (let t = t0; t < t1 - 0.1; t += b, i++) if (i % 8 !== 7) { tone(ctx, music, { t, dur: b * 0.8, freq: mtof(mel[i % 8] + 12), type: "sawtooth", gain: 0.03 * g, cutoff: 2600, attack: 0.01, release: b * 0.5 }); tone(ctx, music, { t, dur: b * 0.8, freq: mtof(mel[i % 8] + 12) * 1.006, type: "sawtooth", gain: 0.02 * g, cutoff: 2400, attack: 0.01, release: b * 0.5 }); } };
  const stab = (t, notes = [52, 55, 59], g = 1) => notes.forEach((m) => { tone(ctx, music, { t, dur: 0.24, freq: mtof(m), type: "sawtooth", gain: 0.045 * g, cutoff: 2800, attack: 0.004, release: 0.2 }); tone(ctx, music, { t, dur: 0.24, freq: mtof(m) * 1.005, type: "sawtooth", gain: 0.03 * g, cutoff: 2400, attack: 0.004, release: 0.2 }); });
  const slowPad = (t0, t1, g = 1) => { if (t1 - t0 > 0.1) pad(ctx, music, t0, t1 - t0, [40, 47, 52, 55, 59], { gain: 0.04 * g, cutoff: 1300, attack: 0.25, release: 0.6 }); };
  const slam = (t, g = 0.5) => { impact(ctx, big, t, g); hiss(ctx, big, { t, dur: 0.35, gain: 0.1 * g, freq: 2200, q: 0.6, release: 0.3 }); stab(t, [40, 52, 55, 59], 1.2); };
  const beep = (t, hi = false) => { tone(ctx, sfx, { t, dur: hi ? 0.5 : 0.16, freq: hi ? 1568 : 784, type: "square", gain: 0.035, cutoff: 4000, attack: 0.002, release: hi ? 0.3 : 0.06 }); };

  // ---------------------------------------------------------------- the arena
  const hum = (t0, t1, g = 0.02, f = 55) => { if (t1 - t0 < 0.05) return; tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f, type: "square", gain: g, cutoff: 380, attack: 0.08, release: 0.15 }); tone(ctx, sfx, { t: t0, dur: t1 - t0, freq: f * 3.01, type: "sine", gain: g * 0.4, attack: 0.08, release: 0.15 }); };
  const rev = (t, d = 0.6, g = 0.035) => tone(ctx, sfx, { t, dur: d, freq: 90, glideTo: 260, type: "sawtooth", gain: g, cutoff: 1200, attack: 0.02, release: 0.15 });
  const crash = (t, g = 1) => { tone(ctx, big, { t, dur: 0.25, freq: 140, glideTo: 60, gain: 0.25 * g, release: 0.2 }); hiss(ctx, big, { t, dur: 0.2, gain: 0.12 * g, type: "lowpass", freq: 1800, freqTo: 300 });
    tone(ctx, sfx, { t: t + 0.01, dur: 0.5, freq: 1230, gain: 0.03 * g, attack: 0.001, release: 0.45 }); tone(ctx, sfx, { t: t + 0.01, dur: 0.4, freq: 1870, gain: 0.02 * g, attack: 0.001, release: 0.35 }); for (let k = 0; k < 4; k++) click(ctx, sfx, t + 0.03 + k * 0.05, 0.12 * g); };
  const zap = (t, d = 0.5, g = 0.05) => { for (let x = t; x < t + d; x += 0.03) tone(ctx, sfx, { t: x, dur: 0.03, freq: 800 + rnd() * 2400, type: "square", gain: g * (1 - (x - t) / d), cutoff: 6000, attack: 0.001, release: 0.02 }); hiss(ctx, sfx, { t, dur: d, gain: g * 1.4, freq: 4000, q: 0.8, release: d * 0.6 }); };
  const yell = (t, d = 1.6, f = 520) => { tone(ctx, sfx, { t, dur: d, freq: f, glideTo: f * 0.55, type: "sawtooth", gain: 0.02, cutoff: 1600, attack: 0.05, release: d * 0.6 }); tone(ctx, sfx, { t, dur: d, freq: f * 1.5, glideTo: f * 0.8, type: "triangle", gain: 0.012, attack: 0.05, release: d * 0.6 }); };
  const inflate = (t) => { tone(ctx, big, { t, dur: 0.7, freq: 50, glideTo: 35, type: "sawtooth", gain: 0.12, cutoff: 500, attack: 0.02, release: 0.5 }); tone(ctx, sfx, { t, dur: 0.45, freq: 200, glideTo: 900, type: "triangle", gain: 0.05, attack: 0.01, release: 0.2 }); impact(ctx, big, t + 0.05, 0.4); };
  const crack = (t, d = 1.6, g = 1) => { for (let k = 0; k < 9; k++) click(ctx, sfx, t + k * 0.05 + rnd() * 0.04, 0.2 * g); hiss(ctx, big, { t, dur: d, gain: 0.08 * g, type: "lowpass", freq: 500, attack: 0.05, release: d * 0.6 }); tone(ctx, big, { t, dur: d, freq: 45, glideTo: 30, gain: 0.14 * g, attack: 0.05, release: d * 0.6 }); whoosh(ctx, sfx, t + 0.2, 1.0, 0.18 * g); };
  const whistle = (t, d = 1.4, f0 = 1400) => tone(ctx, sfx, { t, dur: d, freq: f0, glideTo: f0 * 0.35, type: "sine", gain: 0.03, attack: 0.05, release: 0.3 });
  const charge = (t, d) => { tone(ctx, sfx, { t, dur: d, freq: 120, glideTo: 520, type: "sawtooth", gain: 0.03, cutoff: 1500, attack: 0.1, release: 0.05 }); tone(ctx, sfx, { t, dur: d, freq: 240, glideTo: 1040, type: "square", gain: 0.01, cutoff: 2000, attack: 0.1, release: 0.05 }); };
  const zip = (t) => { tone(ctx, sfx, { t, dur: 0.35, freq: 400, glideTo: 2400, type: "sawtooth", gain: 0.04, cutoff: 5000, attack: 0.005, release: 0.1 }); hiss(ctx, sfx, { t, dur: 0.4, gain: 0.08, freq: 3000, freqTo: 6000, q: 1.2, release: 0.2 }); };
  const pickup = (t, up = true) => [0, 4, 7, 12].forEach((m, i) => tone(ctx, sfx, { t: t + i * 0.05, dur: 0.18, freq: mtof(76 + (up ? m : -m)), type: "square", gain: 0.025, cutoff: 5000, release: 0.12 }));
  const cheer = (t, d = 2.5, g = 0.08) => { hiss(ctx, sfx, { t, dur: d, gain: g, freq: 1500, q: 0.4, attack: 0.15, release: 1.2 }); for (let k = 0; k < 14; k++) tone(ctx, sfx, { t: t + rnd() * 0.6, dur: 0.6 + rnd() * 0.8, freq: 500 + rnd() * 700, glideTo: 700 + rnd() * 900, type: "sawtooth", gain: 0.006, cutoff: 2200, attack: 0.08, release: 0.4, pan: rnd() - 0.5 }); };
  const fanfare = (t) => { [[64, 0], [67, 0.12], [71, 0.24], [76, 0.36]].forEach(([m, d]) => stab(t + d, [m - 12, m - 8, m - 5], 1.1)); [76, 79, 83, 88].forEach((m) => tone(ctx, music, { t: t + 0.5, dur: 1.6, freq: mtof(m), type: "sawtooth", gain: 0.03, cutoff: 3000, attack: 0.01, release: 1.2 })); impact(ctx, big, t + 0.48, 0.4); };
  const keys = (t0, t1, g = 0.04) => { for (let t = t0; t < t1; t += 0.06 + rnd() * 0.08) click(ctx, sfx, t, g * (0.6 + rnd() * 0.4)); };

  // ===== hook: slow motion, Bea's car sailing past (a held chord, a yell, wind); the arena in space; the ring cracks and drops
  { const s = shot("hook"), one = wordT("h1", /^one/i), shr = wordT("h1", /^shrink/i) - 0.35; braam(ctx, big, s.t0 + 0.02, 28, 0.3); impact(ctx, big, s.t0 + 0.02, 0.5); slowPad(s.t0, one, 1);
    yell(s.t0 + 0.1, one - s.t0, 600); whoosh(ctx, sfx, s.t0, 1.2, 0.2); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.03, type: "bandpass", freq: 500, q: 0.4, attack: 0.3, release: 0.3 });
    slam(one - 0.03, 0.45); groove(one, shr, 0.7, false); arp(one, shr, 0.7); hum(one, s.t1, 0.015);
    for (let k = 0; k < 4; k++) beep(shr + k * 0.09, false); crack(shr + 0.35, 1.6, 1); riser(ctx, music, s.t1 - 1.0, 1.0, 0.07); }
  // ===== the room: keys, a low pulse, Dev's smirk gets a sting; the dive: whoosh into the full groove
  { const s = shot("setup"), dive = s.t1 - 0.45; keys(s.t0 + 0.1, dive, 0.035); groove(s.t0, dive, 0.5, false); stab(wordT("s1", /^dev/i), [52, 55, 58], 0.7); stab(wordT("s1", /^match/i), [40, 52, 55, 59], 1);
    whoosh(ctx, sfx, dive - 0.35, 0.45, 0.25); impact(ctx, big, dive, 0.3); hum(dive, s.t1, 0.02); }
  // ===== 3, 2, 1, BRAWL: beeps, revs, the launch and the CRASH in the middle
  { const s = shot("brawl"), go = wordT("s2", /^brawl/i); [/^three/i, /^two/i, /^one/i].forEach((re) => { const t = wordT("s2", re); beep(t); rev(t + 0.05, 0.35, 0.025); });
    beep(go, true); slam(go, 0.55); hum(s.t0, s.t1, 0.025, 60); whoosh(ctx, sfx, go + 0.05, 0.5, 0.25); crash(go + 0.55, 1.2); impact(ctx, big, go + 0.55, 0.5);
    groove(go, E("mega") - 0.1, 1); lead(go, E("mega") - 0.1, 0.9); arp(go, E("mega") - 0.1, 0.8); }
  // ===== SHOCK: pick-up chirp, zap + boom, crackle; Kai's yell fading into space
  { const s = shot("shock"), hit = Math.max(0.35, wordT("s3", /^shock/i) - S("shock") - 0.1) + S("shock"); pickup(hit - 0.06); zap(hit, 0.7, 0.06); impact(ctx, big, hit, 0.7); braam(ctx, big, hit, 33, 0.18);
    crash(hit + 0.15, 0.6); yell(wordT("s3", /^kai/i) - 0.2, 1.4, 560); whoosh(ctx, sfx, wordT("s3", /^kai/i) - 0.1, 1.0, 0.25); hum(s.t0, s.t1, 0.02); }
  // ===== MEGA: an inflating growl; a deep stab under Dev's laugh
  { const s = shot("mega"), hit = Math.max(0.3, wordT("s4", /^mega/i) - S("mega") - 0.15) + S("mega"); pickup(hit - 0.05); inflate(hit); stab(hit + 0.02, [40, 43, 47], 1.3); hum(s.t0, s.t1, 0.03, 40);
    groove(s.t0, s.t1, 1); }
  // ===== bye bye Bea: a huge rubbery thump, a squeaky yell down into the clouds, a whistle
  { const s = shot("squash"), hit = Math.max(s.t0 + 0.45, wordT("s5", /^squash/i) - 0.1); crash(hit, 1.4); impact(ctx, big, hit, 0.6); yell(hit + 0.05, 1.3, 880); whistle(hit + 0.2, 1.4, 1800); groove(s.t0, s.t1, 1); lead(s.t0, s.t1, 0.7); }
  // ===== shrink: warning beeps, the crack and the long rumble of the ring dropping; then a heavy, quiet menace for "a monster"
  { const s = shot("shrink"), mon = wordT("s6", /^monster/i) - 0.45; for (let k = 0; k < 4; k++) beep(s.t0 + k * 0.09); crack(s.t0 + 0.35, 2.2, 1.2); groove(s.t0, mon, 0.9, false); arp(s.t0, mon, 0.6);
    braam(ctx, big, mon, 28, 0.35); hum(mon, s.t1, 0.04, 36); heartbeat(ctx, sfx, mon + 0.3, 0.4); }
  // ===== the dash: a rising charge, Dev revving; the edge creaking under Mo
  { const s = shot("dash"); charge(s.t0, s.dur + S("zoom") - s.t1 + 0.3); for (let t = s.t0; t < s.t1; t += 0.45) rev(t, 0.4, 0.03); heartbeat(ctx, sfx, s.t0 + 0.4, 0.4); heartbeat(ctx, sfx, s.t0 + 1.2, 0.45);
    for (let t = s.t0 + s.dur * 0.5; t < s.t1; t += 0.12) click(ctx, sfx, t + rnd() * 0.05, 0.08); groove(s.t0, s.t1, 0.6, false); }
  // ===== ZOOM: a sparkly spawn, then the zip
  { const s = shot("zoom"), z = wordT("s8", /^zoom/i) - 0.1; [88, 91, 95].forEach((m, i) => tone(ctx, sfx, { t: s.t0 + i * 0.07, dur: 0.5, freq: mtof(m), gain: 0.025, release: 0.4 })); pickup(z - 0.03); zip(z); impact(ctx, big, z, 0.35); }
  // ===== dodge: slow motion (a held chord, a heartbeat, a low whoosh), then the groove snaps back as the giant car slides on
  { const s = shot("dodge"), gk = wordT("s9", /^kept/i); slowPad(s.t0, gk, 1.2); whoosh(ctx, sfx, s.t0 + 0.1, 1.6, 0.2); heartbeat(ctx, sfx, s.t0 + 0.3, 0.45); heartbeat(ctx, sfx, s.t0 + 1.0, 0.45);
    tone(ctx, sfx, { t: s.t0, dur: gk - s.t0, freq: 70, glideTo: 50, type: "sawtooth", gain: 0.03, cutoff: 300, attack: 0.1, release: 0.2 }); stab(gk, [40, 52, 55, 59], 1); groove(gk, s.t1, 1); hum(gk, s.t1, 0.03, 45);
    hiss(ctx, sfx, { t: gk, dur: s.t1 - gk, gain: 0.05, freq: 2600, freqTo: 1200, q: 1.5, attack: 0.05, release: 0.2 }); }
  // ===== off the edge: everything stops for the tip... and a long falling whistle
  { const s = shot("fall"); stab(s.t0, [40, 46, 52], 1.2); whistle(s.t0 + 0.2, s.dur + 0.6, 1300); yell(s.t0 + 0.15, 1.3, 330); hiss(ctx, sfx, { t: s.t0, dur: s.dur, gain: 0.04, type: "bandpass", freq: 700, q: 0.4, attack: 0.1, release: 0.3 }); }
  // ===== MO WINS THE MATCH: fanfare, cheers, the anthem
  { const s = shot("win"); fanfare(s.t0); cheer(s.t0 + 0.1, 3, 0.07); groove(s.t0 + 0.55, E("win"), 1.2); lead(s.t0 + 0.55, E("win"), 1); arp(s.t0 + 0.55, E("win"), 0.8); }
  // ===== the room: claps under Mo's dance; then a dramatic sting for "Rematch."
  { const s = shot("room"), re = wordT("s12", /^rematch/i); groove(s.t0, re - 0.25, 0.7, false); for (let t = s.t0; t < re - 0.3; t += b) clap(ctx, music, t, 0.07); braam(ctx, big, re - 0.05, 28, 0.32); impact(ctx, big, re - 0.05, 0.5); stab(re - 0.05, [40, 43, 47, 52], 1.3); }
  // ===== Pulsebox: one more hit and the anthem plays us out
  { const s = shot("cta"); slam(s.t0 + 0.05, 0.5); groove(s.t0 + 0.05, dur - 0.4, 0.9); lead(s.t0 + 0.05, dur - 0.4, 0.8); arp(s.t0 + 0.05, dur - 0.4, 0.6); stab(dur - 0.6, [40, 52, 55, 59, 64], 1.3); }
  music.gain.setTargetAtTime(0, dur - 0.4, 0.1);
}
