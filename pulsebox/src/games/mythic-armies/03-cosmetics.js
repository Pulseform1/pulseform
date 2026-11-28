/* ---------- cosmetics: card backs, card frames, shop themes and wheel skins. They change looks only, are earned through
   the Dragon Pass, Collector Shows, achievements and expeditions, and are never sold for coins. ---------- */
const COSMETICS = [
  { id: 'back-ember', kind: 'back', name: 'Ember Back', src: 'pass', a: '#ff7a2a', b: '#3a0a04' },
  { id: 'back-frost', kind: 'back', name: 'Frost Back', src: 'pass', a: '#8ae0ff', b: '#06203a' },
  { id: 'back-jade', kind: 'back', name: 'Jade Back', src: 'pass', a: '#6ad88a', b: '#062a14' },
  { id: 'back-night', kind: 'back', name: 'Starlit Back', src: 'show', a: '#b88aff', b: '#0a0420' },
  { id: 'back-map', kind: 'back', name: 'Explorer Map Back', src: 'exp', a: '#e8c888', b: '#3a2810' },
  { id: 'back-gold', kind: 'back', name: 'Champion Gold Back', src: 'ach', a: '#ffe08a', b: '#5a3a04' },
  { id: 'frame-vine', kind: 'frame', name: 'Vine Frame', src: 'pass', a: '#6ad85a' },
  { id: 'frame-flame', kind: 'frame', name: 'Flame Frame', src: 'pass', a: '#ff8a2a' },
  { id: 'frame-rune', kind: 'frame', name: 'Rune Frame', src: 'exp', a: '#8ad8ff' },
  { id: 'frame-laurel', kind: 'frame', name: 'Laurel Frame', src: 'show', a: '#ffd860' },
  { id: 'theme-dusk', kind: 'theme', name: 'Dusk Shop', src: 'pass', a: '#ff9a6a', b: '#2a0e3a' },
  { id: 'theme-glacier', kind: 'theme', name: 'Glacier Shop', src: 'pass', a: '#9ae8ff', b: '#061a2e' },
  { id: 'theme-forest', kind: 'theme', name: 'Forest Shop', src: 'exp', a: '#9aff7a', b: '#06200a' },
  { id: 'theme-royal', kind: 'theme', name: 'Royal Shop', src: 'show', a: '#ffd860', b: '#2a0a1a' },
  { id: 'wheel-ruby', kind: 'wheel', name: 'Ruby Wheel', src: 'pass', a: '#d8263a' },
  { id: 'wheel-sapphire', kind: 'wheel', name: 'Sapphire Wheel', src: 'pass', a: '#2a6ad8' },
  { id: 'wheel-emerald', kind: 'wheel', name: 'Emerald Wheel', src: 'ach', a: '#1aa060' },
  { id: 'wheel-star', kind: 'wheel', name: 'Starfall Wheel', src: 'exp', a: '#8a4aff' }
];
const COS = {}; COSMETICS.forEach(c => { COS[c.id] = c; });
const PASS_COS = COSMETICS.filter(c => c.src === 'pass').map(c => c.id);
function cosState() { if (!S.cos) S.cos = { owned: {}, eq: {} }; return S.cos; }
function cosOwned(id) { return !!(S.cos && S.cos.owned[id]); }
function grantCosmetic(id) { const c = COS[id]; if (!c) return false; const st = cosState(); if (st.owned[id]) return false; st.owned[id] = NOW(); if (uiOn()) toast(`New cosmetic: ${c.name}`, 'quest'); return true; }
function equipCosmetic(id, kind) { const st = cosState(); if (id && !st.owned[id]) return false; st.eq[kind] = id || null; applyCosmetics(); saveNow(); return true; }
/* the equipped looks live as classes and colour variables on the body, so every card back, frame and screen picks them up */
function applyCosmetics() {
  if (!S || typeof document === 'undefined') return;
  const st = cosState(), b = document.body;
  for (const k of ['back', 'frame', 'theme', 'wheel']) { const c = COS[st.eq[k]]; b.dataset['cos' + k] = c ? c.id : ''; if (c) { b.style.setProperty(`--cos-${k}-a`, c.a); if (c.b) b.style.setProperty(`--cos-${k}-b`, c.b); } }
  if (typeof SC !== 'undefined' && SC.all && SC.all.hub && SC.all.hub.theme) SC.all.hub.theme(COS[st.eq.theme] || null);
}
