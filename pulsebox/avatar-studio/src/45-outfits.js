/* ==========================================================================
   Outfits: matching sets (top + bottom + shoes) picked in one tap. An outfit is
   only a shortcut: it writes the three normal clothing slots, so saving, the
   validator and every lock work exactly as if each piece were picked by hand.
   ========================================================================== */
const OUTFITS = [];
const OF = (id, name, group, top, bottom, shoes) => OUTFITS.push({ id, name, group, top, bottom, shoes });
OF('denim-classic', 'Denim classic', 'Casual', ['tee', '#f4f5f7'], ['jeans', '#2459d6'], ['sneakers', '#f4f5f7']);
OF('street-black', 'All-black street', 'Streetwear', ['hoodie', '#1a1d23', '#1a1d23'], ['joggers', '#1a1d23', '#1a1d23'], ['hi-tops', '#f4f5f7']);
OF('puffer-shorts', 'Puffer and shorts', 'Streetwear', ['puffer', '#1a1d23'], ['athletic-shorts', '#1a1d23'], ['sneakers', '#f4f5f7']);
OF('grey-sweats', 'Grey sweatsuit', 'Matching sets', ['hoodie', '#9aa2ad', '#9aa2ad'], ['joggers', '#9aa2ad', '#9aa2ad'], ['runners', '#f4f5f7']);
OF('blush-sweats', 'Blush sweatsuit', 'Matching sets', ['hoodie', '#ffc1d9', '#ffc1d9'], ['joggers', '#ffc1d9', '#ffc1d9'], ['sneakers', '#f4f5f7']);
OF('navy-track', 'Navy tracksuit', 'Matching sets', ['track-jacket', '#1b2f7a', '#f4f5f7'], ['track-pants', '#1b2f7a', '#f4f5f7'], ['runners', '#f4f5f7']);
OF('black-track', 'Black tracksuit', 'Matching sets', ['track-jacket', '#1a1d23', '#f4f5f7'], ['track-pants', '#1a1d23', '#f4f5f7'], ['hi-tops', '#1a1d23']);
OF('cream-knit', 'Cream knit set', 'Matching sets', ['cardigan', '#e8dcc6'], ['wide-trousers', '#e8dcc6'], ['loafers', '#5a3f2a']);
OF('smart-casual', 'Smart casual', 'Smart', ['button-up', '#f4f5f7'], ['chinos', '#c8a77e'], ['loafers', '#5a3f2a']);
OF('prep', 'Prep school', 'Smart', ['sweater-vest', '#1b2f7a', '#f4f5f7'], ['pleated-skirt', '#1b2f7a'], ['loafers', '#1a1d23']);
OF('varsity-look', 'Varsity look', 'Streetwear', ['varsity', '#c81e3a', '#f4f5f7'], ['slim-jeans', '#1a1d23'], ['hi-tops', '#f4f5f7']);
OF('flannel-boots', 'Flannel and boots', 'Casual', ['flannel', '#c81e3a'], ['jeans', '#2459d6'], ['ankle-boots', '#8a6844']);
OF('summer', 'Summer day', 'Casual', ['short-sleeve-shirt', '#2a9df4'], ['chino-shorts', '#c8a77e'], ['slides-socks', '#f4f5f7']);
OF('gym', 'Gym day', 'Sporty', ['running-top', '#1a1d23'], ['athletic-shorts', '#1a1d23'], ['runners', '#c6ff3d']);
OF('winter', 'Winter ready', 'Casual', ['puffer', '#0f5d3a'], ['cargo-pants', '#363c45'], ['hiking-boots', '#8a6844']);
OF('tailored', 'Tailored suit', 'Suits', ['suit-classic', '#363c45', '#c81e3a'], ['suit-trousers', '#363c45'], ['dress-shoes', '#1a1d23', '#5a3f2a']);
OF('three-piece', 'Three-piece suit', 'Suits', ['suit-three', '#1b2f7a', '#ffb020'], ['suit-trousers', '#1b2f7a'], ['dress-shoes', '#1a1d23', '#5a3f2a']);
OF('tux', 'Tuxedo', 'Suits', ['suit-tux', '#1a1d23', '#1a1d23'], ['suit-trousers', '#1a1d23'], ['dress-shoes', '#1a1d23', '#1a1d23']);
OF('all-black-suit', 'All-black suit', 'Suits', ['suit-black', '#1a1d23', '#1a1d23'], ['suit-black-trousers', '#1a1d23'], ['suit-black-shoes', '#1a1d23', '#1a1d23']);
OF('agent', 'Agent', 'Suits', ['suit-agent', '#1a1d23', '#1a1d23'], ['suit-black-trousers', '#1a1d23'], ['suit-black-shoes', '#1a1d23', '#1a1d23']);
const outfitOf = id => OUTFITS.find(o => o.id === id);
const OUTFIT_SLOTS = ['top', 'bottom', 'shoes'];
/* the outfit's pieces written into a config (palette-checked colours, plain pattern) */
function applyOutfit(cfg, o) {
  for (const slot of OUTFIT_SLOTS) {
    const [id, c1, c2] = o[slot], it = assetOf(slot, id); if (!it) continue;
    const pal = palOf(it);
    cfg[slot] = { id, c1: it.colors.length ? (pal.includes(c1) ? c1 : it.def.c1 || null) : null, c2: it.colors.length > 1 ? (c2 && pal.includes(c2) ? c2 : it.def.c2 || null) : null };
    if (slot !== 'shoes') cfg[slot].pat = '';
  }
  return cfg;
}
const outfitOn = (cfg, o) => OUTFIT_SLOTS.every(s => cfg[s] && cfg[s].id === o[s][0] && (!cfg[s].c1 || cfg[s].c1 === o[s][1] || !assetOf(s, o[s][0]).colors.length));
const outfitItems = o => OUTFIT_SLOTS.map(s => [s, assetOf(s, o[s][0])]).filter(([, it]) => it);
