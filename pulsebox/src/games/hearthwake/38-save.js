  /* ---------- saving: the whole game as one string. Long rows of numbers are packed, everything else is plain JSON ---------- */
  const KINDS = { u8: Uint8Array, i8: Int8Array, i16: Int16Array, i32: Int32Array };
  const kindOf = a => a instanceof Uint8Array ? 'u8' : a instanceof Int8Array ? 'i8' : a instanceof Int16Array ? 'i16' : a instanceof Int32Array ? 'i32' : '';
  function packGame(s = S) {
    return JSON.stringify(s, (k, v) => { if (!v || typeof v !== 'object') return v; const kd = kindOf(v); if (!kd) return v; const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return { $: kd, b: btoa(t) }; });
  }
  function readGame(str) { return JSON.parse(str, (k, v) => { if (!v || typeof v !== 'object' || !v.$) return v; const t = atob(v.b), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new KINDS[v.$](b.buffer); }); }
  // puts a saved game back in play
  function loadGame(str) { const s = readGame(str); if (!s || s.v !== 1 || !s.map) return false; hexInit(s.map.w, s.map.h); S = s; return true; }
