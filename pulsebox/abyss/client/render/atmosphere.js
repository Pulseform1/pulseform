// Physically based sky, computed on the CPU into two small tables a few rows per frame. The same numbers light the sky dome, the sea's
// reflection, the haze and the sun, so everything agrees at every hour. (Rayleigh + Mie + ozone, with an isotropic multiple-scattering term.)
const Rg = 6360, Rt = 6460, RAY = [5.802e-3, 13.558e-3, 33.1e-3], MIE_S = 3.996e-3, MIE_E = 4.44e-3, OZ = [.65e-3, 1.881e-3, .085e-3], HR = 8, HM = 1.2;
export const SKY_W = 48, SKY_H = 64;
const TW = 64, TH = 32, MS = 16, PI = Math.PI;
const exp = Math.exp, sqrt = Math.sqrt;
const top = (r, mu, R) => { const d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + sqrt(d); };
const ground = (r, mu) => { const d = r * r * (mu * mu - 1) + Rg * Rg; if (d < 0 || mu >= 0) return -1; return -r * mu - sqrt(d); };
const ozone = h => Math.max(0, 1 - Math.abs(h - 25) / 15);

export class Atmosphere {
  constructor() {
    this.T = new Float32Array(TW * TH * 3); this.haze = 1; this.bakeT();
    this.M = new Float32Array(MS * MS * 3); this.bakeM();
    // finished tables: ray = Rayleigh (with phase) + multiple scattering, mie = Mie without its phase; rows from nadir to zenith
    this.ray = new Float32Array(SKY_W * SKY_H * 4); this.mie = new Float32Array(SKY_W * SKY_H * 4); this.row = 0; this.version = 0;
    this.sun = [0, 1, 0]; this.moon = [0, -1, 0]; this.moonK = 0; this.az = 0;
  }
  bakeT() {   // transmittance to the top of the atmosphere, by height and zenith angle
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
      const h = (j / (TH - 1)) ** 2 * (Rt - Rg), r = Rg + Math.max(h, .001), mu = -.25 + 1.25 * (i / (TW - 1)), L = Math.max(0, top(r, mu, Rt)), n = 40; let a = 0, b = 0, c = 0;
      for (let k = 0; k < n; k++) { const t = (k + .5) / n * L, y = sqrt(r * r + t * t + 2 * r * mu * t) - Rg; if (y < 0) { a = 1e3; break; } a += exp(-y / HR); b += exp(-y / HM); c += ozone(y); }
      const s = L / n, o = (j * TW + i) * 3; for (let q = 0; q < 3; q++) this.T[o + q] = exp(-s * (a * RAY[q] + b * MIE_E * this.haze + c * OZ[q]));
    }
  }
  trans(h, mu, out) {
    const u = Math.min(TW - 1.001, Math.max(0, (mu + .25) / 1.25 * (TW - 1))), v = Math.min(TH - 1.001, Math.max(0, sqrt(Math.max(0, h) / (Rt - Rg)) * (TH - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, T = this.T, o = (j * TW + i) * 3, p = o + TW * 3;
    const a = (1 - f) * (1 - g), b = f * (1 - g), c = (1 - f) * g, d = f * g; out[0] = T[o] * a + T[o + 3] * b + T[p] * c + T[p + 3] * d; out[1] = T[o + 1] * a + T[o + 4] * b + T[p + 1] * c + T[p + 4] * d; out[2] = T[o + 2] * a + T[o + 5] * b + T[p + 2] * c + T[p + 5] * d; return out;
  }
  bakeM() {   // energy bounced around the atmosphere more than once
    const t = [0, 0, 0], ph = 1 / (4 * PI);
    for (let j = 0; j < MS; j++) for (let i = 0; i < MS; i++) {
      const h = .02 + (j / (MS - 1)) ** 2 * 60, muS = -.25 + 1.25 * i / (MS - 1), r = Rg + h, L2 = [0, 0, 0], F = [0, 0, 0], nd = 24;
      for (let d = 0; d < nd; d++) {
        const cz = 1 - 2 * (d + .5) / nd, sz = sqrt(1 - cz * cz), ph2 = d * 2.39996, cs = cz * muS + sz * sqrt(Math.max(0, 1 - muS * muS)) * Math.cos(ph2), g = ground(r, cz), L = g > 0 ? g : top(r, cz, Rt), n = 12, ds = L / n, op = [0, 0, 0];
        for (let k = 0; k < n; k++) {
          const x = (k + .5) * ds, R = sqrt(r * r + x * x + 2 * r * cz * x), y = R - Rg, ms = (r * muS + x * cs) / R, dr = exp(-y / HR), dm = exp(-y / HM) * this.haze, oz = ozone(y); this.trans(y, ms, t); const sh = ground(R, ms) > 0 ? 0 : 1;
          for (let q = 0; q < 3; q++) { const sc = dr * RAY[q] + dm * MIE_S, ex = dr * RAY[q] + dm * MIE_E + oz * OZ[q], T = exp(-op[q] - ex * ds * .5); L2[q] += T * sc * t[q] * sh * ph * ds / nd; F[q] += T * sc * ds / nd; op[q] += ex * ds; }
        }
        if (g > 0) { const ms = (r * muS + g * cs) / Rg; if (ms > 0) { this.trans(0, ms, t); for (let q = 0; q < 3; q++) L2[q] += exp(-op[q]) * t[q] * ms * .1 / PI / nd; } }
      }
      const o = (j * MS + i) * 3; for (let q = 0; q < 3; q++) this.M[o + q] = L2[q] / (1 - Math.min(.98, F[q]));
    }
  }
  multi(h, mu, out) {
    const u = Math.min(MS - 1.001, Math.max(0, (mu + .25) / 1.25 * (MS - 1))), v = Math.min(MS - 1.001, Math.max(0, sqrt(Math.min(1, h / 60)) * (MS - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, T = this.M, o = (j * MS + i) * 3, p = o + MS * 3;
    for (let q = 0; q < 3; q++) out[q] = (T[o + q] * (1 - f) + T[o + 3 + q] * f) * (1 - g) + (T[p + q] * (1 - f) + T[p + 3 + q] * f) * g; return out;
  }
  // light from one direction: adds Rayleigh+multiple to a, Mie (no phase) to b. cz = view elevation (sine), cs = cosine between view and light, ms = light elevation
  march(cz, cs, ms, k, a, b, phaseMie) {
    const r = Rg + .012, g = ground(r, cz), L = g > 0 ? g : top(r, cz, Rt), n = cz < .12 ? 30 : 18, t = this._t ||= [0, 0, 0], m = this._m ||= [0, 0, 0]; let o0 = 0, o1 = 0, o2 = 0, p = 0; const pr = 3 / (16 * PI) * (1 + cs * cs);
    for (let i = 0; i < n; i++) {
      const e = ((i + 1) / n) ** 2 * L, ds = e - p, x = p + ds * .5; p = e; const R = sqrt(r * r + x * x + 2 * r * cz * x), y = R - Rg, mu = (r * ms + x * cs) / R, dr = exp(-y / HR), dm = exp(-y / HM) * this.haze, oz = ozone(y); this.trans(y, mu, t); this.multi(y, mu, m);
      const sh = ground(R, mu) > 0 ? 0 : 1, sm = dm * MIE_S;
      for (let q = 0; q < 3; q++) {
        const sr = dr * RAY[q], ex = sr + dm * MIE_E + oz * OZ[q], o = q === 0 ? o0 : q === 1 ? o1 : o2, T = exp(-o), w = ex > 1e-9 ? (1 - exp(-ex * ds)) / ex : ds;
        a[q] += k * T * w * (sr * pr * t[q] * sh + (sr + sm) * m[q]); if (phaseMie === undefined) b[q] += k * T * w * sm * t[q] * sh; else a[q] += k * T * w * sm * t[q] * sh * phaseMie;
        if (q === 0) o0 += ex * ds; else if (q === 1) o1 += ex * ds; else o2 += ex * ds;
      }
    }
  }
  setLights(sun, moon, moonK) { this.sun = sun.slice(); this.moon = moon.slice(); this.moonK = moonK; this.az = Math.atan2(sun[2], sun[0]); }
  // recompute some rows; returns true when a full pass has finished
  step(rows = 6) {
    const a = [0, 0, 0], b = [0, 0, 0];
    for (let q = 0; q < rows; q++) {
      const j = this.row; if (j === 0) { this.cur = { s: this.sun, m: this.moon, k: this.moonK }; }
      const { s, m, k } = this.cur, v = (j + .5) / SKY_H * 2 - 1, el = Math.sign(v) * v * v * PI / 2, cz = Math.sin(el), sz = Math.cos(el), hs = sqrt(Math.max(0, 1 - s[1] * s[1])), am = Math.atan2(m[2], m[0]) - Math.atan2(s[2], s[0]), hm = sqrt(Math.max(0, 1 - m[1] * m[1]));
      for (let i = 0; i < SKY_W; i++) {
        const ph = i / (SKY_W - 1) * PI, o = (j * SKY_W + i) * 4; a[0] = a[1] = a[2] = b[0] = b[1] = b[2] = 0;
        if (s[1] > -.32) this.march(cz, cz * s[1] + sz * hs * Math.cos(ph), s[1], 1, a, b);
        if (k > 0 && m[1] > -.1) { const c = cz * m[1] + sz * hm * Math.cos(ph - am) * .5 + sz * hm * Math.cos(ph + am) * .5; this.march(cz, c, m[1], k, a, b, .08); }   // (the table is mirrored about the sun, so the moon's side is averaged)
        this.ray[o] = a[0]; this.ray[o + 1] = a[1]; this.ray[o + 2] = a[2]; this.ray[o + 3] = 1; this.mie[o] = b[0]; this.mie[o + 1] = b[1]; this.mie[o + 2] = b[2]; this.mie[o + 3] = 1;
      }
      if (++this.row >= SKY_H) { this.row = 0; this.version++; this.summarise(); return true; }
    }
    return false;
  }
  full() { this.row = 0; while (!this.step(8)); }
  // average sky light from above, for ambient light and exposure
  summarise() {
    const s = [0, 0, 0], hz = [0, 0, 0]; let w = 0, hw = 0;
    for (let j = SKY_H / 2; j < SKY_H; j++) { const v = (j + .5) / SKY_H * 2 - 1, el = v * v * PI / 2, c = Math.sin(el) * Math.cos(el) * v; for (let i = 0; i < SKY_W; i += 4) { const o = (j * SKY_W + i) * 4; for (let q = 0; q < 3; q++) s[q] += (this.ray[o + q] + this.mie[o + q] * .08) * c; w += c; if (j < SKY_H / 2 + 5) { for (let q = 0; q < 3; q++) hz[q] += this.ray[o + q] + this.mie[o + q] * .08; hw++; } } }
    this.ambient = s.map(v => v / w); this.horizon = hz.map(v => v / hw);
  }
  sunLight(dir, out = [0, 0, 0]) { this.trans(.005, Math.max(-.25, dir[1]), out); const f = Math.min(1, Math.max(0, (dir[1] + .012) / .024)); out[0] *= f; out[1] *= f; out[2] *= f; return out; }
}
export const SKY_GLSL = /* glsl */`
uniform sampler2D uSkyRay, uSkyMie; uniform vec3 uSunDir, uMoonDir; uniform float uSunE;
float miePhase(float c){ const float g = .8; float k = 3. / (8. * 3.14159265) * (1. - g*g) / (2. + g*g); return k * (1. + c*c) / pow(1. + g*g - 2.*g*c, 1.5); }
vec2 skyUV(vec3 d){ float el = asin(clamp(d.y, -1., 1.)) / 1.57079633; float v = .5 + .5 * sign(el) * sqrt(abs(el)); vec2 a = normalize(d.xz + 1e-6), s = normalize(uSunDir.xz + 1e-6); float ph = acos(clamp(dot(a, s), -1., 1.)) / 3.14159265; return vec2((ph * ${(SKY_W - 1).toFixed(1)} + .5) / ${SKY_W.toFixed(1)}, v); }
vec3 skyColor(vec3 d){ vec2 uv = skyUV(d); return (texture(uSkyRay, uv).rgb + texture(uSkyMie, uv).rgb * miePhase(dot(d, uSunDir))) * uSunE; }
vec3 skySoft(vec3 d){ vec2 uv = skyUV(d); return (texture(uSkyRay, uv).rgb + texture(uSkyMie, uv).rgb * min(miePhase(dot(d, uSunDir)), .6)) * uSunE; }
`;
