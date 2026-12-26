// World time. One day lasts 24 real minutes: 16 of daylight and 8 of night. World time is seconds since the world began.
import { sat } from './rng.js';
export const DAY = 1440, DAWN = 5.5, DUSK = 19, DAY_PART = 960, NIGHT_PART = 480;
export function hourAt(t) { const p = ((t % DAY) + DAY) % DAY; return p < DAY_PART ? DAWN + (DUSK - DAWN) * p / DAY_PART : (DUSK + (24 - DUSK + DAWN) * (p - DAY_PART) / NIGHT_PART) % 24; }
export const dayAt = t => Math.floor((t + DAY * .1) / DAY);
export function timeOfHour(h, day = 0) { h = ((h % 24) + 24) % 24; const p = h >= DAWN && h < DUSK ? (h - DAWN) / (DUSK - DAWN) * DAY_PART : DAY_PART + (((h - DUSK) + 24) % 24) / (24 - DUSK + DAWN) * NIGHT_PART; return day * DAY + p; }
export const nextHour = (t, h) => { let x = timeOfHour(h, Math.floor(t / DAY)); while (x <= t + 1) x += DAY; return x; };
export const clockText = t => { const h = hourAt(t), H = Math.floor(h), m = Math.floor((h - H) * 60); return `${((H + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`; };
const LAT = 17 * Math.PI / 180;
function dirOf(H, dec, out) {
  const e = -Math.cos(dec) * Math.sin(H), u = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), n = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H);
  out[0] = e; out[1] = u; out[2] = -n; return out;   // x east, y up, z south
}
export const sunDir = (t, out = [0, 0, 0]) => dirOf((hourAt(t) - 12) * Math.PI / 12, .2, out);
// the moon goes through its phases in 8 days; phase 0 new, .5 full
export const moonPhase = t => (((t / DAY) / 8 + .46) % 1 + 1) % 1;
export const moonDir = (t, out = [0, 0, 0]) => dirOf((hourAt(t) - 12) * Math.PI / 12 - moonPhase(t) * Math.PI * 2, .05, out);
export const moonLit = t => (1 - Math.cos(moonPhase(t) * Math.PI * 2)) / 2;
export const daylight = t => sat((sunDir(t)[1] + .08) / .2);
export const isNight = t => sunDir(t)[1] < -.04;
export const partOfDay = t => { const h = hourAt(t); return h < 4.9 ? 'night' : h < 7.3 ? 'dawn' : h < 16.8 ? 'day' : h < 19.1 ? 'dusk' : 'night'; };
