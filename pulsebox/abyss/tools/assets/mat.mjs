// tiny column-major matrix helpers for baking node transforms
export const mat4 = { det3: m => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) };
export const mat3 = { normalFromMat4(m) { const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10], D = mat4.det3(m) || 1; return [(e * i - f * h) / D, (f * g - d * i) / D, (d * h - e * g) / D, (c * h - b * i) / D, (a * i - c * g) / D, (b * g - a * h) / D, (b * f - c * e) / D, (c * d - a * f) / D, (a * e - b * d) / D]; } };
export const vec3 = {
  transform(o, k, v, m) { const [x, y, z] = v; o[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; o[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; o[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; },
  transformN(o, k, v, n) { const [x, y, z] = v; let a = n[0] * x + n[3] * y + n[6] * z, b = n[1] * x + n[4] * y + n[7] * z, c = n[2] * x + n[5] * y + n[8] * z; const l = Math.hypot(a, b, c) || 1; o[k] = a / l; o[k + 1] = b / l; o[k + 2] = c / l; },
};
