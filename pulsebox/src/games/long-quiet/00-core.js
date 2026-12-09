/* The Long Quiet, M0 spikes: a county generated from a seed, streamed in chunks, drawn low-poly from a fixed isometric
   camera. (Plan: pulsebox/plans/zombie-survival-roadmap.md.) Parts, joined in name order by tools/build-long-quiet.mjs:
     00-core   numbers, random, hashing
     10-town   the county: districts, roads, buildings, rooms, containers, loot (all from the seed, nothing stored)
     20-render the low-poly world: chunk meshes, buildings that open up when you walk in, people, light
     30-play   moving about, streaming chunks, searching containers, the HUD, the test hooks */
const WORLD = 4096, CH = 32, NCH = WORLD / CH, TAU = Math.PI * 2;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
// a small fast random source from a seed, and a hash of whole numbers to 0..1 (the same answer every time)
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(a, b, c) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// smooth value noise, for the edges of districts and the woods
function noise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lp(lp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); }
