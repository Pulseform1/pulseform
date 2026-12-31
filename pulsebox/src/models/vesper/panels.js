/* The flat pieces a place is made of, all at once. Hollyhock Row is 141,000 of them, and putting them up one by one was a third of a second.
   kit() (homes.js) writes each down in plain numbers as it comes; when the place is finished they are all turned to where they stand, lifted off whatever they lie on (see layers() in city.js), and sorted into blocks.
   panels/main.blood does that work, in Blood, made into WebAssembly (panels/panels.wasm; panels/build.sh makes it). here() below is the same thing in JavaScript, for wherever WebAssembly is not allowed or not ready: change one and change the other. panels.test.mjs holds them against each other */
import WASM from './panels/panels.wasm';
const WIDE = 17; let mod = null;
try { WebAssembly.compile(WASM).then(m => mod = m, () => {}); } catch { /* not allowed here */ }

/* everything the work needs is inside, because a worker is given the text of it */
const WORK = () => {
  const WIDE = 17; const index = n => { const I = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6); for (let i = 0, a = 0, o = 0; i < n; i++, a += 4) { I[o++] = a; I[o++] = a + 1; I[o++] = a + 2; I[o++] = a; I[o++] = a + 2; I[o++] = a + 3; } return I; };
/* a new one every time, and let go of afterwards: its memory only ever grows */
function blood(Q, info, n, m) {
  const X = new WebAssembly.Instance(m, {}).exports; X.__wasm_call_ctors?.(); const cap = 4096, p = [n * WIDE * 8, n * 12, n * 48, n * 16, n * 16, n * 16, cap * 20].map(s => { const at = X.blood_alloc(s, 16) >>> 0; if (!at) throw Error('no room'); return at; });
  new Float64Array(X.memory.buffer, p[0], n * WIDE).set(Q.subarray(0, n * WIDE)); new Uint32Array(X.memory.buffer, p[1], n * 3).set(info.subarray(0, n * 3));
  const k = X.panels_build(p[0], n * WIDE, p[1], n * 3, p[2], n * 12, p[3], n * 4, p[4], n * 4, p[5], n * 4, p[6], cap * 5) >>> 0, M = X.memory.buffer, b = new Int32Array(M, p[6], k * 5), out = [];
  for (let i = 0; i < k; i++) { const f = b[i * 5 + 3], c = b[i * 5 + 4]; out.push({ cx: b[i * 5], cz: b[i * 5 + 1], tier: b[i * 5 + 2], n: c, P: new Float32Array(M, p[2] + f * 48, c * 12).slice(), N: new Int8Array(M, p[3] + f * 16, c * 16).slice(), C: new Uint8Array(M, p[4] + f * 16, c * 16).slice(), E: new Float32Array(M, p[5] + f * 16, c * 4).slice(), I: index(c) }); } return out;
}

