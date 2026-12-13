// LAST HOP: which moment of which run each shot shows (game seconds as a function of shot time), shared by the
// pictures (shots.js) and the sound (score.js), so every hop, orb, star and crash is heard where it's seen.
import { INTRO, SPIN, ORB, ZONE, BCRASH, M0, M10, M20, M30, CLIMAX, CL } from "./runs.js";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
export const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };

// the mila run's three zone beats start a little before each zone name is said
export function mrunBeats(WA) { const wa = WA("mrun", "s8", /^aurora/i, 0.3), wd = WA("mrun", "s8", /^deep/i, 0.55), wsy = WA("mrun", "s8", /^synth/i, 0.8); return [0, wa - 0.35, wd - 0.35, wsy - 0.35]; }

// clocks(tl) -> { shotId: (lt) => [{ R, g }] } : the run(s) on screen at shot time lt and their game time
export function clocks(tl) {
  const SHt = (id) => tl.shots.find((s) => s.id === id);
  const WA = (shot, id, re, f) => { const sh = SHt(shot); if (!sh) return 1; const l = tl.lines.find((x) => x.id === id), w = l && l.words && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * f; };
  const D = (id) => (SHt(id) ? SHt(id).dur : 1);
  const one = (R, f) => (lt) => ({ R, g: f(lt) });
  const C = {};
  { const fz = WA("hook", "h2", /^wrong/i, 0.4) + 0.25; C.hook = one(CLIMAX, (lt) => lerp(4.5, 4.78, clamp(Math.min(lt, fz) / fz))); C.hook.fz = fz; }
  C.rewind = one(CLIMAX, (lt) => lerp(4.78, 0.7, Math.pow(clamp(lt / D("rewind")), 0.8)));
  { const wt = WA("intro", "s1", /^tap/i, 0.3), wo = WA("intro", "s1", /^own/i, 0.75), d = D("intro"); C.intro = one(INTRO, tmap([[0, 0], [wt + 0.15, 0.55], [wo + 0.1, 1.95], [d, 1.95 + (d - wo - 0.1) * 0.9]])); }
  C.bruno = one(INTRO, (lt) => 2.2 + lt * 0.55);
  { const wh = WA("spin", "s4", /^hop/i, 0.85), d = D("spin"); C.spin = one(SPIN, tmap([[0, 0.3], [wh, 2.5], [d, 2.5 + (d - wh) * 0.9]])); }
  { const wc = WA("orb", "s5", /^change/i, 0.7), e = ORB.evAt("orb"), d = D("orb"); C.orb = one(ORB, tmap([[0, 0.05], [wc, e.t], [d, e.t + (d - wc) * 0.9]])); }
  { const wst = WA("zone", "s6", /^star/i, 0.25), wz = WA("zone", "s6", /^zone/i, 0.9), es = ZONE.evAt("star"), ez = ZONE.evAt("zone"), d = D("zone");
    C.zone = one(ZONE, tmap([[0, es.t - 0.35], [wst + 0.1, es.t], [wz - 0.35, ez.t], [d, ez.t + (d - wz + 0.35) * 0.8]])); }
  { const ww = WA("brun", "s7", /^wrong/i, 0.8), dt = BCRASH.dead.t, d = D("brun"); C.brun = one(BCRASH, tmap([[0, 0.6], [ww, dt], [d, dt + (d - ww)]])); }
  { const c = mrunBeats(WA); C.mrun = (lt) => { const beat = lt < c[1] ? 0 : lt < c[2] ? 1 : lt < c[3] ? 2 : 3, lb = lt - c[beat];
      if (beat === 0) return { R: M0, g: 0.05 + lt * 0.9, beat, lb }; const R = [null, M10, M20, M30][beat]; return { R, g: R.evAt("zone").t - 0.3 + lb * 0.85, beat, lb }; }; C.mrun.beats = c; }
  C.fast = one(CLIMAX, (lt) => 0.62 + lt * 0.9);
  { const wb = WA("slip", "s10", /^bottom/i, 0.85), d = D("slip"); C.slip = one(CLIMAX, tmap([[0, 2.25], [wb, 2.82], [d, 2.82 + (d - wb) * 0.95]])); }
  C.tied = one(CLIMAX, tmap([[0, 3.85], [D("tied"), 4.5]]));
  C.clever = one(CLIMAX, (lt) => 4.5 + lt * 0.03);
  { const wh = WA("slowmo", "s13", /^hop/i, 0.85), d = D("slowmo"); C.slowmo = one(CLIMAX, tmap([[0, 4.52], [wh, CL.hop], [d, CL.hop + (d - wh) * 0.12]])); }
  // star 31, then she hangs at the top of her hop (never past it here: the crash shot takes over from where this ends)
  const es = CLIMAX.evAt("star", 1), starEnd = es.t + 0.22;
  { const d = D("star"), a = Math.min(0.45, d * 0.4); C.star = one(CLIMAX, tmap([[0, 4.93], [a, es.t], [d, starEnd]])); }
  { const ww = WA("crash", "s15", /^wrong/i, 0.5), dt = CLIMAX.dead.t, d = D("crash"); C.crash = one(CLIMAX, tmap([[0, starEnd], [ww, dt], [d, dt + (d - ww) * 0.5]])); }   // the game slows to half speed when you crash (slow = .5)
  return C;
}
