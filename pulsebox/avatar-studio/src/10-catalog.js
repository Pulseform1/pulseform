/* ==========================================================================
   The catalogue: every customisation option is a predefined, approved asset
   registered here. Nothing a user picks is free-form: no uploads, no drawing,
   no text. A saved avatar is a list of asset ids and palette colours, which a
   server can check against this same catalogue (see validateConfig).

   Asset item: {
     id:      unique within its category ('curly-crop')
     name:    shown in the picker
     group:   sub-filter in the picker ('Curly', 'Long', 'Hoodies'...)
     colors:  colour slots the player can change, e.g. ['Main', 'Accent'] (0 to 2)
     pal:     palette name for those slots ('hair', 'cloth', 'metal'...)
     def:     default colours { c1, c2 }
     unlock:  optional { kind, label } (see UNLOCK_KINDS); without it the item is free
     season:  optional collection id ('christmas'...); seasonal items unlock in that collection
     slot:    accessories only: which slot it fills ('eyes', 'neck'...)
     tags:    optional words for search and moderation
     draw(ctx) -> layer svg strings (see 70-render.js for the layer names per category)
   }
   ========================================================================== */

const CATS = ['skin', 'build', 'height', 'prop', 'shape', 'ears', 'eyes', 'brows', 'nose', 'mouth', 'expr', 'detail', 'def', 'beard', 'hair', 'top', 'bottom', 'shoes', 'hat', 'acc', 'bg', 'frame'];
const AV = { items: {}, by: {} };
CATS.forEach(c => { AV.items[c] = []; AV.by[c] = {}; });
function addAsset(cat, item) {
  if (!AV.items[cat]) throw new Error('unknown category ' + cat);
  if (AV.by[cat][item.id]) throw new Error('duplicate ' + cat + ' id ' + item.id);
  item.cat = cat; item.colors = item.colors || []; item.def = item.def || {};
  AV.items[cat].push(item); AV.by[cat][item.id] = item; return item;
}
const assetsOf = cat => AV.items[cat];
const assetOf = (cat, id) => AV.by[cat] && AV.by[cat][id] || null;

/* ---------- approved palettes ---------- */
const PAL = {
  /* natural hair first, then creative colours */
  hair: ['#1b1412', '#2e211b', '#3f2b20', '#5a3a26', '#74492c', '#8d5a34', '#a8703f', '#c48a4e', '#d9a865', '#e8c27f', '#f1d9a2', '#b5532a', '#8e2f1e', '#c76a3a', '#9b9da3', '#d6d7db', '#f4f1ea',
    '#2b4fd8', '#3fa2ff', '#25c4a8', '#59c23c', '#9b5cf0', '#d64ee0', '#ff5aa8', '#ff6b4a', '#ffc53d'],
  hairNatural: 17,
  eye: ['#3b2416', '#5b3720', '#7a4b23', '#8a6a33', '#5d7a3a', '#3f8a63', '#3d6ea8', '#5b8fd1', '#6f7f8f', '#9aa6b3', '#a5682a', '#6a4aa0'],
  cloth: ['#f4f5f7', '#d9dde3', '#9aa2ad', '#5f6873', '#363c45', '#1a1d23', '#e8dcc6', '#c8a77e', '#8a6844', '#5a3f2a',
    '#ff3b47', '#c81e3a', '#ff7a2e', '#ffb020', '#ffe14d', '#c6ff3d', '#4cd964', '#1f9d55', '#0f5d3a', '#29e0ff',
    '#2a9df4', '#2459d6', '#1b2f7a', '#7b5cff', '#a63cf0', '#ff2e88', '#ff8fc4', '#ffc1d9', '#7fe0c9', '#b8e6ff'],
  metal: ['#f2c94c', '#d9a53a', '#c0c7d0', '#8e98a5', '#d98a5a', '#f4f5f7', '#2a2d35', '#29e0ff', '#ff2e88', '#c6ff3d', '#7b5cff', '#ff7a2e'],
  bg: ['#0a0c12', '#161a26', '#2a3144', '#29e0ff', '#2a9df4', '#2459d6', '#7b5cff', '#a63cf0', '#ff2e88', '#ff3b47', '#ff7a2e', '#ffb020', '#ffe14d', '#c6ff3d', '#4cd964', '#1f9d55', '#7fe0c9', '#b8e6ff', '#ffc1d9', '#f4f5f7'],
};
/* skin tones: 24 natural tones, light to deep, in an even ramp. They are all just colours: no tone is rarer, locked or worth more. */
const SKIN = ['#fde7d6', '#f9dcc6', '#f6d2b5', '#f3caa5', '#eebf98', '#e8b48a', '#e3a97c', '#dca06f', '#d39466', '#c98a5c', '#bf7f52', '#b47449',
  '#a86a42', '#9c5f3a', '#905634', '#844d2e', '#784528', '#6c3d23', '#61361f', '#562f1b', '#4c2918', '#432415', '#3a1f12', '#321a10'];
SKIN.forEach((c, i) => addAsset('skin', { id: 's' + String(i + 1).padStart(2, '0'), name: 'Tone ' + (i + 1), color: c }));

/* ---------- unlocks and seasonal collections (ready for progression; no money, no random paid rewards, no new currency) ---------- */
const UNLOCK_KINDS = {
  play: 'Play games', achievement: 'Achievement', discover: 'Discover new games', season: 'Seasonal event', milestone: 'Milestone', challenge: 'Optional challenge',
  exclusive: 'Exclusive (given only by an admin to chosen accounts)',
};
/* a collection groups items for an event; when it is active its items can be earned. Unlocked items stay owned for good. */
const COLLECTIONS = [
  { id: 'christmas', name: 'Winter Holidays', icon: 'snow', months: [12], blurb: 'Santa hats, winter sweaters, snowflake backgrounds and frosted frames.' },
  { id: 'halloween', name: 'Friendly Halloween', icon: 'pumpkin', months: [10], blurb: 'Friendly ghosts, pumpkin hats, cartoon costumes and spooky backgrounds.' },
  { id: 'summer', name: 'Summer Break', icon: 'sun', months: [6, 7, 8], blurb: 'Sunglasses, beach clothes and tropical backgrounds.' },
  { id: 'school', name: 'Back to School', icon: 'book', months: [8, 9], blurb: 'Backpacks, jerseys, school hoodies, notebook backgrounds and Pulsebox apparel.' },
];
const COLL_BY = Object.fromEntries(COLLECTIONS.map(c => [c.id, c]));
const isLockable = it => !!(it && (it.unlock || it.season));
const isExclusive = it => !!(it && it.unlock && it.unlock.kind === 'exclusive');
/* owner-only: an exclusive item locked to one account (the site owner); an admin can never hand it to anyone else */
const isOwnerOnly = it => isExclusive(it) && it.unlock.owner === 'me';

/* clothing patterns: id -> { name, def(patternId, c1, c2) -> '<pattern id=...>' } (see 40-clothes.js) */
const PATTERNS = {};   /* id -> { name, def(id, c1, c2) -> '<pattern id=...>' } (clothing patterns, see 40-clothes.js) */
function addPattern(id, name, def) { PATTERNS[id] = { id, name, def }; }
