  /* ---------- answers, rarity, the day's prompts, the server tally and the save ---------- */
  const PER_DAY = 7, ASK_T = 25;
  // how far one answer's rarity launches you: its odds are scaled down so that seven of the rarest answers in a row
  // (each about 1 in 1,000) just reach the top, 1 in a pulse-billion, and nothing goes past it
  const LIFT = .45, TOP = 9;
  // how much a prompt's built-in "how common" weights count, in players: real answers from real players outweigh them
  // more and more as the day goes on
  const PRIOR = .6;
  // tidy what was typed: lower case, letters and digits only, no "a", "an" or "the" in front
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|an|the) /, '');
  const key = s => norm(s).replace(/ /g, '');
  // how many slips apart two spellings are: a letter added, dropped or changed, or two letters swapped, each count one
  function lev(a, b, max) { if (Math.abs(a.length - b.length) > max) return max + 1; let pp = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1); cur[j] = v; if (v < lo) lo = v; } if (lo > max) return max + 1; pp = prev; prev = cur; } return prev[b.length]; }
  // each prompt's answers indexed once: every spelling (with and without spaces) points at its answer
  const PIDX = {};
  for (const P of PROMPTS) { const m = new Map(); P.a.forEach((a, i) => { for (const s of [a[0], ...a.slice(2)]) { const k = key(s); if (k && !m.has(k)) m.set(k, i); const k2 = key(s.replace(/s$/i, '')); if (k2 && !m.has(k2)) m.set(k2, i); } }); PIDX[P.id] = { P, m, W: P.a.reduce((n, a) => n + a[1], 0) }; }
  // which answer the typing means (or -1): an exact spelling first, then a plural, then a small typo
  function match(pid, txt) { const I = PIDX[pid], k = key(txt); if (!I || !k) return -1; if (I.m.has(k)) return I.m.get(k); if (k.endsWith('es') && I.m.has(k.slice(0, -2))) return I.m.get(k.slice(0, -2)); if (k.endsWith('s') && I.m.has(k.slice(0, -1))) return I.m.get(k.slice(0, -1));
    if (k.length < 4) return -1; const max = k.length >= 9 ? 2 : 1; let best = -1, bd = max + 1; for (const [s, i] of I.m) { if (Math.abs(s.length - k.length) > max) continue; const d = lev(k, s, max); if (d < bd) { bd = d; best = i; if (!d) break; } } return bd <= max ? best : -1; }
  const akey = (pid, i) => key(PIDX[pid].P.a[i][0]).slice(0, 40);
  // the odds: how many players (built-in guess plus everyone who answered today) gave this answer, out of how many in all
  function odds(pid, i, live) { const I = PIDX[pid], a = I.P.a[i], lc = live && live.c ? live.c[akey(pid, i)] || 0 : 0, lt = live ? live.t || 0 : 0;
    const n = a[1] * PRIOR + lc, t = I.W * PRIOR + lt; return Math.max(1, t / Math.max(.6, n)); }
  // what the others said most, and a few rare ones you could have tried
  function popular(pid, live, k) { const I = PIDX[pid]; return I.P.a.map((a, i) => [i, 1 / odds(pid, i, live)]).sort((x, y) => y[1] - x[1]).slice(0, k); }
  function rareOnes(pid, k, avoid) { const I = PIDX[pid], r = rng(hash(pid + (avoid || 0))); return I.P.a.map((a, i) => [i, a[1] + r() * .5]).filter(x => x[0] !== avoid).sort((x, y) => x[1] - y[1]).slice(0, 12).sort(() => r() - .5).slice(0, k).map(x => x[0]); }
  // big odds in words: 1 in 3.4 million, 1 in a pulse-billion, 1 in 2.1 pulse-trillion
  const BIG = [[1e18, 'pulse-quintillion'], [1e15, 'pulse-quadrillion'], [1e12, 'pulse-trillion'], [1e9, 'pulse-billion'], [1e6, 'million']];
  function oddsTxt(N) { N = Math.max(1, N); for (const [v, w] of BIG) if (N >= v) { const x = N / v; if (N >= 1e21) return '1 in ' + Math.round(N / 1e18).toLocaleString('en-US') + ' pulse-quintillion'; return '1 in ' + (x < 1.05 && w.startsWith('pulse') ? 'a ' : x < 10 ? x.toFixed(1).replace(/\.0$/, '') + ' ' : Math.round(x) + ' ') + w; } return '1 in ' + Math.round(N).toLocaleString('en-US'); }
  const oddsShort = N => { N = Math.max(1, N); for (const [v, w] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (N >= v) return (N / v < 10 ? (N / v).toFixed(1).replace(/\.0$/, '') : Math.round(N / v)) + w; return String(Math.round(N)); };
  // where the odds take you: one band of space for every ten times rarer
  const ZONES = [[0, 'Launch pad', '#9fd8ff'], [1, 'The clouds', '#cfefff'], [2, 'The sky\'s edge', '#7fb8ff'], [3, 'Low orbit', '#6aa0ff'], [4, 'The Moon', '#e8e6df'], [5, 'Mars', '#ff8a5c'],
    [6, 'The asteroid belt', '#c9a87c'], [7, 'Jupiter', '#f0c58a'], [8, 'Saturn\'s rings', '#f3d9a0'], [9, 'Edge of the galaxy: 1 in a pulse-billion', '#ffd76a']];
  const zoneOf = A => { let z = ZONES[0]; for (const q of ZONES) if (A >= q[0]) z = q; return z; };
  // today, for everyone: the date in UTC; the day's seven prompts come from it
  const today = () => new Date().toISOString().slice(0, 10);
  function dayPrompts(d) { const r = rng(hash('orbit' + d)), ids = PROMPTS.map(p => p.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, PER_DAY); }
  function freePrompts() { const ids = PROMPTS.map(p => p.id).filter(id => !dayPrompts(today()).includes(id)); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, PER_DAY); }
  /* the server tally: today's answer goes in, and what everyone said comes back. If the server can't be reached the game
     still works on the built-in guesses alone */
  async function sendAnswer(d, pid, k) {
    try { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 2500); const r = await fetch('/api/orbit/answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ d, p: pid, k: k || '' }), signal: ctl.signal }); clearTimeout(to); if (!r.ok) return null; const j = await r.json(); return j && j.c ? j : null; } catch (e) { return null; } }
  async function fetchDay(d, pids) { try { const r = await fetch('/api/orbit/day?d=' + d + '&p=' + pids.join(',')); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } }
  // the save: each day's launch, the best ever, the streak of days in a row
  let SV = null;
  function loadSave() { if (K.bot) { SV = { days: {}, best: 0, streak: 0, last: '', free: 0, seen: 1 }; return; } SV = K.save.orb || (K.save.orb = { days: {}, best: 0, streak: 0, last: '', free: 0, seen: 0 }); SV.days = SV.days || {}; const ks = Object.keys(SV.days).sort(); while (ks.length > 40) delete SV.days[ks.shift()]; }
  const persist = () => { if (!K.bot) K.persist(); };
