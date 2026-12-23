/* ==========================================================================
   The avatar config: a small, versioned JSON object of approved asset ids and
   palette colours. It is stored separately from the rendered picture, so the
   avatar can always be edited again and re-rendered.

   { v: 1,
     skin: 's09', body: { build, height, prop },
     face: { shape, ears, eyes, eyeColor, eyeSize, eyeSpace, eyeTilt, brows, browColor, nose, noseSize, mouth, mouthSize,
             expr, detail, def, beard, beardColor, freckles: 0-3 },   (v2 added body and the face fine tuning)
     hair: { id, c1, c2 },
     top: { id, c1, c2, pat }, bottom: { id, c1, c2, pat }, shoes: { id, c1, c2 },
     hat: { id | null, c1, c2 },
     acc: { eyes, face, ear, neck, wrist, back, pet, float }   (each { id, c1, c2 } or null)
     bg: { id, c1, c2 }, frame: { id, c1, c2, anim } }

   validateConfig() is the single source of truth for what is allowed. The page
   uses it, and a server MUST run the same checks (same catalogue file) before
   it stores an avatar, so a hand-edited request can never save an unknown
   asset, an unapproved colour, a disabled asset or an item the player does not own.
   ========================================================================== */
const CFG_VERSION = 2;
const ACC_SLOTS = [['eyes', 'Eyewear'], ['face', 'Face'], ['ear', 'Earrings'], ['neck', 'Neck'], ['wrist', 'Wrist'], ['back', 'Back'], ['pet', 'Pet'], ['float', 'Floating']];
const FACE_KEYS = { shape: 'shape', ears: 'ears', eyes: 'eyes', brows: 'brows', nose: 'nose', mouth: 'mouth', expr: 'expr', detail: 'detail', def: 'def', beard: 'beard' };
const BODY_KEYS = { build: 'build', height: 'height', prop: 'prop' };