function here(Q, info, n) {
  let mask = 4095, KA = new Int32Array(4096), KB = new Int32Array(4096), H = new Int32Array(4096).fill(-1), used = 0, LP = new Int32Array(n * 3 + 8), LN = new Int32Array(n * 3 + 8), ln = 0; const L = new Float64Array(n * 5), LK = new Uint32Array(n), LU = new Uint8Array(n), raw = new Float32Array(n * 12), faces = new Uint32Array(n), of = new Uint32Array(n), p = new Float64Array(12), bins = []; let last = null, u0, u1, v0, v1, D, key, up;
  /* two whole numbers name a square of one plane: which way it faces with part of how deep it is, and the rest */
  const slot = (a, b) => { let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b); h = (h ^ h >>> 15) & mask; while (H[h] !== -1 && (KA[h] !== a || KB[h] !== b)) h = h + 1 & mask; return h; };
  const grow = () => { const a = KA, b = KB, h = H, m = (mask + 1) * 4; KA = new Int32Array(m); KB = new Int32Array(m); H = new Int32Array(m).fill(-1); mask = m - 1; for (let i = 0; i < h.length; i++) if (h[i] !== -1) { const s = slot(a[i], b[i]); KA[s] = a[i]; KB[s] = b[i]; H[s] = h[i]; } };
  const put = (a, b, i) => { if (used * 2 > mask) grow(); const s = slot(a, b); if (H[s] === -1) { used++; KA[s] = a; KB[s] = b; } if (ln === LP.length) { const x = new Int32Array(ln * 2), y = new Int32Array(ln * 2); x.set(LP); y.set(LN); LP = x; LN = y; } LP[ln] = i; LN[ln] = H[s]; H[s] = ln++; };
  const above = (a, b) => { for (let at = H[slot(a, b)]; at !== -1; at = LN[at]) { const q = LP[at], o = q * 5; if (LU[q] >= up && LK[q] !== key && u0 < L[o + 1] && L[o] < u1 && v0 < L[o + 3] && L[o + 2] < v1 && Math.abs(L[o + 4] - D) < .0045) up = LU[q] + 1; } };
  for (let i = 0, o = 0; i < n; i++, o += WIDE) {
    const fx = Q[o + 12], fz = Q[o + 13], c = Q[o + 14], s = Q[o + 15]; for (let k = 0; k < 12; k += 3) { const x = Q[o + k], z = Q[o + k + 2]; p[k] = fx + x * c + z * s; p[k + 1] = Q[o + k + 1]; p[k + 2] = fz - x * s + z * c; }
    const e0 = p[3] - p[0], e1 = p[4] - p[1], e2 = p[5] - p[2], f0 = p[9] - p[0], f1 = p[10] - p[1], f2 = p[11] - p[2], m0 = e1 * f2 - e2 * f1, m1 = e2 * f0 - e0 * f2, m2 = e0 * f1 - e1 * f0, l = Math.sqrt(m0 * m0 + m1 * m1 + m2 * m2) || 1, n0 = Math.round(m0 / l * 127) | 0, n1 = Math.round(m1 / l * 127) | 0, n2 = Math.round(m2 / l * 127) | 0, ax = Math.abs(n0), ay = Math.abs(n1), az = Math.abs(n2); let u = 0, v = 1; if (ax >= ay && ax >= az) { u = 1; v = 2; } else if (ay >= az) v = 2;
    D = (n0 * p[0] + n1 * p[1] + n2 * p[2]) / 127; u0 = Math.min(p[u], p[u + 3], p[u + 6], p[u + 9]) + .03; u1 = Math.max(p[u], p[u + 3], p[u + 6], p[u + 9]) - .03; v0 = Math.min(p[v], p[v + 3], p[v + 6], p[v + 9]) + .03; v1 = Math.max(p[v], p[v + 3], p[v + 6], p[v + 9]) - .03; key = info[i * 3]; LK[i] = key; up = 0;
    if (u1 > u0 && v1 > v0) {
      const at = Math.round(D / .01), c0 = Math.floor(u0 / 3), c1 = Math.floor(u1 / 3), r0 = Math.floor(v0 / 3), r1 = Math.floor(v1 / 3), wide = (c1 - c0 + 1) * (r1 - r0 + 1) > 20, face = n0 + 128 << 16 | n1 + 128 << 8 | n2 + 128, A = d => face | (d + 524288 >> 12) << 24, B = d => (d + 524288 & 4095) << 20;
      for (let j = -1; j < 2; j++) { const a = A(at + j), b = B(at + j); if (wide) { above(a, b | 0xffc00); continue; } above(a, b | 0xffc01); for (let e = c0; e <= c1; e++) for (let f = r0; f <= r1; f++) above(a, b | e + 512 << 10 | f + 512); }
      if (up > 5) up = 5; const h = i * 5; L[h] = u0; L[h + 1] = u1; L[h + 2] = v0; L[h + 3] = v1; L[h + 4] = D; LU[i] = up; const a = A(at), b = B(at); put(a, b | 0xffc00, i); if (wide) put(a, b | 0xffc01, i); else for (let e = c0; e <= c1; e++) for (let f = r0; f <= r1; f++) put(a, b | e + 512 << 10 | f + 512, i);
      if (up) { const t = up * .005; for (let k = 0; k < 12; k += 3) { p[k] += n0 / 127 * t; p[k + 1] += n1 / 127 * t; p[k + 2] += n2 / 127 * t; } }
    }
    raw.set(p, i * 12); faces[i] = (n0 & 255 | (n1 & 255) << 8 | (n2 & 255) << 16) >>> 0; const cx = Math.floor(((p[0] + p[6]) / 2 + 48) / 16), cz = Math.floor(((p[2] + p[8]) / 2 + 64) / 16), t = info[i * 3 + 2]; if (!last || last.cx !== cx || last.cz !== cz || last.tier !== t) { last = bins.find(b => b.cx === cx && b.cz === cz && b.tier === t); if (!last) bins.push(last = { cx, cz, tier: t, n: 0, w: 0, id: bins.length }); } last.n++; of[i] = last.id;
  }
  for (const b of bins) { b.P = new Float32Array(b.n * 12); b.n4 = new Uint32Array(b.n * 4); b.c4 = new Uint32Array(b.n * 4); b.E = new Float32Array(b.n * 4); b.I = index(b.n); }
  for (let i = 0; i < n; i++) { const b = bins[of[i]], w = b.w++, P = b.P; for (let k = 0, s = i * 12, d = w * 12; k < 12; k++) P[d + k] = raw[s + k]; const N = faces[i], C = info[i * 3 + 1], E = Q[i * WIDE + 16]; for (let k = w * 4; k < w * 4 + 4; k++) { b.n4[k] = N; b.c4[k] = C; b.E[k] = E; } }
  return bins.map(b => ({ cx: b.cx, cz: b.cz, tier: b.tier, n: b.n, P: b.P, N: new Int8Array(b.n4.buffer), C: new Uint8Array(b.c4.buffer), E: b.E, I: b.I }));
}
  return { blood, here };
};
export const { blood, here } = WORK();

