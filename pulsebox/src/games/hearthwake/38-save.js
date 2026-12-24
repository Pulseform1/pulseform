  /* ---------- saving: the whole game as one string. Long rows of numbers are packed, with repeats counted instead of written out; everything else is plain JSON ---------- */
  const KINDS = { u8: Uint8Array, i8: Int8Array, i16: Int16Array, i32: Int32Array };
  const kindOf = a => a instanceof Uint8Array ? 'u8' : a instanceof Int8Array ? 'i8' : a instanceof Int16Array ? 'i16' : a instanceof Int32Array ? 'i32' : '';
  const b64 = b => { let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(t); }, un64 = s => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
  // bytes as pairs: how many times, which value. The four bytes of a big number are kept in four separate rows, which repeat far more
  function squeeze(b, w) { const n = b.length, m = n / w, o = new Uint8Array(n * 2); let k = 0, run = 0, last = -1; for (let q = 0; q < w; q++) for (let i = 0; i < m; i++) { const v = b[i * w + q]; if (v === last && run < 255) run++; else { if (run) { o[k++] = run; o[k++] = last; } last = v; run = 1; } } if (run) { o[k++] = run; o[k++] = last; } return o.subarray(0, k); }
  function unsqueeze(o, n, w) { const b = new Uint8Array(n), m = n / w; let p = 0; for (let i = 0; i < o.length; i += 2) for (let r = 0; r < o[i]; r++, p++) b[(p % m) * w + Math.floor(p / m)] = o[i + 1]; return b; }
  function packGame(s = S) {
    return JSON.stringify(s, (k, v) => { if (!v || typeof v !== 'object') return v; const kd = kindOf(v); if (!kd) return v; const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength), r = b.length ? squeeze(b, v.BYTES_PER_ELEMENT) : b; return b.length && r.length < b.length ? { $: kd, r: b64(r), n: b.length } : { $: kd, b: b64(b) }; });
  }
  function readGame(str) { return JSON.parse(str, (k, v) => { if (!v || typeof v !== 'object' || !v.$) return v; const K1 = KINDS[v.$]; return new K1((v.r !== undefined ? unsqueeze(un64(v.r), v.n, K1.BYTES_PER_ELEMENT) : un64(v.b)).buffer); }); }
  // puts a saved game back in play
  function loadGame(str) { const s = readGame(str); if (!s || s.v !== 1 || !s.map) return false; hexInit(s.map.w, s.map.h); S = s; return true; }