function defaultConfig() {
  const first = c => (AV.items[c].find(x => !isLockable(x)) || AV.items[c][0] || {}).id || null;
  const sel = (c, id) => { const it = assetOf(c, id || first(c)); return it ? { id: it.id, c1: it.def.c1 || null, c2: it.def.c2 || null, pat: it.def.pat || '' } : null; };
  return {
    v: CFG_VERSION, gender: 'boy', skin: 's09', body: { build: 'average', height: 'average', prop: 'modern' },
    face: { shape: 'oval', ears: 'small', eyes: 'almond', eyeColor: PAL.eye[1], eyeSize: 'medium', eyeSpace: 'normal', eyeTilt: 'level', brows: 'straight', browColor: null, nose: 'shadow', noseSize: 'medium',
      mouth: 'smile', mouthSize: 'medium', expr: 'happy', detail: 'none', def: 'soft', beard: 'none', beardColor: null, freckles: 0 },
    hair: sel('hair', 'short-crop') || sel('hair'), top: sel('top', 'tee') || sel('top'), bottom: sel('bottom', 'jeans') || sel('bottom'), shoes: sel('shoes', 'sneakers') || sel('shoes'),
    hat: { id: null, c1: null, c2: null }, acc: Object.fromEntries(ACC_SLOTS.map(([k]) => [k, null])),
    bg: sel('bg', 'pulse-grad') || sel('bg'), frame: sel('frame', 'basic') || sel('frame'),
  };
}
/* older saves are upgraded step by step; unknown future fields are dropped by validateConfig */
function migrateConfig(c) {
  if (!c || typeof c !== 'object') return defaultConfig();
  c = JSON.parse(JSON.stringify(c));
  if (!c.v) c.v = 1;
  /* v1 -> v2: body shape and face fine tuning (old avatars move to the balanced proportions; Cartoon is one tap away) */
  if (c.v === 1) { c.body = { build: 'average', height: 'average', prop: 'balanced' }; c.face = Object.assign({ def: 'defined', beard: 'none' }, c.face || {}); c.v = 2; }
  /* (future) if (c.v === 2) { ...; c.v = 3; } */
  return c;
}
const palOf = it => PAL[it && it.pal || 'cloth'] || PAL.cloth;
/* policy: { owned: Set of 'cat:id', disabled: Set of 'cat:id' }. Returns { cfg, problems } with every bad field replaced by a safe default. */
function validateConfig(raw, policy = {}) {
  const owned = policy.owned || new Set(), disabled = policy.disabled || new Set(), problems = [], D = defaultConfig();
  const ok = (cat, it) => it && !disabled.has(cat + ':' + it.id) && (!isLockable(it) || owned.has(cat + ':' + it.id) || policy.preview);
  const c = migrateConfig(raw), out = { v: CFG_VERSION };
  if (c.gender === 'boy' || c.gender === 'girl') out.gender = c.gender;
  /* the fallback must itself be allowed: if the default is disabled or locked, use the first allowed item */
  const safe = (cat, fallback) => { const f = assetOf(cat, fallback); if (fallback == null || ok(cat, f)) return fallback; const a = AV.items[cat].find(x => ok(cat, x)); return a ? a.id : fallback; };
  const pickId = (cat, id, fallback, label) => { const it = assetOf(cat, id); if (ok(cat, it)) return it.id; if (id != null) problems.push(label + ': ' + (it ? (disabled.has(cat + ':' + id) ? 'disabled' : 'locked') : 'unknown') + ' "' + id + '"'); return safe(cat, fallback); };
  out.skin = pickId('skin', c.skin, D.skin, 'skin');
  out.body = {};
  for (const [k, cat] of Object.entries(BODY_KEYS)) out.body[k] = pickId(cat, c.body && c.body[k], D.body[k], k);
  out.face = {};
  for (const [k, cat] of Object.entries(FACE_KEYS)) out.face[k] = pickId(cat, c.face && c.face[k], D.face[k], k);
  out.face.eyeColor = PAL.eye.includes(c.face && c.face.eyeColor) ? c.face.eyeColor : D.face.eyeColor;
  out.face.freckles = [0, 1, 2, 3].includes(c.face && c.face.freckles) ? c.face.freckles : 0;
  for (const k of Object.keys(FACE_SIZES)) { const v = c.face && c.face[k]; out.face[k] = FACE_SIZES[k].some(x => x[0] === v) ? v : (v != null && problems.push(k + ': "' + v + '" is not an option'), FACE_DEF[k]); }
  for (const k of ['browColor', 'beardColor']) { const v = c.face && c.face[k]; out.face[k] = v && PAL.hair.includes(v) ? v : (v && problems.push(k + ': colour ' + v + ' not in the palette'), null); }
  const item = (cat, s, def, allowNone) => {
    if (allowNone && (!s || !s.id)) return allowNone === 'null' ? null : { id: null, c1: null, c2: null };
    const id = pickId(cat, s && s.id, def && def.id, cat), it = assetOf(cat, id);
    if (!it) return allowNone ? (allowNone === 'null' ? null : { id: null, c1: null, c2: null }) : null;
    const pal = palOf(it), col = (v, d) => v && pal.includes(v) ? v : (v && problems.push(cat + ': colour ' + v + ' not in the palette'), d || pal[0]);
    const r = { id, c1: it.colors.length > 0 ? col(s && s.c1, it.def.c1) : (it.def.c1 || null), c2: it.colors.length > 1 ? col(s && s.c2, it.def.c2) : (it.def.c2 || null) };
    if (cat === 'top' || cat === 'bottom') r.pat = s && s.pat && PATTERNS[s.pat] && (!it.pats || it.pats.includes(s.pat)) && !disabled.has('pattern:' + s.pat) ? s.pat : (it.def.pat || '');
    if (cat === 'frame') r.anim = !(s && s.anim === false);
    return r;
  };
  out.hair = item('hair', c.hair, D.hair); out.top = item('top', c.top, D.top); out.bottom = item('bottom', c.bottom, D.bottom); out.shoes = item('shoes', c.shoes, D.shoes);
  out.hat = item('hat', c.hat, null, 'empty');
  out.acc = {};
  for (const [slot] of ACC_SLOTS) {
    const s = c.acc && c.acc[slot], r = item('acc', s, null, 'null');
    if (r && r.id && assetOf('acc', r.id).slot !== slot) { problems.push('acc: ' + r.id + ' is not a ' + slot + ' item'); out.acc[slot] = null; } else out.acc[slot] = r && r.id ? r : null;
  }
  out.bg = item('bg', c.bg, D.bg); out.frame = item('frame', c.frame, D.frame);
  return { cfg: out, problems };
}