/* the same, on another thread, for a place that is not wanted yet. if there can be no worker, or it falls over, whoever asked does it themselves */
let hand, jobs = new Map(), count = 0; const helper = () => { if (hand !== undefined) return hand; try { hand = new Worker(URL.createObjectURL(new Blob([`const W=(${WORK})();onmessage=({data:d})=>{let o;try{o=d.m?W.blood(d.Q,d.info,d.n,d.m):W.here(d.Q,d.info,d.n)}catch(e){o=W.here(d.Q,d.info,d.n)}postMessage({id:d.id,o},o.flatMap(b=>[b.P.buffer,b.N.buffer,b.C.buffer,b.E.buffer,b.I.buffer]))}`], { type: 'text/javascript' }))); const lost = () => { hand = null; for (const j of jobs.values()) j.bad = true; jobs.clear(); }; hand.onerror = hand.onmessageerror = lost; hand.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); if (j) j.out = data.o; }; } catch { hand = null; } return hand; };

/* the list. add(): four corners (bottom left, bottom right, top right, top left, as you face it) where the frame F stands, the kind, the colour, the height of the roof over it, how small it is. done(): blocks, and an empty list */
export function list(tone) {
  let room = 2048, Q = new Float64Array(room * WIDE), info = new Uint32Array(room * 3), n = 0, F = null, co = 1, si = 0; const tones = new Map();
  return { add(a, b, c, d, f, k, col, e, tier) {
    if (n === room) { room *= 2; const q = new Float64Array(room * WIDE), i = new Uint32Array(room * 3); q.set(Q); i.set(info); Q = q; info = i; } if (F !== f) { F = f; co = Math.cos(f.a); si = Math.sin(f.a); }
    const o = n * WIDE, j = n++ * 3; Q[o] = a[0]; Q[o + 1] = a[1]; Q[o + 2] = a[2]; Q[o + 3] = b[0]; Q[o + 4] = b[1]; Q[o + 5] = b[2]; Q[o + 6] = c[0]; Q[o + 7] = c[1]; Q[o + 8] = c[2]; Q[o + 9] = d[0]; Q[o + 10] = d[1]; Q[o + 11] = d[2]; Q[o + 12] = f.x; Q[o + 13] = f.z; Q[o + 14] = co; Q[o + 15] = si; Q[o + 16] = +e || 0;
    let t = tones.get(col); if (!t) { const q = tone(col); tones.set(col, t = { v: q[0] | q[1] << 8 | q[2] << 16, id: tones.size }); } info[j] = t.id * 32 + k; info[j + 1] = t.v | Math.round(k / 16 * 255) << 24; info[j + 2] = tier;
  }, /* off to the worker with it. the list stays here, in case somebody cannot wait. null: there is no worker */ send() { const w = n > 600 && helper(); if (!w) return null; const j = {}, id = ++count, q = Q.slice(0, n * WIDE), i = info.slice(0, n * 3); jobs.set(id, j); try { w.postMessage({ id, Q: q, info: i, n, m: globalThis.NOBLOOD ? null : mod }, [q.buffer, i.buffer]); } catch { jobs.delete(id); return null; } return j; }, clear() { n = 0; },
    done() { if (!n) return []; const m = n; n = 0; if (mod && !globalThis.NOBLOOD) try { return blood(Q, info, m, mod); } catch { mod = null; } return here(Q, info, m); } };
}
