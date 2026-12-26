// Weather is a pure function of the world seed and time, so every player in a world sees the same sky and sea, and the radio can forecast it.
import { sat, smooth, lerp, rand2 } from './rng.js';
const knot = (i, s, k) => rand2(i, k, s);
const smoothNoise = (x, s, k) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(knot(i, s, k), knot(i + 1, s, k), u); };
export const CALM_UNTIL = 1500;         // a new world stays fair for its first 25 minutes
export function weatherAt(t, seed = 1, out = {}) {
  const x = t / 560;                    // a weather system passes about every 9 real minutes
  let s = .62 * smoothNoise(x, seed, 1) + .38 * smoothNoise(x * 2.3 + 7, seed, 2);
  s = sat((s - .18) / .64); s *= lerp(.38, 1, smooth(CALM_UNTIL * .7, CALM_UNTIL * 1.4, t));
  const storm = smooth(.8, .94, s), rain = smooth(.66, .82, s), cover = lerp(.24, .97, smooth(.12, .78, s));
  const wind = lerp(4.2, 9.5, smooth(0, .66, s)) + 9.5 * storm + 1.2 * (smoothNoise(t / 90, seed, 3) - .5);
  out.s = s; out.storm = storm; out.rain = rain * (.55 + .45 * smoothNoise(t / 60, seed, 4)); out.cover = cover;
  out.wind = wind; out.windAngle = -2.25 + (smoothNoise(t / 1900, seed, 5) - .5) * 1.7;     // trade wind from the east, wandering
  out.swell = lerp(.5, 1.25, smoothNoise(t / 1500, seed, 6)) * (1 + .8 * storm); out.swellAngle = -1.75 + (smoothNoise(t / 5200, seed, 7) - .5) * .7;
  out.haze = lerp(.5, 1.1, smoothNoise(t / 1300, seed, 8)) + 2.6 * rain + 3 * storm; out.gust = smoothNoise(t / 7, seed, 9);
  return out;
}
export const weatherName = w => w.storm > .45 ? 'Storm' : w.rain > .3 ? 'Rain' : w.cover > .72 ? 'Overcast' : w.cover > .45 ? 'Partly cloudy' : 'Clear';
export function forecast(t, seed, hours = 8, step = 100) { const l = []; for (let i = 1; i <= hours; i++) l.push({ t: t + i * step, ...weatherAt(t + i * step, seed) }); return l; }