/* ---------- random avatar (respects locked categories, ownership and disabled assets) ---------- */
const LOCKS = [['skin', 'Skin tone'], ['body', 'Body shape'], ['face', 'Face'], ['expr', 'Expression'], ['hair', 'Hair'], ['clothes', 'Clothes'], ['hat', 'Hat'], ['acc', 'Accessories'], ['bg', 'Background'], ['frame', 'Frame']];
function randomConfig(base, locks, policy, seed) {
  const r = rng(seed ?? (Math.random() * 1e9) | 0), cur = base ? JSON.parse(JSON.stringify(base)) : defaultConfig(), L_ = new Set(locks || []);
  const avail = cat => AV.items[cat].filter(it => !isExclusive(it) && !policy.disabled.has(cat + ':' + it.id) && (!isLockable(it) || policy.owned.has(cat + ':' + it.id)));
  const pick = cat => { const a = avail(cat); return a.length ? r.pick(a) : null; };
  const pal = it => palOf(it);
  const cols = it => { const p = pal(it); let c1 = r.pick(p), c2 = r.pick(p); for (let i = 0; i < 6 && c2 === c1; i++) c2 = r.pick(p); return { c1, c2 }; };
  if (!L_.has('skin')) cur.skin = (pick('skin') || {}).id || cur.skin;
  if (!L_.has('body')) { cur.body = cur.body || {}; for (const k of Object.keys(BODY_KEYS)) { const it = pick(k); if (it) cur.body[k] = it.id; } if (r() < .75) cur.body.prop = 'modern'; if (r() < .8) { const sl = ['slim', 'average', 'athletic'].filter(id => avail('build').some(it => it.id === id)); if (sl.length) cur.body.build = r.pick(sl); } }
  if (!L_.has('face')) {
    const f = cur.face;
    for (const k of Object.keys(FACE_SIZES)) f[k] = r() < .5 ? FACE_DEF[k] : r.pick(FACE_SIZES[k])[0];
    f.def = (pick('def') || {}).id || 'defined'; f.beard = r() < .15 ? (pick('beard') || {}).id || 'none' : 'none'; f.browColor = null; f.beardColor = null;
    for (const k of ['shape', 'ears', 'eyes', 'brows', 'nose', 'mouth']) { const it = pick(FACE_KEYS[k]); if (it) f[k] = it.id; }
    if (r() < .6) f.mouth = r.pick(['smile', 'smile', 'smirk', 'grin', 'neutral']);
    f.eyeColor = r.pick(PAL.eye.slice(0, 10)); f.freckles = r() < .25 ? 1 + r.int(3) : 0;
    f.detail = r() < .4 ? (pick('detail') || {}).id || 'none' : 'none';
  }
  if (!L_.has('expr')) cur.face.expr = (pick('expr') || {}).id || 'happy';
  if (!L_.has('hair')) {
    const it = pick('hair'); if (it) {
      const natural = PAL.hair.slice(0, PAL.hairNatural), c1 = r() < .8 ? r.pick(natural) : r.pick(PAL.hair);
      cur.hair = { id: it.id, c1, c2: it.colors.length > 1 ? (r() < .5 ? shadePick(c1, r) : r.pick(PAL.hair)) : null };
    }
  }
  if (!L_.has('clothes')) {
    /* coordinated outfits: a top colour with a matching accent, neutral bottoms and shoes most of the time, patterns now and then */
    const C = PAL.cloth, NEUTRAL = [C[0], C[1], C[3], C[4], C[5], C[6], C[7], C[21], C[22]], DENIM = [C[21], C[22], C[20], C[4], C[5]];
    const topC = r.pick(C), acc = r() < .5 ? r.pick(NEUTRAL) : r.pick(C);
    const plan = { top: [topC, acc], bottom: r() < .75 ? [r.pick(DENIM.concat(NEUTRAL)), r.pick(NEUTRAL)] : [r.pick(C), r.pick(NEUTRAL)], shoes: r() < .7 ? [r.pick(NEUTRAL), r.pick(NEUTRAL)] : [topC, C[0]] };
    for (const cat of ['top', 'bottom', 'shoes']) {
      const it = pick(cat); if (!it) continue; const p = palOf(it), [c1, c2] = plan[cat].map(v => p.includes(v) ? v : r.pick(p));
      const pats = (it.pats || []).filter(q => PATTERNS[q] && !policy.disabled.has('pattern:' + q));
      cur[cat] = { id: it.id, c1, c2: c2 === c1 ? r.pick(NEUTRAL.filter(v => v !== c1)) : c2, pat: pats.length && r() < .18 ? r.pick(pats) : (it.def.pat || '') };
    }
  }

  if (!L_.has('hat')) { const it = r() < .3 ? pick('hat') : null; cur.hat = it ? Object.assign({ id: it.id }, cols(it)) : { id: null, c1: null, c2: null }; }
  if (!L_.has('acc')) {
    const chance = { eyes: .18, face: .06, ear: .2, neck: .16, wrist: .25, back: .12, pet: .1, float: .05 };
    for (const [slot] of ACC_SLOTS) {
      const list = avail('acc').filter(it => it.slot === slot);
      cur.acc[slot] = list.length && r() < chance[slot] ? (it => Object.assign({ id: it.id }, cols(it)))(r.pick(list)) : null;
    }
  }
  if (!L_.has('bg')) { const it = pick('bg'); if (it) cur.bg = Object.assign({ id: it.id }, r() < .5 ? cols(it) : { c1: it.def.c1, c2: it.def.c2 }); }
  if (!L_.has('frame')) { const it = pick('frame'); if (it) cur.frame = Object.assign({ id: it.id, anim: true }, r() < .5 ? cols(it) : { c1: it.def.c1, c2: it.def.c2 }); }
  return validateConfig(cur, policy).cfg;
}
/* a second hair colour that goes with the first (a natural highlight) */
function shadePick(c1, r) { const n = PAL.hair.slice(0, PAL.hairNatural); const i = n.indexOf(c1); return i < 0 ? r.pick(n) : n[clamp(i + (r() < .5 ? 2 : 3), 0, n.length - 1)]; }
